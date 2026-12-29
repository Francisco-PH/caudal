# Registro de decisiones

Formato: contexto → decisión → alternativas → consecuencias.

## D-001 · PWA instalable como primera versión
- **Contexto:** desarrollo desde Windows; destino iPhone; sin presupuesto declarado.
- **Decisión:** PWA local-first, instalable desde Safari ("Agregar a inicio").
- **Alternativas:** SwiftUI nativa (requiere Mac/Xcode y cuenta de desarrollador de 99 USD/año
  para instalar más de 7 días); React Native/Expo (requiere build en la nube de Expo o Mac para
  iOS, y TestFlight/App Store para uso continuo); Flutter (mismas restricciones de firma).
- **Consecuencias:** sin costos ni firma; actualización inmediata; acceso a IndexedDB, Web
  Crypto y service worker. Sin Face ID nativo, widgets ni notificaciones locales programadas
  (iOS 16.4+ soporta push web, pero requiere servidor). El dominio puro en TypeScript permite
  reutilizarlo en React Native o una WebView nativa más adelante. El usuario confirmó la PWA.

## D-002 · Contabilidad de partida doble
- **Decisión:** todo movimiento es un conjunto de asientos balanceados; las categorías son cuentas.
- **Alternativas:** modelo de "transacción con monto y categoría" (más simple, pero obliga a
  reglas especiales para transferencias, pagos de tarjeta e inversiones y es propenso a duplicar).
- **Consecuencias:** transferencias, pagos de tarjeta y aportaciones no se cuentan nunca como
  gasto por construcción; el patrimonio y la variación patrimonial se explican sin residuo.

## D-003 · Dinero en enteros, escalas fijas para precios
- **Decisión:** importes en centavos (`number` entero con verificación de rango seguro);
  precios y tipos de cambio en 1e-8 (`BigInt`), cantidades en 1e-6. Redondeo half away from zero.
- **Alternativa:** librería decimal (big.js/decimal.js): dependencia extra sin ganancia real con
  las escalas fijas.

## D-004 · Gasto con tarjeta = devengado; MSI reconocido completo al comprar
- **Decisión:** el gasto se reconoce al consumir (fecha de compra), no al pagar la tarjeta. Una
  compra a MSI se reconoce completa; el plan MSI solo afecta el "pago para no generar intereses".
- **Alternativa:** prorratear el gasto MSI por mes. Rechazada como regla por defecto porque
  distorsiona el patrimonio (la deuda existe completa desde la compra). Se podría ofrecer una
  vista "gasto prorrateado" como análisis (ROADMAP).

## D-005 · Costo promedio ponderado para inversiones
- **Decisión:** costo promedio (consistente con la práctica fiscal mexicana de costo promedio de
  adquisición); comisiones de compra capitalizadas; ganancia realizada como ingreso.
- **Consecuencia:** plusvalía no realizada fuera del libro (valuación), reflejada en patrimonio.

## D-006 · Sin precios de mercado automáticos en v1
- **Decisión:** precios capturados a mano con fecha y origen visibles ("Precio manual",
  "Estimado", "A costo"), aviso de desactualización a 7 días. Las operaciones registran un precio
  implícito como "Estimado".
- **Motivo:** cualquier API de cotizaciones (Banxico SIE, Yahoo, Alpha Vantage…) exige clave o
  proxy y revela el portafolio a un tercero; con CSP `connect-src 'self'` no hay salida de datos.
- **Siguiente paso:** opción explícita para consultar precios por clave de emisora únicamente
  (sin cantidades), con autorización del usuario (ROADMAP F3).

## D-007 · Sin framework de estado ni router
- **Decisión:** store propio de ~200 líneas y rutas por hash. Menos superficie, sin dependencias.

## D-008 · Gráficas SVG propias
- **Decisión:** tres gráficas a mano (área, barras, dona) en lugar de una librería de 50–200 KB.

## D-009 · Pruebas de UI en happy-dom
- **Contexto:** el entorno de desarrollo no permite descargar navegadores para Playwright.
- **Decisión:** pruebas de flujo completo con happy-dom + fake-indexeddb. Validación visual en
  iPhone real y en la vista previa. Agregar Playwright/WebKit cuando haya un entorno con navegador.

## D-010 · Conciliación contra capital por defecto
- **Decisión:** las diferencias de conciliación van a "Ajustes de conciliación" (capital) salvo
  que el usuario elija "gasto sin categoría". Evita inflar gastos con errores de captura y deja
  la elección explícita.

## D-011 · Bloqueo como pantalla de privacidad
- **Decisión:** código de 6 dígitos con hash PBKDF2 y retraso exponencial; no cifra la base.
- **Motivo:** cifrar IndexedDB con una clave derivada de 6 dígitos no añade protección real ante
  quien ya tiene el dispositivo desbloqueado y complica la recuperación; iOS cifra el almacenamiento.
  WebAuthn (Face ID) queda en ROADMAP.

## D-012 · Repositorio local + bundle persistente
- **Contexto:** la carpeta compartida del entorno no soporta `.git` directamente.
- **Decisión:** se trabaja en un clon local y `scripts/persist.sh` guarda `caudal.bundle` + el
  árbol de HEAD en la carpeta persistente.
