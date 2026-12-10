(function (root) {
  const C = root.TetherCore; const { LW, LH, P } = C;
  const G = {
    LW, LH, bg: "#0e1020", init: C.init, step: C.step, isOver: C.isOver, score: C.score,
    draw(ctx, s, ui) {
      const camY = Math.min(s.py - LH * 0.55, 0 - LH * 0.55 + 0) ; // keep player ~55% down; never scroll below start
      const cy = Math.min(-LH * 0.55 + 0, s.py - LH * 0.55);
      ctx.save(); ctx.translate(0, -cy);
      // anchors
      const base = Math.floor((-cy - 90) / P.SPACING);
      for (let i = Math.max(0, base - 6); i <= base + 12; i++) {
        const a = C.anchorAt(s.seed, i);
        const isT = i === s.tgt;
        ctx.beginPath(); ctx.arc(a.x, a.y, isT ? 11 : 8, 0, 7);
        ctx.fillStyle = isT ? "#ffd34d" : "#6b7bb8"; ctx.fill();
        if (isT && s.att < 0) { ctx.strokeStyle = "rgba(255,211,77,.35)"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(s.px, s.py); ctx.lineTo(a.x, a.y); ctx.stroke(); }
      }
      if (s.att >= 0) { const a = C.anchorAt(s.seed, s.att); ctx.strokeStyle = "#fff"; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(s.px, s.py); ctx.stroke(); }
      ctx.beginPath(); ctx.arc(s.px, s.py, 12, 0, 7); ctx.fillStyle = "#7df9c4"; ctx.fill();
      // lava
      ctx.fillStyle = "#ff5a36"; ctx.fillRect(0, s.lava, LW, 4000);
      ctx.restore();
      ctx.fillStyle = "#fff"; ctx.font = "700 28px system-ui,sans-serif"; ctx.textAlign = "left";
      ctx.fillText(C.score(s) + " m", 16, 40);
      ctx.textAlign = "center"; ctx.font = "600 22px system-ui,sans-serif";
      if (ui.mode === "ready") ctx.fillText("HOLD to grab · RELEASE to fling", LW / 2, LH / 2);
      if (ui.mode === "over") { ctx.fillText("Burned at " + C.score(s) + " m · best " + ui.best, LW / 2, LH / 2); ctx.font = "500 18px system-ui"; ctx.fillText("tap / any key", LW / 2, LH / 2 + 32); }
      if (ui.mode === "paused") ctx.fillText("paused", LW / 2, LH / 2);
    },
  };
  root.Shell.boot(G);
})(window);
