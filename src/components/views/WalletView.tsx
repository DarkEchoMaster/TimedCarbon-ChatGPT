/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useGame } from "../../context/GameContext";
import Vehicle3DThumbnail from "../track/Vehicle3DThumbnail";
import Vehicle3DViewer from "../track/Vehicle3DViewer";
import CollapsibleSection from "../ui/CollapsibleSection";
import {
  Wallet,
  Coins,
  Flame,
  CreditCard,
  Shield,
  ShieldCheck,
  ArrowRightLeft,
  LogOut,
  CheckCircle,
  Calendar,
  Gauge,
  Wrench,
  Check,
  Rotate3d,
  ShoppingBag
} from "lucide-react";
import React, { useState, useMemo } from "react";

type BuyAssetTab = "CR" | "CRYSTALS" | "FUEL";

interface CurrencyPackOption {
  id: string;
  asset: BuyAssetTab;
  title: string;
  amount: number;
  bonusLabel?: string;
  priceUsd: number;
}

const CURRENCY_PACKS: Record<BuyAssetTab, CurrencyPackOption[]> = {
  CR: [
    { id: "cr-starter", asset: "CR", title: "Street Purse", amount: 2500, priceUsd: 2.99 },
    { id: "cr-pro", asset: "CR", title: "Tuner Bankroll", amount: 10000, bonusLabel: "+10% Bonus", priceUsd: 9.99 },
    { id: "cr-gt", asset: "CR", title: "GT3 Team Budget", amount: 25000, bonusLabel: "+15% Bonus", priceUsd: 19.99 },
    { id: "cr-works", asset: "CR", title: "Works Reserve", amount: 75000, bonusLabel: "+25% Bonus", priceUsd: 49.99 }
  ],
  CRYSTALS: [
    { id: "crys-500", asset: "CRYSTALS", title: "Track Crystal Pack", amount: 500, priceUsd: 4.99 },
    { id: "crys-1500", asset: "CRYSTALS", title: "Showroom Drop", amount: 1500, bonusLabel: "Popular", priceUsd: 13.99 },
    { id: "crys-4000", asset: "CRYSTALS", title: "Factory Allocation", amount: 4000, bonusLabel: "+5% Value", priceUsd: 34.99 },
    { id: "crys-10000", asset: "CRYSTALS", title: "Syndicate Vault", amount: 10000, bonusLabel: "+12% Value", priceUsd: 79.99 }
  ],
  FUEL: [
    { id: "fuel-250", asset: "FUEL", title: "Sprint Canister", amount: 250, priceUsd: 1.99 },
    { id: "fuel-750", asset: "FUEL", title: "Night Session", amount: 750, bonusLabel: "+15% Fuel", priceUsd: 4.99 },
    { id: "fuel-2000", asset: "FUEL", title: "Endurance Drum", amount: 2000, bonusLabel: "+25% Fuel", priceUsd: 11.99 },
    { id: "fuel-5000", asset: "FUEL", title: "Pit Paddock Tanker", amount: 5000, bonusLabel: "+35% Fuel", priceUsd: 24.99 }
  ]
};

