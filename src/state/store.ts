import { useEffect, useState } from 'preact/hooks';
import { initialAccounts } from '../domain/defaults';
import { today } from '../domain/dates';
import { ensureSystemAccounts, indexById, LedgerError, validateTransaction } from '../domain/ledger';
import { checkIntegrity } from '../domain/integrity';
import { budgetConflict } from '../domain/budgets';
import { materialize, skip } from '../domain/recurring';
import { demoDataSet } from '../domain/seed';
import {
  type Account,
  type Budget,
  type DataSet,
  emptyDataSet,
  type FxRate,
  type Goal,
  type Holding,
  type InstallmentPlan,
  type PriceQuote,
  type Recurring,
  type Settings,
  STORE_NAMES,
  type StoreName,
  type Transaction,
} from '../domain/types';
import { type Changes, isAutoSnapshot, openStorage, requestPersistence, type Storage } from '../storage/db';

type Listener = () => void;

export interface Status {
  ready: boolean;
  storageKind: 'indexeddb' | 'memory' | null;
  persisted: boolean | null;
  usage?: number;
  quota?: number;
  error?: string;
}

/**
 * Fuente única de verdad en memoria, respaldada por IndexedDB.
 * Toda mutación se valida, se escribe en disco de forma atómica y solo después
 * se refleja en memoria: si la escritura falla, la UI no muestra datos que no existen.
 */
export class AppStore {
  ds: DataSet = emptyDataSet();
  status: Status = { ready: false, storageKind: null, persisted: null };
  private storage: Storage | null = null;
  private listeners = new Set<Listener>();
  private queue: Promise<unknown> = Promise.resolve();

  subscribe(l: Listener): () => void {
    this.listeners.add(l);
    return () => this.listeners.delete(l);
  }
  /** Se incrementa en cada cambio; permite detectar cambios ocurridos antes de suscribirse. */
  version = 0;
  private emit() {
    this.version++;
    for (const l of this.listeners) l();
  }

  async init(storage?: Storage): Promise<void> {
    try {
      this.storage = storage ?? (await openStorage());
      let ds = await this.storage.loadAll();
      if (!ds.accounts.length) {
        ds = { ...emptyDataSet(), accounts: initialAccounts(), settings: ds.settings };
        await this.storage.replaceAll(ds);
      } else {
        const ensured = ensureSystemAccounts(ds.accounts);
        const extra = ensured.filter((a) => !ds.accounts.some((x) => x.id === a.id));
        if (extra.length) {
          await this.storage.commit({ put: { accounts: extra } });
          ds.accounts = ensured;
        }
      }
      this.ds = ds;
      this.status = { ...this.status, ready: true, storageKind: this.storage.kind };
      this.emit();
      void this.dailySnapshot();
      void requestPersistence().then((p) => {
        this.status = { ...this.status, ...p };
        this.emit();
      });
    } catch (e) {
      this.status = { ...this.status, ready: true, error: (e as Error).message };
      this.emit();
    }
  }

  private async dailySnapshot() {
    if (!this.storage || !this.ds.transactions.length) return;
    const list = await this.storage.listSnapshots();
    // el id es UTC: se compara la fecha LOCAL de la última instantánea automática
    const lastAuto = list.find((s) => isAutoSnapshot(s.reason));
    const last = lastAuto ? today(new Date(lastAuto.id)) : null;
    if (last !== today()) await this.storage.saveSnapshot(this.ds, 'Automático diario');
  }

  /** Serializa las escrituras para que dos toques rápidos no se pisen. */
  private run<T>(fn: () => Promise<T>): Promise<T> {
    const p = this.queue.then(fn, fn);
    this.queue = p.catch(() => undefined);
    return p;
  }

  private nextDs(c: Changes): DataSet {
    const next: DataSet = { ...this.ds };
    for (const n of STORE_NAMES) {
      const puts = c.put?.[n] as { id: string }[] | undefined;
      const dels = c.del?.[n];
      if (!puts?.length && !dels?.length) continue;
      const map = new Map((this.ds[n] as { id: string }[]).map((r) => [r.id, r]));
      for (const id of dels ?? []) map.delete(id);
      for (const r of puts ?? []) map.set(r.id, r);
      (next as unknown as Record<StoreName, unknown>)[n] = [...map.values()];
    }
    if (c.settings) next.settings = c.settings;
    return next;
  }

  apply(c: Changes): Promise<void> {
    return this.run(async () => {
      if (!this.storage) throw new Error('Almacenamiento no disponible');
      const next = this.nextDs(c);
      const acc = indexById(next.accounts);
      const hold = indexById(next.holdings);
      for (const t of (c.put?.transactions ?? []) as Transaction[]) validateTransaction(t, acc, hold);
      await this.storage.commit(c);
      this.ds = next;
      this.emit();
    });
  }

  // ---------- operaciones de alto nivel ----------

  addTransaction(tx: Transaction, extra: { plan?: InstallmentPlan } = {}) {
    const put: Changes['put'] = { transactions: [tx] };
    if (extra.plan) put.installmentPlans = [extra.plan];
    return this.apply({ put });
  }

  updateTransaction(tx: Transaction) {
    const updated: Transaction = { ...tx, updatedAt: new Date().toISOString() };
    return this.apply({ put: { transactions: [updated] } });
  }

