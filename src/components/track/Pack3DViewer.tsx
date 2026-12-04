/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Pack3DViewer Component
 * Interactive Three.js WebGL 3D viewport that renders rotating Car Pack
 * and Part Pack containment vaults with live reflections and hover bobbing.
 */

import React, { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { RotateCw, Box } from "lucide-react";
import { create3DPackMesh, Pack3DMeshGroup } from "./Pack3DFactory";

interface Pack3DViewerProps {
  packType: "car" | "part";
  packId?: string;
  tierLabel?: string;
  accentColor?: string;
  manufacturerHint?: string;
  height?: number | string;
  autoRotate?: boolean;
  interactive?: boolean;
  className?: string;
}

function disposeObject3D(root: THREE.Object3D) {
  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (mesh.geometry) mesh.geometry.dispose();
    if (mesh.material) {
      if (Array.isArray(mesh.material)) mesh.material.forEach((m) => m.dispose());
      else mesh.material.dispose();
    }
  });
}

export default function Pack3DViewer({
  packType,
  packId,
  tierLabel,
  accentColor,
  manufacturerHint,
  height = 190,
  autoRotate: defaultAutoRotate = true,
  interactive = true,
  className = ""
}: Pack3DViewerProps) {
  const mountRef = useRef<HTMLDivElement>(null);
  const [isRotating, setIsRotating] = useState(defaultAutoRotate);
  const isRotatingRef = useRef(isRotating);
  isRotatingRef.current = isRotating;

  const targetOrbitRef = useRef({ theta: Math.PI / 5, phi: 0.28, radius: 4.1 });
  const currentOrbitRef = useRef({ theta: Math.PI / 5, phi: 0.28, radius: 4.1 });

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = (() => {
      try {
        const gl = document.createElement("canvas").getContext("webgl2");
        if (!gl) return true;
        const ext = gl.getExtension("WEBGL_debug_renderer_info");
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
        const gpu = String(gl.getParameter(param));
        gl.getExtension("WEBGL_lose_context")?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return false;
      }
    })();

    const width = container.clientWidth || 260;
    const h = typeof height === "number" ? height : container.clientHeight || 190;

    const scene = new THREE.Scene();
    scene.background = null;

    const camera = new THREE.PerspectiveCamera(38, width / h, 0.1, 60);
    camera.position.set(2.4, 1.3, 3.3);
    camera.lookAt(0, 0, 0);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      alpha: true,
      powerPreference: "high-performance"
    });
    renderer.setSize(width, h);
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.25;

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envRT = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envRT.texture;
    pmremGenerator.dispose();

    container.innerHTML = "";
    container.appendChild(renderer.domElement);

    // 3-point neon lighting
    const hemi = new THREE.HemisphereLight(0xf1f5f9, 0x0f172a, 1.35);
    scene.add(hemi);

    const key = new THREE.DirectionalLight(0xffffff, 2.3);
    key.position.set(4, 6, 4);
    scene.add(key);

    const accentClr = new THREE.Color(accentColor || (packType === "car" ? "#06b6d4" : "#a855f7"));
    const rim = new THREE.DirectionalLight(accentClr, 2.0);
    rim.position.set(-4, 2, -4);
    scene.add(rim);

    const fill = new THREE.DirectionalLight(packType === "car" ? 0xa855f7 : 0x06b6d4, 1.15);
    fill.position.set(3, -2, -4);
    scene.add(fill);

    // Contact shadow disc
    const shadow = new THREE.Mesh(
      new THREE.CircleGeometry(1.35, 32),
      new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.45, depthWrite: false })
    );
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = -1.06;
    scene.add(shadow);

    const packGroup: Pack3DMeshGroup = create3DPackMesh({
      packType,
      packId,
      tierLabel,
      accentColor,
      manufacturerHint
    });
    scene.add(packGroup);

    // Pointer Drag Interaction
    let isDragging = false;
    let prevX = 0;
    let prevY = 0;

    const onPointerDown = (e: PointerEvent) => {
      if (!interactive) return;
      isDragging = true;
      prevX = e.clientX;
      prevY = e.clientY;
      (e.target as HTMLElement)?.setPointerCapture?.(e.pointerId);
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!isDragging || !interactive) return;
      const dx = e.clientX - prevX;
      const dy = e.clientY - prevY;
      prevX = e.clientX;
      prevY = e.clientY;
      targetOrbitRef.current.theta += dx * 0.014;
      targetOrbitRef.current.phi = Math.max(-0.25, Math.min(0.85, targetOrbitRef.current.phi - dy * 0.01));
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
      const now = performance.now();
      const dt = Math.min((now - lastTime) / 1000, 0.1);
      lastTime = now;
      elapsed += dt;

      if (isRotatingRef.current && !isDragging) {
        if (packGroup.packContainer) {
          packGroup.packContainer.rotation.y += dt * 0.65;
        }
        if (packGroup.innerShowcase) {
          packGroup.innerShowcase.rotation.y += dt * 0.55;
        }
        if (packGroup.gyroRing) {
          packGroup.gyroRing.rotation.z += dt * 0.85;
        }
      }

      // Gentle magnetic stasis float
      packGroup.position.y = Math.sin(elapsed * 2.1) * 0.065;

      const cur = currentOrbitRef.current;
      const tgt = targetOrbitRef.current;
      const factor = 1 - Math.exp(-9 * dt);
      cur.theta += (tgt.theta - cur.theta) * factor;
      cur.phi += (tgt.phi - cur.phi) * factor;

      camera.position.set(
        tgt.radius * Math.sin(cur.theta) * Math.cos(cur.phi),
        tgt.radius * Math.sin(cur.phi),
        tgt.radius * Math.cos(cur.theta) * Math.cos(cur.phi)
      );
      camera.lookAt(0, 0, 0);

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
      const nw = container.clientWidth || 260;
      const nh = typeof height === "number" ? height : container.clientHeight || 190;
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
      domEl.removeEventListener("pointerdown", onPointerDown);
      domEl.removeEventListener("pointermove", onPointerMove);
      domEl.removeEventListener("pointerup", onPointerUp);
      domEl.removeEventListener("pointercancel", onPointerUp);
      disposeObject3D(scene);
      envRT.dispose();
      scene.clear();
      renderer.dispose();
      if (container.contains(domEl)) {
        container.removeChild(domEl);
      }
    };
  }, [packType, packId, tierLabel, accentColor, manufacturerHint, height, interactive]);

  return (
    <div
      onClick={(e) => e.stopPropagation()}
      className={`relative rounded-xl overflow-hidden bg-gradient-to-b from-black/70 via-[#050816] to-black/80 border border-white/10 select-none ${className}`}
    >
      <div
        ref={mountRef}
        style={{ height: typeof height === "number" ? `${height}px` : height }}
        className="w-full cursor-grab active:cursor-grabbing flex items-center justify-center"
      />

      <div className="absolute top-2 left-2 pointer-events-none z-10">
        <span className="px-2 py-0.5 rounded bg-black/80 border border-white/15 text-[9px] font-mono font-bold text-slate-200 flex items-center gap-1 shadow">
          <Box className="w-2.5 h-2.5 text-cyan-400" />
          <span>{packType === "car" ? "3D CAR VAULT" : "3D PART CRATE"}</span>
        </span>
      </div>

      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          setIsRotating(!isRotating);
        }}
        className={`absolute bottom-2 right-2 p-1.5 rounded-lg border transition-all z-10 cursor-pointer ${
          isRotating
            ? "bg-cyan-500/20 border-cyan-400 text-cyan-300"
            : "bg-black/70 border-white/15 text-slate-400 hover:text-white"
        }`}
        title={isRotating ? "Pause Pack Rotation" : "Rotate 3D Pack"}
      >
        <RotateCw className={`w-3.5 h-3.5 ${isRotating ? "animate-spin-slow" : ""}`} />
      </button>
    </div>
  );
}
