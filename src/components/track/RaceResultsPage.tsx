/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Post-Race Classification & Payout Results Page
 * Dedicated full-page summary presented after race completion, displaying:
 * - Official P1 / P2 / P3 Podium Cards
 * - Timed Carbon 10% Bank / 90% Racers Pool Split
 * - Participant & Owned Fleet Earnings (+CR, +Crystals, +Fuel, +XP)
 * - Racebook Bet Settlements & Daily Challenge Updates
 * - Full 10-Car Official Classification Table
 */

import React from "react";
import { RaceSettlementSummary } from "../../types";
import {
  Trophy,
  RotateCcw,
  LogOut,
  Coins,
  Landmark,
  ShieldCheck,
  Film,
  Flag,
  ChevronLeft,
  Target,
  Fuel,
  Zap
} from "lucide-react";

export interface RaceResultsPageProps {
  summary: RaceSettlementSummary;
  onWatchReplay: () => void;
  onRaceAgain: () => void;
  onReturnToLobby: () => void;
  onGoToMissions?: () => void;
}

export default function RaceResultsPage({
  summary,
  onWatchReplay,
  onRaceAgain,
  onReturnToLobby,
  onGoToMissions
}: RaceResultsPageProps) {
  const podium = summary.standings.slice(0, 3);
  const hasOwnedEntry = Boolean(
    summary.participantRewardCredits > 0 ||
      (summary.participantRewardCrystals || 0) > 0 ||
      summary.participantRank
  );

  return (
    <div id="race-results-page" className="py-5 space-y-5 max-w-6xl mx-auto">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onReturnToLobby}
            className="px-3 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/15 text-slate-200 hover:text-white text-xs font-mono font-bold uppercase flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
            <span>Race Lobby</span>
          </button>

          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-amber-500/20 border border-amber-400/50 flex items-center justify-center shrink-0">
              <Trophy className="w-6 h-6 text-amber-400" />
            </div>
            <div>
              <div className="text-[10px] font-mono font-bold text-amber-300 uppercase tracking-widest flex items-center gap-1.5">
                <Flag className="w-3 h-3" />
                <span>OFFICIAL CHECKERED FLAG · RESULTS SETTLED</span>
              </div>
              <h1 className="text-xl sm:text-2xl font-black italic text-white uppercase tracking-wide">
                {summary.trackName}
              </h1>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          {summary.participantRank && (
            <div className="px-4 py-2 rounded-xl bg-cyan-500/20 border border-cyan-400 text-cyan-300 font-mono font-black text-sm">
              FINISHED P{summary.participantRank}
            </div>
          )}
          {summary.isSpectatorOnly && (
            <span className="px-3 py-2 rounded-xl bg-purple-500/20 border border-purple-400/40 text-purple-200 font-mono font-bold text-xs uppercase">
              Spectator Broadcast
            </span>
          )}
        </div>
      </div>

      {/* Daily Challenge Status Banner */}
      {summary.challengeId && summary.challengeTitle && (
        <div
          className={`rounded-2xl border p-4 font-mono flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
            summary.challengeProgressUpdated
              ? "bg-emerald-950/35 border-emerald-400/50 text-emerald-200"
              : "bg-slate-900/80 border-white/15 text-slate-300"
          }`}
        >
          <div className="flex items-start sm:items-center gap-3">
            <ShieldCheck
              className={`w-6 h-6 shrink-0 ${
                summary.challengeProgressUpdated ? "text-emerald-400" : "text-slate-500"
              }`}
            />
            <div>
              <div className="font-bold uppercase text-[10px] tracking-wider">
                {summary.challengeCompletedNow
                  ? "DAILY MISSION OBJECTIVE COMPLETE — READY TO CLAIM"
                  : summary.challengeProgressUpdated
                  ? "DAILY MISSION PROGRESS RECORDED"
                  : "CHALLENGE TARGET MISSED — RETRY HEAT TO ADVANCE"}
              </div>
              <div className="text-sm text-white font-black mt-0.5">{summary.challengeTitle}</div>
            </div>
          </div>

          {onGoToMissions && (
            <button
              type="button"
              onClick={onGoToMissions}
              className="px-4 py-2 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-black font-black text-xs uppercase flex items-center justify-center gap-1.5 cursor-pointer shrink-0 transition-colors"
            >
              <Target className="w-4 h-4" />
              <span>Daily Missions</span>
            </button>
          )}
        </div>
      )}

      {/* Podium Cards (Top 3 Finishers) */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {podium.map((entry) => {
          const medalStyles =
            entry.rank === 1
              ? {
                  border: "border-amber-400/60 bg-gradient-to-b from-amber-500/15 to-black/75",
                  badge: "bg-amber-400 text-black",
                  label: "1ST PLACE · WINNER"
                }
              : entry.rank === 2
              ? {
                  border: "border-slate-300/40 bg-gradient-to-b from-slate-400/10 to-black/75",
                  badge: "bg-slate-200 text-black",
                  label: "2ND PLACE · PODIUM"
                }
              : {
                  border: "border-amber-700/50 bg-gradient-to-b from-amber-800/15 to-black/75",
                  badge: "bg-amber-700 text-white",
                  label: "3RD PLACE · PODIUM"
                };

          return (
            <div
              key={entry.id}
              className={`rounded-2xl border p-4 space-y-3 ${medalStyles.border}`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className={`px-2.5 py-1 rounded-lg font-mono font-black text-[11px] ${medalStyles.badge}`}>
                  P{entry.rank}
                </span>
                <span className="text-[10px] font-mono font-bold text-slate-400 tracking-wider">
                  {medalStyles.label}
                </span>
              </div>

              <div className="flex items-center gap-2.5 min-w-0">
                <span
                  className="w-3 h-8 rounded-full shrink-0 border border-white/20"
                  style={{ backgroundColor: entry.color }}
                />
                <div className="min-w-0">
                  <div className="text-base font-black text-white truncate">
                    {entry.driver}
                    {entry.isPlayer && (
                      <span className="ml-2 text-[10px] font-mono text-cyan-300 uppercase">(YOU)</span>
                    )}
                  </div>
                  <div className="text-xs font-mono text-slate-400 truncate">
                    {entry.model} {entry.tokenId ? `· #${entry.tokenId}` : ""}
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-white/10 text-xs font-mono tabular-nums">
                <div>
                  <span className="text-slate-400 block text-[10px]">TRAP / GAP</span>
                  <span className="text-cyan-300 font-bold">
                    {entry.speedMph} MPH · {entry.gapString}
                  </span>
                </div>
                <div className="text-right">
                  <span className="text-emerald-300 font-bold block">
                    +{(entry.participantPayoutCr || 0).toLocaleString()} CR
                  </span>
                  <span className="text-cyan-300 font-bold text-[11px]">
                    +{Math.round(entry.participantPayoutCrystals || 0).toLocaleString()} CRYS
                  </span>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Payout & Settlement Breakdown Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 font-mono">
        <div className="bg-[#080c16] border border-white/15 rounded-2xl p-4 space-y-1.5">
          <div className="text-[10px] text-slate-400 font-bold uppercase flex items-center gap-1.5">
            <Landmark className="w-4 h-4 text-amber-400" />
            <span>TIMED CARBON RACE POOL</span>
          </div>
          <div className="text-base font-black text-white tabular-nums">
            {(summary.totalPoolCr || 0).toLocaleString()} CR · {Math.round(summary.totalPoolCrystals || 0).toLocaleString()} CRYS
          </div>
          <div className="text-xs text-amber-300 tabular-nums pt-1 border-t border-white/10">
            Bank Treasury (10%): {(summary.bankCutCr || 0).toLocaleString()} CR ·{" "}
            {Math.round(summary.bankCutCrystals || 0).toLocaleString()} CRYS
          </div>
          <div className="text-xs text-emerald-300 tabular-nums">
            Racers Split (90%): {(summary.racerSplitCr || 0).toLocaleString()} CR ·{" "}
            {Math.round(summary.racerSplitCrystals || 0).toLocaleString()} CRYS
          </div>
        </div>

        <div className="bg-cyan-950/25 border border-cyan-500/40 rounded-2xl p-4 space-y-1.5">
          <div className="text-[10px] text-cyan-300 font-bold uppercase flex items-center gap-1.5">
            <Zap className="w-4 h-4 text-cyan-400" />
            <span>{summary.isSpectatorOnly ? "YOUR MINTED FLEET SPLIT" : "PARTICIPANT & FLEET REWARDS"}</span>
          </div>
          <div className="text-base font-black text-white tabular-nums">
            {hasOwnedEntry
              ? `+${summary.participantRewardCredits.toLocaleString()} CR · +${Math.round(
                  summary.participantRewardCrystals || 0
                ).toLocaleString()} CRYS`
              : "No Owned Car in Heat"}
          </div>
          <div className="text-xs text-emerald-300 tabular-nums pt-1 border-t border-white/10 flex items-center gap-2">
            {!summary.isSpectatorOnly && (
              <span className="inline-flex items-center gap-1">
                <Fuel className="w-3.5 h-3.5" /> +{summary.participantRewardFuel} FUEL
              </span>
            )}
            <span>+{summary.participantRewardXp} XP Awarded</span>
          </div>
        </div>

        <div
          className={`border rounded-2xl p-4 space-y-1.5 ${
            summary.settledBets.length > 0
              ? "bg-amber-950/25 border-amber-400/50"
              : "bg-[#080c16] border-white/15"
          }`}
        >
          <div className="text-[10px] text-amber-300 font-bold uppercase flex items-center gap-1.5">
            <Coins className="w-4 h-4" />
            <span>RACEBOOK BET SETTLEMENT</span>
          </div>
          {summary.settledBets.length > 0 ? (
            <div className="space-y-1.5">
              <div className="text-base font-black text-emerald-300 tabular-nums">
                {summary.totalBetPayoutCr > 0 && `+${summary.totalBetPayoutCr.toLocaleString()} CR `}
                {(summary.totalBetPayoutCrystals || 0) > 0 && `+${Math.round(summary.totalBetPayoutCrystals || 0).toLocaleString()} CRYS `}
                {summary.totalBetPayoutFuel > 0 && `+${summary.totalBetPayoutFuel.toLocaleString()} FUEL`}
                {summary.totalBetPayoutCr === 0 &&
                  (summary.totalBetPayoutCrystals || 0) === 0 &&
                  summary.totalBetPayoutFuel === 0 &&
                  "No Returning Ticket"}
              </div>
              <div className="space-y-1 pt-1 border-t border-white/10 max-h-24 overflow-y-auto">
                {summary.settledBets.map((b) => (
                  <div key={b.id} className="text-[11px] flex items-center justify-between text-slate-300 gap-2">
                    <span className="truncate">
                      {b.racerDriver} (P{b.finalRank})
                    </span>
                    <span
                      className={
                        (b.payoutAmount || 0) > 0 || (b.crystalPayoutAmount || 0) > 0
                          ? "text-emerald-300 font-bold shrink-0"
                          : "text-rose-400 shrink-0"
                      }
                    >
                      {(b.payoutAmount || 0) > 0 || (b.crystalPayoutAmount || 0) > 0
                        ? `${
                            (b.payoutAmount || 0) > 0
                              ? `+${Math.round(b.payoutAmount || 0).toLocaleString()} ${b.currency}`
                              : ""
                          }${
                            b.currency !== "CRYSTALS" && (b.crystalPayoutAmount || 0) > 0
                              ? ` (+${Math.round(b.crystalPayoutAmount || 0).toLocaleString()} CRYS)`
                              : ""
                          }`
                        : "LOST"}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="text-xs text-slate-400 pt-1">No racebook wagers placed on this heat.</div>
          )}
        </div>
      </div>

      {/* Full Official Classification Table */}
      <div className="bg-[#070b14] border border-white/10 rounded-2xl p-4 sm:p-5 space-y-3 font-mono">
        <div className="flex items-center justify-between border-b border-white/10 pb-2.5">
          <h2 className="text-xs font-black text-slate-200 uppercase tracking-wider">
            OFFICIAL 10-CAR CLASSIFICATION · 90% RACERS SPLIT PAYOUTS
          </h2>
          <span className="text-[11px] text-slate-400">{summary.standings.length} Finishers</span>
        </div>

        <div className="space-y-1.5">
          {summary.standings.map((entry) => (
            <div
              key={entry.id}
              className={`px-3 py-2.5 rounded-xl flex items-center justify-between gap-3 text-xs border ${
                entry.isPlayer || entry.isPlayerOwned
                  ? "bg-cyan-500/15 border-cyan-400/50 text-white"
                  : "bg-white/[0.02] border-white/5 text-slate-300"
              }`}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <span
                  className={`w-6 h-6 rounded-lg flex items-center justify-center font-black text-[11px] shrink-0 ${
                    entry.rank === 1
                      ? "bg-amber-400 text-black"
                      : entry.rank === 2
                      ? "bg-slate-200 text-black"
                      : entry.rank === 3
                      ? "bg-amber-700 text-white"
                      : "bg-white/10 text-slate-300"
                  }`}
                >
                  {entry.rank}
                </span>
                <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: entry.color }} />
                <div className="min-w-0">
                  <div className="font-bold text-white truncate">
                    {entry.driver}
                    {entry.isPlayer && <span className="ml-1.5 text-[10px] text-cyan-300">(YOU)</span>}
                  </div>
                  <div className="text-[10px] text-slate-400 truncate">
                    {entry.model}
                    {entry.tokenId ? ` · #${entry.tokenId}` : ""}
                    {entry.ownerAddress ? ` · ${entry.ownerAddress}` : ""}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-3 sm:gap-5 text-[11px] shrink-0 tabular-nums">
                <span className="text-slate-400 hidden md:inline">{entry.gapString}</span>
                <span className="text-cyan-300 hidden sm:inline font-bold">{entry.speedMph} MPH</span>
                <span className="text-emerald-300 font-bold">
                  +{(entry.participantPayoutCr || 0).toLocaleString()} CR
                </span>
                <span className="text-cyan-300 font-bold">
                  +{Math.round(entry.participantPayoutCrystals || 0).toLocaleString()} CRYS
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Bottom Action Bar */}
      <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-4 gap-3 font-mono">
        <button
          type="button"
          onClick={onWatchReplay}
          className="py-3 px-4 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/50 text-amber-200 font-bold text-xs uppercase flex items-center justify-center gap-2 transition-colors cursor-pointer"
        >
          <Film className="w-4 h-4" />
          <span>Watch Replay</span>
        </button>

        <button
          type="button"
          onClick={onRaceAgain}
          className="py-3 px-4 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-black font-black text-xs uppercase flex items-center justify-center gap-2 transition-colors cursor-pointer"
        >
          <RotateCcw className="w-4 h-4" />
          <span>Race Again</span>
        </button>

        <button
          type="button"
          onClick={onReturnToLobby}
          className="py-3 px-4 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 text-white font-bold text-xs uppercase flex items-center justify-center gap-2 transition-colors cursor-pointer"
        >
          <LogOut className="w-4 h-4" />
          <span>Return to Race Lobby</span>
        </button>

        {onGoToMissions && (
          <button
            type="button"
            onClick={onGoToMissions}
            className="py-3 px-4 rounded-xl bg-purple-600/30 hover:bg-purple-600/45 border border-purple-400/50 text-purple-200 font-bold text-xs uppercase flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <Target className="w-4 h-4" />
            <span>Daily Missions</span>
          </button>
        )}
      </div>
    </div>
  );
}
