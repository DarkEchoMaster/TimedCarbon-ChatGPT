/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Timed Carbon race lobby: chapter-based career progression and instant multiplayer entry.
 * Scheduled grid reservations have been removed; races launch directly from this screen.
 */

import { useState } from "react";
import {
  Flag, Users, Play, CloudRain, Sun, CloudFog, Trophy, Lock, CheckCircle2, Crown, ChevronLeft
} from "lucide-react";
import { Vehicle } from "../../types";
import { useGame } from "../../context/GameContext";
import neoShinjukuImg from "../../assets/images/neo_shinjuku_circuit_1794752359714.jpg";
import cyberRingImg from "../../assets/images/cyber_ring_speedway_1794752360885.jpg";
import akinaTougeImg from "../../assets/images/akina_touge_pass_1794752361713.jpg";
import metroDragImg from "../../assets/images/metro_drag_strip_1794752362388.jpg";
import aetherisCityImg from "../../assets/images/aetheris_neon_districts_1787670023842.jpg";

export interface RaceSelectionLobbyProps {
  currentVehicle: Vehicle;
  onStartRace: (config: {
    mode: "3d-grandprix" | "topdown" | "drag";
    trackId: string;
    weather: "night" | "rain" | "fog";
    aiGridSize: number;
    rivalName?: string;
    careerMode?: boolean;
  }) => void;
  initialMode?: "3d-grandprix" | "topdown" | "drag";
  initialTrackId?: string;
}

type TrackOption = {
  id: string;
  name: string;
  location: string;
  difficulty: "Beginner" | "Intermediate" | "Expert";
  image: string;
};

const TRACKS: TrackOption[] = [
  { id: "neo-shinjuku", name: "Neo Shinjuku Street GP", location: "District 4 · Downtown Core", difficulty: "Beginner", image: neoShinjukuImg },
  { id: "cyber-ring", name: "Cyber-Ring Super Speedway", location: "District 9 · Orbital Perimeter", difficulty: "Intermediate", image: cyberRingImg },
  { id: "metro-drag", name: "Metro Underground Strip", location: "District 1 · Warehouse Docks", difficulty: "Intermediate", image: metroDragImg },
  { id: "akina-drift", name: "Akina Midnight Touge", location: "Mount Akina · Alpine Summit", difficulty: "Expert", image: akinaTougeImg },
  { id: "outlaw-highway", name: "Midnight Outlaw Expressway", location: "Aetheris Coastal Viaduct", difficulty: "Expert", image: aetherisCityImg },
  { id: "harborline", name: "Harborline Sprint", location: "Coastal Port · Container District", difficulty: "Intermediate", image: "/tracks/harborline.svg" },
  { id: "solstice", name: "Solstice Desert Circuit", location: "Solstice Basin · Red Dunes", difficulty: "Expert", image: "/tracks/solstice.svg" },
  { id: "borealis", name: "Borealis Ridge", location: "Northern Range · Alpine Pass", difficulty: "Expert", image: "/tracks/borealis.svg" },
  { id: "aetheris-gp", name: "Aetheris Grand Prix", location: "Aetheris · Financial District", difficulty: "Expert", image: "/tracks/aetheris.svg" },
  { id: "foundry-night", name: "Foundry Night Run", location: "Old Foundry · Industrial Loop", difficulty: "Expert", image: "/tracks/foundry.svg" }
];