  deleteTransaction(id: string) {
    const plans = this.ds.installmentPlans.filter((p) => p.txId === id).map((p) => p.id);
    return this.apply({ del: { transactions: [id], installmentPlans: plans } });
  }

  saveAccount(a: Account) {
    return this.apply({ put: { accounts: [a] } });
  }

  /** Borra una cuenta solo si no tiene movimientos; si los tiene, debe archivarse. */
  deleteAccount(id: string) {
    const a = this.ds.accounts.find((x) => x.id === id);
    if (a?.system) return Promise.reject(new LedgerError('Las cuentas del sistema no se pueden borrar'));
    if (this.ds.transactions.some((t) => t.postings.some((p) => p.accountId === id))) {
      return Promise.reject(new LedgerError('Tiene movimientos: archívala en lugar de borrarla'));
    }
    const children = this.ds.accounts.filter((x) => x.parentId === id).map((x) => ({ ...x, parentId: undefined }));
    return this.apply({
      put: { accounts: children },
      del: {
        accounts: [id],
        budgets: this.ds.budgets.filter((b) => b.categoryId === id).map((b) => b.id),
        holdings: this.ds.holdings.filter((h) => h.accountId === id).map((h) => h.id),
      },
    });
  }

  saveHolding(h: Holding) {
    return this.apply({ put: { holdings: [h] } });
  }
  addPrice(p: PriceQuote) {
    return this.apply({ put: { prices: [p] } });
  }
  addFx(r: FxRate) {
    return this.apply({ put: { fxRates: [r] } });
  }
  saveBudget(b: Budget) {
    const clash = budgetConflict(this.ds, b.categoryId, b.id);
    if (clash) return Promise.reject(new LedgerError(`Ya hay un presupuesto en "${clash.name}", que contiene o está contenido en esta categoría`));
    const dup = this.ds.budgets.find((x) => x.id !== b.id && x.categoryId === b.categoryId && (x.month ?? '') === (b.month ?? ''));
    if (dup) return Promise.reject(new LedgerError('Esa categoría ya tiene presupuesto para ese periodo'));
    return this.apply({ put: { budgets: [b] } });
  }
  deleteBudget(id: string) {
    return this.apply({ del: { budgets: [id] } });
  }
  saveGoal(g: Goal) {
    return this.apply({ put: { goals: [g] } });
  }
  deleteGoal(id: string) {
    return this.apply({ del: { goals: [id] } });
  }
  saveRecurring(r: Recurring) {
    return this.apply({ put: { recurring: [r] } });
  }
  deleteRecurring(id: string) {
    return this.apply({ del: { recurring: [id] } });
  }
  registerRecurring(r: Recurring, date: string) {
    const { tx, next } = materialize(r, date);
    return this.apply({ put: { transactions: [tx], recurring: [next] } });
  }
  skipRecurring(r: Recurring) {
    return this.apply({ put: { recurring: [skip(r)] } });
  }
  saveSettings(s: Partial<Settings>) {
    return this.apply({ settings: { ...this.ds.settings, ...s } });
  }

  /** Reemplaza todo (importación, datos de ejemplo, borrado). Guarda antes una instantánea. */
  replaceAll(ds: DataSet, reason: string) {
    return this.run(async () => {
      if (!this.storage) throw new Error('Almacenamiento no disponible');
      const errors = checkIntegrity(ds).filter((i) => i.level === 'error');
      if (errors.length) throw new LedgerError(errors[0]!.message);
      if (this.ds.transactions.length) await this.storage.saveSnapshot(this.ds, `Antes de: ${reason}`);
      const settings = { ...ds.settings, lockEnabled: this.ds.settings.lockEnabled };
      if (this.ds.settings.lockHash) settings.lockHash = this.ds.settings.lockHash;
      if (this.ds.settings.lockSalt) settings.lockSalt = this.ds.settings.lockSalt;
      const next = { ...ds, accounts: ensureSystemAccounts(ds.accounts), settings };
      await this.storage.replaceAll(next);
      this.ds = next;
      this.emit();
    });
  }

  loadDemo() {
    return this.replaceAll(demoDataSet(today()), 'cargar datos de ejemplo');
  }

  resetAll() {
    return this.replaceAll({ ...emptyDataSet(), accounts: initialAccounts(), settings: { ...this.ds.settings, onboarded: false } }, 'borrar todo');
  }

  listSnapshots() {
    return this.storage?.listSnapshots() ?? Promise.resolve([]);
  }
  async restoreSnapshot(id: string) {
    const s = await this.storage?.getSnapshot(id);
    if (!s) throw new Error('Instantánea no encontrada');
    await this.replaceAll(s.data, 'restaurar instantánea');
  }
  snapshotNow(reason: string) {
    return this.storage?.saveSnapshot(this.ds, reason) ?? Promise.resolve();
  }
}

export const store = new AppStore();

/** Re-render ante cualquier cambio del store. */
export function useStore(): AppStore {
  const [, setTick] = useState(0);
  const seen = store.version;
  useEffect(() => {
    const unsub = store.subscribe(() => setTick((t) => t + 1));
    // si el store cambió entre el render y la suscripción (p. ej. init muy rápido), re-render
    if (store.version !== seen) setTick((t) => t + 1);
    return unsub;
  }, []);
  return store;
}
