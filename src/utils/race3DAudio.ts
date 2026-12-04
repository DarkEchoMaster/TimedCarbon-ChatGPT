/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Timed Carbon 3D Grand Prix Web Audio Engine
 * Realistic brand-differentiated synthesis:
 * - PeriodicWave cylinder firing-order harmonics + dual-bank exhaust phasing
 * - Turbulent exhaust pressure roar & intake airflow noise + muffler/header formants
 * - Dynamic brand switching when focusing cars in race / spectator view
 * - Mechanical sequential dog-box torque-cut shifts, realistic overrun pops, BOV air flutter
 * - Grandstand crowd swell & grounded FIA pit-wall telemetry cues
 */

import { getAudioSettings, subscribeAudioSettings } from "./audioSettings";
import {
  BrandAcousticProfile,
  getEnginePeriodicWave,
  resolveBrandAcousticProfile
} from "./brandAudioProfiles";

export interface RaceAudioTelemetry {
  speedMph: number;
  progress: number; // 0 to 1 loop
  lap: number;
  engineType?: string;
  manufacturer?: string;
  model?: string;
  isBraking?: boolean;
  cameraMode?: "chase" | "cockpit" | "trackside" | "drone" | "orbit" | "tv";
  driverName?: string;
}

class Race3DAudioEngine {
  private ctx: AudioContext | null = null;
  private isInitialized: boolean = false;
  private isLocalMuted: boolean = false;
  private isGlobalMuted: boolean = getAudioSettings().sfxMuted;
  private globalVolume: number = getAudioSettings().sfxVolume;

  private activeProfileKey: string = "";
  private activeProfile: BrandAcousticProfile = resolveBrandAcousticProfile("Twin-Turbo V6");

  // Master buses
  private masterGain: GainNode | null = null;
  private uiMasterGain: GainNode | null = null;
  private compressor: DynamicsCompressorNode | null = null;
  private engineBus: GainNode | null = null;
  private shiftBus: GainNode | null = null;
  private crowdBus: GainNode | null = null;

  // Engine Synthesis Nodes
  private oscBankA: OscillatorNode | null = null;
  private oscBankB: OscillatorNode | null = null;
  private bankBGain: GainNode | null = null;
  private oscSub: OscillatorNode | null = null;
  private subGain: GainNode | null = null;
  private lopeOsc: OscillatorNode | null = null;
  private lopeGain: GainNode | null = null;

  private noiseBuffer: AudioBuffer | null = null;
  private noiseSource: AudioBufferSourceNode | null = null;
  private exhaustAirFilter: BiquadFilterNode | null = null;
  private exhaustAirGain: GainNode | null = null;
  private intakeFilter: BiquadFilterNode | null = null;
  private intakeGain: GainNode | null = null;
  private turboAirFilter: BiquadFilterNode | null = null;
  private turboAirGain: GainNode | null = null;

  private gearWhineOsc: OscillatorNode | null = null;
  private gearWhineGain: GainNode | null = null;
  private blowerOsc: OscillatorNode | null = null;
  private blowerGain: GainNode | null = null;

  private engineFilter: BiquadFilterNode | null = null;
  private exhaustShaper: WaveShaperNode | null = null;
  private chestFilter: BiquadFilterNode | null = null;
  private headerFormant: BiquadFilterNode | null = null;
  private engineGain: GainNode | null = null;
  private shiftCutGain: GainNode | null = null;

  // Crowd Ambiance Nodes
  private crowdSource: AudioBufferSourceNode | null = null;
  private crowdFilter: BiquadFilterNode | null = null;
  private crowdGain: GainNode | null = null;
  private crowdSwellGain: GainNode | null = null;

  // State Tracking
  private currentRpm: number = 1000;
  private targetRpm: number = 1000;
  private currentSpeedMph: number = 0;
  private currentGear: number = 1;
  private lastGearShiftTime: number = 0;
  private lastProgress: number = 0;
  private isPlaying: boolean = false;
  private animFrameId: number | null = null;

  private gearThresholds = [
    { gear: 1, minMph: 0, maxMph: 55, minRpm: 1150, maxRpm: 8300 },
    { gear: 2, minMph: 50, maxMph: 90, minRpm: 5100, maxRpm: 8450 },
    { gear: 3, minMph: 85, maxMph: 130, minRpm: 5350, maxRpm: 8550 },
    { gear: 4, minMph: 125, maxMph: 168, minRpm: 5550, maxRpm: 8650 },
    { gear: 5, minMph: 162, maxMph: 205, minRpm: 5750, maxRpm: 8700 },
    { gear: 6, minMph: 200, maxMph: 240, minRpm: 5950, maxRpm: 8800 },
    { gear: 7, minMph: 235, maxMph: 310, minRpm: 6150, maxRpm: 8950 }
  ];

