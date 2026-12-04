/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * 3D Procedural Supply Pack Factory
 * Builds rotating holographic showcase vault crates for both:
 * - Car Packs: Sculpted curved mini supercar body suspended inside a translucent glass capsule
 * - Part Packs: Modular mechanical performance assembly (twin turbo, rotor, coilover, aero blade)
 *   suspended inside a precision anodized telemetry crate
 */

import * as THREE from "three";

export interface Pack3DOptions {
  packType: "car" | "part";
  packId?: string;
  tierLabel?: string;
  accentColor?: string;
  manufacturerHint?: string;
}

export interface Pack3DMeshGroup extends THREE.Group {
  packContainer?: THREE.Group;
  innerShowcase?: THREE.Group;
  gyroRing?: THREE.Mesh;
  outerFrame?: THREE.Group;
}

function buildCurvedMiniCarBody(accentColor: THREE.Color, isPrototype: boolean): THREE.Group {
  const car = new THREE.Group();

  // Curved spline side silhouette for mini showcase vehicle
  const shape = new THREE.Shape();
  shape.moveTo(-0.72, 0.02);
  shape.quadraticCurveTo(-0.68, 0.0, 0.68, 0.0);
  shape.quadraticCurveTo(0.75, 0.06, 0.72, 0.14);
  shape.bezierCurveTo(0.55, 0.24, 0.34, 0.24, 0.22, 0.27);
  if (isPrototype) {
    shape.bezierCurveTo(0.08, 0.41, -0.14, 0.42, -0.34, 0.28);
  } else {
    shape.bezierCurveTo(0.12, 0.43, -0.18, 0.44, -0.44, 0.29);
  }
  shape.quadraticCurveTo(-0.64, 0.27, -0.73, 0.20);
  shape.quadraticCurveTo(-0.76, 0.11, -0.72, 0.02);
  shape.closePath();

  const bodyGeom = new THREE.ExtrudeGeometry(shape, {
    steps: 2,
    depth: 0.46,
    curveSegments: 20,
    bevelEnabled: true,
    bevelThickness: 0.065,
    bevelSize: 0.055,
    bevelSegments: 4
  });
  bodyGeom.translate(0, 0, -0.23);
  bodyGeom.rotateY(-Math.PI / 2);
  bodyGeom.computeVertexNormals();

  const paintMat = new THREE.MeshPhysicalMaterial({
    color: accentColor,
    metalness: 0.82,
    roughness: 0.18,
    clearcoat: 1.0,
    clearcoatRoughness: 0.08,
    emissive: accentColor,
    emissiveIntensity: 0.14
  });

  const bodyMesh = new THREE.Mesh(bodyGeom, paintMat);
  bodyMesh.position.y = -0.10;
  car.add(bodyMesh);

  // Curved glass canopy bubble
  const canopyShape = new THREE.Shape();
  canopyShape.moveTo(-0.34, 0.24);
  canopyShape.quadraticCurveTo(0.0, 0.23, 0.26, 0.24);
  canopyShape.bezierCurveTo(0.12, 0.41, -0.16, 0.42, -0.34, 0.24);
  canopyShape.closePath();

  const canopyGeom = new THREE.ExtrudeGeometry(canopyShape, {
    steps: 1,
    depth: 0.34,
    curveSegments: 16,
    bevelEnabled: true,
    bevelThickness: 0.04,
    bevelSize: 0.03,
    bevelSegments: 3
  });
  canopyGeom.translate(0, 0, -0.17);
  canopyGeom.rotateY(-Math.PI / 2);
  canopyGeom.computeVertexNormals();

  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x050914,
    metalness: 0.85,
    roughness: 0.06,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.92
  });
  const canopyMesh = new THREE.Mesh(canopyGeom, glassMat);
  canopyMesh.position.y = -0.095;
  car.add(canopyMesh);

  // Mini curved GT wing
  const wingMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, metalness: 0.65, roughness: 0.3 });
  const wing = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.025, 0.14), wingMat);
  wing.position.set(0, 0.26, -0.62);
  wing.rotation.x = -0.12;
  car.add(wing);

  for (const sx of [-0.18, 0.18]) {
    const strut = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.12, 0.05), wingMat);
    strut.position.set(sx, 0.20, -0.60);
    car.add(strut);
  }

  // Glowing front DRL bar + wheels
  const drlMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: accentColor,
    emissiveIntensity: 2.2
  });
  const drl = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.024, 0.04), drlMat);
  drl.position.set(0, 0.01, 0.75);
  car.add(drl);

  const tailMat = new THREE.MeshStandardMaterial({
    color: 0xff0044,
    emissive: 0xff0044,
    emissiveIntensity: 2.4
  });
  const tail = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.024, 0.04), tailMat);
  tail.position.set(0, 0.06, -0.75);
  car.add(tail);

  const tireMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.85 });
  const rimMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.92, roughness: 0.15 });
  const wheelPositions: Array<[number, number, number]> = [
    [-0.29, -0.09, 0.44],
    [0.29, -0.09, 0.44],
    [-0.29, -0.09, -0.44],
    [0.29, -0.09, -0.44]
  ];
  wheelPositions.forEach(([wx, wy, wz]) => {
    const tire = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.115, 0.085, 16), tireMat);
    tire.rotation.z = Math.PI / 2;
    tire.position.set(wx, wy, wz);
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.072, 0.09, 12), rimMat);
    rim.rotation.z = Math.PI / 2;
    rim.position.set(wx, wy, wz);
    car.add(tire, rim);
  });

  return car;
}

