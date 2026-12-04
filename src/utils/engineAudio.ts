/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * 
 * TimedCarbon Web Audio Engine Synthesizer
 * Generates authentic engine sounds, turbo spool, blow-off valves,
 * exhaust crackles, rev matching, and tire squeal.
 */

export type EngineType = 
  | "N/A Flat-Six"
  | "Turbo Inline-4"
  | "Twin-Turbo V6"
  | "N/A V8"
  | "Supercharged V8"
  | "Twin-Turbo V8"
  | "High-Revving V10"
  | "Twin-Turbo V10"
  | "N/A V12"
  | "Quad-Rotor Rotary"
  | "Boxer-6 Twin-Turbo"
  | "EV Drivetrain"
  | "Electric Quad-Motor Hyperdrive";

export interface EngineProfileInfo {
  type: EngineType;
  displayName: string;
  category: "Naturally Aspirated" | "Forced Induction" | "Rotary" | "Electric";
  cylinders: string;
  idleRpm: number;
  redlineRpm: number;
  description: string;
  acousticTone: string;
  signatureFeature: string;
  accentColor: string;
}

export const ENGINE_PROFILES: Record<EngineType, EngineProfileInfo> = {
  "Twin-Turbo V6": {
    type: "Twin-Turbo V6",
    displayName: "3.8L Twin-Turbo V6",
    category: "Forced Induction",
    cylinders: "6 Cylinders (60° V)",
    idleRpm: 950,
    redlineRpm: 8200,
    description: "Refined dual-turbo resonance with tight spool response and dual wastegate blow-off chirps.",
    acousticTone: "Deep mechanical growl transitioning into high-velocity turbo scream.",
    signatureFeature: "Dual Blow-Off Valve Chirp & Anti-Lag Crackle",
    accentColor: "#38bdf8"
  },
  "N/A V12": {
    type: "N/A V12",
    displayName: "6.5L Naturally Aspirated V12",
    category: "Naturally Aspirated",
    cylinders: "12 Cylinders (65° V)",
    idleRpm: 1050,
    redlineRpm: 9200,
    description: "Legendary high-revving Italian orchestral acoustic masterpiece with piercing soprano harmonics.",
    acousticTone: "Silky operatic scream that builds to a spine-chilling 9,000+ RPM crescendo.",
    signatureFeature: "High-Frequency Harmonic Resonance & Rapid Decel Crackles",
    accentColor: "#f59e0b"
  },
  "Supercharged V8": {
    type: "Supercharged V8",
    displayName: "6.2L Supercharged HEMI V8",
    category: "Forced Induction",
    cylinders: "8 Cylinders (90° Crossplane)",
    idleRpm: 850,
    redlineRpm: 7200,
    description: "Massive American iron block equipped with a 2.7L Roots blower screaming under boost.",
    acousticTone: "Heavy bass-drum idle thump fused with a terrifying high-pitch supercharger belt whine.",
    signatureFeature: "Roots Blower Whine & Explosive Upshift Cannon Pops",
    accentColor: "#ef4444"
  },
  "Quad-Rotor Rotary": {
    type: "Quad-Rotor Rotary",
    displayName: "2.6L 4-Rotor 26B Wankel",
    category: "Rotary",
    cylinders: "4 Rotors (Triangular)",
    idleRpm: 1200,
    redlineRpm: 10500,
    description: "Iconic 24-hour endurance champion powerplant delivering unmatched high-RPM buzzing shriek.",
    acousticTone: "Rhythmic 'brap-brap-brap' bridgeport idle escalating into an ear-splitting 10,000 RPM bee-swarm howl.",
    signatureFeature: "Bridgeport Idle Brap & 10,500 RPM Shriek",
    accentColor: "#ec4899"
  },
  "High-Revving V10": {
    type: "High-Revving V10",
    displayName: "4.8L Even-Firing N/A V10",
    category: "Naturally Aspirated",
    cylinders: "10 Cylinders (72° V)",
    idleRpm: 1000,
    redlineRpm: 9500,
    description: "Acoustically tuned titanium exhaust manifold echoing vintage Formula 1 glory.",
    acousticTone: "Crisp, metallic, spine-tingling howl with lightning-fast rev climbing speed.",
    signatureFeature: "Acoustic Titanium Chamber Resonance",
    accentColor: "#a855f7"
  },
  "Boxer-6 Twin-Turbo": {
    type: "Boxer-6 Twin-Turbo",
    displayName: "3.7L Twin-Turbo Flat-Six",
    category: "Forced Induction",
    cylinders: "6 Cylinders (180° Opposed)",
    idleRpm: 900,
    redlineRpm: 8000,
    description: "Rear-engine German engineering benchmark with unmistakable offbeat throaty flat-six warble.",
    acousticTone: "Guttural boxer growl packed with heavy low-end torque rumble and variable turbine rush.",
    signatureFeature: "Variable Turbine Spool & Throaty Boxer Roar",
    accentColor: "#10b981"
  },
  "Electric Quad-Motor Hyperdrive": {
    type: "Electric Quad-Motor Hyperdrive",
    displayName: "1,900 HP Quad Inverter Hyperdrive",
    category: "Electric",
    cylinders: "4 Independent Axial Flux Motors",
    idleRpm: 0,
    redlineRpm: 20000,
    description: "Next-generation solid-state electric hypercar powertrain with instant zero-lag torque delivery.",
    acousticTone: "Futuristic multi-harmonic inverter sine whine modulating into a sci-fi warp turbine rush.",
    signatureFeature: "High-Voltage Inverter Whir & Magnetic Warp Whine",
    accentColor: "#00f0ff"
  },
  "Twin-Turbo V8": {
    type: "Twin-Turbo V8",
    displayName: "4.0L Flat-Plane Twin-Turbo V8",
    category: "Forced Induction",
    cylinders: "8 Cylinders (180° Flat-Plane)",
    idleRpm: 950,
    redlineRpm: 8500,
    description: "High-compression European track weapon balancing low-end boost with high-revving flat-plane scream.",
    acousticTone: "Sharp, aggressive, baritone bark punctuated by rapid turbo wastegate releases.",
    signatureFeature: "Flat-Plane Pulse & Symmetrical Boost Surge",
    accentColor: "#f97316"
  },
  "Turbo Inline-4": {
    type: "Turbo Inline-4",
    displayName: "2.0L High-Boost Turbo I4",
    category: "Forced Induction",
    cylinders: "4 Cylinders (Inline)",
    idleRpm: 900,
    redlineRpm: 8000,
    description: "Lightweight rally-spec boosted tuner motor with instantaneous anti-lag response.",
    acousticTone: "Punchy raspy 4-pot buzz with explosive pop-and-bang deceleration mapping.",
    signatureFeature: "Anti-Lag Gunfire Pops & Fluttering Wastegate",
    accentColor: "#84cc16"
  },
  "N/A V8": {
    type: "N/A V8",
    displayName: "5.0L High-Output N/A V8",
    category: "Naturally Aspirated",
    cylinders: "8 Cylinders (Crossplane)",
    idleRpm: 800,
    redlineRpm: 7500,
    description: "Pure analog displacement with deep rumbling crossplane crankshaft firing order.",
    acousticTone: "Rich thunderous low-frequency American muscle bellow.",
    signatureFeature: "Classic Crossplane V8 Rumble & Raw Bass Surge",
    accentColor: "#eab308"
  },
  "Twin-Turbo V10": {
    type: "Twin-Turbo V10",
    displayName: "5.2L Twin-Turbocharged V10",
    category: "Forced Induction",
    cylinders: "10 Cylinders (90° V)",
    idleRpm: 950,
    redlineRpm: 8800,
    description: "Monstrous 1,200+ HP twin-turbo setup combining V10 wail with colossal forced induction pressure.",
    acousticTone: "Fierce predator-like roar mixing ten-cylinder pitch with hurricane-force boost intake.",
    signatureFeature: "Twin Heavy Boost Turbos & High-Pitch Scream",
    accentColor: "#06b6d4"
  },
  "N/A Flat-Six": {
    type: "N/A Flat-Six",
    displayName: "4.0L High-Rev N/A Flat-Six",
    category: "Naturally Aspirated",
    cylinders: "6 Cylinders (Opposed)",
    idleRpm: 950,
    redlineRpm: 9000,
    description: "Pure Motorsport naturally aspirated precision engine revving freely to 9,000 RPM.",
    acousticTone: "Crisp dry metallic race exhaust note that sings at the redline.",
    signatureFeature: "Dry Sump 9,000 RPM Racing Symphony",
    accentColor: "#64748b"
  },
  "EV Drivetrain": {
    type: "EV Drivetrain",
    displayName: "Dual-Motor Electric Drivetrain",
    category: "Electric",
    cylinders: "Dual Permanent Magnet Motors",
    idleRpm: 0,
    redlineRpm: 16000,
    description: "Clean, ultra-responsive dual motor EV powertrain with silent idle and linear electric drive.",
    acousticTone: "Smooth electric inverter whir and regenerative magnetic hum.",
    signatureFeature: "Silent Launch & High-Frequency Inverter Pitch",
    accentColor: "#0284c7"
  }
};

