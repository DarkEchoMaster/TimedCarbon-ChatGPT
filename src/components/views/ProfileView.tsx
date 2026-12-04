/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useMemo } from "react";
import { useGame } from "../../context/GameContext";
import { CYBER_PORTRAITS } from "../../data/genesisData";
import {
  MASTER_SPRITE_SHEET_URL,
  SPRITE_SHEET_WIDTH,
  SPRITE_SHEET_HEIGHT,
  RACER_CHARACTERS,
  ACHIEVEMENT_UNLOCKS,
  isRacerUnlocked
} from "../../data/racerAvatars";
import RacerAvatar from "../RacerAvatar";
import PilotSelectorModal from "../PilotSelectorModal";
import RaceWinRateChart from "../profile/RaceWinRateChart";
import RaceCalendarHeatmap from "../profile/RaceCalendarHeatmap";
import ScheduledRacesCard from "../profile/ScheduledRacesCard";
import CurrencyStore from "../profile/CurrencyStore";
import MobileTabDropdown from "../ui/MobileTabDropdown";
import {
  User,
  Award,
  Sparkles,
  Image as ImageIcon,
  Search,
  X,
  Lock,
  CheckCircle2,
  BarChart3,
  ArrowLeft,
  ChevronRight,
  Compass,
  Flame,
  Calendar
} from "lucide-react";

type ProfileTab = "overview" | "telemetry" | "roster";

