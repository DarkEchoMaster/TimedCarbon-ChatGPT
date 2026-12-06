/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Garage 3D Test Track & Dyno Arena
 * Allows players to manually drive their customized 3D vehicle on any full 3D circuit,
 * watch an autonomous Hot-Lap showcase around the entire track, or execute a 3D Chassis Dyno pull.
 */

import { useEffect, useRef, useState, useCallback } from "react";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { Vehicle } from "../types";
import { create3DVehicleMesh } from "./track/Car3DFactory";
import {
  TRACK_3D_CONFIGS,
  build3DTrackEnvironment,
  getTrackBarrierOffset
} from "./track/Track3DFactory";
import { engineAudio, EngineType } from "../utils/engineAudio";
import MobileTabDropdown from "./ui/MobileTabDropdown";
import {
  Play,
  RotateCcw,
  Zap,
  Flame,
  Activity,
  Compass,
  Trophy,
  Camera,
  Volume2,
  VolumeX,
  Flag,
  MapPin,
  Gauge
} from "lucide-react";

export type DriveMode = "drag_test" | "auto_lap" | "dyno";
type GantryPhase = "red_1" | "red_2" | "red_3" | "amber" | "go" | "idle";

export interface GarageDriveSpotProps {
  car: Vehicle;
  initialMode?: DriveMode;
  onBackToTuning?: () => void;
}

type CameraAngle = "chase" | "hood" | "trackside" | "orbit";

interface SimSnapshot {
  speedMph: number;
  rpm: number;
  gear: number;
  nosLevel: number;
  isNosActive: boolean;
  lapsCompleted: number;
  currentLapTime: number;
  bestLapTime: number | null;
  lastLapTime: number | null;
  zeroToSixtyTime: number | null;
  wallScraping: boolean;
  progressPct: number;
  eighthMileTime: number | null;
  eighthMileMph: number | null;
  quarterMileTime: number | null;
  quarterMileMph: number | null;
  halfMileTime: number | null;
  halfMileMph: number | null;
  oneMileTime: number | null;
  oneMileMph: number | null;
  peakSpeedMph: number;
  dragRunComplete: boolean;
  dragDistanceMeters: number;
}

