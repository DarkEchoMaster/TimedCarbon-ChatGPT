/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Simplified Daily Missions Page
 * Displays strictly Daily Missions organized into clear, titled and described components:
 *   1. Daily Missions Overview (pilot balance summary & quick controls)
 *   2. Daily Progress & Master Crate Bonus
 *   3. Daily Featured Circuit Tracks (designed 1-to-1 spline blueprints & direct launch)
 *   4. Daily Objective Categories & Mission Cards
 */

import React, { useMemo, useState } from "react";
import {
  CheckCircle2,
  ChevronRight,
  Clock,
  Flag,
  Gauge,
  Gift,
  Map as MapIcon,
  Play,
  RefreshCw,
  ShieldCheck,
  Trophy,
  Wrench
} from "lucide-react";
import { useGame } from "../../context/GameContext";
import { DailyMission, MissionCategory } from "../../types";
import { GRAND_BONUS_REWARD } from "../../data/dailyMissionsData";
import MobileTabDropdown from "../ui/MobileTabDropdown";
import { TRACK_3D_CONFIGS, Track3DConfig } from "../track/Track3DFactory";
import { computeSplineMiniMapData } from "../track/racePhysics3D";

interface DesignedTrackMeta {
  trackId: string;
  discipline: string;
  cornerCount: number;
  surfaceLabel: string;
  strokeColor: string;
  glowColor: string;
  recommendedMode: "3d-grandprix" | "drag";
  linkedMissionId: string;
  speedBenchmark: string;
}

const TRACK_BLUEPRINT_META: Record<string, DesignedTrackMeta> = {
  "neo-shinjuku": {
    trackId: "neo-shinjuku",
    discipline: "Street GP",
    cornerCount: 12,
    surfaceLabel: "Dark Urban Tarmac",
    strokeColor: "#22d3ee",
    glowColor: "rgba(34,211,238,0.35)",
    recommendedMode: "3d-grandprix",
    linkedMissionId: "dm-grandprix-podium",
    speedBenchmark: "198+ MPH Apex"
  },
  "cyber-ring": {
    trackId: "cyber-ring",
    discipline: "Tri-Oval Speedway",
    cornerCount: 6,
    surfaceLabel: "High-Banked Concrete",
    strokeColor: "#f59e0b",
    glowColor: "rgba(245,158,11,0.35)",
    recommendedMode: "3d-grandprix",
    linkedMissionId: "dm-grandprix-podium",
    speedBenchmark: "225+ MPH Draft"
  },
  "akina-drift": {
    trackId: "akina-drift",
    discipline: "Touge Switchbacks",
    cornerCount: 15,
    surfaceLabel: "Alpine Night Asphalt",
    strokeColor: "#f43f5e",
    glowColor: "rgba(244,63,94,0.35)",
    recommendedMode: "3d-grandprix",
    linkedMissionId: "dm-speed-demon",
    speedBenchmark: "145 MPH Hairpins"
  },
  "metro-drag": {
    trackId: "metro-drag",
    discipline: "1-Mile Pro Strip",
    cornerCount: 2,
    surfaceLabel: "Prepped VHT Drag Asphalt",
    strokeColor: "#fb7185",
    glowColor: "rgba(251,113,133,0.4)",
    recommendedMode: "3d-grandprix",
    linkedMissionId: "dm-drag-reaction",
    speedBenchmark: "210+ MPH Trap"
  },
  "outlaw-highway": {
    trackId: "outlaw-highway",
    discipline: "Coastal Expressway",
    cornerCount: 8,
    surfaceLabel: "Midnight Highway Deck",
    strokeColor: "#a855f7",
    glowColor: "rgba(168,85,247,0.35)",
    recommendedMode: "3d-grandprix",
    linkedMissionId: "dm-speed-demon",
    speedBenchmark: "235+ MPH Top Run"
  }
};

const MISSION_TRACK_MAP: Record<string, string> = {
  "dm-speed-demon": "outlaw-highway",
  "dm-grandprix-podium": "neo-shinjuku",
  "dm-drag-reaction": "metro-drag"
};