  constructor() {
    subscribeAudioSettings((settings) => {
      this.isGlobalMuted = settings.sfxMuted;
      this.globalVolume = settings.sfxVolume;
      this.applyMasterGain();
    });
  }

  private getEffectiveGain(): number {
    if (this.isGlobalMuted || this.isLocalMuted || !this.isPlaying) return 0;
    return Math.pow(this.globalVolume, 1.1) * 0.72;
  }

  private getUiGain(): number {
    if (this.isGlobalMuted || this.isLocalMuted) return 0;
    return Math.pow(this.globalVolume, 1.1) * 0.72;
  }

  private applyMasterGain(fastCut = false) {
    if (!this.ctx) return;
    try {
      const now = this.ctx.currentTime;
      const tau = fastCut ? 0.012 : 0.03;
      if (this.masterGain) {
        this.masterGain.gain.cancelScheduledValues(now);
        this.masterGain.gain.setTargetAtTime(this.getEffectiveGain(), now, tau);
      }
      if (this.uiMasterGain) {
        this.uiMasterGain.gain.cancelScheduledValues(now);
        this.uiMasterGain.gain.setTargetAtTime(this.getUiGain(), now, tau);
      }
    } catch {
      // Ignore
    }
  }

  private createSaturationCurve(amount: number = 11): Float32Array<ArrayBuffer> {
    const samples = 2048;
    const buf = new ArrayBuffer(samples * 4);
    const curve = new Float32Array(buf);
    for (let i = 0; i < samples; i++) {
      const x = (i * 2) / samples - 1;
      const y = Math.tanh(x * (1 + amount * 0.14));
      curve[i] = Math.max(-1, Math.min(1, y + 0.03 * x * x * Math.sign(x + 0.1)));
    }
    return curve;
  }

  private ensureNoiseBuffer(ctx: AudioContext): AudioBuffer {
    if (this.noiseBuffer && this.noiseBuffer.sampleRate === ctx.sampleRate) {
      return this.noiseBuffer;
    }
    const len = ctx.sampleRate * 2;
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const ch = buf.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0;
    for (let i = 0; i < len; i++) {
      const w = Math.random() * 2 - 1;
      b0 = 0.997 * b0 + w * 0.029;
      b1 = 0.985 * b1 + w * 0.032;
      b2 = 0.950 * b2 + w * 0.048;
      ch[i] = Math.max(-1, Math.min(1, (b0 + b1 + b2 + w * 0.14) * 1.35));
    }
    this.noiseBuffer = buf;
    return buf;
  }

  private getAudioContext(): AudioContext | null {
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
    if (this.ctx && !this.uiMasterGain) {
      try {
        this.uiMasterGain = this.ctx.createGain();
        this.uiMasterGain.gain.setValueAtTime(this.getUiGain(), this.ctx.currentTime);
        this.uiMasterGain.connect(this.ctx.destination);
      } catch {
        // Ignore
      }
    }
    return this.ctx;
  }

  public unlockContext() {
    this.getAudioContext();
  }

  private applyBrandProfileToNodes(prof: BrandAcousticProfile) {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const wave = getEnginePeriodicWave(this.ctx, prof.architecture);

    if (this.oscBankA) this.oscBankA.setPeriodicWave(wave);
    if (this.oscBankB) this.oscBankB.setPeriodicWave(wave);
    if (this.bankBGain) this.bankBGain.gain.setTargetAtTime(prof.bankMix, now, 0.04);
    if (this.subGain) this.subGain.gain.setTargetAtTime(prof.isEv ? 0.14 : 0.34, now, 0.04);

    if (this.engineFilter) {
      this.engineFilter.Q.setTargetAtTime(prof.lowpassQ, now, 0.04);
    }
    if (this.exhaustShaper) {
      this.exhaustShaper.curve = this.createSaturationCurve(prof.saturationDrive);
    }
    if (this.chestFilter) {
      this.chestFilter.frequency.setTargetAtTime(prof.chestHz, now, 0.04);
      this.chestFilter.gain.setTargetAtTime(prof.chestGainDb, now, 0.04);
    }
    if (this.headerFormant) {
      this.headerFormant.frequency.setTargetAtTime(prof.formantHz, now, 0.04);
      this.headerFormant.Q.setTargetAtTime(prof.formantQ, now, 0.04);
      this.headerFormant.gain.setTargetAtTime(prof.formantGainDb, now, 0.04);
    }
  }

