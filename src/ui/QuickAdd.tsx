import { useMemo, useState } from 'preact/hooks';
import { addDays, formatDate, today } from '../domain/dates';
import { buildExpense, buildIncome, buildTransfer, groupOf, indexById, nowIso, uid } from '../domain/ledger';
import { formatMoney, minorToInput, parseMoney } from '../domain/money';
import type { InstallmentPlan, Transaction } from '../domain/types';
import { store } from '../state/store';
import { balanceAccounts, categories, categoryLabel, frequentCategories, glyphFor, payingAccounts } from './helpers';
import { attempt, Field, haptic, Icon, Seg, Sheet, Text, toast } from './kit';

type Mode = 'expense' | 'income' | 'transfer';

const MSI = [0, 3, 6, 9, 12, 18, 24];

/**
 * Captura rápida. Objetivo de diseño: un gasto cotidiano en 3 toques
 * (+ → monto → categoría → Guardar). La cuenta y la fecha recuerdan el último uso.
 */
export function QuickAdd(p: { onClose: () => void; edit?: Transaction; initialMode?: Mode }) {
  const ds = store.ds;
  const byId = indexById(ds.accounts);
  const editInfo = useMemo(() => (p.edit ? decompose(p.edit) : null), [p.edit]);
  const paying = payingAccounts(ds);
  const all = balanceAccounts(ds);
  const lastAccount = localStorage.getItem('caudal.lastAccount') ?? ds.settings.defaultAccountId;
  const [mode, setMode] = useState<Mode>(editInfo?.mode ?? p.initialMode ?? 'expense');
  const [amount, setAmount] = useState(editInfo ? minorToInput(editInfo.amount) : '');
  const [cat, setCat] = useState<string | undefined>(editInfo?.categoryId);
  const [acct, setAcct] = useState<string | undefined>(editInfo?.accountId ?? (paying.find((a) => a.id === lastAccount) ?? paying[0])?.id);
  const [toAcct, setToAcct] = useState<string | undefined>(editInfo?.toAccountId);
  const [toAmount, setToAmount] = useState('');
  const [date, setDate] = useState(p.edit?.date ?? today());
  const [desc, setDesc] = useState(p.edit?.description ?? '');
  const [note, setNote] = useState(p.edit?.note ?? '');
  const [msi, setMsi] = useState(0);
  const [showAllCats, setShowAllCats] = useState(false);
  const [more, setMore] = useState(!!p.edit);
  const [err, setErr] = useState('');

  const account = acct ? byId.get(acct) : undefined;
  const toAccount = toAcct ? byId.get(toAcct) : undefined;
  const cur = account?.currency ?? 'MXN';
  const minor = parseMoney(amount || '0', cur) ?? 0;
  const catList = mode === 'transfer' ? [] : showAllCats ? categories(ds, mode) : frequentCategories(ds, mode, 8);
  const isCard = account?.kind === 'credit_card';
  const crossCurrency = mode === 'transfer' && account && toAccount && account.currency !== toAccount.currency;

  const press = (k: string) => {
    haptic();
    setErr('');
    setAmount((a) => {
      if (k === 'del') return a.slice(0, -1);
      if (k === '.') return a.includes('.') ? a : (a || '0') + '.';
      const [, dec] = a.split('.');
      if (dec !== undefined && dec.length >= 2) return a;
      if (a === '0') return k;
      if (a.replace('.', '').length >= 11) return a;
      return a + k;
    });
  };

  const canSave = minor > 0 && !!account && (mode === 'transfer' ? !!toAccount && toAccount.id !== account.id && (!crossCurrency || (parseMoney(toAmount, toAccount.currency) ?? 0) > 0) : !!cat);

  const save = async () => {
    if (!account) return setErr('Elige una cuenta');
    try {
      let tx: Transaction;
      const category = cat ? byId.get(cat) : undefined;
      const base = { date, description: desc.trim() || (category ? category.name : mode === 'transfer' ? `Transferencia a ${toAccount?.name}` : 'Movimiento'), ...(note ? { note } : {}), ...(p.edit ? { id: p.edit.id } : {}) };
      if (mode === 'expense') tx = buildExpense({ ...base, amount: minor, category: category!, from: account });
      else if (mode === 'income') tx = buildIncome({ ...base, amount: minor, category: category!, to: account });
      else {
        const toMinor = crossCurrency ? (parseMoney(toAmount, toAccount!.currency) ?? 0) : undefined;
        tx = buildTransfer({ ...base, amount: minor, from: account, to: toAccount!, ...(toMinor ? { toAmount: toMinor } : {}) });
      }
      if (p.edit) {
        tx.createdAt = p.edit.createdAt;
        if (p.edit.recurringId) tx.recurringId = p.edit.recurringId;
        if (p.edit.tags) tx.tags = p.edit.tags;
        if (p.edit.paymentMethod) tx.paymentMethod = p.edit.paymentMethod;
        const plan = store.ds.installmentPlans.find((x) => x.txId === tx.id);
        const ok = await attempt(async () => {
          if (plan && account.kind === 'credit_card' && mode === 'expense') {
            tx.installmentPlanId = plan.id;
            // el plan MSI sigue a la compra editada
            await store.apply({ put: { transactions: [{ ...tx, updatedAt: nowIso() }], installmentPlans: [{ ...plan, total: minor, purchaseDate: date, cardAccountId: account.id, description: tx.description }] } });
          } else if (plan) {
            await store.apply({ put: { transactions: [{ ...tx, updatedAt: nowIso() }] }, del: { installmentPlans: [plan.id] } });
          } else await store.updateTransaction(tx);
        }, 'Movimiento actualizado');
        if (ok) p.onClose();
        return;
      }
      let plan: InstallmentPlan | undefined;
      if (mode === 'expense' && isCard && msi > 0) {
        plan = { id: uid('p_'), cardAccountId: account.id, txId: tx.id, description: tx.description, total: minor, months: msi, purchaseDate: date, createdAt: nowIso() };
        tx.installmentPlanId = plan.id;
      }
      await store.addTransaction(tx, plan ? { plan } : {});
      localStorage.setItem('caudal.lastAccount', account.id);
      const id = tx.id;
      toast(`${mode === 'expense' ? 'Gasto' : mode === 'income' ? 'Ingreso' : 'Transferencia'} de ${formatMoney(minor, cur)} guardado`, () => void store.deleteTransaction(id));
      p.onClose();
    } catch (e) {
      setErr((e as Error).message);
    }
  };

  const accountChoices = mode === 'transfer' ? all : mode === 'income' ? all.filter((a) => groupOf(a) === 'asset') : paying;

  return (
    <Sheet title={p.edit ? 'Editar movimiento' : 'Nuevo movimiento'} onClose={p.onClose} action={{ label: 'Guardar', onClick: save, disabled: !canSave }}>
      {!p.edit && (
        <Seg
          label="Tipo"
          value={mode}
          onChange={(m) => {
            setMode(m);
            setCat(undefined);
            setMsi(0);
            // un ingreso no puede depositarse en una tarjeta: vuelve a una cuenta válida
            if (m === 'income' && account && groupOf(account) !== 'asset') setAcct(all.find((a) => groupOf(a) === 'asset')?.id);
          }}
          options={[
            ['expense', 'Gasto'],
            ['income', 'Ingreso'],
            ['transfer', 'Transferencia'],
          ]}
        />
      )}
      <div class="qa-amount" aria-live="polite">
        <div class={`v display num ${minor ? '' : 'zero'}`}>{formatMoney(minor, cur)}</div>
        {cur !== 'MXN' && <div class="muted">{cur}</div>}
      </div>

      <div class="chips" role="group" aria-label={mode === 'income' ? 'Cuenta destino' : 'Cuenta'}>
        {accountChoices.map((a) => (
          <button class="chip" aria-pressed={acct === a.id} onClick={() => setAcct(a.id)}>
            {a.name}
          </button>
        ))}
        {!accountChoices.length && <span class="muted" style={{ fontSize: 14 }}>Primero agrega una cuenta en la pestaña Cuentas.</span>}
      </div>

      {mode === 'transfer' ? (
        <>
          <div class="eyebrow" style={{ margin: '10px 2px 4px' }}>Hacia</div>
          <div class="chips" role="group" aria-label="Cuenta destino">
            {all
              .filter((a) => a.id !== acct)
              .map((a) => (
                <button class="chip" aria-pressed={toAcct === a.id} onClick={() => setToAcct(a.id)}>
                  {a.name}
                </button>
              ))}
          </div>
          {toAccount && groupOf(toAccount) === 'liability' && <div class="hint">Pago de pasivo: reduce la deuda y no se cuenta como gasto (el gasto se reconoció al comprar).</div>}
          {toAccount?.kind === 'investment' && <div class="hint">Aportación a inversión: no es gasto. Registra la compra del instrumento en Inversiones.</div>}
          {crossCurrency && (
            <Field label={`Monto recibido en ${toAccount!.currency}`}>
              <Text inputMode="decimal" value={toAmount} onValue={setToAmount} placeholder="0.00" />
            </Field>
          )}
        </>
      ) : (
        <>
          <div class="cat-grid" role="group" aria-label="Categoría">
            {catList.map((c) => (
              <button class="cat" aria-pressed={cat === c.id} onClick={() => setCat(c.id)}>
                <span class="g" aria-hidden="true">{glyphFor(c, byId)}</span>
                <span>{c.parentId ? c.name : c.name}</span>
              </button>
            ))}
          </div>
          <button class="btn small" style={{ width: '100%' }} onClick={() => setShowAllCats((v) => !v)}>
            {showAllCats ? 'Ver frecuentes' : 'Todas las categorías'}
          </button>
        </>
      )}

      <div class="keypad" aria-label="Teclado numérico">
        {['1', '2', '3', '4', '5', '6', '7', '8', '9', '.', '0', 'del'].map((k) => (
          <button class="key num" onClick={() => press(k)} aria-label={k === 'del' ? 'Borrar' : k === '.' ? 'Punto decimal' : k}>
            {k === 'del' ? <Icon.del /> : k}
          </button>
        ))}
      </div>

      <div class="chips" style={{ marginTop: 12 }} role="group" aria-label="Fecha">
        <button class="chip" aria-pressed={date === today()} onClick={() => setDate(today())}>
          Hoy
        </button>
        <button class="chip" aria-pressed={date === addDays(today(), -1)} onClick={() => setDate(addDays(today(), -1))}>
          Ayer
        </button>
        <label class="chip" style={{ position: 'relative' }}>
          {date !== today() && date !== addDays(today(), -1) ? formatDate(date) : 'Otra fecha'}
          <input type="date" value={date} onInput={(e) => (e.target as HTMLInputElement).value && setDate((e.target as HTMLInputElement).value)} style={{ position: 'absolute', inset: 0, opacity: 0 }} aria-label="Elegir fecha" />
        </label>
        <button class="chip" aria-pressed={more} onClick={() => setMore((m) => !m)}>
          Detalles
        </button>
      </div>

      {mode === 'expense' && isCard && !p.edit && (
        <>
          <div class="eyebrow" style={{ margin: '12px 2px 4px' }}>Meses sin intereses</div>
          <div class="chips" role="group" aria-label="Meses sin intereses">
            {MSI.map((m) => (
              <button class="chip" aria-pressed={msi === m} onClick={() => setMsi(m)}>
                {m ? `${m} MSI` : 'De contado'}
              </button>
            ))}
          </div>
          {msi > 0 && minor > 0 && <div class="hint">Se reconoce el gasto completo hoy; tu pago para no generar intereses solo incluye {formatMoney(Math.ceil(minor / msi), cur)} por corte.</div>}
        </>
      )}

      {more && (
        <>
          <Field label="Descripción">
            <Text value={desc} onValue={setDesc} placeholder={cat ? byId.get(cat)?.name : 'Opcional'} maxLength={120} />
          </Field>
          <Field label="Nota">
            <Text value={note} onValue={setNote} placeholder="Opcional" maxLength={500} />
          </Field>
          {cat && <div class="hint">Categoría: {categoryLabel(byId.get(cat)!, byId)}</div>}
        </>
      )}
      {err && <div class="error-text" role="alert">{err}</div>}
      <button class="btn accent block" style={{ marginTop: 16 }} disabled={!canSave} onClick={save}>
        Guardar
      </button>
    </Sheet>
  );
}

