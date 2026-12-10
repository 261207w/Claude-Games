// Audio (WebAudio synth, no assets), haptics and particles for Gyre.
(function (root) {
  const A = { vol: 1, mvol: 0.5, track: "off", timbre: null, tmul: 1, off: false, ctx: null, master: null, drone: null, dgain: null, ui: null };
  const MLVL = 0.6; // music level relative to the slider
  const GAIN = 1.5, BOOST = 1.7; // master level and per-voice boost (sound effects were too quiet)
  const PENT = [261.6, 293.7, 329.6, 392.0, 440.0];
  A.init = function (ui) {
    A.ui = ui;
    if (A.ctx) { if (A.ctx.state === "suspended") A.ctx.resume(); return; }
    try {
      const AC = root.AudioContext || root.webkitAudioContext; if (!AC) return;
      A.ctx = new AC(); A.master = A.ctx.createGain(); A.master.gain.value = ui.muted ? 0 : GAIN * A.vol; A.comp = A.ctx.createDynamicsCompressor(); A.comp.threshold.value = -14; A.comp.ratio.value = 6; A.master.connect(A.comp); A.comp.connect(A.ctx.destination);
      A.drone = A.ctx.createOscillator(); A.drone.type = "triangle"; A.dgain = A.ctx.createGain(); A.dgain.gain.value = 0;
      const lp = A.ctx.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 1400;
      A.drone.connect(lp); lp.connect(A.dgain); A.dgain.connect(A.master); A.drone.start();
    } catch (_) { A.ctx = null; }
  };
  A.mute = function (m) { if (A.master) A.master.gain.setTargetAtTime(m ? 0 : GAIN * A.vol, A.ctx.currentTime, 0.02); };
  A.setVol = function (v) { A.vol = v; if (A.master && !(A.ui && A.ui.muted)) A.master.gain.setTargetAtTime(GAIN * v, A.ctx.currentTime, 0.02); };
  A.droneOn = function (on) { if (A.dgain) A.dgain.gain.setTargetAtTime(on ? 0.022 : 0, A.ctx.currentTime, 0.1); };
  A.stance = function (r) { if (A.drone) A.drone.frequency.setTargetAtTime(170 + (150 - r) * 2.4, A.ctx.currentTime, 0.05); };
  function tone(f, d, type, v, to, delay) {
    if (!A.ctx || A.ui.muted || A.off) return; const t = A.ctx.currentTime + (delay || 0), o = A.ctx.createOscillator(), g = A.ctx.createGain();
    o.type = A.timbre && (type === "triangle" || type === "sine") ? A.timbre : (type || "triangle"); o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + d);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime((v || 0.2) * BOOST * (A.timbre && (type === "triangle" || type === "sine") ? A.tmul : 1), t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    o.connect(g); g.connect(A.master); o.start(t); o.stop(t + d + 0.02);
  }
  function noise(d, v, f) {
    if (!A.ctx || A.ui.muted || A.off) return; const n = Math.floor(A.ctx.sampleRate * d), b = A.ctx.createBuffer(1, n, A.ctx.sampleRate), c = b.getChannelData(0);
    for (let i = 0; i < n; i++) c[i] = (Math.random() * 2 - 1) * (1 - i / n);
    const s = A.ctx.createBufferSource(); s.buffer = b; const g = A.ctx.createGain(); g.gain.value = v * BOOST; const fl = A.ctx.createBiquadFilter(); fl.type = "lowpass"; fl.frequency.value = f || 1200;
    s.connect(fl); fl.connect(g); g.connect(A.master); s.start();
  }
  A.kill = (combo, type) => { const i = Math.max(0, combo - 1), f = PENT[i % 5] * (1 + Math.min(2, Math.floor(i / 5))); noise(0.035, 0.12 + Math.min(0.1, i * 0.008), 5200); tone(f, 0.16, "triangle", 0.4 + Math.min(0.12, i * 0.01)); if (type === "swift") tone(f * 2, 0.08, "square", 0.05); };
  A.star = () => { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.16, "sine", 0.18, 0, i * 0.05)); };
  A.hit = () => { tone(110, 0.4, "sawtooth", 0.3, 40); noise(0.3, 0.35, 700); };
  A.wave = () => { tone(392, 0.18, "sine", 0.16); tone(523, 0.28, "sine", 0.16, 0, 0.12); };
  A.clear = (flawless) => { (flawless ? [523, 659, 784, 1047] : [440, 554]).forEach((f, i) => tone(f, 0.22, "sine", 0.15, 0, i * 0.07)); };
  A.heal = () => tone(440, 0.4, "sine", 0.2, 880);
  A.power = (p) => { const b = { wide: 392, twin: 440, slow: 330, nova: 523, armour: 262, aim: 587, reach: 349, chain: 494, gold: 659, heart: 523, sword: 466, freeze: 698, magnet: 370, double: 622, sentinel: 554, laser: 740, buddy: 415 }[p] || 440; [1, 1.25, 1.5, 2].forEach((m, i) => tone(b * m, 0.18, "sine", 0.16, 0, i * 0.045)); if (p === "nova") { noise(0.5, 0.35, 2500); tone(200, 0.5, "sawtooth", 0.12, 900); } if (p === "slow") tone(600, 0.5, "sine", 0.1, 150); };
  A.shock = () => { noise(0.35, 0.4, 900); tone(140, 0.35, "sawtooth", 0.25, 50); };
  // each visual style gets its own voice: the same notes, a different waveform
  const VOICES = { pixel: ["square", 0.55], tube: ["sawtooth", 0.5], fire: ["sawtooth", 0.5], blip: ["square", 0.5], bubble: ["sine", 1], glow: ["sine", 1], ice: ["sine", 1], paper: ["triangle", 1], chalk: ["triangle", 1] };
  A.setTheme = (mode) => { const v = VOICES[mode]; A.timbre = v ? v[0] : null; A.tmul = v ? v[1] : 1; };
  A.coin = () => tone(1320, 0.07, "square", 0.09, 1760);
  A.armour = () => { tone(180, 0.25, "square", 0.2, 90); noise(0.15, 0.2, 1500); };
  A.bolt = () => noise(0.1, 0.12, 4500);
  A.nav = () => tone(520, 0.05, "triangle", 0.1);
  A.nope = () => tone(160, 0.2, "square", 0.1, 110);
  A.buy = () => [659, 784, 988, 1319].forEach((f, i) => tone(f, 0.2, "triangle", 0.16, 0, i * 0.06));
  A.warn = () => tone(880, 0.07, "square", 0.2);
  A.tick = () => tone(740, 0.05, "square", 0.2);
  A.armed = () => tone(300, 0.1, "square", 0.08);
  A.boom = () => { noise(0.5, 0.5, 500); tone(80, 0.5, "sawtooth", 0.3, 30); };
  A.split = () => { noise(0.12, 0.2, 3000); tone(600, 0.1, "square", 0.08, 300); };
  A.dead = () => { tone(260, 1.2, "sawtooth", 0.3, 36); tone(130, 1.4, "square", 0.14, 30, 0.05); noise(0.9, 0.45, 700); tone(70, 0.9, "sine", 0.35, 28); };
  A.start = () => { tone(110, 0.55, "sawtooth", 0.2, 620); noise(0.45, 0.22, 4200); tone(60, 0.35, "sine", 0.4, 40, 0.42); [392, 523, 784].forEach((f, i) => tone(f, 0.22, "triangle", 0.13, 0, 0.3 + i * 0.07)); };
  A.glide = () => { tone(300, 0.3, "sine", 0.07, 700); noise(0.22, 0.06, 2500); };
  A.buzz = (ms) => { if (A.off) return; try { if (navigator.vibrate) navigator.vibrate(ms); } catch (_) {} };
  // ---- music: small looping tracks generated in code (no audio files). A look-ahead scheduler queues notes slightly before they play.
  const N = (m) => 440 * Math.pow(2, (m - 69) / 12); // midi note -> Hz
  const TRACKS = {
    drift: { name: "Drift", bpm: 72, steps: 128, fn(st, t, d, v) { // slow pad chords with a soft pentatonic sparkle
      const ch = [[57, 60, 64], [53, 57, 60], [48, 52, 55], [55, 59, 62], [57, 60, 64], [50, 53, 57], [52, 55, 59], [52, 56, 59]][(st >> 4) & 7]; this.root = ch[0];
      if (st % 16 === 0) for (const n of ch) v.pad(N(n - 12), t, d * 16, 0.05); if (st % 2 === 0) v.pluck(N(ch[(st >> 1) % 3] + 12 * (1 + ((st >> 3) & 1))), t, d * 3, 0.05); } },
    pulse: { name: "Pulse", bpm: 112, steps: 128, fn(st, t, d, v) { // four on the floor, offbeat bass, lead pluck
      const root = [45, 41, 43, 40, 45, 41, 38, 40][(st >> 4) & 7]; this.root = root + 12; if (st % 4 === 0) v.kick(t); if (st % 4 === 2) v.hat(t); v.bass(N(root + (st % 4 === 2 ? 12 : 0)), t, d * 1.6, 0.07);
      if (st % 2 === 0) v.pluck(N(root + 24 + [0, 3, 7, 10, 7, 3, 12, 7][(st >> 1) & 7]), t, d * 2, 0.04); } },
    chip: { name: "Chip", bpm: 144, steps: 128, fn(st, t, d, v) { // 8-bit arpeggio over a triangle bass
      const root = [57, 53, 55, 52, 57, 50, 53, 52][(st >> 4) & 7], arp = [0, 4, 7, 12, 7, 4][st % 6]; this.root = root; v.sq(N(root + 12 + arp), t, d * 0.9, 0.035); if (st % 4 === 0) v.tri(N(root - 12), t, d * 3.5, 0.09); if (st % 8 === 4) v.hat(t); } },
    deep: { name: "Deep", bpm: 50, steps: 96, fn(st, t, d, v) { // ambient: a drone and occasional bells
      this.root = 57; if (st % 48 === 0) { v.pad(N(33), t, d * 48, 0.07); v.pad(N(40), t, d * 48, 0.04); } const x = Math.sin(st * 12.9898) * 43758.5453, r = x - Math.floor(x); if (st % 3 === 0 && r > 0.55) v.pluck(N([69, 72, 74, 76, 79, 81][Math.floor(r * 17) % 6]), t, d * 6, 0.05); } },
  };
  A.TRACKS = TRACKS; A.TRACK_IDS = ["off", "drift", "pulse", "chip", "deep"];
  // extra layers that come in as the multiplier climbs (A.level 0..4): x3 adds a beat, x4 an octave counter-line, x5 a fast shimmer
  A.lvl = 0; A.level = (n) => { A.lvl = n; };
  function layer(trk, st, t, d, v) {
    const L = A.lvl, r = trk.root || 57; if (L < 2) return;
    if (st % 4 === 2) v.hat(t); if (L >= 2 && st % 8 === 0 && trk !== TRACKS.pulse) v.kick(t);
    if (L >= 3 && st % 4 === 0) v.pluck(N(r + 12 + [0, 7, 12, 7, 3, 7, 10, 7][(st >> 2) & 7]), t, d * 3, 0.03);
    if (L >= 4 && st % 2 === 1) v.sq(N(r + 24 + [0, 3, 7, 12][(st >> 1) & 3]), t, d * 0.7, 0.012);
  }
  function voices() {
    const c = A.ctx, out = A.mgain, osc = (type, f, t, dur, vol, att, rel) => { const o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.value = f; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + att); g.gain.setValueAtTime(vol, t + Math.max(att, dur - rel)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); o.connect(g); g.connect(out); o.start(t); o.stop(t + dur + 0.05); };
    return { pad: (f, t, dur, v) => { osc("triangle", f, t, dur, v, 0.6, 1.2); osc("sine", f * 1.005, t, dur, v * 0.8, 0.6, 1.2); }, pluck: (f, t, dur, v) => osc("sine", f, t, Math.min(dur, 1.4), v, 0.01, Math.min(dur, 1.4) - 0.02),
      bass: (f, t, dur, v) => osc("sawtooth", f, t, dur, v, 0.01, dur * 0.7), sq: (f, t, dur, v) => osc("square", f, t, dur, v, 0.005, dur * 0.5), tri: (f, t, dur, v) => osc("triangle", f, t, dur, v, 0.005, dur * 0.6),
      kick: (t) => { const o = c.createOscillator(), g = c.createGain(); o.frequency.setValueAtTime(140, t); o.frequency.exponentialRampToValueAtTime(40, t + 0.14); g.gain.setValueAtTime(0.28, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.18); o.connect(g); g.connect(out); o.start(t); o.stop(t + 0.2); },
      hat: (t) => { const n = Math.floor(c.sampleRate * 0.04), b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n); const s = c.createBufferSource(); s.buffer = b; const f = c.createBiquadFilter(); f.type = "highpass"; f.frequency.value = 7000; const g = c.createGain(); g.gain.value = 0.05; s.connect(f); f.connect(g); g.connect(out); s.start(t); } };
  }
  let mtimer = null, mst = 0, mnext = 0, mcur = null, mvoices = null;
  function mtick() {
    const trk = TRACKS[A.track]; if (!A.ctx || !trk) return; const d = 60 / trk.bpm / 4; // one step = a sixteenth note
    if (mnext < A.ctx.currentTime) mnext = A.ctx.currentTime + 0.05;
    while (mnext < A.ctx.currentTime + 0.35) { trk.fn(mst % trk.steps, mnext, d, mvoices); layer(trk, mst % trk.steps, mnext, d, mvoices); mnext += d; mst++; }
  }
  A.setTrack = function (id) {
    A.track = TRACKS[id] ? id : "off"; if (mtimer) { clearInterval(mtimer); mtimer = null; }
    if (!A.ctx) return; if (!A.mgain) { A.mgain = A.ctx.createGain(); A.mgain.connect(A.master); mvoices = voices(); }
    A.mgain.gain.setTargetAtTime(A.track === "off" ? 0 : A.mvol * MLVL * (A.ducked ? 0.2 : 1), A.ctx.currentTime, 0.05); mst = 0; mnext = 0;
    if (A.track !== "off") mtimer = setInterval(mtick, 90);
  };
  A.setMVol = function (v) { A.mvol = v; if (A.mgain && A.track !== "off") A.mgain.gain.setTargetAtTime(v * MLVL * (A.ducked ? 0.2 : 1), A.ctx.currentTime, 0.05); };
  // music sits under the effects; it drops right down while the death/payout plays
  A.duck = function (on) { A.ducked = !!on; if (A.mgain && A.track !== "off") A.mgain.gain.setTargetAtTime(A.mvol * MLVL * (on ? 0.2 : 1), A.ctx.currentTime, on ? 0.08 : 0.4); };
  // stop the audio clock in background tabs (saves battery, avoids stutter), resume when visible
  if (typeof document !== "undefined") document.addEventListener("visibilitychange", () => { try { if (!A.ctx) return; if (document.hidden) A.ctx.suspend(); else A.ctx.resume(); } catch (_) {} });
  // the music keeps its own level but follows the master mute
  const initOrig = A.init; A.init = function (ui) { initOrig(ui); if (A.ctx && !A.mgain && A.track !== "off") A.setTrack(A.track); };
  root.GyreFX = A;
})(window);