export default function ProfileView() {
  const {
    playerProfile,
    vehicles,
    myCrewId,
    updatePlayerAvatar,
    claimAchievement,
    botChallenges,
    dailyMissions,
    dailyStreak,
    isGrandBonusClaimed,
    setActiveTab
  } = useGame();

  const [profileTab, setProfileTab] = useState<ProfileTab>("overview");
  const [selectedRacerCode, setSelectedRacerCode] = useState<string>("01");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedFilter, setSelectedFilter] = useState<string>("ALL");
  const [showMasterSheetModal, setShowMasterSheetModal] = useState(false);
  const [showPilotLockerModal, setShowPilotLockerModal] = useState(false);
  const [vizTab, setVizTab] = useState<"both" | "heatmap" | "winrate">("both");

  const garageMetrics = useMemo(() => {
    const owned = vehicles.filter((v) => v.owner === "Player");
    const count = owned.length;
    const valueCrystals = owned.reduce((sum, v) => sum + (v.listPrice || 135), 0);
    return { count, valueCrystals };
  }, [vehicles]);

  const activeDriver = useMemo(() => {
    const fromProfile = CYBER_PORTRAITS.find((p) => p.avatar === playerProfile.avatarUrl);
    if (fromProfile) return fromProfile;
    const fromCode = CYBER_PORTRAITS.find((p) => p.code === selectedRacerCode);
    return fromCode || CYBER_PORTRAITS[0];
  }, [playerProfile.avatarUrl, selectedRacerCode]);

  const storyMetrics = useMemo(() => {
    const dailySectors = botChallenges.filter((c) => c.cadence === "daily");
    const weeklySectors = botChallenges.filter((c) => c.cadence === "weekly");
    const sectorsCleared = botChallenges.filter((c) => c.isCompleted).length;
    const directivesDone = dailyMissions.filter((m) => m.isCompleted).length;
    const nextSector =
      botChallenges.find((c) => c.isUnlocked && !c.isCompleted) ||
      botChallenges.find((c) => !c.isCompleted) ||
      botChallenges[0];
    return {
      dailySectors,
      weeklySectors,
      sectorsCleared,
      totalSectors: botChallenges.length,
      directivesDone,
      totalDirectives: dailyMissions.length,
      nextSector
    };
  }, [botChallenges, dailyMissions]);

  const filteredRacers = useMemo(() => {
    return CYBER_PORTRAITS.filter((portrait) => {
      const matchesSearch =
        portrait.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        portrait.archetype.toLowerCase().includes(searchQuery.toLowerCase()) ||
        portrait.code.includes(searchQuery);

      if (!matchesSearch) return false;
      if (selectedFilter === "ALL") return true;
      if (selectedFilter === "TOP10") return parseInt(portrait.code, 10) <= 10;
      if (selectedFilter === "MID20")
        return parseInt(portrait.code, 10) > 10 && parseInt(portrait.code, 10) <= 30;
      if (selectedFilter === "ELITE") return parseInt(portrait.code, 10) > 30;
      return true;
    });
  }, [searchQuery, selectedFilter]);

  const openMasterSheetPage = () => {
    setShowMasterSheetModal(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const openPilotLockerPage = () => {
    setShowPilotLockerModal(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleSelectPortrait = (portrait: (typeof CYBER_PORTRAITS)[0]) => {
    const racerId = parseInt(portrait.code, 10);
    const unlocked = isRacerUnlocked(racerId, playerProfile, vehicles, myCrewId);
    if (!unlocked) {
      openPilotLockerPage();
      return;
    }
    setSelectedRacerCode(portrait.code);
    updatePlayerAvatar(portrait.avatar, `${portrait.code} ${portrait.name.split(" ").slice(1).join(" ")} (You)`);
  };

  if (showPilotLockerModal) {
    return (
      <PilotSelectorModal
        isOpen={true}
        onClose={() => {
          setShowPilotLockerModal(false);
          window.scrollTo({ top: 0, behavior: "smooth" });
        }}
      />
    );
  }

  if (showMasterSheetModal) {
    return (
      <div id="master-sprite-sheet-page" className="py-6 space-y-6">
        <div className="bg-[#0b0f19] border border-cyan-500/40 rounded-2xl overflow-hidden shadow-2xl">
          <div className="p-4 sm:p-5 border-b border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-black/40">
            <div className="flex items-start sm:items-center gap-3.5">
              <button
                type="button"
                id="master-sheet-back-btn"
                onClick={() => {
                  setShowMasterSheetModal(false);
                  window.scrollTo({ top: 0, behavior: "smooth" });
                }}
                className="min-h-[44px] px-3.5 py-2 rounded-xl bg-white/5 hover:bg-white/15 border border-white/15 text-slate-200 hover:text-white text-xs font-mono font-bold flex items-center gap-1.5 transition-colors cursor-pointer shrink-0"
              >
                <ArrowLeft className="w-4 h-4 text-cyan-400" />
                <span>Back</span>
              </button>
              <div>
                <h1 className="text-lg font-black italic text-white uppercase tracking-wider flex items-center gap-2">
                  <ImageIcon className="w-5 h-5 text-cyan-400" /> Master Pilot Sheet
                </h1>
                <p className="text-xs text-slate-400 font-mono">
                  50 cyber-racing pilot portraits. Click any tile to equip.
                </p>
              </div>
            </div>
          </div>

          <div className="p-5 space-y-4">
            <div
              className="relative border border-white/20 rounded-xl overflow-hidden bg-black w-full max-w-5xl mx-auto"
              style={{ aspectRatio: `${SPRITE_SHEET_WIDTH} / ${SPRITE_SHEET_HEIGHT}` }}
            >
              <img
                src={MASTER_SPRITE_SHEET_URL}
                alt="Timed Carbon Master Sprite Sheet"
                width={SPRITE_SHEET_WIDTH}
                height={SPRITE_SHEET_HEIGHT}
                className="w-full h-full block object-fill select-none pointer-events-none"
                loading="eager"
                decoding="async"
              />

              <div
                className="absolute inset-0 grid pointer-events-auto"
                style={{
                  gridTemplateColumns: "repeat(10, minmax(0, 1fr))",
                  gridTemplateRows: "repeat(5, minmax(0, 1fr))"
                }}
              >
                {RACER_CHARACTERS.map((racer) => {
                  const isSelected = activeDriver.code === racer.code;
                  return (
                    <button
                      key={racer.id}
                      onClick={() => {
                        handleSelectPortrait({
                          id: racer.name.toLowerCase().replace(/\s+/g, "_"),
                          code: racer.code,
                          name: `${racer.code} ${racer.name}`,
                          avatar: racer.avatarFile,
                          reputation: racer.reputation,
                          level: racer.level,
                          color: racer.color,
                          archetype: racer.archetype,
                          tagline: racer.tagline,
                          quote: racer.quote
                        });
                      }}
                      className={`w-full h-full border transition-all cursor-pointer relative group flex items-end p-0.5 ${
                        isSelected
                          ? "border-cyan-400 bg-cyan-500/30 ring-2 ring-cyan-400"
                          : "border-transparent hover:border-purple-400/80 hover:bg-purple-500/20"
                      }`}
                      title={`#${racer.code} ${racer.name}`}
                    >
                      <span className="text-[7px] font-mono font-black bg-black/80 text-cyan-300 px-1 rounded opacity-0 group-hover:opacity-100 transition-opacity">
                        #{racer.code}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="max-w-5xl mx-auto bg-black/50 border border-white/10 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <RacerAvatar racerId={parseInt(activeDriver.code, 10)} size="md" showBadge />
                <div>
                  <div className="text-sm font-black text-white uppercase">{activeDriver.name}</div>
                  <div className="text-xs text-cyan-400 font-mono">
                    {activeDriver.archetype} · {activeDriver.reputation}
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setShowMasterSheetModal(false);
                  window.scrollTo({ top: 0, behavior: "smooth" });
                }}
                className="min-h-[44px] px-5 py-2 bg-cyan-500 hover:bg-cyan-400 text-black text-xs font-black rounded-xl cursor-pointer transition-colors"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const xpPercent = Math.min(
    100,
    Math.round(((playerProfile.xp || 0) / Math.max(1, playerProfile.nextLevelXp || 1)) * 100)
  );
  const claimedBadgesCount = ACHIEVEMENT_UNLOCKS.filter(
    (a) =>
      a.isSatisfied(playerProfile, vehicles, myCrewId) ||
      playerProfile.claimedAchievementIds?.includes(a.id)
  ).length;

  return (
    <div className="space-y-6 py-5" id={`driver-profile-${activeDriver.id}`}>
      {/* TOP PILOT IDENTITY BANNER (Single Clean Header Surface) */}
      <div className="bg-[#070b18]/92 border border-white/10 rounded-2xl p-5 sm:p-6 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="flex items-center gap-4 min-w-0">
            <RacerAvatar
              racerId={parseInt(activeDriver.code, 10)}
              size="xl"
              showBadge
              showGlow
              className="shrink-0"
            />
            <div className="space-y-1 min-w-0">
              <div className="flex items-center gap-2 text-[11px] font-mono text-cyan-300 font-bold">
                <User className="w-3.5 h-3.5 text-purple-400" />
                <span>
                  Pilot #{activeDriver.code} · {activeDriver.archetype} · {activeDriver.reputation}
                </span>
              </div>
              <h1 className="text-xl sm:text-2xl font-black italic text-white uppercase tracking-wide truncate">
                {activeDriver.name}
              </h1>
              <p className="text-xs text-slate-400 italic truncate">"{activeDriver.quote}"</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={openPilotLockerPage}
              className="min-h-[40px] px-3.5 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-mono font-bold text-slate-200 hover:text-white flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
            >
              <Sparkles className="w-3.5 h-3.5 text-purple-400" />
              <span>Change Pilot</span>
            </button>
            <button
              type="button"
              onClick={openMasterSheetPage}
              className="min-h-[40px] px-3.5 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-mono font-bold text-cyan-300 hover:text-cyan-200 flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
            >
              <ImageIcon className="w-3.5 h-3.5" />
              <span>Master Sheet</span>
            </button>
          </div>
        </div>

        {/* XP Bar + 4 Hairline-Divided Tabular KPIs */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-center pt-4 border-t border-white/10">
          <div className="lg:col-span-5 space-y-1.5 font-mono text-xs tabular-nums">
            <div className="flex items-center justify-between text-slate-300">
              <span className="font-bold text-white">
                Level {playerProfile.level} · Rank {activeDriver.level}
              </span>
              <span className="text-slate-400">
                {playerProfile.xp.toLocaleString()} / {playerProfile.nextLevelXp.toLocaleString()} XP ({xpPercent}%)
              </span>
            </div>
            <div className="w-full bg-black/60 h-2 rounded-full overflow-hidden border border-white/5">
              <div
                className="h-full rounded-full transition-all duration-500"
                style={{
                  width: `${xpPercent}%`,
                  backgroundColor: activeDriver.color
                }}
              />
            </div>
          </div>

          <div className="lg:col-span-7 flex flex-wrap items-center lg:justify-end gap-5 sm:gap-6 text-xs font-mono tabular-nums">
            <div>
              <span className="text-[10px] text-slate-400 uppercase block">Garage Value</span>
              <span className="text-sm font-black text-cyan-300">
                {Math.round(garageMetrics.valueCrystals).toLocaleString()} CRYS · {garageMetrics.count} Cars
              </span>
            </div>
            <div className="h-7 w-px bg-white/10" />
            <div>
              <span className="text-[10px] text-slate-400 uppercase block">Win Record</span>
              <span className="text-sm font-black text-white">184W / 86L · 68.1%</span>
            </div>
            <div className="h-7 w-px bg-white/10" />
            <div>
              <span className="text-[10px] text-slate-400 uppercase block">Story Sectors</span>
              <span className="text-sm font-black text-purple-300">
                {storyMetrics.sectorsCleared}/{storyMetrics.totalSectors}
              </span>
            </div>
            <div className="h-7 w-px bg-white/10" />
            <div>
              <span className="text-[10px] text-slate-400 uppercase block">Daily Streak</span>
              <span className="text-sm font-black text-amber-300">
                {dailyStreak}d · {playerProfile.marketplaceReputation}% Trust
              </span>
            </div>
          </div>
        </div>
      </div>

      <CurrencyStore />

      {/* PROFILE SECTION TABS */}
      <div>
        <div className="md:hidden">
          <MobileTabDropdown
            id="mobile-profile-section-select"
            label="Profile Section"
            ariaLabel="Select profile view"
            value={profileTab}
            onChange={(val) => setProfileTab(val as ProfileTab)}
            accent="cyan"
            options={[
              { value: "overview", label: "Overview & Progression" },
              { value: "telemetry", label: "Telemetry & Race Dispatch" },
              { value: "roster", label: "Pilot Roster (50)" }
            ]}
          />
        </div>

        <div className="hidden md:flex items-center gap-1.5 bg-[#070b18]/92 border border-white/10 p-1.5 rounded-xl w-fit">
          {[
            { id: "overview" as const, label: "Overview & Progression", icon: Compass },
            { id: "telemetry" as const, label: "Telemetry & Dispatch", icon: BarChart3 },
            { id: "roster" as const, label: "Pilot Roster (50)", icon: Sparkles }
          ].map((tab) => {
            const Icon = tab.icon;
            const isActive = profileTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setProfileTab(tab.id)}
                className={`min-h-[40px] px-4 py-2 rounded-lg text-xs font-mono font-bold flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  isActive
                    ? "bg-cyan-500 text-black font-black"
                    : "text-slate-300 hover:text-white hover:bg-white/5"
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* TAB 1: OVERVIEW & PROGRESSION (Unified Story Chain + Daily Summary + Milestones) */}
      {profileTab === "overview" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left: Unified Story & Mission Progression Overview (No Repeated Lists) */}
          <div className="lg:col-span-7 bg-[#070b18]/92 border border-white/10 rounded-2xl p-5 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-white/10">
              <div>
                <h2 className="text-sm font-black uppercase tracking-wider text-white flex items-center gap-2">
                  <Compass className="w-4 h-4 text-cyan-400" /> Story &amp; Operations Progression
                </h2>
                <p className="text-xs text-slate-400 mt-0.5">
                  Campaign sector milestones and daily directive standing at a glance.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveTab("story")}
                className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-black font-mono font-black text-xs flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
              >
                <span>Open Missions &amp; Story Map</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            {/* Linear Story Sector Progression Bar */}
            <div className="space-y-3">
              <div className="flex items-center justify-between text-xs font-mono tabular-nums">
                <span className="text-slate-300 font-bold">Neo-Shinjuku Sector Chain</span>
                <span className="text-cyan-300 font-bold">
                  {storyMetrics.sectorsCleared} / {storyMetrics.totalSectors} Sectors Cleared
                </span>
              </div>

              <div className="grid grid-cols-7 gap-2">
                {botChallenges.map((ch, idx) => {
                  const code = ch.cadence === "daily" ? `S-0${idx + 1}` : `W-0${idx - storyMetrics.dailySectors.length + 1}`;
                  const isWeekly = ch.cadence === "weekly";
                  return (
                    <button
                      key={ch.id}
                      type="button"
                      onClick={() => setActiveTab("story")}
                      title={`${ch.title} (${ch.currentCompletions}/${ch.targetCompletions})`}
                      className={`p-2 rounded-xl border text-center font-mono transition-colors cursor-pointer ${
                        ch.isCompleted
                          ? "bg-emerald-500/15 border-emerald-400/50 text-emerald-300"
                          : ch.isUnlocked
                          ? isWeekly
                            ? "bg-purple-500/15 border-purple-400/50 text-purple-200"
                            : "bg-cyan-500/15 border-cyan-400/50 text-cyan-200"
                          : "bg-black/45 border-white/10 text-slate-500"
                      }`}
                    >
                      <div className="text-[11px] font-black">{code}</div>
                      <div className="text-[10px] mt-0.5 tabular-nums">
                        {ch.isCompleted ? "Done" : ch.isUnlocked ? `${ch.currentCompletions}/${ch.targetCompletions}` : "Lock"}
                      </div>
                    </button>
                  );
                })}
              </div>

              {storyMetrics.nextSector && (
                <div className="bg-black/45 border border-white/10 rounded-xl p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="space-y-0.5 min-w-0">
                    <span className="text-[10px] font-mono uppercase tracking-wider text-amber-300 font-bold block">
                      Next Active Story Objective
                    </span>
                    <div className="text-sm font-black text-white truncate">
                      {storyMetrics.nextSector.title}
                    </div>
                    <div className="text-xs font-mono text-slate-400 truncate">
                      {storyMetrics.nextSector.trackName} · Rival: {storyMetrics.nextSector.aiBossName}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveTab("story")}
                    className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/15 border border-white/10 text-xs font-mono font-bold text-white whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Launch Sector →
                  </button>
                </div>
              )}
            </div>

            {/* Compact Daily Directives & Crate Summary */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-white/10 font-mono tabular-nums">
              <div className="bg-black/40 border border-white/10 rounded-xl p-3.5">
                <span className="text-[10px] text-slate-400 uppercase block">Daily Directives</span>
                <div className="text-lg font-black text-white mt-0.5">
                  {storyMetrics.directivesDone} / {storyMetrics.totalDirectives}
                </div>
                <span className="text-[11px] text-cyan-300">Manage in Missions tab</span>
              </div>

              <div className="bg-black/40 border border-white/10 rounded-xl p-3.5">
                <span className="text-[10px] text-slate-400 uppercase flex items-center gap-1">
                  <Flame className="w-3 h-3 text-amber-400" /> Active Streak
                </span>
                <div className="text-lg font-black text-amber-300 mt-0.5">{dailyStreak} Days</div>
                <span className="text-[11px] text-slate-400">Daily reset bonus active</span>
              </div>

              <div className="bg-black/40 border border-white/10 rounded-xl p-3.5">
                <span className="text-[10px] text-slate-400 uppercase block">Master Crate</span>
                <div className={`text-lg font-black mt-0.5 ${isGrandBonusClaimed ? "text-emerald-400" : "text-purple-300"}`}>
                  {isGrandBonusClaimed
                    ? "Claimed"
                    : storyMetrics.directivesDone >= storyMetrics.totalDirectives
                    ? "Ready"
                    : "In Progress"}
                </div>
                <span className="text-[11px] text-slate-400">+15,000 CR + 300 Fuel</span>
              </div>
            </div>
          </div>

          {/* Right: Unlock Milestones & Pilot Badges */}
          <div className="lg:col-span-5 bg-[#070b18]/92 border border-white/10 rounded-2xl p-5 space-y-4">
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-white/10">
              <div>
                <h2 className="text-sm font-black uppercase tracking-wider text-white flex items-center gap-2">
                  <Award className="w-4 h-4 text-amber-400" /> Milestone Achievements
                </h2>
                <p className="text-xs text-slate-400 mt-0.5 tabular-nums">
                  {claimedBadgesCount}/{ACHIEVEMENT_UNLOCKS.length} milestones completed
                </p>
              </div>
              <button
                type="button"
                onClick={openPilotLockerPage}
                className="text-xs font-mono text-cyan-400 hover:text-cyan-300 cursor-pointer whitespace-nowrap"
              >
                Locker →
              </button>
            </div>

            <div className="divide-y divide-white/5 max-h-[420px] overflow-y-auto pr-1">
              {ACHIEVEMENT_UNLOCKS.map((badge) => {
                const isClaimed = playerProfile.claimedAchievementIds?.includes(badge.id);
                const isSatisfied = badge.isSatisfied(playerProfile, vehicles, myCrewId);
                const unlockedRacers = RACER_CHARACTERS.filter((r) =>
                  badge.unlockedRacerIds.includes(r.id)
                );

                return (
                  <div
                    key={badge.id}
                    className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="space-y-0.5 min-w-0">
                      <h3 className="text-xs font-black text-white">{badge.title}</h3>
                      <p className="text-xs text-slate-400">{badge.desc}</p>
                      <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono text-cyan-300 pt-0.5">
                        {unlockedRacers.map((r) => (
                          <button
                            key={r.id}
                            type="button"
                            onClick={() => {
                              setSelectedRacerCode(r.code);
                              updatePlayerAvatar(r.avatarFile, `${r.code} ${r.name} (You)`);
                            }}
                            className="hover:underline cursor-pointer"
                          >
                            #{r.code} {r.name}
                          </button>
                        ))}
                      </div>
                    </div>

                    {isSatisfied && !isClaimed ? (
                      <button
                        type="button"
                        onClick={() => claimAchievement(badge.id)}
                        className="px-3 py-1.5 bg-purple-600 hover:bg-purple-500 text-white rounded-lg text-xs font-bold cursor-pointer shrink-0 tabular-nums"
                      >
                        Claim (+2,500 CR)
                      </button>
                    ) : !isClaimed ? (
                      <button
                        type="button"
                        onClick={() => claimAchievement(badge.id)}
                        className="px-3 py-1.5 bg-white/5 hover:bg-white/10 text-slate-400 hover:text-white rounded-lg text-xs cursor-pointer shrink-0 tabular-nums"
                      >
                        Unlock (+2,500 CR)
                      </button>
                    ) : (
                      <span className="text-xs font-mono text-emerald-400 flex items-center gap-1 shrink-0">
                        <CheckCircle2 className="w-3.5 h-3.5" /> Active
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: TELEMETRY & RACE DISPATCH */}
      {profileTab === "telemetry" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-7 bg-[#070b18]/92 border border-white/10 rounded-2xl p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-white/10">
              <div>
                <h2 className="text-sm font-black uppercase tracking-wider text-white flex items-center gap-2">
                  <BarChart3 className="w-4 h-4 text-cyan-400" /> Performance Telemetry
                </h2>
                <p className="text-xs text-slate-400 mt-0.5">
                  30-day activity heatmap and 7-day rolling win rate.
                </p>
              </div>

              <div className="hidden sm:flex items-center gap-1 bg-black/60 p-1 rounded-lg border border-white/10 font-mono text-xs">
                {[
                  { id: "both", label: "Both" },
                  { id: "heatmap", label: "30D Heatmap" },
                  { id: "winrate", label: "7D Win Rate" }
                ].map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setVizTab(t.id as "both" | "heatmap" | "winrate")}
                    className={`px-3 py-1 rounded-md cursor-pointer font-bold transition-colors whitespace-nowrap ${
                      vizTab === t.id ? "bg-cyan-500 text-black" : "text-slate-400 hover:text-white"
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
            </div>

            {(vizTab === "both" || vizTab === "heatmap") && <RaceCalendarHeatmap />}
            {(vizTab === "both" || vizTab === "winrate") && <RaceWinRateChart />}
          </div>

          <div className="lg:col-span-5 space-y-4">
            <div className="flex items-center justify-between text-xs font-mono text-slate-400 px-1">
              <span className="flex items-center gap-1.5 font-bold text-slate-200">
                <Calendar className="w-3.5 h-3.5 text-purple-400" /> Track Schedule
              </span>
              <button
                type="button"
                onClick={() => setActiveTab("race")}
                className="text-cyan-400 hover:text-cyan-300 cursor-pointer"
              >
                Open Live Race Lobby →
              </button>
            </div>
            <ScheduledRacesCard />
          </div>
        </div>
      )}

      {/* TAB 3: 50-PILOT ROSTER */}
      {profileTab === "roster" && (
        <div className="bg-[#070b18]/92 border border-white/10 rounded-2xl p-5 space-y-4">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-3 border-b border-white/10">
            <div>
              <h2 className="text-sm font-black uppercase tracking-wider text-white flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-purple-400" /> 50-Pilot Roster ({filteredRacers.length}/50)
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Equip unlocked cyber-pilots or unlock additional portraits via achievements.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-slate-500" />
                <input
                  type="text"
                  placeholder="Search pilots..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="bg-black/40 border border-white/10 rounded-lg pl-8 pr-8 py-1.5 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-purple-500"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery("")}
                    className="absolute right-2.5 top-2 text-slate-400 hover:text-white cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              <div className="flex items-center gap-1 text-xs font-mono">
                {[
                  { id: "ALL", label: "All" },
                  { id: "TOP10", label: "1-10" },
                  { id: "MID20", label: "11-30" },
                  { id: "ELITE", label: "31-50" }
                ].map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setSelectedFilter(tab.id)}
                    className={`px-2.5 py-1.5 rounded-md whitespace-nowrap transition-colors cursor-pointer ${
                      selectedFilter === tab.id
                        ? "bg-purple-600 text-white font-bold"
                        : "bg-white/5 text-slate-400 hover:text-white"
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-3 sm:grid-cols-5 md:grid-cols-8 lg:grid-cols-10 gap-2.5">
            {filteredRacers.map((portrait) => {
              const racerId = parseInt(portrait.code, 10);
              const isSelected = activeDriver.code === portrait.code;
              const isUnlocked = isRacerUnlocked(racerId, playerProfile, vehicles, myCrewId);

              return (
                <button
                  key={portrait.code}
                  type="button"
                  onClick={() => handleSelectPortrait(portrait)}
                  className={`p-2 rounded-xl border transition-all cursor-pointer flex flex-col items-center relative ${
                    isSelected
                      ? "border-cyan-400 bg-cyan-500/15"
                      : isUnlocked
                      ? "border-white/10 hover:border-slate-500 bg-black/35"
                      : "border-white/5 bg-black/50 opacity-55 hover:opacity-95"
                  }`}
                  title={`#${portrait.code} ${portrait.name}`}
                >
                  <div className="relative w-12 h-12 rounded-lg overflow-hidden">
                    <RacerAvatar racerId={racerId} size="sm" showBadge className="w-12 h-12" />
                    {!isUnlocked && (
                      <div className="absolute inset-0 bg-black/70 flex items-center justify-center text-amber-400">
                        <Lock className="w-3.5 h-3.5" />
                      </div>
                    )}
                  </div>
                  <span className="text-[10px] font-mono truncate w-full text-center mt-1.5 text-slate-200">
                    #{portrait.code} {portrait.name.split(" ")[1] || portrait.name}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
