/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * 3D Procedural Vehicle Part Factory
 * Generates distinct, detailed 3D composite Three.js meshes for every
 * mechanical upgrade part and exterior cosmetic asset on a vehicle.
 */

import * as THREE from "three";

export interface Part3DOptions {
  category: string;
  variant?: string;
  accentColor?: string;
  tier?: string;
}

const TIER_COLORS: Record<string, number> = {
  Stock: 0x64748b,
  Street: 0x38bdf8,
  Sport: 0xa855f7,
  Race: 0x10b981,
  Exotic: 0xf59e0b
};

function resolveHexColor(colorStr: string | undefined, fallback: number): THREE.Color {
  if (!colorStr || colorStr === "Same as Rim" || colorStr === "off" || colorStr === "rainbow") {
    return new THREE.Color(fallback);
  }
  try {
    return new THREE.Color(colorStr);
  } catch {
    return new THREE.Color(fallback);
  }
}

export function create3DPartMesh(options: Part3DOptions): THREE.Group {
  const group = new THREE.Group();
  const cat = (options.category || "engine").toLowerCase();
  const variant = (options.variant || "").toLowerCase();
  const tierName = (options.tier || "").toLowerCase();
  const tierRank =
    tierName.includes("exotic") ? 4 :
    tierName.includes("race") ? 3 :
    tierName.includes("sport") ? 2 :
    tierName.includes("street") ? 1 : 0;
  const tierHex = TIER_COLORS[options.tier || ""] || 0x00f0ff;
  const accent = resolveHexColor(options.accentColor, tierHex);

  const chromeMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.94, roughness: 0.14 });
  const darkMetalMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.85, roughness: 0.28 });
  const carbonMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, metalness: 0.55, roughness: 0.42 });
  const rubberMat = new THREE.MeshStandardMaterial({ color: 0x18181b, metalness: 0.08, roughness: 0.9 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.9, roughness: 0.2 });
  const redMat = new THREE.MeshStandardMaterial({ color: 0xef4444, metalness: 0.45, roughness: 0.3 });
  const titaniumMat = new THREE.MeshStandardMaterial({
    color: 0x67e8f9,
    metalness: 0.92,
    roughness: 0.16,
    emissive: 0x0284c7,
    emissiveIntensity: 0.22
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: accent,
    metalness: 0.75,
    roughness: 0.22,
    emissive: accent,
    emissiveIntensity: tierRank >= 3 ? 0.28 : 0.16
  });
  const tierMat = tierRank >= 4 ? goldMat : tierRank === 3 ? accentMat : tierRank === 2 ? titaniumMat : chromeMat;

  // 1. SPOILERS / WINGS / BODY KITS (Curved Extruded Airfoils & Sculpted Fender Arches)
  if (cat.includes("bodykit") || cat.includes("body_kit")) {
    const baseTray = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.07, 1.32), carbonMat);
    baseTray.position.y = -0.18;
    group.add(baseTray);

    const archShape = new THREE.Shape();
    for (let i = 0; i <= 14; i++) {
      const a = (Math.PI * i) / 14;
      const x = Math.cos(a) * 0.46;
      const y = Math.sin(a) * 0.46;
      if (i === 0) archShape.moveTo(x, y);
      else archShape.lineTo(x, y);
    }
    for (let i = 14; i >= 0; i--) {
      const a = (Math.PI * i) / 14;
      archShape.lineTo(Math.cos(a) * 0.30, Math.sin(a) * 0.30);
    }
    archShape.closePath();
    const archGeom = new THREE.ExtrudeGeometry(archShape, {
      depth: 0.16,
      curveSegments: 16,
      bevelEnabled: true,
      bevelSize: 0.015,
      bevelThickness: 0.02
    });
    archGeom.translate(0, 0, -0.08);
    archGeom.rotateY(Math.PI / 2);

    const fenderL = new THREE.Mesh(archGeom, accentMat);
    fenderL.position.set(-0.76, -0.14, 0);
    const fenderR = new THREE.Mesh(archGeom, accentMat);
    fenderR.position.set(0.76, -0.14, 0);

    const lipShape = new THREE.Shape();
    lipShape.moveTo(-0.88, -0.12);
    lipShape.quadraticCurveTo(0, 0.24, 0.88, -0.12);
    lipShape.lineTo(0.82, -0.22);
    lipShape.quadraticCurveTo(0, 0.06, -0.82, -0.22);
    lipShape.closePath();
    const lipGeom = new THREE.ExtrudeGeometry(lipShape, { depth: 0.06, curveSegments: 18, bevelEnabled: true, bevelSize: 0.01, bevelThickness: 0.01 });
    lipGeom.rotateX(Math.PI / 2);
    const lip = new THREE.Mesh(lipGeom, chromeMat);
    lip.position.set(0, -0.12, 0.72);
    group.add(fenderL, fenderR, lip);
    return group;
  }

  if (cat.includes("spoiler") || cat.includes("aero") || cat.includes("wing")) {
    const buildAirfoil = (span: number, chord: number, camber: number) => {
      const halfC = chord / 2;
      const p = new THREE.Shape();
      p.moveTo(halfC, 0);
      p.bezierCurveTo(halfC * 0.4, camber, -halfC * 0.4, camber * 0.85, -halfC, camber * 0.3);
      p.bezierCurveTo(-halfC * 0.3, camber * 0.1, halfC * 0.3, -0.02, halfC, 0);
      p.closePath();
      const g = new THREE.ExtrudeGeometry(p, {
        depth: span,
        curveSegments: 18,
        bevelEnabled: true,
        bevelSize: 0.012,
        bevelThickness: 0.015
      });
      g.translate(0, 0, -span / 2);
      g.rotateY(-Math.PI / 2);
      return g;
    };

    if (variant.includes("chase") || variant.includes("rollbar")) {
      const bedDeck = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.08, 1.24), darkMetalMat);
      bedDeck.position.y = -0.34;
      group.add(bedDeck);
      const barMat = variant.includes("chrome") ? chromeMat : darkMetalMat;
      for (const sx of [-0.68, 0.68]) {
        const upright = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.06, 0.78, 12), barMat);
        upright.position.set(sx, 0.05, 0.36);
        const kicker = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.92, 12), barMat);
        kicker.position.set(sx, 0.02, -0.08);
        kicker.rotation.x = 0.78;
        group.add(upright, kicker);
      }
      const topBar = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 1.42, 12), barMat);
      topBar.rotation.z = Math.PI / 2;
      topBar.position.set(0, 0.44, 0.36);
      group.add(topBar);
      const podHex = variant.includes("kc") || variant.includes("amber") ? 0xfacc15 : 0xe0f2fe;
      const lensMat = new THREE.MeshStandardMaterial({ color: podHex, emissive: podHex, emissiveIntensity: 1.6 });
      const spotOffsets = variant.includes("quad") || variant.includes("chase") ? [-0.42, -0.14, 0.14, 0.42] : [-0.26, 0.26];
      for (const lx of spotOffsets) {
        const pod = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.085, 0.1, 14), darkMetalMat);
        pod.rotation.x = Math.PI / 2;
        pod.position.set(lx, 0.56, 0.38);
        const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.03, 14), lensMat);
        lens.rotation.x = Math.PI / 2;
        lens.position.set(lx, 0.56, 0.44);
        group.add(pod, lens);
      }
      if (variant.includes("spare")) {
        const spareGroup = new THREE.Group();
        const tire = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 0.32, 20), rubberMat);
        spareGroup.add(tire);
        const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.34, 16), accentMat);
        spareGroup.add(hub);
        spareGroup.position.set(0, -0.02, -0.22);
        spareGroup.rotation.x = 0.62;
        group.add(spareGroup);
      }
    } else if (variant.includes("tonneau") || variant.includes("wickerbill")) {
      const deck = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.1, 1.18), variant.includes("carbon") ? carbonMat : accentMat);
      deck.position.set(0, -0.04, 0.02);
      if (variant.includes("fastback")) {
        deck.rotation.x = 0.18;
      }
      group.add(deck);
      const wicker = new THREE.Mesh(new THREE.BoxGeometry(1.64, 0.16, 0.06), accentMat);
      wicker.position.set(0, 0.06, -0.56);
      wicker.rotation.x = -0.28;
      group.add(wicker);
    } else if (variant.includes("none")) {
      const plate = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.08, 0.42), carbonMat);
      group.add(plate);
      const badge = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.03, 0.08), accentMat);
      badge.position.y = 0.05;
      group.add(badge);
    } else if (variant.includes("ducktail") || variant.includes("lip") || variant.includes("gurney")) {
      const lipHeight = variant.includes("ducktail") ? 0.36 : variant.includes("gurney") ? 0.24 : 0.18;
      const duckShape = new THREE.Shape();
      duckShape.moveTo(0.20, -0.06);
      duckShape.quadraticCurveTo(0.0, lipHeight * 0.5, -0.18, lipHeight);
      duckShape.lineTo(-0.24, lipHeight - 0.04);
      duckShape.quadraticCurveTo(-0.06, lipHeight * 0.3, 0.08, -0.08);
      duckShape.closePath();
      const duckGeom = new THREE.ExtrudeGeometry(duckShape, {
        depth: 1.56,
        curveSegments: 16,
        bevelEnabled: true,
        bevelSize: 0.015,
        bevelThickness: 0.02
      });
      duckGeom.translate(0, 0, -0.78);
      duckGeom.rotateY(-Math.PI / 2);
      const kick = new THREE.Mesh(
        duckGeom,
        variant.includes("chrome") || variant.includes("brass") ? chromeMat : variant.includes("carbon") ? carbonMat : accentMat
      );
      group.add(kick);
      if (variant.includes("gurney") || variant.includes("wicker")) {
        const wicker = new THREE.Mesh(new THREE.BoxGeometry(1.54, 0.09, 0.03), accentMat);
        wicker.position.set(0, lipHeight * 0.85, -0.19);
        group.add(wicker);
      }
    } else if (variant.includes("hyper") || variant.includes("timeattack") || variant.includes("dual-plane") || variant.includes("swan") || variant.includes("drs") || variant.includes("active")) {
      const mainPlane = new THREE.Mesh(buildAirfoil(1.85, 0.44, 0.09), carbonMat);
      mainPlane.position.y = 0.22;
      mainPlane.rotation.x = -0.14;
      group.add(mainPlane);

      const upperPlane = new THREE.Mesh(buildAirfoil(1.80, 0.24, 0.055), accentMat);
      upperPlane.position.set(0, 0.38, -0.14);
      upperPlane.rotation.x = -0.25;
      group.add(upperPlane);

      const plateGeom = new THREE.BoxGeometry(0.05, 0.56, 0.65);
      const lp = new THREE.Mesh(plateGeom, accentMat);
      lp.position.set(-0.92, 0.18, -0.02);
      const rp = new THREE.Mesh(plateGeom, accentMat);
      rp.position.set(0.92, 0.18, -0.02);
      group.add(lp, rp);

      const swanShape = new THREE.Shape();
      swanShape.moveTo(-0.04, -0.25);
      swanShape.bezierCurveTo(-0.08, 0.12, -0.02, 0.35, 0.14, 0.38);
      swanShape.lineTo(0.18, 0.30);
      swanShape.bezierCurveTo(0.05, 0.26, 0.02, 0.08, 0.05, -0.25);
      swanShape.closePath();
      const strutGeom = new THREE.ExtrudeGeometry(swanShape, { depth: 0.05, curveSegments: 14, bevelEnabled: false });
      strutGeom.translate(0, 0, -0.025);
      strutGeom.rotateY(-Math.PI / 2);
      const ls = new THREE.Mesh(strutGeom, darkMetalMat);
      ls.position.set(-0.42, 0, 0);
      const rs = new THREE.Mesh(strutGeom, darkMetalMat);
      rs.position.set(0.42, 0, 0);
      group.add(ls, rs);
    } else if (variant.includes("whale") || variant.includes("tea")) {
      const tray = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.12, 0.68), accentMat);
      tray.position.set(0, 0.08, -0.05);
      const rubberLip = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.14, 0.08), rubberMat);
      rubberLip.position.set(0, 0.16, -0.36);
      group.add(tray, rubberLip);
    } else if (variant.includes("blade")) {
      const blade = new THREE.Mesh(buildAirfoil(1.70, 0.28, 0.06), carbonMat);
      blade.position.y = 0.14;
      group.add(blade);
      const trim = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.02, 0.06), accentMat);
      trim.position.set(0, 0.17, -0.11);
      group.add(trim);
      const pedGeom = new THREE.BoxGeometry(0.08, 0.24, 0.12);
      const lp = new THREE.Mesh(pedGeom, darkMetalMat);
      lp.position.set(-0.55, 0, 0);
      const rp = new THREE.Mesh(pedGeom, darkMetalMat);
      rp.position.set(0.55, 0, 0);
      group.add(lp, rp);
    } else {
      const wing = new THREE.Mesh(buildAirfoil(1.74, 0.40, 0.075), carbonMat);
      wing.position.y = 0.22;
      wing.rotation.x = -0.1;
      group.add(wing);
      const plateGeom = new THREE.BoxGeometry(0.04, 0.36, 0.46);
      const lp = new THREE.Mesh(plateGeom, accentMat);
      lp.position.set(-0.87, 0.2, 0);
      const rp = new THREE.Mesh(plateGeom, accentMat);
      rp.position.set(0.87, 0.2, 0);
      group.add(lp, rp);
      const strutGeom = new THREE.BoxGeometry(0.05, 0.44, 0.14);
      const ls = new THREE.Mesh(strutGeom, chromeMat);
      ls.position.set(-0.36, -0.02, 0.02);
      const rs = new THREE.Mesh(strutGeom, chromeMat);
      rs.position.set(0.36, -0.02, 0.02);
      group.add(ls, rs);
    }
    return group;
  }

  // 2. WHEELS / RIMS / TIRES
  if (cat.includes("tire") || cat.includes("wheel") || cat.includes("rim")) {
    const isKnobby = variant.includes("knobby") || variant.includes("baja") || variant.includes("37\"");
    const isBillet = variant.includes("billet") || variant.includes("22\"") || variant.includes("deep");
    const isWide = variant.includes("355") || variant.includes("335") || variant.includes("drag") || isKnobby;
    const tireWidth = isWide ? 0.56 : 0.42;
    const isHighProfile = variant.includes("45") || variant.includes("drag") || isKnobby;
    const rimRadius = isHighProfile ? 0.42 : isBillet ? 0.56 : 0.52;

    const tire = new THREE.Mesh(new THREE.CylinderGeometry(0.74, 0.74, tireWidth, 28), rubberMat);
    tire.rotation.z = Math.PI / 2;
    group.add(tire);

    if (isKnobby) {
      const lugGeom = new THREE.BoxGeometry(tireWidth * 0.92, 0.09, 0.14);
      for (let l = 0; l < 14; l++) {
        const a = (l * Math.PI * 2) / 14;
        const lug = new THREE.Mesh(lugGeom, rubberMat);
        lug.position.set(0, Math.cos(a) * 0.745, Math.sin(a) * 0.745);
        lug.rotation.x = -a;
        group.add(lug);
      }
    }

    // Sidewall stripe accent
    let stripeColor = accent;
    if (variant.includes("red")) stripeColor = new THREE.Color(0xef4444);
    else if (variant.includes("white") || variant.includes("hoosier")) stripeColor = new THREE.Color(0xf8fafc);
    else if (variant.includes("yellow")) stripeColor = new THREE.Color(0xfacc15);
    else if (variant.includes("gold")) stripeColor = new THREE.Color(0xf59e0b);
    else if (variant.includes("green") || variant.includes("toxic")) stripeColor = new THREE.Color(0x10b981);
    else if (variant.includes("violet")) stripeColor = new THREE.Color(0xa855f7);
    else if (variant.includes("nitro")) stripeColor = new THREE.Color(0x00f0ff);

    const showStripe = !variant.includes("street slick");
    if (showStripe) {
      const stripeMat = new THREE.MeshStandardMaterial({
        color: stripeColor,
        emissive: stripeColor,
        emissiveIntensity: 0.35,
        roughness: 0.3
      });
      const ringGeom = new THREE.TorusGeometry(0.62, 0.022, 8, 28);
      const r1 = new THREE.Mesh(ringGeom, stripeMat);
      r1.rotation.y = Math.PI / 2;
      r1.position.x = tireWidth / 2 + 0.005;
      const r2 = new THREE.Mesh(ringGeom, stripeMat);
      r2.rotation.y = Math.PI / 2;
      r2.position.x = -tireWidth / 2 - 0.005;
      group.add(r1, r2);
    }

    // Rim barrel & outer lip ring
    const barrelMat = variant.includes("carbon") ? carbonMat : variant.includes("white") ? new THREE.MeshStandardMaterial({ color: 0xf8fafc, metalness: 0.4, roughness: 0.25 }) : chromeMat;
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(rimRadius, rimRadius, tireWidth * 1.02, 24), darkMetalMat);
    rim.rotation.z = Math.PI / 2;
    group.add(rim);

    const lipGeom = new THREE.TorusGeometry(rimRadius, 0.032, 10, 28);
    const lipMat = variant.includes("chrome") || variant.includes("deep dish") ? chromeMat : accentMat;
    const outerLip = new THREE.Mesh(lipGeom, lipMat);
    outerLip.rotation.y = Math.PI / 2;
    outerLip.position.x = tireWidth * 0.51;
    group.add(outerLip);

    // Distinct spoke styles
    const spokeCount =
      variant.includes("mesh") || variant.includes("starlight") ? 10 :
      variant.includes("monoblock") ? 7 :
      variant.includes("te37") || variant.includes("beadlock") ? 6 :
      variant.includes("turbine") ? 8 :
      variant.includes("carbon aero") ? 4 : 5;

    for (let i = 0; i < spokeCount; i++) {
      const spokeGeom =
        variant.includes("carbon aero")
          ? new THREE.BoxGeometry(0.06, rimRadius * 0.92, 0.18)
          : variant.includes("mesh") || variant.includes("starlight")
          ? new THREE.BoxGeometry(0.05, rimRadius * 0.92, 0.045)
          : variant.includes("monoblock")
          ? new THREE.BoxGeometry(0.06, rimRadius * 0.92, 0.065)
          : new THREE.BoxGeometry(0.06, rimRadius * 0.92, 0.09);

      const spoke = new THREE.Mesh(spokeGeom, variant.includes("monoblock") ? darkMetalMat : barrelMat);
      const angle = (i * Math.PI * 2) / spokeCount;
      spoke.rotation.x = angle;
      if (variant.includes("turbine")) {
        spoke.rotation.z = 0.22;
      }
      spoke.position.x = tireWidth * 0.42;
      group.add(spoke);
    }

    if (variant.includes("beadlock")) {
      for (let b = 0; b < 12; b++) {
        const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.06, 6), goldMat);
        bolt.rotation.z = Math.PI / 2;
        const a = (b * Math.PI * 2) / 12;
        bolt.position.set(tireWidth * 0.54, Math.cos(a) * (rimRadius + 0.01), Math.sin(a) * (rimRadius + 0.01));
        group.add(bolt);
      }
    }

    // Center hub + brake disc peek
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, tireWidth * 1.08, 12), accentMat);
    hub.rotation.z = Math.PI / 2;
    group.add(hub);
    return group;
  }

  // 3. FRONT SPLITTER / BUMPER / OVERRIDERS / BAJA BULL BAR
  if (cat.includes("bumperfront") || cat.includes("splitter") || cat.includes("front_bumper")) {
    if (variant.includes("bull") || variant.includes("winch") || variant.includes("pre-runner") || variant.includes("prerunner") || variant.includes("bash") || variant.includes("skid") || variant.includes("shackle")) {
      const tubeMat = variant.includes("chrome") ? chromeMat : darkMetalMat;
      const mainBar = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 1.72, 12), tubeMat);
      mainBar.rotation.z = Math.PI / 2;
      mainBar.position.set(0, 0.04, 0.16);
      const bullHoop = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.055, 10, 20, Math.PI), tubeMat);
      bullHoop.position.set(0, 0.04, 0.20);
      bullHoop.rotation.x = 0.22;
      const bashPlate = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.06, 0.62), chromeMat);
      bashPlate.position.set(0, -0.22, 0.02);
      bashPlate.rotation.x = -0.45;
      group.add(mainBar, bullHoop, bashPlate);
      for (const sx of [-0.52, 0.52]) {
        const shackle = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.03, 8, 16), redMat);
        shackle.position.set(sx, -0.06, 0.24);
        group.add(shackle);
      }
      if (variant.includes("winch")) {
        const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.44, 14), goldMat);
        drum.rotation.z = Math.PI / 2;
        drum.position.set(0, 0.06, 0.08);
        group.add(drum);
      }
      return group;
    }

    if (variant.includes("overrider") || variant.includes("valance")) {
      const chromeBar = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.14, 0.16), chromeMat);
      group.add(chromeBar);
      for (const ox of [-0.48, 0.48]) {
        const guard = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.34, 0.2), chromeMat);
        guard.position.set(ox, 0.04, 0.06);
        group.add(guard);
      }
      return group;
    }

    if (variant.includes("kidney")) {
      for (const kx of [-0.26, 0.26]) {
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.032, 8, 18), chromeMat);
        ring.scale.set(0.85, 1.32, 1.0);
        ring.position.set(kx, 0.04, 0.02);
        const grilleCore = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.04, 16), carbonMat);
        grilleCore.rotation.x = Math.PI / 2;
        grilleCore.scale.set(0.82, 1.0, 1.25);
        grilleCore.position.set(kx, 0.04, 0);
        group.add(ring, grilleCore);
      }
      return group;
    }

    const lip = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.07, 0.55), carbonMat);
    lip.position.y = -0.15;
    group.add(lip);

    const fascia = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.28, 0.25), darkMetalMat);
    fascia.position.set(0, 0.02, -0.12);
    group.add(fascia);

    if (variant.includes("fmic") || variant.includes("intercooler")) {
      const fmicCore = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.22, 0.12), chromeMat);
      fmicCore.position.set(0, -0.02, 0.06);
      group.add(fmicCore);
    }

    if (variant.includes("canard") || variant.includes("dive")) {
      const canardGeom = new THREE.BoxGeometry(0.06, 0.16, 0.34);
      const lc = new THREE.Mesh(canardGeom, accentMat);
      lc.position.set(-0.85, 0.06, 0.08);
      lc.rotation.z = 0.45;
      const rc = new THREE.Mesh(canardGeom, accentMat);
      rc.position.set(0.85, 0.06, 0.08);
      rc.rotation.z = -0.45;
      group.add(lc, rc);
    } else if (variant.includes("wide")) {
      const flareGeom = new THREE.BoxGeometry(0.22, 0.32, 0.45);
      const lf = new THREE.Mesh(flareGeom, accentMat);
      lf.position.set(-0.86, 0.05, -0.05);
      const rf = new THREE.Mesh(flareGeom, accentMat);
      rf.position.set(0.86, 0.05, -0.05);
      group.add(lf, rf);
    }

    const rodGeom = new THREE.CylinderGeometry(0.018, 0.018, 0.25, 8);
    const lr = new THREE.Mesh(rodGeom, chromeMat);
    lr.position.set(-0.42, -0.02, 0.2);
    const rr = new THREE.Mesh(rodGeom, chromeMat);
    rr.position.set(0.42, -0.02, 0.2);
    group.add(lr, rr);
    return group;
  }

  // 4. REAR DIFFUSER / BUMPER / BUMPERETTES / TRUCK TUBE & ROLL PAN
  if (cat.includes("bumperrear") || cat.includes("diffuser")) {
    if (variant.includes("tube") || variant.includes("shackle") || variant.includes("step bumper") || variant.includes("hitch")) {
      const upperBar = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 1.72, 12), darkMetalMat);
      upperBar.rotation.z = Math.PI / 2;
      upperBar.position.y = 0.08;
      const lowerBar = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.14, 0.26), variant.includes("step") ? chromeMat : darkMetalMat);
      lowerBar.position.y = -0.06;
      const hitch = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.22, 0.28), darkMetalMat);
      hitch.position.set(0, -0.18, 0.08);
      group.add(upperBar, lowerBar, hitch);
      for (const sx of [-0.52, 0.52]) {
        const shackle = new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.028, 8, 16), redMat);
        shackle.position.set(sx, -0.08, 0.16);
        group.add(shackle);
      }
      return group;
    }

    if (variant.includes("roll pan")) {
      const pan = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.34, 0.24), accentMat);
      const plateRecess = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.2, 0.06), darkMetalMat);
      plateRecess.position.set(0, 0, 0.11);
      group.add(pan, plateRecess);
      return group;
    }

    if (variant.includes("bumperette") || variant.includes("vintage")) {
      for (const bx of [-0.55, 0.55]) {
        const bar = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.16, 0.18), chromeMat);
        bar.position.set(bx, 0, 0);
        const over = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.34, 0.22), chromeMat);
        over.position.set(bx, 0.04, 0.05);
        group.add(bar, over);
      }
      return group;
    }

    const base = new THREE.Mesh(new THREE.BoxGeometry(1.68, 0.18, 0.45), carbonMat);
    group.add(base);
    for (let i = -2; i <= 2; i++) {
      const fin = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.24, 0.5), accentMat);
      fin.position.set(i * 0.32, -0.08, 0.04);
      group.add(fin);
    }
    if (variant.includes("led") || variant.includes("rain")) {
      const f1Light = new THREE.Mesh(
        new THREE.BoxGeometry(0.22, 0.08, 0.06),
        new THREE.MeshStandardMaterial({ color: 0xff0033, emissive: 0xff0033, emissiveIntensity: 2.5 })
      );
      f1Light.position.set(0, -0.04, 0.26);
      group.add(f1Light);
    }
    return group;
  }

  // 5. SIDE SKIRTS / ROCK SLIDERS / NERF BARS
  if (cat.includes("skirt") || cat.includes("bargeboard")) {
    if (variant.includes("slider") || variant.includes("nerf") || variant.includes("step bar")) {
      const mainTube = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 1.88, 12), variant.includes("alloy") ? chromeMat : darkMetalMat);
      mainTube.rotation.z = Math.PI / 2;
      mainTube.position.set(0, 0, 0.14);
      const railTube = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 1.82, 12), darkMetalMat);
      railTube.rotation.z = Math.PI / 2;
      railTube.position.set(0, 0.02, -0.10);
      group.add(mainTube, railTube);
      for (const sx of [-0.62, 0, 0.62]) {
        const gusset = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.08, 0.26), accentMat);
        gusset.position.set(sx, 0, 0.02);
        group.add(gusset);
      }
      return group;
    }

    const beam = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.08, 0.32), variant.includes("chrome") ? chromeMat : carbonMat);
    group.add(beam);
    const blade = new THREE.Mesh(
      new THREE.BoxGeometry(1.9, variant.includes("wide") || variant.includes("overfender") ? 0.18 : 0.06, 0.12),
      variant.includes("chrome") ? chromeMat : accentMat
    );
    blade.position.set(0, 0.04, 0.14);
    group.add(blade);
    return group;
  }

  // 6. HOOD / BONNET
  if (cat.includes("hood")) {
    const isCarbon = variant.includes("carbon") || variant.includes("naca") || variant.includes("reverse") || variant.includes("faceted");
    const hoodMat = isCarbon ? carbonMat : accentMat;
    const panel = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.08, 1.25), hoodMat);
    group.add(panel);
    if (variant.includes("leather") || variant.includes("strapped")) {
      const leatherMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.72, metalness: 0.15 });
      for (const sx of [-0.42, 0.42]) {
        const strap = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.04, 1.28), leatherMat);
        strap.position.set(sx, 0.055, 0);
        const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.06, 0.11), goldMat);
        buckle.position.set(sx, 0.065, 0.42);
        group.add(strap, buckle);
      }
    } else if (variant.includes("brass") || variant.includes("vented") || variant.includes("louver") || variant.includes("naca") || variant.includes("reverse")) {
      const louverMat = variant.includes("brass") ? goldMat : darkMetalMat;
      for (let row = -1; row <= 1; row++) {
        const louver = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.04, 0.12), louverMat);
        louver.position.set(-0.36, 0.05, row * 0.24);
        louver.rotation.x = 0.25;
        const louverR = louver.clone();
        louverR.position.x = 0.36;
        group.add(louver, louverR);
      }
    } else if (variant.includes("scoop") || variant.includes("shaker") || variant.includes("bulge")) {
      const scoop = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.14, 0.52), accentMat);
      scoop.position.set(-0.28, 0.09, 0.1);
      const scoopR = scoop.clone();
      scoopR.position.x = 0.28;
      group.add(scoop, scoopR);
    } else if (variant.includes("glass")) {
      const glass = new THREE.Mesh(
        new THREE.BoxGeometry(0.75, 0.04, 0.72),
        new THREE.MeshStandardMaterial({ color: 0x38bdf8, metalness: 0.9, roughness: 0.08, transparent: true, opacity: 0.55 })
      );
      glass.position.y = 0.04;
      const glowCore = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.08, 0.52), goldMat);
      glowCore.position.y = -0.02;
      group.add(glass, glowCore);
    }
    return group;
  }

  // 7. EXHAUST SYSTEM
  if (cat.includes("exhaust")) {
    const pipeMat = variant.includes("carbon") ? carbonMat : chromeMat;
    const tipMat = variant.includes("titanium") || variant.includes("flame")
      ? new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x6366f1, emissiveIntensity: 0.7, metalness: 0.9, roughness: 0.15 })
      : pipeMat;

    if (variant.includes("smokestack") || variant.includes("vertical")) {
      const crossPipe = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 1.15, 14), darkMetalMat);
      crossPipe.rotation.z = Math.PI / 2;
      crossPipe.position.y = -0.36;
      group.add(crossPipe);
      for (const sx of [-0.46, 0.46]) {
        const stack = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.10, 1.08, 16), chromeMat);
        stack.position.set(sx, 0.12, 0);
        const miterTip = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.12, 0.22, 16), tipMat);
        miterTip.position.set(sx, 0.68, -0.02);
        miterTip.rotation.x = -0.25;
        group.add(stack, miterTip);
      }
      return group;
    }

    const count = variant.includes("quad") ? 4 : variant.includes("straight") ? 1 : 2;
    for (let i = 0; i < count; i++) {
      const offsetX = count === 1 ? 0 : count === 2 ? (i === 0 ? -0.35 : 0.35) : (i - 1.5) * 0.28;
      const pipe = new THREE.Mesh(
        new THREE.CylinderGeometry(count === 1 ? 0.2 : 0.12, count === 1 ? 0.22 : 0.13, 0.95, 16),
        pipeMat
      );
      pipe.rotation.x = Math.PI / 2;
      pipe.position.set(offsetX, 0, -0.1);
      group.add(pipe);

      const tip = new THREE.Mesh(
        new THREE.CylinderGeometry(count === 1 ? 0.23 : 0.145, count === 1 ? 0.22 : 0.13, 0.28, 16),
        tipMat
      );
      tip.rotation.x = Math.PI / 2;
      tip.position.set(offsetX, 0, 0.45);
      group.add(tip);
    }

    // Y-Collector / muffler box
    const muffler = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.26, 0.42), darkMetalMat);
    muffler.position.set(0, 0, -0.45);
    group.add(muffler);
    return group;
  }

  // 8. BRAKES / ROTORS / PADS / LINES / MASTER CYLINDER
  if (cat.includes("brakepad") || cat.includes("brake_pad") || cat.includes("pad")) {
    for (const px of [-0.34, 0.34]) {
      const backingPlate = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.68, 0.12), tierMat);
      backingPlate.position.set(px, 0, -0.06);
      const frictionCompound = new THREE.Mesh(
        new THREE.BoxGeometry(0.48, 0.56, 0.14),
        tierRank >= 3 ? goldMat : tierRank === 2 ? redMat : rubberMat
      );
      frictionCompound.position.set(px, 0, 0.05);
      const chamferGroove = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.58, 0.155), darkMetalMat);
      chamferGroove.position.set(px, 0, 0.06);
      const clipTab = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.14, 0.14), accentMat);
      clipTab.position.set(px, 0.39, -0.04);
      group.add(backingPlate, frictionCompound, chamferGroove, clipTab);
    }
    return group;
  }

  if (cat.includes("brakeline") || cat.includes("brake_line")) {
    const lineMat = tierRank >= 3 ? titaniumMat : chromeMat;
    for (const lx of [-0.35, 0.35]) {
      const hose = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.055, 10, 22, Math.PI * 1.35), lineMat);
      hose.position.set(lx, 0, 0);
      hose.rotation.z = lx < 0 ? 0.45 : -0.45;
      const banjoTop = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.12, 14), accentMat);
      banjoTop.rotation.x = Math.PI / 2;
      banjoTop.position.set(lx * 0.7, 0.28, 0);
      const banjoBot = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.12, 14), goldMat);
      banjoBot.rotation.x = Math.PI / 2;
      banjoBot.position.set(lx * 1.15, -0.28, 0);
      group.add(hose, banjoTop, banjoBot);
    }
    return group;
  }

  if (cat.includes("master")) {
    const reservoir = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.42, 16), chromeMat);
    reservoir.position.set(-0.22, 0.28, 0);
    const cylinder = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.95, 16), darkMetalMat);
    cylinder.rotation.z = Math.PI / 2;
    const pistonCap = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.16, 14), accentMat);
    pistonCap.rotation.z = Math.PI / 2;
    pistonCap.position.x = 0.48;
    const booster = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 0.26, 20), tierRank >= 3 ? carbonMat : tierMat);
    booster.rotation.z = Math.PI / 2;
    booster.position.x = -0.52;
    group.add(booster, cylinder, reservoir, pistonCap);
    return group;
  }

  if (cat.includes("brake") || cat.includes("caliper") || cat.includes("rotor")) {
    const isCarbon = variant.includes("carbon") || variant.includes("ceramic") || tierRank >= 3;
    const rotorMat = isCarbon ? carbonMat : chromeMat;
    const rotor = new THREE.Mesh(new THREE.CylinderGeometry(0.76, 0.76, 0.08, variant.includes("wave") ? 12 : 32), rotorMat);
    rotor.rotation.z = Math.PI / 2;
    group.add(rotor);

    if (variant.includes("slot") || variant.includes("j-hook") || variant.includes("two-piece")) {
      for (let s = 0; s < 8; s++) {
        const slot = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.28, 0.03), darkMetalMat);
        const a = (s * Math.PI * 2) / 8;
        slot.position.set(0, Math.cos(a) * 0.56, Math.sin(a) * 0.56);
        slot.rotation.x = a + 0.35;
        group.add(slot);
      }
    }
    if (variant.includes("drill") || variant.includes("dimple") || variant.includes("two-piece")) {
      for (let d = 0; d < 12; d++) {
        const hole = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.1, 8), darkMetalMat);
        hole.rotation.z = Math.PI / 2;
        const a = (d * Math.PI * 2) / 12;
        hole.position.set(0, Math.cos(a) * 0.56, Math.sin(a) * 0.56);
        group.add(hole);
      }
    }

    const hatMat = variant.includes("gold") ? goldMat : variant.includes("carbon") ? darkMetalMat : accentMat;
    const hat = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.14, 18), hatMat);
    hat.rotation.z = Math.PI / 2;
    group.add(hat);

    const caliper = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.48, 0.34), accentMat);
    caliper.position.set(0.04, 0.45, 0.22);
    caliper.rotation.x = -0.32;
    group.add(caliper);
    return group;
  }

  // 9. FORCED INDUCTION (N/A VELOCITY STACKS / TURBO / TWIN TURBO / SUPERCHARGER)
  if (cat.includes("forced_induction") || cat.includes("turbo") || cat.includes("supercharger") || cat.includes("induction")) {
    if (variant === "none" || variant.includes("natural")) {
      // Natural Aspiration CNC Individual Velocity Stack Trumpets
      const basePlenum = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.18, 0.52), darkMetalMat);
      basePlenum.position.y = -0.28;
      group.add(basePlenum);
      for (let i = 0; i < 6; i++) {
        const tx = -0.55 + i * 0.22;
        const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.072, 0.58, 16), tierRank >= 3 ? goldMat : chromeMat);
        tube.position.set(tx, 0.06, 0);
        const bell = new THREE.Mesh(new THREE.TorusGeometry(0.098, 0.025, 8, 16), accentMat);
        bell.rotation.x = Math.PI / 2;
        bell.position.set(tx, 0.36, 0);
        group.add(tube, bell);
      }
      return group;
    }

    if (variant.includes("supercharger") || variant.includes("blower") || variant.includes("4.5l")) {
      const isHeavyTruckBlower = variant.includes("4.5l") || variant.includes("top-mount") || variant.includes("caliber");
      const blower = new THREE.Mesh(
        new THREE.BoxGeometry(isHeavyTruckBlower ? 0.78 : 0.65, isHeavyTruckBlower ? 0.52 : 0.45, isHeavyTruckBlower ? 1.08 : 0.95),
        isHeavyTruckBlower ? chromeMat : tierRank >= 3 ? carbonMat : chromeMat
      );
      group.add(blower);
      const pulley = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.14, 18), accentMat);
      pulley.rotation.x = Math.PI / 2;
      pulley.position.set(0, 0, 0.62);
      group.add(pulley);
      const scoop = new THREE.Mesh(new THREE.BoxGeometry(isHeavyTruckBlower ? 0.68 : 0.55, 0.30, 0.58), isHeavyTruckBlower ? darkMetalMat : tierRank >= 4 ? goldMat : redMat);
      scoop.position.set(0, 0.38, 0.12);
      group.add(scoop);
      if (isHeavyTruckBlower) {
        for (const bx of [-0.18, 0.18]) {
          const butterfly = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.06, 16), redMat);
          butterfly.rotation.x = Math.PI / 2;
          butterfly.position.set(bx, 0.39, 0.43);
          group.add(butterfly);
        }
      }
      return group;
    }

    const isTwin = variant.includes("twin");
    const offsets = isTwin ? [-0.46, 0.46] : [0];
    offsets.forEach((ox) => {
      const turboGroup = new THREE.Group();
      const snail = new THREE.Mesh(new THREE.TorusGeometry(0.38, 0.18, 14, 24, Math.PI * 1.65), tierRank >= 3 ? titaniumMat : chromeMat);
      const chra = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.32, 14), goldMat);
      chra.rotation.x = Math.PI / 2;
      const inlet = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.18, 0.34, 14), accentMat);
      inlet.rotation.z = Math.PI / 2;
      inlet.position.set(0.3, 0.34, 0);
      turboGroup.add(snail, chra, inlet);
      turboGroup.position.x = ox;
      if (isTwin) turboGroup.scale.setScalar(0.75);
      group.add(turboGroup);
    });
    return group;
  }

  // 10. SUSPENSION / COILOVERS / CONTROL ARMS / SWAY / STRUT / CHASSIS BRACING
  if (cat.includes("controlarm") || cat.includes("control_arm")) {
    const legL = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 1.08, 12), tierMat);
    legL.rotation.z = 0.52;
    legL.position.set(-0.28, 0.04, 0.28);
    const legR = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 1.08, 12), tierMat);
    legR.rotation.z = 0.52;
    legR.position.set(-0.28, 0.04, -0.28);
    const ballJoint = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.24, 16), accentMat);
    ballJoint.position.set(0.22, 0.28, 0);
    const crossWeb = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.06, 0.42), carbonMat);
    crossWeb.position.set(-0.08, 0.14, 0);
    crossWeb.rotation.z = 0.52;
    group.add(legL, legR, ballJoint, crossWeb);
    for (const bz of [-0.52, 0.52]) {
      const bushing = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.18, 14), goldMat);
      bushing.rotation.x = Math.PI / 2;
      bushing.position.set(-0.72, -0.18, bz);
      group.add(bushing);
    }
    return group;
  }

  if (cat.includes("chassisbracing") || cat.includes("chassis_bracing")) {
    const plate = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.09, 0.42), goldMat);
    group.add(plate);
    for (const dir of [-1, 1]) {
      const arm = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.075, 0.11), accentMat);
      arm.rotation.y = dir * 0.62;
      group.add(arm);
    }
    const frontRail = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.08, 0.09), chromeMat);
    frontRail.position.z = 0.46;
    const rearRail = frontRail.clone();
    rearRail.position.z = -0.46;
    group.add(frontRail, rearRail);
    return group;
  }

  if (cat.includes("sway")) {
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 1.65, 12), accentMat);
    bar.rotation.z = Math.PI / 2;
    group.add(bar);
    for (const sx of [-0.78, 0.78]) {
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.1, 0.52), darkMetalMat);
      arm.position.set(sx, 0, 0.22);
      const link = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.32, 8), goldMat);
      link.position.set(sx, -0.15, 0.42);
      group.add(arm, link);
    }
    return group;
  }

  if (cat.includes("strut") || cat.includes("bracing")) {
    for (const sx of [-0.62, 0.62]) {
      const mount = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.055, 8, 18), accentMat);
      mount.rotation.x = Math.PI / 2;
      mount.position.set(sx, -0.1, 0);
      group.add(mount);
    }
    const bar1 = new THREE.Mesh(new THREE.BoxGeometry(1.24, 0.07, 0.1), chromeMat);
    bar1.position.set(0, 0.04, 0.08);
    const bar2 = new THREE.Mesh(new THREE.BoxGeometry(1.24, 0.07, 0.1), carbonMat);
    bar2.position.set(0, 0.04, -0.08);
    group.add(bar1, bar2);
    return group;
  }

  if (cat.includes("suspension")) {
    const isBajaBypass = variant.includes("baja") || variant.includes("bypass") || variant.includes("4.0\"");
    const isDropCradle = variant.includes("cradle") || variant.includes("drop") || variant.includes("4-link");
    const shock = new THREE.Mesh(new THREE.CylinderGeometry(isBajaBypass ? 0.14 : 0.12, isBajaBypass ? 0.14 : 0.12, isBajaBypass ? 1.42 : 1.25, 16), chromeMat);
    group.add(shock);
    const springGeom = new THREE.TorusGeometry(isBajaBypass ? 0.28 : 0.25, 0.05, 10, 28);
    const orangeMat = new THREE.MeshStandardMaterial({ color: 0xf97316, metalness: 0.72, roughness: 0.24 });
    for (let i = -3; i <= 3; i++) {
      const coil = new THREE.Mesh(springGeom, isBajaBypass && i > 0 ? orangeMat : accentMat);
      coil.rotation.x = Math.PI / 2;
      coil.position.y = i * 0.12;
      group.add(coil);
    }
    if (isBajaBypass) {
      for (const rx of [-0.36, 0.36]) {
        const reservoir = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.105, 0.72, 14), rx < 0 ? orangeMat : titaniumMat);
        reservoir.position.set(rx, 0.22, 0.12);
        group.add(reservoir);
      }
    } else if (isDropCradle) {
      const cradleBar = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.12, 0.24), darkMetalMat);
      cradleBar.position.y = -0.52;
      group.add(cradleBar);
    } else if (tierRank >= 2) {
      const piggyback = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.55, 12), tierMat);
      piggyback.position.set(0.32, 0.25, 0);
      group.add(piggyback);
    }
    const topHat = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.1, 16), goldMat);
    topHat.position.y = 0.62;
    group.add(topHat);
    return group;
  }

  // 11. TRANSMISSION / FLYWHEEL / SHORT SHIFTER / AXLES / CLUTCH / DIFF / DRIVESHAFT
  if (cat.includes("flywheel")) {
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.68, 0.11, 28), tierMat);
    disc.rotation.z = Math.PI / 2;
    const gearRing = new THREE.Mesh(new THREE.TorusGeometry(0.69, 0.045, 8, 28), goldMat);
    gearRing.rotation.y = Math.PI / 2;
    const frictionRing = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 0.13, 22), darkMetalMat);
    frictionRing.rotation.z = Math.PI / 2;
    group.add(disc, gearRing, frictionRing);
    for (let h = 0; h < 6; h++) {
      const a = (h * Math.PI * 2) / 6;
      const cutout = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.15, 12), accentMat);
      cutout.rotation.z = Math.PI / 2;
      cutout.position.set(0, Math.cos(a) * 0.32, Math.sin(a) * 0.32);
      group.add(cutout);
    }
    return group;
  }

  if (cat.includes("shortshifter") || cat.includes("short_shifter")) {
    const baseGate = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.16, 0.66), darkMetalMat);
    baseGate.position.y = -0.34;
    const tower = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 0.32, 16), tierMat);
    tower.position.y = -0.14;
    const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.065, 0.72, 12), chromeMat);
    stick.position.y = 0.2;
    stick.rotation.x = 0.16;
    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.17, 16, 14), accentMat);
    knob.position.set(0, 0.56, 0.06);
    group.add(baseGate, tower, stick, knob);
    return group;
  }

  if (cat.includes("axle")) {
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 1.56, 14), tierMat);
    shaft.rotation.z = Math.PI / 2;
    group.add(shaft);
    for (const ax of [-0.52, 0.52]) {
      const boot = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.11, 0.34, 16), rubberMat);
      boot.rotation.z = ax < 0 ? Math.PI / 2 : -Math.PI / 2;
      boot.position.x = ax;
      const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 0.22, 16), accentMat);
      cup.rotation.z = Math.PI / 2;
      cup.position.x = ax < 0 ? -0.74 : 0.74;
      group.add(boot, cup);
    }
    return group;
  }

  if (cat.includes("clutch")) {
    const flywheel = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.12, 24), darkMetalMat);
    flywheel.rotation.z = Math.PI / 2;
    flywheel.position.x = -0.18;
    const pressurePlate = new THREE.Mesh(new THREE.CylinderGeometry(0.54, 0.54, 0.16, 20), accentMat);
    pressurePlate.rotation.z = Math.PI / 2;
    pressurePlate.position.x = 0.06;
    const splineHub = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.38, 12), goldMat);
    splineHub.rotation.z = Math.PI / 2;
    splineHub.position.x = 0.18;
    group.add(flywheel, pressurePlate, splineHub);
    return group;
  }

  if (cat.includes("differential")) {
    const diffCase = new THREE.Mesh(new THREE.SphereGeometry(0.42, 16, 14), darkMetalMat);
    const finCover = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.22, 16), accentMat);
    finCover.rotation.x = Math.PI / 2;
    finCover.position.z = 0.3;
    const axleL = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 1.55, 12), chromeMat);
    axleL.rotation.z = Math.PI / 2;
    group.add(diffCase, finCover, axleL);
    return group;
  }

  if (cat.includes("driveshaft") || cat.includes("driveline")) {
    const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 1.5, 16), carbonMat);
    tube.rotation.z = Math.PI / 2;
    const flangeL = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.12, 12), accentMat);
    flangeL.rotation.z = Math.PI / 2;
    flangeL.position.x = -0.74;
    const flangeR = flangeL.clone();
    flangeR.position.x = 0.74;
    group.add(tube, flangeL, flangeR);
    return group;
  }

  if (cat.includes("transmission")) {
    const bell = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.32, 0.55, 18), darkMetalMat);
    bell.rotation.z = Math.PI / 2;
    bell.position.x = -0.3;
    const caseMesh = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.52, 0.52), chromeMat);
    caseMesh.position.x = 0.25;
    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.45, 12), accentMat);
    collar.rotation.z = Math.PI / 2;
    collar.position.x = 0.72;
    group.add(bell, caseMesh, collar);
    return group;
  }

  // 12. CHASSIS MONOCOQUE & TRUCK FRAMES
  if (cat.includes("chassis") || cat.includes("frame")) {
    if (variant.includes("baja") || variant.includes("chromoly") || variant.includes("trophy")) {
      const bellySkid = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.08, 1.72), darkMetalMat);
      bellySkid.position.y = -0.26;
      group.add(bellySkid);
      const orangeTube = new THREE.MeshStandardMaterial({ color: 0xf97316, metalness: 0.72, roughness: 0.25 });
      for (const sx of [-0.48, 0.48]) {
        const lowerRail = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 1.78, 10), darkMetalMat);
        lowerRail.rotation.x = Math.PI / 2;
        lowerRail.position.set(sx, -0.18, 0);
        const upperCage = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 1.48, 10), orangeTube);
        upperCage.rotation.x = Math.PI / 2;
        upperCage.position.set(sx * 0.85, 0.28, -0.08);
        const shockHoop = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.038, 8, 16, Math.PI), orangeTube);
        shockHoop.rotation.y = Math.PI / 2;
        shockHoop.position.set(sx, -0.02, 0.56);
        group.add(lowerRail, upperCage, shockHoop);
      }
      const bedRing = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.16, 16), accentMat);
      bedRing.position.set(0, 0.06, -0.46);
      bedRing.rotation.x = 0.55;
      group.add(bedRing);
      return group;
    }

    if (variant.includes("striker") || variant.includes("sport-truck") || variant.includes("boxed")) {
      for (const sx of [-0.46, 0.46]) {
        const boxedRail = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.16, 1.84), darkMetalMat);
        boxedRail.position.set(sx, -0.14, 0);
        group.add(boxedRail);
      }
      for (const cz of [-0.62, 0, 0.62]) {
        const crossMember = new THREE.Mesh(new THREE.BoxGeometry(1.02, 0.12, 0.12), accentMat);
        crossMember.position.set(0, -0.14, cz);
        group.add(crossMember);
      }
      const cabHoop = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.048, 10, 20, Math.PI), chromeMat);
      cabHoop.position.set(0, -0.04, 0.14);
      group.add(cabHoop);
      return group;
    }

    const floor = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.1, 1.75), carbonMat);
    floor.position.y = -0.22;
    group.add(floor);
    const tub = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.32, 0.95), accentMat);
    group.add(tub);
    const railGeom = new THREE.CylinderGeometry(0.04, 0.04, 1.7, 10);
    const lRail = new THREE.Mesh(railGeom, chromeMat);
    lRail.rotation.x = Math.PI / 2;
    lRail.position.set(-0.46, 0.14, 0);
    const rRail = lRail.clone();
    rRail.position.x = 0.46;
    group.add(lRail, rRail);
    return group;
  }

  // 13. SIDE MIRROR ASSEMBLIES
  if (cat.includes("mirror")) {
    const mirrorGlass = new THREE.MeshPhysicalMaterial({
      color: 0xdbeafe,
      metalness: 0.98,
      roughness: 0.04,
      clearcoat: 1.0
    });
    const isBullet = variant.includes("chrome") || variant.includes("bullet");
    const isAero = variant.includes("aero") || variant.includes("blade") || variant.includes("dtm");
    const isBody = variant.includes("body");
    const housingMat = isBullet ? chromeMat : isBody ? accentMat : carbonMat;

    if (isBullet) {
      const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.11, 0.55, 12), chromeMat);
      stalk.position.set(-0.22, -0.22, 0);
      stalk.rotation.z = 0.45;
      const pod = new THREE.Mesh(new THREE.CapsuleGeometry(0.32, 0.72, 10, 18), chromeMat);
      pod.rotation.x = Math.PI / 2;
      pod.position.set(0.08, 0.08, 0);
      const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.06, 18), mirrorGlass);
      lens.rotation.x = Math.PI / 2;
      lens.position.set(0.08, 0.08, -0.52);
      group.add(stalk, pod, lens);
      return group;
    }

    if (isAero) {
      const s1 = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.09, 0.24), carbonMat);
      s1.position.set(-0.34, 0.05, 0.1);
      s1.rotation.z = -0.22;
      const s2 = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.09, 0.22), carbonMat);
      s2.position.set(-0.34, -0.14, -0.05);
      s2.rotation.z = -0.16;
      const pod = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.34, 0.62), carbonMat);
      pod.position.set(0.12, 0.05, 0);
      const cap = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.11, 0.58), accentMat);
      cap.position.set(0.12, 0.25, 0);
      const endplate = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.46, 0.72), carbonMat);
      endplate.position.set(0.60, 0.08, 0);
      const lens = new THREE.Mesh(new THREE.PlaneGeometry(0.76, 0.26), mirrorGlass);
      lens.position.set(0.12, 0.05, -0.32);
      lens.rotation.y = Math.PI;
      group.add(s1, s2, pod, cap, endplate, lens);
      return group;
    }

    const stalk = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.16, 0.3), darkMetalMat);
    stalk.position.set(-0.34, -0.14, 0);
    stalk.rotation.z = -0.25;
    const shell = new THREE.Mesh(new THREE.CapsuleGeometry(0.28, 0.48, 10, 16), housingMat);
    shell.rotation.z = Math.PI / 2;
    shell.position.set(0.12, 0.06, 0);
    const lens = new THREE.Mesh(new THREE.PlaneGeometry(0.66, 0.3), mirrorGlass);
    lens.position.set(0.12, 0.06, -0.31);
    lens.rotation.y = Math.PI;
    group.add(stalk, shell, lens);
    return group;
  }

  // 14. UNDERGLOW / PAINT / DECAL / TINT SWATCH 3D OBJECTS
  if (cat.includes("underglow")) {
    const tube = new THREE.Mesh(
      new THREE.CylinderGeometry(0.08, 0.08, 1.5, 14),
      new THREE.MeshStandardMaterial({ color: accent, emissive: accent, emissiveIntensity: 1.5 })
    );
    tube.rotation.z = Math.PI / 2;
    group.add(tube);
    return group;
  }

  // 15. REAR WINDOW LOUVERS
  if (cat.includes("louver")) {
    const frameL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 1.35), darkMetalMat);
    frameL.position.set(-0.62, 0.04, 0);
    frameL.rotation.x = 0.28;
    const frameR = frameL.clone();
    frameR.position.x = 0.62;
    group.add(frameL, frameR);

    const slatMat = variant.includes("alloy") || variant.includes("brushed")
      ? chromeMat
      : variant.includes("body")
      ? accentMat
      : carbonMat;
    for (let i = -2; i <= 2; i++) {
      const slat = new THREE.Mesh(new THREE.BoxGeometry(1.26, 0.045, 0.22), slatMat);
      slat.position.set(0, 0.14 - i * 0.055, i * 0.24);
      slat.rotation.x = 0.42;
      group.add(slat);
    }
    return group;
  }

  // 16. INTERIOR ROLL CAGE & X-BRACE
  if (cat.includes("rollcage") || cat.includes("cage")) {
    const barMat = variant.includes("neon")
      ? accentMat
      : variant.includes("red") || variant.includes("clubsport")
      ? redMat
      : variant.includes("carbon")
      ? carbonMat
      : chromeMat;

    const hoop = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.055, 10, 24, Math.PI), barMat);
    hoop.position.y = -0.15;
    group.add(hoop);

    for (const sx of [-0.58, 0.58]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.85, 10), barMat);
      leg.position.set(sx, -0.05, -0.35);
      leg.rotation.x = -0.65;
      group.add(leg);
    }
    for (const dir of [-1, 1]) {
      const brace = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.038, 1.15, 10), barMat);
      brace.rotation.z = dir * 0.78;
      brace.position.set(0, 0.12, -0.1);
      group.add(brace);
    }
    return group;
  }

  // 17. RACING TOW HOOK / STRAP
  if (cat.includes("tow")) {
    const bracket = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.14, 0.48), darkMetalMat);
    bracket.position.set(0, 0, -0.25);
    group.add(bracket);

    const ringMat = variant.includes("red")
      ? redMat
      : variant.includes("gold")
      ? goldMat
      : variant.includes("chrome")
      ? chromeMat
      : variant.includes("carbon")
      ? carbonMat
      : accentMat;

    if (variant.includes("strap")) {
      const strap = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.05, 0.65), ringMat);
      strap.position.set(0, 0, 0.25);
      const stitch = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.07, 0.14), chromeMat);
      stitch.position.set(0, 0, 0.05);
      group.add(strap, stitch);
    } else {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.065, 12, 24), ringMat);
      ring.rotation.x = Math.PI / 2;
      ring.position.set(0, 0, 0.28);
      group.add(ring);
    }
    return group;
  }

  // 18. FENDER VENTS & EXTRACTOR GILLS
  if (cat.includes("fender") || cat.includes("vent")) {
    const ventMat = variant.includes("alloy") ? chromeMat : variant.includes("body") ? accentMat : carbonMat;
    const housing = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.12, 0.72), darkMetalMat);
    group.add(housing);
    for (let i = -2; i <= 2; i++) {
      const gill = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.18, 0.56), ventMat);
      gill.position.set(i * 0.21, 0.06, 0);
      gill.rotation.z = -0.35;
      group.add(gill);
    }
    return group;
  }

  // 19. TAILLIGHT LENS ASSEMBLIES
  if (cat.includes("taillight")) {
    const glowHex = variant.includes("cyber")
      ? 0x00f0ff
      : variant.includes("yellow")
      ? 0xfacc15
      : variant.includes("clear")
      ? 0xf8fafc
      : variant.includes("smoked")
      ? 0x991b1b
      : 0xff0033;
    const lensMat = new THREE.MeshStandardMaterial({
      color: glowHex,
      emissive: glowHex,
      emissiveIntensity: 1.5,
      roughness: 0.15
    });
    const pod = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.42, 0.26), variant.includes("smoked") ? carbonMat : darkMetalMat);
    group.add(pod);
    for (const hx of [-0.45, -0.15, 0.15, 0.45]) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.032, 10, 20), lensMat);
      ring.position.set(hx, 0, 0.15);
      group.add(ring);
    }
    return group;
  }

  // 20. LICENSE PLATE & RACE TRANSPONDER FRAME
  if (cat.includes("plate")) {
    const frameMat = variant.includes("carbon") ? carbonMat : chromeMat;
    const frame = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.68, 0.08), frameMat);
    const face = new THREE.Mesh(
      new THREE.BoxGeometry(1.24, 0.54, 0.09),
      new THREE.MeshStandardMaterial({ color: variant.includes("timed") ? 0x0f172a : 0xf8fafc, roughness: 0.3 })
    );
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(1.24, 0.12, 0.105), accentMat);
    stripe.position.y = 0.19;
    group.add(frame, face, stripe);
    if (variant.includes("tilted")) {
      group.rotation.x = 0.25;
      group.rotation.y = 0.22;
    }
    return group;
  }

  // 21. ROOF PANELS / SCOOPS / RACKS / LIGHTBARS / ANTENNAS
  if (cat.includes("roof")) {
    const rMat = variant.includes("glass") || variant.includes("panoramic")
      ? new THREE.MeshPhysicalMaterial({ color: 0x0f172a, metalness: 0.9, roughness: 0.08, transparent: true, opacity: 0.65 })
      : variant.includes("carbon") || variant.includes("gt3")
      ? carbonMat
      : accentMat;
    const cap = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.1, 1.25), rMat);
    group.add(cap);
    if (variant.includes("scoop") || variant.includes("vented")) {
      const scoop = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.18, 0.58), carbonMat);
      scoop.position.set(0, 0.12, -0.05);
      group.add(scoop);
    } else if (variant.includes("overland") || variant.includes("expedition") || variant.includes("rack")) {
      for (const rx of [-0.56, 0.56]) {
        const rail = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.14, 1.18), darkMetalMat);
        rail.position.set(rx, 0.12, 0);
        group.add(rail);
      }
      for (const rz of [-0.42, 0, 0.42]) {
        const bar = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.06, 0.07), chromeMat);
        bar.position.set(0, 0.14, rz);
        group.add(bar);
      }
    } else if (variant.includes("amber") || variant.includes("desert pods")) {
      const podGlow = new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xf59e0b, emissiveIntensity: 1.6 });
      for (const lx of [-0.45, -0.15, 0.15, 0.45]) {
        const pod = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.09, 0.12, 14), darkMetalMat);
        pod.rotation.x = Math.PI / 2;
        pod.position.set(lx, 0.14, 0.42);
        const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.03, 14), podGlow);
        lens.rotation.x = Math.PI / 2;
        lens.position.set(lx, 0.14, 0.49);
        group.add(pod, lens);
      }
    } else if (variant.includes("lightbar")) {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(1.28, 0.14, 0.16), new THREE.MeshStandardMaterial({ color: 0xf8fafc, emissive: 0x38bdf8, emissiveIntensity: 1.4 }));
      bar.position.set(0, 0.12, 0.45);
      group.add(bar);
    } else if (variant.includes("whip")) {
      for (const wx of [-0.52, 0.52]) {
        const whip = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.035, 0.95, 8), new THREE.MeshStandardMaterial({ color: 0xf97316, emissive: 0xf97316, emissiveIntensity: 1.4 }));
        whip.position.set(wx, 0.48, -0.45);
        whip.rotation.x = -0.22;
        group.add(whip);
      }
    } else if (variant.includes("dorsal") || variant.includes("vortex")) {
      for (let i = -2; i <= 2; i++) {
        const fin = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.16, 0.22), accentMat);
        fin.position.set(i * 0.24, 0.12, -0.35);
        group.add(fin);
      }
    }
    return group;
  }

  if (cat.includes("antenna")) {
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.08, 0.45), darkMetalMat);
    base.position.y = -0.22;
    group.add(base);
    if (variant.includes("whip")) {
      for (const wx of [-0.18, 0.18]) {
        const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.04, 1.05, 10), chromeMat);
        mast.position.set(wx, 0.28, 0);
        mast.rotation.x = -0.28;
        group.add(mast);
      }
    } else {
      const fin = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.62, 4), variant.includes("carbon") ? carbonMat : accentMat);
      fin.position.y = 0.08;
      fin.rotation.x = -0.35;
      group.add(fin);
    }
    return group;
  }

  // 22. RADIATOR (DUAL FANS) VS INTERCOOLER (BOOST END TANKS & CHARGE PIPES)
  if (cat.includes("radiator")) {
    const core = new THREE.Mesh(new THREE.BoxGeometry(1.32, 0.72, 0.16), chromeMat);
    const shroud = new THREE.Mesh(new THREE.BoxGeometry(1.28, 0.68, 0.1), darkMetalMat);
    shroud.position.z = 0.12;
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.12, 14), goldMat);
    cap.position.set(0.48, 0.42, 0);
    group.add(core, shroud, cap);
    for (const fx of [-0.32, 0.32]) {
      const fanRing = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.04, 10, 22), accentMat);
      fanRing.position.set(fx, 0, 0.18);
      const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.08, 12), chromeMat);
      hub.rotation.x = Math.PI / 2;
      hub.position.set(fx, 0, 0.18);
      group.add(fanRing, hub);
    }
    return group;
  }

  if (cat.includes("intercooler")) {
    const core = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.48, 0.24), chromeMat);
    const tankL = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.54, 0.3), accentMat);
    tankL.position.x = -0.68;
    const tankR = tankL.clone();
    tankR.position.x = 0.68;
    group.add(core, tankL, tankR);
    for (const px of [-0.74, 0.74]) {
      const coupler = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.28, 14), tierRank >= 3 ? titaniumMat : redMat);
      coupler.rotation.z = px < 0 ? 0.5 : -0.5;
      coupler.position.set(px, 0.34, 0);
      group.add(coupler);
    }
    for (let r = -2; r <= 2; r++) {
      const rib = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.03, 0.26), darkMetalMat);
      rib.position.y = r * 0.095;
      group.add(rib);
    }
    return group;
  }

  // 23. ECU TUNING MODULE
  if (cat.includes("ecu")) {
    const casing = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.24, 0.85), carbonMat);
    group.add(casing);
    for (let i = -3; i <= 3; i++) {
      const fin = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.1, 0.72), darkMetalMat);
      fin.position.set(i * 0.14, 0.16, 0);
      group.add(fin);
    }
    const plugL = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.16, 0.18), goldMat);
    plugL.position.set(-0.34, 0, 0.46);
    const plugR = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.16, 0.18), accentMat);
    plugR.position.set(0.34, 0, 0.46);
    const ledBar = new THREE.Mesh(
      new THREE.BoxGeometry(0.86, 0.04, 0.06),
      new THREE.MeshStandardMaterial({ color: 0x00f0ff, emissive: 0x00f0ff, emissiveIntensity: 1.8 })
    );
    ledBar.position.set(0, 0.15, 0.32);
    group.add(plugL, plugR, ledBar);
    return group;
  }

  // 24. NITROUS OXIDE BOTTLE SYSTEM
  if (cat.includes("nitrous")) {
    const bottle = new THREE.Mesh(new THREE.CapsuleGeometry(0.32, 0.88, 12, 20), accentMat);
    bottle.rotation.z = Math.PI / 2;
    const bracketL = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.04, 8, 18), darkMetalMat);
    bracketL.rotation.y = Math.PI / 2;
    bracketL.position.x = -0.3;
    const bracketR = bracketL.clone();
    bracketR.position.x = 0.3;
    const valve = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 0.26, 12), goldMat);
    valve.rotation.z = Math.PI / 2;
    valve.position.x = 0.68;
    const gauge = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.06, 14), chromeMat);
    gauge.position.set(0.68, 0.16, 0);
    group.add(bottle, bracketL, bracketR, valve, gauge);
    return group;
  }

  // 25. ACTIVE AERO HYDRAULIC ACTUATORS
  if (cat.includes("activeaero")) {
    const housing = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.28, 0.56), darkMetalMat);
    group.add(housing);
    for (const ax of [-0.32, 0.32]) {
      const ram = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.72, 12), chromeMat);
      ram.position.set(ax, 0.32, 0);
      const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.18, 12), accentMat);
      collar.position.set(ax, 0.14, 0);
      group.add(ram, collar);
    }
    return group;
  }

  // 26. CANARDS & AERO DIVEPLANES
  if (cat.includes("canard")) {
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.06, 0.58), carbonMat);
    blade.rotation.z = 0.26;
    const edge = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.04, 0.09), accentMat);
    edge.position.set(0, 0.04, 0.26);
    edge.rotation.z = 0.26;
    group.add(blade, edge);
    if (variant.includes("dual") || variant.includes("triple") || variant.includes("gt3")) {
      const upper = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.05, 0.42), carbonMat);
      upper.position.set(-0.08, 0.24, 0);
      upper.rotation.z = 0.32;
      group.add(upper);
    }
    return group;
  }

  // 27. SPLITTER SUPPORT RODS
  if (cat.includes("splitterrod") || cat.includes("rod")) {
    const rodMat = variant.includes("titanium") || variant.includes("burnt")
      ? new THREE.MeshStandardMaterial({ color: 0x38bdf8, metalness: 0.9, roughness: 0.15 })
      : variant.includes("gold")
      ? goldMat
      : chromeMat;
    for (const rx of [-0.36, 0.36]) {
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.15, 12), rodMat);
      shaft.rotation.x = 0.32;
      shaft.position.x = rx;
      const clevisTop = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 0.14), accentMat);
      clevisTop.position.set(rx, 0.52, -0.18);
      const clevisBot = clevisTop.clone();
      clevisBot.position.set(rx, -0.52, 0.18);
      group.add(shaft, clevisTop, clevisBot);
    }
    return group;
  }

  // 28. HEADLIGHT STYLING ASSEMBLIES
  if (cat.includes("headlight")) {
    const housing = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.56, 0.34), carbonMat);
    group.add(housing);
    const lensHex = variant.includes("yellow") || variant.includes("gt")
      ? 0xfacc15
      : variant.includes("laser") || variant.includes("cyber")
      ? 0x00f0ff
      : 0xe2e8f0;
    const glowMat = new THREE.MeshStandardMaterial({ color: lensHex, emissive: lensHex, emissiveIntensity: 1.8 });
    if (variant.includes("halo") || variant.includes("angel")) {
      for (const hx of [-0.34, 0.34]) {
        const halo = new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.04, 10, 20), glowMat);
        halo.position.set(hx, 0, 0.19);
        group.add(halo);
      }
    } else if (variant.includes("x-cross")) {
      const lamp = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.08, 18), glowMat);
      lamp.rotation.x = Math.PI / 2;
      lamp.position.z = 0.18;
      const x1 = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.07, 0.1), accentMat);
      x1.position.z = 0.22;
      x1.rotation.z = 0.78;
      const x2 = x1.clone();
      x2.rotation.z = -0.78;
      group.add(lamp, x1, x2);
    } else {
      const blade = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.12, 0.08), glowMat);
      blade.position.set(0, -0.05, 0.19);
      const drl = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.05, 0.08), accentMat);
      drl.position.set(0, 0.14, 0.19);
      group.add(blade, drl);
    }
    return group;
  }

  // 29. TRUNK / DECKLID / TRUCK BED VARIANTS
  if (cat.includes("trunk")) {
    if (variant.includes("spare") || variant.includes("bedliner") || variant.includes("toolbox")) {
      const bed = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.1, 1.24), darkMetalMat);
      bed.position.y = -0.2;
      group.add(bed);
      for (const sx of [-0.74, 0.74]) {
        const wall = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.34, 1.24), accentMat);
        wall.position.set(sx, -0.02, 0);
        group.add(wall);
      }
      if (variant.includes("toolbox")) {
        const box = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.32, 0.42), chromeMat);
        box.position.set(0, 0.02, 0.34);
        group.add(box);
      } else if (variant.includes("spare")) {
        const tire = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 0.32, 20), rubberMat);
        const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.34, 16), accentMat);
        const spare = new THREE.Group();
        spare.add(tire, hub);
        spare.position.set(0, 0.08, -0.1);
        spare.rotation.x = 0.52;
        group.add(spare);
      }
      return group;
    }

    const lidMat = variant.includes("carbon") ? carbonMat : variant.includes("chrome") ? chromeMat : variant.includes("trifold") ? darkMetalMat : accentMat;
    const lid = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.09, 1.08), lidMat);
    if (variant.includes("fastback")) {
      lid.rotation.x = 0.2;
    }
    group.add(lid);
    if (variant.includes("trifold")) {
      for (const tz of [-0.18, 0.18]) {
        const seam = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.11, 0.04), chromeMat);
        seam.position.z = tz;
        group.add(seam);
      }
    } else if (variant.includes("ducktail")) {
      const kick = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.26, 0.16), lidMat);
      kick.position.set(0, 0.13, -0.48);
      kick.rotation.x = -0.35;
      group.add(kick);
    } else if (variant.includes("louver") || variant.includes("vent")) {
      for (let i = -2; i <= 2; i++) {
        const slot = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.05, 0.12), darkMetalMat);
        slot.position.set(0, 0.06, i * 0.18);
        slot.rotation.x = 0.25;
        group.add(slot);
      }
    }
    return group;
  }

  // 30. INTERIOR COCKPIT TRIM & SEATS
  if (cat.includes("interior")) {
    const seatShell = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.98, 0.24), carbonMat);
    seatShell.position.set(0, 0.16, -0.18);
    seatShell.rotation.x = -0.16;
    const cushion = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.18, 0.72), accentMat);
    cushion.position.set(0, -0.28, 0.12);
    const bolsterL = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.62, 0.34), accentMat);
    bolsterL.position.set(-0.34, 0.06, -0.02);
    const bolsterR = bolsterL.clone();
    bolsterR.position.x = 0.34;
    group.add(seatShell, cushion, bolsterL, bolsterR);
    return group;
  }

  // 31. WHEEL HUB & HARDWARE
  if (cat.includes("wheelhub")) {
    const flange = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.58, 0.16, 24), darkMetalMat);
    flange.rotation.z = Math.PI / 2;
    group.add(flange);
    if (variant.includes("centerlock")) {
      const nut = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.32, 6), accentMat);
      nut.rotation.z = Math.PI / 2;
      nut.position.x = 0.12;
      group.add(nut);
    } else {
      for (let i = 0; i < 5; i++) {
        const a = (i * Math.PI * 2) / 5;
        const lug = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.32, 8), variant.includes("gold") ? goldMat : accentMat);
        lug.rotation.z = Math.PI / 2;
        lug.position.set(0.12, Math.cos(a) * 0.34, Math.sin(a) * 0.34);
        group.add(lug);
      }
    }
    return group;
  }

  // 32. PAINT FINISH SPEED-SHAPE SWATCH
  if (cat.includes("paint_swatch") || cat.includes("finish")) {
    const roughness =
      variant.includes("matte") ? 0.85 :
      variant.includes("satin") ? 0.45 :
      variant.includes("chrome") ? 0.05 :
      variant.includes("metallic") ? 0.18 : 0.08;
    const metalness =
      variant.includes("chrome") ? 0.98 :
      variant.includes("metallic") ? 0.82 :
      variant.includes("matte") ? 0.15 : 0.45;
    const swatchColor = variant.includes("chameleon") ? new THREE.Color(0xa855f7) : accent;
    const finishMat = new THREE.MeshPhysicalMaterial({
      color: variant.includes("chrome") ? 0xf8fafc : swatchColor,
      metalness,
      roughness,
      clearcoat: variant.includes("matte") ? 0.05 : 1.0,
      clearcoatRoughness: roughness,
      iridescence: variant.includes("chameleon") ? 1.0 : 0.0
    });
    const basePlinth = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.74, 0.16, 28), carbonMat);
    basePlinth.position.y = -0.22;
    const speedDome = new THREE.Mesh(new THREE.SphereGeometry(0.58, 28, 20), finishMat);
    speedDome.scale.set(1.25, 0.62, 0.85);
    speedDome.position.y = -0.02;
    const spine = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.12, 0.16), finishMat);
    spine.position.y = 0.24;
    group.add(basePlinth, speedDome, spine);
    return group;
  }

  // 33. MECHANICAL POWERTRAIN SUB-CATEGORIES
  if (cat.includes("camshaft")) {
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 1.55, 14), chromeMat);
    shaft.rotation.z = Math.PI / 2;
    group.add(shaft);
    for (let i = -3; i <= 3; i++) {
      const lobe = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.16, 0.1, 14), darkMetalMat);
      lobe.rotation.z = Math.PI / 2;
      lobe.position.set(i * 0.19, 0.04, 0);
      lobe.rotation.x = i * 0.8;
      group.add(lobe);
    }
    const camGear = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.1, 20), accentMat);
    camGear.rotation.z = Math.PI / 2;
    camGear.position.x = 0.72;
    group.add(camGear);
    return group;
  }

  if (cat.includes("piston")) {
    for (const px of [-0.46, 0, 0.46]) {
      const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.21, 0.24, 18), chromeMat);
      crown.position.set(px, 0.26, 0);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.215, 0.018, 6, 18), goldMat);
      ring.rotation.x = Math.PI / 2;
      ring.position.set(px, 0.32, 0);
      const rod = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.56, 0.1), accentMat);
      rod.position.set(px, -0.1, 0);
      group.add(crown, ring, rod);
    }
    return group;
  }

  if (cat.includes("connecting_rod")) {
    for (const cx of [-0.36, 0.36]) {
      const bigEnd = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.065, 10, 20), tierMat);
      bigEnd.position.set(cx, -0.32, 0);
      const smallEnd = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.045, 8, 18), goldMat);
      smallEnd.position.set(cx, 0.38, 0);
      const beam = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.54, 0.1), accentMat);
      beam.position.set(cx, 0.04, 0);
      group.add(bigEnd, smallEnd, beam);
    }
    return group;
  }

  if (cat.includes("header")) {
    const flange = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.16, 0.24), darkMetalMat);
    flange.position.set(0, 0.34, -0.22);
    const collector = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.16, 0.42, 16), goldMat);
    collector.rotation.x = Math.PI / 2;
    collector.position.set(0, -0.28, 0.34);
    group.add(flange, collector);
    const pipeMat = tierRank >= 3 ? titaniumMat : chromeMat;
    for (let i = -1.5; i <= 1.5; i += 1) {
      const runner = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.78, 12), pipeMat);
      runner.position.set(i * 0.28, 0.04, 0.04);
      runner.rotation.x = -0.62;
      runner.rotation.z = -i * 0.34;
      group.add(runner);
    }
    return group;
  }

  if (cat.includes("valve")) {
    for (const vx of [-0.44, -0.15, 0.15, 0.44]) {
      const head = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.05, 0.08, 14), chromeMat);
      head.position.set(vx, -0.34, 0);
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.76, 10), chromeMat);
      stem.position.set(vx, 0.04, 0);
      const spring = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.32, 12), accentMat);
      spring.position.set(vx, 0.18, 0);
      group.add(head, stem, spring);
    }
    return group;
  }

  if (cat.includes("displacement")) {
    const deck = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.42, 0.62), tierMat);
    deck.position.y = -0.1;
    group.add(deck);
    for (const bx of [-0.44, 0, 0.44]) {
      const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.56, 20), goldMat);
      sleeve.position.set(bx, 0.1, 0);
      const boreHole = new THREE.Mesh(new THREE.CylinderGeometry(0.135, 0.135, 0.58, 18), darkMetalMat);
      boreHole.position.set(bx, 0.11, 0);
      group.add(sleeve, boreHole);
    }
    return group;
  }

  if (cat.includes("manifold")) {
    const plenum = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.22, 1.35, 16), carbonMat);
    plenum.rotation.z = Math.PI / 2;
    plenum.position.y = 0.22;
    group.add(plenum);
    for (let i = -2; i <= 2; i++) {
      const runner = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.55, 12), accentMat);
      runner.position.set(i * 0.24, -0.08, 0.12);
      runner.rotation.x = 0.42;
      group.add(runner);
    }
    return group;
  }

  if (cat.includes("flexfuel")) {
    const ethanolSensor = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.38, 0.32), accentMat);
    ethanolSensor.position.y = 0.18;
    const ledReadout = new THREE.Mesh(
      new THREE.BoxGeometry(0.36, 0.16, 0.04),
      new THREE.MeshStandardMaterial({ color: 0x10b981, emissive: 0x10b981, emissiveIntensity: 1.6 })
    );
    ledReadout.position.set(0, 0.2, 0.17);
    const fuelRail = new THREE.Mesh(new THREE.BoxGeometry(1.34, 0.14, 0.14), goldMat);
    fuelRail.position.y = -0.22;
    group.add(ethanolSensor, ledReadout, fuelRail);
    for (const fx of [-0.42, 0.42]) {
      const line = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.42, 10), chromeMat);
      line.position.set(fx, -0.02, 0);
      group.add(line);
    }
    return group;
  }

  if (cat.includes("fuel")) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(1.32, 0.16, 0.16), accentMat);
    rail.position.y = 0.22;
    const surge = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.62, 16), chromeMat);
    surge.position.set(-0.45, -0.08, 0);
    const reg = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.24, 14), goldMat);
    reg.position.set(0.42, 0.02, 0);
    group.add(rail, surge, reg);
    return group;
  }

  if (cat.includes("airfilter")) {
    const shield = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.65, 0.78), carbonMat);
    shield.position.z = -0.1;
    const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.65, 14), chromeMat);
    pipe.rotation.z = Math.PI / 2;
    pipe.position.x = -0.45;
    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.52, 18), accentMat);
    cone.rotation.z = -Math.PI / 2;
    cone.position.x = 0.18;
    group.add(shield, pipe, cone);
    return group;
  }

  if (cat.includes("ignition")) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.12, 0.24), carbonMat);
    rail.position.y = 0.28;
    group.add(rail);
    for (let i = -2; i <= 2; i++) {
      const coil = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.07, 0.52, 12), accentMat);
      coil.position.set(i * 0.26, 0, 0);
      group.add(coil);
    }
    return group;
  }

  if (cat.includes("oil")) {
    const cooler = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.56, 0.24), darkMetalMat);
    group.add(cooler);
    for (let r = -2; r <= 2; r++) {
      const fin = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.04, 0.26), chromeMat);
      fin.position.y = r * 0.1;
      group.add(fin);
    }
    for (const fx of [-0.42, 0.42]) {
      const fitting = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.22, 10), accentMat);
      fitting.position.set(fx, 0.36, 0);
      group.add(fitting);
    }
    return group;
  }

  // DEFAULT: ENGINE BLOCK / POWERTRAIN
  const block = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.62, 0.88), darkMetalMat);
  group.add(block);
  const camCoverL = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.16, 0.8), tierMat);
  camCoverL.position.set(-0.27, 0.37, 0);
  const camCoverR = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.16, 0.8), tierMat);
  camCoverR.position.set(0.27, 0.37, 0);
  group.add(camCoverL, camCoverR);
  for (let i = -2; i <= 2; i++) {
    const runner = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.32, 10), chromeMat);
    runner.position.set(0, 0.46, i * 0.15);
    group.add(runner);
  }
  return group;
}
