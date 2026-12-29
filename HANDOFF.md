# HANDOFF — estado para continuar

**Fecha:** 29-dic-2026 · **Versión:** 0.1.0 · **Estado:** funcional, probado y publicado en https://francisco-ph.github.io/caudal/ (GitHub Pages, repositorio público Francisco-PH/caudal; cada push a main corre `npm run check` y publica).

## Dónde está todo
- Repositorio git completo: `/mnt/project-files/finance-app/caudal.bundle`
  (`git clone caudal.bundle caudal`). Árbol de archivos de HEAD en la misma carpeta.
- Paquete listo para subir a un hosting: `/mnt/project-files/finance-app/caudal-dist.zip` (contenido de `dist/`).
- Vista previa (datos ficticios, no guarda nada): artefacto privado "Caudal — vista previa" en claude.ai.

## Cómo ejecutar
```bash
npm ci
npm run check         # debe terminar en CHECK OK
npm run dev           # desarrollo
npm run build         # dist/ para publicar
npm run build:preview # dist-preview/caudal-preview.html
```

## Qué funciona (verificado con pruebas automatizadas)
Todo lo listado en ROADMAP F1. 87 pruebas: dominio, persistencia IndexedDB y flujos de UI en DOM.

## Limitaciones conocidas (honestas)
1. **Sin verificación en iPhone real todavía.** No hubo navegador disponible en el entorno de
   desarrollo; la UI se probó en happy-dom. Falta inspección visual, instalación y modo sin conexión.
2. **Publicada sin verificación en dispositivo.** El despliegue está confirmado por GitHub y se leyeron index, manifest, sw.js y el JS publicados; falta abrirla e instalarla en un iPhone.
3. **Precios de inversión manuales.** Sin cotizaciones automáticas (D-006).
4. **Datos en un solo dispositivo.** Sin sincronización; el respaldo es manual (compartir → Archivos).
   iOS borra los datos si se elimina la app de la pantalla de inicio.
5. **Movimientos complejos** (dividido, compra/venta, pago de crédito) se ven y eliminan, no se editan.
6. **Pago mínimo de tarjeta** no se calcula (fórmula propia de cada banco).
7. **Bloqueo** = pantalla de privacidad, no cifrado de la base (D-011). Sin Face ID (requiere WebAuthn o nativo).
8. **Notificaciones** de fechas de pago no existen (PWA en iOS requiere push con servidor).
9. En la vista previa como artefacto: no se guarda, no exporta y no se instala (limitaciones del visor).

## Próximos pasos
1. Instalar en el iPhone y recorrer `docs/TEST_RESULTS.md` § No verificado aún; ajustar detalles visuales.
3. Continuar `TASKS.md` § Pendientes.
