import React, { useState } from "react";
import { Coins, Gem, ShieldCheck, Loader2, ArrowUpRight, CheckCircle2 } from "lucide-react";
import { useGame } from "../../context/GameContext";

type PackageId = "credits_starter" | "credits_racer" | "credits_elite" | "gems_starter" | "gems_racer" | "gems_elite";

const PACKS = {
  credits: [
    { id: "credits_starter" as PackageId, units: "10,000", price: "$1.99", detail: "A quick boost" },
    { id: "credits_racer" as PackageId, units: "30,000", price: "$4.99", detail: "For the next build", featured: true },
    { id: "credits_elite" as PackageId, units: "75,000", price: "$9.99", detail: "The full garage upgrade" }
  ],
  gems: [
    { id: "gems_starter" as PackageId, units: "100", price: "$1.99", detail: "A few premium upgrades" },
    { id: "gems_racer" as PackageId, units: "350", price: "$4.99", detail: "More ways to customize", featured: true },
    { id: "gems_elite" as PackageId, units: "800", price: "$9.99", detail: "Premium customization" }
  ]
};

function CurrencySection({ currency, balance, onCheckout, loading }: {
  currency: "credits" | "gems";
  balance: number;
  onCheckout: (id: PackageId) => void;
  loading: PackageId | null;
}) {
  const isCredits = currency === "credits";
  const Icon = isCredits ? Coins : Gem;
  const accent = isCredits ? "amber" : "purple";
  const panelTone = isCredits ? "border-amber-400/20" : "border-purple-400/20";
  const headerTone = isCredits ? "from-amber-500/10" : "from-purple-500/10";
  const iconTone = isCredits ? "border-amber-400/30 bg-amber-500/10" : "border-purple-400/30 bg-purple-500/10";
  const iconColor = isCredits ? "text-amber-300" : "text-purple-300";
  const featuredTone = isCredits ? "border-amber-300/60 bg-amber-400/10 shadow-amber-950/20" : "border-purple-300/60 bg-purple-400/10 shadow-purple-950/20";
  const priceTone = isCredits ? "bg-amber-400/10 text-amber-200" : "bg-purple-400/10 text-purple-200";
  const popularTone = isCredits ? "bg-amber-300" : "bg-purple-300";
  return (
    <section className={`rounded-3xl border ${panelTone} bg-[#080d1b]/90 overflow-hidden`}>
      <div className={`p-5 sm:p-6 border-b border-white/10 bg-gradient-to-r ${headerTone} to-transparent`}>
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className={`w-12 h-12 rounded-2xl border flex items-center justify-center ${iconTone}`}>
              <Icon className={`w-6 h-6 ${iconColor}`} />
            </div>
            <div><h2 className="text-lg font-black text-white">{isCredits ? "Credits" : "Gems"}</h2><p className="text-xs text-slate-400">{isCredits ? "Everyday currency for your motorsport career" : "Premium currency for exclusive upgrades"}</p></div>
          </div>
          <div className="text-right shrink-0"><p className="text-[9px] uppercase tracking-widest text-slate-500">Your balance</p><p className="text-lg font-black text-white tabular-nums">{balance.toLocaleString()}</p></div>
        </div>
      </div>
      <div className="grid md:grid-cols-3 gap-3 p-4 sm:p-5">
        {PACKS[currency].map(pack => (
          <button key={pack.id} type="button" disabled={loading !== null} onClick={() => onCheckout(pack.id)} className={`relative text-left rounded-2xl border p-4 transition-all hover:-translate-y-0.5 disabled:opacity-60 ${pack.featured ? `shadow-lg ${featuredTone}` : "border-white/10 bg-white/[0.025] hover:bg-white/[0.06]"}`}>
            {pack.featured && <span className={`absolute -top-2.5 left-4 rounded-full px-2.5 py-1 text-[9px] font-black uppercase tracking-wider text-slate-950 ${popularTone}`}>Popular</span>}
            <div className="flex items-center gap-2"><Icon className={`w-4 h-4 ${iconColor}`} /><span className="text-[10px] font-bold uppercase tracking-widest text-slate-400">{isCredits ? "Credit pack" : "Gem pack"}</span></div>
            <p className="mt-3 text-3xl font-black text-white tabular-nums">{pack.units}</p>
            <p className="mt-1 text-xs text-slate-500">{pack.detail}</p>
            <div className={`mt-5 flex items-center justify-between rounded-xl px-3 py-2.5 text-sm font-black ${priceTone}`}>{pack.price}{loading === pack.id ? <Loader2 className="w-4 h-4 animate-spin" /> : <ArrowUpRight className="w-4 h-4" />}</div>
          </button>
        ))}
      </div>
    </section>
  );
}

