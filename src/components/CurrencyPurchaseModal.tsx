import React, { useState } from "react";
import { X, Coins, Gem, Flame, ShieldCheck, Loader2, ArrowUpRight } from "lucide-react";

type Currency = "credits" | "gems" | "fuel" | null;
type PackageId = "credits_starter" | "credits_racer" | "credits_elite" | "gems_starter" | "gems_racer" | "gems_elite";

const PACKS = {
  credits: [
    { id: "credits_starter" as PackageId, units: "10,000", price: "$1.99" },
    { id: "credits_racer" as PackageId, units: "30,000", price: "$4.99", featured: true },
    { id: "credits_elite" as PackageId, units: "75,000", price: "$9.99" }
  ],
  gems: [
    { id: "gems_starter" as PackageId, units: "100", price: "$1.99" },
    { id: "gems_racer" as PackageId, units: "350", price: "$4.99", featured: true },
    { id: "gems_elite" as PackageId, units: "800", price: "$9.99" }
  ]
};

export default function CurrencyPurchaseModal({ currency, onClose }: {
  currency: Currency;
  onClose: () => void;
  onBalanceUpdate: (balances: { credits: number; gems: number; fuel?: number }) => void;
}) {
  const [loading, setLoading] = useState<PackageId | null>(null);
  const [error, setError] = useState("");
  if (!currency) return null;
  const isFuel = currency === "fuel";
  const title = currency === "credits" ? "Purchase Credits" : currency === "gems" ? "Purchase Gems" : "Fuel Supply";
  const Icon = currency === "credits" ? Coins : currency === "gems" ? Gem : Flame;

  const startCheckout = async (packageId: PackageId) => {
    setLoading(packageId);
    setError("");
    try {
      const response = await fetch("/api/payments/checkout", {
        method: "POST",
        headers: { "content-type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({ packageId })
      });
      const data = await response.json();
      if (!response.ok || !data.url) throw new Error(data.error || "Checkout could not be started.");
      window.location.assign(data.url);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Checkout could not be started.");
      setLoading(null);
    }
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 backdrop-blur-sm p-4" role="dialog" aria-modal="true" aria-labelledby="currency-store-title" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="w-full max-w-xl rounded-3xl border border-white/10 bg-[#090d1c] shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between p-5 border-b border-white/10">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-center"><Icon className="w-5 h-5 text-cyan-300" /></div>
            <div><h2 id="currency-store-title" className="text-lg font-black text-white">{title}</h2><p className="text-xs text-slate-400">Timed Carbon Wallet</p></div>
          </div>
          <button type="button" onClick={onClose} aria-label="Close currency store" className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-white/10"><X className="w-5 h-5" /></button>
        </div>
        {isFuel ? (
          <div className="p-6 text-center space-y-3">
            <Flame className="w-10 h-10 mx-auto text-cyan-300" />
            <h3 className="text-white font-bold">Earn fuel on the track</h3>
            <p className="text-sm text-slate-400 max-w-sm mx-auto">Fuel is earned through races, daily missions, and driving challenges. It cannot be purchased directly.</p>
            <button type="button" onClick={onClose} className="px-5 py-2.5 rounded-xl bg-cyan-500/15 border border-cyan-400/30 text-cyan-200 font-bold text-sm">Got it</button>
          </div>
        ) : (
          <div className="p-5">
            <div className="flex items-center justify-between mb-4"><p className="text-xs text-slate-400">Choose a one-time package</p><span className="inline-flex items-center gap-1 text-[10px] text-emerald-300"><ShieldCheck className="w-3 h-3" /> Secure Stripe Checkout</span></div>
            <div className="grid sm:grid-cols-3 gap-3">
              {PACKS[currency].map((pack) => (
                <button key={pack.id} type="button" disabled={loading !== null} onClick={() => startCheckout(pack.id)} className={"relative rounded-2xl border p-4 text-left transition-all disabled:opacity-60 " + (pack.featured ? "border-cyan-400/60 bg-cyan-400/10" : "border-white/10 bg-white/[0.03] hover:bg-white/[0.07]")}>
                  {pack.featured && <span className="absolute -top-2.5 left-3 rounded-full bg-cyan-400 px-2 py-0.5 text-[9px] font-black uppercase tracking-wider text-slate-950">Popular</span>}
                  <span className="block text-2xl font-black text-white tabular-nums">{pack.units}</span>
                  <span className="block text-[10px] uppercase tracking-widest text-slate-400 mt-1">{currency === "credits" ? "Credits" : "Gems"}</span>
                  <span className="flex items-center justify-between mt-5 text-sm font-black text-cyan-200">{pack.price}{loading === pack.id ? <Loader2 className="w-4 h-4 animate-spin" /> : <ArrowUpRight className="w-4 h-4" />}</span>
                </button>
              ))}
            </div>
            {error && <p role="alert" className="mt-4 rounded-xl border border-red-400/30 bg-red-500/10 p-3 text-xs text-red-200">{error}</p>}
            <p className="mt-4 text-[10px] leading-relaxed text-slate-500">One-time digital currency purchase. Credits or gems are delivered after Stripe confirms payment. No randomized rewards or recurring charges.</p>
          </div>
        )}
      </div>
    </div>
  );
}
