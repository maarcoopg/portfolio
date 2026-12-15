// Generadores de nubes de puntos. Cada uno devuelve { pos, col } con exactamente n puntos.
import { Color } from 'three';
import { ALTO, BARRIOS } from './sevilla.js?v=20261215d';

const TAU = Math.PI * 2;
const R = Math.random;
const rs = (a = 1) => (R() - 0.5) * 2 * a; // aleatorio simétrico
const gauss = () => { let u = 0, v = 0; while (!u) u = R(); while (!v) v = R(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(TAU * v); };
const g = (x, m, s) => Math.exp(-(((x - m) / s) ** 2));

function seeded(seed) {
  return () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

const col = (h) => new Color(h);
const lerpC = (a, b, t) => a.clone().lerp(b, Math.min(1, Math.max(0, t)));

function builder(n) {
  const pos = new Float32Array(n * 3), cl = new Float32Array(n * 3);
  let i = 0;
  const b = {
    add(x, y, z, c, k = 1) {
      if (i >= n) return;
      pos[i * 3] = x; pos[i * 3 + 1] = y; pos[i * 3 + 2] = z;
      cl[i * 3] = c.r * k; cl[i * 3 + 1] = c.g * k; cl[i * 3 + 2] = c.b * k;
      i++;
    },
    part(frac, fn) { const k = Math.round(n * frac); for (let a = 0; a < k && i < n; a++) fn(a, k); },
    done(fill) { while (i < n) fill(); return { pos, col: cl }; },
  };
  return b;
}

// Punto en la superficie de una caja
function boxSurface(cx, cy, cz, w, h, d) {
  const f = Math.floor(R() * 6), u = rs(0.5), v = rs(0.5);
  const s = f % 2 ? 0.5 : -0.5;
  if (f < 2) return [cx + s * w, cy + u * h, cz + v * d];
  if (f < 4) return [cx + u * w, cy + s * h, cz + v * d];
  return [cx + u * w, cy + v * h, cz + s * d];
}

// ── 01 · Pulso PVPC: bombilla cuyo filamento es la curva del precio horario (7 días) + banda de pronóstico
const pulsoPrice = (h, d) => 0.85 * g(h, 8.5, 1.9) - (0.95 + 0.12 * Math.sin(d * 1.7)) * g(h, 14, 2.7) + (1.25 + 0.1 * Math.cos(d)) * g(h, 20.8, 1.8) + 0.12 * Math.sin(d * 1.3 + h * 0.2) - 0.1;
export function pulso(n) {
  const b = builder(n), lo = col('#1fd1c1'), hi = col('#ffb547'), band = col('#ff5fa2'), glass = col('#ffe2b0'), metal = col('#b8a27a');
  const C = 0.7, RS = 1.6, y0 = -0.35, rAt = (y) => { // perfil de la bombilla
    if (y >= y0) return Math.sqrt(Math.max(0, RS * RS - (y - C) ** 2));
    const r1 = Math.sqrt(RS * RS - (y0 - C) ** 2), t = (y + 1.3) / (y0 + 1.3);
    return 0.52 + (r1 - 0.52) * t * t * (3 - 2 * t);
  };
  const pc = (p) => lerpC(lo, hi, (p + 1) / 2.2);
  const F = (h, d, p) => [(h / 23 - 0.5) * 2.1, 0.55 + p * 0.5, (d / 6 - 0.5) * 0.9];
  b.part(0.3, () => { const y = -1.3 + R() * (C + RS + 1.3), a = R() * TAU, r = rAt(y); b.add(Math.cos(a) * r, y, Math.sin(a) * r, glass, 0.16 + (R() < 0.08 ? 0.35 : 0)); });
  b.part(0.4, () => { const d = Math.floor(R() * 7), h = R() * 23, p = pulsoPrice(h, d), [x, y, z] = F(h, d, p); b.add(x + rs(0.012), y + rs(0.012), z, pc(p), 1.05); });
  b.part(0.1, () => { const h = R() * 23, p = pulsoPrice(h, 6.5) + 0.08 + gauss() * 0.25, [x, y, z] = F(h, 7.4, p); b.add(x, y, z + rs(0.04), band, 0.7); });
  b.part(0.05, () => { const side = R() < 0.5 ? -1 : 1, t = R(), [fx, fy] = F(side < 0 ? 0 : 23, 3, pulsoPrice(side < 0 ? 0 : 23, 3)); b.add(fx * t, -1.25 + (fy + 1.25) * t, 0, metal, 0.6); });
  b.part(0.15, () => { const y = -2.25 + R() * 0.95, a = R() * TAU, r = 0.5 + 0.05 * Math.sin(y * 34); b.add(Math.cos(a) * r, y, Math.sin(a) * r, metal, 0.55 + 0.35 * (Math.sin(y * 34) > 0.6 ? 1 : 0)); });
  return b.done(() => { const a = R() * TAU, r = 0.25 * Math.sqrt(R()); b.add(Math.cos(a) * r, -2.3, Math.sin(a) * r, metal, 0.6); });
}

// ── Vigía: motor turbofán. El núcleo y la turbina se calientan solos (gris → blanco → amarillo → rojo)
// y vuelven a gris, como un motor que se degrada y pasa por mantenimiento. Las partículas «calientes»
// llevan color (-1, brillo, fase): el shader de main.js las anima con el tiempo.
export function vigia(n) {
  const b = builder(n), steel = col('#9fb3c8'), lip = col('#dfe9f2'), blade = col('#cfe0ee');
  const X0 = -1.6, X1 = 1.2, rN = (x) => 1 - 0.12 * ((x - X0) / (X1 - X0)) ** 2;
  const hot = (x, y, z, k) => b.add(x, y, z, { r: -1, g: k, b: (x - X1 + 0.4) / 1.6 }, 1);
  b.part(0.32, () => { const x = X0 + R() * (X1 - X0), a = R() * TAU, r = rN(x); b.add(x, Math.cos(a) * r, Math.sin(a) * r, steel, 0.3 + (R() < 0.06 ? 0.4 : 0)); });
  b.part(0.07, () => { const a = R() * TAU, r = 1 + rs(0.03); b.add(X0 + rs(0.03), Math.cos(a) * r, Math.sin(a) * r, lip, 1.1); });
  b.part(0.24, () => { const k = Math.floor(R() * 18), t = 0.18 + R() * 0.77, a = (k / 18) * TAU + t * 0.55 + rs(0.03); b.add(-1.35 + rs(0.04) + t * 0.08, Math.cos(a) * t, Math.sin(a) * t, blade, 0.75 + t * 0.4); });
  b.part(0.07, () => { const x = -1.75 + R() * 0.4, r = 0.22 * (x + 1.75) / 0.4, a = R() * TAU; b.add(x, Math.cos(a) * r, Math.sin(a) * r, lip, 0.9); });
  b.part(0.1, () => { const x = 0.3 + R() * 0.9, a = R() * TAU, r = 0.42 + 0.06 * (x - 0.3); hot(x, Math.cos(a) * r, Math.sin(a) * r, 0.75); });
  b.part(0.1, () => { const k = Math.floor(R() * 22), t = 0.12 + R() * 0.45, a = (k / 22) * TAU - t * 0.6 + rs(0.03); hot(X1 + rs(0.03), Math.cos(a) * t, Math.sin(a) * t, 1.05); });
  b.part(0.06, () => { const x = X1 + R() * 0.75, r = 0.55 - 0.35 * (x - X1) / 0.75, a = R() * TAU; hot(x, Math.cos(a) * r, Math.sin(a) * r, 0.6); });
  b.part(0.04, () => { const x = X1 + 0.75 + R() * 0.6, s2 = 0.16 + (x - X1) * 0.1, a = R() * TAU, r = s2 * Math.sqrt(R()); hot(x, Math.cos(a) * r, Math.sin(a) * r, 0.35); });
  return b.done(() => { const x = X0 + R() * (X1 - X0), a = R() * TAU, r = rN(x); b.add(x, Math.cos(a) * r, Math.sin(a) * r, steel, 0.3); });
}

// ── 02 · TFG: velas japonesas + media móvil + nube de sentimiento de noticias (FinBERT)
export function trading(n) {
  const rnd = seeded(7), N = 22, candles = [];
  let p = 0;
  for (let k = 0; k < N; k++) {
    const o = p, c = p + (rnd() - 0.45) * 0.9; p = c;
    const hiV = Math.max(o, c) + rnd() * 0.45, loV = Math.min(o, c) - rnd() * 0.45;
    candles.push({ x: (k / (N - 1) - 0.5) * 7, o, c, hi: hiV, lo: loV, v: 0.2 + rnd() * 0.8 });
  }
  const ys = candles.flatMap((k) => [k.hi, k.lo]), mid = (Math.max(...ys) + Math.min(...ys)) / 2;
  candles.forEach((k) => { k.o -= mid; k.c -= mid; k.hi -= mid; k.lo -= mid; });
  const up = col('#27c47a'), dn = col('#d9475f'), ma = col('#8fb3c9');
  const b = builder(n);
  b.part(0.38, () => { const k = candles[Math.floor(R() * N)], h = Math.max(Math.abs(k.c - k.o), 0.05); const [x, y, z] = boxSurface(k.x, (k.o + k.c) / 2, 0, 0.24, h, 0.24); b.add(x, y, z, k.c >= k.o ? up : dn, 0.34); });
  b.part(0.08, () => { const k = candles[Math.floor(R() * N)]; b.add(k.x + rs(0.01), k.lo + R() * (k.hi - k.lo), rs(0.01), k.c >= k.o ? up : dn, 0.3); });
  b.part(0.12, () => { const t = R() * (N - 1), a = Math.floor(t), f = t - a, c0 = candles[a], c1 = candles[Math.min(a + 1, N - 1)]; const avg = (j) => { let s = 0, m = 0; for (let q = Math.max(0, j - 3); q <= j; q++) { s += candles[q].c; m++; } return s / m; }; const y = avg(a) * (1 - f) + avg(Math.min(a + 1, N - 1)) * f; b.add(c0.x * (1 - f) + c1.x * f, y, 0.25 + rs(0.02), ma, 0.32); });
  b.part(0.27, () => { const k = candles[Math.floor(R() * N)], pos = k.c >= k.o; const a = R() * TAU, r = 0.3 * Math.cbrt(R()) + k.v * 0.1; b.add(k.x + Math.cos(a) * r, k.hi + 0.6 + k.v * 0.5 + Math.sin(a) * r, rs(0.35), pos ? up : dn, 0.24); });
  b.part(0.15, () => { const x = rs(3.7), z = rs(1.2); const gx = Math.abs(((x * 2) % 1)) < 0.06 || Math.abs(((z * 2) % 1)) < 0.08; b.add(x, -2.3, z, ma, gx ? 0.35 : 0.08); });
  return b.done(() => b.add(rs(3.5), rs(2), rs(1), ma, 0.12));
}

// ── 03 · Marea: marquesina con el panel solar arriba y tres baterías debajo, unidas por un cable.
// Las anima el shader de main.js con colores especiales:
//   (-2, brillo, batería + altura) → carga de abajo arriba, de rojo (poca) a verde (mucha)
//   (-3, brillo, recorrido 0..1)   → pulsos de energía que van del panel a las baterías
export function marea(n) {
  const b = builder(n), steel = col('#8fa6b8'), shell = col('#8fe9dc'), term = col('#e6fbff'), sol = col('#3f6dff'), solLine = col('#b4ccff'), ground = col('#2a4f5a');
  const G = -1.4, HX = 2.1, HZ = 1.05, roof = (z) => 1.5 + z * 0.32;
  const BX = [-0.85, 0.25, 1.35], BW = 0.74, BD = 0.74, BH = 1.45, TOP = G + BH + 0.14;
  const charge = (x, y, z, k, h, g) => b.add(x, y, z, { r: -2, g, b: k + Math.min(0.98, Math.max(0, h)) }, 1);
  // Cable: baja del panel haciendo una curva y enlaza las tres baterías por los bornes
  const bez = (t, p0, p1, p2, p3) => { const u = 1 - t; return u * u * u * p0 + 3 * u * u * t * p1 + 3 * u * t * t * p2 + t * t * t * p3; };
  const cable = (q) => {
    if (q < 0.5) { const t = q / 0.5; return [bez(t, -1.85, -2.05, -0.95, BX[0]), bez(t, roof(0), -1.0, 1.5, TOP)]; }
    const k = q < 0.75 ? 0 : 1, t = (q - 0.5 - k * 0.25) / 0.25;
    return [BX[k] + (BX[k + 1] - BX[k]) * t, TOP + Math.sin(Math.PI * t) * 0.32];
  };
  // Panel: módulos con su rejilla y el canto del tejado
  b.part(0.25, () => { const x = rs(HX), z = rs(HZ), line = Math.abs((((x + HX) / (2 * HX)) * 6) % 1 - 0.5) > 0.46 || Math.abs((((z + HZ) / (2 * HZ)) * 3) % 1 - 0.5) > 0.46; b.add(x, roof(z), z, line ? solLine : sol, line ? 1 : 0.85); });
  b.part(0.05, () => { const e = R() < 0.67, sd = R() < 0.5 ? -1 : 1, x = e ? rs(HX) : sd * HX, z = e ? sd * HZ : rs(HZ); b.add(x, roof(z) - R() * 0.07, z, steel, 0.75); });
  // Cuatro postes
  b.part(0.07, () => { const x = (R() < 0.5 ? -1 : 1) * (HX - 0.12), z = (R() < 0.5 ? -1 : 1) * (HZ - 0.14); b.add(x + rs(0.035), G + R() * (roof(z) - G), z + rs(0.035), steel, 0.6); });
  // Baterías: carcasa tenue, celdas por tramos en las cuatro caras y borne
  b.part(0.07, () => { const k = Math.floor(R() * 3), [x, y, z] = boxSurface(BX[k], G + BH / 2, 0, BW, BH, BD); b.add(x, y, z, shell, 0.22); });
  b.part(0.36, () => {
    const k = Math.floor(R() * 3), bars = 7, j = Math.floor(R() * bars), h = (j + 0.14 + R() * 0.72) / bars, y = G + 0.06 + h * (BH - 0.12);
    const f = Math.floor(R() * 4), u = rs(0.42), sd = f % 2 ? 0.5 : -0.5;
    charge(BX[k] + (f < 2 ? u : sd) * BW, y, (f < 2 ? sd : u) * BD, k, (j + 0.5) / bars, 0.85);
  });
  b.part(0.02, () => { const k = Math.floor(R() * 3), a = R() * TAU, r = 0.11 * Math.sqrt(R()); b.add(BX[k] + Math.cos(a) * r, G + BH + R() * 0.14, Math.sin(a) * r, term, 0.5); });
  // Cable con pulsos
  b.part(0.13, () => { const q = R(), [x, y] = cable(q), a = R() * TAU, r = 0.035; b.add(x + Math.cos(a) * r, y + Math.sin(a) * r, rs(0.035), { r: -3, g: 1, b: q }, 1); });
  return b.done(() => { const x = rs(HX + 0.2), z = rs(HZ + 0.2); b.add(x, G - 0.03, z, ground, 0.3); });
}

// ── 04 · Collación: los barrios de Sevilla en relieve (altura y color = viviendas turísticas publicadas),
// sobre las capas por las que pasa el dato: fuente, bronce y plata. Geometría y valores: js/sevilla.js.
export function sevilla(n) {
  const b = builder(n), low = col('#3f78ff'), mid = col('#ff8a2b'), top = col('#ffd77a');
  const layers = [[-1.15, col('#4f78ff')], [-0.8, col('#e07a3a')], [-0.45, col('#c9dcf5')]];
  const S = 4.4 / 1000, max = Math.max(...BARRIOS.map((q) => q.v));
  const list = BARRIOS.map((q) => {
    const rings = q.r.map((f) => { const o = []; for (let k = 0; k < f.length; k += 2) o.push([f[k], f[k + 1]]); return o; });
    const segs = rings.flatMap((o) => o.map((p, k) => { const e = o[(k + 1) % o.length]; return [p, e, Math.hypot(e[0] - p[0], e[1] - p[1])]; }));
    const xs = rings.flat().map((p) => p[0]), ys = rings.flat().map((p) => p[1]);
    const area = Math.abs(rings.reduce((s, o) => s + o.reduce((t, p, k) => { const e = o[(k + 1) % o.length]; return t + p[0] * e[1] - e[0] * p[1]; }, 0) / 2, 0));
    const t = Math.sqrt(q.v / max);
    return { rings, segs, len: segs.reduce((s, e) => s + e[2], 0), box: [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)], area, h: 0.04 + 2.1 * t, c: t < 0.5 ? lerpC(low, mid, t * 2) : lerpC(mid, top, t * 2 - 1), t };
  });
  const picker = (w) => { const acc = []; let s = 0; list.forEach((q) => { s += w(q); acc.push(s); }); return () => { const x = R() * s; return list[acc.findIndex((a) => a >= x)]; }; };
  const inside = (q, x, y) => { let on = false; q.rings.forEach((o) => { for (let i = 0, j = o.length - 1; i < o.length; j = i++) { const [xi, yi] = o[i], [xj, yj] = o[j]; if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) on = !on; } }); return on; };
  const fill = (q) => { for (let k = 0; k < 40; k++) { const x = q.box[0] + R() * (q.box[1] - q.box[0]), y = q.box[2] + R() * (q.box[3] - q.box[2]); if (inside(q, x, y)) return [x, y]; } return q.rings[0][0]; };
  const edge = (q) => { let x = R() * q.len, k = 0; while (k < q.segs.length - 1 && x > q.segs[k][2]) x -= q.segs[k++][2]; const [p, e, l] = q.segs[k], t = l ? x / l : 0; return [p[0] + (e[0] - p[0]) * t, p[1] + (e[1] - p[1]) * t]; };
  const put = ([x, y], h, c, k) => b.add((x - 500) * S, h, (y - ALTO / 2) * S, c, k);
  const byArea = picker((q) => q.area), byLen = picker((q) => q.len), byWall = picker((q) => q.len * q.h);
  // Las capas de abajo solo dibujan los barrios con dato: así se leen como el mismo plano repetido.
  const outer = picker((q) => (q.v ? q.len : q.len * 0.25));
  b.part(0.4, () => { const q = byLen(); put(edge(q), q.h, q.c, 1.15 + 0.3 * q.t); });              // contorno de cada tejado
  b.part(0.24, () => { const q = byWall(); put(edge(q), R() * q.h, q.c, 0.6); });                    // paredes
  b.part(0.12, () => { const q = byArea(); put(fill(q), q.h, q.c, 0.5 + 0.4 * q.t); });               // tejados
  b.part(0.24, () => { const [h, c] = layers[Math.floor(R() * 3)]; put(edge(outer()), h, c, 0.8); }); // capas
  return tilt(b.done(() => put(fill(byArea()), 0, low, 0.4)), 0.42);
}

