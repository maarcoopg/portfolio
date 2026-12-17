import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { projectsFor } from './projects.js?v=20261217a';
import { langOf, idOf, pathFor } from './i18n/lang.js?v=20261217a';
import { UI } from './i18n/ui.js?v=20261217a';
import { textShape, shelf, normalize } from './shapes.js?v=20261217a';

const $ = (s) => document.querySelector(s);
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const coarse = matchMedia('(pointer: coarse)').matches;
const small = Math.min(innerWidth, innerHeight) < 700;
const N = small ? 15000 : 28000;
const FOV = 40, CAMZ = 12;
const LANG = langOf(location.pathname), T = UI[LANG], PROJECTS = projectsFor(LANG);
const url = (id) => pathFor(LANG, id);

// ── Interfaz (se construye aunque no haya WebGL)
const slotsEl = $('#slots'), panel = $('#panel');
PROJECTS.forEach((p, i) => {
  const b = document.createElement('a');
  b.className = 'slot'; b.href = url(p.id); b.style.setProperty('--accent', p.accent);
  b.innerHTML = `<span class="slot-n">${String(i + 1).padStart(2, '0')}</span><span class="slot-t">${p.title}</span><span class="slot-k">${p.kind}</span>`;
  b.setAttribute('aria-label', `${p.title}: ${p.tagline}`);
  b.addEventListener('pointerenter', () => setHover(i));
  b.addEventListener('pointerleave', () => { if (state.hover === i) setHover(-1); });
  b.addEventListener('focus', () => setHover(i));
  b.addEventListener('blur', () => { if (state.hover === i) setHover(-1); });
  slotsEl.appendChild(b);
});

function renderPanel(i) {
  const p = PROJECTS[i], n = PROJECTS.length;
  panel.style.setProperty('--accent', p.accent);
  panel.innerHTML = `
    <div class="pn-top" style="--i:0"><span>${String(i + 1).padStart(2, '0')} / ${String(n).padStart(2, '0')}</span><span>${p.kind}</span><span>${p.year}</span></div>
    <h2 class="pn-title" style="--i:1">${p.title}</h2>
    <p class="pn-tag" style="--i:2">${p.tagline}</p>
    <div class="pn-metrics" style="--i:3">${p.metrics.map(([v, l]) => `<div><strong>${v}</strong><span>${l}</span></div>`).join('')}</div>
    ${p.body.map((t, k) => `<p class="pn-body" style="--i:${4 + k}">${t}</p>`).join('')}
    <ul class="pn-stack" style="--i:6">${p.stack.map((s) => `<li>${s}</li>`).join('')}</ul>
    <div class="pn-links" style="--i:7">${p.links.map(([l, u]) => `<a href="${u}" target="_blank" rel="noopener">${l} <span aria-hidden="true">↗</span></a>`).join('') || '<span class="pn-private">${T.privateCode}</span>'}</div>
    <nav class="pn-nav" style="--i:8">
      <a href="${url(PROJECTS[(i + n - 1) % n].id)}" aria-label="${T.prev}">← ${PROJECTS[(i + n - 1) % n].title}</a>
      <a href="${url()}" class="pn-back">${T.projects}</a>
      <a href="${url(PROJECTS[(i + 1) % n].id)}" aria-label="${T.next}">${PROJECTS[(i + 1) % n].title} →</a>
    </nav>`;
  panel.scrollTop = 0;
}

// ── WebGL
let renderer;
try {
  renderer = new THREE.WebGLRenderer({ canvas: $('#gl'), antialias: false, powerPreference: 'high-performance' });
} catch (e) {
  document.body.classList.add('no-webgl');
}

const state = { mode: 'boot', project: -1, hover: -1 };
let setHover = () => {};

// ── Rutas limpias (/pulso-pvpc) con History API; el servidor sirve index.html (o en/index.html bajo /en) para cualquier ruta
const currentId = () => idOf(decodeURIComponent(location.pathname));
if (location.hash.startsWith('#/')) history.replaceState(null, '', url(location.hash.slice(2))); // enlaces antiguos con #
if (currentId() && !PROJECTS.some((p) => p.id === currentId())) history.replaceState(null, '', url());
if (location.pathname === '/en/') history.replaceState(null, '', url()); // Netlify puede añadir la barra final
const listeners = [];
function onNavigate(fn) { listeners.push(fn); }
function go(path) {
  if (path === location.pathname) return;
  history.pushState(null, '', path);
  listeners.forEach((fn) => fn());
}
addEventListener('popstate', () => listeners.forEach((fn) => fn()));

