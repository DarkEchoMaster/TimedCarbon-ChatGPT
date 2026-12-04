/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from "react";
import { Flag, Zap, ShieldCheck, Flame, Compass, FastForward } from "lucide-react";
import { engineAudio } from "../../utils/engineAudio";

export interface CyberCountdownOverlayProps {
  trackName: string;
  vehicleName: string;
  cprRating: number;
  driverName?: string;
  weather?: string;
  gridSize?: number;
  onComplete: () => void;
  onSkip?: () => void;
}

type CountdownStep = 3 | 2 | 1 | "GO" | "DONE";

export default function CyberCountdownOverlay({
  trackName,
  vehicleName,
  cprRating,
  driverName = "Logan Smith (You)",
  weather = "Cyber Rain",
  gridSize = 10,
  onComplete,
  onSkip
}: CyberCountdownOverlayProps) {
  const [step, setStep] = useState<CountdownStep>(3);
  const [animKey, setAnimKey] = useState<number>(0);
  const completedRef = useRef(false);

  // Sound and step sequencer
  useEffect(() => {
    // Beep for 3
    engineAudio.playCountdownBeep(false);

    const timer3 = setTimeout(() => {
      setStep(2);
      setAnimKey(prev => prev + 1);
      engineAudio.playCountdownBeep(false);
    }, 1000);

    const timer2 = setTimeout(() => {
      setStep(1);
      setAnimKey(prev => prev + 1);
      engineAudio.playCountdownBeep(false);
    }, 2000);

    const timer1 = setTimeout(() => {
      setStep("GO");
      setAnimKey(prev => prev + 1);
      engineAudio.playCountdownBeep(true);
      engineAudio.revEngine();
    }, 3000);

    const timerGo = setTimeout(() => {
      if (!completedRef.current) {
        completedRef.current = true;
        setStep("DONE");
        onComplete();
      }
    }, 4200);

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" || e.key === " " || e.key === "Enter") {
        if (!completedRef.current) {
          completedRef.current = true;
          if (onSkip) onSkip();
          else onComplete();
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      clearTimeout(timer3);
      clearTimeout(timer2);
      clearTimeout(timer1);
      clearTimeout(timerGo);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [onComplete, onSkip]);

  if (step === "DONE") return null;

  // Step thematic colors and messages
  const getStepConfig = () => {
    switch (step) {
      case 3:
        return {
          label: "3",
          subtext: "INJECTORS PRIMED // ROTORS STAGED",
          color: "#f59e0b",
          textColor: "text-amber-400",
          shadowColor: "rgba(245, 158, 11, 0.75)",
          borderGlow: "border-amber-400",
          statusPill: "SYSTEM CHECK: STABLE"
        };
      case 2:
        return {
          label: "2",
          subtext: "TWIN TURBO SPOOL // NITROUS ARMED",
          color: "#00f0ff",
          textColor: "text-cyan-400",
          shadowColor: "rgba(0, 240, 255, 0.8)",
          borderGlow: "border-cyan-400",
          statusPill: "TRACTION: 100% LOCK"
        };
      case 1:
        return {
          label: "1",
          subtext: "CLUTCH ENGAGED // REDLINE READY",
          color: "#ec4899",
          textColor: "text-pink-500",
          shadowColor: "rgba(236, 72, 153, 0.85)",
          borderGlow: "border-pink-500",
          statusPill: "GRID: ALL SYSTEMS GREEN"
        };
      case "GO":
        return {
          label: "GO!",
          subtext: "LIGHTS OUT // HAMMER DOWN",
          color: "#10b981",
          textColor: "text-emerald-400",
          shadowColor: "rgba(16, 185, 129, 0.95)",
          borderGlow: "border-emerald-400",
          statusPill: "LAUNCH INITIATED"
        };
    }
  };

  const config = getStepConfig();

  const handleSkip = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!completedRef.current) {
      completedRef.current = true;
      if (onSkip) onSkip();
      else onComplete();
    }
  };

  return (
    <div 
      className="absolute inset-0 z-50 flex flex-col items-center justify-between p-6 bg-black/85 backdrop-blur-md select-none overflow-hidden animate-in fade-in duration-150"
      id="cyber-countdown-overlay"
      onClick={handleSkip}
    >
      {/* Background Cyber Grid & Vignette */}
      <div className="absolute inset-0 cyber-grid-overlay opacity-30 pointer-events-none" />
      <div className="absolute inset-0 bg-radial-gradient from-transparent via-black/40 to-black/90 pointer-events-none" />

      {/* Sweeping Laser Scanline */}
      <div className="absolute inset-x-0 h-1 bg-gradient-to-r from-transparent via-cyan-400 to-transparent opacity-40 animate-cyber-scanline pointer-events-none" />

      {/* TOP HUD BAR */}
      <div className="w-full max-w-5xl z-10 flex items-center justify-between gap-3 font-mono text-xs">
        <div className="flex items-center gap-2">
          <div className="w-2.5 h-2.5 rounded-full bg-cyan-400 animate-ping" />
          <span className="text-[10px] font-black tracking-widest text-cyan-300 uppercase">
            TIMED CARBON // GRID DISPATCH PROTOCOL
          </span>
        </div>

        {/* Skip action button */}
        <button
          onClick={handleSkip}
          className="px-3 py-1 bg-white/5 hover:bg-white/10 text-slate-400 hover:text-white rounded-lg border border-white/10 transition-colors flex items-center gap-1.5 cursor-pointer text-[10px]"
          title="Skip Countdown (ESC)"
        >
          <span>ESC TO SKIP</span>
          <FastForward className="w-3.5 h-3.5 text-cyan-400" />
        </button>
      </div>

      {/* CENTER STAGE: HIGH-IMPACT ANIMATED COUNTDOWN NUMBER */}
      <div className="relative flex flex-col items-center justify-center my-auto z-10">
        
        {/* Outer Rotating Cyber Tech Gyro Ring */}
        <div 
          key={`ring-${animKey}`}
          className="absolute w-72 h-72 sm:w-80 sm:h-80 rounded-full border-2 border-dashed pointer-events-none animate-cyber-ring"
          style={{ 
            borderColor: config.color,
            boxShadow: `0 0 35px ${config.shadowColor}`
          }}
        />

        {/* Inner Counter-Rotating Hex Brackets */}
        <div className="absolute w-60 h-60 sm:w-68 sm:h-68 rounded-full border border-white/10 pointer-events-none animate-hud-pulse" />

        {/* Corner Holographic Reticle Brackets */}
        <div className="absolute -top-12 -left-12 w-6 h-6 border-t-2 border-l-2 border-cyan-400/80 pointer-events-none" />
        <div className="absolute -top-12 -right-12 w-6 h-6 border-t-2 border-r-2 border-cyan-400/80 pointer-events-none" />
        <div className="absolute -bottom-12 -left-12 w-6 h-6 border-b-2 border-l-2 border-cyan-400/80 pointer-events-none" />
        <div className="absolute -bottom-12 -right-12 w-6 h-6 border-b-2 border-r-2 border-cyan-400/80 pointer-events-none" />

        {/* Glowing Dynamic Number / Text */}
        <div
          key={`num-${animKey}`}
          className={`font-black italic tracking-tighter select-none font-mono ${config.textColor} ${
            step === "GO" ? "text-8xl sm:text-9xl md:text-[11rem] animate-cyber-launch" : "text-9xl sm:text-[11rem] md:text-[13rem] animate-cyber-count"
          }`}
          style={{
            textShadow: `0 0 40px ${config.shadowColor}, 0 0 80px ${config.shadowColor}`,
            filter: `drop-shadow(0 0 25px ${config.color})`
          }}
        >
          {config.label}
        </div>

        {/* Stage Subtext & Mechanical Status */}
        <div 
          key={`sub-${animKey}`}
          className="flex flex-col items-center gap-1.5 mt-2 animate-in fade-in duration-200"
        >
          <span 
            className="text-xs sm:text-sm font-black font-mono tracking-widest uppercase drop-shadow"
            style={{ color: config.color }}
          >
            {config.subtext}
          </span>
          <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-black/60 border border-white/10 text-slate-300">
            {config.statusPill}
          </span>
        </div>

      </div>

      {/* BOTTOM RACE TELEMETRY DOSSIER BAR */}
      <div className="w-full max-w-4xl z-10 bg-black/60 backdrop-blur-md border border-white/10 rounded-2xl p-3.5 flex flex-col sm:flex-row items-center justify-between gap-3 font-mono text-xs">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-cyan-500/10 border border-cyan-500/40 flex items-center justify-center text-cyan-400 font-bold shrink-0">
            <Flag className="w-4 h-4" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-white font-black uppercase tracking-wide">{trackName}</span>
              <span className="text-[9px] px-1.5 py-0.2 rounded bg-cyan-500/20 text-cyan-300 font-bold border border-cyan-500/30">
                {gridSize}-CAR GRID
              </span>
            </div>
            <p className="text-[10px] text-slate-400">
              Pilot: <span className="text-slate-200">{driverName}</span> &bull; Condition: <span className="text-cyan-300">{weather}</span>
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 self-end sm:self-auto text-right">
          <div className="space-y-0.5">
            <span className="text-[9px] text-slate-400 block uppercase">STAGED VEHICLE</span>
            <span className="text-xs font-bold text-white uppercase">{vehicleName}</span>
          </div>
          <div className="px-2.5 py-1 rounded-xl bg-purple-950/60 border border-purple-500/40 text-purple-300 font-black">
            {cprRating} CPR
          </div>
        </div>
      </div>
    </div>
  );
}
