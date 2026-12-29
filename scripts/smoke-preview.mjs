import { Window } from 'happy-dom';
import { readFileSync } from 'node:fs';
const html = readFileSync(process.argv[2], 'utf8');
const js = html.match(/<script type="module">([\s\S]*)<\/script>\s*<\/body>/)[1];
const w = new Window({ url: 'https://example.invalid/', settings: { enableJavaScriptEvaluation: true, suppressInsecureJavaScriptEnvironmentWarning: true, disableJavaScriptFileLoading: true, disableCSSFileLoading: true } });
w.document.write(html.replace(/<script type="module">[\s\S]*<\/script>/, ''));
const s = w.document.createElement('script'); s.textContent = js; w.document.body.appendChild(s);
await new Promise(r => setTimeout(r, 1500));
const app = w.document.getElementById('app'); const t = app.textContent;
const amt = app.querySelector('.hero .amount')?.textContent; console.log('rendered:', !!amt, amt, t.includes('Vista previa con datos ficticios'), app.querySelectorAll('.tab').length + ' tabs'); if (!amt) process.exit(1);
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const seen = [];
for (const label of ['Movimientos', 'Cuentas', 'Más', 'Inicio']) {
  [...app.querySelectorAll('.tab')].find((b) => b.textContent.includes(label))?.click();
  await wait(150);
  seen.push(`${label}:${app.querySelector('h1')?.textContent ?? '—'}`);
}
for (const sub of ['Presupuestos', 'Metas y ahorro', 'Análisis', 'Planeación', 'Recurrentes', 'Categorías', 'Ajustes y respaldo']) {
  [...app.querySelectorAll('.tab')].find((b) => b.textContent.includes('Más'))?.click();
  await wait(100);
  [...app.querySelectorAll('button.row')].find((b) => b.textContent.includes(sub))?.click();
  await wait(150);
  seen.push(`${sub}:${app.querySelector('h1')?.textContent ?? '—'}`);
}
app.querySelector('.fab').click();
await wait(150);
seen.push('captura:' + !!w.document.querySelector('.sheet .keypad'));
console.log(seen.join(' | '));
const errs = w.document.querySelectorAll('[role=alert]').length; console.log('alerts', errs);
if (errs || seen.some((x) => x.endsWith('—') || x.endsWith('false'))) process.exit(1);
await w.happyDOM.close();
