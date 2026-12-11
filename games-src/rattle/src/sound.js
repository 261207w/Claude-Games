// Rattle sound: everything is synthesised (no files). Each material gets its own "modal" voice:
// a short noise click for the strike plus a few tuned, decaying partials for the body ring.
// Hits are panned left/right by position, muffled under liquid, and softened on soft floors.
const MATS = {
  //          strike noise [freq, Q, len], partials [[freq, decay, gain]...], body thump
  plastic: { n: [3000, 3, 0.022], p: [[2350, 0.035, 0.5], [3720, 0.028, 0.35], [5150, 0.02, 0.2]], g: 0.9 },
  glass:   { n: [6500, 2, 0.01], p: [[3150, 0.22, 0.45], [5480, 0.16, 0.3], [8260, 0.1, 0.18]], g: 0.6 },
  steel:   { n: [7000, 2, 0.008], p: [[2620, 0.4, 0.35], [4130, 0.3, 0.3], [6720, 0.22, 0.22], [9400, 0.15, 0.15]], g: 0.55 },
  rubber:  { n: [500, 1, 0.03], p: [], thump: [170, 90, 0.11], g: 1.1 },
  pong:    { n: [4200, 2, 0.008], p: [[1080, 0.05, 0.6], [2420, 0.03, 0.25]], g: 0.7 },
  wood:    { n: [1500, 2, 0.02], p: [[520, 0.06, 0.5], [1190, 0.045, 0.35], [1910, 0.03, 0.2]], g: 1 },
  coin:    { n: [8000, 2, 0.006], p: [[3480, 0.6, 0.25], [5820, 0.5, 0.2], [7630, 0.35, 0.15], [9890, 0.25, 0.1]], g: 0.45 },
  duck:    { n: [700, 1, 0.03], p: [], thump: [260, 160, 0.07], squeak: true, g: 0.9 },
};
const SURF = { floor: { lp: 1, g: 1 }, wall: { glass: true, g: 0.9 } };

