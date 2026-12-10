// Dot styles (cosmetics). Each shape is drawn white into a 64px cell of a texture atlas
// that the point shaders sample, and the same drawing is used for menu previews.
const TAU = Math.PI * 2;

function star(c, n, ro, ri, rot = -Math.PI / 2) {
  c.beginPath();
  for (let i = 0; i < n * 2; i++) { const r = i % 2 ? ri : ro, a = rot + (i / (n * 2)) * TAU; c.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
  c.closePath(); c.fill();
}
function poly(c, n, r, rot = -Math.PI / 2) {
  c.beginPath(); for (let i = 0; i < n; i++) { const a = rot + (i / n) * TAU; c.lineTo(Math.cos(a) * r, Math.sin(a) * r); } c.closePath(); c.fill();
}
function circle(c, x, y, r) { c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); }
function cut(c, fn) { c.save(); c.globalCompositeOperation = 'destination-out'; fn(); c.restore(); }

// cond(s) gets stats: { best, light, bells, falls, escapes, splashes, silent, allMotes, runs }
export const SKINS = [
  { id: 'dot', name: 'Dot', req: 'Always yours', cond: () => true,
    draw(c) { const g = c.createRadialGradient(0, 0, 0, 0, 0, 28); g.addColorStop(0, '#fff'); g.addColorStop(0.55, 'rgba(255,255,255,.9)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; circle(c, 0, 0, 28); } },
  { id: 'ring', name: 'Ring', req: 'Reach depth 2', cond: (s) => s.best >= 2,
    draw(c) { c.lineWidth = 9; c.beginPath(); c.arc(0, 0, 20, 0, TAU); c.stroke(); } },
  { id: 'square', name: 'Pixel', req: 'Collect 25 light', cond: (s) => s.light >= 25,
    draw(c) { c.fillRect(-19, -19, 38, 38); } },
  { id: 'diamond', name: 'Diamond', req: 'Reach depth 3', cond: (s) => s.best >= 3,
    draw(c) { poly(c, 4, 26); } },
  { id: 'plus', name: 'Plus', req: 'Collect 60 light', cond: (s) => s.light >= 60,
    draw(c) { c.fillRect(-7, -24, 14, 48); c.fillRect(-24, -7, 48, 14); } },
  { id: 'cross', name: 'Oops', req: 'Fall into a chasm', cond: (s) => s.falls >= 1,
    draw(c) { c.rotate(Math.PI / 4); c.fillRect(-6, -25, 12, 50); c.fillRect(-25, -6, 50, 12); } },
  { id: 'tri', name: 'Shard', req: 'Escape a Listener that heard you', cond: (s) => s.escapes >= 1,
    draw(c) { poly(c, 3, 27); } },
  { id: 'star', name: 'Star', req: 'Reach depth 5', cond: (s) => s.best >= 5,
    draw(c) { star(c, 5, 28, 12); } },
  { id: 'spark', name: 'Spark', req: 'Ring 5 bells', cond: (s) => s.bells >= 5,
    draw(c) { star(c, 4, 29, 7); } },
  { id: 'heart', name: 'Heart', req: 'Collect 150 light', cond: (s) => s.light >= 150,
    draw(c) { c.beginPath(); c.moveTo(0, 24); c.bezierCurveTo(-34, 2, -18, -28, 0, -10); c.bezierCurveTo(18, -28, 34, 2, 0, 24); c.fill(); } },
  { id: 'smiley', name: 'Smiley', req: 'Clear a depth without being heard', cond: (s) => s.silent >= 1,
    draw(c) { circle(c, 0, 0, 27); cut(c, () => { circle(c, -9, -7, 5); circle(c, 9, -7, 5); c.lineWidth = 6; c.beginPath(); c.arc(0, 2, 14, 0.2 * Math.PI, 0.8 * Math.PI); c.stroke(); }); } },
  { id: 'moon', name: 'Moon', req: 'Collect 300 light', cond: (s) => s.light >= 300,
    draw(c) { circle(c, 0, 0, 25); cut(c, () => circle(c, 11, -8, 21)); } },
  { id: 'flower', name: 'Flower', req: 'Collect every light shard in one depth', cond: (s) => s.allMotes >= 1,
    draw(c) { for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU; circle(c, Math.cos(a) * 14, Math.sin(a) * 14, 11); } cut(c, () => circle(c, 0, 0, 5)); } },
  { id: 'hex', name: 'Hex', req: 'Reach depth 7', cond: (s) => s.best >= 7,
    draw(c) { poly(c, 6, 26, 0); cut(c, () => poly(c, 6, 13, 0)); } },
  { id: 'snow', name: 'Frost', req: 'Collect 500 light', cond: (s) => s.light >= 500,
    draw(c) { c.lineWidth = 6; c.lineCap = 'round'; for (let i = 0; i < 3; i++) { c.save(); c.rotate((i / 3) * Math.PI); c.beginPath(); c.moveTo(0, -26); c.lineTo(0, 26); c.moveTo(-8, -18); c.lineTo(0, -10); c.lineTo(8, -18); c.moveTo(-8, 18); c.lineTo(0, 10); c.lineTo(8, 18); c.stroke(); c.restore(); } } },
  { id: 'drop', name: 'Drop', req: 'Splash through water 40 times', cond: (s) => s.splashes >= 40,
    draw(c) { c.beginPath(); c.moveTo(0, -28); c.bezierCurveTo(14, -8, 22, 4, 20, 12); c.arc(0, 10, 20, 0.1, Math.PI - 0.1); c.bezierCurveTo(-22, 4, -14, -8, 0, -28); c.fill(); } },
  { id: 'sun', name: 'Sun', req: 'Ring 25 bells', cond: (s) => s.bells >= 25,
    draw(c) { circle(c, 0, 0, 12); c.lineWidth = 5; c.lineCap = 'round'; for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; c.beginPath(); c.moveTo(Math.cos(a) * 18, Math.sin(a) * 18); c.lineTo(Math.cos(a) * 27, Math.sin(a) * 27); c.stroke(); } } },
  { id: 'eye', name: 'Eye', req: 'Escape Listeners 10 times', cond: (s) => s.escapes >= 10,
    draw(c) { c.beginPath(); c.moveTo(-29, 0); c.quadraticCurveTo(0, -26, 29, 0); c.quadraticCurveTo(0, 26, -29, 0); c.fill(); cut(c, () => circle(c, 0, 0, 10)); circle(c, 0, 0, 5); } },
  { id: 'cat', name: 'Cat', req: 'Collect 1000 light', cond: (s) => s.light >= 1000,
    draw(c) { circle(c, 0, 4, 21); c.beginPath(); c.moveTo(-20, -4); c.lineTo(-17, -27); c.lineTo(-4, -16); c.fill(); c.beginPath(); c.moveTo(20, -4); c.lineTo(17, -27); c.lineTo(4, -16); c.fill(); cut(c, () => { circle(c, -8, 1, 4); circle(c, 8, 1, 4); poly(c, 3, 4, Math.PI / 2); }); } },
  { id: 'note', name: 'Note', req: 'Reach depth 10', cond: (s) => s.best >= 10,
    draw(c) { c.save(); c.translate(-6, 16); c.rotate(-0.4); c.beginPath(); c.ellipse(0, 0, 12, 8, 0, 0, TAU); c.fill(); c.restore(); c.fillRect(4, -26, 6, 42); c.beginPath(); c.moveTo(10, -26); c.quadraticCurveTo(26, -18, 20, -4); c.quadraticCurveTo(20, -14, 10, -16); c.fill(); } },
  { id: 'ghost', name: 'Ghost', req: 'Reach depth 15', cond: (s) => s.best >= 15,
    draw(c) { c.beginPath(); c.moveTo(-20, 26); c.lineTo(-20, -4); c.arc(0, -4, 20, Math.PI, 0); c.lineTo(20, 26); for (let i = 0; i < 4; i++) { const x = 20 - (i + 0.5) * 10; c.quadraticCurveTo(x, 16, x - 5, 26); } c.fill(); cut(c, () => { circle(c, -7, -6, 4.5); circle(c, 7, -6, 4.5); }); } },
];

export const COLS = 8, ROWS = 4, CELL = 64;

export function buildAtlas() {
  const cv = document.createElement('canvas'); cv.width = COLS * CELL; cv.height = ROWS * CELL;
  const c = cv.getContext('2d');
  SKINS.forEach((s, i) => {
    c.save(); c.translate((i % COLS) * CELL + CELL / 2, Math.floor(i / COLS) * CELL + CELL / 2);
    c.fillStyle = '#fff'; c.strokeStyle = '#fff'; s.draw(c); c.restore();
  });
  return cv;
}

export function drawPreview(cv, i, col = '#7fe6ff') {
  const c = cv.getContext('2d'), w = cv.width;
  c.clearRect(0, 0, w, w); c.save(); c.translate(w / 2, w / 2); c.scale(w / 80, w / 80);
  c.fillStyle = col; c.strokeStyle = col; c.shadowColor = col; c.shadowBlur = 8; SKINS[i].draw(c); c.restore();
}
