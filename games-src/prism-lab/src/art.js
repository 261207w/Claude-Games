// Shared artwork: title screen, cover and banner.
window.PLArt = function (ctx, w, h, full) {
  ctx.save();
  ctx.clearRect(0, 0, w, h);
  if (full) {
    const g = ctx.createRadialGradient(w * 0.5, h * 0.45, 0, w * 0.5, h * 0.5, Math.max(w, h) * 0.75);
    g.addColorStop(0, "#151a36"); g.addColorStop(1, "#05060c");
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = "rgba(120,140,220,.07)"; ctx.lineWidth = Math.max(1, w / 900);
    const step = Math.min(w, h) / 12; ctx.beginPath();
    for (let x = step; x < w; x += step) { ctx.moveTo(x, 0); ctx.lineTo(x, h); }
    for (let y = step; y < h; y += step) { ctx.moveTo(0, y); ctx.lineTo(w, y); }
    ctx.stroke();
  }
  const S = Math.min(w / 2.2, h / 1.0) * (full ? 0.62 : 0.8);
  const cx = w * (full ? 0.36 : 0.4), cy = h * (full && w > h ? 0.6 : 0.55);
  const r = S / Math.sqrt(3) * 1.15;
  const A = [cx, cy - r], B = [cx + r * Math.cos(Math.PI / 6), cy + r / 2], C = [cx - r * Math.cos(Math.PI / 6), cy + r / 2];
  const lerp = (p, q, t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
  const inP = lerp(C, A, 0.5), outP = lerp(A, B, 0.55);
  ctx.globalCompositeOperation = "lighter"; ctx.lineCap = "round";
  const lw = Math.max(2, S / 40);
  // white beam in
  for (const [a, wd] of [[0.15, lw * 4], [1, lw]]) {
    ctx.strokeStyle = `rgba(255,255,255,${a})`; ctx.lineWidth = wd;
    ctx.beginPath(); ctx.moveTo(0, inP[1] - (inP[0]) * 0.32); ctx.lineTo(inP[0], inP[1]); ctx.stroke();
  }
  // spectrum fan out
  const cols = ["#ff2d2d", "#ff8a1f", "#ffe23c", "#36ff6a", "#2fe4ff", "#3c6bff", "#9b4dff"];
  cols.forEach((c, i) => {
    const ang = 0.12 + i * 0.075;
    const ex = outP[0] + Math.min(w - outP[0] - S * 0.25, S * 1.25) * 1.02, ey = outP[1] + (ex - outP[0]) * Math.tan(ang);
    const grad = ctx.createLinearGradient(outP[0], outP[1], ex, ey);
    grad.addColorStop(0, c); grad.addColorStop(1, c + "00");
    ctx.strokeStyle = grad; ctx.lineWidth = lw * 1.6;
    ctx.beginPath(); ctx.moveTo(outP[0], outP[1]); ctx.lineTo(ex, ey); ctx.stroke();
    ctx.globalAlpha = 0.18; ctx.lineWidth = lw * 6; ctx.stroke(); ctx.globalAlpha = 1;
  });
  // target dots catching red, green and blue
  [[0, "#ff2d2d"], [3, "#36ff6a"], [5, "#3c6bff"]].forEach(([i, c]) => {
    const ang = 0.12 + i * 0.075, d = Math.min(w - outP[0] - S * 0.25, S * 1.25) / Math.cos(ang);
    const tx = outP[0] + Math.cos(ang) * d, ty = outP[1] + Math.sin(ang) * d, tr = S * 0.075;
    ctx.globalCompositeOperation = "source-over";
    ctx.beginPath(); ctx.arc(tx, ty, tr * 1.9, 0, 7); ctx.fillStyle = c + "30"; ctx.fill();
    ctx.beginPath(); ctx.arc(tx, ty, tr, 0, 7); ctx.fillStyle = c; ctx.fill();
    ctx.beginPath(); ctx.arc(tx, ty, tr * 1.35, 0, 7); ctx.strokeStyle = c; ctx.lineWidth = Math.max(2, S / 60); ctx.stroke();
    ctx.globalCompositeOperation = "lighter";
  });
  // inside glass
  ctx.strokeStyle = "rgba(255,255,255,.5)"; ctx.lineWidth = lw * 1.2;
  ctx.beginPath(); ctx.moveTo(inP[0], inP[1]); ctx.lineTo(outP[0], outP[1]); ctx.stroke();
  ctx.globalCompositeOperation = "source-over";
  // prism
  ctx.beginPath(); ctx.moveTo(...A); ctx.lineTo(...B); ctx.lineTo(...C); ctx.closePath();
  const pg = ctx.createLinearGradient(C[0], A[1], B[0], B[1]);
  pg.addColorStop(0, "rgba(180,215,255,.22)"); pg.addColorStop(1, "rgba(180,215,255,.06)");
  ctx.fillStyle = pg; ctx.fill();
  ctx.strokeStyle = "rgba(225,240,255,.95)"; ctx.lineWidth = Math.max(2, S / 70); ctx.lineJoin = "round"; ctx.stroke();
  ctx.restore();
};
