/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * BettingHistoryTable Component
 * Displays current active bets, pending race payouts, and settled past wagers
 * inside TrackSimulatorView in a clean tabular ledger.
 */

import React, { useMemo, useState } from "react";
import {
  Ticket,
  Clock,
  CheckCircle2,
  XCircle,
  Search,
  Eye,
  SlidersHorizontal
} from "lucide-react";
import { useGame } from "../../context/GameContext";
import { RaceBet } from "../../types";
import MobileTabDropdown from "../ui/MobileTabDropdown";

interface BettingHistoryTableProps {
  onWatchActiveBetRace?: (bet: RaceBet) => void;
}

type StatusFilter = "all" | "active" | "settled";
type CurrencyFilter = "ALL" | "CR" | "CRYSTALS" | "FUEL";

export default function BettingHistoryTable({ onWatchActiveBetRace }: BettingHistoryTableProps) {
  const { activeBets, settledBets } = useGame();

  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [currencyFilter, setCurrencyFilter] = useState<CurrencyFilter>("ALL");
  const [searchQuery, setSearchQuery] = useState("");

  const allBets = useMemo(() => {
    return [...activeBets, ...settledBets];
  }, [activeBets, settledBets]);

  const filteredBets = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allBets.filter((bet) => {
      if (statusFilter === "active" && bet.status !== "active") return false;
      if (statusFilter === "settled" && bet.status !== "settled") return false;
      if (currencyFilter !== "ALL" && bet.currency !== currencyFilter) return false;

      if (q) {
        const hay = `${bet.racerDriver} ${bet.vehicleOwner || ""} #${bet.vehicleTokenId || ""} ${bet.trackName} ${bet.raceId} ${bet.id}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [allBets, statusFilter, currencyFilter, searchQuery]);

  const metrics = useMemo(() => {
    const activeCrStaked = activeBets
      .filter((b) => b.currency === "CR")
      .reduce((sum, b) => sum + b.amount, 0);
    const activeCrystalsStaked = Math.round(
      activeBets
        .filter((b) => b.currency === "CRYSTALS")
        .reduce((sum, b) => sum + b.amount, 0)
    );
    const activeFuelStaked = activeBets
      .filter((b) => b.currency === "FUEL")
      .reduce((sum, b) => sum + b.amount, 0);

    const pendingPayoutCr = activeBets
      .filter((b) => b.currency === "CR")
      .reduce((sum, b) => sum + b.potentialPayout, 0);
    const pendingPayoutCrystals = Math.round(
      activeBets
        .filter((b) => b.currency === "CRYSTALS")
        .reduce((sum, b) => sum + b.potentialPayout, 0)
    );
    const pendingPayoutFuel = activeBets
      .filter((b) => b.currency === "FUEL")
      .reduce((sum, b) => sum + b.potentialPayout, 0);

    const settledWonCount = settledBets.filter((b) => (b.payoutAmount || 0) > 0).length;
    const winRatePct =
      settledBets.length > 0 ? Math.round((settledWonCount / settledBets.length) * 100) : 0;

    const settledReturnedCr = settledBets
      .filter((b) => b.currency === "CR")
      .reduce((sum, b) => sum + (b.payoutAmount || 0), 0);
    const settledStakedCr = settledBets
      .filter((b) => b.currency === "CR")
      .reduce((sum, b) => sum + b.amount, 0);

    const settledReturnedCrystals = Math.round(
      settledBets
        .filter((b) => b.currency === "CRYSTALS")
        .reduce((sum, b) => sum + (b.payoutAmount || 0), 0)
    );
    const settledStakedCrystals = Math.round(
      settledBets
        .filter((b) => b.currency === "CRYSTALS")
        .reduce((sum, b) => sum + b.amount, 0)
    );

    const settledReturnedFuel = settledBets
      .filter((b) => b.currency === "FUEL")
      .reduce((sum, b) => sum + (b.payoutAmount || 0), 0);
    const settledStakedFuel = settledBets
      .filter((b) => b.currency === "FUEL")
      .reduce((sum, b) => sum + b.amount, 0);

    return {
      activeCrStaked,
      activeCrystalsStaked,
      activeFuelStaked,
      pendingPayoutCr,
      pendingPayoutCrystals,
      pendingPayoutFuel,
      settledWonCount,
      winRatePct,
      settledReturnedCr,
      netCr: settledReturnedCr - settledStakedCr,
      settledReturnedCrystals,
      netCrystals: settledReturnedCrystals - settledStakedCrystals,
      settledReturnedFuel,
      netFuel: settledReturnedFuel - settledStakedFuel
    };
  }, [activeBets, settledBets]);

  return (
    <section
      id="track-betting-history"
      className="bg-glass border border-white/10 rounded-2xl p-5 space-y-4 select-none"
    >
      {/* Header Row */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-white/10 pb-3.5">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <h2 className="text-base font-black italic text-white uppercase tracking-wider">
              Racebook Ledger &amp; Betting History
            </h2>
            {activeBets.length > 0 && (
              <>
                <span className="text-slate-600">·</span>
                <span className="text-amber-300 text-xs font-mono font-bold tabular-nums">
                  {activeBets.length} Pending Settlement
                </span>
              </>
            )}
          </div>
          <p className="text-xs text-slate-400 mt-0.5">
            Track active wagers, pending finish-line payouts, and settled historical returns.
          </p>
        </div>

        {/* Status Filter */}
        <div className="w-full lg:w-auto">
          <div className="md:hidden">
            <MobileTabDropdown
              id="mobile-betting-status-select"
              label="Wager Status"
              ariaLabel="Filter betting history by status"
              value={statusFilter}
              onChange={(val) => setStatusFilter(val as StatusFilter)}
              accent={statusFilter === "active" ? "amber" : statusFilter === "settled" ? "purple" : "cyan"}
              options={[
                { value: "all", label: `All Wagers (${allBets.length})` },
                { value: "active", label: `Active & Pending (${activeBets.length})` },
                { value: "settled", label: `Past Wagers (${settledBets.length})` }
              ]}
            />
          </div>

          <div className="hidden md:flex items-center gap-1 bg-black/50 border border-white/10 p-1 rounded-xl font-mono text-xs">
            <button
              type="button"
              onClick={() => setStatusFilter("all")}
              className={`px-3 py-1.5 rounded-lg font-bold transition-colors whitespace-nowrap cursor-pointer ${
                statusFilter === "all"
                  ? "bg-cyan-500 text-black"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              All ({allBets.length})
            </button>
            <button
              type="button"
              onClick={() => setStatusFilter("active")}
              className={`px-3 py-1.5 rounded-lg font-bold transition-colors whitespace-nowrap cursor-pointer ${
                statusFilter === "active"
                  ? "bg-amber-400 text-black"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              Active ({activeBets.length})
            </button>
            <button
              type="button"
              onClick={() => setStatusFilter("settled")}
              className={`px-3 py-1.5 rounded-lg font-bold transition-colors whitespace-nowrap cursor-pointer ${
                statusFilter === "settled"
                  ? "bg-purple-600 text-white"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              Settled ({settledBets.length})
            </button>
          </div>
        </div>
      </div>

      {/* Flat Summary Metrics Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 py-2 border-b border-white/10 font-mono">
        <div>
          <div className="text-[10px] text-slate-400 uppercase">Active Wagers</div>
          <div className="text-lg font-black text-white tabular-nums mt-0.5">
            {activeBets.length} <span className="text-xs font-normal text-slate-400">Tickets</span>
          </div>
          <div className="text-[11px] text-slate-400 tabular-nums truncate">
            {metrics.activeCrStaked.toLocaleString()} CR · {metrics.activeCrystalsStaked.toLocaleString()} CRYS
          </div>
        </div>

        <div>
          <div className="text-[10px] text-amber-300 uppercase">Pending Payouts</div>
          <div className="text-lg font-black text-amber-300 tabular-nums mt-0.5">
            {metrics.pendingPayoutCr.toLocaleString()} CR
            {metrics.pendingPayoutCrystals > 0 && (
              <span className="text-xs text-cyan-300 ml-1.5">· {metrics.pendingPayoutCrystals.toLocaleString()} CRYS</span>
            )}
          </div>
          <div className="text-[11px] text-slate-400 tabular-nums truncate">
            +{metrics.pendingPayoutFuel.toLocaleString()} FUEL max at P1
          </div>
        </div>

        <div>
          <div className="text-[10px] text-slate-400 uppercase">Settled Win Rate</div>
          <div className="text-lg font-black text-white tabular-nums mt-0.5">
            {metrics.winRatePct}%{" "}
            <span className="text-xs font-normal text-slate-400">({settledBets.length} races)</span>
          </div>
          <div className="text-[11px] text-slate-400 tabular-nums">
            {metrics.settledWonCount} winning tickets
          </div>
        </div>

        <div>
          <div className="text-[10px] text-emerald-300 uppercase">Settled Returns</div>
          <div className="text-lg font-black text-emerald-300 tabular-nums mt-0.5">
            {metrics.settledReturnedCr.toLocaleString()} CR
            {metrics.settledReturnedCrystals > 0 && (
              <span className="text-xs text-cyan-300 ml-1.5">· +{metrics.settledReturnedCrystals.toLocaleString()} CRYS</span>
            )}
          </div>
          <div className="text-[11px] tabular-nums">
            <span className={metrics.netCr >= 0 ? "text-emerald-400 font-bold" : "text-rose-400 font-bold"}>
              Net {metrics.netCr >= 0 ? `+${metrics.netCr.toLocaleString()}` : metrics.netCr.toLocaleString()} CR
            </span>
            {metrics.settledReturnedFuel > 0 && (
              <span className="text-purple-300"> · +{metrics.settledReturnedFuel.toLocaleString()} FUEL</span>
            )}
          </div>
        </div>
      </div>

      {/* Search & Currency Filter Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
        <div className="relative flex-1 max-w-sm">
          <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Filter by driver, owner, #token, circuit..."
            className="w-full bg-black/50 border border-white/10 focus:border-cyan-400 rounded-xl pl-8 pr-3 py-2 text-xs font-mono text-white placeholder:text-slate-500 focus:outline-none"
          />
        </div>

        <div className="md:hidden w-full">
          <MobileTabDropdown
            id="mobile-betting-currency-select"
            label="Currency"
            ariaLabel="Filter wagers by currency"
            value={currencyFilter}
            onChange={(val) => setCurrencyFilter(val as CurrencyFilter)}
            accent={currencyFilter === "CR" ? "amber" : currencyFilter === "FUEL" ? "purple" : "cyan"}
            options={[
              { value: "ALL", label: "ALL CURRENCIES" },
              { value: "CR", label: "CR CREDITS" },
              { value: "CRYSTALS", label: "CRYSTAL GEMS" },
              { value: "FUEL", label: "FUEL TOKENS" }
            ]}
          />
        </div>

        <div className="hidden md:flex items-center gap-2 font-mono text-xs">
          <span className="text-slate-400 flex items-center gap-1">
            <SlidersHorizontal className="w-3.5 h-3.5" /> Currency
          </span>
          <div className="flex items-center gap-1 bg-black/50 border border-white/10 p-1 rounded-lg">
            {(["ALL", "CR", "CRYSTALS", "FUEL"] as CurrencyFilter[]).map((cur) => (
              <button
                key={cur}
                type="button"
                onClick={() => setCurrencyFilter(cur)}
                className={`px-2.5 py-1 rounded font-bold cursor-pointer transition-colors whitespace-nowrap ${
                  currencyFilter === cur
                    ? cur === "CR"
                      ? "bg-amber-400 text-black"
                      : cur === "CRYSTALS"
                      ? "bg-cyan-400 text-black"
                      : cur === "FUEL"
                      ? "bg-purple-500 text-white"
                      : "bg-white text-black"
                    : "text-slate-400 hover:text-white"
                }`}
              >
                {cur}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Ledger Table */}
      <div className="rounded-xl border border-white/10 bg-black/45 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse font-mono text-xs min-w-[760px]">
            <thead>
              <tr className="border-b border-white/10 bg-black/60 text-[11px] uppercase tracking-wider text-slate-400">
                <th className="py-2.5 px-3.5 font-bold">Time · Ticket</th>
                <th className="py-2.5 px-3.5 font-bold">Circuit &amp; Heat</th>
                <th className="py-2.5 px-3.5 font-bold">Racer &amp; Odds</th>
                <th className="py-2.5 px-3.5 font-bold text-right">Wager</th>
                <th className="py-2.5 px-3.5 font-bold text-right">Payout</th>
                <th className="py-2.5 px-3.5 font-bold">Status</th>
                <th className="py-2.5 px-3.5 font-bold text-right">Broadcast</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {filteredBets.map((bet) => {
                const isActive = bet.status === "active";
                const paidAmount = bet.payoutAmount || 0;
                const isPaid = !isActive && paidAmount > 0;
                const netReturn = paidAmount - bet.amount;

                return (
                  <tr
                    key={bet.id}
                    className={`transition-colors ${
                      isActive ? "bg-cyan-950/15 hover:bg-cyan-950/25" : "hover:bg-white/[0.03]"
                    }`}
                  >
                    <td className="py-2.5 px-3.5 whitespace-nowrap tabular-nums">
                      <div className="text-white font-bold">{bet.timestamp}</div>
                      <div className="text-[10px] text-slate-500">#{bet.id.slice(-8)}</div>
                    </td>

                    <td className="py-2.5 px-3.5 max-w-[200px]">
                      <div className="text-cyan-300 font-bold truncate">{bet.trackName}</div>
                      <div className="text-[10px] text-slate-400 truncate uppercase">{bet.raceId}</div>
                    </td>

                    <td className="py-2.5 px-3.5 whitespace-nowrap">
                      <div className="flex items-center gap-2">
                        <span
                          className="w-2.5 h-2.5 rounded-full shrink-0"
                          style={{ backgroundColor: bet.racerColor || "#00f0ff" }}
                        />
                        <div>
                          <div className="flex items-center gap-1.5 tabular-nums">
                            <span className="text-white font-bold">{bet.racerDriver}</span>
                            {bet.vehicleTokenId && (
                              <span className="text-[11px] text-slate-400">#{bet.vehicleTokenId}</span>
                            )}
                            <span className="text-slate-600">·</span>
                            <span className="text-cyan-300 font-black">{bet.odds.toFixed(2)}x</span>
                          </div>
                          {bet.vehicleOwner && (
                            <div className="text-[10px] text-slate-400">Owner: {bet.vehicleOwner}</div>
                          )}
                        </div>
                      </div>
                    </td>

                    <td className="py-2.5 px-3.5 text-right whitespace-nowrap tabular-nums">
                      <span
                        className={`font-black ${
                          bet.currency === "CR"
                            ? "text-amber-300"
                            : bet.currency === "CRYSTALS"
                            ? "text-cyan-300"
                            : "text-purple-300"
                        }`}
                      >
                        {Math.round(bet.amount).toLocaleString()} {bet.currency === "CRYSTALS" ? "CRYS" : bet.currency}
                      </span>
                    </td>

                    <td className="py-2.5 px-3.5 text-right whitespace-nowrap tabular-nums">
                      {isActive ? (
                        <div>
                          <div className="text-amber-300 font-black">
                            {Math.round(bet.potentialPayout).toLocaleString()} {bet.currency === "CRYSTALS" ? "CRYS" : bet.currency}
                          </div>
                          <div className="text-[10px] text-slate-400">
                            P2 est.{" "}
                            {Math.max(Math.round(bet.amount * 1.1), Math.round(bet.potentialPayout * 0.55)).toLocaleString()}
                          </div>
                        </div>
                      ) : (
                        <div>
                          <div className={`font-black ${isPaid ? "text-emerald-400" : "text-slate-500"}`}>
                            {isPaid
                              ? `+${Math.round(paidAmount).toLocaleString()} ${bet.currency === "CRYSTALS" ? "CRYS" : bet.currency}`
                              : `0 ${bet.currency === "CRYSTALS" ? "CRYS" : bet.currency}`}
                          </div>
                          <div
                            className={`text-[10px] ${
                              netReturn > 0
                                ? "text-emerald-400/80"
                                : netReturn < 0
                                ? "text-rose-400/80"
                                : "text-slate-400"
                            }`}
                          >
                            {netReturn >= 0
                              ? `+${Math.round(netReturn).toLocaleString()}`
                              : Math.round(netReturn).toLocaleString()}{" "}
                            net
                          </div>
                        </div>
                      )}
                    </td>

                    <td className="py-2.5 px-3.5 whitespace-nowrap">
                      {isActive ? (
                        <span className="inline-flex items-center gap-1.5 text-amber-300 font-bold">
                          <Clock className="w-3.5 h-3.5" />
                          <span>Pending</span>
                        </span>
                      ) : isPaid ? (
                        <span className="inline-flex items-center gap-1.5 text-emerald-300 font-bold tabular-nums">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>P{bet.finalRank || "-"} · Paid</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 text-rose-300 font-bold tabular-nums">
                          <XCircle className="w-3.5 h-3.5" />
                          <span>P{bet.finalRank || "-"} · Unplaced</span>
                        </span>
                      )}
                    </td>

                    <td className="py-2.5 px-3.5 text-right whitespace-nowrap">
                      {isActive && onWatchActiveBetRace ? (
                        <button
                          type="button"
                          onClick={() => onWatchActiveBetRace(bet)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-cyan-500/20 hover:bg-cyan-500 text-cyan-300 hover:text-black text-[11px] font-bold transition-colors cursor-pointer"
                          title="Launch 3D race stream to watch and settle this bet"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>Watch</span>
                        </button>
                      ) : (
                        <span className="text-[11px] text-slate-500">
                          {isActive ? "In Queue" : "Finalized"}
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })}

              {filteredBets.length === 0 && (
                <tr>
                  <td colSpan={7} className="py-8 px-4 text-center">
                    <div className="flex flex-col items-center justify-center gap-1.5 text-slate-400">
                      <Ticket className="w-5 h-5 text-cyan-400/60" />
                      <div className="text-xs font-bold text-slate-300">
                        {allBets.length === 0
                          ? "No wagers recorded yet"
                          : "No wagers match the selected filter"}
                      </div>
                      <p className="text-[11px] text-slate-500 max-w-md">
                        {allBets.length === 0
                          ? "Select a track above, pick a live or upcoming race heat, and lock a wager in Step 3 to track payouts here."
                          : "Try clearing the search input or switching between Active and Settled filters."}
                      </p>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
