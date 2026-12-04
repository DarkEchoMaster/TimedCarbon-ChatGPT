/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useMemo, useState } from "react";
import { Activity, Gauge, Sparkles, Zap, Shield } from "lucide-react";
import { Vehicle } from "../../types";
import { calculateVehiclePerformanceMetrics } from "../../data/genesisData";
import { MANUFACTURER_SPECIALIZED_PARTS } from "../../data/partsData";

interface VehiclePerformanceRadarProps {
  vehicle: Vehicle;
  className?: string;
}

type AxisKey = "acceleration" | "topSpeed" | "braking" | "handling" | "aero";

interface AxisConfig {
  key: AxisKey;
  label: string;
  shortLabel: string;
  angleDeg: number;
  accent: string;
  description: string;
}

const AXES: AxisConfig[] = [
  {
    key: "acceleration",
    label: "Acceleration",
    shortLabel: "ACCEL",
    angleDeg: -90,
    accent: "#38bdf8",
    description: "Launch traction, low-end torque & forced induction spool"
  },
  {
    key: "topSpeed",
    label: "Top Speed",
    shortLabel: "SPEED",
    angleDeg: -18,
    accent: "#a855f7",
    description: "Peak terminal velocity & final-drive gearing pull"
  },
  {
    key: "aero",
    label: "Aero & Grip",
    shortLabel: "AERO",
    angleDeg: 54,
    accent: "#10b981",
    description: "Splitter downforce, wing stability & tire compound bite"
  },
  {
    key: "handling",
    label: "Handling",
    shortLabel: "HANDLING",
    angleDeg: 126,
    accent: "#f59e0b",
    description: "Chassis turn-in stiffness, coilovers & corner exit composure"
  },
  {
    key: "braking",
    label: "Braking",
    shortLabel: "BRAKING",
    angleDeg: 198,
    accent: "#f43f5e",
    description: "Carbon-ceramic stopping power & trail-brake balance"
  }
];

const CX = 150;
const CY = 132;
const MAX_RADIUS = 88;
const RINGS = [20, 40, 60, 80, 100];

function polarToCartesian(angleDeg: number, value: number): { x: number; y: number } {
  const rad = (angleDeg * Math.PI) / 180;
  const r = (Math.max(0, Math.min(100, value)) / 100) * MAX_RADIUS;
  return {
    x: Number((CX + r * Math.cos(rad)).toFixed(2)),
    y: Number((CY + r * Math.sin(rad)).toFixed(2))
  };
}