function buildMiniPartsCluster(accentColor: THREE.Color): THREE.Group {
  const cluster = new THREE.Group();

  const chromeMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.94, roughness: 0.14 });
  const darkMetalMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.85, roughness: 0.28 });
  const accentMat = new THREE.MeshStandardMaterial({
    color: accentColor,
    metalness: 0.78,
    roughness: 0.2,
    emissive: accentColor,
    emissiveIntensity: 0.35
  });
  const carbonMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, metalness: 0.55, roughness: 0.38 });

  // Central billet turbo snail assembly
  const turbo = new THREE.Group();
  const snail = new THREE.Mesh(new THREE.TorusGeometry(0.23, 0.095, 14, 24, Math.PI * 1.65), chromeMat);
  const chra = new THREE.Mesh(new THREE.CylinderGeometry(0.10, 0.10, 0.22, 14), darkMetalMat);
  chra.rotation.x = Math.PI / 2;
  const wheelFin = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.09, 0.08, 12), accentMat);
  wheelFin.rotation.x = Math.PI / 2;
  wheelFin.position.z = 0.12;
  turbo.add(snail, chra, wheelFin);
  turbo.position.set(-0.18, 0.10, 0.08);
  turbo.rotation.y = 0.35;
  cluster.add(turbo);

  // Slotted brake rotor & anodized caliper
  const brake = new THREE.Group();
  const rotor = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.035, 24), chromeMat);
  rotor.rotation.z = Math.PI / 2;
  const caliper = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.18, 0.13), accentMat);
  caliper.position.set(0.015, 0.14, 0.1);
  caliper.rotation.x = -0.35;
  brake.add(rotor, caliper);
  brake.position.set(0.24, -0.04, 0.14);
  brake.rotation.y = -0.45;
  cluster.add(brake);

  // Coilover shock & spring
  const coilover = new THREE.Group();
  const damper = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.52, 12), chromeMat);
  coilover.add(damper);
  for (let i = -2; i <= 2; i++) {
    const spring = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.022, 8, 18), accentMat);
    spring.rotation.x = Math.PI / 2;
    spring.position.y = i * 0.055;
    coilover.add(spring);
  }
  coilover.position.set(0.14, 0.14, -0.24);
  coilover.rotation.z = -0.32;
  cluster.add(coilover);

  // Curved carbon mini wing blade arched underneath
  const blade = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.032, 0.18), carbonMat);
  blade.position.set(0, -0.22, -0.05);
  blade.rotation.x = -0.14;
  cluster.add(blade);

  return cluster;
}

