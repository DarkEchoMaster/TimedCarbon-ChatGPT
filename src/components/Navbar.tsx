/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from "react";
import { useGame } from "../context/GameContext";
import { 
  Flag, Car, Box, ArrowRightLeft, Users, FileText, User, Wallet, 
  Flame, Gem, Coins, Plus, Bell, Sparkles, Wrench, Trophy, ShieldCheck,
  Volume2, VolumeX, Music, SlidersHorizontal, RotateCcw, Home, Compass, Package,
  Waves
} from "lucide-react";
import RacerAvatar from "./RacerAvatar";
import {
  getAudioSettings,
  updateAudioSettings,
  subscribeAudioSettings,
  resetAudioSettings,
  GlobalAudioSettings
} from "../utils/audioSettings";
import { synthMusic } from "../utils/synthMusic";
import { ambientRacingAudio } from "../utils/ambientRacingAudio";
import { engineAudio } from "../utils/engineAudio";

interface NavbarProps {
  onOpenNotifications?: () => void;
  isDirectoryOpen?: boolean;
  onToggleDirectory?: () => void;
}

// Prefetch view chunks on hover/focus for near-instantaneous tab transitions
const prefetchViewChunk = (id: string) => {
  switch (id) {
    case "race":
    case "track":
      import("./views/TrackSimulatorView");
      break;
    case "garage":
      import("./views/GarageView");
      break;
    case "workshop":
    case "inventory":
    case "parts":
      import("./views/PartsWorkshopView");
      break;
    case "collection":
      import("./views/CollectionView");
      break;
    case "marketplace":
    case "trading":
      import("./views/MarketplaceView");
      break;
    case "crews":
      import("./views/CrewsView");
      break;
    case "story":
      import("./views/StoryView");
      break;
    case "competitive":
      import("./views/CompetitiveView");
      break;
    case "contracts":
    case "packs":
      import("./views/FactoryShowroomView");
      break;
    case "profile":
      import("./views/ProfileView");
      break;
    case "wallet":
      import("./views/WalletView");
      break;
    default:
      break;
  }
};

