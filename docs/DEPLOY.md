# Publicar Caudal (requiere autorización del usuario)

`npm run build` genera `dist/`. Publicarla crea una dirección pública que entrega **solo el
código de la app** (HTML/JS/CSS/íconos). No hay datos en el servidor: cada dispositivo guarda
los suyos. Aun así, cualquiera con la dirección podría abrir una copia vacía de la app.

| Opción | Costo | Qué necesitas | Notas |
|---|---|---|---|
| Cloudflare Pages | Gratis | Cuenta de Cloudflare | Sube `dist/` arrastrando la carpeta (Workers & Pages → Create → Pages → Upload assets). Dirección `*.pages.dev`. Recomendada. |
| GitHub Pages | Gratis (repo público) | Cuenta de GitHub y conectarla | El código quedaría público si el repositorio es público; en planes de pago puede ser privado. Se automatiza con una Action. |
| Netlify Drop | Gratis | Cuenta de Netlify | Arrastra `dist/` a app.netlify.com/drop. |

Cabeceras recomendadas (ya incluidas en `public/_headers` para Cloudflare/Netlify):
`Cache-Control: no-cache` para `index.html` y `sw.js`; recursos con hash, caché larga.

Después de publicar, sigue "Instalar en el iPhone" en `README.md`.

Para actualizar: vuelve a subir `dist/`. El service worker descarga la nueva versión la próxima
vez que abras la app con conexión; tus datos no se tocan (las migraciones de esquema son automáticas).
