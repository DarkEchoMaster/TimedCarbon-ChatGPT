/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * 3D Procedural Vehicle Factory (Boxy Heritage + Compound-Curved Porsche + Per-Vehicle Fitted Parts)
 * Features:
 *   - Geometry & CanvasTexture caching (`sharedGeom` / `sharedTex`) for instant part swaps
 *   - Live material fast-path (`update3DVehicleMaterials`) for <0.1ms color/finish/tint/glow edits
 *   - Distinct Boxy 3-box classics (older BMW E30/M-GT, Skyline GT-R, retro Muscle) with box flares
 *   - Compound-curved Porsche silhouette (`boxer_track`) with sculpted fender crests, teardrop flyline & wide rear hips
 *   - Per-vehicle FitmentEnvelope (`flankXAtZ`, `deckWidthAtZ`, nose/tail taper & slope anchors) so every
 *     part (spoilers, splitters, bumpers, skirts, hoods, mirrors, vents, canards, rods, lights, decals) sits flush.
 */

import * as THREE from "three";
import { Vehicle, VehicleCosmetics, VehicleParts } from "../../types";
import { resolveCarArchetype, CarArchetype } from "../VehicleRender";
import { createDefaultCosmetics } from "../../data/genesisData";
import { drawZoneStickers, getStickersForZone } from "../../utils/decalStickerRenderer";

const SIDE_DECAL_ARCHETYPE_DIMENSIONS: Record<CarArchetype, { wheelbase: number; carHeight: number; isTruck: boolean }> = {
  gt3_prototype: { wheelbase: 2.66, carHeight: 1.08, isTruck: false },
  british_gt: { wheelbase: 2.76, carHeight: 1.12, isTruck: false },
  american_muscle: { wheelbase: 2.74, carHeight: 1.24, isTruck: false },
  truck_sport: { wheelbase: 3.06, carHeight: 1.44, isTruck: true },
  truck_trophy: { wheelbase: 3.16, carHeight: 1.62, isTruck: true },
  italian_super: { wheelbase: 2.70, carHeight: 1.03, isTruck: false },
  boxer_track: { wheelbase: 2.50, carHeight: 1.18, isTruck: false },
  vintage_speedster: { wheelbase: 2.54, carHeight: 1.04, isTruck: false },
  outlaw_dragster: { wheelbase: 2.78, carHeight: 1.18, isTruck: false },
  luxury_hyper: { wheelbase: 2.90, carHeight: 1.04, isTruck: false },
  cyber_hyper: { wheelbase: 2.92, carHeight: 1.02, isTruck: false },
  jdm_tuner: { wheelbase: 2.62, carHeight: 1.12, isTruck: false },
  scion_tuner: { wheelbase: 2.54, carHeight: 1.15, isTruck: false },
  bmw_gt: { wheelbase: 2.74, carHeight: 1.22, isTruck: false },
  ferrari_berlinetta: { wheelbase: 2.70, carHeight: 1.02, isTruck: false },
  nissan_gtr: { wheelbase: 2.74, carHeight: 1.22, isTruck: false },
  stealth_fighter: { wheelbase: 2.84, carHeight: 1.04, isTruck: false }
};

export function getVehicleSideDecalAspect(vehicle: Pick<Vehicle, "manufacturer" | "model">): number {
  const archetype = resolveCarArchetype(vehicle.manufacturer, vehicle.model);
  const dims = SIDE_DECAL_ARCHETYPE_DIMENSIONS[archetype] || SIDE_DECAL_ARCHETYPE_DIMENSIONS.gt3_prototype;
  const doorWidth = dims.wheelbase * (dims.isTruck ? 0.42 : 0.58);
  const doorHeight = dims.carHeight * (dims.isTruck ? 0.22 : 0.28);
  return doorWidth / doorHeight;
}

export interface CarLiveMaterialRefs {
  paintMaterial: THREE.MeshPhysicalMaterial;
  glassMaterial: THREE.MeshPhysicalMaterial;
  rimSpokeMaterial: THREE.MeshStandardMaterial;
  rimLipMaterial: THREE.MeshStandardMaterial;
  caliperMaterial: THREE.MeshStandardMaterial;
  headlightMat: THREE.MeshStandardMaterial;
  taillightMat: THREE.MeshStandardMaterial;
  tireStripeMats: THREE.MeshStandardMaterial[];
  underglowLight?: THREE.PointLight;
  underglowSideLights: THREE.PointLight[];
  underglowPlaneMat?: THREE.MeshBasicMaterial;
  underglowGroup?: THREE.Group;
  hasRollCage: boolean;
  headlightYellowForced: boolean;
}

export interface Car3DMeshGroup extends THREE.Group {
  frontLeftWheel?: THREE.Group;
  frontRightWheel?: THREE.Group;
  rearLeftWheel?: THREE.Group;
  rearRightWheel?: THREE.Group;
  underglowLight?: THREE.PointLight;
  headlightL?: THREE.SpotLight;
  headlightR?: THREE.SpotLight;
  taillightMesh?: THREE.Mesh;
  bodyMesh?: THREE.Mesh;
  spoilerMesh?: THREE.Mesh;
  liveRefs?: CarLiveMaterialRefs;
}

// ============================================================================
// SHARED GEOMETRY & TEXTURE CACHES (Prevents main-thread ExtrudeGeometry stalls)
// ============================================================================
const MAX_SHARED_GEOMS = 280;
const sharedGeomCache = new Map<string, THREE.BufferGeometry>();

function getCachedGeom<T extends THREE.BufferGeometry>(key: string, build: () => T): T {
  const existing = sharedGeomCache.get(key);
  if (existing) {
    // Refresh LRU order
    sharedGeomCache.delete(key);
    sharedGeomCache.set(key, existing);
    return existing as T;
  }
  const geom = build();
  geom.userData.sharedGeom = true;
  if (sharedGeomCache.size >= MAX_SHARED_GEOMS) {
    const oldestKey = sharedGeomCache.keys().next().value;
    if (oldestKey !== undefined) {
      sharedGeomCache.delete(oldestKey);
    }
  }
  sharedGeomCache.set(key, geom);
  return geom;
}

const MAX_DECAL_TEX = 48;
const decalTexCache = new Map<string, THREE.CanvasTexture>();

function getCachedCanvasTex(
  key: string,
  w: number,
  h: number,
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void
): THREE.CanvasTexture | null {
  if (typeof document === "undefined") return null;
  const cached = decalTexCache.get(key);
  if (cached) {
    decalTexCache.delete(key);
    decalTexCache.set(key, cached);
    return cached;
  }
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  ctx.clearRect(0, 0, w, h);
  draw(ctx, w, h);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.userData.sharedTex = true;
  tex.needsUpdate = true;

  if (decalTexCache.size >= MAX_DECAL_TEX) {
    const oldest = decalTexCache.keys().next().value;
    if (oldest !== undefined) decalTexCache.delete(oldest);
  }
  decalTexCache.set(key, tex);
  return tex;
}

