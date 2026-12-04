/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Pooled Offscreen 3D Thumbnail Renderer
 * Uses a SINGLE shared offscreen Three.js WebGLRenderer to capture high-resolution
 * 3D snapshots of parts & cosmetics into cached Data URLs, avoiding browser WebGL
 * context exhaustion, backbuffer resize thrashing, and main-thread stalls.
 */

import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { create3DPartMesh, Part3DOptions } from "./Part3DFactory";
import { create3DVehicleMesh } from "./Car3DFactory";
import { Vehicle, VehicleCosmetics, VehicleParts } from "../../types";

const thumbnailCache = new Map<string, string>();
let sharedRenderer: THREE.WebGLRenderer | null = null;
let sharedScene: THREE.Scene | null = null;
let sharedCamera: THREE.PerspectiveCamera | null = null;
let sharedEnvTexture: THREE.Texture | null = null;
let lastRendererW = 0;
let lastRendererH = 0;
let cachedSoftwareGl: boolean | null = null;
let cachedImageMime: "image/webp" | "image/png" | null = null;

const scratchBox = new THREE.Box3();
const scratchCenter = new THREE.Vector3();
const scratchSize = new THREE.Vector3();

function detectSoftwareGl(): boolean {
  if (cachedSoftwareGl !== null) return cachedSoftwareGl;
  try {
    const gl = document.createElement("canvas").getContext("webgl2");
    if (!gl) {
      cachedSoftwareGl = true;
      return true;
    }
    const ext = gl.getExtension("WEBGL_debug_renderer_info");
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension("WEBGL_lose_context")?.loseContext();
    cachedSoftwareGl = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    cachedSoftwareGl = false;
  }
  return cachedSoftwareGl;
}

function getFastImageMime(): "image/webp" | "image/png" {
  if (cachedImageMime) return cachedImageMime;
  try {
    const test = document.createElement("canvas");
    test.width = 2;
    test.height = 2;
    const out = test.toDataURL("image/webp", 0.85);
    cachedImageMime = out.startsWith("data:image/webp") ? "image/webp" : "image/png";
  } catch {
    cachedImageMime = "image/png";
  }
  return cachedImageMime;
}

function ensureRenderer(width: number, height: number) {
  const isSoft = detectSoftwareGl();
  if (!sharedRenderer) {
    sharedRenderer = new THREE.WebGLRenderer({
      antialias: !isSoft,
      alpha: true,
      preserveDrawingBuffer: true,
      powerPreference: "low-power"
    });
    sharedRenderer.outputColorSpace = THREE.SRGBColorSpace;
    sharedRenderer.toneMapping = THREE.ACESFilmicToneMapping;
    sharedRenderer.toneMappingExposure = 1.25;
  }
  if (lastRendererW !== width || lastRendererH !== height) {
    sharedRenderer.setSize(width, height, false);
    lastRendererW = width;
    lastRendererH = height;
  }

  if (!sharedScene) {
    sharedScene = new THREE.Scene();

    const pmremGenerator = new THREE.PMREMGenerator(sharedRenderer);
    pmremGenerator.compileEquirectangularShader();
    const roomEnv = new RoomEnvironment();
    const envTarget = pmremGenerator.fromScene(roomEnv, 0.04);
    sharedEnvTexture = envTarget.texture;
    sharedScene.environment = sharedEnvTexture;
    roomEnv.dispose();
    pmremGenerator.dispose();

    const hemi = new THREE.HemisphereLight(0xf8fafc, 0x0f172a, 1.35);
    sharedScene.add(hemi);

    const key = new THREE.DirectionalLight(0xffffff, 2.2);
    key.position.set(5, 7, 5);
    sharedScene.add(key);

    const cyanRim = new THREE.DirectionalLight(0x00f0ff, 1.45);
    cyanRim.position.set(-5, 2, -4);
    sharedScene.add(cyanRim);

    const warmFill = new THREE.DirectionalLight(0xf59e0b, 0.85);
    warmFill.position.set(3, -1, -5);
    sharedScene.add(warmFill);
  }

  if (!sharedCamera) {
    sharedCamera = new THREE.PerspectiveCamera(36, width / height, 0.1, 60);
  } else if (Math.abs(sharedCamera.aspect - width / height) > 0.001) {
    sharedCamera.aspect = width / height;
    sharedCamera.updateProjectionMatrix();
  }

  return { renderer: sharedRenderer, scene: sharedScene, camera: sharedCamera };
}