const CAMPAIGN = [
  { id: "rookie", part: "PART I · THE CITY", title: "A Name on the Grid", trackId: "neo-shinjuku", rival: "Kai Mercer", story: "Mara Voss secures your place in the Neo-Shinjuku night qualifier. Local favorite Kai Mercer thinks the newcomer spot should have gone to him. Make your first result count.", objective: "Complete your opening race.", races: 0, position: null as number | null, reward: "10,000 CR" },
  { id: "eastline", part: "PART I · THE CITY", title: "Eastline Challenge", trackId: "cyber-ring", rival: "Eastline Crew", story: "Your debut gets noticed. Eastline controls the regional standings and challenges you to a longer run across the Cyber-Ring.", objective: "Complete 100 career races and finish 8th or better.", races: 100, position: 8, reward: "18,000 CR" },
  { id: "docklands", part: "PART I · THE CITY", title: "Docklands Takeover", trackId: "metro-drag", rival: "Eastline Crew", story: "The crew moves its operation to the docks. Win respect over repeated heats and force its captain to offer you a place in the city series.", objective: "Complete 250 career races and finish 7th or better.", races: 250, position: 7, reward: "30,000 CR" },
  { id: "touge", part: "PART II · THE FRONTIER", title: "The Mountain Test", trackId: "akina-drift", rival: "Rin Takahashi", story: "Rin Takahashi brings you into the mountain circuit. Tight corners and changing weather expose weaknesses in your build. Mara pushes you to tune for control, not just power.", objective: "Complete 450 career races and finish 6th or better.", races: 450, position: 6, reward: "48,000 CR" },
  { id: "breakwater", part: "PART II · THE FRONTIER", title: "Coastal Breakout", trackId: "outlaw-highway", rival: "Breakwater Club", story: "The Breakwater Club runs the coastal expressway. Its endurance specialists test your consistency over longer races and a new stretch of road.", objective: "Complete 700 career races and finish 5th or better.", races: 700, position: 5, reward: "70,000 CR" },
  { id: "works", part: "PART III · WORKS ACCESS", title: "Factory Lines", trackId: "harborline", rival: "Kestrel Works", story: "Your results attract factory attention. Kestrel Works offers a private invitation, but its drivers want proof an independent build can compete with factory engineering.", objective: "Complete 1,000 career races and finish 4th or better.", races: 1000, position: 4, reward: "105,000 CR" },
  { id: "solstice", part: "PART III · WORKS ACCESS", title: "Desert Run", trackId: "solstice", rival: "Hellion Desert Team", story: "The campaign leaves the city for the Solstice desert route. Hellion's specialists challenge your versatility across a new environment.", objective: "Complete 1,400 career races and finish on the podium.", races: 1400, position: 3, reward: "150,000 CR" },
  { id: "borealis", part: "PART IV · THE ELITE", title: "Borealis Invitational", trackId: "borealis", rival: "Aetheris Syndicate", story: "The Borealis Ridge Invitational is reserved for proven drivers. The Syndicate begins recruiting your rivals and tries to shut down independent entries.", objective: "Complete 1,800 career races and finish on the podium.", races: 1800, position: 3, reward: "220,000 CR" },
  { id: "aetheris", part: "PART IV · THE ELITE", title: "Aetheris Grand Prix", trackId: "aetheris-gp", rival: "Adrian Cross", story: "Adrian Cross enters the Aetheris Grand Prix with a factory-backed team. Your results have earned a place on the grid, but only a top-two finish keeps the championship alive.", objective: "Complete 2,300 career races and finish 2nd or better.", races: 2300, position: 2, reward: "325,000 CR" },
  { id: "last-grid", part: "PART V · LEGACY", title: "The Last Grid", trackId: "foundry-night", rival: "Adrian Cross", story: "The final chapter returns to the industrial heart of the city. Cross puts his best car on the line. Win the final race and decide who defines the next era of Timed Carbon.", objective: "Complete 3,000 career races and win 1st place.", races: 3000, position: 1, reward: "500,000 CR" }
] as const;

