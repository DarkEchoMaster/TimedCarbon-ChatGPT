/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo } from "react";
import { useGame } from "../context/GameContext";
import { 
  RACER_CHARACTERS, 
  ACHIEVEMENT_UNLOCKS, 
  isRacerUnlocked, 
  getRacerUnlockInfo,
  RacerCharacter
} from "../data/racerAvatars";
import RacerAvatar from "./RacerAvatar";
import MobileTabDropdown from "./ui/MobileTabDropdown";
import { 
  X, Search, Sparkles, Lock, CheckCircle2, Award, 
  Unlock, ShieldCheck, Zap, Star, ChevronRight, ArrowLeft
} from "lucide-react";

interface PilotSelectorModalProps {
  isOpen: boolean;
  onClose: () => void;
}

type RacerWithStatus = RacerCharacter & {
  unlocked: boolean;
  isEquipped: boolean;
  unlockInfo: ReturnType<typeof getRacerUnlockInfo>;
};

export default function PilotSelectorModal({ isOpen, onClose }: PilotSelectorModalProps) {
  const { 
    playerProfile, 
    vehicles, 
    myCrewId, 
    updatePlayerAvatar, 
    unlockRacer, 
    unlockAllRacers, 
    claimAchievement 
  } = useGame();

  const [activeTab, setActiveTab] = useState<"roster" | "achievements">("roster");
  const [searchQuery, setSearchQuery] = useState("");
  const [filterMode, setFilterMode] = useState<"ALL" | "UNLOCKED" | "LOCKED" | "STARTER" | "SOVEREIGN">("ALL");
  const [selectedRacer, setSelectedRacer] = useState<RacerWithStatus | null>(null);

  // Compute unlock status for all racers
  const racersWithStatus = useMemo(() => {
    return RACER_CHARACTERS.map(racer => {
      const unlocked = isRacerUnlocked(racer.id, playerProfile, vehicles, myCrewId);
      const isEquipped = playerProfile.avatarUrl.includes(racer.avatarFile.replace("/avatars/", "")) ||
        playerProfile.username.toLowerCase().includes(racer.name.toLowerCase());
      const unlockInfo = getRacerUnlockInfo(racer.id);

      return {
        ...racer,
        unlocked,
        isEquipped,
        unlockInfo
      };
    });
  }, [playerProfile, vehicles, myCrewId]);

  // Filtered roster
  const filteredRacers = useMemo(() => {
    return racersWithStatus.filter(racer => {
      const matchesSearch = 
        racer.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        racer.archetype.toLowerCase().includes(searchQuery.toLowerCase()) ||
        racer.code.includes(searchQuery);
      
      if (!matchesSearch) return false;

      if (filterMode === "UNLOCKED") return racer.unlocked;
      if (filterMode === "LOCKED") return !racer.unlocked;
      if (filterMode === "STARTER") return racer.id <= 10;
      if (filterMode === "SOVEREIGN") return racer.id >= 31;
      return true;
    });
  }, [racersWithStatus, searchQuery, filterMode]);

  const unlockedCount = useMemo(() => {
    return racersWithStatus.filter(r => r.unlocked).length;
  }, [racersWithStatus]);

  // Default selected racer on open & scroll to top
  React.useEffect(() => {
    if (isOpen) {
      window.scrollTo({ top: 0, behavior: "smooth" });
      if (!selectedRacer) {
        const equipped = racersWithStatus.find(r => r.isEquipped) || racersWithStatus[0];
        setSelectedRacer(equipped);
      }
    }
  }, [isOpen, racersWithStatus, selectedRacer]);

  if (!isOpen) return null;

  const handleEquipRacer = (racer: typeof racersWithStatus[0]) => {
    if (!racer.unlocked) return;
    updatePlayerAvatar(racer.avatarFile, `${racer.code} ${racer.name} (You)`);
    setSelectedRacer(racer);
  };

  const handleClaimAchievement = (achId: string) => {
    claimAchievement(achId);
  };

  return (
    <div id="pilot-locker-page" className="py-6 space-y-6">
      <div className="bg-[#0b0f19] border border-cyan-500/30 rounded-2xl w-full flex flex-col overflow-hidden shadow-2xl shadow-cyan-950/60">
        {/* Page Header with Back Button */}
        <div className="p-4 sm:p-5 border-b border-white/10 bg-black/40 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start sm:items-center gap-3">
            <button
              type="button"
              id="pilot-locker-back-btn"
              onClick={onClose}
              className="min-h-[44px] px-3.5 py-2 rounded-xl bg-white/5 hover:bg-white/15 border border-white/15 text-slate-200 hover:text-white text-xs font-mono font-bold flex items-center gap-1.5 transition-colors cursor-pointer shrink-0"
            >
              <ArrowLeft className="w-4 h-4 text-cyan-400" />
              <span>Back</span>
            </button>
            <div className="w-10 h-10 rounded-xl bg-purple-600/20 border border-purple-500/40 flex items-center justify-center text-purple-400 shrink-0">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-base sm:text-xl font-black italic text-white uppercase tracking-wider">
                  Pilot Identity &amp; Avatar Locker
                </h1>
                <span className="px-2 py-0.5 text-[10px] font-mono font-bold bg-cyan-500/20 text-cyan-300 border border-cyan-500/30 rounded">
                  {unlockedCount} / 50 UNLOCKED
                </span>
              </div>
              <p className="text-xs text-slate-400 font-mono">
                Select your cockpit character or unlock new elite pilots through racing achievements.
              </p>
            </div>
          </div>

          {/* Quick Actions */}
          <div className="flex items-center gap-2 self-end sm:self-auto">
            {unlockedCount < 50 && (
              <button
                onClick={unlockAllRacers}
                className="min-h-[40px] px-3 py-1.5 bg-gradient-to-r from-amber-500/20 to-yellow-500/20 hover:from-amber-500/30 hover:to-yellow-500/30 text-amber-300 border border-amber-500/40 rounded-lg text-xs font-mono font-bold flex items-center gap-1.5 transition-all cursor-pointer"
                title="Unlock all 50 pilots instantly for testing"
              >
                <Unlock className="w-3.5 h-3.5" /> Unlock All (VIP)
              </button>
            )}
          </div>
        </div>

        {/* View Mode Tabs */}
        <div className="px-4 sm:px-5 pt-3 pb-2 border-b border-white/5 bg-black/20 flex flex-col md:flex-row md:items-center justify-between gap-2">
          <div className="md:hidden w-full">
            <MobileTabDropdown
              id="mobile-pilot-modal-tab-select"
              label="Locker View"
              ariaLabel="Select locker view"
              value={activeTab}
              onChange={(val) => setActiveTab(val as "roster" | "achievements")}
              accent={activeTab === "achievements" ? "purple" : "cyan"}
              options={[
                { value: "roster", label: "50-Pilot Roster" },
                { value: "achievements", label: "Unlock Achievements" }
              ]}
            />
          </div>

          <div className="hidden md:flex items-center gap-2">
            <button
              onClick={() => setActiveTab("roster")}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                activeTab === "roster"
                  ? "bg-cyan-500/20 text-cyan-300 border border-cyan-500/40"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" /> 50-Pilot Roster
            </button>
            <button
              onClick={() => setActiveTab("achievements")}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                activeTab === "achievements"
                  ? "bg-purple-500/20 text-purple-300 border border-purple-500/40"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              <Award className="w-3.5 h-3.5 text-yellow-400" /> Unlock Achievements
            </button>
          </div>

          {activeTab === "roster" && (
            <>
              <div className="md:hidden w-full">
                <MobileTabDropdown
                  id="mobile-pilot-modal-filter-select"
                  label="Roster Filter"
                  ariaLabel="Filter pilot roster"
                  value={filterMode}
                  onChange={(val) =>
                    setFilterMode(val as "ALL" | "UNLOCKED" | "LOCKED" | "STARTER" | "SOVEREIGN")
                  }
                  accent="purple"
                  options={[
                    { value: "ALL", label: "ALL PILOTS" },
                    { value: "UNLOCKED", label: "UNLOCKED" },
                    { value: "LOCKED", label: "LOCKED" },
                    { value: "STARTER", label: "STARTER (01-10)" },
                    { value: "SOVEREIGN", label: "SOVEREIGN (31-50)" }
                  ]}
                />
              </div>

              <div className="hidden md:flex items-center gap-1.5 overflow-x-auto text-[11px] font-mono">
                {(["ALL", "UNLOCKED", "LOCKED", "STARTER", "SOVEREIGN"] as const).map(tab => (
                  <button
                    key={tab}
                    onClick={() => setFilterMode(tab)}
                    className={`px-2 py-1 rounded transition-colors cursor-pointer ${
                      filterMode === tab
                        ? "bg-white/15 text-white font-bold"
                        : "text-slate-500 hover:text-slate-300"
                    }`}
                  >
                    {tab}
                  </button>
                ))}
              </div>
            </>
          )}
        </div>

        {/* Main Content Area */}
        <div className="flex flex-col md:flex-row">
          {activeTab === "roster" ? (
            <>
              {/* Left Column: Grid of Characters */}
              <div className="flex-1 p-4 sm:p-5 border-b md:border-b-0 md:border-r border-white/5 space-y-3">
                {/* Search Bar */}
                <div className="relative">
                  <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-500" />
                  <input
                    type="text"
                    placeholder="Search by pilot name, #code, or archetype..."
                    value={searchQuery}
                    onChange={e => setSearchQuery(e.target.value)}
                    className="w-full bg-black/40 border border-white/10 rounded-xl pl-9 pr-8 py-2 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-cyan-500"
                  />
                  {searchQuery && (
                    <button
                      onClick={() => setSearchQuery("")}
                      className="absolute right-3 top-2.5 text-slate-500 hover:text-white"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  )}
                </div>

                {/* Character Matrix */}
                <div className="grid grid-cols-4 sm:grid-cols-5 md:grid-cols-6 lg:grid-cols-7 gap-2.5">
                  {filteredRacers.map(racer => {
                    const isSelected = selectedRacer?.id === racer.id;

                    return (
                      <button
                        key={racer.id}
                        onClick={() => setSelectedRacer(racer)}
                        className={`relative p-1.5 rounded-xl border transition-all cursor-pointer flex flex-col items-center group ${
                          isSelected
                            ? "border-cyan-400 bg-cyan-500/20 scale-105 shadow-lg shadow-cyan-950/50"
                            : racer.unlocked
                            ? "border-white/10 bg-black/30 hover:border-slate-400 hover:bg-black/50"
                            : "border-white/5 bg-black/50 opacity-60 hover:opacity-90"
                        }`}
                        style={{
                          borderColor: isSelected ? racer.color : undefined
                        }}
                      >
                        {/* Avatar */}
                        <div className="relative w-12 h-12 sm:w-14 sm:h-14 rounded-lg overflow-hidden">
                          <RacerAvatar
                            racerId={racer.id}
                            size="md"
                            className="w-full h-full"
                          />
                          
                          {/* Locked Overlay */}
                          {!racer.unlocked && (
                            <div className="absolute inset-0 bg-black/70 flex flex-col items-center justify-center text-amber-400 backdrop-blur-[1px]">
                              <Lock className="w-4 h-4" />
                            </div>
                          )}

                          {/* Currently Equipped Badge */}
                          {racer.isEquipped && (
                            <div className="absolute top-0 right-0 w-3.5 h-3.5 bg-emerald-500 text-black flex items-center justify-center rounded-bl font-black text-[8px] shadow">
                              ✓
                            </div>
                          )}
                        </div>

                        {/* Name & ID */}
                        <div className="w-full text-center mt-1">
                          <span 
                            className="text-[9px] font-mono font-bold block truncate"
                            style={{ color: isSelected ? racer.color : racer.unlocked ? "#e2e8f0" : "#64748b" }}
                          >
                            {racer.name}
                          </span>
                          <span className="text-[7px] text-slate-500 font-mono block">
                            #{racer.code}
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>

                {filteredRacers.length === 0 && (
                  <div className="py-12 text-center text-slate-500 font-mono text-xs">
                    No pilots found matching "{searchQuery}".
                  </div>
                )}
              </div>

              {/* Right Column: Selected Pilot Inspector & Dossier */}
              {selectedRacer && (
                <div className="w-full md:w-80 p-5 bg-black/40 flex flex-col justify-between border-t md:border-t-0 md:border-l border-white/5 space-y-4">
                  <div className="space-y-4">
                    {/* Big Avatar Preview */}
                    <div className="flex flex-col items-center text-center space-y-2 relative">
                      <div 
                        className="w-24 h-24 rounded-2xl overflow-hidden border-2 shadow-2xl relative"
                        style={{ borderColor: selectedRacer.color }}
                      >
                        <RacerAvatar
                          racerId={selectedRacer.id}
                          size="xl"
                          showBadge
                          showGlow
                        />
                        {!selectedRacer.unlocked && (
                          <div className="absolute inset-0 bg-black/75 flex flex-col items-center justify-center text-amber-400 gap-1">
                            <Lock className="w-6 h-6" />
                            <span className="text-[9px] font-mono font-bold uppercase tracking-wider">LOCKED</span>
                          </div>
                        )}
                      </div>

                      <div>
                        <div className="flex items-center justify-center gap-1.5">
                          <span className="text-xs font-mono font-bold text-slate-400">#{selectedRacer.code}</span>
                          <h3 className="text-base font-black text-white uppercase tracking-wider">{selectedRacer.name}</h3>
                        </div>
                        <span 
                          className="px-2 py-0.5 rounded text-[9px] font-black uppercase tracking-wider"
                          style={{ 
                            backgroundColor: `${selectedRacer.color}20`,
                            color: selectedRacer.color,
                            border: `1px solid ${selectedRacer.color}40`
                          }}
                        >
                          {selectedRacer.reputation}
                        </span>
                      </div>

                      <p className="text-xs text-cyan-300 font-mono italic">
                        "{selectedRacer.quote}"
                      </p>
                    </div>

                    {/* Pilot Specs */}
                    <div className="bg-black/60 rounded-xl p-3 border border-white/5 space-y-2 text-xs font-mono">
                      <div className="flex justify-between">
                        <span className="text-slate-400">ARCHETYPE</span>
                        <span className="text-white font-bold">{selectedRacer.archetype}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-400">BASE LEVEL</span>
                        <span className="text-purple-400 font-bold">LVL {selectedRacer.level}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-400">STATUS</span>
                        <span className={selectedRacer.unlocked ? "text-emerald-400 font-bold" : "text-amber-400 font-bold"}>
                          {selectedRacer.unlocked ? "UNLOCKED" : "LOCKED"}
                        </span>
                      </div>
                    </div>

                    {/* Unlock Requirement Info */}
                    {!selectedRacer.unlocked ? (
                      <div className="bg-amber-950/30 border border-amber-500/30 rounded-xl p-3 space-y-1.5">
                        <div className="flex items-center gap-1.5 text-amber-400 text-xs font-bold font-mono">
                          <Lock className="w-3.5 h-3.5" /> HOW TO UNLOCK
                        </div>
                        <p className="text-[11px] text-amber-200/90 leading-relaxed">
                          {selectedRacer.unlockInfo.requirementDesc}
                        </p>
                        <button
                          onClick={() => unlockRacer(selectedRacer.id)}
                          className="w-full mt-2 py-1 bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-500/40 rounded text-xs font-mono font-bold transition-all cursor-pointer"
                        >
                          Unlock This Pilot (Instant)
                        </button>
                      </div>
                    ) : (
                      <div className="bg-emerald-950/20 border border-emerald-500/20 rounded-xl p-3 flex items-center gap-2">
                        <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                        <span className="text-[11px] text-emerald-300 font-mono">
                          {selectedRacer.isEquipped ? "Currently equipped as active pilot." : "Ready to equip."}
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Equip Button */}
                  <div>
                    {selectedRacer.unlocked ? (
                      <button
                        onClick={() => handleEquipRacer(selectedRacer)}
                        disabled={selectedRacer.isEquipped}
                        className={`w-full py-2.5 rounded-xl font-bold text-xs uppercase tracking-wider transition-all cursor-pointer flex items-center justify-center gap-2 ${
                          selectedRacer.isEquipped
                            ? "bg-white/10 text-slate-400 cursor-not-allowed border border-white/5"
                            : "bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-black font-black shadow-lg shadow-cyan-950/40"
                        }`}
                      >
                        {selectedRacer.isEquipped ? (
                          <>
                            <ShieldCheck className="w-4 h-4 text-emerald-400" /> EQUIPPED AS PILOT
                          </>
                        ) : (
                          <>
                            <Sparkles className="w-4 h-4" /> EQUIP AS ACTIVE PILOT
                          </>
                        )}
                      </button>
                    ) : (
                      <button
                        onClick={() => unlockRacer(selectedRacer.id)}
                        className="w-full py-2.5 bg-gradient-to-r from-amber-500 to-yellow-500 text-black font-black rounded-xl text-xs uppercase tracking-wider hover:opacity-90 transition-opacity cursor-pointer flex items-center justify-center gap-1.5"
                      >
                        <Unlock className="w-4 h-4" /> UNLOCK PILOT NOW
                      </button>
                    )}
                  </div>
                </div>
              )}
            </>
          ) : (
            /* Achievements Tab */
            <div className="flex-1 p-5 space-y-4">
              <div className="flex items-center justify-between border-b border-white/5 pb-3">
                <div>
                  <h3 className="text-sm font-black text-white uppercase tracking-wider">
                    Pilot Unlock Achievements
                  </h3>
                  <p className="text-xs text-slate-400 font-mono">
                    Complete challenges in tuning, garage fleet, and racing to unlock character variations.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                {ACHIEVEMENT_UNLOCKS.map(ach => {
                  const isClaimed = playerProfile.claimedAchievementIds?.includes(ach.id);
                  const isEligible = ach.isSatisfied(playerProfile, vehicles, myCrewId);
                  const unlockedRacers = RACER_CHARACTERS.filter(r => ach.unlockedRacerIds.includes(r.id));

                  return (
                    <div
                      key={ach.id}
                      className={`p-4 rounded-xl border transition-all ${
                        isClaimed
                          ? "bg-emerald-950/15 border-emerald-500/30"
                          : isEligible
                          ? "bg-purple-950/25 border-purple-500/40"
                          : "bg-black/30 border-white/5"
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-start gap-3">
                          <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 border ${
                            isClaimed
                              ? "bg-emerald-500/20 text-emerald-400 border-emerald-500/30"
                              : isEligible
                              ? "bg-purple-500/20 text-purple-400 border-purple-500/40 animate-pulse"
                              : "bg-slate-800 text-slate-500 border-white/5"
                          }`}>
                            <Award className="w-5 h-5" />
                          </div>

                          <div className="space-y-1">
                            <div className="flex items-center gap-2">
                              <h4 className="text-xs font-black text-white uppercase">{ach.title}</h4>
                              {isClaimed ? (
                                <span className="px-1.5 py-0.5 text-[8px] font-mono font-bold bg-emerald-500/20 text-emerald-400 rounded">
                                  CLAIMED
                                </span>
                              ) : isEligible ? (
                                <span className="px-1.5 py-0.5 text-[8px] font-mono font-bold bg-purple-500/20 text-purple-400 rounded">
                                  READY TO CLAIM
                                </span>
                              ) : null}
                            </div>
                            <p className="text-[11px] text-slate-400 leading-snug">{ach.desc}</p>
                          </div>
                        </div>

                        {/* Action Button */}
                        {isEligible && !isClaimed ? (
                          <button
                            onClick={() => handleClaimAchievement(ach.id)}
                            className="px-3 py-1.5 bg-gradient-to-r from-purple-600 to-cyan-500 hover:from-purple-500 hover:to-cyan-400 text-white rounded-lg text-xs font-mono font-bold transition-all cursor-pointer shadow shrink-0"
                          >
                            Claim
                          </button>
                        ) : isClaimed ? (
                          <span className="text-emerald-400 font-mono text-xs flex items-center gap-1 shrink-0">
                            <CheckCircle2 className="w-4 h-4" /> Unlocked
                          </span>
                        ) : (
                          <button
                            onClick={() => handleClaimAchievement(ach.id)}
                            className="px-2.5 py-1 bg-white/5 hover:bg-white/10 text-slate-400 hover:text-white rounded text-[10px] font-mono transition-colors shrink-0 cursor-pointer"
                          >
                            Force Unlock
                          </button>
                        )}
                      </div>

                      {/* Associated Pilots Unlocked */}
                      <div className="mt-3 pt-3 border-t border-white/5 flex items-center gap-2">
                        <span className="text-[9px] font-mono text-slate-500">UNLOCKS:</span>
                        <div className="flex items-center gap-1.5 flex-wrap">
                          {unlockedRacers.map(racer => (
                            <div 
                              key={racer.id}
                              className="flex items-center gap-1 bg-black/40 px-2 py-0.5 rounded border border-white/5"
                            >
                              <RacerAvatar racerId={racer.id} size="sm" className="w-4 h-4 rounded" />
                              <span className="text-[9px] font-mono font-bold text-slate-300">
                                #{racer.code} {racer.name}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
