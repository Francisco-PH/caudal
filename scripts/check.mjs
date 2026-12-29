// Puerta de calidad única: tipos, pruebas, build y verificaciones del paquete final.
// Uso: npm run check   (debe terminar en "CHECK OK" antes de cada commit relevante)
import { execSync } from 'node:child_process';
import { readFileSync, readdirSync, existsSync, statSync } from 'node:fs';
import { join } from 'node:path';

const run = (cmd) => { console.log(`\n$ ${cmd}`); execSync(cmd, { stdio: 'inherit' }); };
run('npx tsc --noEmit');
run('npx vitest run');
run('npx vite build');

const fail = (m) => { console.error(`\n✗ ${m}`); process.exit(1); };
const dist = 'dist';
for (const f of ['index.html', 'sw.js', 'manifest.webmanifest', 'icons/apple-touch-icon.png']) if (!existsSync(join(dist, f))) fail(`falta ${f} en dist`);
const files = [];
const walk = (d) => readdirSync(d).forEach((f) => { const p = join(d, f); statSync(p).isDirectory() ? walk(p) : files.push(p); });
walk(dist);
const jsTotal = files.filter((f) => f.endsWith('.js')).reduce((s, f) => s + statSync(f).size, 0);
if (jsTotal > 400_000) fail(`JS demasiado grande: ${jsTotal} bytes`);
for (const f of files.filter((f) => /\.(js|html|css)$/.test(f))) {
  const src = readFileSync(f, 'utf8');
  // la app no debe hablar con terceros: ninguna URL absoluta salvo espacios de nombres XML/SVG y React/Preact docs
  const urls = [...src.matchAll(/https?:\/\/[a-z0-9.-]+/gi)].map((m) => m[0]).filter((u) => !/w3\.org|preactjs\.com|reactjs\.org|react\.dev/.test(u));
  if (urls.length) fail(`${f} contiene URLs externas: ${[...new Set(urls)].join(', ')}`);
  if (/fetch\(['"`]https?:/.test(src)) fail(`${f} hace fetch a red externa`);
}
const html = readFileSync(join(dist, 'index.html'), 'utf8');
if (!html.includes('Content-Security-Policy')) fail('index.html sin CSP');
run('node scripts/build-preview.mjs');
run('node scripts/smoke-preview.mjs dist-preview/caudal-preview.html');
console.log(`\nCHECK OK · ${files.length} archivos · JS ${(jsTotal / 1024).toFixed(0)} KB`);