export default function RaceSelectionLobby({ currentVehicle, onStartRace, initialTrackId }: RaceSelectionLobbyProps) {
  const { playerProfile, setActiveTab, careerRaceCount, careerBestFinish } = useGame();
  const [viewTab, setViewTab] = useState<"campaign" | "multiplayer">("campaign");
  const [weather, setWeather] = useState<"night" | "rain" | "fog">("night");
  const [selectedTrackId, setSelectedTrackId] = useState<string | null>(initialTrackId || null);
  const progress = Math.min(100, Math.round((careerRaceCount / 3000) * 100));

  const startTrack = (trackId: string, rivalName?: string, careerMode = false) => {
    onStartRace({ mode: "3d-grandprix", trackId, weather, aiGridSize: 10, rivalName, careerMode });
  };

  return (
    <div className="space-y-5 py-4" id="race-selection-lobby">
      <section className="relative overflow-hidden rounded-3xl border border-purple-400/25 bg-gradient-to-br from-[#171126] via-[#080b16] to-black p-5 sm:p-7">
        <div className="pointer-events-none absolute -right-12 -top-20 h-64 w-64 rounded-full bg-purple-600/15 blur-3xl" />
        <div className="relative flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <div className="flex items-center gap-2 text-[10px] font-mono font-black uppercase tracking-[.24em] text-purple-300"><Flag className="h-4 w-4" /> Neo-Shinjuku Motorsport · Race Control</div>
            <h1 className="mt-3 text-3xl font-black italic uppercase tracking-tight text-white sm:text-4xl">Choose Your Race</h1>
            <p className="mt-2 max-w-xl text-sm leading-relaxed text-slate-300">Build a long-term career through five story arcs, or launch a multiplayer race on any unlocked circuit.</p>
          </div>
          <div className="grid grid-cols-2 gap-2 sm:min-w-[260px]">
            <div className="rounded-2xl border border-white/10 bg-white/5 p-3"><span className="block text-[9px] font-mono uppercase tracking-widest text-slate-400">Career races</span><strong className="mt-1 block text-2xl font-black text-white tabular-nums">{careerRaceCount.toLocaleString()}</strong></div>
            <div className="rounded-2xl border border-white/10 bg-white/5 p-3"><span className="block text-[9px] font-mono uppercase tracking-widest text-slate-400">Best finish</span><strong className="mt-1 block text-2xl font-black text-cyan-300 tabular-nums">{careerBestFinish ? "P" + careerBestFinish : "—"}</strong></div>
          </div>
        </div>
        <div className="relative mt-5 h-1.5 overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full bg-gradient-to-r from-purple-400 to-cyan-400" style={{ width: progress + "%" }} /></div>
        <p className="relative mt-2 text-right text-[10px] font-mono text-slate-500">{progress}% · 3,000 career races to the championship finale</p>
      </section>

      <div className="grid grid-cols-2 gap-2">
        <button type="button" onClick={() => { setViewTab("campaign"); setSelectedTrackId(null); }} className={`min-h-14 rounded-xl border px-4 py-3 text-left text-sm font-black uppercase tracking-wide ${viewTab === "campaign" ? "border-purple-300 bg-purple-500/20 text-white" : "border-white/10 bg-black/40 text-slate-300"}`}><Trophy className="mr-2 inline h-4 w-4" /> Campaign</button>
        <button type="button" onClick={() => { setViewTab("multiplayer"); setSelectedTrackId(null); }} className={`min-h-14 rounded-xl border px-4 py-3 text-left text-sm font-black uppercase tracking-wide ${viewTab === "multiplayer" ? "border-cyan-200 bg-cyan-400 text-slate-950" : "border-white/10 bg-black/40 text-slate-300"}`}><Users className="mr-2 inline h-4 w-4" /> Multiplayer Races</button>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 bg-black/30 p-3">
        <div className="text-xs font-mono text-slate-300">Active rig: <strong className="text-white">{currentVehicle.manufacturer} {currentVehicle.model}</strong> <span className="text-cyan-300">· {currentVehicle.totalCPR} CPR</span><span className="ml-3 text-amber-200">{(playerProfile?.credits || 0).toLocaleString()} CR</span></div>
        <div className="flex items-center gap-1.5">
          <button type="button" onClick={() => setWeather("night")} className={`rounded-lg p-2 ${weather === "night" ? "bg-white/15 text-white" : "text-slate-500"}`} title="Night conditions"><Sun className="h-4 w-4" /></button>
          <button type="button" onClick={() => setWeather("rain")} className={`rounded-lg p-2 ${weather === "rain" ? "bg-white/15 text-white" : "text-slate-500"}`} title="Rain conditions"><CloudRain className="h-4 w-4" /></button>
          <button type="button" onClick={() => setWeather("fog")} className={`rounded-lg p-2 ${weather === "fog" ? "bg-white/15 text-white" : "text-slate-500"}`} title="Fog conditions"><CloudFog className="h-4 w-4" /></button>
        </div>
      </div>

      {viewTab === "campaign" && (
        <section className="space-y-4" id="underground-campaign">
          <div className="rounded-3xl border border-purple-400/25 bg-gradient-to-br from-[#1b1230] via-[#0b1020] to-black p-5 sm:p-7">
            <div className="flex items-center gap-2 text-[10px] font-mono font-black uppercase tracking-[.24em] text-purple-300"><Crown className="h-4 w-4" /> Five-part career series</div>
            <h2 className="mt-2 text-2xl font-black italic uppercase text-white sm:text-3xl">The Underground Championship</h2>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-300">Every section introduces new rivals and a new circuit. Race count alone is not enough: your best finishing position must meet each chapter's qualification standard.</p>
          </div>
          <div className="grid gap-4 lg:grid-cols-2">
            {CAMPAIGN.map((chapter, index) => {
              const unlocked = careerRaceCount >= chapter.races && (chapter.position === null || (careerBestFinish !== null && careerBestFinish <= chapter.position));
              const qualified = index < CAMPAIGN.length - 1 && careerRaceCount >= CAMPAIGN[index + 1].races && (CAMPAIGN[index + 1].position === null || (careerBestFinish !== null && careerBestFinish <= CAMPAIGN[index + 1].position));
              const track = TRACKS.find((item) => item.id === chapter.trackId)!;
              return (
                <article key={chapter.id} className={`overflow-hidden rounded-2xl border ${unlocked ? "border-purple-400/30 bg-black/55" : "border-white/10 bg-black/35 opacity-75"}`}>
                  <div className="relative h-40 bg-slate-900">
                    <img src={track.image} alt={track.name} className="h-full w-full object-cover" />
                    <div className="absolute inset-0 bg-gradient-to-t from-black via-black/25 to-transparent" />
                    <div className="absolute bottom-3 left-4 right-4 flex items-end justify-between gap-2">
                      <div><div className="text-[10px] font-mono font-bold uppercase tracking-widest text-purple-200">{chapter.part} · CHAPTER {String(index + 1).padStart(2, "0")}</div><h3 className="text-xl font-black uppercase text-white">{chapter.title}</h3></div>
                      <span className={`rounded-lg px-2.5 py-1 text-[10px] font-black uppercase ${qualified ? "bg-emerald-400/20 text-emerald-200" : unlocked ? "bg-purple-400/20 text-purple-100" : "bg-black/60 text-slate-300"}`}>{qualified ? <><CheckCircle2 className="mr-1 inline h-3 w-3" />Qualified</> : unlocked ? "Available" : <><Lock className="mr-1 inline h-3 w-3" />Locked</>}</span>
                    </div>
                  </div>
                  <div className="space-y-3 p-4">
                    <p className="text-xs leading-relaxed text-slate-300">{chapter.story}</p>
                    <div className="grid grid-cols-2 gap-2 text-[10px] font-mono">
                      <div className="rounded-lg bg-white/[.04] p-2"><span className="block uppercase text-slate-500">Circuit</span><span className="mt-1 block font-bold text-white">{track.name}</span></div>
                      <div className="rounded-lg bg-white/[.04] p-2"><span className="block uppercase text-slate-500">Featured rival</span><span className="mt-1 block font-bold text-amber-200">{chapter.rival}</span></div>
                    </div>
                    <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                      <div className="text-[10px] text-slate-400">{chapter.objective}<div className="mt-1 text-emerald-300">Chapter reward: {chapter.reward}</div></div>
                      <button type="button" disabled={!unlocked} onClick={() => startTrack(chapter.trackId, chapter.rival, true)} className="shrink-0 rounded-xl bg-purple-500 px-4 py-2.5 text-xs font-black uppercase text-white hover:bg-purple-400 disabled:cursor-not-allowed disabled:bg-white/10 disabled:text-slate-500"><Play className="mr-1 inline h-3.5 w-3.5" />{unlocked ? "Enter chapter" : careerRaceCount < chapter.races ? `Unlock at ${chapter.races.toLocaleString()} races` : `Need top ${chapter.position}`}</button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      )}

      {viewTab === "multiplayer" && (
        <section className="space-y-4" id="multiplayer-race-grids">
          <div className="flex items-end justify-between gap-3"><div><h2 className="text-xl font-black uppercase text-white">Multiplayer circuits</h2><p className="mt-1 text-xs text-slate-400">Choose a track and launch a race immediately. No scheduled heats or grid reservations.</p></div>{selectedTrackId && <button type="button" onClick={() => setSelectedTrackId(null)} className="text-xs font-bold text-cyan-300"><ChevronLeft className="inline h-4 w-4" /> All circuits</button>}</div>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {TRACKS.filter((track) => !selectedTrackId || track.id === selectedTrackId).map((track) => (
              <article key={track.id} className="overflow-hidden rounded-2xl border border-white/10 bg-black/55">
                <div className="relative h-40 bg-slate-900"><img src={track.image} alt={track.name} className="h-full w-full object-cover" /><div className="absolute inset-0 bg-gradient-to-t from-black/90 via-transparent to-transparent" /><div className="absolute bottom-3 left-4"><p className="text-[10px] font-mono uppercase tracking-widest text-cyan-300">{track.difficulty} · {track.location}</p><h3 className="mt-1 text-lg font-black uppercase text-white">{track.name}</h3></div></div>
                <div className="flex items-center justify-between gap-3 p-4"><span className="text-[10px] text-slate-500">10-driver grid · {currentVehicle.totalCPR} CPR class</span><button type="button" onClick={() => startTrack(track.id)} className="rounded-xl bg-cyan-400 px-4 py-2.5 text-xs font-black uppercase text-slate-950 hover:bg-cyan-300"><Play className="mr-1 inline h-3.5 w-3.5" /> Race now</button></div>
              </article>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
