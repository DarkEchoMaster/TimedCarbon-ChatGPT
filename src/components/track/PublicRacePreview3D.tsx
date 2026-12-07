import React, { useEffect, useRef } from "react";
import * as THREE from "three";
import { create3DVehicleMesh } from "./Car3DFactory";
import { TRACK_3D_CONFIGS, build3DTrackEnvironment } from "./Track3DFactory";
import { createDefaultCosmetics } from "../../data/genesisData";

const GRID = [
  { manufacturer: "Kestrel", model: "667 GT2", color: "#00d9ff", lane: -4.2, start: 0.105 },
  { manufacturer: "Tetsuo", model: "Type-R 4-Rotor", color: "#f43f5e", lane: -1.4, start: 0.118 },
  { manufacturer: "Kaze", model: "FR-S Rocket Bunny", color: "#a3e635", lane: 1.4, start: 0.132 },
  { manufacturer: "Vettori", model: "SF90 Stradale", color: "#f59e0b", lane: 4.2, start: 0.146 }
];

export default function PublicRacePreview3D() {
  const mountRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const host = mountRef.current;
    if (!host) return;

    const width = host.clientWidth || 720;
    const height = host.clientHeight || 320;
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x080d18);
    scene.fog = new THREE.FogExp2(0x080d18, 0.0015);

    const camera = new THREE.PerspectiveCamera(43, width / height, 0.1, 2400);
    const config = TRACK_3D_CONFIGS.find((track) => track.id === "neo-shinjuku") || TRACK_3D_CONFIGS[0];
    const focus = config.curve.getPointAt(0.13);
    const tangent = config.curve.getTangentAt(0.13).normalize();
    const side = new THREE.Vector3(tangent.z, 0, -tangent.x).normalize();
    camera.position.copy(focus).addScaledVector(side, 76).add(new THREE.Vector3(0, 39, 0));
    camera.lookAt(focus.x, focus.y + 2, focus.z);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: "high-performance" });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.setSize(width, height);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    host.innerHTML = "";
    host.appendChild(renderer.domElement);

    const hemi = new THREE.HemisphereLight(0xc9e8ff, 0x101827, 1.8);
    scene.add(hemi);
    const key = new THREE.DirectionalLight(0xffffff, 2.6);
    key.position.set(80, 130, 50);
    scene.add(key);
    const cyan = new THREE.PointLight(0x06b6d4, 95, 180);
    cyan.position.copy(focus).add(new THREE.Vector3(-30, 18, -25));
    scene.add(cyan);
    const purple = new THREE.PointLight(0xa855f7, 75, 160);
    purple.position.copy(focus).add(new THREE.Vector3(35, 12, 30));
    scene.add(purple);

    const track = build3DTrackEnvironment(scene, config, 2);
    const cars = GRID.map((entry) => {
      const car = create3DVehicleMesh({
        manufacturer: entry.manufacturer,
        model: entry.model,
        cosmetics: createDefaultCosmetics({
          paintColor: entry.color,
          underglow: entry.color,
          paintFinish: "metallic",
          spoiler: "GT Wing",
          bodyDecals: "Timed Carbon Livery",
          decalPrimaryColor: "#f8fafc",
          decalSecondaryColor: entry.color
        })
      }, { disablePointLights: true });
      scene.add(car);
      return { group: car, ...entry };
    });

    let frame = 0;
    let elapsed = 0;
    let previous = performance.now();
    let disposed = false;
    const animate = (now: number) => {
      if (disposed) return;
      const dt = Math.min((now - previous) / 1000, 0.05);
      previous = now;
      elapsed += dt;
      cars.forEach((car, index) => {
        const progress = (car.start + elapsed * 0.0032 * (1 + index * 0.018)) % 1;
        const point = config.curve.getPointAt(progress);
        const direction = config.curve.getTangentAt(progress).normalize();
        const normal = new THREE.Vector3(direction.z, 0, -direction.x).normalize();
        car.group.position.set(point.x + normal.x * car.lane, 0.08, point.z + normal.z * car.lane);
        car.group.rotation.y = Math.atan2(direction.x, direction.z);
        if (car.group.frontLeftWheel) car.group.frontLeftWheel.rotation.x -= dt * 7;
        if (car.group.frontRightWheel) car.group.frontRightWheel.rotation.x -= dt * 7;
        if (car.group.rearLeftWheel) car.group.rearLeftWheel.rotation.x -= dt * 7;
        if (car.group.rearRightWheel) car.group.rearRightWheel.rotation.x -= dt * 7;
      });
      track.updateEnvironment(elapsed, camera.position);
      renderer.render(scene, camera);
      frame = requestAnimationFrame(animate);
    };
    frame = requestAnimationFrame(animate);

    const resize = new ResizeObserver(() => {
      if (disposed) return;
      const w = host.clientWidth;
      const h = host.clientHeight;
      if (w < 1 || h < 1) return;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    resize.observe(host);

    return () => {
      disposed = true;
      cancelAnimationFrame(frame);
      resize.disconnect();
      cars.forEach((car) => {
        scene.remove(car.group);
        car.group.traverse((object) => {
          const mesh = object as THREE.Mesh;
          if (mesh.geometry && !mesh.geometry.userData?.sharedGeom) mesh.geometry.dispose();
          if (mesh.material) {
            const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
            materials.forEach((material) => material.dispose());
          }
        });
      });
      track.cleanup();
      scene.clear();
      renderer.dispose();
      if (host.contains(renderer.domElement)) host.removeChild(renderer.domElement);
    };
  }, []);

  return <div ref={mountRef} className="h-56 w-full bg-[#080d18] sm:h-72" aria-label="Live 3D race preview with actual Timed Carbon cars on the Neo-Shinjuku circuit" />;
}