function TrackBlueprintSvg({
  config,
  strokeColor,
  size = 136,
  pad = 14
}: {
  config: Track3DConfig;
  strokeColor: string;
  size?: number;
  pad?: number;
}) {
  const miniMap = useMemo(
    () => computeSplineMiniMapData(config.curve, size, pad),
    [config, size, pad]
  );

  return (
    <svg
      viewBox={`0 0 ${miniMap.size} ${miniMap.size}`}
      className="w-full h-full overflow-visible"
      aria-label={`${config.name} circuit layout`}
    >
      {/* Subtle blueprint grid lines */}
      <defs>
        <pattern
          id={`grid-${config.id}-${size}`}
          width="16"
          height="16"
          patternUnits="userSpaceOnUse"
        >
          <path
            d="M 16 0 L 0 0 0 16"
            fill="none"
            stroke="rgba(148,163,184,0.08)"
            strokeWidth="0.75"
          />
        </pattern>
      </defs>
      <rect width={miniMap.size} height={miniMap.size} fill={`url(#grid-${config.id}-${size})`} rx="10" />

      {/* Outer curb halo */}
      <path
        d={miniMap.svgPath}
        fill="none"
        stroke={strokeColor}
        strokeOpacity="0.22"
        strokeWidth={size > 100 ? "11" : "8"}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Asphalt road deck */}
      <path
        d={miniMap.svgPath}
        fill="none"
        stroke="#0f172a"
        strokeWidth={size > 100 ? "6.5" : "4.5"}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Highlighted racing line */}
      <path
        d={miniMap.svgPath}
        fill="none"
        stroke={strokeColor}
        strokeWidth={size > 100 ? "2.4" : "1.8"}
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Sector nodes S1 / S2 / S3 */}
      {size > 95 &&
        miniMap.sectors.map((sec) => (
          <g key={sec.id}>
            <circle
              cx={sec.x}
              cy={sec.y}
              r="3"
              fill="#020617"
              stroke={strokeColor}
              strokeWidth="1.2"
            />
            <text
              x={sec.x + 5}
              y={sec.y - 4}
              fill="rgba(203,213,225,0.72)"
              fontSize="7"
              fontFamily="monospace"
              fontWeight="bold"
            >
              {sec.label}
            </text>
          </g>
        ))}

      {/* Start / Finish gate marker */}
      <rect
        x={miniMap.startPoint.x - 4}
        y={miniMap.startPoint.y - 4}
        width="8"
        height="8"
        rx="1.5"
        fill="#ffffff"
        stroke="#020617"
        strokeWidth="1.5"
      />
    </svg>
  );
}

