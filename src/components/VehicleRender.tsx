/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * 
 * Timed Carbon 2D Vector Side-View Vehicle Renderer
 * Ultra-high resolution exotic vehicle renderer with strictly locked aspect ratio (anti-warp),
 * 8+ distinct manufacturer & model aerodynamic silhouettes (Apex GT3, Kurogane JDM Rotary, 
 * Centurion Mid-Engine V12, Bolt American Muscle, Spire Cyber EV Hypercar, Enigma Boxer Turbo, 
 * Aura British GT, Obsidian Stealth Interceptor), customizable neon underglow, carbon wings, 
 * performance exhausts, paint finishes, rims, window tints, door decals, brake calipers, 
 * and animated backfire flames.
 */

import React, { useEffect, useRef, useState } from "react";
import { engineAudio } from "../utils/engineAudio";
import { Volume2, VolumeX, Flame, Wrench, Sparkles } from "lucide-react";
import { VehicleCosmetics } from "../types";
import { createDefaultCosmetics } from "../data/genesisData";
import { drawZoneStickers } from "../utils/decalStickerRenderer";

export interface VehicleRenderProps {
  manufacturer?: string;
  model?: string;
  paintColor?: string;
  rimStyle?: string;
  headlights?: string;
  windshieldDecal?: string;
  cosmetics?: Partial<VehicleCosmetics>;
  height?: number;
  className?: string;
  showGlow?: boolean;
  showControls?: boolean;
  horizontal?: boolean;
  engineType?: string;
}

export interface DrawVehicleOptions {
  w: number;
  h: number;
  cx?: number;
  cy?: number;
  carW?: number;
  carH?: number;
  manufacturer?: string;
  model?: string;
  showGlow?: boolean;
  showXRayMechanical?: boolean;
  isPlayingAudio?: boolean;
  currentRpm?: number;
  engineType?: string;
  isNosActive?: boolean;
  nosLevel?: number;
  distanceFeet?: number;
}

const COLOR_NAME_MAP: Record<string, string> = {
  "Army Green": "#3b5334",
  "Black": "#111115",
  "Cobalt": "#2563eb",
  "Lavender": "#a78bfa",
  "Magenta": "#db2777",
  "Nardo Grey": "#64748b",
  "Olive": "#65a30d",
  "Orange": "#ea580c",
  "Rainbow Static": "#ec4899",
  "Red": "#dc2626",
  "Static": "#1e293b",
  "Teal": "#0d9488",
  "Terracotta": "#b45309",
  "White": "#f8fafc",
  "Yellow": "#eab308",
  "Acid Emerald": "#10b981",
  "Cyber Teal": "#06b6d4",
  "Ultra Violet": "#a855f7",
  "Solar Gold": "#f59e0b",
  "Toxic Lime": "#84cc16"
};

export function resolveColorHex(colorInput?: string): string {
  if (!colorInput) return "#ef4444";
  const trimmed = colorInput.trim();
  if (COLOR_NAME_MAP[trimmed]) {
    return COLOR_NAME_MAP[trimmed];
  }
  if (trimmed.startsWith("#")) {
    if (trimmed.length === 4) {
      return `#${trimmed[1]}${trimmed[1]}${trimmed[2]}${trimmed[2]}${trimmed[3]}${trimmed[3]}`;
    }
    return trimmed;
  }
  if (/^[0-9a-fA-F]{3,8}$/.test(trimmed)) {
    if (trimmed.length === 3) {
      return `#${trimmed[0]}${trimmed[0]}${trimmed[1]}${trimmed[1]}${trimmed[2]}${trimmed[2]}`;
    }
    return `#${trimmed}`;
  }
  return "#ef4444";
}

export function lightenColor(colorInput: string, amt: number): string {
  const hex = resolveColorHex(colorInput);
  const rawHex = hex.slice(1, 7);
  const num = parseInt(rawHex, 16);
  if (isNaN(num)) return hex;

  let r = (num >> 16) + amt;
  let g = ((num >> 8) & 0x00FF) + amt;
  let b = (num & 0x0000FF) + amt;

  r = Math.min(255, Math.max(0, r));
  g = Math.min(255, Math.max(0, g));
  b = Math.min(255, Math.max(0, b));

  return "#" + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1);
}

export function darkenColor(colorInput: string, amt: number): string {
  return lightenColor(colorInput, -amt);
}

export function safeEllipse(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  rx: number,
  ry: number
) {
  if (typeof ctx.ellipse === "function") {
    try {
      ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
      return;
    } catch {
      // Fall through
    }
  }
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(rx, ry);
  ctx.arc(0, 0, 1, 0, Math.PI * 2);
  ctx.restore();
}

// Canonical supercar aspect ratio (width / height) = 3.4
export const CANONICAL_CAR_ASPECT = 3.4;

export type CarArchetype = 
  | "jdm_tuner"        // Tetsuo / Spirit Z / Type-R 4-Rotor / Dart 250E
  | "scion_tuner"      // Scion FR-S Rocket Bunny / tC Time-Attack
  | "bmw_gt"           // BMW M4 GT3 / M3 Touring Spec
  | "ferrari_berlinetta"// Ferrari SF90 Stradale / 488 Pista
  | "nissan_gtr"       // Nissan GT-R Nismo R35 / Skyline GT-R R34
  | "italian_super"    // Bellini / Stradale V12 / Stradale MK7
  | "american_muscle"  // Muscle Coupe
  | "truck_sport"      // Caliber Detroit Street-Muscle Sport Pickup
  | "truck_trophy"     // Hellion Baja Trophy 4x4 Utility Pickup
  | "cyber_hyper"      // Kinetix / Tachyon Hyperdrive / ZHX
  | "boxer_track"      // Zeller / Cyber-9 Boxer Turbo
  | "british_gt"       // Sterling / Aeon 27B / Pacifica MX10
  | "vintage_speedster"// Belmont / Classic / Vintage Roadster
  | "outlaw_dragster"  // Pro-Mod Dragster
  | "luxury_hyper"     // Mirage / V10 Atelier
  | "gt3_prototype"    // Kestrel / Halcyon / Enterprise F77 / 667 GT2
  | "stealth_fighter"; // Vexor / Stealth Interceptor

export interface ArchetypeSpec {
  aspect: number;
  frontWheelPct: number;
  rearWheelPct: number;
  frontWheelScale: number;
  rearWheelScale: number;
}

export const ARCHETYPE_SPECS: Record<CarArchetype, ArchetypeSpec> = {
  gt3_prototype: {
    aspect: 3.40,
    frontWheelPct: 0.81,
    rearWheelPct: 0.21,
    frontWheelScale: 0.28,
    rearWheelScale: 0.28
  },
  british_gt: {
    aspect: 3.55,
    frontWheelPct: 0.82,
    rearWheelPct: 0.20,
    frontWheelScale: 0.27,
    rearWheelScale: 0.275
  },
  american_muscle: {
    aspect: 3.20,
    frontWheelPct: 0.80,
    rearWheelPct: 0.22,
    frontWheelScale: 0.28,
    rearWheelScale: 0.31
  },
  truck_sport: {
    aspect: 2.95,
    frontWheelPct: 0.80,
    rearWheelPct: 0.23,
    frontWheelScale: 0.30,
    rearWheelScale: 0.315
  },
  truck_trophy: {
    aspect: 2.72,
    frontWheelPct: 0.78,
    rearWheelPct: 0.24,
    frontWheelScale: 0.34,
    rearWheelScale: 0.345
  },
  italian_super: {
    aspect: 3.65,
    frontWheelPct: 0.83,
    rearWheelPct: 0.21,
    frontWheelScale: 0.27,
    rearWheelScale: 0.275
  },
  boxer_track: {
    aspect: 3.25,
    frontWheelPct: 0.80,
    rearWheelPct: 0.23,
    frontWheelScale: 0.28,
    rearWheelScale: 0.295
  },
  vintage_speedster: {
    aspect: 3.35,
    frontWheelPct: 0.80,
    rearWheelPct: 0.22,
    frontWheelScale: 0.28,
    rearWheelScale: 0.28
  },
  outlaw_dragster: {
    aspect: 3.12,
    frontWheelPct: 0.79,
    rearWheelPct: 0.23,
    frontWheelScale: 0.23,
    rearWheelScale: 0.34
  },
  luxury_hyper: {
    aspect: 3.50,
    frontWheelPct: 0.83,
    rearWheelPct: 0.20,
    frontWheelScale: 0.285,
    rearWheelScale: 0.29
  },
  cyber_hyper: {
    aspect: 3.70,
    frontWheelPct: 0.84,
    rearWheelPct: 0.18,
    frontWheelScale: 0.26,
    rearWheelScale: 0.265
  },
  jdm_tuner: {
    aspect: 3.30,
    frontWheelPct: 0.80,
    rearWheelPct: 0.22,
    frontWheelScale: 0.28,
    rearWheelScale: 0.285
  },
  scion_tuner: {
    aspect: 3.22,
    frontWheelPct: 0.80,
    rearWheelPct: 0.22,
    frontWheelScale: 0.285,
    rearWheelScale: 0.29
  },
  bmw_gt: {
    aspect: 3.38,
    frontWheelPct: 0.82,
    rearWheelPct: 0.21,
    frontWheelScale: 0.28,
    rearWheelScale: 0.285
  },
  ferrari_berlinetta: {
    aspect: 3.62,
    frontWheelPct: 0.83,
    rearWheelPct: 0.21,
    frontWheelScale: 0.27,
    rearWheelScale: 0.28
  },
  nissan_gtr: {
    aspect: 3.28,
    frontWheelPct: 0.81,
    rearWheelPct: 0.22,
    frontWheelScale: 0.285,
    rearWheelScale: 0.295
  },
  stealth_fighter: {
    aspect: 3.50,
    frontWheelPct: 0.82,
    rearWheelPct: 0.21,
    frontWheelScale: 0.28,
    rearWheelScale: 0.28
  }
};

export function resolveCarArchetype(mfgName: string = "", modelName: string = ""): CarArchetype {
  const m = mfgName.toLowerCase().trim();
  const mod = modelName.toLowerCase().trim();

  if (m.includes("kaze") || m.includes("scion") || mod.includes("fr-s") || mod.includes("frs") || mod.includes("tc ") || mod.includes("rocket bunny")) {
    return "scion_tuner";
  }
  if (m.includes("kranz") || m.includes("bmw") || mod.includes("m4 gt") || mod.includes("m3 ") || mod.includes("m8") || mod.includes("bimmer")) {
    return "bmw_gt";
  }
  if (m.includes("verona") || m.includes("ferrari") || mod.includes("488") || mod.includes("sf90") || mod.includes("f8 tributo") || mod.includes("laferrari") || mod.includes("pista")) {
    return "ferrari_berlinetta";
  }
  if (m.includes("hoshino") || m.includes("nissan") || mod.includes("gt-r") || mod.includes("gtr") || mod.includes("r35") || mod.includes("r34") || mod.includes("skyline") || mod.includes("nismo")) {
    return "nissan_gtr";
  }

  if (m.includes("mercer") || m.includes("belmont") || m.includes("heirloom") || mod.includes("classic") || mod.includes("vintage") || mod.includes("speedster")) {
    return "vintage_speedster";
  }
  if (m.includes("hellion") || m.includes("riot") || m.includes("renegade") || m.includes("outlaw") || mod.includes("baja") || mod.includes("trophy") || mod.includes("dune") || mod.includes("pro-mod 1500")) {
    return "truck_trophy";
  }
  if (m.includes("celeris") || m.includes("echelon") || m.includes("mirage") || m.includes("specter") || m.includes("halcyon") || m.includes("valkyrie") || mod.includes("atelier") || m.includes("ghost") || m.includes("shadow")) {
    return "luxury_hyper";
  }
  if (
    m.includes("tetsuo") ||
    m.includes("shinobi") ||
    m.includes("kurogane") ||
    m.includes("kuro") ||
    m.includes("takumi") ||
    mod.includes("4-rotor") ||
    mod.includes("spirit") ||
    mod.includes("type-r") ||
    mod.includes("dart") ||
    mod.includes("kaijin") ||
    mod.includes("raijin") ||
    mod.includes("ronin")
  ) {
    return "jdm_tuner";
  }
  if (m.includes("vettori") || m.includes("bellini") || m.includes("centurion") || m.includes("veloce") || m.includes("lamborghini") || mod.includes("stradale") || mod.includes("corso") || mod.includes("v12")) {
    return "italian_super";
  }
  if (m.includes("caliber") || m.includes("ironclad") || m.includes("volt") || m.includes("bolt") || mod.includes("striker") || mod.includes("thunderbolt") || mod.includes("stepside") || mod.includes("supercharger") || mod.includes("thor") || mod.includes("sierra")) {
    return "truck_sport";
  }
  if (m.includes("kyber") || m.includes("kinetix") || m.includes("nexus") || m.includes("spire") || mod.includes("tachyon") || mod.includes("hyperdrive") || mod.includes("zhx") || mod.includes("phantom") || mod.includes("nebula") || mod.includes("inferno")) {
    return "cyber_hyper";
  }
  if (m.includes("bruckner") || m.includes("zeller") || m.includes("enigma") || m.includes("porsche") || mod.includes("boxer") || mod.includes("cyber-9") || mod.includes("weissach")) {
    return "boxer_track";
  }
  if (m.includes("bramwell") || m.includes("sterling") || m.includes("horizon") || m.includes("aura") || m.includes("aston") || mod.includes("aeon") || mod.includes("pacifica")) {
    return "british_gt";
  }
  if (m.includes("acheron") || m.includes("vexor") || m.includes("obsidian")) {
    return "stealth_fighter";
  }
  return "gt3_prototype"; // Kestrel / Default
}

