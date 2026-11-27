class SoundEngine {
  private ctx: AudioContext | null = null;
  private enabled = true;

  public setEnabled(enabled: boolean): void {
    this.enabled = enabled;
  }

  public unlock(): void {
    if (!this.enabled) return;
    try {
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (AudioCtx) {
          this.ctx = new AudioCtx();
        }
      }
      if (this.ctx && this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
    } catch {
      // Ignore audio errors in restricted environments
    }
  }

  private tone(
    freq: number,
    duration: number,
    type: OscillatorType = 'sine',
    gainPeak = 0.14,
    freqEnd?: number,
    delay = 0
  ): void {
    if (!this.enabled) return;
    this.unlock();
    if (!this.ctx) return;
    try {
      const now = this.ctx.currentTime + delay;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      if (freqEnd !== undefined) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), now + duration);
      }
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(gainPeak, now + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + duration + 0.02);
    } catch {
      // Ignore WebAudio transient errors
    }
  }

  public plop(): void {
    this.tone(420, 0.09, 'sine', 0.12, 210);
  }

  public coin(high = false): void {
    this.tone(high ? 1046 : 880, 0.08, 'triangle', 0.12, high ? 1568 : 1318);
    this.tone(high ? 1568 : 1318, 0.12, 'sine', 0.1, high ? 2093 : 1760, 0.055);
  }

  public diamond(): void {
    this.tone(1174, 0.09, 'sine', 0.12, 1568);
    this.tone(1568, 0.11, 'triangle', 0.12, 2349, 0.06);
    this.tone(2349, 0.16, 'sine', 0.1, 2637, 0.12);
  }

  public chest(): void {
    [523, 659, 784, 1046, 1318].forEach((f, idx) => {
      this.tone(f, 0.15, 'triangle', 0.12, f * 1.03, idx * 0.055);
    });
  }

  public chomp(): void {
    this.tone(240, 0.06, 'square', 0.06, 110);
    this.tone(320, 0.05, 'triangle', 0.07, 180, 0.04);
  }

  public grow(): void {
    this.tone(523, 0.1, 'sine', 0.1, 659);
    this.tone(659, 0.12, 'sine', 0.1, 1046, 0.08);
  }

  public buy(): void {
    this.tone(660, 0.07, 'triangle', 0.11, 880);
    this.tone(880, 0.1, 'triangle', 0.1, 1100, 0.06);
  }

  public error(): void {
    this.tone(180, 0.14, 'sawtooth', 0.08, 130);
  }

  public laser(level = 1): void {
    const startFreq = 680 + level * 65;
    this.tone(startFreq, 0.11, 'sawtooth', 0.09, 180);
    this.tone(startFreq * 1.4, 0.06, 'square', 0.05, 280);
  }

  public alienWarning(): void {
    this.tone(440, 0.22, 'sawtooth', 0.11, 620);
    this.tone(620, 0.22, 'sawtooth', 0.11, 440, 0.24);
    this.tone(440, 0.24, 'sawtooth', 0.11, 660, 0.48);
  }

  public explosion(): void {
    this.tone(160, 0.28, 'sawtooth', 0.14, 38);
    this.tone(95, 0.34, 'square', 0.1, 28, 0.04);
  }

  public zap(): void {
    this.tone(1200, 0.08, 'sawtooth', 0.1, 320);
    this.tone(900, 0.12, 'square', 0.09, 190, 0.06);
  }

  public sing(): void {
    [659, 784, 988, 1318].forEach((f, idx) => {
      this.tone(f, 0.18, 'sine', 0.08, f * 1.01, idx * 0.07);
    });
  }

  public punch(): void {
    this.tone(210, 0.1, 'square', 0.14, 70);
    this.tone(540, 0.08, 'triangle', 0.1, 320, 0.03);
  }

  public eggPiece(): void {
    [523, 659, 784, 1046].forEach((f, i) => {
      this.tone(f, 0.18, 'triangle', 0.13, f, i * 0.08);
    });
  }

  public victory(): void {
    [523, 659, 784, 1046, 988, 1046, 1318].forEach((f, i) => {
      this.tone(f, 0.22, 'triangle', 0.13, f * 1.01, i * 0.095);
    });
  }

  public gameOver(): void {
    [392, 349, 311, 261].forEach((f, i) => {
      this.tone(f, 0.26, 'sawtooth', 0.09, f * 0.96, i * 0.18);
    });
  }
}

export const soundEngine = new SoundEngine();