/** Interpreta un movimiento simple para editarlo en la captura rápida. */
export function decompose(t: Transaction): { mode: Mode; amount: number; categoryId?: string; accountId?: string; toAccountId?: string } | null {
  const byId = indexById(store.ds.accounts);
  const g = (id: string) => {
    const a = byId.get(id);
    return a ? groupOf(a) : undefined;
  };
  if (t.postings.length !== 2) return null;
  const [a, b] = t.postings as [Transaction['postings'][0], Transaction['postings'][0]];
  if (t.kind === 'expense') {
    const c = g(a.accountId) === 'expense' ? a : b;
    const f = c === a ? b : a;
    return { mode: 'expense', amount: c.amount, categoryId: c.accountId, accountId: f.accountId };
  }
  if (t.kind === 'income') {
    const c = g(a.accountId) === 'income' ? a : b;
    const f = c === a ? b : a;
    return { mode: 'income', amount: -c.amount, categoryId: c.accountId, accountId: f.accountId };
  }
  if (t.kind === 'transfer' || t.kind === 'card_payment') {
    const from = a.amount < 0 ? a : b;
    const to = from === a ? b : a;
    return { mode: 'transfer', amount: to.amount, accountId: from.accountId, toAccountId: to.accountId };
  }
  return null;
}
