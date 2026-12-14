/**
 * Procedural Web Audio synthesizer for the G1068 Cuckoo Potentiometer.
 * Generates clockwork escapement ticks, potentiometer detents, harmonic locks,
 * sustained oscilloscope resonance, and mechanical cuckoo bird whistles.
 */
class AudioEngine {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.muted = false;
    this.lastDetentStep = -1;

    // Sustained oscillator for wave-hold / free-tune feedback
    this.humOsc = null;
    this.humGain = null;
    this.humFilter = null;
  }

  init() {
    if (this.ctx) {
      if (this.ctx.state === "suspended") {
        this.ctx.resume().catch(() => {});
      }
      return;
    }

    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;

    this.ctx = new AudioCtx();
    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.value = this.muted ? 0 : 0.45;
    this.masterGain.connect(this.ctx.destination);

    // Setup continuous resonance voice (muted until needed)
    this.humOsc = this.ctx.createOscillator();
    this.humOsc.type = "triangle";
    this.humOsc.frequency.value = 220;

    this.humFilter = this.ctx.createBiquadFilter();
    this.humFilter.type = "lowpass";
    this.humFilter.frequency.value = 900;

    this.humGain = this.ctx.createGain();
    this.humGain.gain.value = 0;

    this.humOsc.connect(this.humFilter);
    this.humFilter.connect(this.humGain);
    this.humGain.connect(this.masterGain);
    this.humOsc.start();
  }

  setMuted(muted) {
    this.muted = Boolean(muted);
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.muted ? 0 : 0.45, this.ctx.currentTime, 0.02);
    }
  }

  toggleMute() {
    this.setMuted(!this.muted);
    return this.muted;
  }

  normToFreq(norm) {
    // Musical pentatonic-friendly continuous range from A3 (220Hz) to A5 (880Hz)
    const clamped = Math.max(0, Math.min(1, norm));
    return 220 * Math.pow(2, clamped * 2);
  }

  playTick(isTock = false) {
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    const filter = this.ctx.createBiquadFilter();

    osc.type = "square";
    osc.frequency.setValueAtTime(isTock ? 980 : 1240, now);
    osc.frequency.exponentialRampToValueAtTime(220, now + 0.022);

    filter.type = "bandpass";
    filter.frequency.value = isTock ? 1400 : 1850;
    filter.Q.value = 4;

    gain.gain.setValueAtTime(0.11, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.026);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);

    osc.start(now);
    osc.stop(now + 0.03);
  }

  playDetent(norm) {
    const step = Math.round(norm * 40);
    if (step === this.lastDetentStep) return;
    this.lastDetentStep = step;

    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = "triangle";
    osc.frequency.setValueAtTime(520 + norm * 320, now);
    osc.frequency.exponentialRampToValueAtTime(180, now + 0.012);

    gain.gain.setValueAtTime(0.045, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.014);

    osc.connect(gain);
    gain.connect(this.masterGain);

    osc.start(now);
    osc.stop(now + 0.016);
  }

  playLock(quality, norm) {
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    const baseFreq = this.normToFreq(norm);

    const osc = this.ctx.createOscillator();
    const harmonic = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = "sine";
    harmonic.type = "triangle";

    if (quality === "exact") {
      osc.frequency.setValueAtTime(baseFreq, now);
      harmonic.frequency.setValueAtTime(baseFreq * 1.5, now);
      gain.gain.setValueAtTime(0.24, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
    } else if (quality === "tuned") {
      osc.frequency.setValueAtTime(baseFreq, now);
      harmonic.frequency.setValueAtTime(baseFreq * 1.25, now);
      gain.gain.setValueAtTime(0.16, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.17);
    } else {
      osc.frequency.setValueAtTime(baseFreq * 0.94, now);
      harmonic.frequency.setValueAtTime(baseFreq * 1.06, now);
      gain.gain.setValueAtTime(0.11, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
    }

    osc.connect(gain);
    harmonic.connect(gain);
    gain.connect(this.masterGain);

    osc.start(now);
    harmonic.start(now);
    osc.stop(now + 0.26);
    harmonic.stop(now + 0.26);
  }

  playMiss() {
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(165, now);
    osc.frequency.exponentialRampToValueAtTime(68, now + 0.18);

    gain.gain.setValueAtTime(0.18, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);

    osc.connect(gain);
    gain.connect(this.masterGain);

    osc.start(now);
    osc.stop(now + 0.21);
  }

  playCuckooCall(pitchScale = 1) {
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime;

    // Classic two-note cuckoo interval: minor/major third descent (e.g. G5 -> E5)
    const notes = [
      { start: 0, dur: 0.13, freq: 784 * pitchScale },
      { start: 0.18, dur: 0.22, freq: 622.25 * pitchScale }
    ];

    for (const n of notes) {
      const osc = this.ctx.createOscillator();
      const breath = this.ctx.createOscillator();
      const filter = this.ctx.createBiquadFilter();
      const gain = this.ctx.createGain();

      osc.type = "sine";
      osc.frequency.setValueAtTime(n.freq * 0.96, now + n.start);
      osc.frequency.exponentialRampToValueAtTime(n.freq, now + n.start + 0.03);

      breath.type = "triangle";
      breath.frequency.setValueAtTime(n.freq * 2, now + n.start);

      const breathGain = this.ctx.createGain();
      breathGain.gain.value = 0.08;

      filter.type = "lowpass";
      filter.frequency.value = 1800;

      gain.gain.setValueAtTime(0.001, now + n.start);
      gain.gain.linearRampToValueAtTime(0.28, now + n.start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + n.start + n.dur);

      osc.connect(filter);
      breath.connect(breathGain);
      breathGain.connect(filter);
      filter.connect(gain);
      gain.connect(this.masterGain);

      osc.start(now + n.start);
      breath.start(now + n.start);
      osc.stop(now + n.start + n.dur + 0.02);
      breath.stop(now + n.start + n.dur + 0.02);
    }
  }

  playChimeSuccess() {
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    const chord = [523.25, 659.25, 783.99, 1046.5];

    chord.forEach((freq, idx) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, now + idx * 0.025);

      gain.gain.setValueAtTime(0.001, now + idx * 0.025);
      gain.gain.linearRampToValueAtTime(0.14, now + idx * 0.025 + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.025 + 0.55);

      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(now + idx * 0.025);
      osc.stop(now + idx * 0.025 + 0.58);
    });
  }

  playOverload() {
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(320, now);
    osc.frequency.exponentialRampToValueAtTime(42, now + 0.75);

    gain.gain.setValueAtTime(0.28, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.8);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.82);
  }

  updateResonance(active, norm, error = 0) {
    if (!this.ctx || !this.humGain || !this.humOsc) return;
    const now = this.ctx.currentTime;

    if (!active || this.muted) {
      this.humGain.gain.setTargetAtTime(0, now, 0.04);
      return;
    }

    const freq = this.normToFreq(norm);
    this.humOsc.frequency.setTargetAtTime(freq, now, 0.025);
    const clarity = Math.max(0.15, 1 - error * 3);
    this.humFilter.frequency.setTargetAtTime(450 + clarity * 1400, now, 0.03);
    this.humGain.gain.setTargetAtTime(0.075 * clarity, now, 0.04);
  }
}
