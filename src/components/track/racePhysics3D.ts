/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * 3D Track Physics Engine & Map Projection Utilities
 * - Longitudinal throttle/braking velocity integration
 * - Curvature-based cornering speed & centrifugal lateral force
 * - Continuous guardrail collision detection & damped rebound resolution (prevents clipping)
 * - Zero car-to-car rigid collisions: AI shifts lanes smoothly to slipstream & overtake
 * - Exact spline-to-minimap projection for live place markers
 */

import * as THREE from "three";

export interface PhysicsCarState {
  rosterIndex: number;
  totalDistance: number;
  lap: number;
  normalizedProgress: number;
  speedMph: number;
  velocityMps: number;
  baseSpeedMph: number;
  raceForm: number;
  paceCurrent: number;
  paceTarget: number;
  paceTimer: number;
  surgeTimer: number;
  stumbleTimer: number;
  lateralOffset: number;
  lateralVelocity: number;
  targetLateralOffset: number;
  wheelRotation: number;
  steerAngle: number;
  headingYaw: number;
  rollAngle: number;
  currentRank: number;
  wallImpactTimer: number;
  wallImpactSide: -1 | 0 | 1;
  finished?: boolean;
  finishTime?: number;
  finishOrder?: number;
}

export interface TrackPhysicsParams {
  curve: THREE.CatmullRomCurve3;
  trackLengthMeters: number;
  trackWidth: number;
  barrierOffset: number;
  totalLaps: number;
  carHalfWidth?: number;
}

// Pre-allocated math scratch vectors (Zero GC allocations per frame)
const _up = new THREE.Vector3(0, 1, 0);
const _pt = new THREE.Vector3();
const _tanNow = new THREE.Vector3();
const _tanAhead = new THREE.Vector3();
const _binorm = new THREE.Vector3();

function wrapAngleDelta(delta: number): number {
  let d = delta;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return d;
}

/**
 * Advances all vehicles 1 physics step along the 3D closed track spline.
 * - Cars NEVER collide with each other (clean passing & multi-lane slipstreaming)
 * - Vehicles detect & rebound off left/right Armco guardrails without clipping
 * - Dynamic pace waves, corner braking, straightaway surges & slowdowns create organic passes
 */
