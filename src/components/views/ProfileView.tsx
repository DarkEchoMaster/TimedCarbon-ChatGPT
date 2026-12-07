/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useMemo, useState } from "react";
import { useGame } from "../../context/GameContext";
import { CYBER_PORTRAITS } from "../../data/genesisData";
import { ACHIEVEMENT_UNLOCKS } from "../../data/racerAvatars";
import RacerAvatar from "../RacerAvatar";
import PilotSelectorModal from "../PilotSelectorModal";
import { UserRound, CarFront, Trophy, Flag, ChevronRight, Target, Award } from "lucide-react";

export default function ProfileView() {
  const {
    playerProfile, vehicles, myCrewId, botChallenges, dailyMissions, dailyStreak,
    careerRaceCount, setActiveTab
  } = useGame();
  const [showPilotLocker, setShowPilotLocker] = useState(false);

  const ownedVehicles = useMemo(
    () => vehicles.filter((vehicle) => vehicle.owner === "Player"),
    [vehicles]
  );
  const activeDriver = useMemo(
    () => CYBER_PORTRAITS.find((portrait) => portrait.avatar === playerProfile.avatarUrl) || CYBER_PORTRAITS[0],
    [playerProfile.avatarUrl]
  );
  const completedMissions = dailyMissions.filter((mission) => mission.isCompleted).length;
  const completedSectors = botChallenges.filter((challenge) => challenge.isCompleted).length;
  const unlockedAchievements = ACHIEVEMENT_UNLOCKS.filter(
    (achievement) =>
      achievement.isSatisfied(playerProfile, vehicles, myCrewId) ||
      playerProfile.claimedAchievementIds?.includes(achievement.id)
  ).length;
  const xp = playerProfile.xp || 0;
  const level = playerProfile.level || 1;
  const nextXp = Math.max(1, playerProfile.nextLevelXp || 1000);
  const levelStartXp = level <= 1 ? 0 : 1000 + ((level - 2) * 1000) + (250 * (level - 2) * (level - 1));
  const xpIntoLevel = Math.max(0, xp - levelStartXp);
  const xpForLevel = Math.max(1, nextXp - levelStartXp);
  const xpPercent = Math.min(100, Math.round((xpIntoLevel / xpForLevel) * 100));
  const racesCompleted = playerProfile.racesCompleted ?? careerRaceCount;
  const raceWins = playerProfile.raceWins || 0;
  const podiumFinishes = playerProfile.podiumFinishes || 0;

  return (
    <main id="driver-profile" className="mx-auto max-w-5xl space-y-5 py-5">
      {showPilotLocker && (
        <PilotSelectorModal isOpen={true} onClose={() => setShowPilotLocker(false)} />
      )}

      <section className="rounded-2xl border border-white/10 bg-[#080d14] p-5 sm:p-7">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
          <RacerAvatar racerId={parseInt(activeDriver.code, 10)} size="xl" showBadge showGlow className="shrink-0" />
          <div className="min-w-0 flex-1">
            <p className="text-[10px] font-mono font-bold uppercase tracking-[.2em] text-cyan-300">Driver profile</p>
            <h1 className="mt-1 truncate text-2xl font-black uppercase tracking-tight text-white">
              {playerProfile.username || activeDriver.name}
            </h1>
            <p className="mt-1 text-xs text-slate-400">{activeDriver.archetype} · {activeDriver.reputation}</p>
            <button type="button" onClick={() => setShowPilotLocker(true)}
              className="mt-4 inline-flex min-h-10 items-center gap-2 rounded-lg border border-white/15 bg-white/5 px-4 py-2 text-xs font-bold text-white transition-colors hover:bg-white/10">
              <UserRound className="h-4 w-4 text-cyan-300" /> Change avatar
            </button>
          </div>
          <div className="sm:min-w-36 sm:text-right">
            <p className="text-[10px] font-mono uppercase tracking-widest text-slate-400">Driver level</p>
            <p className="mt-1 text-4xl font-black tabular-nums text-white">{level}</p>
            <p className="text-xs text-slate-400">{xpIntoLevel.toLocaleString()} / {xpForLevel.toLocaleString()} XP</p>
          </div>
        </div>
        <div className="mt-6 h-2 overflow-hidden rounded-full bg-black/60">
          <div className="h-full rounded-full bg-cyan-400 transition-all" style={{ width: `${xpPercent}%` }} />
        </div>
        <p className="mt-2 text-right text-[10px] font-mono text-slate-500">{xpPercent}% to next level</p>
      </section>

      <section className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          { label: "Race wins", value: raceWins, icon: Trophy },
          { label: "Races entered", value: racesCompleted, icon: Flag },
          { label: "Podium finishes", value: podiumFinishes, icon: Award },
          { label: "Driver level", value: level, icon: Target }
        ].map((stat) => {
          const Icon = stat.icon;
          return (
            <div key={stat.label} className="rounded-xl border border-white/10 bg-white/[.03] p-4">
              <Icon className="h-4 w-4 text-cyan-300" />
              <p className="mt-3 text-xl font-black tabular-nums text-white">{stat.value}</p>
              <p className="mt-1 text-[10px] font-mono uppercase tracking-wider text-slate-400">{stat.label}</p>
            </div>
          );
        })}
      </section>

      <section className="rounded-xl border border-white/10 bg-[#080d14] p-5">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-black uppercase tracking-wider text-white">Your progress</h2>
            <p className="mt-1 text-xs text-slate-400">A quick look at your current racing career.</p>
          </div>
          <Award className="h-5 w-5 text-cyan-300" />
        </div>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <button type="button" onClick={() => setActiveTab("story")}
            className="flex min-h-14 items-center justify-between rounded-lg border border-white/10 bg-white/[.03] px-4 text-left transition-colors hover:bg-white/[.07]">
            <span>
              <span className="block text-xs font-bold text-white">Career missions</span>
              <span className="mt-1 block text-[11px] text-slate-400">Continue your story and objectives</span>
            </span>
            <ChevronRight className="h-4 w-4 text-cyan-300" />
          </button>
          <button type="button" onClick={() => setActiveTab("garage")}
            className="flex min-h-14 items-center justify-between rounded-lg border border-white/10 bg-white/[.03] px-4 text-left transition-colors hover:bg-white/[.07]">
            <span>
              <span className="block text-xs font-bold text-white">Your garage</span>
              <span className="mt-1 block text-[11px] text-slate-400">
                {ownedVehicles.length ? `View your ${ownedVehicles.length} owned vehicles` : "Your garage is currently empty"}
              </span>
            </span>
            <ChevronRight className="h-4 w-4 text-cyan-300" />
          </button>
        </div>
      </section>

      <p className="px-1 text-center text-[10px] font-mono text-slate-500">
        {dailyStreak > 0 ? `${dailyStreak}-day activity streak` : "Your racing career. Your progress."}
      </p>
    </main>
  );
}
