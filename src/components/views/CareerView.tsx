import React, { useEffect, useMemo, useState } from "react";
import { useGame } from "../../context/GameContext";
import { CalendarDays, Trophy, Flag, Coins, Lock, CheckCircle2, ChevronRight, Gauge, Wrench, CarFront, Crown, Gift } from "lucide-react";

const CHAPTERS = [
  { title: "First Gear", days: "01–07", unlockDay: 1, level: 1, reward: 1200, races: 1, rival: "Mara Voss", story: "You arrive in Neo-Shinjuku with an empty garage and no reputation. Mechanic Mara Voss offers a small welcome contract and points you toward the local driving circuit.", objective: "Complete your first race and establish your driver profile." },
  { title: "Street Reputation", days: "08–14", unlockDay: 8, level: 2, reward: 1600, races: 3, rival: "Kai Mercer", story: "Your first results get noticed. Kai Mercer, a local street-racing regular, challenges your place in the scene. Prove you can finish what you start.", objective: "Reach driver level 2 and complete three races." },
  { title: "New Territory", days: "15–21", unlockDay: 15, level: 3, reward: 2000, races: 5, rival: "The Eastline Crew", story: "The Eastline Crew controls the industrial district circuits. New routes open, but earning access means putting together a consistent run of results.", objective: "Reach driver level 3 and complete five races." },
  { title: "Rookie Championship", days: "22–28", unlockDay: 22, level: 4, reward: 3000, races: 8, rival: "Kai Mercer", story: "The rookie championship brings the city's rising drivers together. Kai returns with a faster build and something to prove.", objective: "Reach driver level 4 and complete eight races." },
  { title: "The Workshop", days: "29–35", unlockDay: 29, level: 5, reward: 3500, races: 11, rival: "Mara Voss", story: "Mara introduces the deeper side of the craft: balancing grip, power, and reliability. Your next step is building a car that suits your driving style.", objective: "Reach driver level 5 and complete eleven races." },
  { title: "Crew Wars", days: "36–42", unlockDay: 36, level: 6, reward: 4000, races: 14, rival: "Eastline Crew", story: "Rival crews begin competing for city influence. Your results can shift the balance, and every event becomes a chance to build your name.", objective: "Reach driver level 6 and complete fourteen races." },
  { title: "The Underground", days: "43–49", unlockDay: 43, level: 7, reward: 4500, races: 17, rival: "The Night Circuit", story: "The underground scene opens its invitation-only events. Competition is tighter, payouts improve, and small mistakes cost positions.", objective: "Reach driver level 7 and complete seventeen races." },
  { title: "The Syndicate", days: "50–56", unlockDay: 50, level: 8, reward: 5000, races: 20, rival: "Adrian Cross", story: "Adrian Cross and the Syndicate begin buying influence across the city. Mara asks you to help keep independent racing alive.", objective: "Reach driver level 8 and complete twenty races." },
  { title: "High Stakes", days: "57–63", unlockDay: 57, level: 9, reward: 6000, races: 23, rival: "Syndicate Works", story: "The Syndicate raises the stakes with longer events and tougher fields. Your garage and race craft are tested over multiple rounds.", objective: "Reach driver level 9 and complete twenty-three races." },
  { title: "The Takeover", days: "64–70", unlockDay: 64, level: 10, reward: 7000, races: 26, rival: "Adrian Cross", story: "The city championship becomes a battle for the future of the scene. Cross puts his strongest drivers on the grid to stop your run.", objective: "Reach driver level 10 and complete twenty-six races." },
  { title: "Last Chance", days: "71–77", unlockDay: 71, level: 11, reward: 8500, races: 30, rival: "Kai Mercer", story: "Old rivals return for one final qualifier. Kai has changed his approach, and the two of you settle the rivalry on the track.", objective: "Reach driver level 11 and complete thirty races." },
  { title: "World Championship", days: "78–90", unlockDay: 78, level: 12, reward: 12000, races: 35, rival: "Adrian Cross", story: "The season finale brings the underground's best drivers together. Your journey from an unknown newcomer reaches its defining race against Adrian Cross.", objective: "Reach driver level 12 and complete thirty-five races." }
];

