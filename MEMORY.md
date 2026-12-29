# MEMORY.md — memoria persistente del proyecto

## Requisitos del producto
- Rigor financiero de nivel profesional: no simplificar conceptos; tratamiento contable correcto.
- Desarrollo multiplataforma (incluido Windows); dispositivo final iPhone; moneda base MXN;
  contexto mexicano (MSI, fechas de corte, IVA sobre intereses, CETES, FIBRAs, SPEI).
- Plataforma: PWA. Exportación CSV compatible con hojas de cálculo (UTF-8 con BOM).
- Autonomía amplia en decisiones técnicas; pedir aprobación solo para gastos, publicación,
  credenciales, acciones irreversibles.

## Decisiones vigentes (detalle en DECISIONS.md)
PWA local-first · partida doble · centavos enteros + BigInt escalado · gasto con tarjeta
devengado, MSI reconocido completo · costo promedio · precios manuales con origen visible ·
solo Preact en ejecución · CSP estricta sin red.

## Descubrimientos técnicos
- IndexedDB: un error síncrono dentro de una transacción NO la aborta; las escrituras ya
  encoladas se confirman. Siempre `tx.abort()` en el catch (corregido en db.ts).
- `naturalSign * 0` produce `-0`; normalizar con `|| 0` donde se muestra.
- WebKit (Safari 17+): cuota hasta 60 % del disco; `persist()` se concede por heurística
  (app de pantalla de inicio ayuda); la app instalada no comparte almacenamiento con Safari;
  borrar el ícono borra los datos.
- Entorno Claude en la nube: sin navegadores para Playwright (descarga bloqueada); la carpeta
  compartida no admite `.git` → `scripts/persist.sh` (bundle + árbol).
- Vista previa como artefacto de Claude: iframe sin confirm(), descargas ni Web Share; rutas por
  hash no confiables → modo `VITE_PREVIEW` con rutas en memoria y almacenamiento en memoria.
- PBKDF2 210k en happy-dom es lento: pruebas que lo usan deben esperar por condición.

## Problemas encontrados y soluciones (auditoría ciclo 2)
Conciliación de inversiones duplicaba plusvalía → conciliar solo efectivo. PNGI en 0 al dar de
alta tarjeta → saldo al corte fechado en el corte + plan MSI de alta. Aportación neta ignoraba
ventas. Promedios dividían entre 3 sin historia. IVA no nivelado. Presupuestos anidados
duplicaban. Instantáneas diarias expulsaban las protectoras (comparación UTC vs local).
Respaldo malformado podía dejar la app en blanco → validación total + ErrorBoundary.

## Lecciones
- Probar el paquete construido, no solo el código fuente: la prueba de humo del HTML minificado
  encontró una carrera init/suscripción y la falta de structuredClone que las pruebas unitarias no veían.
- Una auditoría independiente con probes numéricos encontró 18 problemas reales tras 76 pruebas
  verdes: las pruebas cubrían lo que se diseñó, no los flujos de alta reales. Probar flujos de
  onboarding con fechas reales (corte ya pasado, crédito a mitad de plazo).

## Para continuar
Ver HANDOFF.md § Próximos pasos.