// ── 05 · Twitch relacional: grafo social con comunidades
export function graph(n) {
  const rnd = seeded(42), b = builder(n);
  const cs = [col('#8a62e6'), col('#2bb3d1'), col('#e0548f')], comm = [[-1.6, 0.6, 0], [1.5, 0.9, -0.6], [0.2, -1.2, 0.8]];
  const nodes = [];
  for (let k = 0; k < 60; k++) { const c = k % 3, [x, y, z] = comm[c], r = 1.25 * Math.cbrt(rnd()); const u = rnd() * TAU, v = Math.acos(rnd() * 2 - 1); nodes.push({ x: x + r * Math.sin(v) * Math.cos(u), y: y + r * Math.cos(v), z: z + r * Math.sin(v) * Math.sin(u), c, s: 0.05 + rnd() * rnd() * 0.22 }); }
  const edges = [];
  nodes.forEach((a, i) => nodes.forEach((o, j) => { if (j <= i) return; const d = Math.hypot(a.x - o.x, a.y - o.y, a.z - o.z); if ((a.c === o.c && d < 1.0) || (a.c !== o.c && d < 1.6 && rnd() < 0.12)) edges.push([a, o, a.c === o.c]); }));
  b.part(0.45, () => { const nd = nodes[Math.floor(R() * nodes.length)], u = R() * TAU, v = Math.acos(rs(1)), r = nd.s; b.add(nd.x + r * Math.sin(v) * Math.cos(u), nd.y + r * Math.cos(v), nd.z + r * Math.sin(v) * Math.sin(u), cs[nd.c], 1.1); });
  b.part(0.55, () => { const [a, o, same] = edges[Math.floor(R() * edges.length)], t = R(); b.add(a.x + (o.x - a.x) * t, a.y + (o.y - a.y) * t, a.z + (o.z - a.z) * t, same ? cs[a.c] : col('#ffffff'), same ? 0.45 : 0.3); });
  return b.done(() => b.add(rs(3), rs(2.5), rs(2), cs[0], 0.2));
}