import { getAudioSettings, subscribeAudioSettings } from "./audioSettings";
import {
  BrandAcousticProfile,
  getEnginePeriodicWave,
  resolveBrandAcousticProfile
} from "./brandAudioProfiles";

class EngineAudioSystem {
  private ctx: AudioContext | null = null;
  private isRunning: boolean = false;
  private currentEngine: EngineType = "Twin-Turbo V6";
  private currentManufacturer: string = "";
  private currentModel: string = "";
  private activeProfile: BrandAcousticProfile = resolveBrandAcousticProfile("Twin-Turbo V6");

  private rpm: number = 950;
  private targetRpm: number = 950;
  private throttleLoad: number = 0.08;
  private sfxMuted: boolean = getAudioSettings().sfxMuted;
  private sfxVolume: number = getAudioSettings().sfxVolume;
  private localMuted: boolean = false;

  // Master Output Bus
  private sfxOutputGain: GainNode | null = null;
  private masterCompressor: DynamicsCompressorNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;

  // Engine Loop Nodes
  private oscBankA: OscillatorNode | null = null;
  private oscBankB: OscillatorNode | null = null;
  private bankBGain: GainNode | null = null;
  private oscSub: OscillatorNode | null = null;
  private subGain: GainNode | null = null;
  private lopeOsc: OscillatorNode | null = null;
  private lopeGain: GainNode | null = null;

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

