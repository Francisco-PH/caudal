# Sistema de diseño de Caudal

**Caudal** significa a la vez *flujo de agua* y *fortuna*. La identidad combina la sobriedad de
la banca privada con la claridad de una herramienta profesional.

## Principios
1. **Una cifra protagonista por pantalla.** El patrimonio, el saldo o el valor del portafolio se
   muestran en serif de exhibición; todo lo demás es secundario.
2. **Calma.** Papel cálido, tinta profunda, un solo acento. El color comunica estado, no adorna.
3. **Precisión visible.** Números tabulares, signos explícitos (+ / −), origen y fecha de cada precio.
4. **Lo cotidiano, inmediato.** El botón central abre la captura rápida en cualquier pantalla.
5. **La complejidad bajo demanda.** Asientos contables, tablas de amortización y detalles viven
   un toque más adentro.

## Tipografía
- Interfaz: `-apple-system` (SF Pro en iPhone).
- Cifras protagonistas: `ui-serif` (New York en iPhone), peso 500, interletrado −0.01em.
- Números: `font-variant-numeric: tabular-nums` en todo importe.
- Escala: 46 (captura) · 36–48 (héroe, fluida) · 30 (títulos) · 17 (hojas) · 16 (cuerpo) · 13 (secundario) · 12 (etiquetas en versalitas con 0.08em).

## Color
| Token | Claro | Oscuro | Uso |
|---|---|---|---|
| `--bg` | #f4f2ec papel | #0b0c0e | fondo |
| `--surface` | #ffffff | #16181c | tarjetas |
| `--ink` | #15171b | #f2f0ea | texto principal |
| `--accent` | #0e6b57 verde caudal | #4fc0a0 | acción primaria, gráficas |
| `--gold` | #a88a4a | #cdb27a | serie secundaria, detalles |
| `--pos` / `--neg` / `--warn` | verde / rojo ladrillo / ámbar | versiones claras | estados |

Sin degradados decorativos; solo un degradado sutil bajo la curva del patrimonio.
Contraste AA verificado en los pares texto/fondo principales.

## Componentes
- **Tarjeta** (radio 18, borde de 1 px + sombra suave), **fila de lista** (≥56 px de alto, área táctil completa).
- **Hoja modal** desde abajo, con Cancelar / título / acción; Escape y toque en el fondo cierran.
- **Captura rápida**: monto grande, chips de cuenta, cuadrícula de 8 categorías frecuentes,
  teclado numérico propio (evita que el teclado del sistema tape la pantalla), fecha Hoy/Ayer, MSI.
- **Controles segmentados**, **interruptores** estilo iOS, **chips**, **barras de progreso** con tono de estado.
- **Gráficas SVG propias**: área (patrimonio), barras pareadas (ingresos/gastos), dona (distribución).
- **Estados**: vacío con glifo y siguiente paso, carga con esqueletos, errores en lenguaje llano, avisos con Deshacer.

## Navegación
Barra inferior translúcida: Inicio · Movimientos · **＋** · Cuentas · Más. Inversiones se abre
desde Cuentas e Inicio. Rutas por hash (`#/cuentas/<id>`) para que el botón atrás funcione.

## Movimiento
Transiciones de 0.2–0.32 s con curva `cubic-bezier(.2,.8,.2,1)`; hojas que suben, páginas que
aparecen 4 px. Todo se desactiva con `prefers-reduced-motion`.

## Accesibilidad
Nombres accesibles en botones de icono, `aria-pressed` en chips y segmentos, `role=progressbar`,
`aria-live` en el monto capturado y en avisos, foco visible, tamaño de texto respetado, áreas
táctiles ≥44 pt. Modo "Ocultar importes" para privacidad en público.

## Adaptación
Diseñado para 375–430 pt de ancho, con `safe-area-inset` para Dynamic Island y barra de inicio.
Contenido limitado a 640 px en pantallas grandes.
