/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useMemo, useState } from "react";
import { useGame } from "../../context/GameContext";
import Vehicle3DThumbnail from "../track/Vehicle3DThumbnail";
import Vehicle3DViewer from "../track/Vehicle3DViewer";
import Part3DThumbnail from "../track/Part3DThumbnail";
import Part3DViewer from "../track/Part3DViewer";
import MobileTabDropdown from "../ui/MobileTabDropdown";
import CollapsibleSection from "../ui/CollapsibleSection";
import { CurrencyCode, MarketplacePartListing, SalvagePart, Vehicle } from "../../types";
import {
  ArrowRightLeft,
  Car,
  CheckCircle,
  ChevronLeft,
  ChevronRight,
  Coins,
  Flame,
  Gem,
  Package,
  Plus,
  RefreshCw,
  Rotate3d,
  Search,
  ShieldCheck,
  ShoppingBag,
  Tag,
  Trash2
} from "lucide-react";

const PAGE_SIZE = 6;

const CR_RATE: Record<CurrencyCode, number> = {
  CR: 1,
  FUEL: 20,
  CRYSTALS: 100
};

type RarityTier = "Common" | "Rare" | "Epic" | "Exotic";

const RARITY_STYLES: Record<
  RarityTier,
  { tier: RarityTier; border: string; badge: string }
> = {
  Common: {
    tier: "Common",
    border: "border-2 border-slate-500/75 hover:border-slate-400",
    badge: "text-slate-300 border-slate-500/70 bg-slate-900/70"
  },
  Rare: {
    tier: "Rare",
    border: "border-2 border-cyan-400/80 hover:border-cyan-300 shadow-[0_0_12px_rgba(34,211,238,0.12)]",
    badge: "text-cyan-300 border-cyan-400/70 bg-cyan-950/50"
  },
  Epic: {
    tier: "Epic",
    border: "border-2 border-purple-400/80 hover:border-purple-300 shadow-[0_0_12px_rgba(192,132,252,0.14)]",
    badge: "text-purple-300 border-purple-400/70 bg-purple-950/50"
  },
  Exotic: {
    tier: "Exotic",
    border: "border-2 border-amber-400/90 hover:border-amber-300 shadow-[0_0_15px_rgba(251,191,36,0.2)]",
    badge: "text-amber-300 border-amber-400/80 bg-amber-950/50"
  }
};

function getPartRarityTier(rarity?: string, level?: string): RarityTier {
  const r = (rarity || "").toLowerCase();
  const lvl = (level || "").toLowerCase();
  if (r === "exotic" || r === "legendary" || lvl === "exotic") return "Exotic";
  if (r === "epic") return "Epic";
  if (r === "rare") return "Rare";
  return "Common";
}

function formatPriceLabel(price: number, currency: CurrencyCode): string {
  if (currency === "CRYSTALS") return `${Math.round(price).toLocaleString()} CRYS`;
  return `${Math.round(price).toLocaleString()} ${currency}`;
}

