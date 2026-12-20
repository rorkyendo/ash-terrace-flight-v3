// Procedural WebAudio: engine hum tracking throttle, wind rush tracking
// speed, ring chime, drop thud and bingo warning. No audio files, no network.

export class FlightAudio {
  constructor() {
    this.ctx = null;
    this.engineOsc = null;
    this.engineGain = null;
    this.windGain = null;
  }

  // Browsers require a user gesture; main calls this on first key/click.
  ensureStarted() {
    if (this.ctx) {
      if (this.ctx.state === "suspended") this.ctx.resume();
      return;
    }
    const AudioCtor = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtor) return;
    this.ctx = new AudioCtor();
    const ctx = this.ctx;
    this.engineOsc = ctx.createOscillator();
    this.engineOsc.type = "sawtooth";
    const engineFilter = ctx.createBiquadFilter();
    engineFilter.type = "lowpass";
    engineFilter.frequency.value = 420;
    this.engineGain = ctx.createGain();
    this.engineGain.gain.value = 0;
    this.engineOsc.connect(engineFilter).connect(this.engineGain).connect(ctx.destination);
    this.engineOsc.start();
    // Wind: filtered noise buffer.
    const noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const data = noise.getChannelData(0);
    let seed = 1234567;
    for (let i = 0; i < data.length; i++) {
      seed = (seed * 1103515245 + 12345) & 0x7fffffff;
      data[i] = seed / 0x40000000 - 1;
    }
    const windSource = ctx.createBufferSource();
    windSource.buffer = noise;
    windSource.loop = true;
    const windFilter = ctx.createBiquadFilter();
    windFilter.type = "bandpass";
    windFilter.frequency.value = 900;
    this.windGain = ctx.createGain();
    this.windGain.gain.value = 0;
    windSource.connect(windFilter).connect(this.windGain).connect(ctx.destination);
    windSource.start();
  }

  update(flight, flying) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const rpm = flying && !flight.engineOut ? 52 + flight.throttle * 118 : 0;
    this.engineOsc.frequency.setTargetAtTime(rpm, t, 0.08);
    this.engineGain.gain.setTargetAtTime(flying && !flight.engineOut ? 0.028 + flight.throttle * 0.05 : 0, t, 0.1);
    this.windGain.gain.setTargetAtTime(flying ? Math.min(0.07, flight.speedKt / 2200) : 0, t, 0.15);
  }

  blip(freq, seconds, type = "sine", volume = 0.12, when = 0) {
    if (!this.ctx) return;
    const ctx = this.ctx;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    const start = ctx.currentTime + when;
    gain.gain.setValueAtTime(volume, start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + seconds);
    osc.connect(gain).connect(ctx.destination);
    osc.start(start);
    osc.stop(start + seconds + 0.02);
  }

  ringChime() { this.blip(880, 0.22); this.blip(1318, 0.3, "sine", 0.1, 0.09); }
  dropThud() { this.blip(96, 0.28, "triangle", 0.2); }
  warning() { this.blip(620, 0.16, "square", 0.07); this.blip(620, 0.16, "square", 0.07, 0.22); }
  click() { this.blip(520, 0.07, "triangle", 0.08); }
  fanfare() { [523, 659, 784, 1046].forEach((f, i) => this.blip(f, 0.34, "triangle", 0.11, i * 0.13)); }
}
