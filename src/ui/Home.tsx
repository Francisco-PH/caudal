import { budgetReport, emergencyCoverage } from '../domain/budgets';
import { cardStatus } from '../domain/credit';
import { addDays, formatDate, formatMonth, monthKey, monthStart, today } from '../domain/dates';
import { indexById } from '../domain/ledger';
import { formatBp, ratioBp } from '../domain/money';
import { dueOccurrences, upcoming } from '../domain/recurring';
import { assetAllocation, flows, monthlySeries, netWorthAt, netWorthChange } from '../domain/reports';
import { store } from '../state/store';
import { AreaChart, Donut, IncomeExpenseBars, sliceColor } from './charts';
import { categoryLabel } from './helpers';
import { attempt, go, Icon, IS_PREVIEW, Money, Section } from './kit';

export function Home(p: { onAdd: () => void; onNewAccount: () => void }) {
  const ds = store.ds;
  const t = today();
  const hasAccounts = ds.accounts.some((a) => !a.system && ['asset', 'liability'].includes(kindGroup(a.kind)));
  const hide = ds.settings.hideAmounts;
  const eye = (
    <button class="icon-btn" aria-label={hide ? 'Mostrar importes' : 'Ocultar importes'} onClick={() => store.saveSettings({ hideAmounts: !hide })}>
      {hide ? <Icon.eyeOff /> : <Icon.eye />}
    </button>
  );

  if (!hasAccounts) {
    return (
      <div class="page">
        <div class="topbar">
          <h1 class="display" style={{ fontWeight: 500 }}>Caudal</h1>
        </div>
        <div class="card pad" style={{ marginTop: 8 }}>
          <div class="eyebrow">Bienvenido</div>
          <h2 class="display" style={{ fontSize: 28, margin: '8px 0 6px', fontWeight: 500 }}>Tu centro de control financiero.</h2>
          <p class="soft" style={{ margin: '0 0 18px' }}>
            Empieza agregando tus cuentas con su saldo actual: bancos, efectivo, tarjetas, inversiones y créditos. Todo se guarda solo en este dispositivo.
          </p>
          <button class="btn accent block" onClick={p.onNewAccount}>
            Agregar mi primera cuenta
          </button>
          <button class="btn block" style={{ marginTop: 10 }} onClick={() => attempt(() => store.loadDemo(), 'Datos de ejemplo cargados')}>
            Explorar con datos de ejemplo
          </button>
          <p class="hint" style={{ textAlign: 'center' }}>Los datos de ejemplo son ficticios. Puedes borrarlos después en Ajustes.</p>
        </div>
      </div>
    );
  }

  const snap = netWorthAt(ds, t);
  const mk = monthKey(t);
  const month = flows(ds, monthStart(t), t);
  const change = netWorthChange(ds, monthStart(t), t);
  const series = monthlySeries(ds, t, 12);
  const firstWithData = series.findIndex((s) => s.netWorth !== 0 || s.income !== 0 || s.expense !== 0);
  const trimmed = firstWithData > 0 ? series.slice(firstWithData) : series;
  const alloc = assetAllocation(snap, ds);
  const cov = emergencyCoverage(ds, t);
  const byId = indexById(ds.accounts);
  const cards = ds.accounts.filter((a) => a.kind === 'credit_card' && !a.archived).map((a) => ({ a, st: cardStatus(a, ds.transactions, ds.installmentPlans, t)! })).filter((x) => x.st);
  // solo la ocurrencia más antigua: registrar en orden evita saltarse fechas
  const due = ds.recurring.flatMap((r) => {
    const occ = dueOccurrences(r, t, 24);
    return occ.length ? [{ r, d: occ[0]!, more: occ.length - 1 }] : [];
  });
  const soon = ds.recurring.flatMap((r) => upcoming(r, addDays(t, 1), 10).slice(0, 1).map((d) => ({ r, d })));
  const budgetAlerts = budgetReport(ds, mk, t).filter((l) => l.state !== 'ok');
  const totalLimit = cards.reduce((s, c) => s + (c.a.creditCard?.creditLimit ?? 0), 0);
  const totalCardDebt = cards.reduce((s, c) => s + Math.max(0, c.st.balance), 0);
  const lastBackup = ds.settings.lastBackupAt ? Date.parse(ds.settings.lastBackupAt) : 0;
  const needsBackup = !IS_PREVIEW && ds.transactions.length >= 10 && Date.now() - lastBackup > 14 * 86400000;
  const staleQuotes = ds.holdings.some((h) => {
    const q = ds.prices.filter((x) => x.holdingId === h.id).sort((a, b) => b.date.localeCompare(a.date))[0];
    return q && q.date < addDays(t, -7);
  });

  return (
    <div class="page">
      <div class="topbar">
        <div>
          <h1 class="sr">Inicio</h1>
          <div class="eyebrow">{formatDate(t, 'long')}</div>
        </div>
        {eye}
      </div>

      <div class="card hero">
        <div class="eyebrow">Patrimonio neto</div>
        <div class="amount display">
          <Money v={snap.netWorth} />
        </div>
        <div class="delta">
          <span class={`pill ${change.change >= 0 ? 'pos' : 'neg'}`}>
            <Money v={change.change} signed /> {change.changeBp !== null && <span>· {formatBp(change.changeBp)}</span>}
          </span>
          <span class="muted">en {formatMonth(mk).split(' ')[0]}</span>
        </div>
        <div style={{ margin: '14px -6px 0' }}>
          <AreaChart points={trimmed.map((s) => ({ key: s.key, value: s.netWorth }))} label="Evolución del patrimonio" />
        </div>
      </div>

      {needsBackup && (
        <div class="banner">
          <span>⚠︎</span>
          <span style={{ flex: 1 }}>
            {ds.settings.lastBackupAt ? `Tu último respaldo tiene más de 14 días.` : 'Aún no tienes un respaldo.'} Tus datos solo viven en este dispositivo.
          </span>
          <button class="btn small" onClick={() => go('mas/ajustes')}>Respaldar</button>
        </div>
      )}

      {snap.missingFx.length > 0 && (
        <div class="banner">
          <span>⚠︎</span>
          <span>Faltan tipos de cambio para {snap.missingFx.join(', ')}. Esas cuentas no se suman al patrimonio hasta que registres uno en Ajustes.</span>
        </div>
      )}

      <div class="grid2" style={{ marginTop: 10 }}>
        <Stat label="Activos" v={snap.assets} />
        <Stat label="Pasivos" v={snap.liabilities} />
        <Stat label="Liquidez" v={snap.liquid} sub="Efectivo, bancos y ahorro" />
        <Stat label="Patrimonio líquido" v={snap.liquidNetWorth} sub="Liquidez + inversiones − tarjetas" />
      </div>

      <Section title={`Este mes · ${formatMonth(mk).split(' ')[0]}`} action={<button class="link" onClick={() => go('movimientos')}>Movimientos</button>}>
        <div class="card">
          <div class="grid2" style={{ gap: 0 }}>
            <Stat flat label="Ingresos" v={month.income} tone="pos" />
            <Stat flat label="Gastos" v={month.expense} />
            <Stat flat label="Resultado" v={month.savings} tone={month.savings >= 0 ? 'pos' : 'neg'} sub={`Tasa de ahorro ${formatBp(month.savingsRateBp, 0)}`} />
            <Stat flat label="Flujo de efectivo" v={month.netCashFlow} sub="Entradas − salidas de cuentas líquidas" />
          </div>
          <div style={{ padding: '4px 12px 10px' }}>
            <IncomeExpenseBars points={series.slice(-6)} />
            <div class="legend" style={{ padding: '0 4px' }}>
              <span><i style={{ background: 'var(--chart-1)' }} />Ingresos</span>
              <span><i style={{ background: 'var(--chart-2)' }} />Gastos</span>
            </div>
          </div>
        </div>
      </Section>

      <Section title="Qué movió tu patrimonio">
        <div class="card">
          <Kv k="Resultado (ingresos − gastos)" v={change.netIncome} />
          <Kv k="Plusvalía no realizada" v={change.unrealizedChange} />
          {change.equityFlows !== 0 && <Kv k="Saldos iniciales y ajustes" v={change.equityFlows} />}
          {change.other !== 0 && <Kv k="Tipo de cambio y otros" v={change.other} />}
          <Kv k="Variación total" v={change.change} strong />
        </div>
        <p class="hint">Transferencias, pagos de tarjeta y aportaciones a inversión no cambian tu patrimonio: solo mueven dinero entre tus cuentas.</p>
      </Section>

      {(cards.length > 0 || due.length > 0 || soon.length > 0 || budgetAlerts.length > 0) && (
        <Section title="Atención">
          <div class="card">
            <ul class="list">
              {due.map(({ r, d, more }) => (
                <li>
                  <div class="row">
                    <div class="ico">↻</div>
                    <div class="main">
                      <div class="title">{r.name}</div>
                      <div class="subtitle">Pendiente del {formatDate(d)}{more > 0 ? ` · ${more} más después` : ''}</div>
                    </div>
                    <button class="btn small accent" onClick={() => attempt(() => store.registerRecurring(r, d), 'Registrado')}>
                      Registrar
                    </button>
                  </div>
                </li>
              ))}
              {cards.map(({ a, st }) => (
                <li>
                  <button class="row" onClick={() => go(`cuentas/${a.id}`)}>
                    <div class="ico">▬</div>
                    <div class="main">
                      <div class="title">{a.name}</div>
                      <div class="subtitle">
                        {st.noInterestRemaining > 0 ? `Pagar antes del ${formatDate(st.dueDate)} · ${st.daysToDue >= 0 ? `faltan ${st.daysToDue} días` : 'vencido'}` : `Sin pago pendiente · próximo corte ${formatDate(st.nextCut)}`}
                      </div>
                    </div>
                    <div class="end">
                      <div class={`a ${st.noInterestRemaining > 0 && st.daysToDue <= 3 ? 'warn' : ''}`}>
                        <Money v={st.noInterestRemaining} />
                      </div>
                      <div class="b">para no generar intereses</div>
                    </div>
                  </button>
                </li>
              ))}
              {budgetAlerts.slice(0, 3).map((l) => (
                <li>
                  <button class="row" onClick={() => go('mas/presupuestos')}>
                    <div class="ico">◔</div>
                    <div class="main">
                      <div class="title">{categoryLabel(l.category, byId)}</div>
                      <div class="subtitle">{l.state === 'over' ? 'Presupuesto excedido' : l.state === 'risk' ? 'Al ritmo actual lo excederás' : 'Llevas más del 80 %'}</div>
                    </div>
                    <div class="end">
                      <div class={`a ${l.state === 'over' ? 'neg' : 'warn'}`}>
                        <Money v={l.spent} />
                      </div>
                      <div class="b">
                        de <Money v={l.budget.amount} />
                      </div>
                    </div>
                  </button>
                </li>
              ))}
              {soon.map(({ r, d }) => (
                <li>
                  <div class="row">
                    <div class="ico">◷</div>
                    <div class="main">
                      <div class="title">{r.name}</div>
                      <div class="subtitle">Próximo: {formatDate(d)}</div>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </Section>
      )}

      <Section title="Indicadores">
        <div class="grid2">
          <Indicator label="Endeudamiento" value={formatBp(snap.debtRatioBp)} sub="Pasivos / activos" />
          <Indicator label="Fondo de emergencia" value={cov.months === null ? '—' : `${cov.months.toLocaleString('es-MX')} meses`} sub="Liquidez / gasto esencial mensual" />
          <Indicator label="Uso de crédito" value={totalLimit ? formatBp(ratioBp(totalCardDebt, totalLimit), 0) : '—'} sub="Deuda en tarjetas / límite" />
          <Indicator label="Inversión" value={formatBp(ratioBp(snap.investments, snap.assets), 0)} sub="Inversiones / activos" />
        </div>
        {snap.unrealized !== 0 && (
          <p class="hint">
            Plusvalía no realizada acumulada: <Money v={snap.unrealized} signed tone />
            {staleQuotes ? ' · algunos precios tienen más de 7 días' : ''}
          </p>
        )}
      </Section>

      {alloc.length > 0 && (
        <Section title="Distribución de activos" action={<button class="link" onClick={() => go('inversiones')}>Portafolio</button>}>
          <div class="card pad" style={{ display: 'flex', gap: 16, alignItems: 'center' }}>
            <Donut slices={alloc} />
            <div style={{ flex: 1, minWidth: 0 }}>
              {alloc.slice(0, 6).map((s, i) => (
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, fontSize: 14, padding: '4px 0' }}>
                  <span class="soft" style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    <i style={{ display: 'inline-block', width: 9, height: 9, borderRadius: 3, background: sliceColor(i), marginRight: 8 }} />
                    {s.label}
                  </span>
                  <span class="num">{formatBp(ratioBp(s.amount, snap.assets), 0)}</span>
                </div>
              ))}
            </div>
          </div>
        </Section>
      )}
    </div>
  );
}

function kindGroup(k: string): string {
  return ['credit_card', 'loan', 'other_liability'].includes(k) ? 'liability' : ['income', 'expense', 'equity'].includes(k) ? k : 'asset';
}

function Stat(p: { label: string; v: number; sub?: string; tone?: 'pos' | 'neg'; flat?: boolean }) {
  const inner = (
    <div class="stat">
      <div class="label">{p.label}</div>
      <div class={`value ${p.tone ?? ''}`}>
        <Money v={p.v} />
      </div>
      {p.sub && <div class="sub">{p.sub}</div>}
    </div>
  );
  return p.flat ? inner : <div class="card">{inner}</div>;
}

function Indicator(p: { label: string; value: string; sub: string }) {
  return (
    <div class="card stat">
      <div class="label">{p.label}</div>
      <div class={`value num ${store.ds.settings.hideAmounts ? '' : ''}`}>{p.value}</div>
      <div class="sub">{p.sub}</div>
    </div>
  );
}

function Kv(p: { k: string; v: number; strong?: boolean }) {
  return (
    <div class="kv" style={p.strong ? { fontWeight: 650 } : undefined}>
      <span class="k">{p.k}</span>
      <Money v={p.v} signed tone={!p.strong} />
    </div>
  );
}
