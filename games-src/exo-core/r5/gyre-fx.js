// Audio (WebAudio synth, no assets), haptics and particles for Gyre.
(function (root) {
  const A = { off: false, ctx: null, master: null, drone: null, dgain: null, ui: null };
  const PENT = [261.6, 293.7, 329.6, 392.0, 440.0];
  A.init = function (ui) {
    A.ui = ui;
    if (A.ctx) { if (A.ctx.state === "suspended") A.ctx.resume(); return; }
    try {
      const AC = root.AudioContext || root.webkitAudioContext; if (!AC) return;
      A.ctx = new AC(); A.master = A.ctx.createGain(); A.master.gain.value = ui.muted ? 0 : 0.55; A.master.connect(A.ctx.destination);
      A.drone = A.ctx.createOscillator(); A.drone.type = "sine"; A.dgain = A.ctx.createGain(); A.dgain.gain.value = 0;
      const lp = A.ctx.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 600;
      A.drone.connect(lp); lp.connect(A.dgain); A.dgain.connect(A.master); A.drone.start();
    } catch (_) { A.ctx = null; }
  };
  A.mute = function (m) { if (A.master) A.master.gain.setTargetAtTime(m ? 0 : 0.55, A.ctx.currentTime, 0.02); };
  A.droneOn = function (on) { if (A.dgain) A.dgain.gain.setTargetAtTime(on ? 0.05 : 0, A.ctx.currentTime, 0.1); };
  A.stance = function (r) { if (A.drone) A.drone.frequency.setTargetAtTime(62 + (150 - r) * 0.9, A.ctx.currentTime, 0.05); };
  function tone(f, d, type, v, to, delay) {
    if (!A.ctx || A.ui.muted || A.off) return; const t = A.ctx.currentTime + (delay || 0), o = A.ctx.createOscillator(), g = A.ctx.createGain();
    o.type = type || "triangle"; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + d);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v || 0.2, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    o.connect(g); g.connect(A.master); o.start(t); o.stop(t + d + 0.02);
  }
  function noise(d, v, f) {
    if (!A.ctx || A.ui.muted || A.off) return; const n = Math.floor(A.ctx.sampleRate * d), b = A.ctx.createBuffer(1, n, A.ctx.sampleRate), c = b.getChannelData(0);
    for (let i = 0; i < n; i++) c[i] = (Math.random() * 2 - 1) * (1 - i / n);
    const s = A.ctx.createBufferSource(); s.buffer = b; const g = A.ctx.createGain(); g.gain.value = v; const fl = A.ctx.createBiquadFilter(); fl.type = "lowpass"; fl.frequency.value = f || 1200;
    s.connect(fl); fl.connect(g); g.connect(A.master); s.start();
  }
  A.kill = (combo, type) => { const i = Math.max(0, combo - 1), f = PENT[i % 5] * (1 + Math.min(2, Math.floor(i / 5))); tone(f, 0.16, "triangle", 0.2); if (type === "swift") tone(f * 2, 0.08, "square", 0.05); };
  A.star = () => { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.16, "sine", 0.18, 0, i * 0.05)); };
  A.hit = () => { tone(110, 0.4, "sawtooth", 0.3, 40); noise(0.3, 0.35, 700); };
  A.wave = () => { tone(392, 0.18, "sine", 0.16); tone(523, 0.28, "sine", 0.16, 0, 0.12); };
  A.clear = (flawless) => { (flawless ? [523, 659, 784, 1047] : [440, 554]).forEach((f, i) => tone(f, 0.22, "sine", 0.15, 0, i * 0.07)); };
  A.heal = () => tone(440, 0.4, "sine", 0.2, 880);
  A.power = (p) => { const b = { wide: 392, twin: 440, slow: 330, nova: 523, armour: 262, aim: 587, reach: 349, chain: 494, gold: 659, heart: 523 }[p] || 440; [1, 1.25, 1.5, 2].forEach((m, i) => tone(b * m, 0.18, "sine", 0.16, 0, i * 0.045)); if (p === "nova") { noise(0.5, 0.35, 2500); tone(200, 0.5, "sawtooth", 0.12, 900); } if (p === "slow") tone(600, 0.5, "sine", 0.1, 150); };
  A.coin = () => tone(1320, 0.07, "square", 0.04, 1760);
  A.armour = () => { tone(180, 0.25, "square", 0.2, 90); noise(0.15, 0.2, 1500); };
  A.bolt = () => noise(0.1, 0.12, 4500);
  A.nav = () => tone(520, 0.05, "triangle", 0.1);
  A.nope = () => tone(160, 0.2, "square", 0.1, 110);
  A.buy = () => [659, 784, 988, 1319].forEach((f, i) => tone(f, 0.2, "triangle", 0.16, 0, i * 0.06));
  A.warn = () => tone(880, 0.06, "square", 0.05);
  A.tick = () => tone(740, 0.04, "square", 0.06);
  A.armed = () => tone(300, 0.1, "square", 0.08);
  A.boom = () => { noise(0.5, 0.5, 500); tone(80, 0.5, "sawtooth", 0.3, 30); };
  A.split = () => { noise(0.12, 0.2, 3000); tone(600, 0.1, "square", 0.08, 300); };
  A.dead = () => { tone(220, 0.9, "sawtooth", 0.3, 40); noise(0.7, 0.4, 500); };
  A.buzz = (ms) => { if (A.off) return; try { if (navigator.vibrate) navigator.vibrate(ms); } catch (_) {} };
  root.GyreFX = A;
})(window);
