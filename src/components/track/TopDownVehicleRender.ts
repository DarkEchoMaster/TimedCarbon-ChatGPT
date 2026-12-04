/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Vehicle, VehicleCosmetics } from "../../types";
import { resolveCarArchetype, CarArchetype } from "../VehicleRender";
import { createDefaultCosmetics } from "../../data/genesisData";

export interface TopDownVehicleRenderOptions {
  x: number;
  y: number;
  angle: number;
  wheelAngle?: number;
  isBraking?: boolean;
  isNosActive?: boolean;
  headlightsOn?: boolean;
  scale?: number;
  isAi?: boolean;
  label?: string;
  timeNow?: number;
}

export interface MinimalVehicleSpec {
  manufacturer?: string;
  model?: string;
  cosmetics?: Partial<VehicleCosmetics>;
  totalCPR?: number;
  class?: string;
  engineType?: string;
}

// Utility: Draw rounded rectangle path
function drawRoundRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

/**
 * High-Fidelity 60FPS Top-Down Vehicle Renderer
 * Renders distinct physical vehicle dimensions, archetype silhouettes,
 * aerodynamic wings, hood scoops/vents, liveries, wheels, and lighting
 * corresponding directly to the selected vehicle and its saved cosmetics.
 */
export function drawTopDownVehicle(
  ctx: CanvasRenderingContext2D,
  vehicle: Vehicle | MinimalVehicleSpec,
  options: TopDownVehicleRenderOptions
) {
  const {
    x,
    y,
    angle,
    wheelAngle = 0,
    isBraking = false,
    isNosActive = false,
    headlightsOn = true,
    scale = 1.0,
    isAi = false,
    label,
    timeNow = Date.now()
  } = options;

  const mfg = vehicle.manufacturer || "Kestrel Motorsport";
  const model = vehicle.model || "Kestrel 667 GT2";
  const archetype = resolveCarArchetype(mfg, model);

  const cosmetics: VehicleCosmetics = createDefaultCosmetics(vehicle.cosmetics || {});
  const basePaint = cosmetics.paintColor || "#00f0ff";
  const paintFinish = cosmetics.paintFinish || "metallic";
  const underglow = cosmetics.underglow || "off";
  const spoilerType = cosmetics.spoiler || "GT Wing";
  const hoodType = cosmetics.hood || "Stock Body";
  const bumperFront = cosmetics.bumperFront || "Stock Bumper";
  const bumperRear = cosmetics.bumperRear || "Stock Bumper";
  const sideSkirts = cosmetics.sideSkirts || "Stock Skirt";
  const mirrors = cosmetics.mirrors || "Stock";
  const bodyDecals = cosmetics.bodyDecals || "None";
  const doorDecal = cosmetics.doorDecal || "NONE";
  const tint = cosmetics.tint || "Clear Glass";
  const windshieldDecal = cosmetics.windshieldDecal || "NONE";
  const rimStyle = cosmetics.rimStyle || "Forged 5-Spoke";
  const outerRimColor = cosmetics.outerRimColor || "Same as Rim";
  const caliperColor = cosmetics.caliperColor || "#ef4444";
  const tireStyle = cosmetics.tireStyle || "Street Slick";
  const headlights = cosmetics.headlights || "Crystal White";
  const exhaust = cosmetics.exhaust || "Dual Chrome";

  // Archetype-Specific Dimensions & Geometry
  let bodyLength = 52;
  let bodyWidth = 26;
  let cabinLength = 22;
  let cabinWidth = 18;
  let cabinOffset = -2; // center offset along X
  let noseTaper = 0.75; // front width ratio
  let tailTaper = 0.88; // rear width ratio
  let rearHaunchFlare = 2; // extra width at rear wheels

  switch (archetype) {
    case "gt3_prototype":
      bodyLength = 55;
      bodyWidth = 26;
      cabinLength = 20;
      cabinWidth = 17;
      cabinOffset = -2;
      noseTaper = 0.70;
      tailTaper = 0.95;
      rearHaunchFlare = 3;
      break;

    case "jdm_tuner":
      bodyLength = 50;
      bodyWidth = 24;
      cabinLength = 21;
      cabinWidth = 17;
      cabinOffset = -4; // Long tuner hood, set-back cabin
      noseTaper = 0.82;
      tailTaper = 0.90;
      rearHaunchFlare = 2.5;
      break;

    case "american_muscle":
      bodyLength = 53;
      bodyWidth = 27;
      cabinLength = 23;
      cabinWidth = 19;
      cabinOffset = -3;
      noseTaper = 0.92; // Broad, squared front nose
      tailTaper = 0.92;
      rearHaunchFlare = 2;
      break;

    case "cyber_hyper":
      bodyLength = 57;
      bodyWidth = 27;
      cabinLength = 19;
      cabinWidth = 15; // Pinched fighter jet canopy
      cabinOffset = -1;
      noseTaper = 0.62; // Needle front nose
      tailTaper = 0.96;
      rearHaunchFlare = 3.5;
      break;

    case "luxury_hyper":
      bodyLength = 54;
      bodyWidth = 26;
      cabinLength = 21;
      cabinWidth = 17;
      cabinOffset = -2;
      noseTaper = 0.72;
      tailTaper = 0.86;
      rearHaunchFlare = 2.5;
      break;

    case "boxer_track":
      bodyLength = 49;
      bodyWidth = 26;
      cabinLength = 21;
      cabinWidth = 17;
      cabinOffset = -1;
      noseTaper = 0.78; // Rounded front hood
      tailTaper = 1.05; // Massive rear turbo widebody hips!
      rearHaunchFlare = 4.0;
      break;

    case "british_gt":
      bodyLength = 54;
      bodyWidth = 25;
      cabinLength = 22;
      cabinWidth = 17;
      cabinOffset = -5; // Long elegant hood
      noseTaper = 0.80;
      tailTaper = 0.84;
      rearHaunchFlare = 2;
      break;

    case "italian_super":
      bodyLength = 52;
      bodyWidth = 26;
      cabinLength = 20;
      cabinWidth = 16;
      cabinOffset = 0; // Cab-forward wedge
      noseTaper = 0.65;
      tailTaper = 0.92;
      rearHaunchFlare = 3;
      break;

    case "outlaw_dragster":
      bodyLength = 53;
      bodyWidth = 27;
      cabinLength = 21;
      cabinWidth = 18;
      cabinOffset = -4;
      noseTaper = 0.85;
      tailTaper = 0.98;
      rearHaunchFlare = 4.5; // Massive rear drag slicks
      break;

    case "vintage_speedster":
      bodyLength = 48;
      bodyWidth = 23;
      cabinLength = 18;
      cabinWidth = 15;
      cabinOffset = -3;
      noseTaper = 0.75;
      tailTaper = 0.75;
      rearHaunchFlare = 1.5;
      break;

    case "stealth_fighter":
      bodyLength = 56;
      bodyWidth = 27;
      cabinLength = 20;
      cabinWidth = 16;
      cabinOffset = -1;
      noseTaper = 0.60;
      tailTaper = 0.95;
      rearHaunchFlare = 3.0;
      break;

    case "scion_tuner":
      bodyLength = 46;
      bodyWidth = 25;
      cabinLength = 20;
      cabinWidth = 18;
      cabinOffset = -2;
      noseTaper = 0.80;
      tailTaper = 0.92;
      rearHaunchFlare = 3.2; // Rocket Bunny wide hips
      break;

    case "bmw_gt":
      bodyLength = 53;
      bodyWidth = 26;
      cabinLength = 22;
      cabinWidth = 18;
      cabinOffset = -4; // Long hood M GT proportions
      noseTaper = 0.84;
      tailTaper = 0.90;
      rearHaunchFlare = 2.8;
      break;

    case "ferrari_berlinetta":
      bodyLength = 52;
      bodyWidth = 26.5;
      cabinLength = 19;
      cabinWidth = 16;
      cabinOffset = 1; // Cab-forward mid-engine stance
      noseTaper = 0.66;
      tailTaper = 0.92;
      rearHaunchFlare = 3.2;
      break;

    case "nissan_gtr":
      bodyLength = 51;
      bodyWidth = 26;
      cabinLength = 21;
      cabinWidth = 18;
      cabinOffset = -3; // Muscular shoulder stance
      noseTaper = 0.86;
      tailTaper = 0.94;
      rearHaunchFlare = 3.0;
      break;

    case "truck_sport":
      bodyLength = 56;
      bodyWidth = 27;
      cabinLength = 15;
      cabinWidth = 21;
      cabinOffset = 3.5; // Cab positioned forward, rear open cargo bed behind
      noseTaper = 0.92;
      tailTaper = 0.94;
      rearHaunchFlare = 2.6;
      break;

    case "truck_trophy":
      bodyLength = 58;
      bodyWidth = 29;
      cabinLength = 15.5;
      cabinWidth = 21.5;
      cabinOffset = 3.5;
      noseTaper = 0.90;
      tailTaper = 0.94;
      rearHaunchFlare = 3.8;
      break;
  }

  const halfL = bodyLength / 2;
  const halfW = bodyWidth / 2;

  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.scale(scale, scale);

  // -------------------------------------------------------------
  // 1. NEON UNDERGLOW SIDE-DIFFUSED AURA (soft side spill, no hard rectangle)
  // -------------------------------------------------------------
  if (underglow !== "off") {
    let glowHex = underglow;
    if (underglow === "rainbow") {
      const hue = (timeNow / 15) % 360;
      glowHex = `hsl(${hue}, 100%, 55%)`;
    }

    ctx.save();
    const isHsl = glowHex.startsWith("hsl");
    const peakCol = isHsl ? glowHex : `${glowHex}b8`;
    const midCol = isHsl ? "rgba(0, 240, 255, 0.35)" : `${glowHex}44`;
    const fadeCol = "rgba(0, 0, 0, 0)";
    const spillReach = isNosActive ? halfW * 1.55 : halfW * 1.25;

    for (const sy of [-1, 1]) {
      const grad = ctx.createRadialGradient(0, sy * halfW * 0.92, 2, 0, sy * halfW * 0.92, Math.max(halfL * 0.92, spillReach));
      grad.addColorStop(0, peakCol);
      grad.addColorStop(0.42, midCol);
      grad.addColorStop(1, fadeCol);
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.ellipse(0, sy * halfW * 0.96, halfL * 0.92, spillReach, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // -------------------------------------------------------------
  // 2. DYNAMIC HEADLIGHT CONES (Illuminates Road Ahead)
  // -------------------------------------------------------------
  if (headlightsOn) {
    const hlColor = headlights.includes("Blue")
      ? "#38bdf8"
      : headlights.includes("Yellow")
      ? "#facc15"
      : headlights.includes("Red")
      ? "#ef4444"
      : headlights.includes("Violet")
      ? "#a855f7"
      : "#f8fafc";

    const coneGrad = ctx.createLinearGradient(halfL, 0, halfL + 160, 0);
    coneGrad.addColorStop(0, `${hlColor}77`);
    coneGrad.addColorStop(0.3, `${hlColor}33`);
    coneGrad.addColorStop(1, "rgba(255, 255, 255, 0)");

    ctx.fillStyle = coneGrad;
    ctx.beginPath();
    ctx.moveTo(halfL * 0.95, -halfW * 0.7);
    ctx.lineTo(halfL + 155, -halfW * 3.2);
    ctx.lineTo(halfL + 155, halfW * 3.2);
    ctx.lineTo(halfL * 0.95, halfW * 0.7);
    ctx.closePath();
    ctx.fill();
  }

  // -------------------------------------------------------------
  // 3. WHEELS & BRAKE CALIPERS
  // -------------------------------------------------------------
  const frontWheelX = halfL * 0.62;
  const rearWheelX = -halfL * 0.62;
  const wheelW = archetype === "outlaw_dragster" ? 12 : 11;
  const frontWheelH = 5;
  const rearWheelH = archetype === "outlaw_dragster" ? 7 : (halfW + rearHaunchFlare > 15 ? 6 : 5);

  const rimLipHex = outerRimColor !== "Same as Rim" ? outerRimColor : (archetype === "cyber_hyper" ? "#00f0ff" : "#94a3b8");

  const drawWheel = (wx: number, wy: number, w: number, h: number, steer: number, isFront: boolean) => {
    ctx.save();
    ctx.translate(wx, wy);
    if (steer !== 0) ctx.rotate(steer);

    // Tire Rubber
    ctx.fillStyle = "#090d16";
    drawRoundRectPath(ctx, -w / 2, -h / 2, w, h, 2);
    ctx.fill();

    // Tire Sidewall Lettering
    if (tireStyle === "White Lettering") {
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(-w / 2 + 1, -h / 2, 2.5, 0.9);
      ctx.fillRect(w / 2 - 3.5, -h / 2, 2.5, 0.9);
    } else if (tireStyle === "Semi-Slick Red") {
      ctx.fillStyle = "#ef4444";
      ctx.fillRect(-w / 2, -h / 2, w, 0.8);
    }

    // Brake Rotor & Caliper (Visible inside rim)
    ctx.fillStyle = "#475569";
    ctx.fillRect(-w / 3, -h / 3, w * 0.66, h * 0.66);

    // Colored Brake Caliper
    ctx.fillStyle = caliperColor;
    ctx.fillRect(-w / 3, isFront ? -h / 2 + 0.5 : h / 3 - 0.5, 3.5, 1.4);

    // Rim Spokes / Face
    ctx.fillStyle = "#1e293b";
    ctx.fillRect(-w / 3 + 1, -h / 4, w * 0.45, h * 0.5);

    // Rim Outer Lip Accent
    ctx.fillStyle = rimLipHex;
    ctx.fillRect(-w / 4, -0.6, w * 0.5, 1.2);

    if (rimStyle === "BBS Mesh") {
      ctx.fillStyle = "#cbd5e1";
      ctx.fillRect(-1, -h / 3, 2, h * 0.66);
    } else if (rimStyle === "Chrome Deep Dish") {
      ctx.fillStyle = "#f8fafc";
      ctx.fillRect(-w / 4, -h / 4, w * 0.5, h * 0.5);
    } else if (rimStyle === "Volk TE37") {
      ctx.fillStyle = "#f59e0b";
      ctx.fillRect(-1.5, -h / 4, 3, h * 0.5);
    }

    ctx.restore();
  };

  // Front Wheels (Steerable)
  drawWheel(frontWheelX, -halfW - frontWheelH / 2 + 1, wheelW, frontWheelH, wheelAngle, true);
  drawWheel(frontWheelX, halfW + frontWheelH / 2 - 1, wheelW, frontWheelH, wheelAngle, true);

  // Rear Wheels
  drawWheel(rearWheelX, -halfW - rearHaunchFlare - rearWheelH / 2 + 1.5, wheelW + 1, rearWheelH, 0, false);
  drawWheel(rearWheelX, halfW + rearHaunchFlare + rearWheelH / 2 - 1.5, wheelW + 1, rearWheelH, 0, false);

  // -------------------------------------------------------------
  // 4. FRONT SPLITTER & CANARDS (BumperFront Cosmetics)
  // -------------------------------------------------------------
  const isPickupTruck = archetype === "truck_sport" || archetype === "truck_trophy";
  if (isPickupTruck && (bumperFront.toLowerCase().includes("bull") || bumperFront.toLowerCase().includes("winch") || bumperFront.toLowerCase().includes("pre-runner") || bumperFront.toLowerCase().includes("bash"))) {
    // Front tubular steel bull bar & bash plate guard
    ctx.strokeStyle = "#1e293b";
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(halfL - 1, -halfW * 0.72);
    ctx.lineTo(halfL + 4.5, -halfW * 0.56);
    ctx.lineTo(halfL + 4.5, halfW * 0.56);
    ctx.lineTo(halfL - 1, halfW * 0.72);
    ctx.stroke();
    ctx.fillStyle = "#94a3b8";
    ctx.fillRect(halfL + 0.5, -halfW * 0.42, 3.2, halfW * 0.84);
  } else if (bumperFront === "Carbon Splitter" || archetype === "gt3_prototype" || archetype === "cyber_hyper") {
    ctx.fillStyle = "#05070c";
    ctx.beginPath();
    ctx.moveTo(halfL * 0.90, -halfW * 0.85);
    ctx.lineTo(halfL + 4.5, -halfW * 0.75);
    ctx.lineTo(halfL + 4.5, halfW * 0.75);
    ctx.lineTo(halfL * 0.90, halfW * 0.85);
    ctx.closePath();
    ctx.fill();

    // Strut Rods & Edge Highlight
    ctx.strokeStyle = "#38bdf8";
    ctx.lineWidth = 0.8;
    ctx.stroke();
  }

  if (bumperFront === "Twin Canards") {
    ctx.fillStyle = "#090d16";
    // Left Canards
    ctx.beginPath();
    ctx.moveTo(halfL * 0.75, -halfW * 0.88);
    ctx.lineTo(halfL * 0.92, -halfW * 1.08);
    ctx.lineTo(halfL * 0.82, -halfW * 0.92);
    ctx.closePath();
    ctx.fill();

    // Right Canards
    ctx.beginPath();
    ctx.moveTo(halfL * 0.75, halfW * 0.88);
    ctx.lineTo(halfL * 0.92, halfW * 1.08);
    ctx.lineTo(halfL * 0.82, halfW * 0.92);
    ctx.closePath();
    ctx.fill();
  }

  // -------------------------------------------------------------
  // 5. SIDE SKIRTS & ROCKER BLADES (SideSkirts Cosmetics)
  // -------------------------------------------------------------
  if (sideSkirts === "Carbon Blade Extension" || sideSkirts === "Widebody Flare") {
    ctx.fillStyle = "#090d16";
    const skirtW = bodyLength * 0.48;
    const skirtH = 2.0;
    ctx.fillRect(-skirtW / 2, -halfW - skirtH, skirtW, skirtH);
    ctx.fillRect(-skirtW / 2, halfW, skirtW, skirtH);

    ctx.fillStyle = "#38bdf8";
    ctx.fillRect(-skirtW / 2, -halfW - skirtH, skirtW, 0.6);
    ctx.fillRect(-skirtW / 2, halfW + skirtH - 0.6, skirtW, 0.6);
  }

  // -------------------------------------------------------------
  // 6. MAIN CHASSIS BODY WITH SHAPED CONTOURS
  // -------------------------------------------------------------
  ctx.save();
  ctx.shadowColor = basePaint;
  ctx.shadowBlur = 8;

  // Build the outer body silhouette contour path
  ctx.beginPath();
  // Front Center Nose
  ctx.moveTo(halfL, 0);

  // Front Right Fender Curve
  ctx.quadraticCurveTo(halfL * 0.98, halfW * noseTaper * 0.6, halfL * 0.88, halfW * noseTaper);
  // Front Right Wheel Cutout & Flare
  ctx.lineTo(frontWheelX + wheelW / 2 + 1, halfW * 0.98);
  ctx.lineTo(frontWheelX - wheelW / 2 - 1, halfW * 0.98);

  // Waist / Door Scallop Inset
  ctx.quadraticCurveTo(0, halfW * 0.88, rearWheelX + wheelW / 2 + 1, halfW + rearHaunchFlare);

  // Rear Right Wheel Arch Flare
  ctx.lineTo(rearWheelX - wheelW / 2 - 1, halfW + rearHaunchFlare);
  // Rear Right Corner
  ctx.quadraticCurveTo(-halfL * 0.88, halfW * tailTaper, -halfL, halfW * tailTaper * 0.75);

  // Rear Bumper Edge (Center)
  ctx.lineTo(-halfL, -halfW * tailTaper * 0.75);

  // Rear Left Corner
  ctx.quadraticCurveTo(-halfL * 0.88, -halfW * tailTaper, rearWheelX - wheelW / 2 - 1, -halfW - rearHaunchFlare);
  // Rear Left Wheel Arch Flare
  ctx.lineTo(rearWheelX + wheelW / 2 + 1, -halfW - rearHaunchFlare);

  // Left Waist / Door Scallop Inset
  ctx.quadraticCurveTo(0, -halfW * 0.88, frontWheelX - wheelW / 2 - 1, -halfW * 0.98);
  // Front Left Wheel Cutout
  ctx.lineTo(frontWheelX + wheelW / 2 + 1, -halfW * 0.98);

  // Front Left Fender Curve
  ctx.quadraticCurveTo(halfL * 0.88, -halfW * noseTaper, halfL * 0.98, -halfW * noseTaper * 0.6);
  ctx.closePath();

  // Primary Paint Fill with Finish Shading
  if (paintFinish === "matte") {
    ctx.fillStyle = basePaint;
    ctx.fill();
  } else if (paintFinish === "chrome") {
    const chromeGrad = ctx.createLinearGradient(-halfL, -halfW, halfL, halfW);
    chromeGrad.addColorStop(0, "#94a3b8");
    chromeGrad.addColorStop(0.35, "#f8fafc");
    chromeGrad.addColorStop(0.5, basePaint);
    chromeGrad.addColorStop(0.7, "#0f172a");
    chromeGrad.addColorStop(1, basePaint);
    ctx.fillStyle = chromeGrad;
    ctx.fill();
  } else if (paintFinish === "chameleon") {
    const chamGrad = ctx.createLinearGradient(-halfL, -halfW, halfL, halfW);
    chamGrad.addColorStop(0, basePaint);
    chamGrad.addColorStop(0.5, "#a855f7");
    chamGrad.addColorStop(1, "#00f0ff");
    ctx.fillStyle = chamGrad;
    ctx.fill();
  } else {
    // Metallic / Gloss
    const bodyGrad = ctx.createLinearGradient(0, -halfW, 0, halfW);
    bodyGrad.addColorStop(0, basePaint);
    bodyGrad.addColorStop(0.18, "#ffffff44"); // Glancing highlight
    bodyGrad.addColorStop(0.5, basePaint);
    bodyGrad.addColorStop(0.82, "#00000033"); // Lower shadow
    bodyGrad.addColorStop(1, basePaint);
    ctx.fillStyle = bodyGrad;
    ctx.fill();
  }

  ctx.restore();

  // Edge outline for crisp cartoon / high-res motorsport contrast
  ctx.strokeStyle = "rgba(0, 0, 0, 0.4)";
  ctx.lineWidth = 1.0;
  ctx.stroke();

  // -------------------------------------------------------------
  // 7. BODY DECALS & CUSTOM RACING LIVERIES
  // -------------------------------------------------------------
  const effectivePattern = cosmetics.decalPattern || bodyDecals || "None";
  const decalPrimary = cosmetics.decalPrimaryColor || "#ffffff";
  const decalSecondary = cosmetics.decalSecondaryColor || "#ef4444";
  const decalAlpha = Math.max(0.2, Math.min(1, (cosmetics.decalOpacity ?? 95) / 100));
  const decalScale = Math.max(0.6, Math.min(1.4, (cosmetics.decalScale ?? 100) / 100));

  ctx.save();
  ctx.globalAlpha = decalAlpha;
  if (effectivePattern === "Kestrel Racing Stripes" || effectivePattern === "Apex Racing Stripes" || effectivePattern === "Dual Le Mans Stripes") {
    ctx.fillStyle = decalPrimary;
    const stripeW = 2.4 * decalScale;
    const gap = 1.2;
    ctx.fillRect(-halfL * 0.95, -gap - stripeW, bodyLength * 0.92, stripeW);
    ctx.fillRect(-halfL * 0.95, gap, bodyLength * 0.92, stripeW);

    ctx.fillStyle = decalSecondary;
    ctx.fillRect(-halfL * 0.95, -gap, bodyLength * 0.92, gap * 2);
  } else if (effectivePattern === "Works Tri-Stripe") {
    const bw = 1.8 * decalScale;
    ctx.fillStyle = decalPrimary;
    ctx.fillRect(-halfL * 0.92, -bw * 1.5, bodyLength * 0.88, bw);
    ctx.fillStyle = "#1d4ed8";
    ctx.fillRect(-halfL * 0.92, -bw * 0.5, bodyLength * 0.88, bw);
    ctx.fillStyle = decalSecondary;
    ctx.fillRect(-halfL * 0.92, bw * 0.5, bodyLength * 0.88, bw);
  } else if (effectivePattern === "Scuderia Tricolore") {
    const bw = 1.5 * decalScale;
    ctx.fillStyle = decalSecondary;
    ctx.fillRect(-halfL * 0.92, -bw * 1.5, bodyLength * 0.88, bw);
    ctx.fillStyle = decalPrimary;
    ctx.fillRect(-halfL * 0.92, -bw * 0.5, bodyLength * 0.88, bw);
    ctx.fillStyle = "#ef4444";
    ctx.fillRect(-halfL * 0.92, bw * 0.5, bodyLength * 0.88, bw);
  } else if (effectivePattern === "Apex Offset Stripe") {
    ctx.fillStyle = decalPrimary;
    ctx.fillRect(-halfL * 0.92, -halfW * 0.45, bodyLength * 0.88, 3.2 * decalScale);
    ctx.fillStyle = decalSecondary;
    ctx.fillRect(-halfL * 0.92, -halfW * 0.45 + 3.4 * decalScale, bodyLength * 0.88, 1.4);
  } else if (effectivePattern === "Cyber Drift Pattern") {
    ctx.strokeStyle = decalPrimary;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(frontWheelX, -halfW * 0.6);
    ctx.lineTo(frontWheelX - 8, -halfW * 0.9);
    ctx.lineTo(frontWheelX - 16, -halfW * 0.65);
    ctx.moveTo(frontWheelX, halfW * 0.6);
    ctx.lineTo(frontWheelX - 8, halfW * 0.9);
    ctx.lineTo(frontWheelX - 16, halfW * 0.65);
    ctx.stroke();

    ctx.fillStyle = decalSecondary;
    ctx.fillRect(frontWheelX - 12, -halfW * 0.85, 3, 3);
    ctx.fillRect(frontWheelX - 12, halfW * 0.75, 3, 3);
  } else if (effectivePattern === "Timed Carbon Livery" || effectivePattern === "Foreign Fuels Livery" || effectivePattern === "Touge Drift Slash") {
    ctx.fillStyle = decalPrimary;
    ctx.beginPath();
    ctx.moveTo(12, -halfW * 0.85);
    ctx.lineTo(2, halfW * 0.85);
    ctx.lineTo(-4, halfW * 0.85);
    ctx.lineTo(6, -halfW * 0.85);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = decalSecondary;
    ctx.beginPath();
    ctx.moveTo(4, -halfW * 0.85);
    ctx.lineTo(-6, halfW * 0.85);
    ctx.lineTo(-10, halfW * 0.85);
    ctx.lineTo(0, -halfW * 0.85);
    ctx.closePath();
    ctx.fill();
  } else if (effectivePattern === "Timed Carbon #67" || effectivePattern === "Heritage Roundel") {
    ctx.fillStyle = decalSecondary;
    ctx.beginPath();
    ctx.moveTo(halfL * 0.7, -halfW * 0.4);
    ctx.lineTo(halfL * 0.3, halfW * 0.5);
    ctx.lineTo(halfL * 0.2, halfW * 0.4);
    ctx.lineTo(halfL * 0.6, -halfW * 0.5);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(frontWheelX - 2, 0, 4.5 * decalScale, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#090d16";
    ctx.font = "bold 5px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    const rText = (cosmetics.customDoorText || cosmetics.doorDecal || "67").replace("#", "").slice(0, 3);
    ctx.fillText(rText, frontWheelX - 2, 0.5);
  } else if (effectivePattern === "Carbon Body Accents") {
    ctx.fillStyle = "rgba(10, 15, 25, 0.7)";
    drawRoundRectPath(ctx, halfL * 0.3, -halfW * 0.5, halfL * 0.45, halfW, 3);
    ctx.fill();
    drawRoundRectPath(ctx, -halfL * 0.9, -halfW * 0.45, halfL * 0.4, halfW * 0.9, 2);
    ctx.fill();
  }
  ctx.restore();

  // -------------------------------------------------------------
  // 8. HOOD DETAILS (Hood Cosmetics & Heat Extraction)
  // -------------------------------------------------------------
  const hoodX = frontWheelX - 2;
  const hoodW = halfL * 0.55;
  const hoodH = halfW * 0.9;

  if (hoodType === "Vented Carbon") {
    ctx.fillStyle = "#090d16";
    drawRoundRectPath(ctx, hoodX - hoodW / 2, -hoodH / 2, hoodW, hoodH, 2);
    ctx.fill();

    // Carbon extraction louvers
    ctx.fillStyle = "#38bdf8";
    for (let i = -3; i <= 3; i += 2.5) {
      ctx.fillRect(hoodX - 3, i - 0.5, 6, 1);
    }
  } else if (hoodType === "Double Scoop") {
    ctx.fillStyle = "#090d16";
    ctx.fillRect(hoodX - 2, -halfW * 0.38, 7, 3);
    ctx.fillRect(hoodX - 2, halfW * 0.25, 7, 3);

    ctx.fillStyle = "#f59e0b";
    ctx.fillRect(hoodX + 3, -halfW * 0.38, 2, 3);
    ctx.fillRect(hoodX + 3, halfW * 0.25, 2, 3);
  } else if (hoodType === "Glass Engine Window" || archetype === "luxury_hyper" || archetype === "ferrari_berlinetta") {
    // Mid/Rear Engine Glass Window
    const engineX = rearWheelX + 6;
    ctx.fillStyle = "rgba(56, 189, 248, 0.35)";
    ctx.strokeStyle = "#38bdf8";
    ctx.lineWidth = 0.8;
    drawRoundRectPath(ctx, engineX - 5, -halfW * 0.45, 10, halfW * 0.9, 2);
    ctx.fill();
    ctx.stroke();

    // V8/V12 Anodized Red Cylinder Head Valve Covers
    ctx.fillStyle = "#ef4444";
    ctx.fillRect(engineX - 3, -halfW * 0.35, 6, 2.5);
    ctx.fillRect(engineX - 3, halfW * 0.15, 6, 2.5);
  } else if (archetype === "nissan_gtr") {
    // Dual Nismo Hood NACA Extraction Ducts
    ctx.fillStyle = "#090d16";
    ctx.fillRect(hoodX - 2, -halfW * 0.34, 6, 2.2);
    ctx.fillRect(hoodX - 2, halfW * 0.22, 6, 2.2);
  } else if (archetype === "bmw_gt") {
    // BMW M Power-Dome Center Bulge
    ctx.fillStyle = "rgba(15, 23, 42, 0.55)";
    drawRoundRectPath(ctx, hoodX - 4, -halfW * 0.22, 9, halfW * 0.44, 2);
    ctx.fill();
  }

  // -------------------------------------------------------------
  // 8.5 PICKUP TRUCK OPEN CARGO BED / TONNEAU / CHASE RACK
  // -------------------------------------------------------------
  if (isPickupTruck) {
    const bedStartX = -halfL + 2.4;
    const bedEndX = cabinOffset - cabinLength / 2 - 1.0;
    const bedW = Math.max(10, bedEndX - bedStartX);
    const bedH = bodyWidth * 0.78;
    const bedSetup = (cosmetics.trunk || "").toLowerCase();

    if (bedSetup.includes("trifold") || bedSetup.includes("fastback") || bedSetup.includes("tonneau")) {
      // Closed Sleek Tonneau Cover across pickup bed
      ctx.fillStyle = "#0f172a";
      drawRoundRectPath(ctx, bedStartX, -bedH / 2, bedW, bedH, 1.5);
      ctx.fill();
      ctx.strokeStyle = "#334155";
      ctx.lineWidth = 0.8;
      ctx.stroke();
      // Folding panel ribs
      for (let rx = bedStartX + bedW * 0.33; rx < bedEndX - 1; rx += bedW * 0.33) {
        ctx.beginPath();
        ctx.moveTo(rx, -bedH / 2 + 1);
        ctx.lineTo(rx, bedH / 2 - 1);
        ctx.stroke();
      }
    } else {
      // Open Recessed Dark Cargo Bedliner with Ribbed Floor
      ctx.fillStyle = "#070a10";
      drawRoundRectPath(ctx, bedStartX, -bedH / 2, bedW, bedH, 1.5);
      ctx.fill();
      ctx.strokeStyle = "#1e293b";
      ctx.lineWidth = 1.0;
      ctx.stroke();
      for (let ry = -bedH * 0.35; ry <= bedH * 0.35; ry += 2.6) {
        ctx.beginPath();
        ctx.moveTo(bedStartX + 1.5, ry);
        ctx.lineTo(bedEndX - 1.5, ry);
        ctx.stroke();
      }
      if (bedSetup.includes("toolbox")) {
        ctx.fillStyle = "#cbd5e1";
        ctx.fillRect(bedEndX - 5.5, -bedH * 0.44, 4.5, bedH * 0.88);
      } else if (bedSetup.includes("spare") || archetype === "truck_trophy") {
        // Mounted full-size off-road spare tire inside open truck bed
        ctx.fillStyle = "#111827";
        ctx.beginPath();
        ctx.ellipse(bedStartX + bedW * 0.45, 0, 5.2, 6.2, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "#64748b";
        ctx.lineWidth = 1.4;
        ctx.stroke();
      }
    }

    // Baja Tubular Chase Rack behind cab
    const spLow = spoilerType.toLowerCase();
    if (spLow.includes("chase") || spLow.includes("rollbar")) {
      ctx.strokeStyle = "#475569";
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(bedEndX - 1, -bedH * 0.48);
      ctx.lineTo(bedEndX - 1, bedH * 0.48);
      ctx.moveTo(bedEndX - 1, -bedH * 0.38);
      ctx.lineTo(bedStartX + 4, -bedH * 0.28);
      ctx.moveTo(bedEndX - 1, bedH * 0.38);
      ctx.lineTo(bedStartX + 4, bedH * 0.28);
      ctx.stroke();
    }
  }

  // -------------------------------------------------------------
  // 9. CABIN COCKPIT & WINDOW GLASS
  // -------------------------------------------------------------
  const cabinX = cabinOffset;
  ctx.save();

  // Glass Base Tint
  let glassColor = "rgba(15, 23, 42, 0.85)";
  if (tint === "Limo Black 5%") {
    glassColor = "rgba(5, 7, 12, 0.96)";
  } else if (tint === "Chameleon Violet") {
    glassColor = "rgba(147, 51, 234, 0.65)";
  } else if (tint === "Gold Reflective") {
    glassColor = "rgba(234, 179, 8, 0.65)";
  } else if (tint === "Midnight Blue") {
    glassColor = "rgba(30, 58, 138, 0.75)";
  } else if (tint === "Clear Glass") {
    glassColor = "rgba(56, 189, 248, 0.45)";
  }

  // Cockpit Greenhouse Area
  ctx.fillStyle = glassColor;
  drawRoundRectPath(ctx, cabinX - cabinLength / 2, -cabinWidth / 2, cabinLength, cabinWidth, isPickupTruck ? 2.5 : 5);
  ctx.fill();

  // Glass Glare / Specular Highlight
  const glassGrad = ctx.createLinearGradient(cabinX - cabinLength / 2, -cabinWidth / 2, cabinX + cabinLength / 2, cabinWidth / 2);
  glassGrad.addColorStop(0, "rgba(255, 255, 255, 0.35)");
  glassGrad.addColorStop(0.4, "rgba(255, 255, 255, 0.05)");
  glassGrad.addColorStop(1, "rgba(255, 255, 255, 0)");
  ctx.fillStyle = glassGrad;
  drawRoundRectPath(ctx, cabinX - cabinLength / 2 + 1, -cabinWidth / 2 + 1, cabinLength - 2, cabinWidth - 2, isPickupTruck ? 2 : 4);
  ctx.fill();

  // Painted Roof Panel (Between Windshield and Rear Glass)
  const roofW = isPickupTruck ? cabinLength * 0.68 : cabinLength * 0.52;
  const roofH = isPickupTruck ? cabinWidth * 0.92 : cabinWidth * 0.82;
  ctx.fillStyle = basePaint;
  drawRoundRectPath(ctx, cabinX - roofW / 2 + (isPickupTruck ? -0.5 : 0.5), -roofH / 2, roofW, roofH, isPickupTruck ? 2 : 3);
  ctx.fill();

  // Pickup Cab LED Roof Lightbar
  if (isPickupTruck && (cosmetics.roofFront || "").toLowerCase().includes("lightbar")) {
    ctx.fillStyle = "#facc15";
    ctx.fillRect(cabinX + roofW * 0.35, -roofH * 0.42, 1.8, roofH * 0.84);
  }

  // Roof Scoop / Shark Fin (For Le Mans / GT3 / Cyber Archetype)
  if (archetype === "cyber_hyper" || archetype === "gt3_prototype") {
    // Central Stabilizing Dorsal Fin
    ctx.fillStyle = "#090d16";
    ctx.fillRect(cabinX - roofW / 2 - 2, -0.8, roofW + 8, 1.6);
    ctx.fillStyle = "#00f0ff";
    ctx.fillRect(cabinX - roofW / 2 - 2, -0.4, roofW + 8, 0.8);
  }

  // Windshield Decal Banner Strip
  if (windshieldDecal !== "NONE") {
    const bannerX = cabinX + cabinLength / 2 - 2.5;
    ctx.fillStyle = "#090d16";
    ctx.fillRect(bannerX, -cabinWidth / 2 + 1, 2, cabinWidth - 2);
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(bannerX + 0.5, -cabinWidth / 2 + 2, 1, cabinWidth - 4);
  }

  // Driver Helmet / Interior Detail (if Clear or Light Glass)
  if (tint === "Clear Glass" || tint === "Midnight Blue") {
    ctx.fillStyle = "#f59e0b"; // Driver racing helmet
    ctx.beginPath();
    ctx.arc(cabinX - 1, -cabinWidth * 0.22, 2.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#000000"; // Visor
    ctx.fillRect(cabinX - 0.5, -cabinWidth * 0.22 - 1, 1.8, 2);
  }

  ctx.restore();

  // -------------------------------------------------------------
  // 10. SIDE MIRRORS (Left & Right Body-Mounted)
  // -------------------------------------------------------------
  if (mirrors !== "None") {
    const mLow = mirrors.toLowerCase();
    const mirrorX = cabinX + cabinLength / 2 - 2.5;
    const isAero = mLow.includes("aero");
    const isChrome = mLow.includes("chrome") || mLow.includes("bullet");
    const mirrorOutreach = halfW + (isAero ? 3.5 : 2.9);
    const housingW = isAero ? 3.4 : 2.8;
    const housingH = isAero ? 2.5 : 2.1;
    const mirrorColor = isChrome
      ? "#e2e8f0"
      : mLow.includes("carbon") || isAero
      ? "#0f172a"
      : basePaint;

    for (const sy of [-1, 1]) {
      // Mounting stalk bridging door flank out to mirror housing
      ctx.fillStyle = isChrome ? "#cbd5e1" : "#1e293b";
      ctx.fillRect(
        mirrorX - 0.8,
        sy < 0 ? -mirrorOutreach + housingH * 0.5 : halfW * 0.9,
        1.5,
        mirrorOutreach - halfW * 0.9 - housingH * 0.5 + 0.5
      );

      // Mirror pod on left (-Y) and right (+Y) sides
      const podY = sy < 0 ? -mirrorOutreach : mirrorOutreach - housingH;
      ctx.fillStyle = mirrorColor;
      drawRoundRectPath(ctx, mirrorX - housingW * 0.45, podY, housingW, housingH, 0.9);
      ctx.fill();
      ctx.strokeStyle = isChrome ? "#64748b" : "rgba(255,255,255,0.28)";
      ctx.lineWidth = 0.6;
      ctx.stroke();

      // Rear-facing reflective glass edge
      ctx.fillStyle = "#bae6fd";
      ctx.fillRect(mirrorX - housingW * 0.45, podY + 0.4, 0.8, housingH - 0.8);
    }
  }

  // -------------------------------------------------------------
  // 11. REAR SPOILER / WING (Spoiler Cosmetics)
  // -------------------------------------------------------------
  ctx.save();
  const spoilerX = -halfL * 0.95;

  if (spoilerType === "None") {
    // Clean flush trunk deck - draw clean shut line
    ctx.fillStyle = "#090d16";
    ctx.fillRect(spoilerX, -halfW * 0.6, 0.8, halfW * 1.2);
  } else if (spoilerType === "Stock Lip") {
    ctx.fillStyle = "#090d16";
    ctx.fillRect(spoilerX - 1, -halfW * 0.68, 2.2, halfW * 1.36);
    ctx.fillStyle = basePaint;
    ctx.fillRect(spoilerX - 1, -halfW * 0.68, 1.2, halfW * 1.36);
  } else if (spoilerType === "Ducktail") {
    // Molded kick-up ducktail spoiler
    ctx.fillStyle = "#090d16";
    ctx.beginPath();
    ctx.moveTo(spoilerX + 1, -halfW * 0.75);
    ctx.lineTo(spoilerX - 2.5, -halfW * 0.82);
    ctx.lineTo(spoilerX - 2.5, halfW * 0.82);
    ctx.lineTo(spoilerX + 1, halfW * 0.75);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = basePaint;
    ctx.fillRect(spoilerX - 2.5, -halfW * 0.78, 1.2, halfW * 1.56);
  } else if (spoilerType === "Carbon Blade") {
    // Low-mount sleek carbon blade wing
    const wingW = 3.5;
    const wingH = bodyWidth * 0.92;
    // Wing Mounts
    ctx.fillStyle = "#05070c";
    ctx.fillRect(spoilerX + 1, -halfW * 0.35, 3.5, 1.5);
    ctx.fillRect(spoilerX + 1, halfW * 0.35 - 1.5, 3.5, 1.5);

    // Carbon Wing Blade
    ctx.fillStyle = "#090d16";
    ctx.fillRect(spoilerX - wingW / 2, -wingH / 2, wingW, wingH);

    // Carbon Endplates
    ctx.fillStyle = basePaint;
    ctx.fillRect(spoilerX - wingW / 2 - 0.5, -wingH / 2, wingW + 1, 2.0);
    ctx.fillRect(spoilerX - wingW / 2 - 0.5, wingH / 2 - 2.0, wingW + 1, 2.0);
  } else if (spoilerType === "GT Wing") {
    // High-mount swan-neck carbon GT wing
    const wingW = 4.0;
    const wingH = bodyWidth * 1.08; // Extends slightly past body

    // Swan-neck upright stanchions
    ctx.fillStyle = "#05070c";
    ctx.fillRect(spoilerX + 1.5, -halfW * 0.42, 4.0, 1.8);
    ctx.fillRect(spoilerX + 1.5, halfW * 0.42 - 1.8, 4.0, 1.8);

    // Main 3D Carbon Wing Element
    ctx.fillStyle = "#090d16";
    ctx.shadowColor = "#000000";
    ctx.shadowBlur = 4;
    drawRoundRectPath(ctx, spoilerX - 2, -wingH / 2, wingW, wingH, 1.5);
    ctx.fill();
    ctx.shadowBlur = 0;

    // Wing Leading Edge Highlight
    ctx.fillStyle = "#334155";
    ctx.fillRect(spoilerX + 1, -wingH / 2 + 1, 0.8, wingH - 2);

    // Aerodynamic Carbon Endplates
    ctx.fillStyle = basePaint;
    ctx.fillRect(spoilerX - 3.5, -wingH / 2, 6.0, 2.5);
    ctx.fillRect(spoilerX - 3.5, wingH / 2 - 2.5, 6.0, 2.5);
  } else if (spoilerType === "Hyper TimeAttack") {
    // Extreme TimeAttack Dual-Element Wing
    const wingW = 5.2;
    const wingH = bodyWidth * 1.25; // Massive width!

    // Chassis-mount struts
    ctx.fillStyle = "#020617";
    ctx.fillRect(spoilerX + 2, -halfW * 0.5, 4.5, 2.0);
    ctx.fillRect(spoilerX + 2, halfW * 0.5 - 2.0, 4.5, 2.0);

    // Primary Carbon Element
    ctx.fillStyle = "#090d16";
    ctx.fillRect(spoilerX - 3, -wingH / 2, wingW, wingH);

    // Secondary Upper Gurney Flap
    ctx.fillStyle = "#38bdf8";
    ctx.fillRect(spoilerX - 3.5, -wingH / 2 + 2, 0.8, wingH - 4);

    // Giant Angled Endplates
    ctx.fillStyle = basePaint;
    ctx.fillRect(spoilerX - 4.5, -wingH / 2, 7.5, 3.0);
    ctx.fillRect(spoilerX - 4.5, wingH / 2 - 3.0, 7.5, 3.0);
  } else if (spoilerType === "Whaletail" || archetype === "boxer_track") {
    // Classic Boxer Turbo Whaletail
    const wingW = 6.0;
    const wingH = bodyWidth * 0.95;
    ctx.fillStyle = "#090d16";
    drawRoundRectPath(ctx, spoilerX - 3, -wingH / 2, wingW, wingH, 2.5);
    ctx.fill();

    // Cooling louver slits
    ctx.fillStyle = "#000000";
    for (let i = -halfW * 0.35; i <= halfW * 0.35; i += 2.5) {
      ctx.fillRect(spoilerX - 1.5, i - 0.5, 3.5, 1.0);
    }
  }

  ctx.restore();

  // -------------------------------------------------------------
  // 12. TAILLIGHTS & BRAKING ILLUMINATION
  // -------------------------------------------------------------
  ctx.save();
  const tailX = -halfL + 0.5;
  const tailH = 2.2;
  const tailW = halfW * tailTaper * 0.65;

  // Glow brighter on braking
  const tailColor = isBraking ? "#ff0000" : "#dc2626";
  ctx.fillStyle = tailColor;
  ctx.shadowColor = tailColor;
  ctx.shadowBlur = isBraking ? 16 : 5;

  if (archetype === "nissan_gtr" || archetype === "ferrari_berlinetta") {
    // Quad Round Ring Taillights
    [-tailW * 0.85, -tailW * 0.42, tailW * 0.42, tailW * 0.85].forEach((ty) => {
      ctx.beginPath();
      ctx.arc(tailX + 0.5, ty, 1.35, 0, Math.PI * 2);
      ctx.fill();
    });
  } else {
    // Left & Right LED Taillight Bars
    ctx.fillRect(tailX, -tailW, 1.5, tailW * 0.7);
    ctx.fillRect(tailX, tailW * 0.3, 1.5, tailW * 0.7);

    // Center LED Lightbar Connector (Cyber / Modern Supercar)
    if (archetype === "cyber_hyper" || archetype === "gt3_prototype" || archetype === "luxury_hyper") {
      ctx.fillRect(tailX, -tailW, 1.2, tailW * 2);
    }
  }

  ctx.restore();

  // -------------------------------------------------------------
  // 13. REAR DIFFUSER & EXHAUST FLAMES (BumperRear Cosmetics)
  // -------------------------------------------------------------
  const diffuserX = -halfL - 1.5;
  if (bumperRear === "LED Diffuser" || bumperRear === "Carbon GT Diffuser" || archetype === "gt3_prototype") {
    ctx.fillStyle = "#090d16";
    // Diffuser strakes
    ctx.fillRect(diffuserX, -halfW * 0.45, 2.5, 1.2);
    ctx.fillRect(diffuserX, -halfW * 0.20, 3.0, 1.2);
    ctx.fillRect(diffuserX, halfW * 0.20 - 1.2, 3.0, 1.2);
    ctx.fillRect(diffuserX, halfW * 0.45 - 1.2, 2.5, 1.2);

    // Center F1 Red Rain Light
    if (bumperRear === "LED Diffuser") {
      ctx.fillStyle = (timeNow % 500 < 250) ? "#ef4444" : "#7f1d1d";
      ctx.fillRect(diffuserX + 0.5, -1, 1.5, 2);
    }
  }

  // Exhaust Tips
  const exX = -halfL - 1.2;
  ctx.fillStyle = exhaust.includes("Titanium") ? "#0284c7" : "#cbd5e1";
  ctx.fillRect(exX, -halfW * 0.3, 2, 2.2);
  ctx.fillRect(exX, halfW * 0.3 - 2.2, 2, 2.2);

  // NOS Nitrous Flame Bursts
  if (isNosActive) {
    ctx.save();
    const flameL = 10 + Math.random() * 8;
    const flameGrad = ctx.createLinearGradient(exX, 0, exX - flameL, 0);
    flameGrad.addColorStop(0, "#00f0ff");
    flameGrad.addColorStop(0.5, "#a855f7");
    flameGrad.addColorStop(1, "rgba(255, 255, 255, 0)");

    ctx.fillStyle = flameGrad;
    // Left Flame
    ctx.beginPath();
    ctx.moveTo(exX, -halfW * 0.3);
    ctx.lineTo(exX - flameL, -halfW * 0.3 + 1.1);
    ctx.lineTo(exX, -halfW * 0.3 + 2.2);
    ctx.closePath();
    ctx.fill();

    // Right Flame
    ctx.beginPath();
    ctx.moveTo(exX, halfW * 0.3 - 2.2);
    ctx.lineTo(exX - flameL, halfW * 0.3 - 1.1);
    ctx.lineTo(exX, halfW * 0.3);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // -------------------------------------------------------------
  // 14. DRIVER OVERLAY TAG (For AI Rivals or Spectators)
  // -------------------------------------------------------------
  if (label || isAi) {
    ctx.save();
    ctx.rotate(-angle); // Keep text horizontal
    ctx.fillStyle = isAi ? "rgba(255, 255, 255, 0.85)" : "#00f0ff";
    ctx.font = "bold 9px monospace";
    ctx.textAlign = "center";
    ctx.textBaseline = "bottom";
    ctx.fillText(label || "AI", 0, -halfW - 8);
    ctx.restore();
  }

  ctx.restore();
}