  private filterNode: BiquadFilterNode | null = null;
  private waveShaper: WaveShaperNode | null = null;
  private chestFilter: BiquadFilterNode | null = null;
  private headerFormant: BiquadFilterNode | null = null;
  private highpassFilter: BiquadFilterNode | null = null;
  private masterGain: GainNode | null = null;

  private animFrameId: number | null = null;

  constructor() {
    subscribeAudioSettings((settings) => {
      this.sfxMuted = settings.sfxMuted;
      this.sfxVolume = settings.sfxVolume;
      this.syncOutputGain();
    });
  }

  private getEffectiveSfxGain(): number {
    if (this.sfxMuted || this.localMuted) return 0;
    return Math.pow(this.sfxVolume, 1.15);
  }

  private syncOutputGain() {
    if (!this.ctx || !this.sfxOutputGain) return;
    try {
      const now = this.ctx.currentTime;
      this.sfxOutputGain.gain.cancelScheduledValues(now);
      this.sfxOutputGain.gain.setTargetAtTime(this.getEffectiveSfxGain(), now, 0.025);
    } catch {
      // Ignore
    }
  }

  private createSaturationCurve(amount: number = 11): Float32Array<ArrayBuffer> {
    const samples = 2048;
    const buffer = new ArrayBuffer(samples * 4);
    const curve = new Float32Array(buffer);
    for (let i = 0; i < samples; ++i) {
      const x = (i * 2) / samples - 1;
      // Soft asymmetric tanh-like combustion compression (no harsh digital clipping)
      const shaped = Math.tanh(x * (1 + amount * 0.14));
      curve[i] = Math.max(-1, Math.min(1, shaped + 0.035 * x * x * Math.sign(x + 0.1)));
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
    // Warm pink/brown-tinted airflow turbulence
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

  private initCtx(): AudioContext | null {
    try {
      if (!this.ctx) {
        const AudioContextClass =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (AudioContextClass) {
          this.ctx = new AudioContextClass();
        }
      }
      if (this.ctx && this.ctx.state === "suspended") {
        this.ctx.resume().catch(() => {});
      }
      if (this.ctx && !this.sfxOutputGain) {
        const now = this.ctx.currentTime;
        this.masterCompressor = this.ctx.createDynamicsCompressor();
        this.masterCompressor.threshold.setValueAtTime(-16, now);
        this.masterCompressor.knee.setValueAtTime(18, now);
        this.masterCompressor.ratio.setValueAtTime(3.5, now);

        this.sfxOutputGain = this.ctx.createGain();
        this.sfxOutputGain.gain.setValueAtTime(this.getEffectiveSfxGain(), now);

        this.masterCompressor.connect(this.sfxOutputGain);
        this.sfxOutputGain.connect(this.ctx.destination);
      }
      return this.ctx;
    } catch {
      return null;
    }
  }

  private getDest(): AudioNode | null {
    const ctx = this.initCtx();
    if (!ctx) return null;
    return this.masterCompressor || this.sfxOutputGain || ctx.destination;
  }

  public startEngine(
    engineType: EngineType = "Twin-Turbo V6",
    manufacturer?: string,
    model?: string
  ) {
    try {
      const ctx = this.initCtx();
      const dest = this.getDest();
      if (!ctx || !dest) return;

      this.stopEngine();
      this.currentEngine = engineType;
      this.currentManufacturer = manufacturer || "";
      this.currentModel = model || "";
      this.activeProfile = resolveBrandAcousticProfile(engineType, manufacturer, model);
      this.isRunning = true;

      const prof = this.activeProfile;
      this.rpm = prof.idleRpm;
      this.targetRpm = prof.idleRpm;
      this.throttleLoad = 0.08;

      const now = ctx.currentTime;

      // Engine Master Bus
      this.masterGain = ctx.createGain();
      this.masterGain.gain.setValueAtTime(0.32, now);

      // Muffler & Exhaust Acoustic Chain
      this.filterNode = ctx.createBiquadFilter();
      this.filterNode.type = "lowpass";
      this.filterNode.frequency.setValueAtTime(prof.lowpassIdleHz, now);
      this.filterNode.Q.setValueAtTime(prof.lowpassQ, now);

      this.waveShaper = ctx.createWaveShaper();
      this.waveShaper.curve = this.createSaturationCurve(prof.saturationDrive);
      this.waveShaper.oversample = "2x";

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

      this.highpassFilter = ctx.createBiquadFilter();
      this.highpassFilter.type = "highpass";
      this.highpassFilter.frequency.setValueAtTime(prof.isEv ? 65 : 32, now);

      // Firing-Order PeriodicWave Dual-Bank Oscillators
      const periodicWave = getEnginePeriodicWave(ctx, prof.architecture);
      this.oscBankA = ctx.createOscillator();
      this.oscBankA.setPeriodicWave(periodicWave);

      this.oscBankB = ctx.createOscillator();
      this.oscBankB.setPeriodicWave(periodicWave);
      this.bankBGain = ctx.createGain();
      this.bankBGain.gain.setValueAtTime(prof.bankMix, now);

      this.oscSub = ctx.createOscillator();
      this.oscSub.type = "sine";
      this.subGain = ctx.createGain();
      this.subGain.gain.setValueAtTime(prof.isEv ? 0.14 : 0.34, now);

      this.oscBankA.connect(this.filterNode);
      this.oscBankB.connect(this.bankBGain);
      this.bankBGain.connect(this.filterNode);
      this.oscSub.connect(this.subGain);
      this.subGain.connect(this.filterNode);

      // Cylinder Firing Pulse LFO (organic idle chop / cam lope)
      if (!prof.isEv && prof.lopeDepth > 0 && prof.lopeOrder > 0) {
        this.lopeOsc = ctx.createOscillator();
        this.lopeOsc.type = "sine";
        this.lopeOsc.frequency.setValueAtTime(7.5, now);
        this.lopeGain = ctx.createGain();
        this.lopeGain.gain.setValueAtTime(prof.lowpassIdleHz * prof.lopeDepth, now);
        this.lopeOsc.connect(this.lopeGain);
        this.lopeGain.connect(this.filterNode.frequency);
        this.lopeOsc.start(now);
      }

      // Turbulent Exhaust Pressure & Intake Airflow Noise
      const noiseBuf = this.ensureNoiseBuffer(ctx);
      this.noiseSource = ctx.createBufferSource();
      this.noiseSource.buffer = noiseBuf;
      this.noiseSource.loop = true;

      this.exhaustAirFilter = ctx.createBiquadFilter();
      this.exhaustAirFilter.type = "bandpass";
      this.exhaustAirFilter.frequency.setValueAtTime(160, now);
      this.exhaustAirFilter.Q.setValueAtTime(0.9, now);

      this.exhaustAirGain = ctx.createGain();
      this.exhaustAirGain.gain.setValueAtTime(prof.exhaustNoiseGain * 0.45, now);

      this.noiseSource.connect(this.exhaustAirFilter);
      this.exhaustAirFilter.connect(this.exhaustAirGain);
      this.exhaustAirGain.connect(this.filterNode);

      this.intakeFilter = ctx.createBiquadFilter();
      this.intakeFilter.type = "bandpass";
      this.intakeFilter.frequency.setValueAtTime(920, now);
      this.intakeFilter.Q.setValueAtTime(1.25, now);

      this.intakeGain = ctx.createGain();
      this.intakeGain.gain.setValueAtTime(prof.intakeNoiseGain * 0.3, now);

      this.noiseSource.connect(this.intakeFilter);
      this.intakeFilter.connect(this.intakeGain);
      this.intakeGain.connect(this.masterGain);

      // Turbocharger Pressurized Air Spool (filtered air rush, not pure sine whistle)
      if (prof.hasTurbo && prof.turboAirGain > 0) {
        this.turboAirFilter = ctx.createBiquadFilter();
        this.turboAirFilter.type = "bandpass";
        this.turboAirFilter.frequency.setValueAtTime(2400, now);
        this.turboAirFilter.Q.setValueAtTime(4.2, now);

        this.turboAirGain = ctx.createGain();
        this.turboAirGain.gain.setValueAtTime(0.002, now);

        this.noiseSource.connect(this.turboAirFilter);
        this.turboAirFilter.connect(this.turboAirGain);
        this.turboAirGain.connect(this.masterGain);
      }

      // Straight-Cut Gearbox / EV Planetary Reduction Hum
      if (prof.gearWhineGain > 0) {
        this.gearWhineOsc = ctx.createOscillator();
        this.gearWhineOsc.type = "triangle";
        this.gearWhineGain = ctx.createGain();
        this.gearWhineGain.gain.setValueAtTime(0.002, now);
        this.gearWhineOsc.connect(this.gearWhineGain);
        this.gearWhineGain.connect(this.masterGain);
        this.gearWhineOsc.start(now);
      }

      // Helical Roots Supercharger Belt Whine (Caliber & Supercharged V8s)
      if (prof.hasSupercharger && prof.blowerGain > 0) {
        this.blowerOsc = ctx.createOscillator();
        this.blowerOsc.type = "triangle";
        this.blowerGain = ctx.createGain();
        this.blowerGain.gain.setValueAtTime(0.004, now);
        this.blowerOsc.connect(this.blowerGain);
        this.blowerGain.connect(this.masterGain);
        this.blowerOsc.start(now);
      }

      // Connect Chain -> Saturation -> Chest -> Formant -> Highpass -> Master -> Dest
      if (prof.isEv) {
        this.filterNode.connect(this.chestFilter);
      } else {
        this.filterNode.connect(this.waveShaper);
        this.waveShaper.connect(this.chestFilter);
      }
      this.chestFilter.connect(this.headerFormant);
      this.headerFormant.connect(this.highpassFilter);
      this.highpassFilter.connect(this.masterGain);
      this.masterGain.connect(dest);

      this.oscBankA.start(now);
      this.oscBankB.start(now);
      this.oscSub.start(now);
      this.noiseSource.start(now);

      this.triggerStartup();
      this.updateAudioLoop();
    } catch {
      // Audio operation safely caught
    }
  }

  private triggerStartup() {
    if (!this.ctx || !this.masterGain) return;
    const prof = this.activeProfile;

    if (prof.isEv) {
      this.rpm = 0;
      this.targetRpm = 420;
      setTimeout(() => {
        this.targetRpm = 0;
      }, 360);
      return;
    }

    this.rpm = Math.max(260, prof.idleRpm * 0.45);
    this.targetRpm = Math.min(prof.redlineRpm * 0.44, 2650);
    setTimeout(() => {
      this.targetRpm = prof.idleRpm;
    }, 580);
  }

  public revEngine(target?: number) {
    if (!this.isRunning) {
      this.startEngine(this.currentEngine, this.currentManufacturer, this.currentModel);
    }
    const prof = this.activeProfile;
    const revLimit = target || prof.redlineRpm * 0.92;
    this.targetRpm = revLimit;
    this.throttleLoad = 0.96;

    if (prof.hasTurbo) {
      setTimeout(() => this.playTurboBlowoff(), 340);
    } else if (prof.hasSupercharger) {
      this.playSuperchargerSurge();
    }

    setTimeout(() => {
      this.playExhaustCrackle();
      this.targetRpm = prof.idleRpm;
      this.throttleLoad = 0.08;
    }, 920);
  }

  public updateThrottle(throttleLevel: number) {
    if (!this.isRunning) {
      this.startEngine(this.currentEngine, this.currentManufacturer, this.currentModel);
    }
    const prof = this.activeProfile;
    const clampedThrottle = Math.min(1, Math.max(0, throttleLevel));
    this.throttleLoad = clampedThrottle;
    this.targetRpm = prof.idleRpm + (prof.redlineRpm - prof.idleRpm) * clampedThrottle;
  }

  public playTurboBlowoff() {
    try {
      const ctx = this.initCtx();
      const dest = this.getDest();
      if (!ctx || !dest || ctx.state !== "running") return;

      const now = ctx.currentTime;
      const duration = 0.34;
      const bufferSize = Math.floor(ctx.sampleRate * duration);
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        const t = i / ctx.sampleRate;
        // Realistic turbo compressor surge flutter ("stu-tu-tu")
        const flutterEnv = 0.52 + 0.48 * Math.sin(t * 78);
        data[i] = (Math.random() * 2 - 1) * flutterEnv * Math.exp(-i / (bufferSize * 0.34));
      }

      const noise = ctx.createBufferSource();
      noise.buffer = buffer;

      const noiseFilter = ctx.createBiquadFilter();
      noiseFilter.type = "bandpass";
      noiseFilter.frequency.setValueAtTime(3400, now);
      noiseFilter.frequency.exponentialRampToValueAtTime(1350, now + duration);
      noiseFilter.Q.setValueAtTime(3.6, now);

      const noiseGain = ctx.createGain();
      noiseGain.gain.setValueAtTime(0.24, now);
      noiseGain.gain.exponentialRampToValueAtTime(0.001, now + duration);

      noise.connect(noiseFilter);
      noiseFilter.connect(noiseGain);
      noiseGain.connect(dest);
      noise.start(now);
    } catch {
      // Ignore
    }
  }

  public playSuperchargerSurge() {
    try {
      const ctx = this.initCtx();
      const dest = this.getDest();
      if (!ctx || !dest || ctx.state !== "running") return;

      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = "triangle";
      osc.frequency.setValueAtTime(1250, now);
      osc.frequency.exponentialRampToValueAtTime(3100, now + 0.28);

      const lp = ctx.createBiquadFilter();
      lp.type = "lowpass";
      lp.frequency.setValueAtTime(3600, now);

      gain.gain.setValueAtTime(0.09, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.34);

      osc.connect(lp);
      lp.connect(gain);
      gain.connect(dest);
      osc.start(now);
      osc.stop(now + 0.36);
    } catch {
      // Ignore
    }
  }

  public playExhaustCrackle() {
    try {
      const ctx = this.initCtx();
      const dest = this.getDest();
      if (!ctx || !dest || ctx.state !== "running") return;
      if (this.activeProfile.isEv) return;

      const noiseBuf = this.ensureNoiseBuffer(ctx);
      const prof = this.activeProfile;
      const popsCount =
        prof.architecture === "rotary"
          ? 5
          : prof.brandKey === "hellion" || prof.brandKey === "caliber"
          ? 4
          : Math.floor(Math.random() * 2) + 3;

      for (let i = 0; i < popsCount; i++) {
        const delayMs = i * (prof.architecture === "rotary" ? 46 : 74) + Math.random() * 28;
        setTimeout(() => {
          try {
            if (!this.ctx || this.ctx.state !== "running") return;
            const now = this.ctx.currentTime;
            const targetDest = this.getDest();
            if (!targetDest) return;

            // Unburned fuel detonation crack through muffler
            const nSrc = this.ctx.createBufferSource();
            nSrc.buffer = noiseBuf;

            const nFilter = this.ctx.createBiquadFilter();
            nFilter.type = "bandpass";
            nFilter.frequency.setValueAtTime(520 + Math.random() * 640, now);
            nFilter.Q.setValueAtTime(1.4, now);

            const nGain = this.ctx.createGain();
            nGain.gain.setValueAtTime(0.24, now);
            nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.068);

            nSrc.connect(nFilter);
            nFilter.connect(nGain);
            nGain.connect(targetDest);
            nSrc.start(now);
            nSrc.stop(now + 0.075);

            // Tailpipe pressure thump tuned to brand pitch
            const popOsc = this.ctx.createOscillator();
            const popGain = this.ctx.createGain();
            popOsc.type = "triangle";
            const basePitch = Math.max(55, prof.cracklePitchHz || 90);
            popOsc.frequency.setValueAtTime(basePitch + Math.random() * 45, now);
            popOsc.frequency.exponentialRampToValueAtTime(34, now + 0.065);

            popGain.gain.setValueAtTime(0.18, now);
            popGain.gain.exponentialRampToValueAtTime(0.001, now + 0.072);

            popOsc.connect(popGain);
            popGain.connect(targetDest);
            popOsc.start(now);
            popOsc.stop(now + 0.078);
          } catch {
            // Ignore
          }
        }, delayMs);
      }
    } catch {
      // Ignore
    }
  }

