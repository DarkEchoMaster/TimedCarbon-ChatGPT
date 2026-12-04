/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Track Hub, Chronological Race List, Slot Availability & Owner Racebook
 * - Initial View: Active & upcoming race counts per track; clicking any track opens its Race List directly.
 * - Track Race List: Chronological active & scheduled timed races with Participate, View, and Bet controls.
 * - Schedule & Slot Availability: All 10 grid slots start filled with Bots; Players take priority when joining/claiming a seat.
 */

import React, { useState, useEffect, useMemo } from "react";
import {
  Flag,
  Users,
  ChevronLeft,
  Play,
  CloudRain,
  Sun,
  CloudFog,
  AlertCircle,
  ArrowRight,
  Coins,
  Eye,
  Ticket,
  CheckCircle2,
  Clock,
  CalendarClock,
  Bot,
  UserCheck,
  X
} from "lucide-react";
import { RaceRacerLineupItem, TrackRaceEvent, Vehicle } from "../../types";
import { useGame } from "../../context/GameContext";
import {
  injectPlayerIntoRoster,
  calculateRacePoolSplit,
  TRACK_NAMES_BY_ID
} from "../../utils/raceSchedule";
import { engineAudio } from "../../utils/engineAudio";
import Vehicle3DThumbnail from "./Vehicle3DThumbnail";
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
  }
];

const formatCountdown = (totalSeconds: number): string => {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
};

