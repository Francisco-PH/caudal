# Hoja de ruta

## F1 · Base sólida (v0.1, esta entrega) ✅
Partida doble, cuentas (bancos, efectivo, ahorro, inversión, tarjetas, créditos, bienes),
captura rápida con MSI, movimientos con búsqueda y filtros, dashboard de patrimonio y flujo,
variación patrimonial explicada, tarjetas (corte, fecha límite, PNGI), créditos (amortización
con IVA, pagos capital/interés), inversiones (costo promedio, valuación manual, ganancias
realizadas, dividendos), presupuestos con proyección, metas y fondo de emergencia, planeación
(interés compuesto con escenarios, crédito, capacidad), recurrentes, categorías editables,
respaldo JSON/cifrado/CSV, importación CSV, instantáneas, bloqueo, modo privado, PWA offline.

## F2 · Pulido y confianza (siguiente)
- Validación en iPhone real (ver HANDOFF § Verificación pendiente) y ajustes de detalle visual.
- Playwright + WebKit en un entorno con navegador: pruebas e2e y capturas de regresión visual.
- Edición de movimientos complejos (gasto dividido, compra/venta) desde la interfaz.
- Recordatorio de respaldo semanal en Inicio; respaldo a un archivo elegido (File System Access no existe en iOS: usar compartir → Archivos).
- Reglas de categorización automática por descripción al importar CSV.
- Vista de gasto MSI prorrateado como análisis.
- Edición de saldo inicial de una cuenta existente.

## F3 · Datos externos con autorización
- Precios de mercado opcionales por emisora (sin enviar cantidades), con caché y marca "Mercado".
- Tipo de cambio FIX de Banxico (API SIE, requiere token del usuario).
- Valor de CETES por tasa de colocación (estimado transparente).

## F4 · Sincronización opcional
- Sincronización cifrada de extremo a extremo entre dispositivos (p. ej. archivo cifrado en iCloud Drive o un backend mínimo con cifrado del lado del cliente).
- Multi-dispositivo sin servidor que vea datos en claro.

## F5 · Nativo
- Envolver el dominio en una app nativa (SwiftUI + WebView o React Native) para Face ID,
  widgets, notificaciones locales y respaldo automático en iCloud. Requiere Mac o servicio de
  build y cuenta de desarrollador de Apple.

Dependencias: F3 y F4 requieren autorización explícita del usuario (envían datos fuera del dispositivo). F5 tiene costo.