  public playTireSqueal() {
    try {
      const ctx = this.initCtx();
      const dest = this.getDest();
      if (!ctx || !dest || ctx.state !== "running") return;

      const now = ctx.currentTime;
      const noiseBuf = this.ensureNoiseBuffer(ctx);
      const noise = ctx.createBufferSource();
      noise.buffer = noiseBuf;

      const filter1 = ctx.createBiquadFilter();
      filter1.type = "bandpass";
      filter1.frequency.setValueAtTime(1850, now);
      filter1.frequency.linearRampToValueAtTime(2280, now + 0.22);
      filter1.Q.setValueAtTime(9, now);

      const filter2 = ctx.createBiquadFilter();
      filter2.type = "bandpass";
      filter2.frequency.setValueAtTime(2680, now);
      filter2.frequency.linearRampToValueAtTime(3040, now + 0.35);
      filter2.Q.setValueAtTime(10, now);

      const squealGain = ctx.createGain();
      squealGain.gain.setValueAtTime(0.01, now);
      squealGain.gain.linearRampToValueAtTime(0.14, now + 0.05);
      squealGain.gain.exponentialRampToValueAtTime(0.001, now + 0.42);

      noise.connect(filter1);
      noise.connect(filter2);
      filter1.connect(squealGain);
      filter2.connect(squealGain);
      squealGain.connect(dest);

      noise.start(now);
      noise.stop(now + 0.43);
    } catch {
      // Ignore
    }
  }

