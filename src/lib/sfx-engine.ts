/**
 * Pure Web Audio API Multi-Layered Foley SFX Engine (Strictly Direct Actions Only).
 * Maintains a 100% silent 0 dB ambient library floor by default with 1-click HUD mute.
 */

class SfxEngine {
  private ctx: AudioContext | null = null;
  private muted = false;
  private lastStepTime = 0;
  private engineOsc: OscillatorNode | null = null;
  private engineGain: GainNode | null = null;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (this.muted) return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => undefined);
    }
    return this.ctx;
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public setMuted(next: boolean): void {
    this.muted = next;
    if (next) this.stopVehiclePurr();
  }

  private createNoiseBurst(ctx: AudioContext, durationSec: number): AudioBufferSourceNode {
    const len = Math.max(1, Math.floor(ctx.sampleRate * durationSec));
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) {
      const env = Math.sin((i / len) * Math.PI);
      data[i] = (Math.random() * 2 - 1) * env;
    }
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    return src;
  }

  /** Soft leather-sole oak/travertine footstep Foley */
  public playFootstep(): void {
    const nowMs = performance.now();
    if (nowMs - this.lastStepTime < 340) return;
    this.lastStepTime = nowMs;

    const ctx = this.ensureContext();
    if (!ctx) return;
    const t = ctx.currentTime;

    const osc = ctx.createOscillator();
    const oscGain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(112, t);
    osc.frequency.exponentialRampToValueAtTime(44, t + 0.068);
    oscGain.gain.setValueAtTime(0.032, t);
    oscGain.gain.exponentialRampToValueAtTime(0.0008, t + 0.076);
    osc.connect(oscGain);
    oscGain.connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.082);

    const scuff = this.createNoiseBurst(ctx, 0.045);
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(680, t);
    filter.Q.setValueAtTime(1.4, t);
    const scuffGain = ctx.createGain();
    scuffGain.gain.setValueAtTime(0.014, t);
    scuffGain.gain.exponentialRampToValueAtTime(0.0008, t + 0.045);
    scuff.connect(filter);
    filter.connect(scuffGain);
    scuffGain.connect(ctx.destination);
    scuff.start(t);
  }

  /** Damped walnut chair cushion settle when sitting */
  public playSitSound(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const t = ctx.currentTime;

    const body = ctx.createOscillator();
    const gain = ctx.createGain();
    body.type = 'sine';
    body.frequency.setValueAtTime(165, t);
    body.frequency.exponentialRampToValueAtTime(68, t + 0.14);
    gain.gain.setValueAtTime(0.052, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
    body.connect(gain);
    gain.connect(ctx.destination);
    body.start(t);
    body.stop(t + 0.17);
  }

  /** Soft chair spring lift when standing up */
  public playStandSound(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const t = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(102, t);
    osc.frequency.exponentialRampToValueAtTime(205, t + 0.1);
    gain.gain.setValueAtTime(0.036, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.13);
  }

  /** Two-note warm brass & crystal chord on table join */
  public playTableJoinChime(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const t = ctx.currentTime;

    [523.25, 659.25, 783.99].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      const start = t + idx * 0.065;
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.038 / (idx * 0.35 + 1), start);
      gain.gain.exponentialRampToValueAtTime(0.0008, start + 0.38);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.4);
    });
  }

  /** Crisp precision tactile UI click */
  public playUiClick(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const t = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(640, t);
    osc.frequency.exponentialRampToValueAtTime(260, t + 0.032);
    gain.gain.setValueAtTime(0.032, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.038);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.042);
  }

  /** Warm harmonic Pomodoro bell */
  public playPomodoroBell(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const t = ctx.currentTime;

    [523.25, 783.99].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);
      const amp = 0.055 / (idx + 1);
      gain.gain.setValueAtTime(amp, t);
      gain.gain.exponentialRampToValueAtTime(0.0008, t + 0.72);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.75);
    });
  }

  /** Multi-layered heavy oak library door latch + damped air swoosh */
  public playDoorLatch(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const t = ctx.currentTime;

    const latchOsc = ctx.createOscillator();
    const latchGain = ctx.createGain();
    latchOsc.type = 'triangle';
    latchOsc.frequency.setValueAtTime(195, t);
    latchOsc.frequency.exponentialRampToValueAtTime(58, t + 0.07);
    latchGain.gain.setValueAtTime(0.044, t);
    latchGain.gain.exponentialRampToValueAtTime(0.001, t + 0.085);
    latchOsc.connect(latchGain);
    latchGain.connect(ctx.destination);
    latchOsc.start(t);
    latchOsc.stop(t + 0.09);

    const whoosh = this.createNoiseBurst(ctx, 0.2);
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(420, t);
    const wGain = ctx.createGain();
    wGain.gain.setValueAtTime(0.024, t);
    wGain.gain.exponentialRampToValueAtTime(0.001, t + 0.2);
    whoosh.connect(lp);
    lp.connect(wGain);
    wGain.connect(ctx.destination);
    whoosh.start(t);
  }

  /** Multi-layered crisp parchment page turn (filtered noise curl + soft paper settle) */
  public playPageTurn(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const t = ctx.currentTime;

    const curl = this.createNoiseBurst(ctx, 0.14);
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(2150, t);
    bp.frequency.exponentialRampToValueAtTime(1250, t + 0.14);
    bp.Q.setValueAtTime(1.25, t);
    const cGain = ctx.createGain();
    cGain.gain.setValueAtTime(0.075, t);
    cGain.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
    curl.connect(bp);
    bp.connect(cGain);
    cGain.connect(ctx.destination);
    curl.start(t);

    // Subtle matte cover settle thump at end of page turn
    const settle = ctx.createOscillator();
    const sGain = ctx.createGain();
    settle.type = 'sine';
    settle.frequency.setValueAtTime(118, t + 0.09);
    settle.frequency.exponentialRampToValueAtTime(52, t + 0.14);
    sGain.gain.setValueAtTime(0.018, t + 0.09);
    sGain.gain.exponentialRampToValueAtTime(0.0008, t + 0.15);
    settle.connect(sGain);
    sGain.connect(ctx.destination);
    settle.start(t + 0.09);
    settle.stop(t + 0.16);
  }

  /** Fine glass fragrance atomizer mist spritz SFX */
  public playAtomizerMist(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const t = ctx.currentTime;

    const mist = this.createNoiseBurst(ctx, 0.17);
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.setValueAtTime(3400, t);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.055, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.17);
    mist.connect(hp);
    hp.connect(gain);
    gain.connect(ctx.destination);
    mist.start(t);
  }

  /** Subtle outdoor-only EV/café-racer purr (automatically silent inside library & on mute) */
  public updateVehiclePurr(speedRatio: number, kind: 'car' | 'bike'): void {
    if (this.muted) {
      this.stopVehiclePurr();
      return;
    }
    const ctx = this.ensureContext();
    if (!ctx) return;
    if (!this.engineOsc || !this.engineGain) {
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();
      osc.type = kind === 'bike' ? 'sawtooth' : 'triangle';
      filter.type = 'lowpass';
      filter.frequency.value = kind === 'bike' ? 320 : 210;
      gain.gain.value = 0.0001;
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      this.engineOsc = osc;
      this.engineGain = gain;
    }
    const clamped = Math.min(1, Math.max(0, speedRatio));
    const baseFreq = kind === 'bike' ? 68 : 48;
    const spanFreq = kind === 'bike' ? 115 : 74;
    this.engineOsc.frequency.setTargetAtTime(baseFreq + clamped * spanFreq, ctx.currentTime, 0.06);
    this.engineGain.gain.setTargetAtTime(0.008 + clamped * 0.018, ctx.currentTime, 0.08);
  }

  public stopVehiclePurr(): void {
    if (this.engineOsc) {
      try {
        this.engineOsc.stop();
        this.engineOsc.disconnect();
      } catch {
        // ignore stopped oscillator
      }
      this.engineOsc = null;
    }
    if (this.engineGain) {
      try {
        this.engineGain.disconnect();
      } catch {
        // ignore
      }
      this.engineGain = null;
    }
  }
}

export const sfx = new SfxEngine();