export default function VehiclePerformanceRadar({ vehicle, className = "" }: VehiclePerformanceRadarProps) {
  const [focusedAxis, setFocusedAxis] = useState<AxisKey | null>(null);

  const metrics = useMemo(() => {
    return calculateVehiclePerformanceMetrics(vehicle, MANUFACTURER_SPECIALIZED_PARTS);
  }, [vehicle]);

  const equippedWorks = useMemo(() => {
    const ids = vehicle.specializedPartIds || [];
    return MANUFACTURER_SPECIALIZED_PARTS.filter((p) => ids.includes(p.id));
  }, [vehicle.specializedPartIds]);

  const stockPolygonPoints = useMemo(() => {
    return AXES.map((axis) => {
      const pt = polarToCartesian(axis.angleDeg, metrics.stock[axis.key]);
      return `${pt.x},${pt.y}`;
    }).join(" ");
  }, [metrics.stock]);

  const tunedPolygonPoints = useMemo(() => {
    return AXES.map((axis) => {
      const pt = polarToCartesian(axis.angleDeg, metrics[axis.key]);
      return `${pt.x},${pt.y}`;
    }).join(" ");
  }, [metrics]);

  const activeAxisInfo = useMemo(() => {
    if (!focusedAxis) return null;
    return AXES.find((a) => a.key === focusedAxis) || null;
  }, [focusedAxis]);

  const totalGain =
    metrics.deltas.acceleration +
    metrics.deltas.topSpeed +
    metrics.deltas.braking +
    metrics.deltas.handling +
    metrics.deltas.aero;

  return (
    <div
      id="garage-performance-radar"
      className={`bg-black/65 border border-cyan-500/25 rounded-xl p-3.5 space-y-3 relative z-10 ${className}`}
    >
      {/* Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-2">
        <div className="flex items-center gap-2">
          <Activity className="w-4 h-4 text-cyan-400 shrink-0" />
          <div>
            <h4 className="text-[11px] font-mono font-black tracking-wider uppercase text-white leading-none">
              PERFORMANCE TELEMETRY RADAR
            </h4>
            <p className="text-[9px] font-mono text-slate-400 mt-0.5">
              Stock Baseline vs Tuned Spec ({vehicle.manufacturer} DNA)
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 text-[9px] font-mono">
          <span className="flex items-center gap-1.5 text-slate-400">
            <span className="w-2.5 h-0.5 border-t border-dashed border-slate-400 inline-block" />
            STOCK
          </span>
          <span className="flex items-center gap-1.5 text-cyan-300 font-bold">
            <span className="w-2.5 h-2 rounded-sm bg-cyan-400/50 border border-cyan-300 inline-block" />
            TUNED {totalGain > 0 ? `(+${totalGain})` : ""}
          </span>
        </div>
      </div>

      {/* Radar Graphic + Axis Breakdown */}
      <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-center">
        {/* SVG Pentagon Radar */}
        <div className="sm:col-span-6 flex items-center justify-center">
          <svg
            viewBox="0 0 300 262"
            className="w-full max-w-[275px] h-auto select-none"
            role="img"
            aria-label="Vehicle performance radar chart comparing stock and tuned specs"
          >
            <defs>
              <linearGradient id="tc-radar-fill" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#06b6d4" stopOpacity="0.48" />
                <stop offset="55%" stopColor="#8b5cf6" stopOpacity="0.34" />
                <stop offset="100%" stopColor="#ec4899" stopOpacity="0.28" />
              </linearGradient>
              <linearGradient id="tc-radar-stroke" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#22d3ee" />
                <stop offset="100%" stopColor="#c084fc" />
              </linearGradient>
            </defs>

            {/* Concentric Reference Rings */}
            {RINGS.map((ringVal) => {
              const pts = AXES.map((axis) => {
                const pt = polarToCartesian(axis.angleDeg, ringVal);
                return `${pt.x},${pt.y}`;
              }).join(" ");
              return (
                <polygon
                  key={ringVal}
                  points={pts}
                  fill={ringVal === 100 ? "rgba(15, 23, 42, 0.45)" : "none"}
                  stroke={ringVal === 100 ? "rgba(148, 163, 184, 0.25)" : "rgba(148, 163, 184, 0.14)"}
                  strokeWidth={ringVal === 100 ? 1.1 : 0.75}
                />
              );
            })}

            {/* Axis Spokes */}
            {AXES.map((axis) => {
              const outer = polarToCartesian(axis.angleDeg, 100);
              const isFocused = focusedAxis === axis.key;
              return (
                <line
                  key={axis.key}
                  x1={CX}
                  y1={CY}
                  x2={outer.x}
                  y2={outer.y}
                  stroke={isFocused ? axis.accent : "rgba(148, 163, 184, 0.2)"}
                  strokeWidth={isFocused ? 1.4 : 0.85}
                />
              );
            })}

            {/* Ring scale labels along vertical top spoke */}
            {[40, 80].map((val) => {
              const pt = polarToCartesian(-90, val);
              return (
                <text
                  key={val}
                  x={pt.x + 4}
                  y={pt.y + 3}
                  fill="rgba(148,163,184,0.55)"
                  fontSize="8"
                  fontFamily="monospace"
                >
                  {val}
                </text>
              );
            })}

            {/* Stock Baseline Polygon */}
            <polygon
              points={stockPolygonPoints}
              fill="rgba(148, 163, 184, 0.08)"
              stroke="rgba(148, 163, 184, 0.7)"
              strokeWidth="1.25"
              strokeDasharray="4 3"
            />

            {/* Tuned Current Spec Polygon */}
            <polygon
              points={tunedPolygonPoints}
              fill="url(#tc-radar-fill)"
              stroke="url(#tc-radar-stroke)"
              strokeWidth="2.2"
              strokeLinejoin="round"
            />

            {/* Vertex Dots & Labels */}
            {AXES.map((axis) => {
              const tunedVal = metrics[axis.key];
              const pt = polarToCartesian(axis.angleDeg, tunedVal);
              const labelPt = polarToCartesian(axis.angleDeg, 121);
              const isFocused = focusedAxis === axis.key;
              const delta = metrics.deltas[axis.key];

              return (
                <g
                  key={axis.key}
                  className="cursor-pointer"
                  onMouseEnter={() => setFocusedAxis(axis.key)}
                  onMouseLeave={() => setFocusedAxis(null)}
                  onClick={() => setFocusedAxis((prev) => (prev === axis.key ? null : axis.key))}
                >
                  <circle
                    cx={pt.x}
                    cy={pt.y}
                    r={isFocused ? 5.2 : 3.8}
                    fill={axis.accent}
                    stroke="#020617"
                    strokeWidth="1.5"
                  />
                  <text
                    x={labelPt.x}
                    y={labelPt.y - 3}
                    textAnchor="middle"
                    dominantBaseline="central"
                    fill={isFocused ? "#ffffff" : "#cbd5e1"}
                    fontSize="9"
                    fontWeight="800"
                    fontFamily="monospace"
                  >
                    {axis.shortLabel}
                  </text>
                  <text
                    x={labelPt.x}
                    y={labelPt.y + 8}
                    textAnchor="middle"
                    dominantBaseline="central"
                    fill={delta > 0 ? "#22d3ee" : delta < 0 ? "#fb7185" : "#94a3b8"}
                    fontSize="8.5"
                    fontWeight="700"
                    fontFamily="monospace"
                  >
                    {tunedVal}
                    {delta !== 0 ? ` (${delta > 0 ? `+${delta}` : delta})` : ""}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>

        {/* Interactive Axis Breakdown List */}
        <div className="sm:col-span-6 space-y-1.5">
          {AXES.map((axis) => {
            const val = metrics[axis.key];
            const stockVal = metrics.stock[axis.key];
            const delta = metrics.deltas[axis.key];
            const isFocused = focusedAxis === axis.key;

            return (
              <div
                key={axis.key}
                onMouseEnter={() => setFocusedAxis(axis.key)}
                onMouseLeave={() => setFocusedAxis(null)}
                className={`p-2 rounded-lg border transition-all cursor-default ${
                  isFocused
                    ? "bg-white/10 border-cyan-400/50"
                    : "bg-black/45 border-white/5 hover:border-white/15"
                }`}
              >
                <div className="flex items-center justify-between text-[10px] font-mono mb-1">
                  <span className="font-bold text-slate-200 flex items-center gap-1.5">
                    <span
                      className="w-2 h-2 rounded-full inline-block shrink-0"
                      style={{ backgroundColor: axis.accent }}
                    />
                    {axis.label}
                  </span>
                  <div className="flex items-center gap-1.5 tabular-nums">
                    <span className="text-slate-500">{stockVal}</span>
                    <span className="text-slate-600">-&gt;</span>
                    <span className="text-white font-black">{val}</span>
                    {delta !== 0 && (
                      <span
                        className={`px-1 py-0.2 rounded text-[9px] font-bold ${
                          delta > 0
                            ? "bg-emerald-500/20 text-emerald-300"
                            : "bg-red-500/20 text-red-300"
                        }`}
                      >
                        {delta > 0 ? `+${delta}` : delta}
                      </span>
                    )}
                  </div>
                </div>

                {/* Comparative Dual Bar */}
                <div className="h-1.5 w-full rounded-full bg-slate-900 overflow-hidden relative">
                  <div
                    className="h-full rounded-full bg-slate-600/60 absolute left-0 top-0"
                    style={{ width: `${stockVal}%` }}
                  />
                  <div
                    className="h-full rounded-full transition-all duration-300"
                    style={{
                      width: `${val}%`,
                      backgroundColor: axis.accent
                    }}
                  />
                </div>
              </div>
            );
          })}

          {activeAxisInfo && (
            <p className="text-[9px] font-mono text-cyan-300/90 pt-0.5 leading-snug">
              {activeAxisInfo.label}: {activeAxisInfo.description}
            </p>
          )}
        </div>
      </div>

      {/* Live Output Metrics Strip */}
      <div className="grid grid-cols-3 gap-2 pt-2 border-t border-white/10 text-center font-mono">
        <div className="bg-black/45 rounded-lg p-1.5 border border-white/5">
          <div className="text-[8px] text-slate-400 uppercase flex items-center justify-center gap-1">
            <Zap className="w-2.5 h-2.5 text-amber-400" /> TUNED OUTPUT
          </div>
          <div className="text-xs font-black text-white tabular-nums mt-0.5">
            {metrics.effectiveHp.toLocaleString()} HP
          </div>
        </div>
        <div className="bg-black/45 rounded-lg p-1.5 border border-white/5">
          <div className="text-[8px] text-slate-400 uppercase flex items-center justify-center gap-1">
            <Gauge className="w-2.5 h-2.5 text-cyan-400" /> V-MAX EST.
          </div>
          <div className="text-xs font-black text-cyan-300 tabular-nums mt-0.5">
            {metrics.estimatedTopSpeedMph} MPH
          </div>
        </div>
        <div className="bg-black/45 rounded-lg p-1.5 border border-white/5">
          <div className="text-[8px] text-slate-400 uppercase flex items-center justify-center gap-1">
            <Sparkles className="w-2.5 h-2.5 text-purple-400" /> 0-60 MPH
          </div>
          <div className="text-xs font-black text-purple-300 tabular-nums mt-0.5">
            {metrics.zeroToSixtySec.toFixed(2)} s
          </div>
        </div>
      </div>

      {/* Equipped Manufacturer Works Hardware Summary */}
      {equippedWorks.length > 0 && (
        <div className="bg-purple-950/25 border border-purple-500/30 rounded-lg p-2 flex flex-wrap items-center gap-1.5">
          <span className="text-[9px] font-mono font-bold text-purple-300 uppercase flex items-center gap-1 mr-1">
            <Shield className="w-3 h-3 text-purple-400" /> ACTIVE WORKS SPEC:
          </span>
          {equippedWorks.map((sp) => (
            <span
              key={sp.id}
              className="px-2 py-0.5 rounded bg-black/60 border border-purple-400/40 text-[9px] font-mono font-bold text-cyan-200 whitespace-nowrap"
            >
              {sp.hardwareTag} (+{sp.cprBonus} CPR)
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