export function drawVehicleToCanvas(
  ctx: CanvasRenderingContext2D,
  activeCosmetics: VehicleCosmetics,
  opts: DrawVehicleOptions
) {
  const {
    w,
    h,
    manufacturer = "Kestrel",
    model = "Kestrel 667 GT2",
    showGlow = true,
    showXRayMechanical = false,
    isPlayingAudio = false,
    currentRpm = 950,
    engineType = "Twin-Turbo V6",
    isNosActive = false,
    distanceFeet = 0
  } = opts;

  const archetype = resolveCarArchetype(manufacturer, model);
  const spec = ARCHETYPE_SPECS[archetype] || ARCHETYPE_SPECS.gt3_prototype;
  const canonicalAspect = spec.aspect || CANONICAL_CAR_ASPECT;

  // Compute strictly locked, unwarped dimensions
  let carW: number;
  let carH: number;

  if (opts.carW && opts.carH) {
    carW = opts.carW;
    carH = opts.carH;
  } else if (opts.carW) {
    carW = opts.carW;
    carH = opts.carW / canonicalAspect;
  } else if (opts.carH) {
    carH = opts.carH;
    carW = opts.carH * canonicalAspect;
  } else {
    // Auto-fit inside canvas container with proper margins
    const marginX = showGlow ? w * 0.12 : w * 0.08;
    const marginY = showGlow ? h * 0.18 : h * 0.12;
    const maxAvailW = Math.max(20, w - marginX * 2);
    const maxAvailH = Math.max(10, h - marginY * 2);

    if (maxAvailW / maxAvailH > canonicalAspect) {
      carH = maxAvailH;
      carW = carH * canonicalAspect;
    } else {
      carW = maxAvailW;
      carH = carW / canonicalAspect;
    }
  }

  // Determine center positions
  const cx = opts.cx !== undefined ? opts.cx : w / 2;
  const cy = opts.cy !== undefined ? opts.cy : h / 2 + carH * 0.05;

  const carX = cx - carW / 2;
  const carY = cy - carH / 2;

  // Proportional scale factors (reference carW=340, carH=100)
  const scaleX = carW / 340;
  const scaleY = carH / 100;
  const scale = Math.min(scaleX, scaleY);

  // Archetype-specific wheel placements and sizing from spec
  const frontWheelPct = spec.frontWheelPct;
  const rearWheelPct = spec.rearWheelPct;
  const frontWheelR = Math.max(4, carH * spec.frontWheelScale);
  const rearWheelR = Math.max(4, carH * spec.rearWheelScale);
  const wheelR = (frontWheelR + rearWheelR) / 2;

  const wheelY = carY + carH * 0.88;
  const frontWheelX = carX + carW * frontWheelPct;
  const rearWheelX = carX + carW * rearWheelPct;

  // 1. NEON UNDERGLOW LIGHTING (Rich ground illumination)
  if (showGlow && activeCosmetics.underglow && activeCosmetics.underglow !== "off") {
    ctx.save();
    let glowColor = activeCosmetics.underglow;
    if (glowColor === "rainbow") {
      const hue = (Date.now() / 20) % 360;
      glowColor = `hsl(${hue}, 100%, 50%)`;
    } else {
      glowColor = resolveColorHex(glowColor);
    }

    const underglowGrad = ctx.createRadialGradient(
      cx, wheelY + carH * 0.08, carW * 0.05,
      cx, wheelY + carH * 0.08, carW * 0.55
    );
    underglowGrad.addColorStop(0, glowColor);
    if (glowColor.startsWith("#") && glowColor.length === 7) {
      underglowGrad.addColorStop(0.4, glowColor + "aa");
      underglowGrad.addColorStop(0.8, glowColor + "33");
    } else {
      underglowGrad.addColorStop(0.4, "rgba(0, 240, 255, 0.5)");
      underglowGrad.addColorStop(0.8, "rgba(0, 240, 255, 0.2)");
    }
    underglowGrad.addColorStop(1, "rgba(0,0,0,0)");

    ctx.fillStyle = underglowGrad;
    ctx.beginPath();
    safeEllipse(ctx, cx, wheelY + carH * 0.08, carW * 0.54, Math.max(4, carH * 0.24));
    ctx.fill();
    ctx.restore();
  }

  // 2. Realistic Ground Contact Shadow & Floor Occlusion
  const shadowGrad = ctx.createRadialGradient(cx, wheelY + carH * 0.05, carW * 0.08, cx, wheelY + carH * 0.05, carW * 0.56);
  shadowGrad.addColorStop(0, "rgba(0, 0, 0, 0.95)");
  shadowGrad.addColorStop(0.4, "rgba(0, 0, 0, 0.65)");
  shadowGrad.addColorStop(0.8, "rgba(0, 0, 0, 0.20)");
  shadowGrad.addColorStop(1, "rgba(0, 0, 0, 0)");
  ctx.fillStyle = shadowGrad;
  ctx.beginPath();
  safeEllipse(ctx, cx, wheelY + carH * 0.05, carW * 0.56, Math.max(6, carH * 0.22));
  ctx.fill();

  // 3. STUDIO WET FLOOR DIFFUSE REFLECTION
  ctx.save();
  ctx.translate(0, (wheelY + carH * 0.02) * 2);
  ctx.scale(1, -0.22);
  ctx.globalAlpha = 0.12;
  // Floor reflection will blend with procedural silhouette below
  ctx.restore();

  // 4. HIGH-FIDELITY PROCEDURAL VEHICLE SHADER & CHASSIS
  const headlightColorMap: Record<string, string> = {
    "Electric Blue": "#38bdf8",
    "Acid Yellow": "#f59e0b",
    "Demon Red": "#ef4444",
    "Violet LED": "#a855f7",
    "Crystal White": "#ffffff",
    "Endurance Yellow": "#facc15"
  };
  const lightHex = headlightColorMap[activeCosmetics.headlights] || "#38bdf8";

  const basePaintHex = resolveColorHex(activeCosmetics.paintColor || "#ef4444");
  let bodyFill: CanvasGradient | string = basePaintHex;

  ctx.save();
  const finish = activeCosmetics.paintFinish || "metallic";
  if (finish === "metallic") {
    const g = ctx.createLinearGradient(0, carY - carH * 0.25, 0, carY + carH * 1.15);
    g.addColorStop(0, lightenColor(basePaintHex, 50));
    g.addColorStop(0.25, lightenColor(basePaintHex, 25));
    g.addColorStop(0.5, basePaintHex);
    g.addColorStop(0.75, darkenColor(basePaintHex, 20));
    g.addColorStop(1, darkenColor(basePaintHex, 55));
    bodyFill = g;
  } else if (finish === "matte") {
    const g = ctx.createLinearGradient(0, carY - carH * 0.2, 0, carY + carH);
    g.addColorStop(0, lightenColor(basePaintHex, 12));
    g.addColorStop(0.5, basePaintHex);
    g.addColorStop(1, darkenColor(basePaintHex, 18));
    bodyFill = g;
  } else if (finish === "chrome") {
    const g = ctx.createLinearGradient(0, carY - carH * 0.3, 0, carY + carH * 1.1);
    g.addColorStop(0, "#ffffff");
    g.addColorStop(0.25, "#e2e8f0");
    g.addColorStop(0.45, basePaintHex);
    g.addColorStop(0.65, "#0f172a");
    g.addColorStop(0.85, lightenColor(basePaintHex, 35));
    g.addColorStop(1, "#334155");
    bodyFill = g;
  } else if (finish === "chameleon") {
    const g = ctx.createLinearGradient(carX, carY, carX + carW, carY + carH);
    g.addColorStop(0, "#ec4899");
    g.addColorStop(0.28, "#a855f7");
    g.addColorStop(0.62, "#38bdf8");
    g.addColorStop(0.95, "#10b981");
    bodyFill = g;
  } else if (finish === "satin") {
    const g = ctx.createLinearGradient(0, carY - carH * 0.2, 0, carY + carH);
    g.addColorStop(0, lightenColor(basePaintHex, 30));
    g.addColorStop(0.35, lightenColor(basePaintHex, 10));
    g.addColorStop(0.65, basePaintHex);
    g.addColorStop(1, darkenColor(basePaintHex, 30));
    bodyFill = g;
  } else {
    // Gloss
    const g = ctx.createLinearGradient(0, carY - carH * 0.2, 0, carY + carH);
    g.addColorStop(0, lightenColor(basePaintHex, 45));
    g.addColorStop(0.35, basePaintHex);
    g.addColorStop(0.85, darkenColor(basePaintHex, 35));
    g.addColorStop(1, darkenColor(basePaintHex, 60));
    bodyFill = g;
  }

  // 5. RADICALLY DISTINCT BODY SILHOUETTES BY ARCHETYPE
  ctx.beginPath();

  if (archetype === "jdm_tuner") {
    // Kurogane: Japanese 90s JDM Rotary wedge, sharp pop-up hood, fastback glass hatch, ducktail
    ctx.moveTo(carX + carW * 0.02, wheelY - carH * 0.06);
    ctx.quadraticCurveTo(carX + carW * 0.00, wheelY - carH * 0.30, carX + carW * 0.02, wheelY - carH * 0.52); // Sharp ducktail rear
    ctx.lineTo(carX + carW * 0.08, wheelY - carH * 0.58);
    ctx.quadraticCurveTo(carX + carW * 0.22, carY + carH * 0.16, carX + carW * 0.34, carY + carH * 0.04); // Fastback slope
    ctx.bezierCurveTo(
      carX + carW * 0.44, carY - carH * 0.20,
      carX + carW * 0.62, carY - carH * 0.18,
      carX + carW * 0.72, carY + carH * 0.16 // Windshield
    );
    ctx.quadraticCurveTo(carX + carW * 0.88, carY + carH * 0.28, carX + carW * 1.01, carY + carH * 0.36); // Sharp wedge hood
    ctx.lineTo(carX + carW * 1.03, carY + carH * 0.48);
    ctx.lineTo(carX + carW * 0.99, wheelY - carH * 0.06);
  } else if (archetype === "italian_super") {
    // Centurion: Mid-Engine Italian V12, ultra-low razor nose, low roof canopy, huge side intakes
    ctx.moveTo(carX + carW * 0.04, wheelY - carH * 0.06);
    ctx.quadraticCurveTo(carX + carW * 0.01, wheelY - carH * 0.22, carX + carW * 0.01, wheelY - carH * 0.36);
    ctx.lineTo(carX + carW * 0.05, wheelY - carH * 0.46);
    ctx.quadraticCurveTo(carX + carW * 0.16, carY + carH * 0.10, carX + carW * 0.25, carY - carH * 0.02); // Mid-engine deck
    ctx.bezierCurveTo(
      carX + carW * 0.38, carY - carH * 0.28,
      carX + carW * 0.58, carY - carH * 0.26,
      carX + carW * 0.72, carY + carH * 0.14 // Low cab-forward windshield
    );
    ctx.quadraticCurveTo(carX + carW * 0.86, carY + carH * 0.26, carX + carW * 1.00, carY + carH * 0.40); // Razor sharp pointed nose
    ctx.lineTo(carX + carW * 1.02, carY + carH * 0.52);
    ctx.lineTo(carX + carW * 1.00, wheelY - carH * 0.06);
  } else if (archetype === "american_muscle") {
    // Bolt: Muscular fastback, tall aggressive power hood, square grille, high rear haunches
    ctx.moveTo(carX + carW * 0.02, wheelY - carH * 0.06);
    ctx.quadraticCurveTo(carX + carW * 0.00, wheelY - carH * 0.25, carX + carW * 0.01, wheelY - carH * 0.44);
    ctx.lineTo(carX + carW * 0.04, wheelY - carH * 0.56); // High muscle trunk
    ctx.quadraticCurveTo(carX + carW * 0.16, carY + carH * 0.18, carX + carW * 0.28, carY + carH * 0.08); // Muscular C-pillar
    ctx.bezierCurveTo(
      carX + carW * 0.42, carY - carH * 0.18,
      carX + carW * 0.58, carY - carH * 0.16,
      carX + carW * 0.68, carY + carH * 0.20 // Steep windshield
    );
    ctx.quadraticCurveTo(carX + carW * 0.82, carY + carH * 0.24, carX + carW * 0.96, carY + carH * 0.32); // High cowl power hood
    ctx.lineTo(carX + carW * 1.00, carY + carH * 0.36); // Tall square front nose
    ctx.lineTo(carX + carW * 1.00, carY + carH * 0.58);
    ctx.lineTo(carX + carW * 0.98, wheelY - carH * 0.06);
  } else if (archetype === "cyber_hyper") {
    // Spire: Futuristic Le Mans prototype EV, bubble cockpit, central stabilizing shark fin, active aero
    ctx.moveTo(carX + carW * 0.06, wheelY - carH * 0.06);
    ctx.quadraticCurveTo(carX + carW * 0.01, wheelY - carH * 0.22, carX + carW * 0.00, wheelY - carH * 0.34);
    ctx.lineTo(carX + carW * 0.03, wheelY - carH * 0.48);
    ctx.quadraticCurveTo(carX + carW * 0.12, carY + carH * 0.06, carX + carW * 0.22, carY - carH * 0.06); // Long aero spine
    ctx.bezierCurveTo(
      carX + carW * 0.36, carY - carH * 0.34,
      carX + carW * 0.60, carY - carH * 0.32,
      carX + carW * 0.76, carY + carH * 0.10 // Bubble jet canopy
    );
    ctx.quadraticCurveTo(carX + carW * 0.90, carY + carH * 0.22, carX + carW * 1.01, carY + carH * 0.32);
    ctx.lineTo(carX + carW * 1.03, carY + carH * 0.46);
    ctx.lineTo(carX + carW * 1.01, wheelY - carH * 0.06);
  } else if (archetype === "boxer_track") {
    // Enigma: German rear-engine Boxer Turbo, sloping curved front hood, flared widebody turbo arches
    ctx.moveTo(carX + carW * 0.03, wheelY - carH * 0.06);
    ctx.quadraticCurveTo(carX + carW * 0.01, wheelY - carH * 0.26, carX + carW * 0.02, wheelY - carH * 0.46);
    ctx.lineTo(carX + carW * 0.06, wheelY - carH * 0.54);
    ctx.quadraticCurveTo(carX + carW * 0.18, carY + carH * 0.14, carX + carW * 0.30, carY + carH * 0.04);
    ctx.bezierCurveTo(
      carX + carW * 0.44, carY - carH * 0.26,
      carX + carW * 0.62, carY - carH * 0.24,
      carX + carW * 0.74, carY + carH * 0.16 // Curved teardrop roof
    );
    ctx.quadraticCurveTo(carX + carW * 0.88, carY + carH * 0.30, carX + carW * 0.98, carY + carH * 0.44); // Sloping curved nose
    ctx.lineTo(carX + carW * 1.01, carY + carH * 0.54);
    ctx.lineTo(carX + carW * 1.00, wheelY - carH * 0.06);
  } else if (archetype === "british_gt") {
    // Aura: Long sweeping hood, set-back elegant cockpit, flowing GT luxury lines
    ctx.moveTo(carX + carW * 0.03, wheelY - carH * 0.06);
    ctx.quadraticCurveTo(carX + carW * 0.01, wheelY - carH * 0.22, carX + carW * 0.02, wheelY - carH * 0.40);
    ctx.lineTo(carX + carW * 0.06, wheelY - carH * 0.50);
    ctx.quadraticCurveTo(carX + carW * 0.20, carY + carH * 0.14, carX + carW * 0.30, carY + carH * 0.06);
    ctx.bezierCurveTo(
      carX + carW * 0.44, carY - carH * 0.22,
      carX + carW * 0.60, carY - carH * 0.20,
      carX + carW * 0.68, carY + carH * 0.16 // Swept-back cabin
    );
    ctx.quadraticCurveTo(carX + carW * 0.86, carY + carH * 0.26, carX + carW * 0.99, carY + carH * 0.40); // Long elegant hood
    ctx.lineTo(carX + carW * 1.02, carY + carH * 0.50);
    ctx.lineTo(carX + carW * 1.01, wheelY - carH * 0.06);
  } else if (archetype === "outlaw_dragster") {
    // Renegade: Raked-forward drag stance with high rear trunk, drag wing mount, cowl power hood
    ctx.moveTo(carX + carW * 0.01, wheelY - carH * 0.12);
    ctx.lineTo(carX + carW * 0.01, wheelY - carH * 0.48);
    ctx.lineTo(carX + carW * 0.06, wheelY - carH * 0.62);
    ctx.quadraticCurveTo(carX + carW * 0.20, carY + carH * 0.16, carX + carW * 0.32, carY + carH * 0.06);
    ctx.bezierCurveTo(
      carX + carW * 0.44, carY - carH * 0.20,
      carX + carW * 0.58, carY - carH * 0.18,
      carX + carW * 0.68, carY + carH * 0.22
    );
    ctx.quadraticCurveTo(carX + carW * 0.82, carY + carH * 0.24, carX + carW * 0.96, carY + carH * 0.34);
    ctx.lineTo(carX + carW * 1.01, carY + carH * 0.44);
    ctx.lineTo(carX + carW * 1.01, carY + carH * 0.62);
    ctx.lineTo(carX + carW * 0.98, wheelY - carH * 0.06);
  } else if (archetype === "vintage_speedster") {
    // Heirloom: Classic coachbuilt speedster with flowing pontoon fenders & curved speedster cowl
    ctx.moveTo(carX + carW * 0.03, wheelY - carH * 0.06);
    ctx.quadraticCurveTo(carX + carW * 0.01, wheelY - carH * 0.22, carX + carW * 0.03, wheelY - carH * 0.38);
    ctx.quadraticCurveTo(carX + carW * 0.12, wheelY - carH * 0.52, carX + carW * 0.28, carY + carH * 0.18);
    ctx.bezierCurveTo(
      carX + carW * 0.42, carY - carH * 0.08,
      carX + carW * 0.56, carY - carH * 0.06,
      carX + carW * 0.66, carY + carH * 0.20
    );
    ctx.quadraticCurveTo(carX + carW * 0.82, carY + carH * 0.24, carX + carW * 0.96, carY + carH * 0.38);
    ctx.quadraticCurveTo(carX + carW * 1.02, carY + carH * 0.46, carX + carW * 1.00, wheelY - carH * 0.06);
  } else if (archetype === "luxury_hyper") {
    // Specter: Tall commanding waistline, upright waterfall front, suicide-door coupe line
    ctx.moveTo(carX + carW * 0.02, wheelY - carH * 0.06);
    ctx.lineTo(carX + carW * 0.01, wheelY - carH * 0.32);
    ctx.lineTo(carX + carW * 0.04, wheelY - carH * 0.48);
    ctx.quadraticCurveTo(carX + carW * 0.18, carY + carH * 0.14, carX + carW * 0.28, carY + carH * 0.04);
    ctx.bezierCurveTo(
      carX + carW * 0.44, carY - carH * 0.22,
      carX + carW * 0.60, carY - carH * 0.20,
      carX + carW * 0.70, carY + carH * 0.16
    );
    ctx.lineTo(carX + carW * 0.96, carY + carH * 0.24);
    ctx.lineTo(carX + carW * 1.01, carY + carH * 0.26);
    ctx.lineTo(carX + carW * 1.01, carY + carH * 0.58);
    ctx.lineTo(carX + carW * 0.99, wheelY - carH * 0.06);
  } else if (archetype === "stealth_fighter") {
    // Obsidian / Stealth Interceptor: Stealth faceted angular polygon geometry
    ctx.moveTo(carX + carW * 0.03, wheelY - carH * 0.06);
    ctx.lineTo(carX + carW * 0.01, wheelY - carH * 0.32);
    ctx.lineTo(carX + carW * 0.05, wheelY - carH * 0.48);
    ctx.lineTo(carX + carW * 0.24, carY + carH * 0.02);
    ctx.lineTo(carX + carW * 0.40, carY - carH * 0.26);
    ctx.lineTo(carX + carW * 0.60, carY - carH * 0.24);
    ctx.lineTo(carX + carW * 0.74, carY + carH * 0.16);
    ctx.lineTo(carX + carW * 0.98, carY + carH * 0.38);
    ctx.lineTo(carX + carW * 1.02, carY + carH * 0.50);
    ctx.lineTo(carX + carW * 1.00, wheelY - carH * 0.06);
  } else if (archetype === "scion_tuner") {
    // Scion: Compact Kammback / hatchback coupe with steep fast-hatch deck & short overhangs
    ctx.moveTo(carX + carW * 0.04, wheelY - carH * 0.06);
    ctx.lineTo(carX + carW * 0.03, wheelY - carH * 0.42);
    ctx.lineTo(carX + carW * 0.08, wheelY - carH * 0.56);
    ctx.lineTo(carX + carW * 0.25, carY - carH * 0.02); // Fast hatch slope
    ctx.bezierCurveTo(
      carX + carW * 0.40, carY - carH * 0.24,
      carX + carW * 0.56, carY - carH * 0.22,
      carX + carW * 0.68, carY + carH * 0.18
    );
    ctx.quadraticCurveTo(carX + carW * 0.84, carY + carH * 0.26, carX + carW * 0.99, carY + carH * 0.39);
    ctx.lineTo(carX + carW * 1.02, carY + carH * 0.52);
    ctx.lineTo(carX + carW * 0.99, wheelY - carH * 0.06);
  } else if (archetype === "bmw_gt") {
    // BMW M GT: Long sculpted power-dome hood, muscular rear haunches, iconic Hofmeister-kink cabin
    ctx.moveTo(carX + carW * 0.03, wheelY - carH * 0.06);
    ctx.quadraticCurveTo(carX + carW * 0.01, wheelY - carH * 0.24, carX + carW * 0.02, wheelY - carH * 0.46);
    ctx.lineTo(carX + carW * 0.05, wheelY - carH * 0.54);
    ctx.quadraticCurveTo(carX + carW * 0.19, carY + carH * 0.14, carX + carW * 0.28, carY + carH * 0.04);
    ctx.bezierCurveTo(
      carX + carW * 0.42, carY - carH * 0.24,
      carX + carW * 0.58, carY - carH * 0.22,
      carX + carW * 0.67, carY + carH * 0.16
    );
    ctx.quadraticCurveTo(carX + carW * 0.85, carY + carH * 0.23, carX + carW * 0.99, carY + carH * 0.35);
    ctx.lineTo(carX + carW * 1.01, carY + carH * 0.56);
    ctx.lineTo(carX + carW * 0.99, wheelY - carH * 0.06);
  } else if (archetype === "ferrari_berlinetta") {
    // Ferrari Berlinetta: F1 low nosecone, cab-forward teardrop canopy, sculpted flying buttresses
    ctx.moveTo(carX + carW * 0.04, wheelY - carH * 0.06);
    ctx.quadraticCurveTo(carX + carW * 0.01, wheelY - carH * 0.24, carX + carW * 0.01, wheelY - carH * 0.38);
    ctx.lineTo(carX + carW * 0.05, wheelY - carH * 0.48);
    ctx.quadraticCurveTo(carX + carW * 0.17, carY + carH * 0.08, carX + carW * 0.27, carY - carH * 0.04);
    ctx.bezierCurveTo(
      carX + carW * 0.40, carY - carH * 0.30,
      carX + carW * 0.60, carY - carH * 0.28,
      carX + carW * 0.74, carY + carH * 0.15
    );
    ctx.quadraticCurveTo(carX + carW * 0.88, carY + carH * 0.27, carX + carW * 1.02, carY + carH * 0.42);
    ctx.lineTo(carX + carW * 1.03, carY + carH * 0.53);
    ctx.lineTo(carX + carW * 1.00, wheelY - carH * 0.06);
  } else if (archetype === "nissan_gtr") {
    // Nissan GT-R: Tall muscular shoulder line, upright GT-R C-pillar roof, squared Nismo front air dam
    ctx.moveTo(carX + carW * 0.02, wheelY - carH * 0.06);
    ctx.lineTo(carX + carW * 0.01, wheelY - carH * 0.44);
    ctx.lineTo(carX + carW * 0.04, wheelY - carH * 0.58);
    ctx.lineTo(carX + carW * 0.16, carY + carH * 0.14);
    ctx.lineTo(carX + carW * 0.29, carY + carH * 0.02);
    ctx.bezierCurveTo(
      carX + carW * 0.43, carY - carH * 0.24,
      carX + carW * 0.58, carY - carH * 0.22,
      carX + carW * 0.69, carY + carH * 0.17
    );
    ctx.quadraticCurveTo(carX + carW * 0.84, carY + carH * 0.24, carX + carW * 0.99, carY + carH * 0.34);
    ctx.lineTo(carX + carW * 1.01, carY + carH * 0.56);
    ctx.lineTo(carX + carW * 0.99, wheelY - carH * 0.06);
  } else if (archetype === "truck_sport") {
    // Caliber: Lowered Detroit Street-Muscle Sport Pickup (Flat hood, upright cab, distinct rear pickup bed)
    ctx.moveTo(carX + carW * 0.02, wheelY - carH * 0.06);
    ctx.lineTo(carX + carW * 0.02, wheelY - carH * 0.56); // Tailgate vertical face
    ctx.lineTo(carX + carW * 0.42, wheelY - carH * 0.57); // Flat pickup bed top rail
    ctx.lineTo(carX + carW * 0.43, carY - carH * 0.16); // Upright rear cab bulkhead
    ctx.lineTo(carX + carW * 0.62, carY - carH * 0.16); // Flat pickup cab roof
    ctx.lineTo(carX + carW * 0.72, carY + carH * 0.21); // Steep pickup windshield
    ctx.lineTo(carX + carW * 0.98, carY + carH * 0.27); // Chiseled muscular flat truck hood
    ctx.lineTo(carX + carW * 1.01, carY + carH * 0.34); // Tall squared pickup grille
    ctx.lineTo(carX + carW * 1.00, carY + carH * 0.62);
    ctx.lineTo(carX + carW * 0.97, wheelY - carH * 0.06);
  } else if (archetype === "truck_trophy") {
    // Hellion: Lifted Baja Trophy 4x4 Pickup (High suspension clearance, desert flared fenders, open bed)
    ctx.moveTo(carX + carW * 0.02, wheelY - carH * 0.15);
    ctx.lineTo(carX + carW * 0.01, wheelY - carH * 0.62); // Tall tailgate
    ctx.lineTo(carX + carW * 0.41, wheelY - carH * 0.62); // Open desert cargo bed top rail
    ctx.lineTo(carX + carW * 0.43, carY - carH * 0.22); // Upright cab back
    ctx.lineTo(carX + carW * 0.63, carY - carH * 0.22); // Flat trophy cab roof
    ctx.lineTo(carX + carW * 0.73, carY + carH * 0.16); // Upright Baja windshield
    ctx.lineTo(carX + carW * 0.97, carY + carH * 0.22); // Tall desert ram-air hood
    ctx.lineTo(carX + carW * 1.01, carY + carH * 0.30); // Squared heavy grille
    ctx.lineTo(carX + carW * 0.99, carY + carH * 0.56); // Cut-away Baja high-approach bumper
    ctx.lineTo(carX + carW * 0.93, wheelY - carH * 0.15);
  } else {
    // Apex / Valkyrie: GT3 track-honed supercar
    ctx.moveTo(carX + carW * 0.04, wheelY - carH * 0.06);
    ctx.quadraticCurveTo(carX + carW * 0.02, wheelY - carH * 0.18, carX + carW * 0.01, wheelY - carH * 0.32);
    ctx.lineTo(carX + carW * 0.05, wheelY - carH * 0.48);
    ctx.quadraticCurveTo(carX + carW * 0.18, carY + carH * 0.12, carX + carW * 0.28, carY + carH * 0.02);
    ctx.bezierCurveTo(
      carX + carW * 0.42, carY - carH * 0.24,
      carX + carW * 0.60, carY - carH * 0.22,
      carX + carW * 0.72, carY + carH * 0.18
    );
    ctx.quadraticCurveTo(carX + carW * 0.86, carY + carH * 0.28, carX + carW * 0.96, carY + carH * 0.40);
    ctx.lineTo(carX + carW * 1.01, carY + carH * 0.52);
    ctx.lineTo(carX + carW * 1.00, wheelY - carH * 0.06);
  }

  const archPad = archetype === "truck_trophy" ? 9 * scale : 4 * scale;
  const underSillY = archetype === "truck_trophy" ? wheelY - carH * 0.15 : wheelY - carH * 0.06;

  // Front wheel cutout
  ctx.lineTo(frontWheelX + frontWheelR + 6 * scaleX, underSillY);
  ctx.arc(frontWheelX, wheelY - 4 * scaleY, frontWheelR + archPad, 0, Math.PI, true);

  // Underbody side skirt
  ctx.lineTo(rearWheelX + rearWheelR + 6 * scaleX, underSillY);
  // Rear wheel cutout
  ctx.arc(rearWheelX, wheelY - 4 * scaleY, rearWheelR + archPad, 0, Math.PI, true);

  ctx.lineTo(carX + carW * 0.04, underSillY);
  ctx.closePath();

  ctx.fillStyle = bodyFill;
  ctx.shadowColor = "rgba(0,0,0,0.45)";
  ctx.shadowBlur = Math.max(2, 8 * scale);
  ctx.shadowOffsetY = Math.max(1, 3 * scale);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;

  // 5.5 TRUCK BED SEAM, COILOVER SHOCKS & CARGO COVER (Pickups Only)
  if (archetype === "truck_sport" || archetype === "truck_trophy") {
    ctx.save();
    const isTrophy = archetype === "truck_trophy";
    // Bed-to-cab separation seam
    ctx.strokeStyle = "rgba(0, 0, 0, 0.65)";
    ctx.lineWidth = Math.max(1, 2 * scale);
    ctx.beginPath();
    ctx.moveTo(carX + carW * 0.42, isTrophy ? wheelY - carH * 0.62 : wheelY - carH * 0.57);
    ctx.lineTo(carX + carW * 0.42, underSillY - 3 * scaleY);
    ctx.stroke();

    // Dark ribbed bed rail cap along pickup bed top edge
    ctx.fillStyle = "#0f172a";
    ctx.fillRect(carX + carW * 0.02, (isTrophy ? wheelY - carH * 0.62 : wheelY - carH * 0.57) - 2 * scaleY, carW * 0.40, Math.max(2, 3.5 * scaleY));

    // Exposed coilover shock strut inside wheel arches for Baja Trophy Truck
    if (isTrophy) {
      for (const wx of [frontWheelX, rearWheelX]) {
        ctx.strokeStyle = "#f97316";
        ctx.lineWidth = Math.max(1.5, 3 * scale);
        ctx.beginPath();
        ctx.moveTo(wx - 4 * scaleX, wheelY - frontWheelR * 0.95);
        ctx.lineTo(wx - 1 * scaleX, wheelY - 4 * scaleY);
        ctx.stroke();
      }
    }

    // Bed Cargo / Tonneau Cover options (`trunk`)
    const bedSetup = (activeCosmetics.trunk || "").toLowerCase();
    const bedTopY = isTrophy ? wheelY - carH * 0.62 : wheelY - carH * 0.57;
    if (bedSetup.includes("fastback")) {
      ctx.fillStyle = "#181a1f";
      ctx.beginPath();
      ctx.moveTo(carX + carW * 0.42, carY - carH * 0.14);
      ctx.lineTo(carX + carW * 0.03, bedTopY - 2 * scaleY);
      ctx.lineTo(carX + carW * 0.42, bedTopY - 2 * scaleY);
      ctx.closePath();
      ctx.fill();
    } else if (bedSetup.includes("trifold") || bedSetup.includes("tonneau")) {
      ctx.fillStyle = "#12151a";
      ctx.fillRect(carX + carW * 0.025, bedTopY - 5 * scaleY, carW * 0.39, Math.max(2, 4 * scaleY));
    } else if (bedSetup.includes("toolbox")) {
      ctx.fillStyle = "#cbd5e1";
      ctx.fillRect(carX + carW * 0.31, bedTopY - 9 * scaleY, carW * 0.10, Math.max(4, 8 * scaleY));
    } else if (bedSetup.includes("spare") || isTrophy) {
      // Angled full-size desert spare tire protruding above bed rail
      const sx = carX + carW * 0.17;
      const sy = bedTopY - 6 * scaleY;
      ctx.save();
      ctx.translate(sx, sy);
      ctx.rotate(-0.42);
      ctx.fillStyle = "#090d16";
      ctx.fillRect(-16 * scaleX, -6 * scaleY, 32 * scaleX, 12 * scaleY);
      ctx.strokeStyle = "#334155";
      ctx.lineWidth = Math.max(0.8, 1.2 * scale);
      ctx.strokeRect(-16 * scaleX, -6 * scaleY, 32 * scaleX, 12 * scaleY);
      ctx.restore();
    }
    ctx.restore();
  }

  // 6. BODY DECALS & CUSTOM LIVERIES (High contrast & respects Decal Editor settings)
  ctx.save();
  const livery = (activeCosmetics.decalPattern || activeCosmetics.bodyDecals || "None").trim();
  const decalPrimary = activeCosmetics.decalPrimaryColor || "#ffffff";
  const decalSecondary = activeCosmetics.decalSecondaryColor || "#00f0ff";
  const decalAlpha = Math.max(0.2, Math.min(1, (activeCosmetics.decalOpacity ?? 95) / 100));
  const decalScale = Math.max(0.6, Math.min(1.4, (activeCosmetics.decalScale ?? 100) / 100));
  const decalPlacement = activeCosmetics.decalPlacement || "full";
  ctx.globalAlpha = decalAlpha;

  if (livery !== "None" && decalPlacement !== "hood_roof") {
    if (livery === "Timed Carbon Livery" || livery === "Foreign Fuels Livery" || livery === "Touge Drift Slash") {
      ctx.fillStyle = decalPrimary;
      ctx.beginPath();
      ctx.moveTo(carX + carW * 0.34, carY + carH * 0.02);
      ctx.lineTo(carX + carW * (0.34 + 0.11 * decalScale), carY + carH * 0.02);
      ctx.lineTo(carX + carW * 0.30, wheelY - carH * 0.07);
      ctx.lineTo(carX + carW * 0.19, wheelY - carH * 0.07);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = decalSecondary;
      ctx.beginPath();
      ctx.moveTo(carX + carW * 0.47, carY + carH * 0.02);
      ctx.lineTo(carX + carW * (0.47 + 0.07 * decalScale), carY + carH * 0.02);
      ctx.lineTo(carX + carW * 0.39, wheelY - carH * 0.07);
      ctx.lineTo(carX + carW * 0.32, wheelY - carH * 0.07);
      ctx.closePath();
      ctx.fill();
    } else if (livery === "Timed Carbon #67") {
      ctx.fillStyle = decalSecondary;
      ctx.beginPath();
      ctx.moveTo(carX + carW * 0.28, wheelY - carH * 0.05);
      ctx.lineTo(carX + carW * 0.44, wheelY - carH * 0.38);
      ctx.lineTo(carX + carW * 0.62, wheelY - carH * 0.38);
      ctx.lineTo(carX + carW * 0.50, wheelY - carH * 0.05);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = decalPrimary;
      ctx.beginPath();
      ctx.moveTo(carX + carW * 0.42, wheelY - carH * 0.40);
      ctx.lineTo(carX + carW * 0.56, wheelY - carH * 0.40);
      ctx.lineTo(carX + carW * 0.70, wheelY - carH * 0.18);
      ctx.lineTo(carX + carW * 0.60, wheelY - carH * 0.18);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = "#000000";
      ctx.fillRect(carX + carW * 0.28, wheelY - 4 * scaleY, carW * 0.38, Math.max(3, 5 * scaleY));
      ctx.fillStyle = "#ffffff";
      ctx.font = `bold ${Math.max(4, Math.round(4.5 * scale))}px monospace`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("TIMED CARBON", carX + carW * 0.47, wheelY - 1.5 * scaleY);
    } else if (livery === "Works Tri-Stripe") {
      ctx.fillStyle = decalPrimary;
      ctx.fillRect(carX + carW * 0.24, carY + carH * 0.20, carW * 0.56, Math.max(2, 4 * scaleY));
      ctx.fillStyle = "#1d4ed8";
      ctx.fillRect(carX + carW * 0.24, carY + carH * 0.25, carW * 0.56, Math.max(2, 4 * scaleY));
      ctx.fillStyle = decalSecondary;
      ctx.fillRect(carX + carW * 0.24, carY + carH * 0.30, carW * 0.56, Math.max(2, 4 * scaleY));
    } else if (livery === "Scuderia Tricolore") {
      ctx.fillStyle = decalSecondary;
      ctx.fillRect(carX + carW * 0.25, carY + carH * 0.21, carW * 0.54, Math.max(2, 3 * scaleY));
      ctx.fillStyle = decalPrimary;
      ctx.fillRect(carX + carW * 0.25, carY + carH * 0.25, carW * 0.54, Math.max(2, 3 * scaleY));
      ctx.fillStyle = "#ef4444";
      ctx.fillRect(carX + carW * 0.25, carY + carH * 0.29, carW * 0.54, Math.max(2, 3 * scaleY));
    } else if (livery === "Kestrel Racing Stripes" || livery === "Apex Racing Stripes" || livery === "Dual Le Mans Stripes" || livery === "Apex Offset Stripe") {
      ctx.fillStyle = decalPrimary;
      ctx.fillRect(carX + carW * 0.25, carY + carH * 0.18, carW * 0.55, Math.max(2, 5 * scaleY * decalScale));
      ctx.fillStyle = decalSecondary;
      ctx.fillRect(carX + carW * 0.25, carY + carH * 0.25, carW * 0.55, Math.max(1.5, 3 * scaleY));
    } else if (livery === "Cyber Drift Pattern") {
      ctx.strokeStyle = decalPrimary;
      ctx.lineWidth = Math.max(1, 2.5 * scale);
      ctx.beginPath();
      ctx.moveTo(carX + carW * 0.22, wheelY - carH * 0.15);
      ctx.lineTo(carX + carW * 0.36, wheelY - carH * 0.35);
      ctx.lineTo(carX + carW * 0.52, wheelY - carH * 0.20);
      ctx.lineTo(carX + carW * 0.68, wheelY - carH * 0.35);
      ctx.stroke();

      ctx.strokeStyle = decalSecondary;
      ctx.beginPath();
      ctx.moveTo(carX + carW * 0.30, wheelY - carH * 0.12);
      ctx.lineTo(carX + carW * 0.42, wheelY - carH * 0.28);
      ctx.lineTo(carX + carW * 0.58, wheelY - carH * 0.16);
      ctx.stroke();
    } else if (livery === "Carbon Body Accents") {
      ctx.fillStyle = "#12151a";
      ctx.beginPath();
      ctx.moveTo(carX + carW * 0.45, wheelY - carH * 0.08);
      ctx.lineTo(carX + carW * 0.62, wheelY - carH * 0.08);
      ctx.lineTo(carX + carW * 0.66, carY + carH * 0.25);
      ctx.lineTo(carX + carW * 0.52, carY + carH * 0.25);
      ctx.closePath();
      ctx.fill();
    }
  }
  ctx.restore();

  // 6.2. CUSTOM DRAG & DROP BODY SIDE STICKERS
  if (activeCosmetics.customStickers && activeCosmetics.customStickers.length > 0 && carH > 30) {
    ctx.save();
    const sideOriginX = carX + carW * 0.22;
    const sideOriginY = carY + carH * 0.08;
    const sideBoxW = carW * 0.56;
    const sideBoxH = Math.max(20, wheelY - carY - carH * 0.10);
    ctx.translate(sideOriginX, sideOriginY);
    drawZoneStickers(ctx, activeCosmetics.customStickers, "left_side", sideBoxW, sideBoxH);
    ctx.restore();
  }

  // 6.5. DOOR RACING DECALS & NUMBER PLATES (Supports customDoorText & Heritage Roundels)
  const doorLabel = (activeCosmetics.customDoorText || activeCosmetics.doorDecal || "").trim();
  if (doorLabel && doorLabel.toUpperCase() !== "NONE" && carH > 35) {
    ctx.save();
    ctx.globalAlpha = decalAlpha;
    const doorCenterX = carX + carW * 0.48;
    const doorCenterY = carY + carH * 0.42;

    if (livery === "Heritage Roundel") {
      const r = Math.max(9, 13 * scale * decalScale);
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.arc(doorCenterX, doorCenterY, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = decalSecondary;
      ctx.lineWidth = Math.max(1.2, 2 * scale);
      ctx.stroke();
      ctx.fillStyle = "#090d16";
      ctx.font = `900 ${Math.max(7, Math.round(11 * scale))}px sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(doorLabel.replace("#", "").slice(0, 3) || "67", doorCenterX, doorCenterY + 0.5);
    } else if (/^\#?\d{1,3}$/.test(doorLabel) || doorLabel.includes("#01") || doorLabel.includes("07") || doorLabel.includes("APEX")) {
      const numW = Math.max(16, 24 * scaleX * decalScale);
      const numH = Math.max(12, 17 * scaleY * decalScale);
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(doorCenterX - numW / 2, doorCenterY - numH / 2, numW, numH);
      ctx.strokeStyle = decalSecondary;
      ctx.lineWidth = Math.max(1, 1.8 * scale);
      ctx.strokeRect(doorCenterX - numW / 2, doorCenterY - numH / 2, numW, numH);

      ctx.fillStyle = "#000000";
      ctx.font = `900 ${Math.max(7, Math.round(11 * scale))}px monospace`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      const num = doorLabel.replace(/[^0-9A-Z]/gi, "").slice(0, 4) || "01";
      ctx.fillText(num, doorCenterX, doorCenterY);
    } else if (doorLabel.includes("DRIFT")) {
      ctx.translate(doorCenterX, doorCenterY);
      ctx.rotate(-Math.PI / 16);
      ctx.fillStyle = decalSecondary;
      ctx.font = `italic 900 ${Math.max(6, Math.round(9 * scale))}px monospace`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(doorLabel.slice(0, 12), 0, 0);
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 0.8;
      ctx.strokeText(doorLabel.slice(0, 12), 0, 0);
    } else {
      ctx.translate(doorCenterX, doorCenterY);
      ctx.rotate(-Math.PI / 20);
      ctx.fillStyle = "rgba(0,0,0,0.75)";
      ctx.fillRect(-16 * scaleX, -6 * scaleY, 32 * scaleX, 12 * scaleY);
      ctx.fillStyle = decalPrimary;
      ctx.font = `900 ${Math.max(5, Math.round(7.5 * scale))}px monospace`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(doorLabel.slice(0, 10), 0, 0);
    }
    ctx.restore();
  }

  // 7. ARCHETYPE-SPECIFIC WINDOWS & CANOPY
  ctx.save();
  const tintMap: Record<string, string> = {
    "Limo Black 5%": "rgba(15, 23, 42, 0.95)",
    "Chameleon Violet": "rgba(168, 85, 247, 0.75)",
    "Gold Reflective": "rgba(245, 158, 11, 0.70)",
    "Midnight Blue": "rgba(30, 58, 138, 0.85)",
    "Clear Glass": "rgba(203, 213, 225, 0.45)"
  };
  const glassFill = tintMap[activeCosmetics.tint] || "rgba(15, 23, 42, 0.92)";

  ctx.fillStyle = glassFill;
  ctx.strokeStyle = "rgba(255, 255, 255, 0.35)";
  ctx.lineWidth = Math.max(0.8, 1.5 * scale);
  ctx.beginPath();

  if (archetype === "jdm_tuner") {
    // JDM Fastback glass
    ctx.moveTo(carX + carW * 0.28, carY + carH * 0.14);
    ctx.quadraticCurveTo(carX + carW * 0.42, carY - carH * 0.12, carX + carW * 0.58, carY - carH * 0.10);
    ctx.lineTo(carX + carW * 0.70, carY + carH * 0.18);
    ctx.quadraticCurveTo(carX + carW * 0.50, carY + carH * 0.18, carX + carW * 0.28, carY + carH * 0.14);
  } else if (archetype === "american_muscle") {
    // Muscle upright windshield & quarter window
    ctx.moveTo(carX + carW * 0.32, carY + carH * 0.16);
    ctx.lineTo(carX + carW * 0.44, carY - carH * 0.08);
    ctx.lineTo(carX + carW * 0.56, carY - carH * 0.06);
    ctx.lineTo(carX + carW * 0.66, carY + carH * 0.22);
    ctx.lineTo(carX + carW * 0.32, carY + carH * 0.16);
  } else if (archetype === "cyber_hyper") {
    // Jet bubble canopy
    ctx.moveTo(carX + carW * 0.26, carY + carH * 0.06);
    ctx.quadraticCurveTo(carX + carW * 0.44, carY - carH * 0.24, carX + carW * 0.60, carY - carH * 0.22);
    ctx.lineTo(carX + carW * 0.74, carY + carH * 0.12);
    ctx.quadraticCurveTo(carX + carW * 0.50, carY + carH * 0.12, carX + carW * 0.26, carY + carH * 0.06);
  } else if (archetype === "italian_super") {
    // Low mid-engine cockpit
    ctx.moveTo(carX + carW * 0.30, carY + carH * 0.08);
    ctx.quadraticCurveTo(carX + carW * 0.42, carY - carH * 0.18, carX + carW * 0.56, carY - carH * 0.16);
    ctx.lineTo(carX + carW * 0.70, carY + carH * 0.16);
    ctx.quadraticCurveTo(carX + carW * 0.50, carY + carH * 0.16, carX + carW * 0.30, carY + carH * 0.08);
  } else if (archetype === "stealth_fighter") {
    // Angular stealth canopy
    ctx.moveTo(carX + carW * 0.30, carY + carH * 0.10);
    ctx.lineTo(carX + carW * 0.42, carY - carH * 0.16);
    ctx.lineTo(carX + carW * 0.58, carY - carH * 0.14);
    ctx.lineTo(carX + carW * 0.72, carY + carH * 0.18);
    ctx.closePath();
  } else if (archetype === "bmw_gt") {
    // BMW Iconic Hofmeister-Kink C-Pillar Window
    ctx.moveTo(carX + carW * 0.27, carY + carH * 0.14);
    ctx.lineTo(carX + carW * 0.31, carY + carH * 0.06);
    ctx.quadraticCurveTo(carX + carW * 0.43, carY - carH * 0.15, carX + carW * 0.56, carY - carH * 0.13);
    ctx.lineTo(carX + carW * 0.65, carY + carH * 0.16);
    ctx.quadraticCurveTo(carX + carW * 0.48, carY + carH * 0.16, carX + carW * 0.27, carY + carH * 0.14);
  } else if (archetype === "scion_tuner") {
    // Compact Hatchback / Fast Coupe Window
    ctx.moveTo(carX + carW * 0.23, carY + carH * 0.11);
    ctx.quadraticCurveTo(carX + carW * 0.38, carY - carH * 0.15, carX + carW * 0.55, carY - carH * 0.13);
    ctx.lineTo(carX + carW * 0.67, carY + carH * 0.17);
    ctx.quadraticCurveTo(carX + carW * 0.46, carY + carH * 0.16, carX + carW * 0.23, carY + carH * 0.11);
  } else if (archetype === "ferrari_berlinetta") {
    // Cab-Forward Low Berlinetta Canopy
    ctx.moveTo(carX + carW * 0.28, carY + carH * 0.07);
    ctx.quadraticCurveTo(carX + carW * 0.42, carY - carH * 0.20, carX + carW * 0.58, carY - carH * 0.18);
    ctx.lineTo(carX + carW * 0.72, carY + carH * 0.15);
    ctx.quadraticCurveTo(carX + carW * 0.52, carY + carH * 0.15, carX + carW * 0.28, carY + carH * 0.07);
  } else if (archetype === "nissan_gtr") {
    // Crisp Upright GT-R Blacked-Out A-Pillar Greenhouse
    ctx.moveTo(carX + carW * 0.27, carY + carH * 0.13);
    ctx.lineTo(carX + carW * 0.42, carY - carH * 0.14);
    ctx.lineTo(carX + carW * 0.57, carY - carH * 0.13);
    ctx.lineTo(carX + carW * 0.68, carY + carH * 0.16);
    ctx.closePath();
  } else if (archetype === "truck_sport" || archetype === "truck_trophy") {
    // Upright Pickup Truck Cab Side Window & Windshield ending cleanly mid-body!
    const isTrophy = archetype === "truck_trophy";
    const cabTopOff = isTrophy ? -0.17 : -0.11;
    const cabBottomOff = isTrophy ? 0.16 : 0.21;
    ctx.moveTo(carX + carW * 0.45, carY + carH * cabBottomOff);
    ctx.lineTo(carX + carW * 0.45, carY + carH * cabTopOff);
    ctx.lineTo(carX + carW * 0.61, carY + carH * cabTopOff);
    ctx.lineTo(carX + carW * 0.71, carY + carH * cabBottomOff);
    ctx.closePath();
  } else {
    // Standard GT3
    ctx.moveTo(carX + carW * 0.32, carY + carH * 0.08);
    ctx.quadraticCurveTo(carX + carW * 0.44, carY - carH * 0.14, carX + carW * 0.58, carY - carH * 0.12);
    ctx.lineTo(carX + carW * 0.70, carY + carH * 0.16);
    ctx.quadraticCurveTo(carX + carW * 0.52, carY + carH * 0.16, carX + carW * 0.32, carY + carH * 0.08);
  }

  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // B-Pillar & Window divider
  if (archetype === "truck_sport" || archetype === "truck_trophy") {
    ctx.strokeStyle = "#0f172a";
    ctx.lineWidth = Math.max(1, 2.2 * scale);
    ctx.beginPath();
    ctx.moveTo(carX + carW * 0.54, carY - carH * (archetype === "truck_trophy" ? 0.18 : 0.12));
    ctx.lineTo(carX + carW * 0.54, carY + carH * (archetype === "truck_trophy" ? 0.16 : 0.21));
    ctx.stroke();
  } else {
    ctx.strokeStyle = "#0f172a";
    ctx.lineWidth = Math.max(1, 2.5 * scale);
    ctx.beginPath();
    ctx.moveTo(carX + carW * 0.50, carY - carH * 0.10);
    ctx.lineTo(carX + carW * 0.50, carY + carH * 0.16);
    ctx.stroke();
  }

  // Windshield Decal
  if (activeCosmetics.windshieldDecal && activeCosmetics.windshieldDecal !== "NONE" && carH > 40) {
    ctx.fillStyle = "#ffffff";
    ctx.font = `bold ${Math.max(5, Math.round(7 * scale))}px monospace`;
    ctx.save();
    ctx.translate(carX + carW * 0.63, carY + carH * 0.04);
    ctx.rotate(Math.PI / 6);
    ctx.fillText(activeCosmetics.windshieldDecal, -15 * scaleX, 0);
    ctx.restore();
  }

  // Custom Drag & Drop Windshield Wrap Stickers
  if (activeCosmetics.customStickers && activeCosmetics.customStickers.length > 0 && carH > 32) {
    ctx.save();
    ctx.translate(carX + carW * 0.50, carY - carH * 0.08);
    drawZoneStickers(ctx, activeCosmetics.customStickers, "windshield", carW * 0.22, Math.max(16, carH * 0.26));
    ctx.restore();
  }

  // Side Mirror (Mounted onto Door A-Pillar Shoulder — supports Carbon GT, Aero Blade, Chrome Bullet, Body Color, Stock, None)
  const sideMirrorStyle = (activeCosmetics.mirrors || "Carbon GT").toLowerCase();
  if (sideMirrorStyle !== "none") {
    const mx = carX + carW * 0.64;
    const my = carY + carH * 0.145;
    ctx.save();
    // Door mounting arm / A-pillar gusset
    ctx.fillStyle = sideMirrorStyle.includes("chrome") ? "#94a3b8" : "#090d16";
    ctx.beginPath();
    ctx.moveTo(mx - 3 * scaleX, my + 2.5 * scaleY);
    ctx.lineTo(mx + 2 * scaleX, my - 2 * scaleY);
    ctx.lineTo(mx + 4 * scaleX, my + 1.5 * scaleY);
    ctx.lineTo(mx - 1 * scaleX, my + 4.5 * scaleY);
    ctx.closePath();
    ctx.fill();

    if (sideMirrorStyle.includes("chrome") || sideMirrorStyle.includes("bullet")) {
      ctx.fillStyle = "#e2e8f0";
      ctx.beginPath();
      ctx.ellipse(mx + 2 * scaleX, my - 2.5 * scaleY, 5.2 * scaleX, 2.8 * scaleY, -0.08, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#64748b";
      ctx.lineWidth = Math.max(0.7, 0.9 * scale);
      ctx.stroke();
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(mx - 1 * scaleX, my - 3.6 * scaleY, 4.5 * scaleX, 1.0 * scaleY);
    } else if (sideMirrorStyle.includes("aero") || sideMirrorStyle.includes("blade")) {
      ctx.fillStyle = "#0f172a";
      ctx.beginPath();
      ctx.moveTo(mx - 3.5 * scaleX, my - 1.5 * scaleY);
      ctx.lineTo(mx + 4.5 * scaleX, my - 6.5 * scaleY);
      ctx.lineTo(mx + 6.5 * scaleX, my - 1.5 * scaleY);
      ctx.lineTo(mx - 1.5 * scaleX, my + 1.2 * scaleY);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = basePaintHex;
      ctx.fillRect(mx + 0.5 * scaleX, my - 5.2 * scaleY, 4.2 * scaleX, 2.0 * scaleY);
      ctx.fillStyle = "#bae6fd";
      ctx.fillRect(mx - 3.0 * scaleX, my - 2.0 * scaleY, 1.4 * scaleX, 2.5 * scaleY);
    } else {
      ctx.fillStyle = sideMirrorStyle.includes("carbon") ? "#0f172a" : basePaintHex;
      ctx.beginPath();
      ctx.moveTo(mx - 3.5 * scaleX, my - 1.0 * scaleY);
      ctx.quadraticCurveTo(mx + 2 * scaleX, my - 6.5 * scaleY, mx + 6 * scaleX, my - 2.5 * scaleY);
      ctx.lineTo(mx + 5 * scaleX, my + 1.2 * scaleY);
      ctx.lineTo(mx - 2.5 * scaleX, my + 1.5 * scaleY);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = "rgba(255,255,255,0.28)";
      ctx.lineWidth = Math.max(0.6, 0.8 * scale);
      ctx.stroke();
      ctx.fillStyle = "#bae6fd";
      ctx.fillRect(mx - 3.2 * scaleX, my - 1.5 * scaleY, 1.2 * scaleX, 2.4 * scaleY);
    }
    ctx.restore();
  }
  ctx.restore();

  // 8. HOOD FEATURES & SCOOPS
  const hoodLower = (activeCosmetics.hood || "").toLowerCase();
  if (
    archetype === "american_muscle" ||
    hoodLower.includes("blower") ||
    hoodLower.includes("shaker") ||
    hoodLower.includes("supercharger") ||
    hoodLower.includes("double scoop")
  ) {
    // Protruding chrome supercharger blower / shaker scoop on hood
    ctx.save();
    const blowerX = carX + carW * 0.76;
    const blowerY = archetype === "truck_trophy" ? carY + carH * 0.16 : carY + carH * 0.20;
    ctx.fillStyle = "#334155";
    ctx.fillRect(blowerX, blowerY - 7 * scaleY, 20 * scaleX, 9 * scaleY);
    ctx.fillStyle = "#cbd5e1";
    ctx.beginPath();
    ctx.moveTo(blowerX + 20 * scaleX, blowerY - 10 * scaleY);
    ctx.lineTo(blowerX + 26 * scaleX, blowerY - 12 * scaleY);
    ctx.lineTo(blowerX + 26 * scaleX, blowerY - 2 * scaleY);
    ctx.lineTo(blowerX + 20 * scaleX, blowerY + 2 * scaleY);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#ef4444";
    ctx.fillRect(blowerX + 23 * scaleX, blowerY - 9 * scaleY, 2 * scaleX, 2.5 * scaleY);
    ctx.fillRect(blowerX + 23 * scaleX, blowerY - 5 * scaleY, 2 * scaleX, 2.5 * scaleY);
    ctx.restore();
  } else if (archetype === "truck_sport" || archetype === "truck_trophy") {
    // Muscular raised truck power-dome cowl / desert louvers
    ctx.fillStyle = "#181a1f";
    ctx.fillRect(carX + carW * 0.75, carY + carH * 0.19, 18 * scaleX, 4 * scaleY);
    ctx.fillRect(carX + carW * 0.78, carY + carH * 0.25, 14 * scaleX, 2.5 * scaleY);
  } else if (archetype === "jdm_tuner") {
    // JDM Front intercooler cutout & hood heat extraction vents
    ctx.fillStyle = "#09090b";
    ctx.fillRect(carX + carW * 0.94, wheelY - carH * 0.22, 14 * scaleX, 8 * scaleY);
    ctx.strokeStyle = "#00f0ff";
    ctx.lineWidth = Math.max(0.8, 1 * scale);
    ctx.strokeRect(carX + carW * 0.94, wheelY - carH * 0.22, 14 * scaleX, 8 * scaleY);
    // Vents
    ctx.fillStyle = "#1e293b";
    ctx.fillRect(carX + carW * 0.78, carY + carH * 0.26, 12 * scaleX, 2.5 * scaleY);
    ctx.fillRect(carX + carW * 0.81, carY + carH * 0.31, 10 * scaleX, 2.5 * scaleY);
  } else if (activeCosmetics.hood === "Double Scoop") {
    // Twin raised velocity cowl induction scoops
    ctx.fillStyle = "#181a1f";
    ctx.strokeStyle = "#f59e0b";
    ctx.lineWidth = Math.max(0.8, 1 * scale);
    ctx.fillRect(carX + carW * 0.74, carY + carH * 0.22, carW * 0.08, Math.max(2, 6 * scaleY));
    ctx.strokeRect(carX + carW * 0.74, carY + carH * 0.22, carW * 0.08, Math.max(2, 6 * scaleY));
    ctx.fillStyle = "#ef4444";
    ctx.fillRect(carX + carW * 0.79, carY + carH * 0.23, carW * 0.02, Math.max(1, 4 * scaleY));
  } else if (activeCosmetics.hood === "Vented Carbon" || archetype === "gt3_prototype") {
    ctx.fillStyle = "#12151a";
    ctx.fillRect(carX + carW * 0.74, carY + carH * 0.24, carW * 0.08, Math.max(1, 4 * scaleY));
    ctx.fillRect(carX + carW * 0.76, carY + carH * 0.30, carW * 0.06, Math.max(1, 3 * scaleY));
  } else if (archetype === "nissan_gtr") {
    // Exposed Front-Mount Intercooler + Dual Nismo Hood Extraction Vents + Fender Gill
    ctx.fillStyle = "#09090b";
    ctx.fillRect(carX + carW * 0.93, wheelY - carH * 0.24, 15 * scaleX, 10 * scaleY);
    ctx.strokeStyle = "#cbd5e1";
    ctx.lineWidth = Math.max(0.8, 1 * scale);
    ctx.strokeRect(carX + carW * 0.93, wheelY - carH * 0.24, 15 * scaleX, 10 * scaleY);
    ctx.fillStyle = "#ef4444";
    ctx.fillRect(carX + carW * 0.75, carY + carH * 0.23, 12 * scaleX, 2.5 * scaleY);
    ctx.fillStyle = "#0f172a";
    ctx.fillRect(carX + carW * 0.67, wheelY - carH * 0.36, 3 * scaleX, 10 * scaleY);
  } else if (archetype === "bmw_gt") {
    // BMW M Power-Dome Hood + Kidney Grille Profile & M Fender Vent
    ctx.fillStyle = "#090d16";
    ctx.fillRect(carX + carW * 0.96, wheelY - carH * 0.32, 6 * scaleX, 14 * scaleY);
    ctx.strokeStyle = "#38bdf8";
    ctx.lineWidth = Math.max(0.8, 1 * scale);
    ctx.strokeRect(carX + carW * 0.96, wheelY - carH * 0.32, 6 * scaleX, 14 * scaleY);
    ctx.fillStyle = "#1e293b";
    ctx.fillRect(carX + carW * 0.72, carY + carH * 0.22, 16 * scaleX, 3 * scaleY);
  } else if (archetype === "ferrari_berlinetta") {
    // Scuderia Side Intake Scoop + Glass Mid-Engine V8 Louver Deck
    ctx.fillStyle = "#09090b";
    ctx.beginPath();
    ctx.moveTo(carX + carW * 0.36, wheelY - carH * 0.36);
    ctx.lineTo(carX + carW * 0.45, wheelY - carH * 0.38);
    ctx.lineTo(carX + carW * 0.42, wheelY - carH * 0.22);
    ctx.lineTo(carX + carW * 0.35, wheelY - carH * 0.24);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "rgba(56, 189, 248, 0.35)";
    ctx.fillRect(carX + carW * 0.16, carY + carH * 0.08, carW * 0.10, Math.max(3, 9 * scaleY));
    ctx.fillStyle = "#ef4444";
    ctx.fillRect(carX + carW * 0.18, carY + carH * 0.11, carW * 0.06, Math.max(2, 4 * scaleY));
  } else if (archetype === "scion_tuner") {
    // Scion Front Brake Duct & Rocket Bunny Arch Trim
    ctx.fillStyle = "#09090b";
    ctx.fillRect(carX + carW * 0.93, wheelY - carH * 0.20, 12 * scaleX, 7 * scaleY);
    ctx.fillStyle = "#f59e0b";
    ctx.fillRect(carX + carW * 0.92, wheelY - carH * 0.11, 16 * scaleX, 2 * scaleY);
  } else if (activeCosmetics.hood === "Glass Engine Window" || archetype === "italian_super") {
    // Glass engine cover showing glowing V12 / V8
    ctx.fillStyle = "rgba(56, 189, 248, 0.35)";
    ctx.strokeStyle = "#38bdf8";
    ctx.lineWidth = Math.max(0.8, 1 * scale);
    ctx.fillRect(carX + carW * 0.18, carY + carH * 0.08, carW * 0.09, Math.max(3, 10 * scaleY));
    ctx.strokeRect(carX + carW * 0.18, carY + carH * 0.08, carW * 0.09, Math.max(3, 10 * scaleY));
    // Internal glowing cylinder head
    ctx.fillStyle = "#ef4444";
    ctx.fillRect(carX + carW * 0.20, carY + carH * 0.11, carW * 0.05, Math.max(2, 4 * scaleY));
  } else if (archetype === "british_gt") {
    // British GT chrome fender gill / strake
    ctx.fillStyle = "#cbd5e1";
    ctx.fillRect(carX + carW * 0.65, wheelY - carH * 0.35, 12 * scaleX, 2 * scaleY);
    ctx.fillStyle = "#475569";
    ctx.fillRect(carX + carW * 0.65, wheelY - carH * 0.30, 8 * scaleX, 1.5 * scaleY);
  }

  // 9. ROOF FEATURES (Sharkfin / Scoop / Roof Lip)
  if (archetype === "cyber_hyper") {
    // Central aero stabilizing dorsal fin extending from canopy to rear
    ctx.fillStyle = "#0f172a";
    ctx.beginPath();
    ctx.moveTo(carX + carW * 0.10, wheelY - carH * 0.58);
    ctx.lineTo(carX + carW * 0.36, carY - carH * 0.28);
    ctx.lineTo(carX + carW * 0.46, carY - carH * 0.22);
    ctx.lineTo(carX + carW * 0.34, carY - carH * 0.14);
    ctx.lineTo(carX + carW * 0.10, wheelY - carH * 0.44);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "#00f0ff";
    ctx.lineWidth = Math.max(0.8, 1.5 * scale);
    ctx.stroke();
  } else if (archetype === "boxer_track") {
    // Teardrop curved roof with rear intercooler vents
    ctx.fillStyle = "#1e293b";
    ctx.fillRect(carX + carW * 0.20, carY + carH * 0.04, 18 * scaleX, 2.5 * scaleY);
    ctx.fillRect(carX + carW * 0.22, carY + carH * 0.09, 14 * scaleX, 2.5 * scaleY);
  } else if (archetype === "stealth_fighter") {
    // Dual angled stealth vertical stabilizer tail fins
    ctx.fillStyle = "#0f172a";
    ctx.strokeStyle = "#38bdf8";
    ctx.lineWidth = Math.max(0.8, 1 * scale);
    ctx.beginPath();
    ctx.moveTo(carX + carW * 0.06, wheelY - carH * 0.48);
    ctx.lineTo(carX + carW * 0.12, wheelY - carH * 0.78);
    ctx.lineTo(carX + carW * 0.18, wheelY - carH * 0.78);
    ctx.lineTo(carX + carW * 0.16, wheelY - carH * 0.48);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (archetype === "truck_sport" || archetype === "truck_trophy") {
    // Truck Cab Roof Hardware (Lightbars, Expedition Rack, Amber Cab Markers)
    const cabRoofY = archetype === "truck_trophy" ? carY - carH * 0.22 : carY - carH * 0.16;
    const roofFrontLower = (activeCosmetics.roofFront || "").toLowerCase();
    const roofLower = (activeCosmetics.roof || "").toLowerCase();
    if (roofLower.includes("rack") || roofLower.includes("overland")) {
      ctx.fillStyle = "#0f172a";
      ctx.fillRect(carX + carW * 0.44, cabRoofY - 5 * scaleY, carW * 0.18, Math.max(2, 4 * scaleY));
    }
    if (roofFrontLower.includes("lightbar") || roofFrontLower.includes("pod")) {
      ctx.fillStyle = "#0f172a";
      ctx.fillRect(carX + carW * 0.60, cabRoofY - 6 * scaleY, 8 * scaleX, 5 * scaleY);
      ctx.fillStyle = "#facc15";
      ctx.shadowColor = "#facc15";
      ctx.shadowBlur = Math.max(2, 6 * scale);
      ctx.fillRect(carX + carW * 0.65, cabRoofY - 5.5 * scaleY, 4 * scaleX, 4 * scaleY);
      ctx.shadowBlur = 0;
    } else if (roofFrontLower.includes("marker") || roofFrontLower.includes("sunvisor")) {
      ctx.fillStyle = roofFrontLower.includes("marker") ? "#f59e0b" : darkenColor(basePaintHex, 25);
      ctx.fillRect(carX + carW * 0.61, cabRoofY - 3 * scaleY, 7 * scaleX, 3.5 * scaleY);
    }
  } else if (activeCosmetics.roof === "Roof Scoop" || archetype === "gt3_prototype") {
    ctx.fillStyle = "#181a1f";
    ctx.beginPath();
    ctx.moveTo(carX + carW * 0.50, carY - carH * 0.25);
    ctx.lineTo(carX + carW * 0.58, carY - carH * 0.25);
    ctx.lineTo(carX + carW * 0.56, carY - carH * 0.18);
    ctx.lineTo(carX + carW * 0.48, carY - carH * 0.18);
    ctx.closePath();
    ctx.fill();
  }

  // 10. AERODYNAMIC SPOILERS (Varied by cosmetics & archetype)
  ctx.save();
  const spoiler = activeCosmetics.spoiler !== undefined 
    ? activeCosmetics.spoiler 
    : (archetype === "jdm_tuner" ? "Ducktail" : archetype === "cyber_hyper" ? "Shark Fin Stabilizer" : archetype === "boxer_track" ? "Whaletail" : "GT Wing");

  const spoilerLower = spoiler.toLowerCase();
  const isPickupTruck = archetype === "truck_sport" || archetype === "truck_trophy";

  if (activeCosmetics.spoiler === "None") {
    // Explicitly removed: clean rear deck / pickup bed
  } else if (isPickupTruck) {
    const isTrophy = archetype === "truck_trophy";
    const bedRailY = isTrophy ? wheelY - carH * 0.62 : wheelY - carH * 0.57;
    const cabRoofY = isTrophy ? carY - carH * 0.22 : carY - carH * 0.16;
    if (spoilerLower.includes("chase") || spoilerLower.includes("rollbar")) {
      // Tubular Baja Chase Rack / Sport Rollbar mounted behind cab into the pickup bed!
      ctx.strokeStyle = "#1e293b";
      ctx.lineWidth = Math.max(1.8, 3.2 * scale);
      ctx.beginPath();
      ctx.moveTo(carX + carW * 0.40, bedRailY);
      ctx.lineTo(carX + carW * 0.37, cabRoofY + 2 * scaleY);
      ctx.lineTo(carX + carW * 0.31, cabRoofY + 2 * scaleY);
      ctx.lineTo(carX + carW * 0.16, bedRailY);
      ctx.stroke();
      // KC Flood Spots on rollbar top
      ctx.fillStyle = "#facc15";
      ctx.beginPath();
      ctx.arc(carX + carW * 0.35, cabRoofY - 1 * scaleY, Math.max(2, 3.5 * scale), 0, Math.PI * 2);
      ctx.fill();
    } else if (spoilerLower.includes("cab-top")) {
      // Cab-top wing at rear of pickup cab roof
      ctx.fillStyle = "#0f172a";
      ctx.fillRect(carX + carW * 0.38, cabRoofY - 6 * scaleY, carW * 0.11, Math.max(2, 4 * scaleY));
    } else if (spoilerLower.includes("gt wing") || spoilerLower.includes("bed-rail")) {
      // Bed-rail / Tailgate GT Wing seated right on the pickup bed rail
      ctx.fillStyle = "#0f172a";
      ctx.fillRect(carX + carW * 0.06, bedRailY - 18 * scaleY, 3 * scaleX, 18 * scaleY);
      ctx.fillRect(carX + carW * 0.01, bedRailY - 22 * scaleY, carW * 0.14, Math.max(2, 4.5 * scaleY));
    } else {
      // Tailgate Wickerbill / Ducktail lip mounted on rear tailgate top
      ctx.fillStyle = "#0f172a";
      ctx.beginPath();
      ctx.moveTo(carX + carW * 0.01, bedRailY);
      ctx.lineTo(carX - carW * 0.01, bedRailY - 9 * scaleY);
      ctx.lineTo(carX + carW * 0.06, bedRailY);
      ctx.closePath();
      ctx.fill();
    }
  } else if (spoiler === "Whaletail" || (archetype === "boxer_track" && (!activeCosmetics.spoiler || activeCosmetics.spoiler === "Whaletail"))) {
    // Classic Boxer Turbo Whaletail / Tea-tray rear wing
    ctx.fillStyle = "#09090b";
    ctx.strokeStyle = "#475569";
    ctx.lineWidth = Math.max(0.8, 1 * scale);
    ctx.beginPath();
    ctx.moveTo(carX + carW * 0.00, wheelY - carH * 0.54);
    ctx.lineTo(carX + carW * 0.14, wheelY - carH * 0.60);
    ctx.lineTo(carX + carW * 0.16, wheelY - carH * 0.50);
    ctx.lineTo(carX + carW * 0.04, wheelY - carH * 0.46);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Louver slits
    ctx.fillStyle = "#000000";
    ctx.fillRect(carX + carW * 0.03, wheelY - carH * 0.53, 20 * scaleX, 2 * scaleY);
    ctx.fillRect(carX + carW * 0.04, wheelY - carH * 0.50, 18 * scaleX, 2 * scaleY);
  } else if (spoiler === "GT Wing" || (archetype === "gt3_prototype" && (!activeCosmetics.spoiler || activeCosmetics.spoiler === "GT Wing"))) {
    // High-mount swan neck carbon GT wing
    ctx.fillStyle = "#12151a";
    ctx.strokeStyle = "#334155";
    ctx.lineWidth = Math.max(0.8, 1 * scale);

    ctx.beginPath();
    ctx.moveTo(carX + carW * 0.08, wheelY - carH * 0.48);
    ctx.bezierCurveTo(carX + carW * 0.05, wheelY - carH * 0.68, carX + carW * 0.07, wheelY - carH * 0.82, carX + carW * 0.11, wheelY - carH * 0.85);
    ctx.lineTo(carX + carW * 0.13, wheelY - carH * 0.85);
    ctx.bezierCurveTo(carX + carW * 0.09, wheelY - carH * 0.82, carX + carW * 0.07, wheelY - carH * 0.68, carX + carW * 0.10, wheelY - carH * 0.48);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Wing blade & endplates
    ctx.beginPath();
    ctx.moveTo(carX + carW * 0.01, wheelY - carH * 0.90);
    ctx.quadraticCurveTo(carX + carW * 0.11, wheelY - carH * 0.98, carX + carW * 0.22, wheelY - carH * 0.90);
    ctx.lineTo(carX + carW * 0.21, wheelY - carH * 0.82);
    ctx.quadraticCurveTo(carX + carW * 0.11, wheelY - carH * 0.90, carX + carW * 0.02, wheelY - carH * 0.82);
    ctx.closePath();
    ctx.fillStyle = "#0f172a";
    ctx.fill();
    ctx.stroke();
  } else if (spoiler === "Hyper TimeAttack") {
    // Extreme Time Attack High-Mount Wing with dual blades and massive endplates
    ctx.fillStyle = "#0f172a";
    ctx.strokeStyle = "#38bdf8";
    ctx.lineWidth = Math.max(0.8, 1.2 * scale);
    ctx.fillRect(carX + carW * 0.07, wheelY - carH * 0.88, 4 * scaleX, carH * 0.38);
    ctx.fillRect(carX - carW * 0.02, wheelY - carH * 0.94, carW * 0.24, Math.max(2, 4 * scaleY));
    ctx.fillRect(carX, wheelY - carH * 0.86, carW * 0.20, Math.max(2, 3 * scaleY));
    ctx.fillStyle = "#38bdf8";
    ctx.fillRect(carX - carW * 0.02, wheelY - carH * 0.98, 3 * scaleX, Math.max(6, 14 * scaleY));
    ctx.fillRect(carX + carW * 0.21, wheelY - carH * 0.98, 3 * scaleX, Math.max(6, 14 * scaleY));
  } else if (spoiler === "Carbon Blade") {
    // Sleek low-mount carbon aero blade
    ctx.fillStyle = "#0f172a";
    ctx.strokeStyle = "#38bdf8";
    ctx.lineWidth = Math.max(0.8, 1 * scale);
    ctx.fillRect(carX + carW * 0.03, wheelY - carH * 0.62, carW * 0.14, Math.max(2, 4 * scaleY));
    ctx.strokeRect(carX + carW * 0.03, wheelY - carH * 0.62, carW * 0.14, Math.max(2, 4 * scaleY));
    ctx.fillStyle = "#020617";
    ctx.fillRect(carX + carW * 0.06, wheelY - carH * 0.52, 3 * scaleX, carH * 0.10);
    ctx.fillRect(carX + carW * 0.12, wheelY - carH * 0.52, 3 * scaleX, carH * 0.10);
  } else if (spoiler === "Stock Lip") {
    // Subtle molded trunk lip
    ctx.fillStyle = "#09090b";
    ctx.fillRect(carX + carW * 0.02, wheelY - carH * 0.50, carW * 0.06, Math.max(2, 3 * scaleY));
  } else if (spoiler === "Ducktail" || archetype === "jdm_tuner") {
    // Bold molded ducktail
    ctx.fillStyle = "#12151a";
    ctx.beginPath();
    ctx.moveTo(carX + carW * 0.02, wheelY - carH * 0.50);
    ctx.lineTo(carX + carW * 0.08, wheelY - carH * 0.65);
    ctx.lineTo(carX + carW * 0.11, wheelY - carH * 0.50);
    ctx.closePath();
    ctx.fill();
  } else if (archetype === "outlaw_dragster") {
    // Pro-Mod drag aluminum wing with tall vertical endplates
    ctx.fillStyle = "#0f172a";
    ctx.strokeStyle = "#94a3b8";
    ctx.lineWidth = Math.max(0.8, 1.2 * scale);
    ctx.beginPath();
    ctx.moveTo(carX - carW * 0.02, wheelY - carH * 0.60);
    ctx.lineTo(carX + carW * 0.12, wheelY - carH * 0.68);
    ctx.lineTo(carX + carW * 0.14, wheelY - carH * 0.58);
    ctx.lineTo(carX + carW * 0.02, wheelY - carH * 0.50);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Chrome Wheelie Bar extending out the rear
    ctx.strokeStyle = "#cbd5e1";
    ctx.lineWidth = Math.max(1, 2 * scale);
    ctx.beginPath();
    ctx.moveTo(carX + carW * 0.10, wheelY - carH * 0.08);
    ctx.lineTo(carX - carW * 0.12, wheelY - carH * 0.04);
    ctx.stroke();
    // Wheelie Bar Wheel
    ctx.fillStyle = "#ef4444";
    ctx.beginPath();
    ctx.arc(carX - carW * 0.12, wheelY - carH * 0.04, Math.max(2, 4 * scale), 0, Math.PI * 2);
    ctx.fill();
  } else if (archetype === "cyber_hyper") {
    // Central Le Mans Dorsal Shark Fin Stabilizer
    ctx.fillStyle = "rgba(15, 23, 42, 0.9)";
    ctx.strokeStyle = "#00f0ff";
    ctx.lineWidth = Math.max(0.8, 1.2 * scale);
    ctx.beginPath();
    ctx.moveTo(carX + carW * 0.28, carY - carH * 0.12);
    ctx.lineTo(carX + carW * 0.12, carY - carH * 0.40);
    ctx.lineTo(carX + carW * 0.10, wheelY - carH * 0.52);
    ctx.lineTo(carX + carW * 0.22, wheelY - carH * 0.52);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (spoiler === "Carbon Blade") {
    ctx.fillStyle = "#0f172a";
    ctx.fillRect(carX + carW * 0.02, wheelY - carH * 0.56, carW * 0.10, Math.max(2, 6 * scaleY));
  }
  ctx.restore();

  // EXPOSED HOOD BLOWER FOR OUTLAW DRAGSTER
  if (archetype === "outlaw_dragster") {
    ctx.save();
    // Massive Chrome Supercharger Blower Case
    ctx.fillStyle = "#e2e8f0";
    ctx.strokeStyle = "#475569";
    ctx.lineWidth = Math.max(0.8, 1.2 * scale);
    ctx.fillRect(carX + carW * 0.72, carY + carH * 0.06, carW * 0.10, carH * 0.24);
    ctx.strokeRect(carX + carW * 0.72, carY + carH * 0.06, carW * 0.10, carH * 0.24);
    // Red Butterfly Scoop Hat
    ctx.fillStyle = "#ef4444";
    ctx.beginPath();
    ctx.moveTo(carX + carW * 0.70, carY + carH * 0.06);
    ctx.lineTo(carX + carW * 0.84, carY - carH * 0.02);
    ctx.lineTo(carX + carW * 0.84, carY + carH * 0.06);
    ctx.closePath();
    ctx.fill();
    // Blower Belt Pulley
    ctx.fillStyle = "#1e293b";
    ctx.beginPath();
    ctx.arc(carX + carW * 0.82, carY + carH * 0.18, Math.max(2, 5 * scale), 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // VINTAGE CLASSIC CHROME DETAILS FOR HEIRLOOM
  if (archetype === "vintage_speedster") {
    ctx.save();
    // Chrome side spear trim
    ctx.strokeStyle = "#e2e8f0";
    ctx.lineWidth = Math.max(1, 2 * scale);
    ctx.beginPath();
    ctx.moveTo(carX + carW * 0.15, wheelY - carH * 0.28);
    ctx.quadraticCurveTo(carX + carW * 0.55, wheelY - carH * 0.32, carX + carW * 0.94, wheelY - carH * 0.26);
    ctx.stroke();
    // Chrome bullet mirror
    ctx.fillStyle = "#f8fafc";
    ctx.beginPath();
    ctx.arc(carX + carW * 0.65, carY + carH * 0.16, Math.max(2, 4 * scale), 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // LUXURY WATERFALL GRILLE FOR SPECTER
  if (archetype === "luxury_hyper") {
    ctx.save();
    ctx.fillStyle = "#f8fafc";
    ctx.strokeStyle = "#94a3b8";
    ctx.lineWidth = Math.max(0.6, 1 * scale);
    const grilleX = carX + carW * 0.96;
    const grilleY = carY + carH * 0.28;
    const grilleW = carW * 0.04;
    const grilleH = carH * 0.30;
    ctx.fillRect(grilleX, grilleY, grilleW, grilleH);
    ctx.strokeRect(grilleX, grilleY, grilleW, grilleH);
    // Vertical chrome vanes
    ctx.strokeStyle = "#475569";
    for (let v = 1; v < 4; v++) {
      ctx.beginPath();
      ctx.moveTo(grilleX + (grilleW / 4) * v, grilleY);
      ctx.lineTo(grilleX + (grilleW / 4) * v, grilleY + grilleH);
      ctx.stroke();
    }
    ctx.restore();
  }

  // 11. HEADLIGHTS & TAILLIGHTS (Archetype-specific light designs)
  ctx.save();
  
  if (archetype === "cyber_hyper") {
    // Continuous Cyber Lightblade
    ctx.fillStyle = "#00f0ff";
    ctx.shadowColor = "#00f0ff";
    ctx.shadowBlur = Math.max(2, 10 * scale);
    ctx.fillRect(carX + carW * 0.88, carY + carH * 0.32, carW * 0.12, Math.max(2, 3 * scaleY));
    
    // Rear red neon blade
    ctx.fillStyle = "#ef4444";
    ctx.shadowColor = "#ef4444";
    ctx.fillRect(carX + carW * 0.01, wheelY - carH * 0.44, carW * 0.08, Math.max(2, 3 * scaleY));
    ctx.shadowBlur = 0;
  } else if (archetype === "american_muscle" || archetype === "outlaw_dragster" || archetype === "truck_sport" || archetype === "truck_trophy") {
    // Aggressive muscle / pickup headlights & tall tailgate vertical lamps
    const isTrophy = archetype === "truck_trophy";
    ctx.fillStyle = "#0f172a";
    ctx.fillRect(carX + carW * 0.94, carY + carH * (isTrophy ? 0.28 : 0.34), carW * 0.06, Math.max(3, 12 * scaleY));
    ctx.fillStyle = lightHex;
    ctx.shadowColor = lightHex;
    ctx.shadowBlur = Math.max(2, 8 * scale);
    ctx.beginPath();
    ctx.arc(carX + carW * 0.96, carY + carH * (isTrophy ? 0.32 : 0.38), Math.max(1.5, 3.5 * scale), 0, Math.PI * 2);
    ctx.arc(carX + carW * 0.98, carY + carH * (isTrophy ? 0.38 : 0.44), Math.max(1.5, 3.5 * scale), 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;

    // 3-bar vertical taillights
    const tlY = isTrophy ? wheelY - carH * 0.56 : wheelY - carH * 0.46;
    ctx.fillStyle = "#ef4444";
    ctx.shadowColor = "#ef4444";
    ctx.shadowBlur = Math.max(2, 6 * scale);
    ctx.fillRect(carX + carW * 0.01, tlY, Math.max(1, 2 * scaleX), Math.max(3, 12 * scaleY));
    ctx.fillRect(carX + carW * 0.03, tlY, Math.max(1, 2 * scaleX), Math.max(3, 12 * scaleY));
    ctx.fillRect(carX + carW * 0.05, tlY, Math.max(1, 2 * scaleX), Math.max(3, 12 * scaleY));
    ctx.shadowBlur = 0;
  } else if (archetype === "vintage_speedster") {
    // Large round vintage chrome bucket headlamps
    ctx.fillStyle = "#f8fafc";
    ctx.beginPath();
    ctx.arc(carX + carW * 0.96, carY + carH * 0.40, Math.max(3, 6 * scale), 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = lightHex;
    ctx.shadowColor = lightHex;
    ctx.shadowBlur = Math.max(2, 8 * scale);
    ctx.beginPath();
    ctx.arc(carX + carW * 0.96, carY + carH * 0.40, Math.max(2, 4.5 * scale), 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;

    // Vintage round teardrop taillight
    ctx.fillStyle = "#ef4444";
    ctx.shadowColor = "#ef4444";
    ctx.shadowBlur = Math.max(2, 6 * scale);
    ctx.beginPath();
    ctx.arc(carX + carW * 0.04, wheelY - carH * 0.38, Math.max(2, 3.5 * scale), 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
  } else if (archetype === "bmw_gt") {
    // Iconic BMW Dual Angel-Eye Halo Headlights + L-Bar Taillight
    ctx.strokeStyle = lightHex;
    ctx.shadowColor = lightHex;
    ctx.shadowBlur = Math.max(2, 8 * scale);
    ctx.lineWidth = Math.max(1, 2 * scale);
    ctx.beginPath();
    ctx.arc(carX + carW * 0.90, carY + carH * 0.36, Math.max(1.5, 3.2 * scale), 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(carX + carW * 0.94, carY + carH * 0.38, Math.max(1.5, 3.2 * scale), 0, Math.PI * 2);
    ctx.stroke();
    ctx.shadowBlur = 0;

    ctx.fillStyle = "#ef4444";
    ctx.shadowColor = "#ef4444";
    ctx.shadowBlur = Math.max(2, 8 * scale);
    ctx.fillRect(carX + carW * 0.02, wheelY - carH * 0.48, carW * 0.06, Math.max(2, 3.5 * scaleY));
    ctx.fillRect(carX + carW * 0.02, wheelY - carH * 0.51, Math.max(2, 3 * scaleX), Math.max(2, 6 * scaleY));
    ctx.shadowBlur = 0;
  } else if (archetype === "nissan_gtr" || archetype === "ferrari_berlinetta") {
    // Sharp swept LED Headlight + Signature Twin Round Afterburner Taillights
    ctx.fillStyle = "#0f172a";
    ctx.beginPath();
    ctx.ellipse(carX + carW * 0.89, carY + carH * 0.36, Math.max(2, 11 * scaleX), Math.max(1.5, 5 * scaleY), -Math.PI / 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = lightHex;
    ctx.shadowColor = lightHex;
    ctx.shadowBlur = Math.max(2, 8 * scale);
    ctx.beginPath();
    ctx.arc(carX + carW * 0.91, carY + carH * 0.36, Math.max(1.5, 3.0 * scale), 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = "#ef4444";
    ctx.shadowColor = "#ef4444";
    ctx.lineWidth = Math.max(1.2, 2.2 * scale);
    ctx.beginPath();
    ctx.arc(carX + carW * 0.03, wheelY - carH * 0.46, Math.max(2, 3.8 * scale), 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(carX + carW * 0.065, wheelY - carH * 0.47, Math.max(1.5, 2.9 * scale), 0, Math.PI * 2);
    ctx.stroke();
    ctx.shadowBlur = 0;
  } else if (archetype === "scion_tuner") {
    // Aggressive Boomerang Headlights & Hatch Boomerang Tails
    ctx.fillStyle = lightHex;
    ctx.shadowColor = lightHex;
    ctx.shadowBlur = Math.max(2, 8 * scale);
    ctx.beginPath();
    ctx.moveTo(carX + carW * 0.86, carY + carH * 0.37);
    ctx.lineTo(carX + carW * 0.96, carY + carH * 0.36);
    ctx.lineTo(carX + carW * 0.93, carY + carH * 0.41);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = "#ef4444";
    ctx.shadowColor = "#ef4444";
    ctx.beginPath();
    ctx.moveTo(carX + carW * 0.03, wheelY - carH * 0.50);
    ctx.lineTo(carX + carW * 0.09, wheelY - carH * 0.43);
    ctx.lineTo(carX + carW * 0.04, wheelY - carH * 0.42);
    ctx.closePath();
    ctx.fill();
    ctx.shadowBlur = 0;
  } else {
    // Sleek LED projector eyeliner
    ctx.fillStyle = "#0f172a";
    ctx.beginPath();
    ctx.ellipse(carX + carW * 0.88, carY + carH * 0.36, Math.max(2, 12 * scaleX), Math.max(1.5, 6 * scaleY), -Math.PI / 8, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = lightHex;
    ctx.shadowColor = lightHex;
    ctx.shadowBlur = Math.max(2, 8 * scale);
    ctx.beginPath();
    ctx.arc(carX + carW * 0.89, carY + carH * 0.36, Math.max(1.5, 3.5 * scale), 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;

    // Rear Taillight
    ctx.fillStyle = "#ef4444";
    ctx.shadowColor = "#ef4444";
    ctx.shadowBlur = Math.max(2, 8 * scale);
    ctx.beginPath();
    ctx.moveTo(carX + carW * 0.02, wheelY - carH * 0.48);
    ctx.lineTo(carX + carW * 0.09, wheelY - carH * 0.45);
    ctx.lineTo(carX + carW * 0.08, wheelY - carH * 0.42);
    ctx.lineTo(carX + carW * 0.03, wheelY - carH * 0.44);
    ctx.closePath();
    ctx.fill();
    ctx.shadowBlur = 0;
  }
  ctx.restore();

  // 12. MODULAR WHEELS, TIRES & HIGH-PERFORMANCE BRAKE ASSEMBLY
  const drawWheel = (wheelX: number, isFront: boolean) => {
    ctx.save();
    const wheelR = isFront ? frontWheelR : rearWheelR;
    const centerY = wheelY - 4 * scaleY;
    const rotationOffset = distanceFeet ? (distanceFeet * 0.15) % (Math.PI * 2) : 0;

    // A. Outer Tire Rubber Body & Compound
    const tireGrad = ctx.createRadialGradient(
      wheelX, centerY, wheelR * 0.65,
      wheelX, centerY, wheelR
    );
    tireGrad.addColorStop(0, "#1c1e24");
    tireGrad.addColorStop(0.7, "#15161b");
    tireGrad.addColorStop(1, "#0d0e12");

    ctx.fillStyle = tireGrad;
    ctx.beginPath();
    ctx.arc(wheelX, centerY, Math.max(0.1, wheelR), 0, Math.PI * 2);
    ctx.fill();

    // Tire Outer Shoulder Sipes / Tread Pattern (Plus knobby Baja lugs on off-road trucks)
    const tireStyle = activeCosmetics.tireStyle || "White Lettering";
    const isKnobby = archetype === "truck_trophy" || tireStyle.toLowerCase().includes("knobby") || tireStyle.toLowerCase().includes("baja") || tireStyle.toLowerCase().includes("terrain");
    ctx.save();
    if (isKnobby) {
      const lugCount = 16;
      ctx.fillStyle = "#090a0d";
      for (let i = 0; i < lugCount; i++) {
        const lugAngle = (i * 2 * Math.PI) / lugCount + rotationOffset;
        const lx = wheelX + (wheelR + 0.6 * scale) * Math.cos(lugAngle);
        const ly = centerY + (wheelR + 0.6 * scale) * Math.sin(lugAngle);
        ctx.save();
        ctx.translate(lx, ly);
        ctx.rotate(lugAngle);
        ctx.fillRect(-1.8 * scale, -1.9 * scale, 3.2 * scale, 3.8 * scale);
        ctx.restore();
      }
    }
    ctx.strokeStyle = "rgba(0, 0, 0, 0.6)";
    ctx.lineWidth = Math.max(0.6, 1.2 * scale);
    const sipeCount = 18;
    for (let i = 0; i < sipeCount; i++) {
      const sipeAngle = (i * 2 * Math.PI) / sipeCount + rotationOffset;
      const innerX = wheelX + (wheelR - 2.5 * scale) * Math.cos(sipeAngle);
      const innerY = centerY + (wheelR - 2.5 * scale) * Math.sin(sipeAngle);
      const outerX = wheelX + wheelR * Math.cos(sipeAngle);
      const outerY = centerY + wheelR * Math.sin(sipeAngle);
      ctx.beginPath();
      ctx.moveTo(innerX, innerY);
      ctx.lineTo(outerX, outerY);
      ctx.stroke();
    }
    ctx.restore();

    // B. Tire Sidewall Customizations (ESPECIALLY TIRES)
    if (isKnobby) {
      ctx.save();
      ctx.translate(wheelX, centerY);
      ctx.rotate(rotationOffset - Math.PI / 2);
      ctx.fillStyle = "#f97316";
      ctx.font = `bold ${Math.max(4, Math.round(4.8 * scale))}px monospace`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("BAJA T/A", 0, -wheelR + 5.2 * scaleY);
      ctx.fillStyle = "#e2e8f0";
      ctx.font = `bold ${Math.max(3.5, Math.round(4 * scale))}px monospace`;
      ctx.fillText("ALL-TERRAIN", 0, wheelR - 5.2 * scaleY);
      ctx.restore();
    } else if (tireStyle === "White Lettering") {
      // Top Curved Sidewall Lettering
      ctx.save();
      ctx.translate(wheelX, centerY);
      ctx.rotate(rotationOffset - Math.PI / 2);
      ctx.fillStyle = "#ffffff";
      ctx.font = `bold ${Math.max(4.5, Math.round(5.5 * scale))}px monospace`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("TIMED CARBON", 0, -wheelR + 4.5 * scaleY);
      
      // Bottom Curved Sidewall Track Spec
      ctx.font = `bold ${Math.max(3.5, Math.round(4 * scale))}px monospace`;
      ctx.fillStyle = "#cbd5e1";
      ctx.fillText("P-ZERO CORSA", 0, wheelR - 4.5 * scaleY);
      ctx.restore();
    } else if (tireStyle === "Semi-Slick Red Line") {
      // Time-Attack Crimson Red Sidewall Perimeter Ring
      ctx.save();
      ctx.strokeStyle = "#ef4444";
      ctx.lineWidth = Math.max(1, 1.8 * scale);
      ctx.shadowColor = "#ef4444";
      ctx.shadowBlur = Math.max(2, 4 * scale);
      ctx.beginPath();
      ctx.arc(wheelX, centerY, Math.max(0.1, wheelR - 2.8 * scale), 0, Math.PI * 2);
      ctx.stroke();
      ctx.shadowBlur = 0;

      // Red Track Stencil
      ctx.translate(wheelX, centerY);
      ctx.rotate(rotationOffset - Math.PI / 2);
      ctx.fillStyle = "#ef4444";
      ctx.font = `bold ${Math.max(3.5, Math.round(4.5 * scale))}px monospace`;
      ctx.textAlign = "center";
      ctx.fillText("TIME ATTACK", 0, -wheelR + 4.5 * scaleY);
      ctx.restore();
    } else if (tireStyle === "Nitro Tread") {
      // High-Tech Illuminated Cyan Plasma Grooves
      ctx.save();
      ctx.strokeStyle = "#00f0ff";
      ctx.lineWidth = Math.max(0.8, 1.5 * scale);
      ctx.shadowColor = "#00f0ff";
      ctx.shadowBlur = Math.max(3, 6 * scale);
      ctx.beginPath();
      ctx.arc(wheelX, centerY, Math.max(0.1, wheelR - 2 * scale), 0, Math.PI * 2);
      ctx.stroke();

      // Glowing Tread Notches
      for (let i = 0; i < 8; i++) {
        const angle = (i * 2 * Math.PI) / 8 + rotationOffset;
        const x1 = wheelX + (wheelR - 3.5 * scale) * Math.cos(angle);
        const y1 = centerY + (wheelR - 3.5 * scale) * Math.sin(angle);
        const x2 = wheelX + (wheelR - 0.5 * scale) * Math.cos(angle);
        const y2 = centerY + (wheelR - 0.5 * scale) * Math.sin(angle);
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();
      }
      ctx.restore();
    } else if (tireStyle === "Circuit Yellow Stencil") {
      // Motorsport Yellow Tire Markings
      ctx.save();
      ctx.translate(wheelX, centerY);
      ctx.rotate(rotationOffset - Math.PI / 2);
      ctx.fillStyle = "#eab308";
      ctx.font = `bold ${Math.max(4, Math.round(5 * scale))}px monospace`;
      ctx.textAlign = "center";
      ctx.fillText("COMPETITION", 0, -wheelR + 4.5 * scaleY);
      
      // Yellow compound dot
      ctx.beginPath();
      ctx.arc(0, wheelR - 4.5 * scaleY, Math.max(1, 2 * scale), 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    } else if (tireStyle === "Gold Formula Ring") {
      // Anodized Gold Ring
      ctx.save();
      ctx.strokeStyle = "#f59e0b";
      ctx.lineWidth = Math.max(1, 1.6 * scale);
      ctx.beginPath();
      ctx.arc(wheelX, centerY, Math.max(0.1, wheelR - 2.5 * scale), 0, Math.PI * 2);
      ctx.stroke();

      ctx.translate(wheelX, centerY);
      ctx.rotate(rotationOffset - Math.PI / 2);
      ctx.fillStyle = "#f59e0b";
      ctx.font = `bold ${Math.max(3.5, Math.round(4 * scale))}px monospace`;
      ctx.textAlign = "center";
      ctx.fillText("FORMULA SPEC", 0, -wheelR + 4.5 * scaleY);
      ctx.restore();
    } else if (tireStyle === "Hoosier Drag Radial") {
      // Hoosier Drag Strip White & Yellow Radial Stencil
      ctx.save();
      ctx.translate(wheelX, centerY);
      ctx.rotate(rotationOffset - Math.PI / 2);
      ctx.fillStyle = "#facc15";
      ctx.font = `bold ${Math.max(4.5, Math.round(5.5 * scale))}px monospace`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("HOOSIER", 0, -wheelR + 4.5 * scaleY);

      // Bottom Drag Spec Ring
      ctx.font = `bold ${Math.max(3.5, Math.round(4 * scale))}px monospace`;
      ctx.fillStyle = "#ffffff";
      ctx.fillText("DRAG RADIAL", 0, wheelR - 4.5 * scaleY);
      ctx.restore();
    } else if (tireStyle === "Toxic Acid Green") {
      // Toxic Acid Green Drift Stencil & Glowing Perimeter
      ctx.save();
      ctx.strokeStyle = "#10b981";
      ctx.lineWidth = Math.max(1, 1.8 * scale);
      ctx.shadowColor = "#10b981";
      ctx.shadowBlur = Math.max(2, 5 * scale);
      ctx.beginPath();
      ctx.arc(wheelX, centerY, Math.max(0.1, wheelR - 2.8 * scale), 0, Math.PI * 2);
      ctx.stroke();
      ctx.shadowBlur = 0;

      ctx.translate(wheelX, centerY);
      ctx.rotate(rotationOffset - Math.PI / 2);
      ctx.fillStyle = "#10b981";
      ctx.font = `bold ${Math.max(3.5, Math.round(4.5 * scale))}px monospace`;
      ctx.textAlign = "center";
      ctx.fillText("ACID APEX", 0, -wheelR + 4.5 * scaleY);
      ctx.restore();
    } else if (tireStyle === "Cyber Violet Pulse") {
      // Cyber Violet RGB Pulse Stencil
      ctx.save();
      ctx.strokeStyle = "#a855f7";
      ctx.lineWidth = Math.max(1, 1.8 * scale);
      ctx.shadowColor = "#a855f7";
      ctx.shadowBlur = Math.max(2, 6 * scale);
      ctx.beginPath();
      ctx.arc(wheelX, centerY, Math.max(0.1, wheelR - 2.5 * scale), 0, Math.PI * 2);
      ctx.stroke();
      ctx.shadowBlur = 0;

      ctx.translate(wheelX, centerY);
      ctx.rotate(rotationOffset - Math.PI / 2);
      ctx.fillStyle = "#c084fc";
      ctx.font = `bold ${Math.max(3.5, Math.round(4.5 * scale))}px monospace`;
      ctx.textAlign = "center";
      ctx.fillText("CYBERLINE", 0, -wheelR + 4.5 * scaleY);
      ctx.restore();
    } else {
      // Street Slick: Clean satin black rubber with white compound dot
      ctx.save();
      ctx.fillStyle = "#ffffff";
      const dotAngle = rotationOffset;
      const dotX = wheelX + (wheelR - 4 * scale) * Math.cos(dotAngle);
      const dotY = centerY + (wheelR - 4 * scale) * Math.sin(dotAngle);
      ctx.beginPath();
      ctx.arc(dotX, dotY, Math.max(0.8, 1.8 * scale), 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // C. Outer Rim Accent Ring
    let rimLipColor = "#38bdf8";
    if (activeCosmetics.outerRimColor && activeCosmetics.outerRimColor !== "Same as Rim") {
      rimLipColor = resolveColorHex(activeCosmetics.outerRimColor);
    }
    ctx.save();
    ctx.strokeStyle = rimLipColor;
    ctx.lineWidth = Math.max(0.8, 1.6 * scale);
    ctx.beginPath();
    ctx.arc(wheelX, centerY, Math.max(0.1, wheelR - 1.2 * scale), 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // D. Inner Wheel Barrel (Recessed Shadow)
    ctx.fillStyle = "#090a0f";
    ctx.beginPath();
    ctx.arc(wheelX, centerY, Math.max(0.1, wheelR - 3.6 * scale), 0, Math.PI * 2);
    ctx.fill();

    // E. Cross-Drilled / Slotted / Carbon Ceramic / Wave Brake Rotor Disc
    const rotorR = Math.max(0.1, wheelR - 6.5 * scale);
    const rotorStyle = (activeCosmetics.brakeRotorStyle || "").toLowerCase();
    const isCarbonRotor = rotorStyle.includes("carbon");
    const isGoldHat = rotorStyle.includes("gold");
    const isWaveRotor = rotorStyle.includes("wave");

    // Rotor metal gradient
    const rotorGrad = ctx.createRadialGradient(
      wheelX - 2 * scaleX, centerY - 2 * scaleY, 2,
      wheelX, centerY, rotorR
    );
    rotorGrad.addColorStop(0, isCarbonRotor ? "#3f3f46" : "#94a3b8");
    rotorGrad.addColorStop(0.7, isCarbonRotor ? "#27272a" : "#64748b");
    rotorGrad.addColorStop(1, isCarbonRotor ? "#18181b" : "#334155");

    ctx.fillStyle = rotorGrad;
    ctx.beginPath();
    if (isWaveRotor) {
      const waveSegs = 24;
      for (let w = 0; w <= waveSegs; w++) {
        const a = (w * Math.PI * 2) / waveSegs + rotationOffset;
        const r = rotorR * (w % 2 === 0 ? 1.0 : 0.90);
        const wx = wheelX + r * Math.cos(a);
        const wy = centerY + r * Math.sin(a);
        if (w === 0) ctx.moveTo(wx, wy);
        else ctx.lineTo(wx, wy);
      }
      ctx.closePath();
    } else {
      ctx.arc(wheelX, centerY, rotorR, 0, Math.PI * 2);
    }
    ctx.fill();

    if (isGoldHat) {
      ctx.fillStyle = "#d97706";
      ctx.beginPath();
      ctx.arc(wheelX, centerY, rotorR * 0.44, 0, Math.PI * 2);
      ctx.fill();
    }

    // Cross-Drilled CNC Ventilation Holes
    ctx.save();
    ctx.fillStyle = "#1e293b";
    const drillHoles = rotorStyle.includes("slotted") ? 4 : 6;
    for (let d = 0; d < drillHoles; d++) {
      const angle = (d * 2 * Math.PI) / drillHoles;
      const drillX = wheelX + (rotorR * 0.65) * Math.cos(angle);
      const drillY = centerY + (rotorR * 0.65) * Math.sin(angle);
      ctx.beginPath();
      ctx.arc(drillX, drillY, Math.max(0.5, 0.9 * scale), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // Interactive Heated Rotor Glow on Revving / Racing
    if (isPlayingAudio && currentRpm > 5500) {
      const glowAmt = Math.min(1, (currentRpm - 5500) / 2500);
      const glowGrad = ctx.createRadialGradient(wheelX, centerY, 2, wheelX, centerY, rotorR);
      glowGrad.addColorStop(0, `rgba(255, 100, 0, ${0.9 * glowAmt})`);
      glowGrad.addColorStop(0.6, `rgba(239, 68, 68, ${0.6 * glowAmt})`);
      glowGrad.addColorStop(1, "rgba(239, 68, 68, 0)");
      ctx.fillStyle = glowGrad;
      ctx.beginPath();
      ctx.arc(wheelX, centerY, rotorR, 0, Math.PI * 2);
      ctx.fill();
    }

    // F. Multi-Piston Monoblock Brake Caliper
    const caliperHex = resolveColorHex(activeCosmetics.caliperColor || "#ef4444");
    const innerCaliperR = Math.max(0.1, rotorR - 5 * scale);
    const caliperStartAngle = isFront ? -Math.PI * 0.70 : -Math.PI * 0.80;
    const caliperEndAngle = isFront ? -Math.PI * 0.20 : -Math.PI * 0.30;

    ctx.save();
    ctx.fillStyle = caliperHex;
    ctx.shadowColor = "rgba(0, 0, 0, 0.4)";
    ctx.shadowBlur = Math.max(1, 3 * scale);
    ctx.beginPath();
    ctx.arc(wheelX, centerY, rotorR + 1.2 * scale, caliperStartAngle, caliperEndAngle);
    ctx.lineTo(
      wheelX + innerCaliperR * Math.cos(caliperEndAngle),
      centerY + innerCaliperR * Math.sin(caliperEndAngle)
    );
    ctx.arc(wheelX, centerY, innerCaliperR, caliperEndAngle, caliperStartAngle, true);
    ctx.closePath();
    ctx.fill();
    ctx.shadowBlur = 0;

    // Caliper Micro-Logo (White Brembo / Apex Branding)
    const midAngle = (caliperStartAngle + caliperEndAngle) / 2;
    const logoX = wheelX + (rotorR - 1.5 * scale) * Math.cos(midAngle);
    const logoY = centerY + (rotorR - 1.5 * scale) * Math.sin(midAngle);
    ctx.fillStyle = "#ffffff";
    ctx.font = `bold ${Math.max(2.5, Math.round(3 * scale))}px sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("APEX", logoX, logoY);
    ctx.restore();

    // G. 3D Alloy Wheel Rim Spokes
    const hubR = rotorR - 1.2 * scale;
    const style = activeCosmetics.rimStyle || "Forged 5-Spoke";

    let spokeColor = "#cbd5e1"; // Silver
    if (style.includes("Gold") || style === "Starwire") spokeColor = "#f59e0b";
    if (style.includes("Bronze") || archetype === "jdm_tuner") spokeColor = "#d97706";
    if (style.includes("Chrome")) spokeColor = "#f8fafc";
    if (style.includes("Black")) spokeColor = "#27272a";
    if (style.includes("White")) spokeColor = "#ffffff";

    ctx.save();
    if (style === "Turbofan Aero" || archetype === "cyber_hyper") {
      // Solid aerodynamic turbofan disc with aero cooling blades
      ctx.fillStyle = spokeColor === "#cbd5e1" ? "#1e293b" : spokeColor;
      ctx.beginPath();
      ctx.arc(wheelX, centerY, hubR, 0, Math.PI * 2);
      ctx.fill();

      // Blade accents
      ctx.strokeStyle = "#00f0ff";
      ctx.lineWidth = Math.max(0.8, 1.2 * scale);
      for (let b = 0; b < 6; b++) {
        const bladeAngle = (b * 2 * Math.PI) / 6 + rotationOffset;
        ctx.beginPath();
        ctx.moveTo(wheelX, centerY);
        ctx.lineTo(wheelX + hubR * Math.cos(bladeAngle), centerY + hubR * Math.sin(bladeAngle));
        ctx.stroke();
      }
    } else {
      const spokeCount = (style === "BBS Mesh") ? 10 : (style === "Volk TE37") ? 6 : (style === "Chrome Deep Dish") ? 5 : 5;
      
      for (let s = 0; s < spokeCount; s++) {
        const baseAngle = (s * 2 * Math.PI) / spokeCount - Math.PI / 2 + rotationOffset;
        
        // Spoke Drop Shadow
        ctx.strokeStyle = "rgba(0, 0, 0, 0.5)";
        ctx.lineWidth = Math.max(1, 2.8 * scale);
        ctx.beginPath();
        ctx.moveTo(wheelX + 0.5 * scaleX, centerY + 0.8 * scaleY);
        ctx.lineTo(
          wheelX + 0.5 * scaleX + hubR * Math.cos(baseAngle),
          centerY + 0.8 * scaleY + hubR * Math.sin(baseAngle)
        );
        ctx.stroke();

        // Main Spoke Body
        ctx.strokeStyle = spokeColor;
        ctx.lineWidth = Math.max(0.8, 2.2 * scale);
        ctx.beginPath();
        ctx.moveTo(wheelX, centerY);
        ctx.lineTo(wheelX + hubR * Math.cos(baseAngle), centerY + hubR * Math.sin(baseAngle));
        ctx.stroke();

        // Specular highlight on spoke face
        ctx.strokeStyle = "rgba(255, 255, 255, 0.4)";
        ctx.lineWidth = Math.max(0.4, 0.8 * scale);
        ctx.beginPath();
        ctx.moveTo(wheelX, centerY);
        ctx.lineTo(wheelX + (hubR * 0.85) * Math.cos(baseAngle), centerY + (hubR * 0.85) * Math.sin(baseAngle));
        ctx.stroke();
      }
    }
    ctx.restore();

    // H. Center Hub & Centerlock / Chrome Lug Nuts
    ctx.save();
    const hubStyle = (activeCosmetics.wheelHubStyle || "").toLowerCase();
    const isCenterlock = hubStyle.includes("centerlock");
    const centerHexColor = hubStyle.includes("red")
      ? "#ef4444"
      : hubStyle.includes("gold")
      ? "#f59e0b"
      : hubStyle.includes("titanium")
      ? "#cbd5e1"
      : "#38bdf8";

    // Center Hub Cap
    ctx.fillStyle = "#0f172a";
    ctx.beginPath();
    ctx.arc(wheelX, centerY, Math.max(1.5, 4.5 * scale), 0, Math.PI * 2);
    ctx.fill();

    // Centerlock Nut / Lug circle
    ctx.fillStyle = centerHexColor;
    ctx.beginPath();
    ctx.arc(wheelX, centerY, Math.max(0.8, (isCenterlock ? 3.1 : 2.2) * scale), 0, Math.PI * 2);
    ctx.fill();

    if (!isCenterlock) {
      // Exposed perimeter lugs
      ctx.fillStyle = hubStyle.includes("gold") ? "#f59e0b" : hubStyle.includes("red") ? "#ef4444" : "#e2e8f0";
      for (let l = 0; l < 5; l++) {
        const lugAngle = (l * 2 * Math.PI) / 5 + rotationOffset;
        const lugX = wheelX + 3.2 * scale * Math.cos(lugAngle);
        const lugY = centerY + 3.2 * scale * Math.sin(lugAngle);
        ctx.beginPath();
        ctx.arc(lugX, lugY, Math.max(0.4, 0.85 * scale), 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();

    ctx.restore();
  };

  drawWheel(rearWheelX, false);
  drawWheel(frontWheelX, true);

  // 13. EXHAUSTS, BULL BARS, ROCK SLIDERS & ANIMATED BACKFIRE FLAMES
  ctx.save();
  const exhaustOpt = activeCosmetics.exhaust || "";
  const exhaustLower = exhaustOpt.toLowerCase();
  let exhaustX = carX - 2 * scaleX;
  let exhaustY = wheelY - carH * 0.12;

  if (exhaustLower.includes("smokestack") || exhaustLower.includes("vertical")) {
    // Tall twin vertical smokestacks right behind truck cab
    exhaustX = carX + carW * 0.405;
    exhaustY = archetype === "truck_trophy" ? carY - carH * 0.25 : carY - carH * 0.20;
    const bedBottomY = archetype === "truck_trophy" ? wheelY - carH * 0.62 : wheelY - carH * 0.57;
    ctx.fillStyle = "#cbd5e1";
    ctx.strokeStyle = "#334155";
    ctx.lineWidth = Math.max(0.8, 1 * scale);
    ctx.fillRect(exhaustX - 3 * scaleX, exhaustY, Math.max(4, 6 * scaleX), Math.max(8, bedBottomY - exhaustY + 2 * scaleY));
    ctx.fillStyle = "#0f172a";
    ctx.fillRect(exhaustX - 3 * scaleX, exhaustY, Math.max(4, 6 * scaleX), 3 * scaleY);
  } else if (exhaustOpt === "Side Pipe Exhaust" || exhaustLower.includes("side-exit") || exhaustLower.includes("side") || archetype === "american_muscle") {
    // Side exit exhaust pipe running below door / ahead of rear wheel
    exhaustX = carX + carW * 0.40;
    exhaustY = archetype === "truck_trophy" ? wheelY - carH * 0.12 : wheelY - carH * 0.04;
    ctx.fillStyle = "#cbd5e1";
    ctx.strokeStyle = "#475569";
    ctx.lineWidth = Math.max(0.8, 1 * scale);
    ctx.fillRect(exhaustX - 8 * scaleX, exhaustY - 2 * scaleY, Math.max(8, 22 * scaleX), Math.max(2, 5 * scaleY));
    ctx.strokeRect(exhaustX - 8 * scaleX, exhaustY - 2 * scaleY, Math.max(8, 22 * scaleX), Math.max(2, 5 * scaleY));
    ctx.fillStyle = "#f59e0b";
    ctx.fillRect(exhaustX + 10 * scaleX, exhaustY - 2 * scaleY, 4 * scaleX, Math.max(2, 5 * scaleY));
  } else if (exhaustOpt === "Quad Carbon Fiber" || exhaustOpt.includes("Quad")) {
    ctx.fillStyle = "#1e293b";
    ctx.fillRect(exhaustX, exhaustY - 5 * scaleY, Math.max(3, 10 * scaleX), Math.max(2, 4 * scaleY));
    ctx.fillRect(exhaustX, exhaustY + 1 * scaleY, Math.max(3, 10 * scaleX), Math.max(2, 4 * scaleY));
    ctx.fillStyle = "#0284c7";
    ctx.fillRect(exhaustX, exhaustY - 5 * scaleY, Math.max(1, 3 * scaleX), Math.max(2, 4 * scaleY));
    ctx.fillRect(exhaustX, exhaustY + 1 * scaleY, Math.max(1, 3 * scaleX), Math.max(2, 4 * scaleY));
  } else if (exhaustOpt === "Titanium Flame Tip" || exhaustOpt === "Flame Thrower Straight") {
    ctx.fillStyle = "#334155";
    ctx.fillRect(exhaustX - 2 * scaleX, exhaustY - 4 * scaleY, Math.max(4, 13 * scaleX), Math.max(3, 8 * scaleY));
    ctx.fillStyle = "#a855f7";
    ctx.fillRect(exhaustX - 2 * scaleX, exhaustY - 4 * scaleY, Math.max(2, 4 * scaleX), Math.max(3, 8 * scaleY));
  } else {
    ctx.fillStyle = "#475569";
    ctx.fillRect(exhaustX, exhaustY - 3 * scaleY, Math.max(3, 10 * scaleX), Math.max(2, 6 * scaleY));
    ctx.fillStyle = "#e2e8f0";
    ctx.fillRect(exhaustX, exhaustY - 3 * scaleY, Math.max(1, 3 * scaleX), Math.max(2, 6 * scaleY));
  }

  // Front Bull Bars, Skid Plates & Splitters
  const bumperFrontLower = (activeCosmetics.bumperFront || "").toLowerCase();
  if (bumperFrontLower.includes("bull") || bumperFrontLower.includes("winch") || bumperFrontLower.includes("pre-runner") || bumperFrontLower.includes("bash") || bumperFrontLower.includes("skid")) {
    // Tubular steel Baja Bull Bar + Aluminum Bash Skid Plate
    ctx.strokeStyle = "#1e293b";
    ctx.lineWidth = Math.max(1.6, 2.8 * scale);
    ctx.beginPath();
    ctx.moveTo(carX + carW * 0.99, carY + carH * 0.54);
    ctx.lineTo(carX + carW * 1.045, carY + carH * 0.44);
    ctx.lineTo(carX + carW * 1.02, carY + carH * 0.29);
    ctx.stroke();
    // Aluminum skid plate under nose
    ctx.fillStyle = "#94a3b8";
    ctx.beginPath();
    ctx.moveTo(carX + carW * 0.92, wheelY - carH * 0.14);
    ctx.lineTo(carX + carW * 1.02, carY + carH * 0.54);
    ctx.lineTo(carX + carW * 1.00, carY + carH * 0.59);
    ctx.lineTo(carX + carW * 0.90, wheelY - carH * 0.10);
    ctx.closePath();
    ctx.fill();
  } else if (activeCosmetics.bumperFront === "Twin Canards") {
    ctx.fillStyle = "#0284c7";
    ctx.fillRect(carX + carW * 0.94, wheelY - carH * 0.35, 10 * scaleX, 2.5 * scaleY);
    ctx.fillRect(carX + carW * 0.93, wheelY - carH * 0.22, 12 * scaleX, 2.5 * scaleY);
  } else if (bumperFrontLower.includes("splitter") || bumperFrontLower.includes("chin")) {
    ctx.fillStyle = "#0f172a";
    ctx.fillRect(carX + carW * 0.90, wheelY + 1 * scaleY, 20 * scaleX, Math.max(2, 3.5 * scaleY));
    ctx.strokeStyle = "#38bdf8";
    ctx.strokeRect(carX + carW * 0.90, wheelY + 1 * scaleY, 20 * scaleX, Math.max(2, 3.5 * scaleY));
  }

  // Side Rock Sliders / Nerf Step Bars for Pickups
  const sideSkirtLower = (activeCosmetics.sideSkirts || "").toLowerCase();
  if (sideSkirtLower.includes("slider") || sideSkirtLower.includes("step bar") || sideSkirtLower.includes("nerf")) {
    ctx.fillStyle = "#1e293b";
    ctx.fillRect(rearWheelX + rearWheelR + 8 * scaleX, underSillY - 1 * scaleY, Math.max(10, frontWheelX - rearWheelX - frontWheelR - rearWheelR - 16 * scaleX), Math.max(3, 5 * scaleY));
  }

  // Rear Diffuser / Steel Step Bumper
  const bumperRearLower = (activeCosmetics.bumperRear || "").toLowerCase();
  if (bumperRearLower.includes("tube") || bumperRearLower.includes("shackle") || bumperRearLower.includes("step bumper")) {
    ctx.fillStyle = "#1e293b";
    ctx.fillRect(carX - 3 * scaleX, underSillY - carH * 0.08, 14 * scaleX, Math.max(3, 7 * scaleY));
    ctx.fillStyle = "#ef4444";
    ctx.fillRect(carX - 3 * scaleX, underSillY - carH * 0.04, 4 * scaleX, Math.max(2, 3 * scaleY));
  } else if (activeCosmetics.bumperRear === "LED Diffuser") {
    ctx.fillStyle = "#09090b";
    ctx.fillRect(carX - 2 * scaleX, wheelY - carH * 0.05, 16 * scaleX, Math.max(3, 6 * scaleY));
    ctx.fillStyle = "#ef4444";
    ctx.shadowColor = "#ef4444";
    ctx.shadowBlur = Math.max(2, 5 * scale);
    ctx.fillRect(carX + 4 * scaleX, wheelY - carH * 0.04, 4 * scaleX, 3 * scaleY);
    ctx.shadowBlur = 0;
  } else if (bumperRearLower.includes("diffuser") || bumperRearLower.includes("cutout")) {
    ctx.fillStyle = "#0f172a";
    ctx.fillRect(carX - 4 * scaleX, underSillY - carH * 0.04, 18 * scaleX, Math.max(3, 7 * scaleY));
    ctx.fillStyle = "#38bdf8";
    ctx.fillRect(carX - 2 * scaleX, underSillY - carH * 0.04, 2 * scaleX, 6 * scaleY);
    ctx.fillRect(carX + 6 * scaleX, underSillY - carH * 0.04, 2 * scaleX, 6 * scaleY);
  }

  const flameIntensity = (isNosActive) ? 1.8 : (isPlayingAudio && currentRpm > 5500) ? (currentRpm - 5000) / 2500 : 0;
  if (flameIntensity > 0 && carH > 25) {
    const flameLen = Math.max(10, 40 * scaleX * flameIntensity);
    const flameGrad = ctx.createLinearGradient(exhaustX, exhaustY, exhaustX - flameLen, exhaustY);
    flameGrad.addColorStop(0, "#00f0ff");
    flameGrad.addColorStop(0.3, "#3b82f6");
    flameGrad.addColorStop(0.7, "#f97316");
    flameGrad.addColorStop(1, "rgba(239, 68, 68, 0)");

    ctx.fillStyle = flameGrad;
    ctx.beginPath();
    ctx.moveTo(exhaustX, exhaustY - 4 * scaleY);
    ctx.quadraticCurveTo(exhaustX - flameLen * 0.6, exhaustY - 8 * scaleY, exhaustX - flameLen, exhaustY);
    ctx.quadraticCurveTo(exhaustX - flameLen * 0.6, exhaustY + 8 * scaleY, exhaustX, exhaustY + 4 * scaleY);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // 14. X-RAY MECHANICAL LAYER (Engine block & suspension)
  if (showXRayMechanical && carH > 35) {
    ctx.save();
    ctx.strokeStyle = "#00f0ff";
    ctx.lineWidth = Math.max(1, 1.5 * scale);
    ctx.beginPath();
    ctx.moveTo(frontWheelX - 35 * scaleX, wheelY - 10 * scaleY);
    ctx.lineTo(frontWheelX, wheelY - 2 * scaleY);
    ctx.moveTo(rearWheelX + 35 * scaleX, wheelY - 10 * scaleY);
    ctx.lineTo(rearWheelX, wheelY - 2 * scaleY);
    ctx.stroke();

    ctx.fillStyle = "rgba(239, 68, 68, 0.25)";
    ctx.fillRect(rearWheelX - 25 * scaleX, wheelY - 45 * scaleY, 55 * scaleX, 28 * scaleY);
    ctx.strokeStyle = "#ef4444";
    ctx.strokeRect(rearWheelX - 25 * scaleX, wheelY - 45 * scaleY, 55 * scaleX, 28 * scaleY);
    ctx.fillStyle = "#ef4444";
    ctx.font = `${Math.max(7, Math.round(9 * scale))}px monospace`;
    ctx.fillText(`ENGINE: ${engineType}`, rearWheelX - 32 * scaleX, wheelY - 48 * scaleY);
    ctx.restore();
  }
}

export default function VehicleRender({
  manufacturer = "Kestrel",
  model = "667 GT2",
  paintColor,
  rimStyle,
  headlights,
  windshieldDecal,
  cosmetics,
  height = 140,
  className = "",
  showGlow = true,
  showControls = false,
  horizontal = false,
  engineType = "Twin-Turbo V6"
}: VehicleRenderProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [isPlayingAudio, setIsPlayingAudio] = useState<boolean>(false);
  const [currentRpm, setCurrentRpm] = useState<number>(950);
  const [showXRayMechanical, setShowXRayMechanical] = useState<boolean>(false);
  const [isVisible, setIsVisible] = useState<boolean>(true);

  // Lazy render with IntersectionObserver for offscreen cards on mobile
  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setIsVisible(true);
          }
        });
      },
      { rootMargin: "250px" }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // Active Cosmetics Aggregator
  const activeCosmetics: VehicleCosmetics = createDefaultCosmetics({
    ...(paintColor && { paintColor }),
    ...(rimStyle && { rimStyle }),
    ...(headlights && { headlights }),
    ...(windshieldDecal && { windshieldDecal }),
    ...cosmetics
  });

  // Canvas Drawing Lifecycle
  useEffect(() => {
    if (!isVisible) return;
    let animFrameId: number;
    const canvas = canvasRef.current;
    if (!canvas) return;

    const render = () => {
      const containerW = containerRef.current?.getBoundingClientRect().width || containerRef.current?.clientWidth || 0;
      const rect = canvas.getBoundingClientRect();
      const parentW = canvas.parentElement?.clientWidth || 0;
      const winW = typeof window !== "undefined" ? window.innerWidth : 360;

      const isMobile = winW < 640;
      const isTablet = winW < 1024;

      // Select robust positive width for mobile screens
      let measuredW = containerW || rect.width || parentW || 0;
      if (measuredW < 60) {
        measuredW = Math.min(Math.max(220, winW - 32), 360);
      }
      
      // Proportional silhouette constraints: prevents gigantic blown-up vehicle rendering
      const maxSilhouetteW = isMobile ? 320 : isTablet ? 380 : 440;
      const targetW = Math.max(120, Math.min(maxSilhouetteW, Math.floor(measuredW)));
      const baseH = height || 140;
      const targetH = Math.max(48, Math.floor(isMobile ? Math.min(baseH, 115) : Math.min(baseH, 160)));

      // Capped DPR prevents slow multi-megapixel overdraw on mobile Retina devices
      const dpr = Math.min(typeof window !== "undefined" ? (window.devicePixelRatio || 1) : 1, isMobile ? 1.5 : 2.0);
      const pixelW = Math.floor(targetW * dpr);
      const pixelH = Math.floor(targetH * dpr);

      if (canvas.width !== pixelW || canvas.height !== pixelH) {
        canvas.width = pixelW;
        canvas.height = pixelH;
      }
      canvas.style.width = "100%";
      canvas.style.maxWidth = `${targetW}px`;
      canvas.style.height = `${targetH}px`;
      canvas.style.display = "block";

      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      // Reset and apply exact DPR transform - prevents compounding scale on iOS Safari
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, targetW, targetH);

      try {
        drawVehicleToCanvas(ctx, activeCosmetics, {
          w: targetW,
          h: targetH,
          manufacturer,
          model,
          showGlow,
          showXRayMechanical,
          isPlayingAudio,
          currentRpm,
          engineType
        });
      } catch (err) {
        console.warn("Vehicle render error caught safely:", err);
      }
    };

    render();
    const t1 = setTimeout(render, 50);

    const handleResize = () => {
      render();
    };
    window.addEventListener("resize", handleResize);
    window.addEventListener("orientationchange", handleResize);

    return () => {
      clearTimeout(t1);
      window.removeEventListener("resize", handleResize);
      window.removeEventListener("orientationchange", handleResize);
    };
  }, [
    activeCosmetics,
    manufacturer,
    model,
    showGlow,
    isPlayingAudio,
    currentRpm,
    showXRayMechanical,
    engineType,
    height,
    isVisible
  ]);

  const isPlayingAudioRef = useRef(false);
  isPlayingAudioRef.current = isPlayingAudio;

  // Audio Sync Ticker + Unmount Cleanup
  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (isPlayingAudio) {
      interval = setInterval(() => {
        setCurrentRpm(engineAudio.getRpm());
      }, 50);
    }
    return () => clearInterval(interval);
  }, [isPlayingAudio]);

  useEffect(() => {
    return () => {
      if (isPlayingAudioRef.current) {
        engineAudio.stopEngine();
      }
    };
  }, []);

  const toggleEngineSound = () => {
    if (isPlayingAudio) {
      engineAudio.stopEngine();
      setIsPlayingAudio(false);
    } else {
      engineAudio.startEngine(engineType as any, manufacturer, model);
      setIsPlayingAudio(true);
    }
  };

  const handleRev = () => {
    if (!isPlayingAudio) {
      engineAudio.startEngine(engineType as any, manufacturer, model);
      setIsPlayingAudio(true);
    }
    engineAudio.revEngine(7800);
  };

  return (
    <div 
      ref={containerRef}
      className={`relative w-full select-none flex flex-col items-center justify-center ${className}`}
    >
      {/* Canvas Element */}
      <div 
        className="relative w-full flex items-center justify-center overflow-hidden" 
        style={{ minHeight: height || 140, height }}
      >
        <canvas
          ref={canvasRef}
          className="max-w-full block cursor-crosshair"
          style={{ height }}
          onClick={handleRev}
          title="Click to rev engine & shoot flames!"
        />

        {/* Audio / RPM Overlay Badge */}
        {isPlayingAudio && (
          <div className="absolute top-2 left-2 bg-black/85 border border-red-500/40 px-3 py-1 rounded-md text-[10px] font-mono flex items-center gap-2 backdrop-blur-md text-white shadow-lg pointer-events-none">
            <span className="w-2 h-2 rounded-full bg-red-500 animate-ping" />
            <span>RPM: <strong className="text-amber-400 font-bold">{currentRpm.toLocaleString()}</strong></span>
            <span className="text-slate-400">| {engineType}</span>
          </div>
        )}
      </div>

      {/* Interactive Controls Bar */}
      {showControls && (
        <div
          className={`w-full border-t border-white/10 px-3 py-2 rounded-b-lg bg-black/60 backdrop-blur-sm ${
            horizontal
              ? "flex flex-row items-center justify-between gap-4"
              : "flex flex-wrap items-center justify-between gap-2"
          }`}
        >
          {/* Controls */}
          <div className="flex items-center gap-2 flex-wrap">
            {/* Audio Toggle */}
            <button
              onClick={toggleEngineSound}
              className={`px-3 py-1.5 rounded text-[10px] font-bold font-mono tracking-wider flex items-center gap-1.5 transition-all ${
                isPlayingAudio
                  ? "bg-red-500 text-white font-black shadow-lg shadow-red-500/20"
                  : "bg-white/5 hover:bg-white/10 text-slate-300 border border-white/10"
              }`}
            >
              {isPlayingAudio ? (
                <Volume2 className="w-3.5 h-3.5" />
              ) : (
                <VolumeX className="w-3.5 h-3.5" />
              )}
              {isPlayingAudio ? "ENGINE ACTIVE" : "START ENGINE"}
            </button>

            {/* Rev Engine Button */}
            <button
              onClick={handleRev}
              className="px-3 py-1.5 bg-gradient-to-r from-red-600 to-amber-500 hover:from-red-500 hover:to-amber-400 text-white rounded text-[10px] font-black font-mono tracking-wider flex items-center gap-1 transition-all active:scale-95 shadow-md"
            >
              <Flame className="w-3.5 h-3.5" />
              REV 7,800 RPM
            </button>
          </div>

          <div className="flex items-center gap-2">
            {/* Mechanical X-Ray Toggle */}
            <button
              onClick={() => setShowXRayMechanical(!showXRayMechanical)}
              className={`px-2.5 py-1.5 rounded text-[10px] font-mono font-bold flex items-center gap-1 transition-all ${
                showXRayMechanical
                  ? "bg-cyan-500/20 text-cyan-400 border border-cyan-500/40"
                  : "bg-white/5 text-slate-400 hover:text-white"
              }`}
              title="Toggle Mechanical X-Ray Layer"
            >
              <Wrench className="w-3.5 h-3.5" />
              X-RAY CHASSIS
            </button>

            <span className="text-[9px] font-mono text-slate-500 hidden sm:inline">
              TIMED CARBON EXOTIC 2D
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