function formatLapTime(seconds: number | null): string {
  if (seconds === null || !Number.isFinite(seconds)) return "--:--.--";
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  const hundredths = Math.floor((seconds % 1) * 100);
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}.${String(hundredths).padStart(2, "0")}`;
}

export default function GarageDriveSpot({ car, initialMode }: GarageDriveSpotProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  const [driveMode, setDriveMode] = useState<DriveMode>(initialMode || "drag_test");
  const [selectedTrackIdx, setSelectedTrackIdx] = useState<number>(() => {
    const startMode = initialMode || "drag_test";
    if (startMode === "drag_test") {
      const idx = TRACK_3D_CONFIGS.findIndex((t) => t.id === "metro-drag");
      return idx >= 0 ? idx : 0;
    }
    return 0;
  });
  const [cameraMode, setCameraMode] = useState<CameraAngle>("chase");
  const [isAudioMuted, setIsAudioMuted] = useState<boolean>(false);
  const [isAutoPaused, setIsAutoPaused] = useState<boolean>(false);
  const [dragCountdown, setDragCountdown] = useState<GantryPhase>(
    (initialMode || "drag_test") === "drag_test" ? "red_1" : "idle"
  );
  const [recentDragRuns, setRecentDragRuns] = useState<
    Array<{
      id: string;
      carName: string;
      cpr: number;
      zeroToSixty: number | null;
      quarterMile: number | null;
      oneMileEt: number | null;
      oneMileMph: number | null;
      peakMph: number;
    }>
  >([]);

  // Live HUD state (throttled updates from WebGL simulation)
  const [hud, setHud] = useState<SimSnapshot>({
    speedMph: 0,
    rpm: 900,
    gear: 1,
    nosLevel: 100,
    isNosActive: false,
    lapsCompleted: 0,
    currentLapTime: 0,
    bestLapTime: null,
    lastLapTime: null,
    zeroToSixtyTime: null,
    wallScraping: false,
    progressPct: 0,
    eighthMileTime: null,
    eighthMileMph: null,
    quarterMileTime: null,
    quarterMileMph: null,
    halfMileTime: null,
    halfMileMph: null,
    oneMileTime: null,
    oneMileMph: null,
    peakSpeedMph: 0,
    dragRunComplete: false,
    dragDistanceMeters: 0
  });

  // Refs synced inside WebGL render loop so mode/camera/mute changes don't rebuild the scene
  const driveModeRef = useRef<DriveMode>(driveMode);
  driveModeRef.current = driveMode;

  const cameraModeRef = useRef<CameraAngle>(cameraMode);
  cameraModeRef.current = cameraMode;

  const isAutoPausedRef = useRef<boolean>(isAutoPaused);
  isAutoPausedRef.current = isAutoPaused;

  const isAudioMutedRef = useRef<boolean>(isAudioMuted);
  isAudioMutedRef.current = isAudioMuted;

  const gantryPhaseRef = useRef<GantryPhase>(dragCountdown);
  const dragRunLoggedRef = useRef<boolean>(false);
  const carIdentityRef = useRef<{ name: string; cpr: number }>({
    name: `${car.manufacturer} ${car.model}`,
    cpr: car.totalCPR
  });
  carIdentityRef.current = { name: `${car.manufacturer} ${car.model}`, cpr: car.totalCPR };

  // Dyno pull state
  const [dynoState, setDynoState] = useState<"idle" | "running" | "completed">("idle");
  const [dynoData, setDynoData] = useState<{ rpm: number; hp: number; torque: number }[]>([]);
  const [peakHp, setPeakHp] = useState<number>(0);
  const [peakTorque, setPeakTorque] = useState<number>(0);
  const dynoRpmOverrideRef = useRef<number | null>(null);
  const dynoTimerRef = useRef<number | null>(null);

  // Physics reset callback ref populated by WebGL scene
  const resetCarPhysicsRef = useRef<() => void>(() => {});

  const activeTrack = TRACK_3D_CONFIGS[selectedTrackIdx] || TRACK_3D_CONFIGS[0];

  const estimatedHp = Math.round(350 + car.totalCPR * 0.85 + car.stats.engine * 4);
  const estimatedTorque = Math.round(320 + car.totalCPR * 0.75 + car.stats.drivetrain * 3.5);
  const resolvedEngineType: EngineType =
    (car.engineType as EngineType) ||
    (car.parts?.forcedInduction && car.parts.forcedInduction !== "None"
      ? "Twin-Turbo V6"
      : "N/A V8");

  const clearDynoPull = useCallback(() => {
    if (dynoTimerRef.current !== null) {
      window.clearInterval(dynoTimerRef.current);
      dynoTimerRef.current = null;
    }
    dynoRpmOverrideRef.current = null;
  }, []);

  const handleModeChange = useCallback(
    (nextMode: DriveMode) => {
      clearDynoPull();
      setDriveMode(nextMode);
      driveModeRef.current = nextMode;
      setIsAutoPaused(false);
      if (nextMode === "dyno") {
        setDynoState("idle");
      } else if (nextMode === "drag_test") {
        const dragIdx = TRACK_3D_CONFIGS.findIndex((t) => t.id === "metro-drag");
        if (dragIdx >= 0) {
          setSelectedTrackIdx(dragIdx);
        }
      }
      resetCarPhysicsRef.current();
    },
    [clearDynoPull]
  );

  useEffect(() => {
    if (initialMode && initialMode !== driveModeRef.current) {
      handleModeChange(initialMode);
    }
  }, [initialMode, handleModeChange]);

  // Engine Audio Sync
  useEffect(() => {
    engineAudio.setMuted(isAudioMuted);
    if (!isAudioMuted) {
      engineAudio.startEngine(resolvedEngineType, car.manufacturer, car.model);
    } else {
      engineAudio.stopEngine();
    }
    return () => {
      engineAudio.stopEngine();
    };
  }, [resolvedEngineType, car.manufacturer, car.model, isAudioMuted]);

  // Main 3D Track & Driving / Auto Hot-Lap / Dyno WebGL Effect
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const trackConfig = TRACK_3D_CONFIGS[selectedTrackIdx] || TRACK_3D_CONFIGS[0];

    const isSoftwareGl = (() => {
      const gl = document.createElement("canvas").getContext("webgl2");
      if (!gl) return true;
      const ext = gl.getExtension("WEBGL_debug_renderer_info");
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param));
      gl.getExtension("WEBGL_lose_context")?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(trackConfig.skyColor);
    scene.fog = new THREE.FogExp2(trackConfig.fogColor, trackConfig.theme === "mountain" ? 0.0014 : 0.0021);

    const width = container.clientWidth || 800;
    const height = container.clientHeight || 420;

    const camera = new THREE.PerspectiveCamera(60, width / height, 0.5, 12000);
    const isPerformanceTest = driveModeRef.current === "dyno" || driveModeRef.current === "drag_test";
    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl && !isPerformanceTest,
      powerPreference: "high-performance"
    });
    renderer.setSize(width, height);
    // The dyno and drag strip prioritize stable frame pacing over decorative fidelity.
    renderer.setPixelRatio(isSoftwareGl || isPerformanceTest ? 1 : Math.min(window.devicePixelRatio, 1.5));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.24;
    renderer.shadowMap.enabled = !isSoftwareGl && !isPerformanceTest;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    container.innerHTML = "";
    container.appendChild(renderer.domElement);

    // Lighting & IBL
    // Skip the expensive studio environment bake in test modes; direct lighting is enough
    // for readable vehicle silhouettes and dyno rollers while keeping GPU setup responsive.
    let envRT: THREE.WebGLRenderTarget | null = null;
    if (!isPerformanceTest) {
      const pmremGenerator = new THREE.PMREMGenerator(renderer);
      const roomEnv = new RoomEnvironment();
      envRT = pmremGenerator.fromScene(roomEnv, 0.04);
      scene.environment = envRT.texture;
      roomEnv.dispose();
      pmremGenerator.dispose();
    }

    const hemiLight = new THREE.HemisphereLight(0x7dd3fc, 0x1e293b, 1.5);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff4e0, 2.2);
    keyLight.position.set(160, 220, 110);
    keyLight.castShadow = !isSoftwareGl && !isPerformanceTest;
    keyLight.shadow.mapSize.width = 1024;
    keyLight.shadow.mapSize.height = 1024;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x38bdf8, 1.15);
    rimLight.position.set(-160, 110, -140);
    scene.add(rimLight);

    // Build 3D Track Environment (skybox, ground, grandstands, animated crowds, birds, deer, gantry)
    const maxAnisotropy = renderer.capabilities.getMaxAnisotropy();
    const trackEnv = build3DTrackEnvironment(scene, trackConfig, maxAnisotropy);
    const initialGantry: GantryPhase = driveModeRef.current === "drag_test" ? "red_1" : "go";
    trackEnv.setGantryLights(initialGantry);

    const curve = trackConfig.curve;
    const trackLength = trackConfig.totalDistanceMeters;
    const barrierOffset = getTrackBarrierOffset(trackConfig);
    const maxLateral = Math.max(4, barrierOffset - 1.55);

    // Spawn player's customized 3D vehicle
    const carGroup = create3DVehicleMesh(car);
    carGroup.rotation.order = "YXZ";
    scene.add(carGroup);

    // 3D Chassis Dyno Steel Roller Platform (mounted at Start/Finish line, visible only in Dyno mode)
    const dynoDisposables: Array<THREE.BufferGeometry | THREE.Material> = [];
    const dynoRig = new THREE.Group();
    const rollerGeom = new THREE.CylinderGeometry(0.28, 0.28, 2.8, 18);
    rollerGeom.rotateZ(Math.PI / 2);
    const rollerMat = new THREE.MeshStandardMaterial({
      color: 0x64748b,
      metalness: 0.85,
      roughness: 0.25
    });
    const basePlateGeom = new THREE.BoxGeometry(3.4, 0.14, 4.6);
    const basePlateMat = new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      metalness: 0.6,
      roughness: 0.45
    });
    const stripGeom = new THREE.BoxGeometry(3.5, 0.08, 0.14);
    const stripMat = new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      emissive: 0xf59e0b,
      emissiveIntensity: 1.8
    });
    dynoDisposables.push(rollerGeom, rollerMat, basePlateGeom, basePlateMat, stripGeom, stripMat);

    const plateMesh = new THREE.Mesh(basePlateGeom, basePlateMat);
    plateMesh.position.set(0, 0.04, 0);
    dynoRig.add(plateMesh);

    const frontRoller = new THREE.Mesh(rollerGeom, rollerMat);
    frontRoller.position.set(0, 0.12, 1.38);
    dynoRig.add(frontRoller);

    const rearRoller = new THREE.Mesh(rollerGeom, rollerMat);
    rearRoller.position.set(0, 0.12, -1.32);
    dynoRig.add(rearRoller);

    const frontStrip = new THREE.Mesh(stripGeom, stripMat);
    frontStrip.position.set(0, 0.12, 2.3);
    dynoRig.add(frontStrip);

    const rearStrip = new THREE.Mesh(stripGeom, stripMat);
    rearStrip.position.set(0, 0.12, -2.3);
    dynoRig.add(rearStrip);

    // Anchor dyno platform cleanly at t = 0 on center lane facing down the straightaway
    const startPt = curve.getPointAt(0);
    const startTan = curve.getTangentAt(0);
    startTan.y = 0;
    if (startTan.lengthSq() < 1e-6) startTan.set(0, 0, 1);
    else startTan.normalize();
    const startYaw = Math.atan2(startTan.x, startTan.z);

    dynoRig.position.set(startPt.x, 0.02, startPt.z);
    dynoRig.rotation.set(0, startYaw, 0);
    dynoRig.visible = driveModeRef.current === "dyno";
    scene.add(dynoRig);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Physics state stored in local mutable object (no stale React closures)
    const state = {
      totalDistance: 0,
      lateralOffset: 0,
      lateralVel: 0,
      speedMph: 0,
      rpm: 900,
      gear: 1,
      nosLevel: 100,
      isNosActive: false,
      wheelRotation: 0,
      steerVisual: 0,
      rollAngle: 0,
      headingYaw: startYaw,
      lapsCompleted: 0,
      currentLapTime: 0,
      bestLapTime: null as number | null,
      lastLapTime: null as number | null,
      launchElapsed: 0,
      launchStarted: false,
      zeroToSixtyTime: null as number | null,
      wallScraping: false,
      autoTargetLane: 0,
      autoLaneTimer: 2.0,
      envClock: 0,
      hudTimer: 0,
      trackSideAnchorNorm: -1,
      eighthMileTime: null as number | null,
      eighthMileMph: null as number | null,
      quarterMileTime: null as number | null,
      quarterMileMph: null as number | null,
      halfMileTime: null as number | null,
      halfMileMph: null as number | null,
      oneMileTime: null as number | null,
      oneMileMph: null as number | null,
      peakSpeedMph: 0,
      dragRunComplete: false,
      dragTreeClock: 0
    };

    // Place initial car at start
    carGroup.position.set(startPt.x, 0, startPt.z);
    carGroup.rotation.set(0, startYaw, 0);

    // Zero-allocation scratch vectors
    const _pt = new THREE.Vector3();
    const _tan = new THREE.Vector3();
    const _tanAhead = new THREE.Vector3();
    const _binorm = new THREE.Vector3();
    const _carForward = new THREE.Vector3();
    const _desiredCam = new THREE.Vector3();
    const _lookAt = new THREE.Vector3();
    const _trackSideAnchor = new THREE.Vector3();

    const syncCarTransformFromSpline = (distMeters: number, latOff: number, steerRad: number) => {
      const mod = distMeters % trackLength;
      const norm = mod < 0 ? (mod + trackLength) / trackLength : mod / trackLength;
      curve.getPointAt(norm, _pt);
      curve.getTangentAt(norm, _tan);
      _tan.y = 0;
      if (_tan.lengthSq() < 1e-6) _tan.set(0, 0, 1);
      else _tan.normalize();

      _binorm.set(0, 1, 0).cross(_tan).normalize();
      const tangentYaw = Math.atan2(_tan.x, _tan.z);
      state.headingYaw = tangentYaw + steerRad * 0.42;

      carGroup.position.set(
        _pt.x + _binorm.x * latOff,
        0,
        _pt.z + _binorm.z * latOff
      );
      carGroup.rotation.set(0, state.headingYaw, state.rollAngle);
      return norm;
    };

    resetCarPhysicsRef.current = () => {
      state.totalDistance = 0;
      state.lateralOffset = 0;
      state.lateralVel = 0;
      state.speedMph = 0;
      state.rpm = 900;
      state.gear = 1;
      state.nosLevel = 100;
      state.isNosActive = false;
      state.lapsCompleted = 0;
      state.currentLapTime = 0;
      state.bestLapTime = null;
      state.lastLapTime = null;
      state.launchElapsed = 0;
      state.launchStarted = false;
      state.zeroToSixtyTime = null;
      state.wallScraping = false;
      state.steerVisual = 0;
      state.rollAngle = 0;
      state.trackSideAnchorNorm = -1;
      state.eighthMileTime = null;
      state.eighthMileMph = null;
      state.quarterMileTime = null;
      state.quarterMileMph = null;
      state.halfMileTime = null;
      state.halfMileMph = null;
      state.oneMileTime = null;
      state.oneMileMph = null;
      state.peakSpeedMph = 0;
      state.dragRunComplete = false;
      state.dragTreeClock = 0;
      dragRunLoggedRef.current = false;
      const startGantry: GantryPhase = driveModeRef.current === "drag_test" ? "red_1" : "go";
      gantryPhaseRef.current = startGantry;
      setDragCountdown(startGantry);
      trackEnv.setGantryLights(startGantry);
      syncCarTransformFromSpline(0, 0, 0);
      setHud({
        speedMph: 0,
        rpm: 900,
        gear: 1,
        nosLevel: 100,
        isNosActive: false,
        lapsCompleted: 0,
        currentLapTime: 0,
        bestLapTime: null,
        lastLapTime: null,
        zeroToSixtyTime: null,
        wallScraping: false,
        progressPct: 0,
        eighthMileTime: null,
        eighthMileMph: null,
        quarterMileTime: null,
        quarterMileMph: null,
        halfMileTime: null,
        halfMileMph: null,
        oneMileTime: null,
        oneMileMph: null,
        peakSpeedMph: 0,
        dragRunComplete: false,
        dragDistanceMeters: 0
      });
    };

    // ResizeObserver for crisp responsive viewport
    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const w = Math.max(320, entry.contentRect.width);
        const h = Math.max(300, entry.contentRect.height);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
      }
    });
    resizeObserver.observe(container);

    // Tuned physics ceilings from car stats & CPR
    const clampedCpr = Math.max(450, Math.min(1000, car.totalCPR || 750));
    const maxSpeedMph = 148 + ((clampedCpr - 450) / 550) * 74 + (car.speedRating ?? car.stats.engine ?? 50) * 0.12;
    const accelRateMph = 32 + (car.accelRating ?? car.stats.drivetrain ?? 50) * 0.34 + (car.stats.engine ?? 50) * 0.22;
    const steerResponsiveness = 11.5 + (car.handlingRating ?? car.stats.handling ?? 50) * 0.14;

    let animFrameId = 0;
    let isDisposed = false;
    let lastTime = performance.now();

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync?.(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (isDisposed) return;
        const syncState = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (syncState === gl.UNSIGNALED) {
          animFrameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          animFrameId = window.setTimeout(cb, 75);
        }
      };
      animFrameId = window.setTimeout(poll, 5);
    }

    let performanceRenderFrame = 0;
    function animate() {
      if (isDisposed) return;

      const now = performance.now();
      const dt = Math.min((now - lastTime) / 1000, 0.1);
      lastTime = now;

      state.envClock += dt;
      trackEnv.updateEnvironment(state.envClock, camera.position);

      const mode = driveModeRef.current;
      dynoRig.visible = mode === "dyno";

      let normProgress = 0;

      if (mode === "dyno") {
        // Dyno Mode: car locked over steel rollers, wheels spin with dyno pull RPM
        const activeRpm = dynoRpmOverrideRef.current ?? 950;
        const isPulling = dynoRpmOverrideRef.current !== null;
        const simDynoMph = isPulling ? ((activeRpm - 900) / 7600) * 172 : 0;

        state.speedMph = simDynoMph;
        state.rpm = activeRpm;
        state.gear = isPulling ? Math.min(6, Math.max(1, Math.floor(simDynoMph / 32) + 1)) : 1;
        state.wheelRotation += simDynoMph * 0.44704 * dt * 2.9;
        frontRoller.rotation.x += simDynoMph * 0.44704 * dt * 5.2;
        rearRoller.rotation.x += simDynoMph * 0.44704 * dt * 5.2;

        // Subtle engine chassis torque shake on dyno rollers
        const vibY = isPulling ? Math.sin(state.envClock * 42) * 0.012 : 0;
        const squatRoll = isPulling ? Math.sin(state.envClock * 18) * 0.008 : 0;
        carGroup.position.set(startPt.x, 0.08 + vibY, startPt.z);
        carGroup.rotation.set(isPulling ? -0.014 : 0, startYaw, squatRoll);
        state.headingYaw = startYaw;

        if (!isAudioMutedRef.current) {
          engineAudio.updateThrottle(isPulling ? 1.0 : 0.08);
        }
      } else {
        // Automated Track Hot-Lap Showcase or Automated 1-Mile Drag Strip Test (never manual)
        let wantThrottle = false;
        let wantBrake = false;
        let steerInput = 0;
        let wantNos = false;

        if (mode === "auto_lap") {
          if (gantryPhaseRef.current !== "go") {
            gantryPhaseRef.current = "go";
            setDragCountdown("go");
            trackEnv.setGantryLights("go");
          }
          if (!isAutoPausedRef.current) {
            // Inspect upcoming spline curvature to set smart hot-lap speed & apex line
            const curNorm = ((state.totalDistance % trackLength) + trackLength) % trackLength / trackLength;
            const lookNorm = (curNorm + 0.032) % 1;
            curve.getTangentAt(curNorm, _tan);
            curve.getTangentAt(lookNorm, _tanAhead);
            _tan.y = 0;
            _tanAhead.y = 0;
            _tan.normalize();
            _tanAhead.normalize();

            const cornerSharpness = Math.max(0, 1 - _tan.dot(_tanAhead)); // 0 straight -> ~0.35 hairpin
            const turnSign = _tan.x * _tanAhead.z - _tan.z * _tanAhead.x; // left vs right bend
            const targetCornerSpeed = Math.max(92, maxSpeedMph * (1 - cornerSharpness * 1.45));

            wantThrottle = state.speedMph < targetCornerSpeed;
            wantBrake = state.speedMph > targetCornerSpeed + 18;
            wantNos = cornerSharpness < 0.035 && state.speedMph > 95 && state.nosLevel > 28;

            state.autoLaneTimer -= dt;
            if (cornerSharpness > 0.06) {
              // Hug inside apex smoothly
              state.autoTargetLane = Math.sign(turnSign || 1) * (maxLateral * 0.42);
            } else if (state.autoLaneTimer <= 0) {
              state.autoLaneTimer = 2.4 + Math.random() * 2.0;
              state.autoTargetLane = (Math.random() - 0.5) * maxLateral * 0.8;
            }

            const laneDelta = state.autoTargetLane - state.lateralOffset;
            steerInput = Math.max(-1, Math.min(1, laneDelta * 0.35));
          }
        } else if (mode === "drag_test") {
          if (!isAutoPausedRef.current) {
            state.dragTreeClock += dt;
            const nextPhase: GantryPhase =
              state.dragTreeClock < 0.45
                ? "red_1"
                : state.dragTreeClock < 0.9
                ? "red_2"
                : state.dragTreeClock < 1.35
                ? "red_3"
                : state.dragTreeClock < 1.8
                ? "amber"
                : "go";

            if (nextPhase !== gantryPhaseRef.current) {
              gantryPhaseRef.current = nextPhase;
              setDragCountdown(nextPhase);
              trackEnv.setGantryLights(nextPhase);
            }

            if (nextPhase !== "go") {
              // Staging on the line under Pro Tree lights before automatic launch
              wantThrottle = false;
              wantBrake = false;
              wantNos = false;
              state.speedMph = 0;
              state.rpm = 3400 + Math.sin(state.envClock * 18) * 180;
            } else {
              const ONE_MILE_M = 1609.344;
              if (state.totalDistance < ONE_MILE_M) {
                wantThrottle = true;
                wantBrake = false;
                wantNos = state.speedMph > 46 && state.nosLevel > 1;
              } else {
                wantThrottle = false;
                wantBrake = state.speedMph > 12;
                wantNos = false;
              }
            }
            const centerDelta = 0 - state.lateralOffset;
            steerInput = Math.max(-0.5, Math.min(0.5, centerDelta * 0.45));
          }
        }

        // Acceleration / Braking / Coasting
        const activeMaxSpeed = wantNos ? maxSpeedMph * 1.18 : maxSpeedMph;
        const activeAccel = wantNos ? accelRateMph * 1.55 : accelRateMph;

        if (wantThrottle) {
          state.speedMph = Math.min(activeMaxSpeed, state.speedMph + activeAccel * dt);
        } else if (wantBrake) {
          if (state.speedMph > 0) {
            state.speedMph = Math.max(-28, state.speedMph - activeAccel * 2.2 * dt);
          } else {
            state.speedMph = Math.max(-28, state.speedMph - 22 * dt);
          }
        } else {
          // Aerodynamic drag & rolling resistance
          state.speedMph *= Math.pow(0.86, dt);
          if (Math.abs(state.speedMph) < 0.4) state.speedMph = 0;
        }

        // Nitrous tank consumption / slow recharge
        if (wantNos && state.speedMph > 12) {
          state.isNosActive = true;
          state.nosLevel = Math.max(0, state.nosLevel - 16 * dt);
        } else {
          state.isNosActive = false;
          state.nosLevel = Math.min(100, state.nosLevel + 5.5 * dt);
        }

        // Lateral steering & guardrail clamping
        const speedTurnFactor = Math.min(1, Math.abs(state.speedMph) / 28);
        const reverseSign = state.speedMph < -0.5 ? -1 : 1;
        const desiredLatVel = steerInput * steerResponsiveness * speedTurnFactor * reverseSign;
        state.lateralVel += (desiredLatVel - state.lateralVel) * Math.min(1, dt * 8.5);
        state.lateralOffset += state.lateralVel * dt;

        state.wallScraping = false;
        if (state.lateralOffset > maxLateral) {
          state.lateralOffset = maxLateral;
          state.lateralVel = -Math.abs(state.lateralVel) * 0.35;
          state.speedMph *= 0.96;
          state.wallScraping = true;
        } else if (state.lateralOffset < -maxLateral) {
          state.lateralOffset = -maxLateral;
          state.lateralVel = Math.abs(state.lateralVel) * 0.35;
          state.speedMph *= 0.96;
          state.wallScraping = true;
        }

        // Smooth visual steering angle & body roll
        const targetSteer = -steerInput * 0.38 * speedTurnFactor;
        state.steerVisual += (targetSteer - state.steerVisual) * Math.min(1, dt * 10);
        const targetRoll = steerInput * 0.055 * speedTurnFactor;
        state.rollAngle += (targetRoll - state.rollAngle) * Math.min(1, dt * 8);

        // Longitudinal movement along 3D circuit spline
        const velocityMps = state.speedMph * 0.44704;
        state.totalDistance = Math.max(0, state.totalDistance + velocityMps * dt);
        state.wheelRotation += velocityMps * dt * 2.85;

        // Lap timing & 0-60 + Drag Strip split telemetry
        if (Math.abs(state.speedMph) > 2 && !state.launchStarted) {
          state.launchStarted = true;
          state.launchElapsed = 0;
        }
        if (state.speedMph > state.peakSpeedMph) {
          state.peakSpeedMph = state.speedMph;
        }
        if (state.launchStarted) {
          state.launchElapsed += dt;
          state.currentLapTime += dt;
          if (state.speedMph >= 60 && state.zeroToSixtyTime === null) {
            state.zeroToSixtyTime = parseFloat(state.launchElapsed.toFixed(2));
          }
          if (state.totalDistance >= 201.168 && state.eighthMileTime === null) {
            state.eighthMileTime = parseFloat(state.launchElapsed.toFixed(2));
            state.eighthMileMph = Math.round(state.speedMph);
          }
          if (state.totalDistance >= 402.336 && state.quarterMileTime === null) {
            state.quarterMileTime = parseFloat(state.launchElapsed.toFixed(2));
            state.quarterMileMph = Math.round(state.speedMph);
          }
          if (state.totalDistance >= 804.672 && state.halfMileTime === null) {
            state.halfMileTime = parseFloat(state.launchElapsed.toFixed(2));
            state.halfMileMph = Math.round(state.speedMph);
          }
          if (state.totalDistance >= 1609.344 && state.oneMileTime === null) {
            state.oneMileTime = parseFloat(state.launchElapsed.toFixed(2));
            state.oneMileMph = Math.round(state.speedMph);
            state.dragRunComplete = true;
            if (!dragRunLoggedRef.current) {
              dragRunLoggedRef.current = true;
              const recordedRun = {
                id: `run-${Date.now()}`,
                carName: carIdentityRef.current.name,
                cpr: carIdentityRef.current.cpr,
                zeroToSixty: state.zeroToSixtyTime,
                quarterMile: state.quarterMileTime,
                oneMileEt: state.oneMileTime,
                oneMileMph: state.oneMileMph,
                peakMph: Math.round(state.peakSpeedMph)
              };
              setRecentDragRuns((prev) => [recordedRun, ...prev].slice(0, 5));
            }
          }
        }

        const expectedNextLapDist = (state.lapsCompleted + 1) * trackLength;
        if (state.totalDistance >= expectedNextLapDist) {
          state.lapsCompleted += 1;
          const finishedTime = state.currentLapTime;
          state.lastLapTime = finishedTime;
          if (state.bestLapTime === null || finishedTime < state.bestLapTime) {
            state.bestLapTime = finishedTime;
          }
          state.currentLapTime = 0;
        }

        normProgress = syncCarTransformFromSpline(
          state.totalDistance,
          state.lateralOffset,
          state.steerVisual
        );

        // Gear & RPM telemetry (hold staging rev while staged under drag tree)
        const absMph = Math.abs(state.speedMph);
        state.gear = Math.min(6, Math.max(1, Math.floor(absMph / 34) + 1));
        if (mode === "drag_test" && gantryPhaseRef.current !== "go") {
          state.rpm = Math.round(3400 + Math.sin(state.envClock * 18) * 180);
          if (!isAudioMutedRef.current) {
            engineAudio.updateThrottle(0.32);
          }
        } else {
          const gearWindow = (absMph % 34) / 34;
          state.rpm = Math.round(
            Math.min(8600, 950 + gearWindow * 5800 + (wantThrottle ? 1100 : 0) + (state.isNosActive ? 650 : 0))
          );

          if (!isAudioMutedRef.current) {
            engineAudio.updateThrottle(wantThrottle ? (state.isNosActive ? 1.0 : 0.88) : wantBrake ? 0.12 : 0.04);
          }
        }
      }

      // Spin 4 wheels + turn front wheels when steering
      if (carGroup.frontLeftWheel) {
        carGroup.frontLeftWheel.rotation.x = state.wheelRotation;
        carGroup.frontLeftWheel.rotation.y = state.steerVisual * 0.85;
      }
      if (carGroup.frontRightWheel) {
        carGroup.frontRightWheel.rotation.x = state.wheelRotation;
        carGroup.frontRightWheel.rotation.y = state.steerVisual * 0.85;
      }
      if (carGroup.rearLeftWheel) carGroup.rearLeftWheel.rotation.x = state.wheelRotation;
      if (carGroup.rearRightWheel) carGroup.rearRightWheel.rotation.x = state.wheelRotation;

      // Update 3D Camera Angle
      const carPos = carGroup.position;
      _carForward.set(Math.sin(state.headingYaw), 0, Math.cos(state.headingYaw)).normalize();
      const camAngle = cameraModeRef.current;

      if (camAngle === "hood") {
        _desiredCam.copy(carPos).addScaledVector(_carForward, 0.72);
        _desiredCam.y += 1.24;
        camera.position.copy(_desiredCam);
        _lookAt.copy(carPos).addScaledVector(_carForward, 26);
        _lookAt.y += 0.9;
        camera.lookAt(_lookAt);
      } else if (camAngle === "orbit") {
        const orbitTheta = state.envClock * 0.42;
        const dist = mode === "dyno" ? 6.8 : 8.5;
        _desiredCam.set(
          carPos.x + Math.sin(orbitTheta) * dist,
          carPos.y + 2.45,
          carPos.z + Math.cos(orbitTheta) * dist
        );
        camera.position.lerp(_desiredCam, 0.14);
        _lookAt.copy(carPos);
        _lookAt.y += 0.75;
        camera.lookAt(_lookAt);
      } else if (camAngle === "trackside") {
        if (
          state.trackSideAnchorNorm < 0 ||
          Math.abs(normProgress - state.trackSideAnchorNorm) > 0.08
        ) {
          const aheadNorm = (normProgress + 0.038) % 1;
          state.trackSideAnchorNorm = aheadNorm;
          curve.getPointAt(aheadNorm, _trackSideAnchor);
          curve.getTangentAt(aheadNorm, _tan);
          _tan.y = 0;
          if (_tan.lengthSq() < 1e-6) _tan.set(0, 0, 1);
          else _tan.normalize();
          _binorm.set(0, 1, 0).cross(_tan).normalize();
          const sideSign = state.lateralOffset >= 0 ? 1 : -1;
          _trackSideAnchor.addScaledVector(_binorm, sideSign * (barrierOffset + 2.6));
          _trackSideAnchor.y += 2.8;
          camera.position.copy(_trackSideAnchor);
        }
        _lookAt.copy(carPos);
        _lookAt.y += 0.8;
        camera.lookAt(_lookAt);
      } else {
        // Default: Chase Cam (slightly tighter in Dyno mode)
        const chaseBack = mode === "dyno" ? -6.4 : -7.8;
        const chaseUp = mode === "dyno" ? 2.2 : 2.65;
        _desiredCam.copy(carPos).addScaledVector(_carForward, chaseBack);
        _desiredCam.y += chaseUp;
        camera.position.lerp(_desiredCam, 0.16);
        _lookAt.copy(carPos).addScaledVector(_carForward, 12);
        _lookAt.y += 0.95;
        camera.lookAt(_lookAt);
      }

      // Keep physics stepping at full speed, but cap the heavier 3D test view to ~30 FPS.
      if (!isPerformanceTest || ++performanceRenderFrame % 2 === 0) {
        renderer.render(scene, camera);
      }

      // Throttle HUD updates to ~15 FPS
      state.hudTimer += dt;
      if (state.hudTimer >= 0.065) {
        state.hudTimer = 0;
        setHud({
          speedMph: state.speedMph,
          rpm: state.rpm,
          gear: state.gear,
          nosLevel: state.nosLevel,
          isNosActive: state.isNosActive,
          lapsCompleted: state.lapsCompleted,
          currentLapTime: state.currentLapTime,
          bestLapTime: state.bestLapTime,
          lastLapTime: state.lastLapTime,
          zeroToSixtyTime: state.zeroToSixtyTime,
          wallScraping: state.wallScraping,
          progressPct: Math.round(normProgress * 100),
          eighthMileTime: state.eighthMileTime,
          eighthMileMph: state.eighthMileMph,
          quarterMileTime: state.quarterMileTime,
          quarterMileMph: state.quarterMileMph,
          halfMileTime: state.halfMileTime,
          halfMileMph: state.halfMileMph,
          oneMileTime: state.oneMileTime,
          oneMileMph: state.oneMileMph,
          peakSpeedMph: Math.round(state.peakSpeedMph),
          dragRunComplete: state.dragRunComplete,
          dragDistanceMeters: Math.min(1609, Math.round(state.totalDistance))
        });
      }

      if (isSoftwareGl) {
        afterDraw(animate);
      } else {
        animFrameId = requestAnimationFrame(animate);
      }
    }

    if (isSoftwareGl) {
      animFrameId = window.setTimeout(animate, 0);
    } else {
      animFrameId = requestAnimationFrame(animate);
    }

    return () => {
      isDisposed = true;
      clearDynoPull();
      resizeObserver.disconnect();
      if (isSoftwareGl) {
        window.clearTimeout(animFrameId);
      } else {
        cancelAnimationFrame(animFrameId);
      }
      scene.remove(dynoRig);
      scene.remove(carGroup);
      dynoDisposables.forEach((d) => d.dispose());
      trackEnv.cleanup();
      carGroup.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const mesh = obj as THREE.Mesh;
          if (mesh.geometry && !mesh.geometry.userData?.sharedGeom) {
            mesh.geometry.dispose();
          }
          if (Array.isArray(mesh.material)) {
            mesh.material.forEach((m) => m.dispose());
          } else {
            mesh.material?.dispose();
          }
        }
      });
      envRT?.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [car, selectedTrackIdx, clearDynoPull]);

  // Trigger Chassis Dyno Pull
  const handleStartDyno = () => {
    clearDynoPull();
    setDynoState("running");
    setDynoData([]);
    let currentPullRpm = 1000;
    dynoRpmOverrideRef.current = currentPullRpm;

    dynoTimerRef.current = window.setInterval(() => {
      currentPullRpm += 175;
      dynoRpmOverrideRef.current = currentPullRpm;

      const rpmRatio = currentPullRpm / 8500;
      const hpVal = Math.round(estimatedHp * Math.sin(rpmRatio * Math.PI * 0.85));
      const tqVal = Math.round(estimatedTorque * Math.cos(rpmRatio * Math.PI * 0.45));

      setDynoData((prev) => [
        ...prev,
        { rpm: currentPullRpm, hp: Math.max(50, hpVal), torque: Math.max(50, tqVal) }
      ]);

      if (currentPullRpm >= 8200) {
        clearDynoPull();
        setDynoState("completed");
        setPeakHp(estimatedHp);
        setPeakTorque(estimatedTorque);
      }
    }, 65);
  };

  return (
    <div
      className="bg-glass rounded-xl p-4 sm:p-5 space-y-4 border border-white/10 relative overflow-hidden"
      id="garage-test-drive-spot"
    >
      {/* Top Bar Header & Mode Selector */}
      <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-3 border-b border-white/10 pb-3.5">
        <div>
          <h2 className="text-lg font-black italic text-white uppercase tracking-wider flex items-center gap-2">
            <Compass className="w-5 h-5 text-cyan-400" /> AUTOMATED 3D DRAG STRIP & TEST ARENA
          </h2>
          <p className="text-[11px] text-slate-400 font-mono">
            Autonomous Pro-Tree testing for <strong className="text-white">{car.manufacturer} {car.model}</strong> ({car.totalCPR} CPR) on{" "}
            <span className="text-cyan-300">{activeTrack.name}</span>
          </p>
        </div>

        {/* Mobile Mode Switcher */}
        <div className="md:hidden w-full">
          <MobileTabDropdown
            id="mobile-garage-drive-mode-select"
            label="Test Arena Mode"
            ariaLabel="Select test track mode"
            value={driveMode}
            onChange={(val) => handleModeChange(val as DriveMode)}
            accent={driveMode === "dyno" ? "amber" : "cyan"}
            options={[
              { value: "drag_test", label: "1-MILE DRAG STRIP (AUTO)" },
              { value: "auto_lap", label: "WATCH HOT LAP (AUTO)" },
              { value: "dyno", label: "3D CHASSIS DYNO" }
            ]}
          />
        </div>

        {/* Desktop Mode Switcher */}
        <div className="hidden md:flex items-center gap-1.5 bg-black/60 p-1 rounded-lg border border-white/10 shrink-0">
          <button
            type="button"
            onClick={() => handleModeChange("drag_test")}
            className={`px-3 py-1.5 rounded text-[10px] font-mono font-bold tracking-wider uppercase transition-colors flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
              driveMode === "drag_test"
                ? "bg-rose-500 text-white shadow-md"
                : "text-slate-400 hover:text-white"
            }`}
          >
            <Gauge className="w-3.5 h-3.5" /> 1-MILE DRAG STRIP
          </button>

          <button
            type="button"
            onClick={() => handleModeChange("auto_lap")}
            className={`px-3 py-1.5 rounded text-[10px] font-mono font-bold tracking-wider uppercase transition-colors flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
              driveMode === "auto_lap"
                ? "bg-emerald-400 text-black shadow-md"
                : "text-slate-400 hover:text-white"
            }`}
          >
            <Play className="w-3.5 h-3.5" /> WATCH HOT LAP
          </button>

          <button
            type="button"
            onClick={() => handleModeChange("dyno")}
            className={`px-3 py-1.5 rounded text-[10px] font-mono font-bold tracking-wider uppercase transition-colors flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
              driveMode === "dyno"
                ? "bg-amber-400 text-black shadow-md"
                : "text-slate-400 hover:text-white"
            }`}
          >
            <Activity className="w-3.5 h-3.5" /> 3D CHASSIS DYNO
          </button>
        </div>
      </div>

      {/* Circuit Selector & Camera Strip */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
          <span className="text-[10px] font-mono uppercase tracking-wider text-slate-500 mr-1 flex items-center gap-1 shrink-0">
            <MapPin className="w-3.5 h-3.5 text-cyan-400" /> TRACK:
          </span>
          {TRACK_3D_CONFIGS.map((trk, idx) => (
            <button
              key={trk.id}
              type="button"
              onClick={() => setSelectedTrackIdx(idx)}
              className={`px-2.5 py-1.5 rounded-lg text-[10px] font-mono font-bold uppercase whitespace-nowrap shrink-0 border transition-all ${
                selectedTrackIdx === idx
                  ? "bg-cyan-500/20 text-cyan-300 border-cyan-400/60"
                  : "bg-black/40 text-slate-400 border-white/10 hover:text-white hover:border-white/25"
              }`}
            >
              {trk.name.replace(" Street GP", "").replace(" Super Speedway", "").replace(" Pass", "")}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <Camera className="w-3.5 h-3.5 text-slate-400 hidden sm:block" />
          {(["chase", "hood", "trackside", "orbit"] as CameraAngle[]).map((cam) => (
            <button
              key={cam}
              type="button"
              onClick={() => setCameraMode(cam)}
              className={`px-2 py-1 rounded text-[10px] font-mono font-bold uppercase whitespace-nowrap shrink-0 border transition-all ${
                cameraMode === cam
                  ? "bg-white/15 text-white border-cyan-400/50"
                  : "bg-black/40 text-slate-400 border-white/10 hover:text-white"
              }`}
            >
              {cam === "trackside" ? "Track-Side" : cam}
            </button>
          ))}

          <button
            type="button"
            onClick={() => setIsAudioMuted((m) => !m)}
            aria-label={isAudioMuted ? "Unmute engine audio" : "Mute engine audio"}
            className="p-1.5 rounded bg-black/50 border border-white/10 text-slate-300 hover:text-white hover:border-white/30 transition-all"
          >
            {isAudioMuted ? <VolumeX className="w-3.5 h-3.5 text-slate-500" /> : <Volume2 className="w-3.5 h-3.5 text-cyan-400" />}
          </button>
        </div>
      </div>

      {/* Main 3D WebGL Viewport */}
      <div className="relative w-full h-[380px] sm:h-[430px] rounded-xl overflow-hidden border border-cyan-500/30 bg-black shadow-2xl">
        <div ref={containerRef} className="w-full h-full" />

        {/* Live Telemetry Overlay Gauge HUD */}
        <div className="absolute top-3 left-3 bg-black/80 backdrop-blur-md border border-white/15 px-3 py-2.5 rounded-xl flex items-center gap-3.5 text-white shadow-xl pointer-events-none">
          <div>
            <div className="text-[9px] font-mono text-slate-400">SPEED</div>
            <div className="text-xl sm:text-2xl font-black font-mono text-cyan-400 leading-none mt-0.5">
              {Math.max(0, Math.round(hud.speedMph))}{" "}
              <span className="text-[11px] text-slate-400 font-sans">MPH</span>
            </div>
          </div>

          <div className="h-8 w-px bg-white/10" />

          <div>
            <div className="text-[9px] font-mono text-slate-400">ENGINE / GEAR</div>
            <div className="text-xs sm:text-sm font-black font-mono text-amber-400 flex items-center gap-1.5 mt-0.5">
              <span>{hud.rpm.toLocaleString()} RPM</span>
              <span className="text-[10px] bg-red-500/20 text-red-300 px-1.5 py-0.5 rounded font-bold">
                G{hud.gear}
              </span>
            </div>
          </div>

          <div className="h-8 w-px bg-white/10 hidden sm:block" />

          <div className="hidden sm:block">
            <div className="text-[9px] font-mono text-slate-400">POWER EST.</div>
            <div className="text-xs font-mono font-bold text-emerald-400 mt-0.5">
              {estimatedHp} HP · {estimatedTorque} LB-FT
            </div>
          </div>
        </div>

        {/* Nitrous & Track Progress Top-Right */}
        <div className="absolute top-3 right-3 flex flex-col items-end gap-2">
          <div className="bg-black/80 backdrop-blur-md border border-white/15 px-2.5 py-2 rounded-xl flex items-center gap-2 pointer-events-none">
            <Zap className={`w-4 h-4 ${hud.isNosActive ? "text-amber-300" : "text-cyan-400"}`} />
            <div className="w-20 sm:w-24 bg-slate-800 rounded h-2 overflow-hidden border border-cyan-500/30">
              <div
                className={`h-full transition-all duration-100 ${
                  hud.isNosActive
                    ? "bg-gradient-to-r from-amber-400 to-rose-500"
                    : "bg-gradient-to-r from-cyan-500 to-blue-500"
                }`}
                style={{ width: `${hud.nosLevel}%` }}
              />
            </div>
            <span className="text-[10px] font-mono font-bold text-cyan-300">
              {Math.round(hud.nosLevel)}%
            </span>
          </div>

          {driveMode !== "dyno" && (
            <div className="bg-black/80 backdrop-blur-md border border-white/15 px-3 py-1.5 rounded-lg flex items-center gap-2 text-[10px] font-mono text-slate-200 pointer-events-none">
              <Flag className="w-3.5 h-3.5 text-emerald-400" />
              <span>LAP {hud.lapsCompleted + 1}</span>
              <span className="text-slate-500">·</span>
              <span className="text-cyan-300">{hud.progressPct}%</span>
            </div>
          )}
        </div>

        {/* Bottom-Left Lap & Timing Telemetry */}
        {driveMode !== "dyno" && (
          <div className="absolute bottom-3 left-3 bg-black/85 backdrop-blur-md border border-white/15 p-2.5 sm:p-3 rounded-xl flex flex-wrap items-center gap-3 sm:gap-4 text-white shadow-xl">
            <Trophy className={`w-4 h-4 sm:w-5 sm:h-5 ${hud.lapsCompleted >= 1 ? "text-emerald-400" : "text-amber-400"}`} />
            <div>
              <div className="text-[9px] font-mono text-slate-400 uppercase">LAP TIMER</div>
              <div className="text-xs sm:text-sm font-black font-mono text-white">
                {formatLapTime(hud.currentLapTime)}
              </div>
            </div>

            <div className="h-7 w-px bg-white/10" />

            <div>
              <div className="text-[9px] font-mono text-slate-400 uppercase">
                {hud.lapsCompleted >= 1 ? "BEST LAP" : "0-60 MPH"}
              </div>
              <div className="text-xs sm:text-sm font-black font-mono text-cyan-300">
                {hud.lapsCompleted >= 1
                  ? formatLapTime(hud.bestLapTime)
                  : hud.zeroToSixtyTime !== null
                  ? `${hud.zeroToSixtyTime}s`
                  : "--"}
              </div>
            </div>

            {hud.lapsCompleted >= 1 && (
              <div className="bg-emerald-500/20 border border-emerald-400/40 px-2 py-1 rounded text-[10px] font-mono font-bold text-emerald-300">
                {hud.lapsCompleted} {hud.lapsCompleted === 1 ? "LAP" : "LAPS"} DONE
              </div>
            )}

            {driveMode === "auto_lap" && (
              <button
                type="button"
                onClick={() => setIsAutoPaused((p) => !p)}
                className="px-2.5 py-1 bg-white/10 hover:bg-white/20 text-white rounded text-[10px] font-mono font-bold"
              >
                {isAutoPaused ? "RESUME LAP" : "PAUSE"}
              </button>
            )}

            <button
              type="button"
              onClick={() => resetCarPhysicsRef.current()}
              className="px-2.5 py-1 bg-white/10 hover:bg-white/20 text-white rounded text-[10px] font-mono font-bold flex items-center gap-1"
            >
              <RotateCcw className="w-3 h-3" /> RESET
            </button>
          </div>
        )}

        {/* Guardrail Contact Alert */}
        {hud.wallScraping && (
          <div className="absolute bottom-16 left-1/2 -translate-x-1/2 bg-amber-500/90 text-black px-3 py-1 rounded text-[10px] font-mono font-black tracking-wider uppercase pointer-events-none">
            GUARDRAIL CONTACT
          </div>
        )}

        {/* Automated Pro Tree Gantry Light HUD during Drag Countdown */}
        {driveMode === "drag_test" && dragCountdown !== "go" && dragCountdown !== "idle" && (
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-black/85 border border-rose-500/50 px-5 py-3 rounded-2xl flex flex-col items-center gap-2 pointer-events-none shadow-2xl">
            <div className="flex items-center gap-2">
              <span className={`w-3.5 h-3.5 rounded-full ${dragCountdown === "red_1" || dragCountdown === "red_2" || dragCountdown === "red_3" ? "bg-rose-500 shadow-[0_0_12px_#f43f5e]" : "bg-rose-950"}`} />
              <span className={`w-3.5 h-3.5 rounded-full ${dragCountdown === "red_2" || dragCountdown === "red_3" ? "bg-rose-500 shadow-[0_0_12px_#f43f5e]" : "bg-rose-950"}`} />
              <span className={`w-3.5 h-3.5 rounded-full ${dragCountdown === "red_3" ? "bg-rose-500 shadow-[0_0_12px_#f43f5e]" : "bg-rose-950"}`} />
              <span className={`w-4 h-4 rounded-full ${dragCountdown === "amber" ? "bg-amber-400 shadow-[0_0_14px_#fbbf24]" : "bg-amber-950"}`} />
            </div>
            <div className="text-xs font-mono font-black tracking-widest uppercase text-amber-300">
              {dragCountdown === "amber" ? "GET SET · STAGING FULL BOOST" : "STAGED ON PRO TREE"}
            </div>
          </div>
        )}
      </div>

      {/* Auto Hot-Lap Showcase Banner */}
      {driveMode === "auto_lap" && (
        <div className="bg-black/55 border border-emerald-500/30 p-4 rounded-xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <div>
            <h4 className="text-xs font-black text-emerald-400 uppercase tracking-wider flex items-center gap-1.5">
              <Play className="w-4 h-4" /> AUTONOMOUS HOT-LAP SHOWCASE
            </h4>
            <p className="text-[11px] text-slate-300 mt-0.5">
              {hud.lapsCompleted >= 1
                ? `Completed ${hud.lapsCompleted} full ${hud.lapsCompleted === 1 ? "lap" : "laps"} on ${activeTrack.name} (Best: ${formatLapTime(hud.bestLapTime)}). Switch cameras above to inspect your aero & stance in motion.`
                : `Your customized ${car.model} is piloting an automated hot lap around ${activeTrack.name}. Switch between Chase, Hood, Track-Side, and Orbit cameras!`}
            </p>
          </div>
          <button
            type="button"
            onClick={() => handleModeChange("drag_test")}
            className="px-4 py-2 bg-rose-500 hover:bg-rose-400 text-white font-black text-xs tracking-wider rounded uppercase whitespace-nowrap shrink-0 transition-colors cursor-pointer"
          >
            RUN 1-MILE DRAG TEST
          </button>
        </div>
      )}

      {/* 1-Mile 3D Drag Strip Speed Report */}
      {driveMode === "drag_test" && (
        <div className="bg-black/60 border border-rose-500/35 p-4 rounded-xl space-y-3">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
            <div>
              <h4 className="text-xs font-black text-rose-400 uppercase tracking-wider flex items-center gap-1.5">
                <Gauge className="w-4 h-4" /> 1-MILE 3D DRAG STRIP SPEED REPORT ({hud.dragDistanceMeters}/1609M)
              </h4>
              <p className="text-[11px] text-slate-300 mt-0.5">
                {hud.dragRunComplete
                  ? `Official 1-Mile run logged for ${car.manufacturer} ${car.model}: ${hud.oneMileTime?.toFixed(2)}s @ ${hud.oneMileMph} MPH (Peak ${hud.peakSpeedMph} MPH).`
                  : `Automated full-throttle launch on Metro 1-Mile Drag Strip capturing 0–60, 1/8, 1/4, 1/2, and 1-Mile trap speeds.`}
              </p>
            </div>
            <button
              type="button"
              onClick={() => resetCarPhysicsRef.current()}
              className="px-4 py-2 bg-rose-500 hover:bg-rose-400 text-white font-black text-xs tracking-wider rounded uppercase whitespace-nowrap shrink-0 flex items-center gap-1.5 transition-all"
            >
              <RotateCcw className="w-3.5 h-3.5" /> RE-RUN DRAG TEST
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2 text-xs font-mono">
            <div className="bg-black/50 border border-white/10 rounded-lg p-2.5">
              <div className="text-[9px] text-slate-400 uppercase">0–60 MPH</div>
              <div className="text-sm font-black text-white mt-0.5">
                {hud.zeroToSixtyTime !== null ? `${hud.zeroToSixtyTime.toFixed(2)}s` : "--"}
              </div>
            </div>
            <div className="bg-black/50 border border-white/10 rounded-lg p-2.5">
              <div className="text-[9px] text-slate-400 uppercase">1/8 Mile</div>
              <div className="text-sm font-black text-cyan-300 mt-0.5">
                {hud.eighthMileTime !== null ? `${hud.eighthMileTime.toFixed(2)}s` : "--"}
              </div>
              <div className="text-[10px] text-slate-400">
                {hud.eighthMileMph !== null ? `${hud.eighthMileMph} MPH` : "-- MPH"}
              </div>
            </div>
            <div className="bg-black/50 border border-white/10 rounded-lg p-2.5">
              <div className="text-[9px] text-slate-400 uppercase">1/4 Mile</div>
              <div className="text-sm font-black text-amber-300 mt-0.5">
                {hud.quarterMileTime !== null ? `${hud.quarterMileTime.toFixed(2)}s` : "--"}
              </div>
              <div className="text-[10px] text-slate-400">
                {hud.quarterMileMph !== null ? `${hud.quarterMileMph} MPH` : "-- MPH"}
              </div>
            </div>
            <div className="bg-black/50 border border-white/10 rounded-lg p-2.5">
              <div className="text-[9px] text-slate-400 uppercase">1/2 Mile</div>
              <div className="text-sm font-black text-emerald-300 mt-0.5">
                {hud.halfMileTime !== null ? `${hud.halfMileTime.toFixed(2)}s` : "--"}
              </div>
              <div className="text-[10px] text-slate-400">
                {hud.halfMileMph !== null ? `${hud.halfMileMph} MPH` : "-- MPH"}
              </div>
            </div>
            <div className="bg-black/50 border border-rose-500/30 rounded-lg p-2.5">
              <div className="text-[9px] text-rose-300 uppercase">1-Mile Trap</div>
              <div className="text-sm font-black text-white mt-0.5">
                {hud.oneMileTime !== null ? `${hud.oneMileTime.toFixed(2)}s` : "--"}
              </div>
              <div className="text-[10px] text-rose-300 font-bold">
                {hud.oneMileMph !== null ? `${hud.oneMileMph} MPH` : "-- MPH"}
              </div>
            </div>
            <div className="bg-black/50 border border-cyan-500/30 rounded-lg p-2.5">
              <div className="text-[9px] text-cyan-300 uppercase">Peak Velocity</div>
              <div className="text-sm font-black text-cyan-400 mt-0.5">
                {hud.peakSpeedMph} MPH
              </div>
              <div className="text-[10px] text-slate-400">TOP SPEED</div>
            </div>
          </div>

          {recentDragRuns.length > 0 && (
            <div className="pt-2 border-t border-white/10 space-y-1.5">
              <div className="text-[10px] font-mono font-bold uppercase text-slate-400">
                RECENT GARAGE DRAG STRIP LOG
              </div>
              <div className="space-y-1">
                {recentDragRuns.map((run) => (
                  <div
                    key={run.id}
                    className="flex flex-wrap items-center justify-between gap-2 bg-black/45 border border-white/10 rounded-lg px-3 py-1.5 text-[11px] font-mono tabular-nums"
                  >
                    <span className="font-bold text-white truncate">
                      {run.carName} <span className="text-slate-400">({run.cpr} CPR)</span>
                    </span>
                    <div className="flex items-center gap-3 text-slate-300 shrink-0">
                      <span>0–60: {run.zeroToSixty !== null ? `${run.zeroToSixty.toFixed(2)}s` : "--"}</span>
                      <span>1/4: {run.quarterMile !== null ? `${run.quarterMile.toFixed(2)}s` : "--"}</span>
                      <span className="text-rose-300 font-bold">
                        1-MILE: {run.oneMileEt !== null ? `${run.oneMileEt.toFixed(2)}s` : "--"} @ {run.oneMileMph ?? run.peakMph} MPH
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Dyno Pull Action Banner */}
      {driveMode === "dyno" && (
        <div className="bg-black/60 border border-amber-500/30 p-4 rounded-xl flex flex-col sm:flex-row items-center justify-between gap-4">
          <div>
            <h4 className="text-xs font-black text-amber-400 uppercase tracking-wider flex items-center gap-1.5">
              <Activity className="w-4 h-4" /> 3D CHASSIS DYNO POWER CURVE TEST
            </h4>
            <p className="text-[11px] text-slate-400 mt-0.5">
              Car mounted on front & rear steel rollers. Run a full-throttle 1,000–8,500 RPM pull to verify power output.
            </p>
          </div>

          <button
            type="button"
            onClick={handleStartDyno}
            disabled={dynoState === "running"}
            className="px-5 py-2.5 bg-amber-400 hover:bg-amber-300 disabled:opacity-50 text-black font-black text-xs tracking-wider rounded uppercase flex items-center gap-2 shadow-lg transition-all shrink-0"
          >
            <Flame className="w-4 h-4" /> {dynoState === "running" ? "RUNNING PULL..." : "START DYNO PULL"}
          </button>
        </div>
      )}

      {/* Dyno Results Graph */}
      {driveMode === "dyno" && dynoData.length > 0 && (
        <div className="bg-black/50 border border-white/10 p-4 rounded-xl space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-bold text-white uppercase font-mono">LIVE DYNO CHART</span>
            <div className="flex items-center gap-4 text-xs font-mono">
              <span className="text-emerald-400 font-black">PEAK HP: {peakHp || estimatedHp} HP</span>
              <span className="text-cyan-400 font-black">PEAK TORQUE: {peakTorque || estimatedTorque} LB-FT</span>
            </div>
          </div>

          <div className="h-28 w-full bg-black/60 rounded border border-white/5 relative flex items-end p-2 gap-1 overflow-hidden">
            {dynoData.map((d, idx) => (
              <div key={idx} className="flex-1 flex flex-col justify-end items-center h-full gap-0.5">
                <div
                  className="w-full bg-emerald-400 rounded-t opacity-85"
                  style={{ height: `${Math.min(100, (d.hp / (estimatedHp * 1.08)) * 100)}%` }}
                />
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
