import { isISODate } from './dates';
import { indexById, LedgerError, validateTransaction } from './ledger';
import { type DataSet, defaultSettings, KIND_GROUP, SCHEMA_VERSION, STORE_NAMES } from './types';

export interface IntegrityIssue {
  level: 'error' | 'warning';
  message: string;
  ref?: string;
}

/** Revisión completa de consistencia contable y referencial. */
export function checkIntegrity(ds: DataSet): IntegrityIssue[] {
  const issues: IntegrityIssue[] = [];
  const accounts = indexById(ds.accounts);
  const holdings = indexById(ds.holdings);
  const ids = new Set<string>();
  for (const name of STORE_NAMES) {
    for (const r of ds[name] as { id: string }[]) {
      if (!r.id) issues.push({ level: 'error', message: `Registro sin id en ${name}` });
      else if (ids.has(`${name}:${r.id}`)) issues.push({ level: 'error', message: `Id duplicado en ${name}`, ref: r.id });
      ids.add(`${name}:${r.id}`);
    }
  }
  for (const a of ds.accounts) {
    if (!(a.kind in KIND_GROUP)) issues.push({ level: 'error', message: `Tipo de cuenta desconocido: ${a.kind}`, ref: a.id });
    if (a.parentId && !accounts.has(a.parentId)) issues.push({ level: 'warning', message: `Subcategoría sin categoría padre: ${a.name}`, ref: a.id });
  }
  for (const t of ds.transactions) {
    try {
      validateTransaction(t, accounts, holdings);
    } catch (e) {
      issues.push({ level: 'error', message: `${t.date} ${t.description}: ${(e as Error).message}`, ref: t.id });
    }
  }
  for (const h of ds.holdings) if (!accounts.has(h.accountId)) issues.push({ level: 'error', message: `Instrumento sin cuenta: ${h.symbol}`, ref: h.id });
  for (const p of ds.prices) {
    if (!holdings.has(p.holdingId)) issues.push({ level: 'warning', message: 'Precio de instrumento inexistente', ref: p.id });
    if (!isISODate(p.date) || !/^-?\d+$/.test(p.priceE8)) issues.push({ level: 'error', message: 'Precio con formato inválido', ref: p.id });
  }
  for (const pl of ds.installmentPlans) {
    if (!accounts.has(pl.cardAccountId)) issues.push({ level: 'error', message: 'Plan MSI sin tarjeta', ref: pl.id });
    if (!ds.transactions.some((t) => t.id === pl.txId)) issues.push({ level: 'warning', message: `Plan MSI sin compra asociada: ${pl.description}`, ref: pl.id });
  }
  for (const b of ds.budgets) if (!accounts.has(b.categoryId)) issues.push({ level: 'warning', message: 'Presupuesto de categoría inexistente', ref: b.id });
  // posiciones negativas
  const qty = new Map<string, number>();
  for (const t of [...ds.transactions].sort((a, b) => a.date.localeCompare(b.date))) {
    for (const p of t.postings) {
      if (!p.holdingId) continue;
      const q = (qty.get(p.holdingId) ?? 0) + (p.quantity ?? 0);
      qty.set(p.holdingId, q);
      if (q < 0) issues.push({ level: 'error', message: `Posición negativa en ${holdings.get(p.holdingId)?.symbol ?? p.holdingId} al ${t.date}`, ref: t.id });
    }
  }
  return issues;
}

/**
 * Valida y normaliza datos importados (respaldo JSON). Lanza si la estructura es inválida;
 * no confía en el contenido: todo se revalida.
 */
export function parseBackup(raw: unknown): DataSet {
  if (!raw || typeof raw !== 'object') throw new LedgerError('Archivo de respaldo inválido');
  const o = raw as Record<string, unknown>;
  if (o.app !== 'caudal') throw new LedgerError('El archivo no es un respaldo de Caudal');
  const data = o.data as Record<string, unknown> | undefined;
  if (!data || typeof data !== 'object') throw new LedgerError('Respaldo sin datos');
  const version = Number(o.schemaVersion ?? 1);
  if (version > SCHEMA_VERSION) throw new LedgerError('El respaldo es de una versión más nueva de la app');
  const ds = { settings: { ...defaultSettings(), ...((data.settings as object) ?? {}), id: 'settings' } } as DataSet;
  for (const name of STORE_NAMES) {
    const arr = data[name];
    if (arr !== undefined && !Array.isArray(arr)) throw new LedgerError(`Sección inválida: ${name}`);
    (ds as unknown as Record<string, unknown>)[name] = (arr as unknown[] | undefined) ?? [];
  }
  const errors = checkIntegrity(ds).filter((i) => i.level === 'error');
  if (errors.length) throw new LedgerError(`El respaldo tiene ${errors.length} error(es): ${errors[0]!.message}`);
  return ds;
}