export default function StoryView() {
  const {
    playerProfile,
    dailyMissions,
    dailyStreak,
    isGrandBonusClaimed,
    claimDailyMissionReward,
    claimGrandDailyBonus,
    simulateCompleteMission,
    resetDailyMissions,
    setActiveTab,
    startRacing
  } = useGame();

  const [activeCategory, setActiveCategory] = useState<MissionCategory | "all">("all");
  const [selectedTrackId, setSelectedTrackId] = useState<string>(TRACK_3D_CONFIGS[0].id);
  const [feedback, setFeedback] = useState<string | null>(null);

  const now = new Date();
  const midnight = new Date();
  midnight.setHours(24, 0, 0, 0);
  const diffMs = midnight.getTime() - now.getTime();
  const hoursLeft = Math.floor(diffMs / (1000 * 60 * 60));
  const minsLeft = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));

  const totalCount = dailyMissions.length;
  const completedCount = dailyMissions.filter((m) => m.isCompleted).length;
  const allCompleted = totalCount > 0 && completedCount === totalCount;
  const progressPercent = Math.round((completedCount / Math.max(1, totalCount)) * 100);

  const filteredMissions = useMemo(() => {
    if (activeCategory === "all") return dailyMissions;
    return dailyMissions.filter((m) => m.category === activeCategory);
  }, [dailyMissions, activeCategory]);

  const activeFeaturedTrack = useMemo(
    () => TRACK_3D_CONFIGS.find((t) => t.id === selectedTrackId) || TRACK_3D_CONFIGS[0],
    [selectedTrackId]
  );
  const activeFeaturedMeta = TRACK_BLUEPRINT_META[activeFeaturedTrack.id] || TRACK_BLUEPRINT_META["neo-shinjuku"];

  const handleLaunchTrack = (config: Track3DConfig) => {
    const meta = TRACK_BLUEPRINT_META[config.id];
    const trackIndex = TRACK_3D_CONFIGS.findIndex((t) => t.id === config.id);
    startRacing({
      mode: meta?.recommendedMode || "3d-grandprix",
      trackId: config.id,
      trackIndex: trackIndex >= 0 ? trackIndex : 0,
      directLaunch: true,
      weather: "clear"
    });
  };

  const handleClaim = (missionId: string, title: string) => {
    claimDailyMissionReward(missionId);
    setFeedback(`Collected reward for "${title}".`);
    setTimeout(() => setFeedback(null), 3000);
  };

  const handleClaimCrate = () => {
    claimGrandDailyBonus();
    setFeedback("Unlocked Daily Master Crate rewards.");
    setTimeout(() => setFeedback(null), 3500);
  };

  const getCategoryIcon = (category: MissionCategory) => {
    switch (category) {
      case "racing":
        return <Flag className="w-3.5 h-3.5 text-cyan-400" />;
      case "tuning":
        return <Wrench className="w-3.5 h-3.5 text-amber-400" />;
      case "exotic":
        return <ShieldCheck className="w-3.5 h-3.5 text-purple-400" />;
      default:
        return <Trophy className="w-3.5 h-3.5 text-cyan-400" />;
    }
  };

  const formatRewardText = (mission: DailyMission) => {
    const parts: string[] = [];
    if (mission.reward.credits) parts.push(`+${mission.reward.credits.toLocaleString()} CR`);
    if (mission.reward.fuel) parts.push(`+${mission.reward.fuel} FUEL`);
    if (mission.reward.part) parts.push(mission.reward.part.name);
    return parts.join(" · ");
  };

  return (
    <div className="space-y-6 py-6 max-w-6xl mx-auto" id="story-view-root">
      {/* Component 1: Daily Missions Overview */}
      <section className="border-b border-white/10 pb-5 flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl font-black text-white tracking-tight">Daily Missions</h1>
          <p className="text-xs text-slate-400 max-w-2xl">
            Complete today&apos;s racing, tuning, and collector objectives before midnight reset to earn Credits, Fuel Points, and salvage hardware.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-4 text-xs font-mono tabular-nums">
          <div>
            <span className="text-[10px] text-slate-500 uppercase block">Daily Streak</span>
            <span className="text-sm font-bold text-amber-300">{dailyStreak} Days</span>
          </div>
          <div className="h-6 w-px bg-white/10" />
          <div>
            <span className="text-[10px] text-slate-500 uppercase block">Fuel Reserve</span>
            <span className="text-sm font-bold text-purple-300">
              {(playerProfile.fuel || 0).toLocaleString()} FUEL
            </span>
          </div>
          <div className="h-6 w-px bg-white/10" />
          <div>
            <span className="text-[10px] text-slate-500 uppercase block">Reset Timer</span>
            <span className="text-sm font-bold text-cyan-300 flex items-center gap-1">
              <Clock className="w-3.5 h-3.5" /> {hoursLeft}h {minsLeft}m
            </span>
          </div>
          <button
            type="button"
            onClick={resetDailyMissions}
            className="min-h-[38px] px-3 py-1.5 bg-white/5 hover:bg-white/10 text-slate-300 hover:text-white rounded-lg border border-white/10 flex items-center gap-1.5 transition-colors cursor-pointer"
            title="Refresh daily missions"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Reset</span>
          </button>
        </div>
      </section>

      {feedback && (
        <div className="rounded-xl border border-emerald-500/40 bg-emerald-950/40 px-4 py-2.5 text-xs font-mono font-bold text-emerald-200">
          {feedback}
        </div>
      )}

      {/* Component 2: Daily Progress & Master Crate */}
      <section className="rounded-2xl border border-white/10 bg-[#070b18]/90 p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-black text-white">Daily Completion &amp; Master Crate</h2>
            <p className="text-xs text-slate-400">
              Finish all {totalCount} daily missions to unlock the Master Crate bonus containing{" "}
              <span className="text-amber-300 font-mono font-semibold tabular-nums">
                +{GRAND_BONUS_REWARD.credits.toLocaleString()} CR
              </span>
              ,{" "}
              <span className="text-purple-300 font-mono font-semibold tabular-nums">
                +{GRAND_BONUS_REWARD.fuel} FUEL
              </span>
              , and{" "}
              <span className="text-cyan-300 font-semibold">{GRAND_BONUS_REWARD.part.name}</span>.
            </p>
          </div>

          <button
            type="button"
            onClick={handleClaimCrate}
            disabled={!allCompleted || isGrandBonusClaimed}
            className={`min-h-[40px] px-4 py-2 rounded-xl font-mono font-black text-xs uppercase transition-colors flex items-center gap-2 whitespace-nowrap shrink-0 ${
              isGrandBonusClaimed
                ? "bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 cursor-not-allowed"
                : allCompleted
                ? "bg-amber-400 hover:bg-amber-300 text-black cursor-pointer"
                : "bg-white/5 text-slate-500 border border-white/10 cursor-not-allowed"
            }`}
          >
            {isGrandBonusClaimed ? (
              <>
                <CheckCircle2 className="w-4 h-4" /> Crate Claimed
              </>
            ) : (
              <>
                <Gift className="w-4 h-4" />{" "}
                {allCompleted ? "Unlock Master Crate" : `${completedCount}/${totalCount} Complete`}
              </>
            )}
          </button>
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs font-mono tabular-nums">
            <span className="text-slate-400">Overall Daily Progress</span>
            <span className="text-cyan-300 font-bold">
              {completedCount} of {totalCount} Completed ({progressPercent}%)
            </span>
          </div>
          <div className="w-full bg-black/60 h-2.5 rounded-full overflow-hidden border border-white/5">
            <div
              className="h-full rounded-full bg-gradient-to-r from-cyan-400 to-emerald-400 transition-all duration-500"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
        </div>
      </section>

      {/* Component 3: Designed Daily Mission Tracks & Circuit Blueprints */}
      <section className="rounded-2xl border border-white/10 bg-[#070b18]/90 p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-white/10 pb-3.5">
          <div>
            <h2 className="text-base font-black text-white flex items-center gap-2">
              <MapIcon className="w-4 h-4 text-cyan-400" />
              Daily Mission Circuit Tracks
            </h2>
            <p className="text-xs text-slate-400">
              Inspect today&apos;s featured track layouts, sector splits, and straightaway lengths, then launch directly onto any course.
            </p>
          </div>
          <span className="text-[11px] font-mono text-cyan-300 uppercase tracking-wider shrink-0">
            5 Official Circuits Active
          </span>
        </div>

        {/* Interactive Track Blueprint Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
          {TRACK_3D_CONFIGS.map((trk) => {
            const meta = TRACK_BLUEPRINT_META[trk.id] || TRACK_BLUEPRINT_META["neo-shinjuku"];
            const isSelected = activeFeaturedTrack.id === trk.id;
            return (
              <button
                key={trk.id}
                type="button"
                onClick={() => setSelectedTrackId(trk.id)}
                className={`text-left rounded-xl border p-3 transition-all cursor-pointer flex flex-col gap-2 ${
                  isSelected
                    ? "bg-slate-900/90 border-cyan-400/70 shadow-lg"
                    : "bg-black/45 border-white/10 hover:border-white/25"
                }`}
              >
                <div className="w-full h-24 rounded-lg bg-[#040711] border border-white/10 p-1.5 flex items-center justify-center overflow-hidden">
                  <TrackBlueprintSvg config={trk} strokeColor={meta.strokeColor} size={110} pad={10} />
                </div>
                <div className="space-y-0.5 min-w-0">
                  <div className="text-[10px] font-mono uppercase tracking-wider text-slate-400 truncate">
                    {meta.discipline}
                  </div>
                  <div className="text-xs font-black text-white truncate">{trk.name}</div>
                  <div className="text-[10px] font-mono text-slate-400 flex items-center justify-between tabular-nums">
                    <span>{(trk.totalDistanceMeters / 1000).toFixed(2)} km</span>
                    <span style={{ color: meta.strokeColor }}>{meta.cornerCount} Turns</span>
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        {/* Highlighted Selected Track Blueprint Detail Card */}
        <div className="rounded-xl border border-white/10 bg-black/50 p-4 grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
          <div className="lg:col-span-4 w-full h-44 rounded-xl bg-[#040711] border border-white/10 p-2.5 flex items-center justify-center">
            <TrackBlueprintSvg
              config={activeFeaturedTrack}
              strokeColor={activeFeaturedMeta.strokeColor}
              size={168}
              pad={16}
            />
          </div>

          <div className="lg:col-span-8 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <span className="text-[10px] font-mono uppercase tracking-widest text-cyan-300">
                  {activeFeaturedMeta.discipline} // Track Spec
                </span>
                <h3 className="text-lg font-black text-white">{activeFeaturedTrack.name}</h3>
                <p className="text-xs text-slate-400">{activeFeaturedTrack.tagline}</p>
              </div>
              <button
                type="button"
                onClick={() => handleLaunchTrack(activeFeaturedTrack)}
                className="px-4 py-2.5 bg-cyan-500 hover:bg-cyan-400 text-black font-black text-xs uppercase tracking-wider rounded-xl cursor-pointer transition-colors flex items-center gap-2 whitespace-nowrap shrink-0"
              >
                <Play className="w-3.5 h-3.5" />
                {activeFeaturedMeta.recommendedMode === "drag" ? "Run 1-Mile Drag Strip" : "Race This Track"}
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs font-mono">
              <div className="rounded-lg bg-black/50 border border-white/10 p-2.5">
                <div className="text-[10px] text-slate-400 uppercase">Lap Length</div>
                <div className="text-sm font-black text-white mt-0.5 tabular-nums">
                  {activeFeaturedTrack.totalDistanceMeters.toLocaleString()}m
                </div>
              </div>
              <div className="rounded-lg bg-black/50 border border-white/10 p-2.5">
                <div className="text-[10px] text-slate-400 uppercase">Track Width</div>
                <div className="text-sm font-black text-cyan-300 mt-0.5 tabular-nums">
                  {activeFeaturedTrack.width}m Wide
                </div>
              </div>
              <div className="rounded-lg bg-black/50 border border-white/10 p-2.5">
                <div className="text-[10px] text-slate-400 uppercase">Surface</div>
                <div className="text-xs font-bold text-slate-200 mt-1 truncate">
                  {activeFeaturedMeta.surfaceLabel}
                </div>
              </div>
              <div className="rounded-lg bg-black/50 border border-white/10 p-2.5">
                <div className="text-[10px] text-slate-400 uppercase flex items-center gap-1">
                  <Gauge className="w-3 h-3 text-amber-400" /> Speed Target
                </div>
                <div className="text-xs font-black text-amber-300 mt-1">
                  {activeFeaturedMeta.speedBenchmark}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Component 4: Daily Objectives List & Category Filter */}
      <section className="rounded-2xl border border-white/10 bg-[#070b18]/90 p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/10 pb-4">
          <div>
            <h2 className="text-base font-black text-white">Today&apos;s Mission Objectives</h2>
            <p className="text-xs text-slate-400">
              Filter by discipline or jump directly to the assigned circuit, drag strip, or garage to progress each objective.
            </p>
          </div>

          <div className="sm:hidden">
            <MobileTabDropdown
              id="mobile-daily-missions-category-select"
              label="Discipline"
              ariaLabel="Filter daily missions by category"
              value={activeCategory}
              onChange={(val) => setActiveCategory(val as MissionCategory | "all")}
              accent="cyan"
              options={[
                { value: "all", label: `All (${dailyMissions.length})` },
                {
                  value: "racing",
                  label: `Racing (${dailyMissions.filter((m) => m.category === "racing").length})`
                },
                {
                  value: "tuning",
                  label: `Tuning (${dailyMissions.filter((m) => m.category === "tuning").length})`
                },
                {
                  value: "exotic",
                  label: `Exotic (${dailyMissions.filter((m) => m.category === "exotic").length})`
                }
              ]}
            />
          </div>

          <div className="hidden sm:flex items-center gap-1.5 text-xs font-mono">
            {[
              { id: "all", label: `All (${dailyMissions.length})` },
              {
                id: "racing",
                label: `Racing (${dailyMissions.filter((m) => m.category === "racing").length})`
              },
              {
                id: "tuning",
                label: `Tuning (${dailyMissions.filter((m) => m.category === "tuning").length})`
              },
              {
                id: "exotic",
                label: `Exotic (${dailyMissions.filter((m) => m.category === "exotic").length})`
              }
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveCategory(tab.id as MissionCategory | "all")}
                className={`px-3 py-1.5 rounded-lg transition-colors cursor-pointer whitespace-nowrap font-bold ${
                  activeCategory === tab.id
                    ? "bg-cyan-500 text-black"
                    : "bg-white/5 hover:bg-white/10 text-slate-300 hover:text-white"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredMissions.map((mission) => {
            const pct = Math.min(
              100,
              Math.round((mission.currentProgress / Math.max(1, mission.targetGoal)) * 100)
            );
            const assignedTrackId = MISSION_TRACK_MAP[mission.id];
            const assignedTrack = assignedTrackId
              ? TRACK_3D_CONFIGS.find((t) => t.id === assignedTrackId)
              : undefined;
            const assignedMeta = assignedTrack ? TRACK_BLUEPRINT_META[assignedTrack.id] : undefined;

            return (
              <div
                key={mission.id}
                className={`p-4 rounded-xl border flex flex-col justify-between gap-4 transition-colors ${
                  mission.isClaimed
                    ? "bg-emerald-950/15 border-emerald-500/25 opacity-80"
                    : mission.isCompleted
                    ? "bg-cyan-950/20 border-cyan-400/50"
                    : "bg-black/45 border-white/10 hover:border-white/25"
                }`}
              >
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2 text-[11px] font-mono">
                    <span className="flex items-center gap-1.5 text-slate-300 capitalize">
                      {getCategoryIcon(mission.category)}
                      <span>{mission.category}</span>
                    </span>
                    <span className="text-slate-400 tabular-nums">
                      {mission.currentProgress} / {mission.targetGoal}
                    </span>
                  </div>

                  <h3 className="text-sm font-black text-white">{mission.title}</h3>
                  <p className="text-xs text-slate-400 leading-relaxed">{mission.description}</p>

                  {assignedTrack && assignedMeta && (
                    <div className="rounded-lg border border-white/10 bg-[#040711] p-2.5 flex items-center gap-3">
                      <div className="w-14 h-14 shrink-0">
                        <TrackBlueprintSvg
                          config={assignedTrack}
                          strokeColor={assignedMeta.strokeColor}
                          size={72}
                          pad={8}
                        />
                      </div>
                      <div className="min-w-0 flex-1 space-y-0.5">
                        <div className="text-[10px] font-mono uppercase text-slate-400">
                          Assigned Track
                        </div>
                        <div className="text-xs font-bold text-white truncate">
                          {assignedTrack.name}
                        </div>
                        <div className="text-[10px] font-mono text-cyan-300">
                          {assignedMeta.discipline} · {assignedTrack.totalDistanceMeters}m
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                <div className="space-y-3">
                  <div className="w-full bg-black/60 h-1.5 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${
                        mission.isCompleted ? "bg-emerald-400" : "bg-cyan-400"
                      }`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-1 text-xs font-mono">
                    <span className="text-amber-300 font-bold truncate tabular-nums">
                      {formatRewardText(mission)}
                    </span>

                    {mission.isClaimed ? (
                      <span className="text-xs font-bold text-emerald-400 flex items-center gap-1 shrink-0">
                        <CheckCircle2 className="w-3.5 h-3.5" /> Claimed
                      </span>
                    ) : mission.isCompleted ? (
                      <button
                        type="button"
                        onClick={() => handleClaim(mission.id, mission.title)}
                        className="px-3 py-1.5 bg-emerald-500 hover:bg-emerald-400 text-black font-black text-xs rounded-lg cursor-pointer transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0"
                      >
                        <Gift className="w-3.5 h-3.5" /> Claim
                      </button>
                    ) : (
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => simulateCompleteMission(mission.id)}
                          className="px-2 py-1 text-slate-400 hover:text-white rounded text-[11px] cursor-pointer transition-colors"
                          title="Complete mission"
                        >
                          Complete
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            assignedTrack ? handleLaunchTrack(assignedTrack) : setActiveTab(mission.actionTab)
                          }
                          className="px-3 py-1.5 bg-white/5 hover:bg-cyan-500/20 text-slate-200 hover:text-cyan-300 border border-white/10 rounded-lg text-xs font-bold cursor-pointer transition-colors flex items-center gap-1 whitespace-nowrap"
                        >
                          <span>{mission.actionLabel || "Open"}</span>
                          <ChevronRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}

