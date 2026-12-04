/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useGame } from "../../context/GameContext";
import Vehicle3DViewer from "../track/Vehicle3DViewer";
import Part3DThumbnail from "../track/Part3DThumbnail";
import {
  ArrowLeft,
  Gauge,
  Wallet,
  Info,
  CheckCircle,
  ShieldCheck,
  History,
  Settings,
  CreditCard,
  Gem
} from "lucide-react";
import { useState } from "react";

export default function VehicleDetailsView() {
  const {
    vehicles,
    selectedVehicleId,
    setSelectedVehicleId,
    setActiveTab,
    purchaseVehicle,
    playerProfile
  } = useGame();

  const [buyMethod, setBuyMethod] = useState<"stripe" | "crypto">("crypto");
  const [buyingStatus, setBuyingStatus] = useState<"idle" | "processing" | "success">("idle");

  const car =
    vehicles.find((v) => v.id === selectedVehicleId) ||
    vehicles.find((v) => v.tokenId === 428) ||
    vehicles[0];

  if (!car) {
    return (
      <div className="py-20 text-center space-y-4 bg-glass rounded-xl">
        <Info className="w-12 h-12 text-slate-600 mx-auto" />
        <p className="text-slate-300 text-sm">Select a vehicle to view specifications.</p>
        <button
          onClick={() => setActiveTab("collection")}
          className="px-4 py-2 bg-purple-600 text-white rounded-lg font-bold text-xs cursor-pointer"
        >
          Go to Registry
        </button>
      </div>
    );
  }

  const isPlayerOwned = car.owner === "Player";

  const handlePurchase = () => {
    if (buyingStatus !== "idle") return;
    setBuyingStatus("processing");

    setTimeout(() => {
      const success = purchaseVehicle(car.id, buyMethod);
      if (success) {
        setBuyingStatus("success");
      } else {
        setBuyingStatus("idle");
      }
    }, 1500);
  };

  const partsList = [
    { label: "Engine Block", key: "engine" as const, cat3d: "engine" },
    { label: "Camshaft", key: "camshaft" as const, cat3d: "engine" },
    { label: "Forged Pistons", key: "pistons" as const, cat3d: "engine" },
    { label: "Superflow Valves", key: "valves" as const, cat3d: "engine" },
    { label: "Displacement", key: "displacement" as const, cat3d: "engine" },
    { label: "Forced Induction", key: "forcedInduction" as const, cat3d: "forced_induction" },
    { label: "Transmission", key: "transmission" as const, cat3d: "transmission" },
    { label: "Differential", key: "differential" as const, cat3d: "transmission" },
    { label: "Brake Pads", key: "brakePads" as const, cat3d: "brakes" },
    { label: "Brake Rotors", key: "brakeRotors" as const, cat3d: "brakes" },
    { label: "Suspension", key: "suspension" as const, cat3d: "suspension" }
  ];

  return (
    <div className="space-y-6 py-6" id={`vehicle-details-view-${car.tokenId}`}>
      <div className="flex items-center justify-between gap-4 border-b border-white/10 pb-4">
        <div className="flex items-center gap-3 min-w-0">
          <button
            id="btn-back-to-registry"
            onClick={() => setActiveTab("collection")}
            className="flex items-center gap-1.5 text-xs text-slate-300 hover:text-white bg-white/5 hover:bg-white/10 border border-white/10 px-3 py-2 rounded-lg cursor-pointer shrink-0 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" /> Registry
          </button>
          <div className="min-w-0">
            <h1 className="text-xl sm:text-2xl font-black italic text-white uppercase tracking-wide truncate">
              {car.manufacturer} {car.model}
            </h1>
            <p className="text-xs font-mono text-slate-400 tabular-nums">
              #{car.tokenId} · {car.rarity} · Class {car.class} · {car.totalCPR} CPR
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: 3D Stage & Checkout/Actions */}
        <div className="lg:col-span-7 space-y-6">
          <div className="bg-glass rounded-2xl p-5 border border-white/10 space-y-4">
            <div className="w-full rounded-xl bg-black/80 border border-white/10 overflow-hidden">
              <Vehicle3DViewer
                vehicle={car}
                height={280}
                autoRotate={true}
                interactive={true}
                showControls={true}
                className="w-full"
              />
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-2 text-xs font-mono">
              <div>
                <span className="text-[10px] text-slate-500 uppercase block">Powertrain</span>
                <span className="font-bold text-amber-300 truncate block">
                  {car.engineType || "Twin-Turbo V6"}
                </span>
              </div>
              <div>
                <span className="text-[10px] text-slate-500 uppercase block">Output</span>
                <span className="font-bold text-emerald-400 tabular-nums block">
                  {car.horsepower || 720} HP
                </span>
              </div>
              <div>
                <span className="text-[10px] text-slate-500 uppercase block">Top Speed</span>
                <span className="font-bold text-white tabular-nums block">{car.topSpeed} MPH</span>
              </div>
              <div>
                <span className="text-[10px] text-slate-500 uppercase block">Aero Kit</span>
                <span className="font-bold text-cyan-300 truncate block">{car.cosmetics.spoiler}</span>
              </div>
            </div>
          </div>

          <div className="bg-glass rounded-2xl p-5 border border-white/10 space-y-4">
            <h3 className="text-xs font-bold text-white uppercase tracking-wider flex items-center gap-2">
              <Gauge className="w-4 h-4 text-cyan-400" /> Chassis Performance
            </h3>

            <div className="space-y-3 text-xs font-mono tabular-nums">
              {[
                { label: "Engine", val: car.stats.engine, bar: "from-purple-500 to-fuchsia-400" },
                { label: "Drivetrain", val: car.stats.drivetrain, bar: "from-cyan-500 to-sky-400" },
                { label: "Handling", val: car.stats.handling, bar: "from-emerald-500 to-green-400" }
              ].map((s) => (
                <div key={s.label} className="space-y-1">
                  <div className="flex justify-between">
                    <span className="text-slate-400">{s.label}</span>
                    <span className="text-white font-bold">{s.val} / 300</span>
                  </div>
                  <div className="w-full bg-black/50 h-2 rounded-full overflow-hidden">
                    <div
                      className={`h-full bg-gradient-to-r ${s.bar} rounded-full transition-all duration-500`}
                      style={{ width: `${Math.min(100, (s.val / 300) * 100)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {car.isListed && !isPlayerOwned && (
            <div className="bg-glass rounded-2xl p-5 border border-cyan-500/30 space-y-4">
              <div className="flex justify-between items-baseline">
                <div>
                  <h3 className="text-sm font-black text-white uppercase">Acquire Vehicle</h3>
                  <p className="text-xs text-slate-400">Instant Crystal Vault settlement</p>
                </div>
                <span className="text-2xl font-black text-cyan-400 font-mono tabular-nums">
                  {car.listPrice} CRYSTALS
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2 bg-black/40 p-1 rounded-lg border border-white/10">
                <button
                  id="checkout-crypto-method"
                  onClick={() => setBuyMethod("crypto")}
                  className={`py-2 rounded-md text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                    buyMethod === "crypto"
                      ? "bg-purple-600 text-white"
                      : "text-slate-400 hover:text-white"
                  }`}
                >
                  <Gem className="w-3.5 h-3.5" /> Crystal Vault
                </button>
                <button
                  id="checkout-stripe-method"
                  onClick={() => setBuyMethod("stripe")}
                  className={`py-2 rounded-md text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                    buyMethod === "stripe"
                      ? "bg-purple-600 text-white"
                      : "text-slate-400 hover:text-white"
                  }`}
                >
                  <CreditCard className="w-3.5 h-3.5" /> Card / Express Pay
                </button>
              </div>

              {buyingStatus === "idle" && (
                <button
                  id="btn-confirm-checkout"
                  onClick={handlePurchase}
                  className="w-full py-2.5 bg-cyan-500 hover:bg-cyan-400 text-black font-black text-xs tracking-wider uppercase rounded-lg transition-colors cursor-pointer"
                >
                  {buyMethod === "crypto" ? "Confirm Crystal Purchase" : "Checkout with Card"}
                </button>
              )}

              {buyingStatus === "processing" && (
                <button
                  disabled
                  className="w-full py-2.5 bg-slate-800 text-slate-400 font-bold text-xs rounded-lg flex items-center justify-center gap-2"
                >
                  <Settings className="w-4 h-4 animate-spin text-purple-400" /> Settling Order...
                </button>
              )}

              {buyingStatus === "success" && (
                <div className="bg-emerald-950/30 border border-emerald-500/30 rounded-lg p-3 text-center text-emerald-400 text-xs space-y-2">
                  <p className="font-bold flex items-center justify-center gap-1.5">
                    <CheckCircle className="w-4 h-4" /> Vehicle transferred to your garage.
                  </p>
                  <button
                    onClick={() => {
                      setBuyingStatus("idle");
                      setActiveTab("garage");
                    }}
                    className="px-3 py-1.5 bg-emerald-500 text-black font-bold text-xs rounded-md cursor-pointer"
                  >
                    Open Garage
                  </button>
                </div>
              )}
            </div>
          )}

          {isPlayerOwned && (
            <div className="bg-glass rounded-2xl p-5 border border-emerald-500/30 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-2 text-emerald-400 font-bold text-xs">
                <CheckCircle className="w-4 h-4 shrink-0" /> Owned in your Garage
              </div>
              <div className="flex items-center gap-2">
                <button
                  id="details-btn-launch-track"
                  onClick={() => {
                    setSelectedVehicleId(car.id);
                    setActiveTab("track");
                  }}
                  className="px-4 py-2 bg-cyan-500 hover:bg-cyan-400 text-black font-black text-xs rounded-lg transition-colors flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                >
                  <Gauge className="w-3.5 h-3.5" /> Track
                </button>
                <button
                  id="details-btn-tune-garage"
                  onClick={() => {
                    setSelectedVehicleId(car.id);
                    setActiveTab("garage");
                  }}
                  className="px-4 py-2 bg-purple-600 hover:bg-purple-500 text-white font-bold text-xs rounded-lg transition-colors flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                >
                  <Settings className="w-3.5 h-3.5" /> Garage
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Right Column: Ledger, 3D Parts & History */}
        <div className="lg:col-span-5 space-y-6">
          <div className="bg-glass rounded-2xl p-5 border border-white/10 space-y-3">
            <h3 className="text-xs font-bold text-white uppercase tracking-wider flex items-center gap-2">
              <Info className="w-4 h-4 text-purple-400" /> Provenance
            </h3>

            <div className="divide-y divide-white/5 font-mono text-xs">
              <div className="flex justify-between py-2">
                <span className="text-slate-400">Token ID</span>
                <span className="text-white font-bold tabular-nums">#{car.tokenId}</span>
              </div>
              <div className="flex justify-between py-2">
                <span className="text-slate-400">Chassis</span>
                <span className="text-white font-bold">
                  {car.manufacturer} {car.model}
                </span>
              </div>
              <div className="flex justify-between py-2">
                <span className="text-slate-400">Rarity</span>
                <span className="text-white font-bold">{car.rarity}</span>
              </div>
              <div className="flex justify-between py-2">
                <span className="text-slate-400">Verification</span>
                <span className="text-emerald-400 font-bold flex items-center gap-1">
                  Verified <ShieldCheck className="w-3.5 h-3.5" />
                </span>
              </div>
              <div className="flex justify-between items-center py-2 gap-4">
                <span className="text-slate-400 shrink-0">Owner</span>
                <span className="text-cyan-400 font-bold truncate">
                  {car.owner === "Player" ? playerProfile.walletAddress || "You" : car.owner}
                </span>
              </div>
            </div>
          </div>

          <div className="bg-glass rounded-2xl p-5 border border-white/10 space-y-3">
            <h3 className="text-xs font-bold text-white uppercase tracking-wider flex items-center gap-2">
              <Settings className="w-4 h-4 text-emerald-400" /> Installed 3D Parts
            </h3>

            <div className="divide-y divide-white/5 max-h-[260px] overflow-y-auto pr-1">
              {partsList.map((p) => {
                const rawVal = car.parts[p.key] || "Stock";
                return (
                  <div key={p.label} className="flex justify-between items-center py-2 gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <Part3DThumbnail
                        category={p.cat3d}
                        variant={rawVal}
                        tier={rawVal}
                        className="w-10 h-7 shrink-0"
                      />
                      <span className="text-xs font-semibold text-slate-200 truncate">{p.label}</span>
                    </div>
                    <span className="text-xs font-mono font-bold text-cyan-300 shrink-0">
                      {rawVal}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="bg-glass rounded-2xl p-5 border border-white/10 space-y-3">
            <h3 className="text-xs font-bold text-white uppercase tracking-wider flex items-center gap-2">
              <History className="w-4 h-4 text-cyan-400" /> History
            </h3>

            <div className="divide-y divide-white/5 max-h-[200px] overflow-y-auto pr-1 text-xs font-mono">
              {car.history?.map((record) => (
                <div key={record.id} className="py-2 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <span className="text-white font-bold">{record.type}</span>
                    <span className="text-slate-500 block text-[11px] truncate">
                      {record.from} → {record.to}
                    </span>
                  </div>
                  <div className="text-right shrink-0 tabular-nums">
                    {record.price && (
                      <span className="text-cyan-300 font-bold block">
                        {record.price} {record.currency}
                      </span>
                    )}
                    <span className="text-[10px] text-slate-500">
                      {new Date(record.timestamp).toLocaleDateString()}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
