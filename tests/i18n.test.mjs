// node --test tests/i18n.test.mjs (sin dependencias)
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { registerHooks } from 'node:module';

// Las figuras dependen de three (CDN) y aquí solo interesan los textos: se sustituyen por un módulo vacío
const stub = 'data:text/javascript,' + encodeURIComponent('const f = () => {}; export { f as pulso, f as vigia, f as marea, f as trading, f as calle, f as graph };');
registerHooks({ resolve: (spec, ctx, next) => (spec.includes('shapes.js') ? { url: stub, shortCircuit: true } : next(spec, ctx)) });

const { projectsFor } = await import('../js/projects.js');
const { PROJECTS_EN } = await import('../js/i18n/projects.en.js');
const { UI } = await import('../js/i18n/ui.js');
const { langOf, idOf, pathFor } = await import('../js/i18n/lang.js');
const read = (f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
const es = projectsFor('es'), en = projectsFor('en');

const spanish = (s) => /[áéíóúñ¿¡]|\b(el|los|las|una|con|para|por|del|que|proyectos?)\b/i.test(s.replace(/Vigía|Collación|Andalucía|Gómez/g, ''));
// Cifras de un texto, sin separadores de miles ni decimales: deben coincidir entre idiomas
const digits = (s) => (s.match(/\d+(?:[.,]\d+)*/g) || []).map((x) => x.replace(/[.,]/g, '')).sort();

test('los dos idiomas tienen las mismas claves de interfaz', () => {
  assert.deepEqual(Object.keys(UI.en).sort(), Object.keys(UI.es).sort());
  Object.values(UI.en).forEach((v) => assert.ok(v && !spanish(v), v));
});

test('cada proyecto está traducido entero y con las mismas cifras', () => {
  assert.deepEqual(Object.keys(PROJECTS_EN).sort(), es.map((p) => p.id).sort());
  es.forEach((p, i) => {
    const q = en[i], tr = PROJECTS_EN[p.id];
    ['kind', 'year', 'title', 'tagline', 'body', 'metrics', 'links'].forEach((k) => assert.ok(tr[k]?.length, `${p.id}: falta ${k}`));
    const pairs = [[p.tagline, q.tagline]];
    ['body', 'metrics', 'links'].forEach((k) => assert.equal(q[k].length, p[k].length, `${p.id}: ${k}`));
    p.body.forEach((t, k) => pairs.push([t, q.body[k]]));
    p.metrics.forEach((m, k) => pairs.push([m.join(' '), q.metrics[k].join(' ')]));
    pairs.forEach(([a, b]) => { assert.notEqual(a, b); assert.ok(!spanish(b), b); assert.deepEqual(digits(b), digits(a), b); });
    p.links.forEach(([, u], k) => assert.equal(q.links[k][1], u.endsWith('.netlify.app') ? `${u}/en` : u));
  });
});

test('en/index.html tiene la misma estructura que index.html y no deja español', () => {
  const a = read('index.html'), b = read('en/index.html');
  const shape = (h) => h.replace(/>[^<]+/g, '>').replace(/ (content|aria-label|lang|hreflang)="[^"]*"/g, ' $1')
    .replace(/(class="(?:brand|lang)" href)="[^"]*"/g, '$1');
  assert.equal(shape(b), shape(a));
  assert.match(b, /<html lang="en">/);
  const body = b.replace(/<style[\s\S]*?<\/style>|<script[\s\S]*?<\/script>/g, '').replace(/<a id="lang".*/, '');
  const texts = [...body.matchAll(/>([^<]+)/g), ...body.matchAll(/(?:content|aria-label)="([^"]*)"/g)].map((m) => m[1]);
  texts.forEach((t) => assert.ok(!spanish(t), t));
});

test('rutas: ida y vuelta entre idiomas', () => {
  for (const id of ['', ...es.map((p) => p.id)]) for (const l of ['es', 'en']) {
    const path = pathFor(l, id);
    assert.equal(langOf(path), l); assert.equal(idOf(path), id);
  }
  assert.equal(pathFor('en'), '/en'); assert.equal(pathFor('es'), '/');
  assert.equal(idOf('/en/'), ''); assert.equal(langOf('/energia'), 'es'); assert.equal(idOf('/energia'), 'energia');
});
