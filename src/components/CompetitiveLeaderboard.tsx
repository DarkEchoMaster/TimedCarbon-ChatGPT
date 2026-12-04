/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo } from "react";
import { useGame } from "../context/GameContext";
import RacerAvatar from "./RacerAvatar";
import MobileTabDropdown from "./ui/MobileTabDropdown";
import { 
  TRACK_LIST, 
  INITIAL_LAP_RECORDS, 
  LapRecord, 
  TrackInfo 
} from "../data/leaderboardData";
import { 
  Trophy, 
  Medal, 
  Flame, 
  Timer, 
  Gauge, 
  Search, 
  Filter, 
  ChevronRight, 
  ShieldCheck, 
  Radio, 
  Zap, 
  Activity, 
  Play, 
  RefreshCw, 
  ArrowUpRight, 
  Sparkles, 
  CheckCircle2, 
  User, 
  Car, 
  Layers, 
  CloudRain, 
  Sun, 
  Moon, 
  CloudFog,
  Eye,
  Crosshair,
  TrendingUp,
  X,
  ArrowLeft
} from "lucide-react";
import { engineAudio } from "../utils/engineAudio";

interface CompetitiveLeaderboardProps {
  onChallengeTrack?: (trackId: string) => void;
  defaultTrackId?: string;
}

