# Arquitectura de Caudal

## Visión general
PWA estática (HTML + JS + CSS) que corre por completo en el dispositivo. Sin servidor, sin
cuentas, sin red en tiempo de ejecución. Los datos viven en IndexedDB del origen donde se
instale la app.

```
src/
  domain/      lógica pura y probada
    money.ts       enteros, parseo/formato es-MX, BigInt escalado, conversión de divisas
    dates.ts       fechas de calendario ISO, aritmética de meses con fin de mes
    types.ts       modelo de datos (cuentas, movimientos, instrumentos, planes MSI…)
    ledger.ts      partida doble: validación, saldos, constructores de movimientos
    valuation.ts   precios, tipos de cambio, valor de mercado de cuentas e instrumentos
    reports.ts     patrimonio, flujos, variación patrimonial, distribución, patrones
    credit.ts      cortes, fechas límite, MSI, pago para no generar intereses
    planning.ts    amortización (francés, IVA), interés compuesto, metas, capacidad
    budgets.ts     presupuestos (proyección de cierre) y metas de ahorro
    recurring.ts   plantillas recurrentes (semanal, catorcenal, quincenal, mensual, anual)
    integrity.ts   revisión de consistencia y validación de respaldos importados
    io.ts          respaldo JSON, cifrado AES-GCM, CSV export/import
    defaults.ts    categorías iniciales para México
    seed.ts        datos de ejemplo ficticios
  storage/db.ts  IndexedDB: stores por entidad, commits atómicos, migraciones, instantáneas
  state/store.ts fuente de verdad en memoria; valida → escribe → emite
  ui/            Preact: pantallas, hojas modales, gráficas SVG propias
tests/           Vitest: dominio, almacenamiento (fake-indexeddb) e interfaz (happy-dom)
scripts/         check.mjs (puerta de calidad), persist.sh, icons.py, build-preview.mjs
```

## Tecnología
| Capa | Elección | Motivo |
|---|---|---|
| Plataforma | PWA instalable | Se desarrolla desde Windows, sin Mac ni cuota de Apple Developer; se instala desde Safari. Ver DECISIONS D-001. |
| UI | Preact 10 + TypeScript | API de React en 4 KB; sin runtime pesado. |
| Build | Vite 8 | Rápido, estándar, sin plugins de terceros (el SW se genera con un plugin propio de 40 líneas). |
| Datos | IndexedDB nativo | Transacciones atómicas multi-store, sin límite de 5 MB de localStorage. |
| Pruebas | Vitest + fake-indexeddb + happy-dom | Corre en cualquier SO; cubre dominio, persistencia y flujos de UI. |

Dependencias de ejecución: **solo `preact`**. `npm audit`: 0 vulnerabilidades.

## Modelo de datos
- **Account**: cuentas de balance (activos/pasivos), categorías (ingreso/gasto, con
  subcategorías vía `parentId`) y cuentas del sistema (capital y resultados especiales).
- **Transaction**: fecha, descripción, tipo y `postings[]`. Cada posting: cuenta, importe
  en unidades menores con signo (cargo +, abono −), moneda, y opcionalmente instrumento + cantidad.
- **Holding** (instrumento), **PriceQuote** (precio con fecha y origen `manual|estimate|market`),
  **FxRate**, **InstallmentPlan** (MSI), **Budget**, **Goal**, **Recurring**, **Settings**.

Invariantes verificadas en `integrity.ts` y pruebas:
1. Cada movimiento suma cero por moneda.
2. La moneda del posting coincide con la de su cuenta.
3. Un instrumento solo se asienta en su cuenta de inversión; ninguna posición queda negativa.
4. Balance de comprobación global = 0 por moneda.