export default function MarketplaceView() {
  const {
    vehicles,
    playerProfile,
    partsInventory,
    marketplacePartListings,
    listVehicle,
    unlistVehicle,
    exchangeCurrencies,
    purchaseMarketPartListing,
    unlistPartListing,
    sellOwnedPart,
    tradeOwnedPart,
    tradeVehicles,
    setSelectedVehicleId,
    setActiveTab
  } = useGame();

  const [activeSubTab, setActiveSubTab] = useState<
    "currencies" | "cars" | "parts" | "my-listings"
  >("currencies");
  const [carsPage, setCarsPage] = useState(1);
  const [active3DCardId, setActive3DCardId] = useState<string | null>(null);
  const [partSearchQuery, setPartSearchQuery] = useState("");
  const [partRarityFilter, setPartRarityFilter] = useState<RarityTier | "all">("all");

  // Banner feedback
  const [tradeFeedback, setTradeFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  // Currency Exchange state
  const [fromCurrency, setFromCurrency] = useState<CurrencyCode>("CR");
  const [toCurrency, setToCurrency] = useState<CurrencyCode>("CRYSTALS");
  const [swapInputAmount, setSwapInputAmount] = useState("1000");

  // Vehicle Listing state
  const [sellCarId, setSellCarId] = useState("");
  const [sellPrice, setSellPrice] = useState("150");
  const [sellCurrency, setSellCurrency] = useState<"CRYSTALS" | "Credits">("CRYSTALS");
  const [listSuccess, setListSuccess] = useState(false);

  // Vehicle-for-Vehicle Trade state
  const [targetTradeCarId, setTargetTradeCarId] = useState<string | null>(null);
  const [offeredTradeCarId, setOfferedTradeCarId] = useState<string>("");
  const [sweetenerCurrency, setSweetenerCurrency] = useState<"CR" | "CRYSTALS">("CR");
  const [sweetenerAmount, setSweetenerAmount] = useState("0");

  // Part-for-Part Swap state
  const [selectedOwnedPartIdForSwap, setSelectedOwnedPartIdForSwap] = useState<string>("");
  const [inventoryCashoutCurrency, setInventoryCashoutCurrency] = useState<CurrencyCode>("CR");

  const listedCars = useMemo(
    () => vehicles.filter((v) => v.isListed && v.owner !== "Player"),
    [vehicles]
  );

  const totalCarsPages = Math.max(1, Math.ceil(listedCars.length / PAGE_SIZE));
  const safeCarsPage = Math.min(carsPage, totalCarsPages);
  const paginatedListedCars = useMemo(() => {
    const start = (safeCarsPage - 1) * PAGE_SIZE;
    return listedCars.slice(start, start + PAGE_SIZE);
  }, [listedCars, safeCarsPage]);

  const myListedCars = useMemo(
    () => vehicles.filter((v) => v.isListed && v.owner === "Player"),
    [vehicles]
  );

  const myListedParts = useMemo(
    () => marketplacePartListings.filter((l) => l.seller === "Player"),
    [marketplacePartListings]
  );

  const filteredPartListings = useMemo(() => {
    const q = partSearchQuery.trim().toLowerCase();
    return marketplacePartListings.filter((listing) => {
      const tier = getPartRarityTier(listing.part.rarity, listing.part.level);
      if (partRarityFilter !== "all" && tier !== partRarityFilter) return false;
      if (!q) return true;
      return (
        listing.part.name.toLowerCase().includes(q) ||
        listing.part.category.toLowerCase().includes(q) ||
        listing.seller.toLowerCase().includes(q) ||
        (listing.part.manufacturer || "").toLowerCase().includes(q)
      );
    });
  }, [marketplacePartListings, partSearchQuery, partRarityFilter]);

  const mySellableCars = useMemo(
    () => vehicles.filter((v) => v.owner === "Player" && !v.isListed),
    [vehicles]
  );

  const stats = useMemo(() => {
    const listed = vehicles.filter((v) => v.isListed);
    const crystalPrices = listed
      .filter((v) => v.listCurrency !== "Credits")
      .map((v) => v.listPrice || 0)
      .filter((p) => p > 0);
    const floor = crystalPrices.length > 0 ? Math.min(...crystalPrices) : 85;
    return {
      floor,
      listingsCount: listed.length
    };
  }, [vehicles]);

  const targetTradeCar: Vehicle | null = useMemo(
    () => listedCars.find((c) => c.id === targetTradeCarId) || null,
    [listedCars, targetTradeCarId]
  );

  const offeredTradeCar: Vehicle | null = useMemo(
    () => mySellableCars.find((c) => c.id === offeredTradeCarId) || mySellableCars[0] || null,
    [mySellableCars, offeredTradeCarId]
  );

  const activeSwapOwnedPart: SalvagePart | null = useMemo(
    () =>
      partsInventory.find((p) => p.id === selectedOwnedPartIdForSwap) ||
      partsInventory[0] ||
      null,
    [partsInventory, selectedOwnedPartIdForSwap]
  );

  const availableFromBalance = useMemo(() => {
    if (fromCurrency === "CR") return playerProfile.credits;
    if (fromCurrency === "FUEL") return playerProfile.fuel || 0;
    return playerProfile.crystalBalance || 0;
  }, [fromCurrency, playerProfile]);

  const estimatedReceive = useMemo(() => {
    const parsed = parseFloat(swapInputAmount) || 0;
    if (parsed <= 0 || fromCurrency === toCurrency) return 0;
    const raw = (parsed * CR_RATE[fromCurrency]) / CR_RATE[toCurrency];
    return Math.floor(raw);
  }, [swapInputAmount, fromCurrency, toCurrency]);

  const handleFlipCurrencies = () => {
    setFromCurrency(toCurrency);
    setToCurrency(fromCurrency);
    if (toCurrency === "CRYSTALS") setSwapInputAmount("100");
    else if (toCurrency === "FUEL") setSwapInputAmount("100");
    else setSwapInputAmount("1000");
  };

  const handlePercentageAmount = (pct: number) => {
    const val = Math.floor(availableFromBalance * pct);
    setSwapInputAmount(String(Math.max(0, val)));
  };

  const handleConfirmCurrencyExchange = (e: React.FormEvent) => {
    e.preventDefault();
    const numeric = parseFloat(swapInputAmount);
    const res = exchangeCurrencies({
      fromCurrency,
      toCurrency,
      amount: numeric
    });
    setTradeFeedback({
      type: res.success ? "success" : "error",
      text: res.message
    });
  };

  const handleQuickCurrencyPreset = (
    from: CurrencyCode,
    to: CurrencyCode,
    amount: number
  ) => {
    const res = exchangeCurrencies({ fromCurrency: from, toCurrency: to, amount });
    setTradeFeedback({
      type: res.success ? "success" : "error",
      text: res.message
    });
  };

  const triggerSellListing = (e: React.FormEvent) => {
    e.preventDefault();
    if (!sellCarId) return;
    const parsedPrice = parseFloat(sellPrice);
    if (!Number.isFinite(parsedPrice) || parsedPrice <= 0) return;

    listVehicle(sellCarId, parsedPrice, sellCurrency);
    setListSuccess(true);
    setTradeFeedback({
      type: "success",
      text: `Published vehicle listing for ${Math.round(parsedPrice).toLocaleString()} ${
        sellCurrency === "Credits" ? "CR" : "CRYS"
      } on the Trading Floor.`
    });
    setTimeout(() => {
      setListSuccess(false);
      setSellCarId("");
    }, 2200);
  };

  const handleOpenVehicleTrade = (carId: string) => {
    setTargetTradeCarId(carId);
    if (!offeredTradeCarId && mySellableCars[0]) {
      setOfferedTradeCarId(mySellableCars[0].id);
    }
  };

  const handleConfirmVehicleTrade = (e: React.FormEvent) => {
    e.preventDefault();
    if (!targetTradeCar || !offeredTradeCar) {
      setTradeFeedback({
        type: "error",
        text: "Select an unlisted vehicle from your garage to offer in the trade."
      });
      return;
    }

    const res = tradeVehicles({
      playerVehicleId: offeredTradeCar.id,
      targetVehicleId: targetTradeCar.id,
      sweetenerCurrency,
      sweetenerAmount: parseFloat(sweetenerAmount) || 0
    });

    setTradeFeedback({
      type: res.success ? "success" : "error",
      text: res.message
    });

    if (res.success) {
      setTargetTradeCarId(null);
      setSweetenerAmount("0");
    }
  };

  const handleSwapPartWithMarket = (offer: MarketplacePartListing) => {
    if (!activeSwapOwnedPart) {
      setTradeFeedback({
        type: "error",
        text: "You have no owned parts in your inventory to offer in a trade."
      });
      return;
    }

    const offerCrValue = offer.part.valueCredits || 1500;
    const ownedCrValue = activeSwapOwnedPart.valueCredits || 500;
    const crDiff = offerCrValue - ownedCrValue;

    const cashAdjustment =
      crDiff > 150
        ? { currency: "CR" as const, amount: Math.round(crDiff * 0.65), direction: "pay" as const }
        : crDiff < -250
        ? {
            currency: "CR" as const,
            amount: Math.round(Math.abs(crDiff) * 0.5),
            direction: "receive" as const
          }
        : undefined;

    const res = tradeOwnedPart({
      offeredPartId: activeSwapOwnedPart.id,
      requestedPart: offer.part,
      cashAdjustment
    });

    setTradeFeedback({
      type: res.success ? "success" : "error",
      text: res.message
    });
  };

  return (
    <div className="space-y-6 py-6" id="marketplace-page-root">
      {/* Header + Live Balances */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-white/10 pb-5">
        <div>
          <h1 className="text-2xl font-black italic text-white uppercase tracking-wider flex items-center gap-2">
            <ArrowRightLeft className="w-6 h-6 text-cyan-400" /> Player Trading Hub
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Exchange CR, CRYSTALS, and FUEL currencies, buy or trade 3D Genesis vehicles, and trade performance parts.
          </p>
        </div>

        <div className="grid grid-cols-3 sm:grid-cols-5 gap-4 text-xs font-mono tabular-nums">
          <div>
            <span className="text-[10px] text-slate-500 uppercase block">Credits</span>
            <span className="font-black text-amber-300">
              {playerProfile.credits.toLocaleString()} CR
            </span>
          </div>
          <div>
            <span className="text-[10px] text-slate-500 uppercase block">Crystals</span>
            <span className="font-black text-cyan-300">
              {Math.round(playerProfile.crystalBalance || 0).toLocaleString()} CRYS
            </span>
          </div>
          <div>
            <span className="text-[10px] text-slate-500 uppercase block">Fuel</span>
            <span className="font-black text-purple-300">
              {(playerProfile.fuel || 0).toLocaleString()} FUEL
            </span>
          </div>
          <div>
            <span className="text-[10px] text-slate-500 uppercase block">Floor</span>
            <span className="font-black text-white">{Math.round(stats.floor).toLocaleString()} CRYS</span>
          </div>
          <div>
            <span className="text-[10px] text-slate-500 uppercase block">Cars Listed</span>
            <span className="font-black text-emerald-300">{stats.listingsCount}</span>
          </div>
        </div>
      </div>

      {tradeFeedback && (
        <div
          className={`px-4 py-2.5 rounded-xl border text-xs font-mono font-bold flex items-center justify-between ${
            tradeFeedback.type === "success"
              ? "bg-emerald-950/70 border-emerald-500/40 text-emerald-300"
              : "bg-red-950/70 border-red-500/40 text-red-300"
          }`}
        >
          <span>{tradeFeedback.text}</span>
          <button
            type="button"
            onClick={() => setTradeFeedback(null)}
            className="text-slate-400 hover:text-white cursor-pointer"
          >
            ✕
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 items-start">
        {/* Left Navigation & List Vehicle Panel */}
        <div className="lg:col-span-1 space-y-5">
          <div className="bg-glass rounded-xl p-4 space-y-2 border border-white/10">
            <div className="md:hidden">
              <MobileTabDropdown
                id="mobile-mkt-category-select"
                label="Trading Floor"
                accent="purple"
                value={activeSubTab}
                onChange={(val) =>
                  setActiveSubTab(
                    val as "currencies" | "cars" | "parts" | "my-listings"
                  )
                }
                options={[
                  { value: "currencies", label: "Currency Exchange (CR / CRYS / FUEL)" },
                  { value: "cars", label: `Car Trading (${listedCars.length})` },
                  { value: "parts", label: `Parts Trading (${marketplacePartListings.length})` },
                  {
                    value: "my-listings",
                    label: `My Listings (${myListedCars.length + myListedParts.length})`
                  }
                ]}
              />
            </div>

            <div className="hidden md:block space-y-1.5">
              <button
                id="subtab-mkt-currencies"
                type="button"
                onClick={() => setActiveSubTab("currencies")}
                className={`w-full text-left px-3 py-2.5 rounded-lg font-bold text-xs flex items-center justify-between transition-all cursor-pointer ${
                  activeSubTab === "currencies"
                    ? "bg-cyan-500 text-black"
                    : "text-slate-300 hover:text-white hover:bg-white/5"
                }`}
              >
                <span className="flex items-center gap-2">
                  <ArrowRightLeft className="w-4 h-4" /> Currency Exchange
                </span>
                <span className="font-mono text-[10px]">3 Pairs</span>
              </button>

              <button
                id="subtab-mkt-cars"
                type="button"
                onClick={() => setActiveSubTab("cars")}
                className={`w-full text-left px-3 py-2.5 rounded-lg font-bold text-xs flex items-center justify-between transition-all cursor-pointer ${
                  activeSubTab === "cars"
                    ? "bg-purple-600 text-white"
                    : "text-slate-300 hover:text-white hover:bg-white/5"
                }`}
              >
                <span className="flex items-center gap-2">
                  <Car className="w-4 h-4" /> Car Trading
                </span>
                <span className="font-mono tabular-nums">{listedCars.length}</span>
              </button>

              <button
                id="subtab-mkt-parts"
                type="button"
                onClick={() => setActiveSubTab("parts")}
                className={`w-full text-left px-3 py-2.5 rounded-lg font-bold text-xs flex items-center justify-between transition-all cursor-pointer ${
                  activeSubTab === "parts"
                    ? "bg-purple-600 text-white"
                    : "text-slate-300 hover:text-white hover:bg-white/5"
                }`}
              >
                <span className="flex items-center gap-2">
                  <Package className="w-4 h-4" /> Parts Trading
                </span>
                <span className="font-mono tabular-nums">{marketplacePartListings.length}</span>
              </button>

              <button
                id="subtab-mkt-my"
                type="button"
                onClick={() => setActiveSubTab("my-listings")}
                className={`w-full text-left px-3 py-2.5 rounded-lg font-bold text-xs flex items-center justify-between transition-all cursor-pointer ${
                  activeSubTab === "my-listings"
                    ? "bg-purple-600 text-white"
                    : "text-slate-300 hover:text-white hover:bg-white/5"
                }`}
              >
                <span className="flex items-center gap-2">
                  <Tag className="w-4 h-4" /> My Listings
                </span>
                <span className="font-mono tabular-nums">
                  {myListedCars.length + myListedParts.length}
                </span>
              </button>
            </div>

            <button
              id="subtab-mkt-inventory"
              type="button"
              onClick={() => setActiveTab("workshop")}
              className="w-full text-left px-3 py-2.5 rounded-lg font-bold text-xs flex items-center justify-between transition-all bg-amber-400/15 hover:bg-amber-400/25 border border-amber-400/35 text-amber-200 cursor-pointer mt-2"
            >
              <span className="flex items-center gap-2">
                <ShoppingBag className="w-4 h-4 text-amber-400" /> View Inventory ({partsInventory.length})
              </span>
              <ChevronRight className="w-4 h-4" />
            </button>

            <button
              id="subtab-mkt-showroom-store"
              type="button"
              onClick={() => setActiveTab("contracts")}
              className="w-full text-left px-3 py-2.5 rounded-lg font-bold text-xs flex items-center justify-between transition-all bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-500/30 text-cyan-300 cursor-pointer"
            >
              <span className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-cyan-400" /> Showroom Store
              </span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <CollapsibleSection
            id="marketplace-create-listing-section"
            title="List a Vehicle"
            description="Publish any unlisted garage car to the trading floor."
            summary={`${mySellableCars.length} Ready`}
            icon={<Plus className="w-4 h-4" />}
            accent="purple"
            defaultOpen={true}
            bodyClassName="p-4 space-y-3"
          >
            {mySellableCars.length === 0 ? (
              <p className="text-xs text-slate-500 text-center py-2 italic">
                No unlisted vehicles in your garage.
              </p>
            ) : (
              <form onSubmit={triggerSellListing} className="space-y-3">
                <select
                  value={sellCarId}
                  onChange={(e) => setSellCarId(e.target.value)}
                  required
                  className="w-full bg-black/60 border border-white/10 rounded-lg px-2.5 py-2 text-xs text-slate-200 focus:outline-none"
                >
                  <option value="">Choose vehicle...</option>
                  {mySellableCars.map((c) => (
                    <option key={c.id} value={c.id}>
                      #{c.tokenId} · {c.manufacturer} {c.model} ({c.totalCPR} CPR)
                    </option>
                  ))}
                </select>

                <div className="grid grid-cols-3 gap-2">
                  <input
                    type="number"
                    step={sellCurrency === "CRYSTALS" ? "5" : "100"}
                    min={sellCurrency === "CRYSTALS" ? "5" : "500"}
                    value={sellPrice}
                    onChange={(e) => setSellPrice(e.target.value)}
                    required
                    className="col-span-2 bg-black/60 border border-white/10 rounded-lg px-3 py-2 text-xs text-white font-mono tabular-nums focus:outline-none"
                  />
                  <select
                    value={sellCurrency}
                    onChange={(e) => {
                      const nextCur = e.target.value as "CRYSTALS" | "Credits";
                      setSellCurrency(nextCur);
                      setSellPrice(nextCur === "CRYSTALS" ? "150" : "15000");
                    }}
                    className="bg-black/60 border border-white/10 rounded-lg px-2 py-2 text-xs text-cyan-300 font-mono font-bold focus:outline-none"
                  >
                    <option value="CRYSTALS">CRYS</option>
                    <option value="Credits">CR</option>
                  </select>
                </div>

                <button
                  type="submit"
                  id="btn-trigger-listing"
                  className="w-full py-2 bg-cyan-500 hover:bg-cyan-400 text-black font-black text-xs rounded-lg uppercase transition-colors cursor-pointer"
                >
                  Publish Listing
                </button>
              </form>
            )}

            {listSuccess && (
              <div className="text-emerald-400 text-xs flex items-center justify-center gap-1.5 font-bold">
                <CheckCircle className="w-3.5 h-3.5" /> Listed on trading floor
              </div>
            )}
          </CollapsibleSection>
        </div>

        {/* Main Right Viewport */}
        <div className="lg:col-span-3 space-y-6">
          {/* ========================================== */}
          {/* 1. CURRENCY EXCHANGE                       */}
          {/* ========================================== */}
          {activeSubTab === "currencies" && (
            <div className="space-y-5">
              <div className="bg-glass rounded-2xl border border-cyan-500/30 p-5 sm:p-6 space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-white/10 pb-3">
                  <div>
                    <h2 className="text-lg font-black text-white uppercase tracking-wide flex items-center gap-2">
                      <ArrowRightLeft className="w-5 h-5 text-cyan-400" />
                      Multi-Currency Trading Desk
                    </h2>
                    <p className="text-xs text-slate-400 mt-0.5">
                      Convert instantly between Racing Credits (CR), Crystals (CRYS), and Race Fuel (FUEL).
                    </p>
                  </div>
                  <div className="text-[11px] font-mono text-cyan-300 bg-cyan-950/40 border border-cyan-500/30 rounded-lg px-3 py-1.5 tabular-nums">
                    1 Crystal = 100 CR = 5 FUEL
                  </div>
                </div>

                <form onSubmit={handleConfirmCurrencyExchange} className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-11 gap-3 items-end">
                    {/* From Currency */}
                    <div className="md:col-span-5 space-y-2 bg-black/45 border border-white/10 rounded-xl p-4">
                      <div className="flex items-center justify-between text-[11px] font-mono">
                        <span className="text-slate-400 uppercase">From Currency</span>
                        <span className="text-slate-300 tabular-nums">
                          Avail:{" "}
                          <strong className="text-white">
                            {Math.round(availableFromBalance).toLocaleString()}{" "}
                            {fromCurrency === "CRYSTALS" ? "CRYS" : fromCurrency}
                          </strong>
                        </span>
                      </div>

                      <div className="flex gap-2">
                        <select
                          aria-label="From Currency"
                          value={fromCurrency}
                          onChange={(e) => {
                            const next = e.target.value as CurrencyCode;
                            if (next === toCurrency) {
                              setToCurrency(fromCurrency);
                            }
                            setFromCurrency(next);
                          }}
                          className="bg-slate-900 border border-white/15 rounded-lg px-3 py-2.5 text-xs font-mono font-black text-white focus:outline-none"
                        >
                          <option value="CR">CR (Credits)</option>
                          <option value="CRYSTALS">CRYSTALS (Gem)</option>
                          <option value="FUEL">FUEL (Race)</option>
                        </select>

                        <input
                          type="number"
                          step="1"
                          min="1"
                          value={swapInputAmount}
                          onChange={(e) => setSwapInputAmount(e.target.value)}
                          className="flex-1 min-w-0 bg-black/60 border border-white/15 focus:border-cyan-400 rounded-lg px-3 py-2.5 text-sm font-mono font-bold text-white tabular-nums focus:outline-none"
                        />
                      </div>

                      <div className="flex items-center gap-1.5 pt-1">
                        {[
                          { label: "25%", pct: 0.25 },
                          { label: "50%", pct: 0.5 },
                          { label: "MAX", pct: 1 }
                        ].map((btn) => (
                          <button
                            key={btn.label}
                            type="button"
                            onClick={() => handlePercentageAmount(btn.pct)}
                            className="px-2.5 py-1 rounded bg-white/5 hover:bg-white/15 text-[10px] font-mono font-bold text-slate-300 hover:text-white transition-colors cursor-pointer"
                          >
                            {btn.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Flip Direction Button */}
                    <div className="md:col-span-1 flex items-center justify-center py-1">
                      <button
                        type="button"
                        onClick={handleFlipCurrencies}
                        aria-label="Flip currency direction"
                        className="w-10 h-10 rounded-full bg-slate-900 hover:bg-cyan-500 text-cyan-300 hover:text-black border border-white/15 flex items-center justify-center transition-colors cursor-pointer"
                      >
                        <RefreshCw className="w-4 h-4" />
                      </button>
                    </div>

                    {/* To Currency */}
                    <div className="md:col-span-5 space-y-2 bg-black/45 border border-white/10 rounded-xl p-4">
                      <div className="flex items-center justify-between text-[11px] font-mono">
                        <span className="text-slate-400 uppercase">Receive Currency</span>
                        <span className="text-emerald-300 tabular-nums">
                          Rate: 1 {fromCurrency === "CRYSTALS" ? "CRYS" : fromCurrency} ={" "}
                          {((CR_RATE[fromCurrency] / CR_RATE[toCurrency]) >= 1
                            ? (CR_RATE[fromCurrency] / CR_RATE[toCurrency]).toLocaleString()
                            : (CR_RATE[fromCurrency] / CR_RATE[toCurrency]).toFixed(2))}{" "}
                          {toCurrency === "CRYSTALS" ? "CRYS" : toCurrency}
                        </span>
                      </div>

                      <div className="flex gap-2">
                        <select
                          aria-label="To Currency"
                          value={toCurrency}
                          onChange={(e) => {
                            const next = e.target.value as CurrencyCode;
                            if (next === fromCurrency) {
                              setFromCurrency(toCurrency);
                            }
                            setToCurrency(next);
                          }}
                          className="bg-slate-900 border border-white/15 rounded-lg px-3 py-2.5 text-xs font-mono font-black text-white focus:outline-none"
                        >
                          <option value="CRYSTALS">CRYSTALS (Gem)</option>
                          <option value="CR">CR (Credits)</option>
                          <option value="FUEL">FUEL (Race)</option>
                        </select>

                        <div className="flex-1 min-w-0 bg-black/60 border border-white/10 rounded-lg px-3 py-2.5 text-sm font-mono font-black text-cyan-300 tabular-nums flex items-center justify-between">
                          <span>{estimatedReceive.toLocaleString()}</span>
                          <span className="text-[11px] text-slate-400">
                            {toCurrency === "CRYSTALS" ? "CRYS" : toCurrency}
                          </span>
                        </div>
                      </div>

                      <div className="text-[10px] font-mono text-slate-500 pt-1">
                        Zero conversion fee · Instant vault settlement
                      </div>
                    </div>
                  </div>

                  <button
                    type="submit"
                    id="btn-confirm-currency-exchange"
                    className="w-full py-3 bg-cyan-500 hover:bg-cyan-400 text-black font-black text-xs uppercase tracking-wider rounded-xl transition-colors cursor-pointer"
                  >
                    Exchange {fromCurrency} for {toCurrency}
                  </button>
                </form>

                {/* Quick Currency Presets */}
                <div className="space-y-2 pt-2 border-t border-white/10">
                  <span className="text-[11px] font-mono text-slate-400 uppercase block">
                    Quick Trading Presets
                  </span>
                  <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-2.5">
                    {[
                      {
                        label: "500 CR → 5 CRYS",
                        from: "CR" as CurrencyCode,
                        to: "CRYSTALS" as CurrencyCode,
                        amt: 500,
                        icon: Gem,
                        accent: "border-cyan-400/35 hover:border-cyan-400 text-cyan-200"
                      },
                      {
                        label: "10 CRYS → 1,000 CR",
                        from: "CRYSTALS" as CurrencyCode,
                        to: "CR" as CurrencyCode,
                        amt: 10,
                        icon: Coins,
                        accent: "border-amber-400/35 hover:border-amber-400 text-amber-200"
                      },
                      {
                        label: "2,000 CR → 100 FUEL",
                        from: "CR" as CurrencyCode,
                        to: "FUEL" as CurrencyCode,
                        amt: 2000,
                        icon: Flame,
                        accent: "border-purple-400/35 hover:border-purple-400 text-purple-200"
                      },
                      {
                        label: "100 FUEL → 2,000 CR",
                        from: "FUEL" as CurrencyCode,
                        to: "CR" as CurrencyCode,
                        amt: 100,
                        icon: Coins,
                        accent: "border-emerald-400/35 hover:border-emerald-400 text-emerald-200"
                      }
                    ].map((preset) => {
                      const PresetIcon = preset.icon;
                      return (
                        <button
                          key={preset.label}
                          type="button"
                          onClick={() =>
                            handleQuickCurrencyPreset(preset.from, preset.to, preset.amt)
                          }
                          className={`p-3 rounded-xl bg-black/50 border text-xs font-mono font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap ${preset.accent}`}
                        >
                          <PresetIcon className="w-3.5 h-3.5 shrink-0" />
                          <span>{preset.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ========================================== */}
          {/* 2. CAR TRADING                             */}
          {/* ========================================== */}
          {activeSubTab === "cars" && (
            <div className="space-y-5">
              {/* Active Vehicle-for-Vehicle Trade Desk */}
              {targetTradeCar && (
                <form
                  onSubmit={handleConfirmVehicleTrade}
                  id="vehicle-trade-desk"
                  className="bg-[#080d1c] rounded-2xl border-2 border-cyan-400/70 p-5 space-y-4 shadow-2xl"
                >
                  <div className="flex items-center justify-between gap-2 border-b border-white/10 pb-3">
                    <div>
                      <h3 className="text-sm font-black text-white uppercase tracking-wider flex items-center gap-2">
                        <ArrowRightLeft className="w-4 h-4 text-cyan-400" />
                        Direct Vehicle Trade Proposal
                      </h3>
                      <p className="text-[11px] text-slate-400">
                        Swap one of your unlisted vehicles directly with{" "}
                        <strong className="text-cyan-300">{targetTradeCar.owner}</strong>.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setTargetTradeCarId(null)}
                      className="px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-mono text-slate-300 cursor-pointer"
                    >
                      Cancel
                    </button>
                  </div>

                  {mySellableCars.length === 0 ? (
                    <p className="text-xs text-rose-300 font-mono">
                      You have no unlisted vehicles available to trade. Unlist one of your vehicles first.
                    </p>
                  ) : (
                    <>
                      <div className="grid grid-cols-1 md:grid-cols-11 gap-4 items-center">
                        {/* Player's Offered Car */}
                        <div className="md:col-span-5 bg-black/50 border border-white/10 rounded-xl p-3 space-y-2.5">
                          <span className="text-[10px] font-mono uppercase text-slate-400 block">
                            You Offer
                          </span>
                          <select
                            value={offeredTradeCar?.id || ""}
                            onChange={(e) => setOfferedTradeCarId(e.target.value)}
                            className="w-full bg-slate-900 border border-white/15 rounded-lg px-2.5 py-2 text-xs text-white font-mono focus:outline-none"
                          >
                            {mySellableCars.map((c) => (
                              <option key={c.id} value={c.id}>
                                #{c.tokenId} · {c.manufacturer} {c.model} ({c.totalCPR} CPR)
                              </option>
                            ))}
                          </select>
                          {offeredTradeCar && (
                            <div className="flex items-center gap-3">
                              <div className="w-24 h-16 rounded-lg bg-black/60 shrink-0 overflow-hidden flex items-center justify-center">
                                <Vehicle3DThumbnail
                                  vehicle={offeredTradeCar}
                                  width={160}
                                  height={100}
                                  className="w-full h-full"
                                />
                              </div>
                              <div className="text-[11px] font-mono text-slate-300 tabular-nums">
                                <div className="font-bold text-white">
                                  {offeredTradeCar.manufacturer} {offeredTradeCar.model}
                                </div>
                                <div>
                                  Class {offeredTradeCar.class} · {offeredTradeCar.totalCPR} CPR
                                </div>
                                <div className="text-slate-400">{offeredTradeCar.rarity}</div>
                              </div>
                            </div>
                          )}
                        </div>

                        <div className="md:col-span-1 flex justify-center">
                          <ArrowRightLeft className="w-5 h-5 text-cyan-400" />
                        </div>

                        {/* Target Car */}
                        <div className="md:col-span-5 bg-black/50 border border-cyan-500/30 rounded-xl p-3 space-y-2.5">
                          <span className="text-[10px] font-mono uppercase text-cyan-300 block">
                            You Receive
                          </span>
                          <div className="flex items-center gap-3">
                            <div className="w-24 h-16 rounded-lg bg-black/60 shrink-0 overflow-hidden flex items-center justify-center">
                              <Vehicle3DThumbnail
                                vehicle={targetTradeCar}
                                width={160}
                                height={100}
                                className="w-full h-full"
                              />
                            </div>
                            <div className="text-[11px] font-mono text-slate-300 tabular-nums">
                              <div className="font-bold text-white">
                                {targetTradeCar.manufacturer} {targetTradeCar.model}
                              </div>
                              <div>
                                #{targetTradeCar.tokenId} · Class {targetTradeCar.class} ·{" "}
                                {targetTradeCar.totalCPR} CPR
                              </div>
                              <div className="text-cyan-300">
                                Listed: {Math.round(targetTradeCar.listPrice || 0).toLocaleString()}{" "}
                                {targetTradeCar.listCurrency === "Credits" ? "CR" : "CRYS"}
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end pt-1">
                        <div className="space-y-1">
                          <label className="text-[10px] font-mono text-slate-400 uppercase block">
                            Optional Sweetener (Add CR / CRYS)
                          </label>
                          <input
                            type="number"
                            min="0"
                            step={sweetenerCurrency === "CRYSTALS" ? "5" : "100"}
                            value={sweetenerAmount}
                            onChange={(e) => setSweetenerAmount(e.target.value)}
                            className="w-full bg-black/60 border border-white/15 rounded-lg px-3 py-2 text-xs text-white font-mono tabular-nums focus:outline-none"
                          />
                        </div>

                        <div className="space-y-1">
                          <label className="text-[10px] font-mono text-slate-400 uppercase block">
                            Currency
                          </label>
                          <select
                            value={sweetenerCurrency}
                            onChange={(e) =>
                              setSweetenerCurrency(e.target.value as "CR" | "CRYSTALS")
                            }
                            className="w-full bg-black/60 border border-white/15 rounded-lg px-3 py-2 text-xs text-white font-mono focus:outline-none"
                          >
                            <option value="CR">Credits (CR)</option>
                            <option value="CRYSTALS">Crystals (CRYS)</option>
                          </select>
                        </div>

                        <button
                          type="submit"
                          id="btn-confirm-vehicle-trade"
                          className="w-full py-2.5 bg-cyan-500 hover:bg-cyan-400 text-black font-black text-xs uppercase rounded-lg transition-colors cursor-pointer whitespace-nowrap"
                        >
                          Confirm Vehicle Trade
                        </button>
                      </div>
                    </>
                  )}
                </form>
              )}

              {listedCars.length === 0 ? (
                <div className="bg-glass rounded-xl p-16 text-center border border-dashed border-white/10 space-y-2">
                  <Car className="w-10 h-10 text-slate-600 mx-auto" />
                  <p className="text-sm text-slate-300">No player vehicles listed right now.</p>
                </div>
              ) : (
                <>
                  <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                    {paginatedListedCars.map((car) => {
                      const isLive3D = active3DCardId === car.id;
                      const isSelectedForTrade = targetTradeCarId === car.id;
                      return (
                        <div
                          key={car.id}
                          id={`mkt-card-${car.tokenId}`}
                          className={`rounded-xl overflow-hidden bg-black/50 flex flex-col justify-between group transition-all ${
                            isSelectedForTrade
                              ? "border-2 border-cyan-400"
                              : "border border-white/10 hover:border-cyan-400/50"
                          }`}
                        >
                          <div className="h-40 bg-gradient-to-b from-slate-900/90 to-black relative overflow-hidden flex items-center justify-center">
                            {isLive3D ? (
                              <Vehicle3DViewer
                                vehicle={car}
                                height={160}
                                autoRotate={true}
                                interactive={true}
                                showControls={false}
                                className="w-full h-full"
                              />
                            ) : (
                              <Vehicle3DThumbnail
                                vehicle={car}
                                width={400}
                                height={210}
                                className="w-full h-full p-2 transition-transform duration-300 group-hover:scale-105"
                              />
                            )}

                            <button
                              type="button"
                              onClick={() =>
                                setActive3DCardId((prev) => (prev === car.id ? null : car.id))
                              }
                              className={`absolute top-2.5 right-2.5 z-20 px-2 py-0.5 rounded text-[10px] font-mono font-bold flex items-center gap-1 border transition-colors cursor-pointer ${
                                isLive3D
                                  ? "bg-cyan-500 text-black border-cyan-300"
                                  : "bg-black/75 text-cyan-300 border-white/15 hover:border-cyan-400"
                              }`}
                            >
                              <Rotate3d className="w-3 h-3" />
                              <span>{isLive3D ? "Live" : "3D"}</span>
                            </button>
                          </div>

                          <div className="p-4 space-y-3 border-t border-white/5">
                            <div>
                              <div className="flex justify-between items-baseline gap-2">
                                <h4 className="text-sm font-black text-white truncate">
                                  {car.manufacturer} {car.model}
                                </h4>
                                <span className="text-sm font-mono font-black text-cyan-400 tabular-nums shrink-0">
                                  {Math.round(car.listPrice || 0).toLocaleString()}{" "}
                                  {car.listCurrency === "Credits" ? "CR" : "CRYS"}
                                </span>
                              </div>
                              <div className="text-[11px] font-mono text-slate-400 mt-0.5 tabular-nums">
                                #{car.tokenId} · {car.rarity} · Class {car.class} · {car.totalCPR}{" "}
                                CPR
                              </div>
                            </div>

                            <div className="grid grid-cols-2 gap-2">
                              <button
                                id={`btn-buy-car-${car.tokenId}`}
                                type="button"
                                onClick={() => {
                                  setSelectedVehicleId(car.id);
                                  setActiveTab("details");
                                }}
                                className="py-2 bg-cyan-500 hover:bg-cyan-400 text-black font-black text-xs rounded-lg transition-colors cursor-pointer whitespace-nowrap"
                              >
                                Inspect &amp; Buy
                              </button>

                              <button
                                id={`btn-trade-car-${car.tokenId}`}
                                type="button"
                                onClick={() => handleOpenVehicleTrade(car.id)}
                                className="py-2 bg-purple-600/80 hover:bg-purple-500 text-white font-black text-xs rounded-lg border border-purple-400/40 transition-colors cursor-pointer flex items-center justify-center gap-1 whitespace-nowrap"
                              >
                                <ArrowRightLeft className="w-3 h-3" /> Trade Car
                              </button>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {totalCarsPages > 1 && (
                    <div className="flex items-center justify-between pt-2">
                      <button
                        type="button"
                        onClick={() => setCarsPage((p) => Math.max(1, p - 1))}
                        disabled={safeCarsPage <= 1}
                        className="px-3 py-1.5 rounded-lg bg-black/50 border border-white/10 text-xs font-mono font-bold text-slate-300 disabled:opacity-40 cursor-pointer flex items-center gap-1"
                      >
                        <ChevronLeft className="w-3.5 h-3.5" /> Prev
                      </button>
                      <span className="text-xs font-mono text-slate-400 tabular-nums">
                        Page {safeCarsPage} / {totalCarsPages}
                      </span>
                      <button
                        type="button"
                        onClick={() => setCarsPage((p) => Math.min(totalCarsPages, p + 1))}
                        disabled={safeCarsPage >= totalCarsPages}
                        className="px-3 py-1.5 rounded-lg bg-black/50 border border-white/10 text-xs font-mono font-bold text-slate-300 disabled:opacity-40 cursor-pointer flex items-center gap-1"
                      >
                        Next <ChevronRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                </>
              )}
            </div>
          )}

          {/* ========================================== */}
          {/* 3. PARTS TRADING                           */}
          {/* ========================================== */}
          {activeSubTab === "parts" && (
            <div className="space-y-6">
              {/* Swap selector bar */}
              <div className="bg-glass rounded-xl border border-purple-500/30 p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
                <div className="space-y-0.5">
                  <h2 className="text-sm font-black text-white uppercase tracking-wider flex items-center gap-2">
                    <ArrowRightLeft className="w-4 h-4 text-purple-400" />
                    Parts Trading Floor
                  </h2>
                  <p className="text-xs text-slate-400">
                    Buy rival parts with CR/FUEL/CRYS, or pick an owned part below to swap directly.
                  </p>
                </div>

                <div className="flex items-center gap-2 min-w-0">
                  <span className="text-[11px] font-mono text-slate-400 shrink-0">
                    Swap Offer:
                  </span>
                  <select
                    aria-label="Owned part to offer in swap"
                    value={activeSwapOwnedPart?.id || ""}
                    onChange={(e) => setSelectedOwnedPartIdForSwap(e.target.value)}
                    className="bg-black/70 border border-white/15 rounded-lg px-2.5 py-2 text-xs text-white font-mono max-w-[260px] focus:outline-none"
                  >
                    {partsInventory.length === 0 ? (
                      <option value="">No owned parts available</option>
                    ) : (
                      partsInventory.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name} (+{p.cprContribution} CPR)
                        </option>
                      ))
                    )}
                  </select>
                </div>
              </div>

              {/* Search & Rarity Filter Bar for Parts Trading */}
              <div className="bg-glass rounded-xl border border-white/10 p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                <div className="relative flex-1 max-w-sm">
                  <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    value={partSearchQuery}
                    onChange={(e) => setPartSearchQuery(e.target.value)}
                    placeholder="Search marketplace parts or sellers..."
                    className="w-full bg-black/60 border border-white/15 rounded-lg pl-8 pr-3 py-2 text-xs text-white focus:outline-none focus:border-cyan-400"
                  />
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  {(["all", "Common", "Rare", "Epic", "Exotic"] as const).map((tier) => (
                    <button
                      key={tier}
                      type="button"
                      onClick={() => setPartRarityFilter(tier)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-mono font-bold transition-colors cursor-pointer ${
                        partRarityFilter === tier
                          ? "bg-cyan-500 text-black"
                          : "bg-white/5 text-slate-300 hover:bg-white/10"
                      }`}
                    >
                      {tier === "all" ? "All" : tier}
                    </button>
                  ))}
                </div>
              </div>

              {/* Rival / Player Market Part Listings */}
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                {filteredPartListings.map((offer) => {
                  const { part } = offer;
                  const rarityTier = getPartRarityTier(part.rarity, part.level);
                  const style = RARITY_STYLES[rarityTier];
                  const isLive3D = active3DCardId === offer.id;
                  const isOwnListing = offer.seller === "Player";
                  const available =
                    offer.currency === "CR"
                      ? playerProfile.credits
                      : offer.currency === "FUEL"
                      ? playerProfile.fuel || 0
                      : playerProfile.crystalBalance || 0;
                  const canAfford = available >= offer.price;

                  return (
                    <div
                      key={offer.id}
                      id={`part-card-${offer.id}`}
                      className={`rounded-xl overflow-hidden bg-black/55 flex flex-col justify-between transition-all ${style.border}`}
                    >
                      <div className="aspect-square max-h-48 w-full bg-gradient-to-b from-slate-900/90 to-black relative overflow-hidden flex items-center justify-center p-4">
                        {isLive3D ? (
                          <Part3DViewer
                            category={part.category}
                            variant={part.name}
                            name={part.name}
                            rarity={rarityTier}
                            height={160}
                            autoRotate={true}
                            interactive={true}
                            className="w-full h-full"
                          />
                        ) : (
                          <Part3DThumbnail
                            category={part.category}
                            variant={part.name}
                            tier={part.level}
                            width={144}
                            height={144}
                            className="w-32 h-32 object-contain"
                          />
                        )}

                        <span
                          className={`absolute top-2.5 left-2.5 text-[10px] font-mono font-black uppercase ${
                            rarityTier === "Exotic"
                              ? "text-amber-300"
                              : rarityTier === "Epic"
                              ? "text-purple-300"
                              : rarityTier === "Rare"
                              ? "text-cyan-300"
                              : "text-slate-300"
                          }`}
                        >
                          {rarityTier}
                        </span>

                        <button
                          type="button"
                          onClick={() =>
                            setActive3DCardId((prev) => (prev === offer.id ? null : offer.id))
                          }
                          className={`absolute top-2.5 right-2.5 z-20 px-2 py-0.5 rounded text-[10px] font-mono font-bold flex items-center gap-1 border transition-colors cursor-pointer ${
                            isLive3D
                              ? "bg-cyan-500 text-black border-cyan-300"
                              : "bg-black/75 text-cyan-300 border-white/15 hover:border-cyan-400"
                          }`}
                        >
                          <Rotate3d className="w-3 h-3" />
                          <span>{isLive3D ? "Live" : "3D"}</span>
                        </button>

                        <span className="absolute bottom-2 left-2.5 text-[11px] font-mono font-bold text-emerald-400 tabular-nums">
                          +{part.cprContribution} CPR
                          {part.horsepowerBoost ? ` · +${part.horsepowerBoost} HP` : ""}
                        </span>
                      </div>

                      <div className="p-4 space-y-3 border-t border-white/5">
                        <div>
                          <h4 className="text-sm font-bold text-white truncate">{part.name}</h4>
                          <div className="flex items-center justify-between text-[11px] font-mono text-slate-400 mt-0.5">
                            <span className="truncate">
                              Seller: {isOwnListing ? "You (Player)" : offer.seller}
                            </span>
                            <span
                              className={`font-bold flex items-center gap-1 tabular-nums shrink-0 ${
                                offer.currency === "FUEL"
                                  ? "text-purple-300"
                                  : offer.currency === "CRYSTALS"
                                  ? "text-cyan-300"
                                  : "text-amber-300"
                              }`}
                            >
                              {offer.currency === "FUEL" ? (
                                <Flame className="w-3 h-3" />
                              ) : offer.currency === "CRYSTALS" ? (
                                <Gem className="w-3 h-3" />
                              ) : (
                                <Coins className="w-3 h-3" />
                              )}
                              {formatPriceLabel(offer.price, offer.currency)}
                            </span>
                          </div>
                        </div>

                        {isOwnListing ? (
                          <button
                            id={`btn-unlist-part-${offer.id}`}
                            type="button"
                            onClick={() => {
                              const res = unlistPartListing(offer.id);
                              setTradeFeedback({
                                type: res.success ? "success" : "error",
                                text: res.message
                              });
                            }}
                            className="w-full py-2 bg-red-500/15 hover:bg-red-500 text-red-300 hover:text-white font-bold text-xs rounded-lg border border-red-500/35 transition-colors cursor-pointer flex items-center justify-center gap-1.5"
                          >
                            <Trash2 className="w-3.5 h-3.5" /> Cancel Listing
                          </button>
                        ) : (
                          <div className="grid grid-cols-2 gap-2">
                            <button
                              id={`btn-purchase-part-${offer.id}`}
                              type="button"
                              onClick={() => {
                                const res = purchaseMarketPartListing(offer.id);
                                setTradeFeedback({
                                  type: res.success ? "success" : "error",
                                  text: res.message
                                });
                              }}
                              className={`py-2 font-bold text-xs rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                                canAfford
                                  ? "bg-cyan-500 hover:bg-cyan-400 text-black font-black"
                                  : "bg-slate-800 text-slate-400 hover:bg-slate-700"
                              }`}
                            >
                              {canAfford ? "Buy Part" : "Low Balance"}
                            </button>

                            <button
                              id={`btn-swap-part-${offer.id}`}
                              type="button"
                              disabled={!activeSwapOwnedPart}
                              onClick={() => handleSwapPartWithMarket(offer)}
                              className="py-2 bg-purple-600/80 hover:bg-purple-500 disabled:opacity-40 text-white font-bold text-xs rounded-lg border border-purple-400/40 transition-colors cursor-pointer whitespace-nowrap"
                            >
                              Swap Part
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Player's Owned Parts to Trade / Cash Out */}
              <div className="bg-glass rounded-2xl border border-white/10 p-5 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/10 pb-3">
                  <div>
                    <h3 className="text-sm font-black text-white uppercase tracking-wider">
                      Your Owned Parts · Instant Trade-In ({partsInventory.length})
                    </h3>
                    <p className="text-xs text-slate-400">
                      Trade any owned part from your inventory for CR, FUEL, or CRYSTALS, or select it as your swap offer.
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="text-[11px] font-mono text-slate-400">Receive:</span>
                    {(["CR", "FUEL", "CRYSTALS"] as CurrencyCode[]).map((cur) => (
                      <button
                        key={cur}
                        type="button"
                        onClick={() => setInventoryCashoutCurrency(cur)}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-mono font-bold transition-colors cursor-pointer ${
                          inventoryCashoutCurrency === cur
                            ? "bg-cyan-500 text-black"
                            : "bg-white/5 text-slate-300 hover:bg-white/10"
                        }`}
                      >
                        {cur === "CRYSTALS" ? "CRYS" : cur}
                      </button>
                    ))}
                  </div>
                </div>

                {partsInventory.length === 0 ? (
                  <p className="text-xs text-slate-500 py-4 text-center">
                    No parts currently in your inventory. Buy packs or trade on the floor above.
                  </p>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
                    {partsInventory.map((ownedPart) => {
                      const tier = getPartRarityTier(ownedPart.rarity, ownedPart.level);
                      const style = RARITY_STYLES[tier];
                      const baseCr = Math.max(100, ownedPart.valueCredits || 500);
                      const payoutLabel =
                        inventoryCashoutCurrency === "CR"
                          ? `${baseCr.toLocaleString()} CR`
                          : inventoryCashoutCurrency === "FUEL"
                          ? `${Math.max(5, Math.round(baseCr / 20)).toLocaleString()} FUEL`
                          : `${Math.max(1, Math.round(baseCr / 100)).toLocaleString()} CRYS`;

                      return (
                        <div
                          key={ownedPart.id}
                          className={`rounded-xl bg-black/50 p-3 flex flex-col justify-between gap-2.5 ${style.border}`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <div className="text-xs font-bold text-white truncate">
                                {ownedPart.name}
                              </div>
                              <div className="text-[11px] font-mono text-slate-400 tabular-nums">
                                {tier} · +{ownedPart.cprContribution} CPR
                              </div>
                            </div>
                            <span
                              className={`px-1.5 py-0.5 rounded text-[10px] font-mono font-bold border shrink-0 ${style.badge}`}
                            >
                              {tier}
                            </span>
                          </div>

                          <div className="grid grid-cols-2 gap-2">
                            <button
                              type="button"
                              onClick={() => setSelectedOwnedPartIdForSwap(ownedPart.id)}
                              className={`py-1.5 px-2 rounded-lg text-[11px] font-bold transition-colors cursor-pointer whitespace-nowrap ${
                                activeSwapOwnedPart?.id === ownedPart.id
                                  ? "bg-purple-600 text-white"
                                  : "bg-white/10 hover:bg-white/20 text-slate-200"
                              }`}
                            >
                              {activeSwapOwnedPart?.id === ownedPart.id
                                ? "Swap Selected"
                                : "Use for Swap"}
                            </button>

                            <button
                              type="button"
                              onClick={() => {
                                const res = sellOwnedPart({
                                  partId: ownedPart.id,
                                  currency: inventoryCashoutCurrency
                                });
                                setTradeFeedback({
                                  type: res.success ? "success" : "error",
                                  text: res.message
                                });
                              }}
                              className="py-1.5 px-2 rounded-lg bg-amber-400/15 hover:bg-amber-400 text-amber-200 hover:text-black border border-amber-400/35 text-[11px] font-mono font-bold transition-colors cursor-pointer whitespace-nowrap"
                            >
                              Trade for {payoutLabel}
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ========================================== */}
          {/* 4. MY LISTINGS                             */}
          {/* ========================================== */}
          {activeSubTab === "my-listings" && (
            <div className="space-y-6">
              {/* My Listed Parts */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-black text-white uppercase tracking-wider">
                    My Listed Parts ({myListedParts.length})
                  </h3>
                  <button
                    type="button"
                    onClick={() => setActiveTab("workshop")}
                    className="text-xs font-mono font-bold text-cyan-300 hover:text-cyan-200 cursor-pointer"
                  >
                    List More from Inventory →
                  </button>
                </div>

                {myListedParts.length === 0 ? (
                  <div className="bg-glass rounded-xl p-8 text-center border border-dashed border-white/10 space-y-2">
                    <Package className="w-8 h-8 text-slate-600 mx-auto" />
                    <p className="text-xs text-slate-400">
                      No parts listed yet. Visit Inventory to list single or multiple parts on the Marketplace.
                    </p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                    {myListedParts.map((listing) => {
                      const tier = getPartRarityTier(listing.part.rarity, listing.part.level);
                      const style = RARITY_STYLES[tier];
                      return (
                        <div
                          key={listing.id}
                          className={`rounded-xl overflow-hidden bg-black/55 flex flex-col justify-between ${style.border}`}
                        >
                          <div className="aspect-square max-h-44 w-full bg-gradient-to-b from-slate-900/90 to-black flex items-center justify-center p-4 relative">
                            <Part3DThumbnail
                              category={listing.part.category}
                              variant={listing.part.name}
                              tier={listing.part.level}
                              width={144}
                              height={144}
                              className="w-28 h-28 object-contain"
                            />
                            <span className="absolute top-2.5 left-2.5 text-[10px] font-mono font-black uppercase text-slate-300">
                              {tier}
                            </span>
                          </div>

                          <div className="p-4 space-y-3 border-t border-white/5">
                            <div className="flex items-baseline justify-between gap-2">
                              <h4 className="text-sm font-bold text-white truncate">
                                {listing.part.name}
                              </h4>
                              <span className="text-xs font-mono font-bold text-cyan-400 tabular-nums shrink-0">
                                {formatPriceLabel(listing.price, listing.currency)}
                              </span>
                            </div>

                            <button
                              type="button"
                              onClick={() => {
                                const res = unlistPartListing(listing.id);
                                setTradeFeedback({
                                  type: res.success ? "success" : "error",
                                  text: res.message
                                });
                              }}
                              className="w-full py-2 bg-red-500/15 hover:bg-red-500 text-red-300 hover:text-white font-bold text-xs rounded-lg border border-red-500/30 transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" /> Cancel Listing
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* My Listed Vehicles */}
              <div className="space-y-3">
                <h3 className="text-sm font-black text-white uppercase tracking-wider">
                  My Listed Vehicles ({myListedCars.length})
                </h3>

                {myListedCars.length === 0 ? (
                  <div className="bg-glass rounded-xl p-8 text-center border border-dashed border-white/10 space-y-2">
                    <Tag className="w-8 h-8 text-slate-600 mx-auto" />
                    <p className="text-xs text-slate-400">No active vehicle listings.</p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                    {myListedCars.slice(0, PAGE_SIZE).map((car) => (
                      <div
                        key={car.id}
                        id={`my-listed-card-${car.tokenId}`}
                        className="rounded-xl overflow-hidden bg-black/50 border border-white/10 flex flex-col justify-between"
                      >
                        <div className="h-36 bg-gradient-to-b from-slate-900/90 to-black flex items-center justify-center p-2">
                          <Vehicle3DThumbnail
                            vehicle={car}
                            width={380}
                            height={200}
                            className="w-full h-full"
                          />
                        </div>

                        <div className="p-4 space-y-3 border-t border-white/5">
                          <div className="flex items-baseline justify-between gap-2">
                            <h4 className="text-sm font-bold text-white truncate">
                              {car.manufacturer} {car.model}
                            </h4>
                            <span className="text-xs font-mono font-bold text-cyan-400 tabular-nums shrink-0">
                              {Math.round(car.listPrice || 0).toLocaleString()}{" "}
                              {car.listCurrency === "Credits" ? "CR" : "CRYS"}
                            </span>
                          </div>

                          <button
                            id={`btn-cancel-listing-${car.tokenId}`}
                            type="button"
                            onClick={() => unlistVehicle(car.id)}
                            className="w-full py-2 bg-red-500/15 hover:bg-red-500 text-red-300 hover:text-white font-bold text-xs rounded-lg border border-red-500/30 transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" /> Cancel Listing
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