  public init() {
    if (this.isInitialized) return;
    const ctx = this.getAudioContext();
    if (!ctx) return;

    try {
      const now = ctx.currentTime;
      const prof = this.activeProfile;
      this.activeProfileKey = `${prof.brandKey}:${prof.architecture}`;

      this.compressor = ctx.createDynamicsCompressor();
      this.compressor.threshold.setValueAtTime(-16, now);
      this.compressor.knee.setValueAtTime(18, now);
      this.compressor.ratio.setValueAtTime(3.5, now);

      this.masterGain = ctx.createGain();
      this.masterGain.gain.setValueAtTime(this.getEffectiveGain(), now);
      this.compressor.connect(this.masterGain);
      this.masterGain.connect(ctx.destination);

      this.engineBus = ctx.createGain();
      this.engineBus.gain.setValueAtTime(0.75, now);
      this.engineBus.connect(this.compressor);

      this.shiftBus = ctx.createGain();
      this.shiftBus.gain.setValueAtTime(0.9, now);
      this.shiftBus.connect(this.compressor);

      this.crowdBus = ctx.createGain();
      this.crowdBus.gain.setValueAtTime(0.28, now);
      this.crowdBus.connect(this.compressor);

      // Muffler + Header Acoustic Chain
      this.engineFilter = ctx.createBiquadFilter();
      this.engineFilter.type = "lowpass";
      this.engineFilter.frequency.setValueAtTime(prof.lowpassIdleHz, now);
      this.engineFilter.Q.setValueAtTime(prof.lowpassQ, now);

      this.exhaustShaper = ctx.createWaveShaper();
      this.exhaustShaper.curve = this.createSaturationCurve(prof.saturationDrive);
      this.exhaustShaper.oversample = "2x";

      this.chestFilter = ctx.createBiquadFilter();
      this.chestFilter.type = "peaking";
      this.chestFilter.frequency.setValueAtTime(prof.chestHz, now);
      this.chestFilter.Q.setValueAtTime(1.15, now);
      this.chestFilter.gain.setValueAtTime(prof.chestGainDb, now);

      this.headerFormant = ctx.createBiquadFilter();
      this.headerFormant.type = "peaking";
      this.headerFormant.frequency.setValueAtTime(prof.formantHz, now);
      this.headerFormant.Q.setValueAtTime(prof.formantQ, now);
      this.headerFormant.gain.setValueAtTime(prof.formantGainDb, now);

      this.shiftCutGain = ctx.createGain();
      this.shiftCutGain.gain.setValueAtTime(1.0, now);

      this.engineGain = ctx.createGain();
      this.engineGain.gain.setValueAtTime(0.32, now);

      // Dual-Bank PeriodicWave Oscillators
      const wave = getEnginePeriodicWave(ctx, prof.architecture);
      this.oscBankA = ctx.createOscillator();
      this.oscBankA.setPeriodicWave(wave);

      this.oscBankB = ctx.createOscillator();
      this.oscBankB.setPeriodicWave(wave);
      this.bankBGain = ctx.createGain();
      this.bankBGain.gain.setValueAtTime(prof.bankMix, now);

      this.oscSub = ctx.createOscillator();
      this.oscSub.type = "sine";
      this.subGain = ctx.createGain();
      this.subGain.gain.setValueAtTime(prof.isEv ? 0.14 : 0.34, now);

      // Firing Lope LFO
      this.lopeOsc = ctx.createOscillator();
      this.lopeOsc.type = "sine";
      this.lopeOsc.frequency.setValueAtTime(7.5, now);
      this.lopeGain = ctx.createGain();
      this.lopeGain.gain.setValueAtTime(0, now);
      this.lopeOsc.connect(this.lopeGain);
      this.lopeGain.connect(this.engineFilter.frequency);

      // Turbulent Exhaust & Intake Airflow Noise
      const noiseBuf = this.ensureNoiseBuffer(ctx);
      this.noiseSource = ctx.createBufferSource();
      this.noiseSource.buffer = noiseBuf;
      this.noiseSource.loop = true;

      this.exhaustAirFilter = ctx.createBiquadFilter();
      this.exhaustAirFilter.type = "bandpass";
      this.exhaustAirFilter.frequency.setValueAtTime(180, now);
      this.exhaustAirFilter.Q.setValueAtTime(0.9, now);
      this.exhaustAirGain = ctx.createGain();
      this.exhaustAirGain.gain.setValueAtTime(0.05, now);

      this.intakeFilter = ctx.createBiquadFilter();
      this.intakeFilter.type = "bandpass";
      this.intakeFilter.frequency.setValueAtTime(950, now);
      this.intakeFilter.Q.setValueAtTime(1.2, now);
      this.intakeGain = ctx.createGain();
      this.intakeGain.gain.setValueAtTime(0.03, now);

      this.turboAirFilter = ctx.createBiquadFilter();
      this.turboAirFilter.type = "bandpass";
      this.turboAirFilter.frequency.setValueAtTime(2400, now);
      this.turboAirFilter.Q.setValueAtTime(4.0, now);
      this.turboAirGain = ctx.createGain();
      this.turboAirGain.gain.setValueAtTime(0, now);

      this.gearWhineOsc = ctx.createOscillator();
      this.gearWhineOsc.type = "triangle";
      this.gearWhineGain = ctx.createGain();
      this.gearWhineGain.gain.setValueAtTime(0, now);

      this.blowerOsc = ctx.createOscillator();
      this.blowerOsc.type = "triangle";
      this.blowerGain = ctx.createGain();
      this.blowerGain.gain.setValueAtTime(0, now);

      this.oscBankA.connect(this.engineFilter);
      this.oscBankB.connect(this.bankBGain);
      this.bankBGain.connect(this.engineFilter);
      this.oscSub.connect(this.subGain);
      this.subGain.connect(this.engineFilter);

      this.noiseSource.connect(this.exhaustAirFilter);
      this.exhaustAirFilter.connect(this.exhaustAirGain);
      this.exhaustAirGain.connect(this.engineFilter);

      this.engineFilter.connect(this.exhaustShaper);
      this.exhaustShaper.connect(this.chestFilter);
      this.chestFilter.connect(this.headerFormant);
      this.headerFormant.connect(this.shiftCutGain);
      this.shiftCutGain.connect(this.engineGain);
      this.engineGain.connect(this.engineBus);

      this.noiseSource.connect(this.intakeFilter);
      this.intakeFilter.connect(this.intakeGain);
      this.intakeGain.connect(this.engineBus);

      this.noiseSource.connect(this.turboAirFilter);
      this.turboAirFilter.connect(this.turboAirGain);
      this.turboAirGain.connect(this.engineBus);

      this.gearWhineOsc.connect(this.gearWhineGain);
      this.gearWhineGain.connect(this.engineBus);

      this.blowerOsc.connect(this.blowerGain);
      this.blowerGain.connect(this.engineBus);

      this.oscBankA.start(now);
      this.oscBankB.start(now);
      this.oscSub.start(now);
      this.lopeOsc.start(now);
      this.noiseSource.start(now);
      this.gearWhineOsc.start(now);
      this.blowerOsc.start(now);

      this.initCrowdAmbiance(ctx);

      this.isInitialized = true;
      this.applyMasterGain(true);
      this.startParamLoop();
    } catch {
      // Audio operation error safely handled
    }
  }

