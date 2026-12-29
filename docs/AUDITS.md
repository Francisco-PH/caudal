# Auditorías

## Ciclo 1 — revisión propia durante la construcción
- **Persistencia:** un error síncrono en `commit()` dejaba confirmadas las escrituras previas de la
  misma transacción IndexedDB → `tx.abort()` explícito. Prueba de atomicidad.
- **Contabilidad:** `-0` en saldos; saldos iniciales contados como entrada de efectivo; presupuesto
  sumaba gastos con fecha futura → corregidos con pruebas.
- **Accesibilidad:** Inicio sin encabezado `h1` (detectado por la prueba de navegación).

## Ciclo 2 — auditoría independiente (financiera, arquitectura, seguridad, funcional)
Un agente revisor sin contexto previo leyó el código y probó con casos numéricos. 18 hallazgos,
todos atendidos (ver `tests/audit-regressions.test.ts` y commit "Ciclo 2"):

| # | Severidad | Hallazgo | Estado |
|---|---|---|---|
| 1 | Alta | Conciliar una cuenta de inversión duplicaba plusvalía | Corregido: se concilia solo el efectivo |
| 2 | Alta | Tarjeta dada de alta después del corte mostraba PNGI en 0; sin MSI en curso | Corregido: saldo al corte fechado en el corte, cargos posteriores y MSI pendientes al dar de alta |
| 3 | Media | Importación CSV descartaba cargos idénticos legítimos | Corregido: duplicado solo contra lo existente, por conteo |
| 4 | Media | Instantáneas diarias (UTC vs local) expulsaban las protectoras | Corregido: fecha local y rotación separada |
| 5 | Media | Precio implícito con comisiones revaluaba toda la posición | Corregido: solo si no hay precio previo |
| 6 | Media | Total del portafolio mezclaba monedas | Corregido: conversión a MXN |
| 7 | Media | Aportación neta ignoraba ventas | Corregido |
| 8 | Media | Movimientos en divisa sin tipo previo desaparecían de los flujos | Corregido: usa el siguiente disponible |
| 9 | Media | Fondo de emergencia sobrestimado con poca historia | Corregido: promedio por meses con datos |
| 10 | Media | Crédito a mitad de plazo: plazo restante e IVA no nivelado | Corregido: plazo por calendario, pago nivelado a tasa × 1.16 |
| 11 | Media | Respaldo malformado podía dejar la app en blanco | Corregido: validación de todas las colecciones + ErrorBoundary con exportar/restaurar |
| 12 | Media | Presupuestos padre e hija duplicaban | Corregido: se rechazan |
| 13–18 | Baja | Excepción mensual reemplazaba la base; edición perdía etiquetas; conciliación de tarjeta hacia gasto; fórmulas en CSV; iteraciones PBKDF2 sin límite; recurrentes saltaban fechas | Corregidos |

## Ciclo 3 — seguridad, UX y rendimiento (propia)
- **Seguridad:** CSP `default-src 'self'` sin scripts en línea; cero peticiones a terceros
  (verificado en cada build); sin `innerHTML`; respaldos revalidados; hash del código de bloqueo
  fuera de los respaldos; cabeceras `nosniff`, `no-referrer`, Permissions-Policy para el hosting.
  Riesgo residual: el código de 6 dígitos es una pantalla de privacidad, no cifrado (D-011).
- **UX:** al cambiar a Ingreso con una tarjeta seleccionada, la cuenta se corrige; recurrentes
  vencidos se ofrecen en orden; mensajes de error en lenguaje llano; Deshacer tras guardar o borrar.
- **Rendimiento:** 10 k movimientos → 35 ms de cálculo para Inicio.
- **Funcional:** prueba de flujo de alta de tarjeta con MSI desde la interfaz.

## Pendiente de auditar en dispositivo
Ver `docs/TEST_RESULTS.md` § No verificado aún.

## Ciclo 4 — prueba de humo del paquete construido
Se ejecutó el HTML de la vista previa (el paquete real, minificado) en un DOM y se recorrieron
las 11 pantallas y la captura rápida. Hallazgos:
- **Carrera al iniciar:** si el almacenamiento respondía antes de que la interfaz se suscribiera,
  la app se quedaba en la pantalla de carga. Corregido con un contador de versión en el store.
- **`structuredClone`** no existe antes de iOS 15.4: se agregó respaldo JSON (los datos son JSON puro).
- **Respaldo olvidado:** recordatorio en Inicio a los 14 días sin respaldo.
La prueba de humo quedó integrada en `npm run check`.