// ── Texto (nombre) muestreado desde un canvas
export function textShape(n, lines, color = '#cfe4f2') {
  const cv = document.createElement('canvas'), font = '800 220px "Unbounded", system-ui, sans-serif';
  let ctx = cv.getContext('2d'); ctx.font = font;
  const W = Math.ceil(Math.max(...lines.map((l) => ctx.measureText(l).width)) + 80), H = 300 * lines.length;
  cv.width = W; cv.height = H;
  ctx = cv.getContext('2d', { willReadFrequently: true });
  ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.font = font;
  lines.forEach((l, k) => ctx.fillText(l, W / 2, 150 + k * 300));
  const data = ctx.getImageData(0, 0, W, H).data, px = [];
  for (let y = 0; y < H; y += 3) for (let x = 0; x < W; x += 3) if (data[(y * W + x) * 4 + 3] > 128) px.push([x, y]);
  let minX = W, maxX = 0; px.forEach(([x]) => { minX = Math.min(minX, x); maxX = Math.max(maxX, x); });
  const sc = 9 / (maxX - minX || 1), c = col(color), c2 = col('#6f8fd6');
  const b = builder(n);
  b.part(0.92, () => { const [x, y] = px[Math.floor(R() * px.length)]; b.add((x - (minX + maxX) / 2) * sc + rs(0.012), -(y - H / 2) * sc + rs(0.012), rs(0.12), lerpC(c, c2, R() * 0.6), 1.25); });
  return b.done(() => { const a = R() * TAU, r = 5 + R() * 4; b.add(Math.cos(a) * r, rs(3), Math.sin(a) * r - 3, c2, 0.25); });
}