  private initCrowdAmbiance(ctx: AudioContext) {
    try {
      const sampleRate = ctx.sampleRate;
      const bufferLength = sampleRate * 5;
      const buffer = ctx.createBuffer(2, bufferLength, sampleRate);
      const left = buffer.getChannelData(0);
      const right = buffer.getChannelData(1);

      let b0L = 0, b1L = 0, b2L = 0, b3L = 0, b4L = 0, b5L = 0, b6L = 0;
      let b0R = 0, b1R = 0, b2R = 0, b3R = 0, b4R = 0, b5R = 0, b6R = 0;

      for (let i = 0; i < bufferLength; i++) {
        const whiteL = Math.random() * 2 - 1;
        b0L = 0.99886 * b0L + whiteL * 0.0555179;
        b1L = 0.99332 * b1L + whiteL * 0.0750759;
        b2L = 0.96900 * b2L + whiteL * 0.1538520;
        b3L = 0.86650 * b3L + whiteL * 0.3104856;
        b4L = 0.55000 * b4L + whiteL * 0.5329522;
        b5L = -0.7616 * b5L - whiteL * 0.0168980;
        left[i] = (b0L + b1L + b2L + b3L + b4L + b5L + b6L + whiteL * 0.5362) * 0.055;
        b6L = whiteL * 0.115926;

        const whiteR = Math.random() * 2 - 1;
        b0R = 0.99886 * b0R + whiteR * 0.0555179;
        b1R = 0.99332 * b1R + whiteR * 0.0750759;
        b2R = 0.96900 * b2R + whiteR * 0.1538520;
        b3R = 0.86650 * b3R + whiteR * 0.3104856;
        b4R = 0.55000 * b4R + whiteR * 0.5329522;
        b5R = -0.7616 * b5R - whiteR * 0.0168980;
        right[i] = (b0R + b1R + b2R + b3R + b4R + b5R + b6R + whiteR * 0.5362) * 0.055;
        b6R = whiteR * 0.115926;
      }

      this.crowdSource = ctx.createBufferSource();
      this.crowdSource.buffer = buffer;
      this.crowdSource.loop = true;

      this.crowdFilter = ctx.createBiquadFilter();
      this.crowdFilter.type = "bandpass";
      this.crowdFilter.frequency.setValueAtTime(720, ctx.currentTime);
      this.crowdFilter.Q.setValueAtTime(1.5, ctx.currentTime);

      this.crowdGain = ctx.createGain();
      this.crowdGain.gain.setValueAtTime(0.22, ctx.currentTime);

      this.crowdSwellGain = ctx.createGain();
      this.crowdSwellGain.gain.setValueAtTime(1.0, ctx.currentTime);

      this.crowdSource.connect(this.crowdFilter);
      this.crowdFilter.connect(this.crowdGain);
      this.crowdGain.connect(this.crowdSwellGain);
      if (this.crowdBus) {
        this.crowdSwellGain.connect(this.crowdBus);
      }

      this.crowdSource.start();
    } catch {
      // Crowd audio setup error safely caught
    }
  }