let cachedUnderglowTex: THREE.CanvasTexture | null = null;
function getSharedUnderglowTexture(): THREE.CanvasTexture | null {
  if (cachedUnderglowTex) return cachedUnderglowTex;
  if (typeof document === "undefined") return null;

  const glowCanvas = document.createElement("canvas");
  glowCanvas.width = 256;
  glowCanvas.height = 512;
  const gCtx = glowCanvas.getContext("2d");
  if (!gCtx) return null;
  gCtx.clearRect(0, 0, 256, 512);

  const drawGlowLobe = (lx: number, ly: number, rx: number, ry: number, peakAlpha: number) => {
    gCtx.save();
    gCtx.translate(lx, ly);
    gCtx.scale(1, ry / rx);
    const grad = gCtx.createRadialGradient(0, 0, rx * 0.08, 0, 0, rx);
    grad.addColorStop(0, `rgba(255, 255, 255, ${peakAlpha})`);
    grad.addColorStop(0.35, `rgba(255, 255, 255, ${peakAlpha * 0.58})`);
    grad.addColorStop(0.72, `rgba(255, 255, 255, ${peakAlpha * 0.16})`);
    grad.addColorStop(1, "rgba(255, 255, 255, 0)");
    gCtx.fillStyle = grad;
    gCtx.beginPath();
    gCtx.arc(0, 0, rx, 0, Math.PI * 2);
    gCtx.fill();
    gCtx.restore();
  };

  gCtx.globalCompositeOperation = "lighter";
  drawGlowLobe(256 * 0.27, 512 * 0.5, 256 * 0.26, 512 * 0.36, 0.72);
  drawGlowLobe(256 * 0.73, 512 * 0.5, 256 * 0.26, 512 * 0.36, 0.72);
  drawGlowLobe(256 * 0.5, 512 * 0.5, 256 * 0.28, 512 * 0.42, 0.22);

  const tex = new THREE.CanvasTexture(glowCanvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.userData.sharedTex = true;
  tex.needsUpdate = true;
  cachedUnderglowTex = tex;
  return tex;
}

// ============================================================================
// COLOR / FINISH / MATERIAL HELPERS
// ============================================================================
function getHeadlightHex(tint: string): number {
  const t = tint.toLowerCase();
  if (t.includes("yellow") || t.includes("acid")) return 0xfacc15;
  if (t.includes("red") || t.includes("demon")) return 0xef4444;
  if (t.includes("violet") || t.includes("purple")) return 0xa855f7;
  if (t.includes("white") || t.includes("crystal")) return 0xf8fafc;
  return 0x38bdf8;
}

function getGlassStyle(tint: string): { color: number; opacity: number } {
  const t = tint.toLowerCase();
  if (t.includes("chameleon")) return { color: 0x4c1d95, opacity: 0.88 };
  if (t.includes("gold")) return { color: 0x92400e, opacity: 0.84 };
  if (t.includes("midnight")) return { color: 0x0f172a, opacity: 0.9 };
  if (t.includes("clear")) return { color: 0x334155, opacity: 0.52 };
  return { color: 0x050811, opacity: 0.94 };
}

function getTaillightStyle(style: string): { color: number; emissive: number; intensity: number } {
  const s = style.toLowerCase();
  if (s.includes("smoked") || s.includes("blackout")) {
    return { color: 0x7f1d1d, emissive: 0xb91c1c, intensity: 1.9 };
  }
  if (s.includes("clear") || s.includes("euro")) {
    return { color: 0xf8fafc, emissive: 0xff1e56, intensity: 2.8 };
  }
  if (s.includes("cyber") || s.includes("neon")) {
    return { color: 0x00f0ff, emissive: 0x00f0ff, intensity: 3.2 };
  }
  if (s.includes("yellow") || s.includes("endurance")) {
    return { color: 0xfacc15, emissive: 0xf59e0b, intensity: 2.9 };
  }
  return { color: 0xff0033, emissive: 0xff0033, intensity: 3.0 };
}

function getTireStripeHex(style: string): number | null {
  const s = style.toLowerCase();
  if (s.includes("street slick")) return null;
  if (s.includes("red")) return 0xef4444;
  if (s.includes("nitro")) return 0x00f0ff;
  if (s.includes("yellow")) return 0xfacc15;
  if (s.includes("gold")) return 0xf59e0b;
  if (s.includes("green") || s.includes("toxic")) return 0x10b981;
  if (s.includes("violet")) return 0xa855f7;
  return 0xf8fafc;
}

function applyPaintFinishProps(mat: THREE.MeshPhysicalMaterial, colorHex: string, finishStr: string) {
  const finish = (finishStr || "metallic").toLowerCase();
  mat.color.set(colorHex);
  if (finish === "matte") {
    mat.metalness = 0.14;
    mat.roughness = 0.8;
    mat.clearcoat = 0.15;
    mat.clearcoatRoughness = 0.65;
    mat.envMapIntensity = 0.85;
  } else if (finish === "satin") {
    mat.metalness = 0.45;
    mat.roughness = 0.42;
    mat.clearcoat = 0.72;
    mat.clearcoatRoughness = 0.24;
    mat.envMapIntensity = 1.1;
  } else if (finish === "chrome") {
    mat.metalness = 0.98;
    mat.roughness = 0.05;
    mat.clearcoat = 1.0;
    mat.clearcoatRoughness = 0.03;
    mat.envMapIntensity = 1.65;
  } else if (finish === "chameleon") {
    mat.metalness = 0.88;
    mat.roughness = 0.15;
    mat.clearcoat = 1.0;
    mat.clearcoatRoughness = 0.05;
    mat.iridescence = 1.0;
    mat.iridescenceIOR = 1.65;
    mat.envMapIntensity = 1.45;
  } else if (finish === "gloss") {
    mat.metalness = 0.35;
    mat.roughness = 0.14;
    mat.clearcoat = 1.0;
    mat.clearcoatRoughness = 0.04;
    mat.iridescence = 0;
    mat.envMapIntensity = 1.3;
  } else {
    // metallic
    mat.metalness = 0.84;
    mat.roughness = 0.2;
    mat.clearcoat = 1.0;
    mat.clearcoatRoughness = 0.07;
    mat.iridescence = 0;
    mat.envMapIntensity = 1.3;
  }
}

/**
 * Fast-path material updater for Garage edits: updates paint, finish, underglow, tint,
 * rim lip, caliper, headlights, taillights & tire stripe colors in <0.1ms with zero rebuild.
 */
export function update3DVehicleMaterials(
  carGroup: Car3DMeshGroup | null,
  vehicle: Omit<Partial<Vehicle>, "cosmetics" | "parts"> & { cosmetics?: Partial<VehicleCosmetics> }
): boolean {
  const refs = carGroup?.liveRefs;
  if (!refs) return false;
  const cosmetics = createDefaultCosmetics(vehicle.cosmetics || {});

  applyPaintFinishProps(refs.paintMaterial, cosmetics.paintColor || "#00f0ff", cosmetics.paintFinish || "metallic");

  const glassSpec = getGlassStyle(cosmetics.tint || "Limo Black 5%");
  refs.glassMaterial.color.setHex(glassSpec.color);
  refs.glassMaterial.opacity = refs.hasRollCage ? Math.min(glassSpec.opacity, 0.7) : glassSpec.opacity;

  const rimColorHex =
    cosmetics.outerRimColor && cosmetics.outerRimColor !== "Same as Rim"
      ? cosmetics.outerRimColor
      : "#e2e8f0";
  refs.rimLipMaterial.color.set(rimColorHex);

  refs.caliperMaterial.color.set(cosmetics.caliperColor || "#ef4444");

  const hlHex = refs.headlightYellowForced ? 0xfacc15 : getHeadlightHex(cosmetics.headlights || "Electric Blue");
  refs.headlightMat.color.setHex(hlHex);
  refs.headlightMat.emissive.setHex(hlHex);

  const tailSpec = getTaillightStyle(cosmetics.taillights || "Factory Ruby Red");
  refs.taillightMat.color.setHex(tailSpec.color);
  refs.taillightMat.emissive.setHex(tailSpec.emissive);
  refs.taillightMat.emissiveIntensity = tailSpec.intensity;

  const stripeHex = getTireStripeHex(cosmetics.tireStyle || "White Lettering");
  for (const sm of refs.tireStripeMats) {
    if (stripeHex === null) {
      sm.opacity = 0;
      sm.transparent = true;
    } else {
      sm.opacity = 1;
      sm.transparent = false;
      sm.color.setHex(stripeHex);
      sm.emissive.setHex(stripeHex);
    }
  }

  const underglowHex =
    cosmetics.underglow && cosmetics.underglow !== "off"
      ? cosmetics.underglow === "rainbow"
        ? "#00f0ff"
        : cosmetics.underglow
      : null;

  if (refs.underglowGroup) {
    refs.underglowGroup.visible = Boolean(underglowHex);
    if (underglowHex) {
      refs.underglowPlaneMat?.color.set(underglowHex);
      refs.underglowLight?.color.set(underglowHex);
      refs.underglowSideLights.forEach((l) => l.color.set(underglowHex));
    }
  }

  return true;
}

// ============================================================================
// GEOMETRY BUILDERS (Curvy / Boxy / Stealth + Sculpted Porsche & BMW Features)
// ============================================================================
type ProfileStyle = "curvy" | "boxy" | "stealth";

function sampleProfileSurface(
  upperCurvePts: Array<[number, number]>,
  targetZ: number
): { y: number; pitch: number } {
  const sorted = [...upperCurvePts].sort((a, b) => b[0] - a[0]); // descending from nose +Z to tail -Z
  for (let i = 0; i < sorted.length - 1; i++) {
    const [z1, y1] = sorted[i];
    const [z2, y2] = sorted[i + 1];
    if (targetZ <= z1 + 0.001 && targetZ >= z2 - 0.001) {
      const span = z1 - z2 || 0.001;
      const t = Math.max(0, Math.min(1, (z1 - targetZ) / span));
      const y = y1 + (y2 - y1) * t;
      const pitch = Math.atan2(y2 - y1, z1 - z2);
      return { y, pitch };
    }
  }
  const mid = sorted[Math.floor(sorted.length / 2)] || [0, 0.4];
  return { y: mid[1], pitch: 0.08 };
}

function createBodyProfileGeom(
  points: Array<[number, number]>,
  width: number,
  bevelSize: number,
  bevelThickness: number,
  profileStyle: ProfileStyle
): THREE.ExtrudeGeometry {
  const key = `body|${profileStyle}|${width.toFixed(3)}|${bevelSize.toFixed(3)}|${bevelThickness.toFixed(3)}|${points
    .map(([z, y]) => `${z.toFixed(2)},${y.toFixed(2)}`)
    .join(";")}`;

  return getCachedGeom(key, () => {
    const shape = new THREE.Shape();

    if (profileStyle === "stealth" || profileStyle === "boxy") {
      points.forEach(([z, y], idx) => {
        if (idx === 0) shape.moveTo(z, y);
        else shape.lineTo(z, y);
      });
      shape.closePath();
    } else {
      const vecs = points.map(([z, y]) => new THREE.Vector2(z, y));
      shape.moveTo(vecs[0].x, vecs[0].y);
      shape.lineTo(vecs[1].x, vecs[1].y);
      shape.splineThru([...vecs.slice(2), vecs[0]]);
      shape.closePath();
    }

    const innerDepth = Math.max(0.08, width - bevelThickness * 2);
    const geom = new THREE.ExtrudeGeometry(shape, {
      steps: 1,
      depth: innerDepth,
      curveSegments: profileStyle === "curvy" ? 16 : 3,
      bevelEnabled: bevelSize > 0 && bevelThickness > 0,
      bevelThickness,
      bevelSize,
      bevelSegments: profileStyle === "curvy" ? 3 : profileStyle === "boxy" ? 2 : 1
    });

    geom.translate(0, 0, -innerDepth / 2);
    geom.rotateY(-Math.PI / 2);
    geom.computeVertexNormals();
    return geom;
  });
}

function createCurvedFenderArchGeom(
  wheelRadius: number,
  archThickness: number,
  flareWidth: number
): THREE.ExtrudeGeometry {
  const key = `curvearch|${wheelRadius.toFixed(3)}|${archThickness.toFixed(3)}|${flareWidth.toFixed(3)}`;
  return getCachedGeom(key, () => {
    const innerR = wheelRadius + 0.035;
    const outerR = innerR + archThickness;
    const shape = new THREE.Shape();
    const startA = -0.18;
    const endA = Math.PI + 0.18;
    const segs = 14;
    for (let i = 0; i <= segs; i++) {
      const a = startA + ((endA - startA) * i) / segs;
      const x = Math.cos(a) * outerR;
      const y = Math.sin(a) * outerR;
      if (i === 0) shape.moveTo(x, y);
      else shape.lineTo(x, y);
    }
    for (let i = segs; i >= 0; i--) {
      const a = startA + ((endA - startA) * i) / segs;
      shape.lineTo(Math.cos(a) * innerR, Math.sin(a) * innerR);
    }
    shape.closePath();

    const geom = new THREE.ExtrudeGeometry(shape, {
      steps: 1,
      depth: flareWidth,
      curveSegments: 14,
      bevelEnabled: true,
      bevelSize: 0.016,
      bevelThickness: 0.02,
      bevelSegments: 2
    });
    geom.translate(0, 0, -flareWidth / 2);
    geom.rotateY(Math.PI / 2);
    geom.computeVertexNormals();
    return geom;
  });
}

/**
 * Classic E30 M3 / R34 GT-R Box-Flare Trapezoidal Blister Fender Arch.
 */
function createBoxFlareArchGeom(
  wheelRadius: number,
  archHeight: number,
  flareWidth: number
): THREE.ExtrudeGeometry {
  const key = `boxflare|${wheelRadius.toFixed(3)}|${archHeight.toFixed(3)}|${flareWidth.toFixed(3)}`;
  return getCachedGeom(key, () => {
    const innerR = wheelRadius + 0.038;
    const outerR = innerR + archHeight;
    const s = new THREE.Shape();
    // Outer crisp flat-topped trapezoidal blister
    s.moveTo(-outerR * 1.18, -0.04);
    s.lineTo(-outerR * 0.95, outerR * 0.88);
    s.lineTo(-outerR * 0.42, outerR * 1.06);
    s.lineTo(outerR * 0.42, outerR * 1.06);
    s.lineTo(outerR * 0.95, outerR * 0.88);
    s.lineTo(outerR * 1.18, -0.04);
    // Inner wheel-well arch cutout
    const segs = 12;
    for (let i = 0; i <= segs; i++) {
      const a = -0.1 + ((Math.PI + 0.2) * i) / segs;
      s.lineTo(Math.cos(a) * innerR, Math.sin(a) * innerR);
    }
    s.closePath();

    const g = new THREE.ExtrudeGeometry(s, {
      steps: 1,
      depth: flareWidth,
      curveSegments: 10,
      bevelEnabled: true,
      bevelSize: 0.012,
      bevelThickness: 0.018,
      bevelSegments: 2
    });
    g.translate(0, 0, -flareWidth / 2);
    g.rotateY(Math.PI / 2);
    g.computeVertexNormals();
    return g;
  });
}

/**
 * Sweeping integrated Porsche 911 front fender crest barrel — rises from the sloped bumper nose,
 * forms the smooth curved headlamp ridge along each side of the sunken bonnet, and blends into the A-pillar.
 */
function createPorscheFenderCrestGeom(
  L: number,
  H: number,
  crestWidth: number
): THREE.ExtrudeGeometry {
  const key = `pcrest|${L.toFixed(3)}|${H.toFixed(3)}|${crestWidth.toFixed(3)}`;
  return getCachedGeom(key, () => {
    const half = L / 2;
    const s = new THREE.Shape();
    s.moveTo(half * 0.12, H * 0.34);
    s.quadraticCurveTo(half * 0.45, H * 0.47, half * 0.78, H * 0.44);
    s.quadraticCurveTo(half * 0.94, H * 0.36, half * 0.97, 0.18);
    s.lineTo(half * 0.93, 0.11);
    s.quadraticCurveTo(half * 0.52, H * 0.25, half * 0.12, H * 0.26);
    s.closePath();

    const g = new THREE.ExtrudeGeometry(s, {
      steps: 1,
      depth: crestWidth,
      curveSegments: 16,
      bevelEnabled: true,
      bevelSize: 0.032,
      bevelThickness: 0.055,
      bevelSegments: 3
    });
    g.translate(0, 0, -crestWidth / 2);
    g.rotateY(-Math.PI / 2);
    g.computeVertexNormals();
    return g;
  });
}

/**
 * Compound-curved wide rear hip haunch bolster for Porsche 911 Turbo/GT3 RS hourglass stance.
 */
function createPorscheRearHipGeom(
  L: number,
  H: number,
  hipThickness: number
): THREE.ExtrudeGeometry {
  const key = `phip|${L.toFixed(3)}|${H.toFixed(3)}|${hipThickness.toFixed(3)}`;
  return getCachedGeom(key, () => {
    const half = L / 2;
    const s = new THREE.Shape();
    s.moveTo(-half * 0.94, 0.14);
    s.quadraticCurveTo(-half * 0.96, H * 0.44, -half * 0.60, H * 0.52);
    s.quadraticCurveTo(-half * 0.22, H * 0.52, -half * 0.02, H * 0.40);
    s.lineTo(-half * 0.04, 0.14);
    s.closePath();

    const g = new THREE.ExtrudeGeometry(s, {
      steps: 1,
      depth: hipThickness,
      curveSegments: 16,
      bevelEnabled: true,
      bevelSize: 0.04,
      bevelThickness: 0.065,
      bevelSegments: 3
    });
    g.translate(0, 0, -hipThickness / 2);
    g.rotateY(-Math.PI / 2);
    g.computeVertexNormals();
    return g;
  });
}

function createCurvedFrontSplitterGeom(
  width: number,
  depth: number,
  noseCurve: number,
  thickness: number = 0.045
): THREE.ExtrudeGeometry {
  const key = `splitter|${width.toFixed(3)}|${depth.toFixed(3)}|${noseCurve.toFixed(3)}|${thickness.toFixed(3)}`;
  return getCachedGeom(key, () => {
    const halfW = width / 2;
    const shape = new THREE.Shape();
    shape.moveTo(-halfW, -depth * 0.38);
    shape.quadraticCurveTo(-halfW * 0.55, depth * 0.55, 0, depth * (0.65 + noseCurve));
    shape.quadraticCurveTo(halfW * 0.55, depth * 0.55, halfW, -depth * 0.38);
    shape.lineTo(halfW * 0.94, -depth * 0.52);
    shape.quadraticCurveTo(0, -depth * 0.15, -halfW * 0.94, -depth * 0.52);
    shape.closePath();

    const geom = new THREE.ExtrudeGeometry(shape, {
      steps: 1,
      depth: thickness,
      curveSegments: 14,
      bevelEnabled: true,
      bevelSize: 0.011,
      bevelThickness: 0.011,
      bevelSegments: 2
    });
    geom.rotateX(Math.PI / 2);
    geom.computeVertexNormals();
    return geom;
  });
}

function createCurvedAirfoilWingGeom(
  wingSpan: number,
  chord: number,
  camber: number = 0.055
): THREE.ExtrudeGeometry {
  const key = `wing|${wingSpan.toFixed(3)}|${chord.toFixed(3)}|${camber.toFixed(3)}`;
  return getCachedGeom(key, () => {
    const halfC = chord / 2;
    const profile = new THREE.Shape();
    profile.moveTo(halfC, 0);
    profile.bezierCurveTo(halfC * 0.4, camber, -halfC * 0.4, camber * 0.85, -halfC, camber * 0.35);
    profile.bezierCurveTo(-halfC * 0.4, camber * 0.15, halfC * 0.35, -0.015, halfC, 0);
    profile.closePath();

    const geom = new THREE.ExtrudeGeometry(profile, {
      steps: 1,
      depth: wingSpan,
      curveSegments: 14,
      bevelEnabled: true,
      bevelSize: 0.011,
      bevelThickness: 0.014,
      bevelSegments: 2
    });
    geom.translate(0, 0, -wingSpan / 2);
    geom.rotateY(-Math.PI / 2);
    geom.computeVertexNormals();
    return geom;
  });
}

function createCurvedSwanPylonGeom(): THREE.ExtrudeGeometry {
  return getCachedGeom("swan_pylon_v1", () => {
    const s = new THREE.Shape();
    s.moveTo(-0.04, 0);
    s.bezierCurveTo(-0.08, 0.24, -0.02, 0.4, 0.14, 0.44);
    s.quadraticCurveTo(0.2, 0.45, 0.18, 0.38);
    s.bezierCurveTo(0.06, 0.34, 0.01, 0.2, 0.04, 0);
    s.closePath();

    const g = new THREE.ExtrudeGeometry(s, {
      steps: 1,
      depth: 0.036,
      curveSegments: 12,
      bevelEnabled: true,
      bevelSize: 0.006,
      bevelThickness: 0.006,
      bevelSegments: 2
    });
    g.translate(0, 0, -0.018);
    g.rotateY(-Math.PI / 2);
    g.computeVertexNormals();
    return g;
  });
}

function createCurvedHoodSkinGeom(
  hoodPoints: Array<[number, number]>,
  hoodWidth: number,
  thickness: number = 0.035,
  boxy: boolean = false
): THREE.ExtrudeGeometry {
  const key = `hood|${boxy ? "b" : "c"}|${hoodWidth.toFixed(3)}|${thickness.toFixed(3)}|${hoodPoints
    .map(([z, y]) => `${z.toFixed(2)},${y.toFixed(2)}`)
    .join(";")}`;

  return getCachedGeom(key, () => {
    const sorted = [...hoodPoints].sort((a, b) => a[0] - b[0]); // tail -> nose
    const shape = new THREE.Shape();
    shape.moveTo(sorted[0][0], sorted[0][1] - 0.01);
    if (boxy) {
      sorted.slice(1).forEach(([z, y]) => shape.lineTo(z, y + thickness));
      const last = sorted[sorted.length - 1];
      shape.lineTo(last[0], last[1] - 0.015);
      [...sorted].reverse().slice(1).forEach(([z, y]) => shape.lineTo(z, y - 0.01));
    } else {
      shape.splineThru(sorted.slice(1).map(([z, y]) => new THREE.Vector2(z, y + thickness)));
      const last = sorted[sorted.length - 1];
      shape.lineTo(last[0], last[1] - 0.015);
      shape.splineThru([...sorted].reverse().slice(1).map(([z, y]) => new THREE.Vector2(z, y - 0.01)));
    }
    shape.closePath();

    const innerW = Math.max(0.1, hoodWidth - 0.04);
    const g = new THREE.ExtrudeGeometry(shape, {
      steps: 1,
      depth: innerW,
      curveSegments: boxy ? 4 : 14,
      bevelEnabled: true,
      bevelSize: 0.012,
      bevelThickness: 0.018,
      bevelSegments: 2
    });
    g.translate(0, 0, -innerW / 2);
    g.rotateY(-Math.PI / 2);
    g.computeVertexNormals();
    return g;
  });
}

// ============================================================================
// PER-VEHICLE SILHOUETTE & FITMENT ENVELOPE DEFINITIONS
// ============================================================================
interface FitmentEnvelope {
  noseTaperWidth: number;
  midFlankScale: number;
  rearTaperWidth: number;
  fenderOutX: number;
  noseLipY: number;
  noseFaceY: number;
  noseFacePitch: number;
  headlightY: number;
  headlightZ: number;
  tailFasciaY: number;
  trunkMidZ: number;
  trunkLen: number;
}

interface SilhouetteProfile {
  bodyPoints: Array<[number, number]>;
  cabinPoints: Array<[number, number]>;
  upperSurfacePoints: Array<[number, number]>;
  hoodSpanPoints: Array<[number, number]>;
  bodyBevel: number;
  bodyBevelThickness: number;
  cabinWidthScale: number;
  noseZ: number;
  tailZ: number;
  deckY: number;
  hoodZ: number;
  hoodY: number;
  hoodPitch: number;
  roofY: number;
  roofZ: number;
  profileStyle: ProfileStyle;
  faceted: boolean;
  envelope: FitmentEnvelope;
}

function buildArchetypeSilhouette(
  archetype: CarArchetype,
  isValkyrie: boolean,
  L: number,
  H: number
): SilhouetteProfile {
  const half = L / 2;

  const finalize = (
    bodyPoints: Array<[number, number]>,
    cabinPoints: Array<[number, number]>,
    upperSurfacePoints: Array<[number, number]>,
    hoodSpanPoints: Array<[number, number]>,
    cfg: {
      bodyBevel: number;
      bodyBevelThickness: number;
      cabinWidthScale: number;
      deckY: number;
      hoodZ: number;
      roofY: number;
      roofZ: number;
      profileStyle?: ProfileStyle;
      envelope: FitmentEnvelope;
    }
  ): SilhouetteProfile => {
    const hoodSample = sampleProfileSurface(upperSurfacePoints, cfg.hoodZ);
    const style = cfg.profileStyle || "curvy";
    return {
      bodyPoints,
      cabinPoints,
      upperSurfacePoints,
      hoodSpanPoints,
      bodyBevel: cfg.bodyBevel,
      bodyBevelThickness: cfg.bodyBevelThickness,
      cabinWidthScale: cfg.cabinWidthScale,
      noseZ: half,
      tailZ: -half,
      deckY: cfg.deckY,
      hoodZ: cfg.hoodZ,
      hoodY: hoodSample.y,
      hoodPitch: hoodSample.pitch,
      roofY: cfg.roofY,
      roofZ: cfg.roofZ,
      profileStyle: style,
      faceted: style !== "curvy",
      envelope: cfg.envelope
    };
  };

  if (isValkyrie) {
    const upper: Array<[number, number]> = [
      [half * 0.99, 0.16],
      [half * 0.80, H * 0.43],
      [half * 0.56, H * 0.39],
      [half * 0.28, H * 0.37],
      [-half * 0.30, H * 0.44],
      [-half * 0.90, H * 0.42]
    ];
    return finalize(
      [[-half * 0.98, 0.035], [half * 0.97, 0.028], ...upper, [-half, 0.23]],
      [[-half * 0.38, H * 0.37], [half * 0.44, H * 0.34], [half * 0.12, H * 0.89], [-half * 0.24, H * 0.85]],
      upper,
      [[half * 0.90, H * 0.28], [half * 0.72, H * 0.41], [half * 0.52, H * 0.39], [half * 0.34, H * 0.37]],
      {
        bodyBevel: 0.06,
        bodyBevelThickness: 0.105,
        cabinWidthScale: 0.60,
        deckY: H * 0.42,
        hoodZ: half * 0.62,
        roofY: H * 0.87,
        roofZ: -half * 0.04,
        envelope: {
          noseTaperWidth: 0.82,
          midFlankScale: 0.98,
          rearTaperWidth: 0.88,
          fenderOutX: 0.06,
          noseLipY: 0.025,
          noseFaceY: 0.11,
          noseFacePitch: -0.25,
          headlightY: H * 0.26,
          headlightZ: half * 0.91,
          tailFasciaY: H * 0.31,
          trunkMidZ: -half * 0.74,
          trunkLen: L * 0.15
        }
      }
    );
  }

  switch (archetype) {
    case "italian_super": {
      const upper: Array<[number, number]> = [
        [half * 0.99, 0.14],
        [half * 0.76, H * 0.34],
        [half * 0.50, H * 0.39],
        [half * 0.24, H * 0.42],
        [-half * 0.36, H * 0.50],
        [-half * 0.94, H * 0.46]
      ];
      return finalize(
        [[-half * 0.98, 0.04], [half * 0.98, 0.03], ...upper, [-half, 0.20]],
        [[-half * 0.38, H * 0.42], [half * 0.45, H * 0.37], [half * 0.08, H * 0.87], [-half * 0.28, H * 0.83]],
        upper,
        [[half * 0.90, H * 0.22], [half * 0.68, H * 0.35], [half * 0.42, H * 0.40], [half * 0.28, H * 0.42]],
        {
          bodyBevel: 0.058,
          bodyBevelThickness: 0.105,
          cabinWidthScale: 0.74,
          deckY: H * 0.47,
          hoodZ: half * 0.60,
          roofY: H * 0.86,
          roofZ: -half * 0.08,
          envelope: {
            noseTaperWidth: 0.78,
            midFlankScale: 0.99,
            rearTaperWidth: 0.88,
            fenderOutX: 0.055,
            noseLipY: 0.025,
            noseFaceY: 0.095,
            noseFacePitch: -0.28,
            headlightY: H * 0.23,
            headlightZ: half * 0.92,
            tailFasciaY: H * 0.35,
            trunkMidZ: -half * 0.72,
            trunkLen: L * 0.14
          }
        }
      );
    }

    case "american_muscle": {
      // Classic Boxy Pony / Muscle Coupe: flat horizontal hood, sharp shoulder line, stepped flat trunk
      const upper: Array<[number, number]> = [
        [half * 0.99, 0.29],
        [half * 0.94, H * 0.44],
        [half * 0.26, H * 0.48],
        [-half * 0.36, H * 0.51],
        [-half * 0.56, H * 0.52],
        [-half * 0.98, H * 0.49]
      ];
      return finalize(
        [[-half * 0.98, 0.05], [half * 0.98, 0.05], ...upper, [-half * 0.99, 0.23]],
        [[-half * 0.56, H * 0.48], [half * 0.22, H * 0.47], [-half * 0.03, H * 0.90], [-half * 0.38, H * 0.88]],
        upper,
        [[half * 0.93, H * 0.44], [half * 0.58, H * 0.46], [half * 0.28, H * 0.48]],
        {
          bodyBevel: 0.028,
          bodyBevelThickness: 0.038,
          cabinWidthScale: 0.77,
          deckY: H * 0.50,
          hoodZ: half * 0.60,
          roofY: H * 0.89,
          roofZ: -half * 0.18,
          profileStyle: "boxy",
          envelope: {
            noseTaperWidth: 0.95,
            midFlankScale: 1.0,
            rearTaperWidth: 0.95,
            fenderOutX: 0.065,
            noseLipY: 0.04,
            noseFaceY: H * 0.23,
            noseFacePitch: -0.04,
            headlightY: H * 0.29,
            headlightZ: half * 0.97,
            tailFasciaY: H * 0.36,
            trunkMidZ: -half * 0.77,
            trunkLen: L * 0.18
          }
        }
      );
    }

    case "jdm_tuner": {
      const upper: Array<[number, number]> = [
        [half * 0.99, 0.22],
        [half * 0.80, H * 0.40],
        [half * 0.52, H * 0.43],
        [half * 0.24, H * 0.44],
        [-half * 0.42, H * 0.46],
        [-half * 0.95, H * 0.46]
      ];
      return finalize(
        [[-half * 0.98, 0.04], [half * 0.97, 0.04], ...upper, [-half, 0.22]],
        [[-half * 0.58, H * 0.43], [half * 0.32, H * 0.42], [half * 0.04, H * 0.88], [-half * 0.35, H * 0.86]],
        upper,
        [[half * 0.86, H * 0.35], [half * 0.60, H * 0.42], [half * 0.30, H * 0.44]],
        {
          bodyBevel: 0.055,
          bodyBevelThickness: 0.095,
          cabinWidthScale: 0.77,
          deckY: H * 0.45,
          hoodZ: half * 0.58,
          roofY: H * 0.87,
          roofZ: -half * 0.14,
          envelope: {
            noseTaperWidth: 0.86,
            midFlankScale: 1.0,
            rearTaperWidth: 0.88,
            fenderOutX: 0.055,
            noseLipY: 0.025,
            noseFaceY: 0.14,
            noseFacePitch: -0.16,
            headlightY: H * 0.26,
            headlightZ: half * 0.93,
            tailFasciaY: H * 0.35,
            trunkMidZ: -half * 0.74,
            trunkLen: L * 0.16
          }
        }
      );
    }

    case "cyber_hyper": {
      const upper: Array<[number, number]> = [
        [half * 0.98, 0.16],
        [half * 0.68, H * 0.34],
        [half * 0.36, H * 0.42],
        [half * 0.05, H * 0.46],
        [-half * 0.54, H * 0.48],
        [-half * 0.98, 0.43]
      ];
      return finalize(
        [[-half * 0.97, 0.03], [half, 0.03], ...upper, [-half * 0.97, 0.16]],
        [[-half * 0.48, H * 0.42], [half * 0.46, H * 0.35], [half * 0.06, H * 0.85], [-half * 0.32, H * 0.83]],
        upper,
        [[half * 0.90, H * 0.22], [half * 0.62, H * 0.35], [half * 0.34, H * 0.41]],
        {
          bodyBevel: 0.05,
          bodyBevelThickness: 0.095,
          cabinWidthScale: 0.73,
          deckY: H * 0.46,
          hoodZ: half * 0.60,
          roofY: H * 0.84,
          roofZ: -half * 0.12,
          envelope: {
            noseTaperWidth: 0.80,
            midFlankScale: 0.99,
            rearTaperWidth: 0.84,
            fenderOutX: 0.05,
            noseLipY: 0.022,
            noseFaceY: 0.11,
            noseFacePitch: -0.22,
            headlightY: 0.18,
            headlightZ: half * 0.94,
            tailFasciaY: H * 0.36,
            trunkMidZ: -half * 0.74,
            trunkLen: L * 0.14
          }
        }
      );
    }

    case "boxer_track": {
      // Compound-Curved Porsche 911 RS Silhouette: low sloped front hood, sculpted curved fender crests,
      // continuous sweeping fastback flyline down into wide curved rear hip haunches
      const upper: Array<[number, number]> = [
        [half * 0.99, 0.15],
        [half * 0.78, H * 0.30],
        [half * 0.46, H * 0.36],
        [half * 0.24, H * 0.41],
        [-half * 0.56, H * 0.50],
        [-half * 0.94, H * 0.41]
      ];
      return finalize(
        [[-half * 0.98, 0.05], [half * 0.96, 0.04], ...upper, [-half, 0.21]],
        [[-half * 0.78, H * 0.44], [half * 0.28, H * 0.40], [half * 0.02, H * 0.91], [-half * 0.26, H * 0.87]],
        upper,
        [[half * 0.88, H * 0.23], [half * 0.62, H * 0.33], [half * 0.32, H * 0.39]],
        {
          bodyBevel: 0.08,
          bodyBevelThickness: 0.135,
          cabinWidthScale: 0.73,
          deckY: H * 0.44,
          hoodZ: half * 0.60,
          roofY: H * 0.90,
          roofZ: -half * 0.10,
          envelope: {
            noseTaperWidth: 0.84,
            midFlankScale: 0.98,
            rearTaperWidth: 0.92,
            fenderOutX: 0.08,
            noseLipY: 0.025,
            noseFaceY: 0.11,
            noseFacePitch: -0.26,
            headlightY: H * 0.31,
            headlightZ: half * 0.78,
            tailFasciaY: H * 0.35,
            trunkMidZ: -half * 0.78,
            trunkLen: L * 0.13
          }
        }
      );
    }

    case "british_gt": {
      const upper: Array<[number, number]> = [
        [half * 0.99, 0.21],
        [half * 0.78, H * 0.42],
        [half * 0.40, H * 0.45],
        [half * 0.08, H * 0.45],
        [-half * 0.46, H * 0.49],
        [-half * 0.95, H * 0.45]
      ];
      return finalize(
        [[-half * 0.98, 0.04], [half * 0.98, 0.04], ...upper, [-half, 0.22]],
        [[-half * 0.66, H * 0.44], [half * 0.12, H * 0.43], [-half * 0.12, H * 0.88], [-half * 0.44, H * 0.84]],
        upper,
        [[half * 0.86, H * 0.37], [half * 0.52, H * 0.44], [half * 0.18, H * 0.45]],
        {
          bodyBevel: 0.065,
          bodyBevelThickness: 0.12,
          cabinWidthScale: 0.75,
          deckY: H * 0.46,
          hoodZ: half * 0.52,
          roofY: H * 0.87,
          roofZ: -half * 0.26,
          envelope: {
            noseTaperWidth: 0.86,
            midFlankScale: 1.0,
            rearTaperWidth: 0.88,
            fenderOutX: 0.055,
            noseLipY: 0.028,
            noseFaceY: 0.145,
            noseFacePitch: -0.18,
            headlightY: H * 0.27,
            headlightZ: half * 0.92,
            tailFasciaY: H * 0.36,
            trunkMidZ: -half * 0.76,
            trunkLen: L * 0.15
          }
        }
      );
    }

    case "outlaw_dragster": {
      const upper: Array<[number, number]> = [
        [half * 0.99, 0.16],
        [half * 0.72, H * 0.34],
        [half * 0.36, H * 0.41],
        [half * 0.14, H * 0.45],
        [-half * 0.50, H * 0.54],
        [-half * 0.96, H * 0.53]
      ];
      return finalize(
        [[-half * 0.98, 0.08], [half * 0.98, 0.03], ...upper, [-half, 0.26]],
        [[-half * 0.58, H * 0.49], [half * 0.18, H * 0.42], [-half * 0.08, H * 0.89], [-half * 0.42, H * 0.88]],
        upper,
        [[half * 0.86, H * 0.26], [half * 0.54, H * 0.37], [half * 0.22, H * 0.43]],
        {
          bodyBevel: 0.048,
          bodyBevelThickness: 0.09,
          cabinWidthScale: 0.74,
          deckY: H * 0.53,
          hoodZ: half * 0.54,
          roofY: H * 0.88,
          roofZ: -half * 0.24,
          envelope: {
            noseTaperWidth: 0.84,
            midFlankScale: 1.0,
            rearTaperWidth: 0.90,
            fenderOutX: 0.055,
            noseLipY: 0.024,
            noseFaceY: 0.11,
            noseFacePitch: -0.22,
            headlightY: H * 0.24,
            headlightZ: half * 0.92,
            tailFasciaY: H * 0.41,
            trunkMidZ: -half * 0.75,
            trunkLen: L * 0.17
          }
        }
      );
    }

    case "stealth_fighter": {
      const upper: Array<[number, number]> = [
        [half * 0.92, 0.19],
        [half * 0.50, H * 0.37],
        [half * 0.05, H * 0.44],
        [-half * 0.58, H * 0.47],
        [-half, 0.40]
      ];
      return finalize(
        [[-half, 0.04], [half, 0.04], ...upper, [-half * 0.96, 0.17]],
        [[-half * 0.46, H * 0.41], [half * 0.42, H * 0.36], [half * 0.06, H * 0.83], [-half * 0.30, H * 0.81]],
        upper,
        [[half * 0.84, H * 0.24], [half * 0.54, H * 0.36], [half * 0.24, H * 0.41]],
        {
          bodyBevel: 0.0,
          bodyBevelThickness: 0.0,
          cabinWidthScale: 0.72,
          deckY: H * 0.45,
          hoodZ: half * 0.58,
          roofY: H * 0.82,
          roofZ: -half * 0.12,
          profileStyle: "stealth",
          envelope: {
            noseTaperWidth: 0.86,
            midFlankScale: 1.0,
            rearTaperWidth: 0.88,
            fenderOutX: 0.02,
            noseLipY: 0.03,
            noseFaceY: 0.12,
            noseFacePitch: -0.20,
            headlightY: H * 0.22,
            headlightZ: half * 0.93,
            tailFasciaY: H * 0.34,
            trunkMidZ: -half * 0.74,
            trunkLen: L * 0.15
          }
        }
      );
    }

    case "vintage_speedster": {
      const upper: Array<[number, number]> = [
        [half * 0.99, 0.24],
        [half * 0.76, H * 0.45],
        [half * 0.40, H * 0.46],
        [half * 0.04, H * 0.45],
        [-half * 0.48, H * 0.47],
        [-half * 0.94, H * 0.40]
      ];
      return finalize(
        [[-half * 0.98, 0.08], [half * 0.96, 0.07], ...upper, [-half, 0.24]],
        [[-half * 0.36, H * 0.43], [half * 0.10, H * 0.43], [-half * 0.02, H * 0.74], [-half * 0.20, H * 0.71]],
        upper,
        [[half * 0.86, H * 0.40], [half * 0.54, H * 0.46], [half * 0.18, H * 0.45]],
        {
          bodyBevel: 0.085,
          bodyBevelThickness: 0.145,
          cabinWidthScale: 0.70,
          deckY: H * 0.45,
          hoodZ: half * 0.52,
          roofY: H * 0.73,
          roofZ: -half * 0.12,
          envelope: {
            noseTaperWidth: 0.80,
            midFlankScale: 0.98,
            rearTaperWidth: 0.78,
            fenderOutX: 0.06,
            noseLipY: 0.06,
            noseFaceY: 0.16,
            noseFacePitch: -0.12,
            headlightY: H * 0.31,
            headlightZ: half * 0.82,
            tailFasciaY: H * 0.34,
            trunkMidZ: -half * 0.72,
            trunkLen: L * 0.14
          }
        }
      );
    }

    case "luxury_hyper": {
      const upper: Array<[number, number]> = [
        [half * 0.99, 0.16],
        [half * 0.76, H * 0.37],
        [half * 0.42, H * 0.42],
        [half * 0.20, H * 0.44],
        [-half * 0.42, H * 0.47],
        [-half * 0.96, H * 0.37]
      ];
      return finalize(
        [[-half * 0.98, 0.04], [half * 0.97, 0.03], ...upper, [-half, 0.18]],
        [[-half * 0.48, H * 0.42], [half * 0.40, H * 0.38], [half * 0.08, H * 0.86], [-half * 0.28, H * 0.84]],
        upper,
        [[half * 0.86, H * 0.31], [half * 0.58, H * 0.40], [half * 0.30, H * 0.43]],
        {
          bodyBevel: 0.065,
          bodyBevelThickness: 0.12,
          cabinWidthScale: 0.74,
          deckY: H * 0.44,
          hoodZ: half * 0.58,
          roofY: H * 0.85,
          roofZ: -half * 0.10,
          envelope: {
            noseTaperWidth: 0.82,
            midFlankScale: 0.99,
            rearTaperWidth: 0.76,
            fenderOutX: 0.055,
            noseLipY: 0.025,
            noseFaceY: 0.12,
            noseFacePitch: -0.22,
            headlightY: H * 0.25,
            headlightZ: half * 0.92,
            tailFasciaY: H * 0.31,
            trunkMidZ: -half * 0.74,
            trunkLen: L * 0.14
          }
        }
      );
    }

    case "scion_tuner": {
      const upper: Array<[number, number]> = [
        [half * 0.98, 0.22],
        [half * 0.76, H * 0.42],
        [half * 0.44, H * 0.45],
        [half * 0.14, H * 0.46],
        [-half * 0.46, H * 0.50],
        [-half * 0.94, H * 0.48]
      ];
      return finalize(
        [[-half * 0.97, 0.05], [half * 0.97, 0.04], ...upper, [-half, 0.23]],
        [[-half * 0.70, H * 0.46], [half * 0.24, H * 0.43], [-half * 0.04, H * 0.89], [-half * 0.42, H * 0.87]],
        upper,
        [[half * 0.84, H * 0.36], [half * 0.56, H * 0.44], [half * 0.26, H * 0.45]],
        {
          bodyBevel: 0.055,
          bodyBevelThickness: 0.10,
          cabinWidthScale: 0.78,
          deckY: H * 0.49,
          hoodZ: half * 0.56,
          roofY: H * 0.88,
          roofZ: -half * 0.20,
          envelope: {
            noseTaperWidth: 0.88,
            midFlankScale: 1.0,
            rearTaperWidth: 0.90,
            fenderOutX: 0.06,
            noseLipY: 0.03,
            noseFaceY: 0.14,
            noseFacePitch: -0.15,
            headlightY: H * 0.28,
            headlightZ: half * 0.92,
            tailFasciaY: H * 0.37,
            trunkMidZ: -half * 0.76,
            trunkLen: L * 0.14
          }
        }
      );
    }

    case "bmw_gt": {
      // Classic Older Boxy BMW 3-Box Motorsport Coupe (E30 M3 / Classic DTM Box-Flare DNA):
      // Near-vertical twin-kidney front header, flat horizontal hood, upright Hofmeister-kink cabin, flat stepped rear deck
      const upper: Array<[number, number]> = [
        [half * 0.99, 0.27],
        [half * 0.95, H * 0.44],
        [half * 0.20, H * 0.47],
        [-half * 0.34, H * 0.49],
        [-half * 0.56, H * 0.50],
        [-half * 0.98, H * 0.47]
      ];
      return finalize(
        [[-half * 0.98, 0.05], [half * 0.98, 0.05], ...upper, [-half * 0.99, 0.22]],
        [[-half * 0.54, H * 0.47], [half * 0.18, H * 0.46], [-half * 0.04, H * 0.92], [-half * 0.42, H * 0.90]],
        upper,
        [[half * 0.94, H * 0.44], [half * 0.58, H * 0.46], [half * 0.22, H * 0.47]],
        {
          bodyBevel: 0.024,
          bodyBevelThickness: 0.032,
          cabinWidthScale: 0.78,
          deckY: H * 0.48,
          hoodZ: half * 0.58,
          roofY: H * 0.91,
          roofZ: -half * 0.22,
          profileStyle: "boxy",
          envelope: {
            noseTaperWidth: 0.96,
            midFlankScale: 1.0,
            rearTaperWidth: 0.96,
            fenderOutX: 0.072,
            noseLipY: 0.038,
            noseFaceY: H * 0.24,
            noseFacePitch: -0.04,
            headlightY: H * 0.31,
            headlightZ: half * 0.98,
            tailFasciaY: H * 0.35,
            trunkMidZ: -half * 0.77,
            trunkLen: L * 0.19
          }
        }
      );
    }

    case "ferrari_berlinetta": {
      const upper: Array<[number, number]> = [
        [half * 0.99, 0.13],
        [half * 0.74, H * 0.34],
        [half * 0.48, H * 0.39],
        [half * 0.24, H * 0.42],
        [-half * 0.38, H * 0.49],
        [-half * 0.95, H * 0.46]
      ];
      return finalize(
        [[-half * 0.98, 0.04], [half * 0.99, 0.03], ...upper, [-half, 0.20]],
        [[-half * 0.36, H * 0.42], [half * 0.48, H * 0.36], [half * 0.10, H * 0.86], [-half * 0.26, H * 0.82]],
        upper,
        [[half * 0.88, H * 0.22], [half * 0.64, H * 0.36], [half * 0.36, H * 0.41]],
        {
          bodyBevel: 0.058,
          bodyBevelThickness: 0.105,
          cabinWidthScale: 0.74,
          deckY: H * 0.47,
          hoodZ: half * 0.60,
          roofY: H * 0.85,
          roofZ: -half * 0.06,
          envelope: {
            noseTaperWidth: 0.77,
            midFlankScale: 0.99,
            rearTaperWidth: 0.88,
            fenderOutX: 0.055,
            noseLipY: 0.025,
            noseFaceY: 0.095,
            noseFacePitch: -0.28,
            headlightY: H * 0.23,
            headlightZ: half * 0.92,
            tailFasciaY: H * 0.36,
            trunkMidZ: -half * 0.72,
            trunkLen: L * 0.14
          }
        }
      );
    }

    case "nissan_gtr": {
      // Skyline GT-R (R34 / R35 Box-Flared Coupe): tall boxy shoulder line, upright nose, crisp trunk step
      const upper: Array<[number, number]> = [
        [half * 0.99, 0.26],
        [half * 0.93, H * 0.43],
        [half * 0.24, H * 0.46],
        [-half * 0.38, H * 0.49],
        [-half * 0.56, H * 0.50],
        [-half * 0.98, H * 0.48]
      ];
      return finalize(
        [[-half * 0.98, 0.045], [half * 0.98, 0.045], ...upper, [-half * 0.99, 0.22]],
        [[-half * 0.56, H * 0.47], [half * 0.24, H * 0.45], [-half * 0.02, H * 0.91], [-half * 0.38, H * 0.88]],
        upper,
        [[half * 0.92, H * 0.43], [half * 0.58, H * 0.45], [half * 0.26, H * 0.46]],
        {
          bodyBevel: 0.026,
          bodyBevelThickness: 0.036,
          cabinWidthScale: 0.78,
          deckY: H * 0.49,
          hoodZ: half * 0.58,
          roofY: H * 0.90,
          roofZ: -half * 0.18,
          profileStyle: "boxy",
          envelope: {
            noseTaperWidth: 0.95,
            midFlankScale: 1.0,
            rearTaperWidth: 0.96,
            fenderOutX: 0.068,
            noseLipY: 0.036,
            noseFaceY: H * 0.22,
            noseFacePitch: -0.05,
            headlightY: H * 0.30,
            headlightZ: half * 0.97,
            tailFasciaY: H * 0.37,
            trunkMidZ: -half * 0.77,
            trunkLen: L * 0.18
          }
        }
      );
    }

    case "truck_sport": {
      // Caliber Detroit Street-Muscle Sport Pickup: Lowered stance, muscular chiseled hood, upright single/extended cab, open pickup bed behind cab
      const upper: Array<[number, number]> = [
        [half * 0.99, H * 0.34],
        [half * 0.95, H * 0.50],
        [half * 0.44, H * 0.54],
        [-half * 0.08, H * 0.55],
        [-half * 0.14, H * 0.34],
        [-half * 0.96, H * 0.34]
      ];
      const surfacePts: Array<[number, number]> = [
        [half * 0.99, H * 0.34],
        [half * 0.95, H * 0.50],
        [half * 0.44, H * 0.54],
        [-half * 0.08, H * 0.55],
        [-half * 0.97, H * 0.55]
      ];
      return finalize(
        [[-half * 0.98, 0.055], [half * 0.98, 0.05], ...upper, [-half * 0.98, 0.22]],
        [[-half * 0.10, H * 0.52], [half * 0.44, H * 0.51], [half * 0.16, H * 0.96], [-half * 0.07, H * 0.96]],
        surfacePts,
        [[half * 0.94, H * 0.49], [half * 0.68, H * 0.52], [half * 0.45, H * 0.54]],
        {
          bodyBevel: 0.026,
          bodyBevelThickness: 0.036,
          cabinWidthScale: 0.79,
          deckY: H * 0.55,
          hoodZ: half * 0.70,
          roofY: H * 0.95,
          roofZ: half * 0.045,
          profileStyle: "boxy",
          envelope: {
            noseTaperWidth: 0.96,
            midFlankScale: 1.0,
            rearTaperWidth: 0.96,
            fenderOutX: 0.075,
            noseLipY: 0.04,
            noseFaceY: H * 0.27,
            noseFacePitch: -0.02,
            headlightY: H * 0.36,
            headlightZ: half * 0.985,
            tailFasciaY: H * 0.36,
            trunkMidZ: -half * 0.54,
            trunkLen: L * 0.38
          }
        }
      );
    }

    case "truck_trophy": {
      // Hellion Baja Trophy 4x4 Utility Pickup: High desert clearance, short stub nose, upright cab, open bed with Baja chase/spare
      const upper: Array<[number, number]> = [
        [half * 0.98, H * 0.35],
        [half * 0.93, H * 0.51],
        [half * 0.45, H * 0.54],
        [-half * 0.08, H * 0.55],
        [-half * 0.14, H * 0.35],
        [-half * 0.96, H * 0.35]
      ];
      const surfacePts: Array<[number, number]> = [
        [half * 0.98, H * 0.35],
        [half * 0.93, H * 0.51],
        [half * 0.45, H * 0.54],
        [-half * 0.08, H * 0.55],
        [-half * 0.96, H * 0.54]
      ];
      return finalize(
        [[-half * 0.97, 0.10], [half * 0.97, 0.11], ...upper, [-half * 0.97, 0.25]],
        [[-half * 0.10, H * 0.52], [half * 0.45, H * 0.51], [half * 0.16, H * 0.96], [-half * 0.07, H * 0.96]],
        surfacePts,
        [[half * 0.92, H * 0.50], [half * 0.68, H * 0.53], [half * 0.46, H * 0.54]],
        {
          bodyBevel: 0.028,
          bodyBevelThickness: 0.038,
          cabinWidthScale: 0.78,
          deckY: H * 0.545,
          hoodZ: half * 0.69,
          roofY: H * 0.95,
          roofZ: half * 0.045,
          profileStyle: "boxy",
          envelope: {
            noseTaperWidth: 0.94,
            midFlankScale: 1.0,
            rearTaperWidth: 0.94,
            fenderOutX: 0.095,
            noseLipY: 0.08,
            noseFaceY: H * 0.28,
            noseFacePitch: -0.02,
            headlightY: H * 0.37,
            headlightZ: half * 0.975,
            tailFasciaY: H * 0.38,
            trunkMidZ: -half * 0.54,
            trunkLen: L * 0.38
          }
        }
      );
    }

    case "gt3_prototype":
    default: {
      const upper: Array<[number, number]> = [
        [half * 0.99, 0.19],
        [half * 0.76, H * 0.39],
        [half * 0.46, H * 0.42],
        [half * 0.24, H * 0.44],
        [-half * 0.40, H * 0.47],
        [-half * 0.95, H * 0.46]
      ];
      return finalize(
        [[-half * 0.98, 0.04], [half * 0.98, 0.03], ...upper, [-half, 0.22]],
        [[-half * 0.46, H * 0.42], [half * 0.36, H * 0.39], [half * 0.08, H * 0.88], [-half * 0.28, H * 0.86]],
        upper,
        [[half * 0.86, H * 0.33], [half * 0.56, H * 0.41], [half * 0.28, H * 0.44]],
        {
          bodyBevel: 0.06,
          bodyBevelThickness: 0.11,
          cabinWidthScale: 0.76,
          deckY: H * 0.46,
          hoodZ: half * 0.58,
          roofY: H * 0.87,
          roofZ: -half * 0.10,
          envelope: {
            noseTaperWidth: 0.86,
            midFlankScale: 0.99,
            rearTaperWidth: 0.90,
            fenderOutX: 0.055,
            noseLipY: 0.028,
            noseFaceY: 0.135,
            noseFacePitch: -0.18,
            headlightY: H * 0.26,
            headlightZ: half * 0.92,
            tailFasciaY: H * 0.36,
            trunkMidZ: -half * 0.74,
            trunkLen: L * 0.16
          }
        }
      );
    }
  }
}

// ============================================================================
// MAIN VEHICLE FACTORY
// ============================================================================
export function create3DVehicleMesh(
  vehicle: Omit<Partial<Vehicle>, "cosmetics" | "parts"> & { cosmetics?: Partial<VehicleCosmetics>; parts?: Partial<VehicleParts> },
  options?: { disablePointLights?: boolean }
): Car3DMeshGroup {
  const group = new THREE.Group() as Car3DMeshGroup;

  const mfg = vehicle.manufacturer || "Kestrel Motorsport";
  const model = vehicle.model || "Kestrel 667 GT2";
  const archetype: CarArchetype = resolveCarArchetype(mfg, model);
  const mfgLow = mfg.toLowerCase();
  const isValkyrie = mfgLow.includes("echelon") || mfgLow.includes("halcyon") || mfgLow.includes("valkyrie");
  const specIds = vehicle.specializedPartIds || [];

  const cosmetics = createDefaultCosmetics(vehicle.cosmetics || {});
  const parts = vehicle.parts;

  const paintColorHex = cosmetics.paintColor || "#00f0ff";
  const underglowHex =
    cosmetics.underglow && cosmetics.underglow !== "off"
      ? cosmetics.underglow === "rainbow"
        ? "#00f0ff"
        : cosmetics.underglow
      : null;
  const spoilerType = cosmetics.spoiler || "GT Wing";
  const rimColorHex =
    cosmetics.outerRimColor && cosmetics.outerRimColor !== "Same as Rim"
      ? cosmetics.outerRimColor
      : "#e2e8f0";
  const caliperHex = cosmetics.caliperColor || "#ef4444";

  // Archetype-specific dimensional proportions
  let carLength = 4.45;
  let carWidth = 2.02;
  let carHeight = 1.08;
  let wheelRadius = 0.36;
  let wheelWidth = 0.26;
  let wheelbase = 2.66;
  const trackWidth = 1.74;

  switch (archetype) {
    case "cyber_hyper":
      carLength = 4.82;
      carWidth = 2.12;
      carHeight = 1.02;
      wheelbase = 2.92;
      break;
    case "outlaw_dragster":
      carLength = 4.72;
      carWidth = 2.06;
      carHeight = 1.18;
      wheelbase = 2.78;
      break;
    case "american_muscle":
      carLength = 4.66;
      carWidth = 2.02;
      carHeight = 1.24;
      wheelbase = 2.74;
      break;
    case "truck_sport":
      carLength = 5.05;
      carWidth = 2.08;
      carHeight = 1.44;
      wheelRadius = 0.40;
      wheelWidth = 0.29;
      wheelbase = 3.06;
      break;
    case "truck_trophy":
      carLength = 5.20;
      carWidth = 2.20;
      carHeight = 1.62;
      wheelRadius = 0.48;
      wheelWidth = 0.34;
      wheelbase = 3.16;
      break;
    case "jdm_tuner":
      carLength = 4.36;
      carWidth = 1.98;
      carHeight = 1.12;
      wheelbase = 2.62;
      break;
    case "boxer_track":
      carLength = 4.26;
      carWidth = 2.04;
      carHeight = 1.18;
      wheelbase = 2.50;
      break;
    case "italian_super":
      carLength = 4.54;
      carWidth = 2.12;
      carHeight = 1.03;
      wheelbase = 2.70;
      break;
    case "british_gt":
      carLength = 4.58;
      carWidth = 2.04;
      carHeight = 1.12;
      wheelbase = 2.76;
      break;
    case "stealth_fighter":
      carLength = 4.76;
      carWidth = 2.14;
      carHeight = 1.04;
      wheelbase = 2.84;
      break;
    case "vintage_speedster":
      carLength = 4.32;
      carWidth = 1.90;
      carHeight = 1.04;
      wheelbase = 2.54;
      break;
    case "luxury_hyper":
      carLength = 4.86;
      carWidth = 2.08;
      carHeight = 1.04;
      wheelbase = 2.90;
      break;
    case "scion_tuner":
      carLength = 4.18;
      carWidth = 2.02;
      carHeight = 1.15;
      wheelbase = 2.54;
      break;
    case "bmw_gt":
      carLength = 4.56;
      carWidth = 2.00;
      carHeight = 1.22;
      wheelbase = 2.74;
      break;
    case "ferrari_berlinetta":
      carLength = 4.56;
      carWidth = 2.12;
      carHeight = 1.02;
      wheelbase = 2.70;
      break;
    case "nissan_gtr":
      carLength = 4.58;
      carWidth = 2.04;
      carHeight = 1.22;
      wheelbase = 2.74;
      break;
    default:
      if (isValkyrie) {
        carLength = 4.84;
        carWidth = 2.12;
        carHeight = 1.00;
        wheelbase = 2.94;
      }
      break;
  }

  const isTruck = archetype === "truck_sport" || archetype === "truck_trophy";
  const isTrophyTruck = archetype === "truck_trophy";

  // Apply tire width stagger
  const twStr = (cosmetics.tireWidth || "").toLowerCase();
  const widthScale = twStr.includes("355") ? 1.32 : twStr.includes("335") ? 1.2 : twStr.includes("305") ? 1.1 : 1.0;
  const frontWheelWidth = archetype === "outlaw_dragster" ? wheelWidth * 0.78 : isTrophyTruck ? wheelWidth * 1.12 : wheelWidth * (widthScale > 1.15 ? 1.08 : widthScale);
  const rearWheelWidth = archetype === "outlaw_dragster" ? wheelWidth * 1.48 : isTrophyTruck ? wheelWidth * 1.18 : wheelWidth * widthScale;

  // Suspension stance drop based on upgrade tier
  const suspTier = (parts?.suspension || "Stock").toLowerCase();
  const rideDrop =
    suspTier === "exotic" ? 0.08 :
    suspTier === "race" ? 0.06 :
    suspTier === "sport" ? 0.04 :
    suspTier === "street" ? 0.02 : 0;

  // 1. PBR Clearcoat Materials
  const paintMaterial = new THREE.MeshPhysicalMaterial({ color: new THREE.Color(paintColorHex) });
  applyPaintFinishProps(paintMaterial, paintColorHex, cosmetics.paintFinish || "metallic");

  const carbonMaterial = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(0x111622),
    roughness: 0.38,
    metalness: 0.52,
    clearcoat: 0.65,
    clearcoatRoughness: 0.18
  });

  const matteDarkMaterial = new THREE.MeshStandardMaterial({
    color: new THREE.Color(0x090b10),
    roughness: 0.82,
    metalness: 0.25
  });

  const glassSpec = getGlassStyle(cosmetics.tint || "Limo Black 5%");
  const hasRollCage = Boolean(cosmetics.rollCage && cosmetics.rollCage !== "None");
  const glassMaterial = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(glassSpec.color),
    roughness: 0.06,
    metalness: 0.9,
    clearcoat: 1.0,
    transparent: true,
    opacity: hasRollCage ? Math.min(glassSpec.opacity, 0.7) : glassSpec.opacity
  });

  const rubberMaterial = new THREE.MeshStandardMaterial({
    color: new THREE.Color(0x171920),
    roughness: 0.88,
    metalness: 0.08
  });

  const rimSpokeMaterial = new THREE.MeshStandardMaterial({
    color: new THREE.Color(
      cosmetics.rimStyle?.toLowerCase().includes("white")
        ? "#f8fafc"
        : cosmetics.rimStyle?.toLowerCase().includes("carbon")
        ? "#1e293b"
        : "#cbd5e1"
    ),
    roughness: 0.18,
    metalness: cosmetics.rimStyle?.toLowerCase().includes("white") ? 0.35 : 0.92
  });

  const rimLipMaterial = new THREE.MeshStandardMaterial({
    color: new THREE.Color(rimColorHex),
    roughness: 0.16,
    metalness: 0.92
  });

  const caliperMaterial = new THREE.MeshStandardMaterial({
    color: new THREE.Color(caliperHex),
    roughness: 0.28,
    metalness: 0.6
  });

  const chromeMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.95, roughness: 0.12 });

  const bodyBaseY = isTrophyTruck
    ? wheelRadius + 0.04 - rideDrop * 0.25
    : archetype === "truck_sport"
    ? wheelRadius - 0.14 - rideDrop * 0.45
    : wheelRadius - rideDrop;
  const widebodyFront = (cosmetics.bumperFront || "").toLowerCase().includes("wide");
  const widebodySkirts = (cosmetics.sideSkirts || "").toLowerCase().includes("wide");
  const bodyKitStr = (cosmetics.bodyKit || "Stock").toLowerCase();
  const isBodyKitWide =
    bodyKitStr.includes("wide") ||
    bodyKitStr.includes("pandem") ||
    bodyKitStr.includes("gt3") ||
    bodyKitStr.includes("rsr") ||
    bodyKitStr.includes("time-attack") ||
    bodyKitStr.includes("competizione") ||
    bodyKitStr.includes("baja") ||
    bodyKitStr.includes("stepside");
  const chassisWidth = carWidth * (widebodySkirts || isTrophyTruck ? 1.06 : 1.0);

  // 2. Sculpted Silhouette & Fitment Envelope
  const silhouette = buildArchetypeSilhouette(archetype, isValkyrie, carLength, carHeight);
  const env = silhouette.envelope;
  const isBoxyCar = silhouette.profileStyle === "boxy";
  const isStealthCar = silhouette.profileStyle === "stealth";

  // Exact outer flank coordinate helper at longitudinal coordinate Z
  const flankXAtZ = (z: number): number => {
    const halfL = carLength / 2;
    const normZ = Math.max(-1, Math.min(1, z / halfL));
    const baseHalf = chassisWidth * 0.5;
    if (isBoxyCar || isStealthCar) {
      // Crisp straight shoulders along doors, gentle bevel corner at extreme nose/tail
      const endTaper = Math.abs(normZ) > 0.86 ? 1 - (Math.abs(normZ) - 0.86) * 0.18 : 1;
      return baseHalf * endTaper + (isBoxyCar ? 0.014 : 0);
    }
    if (archetype === "boxer_track") {
      // Porsche hourglass: slight waist pinch amidships, proud rear hips behind door, tapered nose
      const hipBulge = normZ < -0.1 ? Math.sin(Math.min(1, (-normZ - 0.1) / 0.72) * Math.PI) * 0.068 : 0;
      const frontTaper = normZ > 0.68 ? 1 - (normZ - 0.68) * 0.25 : 1;
      return baseHalf * 0.99 * frontTaper + hipBulge + 0.025;
    }
    // Generic curved cars: subtle curved haunch rib at mid-body, tapering smoothly at ends
    const endTaper = Math.abs(normZ) > 0.72 ? 1 - (Math.abs(normZ) - 0.72) * 0.24 : 1;
    return Math.max(baseHalf * endTaper, baseHalf * 0.985 + 0.032) * endTaper;
  };

  // Usable horizontal deck width at Z (accounts for nose/tail taper and Porsche fender crests)
  const deckWidthAtZ = (z: number): number => {
    const halfL = carLength / 2;
    const normZ = Math.max(-1, Math.min(1, z / halfL));
    if (normZ >= 0) {
      const t = Math.min(1, normZ / 0.95);
      return carWidth * (1 - (1 - env.noseTaperWidth) * t * t);
    }
    const t = Math.min(1, -normZ / 0.95);
    return carWidth * (1 - (1 - env.rearTaperWidth) * t * t);
  };

  const bodyGeom = createBodyProfileGeom(
    silhouette.bodyPoints,
    chassisWidth,
    silhouette.bodyBevel,
    silhouette.bodyBevelThickness,
    silhouette.profileStyle
  );
  const chassisMesh = new THREE.Mesh(bodyGeom, paintMaterial);
  chassisMesh.position.y = bodyBaseY;
  chassisMesh.castShadow = true;
  chassisMesh.receiveShadow = true;
  group.add(chassisMesh);
  group.bodyMesh = chassisMesh;

  // Hollow Open Pickup Bed + Tailgate + Ribbed Dark Bedliner + Baja Coilover Suspension Struts
  const truckBedFrontZ = -carLength * 0.04;
  const truckBedRearZ = -carLength * 0.485;
  const truckBedLen = truckBedFrontZ - truckBedRearZ;
  const truckBedCenterZ = (truckBedFrontZ + truckBedRearZ) / 2;
  const truckBedWallH = carHeight * 0.23;
  const truckBedFloorRelY = carHeight * 0.345;
  const truckBedWallCenterRelY = truckBedFloorRelY + truckBedWallH / 2;
  const truckBedWallT = 0.115;

  if (isTruck) {
    const wallGeom = getCachedGeom(`truck_wall|${truckBedLen.toFixed(2)}|${truckBedWallH.toFixed(2)}`, () => new THREE.BoxGeometry(truckBedWallT, truckBedWallH, truckBedLen));
    for (const sx of [-1, 1]) {
      const bedside = new THREE.Mesh(wallGeom, paintMaterial);
      bedside.position.set(sx * (chassisWidth * 0.5 - truckBedWallT * 0.5), bodyBaseY + truckBedWallCenterRelY, truckBedCenterZ);
      bedside.castShadow = true;
      bedside.receiveShadow = true;
      group.add(bedside);

      // Bedside top matte bed-rail protector cap
      const railCap = new THREE.Mesh(new THREE.BoxGeometry(truckBedWallT * 0.92, 0.022, truckBedLen * 0.98), matteDarkMaterial);
      railCap.position.set(sx * (chassisWidth * 0.5 - truckBedWallT * 0.5), bodyBaseY + truckBedFloorRelY + truckBedWallH + 0.008, truckBedCenterZ);
      group.add(railCap);

      // Inner dark wheel-well bedliner tub
      const wheelTub = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.16, 0.62), matteDarkMaterial);
      wheelTub.position.set(sx * (chassisWidth * 0.5 - truckBedWallT - 0.085), bodyBaseY + truckBedFloorRelY + 0.08, -wheelbase / 2);
      group.add(wheelTub);
    }

    // Painted Tailgate at Rear + Dark Latch Handle
    const tailgate = new THREE.Mesh(new THREE.BoxGeometry(chassisWidth - 0.02, truckBedWallH, 0.095), paintMaterial);
    tailgate.position.set(0, bodyBaseY + truckBedWallCenterRelY, truckBedRearZ + 0.042);
    tailgate.castShadow = true;
    const tailgateHandle = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.055, 0.03), matteDarkMaterial);
    tailgateHandle.position.set(0, bodyBaseY + truckBedWallCenterRelY + truckBedWallH * 0.25, truckBedRearZ - 0.006);
    group.add(tailgate, tailgateHandle);

    // Matte-Black Ribbed Bedliner Floor & Cab Front Bulkhead
    const bedInnerW = chassisWidth - truckBedWallT * 2 - 0.02;
    const bedLinerFloor = new THREE.Mesh(new THREE.BoxGeometry(bedInnerW, 0.025, truckBedLen - 0.08), matteDarkMaterial);
    bedLinerFloor.position.set(0, bodyBaseY + truckBedFloorRelY + 0.012, truckBedCenterZ + 0.02);
    const bedBulkhead = new THREE.Mesh(new THREE.BoxGeometry(bedInnerW, truckBedWallH, 0.06), matteDarkMaterial);
    bedBulkhead.position.set(0, bodyBaseY + truckBedWallCenterRelY, truckBedFrontZ - 0.03);
    group.add(bedLinerFloor, bedBulkhead);

    for (let rx = -bedInnerW * 0.4; rx <= bedInnerW * 0.4 + 0.001; rx += bedInnerW * 0.16) {
      const rib = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.018, truckBedLen - 0.12), carbonMaterial);
      rib.position.set(rx, bodyBaseY + truckBedFloorRelY + 0.026, truckBedCenterZ + 0.02);
      group.add(rib);
    }

    // Visible Desert Baja Anodized Coilover Bypass Shocks & Lower A-Arms on Lifted Trophy Truck
    if (isTrophyTruck) {
      const coilMat = new THREE.MeshStandardMaterial({ color: 0xf97316, metalness: 0.72, roughness: 0.25 });
      const resMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, metalness: 0.85, roughness: 0.18 });
      for (const wz of [wheelbase / 2, -wheelbase / 2]) {
        for (const sx of [-1, 1]) {
          const shock = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 0.42, 10), coilMat);
          shock.position.set(sx * (chassisWidth * 0.36), wheelRadius + 0.16, wz);
          shock.rotation.z = sx * 0.22;
          const res = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.24, 10), resMat);
          res.position.set(sx * (chassisWidth * 0.31), wheelRadius + 0.22, wz - 0.08);
          group.add(shock, res);
        }
      }
    }
  }

  // Boxy Classics (BMW E30 / Skyline GT-R / Retro Muscle / Trucks) vs Curvy Porsche vs Standard Curvy Haunches
  if (isBoxyCar) {
    // Signature Crisp Box-Flare Blistered Fenders around all 4 wheels + Horizontal Bodyside Beltline Trim
    const flareW = isTrophyTruck ? 0.145 : archetype === "bmw_gt" ? 0.115 : 0.10;
    const archMat = isTrophyTruck ? matteDarkMaterial : paintMaterial;
    const boxArchGeom = createBoxFlareArchGeom(wheelRadius * (isTrophyTruck ? 1.06 : 0.98), isTrophyTruck ? 0.105 : 0.088, flareW);
    for (const sx of [-1, 1]) {
      const fBoxArch = new THREE.Mesh(boxArchGeom, archMat);
      fBoxArch.position.set(sx * (chassisWidth * 0.505), wheelRadius * (isTrophyTruck ? 1.04 : 0.95), wheelbase / 2);
      const rBoxArch = new THREE.Mesh(boxArchGeom, archMat);
      rBoxArch.position.set(sx * (chassisWidth * 0.51), wheelRadius * (isTrophyTruck ? 1.05 : 0.96), -wheelbase / 2);
      group.add(fBoxArch, rBoxArch);

      // Classic crisp horizontal door rub-strip / beltline crease (cab doors on trucks, full flank on coupes)
      const stripLen = isTruck ? wheelbase * 0.38 : wheelbase * 0.56;
      const stripZ = isTruck ? wheelbase * 0.11 : 0;
      const doorStripGeom = getCachedGeom(`rubstrip|${stripLen.toFixed(2)}`, () => new THREE.BoxGeometry(0.022, 0.036, stripLen));
      const strip = new THREE.Mesh(doorStripGeom, matteDarkMaterial);
      strip.position.set(sx * (chassisWidth * 0.506), bodyBaseY + carHeight * (isTruck ? 0.36 : 0.25), stripZ);
      group.add(strip);
    }
  } else if (archetype === "boxer_track") {
    // Sweeping Compound-Curved Porsche 911: Integrated Front Fender Crests + Wide Curvy Rear Hip Haunches
    const crestGeom = createPorscheFenderCrestGeom(carLength, carHeight, carWidth * 0.23);
    const hipGeom = createPorscheRearHipGeom(carLength, carHeight, 0.14);
    const porscheArchGeom = createCurvedFenderArchGeom(wheelRadius * 0.98, 0.095, 0.12);

    for (const sx of [-1, 1]) {
      const fCrest = new THREE.Mesh(crestGeom, paintMaterial);
      fCrest.position.set(sx * (carWidth * 0.34), bodyBaseY, 0);
      fCrest.castShadow = true;

      const rHip = new THREE.Mesh(hipGeom, paintMaterial);
      rHip.position.set(sx * (chassisWidth * 0.48), bodyBaseY + 0.03, 0);
      rHip.castShadow = true;

      const fArch = new THREE.Mesh(porscheArchGeom, paintMaterial);
      fArch.position.set(sx * (chassisWidth * 0.485), wheelRadius * 0.94, wheelbase / 2);
      const rArch = new THREE.Mesh(porscheArchGeom, paintMaterial);
      rArch.position.set(sx * (chassisWidth * 0.52), wheelRadius * 0.96, -wheelbase / 2);
      group.add(fCrest, rHip, fArch, rArch);
    }
  } else if (!isStealthCar) {
    // Sculpted Curved Lateral Haunch Ribs + Smooth Wheel-Well Arches
    const haunchKey = `haunch|${wheelbase.toFixed(3)}|${chassisWidth.toFixed(3)}`;
    const haunchGeom = getCachedGeom(haunchKey, () => {
      const flankHaunchShape = new THREE.Shape();
      const shoulderZFront = wheelbase * 0.44;
      const shoulderZRear = -wheelbase * 0.48;
      flankHaunchShape.moveTo(shoulderZRear - 0.38, 0.18);
      flankHaunchShape.quadraticCurveTo(shoulderZRear, 0.42, -0.15, 0.3);
      flankHaunchShape.quadraticCurveTo(0.35, 0.3, shoulderZFront, 0.38);
      flankHaunchShape.quadraticCurveTo(shoulderZFront + 0.36, 0.28, shoulderZFront + 0.28, 0.15);
      flankHaunchShape.lineTo(shoulderZRear - 0.36, 0.15);
      flankHaunchShape.closePath();

      const g = new THREE.ExtrudeGeometry(flankHaunchShape, {
        steps: 1,
        depth: chassisWidth * 1.01,
        curveSegments: 14,
        bevelEnabled: true,
        bevelSize: 0.036,
        bevelThickness: 0.048,
        bevelSegments: 2
      });
      g.translate(0, 0, -(chassisWidth * 1.01) / 2);
      g.rotateY(-Math.PI / 2);
      g.computeVertexNormals();
      return g;
    });

    const haunchMesh = new THREE.Mesh(haunchGeom, paintMaterial);
    haunchMesh.position.y = bodyBaseY + 0.04;
    haunchMesh.castShadow = true;
    group.add(haunchMesh);

    const baseArchGeom = createCurvedFenderArchGeom(wheelRadius * 0.98, 0.095, 0.11);
    for (const sx of [-1, 1]) {
      const fArch = new THREE.Mesh(baseArchGeom, paintMaterial);
      fArch.position.set(sx * (chassisWidth * 0.475), wheelRadius * 0.94, wheelbase / 2);
      const rArch = new THREE.Mesh(baseArchGeom, paintMaterial);
      rArch.position.set(sx * (chassisWidth * 0.485), wheelRadius * 0.96, -wheelbase / 2);
      group.add(fArch, rArch);
    }
  }

  // 3. Sculpted Greenhouse / Cockpit Canopy
  const cabinGeom = createBodyProfileGeom(
    silhouette.cabinPoints,
    carWidth * silhouette.cabinWidthScale,
    silhouette.profileStyle === "stealth" ? 0.0 : silhouette.profileStyle === "boxy" ? 0.02 : 0.052,
    silhouette.profileStyle === "stealth" ? 0.0 : silhouette.profileStyle === "boxy" ? 0.03 : 0.072,
    silhouette.profileStyle
  );
  const canopyMesh = new THREE.Mesh(cabinGeom, glassMaterial);
  canopyMesh.position.y = bodyBaseY;
  canopyMesh.castShadow = true;
  group.add(canopyMesh);

  // Classic Boxy BMW C-Pillar Hofmeister Kink Frame Accent
  if (archetype === "bmw_gt") {
    const cPillarGeom = getCachedGeom(`hofmeister|${carWidth.toFixed(2)}`, () => new THREE.BoxGeometry(carWidth * silhouette.cabinWidthScale * 1.01, 0.075, 0.19));
    const cPillar = new THREE.Mesh(cPillarGeom, paintMaterial);
    cPillar.position.set(0, bodyBaseY + silhouette.deckY + 0.18, silhouette.roofZ - carLength * 0.125);
    cPillar.rotation.x = 0.62;
    group.add(cPillar);
  }

  // Solid painted rear cab B/C-pillar framing behind cab window on trucks
  if (isTruck) {
    const cabW = carWidth * silhouette.cabinWidthScale;
    const cabRearH = silhouette.roofY - silhouette.deckY;
    for (const sx of [-1, 1]) {
      const bPillar = new THREE.Mesh(new THREE.BoxGeometry(cabW * 0.16, cabRearH, 0.14), paintMaterial);
      bPillar.position.set(sx * (cabW * 0.42), bodyBaseY + silhouette.deckY + cabRearH * 0.5, -carLength * 0.042);
      group.add(bPillar);
    }
    const cabTopBack = new THREE.Mesh(new THREE.BoxGeometry(cabW * 0.96, cabRearH * 0.18, 0.13), paintMaterial);
    cabTopBack.position.set(0, bodyBaseY + silhouette.roofY - cabRearH * 0.10, -carLength * 0.042);
    group.add(cabTopBack);
  }

  // Roof Cap vs Vintage Open-Top Heritage Speedster Cockpit
  if (archetype !== "vintage_speedster") {
    const roofType = (cosmetics.roof || "Stock Body").toLowerCase();
    const roofMat =
      roofType.includes("carbon") || roofType.includes("gt3")
        ? carbonMaterial
        : roofType.includes("panoramic")
        ? glassMaterial
        : paintMaterial;

    const roofWidth = carWidth * (silhouette.cabinWidthScale * 0.80);
    const roofLenScale = isTruck ? 0.115 : isBoxyCar ? 0.165 : 0.145;
    const roofGeomKey = `roof|${carLength.toFixed(2)}|${roofWidth.toFixed(2)}|${isBoxyCar ? "b" : "c"}|${isTruck ? "t" : "s"}`;
    const roofGeom = getCachedGeom(roofGeomKey, () => {
      const roofCurveShape = new THREE.Shape();
      roofCurveShape.moveTo(-carLength * roofLenScale, -0.01);
      if (isBoxyCar) {
        roofCurveShape.lineTo(-carLength * (roofLenScale * 0.72), 0.022);
        roofCurveShape.lineTo(carLength * (roofLenScale * 0.72), 0.022);
        roofCurveShape.lineTo(carLength * (roofLenScale * 0.9), -0.01);
      } else {
        roofCurveShape.quadraticCurveTo(0, 0.045, carLength * (roofLenScale * 0.9), -0.01);
      }
      roofCurveShape.lineTo(carLength * (roofLenScale * 0.82), -0.032);
      roofCurveShape.lineTo(-carLength * (roofLenScale * 0.9), -0.032);
      roofCurveShape.closePath();

      const g = new THREE.ExtrudeGeometry(roofCurveShape, {
        steps: 1,
        depth: roofWidth,
        curveSegments: isBoxyCar ? 4 : 12,
        bevelEnabled: true,
        bevelSize: 0.015,
        bevelThickness: 0.022,
        bevelSegments: 2
      });
      g.translate(0, 0, -roofWidth / 2);
      g.rotateY(-Math.PI / 2);
      g.computeVertexNormals();
      return g;
    });

    const roofMesh = new THREE.Mesh(roofGeom, roofMat);
    roofMesh.position.set(0, bodyBaseY + silhouette.roofY - 0.015, silhouette.roofZ);
    group.add(roofMesh);

    if (roofType.includes("scoop") || roofType.includes("gt3")) {
      if (roofType.includes("gt3")) {
        for (const rx of [-roofWidth * 0.22, roofWidth * 0.22]) {
          const duct = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.042, 0.34), matteDarkMaterial);
          duct.position.set(rx, bodyBaseY + silhouette.roofY + 0.026, silhouette.roofZ - 0.02);
          group.add(duct);
        }
      } else {
        const scoopGeom = createCurvedAirfoilWingGeom(0.28, 0.38, 0.07);
        const roofScoop = new THREE.Mesh(scoopGeom, carbonMaterial);
        roofScoop.position.set(0, bodyBaseY + silhouette.roofY + 0.035, silhouette.roofZ - 0.03);
        group.add(roofScoop);
      }
    } else if (roofType.includes("rack") || roofType.includes("overland") || roofType.includes("cage")) {
      const rackLen = isTruck ? carLength * 0.16 : carLength * 0.24;
      const rackMat = roofType.includes("overland") || roofType.includes("cage") || roofType.includes("aluminum") ? matteDarkMaterial : chromeMat;
      for (const rx of [-roofWidth * 0.40, roofWidth * 0.40]) {
        const rail = new THREE.Mesh(new THREE.BoxGeometry(0.038, 0.048, rackLen), rackMat);
        rail.position.set(rx, bodyBaseY + silhouette.roofY + 0.032, silhouette.roofZ);
        group.add(rail);
      }
      for (const rz of [silhouette.roofZ + rackLen * 0.42, silhouette.roofZ, silhouette.roofZ - rackLen * 0.42]) {
        const crossbar = new THREE.Mesh(new THREE.BoxGeometry(roofWidth * 0.86, 0.026, 0.04), matteDarkMaterial);
        crossbar.position.set(0, bodyBaseY + silhouette.roofY + 0.052, rz);
        group.add(crossbar);
      }
    }

    // Roof Front Attachments (Lightbars, Quad Desert Pods, Amber Cab Clearance Lights, Sunvisors)
    const roofFrontType = (cosmetics.roofFront || "None").toLowerCase();
    const cabFrontEdgeZ = silhouette.roofZ + carLength * (isTruck ? 0.085 : 0.11);
    if (roofFrontType.includes("lightbar")) {
      const barShell = new THREE.Mesh(new THREE.BoxGeometry(roofWidth * 0.90, 0.056, 0.092), matteDarkMaterial);
      barShell.position.set(0, bodyBaseY + silhouette.roofY + 0.038, cabFrontEdgeZ);
      const ledMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, emissive: 0x38bdf8, emissiveIntensity: 2.6 });
      const ledStrip = new THREE.Mesh(new THREE.BoxGeometry(roofWidth * 0.82, 0.034, 0.03), ledMat);
      ledStrip.position.set(0, bodyBaseY + silhouette.roofY + 0.038, cabFrontEdgeZ + 0.04);
      group.add(barShell, ledStrip);
    } else if (roofFrontType.includes("desert") || roofFrontType.includes("pods")) {
      const podLensMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xf59e0b, emissiveIntensity: 2.2 });
      const crossbar = new THREE.Mesh(new THREE.BoxGeometry(roofWidth * 0.88, 0.028, 0.045), matteDarkMaterial);
      crossbar.position.set(0, bodyBaseY + silhouette.roofY + 0.026, cabFrontEdgeZ);
      group.add(crossbar);
      for (const px of [-roofWidth * 0.32, -roofWidth * 0.11, roofWidth * 0.11, roofWidth * 0.32]) {
        const pod = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.074, 0.062, 12), matteDarkMaterial);
        pod.rotation.x = Math.PI / 2;
        pod.position.set(px, bodyBaseY + silhouette.roofY + 0.068, cabFrontEdgeZ);
        const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.054, 0.054, 0.018, 12), podLensMat);
        lens.rotation.x = Math.PI / 2;
        lens.position.set(px, bodyBaseY + silhouette.roofY + 0.068, cabFrontEdgeZ + 0.032);
        group.add(pod, lens);
      }
    } else if (roofFrontType.includes("clearance")) {
      const amberMat = new THREE.MeshStandardMaterial({ color: 0xf97316, emissive: 0xf59e0b, emissiveIntensity: 2.0 });
      for (const cx of [-roofWidth * 0.34, -roofWidth * 0.12, 0, roofWidth * 0.12, roofWidth * 0.34]) {
        const marker = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.024, 0.068), amberMat);
        marker.position.set(cx, bodyBaseY + silhouette.roofY + 0.024, cabFrontEdgeZ);
        group.add(marker);
      }
    } else if (roofFrontType.includes("sunvisor") || roofFrontType.includes("gurney")) {
      const brow = new THREE.Mesh(
        new THREE.BoxGeometry(roofWidth * 0.92, 0.024, roofFrontType.includes("gurney") ? 0.075 : 0.13),
        carbonMaterial
      );
      brow.position.set(0, bodyBaseY + silhouette.roofY + 0.018, cabFrontEdgeZ + 0.01);
      brow.rotation.x = 0.22;
      group.add(brow);
    }

    // Roof Rear Attachments
    const roofRearType = (cosmetics.roofRear || "None").toLowerCase();
    const cabRearEdgeZ = silhouette.roofZ - carLength * (isTruck ? 0.085 : 0.115);
    if (roofRearType.includes("vortex")) {
      const finStep = roofWidth * 0.17;
      for (let i = -2; i <= 2; i++) {
        const fin = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.06, 0.10), carbonMaterial);
        fin.position.set(i * finStep, bodyBaseY + silhouette.roofY + 0.028, cabRearEdgeZ);
        group.add(fin);
      }
    } else if (roofRearType.includes("lip")) {
      const roofLip = new THREE.Mesh(new THREE.BoxGeometry(roofWidth * 0.92, 0.03, 0.12), carbonMaterial);
      roofLip.position.set(0, bodyBaseY + silhouette.roofY + 0.022, cabRearEdgeZ - 0.01);
      roofLip.rotation.x = 0.18;
      group.add(roofLip);
    } else if (roofRearType.includes("dorsal") && !isTruck) {
      const dorsal = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.125, carLength * 0.21), carbonMaterial);
      dorsal.position.set(0, bodyBaseY + silhouette.roofY + 0.028, silhouette.roofZ - carLength * 0.155);
      dorsal.rotation.x = 0.22;
      group.add(dorsal);
    }

    // Roof Antennas
    const antennaType = (cosmetics.antenna || "Sharkfin").toLowerCase();
    if (antennaType === "sharkfin") {
      const sharkGeom = getCachedGeom("antenna_sharkfin_v1", () => {
        const finShape = new THREE.Shape();
        finShape.moveTo(0.08, 0);
        finShape.quadraticCurveTo(0.0, 0.075, -0.09, 0.085);
        finShape.lineTo(-0.10, 0);
        finShape.closePath();
        const g = new THREE.ExtrudeGeometry(finShape, { depth: 0.026, bevelEnabled: false });
        g.translate(0, 0, -0.013);
        g.rotateY(-Math.PI / 2);
        return g;
      });
      const sharkfin = new THREE.Mesh(sharkGeom, paintMaterial);
      sharkfin.position.set(0, bodyBaseY + silhouette.roofY + 0.014, cabRearEdgeZ + 0.03);
      group.add(sharkfin);
    } else if (antennaType.includes("whip")) {
      for (const wx of [-roofWidth * 0.14, roofWidth * 0.14]) {
        const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.011, 0.26, 8), chromeMat);
        mast.position.set(wx, bodyBaseY + silhouette.roofY + 0.125, cabRearEdgeZ + 0.02);
        mast.rotation.x = -0.32;
        group.add(mast);
      }
    } else if (antennaType.includes("stubby")) {
      const stub = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.016, 0.11, 8), carbonMaterial);
      stub.position.set(0, bodyBaseY + silhouette.roofY + 0.058, cabRearEdgeZ + 0.025);
      stub.rotation.x = -0.25;
      group.add(stub);
    }

    // Rear Window Louvers (fitted cleanly to actual rear glass span / upright cab rear glass on trucks)
    const louversType = (cosmetics.rearLouvers || "None").toLowerCase();
    if (louversType !== "none") {
      const slatMat =
        louversType.includes("alloy") || louversType.includes("brushed")
          ? chromeMat
          : louversType.includes("body")
          ? paintMaterial
          : louversType.includes("carbon")
          ? carbonMaterial
          : matteDarkMaterial;
      const rearGlassTopZ = silhouette.cabinPoints[3]?.[0] ?? silhouette.roofZ - carLength * 0.10;
      const rearGlassBotZ = silhouette.cabinPoints[0]?.[0] ?? silhouette.roofZ - carLength * 0.28;
      const rearGlassTopY = bodyBaseY + (silhouette.cabinPoints[3]?.[1] ?? silhouette.roofY) - 0.04;
      const rearGlassBotY = bodyBaseY + (silhouette.cabinPoints[0]?.[1] ?? silhouette.deckY) + 0.05;
      const louverW = carWidth * silhouette.cabinWidthScale * 0.68;
      const slopeAngle = Math.atan2(rearGlassTopY - rearGlassBotY, Math.max(0.05, rearGlassTopZ - rearGlassBotZ));
      for (let i = 0; i < 4; i++) {
        const t = (i + 0.5) / 4;
        const sz = rearGlassTopZ + (rearGlassBotZ - rearGlassTopZ) * t - 0.02;
        const sy = rearGlassTopY + (rearGlassBotY - rearGlassTopY) * t;
        const slat = new THREE.Mesh(new THREE.BoxGeometry(louverW * (isTruck ? 1.0 : 0.94 + t * 0.06), 0.016, isTruck ? 0.045 : 0.088), slatMat);
        slat.position.set(0, sy, sz);
        slat.rotation.x = isTruck ? 0.35 : slopeAngle * 0.45;
        group.add(slat);
      }
    }
  } else {
    // Heritage Open-Top Speedster: curved chrome windshield + twin teardrop headrest nacelles + pontoon fenders
    const windshieldFrame = new THREE.Mesh(
      new THREE.TorusGeometry(carWidth * 0.34, 0.022, 8, 20, Math.PI * 0.65),
      chromeMat
    );
    windshieldFrame.rotation.z = Math.PI * 0.175;
    windshieldFrame.rotation.x = -0.35;
    windshieldFrame.position.set(0, bodyBaseY + silhouette.deckY + 0.06, silhouette.roofZ + 0.08);
    group.add(windshieldFrame);

    for (const sx of [-1, 1]) {
      const stanchion = new THREE.Mesh(new THREE.BoxGeometry(0.034, 0.25, 0.042), chromeMat);
      stanchion.position.set(sx * carWidth * 0.32, bodyBaseY + silhouette.deckY + 0.12, silhouette.roofZ + 0.12);
      stanchion.rotation.x = -0.52;
      group.add(stanchion);

      const nacelle = new THREE.Mesh(new THREE.CapsuleGeometry(0.135, 0.4, 8, 12), paintMaterial);
      nacelle.rotation.x = Math.PI / 2;
      nacelle.position.set(sx * carWidth * 0.2, bodyBaseY + silhouette.deckY + 0.075, -carLength * 0.22);
      group.add(nacelle);
    }

    const grilleShell = new THREE.Mesh(new THREE.CylinderGeometry(0.175, 0.155, 0.13, 14), chromeMat);
    grilleShell.rotation.x = Math.PI / 2;
    grilleShell.scale.set(2.05, 1, 0.72);
    grilleShell.position.set(0, bodyBaseY + env.noseFaceY + 0.01, silhouette.noseZ + 0.01);
    const grilleInner = new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.13, 0.14, 14), matteDarkMaterial);
    grilleInner.rotation.x = Math.PI / 2;
    grilleInner.scale.set(1.95, 1, 0.72);
    grilleInner.position.set(0, bodyBaseY + env.noseFaceY + 0.01, silhouette.noseZ + 0.015);
    group.add(grilleShell, grilleInner);

    for (let s = -3; s <= 3; s++) {
      const slat = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.145, 0.075), chromeMat);
      slat.position.set(s * 0.082, bodyBaseY + env.noseFaceY + 0.01, silhouette.noseZ + 0.025);
      group.add(slat);
    }

    const rackW = deckWidthAtZ(-carLength * 0.36) * 0.62;
    for (const rz of [-carLength * 0.33, -carLength * 0.40]) {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(rackW, 0.02, 0.024), chromeMat);
      bar.position.set(0, bodyBaseY + silhouette.deckY + 0.038, rz);
      group.add(bar);
    }
    for (const rx of [-rackW * 0.4, 0, rackW * 0.4]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.02, 0.32), chromeMat);
      rail.position.set(rx, bodyBaseY + silhouette.deckY + 0.048, -carLength * 0.365);
      group.add(rail);
    }

    const pontoonGeom = getCachedGeom("speedster_pontoon_v1", () => new THREE.CapsuleGeometry(0.21, 0.6, 8, 14));
    for (const sx of [-1, 1]) {
      const fArch = new THREE.Mesh(pontoonGeom, paintMaterial);
      fArch.rotation.x = Math.PI / 2;
      fArch.position.set(sx * carWidth * 0.35, bodyBaseY + carHeight * 0.25, wheelbase / 2);
      const rArch = new THREE.Mesh(pontoonGeom, paintMaterial);
      rArch.rotation.x = Math.PI / 2;
      rArch.position.set(sx * carWidth * 0.35, bodyBaseY + carHeight * 0.27, -wheelbase / 2);
      group.add(fArch, rArch);
    }
  }

  // 3.5 Interior Cockpit Seats & Roll Cage
  const trimLow = (cosmetics.interiorTrim || "OEM Leather").toLowerCase();
  const hasCustomInterior = !trimLow.includes("oem");
  if (hasRollCage || hasCustomInterior || archetype === "vintage_speedster") {
    const seatPrimary = trimLow.includes("crimson")
      ? 0xdc2626
      : trimLow.includes("amber")
      ? 0xd97706
      : trimLow.includes("gold")
      ? 0xf59e0b
      : trimLow.includes("cyan")
      ? 0x00f0ff
      : 0x1e293b;
    const seatMat = new THREE.MeshStandardMaterial({
      color: trimLow.includes("stealth") ? 0x090d16 : seatPrimary,
      roughness: 0.55,
      metalness: 0.2
    });
    const dashGlowMat = new THREE.MeshStandardMaterial({
      color: trimLow.includes("cyan") ? 0x00f0ff : trimLow.includes("amber") ? 0xf59e0b : 0x38bdf8,
      emissive: trimLow.includes("cyan") ? 0x00f0ff : trimLow.includes("amber") ? 0xf59e0b : 0x38bdf8,
      emissiveIntensity: 0.9
    });
    const seatY = bodyBaseY + silhouette.deckY + 0.08;
    const seatZ = silhouette.roofZ - carLength * 0.02;
    for (const sx of [-carWidth * 0.14, carWidth * 0.14]) {
      const backrest = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.3, 0.07), seatMat);
      backrest.position.set(sx, seatY, seatZ - 0.08);
      backrest.rotation.x = -0.18;
      const headrest = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.12, 0.06), carbonMaterial);
      headrest.position.set(sx, seatY + 0.18, seatZ - 0.1);
      group.add(backrest, headrest);
    }
    const dashScreen = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.06, 0.03), dashGlowMat);
    dashScreen.position.set(-carWidth * 0.14, seatY + 0.02, seatZ + 0.3);
    group.add(dashScreen);
  }

  if (hasRollCage) {
    const rcLow = (cosmetics.rollCage || "").toLowerCase();
    const cageMat = rcLow.includes("neon")
      ? new THREE.MeshStandardMaterial({ color: 0x00f0ff, emissive: 0x00f0ff, emissiveIntensity: 0.75, metalness: 0.8, roughness: 0.2 })
      : rcLow.includes("red") || rcLow.includes("clubsport")
      ? new THREE.MeshStandardMaterial({ color: 0xef4444, metalness: 0.65, roughness: 0.25 })
      : rcLow.includes("carbon")
      ? carbonMaterial
      : chromeMat;

    const cageW = carWidth * silhouette.cabinWidthScale * 0.66;
    const cageBaseY = bodyBaseY + silhouette.deckY + 0.04;
    const cageTopY = bodyBaseY + silhouette.roofY - 0.07;
    const cageH = Math.max(0.24, cageTopY - cageBaseY);
    const hoopZ = silhouette.roofZ - carLength * 0.06;

    for (const sx of [-1, 1]) {
      const upright = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, cageH, 8), cageMat);
      upright.position.set(sx * (cageW * 0.5), cageBaseY + cageH * 0.5, hoopZ);
      const rearLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, cageH * 1.15, 8), cageMat);
      rearLeg.position.set(sx * (cageW * 0.44), cageBaseY + cageH * 0.45, hoopZ - 0.24);
      rearLeg.rotation.x = -0.68;
      group.add(upright, rearLeg);
    }
    const topBar = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, cageW, 8), cageMat);
    topBar.rotation.z = Math.PI / 2;
    topBar.position.set(0, cageTopY, hoopZ);
    const harnessBar = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, cageW * 0.96, 8), cageMat);
    harnessBar.rotation.z = Math.PI / 2;
    harnessBar.position.set(0, cageBaseY + cageH * 0.38, hoopZ);
    group.add(topBar, harnessBar);

    const xLen = Math.hypot(cageW * 0.9, cageH * 0.85);
    const xAngle = Math.atan2(cageW * 0.9, cageH * 0.85);
    for (const dir of [-1, 1]) {
      const diag = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, xLen, 8), cageMat);
      diag.position.set(0, cageBaseY + cageH * 0.5, hoopZ - 0.02);
      diag.rotation.z = dir * xAngle;
      group.add(diag);
    }
  }

  // 4. Manufacturer-Distinct Architectural Features (Anchored via FitmentEnvelope)
  const frontFasciaW = carWidth * env.noseTaperWidth;
  const rearFasciaW = carWidth * env.rearTaperWidth;

  if (isValkyrie) {
    const archGeom = getCachedGeom("valkyrie_pontoon_v1", () => new THREE.CapsuleGeometry(0.15, 0.72, 8, 12));
    for (const sx of [-1, 1]) {
      const fPontoon = new THREE.Mesh(archGeom, paintMaterial);
      fPontoon.rotation.x = Math.PI / 2;
      fPontoon.position.set(sx * carWidth * 0.37, bodyBaseY + carHeight * 0.35, wheelbase / 2);
      const rPontoon = new THREE.Mesh(archGeom, paintMaterial);
      rPontoon.rotation.x = Math.PI / 2;
      rPontoon.position.set(sx * carWidth * 0.37, bodyBaseY + carHeight * 0.37, -wheelbase / 2);
      group.add(fPontoon, rPontoon);
    }
    const sharkfinGeom = getCachedGeom(`valk_fin|${carLength.toFixed(2)}`, () => {
      const finShape = new THREE.Shape();
      finShape.moveTo(0, 0);
      finShape.quadraticCurveTo(-carLength * 0.12, 0.34, -carLength * 0.32, 0.26);
      finShape.lineTo(-carLength * 0.34, 0);
      finShape.closePath();
      const g = new THREE.ExtrudeGeometry(finShape, { depth: 0.03, bevelEnabled: true, bevelSize: 0.008, bevelThickness: 0.008 });
      g.translate(0, 0, -0.015);
      g.rotateY(-Math.PI / 2);
      return g;
    });
    const sharkfin = new THREE.Mesh(sharkfinGeom, carbonMaterial);
    sharkfin.position.set(0, bodyBaseY + silhouette.roofY - 0.14, silhouette.roofZ - 0.18);
    group.add(sharkfin);
  } else if (archetype === "italian_super" || archetype === "ferrari_berlinetta") {
    const buttGeom = getCachedGeom("ital_buttress_v1", () => {
      const buttShape = new THREE.Shape();
      buttShape.moveTo(0.32, 0.26);
      buttShape.quadraticCurveTo(0.04, 0.18, -0.44, 0.04);
      buttShape.lineTo(-0.46, -0.04);
      buttShape.lineTo(0.32, 0.12);
      buttShape.closePath();
      const g = new THREE.ExtrudeGeometry(buttShape, { depth: 0.09, curveSegments: 12, bevelEnabled: true, bevelSize: 0.014, bevelThickness: 0.014 });
      g.translate(0, 0, -0.045);
      g.rotateY(-Math.PI / 2);
      return g;
    });
    for (const sx of [-1, 1]) {
      const buttress = new THREE.Mesh(buttGeom, paintMaterial);
      buttress.position.set(sx * carWidth * 0.32, bodyBaseY + silhouette.deckY - 0.02, -carLength * 0.24);
      const intake = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.36, 6, 10), matteDarkMaterial);
      intake.rotation.x = Math.PI / 2;
      intake.position.set(sx * (flankXAtZ(-carLength * 0.08) - 0.015), bodyBaseY + carHeight * 0.26, -carLength * 0.08);
      group.add(buttress, intake);
    }
    if (archetype === "ferrari_berlinetta") {
      const f1Cone = new THREE.Mesh(new THREE.BoxGeometry(frontFasciaW * 0.16, 0.06, 0.20), paintMaterial);
      f1Cone.position.set(0, bodyBaseY + env.noseFaceY + 0.01, silhouette.noseZ + 0.025);
      group.add(f1Cone);
    }
    const deckSample = sampleProfileSurface(silhouette.upperSurfacePoints, -carLength * 0.28);
    const engineDeckGlass = new THREE.Mesh(
      new THREE.BoxGeometry(deckWidthAtZ(-carLength * 0.28) * 0.48, 0.028, carLength * 0.24),
      glassMaterial
    );
    engineDeckGlass.position.set(0, bodyBaseY + deckSample.y + 0.015, -carLength * 0.28);
    engineDeckGlass.rotation.x = deckSample.pitch;
    group.add(engineDeckGlass);
  } else if (archetype === "jdm_tuner") {
    const grilleOpening = new THREE.Mesh(new THREE.BoxGeometry(frontFasciaW * 0.62, 0.165, 0.06), matteDarkMaterial);
    grilleOpening.position.set(0, bodyBaseY + env.noseFaceY - 0.01, silhouette.noseZ + 0.005);
    group.add(grilleOpening);
  } else if (archetype === "american_muscle") {
    // Classic Boxy Muscle Full-Width Recessed Slatted Grille + Flat Contoured Power Bulge
    const grilleFrame = new THREE.Mesh(new THREE.BoxGeometry(frontFasciaW * 0.88, 0.175, 0.055), chromeMat);
    grilleFrame.position.set(0, bodyBaseY + env.headlightY - 0.02, silhouette.noseZ - 0.004);
    const grilleBar = new THREE.Mesh(new THREE.BoxGeometry(frontFasciaW * 0.84, 0.145, 0.062), matteDarkMaterial);
    grilleBar.position.set(0, bodyBaseY + env.headlightY - 0.02, silhouette.noseZ + 0.004);
    const powerDome = new THREE.Mesh(new THREE.BoxGeometry(carWidth * 0.34, 0.045, carLength * 0.26), paintMaterial);
    powerDome.position.set(0, bodyBaseY + silhouette.hoodY + 0.022, silhouette.hoodZ - 0.04);
    powerDome.rotation.x = silhouette.hoodPitch;
    group.add(grilleFrame, grilleBar, powerDome);
  } else if (archetype === "boxer_track") {
    // Sculpted Porsche Carrera Rear Engine Cooling Louvers & Slatted Deck Grill
    const engSample = sampleProfileSurface(silhouette.upperSurfacePoints, -carLength * 0.33);
    const deckW = deckWidthAtZ(-carLength * 0.33) * 0.56;
    for (let s = -2; s <= 2; s++) {
      const slat = new THREE.Mesh(new THREE.BoxGeometry(deckW, 0.018, 0.042), matteDarkMaterial);
      slat.position.set(0, bodyBaseY + engSample.y + 0.022, -carLength * 0.33 + s * 0.075);
      slat.rotation.x = engSample.pitch;
      group.add(slat);
    }
    // Lower front brake-cooling intake smile recessed under curved nose
    const noseMouth = new THREE.Mesh(new THREE.BoxGeometry(frontFasciaW * 0.62, 0.095, 0.06), matteDarkMaterial);
    noseMouth.position.set(0, bodyBaseY + 0.095, silhouette.noseZ - 0.01);
    group.add(noseMouth);
  } else if (archetype === "cyber_hyper") {
    const spineMat = new THREE.MeshStandardMaterial({ color: 0x00f0ff, emissive: 0x00f0ff, emissiveIntensity: 1.6 });
    const spineGeom = getCachedGeom("cyber_spine_v1", () => {
      const spineShape = new THREE.Shape();
      spineShape.moveTo(0.28, 0);
      spineShape.quadraticCurveTo(0.0, 0.12, -0.32, 0.02);
      spineShape.lineTo(-0.32, -0.01);
      spineShape.closePath();
      const g = new THREE.ExtrudeGeometry(spineShape, { depth: 0.04, bevelEnabled: false });
      g.translate(0, 0, -0.02);
      g.rotateY(-Math.PI / 2);
      return g;
    });
    const spine = new THREE.Mesh(spineGeom, spineMat);
    spine.position.set(0, bodyBaseY + silhouette.deckY + 0.01, -carLength * 0.28);
    group.add(spine);
  } else if (archetype === "stealth_fighter") {
    for (const sx of [-1, 1]) {
      const vfin = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.25, 0.54), carbonMaterial);
      vfin.position.set(sx * rearFasciaW * 0.38, bodyBaseY + silhouette.deckY + 0.11, -carLength * 0.33);
      vfin.rotation.z = sx * -0.45;
      group.add(vfin);
    }
  } else if (archetype === "british_gt") {
    const gtGrille = new THREE.Mesh(new THREE.CapsuleGeometry(0.08, frontFasciaW * 0.46, 6, 12), chromeMat);
    gtGrille.rotation.z = Math.PI / 2;
    gtGrille.scale.set(1, 1, 0.35);
    gtGrille.position.set(0, bodyBaseY + env.noseFaceY + 0.01, silhouette.noseZ + 0.008);
    const gtInner = new THREE.Mesh(new THREE.CapsuleGeometry(0.062, frontFasciaW * 0.42, 6, 12), matteDarkMaterial);
    gtInner.rotation.z = Math.PI / 2;
    gtInner.scale.set(1, 1, 0.38);
    gtInner.position.set(0, bodyBaseY + env.noseFaceY + 0.01, silhouette.noseZ + 0.013);
    group.add(gtGrille, gtInner);
  } else if (archetype === "outlaw_dragster") {
    for (const sx of [-1, 1]) {
      const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.72, 8), chromeMat);
      bar.rotation.x = Math.PI / 2 - 0.16;
      bar.position.set(sx * 0.34, bodyBaseY * 0.55, -carLength * 0.58);
      group.add(bar);
    }
    const wheelieRoller = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.1, 10), rubberMaterial);
    wheelieRoller.rotation.z = Math.PI / 2;
    wheelieRoller.position.set(0, 0.09, -carLength * 0.66);
    group.add(wheelieRoller);

    const chuteMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.7 });
    for (const sx of [-0.22, 0.22]) {
      const chute = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.17, 0.17), chuteMat);
      chute.position.set(sx, bodyBaseY + silhouette.deckY * 0.65, -carLength * 0.52);
      group.add(chute);
    }
  } else if (archetype === "bmw_gt") {
    // Classic Boxy BMW Header: Full-width Matte-Black Slatted Grille + Crisp Vertical Twin-Kidney Surrounds + Central M Hood Crease
    const headerBar = new THREE.Mesh(new THREE.BoxGeometry(frontFasciaW * 0.90, 0.165, 0.052), matteDarkMaterial);
    headerBar.position.set(0, bodyBaseY + env.headlightY - 0.01, silhouette.noseZ + 0.002);
    const lowerChinMesh = new THREE.Mesh(new THREE.BoxGeometry(frontFasciaW * 0.64, 0.11, 0.05), matteDarkMaterial);
    lowerChinMesh.position.set(0, bodyBaseY + 0.115, silhouette.noseZ + 0.004);
    group.add(headerBar, lowerChinMesh);

    // Classic upright rectangular-rounded twin kidneys centered on nose
    for (const sx of [-1, 1]) {
      const kidneyFrame = new THREE.Mesh(new THREE.BoxGeometry(0.145, 0.195, 0.042), chromeMat);
      kidneyFrame.position.set(sx * 0.095, bodyBaseY + env.headlightY - 0.015, silhouette.noseZ + 0.016);
      const kidneyCore = new THREE.Mesh(new THREE.BoxGeometry(0.115, 0.165, 0.048), matteDarkMaterial);
      kidneyCore.position.set(sx * 0.095, bodyBaseY + env.headlightY - 0.015, silhouette.noseZ + 0.02);
      group.add(kidneyFrame, kidneyCore);

      // Vertical kidney slats
      for (const kx of [-0.032, 0, 0.032]) {
        const kSlat = new THREE.Mesh(new THREE.BoxGeometry(0.01, 0.155, 0.052), chromeMat);
        kSlat.position.set(sx * 0.095 + kx, bodyBaseY + env.headlightY - 0.015, silhouette.noseZ + 0.022);
        group.add(kSlat);
      }
    }

    // Crisp horizontal flat-topped hood power bulge
    const mDome = new THREE.Mesh(new THREE.BoxGeometry(carWidth * 0.34, 0.036, carLength * 0.25), paintMaterial);
    mDome.position.set(0, bodyBaseY + silhouette.hoodY + 0.018, silhouette.hoodZ - 0.03);
    mDome.rotation.x = silhouette.hoodPitch;
    group.add(mDome);
  } else if (archetype === "nissan_gtr") {
    // Classic Skyline GT-R Square Recessed FMIC Mouth + Twin NACA Hood Ducts + Crisp Rear Taillight Fascia Panel
    const fmicRecess = new THREE.Mesh(new THREE.BoxGeometry(frontFasciaW * 0.64, 0.185, 0.06), matteDarkMaterial);
    fmicRecess.position.set(0, bodyBaseY + 0.145, silhouette.noseZ + 0.008);
    const fmicCore = new THREE.Mesh(new THREE.BoxGeometry(frontFasciaW * 0.52, 0.135, 0.04), chromeMat);
    fmicCore.position.set(0, bodyBaseY + 0.145, silhouette.noseZ + 0.025);
    const upperGrille = new THREE.Mesh(new THREE.BoxGeometry(frontFasciaW * 0.42, 0.075, 0.045), matteDarkMaterial);
    upperGrille.position.set(0, bodyBaseY + env.headlightY - 0.01, silhouette.noseZ + 0.01);
    const rearPanel = new THREE.Mesh(new THREE.BoxGeometry(rearFasciaW * 0.88, 0.16, 0.03), matteDarkMaterial);
    rearPanel.position.set(0, bodyBaseY + env.tailFasciaY, silhouette.tailZ - 0.006);
    group.add(fmicRecess, fmicCore, upperGrille, rearPanel);

    for (const sx of [-1, 1]) {
      const naca = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.022, 0.24), carbonMaterial);
      naca.position.set(sx * (deckWidthAtZ(silhouette.hoodZ) * 0.18), bodyBaseY + silhouette.hoodY + 0.014, silhouette.hoodZ + 0.04);
      naca.rotation.x = silhouette.hoodPitch;
      group.add(naca);
    }
  } else if (archetype === "scion_tuner") {
    const mouth = new THREE.Mesh(new THREE.BoxGeometry(frontFasciaW * 0.68, 0.175, 0.065), matteDarkMaterial);
    mouth.position.set(0, bodyBaseY + 0.13, silhouette.noseZ + 0.008);
    const lipAccent = new THREE.Mesh(new THREE.BoxGeometry(frontFasciaW * 0.88, 0.038, 0.13), carbonMaterial);
    lipAccent.position.set(0, bodyBaseY + env.noseLipY + 0.01, silhouette.noseZ + 0.035);
    group.add(mouth, lipAccent);
  } else if (archetype === "gt3_prototype") {
    const fenderSample = sampleProfileSurface(silhouette.upperSurfacePoints, wheelbase / 2);
    for (const sx of [-1, 1]) {
      for (let lv = 0; lv < 3; lv++) {
        const louver = new THREE.Mesh(new THREE.BoxGeometry(0.20, 0.02, 0.064), carbonMaterial);
        louver.position.set(sx * (deckWidthAtZ(wheelbase / 2) * 0.34), bodyBaseY + fenderSample.y + 0.022, wheelbase / 2 - 0.08 + lv * 0.11);
        louver.rotation.x = fenderSample.pitch - 0.12;
        group.add(louver);
      }
      const sideDuct = new THREE.Mesh(new THREE.CapsuleGeometry(0.095, 0.30, 6, 10), matteDarkMaterial);
      sideDuct.rotation.x = Math.PI / 2;
      sideDuct.position.set(sx * (flankXAtZ(-0.05) - 0.015), bodyBaseY + carHeight * 0.25, -0.05);
      group.add(sideDuct);
    }
  } else if (archetype === "truck_sport") {
    // Caliber Street-Muscle Pickup: bold slotted crosshair grille + muscular power-bulge hood + tailgate step strip
    const grilleShell = new THREE.Mesh(new THREE.BoxGeometry(frontFasciaW * 0.76, 0.25, 0.065), matteDarkMaterial);
    grilleShell.position.set(0, bodyBaseY + env.headlightY - 0.02, silhouette.noseZ + 0.008);
    const crossH = new THREE.Mesh(new THREE.BoxGeometry(frontFasciaW * 0.74, 0.042, 0.075), chromeMat);
    crossH.position.set(0, bodyBaseY + env.headlightY - 0.02, silhouette.noseZ + 0.015);
    const crossV = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.24, 0.075), chromeMat);
    crossV.position.set(0, bodyBaseY + env.headlightY - 0.02, silhouette.noseZ + 0.015);
    const powerBulge = new THREE.Mesh(new THREE.BoxGeometry(carWidth * 0.36, 0.052, carLength * 0.22), paintMaterial);
    powerBulge.position.set(0, bodyBaseY + silhouette.hoodY + 0.025, silhouette.hoodZ - 0.02);
    powerBulge.rotation.x = silhouette.hoodPitch;
    group.add(grilleShell, crossH, crossV, powerBulge);
  } else if (archetype === "truck_trophy") {
    // Hellion Baja Trophy Pickup: rugged honeycomb desert mesh grille + bright amber grille marker trio + high-clearance aluminum bash plate
    const grilleFrame = new THREE.Mesh(new THREE.BoxGeometry(frontFasciaW * 0.78, 0.26, 0.075), matteDarkMaterial);
    grilleFrame.position.set(0, bodyBaseY + env.headlightY - 0.01, silhouette.noseZ + 0.01);
    const bashPlate = new THREE.Mesh(new THREE.BoxGeometry(frontFasciaW * 0.68, 0.22, 0.055), chromeMat);
    bashPlate.position.set(0, bodyBaseY + 0.08, silhouette.noseZ + 0.04);
    bashPlate.rotation.x = -0.58;
    group.add(grilleFrame, bashPlate);
    const raptorMarkerMat = new THREE.MeshStandardMaterial({ color: 0xf97316, emissive: 0xf59e0b, emissiveIntensity: 2.0 });
    for (const mx of [-0.14, 0, 0.14]) {
      const dot = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.022, 0.03), raptorMarkerMat);
      dot.position.set(mx, bodyBaseY + env.headlightY + 0.06, silhouette.noseZ + 0.042);
      group.add(dot);
    }
  }

  // Widebody Kit Overfenders (Automatically Boxy Flares on Boxy Cars, Curved Arches on Curvy Cars!)
  if (isBodyKitWide || widebodyFront) {
    const archMat = bodyKitStr.includes("carbon") || bodyKitStr.includes("gt3") ? carbonMaterial : paintMaterial;
    const wideFlareGeom = isBoxyCar
      ? createBoxFlareArchGeom(wheelRadius * 1.0, 0.115, 0.15)
      : createCurvedFenderArchGeom(wheelRadius * 1.0, 0.12, 0.145);
    for (const sx of [-1, 1]) {
      if (isBodyKitWide || widebodyFront) {
        const fArch = new THREE.Mesh(wideFlareGeom, archMat);
        fArch.position.set(sx * (flankXAtZ(wheelbase / 2) + 0.025), wheelRadius * 0.96, wheelbase / 2);
        group.add(fArch);
      }
      if (isBodyKitWide) {
        const rArch = new THREE.Mesh(wideFlareGeom, archMat);
        rArch.position.set(sx * (flankXAtZ(-wheelbase / 2) + 0.03), wheelRadius * 0.97, -wheelbase / 2);
        group.add(rArch);
      }
    }
  }

  if (bodyKitStr.includes("panamericana") || bodyKitStr.includes("rally")) {
    const auxLampMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xfacc15, emissiveIntensity: 1.6 });
    for (const sx of [-frontFasciaW * 0.19, frontFasciaW * 0.19]) {
      const lampPod = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.082, 0.068, 12), chromeMat);
      lampPod.rotation.x = Math.PI / 2;
      lampPod.position.set(sx, bodyBaseY + env.headlightY - 0.03, silhouette.noseZ + 0.035);
      const lampLens = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.058, 0.02, 12), auxLampMat);
      lampLens.rotation.x = Math.PI / 2;
      lampLens.position.set(sx, bodyBaseY + env.headlightY - 0.03, silhouette.noseZ + 0.065);
      group.add(lampPod, lampLens);
    }
  }

  // 5. Per-Vehicle Contour-Fitted Hood / Bonnet Variant
  const hoodType = (cosmetics.hood || "Stock Body").toLowerCase();
  const isCarbonHood =
    hoodType.includes("vented") ||
    hoodType.includes("carbon") ||
    hoodType.includes("naca") ||
    hoodType.includes("reverse") ||
    hoodType.includes("faceted") ||
    hoodType.includes("extractor") ||
    hoodType.includes("forged");
  const hasCustomHood =
    isCarbonHood ||
    hoodType.includes("scoop") ||
    hoodType.includes("glass") ||
    hoodType.includes("shaker") ||
    hoodType.includes("strapped") ||
    hoodType.includes("brass") ||
    hoodType.includes("louver") ||
    hoodType.includes("bulge") ||
    hoodType.includes("cowl") ||
    hoodType.includes("triple") ||
    hoodType.includes("blower");

  // Porsche hood sits snugly *between* the sculpted curved front fender crests
  const hoodAvailableW = deckWidthAtZ(silhouette.hoodZ);
  const fittedHoodW = archetype === "boxer_track" ? hoodAvailableW * 0.56 : hoodAvailableW * 0.72;

  if (hasCustomHood) {
    const hoodMat = isCarbonHood ? carbonMaterial : paintMaterial;
    const curvedHoodGeom = createCurvedHoodSkinGeom(silhouette.hoodSpanPoints, fittedHoodW, 0.03, isBoxyCar || isStealthCar);
    const hoodMesh = new THREE.Mesh(curvedHoodGeom, hoodMat);
    hoodMesh.position.y = bodyBaseY + 0.008;
    group.add(hoodMesh);
  }

  const hoodSurface = sampleProfileSurface(silhouette.upperSurfacePoints, silhouette.hoodZ);
  if (hoodType.includes("strapped") || hoodType.includes("leather")) {
    const leatherMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.72, metalness: 0.15 });
    const brassMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.22, metalness: 0.9 });
    for (const sx of [-fittedHoodW * 0.28, fittedHoodW * 0.28]) {
      const strapGeom = createCurvedHoodSkinGeom(silhouette.hoodSpanPoints, 0.07, 0.038, isBoxyCar);
      const strap = new THREE.Mesh(strapGeom, leatherMat);
      strap.position.set(sx, bodyBaseY + 0.012, 0);
      const buckleSample = sampleProfileSurface(silhouette.upperSurfacePoints, silhouette.hoodZ + 0.2);
      const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.026, 0.068), brassMat);
      buckle.position.set(sx, bodyBaseY + buckleSample.y + 0.044, silhouette.hoodZ + 0.2);
      buckle.rotation.x = buckleSample.pitch;
      group.add(strap, buckle);
    }
  } else if (hoodType.includes("triple")) {
    for (const vx of [-fittedHoodW * 0.30, 0, fittedHoodW * 0.30]) {
      const vent = new THREE.Mesh(new THREE.BoxGeometry(fittedHoodW * 0.20, 0.028, 0.30), matteDarkMaterial);
      vent.position.set(vx, bodyBaseY + hoodSurface.y + 0.034, silhouette.hoodZ);
      vent.rotation.x = hoodSurface.pitch;
      group.add(vent);
    }
  } else if (hoodType.includes("blower")) {
    const cutout = new THREE.Mesh(new THREE.BoxGeometry(fittedHoodW * 0.36, 0.046, 0.48), matteDarkMaterial);
    cutout.position.set(0, bodyBaseY + hoodSurface.y + 0.035, silhouette.hoodZ - 0.04);
    cutout.rotation.x = hoodSurface.pitch;
    const hat = new THREE.Mesh(new THREE.BoxGeometry(fittedHoodW * 0.27, 0.115, 0.36), chromeMat);
    hat.position.set(0, bodyBaseY + hoodSurface.y + 0.086, silhouette.hoodZ - 0.04);
    group.add(cutout, hat);
  } else if (hoodType.includes("brass") || hoodType.includes("louver") || hoodType.includes("naca") || hoodType.includes("vented") || hoodType.includes("reverse") || hoodType.includes("extractor")) {
    const louverMat = hoodType.includes("brass")
      ? new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.24, metalness: 0.88 })
      : matteDarkMaterial;
    for (let v = -1; v <= 1; v += 2) {
      const vent = new THREE.Mesh(new THREE.BoxGeometry(fittedHoodW * 0.26, 0.026, 0.28), louverMat);
      vent.position.set(v * fittedHoodW * 0.26, bodyBaseY + hoodSurface.y + 0.033, silhouette.hoodZ);
      vent.rotation.x = hoodSurface.pitch;
      group.add(vent);
    }
  } else if (hoodType.includes("shaker") || hoodType.includes("cowl")) {
    const shaker = new THREE.Mesh(new THREE.BoxGeometry(fittedHoodW * 0.35, 0.11, 0.46), matteDarkMaterial);
    shaker.position.set(0, bodyBaseY + hoodSurface.y + 0.056, silhouette.hoodZ - 0.04);
    shaker.rotation.x = hoodSurface.pitch * 0.5;
    const shakerTrim = new THREE.Mesh(new THREE.BoxGeometry(fittedHoodW * 0.32, 0.032, 0.10), chromeMat);
    shakerTrim.position.set(0, bodyBaseY + hoodSurface.y + 0.085, silhouette.hoodZ + 0.18);
    group.add(shaker, shakerTrim);
  } else if (hoodType.includes("scoop") || hoodType.includes("bulge")) {
    for (let s = -1; s <= 1; s += 2) {
      const scoop = new THREE.Mesh(
        new THREE.CapsuleGeometry(0.072, 0.28, 6, 10),
        hoodType.includes("bulge") ? paintMaterial : carbonMaterial
      );
      scoop.rotation.x = Math.PI / 2 + hoodSurface.pitch;
      scoop.scale.set(1.3, 1, 0.52);
      scoop.position.set(s * fittedHoodW * 0.24, bodyBaseY + hoodSurface.y + 0.032, silhouette.hoodZ);
      group.add(scoop);
    }
  } else if (hoodType.includes("glass")) {
    const glassSkin = createCurvedHoodSkinGeom(silhouette.hoodSpanPoints, fittedHoodW * 0.66, 0.034, isBoxyCar);
    const windowPanel = new THREE.Mesh(
      glassSkin,
      new THREE.MeshPhysicalMaterial({ color: 0x38bdf8, metalness: 0.9, roughness: 0.06, clearcoat: 1.0, transparent: true, opacity: 0.62 })
    );
    windowPanel.position.y = bodyBaseY + 0.012;
    const engineCore = new THREE.Mesh(
      new THREE.BoxGeometry(fittedHoodW * 0.42, 0.038, carLength * 0.14),
      new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0xef4444, emissiveIntensity: 0.38, metalness: 0.85, roughness: 0.2 })
    );
    engineCore.position.set(0, bodyBaseY + hoodSurface.y + 0.016, silhouette.hoodZ);
    engineCore.rotation.x = hoodSurface.pitch;
    group.add(windowPanel, engineCore);
  }

  // 6. Visible Forced Induction & Manufacturer-Specialized Hardware
  const fiType = (parts?.forcedInduction || "None").toLowerCase();
  const hasBlowerSpec = specIds.includes("spec-bolt-whipple");
  const hasIntercoolerSpec = specIds.includes("spec-kurogane-intercooler");
  const hasVenturiSpec = specIds.includes("spec-valkyrie-venturi") || specIds.includes("spec-centurion-louvers");

  if (fiType.includes("supercharger") || hasBlowerSpec) {
    const scale = hasBlowerSpec ? 1.18 : 1.0;
    const blower = new THREE.Mesh(new THREE.BoxGeometry(0.38 * scale, 0.18 * scale, 0.48 * scale), chromeMat);
    blower.position.set(0, bodyBaseY + hoodSurface.y + 0.075, silhouette.hoodZ - 0.04);
    blower.rotation.x = hoodSurface.pitch * 0.4;
    const scoopHat = new THREE.Mesh(new THREE.CapsuleGeometry(0.105 * scale, 0.24 * scale, 6, 10), caliperMaterial);
    scoopHat.rotation.x = Math.PI / 2;
    scoopHat.position.set(0, bodyBaseY + hoodSurface.y + 0.18 * scale, silhouette.hoodZ - 0.02);
    group.add(blower, scoopHat);
  } else if (fiType.includes("turbo") || hasIntercoolerSpec) {
    const intercooler = new THREE.Mesh(
      new THREE.BoxGeometry(frontFasciaW * (hasIntercoolerSpec ? 0.56 : 0.48), 0.145, 0.06),
      hasIntercoolerSpec ? new THREE.MeshStandardMaterial({ color: 0x38bdf8, metalness: 0.9, roughness: 0.15 }) : chromeMat
    );
    intercooler.position.set(0, bodyBaseY + env.noseFaceY - 0.01, silhouette.noseZ + 0.008);
    group.add(intercooler);
  }

  if (hasVenturiSpec) {
    const strakeGeom = new THREE.BoxGeometry(0.036, 0.085, 0.36);
    for (const sx of [-rearFasciaW * 0.24, -rearFasciaW * 0.08, rearFasciaW * 0.08, rearFasciaW * 0.24]) {
      const strake = new THREE.Mesh(strakeGeom, carbonMaterial);
      strake.position.set(sx, bodyBaseY * 0.45, silhouette.tailZ - 0.02);
      group.add(strake);
    }
  }

  // 6.5. Per-Vehicle Flush 3D Side-View Mirrors (Anchored via exact flankXAtZ)
  const mirrorStyle = (cosmetics.mirrors || "Carbon GT").toLowerCase();
  if (mirrorStyle !== "none") {
    const mirrorGlassMat = new THREE.MeshPhysicalMaterial({ color: 0xe2e8f0, metalness: 0.98, roughness: 0.04, clearcoat: 1.0 });
    const mirrorSignalMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0xf59e0b, emissiveIntensity: 0.65, roughness: 0.25, metalness: 0.3 });
    const isBulletMirror = mirrorStyle.includes("chrome") || mirrorStyle.includes("bullet") || archetype === "vintage_speedster";
    const isAeroBlade = mirrorStyle.includes("aero") || mirrorStyle.includes("blade") || mirrorStyle.includes("dtm") || mirrorStyle.includes("baja") || mirrorStyle.includes("tubular");
    const isCarbonGT = mirrorStyle.includes("carbon");
    const isBodyColor = mirrorStyle.includes("body");
    const mirrorHousingMat = isBulletMirror ? chromeMat : isCarbonGT || isAeroBlade ? carbonMaterial : paintMaterial;

    const aPillarBaseZ = silhouette.cabinPoints[1]?.[0] ?? silhouette.roofZ + carLength * 0.185;
    const mirrorMountZ = isBulletMirror && archetype === "vintage_speedster" ? wheelbase * 0.25 : aPillarBaseZ - carLength * (isTruck ? 0.045 : 0.035);
    const beltSample = sampleProfileSurface(silhouette.upperSurfacePoints, mirrorMountZ);
    const mirrorMountY = bodyBaseY + beltSample.y - 0.012;

    const doorInnerAnchorX = carWidth * silhouette.cabinWidthScale * 0.44;
    const doorOuterFlankX = flankXAtZ(mirrorMountZ);
    const gussetSpan = Math.max(0.11, doorOuterFlankX - doorInnerAnchorX + 0.025);

    for (const sx of [-1, 1]) {
      const mGroup = new THREE.Group();
      const mountSail = new THREE.Mesh(new THREE.BoxGeometry(gussetSpan, 0.058, 0.12), isBulletMirror ? chromeMat : matteDarkMaterial);
      mountSail.position.set(-sx * (gussetSpan * 0.5 - 0.015), 0.012, 0.0);
      mountSail.rotation.y = sx * -0.16;
      mGroup.add(mountSail);

      if (isBulletMirror) {
        const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.025, 0.14, 8), chromeMat);
        stalk.position.set(sx * 0.065, 0.05, 0.005);
        stalk.rotation.z = -sx * 0.72;
        const pod = new THREE.Mesh(new THREE.CapsuleGeometry(0.052, 0.13, 6, 12), chromeMat);
        pod.rotation.x = Math.PI / 2;
        pod.position.set(sx * 0.14, 0.092, 0);
        const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.044, 0.016, 12), mirrorGlassMat);
        lens.rotation.x = Math.PI / 2;
        lens.position.set(sx * 0.14, 0.092, -0.085);
        mGroup.add(stalk, pod, lens);
      } else if (isAeroBlade) {
        const upperStalk = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.02, 0.044), carbonMaterial);
        upperStalk.position.set(sx * 0.07, 0.06, 0.02);
        upperStalk.rotation.z = sx * 0.22;
        const lowerStalk = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.018, 0.038), carbonMaterial);
        lowerStalk.position.set(sx * 0.07, 0.03, -0.012);
        lowerStalk.rotation.z = sx * 0.18;
        const wingPod = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.072, 0.13), mirrorHousingMat);
        wingPod.position.set(sx * 0.17, 0.066, 0);
        wingPod.rotation.y = sx * -0.14;
        const accentCap = new THREE.Mesh(new THREE.BoxGeometry(0.165, 0.022, 0.12), paintMaterial);
        accentCap.position.set(sx * 0.17, 0.104, 0.005);
        accentCap.rotation.y = sx * -0.14;
        const bladeFin = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.095, 0.145), carbonMaterial);
        bladeFin.position.set(sx * 0.265, 0.07, -0.005);
        const signalBar = new THREE.Mesh(new THREE.BoxGeometry(0.115, 0.014, 0.014), mirrorSignalMat);
        signalBar.position.set(sx * 0.18, 0.066, 0.066);
        signalBar.rotation.y = sx * -0.14;
        const lens = new THREE.Mesh(new THREE.PlaneGeometry(0.145, 0.056), mirrorGlassMat);
        lens.position.set(sx * 0.17, 0.064, -0.068);
        lens.rotation.y = Math.PI + sx * -0.14;
        mGroup.add(upperStalk, lowerStalk, wingPod, accentCap, bladeFin, signalBar, lens);
      } else {
        const stalk = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.034, 0.058), isBodyColor ? paintMaterial : matteDarkMaterial);
        stalk.position.set(sx * 0.062, 0.042, 0.012);
        stalk.rotation.z = sx * 0.30;
        const shell = new THREE.Mesh(new THREE.CapsuleGeometry(0.054, 0.10, 6, 10), mirrorHousingMat);
        shell.rotation.z = Math.PI / 2;
        shell.scale.set(0.86, 1.0, 1.16);
        shell.position.set(sx * 0.16, 0.076, 0);
        shell.rotation.y = sx * -0.12;
        const trimMat = isCarbonGT ? caliperMaterial : matteDarkMaterial;
        const lowerTrim = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.018, 0.095), trimMat);
        lowerTrim.position.set(sx * 0.16, 0.044, -0.005);
        lowerTrim.rotation.y = sx * -0.12;
        const signalStrip = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.013, 0.014), mirrorSignalMat);
        signalStrip.position.set(sx * 0.168, 0.076, 0.062);
        signalStrip.rotation.y = sx * -0.12;
        const lens = new THREE.Mesh(new THREE.PlaneGeometry(0.125, 0.055), mirrorGlassMat);
        lens.position.set(sx * 0.16, 0.076, -0.064);
        lens.rotation.y = Math.PI + sx * -0.12;
        mGroup.add(stalk, shell, lowerTrim, signalStrip, lens);
      }

      mGroup.position.set(sx * doorOuterFlankX, mirrorMountY, mirrorMountZ);
      mGroup.castShadow = true;
      group.add(mGroup);
    }
  }

  // 7. Cached Livery, Drag-and-Drop Stickers & Windshield Banner (Sized per-vehicle envelope)
  const decalPattern = (cosmetics.decalPattern || cosmetics.bodyDecals || "None").trim();
  const decalPatternLow = decalPattern.toLowerCase();
  const decalPrimaryHex = cosmetics.decalPrimaryColor || (decalPatternLow.includes("cyber") ? "#00f0ff" : "#f8fafc");
  const decalSecondaryHex = cosmetics.decalSecondaryColor || "#ef4444";
  const decalPlacement = cosmetics.decalPlacement || "full";
  const decalScaleFactor = Math.max(0.6, Math.min(1.4, (cosmetics.decalScale ?? 100) / 100));
  const decalOpacity = Math.max(0.2, Math.min(1.0, (cosmetics.decalOpacity ?? 95) / 100));
  const customDoorText = (cosmetics.customDoorText || cosmetics.doorDecal || "").trim();
  const customStickers = cosmetics.customStickers || [];

  const hasZoneStickers = (zone: "hood" | "roof" | "left_side" | "right_side" | "rear" | "windshield") =>
    getStickersForZone(customStickers, zone).length > 0;

  const stickerSig = customStickers.length > 0 ? JSON.stringify(customStickers) : "";
  const decalBaseSig = `${decalPatternLow}|${decalPrimaryHex}|${decalSecondaryHex}|${decalPlacement}|${decalScaleFactor.toFixed(2)}|${decalOpacity.toFixed(2)}|${customDoorText}|${stickerSig}`;

  const drawTopPattern = (ctx: CanvasRenderingContext2D, w: number, h: number) => {
    if (decalPatternLow.includes("none") || decalPlacement === "sides") return;
    ctx.save();
    ctx.globalAlpha = decalOpacity;
    if (decalPatternLow.includes("dual") || decalPatternLow.includes("le mans") || decalPatternLow.includes("kestrel")) {
      const sw = w * 0.16 * decalScaleFactor;
      const gap = w * 0.05;
      ctx.fillStyle = decalPrimaryHex;
      ctx.fillRect(w / 2 - gap - sw, 0, sw, h);
      ctx.fillRect(w / 2 + gap, 0, sw, h);
      ctx.fillStyle = decalSecondaryHex;
      ctx.fillRect(w / 2 - gap - sw - 12, 0, 10, h);
      ctx.fillRect(w / 2 + gap + sw + 2, 0, 10, h);
    } else if (decalPatternLow.includes("tri-stripe") || decalPatternLow.includes("works")) {
      const bw = w * 0.11 * decalScaleFactor;
      ctx.fillStyle = decalPrimaryHex;
      ctx.fillRect(w * 0.3, 0, bw, h);
      ctx.fillStyle = "#1d4ed8";
      ctx.fillRect(w * 0.3 + bw, 0, bw, h);
      ctx.fillStyle = decalSecondaryHex;
      ctx.fillRect(w * 0.3 + bw * 2, 0, bw, h);
    } else if (decalPatternLow.includes("tricolore") || decalPatternLow.includes("scuderia")) {
      const bw = w * 0.09 * decalScaleFactor;
      ctx.fillStyle = decalSecondaryHex;
      ctx.fillRect(w / 2 - bw * 1.5, 0, bw, h);
      ctx.fillStyle = decalPrimaryHex;
      ctx.fillRect(w / 2 - bw * 0.5, 0, bw, h);
      ctx.fillStyle = "#ef4444";
      ctx.fillRect(w / 2 + bw * 0.5, 0, bw, h);
    } else if (decalPatternLow.includes("offset") || decalPatternLow.includes("apex")) {
      const sw = w * 0.18 * decalScaleFactor;
      ctx.fillStyle = decalPrimaryHex;
      ctx.fillRect(w * 0.24, 0, sw, h);
      ctx.fillStyle = decalSecondaryHex;
      ctx.fillRect(w * 0.24 + sw + 10, 0, sw * 0.38, h);
    } else if (decalPatternLow.includes("touge") || decalPatternLow.includes("slash") || decalPatternLow.includes("67") || decalPatternLow.includes("timed")) {
      ctx.fillStyle = decalPrimaryHex;
      ctx.beginPath();
      ctx.moveTo(w * 0.14, h);
      ctx.lineTo(w * 0.38, h);
      ctx.lineTo(w * 0.78, 0);
      ctx.lineTo(w * 0.54, 0);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = decalSecondaryHex;
      ctx.beginPath();
      ctx.moveTo(w * 0.42, h);
      ctx.lineTo(w * 0.56, h);
      ctx.lineTo(w * 0.92, 0);
      ctx.lineTo(w * 0.78, 0);
      ctx.closePath();
      ctx.fill();

      if (decalPatternLow.includes("67")) {
        ctx.fillStyle = "#ffffff";
        ctx.beginPath();
        ctx.arc(w * 0.5, h * 0.52, w * 0.17 * decalScaleFactor, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = decalSecondaryHex;
        ctx.lineWidth = 10;
        ctx.stroke();
        ctx.fillStyle = "#090d16";
        ctx.font = "900 108px sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(customDoorText.replace(/[^A-Z0-9]/gi, "").slice(0, 3) || "67", w * 0.5, h * 0.53);
      }
    } else if (decalPatternLow.includes("roundel") || decalPatternLow.includes("heritage")) {
      ctx.fillStyle = decalPrimaryHex;
      ctx.beginPath();
      ctx.arc(w * 0.5, h * 0.52, w * 0.25 * decalScaleFactor, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = decalSecondaryHex;
      ctx.lineWidth = 12;
      ctx.stroke();
      ctx.fillStyle = "#090d16";
      ctx.font = "900 135px sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      const rNum = customDoorText.replace(/[^0-9A-Z]/gi, "").slice(0, 3) || "67";
      ctx.fillText(rNum, w * 0.5, h * 0.54);
    } else if (decalPatternLow.includes("cyber")) {
      ctx.strokeStyle = decalPrimaryHex;
      ctx.lineWidth = 14;
      ctx.beginPath();
      ctx.moveTo(w * 0.2, h * 0.9);
      ctx.lineTo(w * 0.38, h * 0.55);
      ctx.lineTo(w * 0.3, h * 0.35);
      ctx.lineTo(w * 0.5, h * 0.1);
      ctx.moveTo(w * 0.8, h * 0.9);
      ctx.lineTo(w * 0.62, h * 0.55);
      ctx.lineTo(w * 0.7, h * 0.35);
      ctx.lineTo(w * 0.5, h * 0.1);
      ctx.stroke();
      ctx.fillStyle = decalSecondaryHex;
      ctx.fillRect(w * 0.44, h * 0.46, w * 0.12, h * 0.08);
    } else {
      ctx.fillStyle = decalPrimaryHex;
      ctx.fillRect(w * 0.38, 0, w * 0.24 * decalScaleFactor, h);
      ctx.fillStyle = decalSecondaryHex;
      ctx.fillRect(w * 0.34, 0, 14, h);
      ctx.fillRect(w * 0.66, 0, 14, h);
    }
    ctx.restore();
  };

  const patternOnTop = !decalPatternLow.includes("none") && (decalPlacement === "full" || decalPlacement === "hood_roof");
  const patternOnRear = !decalPatternLow.includes("none") && (decalPlacement === "full" || decalPlacement === "rear");

  if (patternOnTop || hasZoneStickers("hood")) {
    const hoodPts = silhouette.hoodSpanPoints;
    const hoodStartZ = hoodPts[0][0];
    const hoodEndZ = hoodPts[hoodPts.length - 1][0];
    const hoodLen = Math.abs(hoodStartZ - hoodEndZ);
    const decalHoodW = archetype === "boxer_track" ? fittedHoodW * 0.88 : fittedHoodW * 0.85;
    const hoodAspect = decalHoodW / Math.max(0.1, hoodLen);
    const hoodTextureWidth = 1024;
    const hoodTextureHeight = Math.max(128, Math.round(hoodTextureWidth / hoodAspect));
    const hoodTex = getCachedCanvasTex(`hood|${decalBaseSig}|${hoodAspect.toFixed(3)}`, hoodTextureWidth, hoodTextureHeight, (ctx, w, h) => {
      if (patternOnTop) drawTopPattern(ctx, w, h);
      drawZoneStickers(ctx, customStickers, "hood", w, h);
    });
    if (hoodTex) {
      const hoodDecalMat = new THREE.MeshStandardMaterial({
        map: hoodTex,
        transparent: true,
        roughness: 0.32,
        metalness: 0.22,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -2
      });
      const hoodPlane = new THREE.PlaneGeometry(decalHoodW, hoodLen, 4, 8);
      const pos = hoodPlane.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const py = pos.getY(i);
        const worldZ = (hoodStartZ + hoodEndZ) / 2 - py;
        const s = sampleProfileSurface(silhouette.upperSurfacePoints, worldZ);
        pos.setZ(i, s.y + (hasCustomHood ? 0.044 : 0.022));
      }
      hoodPlane.computeVertexNormals();
      const hoodOverlay = new THREE.Mesh(hoodPlane, hoodDecalMat);
      hoodOverlay.rotation.x = -Math.PI / 2;
      hoodOverlay.position.set(0, bodyBaseY, (hoodStartZ + hoodEndZ) / 2);
      group.add(hoodOverlay);
    }
  }

  if ((patternOnTop || hasZoneStickers("roof")) && archetype !== "vintage_speedster") {
    const roofWidth = carWidth * silhouette.cabinWidthScale * 0.70;
    const roofLength = carLength * (isTruck ? 0.15 : 0.22);
    const roofAspect = roofWidth / Math.max(0.1, roofLength);
    const roofTextureWidth = 1024;
    const roofTextureHeight = Math.max(128, Math.round(roofTextureWidth / roofAspect));
    const roofTex = getCachedCanvasTex(`roof|${decalBaseSig}|${roofAspect.toFixed(3)}`, roofTextureWidth, roofTextureHeight, (ctx, w, h) => {
      if (patternOnTop) drawTopPattern(ctx, w, h);
      drawZoneStickers(ctx, customStickers, "roof", w, h);
    });
    if (roofTex) {
      const roofDecalMat = new THREE.MeshStandardMaterial({
        map: roofTex,
        transparent: true,
        roughness: 0.32,
        metalness: 0.22,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -2
      });
      const roofOverlay = new THREE.Mesh(
        new THREE.PlaneGeometry(roofWidth, roofLength),
        roofDecalMat
      );
      roofOverlay.rotation.x = -Math.PI / 2;
      roofOverlay.position.set(0, bodyBaseY + silhouette.roofY + 0.036, silhouette.roofZ);
      group.add(roofOverlay);
    }
  }

  const truckTrunkStr = (cosmetics.trunk || "").toLowerCase();
  const truckHasCoveredBed = truckTrunkStr.includes("tonneau") || truckTrunkStr.includes("trifold") || truckTrunkStr.includes("fastback");
  if ((patternOnRear || hasZoneStickers("rear")) && (!isTruck || truckHasCoveredBed)) {
    const deckS = sampleProfileSurface(silhouette.upperSurfacePoints, env.trunkMidZ);
    const rearDeckW = deckWidthAtZ(env.trunkMidZ) * 0.60;
    const rearDeckLength = env.trunkLen * (isTruck ? 0.68 : 0.85);
    const rearAspect = rearDeckW / Math.max(0.1, rearDeckLength);
    const rearTextureWidth = 1024;
    const rearTextureHeight = Math.max(128, Math.round(rearTextureWidth / rearAspect));
    const rearTex = getCachedCanvasTex(`rear|${decalBaseSig}|${rearAspect.toFixed(3)}`, rearTextureWidth, rearTextureHeight, (ctx, w, h) => {
      if (patternOnRear) drawTopPattern(ctx, w, h);
      drawZoneStickers(ctx, customStickers, "rear", w, h);
    });
    if (rearTex) {
      const rearDecalMat = new THREE.MeshStandardMaterial({
        map: rearTex,
        transparent: true,
        roughness: 0.32,
        metalness: 0.22,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -2
      });
      const rearOverlay = new THREE.Mesh(new THREE.PlaneGeometry(rearDeckW, rearDeckLength), rearDecalMat);
      rearOverlay.rotation.x = -Math.PI / 2 + deckS.pitch;
      rearOverlay.position.set(0, bodyBaseY + deckS.y + (isTruck ? 0.052 : 0.028), env.trunkMidZ);
      group.add(rearOverlay);
    }
  }

  const hasDoorText = Boolean(customDoorText && customDoorText.toUpperCase() !== "NONE");
  const hasSidePattern = !decalPatternLow.includes("none") && (decalPlacement === "full" || decalPlacement === "sides");

  const buildSideTexFor = (zone: "left_side" | "right_side") => {
    if (!hasSidePattern && !hasDoorText && !hasZoneStickers(zone)) return null;
    const sideAspect = doorW / doorH;
    const textureWidth = 1024;
    const textureHeight = Math.max(128, Math.round(textureWidth / sideAspect));
    return getCachedCanvasTex(`${zone}|${decalBaseSig}|${sideAspect.toFixed(3)}`, textureWidth, textureHeight, (ctx, w, h) => {
      ctx.save();
      ctx.globalAlpha = decalOpacity;
      if (hasSidePattern) {
        if (decalPatternLow.includes("touge") || decalPatternLow.includes("slash") || decalPatternLow.includes("67")) {
          ctx.fillStyle = decalSecondaryHex;
          ctx.beginPath();
          ctx.moveTo(w * 0.05, h * 0.85);
          ctx.lineTo(w * 0.34, h * 0.16);
          ctx.lineTo(w * 0.56, h * 0.16);
          ctx.lineTo(w * 0.3, h * 0.85);
          ctx.closePath();
          ctx.fill();

          ctx.fillStyle = decalPrimaryHex;
          ctx.beginPath();
          ctx.moveTo(w * 0.34, h * 0.85);
          ctx.lineTo(w * 0.62, h * 0.16);
          ctx.lineTo(w * 0.72, h * 0.16);
          ctx.lineTo(w * 0.44, h * 0.85);
          ctx.closePath();
          ctx.fill();
        } else if (decalPatternLow.includes("tri-stripe") || decalPatternLow.includes("works")) {
          ctx.fillStyle = decalPrimaryHex;
          ctx.fillRect(0, h * 0.52, w, h * 0.1);
          ctx.fillStyle = "#1d4ed8";
          ctx.fillRect(0, h * 0.62, w, h * 0.1);
          ctx.fillStyle = decalSecondaryHex;
          ctx.fillRect(0, h * 0.72, w, h * 0.1);
        } else if (decalPatternLow.includes("tricolore") || decalPatternLow.includes("scuderia")) {
          ctx.fillStyle = decalSecondaryHex;
          ctx.fillRect(w * 0.04, h * 0.56, w * 0.92, h * 0.07);
          ctx.fillStyle = decalPrimaryHex;
          ctx.fillRect(w * 0.04, h * 0.63, w * 0.92, h * 0.07);
          ctx.fillStyle = "#ef4444";
          ctx.fillRect(w * 0.04, h * 0.7, w * 0.92, h * 0.07);
        } else if (decalPatternLow.includes("cyber")) {
          ctx.strokeStyle = decalPrimaryHex;
          ctx.lineWidth = 10;
          ctx.beginPath();
          ctx.moveTo(w * 0.05, h * 0.78);
          ctx.lineTo(w * 0.28, h * 0.35);
          ctx.lineTo(w * 0.52, h * 0.62);
          ctx.lineTo(w * 0.82, h * 0.25);
          ctx.stroke();

          ctx.strokeStyle = decalSecondaryHex;
          ctx.lineWidth = 6;
          ctx.beginPath();
          ctx.moveTo(w * 0.16, h * 0.85);
          ctx.lineTo(w * 0.42, h * 0.45);
          ctx.lineTo(w * 0.7, h * 0.72);
          ctx.stroke();
        } else if (decalPatternLow.includes("dual") || decalPatternLow.includes("le mans") || decalPatternLow.includes("offset") || decalPatternLow.includes("kestrel")) {
          ctx.fillStyle = decalPrimaryHex;
          ctx.fillRect(w * 0.04, h * 0.65, w * 0.92, h * 0.12);
          ctx.fillStyle = decalSecondaryHex;
          ctx.fillRect(w * 0.04, h * 0.79, w * 0.92, h * 0.06);
        }
      }

      if (hasDoorText) {
        const cleanText = customDoorText.replace("#", "").trim().slice(0, 10);
        const cx = w * 0.52;
        const cy = h * 0.46;
        const badgeScale = decalScaleFactor;
        if (decalPatternLow.includes("roundel") || decalPatternLow.includes("heritage")) {
          ctx.fillStyle = "#ffffff";
          ctx.beginPath();
          ctx.arc(cx, cy, h * 0.36 * badgeScale, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = decalSecondaryHex;
          ctx.lineWidth = 8;
          ctx.stroke();
          ctx.fillStyle = "#090d16";
          ctx.font = "900 84px sans-serif";
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText(cleanText.slice(0, 3), cx, cy + 4);
        } else {
          const plateW = Math.min(w * 0.46, Math.max(w * 0.26, cleanText.length * 36) * badgeScale);
          const plateH = h * 0.56 * badgeScale;
          ctx.fillStyle = "rgba(255, 255, 255, 0.96)";
          ctx.fillRect(cx - plateW / 2, cy - plateH / 2, plateW, plateH);
          ctx.strokeStyle = decalSecondaryHex;
          ctx.lineWidth = 7;
          ctx.strokeRect(cx - plateW / 2, cy - plateH / 2, plateW, plateH);
          ctx.fillStyle = "#090d16";
          const fontPx = cleanText.length <= 3 ? 82 : cleanText.length <= 6 ? 50 : 34;
          ctx.font = `italic 900 ${fontPx}px sans-serif`;
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText(cleanText, cx, cy + 3);
        }
      }
      ctx.restore();
      drawZoneStickers(ctx, customStickers, zone, w, h);
    });
  };

  const doorW = isTruck ? wheelbase * 0.42 : wheelbase * 0.58;
  const doorH = carHeight * (isTruck ? 0.22 : 0.28);
  const doorZCenter = isTruck ? wheelbase * 0.14 : 0.02;
  const doorFlankX = flankXAtZ(doorZCenter) + 0.008;

  const leftSideTex = buildSideTexFor("left_side");
  if (leftSideTex) {
    const leftSideMat = new THREE.MeshStandardMaterial({
      map: leftSideTex,
      transparent: true,
      roughness: 0.35,
      metalness: 0.15,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2
    });
    const leftDoor = new THREE.Mesh(new THREE.PlaneGeometry(doorW, doorH), leftSideMat);
    leftDoor.position.set(-doorFlankX, bodyBaseY + carHeight * (isTruck ? 0.36 : 0.24), doorZCenter);
    leftDoor.rotation.y = -Math.PI / 2;
    group.add(leftDoor);
  }

  const rightSideTex = buildSideTexFor("right_side");
  if (rightSideTex) {
    const rightSideMat = new THREE.MeshStandardMaterial({
      map: rightSideTex,
      transparent: true,
      roughness: 0.35,
      metalness: 0.15,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2
    });
    const rightDoor = new THREE.Mesh(new THREE.PlaneGeometry(doorW, doorH), rightSideMat);
    rightDoor.position.set(doorFlankX, bodyBaseY + carHeight * (isTruck ? 0.36 : 0.24), doorZCenter);
    rightDoor.rotation.y = Math.PI / 2;
    group.add(rightDoor);
  }

  // 7C. Windshield Banner + Stickers
  const wsBanner = (cosmetics.windshieldDecal || "NONE").trim();
  const hasWsBanner = Boolean(wsBanner && wsBanner !== "NONE");
  const hasWsStickers = hasZoneStickers("windshield");

  if ((hasWsBanner || hasWsStickers) && archetype !== "vintage_speedster") {
    const wsTopPt = silhouette.cabinPoints[2] || [silhouette.roofZ + carLength * 0.1, silhouette.roofY];
    const wsBotPt = silhouette.cabinPoints[1] || [silhouette.roofZ + carLength * 0.28, silhouette.deckY];
    const wsSpanZ = Math.max(0.18, wsBotPt[0] - wsTopPt[0]);
    const wsSpanY = Math.max(0.14, wsTopPt[1] - wsBotPt[1]);
    const wsSlopeLen = Math.hypot(wsSpanZ, wsSpanY);
    const wsAngle = -Math.atan2(wsSpanZ, wsSpanY);
    const wsMidZ = (wsTopPt[0] + wsBotPt[0]) / 2;
    const wsMidY = bodyBaseY + (wsTopPt[1] + wsBotPt[1]) / 2 + 0.026;

    const windshieldWidth = carWidth * silhouette.cabinWidthScale * 0.86;
    const windshieldHeight = wsSlopeLen * 0.88;
    const windshieldAspect = windshieldWidth / Math.max(0.1, windshieldHeight);
    const windshieldTextureWidth = 1024;
    const windshieldTextureHeight = Math.max(128, Math.round(windshieldTextureWidth / windshieldAspect));
    const wsWrapTex = getCachedCanvasTex(`ws|${wsBanner}|${decalBaseSig}|${windshieldAspect.toFixed(3)}`, windshieldTextureWidth, windshieldTextureHeight, (ctx, w, h) => {
      if (hasWsBanner) {
        ctx.fillStyle = "rgba(9, 13, 22, 0.92)";
        ctx.fillRect(0, 0, w, h * 0.26);
        ctx.fillStyle = decalPrimaryHex;
        ctx.fillRect(0, h * 0.23, w, h * 0.035);
        ctx.fillStyle = "#ffffff";
        ctx.font = "italic 900 42px sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(wsBanner.slice(0, 16), w / 2, h * 0.125);
      }
      drawZoneStickers(ctx, customStickers, "windshield", w, h);
    });

    if (wsWrapTex) {
      const wsWrapMat = new THREE.MeshStandardMaterial({
        map: wsWrapTex,
        transparent: true,
        roughness: 0.18,
        metalness: 0.12,
        polygonOffset: true,
        polygonOffsetFactor: -3,
        polygonOffsetUnits: -3
      });
      const wsWrapMesh = new THREE.Mesh(
        new THREE.PlaneGeometry(windshieldWidth, windshieldHeight),
        wsWrapMat
      );
      wsWrapMesh.position.set(0, wsMidY, wsMidZ + 0.014);
      wsWrapMesh.rotation.x = wsAngle;
      group.add(wsWrapMesh);
    }
  }

  // 8. Reworked Per-Vehicle Front Splitter / Bumper / Overriders / Canards / Rods
  const frontBumperType = (cosmetics.bumperFront || "Carbon Splitter").toLowerCase();
  const noseCurveAmt = isBoxyCar
    ? 0.04
    : isStealthCar
    ? 0.04
    : archetype === "boxer_track" || archetype === "vintage_speedster"
    ? 0.32
    : 0.24;

  if (!frontBumperType.includes("stock")) {
    if (frontBumperType.includes("bull") || frontBumperType.includes("winch") || frontBumperType.includes("bash") || frontBumperType.includes("skid") || frontBumperType.includes("prerunner")) {
      // Heavy tubular Baja prerunner bull-bar + skid bash plate + winch fairlead + red shackles
      const steelMat = frontBumperType.includes("aluminum") ? chromeMat : matteDarkMaterial;
      const bumperBeam = new THREE.Mesh(new THREE.BoxGeometry(frontFasciaW * 0.96, 0.115, 0.11), steelMat);
      bumperBeam.position.set(0, bodyBaseY + env.noseLipY + 0.09, silhouette.noseZ + 0.065);
      const bullLoop = new THREE.Mesh(new THREE.TorusGeometry(frontFasciaW * 0.24, 0.032, 8, 16, Math.PI), steelMat);
      bullLoop.position.set(0, bodyBaseY + env.noseFaceY - 0.02, silhouette.noseZ + 0.095);
      bullLoop.scale.set(1.25, 0.95, 1.0);
      const skidShield = new THREE.Mesh(new THREE.BoxGeometry(frontFasciaW * 0.62, 0.22, 0.045), chromeMat);
      skidShield.position.set(0, bodyBaseY + env.noseLipY - 0.01, silhouette.noseZ + 0.03);
      skidShield.rotation.x = -0.55;
      group.add(bumperBeam, bullLoop, skidShield);

      if (frontBumperType.includes("winch") || frontBumperType.includes("d-ring")) {
        const winchDrum = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.26, 12), chromeMat);
        winchDrum.rotation.z = Math.PI / 2;
        winchDrum.position.set(0, bodyBaseY + env.noseLipY + 0.12, silhouette.noseZ + 0.085);
        group.add(winchDrum);
        const shackleMat = new THREE.MeshStandardMaterial({ color: 0xef4444, metalness: 0.7, roughness: 0.28 });
        for (const sx of [-frontFasciaW * 0.26, frontFasciaW * 0.26]) {
          const shackle = new THREE.Mesh(new THREE.TorusGeometry(0.038, 0.012, 8, 12), shackleMat);
          shackle.position.set(sx, bodyBaseY + env.noseLipY + 0.055, silhouette.noseZ + 0.125);
          group.add(shackle);
        }
      }
    } else if (frontBumperType.includes("overrider") || frontBumperType.includes("valance")) {
      const barGeom = createCurvedFrontSplitterGeom(frontFasciaW * 0.92, 0.10, noseCurveAmt * 0.8, 0.06);
      const chromeBar = new THREE.Mesh(barGeom, chromeMat);
      chromeBar.position.set(0, bodyBaseY + env.noseFaceY - 0.02, silhouette.noseZ + 0.028);
      group.add(chromeBar);
      for (const ox of [-frontFasciaW * 0.22, frontFasciaW * 0.22]) {
        const guard = new THREE.Mesh(new THREE.CapsuleGeometry(0.03, 0.11, 6, 10), chromeMat);
        guard.position.set(ox, bodyBaseY + env.noseFaceY - 0.025, silhouette.noseZ + 0.055);
        group.add(guard);
      }
    } else {
      const splitWidth = frontFasciaW * (widebodyFront || frontBumperType.includes("wide") ? 1.09 : 1.02);
      const splitDepth = frontBumperType.includes("snout") ? carLength * 0.13 : carLength * 0.095;
      const splitterGeom = createCurvedFrontSplitterGeom(splitWidth, splitDepth, noseCurveAmt, 0.042);
      const splitterMat = frontBumperType.includes("chin") || frontBumperType.includes("billet") ? chromeMat : carbonMaterial;
      const splitterMesh = new THREE.Mesh(splitterGeom, splitterMat);
      splitterMesh.position.set(0, bodyBaseY + env.noseLipY, silhouette.noseZ + (frontBumperType.includes("snout") ? 0.045 : 0.006));
      splitterMesh.castShadow = true;
      group.add(splitterMesh);
    }

    if (frontBumperType.includes("canard") || frontBumperType.includes("dive")) {
      const canardGeom = getCachedGeom("bumper_canard_v1", () => {
        const canardShape = new THREE.Shape();
        canardShape.moveTo(0, 0);
        canardShape.quadraticCurveTo(0.12, 0.028, 0.21, -0.02);
        canardShape.lineTo(0.02, -0.08);
        canardShape.closePath();
        const g = new THREE.ExtrudeGeometry(canardShape, { depth: 0.022, curveSegments: 8, bevelEnabled: false });
        g.rotateX(Math.PI / 2);
        return g;
      });
      const cornerX = frontFasciaW * 0.48;
      const cornerZ = silhouette.noseZ - (isBoxyCar ? 0.08 : 0.14);
      const lc = new THREE.Mesh(canardGeom, carbonMaterial);
      lc.position.set(-cornerX, bodyBaseY + env.noseFaceY + 0.015, cornerZ);
      lc.rotation.z = 0.34;
      lc.rotation.y = Math.PI - (isBoxyCar ? 0.05 : 0.22);
      const rc = new THREE.Mesh(canardGeom, carbonMaterial);
      rc.position.set(cornerX, bodyBaseY + env.noseFaceY + 0.015, cornerZ);
      rc.rotation.z = -0.34;
      rc.rotation.y = isBoxyCar ? 0.05 : 0.22;
      group.add(lc, rc);
    }

    if (frontBumperType.includes("fog")) {
      const fogLensMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xfacc15, emissiveIntensity: 1.8 });
      for (const fx of [-frontFasciaW * 0.19, frontFasciaW * 0.19]) {
        const pod = new THREE.Mesh(new THREE.CylinderGeometry(0.064, 0.072, 0.055, 10), chromeMat);
        pod.rotation.x = Math.PI / 2;
        pod.position.set(fx, bodyBaseY + env.noseFaceY + 0.02, silhouette.noseZ + 0.025);
        const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.02, 10), fogLensMat);
        lens.rotation.x = Math.PI / 2;
        lens.position.set(fx, bodyBaseY + env.noseFaceY + 0.02, silhouette.noseZ + 0.052);
        group.add(pod, lens);
      }
    }
  }

  // 8.5 Standalone Canards & Splitter Support Rods (Anchored exactly to Nose Corner Flank & Lip->Face Span)
  const canardOpt = (cosmetics.canards || "None").toLowerCase();
  if (canardOpt !== "none") {
    const canardMat = canardOpt.includes("color") || canardOpt.includes("accent") ? paintMaterial : carbonMaterial;
    const tiers = canardOpt.includes("triple") ? [0.09, 0.155, 0.22] : canardOpt.includes("dual") || canardOpt.includes("gt3") ? [0.10, 0.175] : [0.12];
    const cornerZ = silhouette.noseZ - (isBoxyCar ? 0.08 : 0.16);
    const cornerX = Math.min(flankXAtZ(cornerZ), frontFasciaW * 0.49);
    const cornerYaw = isBoxyCar ? 0.06 : 0.24;
    for (const sx of [-1, 1]) {
      tiers.forEach((cy, idx) => {
        const fin = new THREE.Mesh(new THREE.BoxGeometry(0.155 - idx * 0.018, 0.018, 0.125), canardMat);
        fin.position.set(sx * cornerX, bodyBaseY + cy, cornerZ - idx * 0.038);
        fin.rotation.z = sx * -0.22;
        fin.rotation.y = sx * cornerYaw;
        group.add(fin);
      });
    }
    if (canardOpt.includes("spats") || canardOpt.includes("rear")) {
      const rearCornerX = rearFasciaW * 0.485;
      for (const sx of [-1, 1]) {
        const spat = new THREE.Mesh(new THREE.BoxGeometry(0.046, 0.13, 0.20), canardMat);
        spat.position.set(sx * rearCornerX, bodyBaseY + 0.095, silhouette.tailZ + 0.075);
        group.add(spat);
      }
    }
  }

  const rodOpt = (cosmetics.splitterRods || "None").toLowerCase();
  if (rodOpt !== "none") {
    const rodMat = rodOpt.includes("titanium")
      ? new THREE.MeshStandardMaterial({ color: 0x38bdf8, metalness: 0.92, roughness: 0.14 })
      : rodOpt.includes("gold")
      ? new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.9, roughness: 0.2 })
      : rodOpt.includes("black") || rodOpt.includes("stealth")
      ? matteDarkMaterial
      : chromeMat;
    const rodLen = Math.max(0.10, (env.noseFaceY - env.noseLipY) + 0.04);
    const rodMidY = bodyBaseY + env.noseLipY + rodLen * 0.48;
    const rodZ = silhouette.noseZ + (isBoxyCar ? 0.032 : 0.045);
    for (const sx of [-frontFasciaW * 0.20, frontFasciaW * 0.20]) {
      const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, rodLen, 8), rodMat);
      rod.position.set(sx, rodMidY, rodZ);
      rod.rotation.x = isBoxyCar ? 0.18 : 0.28;
      group.add(rod);
    }
  }

  // 9. Contoured Side Skirts / Truck Rock Sliders & Nerf Bars
  const skirtType = (cosmetics.sideSkirts || "Stock").toLowerCase();
  if (!skirtType.includes("stock")) {
    if (skirtType.includes("slider") || skirtType.includes("rock") || skirtType.includes("nerf")) {
      const barSpan = wheelbase * 0.50;
      const barZ = wheelbase * 0.05;
      const sillAnchorX = flankXAtZ(0) + 0.045;
      for (const sx of [-1, 1]) {
        const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, barSpan, 10), matteDarkMaterial);
        tube.rotation.x = Math.PI / 2;
        tube.position.set(sx * sillAnchorX, bodyBaseY + 0.035, barZ);
        group.add(tube);
        if (skirtType.includes("nerf")) {
          const stepPad = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.024, barSpan * 0.42), carbonMaterial);
          stepPad.position.set(sx * (sillAnchorX + 0.015), bodyBaseY + 0.058, barZ + 0.06);
          group.add(stepPad);
        }
      }
    } else {
      const skirtMat = skirtType.includes("chrome")
        ? chromeMat
        : skirtType.includes("carbon") || skirtType.includes("bargeboard") || skirtType.includes("underboard")
        ? carbonMaterial
        : paintMaterial;
      const skirtWidth = skirtType.includes("widebody") || skirtType.includes("overfender") || skirtType.includes("stepside") ? 0.135 : 0.09;
      const halfLen = wheelbase * (isTruck ? 0.28 : 0.34);
      const skirtZ = isTruck ? wheelbase * 0.06 : 0;
      const skirtGeom = getCachedGeom(`skirt|${halfLen.toFixed(2)}|${skirtWidth.toFixed(2)}`, () => {
        const sillShape = new THREE.Shape();
        sillShape.moveTo(-halfLen, 0);
        sillShape.quadraticCurveTo(0, skirtWidth * 0.2, halfLen, 0);
        sillShape.lineTo(halfLen * 0.94, -skirtWidth);
        sillShape.quadraticCurveTo(0, -skirtWidth * 0.85, -halfLen * 0.94, -skirtWidth);
        sillShape.closePath();

        const g = new THREE.ExtrudeGeometry(sillShape, {
          steps: 1,
          depth: 0.042,
          curveSegments: 12,
          bevelEnabled: true,
          bevelSize: 0.009,
          bevelThickness: 0.009
        });
        g.rotateX(Math.PI / 2);
        g.rotateY(Math.PI / 2);
        return g;
      });

      const sillAnchorX = flankXAtZ(0) - 0.012;
      const ls = new THREE.Mesh(skirtGeom, skirtMat);
      ls.position.set(-sillAnchorX, bodyBaseY + 0.032, skirtZ);
      const rs = new THREE.Mesh(skirtGeom, skirtMat);
      rs.rotation.y = Math.PI;
      rs.position.set(sillAnchorX, bodyBaseY + 0.032, skirtZ);
      group.add(ls, rs);

      if (skirtType.includes("winglet") || skirtType.includes("dtm") || skirtType.includes("bargeboard")) {
        for (const sx of [-1, 1]) {
          const winglet = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.12, 0.21), carbonMaterial);
          winglet.position.set(sx * (sillAnchorX + skirtWidth * 0.65), bodyBaseY + 0.072, -wheelbase * 0.27);
          group.add(winglet);
        }
      }
    }
  }

  // 10. Per-Vehicle Rear Diffuser / Truck Step & Tube Bumpers / Roll Pan & Fitted Exhausts
  const rearBumperType = (cosmetics.bumperRear || "Stock").toLowerCase();
  if (rearBumperType.includes("tube") || rearBumperType.includes("step")) {
    const rearBarMat = rearBumperType.includes("chrome") ? chromeMat : matteDarkMaterial;
    const beam = new THREE.Mesh(new THREE.BoxGeometry(rearFasciaW * 0.96, 0.11, 0.115), rearBarMat);
    beam.position.set(0, bodyBaseY + 0.125, silhouette.tailZ - 0.032);
    group.add(beam);
    if (rearBumperType.includes("hitch") || rearBumperType.includes("step")) {
      const hitch = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.09, 0.12), chromeMat);
      hitch.position.set(0, bodyBaseY + 0.065, silhouette.tailZ - 0.055);
      group.add(hitch);
    }
    if (rearBumperType.includes("tube")) {
      const shackleMat = new THREE.MeshStandardMaterial({ color: 0xef4444, metalness: 0.7, roughness: 0.28 });
      for (const sx of [-rearFasciaW * 0.28, rearFasciaW * 0.28]) {
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.038, 0.012, 8, 12), shackleMat);
        ring.position.set(sx, bodyBaseY + 0.085, silhouette.tailZ - 0.075);
        group.add(ring);
      }
    }
  } else if (rearBumperType.includes("roll pan")) {
    const rollPan = new THREE.Mesh(new THREE.BoxGeometry(rearFasciaW * 0.94, 0.14, 0.055), paintMaterial);
    rollPan.position.set(0, bodyBaseY + 0.115, silhouette.tailZ - 0.012);
    group.add(rollPan);
  } else if (rearBumperType.includes("bumperette") || rearBumperType.includes("vintage")) {
    for (const bx of [-rearFasciaW * 0.26, rearFasciaW * 0.26]) {
      const bumperette = new THREE.Mesh(new THREE.CapsuleGeometry(0.038, 0.15, 6, 10), chromeMat);
      bumperette.rotation.z = Math.PI / 2;
      bumperette.position.set(bx, bodyBaseY + 0.11, silhouette.tailZ - 0.025);
      const over = new THREE.Mesh(new THREE.CapsuleGeometry(0.03, 0.10, 6, 10), chromeMat);
      over.position.set(bx, bodyBaseY + 0.12, silhouette.tailZ - 0.035);
      group.add(bumperette, over);
    }
  } else {
    const diffCurve = isBoxyCar ? 0.03 : 0.15;
    const diffGeom = createCurvedFrontSplitterGeom(rearFasciaW * 0.92, 0.18, diffCurve, rearBumperType.includes("stock") ? 0.068 : 0.105);
    const diffuserMesh = new THREE.Mesh(diffGeom, carbonMaterial);
    diffuserMesh.rotation.y = Math.PI;
    diffuserMesh.position.set(0, bodyBaseY + 0.068, silhouette.tailZ - 0.008);
    group.add(diffuserMesh);

    if (rearBumperType.includes("venturi") || rearBumperType.includes("sharkfin") || rearBumperType.includes("tunnel") || rearBumperType.includes("fin") || rearBumperType.includes("dtm") || rearBumperType.includes("diffuser")) {
      const finGeom = new THREE.BoxGeometry(0.036, 0.12, 0.22);
      for (const fx of [-rearFasciaW * 0.27, -rearFasciaW * 0.11, rearFasciaW * 0.11, rearFasciaW * 0.27]) {
        const fin = new THREE.Mesh(finGeom, carbonMaterial);
        fin.position.set(fx, bodyBaseY + 0.03, silhouette.tailZ - 0.035);
        group.add(fin);
      }
    }
  }

  if (rearBumperType.includes("led") || rearBumperType.includes("rain")) {
    const f1RainLight = new THREE.Mesh(
      new THREE.BoxGeometry(0.17, 0.06, 0.048),
      new THREE.MeshStandardMaterial({ color: 0xff0033, emissive: 0xff0033, emissiveIntensity: 3.0 })
    );
    f1RainLight.position.set(0, bodyBaseY + 0.088, silhouette.tailZ - 0.082);
    group.add(f1RainLight);
  }

  // Fitted Exhaust System (including Truck Vertical Smokestacks, Stepside Side-Exits, and Baja Dump)
  const exhaustType = (cosmetics.exhaust || "Dual Chrome").toLowerCase();
  const exhaustMat = exhaustType.includes("carbon")
    ? carbonMaterial
    : exhaustType.includes("titanium") || exhaustType.includes("flame") || exhaustType.includes("burnt") || exhaustType.includes("inconel")
    ? new THREE.MeshStandardMaterial({ color: 0x38bdf8, metalness: 0.92, roughness: 0.12, emissive: 0x312e81, emissiveIntensity: 0.4 })
    : chromeMat;

  if (exhaustType.includes("smokestack") || exhaustType.includes("stack")) {
    const stackH = silhouette.roofY - truckBedFloorRelY + 0.16;
    const stackZ = truckBedFrontZ - 0.11;
    const stackMat = exhaustType.includes("black") ? matteDarkMaterial : chromeMat;
    for (const sx of [-1, 1]) {
      const stack = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.052, stackH, 12), stackMat);
      stack.position.set(sx * (chassisWidth * 0.38), bodyBaseY + truckBedFloorRelY + stackH * 0.5, stackZ);
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.066, 0.062, 0.08, 12), stackMat);
      cap.position.set(sx * (chassisWidth * 0.38), bodyBaseY + truckBedFloorRelY + stackH + 0.02, stackZ - 0.015);
      cap.rotation.x = -0.35;
      group.add(stack, cap);
    }
  } else if (exhaustType.includes("side pipe") || exhaustType.includes("side-exit") || exhaustType.includes("stepside") || exhaustType.includes("lake-pipe") || exhaustType.includes("zoomie")) {
    const sidePipeGeom = new THREE.CylinderGeometry(0.044, 0.048, isTruck ? 0.56 : 0.68, 10);
    const sideZ = isTruck ? -wheelbase * 0.16 : -wheelbase * 0.05;
    const sidePipeX = flankXAtZ(sideZ) + 0.024;
    const lsp = new THREE.Mesh(sidePipeGeom, exhaustMat);
    lsp.rotation.x = Math.PI / 2;
    lsp.position.set(-sidePipeX, bodyBaseY + 0.065, sideZ);
    const rsp = new THREE.Mesh(sidePipeGeom, exhaustMat);
    rsp.rotation.x = Math.PI / 2;
    rsp.position.set(sidePipeX, bodyBaseY + 0.065, sideZ);
    group.add(lsp, rsp);
  } else if (exhaustType.includes("baja") || exhaustType.includes("dump")) {
    const dumpPipe = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.064, 0.24, 12), chromeMat);
    dumpPipe.rotation.x = Math.PI / 2 - 0.42;
    dumpPipe.position.set(rearFasciaW * 0.24, bodyBaseY + 0.11, silhouette.tailZ + 0.12);
    group.add(dumpPipe);
  } else {
    const isCenter = exhaustType.includes("center") || exhaustType.includes("straight") || archetype === "italian_super" || archetype === "ferrari_berlinetta";
    const tipPositions = exhaustType.includes("quad")
      ? isCenter
        ? [-rearFasciaW * 0.11, -rearFasciaW * 0.036, rearFasciaW * 0.036, rearFasciaW * 0.11]
        : [-rearFasciaW * 0.28, -rearFasciaW * 0.19, rearFasciaW * 0.19, rearFasciaW * 0.28]
      : isCenter
      ? [-rearFasciaW * 0.065, rearFasciaW * 0.065]
      : [-rearFasciaW * 0.22, rearFasciaW * 0.22];
    const tipRadius = exhaustType.includes("megaphone") || exhaustType.includes("cannon") || exhaustType.includes("straight") ? 0.075 : 0.052;
    const tipGeom = new THREE.CylinderGeometry(tipRadius, tipRadius * 0.85, 0.19, 12);
    tipPositions.forEach((tx) => {
      const tip = new THREE.Mesh(tipGeom, exhaustMat);
      tip.rotation.x = Math.PI / 2;
      tip.position.set(tx, bodyBaseY + 0.095, silhouette.tailZ - 0.035);
      if (exhaustType.includes("oval")) tip.scale.set(1.35, 1.0, 0.8);
      group.add(tip);
    });
  }

  // 10.5 Per-Vehicle Trunk Trim vs Pickup Bed Cargo & Tonneau Covers
  const trunkType = (cosmetics.trunk || "Stock Trunk").toLowerCase();
  if (isTruck) {
    const bedInnerW = chassisWidth - truckBedWallT * 2 - 0.04;
    const bedTopY = bodyBaseY + truckBedFloorRelY + truckBedWallH + 0.015;
    if (trunkType.includes("fastback")) {
      const slopeRise = 0.26;
      const slopeLen = Math.hypot(truckBedLen * 0.96, slopeRise);
      const slopeAng = Math.atan2(slopeRise, truckBedLen * 0.96);
      const fastback = new THREE.Mesh(new THREE.BoxGeometry(bedInnerW + 0.06, 0.034, slopeLen), carbonMaterial);
      fastback.position.set(0, bedTopY + slopeRise * 0.45, truckBedCenterZ);
      fastback.rotation.x = -slopeAng;
      fastback.castShadow = true;
      group.add(fastback);
    } else if (trunkType.includes("tonneau") || trunkType.includes("trifold")) {
      const segLen = (truckBedLen * 0.94) / 3;
      const tonMat = trunkType.includes("carbon") ? carbonMaterial : matteDarkMaterial;
      for (let i = -1; i <= 1; i++) {
        const panel = new THREE.Mesh(new THREE.BoxGeometry(bedInnerW + 0.04, 0.03, segLen - 0.016), tonMat);
        panel.position.set(0, bedTopY, truckBedCenterZ + i * segLen);
        panel.castShadow = true;
        group.add(panel);
      }
    } else if (trunkType.includes("toolbox")) {
      const box = new THREE.Mesh(new THREE.BoxGeometry(bedInnerW + 0.04, 0.26, 0.48), chromeMat);
      box.position.set(0, bodyBaseY + truckBedFloorRelY + 0.14, truckBedFrontZ - 0.30);
      group.add(box);
    } else if (trunkType.includes("spare") || isTrophyTruck) {
      const spareTire = new THREE.Mesh(new THREE.CylinderGeometry(wheelRadius * 0.92, wheelRadius * 0.92, wheelWidth * 0.96, 18), rubberMaterial);
      spareTire.position.set(0, bodyBaseY + truckBedFloorRelY + wheelRadius * 0.56, truckBedRearZ + wheelRadius * 0.98);
      spareTire.rotation.x = 0.52;
      const spareRim = new THREE.Mesh(new THREE.CylinderGeometry(wheelRadius * 0.62, wheelRadius * 0.62, wheelWidth * 0.99, 14), rimLipMaterial);
      spareRim.position.copy(spareTire.position);
      spareRim.rotation.copy(spareTire.rotation);
      group.add(spareTire, spareRim);
    }
  } else {
    const trunkSample = sampleProfileSurface(silhouette.upperSurfacePoints, env.trunkMidZ);
    const trunkDeckW = deckWidthAtZ(env.trunkMidZ) * 0.70;
    if (!trunkType.includes("stock")) {
      const trunkMat = trunkType.includes("carbon")
        ? carbonMaterial
        : trunkType.includes("heritage")
        ? chromeMat
        : paintMaterial;
      const trunkLid = new THREE.Mesh(new THREE.BoxGeometry(trunkDeckW, 0.022, env.trunkLen), trunkMat);
      trunkLid.position.set(0, bodyBaseY + trunkSample.y + 0.012, env.trunkMidZ);
      trunkLid.rotation.x = trunkSample.pitch;
      group.add(trunkLid);

      if (trunkType.includes("ducktail") || trunkType.includes("gurney")) {
        const gurney = new THREE.Mesh(
          new THREE.BoxGeometry(trunkDeckW * 0.96, trunkType.includes("ducktail") ? 0.072 : 0.044, 0.044),
          carbonMaterial
        );
        gurney.position.set(0, bodyBaseY + trunkSample.y + 0.04, silhouette.tailZ + 0.14);
        gurney.rotation.x = -0.35;
        group.add(gurney);
      } else if (trunkType.includes("vented") || trunkType.includes("louver") || trunkType.includes("spine")) {
        for (let i = -1; i <= 1; i++) {
          const slot = new THREE.Mesh(new THREE.BoxGeometry(trunkDeckW * 0.68, 0.022, 0.056), matteDarkMaterial);
          slot.position.set(0, bodyBaseY + trunkSample.y + 0.024, env.trunkMidZ + i * (env.trunkLen * 0.25));
          slot.rotation.x = trunkSample.pitch + 0.22;
          group.add(slot);
        }
      }
    }
  }

  // Fender Vents anchored cleanly via flankXAtZ
  const fenderVentType = (cosmetics.fenderVents || "None").toLowerCase();
  if (fenderVentType !== "none") {
    const ventMat = fenderVentType.includes("alloy")
      ? chromeMat
      : fenderVentType.includes("body")
      ? paintMaterial
      : carbonMaterial;
    const ventZ = wheelbase * 0.23;
    const ventX = flankXAtZ(ventZ) + 0.002;
    for (const sx of [-1, 1]) {
      const surround = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.145, 0.23), matteDarkMaterial);
      surround.position.set(sx * ventX, bodyBaseY + carHeight * 0.24, ventZ);
      group.add(surround);
      for (let g = -1; g <= 1; g++) {
        const gill = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.105, 0.036), ventMat);
        gill.position.set(sx * (ventX + 0.008), bodyBaseY + carHeight * 0.24, ventZ + g * 0.065);
        gill.rotation.y = sx * 0.25;
        group.add(gill);
      }
    }
  }

  // Tow Hooks anchored cleanly to Nose & Tail Fascia
  const towHookType = (cosmetics.towHook || "None").toLowerCase();
  if (towHookType !== "none") {
    const towColor = towHookType.includes("cyan")
      ? 0x00f0ff
      : towHookType.includes("gold")
      ? 0xf59e0b
      : towHookType.includes("chrome")
      ? 0xe2e8f0
      : towHookType.includes("carbon")
      ? 0x1e293b
      : 0xef4444;
    const towMat = new THREE.MeshStandardMaterial({
      color: towColor,
      metalness: towHookType.includes("strap") || towHookType.includes("carbon") ? 0.2 : 0.85,
      roughness: 0.28,
      emissive: towHookType.includes("cyan") ? 0x00f0ff : 0x000000,
      emissiveIntensity: towHookType.includes("cyan") ? 0.5 : 0
    });
    const fHookX = frontFasciaW * 0.22;
    const rHookX = rearFasciaW * 0.22;
    if (towHookType.includes("strap")) {
      const fStrap = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.018, 0.12), towMat);
      fStrap.position.set(fHookX, bodyBaseY + env.noseLipY + 0.04, silhouette.noseZ + 0.06);
      const rStrap = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.018, 0.12), towMat);
      rStrap.position.set(-rHookX, bodyBaseY + 0.095, silhouette.tailZ - 0.055);
      group.add(fStrap, rStrap);
    } else {
      const fRing = new THREE.Mesh(new THREE.TorusGeometry(0.042, 0.012, 8, 14), towMat);
      fRing.rotation.x = Math.PI / 2;
      fRing.position.set(fHookX, bodyBaseY + env.noseLipY + 0.045, silhouette.noseZ + 0.065);
      const rRing = new THREE.Mesh(new THREE.TorusGeometry(0.042, 0.012, 8, 14), towMat);
      rRing.rotation.x = Math.PI / 2;
      rRing.position.set(-rHookX, bodyBaseY + 0.095, silhouette.tailZ - 0.06);
      group.add(fRing, rRing);
    }
  }

  // License Plates anchored cleanly to front & rear fascia envelopes
  const plateStyle = (cosmetics.plateStyle || "None").toLowerCase();
  if (plateStyle !== "none") {
    const isEuro = plateStyle.includes("euro");
    const isTilted = plateStyle.includes("jdm") || plateStyle.includes("tilted");
    const isCarbonFrame = plateStyle.includes("carbon") || plateStyle.includes("timed");
    const plateW = Math.min(rearFasciaW * 0.45, isEuro ? 0.42 : 0.28);
    const plateH = isEuro ? 0.10 : 0.135;
    const frameMat = isCarbonFrame ? carbonMaterial : chromeMat;
    const faceMat = new THREE.MeshStandardMaterial({
      color: plateStyle.includes("timed") ? 0x0f172a : 0xf8fafc,
      roughness: 0.35,
      metalness: 0.15
    });
    const rPlateGroup = new THREE.Group();
    rPlateGroup.add(new THREE.Mesh(new THREE.BoxGeometry(plateW + 0.022, plateH + 0.02, 0.014), frameMat));
    const rFace = new THREE.Mesh(new THREE.BoxGeometry(plateW, plateH, 0.018), faceMat);
    rFace.position.z = -0.002;
    rPlateGroup.add(rFace);
    if (plateStyle.includes("timed")) {
      const accentBar = new THREE.Mesh(
        new THREE.BoxGeometry(plateW * 0.85, 0.02, 0.02),
        new THREE.MeshStandardMaterial({ color: 0x00f0ff, emissive: 0x00f0ff, emissiveIntensity: 0.9 })
      );
      accentBar.position.set(0, plateH * 0.25, -0.004);
      rPlateGroup.add(accentBar);
    }
    rPlateGroup.position.set(0, bodyBaseY + Math.max(0.18, env.tailFasciaY - 0.12), silhouette.tailZ - 0.005);
    if (isTilted) rPlateGroup.rotation.x = 0.22;
    group.add(rPlateGroup);

    const fPlateGroup = rPlateGroup.clone();
    fPlateGroup.position.set(
      isTilted ? -frontFasciaW * 0.24 : 0,
      bodyBaseY + env.noseFaceY,
      silhouette.noseZ + (isBoxyCar ? 0.018 : 0.025)
    );
    fPlateGroup.rotation.y = isTilted ? -0.18 : 0;
    fPlateGroup.rotation.x = isTilted ? -0.16 : env.noseFacePitch * 0.5;
    group.add(fPlateGroup);
  }

  // 11. Reworked Per-Vehicle Rear Spoiler / Pickup Chase Rack / Cab-Top Wing / Bed-Rail GT Wing
  const spLower = spoilerType.toLowerCase();
  const hasSwanSpec = specIds.includes("spec-apex-swan") || spLower.includes("swan");
  const wingMountZ = silhouette.tailZ + (archetype === "boxer_track" ? 0.20 : isTruck ? 0.10 : 0.22);
  const deckSurface = sampleProfileSurface(silhouette.upperSurfacePoints, wingMountZ);
  const usableWingDeckW = deckWidthAtZ(wingMountZ);

  if (spLower !== "none") {
    const spoilerGroup = new THREE.Group();
    if (spLower.includes("chase") || spLower.includes("rollbar")) {
      // Heavy tubular Baja bed chase cage rising cleanly behind truck cab with overhead LED desert spots
      const barW = chassisWidth - 0.18;
      const barTopY = bodyBaseY + silhouette.roofY + 0.05;
      const barBaseY = bodyBaseY + truckBedFloorRelY + truckBedWallH;
      const barH = Math.max(0.38, barTopY - barBaseY);
      const cageMat = matteDarkMaterial;

      for (const sx of [-barW * 0.48, barW * 0.48]) {
        const mainHoopLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, barH, 10), cageMat);
        mainHoopLeg.position.set(sx, barBaseY + barH * 0.5, truckBedFrontZ - 0.14);
        const kickerLen = Math.hypot(truckBedLen * 0.52, barH);
        const kicker = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, kickerLen, 10), cageMat);
        kicker.position.set(sx, barBaseY + barH * 0.5, truckBedFrontZ - 0.14 - truckBedLen * 0.26);
        kicker.rotation.x = -Math.atan2(truckBedLen * 0.52, barH);
        spoilerGroup.add(mainHoopLeg, kicker);
      }
      const topCrossBar = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, barW * 0.96, 10), cageMat);
      topCrossBar.rotation.z = Math.PI / 2;
      topCrossBar.position.set(0, barTopY, truckBedFrontZ - 0.14);
      spoilerGroup.add(topCrossBar);

      if (spLower.includes("spot") || spLower.includes("chase")) {
        const spotMat = new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xfacc15, emissiveIntensity: 2.2 });
        for (const lx of [-barW * 0.30, -barW * 0.10, barW * 0.10, barW * 0.30]) {
          const pod = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.068, 0.058, 12), matteDarkMaterial);
          pod.rotation.x = Math.PI / 2;
          pod.position.set(lx, barTopY + 0.055, truckBedFrontZ - 0.11);
          const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 0.016, 12), spotMat);
          lens.rotation.x = Math.PI / 2;
          lens.position.set(lx, barTopY + 0.055, truckBedFrontZ - 0.08);
          spoilerGroup.add(pod, lens);
        }
      }
      group.spoilerMesh = topCrossBar;
    } else if (spLower.includes("cab-top")) {
      const cabWingW = carWidth * silhouette.cabinWidthScale * 0.88;
      const cabWingGeom = createCurvedAirfoilWingGeom(cabWingW, 0.22, 0.042);
      const cabWing = new THREE.Mesh(cabWingGeom, carbonMaterial);
      cabWing.position.set(0, bodyBaseY + silhouette.roofY + 0.08, silhouette.roofZ - carLength * 0.09);
      cabWing.rotation.x = -0.10;
      for (const px of [-cabWingW * 0.32, cabWingW * 0.32]) {
        const pylon = new THREE.Mesh(new THREE.BoxGeometry(0.034, 0.09, 0.08), carbonMaterial);
        pylon.position.set(px, bodyBaseY + silhouette.roofY + 0.04, silhouette.roofZ - carLength * 0.09);
        spoilerGroup.add(pylon);
      }
      spoilerGroup.add(cabWing);
      group.spoilerMesh = cabWing;
    } else if (spLower.includes("ducktail") || spLower.includes("lip") || spLower.includes("wicker")) {
      const lipHeight = spLower.includes("ducktail") ? 0.18 : spLower.includes("wicker") ? 0.135 : 0.09;
      const lipSpan = usableWingDeckW * 0.86;
      const lipGeom = getCachedGeom(`duck|${lipSpan.toFixed(2)}|${lipHeight.toFixed(2)}`, () => {
        const lipShape = new THREE.Shape();
        lipShape.moveTo(0.08, 0);
        lipShape.quadraticCurveTo(0.0, lipHeight * 0.55, -0.10, lipHeight);
        lipShape.lineTo(-0.14, lipHeight - 0.028);
        lipShape.quadraticCurveTo(-0.04, lipHeight * 0.35, 0.02, -0.02);
        lipShape.closePath();

        const g = new THREE.ExtrudeGeometry(lipShape, {
          steps: 1,
          depth: lipSpan,
          curveSegments: 12,
          bevelEnabled: true,
          bevelSize: 0.014,
          bevelThickness: 0.018,
          bevelSegments: 2
        });
        g.translate(0, 0, -lipSpan / 2);
        g.rotateY(-Math.PI / 2);
        return g;
      });

      const lipMat = spLower.includes("chrome") || spLower.includes("brass")
        ? chromeMat
        : spLower.includes("ducktail")
        ? paintMaterial
        : carbonMaterial;
      const lipMesh = new THREE.Mesh(lipGeom, lipMat);
      spoilerGroup.add(lipMesh);
      if (spLower.includes("wicker")) {
        const acrylicStrip = new THREE.Mesh(
          new THREE.BoxGeometry(lipSpan * 0.94, 0.056, 0.016),
          new THREE.MeshPhysicalMaterial({ color: 0x0f172a, metalness: 0.4, roughness: 0.1, transparent: true, opacity: 0.72 })
        );
        acrylicStrip.position.set(0, lipHeight + 0.014, -0.11);
        spoilerGroup.add(acrylicStrip);
      }
      spoilerGroup.position.set(0, bodyBaseY + deckSurface.y - 0.012, silhouette.tailZ + (isTruck ? 0.085 : 0.15));
      group.spoilerMesh = lipMesh;
    } else {
      const isHyper = spLower.includes("hyper") || spLower.includes("timeattack") || spLower.includes("dual-plane") || hasSwanSpec || spLower.includes("active") || spLower.includes("drs");
      const isBlade = spLower.includes("blade") && !hasSwanSpec;
      const isChassisMount = spLower.includes("chassis") || spLower.includes("drag");
      const wingWidth = Math.max(rearFasciaW * 0.96, carWidth * (isHyper ? 1.12 : isBlade ? 0.92 : 1.02));
      const wingDepth = isBlade ? 0.21 : isHyper ? 0.34 : 0.30;
      const strutHeight = isChassisMount ? 0.50 : isHyper ? 0.40 : isBlade ? 0.14 : 0.33;
      // Anchor pylons strictly onto truck bedside rails when mounted on a pickup!
      const pylonX = isTruck
        ? chassisWidth * 0.5 - truckBedWallT * 0.5
        : Math.min(wingWidth * 0.27, usableWingDeckW * 0.30);

      const wingGeom = createCurvedAirfoilWingGeom(wingWidth, wingDepth, isHyper ? 0.065 : 0.046);
      const wingMesh = new THREE.Mesh(wingGeom, spLower.includes("aluminum") ? chromeMat : carbonMaterial);

      if (hasSwanSpec) {
        const swanGeom = createCurvedSwanPylonGeom();
        const ls = new THREE.Mesh(swanGeom, carbonMaterial);
        ls.position.set(-pylonX, 0, 0.04);
        const rs = new THREE.Mesh(swanGeom, carbonMaterial);
        rs.position.set(pylonX, 0, 0.04);
        spoilerGroup.add(ls, rs);
      } else {
        const strutGeom = new THREE.BoxGeometry(0.042, strutHeight, 0.105);
        const leftStrut = new THREE.Mesh(strutGeom, carbonMaterial);
        leftStrut.position.set(-pylonX, strutHeight / 2, 0.02);
        leftStrut.rotation.x = -0.18;
        const rightStrut = new THREE.Mesh(strutGeom, carbonMaterial);
        rightStrut.position.set(pylonX, strutHeight / 2, 0.02);
        rightStrut.rotation.x = -0.18;
        spoilerGroup.add(leftStrut, rightStrut);
      }

      wingMesh.position.set(0, strutHeight, -0.02);
      wingMesh.rotation.x = isHyper ? -0.10 : -0.05;
      spoilerGroup.add(wingMesh);

      if (isHyper) {
        const upperGeom = createCurvedAirfoilWingGeom(wingWidth * 0.94, 0.175, 0.038);
        const upperElement = new THREE.Mesh(upperGeom, paintMaterial);
        upperElement.position.set(0, strutHeight + 0.105, -0.14);
        upperElement.rotation.x = -0.22;
        spoilerGroup.add(upperElement);
      }

      if (!isBlade) {
        const epGeom = getCachedGeom(`wing_ep|${wingDepth.toFixed(2)}`, () => {
          const epShape = new THREE.Shape();
          epShape.moveTo(wingDepth * 0.55, 0.14);
          epShape.quadraticCurveTo(0, 0.2, -wingDepth * 0.65, 0.16);
          epShape.lineTo(-wingDepth * 0.55, -0.16);
          epShape.quadraticCurveTo(0, -0.18, wingDepth * 0.45, -0.1);
          epShape.closePath();
          const g = new THREE.ExtrudeGeometry(epShape, { depth: 0.03, curveSegments: 10, bevelEnabled: false });
          g.translate(0, 0, -0.015);
          g.rotateY(-Math.PI / 2);
          return g;
        });

        const leftEndplate = new THREE.Mesh(epGeom, paintMaterial);
        leftEndplate.position.set(-wingWidth / 2, strutHeight, -0.02);
        const rightEndplate = new THREE.Mesh(epGeom, paintMaterial);
        rightEndplate.position.set(wingWidth / 2, strutHeight, -0.02);
        spoilerGroup.add(leftEndplate, rightEndplate);
      }

      spoilerGroup.position.set(0, bodyBaseY + deckSurface.y - 0.02, silhouette.tailZ + (isTruck ? 0.18 : isChassisMount ? 0.1 : 0.22));
      group.spoilerMesh = wingMesh;
    }

    spoilerGroup.castShadow = true;
    group.add(spoilerGroup);
  }

  // 12. Wheels & Tires (Cached Geometries + Track Flush Alignment + Live Stripe Refs)
  const rimStyleLower = (cosmetics.rimStyle || "Forged 5-Spoke").toLowerCase();
  const spokeCount =
    rimStyleLower.includes("mesh") || rimStyleLower.includes("starlight") ? 10 :
    rimStyleLower.includes("te37") ? 6 :
    rimStyleLower.includes("turbine") ? 8 :
    rimStyleLower.includes("carbon aero") ? 4 : 5;

  const tireStripeHex = getTireStripeHex(cosmetics.tireStyle || "White Lettering");
  const rotorTier = (parts?.brakeRotors || "Sport").toLowerCase();
  const rotorStyleLow = (cosmetics.brakeRotorStyle || "Cross-Drilled").toLowerCase();
  const hubStyleLow = (cosmetics.wheelHubStyle || "Centerlock Hex Nut").toLowerCase();
  const rotorRadius = rotorTier === "exotic" ? wheelRadius * 0.62 : rotorTier === "race" ? wheelRadius * 0.56 : wheelRadius * 0.48;
  const rotorMat = rotorTier === "exotic" || rotorStyleLow.includes("carbon-ceramic") ? carbonMaterial : chromeMat;
  const goldHatMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.9, roughness: 0.2 });

  const tireStripeMats: THREE.MeshStandardMaterial[] = [];
  const sharedTireStripeMat = new THREE.MeshStandardMaterial({
    color: tireStripeHex ?? 0xf8fafc,
    emissive: tireStripeHex ?? 0xf8fafc,
    emissiveIntensity: 0.35,
    transparent: tireStripeHex === null,
    opacity: tireStripeHex === null ? 0 : 1
  });
  tireStripeMats.push(sharedTireStripeMat);

  const isKnobbyTire = isTrophyTruck || (cosmetics.tireStyle || "").toLowerCase().includes("knobby") || (cosmetics.tireStyle || "").toLowerCase().includes("baja");

  function createWheel(side: "left" | "right", wWidth: number): THREE.Group {
    const wheelGroup = new THREE.Group();
    const xSign = side === "left" ? -1 : 1;

    const tireGeom = getCachedGeom(`tire|${wheelRadius}|${wWidth.toFixed(3)}`, () => {
      const g = new THREE.CylinderGeometry(wheelRadius, wheelRadius, wWidth, 22);
      g.rotateZ(Math.PI / 2);
      return g;
    });
    const tireMesh = new THREE.Mesh(tireGeom, rubberMaterial);
    tireMesh.castShadow = true;
    wheelGroup.add(tireMesh);

    if (isKnobbyTire) {
      const lugGeom = getCachedGeom(`treadlug|${wWidth.toFixed(2)}`, () => new THREE.BoxGeometry(wWidth * 0.92, 0.045, 0.068));
      for (let i = 0; i < 14; i++) {
        const angle = (i * Math.PI * 2) / 14;
        const lug = new THREE.Mesh(lugGeom, matteDarkMaterial);
        lug.position.set(0, Math.cos(angle) * (wheelRadius + 0.008), Math.sin(angle) * (wheelRadius + 0.008));
        lug.rotation.x = -angle;
        wheelGroup.add(lug);
      }
    }

    const barrelGeom = getCachedGeom(`barrel|${wheelRadius}|${wWidth.toFixed(3)}`, () => {
      const g = new THREE.CylinderGeometry(wheelRadius * 0.72, wheelRadius * 0.72, wWidth * 1.01, 18);
      g.rotateZ(Math.PI / 2);
      return g;
    });
    wheelGroup.add(new THREE.Mesh(barrelGeom, carbonMaterial));

    const lipGeom = getCachedGeom(`lip|${wheelRadius}`, () => {
      const g = new THREE.TorusGeometry(wheelRadius * 0.72, 0.02, 8, 20);
      g.rotateY(Math.PI / 2);
      return g;
    });
    const lipMesh = new THREE.Mesh(lipGeom, rimLipMaterial);
    lipMesh.position.x = xSign * (wWidth * 0.505);
    wheelGroup.add(lipMesh);

    const stripeGeom = getCachedGeom(`tstripe|${wheelRadius}`, () => {
      const g = new THREE.TorusGeometry(wheelRadius * 0.86, 0.015, 6, 22);
      g.rotateY(Math.PI / 2);
      return g;
    });
    const stripeMesh = new THREE.Mesh(stripeGeom, sharedTireStripeMat);
    stripeMesh.position.x = xSign * (wWidth * 0.508);
    wheelGroup.add(stripeMesh);

    if (archetype === "cyber_hyper" && rimStyleLower.includes("turbine")) {
      const discGeom = getCachedGeom(`turbdisc|${wheelRadius}`, () => {
        const g = new THREE.CylinderGeometry(wheelRadius * 0.68, wheelRadius * 0.68, 0.025, 18);
        g.rotateZ(Math.PI / 2);
        return g;
      });
      const disc = new THREE.Mesh(discGeom, carbonMaterial);
      disc.position.x = xSign * (wWidth * 0.45);
      wheelGroup.add(disc);
    } else {
      const spokeThick = rimStyleLower.includes("carbon aero") ? 0.095 : rimStyleLower.includes("mesh") || rimStyleLower.includes("starlight") ? 0.025 : 0.045;
      const spokeGeom = getCachedGeom(`spoke|${wheelRadius}|${spokeThick}`, () => new THREE.BoxGeometry(0.03, wheelRadius * 0.68, spokeThick));
      for (let s = 0; s < spokeCount; s++) {
        const spoke = new THREE.Mesh(spokeGeom, rimSpokeMaterial);
        spoke.rotation.x = (s * Math.PI * 2) / spokeCount;
        if (rimStyleLower.includes("turbine")) spoke.rotation.z = 0.18 * xSign;
        spoke.position.x = xSign * (wWidth * 0.44);
        wheelGroup.add(spoke);
      }
    }

    const hubMat = hubStyleLow.includes("gold") ? goldHatMat : hubStyleLow.includes("carbon") ? carbonMaterial : rimLipMaterial;
    const hubSegs = hubStyleLow.includes("centerlock") ? 6 : 10;
    const hubGeom = getCachedGeom(`hub|${wWidth.toFixed(3)}|${hubSegs}`, () => {
      const g = new THREE.CylinderGeometry(0.072, 0.072, wWidth * 1.05, hubSegs);
      g.rotateZ(Math.PI / 2);
      return g;
    });
    wheelGroup.add(new THREE.Mesh(hubGeom, hubMat));

    if (hubStyleLow.includes("5-lug") || hubStyleLow.includes("stud")) {
      const lugGeom = getCachedGeom("lug_v1", () => {
        const g = new THREE.CylinderGeometry(0.012, 0.012, 0.03, 6);
        g.rotateZ(Math.PI / 2);
        return g;
      });
      const lugMat = hubStyleLow.includes("titanium") ? rimLipMaterial : chromeMat;
      for (let l = 0; l < 5; l++) {
        const la = (l * Math.PI * 2) / 5;
        const lug = new THREE.Mesh(lugGeom, lugMat);
        lug.position.set(xSign * (wWidth * 0.47), Math.cos(la) * 0.095, Math.sin(la) * 0.095);
        wheelGroup.add(lug);
      }
    }

    const rotorSegs = rotorStyleLow.includes("wave") ? 12 : 18;
    const rotorGeom = getCachedGeom(`rotor|${rotorRadius.toFixed(3)}|${rotorSegs}`, () => {
      const g = new THREE.CylinderGeometry(rotorRadius, rotorRadius, 0.032, rotorSegs);
      g.rotateZ(Math.PI / 2);
      return g;
    });
    const rotor = new THREE.Mesh(rotorGeom, rotorMat);
    rotor.position.x = xSign * (wWidth * 0.12);
    wheelGroup.add(rotor);

    if (rotorStyleLow.includes("gold")) {
      const hatRing = new THREE.Mesh(new THREE.CylinderGeometry(rotorRadius * 0.48, rotorRadius * 0.48, 0.042, 14), goldHatMat);
      hatRing.rotation.z = Math.PI / 2;
      hatRing.position.x = xSign * (wWidth * 0.13);
      wheelGroup.add(hatRing);
    }

    const caliperGeom = getCachedGeom(`caliper|${wWidth.toFixed(3)}`, () => new THREE.BoxGeometry(wWidth * 0.45, 0.12, 0.16));
    const caliperMesh = new THREE.Mesh(caliperGeom, caliperMaterial);
    caliperMesh.position.set(xSign * (wWidth * 0.18), wheelRadius * 0.38, 0);
    wheelGroup.add(caliperMesh);

    return wheelGroup;
  }

  // Fit wheel track cleanly inside/flush with each vehicle's front & rear fenders
  const frontTrackX = Math.max(trackWidth / 2, flankXAtZ(wheelbase / 2) - frontWheelWidth * 0.28 + (widebodyFront || isBodyKitWide ? 0.05 : 0));
  const rearTrackX = Math.max(trackWidth / 2, flankXAtZ(-wheelbase / 2) - rearWheelWidth * 0.28 + (widebodySkirts || isBodyKitWide ? 0.055 : 0));

  const frontLeft = createWheel("left", frontWheelWidth);
  frontLeft.position.set(-frontTrackX, wheelRadius, wheelbase / 2);
  group.add(frontLeft);
  group.frontLeftWheel = frontLeft;

  const frontRight = createWheel("right", frontWheelWidth);
  frontRight.position.set(frontTrackX, wheelRadius, wheelbase / 2);
  group.add(frontRight);
  group.frontRightWheel = frontRight;

  const rearLeft = createWheel("left", rearWheelWidth);
  rearLeft.position.set(-rearTrackX, wheelRadius, -wheelbase / 2);
  group.add(rearLeft);
  group.rearLeftWheel = rearLeft;

  const rearRight = createWheel("right", rearWheelWidth);
  rearRight.position.set(rearTrackX, wheelRadius, -wheelbase / 2);
  group.add(rearRight);
  group.rearRightWheel = rearRight;

  // 13. Per-Vehicle Headlights & Taillights (Fitted cleanly into nose/tail envelope!)
  const hlStyleLow = (cosmetics.headlightStyle || "Factory Projection").toLowerCase();
  const headlightYellowForced = hlStyleLow.includes("yellow");
  const headlightHex = headlightYellowForced ? 0xfacc15 : getHeadlightHex(cosmetics.headlights || "Electric Blue");
  const headlightMat = new THREE.MeshStandardMaterial({
    color: headlightHex,
    emissive: new THREE.Color(headlightHex),
    emissiveIntensity: 2.5
  });

  if (hlStyleLow.includes("laser bar") || (archetype === "cyber_hyper" && hlStyleLow.includes("factory"))) {
    const lightbar = new THREE.Mesh(new THREE.BoxGeometry(frontFasciaW * 0.88, 0.04, 0.065), headlightMat);
    lightbar.position.set(0, bodyBaseY + env.headlightY, env.headlightZ);
    group.add(lightbar);
  } else if (hlStyleLow.includes("halo") || hlStyleLow.includes("angel") || (archetype === "bmw_gt" && hlStyleLow.includes("factory"))) {
    const angelGeom = getCachedGeom("hl_angel_v1", () => new THREE.TorusGeometry(0.052, 0.013, 8, 16));
    for (const sx of [-1, 1]) {
      for (const frac of [0.24, 0.36]) {
        const ring = new THREE.Mesh(angelGeom, headlightMat);
        ring.position.set(sx * frontFasciaW * frac, bodyBaseY + env.headlightY, env.headlightZ + 0.004);
        ring.rotation.y = isBoxyCar ? 0 : sx * 0.12;
        group.add(ring);
      }
    }
  } else if (archetype === "boxer_track" || archetype === "vintage_speedster") {
    // Classic tilted oval/round Porsche lamps recessed cleanly onto the curved fender crest nose
    const roundGeom = getCachedGeom("hl_porsche_round_v1", () => new THREE.CylinderGeometry(0.092, 0.098, 0.055, 16));
    const bezelGeom = getCachedGeom("hl_porsche_bezel_v1", () => new THREE.TorusGeometry(0.095, 0.012, 8, 18));
    for (const sx of [-1, 1]) {
      const lampX = sx * frontFasciaW * 0.36;
      const lamp = new THREE.Mesh(roundGeom, headlightMat);
      lamp.rotation.x = Math.PI / 2 - 0.38;
      lamp.rotation.z = sx * -0.14;
      lamp.position.set(lampX, bodyBaseY + env.headlightY, env.headlightZ);
      const bezel = new THREE.Mesh(bezelGeom, chromeMat);
      bezel.rotation.x = -0.38;
      bezel.rotation.y = sx * 0.14;
      bezel.position.set(lampX, bodyBaseY + env.headlightY + 0.008, env.headlightZ + 0.015);
      group.add(lamp, bezel);

      if (hlStyleLow.includes("x-cross")) {
        for (const angle of [0.78, -0.78]) {
          const tape = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.016, 0.02), matteDarkMaterial);
          tape.position.set(lampX, bodyBaseY + env.headlightY + 0.012, env.headlightZ + 0.025);
          tape.rotation.x = -0.38;
          tape.rotation.z = angle;
          group.add(tape);
        }
      }
    }
  } else {
    const hlW = Math.min(frontFasciaW * 0.22, hlStyleLow.includes("matrix") || archetype === "stealth_fighter" ? 0.36 : 0.28);
    const hlH = hlStyleLow.includes("matrix") || archetype === "stealth_fighter" || archetype === "italian_super" || archetype === "ferrari_berlinetta" ? 0.046 : 0.072;
    const headlightGeom = new THREE.BoxGeometry(hlW, hlH, 0.075);
    const hlYaw = isBoxyCar ? 0 : 0.14;
    const leftHeadlight = new THREE.Mesh(headlightGeom, headlightMat);
    leftHeadlight.position.set(-frontFasciaW * 0.34, bodyBaseY + env.headlightY, env.headlightZ);
    leftHeadlight.rotation.y = -hlYaw;
    const rightHeadlight = new THREE.Mesh(headlightGeom, headlightMat);
    rightHeadlight.position.set(frontFasciaW * 0.34, bodyBaseY + env.headlightY, env.headlightZ);
    rightHeadlight.rotation.y = hlYaw;
    group.add(leftHeadlight, rightHeadlight);
    if (hlStyleLow.includes("x-cross")) {
      for (const sx of [-1, 1]) {
        for (const angle of [0.78, -0.78]) {
          const tape = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.015, 0.02), matteDarkMaterial);
          tape.position.set(sx * frontFasciaW * 0.34, bodyBaseY + env.headlightY, env.headlightZ + 0.036);
          tape.rotation.z = angle;
          group.add(tape);
        }
      }
    }
  }

  // Taillights fitted cleanly inside rearFasciaW
  const tailStrLow = (cosmetics.taillights || "Factory Ruby Red").toLowerCase();
  const taillightStyleSpec = getTaillightStyle(cosmetics.taillights || "Factory Ruby Red");
  const taillightMat = new THREE.MeshStandardMaterial({
    color: taillightStyleSpec.color,
    emissive: new THREE.Color(taillightStyleSpec.emissive),
    emissiveIntensity: taillightStyleSpec.intensity
  });

  if (tailStrLow.includes("afterburner") || (archetype === "nissan_gtr" && tailStrLow.includes("factory"))) {
    const outerRingGeom = getCachedGeom("tl_gtr_out", () => new THREE.TorusGeometry(0.08, 0.021, 8, 16));
    const innerRingGeom = getCachedGeom("tl_gtr_in", () => new THREE.TorusGeometry(0.062, 0.019, 8, 16));
    [
      { x: -rearFasciaW * 0.34, g: outerRingGeom },
      { x: -rearFasciaW * 0.21, g: innerRingGeom },
      { x: rearFasciaW * 0.21, g: innerRingGeom },
      { x: rearFasciaW * 0.34, g: outerRingGeom }
    ].forEach((spec, idx) => {
      const ring = new THREE.Mesh(spec.g, taillightMat);
      ring.position.set(spec.x, bodyBaseY + env.tailFasciaY, silhouette.tailZ - 0.008);
      group.add(ring);
      if (idx === 0) group.taillightMesh = ring;
    });
  } else if ((archetype === "jdm_tuner" || archetype === "ferrari_berlinetta") && tailStrLow.includes("factory")) {
    const ringGeom = getCachedGeom("tl_round_v1", () => new THREE.TorusGeometry(0.074, 0.021, 8, 16));
    [-rearFasciaW * 0.35, -rearFasciaW * 0.22, rearFasciaW * 0.22, rearFasciaW * 0.35].forEach((tx, idx) => {
      const ring = new THREE.Mesh(ringGeom, taillightMat);
      ring.position.set(tx, bodyBaseY + env.tailFasciaY, silhouette.tailZ - 0.004);
      group.add(ring);
      if (idx === 0) group.taillightMesh = ring;
    });
  } else if (tailStrLow.includes("tri-bar") || ((archetype === "american_muscle" || isTruck) && tailStrLow.includes("factory"))) {
    const barH = isTruck ? 0.22 : 0.125;
    const barY = isTruck ? bodyBaseY + truckBedWallCenterRelY : bodyBaseY + env.tailFasciaY;
    const barZ = isTruck ? truckBedRearZ - 0.01 : silhouette.tailZ - 0.004;
    const barGeom = new THREE.BoxGeometry(0.085, barH, 0.055);
    [-rearFasciaW * 0.42, -rearFasciaW * 0.35, rearFasciaW * 0.35, rearFasciaW * 0.42].forEach((tx, idx) => {
      const bar = new THREE.Mesh(barGeom, taillightMat);
      bar.position.set(tx, barY, barZ);
      group.add(bar);
      if (idx === 0) group.taillightMesh = bar;
    });
  } else if (archetype === "bmw_gt" && tailStrLow.includes("factory")) {
    // Classic Older Boxy BMW Twin Rectangular Multi-Segment Taillight Clusters
    const clusterGeom = new THREE.BoxGeometry(rearFasciaW * 0.26, 0.105, 0.048);
    for (const sx of [-1, 1]) {
      const housing = new THREE.Mesh(new THREE.BoxGeometry(rearFasciaW * 0.28, 0.12, 0.036), matteDarkMaterial);
      housing.position.set(sx * rearFasciaW * 0.28, bodyBaseY + env.tailFasciaY, silhouette.tailZ - 0.002);
      const bar = new THREE.Mesh(clusterGeom, taillightMat);
      bar.position.set(sx * rearFasciaW * 0.28, bodyBaseY + env.tailFasciaY, silhouette.tailZ - 0.01);
      group.add(housing, bar);
      if (sx === -1) group.taillightMesh = bar;
    }
  } else if (tailStrLow.includes("oled") || tailStrLow.includes("honeycomb")) {
    for (const sx of [-1, 1]) {
      for (let bx = 0; bx < 3; bx++) {
        const cell = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.034, 0.055, 6), taillightMat);
        cell.rotation.x = Math.PI / 2;
        cell.position.set(sx * (rearFasciaW * 0.22 + bx * 0.088), bodyBaseY + env.tailFasciaY, silhouette.tailZ - 0.004);
        group.add(cell);
        if (sx === -1 && bx === 0) group.taillightMesh = cell;
      }
    }
  } else {
    const tailW = archetype === "cyber_hyper" || archetype === "boxer_track" || tailStrLow.includes("cyber") ? rearFasciaW * 0.86 : rearFasciaW * 0.78;
    const tailH = archetype === "cyber_hyper" || archetype === "boxer_track" || tailStrLow.includes("cyber") ? 0.042 : 0.056;
    const taillightGeom = new THREE.BoxGeometry(tailW, tailH, 0.055);
    const taillightMesh = new THREE.Mesh(taillightGeom, taillightMat);
    taillightMesh.position.set(0, bodyBaseY + env.tailFasciaY, silhouette.tailZ - 0.004);
    group.add(taillightMesh);
    group.taillightMesh = taillightMesh;
  }

  // 14. Cached Underglow Group (Always mounted cleanly & toggled via liveRefs for zero-rebuild color/on-off changes!)
  const underglowGroup = new THREE.Group();
  underglowGroup.visible = Boolean(underglowHex);
  const initGlowColor = new THREE.Color(underglowHex || "#00f0ff");
  const underglowSideLights: THREE.PointLight[] = [];
  let underglowLight: THREE.PointLight | undefined;

  if (!options?.disablePointLights) {
    underglowLight = new THREE.PointLight(initGlowColor, 2.2, 4.4);
    underglowLight.position.set(0, 0.14, 0);
    underglowGroup.add(underglowLight);
    group.underglowLight = underglowLight;

    for (const sx of [-1, 1]) {
      const sideLight = new THREE.PointLight(initGlowColor, 1.35, 2.4);
      sideLight.position.set(sx * (chassisWidth * 0.56), 0.14, 0);
      underglowGroup.add(sideLight);
      underglowSideLights.push(sideLight);
    }
  }

  let underglowPlaneMat: THREE.MeshBasicMaterial | undefined;
  const sharedGlowTex = getSharedUnderglowTexture();
  if (sharedGlowTex) {
    const glowPlaneGeom = new THREE.PlaneGeometry(carWidth * 1.92, carLength * 1.32);
    underglowPlaneMat = new THREE.MeshBasicMaterial({
      color: initGlowColor,
      map: sharedGlowTex,
      transparent: true,
      opacity: 0.78,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    const glowPlane = new THREE.Mesh(glowPlaneGeom, underglowPlaneMat);
    glowPlane.rotation.x = -Math.PI / 2;
    glowPlane.position.y = 0.018;
    underglowGroup.add(glowPlane);
  }
  group.add(underglowGroup);

  group.liveRefs = {
    paintMaterial,
    glassMaterial,
    rimSpokeMaterial,
    rimLipMaterial,
    caliperMaterial,
    headlightMat,
    taillightMat,
    tireStripeMats,
    underglowLight,
    underglowSideLights,
    underglowPlaneMat,
    underglowGroup,
    hasRollCage,
    headlightYellowForced
  };

  return group;
}
