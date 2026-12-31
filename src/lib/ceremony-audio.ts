"use client";

/**
 * Zero-dependency, 100% offline Web Audio API ceremony sound synthesizer:
 * - Drumroll (filtered snare rolls with rising tension)
 * - Reveal Impact (deep sub-bass boom + metallic shimmer)
 * - Crowd Applause (layered modulated pink-noise room applause)
 */
export class CeremonyAudioEngine {
  private ctx: AudioContext | null = null;
  private drumTimer: number | null = null;
  private applauseNodes: Array<{ stop: () => void }> = [];
  private enabled = true;

  public setEnabled(val: boolean): void {
    this.enabled = val;
    if (!val) this.stopAll();
  }

  private ensureContext(): AudioContext | null {
    if (!this.enabled || typeof window === "undefined") return null;
    if (!this.ctx) {
      const Ctor =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Ctor) return null;
      this.ctx = new Ctor();
    }
    if (this.ctx.state === "suspended") {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  public startDrumroll(): void {
    this.stopDrumroll();
    const ctx = this.ensureContext();
    if (!ctx) return;

    let intensity = 0.25;
    const hit = () => {
      if (!this.enabled || !this.ctx) return;
      const now = this.ctx.currentTime;
      intensity = Math.min(0.85, intensity + 0.015);

      // Filtered noise snare burst
      const bufferSize = Math.floor(this.ctx.sampleRate * 0.06);
      const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i += 1) {
        data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.35));
      }

      const noise = this.ctx.createBufferSource();
      noise.buffer = buffer;

      const filter = this.ctx.createBiquadFilter();
      filter.type = "bandpass";
      filter.frequency.setValueAtTime(1100 + Math.random() * 350, now);
      filter.Q.setValueAtTime(1.2, now);

      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(intensity * 0.22, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);

      noise.connect(filter);
      filter.connect(gain);
      gain.connect(this.ctx.destination);
      noise.start(now);
    };

    hit();
    this.drumTimer = window.setInterval(hit, 72);
  }

  public stopDrumroll(): void {
    if (this.drumTimer !== null) {
      window.clearInterval(this.drumTimer);
      this.drumTimer = null;
    }
  }

  public playRevealImpact(): void {
    this.stopDrumroll();
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // Deep cinematic sub-bass drop
    const osc = ctx.createOscillator();
    osc.type = "sine";
    osc.frequency.setValueAtTime(135, now);
    osc.frequency.exponentialRampToValueAtTime(36, now + 0.9);

    const subGain = ctx.createGain();
    subGain.gain.setValueAtTime(0.55, now);
    subGain.gain.exponentialRampToValueAtTime(0.001, now + 1.25);

    osc.connect(subGain);
    subGain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 1.3);

    // Bright cymbal / shimmer wash
    const len = Math.floor(ctx.sampleRate * 1.4);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const ch = buf.getChannelData(0);
    for (let i = 0; i < len; i += 1) {
      ch[i] = (Math.random() * 2 - 1) * Math.exp(-i / (len * 0.3));
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;

    const hp = ctx.createBiquadFilter();
    hp.type = "highpass";
    hp.frequency.setValueAtTime(2400, now);

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.24, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 1.4);

    src.connect(hp);
    hp.connect(g);
    g.connect(ctx.destination);
    src.start(now);
  }

  public startApplause(): void {
    this.stopApplause();
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // 3 layered modulated noise beds simulating a warm hall audience clapping
    const freqs = [900, 1600, 2600];
    freqs.forEach((freq, idx) => {
      const len = ctx.sampleRate * 3;
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i += 1) {
        // Modulate amplitude to create natural organic clap texture
        const env = 0.55 + 0.45 * Math.sin(i * 0.0025 * (idx + 1) + Math.sin(i * 0.0007));
        data[i] = (Math.random() * 2 - 1) * env;
      }

      const src = ctx.createBufferSource();
      src.buffer = buf;
      src.loop = true;

      const filter = ctx.createBiquadFilter();
      filter.type = "bandpass";
      filter.frequency.setValueAtTime(freq, now);
      filter.Q.setValueAtTime(0.85, now);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.095, now + 0.6);

      src.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      src.start(now);

      this.applauseNodes.push({
        stop: () => {
          try {
            const t = ctx.currentTime;
            gain.gain.cancelScheduledValues(t);
            gain.gain.setValueAtTime(gain.gain.value, t);
            gain.gain.linearRampToValueAtTime(0.0001, t + 0.35);
            src.stop(t + 0.4);
          } catch {
            // ignore already stopped
          }
        },
      });
    });
  }

  public stopApplause(): void {
    this.applauseNodes.forEach((n) => n.stop());
    this.applauseNodes = [];
  }

  public stopAll(): void {
    this.stopDrumroll();
    this.stopApplause();
  }

  public dispose(): void {
    this.stopAll();
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
    }
  }
}
