// @vitest-environment happy-dom
import 'fake-indexeddb/auto';
import { IDBFactory } from 'fake-indexeddb';
import { render } from 'preact';
import { act } from 'preact/test-utils';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { AppStore, store } from '../src/state/store';
import { idbStorage, openIdb } from '../src/storage/db';
import { App } from '../src/ui/App';
import { netWorthAt, flows } from '../src/domain/reports';
import { today, monthStart } from '../src/domain/dates';

/** Pruebas de extremo a extremo de los flujos principales sobre un DOM real (happy-dom) + IndexedDB. */

let root: HTMLElement;
let factory: IDBFactory;
let dbName: string;

const tick = () => act(async () => { await new Promise((r) => setTimeout(r, 0)); });
async function flush(n = 6) { for (let i = 0; i < n; i++) await tick(); }

function byText(text: string | RegExp, selector = 'button'): HTMLElement {
  const els = [...root.querySelectorAll<HTMLElement>(selector)].filter((e) => (typeof text === 'string' ? e.textContent?.trim() === text : text.test(e.textContent ?? '')));
  if (!els.length) throw new Error(`No encontré ${selector} con texto ${text}`);
  return els[els.length - 1]!;
}
async function click(el: HTMLElement) { await act(async () => { el.click(); }); await flush(); }
async function type(el: HTMLInputElement, value: string) {
  await act(async () => { el.value = value; el.dispatchEvent(new Event('input', { bubbles: true })); });
}
async function select(el: HTMLSelectElement, value: string) {
  await act(async () => { el.value = value; el.dispatchEvent(new Event('change', { bubbles: true })); });
}
function fieldInput(label: string): HTMLInputElement {
  const l = [...root.querySelectorAll('label.field')].find((x) => x.querySelector('span')?.textContent?.startsWith(label));
  if (!l) throw new Error(`Campo ${label} no encontrado`);
  return l.querySelector('input, select') as HTMLInputElement;
}
async function keypad(digits: string) { for (const d of digits) await click(root.querySelector<HTMLElement>(`.keypad button[aria-label="${d === '.' ? 'Punto decimal' : d}"]`)!); }

beforeEach(async () => {
  factory = new IDBFactory();
  dbName = 'ui' + Math.random();
  (globalThis as unknown as { confirm: () => boolean }).confirm = () => true;
  localStorage.clear();
  location.hash = '#/inicio';
  root = document.createElement('div');
  document.body.appendChild(root);
  const db = await openIdb(factory, dbName);
  // reinicia el store compartido con una base nueva
  Object.assign(store, new AppStore());
  await store.init(idbStorage(db));
  await act(async () => render(<App />, root));
  await flush();
});
afterEach(() => { render(null, root); root.remove(); });

