# Guía de uso de Caudal

## Primeros pasos
1. **Cuentas → Agregar.** Da de alta cada cuenta con su saldo de hoy: nómina, ahorro, efectivo,
   inversión, tarjetas, créditos y bienes (auto, inmueble). El saldo inicial no es ingreso.
   - **Tarjeta de crédito:** día de corte, día límite, límite y, del último estado de cuenta, el
     *saldo al corte*, los *cargos desde el corte* y, si tienes compras a meses en curso, el
     *saldo MSI por facturar* y los *meses restantes*. Así el pago para no generar intereses es
     correcto desde el primer día.
   - **Crédito:** monto original, tasa anual, plazo, fecha del primer pago, si cobra IVA sobre
     intereses y el saldo insoluto de hoy.
   - **Inversión:** el efectivo sin invertir; luego, en Inversiones, agrega cada instrumento y su compra.
2. **＋** para registrar el día a día. Gasto con tarjeta = gasto hoy; pagar la tarjeta después
   es una **Transferencia** a la tarjeta (no se vuelve a contar como gasto).
3. **Más → Presupuestos** y **Metas** cuando tengas un par de semanas de datos.

## Conceptos
- **Patrimonio neto** = activos (inversiones a valor de mercado) − pasivos.
- **Patrimonio líquido** = efectivo, bancos, ahorro e inversiones − tarjetas.
- **Resultado del mes** = ingresos − gastos (devengado). **Tasa de ahorro** = resultado / ingresos.
- **Flujo de efectivo** = entradas − salidas de cuentas líquidas (aquí sí cuenta el pago de tarjeta,
  y no la compra con tarjeta).
- **Qué movió tu patrimonio:** resultado + plusvalía no realizada + saldos iniciales/ajustes +
  efecto cambiario. Transferencias y aportaciones no cambian el patrimonio.
- **Pago para no generar intereses:** saldo al último corte − mensualidades MSI aún no facturadas
  − pagos desde el corte. El pago mínimo depende de tu banco y no se calcula.
- **Inversiones:** costo promedio ponderado; comisiones de compra suman al costo; al vender, la
  diferencia contra el costo es *ganancia realizada* (ingreso). Los precios se capturan a mano
  y muestran fecha y origen; con más de 7 días se marcan como desactualizados.

## Conciliar
En cada cuenta, **Conciliar saldo** compara con tu banco y registra la diferencia como ajuste
(no afecta tus gastos) o, si fue un gasto olvidado, como gasto sin categoría. En inversiones se
concilia solo el efectivo de la cuenta.

## Respaldo y recuperación
- **Exportar respaldo (JSON):** completo; restáuralo en Ajustes → Restaurar respaldo.
- **Respaldo cifrado:** igual, protegido con una frase (AES-256). Sin la frase no se puede abrir.
- **CSV:** un renglón por asiento, para Excel.
- **Instantáneas:** Caudal guarda una al día y una antes de cada importación o borrado.
- **Importar estado de cuenta (CSV):** columnas fecha, descripcion, importe (negativo = cargo) y
  opcional categoria. Las filas ya existentes se omiten.

## Privacidad
Nada sale de tu iPhone. El ojo de Inicio oculta importes. El código de bloqueo es una pantalla
de privacidad; la protección de fondo es el cifrado de tu iPhone (usa código y Face ID).