  private startParamLoop() {
    const update = () => {
      if (this.isPlaying && this.ctx && this.ctx.state === "running") {
        const prof = this.activeProfile;
        this.currentRpm += (this.targetRpm - this.currentRpm) * prof.revResponsiveness;

        const now = this.ctx.currentTime;
        const rpmRatio = Math.min(
          1,
          Math.max(0, (this.currentRpm - prof.idleRpm) / Math.max(1000, prof.redlineRpm - prof.idleRpm))
        );
        const speedNorm = Math.min(1, this.currentSpeedMph / 210);

        const crankFreq = prof.isEv
          ? 70 + (this.currentRpm / Math.max(1000, prof.redlineRpm)) * 560
          : Math.max(4, (this.currentRpm / 60) * prof.crankOrderMult);

        if (this.oscBankA && this.oscBankB && this.oscSub && this.engineFilter) {
          this.oscBankA.frequency.setTargetAtTime(crankFreq, now, 0.018);
          this.oscBankB.frequency.setTargetAtTime(crankFreq * prof.bankRatio, now, 0.018);
          this.oscSub.frequency.setTargetAtTime(
            prof.isEv ? crankFreq * 0.5 : crankFreq * 2.0,
            now,
            0.018
          );

          const loadFactor = 0.78 + speedNorm * 0.35;
          const cutoff = Math.min(
            6400,
            (prof.lowpassIdleHz + rpmRatio * (prof.lowpassMaxHz - prof.lowpassIdleHz)) * loadFactor
          );
          this.engineFilter.frequency.setTargetAtTime(cutoff, now, 0.022);

          if (this.lopeOsc && this.lopeGain) {
            if (!prof.isEv && prof.lopeDepth > 0 && prof.lopeOrder > 0) {
              const lopeHz = Math.max(4, (this.currentRpm / 60) * prof.lopeOrder);
              const lopeFade = Math.max(0.15, 1.0 - rpmRatio * 0.82);
              this.lopeOsc.frequency.setTargetAtTime(lopeHz, now, 0.025);
              this.lopeGain.gain.setTargetAtTime(cutoff * prof.lopeDepth * lopeFade * 0.52, now, 0.025);
            } else {
              this.lopeGain.gain.setTargetAtTime(0, now, 0.03);
            }
          }
        }

        if (this.exhaustAirFilter && this.exhaustAirGain) {
          this.exhaustAirFilter.frequency.setTargetAtTime(140 + rpmRatio * 460, now, 0.025);
          this.exhaustAirGain.gain.setTargetAtTime(
            prof.exhaustNoiseGain * (0.45 + rpmRatio * 0.85),
            now,
            0.025
          );
        }

        if (this.intakeFilter && this.intakeGain) {
          this.intakeFilter.frequency.setTargetAtTime(750 + rpmRatio * 2300, now, 0.025);
          this.intakeGain.gain.setTargetAtTime(
            prof.intakeNoiseGain * (0.28 + rpmRatio * 0.92),
            now,
            0.025
          );
        }

        if (this.turboAirFilter && this.turboAirGain) {
          if (prof.hasTurbo && prof.turboAirGain > 0) {
            const spoolNorm = Math.max(0, (this.currentRpm - 2400) / Math.max(1000, prof.redlineRpm - 2400));
            this.turboAirFilter.frequency.setTargetAtTime(2100 + spoolNorm * 2700, now, 0.03);
            this.turboAirGain.gain.setTargetAtTime(prof.turboAirGain * spoolNorm, now, 0.03);
          } else {
            this.turboAirGain.gain.setTargetAtTime(0, now, 0.04);
          }
        }

        if (this.gearWhineOsc && this.gearWhineGain) {
          if (prof.gearWhineGain > 0) {
            const whineHz = prof.isEv ? 360 + this.currentRpm * 0.14 : 420 + this.currentRpm * 0.19;
            this.gearWhineOsc.frequency.setTargetAtTime(whineHz, now, 0.02);
            this.gearWhineGain.gain.setTargetAtTime(
              prof.gearWhineGain * (0.15 + rpmRatio * 0.95),
              now,
              0.03
            );
          } else {
            this.gearWhineGain.gain.setTargetAtTime(0, now, 0.04);
          }
        }

        if (this.blowerOsc && this.blowerGain) {
          if (prof.hasSupercharger && prof.blowerGain > 0) {
            const scFreq = 980 + this.currentRpm * 0.72;
            const scNorm = Math.max(0, (this.currentRpm - 1100) / Math.max(1000, prof.redlineRpm - 1100));
            this.blowerOsc.frequency.setTargetAtTime(scFreq, now, 0.02);
            this.blowerGain.gain.setTargetAtTime(prof.blowerGain * scNorm, now, 0.03);
          } else {
            this.blowerGain.gain.setTargetAtTime(0, now, 0.04);
          }
        }
      }

      this.animFrameId = requestAnimationFrame(update);
    };

    this.animFrameId = requestAnimationFrame(update);
  }

