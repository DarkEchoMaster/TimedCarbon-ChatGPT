/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo } from "react";
import { useGame } from "../../context/GameContext";
import { DailyMission, MissionCategory } from "../../types";
import { GRAND_BONUS_REWARD } from "../../data/dailyMissionsData";
import MobileTabDropdown from "../ui/MobileTabDropdown";
import {
  Flame,
  Award,
  CheckCircle2,
  ChevronRight,
  Trophy,
  Wrench,
  Flag,
  ShieldCheck,
  Clock,
  Gift,
  RefreshCw
} from "lucide-react";

export default function DailyMissionsCard() {
  const {
    dailyMissions,
    dailyStreak,
    isGrandBonusClaimed,
    claimDailyMissionReward,
    claimGrandDailyBonus,
    simulateCompleteMission,
    resetDailyMissions,
    setActiveTab
  } = useGame();

  const [activeCategory, setActiveCategory] = useState<MissionCategory | "all">("all");
  const [, setJustClaimedId] = useState<string | null>(null);

  const now = new Date();
  const midnight = new Date();
  midnight.setHours(24, 0, 0, 0);
  const diffMs = midnight.getTime() - now.getTime();
  const hoursLeft = Math.floor(diffMs / (1000 * 60 * 60));
  const minsLeft = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));

  const totalCount = dailyMissions.length;
  const completedCount = dailyMissions.filter((m) => m.isCompleted).length;
  const allCompleted = totalCount > 0 && completedCount === totalCount;
  const progressPercent = Math.round((completedCount / (totalCount || 1)) * 100);

  const filteredMissions = useMemo(() => {
    if (activeCategory === "all") return dailyMissions;
    return dailyMissions.filter((m) => m.category === activeCategory);
  }, [dailyMissions, activeCategory]);

  const handleClaim = (missionId: string) => {
    claimDailyMissionReward(missionId);
    setJustClaimedId(missionId);
    setTimeout(() => setJustClaimedId(null), 2500);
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

  const getQuickAction = (mission: DailyMission) => {
    if (mission.isClaimed) {
      return (
        <span className="text-xs font-mono font-bold text-emerald-400 flex items-center gap-1">
          <CheckCircle2 className="w-3.5 h-3.5" /> Claimed
        </span>
      );
    }

    if (mission.isCompleted) {
      return (
        <button
          onClick={() => handleClaim(mission.id)}
          className="px-3 py-1.5 bg-emerald-500 hover:bg-emerald-400 text-black font-black text-xs font-mono rounded-lg cursor-pointer transition-colors flex items-center gap-1.5 whitespace-nowrap"
        >
          <Gift className="w-3.5 h-3.5" /> Claim
        </button>
      );
    }

    return (
      <div className="flex items-center gap-2">
        <button
          onClick={() => simulateCompleteMission(mission.id)}
          className="px-2 py-1 text-slate-400 hover:text-white rounded text-[11px] font-mono cursor-pointer transition-colors"
          title="Simulate completion"
        >
          Simulate
        </button>
        <button
          onClick={() => setActiveTab(mission.actionTab)}
          className="px-3 py-1.5 bg-white/5 hover:bg-cyan-500/20 text-slate-200 hover:text-cyan-300 border border-white/10 rounded-lg text-xs font-bold cursor-pointer transition-colors flex items-center gap-1 whitespace-nowrap"
        >
          <span>{mission.actionLabel || "Go"}</span>
          <ChevronRight className="w-3.5 h-3.5" />
        </button>
      </div>
    );
  };

  return (
    <div className="space-y-4">
      {/* Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-white/10">
        <div className="flex items-center gap-3">
          <Flame className="w-5 h-5 text-amber-400 shrink-0" />
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-sm font-black text-white uppercase tracking-wide">
                Daily Directives
              </h3>
              <span className="text-xs font-mono font-bold text-rose-400 tabular-nums">
                · {dailyStreak}d streak
              </span>
            </div>
            <p className="text-xs text-slate-400">
              Complete daily racing &amp; tuning objectives for Credits, Fuel, and Salvage Parts.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 font-mono text-xs tabular-nums">
          <span className="text-slate-400 flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5 text-cyan-400" />
            Reset {hoursLeft}h {minsLeft}m
          </span>
          <button
            onClick={resetDailyMissions}
            className="p-1.5 bg-white/5 hover:bg-white/10 text-slate-400 hover:text-white rounded-lg border border-white/10 transition-colors cursor-pointer"
            title="Reset daily missions"
          >
            <RefreshCw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Progress Line */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between text-xs font-mono tabular-nums">
          <span className="text-slate-400">Daily Progress</span>
          <span className="text-cyan-300 font-bold">
            {completedCount} / {totalCount} ({progressPercent}%)
          </span>
        </div>
        <div className="w-full bg-black/50 h-2 rounded-full overflow-hidden">
          <div
            className="h-full rounded-full bg-gradient-to-r from-purple-500 to-cyan-400 transition-all duration-500"
            style={{ width: `${progressPercent}%` }}
          />
        </div>
      </div>

      {/* Category Filter */}
      <div className="md:hidden">
        <MobileTabDropdown
          id="mobile-daily-missions-category-select"
          label="Mission Category"
          ariaLabel="Filter daily missions by category"
          value={activeCategory}
          onChange={(val) => setActiveCategory(val as MissionCategory | "all")}
          accent="cyan"
          options={[
            { value: "all", label: `All (${dailyMissions.length})` },
            { value: "racing", label: `Racing (${dailyMissions.filter((m) => m.category === "racing").length})` },
            { value: "tuning", label: `Tuning (${dailyMissions.filter((m) => m.category === "tuning").length})` },
            { value: "exotic", label: `Exotic (${dailyMissions.filter((m) => m.category === "exotic").length})` }
          ]}
        />
      </div>

      <div className="hidden md:flex items-center gap-2 text-xs font-mono">
        {[
          { id: "all", label: `All (${dailyMissions.length})` },
          { id: "racing", label: `Racing (${dailyMissions.filter((m) => m.category === "racing").length})` },
          { id: "tuning", label: `Tuning (${dailyMissions.filter((m) => m.category === "tuning").length})` },
          { id: "exotic", label: `Exotic (${dailyMissions.filter((m) => m.category === "exotic").length})` }
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveCategory(tab.id as MissionCategory | "all")}
            className={`px-3 py-1 rounded-lg transition-colors cursor-pointer whitespace-nowrap font-bold ${
              activeCategory === tab.id
                ? "bg-cyan-500 text-black"
                : "bg-white/5 hover:bg-white/10 text-slate-400 hover:text-white"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Missions Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredMissions.map((mission) => {
          const isCompleted = mission.isCompleted;
          const isClaimed = mission.isClaimed;
          const pct = Math.min(100, Math.round((mission.currentProgress / (mission.targetGoal || 1)) * 100));

          return (
            <div
              key={mission.id}
              className={`p-4 rounded-xl border transition-all flex flex-col justify-between gap-3 ${
                isClaimed
                  ? "bg-emerald-950/10 border-emerald-500/20 opacity-75"
                  : isCompleted
                  ? "bg-cyan-950/20 border-cyan-400/50"
                  : "bg-black/45 border-white/10 hover:border-white/25"
              }`}
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2 text-[11px] font-mono">
                  <span className="flex items-center gap-1.5 text-slate-300 capitalize">
                    {getCategoryIcon(mission.category)}
                    {mission.category}
                  </span>
                  <span className="text-slate-400 tabular-nums">
                    {mission.currentProgress}/{mission.targetGoal}
                  </span>
                </div>

                <h4 className="text-sm font-black text-white">{mission.title}</h4>
                <p className="text-xs text-slate-400 line-clamp-2">{mission.description}</p>
              </div>

              <div className="space-y-3">
                <div className="w-full bg-black/60 h-1.5 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${
                      isCompleted ? "bg-emerald-400" : "bg-cyan-400"
                    }`}
                    style={{ width: `${pct}%` }}
                  />
                </div>

                <div className="flex items-center justify-between gap-2 pt-1 text-xs font-mono">
                  <span className="text-amber-300 font-bold truncate tabular-nums">
                    {formatRewardText(mission)}
                  </span>
                  {getQuickAction(mission)}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Master Crate Bonus Bar */}
      <div
        className={`p-4 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
          isGrandBonusClaimed
            ? "bg-emerald-950/20 border-emerald-500/30"
            : allCompleted
            ? "bg-amber-950/25 border-amber-400/60"
            : "bg-black/45 border-white/10"
        }`}
      >
        <div className="flex items-center gap-3">
          <Award className={`w-6 h-6 shrink-0 ${allCompleted ? "text-amber-400" : "text-slate-500"}`} />
          <div>
            <div className="text-sm font-black text-white">Daily Master Crate</div>
            <div className="text-xs font-mono text-slate-400 tabular-nums">
              +{GRAND_BONUS_REWARD.credits.toLocaleString()} CR · +{GRAND_BONUS_REWARD.fuel} FUEL · {GRAND_BONUS_REWARD.part.name}
            </div>
          </div>
        </div>

        <button
          onClick={claimGrandDailyBonus}
          disabled={!allCompleted || isGrandBonusClaimed}
          className={`px-4 py-2 rounded-lg font-mono font-black text-xs uppercase transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
            isGrandBonusClaimed
              ? "bg-emerald-500/15 text-emerald-400 cursor-not-allowed"
              : allCompleted
              ? "bg-amber-400 hover:bg-amber-300 text-black cursor-pointer"
              : "bg-white/5 text-slate-500 cursor-not-allowed"
          }`}
        >
          {isGrandBonusClaimed ? (
            <>
              <CheckCircle2 className="w-4 h-4" /> Collected
            </>
          ) : (
            <>
              <Gift className="w-4 h-4" /> {allCompleted ? "Unlock Crate" : `${completedCount}/${totalCount} Complete`}
            </>
          )}
        </button>
      </div>
    </div>
  );
}
