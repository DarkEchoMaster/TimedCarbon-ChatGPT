/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useMemo, useState } from "react";
import { useGame } from "../../context/GameContext";
import Part3DViewer from "../track/Part3DViewer";
import Part3DThumbnail from "../track/Part3DThumbnail";
import Vehicle3DThumbnail from "../track/Vehicle3DThumbnail";
import {
  ArrowRight,
  Box,
  Car,
  Check,
  CheckSquare,
  CircleDot,
  Coins,
  Disc,
  Factory,
  Flame,
  Gauge,
  Gem,
  Layers,
  Package,
  Search,
  Shield,
  Sliders,
  Sparkles,
  Square,
  Tag,
  Trash2,
  Truck,
  X
} from "lucide-react";
import { PartCategory, SalvagePart, Vehicle } from "../../types";
import { ALL_MANUFACTURER_BODY_CATALOGS } from "../../data/manufacturerBodyParts";
import { MANUFACTURER_SPECIALIZED_PARTS } from "../../data/partsData";

type InventoryTabMode = "parts" | "listings" | "vehicles" | "manufacturers";
type RarityTier = "Common" | "Rare" | "Epic" | "Exotic";
type PartSortOption = "manufacturer-asc" | "rarity-desc" | "value-desc" | "cpr-desc" | "name-asc";

interface RarityStyleConfig {
  tier: RarityTier;
  rank: number;
  borderClass: string;
  surfaceClass: string;
  textClass: string;
  dotClass: string;
  filterActiveClass: string;
}

const RARITY_STYLE_MAP: Record<RarityTier, RarityStyleConfig> = {
  Common: {
    tier: "Common",
    rank: 1,
    borderClass: "border-2 border-slate-500/75 hover:border-slate-300",
    surfaceClass: "bg-slate-900/50",
    textClass: "text-slate-300",
    dotClass: "bg-slate-400",
    filterActiveClass: "border-slate-300 bg-slate-800/80 text-white"
  },
  Rare: {
    tier: "Rare",
    rank: 2,
    borderClass:
      "border-2 border-cyan-400/80 hover:border-cyan-300 shadow-[0_0_12px_rgba(34,211,238,0.12)]",
    surfaceClass: "bg-cyan-950/20",
    textClass: "text-cyan-300",
    dotClass: "bg-cyan-400",
    filterActiveClass: "border-cyan-300 bg-cyan-950/70 text-cyan-200"
  },
  Epic: {
    tier: "Epic",
    rank: 3,
    borderClass:
      "border-2 border-purple-400/80 hover:border-purple-300 shadow-[0_0_12px_rgba(192,132,252,0.14)]",
    surfaceClass: "bg-purple-950/20",
    textClass: "text-purple-300",
    dotClass: "bg-purple-400",
    filterActiveClass: "border-purple-300 bg-purple-950/70 text-purple-200"
  },
  Exotic: {
    tier: "Exotic",
    rank: 4,
    borderClass:
      "border-2 border-amber-400/90 hover:border-amber-300 shadow-[0_0_15px_rgba(251,191,36,0.2)]",
    surfaceClass: "bg-amber-950/20",
    textClass: "text-amber-300",
    dotClass: "bg-amber-400",
    filterActiveClass: "border-amber-300 bg-amber-950/70 text-amber-200"
  }
};

function resolvePartRarityTier(rarity?: string, level?: string): RarityTier {
  const r = (rarity || "").toLowerCase();
  const lvl = (level || "").toLowerCase();
  if (r === "exotic" || r === "legendary" || lvl === "exotic") return "Exotic";
  if (r === "epic") return "Epic";
  if (r === "rare") return "Rare";
  return "Common";
}

function resolveVehicleRarityTier(rarity?: string): RarityTier {
  const r = (rarity || "").toLowerCase();
  if (r === "exotic" || r === "legendary") return "Exotic";
  if (r === "epic") return "Epic";
  if (r === "rare") return "Rare";
  return "Common";
}

function getSuggestedCrystalPrice(part: SalvagePart): number {
  const cr = Math.max(100, part.valueCredits || 500);
  const tier = resolvePartRarityTier(part.rarity, part.level);
  const multiplier =
    tier === "Exotic" ? 1.35 : tier === "Epic" ? 1.25 : tier === "Rare" ? 1.15 : 1.0;
  return Math.max(5, Math.round(((cr / 100) * multiplier) / 5) * 5);
}

const PART_CATEGORY_CONFIG: {
  key: PartCategory;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  desc: string;
}[] = [
  { key: "chassis", label: "Chassis / Frame", icon: Shield, desc: "Structural monocoques & truck frames" },
  { key: "engine", label: "Engine Block", icon: Flame, desc: "Powertrains, fuel rails & rotors" },
  { key: "forced_induction", label: "Forced Induction", icon: Sparkles, desc: "Turbos, blowers & velocity stacks" },
  { key: "transmission", label: "Transmission", icon: Gauge, desc: "Gearboxes, clutches & transfer cases" },
  { key: "suspension", label: "Suspension", icon: Sliders, desc: "Coilovers, bypass shocks & control arms" },
  { key: "brakes", label: "Brakes", icon: Disc, desc: "Carbon rotors & monobloc calipers" },
  { key: "aero", label: "Aero & Body", icon: Layers, desc: "Wings, chase racks, tonneaus & splitters" },
  { key: "wheels", label: "Wheels & Tires", icon: CircleDot, desc: "Forged alloys, beadlocks & compounds" }
];

const VEHICLE_CLASS_CATEGORIES: {
  carClass: Vehicle["class"];
  title: string;
  subtitle: string;
}[] = [
  { carClass: "S", title: "Class S · Hypercars & Pro Builds", subtitle: "Top-tier race prototypes and maximum-CPR machines" },
  { carClass: "A", title: "Class A · GT, Sport & Trophy Trucks", subtitle: "High-output circuit coupes and competition pickups" },
  { carClass: "B", title: "Class B · Street Tuners & Muscle", subtitle: "Balanced street builds and drift/drag contenders" },
  { carClass: "C", title: "Class C · Heritage & Entry Class", subtitle: "Classic chassis ready for street and club heats" }
];

