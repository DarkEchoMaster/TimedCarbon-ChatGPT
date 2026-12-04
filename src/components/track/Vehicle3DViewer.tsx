/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Vehicle3DViewer Component
 * Interactive WebGL Three.js 3D viewport for vehicles and supercars.
 * Preserves camera angle when parts/cosmetics update live, supports studio lighting
 * presets, section camera focuses (full/tires/aero/front/rear/engine), and 3D burnout smoke.
 */

import React, { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { Vehicle, VehicleCosmetics, VehicleParts } from "../../types";
import { create3DVehicleMesh, update3DVehicleMaterials, Car3DMeshGroup } from "../track/Car3DFactory";
import { RotateCw, Eye } from "lucide-react";

export type ViewerLightingPreset = "studio" | "cyber" | "sunset" | "stealth";
export type ViewerFocusSection = "all" | "tires" | "aero" | "front" | "rear" | "engine";

let cachedSoftwareGl: boolean | null = null;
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
    return cachedSoftwareGl;
  } catch {
    cachedSoftwareGl = false;
    return false;
  }
}

interface Vehicle3DViewerProps {
  vehicle: Omit<Partial<Vehicle>, "cosmetics" | "parts"> & {
    cosmetics?: Partial<VehicleCosmetics>;
    parts?: Partial<VehicleParts>;
  };
  height?: number | string;
  autoRotate?: boolean;
  interactive?: boolean;
  showControls?: boolean;
  lightingPreset?: ViewerLightingPreset;
  focusSection?: ViewerFocusSection;
  isBurnoutActive?: boolean;
  className?: string;
}

