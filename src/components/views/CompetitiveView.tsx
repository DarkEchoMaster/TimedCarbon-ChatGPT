/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState } from "react";
import { useGame } from "../../context/GameContext";
import { Trophy, Play, Timer, ShieldCheck, Zap, ChevronRight, Gauge, Medal, Shield } from "lucide-react";
import CompetitiveLeaderboard from "../CompetitiveLeaderboard";
import CrewLeaderboard from "../track/CrewLeaderboard";
import MobileTabDropdown from "../ui/MobileTabDropdown";

export default function CompetitiveView() {
  const { setActiveTab } = useGame();
  const [activeSubTab, setActiveSubTab] = useState<"leaderboards" | "crew_leaderboard" | "sprint_arena">("leaderboards");
  const [raceStatus, setRaceStatus] = useState<"idle" | "matching" | "running" | "completed">("idle");
  const [telemetry, setTelemetry] = useState("");

  const activeTournaments = [
    { id: "t1", name: "Downtown Neon Sprint", pool: "25,000 FUEL", endsIn: "2d 14h 45m", entryFee: "100 FUEL", playersCount: 142 },
    { id: "t2", name: "Highway-9 Traction Trial", pool: "15,000 FUEL", endsIn: "4d 08h 12m", entryFee: "50 FUEL", playersCount: 88 }
  ];

  const runSprintRace = () => {
    if (raceStatus !== "idle") return;
    setRaceStatus("matching");
    setTelemetry("Searching for competing drivers in downtown grid...");

    setTimeout(() => {
      setRaceStatus("running");
      setTelemetry("Match staged: You vs 01 Nova. Purging nitrous system...");

      let sec = 0;
      const interval = setInterval(() => {
        sec++;
        if (sec === 1) setTelemetry("RPM 6,800 · Launch control committed.");
        if (sec === 2) setTelemetry("Shift 2nd gear · Drivetrain torque peak.");
        if (sec === 3) setTelemetry("Corner 3 · Lateral load 1.4G, suspension loaded.");
        if (sec === 4) setTelemetry("Final straight · Twin turbo boost and nitrous engaged.");
        if (sec >= 5) {
          clearInterval(interval);
          setRaceStatus("completed");
          setTelemetry("Finish line crossed · Split time 1:12.45 · Reward: +450 CR, +10 XP.");
        }
      }, 1200);
    }, 1500);
  };

  return (
    <div className="space-y-6 py-6" id="competitive-view-root">
      {/* Header & Mode Switcher */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-white/10 pb-5">
        <div>
          <h1 className="text-2xl font-black italic text-white uppercase tracking-wider flex items-center gap-2.5">
            <Trophy className="w-6 h-6 text-amber-400 shrink-0" />
            <span>Competitive Motorsport</span>
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Official circuit lap records, crew reputation standings, and sprint tournament lobbies.
          </p>
        </div>

        <div className="w-full md:hidden">
          <MobileTabDropdown
            id="mobile-competitive-tab-select"
            label="Competitive Mode"
            accent="amber"
            value={activeSubTab}
            onChange={(val) =>
              setActiveSubTab(val as "leaderboards" | "crew_leaderboard" | "sprint_arena")
            }
            options={[
              { value: "leaderboards", label: "Circuits & Lap Records" },
              { value: "crew_leaderboard", label: "Crew Leaderboard" },
              { value: "sprint_arena", label: "Sprint Tournaments" }
            ]}
          />
        </div>

        <div className="hidden md:flex bg-black/50 p-1 rounded-xl border border-white/10 items-center gap-1 font-mono text-xs shrink-0">
          <button
            type="button"
            onClick={() => setActiveSubTab("leaderboards")}
            className={`px-3.5 py-2 rounded-lg font-bold uppercase transition-colors flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
              activeSubTab === "leaderboards"
                ? "bg-amber-400 text-black font-black"
                : "text-slate-400 hover:text-white"
            }`}
          >
            <Trophy className="w-3.5 h-3.5" />
            <span>Circuits</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveSubTab("crew_leaderboard")}
            className={`px-3.5 py-2 rounded-lg font-bold uppercase transition-colors flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
              activeSubTab === "crew_leaderboard"
                ? "bg-purple-600 text-white"
                : "text-slate-400 hover:text-white"
            }`}
          >
            <Shield className="w-3.5 h-3.5" />
            <span>Crew Leaderboard</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveSubTab("sprint_arena")}
            className={`px-3.5 py-2 rounded-lg font-bold uppercase transition-colors flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
              activeSubTab === "sprint_arena"
                ? "bg-cyan-500 text-black font-black"
                : "text-slate-400 hover:text-white"
            }`}
          >
            <Zap className="w-3.5 h-3.5" />
            <span>Sprint Tournaments</span>
          </button>
        </div>
      </div>

      {activeSubTab === "leaderboards" ? (
        <CompetitiveLeaderboard
          onChallengeTrack={() => {
            setActiveTab("track");
          }}
        />
      ) : activeSubTab === "crew_leaderboard" ? (
        <CrewLeaderboard
          onSelectCrew={() => {
            setActiveTab("crews");
          }}
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Column: Major Event & Sprint Staging */}
          <div className="lg:col-span-7 space-y-6">
            <div className="bg-glass border border-white/10 rounded-2xl p-5 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                <div className="space-y-1">
                  <div className="text-xs font-mono text-purple-300 font-bold">
                    Featured Tournament
                  </div>
                  <h2 className="text-xl font-black text-white italic uppercase">
                    Grand Prix of Aetheris
                  </h2>
                  <p className="text-xs text-slate-400 max-w-md leading-relaxed">
                    Staking pools are open across 5 street circuits with territory contracts on the line.
                  </p>
                </div>
                <div className="font-mono sm:text-right shrink-0 tabular-nums">
                  <div className="text-[10px] text-slate-400 uppercase">Reward Pool</div>
                  <div className="text-lg font-black text-amber-400">25,000 FUEL</div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-3 border-t border-white/10 text-xs font-mono tabular-nums">
                <div>
                  <span className="text-slate-400">Ends In </span>
                  <span className="text-white font-bold">2d 14h 45m</span>
                </div>
                <div>
                  <span className="text-slate-400">Entry </span>
                  <span className="text-purple-300 font-bold">100 FUEL</span>
                </div>
                <div>
                  <span className="text-slate-400">Active Grid </span>
                  <span className="text-cyan-300 font-bold">142 Drivers</span>
                </div>
              </div>
            </div>

            {/* Sprint Arena Staging */}
            <div className="bg-glass border border-white/10 rounded-2xl p-5 space-y-4">
              <div className="border-b border-white/10 pb-3 flex items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-black text-white uppercase tracking-wider">
                    Street Sprint Arena
                  </h3>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Match against rival CPR ratings for instant CR payouts
                  </p>
                </div>
                <span className="text-xs font-mono text-slate-400 whitespace-nowrap">
                  10 FUEL Entry
                </span>
              </div>

              {raceStatus === "idle" ? (
                <div className="py-6 text-center space-y-4">
                  <Gauge className="w-10 h-10 text-slate-500 mx-auto" />
                  <div className="space-y-1">
                    <p className="text-sm font-bold text-white">Ready to Stage Sprint Match</p>
                    <p className="text-xs text-slate-400 max-w-sm mx-auto leading-relaxed">
                      Sprint heats pair you with rival vehicles of matched CPR. Winners earn up to 450 CR per run.
                    </p>
                  </div>
                  <div className="flex flex-wrap justify-center gap-3 pt-1">
                    <button
                      id="btn-run-sprint"
                      type="button"
                      onClick={runSprintRace}
                      className="px-5 py-2.5 bg-amber-400 hover:bg-amber-300 text-black font-black text-xs tracking-wider rounded-lg uppercase transition-colors flex items-center gap-2 whitespace-nowrap cursor-pointer"
                    >
                      <Play className="w-4 h-4 fill-black" />
                      <span>Stage Sprint Run</span>
                    </button>
                    <button
                      id="btn-launch-track"
                      type="button"
                      onClick={() => setActiveTab("track")}
                      className="px-5 py-2.5 bg-white/10 hover:bg-white/15 border border-white/10 text-white font-bold text-xs tracking-wider rounded-lg uppercase transition-colors whitespace-nowrap cursor-pointer"
                    >
                      Open 3D Track Lobby
                    </button>
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="border-y border-white/10 py-5 space-y-3 font-mono text-xs">
                    <div className="text-slate-400 text-[11px]">Race Telemetry Feed</div>
                    <p className="text-white font-bold">{telemetry}</p>

                    {raceStatus !== "completed" ? (
                      <div className="flex items-center gap-2 text-cyan-300 text-xs pt-2">
                        <Timer className="w-4 h-4 animate-spin" />
                        <span>Simulating live sprint run...</span>
                      </div>
                    ) : (
                      <div className="flex items-center gap-2 text-emerald-400 text-xs pt-2 font-bold">
                        <ShieldCheck className="w-4 h-4" />
                        <span>Payout confirmed and credited</span>
                      </div>
                    )}
                  </div>

                  {raceStatus === "completed" && (
                    <button
                      type="button"
                      onClick={() => setRaceStatus("idle")}
                      className="w-full py-2.5 bg-white/10 hover:bg-white/15 text-white font-bold text-xs uppercase rounded-lg transition-colors cursor-pointer"
                    >
                      Return to Staging
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Right Column: Active Lobbies & Quick Link */}
          <div className="lg:col-span-5 space-y-5">
            <div className="bg-glass border border-white/10 rounded-2xl p-5 space-y-4">
              <h3 className="text-sm font-black text-white uppercase tracking-wider flex items-center gap-2 border-b border-white/10 pb-3">
                <Trophy className="w-4 h-4 text-amber-400" />
                <span>Active Tournament Lobbies</span>
              </h3>

              <div className="divide-y divide-white/10">
                {activeTournaments.map((tourney) => (
                  <div key={tourney.id} className="py-3.5 first:pt-0 last:pb-0 space-y-2.5 font-mono text-xs">
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="font-bold text-white">{tourney.name}</span>
                      <span className="text-amber-300 font-black tabular-nums shrink-0">{tourney.pool}</span>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-400 tabular-nums">
                      <span>Ends {tourney.endsIn}</span>
                      <span className="text-slate-600">·</span>
                      <span>Entry {tourney.entryFee}</span>
                      <span className="text-slate-600">·</span>
                      <span className="text-cyan-300">{tourney.playersCount} Drivers</span>
                    </div>
                    <button
                      type="button"
                      onClick={runSprintRace}
                      className="w-full py-2 bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 border border-amber-500/30 rounded-lg font-bold text-xs uppercase transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Zap className="w-3.5 h-3.5" />
                      <span>Enter Tournament</span>
                    </button>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-glass border border-white/10 rounded-2xl p-5 space-y-3">
              <div className="flex items-start gap-3">
                <Medal className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
                <div>
                  <h4 className="text-sm font-black text-white">Inspect Circuit Lap Records</h4>
                  <p className="text-xs text-slate-400 mt-0.5 leading-relaxed">
                    Compare sector splits and vehicle setups across all 5 illuminated street and mountain tracks.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setActiveSubTab("leaderboards")}
                className="w-full py-2.5 bg-amber-400 hover:bg-amber-300 text-black font-black text-xs uppercase tracking-wider rounded-lg transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <span>Open Global Leaderboards</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
