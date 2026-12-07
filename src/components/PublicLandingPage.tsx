import React from "react";
import {
  ArrowRight, Wrench, Trophy, CarFront, Flag, UserRound, Coins, Gem,
  Gauge, Paintbrush, ShieldCheck, ChevronRight, Sparkles, Medal, Zap
} from "lucide-react";
import neoShinjukuImg from "../assets/images/neo_shinjuku_circuit_1794752359714.jpg";
import cyberRingImg from "../assets/images/cyber_ring_speedway_1794752360885.jpg";
import akinaTougeImg from "../assets/images/akina_touge_pass_1794752361713.jpg";
import PublicRacePreview3D from "./track/PublicRacePreview3D";
import Vehicle3DViewer from "./track/Vehicle3DViewer";

type Props = { onGetStarted: () => void; onLogin: () => void };

function SectionLabel({ children }: { children: React.ReactNode }) {
  return <p className="text-[10px] font-mono font-bold uppercase tracking-[.28em] text-cyan-300">{children}</p>;
}

function Panel({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <div className={`rounded-2xl border border-white/10 bg-[#090e18]/90 shadow-xl shadow-black/20 ${className}`}>{children}</div>;
}

export default function PublicLandingPage({ onGetStarted, onLogin }: Props) {
  return (
    <main className="min-h-screen overflow-hidden bg-[#03050a] text-white">
      <header className="sticky top-0 z-30 border-b border-white/10 bg-[#03050a]/90 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-4 sm:px-8">
          <a href="/" aria-label="Timed Carbon home" className="flex items-center gap-2 sm:gap-3 group shrink-0">
            <svg
              viewBox="0 0 48 48"
              className="h-9 w-9 shrink-0 sm:h-10 sm:w-10 transition-transform duration-200 group-hover:scale-105 drop-shadow-[0_0_8px_rgba(6,182,212,0.28)]"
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
          </a>
          <nav className="flex items-center gap-2 sm:gap-5">
            <a href="#customize" className="hidden text-[10px] font-bold uppercase tracking-widest text-slate-400 hover:text-white md:inline">Customize</a>
            <a href="#race" className="hidden text-[10px] font-bold uppercase tracking-widest text-slate-400 hover:text-white md:inline">Race</a>
            <a href="#career" className="hidden text-[10px] font-bold uppercase tracking-widest text-slate-400 hover:text-white md:inline">Career</a>
            <button onClick={onLogin} className="rounded-lg border border-white/15 px-3.5 py-2.5 text-[10px] font-bold uppercase tracking-wider text-slate-200 hover:border-cyan-400/50 sm:px-4">Log in</button>
            <button onClick={onGetStarted} className="rounded-lg bg-cyan-400 px-3.5 py-2.5 text-[10px] font-black uppercase tracking-wider text-slate-950 transition hover:bg-cyan-300 sm:px-5">Play free</button>
          </nav>
        </div>
      </header>

      <section className="relative isolate border-b border-cyan-400/10">
        <div className="absolute inset-0">
          <img src={neoShinjukuImg} alt="" className="h-full w-full object-cover opacity-25" />
          <div className="absolute inset-0 bg-gradient-to-r from-[#03050a] via-[#03050a]/90 to-[#03050a]/55" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#03050a] via-transparent to-[#03050a]/30" />
        </div>
        <div className="relative mx-auto grid max-w-7xl items-center gap-12 px-5 py-16 sm:px-8 sm:py-24 lg:grid-cols-[.9fr_1.1fr]">
          <div>
            <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-cyan-400/25 bg-cyan-400/10 px-3 py-1.5 text-[10px] font-bold uppercase tracking-[.22em] text-cyan-300"><span className="h-1.5 w-1.5 rounded-full bg-cyan-300" /> Online racing game</div>
            <h1 className="max-w-2xl text-4xl font-black uppercase leading-[1.02] tracking-tight sm:text-6xl">Build your driver.<br /><span className="text-cyan-300">Build your legend.</span></h1>
            <p className="mt-6 max-w-xl text-sm leading-7 text-slate-300 sm:text-base">Create your identity, shape your garage, tune every detail, and race your way through a growing motorsport career in Timed Carbon.</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <button onClick={onGetStarted} className="inline-flex items-center gap-2 rounded-lg bg-cyan-400 px-6 py-4 text-xs font-black uppercase tracking-widest text-slate-950 transition hover:bg-cyan-300">Create your driver <ArrowRight className="h-4 w-4" /></button>
              <button onClick={onLogin} className="rounded-lg border border-white/20 bg-white/5 px-6 py-4 text-xs font-bold uppercase tracking-widest text-white hover:bg-white/10">I have an account</button>
            </div>
            <div className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-[10px] font-mono uppercase tracking-wider text-slate-500"><span className="flex items-center gap-2"><UserRound className="h-3.5 w-3.5 text-cyan-300" /> Your driver identity</span><span className="flex items-center gap-2"><CarFront className="h-3.5 w-3.5 text-cyan-300" /> Your personal garage</span><span className="flex items-center gap-2"><Flag className="h-3.5 w-3.5 text-cyan-300" /> Your racing career</span></div>
          </div>

          <div className="relative">
            <div className="absolute -inset-5 rounded-[2rem] bg-cyan-500/10 blur-3xl" />
            <Panel className="relative overflow-hidden border-cyan-300/20">
              <div className="flex items-center justify-between border-b border-white/10 px-4 py-3 sm:px-5">
                <div><p className="text-[9px] font-mono uppercase tracking-[.22em] text-cyan-300">Race control / live preview</p><p className="mt-1 text-xs font-bold uppercase tracking-wider">Neo‑Shinjuku night circuit</p></div>
                <span className="flex items-center gap-1.5 rounded-full border border-rose-400/25 bg-rose-400/10 px-2.5 py-1 text-[9px] font-black uppercase tracking-wider text-rose-300"><span className="h-1.5 w-1.5 animate-pulse rounded-full bg-rose-400" /> Race preview</span>
              </div>
              <div className="relative">
                <PublicRacePreview3D />
                <div className="absolute inset-0 bg-gradient-to-t from-[#050811] via-transparent to-black/10" />
                <div className="absolute bottom-4 left-4 right-4 flex items-end justify-between gap-3">
                  <div><p className="text-[9px] font-mono uppercase tracking-[.2em] text-cyan-300">Featured event</p><h2 className="mt-1 text-xl font-black uppercase sm:text-2xl">Midnight Circuit GP</h2><p className="mt-1 text-[10px] text-slate-300">Street circuit · Night conditions</p></div>
                  <div className="rounded-lg border border-white/15 bg-black/60 px-3 py-2 text-right backdrop-blur"><p className="text-[9px] font-mono text-slate-400">RACE FORMAT</p><p className="text-xs font-black text-white">3 LAPS</p></div>
                </div>
              </div>
              <div className="grid grid-cols-3 divide-x divide-white/10 border-t border-white/10 bg-black/30">
                <div className="p-3 text-center"><p className="text-[9px] font-mono text-slate-500">GRID</p><p className="mt-1 text-sm font-black">MULTI</p></div>
                <div className="p-3 text-center"><p className="text-[9px] font-mono text-slate-500">DISCIPLINE</p><p className="mt-1 text-sm font-black">CIRCUIT</p></div>
                <div className="p-3 text-center"><p className="text-[9px] font-mono text-slate-500">CONDITIONS</p><p className="mt-1 text-sm font-black">NIGHT</p></div>
              </div>
            </Panel>
          </div>
        </div>
      </section>

      <section id="customize" className="mx-auto max-w-7xl px-5 py-16 sm:px-8 sm:py-20">
        <div className="max-w-2xl"><SectionLabel>Make it yours</SectionLabel><h2 className="mt-3 text-3xl font-black uppercase sm:text-4xl">Your identity. Your machine.</h2><p className="mt-4 text-sm leading-6 text-slate-400">Build a driver profile that represents you, then create a garage that feels like your own.</p></div>
        <div className="mt-9 grid gap-5 lg:grid-cols-2">
          <Panel className="overflow-hidden">
            <div className="flex items-center justify-between border-b border-white/10 px-5 py-4"><div><p className="text-[9px] font-mono uppercase tracking-[.22em] text-cyan-300">01 / Driver profile</p><h3 className="mt-1 text-sm font-black uppercase">Customize your identity</h3></div><UserRound className="h-5 w-5 text-cyan-300" /></div>
            <div className="grid gap-5 p-5 sm:grid-cols-[auto_1fr] sm:items-center">
              <div className="relative mx-auto sm:mx-0"><img src="/avatars/01_nova.jpg" alt="Example driver avatar Nova" className="h-28 w-28 rounded-2xl border border-cyan-300/40 object-cover shadow-lg shadow-cyan-950/30" /><span className="absolute -bottom-2 -right-2 rounded-md border border-cyan-300/40 bg-[#07131b] px-2 py-1 text-[9px] font-black uppercase text-cyan-200">LVL 12</span></div>
              <div className="min-w-0"><p className="text-[9px] font-mono uppercase tracking-[.2em] text-slate-500">Driver identity preview</p><h4 className="mt-1 text-2xl font-black uppercase">NOVA_01</h4><p className="mt-1 text-xs text-slate-400">Street specialist · Rookie division</p><div className="mt-4 flex flex-wrap gap-2"><span className="rounded-md border border-white/10 bg-white/5 px-2.5 py-1.5 text-[9px] font-bold uppercase text-slate-300">Avatar selection</span><span className="rounded-md border border-white/10 bg-white/5 px-2.5 py-1.5 text-[9px] font-bold uppercase text-slate-300">Driver title</span><span className="rounded-md border border-white/10 bg-white/5 px-2.5 py-1.5 text-[9px] font-bold uppercase text-slate-300">Profile style</span></div></div>
            </div>
            <div className="border-t border-white/10 bg-black/20 px-5 py-3 text-[10px] text-slate-500">Choose an avatar, set your driver name, and show off your progress.</div>
          </Panel>

          <Panel className="overflow-hidden">
            <div className="flex items-center justify-between border-b border-white/10 px-5 py-4"><div><p className="text-[9px] font-mono uppercase tracking-[.22em] text-cyan-300">02 / Garage workshop</p><h3 className="mt-1 text-sm font-black uppercase">Build your dream garage</h3></div><Wrench className="h-5 w-5 text-cyan-300" /></div>
            <div className="relative">
              <Vehicle3DViewer
              vehicle={{ manufacturer: "Kestrel", model: "667 GT2", cosmetics: { paintColor: "#00d9ff", underglow: "#00d9ff", paintFinish: "metallic", spoiler: "GT Wing", bodyDecals: "Timed Carbon Livery" } }}
              height={208}
              autoRotate
              interactive={false}
              showControls={false}
              lightingPreset="cyber"
              className="rounded-none border-0"
            />
              <div className="absolute inset-0 bg-gradient-to-t from-[#080d14] via-transparent to-transparent" />
              <div className="absolute bottom-3 left-4"><p className="text-[9px] font-mono uppercase tracking-[.2em] text-cyan-300">Featured build</p><h4 className="text-lg font-black uppercase">Apex GT3</h4></div>
              <span className="absolute right-4 top-4 rounded-md border border-cyan-300/30 bg-black/60 px-2.5 py-1.5 text-[9px] font-black uppercase text-cyan-200 backdrop-blur">Class A</span>
            </div>
            <div className="grid grid-cols-3 divide-x divide-white/10 border-t border-white/10">
              <div className="p-3 text-center"><Gauge className="mx-auto h-4 w-4 text-cyan-300" /><p className="mt-1 text-[9px] font-mono text-slate-500">PERFORMANCE</p><p className="text-xs font-black">TUNE</p></div>
              <div className="p-3 text-center"><Paintbrush className="mx-auto h-4 w-4 text-cyan-300" /><p className="mt-1 text-[9px] font-mono text-slate-500">APPEARANCE</p><p className="text-xs font-black">DECALS</p></div>
              <div className="p-3 text-center"><ShieldCheck className="mx-auto h-4 w-4 text-cyan-300" /><p className="mt-1 text-[9px] font-mono text-slate-500">COMPONENTS</p><p className="text-xs font-black">UPGRADES</p></div>
            </div>
          </Panel>
        </div>
        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <div className="flex items-center gap-4 rounded-xl border border-white/10 bg-white/[.025] p-4"><div className="h-24 w-32 shrink-0 overflow-hidden rounded-lg"><Vehicle3DViewer
              vehicle={{ manufacturer: "Tetsuo", model: "Type-R 4-Rotor", cosmetics: { paintColor: "#10b981", underglow: "#10b981", paintFinish: "metallic", spoiler: "GT Wing" } }}
              height={96}
              autoRotate
              interactive={false}
              showControls={false}
              lightingPreset="cyber"
              className="h-full rounded-lg"
            /></div><div><p className="text-[9px] font-mono uppercase tracking-wider text-slate-500">Collection preview</p><h3 className="mt-1 text-sm font-black uppercase">Expand your lineup</h3><p className="mt-1 text-xs text-slate-400">Collect different builds and find your favorite setup.</p></div></div>
          <div className="flex items-center gap-4 rounded-xl border border-white/10 bg-white/[.025] p-4"><div className="flex h-20 w-28 shrink-0 items-center justify-center rounded-lg border border-cyan-400/20 bg-cyan-400/5"><Sparkles className="h-8 w-8 text-cyan-300" /></div><div><p className="text-[9px] font-mono uppercase tracking-wider text-slate-500">Personal styling</p><h3 className="mt-1 text-sm font-black uppercase">Make every detail count</h3><p className="mt-1 text-xs text-slate-400">Fine-tune the look with visual customization and decals.</p></div></div>
        </div>
      </section>

      <section id="race" className="border-y border-white/5 bg-[#070b13] py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-5 sm:px-8">
          <div className="flex flex-wrap items-end justify-between gap-4"><div><SectionLabel>Take your place on the grid</SectionLabel><h2 className="mt-3 text-3xl font-black uppercase sm:text-4xl">Choose your circuit. Chase the line.</h2></div><p className="max-w-md text-xs leading-5 text-slate-400">Race through distinct environments, improve your performance, and push toward the next division.</p></div>
          <div className="mt-8 grid gap-4 md:grid-cols-3">
            {[{name:"Cyber-Ring Speedway",img:cyberRingImg,desc:"High-speed circuit racing",tag:"SPEED"},{name:"Akina Touge Pass",img:akinaTougeImg,desc:"Mountain road time attack",tag:"TECHNIQUE"},{name:"Neo‑Shinjuku",img:neoShinjukuImg,desc:"Neon-lit street competition",tag:"STREET"}].map(track => <article key={track.name} className="group overflow-hidden rounded-xl border border-white/10 bg-black/30"><div className="relative overflow-hidden"><img src={track.img} alt={track.name + " racing circuit"} className="h-44 w-full object-cover transition duration-500 group-hover:scale-105" /><span className="absolute left-3 top-3 rounded bg-black/70 px-2 py-1 text-[9px] font-black tracking-widest text-cyan-300">{track.tag}</span></div><div className="p-4"><h3 className="text-sm font-black uppercase">{track.name}</h3><p className="mt-1 text-xs text-slate-400">{track.desc}</p></div></article>)}
          </div>
        </div>
      </section>

      <section id="career" className="mx-auto max-w-7xl px-5 py-16 sm:px-8 sm:py-20">
        <div className="max-w-2xl"><SectionLabel>Every race moves you forward</SectionLabel><h2 className="mt-3 text-3xl font-black uppercase sm:text-4xl">Build a career. Earn your rewards.</h2><p className="mt-4 text-sm leading-6 text-slate-400">Progress through career events, earn in-game currency, unlock new opportunities, and build a reputation on the grid.</p></div>
        <Panel className="mt-8 overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 px-5 py-4"><div><p className="text-[9px] font-mono uppercase tracking-[.22em] text-cyan-300">Driver dashboard / example</p><h3 className="mt-1 text-sm font-black uppercase">Career progression</h3></div><span className="rounded-md border border-emerald-400/20 bg-emerald-400/10 px-2.5 py-1 text-[9px] font-bold uppercase tracking-wider text-emerald-300">Rookie division</span></div>
          <div className="grid gap-5 p-5 lg:grid-cols-[1fr_1.2fr]">
            <div className="space-y-4">
              <div className="flex items-center justify-between rounded-xl border border-white/10 bg-black/25 p-4"><div className="flex items-center gap-3"><span className="rounded-lg bg-amber-400/10 p-2.5 text-amber-300"><Coins className="h-5 w-5" /></span><div><p className="text-[9px] font-mono uppercase text-slate-500">Credits</p><p className="text-xl font-black tabular-nums">12,450 <span className="text-[10px] font-bold text-slate-500">CR</span></p></div></div><span className="text-[9px] font-bold uppercase text-emerald-300">Earn in races</span></div>
              <div className="flex items-center justify-between rounded-xl border border-white/10 bg-black/25 p-4"><div className="flex items-center gap-3"><span className="rounded-lg bg-cyan-400/10 p-2.5 text-cyan-300"><Gem className="h-5 w-5" /></span><div><p className="text-[9px] font-mono uppercase text-slate-500">Premium currency</p><p className="text-xl font-black tabular-nums">240 <span className="text-[10px] font-bold text-slate-500">TOKENS</span></p></div></div><span className="text-[9px] font-bold uppercase text-cyan-300">Special rewards</span></div>
              <div className="rounded-xl border border-white/10 bg-black/25 p-4"><div className="flex items-center justify-between"><p className="text-[9px] font-mono uppercase tracking-wider text-slate-500">Driver level</p><p className="text-xs font-black">12 / 20</p></div><div className="mt-3 h-2 overflow-hidden rounded-full bg-white/10"><div className="h-full w-[62%] rounded-full bg-gradient-to-r from-cyan-500 to-blue-400" /></div><p className="mt-2 text-[10px] text-slate-500">Progress toward your next driver level</p></div>
            </div>
            <div className="rounded-xl border border-white/10 bg-black/20 p-4 sm:p-5">
              <div className="flex items-center justify-between gap-3"><div><p className="text-[9px] font-mono uppercase tracking-[.2em] text-cyan-300">Career path</p><h4 className="mt-1 text-base font-black uppercase">The road to the top</h4></div><Trophy className="h-6 w-6 text-amber-300" /></div>
              <div className="mt-5 space-y-4">
                {[{n:"01",title:"Rookie Circuit",detail:"Learn the tracks and earn your first rewards",done:true},{n:"02",title:"Club Competition",detail:"Build your rating and upgrade your car",done:true},{n:"03",title:"Proving Grounds",detail:"Take on tougher opponents and new events",done:false},{n:"04",title:"Elite Championship",detail:"Compete for top honors on the grid",done:false}].map(step => <div key={step.n} className="flex gap-3"><div className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border text-[10px] font-black ${step.done ? "border-cyan-300/40 bg-cyan-300/10 text-cyan-200" : "border-white/10 bg-white/5 text-slate-500"}`}>{step.done ? <ShieldCheck className="h-4 w-4" /> : step.n}</div><div className="min-w-0 flex-1 border-b border-white/5 pb-3"><div className="flex flex-wrap items-center justify-between gap-2"><p className="text-xs font-black uppercase">{step.title}</p>{step.done && <span className="text-[8px] font-bold uppercase tracking-wider text-emerald-300">Complete</span>}</div><p className="mt-1 text-[10px] text-slate-500">{step.detail}</p></div></div>)}
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2 border-t border-white/10 bg-black/20 px-5 py-3 text-[9px] text-slate-500"><Zap className="h-3.5 w-3.5 text-cyan-300" /> Currency and progression values shown are illustrative interface previews, not live account balances.</div>
        </Panel>
      </section>

      <section className="border-t border-white/5 bg-[#070b13] px-5 py-16 text-center sm:px-8 sm:py-20">
        <div className="mx-auto max-w-3xl"><SectionLabel>Your driver story starts here</SectionLabel><h2 className="mt-3 text-3xl font-black uppercase sm:text-5xl">Ready to take the grid?</h2><p className="mx-auto mt-4 max-w-xl text-sm leading-6 text-slate-400">Create your driver profile, start building your garage, and begin your career in the world of Timed Carbon.</p><button onClick={onGetStarted} className="mt-7 inline-flex items-center gap-2 rounded-lg bg-cyan-400 px-7 py-4 text-xs font-black uppercase tracking-widest text-slate-950 transition hover:bg-cyan-300">Start playing free <ArrowRight className="h-4 w-4" /></button></div>
      </section>
      <footer className="border-t border-white/10 px-5 py-7 text-center text-[10px] font-mono uppercase tracking-wider text-slate-600">© 2026 Timed Carbon · Online racing game · Neo‑Shinjuku Motorsport</footer>
    </main>
  );
}
