/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * 
 * Part3DViewer Component
 * Interactive WebGL Three.js 3D viewport for modular vehicle parts:
 * - Turbochargers & superchargers
 * - Brake rotors with multi-piston calipers
 * - Forged alloy rims with track slick tires
 * - Carbon fiber aerodynamic GT wings & splitters
 * - Engine blocks and cylinder intake manifolds
 * - Transmissions & suspension coilover dampers
 */

import React, { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { RotateCw, Eye } from "lucide-react";
import { create3DPartMesh } from "./Part3DFactory";

export type PartVisualCategory = "tires" | "wheels" | "brakes" | "engine" | "forced_induction" | "aero" | "transmission" | "suspension" | "chassis" | "exhaust" | "hood" | "splitter" | "diffuser";

interface Part3DViewerProps {
  category: PartVisualCategory | string;
  name?: string;
  variant?: string;
  accentColor?: string;
  tier?: string;
  rarity?: string;
  height?: number | string;
  autoRotate?: boolean;
  interactive?: boolean;
  className?: string;
}

export default function Part3DViewer({
  category,
  name = "Component",
  variant,
  accentColor,
  tier,
  rarity = "Rare",
  height = 140,
  autoRotate: defaultAutoRotate = true,
  interactive = true,
  className = ""
}: Part3DViewerProps) {
  const mountRef = useRef<HTMLDivElement>(null);
  const [isRotating, setIsRotating] = useState(defaultAutoRotate);
  const isRotatingRef = useRef(isRotating);
  isRotatingRef.current = isRotating;

  const targetRotationRef = useRef<{ theta: number; phi: number; radius: number }>({
    theta: Math.PI / 4,
    phi: Math.PI / 6,
    radius: 3.4
  });

  const currentRotationRef = useRef<{ theta: number; phi: number; radius: number }>({
    theta: Math.PI / 4,
    phi: Math.PI / 6,
    radius: 3.4
  });

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const width = container.clientWidth || 220;
    const h = typeof height === "number" ? height : container.clientHeight || 140;

    const scene = new THREE.Scene();
    scene.background = null;

    const camera = new THREE.PerspectiveCamera(40, width / h, 0.1, 50);
    camera.position.set(2.5, 1.7, 2.5);
    camera.lookAt(0, 0, 0);

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: "high-performance"
    });
    renderer.setSize(width, h);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.25;

    container.innerHTML = "";
    container.appendChild(renderer.domElement);

    // Studio Lights
    const hemiLight = new THREE.HemisphereLight(0xffffff, 0x1e1b4b, 1.45);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xffffff, 2.4);
    keyLight.position.set(4, 5, 4);
    scene.add(keyLight);

    const cyanRim = new THREE.DirectionalLight(0x00f0ff, 1.6);
    cyanRim.position.set(-4, -1, -3);
    scene.add(cyanRim);

    const purpleFill = new THREE.DirectionalLight(0xa855f7, 1.2);
    purpleFill.position.set(0, 4, -4);
    scene.add(purpleFill);

    // Ground shadow circle
    const shadowGeom = new THREE.CircleGeometry(1.4, 24);
    const shadowMat = new THREE.MeshBasicMaterial({
      color: 0x000000,
      transparent: true,
      opacity: 0.45,
      depthWrite: false
    });
    const shadowMesh = new THREE.Mesh(shadowGeom, shadowMat);
    shadowMesh.rotation.x = -Math.PI / 2;
    shadowMesh.position.y = -0.82;
    scene.add(shadowMesh);

    // Build Procedural 3D Part Model matching variant/tier/accent
    const partGroup = create3DPartMesh({
      category,
      variant: variant || name,
      accentColor,
      tier: tier || rarity
    });

    // Auto-center part
    const box = new THREE.Box3().setFromObject(partGroup);
    const center = new THREE.Vector3();
    box.getCenter(center);
    partGroup.position.sub(center);

    scene.add(partGroup);

    // Mouse / Touch Interaction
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

      targetRotationRef.current.theta += dx * 0.015;
      targetRotationRef.current.phi = Math.max(0.1, Math.min(Math.PI / 2.1, targetRotationRef.current.phi - dy * 0.01));
    };

    const onPointerUp = (e: PointerEvent) => {
      isDragging = false;
      try {
        (e.target as HTMLElement)?.releasePointerCapture?.(e.pointerId);
      } catch {}
    };

    const domEl = renderer.domElement;
    domEl.addEventListener("pointerdown", onPointerDown);
    domEl.addEventListener("pointermove", onPointerMove);
    domEl.addEventListener("pointerup", onPointerUp);
    domEl.addEventListener("pointercancel", onPointerUp);

    // Animation Loop
    let animId = 0;
    let lastTime = performance.now();

    const animate = (time: number) => {
      animId = requestAnimationFrame(animate);
      const dt = Math.min((time - lastTime) / 1000, 0.1);
      lastTime = time;

      if (isRotatingRef.current && !isDragging) {
        targetRotationRef.current.theta += 0.6 * dt;
      }

      const current = currentRotationRef.current;
      const target = targetRotationRef.current;
      const factor = 1 - Math.exp(-9 * dt);

      current.theta += (target.theta - current.theta) * factor;
      current.phi += (target.phi - current.phi) * factor;

      const cx = target.radius * Math.sin(current.theta) * Math.cos(current.phi);
      const cy = target.radius * Math.sin(current.phi);
      const cz = target.radius * Math.cos(current.theta) * Math.cos(current.phi);

      camera.position.set(cx, cy, cz);
      camera.lookAt(0, 0, 0);

      renderer.render(scene, camera);
    };

    animId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(animId);
      domEl.removeEventListener("pointerdown", onPointerDown);
      domEl.removeEventListener("pointermove", onPointerMove);
      domEl.removeEventListener("pointerup", onPointerUp);
      domEl.removeEventListener("pointercancel", onPointerUp);
      scene.traverse((obj) => {
        const mesh = obj as THREE.Mesh;
        if (mesh.geometry) mesh.geometry.dispose();
        if (mesh.material) {
          if (Array.isArray(mesh.material)) mesh.material.forEach((m) => m.dispose());
          else mesh.material.dispose();
        }
      });
      scene.clear();
      renderer.dispose();
      if (container.contains(domEl)) {
        container.removeChild(domEl);
      }
    };
  }, [category, variant, name, accentColor, tier, rarity, height, interactive]);

  return (
    <div className={`relative rounded-xl overflow-hidden group select-none ${className}`}>
      <div 
        ref={mountRef} 
        style={{ height: typeof height === "number" ? `${height}px` : height }}
        className="w-full cursor-grab active:cursor-grabbing flex items-center justify-center"
      />
      
      {/* 3D Badge */}
      <div className="absolute top-1.5 left-1.5 pointer-events-none z-10">
        <span className="px-1.5 py-0.5 rounded bg-black/75 border border-purple-500/40 text-[8px] font-mono font-bold text-purple-300 flex items-center gap-1 shadow">
          <Eye className="w-2.5 h-2.5 text-purple-400" />
          <span>3D PART</span>
        </span>
      </div>

      {/* Auto-rotate button */}
      <button
        onClick={(e) => {
          e.stopPropagation();
          setIsRotating(!isRotating);
        }}
        className={`absolute bottom-1.5 right-1.5 p-1 rounded-md border transition-all z-10 ${
          isRotating
            ? "bg-purple-500/20 border-purple-400 text-purple-300"
            : "bg-black/60 border-white/10 text-slate-400 hover:text-white"
        }`}
        title={isRotating ? "Pause 3D" : "Spin 3D"}
      >
        <RotateCw className={`w-3 h-3 ${isRotating ? "animate-spin-slow" : ""}`} />
      </button>
    </div>
  );
}
