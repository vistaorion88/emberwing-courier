// Emberwing Courier — every sound is synthesized with WebAudio:
// a soft prop-engine hum that follows airspeed, ring chimes, star
// sparkles and a dull thud for clips. No audio files, fully offline.

export class SoundBank {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.engineOsc = null;
    this.engineGain = null;
    this.muted = false;
  }

  ensure() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return true;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = this.muted ? 0 : 0.5;
    this.master.connect(this.ctx.destination);
    // Prop engine: two detuned saws through a low-pass, gain kept low.
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 420;
    this.engineGain = this.ctx.createGain();
    this.engineGain.gain.value = 0;
    this.engineOsc = this.ctx.createOscillator();
    this.engineOsc.type = 'sawtooth';
    this.engineOsc.frequency.value = 72;
    const sub = this.ctx.createOscillator();
    sub.type = 'triangle';
    sub.frequency.value = 36;
    this.engineOsc.connect(filter);
    sub.connect(filter);
    filter.connect(this.engineGain);
    this.engineGain.connect(this.master);
    this.engineOsc.start();
    sub.start();
    this.subOsc = sub;
    return true;
  }

  setEngine(speed, flying) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const freq = 52 + speed * 0.42;
    this.engineOsc.frequency.setTargetAtTime(freq, t, 0.12);
    this.subOsc.frequency.setTargetAtTime(freq / 2, t, 0.12);
    this.engineGain.gain.setTargetAtTime(flying && !this.muted ? 0.055 : 0, t, 0.2);
  }

  tone(freq, dur = 0.16, type = 'sine', gain = 0.16, when = 0, slideTo = null) {
    if (!this.ensure()) return;
    const t0 = this.ctx.currentTime + when;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    g.gain.setValueAtTime(0, t0);
    g.gain.linearRampToValueAtTime(gain, t0 + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g);
    g.connect(this.master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  noise(dur = 0.22, gain = 0.2, freq = 300) {
    if (!this.ensure()) return;
    const t0 = this.ctx.currentTime;
    const len = Math.floor(this.ctx.sampleRate * dur);
    const buffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = freq;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(gain, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(filter);
    filter.connect(g);
    g.connect(this.master);
    src.start(t0);
  }

  play(event, combo = 1) {
    if (this.muted) return;
    switch (event) {
      case 'ring': {
        const base = 523 * Math.pow(1.059, Math.min(8, combo - 1) * 2);
        this.tone(base, 0.22, 'sine', 0.18);
        this.tone(base * 1.5, 0.3, 'sine', 0.14, 0.07);
        this.tone(base * 2, 0.36, 'triangle', 0.1, 0.14);
        break;
      }
      case 'star':
        this.tone(1318, 0.16, 'sine', 0.13);
        this.tone(1760, 0.24, 'sine', 0.11, 0.08);
        break;
      case 'miss':
        this.tone(220, 0.24, 'triangle', 0.1, 0, 164);
        break;
      case 'near':
        this.noise(0.16, 0.1, 1400);
        this.tone(880, 0.12, 'sine', 0.07);
        break;
      case 'hit':
        this.noise(0.34, 0.28, 260);
        this.tone(96, 0.34, 'sine', 0.24, 0, 54);
        break;
      case 'level':
        [392, 523, 659].forEach((f, i) => this.tone(f, 0.22, 'triangle', 0.13, i * 0.1));
        break;
      case 'win':
        [523, 659, 784, 1046, 784, 1046].forEach((f, i) => this.tone(f, 0.34, 'triangle', 0.15, i * 0.14));
        break;
      case 'lose':
        [392, 330, 262, 196].forEach((f, i) => this.tone(f, 0.4, 'triangle', 0.14, i * 0.18));
        this.noise(0.5, 0.12, 200);
        break;
      default:
        break;
    }
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.master) this.master.gain.value = this.muted ? 0 : 0.5;
    return this.muted;
  }
}
