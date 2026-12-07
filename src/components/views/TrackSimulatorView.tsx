/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * 
 * TimedCarbon 1-Mile Drag Strip & Track Simulator
 * Features:
 * - 5,280 Feet (1 Mile) Dual-Lane Drag Strip with AI Opponent
 * - Pro Drag Tree Traffic Lights Countdown with Staging & Foul detection
 * - Tire Wall Barriers with Stenciled Gold/Cyan Stars
 * - Flying Birds with wing-flap physics & parallax trackside Trees
 * - Dynamic Weather System (Clear Night, Cyber Rain, Dense Fog, Sandstorm, Snow)
 * - Rain Puddles with high-velocity tire splash effects
 * - Speedometer with digital MPH readout & analog RPM gauge
 * - Nitrous (NOS) multi-segment bar and keyboard paddle shifters
 */

import { useState, useEffect, useRef, useCallback } from "react";
import { useGame } from "../../context/GameContext";
import { engineAudio, EngineType, ENGINE_PROFILES } from "../../utils/engineAudio";
import { race3DAudio } from "../../utils/race3DAudio";
import { drawVehicleToCanvas } from "../VehicleRender";
import { createDefaultCosmetics } from "../../data/genesisData";
import TopDownCircuit from "../track/TopDownCircuit";
import GrandPrix3DSimulator from "../track/GrandPrix3DSimulator";
import RaceSelectionLobby from "../track/RaceSelectionLobby";
import RaceResultsPage from "../track/RaceResultsPage";
import LiveTelemetryPanel, { TelemetrySnapshot } from "../track/LiveTelemetryPanel";
import CollapsibleSection from "../ui/CollapsibleSection";
import { 
  Gauge, Flame, Trophy, RotateCcw, Zap, 
  Flag, Activity, CloudRain, Sun, CloudFog, Wind, Snowflake,
  Bot, User, Sparkles, AlertTriangle, ShieldCheck, Volume2, VolumeX, Radio, Disc3,
  Smartphone, RotateCw, Check, ArrowRight, ChevronLeft
} from "lucide-react";
import { RaceSettlementSummary, TrackRaceEvent, Vehicle } from "../../types";

const TOTAL_DISTANCE_FEET = 5280; // 1 Mile = 5280 ft

interface GearRatio {
  gear: number;
  ratio: number;
  maxSpeedMph: number;
}

const TRANSMISSION_GEARS: GearRatio[] = [
  { gear: 1, ratio: 3.82, maxSpeedMph: 52 },
  { gear: 2, ratio: 2.36, maxSpeedMph: 88 },
  { gear: 3, ratio: 1.68, maxSpeedMph: 128 },
  { gear: 4, ratio: 1.31, maxSpeedMph: 165 },
  { gear: 5, ratio: 1.00, maxSpeedMph: 205 },
  { gear: 6, ratio: 0.79, maxSpeedMph: 245 },
  { gear: 7, ratio: 0.63, maxSpeedMph: 290 }
];

const getGearConfig = (gear: number): GearRatio => {
  const safeGear = Math.max(1, Math.min(TRANSMISSION_GEARS.length, typeof gear === "number" && !isNaN(gear) ? gear : 1));
  return TRANSMISSION_GEARS[safeGear - 1] || TRANSMISSION_GEARS[0];
};

export type WeatherType = "clear" | "rain" | "fog" | "sandstorm" | "snow";

export interface AIRival {
  id: string;
  name: string;
  driver: string;
  manufacturer: string;
  model: string;
  cpr: number;
  engineType: EngineType;
  horsepower: number;
  paintColor: string;
  underglow: string;
  reactionTimeMin: number;
  reactionTimeMax: number;
  shiftRpm: number;
}

const AI_RIVALS: AIRival[] = [
  {
    id: "ai-1",
    name: "CYBER VORTEX 99",
    driver: "Kaelen Voss (AI)",
    manufacturer: "Kestrel",
    model: "Kestrel 667 GT2",
    cpr: 875,
    engineType: "Twin-Turbo V6",
    horsepower: 780,
    paintColor: "#dc2626",
    underglow: "#ef4444",
    reactionTimeMin: 0.16,
    reactionTimeMax: 0.28,
    shiftRpm: 7600
  },
  {
    id: "ai-2",
    name: "GHOST ECHELON",
    driver: "Nyx Silver (AI)",
    manufacturer: "Echelon",
    model: "S7 Twin-Turbo",
    cpr: 910,
    engineType: "Twin-Turbo V8",
    horsepower: 850,
    paintColor: "#9333ea",
    underglow: "#a855f7",
    reactionTimeMin: 0.12,
    reactionTimeMax: 0.22,
    shiftRpm: 7850
  },
  {
    id: "ai-3",
    name: "TITAN PROTO REAPER",
    driver: "Drakon-01 (Synth AI)",
    manufacturer: "Caliber",
    model: "Thor Supercharger",
    cpr: 940,
    engineType: "Supercharged V8",
    horsepower: 920,
    paintColor: "#0284c7",
    underglow: "#00f0ff",
    reactionTimeMin: 0.10,
    reactionTimeMax: 0.18,
    shiftRpm: 8000
  },
  {
    id: "ai-4",
    name: "ROTARY REVOLUTION 787",
    driver: "Renjiro Takahashi (AI)",
    manufacturer: "Tetsuo",
    model: "Tetsuo Type-R 4-Rotor",
    cpr: 925,
    engineType: "Quad-Rotor Rotary",
    horsepower: 750,
    paintColor: "#ec4899",
    underglow: "#f43f5e",
    reactionTimeMin: 0.09,
    reactionTimeMax: 0.16,
    shiftRpm: 9200
  },
  {
    id: "ai-5",
    name: "TACHYON HYPERDRIVE",
    driver: "A3-Quantum Synth (AI)",
    manufacturer: "Kyber",
    model: "Tachyon Hyperdrive",
    cpr: 990,
    engineType: "Electric Quad-Motor Hyperdrive",
    horsepower: 1950,
    paintColor: "#06b6d4",
    underglow: "#22d3ee",
    reactionTimeMin: 0.08,
    reactionTimeMax: 0.14,
    shiftRpm: 9999
  },
  {
    id: "ai-6",
    name: "STRADALE SYMPHONY 12",
    driver: "Marco Vettori (AI)",
    manufacturer: "Vettori",
    model: "Stradale V12",
    cpr: 935,
    engineType: "N/A V12",
    horsepower: 860,
    paintColor: "#eab308",
    underglow: "#fde047",
    reactionTimeMin: 0.11,
    reactionTimeMax: 0.20,
    shiftRpm: 8800
  }
];

// Splash Particle Interface
interface SplashParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  alpha: number;
  color: string;
}

// Bird entity
interface Bird {
  x: number;
  y: number;
  speed: number;
  wingPhase: number;
  size: number;
}

