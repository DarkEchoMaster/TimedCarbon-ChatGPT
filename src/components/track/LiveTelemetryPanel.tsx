import React, { useEffect, useMemo, useRef, useState } from "react";
import { Pause, Play, ArrowUp, ArrowDown, Minus, Activity, ChevronDown, ChevronUp } from "lucide-react";
import { Vehicle } from "../../types";

export interface TelemetrySnapshot {
  speedMph: number;
  rpm: number;
  gear: number;
  isThrottle: boolean;
  isBrake: boolean;
  isNos: boolean;
  isRunning: boolean;
  slipAngle?: number;
}

interface TelemetrySample {
  id: number;
  timeSec: number;
  speedMph: number;
  rpm: number;
  gear: number;
  gForce: number;
  isThrottle: boolean;
  isBrake: boolean;
  isNos: boolean;
  shiftType?: "up" | "down";
  prevGear?: number;
}

interface TelemetryPacket {
  id: number;
  timestamp: string;
  gear: number;
  rpm: number;
  speedMph: number;
  gForce: number;
  eventLabel: string;
  kind: "frame" | "upshift" | "downshift" | "boost";
}

interface LiveTelemetryPanelProps {
  isActive: boolean;
  raceMode: "3d-grandprix" | "topdown" | "drag";
  vehicle: Partial<Vehicle>;
  trackName?: string;
  liveTelemetry?: TelemetrySnapshot;
}

const SAMPLE_BUFFER_SIZE = 56;
const SAMPLE_INTERVAL_MS = 85;
const REDLINE_RPM = 8500;
const MAX_RPM_SCALE = 9200;

function computeSyntheticRpmAndGear(
  speedMph: number,
  prevSpeed: number,
  prevGear: number,
  isNos: boolean
): { rpm: number; gear: number; isThrottle: boolean; isBrake: boolean } {
  const gearThresholds = [0, 38, 74, 112, 152, 188, 225];
  let gear = 1;
  for (let i = 1; i < gearThresholds.length; i++) {
    if (speedMph >= gearThresholds[i]) {
      gear = Math.min(6, i + 1);
    }
  }
  const lower = gearThresholds[gear - 1] ?? 0;
  const upper = gearThresholds[gear] ?? 240;
  const ratio = Math.max(0.08, Math.min(1, (speedMph - lower) / Math.max(18, upper - lower)));
  const isAccelerating = speedMph >= prevSpeed - 0.35;
  const isBraking = speedMph < prevSpeed - 1.1;
  const baseRpm = 2400 + ratio * 5750 + (isNos ? 480 : 0) + (isBraking ? -450 : 0);
  const rpm = Math.max(1050, Math.min(REDLINE_RPM + 350, Math.round(baseRpm)));

  return {
    rpm,
    gear: prevGear && Math.abs(speedMph - gearThresholds[gear - 1]) < 1.5 ? prevGear : gear,
    isThrottle: isAccelerating && speedMph > 4,
    isBrake: isBraking
  };
}

