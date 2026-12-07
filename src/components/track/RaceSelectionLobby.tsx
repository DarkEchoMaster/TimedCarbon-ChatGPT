/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * TimedCarbon race lobby: campaign progression and multiplayer race entry.
 * Racing is skill-based. No wagers, entry stakes, odds, or prize pools.
 */

import { useMemo, useState } from "react";
import {
  Flag, Users, ChevronLeft, Play, CloudRain, Sun, CloudFog,
  Eye, Clock, Bot, UserCheck, X, Trophy, Lock, CheckCircle2, Crown
} from "lucide-react";
import { TrackRaceEvent, Vehicle } from "../../types";
import { useGame } from "../../context/GameContext";
import { injectPlayerIntoRoster, TRACK_NAMES_BY_ID } from "../../utils/raceSchedule";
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
    raceEvent?: TrackRaceEvent;
    spectateMode?: boolean;
  }) => void;
  initialMode?: "3d-grandprix" | "topdown" | "drag";
  initialTrackId?: string;
}

export interface TrackOption {
  id: string;
  mode: "3d-grandprix" | "topdown" | "drag";
  name: string;
  location: string;
  length: string;
  widthLanes: string;
  laps: string;
  targetSpeed: string;
  record: string;
  difficulty: "Beginner" | "Intermediate" | "Expert";
  imageUrl: string;
}

const TRACKS: TrackOption[] = [
  {
    id: "neo-shinjuku",
    mode: "3d-grandprix",
    name: "Neo Shinjuku Street GP",
    location: "District 4 · Downtown Core",
    length: "3,350 m",
    widthLanes: "26m · 4 Lanes",
    laps: "3 Laps",
    targetSpeed: "215 MPH",
    record: "1:14.280 (01 Nova)",
    difficulty: "Intermediate",
    imageUrl: neoShinjukuImg
  },
  {
    id: "cyber-ring",
    mode: "3d-grandprix",
    name: "Cyber-Ring Super Speedway",
    location: "District 9 · Orbital Perimeter",
    length: "4,250 m",
    widthLanes: "32m · 5 Lanes",
    laps: "3 Laps",
    targetSpeed: "235 MPH",
    record: "1:02.410 (02 Axel)",
    difficulty: "Beginner",
    imageUrl: cyberRingImg
  },
  {
    id: "akina-drift",
    mode: "3d-grandprix",
    name: "Akina Midnight Touge Pass",
    location: "Mount Akina · Alpine Summit",
    length: "3,050 m",
    widthLanes: "22m · 3+ Lanes",
    laps: "3 Laps",
    targetSpeed: "185 MPH",
    record: "1:21.890 (05 Razor)",
    difficulty: "Expert",
    imageUrl: akinaTougeImg
  },
  {
    id: "metro-drag",
    mode: "3d-grandprix",
    name: "Metro Underground 1-Mile Strip",
    location: "District 1 · Warehouse Docks",
    length: "3,500 m",
    widthLanes: "28m · 4 Lanes",
    laps: "3 Laps",
    targetSpeed: "225 MPH",
    record: "18.24s (03 Kai)",
    difficulty: "Intermediate",
    imageUrl: metroDragImg
  },
  {
    id: "outlaw-highway",
    mode: "3d-grandprix",
    name: "Midnight Outlaw Expressway",
    location: "Aetheris Coastal Viaduct",
    length: "3,800 m",
    widthLanes: "30m · 4+ Lanes",
    laps: "3 Laps",
    targetSpeed: "232 MPH",
    record: "17.92s (01 Nova)",
    difficulty: "Expert",
    imageUrl: aetherisCityImg
  },
  {
    id: "harborline", mode: "3d-grandprix", name: "Harborline Sprint", location: "Coastal Port · Container District",
    length: "3,900 m", widthLanes: "24m · 4 Lanes", laps: "3 Laps", targetSpeed: "218 MPH", record: "1:19.420 (01 Nova)",
    difficulty: "Intermediate", imageUrl: "/tracks/harborline.svg"
  },
  {
    id: "solstice", mode: "3d-grandprix", name: "Solstice Desert Circuit", location: "Solstice Basin · Red Dunes",
    length: "5,200 m", widthLanes: "30m · 5 Lanes", laps: "3 Laps", targetSpeed: "242 MPH", record: "1:31.860 (02 Axel)",
    difficulty: "Expert", imageUrl: "/tracks/solstice.svg"
  },
  {
    id: "borealis", mode: "3d-grandprix", name: "Borealis Ridge", location: "Northern Range · Alpine Pass",
    length: "4,600 m", widthLanes: "20m · 3 Lanes", laps: "3 Laps", targetSpeed: "205 MPH", record: "1:26.110 (05 Razor)",
    difficulty: "Expert", imageUrl: "/tracks/borealis.svg"
  },
  {
    id: "aetheris-gp", mode: "3d-grandprix", name: "Aetheris Grand Prix", location: "Aetheris · Financial District",
    length: "4,850 m", widthLanes: "32m · 5 Lanes", laps: "4 Laps", targetSpeed: "250 MPH", record: "1:08.320 (03 Kai)",
    difficulty: "Expert", imageUrl: "/tracks/aetheris.svg"
  },
  {
    id: "foundry-night", mode: "3d-grandprix", name: "Foundry Night Run", location: "Old Foundry · Industrial Loop",
    length: "3,700 m", widthLanes: "26m · 4 Lanes", laps: "4 Laps", targetSpeed: "228 MPH", record: "1:16.040 (01 Nova)",
    difficulty: "Expert", imageUrl: "/tracks/foundry.svg"
  }
];


