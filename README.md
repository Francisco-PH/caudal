# Caudal

Finanzas personales privadas para iPhone. PWA local-first: tus datos viven solo en tu dispositivo.

Patrimonio neto explicado, flujo de efectivo, tasa de ahorro, tarjetas con fecha de corte y
pago para no generar intereses (con meses sin intereses), créditos con amortización e IVA,
inversiones a costo promedio con plusvalía no realizada, presupuestos con proyección de cierre,
fondo de emergencia, metas, simuladores y respaldo cifrado. Contabilidad de partida doble con
centavos enteros: una transferencia nunca se cuenta como gasto y un pago de tarjeta nunca
duplica la compra.

## Requisitos para desarrollar (Windows, macOS o Linux)
- Node.js 20 o superior (probado con 22).
- Git.

```bash
git clone <repo> caudal   # o: git clone caudal.bundle caudal
cd caudal
npm ci
npm run dev        # servidor de desarrollo en http://localhost:5173
npm run check      # tipos + 86 pruebas + build + verificaciones del paquete
npm run build      # genera dist/ (lo que se publica)
npm run preview    # sirve dist/ en http://localhost:4173
npm run build:preview  # un solo HTML con datos ficticios (vista previa)
```

## Instalar en el iPhone
Una PWA necesita servirse por **HTTPS** desde una dirección estable. `dist/` es un sitio
estático de ~200 KB sin servidor ni base de datos: cualquier hosting estático sirve.

1. Publica `dist/` en un hosting estático con HTTPS (ver `docs/DEPLOY.md`: Cloudflare Pages,
   GitHub Pages o Netlify, todos con plan gratuito). El hosting solo entrega el código; tus datos
   nunca salen del iPhone.
2. En el iPhone abre la dirección **en Safari**.
3. Toca **Compartir** → **Agregar a inicio** → **Agregar**.
4. Abre Caudal desde el ícono de la pantalla de inicio (no desde Safari) y captura ahí tus datos.
   La app instalada tiene su propio almacenamiento, separado del de Safari.
5. En **Más → Ajustes → Almacenamiento** verifica "Almacenamiento persistente: Concedido".
6. Haz un respaldo desde **Más → Ajustes → Exportar respaldo** y guárdalo en Archivos/iCloud Drive.
   Repítelo con regularidad: si borras el ícono de la pantalla de inicio, iOS borra los datos.

No cambies de dirección (dominio) después de instalar: los datos pertenecen al origen. Si
tuvieras que moverte, exporta un respaldo e impórtalo en la nueva instalación.

## Manual básico
- **＋ (centro):** registra gasto, ingreso o transferencia. Monto con el teclado, categoría,
  Guardar. La cuenta se recuerda. En tarjetas puedes elegir meses sin intereses.
- **Inicio:** patrimonio neto y su evolución, el mes en curso, qué movió tu patrimonio,
  pendientes (pagos de tarjeta, recurrentes, presupuestos en riesgo), indicadores y distribución.
- **Movimientos:** busca y filtra; toca uno para editarlo o ver sus asientos contables.
- **Cuentas:** saldos por grupo. En cada cuenta: conciliar saldo, estado de la tarjeta,
  proyección del crédito, registrar pagos. Inversiones desde Inicio o la cuenta de inversión.
- **Inversiones:** agrega instrumentos, registra compras, ventas, dividendos y precios.
- **Más:** presupuestos, metas, análisis, planeación, recurrentes, categorías, ajustes y respaldo.
- **Privacidad:** el ojo en Inicio oculta importes; en Ajustes puedes activar un código de bloqueo.

Más detalle en `docs/USER_GUIDE.md`. Arquitectura en `ARCHITECTURE.md`; estado y pendientes en `HANDOFF.md`.
