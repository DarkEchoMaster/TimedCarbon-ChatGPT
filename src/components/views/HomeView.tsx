/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useGame } from "../../context/GameContext";
import Vehicle3DViewer from "../track/Vehicle3DViewer";
import Vehicle3DThumbnail from "../track/Vehicle3DThumbnail";
import CollapsibleSection from "../ui/CollapsibleSection";
import neoShinjukuImg from "../../assets/images/neo_shinjuku_circuit_1794752359714.jpg";
import cyberRingImg from "../../assets/images/cyber_ring_speedway_1794752360885.jpg";
import akinaTougeImg from "../../assets/images/akina_touge_pass_1794752361713.jpg";
import metroDragImg from "../../assets/images/metro_drag_strip_1794752362388.jpg";
import {
  Gauge,
  Copy,
  ShieldCheck,
  ChevronRight,
  ChevronLeft,
  Trophy,
  Flag,
  Layers,
  Rotate3d,
  ArrowLeft,
  Car
} from "lucide-react";
import { useState } from "react";

export default function HomeView() {
  const {
    vehicles,
    setActiveTab,
    setSelectedVehicleId,
    startRacing,
    dailyMissions,
    dailyStreak,
    botChallenges
  } = useGame();
  const [copied, setCopied] = useState(false);
  const [heroCarIndex, setHeroCarIndex] = useState(0);
  const [showRaceModal, setShowRaceModal] = useState(false);
  const [active3DCardId, setActive3DCardId] = useState<string | null>(null);

  const [homeManufacturer, setHomeManufacturer] = useState("All");
  const [homeModel, setHomeModel] = useState("All");
  const [homeClass, setHomeClass] = useState("All");
  const [homeSort, setHomeSort] = useState("Token ID");

  const heroFeaturedIds = [428, 235, 949, 1559, 2107, 2366, 2961];
  const heroFeaturedCars = heroFeaturedIds
    .map((id) => vehicles.find((v) => v.tokenId === id))
    .filter(Boolean) as typeof vehicles;
  const currentHeroCar = heroFeaturedCars[heroCarIndex] || vehicles[0];
  const ownedVehicleCount = vehicles.filter((vehicle) => vehicle.owner === "Player").length;

  const handleNextHeroCar = () => {
    setHeroCarIndex((prev) => (prev + 1) % heroFeaturedCars.length);
  };

  const handlePrevHeroCar = () => {
    setHeroCarIndex((prev) => (prev - 1 + heroFeaturedCars.length) % heroFeaturedCars.length);
  };

  const showcaseIds = [235, 428, 949, 983, 994, 1559, 2107, 2366, 2561, 2961];

  const showcaseCars = vehicles
    .filter((v) => {
      const matchesShowcase = showcaseIds.includes(v.tokenId);
      const matchesManufacturer = homeManufacturer === "All" || v.manufacturer === homeManufacturer;
      const matchesModel = homeModel === "All" || v.model === homeModel;
      const matchesClass = homeClass === "All" || v.class === homeClass;

      if (homeManufacturer !== "All" || homeModel !== "All" || homeClass !== "All") {
        return matchesManufacturer && matchesModel && matchesClass;
      }
      return matchesShowcase;
    })
    .sort((a, b) => {
      if (homeSort === "CPR: Highest") {
        return b.totalCPR - a.totalCPR;
      } else if (homeSort === "CPR: Lowest") {
        return a.totalCPR - b.totalCPR;
      } else {
        if (homeManufacturer === "All" && homeModel === "All" && homeClass === "All") {
          return showcaseIds.indexOf(a.tokenId) - showcaseIds.indexOf(b.tokenId);
        }
        return a.tokenId - b.tokenId;
      }
    });

  const registryId = "TC-GENESIS-SERIES-01";

  const copyAddress = () => {
    navigator.clipboard.writeText(registryId);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const manufacturersCount = [
    { name: "Kestrel", count: 10, specialty: "GT3 Prototypes", color: "#00f0ff" },
    { name: "Tetsuo", count: 8, specialty: "Touge Time-Attack", color: "#ec4899" },
    { name: "Vettori", count: 6, specialty: "V12 Supercars", color: "#eab308" },
    { name: "Caliber", count: 5, specialty: "Detroit Muscle V8", color: "#f97316" },
    { name: "Kyber", count: 5, specialty: "Hyper-EV Aero", color: "#06b6d4" },
    { name: "Bruckner", count: 4, specialty: "Boxer Track GT3", color: "#10b981" },
    { name: "Mercer", count: 3, specialty: "Heritage Speedsters", color: "#f59e0b" },
    { name: "Echelon", count: 3, specialty: "Le Mans Prototypes", color: "#22c55e" },
    { name: "Acheron", count: 2, specialty: "Stealth Fighters", color: "#a855f7" },
    { name: "Hellion", count: 2, specialty: "Pro-Mod Dragsters", color: "#ef4444" },
    { name: "Bramwell", count: 2, specialty: "British Grand Tourers", color: "#38bdf8" },
    { name: "Celeris", count: 2, specialty: "Longtail V10s", color: "#94a3b8" }
  ];

  const inspectCar = (carId: string) => {
    setSelectedVehicleId(carId);
    setActiveTab("details");
  };

  if (showRaceModal) {
    const circuits = [
      {
        title: "Neo Shinjuku Street GP",
        meta: "3 Laps · 2,840m · 78 Online",
        image: neoShinjukuImg,
        onClick: () => {
          setShowRaceModal(false);
          startRacing({ mode: "topdown", trackId: "neo-shinjuku" });
        }
      },
      {
        title: "Cyber-Ring Speedway",
        meta: "3 Laps · 3,400m · 64 Online",
        image: cyberRingImg,
        onClick: () => {
          setShowRaceModal(false);
          startRacing({ mode: "topdown", trackId: "cyber-ring" });
        }
      },
      {
        title: "Akina Touge Pass",
        meta: "2 Laps · 2,650m · 58 Online",
        image: akinaTougeImg,
        onClick: () => {
          setShowRaceModal(false);
          startRacing({ mode: "topdown", trackId: "akina-drift" });
        }
      }
    ];

    const dragVenues = [
      {
        title: "Metro 1-Mile Strip GP",
        meta: "3 Laps · 3,500m · Automated Heat",
        image: metroDragImg,
        onClick: () => {
          setShowRaceModal(false);
          startRacing({ mode: "3d-grandprix", trackId: "metro-drag" });
        }
      },
      {
        title: "Midnight Outlaw Run",
        meta: "Highway Sprint · 3,800m · Automated Heat",
        image: neoShinjukuImg,
        onClick: () => {
          setShowRaceModal(false);
          startRacing({ mode: "3d-grandprix", trackId: "outlaw-highway", opponent: "Ghost Shadow" });
        }
      },
      {
        title: "Neon Street Showdown",
        meta: "10-Car Automated Field · Downtown Core",
        image: akinaTougeImg,
        onClick: () => {
          setShowRaceModal(false);
          startRacing({ mode: "3d-grandprix", trackId: "neo-shinjuku", opponent: "01 Nova" });
        }
      }
    ];

    return (
      <div id="race-discipline-page" className="py-6 space-y-6">
        <div className="flex items-center justify-between gap-4 border-b border-white/10 pb-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              id="race-discipline-back-btn"
              onClick={() => {
                setShowRaceModal(false);
                window.scrollTo({ top: 0, behavior: "smooth" });
              }}
              className="px-3 py-2 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-slate-200 text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
            >
              <ArrowLeft className="w-4 h-4 text-cyan-400" />
              <span>Back</span>
            </button>
            <div>
              <h1 className="text-xl font-black italic text-white uppercase tracking-wider">
                Select Racing Venue
              </h1>
              <p className="text-xs text-slate-400">Grand Prix circuits or 1-Mile street sprints.</p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[...circuits, ...dragVenues].map((venue) => (
            <div
              key={venue.title}
              onClick={venue.onClick}
              className="rounded-xl overflow-hidden border border-white/10 hover:border-cyan-400/60 bg-black/50 cursor-pointer group transition-all"
            >
              <div className="h-36 overflow-hidden relative">
                <img
                  src={venue.image}
                  alt={venue.title}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black via-black/30 to-transparent" />
              </div>
              <div className="p-4 flex items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-black text-white group-hover:text-cyan-300 transition-colors">
                    {venue.title}
                  </h3>
                  <p className="text-[11px] font-mono text-slate-400 mt-0.5 tabular-nums">{venue.meta}</p>
                </div>
                <ChevronRight className="w-4 h-4 text-cyan-400 shrink-0 group-hover:translate-x-0.5 transition-transform" />
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (ownedVehicleCount >= 0) {
    return (
      <main id="new-driver-home" className="space-y-6 py-5">
        <section className="relative overflow-hidden rounded-2xl border border-white/10 bg-[#080d14] p-6 sm:p-9">
          <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_80%_20%,rgba(6,182,212,0.14),transparent_55%)]" />
          <div className="relative grid gap-8 lg:grid-cols-[1.2fr_.8fr] lg:items-center">
            <div className="space-y-5">
              <div className="inline-flex items-center gap-2 rounded-md border border-cyan-400/25 bg-cyan-400/10 px-3 py-1.5 text-[10px] font-bold uppercase tracking-[.2em] text-cyan-300">
                <Flag className="h-3.5 w-3.5" /> Driver career · Your journey
              </div>
              <div>
                <p className="text-xs font-mono uppercase tracking-[.25em] text-slate-400">Welcome to the underground</p>
                <h1 className="mt-2 max-w-2xl text-4xl font-black uppercase tracking-tight text-white sm:text-5xl">
                  Every driver starts <span className="text-cyan-300">somewhere.</span>
                </h1>
                <p className="mt-4 max-w-xl text-sm leading-6 text-slate-300">
                  Build your reputation, complete career missions, earn credits, and grow a garage that reflects your progress.
                </p>
              </div>
              <div className="flex flex-wrap gap-3">
                <button type="button" onClick={() => setActiveTab("story")} className="inline-flex items-center gap-2 rounded-lg bg-cyan-400 px-5 py-3 text-xs font-black uppercase tracking-wider text-slate-950 transition-colors hover:bg-cyan-300">
                  Start your career <ChevronRight className="h-4 w-4" />
                </button>
                <button type="button" onClick={() => setActiveTab("contracts")} className="rounded-lg border border-white/15 bg-white/5 px-5 py-3 text-xs font-bold uppercase tracking-wider text-white transition-colors hover:bg-white/10">
                  Browse vehicle showroom
                </button>
              </div>
            </div>
            <div className="rounded-xl border border-dashed border-white/15 bg-black/35 p-6 sm:p-8">
              <div className="mx-auto flex h-28 w-28 items-center justify-center rounded-full border border-white/10 bg-white/[.03]">
                <Car className="h-12 w-12 text-slate-500" strokeWidth={1.2} />
              </div>
              <div className="mt-5 text-center">
                <p className="text-[10px] font-mono uppercase tracking-[.22em] text-slate-500">Personal garage</p>
                <h2 className="mt-2 text-xl font-black uppercase text-white">{ownedVehicleCount > 0 ? "Your personal garage" : "Your garage awaits"}</h2>
                <p className="mx-auto mt-2 max-w-xs text-xs leading-5 text-slate-400">
                  {ownedVehicleCount > 0 ? `You have ${ownedVehicleCount} vehicle${ownedVehicleCount === 1 ? "" : "s"} registered to your account. Keep building your collection.` : "No vehicle has been added to your account yet. Expand your garage when you're ready."}
                </p>
              </div>
              <div className="mt-5 flex items-center justify-between border-t border-white/10 pt-4 text-xs">
                <span className="text-slate-400">Registered vehicles</span>
                <span className="font-mono font-bold tabular-nums text-white">{ownedVehicleCount}</span>
              </div>
            </div>
          </div>
        </section>

        <section className="space-y-3">
          <div className="flex items-end justify-between gap-3">
            <div>
              <p className="text-[10px] font-mono uppercase tracking-[.2em] text-cyan-300">Your first milestones</p>
              <h2 className="mt-1 text-xl font-black uppercase text-white">Build your career on the grid</h2>
            </div>
            <span className="text-[10px] font-mono text-slate-500">CAREER START</span>
          </div>
          <div className="grid gap-3 md:grid-cols-3">
            <button type="button" onClick={() => setActiveTab("story")} className="group rounded-xl border border-white/10 bg-white/[.03] p-5 text-left transition-colors hover:border-cyan-400/40 hover:bg-white/[.05]">
              <span className="font-mono text-xs text-cyan-300">01 / PROGRESS</span>
              <h3 className="mt-3 text-base font-bold text-white">Complete career missions</h3>
              <p className="mt-2 text-xs leading-5 text-slate-400">Take on the opening objectives and build your driver reputation.</p>
              <span className="mt-4 inline-flex items-center gap-1 text-xs font-bold text-cyan-300">View missions <ChevronRight className="h-3.5 w-3.5" /></span>
            </button>
            <button type="button" onClick={() => setActiveTab("marketplace")} className="group rounded-xl border border-white/10 bg-white/[.03] p-5 text-left transition-colors hover:border-cyan-400/40 hover:bg-white/[.05]">
              <span className="font-mono text-xs text-cyan-300">02 / EARN</span>
              <h3 className="mt-3 text-base font-bold text-white">Earn your credits</h3>
              <p className="mt-2 text-xs leading-5 text-slate-400">Build up your balance through available activities before making a purchase.</p>
              <span className="mt-4 inline-flex items-center gap-1 text-xs font-bold text-cyan-300">Explore activities <ChevronRight className="h-3.5 w-3.5" /></span>
            </button>
            <button type="button" onClick={() => setActiveTab("contracts")} className="group rounded-xl border border-white/10 bg-white/[.03] p-5 text-left transition-colors hover:border-cyan-400/40 hover:bg-white/[.05]">
              <span className="font-mono text-xs text-cyan-300">03 / ACQUIRE</span>
              <h3 className="mt-3 text-base font-bold text-white">Choose your first car</h3>
              <p className="mt-2 text-xs leading-5 text-slate-400">Explore manufacturers and add another vehicle to your collection.</p>
              <span className="mt-4 inline-flex items-center gap-1 text-xs font-bold text-cyan-300">Open showroom <ChevronRight className="h-3.5 w-3.5" /></span>
            </button>
          </div>
        </section>

        <section className="flex flex-col gap-3 rounded-xl border border-white/10 bg-black/25 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-xs font-bold text-white">Your career keeps moving forward.</p>
            <p className="mt-1 text-xs text-slate-400">Your garage, reputation, and balance move forward with every milestone you complete.</p>
          </div>
          <button type="button" onClick={() => setActiveTab("profile")} className="shrink-0 rounded-lg border border-white/15 px-4 py-2 text-xs font-bold text-slate-200 hover:bg-white/5">View driver profile</button>
        </section>
      </main>
    );
  }

  return (
    <div className="space-y-6 py-4">
      {ownedVehicleCount === 0 && (
        <section className="rounded-2xl border border-amber-400/25 bg-gradient-to-r from-amber-400/[.08] to-transparent p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <p className="text-[10px] font-bold tracking-[.22em] uppercase text-amber-300">Career start · Empty garage</p>
            <h2 className="mt-1 text-lg font-black text-white">Your first car is yours to earn.</h2>
            <p className="mt-1 text-xs text-slate-400 max-w-2xl">No vehicle has been assigned to your account. Start the 90-day campaign, earn your welcome credits, and choose your own first car.</p>
          </div>
          <div className="flex flex-wrap gap-2 shrink-0">
            <button type="button" onClick={() => setActiveTab("career")} className="px-4 py-2.5 rounded-xl bg-amber-300 hover:bg-amber-200 text-black text-xs font-black">Start Career</button>
            <button type="button" onClick={() => setActiveTab("contracts")} className="px-4 py-2.5 rounded-xl border border-white/15 bg-white/5 hover:bg-white/10 text-white text-xs font-bold">Browse First Cars</button>
          </div>
        </section>
      )}
      {/* Compact Section Nav */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-3">
        <span className="text-xs font-mono text-slate-400">Timed Carbon Showroom · 45 Genesis Fleet</span>
        <div className="flex items-center gap-2 flex-wrap text-xs font-mono">
          {[
            { href: "#home-daily-missions", label: "Missions" },
            { href: "#home-manufacturers", label: "Makers" },
            { href: "#home-genesis-showcase", label: "Showcase" },
            { href: "#home-market-overview", label: "Trading" }
          ].map((sec) => (
            <a
              key={sec.href}
              href={sec.href}
              className="px-2.5 py-1 rounded-md bg-white/5 hover:bg-white/10 text-slate-300 hover:text-cyan-300 transition-colors whitespace-nowrap"
            >
              {sec.label}
            </a>
          ))}
        </div>
      </div>

      {/* 1. Spacious Hero + Featured 3D Studio */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-8 bg-glass rounded-2xl p-6 border border-white/10 flex flex-col justify-between gap-6 relative overflow-hidden">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div>
              <span className="text-[11px] uppercase tracking-widest text-amber-400 font-mono font-bold block">
                Genesis Exotic Motorsport
              </span>
              <h1 className="text-4xl md:text-5xl font-black italic tracking-tight text-white mt-1">
                TIMED CARBON
              </h1>
              <p className="text-xs text-slate-400 max-w-md mt-2">
                Full 3D exotic supercars, live scheduled multiplayer heats, and precision drivetrain tuning in the Crystal Economy.
              </p>
            </div>

            <div className="flex items-center gap-2.5 shrink-0">
              <button
                id="hero-btn-enter-track"
                onClick={() => setActiveTab("race")}
                className="px-4 py-2.5 bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-black font-black text-xs tracking-wider rounded-lg transition-all flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
              >
                <Flag className="w-3.5 h-3.5" /> Race Lobby
              </button>
              <button
                id="hero-btn-view-collection"
                onClick={() => setActiveTab("collection")}
                className="px-4 py-2.5 bg-white/10 hover:bg-white/15 text-white font-bold text-xs tracking-wider rounded-lg border border-white/10 transition-colors whitespace-nowrap cursor-pointer"
              >
                3D Registry
              </button>
            </div>
          </div>

          {/* 3D Studio Viewport */}
          <div className="rounded-xl bg-black/60 border border-white/10 p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <Rotate3d className="w-4 h-4 text-cyan-400 shrink-0" />
                <span className="text-sm font-black text-white truncate">
                  {currentHeroCar.manufacturer} {currentHeroCar.model}
                </span>
                <span className="text-xs font-mono text-slate-400 hidden sm:inline tabular-nums">
                  · #{currentHeroCar.tokenId} · Class {currentHeroCar.class} · {currentHeroCar.totalCPR} CPR
                </span>
              </div>

              <div className="flex items-center gap-1 shrink-0">
                <button
                  onClick={handlePrevHeroCar}
                  className="p-1.5 rounded-md bg-white/5 hover:bg-white/10 text-slate-300 hover:text-white transition-colors cursor-pointer"
                  title="Previous Car"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <span className="text-xs font-mono px-1.5 text-slate-400 tabular-nums">
                  {heroCarIndex + 1}/{heroFeaturedCars.length}
                </span>
                <button
                  onClick={handleNextHeroCar}
                  className="p-1.5 rounded-md bg-white/5 hover:bg-white/10 text-slate-300 hover:text-white transition-colors cursor-pointer"
                  title="Next Car"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>

            <Vehicle3DViewer
              vehicle={currentHeroCar}
              height={225}
              autoRotate={true}
              interactive={true}
              showControls={true}
              lightingPreset="cyber"
            />

            <div className="flex items-center justify-between gap-3 pt-2 border-t border-white/5">
              <span className="text-xs font-mono text-slate-400 tabular-nums">
                {currentHeroCar.horsepower || 760} HP · {currentHeroCar.topSpeed} MPH
              </span>

              <div className="flex items-center gap-2">
                <button
                  id="hero-btn-inspect"
                  onClick={() => inspectCar(currentHeroCar.id)}
                  className="px-3 py-1.5 bg-white/5 hover:bg-white/10 border border-white/10 text-xs text-slate-200 font-bold rounded-lg flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors"
                >
                  <Gauge className="w-3.5 h-3.5 text-cyan-400" /> Inspect
                </button>
                <button
                  onClick={() => {
                    if (currentHeroCar.owner === "Player") {
                      setSelectedVehicleId(currentHeroCar.id);
                      setActiveTab("garage");
                    } else {
                      setActiveTab("collection");
                    }
                  }}
                  className="px-3 py-1.5 bg-amber-500 hover:bg-amber-400 text-black font-black text-xs rounded-lg whitespace-nowrap cursor-pointer transition-colors"
                >
                  {currentHeroCar.owner === "Player" ? "Tune in Garage" : "View in Registry"}
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Clean Registry Snapshot & Quick Navigation */}
        <div className="lg:col-span-4 flex flex-col gap-6">
          <div className="bg-glass rounded-2xl p-5 border border-white/10 space-y-5 flex-1 flex flex-col justify-between">
            <div className="space-y-4">
              <div className="flex items-center gap-2 text-xs font-bold text-purple-300 uppercase tracking-wider font-mono">
                <Layers className="w-4 h-4 text-purple-400" /> Genesis Collection
              </div>

              <div className="grid grid-cols-3 gap-3 py-2 border-y border-white/10 text-center tabular-nums">
                <div>
                  <div className="text-xl font-black text-white font-mono">45</div>
                  <div className="text-[10px] text-slate-400 uppercase">Vehicles</div>
                </div>
                <div>
                  <div className="text-xl font-black text-white font-mono">12</div>
                  <div className="text-[10px] text-slate-400 uppercase">Makes</div>
                </div>
                <div>
                  <div className="text-xl font-black text-white font-mono">24</div>
                  <div className="text-[10px] text-slate-400 uppercase">Models</div>
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-[11px] text-slate-400 font-mono">
                  <span>Series Registry ID</span>
                  <button
                    onClick={copyAddress}
                    className="text-slate-400 hover:text-white flex items-center gap-1 cursor-pointer"
                  >
                    <Copy className="w-3 h-3" />
                    <span>{copied ? "Copied" : "Copy"}</span>
                  </button>
                </div>
                <div className="text-[11px] font-mono text-slate-300 truncate bg-black/50 px-3 py-2 rounded-lg border border-white/5 select-all">
                  {registryId}
                </div>
              </div>
            </div>

            <div className="space-y-2 pt-2">
              <button
                onClick={() => setActiveTab("contracts")}
                className="w-full py-2.5 px-3.5 bg-gradient-to-r from-cyan-500/20 to-purple-500/20 hover:from-cyan-500/30 hover:to-purple-500/30 border border-cyan-500/30 rounded-xl text-left flex items-center justify-between cursor-pointer transition-all"
              >
                <div>
                  <div className="text-xs font-bold text-white">Manufacturer Storefront</div>
                  <div className="text-[11px] text-slate-400">Buy packs &amp; direct factory cars</div>
                </div>
                <ChevronRight className="w-4 h-4 text-cyan-400" />
              </button>

              <button
                id="hero-btn-leaderboard"
                onClick={() => setActiveTab("competitive")}
                className="w-full py-2.5 px-3.5 bg-white/5 hover:bg-white/10 border border-white/10 rounded-xl text-left flex items-center justify-between cursor-pointer transition-all"
              >
                <div>
                  <div className="text-xs font-bold text-white">Competitive Leaderboards</div>
                  <div className="text-[11px] text-slate-400">Track records &amp; seasonal standings</div>
                </div>
                <ChevronRight className="w-4 h-4 text-amber-400" />
              </button>

              <button
                type="button"
                onClick={() => setActiveTab("marketplace")}
                className="w-full py-2 text-[11px] font-mono text-slate-400 hover:text-cyan-300 flex items-center justify-center gap-1 transition-colors cursor-pointer"
              >
                Explore Trading Floor <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* 2. Operations & Story Progression Summary (Single Source of Truth in Missions Tab) */}
      <div
        id="home-daily-missions"
        className="bg-glass rounded-2xl p-5 border border-white/10 flex flex-col md:flex-row md:items-center justify-between gap-4"
      >
        <div className="space-y-1.5 min-w-0">
          <div className="flex items-center gap-2 text-xs font-mono font-bold text-cyan-300 uppercase tracking-wider">
            <Flag className="w-4 h-4 text-cyan-400 shrink-0" />
            <span>Operations &amp; Mission Progression</span>
          </div>
          <p className="text-xs text-slate-400">
            Track daily directives, map sector unlocks, and weekly championships inside the unified Missions hub.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-5 font-mono text-xs tabular-nums">
          <div>
            <span className="text-[10px] text-slate-400 uppercase block">Daily Directives</span>
            <span className="text-sm font-black text-white">
              {dailyMissions.filter((m) => m.isCompleted).length} / {dailyMissions.length} Complete
            </span>
          </div>
          <div className="h-6 w-px bg-white/10" />
          <div>
            <span className="text-[10px] text-slate-400 uppercase block">Map Sectors</span>
            <span className="text-sm font-black text-purple-300">
              {botChallenges.filter((c) => c.isCompleted).length} / {botChallenges.length} Cleared
            </span>
          </div>
          <div className="h-6 w-px bg-white/10" />
          <div>
            <span className="text-[10px] text-slate-400 uppercase block">Streak</span>
            <span className="text-sm font-black text-amber-300">{dailyStreak}d</span>
          </div>
          <button
            type="button"
            onClick={() => setActiveTab("story")}
            className="px-4 py-2.5 bg-cyan-500 hover:bg-cyan-400 text-black font-black text-xs rounded-xl flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span>Open Missions Hub</span>
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* 3. Manufacturers Strip */}
      <CollapsibleSection
        id="home-manufacturers"
        title="Manufacturers"
        description="Filter vehicles by factory house."
        summary="12 Makes · 45 Vehicles"
        icon={<Trophy className="w-4 h-4" />}
        accent="amber"
        defaultOpen={true}
        headerActions={
          <button
            type="button"
            onClick={() => setActiveTab("collection")}
            className="text-xs font-bold text-cyan-400 hover:text-cyan-300 font-mono flex items-center gap-1 cursor-pointer whitespace-nowrap"
          >
            <span>Full Registry</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        }
      >
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-3">
          {manufacturersCount.map((m) => (
            <button
              key={m.name}
              type="button"
              onClick={() => {
                setHomeManufacturer(m.name);
                setActiveTab("collection");
              }}
              className="bg-black/45 hover:bg-white/10 border border-white/10 hover:border-cyan-400/50 p-3 rounded-xl text-left cursor-pointer transition-all group"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-black text-white group-hover:text-cyan-300 truncate">
                  {m.name}
                </span>
                <span className="text-[10px] font-mono text-slate-400 tabular-nums shrink-0">
                  {m.count}
                </span>
              </div>
              <div className="text-[11px] text-slate-500 truncate mt-0.5">{m.specialty}</div>
              <div className="w-full h-0.5 rounded-full mt-2.5 opacity-70" style={{ backgroundColor: m.color }} />
            </button>
          ))}
        </div>
      </CollapsibleSection>

      {/* 4. Image-First Genesis Showcase */}
      <CollapsibleSection
        id="home-genesis-showcase"
        title="Genesis Showcase"
        description="Preview 3D vehicles or rotate any chassis in place."
        summary={`${showcaseCars.length} Shown · 45 Total`}
        icon={<Car className="w-4 h-4" />}
        accent="purple"
        defaultOpen={true}
        bodyClassName="p-4 sm:p-5 space-y-4"
        headerActions={
          <button
            id="home-btn-view-all-cars"
            onClick={() => setActiveTab("collection")}
            className="px-3 py-1 bg-white/5 border border-white/10 hover:bg-white/10 text-xs font-mono font-bold text-slate-300 rounded-lg flex items-center gap-1 transition-all cursor-pointer whitespace-nowrap"
          >
            <span>All 45</span>
            <ChevronRight className="w-3.5 h-3.5 text-purple-400" />
          </button>
        }
      >
        <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-white/10">
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={homeManufacturer}
              onChange={(e) => {
                setHomeManufacturer(e.target.value);
                setHomeModel("All");
              }}
              className="bg-black/50 border border-white/10 text-slate-200 rounded-lg px-2.5 py-1.5 text-xs focus:border-purple-400 focus:outline-none cursor-pointer"
            >
              <option value="All">All Makes</option>
              {manufacturersCount.map((m) => (
                <option key={m.name} value={m.name}>
                  {m.name}
                </option>
              ))}
            </select>

            <select
              value={homeModel}
              onChange={(e) => setHomeModel(e.target.value)}
              className="bg-black/50 border border-white/10 text-slate-200 rounded-lg px-2.5 py-1.5 text-xs focus:border-purple-400 focus:outline-none cursor-pointer"
            >
              <option value="All">All Models</option>
              <option value="667 GT2">667 GT2</option>
              <option value="Aeon 27B">Aeon 27B</option>
              <option value="Spirit Z">Spirit Z</option>
              <option value="Vanguard">Vanguard</option>
              <option value="Cipher">Cipher</option>
              <option value="Spectra S">Spectra S</option>
              <option value="Outlaw">Outlaw</option>
              <option value="Shadow R">Shadow R</option>
              <option value="Hyper-01">Hyper-01</option>
            </select>

            <select
              value={homeClass}
              onChange={(e) => setHomeClass(e.target.value)}
              className="bg-black/50 border border-white/10 text-slate-200 rounded-lg px-2.5 py-1.5 text-xs focus:border-purple-400 focus:outline-none cursor-pointer"
            >
              <option value="All">All Classes</option>
              <option value="S">Class S</option>
              <option value="A">Class A</option>
              <option value="B">Class B</option>
              <option value="C">Class C</option>
            </select>
          </div>

          <select
            value={homeSort}
            onChange={(e) => setHomeSort(e.target.value)}
            className="bg-black/50 border border-white/10 text-slate-200 rounded-lg px-2.5 py-1.5 text-xs focus:border-purple-400 focus:outline-none cursor-pointer"
          >
            <option value="Token ID">Token ID</option>
            <option value="CPR: Highest">CPR: Highest</option>
            <option value="CPR: Lowest">CPR: Lowest</option>
          </select>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          {showcaseCars.map((car) => {
            const isPlayerOwned = car.owner === "Player";
            const isLive3D = active3DCardId === car.id;

            return (
              <div
                key={car.id}
                id={`showcase-card-${car.tokenId}`}
                onClick={() => inspectCar(car.id)}
                className={`rounded-xl overflow-hidden bg-black/45 border hover:border-purple-400/50 transition-all flex flex-col justify-between group cursor-pointer ${
                  car.tokenId === 428 ? "border-purple-500/40" : "border-white/10"
                }`}
              >
                <div
                  className="h-32 relative overflow-hidden bg-gradient-to-b from-slate-900/90 to-black flex items-center justify-center"
                  onClick={(e) => {
                    if (isLive3D) e.stopPropagation();
                  }}
                >
                  {isLive3D ? (
                    <Vehicle3DViewer
                      vehicle={car}
                      height={128}
                      autoRotate={true}
                      interactive={true}
                      showControls={false}
                      lightingPreset="cyber"
                    />
                  ) : (
                    <Vehicle3DThumbnail
                      vehicle={car}
                      width={340}
                      height={190}
                      className="w-full h-full p-1.5 transition-transform duration-300 group-hover:scale-105"
                    />
                  )}

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setActive3DCardId((prev) => (prev === car.id ? null : car.id));
                    }}
                    className={`absolute top-2 right-2 z-20 px-1.5 py-0.5 rounded text-[9px] font-mono font-bold flex items-center gap-1 border transition-colors cursor-pointer whitespace-nowrap ${
                      isLive3D
                        ? "bg-cyan-500 text-black border-cyan-300"
                        : "bg-black/75 text-cyan-300 border-white/15 hover:border-cyan-400"
                    }`}
                  >
                    <Rotate3d className="w-2.5 h-2.5" />
                    <span>{isLive3D ? "Live" : "3D"}</span>
                  </button>

                  {(car.isListed || isPlayerOwned) && (
                    <span className="absolute bottom-2 left-2 z-20 text-[10px] font-mono font-bold bg-black/80 px-2 py-0.5 rounded text-cyan-300 tabular-nums">
                      {isPlayerOwned ? "Owned" : `${car.listPrice} CRYS`}
                    </span>
                  )}
                </div>

                <div className="p-3 space-y-2 border-t border-white/5">
                  <div>
                    <div className="text-xs font-black text-white truncate group-hover:text-cyan-300 transition-colors">
                      {car.manufacturer} {car.model}
                    </div>
                    <div className="text-[11px] font-mono text-slate-400 mt-0.5 tabular-nums">
                      #{car.tokenId} · Class {car.class} · {car.totalCPR} CPR
                    </div>
                  </div>

                  <button
                    id={`btn-inspect-car-${car.tokenId}`}
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      inspectCar(car.id);
                    }}
                    className="w-full py-1.5 bg-white/5 group-hover:bg-purple-600/30 text-[11px] text-slate-300 group-hover:text-white font-bold rounded-lg transition-colors flex items-center justify-center gap-1"
                  >
                    <Gauge className="w-3 h-3" /> Inspect
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </CollapsibleSection>

      {/* 5. Secondary Trading Summary */}
      <CollapsibleSection
        id="home-market-overview"
        title="Trading Pulse"
        description="Secondary trading floor activity and verified garage ownership."
        summary="18 Listings · 15 Trade Orders"
        icon={<ShieldCheck className="w-4 h-4" />}
        accent="emerald"
        defaultOpen={false}
        headerActions={
          <button
            type="button"
            onClick={() => setActiveTab("marketplace")}
            className="text-xs font-mono text-cyan-300 hover:text-cyan-200 flex items-center gap-1 cursor-pointer whitespace-nowrap"
          >
            <span>Open Trading</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        }
      >
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-xs">
          <div className="space-y-2">
            <div className="flex justify-between py-1.5 border-b border-white/5">
              <span className="text-slate-400">Active Listings</span>
              <span className="font-mono font-bold text-white tabular-nums">18</span>
            </div>
            <div className="flex justify-between py-1.5 border-b border-white/5">
              <span className="text-slate-400">Buy Orders</span>
              <span className="font-mono font-bold text-white tabular-nums">15</span>
            </div>
            <div className="flex justify-between py-1.5">
              <span className="text-slate-400">Collection Offers</span>
              <span className="font-mono font-bold text-white tabular-nums">7</span>
            </div>
          </div>

          <div className="space-y-2 flex flex-col justify-between">
            <p className="text-slate-400 leading-relaxed">
              Every Timed Carbon chassis and performance part carries instant Crystal settlement and verified ownership.
            </p>
            <button
              id="home-btn-browse-mkt"
              onClick={() => setActiveTab("marketplace")}
              className="w-full py-2 bg-purple-600/20 hover:bg-purple-600 text-purple-300 hover:text-white font-bold text-xs rounded-lg border border-purple-500/30 transition-all cursor-pointer"
            >
              Browse Marketplace
            </button>
          </div>

          <div className="space-y-2">
            <div className="flex items-center gap-2 text-emerald-400 font-bold">
              <ShieldCheck className="w-4 h-4" /> Verified Asset Ownership
            </div>
            <p className="text-slate-400 leading-relaxed">
              Instant Crystal and Credit settlement across player-to-player vehicle and parts trades.
            </p>
          </div>
        </div>
      </CollapsibleSection>
    </div>
  );
}