  public updateRaceTelemetry(telemetry: RaceAudioTelemetry) {
    if (!this.isPlaying) return;
    if (!this.isInitialized) {
      this.init();
    }
    if (!this.ctx || this.ctx.state !== "running") return;

    const { speedMph, progress, cameraMode, engineType, manufacturer, model } = telemetry;
    this.currentSpeedMph = speedMph;

    const nextProf = resolveBrandAcousticProfile(engineType, manufacturer, model);
    const nextKey = `${nextProf.brandKey}:${nextProf.architecture}`;
    if (nextKey !== this.activeProfileKey) {
      this.activeProfileKey = nextKey;
      this.activeProfile = nextProf;
      this.applyBrandProfileToNodes(nextProf);
    }

    // 1. Determine Current Gear from Speed
    let determinedGear = 1;
    for (const g of this.gearThresholds) {
      if (speedMph >= g.minMph) {
        determinedGear = g.gear;
      }
    }

    // 2. Detect Upshift or Downshift (EVs are direct-drive, no dog-box shifts)
    const now = performance.now();
    if (!nextProf.isEv && determinedGear !== this.currentGear && now - this.lastGearShiftTime > 580) {
      const isUpshift = determinedGear > this.currentGear;
      this.currentGear = determinedGear;
      this.lastGearShiftTime = now;

      if (isUpshift) {
        this.triggerGearShift(speedMph);
      } else {
        this.triggerDownshiftBlip();
      }
    }

    // 3. Compute Engine RPM scaled to brand redline & gear ratio
    if (nextProf.isEv) {
      const evRatio = Math.min(1, Math.max(0, speedMph / 250));
      this.targetRpm = evRatio * nextProf.redlineRpm;
    } else {
      const currentGearConfig = this.gearThresholds[this.currentGear - 1] || this.gearThresholds[0];
      const gearSpan = Math.max(1, currentGearConfig.maxMph - currentGearConfig.minMph);
      const speedRatio = Math.min(1, Math.max(0, (speedMph - currentGearConfig.minMph) / gearSpan));
      const scaleMax = nextProf.redlineRpm / 8600;
      const gMin = Math.max(nextProf.idleRpm, currentGearConfig.minRpm * scaleMax);
      const gMax = nextProf.redlineRpm * 0.98;
      this.targetRpm = gMin + speedRatio * Math.max(500, gMax - gMin);
    }

    // 4. Modulate Volume & Acoustics based on Camera View
    if (this.engineGain) {
      let camGain = 0.30;
      if (cameraMode === "cockpit") camGain = 0.44;
      else if (cameraMode === "chase") camGain = 0.35;
      else if (cameraMode === "trackside") camGain = 0.24;
      else if (cameraMode === "drone") camGain = 0.20;
      else if (cameraMode === "tv") camGain = 0.25;

      this.engineGain.gain.setTargetAtTime(camGain, this.ctx.currentTime, 0.05);
    }

    // 5. Dynamic Crowd Swell (Near Grandstand & Start/Finish straight)
    if (this.crowdSwellGain) {
      const distFromStartLine = Math.min(Math.abs(progress - 0.0), Math.abs(progress - 1.0));
      const swellFactor = distFromStartLine < 0.12 ? 1.0 + (1.0 - distFromStartLine / 0.12) * 1.6 : 1.0;
      this.crowdSwellGain.gain.setTargetAtTime(swellFactor, this.ctx.currentTime, 0.06);
    }

    this.lastProgress = progress;
  }

  private isAudioSilent(): boolean {
    return this.isGlobalMuted || this.isLocalMuted || this.globalVolume <= 0.005;
  }

