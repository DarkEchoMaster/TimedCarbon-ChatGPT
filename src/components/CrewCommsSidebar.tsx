/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo, useRef } from "react";
import { useGame } from "../context/GameContext";
import { RACER_CHARACTERS } from "../data/racerAvatars";
import RacerAvatar from "./RacerAvatar";
import {
  Radio,
  Trophy,
  Wrench,
  Users,
  Send,
  Pause,
  Play,
  ArrowUpRight,
  ChevronRight,
  ChevronLeft,
  MessageSquare
} from "lucide-react";

export type CrewCommCategory = "race" | "market" | "crew";

export interface CrewCommEvent {
  id: string;
  racerName: string;
  racerAvatar?: string;
  crewTag: string;
  category: CrewCommCategory;
  message: string;
  createdAtMs: number;
  actionTab?: string;
  actionLabel?: string;
  isPlayerMessage?: boolean;
}

const TRACK_NAMES = [
  "Neon Grand Prix",
  "Neo-Shinjuku Expressway",
  "Sector 4 Drift Circuit",
  "1-Mile Cyber Strip",
  "Harbor Apex Circuit"
];

const CAR_NAMES = [
  "Kestrel 667 GT2",
  "Kranz M4 GT3",
  "Verona SF90 Stradale",
  "Hoshino GT-R Nismo R35",
  "Kaze FR-S Rocket Bunny",
  "Tetsuo Type-R 4-Rotor",
  "Kyber Tachyon Hyperdrive",
  "Echelon RS Prototype",
  "Caliber Thor Supercharger",
  "Bruckner Cyber-9 Boxer Turbo",
  "Acheron Stealth Interceptor",
  "Hellion Pro-Mod 1500",
  "Mercer Heritage Speedster",
  "Bramwell GT",
  "Celeris V10 Atelier"
];

const MARKET_PART_LISTINGS = [
  { rarity: "Rare", part: "Twin-Scroll Engine Block", price: "500 Credits" },
  { rarity: "Epic", part: "Kestrel Swan-Neck GT3 Wing", price: "1,450 Credits" },
  { rarity: "Rare", part: "Carbon Ceramic Brake Kit", price: "750 Credits" },
  { rarity: "Legendary", part: "Tetsuo 26B Quad-Rotor Core", price: "3,200 Credits" },
  { rarity: "Rare", part: "Forged Magnesium Suspension", price: "620 Credits" },
  { rarity: "Epic", part: "Vettori Titanium Exhaust Manifold", price: "1,850 Credits" },
  { rarity: "Rare", part: "Semi-Slick Drag Compound Tires", price: "500 Credits" }
];

const CREW_CHAT_LINES = [
  "Anyone lining up for the 1-Mile Cyber Strip heat next?",
  "Just tuned suspension camber for Sector 4 hairpins.",
  "Drop by the Trading Hub if you need twin-turbo internals.",
  "Our crew rep lead just jumped 1,200 points on Harbor Apex.",
  "Testing a fresh Kestrel GT2 setup on the dyno right now.",
  "Watch Turn 3 braking marker in wet conditions tonight."
];

const CREW_TAGS = ["AVG", "SDM", "NOL", "NRD", "SYN"];

