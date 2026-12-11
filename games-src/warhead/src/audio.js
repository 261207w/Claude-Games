// Synth sounds (no audio files): booms, whistles, splashes, pops, waves, rain, thunder, soft music.
let ctx = null, master, sfxG, musG, ambG, noiseBuf, rainSrc, rainG, musicOn = false, musTimer = 0;
export const A = { sfx: true, music: true };

export function unlock() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return; }
  master = ctx.createGain(); master.gain.value = 0.8; master.connect(ctx.destination);
  sfxG = ctx.createGain(); sfxG.connect(master); musG = ctx.createGain(); musG.gain.value = 0.22; musG.connect(master); ambG = ctx.createGain(); ambG.gain.value = 0.5; ambG.connect(master);
  noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  // waves: slow-swelling filtered noise
  const w = ctx.createBufferSource(); w.buffer = noiseBuf; w.loop = true; const wf = ctx.createBiquadFilter(); wf.type = 'lowpass'; wf.frequency.value = 500;
  const wg = ctx.createGain(); wg.gain.value = 0.05; const lfo = ctx.createOscillator(); lfo.frequency.value = 0.12; const lg = ctx.createGain(); lg.gain.value = 0.04; lfo.connect(lg); lg.connect(wg.gain); lfo.start();
  w.connect(wf); wf.connect(wg); wg.connect(ambG); w.start();
  rainSrc = ctx.createBufferSource(); rainSrc.buffer = noiseBuf; rainSrc.loop = true; const rf = ctx.createBiquadFilter(); rf.type = 'highpass'; rf.frequency.value = 2500;
  rainG = ctx.createGain(); rainG.gain.value = 0; rainSrc.connect(rf); rf.connect(rainG); rainG.connect(ambG); rainSrc.start();
  apply();
}
export function apply() { if (!ctx) return; sfxG.gain.value = A.sfx ? 1 : 0; ambG.gain.value = A.sfx ? 0.5 : 0; musG.gain.value = A.music ? 0.2 : 0; }
export function setRain(v) { if (rainG) rainG.gain.setTargetAtTime(v * 0.12, ctx.currentTime, 0.5); }

function noise(t, dur, f0, f1, vol, type = 'lowpass', q = 1) {
  const s = ctx.createBufferSource(); s.buffer = noiseBuf; const f = ctx.createBiquadFilter(); f.type = type; f.Q.value = q;
  f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t + dur);
  const g = ctx.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  s.connect(f); f.connect(g); g.connect(sfxG); s.start(t, Math.random()); s.stop(t + dur + 0.05);
}
function tone(t, dur, f0, f1, vol, type = 'sine', dest = sfxG) {
  const o = ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
  const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g); g.connect(dest); o.start(t); o.stop(t + dur + 0.05);
}
export function boom(size = 1) { if (!ctx) return; const t = ctx.currentTime, s = Math.min(3, size); noise(t, 0.6 + s * 0.5, 1800, 60, 0.5 + s * 0.15); tone(t, 0.5 + s * 0.3, 110, 32, 0.6 + s * 0.1); noise(t + 0.05, 1.5 + s, 400, 40, 0.15 * s); }
export function whistle(dur = 1) { if (!ctx) return; const t = ctx.currentTime; tone(t, dur, 1900, 500, 0.06, 'sine'); }
export function splash() { if (!ctx) return; const t = ctx.currentTime; noise(t, 0.5, 3000, 300, 0.25, 'bandpass', 0.8); }
export function pop(f = 1) { if (!ctx) return; const t = ctx.currentTime; tone(t, 0.12, 500 * f, 900 * f, 0.15, 'triangle'); }
export function thud() { if (!ctx) return; const t = ctx.currentTime; tone(t, 0.15, 160, 60, 0.25); }
export function thunder(delay = 0.3) { if (!ctx) return; const t = ctx.currentTime + delay; noise(t, 2.5, 600, 40, 0.5); noise(t + 0.2, 1.8, 200, 30, 0.4); }
export function chime() { if (!ctx) return; const t = ctx.currentTime; [523, 659, 784, 1047].forEach((f, i) => tone(t + i * 0.09, 0.5, f, f, 0.08, 'triangle')); }
export function click() { if (!ctx) return; tone(ctx.currentTime, 0.05, 900, 700, 0.05, 'square'); }

// gentle island music: pentatonic marimba over a pad
const SCALE = [0, 2, 4, 7, 9, 12, 14, 16];
export function musicTick(dt) {
  if (!ctx || !A.music) return; musTimer -= dt; if (musTimer > 0) return;
  musTimer = 0.42; const t = ctx.currentTime; const step = (musicTick.n = (musicTick.n || 0) + 1);
  const root = [57, 53, 55, 52][Math.floor(step / 16) % 4];
  if (step % 16 === 0) for (const k of [0, 7, 16]) tone(t, 6.5, mtof(root - 12 + k), mtof(root - 12 + k), 0.05, 'sine', musG);
  if (Math.random() < 0.62) { const n = root + SCALE[(Math.random() * SCALE.length) | 0]; tone(t, 0.5, mtof(n), mtof(n), 0.12, 'triangle', musG); }
}
const mtof = m => 440 * Math.pow(2, (m - 69) / 12);