describe('flujo completo en la interfaz', () => {
  it('bienvenida → crear cuenta con saldo → registrar gasto rápido → persiste tras reabrir', async () => {
    expect(root.textContent).toContain('Tu centro de control financiero');
    await click(byText('Agregar mi primera cuenta'));
    await type(fieldInput('Nombre'), 'Banco Ficticio');
    await type(fieldInput('Saldo actual'), '10,000');
    await click(byText('Guardar', '.sheet header button'));
    expect(location.hash).toMatch(/#\/cuentas\/a_/);
    await act(async () => { location.hash = '#/inicio'; window.dispatchEvent(new HashChangeEvent('hashchange')); });
    await flush();
    expect(root.textContent).toContain('Patrimonio neto');
    expect(root.textContent).toContain('$10,000.00');

    // captura rápida: + → monto → categoría → guardar
    await click(root.querySelector<HTMLElement>('.fab')!);
    await keypad('245.5');
    await click(byText(/Supermercado/, '.cat'));
    await click(byText('Guardar', '.sheet header button'));
    expect(root.querySelector('.toast')?.textContent).toContain('Gasto de $245.50 guardado');
    expect(netWorthAt(store.ds, today()).netWorth).toBe(10_000_00 - 245_50);
    expect(flows(store.ds, monthStart(today()), today()).expense).toBe(245_50);

    // reabrir la base: equivale a cerrar y abrir la app
    const db2 = await openIdb(factory, dbName);
    const loaded = await idbStorage(db2).loadAll();
    expect(netWorthAt(loaded, today()).netWorth).toBe(9_754_50);
    expect(loaded.transactions.filter((t) => t.kind === 'expense')).toHaveLength(1);
  });

  it('deshacer un gasto recién registrado', async () => {
    await click(byText('Explorar con datos de ejemplo'));
    const before = store.ds.transactions.length;
    await click(root.querySelector<HTMLElement>('.fab')!);
    await keypad('99');
    await click(root.querySelector<HTMLElement>('.cat')!);
    await click(byText('Guardar', '.sheet header button'));
    expect(store.ds.transactions.length).toBe(before + 1);
    await click(byText('Deshacer'));
    expect(store.ds.transactions.length).toBe(before);
  });

  it('transferencia a tarjeta se registra como pago y no como gasto', async () => {
    await click(byText('Explorar con datos de ejemplo'));
    const expenseBefore = flows(store.ds, monthStart(today()), today()).expense;
    await click(root.querySelector<HTMLElement>('.fab')!);
    await click(byText('Transferencia', '.seg button'));
    await click(byText('Cuenta nómina', '.chips[aria-label="Cuenta"] .chip'));
    await click(byText('Tarjeta Oro', '.chips[aria-label="Cuenta destino"] .chip'));
    expect(root.textContent).toContain('Pago de pasivo');
    await keypad('1000');
    await click(byText('Guardar', '.sheet header button'));
    const last = store.ds.transactions.at(-1)!;
    expect(last.kind).toBe('card_payment');
    expect(flows(store.ds, monthStart(today()), today()).expense).toBe(expenseBefore);
  });

  it('compra a meses sin intereses crea su plan', async () => {
    await click(byText('Explorar con datos de ejemplo'));
    await click(root.querySelector<HTMLElement>('.fab')!);
    await click(byText('Tarjeta Oro', '.chips[aria-label="Cuenta"] .chip'));
    await keypad('6000');
    await click(root.querySelector<HTMLElement>('.cat')!);
    await click(byText('6 MSI'));
    expect(root.textContent).toContain('$1,000.00 por corte');
    const plansBefore = store.ds.installmentPlans.length;
    await click(byText('Guardar', '.sheet header button'));
    expect(store.ds.installmentPlans.length).toBe(plansBefore + 1);
    expect(store.ds.installmentPlans.at(-1)!.months).toBe(6);
  });

  it('navega por todas las pantallas sin errores', async () => {
    await click(byText('Explorar con datos de ejemplo'));
    const routes = ['inicio', 'movimientos', 'cuentas', 'inversiones', 'mas', 'mas/presupuestos', 'mas/metas', 'mas/analisis', 'mas/planeacion', 'mas/recurrentes', 'mas/categorias', 'mas/ajustes'];
    const card = store.ds.accounts.find((a) => a.kind === 'credit_card')!;
    const loan = store.ds.accounts.find((a) => a.kind === 'loan')!;
    routes.push(`cuentas/${card.id}`, `cuentas/${loan.id}`);
    for (const r of routes) {
      await act(async () => { location.hash = `#/${r}`; window.dispatchEvent(new HashChangeEvent('hashchange')); });
      await flush();
      expect(root.querySelector('h1')?.textContent, r).toBeTruthy();
    }
    await act(async () => { location.hash = `#/cuentas/${card.id}`; window.dispatchEvent(new HashChangeEvent('hashchange')); });
    await flush();
    expect(root.textContent).toContain('Pago para no generar intereses');
    expect(root.textContent).toContain('Meses sin intereses');
  });

  it('ocultar importes enmascara cifras', async () => {
    await click(byText('Explorar con datos de ejemplo'));
    await click(root.querySelector<HTMLElement>('button[aria-label="Ocultar importes"]')!);
    expect(root.querySelector('.hero .amount')?.textContent).toContain('•••');
    expect(store.ds.settings.hideAmounts).toBe(true);
  });

  it('presupuesto: crear desde la pantalla', async () => {
    await click(byText('Explorar con datos de ejemplo'));
    await act(async () => { location.hash = '#/mas/presupuestos'; window.dispatchEvent(new HashChangeEvent('hashchange')); });
    await flush();
    const before = store.ds.budgets.length;
    await click(byText('Agregar'));
    await type(fieldInput('Monto mensual'), '1500');
    await click(byText('Guardar', '.sheet header button'));
    expect(store.ds.budgets.length).toBe(before + 1);
  });

  it('bloqueo con código', async () => {
    await click(byText('Explorar con datos de ejemplo'));
    await act(async () => { location.hash = '#/mas/ajustes'; window.dispatchEvent(new HashChangeEvent('hashchange')); });
    await flush();
    const sw = root.querySelector<HTMLInputElement>('input[aria-label="Bloqueo con código"]')!;
    await act(async () => { sw.checked = true; sw.dispatchEvent(new Event('change', { bubbles: true })); });
    await flush();
    await type(fieldInput('Nuevo código'), '135790');
    await type(fieldInput('Confirma'), '135790');
    await click(byText('Guardar', '.sheet header button'));
    // PBKDF2 tarda; espera hasta 5 s sin depender del tiempo exacto
    for (let i = 0; i < 100 && !store.ds.settings.lockEnabled; i++) await act(async () => { await new Promise((r) => setTimeout(r, 50)); });
    expect(store.ds.settings.lockEnabled).toBe(true);
    expect(store.ds.settings.lockHash).toBeTruthy();
    expect(JSON.stringify(store.ds.settings)).not.toContain('135790');
  });

  it('alta de tarjeta con saldo al corte y MSI en curso desde la interfaz', async () => {
    await click(byText('Agregar mi primera cuenta'));
    await select(fieldInput('Tipo') as unknown as HTMLSelectElement, 'credit_card');
    await type(fieldInput('Nombre'), 'Tarjeta Prueba');
    await type(fieldInput('Día de corte'), '1');
    await type(fieldInput('Día límite'), '21');
    await type(fieldInput('Límite de crédito'), '50000');
    await type(fieldInput('Saldo al último corte'), '12,000');
    await type(fieldInput('Cargos desde el corte'), '800');
    await type(fieldInput('MSI por facturar'), '6000');
    await type(fieldInput('Meses restantes'), '6');
    await click(byText('Guardar', '.sheet header button'));
    const card = store.ds.accounts.find((a) => a.name === 'Tarjeta Prueba')!;
    expect(card.creditCard).toMatchObject({ cutDay: 1, dueDay: 21, creditLimit: 50_000_00 });
    expect(store.ds.installmentPlans).toHaveLength(1);
    expect(root.textContent).toContain('Pago para no generar intereses');
    const { cardStatus } = await import('../src/domain/credit');
    const st = cardStatus(card, store.ds.transactions, store.ds.installmentPlans, today())!;
    expect(st.balance).toBe(12_800_00);
    expect(st.noInterestRemaining).toBe(6_000_00);
  });
});
