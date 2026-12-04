/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo } from "react";
import * as d3 from "d3";
import { 
  Flame, Calendar, Trophy, Zap, ChevronRight, 
  BarChart3, Activity, Clock, ShieldCheck, Flag, Sparkles
} from "lucide-react";
import { useGame } from "../../context/GameContext";
import MobileTabDropdown from "../ui/MobileTabDropdown";

export interface DayActivityData {
  dateObj: Date;
  dateKey: string; // "YYYY-MM-DD"
  displayDate: string; // "Nov 11"
  fullDate: string; // "Wednesday, Nov 11, 2026"
  dayOfWeek: number; // 0 (Sun) to 6 (Sat)
  dayName: string; // "Wed"
  weekIndex: number; // 0 to 5
  raceCount: number; // 0 to ~18
  wins: number;
  losses: number;
  winRate: number;
  xpEarned: number;
  topSpeedMph: number;
  primaryCar: string;
  intensityLevel: 0 | 1 | 2 | 3 | 4; // 0=None, 1=Light, 2=Moderate, 3=Heavy, 4=Apex
}

export default function RaceCalendarHeatmap() {
  const { setActiveTab, playerProfile } = useGame();
  const [selectedMetric, setSelectedMetric] = useState<"races" | "wins" | "xp">("races");
  const [hoveredDay, setHoveredDay] = useState<DayActivityData | null>(null);
  const [selectedDay, setSelectedDay] = useState<DayActivityData | null>(null);

  // Generate 30 days of authentic racing telemetry ending today
  const { days, weeks, stats } = useMemo(() => {
    const today = new Date();
    const dayList: DayActivityData[] = [];
    const dayNames = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
    const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

    // Deterministic realistic activity seeds over 30 days
    const raceSeeds = [
      6, 8, 11, 0, 9, 14, 12,
      7, 10, 13, 16, 5, 0, 8,
      12, 15, 11, 9, 14, 18, 13,
      7, 10, 12, 15, 8, 11, 14, 10, 12
    ];

    const carRoster = [
      "Kestrel 667 GT2",
      "Vettori Spirit Z",
      "Echelon RS Twin-Turbo",
      "Caliber Thor Supercharger",
      "Tetsuo Type-R 4-Rotor",
      "Kyber Tachyon Hyperdrive",
      "Vettori Stradale MK7"
    ];

    // Build day items starting 29 days ago up to today
    for (let i = 29; i >= 0; i--) {
      const d = new Date();
      d.setDate(today.getDate() - i);
      const dayIdx = 29 - i;
      const dayOfWeek = d.getDay();
      const rawRaces = raceSeeds[dayIdx % raceSeeds.length];
      
      const winRatio = 0.55 + ((dayIdx * 7) % 30) / 100;
      const wins = Math.min(rawRaces, Math.round(rawRaces * winRatio));
      const losses = rawRaces - wins;
      const winRate = rawRaces > 0 ? Math.round((wins / rawRaces) * 100) : 0;
      const xp = rawRaces * 280 + wins * 150;
      const speed = rawRaces > 0 ? 200 + ((dayIdx * 11) % 35) : 0;
      const car = carRoster[dayIdx % carRoster.length];

      let intensity: 0 | 1 | 2 | 3 | 4 = 0;
      if (rawRaces === 0) intensity = 0;
      else if (rawRaces <= 4) intensity = 1;
      else if (rawRaces <= 8) intensity = 2;
      else if (rawRaces <= 13) intensity = 3;
      else intensity = 4;

      const dateKey = d.toISOString().split("T")[0];
      const displayDate = `${monthNames[d.getMonth()]} ${String(d.getDate()).padStart(2, "0")}`;
      const fullDate = d.toLocaleDateString("en-US", { weekday: "long", month: "short", day: "numeric", year: "numeric" });

      dayList.push({
        dateObj: d,
        dateKey,
        displayDate,
        fullDate,
        dayOfWeek,
        dayName: dayNames[dayOfWeek],
        weekIndex: 0, // calculated below
        raceCount: rawRaces,
        wins,
        losses,
        winRate,
        xpEarned: xp,
        topSpeedMph: speed,
        primaryCar: car,
        intensityLevel: intensity
      });
    }

    // Group into calendar weeks for D3 grid alignment
    // Calculate weekIndex relative to the start day
    const firstDate = dayList[0].dateObj;
    const startWeekSunday = new Date(firstDate);
    startWeekSunday.setDate(firstDate.getDate() - firstDate.getDay());

    dayList.forEach((item) => {
      const diffTime = item.dateObj.getTime() - startWeekSunday.getTime();
      const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));
      item.weekIndex = Math.floor(diffDays / 7);
    });

    const totalWeeks = Math.max(...dayList.map(d => d.weekIndex)) + 1;
    const weekColumns: (DayActivityData | null)[][] = [];

    for (let w = 0; w < totalWeeks; w++) {
      const col: (DayActivityData | null)[] = new Array(7).fill(null);
      dayList.filter(d => d.weekIndex === w).forEach(item => {
        col[item.dayOfWeek] = item;
      });
      weekColumns.push(col);
    }

    // Overall summary metrics
    const totalRaces = dayList.reduce((acc, d) => acc + d.raceCount, 0);
    const totalWins = dayList.reduce((acc, d) => acc + d.wins, 0);
    const totalLosses = totalRaces - totalWins;
    const totalXp = dayList.reduce((acc, d) => acc + d.xpEarned, 0);
    const activeDaysCount = dayList.filter(d => d.raceCount > 0).length;
    const maxRacesInOneDay = Math.max(...dayList.map(d => d.raceCount));
    const avgDailyRaces = (totalRaces / 30).toFixed(1);

    // Calculate longest consecutive racing streak in last 30 days
    let currentStreak = 0;
    let maxStreak = 0;
    dayList.forEach(d => {
      if (d.raceCount > 0) {
        currentStreak++;
        if (currentStreak > maxStreak) maxStreak = currentStreak;
      } else {
        currentStreak = 0;
      }
    });

    return {
      days: dayList,
      weeks: weekColumns,
      stats: {
        totalRaces,
        totalWins,
        totalLosses,
        totalXp,
        activeDaysCount,
        maxRacesInOneDay,
        avgDailyRaces,
        longestStreak: maxStreak
      }
    };
  }, []);

  // D3 Color Interpolator for activity heat intensity
  // Level 0: Slate Dark, Level 1: Deep Teal, Level 2: Cyber Cyan, Level 3: Neon Purple, Level 4: Blazing Amber
  const getColorForDay = (day: DayActivityData | null) => {
    if (!day || day.raceCount === 0) return "#090d16"; // Empty / Idle

    if (selectedMetric === "races") {
      // D3 sequential interpolate scale from 0 to max races
      const colorScale = d3.scaleThreshold<number, string>()
        .domain([1, 5, 9, 14])
        .range([
          "#083344", // Deep dark teal
          "#0891b2", // Cyan blue
          "#06b6d4", // Electric cyan
          "#a855f7", // Vivid purple
          "#f59e0b"  // Blazing amber apex
        ]);
      return colorScale(day.raceCount);
    } else if (selectedMetric === "wins") {
      const colorScale = d3.scaleThreshold<number, string>()
        .domain([1, 4, 7, 10])
        .range([
          "#064e3b", // Deep emerald
          "#059669", // Emerald
          "#10b981", // Bright green
          "#34d399", // Mint green
          "#facc15"  // Gold victory
        ]);
      return colorScale(day.wins);
    } else {
      // XP scale
      const colorScale = d3.scaleThreshold<number, string>()
        .domain([500, 1500, 2800, 4000])
        .range([
          "#3b0764", // Deep purple
          "#7e22ce", // Purple
          "#a855f7", // Neon purple
          "#ec4899", // Neon pink
          "#f43f5e"  // Crimson fire
        ]);
      return colorScale(day.xpEarned);
    }
  };

  const activeFocus = hoveredDay || selectedDay || days[days.length - 1];

  return (
    <div className="bg-glass rounded-2xl p-5 border border-white/10 space-y-4 relative overflow-hidden shadow-2xl">
      {/* Background ambient lighting */}
      <div className="absolute top-0 right-1/3 w-80 h-80 bg-cyan-600/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-0 left-1/4 w-80 h-80 bg-purple-600/10 rounded-full blur-3xl pointer-events-none" />

      {/* HEADER SECTION */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/5 pb-3">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-purple-600 to-cyan-500 flex items-center justify-center text-white shadow-lg shadow-purple-500/20">
              <Calendar className="w-4 h-4 text-white" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-sm sm:text-base font-black italic tracking-wider text-white uppercase flex items-center gap-2">
                  30-DAY RACE ACTIVITY HEATMAP
                </h3>
                <span className="px-2 py-0.5 rounded-full bg-cyan-500/20 border border-cyan-500/40 text-cyan-300 font-mono font-black text-[9px] uppercase tracking-wider flex items-center gap-1">
                  <Flame className="w-3 h-3 fill-cyan-400 text-cyan-200 animate-pulse" />
                  {stats.activeDaysCount}/30 DAYS ACTIVE ({Math.round((stats.activeDaysCount / 30) * 100)}%)
                </span>
              </div>
              <p className="text-[11px] text-slate-400 font-mono">
                D3.js temporal activity intensity matrix tracking daily race volume, victories, and telemetry consistency.
              </p>
            </div>
          </div>
        </div>

        {/* Metric Selector Tabs */}
        <div className="md:hidden w-full">
          <MobileTabDropdown
            id="mobile-heatmap-metric-select"
            label="Heatmap Metric"
            ariaLabel="Select heatmap metric"
            value={selectedMetric}
            onChange={(val) => setSelectedMetric(val as "races" | "wins" | "xp")}
            accent={selectedMetric === "wins" ? "emerald" : selectedMetric === "xp" ? "purple" : "cyan"}
            options={[
              { value: "races", label: "Race Starts" },
              { value: "wins", label: "Victories" },
              { value: "xp", label: "XP Velocity" }
            ]}
          />
        </div>

        <div className="hidden md:flex items-center gap-1.5 bg-black/50 p-1 rounded-xl border border-white/10 self-start sm:self-auto font-mono text-[10px]">
          <button
            onClick={() => setSelectedMetric("races")}
            className={`px-2.5 py-1 rounded-lg transition-all cursor-pointer font-bold ${
              selectedMetric === "races"
                ? "bg-cyan-500/20 text-cyan-300 border border-cyan-400/50 shadow-[0_0_10px_rgba(6,182,212,0.3)]"
                : "text-slate-400 hover:text-white"
            }`}
          >
            Race Starts
          </button>
          <button
            onClick={() => setSelectedMetric("wins")}
            className={`px-2.5 py-1 rounded-lg transition-all cursor-pointer font-bold ${
              selectedMetric === "wins"
                ? "bg-emerald-500/20 text-emerald-300 border border-emerald-400/50 shadow-[0_0_10px_rgba(16,185,129,0.3)]"
                : "text-slate-400 hover:text-white"
            }`}
          >
            Victories
          </button>
          <button
            onClick={() => setSelectedMetric("xp")}
            className={`px-2.5 py-1 rounded-lg transition-all cursor-pointer font-bold ${
              selectedMetric === "xp"
                ? "bg-purple-500/20 text-purple-300 border border-purple-400/50 shadow-[0_0_10px_rgba(168,85,247,0.3)]"
                : "text-slate-400 hover:text-white"
            }`}
          >
            XP Velocity
          </button>
        </div>
      </div>

      {/* QUICK 30-DAY STATS CAPSULES */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 font-mono">
        <div className="bg-black/40 border border-white/5 rounded-xl p-2.5">
          <span className="text-[9px] text-slate-400 block uppercase">30-Day Starts</span>
          <div className="flex items-baseline gap-1 mt-0.5">
            <span className="text-xl font-black text-cyan-400">{stats.totalRaces}</span>
            <span className="text-[10px] text-slate-400">races</span>
          </div>
          <span className="text-[8px] text-cyan-300/80 block mt-0.5">~{stats.avgDailyRaces} starts/day</span>
        </div>

        <div className="bg-black/40 border border-white/5 rounded-xl p-2.5">
          <span className="text-[9px] text-slate-400 block uppercase">Victories &amp; Win Rate</span>
          <div className="flex items-baseline gap-1 mt-0.5">
            <span className="text-xl font-black text-emerald-400">{stats.totalWins}W</span>
            <span className="text-xs text-rose-400 font-normal">/ {stats.totalLosses}L</span>
          </div>
          <span className="text-[8px] text-emerald-300/80 block mt-0.5">
            {Math.round((stats.totalWins / (stats.totalRaces || 1)) * 100)}% 30-day ratio
          </span>
        </div>

        <div className="bg-black/40 border border-white/5 rounded-xl p-2.5">
          <span className="text-[9px] text-slate-400 block uppercase">Peak Single Day</span>
          <div className="flex items-baseline gap-1 mt-0.5">
            <span className="text-xl font-black text-amber-400">{stats.maxRacesInOneDay}</span>
            <span className="text-[10px] text-slate-400">races</span>
          </div>
          <span className="text-[8px] text-amber-300/80 block mt-0.5">Apex record</span>
        </div>

        <div className="bg-black/40 border border-white/5 rounded-xl p-2.5">
          <span className="text-[9px] text-slate-400 block uppercase">Longest Streak</span>
          <div className="flex items-baseline gap-1 mt-0.5">
            <span className="text-xl font-black text-purple-400">{stats.longestStreak}</span>
            <span className="text-[10px] text-slate-400">consecutive days</span>
          </div>
          <span className="text-[8px] text-purple-300/80 block mt-0.5">Daily attendance</span>
        </div>
      </div>

      {/* D3.JS CALENDAR HEATMAP VISUALIZATION CONTAINER */}
      <div className="bg-black/50 border border-white/5 rounded-xl p-4 space-y-3">
        <div className="flex items-center justify-between text-[11px] font-mono text-slate-400 border-b border-white/5 pb-2">
          <span>{days[0]?.displayDate} &mdash; {days[days.length - 1]?.displayDate} (Past 30 Days)</span>
          <span className="text-cyan-400">Hover or click a day cell to inspect detailed telemetry</span>
        </div>

        <div className="overflow-x-auto pb-1 scrollbar-none">
          <div className="inline-flex gap-3 min-w-[580px]">
            {/* Day of Week Labels */}
            <div className="flex flex-col justify-between py-1 text-[9px] font-mono text-slate-500 font-bold select-none h-32 shrink-0">
              <span>Sun</span>
              <span>Mon</span>
              <span>Tue</span>
              <span>Wed</span>
              <span>Thu</span>
              <span>Fri</span>
              <span>Sat</span>
            </div>

            {/* Heatmap Grid (Weeks × Days) */}
            <div className="flex gap-2 flex-1 justify-between">
              {weeks.map((col, wIdx) => (
                <div key={wIdx} className="flex flex-col gap-1.5 flex-1">
                  {col.map((dayItem, dIdx) => {
                    if (!dayItem) {
                      // Out of 30-day range cell padding
                      return (
                        <div
                          key={dIdx}
                          className="h-4 rounded border border-transparent opacity-10 bg-white/5"
                        />
                      );
                    }

                    const isHovered = hoveredDay?.dateKey === dayItem.dateKey;
                    const isSelected = selectedDay?.dateKey === dayItem.dateKey;
                    const cellColor = getColorForDay(dayItem);

                    return (
                      <div
                        key={dIdx}
                        onMouseEnter={() => setHoveredDay(dayItem)}
                        onMouseLeave={() => setHoveredDay(null)}
                        onClick={() => setSelectedDay(dayItem)}
                        className={`h-4 rounded transition-all duration-150 cursor-pointer relative group ${
                          isSelected
                            ? "ring-2 ring-cyan-400 scale-110 z-20 shadow-[0_0_12px_#06b6d4]"
                            : isHovered
                            ? "scale-110 z-10 border border-white/60 shadow"
                            : "border border-white/10 hover:border-white/30"
                        }`}
                        style={{
                          backgroundColor: cellColor,
                          boxShadow: dayItem.raceCount > 8 ? `0 0 8px ${cellColor}80` : undefined
                        }}
                        title={`${dayItem.fullDate}: ${dayItem.raceCount} races (${dayItem.wins}W / ${dayItem.losses}L), ${dayItem.xpEarned} XP`}
                      />
                    );
                  })}
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Heat Intensity Legend */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-2 pt-2 border-t border-white/5 text-[10px] font-mono text-slate-400">
          <div className="flex items-center gap-1.5">
            <span>LESS INTENSE</span>
            <div className="flex items-center gap-1">
              <span className="w-3 h-3 rounded bg-[#090d16] border border-white/10" title="0 races (Idle)" />
              <span 
                className="w-3 h-3 rounded border border-white/10" 
                style={{ backgroundColor: selectedMetric === "wins" ? "#064e3b" : selectedMetric === "xp" ? "#3b0764" : "#083344" }} 
                title="Low Activity" 
              />
              <span 
                className="w-3 h-3 rounded border border-white/10" 
                style={{ backgroundColor: selectedMetric === "wins" ? "#059669" : selectedMetric === "xp" ? "#7e22ce" : "#0891b2" }} 
                title="Moderate Activity" 
              />
              <span 
                className="w-3 h-3 rounded border border-white/10" 
                style={{ backgroundColor: selectedMetric === "wins" ? "#10b981" : selectedMetric === "xp" ? "#a855f7" : "#06b6d4" }} 
                title="High Activity" 
              />
              <span 
                className="w-3 h-3 rounded border border-white/10 shadow-[0_0_6px_#f59e0b]" 
                style={{ backgroundColor: selectedMetric === "wins" ? "#facc15" : selectedMetric === "xp" ? "#f43f5e" : "#f59e0b" }} 
                title="Apex Overdrive" 
              />
            </div>
            <span>MORE INTENSE</span>
          </div>

          <div className="flex items-center gap-2 text-cyan-300">
            <Sparkles className="w-3 h-3 text-cyan-400" />
            <span>CALENDAR HEAT DENSITY POWERED BY D3</span>
          </div>
        </div>
      </div>

      {/* INSPECTED DAY DOSSIER STRIP */}
      {activeFocus && (
        <div className="bg-gradient-to-r from-purple-950/40 via-black/80 to-cyan-950/40 border border-cyan-500/30 rounded-xl p-3.5 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs font-mono shadow-xl">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-cyan-500/10 border border-cyan-500/40 flex flex-col items-center justify-center text-cyan-300 font-bold shrink-0">
              <span className="text-[9px] uppercase leading-none text-slate-400">{activeFocus.dayName}</span>
              <span className="text-sm font-black leading-tight text-white">{activeFocus.displayDate.split(" ")[1]}</span>
            </div>

            <div className="space-y-0.5">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-black text-white uppercase">{activeFocus.fullDate}</span>
                <span className={`text-[9px] px-1.5 py-0.2 rounded font-bold uppercase border ${
                  activeFocus.raceCount === 0
                    ? "bg-slate-800 text-slate-400 border-slate-700"
                    : activeFocus.raceCount > 12
                    ? "bg-amber-500/20 text-amber-300 border-amber-500/40 animate-pulse"
                    : "bg-cyan-500/20 text-cyan-300 border-cyan-500/40"
                }`}>
                  {activeFocus.raceCount === 0 ? "IDLE / REST DAY" : `${activeFocus.raceCount} RACES LOGGED`}
                </span>
                {activeFocus.raceCount > 0 && (
                  <span className="text-[9px] px-1.5 py-0.2 rounded bg-emerald-500/20 text-emerald-400 font-bold border border-emerald-500/30">
                    {activeFocus.wins} W - {activeFocus.losses} L ({activeFocus.winRate}%)
                  </span>
                )}
              </div>

              <p className="text-[10px] text-slate-300">
                {activeFocus.raceCount > 0 ? (
                  <>
                    Primary Vehicle: <span className="text-cyan-300 font-bold">{activeFocus.primaryCar}</span> &bull; 
                    {" "}XP Velocity: <span className="text-purple-300 font-bold">+{activeFocus.xpEarned.toLocaleString()} XP</span> &bull; 
                    {" "}Peak Radar: <span className="text-amber-400 font-bold">{activeFocus.topSpeedMph} MPH</span>
                  </>
                ) : (
                  <span className="text-slate-500">No telemetry records logged on this rest date.</span>
                )}
              </p>
            </div>
          </div>

          <button
            onClick={() => setActiveTab("race")}
            className="w-full sm:w-auto px-4 py-2 bg-gradient-to-r from-purple-600 to-cyan-500 hover:from-purple-500 hover:to-cyan-400 text-white font-black text-xs font-mono uppercase tracking-wider rounded-xl transition-all shadow-lg shadow-cyan-950/50 flex items-center justify-center gap-1.5 cursor-pointer shrink-0"
          >
            <Flag className="w-3.5 h-3.5" />
            <span>RACE NOW →</span>
          </button>
        </div>
      )}
    </div>
  );
}
