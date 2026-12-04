/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * 
 * Crew Leaderboard Component
 * Ranks all crews globally based on combined member Reputation Points (RP),
 * territory control, active roster sizes, win ratios, and rewards tiers.
 */

import React, { useState, useMemo } from "react";
import { useGame } from "../../context/GameContext";
import { Crew, CrewMember } from "../../types";
import MobileTabDropdown from "../ui/MobileTabDropdown";
import { 
  Shield, Trophy, Users, Flame, Zap, Award, Crown, 
  ChevronRight, Search, Filter, ArrowUpRight, Sparkles, 
  TrendingUp, CheckCircle, ExternalLink, ArrowLeft 
} from "lucide-react";

export interface RankedCrew extends Crew {
  combinedRP: number;
  tier: "DIAMOND" | "GOLD" | "SILVER";
  winRate: number;
  territory: string;
  globalRank: number;
}

interface CrewLeaderboardProps {
  onSelectCrew?: (crewId: string) => void;
}

export default function CrewLeaderboard({ onSelectCrew }: CrewLeaderboardProps) {
  const { crews, myCrewId, playerProfile, setActiveTab } = useGame();
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedTier, setSelectedTier] = useState<"ALL" | "DIAMOND" | "GOLD" | "SILVER">("ALL");
  const [selectedCrewModal, setSelectedCrewModal] = useState<RankedCrew | null>(null);

  // Calculate sorted rankings with combined member RP
  const rankedCrews = useMemo(() => {
    const list = crews.map((crew) => {
      // Sum member reputation if members array exists, or use crew's totalReputation
      const memberRPSum = crew.members && crew.members.length > 0
        ? crew.members.reduce((sum, m) => sum + (m.repContributed || 0), 0)
        : crew.totalReputation;
      
      const effectiveRP = Math.max(memberRPSum, crew.totalReputation);

      // Derive league tier based on combined RP
      let tier: "DIAMOND" | "GOLD" | "SILVER" = "SILVER";
      if (effectiveRP >= 120000) tier = "DIAMOND";
      else if (effectiveRP >= 80000) tier = "GOLD";

      return {
        ...crew,
        combinedRP: effectiveRP,
        tier,
        winRate: Math.min(88, 55 + (crew.membersCount * 2)),
        territory: crew.id === "synthetic_demons" ? "Neon Downtown Sector 1" :
                   crew.id === "nitrous_outlaws" ? "Industrial Docks Pier 9" :
                   crew.id === "apex_vanguard" ? "Orbital Expressway Heights" :
                   "Aetheris Outer Perimeter"
      };
    });

    list.sort((a, b) => b.combinedRP - a.combinedRP);

    return list.map((item, idx) => ({
      ...item,
      globalRank: idx + 1
    }));
  }, [crews]);

  // Filtered by search and tier
  const filteredCrews = useMemo(() => {
    return rankedCrews.filter(c => {
      const matchSearch = c.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          c.tag.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          c.description.toLowerCase().includes(searchQuery.toLowerCase());
      const matchTier = selectedTier === "ALL" || c.tier === selectedTier;
      return matchSearch && matchTier;
    });
  }, [rankedCrews, searchQuery, selectedTier]);

  // Overall Global Statistics
  const totalGlobalRP = useMemo(() => {
    return rankedCrews.reduce((acc, c) => acc + c.combinedRP, 0);
  }, [rankedCrews]);

  const topCrew = rankedCrews[0];

  const openCrewDossierPage = (crew: RankedCrew) => {
    setSelectedCrewModal(crew);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  if (selectedCrewModal) {
    return (
      <div id="crew-dossier-page" className="space-y-6 select-none">
        <div className="bg-slate-950 border border-purple-500/40 rounded-2xl p-5 sm:p-6 space-y-6 shadow-2xl">
          {/* Page Header with Back Button */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/10 pb-4">
            <div className="flex items-start sm:items-center gap-3.5">
              <button
                type="button"
                id="crew-dossier-back-btn"
                onClick={() => {
                  setSelectedCrewModal(null);
                  window.scrollTo({ top: 0, behavior: "smooth" });
                }}
                className="min-h-[44px] px-3.5 py-2 rounded-xl bg-white/5 hover:bg-white/15 border border-white/15 text-slate-200 hover:text-white text-xs font-mono font-bold flex items-center gap-1.5 transition-colors cursor-pointer shrink-0"
              >
                <ArrowLeft className="w-4 h-4 text-cyan-400" />
                <span>Back to Standings</span>
              </button>

              <div className="flex items-center gap-3">
                <div 
                  className="w-12 h-12 rounded-xl flex items-center justify-center text-2xl border shadow-lg shrink-0"
                  style={{ 
                    backgroundColor: `${selectedCrewModal.accentColor || "#a855f7"}20`,
                    borderColor: `${selectedCrewModal.accentColor || "#a855f7"}60`
                  }}
                >
                  {selectedCrewModal.logoUrl || "⚡"}
                </div>
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <h1 className="text-xl sm:text-2xl font-black text-white italic uppercase">
                      {selectedCrewModal.name}
                    </h1>
                    <span className="px-2 py-0.5 rounded bg-purple-500/30 text-purple-300 text-[10px] font-mono font-bold uppercase">
                      [{selectedCrewModal.tag}]
                    </span>
                  </div>
                  <span className="text-xs text-slate-400 font-mono">
                    CREW DOSSIER • GLOBAL RANK #{selectedCrewModal.globalRank} • {selectedCrewModal.tier} LEAGUE
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Description */}
          <p className="text-sm text-slate-300 leading-relaxed font-sans bg-black/40 p-4 rounded-xl border border-white/10">
            {selectedCrewModal.description}
          </p>

          {/* Stats Breakdown Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 font-mono text-center">
            <div className="bg-black/60 p-3.5 rounded-xl border border-white/10">
              <span className="text-[10px] text-slate-400 uppercase block">COMBINED RP</span>
              <span className="text-lg font-black text-amber-400">{selectedCrewModal.combinedRP.toLocaleString()}</span>
            </div>
            <div className="bg-black/60 p-3.5 rounded-xl border border-white/10">
              <span className="text-[10px] text-slate-400 uppercase block">ACTIVE MEMBERS</span>
              <span className="text-lg font-black text-cyan-300">{selectedCrewModal.membersCount} Drivers</span>
            </div>
            <div className="bg-black/60 p-3.5 rounded-xl border border-white/10">
              <span className="text-[10px] text-slate-400 uppercase block">TERRITORY</span>
              <span className="text-sm font-black text-emerald-400 truncate block mt-1">{selectedCrewModal.territory}</span>
            </div>
            <div className="bg-black/60 p-3.5 rounded-xl border border-white/10">
              <span className="text-[10px] text-slate-400 uppercase block">WIN RATE</span>
              <span className="text-lg font-black text-purple-300">{selectedCrewModal.winRate}%</span>
            </div>
          </div>

          {/* Roster Preview */}
          {selectedCrewModal.members && selectedCrewModal.members.length > 0 && (
            <div className="space-y-2.5">
              <h2 className="text-xs font-mono font-bold text-slate-400 uppercase tracking-wider">
                SYNDICATE ROSTER ({selectedCrewModal.members.length})
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5">
                {selectedCrewModal.members.map((member, idx) => (
                  <div key={`${member.id}-${idx}`} className="bg-black/50 border border-white/10 rounded-xl p-3 flex items-center justify-between text-xs font-mono">
                    <div>
                      <div className="font-bold text-white">{member.username}</div>
                      <div className="text-[10px] text-slate-400">{member.role}</div>
                    </div>
                    <span className="text-cyan-400 font-bold">{member.repContributed.toLocaleString()} RP</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Actions */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <button
              type="button"
              onClick={() => {
                setSelectedCrewModal(null);
                setActiveTab("crews");
              }}
              className="w-full sm:w-auto px-6 py-3 bg-gradient-to-r from-purple-600 to-cyan-500 hover:from-purple-500 hover:to-cyan-400 text-white font-mono font-bold text-xs uppercase rounded-xl transition-all shadow-lg flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Users className="w-4 h-4" />
              <span>OPEN CREWS ALLIANCE HUB</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 select-none" id="crew-leaderboard-root">
      
      {/* Top Hero Banner */}
      <div className="bg-gradient-to-r from-purple-950/70 via-black to-slate-950 p-6 rounded-2xl border border-purple-500/30 shadow-2xl relative overflow-hidden">
        <div className="absolute top-0 right-0 w-80 h-80 bg-purple-600/10 rounded-full blur-3xl pointer-events-none" />
        
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 relative z-10">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <span className="px-2.5 py-0.5 rounded bg-purple-500/20 text-purple-300 font-mono text-[10px] font-bold uppercase tracking-wider border border-purple-500/40 flex items-center gap-1">
                <Crown className="w-3 h-3 text-amber-400" /> GLOBAL ALLIANCE SYNDICATE
              </span>
              <span className="px-2 py-0.5 rounded bg-cyan-500/20 text-cyan-300 font-mono text-[10px] font-bold">
                SEASON 1 CHAMPIONSHIP
              </span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-black italic text-white uppercase tracking-wider flex items-center gap-2.5">
              <Shield className="w-7 h-7 text-purple-400" /> GLOBAL CREW REPUTATION RANKINGS
            </h2>
            <p className="text-xs text-slate-400 mt-1 max-w-xl leading-relaxed">
              Tracking real-time combined Reputation Points (RP) across all allied driver rosters. Crews earn weekly dividend pools in $CR and territory control perks.
            </p>
          </div>

          {/* Quick Metrics Capsule */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 font-mono text-xs">
            <div className="bg-black/60 p-3 rounded-xl border border-white/10 text-center">
              <span className="text-[9px] text-slate-400 block uppercase font-bold">ALLIANCE COUNT</span>
              <span className="text-lg font-black text-cyan-300">{rankedCrews.length} CREWS</span>
            </div>
            <div className="bg-black/60 p-3 rounded-xl border border-white/10 text-center">
              <span className="text-[9px] text-slate-400 block uppercase font-bold">TOTAL COMBINED RP</span>
              <span className="text-lg font-black text-amber-400">{totalGlobalRP.toLocaleString()}</span>
            </div>
            <div className="col-span-2 sm:col-span-1 bg-black/60 p-3 rounded-xl border border-white/10 text-center">
              <span className="text-[9px] text-slate-400 block uppercase font-bold">REIGNING SYNDICATE</span>
              <span className="text-sm font-black text-purple-300 truncate block mt-0.5">
                {topCrew ? `[${topCrew.tag}] ${topCrew.name}` : "N/A"}
              </span>
            </div>
          </div>
        </div>

        {/* Podium Top 3 Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-6 pt-6 border-t border-white/10">
          {rankedCrews.slice(0, 3).map((crew, idx) => {
            const isFirst = idx === 0;
            const isSecond = idx === 1;
            const isThird = idx === 2;

            const badgeBg = isFirst ? "from-amber-500/25 via-yellow-500/10 to-transparent border-amber-400/50" :
                            isSecond ? "from-slate-400/20 via-slate-600/10 to-transparent border-slate-300/40" :
                            "from-amber-700/20 via-amber-900/10 to-transparent border-amber-600/40";

            const medalIcon = isFirst ? "🥇" : isSecond ? "🥈" : "🥉";

            return (
              <div 
                key={crew.id}
                onClick={() => setSelectedCrewModal(crew)}
                className={`bg-gradient-to-b ${badgeBg} bg-black/60 rounded-xl p-4 border transition-all hover:scale-[1.02] cursor-pointer relative shadow-xl`}
              >
                <div className="flex justify-between items-start">
                  <div className="flex items-center gap-2">
                    <span className="text-2xl">{crew.logoUrl || "🛡️"}</span>
                    <div>
                      <span className="text-[9px] font-mono text-purple-300 font-bold block">
                        [{crew.tag}] ALLIANCE
                      </span>
                      <h4 className="text-sm font-black text-white italic">{crew.name}</h4>
                    </div>
                  </div>
                  <span className="text-2xl">{medalIcon}</span>
                </div>

                <div className="mt-3 pt-3 border-t border-white/10 flex justify-between items-end font-mono">
                  <div>
                    <span className="text-[9px] text-slate-400 block uppercase">COMBINED RP</span>
                    <span className="text-base font-black text-amber-400">{crew.combinedRP.toLocaleString()} RP</span>
                  </div>
                  <div className="text-right">
                    <span className="text-[9px] text-slate-400 block uppercase">MEMBERS</span>
                    <span className="text-xs font-bold text-white flex items-center gap-1 justify-end">
                      <Users className="w-3 h-3 text-cyan-400" /> {crew.membersCount}
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-glass p-3 rounded-xl border border-white/10">
        
        {/* Tier Filter Buttons */}
        <div className="md:hidden w-full">
          <MobileTabDropdown
            id="mobile-crew-leaderboard-tier-select"
            label="Crew League"
            ariaLabel="Filter crews by league tier"
            value={selectedTier}
            onChange={(val) => setSelectedTier(val as "ALL" | "DIAMOND" | "GOLD" | "SILVER")}
            accent="purple"
            options={(["ALL", "DIAMOND", "GOLD", "SILVER"] as const).map((tier) => ({
              value: tier,
              label: tier === "ALL" ? "ALL LEAGUES" : `${tier} LEAGUE`
            }))}
          />
        </div>

        <div className="hidden md:flex items-center gap-1.5 w-auto overflow-x-auto">
          {(["ALL", "DIAMOND", "GOLD", "SILVER"] as const).map(tier => (
            <button
              key={tier}
              onClick={() => setSelectedTier(tier)}
              className={`px-3 py-1.5 rounded-lg text-xs font-mono font-bold uppercase transition-all whitespace-nowrap cursor-pointer ${
                selectedTier === tier
                  ? "bg-purple-600 text-white shadow-md shadow-purple-900/40"
                  : "bg-black/40 text-slate-400 hover:text-white border border-white/5"
              }`}
            >
              {tier === "ALL" ? "ALL LEAGUES" : `${tier} LEAGUE`}
            </button>
          ))}
        </div>

        {/* Search Input */}
        <div className="relative w-full sm:w-72">
          <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search crew name or tag..."
            className="w-full bg-black/60 border border-white/10 rounded-xl pl-9 pr-3 py-1.5 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-purple-400 font-mono"
          />
        </div>
      </div>

      {/* Global Crew Ranking Table */}
      <div className="bg-glass rounded-2xl border border-white/10 overflow-hidden shadow-2xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs font-mono">
            <thead className="bg-black/60 border-b border-white/10 text-slate-400 uppercase text-[10px] tracking-wider">
              <tr>
                <th className="py-3 px-4 text-center w-14">RANK</th>
                <th className="py-3 px-4">CREW ALLIANCE</th>
                <th className="py-3 px-4">CONTROLLED TERRITORY</th>
                <th className="py-3 px-4 text-center">MEMBERS</th>
                <th className="py-3 px-4 text-center">WIN RATIO</th>
                <th className="py-3 px-4 text-right">COMBINED RP</th>
                <th className="py-3 px-4 text-center w-28">ACTION</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {filteredCrews.map((crew) => {
                const isMyCrew = crew.id === myCrewId;

                return (
                  <tr 
                    key={crew.id}
                    onClick={() => setSelectedCrewModal(crew)}
                    className={`transition-colors cursor-pointer ${
                      isMyCrew 
                        ? "bg-purple-950/30 hover:bg-purple-900/40 border-l-4 border-l-purple-500" 
                        : "hover:bg-white/5"
                    }`}
                  >
                    {/* Rank */}
                    <td className="py-3.5 px-4 text-center">
                      <span className={`inline-flex items-center justify-center w-6 h-6 rounded-lg font-black text-xs ${
                        crew.globalRank === 1 ? "bg-amber-400 text-black shadow-md shadow-amber-500/30" :
                        crew.globalRank === 2 ? "bg-slate-300 text-black" :
                        crew.globalRank === 3 ? "bg-amber-700 text-white" :
                        "bg-white/5 text-slate-400"
                      }`}>
                        {crew.globalRank}
                      </span>
                    </td>

                    {/* Crew Name & Emblem */}
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-3">
                        <div 
                          className="w-9 h-9 rounded-xl flex items-center justify-center text-lg border shadow-sm"
                          style={{ 
                            backgroundColor: `${crew.accentColor || "#a855f7"}20`,
                            borderColor: `${crew.accentColor || "#a855f7"}60`
                          }}
                        >
                          {crew.logoUrl || "⚡"}
                        </div>
                        <div>
                          <div className="flex items-center gap-1.5">
                            <span className="font-black text-white tracking-wide text-sm">{crew.name}</span>
                            <span 
                              className="px-1.5 py-0.2 rounded text-[9px] font-black uppercase"
                              style={{ 
                                backgroundColor: `${crew.accentColor || "#a855f7"}30`,
                                color: crew.accentColor || "#a855f7"
                              }}
                            >
                              [{crew.tag}]
                            </span>
                            {isMyCrew && (
                              <span className="px-1.5 py-0.2 rounded bg-purple-500 text-white text-[8px] font-black uppercase">
                                YOUR CREW
                              </span>
                            )}
                          </div>
                          <span className="text-[10px] text-slate-400 block truncate max-w-xs">
                            {crew.description}
                          </span>
                        </div>
                      </div>
                    </td>

                    {/* Territory */}
                    <td className="py-3.5 px-4 text-slate-300">
                      <span className="flex items-center gap-1.5 text-cyan-300">
                        <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-pulse" />
                        {crew.territory}
                      </span>
                    </td>

                    {/* Member Count */}
                    <td className="py-3.5 px-4 text-center">
                      <span className="inline-flex items-center gap-1 bg-black/40 px-2 py-0.5 rounded-md border border-white/5 text-slate-200">
                        <Users className="w-3 h-3 text-cyan-400" />
                        {crew.membersCount} / 20
                      </span>
                    </td>

                    {/* Win Ratio */}
                    <td className="py-3.5 px-4 text-center">
                      <span className="text-emerald-400 font-bold font-mono">
                        {crew.winRate}%
                      </span>
                    </td>

                    {/* Combined RP */}
                    <td className="py-3.5 px-4 text-right">
                      <div className="flex flex-col items-end">
                        <span className="font-black text-sm text-amber-400 flex items-center gap-1">
                          <Flame className="w-3.5 h-3.5 fill-amber-400 text-amber-300" />
                          {crew.combinedRP.toLocaleString()}
                        </span>
                        <span className="text-[9px] text-slate-500 font-bold uppercase">
                          COMBINED RP
                        </span>
                      </div>
                    </td>

                    {/* Action */}
                    <td className="py-3.5 px-4 text-center">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          openCrewDossierPage(crew);
                        }}
                        className="px-2.5 py-1 bg-white/5 hover:bg-white/10 text-cyan-300 border border-white/10 rounded-lg text-[10px] font-bold uppercase transition-all flex items-center gap-1 mx-auto cursor-pointer"
                      >
                        <span>DOSSIER</span>
                        <ChevronRight className="w-3 h-3" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

    </div>
  );
}