export default function WalletView() {
  const {
    playerProfile,
    vehicles,
    connectWallet,
    disconnectWallet,
    purchaseWalletAsset,
    convertCreditsToFuel,
    setActiveTab,
    selectedVehicleId,
    setSelectedVehicleId
  } = useGame();

  const [buyTab, setBuyTab] = useState<BuyAssetTab>("CR");
  const [customBuyQty, setCustomBuyQty] = useState<string>("5000");
  const [storeFeedback, setStoreFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [swapAmount, setSwapAmount] = useState("1000");
  const [swapMessage, setSwapMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [activeCarFeedback, setActiveCarFeedback] = useState<string | null>(null);
  const [active3DCarId, setActive3DCarId] = useState<string | null>(null);

  const myOwnedCars = useMemo(() => {
    return vehicles.filter((v) => v.owner === "Player");
  }, [vehicles]);

  const activeTrackCarId = selectedVehicleId || myOwnedCars[0]?.id || vehicles[0]?.id;

  const allMyTransactions = useMemo(() => {
    const pAddress = playerProfile.walletAddress || "Player";
    const list = vehicles.flatMap((v) =>
      v.history
        .filter(
          (h) =>
            h.from === "Player" ||
            h.to === "Player" ||
            h.from === pAddress ||
            h.to === pAddress ||
            v.owner === "Player"
        )
        .map((h) => ({ ...h, carName: `${v.manufacturer} ${v.model}` }))
    );

    return list.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
  }, [vehicles, playerProfile]);

  const handleBuyPack = (pack: CurrencyPackOption) => {
    const res = purchaseWalletAsset({
      asset: pack.asset,
      amount: pack.amount,
      priceUsd: pack.priceUsd,
      label: pack.title
    });
    setStoreFeedback({ ok: res.success, text: res.message });
    setTimeout(() => setStoreFeedback(null), 3500);
  };

  const handleCustomBuy = (e: React.FormEvent) => {
    e.preventDefault();
    const amt = Math.round(parseFloat(customBuyQty));
    if (isNaN(amt) || amt <= 0) {
      setStoreFeedback({ ok: false, text: "Enter a valid positive quantity." });
      return;
    }
    const unitRate = buyTab === "CR" ? 0.001 : buyTab === "CRYSTALS" ? 0.0092 : 0.006;
    const priceUsd = Math.max(0.99, Number((amt * unitRate).toFixed(2)));
    const res = purchaseWalletAsset({
      asset: buyTab,
      amount: amt,
      priceUsd,
      label: `Custom ${buyTab} Top-Up`
    });
    setStoreFeedback({ ok: res.success, text: res.message });
    setTimeout(() => setStoreFeedback(null), 3500);
  };

  const handleSwap = (e: React.FormEvent) => {
    e.preventDefault();
    const amount = parseFloat(swapAmount);
    if (isNaN(amount) || amount <= 0) return;

    const res = convertCreditsToFuel(amount);
    setSwapMessage({ ok: res.success, text: res.message });
    if (res.success) {
      setTimeout(() => {
        setSwapMessage(null);
        setSwapAmount("1000");
      }, 2800);
    }
  };

  const handleSetTrackCar = (carId: string, modelName: string) => {
    setSelectedVehicleId(carId);
    setActiveCarFeedback(modelName);
    setTimeout(() => {
      setActiveCarFeedback(null);
    }, 2500);
  };

  const inspectCar = (carId: string) => {
    setSelectedVehicleId(carId);
    setActiveTab("details");
  };

  const parsedSwap = parseFloat(swapAmount);
  const fuelReceive = isNaN(parsedSwap) ? 0 : Math.floor(parsedSwap * 0.05);

  const customPreviewPrice = useMemo(() => {
    const amt = parseFloat(customBuyQty);
    if (isNaN(amt) || amt <= 0) return 0;
    const unitRate = buyTab === "CR" ? 0.001 : buyTab === "CRYSTALS" ? 0.0092 : 0.006;
    return Math.max(0.99, Number((amt * unitRate).toFixed(2)));
  }, [customBuyQty, buyTab]);

  return (
    <div className="space-y-6 py-6" id="wallet-dashboard-page">
      {/* Header + Flat Balance Strip */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-white/10 pb-5">
        <div>
          <h1 className="text-2xl font-black italic text-white uppercase tracking-wider flex items-center gap-2">
            <Wallet className="w-6 h-6 text-cyan-400" /> Ledger &amp; Wallet
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Buy CR, Crystals, and Fuel points, swap credits into race fuel, manage your Pilot Vault, and inspect your fleet.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-6 text-xs font-mono tabular-nums">
          <div>
            <span className="text-[10px] text-slate-500 uppercase block">Credits</span>
            <span className="text-base font-black text-amber-400">
              {playerProfile.credits.toLocaleString()} CR
            </span>
          </div>
          <div className="h-7 w-px bg-white/10" />
          <div>
            <span className="text-[10px] text-slate-500 uppercase block">Fuel Points</span>
            <span className="text-base font-black text-purple-400">
              {playerProfile.fuel.toLocaleString()} FUEL
            </span>
          </div>
          <div className="h-7 w-px bg-white/10" />
          <div>
            <span className="text-[10px] text-slate-500 uppercase block">Crystals</span>
            <span className="text-base font-black text-cyan-400">
              {Math.round(playerProfile.crystalBalance || 0).toLocaleString()} CRYSTALS
            </span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Currency Store, Swap, Identity & Ledger */}
        <div className="lg:col-span-5 space-y-6">
          {/* Buy CR, Crystals & Fuel Points */}
          <CollapsibleSection
            id="wallet-store-section"
            title="Buy CR, Crystals & Fuel Points"
            description="Instant top-ups for racing credits, showroom Crystals, and track fuel reserves."
            summary={`${buyTab} Packs`}
            icon={<ShoppingBag className="w-4 h-4" />}
            accent="cyan"
            defaultOpen={true}
            bodyClassName="p-5 space-y-4"
          >
            {/* Currency Tabs */}
            <div className="grid grid-cols-3 gap-1.5 p-1 bg-black/50 rounded-xl border border-white/10">
              {(
                [
                  { id: "CR", label: "Buy CR", defaultCustom: "5000" },
                  { id: "CRYSTALS", label: "Buy Crystals", defaultCustom: "1000" },
                  { id: "FUEL", label: "Buy Fuel", defaultCustom: "500" }
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setBuyTab(tab.id);
                    setCustomBuyQty(tab.defaultCustom);
                  }}
                  className={`py-2 px-2 rounded-lg text-xs font-mono font-bold transition-colors cursor-pointer whitespace-nowrap ${
                    buyTab === tab.id
                      ? tab.id === "CR"
                        ? "bg-amber-400 text-black font-black"
                        : tab.id === "CRYSTALS"
                        ? "bg-cyan-400 text-black font-black"
                        : "bg-purple-500 text-white font-black"
                      : "text-slate-300 hover:text-white hover:bg-white/5"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {/* Preset Packages */}
            <div className="grid grid-cols-2 gap-2.5">
              {CURRENCY_PACKS[buyTab].map((pack) => (
                <button
                  key={pack.id}
                  type="button"
                  onClick={() => handleBuyPack(pack)}
                  className="p-3 rounded-xl border border-white/10 hover:border-cyan-400/60 bg-black/45 hover:bg-cyan-950/20 text-left flex flex-col justify-between gap-2 transition-all cursor-pointer"
                >
                  <div className="flex items-center justify-between gap-1 text-[10px] font-mono">
                    <span className="text-slate-400 truncate">{pack.title}</span>
                    {pack.bonusLabel && (
                      <span className="text-emerald-300 font-bold shrink-0">{pack.bonusLabel}</span>
                    )}
                  </div>
                  <div className="flex items-baseline justify-between gap-1 font-mono tabular-nums">
                    <span
                      className={`text-sm font-black ${
                        buyTab === "CR"
                          ? "text-amber-300"
                          : buyTab === "CRYSTALS"
                          ? "text-cyan-300"
                          : "text-purple-300"
                      }`}
                    >
                      +{pack.amount.toLocaleString()} {pack.asset}
                    </span>
                    <span className="text-xs font-bold text-white">${pack.priceUsd.toFixed(2)}</span>
                  </div>
                </button>
              ))}
            </div>

            {/* Custom Quantity Top-Up */}
            <form onSubmit={handleCustomBuy} className="pt-2 border-t border-white/10 space-y-2.5">
              <div className="flex items-center justify-between text-[11px] font-mono text-slate-400">
                <span>Custom {buyTab} Amount</span>
                <span className="tabular-nums text-white font-bold">
                  Est. ${customPreviewPrice.toFixed(2)}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  min={buyTab === "CRYSTALS" ? 100 : 50}
                  step={buyTab === "CRYSTALS" ? 100 : 50}
                  value={customBuyQty}
                  onChange={(e) => setCustomBuyQty(e.target.value)}
                  className="flex-1 bg-black/50 border border-white/15 focus:border-cyan-400 rounded-lg px-3 py-2 text-sm text-white font-mono tabular-nums focus:outline-none"
                  aria-label={`Custom ${buyTab} amount`}
                />
                <button
                  type="submit"
                  className="px-4 py-2 bg-cyan-500 hover:bg-cyan-400 text-black font-black text-xs font-mono uppercase rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Buy {buyTab}
                </button>
              </div>
            </form>

            {storeFeedback && (
              <div
                className={`text-xs flex items-center justify-center gap-1.5 font-bold pt-1 ${
                  storeFeedback.ok ? "text-emerald-400" : "text-rose-400"
                }`}
              >
                <CheckCircle className="w-4 h-4 shrink-0" />
                <span>{storeFeedback.text}</span>
              </div>
            )}
          </CollapsibleSection>

          <CollapsibleSection
            id="wallet-identity-section"
            title="Pilot Telemetry Vault"
            description="Verified Timed Carbon driver vault and fleet custody credentials."
            summary={playerProfile.walletConnected ? "Synced" : "Offline"}
            icon={<Shield className="w-4 h-4" />}
            accent="cyan"
            defaultOpen={true}
            bodyClassName="p-5 space-y-4"
          >
            {playerProfile.walletConnected ? (
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/25 flex items-center justify-center shrink-0">
                    <ShieldCheck className="w-5 h-5 text-emerald-400" />
                  </div>
                  <div className="min-w-0">
                    <span className="text-xs font-bold text-emerald-400 block">
                      Pilot Telemetry Vault Active
                    </span>
                    <span className="text-xs font-mono text-slate-300 truncate block select-all">
                      {playerProfile.walletAddress}
                    </span>
                  </div>
                </div>

                <button
                  id="btn-disconnect-wallet"
                  onClick={disconnectWallet}
                  className="px-3 py-1.5 bg-red-500/15 hover:bg-red-500 text-red-400 hover:text-white font-bold text-xs rounded-lg border border-red-500/30 transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" /> Unlink
                </button>
              </div>
            ) : (
              <div className="space-y-4 py-2 text-center">
                <p className="text-xs text-slate-400">
                  Sync your Pilot Telemetry Vault to lock Genesis fleet custody and Crystal settlements.
                </p>

                <button
                  id="btn-connect-vault"
                  onClick={() => connectWallet("PilotVault")}
                  className="w-full py-2.5 px-4 bg-cyan-500 hover:bg-cyan-400 text-black font-black text-xs tracking-wider rounded-lg uppercase transition-colors flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer"
                >
                  <Wallet className="w-4 h-4" /> Sync Pilot Vault
                </button>
              </div>
            )}
          </CollapsibleSection>

          <CollapsibleSection
            id="wallet-swap-section"
            title="Credits to Fuel Swap"
            description="Instant conversion from earned racing Credits into event FUEL."
            summary="1 CR = 0.05 FUEL"
            icon={<ArrowRightLeft className="w-4 h-4" />}
            accent="purple"
            defaultOpen={true}
            bodyClassName="p-5 space-y-4"
          >
            <form onSubmit={handleSwap} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-7 gap-3 items-end">
                <div className="sm:col-span-3 space-y-1.5">
                  <label className="text-[11px] text-slate-400 font-mono block">Spend Credits</label>
                  <div className="relative">
                    <input
                      type="number"
                      step="100"
                      min="20"
                      value={swapAmount}
                      onChange={(e) => setSwapAmount(e.target.value)}
                      className="w-full border border-white/10 focus:border-purple-400/50 rounded-lg pl-3 pr-9 py-2.5 text-sm text-white font-mono tabular-nums focus:outline-none bg-black/40"
                    />
                    <Coins className="w-4 h-4 text-amber-400 absolute right-3 top-3" />
                  </div>
                </div>

                <div className="sm:col-span-1 text-center text-slate-500 text-sm pb-2.5 hidden sm:block">
                  →
                </div>

                <div className="sm:col-span-3 space-y-1.5">
                  <label className="text-[11px] text-slate-400 font-mono block">Receive Fuel</label>
                  <div className="relative">
                    <div className="w-full border border-white/10 rounded-lg pl-3 pr-9 py-2.5 text-sm text-purple-300 font-mono font-bold tabular-nums bg-black/40">
                      {fuelReceive.toLocaleString()}
                    </div>
                    <Flame className="w-4 h-4 text-purple-400 absolute right-3 top-3" />
                  </div>
                </div>
              </div>

              <div className="flex justify-between items-center text-[11px] text-slate-500 font-mono tabular-nums">
                <span>Rate: 1 CR = 0.05 FUEL</span>
                <span>Zero Protocol Fee</span>
              </div>

              <button
                type="submit"
                id="btn-confirm-swap"
                className="w-full py-2.5 bg-purple-600 hover:bg-purple-500 text-white font-bold text-xs tracking-widest uppercase rounded-lg transition-colors whitespace-nowrap cursor-pointer"
              >
                Convert to Fuel
              </button>
            </form>

            {swapMessage && (
              <div
                className={`text-xs flex items-center justify-center gap-1.5 font-bold pt-1 ${
                  swapMessage.ok ? "text-emerald-400" : "text-rose-400"
                }`}
              >
                <CheckCircle className="w-4 h-4" /> {swapMessage.text}
              </div>
            )}
          </CollapsibleSection>

          <CollapsibleSection
            id="wallet-ledger-section"
            title="Transaction History"
            description="Chronological record of mints, sales, listings, and transfers."
            summary={`${allMyTransactions.length} Entries`}
            icon={<Calendar className="w-4 h-4" />}
            accent="slate"
            defaultOpen={false}
            bodyClassName="p-5"
          >
            <div className="divide-y divide-white/5 max-h-[260px] overflow-y-auto pr-1">
              {allMyTransactions.slice(0, 12).map((h, i) => (
                <div key={h.id + i} className="py-2.5 flex items-center justify-between gap-3 text-xs font-mono">
                  <div className="min-w-0">
                    <div className="text-white font-bold truncate">
                      {h.carName} <span className="text-slate-500">#{h.tokenId}</span>
                    </div>
                    <div className="text-[11px] text-slate-400">
                      {h.type} · {new Date(h.timestamp).toLocaleDateString()}
                    </div>
                  </div>
                  {h.price && (
                    <span className="font-bold text-cyan-400 tabular-nums shrink-0">
                      {h.price} {h.currency}
                    </span>
                  )}
                </div>
              ))}

              {allMyTransactions.length === 0 && (
                <p className="text-xs text-slate-500 italic text-center py-6">
                  No recorded transactions yet.
                </p>
              )}
            </div>
          </CollapsibleSection>
        </div>

        {/* Right Column: Owned 3D Fleet Showcase */}
        <div className="lg:col-span-7">
          <CollapsibleSection
            id="wallet-assets-section"
            title="Owned 3D Garage Fleet"
            description="Click any vehicle to assign your active track rig or launch straight to tuning and racing."
            summary={`${myOwnedCars.length} Vehicles`}
            icon={<CreditCard className="w-4 h-4" />}
            accent="emerald"
            defaultOpen={true}
            bodyClassName="p-5 space-y-4"
          >
            {activeCarFeedback && (
              <div className="text-cyan-300 text-xs flex items-center justify-center gap-1.5 font-bold py-1.5 bg-cyan-950/40 rounded-lg border border-cyan-500/30">
                <Gauge className="w-4 h-4 text-cyan-400" />
                <span>{activeCarFeedback} set as active track rig</span>
              </div>
            )}

            {myOwnedCars.length === 0 ? (
              <p className="text-xs text-slate-500 italic text-center py-8">
                No owned vehicles registered in this wallet session.
              </p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {myOwnedCars.map((car) => {
                  const isTrackDefault = car.id === activeTrackCarId;
                  const isLive3D = active3DCarId === car.id;

                  return (
                    <div
                      key={car.id}
                      onClick={() => handleSetTrackCar(car.id, `${car.manufacturer} ${car.model}`)}
                      id={`wallet-asset-card-${car.tokenId}`}
                      className={`rounded-xl overflow-hidden border transition-all cursor-pointer flex flex-col justify-between bg-black/50 ${
                        isTrackDefault
                          ? "border-cyan-400/70 ring-1 ring-cyan-400/30"
                          : "border-white/10 hover:border-white/25"
                      }`}
                    >
                      {/* Clean 3D Stage */}
                      <div
                        className="relative h-40 bg-gradient-to-b from-slate-900/90 to-black flex items-center justify-center overflow-hidden"
                        onClick={(e) => {
                          if (isLive3D) e.stopPropagation();
                        }}
                      >
                        {isLive3D ? (
                          <Vehicle3DViewer
                            vehicle={car}
                            height={160}
                            autoRotate={true}
                            interactive={true}
                            showControls={false}
                            lightingPreset="cyber"
                          />
                        ) : (
                          <Vehicle3DThumbnail
                            vehicle={car}
                            width={420}
                            height={220}
                            className="w-full h-full p-2"
                          />
                        )}

                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setActive3DCarId((prev) => (prev === car.id ? null : car.id));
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

                        {isTrackDefault && (
                          <span className="absolute top-2.5 left-2.5 z-20 text-[10px] font-mono font-bold text-cyan-300 bg-black/80 px-2 py-0.5 rounded border border-cyan-400/40 flex items-center gap-1">
                            <Check className="w-3 h-3" /> Active Rig
                          </span>
                        )}
                      </div>

                      {/* Clean Single-Line Identity + Focused Actions */}
                      <div className="p-4 space-y-3 border-t border-white/5">
                        <div>
                          <div className="flex items-baseline justify-between gap-2">
                            <h3 className="text-sm font-black text-white truncate">
                              {car.manufacturer} {car.model}
                            </h3>
                            <span className="text-xs font-mono font-bold text-emerald-400 tabular-nums shrink-0">
                              {car.totalCPR} CPR
                            </span>
                          </div>
                          <div className="text-[11px] font-mono text-slate-400 mt-0.5 tabular-nums">
                            #{car.tokenId} · Class {car.class} · {car.topSpeed} MPH
                          </div>
                        </div>

                        <div
                          className="flex items-center gap-2 pt-1"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <button
                            onClick={() => {
                              setSelectedVehicleId(car.id);
                              setActiveTab("track");
                            }}
                            className="flex-1 py-1.5 px-2.5 bg-cyan-500/15 hover:bg-cyan-500 text-cyan-300 hover:text-black rounded-lg text-xs font-bold transition-colors flex items-center justify-center gap-1 whitespace-nowrap cursor-pointer"
                          >
                            <Gauge className="w-3.5 h-3.5" /> Track
                          </button>

                          <button
                            onClick={() => {
                              setSelectedVehicleId(car.id);
                              setActiveTab("garage");
                            }}
                            className="flex-1 py-1.5 px-2.5 bg-purple-500/15 hover:bg-purple-500 text-purple-300 hover:text-white rounded-lg text-xs font-bold transition-colors flex items-center justify-center gap-1 whitespace-nowrap cursor-pointer"
                          >
                            <Wrench className="w-3.5 h-3.5" /> Tune
                          </button>

                          <button
                            onClick={() => inspectCar(car.id)}
                            className="py-1.5 px-2.5 bg-white/5 hover:bg-white/15 text-slate-300 hover:text-white rounded-lg text-xs font-bold transition-colors whitespace-nowrap cursor-pointer"
                          >
                            Details
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </CollapsibleSection>
        </div>
      </div>
    </div>
  );
}