// ── Cambio de idioma: enlace normal (carga el otro HTML) que apunta siempre a esta misma página
const langLink = $('#lang'), SWITCH = 'cambio-idioma';
function syncLang() {
  langLink.setAttribute('href', pathFor(LANG === 'en' ? 'es' : 'en', currentId()));
  document.querySelectorAll('link[rel="alternate"][hreflang]').forEach((l) => {
    l.href = 'https://maarcoopg.es' + pathFor(l.hreflang === 'en' ? 'en' : 'es', currentId());
  });
}
onNavigate(syncLang);
syncLang();
// al cambiar de idioma no se repite la espera larga de la portada
let switched = false;
try { switched = sessionStorage.getItem(SWITCH) === '1'; sessionStorage.removeItem(SWITCH); } catch { /* sin almacenamiento */ }
langLink.addEventListener('click', () => { try { if (state.mode !== 'intro') sessionStorage.setItem(SWITCH, '1'); } catch { /* sin almacenamiento */ } });

document.addEventListener('click', (e) => {
  const a = e.target.closest('a[href^="/"]:not([hreflang])');
  if (!a || a.target || e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
  e.preventDefault();
  go(a.getAttribute('href'));
});

if (renderer) start();
else { document.body.classList.add('ready', 'mode-shelf'); onNavigate(fallbackRoute); fallbackRoute(); }

function fallbackRoute() {
  const i = PROJECTS.findIndex((p) => p.id === currentId());
  document.body.classList.toggle('mode-project', i >= 0);
  document.body.classList.toggle('mode-shelf', i < 0);
  if (i >= 0) renderPanel(i);
}

async function start() {
  renderer.setPixelRatio(Math.min(devicePixelRatio, small ? 1.5 : 2));
  renderer.setSize(innerWidth, innerHeight);
  renderer.setClearColor(0x04050a, 1);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(FOV, innerWidth / innerHeight, 0.1, 100);
  camera.position.z = CAMZ;
  const group = new THREE.Group();
  scene.add(group);

  // Geometría: posición "desde" y "hacia" + color, y datos por partícula
  const geo = new THREE.BufferGeometry();
  const A = (k) => new THREE.BufferAttribute(new Float32Array(N * k), k);
  const at = { aFrom: A(3), aTo: A(3), aColFrom: A(3), aColTo: A(3), aRand: A(1), aSlot: A(1), aPivot: A(3) };
  for (let i = 0; i < N; i++) at.aRand.array[i] = Math.random();
  at.aSlot.array.fill(-1);
  geo.setAttribute('position', at.aTo);
  Object.entries(at).forEach(([k, v]) => geo.setAttribute(k, v));

  const uni = {
    uT: { value: 0 }, uTime: { value: 0 }, uSize: { value: small ? 0.05 : 0.042 }, uScale: { value: 1 },
    uMouse: { value: new THREE.Vector3(99, 99, 99) }, uMouseK: { value: 0 }, uMouseR: { value: 1.35 },
    uHov: { value: new Array(8).fill(0) }, uSpinFrom: { value: 0 }, uSpinTo: { value: 0 },
    uSwirl: { value: reduce ? 0 : 1 }, uVel: { value: 0 },
  };
  const mat = new THREE.ShaderMaterial({
    uniforms: uni, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: /* glsl */ `
      uniform float uT, uTime, uSize, uScale, uMouseK, uMouseR, uSpinFrom, uSpinTo, uSwirl, uVel;
      uniform vec3 uMouse;
      attribute vec3 aFrom, aTo, aColFrom, aColTo, aPivot;
      attribute float aRand, aSlot;
      varying vec3 vCol;
      varying float vA;
      uniform float uHov[8];
      float hov() {
        if (aSlot < -0.5) return 0.0;
        int k = int(aSlot + 0.5);
        float h = 0.0;
        for (int j = 0; j < 8; j++) if (j == k) h = uHov[j];
        return h;
      }
      vec3 spin(vec3 p, float on) {
        if (on < 0.5 || aSlot < -0.5) return p;
        vec3 q = p - aPivot;
        float a = uTime * 0.32 + aSlot * 1.7;
        float c = cos(a), s = sin(a);
        q.xz = mat2(c, -s, s, c) * q.xz;
        float h = hov();
        q *= 1.0 + 0.16 * h;
        return q + aPivot;
      }
      // Color animado (Vigía): r < 0 marca la partícula; g = brillo, b = fase. Ciclo ≈ 11 s.
      float rnd(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
      // Collación: r = -4 → ventana (b = número). Cada una tiene su turno, de 4 a 10 s, y en cada turno se
      // sortea si está encendida; el cambio dura medio segundo.
      vec3 window(vec3 c) {
        float id = c.b, per = 4.0 + 6.0 * rnd(vec2(id, 1.7));
        float q = uTime / per + rnd(vec2(id, 9.1)), n = floor(q);
        float was = step(0.52, rnd(vec2(id, n - 1.0))), now = step(0.52, rnd(vec2(id, n)));
        float lit = mix(was, now, smoothstep(0.0, 0.5 / per, fract(q)));
        vec3 warm = mix(vec3(1.0, 0.62, 0.2), vec3(1.0, 0.86, 0.5), rnd(vec2(id, 4.3)));
        return mix(vec3(0.07, 0.1, 0.2), warm * 1.25, lit) * c.g;
      }
      // Marea (ciclo de 10 s): r = -2 → celda de batería (b = batería + altura); r = -3 → cable (b = recorrido).
      vec3 tide(vec3 c) {
        float cyc = fract(uTime * 0.1);
        float drain = smoothstep(0.92, 1.0, cyc); // al final del ciclo se vacían y vuelta a empezar
        if (c.r < -2.5) {
          float w = fract(c.b * 4.0 - uTime * 0.9);
          float pulse = smoothstep(0.55, 0.95, w) * (1.0 - smoothstep(0.95, 1.0, w));
          return mix(vec3(0.1, 0.22, 0.26), vec3(1.0, 0.85, 0.35), pulse * (1.0 - drain)) * c.g;
        }
        float k = floor(c.b), y = fract(c.b);
        float lvl = mix(0.12, 1.0, clamp((cyc - k * 0.12) / 0.56, 0.0, 1.0));
        lvl = mix(lvl, 0.12, drain);
        vec3 red = vec3(1.0, 0.13, 0.08), amber = vec3(1.0, 0.68, 0.1), green = vec3(0.2, 1.0, 0.42);
        vec3 on = lvl < 0.5 ? mix(red, amber, smoothstep(0.15, 0.5, lvl)) : mix(amber, green, smoothstep(0.5, 0.85, lvl));
        return mix(vec3(0.07, 0.13, 0.16), on, smoothstep(y - 0.05, y + 0.03, lvl)) * c.g;
      }
      vec3 heat(vec3 c) {
        if (c.r > -0.5) return c;
        if (c.r < -3.5) return window(c);
        if (c.r < -1.5) return tide(c);
        float t = fract(uTime * 0.09 - c.b * 0.12);
        vec3 grey = vec3(0.55, 0.6, 0.66), white = vec3(0.95, 0.95, 0.92), yel = vec3(1.0, 0.76, 0.12), red = vec3(1.0, 0.16, 0.06);
        vec3 k = t < 0.3 ? mix(grey, white, t / 0.3) : t < 0.6 ? mix(white, yel, (t - 0.3) / 0.3)
               : t < 0.88 ? mix(yel, red, (t - 0.6) / 0.28) : mix(red, grey, (t - 0.88) / 0.12);
        return k * c.g;
      }
      vec3 hash3(float n) { return fract(sin(vec3(n, n + 1.0, n + 2.0) * vec3(43758.5453, 22578.1459, 19642.3490))) * 2.0 - 1.0; }
      void main() {
        float delay = aRand * 0.38;
        float t = clamp((uT - delay) / (1.0 - 0.38), 0.0, 1.0);
        float e = t < 0.5 ? 4.0 * t * t * t : 1.0 - pow(-2.0 * t + 2.0, 3.0) / 2.0;
        vec3 a = spin(aFrom, uSpinFrom), b = spin(aTo, uSpinTo);
        vec3 p = mix(a, b, e);
        float arc = sin(3.14159265 * e) * uSwirl;
        // vórtice: giro alrededor del eje Y + estallido en una dirección propia de cada partícula
        float ang = arc * (1.6 + aRand * 2.4);
        float c = cos(ang), s = sin(ang);
        p.xz = mat2(c, -s, s, c) * p.xz;
        vec3 dir = normalize(hash3(aRand * 100.0) + 1e-4);
        p += dir * arc * (1.2 + aRand * 3.0);
        p.y += arc * sin(aRand * 40.0 + uTime) * 0.6;
        // respiración en reposo
        p += 0.022 * vec3(sin(uTime * 0.7 + aRand * 40.0), cos(uTime * 0.9 + aRand * 31.0), sin(uTime * 0.6 + aRand * 22.0));
        float h = hov();
        p += dir * h * (0.05 + 0.05 * sin(uTime * 5.0 + aRand * 30.0));
        // ratón: repulsión con un anillo de onda
        vec3 dm = p - uMouse;
        float d = length(dm);
        float f = uMouseK * smoothstep(uMouseR, 0.0, d);
        p += normalize(dm + 1e-4) * f * (0.55 + 0.6 * uVel);
        p += dir * f * 0.15 * sin(uTime * 6.0 + aRand * 50.0);
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mv;
        float sz = uSize * (0.55 + aRand * 0.9) * (1.0 + h * 0.5 + f * 0.8 + arc * 0.6);
        gl_PointSize = sz * uScale / -mv.z;
        vCol = mix(heat(aColFrom), heat(aColTo), e) * (1.0 + h * 0.55 + f * 0.6 + arc * 0.4);
        vA = 1.0;
      }`,
    fragmentShader: /* glsl */ `
      varying vec3 vCol; varying float vA;
      void main() {
        float d = length(gl_PointCoord - 0.5);
        float a = smoothstep(0.5, 0.0, d);
        a *= a;
        gl_FragColor = vec4(vCol * a * 0.6, a * vA);
      }`,
  });
  const points = new THREE.Points(geo, mat);
  points.frustumCulled = false;
  group.add(points);

  // Postprocesado
  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(new THREE.Vector2(innerWidth / (small ? 2 : 1), innerHeight / (small ? 2 : 1)), 0.5, 0.35, 0.5);
  composer.addPass(bloom);
  // aberración cromática radial que se dispara durante la transición
  const ca = new ShaderPass({
    uniforms: { tDiffuse: { value: null }, uAmt: { value: 0 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform sampler2D tDiffuse; uniform float uAmt; varying vec2 vUv;
      void main(){ vec2 d = vUv - 0.5; float k = uAmt * 0.012 * dot(d, d) * 4.0;
        vec3 c = vec3(texture2D(tDiffuse, vUv + d * k).r, texture2D(tDiffuse, vUv).g, texture2D(tDiffuse, vUv - d * k).b);
        // compresión suave de las luces altas: evita que los colores se quemen a blanco
        vec3 knee = vec3(0.55);
        c = mix(c, knee + (1.0 - knee) * (1.0 - exp(-(c - knee) / (1.0 - knee))), step(knee, c));
        gl_FragColor = vec4(c, 1.0); }`,
  });
  // último pase: escribe en pantalla sin conversión de color (los colores del shader ya son de pantalla)
  composer.addPass(ca);

  // ── Formas
  await document.fonts.load('800 200px "Unbounded"').catch(() => {});
  const visible = () => { const vh = 2 * CAMZ * Math.tan((FOV * Math.PI) / 360); return { vh, vw: vh * camera.aspect }; };
  const nameLines = () => (camera.aspect < 0.9 ? ['MARCO', 'PADILLA'] : ['MARCO PADILLA']);
  const big = PROJECTS.map((p) => null);
  const bigShape = (i) => (big[i] ||= { ...normalize(p(i).gen(N), p(i).size || 5), isShelf: false });
  const p = (i) => PROJECTS[i];
  let shelfShape = null, shelfCols = 0;
  const getShelf = () => {
    const cols = camera.aspect < 0.85 ? 2 : 3;
    if (!shelfShape || cols !== shelfCols) { shelfCols = cols; shelfShape = { ...shelf(N, PROJECTS.map((q) => q.gen), cols, Math.ceil(PROJECTS.length / cols)), isShelf: true }; }
    return shelfShape;
  };
  // nube inicial: polvo esférico
  const dust = (() => { const pos = new Float32Array(N * 3), col = new Float32Array(N * 3); for (let i = 0; i < N; i++) { const u = Math.random() * 6.283, v = Math.acos(Math.random() * 2 - 1), r = 6 + Math.random() * 10; pos.set([r * Math.sin(v) * Math.cos(u), r * Math.cos(v), r * Math.sin(v) * Math.sin(u) - 4], i * 3); col.set([0.15, 0.2, 0.35], i * 3); } return { pos, col, isShelf: false }; })();
  let nameShape = textShape(N, nameLines());

  // ── Morph
  let cur = dust, morph = null, queued = null;
  at.aTo.array.set(dust.pos); at.aColTo.array.set(dust.col);
  function morphTo(target, dur = 2.2) {
    if (morph) { queued = [target, dur]; return; }
    at.aFrom.array.set(at.aTo.array); at.aColFrom.array.set(at.aColTo.array);
    at.aTo.array.set(target.pos); at.aColTo.array.set(target.col);
    if (target.isShelf) { at.aSlot.array.set(target.slot); at.aPivot.array.set(target.pivot); }
    uni.uSpinFrom.value = cur.isShelf ? 1 : 0;
    uni.uSpinTo.value = target.isShelf ? 1 : 0;
    ['aFrom', 'aTo', 'aColFrom', 'aColTo', 'aSlot', 'aPivot'].forEach((k) => (at[k].needsUpdate = true));
    uni.uT.value = 0;
    cur = target;
    morph = { t0: performance.now(), dur: (reduce ? 0.5 : dur) * 1000 };
    document.body.classList.add('morphing');
  }

  // ── Encuadre del grupo según la vista
  const goal = { x: 0, y: 0, s: 1 };
  function frame() {
    const { vh, vw } = visible();
    if (state.mode === 'intro') { goal.s = Math.min((vw * 0.86) / 9, (vh * 0.6) / (nameLines().length * 1.9)); goal.x = 0; goal.y = 0.2; }
    else if (state.mode === 'shelf') { const sh = getShelf(); goal.s = Math.min((vw * 0.92) / sh.W, (vh * 0.74) / sh.H); goal.x = 0; goal.y = -0.25; }
    else if (state.mode === 'project') {
      if (camera.aspect > 1) { goal.s = Math.min(vw * 0.5, vh * 0.78) / 5.4; goal.x = -vw * 0.2; goal.y = 0; }
      else { goal.s = Math.min(vw * 0.86, vh * 0.4) / 5.4; goal.x = 0; goal.y = vh * 0.27; }
    }
  }

  // ── Navegación
  setHover = (i) => { state.hover = i; };
  function route() {
    const i = PROJECTS.findIndex((q) => q.id === currentId());
    if (i >= 0) {
      if (state.mode === 'project' && state.project === i) return;
      state.mode = 'project'; state.project = i; setHover(-1);
      renderPanel(i);
      document.title = `${PROJECTS[i].title} · Marco Padilla Gómez`;
      document.documentElement.style.setProperty('--accent', PROJECTS[i].accent);
      morphTo(bigShape(i), 2.3);
    } else {
      if (state.mode === 'shelf') return;
      state.mode = 'shelf'; state.project = -1;
      document.title = T.homeTitle;
      morphTo(getShelf(), state.mode === 'intro' ? 2.6 : 2.2);
    }
    document.body.classList.toggle('mode-project', state.mode === 'project');
    document.body.classList.toggle('mode-shelf', state.mode === 'shelf');
    document.body.classList.remove('mode-intro');
    $('#state').textContent = state.mode === 'project' ? `${T.stateProject} ${String(i + 1).padStart(2, '0')} · ${PROJECTS[i].title.toUpperCase()}` : `${String(PROJECTS.length).padStart(2, '0')} ${T.stateProjects}`;
    frame();
  }
  const enter = () => { if (state.mode === 'intro') route(); };
  $('#enter').addEventListener('click', enter);
  addEventListener('wheel', (e) => { if (e.deltaY > 0) enter(); }, { passive: true });
  addEventListener('keydown', (e) => {
    if (state.mode === 'intro' && ['Enter', ' ', 'ArrowDown'].includes(e.key)) enter();
    if (state.mode !== 'project') return;
    const n = PROJECTS.length;
    if (e.key === 'Escape') go(url());
    if (e.key === 'ArrowRight') go(url(PROJECTS[(state.project + 1) % n].id));
    if (e.key === 'ArrowLeft') go(url(PROJECTS[(state.project + n - 1) % n].id));
  });
  onNavigate(() => { if (state.mode !== 'intro') route(); });

  // ── Puntero: repulsión y arrastre para girar
  const ndc = new THREE.Vector2(9, 9), ray = new THREE.Raycaster(), plane = new THREE.Plane(), hit = new THREE.Vector3();
  const rot = { x: 0, y: 0, tx: 0, ty: 0 };
  let mouseOn = false, lastMove = 0, vel = 0, drag = null;
  const cursor = $('#cursor');
  addEventListener('pointermove', (e) => {
    const nx = (e.clientX / innerWidth) * 2 - 1, ny = -(e.clientY / innerHeight) * 2 + 1;
    vel = Math.min(1, vel + Math.hypot(nx - ndc.x, ny - ndc.y) * 4);
    ndc.set(nx, ny); mouseOn = true; lastMove = performance.now();
    if (drag) { rot.ty = drag.ry + (e.clientX - drag.x) * 0.006; rot.tx = Math.max(-0.6, Math.min(0.6, drag.rx + (e.clientY - drag.y) * 0.004)); }
    if (!coarse) cursor.style.transform = `translate(${e.clientX}px, ${e.clientY}px)`;
  });
  $('#gl').addEventListener('pointerdown', (e) => { if (state.mode === 'project') { drag = { x: e.clientX, y: e.clientY, ry: rot.ty, rx: rot.tx }; document.body.classList.add('dragging'); } });
  addEventListener('pointerup', () => { drag = null; document.body.classList.remove('dragging'); if (coarse) mouseOn = false; });
  document.addEventListener('pointerleave', () => (mouseOn = false));
  document.addEventListener('mouseover', (e) => cursor.classList.toggle('on-link', !!e.target.closest('a,button')));

  // ── Redimensionado
  addEventListener('resize', () => {
    camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
    renderer.setSize(innerWidth, innerHeight); composer.setSize(innerWidth, innerHeight);
    uni.uScale.value = (innerHeight * renderer.getPixelRatio()) / (2 * Math.tan((FOV * Math.PI) / 360));
    if (state.mode === 'shelf') { const cols = shelfCols; getShelf(); if (cols !== shelfCols) { morph = null; morphTo(shelfShape, 1.2); } }
    frame();
  });
  uni.uScale.value = (innerHeight * renderer.getPixelRatio()) / (2 * Math.tan((FOV * Math.PI) / 360));

  // ── Etiquetas de la estantería: celdas HTML sobre cada miniatura
  const slotEls = [...slotsEl.children], tmp = new THREE.Vector3();
  function placeSlots() {
    if (state.mode !== 'shelf') return;
    const sh = getShelf(), { vh } = visible(), pxPerUnit = (innerHeight / vh) * group.scale.x;
    const cw = 2.5 * pxPerUnit, chh = 2.3 * pxPerUnit;
    sh.centers.forEach(([cx, by], i) => {
      tmp.set(cx, by + 1.15, 0).applyMatrix4(group.matrixWorld).project(camera);
      const x = (tmp.x * 0.5 + 0.5) * innerWidth, y = (-tmp.y * 0.5 + 0.5) * innerHeight;
      const s = slotEls[i].style;
      s.width = `${cw}px`; s.height = `${chh}px`; s.transform = `translate(${x - cw / 2}px, ${y - chh / 2}px)`;
    });
  }

  // ── Bucle
  const clock = new THREE.Clock();
  let fpsAcc = 0, fpsN = 0;
  const coords = $('#coords');
  function tick() {
    const dt = Math.min(clock.getDelta(), 0.05), now = performance.now();
    uni.uTime.value += dt;
    if (morph) {
      const k = Math.min(1, (now - morph.t0) / morph.dur);
      uni.uT.value = k;
      if (k >= 1) { morph = null; document.body.classList.remove('morphing'); if (queued) { const [t, d] = queued; queued = null; cur = cur; morphTo(t, d); } }
    }
    const arc = Math.sin(Math.PI * uni.uT.value);
    bloom.strength = 0.5 + (morph ? arc * 0.45 : 0);
    ca.uniforms.uAmt.value = 0.25 + (morph && !reduce ? arc * 2.2 : 0);

    uni.uMouseR.value += ((state.mode === 'project' ? 1.35 : 0.7) - uni.uMouseR.value) * Math.min(1, dt * 3);
    // cada miniatura tiene su propio brillo: la anterior se apaga mientras la nueva se enciende
    const hv = uni.uHov.value;
    for (let k = 0; k < hv.length; k++) hv[k] += ((state.mode === 'shelf' && state.hover === k ? 1 : 0) - hv[k]) * Math.min(1, dt * 7);

    // grupo
    group.position.x += (goal.x - group.position.x) * Math.min(1, dt * 2.5);
    group.position.y += (goal.y - group.position.y) * Math.min(1, dt * 2.5);
    const s = group.scale.x + (goal.s - group.scale.x) * Math.min(1, dt * 2.5);
    group.scale.setScalar(s);
    if (state.mode === 'project') { if (!drag) rot.ty += dt * 0.18; }
    else { rot.ty = ndc.x < 2 ? ndc.x * 0.14 : 0; rot.tx = ndc.y < 2 ? -ndc.y * 0.08 : 0; }
    if (state.mode === 'project' && !drag) rot.tx += (0.32 - rot.tx) * Math.min(1, dt * 0.8);
    rot.y += (rot.ty - rot.y) * Math.min(1, dt * 3); rot.x += (rot.tx - rot.x) * Math.min(1, dt * 3);
    group.rotation.set(rot.x, rot.y, 0);
    group.updateMatrixWorld();

    // ratón en coordenadas locales del grupo
    vel *= Math.exp(-dt * 3);
    uni.uVel.value = vel;
    const active = mouseOn && now - lastMove < 2500;
    uni.uMouseK.value += ((active ? 1 : 0) - uni.uMouseK.value) * Math.min(1, dt * 5);
    if (mouseOn) {
      ray.setFromCamera(ndc, camera);
      plane.setFromNormalAndCoplanarPoint(camera.getWorldDirection(tmp).negate(), group.position);
      if (ray.ray.intersectPlane(plane, hit)) { group.worldToLocal(hit); uni.uMouse.value.lerp(hit, Math.min(1, dt * 14)); }
      if (coords) coords.textContent = `x ${hit.x >= 0 ? '+' : '−'}${Math.abs(hit.x).toFixed(2)}  y ${hit.y >= 0 ? '+' : '−'}${Math.abs(hit.y).toFixed(2)}  ·  ${N.toLocaleString(T.locale)} ${T.particles}`;
    }
    placeSlots();
    composer.render();

    // rendimiento: en equipos lentos se reduce la resolución
    fpsAcc += dt; fpsN++;
    if (fpsAcc > 2) { const fps = fpsN / fpsAcc; if (fps < 38 && renderer.getPixelRatio() > 1) { renderer.setPixelRatio(1); composer.setPixelRatio?.(1); dispatchEvent(new Event('resize')); } fpsAcc = 0; fpsN = 0; }
    if (!document.hidden) requestAnimationFrame(tick);
  }
  document.addEventListener('visibilitychange', () => { if (!document.hidden) { clock.getDelta(); requestAnimationFrame(tick); } });

  // ── Arranque: polvo → nombre → (clic / scroll / auto) estantería
  state.mode = 'intro';
  document.body.classList.add('ready', 'mode-intro');
  frame();
  group.scale.setScalar(goal.s); group.position.set(goal.x, goal.y, 0);
  tick();
  morphTo(nameShape, 2.4);
  const hasDeep = PROJECTS.some((q) => q.id === currentId());
  setTimeout(enter, hasDeep || switched ? 1200 : 5200);
}