function disposeObject3D(obj: THREE.Object3D) {
  obj.traverse((child) => {
    const mesh = child as THREE.Mesh;
    if (mesh.geometry && !mesh.geometry.userData?.sharedGeom) {
      mesh.geometry.dispose();
    }
    if (mesh.material) {
      const disposeMat = (m: THREE.Material) => {
        const std = m as THREE.MeshStandardMaterial;
        if (std.map && !std.map.userData?.sharedTex) std.map.dispose();
        if (std.emissiveMap && !std.emissiveMap.userData?.sharedTex) std.emissiveMap.dispose();
        if (std.roughnessMap && !std.roughnessMap.userData?.sharedTex) std.roughnessMap.dispose();
        m.dispose();
      };
      if (Array.isArray(mesh.material)) {
        mesh.material.forEach(disposeMat);
      } else {
        disposeMat(mesh.material);
      }
    }
  });
}

export function buildPartThumbnailKey(
  options: Part3DOptions,
  width = 128,
  height = 92
): string {
  return `part|${options.category}|${options.variant || ""}|${options.accentColor || ""}|${options.tier || ""}|${width}x${height}`;
}

export function getCachedPartThumbnail(
  options: Part3DOptions,
  width = 128,
  height = 92
): string | undefined {
  return thumbnailCache.get(buildPartThumbnailKey(options, width, height));
}

interface PendingThumbTask {
  key: string;
  options: Part3DOptions;
  width: number;
  height: number;
  listeners: Set<(url: string) => void>;
}

const pendingThumbMap = new Map<string, PendingThumbTask>();
const pendingThumbQueue: string[] = [];
let thumbDrainRaf = 0;

function renderPartThumbnailNow(
  options: Part3DOptions,
  width: number,
  height: number,
  key: string
): string {
  const cached = thumbnailCache.get(key);
  if (cached) return cached;

  try {
    const { renderer, scene, camera } = ensureRenderer(width, height);
    const meshGroup = create3DPartMesh(options);

    scratchBox.setFromObject(meshGroup);
    scratchBox.getCenter(scratchCenter);
    scratchBox.getSize(scratchSize);
    meshGroup.position.sub(scratchCenter);

    const maxDim = Math.max(scratchSize.x, scratchSize.y, scratchSize.z, 0.9);
    const dist = maxDim * 1.95;
    camera.fov = 38;
    camera.updateProjectionMatrix();
    camera.position.set(dist * 0.78, dist * 0.56, dist * 0.85);
    camera.lookAt(0, 0, 0);

    scene.add(meshGroup);
    renderer.render(scene, camera);
    const mime = getFastImageMime();
    const dataUrl = renderer.domElement.toDataURL(mime, 0.86);
    scene.remove(meshGroup);
    disposeObject3D(meshGroup);

    thumbnailCache.set(key, dataUrl);
    return dataUrl;
  } catch (err) {
    console.warn("3D part thumbnail render fallback triggered:", err);
    return "";
  }
}

