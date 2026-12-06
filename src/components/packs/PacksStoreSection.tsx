/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from "react";
import { useGame } from "../../context/GameContext";
import { CAR_PACKS, PART_PACKS } from "../../data/partsData";
import { MANUFACTURERS } from "../../data/genesisData";
import { PackCurrency, PackOpeningResult } from "../../types";
import Vehicle3DViewer from "../track/Vehicle3DViewer";
import Pack3DViewer from "../track/Pack3DViewer";
import Part3DThumbnail from "../track/Part3DThumbnail";
import MobileTabDropdown from "../ui/MobileTabDropdown";
import {
  Package,
  Car,
  Wrench,
  Gem,
  Coins,
  Sparkles,
  ShieldCheck,
  X,
  ArrowLeft,
  ArrowRight,
  Zap,
  CheckCircle2,
  AlertCircle,
  Building2
} from "lucide-react";

const RARITY_STYLES: Record<string, string> = {
  Standard: "bg-slate-800/80 text-slate-300 border-slate-600/50",
  Rare: "bg-cyan-500/15 text-cyan-300 border-cyan-500/40",
  Epic: "bg-purple-500/20 text-purple-300 border-purple-500/45",
  Legendary: "bg-amber-500/20 text-amber-300 border-amber-500/50",
  Exotic: "bg-rose-500/20 text-rose-300 border-rose-500/50"
};

