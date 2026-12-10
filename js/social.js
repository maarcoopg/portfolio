// Logos de GitHub y LinkedIn hechos de partículas (canvas 2D, independiente de WebGL).
// Se dispersan con el ratón, brillan con el color del proyecto al pasar por encima y se recomponen solos.
const ICONS = {
  // Trazados de Simple Icons (CC0)
  github: 'M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12',
  linkedin: 'M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.889 1.637-1.84 3.37-1.84 3.601 0 4.267 2.37 4.267 4.892v4.839zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z',
};

const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const BOX = 64, ICON = 28, OFF = (BOX - ICON) / 2; // px CSS: lienzo, logo y margen para que las partículas se escapen
const mouse = { x: -1e4, y: -1e4 };
addEventListener('pointermove', (e) => { mouse.x = e.clientX; mouse.y = e.clientY; wake(); }, { passive: true });
addEventListener('pointerleave', () => { mouse.x = mouse.y = -1e4; });

function sample(path) {
  const S = 88, step = 4, c = document.createElement('canvas'); c.width = c.height = S;
  const x = c.getContext('2d', { willReadFrequently: true }); x.scale(S / 24, S / 24); x.fill(new Path2D(path));
  const d = x.getImageData(0, 0, S, S).data, pts = [];
  for (let j = step / 2; j < S; j += step) for (let i = step / 2; i < S; i += step) {
    if (d[(j * S + i) * 4 + 3] > 140) pts.push([OFF + (i / S) * ICON + (Math.random() - 0.5) * 0.35, OFF + (j / S) * ICON + (Math.random() - 0.5) * 0.35]);
  }
  return pts;
}

const hexToRgb = (h) => { h = h.trim().replace('#', ''); if (h.length === 3) h = [...h].map((c) => c + c).join(''); const n = parseInt(h, 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
const INK = [233, 238, 251];

const items = [...document.querySelectorAll('.soc canvas[data-icon]')].map((cv) => {
  const dpr = Math.min(devicePixelRatio || 1, 2);
  cv.width = cv.height = BOX * dpr;
  const ctx = cv.getContext('2d'); ctx.scale(dpr, dpr);
  const pts = sample(ICONS[cv.dataset.icon]);
  const P = pts.map(([tx, ty]) => {
    const a = Math.random() * 6.283, r = 10 + Math.random() * 18;
    return { tx, ty, x: BOX / 2 + Math.cos(a) * r, y: BOX / 2 + Math.sin(a) * r, vx: 0, vy: 0, ph: Math.random() * 6.283 };
  });
  const link = cv.closest('a'); const it = { cv, ctx, P, link, hov: 0, hot: false };
  const on = () => { it.hot = true; wake(); }, off = () => { it.hot = false; wake(); };
  link.addEventListener('pointerenter', on); link.addEventListener('pointerleave', off);
  link.addEventListener('focus', on); link.addEventListener('blur', off);
  return it;
});

let running = false, t0 = performance.now(), readyAt = 0;
function wake() { if (!running && items.length) { running = true; requestAnimationFrame(tick); } }

function tick(now) {
  const t = now / 1000, dt = Math.min(0.05, (now - t0) / 1000); t0 = now;
  if (!readyAt && document.body.classList.contains('ready')) readyAt = now;
  const ready = readyAt && now - readyAt > 900; // se forma cuando la cabecera ya es visible
  const accent = hexToRgb(getComputedStyle(document.documentElement).getPropertyValue('--accent') || '#7fd8ff');
  let energy = 0;
  for (const it of items) {
    it.hov += ((it.hot ? 1 : 0) - it.hov) * Math.min(1, dt * 8);
    const r = it.cv.getBoundingClientRect(), mx = mouse.x - r.left, my = mouse.y - r.top;
    const near = mx > -30 && my > -30 && mx < BOX + 30 && my < BOX + 30;
    const { ctx, P } = it, h = it.hov;
    ctx.clearRect(0, 0, BOX, BOX);
    const col = INK.map((v, k) => Math.round(v + (accent[k] - v) * h));
    ctx.fillStyle = `rgba(${col[0]},${col[1]},${col[2]},${0.82 + 0.18 * h})`;
    if (h > 0.02) { ctx.shadowColor = `rgba(${accent[0]},${accent[1]},${accent[2]},${0.9 * h})`; ctx.shadowBlur = 6 * h; } else ctx.shadowBlur = 0;
    for (const p of P) {
      // objetivo: el logo (respira un poco al pasar por encima); antes de entrar, una nube suelta
      let gx = p.tx, gy = p.ty;
      if (!ready) { gx = BOX / 2 + Math.cos(p.ph + t * 0.6) * 14; gy = BOX / 2 + Math.sin(p.ph * 1.7 + t * 0.5) * 14; }
      else if (h > 0) { const s = 1 + 0.1 * h; gx = BOX / 2 + (p.tx - BOX / 2) * s + Math.sin(t * 3 + p.ph) * 0.5 * h; gy = BOX / 2 + (p.ty - BOX / 2) * s + Math.cos(t * 2.6 + p.ph) * 0.5 * h; }
      if (reduce) { p.x = gx; p.y = gy; }
      else {
        p.vx += (gx - p.x) * 0.09; p.vy += (gy - p.y) * 0.09;
        if (near) { const dx = p.x - mx, dy = p.y - my, d2 = dx * dx + dy * dy, R = 11; if (d2 < R * R) { const f = (1 - Math.sqrt(d2) / R) * 1.6; const d = Math.sqrt(d2) || 1; p.vx += (dx / d) * f; p.vy += (dy / d) * f; } }
        p.vx *= 0.8; p.vy *= 0.8; p.x += p.vx; p.y += p.vy;
        energy += Math.abs(p.vx) + Math.abs(p.vy) + Math.abs(gx - p.x) * 0.05;
      }
      ctx.fillRect(p.x - 0.6, p.y - 0.6, 1.2, 1.2);
    }
    if (near || Math.abs((it.hot ? 1 : 0) - it.hov) > 0.01) energy += 1;
  }
  if (!ready) energy += 1;
  if (energy > 0.05 || !ready) requestAnimationFrame(tick); else running = false;
}
wake();
