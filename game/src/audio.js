// Procedural sound: a gentle pentatonic music loop, birds, footsteps, engine and chimes.
// Everything is synthesized with WebAudio — the game ships no audio files.
export class SoundBank {
  constructor() { this.ctx = null; this.enabled = true; this.nextNote = 0; this.step = 0; }
  ensure() {
    if (this.ctx || !this.enabled) return;
    try {
      this.ctx = new (window.AudioContext || window.webkitAudioContext)();
      this.master = this.ctx.createGain(); this.master.gain.value = 0.5;
      this.master.connect(this.ctx.destination);
      this.nextNote = this.ctx.currentTime + 0.2;
    } catch { this.enabled = false; }
  }
  toggle() { this.enabled = !this.enabled; if (this.master) this.master.gain.value = this.enabled ? 0.5 : 0; return this.enabled; }
  tone(freq, dur, type = 'sine', gain = 0.12, when = 0, slide = 0) {
    if (!this.ctx || !this.enabled) return;
    const t0 = this.ctx.currentTime + when;
    const o = this.ctx.createOscillator(), g = this.ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t0);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t0 + dur);
    g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(gain, t0 + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g); g.connect(this.master); o.start(t0); o.stop(t0 + dur + 0.05);
  }
  noise(dur, gain = 0.08, freq = 800) {
    if (!this.ctx || !this.enabled) return;
    const n = Math.floor(this.ctx.sampleRate * dur);
    const buf = this.ctx.createBuffer(1, n, this.ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
    const src = this.ctx.createBufferSource(); src.buffer = buf;
    const f = this.ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = freq;
    const g = this.ctx.createGain(); g.gain.value = gain;
    src.connect(f); f.connect(g); g.connect(this.master); src.start();
  }
  updateMusic(driving) {
    if (!this.ctx || !this.enabled) return;
    const scale = [261.6, 293.7, 329.6, 392, 440, 523.3, 587.3, 659.3];
    const melody = [0, 2, 4, 3, 4, 5, 4, 2, 1, 2, 3, 2, 0, -1, 1, 2];
    while (this.nextNote < this.ctx.currentTime + 0.35) {
      const idx = melody[this.step % melody.length];
      const when = Math.max(0, this.nextNote - this.ctx.currentTime);
      if (idx >= 0) this.tone(scale[idx], 0.9, 'triangle', 0.055, when);
      if (this.step % 8 === 0) this.tone(scale[0] / 2, 2.6, 'sine', 0.07, when);
      if (this.step % 8 === 4) this.tone(scale[3] / 2, 2.6, 'sine', 0.05, when);
      this.nextNote += driving ? 0.34 : 0.46;
      this.step++;
    }
    if (Math.random() < 0.004) { const f = 1800 + Math.random() * 1400; this.tone(f, 0.16, 'sine', 0.025, 0, 500); this.tone(f * 1.2, 0.12, 'sine', 0.02, 0.18, -300); }
  }
  footstep(run) { this.noise(0.07, run ? 0.05 : 0.03, 500); }
  jump() { this.tone(320, 0.22, 'sine', 0.06, 0, 260); }
  land() { this.noise(0.12, 0.09, 350); }
  shard() { this.tone(1318, 0.35, 'sine', 0.09); this.tone(1760, 0.45, 'sine', 0.07, 0.08); }
  discover() { [523, 659, 784].forEach((f, i) => this.tone(f, 0.7, 'triangle', 0.09, i * 0.13)); }
  deliver() { [392, 523, 659, 784, 1046].forEach((f, i) => this.tone(f, 0.9, 'triangle', 0.1, i * 0.11)); }
  bell() { this.tone(659, 2.4, 'sine', 0.14); this.tone(988, 1.8, 'sine', 0.06); this.tone(1318, 1.2, 'sine', 0.035); }
  engine(speedRatio) {
    if (!this.ctx || !this.enabled) return;
    if (!this.engineOsc) {
      this.engineOsc = this.ctx.createOscillator(); this.engineOsc.type = 'sawtooth';
      this.engineGain = this.ctx.createGain(); this.engineGain.gain.value = 0;
      const f = this.ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 420;
      this.engineOsc.connect(f); f.connect(this.engineGain); this.engineGain.connect(this.master);
      this.engineOsc.start();
    }
    this.engineOsc.frequency.value = 55 + Math.abs(speedRatio) * 130;
    this.engineGain.gain.value = 0.028 + Math.abs(speedRatio) * 0.05;
  }
  engineOff() { if (this.engineGain) this.engineGain.gain.value = 0; }
  horn() { this.tone(392, 0.38, 'square', 0.045); this.tone(494, 0.38, 'square', 0.04); }
}