  /**
   * Sequential dog-box torque-cut upshift + mechanical actuator thump + turbo air flutter (if turbo)
   */
  public triggerGearShift(speedMph: number) {
    if (!this.ctx || this.ctx.state !== "running" || this.isAudioSilent()) return;

    try {
      const now = this.ctx.currentTime;
      const prof = this.activeProfile;
      if (prof.isEv) return;

      // Brief ignition-cut torque dip for realistic upshift gap
      if (this.shiftCutGain) {
        this.shiftCutGain.gain.cancelScheduledValues(now);
        this.shiftCutGain.gain.setValueAtTime(1.0, now);
        this.shiftCutGain.gain.linearRampToValueAtTime(0.42, now + 0.018);
        this.shiftCutGain.gain.linearRampToValueAtTime(1.0, now + 0.085);
      }

      // Tailpipe ignition-cut pressure thump
      const popOsc = this.ctx.createOscillator();
      const popGain = this.ctx.createGain();
      popOsc.type = "triangle";
      const baseThump = Math.max(55, prof.cracklePitchHz || 92);
      popOsc.frequency.setValueAtTime(baseThump + Math.random() * 25, now);
      popOsc.frequency.exponentialRampToValueAtTime(36, now + 0.075);

      popGain.gain.setValueAtTime(0.28, now);
      popGain.gain.exponentialRampToValueAtTime(0.001, now + 0.085);

      popOsc.connect(popGain);
      if (this.shiftBus) popGain.connect(this.shiftBus);
      popOsc.start(now);
      popOsc.stop(now + 0.09);

      // Pneumatic/sequential dog-ring mechanical engagement thud
      const clack = this.ctx.createOscillator();
      const clackGain = this.ctx.createGain();
      clack.type = "sine";
      clack.frequency.setValueAtTime(620, now);
      clack.frequency.exponentialRampToValueAtTime(180, now + 0.032);
      clackGain.gain.setValueAtTime(0.11, now);
      clackGain.gain.exponentialRampToValueAtTime(0.001, now + 0.036);
      clack.connect(clackGain);
      if (this.shiftBus) clackGain.connect(this.shiftBus);
      clack.start(now);
      clack.stop(now + 0.04);

      // Wastegate BOV Air Release (only on turbocharged setups)
      if (prof.hasTurbo) {
        const duration = 0.25;
        const bufferSize = Math.floor(this.ctx.sampleRate * duration);
        const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) {
          const t = i / this.ctx.sampleRate;
          const flutter = 0.55 + 0.45 * Math.sin(t * 76);
          data[i] = (Math.random() * 2 - 1) * flutter * Math.exp(-i / (bufferSize * 0.34));
        }

        const bov = this.ctx.createBufferSource();
        bov.buffer = buffer;

        const bovFilter = this.ctx.createBiquadFilter();
        bovFilter.type = "bandpass";
        bovFilter.frequency.setValueAtTime(3100 + speedMph * 3, now);
        bovFilter.frequency.exponentialRampToValueAtTime(1350, now + duration);
        bovFilter.Q.setValueAtTime(3.4, now);

        const bovGain = this.ctx.createGain();
        bovGain.gain.setValueAtTime(0.19, now);
        bovGain.gain.exponentialRampToValueAtTime(0.001, now + duration);

        bov.connect(bovFilter);
        bovFilter.connect(bovGain);
        if (this.shiftBus) bovGain.connect(this.shiftBus);
        bov.start(now);
      }

      this.currentRpm = Math.max(4400, this.currentRpm * 0.72);
    } catch {
      // Ignore audio glitch
    }
  }

  /**
   * Rev-matching downshift blip with realistic muffler overrun crackles
   */
  public triggerDownshiftBlip() {
    if (!this.ctx || this.ctx.state !== "running" || this.isAudioSilent()) return;

    try {
      const prof = this.activeProfile;
      if (prof.isEv) return;

      this.currentRpm = Math.min(prof.redlineRpm * 0.92, this.currentRpm + 1750);
      const noiseBuf = this.ensureNoiseBuffer(this.ctx);

      for (let i = 0; i < 3; i++) {
        setTimeout(() => {
          if (!this.ctx || this.ctx.state !== "running" || this.isAudioSilent()) return;
          const now = this.ctx.currentTime;

          const nSrc = this.ctx.createBufferSource();
          nSrc.buffer = noiseBuf;
          const nFilter = this.ctx.createBiquadFilter();
          nFilter.type = "bandpass";
          nFilter.frequency.setValueAtTime(480 + Math.random() * 540, now);
          nFilter.Q.setValueAtTime(1.4, now);
          const nGain = this.ctx.createGain();
          nGain.gain.setValueAtTime(0.18, now);
          nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.062);

          nSrc.connect(nFilter);
          nFilter.connect(nGain);
          if (this.shiftBus) nGain.connect(this.shiftBus);
          nSrc.start(now);
          nSrc.stop(now + 0.068);

          const crackleOsc = this.ctx.createOscillator();
          const crackleGain = this.ctx.createGain();
          crackleOsc.type = "triangle";
          const basePitch = Math.max(55, prof.cracklePitchHz || 92);
          crackleOsc.frequency.setValueAtTime(basePitch + Math.random() * 48, now);
          crackleOsc.frequency.exponentialRampToValueAtTime(34, now + 0.06);

          crackleGain.gain.setValueAtTime(0.16, now);
          crackleGain.gain.exponentialRampToValueAtTime(0.001, now + 0.065);

          crackleOsc.connect(crackleGain);
          if (this.shiftBus) crackleGain.connect(this.shiftBus);
          crackleOsc.start(now);
          crackleOsc.stop(now + 0.07);
        }, i * 62 + Math.random() * 24);
      }
    } catch {
      // Ignore
    }
  }

  /**
   * Grounded pit-wall lap completion telemetry chime + grandstand crowd cheer swell
   */
  public triggerLapFanfare() {
    const ctx = this.getAudioContext();
    if (!ctx || ctx.state !== "running" || this.isAudioSilent()) return;

    try {
      const now = ctx.currentTime;
      const tones = [587.33, 880]; // Crisp two-tone FIA timing-beam confirmation
      tones.forEach((freq, idx) => {
        const t = now + idx * 0.075;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(freq, t);
        gain.gain.setValueAtTime(0.14, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.24);
        osc.connect(gain);
        if (this.uiMasterGain) gain.connect(this.uiMasterGain);
        else if (this.crowdBus) gain.connect(this.crowdBus);
        osc.start(t);
        osc.stop(t + 0.26);
      });

      if (this.isPlaying && this.crowdSwellGain) {
        this.crowdSwellGain.gain.setTargetAtTime(2.6, now, 0.08);
        this.crowdSwellGain.gain.setTargetAtTime(1.0, now + 1.2, 0.45);
      }
    } catch {
      // Ignore
    }
  }

  /**
   * Guardrail metallic brush / spark graze feedback
   */
  public triggerGuardrailScrape() {
    if (!this.ctx || this.ctx.state !== "running" || this.isAudioSilent()) return;
    try {
      const now = this.ctx.currentTime;
      const len = Math.floor(this.ctx.sampleRate * 0.16);
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        d[i] = (Math.random() * 2 - 1) * Math.exp(-i / (len * 0.4));
      }
      const src = this.ctx.createBufferSource();
      src.buffer = buf;

      const hp = this.ctx.createBiquadFilter();
      hp.type = "bandpass";
      hp.frequency.setValueAtTime(2200, now);
      hp.Q.setValueAtTime(3.0, now);

      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.16, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);

      src.connect(hp);
      hp.connect(gain);
      if (this.shiftBus) gain.connect(this.shiftBus);
      src.start(now);
    } catch {
      // Ignore
    }
  }

  public triggerCountdownBeep(isGo: boolean = false) {
    const ctx = this.getAudioContext();
    if (!ctx || ctx.state !== "running" || this.isAudioSilent()) return;
    try {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(isGo ? 740 : 493.88, now);
      if (isGo) {
        osc.frequency.setValueAtTime(987.77, now + 0.06);
      }
      const dur = isGo ? 0.36 : 0.16;
      gain.gain.setValueAtTime(0.18, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
      osc.connect(gain);
      if (this.uiMasterGain) gain.connect(this.uiMasterGain);
      else if (this.shiftBus) gain.connect(this.shiftBus);
      osc.start(now);
      osc.stop(now + dur + 0.02);
    } catch {
      // Ignore
    }
  }

  public setMuted(muted: boolean) {
    this.isLocalMuted = muted;
    this.applyMasterGain(muted);
    if (!muted && !this.isGlobalMuted) {
      this.getAudioContext();
    }
  }

  public getIsMuted(): boolean {
    return this.isLocalMuted || this.isGlobalMuted;
  }

  public setVolume(vol: number) {
    this.globalVolume = Math.max(0, Math.min(1, vol));
    this.applyMasterGain();
  }

  public getVolume(): number {
    return this.globalVolume;
  }

  public pause() {
    this.isPlaying = false;
    this.applyMasterGain(true);
  }

  public resume() {
    this.isPlaying = true;
    if (!this.isInitialized) {
      this.init();
    }
    this.applyMasterGain();
  }

  public stop() {
    this.isPlaying = false;
    this.applyMasterGain(true);
    if (this.animFrameId) {
      cancelAnimationFrame(this.animFrameId);
      this.animFrameId = null;
    }

    try {
      this.oscBankA?.stop();
      this.oscBankB?.stop();
      this.oscSub?.stop();
      this.lopeOsc?.stop();
      this.noiseSource?.stop();
      this.gearWhineOsc?.stop();
      this.blowerOsc?.stop();
      this.crowdSource?.stop();
    } catch {
      // Ignore
    }

    this.oscBankA = null;
    this.oscBankB = null;
    this.bankBGain = null;
    this.oscSub = null;
    this.subGain = null;
    this.lopeOsc = null;
    this.lopeGain = null;
    this.noiseSource = null;
    this.exhaustAirFilter = null;
    this.exhaustAirGain = null;
    this.intakeFilter = null;
    this.intakeGain = null;
    this.turboAirFilter = null;
    this.turboAirGain = null;
    this.gearWhineOsc = null;
    this.gearWhineGain = null;
    this.blowerOsc = null;
    this.blowerGain = null;
    this.crowdSource = null;
    this.activeProfileKey = "";
    this.currentRpm = 1000;
    this.targetRpm = 1000;
    this.currentSpeedMph = 0;
    this.currentGear = 1;
    this.isInitialized = false;
  }
}

export const race3DAudio = new Race3DAudioEngine();