export default function LiveTelemetryPanel({
  isActive,
  raceMode,
  vehicle,
  trackName = "Neo-Shinjuku Circuit",
  liveTelemetry
}: LiveTelemetryPanelProps) {
  const [isStreamPaused, setIsStreamPaused] = useState(false);
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [channelView, setChannelView] = useState<"all" | "speed" | "rpm">("all");
  const [layoutMode, setLayoutMode] = useState<"full" | "compact">("full");

  const maxSpeedRef = useRef<number>(Math.max(210, (vehicle.topSpeed || 190) + 25));
  maxSpeedRef.current = Math.max(210, (vehicle.topSpeed || 190) + 25);

  const liveRef = useRef<TelemetrySnapshot | undefined>(liveTelemetry);
  liveRef.current = liveTelemetry;

  const isPausedRef = useRef<boolean>(isStreamPaused);
  isPausedRef.current = isStreamPaused;

  const sampleSeqRef = useRef<number>(1);
  const startClockRef = useRef<number>(Date.now());
  const prevSpeedRef = useRef<number>(liveTelemetry?.speedMph ?? 0);
  const prevGearRef = useRef<number>(liveTelemetry?.gear ?? 1);
  const simPhaseRef = useRef<number>(0);

  const [samples, setSamples] = useState<TelemetrySample[]>(() => {
    const initial: TelemetrySample[] = [];
    for (let i = 0; i < SAMPLE_BUFFER_SIZE; i++) {
      initial.push({
        id: i + 1,
        timeSec: 0,
        speedMph: 0,
        rpm: 980,
        gear: 1,
        gForce: 0,
        isThrottle: false,
        isBrake: false,
        isNos: false
      });
    }
    sampleSeqRef.current = SAMPLE_BUFFER_SIZE + 1;
    return initial;
  });

  const [packets, setPackets] = useState<TelemetryPacket[]>([]);
  const [peakSpeedMph, setPeakSpeedMph] = useState<number>(0);
  const [shiftBanner, setShiftBanner] = useState<{
    label: string;
    direction: "up" | "down" | "hold";
  }>({ label: "Hold", direction: "hold" });

  // Reset clock when race becomes active
  useEffect(() => {
    if (isActive) {
      startClockRef.current = Date.now();
      setPeakSpeedMph(0);
    }
  }, [isActive, raceMode]);

  useEffect(() => {
    if (!isActive) return;

    const timer = window.setInterval(() => {
      if (isPausedRef.current) return;

      const seq = sampleSeqRef.current++;
      const nowSec = (Date.now() - startClockRef.current) / 1000;
      const incoming = liveRef.current;

      let nextSpeed = 0;
      let nextRpm = 980;
      let nextGear = 1;
      let isThrottle = false;
      let isBrake = false;
      let isNos = false;

      if (incoming && (incoming.isRunning || incoming.speedMph > 1 || incoming.rpm > 1150)) {
        // Real synchronized feed with realistic sensor micro-jitter
        const jitterRpm = incoming.isThrottle ? (Math.sin(seq * 1.9) * 55 + Math.cos(seq * 0.7) * 28) : Math.sin(seq * 1.4) * 24;
        nextSpeed = Math.max(0, incoming.speedMph);
        nextRpm = Math.max(920, Math.min(MAX_RPM_SCALE, Math.round(incoming.rpm + jitterRpm)));
        nextGear = Math.max(1, Math.min(7, incoming.gear));
        isThrottle = Boolean(incoming.isThrottle);
        isBrake = Boolean(incoming.isBrake);
        isNos = Boolean(incoming.isNos);
      } else if (raceMode !== "drag") {
        // Fallback realistic track acceleration & cornering curve if telemetry frame hasn't arrived yet
        simPhaseRef.current += 0.14;
        const p = simPhaseRef.current;
        const speedWave =
          Math.sin(p * 0.65) * 42 +
          Math.cos(p * 0.28) * 34 +
          (vehicle.topSpeed || 190) * 0.68;
        nextSpeed = Math.max(48, Math.min(vehicle.topSpeed || 210, speedWave));
        const synth = computeSyntheticRpmAndGear(
          nextSpeed,
          prevSpeedRef.current,
          prevGearRef.current,
          Math.sin(p * 0.4) > 0.88
        );
        nextRpm = synth.rpm;
        nextGear = synth.gear;
        isThrottle = synth.isThrottle;
        isBrake = synth.isBrake;
        isNos = Math.sin(p * 0.4) > 0.88;
      } else {
        // Staged idle rumble at drag line
        nextSpeed = 0;
        nextRpm = Math.round(980 + Math.sin(seq * 1.3) * 38);
        nextGear = 1;
      }

      const dvMph = nextSpeed - prevSpeedRef.current;
      const dtSec = SAMPLE_INTERVAL_MS / 1000;
      const gForce = Number((((dvMph * 0.44704) / dtSec) / 9.81).toFixed(2));
      const clampedG = Math.max(-2.4, Math.min(2.6, gForce));

      let shiftType: "up" | "down" | undefined;
      let prevGearForMarker: number | undefined;
      if (nextGear > prevGearRef.current && nextSpeed > 8) {
        shiftType = "up";
        prevGearForMarker = prevGearRef.current;
        setShiftBanner({
          label: `Upshift G${prevGearRef.current} → G${nextGear}`,
          direction: "up"
        });
      } else if (nextGear < prevGearRef.current && prevSpeedRef.current > 10) {
        shiftType = "down";
        prevGearForMarker = prevGearRef.current;
        setShiftBanner({
          label: `Downshift G${prevGearRef.current} → G${nextGear}`,
          direction: "down"
        });
      } else if (seq % 12 === 0) {
        setShiftBanner({
          label: nextRpm >= 8150 ? "Shift Point" : isBrake ? "Trail Brake" : "In Gear",
          direction: "hold"
        });
      }

      prevSpeedRef.current = nextSpeed;
      prevGearRef.current = nextGear;

      setPeakSpeedMph((prev) => (nextSpeed > prev ? Math.round(nextSpeed) : prev));

      const sample: TelemetrySample = {
        id: seq,
        timeSec: nowSec,
        speedMph: Number(nextSpeed.toFixed(1)),
        rpm: nextRpm,
        gear: nextGear,
        gForce: clampedG,
        isThrottle,
        isBrake,
        isNos,
        shiftType,
        prevGear: prevGearForMarker
      };

      setSamples((prev) => [...prev.slice(-(SAMPLE_BUFFER_SIZE - 1)), sample]);

      // Append CAN packet on gear shift, NOS activation, or every 4th frame (~340ms)
      if (shiftType || (isNos && seq % 2 === 0) || seq % 4 === 0) {
        const packetKind: TelemetryPacket["kind"] = shiftType
          ? shiftType === "up"
            ? "upshift"
            : "downshift"
          : isNos
          ? "boost"
          : "frame";

        const eventLabel =
          shiftType === "up"
            ? `SHIFT G${prevGearForMarker} → G${nextGear} @ ${nextRpm.toLocaleString()} RPM`
            : shiftType === "down"
            ? `DOWNSHIFT G${prevGearForMarker} → G${nextGear} · REV MATCH`
            : isNos
            ? `NOS SOLENOID ACTIVE · +BOOST`
            : isBrake
            ? `BRAKE BIAS ENGAGED`
            : isThrottle
            ? `WOT ACCEL`
            : `COAST / IDLE`;

        const newPacket: TelemetryPacket = {
          id: seq,
          timestamp: `T+${nowSec.toFixed(2)}s`,
          gear: nextGear,
          rpm: nextRpm,
          speedMph: Math.round(nextSpeed),
          gForce: clampedG,
          eventLabel,
          kind: packetKind
        };

        setPackets((prev) => [newPacket, ...prev].slice(0, 5));
      }
    }, SAMPLE_INTERVAL_MS);

    return () => window.clearInterval(timer);
  }, [isActive, raceMode, vehicle.topSpeed]);

  const latest = samples[samples.length - 1];
  const redlinePct = Math.min(100, Math.round((latest.rpm / REDLINE_RPM) * 100));

  // Build SVG Polyline & Area coordinates
  const svgWidth = 640;
  const svgHeight = 148;
  const padTop = 14;
  const padBottom = 18;
  const plotHeight = svgHeight - padTop - padBottom;

  const { speedPath, rpmPath, rpmAreaPath, shiftMarkers, lastSpeedPt, lastRpmPt } = useMemo(() => {
    const count = samples.length;
    const speedMax = maxSpeedRef.current;

    const getX = (idx: number) => (count <= 1 ? svgWidth : (idx / (count - 1)) * svgWidth);
    const getSpeedY = (mph: number) =>
      padTop + plotHeight - Math.max(0, Math.min(1, mph / speedMax)) * plotHeight;
    const getRpmY = (rpmVal: number) =>
      padTop + plotHeight - Math.max(0, Math.min(1, rpmVal / MAX_RPM_SCALE)) * plotHeight;

    const sPts: string[] = [];
    const rPts: string[] = [];
    const markers: Array<{ x: number; label: string; kind: "up" | "down" }> = [];

    samples.forEach((s, idx) => {
      const x = getX(idx);
      const sy = getSpeedY(s.speedMph);
      const ry = getRpmY(s.rpm);
      sPts.push(`${x.toFixed(1)},${sy.toFixed(1)}`);
      rPts.push(`${x.toFixed(1)},${ry.toFixed(1)}`);
      if (s.shiftType) {
        markers.push({
          x,
          label: `G${s.gear}`,
          kind: s.shiftType
        });
      }
    });

    const lastIdx = count - 1;
    const lastS = samples[lastIdx];

    return {
      speedPath: sPts.join(" "),
      rpmPath: rPts.join(" "),
      rpmAreaPath: `0,${padTop + plotHeight} ${rPts.join(" ")} ${svgWidth},${padTop + plotHeight}`,
      shiftMarkers: markers,
      lastSpeedPt: { x: svgWidth, y: getSpeedY(lastS.speedMph) },
      lastRpmPt: { x: svgWidth, y: getRpmY(lastS.rpm) }
    };
  }, [samples, plotHeight]);

  const redlineY = padTop + plotHeight - (REDLINE_RPM / MAX_RPM_SCALE) * plotHeight;

  return (
    <section
      id="live-telemetry-panel"
      aria-label="Live Vehicle Telemetry"
      className="w-full rounded-xl bg-[#070b14]/95 border border-white/10 text-slate-100 overflow-hidden"
    >
      {/* Header Toolbar */}
      <div className="px-4 py-3 border-b border-white/10 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <Activity className="w-4 h-4 text-cyan-400 shrink-0" />
            <h2 className="text-sm font-semibold text-white tracking-tight">
              Live Telemetry
            </h2>
            <span className="text-xs font-mono text-slate-400 truncate">
              · {isStreamPaused ? "Stream Paused" : "12 Hz Data Stream"}
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-0.5 truncate">
            {vehicle.manufacturer || "Kestrel"} {vehicle.model || "RS"} · {vehicle.engineType || "Twin-Turbo V6"} · {trackName}
          </p>
        </div>

        {/* Interactive Controls */}
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {/* Channel Filter */}
          <div className="flex items-center gap-1 p-0.5 rounded-lg bg-black/50 border border-white/10">
            {(
              [
                { id: "all", label: "All" },
                { id: "speed", label: "Speed" },
                { id: "rpm", label: "RPM" }
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setChannelView(opt.id)}
                className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  channelView === opt.id
                    ? "bg-white/15 text-white"
                    : "text-slate-400 hover:text-slate-200"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {/* Layout Toggle */}
          <button
            type="button"
            onClick={() => setLayoutMode((m) => (m === "full" ? "compact" : "full"))}
            className="px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-medium text-slate-300 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {layoutMode === "full" ? "Compact" : "Expand Log"}
          </button>

          {/* Pause / Resume */}
          <button
            type="button"
            id="live-telemetry-pause-btn"
            onClick={() => setIsStreamPaused((p) => !p)}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              isStreamPaused
                ? "bg-amber-500/20 border-amber-400/50 text-amber-200"
                : "bg-cyan-500/15 border-cyan-400/40 text-cyan-200 hover:bg-cyan-500/25"
            }`}
          >
            {isStreamPaused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
            <span>{isStreamPaused ? "Resume" : "Freeze"}</span>
          </button>

          {/* Collapse / Expand */}
          <button
            type="button"
            id="live-telemetry-collapse-btn"
            onClick={() => setIsCollapsed((c) => !c)}
            aria-expanded={!isCollapsed}
            className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-medium text-slate-300 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span>{isCollapsed ? "Expand" : "Collapse"}</span>
            {isCollapsed ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronUp className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>

      {!isCollapsed && (
        <>
      {/* 4-Column Hairline-Divided Digital Instrument Readout */}
      <div className="grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-white/10 border-b border-white/10 font-mono tabular-nums">
        {/* Metric 1: Speed */}
        <div className="px-4 py-3 space-y-1">
          <div className="flex items-center justify-between text-[11px] text-slate-400">
            <span>Vehicle Speed</span>
            <span>Peak {peakSpeedMph} MPH</span>
          </div>
          <div className="flex items-baseline gap-1.5">
            <span className="text-2xl sm:text-3xl font-bold text-cyan-300">
              {Math.round(latest.speedMph)}
            </span>
            <span className="text-xs text-slate-400">MPH</span>
            <span
              className={`ml-auto text-xs ${
                latest.gForce > 0.15
                  ? "text-emerald-400"
                  : latest.gForce < -0.15
                  ? "text-rose-400"
                  : "text-slate-400"
              }`}
            >
              {latest.gForce >= 0 ? `+${latest.gForce.toFixed(2)}` : latest.gForce.toFixed(2)} G
            </span>
          </div>
        </div>

        {/* Metric 2: Engine RPM */}
        <div className="px-4 py-3 space-y-1.5 border-l border-white/10 lg:border-l-0">
          <div className="flex items-center justify-between text-[11px] text-slate-400">
            <span>Engine Speed</span>
            <span className={redlinePct >= 92 ? "text-rose-400 font-semibold" : "text-amber-300"}>
              {redlinePct}% Redline
            </span>
          </div>
          <div className="flex items-baseline gap-1.5">
            <span className="text-2xl sm:text-3xl font-bold text-amber-300">
              {latest.rpm.toLocaleString()}
            </span>
            <span className="text-xs text-slate-400">RPM</span>
          </div>
          {/* Linear Segmented Rev Bar */}
          <div className="grid grid-cols-16 gap-0.5 h-1.5 pt-0.5">
            {Array.from({ length: 16 }).map((_, idx) => {
              const threshold = ((idx + 1) / 16) * 100;
              const lit = redlinePct >= threshold;
              const segColor =
                idx >= 13
                  ? "bg-rose-500"
                  : idx >= 10
                  ? "bg-amber-400"
                  : "bg-cyan-400";
              return (
                <div
                  key={idx}
                  className={`rounded-[1px] ${lit ? segColor : "bg-white/10"}`}
                />
              );
            })}
          </div>
        </div>

        {/* Metric 3: Active Gear & Shift Indicator */}
        <div className="px-4 py-3 space-y-1">
          <div className="flex items-center justify-between text-[11px] text-slate-400">
            <span>Transmission</span>
            <span>6-Speed Seq</span>
          </div>
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-baseline gap-1">
              <span className="text-2xl sm:text-3xl font-bold text-white">
                G{latest.gear}
              </span>
              <span className="text-xs text-slate-400">/ 6</span>
            </div>

            <div
              className={`flex items-center gap-1 text-xs font-medium ${
                shiftBanner.direction === "up"
                  ? "text-emerald-400"
                  : shiftBanner.direction === "down"
                  ? "text-amber-300"
                  : "text-slate-400"
              }`}
            >
              {shiftBanner.direction === "up" && <ArrowUp className="w-3.5 h-3.5" />}
              {shiftBanner.direction === "down" && <ArrowDown className="w-3.5 h-3.5" />}
              {shiftBanner.direction === "hold" && <Minus className="w-3.5 h-3.5" />}
              <span className="whitespace-nowrap">{shiftBanner.label}</span>
            </div>
          </div>
        </div>

        {/* Metric 4: ECU Throttle / Brake / NOS State */}
        <div className="px-4 py-3 space-y-1.5 border-l border-white/10 lg:border-l-0">
          <div className="flex items-center justify-between text-[11px] text-slate-400">
            <span>ECU Inputs</span>
            <span>{latest.isNos ? "Boost Active" : "Standard Map"}</span>
          </div>
          <div className="grid grid-cols-3 gap-2 text-xs pt-0.5">
            <div>
              <span className="text-[10px] text-slate-500 block">Throttle</span>
              <span className={latest.isThrottle ? "text-cyan-300 font-semibold" : "text-slate-500"}>
                {latest.isThrottle ? "100%" : "0%"}
              </span>
            </div>
            <div>
              <span className="text-[10px] text-slate-500 block">Brake</span>
              <span className={latest.isBrake ? "text-rose-400 font-semibold" : "text-slate-500"}>
                {latest.isBrake ? "ENGAGED" : "OFF"}
              </span>
            </div>
            <div>
              <span className="text-[10px] text-slate-500 block">NOS</span>
              <span className={latest.isNos ? "text-purple-300 font-semibold" : "text-slate-500"}>
                {latest.isNos ? "ON" : "READY"}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Real-Time Dual-Trace SVG Oscilloscope */}
      <div className="px-4 py-3 bg-black/35 border-b border-white/10">
        <div className="flex items-center justify-between text-[11px] font-mono text-slate-400 mb-2">
          <div className="flex items-center gap-4">
            {(channelView === "all" || channelView === "speed") && (
              <span className="flex items-center gap-1.5 text-cyan-300">
                <span className="w-2.5 h-0.5 bg-cyan-400 inline-block" />
                Speed (MPH)
              </span>
            )}
            {(channelView === "all" || channelView === "rpm") && (
              <span className="flex items-center gap-1.5 text-amber-300">
                <span className="w-2.5 h-0.5 bg-amber-400 inline-block" />
                Engine RPM
              </span>
            )}
          </div>
          <span className="tabular-nums text-slate-400">
            Redline {REDLINE_RPM.toLocaleString()} RPM · Window {(SAMPLE_BUFFER_SIZE * SAMPLE_INTERVAL_MS / 1000).toFixed(1)}s
          </span>
        </div>

        <div className="relative w-full h-[148px]">
          <svg
            viewBox={`0 0 ${svgWidth} ${svgHeight}`}
            preserveAspectRatio="none"
            className="w-full h-full overflow-visible"
            role="img"
            aria-label="Real-time speed and engine RPM telemetry trace"
          >
            <defs>
              <linearGradient id="tel-rpm-fill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#f59e0b" stopOpacity="0.22" />
                <stop offset="100%" stopColor="#f59e0b" stopOpacity="0.0" />
              </linearGradient>
            </defs>

            {/* Horizontal Reference Grid */}
            {[0.25, 0.5, 0.75].map((ratio) => {
              const y = padTop + plotHeight * ratio;
              return (
                <line
                  key={ratio}
                  x1={0}
                  y1={y}
                  x2={svgWidth}
                  y2={y}
                  stroke="rgba(255,255,255,0.06)"
                  strokeWidth="1"
                />
              );
            })}

            {/* Redline Threshold */}
            <line
              x1={0}
              y1={redlineY}
              x2={svgWidth}
              y2={redlineY}
              stroke="rgba(244,63,94,0.45)"
              strokeWidth="1"
              strokeDasharray="4 4"
            />

            {/* Gear Shift Vertical Markers */}
            {shiftMarkers.map((m, idx) => (
              <g key={`${m.x}-${idx}`}>
                <line
                  x1={m.x}
                  y1={padTop}
                  x2={m.x}
                  y2={padTop + plotHeight}
                  stroke={m.kind === "up" ? "rgba(52,211,153,0.45)" : "rgba(251,191,36,0.45)"}
                  strokeWidth="1"
                  strokeDasharray="2 3"
                />
                <text
                  x={m.x + 3}
                  y={padTop + 9}
                  fill={m.kind === "up" ? "#6ee7b7" : "#fcd34d"}
                  fontSize="9"
                  fontFamily="monospace"
                >
                  {m.label}
                </text>
              </g>
            ))}

            {/* RPM Waveform + Fill */}
            {(channelView === "all" || channelView === "rpm") && (
              <>
                <polygon points={rpmAreaPath} fill="url(#tel-rpm-fill)" />
                <polyline
                  fill="none"
                  stroke="#f59e0b"
                  strokeWidth="1.8"
                  strokeLinejoin="round"
                  points={rpmPath}
                />
                <circle
                  cx={lastRpmPt.x}
                  cy={lastRpmPt.y}
                  r="3.2"
                  fill="#fbbf24"
                />
              </>
            )}

            {/* Speed MPH Curve */}
            {(channelView === "all" || channelView === "speed") && (
              <>
                <polyline
                  fill="none"
                  stroke="#22d3ee"
                  strokeWidth="2.1"
                  strokeLinejoin="round"
                  points={speedPath}
                />
                <circle
                  cx={lastSpeedPt.x}
                  cy={lastSpeedPt.y}
                  r="3.5"
                  fill="#22d3ee"
                />
              </>
            )}
          </svg>
        </div>
      </div>

      {/* Live CAN-Bus Frame Log */}
      {layoutMode === "full" && (
        <div className="px-4 py-2.5 bg-[#050810] font-mono tabular-nums text-[11px]">
          <div className="flex items-center justify-between text-slate-500 pb-1.5 mb-1.5 border-b border-white/5">
            <span>Telemetry Packet Log</span>
            <span>Timestamp · Gear · RPM · Speed · Event</span>
          </div>
          {packets.length === 0 ? (
            <div className="py-2 text-slate-500">
              Waiting for active vehicle movement packets...
            </div>
          ) : (
            <div className="divide-y divide-white/5">
              {packets.map((pkt) => (
                <div
                  key={pkt.id}
                  className="py-1 flex items-center justify-between gap-3 text-slate-300"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="text-slate-500 shrink-0">{pkt.timestamp}</span>
                    <span className="text-white font-semibold shrink-0">G{pkt.gear}</span>
                    <span className="text-amber-300 shrink-0">{pkt.rpm.toLocaleString()} RPM</span>
                    <span className="text-cyan-300 shrink-0">{pkt.speedMph} MPH</span>
                  </div>
                  <span
                    className={`truncate text-right ${
                      pkt.kind === "upshift"
                        ? "text-emerald-400 font-semibold"
                        : pkt.kind === "downshift"
                        ? "text-amber-300 font-semibold"
                        : pkt.kind === "boost"
                        ? "text-purple-300 font-semibold"
                        : "text-slate-400"
                    }`}
                  >
                    {pkt.eventLabel}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
        </>
      )}
    </section>
  );
}