export default function CurrencyStoreView() {
  const { playerProfile } = useGame();
  const [loading, setLoading] = useState<PackageId | null>(null);
  const [error, setError] = useState("");
  const startCheckout = async (packageId: PackageId) => {
    setLoading(packageId); setError("");
    try {
      const response = await fetch("/api/payments/checkout", { method: "POST", headers: { "content-type": "application/json" }, credentials: "same-origin", body: JSON.stringify({ packageId }) });
      const data = await response.json();
      if (!response.ok || !data.url) throw new Error(data.error || "Checkout could not be started.");
      window.location.assign(data.url);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Checkout could not be started.");
      setLoading(null);
    }
  };
  return (
    <div className="max-w-5xl mx-auto py-5 sm:py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
        <div><p className="text-[10px] font-mono font-bold tracking-[.28em] text-cyan-300 uppercase">Driver Wallet</p><h1 className="mt-2 text-3xl sm:text-4xl font-black tracking-tight text-white">Currency Store</h1><p className="mt-2 text-sm text-slate-400 max-w-xl">Choose a credit or gem package to top up your wallet. Your balance updates after payment is confirmed.</p></div>
        <div className="inline-flex items-center gap-2 self-start rounded-xl border border-emerald-400/20 bg-emerald-400/5 px-3 py-2 text-[10px] font-semibold text-emerald-300"><ShieldCheck className="w-4 h-4" /> Secure one-time checkout</div>
      </div>
      <div className="grid sm:grid-cols-2 gap-3">
        <div className="rounded-2xl border border-amber-400/20 bg-amber-400/[0.04] p-4 flex items-center gap-3"><Coins className="w-6 h-6 text-amber-300" /><div><p className="text-xs text-slate-400">Credits available</p><p className="text-xl font-black text-white tabular-nums">{(playerProfile.credits ?? 0).toLocaleString()}</p></div></div>
        <div className="rounded-2xl border border-purple-400/20 bg-purple-400/[0.04] p-4 flex items-center gap-3"><Gem className="w-6 h-6 text-purple-300" /><div><p className="text-xs text-slate-400">Gems available</p><p className="text-xl font-black text-white tabular-nums">{(playerProfile.crystalBalance ?? 0).toLocaleString()}</p></div></div>
      </div>
      <CurrencySection currency="credits" balance={playerProfile.credits ?? 0} onCheckout={startCheckout} loading={loading} />
      <CurrencySection currency="gems" balance={playerProfile.crystalBalance ?? 0} onCheckout={startCheckout} loading={loading} />
      {error && <p role="alert" className="rounded-xl border border-red-400/30 bg-red-500/10 p-3 text-sm text-red-200">{error}</p>}
      <div className="flex items-start gap-3 rounded-2xl border border-white/10 bg-white/[0.02] p-4"><CheckCircle2 className="w-4 h-4 mt-0.5 text-cyan-300 shrink-0" /><p className="text-[11px] leading-relaxed text-slate-500">All packages are one-time digital currency purchases. Credits and gems are added after Stripe confirms payment. No subscriptions or randomized rewards. Fuel is earned through races and missions and is not sold here.</p></div>
    </div>
  );
}