export default function PartsWorkshopView() {
  const {
    partsInventory,
    marketplacePartListings,
    vehicles,
    playerProfile,
    unlockedSpecializedParts,
    sellOwnedPart,
    sellPartsBulkForCredits,
    listPartForSale,
    listPartsBulkForSale,
    unlistPartListing,
    setSelectedVehicleId,
    setActiveTab
  } = useGame();

  const [activeSubView, setActiveSubView] = useState<InventoryTabMode>("parts");
  const [searchQuery, setSearchQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<PartCategory | "all">("all");
  const [rarityFilter, setRarityFilter] = useState<RarityTier | "all">("all");
  const [mfgFilter, setMfgFilter] = useState<string>("all");
  const [sortBy, setSortBy] = useState<PartSortOption>("manufacturer-asc");

  const [selectedPartId, setSelectedPartId] = useState<string>(
    () => partsInventory[0]?.id || ""
  );
  const [multiSelectedIds, setMultiSelectedIds] = useState<string[]>([]);

  // Single-item marketplace listing form state
  const [singleListCurrency, setSingleListCurrency] = useState<"CRYSTALS" | "CR">("CRYSTALS");
  const [singleListPrice, setSingleListPrice] = useState("25");

  // Multi-select bulk Crystal listing state
  const [bulkPriceMode, setBulkPriceMode] = useState<"suggested" | "custom">("suggested");
  const [bulkCustomCrystalPrice, setBulkCustomCrystalPrice] = useState("35");

  // Action feedback
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
    showMarketplaceLink?: boolean;
  } | null>(null);

  const playerOwnedCars = useMemo(
    () => vehicles.filter((v) => v.owner === "Player"),
    [vehicles]
  );

  const myListedParts = useMemo(
    () => marketplacePartListings.filter((l) => l.seller === "Player"),
    [marketplacePartListings]
  );

  const rarityCounts = useMemo(() => {
    const counts: Record<RarityTier, number> = {
      Common: 0,
      Rare: 0,
      Epic: 0,
      Exotic: 0
    };
    partsInventory.forEach((p) => {
      const tier = resolvePartRarityTier(p.rarity, p.level);
      counts[tier] += 1;
    });
    return counts;
  }, [partsInventory]);

  const inventoryManufacturers = useMemo(() => {
    const set = new Set<string>();
    partsInventory.forEach((p) => {
      if (p.manufacturer) set.add(p.manufacturer);
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [partsInventory]);

  const filteredParts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = partsInventory.filter((p) => {
      if (categoryFilter !== "all" && p.category !== categoryFilter) return false;
      if (rarityFilter !== "all") {
        const tier = resolvePartRarityTier(p.rarity, p.level);
        if (tier !== rarityFilter) return false;
      }
      if (mfgFilter === "universal" && p.manufacturer) return false;
      if (mfgFilter !== "all" && mfgFilter !== "universal" && p.manufacturer !== mfgFilter) {
        return false;
      }
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        (p.manufacturer || "").toLowerCase().includes(q) ||
        p.level.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q)
      );
    });

    const sorted = [...list];
    sorted.sort((a, b) => {
      if (sortBy === "manufacturer-asc") {\n        const manufacturerDiff = (a.manufacturer || "Universal").localeCompare(b.manufacturer || "Universal");\n        return manufacturerDiff !== 0 ? manufacturerDiff : a.name.localeCompare(b.name);\n      }\n      if (sortBy === "rarity-desc") {
        const rankDiff =
          RARITY_STYLE_MAP[resolvePartRarityTier(b.rarity, b.level)].rank -
          RARITY_STYLE_MAP[resolvePartRarityTier(a.rarity, a.level)].rank;
        return rankDiff !== 0 ? rankDiff : b.cprContribution - a.cprContribution;
      }
      if (sortBy === "value-desc") {
        return (b.valueCredits || 0) - (a.valueCredits || 0);
      }
      if (sortBy === "cpr-desc") {
        return b.cprContribution - a.cprContribution;
      }
      return a.name.localeCompare(b.name);
    });
    return sorted;
  }, [partsInventory, categoryFilter, rarityFilter, mfgFilter, searchQuery, sortBy]);

  // Keep inspected part valid even after selling/listing parts
  const inspectedPart = useMemo(() => {
    return (
      partsInventory.find((p) => p.id === selectedPartId) ||
      filteredParts[0] ||
      partsInventory[0] ||
      null
    );
  }, [partsInventory, filteredParts, selectedPartId]);

  const inspectedRarity = inspectedPart
    ? RARITY_STYLE_MAP[resolvePartRarityTier(inspectedPart.rarity, inspectedPart.level)]
    : null;

  // Update suggested listing price when inspecting a new part or changing currency
  useEffect(() => {
    if (!inspectedPart) return;
    if (singleListCurrency === "CRYSTALS") {
      setSingleListPrice(String(getSuggestedCrystalPrice(inspectedPart)));
    } else {
      setSingleListPrice(String(Math.max(200, Math.round((inspectedPart.valueCredits || 500) * 1.15))));
    }
  }, [inspectedPart?.id, singleListCurrency]);

  // Prune any multi-selected IDs that were removed from inventory
  useEffect(() => {
    const ownedSet = new Set(partsInventory.map((p) => p.id));
    setMultiSelectedIds((prev) => {
      const next = prev.filter((id) => ownedSet.has(id));
      return next.length === prev.length ? prev : next;
    });
  }, [partsInventory]);

  const multiSelectedParts = useMemo(() => {
    const set = new Set(multiSelectedIds);
    return partsInventory.filter((p) => set.has(p.id));
  }, [partsInventory, multiSelectedIds]);

  const multiSelectTotals = useMemo(() => {
    const totalCr = multiSelectedParts.reduce(
      (sum, p) => sum + Math.max(100, p.valueCredits || 500),
      0
    );
    const customUnit = Math.max(1, Math.round(parseFloat(bulkCustomCrystalPrice) || 1));
    const totalCrystals = multiSelectedParts.reduce(
      (sum, p) =>
        sum + (bulkPriceMode === "suggested" ? getSuggestedCrystalPrice(p) : customUnit),
      0
    );
    return {
      totalCr,
      totalCrystals: Math.round(totalCrystals)
    };
  }, [multiSelectedParts, bulkPriceMode, bulkCustomCrystalPrice]);

  const filteredCars = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return playerOwnedCars;
    return playerOwnedCars.filter(
      (c) =>
        c.manufacturer.toLowerCase().includes(q) ||
        c.model.toLowerCase().includes(q) ||
        c.class.toLowerCase().includes(q) ||
        `#${c.tokenId}`.includes(q)
    );
  }, [playerOwnedCars, searchQuery]);

  const unlockedWorksList = useMemo(() => {
    return MANUFACTURER_SPECIALIZED_PARTS.filter(
      (sp) => (unlockedSpecializedParts[sp.id] || 0) > 0
    );
  }, [unlockedSpecializedParts]);

  const manufacturerRows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return ALL_MANUFACTURER_BODY_CATALOGS.map((catalog) => {
      const ownedVehicles = playerOwnedCars.filter(
        (v) => v.manufacturer.toLowerCase() === catalog.manufacturerName.toLowerCase()
      );
      const ownedParts = partsInventory.filter(
        (p) => (p.manufacturer || "").toLowerCase() === catalog.manufacturerName.toLowerCase()
      );
      const brandWorksCatalog = MANUFACTURER_SPECIALIZED_PARTS.filter(
        (sp) => sp.manufacturer.toLowerCase() === catalog.manufacturerName.toLowerCase()
      );
      const unlockedWorks = brandWorksCatalog.filter(
        (sp) => (unlockedSpecializedParts[sp.id] || 0) > 0
      );
      return {
        catalog,
        ownedVehicles,
        ownedParts,
        brandWorksCatalog,
        unlockedWorks
      };
    }).filter((row) => {
      if (!q) return true;
      return (
        row.catalog.manufacturerName.toLowerCase().includes(q) ||
        row.catalog.bodyTypeTitle.toLowerCase().includes(q) ||
        row.ownedVehicles.some((v) => v.model.toLowerCase().includes(q)) ||
        row.ownedParts.some((p) => p.name.toLowerCase().includes(q))
      );
    });
  }, [playerOwnedCars, partsInventory, unlockedSpecializedParts, searchQuery]);

  const toggleMultiSelect = (partId: string) => {
    setMultiSelectedIds((prev) =>
      prev.includes(partId) ? prev.filter((id) => id !== partId) : [...prev, partId]
    );
  };

  const handleSelectAllFiltered = () => {
    const filteredIds = filteredParts.map((p) => p.id);
    const allAlreadySelected =
      filteredIds.length > 0 && filteredIds.every((id) => multiSelectedIds.includes(id));
    if (allAlreadySelected) {
      const filteredSet = new Set(filteredIds);
      setMultiSelectedIds((prev) => prev.filter((id) => !filteredSet.has(id)));
    } else {
      setMultiSelectedIds((prev) => Array.from(new Set([...prev, ...filteredIds])));
    }
  };

  const handleSelectDuplicates = () => {
    const seenNames = new Set<string>();
    const dupIds: string[] = [];
    filteredParts.forEach((p) => {
      const key = `${p.name.toLowerCase()}::${p.level}`;
      if (seenNames.has(key)) {
        dupIds.push(p.id);
      } else {
        seenNames.add(key);
      }
    });
    if (dupIds.length === 0) {
      setFeedback({
        type: "error",
        text: "No duplicate parts found in the current filtered view."
      });
      return;
    }
    setMultiSelectedIds((prev) => Array.from(new Set([...prev, ...dupIds])));
  };

  const handleSellSingleDirectCr = (part: SalvagePart) => {
    const res = sellOwnedPart({ partId: part.id, currency: "CR" });
    setFeedback({
      type: res.success ? "success" : "error",
      text: res.message
    });
  };

  const handleListSinglePart = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inspectedPart) return;
    const price = parseFloat(singleListPrice);
    const res = listPartForSale({
      partId: inspectedPart.id,
      price,
      currency: singleListCurrency
    });
    setFeedback({
      type: res.success ? "success" : "error",
      text: res.message,
      showMarketplaceLink: res.success
    });
  };

  const handleBulkSellCr = () => {
    if (multiSelectedParts.length === 0) return;
    const res = sellPartsBulkForCredits(multiSelectedParts.map((p) => p.id));
    setFeedback({
      type: res.success ? "success" : "error",
      text: res.message
    });
    if (res.success) setMultiSelectedIds([]);
  };

  const handleBulkListCrystals = () => {
    if (multiSelectedParts.length === 0) return;
    const customUnit = Math.max(1, Math.round(parseFloat(bulkCustomCrystalPrice) || 1));
    const items = multiSelectedParts.map((p) => ({
      partId: p.id,
      price: bulkPriceMode === "suggested" ? getSuggestedCrystalPrice(p) : customUnit
    }));
    const res = listPartsBulkForSale({ items, currency: "CRYSTALS" });
    setFeedback({
      type: res.success ? "success" : "error",
      text: res.message,
      showMarketplaceLink: res.success
    });
    if (res.success) setMultiSelectedIds([]);
  };

  return (
    <div className="space-y-6 py-6 select-none" id="parts-inventory-root">
      {/* Header + Quick Navigation */}
      <div className="flex flex-col lg:flex-row justify-between items-start lg:items-end gap-4 border-b border-white/10 pb-5">
        <div>
          <h1 className="text-2xl font-black italic text-white uppercase tracking-wider flex items-center gap-2">
            <Package className="w-6 h-6 text-amber-400" /> Parts &amp; Vehicle Inventory
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Inspect owned parts in square slots, view technical specs, sell directly for CR, or list individually or in bulk on the Marketplace.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="text-xs font-mono text-slate-300 mr-1 tabular-nums">
            <span>{partsInventory.length} Parts</span>
            <span className="text-slate-600 mx-1.5">·</span>
            <span>{myListedParts.length} Listed</span>
            <span className="text-slate-600 mx-1.5">·</span>
            <span>{playerOwnedCars.length} Cars</span>
            <span className="text-slate-600 mx-1.5">·</span>
            <strong className="text-amber-300">{playerProfile.credits.toLocaleString()} CR</strong>
            <span className="text-slate-600 mx-1.5">·</span>
            <strong className="text-cyan-300">{Math.round(playerProfile.crystalBalance || 0).toLocaleString()} CRYS</strong>
          </div>

          <button
            type="button"
            onClick={() => setActiveTab("packs")}
            className="px-3.5 py-2 bg-cyan-500 hover:bg-cyan-400 text-black font-black text-xs uppercase rounded-lg flex items-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer"
          >
            <Package className="w-3.5 h-3.5" /> Part Packs
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("packs")}
            className="px-3.5 py-2 bg-purple-600 hover:bg-purple-500 text-white font-black text-xs uppercase rounded-lg flex items-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer"
          >
            <Car className="w-3.5 h-3.5" /> Car Packs
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("marketplace")}
            className="px-3.5 py-2 bg-white/10 hover:bg-white/20 text-white font-black text-xs uppercase rounded-lg flex items-center gap-1.5 border border-white/15 transition-colors whitespace-nowrap cursor-pointer"
          >
            Marketplace <ArrowRight className="w-3.5 h-3.5 text-cyan-400" />
          </button>
        </div>
      </div>

      {/* Feedback Banner */}
      {feedback && (
        <div
          className={`px-4 py-3 rounded-xl border text-xs font-mono font-bold flex flex-wrap items-center justify-between gap-3 ${
            feedback.type === "success"
              ? "bg-emerald-950/70 border-emerald-500/40 text-emerald-300"
              : "bg-red-950/70 border-red-500/40 text-red-300"
          }`}
        >
          <span>{feedback.text}</span>
          <div className="flex items-center gap-3">
            {feedback.showMarketplaceLink && (
              <button
                type="button"
                onClick={() => setActiveTab("marketplace")}
                className="px-3 py-1 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-black font-black text-[11px] uppercase whitespace-nowrap cursor-pointer"
              >
                View on Marketplace
              </button>
            )}
            <button
              type="button"
              onClick={() => setFeedback(null)}
              aria-label="Dismiss notification"
              className="text-slate-400 hover:text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Primary Inventory Sub-Navigation Tabs */}
      <div className="flex flex-wrap items-center gap-2 border-b border-white/10 pb-3">
        {[
          {
            id: "parts" as const,
            label: `Parts Inventory (${partsInventory.length})`,
            icon: Package
          },
          {
            id: "listings" as const,
            label: `Active Marketplace Listings (${myListedParts.length})`,
            icon: Tag
          },
          {
            id: "vehicles" as const,
            label: `Owned Vehicles (${playerOwnedCars.length})`,
            icon: Car
          },
          {
            id: "manufacturers" as const,
            label: `By Manufacturer (${ALL_MANUFACTURER_BODY_CATALOGS.length})`,
            icon: Factory
          }
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = activeSubView === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveSubView(tab.id)}
              className={`px-4 py-2 rounded-lg text-xs font-bold flex items-center gap-2 transition-colors whitespace-nowrap cursor-pointer ${
                isActive
                  ? "bg-cyan-500 text-black"
                  : "bg-white/5 text-slate-300 hover:text-white hover:bg-white/10"
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* ============================================================ */}
      {/* TAB 1: SQUARE PARTS INVENTORY + DETAILS + BULK SELL / LIST   */}
      {/* ============================================================ */}
      {activeSubView === "parts" && (
        <div className="space-y-4">
          {/* Search, Category, Manufacturer & Sort Controls */}
          <div className="bg-[#080c18] border border-white/10 rounded-xl p-3.5 space-y-3">
            <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5">
              <div className="md:col-span-5 relative">
                <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  id="inventory-parts-search"
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search part name, brand, level, or specs..."
                  className="w-full bg-black/60 border border-white/15 rounded-lg pl-8 pr-8 py-2 text-xs text-white focus:outline-none focus:border-cyan-400"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery("")}
                    aria-label="Clear search"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              <div className="md:col-span-3">
                <select
                  aria-label="Filter by part category"
                  value={categoryFilter}
                  onChange={(e) => setCategoryFilter(e.target.value as PartCategory | "all")}
                  className="w-full bg-black/60 border border-white/15 rounded-lg px-2.5 py-2 text-xs text-white focus:outline-none focus:border-cyan-400"
                >
                  <option value="all">All Categories ({partsInventory.length})</option>
                  {PART_CATEGORY_CONFIG.map((cat) => (
                    <option key={cat.key} value={cat.key}>
                      {cat.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="md:col-span-2">
                <select
                  aria-label="Filter by manufacturer"
                  value={mfgFilter}
                  onChange={(e) => setMfgFilter(e.target.value)}
                  className="w-full bg-black/60 border border-white/15 rounded-lg px-2.5 py-2 text-xs text-white focus:outline-none focus:border-cyan-400"
                >
                  <option value="all">All Brands</option>
                  <option value="universal">Universal Fit</option>
                  {inventoryManufacturers.map((mfg) => (
                    <option key={mfg} value={mfg}>
                      {mfg}
                    </option>
                  ))}
                </select>
              </div>

              <div className="md:col-span-2">
                <select
                  aria-label="Sort inventory parts"
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as PartSortOption)}
                  className="w-full bg-black/60 border border-white/15 rounded-lg px-2.5 py-2 text-xs text-white focus:outline-none focus:border-cyan-400"
                >
                  <option value="manufacturer-asc">Sort: Manufacturer A–Z</option>\n                  <option value="rarity-desc">Sort: Rarity</option>
                  <option value="value-desc">Sort: CR Value</option>
                  <option value="cpr-desc">Sort: +CPR</option>
                  <option value="name-asc">Sort: Name A–Z</option>
                </select>
              </div>
            </div>

            {/* Rarity Filter Strip & Multi-Select Helpers */}
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2.5 pt-1 border-t border-white/10">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[11px] font-mono uppercase text-slate-400 mr-1">
                  Rarity:
                </span>
                <button
                  type="button"
                  onClick={() => setRarityFilter("all")}
                  className={`px-2.5 py-1 rounded-lg border text-xs font-mono font-bold whitespace-nowrap cursor-pointer transition-colors ${
                    rarityFilter === "all"
                      ? "border-white bg-white/15 text-white"
                      : "border-white/15 bg-black/40 text-slate-400 hover:text-white"
                  }`}
                >
                  All ({partsInventory.length})
                </button>
                {(["Common", "Rare", "Epic", "Exotic"] as RarityTier[]).map((tier) => {
                  const style = RARITY_STYLE_MAP[tier];
                  const isSelected = rarityFilter === tier;
                  return (
                    <button
                      key={tier}
                      type="button"
                      onClick={() => setRarityFilter(tier)}
                      className={`px-2.5 py-1 rounded-lg border-2 text-xs font-mono font-bold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-all ${
                        isSelected
                          ? style.filterActiveClass
                          : `bg-black/40 ${style.textClass} border-white/15 hover:border-white/40`
                      }`}
                    >
                      <span className={`w-2 h-2 rounded-full ${style.dotClass}`} />
                      <span>
                        {tier} ({rarityCounts[tier]})
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  id="btn-select-all-filtered"
                  onClick={handleSelectAllFiltered}
                  className="px-2.5 py-1.5 rounded-lg bg-white/5 hover:bg-white/15 border border-white/15 text-[11px] font-mono font-bold text-slate-200 inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                >
                  <CheckSquare className="w-3.5 h-3.5 text-cyan-400" />
                  <span>
                    {filteredParts.length > 0 &&
                    filteredParts.every((p) => multiSelectedIds.includes(p.id))
                      ? "Unselect Filtered"
                      : `Select Filtered (${filteredParts.length})`}
                  </span>
                </button>

                <button
                  type="button"
                  id="btn-select-duplicates"
                  onClick={handleSelectDuplicates}
                  className="px-2.5 py-1.5 rounded-lg bg-white/5 hover:bg-white/15 border border-white/15 text-[11px] font-mono font-bold text-slate-200 whitespace-nowrap cursor-pointer"
                >
                  Select Duplicates
                </button>

                {multiSelectedIds.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setMultiSelectedIds([])}
                    className="px-2.5 py-1.5 rounded-lg bg-red-500/15 hover:bg-red-500/25 border border-red-400/35 text-[11px] font-mono font-bold text-red-200 whitespace-nowrap cursor-pointer"
                  >
                    Clear ({multiSelectedIds.length})
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Multi-Select Bulk Action Bar */}
          {multiSelectedParts.length > 0 && (
            <div
              id="inventory-bulk-actions-bar"
              className="bg-[#081022] border-2 border-cyan-400/60 rounded-xl p-4 flex flex-col xl:flex-row xl:items-center justify-between gap-4 shadow-xl"
            >
              <div className="space-y-1">
                <div className="text-sm font-black text-white uppercase tracking-wide flex items-center gap-2">
                  <CheckSquare className="w-4 h-4 text-cyan-400" />
                  <span>
                    {multiSelectedParts.length} Part{multiSelectedParts.length === 1 ? "" : "s"} Selected
                  </span>
                </div>
                <p className="text-xs font-mono text-slate-300 tabular-nums">
                  Direct Sale Payout:{" "}
                  <strong className="text-amber-300">
                    {multiSelectTotals.totalCr.toLocaleString()} CR
                  </strong>
                  <span className="text-slate-500 mx-2">·</span>
                  Crystal Listing Total:{" "}
                  <strong className="text-cyan-300">
                    {multiSelectTotals.totalCrystals.toLocaleString()} CRYS
                  </strong>
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                {/* Direct CR Bulk Sell */}
                <button
                  type="button"
                  id="btn-bulk-sell-cr"
                  onClick={handleBulkSellCr}
                  className="px-3.5 py-2 bg-amber-400 hover:bg-amber-300 text-black font-black text-xs uppercase rounded-lg inline-flex items-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer"
                >
                  <Coins className="w-3.5 h-3.5" />
                  <span>Sell Directly for {multiSelectTotals.totalCr.toLocaleString()} CR</span>
                </button>

                {/* Bulk Crystal Pricing Mode + List Button */}
                <div className="flex flex-wrap items-center gap-1.5 bg-black/50 border border-white/15 rounded-lg p-1">
                  <select
                    aria-label="Bulk Crystal pricing mode"
                    value={bulkPriceMode}
                    onChange={(e) => setBulkPriceMode(e.target.value as "suggested" | "custom")}
                    className="bg-slate-900 text-xs font-mono text-white rounded px-2 py-1.5 focus:outline-none"
                  >
                    <option value="suggested">Suggested Floor CRYS</option>
                    <option value="custom">Custom CRYS / Part</option>
                  </select>

                  {bulkPriceMode === "custom" && (
                    <input
                      type="number"
                      step="5"
                      min="5"
                      value={bulkCustomCrystalPrice}
                      onChange={(e) => setBulkCustomCrystalPrice(e.target.value)}
                      className="w-20 bg-black/80 border border-white/15 rounded px-2 py-1.5 text-xs font-mono text-cyan-300 tabular-nums focus:outline-none"
                    />
                  )}

                  <button
                    type="button"
                    id="btn-bulk-list-crystals"
                    onClick={handleBulkListCrystals}
                    className="px-3.5 py-1.5 bg-cyan-500 hover:bg-cyan-400 text-black font-black text-xs uppercase rounded-md inline-flex items-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <Gem className="w-3.5 h-3.5" />
                    <span>
                      List on Marketplace ({multiSelectTotals.totalCrystals.toLocaleString()} CRYS)
                    </span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Main 2-Column Inventory Grid + Part Details Inspector */}
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
            {/* LEFT: Square Part Grid */}
            <div className="xl:col-span-8 space-y-3">
              <div className="flex items-center justify-between text-xs font-mono text-slate-400">
                <span>
                  Showing {filteredParts.length} of {partsInventory.length} owned parts
                </span>
                <span>Click square to inspect · Toggle box to multi-select</span>
              </div>

              {filteredParts.length === 0 ? (
                <div className="bg-[#080c18] border border-dashed border-white/15 rounded-2xl p-12 text-center space-y-3">
                  <Package className="w-10 h-10 text-slate-600 mx-auto" />
                  <p className="text-sm text-slate-300">
                    No inventory parts match your current search or filters.
                  </p>
                  <div className="flex flex-wrap justify-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setSearchQuery("");
                        setCategoryFilter("all");
                        setRarityFilter("all");
                        setMfgFilter("all");
                      }}
                      className="px-3.5 py-2 bg-white/10 hover:bg-white/20 text-white text-xs font-bold rounded-lg cursor-pointer"
                    >
                      Reset Filters
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveTab("packs")}
                      className="px-3.5 py-2 bg-cyan-500 hover:bg-cyan-400 text-black text-xs font-black rounded-lg cursor-pointer"
                    >
                      Buy Part Packs
                    </button>
                  </div>
                </div>
              ) : (
                <div
                  id="inventory-square-grid"
                  className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3"
                >
                  {filteredParts.map((part) => {
                    const rarityTier = resolvePartRarityTier(part.rarity, part.level);
                    const style = RARITY_STYLE_MAP[rarityTier];
                    const isInspected = inspectedPart?.id === part.id;
                    const isChecked = multiSelectedIds.includes(part.id);

                    return (
                      <div
                        key={part.id}
                        id={`inv-square-${part.id}`}
                        onClick={() => setSelectedPartId(part.id)}
                        role="button"
                        tabIndex={0}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" || e.key === " ") {
                            e.preventDefault();
                            setSelectedPartId(part.id);
                          }
                        }}
                        className={`group rounded-xl overflow-hidden flex flex-col text-left transition-all cursor-pointer ${
                          style.borderClass
                        } ${style.surfaceClass} ${
                          isInspected
                            ? "ring-2 ring-white/80"
                            : isChecked
                            ? "ring-2 ring-cyan-400/80"
                            : ""
                        }`}
                      >
                        {/* 1:1 Square Part Image Container */}
                        <div className="relative w-full aspect-square bg-[#050814] flex items-center justify-center p-3 overflow-hidden">
                          <Part3DThumbnail
                            category={part.category}
                            variant={part.name}
                            tier={part.level}
                            width={144}
                            height={144}
                            className="w-full h-full object-contain transition-transform duration-200 group-hover:scale-105"
                          />

                          {/* Rarity Text Label (Top-Left, Clean Typography) */}
                          <span
                            className={`absolute top-2 left-2.5 text-[10px] font-mono font-black uppercase tracking-wider ${style.textClass}`}
                          >
                            {style.tier}
                          </span>

                          {/* Multi-Select Checkbox (Top-Right) */}
                          <button
                            type="button"
                            aria-label={`Select ${part.name} for bulk actions`}
                            aria-pressed={isChecked}
                            onClick={(e) => {
                              e.stopPropagation();
                              toggleMultiSelect(part.id);
                            }}
                            className={`absolute top-2 right-2 w-7 h-7 rounded-lg border flex items-center justify-center transition-colors cursor-pointer ${
                              isChecked
                                ? "bg-cyan-500 border-cyan-300 text-black"
                                : "bg-black/75 border-white/25 text-slate-300 hover:border-cyan-400"
                            }`}
                          >
                            {isChecked ? (
                              <Check className="w-4 h-4 stroke-[3]" />
                            ) : (
                              <Square className="w-3.5 h-3.5" />
                            )}
                          </button>

                          {/* Stats Footer inside Square Image */}
                          <div className="absolute bottom-2 left-2.5 right-2.5 flex items-center justify-between text-[11px] font-mono font-bold tabular-nums pointer-events-none">
                            <span className="text-cyan-300">+{part.cprContribution} CPR</span>
                            {part.horsepowerBoost ? (
                              <span className="text-red-400">+{part.horsepowerBoost} HP</span>
                            ) : (
                              <span className="text-slate-400">{part.level}</span>
                            )}
                          </div>
                        </div>

                        {/* Compact Tile Footer */}
                        <div className="p-2.5 border-t border-white/10 space-y-0.5 bg-black/40">
                          <h3 className="text-xs font-bold text-white truncate">{part.name}</h3>
                          <div className="flex items-center justify-between gap-1 text-[11px] font-mono text-slate-400 tabular-nums">
                            <span className="truncate">
                              {part.manufacturer ||
                                PART_CATEGORY_CONFIG.find((c) => c.key === part.category)
                                  ?.label ||
                                part.category}
                            </span>
                            <span className="text-amber-300 font-bold shrink-0">
                              {part.valueCredits.toLocaleString()} CR
                            </span>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* RIGHT: Sticky Selected Part Details & Marketplace Sale Panel */}
            <aside className="xl:col-span-4 xl:sticky xl:top-24">
              {inspectedPart && inspectedRarity ? (
                <div
                  id="inventory-part-details-panel"
                  className={`rounded-2xl p-4 sm:p-5 space-y-4 ${inspectedRarity.borderClass} ${inspectedRarity.surfaceClass}`}
                >
                  <div className="flex items-center justify-between gap-2 text-xs font-mono">
                    <span className="text-slate-300 font-bold inline-flex items-center gap-1.5">
                      <Box className="w-3.5 h-3.5 text-cyan-400" /> Part Details
                    </span>
                    <span className={`font-black uppercase ${inspectedRarity.textClass}`}>
                      {inspectedRarity.tier} · {inspectedPart.level}
                    </span>
                  </div>

                  {/* Interactive Square 3D Preview */}
                  <div className="w-full aspect-square max-h-[250px] bg-black/80 rounded-xl border border-white/10 overflow-hidden mx-auto">
                    <Part3DViewer
                      category={inspectedPart.category}
                      variant={inspectedPart.name}
                      name={inspectedPart.name}
                      tier={inspectedPart.level}
                      rarity={inspectedPart.rarity}
                      height={240}
                      autoRotate={true}
                      interactive={true}
                      className="w-full h-full"
                    />
                  </div>

                  {/* Name & Technical Breakdown */}
                  <div className="space-y-2">
                    <h2 className="text-base font-black text-white leading-snug">
                      {inspectedPart.name}
                    </h2>
                    <p className="text-xs text-slate-300 leading-relaxed">
                      {inspectedPart.description}
                    </p>

                    <div className="grid grid-cols-2 gap-2 pt-2 border-t border-white/10 text-xs font-mono tabular-nums">
                      <div>
                        <span className="text-[10px] text-slate-400 uppercase block">
                          Category
                        </span>
                        <span className="text-white font-bold">
                          {PART_CATEGORY_CONFIG.find((c) => c.key === inspectedPart.category)
                            ?.label || inspectedPart.category}
                        </span>
                      </div>
                      <div>
                        <span className="text-[10px] text-slate-400 uppercase block">
                          Fitment / Brand
                        </span>
                        <span className="text-white font-bold">
                          {inspectedPart.manufacturer || "Universal"}
                        </span>
                      </div>
                      <div>
                        <span className="text-[10px] text-slate-400 uppercase block">
                          Performance
                        </span>
                        <span className="text-cyan-300 font-bold">
                          +{inspectedPart.cprContribution} CPR
                          {inspectedPart.horsepowerBoost
                            ? ` · +${inspectedPart.horsepowerBoost} HP`
                            : ""}
                        </span>
                      </div>
                      <div>
                        <span className="text-[10px] text-slate-400 uppercase block">
                          Direct CR Value
                        </span>
                        <span className="text-amber-300 font-bold">
                          {Math.max(100, inspectedPart.valueCredits || 500).toLocaleString()} CR
                        </span>
                      </div>
                    </div>

                    {inspectedPart.obtainedFrom && (
                      <div className="text-[11px] font-mono text-slate-400 pt-1">
                        Origin: <span className="text-slate-200">{inspectedPart.obtainedFrom}</span>
                      </div>
                    )}
                  </div>

                  {/* Direct Sale for CR */}
                  <div className="pt-3 border-t border-white/10 space-y-2.5">
                    <button
                      type="button"
                      id="btn-detail-sell-cr"
                      onClick={() => handleSellSingleDirectCr(inspectedPart)}
                      className="w-full py-2.5 px-4 bg-amber-400 hover:bg-amber-300 text-black font-black text-xs uppercase rounded-xl flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <Coins className="w-4 h-4" />
                      <span>
                        Sell Directly for{" "}
                        {Math.max(100, inspectedPart.valueCredits || 500).toLocaleString()} CR
                      </span>
                    </button>

                    {/* List on Marketplace Form */}
                    <form
                      onSubmit={handleListSinglePart}
                      className="bg-black/45 border border-white/10 rounded-xl p-3 space-y-2.5"
                    >
                      <div className="flex items-center justify-between text-[11px] font-mono">
                        <span className="font-bold text-cyan-300 uppercase">
                          List on Marketplace
                        </span>
                        <span className="text-slate-400 tabular-nums">
                          Est. {getSuggestedCrystalPrice(inspectedPart).toLocaleString()} CRYS
                        </span>
                      </div>

                      <div className="grid grid-cols-3 gap-2">
                        <input
                          type="number"
                          step={singleListCurrency === "CRYSTALS" ? "5" : "100"}
                          min={singleListCurrency === "CRYSTALS" ? "5" : "100"}
                          value={singleListPrice}
                          onChange={(e) => setSingleListPrice(e.target.value)}
                          required
                          aria-label="Marketplace asking price"
                          className="col-span-2 bg-black/70 border border-white/15 focus:border-cyan-400 rounded-lg px-3 py-2 text-xs font-mono font-bold text-white tabular-nums focus:outline-none"
                        />
                        <select
                          aria-label="Listing currency"
                          value={singleListCurrency}
                          onChange={(e) =>
                            setSingleListCurrency(e.target.value as "CRYSTALS" | "CR")
                          }
                          className="bg-slate-900 border border-white/15 rounded-lg px-2 py-2 text-xs font-mono font-bold text-cyan-300 focus:outline-none"
                        >
                          <option value="CRYSTALS">CRYS</option>
                          <option value="CR">CR</option>
                        </select>
                      </div>

                      <button
                        type="submit"
                        id="btn-detail-list-marketplace"
                        className="w-full py-2.5 px-4 bg-cyan-500 hover:bg-cyan-400 text-black font-black text-xs uppercase rounded-lg flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                      >
                        <Tag className="w-3.5 h-3.5" />
                        <span>List for {singleListCurrency === "CRYSTALS" ? "CRYSTALS" : "CR"}</span>
                      </button>
                    </form>
                  </div>
                </div>
              ) : (
                <div className="bg-[#080c18] border border-white/10 rounded-2xl p-8 text-center space-y-2">
                  <Box className="w-8 h-8 text-slate-600 mx-auto" />
                  <p className="text-xs text-slate-400">
                    Click any square part slot to inspect details and list it for sale.
                  </p>
                </div>
              )}
            </aside>
          </div>
        </div>
      )}

      {/* ============================================================ */}
      {/* TAB 2: ACTIVE MARKETPLACE LISTINGS (PLAYER PARTS ON SALE)    */}
      {/* ============================================================ */}
      {activeSubView === "listings" && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-black text-white uppercase tracking-wider">
                Your Active Marketplace Part Listings ({myListedParts.length})
              </h2>
              <p className="text-xs text-slate-400">
                Parts currently listed for sale on the Crystal &amp; CR Marketplace. Cancel anytime to pull back into Inventory.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setActiveTab("marketplace")}
              className="px-3.5 py-2 bg-cyan-500 hover:bg-cyan-400 text-black font-black text-xs uppercase rounded-lg inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              Open Marketplace <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {myListedParts.length === 0 ? (
            <div className="bg-[#080c18] border border-dashed border-white/15 rounded-2xl p-12 text-center space-y-3">
              <Tag className="w-10 h-10 text-slate-600 mx-auto" />
              <p className="text-sm text-slate-300">
                You have no parts listed on the marketplace yet.
              </p>
              <button
                type="button"
                onClick={() => setActiveSubView("parts")}
                className="px-4 py-2 bg-cyan-500 hover:bg-cyan-400 text-black font-black text-xs uppercase rounded-lg cursor-pointer"
              >
                Browse Parts Inventory
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
              {myListedParts.map((listing) => {
                const { part } = listing;
                const tier = resolvePartRarityTier(part.rarity, part.level);
                const style = RARITY_STYLE_MAP[tier];
                return (
                  <div
                    key={listing.id}
                    className={`rounded-xl overflow-hidden flex flex-col justify-between ${style.borderClass} ${style.surfaceClass}`}
                  >
                    <div className="relative w-full aspect-square bg-[#050814] flex items-center justify-center p-3">
                      <Part3DThumbnail
                        category={part.category}
                        variant={part.name}
                        tier={part.level}
                        width={144}
                        height={144}
                        className="w-full h-full object-contain"
                      />
                      <span
                        className={`absolute top-2 left-2.5 text-[10px] font-mono font-black uppercase ${style.textClass}`}
                      >
                        {tier}
                      </span>
                      <span className="absolute bottom-2 left-2.5 text-[11px] font-mono font-bold text-cyan-300 tabular-nums">
                        {listing.currency === "CRYSTALS"
                          ? `${Math.round(listing.price).toLocaleString()} CRYS`
                          : `${listing.price.toLocaleString()} ${listing.currency}`}
                      </span>
                    </div>

                    <div className="p-2.5 border-t border-white/10 space-y-2 bg-black/40">
                      <h3 className="text-xs font-bold text-white truncate">{part.name}</h3>
                      <button
                        type="button"
                        onClick={() => {
                          const res = unlistPartListing(listing.id);
                          setFeedback({
                            type: res.success ? "success" : "error",
                            text: res.message
                          });
                        }}
                        className="w-full py-1.5 bg-red-500/15 hover:bg-red-500 text-red-300 hover:text-white border border-red-500/35 rounded-lg text-[11px] font-bold inline-flex items-center justify-center gap-1 transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-3 h-3" /> Cancel Listing
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ============================================================ */}
      {/* TAB 3: OWNED VEHICLES BY CLASS + WORKS HARDWARE              */}
      {/* ============================================================ */}
      {activeSubView === "vehicles" && (
        <div className="space-y-6">
          {unlockedWorksList.length > 0 && (
            <div className="bg-[#080c18] border border-white/10 rounded-2xl p-4 sm:p-5 space-y-3.5">
              <div className="flex items-center justify-between gap-3 border-b border-white/10 pb-3">
                <div>
                  <h3 className="text-sm font-black text-white uppercase tracking-wide">
                    Unlocked Works Hardware ({unlockedWorksList.length})
                  </h3>
                  <p className="text-[11px] text-slate-400">
                    Brand-locked factory upgrades ready to equip in your Garage
                  </p>
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                {unlockedWorksList.map((sp) => {
                  const tier = resolveVehicleRarityTier(sp.rarity);
                  const style = RARITY_STYLE_MAP[tier];
                  return (
                    <div
                      key={sp.id}
                      className={`rounded-xl p-3 space-y-1.5 ${style.borderClass} ${style.surfaceClass}`}
                    >
                      <div className="flex items-center justify-between gap-2 text-[11px] font-mono font-bold">
                        <span className={style.textClass}>{style.tier}</span>
                        <span className="text-slate-300">
                          {sp.manufacturer} · x{unlockedSpecializedParts[sp.id]}
                        </span>
                      </div>
                      <h4 className="text-xs font-bold text-white truncate">{sp.name}</h4>
                      <p className="text-[11px] font-mono text-slate-300">
                        {sp.hardwareTag} · +{sp.cprBonus} CPR
                        {sp.hpBonus ? ` · +${sp.hpBonus} HP` : ""}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          <div className="space-y-4">
            {VEHICLE_CLASS_CATEGORIES.map((clsCat) => {
              const classCars = filteredCars.filter((c) => c.class === clsCat.carClass);
              return (
                <div
                  key={clsCat.carClass}
                  className="bg-[#080c18] border border-white/10 rounded-2xl p-4 sm:p-5 space-y-3.5"
                >
                  <div className="flex items-center justify-between gap-3 border-b border-white/10 pb-3">
                    <div>
                      <h3 className="text-sm font-black text-white uppercase tracking-wide">
                        {clsCat.title}
                      </h3>
                      <p className="text-[11px] text-slate-400">{clsCat.subtitle}</p>
                    </div>
                    <span className="text-xs font-mono font-bold text-purple-300 shrink-0 tabular-nums">
                      {classCars.length} Owned
                    </span>
                  </div>

                  {classCars.length > 0 ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
                      {classCars.map((car) => {
                        const style = RARITY_STYLE_MAP[resolveVehicleRarityTier(car.rarity)];
                        const isTruck =
                          car.manufacturer.toLowerCase().includes("caliber") ||
                          car.manufacturer.toLowerCase().includes("hellion");
                        return (
                          <div
                            key={car.id}
                            className={`rounded-xl p-3 flex flex-col justify-between gap-3 ${style.borderClass} ${style.surfaceClass}`}
                          >
                            <div className="space-y-2.5">
                              <div className="h-28 rounded-lg bg-black/75 border border-white/10 overflow-hidden flex items-center justify-center">
                                <Vehicle3DThumbnail
                                  vehicle={car}
                                  width={240}
                                  height={112}
                                  className="w-full h-full object-contain"
                                />
                              </div>

                              <div className="space-y-1">
                                <div className="flex items-center justify-between gap-2 text-[10px] font-mono">
                                  <span className={`font-black uppercase ${style.textClass}`}>
                                    {style.tier}
                                  </span>
                                  <span className="text-slate-400 inline-flex items-center gap-1">
                                    {isTruck && <Truck className="w-3 h-3 text-amber-300" />}
                                    #{car.tokenId} · {car.drive || "RWD"}
                                  </span>
                                </div>

                                <h4 className="text-sm font-black text-white truncate">
                                  {car.manufacturer} {car.model}
                                </h4>
                                <p className="text-[11px] font-mono text-slate-300 tabular-nums">
                                  {car.totalCPR} CPR · {car.horsepower || 0} HP ·{" "}
                                  {car.topSpeed || 0} MPH
                                </p>
                              </div>
                            </div>

                            <button
                              type="button"
                              onClick={() => {
                                setSelectedVehicleId(car.id);
                                setActiveTab("garage");
                              }}
                              className="w-full py-1.5 bg-white/5 hover:bg-cyan-500/20 border border-white/15 hover:border-cyan-400/50 text-xs font-bold text-cyan-300 rounded-lg transition-colors cursor-pointer"
                            >
                              Customize in Garage
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 py-1 text-xs text-slate-500">
                      <span>No Class {clsCat.carClass} vehicles owned yet.</span>
                      <button
                        type="button"
                        onClick={() => setActiveTab("packs")}
                        className="text-purple-300 hover:text-purple-200 font-mono font-bold inline-flex items-center gap-1 cursor-pointer"
                      >
                        Browse Car Packs <ArrowRight className="w-3 h-3" />
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ============================================================ */}
      {/* TAB 4: BY MANUFACTURER                                       */}
      {/* ============================================================ */}
      {activeSubView === "manufacturers" && (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
          {manufacturerRows.map(
            ({ catalog, ownedVehicles, ownedParts, brandWorksCatalog, unlockedWorks }) => (
              <div
                key={catalog.familyId}
                className="bg-[#080c18] border border-white/10 rounded-2xl p-4 sm:p-5 space-y-4"
              >
                <div className="flex items-start justify-between gap-3 border-b border-white/10 pb-3.5">
                  <div className="min-w-0 space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: catalog.accentColor }}
                      />
                      <h3 className="text-base font-black text-white uppercase tracking-wide">
                        {catalog.manufacturerName}
                      </h3>
                      {catalog.isTruck && (
                        <span className="text-[10px] font-mono font-bold uppercase text-amber-300 inline-flex items-center gap-1">
                          <Truck className="w-3.5 h-3.5" /> Pickup Truck
                        </span>
                      )}
                      <span className="text-[11px] font-mono text-slate-500">
                        {catalog.bodyArchitectureCode}
                      </span>
                    </div>
                    <p className="text-xs text-slate-400 leading-snug">
                      {catalog.bodyTypeTitle}
                    </p>
                  </div>

                  <div className="text-right text-[11px] font-mono tabular-nums shrink-0">
                    <span className="text-cyan-300 font-bold block">
                      {ownedVehicles.length} Car{ownedVehicles.length === 1 ? "" : "s"}
                    </span>
                    <span className="text-slate-400 block">
                      {ownedParts.length} Part{ownedParts.length === 1 ? "" : "s"} ·{" "}
                      {unlockedWorks.length}/{brandWorksCatalog.length} Works
                    </span>
                  </div>
                </div>

                {/* Owned Parts Squares for this Brand */}
                <div className="space-y-2">
                  <span className="text-[11px] font-mono uppercase tracking-wider text-slate-400 font-semibold block">
                    Owned Parts ({ownedParts.length})
                  </span>
                  {ownedParts.length > 0 ? (
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                      {ownedParts.map((part) => {
                        const tier = resolvePartRarityTier(part.rarity, part.level);
                        const style = RARITY_STYLE_MAP[tier];
                        return (
                          <button
                            key={part.id}
                            type="button"
                            onClick={() => {
                              setSelectedPartId(part.id);
                              setActiveSubView("parts");
                            }}
                            className={`rounded-xl overflow-hidden text-left flex flex-col transition-all cursor-pointer ${style.borderClass} ${style.surfaceClass}`}
                          >
                            <div className="w-full aspect-square bg-[#050814] p-2.5 flex items-center justify-center relative">
                              <Part3DThumbnail
                                category={part.category}
                                variant={part.name}
                                tier={part.level}
                                width={128}
                                height={128}
                                className="w-full h-full object-contain"
                              />
                              <span
                                className={`absolute top-1.5 left-2 text-[10px] font-mono font-black uppercase ${style.textClass}`}
                              >
                                {tier}
                              </span>
                            </div>
                            <div className="p-2 border-t border-white/10 bg-black/40">
                              <span className="text-[11px] font-bold text-white block truncate">
                                {part.name}
                              </span>
                              <span className="text-[10px] font-mono text-cyan-300 tabular-nums">
                                +{part.cprContribution} CPR
                              </span>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  ) : (
                    <p className="text-xs text-slate-500 italic py-1">
                      No {catalog.manufacturerName}-stamped parts owned yet.
                    </p>
                  )}
                </div>

                {/* Owned Vehicles for this Brand */}
                <div className="space-y-2">
                  <span className="text-[11px] font-mono uppercase tracking-wider text-slate-400 font-semibold block">
                    Owned Vehicles ({ownedVehicles.length})
                  </span>
                  {ownedVehicles.length > 0 ? (
                    <div className="grid grid-cols-1 gap-2">
                      {ownedVehicles.map((v) => {
                        const vStyle = RARITY_STYLE_MAP[resolveVehicleRarityTier(v.rarity)];
                        return (
                          <div
                            key={v.id}
                            className={`p-3 rounded-xl flex items-center justify-between gap-2.5 ${vStyle.borderClass} ${vStyle.surfaceClass}`}
                          >
                            <div className="min-w-0">
                              <div className="flex items-center gap-2 text-xs font-bold text-white flex-wrap">
                                <span className="truncate">{v.model}</span>
                                <span className="text-slate-500 font-mono font-normal">
                                  #{v.tokenId}
                                </span>
                                <span className="text-cyan-300 font-mono">
                                  Class {v.class} · {v.totalCPR} CPR
                                </span>
                              </div>
                            </div>

                            <button
                              type="button"
                              onClick={() => {
                                setSelectedVehicleId(v.id);
                                setActiveTab("garage");
                              }}
                              className="px-3 py-1.5 bg-white/5 hover:bg-cyan-500/20 border border-white/15 hover:border-cyan-400/50 text-xs font-bold text-cyan-300 rounded-lg whitespace-nowrap shrink-0 cursor-pointer transition-colors"
                            >
                              Garage
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <p className="text-xs text-slate-500 italic py-1">
                      No {catalog.manufacturerName} vehicles owned yet.
                    </p>
                  )}
                </div>
              </div>
            )
          )}
        </div>
      )}
    </div>
  );
}