// ── Utilidades de composición
export function tilt(shape, a) {
  const p = shape.pos, c = Math.cos(a), sn = Math.sin(a);
  for (let i = 0; i < p.length; i += 3) { const y = p[i + 1], z = p[i + 2]; p[i + 1] = y * c - z * sn; p[i + 2] = y * sn + z * c; }
  return shape;
}

export function normalize(shape, size) {
  const p = shape.pos; let mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9];
  for (let i = 0; i < p.length; i += 3) for (let a = 0; a < 3; a++) { mn[a] = Math.min(mn[a], p[i + a]); mx[a] = Math.max(mx[a], p[i + a]); }
  const ext = Math.max(mx[0] - mn[0], mx[1] - mn[1], mx[2] - mn[2]), s = size / ext;
  const c = [(mn[0] + mx[0]) / 2, (mn[1] + mx[1]) / 2, (mn[2] + mx[2]) / 2];
  for (let i = 0; i < p.length; i += 3) for (let a = 0; a < 3; a++) p[i + a] = (p[i + a] - c[a]) * s;
  return shape;
}

// Rejilla de proyectos: una miniatura por proyecto + polvo tenue. Devuelve pos, col, slot (índice) y pivot (centro de la celda)
export function shelf(n, gens, cols, rows) {
  const cw = 2.5, ch = 2.3, W = cols * cw, H = rows * ch;
  const pos = new Float32Array(n * 3), cl = new Float32Array(n * 3), slot = new Float32Array(n).fill(-1), pivot = new Float32Array(n * 3);
  const frameN = Math.round(n * 0.1), each = Math.floor((n - frameN) / gens.length);
  const fc = col('#4d6185'), fc2 = col('#93b4ff');
  let i = 0;
  // sin marco: el resto de partículas queda como polvo tenue alrededor de los proyectos
  for (; i < frameN; i++) {
    const x = rs(W / 2 + 1.2), y = rs(H / 2 + 0.9), z = -0.8 - R() * 2.2, k = 0.18 + R() * 0.22;
    const c = R() < 0.1 ? fc2 : fc;
    pos[i * 3] = x; pos[i * 3 + 1] = y; pos[i * 3 + 2] = z; cl[i * 3] = c.r * k; cl[i * 3 + 1] = c.g * k; cl[i * 3 + 2] = c.b * k;
  }
  const centers = [];
  gens.forEach((gen, s) => {
    const cnt = s === gens.length - 1 ? n - i : each;
    const m = normalize(tilt(gen(cnt), 0.38), 1.55);
    const row = Math.floor(s / cols), inRow = Math.min(cols, gens.length - row * cols);
    const cx = (s % cols - (inRow - 1) / 2) * cw, cy = H / 2 - (row + 0.5) * ch + 0.05;
    centers.push([cx, cy - ch / 2]);
    for (let j = 0; j < cnt; j++, i++) {
      pos[i * 3] = m.pos[j * 3] + cx; pos[i * 3 + 1] = m.pos[j * 3 + 1] + cy; pos[i * 3 + 2] = m.pos[j * 3 + 2];
      cl[i * 3] = m.col[j * 3]; cl[i * 3 + 1] = m.col[j * 3 + 1]; cl[i * 3 + 2] = m.col[j * 3 + 2];
      slot[i] = s; pivot[i * 3] = cx; pivot[i * 3 + 1] = cy; pivot[i * 3 + 2] = 0;
    }
  });
  return { pos, col: cl, slot, pivot, W, H, centers };
}
