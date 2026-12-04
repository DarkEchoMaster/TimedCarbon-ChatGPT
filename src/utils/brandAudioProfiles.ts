/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Realistic Combustion & EV Acoustic Profiles for Timed Carbon
 * Models firing-order Fourier harmonics (PeriodicWave), dual-bank exhaust phasing,
 * muffler/header formants, mechanical valvetrain/gearbox whine, and airflow turbulence
 * across all 16 vehicle manufacturers and 13 powertrain architectures.
 */

export type EngineArchitecture =
  | "n_a_flat6"
  | "turbo_i4"
  | "tt_v6"
  | "na_v8"
  | "sc_v8"
  | "tt_v8"
  | "na_v10"
  | "tt_v10"
  | "na_v12"
  | "rotary"
  | "boxer_tt"
  | "ev_dual"
  | "ev_quad";

export interface BrandAcousticProfile {
  brandKey: string;
  label: string;
  architecture: EngineArchitecture;
  isEv: boolean;
  hasTurbo: boolean;
  hasSupercharger: boolean;
  idleRpm: number;
  redlineRpm: number;
  /** Multiplier converting RPM/60 -> crank-cycle base Hz for PeriodicWave */
  crankOrderMult: number;
  /** Second exhaust bank detune ratio (1.003 = tight polish, 1.022 = unequal header burble) */
  bankRatio: number;
  /** Gain ratio of second exhaust bank vs primary bank */
  bankMix: number;
  /** Idle/low-RPM combustion chop LFO order (cycles per crank rev) */
  lopeOrder: number;
  /** Depth of combustion pulse modulation at idle (fades out at high RPM) */
  lopeDepth: number;
  /** Muffler/tailpipe bass resonance frequency (Hz) */
  chestHz: number;
  chestGainDb: number;
  /** Exhaust header material formant frequency (Hz) */
  formantHz: number;
  formantQ: number;
  formantGainDb: number;
  /** Base exhaust lowpass cutoff at idle (Hz) and multiplier at redline */
  lowpassIdleHz: number;
  lowpassMaxHz: number;
  lowpassQ: number;
  /** Soft saturation drive amount (6..16) */
  saturationDrive: number;
  /** Exhaust turbulent pressure noise level */
  exhaustNoiseGain: number;
  /** Intake induction air-rush level */
  intakeNoiseGain: number;
  /** Straight-cut sequential transmission whine (0 = street, >0 = GT3 racebox) */
  gearWhineGain: number;
  /** Turbo compressor air-spool level */
  turboAirGain: number;
  /** Supercharger roots-blower harmonic level */
  blowerGain: number;
  /** Throttle/RPM response inertia (higher = lighter flywheel) */
  revResponsiveness: number;
  /** Pitch character of overrun pops/crackles */
  cracklePitchHz: number;
  /** Partial weights for harmonics 1..28 of the crank-cycle PeriodicWave */
  harmonics: number[];
}

function normalizeBrandName(manufacturer?: string): string {
  const m = (manufacturer || "").trim().toLowerCase();
  if (!m) return "";
  if (m.includes("kestrel") || m.includes("apex")) return "kestrel";
  if (m.includes("tetsuo") || m.includes("kurogane") || m.includes("shinobi")) return "tetsuo";
  if (m.includes("vettori") || m.includes("bellini") || m.includes("centurion")) return "vettori";
  if (m.includes("caliber") || m.includes("ironclad") || m.includes("bolt")) return "caliber";
  if (m.includes("kyber") || m.includes("kinetix") || m.includes("spire")) return "kyber";
  if (m.includes("bruckner") || m.includes("zeller") || m.includes("enigma")) return "bruckner";
  if (m.includes("echelon") || m.includes("halcyon") || m.includes("valkyrie")) return "echelon";
  if (m.includes("acheron") || m.includes("vexor") || m.includes("obsidian")) return "acheron";
  if (m.includes("celeris") || m.includes("mirage") || m.includes("specter")) return "celeris";
  if (m.includes("bramwell") || m.includes("sterling") || m.includes("aura") || m.includes("horizon")) return "bramwell";
  if (m.includes("hellion") || m.includes("riot") || m.includes("renegade") || m.includes("outlaw")) return "hellion";
  if (m.includes("mercer") || m.includes("belmont") || m.includes("heirloom")) return "mercer";
  if (m.includes("kaze") || m.includes("scion")) return "kaze";
  if (m.includes("kranz") || m.includes("bmw")) return "kranz";
  if (m.includes("verona") || m.includes("ferrari")) return "verona";
  if (m.includes("hoshino") || m.includes("nissan")) return "hoshino";
  return m;
}

