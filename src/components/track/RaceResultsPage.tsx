/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Post-race classification and earned performance rewards.
 */

import { RaceSettlementSummary } from "../../types";
import { Trophy, RotateCcw, LogOut, ChevronLeft, Flag, Fuel, Zap } from "lucide-react";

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
  const playerEntry = summary.standings.find((entry) => entry.isPlayer);

  return (
    <div id="race-results-page" className="py-5 space-y-5 max-w-6xl mx-auto">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
        <button type="button" onClick={onReturnToLobby} className="px-3 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/15 text-slate-200 text-xs font-bold uppercase">
          <ChevronLeft className="w-4 h-4 inline mr-1" />Race Lobby
        </button>
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-amber-500/20 border border-amber-400/50 flex items-center justify-center">
            <Trophy className="w-6 h-6 text-amber-400" />
          </div>
          <div className="text-right">
            <div className="text-[10px] font-mono font-bold text-amber-300 uppercase tracking-widest"><Flag className="w-3 h-3 inline mr-1" />Checkered Flag · Results</div>
            <h1 className="text-xl sm:text-2xl font-black italic text-white uppercase">{summary.trackName}</h1>
          </div>
        </div>
      </div>

      {playerEntry && (
        <section className="rounded-2xl border border-cyan-400/30 bg-cyan-950/20 p-5 flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="text-xs font-mono text-cyan-300 uppercase font-bold">Your race result</div>
            <div className="text-3xl font-black text-white mt-1">P{playerEntry.rank} <span className="text-base text-slate-400">/ {summary.standings.length}</span></div>
            <div className="text-sm text-slate-300 mt-1">{playerEntry.driver} · {playerEntry.speedMph} MPH top speed</div>
          </div>
          <div className="flex flex-wrap gap-3">
            <div className="rounded-xl bg-black/40 border border-white/10 p-3 min-w-[105px]">
              <div className="text-[10px] text-slate-400 uppercase">Credits earned</div>
              <div className="text-lg font-black text-amber-300">+{summary.participantRewardCredits.toLocaleString()} CR</div>
            </div>
            <div className="rounded-xl bg-black/40 border border-white/10 p-3 min-w-[105px]">
              <div className="text-[10px] text-slate-400 uppercase">Fuel earned</div>
              <div className="text-lg font-black text-cyan-300">+{summary.participantRewardFuel.toLocaleString()}</div>
            </div>
            <div className="rounded-xl bg-black/40 border border-white/10 p-3 min-w-[105px]">
              <div className="text-[10px] text-slate-400 uppercase">XP earned</div>
              <div className="text-lg font-black text-purple-300">+{summary.participantRewardXp.toLocaleString()}</div>
            </div>
          </div>
        </section>
      )}

      <section className="grid grid-cols-1 md:grid-cols-3 gap-3">
        {podium.map((entry, index) => (
          <div key={entry.id} className={`rounded-2xl border p-4 flex items-center gap-3 ${index === 0 ? "border-amber-400/50 bg-amber-500/10" : "border-white/10 bg-black/40"}`}>
            <div className={`w-10 h-10 rounded-xl flex items-center justify-center font-black ${index === 0 ? "bg-amber-400 text-black" : "bg-white/10 text-white"}`}>P{entry.rank}</div>
            <div className="min-w-0 flex-1">
              <div className="text-xs font-black text-white truncate">{entry.driver}</div>
              <div className="text-[10px] text-slate-400">{entry.model} · {entry.speedMph} MPH</div>
            </div>
            <Trophy className={`w-5 h-5 ${index === 0 ? "text-amber-300" : "text-slate-500"}`} />
          </div>
        ))}
      </section>

      <section className="rounded-2xl border border-white/10 bg-black/45 overflow-hidden">
        <div className="p-4 border-b border-white/10 flex items-center justify-between">
          <div>
            <h2 className="text-sm font-black text-white uppercase">Official Classification</h2>
            <p className="text-[10px] text-slate-400 mt-1">Credits are earned from race performance. No entry stakes or prize pools.</p>
          </div>
          <span className="text-[10px] font-mono text-slate-500">{summary.standings.length} drivers</span>
        </div>
        <div className="divide-y divide-white/5">
          {summary.standings.map((entry) => (
            <div key={entry.id} className={`px-4 py-3 flex items-center gap-3 ${entry.isPlayer ? "bg-cyan-500/10" : ""}`}>
              <span className="w-8 text-xs font-black text-slate-400">P{entry.rank}</span>
              <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: entry.color }} />
              <div className="min-w-0 flex-1">
                <div className="text-xs font-bold text-white truncate">{entry.driver}{entry.isPlayer ? " · YOU" : ""}</div>
                <div className="text-[10px] text-slate-500">{entry.model} · {entry.gapString}</div>
              </div>
              <div className="text-right">
                <div className="text-xs font-bold text-amber-300">+{(entry.participantPayoutCr || 0).toLocaleString()} CR</div>
                <div className="text-[10px] text-slate-500">{entry.speedMph} MPH</div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {summary.challengeProgressUpdated && (
        <div className="rounded-xl border border-purple-400/30 bg-purple-500/10 p-3 text-xs text-purple-200">
          <Zap className="w-4 h-4 inline mr-1" />
          {summary.challengeCompletedNow ? "Challenge completed!" : "Challenge progress updated."} {summary.challengeTitle || ""}
        </div>
      )}

      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={onWatchReplay} className="px-4 py-3 rounded-xl bg-white/5 border border-white/10 text-white text-xs font-bold uppercase">Watch Replay</button>
        <button type="button" onClick={onRaceAgain} className="px-4 py-3 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-black text-xs font-black uppercase"><RotateCcw className="w-4 h-4 inline mr-1" />Race Again</button>
        {onGoToMissions && <button type="button" onClick={onGoToMissions} className="px-4 py-3 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-xs font-bold uppercase">View Missions</button>}
        <button type="button" onClick={onReturnToLobby} className="px-4 py-3 rounded-xl bg-white/5 border border-white/10 text-slate-300 text-xs font-bold uppercase"><LogOut className="w-4 h-4 inline mr-1" />Return to Lobby</button>
      </div>
    </div>
  );
}
