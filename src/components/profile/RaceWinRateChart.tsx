/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo } from "react";
import {
  ResponsiveContainer,
  ComposedChart,
  Area,
  Bar,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  ReferenceLine
} from "recharts";
import { 
  Trophy, TrendingUp, Flag, Award, Calendar, 
  Sparkles, CheckCircle2, ChevronRight, Zap
} from "lucide-react";
import { useGame } from "../../context/GameContext";
import MobileTabDropdown from "../ui/MobileTabDropdown";

export interface DayRaceRecord {
  day: string; // e.g. "Mon", "Tue"
  date: string; // e.g. "Nov 05"
  fullDate: string;
  races: number;
  wins: number;
  losses: number;
  winRate: number; // percentage 0-100
  topSpeedMph: number;
  favoriteTrack: string;
}

export default function RaceWinRateChart() {
  const { setActiveTab } = useGame();
  const [viewMode, setViewMode] = useState<"area" | "composed" | "bars">("area");
  const [selectedDay, setSelectedDay] = useState<DayRaceRecord | null>(null);

  // Generate the last 7 days ending today
  const last7DaysData: DayRaceRecord[] = useMemo(() => {
    const today = new Date();
    const dayNames = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
    const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

    // Base performance profile (fluctuates realistically around ~68% career average)
    const baseRaces = [9, 12, 11, 14, 10, 16, 13];
    const baseWins = [6, 9, 7, 11, 7, 12, 10];
    const topSpeeds = [214, 219, 212, 226, 218, 231, 224];
    const tracks = [
      "Neo Shinjuku GP",
      "Akina Touge Pass",
      "Cyber-Ring Speedway",
      "Grand Harbor Marina",
      "Sector 7 Tunnel Run",
      "Neo Shinjuku GP",
      "Akina Touge Pass"
    ];

    const records: DayRaceRecord[] = [];

    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(today.getDate() - i);
      const dayIdx = 6 - i;
      const races = baseRaces[dayIdx];
      const wins = baseWins[dayIdx];
      const losses = races - wins;
      const winRate = Math.round((wins / races) * 100);

      const dayLabel = i === 0 ? "Today" : dayNames[d.getDay()];
      const dateLabel = `${monthNames[d.getMonth()]} ${String(d.getDate()).padStart(2, "0")}`;

      records.push({
        day: dayLabel,
        date: dateLabel,
        fullDate: d.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" }),
        races,
        wins,
        losses,
        winRate,
        topSpeedMph: topSpeeds[dayIdx],
        favoriteTrack: tracks[dayIdx]
      });
    }

    return records;
  }, []);

  // Summary analytics
  const analytics = useMemo(() => {
    const totalRaces = last7DaysData.reduce((sum, d) => sum + d.races, 0);
    const totalWins = last7DaysData.reduce((sum, d) => sum + d.wins, 0);
    const totalLosses = totalRaces - totalWins;
    const avgWinRate = Math.round((totalWins / (totalRaces || 1)) * 100);
    const peakDay = [...last7DaysData].sort((a, b) => b.winRate - a.winRate)[0];
    const highestSpeed = Math.max(...last7DaysData.map(d => d.topSpeedMph));

    return {
      totalRaces,
      totalWins,
      totalLosses,
      avgWinRate,
      peakDay,
      highestSpeed
    };
  }, [last7DaysData]);

  const activeFocus = selectedDay || last7DaysData[last7DaysData.length - 1];

  // Custom Neon Tooltip
  const CustomTooltip = ({ active, payload }: any) => {
    if (active && payload && payload.length) {
      const data: DayRaceRecord = payload[0].payload;
      return (
        <div className="bg-[#0b0f19]/95 backdrop-blur-md border border-cyan-500/40 p-3 rounded-xl shadow-2xl shadow-cyan-950/80 font-mono text-xs space-y-1.5 min-w-[190px]">
          <div className="flex items-center justify-between border-b border-white/10 pb-1.5">
            <span className="font-black text-white flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 text-cyan-400" />
              {data.fullDate}
            </span>
            <span className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-cyan-500/20 text-cyan-300 border border-cyan-500/30">
              {data.winRate}% WIN
            </span>
          </div>

          <div className="space-y-1 text-[11px] pt-0.5">
            <div className="flex justify-between items-center text-slate-300">
              <span className="text-slate-400">Total Races:</span>
              <span className="font-bold text-white">{data.races} starts</span>
            </div>
            <div className="flex justify-between items-center text-emerald-400">
              <span className="text-slate-400">Victories:</span>
              <span className="font-bold">{data.wins} wins</span>
            </div>
            <div className="flex justify-between items-center text-rose-400">
              <span className="text-slate-400">Defeats:</span>
              <span className="font-bold">{data.losses} losses</span>
            </div>
            <div className="flex justify-between items-center text-amber-400 pt-1 border-t border-white/5">
              <span className="text-slate-400">Top Speed:</span>
              <span className="font-bold text-white">{data.topSpeedMph} MPH</span>
            </div>
            <div className="text-[10px] text-cyan-300/80 truncate pt-0.5">
              📍 {data.favoriteTrack}
            </div>
          </div>
        </div>
      );
    }
    return null;
  };

  return (
    <div className="bg-glass rounded-2xl p-5 border border-white/10 space-y-4 relative overflow-hidden shadow-2xl">
      {/* Background glow effects */}
      <div className="absolute top-0 right-1/4 w-72 h-72 bg-cyan-600/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-0 right-0 w-72 h-72 bg-purple-600/10 rounded-full blur-3xl pointer-events-none" />

      {/* HEADER SECTION */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/5 pb-3">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-cyan-500 to-purple-600 flex items-center justify-center text-black font-black shadow-lg shadow-cyan-500/20">
              <TrendingUp className="w-4 h-4 text-white" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-sm sm:text-base font-black italic tracking-wider text-white uppercase flex items-center gap-2">
                  7-DAY TELEMETRY // RACE WIN RATE
                </h3>
                <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-500/40 text-emerald-400 font-mono font-black text-[9px] uppercase tracking-wider flex items-center gap-1">
                  <CheckCircle2 className="w-3 h-3" />
                  +4.2% VS PREV WEEK
                </span>
              </div>
              <p className="text-[11px] text-slate-400 font-mono">
                Verified circuit race telemetry and rolling victory ratios over the last 7 calendar days.
              </p>
            </div>
          </div>
        </div>

        {/* Chart View Mode Controls */}
        <div className="md:hidden w-full">
          <MobileTabDropdown
            id="mobile-winrate-mode-select"
            label="Chart Mode"
            ariaLabel="Select win rate chart mode"
            value={viewMode}
            onChange={(val) => setViewMode(val as "area" | "composed" | "bars")}
            accent={viewMode === "composed" ? "purple" : viewMode === "bars" ? "amber" : "cyan"}
            options={[
              { value: "area", label: "Win Rate %" },
              { value: "composed", label: "Win Rate + Vol" },
              { value: "bars", label: "Wins vs Losses" }
            ]}
          />
        </div>

        <div className="hidden md:flex items-center gap-1.5 bg-black/50 p-1 rounded-xl border border-white/10 self-start sm:self-auto font-mono text-[10px]">
          <button
            onClick={() => setViewMode("area")}
            className={`px-2.5 py-1 rounded-lg transition-all cursor-pointer font-bold ${
              viewMode === "area"
                ? "bg-cyan-500/20 text-cyan-300 border border-cyan-400/50 shadow-[0_0_10px_rgba(6,182,212,0.3)]"
                : "text-slate-400 hover:text-white"
            }`}
          >
            Win Rate %
          </button>
          <button
            onClick={() => setViewMode("composed")}
            className={`px-2.5 py-1 rounded-lg transition-all cursor-pointer font-bold ${
              viewMode === "composed"
                ? "bg-purple-500/20 text-purple-300 border border-purple-400/50 shadow-[0_0_10px_rgba(168,85,247,0.3)]"
                : "text-slate-400 hover:text-white"
            }`}
          >
            Win Rate + Vol
          </button>
          <button
            onClick={() => setViewMode("bars")}
            className={`px-2.5 py-1 rounded-lg transition-all cursor-pointer font-bold ${
              viewMode === "bars"
                ? "bg-amber-500/20 text-amber-300 border border-amber-400/50 shadow-[0_0_10px_rgba(245,158,11,0.3)]"
                : "text-slate-400 hover:text-white"
            }`}
          >
            Wins vs Losses
          </button>
        </div>
      </div>

      {/* QUICK METRICS BAR */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 font-mono">
        <div className="bg-black/40 border border-white/5 rounded-xl p-2.5">
          <span className="text-[9px] text-slate-400 block uppercase">7-Day Win Rate</span>
          <div className="flex items-baseline gap-1 mt-0.5">
            <span className="text-xl font-black text-cyan-400">{analytics.avgWinRate}%</span>
            <span className="text-[10px] text-emerald-400 font-bold">▲ Avg</span>
          </div>
        </div>

        <div className="bg-black/40 border border-white/5 rounded-xl p-2.5">
          <span className="text-[9px] text-slate-400 block uppercase">Record (7 Days)</span>
          <div className="flex items-baseline gap-1 mt-0.5">
            <span className="text-xl font-black text-white">{analytics.totalWins}W</span>
            <span className="text-xs text-rose-400 font-normal">/ {analytics.totalLosses}L</span>
          </div>
        </div>

        <div className="bg-black/40 border border-white/5 rounded-xl p-2.5">
          <span className="text-[9px] text-slate-400 block uppercase">Peak Day</span>
          <div className="flex items-baseline gap-1 mt-0.5">
            <span className="text-xl font-black text-purple-400">{analytics.peakDay.winRate}%</span>
            <span className="text-[10px] text-slate-400">({analytics.peakDay.day})</span>
          </div>
        </div>

        <div className="bg-black/40 border border-white/5 rounded-xl p-2.5">
          <span className="text-[9px] text-slate-400 block uppercase">Max Speed Locked</span>
          <div className="flex items-baseline gap-1 mt-0.5">
            <span className="text-xl font-black text-amber-400">{analytics.highestSpeed}</span>
            <span className="text-[10px] text-slate-400">MPH</span>
          </div>
        </div>
      </div>

      {/* RECHARTS VISUALIZATION CONTAINER */}
      <div className="h-64 sm:h-72 w-full bg-black/40 border border-white/5 rounded-xl p-3 pt-5 relative">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart
            data={last7DaysData}
            margin={{ top: 10, right: 12, left: -16, bottom: 0 }}
            onClick={(state: any) => {
              const payload = (state as any)?.activePayload;
              if (payload && payload.length) {
                setSelectedDay(payload[0].payload);
              }
            }}

          >
            <defs>
              {/* Cyan gradient for Win Rate Area */}
              <linearGradient id="winRateGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#00f0ff" stopOpacity={0.45} />
                <stop offset="60%" stopColor="#a855f7" stopOpacity={0.15} />
                <stop offset="100%" stopColor="#030611" stopOpacity={0.0} />
              </linearGradient>

              {/* Purple gradient for secondary line */}
              <linearGradient id="winsBarGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#10b981" stopOpacity={0.85} />
                <stop offset="100%" stopColor="#047857" stopOpacity={0.3} />
              </linearGradient>

              {/* Losses gradient */}
              <linearGradient id="lossesBarGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#f43f5e" stopOpacity={0.7} />
                <stop offset="100%" stopColor="#881337" stopOpacity={0.2} />
              </linearGradient>
            </defs>

            <CartesianGrid 
              strokeDasharray="3 3" 
              stroke="rgba(255, 255, 255, 0.06)" 
              vertical={false} 
            />

            <XAxis
              dataKey="day"
              stroke="#64748b"
              fontSize={11}
              fontFamily="monospace"
              tickLine={false}
              axisLine={{ stroke: "rgba(255, 255, 255, 0.1)" }}
            />

            <YAxis
              domain={[0, 100]}
              ticks={[0, 25, 50, 75, 100]}
              unit="%"
              stroke="#64748b"
              fontSize={10}
              fontFamily="monospace"
              tickLine={false}
              axisLine={{ stroke: "rgba(255, 255, 255, 0.1)" }}
            />

            {/* Benchmark 70% Reference Line */}
            <ReferenceLine
              y={70}
              stroke="#a855f7"
              strokeDasharray="4 4"
              strokeOpacity={0.7}
              label={{
                value: "70% APEX TARGET",
                position: "insideTopRight",
                fill: "#c084fc",
                fontSize: 9,
                fontFamily: "monospace"
              }}
            />

            <Tooltip content={<CustomTooltip />} />

            {/* Mode 1: Area Only */}
            {viewMode === "area" && (
              <Area
                type="monotone"
                dataKey="winRate"
                stroke="#00f0ff"
                strokeWidth={3}
                fill="url(#winRateGradient)"
                dot={{
                  r: 4,
                  fill: "#00f0ff",
                  stroke: "#030611",
                  strokeWidth: 2
                }}
                activeDot={{
                  r: 7,
                  fill: "#ffffff",
                  stroke: "#00f0ff",
                  strokeWidth: 3,
                  className: "filter drop-shadow-[0_0_10px_#00f0ff]"
                }}
              />
            )}

            {/* Mode 2: Composed Area + Win Rate Line + Volume Bars */}
            {viewMode === "composed" && (
              <>
                <Bar
                  dataKey="wins"
                  fill="url(#winsBarGradient)"
                  radius={[4, 4, 0, 0]}
                  barSize={14}
                  yAxisId={0}
                />
                <Area
                  type="monotone"
                  dataKey="winRate"
                  stroke="#00f0ff"
                  strokeWidth={2.5}
                  fill="url(#winRateGradient)"
                  dot={{ r: 3, fill: "#00f0ff" }}
                  activeDot={{ r: 6, fill: "#fff", stroke: "#00f0ff", strokeWidth: 2 }}
                />
              </>
            )}

            {/* Mode 3: Wins vs Losses Comparison */}
            {viewMode === "bars" && (
              <>
                <Bar
                  dataKey="wins"
                  name="Wins"
                  fill="url(#winsBarGradient)"
                  radius={[4, 4, 0, 0]}
                  barSize={12}
                />
                <Bar
                  dataKey="losses"
                  name="Losses"
                  fill="url(#lossesBarGradient)"
                  radius={[4, 4, 0, 0]}
                  barSize={12}
                />
                <Line
                  type="monotone"
                  dataKey="winRate"
                  name="Win Rate %"
                  stroke="#00f0ff"
                  strokeWidth={2}
                  dot={{ r: 3, fill: "#00f0ff" }}
                />
              </>
            )}
          </ComposedChart>
        </ResponsiveContainer>
      </div>

      {/* SELECTED DAY TELEMETRY DOSSIER BANNER */}
      <div className="bg-black/50 border border-white/10 rounded-xl p-3 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs font-mono">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-cyan-500/10 border border-cyan-500/30 flex items-center justify-center text-cyan-400 font-bold shrink-0">
            {activeFocus.winRate}%
          </div>
          <div className="space-y-0.5">
            <div className="flex items-center gap-2">
              <span className="font-bold text-white uppercase">{activeFocus.fullDate}</span>
              <span className="text-[10px] px-1.5 py-0.2 rounded bg-emerald-500/20 text-emerald-400 font-bold">
                {activeFocus.wins} W - {activeFocus.losses} L
              </span>
            </div>
            <p className="text-[10px] text-slate-400">
              Primary Circuit: <span className="text-cyan-300">{activeFocus.favoriteTrack}</span> &bull; Peak: <span className="text-amber-400 font-bold">{activeFocus.topSpeedMph} MPH</span>
            </p>
          </div>
        </div>

        <button
          onClick={() => setActiveTab("race")}
          className="w-full sm:w-auto px-4 py-2 bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-black font-black text-xs font-mono rounded-lg transition-all flex items-center justify-center gap-1.5 cursor-pointer shadow-lg shadow-cyan-950/50 shrink-0"
        >
          <Flag className="w-3.5 h-3.5 fill-black" />
          ENTER LIVE RACE →
        </button>
      </div>
    </div>
  );
}