const CAMPAIGN = [
  { id:"rookie", title:"A Name on the Grid", trackId:"neo-shinjuku", rival:"Kai Mercer", subtitle:"Rookie qualifier", story:"Mara Voss secures your place in the Neo-Shinjuku night qualifier. Local favorite Kai Mercer thinks the newcomer spot should have gone to him. Make your first result count.", objective:"Complete your opening race.", unlockAt:0, requiredPosition:null, image:neoShinjukuImg, reward:"10,000 CR + career XP" },
  { id:"eastline", title:"Eastline Challenge", trackId:"cyber-ring", rival:"Eastline Crew", subtitle:"Regional invitational", story:"Your debut gets noticed. Eastline controls the regional standings and challenges you to a longer run across the Cyber-Ring.", objective:"Complete 30 career races and finish 8th or better.", unlockAt:30, requiredPosition:8, image:cyberRingImg, reward:"18,000 CR + career XP" },
  { id:"docklands", title:"Docklands Takeover", trackId:"metro-drag", rival:"Eastline Crew", subtitle:"Industrial district series", story:"The crew moves its operation to the docks. Win respect over repeated heats and force its captain to offer you a place in the city series.", objective:"Complete 75 career races and finish 7th or better.", unlockAt:75, requiredPosition:7, image:metroDragImg, reward:"30,000 CR + career XP" },
  { id:"touge", title:"The Mountain Test", trackId:"akina-drift", rival:"Rin Takahashi", subtitle:"Technical circuit duel", story:"Rin Takahashi brings you into the mountain circuit. Tight corners and changing weather expose weaknesses in your build. Mara pushes you to tune for control, not just power.", objective:"Complete 140 career races and finish 6th or better.", unlockAt:140, requiredPosition:6, image:akinaTougeImg, reward:"48,000 CR + career XP" },
  { id:"breakwater", title:"Coastal Breakout", trackId:"outlaw-highway", rival:"Breakwater Club", subtitle:"Coastal endurance series", story:"The Breakwater Club runs the coastal expressway. Its endurance specialists test your consistency over longer races and a new stretch of road.", objective:"Complete 220 career races and finish 5th or better.", unlockAt:220, requiredPosition:5, image:aetherisCityImg, reward:"70,000 CR + career XP" },
  { id:"works", title:"Factory Lines", trackId:"harborline", rival:"Kestrel Works", subtitle:"Factory invitation", story:"Your results attract factory attention. Kestrel Works offers a private invitation, but its drivers want proof an independent build can compete with factory engineering.", objective:"Complete 330 career races and finish 4th or better.", unlockAt:330, requiredPosition:4, image:"/tracks/harborline.svg", reward:"105,000 CR + career XP" },
  { id:"solstice", title:"Desert Run", trackId:"solstice", rival:"Hellion Desert Team", subtitle:"Cross-country challenge", story:"The campaign leaves the city for the Solstice desert route. Hellion's specialists challenge your versatility across a new environment.", objective:"Complete 470 career races and finish on the podium.", unlockAt:470, requiredPosition:3, image:"/tracks/solstice.svg", reward:"150,000 CR + career XP" },
  { id:"borealis", title:"Borealis Invitational", trackId:"borealis", rival:"Aetheris Syndicate", subtitle:"Alpine elite invitational", story:"The Borealis Ridge Invitational is reserved for proven drivers. The Syndicate begins recruiting your rivals and tries to shut down independent entries.", objective:"Complete 650 career races and finish on the podium.", unlockAt:650, requiredPosition:3, image:"/tracks/borealis.svg", reward:"220,000 CR + career XP" },
  { id:"aetheris", title:"Aetheris Grand Prix", trackId:"aetheris-gp", rival:"Adrian Cross", subtitle:"International championship", story:"Adrian Cross enters the Aetheris Grand Prix with a factory-backed team. Your results have earned a place on the grid, but only a top-two finish keeps the championship alive.", objective:"Complete 850 career races and finish 2nd or better.", unlockAt:850, requiredPosition:2, image:"/tracks/aetheris.svg", reward:"325,000 CR + career XP" },
  { id:"last-grid", title:"The Last Grid", trackId:"foundry-night", rival:"Adrian Cross", subtitle:"Legacy championship finale", story:"The final chapter returns to the industrial heart of the city. Cross puts his best car on the line. Win the final race and decide who defines the next era of Timed Carbon.", objective:"Complete 1,100 career races and win 1st place.", unlockAt:1100, requiredPosition:1, image:"/tracks/foundry.svg", reward:"500,000 CR + career XP" }
] as const;

