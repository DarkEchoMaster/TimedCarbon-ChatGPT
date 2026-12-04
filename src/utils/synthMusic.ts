/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Timed Carbon — Procedural Cyber Synth-Wave Background Music Engine
 * Pure Web Audio API 118 BPM Neo-Shinjuku Outrun sequencer featuring:
 * - Analog 4-on-the-floor kick + gated 80s snare + metallic 16th hi-hats
 * - Rolling detuned sawtooth cyber bassline (Cm -> Ab -> Fm -> G progression)
 * - Dotted-eighth stereo delay neon arpeggiator & melodic lead hooks
 * - Warm atmospheric night-drive synth pads routed through dynamics compression
 */

import { getAudioSettings, subscribeAudioSettings } from "./audioSettings";

// MIDI note -> frequency helper
function mtof(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

// 4-bar minor cyberpunk chord progression (Cm -> Ab -> Fm -> G)
// Each chord has root bass MIDI note + triad/7th arp notes
interface BarChord {
  bass: number;
  pad: number[];
  arp: number[];
  lead: (number | null)[];
}

const PROGRESSION: BarChord[] = [
  {
    // Bar 1: C minor
    bass: 36, // C2
    pad: [48, 55, 58, 63], // C3, G3, Bb3, Eb4
    arp: [60, 63, 67, 72, 67, 63, 60, 67],
    lead: [72, null, null, 75, null, null, 74, null, 72, null, null, null, 67, null, 70, null],
  },
  {
    // Bar 2: Ab Major 7
    bass: 32, // Ab1
    pad: [44, 51, 55, 60], // Ab2, Eb3, G3, C4
    arp: [56, 60, 63, 68, 63, 60, 56, 63],
    lead: [75, null, null, 79, null, null, 77, null, 75, null, null, 72, null, null, 70, null],
  },
  {
    // Bar 3: F minor 9
    bass: 29, // F1
    pad: [41, 48, 55, 60], // F2, C3, G3, C4
    arp: [53, 56, 60, 65, 60, 56, 53, 60],
    lead: [77, null, null, 75, null, null, 72, null, 70, null, 72, null, 75, null, null, null],
  },
  {
    // Bar 4: G minor / Gsus4 turn
    bass: 31, // G1
    pad: [43, 50, 55, 59], // G2, D3, G3, B3
    arp: [55, 59, 62, 67, 62, 59, 55, 62],
    lead: [74, null, null, 72, null, null, 71, null, 67, null, null, 71, 74, null, 79, null],
  },
];

class SynthWaveMusicEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private compressor: DynamicsCompressorNode | null = null;
  private delayNode: DelayNode | null = null;
  private delayFeedback: GainNode | null = null;
  private delayFilter: BiquadFilterNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;

  private isStarted = false;
  private isMuted = getAudioSettings().musicMuted;
  private volume = getAudioSettings().musicVolume;
  private isRaceBoosted = false;

  // Sequencer timing
  private bpm = 118;
  private currentStep = 0; // 0..63 (4 bars x 16 steps)
  private nextNoteTime = 0;
  private schedulerId: number | null = null;
  private gestureHookAttached = false;

  constructor() {
    subscribeAudioSettings((settings) => {
      this.isMuted = settings.musicMuted;
      this.volume = settings.musicVolume;
      this.applyGain();
      if (!this.isMuted && !this.isStarted && this.ctx && this.ctx.state === "running") {
        this.startSequencer();
      }
    });

    this.attachFirstGestureAutoStart();
  }

  private attachFirstGestureAutoStart() {
    if (this.gestureHookAttached || typeof window === "undefined") return;
    this.gestureHookAttached = true;

    const handleFirstInteraction = () => {
      window.removeEventListener("pointerdown", handleFirstInteraction);
      window.removeEventListener("keydown", handleFirstInteraction);
      if (!this.isMuted && this.volume > 0.005) {
        this.ensureStarted();
      }
    };

    window.addEventListener("pointerdown", handleFirstInteraction, { passive: true });
    window.addEventListener("keydown", handleFirstInteraction, { passive: true });
  }

  private initContext(): AudioContext | null {
    if (typeof window === "undefined") return null;
    if (!this.ctx) {
      try {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (AudioCtx) {
          this.ctx = new AudioCtx();
        }
      } catch {
        return null;
      }
    }

    if (this.ctx && this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }

    if (this.ctx && !this.masterGain) {
      this.buildMasterBus(this.ctx);
    }

    return this.ctx;
  }

  private buildMasterBus(ctx: AudioContext) {
    const now = ctx.currentTime;

    this.compressor = ctx.createDynamicsCompressor();
    this.compressor.threshold.setValueAtTime(-16, now);
    this.compressor.knee.setValueAtTime(18, now);
    this.compressor.ratio.setValueAtTime(4, now);
    this.compressor.attack.setValueAtTime(0.005, now);
    this.compressor.release.setValueAtTime(0.18, now);

    this.masterGain = ctx.createGain();
    this.masterGain.gain.setValueAtTime(this.getEffectiveGain(), now);

    // Dotted-eighth warm stereo-feel cyber delay
    const sixteenth = 60 / this.bpm / 4;
    this.delayNode = ctx.createDelay(1.0);
    this.delayNode.delayTime.setValueAtTime(sixteenth * 3, now);

    this.delayFilter = ctx.createBiquadFilter();
    this.delayFilter.type = "lowpass";
    this.delayFilter.frequency.setValueAtTime(2400, now);

    this.delayFeedback = ctx.createGain();
    this.delayFeedback.gain.setValueAtTime(0.32, now);

    this.delayNode.connect(this.delayFilter);
    this.delayFilter.connect(this.delayFeedback);
    this.delayFeedback.connect(this.delayNode);
    this.delayFilter.connect(this.compressor);

    this.compressor.connect(this.masterGain);
    this.masterGain.connect(ctx.destination);

    // Pre-build 1s white noise buffer for snare & hi-hat synthesis
    const bufLen = ctx.sampleRate;
    this.noiseBuffer = ctx.createBuffer(1, bufLen, ctx.sampleRate);
    const data = this.noiseBuffer.getChannelData(0);
    for (let i = 0; i < bufLen; i++) {
      data[i] = Math.random() * 2 - 1;
    }
  }

  private getEffectiveGain(): number {
    if (this.isMuted) return 0;
    // Musical headroom so synth-wave sits comfortably behind engine SFX
    return Math.pow(this.volume, 1.35) * 0.36;
  }

  private applyGain() {
    if (!this.ctx || !this.masterGain) return;
    try {
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setTargetAtTime(this.getEffectiveGain(), now, 0.04);
    } catch {
      // Ignore WebAudio scheduling edge error
    }
  }

  public ensureStarted() {
    const ctx = this.initContext();
    if (!ctx) return;
    this.applyGain();
    if (!this.isStarted) {
      this.startSequencer();
    }
  }

  public setRaceMode(active: boolean) {
    this.isRaceBoosted = active;
  }

  public isActive(): boolean {
    return this.isStarted && !this.isMuted && this.volume > 0;
  }

  private startSequencer() {
    if (!this.ctx || this.isStarted) return;
    this.isStarted = true;
    this.currentStep = 0;
    this.nextNoteTime = this.ctx.currentTime + 0.06;

    const lookaheadMs = 40;
    const scheduleAheadSec = 0.14;

    this.schedulerId = window.setInterval(() => {
      if (!this.ctx || this.ctx.state !== "running") return;
      if (this.isMuted || this.volume <= 0.002) {
        // Keep playhead aligned cleanly while silent without spawning oscillators
        while (this.nextNoteTime < this.ctx.currentTime + scheduleAheadSec) {
          this.nextNoteTime += 60 / this.bpm / 4;
          this.currentStep = (this.currentStep + 1) % 64;
        }
        return;
      }

      while (this.nextNoteTime < this.ctx.currentTime + scheduleAheadSec) {
        this.scheduleStep(this.currentStep, this.nextNoteTime);
        this.nextNoteTime += 60 / this.bpm / 4; // 16th note
        this.currentStep = (this.currentStep + 1) % 64;
      }
    }, lookaheadMs);
  }

  private scheduleStep(step: number, time: number) {
    if (!this.ctx || !this.compressor) return;

    const barIdx = Math.floor(step / 16); // 0..3
    const stepInBar = step % 16; // 0..15
    const chord = PROGRESSION[barIdx];

    // 1. Kick drum on quarter notes (0, 4, 8, 12)
    if (stepInBar % 4 === 0) {
      this.triggerKick(time);
    }

    // 2. Gated 80s Snare on beats 2 & 4 (steps 4, 12)
    if (stepInBar === 4 || stepInBar === 12) {
      this.triggerSnare(time);
    }

    // 3. Crisp 16th-note Hi-Hats (accented off-beats)
    if (stepInBar % 2 === 1 || this.isRaceBoosted) {
      const accent = stepInBar % 4 === 2 ? 0.11 : 0.055;
      this.triggerHiHat(time, accent);
    }

    // 4. Rolling 16th-Note Retrowave Saw Bassline
    // Octave jump on off-beats for classic outrun drive
    const bassMidi = stepInBar % 4 === 2 ? chord.bass + 12 : chord.bass;
    const bassAccent = stepInBar % 4 === 0 ? 0.34 : 0.24;
    this.triggerBass(time, mtof(bassMidi), bassAccent);

    // 5. Lush Warm Pad on bar start (stepInBar === 0)
    if (stepInBar === 0) {
      this.triggerPad(time, chord.pad);
    }

    // 6. Neon Arpeggiator on eighth notes (or 16ths in race boost)
    if (stepInBar % 2 === 0 || (this.isRaceBoosted && stepInBar % 4 === 3)) {
      const arpNote = chord.arp[Math.floor(stepInBar / 2) % chord.arp.length];
      this.triggerArp(time, mtof(arpNote));
    }

    // 7. Melodic Cyber Synth Lead hook
    const leadNote = chord.lead[stepInBar];
    if (leadNote !== null && leadNote !== undefined) {
      this.triggerLead(time, mtof(leadNote));
    }
  }

  private triggerKick(time: number) {
    if (!this.ctx || !this.compressor) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(128, time);
    osc.frequency.exponentialRampToValueAtTime(42, time + 0.11);

    gain.gain.setValueAtTime(0.55, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.24);

    osc.connect(gain);
    gain.connect(this.compressor);
    osc.start(time);
    osc.stop(time + 0.25);
  }

  private triggerSnare(time: number) {
    if (!this.ctx || !this.compressor || !this.noiseBuffer) return;

    // Noise burst (gated 80s tail)
    const noise = this.ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.setValueAtTime(2200, time);
    filter.Q.setValueAtTime(0.85, time);

    const noiseGain = this.ctx.createGain();
    noiseGain.gain.setValueAtTime(0.24, time);
    noiseGain.gain.setValueAtTime(0.2, time + 0.08);
    noiseGain.gain.exponentialRampToValueAtTime(0.001, time + 0.21);

    noise.connect(filter);
    filter.connect(noiseGain);
    noiseGain.connect(this.compressor);
    if (this.delayNode) noiseGain.connect(this.delayNode);

    noise.start(time);
    noise.stop(time + 0.22);

    // Snare punch body
    const bodyOsc = this.ctx.createOscillator();
    const bodyGain = this.ctx.createGain();
    bodyOsc.type = "triangle";
    bodyOsc.frequency.setValueAtTime(195, time);
    bodyOsc.frequency.exponentialRampToValueAtTime(95, time + 0.09);

    bodyGain.gain.setValueAtTime(0.22, time);
    bodyGain.gain.exponentialRampToValueAtTime(0.001, time + 0.11);

    bodyOsc.connect(bodyGain);
    bodyGain.connect(this.compressor);
    bodyOsc.start(time);
    bodyOsc.stop(time + 0.12);
  }

  private triggerHiHat(time: number, level: number) {
    if (!this.ctx || !this.compressor || !this.noiseBuffer) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const hp = this.ctx.createBiquadFilter();
    hp.type = "highpass";
    hp.frequency.setValueAtTime(7500, time);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(level, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.045);

    src.connect(hp);
    hp.connect(gain);
    gain.connect(this.compressor);
    src.start(time);
    src.stop(time + 0.05);
  }

  private triggerBass(time: number, freq: number, level: number) {
    if (!this.ctx || !this.compressor) return;
    const osc1 = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    osc1.type = "sawtooth";
    osc2.type = "sawtooth";
    osc1.frequency.setValueAtTime(freq, time);
    osc2.frequency.setValueAtTime(freq * 1.005, time); // subtle analog chorus detune

    filter.type = "lowpass";
    filter.Q.setValueAtTime(3.2, time);
    filter.frequency.setValueAtTime(1250, time);
    filter.frequency.exponentialRampToValueAtTime(240, time + 0.11);

    gain.gain.setValueAtTime(level, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.12);

    osc1.connect(filter);
    osc2.connect(filter);
    filter.connect(gain);
    gain.connect(this.compressor);

    osc1.start(time);
    osc2.start(time);
    osc1.stop(time + 0.125);
    osc2.stop(time + 0.125);
  }

  private triggerPad(time: number, notes: number[]) {
    if (!this.ctx || !this.compressor) return;
    const duration = (60 / this.bpm) * 4; // 1 full bar

    const filter = this.ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(1100, time);
    filter.frequency.linearRampToValueAtTime(1550, time + duration * 0.5);
    filter.frequency.linearRampToValueAtTime(950, time + duration);

    const padGain = this.ctx.createGain();
    padGain.gain.setValueAtTime(0.001, time);
    padGain.gain.linearRampToValueAtTime(0.065, time + 0.35);
    padGain.gain.setValueAtTime(0.065, time + duration - 0.35);
    padGain.gain.exponentialRampToValueAtTime(0.001, time + duration);

    filter.connect(padGain);
    padGain.connect(this.compressor);

    notes.forEach((midi, idx) => {
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      osc.type = idx % 2 === 0 ? "sawtooth" : "triangle";
      osc.frequency.setValueAtTime(mtof(midi) * (idx % 2 === 0 ? 1.003 : 0.997), time);
      osc.connect(filter);
      osc.start(time);
      osc.stop(time + duration + 0.02);
    });
  }

  private triggerArp(time: number, freq: number) {
    if (!this.ctx || !this.compressor) return;
    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    osc.type = "triangle";
    osc.frequency.setValueAtTime(freq, time);

    filter.type = "lowpass";
    filter.frequency.setValueAtTime(2800, time);
    filter.frequency.exponentialRampToValueAtTime(800, time + 0.14);

    gain.gain.setValueAtTime(0.09, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.16);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.compressor);
    if (this.delayNode) gain.connect(this.delayNode);

    osc.start(time);
    osc.stop(time + 0.17);
  }

  private triggerLead(time: number, freq: number) {
    if (!this.ctx || !this.compressor) return;
    const osc1 = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    osc1.type = "sawtooth";
    osc2.type = "triangle";
    osc1.frequency.setValueAtTime(freq, time);
    osc2.frequency.setValueAtTime(freq * 1.004, time);

    filter.type = "lowpass";
    filter.Q.setValueAtTime(2.0, time);
    filter.frequency.setValueAtTime(2400, time);
    filter.frequency.exponentialRampToValueAtTime(1100, time + 0.28);

    gain.gain.setValueAtTime(0.001, time);
    gain.gain.linearRampToValueAtTime(0.085, time + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.34);

    osc1.connect(filter);
    osc2.connect(filter);
    filter.connect(gain);
    gain.connect(this.compressor);
    if (this.delayNode) gain.connect(this.delayNode);

    osc1.start(time);
    osc2.start(time);
    osc1.stop(time + 0.36);
    osc2.stop(time + 0.36);
  }

  public stop() {
    if (this.schedulerId !== null) {
      clearInterval(this.schedulerId);
      this.schedulerId = null;
    }
    this.isStarted = false;
  }
}

export const synthMusic = new SynthWaveMusicEngine();
