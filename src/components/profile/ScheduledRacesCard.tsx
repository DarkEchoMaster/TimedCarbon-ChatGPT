/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useMemo, useState } from "react";
import { CalendarClock, Play, Car, ChevronRight, Trophy, Clock, Eye } from "lucide-react";
import { useGame } from "../../context/GameContext";
import {
  TRACK_NAMES_BY_ID,
  computeMintedFleetScheduleStats,
  calculateRacePoolSplit,
  injectPlayerIntoRoster
} from "../../utils/raceSchedule";
import Vehicle3DThumbnail from "../track/Vehicle3DThumbnail";
import { TrackRaceEvent } from "../../types";
import MobileTabDropdown from "../ui/MobileTabDropdown";

export default function ScheduledRacesCard() {
  const {
    vehicles,
    playerProfile,
    dailyRaceSchedule,
    setSelectedVehicleId,
    startRacing,
    setActiveTab
  } = useGame();

  const [filterCarId, setFilterCarId] = useState<string>("ALL");
  const [statusFilter, setStatusFilter] = useState<"all" | "live">("all");

  const ownedCars = useMemo(() => {
    const playerCars = vehicles.filter((v) => v.owner === "Player");
    return playerCars.length > 0 ? playerCars : vehicles.slice(0, 4);
  }, [vehicles]);

  const fleetStats = useMemo(
    () => computeMintedFleetScheduleStats(dailyRaceSchedule, vehicles),
    [dailyRaceSchedule, vehicles]
  );

  const scheduledHeats = useMemo(() => {
    const ownedIds = new Set(ownedCars.map((c) => c.id));
    return dailyRaceSchedule
      .map((ev) => {
        const matchedRoster = ev.roster.filter(
          (r) =>
            r.isPlayer ||
            r.isPlayerOwned ||
            (r.vehicleId && ownedIds.has(r.vehicleId))
        );
        const primaryMatch = matchedRoster[0];
        const assignedCar =
          ownedCars.find(
            (c) =>
              c.id === primaryMatch?.vehicleId ||
              (primaryMatch?.tokenId && c.tokenId === primaryMatch.tokenId)
          ) || primaryMatch?.vehicle;

        return {
          event: ev,
          assignedCar: assignedCar && "id" in assignedCar ? (assignedCar as (typeof ownedCars)[number]) : undefined
        };
      })
      .filter((item) => item.assignedCar !== undefined);
  }, [dailyRaceSchedule, ownedCars]);

  const carScheduleCounts = useMemo(() => {
    const counts = new Map<string, number>();
    ownedCars.forEach((c) => {
      counts.set(c.id, fleetStats.heatsByVehicleId[c.id]?.length || 0);
    });
    return counts;
  }, [ownedCars, fleetStats]);

  const filteredHeats = useMemo(() => {
    return scheduledHeats.filter((item) => {
      if (filterCarId !== "ALL") {
        const hasFilteredCar = item.event.roster.some(
          (r) => r.vehicleId === filterCarId || (r.tokenId && `#${r.tokenId}` === filterCarId)
        );
        if (!hasFilteredCar) return false;
      }
      if (statusFilter === "live" && item.event.status !== "live") return false;
      return true;
    });
  }, [scheduledHeats, filterCarId, statusFilter]);

  const handleLaunchHeat = (item: (typeof scheduledHeats)[number], spectate: boolean) => {
    const ev = item.event;
    if (item.assignedCar) {
      setSelectedVehicleId(item.assignedCar.id);
    }

    const finalEvent: TrackRaceEvent =
      !spectate && item.assignedCar
        ? {
            ...ev,
            roster: injectPlayerIntoRoster(
              ev.roster,
              item.assignedCar,
              playerProfile.username || "You",
              []
            )
          }
        : ev;

    startRacing({
      mode: "3d-grandprix",
      trackId: ev.trackId,
      directLaunch: true,
      spectateMode: spectate,
      raceEvent: finalEvent
    });
  };

  return (
    <div className="bg-glass rounded-2xl p-5 space-y-4 border border-white/10" id="profile-daily-race-schedule">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/10 pb-3">
        <div>
          <h3 className="text-sm font-black text-white uppercase tracking-wider flex items-center gap-2">
            <CalendarClock className="w-4 h-4 text-cyan-400" />
            <span>Daily Race Dispatch</span>
          </h3>
          <p className="text-xs text-slate-400 mt-0.5 tabular-nums">
            Every minted car runs {fleetStats.minRacesPerCar}+ heats daily · 90% of wagered CR &amp; Crystals splits across racers
          </p>
        </div>

        <div className="md:hidden w-full">
          <MobileTabDropdown
            id="mobile-scheduled-status-select"
            label="Dispatch Window"
            ariaLabel="Filter scheduled heats by window"
            value={statusFilter}
            onChange={(val) => setStatusFilter(val as "all" | "live")}
            accent={statusFilter === "live" ? "purple" : "cyan"}
            options={[
              { value: "all", label: `All Today (${scheduledHeats.length})` },
              { value: "live", label: "Live Now" }
            ]}
          />
        </div>

        <div className="hidden md:flex items-center gap-1.5 font-mono text-xs shrink-0">
          <button
            type="button"
            onClick={() => setStatusFilter("all")}
            className={`px-3 py-1 rounded-lg font-bold cursor-pointer transition-colors whitespace-nowrap ${
              statusFilter === "all"
                ? "bg-cyan-500 text-black"
                : "bg-white/5 text-slate-400 hover:text-white"
            }`}
          >
            Today ({scheduledHeats.length})
          </button>
          <button
            type="button"
            onClick={() => setStatusFilter("live")}
            className={`px-3 py-1 rounded-lg font-bold cursor-pointer transition-colors whitespace-nowrap ${
              statusFilter === "live"
                ? "bg-purple-600 text-white"
                : "bg-white/5 text-slate-400 hover:text-white"
            }`}
          >
            Live
          </button>
        </div>
      </div>

      {/* Vehicle Filter */}
      <div className="md:hidden">
        <MobileTabDropdown
          id="mobile-scheduled-car-select"
          label="Assigned Garage Vehicle"
          ariaLabel="Filter scheduled races by garage vehicle"
          value={filterCarId}
          onChange={(val) => setFilterCarId(val)}
          accent="purple"
          options={[
            { value: "ALL", label: `All Owned (${ownedCars.length})` },
            ...ownedCars.map((car) => ({
              value: car.id,
              label: `#${car.tokenId} ${car.model} (${carScheduleCounts.get(car.id) || 0}x)`
            }))
          ]}
        />
      </div>

      <div className="hidden md:flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none text-xs font-mono">
        <button
          type="button"
          onClick={() => setFilterCarId("ALL")}
          className={`shrink-0 px-3 py-1.5 rounded-lg border font-bold transition-colors cursor-pointer flex items-center gap-1.5 whitespace-nowrap ${
            filterCarId === "ALL"
              ? "bg-cyan-500/20 border-cyan-400 text-cyan-200"
              : "bg-black/40 border-white/10 text-slate-400 hover:text-white"
          }`}
        >
          <Car className="w-3.5 h-3.5" />
          <span>All ({ownedCars.length})</span>
        </button>

        {ownedCars.map((car) => {
          const count = carScheduleCounts.get(car.id) || 0;
          const isSelected = filterCarId === car.id;
          return (
            <button
              key={car.id}
              type="button"
              onClick={() => setFilterCarId(isSelected ? "ALL" : car.id)}
              className={`shrink-0 px-3 py-1.5 rounded-lg border transition-colors cursor-pointer flex items-center gap-2 whitespace-nowrap ${
                isSelected
                  ? "bg-purple-600/25 border-purple-400 text-white"
                  : "bg-black/40 border-white/10 text-slate-300 hover:border-white/25"
              }`}
            >
              <span
                className="w-2 h-2 rounded-full shrink-0"
                style={{ backgroundColor: car.cosmetics?.paintColor || "#00f0ff" }}
              />
              <span className="font-bold truncate max-w-[130px]">
                #{car.tokenId} {car.model}
              </span>
              <span className="text-slate-400 tabular-nums">{count}x</span>
            </button>
          );
        })}
      </div>

      {/* Scheduled Race Heats */}
      <div className="divide-y divide-white/5 max-h-[380px] overflow-y-auto pr-1">
        {filteredHeats.map((item) => {
          const ev = item.event;
          const car = item.assignedCar;
          if (!car) return null;

          const tName = TRACK_NAMES_BY_ID[ev.trackId] || ev.trackId;
          const split = calculateRacePoolSplit(ev.poolCredits, ev.poolCrystals || 0, ev.roster.length);
          const isLive = ev.status === "live";

          return (
            <div
              key={ev.id}
              className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div className="flex items-center gap-3 min-w-0 flex-1">
                <div className="w-24 h-14 rounded-lg bg-black/60 border border-white/10 shrink-0 overflow-hidden">
                  <Vehicle3DThumbnail vehicle={car} width={200} height={116} className="w-full h-full" />
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 text-xs">
                    <span className="font-black text-white truncate">{ev.title}</span>
                    <span className={`text-[10px] font-mono font-bold uppercase ${isLive ? "text-emerald-400" : "text-cyan-400"}`}>
                      {isLive ? "Live" : ev.scheduledTimeLabel || "Scheduled"}
                    </span>
                  </div>

                  <div className="text-[11px] font-mono text-slate-400 truncate mt-0.5 tabular-nums">
                    {tName} · {ev.totalLaps} Laps · <Clock className="w-3 h-3 inline -mt-0.5" /> {ev.scheduledTimeLabel || "Now"}
                  </div>

                  <div className="text-[11px] font-mono text-slate-300 truncate mt-0.5 tabular-nums">
                    {car.manufacturer} {car.model} #{car.tokenId} · Class {car.class} · {car.totalCPR} CPR
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between sm:justify-end gap-2.5 shrink-0">
                <div className="text-left sm:text-right font-mono tabular-nums mr-1">
                  <div className="text-xs font-bold text-amber-300 flex items-center sm:justify-end gap-1">
                    <Trophy className="w-3 h-3" /> {split.racerSplitCr.toLocaleString()} CR
                  </div>
                  <div className="text-[10px] text-cyan-300">
                    +{Math.round(split.racerSplitCrystals).toLocaleString()} CRYS (90%)
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => handleLaunchHeat(item, true)}
                  className="px-3 py-1.5 rounded-lg text-xs font-bold bg-white/5 hover:bg-purple-600/30 text-slate-200 border border-white/10 flex items-center gap-1 cursor-pointer whitespace-nowrap"
                >
                  <Eye className="w-3.5 h-3.5" /> Watch
                </button>

                <button
                  type="button"
                  onClick={() => handleLaunchHeat(item, false)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-black flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap ${
                    isLive
                      ? "bg-emerald-500 hover:bg-emerald-400 text-black"
                      : "bg-cyan-500 hover:bg-cyan-400 text-black"
                  }`}
                >
                  <Play className="w-3 h-3 fill-current" />
                  <span>{isLive ? "Join" : "Enter"}</span>
                </button>
              </div>
            </div>
          );
        })}

        {filteredHeats.length === 0 && (
          <div className="py-6 text-center text-xs font-mono text-slate-400">
            No scheduled races match this filter.{" "}
            <button
              type="button"
              onClick={() => {
                setFilterCarId("ALL");
                setStatusFilter("all");
              }}
              className="text-cyan-400 hover:underline font-bold cursor-pointer"
            >
              Reset
            </button>
          </div>
        )}
      </div>

      <div className="flex items-center justify-between pt-2 border-t border-white/10 text-xs font-mono text-slate-400">
        <span>10% Bank · 90% Racers Split</span>
        <button
          type="button"
          onClick={() => setActiveTab("race")}
          className="text-cyan-400 hover:text-cyan-300 font-bold flex items-center gap-1 cursor-pointer"
        >
          <span>Full Track Lobby</span>
          <ChevronRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}