export function stepRaceFieldPhysics3D<T extends PhysicsCarState>(
  cars: T[],
  params: TrackPhysicsParams,
  dtScaled: number,
  elapsedTime: number,
  onCarLapAdvance?: (car: T, carIndex: number) => void,
  onCarPositionUpdated?: (
    car: T,
    carIndex: number,
    worldPos: THREE.Vector3
  ) => void
): void {
  if (dtScaled <= 0 || cars.length === 0) return;

  const {
    curve,
    trackLengthMeters,
    trackWidth,
    barrierOffset,
    totalLaps,
    carHalfWidth = 1.28
  } = params;

  // Inner face of the double W-beam guardrail minus car half-width + safety margin
  const wallLimit = Math.max(trackWidth * 0.42, barrierOffset - carHalfWidth);
  const safeLaneLimit = Math.min(wallLimit - 1.1, trackWidth * 0.41);

  for (let idx = 0; idx < cars.length; idx++) {
    const car = cars[idx];

    // 1. Dynamic Pace Shifts, Overdrive Surges & Occasional Slowdowns (Passing Variety)
    car.paceTimer -= dtScaled;
    if (car.paceTimer <= 0) {
      car.paceTimer = 1.8 + Math.random() * 2.6;
      const rankCatchup = (car.currentRank - 1) * 0.009;
      car.paceTarget = 0.91 + Math.random() * 0.15 + rankCatchup;

      if (car.surgeTimer <= 0 && Math.random() < (car.currentRank > 2 ? 0.42 : 0.22)) {
        // High-speed turbo / slipstream overtake burst
        car.surgeTimer = 1.8 + Math.random() * 2.3;
      } else if (car.stumbleTimer <= 0 && car.currentRank <= 4 && Math.random() < 0.18) {
        // Momentary pace check / tire scrub slowdown allowing challengers to pass
        car.stumbleTimer = 1.3 + Math.random() * 1.4;
      }

      // Periodically pick a fresh clean racing lane across the multi-lane asphalt
      if (Math.random() < 0.45) {
        car.targetLateralOffset = THREE.MathUtils.clamp(
          (Math.random() - 0.5) * safeLaneLimit * 1.65,
          -safeLaneLimit,
          safeLaneLimit
        );
      }
    }

    car.paceCurrent = THREE.MathUtils.damp(car.paceCurrent, car.paceTarget, 2.3, dtScaled);
    if (car.surgeTimer > 0) car.surgeTimer = Math.max(0, car.surgeTimer - dtScaled);
    if (car.stumbleTimer > 0) car.stumbleTimer = Math.max(0, car.stumbleTimer - dtScaled);
    if (car.wallImpactTimer > 0) {
      car.wallImpactTimer = Math.max(0, car.wallImpactTimer - dtScaled);
      if (car.wallImpactTimer === 0) {
        car.wallImpactSide = 0;
      }
    }

    // 2. Slipstream Drafting & No-Collision Multi-Lane Passing Steering
    let draftingBoost = 1.0;
    let desiredLateral = car.targetLateralOffset;

    for (let oIdx = 0; oIdx < cars.length; oIdx++) {
      if (oIdx === idx) continue;
      const other = cars[oIdx];
      const distAhead = other.totalDistance - car.totalDistance;
      const lateralGap = Math.abs(other.lateralOffset - car.lateralOffset);

      // Slipstream draft zone (2m to 36m behind another car)
      if (distAhead > 2 && distAhead < 36) {
        draftingBoost = Math.max(draftingBoost, 1.085);

        // Steer cleanly around slower car ahead (zero physical car-to-car collision)
        if (distAhead < 18 && lateralGap < 4.2) {
          const preferInside = other.lateralOffset > 0 ? -1 : 1;
          const candidateLane = THREE.MathUtils.clamp(
            other.lateralOffset + preferInside * 5.6,
            -safeLaneLimit,
            safeLaneLimit
          );
          desiredLateral = candidateLane;
          car.targetLateralOffset = candidateLane;
        }
      }
    }

    // 3. Evaluate Spline Geometry & Corner Curvature in XZ Plane
    curve.getPointAt(car.normalizedProgress, _pt);
    _pt.y = 0;

    curve.getTangentAt(car.normalizedProgress, _tanNow);
    _tanNow.y = 0;
    if (_tanNow.lengthSq() < 1e-6) _tanNow.set(0, 0, 1);
    else _tanNow.normalize();

    const aheadNorm = (car.normalizedProgress + 0.014) % 1;
    curve.getTangentAt(aheadNorm, _tanAhead);
    _tanAhead.y = 0;
    if (_tanAhead.lengthSq() < 1e-6) _tanAhead.set(0, 0, 1);
    else _tanAhead.normalize();

    _binorm.crossVectors(_up, _tanNow).normalize();

    // Signed horizontal curvature: positive = turning left/right depending on binormal
    const signedCurvature = _tanNow.x * _tanAhead.z - _tanNow.z * _tanAhead.x;
    const cornerSeverity = Math.min(1, Math.abs(signedCurvature) * 4.5);

    // 4. Longitudinal Velocity Physics (Corner braking + Straightaway surge)
    const cornerSpeedFactor = 1.0 - cornerSeverity * 0.22; // Scrub up to ~22% in tight hairpins
    const surgeFactor = car.surgeTimer > 0 ? 1.12 : 1.0;
    const stumbleFactor = car.stumbleTimer > 0 ? 0.89 : 1.0;
    const microWave = Math.sin(elapsedTime * 1.15 + idx * 1.9) * 0.025;

    const targetMph = car.finished
      ? Math.min(car.baseSpeedMph * 0.58, 108) * cornerSpeedFactor
      : car.baseSpeedMph *
        car.raceForm *
        car.paceCurrent *
        cornerSpeedFactor *
        surgeFactor *
        stumbleFactor *
        draftingBoost *
        (1.0 + microWave);

    const targetMps = THREE.MathUtils.clamp(targetMph * 0.44704, 22, 118);

    // Smooth throttle acceleration vs corner braking deceleration
    const accelRate = targetMps > car.velocityMps ? 26.0 : 42.0;
    const velDiff = targetMps - car.velocityMps;
    const maxStep = accelRate * dtScaled;
    if (Math.abs(velDiff) <= maxStep) {
      car.velocityMps = targetMps;
    } else {
      car.velocityMps += Math.sign(velDiff) * maxStep;
    }

    // 5. Lateral Force Physics: Centrifugal Drift Outward + Tire Cornering Grip
    // Positive signedCurvature curves toward +binorm or -binorm; push outward accordingly
    const centrifugalAccel = -signedCurvature * car.velocityMps * car.velocityMps * 0.032;
    const steeringError = desiredLateral - car.lateralOffset;
    const lateralGripAccel = steeringError * 13.5 - car.lateralVelocity * 5.6;

    car.lateralVelocity += (lateralGripAccel + centrifugalAccel) * dtScaled;
    car.lateralVelocity = THREE.MathUtils.clamp(car.lateralVelocity, -24, 24);
    car.lateralOffset += car.lateralVelocity * dtScaled;

    // 6. Guardrail Collision Detection & Physical Rebound Response
    // Prevents ANY part of the vehicle mesh from clipping past ±wallLimit into the Armco rail
    if (Math.abs(car.lateralOffset) >= wallLimit) {
      const hitSide: -1 | 1 = car.lateralOffset >= 0 ? 1 : -1;

      // Clamp vehicle cleanly inside the barrier face
      car.lateralOffset = hitSide * wallLimit;

      // Reflect & damp lateral velocity back toward the track if moving into the guardrail
      if (car.lateralVelocity * hitSide > 0) {
        car.lateralVelocity = -car.lateralVelocity * 0.42 - hitSide * 2.4;
      } else {
        car.lateralVelocity -= hitSide * 1.8;
      }

      // Guardrail friction speed scrub
      car.velocityMps = Math.max(20, car.velocityMps * 0.962);

      // Steer AI cleanly back into safe racing asphalt
      car.targetLateralOffset = hitSide * Math.min(safeLaneLimit * 0.72, wallLimit - 2.6);
      car.wallImpactTimer = 0.34;
      car.wallImpactSide = hitSide;
    }

    car.speedMph = car.velocityMps / 0.44704;

    // 7. Forward Integration Along Spline
    const advanceMeters = car.velocityMps * dtScaled;
    car.totalDistance += advanceMeters;

    const prevLap = car.lap;
    if (car.totalDistance >= 0) {
      car.lap = Math.min(totalLaps, Math.floor(car.totalDistance / trackLengthMeters) + 1);
    } else {
      car.lap = 1;
    }
    if (car.lap > prevLap && onCarLapAdvance) {
      onCarLapAdvance(car, idx);
    }

    const mod = car.totalDistance % trackLengthMeters;
    car.normalizedProgress = mod < 0 ? (mod + trackLengthMeters) / trackLengthMeters : mod / trackLengthMeters;

    // Recompute exact spline world point at updated normalizedProgress
    curve.getPointAt(car.normalizedProgress, _pt);
    _pt.y = 0;
    curve.getTangentAt(car.normalizedProgress, _tanNow);
    _tanNow.y = 0;
    if (_tanNow.lengthSq() < 1e-6) _tanNow.set(0, 0, 1);
    else _tanNow.normalize();
    _binorm.crossVectors(_up, _tanNow).normalize();

    const finalLateral = THREE.MathUtils.clamp(car.lateralOffset, -wallLimit, wallLimit);
    _pt.addScaledVector(_binorm, finalLateral);
    _pt.y = 0.04;

    // 8. Wrapped Y-Yaw Heading & Clamped Suspension Body Roll (Never Flips / Spins)
    const forwardSpeed = Math.max(10, car.velocityMps);
    const slipYaw = THREE.MathUtils.clamp(Math.atan2(car.lateralVelocity, forwardSpeed), -0.22, 0.22);
    const targetYaw = Math.atan2(_tanNow.x, _tanNow.z) + slipYaw;
    const yawDiff = wrapAngleDelta(targetYaw - car.headingYaw);
    car.headingYaw += yawDiff * Math.min(1, dtScaled * 12);
    car.steerAngle = slipYaw;

    // Subtle suspension roll on corners / wall rebound (strictly clamped to +/-0.055 rad)
    const targetRoll = THREE.MathUtils.clamp(
      -car.lateralVelocity * 0.0055 + signedCurvature * 0.09,
      -0.055,
      0.055
    );
    car.rollAngle = THREE.MathUtils.damp(car.rollAngle, targetRoll, 9.0, dtScaled);

    car.wheelRotation += car.speedMph * 0.08 * dtScaled * 60;

    if (onCarPositionUpdated) {
      onCarPositionUpdated(car, idx, _pt);
    }
  }
}