function scheduleThumbDrain() {
  if (thumbDrainRaf || pendingThumbQueue.length === 0) return;
  thumbDrainRaf = requestAnimationFrame(() => {
    thumbDrainRaf = 0;
    // Render strictly 1 uncancelled thumbnail per frame so UI interaction & main 3D car viewport never drop frames
    while (pendingThumbQueue.length > 0) {
      const nextKey = pendingThumbQueue.shift()!;
      const task = pendingThumbMap.get(nextKey);
      if (!task || task.listeners.size === 0) {
        pendingThumbMap.delete(nextKey);
        continue;
      }
      pendingThumbMap.delete(nextKey);
      const url = renderPartThumbnailNow(task.options, task.width, task.height, task.key);
      task.listeners.forEach((cb) => cb(url));
      break;
    }
    if (pendingThumbQueue.length > 0) {
      scheduleThumbDrain();
    }
  });
}

export function requestPartThumbnailAsync(
  options: Part3DOptions,
  width: number,
  height: number,
  onReady: (url: string) => void
): () => void {
  const key = buildPartThumbnailKey(options, width, height);
  const cached = thumbnailCache.get(key);
  if (cached) {
    onReady(cached);
    return () => {};
  }

  let task = pendingThumbMap.get(key);
  if (!task) {
    task = {
      key,
      options,
      width,
      height,
      listeners: new Set([onReady])
    };
    pendingThumbMap.set(key, task);
    pendingThumbQueue.push(key);
    scheduleThumbDrain();
  } else {
    task.listeners.add(onReady);
  }

  return () => {
    const existing = pendingThumbMap.get(key);
    if (existing) {
      existing.listeners.delete(onReady);
      if (existing.listeners.size === 0) {
        pendingThumbMap.delete(key);
      }
    }
  };
}

export function render3DPartThumbnail(options: Part3DOptions, width = 128, height = 92): string {
  const key = buildPartThumbnailKey(options, width, height);
  return renderPartThumbnailNow(options, width, height, key);
}

export function buildVehicleThumbnailKey(
  vehicle: Omit<Partial<Vehicle>, "cosmetics" | "parts"> & {
    cosmetics?: Partial<VehicleCosmetics>;
    parts?: Partial<VehicleParts>;
  },
  width = 340,
  height = 190
): string {
  const c = vehicle.cosmetics;
  return [
    "veh",
    vehicle.manufacturer || "",
    vehicle.model || "",
    c?.paintColor || "",
    c?.paintFinish || "",
    c?.underglow || "",
    c?.spoiler || "",
    c?.bodyKit || "",
    c?.bumperFront || "",
    c?.bumperRear || "",
    c?.sideSkirts || "",
    c?.exhaust || "",
    c?.roof || "",
    c?.trunk || "",
    c?.rimStyle || "",
    c?.outerRimColor || "",
    c?.hood || "",
    c?.bodyDecals || "",
    c?.decalPattern || "",
    c?.windshieldDecal || "",
    c?.caliperColor || "",
    c?.canards || "",
    c?.splitterRods || "",
    c?.headlightStyle || "",
    c?.taillights || "",
    c?.brakeRotorStyle || "",
    c?.wheelHubStyle || "",
    c?.interiorTrim || "",
    JSON.stringify(c?.customStickers || []),
    vehicle.parts?.forcedInduction || "",
    (vehicle.specializedPartIds || []).join(","),
    `${width}x${height}`
  ].join("|");
}

export function getCachedVehicleThumbnail(
  vehicle: Omit<Partial<Vehicle>, "cosmetics" | "parts"> & {
    cosmetics?: Partial<VehicleCosmetics>;
    parts?: Partial<VehicleParts>;
  },
  width = 340,
  height = 190
): string | undefined {
  return thumbnailCache.get(buildVehicleThumbnailKey(vehicle, width, height));
}

