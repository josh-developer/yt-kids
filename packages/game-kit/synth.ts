/**
 * Tiny Web Audio synthesizer, so games ship no audio files. The audio context
 * is created on the first sound: browsers only let audio start after the page
 * has had a user gesture, and every game sound follows a tap.
 */
export interface Tone {
  frequency: number;
  /** Seconds after the call to start. */
  at?: number;
  /** Seconds until it has faded out. */
  length?: number;
  type?: OscillatorType;
  volume?: number;
  /** Slides to this pitch over the tone's length. */
  glideTo?: number;
}

export class Synth {
  private context: AudioContext | null = null;

  constructor(public enabled: boolean) {}

  play(tones: readonly Tone[]) {
    if (!this.enabled) {
      return;
    }

    const context = this.ensureContext();
    if (!context) {
      return;
    }

    const start = context.currentTime + 0.01;
    for (const tone of tones) {
      const at = start + (tone.at ?? 0);
      const length = tone.length ?? 0.5;
      const oscillator = context.createOscillator();
      const gain = context.createGain();
      oscillator.type = tone.type ?? "sine";
      oscillator.frequency.setValueAtTime(tone.frequency, at);
      if (tone.glideTo) {
        oscillator.frequency.exponentialRampToValueAtTime(tone.glideTo, at + length);
      }
      gain.gain.setValueAtTime(0, at);
      gain.gain.linearRampToValueAtTime(tone.volume ?? 0.15, at + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, at + length);
      oscillator.connect(gain).connect(context.destination);
      oscillator.start(at);
      oscillator.stop(at + length + 0.05);
    }
  }

  dispose() {
    void this.context?.close();
    this.context = null;
  }

  private ensureContext() {
    if (this.context) {
      if (this.context.state === "suspended") {
        void this.context.resume();
      }
      return this.context;
    }

    const AudioContextClass =
      window.AudioContext ??
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioContextClass) {
      return null;
    }

    this.context = new AudioContextClass();
    return this.context;
  }
}