function disposeObject3D(root: THREE.Object3D) {
  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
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

function getCameraAnglesForSection(section: ViewerFocusSection): {
  theta: number;
  phi: number;
  radius: number;
  lookY: number;
} {
  switch (section) {
    case "tires":
      return { theta: Math.PI / 2.25, phi: 0.17, radius: 5.1, lookY: 0.35 };
    case "aero":
    case "rear":
      return { theta: Math.PI * 0.84, phi: 0.33, radius: 5.7, lookY: 0.55 };
    case "front":
    case "engine":
      return { theta: Math.PI * 0.14, phi: 0.31, radius: 5.3, lookY: 0.48 };
    case "all":
    default:
      return { theta: Math.PI / 4, phi: Math.PI / 6.2, radius: 7.0, lookY: 0.45 };
  }
}

export default function Vehicle3DViewer({
  vehicle,
  height = 200,
  autoRotate: defaultAutoRotate = true,
  interactive = true,
  showControls = true,
  lightingPreset = "cyber",
  focusSection = "all",
  isBurnoutActive = false,
  className = ""
}: Vehicle3DViewerProps) {
  const mountRef = useRef<HTMLDivElement>(null);
  const [isRotating, setIsRotating] = useState(defaultAutoRotate);
  const [cameraView, setCameraView] = useState<"three_quarter" | "side" | "front" | "rear" | "top">("three_quarter");

  // Mutable live refs for animation loop without recreating WebGL context
  const isRotatingRef = useRef(isRotating);
  isRotatingRef.current = isRotating;

  const isBurnoutRef = useRef(isBurnoutActive);
  isBurnoutRef.current = isBurnoutActive;

  const smokeColorRef = useRef(vehicle.cosmetics?.tireSmokeColor || "#ffffff");
  smokeColorRef.current = vehicle.cosmetics?.tireSmokeColor || "#ffffff";

  const latestVehicleRef = useRef(vehicle);
  latestVehicleRef.current = vehicle;

  const isVisibleRef = useRef(true);

  const sceneRef = useRef<THREE.Scene | null>(null);
  const carGroupRef = useRef<Car3DMeshGroup | null>(null);
  const lightsRef = useRef<{
    hemi: THREE.HemisphereLight;
    key: THREE.DirectionalLight;
    rim: THREE.DirectionalLight;
    accent: THREE.DirectionalLight;
    ringMat: THREE.MeshBasicMaterial;
  } | null>(null);

  const initialAngles = getCameraAnglesForSection(focusSection);
  const targetRotationRef = useRef<{ theta: number; phi: number; radius: number; lookY: number }>(initialAngles);
  const currentRotationRef = useRef<{ theta: number; phi: number; radius: number; lookY: number }>({ ...initialAngles });

  // Split exterior changes into structural geometry rebuilds vs instant <0.1ms material updates
  const geometrySignature = useMemo(() => {
    const c = vehicle.cosmetics || {};
    const p = vehicle.parts || {};
    return JSON.stringify({
      m: vehicle.manufacturer || "",
      md: vehicle.model || "",
      bk: c.bodyKit || "",
      sp: c.spoiler || "",
      ex: c.exhaust || "",
      hd: c.hood || "",
      bf: c.bumperFront || "",
      br: c.bumperRear || "",
      ss: c.sideSkirts || "",
      cn: c.canards || "",
      sr: c.splitterRods || "",
      mr: c.mirrors || "",
      fv: c.fenderVents || "",
      rf: c.roof || "",
      rff: c.roofFront || "",
      rfr: c.roofRear || "",
      tr: c.trunk || "",
      ant: c.antenna || "",
      rl: c.rearLouvers || "",
      rc: c.rollCage || "",
      th: c.towHook || "",
      pl: c.plateStyle || "",
      hls: c.headlightStyle || "",
      tl: c.taillights || "",
      rm: c.rimStyle || "",
      tw: c.tireWidth || "",
      rot: c.brakeRotorStyle || "",
      hub: c.wheelHubStyle || "",
      it: c.interiorTrim || "",
      bd: c.bodyDecals || "",
      dp: c.decalPattern || "",
      dpc: c.decalPrimaryColor || "",
      dsc: c.decalSecondaryColor || "",
      dpl: c.decalPlacement || "",
      dsc2: c.decalScale ?? 100,
      dop: c.decalOpacity ?? 95,
      dd: c.doorDecal || "",
      cdt: c.customDoorText || "",
      wd: c.windshieldDecal || "",
      cs: c.customStickers || [],
      spid: vehicle.specializedPartIds || [],
      fi: p.forcedInduction || "",
      susp: p.suspension || "",
      pbr: p.brakeRotors || ""
    });
  }, [vehicle]);

  const materialSignature = useMemo(() => {
    const c = vehicle.cosmetics || {};
    return JSON.stringify({
      pc: c.paintColor || "",
      pf: c.paintFinish || "",
      ug: c.underglow || "",
      tn: c.tint || "",
      orc: c.outerRimColor || "",
      cc: c.caliperColor || "",
      hl: c.headlights || "",
      ts: c.tireStyle || ""
    });
  }, [
    vehicle.cosmetics?.paintColor,
    vehicle.cosmetics?.paintFinish,
    vehicle.cosmetics?.underglow,
    vehicle.cosmetics?.tint,
    vehicle.cosmetics?.outerRimColor,
    vehicle.cosmetics?.caliperColor,
    vehicle.cosmetics?.headlights,
    vehicle.cosmetics?.tireStyle
  ]);

  // 1. Initialize WebGL Scene once per mount / height / interactive
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareGl();

    const width = container.clientWidth || 320;
    const h = typeof height === "number" ? height : container.clientHeight || 200;

    const scene = new THREE.Scene();
    scene.background = null;
    sceneRef.current = scene;

    const camera = new THREE.PerspectiveCamera(40, width / h, 0.1, 100);
    camera.position.set(5.4, 3.0, 5.4);
    camera.lookAt(0, 0.45, 0);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      alpha: true,
      powerPreference: "high-performance"
    });
    renderer.setSize(width, h);
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envRT = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envRT.texture;
    pmremGenerator.dispose();

    container.innerHTML = "";
    container.appendChild(renderer.domElement);

    // 3-point + hemisphere studio rig
    const hemiLight = new THREE.HemisphereLight(0xe2e8f0, 0x0f172a, 1.15);
    hemiLight.position.set(0, 10, 0);
    scene.add(hemiLight);

    const dirKeyLight = new THREE.DirectionalLight(0xffffff, 2.2);
    dirKeyLight.position.set(6, 9, 5);
    dirKeyLight.castShadow = !isSoftwareGl;
    if (dirKeyLight.castShadow) {
      dirKeyLight.shadow.mapSize.width = 1024;
      dirKeyLight.shadow.mapSize.height = 1024;
      dirKeyLight.shadow.camera.near = 0.5;
      dirKeyLight.shadow.camera.far = 25;
      dirKeyLight.shadow.camera.left = -4;
      dirKeyLight.shadow.camera.right = 4;
      dirKeyLight.shadow.camera.top = 4;
      dirKeyLight.shadow.camera.bottom = -4;
      dirKeyLight.shadow.bias = -0.0005;
      dirKeyLight.shadow.normalBias = 0.02;
    }
    scene.add(dirKeyLight);

    const rimLight = new THREE.DirectionalLight(0x00f0ff, 1.45);
    rimLight.position.set(-6, 4, -5);
    scene.add(rimLight);

    const accentLight = new THREE.DirectionalLight(0xa855f7, 0.95);
    accentLight.position.set(0, 2, -6);
    scene.add(accentLight);

    // Ground Contact Shadow Disc
    const shadowGeom = new THREE.CircleGeometry(2.85, 36);
    const shadowMat = new THREE.MeshBasicMaterial({
      color: 0x000000,
      transparent: true,
      opacity: 0.55,
      depthWrite: false
    });
    const shadowMesh = new THREE.Mesh(shadowGeom, shadowMat);
    shadowMesh.rotation.x = -Math.PI / 2;
    shadowMesh.position.y = 0.01;
    scene.add(shadowMesh);

    // Cyber turntable ring
    const ringGeom = new THREE.RingGeometry(2.72, 2.79, 56);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0x00f0ff,
      transparent: true,
      opacity: 0.28,
      side: THREE.DoubleSide
    });
    const ringMesh = new THREE.Mesh(ringGeom, ringMat);
    ringMesh.rotation.x = -Math.PI / 2;
    ringMesh.position.y = 0.014;
    scene.add(ringMesh);

    lightsRef.current = {
      hemi: hemiLight,
      key: dirKeyLight,
      rim: rimLight,
      accent: accentLight,
      ringMat
    };

    // Burnout smoke puffs behind rear tires
    const smokeGroup = new THREE.Group();
    const smokeParticles: Array<{
      mesh: THREE.Mesh;
      mat: THREE.MeshStandardMaterial;
      side: -1 | 1;
      phase: number;
    }> = [];
    const puffGeom = new THREE.SphereGeometry(0.24, 10, 10);
    for (let i = 0; i < 16; i++) {
      const mat = new THREE.MeshStandardMaterial({
        color: 0xffffff,
        roughness: 0.95,
        metalness: 0.0,
        transparent: true,
        opacity: 0,
        depthWrite: false
      });
      const mesh = new THREE.Mesh(puffGeom, mat);
      mesh.visible = false;
      smokeGroup.add(mesh);
      smokeParticles.push({
        mesh,
        mat,
        side: i % 2 === 0 ? -1 : 1,
        phase: (i / 16) * Math.PI * 2
      });
    }
    scene.add(smokeGroup);

    // Build initial vehicle mesh
    const initialCar = create3DVehicleMesh(latestVehicleRef.current);
    initialCar.position.set(0, 0, 0);
    scene.add(initialCar);
    carGroupRef.current = initialCar;

    // Interaction handlers
    let isDragging = false;
    let prevMouseX = 0;
    let prevMouseY = 0;

    const onPointerDown = (e: PointerEvent) => {
      if (!interactive) return;
      isDragging = true;
      prevMouseX = e.clientX;
      prevMouseY = e.clientY;
      (e.target as HTMLElement)?.setPointerCapture?.(e.pointerId);
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!isDragging || !interactive) return;
      const dx = e.clientX - prevMouseX;
      const dy = e.clientY - prevMouseY;
      prevMouseX = e.clientX;
      prevMouseY = e.clientY;

      targetRotationRef.current.theta += dx * 0.01;
      targetRotationRef.current.phi = Math.max(
        0.1,
        Math.min(Math.PI / 2.15, targetRotationRef.current.phi - dy * 0.008)
      );
    };

    const onPointerUp = (e: PointerEvent) => {
      isDragging = false;
      try {
        (e.target as HTMLElement)?.releasePointerCapture?.(e.pointerId);
      } catch {}
    };

    // Only capture wheel zoom when modifier key is held so normal page scrolling never gets hijacked
    const onWheel = (e: WheelEvent) => {
      if (!interactive) return;
      if (!e.ctrlKey && !e.metaKey && !e.altKey) return;
      e.preventDefault();
      targetRotationRef.current.radius = Math.max(
        3.8,
        Math.min(11.5, targetRotationRef.current.radius + e.deltaY * 0.005)
      );
    };

    const domEl = renderer.domElement;
    domEl.addEventListener("pointerdown", onPointerDown);
    domEl.addEventListener("pointermove", onPointerMove);
    domEl.addEventListener("pointerup", onPointerUp);
    domEl.addEventListener("pointercancel", onPointerUp);
    domEl.addEventListener("wheel", onWheel, { passive: false });

    // Visibility observer to pause WebGL work while user scrolls far down the Garage page
    let visObserver: IntersectionObserver | null = null;
    if (typeof IntersectionObserver !== "undefined") {
      visObserver = new IntersectionObserver(
        (entries) => {
          const entry = entries[0];
          if (entry) {
            isVisibleRef.current = entry.isIntersecting;
          }
        },
        { threshold: 0.01 }
      );
      visObserver.observe(container);
    }

    // Animation loop (paced properly on software WebGL and paused when scrolled offscreen)
    let animId = 0;
    let disposed = false;
    let lastTime = performance.now();
    let elapsed = 0;

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl?.fenceSync ? gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0) : null;
      if (!sync) {
        animId = window.setTimeout(cb, 80);
        return;
      }
      gl.flush();
      const poll = () => {
        if (disposed) {
          gl.deleteSync(sync);
          return;
        }
        const status = gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (status === gl.UNSIGNALED) {
          animId = window.setTimeout(poll, 5);
        } else {
          gl.deleteSync(sync);
          animId = window.setTimeout(cb, 80);
        }
      };
      animId = window.setTimeout(poll, 5);
    };

    const animate = () => {
      if (disposed) return;

      if (!isVisibleRef.current) {
        lastTime = performance.now();
        animId = window.setTimeout(animate, 180);
        return;
      }

      const now = performance.now();
      const dt = Math.min((now - lastTime) / 1000, 0.1);
      lastTime = now;
      elapsed += dt;

      if (isRotatingRef.current && !isDragging) {
        targetRotationRef.current.theta += 0.45 * dt;
      }

      const current = currentRotationRef.current;
      const target = targetRotationRef.current;
      const factor = 1 - Math.exp(-8 * dt);

      current.theta += (target.theta - current.theta) * factor;
      current.phi += (target.phi - current.phi) * factor;
      current.radius += (target.radius - current.radius) * factor;
      current.lookY += (target.lookY - current.lookY) * factor;

      const cx = current.radius * Math.sin(current.theta) * Math.cos(current.phi);
      const cy = current.radius * Math.sin(current.phi);
      const cz = current.radius * Math.cos(current.theta) * Math.cos(current.phi);

      camera.position.set(cx, cy, cz);
      camera.lookAt(0, current.lookY, 0);

      // Animate 3D burnout smoke & spinning rear wheels
      const car = carGroupRef.current;
      const burnout = isBurnoutRef.current;
      if (car && burnout) {
        if (car.rearLeftWheel) car.rearLeftWheel.rotation.x += dt * 28;
        if (car.rearRightWheel) car.rearRightWheel.rotation.x += dt * 28;
      }

      const smokeHex = smokeColorRef.current || "#ffffff";
      smokeParticles.forEach((p, idx) => {
        if (!burnout) {
          p.mesh.visible = false;
          return;
        }
        p.mesh.visible = true;
        const cycle = (elapsed * 1.35 + idx / smokeParticles.length) % 1;
        const spreadX = Math.sin(p.phase + elapsed * 3) * 0.25 * cycle;
        p.mesh.position.set(
          p.side * 0.86 + spreadX,
          0.18 + cycle * 1.15,
          -1.45 - cycle * 1.65
        );
        const sc = 0.65 + cycle * 2.4;
        p.mesh.scale.setScalar(sc);
        p.mat.color.set(smokeHex);
        p.mat.opacity = Math.sin(cycle * Math.PI) * 0.48;
      });

      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(animate);
      } else {
        animId = requestAnimationFrame(animate);
      }
    };

    animId = requestAnimationFrame(animate);

    const resizeObserver = new ResizeObserver(() => {
      if (!container || disposed) return;
      const nw = container.clientWidth || 320;
      const nh = typeof height === "number" ? height : container.clientHeight || 200;
      if (nw > 0 && nh > 0) {
        camera.aspect = nw / nh;
        camera.updateProjectionMatrix();
        renderer.setSize(nw, nh);
      }
    });
    resizeObserver.observe(container);

    return () => {
      disposed = true;
      cancelAnimationFrame(animId);
      clearTimeout(animId);
      resizeObserver.disconnect();
      visObserver?.disconnect();
      domEl.removeEventListener("pointerdown", onPointerDown);
      domEl.removeEventListener("pointermove", onPointerMove);
      domEl.removeEventListener("pointerup", onPointerUp);
      domEl.removeEventListener("pointercancel", onPointerUp);
      domEl.removeEventListener("wheel", onWheel);

      disposeObject3D(scene);
      envRT.dispose();
      scene.clear();
      renderer.dispose();
      carGroupRef.current = null;
      sceneRef.current = null;
      lightsRef.current = null;
      if (container.contains(domEl)) {
        container.removeChild(domEl);
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [height, interactive]);

  // 2A. Fast-path <0.1ms material updates (paint color/finish, glow, tint, rim lip, caliper, tire stripe)
  const isFirstMatMountRef = useRef(true);
  useEffect(() => {
    if (isFirstMatMountRef.current) {
      isFirstMatMountRef.current = false;
      return;
    }
    if (carGroupRef.current) {
      update3DVehicleMaterials(carGroupRef.current, latestVehicleRef.current);
    }
  }, [materialSignature]);

  // 2B. Coalesced live-swap of 3D Car Mesh only when structural geometry / decals change
  const isFirstGeomMountRef = useRef(true);
  useEffect(() => {
    if (isFirstGeomMountRef.current) {
      isFirstGeomMountRef.current = false;
      return;
    }
    const timer = window.setTimeout(() => {
      const scene = sceneRef.current;
      if (!scene) return;
      if (carGroupRef.current) {
        scene.remove(carGroupRef.current);
        disposeObject3D(carGroupRef.current);
        carGroupRef.current = null;
      }
      const nextCar = create3DVehicleMesh(latestVehicleRef.current);
      nextCar.position.set(0, 0, 0);
      scene.add(nextCar);
      carGroupRef.current = nextCar;
    }, 45);

    return () => window.clearTimeout(timer);
  }, [geometrySignature]);

  // 3. Apply Studio Lighting Preset changes cleanly
  useEffect(() => {
    const l = lightsRef.current;
    if (!l) return;

    switch (lightingPreset) {
      case "studio":
        l.hemi.color.setHex(0xffffff);
        l.hemi.groundColor.setHex(0x1e293b);
        l.hemi.intensity = 1.45;
        l.key.color.setHex(0xffffff);
        l.key.intensity = 2.4;
        l.rim.color.setHex(0x38bdf8);
        l.rim.intensity = 1.1;
        l.accent.color.setHex(0x93c5fd);
        l.accent.intensity = 0.7;
        l.ringMat.color.setHex(0x38bdf8);
        break;
      case "sunset":
        l.hemi.color.setHex(0xfdba74);
        l.hemi.groundColor.setHex(0x1c0d0a);
        l.hemi.intensity = 1.25;
        l.key.color.setHex(0xffedd5);
        l.key.intensity = 2.3;
        l.rim.color.setHex(0xf97316);
        l.rim.intensity = 1.65;
        l.accent.color.setHex(0xef4444);
        l.accent.intensity = 1.1;
        l.ringMat.color.setHex(0xf59e0b);
        break;
      case "stealth":
        l.hemi.color.setHex(0x94a3b8);
        l.hemi.groundColor.setHex(0x020617);
        l.hemi.intensity = 0.85;
        l.key.color.setHex(0xe2e8f0);
        l.key.intensity = 1.75;
        l.rim.color.setHex(0x64748b);
        l.rim.intensity = 1.15;
        l.accent.color.setHex(0x334155);
        l.accent.intensity = 0.65;
        l.ringMat.color.setHex(0x64748b);
        break;
      case "cyber":
      default:
        l.hemi.color.setHex(0xe2e8f0);
        l.hemi.groundColor.setHex(0x0f172a);
        l.hemi.intensity = 1.2;
        l.key.color.setHex(0xffffff);
        l.key.intensity = 2.2;
        l.rim.color.setHex(0x00f0ff);
        l.rim.intensity = 1.5;
        l.accent.color.setHex(0xa855f7);
        l.accent.intensity = 1.0;
        l.ringMat.color.setHex(0x00f0ff);
        break;
    }
  }, [lightingPreset]);

  // 4. Smoothly glide camera target when focusSection changes
  useEffect(() => {
    const next = getCameraAnglesForSection(focusSection);
    targetRotationRef.current = next;
    if (focusSection !== "all") {
      setIsRotating(false);
    }
  }, [focusSection]);

  const handleSetPreset = (view: "three_quarter" | "side" | "front" | "rear" | "top") => {
    setCameraView(view);
    setIsRotating(false);
    switch (view) {
      case "three_quarter":
        targetRotationRef.current = { theta: Math.PI / 4, phi: Math.PI / 6.5, radius: 7.0, lookY: 0.45 };
        break;
      case "side":
        targetRotationRef.current = { theta: Math.PI / 2, phi: 0.22, radius: 6.6, lookY: 0.4 };
        break;
      case "front":
        targetRotationRef.current = { theta: 0, phi: 0.28, radius: 6.2, lookY: 0.45 };
        break;
      case "rear":
        targetRotationRef.current = { theta: Math.PI, phi: 0.32, radius: 6.2, lookY: 0.5 };
        break;
      case "top":
        targetRotationRef.current = { theta: 0, phi: Math.PI / 2.15, radius: 7.6, lookY: 0.3 };
        break;
    }
  };

  return (
    <div
      onClick={(e) => e.stopPropagation()}
      className={`relative rounded-xl overflow-hidden group select-none ${className}`}
    >
      {/* 3D Canvas Mount */}
      <div
        ref={mountRef}
        style={{ height: typeof height === "number" ? `${height}px` : height }}
        className="w-full cursor-grab active:cursor-grabbing flex items-center justify-center"
      />

      {/* Cyber 3D Badge Overlay */}
      <div className="absolute top-2 left-2 flex items-center gap-1.5 pointer-events-none z-10">
        <span className="px-2 py-0.5 rounded bg-black/80 border border-cyan-500/40 text-[9px] font-mono font-bold text-cyan-300 flex items-center gap-1 shadow">
          <Eye className="w-2.5 h-2.5 text-cyan-400" />
          <span>3D LIVE PBR</span>
        </span>
      </div>

      {/* Controls Overlay */}
      {showControls && (
        <div className="absolute bottom-2 right-2 flex items-center gap-1.5 z-10 opacity-85 group-hover:opacity-100 transition-opacity">
          <div className="hidden sm:flex items-center gap-1 bg-black/80 p-1 rounded-lg border border-white/15 text-[8px] font-mono">
            {(["three_quarter", "side", "front", "rear", "top"] as const).map((v) => (
              <button
                key={v}
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  handleSetPreset(v);
                }}
                className={`px-1.5 py-0.5 rounded uppercase font-bold transition-colors cursor-pointer ${
                  cameraView === v && !isRotating
                    ? "bg-cyan-500 text-black"
                    : "text-slate-300 hover:text-white"
                }`}
                title={`View ${v}`}
              >
                {v === "three_quarter" ? "3/4" : v}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setIsRotating(!isRotating);
            }}
            className={`p-1.5 rounded-lg border transition-all cursor-pointer ${
              isRotating
                ? "bg-cyan-500/25 border-cyan-400 text-cyan-300 shadow-[0_0_10px_rgba(6,182,212,0.4)]"
                : "bg-black/80 border-white/15 text-slate-300 hover:text-white"
            }`}
            title={isRotating ? "Pause 3D Auto-Rotate" : "Start 3D Auto-Rotate"}
          >
            <RotateCw className={`w-3.5 h-3.5 ${isRotating ? "animate-spin-slow" : ""}`} />
          </button>
        </div>
      )}
    </div>
  );
}