  public playCountdownBeep(isFinalGo: boolean = false) {
    try {
      const ctx = this.initCtx();
      const dest = this.getDest();
      if (!ctx || !dest) return;

      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      // Grounded FIA starting-gantry relay pulse
      osc.type = "sine";
      if (isFinalGo) {
        osc.frequency.setValueAtTime(740, now);
        osc.frequency.setValueAtTime(987.77, now + 0.06);
        gain.gain.setValueAtTime(0.20, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.38);
        osc.connect(gain);
        gain.connect(dest);
        osc.start(now);
        osc.stop(now + 0.40);
      } else {
        osc.frequency.setValueAtTime(493.88, now);
        gain.gain.setValueAtTime(0.16, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
        osc.connect(gain);
        gain.connect(dest);
        osc.start(now);
        osc.stop(now + 0.17);
      }
    } catch {
      // Ignore
    }
  }

  public playWaterSplash() {
    try {
      const ctx = this.initCtx();
      const dest = this.getDest();
      if (!ctx || !dest) return;

      const now = ctx.currentTime;
      const bufferSize = Math.floor(ctx.sampleRate * 0.28);
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.38));
      }

      const noise = ctx.createBufferSource();
      noise.buffer = buffer;

      const filter = ctx.createBiquadFilter();
      filter.type = "bandpass";
      filter.frequency.setValueAtTime(1350, now);
      filter.frequency.exponentialRampToValueAtTime(340, now + 0.28);
      filter.Q.setValueAtTime(1.4, now);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.24, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);

      noise.connect(filter);
      filter.connect(gain);
      gain.connect(dest);
      noise.start(now);
    } catch {
      // Ignore
    }
  }

  public playNitrousBoost() {
    try {
      const ctx = this.initCtx();
      const dest = this.getDest();
      if (!ctx || !dest || ctx.state !== "running") return;

      const now = ctx.currentTime;
      const noiseBuf = this.ensureNoiseBuffer(ctx);
      const noise = ctx.createBufferSource();
      noise.buffer = noiseBuf;

      // Pressurized nitrous purge + combustion airflow surge
      const bp = ctx.createBiquadFilter();
      bp.type = "bandpass";
      bp.frequency.setValueAtTime(1100, now);
      bp.frequency.exponentialRampToValueAtTime(3900, now + 0.42);
      bp.Q.setValueAtTime(2.2, now);

      const nGain = ctx.createGain();
      nGain.gain.setValueAtTime(0.02, now);
      nGain.gain.linearRampToValueAtTime(0.24, now + 0.06);
      nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.58);

      noise.connect(bp);
      bp.connect(nGain);
      nGain.connect(dest);
      noise.start(now);
      noise.stop(now + 0.60);
    } catch {
      // Ignore
    }
  }

  public playBetPlacedChime() {
    try {
      const ctx = this.initCtx();
      const dest = this.getDest();
      if (!ctx || !dest) return;

      const now = ctx.currentTime;
      const notes = [523.25, 659.25];
      notes.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        const t = now + idx * 0.06;
        osc.type = "sine";
        osc.frequency.setValueAtTime(freq, t);
        gain.gain.setValueAtTime(0.11, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
        osc.connect(gain);
        gain.connect(dest);
        osc.start(t);
        osc.stop(t + 0.15);
      });
    } catch {
      // Ignore
    }
  }

  private updateAudioLoop = () => {
    if (!this.isRunning) return;

    try {
      const prof = this.activeProfile;
      this.rpm += (this.targetRpm - this.rpm) * prof.revResponsiveness;

      if (
        this.ctx &&
        this.ctx.state === "running" &&
        this.oscBankA &&
        this.oscBankB &&
        this.oscSub &&
        this.filterNode
      ) {
        const now = this.ctx.currentTime;
        const normRpm = Math.min(1, Math.max(0, (this.rpm - prof.idleRpm) / Math.max(1000, prof.redlineRpm - prof.idleRpm)));

        const crankFreq = prof.isEv
          ? 70 + (this.rpm / Math.max(1000, prof.redlineRpm)) * 560
          : Math.max(4, (this.rpm / 60) * prof.crankOrderMult);

        this.oscBankA.frequency.setTargetAtTime(crankFreq, now, 0.016);
        this.oscBankB.frequency.setTargetAtTime(crankFreq * prof.bankRatio, now, 0.016);
        this.oscSub.frequency.setTargetAtTime(
          prof.isEv ? crankFreq * 0.5 : crankFreq * 2.0,
          now,
          0.016
        );

        // Natural muffler cutoff opens progressively with RPM and throttle load
        const loadBoost = 0.72 + this.throttleLoad * 0.42;
        const cutoff = Math.min(
          6400,
          (prof.lowpassIdleHz + normRpm * (prof.lowpassMaxHz - prof.lowpassIdleHz)) * loadBoost
        );
        this.filterNode.frequency.setTargetAtTime(cutoff, now, 0.02);

        if (this.lopeOsc && this.lopeGain && !prof.isEv) {
          const lopeHz = Math.max(4, (this.rpm / 60) * prof.lopeOrder);
          const lopeFade = Math.max(0.15, 1.0 - normRpm * 0.82);
          this.lopeOsc.frequency.setTargetAtTime(lopeHz, now, 0.025);
          this.lopeGain.gain.setTargetAtTime(cutoff * prof.lopeDepth * lopeFade * 0.55, now, 0.025);
        }

        if (this.exhaustAirFilter && this.exhaustAirGain) {
          this.exhaustAirFilter.frequency.setTargetAtTime(140 + normRpm * 460, now, 0.025);
          this.exhaustAirGain.gain.setTargetAtTime(
            prof.exhaustNoiseGain * (0.45 + normRpm * 0.85) * loadBoost,
            now,
            0.025
          );
        }

        if (this.intakeFilter && this.intakeGain) {
          this.intakeFilter.frequency.setTargetAtTime(750 + normRpm * 2300, now, 0.025);
          this.intakeGain.gain.setTargetAtTime(
            prof.intakeNoiseGain * (0.25 + normRpm * 0.95) * (0.6 + this.throttleLoad * 0.6),
            now,
            0.025
          );
        }

        if (this.turboAirFilter && this.turboAirGain) {
          const spoolNorm = Math.max(0, (this.rpm - 2200) / Math.max(1000, prof.redlineRpm - 2200));
          this.turboAirFilter.frequency.setTargetAtTime(2100 + spoolNorm * 2800, now, 0.03);
          this.turboAirGain.gain.setTargetAtTime(
            prof.turboAirGain * spoolNorm * (0.5 + this.throttleLoad * 0.7),
            now,
            0.03
          );
        }

        if (this.gearWhineOsc && this.gearWhineGain) {
          const whineHz = prof.isEv ? 360 + this.rpm * 0.14 : 420 + this.rpm * 0.19;
          this.gearWhineOsc.frequency.setTargetAtTime(whineHz, now, 0.02);
          this.gearWhineGain.gain.setTargetAtTime(
            prof.gearWhineGain * (0.15 + normRpm * 0.95),
            now,
            0.025
          );
        }

        if (this.blowerOsc && this.blowerGain) {
          const scFreq = 980 + this.rpm * 0.72;
          const scNorm = Math.max(0, (this.rpm - 1100) / Math.max(1000, prof.redlineRpm - 1100));
          this.blowerOsc.frequency.setTargetAtTime(scFreq, now, 0.02);
          this.blowerGain.gain.setTargetAtTime(
            prof.blowerGain * scNorm * (0.45 + this.throttleLoad * 0.65),
            now,
            0.025
          );
        }
      }
    } catch {
      // Ignore audio calculation glitches
    }

    this.animFrameId = requestAnimationFrame(this.updateAudioLoop);
  };

  public stopEngine() {
    this.isRunning = false;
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
    this.filterNode = null;
    this.waveShaper = null;
    this.chestFilter = null;
    this.headerFormant = null;
    this.highpassFilter = null;
    this.masterGain = null;
  }

  public setMuted(muted: boolean) {
    this.localMuted = muted;
    this.syncOutputGain();
  }

  public getCurrentEngine(): EngineType {
    return this.currentEngine;
  }

  public getRpm(): number {
    return Math.round(this.rpm);
  }

  public isEngineActive(): boolean {
    return this.isRunning;
  }

  public playSfxPreview(engineType: EngineType = "Twin-Turbo V6", manufacturer?: string) {
    const wasRunning = this.isRunning;
    this.startEngine(engineType, manufacturer);
    this.revEngine(this.activeProfile.redlineRpm * 0.9);
    if (!wasRunning) {
      setTimeout(() => {
        this.stopEngine();
      }, 1550);
    }
  }
}

export const engineAudio = new EngineAudioSystem();