export default function TrackSimulatorView() {
  const {
    vehicles,
    selectedVehicleId,
    setSelectedVehicleId,
    playerProfile,
    racingPreferences,
    setActiveTab,
    settleRaceResults
  } = useGame();
  const canvasRef = useRef<HTMLCanvasElement>(null);

  // Selected car state - sync with selectedVehicleId if available
  const [selectedCarIndex, setSelectedCarIndex] = useState(() => {
    if (selectedVehicleId && vehicles.length > 0) {
      const idx = vehicles.findIndex(v => v.id === selectedVehicleId);
      if (idx !== -1) return idx;
    }
    const playerFirstIdx = vehicles.findIndex(v => v.owner === "Player");
    return playerFirstIdx !== -1 ? playerFirstIdx : 0;
  });

  const hasOwnedVehicle = vehicles.some((vehicle) => vehicle.owner === "Player");
  const validIndex = (selectedCarIndex >= 0 && selectedCarIndex < vehicles.length) ? selectedCarIndex : 0;
  const currentVehicle: Vehicle = vehicles[validIndex] || vehicles[0] || {
    id: "fallback-kestrel-car",
    tokenId: "0001",
    owner: "Player",
    manufacturer: "Kestrel Motorsport",
    model: "Kestrel 667 GT2",
    class: "A",
    rarity: "Legendary",
    totalCPR: 785,
    baseCPR: 750,
    cprRating: 785,
    topSpeed: 218,
    acceleration: 2.6,
    handling: 92,
    braking: 90,
    weight: 2950,
    horsepower: 760,
    torque: 680,
    drivetrain: "AWD",
    engineType: "Twin-Turbo V6",
    price: 150000,
    currency: "CR",
    marketPrice: 150000,
    isStaked: false,
    stakedDays: 0,
    rewardsEarned: 0,
    image: "",
    cosmetics: {
      paintColor: "#00f0ff",
      underglow: "#00f0ff",
      spoiler: "GT Carbon Wing",
      exhaust: "Titanium Flame Tips"
    } as any,
    tuning: {} as any
  } as any as Vehicle;

  // Sync when selectedVehicleId changes from Wallet or Garage
  useEffect(() => {
    if (selectedVehicleId && vehicles.length > 0) {
      const idx = vehicles.findIndex(v => v.id === selectedVehicleId);
      if (idx !== -1 && idx !== selectedCarIndex) {
        setSelectedCarIndex(idx);
      }
    }
  }, [selectedVehicleId, vehicles, selectedCarIndex]);

  // Weather mode
  const [weather, setWeather] = useState<WeatherType>("rain");

  // Track Mode (3D Grand Prix automated circuit vs Top-Down Circuit; manual drag is disabled)
  const [trackMode, setTrackMode] = useState<"3d-grandprix" | "topdown" | "drag">(() => {
    return racingPreferences?.mode === "topdown" ? "topdown" : "3d-grandprix";
  });

  // Track / Race Active State: If false, user is in the Race Selection Lobby or RaceResultsPage
  const [isRaceActive, setIsRaceActive] = useState(() => {
    return Boolean(racingPreferences?.mode && racingPreferences?.directLaunch);
  });
  const [completedRaceResult, setCompletedRaceResult] = useState<RaceSettlementSummary | null>(null);
  const [raceAttemptKey, setRaceAttemptKey] = useState<number>(0);
  const [serverRace, setServerRace] = useState<{
    id: string;
    status: "active" | "completed";
    mode: "3d-grandprix" | "topdown";
    trackId: string;
    trackName: string;
    startedAt: string;
    finishesAt: string;
    remainingMs: number;
    elapsedSeconds?: number;
    careerMode?: boolean;
    summary?: RaceSettlementSummary | null;
  } | null>(null);
  const [raceServerError, setRaceServerError] = useState<string | null>(null);
  const settledServerRaceIdRef = useRef<string | null>(null);
  const launchedRaceThisMountRef = useRef(false);

  const [activeRaceConfig, setActiveRaceConfig] = useState<{
    mode: "3d-grandprix" | "topdown" | "drag";
    trackId: string;
    weather: WeatherType;
    aiGridSize: number;
    rivalName?: string;
    raceEvent?: TrackRaceEvent;
    spectateMode?: boolean;
    challengeId?: string;
    careerMode?: boolean;
    isReplay?: boolean;
  }>({
    mode: racingPreferences?.mode === "topdown" ? "topdown" : "3d-grandprix",
    trackId:
      racingPreferences?.trackId ||
      (racingPreferences?.mode === "drag" ? "metro-drag" : "neo-shinjuku"),
    weather: (racingPreferences?.weather as WeatherType) || "rain",
    aiGridSize: racingPreferences?.raceEvent?.roster?.length || 10,
    raceEvent: racingPreferences?.raceEvent,
    challengeId: racingPreferences?.challengeId,
    careerMode: Boolean(racingPreferences?.careerMode),
    isReplay: false
  });

  // Sync trackMode & challenge/race event when racingPreferences changes
  useEffect(() => {
    if (racingPreferences?.mode) {
      const normalizedMode: "3d-grandprix" | "topdown" =
        racingPreferences.mode === "topdown" ? "topdown" : "3d-grandprix";
      setTrackMode(normalizedMode);
      setActiveRaceConfig(prev => ({
        ...prev,
        mode: normalizedMode,
        trackId:
          racingPreferences.trackId ||
          (racingPreferences.mode === "drag" ? "metro-drag" : prev.trackId),
        weather: (racingPreferences.weather as WeatherType) || prev.weather,
        raceEvent: racingPreferences.raceEvent,
        challengeId: racingPreferences.challengeId,
        careerMode: Boolean(racingPreferences.careerMode),
        spectateMode: Boolean(racingPreferences.spectateMode),
        isReplay: false
      }));
      if (racingPreferences.directLaunch && hasOwnedVehicle) {
        setCompletedRaceResult(null);
        setRaceAttemptKey((k) => k + 1);
        setIsRaceActive(true);
        const trackId = racingPreferences.trackId || "neo-shinjuku";
        const trackName = trackId.replace(/-/g, " ").replace(/\b\w/g, (letter) => letter.toUpperCase()) + " Circuit";
        fetch("/api/races", {
          method: "POST",
          credentials: "same-origin",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ mode: normalizedMode, trackId, trackName, vehicleId: currentVehicle.id, careerMode: Boolean(racingPreferences?.careerMode) })
        }).then(async (response) => {
          const payload = await response.json();
          if (!response.ok) throw new Error(payload?.error || "Unable to start the server race.");
          launchedRaceThisMountRef.current = true;
          setServerRace({ ...payload.race, remainingMs: payload.race.durationMs || 65000, elapsedSeconds: 0 });
        }).catch((error) => {
          setRaceServerError(error instanceof Error ? error.message : "Unable to start the server race.");
          setIsRaceActive(false);
        });
      }
    }
  }, [racingPreferences, hasOwnedVehicle, currentVehicle.id]);

  const [engineTelemetry, setEngineTelemetry] = useState<TelemetrySnapshot | undefined>(undefined);
  const settleRaceResultsRef = useRef(settleRaceResults);
  settleRaceResultsRef.current = settleRaceResults;

  const settleServerRace = useCallback(async (race: NonNullable<typeof serverRace>) => {
    if (race.status !== "completed" || !race.summary?.standings?.length) return;
    if (settledServerRaceIdRef.current === race.id) return;
    settledServerRaceIdRef.current = race.id;
    const summary = settleRaceResultsRef.current({
      raceId: race.id,
      trackName: race.trackName,
      standings: race.summary.standings,
      isSpectatorOnly: false,
      careerMode: Boolean(race.careerMode)
    });
    setCompletedRaceResult(summary);
    setServerRace(null);
    setIsRaceActive(false);
    try {
      await new Promise((resolve) => window.setTimeout(resolve, 900));
      await fetch("/api/races", {
        method: "PUT",
        credentials: "same-origin",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ raceId: race.id })
      });
    } catch (error) {
      console.error("Race settlement acknowledgement failed:", error);
    }
  }, []);

  // The server clock owns race progression. This lookup also resumes an unfinished race after a reload.
  useEffect(() => {
    let cancelled = false;
    const refreshServerRace = async () => {
      try {
        const response = await fetch("/api/races", { credentials: "same-origin", cache: "no-store" });
        if (!response.ok) return;
        const payload = await response.json();
        if (cancelled || !payload?.race) return;
        const race = payload.race as NonNullable<typeof serverRace>;
        if (race.status === "completed") {
          await settleServerRace(race);
        } else {
          const elapsedSeconds = Math.max(0, Math.floor((Date.now() - Date.parse(race.startedAt)) / 1000));
          setServerRace({ ...race, elapsedSeconds, remainingMs: Math.max(0, Date.parse(race.finishesAt) - Date.now()) });
          if (!launchedRaceThisMountRef.current) {
            launchedRaceThisMountRef.current = true;
            setRaceAttemptKey((key) => key + 1);
            setIsRaceActive(true);
          }
          setActiveRaceConfig((prev) => ({ ...prev, mode: race.mode, trackId: race.trackId, isReplay: false }));
          setTrackMode(race.mode);
        }
      } catch (error) {
        if (!cancelled) console.error("Unable to refresh server race:", error);
      }
    };
    void refreshServerRace();
    const timer = window.setInterval(() => void refreshServerRace(), 3000);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, [settleServerRace]);

  const handleStartRaceFromLobby = async (config: {
    mode: "3d-grandprix" | "topdown" | "drag";
    trackId: string;
    weather: "night" | "rain" | "fog";
    aiGridSize: number;
    rivalName?: string;
    raceEvent?: TrackRaceEvent;
    spectateMode?: boolean;
    careerMode?: boolean;
  }) => {
    clearCountdownTimers();
    engineAudio.stopEngine();
    const normalizedMode: "3d-grandprix" | "topdown" =
      config.mode === "topdown" ? "topdown" : "3d-grandprix";
    setRaceServerError(null);
    try {
      const trackId = config.trackId || "neo-shinjuku";
      const trackName = trackId.replace(/-/g, " ").replace(/\b\w/g, (letter) => letter.toUpperCase()) + " Circuit";
      const response = await fetch("/api/races", {
        method: "POST",
        credentials: "same-origin",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ mode: normalizedMode, trackId, trackName, vehicleId: currentVehicle.id, careerMode: Boolean(config.careerMode) })
      });
      const payload = await response.json();
      if (!response.ok) {
        if (response.status === 409 && payload?.race) {
          setServerRace({ ...payload.race, remainingMs: Math.max(0, Date.parse(payload.race.finishesAt) - Date.now()), elapsedSeconds: Math.max(0, Math.floor((Date.now() - Date.parse(payload.race.startedAt)) / 1000)) });
          setIsRaceActive(false);
          return;
        }
        throw new Error(payload?.error || "The server could not start this race.");
      }
      setServerRace({ ...payload.race, remainingMs: payload.race.durationMs || 65000, elapsedSeconds: 0 });
      settledServerRaceIdRef.current = null;
      launchedRaceThisMountRef.current = true;
    } catch (error) {
      setRaceServerError(error instanceof Error ? error.message : "Unable to start the server race.");
      return;
    }
    if (normalizedMode !== "3d-grandprix") {
      race3DAudio.stop();
    }
    setActiveRaceConfig({
      mode: normalizedMode,
      trackId: config.trackId || (config.mode === "drag" ? "metro-drag" : "neo-shinjuku"),
      weather: config.weather === "night" ? "clear" : config.weather,
      aiGridSize: config.aiGridSize,
      rivalName: config.rivalName,
      raceEvent: config.raceEvent,
      spectateMode: Boolean(config.spectateMode),
      careerMode: Boolean(config.careerMode),
      isReplay: false
    });
    setTrackMode(normalizedMode);
    setWeather(config.weather === "night" ? "clear" : config.weather);
    setEngineTelemetry(undefined);
    setCompletedRaceResult(null);
    setRaceAttemptKey((k) => k + 1);
    setIsRaceActive(true);
  };

  useEffect(() => {
    return () => {
      clearCountdownTimers();
      engineAudio.stopEngine();
      race3DAudio.stop();
    };
  }, []);

  // AI Opponent state
  const [isAiEnabled, setIsAiEnabled] = useState(true);
  const [selectedAiIndex, setSelectedAiIndex] = useState(0);
  const aiRival = AI_RIVALS[selectedAiIndex] || AI_RIVALS[0];

  // Traffic Light & Countdown State: 'idle' | 'pre-stage' | 'stage' | 'amber1' | 'amber2' | 'amber3' | 'green' | 'foul'
  const [countdownState, setCountdownState] = useState<"idle" | "pre-stage" | "stage" | "amber1" | "amber2" | "amber3" | "green" | "foul">("idle");
  const countdownTimerRef = useRef<NodeJS.Timeout[]>([]);
  const [reactionTime, setReactionTime] = useState<number | null>(null);

  // Engine & Track Physics State for UI HUD Display
  const [isStaged, setIsStaged] = useState(true);
  const [isFinished, setIsFinished] = useState(false);
  const [speedMph, setSpeedMph] = useState(0); // MPH
  const [rpm, setRpm] = useState(1000); // RPM
  const [currentGear, setCurrentGear] = useState(1);
  const [distanceFeet, setDistanceFeet] = useState(0); // 0 to 5280
  const [elapsedTimeMs, setElapsedTimeMs] = useState(0);
  const [nosLevel, setNosLevel] = useState(100); // 0 to 100%
  const [isNosActive, setIsNosActive] = useState(false);
  const [isThrottleActive, setIsThrottleActive] = useState(false);
  const [isBrakeActive, setIsBrakeActive] = useState(false);
  const [shiftFeedback, setShiftFeedback] = useState<string>("");
  const [shiftQuality, setShiftQuality] = useState<"perfect" | "good" | "early" | "bad" | "">("");

  // Mobile horizontal orientation detection
  const [isPortraitMobile, setIsPortraitMobile] = useState(false);
  const [dismissOrientationPrompt, setDismissOrientationPrompt] = useState(false);

  useEffect(() => {
    const handleOrientationChange = () => {
      const isNarrow = window.innerWidth <= 860;
      const isPortrait = window.innerHeight > window.innerWidth;
      setIsPortraitMobile(isNarrow && isPortrait);
    };

    handleOrientationChange();
    window.addEventListener("resize", handleOrientationChange);
    window.addEventListener("orientationchange", handleOrientationChange);

    return () => {
      window.removeEventListener("resize", handleOrientationChange);
      window.removeEventListener("orientationchange", handleOrientationChange);
    };
  }, []);

  const requestLandscape = async () => {
    try {
      if (document.documentElement.requestFullscreen) {
        await document.documentElement.requestFullscreen();
      }
      // @ts-ignore
      if (screen.orientation && screen.orientation.lock) {
        // @ts-ignore
        await screen.orientation.lock("landscape").catch(() => {});
      }
    } catch {
      // Browser might block lock if not directly supported
    }
    setDismissOrientationPrompt(true);
  };

  // AI Bot Physics State for UI Display
  const [aiDistanceFeet, setAiDistanceFeet] = useState(0);
  const [aiSpeedMph, setAiSpeedMph] = useState(0);
  const [aiRpm, setAiRpm] = useState(1000);
  const [aiGear, setAiGear] = useState(1);
  const [aiNosLevel, setAiNosLevel] = useState(100);
  const [aiIsNosActive, setAiIsNosActive] = useState(false);
  const [aiFinished, setAiFinished] = useState(false);
  const [aiFinishTime, setAiFinishTime] = useState<number | null>(null);

  // Split times & Speed Trap Telemetry
  const [eighthMileTime, setEighthMileTime] = useState<number | null>(null);
  const [eighthMileMph, setEighthMileMph] = useState<number | null>(null);
  const [quarterMileTime, setQuarterMileTime] = useState<number | null>(null);
  const [quarterMileMph, setQuarterMileMph] = useState<number | null>(null);
  const [halfMileTime, setHalfMileTime] = useState<number | null>(null);
  const [halfMileMph, setHalfMileMph] = useState<number | null>(null);
  const [trapSpeedMph, setTrapSpeedMph] = useState<number | null>(null);
  const [peakSpeedMph, setPeakSpeedMph] = useState<number>(0);
  const [finishTimeSec, setFinishTimeSec] = useState<number | null>(null);
  const [zeroToSixtyTime, setZeroToSixtyTime] = useState<number | null>(null);

  // High-Performance 60FPS Physics Engine Ref (Prevents React state thrashing and eliminates all canvas lag)
  const physicsRef = useRef({
    distanceFeet: 0,
    speedMph: 0,
    peakSpeedMph: 0,
    rpm: 1000,
    gear: 1,
    nosLevel: 100,
    isNosActive: false,
    isThrottleActive: false,
    isBrakeActive: false,
    elapsedTimeMs: 0,
    isFinished: false,
    isStaged: true,
    aiDistanceFeet: 0,
    aiSpeedMph: 0,
    aiRpm: 1000,
    aiGear: 1,
    aiNosLevel: 100,
    aiIsNosActive: false,
    aiReactionDelay: 0.2,
    aiLaunched: false,
    aiFinished: false,
    aiFinishTime: null as number | null,
    countdownState: "idle" as "idle" | "pre-stage" | "stage" | "amber1" | "amber2" | "amber3" | "green" | "foul",
    greenLightTime: null as number | null,
    reactionTime: null as number | null,
    eighthMileTime: null as number | null,
    eighthMileMph: null as number | null,
    quarterMileTime: null as number | null,
    quarterMileMph: null as number | null,
    halfMileTime: null as number | null,
    halfMileMph: null as number | null,
    trapSpeedMph: null as number | null,
    finishTimeSec: null as number | null,
    zeroToSixtyTime: null as number | null,
    weather: "rain" as WeatherType,
    isAiEnabled: true
  });

  // Keep physicsRef in sync with weather & AI toggles
  useEffect(() => {
    physicsRef.current.weather = weather;
    physicsRef.current.isAiEnabled = isAiEnabled;
  }, [weather, isAiEnabled]);

  // Run history logs
  const [runLogs, setRunLogs] = useState<Array<{
    id: string;
    carName: string;
    time: string;
    trapSpeed: number;
    quarterMile: string;
    opponentResult: string;
    date: string;
  }>>([
    { 
      id: "1", 
      carName: "SF90 Stradale", 
      time: "19.412s", 
      trapSpeed: 242.8, 
      quarterMile: "09.120s", 
      opponentResult: "VICTORY (+0.38s)", 
      date: "Just now" 
    }
  ]);

  // Key states
  const keysPressed = useRef<{ [key: string]: boolean }>({});

  // Splash particles ref & Birds ref
  const splashParticlesRef = useRef<SplashParticle[]>([]);
  const birdsRef = useRef<Bird[]>([
    { x: 50, y: 35, speed: 1.2, wingPhase: 0, size: 4 },
    { x: 80, y: 25, speed: 1.35, wingPhase: 1.2, size: 5 },
    { x: 120, y: 45, speed: 1.15, wingPhase: 2.4, size: 3.5 },
    { x: 260, y: 30, speed: 1.4, wingPhase: 0.8, size: 4.5 },
    { x: 310, y: 55, speed: 1.25, wingPhase: 3.1, size: 4 }
  ]);

  // Puddles static positions on 5,280 ft track
  const trackPuddles = useRef<number[]>([
    240, 680, 1150, 1580, 2100, 2750, 3350, 3900, 4450, 4950
  ]).current;

  // Clear all pending countdown timeouts
  const clearCountdownTimers = () => {
    countdownTimerRef.current.forEach(t => clearTimeout(t));
    countdownTimerRef.current = [];
  };

  // Sound & Countdown Trigger with True False-Start Protection
  const startCountdownSequence = useCallback(() => {
    clearCountdownTimers();

    const randomizedDelay = aiRival.reactionTimeMin + Math.random() * (aiRival.reactionTimeMax - aiRival.reactionTimeMin);

    // Reset physics state inside physicsRef
    const p = physicsRef.current;
    p.distanceFeet = 0;
    p.speedMph = 0;
    p.peakSpeedMph = 0;
    p.rpm = 1000;
    p.gear = 1;
    p.nosLevel = 100;
    p.isNosActive = false;
    p.elapsedTimeMs = 0;
    p.isFinished = false;
    p.isStaged = true;
    p.aiDistanceFeet = 0;
    p.aiSpeedMph = 0;
    p.aiRpm = 1000;
    p.aiGear = 1;
    p.aiNosLevel = 100;
    p.aiIsNosActive = false;
    p.aiLaunched = false;
    p.aiFinished = false;
    p.aiFinishTime = null;
    p.aiReactionDelay = randomizedDelay;
    p.countdownState = "pre-stage";
    p.greenLightTime = null;
    p.reactionTime = null;
    p.eighthMileTime = null;
    p.eighthMileMph = null;
    p.quarterMileTime = null;
    p.quarterMileMph = null;
    p.halfMileTime = null;
    p.halfMileMph = null;
    p.trapSpeedMph = null;
    p.finishTimeSec = null;
    p.zeroToSixtyTime = null;

    // Reset UI states
    setIsStaged(true);
    setIsFinished(false);
    setSpeedMph(0);
    setPeakSpeedMph(0);
    setRpm(1000);
    setCurrentGear(1);
    setDistanceFeet(0);
    setElapsedTimeMs(0);
    setNosLevel(100);
    setIsNosActive(false);
    setEighthMileTime(null);
    setEighthMileMph(null);
    setQuarterMileTime(null);
    setQuarterMileMph(null);
    setHalfMileTime(null);
    setHalfMileMph(null);
    setTrapSpeedMph(null);
    setFinishTimeSec(null);
    setZeroToSixtyTime(null);
    setReactionTime(null);
    setCountdownState("pre-stage");
    setShiftFeedback("🚦 STAGING IN PROGRESS... WAIT FOR GREEN!");
    setShiftQuality("");

    // Reset AI UI
    setAiDistanceFeet(0);
    setAiSpeedMph(0);
    setAiRpm(1000);
    setAiGear(1);
    setAiNosLevel(100);
    setAiIsNosActive(false);
    setAiFinished(false);
    setAiFinishTime(null);

    engineAudio.startEngine(
      (currentVehicle?.engineType as any) || "Twin-Turbo V6",
      currentVehicle?.manufacturer,
      currentVehicle?.model
    );
    engineAudio.playCountdownBeep(false);

    // Sequence: Pre-Stage (0ms) -> Stage (550ms) -> Amber 1 (1100ms) -> Amber 2 (1650ms) -> Amber 3 (2200ms) -> Green! (2750ms)
    const t1 = setTimeout(() => {
      if (physicsRef.current.countdownState === "foul") return;
      physicsRef.current.countdownState = "stage";
      setCountdownState("stage");
      engineAudio.playCountdownBeep(false);

      const t2 = setTimeout(() => {
        if (physicsRef.current.countdownState === "foul") return;
        physicsRef.current.countdownState = "amber1";
        setCountdownState("amber1");
        engineAudio.playCountdownBeep(false);

        const t3 = setTimeout(() => {
          if (physicsRef.current.countdownState === "foul") return;
          physicsRef.current.countdownState = "amber2";
          setCountdownState("amber2");
          engineAudio.playCountdownBeep(false);

          const t4 = setTimeout(() => {
            if (physicsRef.current.countdownState === "foul") return;
            physicsRef.current.countdownState = "amber3";
            setCountdownState("amber3");
            engineAudio.playCountdownBeep(false);

            const t5 = setTimeout(() => {
              if (physicsRef.current.countdownState === "foul") return;
              physicsRef.current.countdownState = "green";
              physicsRef.current.greenLightTime = performance.now();
              setCountdownState("green");
              engineAudio.playCountdownBeep(true);
              setShiftFeedback("🟢 GREEN LIGHT! LAUNCH!");
            }, 550);
            countdownTimerRef.current.push(t5);
          }, 550);
          countdownTimerRef.current.push(t4);
        }, 550);
        countdownTimerRef.current.push(t3);
      }, 550);
      countdownTimerRef.current.push(t2);
    }, 550);
    countdownTimerRef.current.push(t1);

  }, [aiRival, currentVehicle]);

  // Re-stage run
  const stageRun = useCallback(() => {
    startCountdownSequence();
  }, [startCountdownSequence]);

  // Automatically stage and prepare drag race ONLY while actively in Drag Strip mode
  useEffect(() => {
    if (!isRaceActive || trackMode !== "drag") {
      clearCountdownTimers();
      engineAudio.stopEngine();
      return;
    }
    const t = setTimeout(() => {
      startCountdownSequence();
    }, 250);
    return () => {
      clearTimeout(t);
      clearCountdownTimers();
      engineAudio.stopEngine();
    };
  }, [isRaceActive, trackMode, startCountdownSequence]);

  // Shift logic
  const handleUpshift = useCallback(() => {
    const p = physicsRef.current;
    if (p.isFinished) return;
    if (p.gear < 7) {
      const currentShiftRpm = p.rpm;
      let quality: "perfect" | "good" | "early" | "bad" = "good";
      let msg = "GOOD SHIFT!";

      if (currentShiftRpm >= 7200 && currentShiftRpm <= 8100) {
        quality = "perfect";
        msg = "🔥 PERFECT SHIFT! TORQUE PEAK!";
        p.nosLevel = Math.min(100, p.nosLevel + 10);
      } else if (currentShiftRpm < 5500) {
        quality = "early";
        msg = "⚠️ EARLY SHIFT - ENGINE BOGGED";
      } else if (currentShiftRpm > 8300) {
        quality = "bad";
        msg = "🚨 REV LIMITER HIT! POWER CUT";
      }

      setShiftQuality(quality);
      setShiftFeedback(msg);

      const nextGear = Math.min(7, p.gear + 1);
      const curRatio = getGearConfig(p.gear).ratio || 1.0;
      const nextRatio = getGearConfig(nextGear).ratio || 1.0;
      const ratioDrop = nextRatio / curRatio;
      
      p.gear = nextGear;
      p.rpm = Math.max(2500, Math.round(currentShiftRpm * ratioDrop));
      setCurrentGear(nextGear);
      setRpm(p.rpm);

      engineAudio.playTurboBlowoff();
      engineAudio.playExhaustCrackle();

      setTimeout(() => setShiftFeedback(""), 1500);
    }
  }, []);

  const handleDownshift = useCallback(() => {
    const p = physicsRef.current;
    if (p.isFinished) return;
    if (p.gear > 1) {
      const prevGear = p.gear - 1;
      p.gear = prevGear;
      p.rpm = Math.min(8800, p.rpm + 2200);
      setCurrentGear(prevGear);
      setRpm(p.rpm);
      engineAudio.playExhaustCrackle();
      setShiftFeedback("DOWNSHIFTED");
      setTimeout(() => setShiftFeedback(""), 1000);
    }
  }, []);

  // Keyboard Event Listeners (only active in Drag Strip race mode)
  useEffect(() => {
    if (!isRaceActive || trackMode !== "drag") return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (["Space", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(e.code)) {
        e.preventDefault();
      }

      if (keysPressed.current[e.code]) return;
      keysPressed.current[e.code] = true;

      if (e.code === "KeyW" || e.code === "ArrowUp") {
        physicsRef.current.isThrottleActive = true;
        setIsThrottleActive(true);
        if (physicsRef.current.countdownState === "idle") {
          stageRun();
        }
      }
      if (e.code === "KeyS" || e.code === "ArrowDown") {
        physicsRef.current.isBrakeActive = true;
        setIsBrakeActive(true);
      }
      if (e.code === "ShiftLeft" || e.code === "ShiftRight" || e.code === "KeyE" || e.code === "ArrowRight") {
        handleUpshift();
      }
      if (e.code === "ControlLeft" || e.code === "ControlRight" || e.code === "KeyQ" || e.code === "ArrowLeft") {
        handleDownshift();
      }
      if (e.code === "KeyN") {
        if (!physicsRef.current.isNosActive && physicsRef.current.nosLevel > 0) {
          engineAudio.playNitrousBoost();
        }
        physicsRef.current.isNosActive = true;
        setIsNosActive(true);
      }
      if (e.code === "KeyR" || e.code === "Space") {
        stageRun();
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      keysPressed.current[e.code] = false;
      if (e.code === "KeyW" || e.code === "ArrowUp") {
        physicsRef.current.isThrottleActive = false;
        setIsThrottleActive(false);
      }
      if (e.code === "KeyS" || e.code === "ArrowDown") {
        physicsRef.current.isBrakeActive = false;
        setIsBrakeActive(false);
      }
      if (e.code === "KeyN") {
        physicsRef.current.isNosActive = false;
        setIsNosActive(false);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("keyup", handleKeyUp);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("keyup", handleKeyUp);
    };
  }, [isRaceActive, trackMode, handleUpshift, handleDownshift, stageRun]);

  // Unified High-Performance 60FPS Physics & Canvas Rendering Loop (Drag Strip only)
  useEffect(() => {
    if (!isRaceActive || trackMode !== "drag") return;
    let animFrame: number;
    let lastTime = performance.now();
    let lastUiSyncTime = 0;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // Handle canvas dimensions with DPR caching
    let lastW = 0;
    let lastH = 0;

    const resizeCanvasIfNeeded = () => {
      const w = canvas.clientWidth || 800;
      const h = canvas.clientHeight || 260;
      if (w !== lastW || h !== lastH) {
        const dpr = Math.min(2, window.devicePixelRatio || 1.5);
        canvas.width = w * dpr;
        canvas.height = h * dpr;
        lastW = w;
        lastH = h;
      }
    };

    resizeCanvasIfNeeded();

    const loop = (time: number) => {
      const dt = Math.min(0.05, (time - lastTime) / 1000); // capped delta time in seconds
      lastTime = time;

      const p = physicsRef.current;
      const curWeather = p.weather;
      const aiActive = p.isAiEnabled;

      // Update flying birds
      birdsRef.current.forEach(bird => {
        bird.x += bird.speed * 0.8;
        bird.wingPhase += 0.25;
        if (bird.x > 1400) {
          bird.x = -100;
          bird.y = 20 + Math.random() * 50;
        }
      });

      // Update splash particles
      if (splashParticlesRef.current.length > 0) {
        splashParticlesRef.current.forEach(sp => {
          sp.x += sp.vx * dt * 60;
          sp.y += sp.vy * dt * 60;
          sp.vy += 0.35 * dt * 60; // Gravity
          sp.alpha -= 1.8 * dt;
        });
        splashParticlesRef.current = splashParticlesRef.current.filter(sp => sp.alpha > 0);
      }

      // --- PHYSICS EXECUTION ---
      if (!p.isFinished) {
        const throttleInput = p.isThrottleActive || keysPressed.current["KeyW"] || keysPressed.current["ArrowUp"];
        const brakeInput = p.isBrakeActive || keysPressed.current["KeyS"] || keysPressed.current["ArrowDown"];
        const nosRequested = p.isNosActive || keysPressed.current["KeyN"];

        // 1. False Start / Early Launch Lock
        if (throttleInput && (p.countdownState === "amber1" || p.countdownState === "amber2" || p.countdownState === "amber3" || p.countdownState === "stage" || p.countdownState === "pre-stage")) {
          p.countdownState = "foul";
          setCountdownState("foul");
          setShiftFeedback("🚨 RED LIGHT FOUL! JUMP START DETECTED!");
          setShiftQuality("bad");
          engineAudio.playTireSqueal();
          clearCountdownTimers();
        }

        // 2. Idle State Revving (Staged at start line, no track acceleration until lights start)
        if (p.countdownState === "idle") {
          if (throttleInput) {
            p.rpm = Math.min(4800, p.rpm + dt * 5000);
            if (p.rpm > 4400 && Math.random() > 0.6) engineAudio.playExhaustCrackle();
          } else {
            p.rpm = Math.max(1000, p.rpm - dt * 3200);
          }
          p.speedMph = 0;
          p.distanceFeet = 0;
        } 
        // 3. Foul State (Disqualified / Locked until re-staged)
        else if (p.countdownState === "foul") {
          p.speedMph = 0;
          p.distanceFeet = 0;
          p.rpm = Math.max(1000, p.rpm - dt * 3500);
        }
        // 4. Pre-Stage to Amber 3 (Holding clutch at starting tree)
        else if (p.countdownState !== "green") {
          if (throttleInput) {
            p.rpm = Math.min(5200, p.rpm + dt * 6000); // 2-step launch control rev bounce
          } else {
            p.rpm = Math.max(1000, p.rpm - dt * 3000);
          }
          p.speedMph = 0;
          p.distanceFeet = 0;
        }
        // 5. GREEN LIGHT: Official Race Acceleration
        else if (p.countdownState === "green") {
          // Calculate reaction time on initial throttle press
          if (throttleInput && p.isStaged && p.greenLightTime && p.reactionTime === null) {
            const rt = (performance.now() - p.greenLightTime) / 1000;
            p.reactionTime = rt;
            setReactionTime(rt);
          }

          let nosBoosting = false;
          if (nosRequested && p.nosLevel > 0 && p.distanceFeet > 0) {
            nosBoosting = true;
            p.nosLevel = Math.max(0, p.nosLevel - dt * 25);
          }

          const gearConfig = getGearConfig(p.gear);

          // Braking takes priority
          if (brakeInput) {
            p.speedMph = Math.max(0, p.speedMph - dt * 95);
            p.rpm = Math.max(1000, p.rpm - dt * 5000);
            if (p.speedMph > 20 && Math.random() > 0.82) {
              engineAudio.playTireSqueal();
            }
          } else if (throttleInput || nosBoosting) {
            if (p.isStaged) {
              p.isStaged = false;
              setIsStaged(false);
              engineAudio.playTireSqueal();
            }

            const accelPower = (70 / gearConfig.gear) * (nosBoosting ? 1.6 : 1.0);

            // RPM calculation
            const rpmInc = (dt * 4500) / gearConfig.ratio;
            p.rpm = p.rpm + rpmInc;
            if (p.rpm > 8500) {
              engineAudio.playExhaustCrackle();
              p.rpm = 8300 + Math.random() * 250;
            }

            // Speed calculation
            const maxGearSpeed = gearConfig.maxSpeedMph * (nosBoosting ? 1.15 : 1.0);
            const targetSpeed = (p.rpm / 8500) * maxGearSpeed;
            p.speedMph = Math.min(290, p.speedMph + (targetSpeed - p.speedMph) * dt * 2.5 + accelPower * dt);

            if (p.speedMph >= 60 && !p.zeroToSixtyTime && p.elapsedTimeMs > 0) {
              p.zeroToSixtyTime = p.elapsedTimeMs / 1000;
              setZeroToSixtyTime(p.zeroToSixtyTime);
            }
          } else {
            p.rpm = Math.max(1000, p.rpm - dt * 3000);
            p.speedMph = Math.max(0, p.speedMph - dt * 15);
          }

          // Distance tracking & Puddle splashes
          if (!p.isStaged) {
            p.elapsedTimeMs += dt * 1000;
            const feetDelta = p.speedMph * 1.46667 * dt;
            const nextDist = p.distanceFeet + feetDelta;

            // Check if player crossed a rain puddle
            if (curWeather === "rain" && p.speedMph > 20) {
              trackPuddles.forEach(puddlePos => {
                if (p.distanceFeet <= puddlePos && nextDist >= puddlePos) {
                  engineAudio.playWaterSplash();
                  for (let i = 0; i < 16; i++) {
                    splashParticlesRef.current.push({
                      x: 200 + (Math.random() - 0.5) * 40,
                      y: 190,
                      vx: -3 - Math.random() * 5,
                      vy: -2 - Math.random() * 6,
                      radius: 1.5 + Math.random() * 3,
                      alpha: 0.9,
                      color: Math.random() > 0.4 ? "rgba(165, 243, 252, 0.8)" : "rgba(255, 255, 255, 0.9)"
                    });
                  }
                }
              });
            }

            // Track peak velocity reached
            if (p.speedMph > p.peakSpeedMph) {
              p.peakSpeedMph = p.speedMph;
            }

            // Splits (Time & Speed at each marker)
            if (nextDist >= 660 && p.distanceFeet < 660) {
              p.eighthMileTime = p.elapsedTimeMs / 1000;
              p.eighthMileMph = p.speedMph;
              setEighthMileTime(p.eighthMileTime);
              setEighthMileMph(p.eighthMileMph);
            }
            if (nextDist >= 1320 && p.distanceFeet < 1320) {
              p.quarterMileTime = p.elapsedTimeMs / 1000;
              p.quarterMileMph = p.speedMph;
              setQuarterMileTime(p.quarterMileTime);
              setQuarterMileMph(p.quarterMileMph);
            }
            if (nextDist >= 2640 && p.distanceFeet < 2640) {
              p.halfMileTime = p.elapsedTimeMs / 1000;
              p.halfMileMph = p.speedMph;
              setHalfMileTime(p.halfMileTime);
              setHalfMileMph(p.halfMileMph);
            }

            // 1-Mile Finish Line
            if (nextDist >= TOTAL_DISTANCE_FEET && p.distanceFeet < TOTAL_DISTANCE_FEET) {
              p.isFinished = true;
              p.trapSpeedMph = p.speedMph;
              p.finishTimeSec = p.elapsedTimeMs / 1000;
              setIsFinished(true);
              setTrapSpeedMph(p.speedMph);
              setPeakSpeedMph(p.peakSpeedMph);
              setFinishTimeSec(p.finishTimeSec);
              engineAudio.playExhaustCrackle();
              setTimeout(() => {
                if (physicsRef.current.isFinished) {
                  engineAudio.stopEngine();
                }
              }, 650);

              if (p.reactionTime !== null) {
              }

              const playerTimeSec = p.elapsedTimeMs / 1000;
              const finalTimeStr = playerTimeSec.toFixed(3) + "s";
              const carName = currentVehicle ? `${currentVehicle.manufacturer} ${currentVehicle.model}` : "TimedCarbon Spec GT";

              let opResult = "SOLO RUN";
              if (aiActive) {
                if (!p.aiFinished || playerTimeSec < (p.aiFinishTime || 999)) {
                  const margin = p.aiFinishTime ? (p.aiFinishTime - playerTimeSec).toFixed(2) : "0.50";
                  opResult = `VICTORY (+${margin}s)`;
                } else {
                  const margin = (playerTimeSec - (p.aiFinishTime || 999)).toFixed(2);
                  opResult = `DEFEAT (-${margin}s)`;
                }
              }

              setRunLogs(logs => [
                {
                  id: `${Date.now()}-${Math.random().toString(36).substring(2, 9)}`,
                  carName: carName,
                  time: finalTimeStr,
                  trapSpeed: Math.round(p.speedMph * 10) / 10,
                  quarterMile: p.quarterMileTime ? p.quarterMileTime.toFixed(3) + "s" : "N/A",
                  opponentResult: opResult,
                  date: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
                },
                ...logs.slice(0, 4)
              ]);

              setShiftFeedback("🏆 1-MILE FINISH LINE CROSSED!");

              // Persist run time to Global Leaderboard for Drag Strip
              try {
                const existingSaved = localStorage.getItem("genesis_lap_records");
                let recordsList = existingSaved ? JSON.parse(existingSaved) : [];
                if (Array.isArray(recordsList)) {
                  const playerTimeMs = Math.round(playerTimeSec * 1000);
                  const playerIdx = recordsList.findIndex((r: any) => r.trackId === "drag-strip" && (r.isPlayer || r.username.includes("You")));
                  const newRec = {
                    id: `rec-ds-user-${Date.now()}`,
                    rank: 99,
                    username: `${playerProfile.username || "01 Nova"} (You)`,
                    avatar: playerProfile.avatarUrl || "/avatars/01_nova.jpg",
                    crewTag: "AVG",
                    trackId: "drag-strip",
                    trackName: "1-MILE TIMED CARBON STRIP",
                    lapTime: finalTimeStr,
                    lapTimeMs: playerTimeMs,
                    sectors: { 
                      s1: (playerTimeSec * 0.15).toFixed(3) + " (60FT)", 
                      s2: p.quarterMileTime ? p.quarterMileTime.toFixed(3) + " (1/4M)" : (playerTimeSec * 0.44).toFixed(3), 
                      s3: p.halfMileTime ? p.halfMileTime.toFixed(3) + " (1/2M)" : (playerTimeSec * 0.72).toFixed(3) 
                    },
                    carName: currentVehicle ? `${currentVehicle.manufacturer} ${currentVehicle.model}` : "Kestrel 667 GT2",
                    carClass: currentVehicle?.class || "A",
                    carCpr: currentVehicle?.totalCPR || 765,
                    topSpeedMph: Math.round(p.speedMph * 10) / 10,
                    engineType: (currentVehicle?.engineType as string) || "Twin-Turbo V6",
                    weather: curWeather,
                    verified: true,
                    txHash: `TC-LOG-${Math.floor(100000 + Math.random() * 899999)}`,
                    date: new Date().toISOString().split("T")[0],
                    isPlayer: true,
                    ghostTelemetry: []
                  };

                  if (playerIdx === -1) {
                    recordsList.push(newRec);
                  } else if (playerTimeMs < recordsList[playerIdx].lapTimeMs) {
                    recordsList[playerIdx] = newRec;
                  }
                  localStorage.setItem("genesis_lap_records", JSON.stringify(recordsList));
                }
              } catch (e) {
                console.warn("Failed to record drag strip time to leaderboard:", e);
              }
            }

            p.distanceFeet = Math.min(TOTAL_DISTANCE_FEET, nextDist);
          }

          // AI Opponent Simulation
          if (aiActive && !p.aiFinished && p.greenLightTime) {
            const timeSinceGreen = (performance.now() - p.greenLightTime) / 1000;
            if (timeSinceGreen >= (p.aiReactionDelay || 0.2)) {
              if (!p.aiLaunched) p.aiLaunched = true;

              if (p.aiRpm >= (aiRival?.shiftRpm || 7600) && p.aiGear < 7) {
                p.aiGear = Math.min(7, p.aiGear + 1);
                p.aiRpm = 3600;
              }

              let aiNos = false;
              if (p.aiGear >= 3 && p.aiNosLevel > 0) {
                aiNos = true;
                p.aiIsNosActive = true;
                p.aiNosLevel = Math.max(0, p.aiNosLevel - dt * 22);
              } else {
                p.aiIsNosActive = false;
              }

              const aiGearConfig = getGearConfig(p.aiGear);
              p.aiRpm = Math.min(8400, p.aiRpm + (dt * 4300) / aiGearConfig.ratio);

              const targetAiSpeed = (p.aiRpm / 8400) * aiGearConfig.maxSpeedMph * (aiNos ? 1.14 : 1.0);
              const accel = (68 / aiGearConfig.gear) * (aiNos ? 1.5 : 1.0);
              p.aiSpeedMph = Math.min(285, p.aiSpeedMph + (targetAiSpeed - p.aiSpeedMph) * dt * 2.2 + accel * dt);

              const aiFeetDelta = p.aiSpeedMph * 1.46667 * dt;
              const nextAiDist = p.aiDistanceFeet + aiFeetDelta;
              if (nextAiDist >= TOTAL_DISTANCE_FEET && p.aiDistanceFeet < TOTAL_DISTANCE_FEET) {
                p.aiFinished = true;
                p.aiFinishTime = p.elapsedTimeMs / 1000;
                setAiFinished(true);
                setAiFinishTime(p.aiFinishTime);
              }
              p.aiDistanceFeet = Math.min(TOTAL_DISTANCE_FEET, nextAiDist);
            }
          }
        }
      }

      // --- THROTTLED REACT UI SYNC (30Hz) ---
      if (time - lastUiSyncTime > 33) {
        lastUiSyncTime = time;
        setSpeedMph(p.speedMph);
        setPeakSpeedMph(p.peakSpeedMph);
        setRpm(p.rpm);
        setDistanceFeet(p.distanceFeet);
        setElapsedTimeMs(p.elapsedTimeMs);
        setNosLevel(p.nosLevel);
        setAiDistanceFeet(p.aiDistanceFeet);
        setAiSpeedMph(p.aiSpeedMph);
        setAiRpm(p.aiRpm);
        setAiGear(p.aiGear);
        setAiNosLevel(p.aiNosLevel);
        setAiIsNosActive(p.aiIsNosActive);
      }

      // --- DIRECT HIGH-PERFORMANCE 2D CANVAS DRAWING ---
      resizeCanvasIfNeeded();
      const dpr = Math.min(2, window.devicePixelRatio || 1.5);
      const w = canvas.width / dpr;
      const h = canvas.height / dpr;

      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, w, h);

      // 1. Starry Night Skybox Gradient
      const timeNow = Date.now();
      const skyGrad = ctx.createLinearGradient(0, 0, 0, h * 0.55);
      if (curWeather === "rain") {
        skyGrad.addColorStop(0, "#05070e");
        skyGrad.addColorStop(1, "#0f172a");
      } else if (curWeather === "fog") {
        skyGrad.addColorStop(0, "#090d16");
        skyGrad.addColorStop(1, "#1e293b");
      } else if (curWeather === "sandstorm") {
        skyGrad.addColorStop(0, "#1c1308");
        skyGrad.addColorStop(1, "#451a03");
      } else if (curWeather === "snow") {
        skyGrad.addColorStop(0, "#080c18");
        skyGrad.addColorStop(1, "#1e2238");
      } else {
        skyGrad.addColorStop(0, "#030612");
        skyGrad.addColorStop(0.55, "#0d1633");
        skyGrad.addColorStop(1, "#1e1b4b");
      }
      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, w, h * 0.55);

      // Twinkling Starfield & 4-Point Sparkle Stars + Night Moon
      if (curWeather !== "sandstorm") {
        const starCount = 58;
        for (let s = 0; s < starCount; s++) {
          const sx = ((s * 97 + p.distanceFeet * 0.04) % (w + 40)) - 20;
          const sy = ((s * 53) % (h * 0.42)) + 10;
          const twinkle = 0.35 + 0.55 * Math.sin(timeNow * 0.0022 + s * 1.3);
          const starRadius = s % 9 === 0 ? 1.9 : s % 3 === 0 ? 1.2 : 0.8;
          ctx.fillStyle = `rgba(226, 232, 240, ${twinkle.toFixed(2)})`;
          ctx.beginPath();
          ctx.arc(sx < 0 ? sx + w : sx, sy, starRadius, 0, Math.PI * 2);
          ctx.fill();

          if (s % 14 === 0) {
            const xPos = sx < 0 ? sx + w : sx;
            ctx.strokeStyle = `rgba(186, 230, 253, ${(twinkle * 0.8).toFixed(2)})`;
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(xPos - 5, sy);
            ctx.lineTo(xPos + 5, sy);
            ctx.moveTo(xPos, sy - 5);
            ctx.lineTo(xPos, sy + 5);
            ctx.stroke();
          }
        }

        // Moon glow halo
        const moonX = w * 0.82;
        const moonY = h * 0.14;
        const moonGlow = ctx.createRadialGradient(moonX, moonY, 8, moonX, moonY, 64);
        moonGlow.addColorStop(0, "rgba(248, 250, 252, 0.92)");
        moonGlow.addColorStop(0.25, "rgba(186, 230, 253, 0.38)");
        moonGlow.addColorStop(1, "rgba(15, 23, 42, 0)");
        ctx.fillStyle = moonGlow;
        ctx.beginPath();
        ctx.arc(moonX, moonY, 64, 0, Math.PI * 2);
        ctx.fill();
      }

      // Drifting Multi-Puff Clouds across upper skybox
      for (let c = 0; c < 6; c++) {
        const cloudDrift = ((c * 240 + timeNow * 0.012 - p.distanceFeet * 0.18) % (w + 260)) - 130;
        const cx = cloudDrift < -130 ? cloudDrift + w + 260 : cloudDrift;
        const cy = h * (0.1 + (c % 3) * 0.09);
        ctx.fillStyle = curWeather === "rain" ? "rgba(30, 41, 59, 0.52)" : "rgba(148, 163, 184, 0.16)";
        ctx.beginPath();
        ctx.arc(cx, cy, 22, 0, Math.PI * 2);
        ctx.arc(cx + 22, cy - 6, 26, 0, Math.PI * 2);
        ctx.arc(cx + 48, cy, 20, 0, Math.PI * 2);
        ctx.fill();
      }

      // 2. Parallax Skyline
      ctx.fillStyle = curWeather === "sandstorm" ? "#291508" : "#131326";
      const bgOffset = (p.distanceFeet * 1.5) % w;
      for (let i = -1; i < 3; i++) {
        const bx = i * w - bgOffset * 0.15;
        ctx.beginPath();
        ctx.moveTo(bx, h * 0.55);
        ctx.lineTo(bx + 60, h * 0.32);
        ctx.lineTo(bx + 140, h * 0.38);
        ctx.lineTo(bx + 230, h * 0.22);
        ctx.lineTo(bx + 330, h * 0.42);
        ctx.lineTo(bx + w, h * 0.55);
        ctx.closePath();
        ctx.fill();
      }

      // Lush Grassy Trackside Strip below Skyline & Bleacher Grandstands + Cheering Crowd
      ctx.fillStyle = curWeather === "snow" ? "#334155" : curWeather === "sandstorm" ? "#451a03" : "#113b22";
      ctx.fillRect(0, h * 0.51, w, h * 0.045);
      ctx.fillStyle = curWeather === "snow" ? "#64748b" : "#166534";
      for (let gx = 0; gx < w; gx += 18) {
        const tuftX = (gx - ((p.distanceFeet * 3.5) % 18) + w) % w;
        ctx.fillRect(tuftX, h * 0.51 - 3, 2, 4);
      }

      // Bleacher Crowd & Overhead Stadium Light Towers along horizon
      const bleacherOffset = (p.distanceFeet * 4) % 320;
      for (let tx = -320; tx < w + 320; tx += 160) {
        const curX = tx - bleacherOffset;
        const baseY = h * 0.55;

        // Stadium Light Pole + Volumetric Floodlight Cone
        ctx.strokeStyle = "#475569";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(curX + 20, baseY);
        ctx.lineTo(curX + 20, baseY - 72);
        ctx.stroke();

        ctx.fillStyle = "#fef08a";
        ctx.fillRect(curX + 12, baseY - 75, 16, 5);

        const coneGrad = ctx.createLinearGradient(curX + 20, baseY - 70, curX + 20, baseY + h * 0.35);
        coneGrad.addColorStop(0, "rgba(254, 240, 138, 0.22)");
        coneGrad.addColorStop(1, "rgba(56, 189, 248, 0.0)");
        ctx.fillStyle = coneGrad;
        ctx.beginPath();
        ctx.moveTo(curX + 14, baseY - 70);
        ctx.lineTo(curX + 26, baseY - 70);
        ctx.lineTo(curX + 90, baseY + h * 0.35);
        ctx.lineTo(curX - 50, baseY + h * 0.35);
        ctx.closePath();
        ctx.fill();

        // Cheering Grandstand Section (3 rows of colorful spectators)
        ctx.fillStyle = "#0f172a";
        ctx.fillRect(curX + 42, baseY - 24, 96, 24);
        ctx.strokeStyle = "#334155";
        ctx.lineWidth = 1;
        ctx.strokeRect(curX + 42, baseY - 24, 96, 24);

        const fanColors = ["#38bdf8", "#f43f5e", "#facc15", "#f8fafc", "#a855f7"];
        for (let row = 0; row < 2; row++) {
          for (let col = 0; col < 10; col++) {
            const fanX = curX + 47 + col * 9;
            const bounce = Math.sin(timeNow * 0.009 + col * 1.3 + row * 2.1) * 1.8;
            ctx.fillStyle = fanColors[(col + row) % fanColors.length];
            ctx.beginPath();
            ctx.arc(fanX, baseY - 17 + row * 9 + bounce, 2.4, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }

      // 3. Parallax Trees
      const treeOffset = (p.distanceFeet * 4) % 240;
      for (let tx = -240; tx < w + 240; tx += 120) {
        const curX = tx - treeOffset;
        const treeBaseY = h * 0.55;
        ctx.strokeStyle = "#1e1b2e";
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(curX, treeBaseY);
        ctx.lineTo(curX + 6, treeBaseY - 36);
        ctx.stroke();

        ctx.fillStyle = curWeather === "rain" ? "#064e3b" : curWeather === "snow" ? "#94a3b8" : "#0f766e";
        ctx.beginPath();
        ctx.arc(curX + 6, treeBaseY - 42, 14, 0, Math.PI * 2);
        ctx.fill();
      }

      // 4. Animated Birds
      ctx.strokeStyle = "#e2e8f0";
      ctx.lineWidth = 1.6;
      birdsRef.current.forEach(bird => {
        const bx = bird.x;
        const by = bird.y;
        const wingDrop = Math.sin(bird.wingPhase) * bird.size;
        ctx.beginPath();
        ctx.moveTo(bx - bird.size * 2, by + wingDrop);
        ctx.quadraticCurveTo(bx - bird.size, by - bird.size * 0.5, bx, by);
        ctx.quadraticCurveTo(bx + bird.size, by - bird.size * 0.5, bx + bird.size * 2, by + wingDrop);
        ctx.stroke();
      });

      // 5. Asphalt Dual-Lane Track Bed
      const trackY = h * 0.55;
      const trackH = h * 0.45;
      const laneHeight = trackH * 0.45;

      ctx.fillStyle = curWeather === "rain" ? "#0b0d11" : "#11141a";
      ctx.fillRect(0, trackY, w, trackH);

      // Wet Sheen
      if (curWeather === "rain") {
        const wetGrad = ctx.createLinearGradient(0, trackY, 0, trackY + trackH);
        wetGrad.addColorStop(0, "rgba(56, 189, 248, 0.05)");
        wetGrad.addColorStop(0.5, "rgba(147, 51, 234, 0.08)");
        wetGrad.addColorStop(1, "rgba(0, 0, 0, 0.6)");
        ctx.fillStyle = wetGrad;
        ctx.fillRect(0, trackY, w, trackH);
      }

      // 6. Tire Wall Barriers with Stars
      const drawTireWall = (yPos: number) => {
        const tireW = 28;
        const tireH = 12;
        const offset = (p.distanceFeet * 10) % (tireW * 2);
        for (let x = -tireW * 2; x < w + tireW * 2; x += tireW) {
          const tx = x - offset;
          ctx.fillStyle = "#18181b";
          ctx.fillRect(tx, yPos, tireW - 2, tireH);
          ctx.fillStyle = "#27272a";
          ctx.fillRect(tx + 2, yPos + 2, tireW - 6, tireH - 4);

          if (Math.abs(Math.floor((tx + offset) / tireW)) % 2 === 0) {
            ctx.fillStyle = "#facc15";
            ctx.beginPath();
            ctx.arc(tx + tireW / 2 - 1, yPos + tireH / 2, 2.5, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      };

      drawTireWall(trackY);
      drawTireWall(trackY + trackH - 12);

      // Mid-track Lane Divider
      ctx.fillStyle = "#38bdf8";
      const laneDashW = 30;
      const laneDashGap = 25;
      const laneOffset = (p.distanceFeet * 12) % (laneDashW + laneDashGap);
      for (let x = -laneDashW; x < w + laneDashW; x += laneDashW + laneDashGap) {
        ctx.fillRect(x - laneOffset, trackY + laneHeight, laneDashW, 2);
      }

      // 7. Rain Puddles
      if (curWeather === "rain") {
        trackPuddles.forEach(puddleFeet => {
          const feetFromCar = puddleFeet - p.distanceFeet;
          const puddleX = w * 0.25 + feetFromCar * 1.8;
          if (puddleX > -100 && puddleX < w + 100) {
            ctx.fillStyle = "rgba(14, 165, 233, 0.35)";
            ctx.beginPath();
            ctx.ellipse(puddleX, trackY + laneHeight + 25, 45, 12, 0, 0, Math.PI * 2);
            ctx.fill();
          }
        });
      }

      // 8. Traffic Light / Christmas Tree
      const startLineFeetFromCar = 0 - p.distanceFeet;
      const treeX = w * 0.25 + startLineFeetFromCar * 1.8 - 40;

      if (treeX > -150 && treeX < w + 150) {
        ctx.fillStyle = "#1e293b";
        ctx.fillRect(treeX + 12, trackY - 140, 6, 140);
        ctx.fillStyle = "#090d16";
        ctx.strokeStyle = "#475569";
        ctx.lineWidth = 2;
        ctx.fillRect(treeX, trackY - 130, 30, 95);
        ctx.strokeRect(treeX, trackY - 130, 30, 95);

        const st = p.countdownState;
        const isPreStage = st === "pre-stage" || st === "stage" || st === "amber1" || st === "amber2" || st === "amber3" || st === "green";
        const isStage = st === "stage" || st === "amber1" || st === "amber2" || st === "amber3" || st === "green";
        const isA1 = st === "amber1" || st === "amber2" || st === "amber3" || st === "green";
        const isA2 = st === "amber2" || st === "amber3" || st === "green";
        const isA3 = st === "amber3" || st === "green";
        const isGreen = st === "green";
        const isRed = st === "foul";

        // Pre-Stage
        ctx.fillStyle = isPreStage ? "#ffffff" : "#334155";
        ctx.beginPath(); ctx.arc(treeX + 15, trackY - 118, 4, 0, Math.PI * 2); ctx.fill();
        // Stage
        ctx.fillStyle = isStage ? "#00f0ff" : "#1e293b";
        ctx.beginPath(); ctx.arc(treeX + 15, trackY - 106, 4, 0, Math.PI * 2); ctx.fill();
        // Amber 1
        ctx.fillStyle = isA1 ? "#f59e0b" : "#451a03";
        ctx.beginPath(); ctx.arc(treeX + 15, trackY - 94, 4.5, 0, Math.PI * 2); ctx.fill();
        // Amber 2
        ctx.fillStyle = isA2 ? "#f59e0b" : "#451a03";
        ctx.beginPath(); ctx.arc(treeX + 15, trackY - 82, 4.5, 0, Math.PI * 2); ctx.fill();
        // Amber 3
        ctx.fillStyle = isA3 ? "#f59e0b" : "#451a03";
        ctx.beginPath(); ctx.arc(treeX + 15, trackY - 70, 4.5, 0, Math.PI * 2); ctx.fill();
        // Green
        ctx.fillStyle = isGreen ? "#10b981" : "#064e3b";
        ctx.beginPath(); ctx.arc(treeX + 15, trackY - 58, 5, 0, Math.PI * 2); ctx.fill();
        // Red (Foul)
        ctx.fillStyle = isRed ? "#ef4444" : "#450a0a";
        ctx.beginPath(); ctx.arc(treeX + 15, trackY - 46, 5, 0, Math.PI * 2); ctx.fill();
      }

      // 9. Mile Markers
      const drawMileMarker = (markerFeet: number, label: string, color: string) => {
        const feetFromCar = markerFeet - p.distanceFeet;
        const markerX = w * 0.25 + feetFromCar * 1.8;
        if (markerX > -100 && markerX < w + 100) {
          ctx.strokeStyle = color;
          ctx.lineWidth = 3;
          ctx.strokeRect(markerX - 15, trackY - 100, 30, 100);
          ctx.fillStyle = color;
          ctx.fillRect(markerX - 40, trackY - 120, 80, 24);
          ctx.fillStyle = "#000";
          ctx.font = "bold 10px monospace";
          ctx.textAlign = "center";
          ctx.fillText(label, markerX, trackY - 104);

          if (markerFeet === TOTAL_DISTANCE_FEET) {
            ctx.fillStyle = "#ffffff";
            for (let cy = trackY; cy < trackY + trackH; cy += 12) {
              ctx.fillRect(markerX - 4, cy, 8, 6);
            }
          }
        }
      };

      drawMileMarker(1320, "1/4 MILE", "#00f0ff");
      drawMileMarker(2640, "1/2 MILE", "#a855f7");
      drawMileMarker(3960, "3/4 MILE", "#f59e0b");
      drawMileMarker(5280, "1.00 MILE FINISH", "#ef4444");

      // 10. Draw AI Opponent Car (Lane 1)
      if (aiActive) {
        const aiFeetFromPlayer = p.aiDistanceFeet - p.distanceFeet;
        const aiCarX = w * 0.25 + aiFeetFromPlayer * 1.8;
        const aiCarY = trackY + laneHeight * 0.58;

        if (aiCarX > -200 && aiCarX < w + 200) {
          const aiCosmetics = createDefaultCosmetics({
            paintColor: aiRival.paintColor,
            underglow: aiRival.underglow,
            spoiler: "Carbon GT Wing",
            exhaust: "Titanium Flame Burnt Tips"
          });
          const aiCarH = Math.min(68, Math.max(42, trackH * 0.38));
          const aiCarW = aiCarH * 3.4;

          ctx.save();
          ctx.globalAlpha = 0.92;
          drawVehicleToCanvas(ctx, aiCosmetics, {
            w,
            h,
            cx: aiCarX,
            cy: aiCarY - 10,
            carW: aiCarW,
            carH: aiCarH,
            manufacturer: aiRival.manufacturer,
            model: aiRival.model,
            showGlow: true,
            showXRayMechanical: false,
            isPlayingAudio: false,
            currentRpm: p.aiRpm,
            engineType: aiRival.engineType,
            isNosActive: p.aiIsNosActive,
            nosLevel: p.aiNosLevel,
            distanceFeet: p.aiDistanceFeet
          });
          ctx.fillStyle = "#ef4444";
          ctx.font = "bold 9px monospace";
          ctx.textAlign = "center";
          ctx.fillText(`[AI] ${aiRival.name}`, aiCarX, aiCarY - aiCarH - 6);
          ctx.restore();
        }
      }

      // 11. Draw Player Car (Lane 2)
      const playerCarX = w * 0.25;
      const playerCarY = trackY + laneHeight + laneHeight * 0.52;
      const carCosmetics = createDefaultCosmetics(currentVehicle?.cosmetics || {});
      const trackCarH = Math.min(78, Math.max(48, trackH * 0.44));
      const trackCarW = trackCarH * 3.4;

      drawVehicleToCanvas(ctx, carCosmetics, {
        w,
        h,
        cx: playerCarX,
        cy: playerCarY - 10,
        carW: trackCarW,
        carH: trackCarH,
        manufacturer: currentVehicle?.manufacturer || "Kestrel",
        model: currentVehicle?.model,
        showGlow: true,
        showXRayMechanical: false,
        isPlayingAudio: p.isThrottleActive,
        currentRpm: p.rpm,
        engineType: (currentVehicle?.engineType as any) || "Twin-Turbo V6",
        isNosActive: p.isNosActive,
        nosLevel: p.nosLevel,
        distanceFeet: p.distanceFeet
      });

      // 12. Water Splash Particles
      splashParticlesRef.current.forEach(sp => {
        ctx.fillStyle = sp.color;
        ctx.globalAlpha = Math.max(0, sp.alpha);
        ctx.beginPath();
        ctx.arc(sp.x, sp.y, sp.radius, 0, Math.PI * 2);
        ctx.fill();
      });

      // 13. Weather Particles
      if (curWeather === "rain") {
        ctx.strokeStyle = "rgba(186, 230, 253, 0.4)";
        ctx.lineWidth = 1.2;
        for (let i = 0; i < 40; i++) {
          const rx = (Math.random() * w);
          const ry = (Math.random() * h);
          ctx.beginPath();
          ctx.moveTo(rx, ry);
          ctx.lineTo(rx - 8, ry + 16);
          ctx.stroke();
        }
      }

      ctx.restore();

      animFrame = requestAnimationFrame(loop);
    };

    animFrame = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(animFrame);
    };
  }, [isRaceActive, trackMode, currentVehicle, aiRival, playerProfile]);

  // Calculations for Gauges
  const rpmPercent = Math.min(100, (rpm / 9000) * 100);
  const rpmAngle = -135 + (rpmPercent / 100) * 270;
  const formatTime = (ms: number) => {
    const sec = (ms / 1000).toFixed(3);
    return sec.padStart(6, "0");
  };

  const deltaFeet = Math.round(distanceFeet - aiDistanceFeet);

  // Racing requires a vehicle the player actually owns; never use the visual fallback car as a free starter.
  if (!hasOwnedVehicle) {
    return (
      <div className="max-w-3xl mx-auto py-10">
        <section className="rounded-3xl border border-cyan-400/25 bg-gradient-to-br from-slate-950 via-[#071523] to-slate-950 p-6 sm:p-8 space-y-4">
          <div className="text-[10px] font-mono font-black tracking-[.24em] uppercase text-cyan-300">Race Control · Driver Entry</div>
          <h1 className="text-2xl sm:text-3xl font-black text-white uppercase">Your first race starts in the showroom.</h1>
          <p className="max-w-xl text-sm leading-relaxed text-slate-300">You need to own a vehicle before entering a race. Follow your career contract, earn credits, choose your first car, then return here to race through the story.</p>
          <div className="flex flex-wrap gap-2 pt-2">
            <button type="button" onClick={() => setActiveTab("career")} className="px-4 py-3 rounded-xl bg-cyan-500 text-black text-xs font-black uppercase">Open Career</button>
            <button type="button" onClick={() => setActiveTab("contracts")} className="px-4 py-3 rounded-xl border border-white/15 bg-white/5 text-white text-xs font-bold uppercase">Browse Vehicles</button>
          </div>
        </section>
      </div>
    );
  }

  // If not currently in active race, show the dedicated Post-Race Results Page (when completed) or the Race Selection Lobby
  if (!isRaceActive) {
    if (serverRace?.status === "active") {
      const remainingSeconds = Math.ceil(Math.max(0, serverRace.remainingMs) / 1000);
      return (
        <div className="mx-auto max-w-3xl py-12">
          <div className="rounded-2xl border border-cyan-400/25 bg-[#080e18] p-6 sm:p-8">
            <div className="flex items-center gap-2 text-[10px] font-mono font-bold uppercase tracking-[.24em] text-cyan-300">
              <span className="h-2 w-2 animate-pulse rounded-full bg-cyan-300" /> Server race in progress
            </div>
            <h2 className="mt-3 text-2xl font-black uppercase text-white">{serverRace.trackName}</h2>
            <p className="mt-2 text-sm leading-6 text-slate-400">This race continues on the server even when you leave the game. It cannot be paused. Your result will be ready when the race finishes.</p>
            <div className="mt-6 flex items-end justify-between gap-4 border-t border-white/10 pt-5">
              <div><p className="text-[9px] font-mono uppercase tracking-widest text-slate-500">Estimated time remaining</p><p className="mt-1 text-3xl font-black tabular-nums text-white">{Math.floor(remainingSeconds / 60)}:{String(remainingSeconds % 60).padStart(2, "0")}</p></div>
              <span className="rounded-lg border border-cyan-400/20 bg-cyan-400/10 px-3 py-2 text-[10px] font-bold uppercase tracking-wider text-cyan-200">Running</span>
            </div>
            <p className="mt-4 text-[10px] text-slate-500">This screen updates automatically. You can safely close the game and return later.</p>
          </div>
        </div>
      );
    }
    if (completedRaceResult) {
      return (
        <RaceResultsPage
          summary={completedRaceResult}
          onWatchReplay={() => {
            setCompletedRaceResult(null);
            setActiveRaceConfig((prev) => ({ ...prev, isReplay: true }));
            setRaceAttemptKey((k) => k + 1);
            setIsRaceActive(true);
          }}
          onRaceAgain={() => {
            setCompletedRaceResult(null);
            setActiveRaceConfig((prev) => ({ ...prev, isReplay: false }));
            setRaceAttemptKey((k) => k + 1);
            setIsRaceActive(true);
          }}
          onReturnToLobby={() => setCompletedRaceResult(null)}
        />
      );
    }

    return (
      <div className="py-4 space-y-6 select-none" id="track-simulator-root">
        {raceServerError && <div role="alert" className="rounded-xl border border-rose-400/30 bg-rose-400/10 px-4 py-3 text-xs text-rose-200">{raceServerError}</div>}
        <RaceSelectionLobby
          currentVehicle={currentVehicle}
          onStartRace={handleStartRaceFromLobby}
          initialMode={trackMode}
          initialTrackId={activeRaceConfig.trackId}
        />
      </div>
    );
  }

  // Render clean automated 3D Grand Prix race view (never manual drag)
  if (trackMode !== "topdown") {
    const formattedTrackTitle =
      (activeRaceConfig.trackId || "neo-shinjuku")
        .replace(/-/g, " ")
        .replace(/\b\w/g, (c) => c.toUpperCase()) + " Circuit";

    return (
      <div className="py-2 space-y-4 select-none" id="track-simulator-root">
        <GrandPrix3DSimulator
          key={raceAttemptKey}
          onReturnToLobby={() => {
            race3DAudio.stop();
            engineAudio.stopEngine();
            setEngineTelemetry(undefined);
            if (serverRace?.status !== "active") setIsRaceActive(false);
          }}
          onRaceComplete={(summary) => {
            race3DAudio.stop();
            engineAudio.stopEngine();
            setEngineTelemetry(undefined);
            if (activeRaceConfig.isReplay) {
              setCompletedRaceResult(summary);
            }
            // The server session is authoritative; keep the race view mounted until it settles.
            if (serverRace?.status !== "active") setIsRaceActive(false);
          }}
          initialTrackId={activeRaceConfig.trackId}
          selectedVehicle={currentVehicle}
          isReplayMode={Boolean(activeRaceConfig.isReplay)}
          raceId={activeRaceConfig.raceEvent?.id}
          raceEvent={activeRaceConfig.raceEvent}
          resumeElapsedSeconds={serverRace?.status === "active" ? serverRace.elapsedSeconds || 0 : 0}
          spectateMode={Boolean(activeRaceConfig.spectateMode)}
          challengeId={activeRaceConfig.challengeId}
          onTelemetryUpdate={setEngineTelemetry}
        />

        <LiveTelemetryPanel
          isActive={isRaceActive}
          raceMode="3d-grandprix"
          vehicle={currentVehicle}
          trackName={activeRaceConfig.raceEvent?.title || formattedTrackTitle}
          liveTelemetry={engineTelemetry}
        />
      </div>
    );
  }

  if (trackMode === "topdown") {
    const formattedTrackTitle =
      (activeRaceConfig.trackId || "neo-shinjuku")
        .replace(/-/g, " ")
        .replace(/\b\w/g, (c) => c.toUpperCase()) + " Circuit";

    return (
      <div className="py-2 space-y-4 select-none" id="track-simulator-root">
        <TopDownCircuit 
          onReturnToLobby={() => {
            engineAudio.stopEngine();
            setEngineTelemetry(undefined);
            setIsRaceActive(false);
          }} 
          initialTrackId={activeRaceConfig.trackId}
          selectedVehicle={currentVehicle}
          onTelemetryUpdate={setEngineTelemetry}
        />

        <LiveTelemetryPanel
          isActive={isRaceActive}
          raceMode="topdown"
          vehicle={currentVehicle}
          trackName={formattedTrackTitle}
          liveTelemetry={engineTelemetry}
        />
      </div>
    );
  }

  return (
    <div className="space-y-6 py-6 select-none" id="track-simulator-root">
      {/* Top Header & Settings Control Row */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-glass p-4 rounded-xl border border-purple-500/20 shadow-xl shadow-purple-950/20">
        <div className="flex items-start sm:items-center gap-3">
          <button
            type="button"
            onClick={() => {
              clearCountdownTimers();
              engineAudio.stopEngine();
              setIsRaceActive(false);
            }}
            className="px-3 py-2 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-xs font-mono font-bold text-white flex items-center gap-1.5 cursor-pointer shrink-0"
          >
            <ChevronLeft className="w-4 h-4" />
            <span>Lobby</span>
          </button>
          <div>
            <h1 className="text-xl md:text-2xl font-black italic text-white uppercase tracking-wider flex items-center gap-2">
              <Gauge className="w-6 h-6 text-cyan-400" /> 1-MILE DRAG TEST STRIP
            </h1>
            <p className="text-xs text-slate-400">
              Test vehicle launch, quarter-mile, half-mile, and 1-mile trap speed telemetry.
            </p>
          </div>
        </div>

        {/* Controls: Mode Toggle, Weather & AI Toggle */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Solo Test vs AI Rival Toggle */}
          <button
            type="button"
            onClick={() => {
              setIsAiEnabled((prev) => !prev);
              stageRun();
            }}
            className={`px-3 py-1.5 rounded-lg border text-[11px] font-mono font-bold cursor-pointer transition-colors flex items-center gap-1.5 ${
              !isAiEnabled
                ? "bg-cyan-500 text-black border-cyan-400"
                : "bg-black/60 text-slate-300 border-white/15 hover:border-white/30"
            }`}
          >
            {isAiEnabled ? <Bot className="w-3.5 h-3.5 text-purple-400" /> : <User className="w-3.5 h-3.5" />}
            <span>{isAiEnabled ? "AI RIVAL: ON" : "SOLO SPEED TEST"}</span>
          </button>
          
          {/* Weather Selector */}
          <div className="flex items-center gap-1 bg-black/60 border border-white/10 p-1 rounded-lg">
            <button
              onClick={() => setWeather("clear")}
              title="Clear Night"
              className={`p-1.5 rounded text-xs transition-all ${weather === "clear" ? "bg-purple-600 text-white font-bold" : "text-slate-400 hover:text-white"}`}
            >
              <Sun className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => setWeather("rain")}
              title="Cyber Rain (with Puddles & Splashes)"
              className={`p-1.5 rounded text-xs transition-all ${weather === "rain" ? "bg-cyan-600 text-white font-bold" : "text-slate-400 hover:text-white"}`}
            >
              <CloudRain className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => setWeather("fog")}
              title="Dense Fog"
              className={`p-1.5 rounded text-xs transition-all ${weather === "fog" ? "bg-slate-700 text-white font-bold" : "text-slate-400 hover:text-white"}`}
            >
              <CloudFog className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => setWeather("sandstorm")}
              title="Sandstorm"
              className={`p-1.5 rounded text-xs transition-all ${weather === "sandstorm" ? "bg-amber-600 text-white font-bold" : "text-slate-400 hover:text-white"}`}
            >
              <Wind className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => setWeather("snow")}
              title="Cyber Snow"
              className={`p-1.5 rounded text-xs transition-all ${weather === "snow" ? "bg-blue-500 text-white font-bold" : "text-slate-400 hover:text-white"}`}
            >
              <Snowflake className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* AI Rival Selector */}
          {isAiEnabled && (
            <div className="flex items-center gap-1.5 bg-black/60 border border-purple-500/30 px-2.5 py-1.5 rounded-lg">
              <Bot className="w-3.5 h-3.5 text-purple-400" />
              <select
                value={selectedAiIndex}
                onChange={(e) => {
                  setSelectedAiIndex(Number(e.target.value));
                  stageRun();
                }}
                className="bg-transparent text-[11px] text-purple-300 font-mono font-bold focus:outline-none cursor-pointer"
              >
                {AI_RIVALS.map((ai, idx) => (
                  <option key={ai.id} value={idx} className="bg-slate-900 text-white">
                    VS {ai.name} ({ai.cpr} CPR)
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Vehicle Selector */}
          <div className="flex items-center gap-1.5 bg-black/60 border border-cyan-500/30 px-2.5 py-1.5 rounded-lg">
            <User className="w-3.5 h-3.5 text-cyan-400" />
            <select
              value={selectedCarIndex}
              onChange={(e) => {
                const idx = Number(e.target.value);
                setSelectedCarIndex(idx);
                if (vehicles[idx]) setSelectedVehicleId(vehicles[idx].id);
                stageRun();
              }}
              className="bg-transparent text-[11px] text-cyan-300 font-mono font-bold focus:outline-none cursor-pointer max-w-[210px] truncate"
            >
              {vehicles.map((v, idx) => (
                <option key={`${v.id}-${idx}`} value={idx} className="bg-slate-900 text-white">
                  {v.manufacturer} {v.model} • {v.engineType || "Twin-Turbo V6"}
                </option>
              ))}
            </select>
          </div>

        </div>
      </div>

      {/* MOBILE HORIZONTAL ORIENTATION PROMPT */}
      {isPortraitMobile && !dismissOrientationPrompt && (
        <div className="bg-gradient-to-r from-amber-950/90 via-slate-900/95 to-amber-950/90 border-2 border-amber-500/80 p-4 rounded-xl shadow-2xl backdrop-blur-md flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="relative flex items-center justify-center w-12 h-12 rounded-xl bg-amber-500/20 border border-amber-400/40 text-amber-400 shrink-0">
              <Smartphone className="w-6 h-6 rotate-90 animate-pulse" />
              <RotateCw className="w-3.5 h-3.5 absolute -top-1 -right-1 text-white animate-spin" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-mono font-black uppercase text-amber-300 tracking-wider">
                  TURN PHONE HORIZONTALLY
                </span>
                <span className="px-1.5 py-0.5 rounded bg-amber-500/30 text-amber-200 text-[9px] font-mono font-bold">
                  OPTIMAL COCKPIT
                </span>
              </div>
              <p className="text-xs text-slate-300 mt-0.5">
                Rotate your device to <strong>Landscape mode</strong> for the full-width dual-lane track view and thumb-friendly Gas, Shifting, and Brake pedals.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 w-full sm:w-auto shrink-0">
            <button
              onClick={requestLandscape}
              className="flex-1 sm:flex-none px-4 py-2 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-black font-mono font-black text-xs rounded-lg shadow-[0_0_15px_rgba(245,158,11,0.5)] transition-all flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <RotateCw className="w-3.5 h-3.5" />
              <span>ROTATE SCREEN</span>
            </button>
            <button
              onClick={() => setDismissOrientationPrompt(true)}
              className="px-3 py-2 bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white font-mono text-xs rounded-lg transition-colors cursor-pointer"
            >
              DISMISS
            </button>
          </div>
        </div>
      )}

      {/* MOBILE HORIZONTAL ORIENTATION BANNER */}
      {isPortraitMobile && !dismissOrientationPrompt && (
        <div className="bg-gradient-to-r from-amber-500/20 via-purple-900/40 to-cyan-500/20 border border-amber-500/40 rounded-xl p-3 backdrop-blur-md flex flex-col sm:flex-row items-center justify-between gap-3 shadow-lg">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-amber-500/20 border border-amber-400/40 flex items-center justify-center text-amber-400 shrink-0 animate-bounce">
              <RotateCw className="w-5 h-5" />
            </div>
            <div>
              <h4 className="text-xs font-bold text-white flex items-center gap-1.5 font-mono">
                <Smartphone className="w-3.5 h-3.5 text-amber-400" />
                ROTATE FOR COCKPIT SIMULATOR VIEW
              </h4>
              <p className="text-[11px] text-slate-300">
                For optimal drag strip visuals and cockpit paddle shifters, rotate your phone to landscape.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 self-end sm:self-auto shrink-0">
            <button
              onClick={requestLandscape}
              className="px-3 py-1.5 bg-amber-500 hover:bg-amber-400 text-black text-[11px] font-mono font-black rounded-lg uppercase shadow-md flex items-center gap-1"
            >
              <span>ENTER HORIZONTAL</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => setDismissOrientationPrompt(true)}
              className="px-2.5 py-1.5 bg-white/10 hover:bg-white/20 text-slate-300 text-[11px] font-mono rounded-lg"
            >
              DISMISS
            </button>
          </div>
        </div>
      )}

      {/* 2D CANVAS TRACK ANIMATION */}
      <div className="bg-glass rounded-xl overflow-hidden border border-purple-500/20 relative shadow-2xl">
        
        {/* Distance & Time Overlay Banner */}
        <div className="absolute top-3 left-3 right-3 flex justify-between items-center z-10 pointer-events-none">
          
          {/* Distance stats */}
          <div className="bg-black/85 border border-cyan-500/40 px-3.5 py-1.5 rounded-lg backdrop-blur-md font-mono text-xs flex items-center gap-3 shadow-lg">
            <div>
              <span className="text-[9px] text-slate-400 block">PLAYER DISTANCE</span>
              <span className="text-sm font-black text-cyan-400">
                {(distanceFeet / 5280).toFixed(3)} <span className="text-[10px] text-slate-300">MI</span>
              </span>
            </div>
            <div className="border-l border-white/10 pl-3">
              <span className="text-[9px] text-slate-400 block font-sans">PROGRESS:</span>
              <span className="text-xs font-bold text-white">{Math.round(distanceFeet)} / 5,280 FT</span>
            </div>
          </div>

          {/* Center Drag Tree / Traffic Light HUD Box */}
          <div className="bg-black/90 border border-purple-500/50 px-4 py-1.5 rounded-full backdrop-blur-md font-mono flex items-center gap-3 shadow-xl">
            <div className="flex items-center gap-1.5">
              <div className={`w-3 h-3 rounded-full border ${
                countdownState === "pre-stage" || countdownState === "stage" || countdownState === "amber1" || countdownState === "amber2" || countdownState === "amber3" || countdownState === "green"
                  ? "bg-white shadow-[0_0_8px_#fff]" : "bg-slate-800 border-slate-700"
              }`} title="Pre-Stage" />
              <div className={`w-3 h-3 rounded-full border ${
                countdownState === "amber1" || countdownState === "amber2" || countdownState === "amber3" || countdownState === "green"
                  ? "bg-amber-400 shadow-[0_0_8px_#f59e0b]" : "bg-slate-800 border-slate-700"
              }`} title="Amber 1" />
              <div className={`w-3 h-3 rounded-full border ${
                countdownState === "amber2" || countdownState === "amber3" || countdownState === "green"
                  ? "bg-amber-400 shadow-[0_0_8px_#f59e0b]" : "bg-slate-800 border-slate-700"
              }`} title="Amber 2" />
              <div className={`w-3 h-3 rounded-full border ${
                countdownState === "amber3" || countdownState === "green"
                  ? "bg-amber-400 shadow-[0_0_8px_#f59e0b]" : "bg-slate-800 border-slate-700"
              }`} title="Amber 3" />
              <div className={`w-3.5 h-3.5 rounded-full border ${
                countdownState === "green"
                  ? "bg-emerald-400 shadow-[0_0_12px_#10b981] animate-pulse" : "bg-slate-800 border-slate-700"
              }`} title="Green GO" />
              <div className={`w-3.5 h-3.5 rounded-full border ${
                countdownState === "foul"
                  ? "bg-red-600 shadow-[0_0_15px_#ef4444] animate-ping" : "bg-slate-800 border-slate-700"
              }`} title="Red Foul" />
            </div>

            {reactionTime !== null && (
              <span className="text-[10px] text-cyan-300 font-bold border-l border-white/10 pl-2">
                R/T: {reactionTime.toFixed(3)}s
              </span>
            )}
          </div>

          {/* AI Delta & Elapsed Time */}
          <div className="flex items-center gap-2">
            {isAiEnabled && (
              <div className={`bg-black/85 border px-3 py-1.5 rounded-lg backdrop-blur-md font-mono text-xs shadow-lg ${
                deltaFeet >= 0 ? "border-emerald-500/40 text-emerald-400" : "border-red-500/40 text-red-400"
              }`}>
                <span className="text-[9px] text-slate-400 block">AI GAP DELTA</span>
                <span className="text-xs font-bold">
                  {deltaFeet >= 0 ? `+${deltaFeet} FT (LEAD)` : `${deltaFeet} FT (BEHIND)`}
                </span>
              </div>
            )}

            <div className="bg-black/85 border border-yellow-500/40 px-3.5 py-1.5 rounded-lg backdrop-blur-md font-mono text-xs text-right shadow-lg">
              <span className="text-[9px] text-slate-400 block">ELAPSED TIME (ET)</span>
              <span className="text-base font-black text-yellow-400">
                {formatTime(elapsedTimeMs)}<span className="text-xs">s</span>
              </span>
            </div>
          </div>

        </div>

        {/* Dynamic Shift / Launch Feedback Banner */}
        {shiftFeedback && (
          <div className={`absolute bottom-3 left-1/2 -translate-x-1/2 z-20 px-4 py-1.5 rounded-full font-mono text-xs font-black tracking-widest uppercase shadow-lg border backdrop-blur-md animate-bounce ${
            shiftQuality === "perfect" ? "bg-emerald-500/90 text-black border-emerald-400" :
            shiftQuality === "early" ? "bg-amber-500/90 text-black border-amber-400" :
            shiftQuality === "bad" ? "bg-red-600/90 text-white border-red-400" : 
            countdownState === "foul" ? "bg-red-600 text-white border-red-400" : "bg-cyan-500/90 text-black border-cyan-400"
          }`}>
            {shiftFeedback}
          </div>
        )}

        {/* Finished / Foul Staging Quick Action Button */}
        {(countdownState === "idle" || countdownState === "foul" || isFinished) && (
          <div className="absolute inset-0 z-20 flex items-center justify-center bg-black/40 backdrop-blur-[2px] transition-all">
            <button
              onClick={() => stageRun()}
              className="px-6 py-3 bg-gradient-to-r from-purple-600 via-pink-600 to-cyan-500 hover:from-purple-500 hover:to-cyan-400 text-white font-black text-sm uppercase tracking-wider rounded-xl shadow-[0_0_25px_rgba(168,85,247,0.6)] border border-white/20 flex items-center gap-2 transform hover:scale-105 active:scale-95 transition-transform"
            >
              <RotateCcw className="w-4 h-4 animate-spin" />
              {isFinished ? "RACE COMPLETE: STAGE AGAIN [SPACE]" : countdownState === "foul" ? "FALSE START: RE-STAGE CAR [SPACE]" : "STAGE CAR & START LIGHTS [SPACE]"}
            </button>
          </div>
        )}

        {/* 2D Canvas */}
        <canvas 
          ref={canvasRef} 
          onClick={() => {
            if (countdownState === "idle" || countdownState === "foul" || isFinished) {
              stageRun();
            }
          }}
          className="w-full h-64 object-cover block cursor-pointer" 
        />
      </div>

      {/* SPEEDOMETER & TELEMETRY COCKPIT DASHBOARD */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* SPEEDOMETER & TACHOMETER GAUGE BOARD (COL SPAN 7) */}
        <div className="lg:col-span-7 bg-gradient-to-br from-black/90 via-slate-950 to-indigo-950/80 rounded-xl p-6 border border-purple-500/20 relative overflow-hidden shadow-2xl space-y-6">
          
          <div className="flex items-center justify-between border-b border-white/10 pb-3">
            <div className="flex items-center gap-2">
              <Activity className="w-4 h-4 text-cyan-400" />
              <span className="text-xs font-bold text-white tracking-widest uppercase font-mono">
                TELEMETRY SPEEDOMETER COCKPIT
              </span>
            </div>
            
            {/* Shift Light Indicator */}
            <div className="flex items-center gap-1.5">
              <span className="text-[9px] font-mono text-slate-400">SHIFT LIGHT:</span>
              <div className={`w-3 h-3 rounded-full transition-all ${
                rpm > 8200 ? "bg-red-500 animate-ping shadow-[0_0_12px_#ef4444]" :
                rpm > 7200 ? "bg-yellow-400 shadow-[0_0_8px_#facc15]" :
                rpm > 5000 ? "bg-emerald-400" : "bg-slate-700"
              }`} />
            </div>
          </div>

          {/* Speed & Tachometer Controls Row */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 items-center">
            
            {/* ANALOG TACHOMETER DIAL */}
            <div className="relative w-40 h-40 mx-auto flex items-center justify-center">
              <div className="absolute inset-0 rounded-full border-4 border-slate-800 bg-black/60 shadow-inner flex items-center justify-center">
                <div className="absolute inset-2 rounded-full border-2 border-dashed border-slate-700" />
              </div>

              {/* Gauge Needle */}
              <div 
                className="absolute w-1 h-16 bg-gradient-to-t from-red-600 to-amber-400 rounded-full origin-bottom transition-transform duration-75 shadow-[0_0_8px_#ef4444]"
                style={{ 
                  transform: `rotate(${rpmAngle}deg)`,
                  bottom: "50%"
                }}
              />

              {/* Center Hub */}
              <div className="absolute w-6 h-6 rounded-full bg-slate-900 border-2 border-red-500 z-10 flex items-center justify-center shadow-md">
                <div className="w-2 h-2 rounded-full bg-red-400" />
              </div>

              {/* RPM Label */}
              <div className="absolute bottom-6 text-center">
                <span className="text-xs font-mono font-black text-white">{Math.round(rpm)}</span>
                <span className="text-[8px] font-mono text-slate-400 block">RPM</span>
              </div>
            </div>

            {/* DIGITAL SPEEDOMETER READOUT & GEAR BOX */}
            <div className="text-center space-y-2 bg-black/50 p-4 rounded-xl border border-white/5">
              <span className="text-[9px] font-mono text-slate-400 block tracking-widest">LIVE SPEED</span>
              <div className="text-5xl font-black italic text-white tracking-tight font-mono">
                {Math.round(speedMph)}
                <span className="text-xs font-normal text-cyan-400 ml-1">MPH</span>
              </div>

              {/* Enclosed Gear Box */}
              <div className="pt-2 flex items-center justify-center gap-2">
                <span className="text-[10px] font-mono text-slate-400">GEAR:</span>
                <div className="w-12 h-12 rounded-lg bg-gradient-to-br from-cyan-950 to-black border-2 border-cyan-400/80 flex items-center justify-center text-2xl font-black text-cyan-400 shadow-[0_0_15px_rgba(0,240,255,0.3)]">
                  {currentGear}
                </div>
              </div>
            </div>

            {/* NITROUS (NOS) MULTI-BAR GAUGE ON SPEEDOMETER */}
            <div className="space-y-3 bg-black/50 p-4 rounded-xl border border-white/5">
              <div className="flex justify-between items-center">
                <span className="text-[10px] font-mono font-bold text-cyan-400 flex items-center gap-1">
                  <Flame className="w-3.5 h-3.5 text-cyan-400 animate-pulse" /> NITROUS NOS BAR
                </span>
                <span className="text-xs font-mono font-bold text-white">{Math.round(nosLevel)}%</span>
              </div>

              {/* Multi-segment Glowing Progress Bar */}
              <div className="w-full h-4 bg-slate-900 rounded-md p-0.5 border border-white/10 flex gap-0.5 overflow-hidden">
                {Array.from({ length: 10 }).map((_, idx) => {
                  const segValue = (idx + 1) * 10;
                  const isActive = nosLevel >= segValue;
                  return (
                    <div
                      key={idx}
                      className={`flex-1 h-full rounded-sm transition-all duration-150 ${
                        isActive
                          ? "bg-gradient-to-t from-cyan-500 to-purple-500 shadow-[0_0_6px_#00f0ff]"
                          : "bg-slate-800/40"
                      }`}
                    />
                  );
                })}
              </div>

              <div className="text-[9px] font-mono text-slate-400 flex items-center justify-between">
                <span>HOLD <strong className="text-white">[N]</strong> TO BOOST</span>
                {isNosActive && nosLevel > 0 && (
                  <span className="text-purple-400 font-bold animate-pulse">🔥 BOOSTING</span>
                )}
              </div>
            </div>

          </div>

          {/* 🏎️ DRIVER COCKPIT CONTROLS: BRAKE PEDAL, SHIFTER CONSOLE, GAS PEDAL */}
          <div className="bg-gradient-to-b from-slate-900/95 to-black p-4 rounded-xl border border-white/10 shadow-2xl space-y-3">
            <div className="flex items-center justify-between border-b border-white/10 pb-2">
              <div className="flex items-center gap-2">
                <div className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse" />
                <span className="text-xs font-mono font-black text-white tracking-widest uppercase">
                  ACTIVE DRIVER PEDALS & TRANSMISSION COCKPIT
                </span>
              </div>
              <div className="flex items-center gap-2 text-[10px] font-mono text-slate-400">
                <span className="hidden sm:inline">Keys:</span>
                <span className="bg-white/5 px-1.5 py-0.5 rounded border border-white/10 text-red-300">
                  <strong className="text-red-400">[S]</strong> Brake
                </span>
                <span className="bg-white/5 px-1.5 py-0.5 rounded border border-white/10 text-amber-300">
                  <strong className="text-amber-400">[Q/E]</strong> Shift
                </span>
                <span className="bg-white/5 px-1.5 py-0.5 rounded border border-white/10 text-cyan-300">
                  <strong className="text-cyan-400">[W]</strong> Gas
                </span>
              </div>
            </div>

            {/* 3-Zone Cockpit Pedal Layout */}
            <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-stretch">
              
              {/* LEFT: BRAKE PEDAL (md:col-span-3) */}
              <div className="md:col-span-3 flex flex-col justify-between">
                <div className="text-[10px] font-mono font-bold text-red-400 flex items-center justify-between mb-1.5 px-1">
                  <span>LEFT FOOT / THUMB</span>
                  <span className="text-[9px] px-1.5 py-0.5 rounded bg-red-950/60 border border-red-500/30 text-red-300 font-mono">
                    BRAKE DISC
                  </span>
                </div>

                <button
                  id="btn-pedal-brake"
                  onMouseDown={() => {
                    physicsRef.current.isBrakeActive = true;
                    setIsBrakeActive(true);
                  }}
                  onMouseUp={() => {
                    physicsRef.current.isBrakeActive = false;
                    setIsBrakeActive(false);
                  }}
                  onTouchStart={(e) => {
                    e.preventDefault();
                    physicsRef.current.isBrakeActive = true;
                    setIsBrakeActive(true);
                  }}
                  onTouchEnd={(e) => {
                    e.preventDefault();
                    physicsRef.current.isBrakeActive = false;
                    setIsBrakeActive(false);
                  }}
                  className={`w-full min-h-[145px] rounded-xl font-mono font-black text-center flex flex-col items-center justify-between p-3 border-2 transition-all select-none touch-none cursor-pointer ${
                    isBrakeActive
                      ? "bg-gradient-to-b from-red-600 to-red-950 border-red-500 text-white shadow-[0_0_30px_rgba(239,68,68,0.7)] translate-y-1 scale-[0.98]"
                      : "bg-gradient-to-b from-slate-800 via-slate-900 to-black border-slate-700 hover:border-red-500/60 text-slate-200 shadow-lg"
                  }`}
                >
                  {/* Pedal top drilled holes */}
                  <div className="w-full flex justify-center gap-1.5 opacity-60">
                    <div className="w-2 h-2 rounded-full bg-black/70 border border-white/20" />
                    <div className="w-2 h-2 rounded-full bg-black/70 border border-white/20" />
                    <div className="w-2 h-2 rounded-full bg-black/70 border border-white/20" />
                    <div className="w-2 h-2 rounded-full bg-black/70 border border-white/20" />
                  </div>

                  {/* Center label */}
                  <div className="flex flex-col items-center gap-0.5">
                    <span className="text-xl font-black tracking-widest text-red-400">BRAKE</span>
                    <span className="text-[9px] opacity-80 font-sans tracking-wide">
                      {isBrakeActive ? "🚨 ROTORS CLAMPED" : "HOLD [S] OR TAP"}
                    </span>
                  </div>

                  {/* Bottom rubber grip lines */}
                  <div className="w-full grid grid-cols-4 gap-1 opacity-70">
                    {Array.from({ length: 8 }).map((_, i) => (
                      <div key={i} className="h-1.5 rounded-full bg-black/80 border border-white/10" />
                    ))}
                  </div>
                </button>
              </div>

              {/* CENTER: TRANSMISSION SHIFTER & SHIFT LIGHTS (md:col-span-6) */}
              <div className="md:col-span-6 flex flex-col justify-between bg-black/60 rounded-xl p-3 border border-white/10 space-y-2.5">
                
                {/* Dynamic F1-Style Shift Lights */}
                <div className="flex flex-col items-center gap-1">
                  <div className="w-full flex justify-between items-center px-1 text-[9px] font-mono text-slate-400">
                    <span>RPM SHIFT LIGHTS</span>
                    <span className="font-bold text-white">{rpm} RPM</span>
                  </div>
                  <div className="w-full h-3 bg-slate-950 rounded-full p-0.5 border border-white/10 flex gap-1 items-center justify-between">
                    {[
                      { minRpm: 4000, color: "bg-emerald-400" },
                      { minRpm: 5000, color: "bg-emerald-400" },
                      { minRpm: 6000, color: "bg-amber-400" },
                      { minRpm: 7000, color: "bg-amber-400" },
                      { minRpm: 7600, color: "bg-red-500" },
                      { minRpm: 8000, color: "bg-red-500 animate-pulse" },
                      { minRpm: 8300, color: "bg-purple-400 animate-ping" },
                    ].map((led, idx) => (
                      <div
                        key={idx}
                        className={`flex-1 h-full rounded-full transition-all duration-75 ${
                          rpm >= led.minRpm
                            ? `${led.color} shadow-[0_0_8px_currentColor]`
                            : "bg-slate-800/50"
                        }`}
                      />
                    ))}
                  </div>
                </div>

                {/* Shifter Paddles & Gear Readout */}
                <div className="grid grid-cols-3 gap-2 items-center">
                  
                  {/* Downshift Paddle */}
                  <button
                    id="btn-shift-down"
                    onClick={handleDownshift}
                    className="h-16 bg-gradient-to-b from-slate-800 to-slate-900 hover:from-slate-700 hover:to-slate-800 text-amber-400 border border-amber-500/40 rounded-lg font-mono font-bold text-xs flex flex-col items-center justify-center transition-all active:scale-95 shadow-md group cursor-pointer"
                  >
                    <span className="text-sm font-black flex items-center gap-0.5">
                      [-] DOWN
                    </span>
                    <span className="text-[9px] text-slate-400 font-sans">[Q] PADDLE</span>
                  </button>

                  {/* Central Active Gear Badge */}
                  <div className="h-16 bg-black/80 rounded-lg border border-white/15 flex flex-col items-center justify-center p-1 text-center relative overflow-hidden">
                    <span className="text-[8px] font-mono text-slate-400 uppercase tracking-wider">ACTIVE GEAR</span>
                    <span className="text-2xl font-black text-white font-mono tracking-tight">
                      G{currentGear}
                    </span>
                    <div className="flex gap-1 mt-0.5">
                      {[1, 2, 3, 4, 5, 6, 7].map((g) => (
                        <span
                          key={g}
                          className={`text-[8px] px-1 rounded font-mono ${
                            currentGear === g
                              ? "bg-cyan-500 text-black font-black"
                              : "text-slate-500"
                          }`}
                        >
                          {g}
                        </span>
                      ))}
                    </div>
                  </div>

                  {/* Upshift Paddle */}
                  <button
                    id="btn-shift-up"
                    onClick={handleUpshift}
                    className="h-16 bg-gradient-to-b from-slate-800 to-slate-900 hover:from-slate-700 hover:to-slate-800 text-emerald-400 border border-emerald-500/40 rounded-lg font-mono font-bold text-xs flex flex-col items-center justify-center transition-all active:scale-95 shadow-md group cursor-pointer"
                  >
                    <span className="text-sm font-black flex items-center gap-0.5">
                      [+] UP
                    </span>
                    <span className="text-[9px] text-slate-400 font-sans">[E] PADDLE</span>
                  </button>
                </div>

                {/* Nitrous NOS Purge & Shift Quality Feedback */}
                <div className="flex items-center justify-between gap-2 pt-1 border-t border-white/5">
                  <button
                    id="btn-pedal-nos"
                    onMouseDown={() => setIsNosActive(true)}
                    onMouseUp={() => setIsNosActive(false)}
                    onTouchStart={(e) => {
                      e.preventDefault();
                      setIsNosActive(true);
                    }}
                    onTouchEnd={(e) => {
                      e.preventDefault();
                      setIsNosActive(false);
                    }}
                    className={`px-3 py-1.5 rounded font-mono font-bold text-xs flex items-center gap-1.5 transition-all border cursor-pointer ${
                      isNosActive && nosLevel > 0
                        ? "bg-purple-600 text-white border-purple-400 shadow-[0_0_15px_#a855f7]"
                        : "bg-slate-900 hover:bg-slate-800 text-purple-300 border-purple-500/30"
                    }`}
                  >
                    <Flame className="w-3.5 h-3.5 text-purple-400 animate-pulse" />
                    <span>[N] NOS BOOST</span>
                  </button>

                  <span className="text-[10px] font-mono font-bold text-cyan-300 truncate text-right">
                    {shiftFeedback || "⚡ SHIFT AT 7,500 - 8,100 RPM"}
                  </span>
                </div>

              </div>

              {/* RIGHT: GAS / ACCELERATOR PEDAL (md:col-span-3) */}
              <div className="md:col-span-3 flex flex-col justify-between">
                <div className="text-[10px] font-mono font-bold text-cyan-400 flex items-center justify-between mb-1.5 px-1">
                  <span>RIGHT FOOT / THUMB</span>
                  <span className="text-[9px] px-1.5 py-0.5 rounded bg-cyan-950/60 border border-cyan-500/30 text-cyan-300 font-mono">
                    THROTTLE VALVE
                  </span>
                </div>

                <button
                  id="btn-pedal-gas"
                  onMouseDown={() => {
                    physicsRef.current.isThrottleActive = true;
                    setIsThrottleActive(true);
                    if (physicsRef.current.countdownState === "idle") stageRun();
                  }}
                  onMouseUp={() => {
                    physicsRef.current.isThrottleActive = false;
                    setIsThrottleActive(false);
                  }}
                  onTouchStart={(e) => {
                    e.preventDefault();
                    physicsRef.current.isThrottleActive = true;
                    setIsThrottleActive(true);
                    if (physicsRef.current.countdownState === "idle") stageRun();
                  }}
                  onTouchEnd={(e) => {
                    e.preventDefault();
                    physicsRef.current.isThrottleActive = false;
                    setIsThrottleActive(false);
                  }}
                  className={`w-full min-h-[145px] rounded-xl font-mono font-black text-center flex flex-col items-center justify-between p-3 border-2 transition-all select-none touch-none cursor-pointer ${
                    isThrottleActive
                      ? "bg-gradient-to-b from-cyan-500 via-blue-700 to-slate-950 border-cyan-400 text-black shadow-[0_0_35px_rgba(0,240,255,0.7)] translate-y-1 scale-[0.98]"
                      : "bg-gradient-to-b from-slate-800 via-slate-900 to-black border-slate-700 hover:border-cyan-500/60 text-slate-200 shadow-lg"
                  }`}
                >
                  {/* Vertical throttle speed ridges */}
                  <div className="w-full flex justify-center gap-2 opacity-70">
                    <div className="w-1.5 h-6 rounded-full bg-black/80 border border-white/20" />
                    <div className="w-1.5 h-6 rounded-full bg-black/80 border border-white/20" />
                    <div className="w-1.5 h-6 rounded-full bg-black/80 border border-white/20" />
                  </div>

                  {/* Center label */}
                  <div className="flex flex-col items-center gap-0.5">
                    <span className="text-xl font-black tracking-widest text-cyan-300">GAS</span>
                    <span className="text-[9px] opacity-80 font-sans tracking-wide">
                      {isThrottleActive ? "⚡ WIDE OPEN THROTTLE" : "HOLD [W] OR TAP"}
                    </span>
                  </div>

                  {/* Bottom vertical throttle cleats */}
                  <div className="w-full flex justify-center gap-2 opacity-70">
                    <div className="w-1.5 h-6 rounded-full bg-black/80 border border-white/20" />
                    <div className="w-1.5 h-6 rounded-full bg-black/80 border border-white/20" />
                    <div className="w-1.5 h-6 rounded-full bg-black/80 border border-white/20" />
                  </div>
                </button>
              </div>

            </div>
          </div>

        </div>

        {/* TIME ATTACK TELEMETRY & RUN LOGS (COL SPAN 5) */}
        <div className="lg:col-span-5 space-y-6">
          
          {/* Official Drag Strip Speed Report & Telemetry Splits */}
          <div className="bg-glass rounded-xl p-5 space-y-4 border border-cyan-500/25">
            <h3 className="text-xs font-bold text-white tracking-widest uppercase flex items-center justify-between border-b border-white/10 pb-2 font-mono">
              <span className="flex items-center gap-1.5">
                <Flag className="w-4 h-4 text-yellow-500" /> DRAG STRIP SPEED REPORT
              </span>
              <button
                onClick={stageRun}
                className="text-[10px] text-cyan-400 hover:text-white flex items-center gap-1 bg-cyan-950/60 px-2.5 py-1 rounded border border-cyan-500/30 shadow-sm cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" /> RESTAGE [R]
              </button>
            </h3>

            {isFinished && finishTimeSec !== null && (
              <div className="bg-emerald-950/35 border border-emerald-400/50 rounded-xl p-3 font-mono flex items-center justify-between gap-2">
                <div>
                  <div className="text-[10px] text-emerald-300 font-bold uppercase">
                    Official Trap Report · {currentVehicle.manufacturer} {currentVehicle.model}
                  </div>
                  <div className="text-sm font-black text-white mt-0.5 tabular-nums">
                    1-Mile: {finishTimeSec.toFixed(3)}s @ {(trapSpeedMph || 0).toFixed(1)} MPH
                  </div>
                </div>
                <div className="text-right shrink-0 tabular-nums">
                  <div className="text-[10px] text-slate-400">Peak Velocity</div>
                  <div className="text-sm font-black text-cyan-300">{peakSpeedMph.toFixed(1)} MPH</div>
                </div>
              </div>
            )}

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 text-xs font-mono tabular-nums">
              <div className="bg-black/40 border border-white/10 p-3 rounded-lg">
                <span className="text-[9px] text-slate-400 block">0 - 60 MPH</span>
                <span className="text-sm font-black text-cyan-400">
                  {zeroToSixtyTime ? `${zeroToSixtyTime.toFixed(3)}s` : "--"}
                </span>
              </div>

              <div className="bg-black/40 border border-white/10 p-3 rounded-lg">
                <span className="text-[9px] text-slate-400 block">1/8 MILE (660 FT)</span>
                <span className="text-sm font-black text-sky-300">
                  {eighthMileTime ? `${eighthMileTime.toFixed(3)}s` : "--"}
                </span>
                <span className="text-[10px] text-slate-400 block mt-0.5">
                  {eighthMileMph ? `${eighthMileMph.toFixed(1)} MPH` : "-- MPH"}
                </span>
              </div>

              <div className="bg-black/40 border border-white/10 p-3 rounded-lg">
                <span className="text-[9px] text-slate-400 block">1/4 MILE (1,320 FT)</span>
                <span className="text-sm font-black text-purple-400">
                  {quarterMileTime ? `${quarterMileTime.toFixed(3)}s` : "--"}
                </span>
                <span className="text-[10px] text-slate-400 block mt-0.5">
                  {quarterMileMph ? `${quarterMileMph.toFixed(1)} MPH` : "-- MPH"}
                </span>
              </div>

              <div className="bg-black/40 border border-white/10 p-3 rounded-lg">
                <span className="text-[9px] text-slate-400 block">1/2 MILE (2,640 FT)</span>
                <span className="text-sm font-black text-amber-400">
                  {halfMileTime ? `${halfMileTime.toFixed(3)}s` : "--"}
                </span>
                <span className="text-[10px] text-slate-400 block mt-0.5">
                  {halfMileMph ? `${halfMileMph.toFixed(1)} MPH` : "-- MPH"}
                </span>
              </div>

              <div className="bg-black/40 border border-white/10 p-3 rounded-lg">
                <span className="text-[9px] text-slate-400 block">1-MILE TRAP SPEED</span>
                <span className="text-sm font-black text-emerald-400">
                  {trapSpeedMph ? `${trapSpeedMph.toFixed(1)} MPH` : "--"}
                </span>
                <span className="text-[10px] text-slate-400 block mt-0.5">
                  {finishTimeSec ? `ET: ${finishTimeSec.toFixed(3)}s` : "--"}
                </span>
              </div>

              <div className="bg-black/40 border border-white/10 p-3 rounded-lg">
                <span className="text-[9px] text-slate-400 block">PEAK RUN SPEED</span>
                <span className="text-sm font-black text-white">
                  {peakSpeedMph > 0 ? `${peakSpeedMph.toFixed(1)} MPH` : "--"}
                </span>
              </div>
            </div>

            {/* AI Rival Comparison Card */}
            {isAiEnabled && (
              <div className="bg-purple-950/20 border border-purple-500/30 p-3 rounded-lg space-y-1.5 font-mono text-[11px]">
                <div className="flex items-center justify-between">
                  <span className="text-slate-300 font-bold flex items-center gap-1.5">
                    <Bot className="w-3.5 h-3.5 text-purple-400" /> RIVAL: {aiRival.driver}
                  </span>
                  <span className="text-[10px] text-purple-300 font-bold bg-purple-900/40 px-2 py-0.5 rounded border border-purple-500/30">
                    {aiRival.cpr} CPR
                  </span>
                </div>
                <div className="flex justify-between text-[10px] text-slate-400">
                  <span>AI Speed: <strong className="text-white">{Math.round(aiSpeedMph)} MPH</strong></span>
                  <span>AI Progress: <strong className="text-white">{Math.round(aiDistanceFeet)} FT</strong></span>
                </div>
              </div>
            )}
          </div>

          {/* Time Attack History Log */}
          <CollapsibleSection
            id="track-time-attack-log-section"
            title="1-Mile Time Attack Log"
            description="Recorded 1-mile ET, quarter-mile splits, and trap speeds from recent strip runs."
            summary={`${runLogs.length} Runs`}
            icon={<Trophy className="w-4 h-4" />}
            accent="purple"
            defaultOpen={true}
            bodyClassName="p-4 sm:p-5 font-mono"
          >
            <div className="space-y-2 max-h-[220px] overflow-y-auto pr-1">
              {runLogs.map((log) => (
                <div key={log.id} className="bg-black/40 border border-white/5 p-2.5 rounded-lg text-[10px] space-y-1">
                  <div className="flex justify-between items-center">
                    <span className="text-white font-bold">{log.carName}</span>
                    <div className="flex items-center gap-2">
                      <span className="text-[9px] px-1.5 py-0.5 rounded bg-purple-950 border border-purple-500/40 text-cyan-300">
                        {log.opponentResult}
                      </span>
                      <span className="text-yellow-400 font-bold text-xs">{log.time}</span>
                    </div>
                  </div>
                  <div className="flex justify-between text-slate-400">
                    <span>1/4 Mile: {log.quarterMile}</span>
                    <span className="text-emerald-400">Trap: {log.trapSpeed} MPH</span>
                    <span className="text-slate-500">{log.date}</span>
                  </div>
                </div>
              ))}
            </div>
          </CollapsibleSection>

          {/* Interactive Engine Soundboard & Dyno Soundcard */}
          <CollapsibleSection
            id="track-dyno-soundboard-section"
            title="Acoustic Dyno Soundboard"
            description="Audition WebAudio exhaust notes and redline profiles across all 8 engine architectures."
            summary={currentVehicle?.engineType || "Twin-Turbo V6"}
            icon={<Radio className="w-4 h-4" />}
            accent="cyan"
            defaultOpen={false}
            bodyClassName="p-4 sm:p-5 space-y-4 font-mono"
          >

            {/* Current Car Engine Status */}
            <div className="bg-black/60 border border-white/10 p-3 rounded-lg flex items-center justify-between">
              <div>
                <span className="text-[9px] text-slate-400 block">CURRENT VEHICLE PROFILE:</span>
                <span className="text-xs font-black text-white">
                  {currentVehicle?.engineType || "Twin-Turbo V6"}
                </span>
                <span className="text-[10px] text-emerald-400 block mt-0.5">
                  ⚡ {currentVehicle?.horsepower || 720} HP • Redline: {ENGINE_PROFILES[(currentVehicle?.engineType as EngineType) || "Twin-Turbo V6"]?.redlineRpm || 8500} RPM
                </span>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => {
                    const eng = (currentVehicle?.engineType as EngineType) || "Twin-Turbo V6";
                    engineAudio.startEngine(eng, currentVehicle?.manufacturer, currentVehicle?.model);
                    engineAudio.revEngine(ENGINE_PROFILES[eng]?.redlineRpm || 8500);
                  }}
                  className="px-3 py-1.5 bg-gradient-to-r from-red-600 to-amber-600 hover:from-red-500 hover:to-amber-500 text-white rounded text-[10px] font-bold shadow-lg shadow-red-600/30 active:scale-95 transition-all flex items-center gap-1.5"
                >
                  <Flame className="w-3.5 h-3.5" /> REV TEST
                </button>
              </div>
            </div>

            {/* Quick Engine Profile Audition Grid */}
            <div className="space-y-1.5">
              <span className="text-[9px] text-slate-400 block">AUDITION ENGINE ARCHITECTURES:</span>
              <div className="grid grid-cols-2 gap-1.5">
                {(Object.keys(ENGINE_PROFILES) as EngineType[]).map((type) => {
                  const prof = ENGINE_PROFILES[type];
                  const isCurrent = (currentVehicle?.engineType || "Twin-Turbo V6") === type;
                  return (
                    <button
                      key={type}
                      onClick={() => {
                        engineAudio.startEngine(type, currentVehicle?.manufacturer, currentVehicle?.model);
                        engineAudio.revEngine(prof.redlineRpm);
                      }}
                      className={`px-2.5 py-2 rounded text-[10px] text-left transition-all border flex flex-col justify-between ${
                        isCurrent
                          ? "bg-cyan-950/80 border-cyan-400 text-cyan-300 shadow-[0_0_8px_rgba(0,240,255,0.3)]"
                          : "bg-slate-900/70 hover:bg-slate-800 border-white/5 text-slate-300"
                      }`}
                    >
                      <span className="font-bold truncate">{type}</span>
                      <span className="text-[8px] text-slate-400 font-sans mt-0.5 truncate">{prof.description}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </CollapsibleSection>

        </div>

      </div>

      {/* Live Telemetry Oscilloscope & CAN-Bus Stream */}
      <LiveTelemetryPanel
        isActive={isRaceActive}
        raceMode="drag"
        vehicle={currentVehicle}
        trackName="1-Mile Pro Drag Strip"
        liveTelemetry={{
          speedMph,
          rpm,
          gear: currentGear,
          isThrottle: isThrottleActive,
          isBrake: isBrakeActive,
          isNos: isNosActive,
          isRunning: countdownState === "green" && !isFinished
        }}
      />

    </div>
  );
}