export function resolveArchitecture(engineType?: string): EngineArchitecture {
  const et = (engineType || "").toLowerCase();
  if (et.includes("quad-motor") || et.includes("hyperdrive")) return "ev_quad";
  if (et.includes("ev") || et.includes("electric")) return "ev_dual";
  if (et.includes("rotary")) return "rotary";
  if (et.includes("n/a v12") || et.includes("v12")) return "na_v12";
  if (et.includes("twin-turbo v10")) return "tt_v10";
  if (et.includes("v10")) return "na_v10";
  if (et.includes("supercharged")) return "sc_v8";
  if (et.includes("twin-turbo v8")) return "tt_v8";
  if (et.includes("v8")) return "na_v8";
  if (et.includes("boxer")) return "boxer_tt";
  if (et.includes("flat-six") || et.includes("flat six")) return "n_a_flat6";
  if (et.includes("inline-4") || et.includes("i4")) return "turbo_i4";
  return "tt_v6";
}

// Harmonic spectra indexed by partial number k (1..28), where k=2 equals 1x crankshaft rev.
// 4-stroke cylinder firing harmonics appear at k = cylinderCount (e.g. I4->4, V6->6, V8->8, V10->10, V12->12).
const ARCH_HARMONICS: Record<EngineArchitecture, number[]> = {
  // 4-cyl Turbo: strong 2nd order (k=4,8,12,16) + gritty odd overtones
  turbo_i4: [
    0.18, 0.32, 0.24, 0.95, 0.22, 0.34, 0.18, 0.62, 0.14, 0.20,
    0.11, 0.38, 0.08, 0.12, 0.06, 0.22, 0.05, 0.08, 0.04, 0.12,
    0.03, 0.05, 0.02, 0.06, 0.02, 0.03, 0.01, 0.03
  ],
  // Twin-Turbo V6: warm damped 3rd order (k=6,12,18) with turbo-muffled top end
  tt_v6: [
    0.14, 0.28, 0.35, 0.22, 0.20, 0.96, 0.18, 0.24, 0.34, 0.14,
    0.12, 0.54, 0.09, 0.11, 0.16, 0.07, 0.06, 0.25, 0.04, 0.05,
    0.04, 0.04, 0.03, 0.11, 0.02, 0.02, 0.01, 0.04
  ],
  // Crossplane N/A V8: unmistakable half-order & 2nd/4th/6th rumble + k=8 primary
  na_v8: [
    0.26, 0.44, 0.34, 0.56, 0.38, 0.42, 0.32, 1.0, 0.20, 0.26,
    0.16, 0.34, 0.12, 0.16, 0.11, 0.44, 0.08, 0.11, 0.06, 0.14,
    0.05, 0.07, 0.04, 0.16, 0.03, 0.04, 0.02, 0.06
  ],
  // Supercharged Crossplane V8: massive sub-order chest thump & lower-mid density
  sc_v8: [
    0.32, 0.52, 0.38, 0.62, 0.36, 0.46, 0.30, 1.0, 0.22, 0.28,
    0.15, 0.36, 0.12, 0.16, 0.10, 0.40, 0.08, 0.10, 0.05, 0.13,
    0.04, 0.06, 0.03, 0.14, 0.02, 0.03, 0.02, 0.05
  ],
  // Flat-Plane Twin-Turbo V8: tight clean 4th-order symmetry (k=4,8,12,16,20)
  tt_v8: [
    0.10, 0.22, 0.18, 0.58, 0.16, 0.24, 0.15, 1.0, 0.14, 0.18,
    0.11, 0.42, 0.09, 0.13, 0.09, 0.48, 0.07, 0.09, 0.05, 0.19,
    0.04, 0.06, 0.03, 0.15, 0.02, 0.03, 0.02, 0.06
  ],
  // Boxer-6 Twin-Turbo: uneven opposed warble (strong k=3,6,9,12,15)
  boxer_tt: [
    0.18, 0.36, 0.48, 0.28, 0.24, 0.94, 0.22, 0.26, 0.48, 0.18,
    0.15, 0.52, 0.11, 0.13, 0.24, 0.09, 0.08, 0.22, 0.05, 0.06,
    0.05, 0.05, 0.03, 0.10, 0.02, 0.02, 0.02, 0.04
  ],
  // N/A Flat-Six: dry metallic air-cooled GT bark (bright upper harmonics k=6,12,18,24)
  n_a_flat6: [
    0.12, 0.26, 0.42, 0.22, 0.24, 0.92, 0.20, 0.24, 0.46, 0.18,
    0.16, 0.60, 0.13, 0.15, 0.28, 0.11, 0.10, 0.34, 0.07, 0.08,
    0.06, 0.07, 0.04, 0.17, 0.03, 0.04, 0.02, 0.07
  ],
  // N/A V10: F1 5th-order shriek (strong k=5,10,15,20,25)
  na_v10: [
    0.08, 0.18, 0.16, 0.22, 0.54, 0.18, 0.16, 0.24, 0.22, 1.0,
    0.16, 0.19, 0.14, 0.20, 0.48, 0.14, 0.12, 0.16, 0.12, 0.52,
    0.08, 0.09, 0.07, 0.11, 0.22, 0.05, 0.05, 0.08
  ],
  // Twin-Turbo V10: darker boosted ten-cylinder growl
  tt_v10: [
    0.12, 0.24, 0.20, 0.28, 0.58, 0.22, 0.18, 0.28, 0.22, 1.0,
    0.15, 0.20, 0.13, 0.18, 0.42, 0.12, 0.10, 0.14, 0.10, 0.36,
    0.06, 0.07, 0.05, 0.08, 0.15, 0.04, 0.04, 0.06
  ],
  // N/A V12: silky 6th/12th orchestral soprano wail (strong k=6,12,18,24)
  na_v12: [
    0.06, 0.14, 0.22, 0.14, 0.14, 0.62, 0.12, 0.16, 0.26, 0.16,
    0.14, 1.0, 0.11, 0.14, 0.22, 0.12, 0.10, 0.56, 0.08, 0.10,
    0.07, 0.08, 0.06, 0.34, 0.04, 0.05, 0.04, 0.14
  ],
  // Quad-Rotor Wankel: high-density eccentric firing pulse (k=4,8,12,16,20)
  rotary: [
    0.14, 0.34, 0.22, 0.88, 0.20, 0.30, 0.20, 0.94, 0.18, 0.26,
    0.16, 0.72, 0.14, 0.20, 0.14, 0.52, 0.11, 0.15, 0.09, 0.34,
    0.07, 0.09, 0.06, 0.18, 0.04, 0.05, 0.03, 0.09
  ],
  // Dual-Motor EV: clean pure inverter fundamental + odd/even gear-mesh harmonics
  ev_dual: [
    0.92, 0.24, 0.46, 0.10, 0.18, 0.06, 0.08, 0.03, 0.04, 0.01,
    0.02, 0, 0, 0, 0, 0, 0, 0, 0, 0,
    0, 0, 0, 0, 0, 0, 0, 0
  ],
  // Quad-Motor Hyperdrive: multi-phase axial-flux inverter harmonic sheen
  ev_quad: [
    0.85, 0.36, 0.52, 0.22, 0.30, 0.14, 0.18, 0.08, 0.10, 0.04,
    0.05, 0.02, 0.02, 0, 0, 0, 0, 0, 0, 0,
    0, 0, 0, 0, 0, 0, 0, 0
  ]
};

