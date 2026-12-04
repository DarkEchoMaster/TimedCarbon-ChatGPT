/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Timed Carbon — Cyberpunk Ambient Racing Soundscape Engine
 * Procedural Web Audio atmospheric layer designed to sit subtly beneath UI navigation
 * and garage/paddock screens without fatigue:
 * - Warm Neo-Shinjuku night expressway air & filtered track-bed hum
 * - Subtle dark cyberpunk C-minor sub-harmonic drone with slow LFO filter sweep
 * - Randomized distant Doppler racecar flybys (stereo-panned L<->R exhaust sweeps)
 * - Soft pit-wall cyber-radar telemetry micro-pings
 */

import { getAudioSettings, subscribeAudioSettings } from "./audioSettings";

class AmbientRacingAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private compressor: DynamicsCompressorNode | null = null;
  private bedGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;

  // Continuous ambient nodes
  private windSource: AudioBufferSourceNode | null = null;
  private windLfo: OscillatorNode | null = null;
  private droneOscA: OscillatorNode | null = null;
  private droneOscB: OscillatorNode | null = null;
  private droneSub: OscillatorNode | null = null;
  private droneLfo: OscillatorNode | null = null;

  private isStarted = false;
  private isMuted = getAudioSettings().ambientMuted;
  private volume = getAudioSettings().ambientVolume;
  private isRaceDucked = false;

  private flybyTimerId: number | null = null;
  private telemetryTimerId: number | null = null;
  private gestureHookAttached = false;

  constructor() {
    subscribeAudioSettings((settings) => {
      this.isMuted = settings.ambientMuted;
      this.volume = settings.ambientVolume;
      this.applyGain();
      if (!this.isMuted && !this.isStarted && this.ctx && this.ctx.state === "running") {
        this.startLayers();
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
    this.compressor.threshold.setValueAtTime(-20, now);
    this.compressor.knee.setValueAtTime(16, now);
    this.compressor.ratio.setValueAtTime(3.2, now);
    this.compressor.attack.setValueAtTime(0.015, now);
    this.compressor.release.setValueAtTime(0.25, now);

    this.masterGain = ctx.createGain();
    this.masterGain.gain.setValueAtTime(0, now);

    this.bedGain = ctx.createGain();
    this.bedGain.gain.setValueAtTime(1, now);

    this.bedGain.connect(this.compressor);
    this.compressor.connect(this.masterGain);
    this.masterGain.connect(ctx.destination);

    // Pre-build 3-second warm pink/brown noise loop for natural highway air
    const len = ctx.sampleRate * 3;
    this.noiseBuffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = this.noiseBuffer.getChannelData(0);
    let b0 = 0;
    let b1 = 0;
    let b2 = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.9975 * b0 + white * 0.025;
      b1 = 0.986 * b1 + white * 0.03;
      b2 = 0.945 * b2 + white * 0.04;
      data[i] = Math.max(-1, Math.min(1, (b0 + b1 + b2 + white * 0.06) * 0.9));
    }
  }

  private getEffectiveGain(): number {
    if (this.isMuted || this.volume <= 0.002) return 0;
    const duckFactor = this.isRaceDucked ? 0.32 : 1.0;
    // Deliberately gentle ceiling so ambient soundscape enriches atmosphere without fatigue
    return Math.pow(this.volume, 1.35) * 0.24 * duckFactor;
  }

  private applyGain() {
    if (!this.ctx || !this.masterGain) return;
    try {
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setTargetAtTime(this.getEffectiveGain(), now, 0.08);
    } catch {
      // Ignore Web Audio scheduling edge error
    }
  }

  public ensureStarted() {
    const ctx = this.initContext();
    if (!ctx) return;
    if (!this.isStarted) {
      this.startLayers();
    }
    this.applyGain();
  }

  public setRaceDucking(ducked: boolean) {
    if (this.isRaceDucked === ducked) return;
    this.isRaceDucked = ducked;
    this.applyGain();
  }

  public isActive(): boolean {
    return this.isStarted && !this.isMuted && this.volume > 0.002;
  }

  private startLayers() {
    if (!this.ctx || !this.bedGain || !this.noiseBuffer || this.isStarted) return;
    this.isStarted = true;
    const ctx = this.ctx;
    const now = ctx.currentTime;

    // 1. Continuous Neo-Shinjuku Expressway Air & Wind Bed
    const windSrc = ctx.createBufferSource();
    windSrc.buffer = this.noiseBuffer;
    windSrc.loop = true;

    const windFilter = ctx.createBiquadFilter();
    windFilter.type = "bandpass";
    windFilter.frequency.setValueAtTime(240, now);
    windFilter.Q.setValueAtTime(0.75, now);

    const windLfo = ctx.createOscillator();
    windLfo.type = "sine";
    windLfo.frequency.setValueAtTime(0.09, now);
    const windLfoDepth = ctx.createGain();
    windLfoDepth.gain.setValueAtTime(110, now);
    windLfo.connect(windLfoDepth);
    windLfoDepth.connect(windFilter.frequency);

    const windGain = ctx.createGain();
    windGain.gain.setValueAtTime(0.42, now);

    windSrc.connect(windFilter);
    windFilter.connect(windGain);
    windGain.connect(this.bedGain);

    windSrc.start(now);
    windLfo.start(now);
    this.windSource = windSrc;
    this.windLfo = windLfo;

    // 2. Cyberpunk Night-City Sub-Harmonic Pad Drone (C2 + G2 shimmer)
    const droneFilter = ctx.createBiquadFilter();
    droneFilter.type = "lowpass";
    droneFilter.frequency.setValueAtTime(280, now);
    droneFilter.Q.setValueAtTime(1.4, now);

    const droneLfo = ctx.createOscillator();
    droneLfo.type = "sine";
    droneLfo.frequency.setValueAtTime(0.065, now);
    const droneLfoGain = ctx.createGain();
    droneLfoGain.gain.setValueAtTime(95, now);
    droneLfo.connect(droneLfoGain);
    droneLfoGain.connect(droneFilter.frequency);

    const droneGain = ctx.createGain();
    droneGain.gain.setValueAtTime(0.14, now);

    const oscA = ctx.createOscillator();
    oscA.type = "sawtooth";
    oscA.frequency.setValueAtTime(65.41, now); // C2

    const oscB = ctx.createOscillator();
    oscB.type = "triangle";
    oscB.frequency.setValueAtTime(98.0 * 1.002, now); // G2 slightly detuned

    const oscSub = ctx.createOscillator();
    oscSub.type = "sine";
    oscSub.frequency.setValueAtTime(32.7, now); // C1 deep warm sub

    const subGain = ctx.createGain();
    subGain.gain.setValueAtTime(0.2, now);

    oscA.connect(droneFilter);
    oscB.connect(droneFilter);
    droneFilter.connect(droneGain);
    droneGain.connect(this.bedGain);

    oscSub.connect(subGain);
    subGain.connect(this.bedGain);

    oscA.start(now);
    oscB.start(now);
    oscSub.start(now);
    droneLfo.start(now);

    this.droneOscA = oscA;
    this.droneOscB = oscB;
    this.droneSub = oscSub;
    this.droneLfo = droneLfo;

    // 3. Schedule periodic distant track pass-bys & soft telemetry pings
    this.scheduleNextFlyby(1200);
    this.scheduleNextTelemetryPing(3400);
  }

  private scheduleNextFlyby(initialDelayMs?: number) {
    if (this.flybyTimerId !== null) {
      window.clearTimeout(this.flybyTimerId);
    }
    const delayMs = initialDelayMs ?? 4500 + Math.random() * 5200;
    this.flybyTimerId = window.setTimeout(() => {
      if (!this.isStarted) return;
      if (this.ctx && this.ctx.state === "running" && !this.isMuted && this.volume > 0.005) {
        this.triggerDistantPassBy();
      }
      this.scheduleNextFlyby();
    }, delayMs);
  }

  private scheduleNextTelemetryPing(initialDelayMs?: number) {
    if (this.telemetryTimerId !== null) {
      window.clearTimeout(this.telemetryTimerId);
    }
    const delayMs = initialDelayMs ?? 7000 + Math.random() * 7500;
    this.telemetryTimerId = window.setTimeout(() => {
      if (!this.isStarted) return;
      if (this.ctx && this.ctx.state === "running" && !this.isMuted && this.volume > 0.005) {
        this.triggerTelemetryPulse();
      }
      this.scheduleNextTelemetryPing();
    }, delayMs);
  }

  private triggerDistantPassBy() {
    if (!this.ctx || !this.compressor || !this.noiseBuffer) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;

    const duration = 1.6 + Math.random() * 0.9;
    const leftToRight = Math.random() > 0.45;
    const panStart = leftToRight ? -0.82 : 0.82;
    const panEnd = -panStart;

    // Select characterful distant exotic pitch (V10 / Flat-Six / Twin-Turbo style sweep)
    const baseHz = 115 + Math.random() * 75;
    const peakHz = baseHz * (1.28 + Math.random() * 0.14);
    const tailHz = baseHz * 0.72;

    const panner =
      typeof ctx.createStereoPanner === "function" ? ctx.createStereoPanner() : null;
    if (panner) {
      panner.pan.setValueAtTime(panStart, now);
      panner.pan.linearRampToValueAtTime(panEnd, now + duration);
      panner.connect(this.compressor);
    }
    const dest: AudioNode = panner || this.compressor;

    // Resonant distant exhaust body
    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    osc1.type = "sawtooth";
    osc2.type = "triangle";

    osc1.frequency.setValueAtTime(baseHz, now);
    osc1.frequency.exponentialRampToValueAtTime(peakHz, now + duration * 0.42);
    osc1.frequency.exponentialRampToValueAtTime(tailHz, now + duration);

    osc2.frequency.setValueAtTime(baseHz * 1.99, now);
    osc2.frequency.exponentialRampToValueAtTime(peakHz * 1.99, now + duration * 0.42);
    osc2.frequency.exponentialRampToValueAtTime(tailHz * 1.99, now + duration);

    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.Q.setValueAtTime(2.6, now);
    filter.frequency.setValueAtTime(340, now);
    filter.frequency.exponentialRampToValueAtTime(1150, now + duration * 0.44);
    filter.frequency.exponentialRampToValueAtTime(260, now + duration);

    const engGain = ctx.createGain();
    engGain.gain.setValueAtTime(0.001, now);
    engGain.gain.linearRampToValueAtTime(0.14, now + duration * 0.44);
    engGain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc1.connect(filter);
    osc2.connect(filter);
    filter.connect(engGain);
    engGain.connect(dest);

    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + duration + 0.04);
    osc2.stop(now + duration + 0.04);

    // Subtle aero wind whoosh accompanying pass-by
    const airSrc = ctx.createBufferSource();
    airSrc.buffer = this.noiseBuffer;

    const airFilter = ctx.createBiquadFilter();
    airFilter.type = "bandpass";
    airFilter.Q.setValueAtTime(1.8, now);
    airFilter.frequency.setValueAtTime(420, now);
    airFilter.frequency.exponentialRampToValueAtTime(1600, now + duration * 0.45);
    airFilter.frequency.exponentialRampToValueAtTime(380, now + duration);

    const airGain = ctx.createGain();
    airGain.gain.setValueAtTime(0.001, now);
    airGain.gain.linearRampToValueAtTime(0.11, now + duration * 0.45);
    airGain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    airSrc.connect(airFilter);
    airFilter.connect(airGain);
    airGain.connect(dest);

    airSrc.start(now);
    airSrc.stop(now + duration + 0.04);
  }

  private triggerTelemetryPulse() {
    if (!this.ctx || !this.compressor) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;

    // C minor pentatonic cyberpunk telemetry chimes
    const freqs = [783.99, 932.33, 1046.5, 1174.66, 1567.98];
    const f1 = freqs[Math.floor(Math.random() * freqs.length)];

    const osc = ctx.createOscillator();
    osc.type = "sine";
    osc.frequency.setValueAtTime(f1, now);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.032, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.42);

    const panner =
      typeof ctx.createStereoPanner === "function" ? ctx.createStereoPanner() : null;
    if (panner) {
      panner.pan.setValueAtTime((Math.random() - 0.5) * 0.8, now);
      gain.connect(panner);
      panner.connect(this.compressor);
    } else {
      gain.connect(this.compressor);
    }

    osc.connect(gain);
    osc.start(now);
    osc.stop(now + 0.45);
  }

  public stop() {
    if (this.flybyTimerId !== null) {
      window.clearTimeout(this.flybyTimerId);
      this.flybyTimerId = null;
    }
    if (this.telemetryTimerId !== null) {
      window.clearTimeout(this.telemetryTimerId);
      this.telemetryTimerId = null;
    }

    const stopNode = (n: { stop: () => void } | null) => {
      if (!n) return;
      try {
        n.stop();
      } catch {
        // Ignore already stopped
      }
    };

    stopNode(this.windSource);
    stopNode(this.windLfo);
    stopNode(this.droneOscA);
    stopNode(this.droneOscB);
    stopNode(this.droneSub);
    stopNode(this.droneLfo);

    this.windSource = null;
    this.windLfo = null;
    this.droneOscA = null;
    this.droneOscB = null;
    this.droneSub = null;
    this.droneLfo = null;
    this.isStarted = false;
  }
}

export const ambientRacingAudio = new AmbientRacingAudioEngine();
