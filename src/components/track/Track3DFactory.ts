/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * 3D Procedural Race Tracks & Environment Factory
 * Builds flat-on-ground wide multi-lane 3D circuits with:
 * - Twist-free flat road ribbons & procedural multi-lane asphalt CanvasTextures
 * - Concrete Jersey plinths, double W-beam Armco crash barriers, instanced I-beam posts & reflectors
 * - Overhead highway light arches + sculpted street lamp fixtures with active PointLights
 * - Architectural paddock/pit garages, overhead sector bridges, multi-tier skyscrapers & grandstands
 */

import * as THREE from "three";

export interface Track3DConfig {
  id: string;
  name: string;
  tagline: string;
  theme: "city" | "speedway" | "mountain" | "drag" | "highway";
  totalDistanceMeters: number;
  curve: THREE.CatmullRomCurve3;
  width: number;
  skyColor: number;
  fogColor: number;
  ambientLightColor: number;
  trackColor: number;
  kerbColor1: number;
  kerbColor2: number;
  buildingsCount: number;
}

// 1. Neo Shinjuku Street Circuit (Wide flat metropolitan circuit)
const shinjukuPoints = [
  new THREE.Vector3(0, 0, 0),
  new THREE.Vector3(0, 0, 190),
  new THREE.Vector3(75, 0, 340),
  new THREE.Vector3(205, 0, 445),
  new THREE.Vector3(375, 0, 480),
  new THREE.Vector3(520, 0, 405),
  new THREE.Vector3(595, 0, 260),
  new THREE.Vector3(575, 0, 95),
  new THREE.Vector3(475, 0, -55),
  new THREE.Vector3(335, 0, -155),
  new THREE.Vector3(165, 0, -170),
  new THREE.Vector3(45, 0, -85)
];
const shinjukuCurve = new THREE.CatmullRomCurve3(shinjukuPoints, true, "centripetal");

// 2. Cyber-Ring Super Speedway (Wide flat high-velocity tri-oval)
const speedwayPoints = [
  new THREE.Vector3(-270, 0, 0),
  new THREE.Vector3(-270, 0, 360),
  new THREE.Vector3(-165, 0, 600),
  new THREE.Vector3(0, 0, 710),
  new THREE.Vector3(195, 0, 640),
  new THREE.Vector3(345, 0, 430),
  new THREE.Vector3(345, 0, -210),
  new THREE.Vector3(235, 0, -440),
  new THREE.Vector3(0, 0, -505),
  new THREE.Vector3(-195, 0, -395)
];
const speedwayCurve = new THREE.CatmullRomCurve3(speedwayPoints, true, "centripetal");

// 3. Akina Midnight Touge Pass (Flat ground-level wide switchbacks & hairpins)
const tougePoints = [
  new THREE.Vector3(0, 0, 0),
  new THREE.Vector3(35, 0, 130),
  new THREE.Vector3(145, 0, 235),
  new THREE.Vector3(70, 0, 355),
  new THREE.Vector3(-50, 0, 445),
  new THREE.Vector3(55, 0, 555),
  new THREE.Vector3(195, 0, 610),
  new THREE.Vector3(325, 0, 515),
  new THREE.Vector3(255, 0, 360),
  new THREE.Vector3(355, 0, 225),
  new THREE.Vector3(305, 0, 80),
  new THREE.Vector3(195, 0, -45),
  new THREE.Vector3(65, 0, -65)
];
const tougeCurve = new THREE.CatmullRomCurve3(tougePoints, true, "centripetal");

// 4. Metro Underground 1-Mile Drag Strip (Wide flat 4-lane sprint + return loop)
const dragPoints = [
  new THREE.Vector3(0, 0, 0),
  new THREE.Vector3(0, 0, 520),
  new THREE.Vector3(0, 0, 1040),
  new THREE.Vector3(0, 0, 1600),
  new THREE.Vector3(75, 0, 1765),
  new THREE.Vector3(175, 0, 1600),
  new THREE.Vector3(175, 0, 520),
  new THREE.Vector3(175, 0, 0),
  new THREE.Vector3(75, 0, -95)
];
const dragCurve = new THREE.CatmullRomCurve3(dragPoints, true, "centripetal");

// 5. Midnight Outlaw Expressway (Sweeping flat coastal expressway & long top-speed straight)
const highwayPoints = [
  new THREE.Vector3(0, 0, 0),
  new THREE.Vector3(0, 0, 480),
  new THREE.Vector3(45, 0, 960),
  new THREE.Vector3(170, 0, 1380),
  new THREE.Vector3(340, 0, 1460),
  new THREE.Vector3(460, 0, 1180),
  new THREE.Vector3(440, 0, 620),
  new THREE.Vector3(360, 0, 120),
  new THREE.Vector3(220, 0, -160),
  new THREE.Vector3(65, 0, -120)
];
const highwayCurve = new THREE.CatmullRomCurve3(highwayPoints, true, "centripetal");

// 6–10. New career chapter circuits.
const harborlineCurve = new THREE.CatmullRomCurve3([
  new THREE.Vector3(-260,0,-40),new THREE.Vector3(-180,0,260),new THREE.Vector3(10,0,380),
  new THREE.Vector3(260,0,250),new THREE.Vector3(300,0,-40),new THREE.Vector3(160,0,-280),
  new THREE.Vector3(-80,0,-330)
], true, "centripetal");
const solsticeCurve = new THREE.CatmullRomCurve3([
  new THREE.Vector3(-300,0,0),new THREE.Vector3(-230,0,360),new THREE.Vector3(0,0,520),
  new THREE.Vector3(280,0,340),new THREE.Vector3(340,0,20),new THREE.Vector3(180,0,-300),
  new THREE.Vector3(-100,0,-390)
], true, "centripetal");
const borealisCurve = new THREE.CatmullRomCurve3([
  new THREE.Vector3(-240,0,-180),new THREE.Vector3(-320,0,100),new THREE.Vector3(-120,0,330),
  new THREE.Vector3(120,0,260),new THREE.Vector3(300,0,440),new THREE.Vector3(360,0,120),
  new THREE.Vector3(180,0,-180),new THREE.Vector3(-40,0,-320)
], true, "centripetal");
const aetherisGPCurve = new THREE.CatmullRomCurve3([
  new THREE.Vector3(-330,0,-180),new THREE.Vector3(-280,0,240),new THREE.Vector3(-60,0,360),
  new THREE.Vector3(120,0,180),new THREE.Vector3(300,0,340),new THREE.Vector3(350,0,-100),
  new THREE.Vector3(140,0,-320),new THREE.Vector3(-100,0,-240)
], true, "centripetal");
const foundryCurve = new THREE.CatmullRomCurve3([
  new THREE.Vector3(-240,0,-100),new THREE.Vector3(-80,0,280),new THREE.Vector3(180,0,340),
  new THREE.Vector3(340,0,100),new THREE.Vector3(180,0,-160),new THREE.Vector3(40,0,160),
  new THREE.Vector3(-160,0,100)
], true, "centripetal");

export const TRACK_3D_CONFIGS: Track3DConfig[] = [
  {
    id: "neo-shinjuku",
    name: "Neo Shinjuku Street GP",
    tagline: "District 4 // Wide 4-Lane Neon Avenue & Skyscraper Chicanes",
    theme: "city",
    totalDistanceMeters: 3350,
    curve: shinjukuCurve,
    width: 26,
    skyColor: 0x0b1224,
    fogColor: 0x0c1428,
    ambientLightColor: 0x334155,
    trackColor: 0x202736,
    kerbColor1: 0x00f0ff,
    kerbColor2: 0xf43f5e,
    buildingsCount: 78
  },
  {
    id: "cyber-ring",
    name: "Cyber-Ring Super Speedway",
    tagline: "District 9 // 5-Lane High-Velocity Tri-Oval & Stadium Floodlights",
    theme: "speedway",
    totalDistanceMeters: 4250,
    curve: speedwayCurve,
    width: 32,
    skyColor: 0x100b24,
    fogColor: 0x120d2a,
    ambientLightColor: 0x3b2d68,
    trackColor: 0x1e2130,
    kerbColor1: 0xf59e0b,
    kerbColor2: 0x38bdf8,
    buildingsCount: 58
  },
  {
    id: "akina-drift",
    name: "Akina Midnight Touge Pass",
    tagline: "Mount Akina // Wide Hairpins, Guardrail Switchbacks & Alpine Lights",
    theme: "mountain",
    totalDistanceMeters: 3050,
    curve: tougeCurve,
    width: 24,
    skyColor: 0x071324,
    fogColor: 0x09182c,
    ambientLightColor: 0x1e3a5f,
    trackColor: 0x1c2432,
    kerbColor1: 0xef4444,
    kerbColor2: 0xf8fafc,
    buildingsCount: 44
  },
  {
    id: "metro-drag",
    name: "Metro 1-Mile Pro 3D Drag Strip",
    tagline: "District 1 // Wide 4-Lane Warehouse Straight & Illuminated Strip",
    theme: "drag",
    totalDistanceMeters: 3500,
    curve: dragCurve,
    width: 28,
    skyColor: 0x0e0d1d,
    fogColor: 0x111022,
    ambientLightColor: 0x332d42,
    trackColor: 0x20212b,
    kerbColor1: 0xf59e0b,
    kerbColor2: 0x00f0ff,
    buildingsCount: 64
  },
  {
    id: "outlaw-highway",
    name: "Midnight Outlaw Expressway",
    tagline: "Aetheris Coast // Wide Coastal Expressway & Overhead Light Arches",
    theme: "highway",
    totalDistanceMeters: 3800,
    curve: highwayCurve,
    width: 30,
    skyColor: 0x0b1024,
    fogColor: 0x0e152e,
    ambientLightColor: 0x2b3659,
    trackColor: 0x1e2534,
    kerbColor1: 0xec4899,
    kerbColor2: 0x22d3ee,
    buildingsCount: 66
  },
  {
    id: "harborline", name: "Harborline Sprint", tagline: "Coastal Port // Container District Sprint",
    theme: "city", totalDistanceMeters: 3900, curve: harborlineCurve, width: 24,
    skyColor: 0x071b28, fogColor: 0x0b2433, ambientLightColor: 0x164e63, trackColor: 0x202936,
    kerbColor1: 0x22d3ee, kerbColor2: 0xf8fafc, buildingsCount: 48
  },
  {
    id: "solstice", name: "Solstice Desert Circuit", tagline: "Solstice Basin // Red Dune High-Speed Loop",
    theme: "highway", totalDistanceMeters: 5200, curve: solsticeCurve, width: 30,
    skyColor: 0x2a160c, fogColor: 0x3b1d10, ambientLightColor: 0x92400e, trackColor: 0x29221d,
    kerbColor1: 0xf59e0b, kerbColor2: 0xfef3c7, buildingsCount: 22
  },
  {
    id: "borealis", name: "Borealis Ridge", tagline: "Northern Range // Alpine Pass Circuit",
    theme: "mountain", totalDistanceMeters: 4600, curve: borealisCurve, width: 20,
    skyColor: 0x07152c, fogColor: 0x10233e, ambientLightColor: 0x1d4ed8, trackColor: 0x202a39,
    kerbColor1: 0x60a5fa, kerbColor2: 0xe0f2fe, buildingsCount: 32
  },
  {
    id: "aetheris-gp", name: "Aetheris Grand Prix", tagline: "Aetheris // Financial District Grand Prix",
    theme: "city", totalDistanceMeters: 4850, curve: aetherisGPCurve, width: 32,
    skyColor: 0x170d2b, fogColor: 0x21143b, ambientLightColor: 0x6d28d9, trackColor: 0x252136,
    kerbColor1: 0xa78bfa, kerbColor2: 0x22d3ee, buildingsCount: 84
  },
  {
    id: "foundry-night", name: "Foundry Night Run", tagline: "Old Foundry // Industrial Legacy Loop",
    theme: "drag", totalDistanceMeters: 3700, curve: foundryCurve, width: 26,
    skyColor: 0x190d20, fogColor: 0x24112b, ambientLightColor: 0x9d174d, trackColor: 0x27202c,
    kerbColor1: 0xec4899, kerbColor2: 0xfacc15, buildingsCount: 56
  }
];

function getFlatTangentAndBinormal(
  curve: THREE.CatmullRomCurve3,
  t: number
): { pt: THREE.Vector3; tan: THREE.Vector3; binorm: THREE.Vector3 } {
  const pt = curve.getPointAt(t);
  pt.y = 0;
  const tan = curve.getTangentAt(t);
  tan.y = 0;
  if (tan.lengthSq() < 1e-6) {
    tan.set(0, 0, 1);
  } else {
    tan.normalize();
  }
  const binorm = new THREE.Vector3(0, 1, 0).cross(tan).normalize();
  return { pt, tan, binorm };
}

