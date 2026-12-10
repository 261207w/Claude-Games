(function (root) {
  const C = root.GyreCore; const { LW, LH, CX, CY, P } = C;
  const G = {
    LW, LH, bg: "#0c0f1c", init: C.init, step: C.step, isOver: C.isOver, score: C.score,
    draw(ctx, s, ui) {
      ctx.save(); ctx.translate(CX, CY);
      const R = Math.max(ui.w, ui.h) / ui.scale; // enough to cover the whole screen
      ctx.strokeStyle = "rgba(255,255,255,.05)"; ctx.lineWidth = 1.5;
      for (let r = 60; r < R; r += 60) { ctx.beginPath(); ctx.arc(0, 0, r, 0, 7); ctx.stroke(); }
      // reach ring
      ctx.strokeStyle = "rgba(125,249,196,.18)"; ctx.setLineDash([4, 6]); ctx.beginPath(); ctx.arc(0, 0, s.r, 0, 7); ctx.stroke(); ctx.setLineDash([]);
      for (const sh of s.shots) { ctx.beginPath(); ctx.arc(Math.cos(sh.a) * sh.r, Math.sin(sh.a) * sh.r, P.SHOT, 0, 7); ctx.fillStyle = "#ff6b5a"; ctx.fill(); }
      const half = (P.ARC / 2) / s.r;
      ctx.strokeStyle = "rgba(125,249,196,.35)"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(Math.cos(s.th) * P.CORE, Math.sin(s.th) * P.CORE); ctx.lineTo(Math.cos(s.th) * s.r, Math.sin(s.th) * s.r); ctx.stroke();
      ctx.strokeStyle = "#7df9c4"; ctx.lineWidth = 10; ctx.lineCap = "round"; ctx.beginPath(); ctx.arc(0, 0, s.r, s.th - half, s.th + half); ctx.stroke();
      ctx.beginPath(); ctx.arc(0, 0, P.CORE, 0, 7); ctx.fillStyle = s.lives > 2 ? "#ffd34d" : s.lives > 1 ? "#ff9f4d" : "#ff5a5a"; ctx.fill();
      ctx.restore();
      ctx.fillStyle = "#fff"; ctx.font = "700 26px system-ui,sans-serif"; ctx.textAlign = "left"; ctx.fillText(String(s.score), 14, 36);
      ctx.textAlign = "right"; ctx.fillText("♥".repeat(Math.max(0, s.lives)), LW - 14, 36);
      ctx.textAlign = "center"; ctx.font = "600 20px system-ui,sans-serif";
      if (s.combo > 2) ctx.fillText("x" + s.combo, CX, LH - 14);
      if (ui.mode === "ready") { ctx.fillText("HOLD to reel in", CX, LH - 70); ctx.fillText("RELEASE to pay out", CX, LH - 44); }
      if (ui.mode === "over") { ctx.fillText("Score " + s.score + " · best " + ui.best, CX, LH - 60); ctx.font = "500 16px system-ui"; ctx.fillText("tap / any key", CX, LH - 36); }
      if (ui.mode === "paused") ctx.fillText("paused", CX, LH - 60);
    },
  };
  root.Shell.boot(G);
})(window);