export default function CompetitiveLeaderboard({ 
  onChallengeTrack, 
  defaultTrackId = "downtown-sprint" 
}: CompetitiveLeaderboardProps) {
  const { playerProfile, vehicles, setActiveTab } = useGame();

  // Selected Track State
  const [selectedTrackId, setSelectedTrackId] = useState<TrackInfo["id"]>(defaultTrackId as TrackInfo["id"]);
  const [selectedClass, setSelectedClass] = useState<string>("ALL");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [seasonTab, setSeasonTab] = useState<"season1" | "alltime" | "daily">("season1");
  
  // Ghost & Telemetry Inspection Modal
  const [inspectedRecord, setInspectedRecord] = useState<LapRecord | null>(null);

  // Time Attack Simulator Modal State
  const [isTimeTrialOpen, setIsTimeTrialOpen] = useState(false);
  const [trialStep, setTrialStep] = useState<"staging" | "running" | "finished">("staging");
  const [trialTelemetry, setTrialTelemetry] = useState<string>("");
  const [trialProgress, setTrialProgress] = useState<number>(0);
  const [trialFinalTime, setTrialFinalTime] = useState<string>("");
  const [trialSectorTimes, setTrialSectorTimes] = useState<{ s1: string; s2: string; s3: string }>({ s1: "", s2: "", s3: "" });
  const [trialCarId, setTrialCarId] = useState<string>("");

  // Records persistent state
  const [records, setRecords] = useState<LapRecord[]>(() => {
    try {
      const saved = localStorage.getItem("genesis_lap_records");
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch (e) {
      console.warn("Failed to read saved lap records:", e);
    }
    return INITIAL_LAP_RECORDS;
  });

  // Save records to localStorage
  useEffect(() => {
    try {
      localStorage.setItem("genesis_lap_records", JSON.stringify(records));
    } catch (e) {
      console.warn("Failed to persist lap records:", e);
    }
  }, [records]);

  // Current selected track info
  const currentTrack = useMemo(() => {
    return TRACK_LIST.find(t => t.id === selectedTrackId) || TRACK_LIST[0];
  }, [selectedTrackId]);

  // Filtered & Ranked Records for the active track
  const trackRecords = useMemo(() => {
    let list = records.filter(r => r.trackId === selectedTrackId);

    // Apply class filter
    if (selectedClass !== "ALL") {
      list = list.filter(r => r.carClass === selectedClass);
    }

    // Apply search query
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      list = list.filter(r => 
        r.username.toLowerCase().includes(q) || 
        r.carName.toLowerCase().includes(q) ||
        (r.crewTag && r.crewTag.toLowerCase().includes(q))
      );
    }

    // Sort by lapTimeMs ascending
    list.sort((a, b) => a.lapTimeMs - b.lapTimeMs);

    // Re-assign ranks
    return list.map((item, idx) => ({
      ...item,
      rank: idx + 1
    }));
  }, [records, selectedTrackId, selectedClass, searchQuery]);

  // Player's best record on this track
  const playerRecord = useMemo(() => {
    return trackRecords.find(r => r.isPlayer || r.username.includes("You") || r.username === playerProfile.username);
  }, [trackRecords, playerProfile.username]);

  // Top 3 Podium
  const top1 = trackRecords[0];
  const top2 = trackRecords[1];
  const top3 = trackRecords[2];

  // Best time baseline for gap calculation
  const bestTimeMs = trackRecords[0]?.lapTimeMs || 0;

  // Format Gap time helper
  const formatGap = (timeMs: number) => {
    if (!bestTimeMs || timeMs === bestTimeMs) return "LEADER (0.000s)";
    const diff = (timeMs - bestTimeMs) / 1000;
    return `+${diff.toFixed(3)}s`;
  };

  // Run Staged Time Trial Simulator
  const launchTimeTrial = () => {
    const playerVehicles = vehicles.filter(v => v.owner === "Player");
    const chosenCar = playerVehicles.find(v => v.id === trialCarId) || playerVehicles[0] || vehicles[0];
    
    setTrialStep("running");
    setTrialProgress(5);
    setTrialTelemetry(`STAGING ${chosenCar.manufacturer} ${chosenCar.model} • TYRES AT OPTIMAL 88°C...`);

    engineAudio.startEngine(
      (chosenCar.engineType as any) || "Twin-Turbo V6",
      chosenCar.manufacturer,
      chosenCar.model
    );
    engineAudio.revEngine(6500);

    const cpr = chosenCar.totalCPR || 750;
    // Calculate base time according to CPR and track distance
    const trackBaseMs = selectedTrackId === "drag-strip" ? 22000 : selectedTrackId === "downtown-sprint" ? 68000 : selectedTrackId === "aetheris-gp" ? 86000 : selectedTrackId === "highway-9" ? 110000 : 94000;
    const cprModifier = (950 - cpr) * (selectedTrackId === "drag-strip" ? 8 : 22);
    const randomizedDelta = (Math.random() - 0.45) * (selectedTrackId === "drag-strip" ? 600 : 2500);
    const calculatedLapMs = Math.round(Math.max(trackBaseMs * 0.88, trackBaseMs + cprModifier + randomizedDelta));

    let progress = 10;
    const interval = setInterval(() => {
      progress += 20;
      setTrialProgress(Math.min(95, progress));

      if (progress === 30) {
        setTrialTelemetry("SECTOR 1: Committing to turn 1 apex. G-Forces at 1.45G. Turbo spooling...");
        engineAudio.playTurboBlowoff();
      } else if (progress === 50) {
        setTrialTelemetry("SECTOR 2: Throttle pinned down the main straight. High-speed aero balance engaged!");
        engineAudio.revEngine(8200);
      } else if (progress === 70) {
        setTrialTelemetry("SECTOR 3: Late braking into final chicane. Applying full exit acceleration!");
        engineAudio.playExhaustCrackle();
      } else if (progress >= 95) {
        clearInterval(interval);
        setTrialProgress(100);
        setTrialStep("finished");

        // Compute sector split strings
        const s1Val = (calculatedLapMs * 0.32 / 1000).toFixed(3);
        const s2Val = (calculatedLapMs * 0.34 / 1000).toFixed(3);
        const s3Val = (calculatedLapMs * 0.34 / 1000).toFixed(3);

        let finalFormatted = "";
        if (selectedTrackId === "drag-strip") {
          finalFormatted = (calculatedLapMs / 1000).toFixed(3) + "s";
        } else {
          const totalSec = calculatedLapMs / 1000;
          const min = Math.floor(totalSec / 60);
          const sec = (totalSec % 60).toFixed(3);
          finalFormatted = `${min}:${sec.padStart(6, "0")}`;
        }

        setTrialFinalTime(finalFormatted);
        setTrialSectorTimes({ s1: s1Val, s2: s2Val, s3: s3Val });
        setTrialTelemetry(`FINISH LINE CROSSED! OFFICIAL TIME: ${finalFormatted}`);

        // Update records state with player's new best time if it qualifies
        setRecords(prev => {
          const playerIdx = prev.findIndex(r => r.trackId === selectedTrackId && (r.isPlayer || r.username.includes("You")));
          const newRecord: LapRecord = {
            id: `rec-user-${Date.now()}`,
            rank: 99,
            username: `${playerProfile.username || "01 Nova"} (You)`,
            avatar: playerProfile.avatarUrl || "/avatars/01_nova.jpg",
            crewTag: "AVG",
            trackId: selectedTrackId,
            trackName: currentTrack.name,
            lapTime: finalFormatted,
            lapTimeMs: calculatedLapMs,
            sectors: { s1: s1Val, s2: s2Val, s3: s3Val },
            carName: `${chosenCar.manufacturer} ${chosenCar.model}`,
            carClass: chosenCar.class,
            carCpr: chosenCar.totalCPR,
            topSpeedMph: Math.round(195 + (cpr - 650) * 0.15),
            engineType: (chosenCar.engineType as string) || "Twin-Turbo V6",
            weather: "dry",
            verified: true,
            txHash: `TC-LOG-${Math.floor(100000 + Math.random() * 899999)}`,
            date: "2026-08-26",
            isPlayer: true,
            ghostTelemetry: [
              { distPercent: 0, speedMph: 0, throttle: 1, gear: 1 },
              { distPercent: 25, speedMph: 140, throttle: 1, gear: 4 },
              { distPercent: 50, speedMph: 95, throttle: 0.6, gear: 3 },
              { distPercent: 75, speedMph: 178, throttle: 1, gear: 5 },
              { distPercent: 100, speedMph: 215, throttle: 1, gear: 6 }
            ]
          };

          if (playerIdx === -1) {
            return [...prev, newRecord];
          }

          // Check if this time is faster than previous best
          if (calculatedLapMs < prev[playerIdx].lapTimeMs) {
            const updated = [...prev];
            updated[playerIdx] = newRecord;
            return updated;
          }

          return prev;
        });
      }
    }, 900);
  };

  const openTelemetryPage = (record: LapRecord) => {
    setInspectedRecord(record);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const openTimeTrialPage = () => {
    const playerVehicles = vehicles.filter(v => v.owner === "Player");
    if (playerVehicles.length > 0) setTrialCarId(playerVehicles[0].id);
    setTrialStep("staging");
    setIsTimeTrialOpen(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  if (inspectedRecord) {
    return (
      <div id="telemetry-inspection-page" className="space-y-6">
        <div className="bg-slate-900 border border-cyan-500/40 rounded-2xl p-5 sm:p-6 space-y-6 shadow-2xl">
          {/* Page Header with Back Button */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/10 pb-4">
            <div className="flex items-start sm:items-center gap-3.5">
              <button
                type="button"
                id="telemetry-back-btn"
                onClick={() => {
                  setInspectedRecord(null);
                  window.scrollTo({ top: 0, behavior: "smooth" });
                }}
                className="min-h-[44px] px-3.5 py-2 rounded-xl bg-white/5 hover:bg-white/15 border border-white/15 text-slate-200 hover:text-white text-xs font-mono font-bold flex items-center gap-1.5 transition-colors cursor-pointer shrink-0"
              >
                <ArrowLeft className="w-4 h-4 text-cyan-400" />
                <span>Back to Leaderboards</span>
              </button>

              <div className="flex items-center gap-3">
                <RacerAvatar 
                  src={inspectedRecord.avatar} 
                  racerName={inspectedRecord.username} 
                  size="md"
                  className="w-12 h-12 rounded-lg border border-cyan-400/40 shrink-0"
                />
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <h1 className="text-lg sm:text-xl font-black italic text-white uppercase tracking-wide">
                      GHOST &amp; TELEMETRY INSPECTION
                    </h1>
                    {inspectedRecord.crewTag && (
                      <span className="text-[10px] px-1.5 py-0.5 bg-purple-900/60 border border-purple-500/40 text-purple-300 rounded font-mono font-bold">
                        [{inspectedRecord.crewTag}]
                      </span>
                    )}
                    <span className="text-[10px] px-2 py-0.5 bg-yellow-500/20 text-yellow-400 border border-yellow-500/40 rounded font-mono font-bold">
                      RANK #{inspectedRecord.rank}
                    </span>
                  </div>
                  <p className="text-xs text-slate-400 font-mono mt-0.5">
                    {inspectedRecord.username} • {inspectedRecord.trackName} • {inspectedRecord.carName}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Lap Metrics Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 font-mono text-center">
            <div className="bg-black/60 border border-white/10 p-4 rounded-xl">
              <span className="text-[10px] text-slate-400 block">OFFICIAL LAP</span>
              <span className="text-xl font-black text-cyan-300">{inspectedRecord.lapTime}</span>
            </div>
            <div className="bg-black/60 border border-white/10 p-4 rounded-xl">
              <span className="text-[10px] text-slate-400 block">TRAP SPEED</span>
              <span className="text-xl font-black text-emerald-400">{inspectedRecord.topSpeedMph} MPH</span>
            </div>
            <div className="bg-black/60 border border-white/10 p-4 rounded-xl">
              <span className="text-[10px] text-slate-400 block">CPR RATING</span>
              <span className="text-xl font-black text-purple-300">{inspectedRecord.carCpr} CPR</span>
            </div>
          </div>

          {/* Split Sectors Analysis */}
          <div className="space-y-2 font-mono">
            <span className="text-xs text-slate-400 uppercase tracking-wider block">
              SECTOR SPLIT TIMES:
            </span>
            <div className="grid grid-cols-3 gap-3 text-center text-sm">
              <div className="bg-purple-950/30 border border-purple-500/30 p-3 rounded-xl">
                <span className="text-[10px] text-purple-400 block">SECTOR 1</span>
                <span className="font-bold text-white">{inspectedRecord.sectors.s1}</span>
              </div>
              <div className="bg-blue-950/30 border border-cyan-500/30 p-3 rounded-xl">
                <span className="text-[10px] text-cyan-400 block">SECTOR 2</span>
                <span className="font-bold text-white">{inspectedRecord.sectors.s2}</span>
              </div>
              <div className="bg-emerald-950/30 border border-emerald-500/30 p-3 rounded-xl">
                <span className="text-[10px] text-emerald-400 block">SECTOR 3</span>
                <span className="font-bold text-white">{inspectedRecord.sectors.s3}</span>
              </div>
            </div>
          </div>

          {/* Verified Telemetry Badge */}
          <div className="bg-black/60 border border-emerald-500/30 p-4 rounded-xl font-mono text-xs space-y-1">
            <div className="flex items-center justify-between text-emerald-400 font-bold">
              <span className="flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-emerald-400" /> TELEMETRY RECORD VERIFIED
              </span>
              <span className="text-[10px] text-slate-400 font-normal">SESSION #1982341</span>
            </div>
            <div className="text-[11px] text-slate-400 truncate">
              TIMING LOG ID: <span className="text-slate-300">{inspectedRecord.txHash}</span>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => {
                const trackId = inspectedRecord.trackId;
                setInspectedRecord(null);
                if (onChallengeTrack) {
                  onChallengeTrack(trackId);
                } else {
                  setActiveTab("track");
                }
              }}
              className="min-h-[44px] px-6 py-3 bg-gradient-to-r from-yellow-500 to-amber-500 hover:from-yellow-400 hover:to-amber-400 text-black font-black text-xs uppercase tracking-wider rounded-xl transition-all flex items-center justify-center gap-1.5 shadow-lg shadow-yellow-500/20 cursor-pointer"
            >
              <Crosshair className="w-4 h-4 fill-black" /> CHALLENGE THIS GHOST TIME
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (isTimeTrialOpen) {
    return (
      <div id="time-attack-stage-page" className="space-y-6 font-mono">
        <div className="bg-slate-900 border border-yellow-500/40 rounded-2xl p-5 sm:p-6 space-y-6 shadow-2xl max-w-3xl mx-auto">
          {/* Page Header with Back Button */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/10 pb-4">
            <div className="flex items-start sm:items-center gap-3.5">
              <button
                type="button"
                id="time-trial-back-btn"
                onClick={() => {
                  setIsTimeTrialOpen(false);
                  window.scrollTo({ top: 0, behavior: "smooth" });
                }}
                className="min-h-[44px] px-3.5 py-2 rounded-xl bg-white/5 hover:bg-white/15 border border-white/15 text-slate-200 hover:text-white text-xs font-mono font-bold flex items-center gap-1.5 transition-colors cursor-pointer shrink-0"
              >
                <ArrowLeft className="w-4 h-4 text-yellow-400" />
                <span>Back to Leaderboards</span>
              </button>
              <div>
                <span className="text-[10px] text-yellow-400 font-bold tracking-widest uppercase block">
                  TIME ATTACK STAGE
                </span>
                <h1 className="text-lg sm:text-2xl font-black text-white italic uppercase">
                  {currentTrack.name}
                </h1>
              </div>
            </div>
          </div>

          {trialStep === "staging" && (
            <div className="space-y-5">
              <div className="space-y-2">
                <label className="text-xs text-slate-400 block font-bold uppercase">
                  SELECT VEHICLE FROM GARAGE:
                </label>
                <select
                  value={trialCarId}
                  onChange={(e) => setTrialCarId(e.target.value)}
                  className="w-full bg-black/80 border border-white/15 rounded-xl p-3 text-xs text-white focus:outline-none focus:border-yellow-400"
                >
                  {vehicles.filter(v => v.owner === "Player").map(v => (
                    <option key={v.id} value={v.id}>
                      {v.manufacturer} {v.model} • {v.totalCPR} CPR ({v.engineType || "Twin-Turbo V6"})
                    </option>
                  ))}
                </select>
              </div>

              <div className="bg-black/60 border border-white/10 p-4 rounded-xl text-xs space-y-2 text-slate-300">
                <div className="flex justify-between">
                  <span className="text-slate-500">Track Distance:</span>
                  <span className="font-bold text-white">{currentTrack.distance}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Target Time to Beat:</span>
                  <span className="font-bold text-yellow-400">{currentTrack.recordTime}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Entry Fuel Fee:</span>
                  <span className="font-bold text-purple-400">10 FUEL (Deducted)</span>
                </div>
              </div>

              <button
                type="button"
                onClick={launchTimeTrial}
                className="w-full min-h-[44px] py-3 bg-gradient-to-r from-yellow-500 to-amber-500 hover:from-yellow-400 hover:to-amber-400 text-black font-black text-xs uppercase tracking-wider rounded-xl transition-all flex items-center justify-center gap-1.5 shadow-lg shadow-yellow-500/30 cursor-pointer"
              >
                <Zap className="w-4 h-4 fill-black" /> COMMENCE HOT LAP TRIAL
              </button>
            </div>
          )}

          {trialStep === "running" && (
            <div className="space-y-4 py-6 text-center">
              <div className="relative w-20 h-20 mx-auto flex items-center justify-center">
                <Timer className="w-16 h-16 text-yellow-400 animate-spin" />
              </div>

              <div className="space-y-1">
                <span className="text-sm font-black text-white">RECORDING LIVE CIRCUIT RUN...</span>
                <p className="text-xs text-cyan-400 animate-pulse">{trialTelemetry}</p>
              </div>

              <div className="w-full bg-black/80 rounded-full h-2.5 overflow-hidden border border-white/10">
                <div 
                  className="bg-gradient-to-r from-yellow-500 to-cyan-400 h-full transition-all duration-300"
                  style={{ width: `${trialProgress}%` }}
                />
              </div>
            </div>
          )}

          {trialStep === "finished" && (
            <div className="space-y-5 text-center">
              <div className="w-14 h-14 rounded-full bg-emerald-500/20 border border-emerald-400 text-emerald-400 flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-7 h-7" />
              </div>

              <div>
                <span className="text-[10px] text-slate-400 uppercase block">OFFICIAL RECORDED LAP TIME</span>
                <div className="text-3xl font-black text-yellow-400 tracking-wider mt-1">
                  {trialFinalTime}
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3 text-center text-xs">
                <div className="bg-black/60 p-3 rounded-xl border border-white/10">
                  <span className="text-[9px] text-slate-400 block">S1</span>
                  <span className="font-bold text-white">{trialSectorTimes.s1}s</span>
                </div>
                <div className="bg-black/60 p-3 rounded-xl border border-white/10">
                  <span className="text-[9px] text-slate-400 block">S2</span>
                  <span className="font-bold text-white">{trialSectorTimes.s2}s</span>
                </div>
                <div className="bg-black/60 p-3 rounded-xl border border-white/10">
                  <span className="text-[9px] text-slate-400 block">S3</span>
                  <span className="font-bold text-white">{trialSectorTimes.s3}s</span>
                </div>
              </div>

              <p className="text-xs text-emerald-400">
                ✓ Recorded to global leaderboard &amp; telemetry vault!
              </p>

              <button
                type="button"
                onClick={() => {
                  setIsTimeTrialOpen(false);
                  window.scrollTo({ top: 0, behavior: "smooth" });
                }}
                className="w-full min-h-[44px] py-3 bg-white/10 hover:bg-white/20 text-white font-bold text-xs uppercase rounded-xl border border-white/15 transition-colors cursor-pointer"
              >
                BACK TO UPDATED LEADERBOARDS
              </button>
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6" id="competitive-leaderboard-root">
      
      {/* Header Banner */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 border-b border-white/10 pb-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="p-2 rounded-lg bg-yellow-500/10 border border-yellow-500/30 text-yellow-400">
              <Trophy className="w-5 h-5 animate-pulse" />
            </span>
            <div>
              <h1 className="text-xl sm:text-2xl font-black italic tracking-wide text-white uppercase flex items-center gap-2">
                GLOBAL CIRCUIT LEADERBOARDS
              </h1>
              <p className="text-xs text-slate-400">
                Official verified lap times across Timed Carbon circuits • Telemetry certified
              </p>
            </div>
          </div>
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-2.5 flex-wrap">
          {/* Season Toggle Tabs */}
          <div className="md:hidden w-full sm:w-auto">
            <MobileTabDropdown
              id="mobile-comp-season-select"
              label="Leaderboard Mode"
              ariaLabel="Select leaderboard season mode"
              value={seasonTab}
              onChange={(val) => setSeasonTab(val as "season1" | "alltime" | "daily")}
              accent="purple"
              options={[
                { value: "season1", label: "SEASON 1" },
                { value: "alltime", label: "ALL-TIME HALL" },
                { value: "daily", label: "24H TIME ATTACK" }
              ]}
            />
          </div>

          <div className="hidden md:flex bg-black/50 p-1 rounded-lg border border-white/10 items-center gap-1 text-[11px] font-mono">
            <button
              onClick={() => setSeasonTab("season1")}
              className={`px-3 py-1.5 rounded transition-all font-bold ${
                seasonTab === "season1" 
                  ? "bg-purple-600 text-white shadow-lg shadow-purple-600/30" 
                  : "text-slate-400 hover:text-white"
              }`}
            >
              SEASON 1
            </button>
            <button
              onClick={() => setSeasonTab("alltime")}
              className={`px-3 py-1.5 rounded transition-all font-bold ${
                seasonTab === "alltime" 
                  ? "bg-purple-600 text-white shadow-lg shadow-purple-600/30" 
                  : "text-slate-400 hover:text-white"
              }`}
            >
              ALL-TIME HALL
            </button>
            <button
              onClick={() => setSeasonTab("daily")}
              className={`px-3 py-1.5 rounded transition-all font-bold ${
                seasonTab === "daily" 
                  ? "bg-purple-600 text-white shadow-lg shadow-purple-600/30" 
                  : "text-slate-400 hover:text-white"
              }`}
            >
              24H TIME ATTACK
            </button>
          </div>

          {/* Staged Time Trial Launch Button */}
          <button
            onClick={openTimeTrialPage}
            className="px-4 py-2 bg-gradient-to-r from-yellow-500 to-amber-500 hover:from-yellow-400 hover:to-amber-400 text-black font-black text-xs uppercase tracking-wider rounded-lg shadow-lg shadow-yellow-500/20 active:scale-95 transition-all flex items-center gap-1.5"
          >
            <Zap className="w-4 h-4 fill-black" /> STAGE TIME ATTACK
          </button>
        </div>
      </div>

      {/* Circuit Selection Carousel / Tabs */}
      <div className="md:hidden">
        <MobileTabDropdown
          id="mobile-comp-track-select"
          label="Active Circuit"
          ariaLabel="Select circuit leaderboard"
          value={selectedTrackId}
          onChange={(val) => setSelectedTrackId(val)}
          accent="cyan"
          options={TRACK_LIST.map((track) => ({
            value: track.id,
            label: `${track.name} (${track.difficulty} · WR ${track.recordTime})`
          }))}
        />
      </div>

      <div className="hidden md:grid grid-cols-3 lg:grid-cols-5 gap-2.5">
        {TRACK_LIST.map((track) => {
          const isSelected = track.id === selectedTrackId;
          return (
            <button
              key={track.id}
              onClick={() => setSelectedTrackId(track.id)}
              className={`p-3 rounded-xl border text-left transition-all duration-200 relative overflow-hidden flex flex-col justify-between ${
                isSelected 
                  ? "bg-gradient-to-b from-purple-950/80 to-black border-cyan-400 ring-1 ring-cyan-400/40 shadow-[0_0_15px_rgba(6,182,212,0.25)]" 
                  : "bg-black/40 hover:bg-black/70 border-white/5 text-slate-400 hover:border-white/20"
              }`}
            >
              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <span className={`text-[9px] font-mono uppercase tracking-widest ${isSelected ? "text-cyan-300 font-black" : "text-slate-500"}`}>
                    {track.distance}
                  </span>
                  <span className={`text-[8px] font-mono px-1.5 py-0.5 rounded border ${
                    track.difficulty === "Pro" ? "bg-red-950/60 border-red-500/40 text-red-300" :
                    track.difficulty === "Expert" ? "bg-purple-950/60 border-purple-500/40 text-purple-300" :
                    "bg-blue-950/60 border-blue-500/40 text-blue-300"
                  }`}>
                    {track.difficulty}
                  </span>
                </div>
                <h3 className={`text-xs font-black italic tracking-wider uppercase truncate ${isSelected ? "text-white" : "text-slate-300"}`}>
                  {track.name}
                </h3>
              </div>

              <div className="pt-2 mt-2 border-t border-white/5 flex items-center justify-between text-[10px] font-mono">
                <span className="text-slate-500">WR:</span>
                <span className={`font-bold ${isSelected ? "text-amber-400" : "text-slate-300"}`}>
                  {track.recordTime}
                </span>
              </div>
            </button>
          );
        })}
      </div>

      {/* Active Track Highlight Banner Card */}
      <div className={`rounded-xl p-5 border border-white/10 bg-gradient-to-r ${currentTrack.ambientColor} via-black/80 to-black relative overflow-hidden shadow-2xl`}>
        <div className="absolute top-0 right-0 p-8 opacity-10 pointer-events-none">
          <Activity className="w-64 h-64 text-white" />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center relative z-10">
          <div className="md:col-span-8 space-y-2">
            <div className="flex items-center gap-2">
              <span className="px-2 py-0.5 rounded bg-cyan-500/20 border border-cyan-500/40 text-cyan-300 text-[10px] font-mono font-bold tracking-widest uppercase">
                CIRCUIT TELEMETRY
              </span>
              <span className="text-xs text-slate-400 font-mono">
                {currentTrack.distance} • {currentTrack.turns} TURNS
              </span>
            </div>
            <h2 className="text-xl sm:text-2xl font-black italic text-white tracking-wide">
              {currentTrack.name}
            </h2>
            <p className="text-xs text-slate-300 max-w-xl leading-relaxed">
              {currentTrack.description}
            </p>
          </div>

          <div className="md:col-span-4 flex flex-col sm:flex-row md:flex-col gap-3 justify-end items-start md:items-end font-mono">
            <div className="bg-black/70 border border-white/10 p-3 rounded-lg w-full md:w-auto text-left md:text-right">
              <span className="text-[9px] text-slate-400 uppercase block">ALL-TIME WORLD RECORD</span>
              <div className="text-base font-black text-amber-400 tracking-wider">
                {currentTrack.recordTime}
              </div>
              <span className="text-[10px] text-slate-300 block">
                Held by <strong className="text-white">{currentTrack.recordHolder}</strong>
              </span>
            </div>

            <button
              onClick={() => {
                if (onChallengeTrack) {
                  onChallengeTrack(selectedTrackId);
                } else {
                  setActiveTab("track");
                }
              }}
              className="w-full md:w-auto px-4 py-2 bg-cyan-500 hover:bg-cyan-400 text-black font-black text-xs uppercase tracking-wider rounded-lg transition-all flex items-center justify-center gap-1.5 shadow-lg shadow-cyan-500/20"
            >
              <Play className="w-3.5 h-3.5 fill-black" /> LAUNCH MANUAL SIMULATOR
            </button>
          </div>
        </div>
      </div>

      {/* Podium Showcase (Top 3 Record Holders) */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        
        {/* 2nd Place (Silver) */}
        {top2 && (
          <div className="order-2 md:order-1 bg-glass rounded-xl p-4 border border-slate-400/30 relative overflow-hidden flex flex-col justify-between hover:border-slate-300/50 transition-all">
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-2.5">
                <span className="w-7 h-7 rounded-lg bg-slate-400/20 border border-slate-300/40 text-slate-300 font-mono font-black text-xs flex items-center justify-center shadow">
                  #2
                </span>
                <RacerAvatar 
                  src={top2.avatar} 
                  racerName={top2.username} 
                  size="sm"
                  className="w-10 h-10 rounded-lg border border-slate-300/30"
                />
                <div>
                  <div className="flex items-center gap-1">
                    <span className="text-xs font-bold text-white truncate max-w-[120px]">{top2.username}</span>
                    {top2.crewTag && (
                      <span className="text-[9px] px-1 bg-white/10 rounded font-mono text-purple-300 font-bold">
                        [{top2.crewTag}]
                      </span>
                    )}
                  </div>
                  <span className="text-[10px] text-slate-400 block truncate">{top2.carName}</span>
                </div>
              </div>
              <Medal className="w-5 h-5 text-slate-300 shrink-0" />
            </div>

            <div className="pt-4 mt-3 border-t border-white/5 flex items-center justify-between font-mono">
              <div>
                <span className="text-[9px] text-slate-400 block">LAP TIME</span>
                <span className="text-base font-black text-slate-100">{top2.lapTime}</span>
              </div>
              <div className="text-right">
                <span className="text-[9px] text-slate-400 block">GAP TO P1</span>
                <span className="text-xs font-bold text-slate-400">{formatGap(top2.lapTimeMs)}</span>
              </div>
            </div>
          </div>
        )}

        {/* 1st Place (Gold Champion) */}
        {top1 && (
          <div className="order-1 md:order-2 bg-gradient-to-b from-yellow-950/40 via-black to-slate-950 rounded-xl p-5 border border-yellow-500/40 relative overflow-hidden flex flex-col justify-between shadow-[0_0_25px_rgba(234,179,8,0.15)] ring-1 ring-yellow-500/30">
            <div className="absolute top-0 right-0 px-3 py-1 bg-yellow-500 text-black text-[9px] font-mono font-black tracking-widest rounded-bl-lg">
              CIRCUIT CHAMPION
            </div>

            <div className="flex items-start justify-between mt-1">
              <div className="flex items-center gap-3">
                <span className="w-8 h-8 rounded-lg bg-yellow-500/30 border border-yellow-500/60 text-yellow-400 font-mono font-black text-sm flex items-center justify-center shadow-lg shadow-yellow-500/20">
                  🥇
                </span>
                <RacerAvatar 
                  src={top1.avatar} 
                  racerName={top1.username} 
                  size="md"
                  showGlow
                  className="w-12 h-12 rounded-lg border-2 border-yellow-500/50 shadow-md"
                />
                <div>
                  <div className="flex items-center gap-1.5">
                    <span className="text-sm font-black text-yellow-400">{top1.username}</span>
                    {top1.crewTag && (
                      <span className="text-[10px] px-1.5 py-0.5 bg-yellow-500/20 border border-yellow-500/40 rounded font-mono text-yellow-300 font-bold">
                        [{top1.crewTag}]
                      </span>
                    )}
                  </div>
                  <span className="text-[11px] text-slate-300 block truncate">{top1.carName}</span>
                </div>
              </div>
            </div>

            <div className="pt-4 mt-4 border-t border-yellow-500/20 flex items-center justify-between font-mono">
              <div>
                <span className="text-[9px] text-yellow-500/80 font-bold block">FASTEST LAP</span>
                <span className="text-lg font-black text-yellow-400">{top1.lapTime}</span>
              </div>
              <div className="text-right">
                <span className="text-[9px] text-slate-400 block">TOP TRAP SPEED</span>
                <span className="text-xs font-bold text-emerald-400">{top1.topSpeedMph} MPH</span>
              </div>
            </div>
          </div>
        )}

        {/* 3rd Place (Bronze) */}
        {top3 && (
          <div className="order-3 bg-glass rounded-xl p-4 border border-amber-700/30 relative overflow-hidden flex flex-col justify-between hover:border-amber-600/50 transition-all">
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-2.5">
                <span className="w-7 h-7 rounded-lg bg-amber-700/20 border border-amber-600/40 text-amber-500 font-mono font-black text-xs flex items-center justify-center shadow">
                  #3
                </span>
                <RacerAvatar 
                  src={top3.avatar} 
                  racerName={top3.username} 
                  size="sm"
                  className="w-10 h-10 rounded-lg border border-amber-600/30"
                />
                <div>
                  <div className="flex items-center gap-1">
                    <span className="text-xs font-bold text-white truncate max-w-[120px]">{top3.username}</span>
                    {top3.crewTag && (
                      <span className="text-[9px] px-1 bg-white/10 rounded font-mono text-purple-300 font-bold">
                        [{top3.crewTag}]
                      </span>
                    )}
                  </div>
                  <span className="text-[10px] text-slate-400 block truncate">{top3.carName}</span>
                </div>
              </div>
              <Medal className="w-5 h-5 text-amber-600 shrink-0" />
            </div>

            <div className="pt-4 mt-3 border-t border-white/5 flex items-center justify-between font-mono">
              <div>
                <span className="text-[9px] text-slate-400 block">LAP TIME</span>
                <span className="text-base font-black text-slate-100">{top3.lapTime}</span>
              </div>
              <div className="text-right">
                <span className="text-[9px] text-slate-400 block">GAP TO P1</span>
                <span className="text-xs font-bold text-slate-400">{formatGap(top3.lapTimeMs)}</span>
              </div>
            </div>
          </div>
        )}

      </div>

      {/* Pinned Player Standing HUD */}
      {playerRecord ? (
        <div className="bg-gradient-to-r from-purple-950/60 via-slate-900/80 to-black border-2 border-purple-500/50 rounded-xl p-4 relative overflow-hidden shadow-lg">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-purple-600/30 border border-purple-400/60 text-purple-300 font-mono font-black text-sm flex items-center justify-center">
                #{playerRecord.rank}
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-black text-purple-300 uppercase tracking-wide">
                    YOUR CURRENT BEST RECORD
                  </span>
                  <span className="text-[10px] px-1.5 py-0.2 bg-purple-500/20 text-purple-200 rounded font-mono font-bold">
                    TOP {Math.max(1, Math.round((playerRecord.rank / trackRecords.length) * 100))}%
                  </span>
                </div>
                <div className="text-sm font-bold text-white mt-0.5">
                  {playerRecord.carName} • {playerRecord.topSpeedMph} MPH Trap
                </div>
              </div>
            </div>

            <div className="flex items-center gap-6 font-mono text-right w-full sm:w-auto justify-between sm:justify-end border-t sm:border-t-0 pt-2 sm:pt-0 border-white/5">
              <div>
                <span className="text-[9px] text-slate-400 block">PERSONAL BEST</span>
                <span className="text-base font-black text-cyan-300">{playerRecord.lapTime}</span>
              </div>
              <div>
                <span className="text-[9px] text-slate-400 block">GAP TO P1</span>
                <span className="text-xs font-bold text-purple-400">{formatGap(playerRecord.lapTimeMs)}</span>
              </div>
              <button
                onClick={openTimeTrialPage}
                className="px-3 py-1.5 bg-purple-600 hover:bg-purple-500 text-white rounded text-xs font-bold tracking-wider uppercase transition-all shadow cursor-pointer"
              >
                BEAT TIME
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div className="bg-black/40 border border-white/5 rounded-xl p-4 text-center text-slate-400 font-mono text-xs flex items-center justify-between">
          <span>You have not set an official lap time on this circuit yet.</span>
          <button
            onClick={openTimeTrialPage}
            className="px-3 py-1 bg-yellow-500 hover:bg-yellow-400 text-black font-bold text-xs uppercase rounded cursor-pointer"
          >
            SET TIME NOW
          </button>
        </div>
      )}

      {/* Filter Bar & Search */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-glass p-3 rounded-xl">
        {/* Class Filter Badges */}
        <div className="md:hidden w-full">
          <MobileTabDropdown
            id="mobile-comp-class-select"
            label="Racing Class"
            ariaLabel="Filter leaderboard by racing class"
            value={selectedClass}
            onChange={(val) => setSelectedClass(val)}
            accent="cyan"
            options={["ALL", "S", "A", "B", "C"].map((cls) => ({
              value: cls,
              label: cls === "ALL" ? "ALL CLASSES" : `CLASS ${cls}`
            }))}
          />
        </div>

        <div className="hidden md:flex items-center gap-1.5 flex-wrap">
          <span className="text-[10px] text-slate-500 font-mono uppercase mr-1 flex items-center gap-1">
            <Filter className="w-3 h-3" /> CLASS:
          </span>
          {["ALL", "S", "A", "B", "C"].map((cls) => (
            <button
              key={cls}
              onClick={() => setSelectedClass(cls)}
              className={`px-2.5 py-1 rounded text-xs font-mono font-bold transition-all ${
                selectedClass === cls
                  ? "bg-cyan-500 text-black shadow-md shadow-cyan-500/20"
                  : "bg-black/40 text-slate-400 hover:text-white border border-white/5"
              }`}
            >
              {cls === "ALL" ? "ALL CLASSES" : `CLASS ${cls}`}
            </button>
          ))}
        </div>

        {/* Search Driver or Car */}
        <div className="relative min-w-[240px]">
          <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search driver or car..."
            className="w-full bg-black/60 border border-white/10 rounded-lg pl-9 pr-3 py-1.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-cyan-400"
          />
        </div>
      </div>

      {/* Main Leaderboard Table */}
      <div className="bg-glass rounded-xl border border-white/5 overflow-hidden shadow-xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs font-mono">
            <thead>
              <tr className="bg-black/60 border-b border-white/10 text-[10px] text-slate-400 uppercase tracking-wider">
                <th className="py-3 px-4 w-16 text-center">RANK</th>
                <th className="py-3 px-4">DRIVER / CREW</th>
                <th className="py-3 px-4">LAP TIME</th>
                <th className="py-3 px-4 hidden md:table-cell">SECTOR SPLITS (S1 / S2 / S3)</th>
                <th className="py-3 px-4">VEHICLE & SETUP</th>
                <th className="py-3 px-4 text-right">TOP SPEED</th>
                <th className="py-3 px-4 text-center hidden lg:table-cell">TELEMETRY PROOF</th>
                <th className="py-3 px-4 text-right">TELEMETRY</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {trackRecords.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-slate-500">
                    No lap records found matching your filters.
                  </td>
                </tr>
              ) : (
                trackRecords.map((record) => {
                  const isPlayer = record.isPlayer || record.username.includes("You");
                  return (
                    <tr
                      key={record.id}
                      className={`hover:bg-white/5 transition-colors cursor-pointer ${
                        isPlayer ? "bg-purple-950/20 font-semibold" : ""
                      }`}
                      onClick={() => openTelemetryPage(record)}
                    >
                      {/* Rank */}
                      <td className="py-3 px-4 text-center">
                        <span className={`inline-flex items-center justify-center w-6 h-6 rounded font-black text-xs ${
                          record.rank === 1 ? "bg-yellow-500/20 text-yellow-400 border border-yellow-500/40" :
                          record.rank === 2 ? "bg-slate-300/20 text-slate-200 border border-slate-300/40" :
                          record.rank === 3 ? "bg-amber-600/20 text-amber-400 border border-amber-600/40" :
                          "text-slate-400"
                        }`}>
                          {record.rank}
                        </span>
                      </td>

                      {/* Driver */}
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-2.5">
                          <RacerAvatar 
                            src={record.avatar} 
                            racerName={record.username} 
                            size="xs"
                            className="w-7 h-7 rounded object-cover border border-white/10"
                          />
                          <div>
                            <div className="flex items-center gap-1.5">
                              <span className={`font-bold ${isPlayer ? "text-purple-300" : "text-white"}`}>
                                {record.username}
                              </span>
                              {record.crewTag && (
                                <span className="text-[9px] px-1 py-0.2 bg-white/10 rounded text-slate-300 font-mono">
                                  [{record.crewTag}]
                                </span>
                              )}
                            </div>
                            <span className="text-[9px] text-slate-500 flex items-center gap-1 font-sans">
                              {record.date} • {record.weather} setup
                            </span>
                          </div>
                        </div>
                      </td>

                      {/* Lap Time */}
                      <td className="py-3 px-4">
                        <div className="font-black text-sm text-cyan-300">
                          {record.lapTime}
                        </div>
                        <span className="text-[9px] text-slate-500">
                          {formatGap(record.lapTimeMs)}
                        </span>
                      </td>

                      {/* Sectors */}
                      <td className="py-3 px-4 hidden md:table-cell">
                        <div className="flex items-center gap-2 text-[10px]">
                          <span className="text-purple-300">S1: {record.sectors.s1}</span>
                          <span className="text-slate-600">•</span>
                          <span className="text-emerald-300">S2: {record.sectors.s2}</span>
                          <span className="text-slate-600">•</span>
                          <span className="text-amber-300">S3: {record.sectors.s3}</span>
                        </div>
                      </td>

                      {/* Vehicle */}
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-1.5">
                          <span className={`px-1.5 py-0.5 rounded text-[9px] font-bold ${
                            record.carClass === "S" ? "bg-red-500/20 text-red-400 border border-red-500/30" :
                            record.carClass === "A" ? "bg-purple-500/20 text-purple-400 border border-purple-500/30" :
                            "bg-blue-500/20 text-blue-400 border border-blue-500/30"
                          }`}>
                            {record.carClass}
                          </span>
                          <span className="text-white font-bold truncate max-w-[150px]">{record.carName}</span>
                        </div>
                        <span className="text-[9px] text-slate-500 truncate block">{record.engineType}</span>
                      </td>

                      {/* Top Speed */}
                      <td className="py-3 px-4 text-right font-bold text-white">
                        {record.topSpeedMph} <span className="text-[9px] text-slate-500">MPH</span>
                      </td>

                      {/* Ledger Proof */}
                      <td className="py-3 px-4 text-center hidden lg:table-cell">
                        <span className="inline-flex items-center gap-1 text-[10px] text-emerald-400 bg-emerald-950/40 border border-emerald-500/30 px-2 py-0.5 rounded">
                          <ShieldCheck className="w-3 h-3" /> VERIFIED
                        </span>
                      </td>

                      {/* Telemetry Action */}
                      <td className="py-3 px-4 text-right">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            openTelemetryPage(record);
                          }}
                          className="px-2.5 py-1 bg-white/5 hover:bg-white/10 text-cyan-300 border border-cyan-500/30 rounded text-[10px] font-bold uppercase transition-all flex items-center gap-1 ml-auto cursor-pointer"
                        >
                          <Eye className="w-3 h-3" /> TELEMETRY
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

    </div>
  );
}
