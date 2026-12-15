// Generadores de nubes de puntos. Cada uno devuelve { pos, col } con exactamente n puntos.
import { Color } from 'three';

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

// ── 04 · Collación: una calle con casas y edificios. Las ventanas las anima el shader de main.js:
//   (-4, brillo, número de ventana) → cada una se enciende y se apaga a su ritmo, al azar
export function calle(n) {
  const b = builder(n), tile = col('#ff7a3d'), door = col('#b0683a'), curb = col('#8fa0c4'), road = col('#5a6a96'), lamp = col('#ffd98a'), post = col('#7f8db0');
  const D = 0.62; // media profundidad
  // [ancho, alto, columnas, plantas, tejado a dos aguas, color]
  const DEF = [[0.95, 1.25, 2, 2, 1, '#f2f0ff'], [0.9, 2.3, 2, 4, 0, '#ffc24a'], [1.0, 1.55, 2, 2, 1, '#ff8f6b'], [1.15, 3.1, 3, 6, 0, '#8fb4ff'], [0.95, 1.9, 2, 3, 1, '#ffe2a8'], [1.0, 2.6, 2, 5, 0, '#ff9f80'], [0.95, 1.35, 2, 2, 1, '#cfe0ff']];
  const total = DEF.reduce((s, q) => s + q[0], 0) + 0.06 * (DEF.length - 1);
  let x0 = -total / 2;
  const edges = [], wins = [], houses = DEF.map(([w, h, cols, floors, gable, c]) => {
    const q = { x: x0 + w / 2, w, h, gable, c: col(c), rise: gable ? 0.42 : 0 }; x0 += w + 0.06;
    const L = q.x - w / 2, Rr = q.x + w / 2, e = (p, o, k = 1) => edges.push({ p, o, c: q.c, l: Math.hypot(o[0] - p[0], o[1] - p[1], o[2] - p[2]) * k });
    for (const z of [D, -D]) {
      e([L, 0, z], [L, h, z]); e([Rr, 0, z], [Rr, h, z]); e([L, h, z], [Rr, h, z]); e([L, 0, z], [Rr, 0, z]);
      if (gable) { e([L, h, z], [q.x, h + q.rise, z]); e([Rr, h, z], [q.x, h + q.rise, z]); }
    }
    for (const x of [L, Rr]) e([x, h, D], [x, h, -D]);
    if (gable) e([q.x, h + q.rise, D], [q.x, h + q.rise, -D]);
    else for (const z of [D, -D]) e([L, h + 0.1, z], [Rr, h + 0.1, z], 0.7); // pretil de la azotea
    const fh = h / floors, ww = Math.min(0.24, (w / cols) * 0.5), wh = Math.min(0.32, fh * 0.56);
    for (let f = 0; f < floors; f++) for (let k = 0; k < cols; k++) {
      if (f === 0 && k === 0) continue; // ahí va la puerta
      wins.push({ x: L + (w * (k + 0.5)) / cols, y: fh * (f + 0.54), w: ww, h: wh, id: wins.length + 1 });
    }
    q.door = [L + (w * 0.5) / cols, Math.min(0.46, fh * 0.75)];
    return q;
  });
  const len = edges.reduce((s, e) => s + e.l, 0);
  const edge = () => { let x = R() * len, k = 0; while (k < edges.length - 1 && x > edges[k].l) x -= edges[k++].l; return edges[k]; };
  const house = () => houses[Math.floor(R() * houses.length)];
  // Aristas de las casas: son lo que las dibuja
  b.part(0.36, () => { const { p, o, c } = edge(), t = R(), z = p[2] + (o[2] - p[2]) * t; b.add(p[0] + (o[0] - p[0]) * t + rs(0.008), p[1] + (o[1] - p[1]) * t + rs(0.008), z + rs(0.008), c, 0.8 - 0.55 * (D - z) / (2 * D)); });
  // Ventanas: solo en la fachada, porque las de detrás se transparentan y confunden
  b.part(0.32, () => { const w = wins[Math.floor(R() * wins.length)]; b.add(w.x + rs(w.w / 2), w.y + rs(w.h / 2), D + 0.015, { r: -4, g: 1, b: w.id }, 1); });
  // Fachadas muy tenues, para que no se coman las ventanas
  b.part(0.06, () => { const q = house(); b.add(q.x + rs(q.w / 2), R() * q.h, D, q.c, 0.14); });
  // Tejas
  b.part(0.09, () => { const q = houses.filter((a) => a.gable)[Math.floor(R() * 4)], t = R(), s = R() < 0.5 ? -1 : 1, z = (Math.round(rs(5)) / 5) * D; b.add(q.x + s * t * (q.w / 2), q.h + q.rise * (1 - t), z + rs(0.01), tile, 0.55); });
  // Puertas
  b.part(0.03, () => { const q = house(), [x, h] = q.door; b.add(x + rs(0.1), R() * h, D + 0.015, door, 0.7); });
  // Acera, calzada con su línea discontinua y farolas
  const HX = total / 2 + 0.25, K1 = D + 0.38, K2 = D + 1.5;
  b.part(0.06, () => { const z = [K1, K2, -D - 0.2][Math.floor(R() * 3)]; b.add(rs(HX), 0.02, z + rs(0.012), curb, 0.6); });
  b.part(0.02, () => { const k = Math.floor(R() * 9); b.add(-HX + ((k + 0.25 + R() * 0.5) / 9) * 2 * HX, 0, (K1 + K2) / 2 + rs(0.025), lamp, 0.6); });
  b.part(0.04, () => { const k = Math.floor(R() * 4), x = (-0.75 + k * 0.5) * HX, top = R() < 0.45; if (top) { const a = R() * TAU, v = Math.acos(rs(1)), r = 0.075; b.add(x + r * Math.sin(v) * Math.cos(a), 1.02 + r * Math.cos(v), K1 - 0.08 + r * Math.sin(v) * Math.sin(a), lamp, 1.2); } else b.add(x + rs(0.01), R() * 0.96, K1 - 0.08 + rs(0.01), post, 0.6); });
  return b.done(() => b.add(rs(HX), 0, K1 + R() * (K2 - K1), road, 0.22));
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
