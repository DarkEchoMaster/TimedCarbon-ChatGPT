/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * 
 * 3D 10-Man Grand Prix Race Simulator
 * Features:
 * - 10-car autonomous grid simulation running on closed 3D spline tracks
 * - Monotonically increasing continuous distance tracking: rock-solid leaderboard & position ranking
 * - Clean In-Race HUD with Exit Button, Collapsible Leaderboard, and Collapsible Camera Views
 * - Dynamic race cameras: Chase Cam, Drone Cam, Cockpit POV, Orbit Free-Look, and TV Broadcast Gantry
 * - Cinematic Replay mode with multi-angle dynamic director camera cuts
 * - Real-time Web Audio feedback (Engine revs, gear shifts, crowd ambiance)
 */

import React, { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { RaceResultEntry, RaceSettlementSummary, TrackRaceEvent, Vehicle } from "../../types";
import { useGame } from "../../context/GameContext";
import { create3DVehicleMesh, Car3DMeshGroup } from "./Car3DFactory";
import {
  TRACK_3D_CONFIGS,
  build3DTrackEnvironment,
  getTrackBarrierOffset,
  Track3DConfig
} from "./Track3DFactory";
import type { TelemetrySnapshot } from "./LiveTelemetryPanel";
import {
  PhysicsCarState,
  stepRaceFieldPhysics3D,
  computeSplineMiniMapData
} from "./racePhysics3D";
import { race3DAudio } from "../../utils/race3DAudio";
import { getAudioSettings, subscribeAudioSettings, updateAudioSettings } from "../../utils/audioSettings";
import { synthMusic } from "../../utils/synthMusic";
import { ambientRacingAudio } from "../../utils/ambientRacingAudio";
import {
  Trophy, Camera, Play, Pause,
  Volume2, VolumeX, LogOut, ChevronDown, ChevronUp,
  ShieldCheck, Ticket, RotateCcw, Coins, MapPin, Film, Landmark, Eye
} from "lucide-react";

interface RacerRosterItem {
  id: string;
  driver: string;
  vehicle: Partial<Vehicle>;
  tokenId?: number;
  ownerAddress?: string;
  isPlayerOwned?: boolean;
  color: string;
  isPlayer: boolean;
  cpr: number;
  topSpeed: number;
  accel: number;
}

export interface GrandPrix3DSimulatorProps {
  onReturnToLobby?: () => void;
  onRaceComplete?: (summary: RaceSettlementSummary) => void;
  initialTrackId?: string;
  selectedVehicle?: Vehicle;
  isReplayMode?: boolean;
  raceId?: string;
  raceEvent?: TrackRaceEvent;
  spectateMode?: boolean;
  challengeId?: string;
  onTelemetryUpdate?: (snapshot: TelemetrySnapshot) => void;
}

export default function GrandPrix3DSimulator({
  onReturnToLobby,
  onRaceComplete,
  initialTrackId = "neo-shinjuku",
  selectedVehicle,
  isReplayMode: initialReplayMode = false,
  raceId,
  raceEvent,
  spectateMode = false,
  challengeId,
  onTelemetryUpdate
}: GrandPrix3DSimulatorProps) {
  const { vehicles, selectedVehicleId, activeBets, settleRaceResults, playerProfile, dailyRaceSchedule } = useGame();

  const containerRef = useRef<HTMLDivElement>(null);
  const canvasMountRef = useRef<HTMLDivElement>(null);

  // Cinematic Replay Mode State
  const [isReplayMode, setIsReplayMode] = useState<boolean>(initialReplayMode);
  const [replaySpeed, setReplaySpeed] = useState<number>(initialReplayMode ? 1.5 : 1.0);

  // Selected Track State
  const [selectedTrackId, setSelectedTrackId] = useState<string>(initialTrackId);
  useEffect(() => {
    if (initialTrackId) {
      setSelectedTrackId(initialTrackId);
    }
  }, [initialTrackId]);

  const activeTrackConfig: Track3DConfig = 
    TRACK_3D_CONFIGS.find(t => t.id === selectedTrackId) || TRACK_3D_CONFIGS[0];

  // Camera Mode: "chase" | "cockpit" | "trackside" | "drone" | "orbit" | "tv"
  const [cameraMode, setCameraMode] = useState<"chase" | "cockpit" | "trackside" | "drone" | "orbit" | "tv">("chase");
  const [isCinematicMode, setIsCinematicMode] = useState<boolean>(false);
  const [activeCinematicAngle, setActiveCinematicAngle] = useState<"CHASE" | "HOOD" | "TRACK-SIDE">("CHASE");
  const [focusedCarIndex, setFocusedCarIndex] = useState<number>(0); // 0 is player
  const [isPaused, setIsPaused] = useState<boolean>(false);
  const [playbackSpeed, setPlaybackSpeed] = useState<number>(1.0);
  const [isAudioMuted, setIsAudioMuted] = useState<boolean>(() => getAudioSettings().sfxMuted);

  useEffect(() => {
    const unsub = subscribeAudioSettings((settings) => {
      setIsAudioMuted(settings.sfxMuted);
      race3DAudio.setMuted(settings.sfxMuted);
    });
    return unsub;
  }, []);

  // Unlock audio context on mount/interaction without starting continuous engine noise before race launch
  useEffect(() => {
    const unlock = () => {
      race3DAudio.unlockContext();
      race3DAudio.setMuted(getAudioSettings().sfxMuted);
    };

    unlock();
    const unlockEvents = ["pointerdown", "touchstart", "keydown"] as const;
    unlockEvents.forEach((evt) => window.addEventListener(evt, unlock, { once: true, passive: true }));
    return () => {
      unlockEvents.forEach((evt) => window.removeEventListener(evt, unlock));
    };
  }, []);

  // Collapsible HUD states — leaderboard always starts collapsed as a static top-right badge
  const [isLeaderboardOpen, setIsLeaderboardOpen] = useState<boolean>(false);
  const [isCameraDockOpen, setIsCameraDockOpen] = useState<boolean>(() =>
    typeof window !== "undefined" ? window.innerWidth >= 768 : true
  );
  const [isMiniMapOpen, setIsMiniMapOpen] = useState<boolean>(() =>
    typeof window !== "undefined" ? window.innerWidth >= 768 : true
  );

  const miniMapData = useMemo(
    () => computeSplineMiniMapData(activeTrackConfig.curve, 168, 18),
    [activeTrackConfig]
  );

  const toggleAudio = () => {
    const nextMuted = !isAudioMuted;
    setIsAudioMuted(nextMuted);
    updateAudioSettings({ sfxMuted: nextMuted });
    race3DAudio.unlockContext();
    race3DAudio.setMuted(nextMuted);
    const canRunEngines =
      !isPaused &&
      !hasSettledRef.current &&
      (preRaceStage.phase === "go" || preRaceStage.phase === "racing");
    if (!nextMuted && canRunEngines) {
      race3DAudio.resume();
    } else if (nextMuted) {
      race3DAudio.pause();
    }
  };

  // Active Race Status
  const [currentLap, setCurrentLap] = useState<number>(raceEvent?.status === "live" ? (raceEvent.currentLap || 1) : 1);
  const [totalLaps] = useState<number>(raceEvent?.totalLaps || 3);
  const [raceTimeSeconds, setRaceTimeSeconds] = useState<number>(raceEvent?.status === "live" ? (raceEvent.elapsedSeconds || 0) : 0);
  const [raceRunNonce, setRaceRunNonce] = useState<number>(0);
  const [settlementSummary, setSettlementSummary] = useState<RaceSettlementSummary | null>(null);
  const liveRaceEvent = useMemo(
    () => (raceEvent ? dailyRaceSchedule.find((ev) => ev.id === raceEvent.id) || raceEvent : undefined),
    [dailyRaceSchedule, raceEvent]
  );
  const liveRaceEventRef = useRef<TrackRaceEvent | undefined>(liveRaceEvent);
  liveRaceEventRef.current = liveRaceEvent;

  const [preRaceStage, setPreRaceStage] = useState<{
    phase: "scheduled_wait" | "tour" | "red_1" | "red_2" | "red_3" | "amber" | "go" | "racing";
    spotlightIndex: number;
    countdownText: string;
  }>({ phase: "racing", spotlightIndex: 0, countdownText: "" });
  const skipPreRaceRef = useRef<() => void>(() => {});
  const hasSettledRef = useRef<boolean>(false);
  const forceShowResultsRef = useRef<boolean>(false);
  const [finishProgress, setFinishProgress] = useState<{
    finishedCount: number;
    totalCount: number;
    leaderName: string | null;
  }>({ finishedCount: 0, totalCount: 10, leaderName: null });

  // Sync audio play/pause & synth-wave race boost strictly when race cars are actually racing (never before GO or after finish)
  useEffect(() => {
    const raceIsLive =
      !isPaused &&
      !settlementSummary &&
      (preRaceStage.phase === "go" || preRaceStage.phase === "racing");
    if (!raceIsLive) {
      race3DAudio.pause();
      synthMusic.setRaceMode(false);
      ambientRacingAudio.setRaceDucking(false);
    } else {
      synthMusic.setRaceMode(true);
      ambientRacingAudio.setRaceDucking(true);
      if (!isAudioMuted) {
        race3DAudio.resume();
      }
    }
  }, [isPaused, isAudioMuted, preRaceStage.phase, settlementSummary]);

  useEffect(() => {
    return () => {
      synthMusic.setRaceMode(false);
      ambientRacingAudio.setRaceDucking(false);
      race3DAudio.stop();
    };
  }, []);
  const settleRaceResultsRef = useRef(settleRaceResults);
  settleRaceResultsRef.current = settleRaceResults;
  const onRaceCompleteRef = useRef(onRaceComplete);
  onRaceCompleteRef.current = onRaceComplete;
  const onTelemetryUpdateRef = useRef(onTelemetryUpdate);
  onTelemetryUpdateRef.current = onTelemetryUpdate;
  const prevTelemetrySpeedRef = useRef<number>(0);

  const [liveLeaderboard, setLiveLeaderboard] = useState<Array<{
    id: string;
    rank: number;
    driver: string;
    model: string;
    tokenId?: number;
    ownerAddress?: string;
    isPlayerOwned?: boolean;
    color: string;
    isPlayer: boolean;
    speedMph: number;
    progress: number;
    lateralOffset: number;
    totalDistance: number;
    lap: number;
    gapString: string;
    wallScraping: boolean;
  }>>([]);

  // Player Vehicle Selection
  const playerCar: Vehicle = selectedVehicle || 
    vehicles.find(v => v.id === selectedVehicleId) || 
    vehicles.find(v => v.owner === "Player") || 
    vehicles[0];

  const effectiveRaceId = raceId || raceEvent?.id || `quick-${activeTrackConfig.id}-${raceRunNonce}`;
  const currentRaceBets = activeBets.filter(b => b.raceId === effectiveRaceId);

  // Build 10-Man Grid (prefer selected live/upcoming heat roster if provided, otherwise scale rivals cleanly to playerCar CPR)
  const rosterRef = useRef<RacerRosterItem[]>([]);
  const baseRefCpr = Math.max(620, Math.min(930, playerCar?.totalCPR || 785));

  if (raceEvent?.roster && raceEvent.roster.length > 0) {
    rosterRef.current = raceEvent.roster.map((item) => ({
      id: item.id,
      driver: item.driver,
      vehicle: item.vehicle,
      tokenId: item.tokenId ?? item.vehicle?.tokenId,
      ownerAddress: item.ownerAddress,
      isPlayerOwned: item.isPlayerOwned,
      color: item.color,
      isPlayer: Boolean(item.isPlayer),
      cpr: item.cpr,
      topSpeed: item.topSpeed,
      accel: item.accel
    }));
  } else {
    const pCpr = playerCar?.totalCPR || 785;
    rosterRef.current = [
      {
        id: "player",
        driver: `${playerProfile?.username || "Logan Smith"} (You)`,
        vehicle: playerCar,
        tokenId: playerCar?.tokenId,
        ownerAddress: playerCar?.owner === "Player" ? `${playerProfile?.username || "You"}` : playerCar?.owner,
        isPlayerOwned: playerCar?.owner === "Player",
        color: playerCar?.cosmetics?.paintColor || "#00f0ff",
        isPlayer: true,
        cpr: pCpr,
        topSpeed: Math.round(136 + ((Math.max(450, Math.min(1000, pCpr)) - 450) / 550) * 90),
        accel: 1.18
      },
      {
        id: "ai-1",
        driver: "Nyx Silver",
        vehicle: {
          manufacturer: "Echelon",
          model: "S7 Twin-Turbo",
          totalCPR: baseRefCpr + 22,
          cosmetics: { paintColor: "#9333ea", underglow: "#a855f7", spoiler: "Hyper TimeAttack" } as any
        },
        color: "#9333ea",
        isPlayer: false,
        cpr: baseRefCpr + 22,
        topSpeed: 218,
        accel: 1.18
      },
      {
        id: "ai-2",
        driver: "Drakon-01",
        vehicle: {
          manufacturer: "Caliber",
          model: "Thor Supercharger",
          totalCPR: baseRefCpr + 8,
          cosmetics: { paintColor: "#0284c7", underglow: "#00f0ff", spoiler: "GT Wing" } as any
        },
        color: "#0284c7",
        isPlayer: false,
        cpr: baseRefCpr + 8,
        topSpeed: 212,
        accel: 1.22
      },
      {
        id: "ai-3",
        driver: "Kaelen Voss",
        vehicle: {
          manufacturer: "Kestrel",
          model: "Kestrel Inferno R",
          totalCPR: baseRefCpr + 36,
          cosmetics: { paintColor: "#dc2626", underglow: "#ef4444", spoiler: "Hyper TimeAttack" } as any
        },
        color: "#dc2626",
        isPlayer: false,
        cpr: baseRefCpr + 36,
        topSpeed: 224,
        accel: 1.25
      },
      {
        id: "ai-4",
        driver: "Renjiro Takahashi",
        vehicle: {
          manufacturer: "Tetsuo",
          model: "Tetsuo Type-R 4-Rotor",
          totalCPR: baseRefCpr - 14,
          cosmetics: { paintColor: "#ec4899", underglow: "#f43f5e", spoiler: "Ducktail" } as any
        },
        color: "#ec4899",
        isPlayer: false,
        cpr: baseRefCpr - 14,
        topSpeed: 208,
        accel: 1.12
      },
      {
        id: "ai-5",
        driver: "A3-Quantum Synth",
        vehicle: {
          manufacturer: "Kyber",
          model: "Tachyon Hyperdrive",
          totalCPR: baseRefCpr + 48,
          cosmetics: { paintColor: "#f59e0b", underglow: "#ffb700", spoiler: "GT Wing" } as any
        },
        color: "#f59e0b",
        isPlayer: false,
        cpr: baseRefCpr + 48,
        topSpeed: 228,
        accel: 1.28
      },
      {
        id: "ai-6",
        driver: "Elena Rostova",
        vehicle: {
          manufacturer: "Vettori",
          model: "Stradale MK7",
          totalCPR: baseRefCpr + 2,
          cosmetics: { paintColor: "#10b981", underglow: "#39ff14", spoiler: "Carbon Blade" } as any
        },
        color: "#10b981",
        isPlayer: false,
        cpr: baseRefCpr + 2,
        topSpeed: 214,
        accel: 1.16
      },
      {
        id: "ai-7",
        driver: "Malik Zane",
        vehicle: {
          manufacturer: "Hellion",
          model: "Pro-Mod 1500 Drag Spec",
          totalCPR: baseRefCpr - 24,
          cosmetics: { paintColor: "#f97316", underglow: "#ff7b00", spoiler: "Whaletail" } as any
        },
        color: "#f97316",
        isPlayer: false,
        cpr: baseRefCpr - 24,
        topSpeed: 206,
        accel: 1.30
      },
      {
        id: "ai-8",
        driver: "Vesper Night",
        vehicle: {
          manufacturer: "Celeris",
          model: "V10 Atelier",
          totalCPR: baseRefCpr + 14,
          cosmetics: { paintColor: "#64748b", underglow: "#ffffff", spoiler: "GT Wing" } as any
        },
        color: "#64748b",
        isPlayer: false,
        cpr: baseRefCpr + 14,
        topSpeed: 216,
        accel: 1.17
      },
      {
        id: "ai-9",
        driver: "Zero-X Prototype",
        vehicle: {
          manufacturer: "Acheron",
          model: "Blackout GT",
          totalCPR: baseRefCpr + 30,
          cosmetics: { paintColor: "#0f172a", underglow: "#00f0ff", spoiler: "Hyper TimeAttack" } as any
        },
        color: "#38bdf8",
        isPlayer: false,
        cpr: baseRefCpr + 30,
        topSpeed: 222,
        accel: 1.24
      }
    ];
  }

  useEffect(() => {
    const list = rosterRef.current;
    if (!list || list.length === 0) return;
    if (spectateMode) {
      const betMatchIdx = list.findIndex((r) =>
        currentRaceBets.some((b) => b.racerId === r.id || b.racerDriver === r.driver || (b.vehicleTokenId && r.tokenId === b.vehicleTokenId))
      );
      if (betMatchIdx !== -1) {
        setFocusedCarIndex(betMatchIdx);
        return;
      }
      const ownedIdx = list.findIndex((r) => r.isPlayerOwned || r.isPlayer);
      setFocusedCarIndex(ownedIdx !== -1 ? ownedIdx : 0);
    } else {
      const playerIdx = list.findIndex((r) => r.isPlayer);
      if (playerIdx !== -1) setFocusedCarIndex(playerIdx);
    }
  }, [effectiveRaceId, spectateMode]);

  interface SimCarObject extends PhysicsCarState {
    group: Car3DMeshGroup;
    rankSprite: THREE.Sprite;
    sparkMesh: THREE.Mesh;
    isPlayer: boolean;
    lastSpriteRank: number;
  }

  // Simulation State Ref
  const simStateRef = useRef<{
    cars: SimCarObject[];
    elapsedTime: number;
    totalLaps: number;
    cameraMode: string;
    focusedIndex: number;
    isPaused: boolean;
    speedMultiplier: number;
    isReplay: boolean;
    isCinematic: boolean;
  }>({
    cars: [],
    elapsedTime: 0,
    totalLaps: 3,
    cameraMode: "chase",
    focusedIndex: 0,
    isPaused: false,
    speedMultiplier: 1.0,
    isReplay: initialReplayMode,
    isCinematic: false
  });

  // Keep ref synchronized with state
  useEffect(() => {
    simStateRef.current.cameraMode = cameraMode;
    simStateRef.current.focusedIndex = focusedCarIndex;
    simStateRef.current.isPaused = isPaused;
    simStateRef.current.speedMultiplier = isReplayMode ? replaySpeed : playbackSpeed;
    simStateRef.current.isReplay = isReplayMode;
    simStateRef.current.isCinematic = isCinematicMode;
  }, [cameraMode, focusedCarIndex, isPaused, playbackSpeed, isReplayMode, replaySpeed, isCinematicMode]);

  // Main Three.js Scene Setup & Animation Loop
  useEffect(() => {
    const container = canvasMountRef.current;
    if (!container) return;

    // Detect software WebGL from GPU renderer string
    const isSoftwareGl = (() => {
      const gl = document.createElement("canvas").getContext("webgl2");
      if (!gl) return true;
      const ext = gl.getExtension("WEBGL_debug_renderer_info");
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param));
      gl.getExtension("WEBGL_lose_context")?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    // 1. Scene, Camera, Renderer
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(activeTrackConfig.skyColor);
    scene.fog = new THREE.FogExp2(
      activeTrackConfig.fogColor,
      activeTrackConfig.theme === "mountain" ? 0.0014 : 0.0021
    );

    const width = container.clientWidth || 800;
    const height = Math.max(540, Math.min(window.innerHeight * 0.82, 850));

    const camera = new THREE.PerspectiveCamera(58, width / height, 0.5, 12000);
    camera.position.set(0, 30, -50);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: "high-performance"
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 1.5));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.24;
    // Skip expensive full-circuit shadow pass during 10-car race simulation for smooth high FPS
    renderer.shadowMap.enabled = false;

    container.innerHTML = "";
    container.appendChild(renderer.domElement);

    // 2. Studio IBL Reflection + Warm/Cool Outdoor Track Lighting Rig
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envRT = pmremGenerator.fromScene(roomEnv, 0.04);
    scene.environment = envRT.texture;
    roomEnv.dispose();
    pmremGenerator.dispose();

    const hemiLight = new THREE.HemisphereLight(
      0x93c5fd,
      activeTrackConfig.theme === "mountain" ? 0x1e4d2b : 0x1e293b,
      1.75
    );
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff4e0, 2.35);
    keyLight.position.set(160, 220, 110);
    keyLight.castShadow = false;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x38bdf8, 1.2);
    rimLight.position.set(-160, 110, -140);
    scene.add(rimLight);

    // 3. Build 3D Track Environment (wide multi-lane road, floodlights, barriers, grandstands)
    const maxAnisotropy = renderer.capabilities.getMaxAnisotropy();
    const trackEnv = build3DTrackEnvironment(scene, activeTrackConfig, maxAnisotropy);
    const curve = activeTrackConfig.curve;
    const trackLength = activeTrackConfig.totalDistanceMeters;

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Reset race settlement, finish counters & pause state when starting a fresh race/heat
    hasSettledRef.current = false;
    forceShowResultsRef.current = false;
    let finishOrderCounter = 0;
    let firstFinisherTime: number | null = null;
    setFinishProgress({ finishedCount: 0, totalCount: rosterRef.current.length || 10, leaderName: null });
    setSettlementSummary(null);
    setIsPaused(false);
    simStateRef.current.isPaused = false;
    simStateRef.current.elapsedTime = raceEvent?.status === "live" ? (raceEvent.elapsedSeconds || 24) : 0;

    // Pre-build shared P1..P10 3D Place Marker SpriteMaterials (zero per-frame allocations)
    const spriteDisposables: Array<THREE.Texture | THREE.Material | THREE.BufferGeometry> = [];
    const buildRankSpriteMat = (rank: number, isPlayer: boolean): THREE.SpriteMaterial => {
      const canvas = document.createElement("canvas");
      canvas.width = 192;
      canvas.height = 88;
      const ctx = canvas.getContext("2d")!;

      const bg =
        rank === 1
          ? "#451a03"
          : isPlayer
          ? "#083344"
          : "#090f1e";
      const border =
        isPlayer
          ? "#00f0ff"
          : rank === 1
          ? "#fbbf24"
          : rank === 2
          ? "#cbd5e1"
          : rank === 3
          ? "#f97316"
          : "#475569";

      ctx.fillStyle = bg;
      ctx.beginPath();
      ctx.roundRect(8, 8, 176, 72, 16);
      ctx.fill();
      ctx.lineWidth = isPlayer || rank <= 3 ? 6 : 4;
      ctx.strokeStyle = border;
      ctx.stroke();

      ctx.font = "900 38px monospace";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillStyle = rank === 1 ? "#fde047" : isPlayer ? "#67e8f9" : "#f8fafc";
      const label = isPlayer ? `YOU·P${rank}` : `P${rank}`;
      ctx.fillText(label, 96, 46);

      const tex = new THREE.CanvasTexture(canvas);
      tex.colorSpace = THREE.SRGBColorSpace;
      const mat = new THREE.SpriteMaterial({
        map: tex,
        transparent: true,
        depthTest: false,
        depthWrite: false
      });
      spriteDisposables.push(tex, mat);
      return mat;
    };

    const standardRankMats: THREE.SpriteMaterial[] = [];
    const playerRankMats: THREE.SpriteMaterial[] = [];
    for (let r = 1; r <= 10; r++) {
      standardRankMats.push(buildRankSpriteMat(r, false));
      playerRankMats.push(buildRankSpriteMat(r, true));
    }

    const sparkGeom = new THREE.OctahedronGeometry(0.32, 0);
    const sparkMat = new THREE.MeshBasicMaterial({
      color: 0xfbbf24,
      transparent: true,
      opacity: 0.92
    });
    spriteDisposables.push(sparkGeom, sparkMat);

    // 4. Initialize 10 3D Cars across 4 Wide Racing Lanes
    const carsList: SimCarObject[] = [];
    const roster = rosterRef.current;
    const gridSpacingMeters = 13;
    const isJoiningLive = raceEvent?.status === "live" && (raceEvent.initialProgressRatio || 0) > 0;
    const baseLiveDist = isJoiningLive
      ? (raceEvent?.initialProgressRatio || 0.3) * trackLength * totalLaps
      : 0;

    const initialSched = liveRaceEventRef.current || raceEvent;
    let scheduledWaitActive = Boolean(
      !simStateRef.current.isReplay &&
      !isJoiningLive &&
      initialSched &&
      initialSched.status === "upcoming" &&
      initialSched.startsInSeconds > 5
    );

    const laneFractions = [-0.33, -0.11, 0.11, 0.33];
    const barrierOffset = getTrackBarrierOffset(activeTrackConfig);

    roster.forEach((item, idx) => {
      const carGroup = create3DVehicleMesh(item.vehicle, { disablePointLights: true });
      carGroup.rotation.order = "YXZ";

      // Overhead 3D place marker sprite (P1..P10)
      const initialRank = idx + 1;
      const rankSprite = new THREE.Sprite(
        item.isPlayer ? playerRankMats[initialRank - 1] : standardRankMats[initialRank - 1]
      );
      rankSprite.position.set(0, 2.75, 0);
      rankSprite.scale.set(3.0, 1.38, 1);
      rankSprite.renderOrder = 20;
      carGroup.add(rankSprite);

      // Guardrail impact spark indicator mesh (toggled only during wall contact)
      const sparkMesh = new THREE.Mesh(sparkGeom, sparkMat);
      sparkMesh.visible = false;
      carGroup.add(sparkMesh);

      scene.add(carGroup);

      const startDist = isJoiningLive
        ? baseLiveDist - idx * 14 + (Math.random() - 0.5) * 18
        : -(Math.floor(idx / 2) * gridSpacingMeters) - (idx % 2) * 5 - 12;
      const laneFraction = laneFractions[idx % laneFractions.length];
      const lateralOff = laneFraction * activeTrackConfig.width;

      // Calibrated autonomous speed across CPR range (450..1000 => 148..216 MPH)
      const clampedCpr = Math.max(450, Math.min(1000, item.cpr || 750));
      const baseMph = 148 + ((clampedCpr - 450) / 550) * 68;
      const raceForm = 0.935 + Math.random() * 0.135;
      const initialPace = 0.97 + Math.random() * 0.06;
      const initialSpeedMph = isJoiningLive ? baseMph * raceForm * initialPace : scheduledWaitActive ? 0 : 28;

      // Normalized progress & world placement on starting grid
      const mod = startDist % trackLength;
      const initialNorm = mod < 0 ? (mod + trackLength) / trackLength : mod / trackLength;
      const initialLap = startDist >= 0 ? Math.min(totalLaps, Math.floor(startDist / trackLength) + 1) : 1;
      const initPt = curve.getPointAt(initialNorm);
      const initTan = curve.getTangentAt(initialNorm);
      initTan.y = 0;
      if (initTan.lengthSq() < 1e-6) initTan.set(0, 0, 1);
      else initTan.normalize();
      const initBinorm = new THREE.Vector3(0, 1, 0).cross(initTan).normalize();
      const initYaw = Math.atan2(initTan.x, initTan.z);

      carGroup.position.set(
        initPt.x + initBinorm.x * lateralOff,
        0,
        initPt.z + initBinorm.z * lateralOff
      );
      carGroup.rotation.set(0, initYaw, 0);

      carsList.push({
        rosterIndex: idx,
        group: carGroup,
        rankSprite,
        sparkMesh,
        isPlayer: Boolean(item.isPlayer),
        lastSpriteRank: initialRank,
        totalDistance: startDist,
        lap: initialLap,
        normalizedProgress: initialNorm,
        speedMph: initialSpeedMph,
        velocityMps: initialSpeedMph * 0.44704,
        baseSpeedMph: baseMph,
        raceForm,
        paceCurrent: initialPace,
        paceTarget: 0.96 + Math.random() * 0.09,
        paceTimer: 1.5 + Math.random() * 3.0,
        surgeTimer: Math.random() > 0.65 ? 2.0 + Math.random() * 2.0 : 0,
        stumbleTimer: 0,
        lateralOffset: lateralOff,
        lateralVelocity: 0,
        targetLateralOffset: lateralOff,
        wheelRotation: 0,
        steerAngle: 0,
        headingYaw: initYaw,
        rollAngle: 0,
        currentRank: initialRank,
        wallImpactTimer: 0,
        wallImpactSide: 0,
        finished: false,
        finishTime: undefined,
        finishOrder: undefined
      });
    });

    simStateRef.current.cars = carsList;

    // Focus camera behind user's racer or the car they bet on
    const betMatchIdx = roster.findIndex((r) =>
      currentRaceBets.some(
        (b) => b.racerId === r.id || b.racerDriver === r.driver || (b.vehicleTokenId && r.tokenId === b.vehicleTokenId)
      )
    );
    const playerIdx = roster.findIndex((r) => r.isPlayer);
    const ownedIdx = roster.findIndex((r) => r.isPlayerOwned);
    const defaultFocus = spectateMode
      ? betMatchIdx !== -1
        ? betMatchIdx
        : ownedIdx !== -1
        ? ownedIdx
        : playerIdx !== -1
        ? playerIdx
        : 0
      : playerIdx !== -1
      ? playerIdx
      : betMatchIdx !== -1
      ? betMatchIdx
      : ownedIdx !== -1
      ? ownedIdx
      : 0;

    setFocusedCarIndex(defaultFocus);
    simStateRef.current.focusedIndex = defaultFocus;

    // Build Pre-Race Grid Showcase Order (cycle between cars on grid -> finish on defaultFocus)
    const runPreRaceIntro = !simStateRef.current.isReplay && !isJoiningLive;
    const tourOrderRaw = [0, 1, 2, 3, defaultFocus];
    const tourIndices = Array.from(new Set(tourOrderRaw.filter((i) => i >= 0 && i < carsList.length)));
    if (tourIndices.length === 0) tourIndices.push(0);

    let preRaceTimer = runPreRaceIntro && !scheduledWaitActive ? 0 : scheduledWaitActive ? 0 : 99;
    let preRaceActive = runPreRaceIntro && !scheduledWaitActive;
    let lastPreRacePhase = "";
    let envClock = 0;

    const formatWaitClock = (secs: number) => {
      const s = Math.max(0, Math.floor(secs));
      const m = Math.floor(s / 60);
      const rem = s % 60;
      return `${String(m).padStart(2, "0")}:${String(rem).padStart(2, "0")}`;
    };

    const triggerStage = (
      phase: "scheduled_wait" | "tour" | "red_1" | "red_2" | "red_3" | "amber" | "go" | "racing",
      spotlightIdx: number,
      countdownText: string
    ) => {
      const key = `${phase}-${spotlightIdx}-${countdownText}`;
      if (key === lastPreRacePhase) return;
      lastPreRacePhase = key;
      setPreRaceStage({ phase, spotlightIndex: spotlightIdx, countdownText });

      if (phase === "scheduled_wait" || phase === "tour") {
        trackEnv.setGantryLights("ready");
        race3DAudio.pause();
      } else if (phase === "red_1" || phase === "red_2" || phase === "red_3" || phase === "amber") {
        trackEnv.setGantryLights(phase);
        race3DAudio.pause();
        race3DAudio.triggerCountdownBeep(false);
      } else if (phase === "go") {
        trackEnv.setGantryLights("go");
        race3DAudio.triggerCountdownBeep(true);
        if (!simStateRef.current.isPaused && !getAudioSettings().sfxMuted) {
          race3DAudio.resume();
        }
      } else if (phase === "racing") {
        trackEnv.setGantryLights("go");
        if (!simStateRef.current.isPaused && !hasSettledRef.current && !getAudioSettings().sfxMuted) {
          race3DAudio.resume();
        }
      }
    };

    skipPreRaceRef.current = () => {
      if (scheduledWaitActive) return;
      preRaceActive = false;
      preRaceTimer = 99;
      trackEnv.setGantryLights("go");
      triggerStage("racing", defaultFocus, "");
    };

    if (scheduledWaitActive && initialSched) {
      triggerStage("scheduled_wait", defaultFocus, formatWaitClock(initialSched.startsInSeconds));
    } else if (runPreRaceIntro) {
      triggerStage("tour", tourIndices[0], "STARTING GRID");
    } else {
      trackEnv.setGantryLights("go");
      triggerStage("racing", defaultFocus, "");
    }

    // Pre-allocated math helpers outside the loop (Zero GC allocations)
    const _pt = new THREE.Vector3();
    const _carForward = new THREE.Vector3();
    const _tangent = new THREE.Vector3();
    const _rightVec = new THREE.Vector3();
    const _trackSideAnchor = new THREE.Vector3();
    const _desiredCamPos = new THREE.Vector3();
    const _lookTarget = new THREE.Vector3();
    let lastCinematicCut = -1;
    let lastTrackSideAnchorSet = false;

    // 5. High-FPS Animation Loop (adaptive yield only if frame render time spikes in software GL)
    let animFrameId = 0;
    let isDisposed = false;
    let lastTime = performance.now();
    let leaderboardCounter = -1; // Force immediate first-frame leaderboard hydration

    function animate() {
      if (isDisposed) return;

      const frameStart = performance.now();
      const delta = Math.min((frameStart - lastTime) / 1000, 0.1);
      lastTime = frameStart;

      const sim = simStateRef.current;
      envClock += delta;
      trackEnv.updateEnvironment(envClock, camera.position);

      if (scheduledWaitActive) {
        const curSched = liveRaceEventRef.current;
        if (!curSched || curSched.status === "live" || curSched.startsInSeconds <= 0) {
          scheduledWaitActive = false;
          preRaceActive = true;
          preRaceTimer = 0;
          triggerStage("tour", tourIndices[0], "STARTING GRID");
        } else {
          triggerStage("scheduled_wait", sim.focusedIndex, formatWaitClock(curSched.startsInSeconds));
        }
      } else if (!sim.isPaused) {
        const dtScaled = delta * sim.speedMultiplier;

        if (preRaceActive) {
          preRaceTimer += delta;
          const tourDuration = 4.6;
          if (preRaceTimer < tourDuration) {
            const slotIdx = Math.min(
              tourIndices.length - 1,
              Math.floor((preRaceTimer / tourDuration) * tourIndices.length)
            );
            triggerStage("tour", tourIndices[slotIdx], "STARTING GRID");
          } else if (preRaceTimer < 5.5) {
            triggerStage("red_1", defaultFocus, "READY");
          } else if (preRaceTimer < 6.4) {
            triggerStage("red_2", defaultFocus, "3");
          } else if (preRaceTimer < 7.3) {
            triggerStage("red_3", defaultFocus, "2");
          } else if (preRaceTimer < 8.1) {
            triggerStage("amber", defaultFocus, "1");
          } else if (preRaceTimer < 9.2) {
            triggerStage("go", defaultFocus, "GO!");
            // Release cars immediately on GO!
            sim.elapsedTime += dtScaled;
            stepRaceFieldPhysics3D(
              sim.cars,
              {
                curve,
                trackLengthMeters: trackLength,
                trackWidth: activeTrackConfig.width,
                barrierOffset,
                totalLaps,
                carHalfWidth: 1.28
              },
              dtScaled,
              sim.elapsedTime,
              (_car, idx) => {
                if (idx === sim.focusedIndex) {
                  race3DAudio.triggerLapFanfare();
                }
              },
              (car, _idx, worldPos) => {
                car.group.position.copy(worldPos);
                car.group.rotation.set(0, car.headingYaw, car.rollAngle);
                car.sparkMesh.visible = false;
                if (car.group.frontLeftWheel) car.group.frontLeftWheel.rotation.x = car.wheelRotation;
                if (car.group.frontRightWheel) car.group.frontRightWheel.rotation.x = car.wheelRotation;
                if (car.group.rearLeftWheel) car.group.rearLeftWheel.rotation.x = car.wheelRotation;
                if (car.group.rearRightWheel) car.group.rearRightWheel.rotation.x = car.wheelRotation;
              }
            );
          } else {
            preRaceActive = false;
            triggerStage("racing", defaultFocus, "");
          }
        } else {
          sim.elapsedTime += dtScaled;

          // 3D Physics Step: longitudinal velocity, corner centrifugal force, guardrail collision rebound,
          // zero car-to-car collisions & dynamic passing
          stepRaceFieldPhysics3D(
            sim.cars,
            {
              curve,
              trackLengthMeters: trackLength,
              trackWidth: activeTrackConfig.width,
              barrierOffset,
              totalLaps,
              carHalfWidth: 1.28
            },
            dtScaled,
            sim.elapsedTime,
            (_car, idx) => {
              if (idx === sim.focusedIndex) {
                race3DAudio.triggerLapFanfare();
              }
            },
            (car, _idx, worldPos) => {
              car.group.position.copy(worldPos);
              car.group.rotation.set(0, car.headingYaw, car.rollAngle);

              if (car.wallImpactTimer > 0 && car.wallImpactSide !== 0) {
                car.sparkMesh.visible = true;
                car.sparkMesh.position.set(car.wallImpactSide * 1.12, 0.46, 0.25);
                car.sparkMesh.rotation.y = sim.elapsedTime * 18;
              } else {
                car.sparkMesh.visible = false;
              }

              if (car.group.frontLeftWheel) car.group.frontLeftWheel.rotation.x = car.wheelRotation;
              if (car.group.frontRightWheel) car.group.frontRightWheel.rotation.x = car.wheelRotation;
              if (car.group.rearLeftWheel) car.group.rearLeftWheel.rotation.x = car.wheelRotation;
              if (car.group.rearRightWheel) car.group.rearRightWheel.rotation.x = car.wheelRotation;
            }
          );

          // Check every car for crossing the finish line (record exact finishing order & elapsed time)
          const finishLineMetersCheck = trackLength * totalLaps;
          for (let cIdx = 0; cIdx < sim.cars.length; cIdx++) {
            const c = sim.cars[cIdx];
            if (!c.finished && c.totalDistance >= finishLineMetersCheck) {
              c.finished = true;
              c.finishTime = sim.elapsedTime;
              finishOrderCounter += 1;
              c.finishOrder = finishOrderCounter;
              if (finishOrderCounter === 1) {
                firstFinisherTime = sim.elapsedTime;
                race3DAudio.triggerLapFanfare();
              } else if (c.isPlayer || cIdx === sim.focusedIndex) {
                race3DAudio.triggerLapFanfare();
              }
            }
          }
        }

        // Real-time Web Audio feedback ONLY once GO! triggers and before finish settlement
        const enginesLive = (!preRaceActive || preRaceTimer >= 8.1) && !hasSettledRef.current;
        const activeFocused = sim.cars[sim.focusedIndex] || sim.cars[0];
        if (enginesLive && activeFocused) {
          const effectiveAudioCam = sim.isCinematic
            ? (Math.floor(sim.elapsedTime / 4.0) % 3 === 1
                ? "cockpit"
                : Math.floor(sim.elapsedTime / 4.0) % 3 === 2
                ? "tv"
                : "chase")
            : sim.cameraMode === "trackside"
            ? "tv"
            : sim.cameraMode;
          race3DAudio.updateRaceTelemetry({
            speedMph: activeFocused.speedMph,
            progress: activeFocused.normalizedProgress,
            lap: activeFocused.lap,
            engineType: roster[activeFocused.rosterIndex]?.vehicle?.engineType,
            manufacturer: roster[activeFocused.rosterIndex]?.vehicle?.manufacturer,
            model: roster[activeFocused.rosterIndex]?.vehicle?.model,
            cameraMode: effectiveAudioCam as any,
            driverName: roster[activeFocused.rosterIndex]?.driver
          });
          if (activeFocused.wallImpactTimer > 0.16 && Math.random() < 0.25) {
            race3DAudio.triggerGuardrailScrape();
          }
        }
      }

      // 6. Camera Views (Pre-Race Grid Tour + Gantry Countdown + In-Race Views)
      const targetCar = sim.cars[sim.focusedIndex] || sim.cars[0];
      if (preRaceActive && preRaceTimer < 8.1) {
        if (preRaceTimer < 4.6) {
          const tourSlot = Math.min(
            tourIndices.length - 1,
            Math.floor((preRaceTimer / 4.6) * tourIndices.length)
          );
          const spotlightIdx = tourIndices[tourSlot];
          const spotCar = sim.cars[spotlightIdx] || targetCar;
          if (spotCar && spotCar.group) {
            const spotPos = spotCar.group.position;
            _carForward.set(Math.sin(spotCar.headingYaw), 0, Math.cos(spotCar.headingYaw)).normalize();
            _rightVec.set(-_carForward.z, 0, _carForward.x).normalize();
            const sweep = (preRaceTimer * 0.65) % 1;
            const sideSign = tourSlot % 2 === 0 ? 1 : -1;
            _desiredCamPos
              .copy(spotPos)
              .addScaledVector(_carForward, 6.2 - sweep * 1.4)
              .addScaledVector(_rightVec, sideSign * (3.6 + sweep * 1.1));
            _desiredCamPos.y = 2.0 + sweep * 0.35;
            camera.position.lerp(_desiredCamPos, 0.14);
            _lookTarget.copy(spotPos);
            _lookTarget.y += 0.9;
            camera.lookAt(_lookTarget);
          }
        } else if (targetCar && targetCar.group) {
          // Lock right behind your racer or the car you bet on facing the 3D Start Gantry lights!
          const carPos = targetCar.group.position;
          _carForward.set(Math.sin(targetCar.headingYaw), 0, Math.cos(targetCar.headingYaw)).normalize();
          _desiredCamPos.copy(carPos).addScaledVector(_carForward, -9.2);
          _desiredCamPos.y += 3.2;
          camera.position.lerp(_desiredCamPos, 0.12);
          _lookTarget.copy(carPos).addScaledVector(_carForward, 18);
          _lookTarget.y += 3.2;
          camera.lookAt(_lookTarget);
        }
      } else if (targetCar && targetCar.group) {
        const carPos = targetCar.group.position;
        _carForward.set(Math.sin(targetCar.headingYaw), 0, Math.cos(targetCar.headingYaw)).normalize();

        if (sim.isReplay) {
          // Dynamic Cinematic Replay: cuts between dynamic angles every 4.2 seconds
          const replayAngle = Math.floor(sim.elapsedTime / 4.2) % 5;
          if (replayAngle === 0) {
            _desiredCamPos.copy(carPos).addScaledVector(_carForward, -4.5);
            _desiredCamPos.x += 1.6;
            _desiredCamPos.y += 0.45;
            camera.position.lerp(_desiredCamPos, 0.15);
            _lookTarget.copy(carPos).addScaledVector(_carForward, 15);
            camera.lookAt(_lookTarget);
          } else if (replayAngle === 1) {
            curve.getPointAt((targetCar.normalizedProgress + 0.05) % 1.0, _pt);
            _pt.y += 1.8;
            camera.position.lerp(_pt, 0.08);
            camera.lookAt(carPos);
          } else if (replayAngle === 2) {
            _desiredCamPos.copy(carPos).addScaledVector(_carForward, 6.8);
            _desiredCamPos.x -= 1.2;
            _desiredCamPos.y += 1.4;
            camera.position.lerp(_desiredCamPos, 0.12);
            camera.lookAt(carPos);
          } else if (replayAngle === 3) {
            _desiredCamPos.copy(carPos).addScaledVector(_carForward, -14);
            _desiredCamPos.x += 10;
            _desiredCamPos.y += 14;
            camera.position.lerp(_desiredCamPos, 0.07);
            _lookTarget.copy(carPos);
            _lookTarget.y += 1;
            camera.lookAt(_lookTarget);
          } else {
            _desiredCamPos.copy(carPos).addScaledVector(_carForward, -7.5);
            _desiredCamPos.x -= 2.8;
            _desiredCamPos.y += 2.2;
            camera.position.lerp(_desiredCamPos, 0.14);
            _lookTarget.copy(carPos).addScaledVector(_carForward, 8);
            camera.lookAt(_lookTarget);
          }
        } else if (sim.isCinematic) {
          // Cinematic Mode: dynamically cycles between Chase -> Hood -> Track-Side every 4.0s
          const cutIndex = Math.floor(sim.elapsedTime / 4.0) % 3;
          if (cutIndex !== lastCinematicCut) {
            lastCinematicCut = cutIndex;
            const cutLabel = cutIndex === 0 ? "CHASE" : cutIndex === 1 ? "HOOD" : "TRACK-SIDE";
            setActiveCinematicAngle(cutLabel);

            if (cutIndex === 2) {
              // Anchor roadside tripod ahead of the car so the vehicle blasts past the lens
              const aheadProgress = (targetCar.normalizedProgress + 0.036) % 1.0;
              curve.getPointAt(aheadProgress, _trackSideAnchor);
              curve.getTangentAt(aheadProgress, _tangent);
              _tangent.y = 0;
              if (_tangent.lengthSq() < 1e-6) _tangent.set(0, 0, 1);
              else _tangent.normalize();
              _rightVec.set(-_tangent.z, 0, _tangent.x).normalize();
              const sideSign = targetCar.lateralOffset >= 0 ? 1 : -1;
              _trackSideAnchor.addScaledVector(_rightVec, sideSign * (activeTrackConfig.width * 0.56));
              _trackSideAnchor.y += 2.6;
              camera.position.copy(_trackSideAnchor);
              lastTrackSideAnchorSet = true;
            }
          }

          if (cutIndex === 0) {
            // Dynamic low-slung chase camera
            _desiredCamPos.copy(carPos).addScaledVector(_carForward, -8.2);
            _desiredCamPos.y += 2.85;
            camera.position.lerp(_desiredCamPos, 0.14);
            _lookTarget.copy(carPos).addScaledVector(_carForward, 10);
            _lookTarget.y += 1.05;
            camera.lookAt(_lookTarget);
          } else if (cutIndex === 1) {
            // Hood-mounted POV looking down the painted hood into apexes
            _desiredCamPos.copy(carPos).addScaledVector(_carForward, 0.78);
            _desiredCamPos.y += 1.24;
            camera.position.copy(_desiredCamPos);
            _lookTarget.copy(carPos).addScaledVector(_carForward, 32);
            _lookTarget.y += 0.85;
            camera.lookAt(_lookTarget);
          } else {
            // Stationary Track-Side tripod panning continuously onto the approaching & passing car
            if (!lastTrackSideAnchorSet) {
              camera.position.copy(carPos).addScaledVector(_carForward, 24);
              camera.position.y += 2.6;
              lastTrackSideAnchorSet = true;
            } else {
              camera.position.lerp(_trackSideAnchor, 0.04);
            }
            _lookTarget.copy(carPos);
            _lookTarget.y += 0.85;
            camera.lookAt(_lookTarget);
          }
        } else if (sim.cameraMode === "chase") {
          lastCinematicCut = -1;
          _desiredCamPos.copy(carPos).addScaledVector(_carForward, -9.5);
          _desiredCamPos.y += 3.8;
          camera.position.lerp(_desiredCamPos, 0.12);
          _lookTarget.copy(carPos);
          _lookTarget.y += 1.2;
          camera.lookAt(_lookTarget);
        } else if (sim.cameraMode === "trackside") {
          lastCinematicCut = -1;
          const aheadProgress = (targetCar.normalizedProgress + 0.035) % 1.0;
          curve.getPointAt(aheadProgress, _pt);
          curve.getTangentAt(aheadProgress, _tangent);
          _tangent.y = 0;
          if (_tangent.lengthSq() < 1e-6) _tangent.set(0, 0, 1);
          else _tangent.normalize();
          _rightVec.set(-_tangent.z, 0, _tangent.x).normalize();
          _pt.addScaledVector(_rightVec, activeTrackConfig.width * 0.54);
          _pt.y += 2.8;
          camera.position.lerp(_pt, 0.06);
          _lookTarget.copy(carPos);
          _lookTarget.y += 0.9;
          camera.lookAt(_lookTarget);
        } else if (sim.cameraMode === "drone") {
          lastCinematicCut = -1;
          _desiredCamPos.copy(carPos).addScaledVector(_carForward, -18);
          _desiredCamPos.y += 16;
          camera.position.lerp(_desiredCamPos, 0.08);
          camera.lookAt(carPos);
        } else if (sim.cameraMode === "tv") {
          lastCinematicCut = -1;
          curve.getPointAt((targetCar.normalizedProgress + 0.04) % 1.0, _pt);
          _pt.y += 12;
          camera.position.lerp(_pt, 0.05);
          camera.lookAt(carPos);
        } else if (sim.cameraMode === "cockpit") {
          lastCinematicCut = -1;
          _desiredCamPos.copy(carPos).addScaledVector(_carForward, 0.8);
          _desiredCamPos.y += 1.22;
          camera.position.copy(_desiredCamPos);
          _lookTarget.copy(carPos).addScaledVector(_carForward, 32);
          _lookTarget.y += 0.85;
          camera.lookAt(_lookTarget);
        } else {
          lastCinematicCut = -1;
          const orbitAngle = sim.elapsedTime * 0.4;
          camera.position.set(
            carPos.x + Math.sin(orbitAngle) * 14,
            carPos.y + 6,
            carPos.z + Math.cos(orbitAngle) * 14
          );
          _lookTarget.copy(carPos);
          _lookTarget.y += 1.2;
          camera.lookAt(_lookTarget);
        }
      }

      // Render 3D Frame
      renderer.render(scene, camera);

      // Periodically update UI Leaderboard, Clock & Finish Settlement (throttled to ~6Hz)
      leaderboardCounter++;
      if (leaderboardCounter % 10 === 0) {
        setRaceTimeSeconds(Math.floor(sim.elapsedTime));

        // Sort finished cars first by exact finish order, then unfinished racers by continuous distance
        const sorted = [...sim.cars].sort((a, b) => {
          if (a.finished && b.finished) {
            return (a.finishOrder ?? 999) - (b.finishOrder ?? 999);
          }
          if (a.finished) return -1;
          if (b.finished) return 1;
          return b.totalDistance - a.totalDistance;
        });

        // Update currentRank & overhead 3D place marker sprite ONLY when rank changes
        sorted.forEach((carItem, rankIdx) => {
          const nextRank = rankIdx + 1;
          carItem.currentRank = nextRank;
          if (carItem.lastSpriteRank !== nextRank) {
            carItem.lastSpriteRank = nextRank;
            carItem.rankSprite.material = carItem.isPlayer
              ? playerRankMats[nextRank - 1]
              : standardRankMats[nextRank - 1];
          }
        });

        const leaderDist = sorted[0]?.totalDistance || 0;
        const finishedCount = sim.cars.filter((c) => c.finished).length;
        const firstFinishedCar = sorted.find((c) => c.finished && c.finishOrder === 1);
        const firstLeaderName = firstFinishedCar ? roster[firstFinishedCar.rosterIndex]?.driver || null : null;

        setFinishProgress({
          finishedCount,
          totalCount: sim.cars.length,
          leaderName: firstLeaderName
        });

        const board = sorted.map((carItem, rankIdx) => {
          const item = roster[carItem.rosterIndex];
          const gapMeters = Math.max(0, leaderDist - carItem.totalDistance);
          const speedMps = Math.max(1, carItem.speedMph * 0.44704);
          const gapSec =
            carItem.finished && firstFinisherTime !== null && carItem.finishTime !== undefined
              ? Math.max(0, carItem.finishTime - firstFinisherTime)
              : gapMeters / speedMps;
          const gapStr =
            rankIdx === 0
              ? carItem.finished
                ? "WINNER"
                : "LEADER"
              : `+${gapSec.toFixed(2)}s`;

          return {
            id: item.id,
            rank: rankIdx + 1,
            driver: item.driver,
            model: `${item.vehicle.manufacturer || ""} ${item.vehicle.model || ""}`.trim(),
            tokenId: item.tokenId ?? item.vehicle?.tokenId,
            ownerAddress: item.ownerAddress,
            isPlayerOwned: item.isPlayerOwned,
            color: item.color,
            isPlayer: item.isPlayer,
            speedMph: Math.round(carItem.speedMph),
            progress: carItem.normalizedProgress,
            lateralOffset: carItem.lateralOffset,
            totalDistance: carItem.totalDistance,
            lap: carItem.lap,
            gapString: gapStr,
            wallScraping: carItem.wallImpactTimer > 0
          };
        });

        setLiveLeaderboard(board);
        if (sorted[0]) setCurrentLap(sorted[0].lap);

        if (onTelemetryUpdateRef.current) {
          const tracked = sorted.find((c) => c.isPlayer) || sorted[0];
          const spd = tracked ? tracked.speedMph : 0;
          const prevSpd = prevTelemetrySpeedRef.current;
          prevTelemetrySpeedRef.current = spd;
          const gearBreaks = [0, 38, 74, 112, 152, 188, 225];
          let gear = 1;
          for (let g = 1; g < gearBreaks.length; g++) {
            if (spd >= gearBreaks[g]) gear = Math.min(6, g + 1);
          }
          const lo = gearBreaks[gear - 1] ?? 0;
          const hi = gearBreaks[gear] ?? 240;
          const frac = Math.max(0.1, Math.min(1, (spd - lo) / Math.max(20, hi - lo)));
          const rpm = Math.max(1200, Math.min(8850, Math.round(2550 + frac * 5900)));
          onTelemetryUpdateRef.current({
            speedMph: spd,
            rpm,
            gear,
            isThrottle: spd >= prevSpd - 0.5 && !sim.isPaused,
            isBrake: spd < prevSpd - 1.4 && !sim.isPaused,
            isNos: spd > 186 && !sim.isPaused,
            isRunning: !sim.isPaused && !hasSettledRef.current
          });
        }

        // Wait until EVERY car crosses the finish line (with safety timeout / manual skip) before showing results
        const allFinished = sim.cars.length > 0 && finishedCount === sim.cars.length;
        const safetyTimeoutElapsed =
          firstFinisherTime !== null && sim.elapsedTime - firstFinisherTime >= 24;
        if ((allFinished || forceShowResultsRef.current || safetyTimeoutElapsed) && !hasSettledRef.current) {
          hasSettledRef.current = true;
          sim.isPaused = true;
          race3DAudio.pause();
          setIsPaused(true);

          const finalStandings: RaceResultEntry[] = board.map((b) => ({
            rank: b.rank,
            id: b.id,
            driver: b.driver,
            model: b.model,
            tokenId: b.tokenId,
            ownerAddress: b.ownerAddress,
            isPlayerOwned: b.isPlayerOwned,
            color: b.color,
            isPlayer: b.isPlayer,
            speedMph: b.speedMph,
            gapString: b.gapString,
            totalDistance: b.totalDistance
          }));

          const summary = settleRaceResultsRef.current({
            raceId: effectiveRaceId,
            trackName: activeTrackConfig.name,
            standings: finalStandings,
            isSpectatorOnly: Boolean(spectateMode),
            challengeId,
            poolCredits: raceEvent?.poolCredits,
            poolCrystals: raceEvent?.poolCrystals
          });
          race3DAudio.triggerLapFanfare();
          if (onRaceCompleteRef.current) {
            race3DAudio.stop();
            synthMusic.setRaceMode(false);
            ambientRacingAudio.setRaceDucking(false);
            onRaceCompleteRef.current(summary);
          } else {
            setSettlementSummary(summary);
          }
        }
      }

      const frameCostMs = performance.now() - frameStart;
      if (isSoftwareGl && frameCostMs > 45) {
        animFrameId = window.setTimeout(() => {
          if (!isDisposed) animFrameId = requestAnimationFrame(animate);
        }, 12);
      } else {
        animFrameId = requestAnimationFrame(animate);
      }
    }

    animate();

    // Window Resize Handling
    const handleResize = () => {
      if (!canvasMountRef.current) return;
      const w = canvasMountRef.current.clientWidth || 800;
      const h = Math.max(540, Math.min(window.innerHeight * 0.82, 850));
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener("resize", handleResize);

    return () => {
      isDisposed = true;
      cancelAnimationFrame(animFrameId);
      clearTimeout(animFrameId);
      window.removeEventListener("resize", handleResize);
      spriteDisposables.forEach((d) => d.dispose());
      envRT.dispose();
      scene.environment = null;
      trackEnv.cleanup();
      renderer.dispose();
      race3DAudio.stop();
    };

  }, [selectedTrackId, playerCar, raceEvent?.id, spectateMode, raceRunNonce]);

  // Telemetry values for Cockpit HUD (Main Player if racing, otherwise Focused Driver)
  const focusedRosterId = rosterRef.current[focusedCarIndex]?.id;
  const playerEntry = liveLeaderboard.find(item => item.isPlayer) || liveLeaderboard.find(item => item.id === focusedRosterId) || liveLeaderboard[0];
  const playerRank = playerEntry?.rank || 1;
  const playerSpeedMph = playerEntry?.speedMph || 168;
  const playerGap = playerEntry?.gapString || "LEADER";
  const playerWallScraping = Boolean(playerEntry?.wallScraping);

  return (
    <div className="relative w-full rounded-2xl overflow-hidden border border-cyan-500/30 bg-black shadow-2xl select-none" id="grand-prix-3d-root">
      
      {/* WebGL 3D Canvas Viewport */}
      <div
        ref={containerRef}
        className="relative w-full h-[490px] sm:h-[580px] md:h-[660px] lg:h-[760px] bg-slate-950 overflow-hidden cursor-pointer"
      >
        <div ref={canvasMountRef} className="w-full h-full" />

        {/* Non-blocking Scheduled Wait OR Pre-Race Grid Tour & Gantry Light Countdown HUD */}
        {preRaceStage.phase !== "racing" && (() => {
          const spotlightItem = rosterRef.current[preRaceStage.spotlightIndex] || rosterRef.current[0];
          const isBetTarget = currentRaceBets.some(
            (b) =>
              b.racerId === spotlightItem?.id ||
              b.racerDriver === spotlightItem?.driver ||
              (b.vehicleTokenId && spotlightItem?.tokenId === b.vehicleTokenId)
          );
          const isScheduledWait = preRaceStage.phase === "scheduled_wait";
          const isGantryPhase = !isScheduledWait && preRaceStage.phase !== "tour";

          return (
            <div className="absolute inset-0 z-30 pointer-events-none flex flex-col justify-between p-4 sm:p-6">
              {/* Top center scheduled start hold OR gantry light countdown banner */}
              <div className="flex flex-col items-center gap-2 pt-12 sm:pt-2">
                {isScheduledWait ? (
                  <div className="pointer-events-auto bg-slate-950/92 border border-amber-400/50 rounded-2xl px-6 py-4 text-center shadow-2xl max-w-md space-y-1.5">
                    <div className="text-[10px] font-mono font-black uppercase tracking-widest text-amber-300">
                      STARTING GRID PADDOCK · SCHEDULED START {liveRaceEvent?.scheduledTimeLabel || raceEvent?.scheduledTimeLabel || ""}
                    </div>
                    <div className="text-3xl sm:text-4xl font-black italic font-mono tracking-wider text-white tabular-nums">
                      T-MINUS {preRaceStage.countdownText}
                    </div>
                    <p className="text-xs font-mono text-slate-300">
                      All 10 cars are staged on the starting grid. Lights trigger automatically at start time.
                    </p>
                    {onReturnToLobby && (
                      <div className="pt-1">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            race3DAudio.stop();
                            onReturnToLobby();
                          }}
                          className="px-3.5 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 text-[11px] font-mono font-bold text-slate-200 hover:text-white cursor-pointer transition-colors"
                        >
                          ← Return to Race Lobby (Slot Stays Reserved)
                        </button>
                      </div>
                    )}
                  </div>
                ) : isGantryPhase ? (
                  <div className="bg-slate-950/90 border border-white/20 rounded-2xl px-6 py-3 text-center shadow-2xl">
                    <div className="flex items-center justify-center gap-2.5 mb-1.5">
                      {[1, 2, 3].map((idx) => {
                        const lit =
                          (idx === 1 &&
                            (preRaceStage.phase === "red_1" ||
                              preRaceStage.phase === "red_2" ||
                              preRaceStage.phase === "red_3" ||
                              preRaceStage.phase === "amber")) ||
                          (idx === 2 &&
                            (preRaceStage.phase === "red_2" ||
                              preRaceStage.phase === "red_3" ||
                              preRaceStage.phase === "amber")) ||
                          (idx === 3 && (preRaceStage.phase === "red_3" || preRaceStage.phase === "amber"));
                        return (
                          <span
                            key={idx}
                            className={`w-4 h-4 rounded-full border ${
                              preRaceStage.phase === "go"
                                ? "bg-emerald-400 border-emerald-200 shadow-[0_0_16px_#22c55e]"
                                : lit
                                ? "bg-red-500 border-red-300 shadow-[0_0_16px_#ef4444]"
                                : "bg-slate-800 border-slate-700"
                            }`}
                          />
                        );
                      })}
                      <span
                        className={`w-4 h-4 rounded-full border ${
                          preRaceStage.phase === "go"
                            ? "bg-emerald-400 border-emerald-200 shadow-[0_0_16px_#22c55e]"
                            : preRaceStage.phase === "amber"
                            ? "bg-amber-400 border-amber-200 shadow-[0_0_16px_#f59e0b]"
                            : "bg-slate-800 border-slate-700"
                        }`}
                      />
                    </div>
                    <div
                      className={`text-2xl sm:text-3xl font-black italic font-mono tracking-wider ${
                        preRaceStage.phase === "go"
                          ? "text-emerald-400"
                          : preRaceStage.phase === "amber"
                          ? "text-amber-300"
                          : "text-white"
                      }`}
                    >
                      {preRaceStage.countdownText}
                    </div>
                  </div>
                ) : (
                  <div className="bg-slate-950/85 border border-cyan-500/40 rounded-xl px-4 py-1.5 text-center shadow-xl">
                    <span className="text-[11px] font-mono font-black uppercase tracking-widest text-cyan-300">
                      STARTING GRID PRESENTATION · {activeTrackConfig.name.toUpperCase()}
                    </span>
                  </div>
                )}
              </div>

              {/* Bottom sleek lower-third driver/vehicle card + Skip button (only during live start intro) */}
              <div className="flex flex-wrap items-end justify-between gap-3 pb-16 sm:pb-16">
                {spotlightItem && (
                  <div className="bg-slate-950/92 border border-white/15 rounded-2xl px-4 py-3 shadow-2xl max-w-md space-y-1">
                    <div className="flex items-center gap-2 text-[10px] font-mono font-bold uppercase tracking-wider">
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: spotlightItem.color }}
                      />
                      <span className="text-slate-400">
                        GRID P{preRaceStage.spotlightIndex + 1}
                      </span>
                      {spotlightItem.isPlayer && (
                        <span className="text-cyan-300 font-black">· YOUR RACER</span>
                      )}
                      {isBetTarget && (
                        <span className="text-amber-300 font-black">· YOUR ACTIVE BET</span>
                      )}
                      {!spotlightItem.isPlayer && spotlightItem.isPlayerOwned && !isBetTarget && (
                        <span className="text-emerald-300 font-black">· OWNED NFT</span>
                      )}
                    </div>
                    <div className="text-base sm:text-lg font-black italic text-white">
                      {spotlightItem.driver}
                    </div>
                    <div className="text-xs font-mono text-slate-300">
                      {spotlightItem.vehicle?.manufacturer} {spotlightItem.vehicle?.model}
                      {spotlightItem.tokenId ? ` #${spotlightItem.tokenId}` : ""}
                      <span className="text-slate-600 mx-1.5">·</span>
                      <span className="text-cyan-300 font-bold">{spotlightItem.cpr} CPR</span>
                    </div>
                  </div>
                )}

                {!isScheduledWait && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      skipPreRaceRef.current();
                    }}
                    className="pointer-events-auto px-4 py-2 rounded-xl bg-slate-950/90 hover:bg-white/15 border border-white/25 text-xs font-mono font-bold text-white uppercase tracking-wider shadow-xl cursor-pointer transition-colors"
                  >
                    Skip Grid Intro →
                  </button>
                )}
              </div>
            </div>
          );
        })()}

        {/* ======================================================== */}
        {/* TOP BAR: CLEAN SINGLE-ROW ON MOBILE, RICH CLUSTER ON DESKTOP */}
        {/* ======================================================== */}
        <div className="absolute top-2.5 inset-x-2.5 sm:top-3.5 sm:inset-x-3.5 z-20 flex items-start justify-between gap-2 pointer-events-none">
          {/* Left Side: Exit + Single-Line Race Status + Desktop Quick Toggles */}
          <div className="flex items-center gap-1.5 sm:gap-2.5 flex-wrap min-w-0">
            {onReturnToLobby && (
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  race3DAudio.stop();
                  onReturnToLobby();
                }}
                className="min-h-[38px] px-2.5 sm:px-3.5 py-1.5 sm:py-2 rounded-xl bg-red-950/95 hover:bg-red-900 border border-red-500/60 hover:border-red-400 text-white font-mono text-xs font-black uppercase tracking-wider flex items-center gap-1.5 shadow-lg cursor-pointer transition-all active:scale-95 pointer-events-auto whitespace-nowrap shrink-0"
                title="Exit Race View and Return to Lobby"
              >
                <LogOut className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-red-400" />
                <span className="sm:hidden">EXIT</span>
                <span className="hidden sm:inline">EXIT RACE</span>
              </button>
            )}

            {/* Minimalist Race Status Strip */}
            <div className="flex items-center gap-2 bg-slate-950/88 px-2.5 sm:px-3.5 min-h-[38px] rounded-xl border border-white/15 text-white font-mono text-xs shadow-lg pointer-events-auto whitespace-nowrap">
              <span className="text-cyan-300 font-black tabular-nums">
                LAP {currentLap}/{totalLaps}
              </span>
              <span className="text-slate-600">·</span>
              <span className="text-amber-400 font-bold tabular-nums">
                {Math.floor(raceTimeSeconds / 60)}:{String(raceTimeSeconds % 60).padStart(2, '0')}
              </span>
              {spectateMode && (
                <span className="hidden sm:inline-flex items-center gap-1 text-purple-300 font-bold text-[11px]">
                  <span className="text-slate-600 mr-1">·</span>
                  <Eye className="w-3 h-3" />
                  <span>LIVE</span>
                </span>
              )}
              <span className="hidden lg:inline text-slate-300 font-bold truncate max-w-[180px]">
                <span className="text-slate-600 mr-2">·</span>
                {raceEvent?.title || activeTrackConfig.name}
              </span>
            </div>

            {/* Active Bets Ticket Indicator (Desktop / Tablet) */}
            {currentRaceBets.length > 0 && (
              <div className="hidden sm:flex items-center gap-1.5 bg-amber-950/90 px-3 min-h-[38px] rounded-xl border border-amber-400/50 text-amber-200 font-mono text-[11px] font-bold shadow-lg pointer-events-auto whitespace-nowrap">
                <Ticket className="w-3.5 h-3.5 text-amber-400" />
                <span>
                  {currentRaceBets.length} BET{currentRaceBets.length > 1 ? "S" : ""}: {currentRaceBets.map(b => b.racerDriver.split(" ")[0]).join(", ")}
                </span>
              </div>
            )}

            {/* Cinematic Mode HUD Quick Toggle (Desktop / Tablet; also available inside Mobile Camera Sheet) */}
            <button
              type="button"
              id="hud-btn-cinematic-mode"
              onClick={(e) => {
                e.stopPropagation();
                setIsReplayMode(false);
                setIsCinematicMode((prev) => !prev);
              }}
              className={`hidden md:flex px-3 min-h-[38px] rounded-xl border font-mono text-xs font-black uppercase tracking-wider items-center gap-1.5 cursor-pointer transition-all pointer-events-auto whitespace-nowrap shrink-0 ${
                isCinematicMode
                  ? "bg-gradient-to-r from-cyan-500 to-purple-600 border-cyan-300 text-black shadow-[0_0_18px_rgba(0,240,255,0.45)]"
                  : "bg-slate-950/90 border-white/15 text-slate-200 hover:border-cyan-400/60 hover:text-cyan-300"
              }`}
              title="Toggle Cinematic Mode (dynamically switches between Hood, Chase, and Track-Side cameras)"
            >
              <Film className={`w-3.5 h-3.5 ${isCinematicMode ? "text-black" : "text-cyan-400"}`} />
              <span>{isCinematicMode ? `CINEMATIC: ${activeCinematicAngle}` : "CINEMATIC"}</span>
            </button>

            {/* Audio Mute / Unmute Button (Desktop inline position) */}
            <button
              onClick={(e) => {
                e.stopPropagation();
                toggleAudio();
              }}
              className={`hidden sm:flex min-w-[38px] min-h-[38px] p-2 rounded-xl border font-mono text-xs font-bold transition-all items-center justify-center cursor-pointer pointer-events-auto shrink-0 ${
                isAudioMuted
                  ? "bg-rose-950/90 border-rose-500/60 text-rose-300 hover:bg-rose-900"
                  : "bg-cyan-950/90 border-cyan-400/60 text-cyan-300 hover:bg-cyan-900"
              }`}
              title={isAudioMuted ? "Unmute 3D Audio" : "Mute 3D Audio"}
              aria-label={isAudioMuted ? "Unmute 3D Audio" : "Mute 3D Audio"}
            >
              {isAudioMuted ? <VolumeX className="w-4 h-4 text-rose-400" /> : <Volume2 className="w-4 h-4 text-cyan-400" />}
            </button>
          </div>

          {/* Right Side: Mobile Audio + Static Collapsed Leaderboard Toggle & Popout Drawer */}
          <div className="relative flex items-center gap-1.5 shrink-0 pointer-events-auto">
            <button
              onClick={(e) => {
                e.stopPropagation();
                toggleAudio();
              }}
              className={`sm:hidden min-w-[38px] min-h-[38px] p-2 rounded-xl border font-mono text-xs font-bold transition-all flex items-center justify-center cursor-pointer shrink-0 ${
                isAudioMuted
                  ? "bg-rose-950/90 border-rose-500/60 text-rose-300"
                  : "bg-cyan-950/90 border-cyan-400/60 text-cyan-300"
              }`}
              title={isAudioMuted ? "Unmute 3D Audio" : "Mute 3D Audio"}
              aria-label={isAudioMuted ? "Unmute 3D Audio" : "Mute 3D Audio"}
            >
              {isAudioMuted ? <VolumeX className="w-4 h-4 text-rose-400" /> : <Volume2 className="w-4 h-4 text-cyan-400" />}
            </button>

            {/* Static Leaderboard Toggle Button (Always visible at top-right; toggles popout below) */}
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setIsLeaderboardOpen((prev) => !prev);
              }}
              className={`min-h-[38px] border rounded-xl px-2.5 sm:px-3.5 py-1.5 flex items-center gap-2 shadow-lg cursor-pointer transition-all whitespace-nowrap shrink-0 ${
                isLeaderboardOpen
                  ? "bg-cyan-950/95 border-cyan-400 text-white"
                  : "bg-slate-950/90 hover:bg-black border-cyan-500/50 hover:border-cyan-400"
              }`}
              title={isLeaderboardOpen ? "Collapse Standings" : "Expand 10-Car Leaderboard"}
              aria-expanded={isLeaderboardOpen}
            >
              <span className={`px-1.5 py-0.5 rounded font-black font-mono text-[11px] tabular-nums ${
                playerRank === 1 ? "bg-amber-400 text-black" :
                playerRank <= 3 ? "bg-cyan-500 text-black" : "bg-white/10 text-white"
              }`}>
                P{playerRank}
              </span>
              <span className="text-[11px] font-mono font-bold text-cyan-300 hidden sm:inline tabular-nums">
                {playerRank === 1 ? "LEADER" : `${playerRank}/10 · ${playerGap}`}
              </span>
              {isLeaderboardOpen ? (
                <ChevronUp className="w-3.5 h-3.5 text-cyan-300" />
              ) : (
                <ChevronDown className="w-3.5 h-3.5 text-cyan-400" />
              )}
            </button>

            {isLeaderboardOpen && (
              <div
                onClick={(e) => e.stopPropagation()}
                className="absolute top-full right-0 mt-2 w-[min(276px,calc(100vw-1.5rem))] max-h-[min(360px,52vh)] overflow-y-auto bg-slate-950/95 border border-cyan-500/45 rounded-2xl p-2.5 sm:p-3 shadow-2xl z-30"
              >
                <div className="flex items-center justify-between border-b border-white/10 pb-2 mb-2">
                  <div className="flex items-center gap-1.5 text-cyan-300 font-mono font-black text-xs uppercase tracking-wider">
                    <Trophy className="w-3.5 h-3.5 text-cyan-400" />
                    <span>10-CAR STANDINGS</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setIsLeaderboardOpen(false)}
                    className="px-2 py-1 rounded bg-white/10 hover:bg-white/20 text-slate-300 hover:text-white text-[10px] font-mono font-bold flex items-center gap-1 cursor-pointer transition-colors"
                    title="Collapse Leaderboard"
                  >
                    <span>HIDE</span>
                    <ChevronUp className="w-3 h-3" />
                  </button>
                </div>

                {/* Roster list ranked 1 to 10 */}
                <div className="space-y-1">
                  {liveLeaderboard.map((item) => {
                    const hasTicketOnRacer = currentRaceBets.some(b => b.racerId === item.id || b.racerDriver === item.driver);
                    return (
                      <div
                        key={item.id}
                        onClick={() => {
                          const rIdx = rosterRef.current.findIndex(r => r.id === item.id);
                          if (rIdx !== -1) setFocusedCarIndex(rIdx);
                        }}
                        className={`p-1.5 rounded-lg flex items-center justify-between gap-1 text-[11px] font-mono cursor-pointer transition-colors ${
                          item.isPlayer
                            ? "bg-cyan-500/25 border border-cyan-400/80 text-white"
                            : hasTicketOnRacer
                            ? "bg-amber-500/20 border border-amber-400/60 text-amber-100"
                            : focusedCarIndex === rosterRef.current.findIndex(r => r.id === item.id)
                            ? "bg-purple-900/60 border border-purple-500/50 text-white"
                            : "hover:bg-white/5 text-slate-300"
                        }`}
                      >
                        <div className="flex items-center gap-2 truncate">
                          <span className={`w-4 h-4 rounded flex items-center justify-center font-bold text-[9px] shrink-0 tabular-nums ${
                            item.rank === 1 ? "bg-amber-400 text-black font-black" :
                            item.rank === 2 ? "bg-slate-300 text-black font-black" :
                            item.rank === 3 ? "bg-amber-700 text-white font-black" :
                            item.rank === 10 ? "bg-rose-950/70 text-rose-300 border border-rose-500/30" :
                            "bg-white/10 text-slate-300"
                          }`}>
                            {item.rank}
                          </span>
                          <span
                            className="w-2 h-2 rounded-full shrink-0"
                            style={{ backgroundColor: item.color }}
                          />
                          <span className="truncate font-bold">{item.driver}</span>
                        </div>

                        <div className="flex items-center gap-2 shrink-0 tabular-nums">
                          <span className="text-[10px] text-slate-400">{item.speedMph}</span>
                          <span className={`text-[10px] font-bold ${item.rank === 1 ? "text-amber-400" : "text-cyan-300"}`}>
                            {item.gapString}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* ======================================================== */}
        {/* CHECKERED FLAG FIELD-FINISHING STATUS BANNER             */}
        {/* ======================================================== */}
        {finishProgress.finishedCount > 0 && !settlementSummary && (
          <div className="absolute top-16 left-1/2 -translate-x-1/2 z-20 pointer-events-auto max-w-[92vw]">
            <div className="bg-slate-950/94 border border-amber-400/60 rounded-xl px-3.5 py-2 shadow-2xl flex flex-wrap items-center justify-center gap-2.5 font-mono text-xs">
              <span className="text-amber-300 font-black uppercase tracking-wider">
                Checkered Flag · {finishProgress.leaderName ? `P1 ${finishProgress.leaderName}` : "Finishing"}
              </span>
              <span className="text-slate-600">·</span>
              <span className="text-cyan-300 font-bold tabular-nums">
                {finishProgress.finishedCount}/{finishProgress.totalCount} Crossed Line
              </span>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  forceShowResultsRef.current = true;
                }}
                className="px-2.5 py-1 rounded-lg bg-amber-400 hover:bg-amber-300 text-black font-black text-[10px] uppercase cursor-pointer transition-colors"
              >
                Show Results
              </button>
            </div>
          </div>
        )}

        {/* ======================================================== */}
        {/* TOP-LEFT (BELOW EXIT BAR): TRACK MINI-MAP WITH PLACE MARKERS */}
        {/* ======================================================== */}
        <div className="absolute top-16 left-3.5 z-20 pointer-events-auto hidden sm:block">
          {isMiniMapOpen ? (
            <div
              onClick={(e) => e.stopPropagation()}
              className="bg-slate-950/92 border border-cyan-500/40 rounded-2xl p-2.5 shadow-2xl w-[186px]"
            >
              <div className="flex items-center justify-between border-b border-white/10 pb-1.5 mb-1.5">
                <div className="flex items-center gap-1.5 text-[10px] font-mono font-bold text-cyan-300 uppercase">
                  <MapPin className="w-3 h-3 text-cyan-400" />
                  <span>TRACK MAP</span>
                </div>
                <button
                  onClick={() => setIsMiniMapOpen(false)}
                  className="px-1.5 py-0.5 rounded bg-white/10 hover:bg-white/20 text-[9px] font-mono font-bold text-slate-300 hover:text-white cursor-pointer"
                  title="Minimize Track Map"
                >
                  HIDE
                </button>
              </div>

              <svg
                viewBox={`0 0 ${miniMapData.size} ${miniMapData.size}`}
                className="w-[164px] h-[164px] mx-auto block"
              >
                {/* Guardrail Outer Track Outline */}
                <path
                  d={miniMapData.svgPath}
                  fill="none"
                  stroke="#334155"
                  strokeWidth={11}
                  strokeLinejoin="round"
                  strokeLinecap="round"
                />
                {/* Racing Surface */}
                <path
                  d={miniMapData.svgPath}
                  fill="none"
                  stroke="#0f172a"
                  strokeWidth={7}
                  strokeLinejoin="round"
                  strokeLinecap="round"
                />
                {/* Center Dashed Line */}
                <path
                  d={miniMapData.svgPath}
                  fill="none"
                  stroke="#38bdf8"
                  strokeOpacity={0.35}
                  strokeWidth={1}
                  strokeDasharray="3 3"
                />

                {/* Start/Finish Place Marker */}
                <g transform={`translate(${miniMapData.startPoint.x}, ${miniMapData.startPoint.y})`}>
                  <rect x={-5} y={-5} width={10} height={10} rx={2} fill="#f8fafc" stroke="#090d16" strokeWidth={1.5} />
                  <text
                    x={0}
                    y={-8}
                    textAnchor="middle"
                    fill="#f8fafc"
                    fontSize="7"
                    fontFamily="monospace"
                    fontWeight="bold"
                  >
                    S/F
                  </text>
                </g>

                {/* Track Sector Place Markers (S1 25%, S2 50%, S3 75%) */}
                {miniMapData.sectors.map((sec) => (
                  <g key={sec.id} transform={`translate(${sec.x}, ${sec.y})`}>
                    <circle r={3.5} fill="#0f172a" stroke="#f59e0b" strokeWidth={1.4} />
                    <text
                      x={0}
                      y={-6.5}
                      textAnchor="middle"
                      fill="#fbbf24"
                      fontSize="7"
                      fontFamily="monospace"
                      fontWeight="bold"
                    >
                      {sec.label}
                    </text>
                  </g>
                ))}

                {/* Live Ranked Car Place Markers (drawn in reverse so P1 & Player stay on top) */}
                {[...liveLeaderboard]
                  .sort((a, b) => b.rank - a.rank)
                  .map((item) => {
                    const pos = miniMapData.project(item.progress, item.lateralOffset);
                    const isFocused =
                      rosterRef.current[focusedCarIndex]?.id === item.id;
                    const radius = item.isPlayer || item.rank === 1 ? 7.5 : 6;
                    return (
                      <g
                        key={item.id}
                        transform={`translate(${pos.x}, ${pos.y})`}
                        className="cursor-pointer"
                        onClick={() => {
                          const rIdx = rosterRef.current.findIndex((r) => r.id === item.id);
                          if (rIdx !== -1) setFocusedCarIndex(rIdx);
                        }}
                      >
                        {(item.isPlayer || isFocused) && (
                          <circle
                            r={radius + 2.5}
                            fill="none"
                            stroke={item.isPlayer ? "#00f0ff" : "#a855f7"}
                            strokeWidth={1.5}
                          />
                        )}
                        <circle
                          r={radius}
                          fill={
                            item.rank === 1
                              ? "#fbbf24"
                              : item.isPlayer
                              ? "#06b6d4"
                              : item.color
                          }
                          stroke="#020617"
                          strokeWidth={1.2}
                        />
                        <text
                          x={0}
                          y={2.4}
                          textAnchor="middle"
                          fill={item.rank === 1 || item.isPlayer ? "#020617" : "#ffffff"}
                          fontSize={item.rank === 10 ? "6" : "7"}
                          fontFamily="monospace"
                          fontWeight="900"
                        >
                          {item.rank}
                        </text>
                      </g>
                    );
                  })}
              </svg>
              <div className="mt-1 flex items-center justify-between text-[9px] font-mono text-slate-400 px-0.5">
                <span>S1-S3 SECTORS</span>
                <span className="text-cyan-300 font-bold">CLICK = FOCUS</span>
              </div>
            </div>
          ) : (
            <button
              onClick={(e) => {
                e.stopPropagation();
                setIsMiniMapOpen(true);
              }}
              className="bg-slate-950/90 hover:bg-black border border-cyan-500/50 rounded-xl px-3 py-1.5 text-[10px] font-mono font-bold text-cyan-300 flex items-center gap-1.5 shadow-lg cursor-pointer"
              title="Show Track Map & Place Markers"
            >
              <MapPin className="w-3.5 h-3.5 text-cyan-400" />
              <span>TRACK MAP</span>
            </button>
          )}
        </div>

        {/* ======================================================== */}
        {/* BOTTOM-LEFT: DRIVER COCKPIT TELEMETRY HUD */}
        {/* ======================================================== */}
        <div className="absolute bottom-4 left-3.5 z-10 pointer-events-none hidden lg:block">
          <div className="bg-slate-950/90 border border-white/15 rounded-2xl p-3 px-4 shadow-2xl flex items-center gap-4">
            <div>
              <span className="text-[9px] font-mono uppercase text-slate-400 font-bold block">
                {spectateMode ? "TRACKED SPEED" : "AUTO-DRIVE SPEED"}
              </span>
              <div className="flex items-baseline gap-1">
                <span className="text-2xl font-black font-mono italic text-cyan-400">
                  {playerSpeedMph}
                </span>
                <span className="text-[10px] font-mono text-slate-400">MPH</span>
              </div>
            </div>
            <div className="h-8 w-px bg-white/10" />
            <div>
              <span className="text-[9px] font-mono uppercase text-slate-400 font-bold block">POSITION</span>
              <span className={`text-base font-black font-mono ${
                playerRank === 1 ? "text-amber-400" : playerRank <= 3 ? "text-cyan-300" : "text-white"
              }`}>
                P{playerRank} <span className="text-xs text-slate-400 font-normal">/ 10</span>
              </span>
            </div>
            <div className="h-8 w-px bg-white/10" />
            <div>
              <span className="text-[9px] font-mono uppercase text-slate-400 font-bold block">
                {playerWallScraping ? "GUARDRAIL" : "GAP"}
              </span>
              <span className={`text-xs font-mono font-bold ${
                playerWallScraping ? "text-amber-400" : "text-amber-300"
              }`}>
                {playerWallScraping ? "RAIL CONTACT" : playerGap}
              </span>
            </div>
          </div>
        </div>

        {/* ======================================================== */}
        {/* BOTTOM-CENTER: RESPONSIVE CAMERA & WATCH DOCK */}
        {/* ======================================================== */}
        <div className="absolute bottom-2.5 sm:bottom-3 left-1/2 -translate-x-1/2 z-20 pointer-events-auto w-[calc(100%-1.25rem)] sm:w-[94%] max-w-3xl">
          {isCameraDockOpen ? (
            <div
              onClick={(e) => e.stopPropagation()}
              className="bg-slate-950/94 rounded-2xl border border-white/20 p-2.5 sm:p-3 shadow-2xl flex flex-col gap-2 transition-all"
            >
              {/* Collapse Handle */}
              <div className="flex items-center justify-between border-b border-white/10 pb-1.5 px-1">
                <span className="text-[10px] font-mono font-bold text-cyan-300 uppercase tracking-wider flex items-center gap-1.5">
                  <Camera className="w-3.5 h-3.5 text-cyan-400" />
                  <span>
                    {isCinematicMode
                      ? `CINEMATIC · ${activeCinematicAngle}`
                      : "CAMERAS & FOCUS"}
                  </span>
                </span>
                <button
                  onClick={() => setIsCameraDockOpen(false)}
                  className="px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-slate-300 hover:text-white text-[10px] font-mono font-bold flex items-center gap-1 cursor-pointer transition-colors"
                  title="Collapse Camera Controls"
                >
                  <span>HIDE</span>
                  <ChevronDown className="w-3 h-3" />
                </button>
              </div>

              {/* Camera Mode Horizontal Strip (single-line scrollable on mobile, wraps cleanly on desktop) */}
              <div className="flex items-center gap-1 bg-white/5 p-1 rounded-xl border border-white/10 overflow-x-auto no-scrollbar">
                {(
                  [
                    { id: "chase", label: "CHASE" },
                    { id: "cockpit", label: "HOOD" },
                    { id: "trackside", label: "TRACK-SIDE" },
                    { id: "drone", label: "DRONE" },
                    { id: "tv", label: "TV GANTRY" },
                    { id: "orbit", label: "ORBIT" }
                  ] as const
                ).map((cam) => (
                  <button
                    key={cam.id}
                    onClick={() => {
                      setCameraMode(cam.id);
                      setIsReplayMode(false);
                      setIsCinematicMode(false);
                    }}
                    className={`min-h-[36px] px-2.5 py-1.5 rounded-lg text-xs font-mono font-bold transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                      cameraMode === cam.id && !isReplayMode && !isCinematicMode
                        ? "bg-cyan-500 text-black shadow"
                        : "text-slate-400 hover:text-white"
                    }`}
                  >
                    {cam.label}
                  </button>
                ))}

                <button
                  onClick={() => {
                    setIsReplayMode(false);
                    setIsCinematicMode((prev) => !prev);
                  }}
                  className={`min-h-[36px] px-2.5 py-1.5 rounded-lg text-xs font-mono font-black transition-all flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 ${
                    isCinematicMode
                      ? "bg-gradient-to-r from-cyan-500 to-purple-600 text-black"
                      : "bg-cyan-500/10 border border-cyan-500/30 text-cyan-300 hover:bg-cyan-500/20"
                  }`}
                >
                  <Film className="w-3.5 h-3.5" />
                  <span>{isCinematicMode ? `CINEMATIC` : "AUTO CAM"}</span>
                </button>

                <button
                  onClick={() => {
                    setIsCinematicMode(false);
                    setIsReplayMode(!isReplayMode);
                    if (!isReplayMode) setPlaybackSpeed(1.5);
                  }}
                  className={`min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-mono font-black transition-all flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 ${
                    isReplayMode
                      ? "bg-gradient-to-r from-amber-500 via-rose-500 to-purple-600 text-white"
                      : "bg-amber-500/10 border border-amber-500/30 text-amber-300 hover:bg-amber-500/20"
                  }`}
                >
                  <span>REPLAY</span>
                </button>
              </div>

              {/* Playback Controls & Spectator Focus */}
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => setIsPaused(!isPaused)}
                    className={`min-h-[36px] min-w-[36px] p-2 rounded-xl border font-mono text-xs font-bold transition-all cursor-pointer flex items-center justify-center ${
                      isPaused ? "bg-amber-500/20 border-amber-400 text-amber-300" : "bg-white/10 border-white/10 text-white hover:bg-white/20"
                    }`}
                    title={isPaused ? "Resume Race" : "Pause Race"}
                  >
                    {isPaused ? <Play className="w-3.5 h-3.5 fill-amber-400 text-amber-400" /> : <Pause className="w-3.5 h-3.5" />}
                  </button>

                  <div className="flex items-center gap-1 bg-white/5 p-1 rounded-xl border border-white/10 text-xs font-mono">
                    {[1.0, 1.5, 2.0].map((spd) => (
                      <button
                        key={spd}
                        onClick={() => setPlaybackSpeed(spd)}
                        className={`px-2 py-1 rounded-lg font-bold transition-all cursor-pointer tabular-nums ${
                          playbackSpeed === spd ? "bg-purple-600 text-white" : "text-slate-400 hover:text-white"
                        }`}
                      >
                        {spd}x
                      </button>
                    ))}
                  </div>
                </div>

                {/* Focus Driver Dropdown */}
                <select
                  value={focusedCarIndex}
                  onChange={(e) => setFocusedCarIndex(Number(e.target.value))}
                  className="bg-black/90 border border-cyan-500/40 text-cyan-300 font-mono text-xs font-bold rounded-xl px-2.5 py-2 focus:outline-none cursor-pointer max-w-[165px] truncate"
                  title="Focus camera on driver"
                >
                  {rosterRef.current.map((r, i) => (
                    <option key={r.id} value={i} className="bg-slate-900 text-white">
                      {r.isPlayer ? `★ ${r.driver}` : r.driver}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          ) : (
            /* Collapsed Single-Row Compact Mobile/Desktop Control Bar */
            <div
              onClick={(e) => e.stopPropagation()}
              className="flex items-center justify-between gap-2 bg-slate-950/92 border border-white/20 rounded-xl px-2.5 py-1.5 shadow-xl"
            >
              <div className="flex items-center gap-2 font-mono text-xs tabular-nums min-w-0">
                <span className="font-black text-cyan-300 shrink-0">P{playerRank}</span>
                <span className="text-slate-500">·</span>
                <span className="font-bold text-white shrink-0">{playerSpeedMph} MPH</span>
                <span className="text-slate-400 truncate hidden xs:inline">
                  {rosterRef.current[focusedCarIndex]?.driver?.split(" ")[0] || ""}
                </span>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  onClick={() => setIsPaused(!isPaused)}
                  className={`min-h-[36px] min-w-[36px] px-2.5 rounded-lg border text-xs font-mono font-bold flex items-center justify-center cursor-pointer ${
                    isPaused ? "bg-amber-500/20 border-amber-400 text-amber-300" : "bg-white/10 border-white/10 text-white"
                  }`}
                  title={isPaused ? "Resume" : "Pause"}
                >
                  {isPaused ? <Play className="w-3.5 h-3.5 fill-amber-400 text-amber-400" /> : <Pause className="w-3.5 h-3.5" />}
                </button>

                <button
                  onClick={() => setIsCameraDockOpen(true)}
                  className="min-h-[36px] px-3 rounded-lg bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-500/40 text-cyan-300 font-mono text-xs font-bold uppercase flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                >
                  <Camera className="w-3.5 h-3.5" />
                  <span>
                    {isReplayMode
                      ? "REPLAY"
                      : isCinematicMode
                      ? "AUTO CAM"
                      : cameraMode.toUpperCase()}
                  </span>
                  <ChevronUp className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}
        </div>

        {/* ======================================================== */}
        {/* RACE FINISH PODIUM & PAYOUT SETTLEMENT MODAL */}
        {/* ======================================================== */}
        {settlementSummary && (
          <div
            onClick={(e) => e.stopPropagation()}
            className="absolute inset-0 z-40 bg-black/85 flex items-center justify-center p-4 overflow-y-auto pointer-events-auto"
          >
            <div className="w-full max-w-2xl bg-slate-950 border border-amber-400/50 rounded-2xl p-5 sm:p-6 shadow-2xl space-y-4">
              <div className="flex items-center justify-between border-b border-white/10 pb-3">
                <div className="flex items-center gap-2.5">
                  <div className="w-10 h-10 rounded-xl bg-amber-500/20 border border-amber-400/50 flex items-center justify-center">
                    <Trophy className="w-5 h-5 text-amber-400" />
                  </div>
                  <div>
                    <div className="text-[10px] font-mono font-bold text-amber-300 uppercase">
                      OFFICIAL CHECKERED FLAG • PAYOUTS SETTLED
                    </div>
                    <h2 className="text-lg sm:text-xl font-black italic text-white uppercase">
                      {settlementSummary.trackName}
                    </h2>
                  </div>
                </div>
                {settlementSummary.participantRank && (
                  <div className="px-3 py-1.5 rounded-xl bg-cyan-500/20 border border-cyan-400 text-cyan-300 font-mono font-black text-sm">
                    FINISHED P{settlementSummary.participantRank}
                  </div>
                )}
              </div>

              {settlementSummary.challengeId && settlementSummary.challengeTitle && (
                <div className={`rounded-xl border p-3 font-mono text-xs flex items-center justify-between gap-2 ${
                  settlementSummary.challengeProgressUpdated
                    ? "bg-emerald-950/40 border-emerald-400/50 text-emerald-200"
                    : "bg-slate-900/80 border-white/15 text-slate-300"
                }`}>
                  <div>
                    <div className="font-bold uppercase text-[10px] tracking-wider">
                      {settlementSummary.challengeCompletedNow
                        ? "CHALLENGE COMPLETE — RETURN TO MISSIONS TO CLAIM REWARD"
                        : settlementSummary.challengeProgressUpdated
                        ? "CHALLENGE PROGRESS RECORDED"
                        : "CHALLENGE TARGET MISSED — RETRY HEAT"}
                    </div>
                    <div className="text-white font-bold mt-0.5">{settlementSummary.challengeTitle}</div>
                  </div>
                  <ShieldCheck className={`w-5 h-5 shrink-0 ${settlementSummary.challengeProgressUpdated ? "text-emerald-400" : "text-slate-500"}`} />
                </div>
              )}

              {/* Timed Carbon 10% Bank / 90% Racers Split + Owned Fleet & Racebook Settlement */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 font-mono">
                <div className="bg-slate-900/90 border border-white/15 rounded-xl p-3">
                  <div className="text-[10px] text-slate-400 font-bold uppercase flex items-center gap-1">
                    <Landmark className="w-3.5 h-3.5 text-amber-400" />
                    <span>TIMED CARBON POOL</span>
                  </div>
                  <div className="text-sm font-black text-white mt-1 tabular-nums">
                    {(settlementSummary.totalPoolCr || 0).toLocaleString()} CR · {Math.round(settlementSummary.totalPoolCrystals || 0).toLocaleString()} CRYS
                  </div>
                  <div className="text-[10px] text-amber-300 mt-0.5 tabular-nums">
                    Bank (10%): {(settlementSummary.bankCutCr || 0).toLocaleString()} CR · {Math.round(settlementSummary.bankCutCrystals || 0).toLocaleString()} CRYS
                  </div>
                  <div className="text-[10px] text-emerald-300 tabular-nums">
                    Racers (90%): {(settlementSummary.racerSplitCr || 0).toLocaleString()} CR · {Math.round(settlementSummary.racerSplitCrystals || 0).toLocaleString()} CRYS
                  </div>
                </div>

                <div className="bg-cyan-950/30 border border-cyan-500/40 rounded-xl p-3">
                  <div className="text-[10px] text-cyan-300 font-bold uppercase">
                    {settlementSummary.isSpectatorOnly ? "YOUR OWNED FLEET SPLIT" : "PARTICIPANT & FLEET SPLIT"}
                  </div>
                  <div className="text-sm font-black text-white mt-1 tabular-nums">
                    {settlementSummary.participantRewardCredits > 0 || (settlementSummary.participantRewardCrystals || 0) > 0
                      ? `+${settlementSummary.participantRewardCredits.toLocaleString()} CR · +${Math.round(settlementSummary.participantRewardCrystals || 0).toLocaleString()} CRYS`
                      : "No Owned Car In Heat"}
                  </div>
                  <div className="text-[10px] text-emerald-300 mt-0.5 tabular-nums">
                    {!settlementSummary.isSpectatorOnly && `+${settlementSummary.participantRewardFuel} FUEL · `}
                    +{settlementSummary.participantRewardXp} XP Awarded
                  </div>
                </div>

                <div className={`border rounded-xl p-3 ${
                  settlementSummary.settledBets.length > 0
                    ? "bg-amber-950/30 border-amber-400/50"
                    : "bg-white/5 border-white/10"
                }`}>
                  <div className="text-[10px] text-amber-300 font-bold uppercase flex items-center gap-1.5">
                    <Coins className="w-3.5 h-3.5" />
                    <span>RACEBOOK BETTING SETTLEMENT</span>
                  </div>
                  {settlementSummary.settledBets.length > 0 ? (
                    <div className="mt-1 space-y-1">
                      <div className="text-sm font-black text-emerald-300 tabular-nums">
                        {settlementSummary.totalBetPayoutCr > 0 && `+${settlementSummary.totalBetPayoutCr.toLocaleString()} CR `}
                        {(settlementSummary.totalBetPayoutCrystals || 0) > 0 && `+${Math.round(settlementSummary.totalBetPayoutCrystals || 0).toLocaleString()} CRYS `}
                        {settlementSummary.totalBetPayoutFuel > 0 && `+${settlementSummary.totalBetPayoutFuel.toLocaleString()} FUEL`}
                        {settlementSummary.totalBetPayoutCr === 0 && (settlementSummary.totalBetPayoutCrystals || 0) === 0 && settlementSummary.totalBetPayoutFuel === 0 && "0 Returned"}
                      </div>
                      {settlementSummary.settledBets.map((b) => (
                        <div key={b.id} className="text-[10px] flex items-center justify-between text-slate-300 gap-1">
                          <span className="truncate">{b.racerDriver} (P{b.finalRank})</span>
                          <span className={(b.payoutAmount || 0) > 0 || (b.crystalPayoutAmount || 0) > 0 ? "text-emerald-300 font-bold shrink-0" : "text-rose-400 shrink-0"}>
                            {(b.payoutAmount || 0) > 0 || (b.crystalPayoutAmount || 0) > 0
                              ? `${(b.payoutAmount || 0) > 0 ? `+${Math.round(b.payoutAmount || 0).toLocaleString()} ${b.currency === "CRYSTALS" ? "CRYS" : b.currency}` : ""}${
                                  b.currency !== "CRYSTALS" && (b.crystalPayoutAmount || 0) > 0
                                    ? ` (+${Math.round(b.crystalPayoutAmount || 0).toLocaleString()} CRYS)`
                                    : ""
                                }`
                              : "LOST"}
                          </span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="text-xs text-slate-400 mt-1">No wagers placed on this heat.</div>
                  )}
                </div>
              </div>

              {/* Final Official Standings */}
              <div className="bg-black/60 border border-white/10 rounded-xl p-3 max-h-48 overflow-y-auto space-y-1 font-mono">
                <div className="text-[10px] text-slate-400 font-bold uppercase mb-1.5">
                  OFFICIAL FINAL CLASSIFICATION · 90% RACERS SPLIT PAYOUTS
                </div>
                {settlementSummary.standings.map((entry) => (
                  <div
                    key={entry.id}
                    className={`px-2.5 py-1.5 rounded-lg flex items-center justify-between gap-2 text-xs ${
                      entry.isPlayer || entry.isPlayerOwned
                        ? "bg-cyan-500/20 border border-cyan-400/50 text-white"
                        : "text-slate-300 bg-white/[0.02]"
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span className={`w-5 h-5 rounded flex items-center justify-center font-black text-[10px] shrink-0 ${
                        entry.rank === 1 ? "bg-amber-400 text-black" :
                        entry.rank === 2 ? "bg-slate-300 text-black" :
                        entry.rank === 3 ? "bg-amber-700 text-white" : "bg-white/10 text-slate-300"
                      }`}>
                        {entry.rank}
                      </span>
                      <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: entry.color }} />
                      <span className="font-bold truncate">{entry.driver}</span>
                      {entry.tokenId && (
                        <span className="text-[10px] text-slate-400 shrink-0">#{entry.tokenId}</span>
                      )}
                      <span className="text-[10px] text-slate-400 hidden sm:inline truncate">
                        ({entry.model}{entry.ownerAddress ? ` · ${entry.ownerAddress}` : ""})
                      </span>
                    </div>
                    <div className="flex items-center gap-2.5 text-[11px] shrink-0 tabular-nums">
                      <span className="text-cyan-300 hidden sm:inline">{entry.speedMph} MPH</span>
                      <span className="text-emerald-300 font-bold">+{(entry.participantPayoutCr || 0).toLocaleString()} CR</span>
                      <span className="text-cyan-300 font-bold">+{Math.round(entry.participantPayoutCrystals || 0).toLocaleString()} CRYS</span>
                    </div>
                  </div>
                ))}
              </div>

              {/* Finish Modal CTA Buttons */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 font-mono pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setSettlementSummary(null);
                    setIsReplayMode(true);
                    setPlaybackSpeed(1.5);
                    setRaceRunNonce(n => n + 1);
                  }}
                  className="py-2.5 px-3 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/50 text-amber-200 font-bold text-xs uppercase flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <span>🎬</span>
                  <span>WATCH REPLAY</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSettlementSummary(null);
                    setIsReplayMode(false);
                    setPlaybackSpeed(1.0);
                    setRaceRunNonce(n => n + 1);
                  }}
                  className="py-2.5 px-3 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-black font-black text-xs uppercase flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>RACE AGAIN</span>
                </button>
                {onReturnToLobby && (
                  <button
                    type="button"
                    onClick={onReturnToLobby}
                    className="py-2.5 px-3 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 text-white font-bold text-xs uppercase flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span>TRACK LOBBY</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        )}

      </div>

    </div>
  );
}
