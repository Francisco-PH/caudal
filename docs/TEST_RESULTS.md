# Resultados de pruebas

Última ejecución: 29-dic-2026, `npm run check` → **CHECK OK**.

| Suite | Pruebas | Qué cubre |
|---|---|---|
| `money.test.ts` | 26 | Parseo de importes es-MX (miles, coma decimal, paréntesis, redondeo), formato, reparto sin perder centavos, BigInt, valor de mercado, divisas, fechas y fin de mes |
| `ledger.test.ts` | 12 | Partida doble, validación, transferencias ≠ ingreso/gasto, pago de tarjeta sin duplicar, aportaciones, valuación a mercado y descomposición patrimonial sin residuo, costo promedio y ventas con ganancia/pérdida, pagos de crédito con IVA, saldos iniciales y conciliación, gastos divididos, multimoneda |
| `credit-planning.test.ts` | 9 | Cortes y fechas límite en meses cortos, MSI facturados por corte, pago para no generar intereses, amortización al centavo (100 000 al 12 % 12 meses = 8 884.88), IVA, abonos a capital, tasa cero, capacidad de endeudamiento, interés compuesto, metas, CETES |
| `budgets-io.test.ts` | 17 | Datos de ejemplo íntegros, identidades patrimoniales, series, distribución, MSI, patrones, presupuestos y proyección, metas y fondo de emergencia, recurrentes (día ancla, quincenal), respaldo JSON ida y vuelta, rechazo de respaldos corruptos, cifrado AES-GCM, CSV export/import y duplicados |
| `storage.test.ts` | 4 | IndexedDB sobrevive a cerrar y reabrir, commits atómicos ante error, borrado, rotación de instantáneas, almacenamiento en memoria |
| `audit-regressions.test.ts` | 10 | Un caso por hallazgo de la auditoría: conciliación de inversiones, alta de tarjeta con corte pasado y MSI, aportación neta con ventas, promedios sin historia, pago nivelado con IVA, divisas sin tipo de cambio previo, presupuestos anidados, validación total del respaldo, fórmulas en CSV, instantáneas protectoras |
| `ui.test.tsx` | 9 | Flujos completos en DOM (happy-dom) + IndexedDB: bienvenida → cuenta → gasto en 3 toques → persistencia tras reabrir; deshacer; transferencia a tarjeta = pago; compra a MSI; navegación por las 14 pantallas; ocultar importes; presupuesto; bloqueo con código (el código no se guarda en claro); alta de tarjeta con MSI en curso |
| **Total** | **87** | |

Otras verificaciones de `scripts/check.mjs`: TypeScript estricto sin errores; build de producción;
`dist/` contiene `sw.js`, manifest e íconos; JS total < 400 KB (actual ≈165 KB, 51 KB gzip); ninguna
URL externa ni `fetch` a terceros en el paquete; CSP presente. `npm audit`: 0 vulnerabilidades;
dependencia de ejecución única: `preact`.

Rendimiento medido (dominio, servidor): todos los cálculos de Inicio con 10 149 movimientos ≈ 35 ms.

## No verificado aún (requiere iPhone o navegador real)
- Apariencia real en Safari iOS (tipografía New York, safe areas, modo oscuro, desenfoque de la barra).
- Instalación "Agregar a inicio", arranque sin conexión con el service worker, concesión de `persist()`.
- Hoja de compartir para exportar respaldos (Web Share con archivos) y selector de archivos para importar.
- Teclado numérico y desplazamiento de hojas modales con gestos.
- VoiceOver y tamaños de texto grandes (Dynamic Type no aplica a web; se respeta el zoom).
