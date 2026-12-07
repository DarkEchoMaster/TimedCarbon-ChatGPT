import React from "react";
import { ArrowRight, Gauge, Wrench, Trophy, Users, ShieldCheck, CarFront, Flag } from "lucide-react";
import neoShinjukuImg from "../assets/images/neo_shinjuku_circuit_1794752359714.jpg";
import cyberRingImg from "../assets/images/cyber_ring_speedway_1794752360885.jpg";
import akinaTougeImg from "../assets/images/akina_touge_pass_1794752361713.jpg";

type Props = { onGetStarted: () => void; onLogin: () => void };

export default function PublicLandingPage({ onGetStarted, onLogin }: Props) {
  return (
    <main className="min-h-screen overflow-hidden bg-[#030308] text-white">
      <header className="relative z-10 mx-auto flex max-w-7xl items-center justify-between px-5 py-5 sm:px-8">
        <a href="/" className="text-xl font-black italic tracking-[.18em]">TIMED <span className="text-cyan-400">CARBON</span></a>
        <nav className="flex items-center gap-3"><a href="#gameplay" className="hidden text-xs font-bold uppercase tracking-wider text-slate-300 hover:text-white sm:inline">Explore</a><button onClick={onLogin} className="rounded-lg border border-white/15 px-4 py-2.5 text-xs font-bold uppercase tracking-wider text-slate-200 hover:border-cyan-400/60">Log in</button><button onClick={onGetStarted} className="rounded-lg bg-cyan-400 px-4 py-2.5 text-xs font-black uppercase tracking-wider text-slate-950 hover:bg-cyan-300">Play free</button></nav>
      </header>
      <section className="relative isolate border-y border-cyan-400/10">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_70%_30%,rgba(8,145,178,.22),transparent_55%),radial-gradient(ellipse_at_15%_80%,rgba(126,34,206,.16),transparent_45%)]" />
        <div className="relative mx-auto grid max-w-7xl items-center gap-10 px-5 py-20 sm:px-8 sm:py-28 lg:grid-cols-[1.05fr_.95fr]">
          <div><p className="mb-5 inline-flex items-center gap-2 rounded-full border border-cyan-400/25 bg-cyan-400/10 px-3 py-1.5 text-[10px] font-bold uppercase tracking-[.22em] text-cyan-300"><span className="h-1.5 w-1.5 rounded-full bg-cyan-300" /> Online motorsport experience</p>
            <h1 className="max-w-3xl text-4xl font-black uppercase leading-[1.05] tracking-tight sm:text-6xl">Your next race starts <span className="text-cyan-300">here.</span></h1>
            <p className="mt-6 max-w-xl text-base leading-7 text-slate-300 sm:text-lg">Enter an online racing game built around your driver career. Collect cars, tune performance, customize your ride, and take on the circuits of Neo‑Shinjuku.</p>
            <div className="mt-8 flex flex-wrap gap-3"><button onClick={onGetStarted} className="inline-flex items-center gap-2 rounded-lg bg-cyan-400 px-6 py-4 text-xs font-black uppercase tracking-widest text-slate-950 transition hover:bg-cyan-300">Create your driver <ArrowRight className="h-4 w-4" /></button><button onClick={onLogin} className="rounded-lg border border-white/20 bg-white/5 px-6 py-4 text-xs font-bold uppercase tracking-widest text-white hover:bg-white/10">I have an account</button></div>
            <p className="mt-4 text-[11px] text-slate-500">Start your driver profile and build your career from the ground up.</p>
          </div>
          <div className="relative"><div className="absolute -inset-5 rounded-[2rem] bg-cyan-500/10 blur-3xl" /><div className="relative overflow-hidden rounded-2xl border border-cyan-300/25 bg-[#090e18] shadow-2xl shadow-cyan-950/40"><img src={neoShinjukuImg} alt="Neo-Shinjuku street racing circuit at night" className="h-64 w-full object-cover sm:h-80" /><div className="absolute inset-0 bg-gradient-to-t from-[#050810] via-transparent to-transparent" /><div className="absolute bottom-0 left-0 p-6"><p className="text-[10px] font-mono uppercase tracking-[.25em] text-cyan-300">Featured circuit</p><h2 className="mt-1 text-2xl font-black uppercase">Neo‑Shinjuku GP</h2><p className="mt-1 text-xs text-slate-300">Street lights. Tight lines. Full throttle.</p></div></div></div>
        </div>
      </section>
      <section id="gameplay" className="mx-auto max-w-7xl px-5 py-16 sm:px-8 sm:py-20">
        <div className="max-w-2xl"><p className="text-[10px] font-mono font-bold uppercase tracking-[.25em] text-cyan-300">More than the finish line</p><h2 className="mt-3 text-3xl font-black uppercase sm:text-4xl">Build your name on the grid</h2><p className="mt-4 text-sm leading-6 text-slate-400">Grow a driver career with a garage and a machine that evolve as you race.</p></div>
        <div className="mt-9 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[{icon:CarFront,title:"Build your garage",body:"Collect vehicles and shape a lineup that fits your racing style."},{icon:Wrench,title:"Tune every detail",body:"Upgrade components and customize the look of your car."},{icon:Flag,title:"Race the circuits",body:"Take on distinct venues and progress through your racing career."},{icon:Trophy,title:"Earn your reputation",body:"Complete objectives, claim rewards, and move up as a driver."}].map(item => <article key={item.title} className="rounded-xl border border-white/10 bg-white/[.035] p-5"><item.icon className="h-6 w-6 text-cyan-300" /><h3 className="mt-4 text-sm font-black uppercase tracking-wide">{item.title}</h3><p className="mt-2 text-xs leading-5 text-slate-400">{item.body}</p></article>)}
        </div>
      </section>
      <section className="border-y border-white/5 bg-[#070b13] py-16"><div className="mx-auto max-w-7xl px-5 sm:px-8"><div className="flex flex-wrap items-end justify-between gap-4"><div><p className="text-[10px] font-mono uppercase tracking-[.25em] text-cyan-300">Find your line</p><h2 className="mt-2 text-3xl font-black uppercase">Three ways to hit the grid</h2></div><p className="max-w-md text-xs leading-5 text-slate-400">Explore the environments waiting in the Timed Carbon motorsport world.</p></div><div className="mt-8 grid gap-4 md:grid-cols-3">
        {[{name:"Cyber-Ring Speedway",img:cyberRingImg,desc:"High-speed circuit racing"},{name:"Akina Touge Pass",img:akinaTougeImg,desc:"Mountain road time attack"},{name:"Neo‑Shinjuku",img:neoShinjukuImg,desc:"Neon-lit street competition"}].map(track => <article key={track.name} className="overflow-hidden rounded-xl border border-white/10 bg-black/30"><img src={track.img} alt={track.name + " racing circuit"} className="h-44 w-full object-cover" /><div className="p-4"><h3 className="text-sm font-black uppercase">{track.name}</h3><p className="mt-1 text-xs text-slate-400">{track.desc}</p></div></article>)}
        </div></div></section>
      <section className="mx-auto max-w-5xl px-5 py-20 text-center sm:px-8"><p className="text-[10px] font-mono uppercase tracking-[.25em] text-cyan-300">Your driver story begins now</p><h2 className="mt-3 text-3xl font-black uppercase sm:text-5xl">Ready to take the grid?</h2><p className="mx-auto mt-4 max-w-xl text-sm leading-6 text-slate-400">Create your account, build your garage, and start progressing through the world of Timed Carbon.</p><button onClick={onGetStarted} className="mt-7 inline-flex items-center gap-2 rounded-lg bg-cyan-400 px-7 py-4 text-xs font-black uppercase tracking-widest text-slate-950 hover:bg-cyan-300">Start playing <ArrowRight className="h-4 w-4" /></button></section>
      <footer className="border-t border-white/10 px-5 py-7 text-center text-[10px] font-mono uppercase tracking-wider text-slate-600">© 2026 Timed Carbon · Online racing game · Neo‑Shinjuku Motorsport</footer>
    </main>
  );
}