export default function Navbar({ onOpenNotifications, isDirectoryOpen = false, onToggleDirectory }: NavbarProps) {
  const { playerProfile, activeTab, setActiveTab, goBackTab } = useGame();
  const [isAudioMenuOpen, setIsAudioMenuOpen] = useState(false);
  const [audioSettings, setAudioSettings] = useState<GlobalAudioSettings>(() => getAudioSettings());
  const audioMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const unsub = subscribeAudioSettings((next) => setAudioSettings(next));
    return unsub;
  }, []);

  useEffect(() => {
    if (!isAudioMenuOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (audioMenuRef.current && !audioMenuRef.current.contains(e.target as Node)) {
        setIsAudioMenuOpen(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setIsAudioMenuOpen(false);
    };
    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("keydown", handleKey);
    };
  }, [isAudioMenuOpen]);

  const isAllMuted =
    audioSettings.musicMuted && audioSettings.sfxMuted && audioSettings.ambientMuted;
  const isAmbientActive =
    !audioSettings.ambientMuted && audioSettings.ambientVolume > 0.005;

  const handleToggleAmbientQuick = () => {
    const nextMuted = !audioSettings.ambientMuted;
    const nextVolume =
      !nextMuted && audioSettings.ambientVolume <= 0.005 ? 0.36 : audioSettings.ambientVolume;
    updateAudioSettings({ ambientMuted: nextMuted, ambientVolume: nextVolume });
    if (!nextMuted) {
      ambientRacingAudio.ensureStarted();
    }
  };

  const handleAmbientVolumeChange = (val: number) => {
    const norm = Math.max(0, Math.min(1, val / 100));
    updateAudioSettings({
      ambientVolume: norm,
      ambientMuted: norm === 0 ? true : false
    });
    if (norm > 0) {
      ambientRacingAudio.ensureStarted();
    }
  };

  const handleToggleMusicMute = () => {
    const nextMuted = !audioSettings.musicMuted;
    updateAudioSettings({ musicMuted: nextMuted });
    if (!nextMuted) {
      synthMusic.ensureStarted();
    }
  };

  const handleMusicVolumeChange = (val: number) => {
    const norm = Math.max(0, Math.min(1, val / 100));
    updateAudioSettings({
      musicVolume: norm,
      musicMuted: norm === 0 ? true : false
    });
    if (norm > 0) {
      synthMusic.ensureStarted();
    }
  };

  const handleToggleSfxMute = () => {
    updateAudioSettings({ sfxMuted: !audioSettings.sfxMuted });
  };

  const handleSfxVolumeChange = (val: number) => {
    const norm = Math.max(0, Math.min(1, val / 100));
    updateAudioSettings({
      sfxVolume: norm,
      sfxMuted: norm === 0 ? true : false
    });
  };

  const handleToggleAllMute = () => {
    const targetMute = !isAllMuted;
    updateAudioSettings({
      musicMuted: targetMute,
      sfxMuted: targetMute,
      ambientMuted: targetMute
    });
    if (!targetMute) {
      synthMusic.ensureStarted();
      ambientRacingAudio.ensureStarted();
    }
  };

  const handleTestSfx = () => {
    if (audioSettings.sfxMuted) {
      updateAudioSettings({ sfxMuted: false });
    }
    engineAudio.playSfxPreview();
  };

  const navItems = [
    { id: "home", label: "HOME", icon: Home },
    { id: "race", label: "RACE", icon: Flag },
    { id: "garage", label: "GARAGE", icon: Car },
    { id: "workshop", label: "INVENTORY", icon: Package },
    { id: "competitive", label: "RANKS", icon: Trophy },
    { id: "contracts", label: "SHOWROOM", icon: ShieldCheck, hasBadge: true },
    { id: "marketplace", label: "TRADING", icon: ArrowRightLeft },
    { id: "collection", label: "COLLECTION", icon: Box },
    { id: "crews", label: "CREWS", icon: Users },
    { id: "story", label: "MISSIONS", icon: FileText },
    { id: "profile", label: "PROFILE", icon: User },
    { id: "wallet", label: "WALLET", icon: Wallet }
  ];

  return (
    <header className="sticky top-0 z-50 w-full bg-[#030611]/95 backdrop-blur-md border-b border-white/10 select-none">
      <div className="max-w-7xl mx-auto px-2.5 sm:px-4 md:px-6 py-2.5">
        
        {/* TOP ROW: Logo & Profile Icon with XP Widget (at the top of the header) */}
        <div className="flex items-center justify-between gap-2 sm:gap-3 min-w-0">
          
          {/* TIMED CARBON Cyber-City Skyline Emblem & Display Wordmark */}
          <button
            type="button"
            className="flex items-center gap-1.5 sm:gap-3 cursor-pointer group min-w-0 shrink text-left focus:outline-none whitespace-nowrap"
            onClick={() => setActiveTab("home")}
            id="nav-logo"
            title="Timed Carbon — Cyber City Exotic Motorsport"
          >
            {/* Cyber-City Skyline & Expressway Crest */}
            <svg
              viewBox="0 0 48 48"
              className="w-7 h-7 min-[390px]:w-8 min-[390px]:h-8 sm:w-10 sm:h-10 shrink-0 transition-transform duration-200 group-hover:scale-105 drop-shadow-[0_0_8px_rgba(6,182,212,0.28)]"
              fill="none"
              aria-hidden="true"
            >
              <defs>
                <linearGradient id="tc-cyber-border" x1="4" y1="4" x2="44" y2="44" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stopColor="#38bdf8" />
                  <stop offset="55%" stopColor="#a855f7" />
                  <stop offset="100%" stopColor="#ef4444" />
                </linearGradient>
                <linearGradient id="tc-sky-glow" x1="24" y1="6" x2="24" y2="34" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stopColor="#050714" />
                  <stop offset="65%" stopColor="#1e1b4b" stopOpacity="0.85" />
                  <stop offset="100%" stopColor="#06b6d4" stopOpacity="0.35" />
                </linearGradient>
                <linearGradient id="tc-highway-grad" x1="24" y1="30" x2="24" y2="44" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stopColor="#a855f7" stopOpacity="0.3" />
                  <stop offset="100%" stopColor="#030611" />
                </linearGradient>
                <clipPath id="tc-crest-clip">
                  <polygon points="12,3 36,3 45,12 45,36 36,45 12,45 3,36 3,12" />
                </clipPath>
              </defs>

              {/* Clipped Cyber Sky & Cityscape Interior */}
              <g clipPath="url(#tc-crest-clip)">
                {/* Night Sky Base */}
                <rect x="3" y="3" width="42" height="42" fill="url(#tc-sky-glow)" />

                {/* Horizon Neon Ring / Cyber Sun Halo */}
                <circle cx="24" cy="29" r="10.5" fill="#a855f7" fillOpacity="0.16" />
                <path d="M12 30H36" stroke="#38bdf8" strokeWidth="1" strokeOpacity="0.7" />

                {/* Left Arcology Megatower */}
                <path d="M6 30V18H10V15H14V30H6Z" fill="#090d1f" stroke="#312e81" strokeWidth="0.7" />
                <line x1="8.5" y1="20" x2="8.5" y2="27" stroke="#a855f7" strokeWidth="1.2" strokeLinecap="round" />
                <line x1="11.5" y1="17.5" x2="11.5" y2="27" stroke="#38bdf8" strokeWidth="0.9" strokeOpacity="0.75" />

                {/* Center Cyber Spire Tower */}
                <line x1="24" y1="7" x2="24" y2="11" stroke="#38bdf8" strokeWidth="1.1" />
                <circle cx="24" cy="7" r="1.2" fill="#ef4444" />
                <path d="M17 30V13L20.5 10.5H27.5L31 13V30H17Z" fill="#070a18" stroke="#1e293b" strokeWidth="0.75" />
                {/* Twin Vertical Neon Strips */}
                <line x1="21.5" y1="13" x2="21.5" y2="28" stroke="#06b6d4" strokeWidth="1.3" strokeLinecap="round" />
                <line x1="26.5" y1="13" x2="26.5" y2="28" stroke="#a855f7" strokeWidth="1.3" strokeLinecap="round" />
                {/* Horizontal Cyber Floors */}
                <line x1="19" y1="16.5" x2="29" y2="16.5" stroke="#38bdf8" strokeWidth="0.8" strokeOpacity="0.55" />
                <line x1="19" y1="21" x2="29" y2="21" stroke="#a855f7" strokeWidth="0.8" strokeOpacity="0.45" />

                {/* Right Stepped Cyber Tower */}
                <path d="M34 30V16H38.5V19.5H42V30H34Z" fill="#090d1f" stroke="#312e81" strokeWidth="0.7" />
                <line x1="36.5" y1="18.5" x2="36.5" y2="27" stroke="#06b6d4" strokeWidth="1.2" strokeLinecap="round" />
                <line x1="39.8" y1="22" x2="39.8" y2="27" stroke="#ef4444" strokeWidth="0.9" strokeOpacity="0.85" />

                {/* Expressway Perspective Deck */}
                <polygon points="3,30 45,30 45,45 3,45" fill="url(#tc-highway-grad)" />
                {/* Speed Guardrails converging toward skyline */}
                <line x1="20" y1="30" x2="7" y2="44" stroke="#06b6d4" strokeWidth="1.6" strokeLinecap="round" />
                <line x1="28" y1="30" x2="41" y2="44" stroke="#a855f7" strokeWidth="1.6" strokeLinecap="round" />
                {/* Center Perspective Race Lane */}
                <line x1="24" y1="31.5" x2="24" y2="34.5" stroke="#ef4444" strokeWidth="1.3" strokeLinecap="round" />
                <line x1="24" y1="37" x2="24" y2="42.5" stroke="#38bdf8" strokeWidth="1.5" strokeLinecap="round" />
              </g>

              {/* Outer Chamfered Cyber Frame */}
              <polygon
                points="12,3 36,3 45,12 45,36 36,45 12,45 3,36 3,12"
                stroke="url(#tc-cyber-border)"
                strokeWidth="1.6"
              />
              {/* Precision Inner Corner Ticks */}
              <path d="M13 6H35" stroke="#38bdf8" strokeOpacity="0.3" strokeWidth="0.8" />
            </svg>

            {/* Cyber City Display Wordmark Lockup */}
            <div className="flex flex-col leading-none min-w-0">
              <div className="flex items-baseline gap-1 sm:gap-1.5 font-display truncate">
                <span className="text-[12px] min-[380px]:text-[13.5px] sm:text-[19px] font-black tracking-[0.04em] sm:tracking-[0.13em] bg-gradient-to-b from-white via-slate-100 to-cyan-200 bg-clip-text text-transparent uppercase">
                  TIMED
                </span>
                <span className="text-[12px] min-[380px]:text-[13.5px] sm:text-[19px] font-extrabold tracking-[0.06em] sm:tracking-[0.16em] bg-gradient-to-r from-[#38bdf8] via-[#a855f7] to-[#ef4444] bg-clip-text text-transparent uppercase group-hover:brightness-110 transition-all">
                  CARBON
                </span>
              </div>
              <div className="hidden sm:flex items-center gap-1.5 mt-1">
                <span className="w-3 h-[2px] rounded-full bg-gradient-to-r from-[#06b6d4] to-[#a855f7]" />
                <span className="text-[8px] font-mono font-semibold tracking-[0.24em] text-slate-400 uppercase">
                  NEO-SHINJUKU // SERIES
                </span>
                <span className="w-1.5 h-[2px] rounded-full bg-[#ef4444]/90" />
              </div>
            </div>
          </button>

          {/* TOP RIGHT: Profile Icon with LVL & XP Widget + Volume + Pilot Customization */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              id="nav-profile-widget"
              onClick={() => setActiveTab("profile")}
              className="flex items-center gap-1.5 sm:gap-2 bg-[#0b1020] hover:bg-[#11182d] border border-white/15 hover:border-cyan-400/60 h-8 min-[390px]:h-9 px-1.5 sm:px-2.5 rounded-xl cursor-pointer transition-colors group shrink-0 text-left"
              title="Open Pilot Profile & View Level & XP Progression"
            >
              <RacerAvatar
                src={playerProfile.avatarUrl}
                size="sm"
                className="w-6 h-6 min-[390px]:w-7 min-[390px]:h-7 rounded-lg shadow shrink-0"
              />

              <div className="flex flex-col sm:flex-row sm:items-center gap-0.5 sm:gap-1.5 pr-0.5 leading-none">
                <div className="flex items-center gap-1">
                  <span className="text-[9px] sm:text-[10px] font-mono font-black tracking-wider text-cyan-300 group-hover:text-cyan-200 transition-colors whitespace-nowrap">
                    LVL {playerProfile.level}
                  </span>
                  <span className="hidden sm:inline text-slate-600 text-[9px] font-mono">•</span>
                </div>
                <span className="text-[8.5px] sm:text-[10px] font-mono tabular-nums text-slate-200 font-bold tracking-tight whitespace-nowrap">
                  {playerProfile.xp.toLocaleString()} XP
                </span>
                {/* Micro XP Progress Bar */}
                <div className="w-10 sm:w-12 h-1 bg-black/60 rounded-full overflow-hidden border border-white/10 hidden md:block">
                  <div 
                    className="h-full bg-cyan-400 rounded-full"
                    style={{ width: `${Math.min(100, Math.round((playerProfile.xp / (playerProfile.nextLevelXp || 1)) * 100))}%` }}
                  />
                </div>
              </div>
            </button>

            {/* Subtle Global Ambient Racing Audio Quick-Toggle */}
            <button
              type="button"
              id="nav-ambient-audio-toggle"
              onClick={handleToggleAmbientQuick}
              aria-pressed={isAmbientActive}
              aria-label={isAmbientActive ? "Mute Ambient Racing Audio" : "Enable Ambient Racing Audio"}
              title={
                isAmbientActive
                  ? "Ambient Racing Soundscape: ON (Click to mute)"
                  : "Ambient Racing Soundscape: OFF (Click to enable)"
              }
              className={`flex items-center justify-center gap-1.5 h-8 min-[390px]:h-9 px-2 sm:px-2.5 rounded-xl border text-[10px] font-mono font-semibold tracking-wider transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                isAmbientActive
                  ? "bg-cyan-500/[0.08] hover:bg-cyan-500/[0.14] border-cyan-500/35 text-cyan-200/90"
                  : "bg-white/[0.03] hover:bg-white/[0.07] border-white/10 text-slate-500 hover:text-slate-300"
              }`}
            >
              <Waves className={`w-3.5 h-3.5 shrink-0 ${isAmbientActive ? "text-cyan-400" : "text-slate-500"}`} />
              <span className="hidden md:inline uppercase">
                {isAmbientActive ? "AMBIENT" : "AMB OFF"}
              </span>
              <span
                aria-hidden="true"
                className="flex items-end gap-[2px] h-2.5 shrink-0"
              >
                <span
                  className={`w-[2px] rounded-full transition-all ${
                    isAmbientActive ? "h-1.5 bg-cyan-400/90 animate-pulse" : "h-1 bg-slate-600/70"
                  }`}
                />
                <span
                  className={`w-[2px] rounded-full transition-all ${
                    isAmbientActive ? "h-2.5 bg-purple-400/90 animate-pulse" : "h-1 bg-slate-600/70"
                  }`}
                  style={isAmbientActive ? { animationDelay: "180ms" } : undefined}
                />
                <span
                  className={`w-[2px] rounded-full transition-all ${
                    isAmbientActive ? "h-2 bg-cyan-300/90 animate-pulse" : "h-1 bg-slate-600/70"
                  }`}
                  style={isAmbientActive ? { animationDelay: "360ms" } : undefined}
                />
              </span>
            </button>

            {/* Global Audio Settings Toggle & Mixer Popover */}
            <div className="relative shrink-0" ref={audioMenuRef}>
              <button
                type="button"
                id="nav-audio-toggle"
                onClick={() => {
                  if (!audioSettings.musicMuted) {
                    synthMusic.ensureStarted();
                  }
                  if (!audioSettings.ambientMuted) {
                    ambientRacingAudio.ensureStarted();
                  }
                  setIsAudioMenuOpen((prev) => !prev);
                }}
                aria-expanded={isAudioMenuOpen}
                aria-haspopup="dialog"
                aria-label="Global Audio Settings"
                className={`flex items-center justify-center gap-1.5 w-8 h-8 min-[390px]:w-9 min-[390px]:h-9 sm:w-auto sm:h-auto sm:px-2.5 sm:py-2 rounded-xl border text-xs font-mono font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  isAudioMenuOpen
                    ? "bg-cyan-500/20 border-cyan-400 text-cyan-200"
                    : isAllMuted
                    ? "bg-rose-950/60 border-rose-500/40 text-rose-300 hover:border-rose-400"
                    : "bg-white/5 hover:bg-white/10 border-white/15 hover:border-cyan-400/50 text-slate-200"
                }`}
                title="Global Audio Settings (Synth-Wave Music, Ambient Racing & SFX)"
              >
                {isAllMuted ? (
                  <VolumeX className="w-4 h-4 text-rose-400 shrink-0" />
                ) : (
                  <Volume2 className="w-4 h-4 text-cyan-400 shrink-0" />
                )}
                <span className="hidden sm:inline">AUDIO</span>
                <SlidersHorizontal className="w-3 h-3 text-slate-400 hidden md:inline shrink-0" />
              </button>

              {isAudioMenuOpen && (
                <div
                  id="nav-audio-popover"
                  role="dialog"
                  aria-label="Global Audio Settings"
                  className="fixed left-3 right-3 top-14 sm:absolute sm:left-auto sm:right-0 sm:top-full sm:mt-2 sm:w-80 rounded-2xl bg-[#070b18]/98 backdrop-blur-xl border border-cyan-500/35 shadow-[0_20px_50px_rgba(0,0,0,0.8)] p-4 z-50 space-y-4"
                >
                  {/* Mixer Header */}
                  <div className="flex items-center justify-between pb-2.5 border-b border-white/10">
                    <div>
                      <h3 className="text-xs font-display font-bold tracking-wider text-white uppercase">
                        Audio Settings
                      </h3>
                      <p className="text-[11px] text-slate-400">
                        Global soundtrack &amp; racing telemetry audio
                      </p>
                    </div>
                    <button
                      type="button"
                      id="nav-audio-mute-all"
                      onClick={handleToggleAllMute}
                      className={`px-2.5 py-1.5 rounded-lg text-[11px] font-mono font-bold border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        isAllMuted
                          ? "bg-cyan-500/20 border-cyan-400/60 text-cyan-300 hover:bg-cyan-500/30"
                          : "bg-white/5 border-white/15 text-slate-300 hover:text-white hover:border-rose-400/50"
                      }`}
                    >
                      {isAllMuted ? "Unmute All" : "Mute All"}
                    </button>
                  </div>

                  {/* Channel 1: Synth-Wave Background Music */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <button
                        type="button"
                        id="nav-audio-music-mute"
                        onClick={handleToggleMusicMute}
                        className="flex items-center gap-2 text-left group cursor-pointer"
                        title={audioSettings.musicMuted ? "Unmute Synth-Wave Music" : "Mute Synth-Wave Music"}
                      >
                        <span className={`p-1.5 rounded-lg border transition-colors ${
                          audioSettings.musicMuted
                            ? "bg-rose-500/15 border-rose-500/40 text-rose-400"
                            : "bg-purple-500/20 border-purple-400/50 text-purple-300"
                        }`}>
                          {audioSettings.musicMuted ? <VolumeX className="w-3.5 h-3.5" /> : <Music className="w-3.5 h-3.5" />}
                        </span>
                        <div className="leading-tight">
                          <span className="text-xs font-semibold text-white block group-hover:text-cyan-300 transition-colors">
                            Synth-Wave Music
                          </span>
                          <span className="text-[10px] font-mono text-slate-400">
                            {audioSettings.musicMuted ? "Muted" : "Neo-Shinjuku 118 BPM"}
                          </span>
                        </div>
                      </button>

                      <span className="text-xs font-mono font-bold tabular-nums text-purple-300">
                        {audioSettings.musicMuted ? "0%" : `${Math.round(audioSettings.musicVolume * 100)}%`}
                      </span>
                    </div>

                    <input
                      id="nav-audio-music-slider"
                      type="range"
                      min={0}
                      max={100}
                      value={audioSettings.musicMuted ? 0 : Math.round(audioSettings.musicVolume * 100)}
                      onChange={(e) => handleMusicVolumeChange(Number(e.target.value))}
                      aria-label="Synth-Wave Music Volume"
                      className="w-full h-1.5 rounded-lg appearance-none cursor-pointer bg-slate-800 accent-purple-500"
                    />
                  </div>

                  {/* Channel 2: Racing Sound Effects */}
                  <div className="space-y-2 pt-2 border-t border-white/10">
                    <div className="flex items-center justify-between gap-2">
                      <button
                        type="button"
                        id="nav-audio-sfx-mute"
                        onClick={handleToggleSfxMute}
                        className="flex items-center gap-2 text-left group cursor-pointer"
                        title={audioSettings.sfxMuted ? "Unmute Racing SFX" : "Mute Racing SFX"}
                      >
                        <span className={`p-1.5 rounded-lg border transition-colors ${
                          audioSettings.sfxMuted
                            ? "bg-rose-500/15 border-rose-500/40 text-rose-400"
                            : "bg-cyan-500/20 border-cyan-400/50 text-cyan-300"
                        }`}>
                          {audioSettings.sfxMuted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
                        </span>
                        <div className="leading-tight">
                          <span className="text-xs font-semibold text-white block group-hover:text-cyan-300 transition-colors">
                            Racing Sound Effects
                          </span>
                          <span className="text-[10px] font-mono text-slate-400">
                            {audioSettings.sfxMuted ? "Muted" : "Engines, Shifts & Turbos"}
                          </span>
                        </div>
                      </button>

                      <span className="text-xs font-mono font-bold tabular-nums text-cyan-300">
                        {audioSettings.sfxMuted ? "0%" : `${Math.round(audioSettings.sfxVolume * 100)}%`}
                      </span>
                    </div>

                    <input
                      id="nav-audio-sfx-slider"
                      type="range"
                      min={0}
                      max={100}
                      value={audioSettings.sfxMuted ? 0 : Math.round(audioSettings.sfxVolume * 100)}
                      onChange={(e) => handleSfxVolumeChange(Number(e.target.value))}
                      aria-label="Racing Sound Effects Volume"
                      className="w-full h-1.5 rounded-lg appearance-none cursor-pointer bg-slate-800 accent-cyan-400"
                    />
                  </div>

                  {/* Channel 3: Cyberpunk Ambient Racing Atmosphere */}
                  <div className="space-y-2 pt-2 border-t border-white/10">
                    <div className="flex items-center justify-between gap-2">
                      <button
                        type="button"
                        id="nav-audio-ambient-mute"
                        onClick={handleToggleAmbientQuick}
                        className="flex items-center gap-2 text-left group cursor-pointer"
                        title={audioSettings.ambientMuted ? "Unmute Ambient Racing Atmosphere" : "Mute Ambient Racing Atmosphere"}
                      >
                        <span className={`p-1.5 rounded-lg border transition-colors ${
                          audioSettings.ambientMuted
                            ? "bg-rose-500/15 border-rose-500/40 text-rose-400"
                            : "bg-emerald-500/20 border-emerald-400/50 text-emerald-300"
                        }`}>
                          {audioSettings.ambientMuted ? <VolumeX className="w-3.5 h-3.5" /> : <Waves className="w-3.5 h-3.5" />}
                        </span>
                        <div className="leading-tight">
                          <span className="text-xs font-semibold text-white block group-hover:text-cyan-300 transition-colors">
                            Ambient Racing Audio
                          </span>
                          <span className="text-[10px] font-mono text-slate-400">
                            {audioSettings.ambientMuted ? "Muted" : "Pass-Bys, Wind & Neon Hum"}
                          </span>
                        </div>
                      </button>

                      <span className="text-xs font-mono font-bold tabular-nums text-emerald-300">
                        {audioSettings.ambientMuted ? "0%" : `${Math.round(audioSettings.ambientVolume * 100)}%`}
                      </span>
                    </div>

                    <input
                      id="nav-audio-ambient-slider"
                      type="range"
                      min={0}
                      max={100}
                      value={audioSettings.ambientMuted ? 0 : Math.round(audioSettings.ambientVolume * 100)}
                      onChange={(e) => handleAmbientVolumeChange(Number(e.target.value))}
                      aria-label="Ambient Racing Audio Volume"
                      className="w-full h-1.5 rounded-lg appearance-none cursor-pointer bg-slate-800 accent-emerald-400"
                    />
                  </div>

                  {/* Footer Actions */}
                  <div className="pt-2.5 border-t border-white/10 flex items-center justify-between gap-2">
                    <button
                      type="button"
                      id="nav-audio-test-sfx"
                      onClick={handleTestSfx}
                      className="px-3 py-1.5 rounded-lg bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-400/40 text-cyan-300 text-[11px] font-mono font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      Test Engine SFX
                    </button>
                    <button
                      type="button"
                      id="nav-audio-reset"
                      onClick={() => resetAudioSettings()}
                      className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-slate-400 hover:text-white text-[11px] font-mono transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <RotateCcw className="w-3 h-3" />
                      <span>Reset</span>
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Quick Pilot Roster Page Launcher Button */}
            <button
              type="button"
              id="nav-pilot-locker-btn"
              aria-label="Pilot Identity Roster & Customization"
              onClick={() => (activeTab === "pilot-locker" ? goBackTab() : setActiveTab("pilot-locker"))}
              className={`flex items-center justify-center w-8 h-8 min-[390px]:w-9 min-[390px]:h-9 sm:w-auto sm:h-auto sm:p-2 rounded-xl border transition-colors shrink-0 cursor-pointer ${
                activeTab === "pilot-locker"
                  ? "bg-cyan-500/20 border-cyan-400 text-cyan-200"
                  : "bg-white/5 hover:bg-white/10 border-white/10 text-slate-400 hover:text-white"
              }`}
              title="50-Pilot Identity Roster & Achievement Locker"
            >
              <Sparkles className="w-4 h-4 text-cyan-400 shrink-0" />
            </button>
          </div>
        </div>

        {/* MIDDLE ROW: Three Currencies underneath Logo and Profile */}
        <div className="mt-2 pt-2 border-t border-white/5 flex items-center justify-between gap-2 overflow-x-auto scrollbar-none py-0.5">
          <div className="flex items-center gap-2 w-full justify-between sm:justify-start">
            
            {/* FUEL CAPSULE (Purple) */}
            <div 
              onClick={() => setActiveTab("wallet")}
              className="flex-1 sm:flex-initial flex items-center gap-1.5 sm:gap-2 bg-[#170e2b] border border-purple-500/40 hover:border-purple-400 px-2.5 sm:px-3 py-1 rounded-xl cursor-pointer transition-all shadow-[0_0_12px_rgba(168,85,247,0.2)] justify-center sm:justify-start"
              title="Fuel reserves for races and sprints"
            >
              <div className="w-4 h-4 sm:w-5 sm:h-5 rounded-full bg-purple-500/20 flex items-center justify-center text-purple-400 shrink-0">
                <Flame className="w-3 h-3 sm:w-3.5 sm:h-3.5 fill-purple-400 text-purple-300" />
              </div>
              <div className="flex flex-col leading-none">
                <span className="text-[11px] sm:text-xs font-black font-mono text-white tracking-tight">
                  {(playerProfile.fuel || 1200).toLocaleString()}
                </span>
                <span className="text-[7px] sm:text-[8px] font-mono font-bold text-purple-400 tracking-wider">
                  FUEL
                </span>
              </div>
            </div>

            {/* CRYSTALS CAPSULE (Cyan) */}
            <div 
              onClick={() => setActiveTab("wallet")}
              className="flex-1 sm:flex-initial flex items-center gap-1.5 sm:gap-2 bg-[#081a29] border border-cyan-500/40 hover:border-cyan-400 px-2.5 sm:px-3 py-1 rounded-xl cursor-pointer transition-all shadow-[0_0_12px_rgba(6,182,212,0.2)] justify-center sm:justify-start"
              title="Crystal Balance"
            >
              <div className="w-4 h-4 sm:w-5 sm:h-5 rounded-full bg-cyan-500/20 flex items-center justify-center text-cyan-400 shrink-0">
                <Gem className="w-3 h-3 sm:w-3.5 sm:h-3.5 fill-cyan-400/30 text-cyan-400" />
              </div>
              <div className="flex flex-col leading-none">
                <span className="text-[11px] sm:text-xs font-black font-mono text-white tracking-tight tabular-nums">
                  {Math.round(playerProfile.crystalBalance ?? 850).toLocaleString()}
                </span>
                <span className="text-[7px] sm:text-[8px] font-mono font-bold text-cyan-400 tracking-wider">
                  CRYSTALS
                </span>
              </div>
            </div>

            {/* CREDITS CAPSULE (Gold / Amber) */}
            <div 
              onClick={() => setActiveTab("wallet")}
              className="flex-1 sm:flex-initial flex items-center gap-1.5 sm:gap-2 bg-[#251d08] border border-amber-500/40 hover:border-amber-400 px-2.5 sm:px-3 py-1 rounded-xl cursor-pointer transition-all shadow-[0_0_12px_rgba(245,158,11,0.2)] justify-center sm:justify-start"
              title="Credits earned through victories"
            >
              <div className="w-4 h-4 sm:w-5 sm:h-5 rounded-full bg-amber-500/20 flex items-center justify-center text-amber-400 shrink-0">
                <Coins className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-amber-400" />
              </div>
              <div className="flex flex-col leading-none">
                <span className="text-[11px] sm:text-xs font-black font-mono text-white tracking-tight">
                  {(playerProfile.credits || 24850).toLocaleString()}
                </span>
                <span className="text-[7px] sm:text-[8px] font-mono font-bold text-amber-400 tracking-wider">
                  CREDITS
                </span>
              </div>
            </div>

          </div>

          <div className="hidden md:flex items-center gap-1.5 text-[10px] font-mono text-slate-400 shrink-0">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400"></span>
            <span>VAULT SYNCED</span>
          </div>
        </div>

        {/* BOTTOM ROW: Horizontal Navigation Menu with Icons + All Pages Navigator */}
        <div className="relative mt-2.5 pt-2 border-t border-white/5">
          <nav
            aria-label="Main Menu"
            className="flex items-center gap-1.5 overflow-x-auto scrollbar-none flex-nowrap px-0.5 py-0.5"
          >
            {onToggleDirectory && (
              <button
                id="nav-all-pages-toggle"
                type="button"
                onClick={onToggleDirectory}
                aria-expanded={isDirectoryOpen}
                className={`shrink-0 min-w-[70px] min-h-[46px] py-1.5 px-2.5 flex flex-col items-center justify-center gap-1 rounded-xl transition-all cursor-pointer relative select-none border ${
                  isDirectoryOpen
                    ? "bg-purple-500/20 border-purple-400 text-purple-200"
                    : "bg-white/[0.04] hover:bg-white/10 border-white/10 text-slate-300 hover:text-white"
                }`}
                title="Browse All Pages & Sections (Ctrl+K)"
              >
                <Compass className={`w-4.5 h-4.5 ${isDirectoryOpen ? "text-purple-300" : "text-cyan-400"}`} />
                <span className="text-[10px] font-black font-mono tracking-wider uppercase whitespace-nowrap">
                  ALL PAGES
                </span>
              </button>
            )}

            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive =
                activeTab === item.id ||
                (item.id === "race" && activeTab === "track") ||
                (item.id === "workshop" && (activeTab === "parts" || activeTab === "inventory")) ||
                (item.id === "marketplace" && activeTab === "trading") ||
                (item.id === "contracts" && activeTab === "packs");
              return (
                <button
                  key={item.id}
                  id={`nav-tab-${item.id}`}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  onMouseEnter={() => prefetchViewChunk(item.id)}
                  onFocus={() => prefetchViewChunk(item.id)}
                  className={`shrink-0 lg:shrink lg:flex-1 min-w-[68px] lg:min-w-0 min-h-[46px] py-1.5 px-2 flex flex-col items-center justify-center gap-1 rounded-xl transition-all cursor-pointer relative select-none ${
                    isActive
                      ? "bg-cyan-500/15 border border-cyan-400 text-cyan-300 shadow-[0_0_15px_rgba(6,182,212,0.35)]"
                      : "text-slate-400 hover:text-slate-200 hover:bg-white/5 border border-transparent"
                  }`}
                >
                  <div className="relative">
                    <Icon className={`w-4.5 h-4.5 transition-colors ${isActive ? "text-cyan-400" : "text-slate-400"}`} />
                    {item.hasBadge && (
                      <span className="absolute -top-0.5 -right-1.5 w-1.5 h-1.5 rounded-full bg-cyan-400" />
                    )}
                  </div>
                  <span className={`text-[10px] font-black font-mono tracking-wider uppercase whitespace-nowrap ${
                    isActive ? "text-cyan-300 font-extrabold" : "text-slate-400"
                  }`}>
                    {item.label}
                  </span>

                  {/* Bottom Active Glow Underline */}
                  {isActive && (
                    <span className="absolute -bottom-0.5 left-2 right-2 h-0.5 bg-gradient-to-r from-transparent via-cyan-400 to-transparent rounded-full shadow-[0_0_6px_#06b6d4]" />
                  )}
                </button>
              );
            })}
          </nav>
        </div>


      </div>
    </header>
  );
}
