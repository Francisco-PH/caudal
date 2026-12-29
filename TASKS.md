# TASKS

## Bloqueadas (necesitan al usuario)
- [ ] Publicar `dist/` en un hosting HTTPS e instalar en el iPhone — espera decisión del usuario (ver `docs/DEPLOY.md`).
- [ ] Verificación en iPhone real (lista en `docs/TEST_RESULTS.md` § No verificado aún).

## Pendientes (siguiente fase, ver ROADMAP F2)
- [ ] Editar movimientos complejos (gasto dividido, compra/venta, pago de crédito) desde la UI; hoy se pueden ver y eliminar.
- [ ] Captura de gasto dividido desde la interfaz (el dominio ya lo soporta: `buildSplitExpense`).
- [ ] Editar el saldo inicial de una cuenta existente (hoy: conciliar).
- [ ] Reglas de categorización automática al importar CSV.
- [ ] Playwright + WebKit en un entorno con navegador; capturas de regresión visual.
- [ ] Métodos de pago (el campo existe en el modelo; falta selector en la captura).
- [ ] Cetes: estimar precio con tasa de colocación y días por vencer.

## Completadas (v0.1)
- [x] Harness: AGENTS, CLAUDE, MEMORY, ROADMAP, TASKS, ARCHITECTURE, DESIGN, DECISIONS, HANDOFF; `npm run check`; `scripts/persist.sh`.
- [x] Dominio contable de partida doble con pruebas (87).
- [x] IndexedDB atómico con migraciones e instantáneas; respaldo JSON/cifrado/CSV; importación CSV.
- [x] Interfaz completa: Inicio, Movimientos, Cuentas (tarjetas, créditos, conciliación), Inversiones, Presupuestos, Metas, Análisis, Planeación, Recurrentes, Categorías, Ajustes; bloqueo; modo privado; claro/oscuro.
- [x] PWA: manifest, íconos, service worker generado, CSP.
- [x] Auditoría independiente: 18 hallazgos corregidos con pruebas de regresión.
- [x] Vista previa en un solo HTML como artefacto privado, con prueba de humo en `npm run check`.
- [x] Recordatorio de respaldo en Inicio (14 días).
