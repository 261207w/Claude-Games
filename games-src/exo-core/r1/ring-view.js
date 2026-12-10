(function (root) {
  const C = root.RingCore; const { LW, LH, CX, CY, P } = C;
  const G = {
    LW, LH, bg: "#10131f", init: C.init, step: C.step, isOver: C.isOver, score: C.score,
    draw(ctx, s, ui) {
      ctx.strokeStyle = "rgba(255,255,255,.08)"; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(CX, CY, P.SR, 0, 7); ctx.stroke();
      for (const sh of s.shots) { ctx.beginPath(); ctx.arc(CX + Math.cos(sh.a) * sh.r, CY + Math.sin(sh.a) * sh.r, 7, 0, 7); ctx.fillStyle = "#ff6b5a"; ctx.fill(); }
      ctx.strokeStyle = "#7df9c4"; ctx.lineWidth = 10; ctx.lineCap = "round"; ctx.beginPath(); ctx.arc(CX, CY, P.SR, s.th - P.HALF, s.th + P.HALF); ctx.stroke();
      ctx.beginPath(); ctx.arc(CX, CY, P.CORE, 0, 7); ctx.fillStyle = s.lives > 2 ? "#ffd34d" : s.lives > 1 ? "#ff9f4d" : "#ff5a5a"; ctx.fill();
      ctx.fillStyle = "#fff"; ctx.font = "700 28px system-ui,sans-serif"; ctx.textAlign = "left"; ctx.fillText(String(s.score), 16, 40);
      ctx.textAlign = "right"; ctx.fillText("♥".repeat(Math.max(0, s.lives)), LW - 16, 40);
      ctx.textAlign = "center"; ctx.font = "600 22px system-ui,sans-serif";
      if (s.combo > 2) ctx.fillText("x" + s.combo, CX, CY + 120);
      if (ui.mode === "ready") ctx.fillText("TAP to reverse the shield", CX, LH - 60);
      if (ui.mode === "over") { ctx.fillText("Score " + s.score + " · best " + ui.best, CX, LH - 70); ctx.font = "500 18px system-ui"; ctx.fillText("tap / any key", CX, LH - 40); }
      if (ui.mode === "paused") ctx.fillText("paused", CX, LH - 60);
    },
  };
  root.Shell.boot(G);
})(window);