interface BrandTuningOverride {
  label: string;
  crankOrderMult?: number;
  bankRatio?: number;
  bankMix?: number;
  lopeOrder?: number;
  lopeDepth?: number;
  chestHz?: number;
  chestGainDb?: number;
  formantHz?: number;
  formantQ?: number;
  formantGainDb?: number;
  lowpassIdleHz?: number;
  lowpassMaxHz?: number;
  lowpassQ?: number;
  saturationDrive?: number;
  exhaustNoiseGain?: number;
  intakeNoiseGain?: number;
  gearWhineGain?: number;
  turboAirGain?: number;
  blowerGain?: number;
  revResponsiveness?: number;
  cracklePitchHz?: number;
}

const BRAND_OVERRIDES: Record<string, BrandTuningOverride> = {
  kestrel: {
    label: "Kestrel Carbon GT Spec",
    bankRatio: 1.006,
    bankMix: 0.72,
    lopeOrder: 1.5,
    lopeDepth: 0.10,
    chestHz: 148,
    chestGainDb: 5.5,
    formantHz: 1180,
    formantQ: 1.8,
    formantGainDb: 5.2,
    lowpassIdleHz: 460,
    lowpassMaxHz: 3400,
    saturationDrive: 10,
    exhaustNoiseGain: 0.14,
    intakeNoiseGain: 0.12,
    gearWhineGain: 0.018,
    turboAirGain: 0.09,
    revResponsiveness: 0.16,
    cracklePitchHz: 108
  },
  tetsuo: {
    label: "Tetsuo Bridgeport Rotary Spec",
    crankOrderMult: 0.62,
    bankRatio: 1.011,
    bankMix: 0.78,
    lopeOrder: 0.68,
    lopeDepth: 0.27,
    chestHz: 175,
    chestGainDb: 4.5,
    formantHz: 1720,
    formantQ: 2.3,
    formantGainDb: 6.4,
    lowpassIdleHz: 540,
    lowpassMaxHz: 4400,
    lowpassQ: 1.05,
    saturationDrive: 13,
    exhaustNoiseGain: 0.18,
    intakeNoiseGain: 0.13,
    gearWhineGain: 0.014,
    turboAirGain: 0.05,
    revResponsiveness: 0.20,
    cracklePitchHz: 148
  },
  vettori: {
    label: "Vettori Maranello Inconel V12",
    bankRatio: 1.003,
    bankMix: 0.85,
    lopeOrder: 1.0,
    lopeDepth: 0.06,
    chestHz: 195,
    chestGainDb: 3.8,
    formantHz: 2050,
    formantQ: 2.1,
    formantGainDb: 6.8,
    lowpassIdleHz: 620,
    lowpassMaxHz: 4600,
    lowpassQ: 0.95,
    saturationDrive: 8,
    exhaustNoiseGain: 0.11,
    intakeNoiseGain: 0.14,
    gearWhineGain: 0.01,
    revResponsiveness: 0.21,
    cracklePitchHz: 134
  },
  caliber: {
    label: "Caliber Blown Iron V8",
    crankOrderMult: 0.48,
    bankRatio: 1.014,
    bankMix: 0.88,
    lopeOrder: 0.5,
    lopeDepth: 0.26,
    chestHz: 94,
    chestGainDb: 8.2,
    formantHz: 660,
    formantQ: 1.4,
    formantGainDb: 4.5,
    lowpassIdleHz: 340,
    lowpassMaxHz: 2550,
    lowpassQ: 0.82,
    saturationDrive: 14,
    exhaustNoiseGain: 0.21,
    intakeNoiseGain: 0.11,
    blowerGain: 0.07,
    revResponsiveness: 0.12,
    cracklePitchHz: 68
  },
  kyber: {
    label: "Kyber Axial-Flux SiC Inverter",
    bankRatio: 1.498,
    bankMix: 0.55,
    lopeOrder: 0,
    lopeDepth: 0,
    chestHz: 240,
    chestGainDb: 2.0,
    formantHz: 1450,
    formantQ: 1.6,
    formantGainDb: 4.0,
    lowpassIdleHz: 650,
    lowpassMaxHz: 4200,
    lowpassQ: 0.72,
    saturationDrive: 2,
    exhaustNoiseGain: 0.04,
    intakeNoiseGain: 0.09,
    gearWhineGain: 0.028,
    revResponsiveness: 0.26,
    cracklePitchHz: 0
  },
  bruckner: {
    label: "Bruckner Weissach Flat-Six",
    bankRatio: 1.017,
    bankMix: 0.82,
    lopeOrder: 1.0,
    lopeDepth: 0.14,
    chestHz: 138,
    chestGainDb: 5.2,
    formantHz: 840,
    formantQ: 1.9,
    formantGainDb: 5.8,
    lowpassIdleHz: 430,
    lowpassMaxHz: 3250,
    saturationDrive: 10,
    exhaustNoiseGain: 0.15,
    intakeNoiseGain: 0.11,
    gearWhineGain: 0.022,
    turboAirGain: 0.075,
    revResponsiveness: 0.18,
    cracklePitchHz: 96
  },
  echelon: {
    label: "Echelon Silverstone Hyper-GT",
    bankRatio: 1.007,
    bankMix: 0.80,
    lopeOrder: 1.0,
    lopeDepth: 0.11,
    chestHz: 126,
    chestGainDb: 6.2,
    formantHz: 780,
    formantQ: 1.5,
    formantGainDb: 4.8,
    lowpassIdleHz: 400,
    lowpassMaxHz: 3000,
    saturationDrive: 11,
    exhaustNoiseGain: 0.15,
    intakeNoiseGain: 0.10,
    turboAirGain: 0.065,
    revResponsiveness: 0.15,
    cracklePitchHz: 88
  },
  acheron: {
    label: "Acheron Carbon-Shroud V10",
    bankRatio: 1.009,
    bankMix: 0.76,
    lopeOrder: 1.25,
    lopeDepth: 0.09,
    chestHz: 118,
    chestGainDb: 6.0,
    formantHz: 1340,
    formantQ: 1.7,
    formantGainDb: 5.4,
    lowpassIdleHz: 460,
    lowpassMaxHz: 3650,
    saturationDrive: 11,
    exhaustNoiseGain: 0.17,
    intakeNoiseGain: 0.13,
    turboAirGain: 0.095,
    revResponsiveness: 0.17,
    cracklePitchHz: 112
  },
  celeris: {
    label: "Celeris Titanium N/A V10",
    bankRatio: 1.004,
    bankMix: 0.84,
    lopeOrder: 1.25,
    lopeDepth: 0.07,
    chestHz: 185,
    chestGainDb: 3.6,
    formantHz: 2220,
    formantQ: 2.4,
    formantGainDb: 7.0,
    lowpassIdleHz: 600,
    lowpassMaxHz: 4800,
    lowpassQ: 0.95,
    saturationDrive: 9,
    exhaustNoiseGain: 0.12,
    intakeNoiseGain: 0.15,
    gearWhineGain: 0.016,
    revResponsiveness: 0.22,
    cracklePitchHz: 140
  },
  bramwell: {
    label: "Bramwell Clubsport Induction",
    bankRatio: 1.008,
    bankMix: 0.68,
    lopeOrder: 1.0,
    lopeDepth: 0.13,
    chestHz: 160,
    chestGainDb: 4.5,
    formantHz: 1090,
    formantQ: 1.75,
    formantGainDb: 5.0,
    lowpassIdleHz: 470,
    lowpassMaxHz: 3350,
    saturationDrive: 10,
    exhaustNoiseGain: 0.14,
    intakeNoiseGain: 0.16,
    turboAirGain: 0.07,
    revResponsiveness: 0.19,
    cracklePitchHz: 104
  },
  hellion: {
    label: "Hellion Straight-Pipe Muscle",
    crankOrderMult: 0.47,
    bankRatio: 1.018,
    bankMix: 0.92,
    lopeOrder: 0.5,
    lopeDepth: 0.28,
    chestHz: 102,
    chestGainDb: 8.5,
    formantHz: 620,
    formantQ: 1.35,
    formantGainDb: 5.2,
    lowpassIdleHz: 360,
    lowpassMaxHz: 2700,
    saturationDrive: 15,
    exhaustNoiseGain: 0.23,
    intakeNoiseGain: 0.12,
    revResponsiveness: 0.13,
    cracklePitchHz: 64
  },
  mercer: {
    label: "Mercer Heritage Air-Cooled",
    bankRatio: 1.015,
    bankMix: 0.78,
    lopeOrder: 1.0,
    lopeDepth: 0.15,
    chestHz: 144,
    chestGainDb: 5.0,
    formantHz: 910,
    formantQ: 1.65,
    formantGainDb: 4.8,
    lowpassIdleHz: 420,
    lowpassMaxHz: 3100,
    saturationDrive: 9,
    exhaustNoiseGain: 0.15,
    intakeNoiseGain: 0.11,
    revResponsiveness: 0.15,
    cracklePitchHz: 92
  },
  kaze: {
    label: "Kaze Unequal-Header Touge",
    bankRatio: 1.024,
    bankMix: 0.86,
    lopeOrder: 0.75,
    lopeDepth: 0.21,
    chestHz: 132,
    chestGainDb: 6.4,
    formantHz: 760,
    formantQ: 1.8,
    formantGainDb: 5.6,
    lowpassIdleHz: 410,
    lowpassMaxHz: 3150,
    saturationDrive: 12,
    exhaustNoiseGain: 0.17,
    intakeNoiseGain: 0.13,
    turboAirGain: 0.11,
    revResponsiveness: 0.17,
    cracklePitchHz: 98
  },
  kranz: {
    label: "Kranz Motorsport Touring GT3",
    bankRatio: 1.005,
    bankMix: 0.75,
    lopeOrder: 1.5,
    lopeDepth: 0.09,
    chestHz: 152,
    chestGainDb: 5.0,
    formantHz: 1020,
    formantQ: 1.9,
    formantGainDb: 5.2,
    lowpassIdleHz: 480,
    lowpassMaxHz: 3500,
    saturationDrive: 10,
    exhaustNoiseGain: 0.14,
    intakeNoiseGain: 0.12,
    gearWhineGain: 0.032,
    turboAirGain: 0.075,
    revResponsiveness: 0.19,
    cracklePitchHz: 110
  },
  verona: {
    label: "Verona Fiorano Flat-Plane",
    bankRatio: 1.004,
    bankMix: 0.82,
    lopeOrder: 1.0,
    lopeDepth: 0.07,
    chestHz: 170,
    chestGainDb: 4.2,
    formantHz: 1860,
    formantQ: 2.15,
    formantGainDb: 6.5,
    lowpassIdleHz: 580,
    lowpassMaxHz: 4300,
    saturationDrive: 9,
    exhaustNoiseGain: 0.12,
    intakeNoiseGain: 0.14,
    gearWhineGain: 0.015,
    turboAirGain: 0.055,
    revResponsiveness: 0.21,
    cracklePitchHz: 126
  },
  hoshino: {
    label: "Hoshino Wangan Twin-Turbo",
    bankRatio: 1.012,
    bankMix: 0.80,
    lopeOrder: 1.5,
    lopeDepth: 0.13,
    chestHz: 146,
    chestGainDb: 6.6,
    formantHz: 940,
    formantQ: 1.7,
    formantGainDb: 5.4,
    lowpassIdleHz: 440,
    lowpassMaxHz: 3300,
    saturationDrive: 12,
    exhaustNoiseGain: 0.17,
    intakeNoiseGain: 0.14,
    turboAirGain: 0.105,
    revResponsiveness: 0.16,
    cracklePitchHz: 102
  }
};