export class Sound {
  constructor() { this.ac = null; this.on = true; this.voices = 0; }
  init(on) {
    this.on = on !== false;
    if (this.ac) { if (this.ac.state === 'suspended') this.ac.resume(); return; }
    if (!this.on) return;
    try {
      const ac = this.ac = new (window.AudioContext || window.webkitAudioContext)();
      this.master = ac.createGain(); this.master.gain.value = 0.85;
      const comp = ac.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 4;
      this.master.connect(comp); comp.connect(ac.destination);
      // small room: generated impulse response, low mix, gives hits a body without sounding wet
      const len = ac.sampleRate * 0.5, ir = ac.createBuffer(2, len, ac.sampleRate);
      for (let c = 0; c < 2; c++) { const ch = ir.getChannelData(c); for (let i = 0; i < len; i++) ch[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 4) * (i < 200 ? i / 200 : 1); }
      this.verb = ac.createConvolver(); this.verb.buffer = ir; const wet = ac.createGain(); wet.gain.value = 0.16; this.verb.connect(wet); wet.connect(this.master);
      const nb = ac.sampleRate * 0.25; this.noise = ac.createBuffer(1, nb, ac.sampleRate);
      const d = this.noise.getChannelData(0); for (let i = 0; i < nb; i++) d[i] = Math.random() * 2 - 1;
    } catch (e) { this.ac = null; }
  }
  setOn(v) { this.on = v; if (v) this.init(true); }
  bus(pan, under, soft) { // returns an input node: [lowpass] -> panner -> master + reverb
    const ac = this.ac; let head = ac.createGain(), tail = head;
    if (under || soft) { const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = under ? 850 : 4200; lp.Q.value = 0.5; tail.connect(lp); tail = lp; }
    if (ac.createStereoPanner) { const p = ac.createStereoPanner(); p.pan.value = Math.max(-1, Math.min(1, pan * 0.8)); tail.connect(p); tail = p; }
    tail.connect(this.master); tail.connect(this.verb);
    return head;
  }
  noiseHit(dst, t, f, q, len, amp) {
    const ac = this.ac, s = ac.createBufferSource(); s.buffer = this.noise; s.playbackRate.value = 0.8 + Math.random() * 0.4;
    const bp = ac.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = f * (0.9 + Math.random() * 0.2); bp.Q.value = q;
    const g = ac.createGain(); g.gain.setValueAtTime(amp, t); g.gain.exponentialRampToValueAtTime(0.0005, t + len);
    s.connect(bp); bp.connect(g); g.connect(dst); s.start(t, Math.random() * 0.1); s.stop(t + len + 0.02);
    this.voices++; s.onended = () => this.voices--;
  }
  tone(dst, t, f, decay, amp, type = 'sine', f2) {
    const ac = this.ac, o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t);
    if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + decay);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(amp, t + 0.002); g.gain.exponentialRampToValueAtTime(0.0001, t + decay);
    o.connect(g); g.connect(dst); o.start(t); o.stop(t + decay + 0.02);
    this.voices++; o.onended = () => this.voices--;
  }
  hit(mat, surf, v, pan, under, softFloor) {
    if (navigator.vibrate && v > 16 && navigator.userActivation && navigator.userActivation.hasBeenActive) { try { navigator.vibrate(6); } catch (e) {} }
    if (!this.ac || !this.on || this.voices > 40) return;
    const M = MATS[mat] || MATS.plastic, t = this.ac.currentTime + 0.002;
    const soft = surf === 'floor' && softFloor;
    const amp = Math.min(1, Math.pow(v / 24, 1.25)) * M.g * (soft ? 0.65 : 1);
    const dst = this.bus(pan, under, soft), j = 0.97 + Math.random() * 0.06;
    this.noiseHit(dst, t, M.n[0], M.n[1], M.n[2] * (soft ? 0.7 : 1), amp * 0.7);
    const ring = soft ? 0.55 : 1;
    for (const [f, dcy, g] of M.p) this.tone(dst, t, f * j, dcy * ring, amp * g * 0.35);
    if (M.thump) this.tone(dst, t, M.thump[0] * j, M.thump[2], amp * 0.8, 'sine', M.thump[1]);
    if (M.squeak && v > 7 && Math.random() < 0.7) { const g = this.ac.createBiquadFilter(); g.type = 'bandpass'; g.frequency.value = 1700; g.Q.value = 3; g.connect(dst); this.tone(g, t, 950 * j, 0.16, amp * 0.5, 'sawtooth', 1500 * j); }
    if (surf === 'wall' && v > 4) this.tone(dst, t, 4200 * j, 0.09, amp * 0.06); // faint glass lid / wall tink
    if (MATS[surf] && surf !== mat) for (const [f, dcy, g] of MATS[surf].p.slice(0, 2)) this.tone(dst, t, f * j, dcy * 0.7, amp * g * 0.18);
  }
  splash(pan, amt) {
    if (!this.ac || !this.on || this.voices > 40) return;
    const t = this.ac.currentTime, dst = this.bus(pan, false, true);
    this.noiseHit(dst, t, 900, 0.7, 0.18, 0.35 * amt);
    for (let i = 0; i < 3; i++) this.tone(dst, t + 0.02 + i * 0.035 + Math.random() * 0.02, 380 + Math.random() * 300, 0.05, 0.12 * amt, 'sine', 900 + Math.random() * 500);
  }
  whoosh() {
    if (!this.ac || !this.on) return;
    const ac = this.ac, t = ac.currentTime, s = ac.createBufferSource(); s.buffer = this.noise;
    const bp = ac.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 1.2; bp.frequency.setValueAtTime(300, t); bp.frequency.exponentialRampToValueAtTime(1800, t + 0.22);
    const g = ac.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.12, t + 0.08); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.25);
    s.connect(bp); bp.connect(g); g.connect(this.master); s.start(t); s.stop(t + 0.26);
  }
  tick(pitch = 1) { // soft UI click
    if (!this.ac || !this.on) return;
    const t = this.ac.currentTime; this.tone(this.master, t, 1400 * pitch, 0.045, 0.06, 'triangle'); this.tone(this.master, t, 2100 * pitch, 0.03, 0.025);
  }
  fanfare() { if (!this.ac || !this.on) return; const t = this.ac.currentTime; [523, 659, 784, 1047, 1319].forEach((f, i) => { this.tone(this.master, t + i * 0.08, f, 0.5, 0.07, 'triangle'); this.tone(this.master, t + i * 0.08, f * 2, 0.3, 0.02); }); }
  womp() { if (!this.ac || !this.on) return; const t = this.ac.currentTime; [[311, 293], [293, 277], [277, 262], [262, 196]].forEach(([a, b], i) => this.tone(this.master, t + i * 0.28, a, i === 3 ? 0.9 : 0.26, 0.07, 'sawtooth', b)); }
  sparkle() { if (!this.ac || !this.on) return; const t = this.ac.currentTime; for (let i = 0; i < 6; i++) this.tone(this.master, t + i * 0.045, 1800 + Math.random() * 2400, 0.18, 0.03); }
  start() { if (!this.ac || !this.on) return; const t = this.ac.currentTime; [523, 659, 784].forEach((f, i) => this.tone(this.master, t + i * 0.07, f, 0.25, 0.05, 'triangle')); }
}