function renderVehicleThumbnailNow(
  vehicle: Omit<Partial<Vehicle>, "cosmetics" | "parts"> & {
    cosmetics?: Partial<VehicleCosmetics>;
    parts?: Partial<VehicleParts>;
  },
  width: number,
  height: number,
  key: string
): string {
  const cached = thumbnailCache.get(key);
  if (cached) return cached;

  try {
    const { renderer, scene, camera } = ensureRenderer(width, height);
    const meshGroup = create3DVehicleMesh(vehicle, { disablePointLights: true });

    meshGroup.rotation.y = 0.24;

    scratchBox.setFromObject(meshGroup);
    scratchBox.getCenter(scratchCenter);
    scratchBox.getSize(scratchSize);

    meshGroup.position.x -= scratchCenter.x;
    meshGroup.position.z -= scratchCenter.z;
    meshGroup.position.y -= scratchBox.min.y;

    const radius = Math.max(scratchSize.x, scratchSize.z) * 0.72;
    camera.fov = 32;
    camera.updateProjectionMatrix();
    camera.position.set(radius * 1.38, scratchSize.y * 1.18 + 0.35, radius * 1.58);
    camera.lookAt(0, scratchSize.y * 0.38, 0);

    scene.add(meshGroup);
    renderer.render(scene, camera);
    const mime = getFastImageMime();
    const dataUrl = renderer.domElement.toDataURL(mime, 0.86);
    scene.remove(meshGroup);
    disposeObject3D(meshGroup);

    thumbnailCache.set(key, dataUrl);
    return dataUrl;
  } catch (err) {
    console.warn("3D vehicle thumbnail render fallback triggered:", err);
    return "";
  }
}

interface PendingVehTask {
  key: string;
  vehicle: Omit<Partial<Vehicle>, "cosmetics" | "parts"> & {
    cosmetics?: Partial<VehicleCosmetics>;
    parts?: Partial<VehicleParts>;
  };
  width: number;
  height: number;
  listeners: Set<(url: string) => void>;
}

const pendingVehMap = new Map<string, PendingVehTask>();
const pendingVehQueue: string[] = [];
let vehDrainRaf = 0;

function scheduleVehDrain() {
  if (vehDrainRaf || pendingVehQueue.length === 0) return;
  vehDrainRaf = requestAnimationFrame(() => {
    vehDrainRaf = 0;
    while (pendingVehQueue.length > 0) {
      const nextKey = pendingVehQueue.shift()!;
      const task = pendingVehMap.get(nextKey);
      if (!task || task.listeners.size === 0) {
        pendingVehMap.delete(nextKey);
        continue;
      }
      pendingVehMap.delete(nextKey);
      const url = renderVehicleThumbnailNow(task.vehicle, task.width, task.height, task.key);
      task.listeners.forEach((cb) => cb(url));
      break;
    }
    if (pendingVehQueue.length > 0) {
      scheduleVehDrain();
    }
  });
}

export function requestVehicleThumbnailAsync(
  vehicle: Omit<Partial<Vehicle>, "cosmetics" | "parts"> & {
    cosmetics?: Partial<VehicleCosmetics>;
    parts?: Partial<VehicleParts>;
  },
  width: number,
  height: number,
  onReady: (url: string) => void
): () => void {
  const key = buildVehicleThumbnailKey(vehicle, width, height);
  const cached = thumbnailCache.get(key);
  if (cached) {
    onReady(cached);
    return () => {};
  }

  let task = pendingVehMap.get(key);
  if (!task) {
    task = {
      key,
      vehicle,
      width,
      height,
      listeners: new Set([onReady])
    };
    pendingVehMap.set(key, task);
    pendingVehQueue.push(key);
    scheduleVehDrain();
  } else {
    task.listeners.add(onReady);
  }

  return () => {
    const existing = pendingVehMap.get(key);
    if (existing) {
      existing.listeners.delete(onReady);
      if (existing.listeners.size === 0) {
        pendingVehMap.delete(key);
      }
    }
  };
}

export function render3DVehicleThumbnail(
  vehicle: Omit<Partial<Vehicle>, "cosmetics" | "parts"> & {
    cosmetics?: Partial<VehicleCosmetics>;
    parts?: Partial<VehicleParts>;
  },
  width = 340,
  height = 190
): string {
  const key = buildVehicleThumbnailKey(vehicle, width, height);
  return renderVehicleThumbnailNow(vehicle, width, height, key);
}
