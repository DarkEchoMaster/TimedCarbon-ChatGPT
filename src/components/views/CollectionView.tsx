/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useGame } from "../../context/GameContext";
import Vehicle3DThumbnail from "../track/Vehicle3DThumbnail";
import Vehicle3DViewer from "../track/Vehicle3DViewer";
import MobileTabDropdown from "../ui/MobileTabDropdown";
import CollapsibleSection from "../ui/CollapsibleSection";
import { MANUFACTURERS, VEHICLE_MODELS } from "../../data/genesisData";
import {
  SlidersHorizontal,
  Search,
  RotateCcw,
  ArrowUpDown,
  ShieldCheck,
  Box,
  ChevronLeft,
  ChevronRight,
  Rotate3d
} from "lucide-react";
import { useState, useMemo, useEffect } from "react";

const PAGE_SIZE = 6;

export default function CollectionView() {
  const { vehicles, setActiveTab, setSelectedVehicleId } = useGame();

  const [searchQuery, setSearchQuery] = useState("");
  const [selectedManufacturer, setSelectedManufacturer] = useState("All");
  const [selectedModel, setSelectedModel] = useState("All");
  const [selectedClass, setSelectedClass] = useState("All");
  const [selectedRarity, setSelectedRarity] = useState("All");
  const [selectedOwnership, setSelectedOwnership] = useState("All");
  const [minCPR, setMinCPR] = useState(500);
  const [maxCPR, setMaxCPR] = useState(1000);
  const [sortBy, setSortBy] = useState("tokenId-asc");
  const [currentPage, setCurrentPage] = useState(1);
  const [active3DCardId, setActive3DCardId] = useState<string | null>(null);

  const resetFilters = () => {
    setSearchQuery("");
    setSelectedManufacturer("All");
    setSelectedModel("All");
    setSelectedClass("All");
    setSelectedRarity("All");
    setSelectedOwnership("All");
    setMinCPR(500);
    setMaxCPR(1000);
    setSortBy("tokenId-asc");
    setCurrentPage(1);
  };

  const filteredVehicles = useMemo(() => {
    let result = [...vehicles];

    if (searchQuery.trim() !== "") {
      const q = searchQuery.toLowerCase();
      result = result.filter(
        (v) =>
          v.id.toLowerCase().includes(q) ||
          v.manufacturer.toLowerCase().includes(q) ||
          v.model.toLowerCase().includes(q)
      );
    }

    if (selectedManufacturer !== "All") {
      result = result.filter((v) => v.manufacturer === selectedManufacturer);
    }

    if (selectedModel !== "All") {
      result = result.filter((v) => v.model === selectedModel);
    }

    if (selectedClass !== "All") {
      result = result.filter((v) => v.class === selectedClass);
    }

    if (selectedRarity !== "All") {
      result = result.filter((v) => v.rarity === selectedRarity);
    }

    if (selectedOwnership === "Listed") {
      result = result.filter((v) => v.isListed);
    } else if (selectedOwnership === "Owned") {
      result = result.filter((v) => v.owner === "Player");
    }

    result = result.filter((v) => v.totalCPR >= minCPR && v.totalCPR <= maxCPR);

    result.sort((a, b) => {
      switch (sortBy) {
        case "tokenId-asc":
          return a.tokenId - b.tokenId;
        case "tokenId-desc":
          return b.tokenId - a.tokenId;
        case "cpr-desc":
          return b.totalCPR - a.totalCPR;
        case "cpr-asc":
          return a.totalCPR - b.totalCPR;
        case "price-asc":
          return (a.listPrice || 99999) - (b.listPrice || 99999);
        case "price-desc":
          return (b.listPrice || 0) - (a.listPrice || 0);
        default:
          return a.tokenId - b.tokenId;
      }
    });

    return result;
  }, [
    vehicles,
    searchQuery,
    selectedManufacturer,
    selectedModel,
    selectedClass,
    selectedRarity,
    selectedOwnership,
    minCPR,
    maxCPR,
    sortBy
  ]);

  useEffect(() => {
    setCurrentPage(1);
  }, [
    searchQuery,
    selectedManufacturer,
    selectedModel,
    selectedClass,
    selectedRarity,
    selectedOwnership,
    minCPR,
    maxCPR,
    sortBy
  ]);

  const totalPages = Math.max(1, Math.ceil(filteredVehicles.length / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedVehicles = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return filteredVehicles.slice(start, start + PAGE_SIZE);
  }, [filteredVehicles, safePage]);

  const inspectCar = (carId: string) => {
    setSelectedVehicleId(carId);
    setActiveTab("details");
  };

  return (
    <div className="space-y-6 py-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 border-b border-white/10 pb-4">
        <div>
          <h1 className="text-2xl font-black italic text-white uppercase tracking-wider flex items-center gap-2">
            <Box className="w-6 h-6 text-cyan-400" /> Genesis 3D Registry
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Browse all 45 production vehicles with pooled 3D studio renders and click-to-orbit inspection.
          </p>
        </div>

        <span className="text-xs font-mono text-slate-400 tabular-nums">
          Page {safePage} / {totalPages} · {filteredVehicles.length} Vehicles
        </span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 items-start">
        <div className="lg:col-span-1">
          <CollapsibleSection
            id="collection-filters-panel"
            title="Filters"
            description="Narrow registry results."
            summary={`${filteredVehicles.length} Matches`}
            icon={<SlidersHorizontal className="w-4 h-4" />}
            accent="purple"
            defaultOpen={true}
            bodyClassName="p-4 space-y-4"
            headerActions={
              <button
                type="button"
                onClick={resetFilters}
                className="text-xs font-mono text-slate-400 hover:text-white flex items-center gap-1 transition-colors cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" /> Reset
              </button>
            }
          >
            <div className="relative">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search #, make, model..."
                className="w-full bg-black/40 border border-white/10 focus:border-purple-400/50 rounded-lg pl-3 pr-8 py-2 text-xs text-white placeholder-slate-500 focus:outline-none"
              />
              <Search className="w-3.5 h-3.5 text-slate-500 absolute right-3 top-2.5" />
            </div>

            <div className="grid grid-cols-3 gap-1 bg-black/40 p-1 rounded-lg border border-white/10">
              {(["All", "Listed", "Owned"] as const).map((opt) => (
                <button
                  key={opt}
                  onClick={() => setSelectedOwnership(opt)}
                  className={`py-1.5 rounded-md text-[11px] font-bold transition-all cursor-pointer ${
                    selectedOwnership === opt
                      ? "bg-purple-600 text-white"
                      : "text-slate-400 hover:text-white"
                  }`}
                >
                  {opt === "Owned" ? "Mine" : opt}
                </button>
              ))}
            </div>

            <div className="space-y-2">
              <select
                value={selectedManufacturer}
                onChange={(e) => setSelectedManufacturer(e.target.value)}
                className="w-full bg-black/40 border border-white/10 rounded-lg px-3 py-2 text-xs text-white focus:outline-none"
              >
                <option value="All">All Manufacturers</option>
                {MANUFACTURERS.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>

              <select
                value={selectedModel}
                onChange={(e) => setSelectedModel(e.target.value)}
                className="w-full bg-black/40 border border-white/10 rounded-lg px-3 py-2 text-xs text-white focus:outline-none"
              >
                <option value="All">All Models</option>
                {VEHICLE_MODELS.map((model) => (
                  <option key={model} value={model}>
                    {model}
                  </option>
                ))}
              </select>

              <select
                value={selectedRarity}
                onChange={(e) => setSelectedRarity(e.target.value)}
                className="w-full bg-black/40 border border-white/10 rounded-lg px-3 py-2 text-xs text-white focus:outline-none"
              >
                <option value="All">All Rarities</option>
                <option value="Standard">Standard</option>
                <option value="Rare">Rare</option>
                <option value="Epic">Epic</option>
                <option value="Legendary">Legendary</option>
              </select>
            </div>

            <div>
              <div className="md:hidden">
                <MobileTabDropdown
                  id="mobile-collection-class-select"
                  ariaLabel="Filter collection by racing class"
                  value={selectedClass}
                  onChange={(val) => setSelectedClass(val)}
                  accent="purple"
                  options={[
                    { value: "All", label: "All Classes" },
                    { value: "S", label: "Class S" },
                    { value: "A", label: "Class A" },
                    { value: "B", label: "Class B" },
                    { value: "C", label: "Class C" }
                  ]}
                />
              </div>
              <div className="hidden md:grid grid-cols-5 gap-1 bg-black/40 p-1 rounded-lg border border-white/10">
                {["All", "S", "A", "B", "C"].map((cls) => (
                  <button
                    key={cls}
                    onClick={() => setSelectedClass(cls)}
                    className={`py-1 rounded text-xs font-mono font-bold transition-all cursor-pointer ${
                      selectedClass === cls
                        ? "bg-purple-600 text-white"
                        : "text-slate-400 hover:text-white"
                    }`}
                  >
                    {cls}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5 pt-1">
              <div className="flex justify-between items-center text-[11px] font-mono text-slate-400 tabular-nums">
                <span>CPR Range</span>
                <span className="text-white font-bold">
                  {minCPR}–{maxCPR}
                </span>
              </div>
              <input
                type="range"
                min="500"
                max="1000"
                value={minCPR}
                onChange={(e) => setMinCPR(parseInt(e.target.value))}
                className="w-full accent-purple-500 bg-black/40 h-1.5 rounded-lg appearance-none cursor-pointer"
              />
              <input
                type="range"
                min="500"
                max="1000"
                value={maxCPR}
                onChange={(e) => setMaxCPR(parseInt(e.target.value))}
                className="w-full accent-purple-500 bg-black/40 h-1.5 rounded-lg appearance-none cursor-pointer"
              />
            </div>
          </CollapsibleSection>
        </div>

        <div className="lg:col-span-3 space-y-4">
          <div className="flex flex-wrap justify-between items-center gap-3 pb-1">
            <span className="text-xs text-slate-400 font-mono tabular-nums">
              Showing{" "}
              <strong className="text-white">
                {filteredVehicles.length === 0 ? 0 : (safePage - 1) * PAGE_SIZE + 1}–
                {Math.min(safePage * PAGE_SIZE, filteredVehicles.length)}
              </strong>{" "}
              of <strong className="text-white">{filteredVehicles.length}</strong>
            </span>

            <div className="flex items-center gap-2">
              <ArrowUpDown className="w-3.5 h-3.5 text-slate-400" />
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="bg-black/50 border border-white/10 rounded-lg px-2.5 py-1.5 text-xs text-slate-200 focus:outline-none font-mono"
              >
                <option value="tokenId-asc">Token ID: Low to High</option>
                <option value="tokenId-desc">Token ID: High to Low</option>
                <option value="cpr-desc">CPR: Highest</option>
                <option value="cpr-asc">CPR: Lowest</option>
                <option value="price-asc">Price: Low to High</option>
                <option value="price-desc">Price: High to Low</option>
              </select>
            </div>
          </div>

          {paginatedVehicles.length === 0 ? (
            <div className="bg-glass rounded-xl p-16 text-center space-y-3 border border-dashed border-white/10">
              <p className="text-sm text-slate-300">No vehicles match your filters.</p>
              <button
                onClick={resetFilters}
                className="px-4 py-2 bg-purple-600 hover:bg-purple-500 text-white font-bold text-xs rounded-lg transition-colors cursor-pointer"
              >
                Clear Filters
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5">
              {paginatedVehicles.map((car) => {
                const isPlayerOwned = car.owner === "Player";
                const isLive3D = active3DCardId === car.id;

                return (
                  <div
                    key={car.id}
                    id={`collection-card-${car.tokenId}`}
                    onClick={() => inspectCar(car.id)}
                    className="rounded-xl overflow-hidden bg-black/50 border border-white/10 hover:border-cyan-400/50 transition-all flex flex-col justify-between group cursor-pointer"
                  >
                    <div
                      onClick={(e) => {
                        if (isLive3D) e.stopPropagation();
                      }}
                      className="h-44 bg-gradient-to-b from-slate-900/90 to-black relative overflow-hidden flex items-center justify-center"
                    >
                      {isLive3D ? (
                        <Vehicle3DViewer
                          vehicle={car}
                          height={176}
                          autoRotate={true}
                          interactive={true}
                          showControls={false}
                          className="w-full h-full"
                        />
                      ) : (
                        <Vehicle3DThumbnail
                          vehicle={car}
                          width={420}
                          height={220}
                          className="w-full h-full p-2 transition-transform duration-300 group-hover:scale-105"
                        />
                      )}

                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setActive3DCardId((prev) => (prev === car.id ? null : car.id));
                        }}
                        className={`absolute top-2.5 right-2.5 z-20 px-2 py-1 rounded-md text-[10px] font-mono font-bold flex items-center gap-1 border transition-colors cursor-pointer whitespace-nowrap ${
                          isLive3D
                            ? "bg-cyan-500 text-black border-cyan-300"
                            : "bg-black/75 text-cyan-300 border-white/15 hover:border-cyan-400"
                        }`}
                      >
                        <Rotate3d className="w-3 h-3" />
                        <span>{isLive3D ? "Live 3D" : "Orbit 3D"}</span>
                      </button>

                      {isPlayerOwned && (
                        <span className="absolute bottom-2.5 left-2.5 text-[10px] px-2 py-0.5 bg-black/80 text-emerald-300 border border-emerald-500/30 rounded font-bold flex items-center gap-1 pointer-events-none z-10">
                          <ShieldCheck className="w-3 h-3" /> Owned
                        </span>
                      )}

                      {car.isListed && !isPlayerOwned && (
                        <span className="absolute bottom-2.5 left-2.5 text-[10px] px-2 py-0.5 bg-black/80 text-cyan-300 border border-cyan-500/30 rounded font-mono font-bold tabular-nums pointer-events-none z-10">
                          {car.listPrice} CRYSTALS
                        </span>
                      )}
                    </div>

                    <div className="p-4 space-y-2.5 border-t border-white/5">
                      <div className="flex justify-between items-baseline gap-2">
                        <h3 className="text-sm font-black text-white group-hover:text-cyan-300 transition-colors truncate">
                          {car.manufacturer} {car.model}
                        </h3>
                        <span className="text-xs font-mono font-bold text-white tabular-nums shrink-0">
                          {car.totalCPR} CPR
                        </span>
                      </div>

                      <div className="text-[11px] font-mono text-slate-400 tabular-nums">
                        #{car.tokenId} · {car.rarity} · Class {car.class} · {car.topSpeed} MPH
                      </div>

                      <div className="flex justify-between items-center pt-1.5 text-xs">
                        <span className="flex items-center gap-1.5 text-slate-400 truncate">
                          <span
                            className="w-2.5 h-2.5 rounded-full border border-white/20 shrink-0"
                            style={{ backgroundColor: car.cosmetics.paintColor }}
                          />
                          <span className="truncate">{car.cosmetics.spoiler}</span>
                        </span>
                        <span className="text-cyan-400 font-bold group-hover:translate-x-0.5 transition-transform shrink-0">
                          Inspect →
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {totalPages > 1 && (
            <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
              <button
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                disabled={safePage <= 1}
                className="px-3 py-1.5 rounded-lg bg-black/50 border border-white/10 text-xs font-mono font-bold text-slate-300 hover:text-white disabled:opacity-40 flex items-center gap-1 cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" /> Prev
              </button>

              <div className="flex items-center gap-1 flex-wrap">
                {Array.from({ length: totalPages }).map((_, idx) => {
                  const pageNum = idx + 1;
                  return (
                    <button
                      key={pageNum}
                      onClick={() => setCurrentPage(pageNum)}
                      className={`w-8 h-8 rounded-lg text-xs font-mono font-bold transition-all cursor-pointer tabular-nums ${
                        safePage === pageNum
                          ? "bg-cyan-500 text-black font-black"
                          : "bg-black/40 text-slate-400 hover:text-white border border-white/10"
                      }`}
                    >
                      {pageNum}
                    </button>
                  );
                })}
              </div>

              <button
                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                disabled={safePage >= totalPages}
                className="px-3 py-1.5 rounded-lg bg-black/50 border border-white/10 text-xs font-mono font-bold text-slate-300 hover:text-white disabled:opacity-40 flex items-center gap-1 cursor-pointer"
              >
                Next <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
