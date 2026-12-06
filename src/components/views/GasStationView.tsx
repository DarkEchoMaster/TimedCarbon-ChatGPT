import React from "react";
import { ArrowLeft, Flag, Flame, Gauge, Trophy, CalendarCheck, Route } from "lucide-react";
import { useGame } from "../../context/GameContext";

export default function GasStationView() {
  const { playerProfile, setActiveTab } = useGame();
  const fuel = playerProfile.fuel ?? 0;

  const earningRoutes = [
    {
      title: "Race events",
      description: "Take to the track and earn fuel rewards from race results.",
      action: "Find a race",
      icon: Flag,
      tab: "race"
    },
    {
      title: "Daily missions",
      description: "Complete your daily objectives to collect fuel and other rewards.",
      action: "View missions",
      icon: CalendarCheck,
      tab: "home"
    },
    {
      title: "Driving challenges",
      description: "Build your driving record by completing career challenges.",
      action: "Explore career",
      icon: Trophy,
      tab: "career"
    }
  ];

  return (
    <main className="mx-auto w-full max-w-5xl space-y-6 py-5 sm:py-8">
      <button
        type="button"
        onClick={() => setActiveTab("home")}
        className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-400 transition-colors hover:text-white"
      >
        <ArrowLeft className="h-4 w-4" /> Back to dashboard
      </button>

      <section className="relative overflow-hidden rounded-3xl border border-cyan-400/20 bg-gradient-to-br from-cyan-950/60 via-[#080d1b] to-[#080d1b] p-6 sm:p-8">
        <div className="absolute -right-8 -top-10 opacity-[0.07]">
          <Flame className="h-56 w-56 text-cyan-300" />
        </div>
        <div className="relative flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-[10px] font-mono font-bold uppercase tracking-[.28em] text-cyan-300">Timed Carbon · Fuel services</p>
            <h1 className="mt-2 text-3xl font-black tracking-tight text-white sm:text-4xl">Gas Station</h1>
            <p className="mt-2 max-w-xl text-sm leading-relaxed text-slate-400">
              Keep your next race ready. Fuel is earned by racing and completing in-game objectives.
            </p>
          </div>
          <div className="relative min-w-[190px] rounded-2xl border border-cyan-300/25 bg-black/30 p-5">
            <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-widest text-cyan-300">
              <Flame className="h-4 w-4" /> Available fuel
            </div>
            <p className="mt-2 text-4xl font-black tabular-nums text-white">{fuel.toLocaleString()}</p>
            <p className="mt-1 text-[10px] text-slate-500">Your current balance</p>
          </div>
        </div>
      </section>

      <section className="space-y-3">
        <div>
          <p className="text-[10px] font-mono font-bold uppercase tracking-[.22em] text-slate-500">Refuel through gameplay</p>
          <h2 className="mt-1 text-xl font-black text-white">Earn fuel on the road</h2>
        </div>
        <div className="grid gap-3 md:grid-cols-3">
          {earningRoutes.map((route) => {
            const Icon = route.icon;
            return (
              <article key={route.title} className="flex flex-col rounded-2xl border border-white/10 bg-white/[0.025] p-5">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-cyan-400/20 bg-cyan-400/10 text-cyan-300">
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="mt-4 text-sm font-bold text-white">{route.title}</h3>
                <p className="mt-2 flex-1 text-xs leading-relaxed text-slate-400">{route.description}</p>
                <button
                  type="button"
                  onClick={() => setActiveTab(route.tab)}
                  className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-xl border border-cyan-400/25 bg-cyan-400/10 px-3 py-2.5 text-xs font-bold text-cyan-200 transition-colors hover:bg-cyan-400/20"
                >
                  {route.action} <Gauge className="h-3.5 w-3.5" />
                </button>
              </article>
            );
          })}
        </div>
      </section>

      <div className="flex items-start gap-3 rounded-2xl border border-white/10 bg-white/[0.02] p-4">
        <Route className="mt-0.5 h-4 w-4 shrink-0 text-cyan-300" />
        <p className="text-[11px] leading-relaxed text-slate-500">
          Fuel is a gameplay reward and cannot be purchased directly. Complete races, daily missions, and driving challenges to build your balance.
        </p>
      </div>
    </main>
  );
}