function createRoadSurfaceTexture(
  baseHex: number,
  accentHex1: number,
  accentHex2: number
): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext("2d")!;

  const baseColor = new THREE.Color(baseHex);
  const c1 = new THREE.Color(accentHex1);
  const c2 = new THREE.Color(accentHex2);

  ctx.fillStyle = `#${baseColor.getHexString()}`;
  ctx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 6500; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const v = 28 + Math.floor(Math.random() * 26);
    ctx.fillStyle = `rgba(${v},${v + 4},${v + 12},0.35)`;
    ctx.fillRect(x, y, 2, 2);
  }

  const lanes = [0.16, 0.38, 0.62, 0.84];
  lanes.forEach((lx) => {
    const grad = ctx.createLinearGradient(lx * 512 - 22, 0, lx * 512 + 22, 0);
    grad.addColorStop(0, "rgba(8,10,16,0)");
    grad.addColorStop(0.5, "rgba(8,10,16,0.28)");
    grad.addColorStop(1, "rgba(8,10,16,0)");
    ctx.fillStyle = grad;
    ctx.fillRect(lx * 512 - 22, 0, 44, 512);
  });

  ctx.fillStyle = `#${c1.getHexString()}`;
  ctx.fillRect(14, 0, 8, 512);
  ctx.fillStyle = `#${c2.getHexString()}`;
  ctx.fillRect(490, 0, 8, 512);

  ctx.fillStyle = "rgba(241, 245, 249, 0.72)";
  ctx.fillRect(28, 0, 4, 512);
  ctx.fillRect(480, 0, 4, 512);

  [128, 256, 384].forEach((divX, idx) => {
    ctx.fillStyle = idx === 1 ? "rgba(250, 204, 21, 0.78)" : "rgba(226, 232, 240, 0.65)";
    for (let y = 16; y < 512; y += 64) {
      ctx.fillRect(divX - 3, y, 6, 34);
    }
  });

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createKerbTexture(color1Hex: number, color2Hex: number): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 64;
  canvas.height = 256;
  const ctx = canvas.getContext("2d")!;
  const c1 = new THREE.Color(color1Hex);
  const c2 = new THREE.Color(color2Hex);

  for (let y = 0; y < 256; y += 32) {
    ctx.fillStyle = (y / 32) % 2 === 0 ? `#${c1.getHexString()}` : `#${c2.getHexString()}`;
    ctx.fillRect(0, y, 64, 32);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createGuardrailTexture(accentHex: number): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext("2d")!;
  const accent = new THREE.Color(accentHex);

  // Lower concrete Jersey plinth
  ctx.fillStyle = "#334155";
  ctx.fillRect(0, 74, 256, 54);
  ctx.fillStyle = "#1e293b";
  ctx.fillRect(0, 118, 256, 10);

  // Dark gap between plinth & steel rail
  ctx.fillStyle = "#0f172a";
  ctx.fillRect(0, 64, 256, 10);

  // Brushed steel W-beam corrugated double rails
  ctx.fillStyle = "#94a3b8";
  ctx.fillRect(0, 10, 256, 22);
  ctx.fillStyle = "#cbd5e1";
  ctx.fillRect(0, 15, 256, 6);
  ctx.fillStyle = "#475569";
  ctx.fillRect(0, 26, 256, 6);

  ctx.fillStyle = "#94a3b8";
  ctx.fillRect(0, 38, 256, 22);
  ctx.fillStyle = "#cbd5e1";
  ctx.fillRect(0, 43, 256, 6);
  ctx.fillStyle = "#475569";
  ctx.fillRect(0, 54, 256, 6);

  // Reflective safety chevron strip
  ctx.fillStyle = `#${accent.getHexString()}`;
  ctx.fillRect(108, 30, 40, 8);

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createBuildingFacadeTexture(accentHex: number): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 512;
  const ctx = canvas.getContext("2d")!;
  const accent = new THREE.Color(accentHex);

  ctx.fillStyle = "#0c1324";
  ctx.fillRect(0, 0, 256, 512);

  // Vertical architectural mullions
  ctx.fillStyle = "#17233d";
  for (let x = 0; x < 256; x += 32) {
    ctx.fillRect(x, 0, 4, 512);
  }

  // Lit architectural window rows
  for (let y = 12; y < 500; y += 18) {
    const isAccentBand = y % 90 === 12;
    for (let x = 10; x < 246; x += 22) {
      const lit = Math.random() > 0.28;
      if (!lit) {
        ctx.fillStyle = "#162038";
      } else if (isAccentBand) {
        ctx.fillStyle = `#${accent.getHexString()}`;
      } else {
        ctx.fillStyle = Math.random() > 0.25 ? "#bae6fd" : "#fde68a";
      }
      ctx.fillRect(x, y, 14, 10);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createSkyboxTexture(
  theme: Track3DConfig["theme"],
  maxAnisotropy: number = 4
): THREE.CanvasTexture {
  const W = 4096;
  const H = 2048;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d")!;

  const grad = ctx.createLinearGradient(0, 0, 0, H);
  if (theme === "mountain") {
    grad.addColorStop(0, "#01040c");
    grad.addColorStop(0.42, "#07142b");
    grad.addColorStop(0.72, "#0f2744");
    grad.addColorStop(0.88, "#143045");
    grad.addColorStop(1, "#091511");
  } else if (theme === "speedway") {
    grad.addColorStop(0, "#03020a");
    grad.addColorStop(0.44, "#100826");
    grad.addColorStop(0.74, "#241136");
    grad.addColorStop(0.88, "#451e18");
    grad.addColorStop(1, "#0a1210");
  } else if (theme === "highway") {
    grad.addColorStop(0, "#01040c");
    grad.addColorStop(0.46, "#091124");
    grad.addColorStop(0.76, "#0e3147");
    grad.addColorStop(0.89, "#361233");
    grad.addColorStop(1, "#060c18");
  } else if (theme === "drag") {
    grad.addColorStop(0, "#020309");
    grad.addColorStop(0.46, "#0d0a1c");
    grad.addColorStop(0.78, "#1f1329");
    grad.addColorStop(0.9, "#331c14");
    grad.addColorStop(1, "#090b12");
  } else {
    grad.addColorStop(0, "#01030a");
    grad.addColorStop(0.46, "#070c18");
    grad.addColorStop(0.78, "#0d1629");
    grad.addColorStop(0.9, "#111c30");
    grad.addColorStop(1, "#0b0f18");
  }
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);

  // Subtle Horizontally-Seamless Milky-Way Nebula Glow (4096x2048 crisp bands)
  for (let m = 0; m < 32; m++) {
    const mx = (m / 32) * W;
    const my = 360 + Math.sin((m / 32) * Math.PI * 2) * 116 + (m % 2) * 36;
    const mGrad = ctx.createRadialGradient(mx, my, 12, mx, my, 240);
    mGrad.addColorStop(
      0,
      theme === "speedway" ? "rgba(192, 132, 252, 0.085)" : "rgba(125, 211, 252, 0.095)"
    );
    mGrad.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = mGrad;
    ctx.beginPath();
    ctx.arc(mx, my, 240, 0, Math.PI * 2);
    ctx.fill();
  }

  // High-Density 4K Background Star Layer (crisp pinpoint texels without seam clipping)
  const starPalette = ["248, 250, 252", "186, 230, 253", "253, 230, 138", "221, 214, 254"];
  for (let i = 0; i < 3600; i++) {
    const sx = 24 + ((i * 1093 + 181) % (W - 48));
    const sy = 28 + ((i * 449 + 73) % 1010);
    const radius = i % 41 === 0 ? 1.55 : i % 11 === 0 ? 1.05 : 0.65;
    const alpha = 0.42 + ((i * 19) % 58) / 100;
    const rgb = starPalette[i % starPalette.length];
    ctx.fillStyle = `rgba(${rgb}, ${alpha.toFixed(2)})`;
    ctx.beginPath();
    ctx.arc(sx, sy, radius, 0, Math.PI * 2);
    ctx.fill();

    if (i % 79 === 0) {
      ctx.strokeStyle = `rgba(${rgb}, 0.72)`;
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(sx - 5.2, sy);
      ctx.lineTo(sx + 5.2, sy);
      ctx.moveTo(sx, sy - 5.2);
      ctx.lineTo(sx, sy + 5.2);
      ctx.stroke();
    }
  }

  // Subtle Wispy Night Clouds (high-res 4K gradients)
  const skyCloudCount =
    theme === "mountain" ? 22 : theme === "speedway" ? 18 : theme === "highway" ? 16 : 10;
  for (let c = 0; c < skyCloudCount; c++) {
    const cx = 280 + ((c * 487) % (W - 560));
    const cy = 540 + ((c * 119) % 390);
    const rw = 230 + (c % 4) * 64;
    const cloudGrad = ctx.createRadialGradient(cx, cy, 16, cx, cy, rw);
    cloudGrad.addColorStop(
      0,
      theme === "speedway"
        ? "rgba(251, 146, 60, 0.16)"
        : theme === "mountain"
        ? "rgba(186, 230, 253, 0.15)"
        : theme === "highway"
        ? "rgba(192, 132, 252, 0.15)"
        : "rgba(148, 163, 184, 0.09)"
    );
    cloudGrad.addColorStop(0.55, "rgba(148, 163, 184, 0.05)");
    cloudGrad.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = cloudGrad;
    ctx.beginPath();
    ctx.ellipse(cx, cy, rw, rw * 0.28, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Periodic Seamless Horizon Silhouette (exact period over 4096px)
  ctx.fillStyle = theme === "mountain" ? "#091d14" : "#070b14";
  ctx.beginPath();
  ctx.moveTo(0, 1240);
  for (let x = 0; x <= W; x += 24) {
    const phase = (x / W) * Math.PI * 2;
    const ridge = Math.sin(phase * 3) * 32 + Math.cos(phase * 5) * 20 + Math.sin(phase * 9) * 10;
    ctx.lineTo(x, 1084 - Math.abs(ridge));
  }
  ctx.lineTo(W, H);
  ctx.lineTo(0, H);
  ctx.closePath();
  ctx.fill();

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.repeat.set(5, 1);
  tex.anisotropy = Math.min(16, maxAnisotropy);
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createStarSpriteTexture(): THREE.CanvasTexture {
  const size = 64;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  const half = size / 2;

  const glow = ctx.createRadialGradient(half, half, 0, half, half, half);
  glow.addColorStop(0, "rgba(255, 255, 255, 1)");
  glow.addColorStop(0.18, "rgba(248, 250, 252, 0.92)");
  glow.addColorStop(0.45, "rgba(186, 230, 253, 0.35)");
  glow.addColorStop(1, "rgba(0, 0, 0, 0)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createGroundTexture(theme: Track3DConfig["theme"]): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext("2d")!;

  if (theme === "mountain") {
    // Rich Alpine Grass Meadow Landscape
    ctx.fillStyle = "#174225";
    ctx.fillRect(0, 0, 512, 512);

    // Sweeping meadow grass contours
    for (let y = 0; y < 512; y += 36) {
      ctx.fillStyle = (y / 36) % 2 === 0 ? "rgba(34, 197, 94, 0.14)" : "rgba(21, 128, 61, 0.16)";
      ctx.fillRect(0, y, 512, 36);
    }

    // Lush blades, moss patches & alpine clover clusters
    for (let i = 0; i < 4200; i++) {
      const x = Math.random() * 512;
      const y = Math.random() * 512;
      ctx.fillStyle =
        i % 9 === 0
          ? "rgba(74, 222, 128, 0.28)"
          : i % 3 === 0
          ? "rgba(34, 197, 94, 0.22)"
          : i % 2 === 0
          ? "rgba(22, 101, 52, 0.35)"
          : "rgba(20, 83, 45, 0.32)";
      ctx.fillRect(x, y, 2, 4);
    }

    // Scattered wildflowers across the mountain grass
    for (let f = 0; f < 140; f++) {
      ctx.fillStyle = f % 3 === 0 ? "rgba(253, 224, 71, 0.45)" : f % 2 === 0 ? "rgba(248, 250, 252, 0.38)" : "rgba(167, 243, 208, 0.45)";
      ctx.fillRect(Math.random() * 512, Math.random() * 512, 2.5, 2.5);
    }
  } else if (theme === "speedway") {
    // Manicured Two-Tone Emerald Stadium Turf + Infield Apron Lines
    ctx.fillStyle = "#123822";
    ctx.fillRect(0, 0, 512, 512);
    for (let y = 0; y < 512; y += 32) {
      ctx.fillStyle = (y / 32) % 2 === 0 ? "rgba(34, 197, 94, 0.18)" : "rgba(6, 95, 70, 0.2)";
      ctx.fillRect(0, y, 512, 32);
    }
    ctx.strokeStyle = "rgba(248, 250, 252, 0.14)";
    ctx.lineWidth = 2;
    for (let x = 0; x <= 512; x += 128) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, 512);
      ctx.stroke();
    }
    for (let i = 0; i < 2400; i++) {
      ctx.fillStyle = "rgba(134, 239, 172, 0.08)";
      ctx.fillRect(Math.random() * 512, Math.random() * 512, 2, 2);
    }
  } else if (theme === "highway") {
    // Dark Basalt Coastline + Shimmering Azure Waves
    ctx.fillStyle = "#081c30";
    ctx.fillRect(0, 0, 512, 512);
    ctx.strokeStyle = "rgba(56, 189, 248, 0.16)";
    ctx.lineWidth = 2.5;
    for (let y = 0; y < 512; y += 38) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.bezierCurveTo(170, y + 14, 340, y - 14, 512, y);
      ctx.stroke();
    }
    for (let i = 0; i < 1800; i++) {
      ctx.fillStyle = "rgba(125, 211, 252, 0.06)";
      ctx.fillRect(Math.random() * 512, Math.random() * 512, 3, 1.5);
    }
  } else if (theme === "drag") {
    // Industrial Tarmac Staging Yard & Safety Grid Tiles
    ctx.fillStyle = "#181520";
    ctx.fillRect(0, 0, 512, 512);
    ctx.strokeStyle = "rgba(245, 158, 11, 0.14)";
    ctx.lineWidth = 2;
    for (let g = 0; g <= 512; g += 64) {
      ctx.strokeRect(g, 0, 64, 512);
    }
    ctx.fillStyle = "rgba(251, 191, 36, 0.08)";
    for (let x = 0; x < 512; x += 64) {
      ctx.fillRect(x + 28, 28, 8, 8);
    }
    for (let i = 0; i < 2600; i++) {
      ctx.fillStyle = i % 2 === 0 ? "rgba(245, 158, 11, 0.05)" : "rgba(255,255,255,0.03)";
      ctx.fillRect(Math.random() * 512, Math.random() * 512, 2, 2);
    }
  } else {
    // Clean Dark Grey Urban Tarmac / Concrete Surface
    ctx.fillStyle = "#1f242d";
    ctx.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 2400; i++) {
      ctx.fillStyle = i % 2 === 0 ? "rgba(255, 255, 255, 0.025)" : "rgba(0, 0, 0, 0.05)";
      ctx.fillRect((i * 197) % 512, (i * 313) % 512, 2, 2);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(16, 16);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createCheckerTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 64;
  const ctx = canvas.getContext("2d")!;
  const size = 16;
  for (let y = 0; y < 64; y += size) {
    for (let x = 0; x < 256; x += size) {
      ctx.fillStyle = (x / size + y / size) % 2 === 0 ? "#f8fafc" : "#090d16";
      ctx.fillRect(x, y, size, size);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function getTrackBarrierOffset(config: Track3DConfig): number {
  const halfW = config.width / 2;
  const kerbWidth = 1.4;
  return halfW + kerbWidth + 1.15;
}

function createSectorSignTexture(
  sectorLabel: string,
  progressLabel: string,
  accentHex: number
): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 192;
  const ctx = canvas.getContext("2d")!;
  const accent = `#${new THREE.Color(accentHex).getHexString()}`;

  ctx.fillStyle = "#060b16";
  ctx.fillRect(0, 0, 512, 192);

  ctx.strokeStyle = accent;
  ctx.lineWidth = 8;
  ctx.strokeRect(8, 8, 496, 176);

  ctx.fillStyle = accent;
  ctx.fillRect(16, 16, 18, 160);

  ctx.font = "bold 54px monospace";
  ctx.fillStyle = "#f8fafc";
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillText(sectorLabel, 56, 72);

  ctx.font = "bold 36px monospace";
  ctx.fillStyle = accent;
  ctx.fillText(progressLabel, 56, 134);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Builds the complete flat-ground wide 3D track, Armco guardrails, lighting arches,
 * street lamp fixtures, pit-lane paddock complex, sponsor bridges, grandstands, and city blocks.
 */
export type GantryLightPhase =
  | "off"
  | "ready"
  | "red_1"
  | "red_2"
  | "red_3"
  | "amber"
  | "go";

export function build3DTrackEnvironment(
  scene: THREE.Scene,
  config: Track3DConfig,
  maxAnisotropy = 4
): {
  trackMesh: THREE.Mesh;
  setGantryLights: (phase: GantryLightPhase) => void;
  updateEnvironment: (elapsedTime: number, cameraPos?: THREE.Vector3) => void;
  cleanup: () => void;
} {
  const disposables: (THREE.BufferGeometry | THREE.Material | THREE.Texture)[] = [];
  const trackGroup = new THREE.Group();

  const curve = config.curve;
  // Sample circuit footprint + curve clearance points so buildings & mountains never overlap the track
  const clearanceSamples = curve.getSpacedPoints(180);
  let minX = Infinity;
  let maxX = -Infinity;
  let minZ = Infinity;
  let maxZ = -Infinity;
  clearanceSamples.forEach((p) => {
    if (p.x < minX) minX = p.x;
    if (p.x > maxX) maxX = p.x;
    if (p.z < minZ) minZ = p.z;
    if (p.z > maxZ) maxZ = p.z;
  });
  const getMinDistToCurve = (wx: number, wz: number): number => {
    let minSq = Infinity;
    for (let s = 0; s < clearanceSamples.length; s++) {
      const dx = wx - clearanceSamples[s].x;
      const dz = wz - clearanceSamples[s].z;
      const dSq = dx * dx + dz * dz;
      if (dSq < minSq) minSq = dSq;
    }
    return Math.sqrt(minSq);
  };

  const centerX = (minX + maxX) * 0.5;
  const centerZ = (minZ + maxZ) * 0.5;
  const halfSpanX = Math.max(120, (maxX - minX) * 0.5);
  const halfSpanZ = Math.max(120, (maxZ - minZ) * 0.5);

  // 0. Large-Radius Star-Lit Skybox Dome (4K high-res backdrop + native-res GPU starfield)
  const skyRadius = Math.max(2600, Math.round(Math.max(halfSpanX, halfSpanZ) + 2100));
  const skyTex = createSkyboxTexture(config.theme, maxAnisotropy);
  const skyGeom = new THREE.SphereGeometry(skyRadius, 48, 32);
  const skyMat = new THREE.MeshBasicMaterial({
    map: skyTex,
    side: THREE.BackSide,
    fog: false,
    depthWrite: false
  });
  disposables.push(skyTex, skyGeom, skyMat);
  const skyDome = new THREE.Mesh(skyGeom, skyMat);
  skyDome.scale.set(1, 0.85, 1);
  skyDome.position.set(centerX, -120, centerZ);
  skyDome.frustumCulled = false;
  skyDome.renderOrder = -100;
  trackGroup.add(skyDome);

  // Crisp Native-Resolution Pinpoint Starfield Shell (never blurs under FOV zoom)
  const starCount = 4800;
  const starPositions = new Float32Array(starCount * 3);
  const starColors = new Float32Array(starCount * 3);
  const starShellRadius = skyRadius * 0.94;
  const paletteHex = [0xf8fafc, 0xbae6fd, 0xfde68a, 0xddd6fe];
  const scratchColor = new THREE.Color();
  for (let s = 0; s < starCount; s++) {
    // Deterministic Fibonacci-hashed upper dome coordinates
    const u = ((s * 0.61803398875) % 1);
    const v = 0.04 + (((s * 0.38196601125 + Math.sin(s * 12.9898) * 0.43) % 1 + 1) % 1) * 0.94;
    const theta = u * Math.PI * 2;
    const phi = Math.acos(1 - v * 0.92);
    const r = starShellRadius * (0.985 + (s % 7) * 0.002);

    starPositions[s * 3] = r * Math.sin(phi) * Math.cos(theta);
    starPositions[s * 3 + 1] = r * Math.cos(phi) * 0.85;
    starPositions[s * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);

    scratchColor.setHex(paletteHex[s % paletteHex.length]);
    const brightness = 0.55 + ((s * 29) % 45) / 100;
    starColors[s * 3] = scratchColor.r * brightness;
    starColors[s * 3 + 1] = scratchColor.g * brightness;
    starColors[s * 3 + 2] = scratchColor.b * brightness;
  }
  const starGeom = new THREE.BufferGeometry();
  starGeom.setAttribute("position", new THREE.BufferAttribute(starPositions, 3));
  starGeom.setAttribute("color", new THREE.BufferAttribute(starColors, 3));
  const starSprite = createStarSpriteTexture();
  const starMat = new THREE.PointsMaterial({
    size: 2.35,
    sizeAttenuation: false,
    map: starSprite,
    vertexColors: true,
    transparent: true,
    opacity: 0.92,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false
  });
  disposables.push(starGeom, starSprite, starMat);
  const starPoints = new THREE.Points(starGeom, starMat);
  starPoints.position.set(centerX, -120, centerZ);
  starPoints.frustumCulled = false;
  starPoints.renderOrder = -99;
  trackGroup.add(starPoints);

  const segments = 560;
  const trackWidth = config.width;
  const halfW = trackWidth / 2;
  const kerbWidth = 1.4;
  const barrierOffset = getTrackBarrierOffset(config);

  // 1. Flat Twist-Free Track Surface, Rumble Kerbs & Textured Double-Rail Guardrails
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  const leftKerbPos: number[] = [];
  const leftKerbUvs: number[] = [];
  const rightKerbPos: number[] = [];
  const rightKerbUvs: number[] = [];

  const leftWallPos: number[] = [];
  const rightWallPos: number[] = [];
  const wallUvs: number[] = [];
  const wallIndices: number[] = [];

  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    const { pt: point, binorm: binormal } = getFlatTangentAndBinormal(curve, t);

    const leftPt = point.clone().addScaledVector(binormal, -halfW);
    const rightPt = point.clone().addScaledVector(binormal, halfW);

    positions.push(leftPt.x, 0, leftPt.z);
    positions.push(rightPt.x, 0, rightPt.z);
    uvs.push(0, t * 95);
    uvs.push(1, t * 95);

    // Raised alternating-color rumble kerbs (0.02m -> 0.14m outer curb)
    const leftKerbOuter = point.clone().addScaledVector(binormal, -halfW - kerbWidth);
    leftKerbPos.push(leftPt.x, 0.02, leftPt.z);
    leftKerbPos.push(leftKerbOuter.x, 0.14, leftKerbOuter.z);
    leftKerbUvs.push(0, t * 115);
    leftKerbUvs.push(1, t * 115);

    const rightKerbOuter = point.clone().addScaledVector(binormal, halfW + kerbWidth);
    rightKerbPos.push(rightPt.x, 0.02, rightPt.z);
    rightKerbPos.push(rightKerbOuter.x, 0.14, rightKerbOuter.z);
    rightKerbUvs.push(0, t * 115);
    rightKerbUvs.push(1, t * 115);

    // Continuous 1.35m Concrete + Double W-Beam Armco Crash Barrier
    const lwBottom = point.clone().addScaledVector(binormal, -barrierOffset);
    leftWallPos.push(lwBottom.x, 0, lwBottom.z);
    leftWallPos.push(lwBottom.x, 1.35, lwBottom.z);

    const rwBottom = point.clone().addScaledVector(binormal, barrierOffset);
    rightWallPos.push(rwBottom.x, 0, rwBottom.z);
    rightWallPos.push(rwBottom.x, 1.35, rwBottom.z);

    wallUvs.push(t * 210, 0);
    wallUvs.push(t * 210, 1);

    if (i < segments) {
      const idx = i * 2;
      indices.push(idx, idx + 2, idx + 1);
      indices.push(idx + 1, idx + 2, idx + 3);
      wallIndices.push(idx, idx + 1, idx + 2);
      wallIndices.push(idx + 1, idx + 3, idx + 2);
    }
  }

  // Asphalt Track Mesh
  const roadTex = createRoadSurfaceTexture(config.trackColor, config.kerbColor1, config.kerbColor2);
  roadTex.anisotropy = maxAnisotropy;
  disposables.push(roadTex);

  const trackGeom = new THREE.BufferGeometry();
  trackGeom.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  trackGeom.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  trackGeom.setIndex(indices);
  trackGeom.computeVertexNormals();
  disposables.push(trackGeom);

  const trackMat = new THREE.MeshStandardMaterial({
    map: roadTex,
    roughness: 0.72,
    metalness: 0.14
  });
  disposables.push(trackMat);

  const trackMesh = new THREE.Mesh(trackGeom, trackMat);
  trackMesh.receiveShadow = true;
  trackGroup.add(trackMesh);

  // Rumble Kerbs
  const kerbTex = createKerbTexture(config.kerbColor1, 0xf8fafc);
  kerbTex.anisotropy = maxAnisotropy;
  disposables.push(kerbTex);

  const kerbIndices: number[] = [];
  for (let i = 0; i < segments; i++) {
    const idx = i * 2;
    kerbIndices.push(idx, idx + 2, idx + 1);
    kerbIndices.push(idx + 1, idx + 2, idx + 3);
  }

  const leftKerbGeom = new THREE.BufferGeometry();
  leftKerbGeom.setAttribute("position", new THREE.Float32BufferAttribute(leftKerbPos, 3));
  leftKerbGeom.setAttribute("uv", new THREE.Float32BufferAttribute(leftKerbUvs, 2));
  leftKerbGeom.setIndex(kerbIndices);
  leftKerbGeom.computeVertexNormals();

  const rightKerbGeom = new THREE.BufferGeometry();
  rightKerbGeom.setAttribute("position", new THREE.Float32BufferAttribute(rightKerbPos, 3));
  rightKerbGeom.setAttribute("uv", new THREE.Float32BufferAttribute(rightKerbUvs, 2));
  rightKerbGeom.setIndex(kerbIndices);
  rightKerbGeom.computeVertexNormals();

  const kerbMat = new THREE.MeshStandardMaterial({
    map: kerbTex,
    emissive: new THREE.Color(config.kerbColor1),
    emissiveIntensity: 0.2,
    roughness: 0.48,
    metalness: 0.18
  });
  disposables.push(leftKerbGeom, rightKerbGeom, kerbMat);

  trackGroup.add(new THREE.Mesh(leftKerbGeom, kerbMat));
  trackGroup.add(new THREE.Mesh(rightKerbGeom, kerbMat));

  // Textured Double-Beam Armco Crash Barriers + Concrete Plinths
  const wallTex = createGuardrailTexture(config.kerbColor1);
  wallTex.anisotropy = maxAnisotropy;
  const leftWallGeom = new THREE.BufferGeometry();
  leftWallGeom.setAttribute("position", new THREE.Float32BufferAttribute(leftWallPos, 3));
  leftWallGeom.setAttribute("uv", new THREE.Float32BufferAttribute(wallUvs, 2));
  leftWallGeom.setIndex(wallIndices);
  leftWallGeom.computeVertexNormals();

  const rightWallGeom = new THREE.BufferGeometry();
  rightWallGeom.setAttribute("position", new THREE.Float32BufferAttribute(rightWallPos, 3));
  rightWallGeom.setAttribute("uv", new THREE.Float32BufferAttribute(wallUvs, 2));
  rightWallGeom.setIndex(wallIndices);
  rightWallGeom.computeVertexNormals();

  const wallMat = new THREE.MeshStandardMaterial({
    map: wallTex,
    metalness: 0.65,
    roughness: 0.36,
    side: THREE.DoubleSide
  });
  disposables.push(wallTex, leftWallGeom, rightWallGeom, wallMat);
  trackGroup.add(new THREE.Mesh(leftWallGeom, wallMat));
  trackGroup.add(new THREE.Mesh(rightWallGeom, wallMat));

  // 1B. Instanced Steel I-Beam Guardrail Support Posts & Glowing Reflector Beacons
  const postPairs = 140;
  const postGeom = new THREE.BoxGeometry(0.24, 1.48, 0.28);
  const postCapGeom = new THREE.BoxGeometry(0.32, 0.12, 0.36);
  const reflectorGeom = new THREE.BoxGeometry(0.18, 0.18, 0.42);
  const postMat = new THREE.MeshLambertMaterial({ color: 0x475569 });
  const reflectorMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(config.kerbColor1)
  });
  disposables.push(postGeom, postCapGeom, reflectorGeom, postMat, reflectorMat);

  const guardrailPosts = new THREE.InstancedMesh(postGeom, postMat, postPairs * 2);
  const guardrailCaps = new THREE.InstancedMesh(postCapGeom, postMat, postPairs * 2);
  const guardrailReflectors = new THREE.InstancedMesh(reflectorGeom, reflectorMat, postPairs);

  const dummy = new THREE.Object3D();
  for (let i = 0; i < postPairs; i++) {
    const t = i / postPairs;
    const { pt, tan, binorm } = getFlatTangentAndBinormal(curve, t);
    const yaw = Math.atan2(tan.x, tan.z);

    [-1, 1].forEach((side, sideIdx) => {
      const idx = i * 2 + sideIdx;
      const px = pt.x + binorm.x * side * (barrierOffset + 0.18);
      const pz = pt.z + binorm.z * side * (barrierOffset + 0.18);

      dummy.position.set(px, 0.74, pz);
      dummy.rotation.set(0, yaw, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      guardrailPosts.setMatrixAt(idx, dummy.matrix);

      dummy.position.set(px, 1.44, pz);
      dummy.updateMatrix();
      guardrailCaps.setMatrixAt(idx, dummy.matrix);

      if (sideIdx === 0) {
        dummy.position.set(
          pt.x + binorm.x * (i % 2 === 0 ? -1 : 1) * (barrierOffset - 0.04),
          1.08,
          pt.z + binorm.z * (i % 2 === 0 ? -1 : 1) * (barrierOffset - 0.04)
        );
        dummy.updateMatrix();
        guardrailReflectors.setMatrixAt(i, dummy.matrix);
      }
    });
  }

  [guardrailPosts, guardrailCaps, guardrailReflectors].forEach((im) => {
    im.instanceMatrix.needsUpdate = true;
    im.computeBoundingSphere();
    trackGroup.add(im);
  });

  // 2. Checkered Start/Finish Strip + Architectural Start Gantry
  const { pt: startPt, tan: startTangent } = getFlatTangentAndBinormal(curve, 0);

  const checkerTex = createCheckerTexture();
  checkerTex.anisotropy = maxAnisotropy;
  const finishGeom = new THREE.PlaneGeometry(trackWidth, 4.4);
  const finishMat = new THREE.MeshStandardMaterial({
    map: checkerTex,
    roughness: 0.6,
    metalness: 0.1,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1
  });
  disposables.push(checkerTex, finishGeom, finishMat);

  const finishLineMesh = new THREE.Mesh(finishGeom, finishMat);
  finishLineMesh.rotation.x = -Math.PI / 2;
  finishLineMesh.position.y = 0.03;

  const gantryGroup = new THREE.Group();
  gantryGroup.add(finishLineMesh);

  const trussMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.85, roughness: 0.28 });
  const neonBoardMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    emissive: new THREE.Color(config.kerbColor1),
    emissiveIntensity: 1.1,
    roughness: 0.3
  });
  const neonAccentMat2 = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    emissive: new THREE.Color(config.kerbColor2),
    emissiveIntensity: 1.1,
    roughness: 0.3
  });
  const pillarBaseMat = new THREE.MeshLambertMaterial({ color: 0x1e293b });
  const pillarGeom = new THREE.CylinderGeometry(0.45, 0.56, 10, 12);
  const plinthGeom = new THREE.BoxGeometry(2.0, 1.5, 2.4);
  const crossBeamGeom = new THREE.BoxGeometry(trackWidth + 8, 1.5, 1.4);
  const signBoardGeom = new THREE.BoxGeometry(trackWidth * 0.62, 2.1, 0.55);
  const lightPodGeom = new THREE.CylinderGeometry(0.32, 0.32, 0.5, 12);
  const greenLampMat = new THREE.MeshStandardMaterial({
    color: 0x22c55e,
    emissive: 0x22c55e,
    emissiveIntensity: 2.0
  });
  disposables.push(
    trussMat, neonBoardMat, neonAccentMat2, pillarBaseMat, pillarGeom, plinthGeom,
    crossBeamGeom, signBoardGeom, lightPodGeom, greenLampMat
  );

  [-halfW - 2.8, halfW + 2.8].forEach((px) => {
    const plinth = new THREE.Mesh(plinthGeom, pillarBaseMat);
    plinth.position.set(px, 0.75, 0);
    gantryGroup.add(plinth);

    const post = new THREE.Mesh(pillarGeom, trussMat);
    post.position.set(px, 5, 0);
    post.castShadow = true;
    gantryGroup.add(post);
  });

  const beam = new THREE.Mesh(crossBeamGeom, trussMat);
  beam.position.set(0, 9.6, 0);
  gantryGroup.add(beam);

  const signBoard = new THREE.Mesh(signBoardGeom, neonBoardMat);
  signBoard.position.set(0, 9.6, 0.6);
  gantryGroup.add(signBoard);

  const redPodMats: THREE.MeshStandardMaterial[] = [];
  const greenPodMats: THREE.MeshStandardMaterial[] = [];

  [-5.2, -2.6, 0, 2.6, 5.2].forEach((lx) => {
    const rMat = new THREE.MeshStandardMaterial({
      color: 0x3f0a0a,
      emissive: 0xef4444,
      emissiveIntensity: 0.15,
      roughness: 0.25
    });
    const gMat = new THREE.MeshStandardMaterial({
      color: 0x052e16,
      emissive: 0x22c55e,
      emissiveIntensity: 2.2,
      roughness: 0.25
    });
    redPodMats.push(rMat);
    greenPodMats.push(gMat);
    disposables.push(rMat, gMat);

    // Front & rear facing countdown pods (cars sit behind gantry at -Z facing +Z!)
    [-0.72, 0.72].forEach((lz) => {
      const housing = new THREE.Mesh(
        new THREE.BoxGeometry(1.1, 2.1, 0.3),
        pillarBaseMat
      );
      housing.position.set(lx, 7.8, lz * 0.85);
      gantryGroup.add(housing);
      disposables.push(housing.geometry);

      const redPod = new THREE.Mesh(lightPodGeom, rMat);
      redPod.rotation.x = Math.PI / 2;
      redPod.position.set(lx, 8.35, lz);
      gantryGroup.add(redPod);

      const greenPod = new THREE.Mesh(lightPodGeom, gMat);
      greenPod.rotation.x = Math.PI / 2;
      greenPod.position.set(lx, 7.35, lz);
      gantryGroup.add(greenPod);
    });
  });

  const gantrySpot = new THREE.PointLight(0xffffff, 65, 95, 1.45);
  gantrySpot.position.set(0, 8.8, -6);
  gantryGroup.add(gantrySpot);

  const setGantryLights = (phase: GantryLightPhase) => {
    const redCount =
      phase === "red_1"
        ? 1
        : phase === "red_2"
        ? 2
        : phase === "red_3"
        ? 3
        : phase === "amber"
        ? 5
        : 0;
    const isGo = phase === "go";
    const isReady = phase === "ready";

    redPodMats.forEach((mat, i) => {
      if (phase === "amber") {
        mat.color.setHex(0xf59e0b);
        mat.emissive.setHex(0xf59e0b);
        mat.emissiveIntensity = 3.2;
      } else if (i < redCount) {
        mat.color.setHex(0xef4444);
        mat.emissive.setHex(0xef4444);
        mat.emissiveIntensity = 3.4;
      } else if (isReady) {
        mat.color.setHex(0x7f1d1d);
        mat.emissive.setHex(0xef4444);
        mat.emissiveIntensity = 0.65;
      } else {
        mat.color.setHex(0x270909);
        mat.emissive.setHex(0xef4444);
        mat.emissiveIntensity = 0.08;
      }
    });

    greenPodMats.forEach((mat) => {
      if (isGo) {
        mat.color.setHex(0x4ade80);
        mat.emissive.setHex(0x22c55e);
        mat.emissiveIntensity = 4.2;
      } else {
        mat.color.setHex(0x052e16);
        mat.emissive.setHex(0x22c55e);
        mat.emissiveIntensity = 0.08;
      }
    });

    if (isGo) {
      gantrySpot.color.setHex(0x4ade80);
      gantrySpot.intensity = 110;
    } else if (phase === "amber") {
      gantrySpot.color.setHex(0xf59e0b);
      gantrySpot.intensity = 85;
    } else if (redCount > 0) {
      gantrySpot.color.setHex(0xef4444);
      gantrySpot.intensity = 75 + redCount * 8;
    } else {
      gantrySpot.color.setHex(0xffffff);
      gantrySpot.intensity = 65;
    }
  };

  gantryGroup.position.copy(startPt);
  gantryGroup.rotation.set(0, Math.atan2(startTangent.x, startTangent.z), 0);
  trackGroup.add(gantryGroup);

  // 3. Textured Flat Ground Terrain Plane expanded cleanly beneath track & perimeter
  const groundW = Math.round(halfSpanX * 2 + 1600);
  const groundH = Math.round(halfSpanZ * 2 + 1600);
  const groundTex = createGroundTexture(config.theme);
  groundTex.anisotropy = maxAnisotropy;
  groundTex.repeat.set(
    Math.max(8, Math.round(groundW / 86)),
    Math.max(8, Math.round(groundH / 86))
  );
  const groundGeom = new THREE.PlaneGeometry(groundW, groundH, 24, 24);
  const groundMat = new THREE.MeshStandardMaterial({
    map: groundTex,
    color: config.theme === "city" ? 0xffffff : 0xffffff,
    roughness: config.theme === "city" ? 0.94 : 0.88,
    metalness: 0.06,
    emissive: new THREE.Color(config.theme === "city" ? 0x1e232d : 0x334155),
    emissiveMap: groundTex,
    emissiveIntensity:
      config.theme === "city"
        ? 0.08
        : config.theme === "drag" || config.theme === "highway"
        ? 0.34
        : 0.16
  });
  disposables.push(groundTex, groundGeom, groundMat);

  const groundMesh = new THREE.Mesh(groundGeom, groundMat);
  groundMesh.rotation.x = -Math.PI / 2;
  groundMesh.position.set(centerX, -0.05, centerZ);
  trackGroup.add(groundMesh);

  // 4. Sculpted Trackside Street Lamp Fixtures + Exact-Aligned Light Cones & Ground Pools
  const poleCount = 40;
  const poleBaseGeom = new THREE.CylinderGeometry(0.42, 0.52, 0.9, 8);
  const poleMastGeom = new THREE.CylinderGeometry(0.16, 0.28, 9.6, 8);
  const poleArmGeom = new THREE.BoxGeometry(3.8, 0.22, 0.28);
  const fixtureHousingGeom = new THREE.BoxGeometry(1.75, 0.36, 0.95);
  const fixtureLensGeom = new THREE.PlaneGeometry(1.5, 0.78);
  const poleMat = new THREE.MeshLambertMaterial({ color: 0x334155 });
  const lensMat = new THREE.MeshBasicMaterial({
    color: config.theme === "mountain" ? 0xfef3c7 : 0xe0f2fe,
    side: THREE.DoubleSide
  });
  disposables.push(poleBaseGeom, poleMastGeom, poleArmGeom, fixtureHousingGeom, fixtureLensGeom, poleMat, lensMat);

  const instancedPoleBases = new THREE.InstancedMesh(poleBaseGeom, pillarBaseMat, poleCount);
  const instancedPoles = new THREE.InstancedMesh(poleMastGeom, poleMat, poleCount);
  const instancedArms = new THREE.InstancedMesh(poleArmGeom, poleMat, poleCount);
  const instancedHeads = new THREE.InstancedMesh(fixtureHousingGeom, poleMat, poleCount);
  const instancedLenses = new THREE.InstancedMesh(fixtureLensGeom, lensMat, poleCount);

  const litPoleHeads: Array<{ x: number; z: number }> = [];

  for (let i = 0; i < poleCount; i++) {
    const t = i / poleCount;
    const { pt, tan, binorm } = getFlatTangentAndBinormal(curve, t);
    const side = i % 2 === 0 ? 1 : -1;
    const basePos = pt.clone().addScaledVector(binorm, side * (barrierOffset + 1.55));
    const armYaw = Math.atan2(binorm.x * -side, binorm.z * -side);
    const trackYaw = Math.atan2(tan.x, tan.z);

    dummy.position.set(basePos.x, 0.45, basePos.z);
    dummy.rotation.set(0, armYaw, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    instancedPoleBases.setMatrixAt(i, dummy.matrix);

    dummy.position.set(basePos.x, 5.2, basePos.z);
    dummy.updateMatrix();
    instancedPoles.setMatrixAt(i, dummy.matrix);

    const armPos = basePos.clone().addScaledVector(binorm, -side * 1.7);
    dummy.position.set(armPos.x, 9.8, armPos.z);
    dummy.rotation.set(0, Math.atan2(-(binorm.z * -side), binorm.x * -side), 0);
    dummy.updateMatrix();
    instancedArms.setMatrixAt(i, dummy.matrix);

    const headPos = basePos.clone().addScaledVector(binorm, -side * 3.1);
    dummy.position.set(headPos.x, 9.65, headPos.z);
    dummy.rotation.set(0, trackYaw, 0);
    dummy.updateMatrix();
    instancedHeads.setMatrixAt(i, dummy.matrix);

    dummy.position.set(headPos.x, 9.45, headPos.z);
    dummy.rotation.set(Math.PI / 2, 0, trackYaw);
    dummy.updateMatrix();
    instancedLenses.setMatrixAt(i, dummy.matrix);

    // Collect every 3rd pole (odd stride => alternates sides cleanly and matches exact lamp head coords)
    if (i % 3 === 0) {
      litPoleHeads.push({ x: headPos.x, z: headPos.z });
    }
  }

  [instancedPoleBases, instancedPoles, instancedArms, instancedHeads, instancedLenses].forEach((im) => {
    im.instanceMatrix.needsUpdate = true;
    im.computeBoundingSphere();
    trackGroup.add(im);
  });

  // 4A. Translucent Light Cones & Ground Light Pools Anchored Directly Under Lamp Lenses (y=9.45m -> y=0m)
  const coneHeight = 9.45;
  const coneGeom = new THREE.ConeGeometry(6.4, coneHeight, 10, 1, true);
  const coneMat = new THREE.MeshBasicMaterial({
    color: config.theme === "mountain" ? 0xfef3c7 : config.kerbColor1,
    transparent: true,
    opacity: 0.085,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending
  });

  // Soft radial light pool texture on road shoulder under each lit pole (replaces expensive real-time PointLights)
  const poolCanvas = document.createElement("canvas");
  poolCanvas.width = 128;
  poolCanvas.height = 128;
  const pCtx = poolCanvas.getContext("2d")!;
  const pGrad = pCtx.createRadialGradient(64, 64, 4, 64, 64, 62);
  pGrad.addColorStop(0, "rgba(255, 255, 255, 0.52)");
  pGrad.addColorStop(0.45, "rgba(255, 255, 255, 0.18)");
  pGrad.addColorStop(1, "rgba(255, 255, 255, 0)");
  pCtx.fillStyle = pGrad;
  pCtx.fillRect(0, 0, 128, 128);
  const poolTex = new THREE.CanvasTexture(poolCanvas);
  poolTex.colorSpace = THREE.SRGBColorSpace;
  const poolGeom = new THREE.PlaneGeometry(13.5, 13.5);
  const poolMat = new THREE.MeshBasicMaterial({
    color: config.theme === "mountain" ? 0xfef3c7 : config.kerbColor1,
    map: poolTex,
    transparent: true,
    opacity: 0.36,
    depthWrite: false,
    blending: THREE.AdditiveBlending
  });
  disposables.push(coneGeom, coneMat, poolTex, poolGeom, poolMat);

  const instancedCones = new THREE.InstancedMesh(coneGeom, coneMat, litPoleHeads.length);
  const instancedLightPools = new THREE.InstancedMesh(poolGeom, poolMat, litPoleHeads.length);
  for (let i = 0; i < litPoleHeads.length; i++) {
    const hp = litPoleHeads[i];
    dummy.position.set(hp.x, coneHeight * 0.5, hp.z);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    instancedCones.setMatrixAt(i, dummy.matrix);

    dummy.position.set(hp.x, 0.032, hp.z);
    dummy.rotation.set(-Math.PI / 2, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    instancedLightPools.setMatrixAt(i, dummy.matrix);
  }
  instancedCones.instanceMatrix.needsUpdate = true;
  instancedCones.computeBoundingSphere();
  instancedLightPools.instanceMatrix.needsUpdate = true;
  instancedLightPools.computeBoundingSphere();
  trackGroup.add(instancedCones);
  trackGroup.add(instancedLightPools);

  // Overhead Volumetric Multi-Puff 3D Cloud Clusters on Scenic Maps (Mountain, Highway, Speedway)
  interface CloudClusterAgent {
    baseX: number;
    y: number;
    baseZ: number;
    scale: number;
    speedX: number;
    phase: number;
  }
  const cloudClusterCount =
    config.theme === "mountain"
      ? 26
      : config.theme === "speedway"
      ? 22
      : config.theme === "highway"
      ? 20
      : config.theme === "city"
      ? 5
      : 0;
  const PUFFS_PER_CLOUD = 4;
  const PUFF_OFFSETS: ReadonlyArray<[number, number, number, number, number, number]> = [
    [0, 0.8, 0, 1.35, 0.72, 1.1],
    [-11.5, -1.2, 2.2, 1.05, 0.62, 0.92],
    [12.0, -0.8, -1.8, 1.1, 0.64, 0.95],
    [2.5, 4.2, 1.2, 0.88, 0.58, 0.82]
  ];
  const clouds: CloudClusterAgent[] = [];
  let instancedClouds: THREE.InstancedMesh | null = null;

  if (cloudClusterCount > 0) {
    const cloudGeom = new THREE.IcosahedronGeometry(8.5, 1);
    const cloudMat = new THREE.MeshLambertMaterial({
      color:
        config.theme === "speedway"
          ? 0xfed7aa
          : config.theme === "highway"
          ? 0xe9d5ff
          : config.theme === "mountain"
          ? 0xe0f2fe
          : 0x94a3b8,
      emissive:
        config.theme === "speedway"
          ? 0x7c2d12
          : config.theme === "highway"
          ? 0x3b0764
          : 0x0f172a,
      emissiveIntensity: 0.45,
      transparent: true,
      opacity:
        config.theme === "mountain"
          ? 0.52
          : config.theme === "speedway"
          ? 0.44
          : config.theme === "highway"
          ? 0.42
          : 0.24,
      depthWrite: false
    });
    disposables.push(cloudGeom, cloudMat);
    instancedClouds = new THREE.InstancedMesh(
      cloudGeom,
      cloudMat,
      cloudClusterCount * PUFFS_PER_CLOUD
    );
    instancedClouds.frustumCulled = false;

    for (let c = 0; c < cloudClusterCount; c++) {
      const ang = (c / cloudClusterCount) * Math.PI * 2 + (c % 3) * 0.19;
      const isLowMist = config.theme === "mountain" && c % 3 === 0;
      const radFrac = 0.28 + ((c * 37) % 68) / 100;
      clouds.push({
        baseX: centerX + Math.cos(ang) * halfSpanX * radFrac,
        y: isLowMist
          ? 24 + (c % 4) * 5.0
          : (config.theme === "city" ? 74 : 44) + (c % 5) * 8.5,
        baseZ: centerZ + Math.sin(ang) * halfSpanZ * radFrac,
        scale: isLowMist ? 0.85 + (c % 3) * 0.25 : 0.95 + (c % 4) * 0.3,
        speedX: 2.6 + (c % 5) * 0.95,
        phase: c * 1.15
      });
    }
    trackGroup.add(instancedClouds);
  }

  // 4B. Overhead Highway Light Arches & Track Sector Bridges
  const archSpan = trackWidth + 7.2;
  const archCrossGeom = new THREE.BoxGeometry(archSpan, 0.9, 1.1);
  const archPillarGeom = new THREE.BoxGeometry(0.95, 9.4, 1.1);
  const archLampGeom = new THREE.BoxGeometry(trackWidth * 0.72, 0.35, 0.8);
  const bridgeDeckGeom = new THREE.BoxGeometry(archSpan + 2, 2.2, 4.4);
  const bridgeBannerGeom = new THREE.BoxGeometry(trackWidth * 0.78, 1.35, 4.7);
  disposables.push(archCrossGeom, archPillarGeom, archLampGeom, bridgeDeckGeom, bridgeBannerGeom);

  const lightArchFractions = [0.16, 0.50, 0.84];
  lightArchFractions.forEach((tFrac, idx) => {
    const { pt, tan } = getFlatTangentAndBinormal(curve, tFrac);
    const archGroup = new THREE.Group();

    [-halfW - 3.0, halfW + 3.0].forEach((px) => {
      const col = new THREE.Mesh(archPillarGeom, trussMat);
      col.position.set(px, 4.7, 0);
      archGroup.add(col);
    });

    const topTruss = new THREE.Mesh(archCrossGeom, trussMat);
    topTruss.position.set(0, 9.2, 0);
    archGroup.add(topTruss);

    const lampBar = new THREE.Mesh(archLampGeom, idx % 2 === 0 ? neonBoardMat : neonAccentMat2);
    lampBar.position.set(0, 8.65, 0);
    archGroup.add(lampBar);

    archGroup.position.copy(pt);
    archGroup.rotation.set(0, Math.atan2(tan.x, tan.z), 0);
    trackGroup.add(archGroup);
  });

  // 2 Architectural Sponsor / Sector Overpass Bridges
  [0.36, 0.68].forEach((tFrac, idx) => {
    const { pt, tan } = getFlatTangentAndBinormal(curve, tFrac);
    const bridge = new THREE.Group();

    [-halfW - 3.6, halfW + 3.6].forEach((px) => {
      const pier = new THREE.Mesh(plinthGeom, pillarBaseMat);
      pier.scale.set(1.2, 6.2, 1.9);
      pier.position.set(px, 4.5, 0);
      bridge.add(pier);
    });

    const span = new THREE.Mesh(bridgeDeckGeom, pillarBaseMat);
    span.position.set(0, 9.6, 0);
    bridge.add(span);

    const fascia = new THREE.Mesh(bridgeBannerGeom, idx === 0 ? neonBoardMat : neonAccentMat2);
    fascia.position.set(0, 9.75, 0);
    bridge.add(fascia);

    bridge.position.copy(pt);
    bridge.rotation.set(0, Math.atan2(tan.x, tan.z), 0);
    trackGroup.add(bridge);
  });

  // 4C. Trackside 3D Sector & Distance Place Markers (25% / 50% / 75% Checkpoints)
  const sectorSignGeom = new THREE.BoxGeometry(6.8, 2.55, 0.42);
  const sectorPostGeom = new THREE.CylinderGeometry(0.16, 0.2, 4.4, 8);
  const sectorStripGeom = new THREE.PlaneGeometry(trackWidth, 0.75);
  const sectorStripMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(config.kerbColor1),
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1
  });
  disposables.push(sectorSignGeom, sectorPostGeom, sectorStripGeom, sectorStripMat);

  const sectorDefs = [
    { norm: 0.25, label: "SECTOR 1", sub: "25% LAP MARKER", accent: config.kerbColor1 },
    { norm: 0.5, label: "SECTOR 2", sub: "50% MIDPOINT", accent: config.kerbColor2 },
    { norm: 0.75, label: "SECTOR 3", sub: "75% FINAL PUSH", accent: config.kerbColor1 }
  ];

  sectorDefs.forEach((sec) => {
    const { pt, tan, binorm } = getFlatTangentAndBinormal(curve, sec.norm);
    const trackYaw = Math.atan2(tan.x, tan.z);

    // Glowing sector checkpoint line across asphalt
    const strip = new THREE.Mesh(sectorStripGeom, sectorStripMat);
    strip.rotation.order = "YXZ";
    strip.rotation.set(-Math.PI / 2, trackYaw, 0);
    strip.position.set(pt.x, 0.025, pt.z);
    trackGroup.add(strip);

    // Trackside elevated place-marker signboard outside right guardrail
    const signTex = createSectorSignTexture(sec.label, sec.sub, sec.accent);
    signTex.anisotropy = maxAnisotropy;
    const signMat = new THREE.MeshStandardMaterial({
      map: signTex,
      emissive: new THREE.Color(0xffffff),
      emissiveMap: signTex,
      emissiveIntensity: 0.9,
      roughness: 0.35
    });
    disposables.push(signTex, signMat);

    const markerGroup = new THREE.Group();
    [-2.4, 2.4].forEach((px) => {
      const pMesh = new THREE.Mesh(sectorPostGeom, trussMat);
      pMesh.position.set(px, 2.2, 0);
      markerGroup.add(pMesh);
    });

    const board = new THREE.Mesh(sectorSignGeom, signMat);
    board.position.set(0, 4.3, 0);
    markerGroup.add(board);

    const markerPos = pt.clone().addScaledVector(binorm, barrierOffset + 2.6);
    markerGroup.position.set(markerPos.x, 0, markerPos.z);
    markerGroup.rotation.set(0, trackYaw + Math.PI, 0);
    trackGroup.add(markerGroup);
  });

  // 5. Pit Lane & Paddock Garage Complex near the Start Straight
  {
    const { pt: pitPt, tan: pitTan, binorm: pitBinorm } = getFlatTangentAndBinormal(curve, 0.94);
    const pitGroup = new THREE.Group();

    const pitBuildingGeom = new THREE.BoxGeometry(58, 7.2, 14);
    const pitBayGeom = new THREE.BoxGeometry(8.5, 3.8, 1.2);
    const pitAwningGeom = new THREE.BoxGeometry(60, 0.65, 5.5);
    const pitRoofRailGeom = new THREE.BoxGeometry(58, 0.9, 0.35);
    const pitBayMat = new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      emissive: 0x38bdf8,
      emissiveIntensity: 0.75,
      roughness: 0.3
    });
    disposables.push(pitBuildingGeom, pitBayGeom, pitAwningGeom, pitRoofRailGeom, pitBayMat);

    const paddockBody = new THREE.Mesh(pitBuildingGeom, pillarBaseMat);
    paddockBody.position.set(0, 3.6, -4);
    pitGroup.add(paddockBody);

    const awning = new THREE.Mesh(pitAwningGeom, trussMat);
    awning.position.set(0, 4.4, 3.2);
    pitGroup.add(awning);

    const roofNeon = new THREE.Mesh(pitRoofRailGeom, neonBoardMat);
    roofNeon.position.set(0, 7.65, 2.8);
    pitGroup.add(roofNeon);

    // 5 Illuminated Team Garage Bays
    for (let b = -2; b <= 2; b++) {
      const bay = new THREE.Mesh(pitBayGeom, pitBayMat);
      bay.position.set(b * 11, 1.9, 3.05);
      pitGroup.add(bay);
    }

    const pitPos = pitPt.clone().addScaledVector(pitBinorm, -(barrierOffset + 12));
    pitGroup.position.copy(pitPos);
    pitGroup.lookAt(pitPt.x, 0, pitPt.z);
    trackGroup.add(pitGroup);
  }

  // 6. Designed Composite Grandstands along Main Straight & Feature Corners
  const standPositions = [0.05, 0.26, 0.56, 0.80];
  const standDeckGeom = new THREE.BoxGeometry(30, 1.2, 11);
  const standRoofGeom = new THREE.BoxGeometry(31, 0.42, 13);
  const standPostGeom = new THREE.CylinderGeometry(0.25, 0.25, 8.8, 8);
  const standRailGeom = new THREE.BoxGeometry(30, 0.25, 0.45);
  const standMat = new THREE.MeshLambertMaterial({ color: 0x1e293b });
  const roofMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    emissive: new THREE.Color(config.kerbColor2),
    emissiveIntensity: 0.38,
    metalness: 0.6,
    roughness: 0.35
  });
  disposables.push(standDeckGeom, standRoofGeom, standPostGeom, standRailGeom, standMat, roofMat);

  const standQuats: THREE.Quaternion[] = [];
  standPositions.forEach((tPos, idx) => {
    const { pt, binorm } = getFlatTangentAndBinormal(curve, tPos);
    const side = idx % 2 === 0 ? -1 : 1;

    const stand = new THREE.Group();
    for (let tier = 0; tier < 4; tier++) {
      const row = new THREE.Mesh(standDeckGeom, standMat);
      row.position.set(0, 0.8 + tier * 1.35, tier * -2.1);
      row.scale.set(1, 1, 0.28);
      stand.add(row);
    }
    const roof = new THREE.Mesh(standRoofGeom, roofMat);
    roof.position.set(0, 8.6, -2.5);
    roof.rotation.x = 0.14;
    stand.add(roof);

    [-12, 0, 12].forEach((sx) => {
      const post = new THREE.Mesh(standPostGeom, trussMat);
      post.position.set(sx, 4.4, -7.2);
      stand.add(post);
    });

    const neonTrim = new THREE.Mesh(standRailGeom, neonBoardMat);
    neonTrim.position.set(0, 8.35, 3.6);
    stand.add(neonTrim);

    const pos = pt.clone().addScaledVector(binorm, side * (barrierOffset + 11.5));
    stand.position.copy(pos);
    stand.lookAt(pt.x, pos.y, pt.z);
    standQuats.push(stand.quaternion.clone());
    trackGroup.add(stand);
  });

  // 7. Track-Themed Architectural Scenery & Mountain Grass Landscapes
  if (config.theme === "mountain") {
    // Lush Alpine Pine Tree Groves + Grassy Wildflower Tufts + Reflective Hairpin Chevron Signs
    const pineCount = 128;
    const trunkGeom = new THREE.CylinderGeometry(0.45, 0.65, 6, 7);
    const crownGeom = new THREE.ConeGeometry(3.4, 11, 8);
    const grassTuftGeom = new THREE.ConeGeometry(0.65, 1.45, 5);
    const flowerHeadGeom = new THREE.SphereGeometry(0.28, 6, 5);
    const trunkMat = new THREE.MeshLambertMaterial({ color: 0x4a3525 });
    const crownMat = new THREE.MeshLambertMaterial({ color: 0x155d38 });
    const grassTuftMat = new THREE.MeshLambertMaterial({ color: 0x22c55e });
    const flowerMat = new THREE.MeshLambertMaterial({
      color: 0xfde047,
      emissive: 0xfacc15,
      emissiveIntensity: 0.35
    });
    disposables.push(trunkGeom, crownGeom, grassTuftGeom, flowerHeadGeom, trunkMat, crownMat, grassTuftMat, flowerMat);

    const trunks = new THREE.InstancedMesh(trunkGeom, trunkMat, pineCount);
    const crowns = new THREE.InstancedMesh(crownGeom, crownMat, pineCount);
    const grassTuftCount = 260;
    const grassTufts = new THREE.InstancedMesh(grassTuftGeom, grassTuftMat, grassTuftCount);
    const wildFlowers = new THREE.InstancedMesh(flowerHeadGeom, flowerMat, 90);

    for (let i = 0; i < pineCount; i++) {
      const t = (i / pineCount + 0.013) % 1;
      const { pt, binorm } = getFlatTangentAndBinormal(curve, t);
      const side = i % 2 === 0 ? 1 : -1;
      const dist = barrierOffset + 12 + (i % 6) * 10;
      const tx = pt.x + binorm.x * side * dist;
      const tz = pt.z + binorm.z * side * dist;
      const s = 0.85 + ((i * 7) % 10) * 0.06;

      dummy.position.set(tx, 3 * s, tz);
      dummy.rotation.set(0, i * 0.7, 0);
      dummy.scale.set(s, s, s);
      dummy.updateMatrix();
      trunks.setMatrixAt(i, dummy.matrix);

      dummy.position.set(tx, 9.2 * s, tz);
      dummy.updateMatrix();
      crowns.setMatrixAt(i, dummy.matrix);
    }

    for (let g = 0; g < grassTuftCount; g++) {
      const t = (g / grassTuftCount + 0.004) % 1;
      const { pt, binorm } = getFlatTangentAndBinormal(curve, t);
      const side = g % 2 === 0 ? 1 : -1;
      const dist = barrierOffset + 3.2 + (g % 9) * 3.8;
      const gx = pt.x + binorm.x * side * dist;
      const gz = pt.z + binorm.z * side * dist;
      const gs = 0.85 + (g % 4) * 0.25;
      dummy.position.set(gx, 0.65 * gs, gz);
      dummy.rotation.set(0, g * 0.9, 0);
      dummy.scale.set(gs, gs, gs);
      dummy.updateMatrix();
      grassTufts.setMatrixAt(g, dummy.matrix);

      if (g < 90) {
        dummy.position.set(gx + 0.3, 1.15 * gs, gz - 0.2);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        wildFlowers.setMatrixAt(g, dummy.matrix);
      }
    }

    // Illuminated Corner Chevron Warning Boards along Mountain Hairpins
    const chevronCount = 24;
    const chevronGeom = new THREE.BoxGeometry(2.6, 1.6, 0.25);
    const chevronMat = new THREE.MeshStandardMaterial({
      color: 0xfacc15,
      emissive: 0xf59e0b,
      emissiveIntensity: 1.45,
      roughness: 0.3
    });
    disposables.push(chevronGeom, chevronMat);
    const chevrons = new THREE.InstancedMesh(chevronGeom, chevronMat, chevronCount);

    for (let i = 0; i < chevronCount; i++) {
      const t = (i / chevronCount + 0.04) % 1;
      const { pt, tan, binorm } = getFlatTangentAndBinormal(curve, t);
      const side = i % 2 === 0 ? 1 : -1;
      const cx = pt.x + binorm.x * side * (barrierOffset + 2.4);
      const cz = pt.z + binorm.z * side * (barrierOffset + 2.4);
      dummy.position.set(cx, 2.2, cz);
      dummy.rotation.set(0, Math.atan2(tan.x, tan.z) + (side > 0 ? -0.45 : 0.45), 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      chevrons.setMatrixAt(i, dummy.matrix);
    }

    [trunks, crowns, grassTufts, wildFlowers, chevrons].forEach((im) => {
      im.instanceMatrix.needsUpdate = true;
      im.computeBoundingSphere();
      trackGroup.add(im);
    });
  } else {
    // Multi-Tier Architectural Skyscrapers with Strict Curve-Clearance & Non-Overlap Checks
    const facadeTex = createBuildingFacadeTexture(config.kerbColor1);
    facadeTex.anisotropy = maxAnisotropy;
    const bldgGeom = new THREE.BoxGeometry(1, 1, 1);
    const bldgMat = new THREE.MeshStandardMaterial({
      map: facadeTex,
      emissive: new THREE.Color(0x1e293b),
      emissiveMap: facadeTex,
      emissiveIntensity: 0.95,
      roughness: 0.4,
      metalness: 0.65
    });
    const podiumMat = new THREE.MeshLambertMaterial({
      color: 0x162033
    });
    const spireGeom = new THREE.BoxGeometry(1.06, 0.045, 1.06);
    const spireMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(config.kerbColor1)
    });
    disposables.push(facadeTex, bldgGeom, bldgMat, podiumMat, spireGeom, spireMat);

    // Reserve footprints around Pit Complex & Grandstands so buildings never clip them
    const occupiedFootprints: Array<{ x: number; z: number; r: number }> = [];
    {
      const { pt: pitPt, binorm: pitBinorm } = getFlatTangentAndBinormal(curve, 0.94);
      const pitCenter = pitPt.clone().addScaledVector(pitBinorm, -(barrierOffset + 12));
      occupiedFootprints.push({ x: pitCenter.x, z: pitCenter.z, r: 34 });
    }
    standPositions.forEach((tPos, idx) => {
      const { pt, binorm } = getFlatTangentAndBinormal(curve, tPos);
      const side = idx % 2 === 0 ? -1 : 1;
      const standCenter = pt.clone().addScaledVector(binorm, side * (barrierOffset + 11.5));
      occupiedFootprints.push({ x: standCenter.x, z: standCenter.z, r: 22 });
    });

    interface PlacedBuilding {
      bx: number;
      bz: number;
      yaw: number;
      bldgWidth: number;
      bldgDepth: number;
      bldgHeight: number;
      podiumHeight: number;
      setbackHeight: number;
    }
    const validBuildings: PlacedBuilding[] = [];

    for (let i = 0; i < config.buildingsCount; i++) {
      const t = (i / config.buildingsCount + ((i * 19) % 17) * 0.002) % 1;
      const { pt, tan, binorm } = getFlatTangentAndBinormal(curve, t);
      const side = i % 2 === 0 ? 1 : -1;
      const yaw = Math.atan2(tan.x, tan.z);

      const bldgWidth = 16 + ((i * 13) % 16);
      const bldgDepth = 16 + ((i * 23) % 16);
      const bldgHeight = 38 + ((i * 41) % 88);
      const podiumHeight = 7 + (i % 5) * 1.5;
      const setbackHeight = 10 + (i % 6) * 4;
      const footprintRadius = Math.hypot(bldgWidth * 0.59, bldgDepth * 0.59);

      const baseOffset = barrierOffset + 28 + ((i * 37) % 82);
      let chosenPos: { x: number; z: number } | null = null;

      for (let nudge = 0; nudge < 5; nudge++) {
        const distFromTrack = baseOffset + nudge * 26;
        const candX = pt.x + binorm.x * side * distFromTrack;
        const candZ = pt.z + binorm.z * side * distFromTrack;

        // 1) Never overlap track surface, kerbs, or guardrails
        if (getMinDistToCurve(candX, candZ) < barrierOffset + footprintRadius + 14) {
          continue;
        }
        // 2) Never overlap grandstands, pit paddock, or another skyscraper
        let overlapsOther = false;
        for (let k = 0; k < occupiedFootprints.length; k++) {
          const occ = occupiedFootprints[k];
          const dx = candX - occ.x;
          const dz = candZ - occ.z;
          const minSep = footprintRadius + occ.r + 5;
          if (dx * dx + dz * dz < minSep * minSep) {
            overlapsOther = true;
            break;
          }
        }
        if (!overlapsOther) {
          chosenPos = { x: candX, z: candZ };
          break;
        }
      }

      if (chosenPos) {
        occupiedFootprints.push({ x: chosenPos.x, z: chosenPos.z, r: footprintRadius });
        validBuildings.push({
          bx: chosenPos.x,
          bz: chosenPos.z,
          yaw,
          bldgWidth,
          bldgDepth,
          bldgHeight,
          podiumHeight,
          setbackHeight
        });
      }
    }

    if (validBuildings.length > 0) {
      const bCount = validBuildings.length;
      const instancedPodiums = new THREE.InstancedMesh(bldgGeom, podiumMat, bCount);
      const instancedBldgs = new THREE.InstancedMesh(bldgGeom, bldgMat, bCount);
      const instancedSetbacks = new THREE.InstancedMesh(bldgGeom, bldgMat, bCount);
      const instancedCaps = new THREE.InstancedMesh(spireGeom, spireMat, bCount);

      validBuildings.forEach((b, i) => {
        dummy.position.set(b.bx, b.podiumHeight / 2, b.bz);
        dummy.scale.set(b.bldgWidth * 1.18, b.podiumHeight, b.bldgDepth * 1.18);
        dummy.rotation.set(0, b.yaw, 0);
        dummy.updateMatrix();
        instancedPodiums.setMatrixAt(i, dummy.matrix);

        dummy.position.set(b.bx, b.bldgHeight / 2, b.bz);
        dummy.scale.set(b.bldgWidth, b.bldgHeight, b.bldgDepth);
        dummy.updateMatrix();
        instancedBldgs.setMatrixAt(i, dummy.matrix);

        dummy.position.set(b.bx, b.bldgHeight + b.setbackHeight / 2, b.bz);
        dummy.scale.set(b.bldgWidth * 0.64, b.setbackHeight, b.bldgDepth * 0.64);
        dummy.updateMatrix();
        instancedSetbacks.setMatrixAt(i, dummy.matrix);

        dummy.position.set(b.bx, b.bldgHeight - 1.2, b.bz);
        dummy.scale.set(b.bldgWidth, b.bldgHeight, b.bldgDepth);
        dummy.updateMatrix();
        instancedCaps.setMatrixAt(i, dummy.matrix);
      });

      [instancedPodiums, instancedBldgs, instancedSetbacks, instancedCaps].forEach((im) => {
        im.instanceMatrix.needsUpdate = true;
        im.computeBoundingSphere();
        trackGroup.add(im);
      });
    }
  }

  // 8. Distant Perimeter Mountain Peaks (pushed cleanly outside skyline & track on city maps)
  {
    const hillCount = config.theme === "mountain" ? 72 : 44;
    const hillGeom = new THREE.ConeGeometry(1, 1, 8);
    const hillMat = new THREE.MeshLambertMaterial({
      color:
        config.theme === "mountain"
          ? 0x1b522c
          : config.theme === "speedway"
          ? 0x183d29
          : config.theme === "drag"
          ? 0x241d29
          : 0x131924
    });
    disposables.push(hillGeom, hillMat);
    const instancedHills = new THREE.InstancedMesh(hillGeom, hillMat, hillCount);
    const minHillClearanceFromCurve = config.theme === "mountain" ? barrierOffset + 62 : barrierOffset + 250;

    for (let i = 0; i < hillCount; i++) {
      const ang = (i / hillCount) * Math.PI * 2;
      const cosA = Math.cos(ang);
      const sinA = Math.sin(ang);
      const offsetPad =
        config.theme === "mountain"
          ? 84 + ((i * 37) % 68)
          : config.theme === "city"
          ? 365 + ((i * 53) % 175)
          : 230 + ((i * 43) % 110);
      let hx = centerX + cosA * (halfSpanX + offsetPad);
      let hz = centerZ + sinA * (halfSpanZ + offsetPad);
      const rad = config.theme === "city" ? 76 + ((i * 23) % 68) : 58 + ((i * 23) % 62);
      const hHeight =
        config.theme === "mountain"
          ? 56 + ((i * 31) % 72)
          : config.theme === "city"
          ? 44 + ((i * 29) % 54)
          : 28 + ((i * 19) % 40);

      // Push hill cone radially outward if any curve loop approaches it too closely
      const requiredDist = minHillClearanceFromCurve + rad * 0.9;
      for (let push = 0; push < 6; push++) {
        if (getMinDistToCurve(hx, hz) >= requiredDist) break;
        hx += cosA * 75;
        hz += sinA * 75;
      }

      dummy.position.set(hx, hHeight * 0.48 - 2, hz);
      dummy.rotation.set(0, i * 0.65, 0);
      dummy.scale.set(rad, hHeight, rad * 0.85);
      dummy.updateMatrix();
      instancedHills.setMatrixAt(i, dummy.matrix);
    }
    instancedHills.instanceMatrix.needsUpdate = true;
    instancedHills.computeBoundingSphere();
    trackGroup.add(instancedHills);
  }

  // 9. Animated Trackside Crowds Seated Properly on Grandstand Benches & Along Guardrails
  interface CrowdMemberInfo {
    x: number;
    y: number;
    z: number;
    faceYaw: number;
    isSeated: boolean;
    phase: number;
    speed: number;
  }
  const crowdMembers: CrowdMemberInfo[] = [];
  const spectatorPalette = [0x00f0ff, 0xf43f5e, 0xfacc15, 0x38bdf8, 0xa855f7, 0xf8fafc, 0x22c55e];

  standPositions.forEach((tPos, sIdx) => {
    const { pt, tan, binorm } = getFlatTangentAndBinormal(curve, tPos);
    const side = sIdx % 2 === 0 ? -1 : 1;
    const standPos = pt.clone().addScaledVector(binorm, side * (barrierOffset + 11.5));
    // Exact Object3D quaternion of the grandstand (+Z points directly toward the track!)
    const standQuat = standQuats[sIdx];
    const localVec = new THREE.Vector3();

    for (let tier = 0; tier < 4; tier++) {
      // Bench top surface sits at y = (0.8 + tier * 1.35) + 0.6 = 1.4 + tier * 1.35
      const benchTopY = 1.4 + tier * 1.35;
      for (let col = -12; col <= 12; col += 2.1) {
        // Seat each spectator squarely on the bench tier facing +Z (toward the track)
        localVec.set(col + ((tier % 2) * 0.55), benchTopY + 0.42, tier * -2.1 + 0.12);
        localVec.applyQuaternion(standQuat).add(standPos);
        const faceYaw = Math.atan2(pt.x - localVec.x, pt.z - localVec.z);
        crowdMembers.push({
          x: localVec.x,
          y: localVec.y,
          z: localVec.z,
          faceYaw,
          isSeated: true,
          phase: (sIdx * 17 + tier * 3 + col) * 0.7,
          speed: 3.8 + ((Math.abs(Math.round(col)) + tier) % 4) * 0.8
        });
      }
    }

    // Trackside standing fan cluster beside the grandstand & guardrail facing track
    for (let f = 0; f < 14; f++) {
      const along = (f - 6.5) * 3.1;
      const fx = pt.x + tan.x * along + binorm.x * side * (barrierOffset + 2.9 + (f % 2) * 1.1);
      const fz = pt.z + tan.z * along + binorm.z * side * (barrierOffset + 2.9 + (f % 2) * 1.1);
      const refPtX = pt.x + tan.x * along;
      const refPtZ = pt.z + tan.z * along;
      crowdMembers.push({
        x: fx,
        y: 0.72,
        z: fz,
        faceYaw: Math.atan2(refPtX - fx, refPtZ - fz),
        isSeated: false,
        phase: f * 1.1 + sIdx,
        speed: 4.2 + (f % 3) * 0.7
      });
    }
  });

  // Additional corner fan viewing zones around the entire lap facing track
  [0.14, 0.38, 0.65, 0.90].forEach((cPos, cIdx) => {
    const { pt, tan, binorm } = getFlatTangentAndBinormal(curve, cPos);
    const side = cIdx % 2 === 0 ? 1 : -1;
    for (let f = 0; f < 10; f++) {
      const along = (f - 4.5) * 2.8;
      const fx = pt.x + tan.x * along + binorm.x * side * (barrierOffset + 2.8 + (f % 2) * 1.1);
      const fz = pt.z + tan.z * along + binorm.z * side * (barrierOffset + 2.8 + (f % 2) * 1.1);
      const refPtX = pt.x + tan.x * along;
      const refPtZ = pt.z + tan.z * along;
      crowdMembers.push({
        x: fx,
        y: 0.72,
        z: fz,
        faceYaw: Math.atan2(refPtX - fx, refPtZ - fz),
        isSeated: false,
        phase: cIdx * 2.3 + f * 0.9,
        speed: 4.5 + (f % 3) * 0.6
      });
    }
  });

  const fanTorsoGeom = new THREE.CylinderGeometry(0.24, 0.28, 0.84, 6);
  const fanHeadGeom = new THREE.SphereGeometry(0.21, 6, 6);
  const fanLegsGeom = new THREE.BoxGeometry(0.42, 0.22, 0.56);
  const fanGlowGeom = new THREE.BoxGeometry(0.12, 0.5, 0.12);
  const fanTorsoMat = new THREE.MeshLambertMaterial({ color: 0xffffff });
  const fanHeadMat = new THREE.MeshLambertMaterial({ color: 0xe2e8f0 });
  const fanLegsMat = new THREE.MeshLambertMaterial({ color: 0x1e293b });
  const fanGlowMat = new THREE.MeshBasicMaterial({
    color: 0x00f0ff
  });
  disposables.push(fanTorsoGeom, fanHeadGeom, fanLegsGeom, fanGlowGeom, fanTorsoMat, fanHeadMat, fanLegsMat, fanGlowMat);

  const instancedFanTorsos = new THREE.InstancedMesh(fanTorsoGeom, fanTorsoMat, crowdMembers.length);
  const instancedFanHeads = new THREE.InstancedMesh(fanHeadGeom, fanHeadMat, crowdMembers.length);
  const instancedFanLegs = new THREE.InstancedMesh(fanLegsGeom, fanLegsMat, crowdMembers.length);
  const instancedFanGlows = new THREE.InstancedMesh(fanGlowGeom, fanGlowMat, crowdMembers.length);
  const tmpColor = new THREE.Color();

  crowdMembers.forEach((m, idx) => {
    tmpColor.setHex(spectatorPalette[idx % spectatorPalette.length]);
    instancedFanTorsos.setColorAt(idx, tmpColor);
    tmpColor.setHex(idx % 2 === 0 ? config.kerbColor1 : config.kerbColor2);
    instancedFanGlows.setColorAt(idx, tmpColor);
  });
  if (instancedFanTorsos.instanceColor) instancedFanTorsos.instanceColor.needsUpdate = true;
  if (instancedFanGlows.instanceColor) instancedFanGlows.instanceColor.needsUpdate = true;

  [instancedFanTorsos, instancedFanHeads, instancedFanLegs, instancedFanGlows].forEach((im) => {
    im.frustumCulled = false;
    trackGroup.add(im);
  });

  // 10. Animated Wildlife (Soaring Birds + Trackside Grazing Deer Herds + Meadow Fireflies)
  interface BirdAgent {
    centerX: number;
    centerZ: number;
    radiusX: number;
    radiusZ: number;
    baseY: number;
    angularSpeed: number;
    phase: number;
    flapSpeed: number;
  }
  const birdCount = 24;
  const birds: BirdAgent[] = [];
  for (let b = 0; b < birdCount; b++) {
    const tFrac = (b / birdCount + 0.04) % 1;
    const { pt, binorm } = getFlatTangentAndBinormal(curve, tFrac);
    const side = b % 2 === 0 ? 1 : -1;
    birds.push({
      centerX: pt.x + binorm.x * side * (16 + (b % 4) * 12),
      centerZ: pt.z + binorm.z * side * (16 + (b % 4) * 12),
      radiusX: 26 + (b % 5) * 13,
      radiusZ: 22 + ((b * 3) % 5) * 11,
      baseY: 16 + (b % 6) * 5.2,
      angularSpeed: 0.28 + (b % 4) * 0.08,
      phase: b * 0.9,
      flapSpeed: 6.5 + (b % 4) * 1.4
    });
  }

  const birdBodyGeom = new THREE.ConeGeometry(0.32, 1.75, 5);
  birdBodyGeom.rotateX(Math.PI / 2);
  const birdWingGeom = new THREE.BoxGeometry(1.95, 0.1, 0.56);
  const birdMat = new THREE.MeshLambertMaterial({
    color: 0xf1f5f9,
    emissive: new THREE.Color(0x334155),
    emissiveIntensity: 0.35
  });
  disposables.push(birdBodyGeom, birdWingGeom, birdMat);

  const instancedBirdBodies = new THREE.InstancedMesh(birdBodyGeom, birdMat, birdCount);
  const instancedBirdLeftWings = new THREE.InstancedMesh(birdWingGeom, birdMat, birdCount);
  const instancedBirdRightWings = new THREE.InstancedMesh(birdWingGeom, birdMat, birdCount);
  [instancedBirdBodies, instancedBirdLeftWings, instancedBirdRightWings].forEach((im) => {
    im.frustumCulled = false;
    trackGroup.add(im);
  });

  // Trackside / Meadow Grazing Wildlife Herds (Deer/Stags safely outside guardrails)
  interface WildlifeAgent {
    baseX: number;
    baseZ: number;
    yaw: number;
    phase: number;
  }
  const deerList: WildlifeAgent[] = [];
  const wildlifeSlots = config.theme === "mountain" ? 20 : config.theme === "speedway" ? 14 : 10;
  const deerBodyGeom = new THREE.BoxGeometry(0.95, 0.8, 1.95);
  const deerNeckGeom = new THREE.BoxGeometry(0.36, 1.05, 0.38);
  const deerLegGeom = new THREE.BoxGeometry(0.18, 0.8, 0.18);
  const deerMat = new THREE.MeshLambertMaterial({
    color: config.theme === "highway" ? 0xe2e8f0 : 0xc08552,
    emissive: new THREE.Color(0x2a180c),
    emissiveIntensity: 0.25
  });
  disposables.push(deerBodyGeom, deerNeckGeom, deerLegGeom, deerMat);

  for (let w = 0; w < wildlifeSlots; w++) {
    const tFrac = ((w + 0.3) / wildlifeSlots) % 1;
    const { pt, tan, binorm } = getFlatTangentAndBinormal(curve, tFrac);
    const side = w % 2 === 0 ? 1 : -1;
    const setback = barrierOffset + 8 + (w % 4) * 4.5;
    deerList.push({
      baseX: pt.x + binorm.x * side * setback,
      baseZ: pt.z + binorm.z * side * setback,
      yaw: Math.atan2(tan.x, tan.z) + (w % 3) * 0.85,
      phase: w * 1.4
    });
  }

  const instancedDeerBodies = new THREE.InstancedMesh(deerBodyGeom, deerMat, deerList.length);
  const instancedDeerNecks = new THREE.InstancedMesh(deerNeckGeom, deerMat, deerList.length);
  [instancedDeerBodies, instancedDeerNecks].forEach((im) => {
    im.frustumCulled = false;
    trackGroup.add(im);
  });

  // Glowing Meadow Fireflies / Ambient Sky Dust around Mountain & Speedway Turf
  const fireflyCount = 48;
  const fireflyGeom = new THREE.SphereGeometry(0.16, 5, 5);
  const fireflyMat = new THREE.MeshBasicMaterial({
    color: config.theme === "mountain" ? 0xa3e635 : config.kerbColor1
  });
  disposables.push(fireflyGeom, fireflyMat);
  const instancedFireflies = new THREE.InstancedMesh(fireflyGeom, fireflyMat, fireflyCount);
  const fireflySeeds = Array.from({ length: fireflyCount }, (_, f) => {
    const tFrac = (f / fireflyCount + 0.02) % 1;
    const { pt, binorm } = getFlatTangentAndBinormal(curve, tFrac);
    const side = f % 2 === 0 ? 1 : -1;
    const dist = barrierOffset + 4.5 + (f % 5) * 4;
    return {
      x: pt.x + binorm.x * side * dist,
      y: 1.4 + (f % 4) * 0.65,
      z: pt.z + binorm.z * side * dist,
      phase: f * 0.85
    };
  });
  instancedFireflies.frustumCulled = false;
  trackGroup.add(instancedFireflies);

  let lastEnvAnimTime = -1;
  const cloudDriftSpan = Math.max(280, halfSpanX * 2 + 120);
  const cloudDriftStart = centerX - cloudDriftSpan * 0.5;
  const updateEnvironment = (elapsedTime: number, _cameraPos?: THREE.Vector3) => {
    // Throttle background crowd/wildlife/cloud instance uploads to ~30 Hz (smooth motion, half GPU buffer uploads)
    if (lastEnvAnimTime >= 0 && elapsedTime - lastEnvAnimTime < 0.032) {
      return;
    }
    lastEnvAnimTime = elapsedTime;

    // Drift volumetric multi-puff cloud clusters gently across scenic tracks
    if (instancedClouds && clouds.length > 0) {
      for (let c = 0; c < clouds.length; c++) {
        const cl = clouds[c];
        const rel = ((cl.baseX - cloudDriftStart + elapsedTime * cl.speedX) % cloudDriftSpan + cloudDriftSpan) % cloudDriftSpan;
        const wrappedX = cloudDriftStart + rel;
        const bobY = cl.y + Math.sin(elapsedTime * 0.28 + cl.phase) * 1.8;
        const cosP = Math.cos(cl.phase);
        const sinP = Math.sin(cl.phase);

        for (let p = 0; p < PUFFS_PER_CLOUD; p++) {
          const [ox, oy, oz, sx, sy, sz] = PUFF_OFFSETS[p];
          const rx = (ox * cosP - oz * sinP) * cl.scale;
          const rz = (ox * sinP + oz * cosP) * cl.scale;
          dummy.position.set(wrappedX + rx, bobY + oy * cl.scale, cl.baseZ + rz);
          dummy.rotation.set(0, cl.phase + p * 0.5, 0);
          dummy.scale.set(sx * cl.scale, sy * cl.scale, sz * cl.scale);
          dummy.updateMatrix();
          instancedClouds.setMatrixAt(c * PUFFS_PER_CLOUD + p, dummy.matrix);
        }
      }
      instancedClouds.instanceMatrix.needsUpdate = true;
    }

    // Animate seated & standing spectators facing directly toward the track
    for (let i = 0; i < crowdMembers.length; i++) {
      const m = crowdMembers[i];
      const hop = m.isSeated
        ? Math.max(0, Math.sin(elapsedTime * m.speed + m.phase)) * 0.16
        : Math.max(0, Math.sin(elapsedTime * m.speed + m.phase)) * 0.32;
      const fwdX = Math.sin(m.faceYaw);
      const fwdZ = Math.cos(m.faceYaw);
      const rightX = Math.cos(m.faceYaw);
      const rightZ = -Math.sin(m.faceYaw);

      dummy.position.set(m.x, m.y + hop, m.z);
      dummy.rotation.set(0, m.faceYaw, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      instancedFanTorsos.setMatrixAt(i, dummy.matrix);

      dummy.position.set(m.x, m.y + 0.6 + hop, m.z);
      dummy.updateMatrix();
      instancedFanHeads.setMatrixAt(i, dummy.matrix);

      if (m.isSeated) {
        dummy.position.set(m.x + fwdX * 0.28, m.y - 0.3 + hop * 0.25, m.z + fwdZ * 0.28);
        dummy.scale.set(1, 1, 1);
      } else {
        dummy.position.set(m.x, m.y - 0.45, m.z);
        dummy.scale.set(0.85, 1.5, 0.5);
      }
      dummy.updateMatrix();
      instancedFanLegs.setMatrixAt(i, dummy.matrix);

      dummy.position.set(
        m.x + fwdX * 0.24 + rightX * 0.24,
        m.y + 0.56 + hop * 1.35,
        m.z + fwdZ * 0.24 + rightZ * 0.24
      );
      dummy.rotation.set(0.25, m.faceYaw, Math.sin(elapsedTime * 5.4 + m.phase) * 0.5);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      instancedFanGlows.setMatrixAt(i, dummy.matrix);
    }
    instancedFanTorsos.instanceMatrix.needsUpdate = true;
    instancedFanHeads.instanceMatrix.needsUpdate = true;
    instancedFanLegs.instanceMatrix.needsUpdate = true;
    instancedFanGlows.instanceMatrix.needsUpdate = true;

    // Animate soaring wildlife flock above circuit
    for (let b = 0; b < birds.length; b++) {
      const bird = birds[b];
      const theta = elapsedTime * bird.angularSpeed + bird.phase;
      const bx = bird.centerX + Math.cos(theta) * bird.radiusX;
      const bz = bird.centerZ + Math.sin(theta) * bird.radiusZ;
      const by = bird.baseY + Math.sin(theta * 2.0) * 3.5;

      const vx = -Math.sin(theta) * bird.radiusX;
      const vz = Math.cos(theta) * bird.radiusZ;
      const heading = Math.atan2(vx, vz);
      const flap = Math.sin(elapsedTime * bird.flapSpeed + bird.phase) * 0.55;

      dummy.position.set(bx, by, bz);
      dummy.rotation.set(0, heading, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      instancedBirdBodies.setMatrixAt(b, dummy.matrix);

      const cosH = Math.cos(heading);
      const sinH = Math.sin(heading);

      dummy.position.set(bx - cosH * 0.85, by + Math.sin(flap) * 0.34, bz + sinH * 0.85);
      dummy.rotation.set(0, heading, flap);
      dummy.updateMatrix();
      instancedBirdLeftWings.setMatrixAt(b, dummy.matrix);

      dummy.position.set(bx + cosH * 0.85, by + Math.sin(flap) * 0.34, bz - sinH * 0.85);
      dummy.rotation.set(0, heading, -flap);
      dummy.updateMatrix();
      instancedBirdRightWings.setMatrixAt(b, dummy.matrix);
    }
    instancedBirdBodies.instanceMatrix.needsUpdate = true;
    instancedBirdLeftWings.instanceMatrix.needsUpdate = true;
    instancedBirdRightWings.instanceMatrix.needsUpdate = true;

    // Animate trackside deer / wildlife grazing bob
    for (let w = 0; w < deerList.length; w++) {
      const d = deerList[w];
      const grazeTilt = Math.sin(elapsedTime * 1.6 + d.phase) * 0.25;
      dummy.position.set(d.baseX, 0.88, d.baseZ);
      dummy.rotation.set(0, d.yaw, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      instancedDeerBodies.setMatrixAt(w, dummy.matrix);

      const fwdX = Math.sin(d.yaw) * 0.72;
      const fwdZ = Math.cos(d.yaw) * 0.72;
      dummy.position.set(d.baseX + fwdX, 1.44 - Math.max(0, grazeTilt) * 0.55, d.baseZ + fwdZ);
      dummy.rotation.set(0.35 + grazeTilt, d.yaw, 0);
      dummy.updateMatrix();
      instancedDeerNecks.setMatrixAt(w, dummy.matrix);
    }
    instancedDeerBodies.instanceMatrix.needsUpdate = true;
    instancedDeerNecks.instanceMatrix.needsUpdate = true;

    // Float meadow fireflies gently along shoulders
    for (let f = 0; f < fireflySeeds.length; f++) {
      const ff = fireflySeeds[f];
      dummy.position.set(
        ff.x + Math.cos(elapsedTime * 1.3 + ff.phase) * 1.6,
        ff.y + Math.sin(elapsedTime * 2.1 + ff.phase) * 0.55,
        ff.z + Math.sin(elapsedTime * 1.1 + ff.phase) * 1.6
      );
      dummy.rotation.set(0, 0, 0);
      const pulse = 0.7 + 0.5 * Math.sin(elapsedTime * 4.2 + ff.phase);
      dummy.scale.set(pulse, pulse, pulse);
      dummy.updateMatrix();
      instancedFireflies.setMatrixAt(f, dummy.matrix);
    }
    instancedFireflies.instanceMatrix.needsUpdate = true;
  };

  // Initial pose evaluation
  updateEnvironment(0);
  setGantryLights("ready");

  scene.add(trackGroup);

  return {
    trackMesh,
    setGantryLights,
    updateEnvironment,
    cleanup: () => {
      scene.remove(trackGroup);
      disposables.forEach((d) => d.dispose());
    }
  };
}