export default function RaceSelectionLobby({
  currentVehicle,
  onStartRace
}: RaceSelectionLobbyProps) {
  const {
    playerProfile,
    activeBets,
    settledBets,
    dailyRaceSchedule,
    timedCarbonBank,
    claimRaceSlot,
    releaseRaceSlot,
    placeRaceBet
  } = useGame();

  // Top-level view mode: Track Hub / Track Race List vs Global Schedule & Slot Availability
  const [viewTab, setViewTab] = useState<"tracks" | "schedule">("tracks");

  // Null = Track Hub overview showing active counts per track; non-null = selected track race list
  const [selectedTrackId, setSelectedTrackId] = useState<string | null>(null);
  const [raceListFilter, setRaceListFilter] = useState<"all" | "live" | "upcoming" | "claimed">("all");
  const [scheduleTrackFilter, setScheduleTrackFilter] = useState<string>("ALL");

  // Race opened for inline Betting & 10-car Grid inspection
  const [betDrawerRaceId, setBetDrawerRaceId] = useState<string | null>(null);
  const [selectedBetRacerId, setSelectedBetRacerId] = useState<string>("");
  const [betCurrency, setBetCurrency] = useState<"CR" | "CRYSTALS" | "FUEL">("CRYSTALS");
  const [betAmount, setBetAmount] = useState<number>(50);
  const [betFeedback, setBetFeedback] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const [slotNotice, setSlotNotice] = useState<string | null>(null);

  const [selectedWeather, setSelectedWeather] = useState<"night" | "rain" | "fog">("night");

  const schedule = dailyRaceSchedule;

  // Summarize live & upcoming race counts and bot/player availability per track
  const trackSummaries = useMemo(() => {
    return TRACKS.map((trk) => {
      const heats = schedule
        .filter((ev) => ev.trackId === trk.id)
        .sort((a, b) => {
          if (a.status !== b.status) return a.status === "live" ? -1 : 1;
          return a.startsInSeconds - b.startsInSeconds;
        });
      const liveHeats = heats.filter((h) => h.status === "live");
      const upcomingHeats = heats.filter((h) => h.status === "upcoming");
      const nextUpcoming = upcomingHeats[0];
      const playerClaimedCount = heats.filter((h) => h.roster.some((r) => r.isPlayer)).length;

      return {
        track: trk,
        heats,
        liveCount: liveHeats.length,
        upcomingCount: upcomingHeats.length,
        nextUpcoming,
        playerClaimedCount
      };
    });
  }, [schedule]);

  const totalLiveRaces = useMemo(
    () => schedule.filter((ev) => ev.status === "live").length,
    [schedule]
  );

  const activeTrackObj = useMemo(
    () => TRACKS.find((t) => t.id === selectedTrackId) || null,
    [selectedTrackId]
  );

  const trackFilteredRaces = useMemo(() => {
    if (!selectedTrackId) return [];
    return schedule
      .filter((ev) => ev.trackId === selectedTrackId)
      .filter((ev) => {
        if (raceListFilter === "live") return ev.status === "live";
        if (raceListFilter === "upcoming") return ev.status === "upcoming";
        if (raceListFilter === "claimed") return ev.roster.some((r) => r.isPlayer);
        return true;
      })
      .sort((a, b) => {
        if (a.status !== b.status) return a.status === "live" ? -1 : 1;
        return a.startsInSeconds - b.startsInSeconds;
      });
  }, [schedule, selectedTrackId, raceListFilter]);

  const chronologicalSchedule = useMemo(() => {
    return schedule
      .filter((ev) => scheduleTrackFilter === "ALL" || ev.trackId === scheduleTrackFilter)
      .filter((ev) => {
        if (raceListFilter === "live") return ev.status === "live";
        if (raceListFilter === "upcoming") return ev.status === "upcoming";
        if (raceListFilter === "claimed") return ev.roster.some((r) => r.isPlayer);
        return true;
      })
      .sort((a, b) => {
        if (a.status !== b.status) return a.status === "live" ? -1 : 1;
        return a.startsInSeconds - b.startsInSeconds;
      });
  }, [schedule, scheduleTrackFilter, raceListFilter]);

  const betDrawerRace = useMemo(
    () => (betDrawerRaceId ? schedule.find((ev) => ev.id === betDrawerRaceId) || null : null),
    [schedule, betDrawerRaceId]
  );

  // Sync default bet racer when opening Bet drawer
  useEffect(() => {
    if (!betDrawerRace) return;
    if (!betDrawerRace.roster.some((r) => r.id === selectedBetRacerId)) {
      const favorite = [...betDrawerRace.roster].sort((a, b) => a.odds - b.odds)[0];
      if (favorite) setSelectedBetRacerId(favorite.id);
    }
  }, [betDrawerRace, selectedBetRacerId]);

  const selectedBetRacer: RaceRacerLineupItem | undefined = betDrawerRace?.roster.find(
    (r) => r.id === selectedBetRacerId
  );

  const handleOpenTrack = (trackId: string) => {
    setSelectedTrackId(trackId);
    setRaceListFilter("all");
    setBetDrawerRaceId(null);
    setBetFeedback(null);
    setSlotNotice(null);
    setViewTab("tracks");
  };

  const handleParticipate = (ev: TrackRaceEvent) => {
    // Ongoing races are locked and can only be watched
    if (ev.status === "live") {
      handleWatchRace(ev);
      return;
    }

    // Player takes priority over bot slot in upcoming schedule & stages on 3D grid
    claimRaceSlot(ev.id, currentVehicle);
    const protectedIds = activeBets.filter((b) => b.raceId === ev.id).map((b) => b.racerId);
    const updatedRoster = injectPlayerIntoRoster(
      ev.roster,
      currentVehicle,
      playerProfile?.username || "You",
      protectedIds
    );
    const trk = TRACKS.find((t) => t.id === ev.trackId) || TRACKS[0];

    onStartRace({
      mode: trk.mode,
      trackId: trk.id,
      weather: selectedWeather,
      aiGridSize: updatedRoster.length,
      raceEvent: { ...ev, roster: updatedRoster },
      spectateMode: false
    });
  };

  const handleWatchRace = (ev: TrackRaceEvent) => {
    const trk = TRACKS.find((t) => t.id === ev.trackId) || TRACKS[0];
    onStartRace({
      mode: trk.mode,
      trackId: trk.id,
      weather: selectedWeather,
      aiGridSize: ev.roster.length,
      raceEvent: ev,
      spectateMode: true
    });
  };

  const handleTogglePrioritySlot = (ev: TrackRaceEvent) => {
    if (ev.status === "live") {
      setSlotNotice(`${ev.title} is already underway — ongoing races are watch-only.`);
      return;
    }
    const hasSlot = ev.roster.some((r) => r.isPlayer);
    if (hasSlot) {
      releaseRaceSlot(ev.id);
      setSlotNotice(`Released priority seat on ${ev.title} — grid slot returned to Bot.`);
    } else {
      const res = claimRaceSlot(ev.id, currentVehicle);
      setSlotNotice(res.message);
    }
  };

  const handleOpenBetDrawer = (ev: TrackRaceEvent) => {
    setBetDrawerRaceId((prev) => (prev === ev.id ? null : ev.id));
    setBetFeedback(null);
  };

  const handleSelectCurrency = (cur: "CR" | "CRYSTALS" | "FUEL") => {
    setBetCurrency(cur);
    setBetAmount(cur === "CR" ? 1000 : cur === "CRYSTALS" ? 50 : 50);
    setBetFeedback(null);
  };

  const handlePlaceBet = () => {
    if (!betDrawerRace || !selectedBetRacer) return;
    const trkName = TRACK_NAMES_BY_ID[betDrawerRace.trackId] || betDrawerRace.trackId;
    const res = placeRaceBet({
      raceId: betDrawerRace.id,
      trackId: betDrawerRace.trackId,
      trackName: trkName,
      racerId: selectedBetRacer.id,
      racerDriver: selectedBetRacer.driver,
      racerColor: selectedBetRacer.color,
      currency: betCurrency,
      amount: betAmount,
      odds: selectedBetRacer.odds,
      vehicleTokenId: selectedBetRacer.tokenId ?? selectedBetRacer.vehicle?.tokenId,
      vehicleOwner: selectedBetRacer.ownerAddress
    });
    if (res.success) {
      engineAudio.playBetPlacedChime();
    }
    setBetFeedback({
      type: res.success ? "success" : "error",
      text: res.message
    });
  };

  const renderSlotStats = (ev: TrackRaceEvent) => {
    const playerSlots = ev.roster.filter((r) => r.isPlayer).length;
    const botSlots = ev.roster.length - playerSlots;
    const maxSlots = ev.maxSlots || 10;
    return { playerSlots, botSlots, maxSlots };
  };

  const renderRaceRow = (ev: TrackRaceEvent, showTrackName = false) => {
    const isLive = ev.status === "live";
    const split = calculateRacePoolSplit(ev.poolCredits, ev.poolCrystals || 0, ev.roster.length);
    const { playerSlots, botSlots, maxSlots } = renderSlotStats(ev);
    const hasPlayerSlot = playerSlots > 0;
    const isBetOpen = betDrawerRaceId === ev.id;
    const myBetCount = activeBets.filter((b) => b.raceId === ev.id).length;

    return (
      <div
        key={ev.id}
        className={`rounded-2xl border transition-colors ${
          isBetOpen
            ? "border-amber-400/70 bg-black/70"
            : isLive
            ? "border-emerald-500/35 bg-black/50 hover:border-emerald-400/60"
            : "border-white/10 bg-black/45 hover:border-white/25"
        }`}
      >
        <div className="p-4 flex flex-col xl:flex-row xl:items-center justify-between gap-4">
          {/* Left: Scheduled Clock Time + Live/Upcoming Status */}
          <div className="flex items-start sm:items-center gap-4 min-w-0 flex-1">
            <div className="w-28 shrink-0 font-mono tabular-nums">
              <div className="text-sm font-black text-white flex items-center gap-1.5">
                <Clock className={`w-3.5 h-3.5 ${isLive ? "text-emerald-400" : "text-amber-300"}`} />
                <span>{ev.scheduledTimeLabel || "Now"}</span>
              </div>
              <div
                className={`text-[11px] font-bold mt-0.5 ${
                  isLive ? "text-emerald-400" : "text-slate-400"
                }`}
              >
                {isLive
                  ? `LIVE · Lap ${ev.currentLap}/${ev.totalLaps}`
                  : `In ${formatCountdown(ev.startsInSeconds)}`}
              </div>
            </div>

            {/* Middle: Race Title, Track Name, Prize Pool */}
            <div className="min-w-0 flex-1 space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-sm sm:text-base font-black text-white truncate">
                  {ev.title}
                </h3>
                {showTrackName && (
                  <span className="text-xs font-mono text-cyan-300 font-semibold">
                    · {TRACK_NAMES_BY_ID[ev.trackId] || ev.trackId}
                  </span>
                )}
                {myBetCount > 0 && (
                  <span className="text-xs font-mono text-amber-300 font-bold tabular-nums">
                    · {myBetCount} Ticket{myBetCount > 1 ? "s" : ""}
                  </span>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-mono text-slate-400 tabular-nums">
                <span>{ev.totalLaps} Laps</span>
                <span>·</span>
                <span className="text-emerald-300 font-bold">
                  {split.racerSplitCr.toLocaleString()} CR + {split.racerSplitCrystals.toLocaleString()} CRYS Purse
                </span>
                <span>·</span>
                <span className={hasPlayerSlot ? "text-cyan-300 font-bold" : "text-slate-300"}>
                  {isLive
                    ? hasPlayerSlot
                      ? `${playerSlots} Player · ${botSlots}/${maxSlots} Bots · Racing Now`
                      : `Grid Locked (Ongoing) · ${botSlots}/${maxSlots} Bots`
                    : hasPlayerSlot
                    ? `${playerSlots} Player (Priority) · ${botSlots}/${maxSlots} Bots`
                    : `${botSlots}/${maxSlots} Bots · Player Priority Open`}
                </span>
              </div>
            </div>
          </div>

          {/* Right: Slot Priority Toggle + Participate / Watch Actions */}
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {!isLive && (
              <button
                type="button"
                onClick={() => handleTogglePrioritySlot(ev)}
                title={
                  hasPlayerSlot
                    ? "Release your priority slot back to a Bot"
                    : "Claim a Player Priority slot (replaces a Bot on the 10-car grid)"
                }
                className={`px-3 py-2 rounded-xl text-xs font-mono font-bold border transition-colors flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
                  hasPlayerSlot
                    ? "bg-cyan-500/20 border-cyan-400 text-cyan-200 hover:bg-cyan-500/30"
                    : "bg-white/5 border-white/15 text-slate-300 hover:text-white hover:border-white/30"
                }`}
              >
                {hasPlayerSlot ? (
                  <>
                    <UserCheck className="w-3.5 h-3.5 text-cyan-300" />
                    <span>Slot Claimed</span>
                  </>
                ) : (
                  <>
                    <Bot className="w-3.5 h-3.5 text-slate-400" />
                    <span>Claim Priority</span>
                  </>
                )}
              </button>
            )}

            <button
              type="button"
              onClick={() => handleOpenBetDrawer(ev)}
              className={`px-3.5 py-2 rounded-xl text-xs font-mono font-black uppercase transition-colors flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
                isBetOpen
                  ? "bg-amber-400 text-black"
                  : "bg-amber-500/20 border border-amber-400/50 text-amber-300 hover:bg-amber-400 hover:text-black"
              }`}
            >
              <Ticket className="w-3.5 h-3.5" />
              <span>{isBetOpen ? "Hide Bet" : "Bet"}</span>
            </button>

            {isLive ? (
              <button
                type="button"
                onClick={() => handleWatchRace(ev)}
                className="px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 border border-purple-400/40 text-white text-xs font-mono font-black uppercase transition-colors flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                <Eye className="w-3.5 h-3.5" />
                <span>Watch Live</span>
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => handleWatchRace(ev)}
                  className="px-3.5 py-2 rounded-xl bg-purple-600/35 hover:bg-purple-600 border border-purple-400/30 text-purple-100 hover:text-white text-xs font-mono font-bold uppercase transition-colors flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span>View</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleParticipate(ev)}
                  title={
                    ev.startsInSeconds > 5
                      ? `Join Grid Queue & Wait Until ${ev.scheduledTimeLabel || "Start Time"}`
                      : "Enter Race Now"
                  }
                  className="px-4 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-black text-xs font-mono font-black uppercase transition-colors flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                >
                  <Play className="w-3.5 h-3.5 fill-black" />
                  <span>
                    {ev.startsInSeconds > 5
                      ? `Stage Grid (${formatCountdown(ev.startsInSeconds)})`
                      : "Participate"}
                  </span>
                </button>
              </>
            )}
          </div>
        </div>

        {/* Inline 10-Car Grid & Betting Panel when "Bet" is active for this race */}
        {isBetOpen && betDrawerRace && (
          <div className="border-t border-white/10 p-4 sm:p-5 bg-black/50 rounded-b-2xl space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-white/10">
              <div className="text-xs font-mono text-slate-300">
                <strong className="text-white">10-Car Grid &amp; Wager Slip</strong>
                <span className="mx-2 text-slate-600">·</span>
                <span>Bots fill unoccupied seats; Human players take priority</span>
              </div>
              <button
                type="button"
                onClick={() => setBetDrawerRaceId(null)}
                aria-label="Close betting slip"
                className="p-1.5 rounded-lg bg-white/5 hover:bg-white/15 text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
              {/* Left 7 Cols: 10-Slot Grid (Player Priority vs Bots) */}
              <div className="lg:col-span-7 space-y-1.5 max-h-[380px] overflow-y-auto pr-1">
                {betDrawerRace.roster.map((racer, idx) => {
                  const isPicked = selectedBetRacerId === racer.id;
                  const tokenNum = racer.tokenId ?? racer.vehicle?.tokenId;
                  const isHuman = Boolean(racer.isPlayer);
                  return (
                    <div
                      key={racer.id}
                      onClick={() => {
                        setSelectedBetRacerId(racer.id);
                        setBetFeedback(null);
                      }}
                      className={`p-2.5 rounded-xl border flex items-center justify-between gap-2.5 cursor-pointer transition-colors font-mono ${
                        isPicked
                          ? "bg-amber-500/15 border-amber-400"
                          : isHuman
                          ? "bg-cyan-500/15 border-cyan-400/60"
                          : "bg-black/40 border-white/10 hover:border-white/25"
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="w-6 text-xs font-black text-slate-400 text-center shrink-0 tabular-nums">
                          P{idx + 1}
                        </span>
                        <div className="w-14 h-8 rounded-md bg-slate-950 border border-white/10 overflow-hidden shrink-0 hidden sm:block">
                          <Vehicle3DThumbnail
                            vehicle={racer.vehicle}
                            width={110}
                            height={64}
                            className="w-full h-full"
                          />
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 text-xs flex-wrap">
                            <span className="font-black text-white truncate">{racer.driver}</span>
                            {tokenNum !== undefined && (
                              <span className="text-slate-400 text-[11px] tabular-nums">#{tokenNum}</span>
                            )}
                            <span
                              className={`text-[10px] font-bold uppercase ${
                                isHuman ? "text-cyan-300" : "text-slate-500"
                              }`}
                            >
                              · {isHuman ? "Player Priority" : "Bot"}
                            </span>
                          </div>
                          <div className="text-[11px] text-slate-400 truncate tabular-nums">
                            {racer.vehicle.manufacturer} {racer.vehicle.model} · {racer.cpr} CPR ·{" "}
                            {racer.winChancePct}% Est.
                          </div>
                        </div>
                      </div>

                      <span
                        className={`px-2.5 py-1 rounded-lg text-xs font-black tabular-nums shrink-0 ${
                          isPicked ? "bg-amber-400 text-black" : "bg-white/10 text-amber-300"
                        }`}
                      >
                        {racer.odds.toFixed(2)}x
                      </span>
                    </div>
                  );
                })}
              </div>

              {/* Right 5 Cols: Racebook Slip */}
              <div className="lg:col-span-5 rounded-xl border border-white/10 bg-black/50 p-4 space-y-3.5 font-mono">
                <div className="flex items-center justify-between border-b border-white/10 pb-2">
                  <span className="text-xs font-black text-amber-300 uppercase flex items-center gap-1.5">
                    <Coins className="w-4 h-4" />
                    <span>Racebook Slip</span>
                  </span>
                  <span className="text-[11px] text-slate-400">10% Bank · 90% Racers</span>
                </div>

                {selectedBetRacer && (
                  <div className="flex items-center justify-between gap-2 pb-2 border-b border-white/10">
                    <div className="min-w-0">
                      <div className="text-xs font-black text-white truncate">
                        {selectedBetRacer.driver}
                      </div>
                      <div className="text-[11px] text-slate-400 truncate">
                        {selectedBetRacer.vehicle.manufacturer} {selectedBetRacer.vehicle.model}
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <div className="text-[10px] text-slate-400">Odds</div>
                      <div className="text-sm font-black text-amber-400 tabular-nums">
                        {selectedBetRacer.odds.toFixed(2)}x
                      </div>
                    </div>
                  </div>
                )}

                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs text-slate-400 font-bold">Currency</span>
                  <div className="flex items-center gap-1 bg-black/60 p-1 rounded-lg border border-white/10">
                    {(["CR", "CRYSTALS", "FUEL"] as const).map((cur) => (
                      <button
                        key={cur}
                        type="button"
                        onClick={() => handleSelectCurrency(cur)}
                        className={`px-2.5 py-1 rounded text-xs font-black cursor-pointer ${
                          betCurrency === cur
                            ? cur === "CR"
                              ? "bg-amber-400 text-black"
                              : cur === "CRYSTALS"
                              ? "bg-cyan-400 text-black"
                              : "bg-purple-500 text-white"
                            : "text-slate-400 hover:text-white"
                        }`}
                      >
                        {cur === "CRYSTALS" ? "CRYS" : cur}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-4 gap-1.5">
                  {(betCurrency === "CR"
                    ? [500, 1000, 2500, 5000]
                    : betCurrency === "CRYSTALS"
                    ? [25, 50, 100, 250]
                    : [25, 50, 100, 250]
                  ).map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setBetAmount(preset)}
                      className={`py-1.5 rounded-lg text-xs font-bold border transition-colors cursor-pointer tabular-nums ${
                        betAmount === preset
                          ? "bg-amber-500/20 border-amber-400 text-amber-300"
                          : "bg-white/5 border-white/10 text-slate-300 hover:border-white/30"
                      }`}
                    >
                      {preset.toLocaleString()}
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    min={betCurrency === "CRYSTALS" ? 5 : 10}
                    step={betCurrency === "CRYSTALS" ? 5 : 50}
                    value={betAmount}
                    onChange={(e) => {
                      const raw = Number(e.target.value) || 0;
                      setBetAmount(
                        betCurrency === "CRYSTALS"
                          ? Math.max(5, Math.floor(raw))
                          : Math.max(1, Math.floor(raw))
                      );
                    }}
                    className="w-full bg-black/60 border border-white/15 rounded-lg px-3 py-2 text-xs text-white font-bold focus:outline-none focus:border-amber-400 tabular-nums"
                  />
                  <span className="text-xs font-bold text-slate-400 shrink-0">
                    {betCurrency === "CRYSTALS" ? "CRYS" : betCurrency}
                  </span>
                </div>

                {selectedBetRacer && (
                  <div className="grid grid-cols-3 gap-2 py-2 border-y border-white/10 text-center tabular-nums">
                    <div>
                      <div className="text-[10px] text-amber-400 font-bold">1st Win</div>
                      <div className="text-xs font-black text-white mt-0.5">
                        {Math.round(betAmount * selectedBetRacer.odds).toLocaleString()}{" "}
                        {betCurrency === "CRYSTALS" ? "CRYS" : betCurrency}
                      </div>
                    </div>
                    <div>
                      <div className="text-[10px] text-slate-400 font-bold">2nd Place</div>
                      <div className="text-xs font-black text-cyan-300 mt-0.5">
                        {Math.max(
                          Math.round(betAmount * 1.1),
                          Math.round(betAmount * selectedBetRacer.odds * 0.55)
                        ).toLocaleString()}{" "}
                        {betCurrency === "CRYSTALS" ? "CRYS" : betCurrency}
                      </div>
                    </div>
                    <div>
                      <div className="text-[10px] text-slate-400 font-bold">3rd Show</div>
                      <div className="text-xs font-black text-emerald-300 mt-0.5">
                        {Math.max(
                          Math.round(betAmount * 0.75),
                          Math.round(betAmount * selectedBetRacer.odds * 0.3)
                        ).toLocaleString()}{" "}
                        {betCurrency === "CRYSTALS" ? "CRYS" : betCurrency}
                      </div>
                    </div>
                  </div>
                )}

                <button
                  type="button"
                  onClick={handlePlaceBet}
                  disabled={!selectedBetRacer}
                  className="w-full py-2.5 px-4 rounded-xl bg-amber-400 hover:bg-amber-300 text-black font-black text-xs uppercase tracking-wider flex items-center justify-center gap-2 cursor-pointer transition-colors"
                >
                  <Ticket className="w-4 h-4" />
                  <span>
                    Lock {Math.round(betAmount).toLocaleString()}{" "}
                    {betCurrency === "CRYSTALS" ? "CRYS" : betCurrency} Wager
                  </span>
                </button>

                {betFeedback && (
                  <div
                    className={`p-2.5 rounded-lg text-xs font-bold border flex items-center gap-2 ${
                      betFeedback.type === "success"
                        ? "bg-emerald-950/50 border-emerald-500/40 text-emerald-300"
                        : "bg-rose-950/50 border-rose-500/40 text-rose-300"
                    }`}
                  >
                    {betFeedback.type === "success" ? (
                      <CheckCircle2 className="w-4 h-4 shrink-0" />
                    ) : (
                      <AlertCircle className="w-4 h-4 shrink-0" />
                    )}
                    <span>{betFeedback.text}</span>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-6 py-4" id="race-selection-lobby">
      {/* Top Dispatch Header */}
      <div className="space-y-4 border-b border-white/10 pb-5">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div>
            <div className="text-xs font-mono text-slate-400 tabular-nums mb-1">
              <span className="text-cyan-400 font-bold">Race Dispatch</span>
              <span className="mx-2">·</span>
              <span className="text-emerald-300 font-semibold">{totalLiveRaces} Active Races Now</span>
              <span className="mx-2">·</span>
              <span>{schedule.length} Scheduled Today</span>
            </div>
            <h1 className="text-2xl font-black italic text-white uppercase tracking-wider">
              {viewTab === "schedule"
                ? "Schedule & Slot Availability"
                : activeTrackObj
                ? activeTrackObj.name
                : "Select a Track"}
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="font-mono text-xs tabular-nums">
              <span className="text-amber-300 font-bold">
                {(playerProfile?.credits || 0).toLocaleString()} CR
              </span>
              <span className="text-slate-600 mx-2">·</span>
              <span className="text-cyan-300 font-bold">
                {Math.round(playerProfile?.crystalBalance || 0).toLocaleString()} CRYSTALS
              </span>
              <span className="text-slate-600 mx-2">·</span>
              <span className="text-cyan-300 font-bold">
                {(playerProfile?.fuel || 0).toLocaleString()} FUEL
              </span>
            </div>

            <div className="flex items-center gap-1 bg-black/50 border border-white/10 p-1 rounded-xl shrink-0">
              <button
                type="button"
                onClick={() => setViewTab("tracks")}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                  viewTab === "tracks"
                    ? "bg-cyan-500 text-black font-black"
                    : "text-slate-400 hover:text-white"
                }`}
              >
                Tracks ({TRACKS.length})
              </button>
              <button
                type="button"
                onClick={() => {
                  setViewTab("schedule");
                  setBetDrawerRaceId(null);
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer whitespace-nowrap flex items-center gap-1.5 ${
                  viewTab === "schedule"
                    ? "bg-amber-400 text-black font-black"
                    : "text-slate-400 hover:text-white"
                }`}
              >
                <CalendarClock className="w-3.5 h-3.5" />
                <span>Schedule &amp; Slots</span>
              </button>
            </div>
          </div>
        </div>

        {/* Concise Context & Priority Rule Strip */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-white/10 text-xs font-mono text-slate-300 tabular-nums">
          <div>
            Active Rig:{" "}
            <strong className="text-white">
              #{currentVehicle.tokenId} {currentVehicle.manufacturer} {currentVehicle.model}
            </strong>{" "}
            <span className="text-cyan-300">({currentVehicle.totalCPR} CPR)</span>
          </div>
          <div className="text-slate-400">
            All grids run 10 Bots by default · Players take priority when claiming a slot · Bank Vault{" "}
            <span className="text-amber-300 font-bold">
              {timedCarbonBank.totalCredits.toLocaleString()} CR / {Math.round(timedCarbonBank.totalCrystals || 0).toLocaleString()} CRYS
            </span>
          </div>
        </div>

        {slotNotice && (
          <div className="p-2.5 rounded-xl bg-cyan-950/50 border border-cyan-500/40 text-xs font-mono text-cyan-200 flex items-center justify-between gap-2">
            <span>{slotNotice}</span>
            <button
              type="button"
              onClick={() => setSlotNotice(null)}
              className="text-cyan-400 hover:text-white cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </div>

      {/* ================================================================== */}
      {/* VIEW 1: TRACK HUB — ACTIVE RACE COUNTS PER TRACK                   */}
      {/* ================================================================== */}
      {viewTab === "tracks" && !selectedTrackId && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {trackSummaries.map(({ track, liveCount, upcomingCount, nextUpcoming, playerClaimedCount }) => (
            <button
              key={track.id}
              type="button"
              onClick={() => handleOpenTrack(track.id)}
              className="group rounded-2xl border border-white/10 hover:border-cyan-400/70 bg-black/55 overflow-hidden text-left transition-colors flex flex-col justify-between cursor-pointer"
            >
              {/* Track Photo Hero */}
              <div className="relative h-44 bg-slate-900 overflow-hidden w-full">
                <img
                  src={track.imageUrl}
                  alt={track.name}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-300"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/95 via-black/45 to-transparent" />
                <div className="absolute bottom-3 left-4 right-4">
                  <div className="text-[11px] font-mono text-slate-300">
                    {track.difficulty} · {track.location}
                  </div>
                  <h2 className="text-lg font-black text-white uppercase mt-0.5">{track.name}</h2>
                </div>
              </div>

              {/* Active Count & Upcoming Schedule Info */}
              <div className="p-4 space-y-3.5 w-full">
                <div className="grid grid-cols-2 gap-3 font-mono tabular-nums border-b border-white/10 pb-3">
                  <div>
                    <div className="text-[10px] text-slate-400 uppercase">Currently Active</div>
                    <div
                      className={`text-lg font-black mt-0.5 ${
                        liveCount > 0 ? "text-emerald-400" : "text-slate-400"
                      }`}
                    >
                      {liveCount} {liveCount === 1 ? "Race" : "Races"}
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] text-slate-400 uppercase">Next Scheduled</div>
                    <div className="text-sm font-bold text-amber-300 mt-1">
                      {nextUpcoming
                        ? `${nextUpcoming.scheduledTimeLabel} (${formatCountdown(nextUpcoming.startsInSeconds)})`
                        : `${upcomingCount} Queued`}
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between text-xs font-mono text-slate-400 tabular-nums">
                  <span>
                    {track.length} · {track.widthLanes}
                  </span>
                  <span className="text-slate-300">
                    {upcomingCount} Upcoming{playerClaimedCount > 0 ? ` · ${playerClaimedCount} Joined` : ""}
                  </span>
                </div>

                <div className="pt-1 flex items-center justify-between text-xs font-mono font-black text-cyan-400 group-hover:text-cyan-300 uppercase tracking-wider">
                  <span>Open Race List &amp; Slots</span>
                  <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
                </div>
              </div>
            </button>
          ))}
        </div>
      )}

      {/* ================================================================== */}
      {/* VIEW 2: SELECTED TRACK RACE LIST (PARTICIPATE / VIEW / BET)        */}
      {/* ================================================================== */}
      {viewTab === "tracks" && activeTrackObj && (
        <div className="space-y-4">
          {/* Track Sub-Header + Filter + Weather */}
          <div className="rounded-2xl border border-white/10 bg-black/50 p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <button
                type="button"
                onClick={() => {
                  setSelectedTrackId(null);
                  setBetDrawerRaceId(null);
                }}
                className="px-3 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-mono font-bold text-white flex items-center gap-1.5 cursor-pointer shrink-0 whitespace-nowrap"
              >
                <ChevronLeft className="w-4 h-4" />
                <span>All Tracks</span>
              </button>

              <div className="w-20 h-12 rounded-lg overflow-hidden bg-slate-900 shrink-0 hidden sm:block">
                <img
                  src={activeTrackObj.imageUrl}
                  alt={activeTrackObj.name}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>

              <div className="min-w-0 font-mono">
                <div className="text-xs font-bold text-white truncate">{activeTrackObj.location}</div>
                <div className="text-[11px] text-slate-400 truncate tabular-nums">
                  {activeTrackObj.length} · {activeTrackObj.widthLanes} · Record {activeTrackObj.record}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              {/* Filter Tabs */}
              <div className="flex items-center gap-1 bg-black/60 border border-white/10 p-1 rounded-xl font-mono text-xs">
                {(
                  [
                    { id: "all", label: "All Timed" },
                    { id: "live", label: "Active Now" },
                    { id: "upcoming", label: "Upcoming" },
                    { id: "claimed", label: "My Slots" }
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setRaceListFilter(tab.id)}
                    className={`px-2.5 py-1 rounded-lg font-bold cursor-pointer whitespace-nowrap transition-colors ${
                      raceListFilter === tab.id
                        ? "bg-cyan-500 text-black"
                        : "text-slate-400 hover:text-white"
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              {/* Track Weather Picker */}
              <div className="flex items-center gap-1 bg-black/60 border border-white/10 p-1 rounded-xl font-mono text-xs">
                <button
                  type="button"
                  onClick={() => setSelectedWeather("night")}
                  className={`px-2 py-1 rounded-lg flex items-center gap-1 cursor-pointer ${
                    selectedWeather === "night" ? "bg-purple-600 text-white" : "text-slate-400 hover:text-white"
                  }`}
                >
                  <Sun className="w-3 h-3" />
                  <span>Night</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedWeather("rain")}
                  className={`px-2 py-1 rounded-lg flex items-center gap-1 cursor-pointer ${
                    selectedWeather === "rain" ? "bg-cyan-600 text-white" : "text-slate-400 hover:text-white"
                  }`}
                >
                  <CloudRain className="w-3 h-3" />
                  <span>Rain</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedWeather("fog")}
                  className={`px-2 py-1 rounded-lg flex items-center gap-1 cursor-pointer ${
                    selectedWeather === "fog" ? "bg-amber-600 text-white" : "text-slate-400 hover:text-white"
                  }`}
                >
                  <CloudFog className="w-3 h-3" />
                  <span>Fog</span>
                </button>
              </div>
            </div>
          </div>

          {/* List View of Current & Upcoming Timed Races on Selected Track */}
          <div className="space-y-3">
            {trackFilteredRaces.map((ev) => renderRaceRow(ev, false))}

            {trackFilteredRaces.length === 0 && (
              <div className="rounded-2xl border border-white/10 bg-black/45 p-8 text-center font-mono space-y-2">
                <div className="text-sm font-bold text-white">No races match this filter right now.</div>
                <p className="text-xs text-slate-400">
                  Switch back to All Timed heats on {activeTrackObj.name} to view upcoming start times or claim a priority slot.
                </p>
                <button
                  type="button"
                  onClick={() => setRaceListFilter("all")}
                  className="mt-2 px-4 py-2 rounded-xl bg-cyan-500 text-black font-black text-xs uppercase cursor-pointer"
                >
                  Show All Scheduled Heats
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ================================================================== */}
      {/* VIEW 3: GLOBAL SCHEDULE & BOT/PLAYER SLOT AVAILABILITY             */}
      {/* ================================================================== */}
      {viewTab === "schedule" && (
        <div className="space-y-4">
          <div className="rounded-2xl border border-white/10 bg-black/50 p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5 font-mono text-xs">
              <button
                type="button"
                onClick={() => setScheduleTrackFilter("ALL")}
                className={`px-3 py-1.5 rounded-lg font-bold border cursor-pointer whitespace-nowrap ${
                  scheduleTrackFilter === "ALL"
                    ? "bg-amber-400 border-amber-400 text-black"
                    : "bg-black/40 border-white/10 text-slate-400 hover:text-white"
                }`}
              >
                All Tracks ({schedule.length})
              </button>
              {TRACKS.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setScheduleTrackFilter(t.id)}
                  className={`px-3 py-1.5 rounded-lg font-bold border cursor-pointer whitespace-nowrap ${
                    scheduleTrackFilter === t.id
                      ? "bg-cyan-500 border-cyan-400 text-black"
                      : "bg-black/40 border-white/10 text-slate-400 hover:text-white"
                  }`}
                >
                  {t.name.split(" ")[0]}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1 bg-black/60 border border-white/10 p-1 rounded-xl font-mono text-xs self-start lg:self-auto">
              {(
                [
                  { id: "all", label: "All Times" },
                  { id: "live", label: "Active Now" },
                  { id: "upcoming", label: "Upcoming" },
                  { id: "claimed", label: "Priority Claimed" }
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setRaceListFilter(tab.id)}
                  className={`px-2.5 py-1 rounded-lg font-bold cursor-pointer whitespace-nowrap ${
                    raceListFilter === tab.id
                      ? "bg-white/20 text-white"
                      : "text-slate-400 hover:text-white"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-3">
            {chronologicalSchedule.map((ev) => renderRaceRow(ev, true))}

            {chronologicalSchedule.length === 0 && (
              <div className="rounded-2xl border border-white/10 bg-black/45 p-8 text-center font-mono space-y-2">
                <div className="text-sm font-bold text-white">No scheduled races match the selected filters.</div>
                <button
                  type="button"
                  onClick={() => {
                    setScheduleTrackFilter("ALL");
                    setRaceListFilter("all");
                  }}
                  className="px-4 py-2 rounded-xl bg-amber-400 text-black font-black text-xs uppercase cursor-pointer"
                >
                  Reset Schedule Filters
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