export interface MiniMapProjection {
  size: number;
  svgPath: string;
  startPoint: { x: number; y: number };
  sectors: Array<{ id: string; label: string; norm: number; x: number; y: number }>;
  project: (norm: number, lateralOffset?: number) => { x: number; y: number };
}

/**
 * Computes a deterministic 2D SVG mini-map projection from a 3D CatmullRomCurve3.
 * Used to render live numbered place markers (P1-P10) and track sector markers.
 */
export function computeSplineMiniMapData(
  curve: THREE.CatmullRomCurve3,
  size = 176,
  pad = 16
): MiniMapProjection {
  const samples = 140;
  const pts: Array<{ x: number; z: number }> = [];
  let minX = Infinity;
  let maxX = -Infinity;
  let minZ = Infinity;
  let maxZ = -Infinity;

  const p = new THREE.Vector3();
  for (let i = 0; i < samples; i++) {
    const t = i / samples;
    curve.getPointAt(t, p);
    pts.push({ x: p.x, z: p.z });
    if (p.x < minX) minX = p.x;
    if (p.x > maxX) maxX = p.x;
    if (p.z < minZ) minZ = p.z;
    if (p.z > maxZ) maxZ = p.z;
  }

  const spanX = Math.max(1, maxX - minX);
  const spanZ = Math.max(1, maxZ - minZ);
  const drawable = size - pad * 2;
  const scale = Math.min(drawable / spanX, drawable / spanZ);
  const offsetX = (size - spanX * scale) / 2;
  const offsetY = (size - spanZ * scale) / 2;

  const toScreen = (wx: number, wz: number) => ({
    x: offsetX + (wx - minX) * scale,
    y: offsetY + (wz - minZ) * scale
  });

  const pathCommands = pts.map((pt, idx) => {
    const s = toScreen(pt.x, pt.z);
    return `${idx === 0 ? "M" : "L"} ${s.x.toFixed(1)} ${s.y.toFixed(1)}`;
  });
  const svgPath = `${pathCommands.join(" ")} Z`;

  const project = (norm: number, lateralOffset = 0) => {
    const clampedNorm = ((norm % 1) + 1) % 1;
    const pt = curve.getPointAt(clampedNorm);
    const tan = curve.getTangentAt(clampedNorm);
    tan.y = 0;
    if (tan.lengthSq() < 1e-6) tan.set(0, 0, 1);
    else tan.normalize();
    const binormX = tan.z;
    const binormZ = -tan.x;
    return toScreen(pt.x + binormX * lateralOffset, pt.z + binormZ * lateralOffset);
  };

  const startPoint = project(0, 0);
  const sectors = [
    { id: "s1", label: "S1", norm: 0.25, ...project(0.25, 0) },
    { id: "s2", label: "S2", norm: 0.5, ...project(0.5, 0) },
    { id: "s3", label: "S3", norm: 0.75, ...project(0.75, 0) }
  ];

  return { size, svgPath, startPoint, sectors, project };
}