function pickRandom<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function buildSimulatedEvent(offsetMs = 0): CrewCommEvent {
  const racer = pickRandom(RACER_CHARACTERS);
  const crewTag = pickRandom(CREW_TAGS);
  const roll = Math.random();
  const id = `comm-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

  if (roll < 0.4) {
    const track = pickRandom(TRACK_NAMES);
    const car = pickRandom(CAR_NAMES);
    const lapTime = (41.2 + Math.random() * 14.5).toFixed(2);
    return {
      id,
      racerName: `${racer.code} ${racer.name}`,
      racerAvatar: racer.avatarFile,
      crewTag,
      category: "race",
      message: `${racer.code} ${racer.name} just won the ${track} in a ${car} (${lapTime}s).`,
      createdAtMs: Date.now() - offsetMs,
      actionTab: "race",
      actionLabel: "Open Track"
    };
  }

  if (roll < 0.75) {
    const listing = pickRandom(MARKET_PART_LISTINGS);
    return {
      id,
      racerName: `${racer.code} ${racer.name}`,
      racerAvatar: racer.avatarFile,
      crewTag,
      category: "market",
      message: `${listing.rarity} ${listing.part.toLowerCase()} listed for ${listing.price}.`,
      createdAtMs: Date.now() - offsetMs,
      actionTab: "marketplace",
      actionLabel: "View Trading"
    };
  }

  return {
    id,
    racerName: `${racer.code} ${racer.name}`,
    racerAvatar: racer.avatarFile,
    crewTag,
    category: "crew",
    message: pickRandom(CREW_CHAT_LINES),
    createdAtMs: Date.now() - offsetMs,
    actionTab: "crews",
    actionLabel: "Crews"
  };
}

function formatRelativeTime(createdAtMs: number, nowMs: number): string {
  const diffSec = Math.max(0, Math.floor((nowMs - createdAtMs) / 1000));
  if (diffSec < 6) return "Just now";
  if (diffSec < 60) return `${diffSec}s ago`;
  const mins = Math.floor(diffSec / 60);
  if (mins < 60) return `${mins}m ago`;
  return `${Math.floor(mins / 60)}h ago`;
}

function createInitialFeed(): CrewCommEvent[] {
  const now = Date.now();
  return [
    {
      id: "comm-seed-1",
      racerName: "01 Nova",
      racerAvatar: "/avatars/01_nova.jpg",
      crewTag: "AVG",
      category: "race",
      message: "01 Nova just won the Neon Grand Prix in a Kestrel 667 GT2 (42.84s).",
      createdAtMs: now - 8000,
      actionTab: "race",
      actionLabel: "Open Track"
    },
    {
      id: "comm-seed-2",
      racerName: "03 Kai",
      racerAvatar: "/avatars/03_kai.jpg",
      crewTag: "NOL",
      category: "market",
      message: "Rare engine part listed for 500 Credits.",
      createdAtMs: now - 24000,
      actionTab: "marketplace",
      actionLabel: "View Trading"
    },
    {
      id: "comm-seed-3",
      racerName: "02 Axel",
      racerAvatar: "/avatars/02_axel.jpg",
      crewTag: "AVG",
      category: "crew",
      message: "Apex Vanguard queuing Sector 4 night heats in 5 minutes.",
      createdAtMs: now - 47000,
      actionTab: "crews",
      actionLabel: "Crews"
    },
    {
      id: "comm-seed-4",
      racerName: "05 Razor",
      racerAvatar: "/avatars/05_razor.jpg",
      crewTag: "SDM",
      category: "race",
      message: "05 Razor clocked 224.6 MPH in a Tetsuo Type-R 4-Rotor on the 1-Mile Cyber Strip.",
      createdAtMs: now - 78000,
      actionTab: "race",
      actionLabel: "Open Track"
    },
    {
      id: "comm-seed-5",
      racerName: "04 Lume",
      racerAvatar: "/avatars/04_lume.jpg",
      crewTag: "SYN",
      category: "market",
      message: "Epic Carbon Ceramic Brake Kit listed for 1,200 Credits.",
      createdAtMs: now - 115000,
      actionTab: "marketplace",
      actionLabel: "View Trading"
    },
    buildSimulatedEvent(155000),
    buildSimulatedEvent(210000)
  ];
}

interface CrewCommsSidebarProps {
  compact?: boolean;
  onCollapseChange?: (collapsed: boolean) => void;
  isCollapsed?: boolean;
}

export default function CrewCommsSidebar({
  compact = false,
  onCollapseChange,
  isCollapsed = false
}: CrewCommsSidebarProps) {
  const { playerProfile, setActiveTab } = useGame();
  const [events, setEvents] = useState<CrewCommEvent[]>(createInitialFeed);
  const [pendingEvents, setPendingEvents] = useState<CrewCommEvent[]>([]);
  const [visibleCount, setVisibleCount] = useState(18);
  const [filter, setFilter] = useState<"all" | CrewCommCategory>("all");
  const [isLive, setIsLive] = useState(true);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [draftMessage, setDraftMessage] = useState("");
  const feedScrollRef = useRef<HTMLDivElement>(null);

  // Tick relative timestamps cleanly every 5 seconds
  useEffect(() => {
    const ticker = setInterval(() => {
      setNowMs(Date.now());
    }, 5000);
    return () => clearInterval(ticker);
  }, []);

  // Push simulated live racer updates every ~5.5 seconds when live.
  // When the user is reading older entries below top, buffer updates cleanly instead of jumping scroll.
  useEffect(() => {
    if (!isLive) return;
    const stream = setInterval(() => {
      const nextEvent = buildSimulatedEvent(0);
      const scrollEl = feedScrollRef.current;
      const isScrolledDown = Boolean(scrollEl && scrollEl.scrollTop >= 12);

      if (isScrolledDown) {
        setPendingEvents((prev) => [nextEvent, ...prev].slice(0, 24));
      } else {
        setEvents((prev) => [nextEvent, ...prev].slice(0, 60));
      }
      setNowMs(Date.now());
    }, 5500);
    return () => clearInterval(stream);
  }, [isLive]);

  const flushPendingEvents = () => {
    if (pendingEvents.length > 0) {
      setEvents((prev) => [...pendingEvents, ...prev].slice(0, 60));
      setPendingEvents([]);
    }
    if (feedScrollRef.current) {
      feedScrollRef.current.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const handleFeedScroll = () => {
    const scrollEl = feedScrollRef.current;
    if (!scrollEl) return;
    if (scrollEl.scrollTop < 12 && pendingEvents.length > 0) {
      setEvents((prev) => [...pendingEvents, ...prev].slice(0, 60));
      setPendingEvents([]);
    }
  };

  const filteredEvents = useMemo(() => {
    if (filter === "all") return events;
    return events.filter((ev) => ev.category === filter);
  }, [events, filter]);

  const visibleEvents = useMemo(
    () => filteredEvents.slice(0, visibleCount),
    [filteredEvents, visibleCount]
  );

  const handleSendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    const text = draftMessage.trim();
    if (!text) return;

    const newMsg: CrewCommEvent = {
      id: `comm-user-${Date.now()}`,
      racerName: playerProfile.username || "You",
      racerAvatar: playerProfile.avatarUrl,
      crewTag: "YOU",
      category: "crew",
      message: text,
      createdAtMs: Date.now(),
      isPlayerMessage: true
    };

    setEvents((prev) => [...pendingEvents, newMsg, ...prev].slice(0, 60));
    setPendingEvents([]);
    setDraftMessage("");
    setNowMs(Date.now());
    if (feedScrollRef.current) {
      feedScrollRef.current.scrollTop = 0;
    }
  };

  if (isCollapsed && onCollapseChange) {
    return (
      <div className="bg-[#070b18]/90 border border-white/10 rounded-2xl p-2 flex flex-col items-center gap-3 shadow-lg">
        <button
          type="button"
          onClick={() => onCollapseChange(false)}
          className="w-10 h-10 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 flex items-center justify-center text-cyan-300 transition-colors cursor-pointer"
          title="Expand Crew Comms Sidebar"
          aria-label="Expand Crew Comms Sidebar"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>
        <div className="flex flex-col items-center gap-1 py-2">
          <Radio className={`w-4 h-4 ${isLive ? "text-cyan-400" : "text-slate-500"}`} />
          <span className="text-[10px] font-mono text-slate-400 tabular-nums">{events.length}</span>
        </div>
      </div>
    );
  }

  return (
    <section
      id="crew-comms-panel"
      aria-label="Crew Comms Live Feed"
      className={`bg-[#070b18]/92 backdrop-blur-md border border-white/10 rounded-2xl flex flex-col overflow-hidden shadow-xl ${
        compact ? "" : "h-full max-h-[calc(100vh-172px)]"
      }`}
    >
      {/* Header */}
      <div className="p-4 border-b border-white/10 flex items-center justify-between gap-2 shrink-0">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <Radio className={`w-4 h-4 shrink-0 ${isLive ? "text-cyan-400" : "text-slate-500"}`} />
            <h2 className="text-sm font-bold tracking-tight text-white truncate">
              Crew Comms
            </h2>
          </div>
          <p className="text-[11px] font-mono text-slate-400 mt-0.5 tabular-nums">
            {isLive ? "Live channel" : "Feed paused"} · {filteredEvents.length} updates
          </p>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            id="crew-comms-live-toggle"
            onClick={() => setIsLive((prev) => !prev)}
            className={`min-h-[34px] px-2.5 py-1 rounded-lg border text-[11px] font-mono font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer ${
              isLive
                ? "bg-cyan-500/15 border-cyan-500/40 text-cyan-300 hover:bg-cyan-500/25"
                : "bg-white/5 border-white/15 text-slate-400 hover:text-white"
            }`}
            title={isLive ? "Pause live feed" : "Resume live feed"}
          >
            {isLive ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
            <span>{isLive ? "Live" : "Paused"}</span>
          </button>

          {onCollapseChange && (
            <button
              type="button"
              onClick={() => onCollapseChange(true)}
              className="min-h-[34px] w-8 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 flex items-center justify-center text-slate-400 hover:text-white transition-colors cursor-pointer"
              title="Collapse Crew Comms"
              aria-label="Collapse Crew Comms"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Category Filter Tabs */}
      <div className="px-3 py-2 border-b border-white/10 bg-black/25 shrink-0">
        <div className="grid grid-cols-4 gap-1 p-1 bg-black/40 rounded-lg border border-white/5">
          {[
            { id: "all" as const, label: "All" },
            { id: "race" as const, label: "Races" },
            { id: "market" as const, label: "Market" },
            { id: "crew" as const, label: "Crew" }
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                setFilter(tab.id);
                setVisibleCount(18);
              }}
              className={`min-h-[30px] px-2 py-1 rounded-md text-[11px] font-mono font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                filter === tab.id
                  ? "bg-white/15 text-white"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Scroll-buffered pending updates notice */}
      {pendingEvents.length > 0 && (
        <button
          type="button"
          onClick={flushPendingEvents}
          className="w-full px-3 py-2 bg-cyan-500/15 hover:bg-cyan-500/25 border-b border-cyan-400/30 text-[11px] font-mono font-bold text-cyan-200 transition-colors cursor-pointer shrink-0 tabular-nums"
        >
          {pendingEvents.length} new {pendingEvents.length === 1 ? "update" : "updates"} · Jump to latest
        </button>
      )}

      {/* Scrollable Live Feed (flat rows with hairline dividers, no nested cards) */}
      <div
        ref={feedScrollRef}
        onScroll={handleFeedScroll}
        className={`flex-1 min-h-0 divide-y divide-white/5 overflow-y-auto overflow-x-hidden overscroll-contain ${
          compact ? "max-h-[280px]" : ""
        }`}
      >
        {filteredEvents.length === 0 ? (
          <div className="p-6 text-center space-y-2">
            <MessageSquare className="w-5 h-5 text-slate-500 mx-auto" />
            <p className="text-xs text-slate-400">No updates in this channel yet.</p>
            <button
              type="button"
              onClick={() => setFilter("all")}
              className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/15 text-xs font-mono text-white cursor-pointer"
            >
              Show All Updates
            </button>
          </div>
        ) : (
          visibleEvents.map((ev) => {
            const CategoryIcon =
              ev.category === "race" ? Trophy : ev.category === "market" ? Wrench : Users;
            const iconColor =
              ev.category === "race"
                ? "text-amber-400"
                : ev.category === "market"
                ? "text-cyan-400"
                : "text-purple-400";
            const categoryText =
              ev.category === "race" ? "Race" : ev.category === "market" ? "Trading" : "Crew";

            return (
              <div
                key={ev.id}
                className="p-3.5 hover:bg-white/[0.03] transition-colors flex items-start gap-2.5"
              >
                <div className="shrink-0 pt-0.5">
                  <RacerAvatar
                    src={ev.racerAvatar}
                    racerName={ev.racerName}
                    size="sm"
                    className="w-7 h-7 rounded-lg"
                  />
                </div>

                <div className="min-w-0 flex-1 space-y-1">
                  {/* Quiet metadata row with · separators (Zero-Pill discipline) */}
                  <div className="flex items-center justify-between gap-2 text-[11px] font-mono text-slate-400">
                    <div className="flex items-center gap-1.5 min-w-0 truncate">
                      <span className={`font-bold truncate ${ev.isPlayerMessage ? "text-cyan-300" : "text-slate-200"}`}>
                        {ev.racerName}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{ev.crewTag}</span>
                    </div>
                    <span className="shrink-0 tabular-nums text-[10px] text-slate-500">
                      {formatRelativeTime(ev.createdAtMs, nowMs)}
                    </span>
                  </div>

                  {/* Event message */}
                  <p className="text-xs text-slate-200 leading-relaxed">
                    {ev.message}
                  </p>

                  {/* Category + optional navigation shortcut */}
                  <div className="flex items-center justify-between gap-2 pt-0.5">
                    <span className="inline-flex items-center gap-1 text-[10px] font-mono text-slate-400">
                      <CategoryIcon className={`w-3 h-3 ${iconColor}`} />
                      <span>{categoryText}</span>
                    </span>

                    {ev.actionTab && ev.actionLabel && (
                      <button
                        type="button"
                        onClick={() => setActiveTab(ev.actionTab!)}
                        className="inline-flex items-center gap-0.5 text-[10px] font-mono font-semibold text-cyan-300 hover:text-cyan-200 transition-colors cursor-pointer whitespace-nowrap"
                      >
                        <span>{ev.actionLabel}</span>
                        <ArrowUpRight className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })
        )}

        {filteredEvents.length > visibleCount && (
          <div className="p-3 text-center">
            <button
              type="button"
              onClick={() => setVisibleCount((prev) => prev + 18)}
              className="w-full py-2 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-[11px] font-mono font-semibold text-slate-300 hover:text-white transition-colors cursor-pointer tabular-nums"
            >
              Load older updates ({filteredEvents.length - visibleCount} more)
            </button>
          </div>
        )}
      </div>

      {/* Broadcast Message Input */}
      <form
        onSubmit={handleSendMessage}
        className="p-3 border-t border-white/10 bg-black/35 flex items-center gap-2 shrink-0"
      >
        <input
          type="text"
          id="crew-comms-input"
          value={draftMessage}
          onChange={(e) => setDraftMessage(e.target.value)}
          placeholder="Message crew channel..."
          maxLength={120}
          aria-label="Send message to Crew Comms"
          className="flex-1 min-w-0 min-h-[38px] bg-black/60 border border-white/15 focus:border-cyan-400 rounded-lg px-3 py-1.5 text-xs text-white placeholder:text-slate-500 focus:outline-none"
        />
        <button
          type="submit"
          id="crew-comms-send-btn"
          disabled={!draftMessage.trim()}
          className="min-h-[38px] px-3 py-1.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 disabled:bg-slate-800 disabled:text-slate-500 text-black font-mono font-bold text-xs flex items-center gap-1 transition-colors shrink-0 cursor-pointer disabled:cursor-not-allowed"
          title="Send message"
        >
          <Send className="w-3.5 h-3.5" />
          <span>Send</span>
        </button>
      </form>
    </section>
  );
}
