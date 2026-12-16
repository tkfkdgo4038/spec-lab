// Lightweight Web Audio API tactile sound synthesizer (0 external audio files, zero latency)

class SoundEngine {
  private ctx: AudioContext | null = null;
  public enabled = true;

  private getContext(): AudioContext | null {
    if (!this.enabled || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public vibrate(pattern: number | number[]): void {
    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      try {
        navigator.vibrate(pattern);
      } catch {
        // Ignore on unsupported devices
      }
    }
  }

  private tone(freq: number, duration: number, type: OscillatorType = 'sine', volume = 0.08, delay = 0): void {
    const ctx = this.getContext();
    if (!ctx) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(volume, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  public click(): void {
    this.tone(540, 0.045, 'triangle', 0.06);
  }

  public go(): void {
    this.tone(880, 0.12, 'sine', 0.1);
    this.tone(1320, 0.14, 'sine', 0.07, 0.03);
    this.vibrate(20);
  }

  public hit(pitchBoost = 0): void {
    this.tone(620 + Math.min(pitchBoost * 28, 420), 0.08, 'triangle', 0.08);
    this.vibrate(10);
  }

  public success(): void {
    this.tone(523.25, 0.11, 'triangle', 0.08, 0);
    this.tone(659.25, 0.11, 'triangle', 0.08, 0.07);
    this.tone(783.99, 0.18, 'triangle', 0.09, 0.14);
    this.vibrate([15, 30, 20]);
  }

  public fail(): void {
    this.tone(210, 0.16, 'sawtooth', 0.07, 0);
    this.tone(155, 0.22, 'sawtooth', 0.06, 0.09);
    this.vibrate([35, 30, 50]);
  }

  public tick(): void {
    this.tone(760, 0.04, 'sine', 0.045);
  }

  public critical(): void {
    const notes = [659.25, 880, 1174.66, 1567.98];
    notes.forEach((n, idx) => {
      this.tone(n, 0.2, 'triangle', 0.095, idx * 0.055);
    });
    this.vibrate([20, 20, 20, 20, 60]);
  }

  public tierReveal(): void {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => {
      this.tone(n, 0.22, 'triangle', 0.085, idx * 0.075);
    });
    this.vibrate([15, 25, 15, 25, 40]);
  }
}

export const sound = new SoundEngine();