## Tratamiento contable
| Evento | Asientos | Efecto |
|---|---|---|
| Gasto con débito/efectivo | Gasto +, Banco − | Gasto y salida de efectivo |
| Gasto con tarjeta | Gasto +, Tarjeta − | Gasto (devengado) al comprar; sin salida de efectivo |
| Pago de tarjeta | Tarjeta +, Banco − | Solo salida de efectivo y reducción de pasivo; **no** es gasto |
| Transferencia propia | Destino +, Origen − | Ni ingreso ni gasto |
| Aportación a inversión | Inversión +, Banco − | Ni gasto ni ingreso; "aportación neta" |
| Compra de instrumento | Instrumento (+costo, +cantidad), efectivo − | Costo capitaliza comisiones |
| Venta | Destino +neto, Instrumento −costo promedio, Ganancia realizada −(neto−costo) | Ingreso por la ganancia |
| Dividendo / interés | Cuenta +, Rendimientos − | Ingreso por rendimiento |
| Pago de crédito | Crédito +capital, Intereses +(interés+IVA), Banco − | Solo intereses son gasto |
| Saldo inicial | Cuenta ±, Saldos iniciales ∓ (capital) | No es ingreso |
| Conciliación | Cuenta ±, Ajustes (capital) o "Sin categoría" | Elección explícita del usuario |
| Cambio de divisas | Cada moneda cuadra contra "Conversión de divisas" en esa moneda | Ni ingreso ni gasto |
| MSI | Gasto completo al comprar; plan MSI calcula lo exigible por corte | PNGI excluye mensualidades no facturadas |

**Patrimonio** = activos (inversiones a valor de mercado) − pasivos.
**Variación patrimonial** = resultado (ingresos − gastos) + Δ plusvalía no realizada +
saldos iniciales/ajustes + efecto cambiario. La prueba `netWorthChange … other = 0` verifica
que la descomposición cierra sin residuo cuando no hay divisas.

## Persistencia e iOS
- IndexedDB con `DB_VERSION` y mapa `MIGRATIONS`. Cada cambio lógico = una transacción IDB.
  Errores síncronos abortan explícitamente la transacción (bug encontrado y corregido en la
  auditoría 1: sin `abort()` las escrituras previas se confirmaban).
- `navigator.storage.persist()` al iniciar. WebKit lo concede por heurística, en particular a
  apps abiertas desde la pantalla de inicio; los orígenes persistentes quedan protegidos de la
  expulsión por inactividad o presión de almacenamiento.
- Cuota (Safari/iOS 17+): hasta 60 % del disco para apps de navegador; la app de pantalla de
  inicio tiene las mismas cuotas que en el navegador, pero **su almacenamiento está separado
  del de Safari**: los datos capturados en Safari no aparecen en la app instalada.
- Instantáneas internas: una diaria automática y una antes de importar, restaurar o borrar
  (se conservan 12). Respaldo externo: JSON (opcionalmente AES-256-GCM + PBKDF2 600 000 iter.)
  y CSV para Excel. Si se elimina la app de la pantalla de inicio, iOS borra sus datos: el
  respaldo externo es la única protección contra esa pérdida.
- Fallback a memoria si IndexedDB no existe (vista previa embebida); la UI lo advierte.

## Seguridad
- CSP estricta (`default-src 'self'`, sin scripts inline, `connect-src 'self'`).
- Cero dependencias de terceros en ejecución salvo Preact; sin CDNs ni analítica.
- El código de bloqueo se guarda como hash PBKDF2 (210 000 iter., sal aleatoria) con retraso
  creciente tras 5 intentos. Es una pantalla de privacidad: la protección real en reposo es el
  cifrado del iPhone. El hash no se exporta en respaldos.
- Importación: todo respaldo se revalida (estructura, partida doble, referencias) antes de
  reemplazar datos.

## Service worker
Generado en el build con la lista exacta de archivos y un nombre de caché derivado de su hash.
Navegación: red primero con caída a caché (recibe actualizaciones, funciona sin red). Recursos:
caché primero. Solo mismo origen.

## Limitaciones conocidas
Ver `HANDOFF.md` § Limitaciones.