export function resolveBrandAcousticProfile(
  engineType?: string,
  manufacturer?: string,
  model?: string
): BrandAcousticProfile {
  const arch = resolveArchitecture(engineType);
  const brandKey = normalizeBrandName(manufacturer);
  const ov = brandKey ? BRAND_OVERRIDES[brandKey] : undefined;
  const modLow = (model || "").toLowerCase();

  const isEv = arch === "ev_dual" || arch === "ev_quad";
  const hasTurbo =
    arch === "tt_v6" ||
    arch === "tt_v8" ||
    arch === "tt_v10" ||
    arch === "boxer_tt" ||
    arch === "turbo_i4" ||
    modLow.includes("turbo");
  const hasSupercharger = arch === "sc_v8";

  const archDefaults: Record<
    EngineArchitecture,
    { idle: number; redline: number; crankMult: number; chestHz: number; formantHz: number; crackleHz: number }
  > = {
    turbo_i4: { idle: 900, redline: 8000, crankMult: 0.5, chestHz: 155, formantHz: 1080, crackleHz: 102 },
    tt_v6: { idle: 950, redline: 8200, crankMult: 0.5, chestHz: 148, formantHz: 980, crackleHz: 104 },
    na_v8: { idle: 800, redline: 7500, crankMult: 0.5, chestHz: 108, formantHz: 680, crackleHz: 68 },
    sc_v8: { idle: 850, redline: 7200, crankMult: 0.5, chestHz: 98, formantHz: 660, crackleHz: 66 },
    tt_v8: { idle: 950, redline: 8500, crankMult: 0.5, chestHz: 132, formantHz: 860, crackleHz: 92 },
    boxer_tt: { idle: 900, redline: 8000, crankMult: 0.5, chestHz: 136, formantHz: 820, crackleHz: 94 },
    n_a_flat6: { idle: 950, redline: 9000, crankMult: 0.5, chestHz: 145, formantHz: 940, crackleHz: 98 },
    na_v10: { idle: 1000, redline: 9500, crankMult: 0.5, chestHz: 180, formantHz: 2100, crackleHz: 135 },
    tt_v10: { idle: 950, redline: 8800, crankMult: 0.5, chestHz: 125, formantHz: 1320, crackleHz: 112 },
    na_v12: { idle: 1050, redline: 9200, crankMult: 0.5, chestHz: 190, formantHz: 1980, crackleHz: 132 },
    rotary: { idle: 1200, redline: 10500, crankMult: 0.6, chestHz: 170, formantHz: 1680, crackleHz: 145 },
    ev_dual: { idle: 0, redline: 16000, crankMult: 1.0, chestHz: 220, formantHz: 1250, crackleHz: 0 },
    ev_quad: { idle: 0, redline: 20000, crankMult: 1.0, chestHz: 240, formantHz: 1480, crackleHz: 0 }
  };

  const base = archDefaults[arch];

  return {
    brandKey: brandKey || arch,
    label: ov?.label || `${manufacturer || "Custom"} ${engineType || "Powertrain"}`,
    architecture: arch,
    isEv,
    hasTurbo,
    hasSupercharger,
    idleRpm: base.idle,
    redlineRpm: base.redline,
    crankOrderMult: ov?.crankOrderMult ?? base.crankMult,
    bankRatio: ov?.bankRatio ?? (isEv ? 1.498 : 1.008),
    bankMix: ov?.bankMix ?? 0.78,
    lopeOrder: ov?.lopeOrder ?? (isEv ? 0 : arch === "na_v8" || arch === "sc_v8" ? 0.5 : 1.0),
    lopeDepth: ov?.lopeDepth ?? (isEv ? 0 : arch === "rotary" ? 0.24 : arch === "na_v8" || arch === "sc_v8" ? 0.22 : 0.11),
    chestHz: ov?.chestHz ?? base.chestHz,
    chestGainDb: ov?.chestGainDb ?? (isEv ? 2.0 : 5.4),
    formantHz: ov?.formantHz ?? base.formantHz,
    formantQ: ov?.formantQ ?? 1.75,
    formantGainDb: ov?.formantGainDb ?? 5.2,
    lowpassIdleHz: ov?.lowpassIdleHz ?? (isEv ? 620 : 440),
    lowpassMaxHz: ov?.lowpassMaxHz ?? (isEv ? 4100 : 3400),
    lowpassQ: ov?.lowpassQ ?? 0.85,
    saturationDrive: ov?.saturationDrive ?? (isEv ? 2 : 11),
    exhaustNoiseGain: ov?.exhaustNoiseGain ?? (isEv ? 0.04 : 0.15),
    intakeNoiseGain: ov?.intakeNoiseGain ?? (isEv ? 0.09 : 0.12),
    gearWhineGain: ov?.gearWhineGain ?? (isEv ? 0.024 : 0.012),
    turboAirGain: hasTurbo ? (ov?.turboAirGain ?? 0.08) : 0,
    blowerGain: hasSupercharger ? (ov?.blowerGain ?? 0.065) : 0,
    revResponsiveness: ov?.revResponsiveness ?? (isEv ? 0.25 : 0.16),
    cracklePitchHz: ov?.cracklePitchHz ?? base.crackleHz,
    harmonics: ARCH_HARMONICS[arch]
  };
}

const waveCache = new WeakMap<AudioContext, Map<EngineArchitecture, PeriodicWave>>();

export function getEnginePeriodicWave(
  ctx: AudioContext,
  architecture: EngineArchitecture
): PeriodicWave {
  let ctxMap = waveCache.get(ctx);
  if (!ctxMap) {
    ctxMap = new Map();
    waveCache.set(ctx, ctxMap);
  }
  const existing = ctxMap.get(architecture);
  if (existing) return existing;

  const partials = ARCH_HARMONICS[architecture] || ARCH_HARMONICS.tt_v6;
  const real = new Float32Array(partials.length + 1);
  const imag = new Float32Array(partials.length + 1);
  for (let i = 0; i < partials.length; i++) {
    const k = i + 1;
    // Slight phase dispersion prevents sterile synthetic buzz
    const phase = k * 0.22;
    real[k] = partials[i] * Math.sin(phase) * 0.35;
    imag[k] = partials[i] * Math.cos(phase);
  }

  const wave = ctx.createPeriodicWave(real, imag, { disableNormalization: false });
  ctxMap.set(architecture, wave);
  return wave;
}