export default function RaceSelectionLobby({ currentVehicle, onStartRace }: RaceSelectionLobbyProps) {
  const { playerProfile, dailyRaceSchedule, claimRaceSlot, releaseRaceSlot, setActiveTab, careerRaceCount, careerBestFinish } = useGame();
  const [viewTab, setViewTab] = useState<"campaign" | "multiplayer">("campaign");
  const [selectedTrackId, setSelectedTrackId] = useState<string | null>(null);
  const [filter, setFilter] = useState<"all" | "live" | "open" | "claimed">("all");
  const [expandedRaceId, setExpandedRaceId] = useState<string | null>(null);
  const [slotNotice, setSlotNotice] = useState<string | null>(null);
  const [weather, setWeather] = useState<"night" | "rain" | "fog">("night");

  const schedule = dailyRaceSchedule;
  const totalLiveRaces = useMemo(() => schedule.filter((race) => race.status === "live").length, [schedule]);
  const trackSummaries = useMemo(() => TRACKS.map((track) => {
    const races = schedule.filter((race) => race.trackId === track.id);
    return {
      track,
      liveCount: races.filter((race) => race.status === "live").length,
      upcomingCount: races.filter((race) => race.status === "upcoming").length,
      playerClaimedCount: races.filter((race) => race.roster.some((racer) => racer.isPlayer)).length
    };
  }), [schedule]);

  const visibleRaces = useMemo(() => schedule
    .filter((race) => race.trackId === selectedTrackId)
    .filter((race) => {
      if (filter === "live") return race.status === "live";
      if (filter === "open") return race.status === "upcoming";
      if (filter === "claimed") return race.roster.some((racer) => racer.isPlayer);
      return true;
    })
    .sort((a, b) => a.status !== b.status ? (a.status === "live" ? -1 : 1) : a.startsInSeconds - b.startsInSeconds),
  [schedule, selectedTrackId, filter]);

  const openTrack = (trackId: string) => {
    setSelectedTrackId(trackId);
    setFilter("all");
    setExpandedRaceId(null);
    setSlotNotice(null);
    setViewTab("multiplayer");
  };

  const startRace = (race: TrackRaceEvent, spectateMode: boolean) => {
    const track = TRACKS.find((item) => item.id === race.trackId) || TRACKS[0];
    let raceEvent = race;
    if (!spectateMode && race.status === "upcoming") {
      claimRaceSlot(race.id, currentVehicle);
      const roster = injectPlayerIntoRoster(
        race.roster,
        currentVehicle,
        playerProfile?.username || "You"
      );
      raceEvent = { ...race, roster };
    }
    onStartRace({
      mode: track.mode,
      trackId: track.id,
      weather,
      aiGridSize: raceEvent.roster.length,
      raceEvent,
      spectateMode
    });
  };

  const togglePrioritySlot = (race: TrackRaceEvent) => {
    if (race.status === "live") {
      setSlotNotice(`${race.title} is already underway. You can watch this heat or join the next one.`);
      return;
    }
    if (race.roster.some((racer) => racer.isPlayer)) {
      releaseRaceSlot(race.id);
      setSlotNotice(`Released your grid slot for ${race.title}.`);
    } else {
      const result = claimRaceSlot(race.id, currentVehicle);
      setSlotNotice(result.message);
    }
  };

  const renderRaceRow = (race: TrackRaceEvent, showTrack = false) => {
    const isLive = race.status === "live";
    const playerSlots = race.roster.filter((racer) => racer.isPlayer).length;
    const botSlots = race.roster.length - playerSlots;
    const hasSlot = playerSlots > 0;
    const expanded = expandedRaceId === race.id;
    return (
      <article key={race.id} className="rounded-2xl border border-white/10 bg-black/55 overflow-hidden">
        <div className="p-4 flex flex-col xl:flex-row xl:items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-16 h-16 rounded-xl bg-slate-950 border border-white/10 flex flex-col items-center justify-center shrink-0">
              <Clock className={`w-5 h-5 ${isLive ? "text-emerald-400" : "text-amber-300"}`} />
              <span className="text-[10px] font-mono font-bold text-white mt-1">{isLive ? "LIVE" : "OPEN"}</span>
              <span className={`text-[9px] font-mono ${isLive ? "text-emerald-300" : "text-slate-400"}`}>
                {isLive ? `LAP ${race.currentLap}/${race.totalLaps}` : "GRID READY"}
              </span>
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-sm sm:text-base font-black text-white">{race.title}</h3>
                {showTrack && <span className="text-xs text-cyan-300">{TRACK_NAMES_BY_ID[race.trackId] || race.trackId}</span>}
                {isLive && <span className="text-[10px] uppercase font-black text-emerald-300">Live</span>}
              </div>
              <div className="text-xs font-mono text-slate-400 mt-1 flex flex-wrap gap-x-3 gap-y-1">
                <span>{race.totalLaps} laps</span>
                <span>{race.roster.length} drivers</span>
                <span className={hasSlot ? "text-cyan-300" : "text-slate-400"}>
                  {hasSlot ? "Your car is staged" : `${botSlots} AI drivers · Open grid`}
                </span>
              </div>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {!isLive && (
              <button type="button" onClick={() => togglePrioritySlot(race)} className={`px-3 py-2 rounded-xl text-xs font-bold border ${hasSlot ? "bg-cyan-500/20 border-cyan-400 text-cyan-200" : "bg-white/5 border-white/15 text-slate-300"}`}>
                {hasSlot ? <UserCheck className="w-3.5 h-3.5 inline mr-1" /> : <Bot className="w-3.5 h-3.5 inline mr-1" />}
                {hasSlot ? "Slot Claimed" : "Claim Grid Slot"}
              </button>
            )}
            <button type="button" onClick={() => setExpandedRaceId(expanded ? null : race.id)} className="px-3 py-2 rounded-xl text-xs font-bold border border-white/15 bg-white/5 text-slate-200">
              <Users className="w-3.5 h-3.5 inline mr-1" />{expanded ? "Hide Grid" : "View Grid"}
            </button>
            {isLive ? (
              <button type="button" onClick={() => startRace(race, true)} className="px-4 py-2 rounded-xl bg-purple-600 text-white text-xs font-black uppercase">
                <Eye className="w-3.5 h-3.5 inline mr-1" />Watch Live
              </button>
            ) : (
              <button type="button" onClick={() => startRace(race, false)} className="px-4 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-black text-xs font-black uppercase">
                <Play className="w-3.5 h-3.5 inline mr-1" />Race Now
              </button>
            )}
          </div>
        </div>
        {expanded && (
          <div className="border-t border-white/10 p-3 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
            {race.roster.map((racer, index) => (
              <div key={racer.id} className={`rounded-lg border p-2.5 flex items-center gap-2 ${racer.isPlayer ? "border-cyan-400/60 bg-cyan-500/10" : "border-white/10 bg-black/30"}`}>
                <span className="text-[10px] font-mono text-slate-500 w-6">P{index + 1}</span>
                <div className="min-w-0">
                  <div className="text-xs font-bold text-white truncate">{racer.driver}</div>
                  <div className="text-[10px] text-slate-400 truncate">{racer.vehicle.manufacturer} {racer.vehicle.model} · {racer.cpr} CPR</div>
                </div>
              </div>
            ))}
          </div>
        )}
      </article>
    );
  };

  return (
    <div className="space-y-5 py-4" id="race-selection-lobby">
      <section className="relative overflow-hidden rounded-3xl border border-purple-400/25 bg-gradient-to-br from-[#171126] via-[#080b16] to-black p-5 sm:p-7 shadow-2xl shadow-purple-950/20">
        <div className="pointer-events-none absolute -right-12 -top-20 h-64 w-64 rounded-full bg-purple-600/15 blur-3xl" />
        <div className="relative flex flex-col xl:flex-row xl:items-end xl:justify-between gap-5">
          <div className="max-w-2xl">
            <div className="flex items-center gap-2 text-[10px] font-mono font-black uppercase tracking-[.24em] text-purple-300"><Flag className="h-4 w-4" /> Neo-Shinjuku Motorsport · Race Control</div>
            <h1 className="mt-3 text-3xl sm:text-4xl font-black italic uppercase tracking-tight text-white">{viewTab === "campaign" ? "The Underground Championship" : selectedTrackId ? TRACKS.find((track) => track.id === selectedTrackId)?.name : "Choose Your Circuit"}</h1>
            <p className="mt-2 max-w-xl text-sm leading-relaxed text-slate-300">Select a circuit, stage your vehicle, and get on the grid. Every event moves your career forward.</p>
          </div>
          <div className="grid grid-cols-2 gap-2 min-w-[230px]">
            <div className="rounded-2xl border border-emerald-400/20 bg-emerald-400/10 p-3"><span className="block text-[9px] font-mono uppercase tracking-widest text-emerald-300">Live heats</span><strong className="mt-1 block text-2xl font-black text-white tabular-nums">{totalLiveRaces}</strong></div>
            <div className="rounded-2xl border border-white/10 bg-white/5 p-3"><span className="block text-[9px] font-mono uppercase tracking-widest text-slate-400">Open grids</span><strong className="mt-1 block text-2xl font-black text-white tabular-nums">{schedule.length}</strong></div>
          </div>
        </div>
      </section>
      <header className="space-y-4 border-b border-white/10 pb-5">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div>
            <div className="text-xs font-mono text-slate-400 mb-1">
              <span className="text-cyan-300 font-bold">Race Dispatch</span> · <span className="text-emerald-300">{totalLiveRaces} active</span> · {schedule.length} open grids
            </div>
            <h1 className="text-2xl font-black italic text-white uppercase">
              {selectedTrackId ? "Multiplayer Grid" : "Choose a Multiplayer Circuit"}
            </h1>
            <p className="text-xs text-slate-400 mt-1">Career events move your story forward. Race clean, improve your setup, and earn rewards from performance.</p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <div className="text-xs font-mono text-slate-300">
              <span className="text-amber-300 font-bold">{(playerProfile?.credits || 0).toLocaleString()} CR</span>
              <span className="mx-2 text-slate-600">·</span>
              <span>{(playerProfile?.fuel || 0).toLocaleString()} FUEL</span>
            </div>
            <div className="grid grid-cols-2 gap-2 w-full lg:w-auto lg:min-w-[360px]">
              <button type="button" onClick={() => { setViewTab("campaign"); setSelectedTrackId(null); }} className={`min-h-[54px] px-4 py-3 rounded-xl border text-sm font-black uppercase tracking-wide text-left ${viewTab === "campaign" ? "bg-purple-500/20 border-purple-300 text-white" : "border-white/10 bg-black/40 text-slate-300 hover:border-white/25"}`}><Trophy className="w-3.5 h-3.5 inline mr-1" />Campaign</button>
              <button type="button" onClick={() => setViewTab("multiplayer")} className={`min-h-[54px] px-4 py-3 rounded-xl border text-sm font-black uppercase tracking-wide text-left ${viewTab === "multiplayer" ? "bg-cyan-400 text-slate-950 border-cyan-200" : "border-white/10 bg-black/40 text-slate-300 hover:border-white/25"}`}><Users className="w-4 h-4 inline mr-2" />Multiplayer Races</button>

            </div>
          </div>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3 text-xs font-mono text-slate-300 border-t border-white/10 pt-3">
          <div>Active rig: <strong className="text-white">#{currentVehicle.tokenId} {currentVehicle.manufacturer} {currentVehicle.model}</strong> <span className="text-cyan-300">({currentVehicle.totalCPR} CPR)</span></div>
          <div className="flex items-center gap-1.5">
            <button type="button" onClick={() => setWeather("night")} className={`p-2 rounded-lg ${weather === "night" ? "bg-white/15 text-white" : "text-slate-500"}`} title="Night conditions"><Sun className="w-4 h-4" /></button>
            <button type="button" onClick={() => setWeather("rain")} className={`p-2 rounded-lg ${weather === "rain" ? "bg-white/15 text-white" : "text-slate-500"}`} title="Rain conditions"><CloudRain className="w-4 h-4" /></button>
            <button type="button" onClick={() => setWeather("fog")} className={`p-2 rounded-lg ${weather === "fog" ? "bg-white/15 text-white" : "text-slate-500"}`} title="Fog conditions"><CloudFog className="w-4 h-4" /></button>
          </div>
        </div>
        {slotNotice && <div className="p-3 rounded-xl bg-cyan-950/50 border border-cyan-500/40 text-xs text-cyan-100 flex items-center justify-between gap-2"><span>{slotNotice}</span><button type="button" onClick={() => setSlotNotice(null)}><X className="w-4 h-4" /></button></div>}
      </header>

      <section className="rounded-2xl border border-cyan-400/25 bg-gradient-to-r from-cyan-950/45 via-slate-950 to-slate-950 p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="max-w-2xl">
          <div className="text-[10px] font-mono font-black tracking-[.22em] uppercase text-cyan-300">The Underground · Career Racing</div>
          <h2 className="mt-1 text-lg font-black text-white">Every race moves your career forward.</h2>
          <p className="mt-1 text-xs leading-relaxed text-slate-300">Follow chapter objectives, take on featured rivals, and use race results to build credits, XP, and your reputation. No wagers or entry stakes.</p>
        </div>
        <div className="flex flex-wrap gap-2 shrink-0">
          <button type="button" onClick={() => setActiveTab("career")} className="px-4 py-2.5 rounded-xl bg-cyan-500 text-black text-xs font-black uppercase hover:bg-cyan-400">Continue Career</button>
          <button type="button" onClick={() => { setViewTab("multiplayer"); setSelectedTrackId(null); }} className="px-4 py-2.5 rounded-xl border border-white/15 bg-white/5 text-white text-xs font-bold uppercase hover:bg-white/10">Multiplayer Races</button>
        </div>
      </section>

      {viewTab === "campaign" && (
        <section className="space-y-5" id="underground-campaign">
          <div className="rounded-3xl border border-purple-400/25 bg-gradient-to-br from-[#1b1230] via-[#0b1020] to-black p-5 sm:p-7">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
              <div className="max-w-2xl">
                <div className="flex items-center gap-2 text-[10px] font-mono font-black uppercase tracking-[.24em] text-purple-300"><Crown className="w-4 h-4" /> Professional career series</div>
                <h2 className="mt-2 text-3xl sm:text-4xl font-black italic uppercase text-white">Road to the Crown</h2>
                <p className="mt-2 text-sm leading-relaxed text-slate-300">Start as an unknown driver, earn your place in the regional field, settle rivalries, and challenge the reigning champion across four circuits.</p>
              </div>
              <div className="rounded-2xl border border-white/10 bg-black/35 p-4 min-w-[150px]">
                <div className="text-[10px] uppercase tracking-widest text-slate-400">Career races</div>
                <div className="text-3xl font-black text-white tabular-nums">{careerRaceCount}<span className="text-sm text-slate-500"> / 6</span></div>
                <div className="mt-2 h-1.5 rounded-full bg-white/10 overflow-hidden"><div className="h-full bg-purple-400" style={{ width: `${Math.min(100, careerRaceCount / 6 * 100)}%` }} /></div>
              </div>
            </div>
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {CAMPAIGN.map((chapter, index) => {
              const unlocked = careerRaceCount >= chapter.unlockAt && (chapter.requiredPosition === null || (careerBestFinish !== null && careerBestFinish <= chapter.requiredPosition));
              const completed = index < CAMPAIGN.length - 1 && careerRaceCount >= CAMPAIGN[index + 1].unlockAt && (CAMPAIGN[index + 1].requiredPosition === null || (careerBestFinish !== null && careerBestFinish <= CAMPAIGN[index + 1].requiredPosition));
              const track = TRACKS.find((item) => item.id === chapter.trackId)!;
              return (
                <article key={chapter.id} className={`overflow-hidden rounded-2xl border ${unlocked ? "border-purple-400/30 bg-black/55" : "border-white/10 bg-black/35 opacity-75"}`}>
                  <div className="relative h-40 bg-slate-900">
                    <img src={chapter.image} alt={track.name} className="h-full w-full object-cover" />
                    <div className="absolute inset-0 bg-gradient-to-t from-black via-black/25 to-transparent" />
                    <div className="absolute left-4 right-4 bottom-3 flex items-end justify-between gap-2">
                      <div><div className="text-[10px] font-mono font-bold uppercase tracking-widest text-purple-200">Round {index + 1} · {chapter.subtitle}</div><h3 className="text-xl font-black uppercase text-white">{chapter.title}</h3></div>
                      <span className={`rounded-lg px-2.5 py-1 text-[10px] font-black uppercase ${completed ? "bg-emerald-400/20 text-emerald-200" : unlocked ? "bg-purple-400/20 text-purple-100" : "bg-black/60 text-slate-300"}`}>{completed ? <><CheckCircle2 className="inline w-3 h-3 mr-1" />Qualified</> : unlocked ? "Available" : <><Lock className="inline w-3 h-3 mr-1" />Locked</>}</span>
                    </div>
                  </div>
                  <div className="p-4 space-y-3">
                    <p className="text-xs leading-relaxed text-slate-300">{chapter.story}</p>
                    <div className="grid grid-cols-2 gap-2 text-[10px] font-mono">
                      <div className="rounded-lg bg-white/[.04] p-2"><span className="block text-slate-500 uppercase">Circuit</span><span className="mt-1 block text-white font-bold">{track.name}</span></div>
                      <div className="rounded-lg bg-white/[.04] p-2"><span className="block text-slate-500 uppercase">Featured rival</span><span className="mt-1 block text-amber-200 font-bold">{chapter.rival}</span></div>
                    </div>
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="text-[10px] text-slate-400">{chapter.objective}<div className="mt-1 text-emerald-300">Chapter reward: {chapter.reward}</div></div>
                      <button type="button" disabled={!unlocked} onClick={() => onStartRace({ mode: track.mode, trackId: track.id, weather, aiGridSize: 10, rivalName: chapter.rival })} className="shrink-0 rounded-xl bg-purple-500 hover:bg-purple-400 disabled:bg-white/10 disabled:text-slate-500 px-4 py-2.5 text-xs font-black uppercase text-white disabled:cursor-not-allowed"><Play className="inline w-3.5 h-3.5 mr-1" />{unlocked ? "Enter championship" : careerRaceCount < chapter.unlockAt ? `Unlock at ${chapter.unlockAt} races` : `Need top ${chapter.requiredPosition}`}</button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
          <p className="text-[10px] text-slate-500">Campaign access is based on completed race count. Race rewards are issued by the existing race-results system.</p>
        </section>
      )}

      {viewTab === "multiplayer" && !selectedTrackId && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {trackSummaries.map(({ track, liveCount, upcomingCount, playerClaimedCount }) => (
            <button key={track.id} type="button" onClick={() => openTrack(track.id)} className="group rounded-2xl border border-white/10 hover:border-cyan-400/70 bg-black/55 overflow-hidden text-left">
              <div className="relative h-44 bg-slate-900 overflow-hidden">
                <img src={track.imageUrl} alt={track.name} className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform" />
                <div className="absolute inset-0 bg-gradient-to-t from-black/95 via-black/40 to-transparent" />
                <div className="absolute bottom-3 left-4 right-4">
                  <div className="text-[11px] text-slate-300">{track.difficulty} · {track.location}</div>
                  <h2 className="text-lg font-black text-white uppercase">{track.name}</h2>
                </div>
              </div>
              <div className="p-4 grid grid-cols-3 gap-2 text-center">
                <div><div className="text-lg font-black text-emerald-300">{liveCount}</div><div className="text-[10px] text-slate-500 uppercase">Live</div></div>
                <div><div className="text-lg font-black text-amber-300">{upcomingCount}</div><div className="text-[10px] text-slate-500 uppercase">Open</div></div>
                <div><div className="text-lg font-black text-cyan-300">{playerClaimedCount}</div><div className="text-[10px] text-slate-500 uppercase">Your grids</div></div>
              </div>
            </button>
          ))}
        </div>
      )}

      {viewTab === "multiplayer" && selectedTrackId && (
        <div className="space-y-4">
          <button type="button" onClick={() => setSelectedTrackId(null)} className="text-xs font-bold text-cyan-300 hover:text-white"><ChevronLeft className="w-4 h-4 inline" /> All tracks</button>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex gap-1.5">
              {(["all", "live", "open", "claimed"] as const).map((value) => <button key={value} type="button" onClick={() => setFilter(value)} className={`px-3 py-1.5 rounded-lg text-[10px] font-bold uppercase ${filter === value ? "bg-cyan-500 text-black" : "bg-white/5 text-slate-400"}`}>{value === "claimed" ? "My grids" : value === "open" ? "Open grids" : value}</button>)}
            </div>
            <span className="text-xs text-slate-500">{visibleRaces.length} heats</span>
          </div>
          {visibleRaces.map((race) => renderRaceRow(race))}
          {visibleRaces.length === 0 && <div className="p-8 text-center text-sm text-slate-400">No races match this filter.</div>}
        </div>
      )}

    </div>
  );
}