export function create3DPackMesh(options: Pack3DOptions): Pack3DMeshGroup {
  const group = new THREE.Group() as Pack3DMeshGroup;
  const accent = new THREE.Color(options.accentColor || (options.packType === "car" ? "#06b6d4" : "#a855f7"));

  const anodizedMat = new THREE.MeshStandardMaterial({
    color: 0x0b1020,
    metalness: 0.88,
    roughness: 0.25
  });
  const billetMat = new THREE.MeshStandardMaterial({
    color: 0xcbd5e1,
    metalness: 0.94,
    roughness: 0.16
  });
  const neonMat = new THREE.MeshStandardMaterial({
    color: accent,
    emissive: accent,
    emissiveIntensity: 1.85,
    metalness: 0.4,
    roughness: 0.2
  });
  const glassCapsuleMat = new THREE.MeshPhysicalMaterial({
    color: accent.clone().lerp(new THREE.Color(0x0f172a), 0.72),
    metalness: 0.12,
    roughness: 0.08,
    transmission: 0.55,
    transparent: true,
    opacity: 0.34,
    clearcoat: 1.0,
    clearcoatRoughness: 0.05,
    depthWrite: false
  });

  const packContainer = new THREE.Group();
  group.packContainer = packContainer;
  group.add(packContainer);

  // 1. Chamfered Hex/Octagon Armored Pedestal Base
  const basePlate = new THREE.Mesh(
    new THREE.CylinderGeometry(1.02, 1.12, 0.22, 8),
    anodizedMat
  );
  basePlate.position.y = -0.78;
  packContainer.add(basePlate);

  const baseNeonRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.98, 0.032, 10, 32),
    neonMat
  );
  baseNeonRing.rotation.x = Math.PI / 2;
  baseNeonRing.position.y = -0.66;
  packContainer.add(baseNeonRing);

  // Top Armored Cap + Security Latches
  const topCap = new THREE.Mesh(
    new THREE.CylinderGeometry(0.88, 1.00, 0.18, 8),
    anodizedMat
  );
  topCap.position.y = 0.78;
  packContainer.add(topCap);

  const topNeonRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.84, 0.026, 10, 32),
    neonMat
  );
  topNeonRing.rotation.x = Math.PI / 2;
  topNeonRing.position.y = 0.69;
  packContainer.add(topNeonRing);

  // Four corner structural armored struts framing the glass vault
  const outerFrame = new THREE.Group();
  for (let i = 0; i < 4; i++) {
    const angle = (i * Math.PI) / 2 + Math.PI / 4;
    const rx = Math.cos(angle) * 0.96;
    const rz = Math.sin(angle) * 0.96;

    const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.11, 1.44, 0.11), anodizedMat);
    pillar.position.set(rx, 0.0, rz);
    pillar.rotation.y = -angle;
    outerFrame.add(pillar);

    const latch = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.26, 0.14), billetMat);
    latch.position.set(rx, 0.0, rz);
    latch.rotation.y = -angle;
    outerFrame.add(latch);

    const strip = new THREE.Mesh(new THREE.BoxGeometry(0.03, 1.12, 0.03), neonMat);
    strip.position.set(rx * 1.03, 0.0, rz * 1.03);
    outerFrame.add(strip);
  }
  packContainer.add(outerFrame);
  group.outerFrame = outerFrame;

  // Translucent Containment Cylinder
  const capsuleMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(0.86, 0.86, 1.32, 24, 1, true),
    glassCapsuleMat
  );
  capsuleMesh.position.y = 0.0;
  packContainer.add(capsuleMesh);

  // 2. Floating Showcase Content Inside Pack
  const innerShowcase = new THREE.Group();
  if (options.packType === "car") {
    const mfgHint = (options.manufacturerHint || "").toLowerCase();
    const isProto =
      (options.packId || "").includes("kestrel") ||
      (options.packId || "").includes("apex") ||
      mfgHint.includes("echelon") ||
      mfgHint.includes("halcyon") ||
      mfgHint.includes("valkyrie") ||
      mfgHint.includes("kestrel");
    const miniCar = buildCurvedMiniCarBody(accent, isProto);
    miniCar.scale.setScalar(0.95);
    innerShowcase.add(miniCar);
  } else {
    const miniParts = buildMiniPartsCluster(accent);
    miniParts.scale.setScalar(1.08);
    innerShowcase.add(miniParts);
  }
  innerShowcase.position.y = 0.04;
  packContainer.add(innerShowcase);
  group.innerShowcase = innerShowcase;

  // 3. Outer Orbital Telemetry Ring
  const gyroRing = new THREE.Mesh(
    new THREE.TorusGeometry(1.24, 0.025, 10, 48),
    neonMat
  );
  gyroRing.rotation.x = Math.PI / 2 - 0.28;
  gyroRing.rotation.y = 0.22;
  group.add(gyroRing);
  group.gyroRing = gyroRing;

  return group;
}
