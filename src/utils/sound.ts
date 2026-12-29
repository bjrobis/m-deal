// Web Audio API synthesizers for Monopoly Deal card game effects
class SoundController {
  private ctx: AudioContext | null = null;

  private initCtx() {
    if (!this.ctx && typeof window !== 'undefined') {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  playTone(freq: number, type: OscillatorType, duration: number, gainVal: number = 0.1) {
    try {
      this.initCtx();
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, this.ctx.currentTime);
      gain.gain.setValueAtTime(gainVal, this.ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, this.ctx.currentTime + duration);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start();
      osc.stop(this.ctx.currentTime + duration);
    } catch {}
  }

  cardPlay() {
    this.playTone(520, 'sine', 0.12, 0.12);
  }

  cardBank() {
    // Upward cash chime
    setTimeout(() => this.playTone(440, 'triangle', 0.08, 0.1), 0);
    setTimeout(() => this.playTone(660, 'triangle', 0.12, 0.12), 60);
    setTimeout(() => this.playTone(880, 'sine', 0.2, 0.15), 120);
  }

  actionSound() {
    // Action swoop
    this.playTone(350, 'sawtooth', 0.18, 0.08);
  }

  stealSound() {
    // Dramatic descending chime
    setTimeout(() => this.playTone(600, 'square', 0.1, 0.06), 0);
    setTimeout(() => this.playTone(450, 'square', 0.15, 0.08), 80);
  }

  noSound() {
    // Buzzer
    this.playTone(220, 'sawtooth', 0.25, 0.15);
  }

  winSound() {
    // Victory fanfare
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, idx) => {
      setTimeout(() => {
        this.playTone(freq, 'sine', 0.35, 0.2);
      }, idx * 120);
    });
  }

  chatMessageSound() {
    // Soft subtle notification pop
    setTimeout(() => this.playTone(587.33, 'sine', 0.08, 0.08), 0);
    setTimeout(() => this.playTone(880, 'sine', 0.12, 0.08), 50);
  }
}

export const sound = new SoundController();