export default function CareerView() {
  const { playerProfile, vehicles, claimCareerReward, setActiveTab, dailyMissions, careerRaceCount } = useGame();
  const [startDate, setStartDate] = useState<number>(() => {
    try {
      const saved = localStorage.getItem("timedcarbon_campaign_start_v1");
      if (saved && Number.isFinite(Number(saved))) return Number(saved);
      const now = Date.now();
      localStorage.setItem("timedcarbon_campaign_start_v1", String(now));
      return now;
    } catch { return Date.now(); }
  });
  const [claimed, setClaimed] = useState(0);
  const day = Math.min(90, Math.max(1, Math.floor((Date.now() - startDate) / 86400000) + 1));
  const week = Math.min(12, Math.ceil(day / 7));
  const current = CHAPTERS[week - 1];
  const ownedCount = vehicles.filter(v => v.owner === "Player").length;
  const completedDaily = dailyMissions.filter(m => m.isCompleted).length;
  const progress = Math.min(100, Math.round(((playerProfile.level || 1) / 12) * 100));
  const starterClaimed = useMemo(() => {
    try { return localStorage.getItem("timedcarbon_career_starter_claimed") === "true"; } catch { return false; }
  }, [claimed]);
  const chapterReady = (chapter: typeof CHAPTERS[number]) =>
    day >= chapter.unlockDay && (playerProfile.level || 1) >= chapter.level && careerRaceCount >= chapter.races;
  const claimStarter = () => {
    if (starterClaimed) return;
    if (claimCareerReward("career-starter-contract", 8000, 100)) {
      try { localStorage.setItem("timedcarbon_career_starter_claimed", "true"); } catch {}
      setClaimed(v => v + 1);
    }
  };
  const claimChapter = (index: number) => {
    const chapter = CHAPTERS[index];
    if (!chapterReady(chapter)) return;
    if (claimCareerReward(`career-chapter-${index + 1}`, chapter.reward, 250)) setClaimed(v => v + 1);
  };

  return (
    <main className="max-w-6xl mx-auto py-5 sm:py-8 space-y-6" id="career-campaign">
      <section className="rounded-3xl overflow-hidden border border-cyan-400/20 bg-gradient-to-br from-[#101a2a] via-[#090e1b] to-[#090611] p-5 sm:p-7">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5">
          <div className="max-w-2xl">
            <div className="flex items-center gap-2 text-[10px] font-bold tracking-[.28em] uppercase text-cyan-300"><CalendarDays className="w-4 h-4" /> 90-Day Career Season</div>
            <h1 className="mt-3 text-3xl sm:text-5xl font-black tracking-tight text-white">THE UNDERGROUND</h1>
            <p className="mt-3 text-sm leading-relaxed text-slate-300">Start with an empty garage, earn your first credits, build a car, and climb through twelve chapters of rivalries and championships. Chapters unlock over the season, and earlier chapters remain available to catch up.</p>
          </div>
          <div className="grid grid-cols-2 gap-3 min-w-[220px]">
            <div className="rounded-2xl border border-white/10 bg-black/30 p-3"><p className="text-[10px] uppercase text-slate-500">Season day</p><p className="text-2xl font-black text-white tabular-nums">{day}<span className="text-sm text-slate-500"> / 90</span></p></div>
            <div className="rounded-2xl border border-white/10 bg-black/30 p-3"><p className="text-[10px] uppercase text-slate-500">Chapter</p><p className="text-2xl font-black text-cyan-300 tabular-nums">{week}<span className="text-sm text-slate-500"> / 12</span></p></div>
          </div>
        </div>
        <div className="mt-6">
          <div className="flex justify-between text-[11px] text-slate-400 mb-2"><span>Driver progression</span><span>Level {playerProfile.level || 1} · {progress}%</span></div>
          <div className="h-2 rounded-full bg-black/60 overflow-hidden"><div className="h-full rounded-full bg-gradient-to-r from-cyan-400 to-blue-500" style={{ width: `${progress}%` }} /></div>
        </div>
      </section>

      <section className="grid md:grid-cols-3 gap-3">
        <div className="rounded-2xl border border-amber-400/20 bg-amber-400/[0.05] p-4 md:col-span-2">
          <div className="flex items-start justify-between gap-3">
            <div><p className="text-[10px] font-bold tracking-[.2em] uppercase text-amber-300">Mara's welcome contract</p><h2 className="mt-1 text-lg font-black text-white">Get your first car on the road</h2><p className="mt-1 text-xs leading-relaxed text-slate-400">Your garage starts empty by design. Claim this one-time contract reward, then use your credits to choose a vehicle. No car is automatically assigned to you.</p></div>
            <Gift className="w-7 h-7 text-amber-300 shrink-0" />
          </div>
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <span className="font-mono text-sm font-bold text-amber-200">+8,000 CR · +100 XP</span>
            <button type="button" onClick={claimStarter} disabled={starterClaimed} className="px-4 py-2.5 rounded-xl bg-amber-300 hover:bg-amber-200 disabled:bg-white/10 disabled:text-slate-500 text-black text-xs font-black transition-colors">{starterClaimed ? "CONTRACT CLAIMED" : "CLAIM STARTER CONTRACT"}</button>
          </div>
        </div>
        <div className="rounded-2xl border border-white/10 bg-white/[0.025] p-4">
          <p className="text-[10px] uppercase tracking-[.2em] text-slate-500">Your career</p>
          <div className="mt-3 flex justify-between"><span className="text-xs text-slate-400">Owned vehicles</span><b className="text-white">{ownedCount}</b></div>
          <div className="mt-2 flex justify-between"><span className="text-xs text-slate-400">Credits</span><b className="text-amber-200">{(playerProfile.credits || 0).toLocaleString()} CR</b></div>
          <div className="mt-2 flex justify-between"><span className="text-xs text-slate-400">Races completed</span><b className="text-white">{careerRaceCount}</b></div>
          <div className="mt-2 flex justify-between"><span className="text-xs text-slate-400">Daily missions complete</span><b className="text-white">{completedDaily}/{dailyMissions.length}</b></div>
          <button type="button" onClick={() => setActiveTab(ownedCount === 0 ? "contracts" : "garage")} className="mt-4 w-full rounded-xl border border-cyan-400/30 bg-cyan-400/10 px-3 py-2 text-xs font-bold text-cyan-200 hover:bg-cyan-400/20">{ownedCount === 0 ? "Browse first cars" : "Open garage"} <ChevronRight className="inline w-3.5 h-3.5" /></button>
        </div>
      </section>

      <section className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <button onClick={() => setActiveTab("race")} className="rounded-2xl border border-cyan-400/20 bg-cyan-400/[.05] p-4 text-left hover:bg-cyan-400/10"><Flag className="w-5 h-5 text-cyan-300"/><h3 className="mt-2 text-sm font-black text-white">Race payouts</h3><p className="mt-1 text-xs text-slate-400">Earn credits from race finishes and improve your driver level.</p></button>
        <button onClick={() => setActiveTab("story")} className="rounded-2xl border border-white/10 bg-white/[.025] p-4 text-left hover:bg-white/[.06]"><CalendarDays className="w-5 h-5 text-emerald-300"/><h3 className="mt-2 text-sm font-black text-white">Daily missions</h3><p className="mt-1 text-xs text-slate-400">Complete and claim daily objectives for credits and supplies.</p></button>
        <button onClick={() => setActiveTab("competitive")} className="rounded-2xl border border-white/10 bg-white/[.025] p-4 text-left hover:bg-white/[.06]"><Trophy className="w-5 h-5 text-amber-300"/><h3 className="mt-2 text-sm font-black text-white">Championships</h3><p className="mt-1 text-xs text-slate-400">Compete for larger payouts and seasonal standings.</p></button>
        <button onClick={() => setActiveTab("workshop")} className="rounded-2xl border border-white/10 bg-white/[.025] p-4 text-left hover:bg-white/[.06]"><Wrench className="w-5 h-5 text-purple-300"/><h3 className="mt-2 text-sm font-black text-white">Sell spare parts</h3><p className="mt-1 text-xs text-slate-400">Trade unwanted parts for additional credits.</p></button>
      </section>

      <section className="space-y-3">
        <div className="flex items-end justify-between gap-3"><div><p className="text-[10px] uppercase tracking-[.2em] text-cyan-300">Season storyline</p><h2 className="text-xl font-black text-white">12 chapters · 90 days</h2></div><span className="text-[10px] text-slate-500">Current: Week {week}</span></div>
        <div className="grid md:grid-cols-2 gap-3">
          {CHAPTERS.map((chapter, index) => {
            const unlocked = day >= chapter.unlockDay;
            const ready = chapterReady(chapter);
            const wasClaimed = (() => { try { return localStorage.getItem("timedcarbon_career_claimed_rewards")?.includes(`career-chapter-${index + 1}`) ?? false; } catch { return false; } })();
            return <article key={chapter.title} className={`rounded-2xl border p-4 ${unlocked ? "border-white/10 bg-white/[.025]" : "border-white/5 bg-black/20 opacity-60"}`}>
              <div className="flex items-start justify-between gap-3">
                <div><p className="text-[10px] uppercase tracking-[.18em] text-slate-500">Chapter {String(index + 1).padStart(2,"0")} · Days {chapter.days}</p><h3 className="mt-1 text-base font-black text-white">{chapter.title}</h3></div>
                {wasClaimed ? <CheckCircle2 className="w-5 h-5 text-emerald-300"/> : unlocked ? <Flag className="w-5 h-5 text-cyan-300"/> : <Lock className="w-5 h-5 text-slate-600"/>}
              </div>
              <p className="mt-3 text-xs leading-relaxed text-slate-400">{chapter.story}</p>
              <div className="mt-3 rounded-xl bg-black/30 p-3"><p className="text-[10px] uppercase tracking-wider text-slate-500">Chapter objective</p><p className="mt-1 text-xs text-slate-200">{chapter.objective}</p><p className="mt-2 text-[10px] text-slate-500">Featured rival / contact: <span className="text-slate-300">{chapter.rival}</span></p></div>
              <div className="mt-3 flex items-center justify-between gap-2"><span className="text-xs font-mono font-bold text-amber-200">+{chapter.reward.toLocaleString()} CR</span><button type="button" disabled={!ready || wasClaimed} onClick={() => claimChapter(index)} className="rounded-lg px-3 py-2 text-[10px] font-black bg-cyan-400 text-slate-950 hover:bg-cyan-300 disabled:bg-white/5 disabled:text-slate-500">{wasClaimed ? "REWARD CLAIMED" : !unlocked ? "COMING SOON" : !ready ? (playerProfile.level || 1) < chapter.level ? `REACH LEVEL ${chapter.level}` : `COMPLETE ${chapter.races} RACES` : "CLAIM CHAPTER REWARD"}</button></div>
            </article>;
          })}
        </div>
      </section>
      <p className="text-[10px] leading-relaxed text-slate-500">Season timing and reward claims are currently saved in this browser. A production multiplayer economy needs server-side player records and reward validation so progress and credits sync safely across devices.</p>
    </main>
  );
}
