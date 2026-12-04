import React, { useCallback, useEffect, useState } from "react";
import { Coins, Gem, ShoppingCart, RefreshCw, ShieldCheck } from "lucide-react";

const BUNDLES = [
  { id: "credits_starter", title: "Starter Credits", amount: "10,000", price: "$1.99", currency: "credits" },
  { id: "credits_racer", title: "Racer Credits", amount: "30,000", price: "$4.99", currency: "credits", popular: true },
  { id: "credits_elite", title: "Elite Credits", amount: "75,000", price: "$9.99", currency: "credits" },
  { id: "gems_starter", title: "Starter Gems", amount: "250", price: "$1.99", currency: "gems" },
  { id: "gems_racer", title: "Racer Gems", amount: "700", price: "$4.99", currency: "gems", popular: true },
  { id: "gems_elite", title: "Elite Gems", amount: "1,600", price: "$9.99", currency: "gems" }
];

export default function CurrencyStore() {
  const [wallet, setWallet] = useState({ credits: 0, gems: 0 });
  const [loading, setLoading] = useState(false);
  const [activeBundle, setActiveBundle] = useState<string | null>(null);
  const [notice, setNotice] = useState("");

  const refreshWallet = useCallback(async () => {
    setLoading(true);
    try {
      const response = await fetch("/api/store/wallet", { credentials: "same-origin", cache: "no-store" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Wallet could not be loaded.");
      setWallet({ credits: Number(data.credits || 0), gems: Number(data.gems || 0) });
      window.dispatchEvent(new Event("timedcarbon-wallet-refresh"));
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Wallet could not be loaded.");
    } finally { setLoading(false); }
  }, []);

  useEffect(() => {
    refreshWallet();
    const query = new URLSearchParams(window.location.search);
    if (query.get("checkout") === "success") {
      setNotice("Payment submitted. Your balance updates after Stripe confirms the order.");
      let attempts = 0;
      const poll = window.setInterval(() => {
        attempts += 1;
        refreshWallet();
        if (attempts >= 10) window.clearInterval(poll);
      }, 3000);
      return () => window.clearInterval(poll);
    }
    if (query.get("checkout") === "cancelled") setNotice("Checkout was cancelled. No payment was made.");
  }, [refreshWallet]);

  const buy = async (bundleId: string) => {
    setActiveBundle(bundleId);
    setNotice("");
    try {
      const response = await fetch("/api/store/checkout", {
        method: "POST", credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ bundleId })
      });
      const data = await response.json();
      if (!response.ok || !data.url) throw new Error(data.error || "Unable to open checkout.");
      window.location.assign(data.url);
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Unable to open checkout.");
      setActiveBundle(null);
    }
  };

  return (
    <section className="rounded-2xl border border-cyan-500/25 bg-[#070b18]/95 p-5 sm:p-6 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div><div className="text-[10px] font-mono tracking-[.25em] text-cyan-300 font-black">PIT LANE STORE</div><h2 className="text-xl font-black italic uppercase text-white mt-1">Currency Vault</h2><p className="text-xs text-slate-400 mt-1">Secure checkout powered by Stripe. Purchases are credited after payment confirmation.</p></div>
        <button type="button" onClick={refreshWallet} disabled={loading} className="min-h-10 px-3 rounded-xl border border-white/10 bg-white/5 text-xs font-mono text-slate-300 flex items-center gap-2 disabled:opacity-50"><RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} /> Refresh wallet</button>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-xl border border-amber-400/20 bg-amber-400/5 p-3 flex items-center gap-3"><Coins className="w-5 h-5 text-amber-300" /><div><div className="text-[9px] uppercase font-mono text-slate-400">Purchased credits</div><div className="text-lg font-black text-white tabular-nums">{wallet.credits.toLocaleString()}</div></div></div>
        <div className="rounded-xl border border-purple-400/20 bg-purple-400/5 p-3 flex items-center gap-3"><Gem className="w-5 h-5 text-purple-300" /><div><div className="text-[9px] uppercase font-mono text-slate-400">Purchased gems</div><div className="text-lg font-black text-white tabular-nums">{wallet.gems.toLocaleString()}</div></div></div>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3">
        {BUNDLES.map(bundle => <div key={bundle.id} className="relative rounded-xl border border-white/10 bg-black/30 p-4 space-y-3">
          {bundle.popular && <span className="absolute top-3 right-3 text-[8px] font-mono font-black tracking-wider text-cyan-300">POPULAR</span>}
          <div className="flex items-center gap-2">{bundle.currency === "credits" ? <Coins className="w-4 h-4 text-amber-300" /> : <Gem className="w-4 h-4 text-purple-300" />}<span className="text-xs font-bold text-slate-300">{bundle.title}</span></div>
          <div className="text-2xl font-black text-white">{bundle.amount}<span className="text-xs text-slate-500 ml-1">{bundle.currency}</span></div>
          <button type="button" onClick={() => buy(bundle.id)} disabled={!!activeBundle} className="w-full min-h-10 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-black text-xs font-black flex items-center justify-center gap-2 disabled:opacity-50"><ShoppingCart className="w-3.5 h-3.5" />{activeBundle === bundle.id ? "OPENING CHECKOUT…" : `BUY · ${bundle.price}`}</button>
        </div>)}
      </div>
      {notice && <p role="status" className="text-xs text-cyan-200 bg-cyan-950/40 border border-cyan-500/20 rounded-lg p-3">{notice}</p>}
      <div className="flex items-center gap-2 text-[10px] text-slate-500"><ShieldCheck className="w-3.5 h-3.5 text-emerald-400" /> Card details are handled by Stripe and never stored by TimedCarbon.</div>
    </section>
  );
}
