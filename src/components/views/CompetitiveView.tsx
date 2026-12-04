/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState } from "react";
import { useGame } from "../../context/GameContext";
import { Trophy, Play, Timer, Gauge, Medal, Shield } from "lucide-react";
import CompetitiveLeaderboard from "../CompetitiveLeaderboard";
import CrewLeaderboard from "../track/CrewLeaderboard";
import MobileTabDropdown from "../ui/MobileTabDropdown";

type CompetitionTab = "leaderboards" | "crew_leaderboard" | "sprint";

export default function CompetitiveView() {
  const { setActiveTab } = useGame();
  const [activeSubTab, setActiveSubTab] = useState<CompetitionTab>("leaderboards");
  const [raceStatus, setRaceStatus] = useState<"idle" | "matching" | "running" | "completed">("idle");
  const [telemetry, setTelemetry] = useState("");

  const runSprintRace = () => {
    if (raceStatus !== "idle") return;
    setRaceStatus("matching");
    setTelemetry("Finding a rival driver...");
    window.setTimeout(() => {
      setRaceStatus("running");
      setTelemetry("Grid locked. Get ready to race.");
      let sec = 0;
      const interval = window.setInterval(() => {
        sec += 1;
        const updates = [
          "Launch control engaged.",
          "Second gear · holding the racing line.",
          "Corner three · suspension loaded.",
          "Final straight · full acceleration."
        ];
        if (sec <= updates.length) setTelemetry(updates[sec - 1]);
        if (sec >= 5) {
          window.clearInterval(interval);
          setRaceStatus("completed");
          setTelemetry("Finish line crossed · Race complete. Your result has been recorded locally.");
        }
      }, 1200);
    }, 1000);
  };

  const tabs = [
    { value: "leaderboards", label: "Circuit Records" },
    { value: "crew_leaderboard", label: "Crew Standings" },
    { value: "sprint", label: "Sprint Racing" }
  ];

  return (
    <div className="space-y-6 py-6" id="competitive-view-root">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-white/10 pb-5">
        <div>
          <h1 className="text-2xl font-black italic text-white uppercase tracking-wider flex items-center gap-2.5">
            <Trophy className="w-6 h-6 text-amber-400 shrink-0" />
            <span>Racing & Standings</span>
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Race clean, improve your times, and compete for leaderboard positions.
          </p>
        </div>
        <div className="w-full md:hidden">
          <MobileTabDropdown
            id="mobile-competitive-tab-select"
            label="Racing"
            accent="amber"
            value={activeSubTab}
            onChange={(value) => setActiveSubTab(value as CompetitionTab)}
            options={tabs}
          />
        </div>
        <div className="hidden md:flex bg-black/50 p-1 rounded-xl border border-white/10 items-center gap-1 font-mono text-xs shrink-0">
          <button type="button" onClick={() => setActiveSubTab("leaderboards")} className={`px-3.5 py-2 rounded-lg font-bold uppercase transition-colors ${activeSubTab === "leaderboards" ? "bg-amber-400 text-black" : "text-slate-400 hover:text-white"}`}>
            <Trophy className="w-3.5 h-3.5 inline mr-1.5" />Circuits
          </button>
          <button type="button" onClick={() => setActiveSubTab("crew_leaderboard")} className={`px-3.5 py-2 rounded-lg font-bold uppercase transition-colors ${activeSubTab === "crew_leaderboard" ? "bg-purple-600 text-white" : "text-slate-400 hover:text-white"}`}>
            <Shield className="w-3.5 h-3.5 inline mr-1.5" />Crews
          </button>
          <button type="button" onClick={() => setActiveSubTab("sprint")} className={`px-3.5 py-2 rounded-lg font-bold uppercase transition-colors ${activeSubTab === "sprint" ? "bg-cyan-500 text-black" : "text-slate-400 hover:text-white"}`}>
            <Gauge className="w-3.5 h-3.5 inline mr-1.5" />Sprint
          </button>
        </div>
      </div>

      {activeSubTab === "leaderboards" ? (
        <CompetitiveLeaderboard onChallengeTrack={() => setActiveTab("track")} />
      ) : activeSubTab === "crew_leaderboard" ? (
        <CrewLeaderboard onSelectCrew={() => setActiveTab("crews")} />
      ) : (
        <div className="max-w-3xl bg-glass border border-white/10 rounded-2xl p-5 sm:p-7 space-y-5">
          <div className="flex items-center gap-3">
            <Gauge className="w-8 h-8 text-cyan-300" />
            <div>
              <h2 className="text-lg font-black text-white uppercase">Street Sprint</h2>
              <p className="text-xs text-slate-400">A quick head-to-head race. No entry fee or wagering.</p>
            </div>
          </div>
          {raceStatus === "idle" ? (
            <div className="py-6 text-center space-y-4">
              <p className="text-sm text-slate-300">Line up against a rival driver and put your setup to the test.</p>
              <button id="btn-run-sprint" type="button" onClick={runSprintRace} className="px-5 py-3 bg-amber-400 hover:bg-amber-300 text-black font-black text-xs tracking-wider rounded-lg uppercase transition-colors inline-flex items-center gap-2">
                <Play className="w-4 h-4 fill-black" />Start Sprint
              </button>
              <button type="button" onClick={() => setActiveTab("track")} className="ml-2 px-5 py-3 bg-white/10 hover:bg-white/15 border border-white/10 text-white font-bold text-xs rounded-lg uppercase">
                Open 3D Track
              </button>
            </div>
          ) : (
            <div className="border-y border-white/10 py-6 space-y-4 font-mono text-xs">
              <p className="text-white font-bold">{telemetry}</p>
              {raceStatus !== "completed" ? (
                <div className="flex items-center gap-2 text-cyan-300"><Timer className="w-4 h-4 animate-spin" />Race in progress...</div>
              ) : (
                <div className="flex items-center gap-2 text-emerald-400"><Medal className="w-4 h-4" />Race complete</div>
              )}
              {raceStatus === "completed" && <button type="button" onClick={() => setRaceStatus("idle")} className="w-full py-2.5 bg-white/10 hover:bg-white/15 text-white font-bold text-xs uppercase rounded-lg">Race Again</button>}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