export default function PacksStoreSection() {
  const {
    playerProfile,
    openPartPack,
    openCarPack,
    setActiveTab,
    setSelectedVehicleId
  } = useGame();

  const [packFilter, setPackFilter] = useState<"all" | "cars" | "parts">("all");
  const [carPage, setCarPage] = useState(1);
  const [partPage, setPartPage] = useState(1);
  const packsPerPage = 4;
  const sortedCarPacks = [...CAR_PACKS].sort((a, b) => a.priceCr - b.priceCr);
  const sortedPartPacks = [...PART_PACKS].sort((a, b) => a.priceCr - b.priceCr);
  const visibleCarPacks = sortedCarPacks.slice((carPage - 1) * packsPerPage, carPage * packsPerPage);
  const visiblePartPacks = sortedPartPacks.slice((partPage - 1) * packsPerPage, partPage * packsPerPage);
  const [targetManufacturer, setTargetManufacturer] = useState<string>("RANDOM");
  const [revealResult, setRevealResult] = useState<PackOpeningResult | null>(null);
  const [feedbackError, setFeedbackError] = useState<string | null>(null);
  const [openingPackLabel, setOpeningPackLabel] = useState<string | null>(null);

  const activeFilterMfg = targetManufacturer === "RANDOM" ? undefined : targetManufacturer;

  const revealAfterSequence = (result: PackOpeningResult) => {
    setOpeningPackLabel(result.packName);
    window.setTimeout(() => { setRevealResult(result); setOpeningPackLabel(null); }, 1850);
  };

  const handleOpenPartPack = (packId: string, currency: PackCurrency) => {
    setFeedbackError(null);
    const res = openPartPack(packId, currency, packId === "pack-part-global" ? undefined : activeFilterMfg);
    if (!res.success || !res.result) {
      setFeedbackError(res.message);
      return;
    }
    revealAfterSequence(res.result);
  };

  const handleOpenCarPack = (packId: string, currency: PackCurrency) => {
    setFeedbackError(null);
    const res = openCarPack(packId, currency, packId === "pack-car-global" ? undefined : activeFilterMfg);
    if (!res.success || !res.result) {
      setFeedbackError(res.message);
      return;
    }
    revealAfterSequence(res.result);
  };

  const handleInspectVehicleInGarage = (vehicleId: string) => {
    setSelectedVehicleId(vehicleId);
    setRevealResult(null);
    setActiveTab("garage");
  };

  const handleGoToGarageParts = () => {
    setRevealResult(null);
    setActiveTab("garage");
  };

  const formatPaidLabel = (res: PackOpeningResult) => {
    if (res.currency === "CRYSTALS") return `${Math.round(res.amountPaid).toLocaleString()} CRYSTALS`;
    return `${res.amountPaid.toLocaleString()} CR`;
  };

  if (openingPackLabel) {
    return (
      <div className="min-h-[65vh] flex items-center justify-center p-5" role="status" aria-live="polite">
        <div className="relative w-full max-w-xl overflow-hidden rounded-3xl border border-cyan-400/40 bg-[#050916] p-8 sm:p-12 text-center shadow-[0_0_70px_rgba(34,211,238,0.16)]">
          <div className="absolute inset-0 opacity-30 bg-[radial-gradient(circle_at_center,rgba(34,211,238,.35),transparent_62%)] animate-pulse" />
          <div className="relative mx-auto mb-7 h-44 w-44 flex items-center justify-center"><div className="absolute inset-0 rounded-[2rem] border border-cyan-300/50 animate-ping opacity-30" /><div className="absolute inset-3 rounded-3xl border border-purple-400/60 animate-spin [animation-duration:5s]" /><div className="h-28 w-28 rounded-2xl border border-cyan-200/70 bg-gradient-to-br from-cyan-400/30 via-blue-900 to-purple-700/40 shadow-[0_0_45px_rgba(34,211,238,.35)] flex items-center justify-center animate-bounce"><Package className="w-14 h-14 text-cyan-100" /></div></div>
          <div className="relative text-[10px] font-mono font-black tracking-[.35em] text-cyan-300">SUPPLY DROP INCOMING</div><h2 className="relative mt-3 text-2xl sm:text-3xl font-black italic uppercase text-white">{openingPackLabel}</h2><p className="relative mt-3 text-xs font-mono text-slate-400">UNSEALING • SCANNING MANUFACTURER • REVEALING REWARD</p>
          <div className="relative mt-7 h-1.5 overflow-hidden rounded-full bg-white/10"><div className="h-full w-1/3 rounded-full bg-gradient-to-r from-cyan-400 via-purple-400 to-cyan-300 animate-[tc-pack-scan_1.1s_ease-in-out_infinite]" /></div><style>{`@keyframes tc-pack-scan { 0% { transform: translateX(-110%); } 100% { transform: translateX(330%); } }`}</style>
        </div>
      </div>
    );
  }

  // FULL-PAGE PACK REVEAL VIEW
  if (revealResult) {
    const unlockedSpecs = revealResult.unlockedSpecializedParts || [];

    return (
      <div className="space-y-6 pb-8 animate-in fade-in duration-200" id="pack-reveal-page">
        {/* Page Header with Back Button & Title */}
        <div className="bg-glass rounded-2xl p-4 sm:p-5 border border-cyan-500/40 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-xl">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setRevealResult(null)}
              className="min-h-[44px] px-3.5 py-2 rounded-xl bg-white/5 hover:bg-white/15 border border-white/15 text-slate-200 hover:text-white font-mono text-xs font-bold flex items-center gap-2 transition-all cursor-pointer shrink-0"
            >
              <ArrowLeft className="w-4 h-4 text-cyan-400" />
              <span>Back to Packs Store</span>
            </button>
            <div>
              <div className="flex items-center gap-2 text-cyan-400 text-[10px] font-mono font-bold uppercase tracking-widest">
                <Sparkles className="w-3.5 h-3.5" />
                SUPPLY DROP UNSEALED · PAID {formatPaidLabel(revealResult)}
              </div>
              <h1 className="text-xl sm:text-2xl font-black italic text-white uppercase tracking-tight">
                {revealResult.packName}
              </h1>
            </div>
          </div>

          <span className="text-emerald-300 font-mono text-xs font-bold uppercase self-start sm:self-auto">
            DELIVERY CONFIRMED
          </span>
        </div>

        {/* CAR PACK REVEAL FULL PAGE */}
        {revealResult.packType === "car" && revealResult.pulledVehicle && (
          <div className="bg-glass border border-cyan-500/35 rounded-2xl p-5 sm:p-6 space-y-6 shadow-2xl">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
              <div className="lg:col-span-7 rounded-2xl bg-[#050711] border border-white/10 overflow-hidden">
                <Vehicle3DViewer
                  vehicle={revealResult.pulledVehicle}
                  height={320}
                  autoRotate
                  interactive
                  lightingPreset="cyber"
                />
              </div>

              <div className="lg:col-span-5 space-y-4">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="px-2.5 py-1 rounded bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 text-[11px] font-mono font-black">
                    CLASS {revealResult.pulledVehicle.class}
                  </span>
                  <span
                    className={`px-2.5 py-1 rounded border text-[11px] font-mono font-black uppercase ${
                      RARITY_STYLES[revealResult.pulledVehicle.rarity] || RARITY_STYLES.Rare
                    }`}
                  >
                    {revealResult.pulledVehicle.rarity}
                  </span>
                  <span className="text-[11px] font-mono text-slate-400">
                    UNIT #{revealResult.pulledVehicle.tokenId}
                  </span>
                </div>

                <div>
                  <div className="text-xs font-mono text-purple-300 uppercase font-bold">
                    {revealResult.pulledVehicle.manufacturer}
                  </div>
                  <h2 className="text-2xl sm:text-3xl font-black italic text-white">
                    {revealResult.pulledVehicle.model}
                  </h2>
                </div>

                <div className="grid grid-cols-2 gap-3 font-mono text-xs">
                  <div className="bg-black/60 rounded-xl p-3 border border-white/10">
                    <span className="text-[10px] text-slate-400 block">TOTAL CPR</span>
                    <span className="text-lg text-cyan-300 font-black tabular-nums flex items-center gap-1.5 mt-0.5">
                      <Zap className="w-4 h-4 text-amber-400" />
                      {revealResult.pulledVehicle.totalCPR}
                    </span>
                  </div>
                  <div className="bg-black/60 rounded-xl p-3 border border-white/10">
                    <span className="text-[10px] text-slate-400 block">ENGINE OUTPUT</span>
                    <span className="text-lg text-white font-black tabular-nums block mt-0.5">
                      {revealResult.pulledVehicle.horsepower || 720} HP
                    </span>
                  </div>
                </div>

                {unlockedSpecs.length > 0 && (
                  <div className="bg-purple-950/40 border border-purple-500/40 rounded-xl p-3.5">
                    <div className="text-[10px] font-mono text-purple-300 font-bold uppercase flex items-center gap-1.5">
                      <ShieldCheck className="w-4 h-4 text-emerald-400" /> PRE-INSTALLED WORKS HARDWARE
                    </div>
                    <div className="text-sm font-bold text-white mt-1">
                      {unlockedSpecs[0].name} (+{unlockedSpecs[0].cprBonus} CPR)
                    </div>
                  </div>
                )}

                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setRevealResult(null)}
                    className="min-h-[44px] px-4 py-2.5 rounded-xl bg-white/5 hover:bg-white/15 border border-white/10 text-slate-200 text-xs font-mono font-bold cursor-pointer"
                  >
                    KEEP OPENING PACKS
                  </button>
                  <button
                    type="button"
                    onClick={() => handleInspectVehicleInGarage(revealResult.pulledVehicle!.id)}
                    className="flex-1 min-h-[44px] px-5 py-2.5 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-black font-black text-xs uppercase tracking-wider flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <span>INSPECT IN 3D GARAGE</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* PART PACK REVEAL FULL PAGE */}
        {revealResult.packType === "part" && (
          <div className="bg-glass border border-purple-500/35 rounded-2xl p-5 sm:p-6 space-y-6 shadow-2xl">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              <div className="lg:col-span-4">
                <Pack3DViewer
                  packType="part"
                  tierLabel={revealResult.packName}
                  accentColor="#a855f7"
                  height={250}
                  autoRotate
                />
              </div>

              <div className="lg:col-span-8 space-y-4">
                {revealResult.pulledParts && revealResult.pulledParts.length > 0 && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {revealResult.pulledParts.map((part) => (
                      <div
                        key={part.id}
                        className="bg-black/60 border border-white/10 rounded-xl p-3.5 flex items-center gap-3"
                      >
                        <div className="w-16 h-14 rounded-lg bg-slate-900 border border-white/10 flex items-center justify-center shrink-0 overflow-hidden">
                          <Part3DThumbnail
                            category={part.category.toLowerCase()}
                            variant={part.name}
                            tier={part.rarity}
                            className="w-14 h-12"
                          />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <span
                              className={`px-1.5 py-0.5 rounded border text-[9px] font-mono font-black uppercase ${
                                RARITY_STYLES[part.rarity] || RARITY_STYLES.Standard
                              }`}
                            >
                              {part.rarity}
                            </span>
                            <span className="text-[10px] font-mono text-cyan-300 font-bold tabular-nums">
                              +{part.cprContribution} CPR
                            </span>
                          </div>
                          <h5 className="text-xs font-black text-white truncate mt-1">{part.name}</h5>
                          <p className="text-[10px] font-mono text-slate-400 truncate">
                            {part.manufacturer || "Works"} · {part.category} · +{part.horsepowerBoost || 0} HP
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {unlockedSpecs.length > 0 && (
                  <div className="bg-purple-950/35 border border-purple-500/45 rounded-xl p-4 space-y-2">
                    <div className="flex items-center gap-2 text-xs font-mono font-black text-purple-300 uppercase">
                      <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                      UNLOCKED MANUFACTURER WORKS HARDWARE
                    </div>
                    {unlockedSpecs.map((spec) => (
                      <div
                        key={spec.id}
                        className="bg-black/50 border border-white/10 rounded-lg p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                      >
                        <div>
                          <div className="text-[10px] font-mono text-cyan-300 font-bold uppercase">
                            {spec.manufacturer} · {spec.hardwareTag}
                          </div>
                          <div className="text-sm font-black text-white">{spec.name}</div>
                          <p className="text-[11px] text-slate-300 mt-0.5">{spec.description}</p>
                        </div>
                        <div className="text-right font-mono shrink-0">
                          <span className="text-xs font-black text-amber-300 block tabular-nums">
                            +{spec.cprBonus} CPR
                          </span>
                          <span className="text-[10px] text-emerald-300 tabular-nums">
                            +{spec.hpBonus} HP
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-end gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setRevealResult(null)}
                    className="min-h-[44px] px-4 py-2.5 rounded-xl bg-white/5 hover:bg-white/15 border border-white/10 text-slate-200 text-xs font-mono font-bold cursor-pointer"
                  >
                    BACK TO PACKS
                  </button>
                  <button
                    type="button"
                    onClick={handleGoToGarageParts}
                    className="min-h-[44px] px-5 py-2.5 rounded-xl bg-gradient-to-r from-purple-500 to-cyan-500 hover:from-purple-400 hover:to-cyan-400 text-white font-black text-xs uppercase tracking-wider flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <span>EQUIP IN GARAGE WORKS SPEC</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-6" id="packs-store-section">
      {/* Header & Filter Controls */}
      <div className="bg-glass rounded-xl p-5 border border-purple-500/30 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <Package className="w-5 h-5 text-cyan-400" />
            <h2 className="text-lg font-black italic text-white uppercase tracking-wider">
              FACTORY WORKS PART PACKS & CHASSIS PACKS
            </h2>
          </div>
          <p className="text-xs font-mono text-slate-300 max-w-2xl">
            Unlock cars and parts using credits earned through racing and missions.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 shrink-0">
          {/* Target Manufacturer Selector */}
          <div className="flex items-center gap-2 bg-black/60 border border-white/15 rounded-xl px-3 py-2 min-h-[44px]">
            <Building2 className="w-4 h-4 text-cyan-400 shrink-0" />
            <select
              value={targetManufacturer}
              onChange={(e) => setTargetManufacturer(e.target.value)}
              aria-label="Target manufacturer for supply packs"
              className="bg-transparent text-xs font-mono font-bold text-white focus:outline-none cursor-pointer"
            >
              <option value="RANDOM" className="bg-slate-900 text-white">
                All Manufacturers · Random
              </option>
              {MANUFACTURERS.map((mfg) => (
                <option key={mfg} value={mfg} className="bg-slate-900 text-white">
                  Manufacturer: {mfg} Direct
                </option>
              ))}
            </select>
          </div>

          <div className="md:hidden w-full">
            <MobileTabDropdown
              id="mobile-packs-filter-select"
              label="Supply Pack Type"
              ariaLabel="Filter supply packs by type"
              value={packFilter}
              onChange={(val) => setPackFilter(val as "all" | "cars" | "parts")}
              accent={packFilter === "parts" ? "purple" : "cyan"}
              options={[
                { value: "all", label: `ALL PACKS (${CAR_PACKS.length + PART_PACKS.length})` },
                { value: "cars", label: `CAR PACKS (${CAR_PACKS.length})` },
                { value: "parts", label: `PART PACKS (${PART_PACKS.length})` }
              ]}
            />
          </div>

          <div className="hidden md:flex items-center gap-2 flex-wrap shrink-0">
            <button
              type="button"
              onClick={() => setPackFilter("all")}
              className={`min-h-[44px] px-3 py-1.5 rounded-xl text-xs font-mono font-bold uppercase transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                packFilter === "all"
                  ? "bg-gradient-to-r from-cyan-500 to-purple-600 text-white shadow"
                  : "bg-black/50 text-slate-400 hover:text-white border border-white/10"
              }`}
            >
              ALL PACKS ({CAR_PACKS.length + PART_PACKS.length})
            </button>
            <button
              type="button"
              onClick={() => setPackFilter("cars")}
              className={`min-h-[44px] px-3 py-1.5 rounded-xl text-xs font-mono font-bold uppercase transition-all flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer ${
                packFilter === "cars"
                  ? "bg-cyan-500 text-black shadow"
                  : "bg-black/50 text-slate-400 hover:text-white border border-white/10"
              }`}
            >
              <Car className="w-3.5 h-3.5" /> CAR PACKS ({CAR_PACKS.length})
            </button>
            <button
              type="button"
              onClick={() => setPackFilter("parts")}
              className={`min-h-[44px] px-3 py-1.5 rounded-xl text-xs font-mono font-bold uppercase transition-all flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer ${
                packFilter === "parts"
                  ? "bg-purple-500 text-white shadow"
                  : "bg-black/50 text-slate-400 hover:text-white border border-white/10"
              }`}
            >
              <Wrench className="w-3.5 h-3.5" /> PART PACKS ({PART_PACKS.length})
            </button>
          </div>
        </div>
      </div>

      {/* Balance Insufficient / Status Alert */}
      {feedbackError && (
        <div className="bg-red-950/60 border border-red-500/60 text-red-200 px-4 py-3 rounded-xl font-mono text-xs flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-red-400 shrink-0" />
            <span>{feedbackError}</span>
          </div>
          <button
            type="button"
            onClick={() => setFeedbackError(null)}
            className="text-red-300 hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* CAR PACKS GRID */}
      {(packFilter === "all" || packFilter === "cars") && (
        <div className="space-y-4">
          <div className="flex items-center justify-between border-b border-white/10 pb-2">
            <h3 className="text-sm font-black italic text-white uppercase tracking-wider flex items-center gap-2">
              <Car className="w-4 h-4 text-cyan-400" />
              MANUFACTURER CHASSIS CAR PACKS
            </h3>
            <span className="text-[11px] font-mono text-slate-400 tabular-nums">
              Available: {Math.round(playerProfile.crystalBalance || 0).toLocaleString()} CRYSTALS · {playerProfile.credits.toLocaleString()} CR
            </span>
            {sortedCarPacks[0] && <span className="rounded-full border border-emerald-400/40 bg-emerald-400/10 px-3 py-1 text-[10px] font-bold uppercase tracking-wide text-emerald-300">Lowest-priced car pack · {sortedCarPacks[0].priceCr.toLocaleString()} CR</span>}
            </div>

          <div className="grid grid-cols-1 md:grid-cols-3 xl:grid-cols-4 gap-6">
            {visibleCarPacks.map((pack) => {
              const isGlobalPack = pack.id === "pack-car-global";
              const canAffordCrystals = (playerProfile.crystalBalance || 0) >= pack.priceCrystals;
              const canAffordCr = playerProfile.credits >= pack.priceCr;

              return (
                <div
                  key={pack.id}
                  id={`car-pack-${pack.id}`}
                  className="bg-glass rounded-2xl border border-white/10 hover:border-cyan-400/50 p-5 flex flex-col justify-between gap-4 transition-all shadow-xl relative overflow-hidden"
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2 text-[10px] font-mono font-black uppercase">
                      <span style={{ color: pack.accentColor }}>
                        {pack.tierLabel}
                      </span>
                      <span className="text-slate-300">
                        MIN CLASS {pack.guaranteedMinClass}
                      </span>
                    </div>

                    <Pack3DViewer
                      packType="car"
                      packId={pack.id}
                      tierLabel={isGlobalPack ? "ALL MANUFACTURERS" : activeFilterMfg ? `${activeFilterMfg.toUpperCase()} DROP` : pack.tierLabel}
                      accentColor={pack.accentColor}
                      manufacturerHint={isGlobalPack ? "All manufacturers" : activeFilterMfg || pack.featuredManufacturers[0]}
                      height={175}
                      autoRotate
                    />

                    <div>
                      <h4 className="text-lg font-black italic text-white">
                        {isGlobalPack ? pack.name : activeFilterMfg ? `${activeFilterMfg} ${pack.name}` : pack.name}
                      </h4>
                      <p className="text-[11px] font-mono text-cyan-300 mt-0.5">{pack.tagline}</p>
                    </div>

                    <p className="text-xs text-slate-300 leading-relaxed">{pack.description}</p>
                    {isGlobalPack && <p className="text-[10px] font-mono text-purple-300">All 16 manufacturers represented · guaranteed Works pre-install</p>}

                    <div className="text-[10px] font-mono text-slate-400">
                      {isGlobalPack
                        ? "Manufacturer pool: all 16 brands"
                        : activeFilterMfg
                        ? `Target Lock: ${activeFilterMfg} Direct Chassis`
                        : `Featured: ${pack.featuredManufacturers.join(" · ")}`}
                    </div>

                    {/* Drop Odds Breakdown */}
                    <div className="bg-black/50 border border-white/10 rounded-xl p-3 space-y-2">
                      <div className="flex items-center justify-between text-[10px] font-mono">
                        <span className="text-slate-400 uppercase font-bold">DROP ODDS</span>
                        <span className="text-purple-300 font-bold tabular-nums">
                          Works Pre-Install: {pack.specializedEquipChancePct}%
                        </span>
                      </div>
                      <div className="grid grid-cols-2 gap-1.5">
                        {pack.odds.map((entry) => (
                          <div
                            key={entry.rarity}
                            className={`px-2 py-1 rounded border text-[10px] font-mono flex items-center justify-between tabular-nums ${
                              RARITY_STYLES[entry.rarity] || RARITY_STYLES.Standard
                            }`}
                          >
                            <span>{entry.rarity}</span>
                            <span className="font-black">{entry.chancePct}%</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* In-Game Currency Options */}
                  <div className="space-y-2 pt-2 border-t border-white/10">
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => handleOpenCarPack(pack.id, "CRYSTALS")}
                        disabled={!canAffordCrystals}
                        className={`min-h-[42px] py-2 px-3 rounded-xl font-mono font-black text-xs flex items-center justify-center gap-1.5 transition-all whitespace-nowrap cursor-pointer ${
                          canAffordCrystals
                            ? "bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-black shadow-lg shadow-cyan-500/20"
                            : "bg-slate-800 text-slate-500 border border-white/5 cursor-not-allowed"
                        }`}
                      >
                        <Gem className="w-3.5 h-3.5" />
                        <span className="tabular-nums">{pack.priceCrystals.toLocaleString()} CRYS</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleOpenCarPack(pack.id, "CR")}
                        disabled={!canAffordCr}
                        className={`min-h-[42px] py-2 px-3 rounded-xl font-mono font-black text-xs flex items-center justify-center gap-1.5 transition-all whitespace-nowrap cursor-pointer ${
                          canAffordCr
                            ? "bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-400 hover:to-orange-500 text-black shadow-lg shadow-amber-500/20"
                            : "bg-slate-800 text-slate-500 border border-white/5 cursor-not-allowed"
                        }`}
                      >
                        <Coins className="w-3.5 h-3.5" />
                        <span className="tabular-nums">{pack.priceCr.toLocaleString()} CR</span>
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
          {sortedCarPacks.length > packsPerPage && (
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-3">
              <span className="text-xs text-slate-400">Showing {((carPage - 1) * packsPerPage) + 1}–{Math.min(carPage * packsPerPage, sortedCarPacks.length)} of {sortedCarPacks.length} car packs · lowest price first</span>
              <div className="flex items-center gap-2">
                <button type="button" onClick={() => setCarPage((p) => Math.max(1, p - 1))} disabled={carPage === 1} className="rounded-lg border border-white/15 px-3 py-2 text-xs font-bold text-white disabled:opacity-30">Previous</button>
                <span className="text-xs tabular-nums text-slate-300">Page {carPage} / {Math.ceil(sortedCarPacks.length / packsPerPage)}</span>
                <button type="button" onClick={() => setCarPage((p) => Math.min(Math.ceil(sortedCarPacks.length / packsPerPage), p + 1))} disabled={carPage >= Math.ceil(sortedCarPacks.length / packsPerPage)} className="rounded-lg border border-white/15 px-3 py-2 text-xs font-bold text-white disabled:opacity-30">Next</button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* PART PACKS GRID */}
      {(packFilter === "all" || packFilter === "parts") && (
        <div className="space-y-4">
          <div className="flex items-center justify-between border-b border-white/10 pb-2">
            <h3 className="text-sm font-black italic text-white uppercase tracking-wider flex items-center gap-2">
              <Wrench className="w-4 h-4 text-purple-400" />
              MODULAR HARDWARE & MANUFACTURER WORKS PART PACKS
            </h3>
            <span className="text-[11px] font-mono text-slate-400">
              Unlocks Parts Inventory + Works Hardware
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 xl:grid-cols-4 gap-6">
            {visiblePartPacks.map((pack) => {
              const isGlobalPack = pack.id === "pack-part-global";
              const canAffordCrystals = (playerProfile.crystalBalance || 0) >= pack.priceCrystals;
              const canAffordCr = playerProfile.credits >= pack.priceCr;

              return (
                <div
                  key={pack.id}
                  id={`part-pack-${pack.id}`}
                  className="bg-glass rounded-2xl border border-white/10 hover:border-purple-400/50 p-5 flex flex-col justify-between gap-4 transition-all shadow-xl"
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2 text-[10px] font-mono font-black uppercase">
                      <span style={{ color: pack.accentColor }}>
                        {pack.tierLabel}
                      </span>
                      <span className="text-slate-300 tabular-nums">
                        {pack.itemCount} PARTS + WORKS
                      </span>
                    </div>

                    <Pack3DViewer
                      packType="part"
                      packId={pack.id}
                      tierLabel={isGlobalPack ? "ALL MANUFACTURERS" : activeFilterMfg ? `${activeFilterMfg.toUpperCase()} WORKS` : pack.tierLabel}
                      accentColor={pack.accentColor}
                      height={175}
                      autoRotate
                    />

                    <div>
                      <h4 className="text-lg font-black italic text-white">
                        {isGlobalPack ? pack.name : activeFilterMfg ? `${activeFilterMfg} ${pack.name}` : pack.name}
                      </h4>
                      <p className="text-[11px] font-mono text-purple-300 mt-0.5">{pack.tagline}</p>
                    </div>

                    <p className="text-xs text-slate-300 leading-relaxed">{pack.description}</p>
                    {isGlobalPack && <p className="text-[10px] font-mono text-purple-300">Manufacturer pool: all 16 brands · guaranteed Works hardware</p>}

                    <div className="bg-black/50 border border-white/10 rounded-xl p-3 space-y-2">
                      <div className="flex items-center justify-between text-[10px] font-mono">
                        <span className="text-emerald-300 font-bold">
                          1x Guaranteed {pack.guaranteedRarity}+
                        </span>
                        <span className="text-amber-300 font-bold tabular-nums">
                          OEM Works: {activeFilterMfg ? "100%" : `${pack.specializedDropChancePct}%`}
                        </span>
                      </div>

                      <div className="grid grid-cols-2 gap-1.5">
                        {pack.odds.map((entry) => (
                          <div
                            key={entry.rarity}
                            className={`px-2 py-1 rounded border text-[10px] font-mono flex items-center justify-between tabular-nums ${
                              RARITY_STYLES[entry.rarity] || RARITY_STYLES.Standard
                            }`}
                          >
                            <span>{entry.rarity}</span>
                            <span className="font-black">{entry.chancePct}%</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* In-Game Currency Options */}
                  <div className="space-y-2 pt-2 border-t border-white/10">
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => handleOpenPartPack(pack.id, "CRYSTALS")}
                        disabled={!canAffordCrystals}
                        className={`min-h-[42px] py-2 px-3 rounded-xl font-mono font-black text-xs flex items-center justify-center gap-1.5 transition-all whitespace-nowrap cursor-pointer ${
                          canAffordCrystals
                            ? "bg-gradient-to-r from-cyan-500 to-purple-600 hover:from-cyan-400 hover:to-purple-500 text-white shadow-lg shadow-purple-500/20"
                            : "bg-slate-800 text-slate-500 border border-white/5 cursor-not-allowed"
                        }`}
                      >
                        <Gem className="w-3.5 h-3.5" />
                        <span className="tabular-nums">{pack.priceCrystals.toLocaleString()} CRYS</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleOpenPartPack(pack.id, "CR")}
                        disabled={!canAffordCr}
                        className={`min-h-[42px] py-2 px-3 rounded-xl font-mono font-black text-xs flex items-center justify-center gap-1.5 transition-all whitespace-nowrap cursor-pointer ${
                          canAffordCr
                            ? "bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-400 hover:to-orange-500 text-black shadow-lg shadow-amber-500/20"
                            : "bg-slate-800 text-slate-500 border border-white/5 cursor-not-allowed"
                        }`}
                      >
                        <Coins className="w-3.5 h-3.5" />
                        <span className="tabular-nums">{pack.priceCr.toLocaleString()} CR</span>
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
          {sortedPartPacks.length > packsPerPage && (
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-3">
              <span className="text-xs text-slate-400">Showing {((partPage - 1) * packsPerPage) + 1}–{Math.min(partPage * packsPerPage, sortedPartPacks.length)} of {sortedPartPacks.length} part packs · lowest price first</span>
              <div className="flex items-center gap-2">
                <button type="button" onClick={() => setPartPage((p) => Math.max(1, p - 1))} disabled={partPage === 1} className="rounded-lg border border-white/15 px-3 py-2 text-xs font-bold text-white disabled:opacity-30">Previous</button>
                <span className="text-xs tabular-nums text-slate-300">Page {partPage} / {Math.ceil(sortedPartPacks.length / packsPerPage)}</span>
                <button type="button" onClick={() => setPartPage((p) => Math.min(Math.ceil(sortedPartPacks.length / packsPerPage), p + 1))} disabled={partPage >= Math.ceil(sortedPartPacks.length / packsPerPage)} className="rounded-lg border border-white/15 px-3 py-2 text-xs font-bold text-white disabled:opacity-30">Next</button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
