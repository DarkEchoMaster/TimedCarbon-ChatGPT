/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Minted Fleet Race Schedule, Ownership Betting & Pool Split Engine
 * - Schedules ALL currently minted vehicles for at least 2 races per day
 * - Supports live watching (spectate mode) and betting on vehicle owners in CR & Crystals
 * - Enforces Timed Carbon's 10% Bank / 90% Participating Racers split across all 10 entries
 */

import { RaceRacerLineupItem, TrackRaceEvent, Vehicle } from "../types";

export const TRACK_NAMES_BY_ID: Record<string, string> = {
  "neo-shinjuku": "Neo Shinjuku Street GP",
  "cyber-ring": "Cyber-Ring Super Speedway",
  "akina-drift": "Akina Midnight Touge Pass",
  "metro-drag": "Metro Underground 1-Mile Strip",
  "outlaw-highway": "Midnight Outlaw Expressway"
};

export const TRACK_IDS_ORDERED = [
  "neo-shinjuku",
  "cyber-ring",
  "akina-drift",
  "metro-drag",
  "outlaw-highway"
] as const;

// Placement weights across all 10 participating racers — sums strictly to 1.00 (100% of the 90% racer pool)
export const RACER_PARTICIPATION_WEIGHTS = [
  0.24,  // P1
  0.18,  // P2
  0.14,  // P3
  0.11,  // P4
  0.09,  // P5
  0.07,  // P6
  0.06,  // P7
  0.045, // P8
  0.035, // P9
  0.03   // P10
];

export interface PoolSplitBreakdown {
  totalCr: number;
  totalCrystals: number;
  bankCutCr: number;
  bankCutCrystals: number;
  racerSplitCr: number;
  racerSplitCrystals: number;
  perRank: Array<{
    rank: number;
    weightPct: number;
    credits: number;
    crystals: number;
  }>;
}

export function calculateRacePoolSplit(totalCr: number, totalCrystals: number, fieldSize = 10): PoolSplitBreakdown {
  const safeCr = Math.max(0, Math.round(totalCr));
  const safeCrystals = Math.max(0, Math.round(totalCrystals));

  const bankCutCr = Math.round(safeCr * 0.1);
  const bankCutCrystals = Math.round(safeCrystals * 0.1);

  const racerSplitCr = Math.max(0, safeCr - bankCutCr);
  const racerSplitCrystals = Math.max(0, safeCrystals - bankCutCrystals);

  const count = Math.max(1, Math.min(RACER_PARTICIPATION_WEIGHTS.length, fieldSize));
  const activeWeights = RACER_PARTICIPATION_WEIGHTS.slice(0, count);
  const weightSum = activeWeights.reduce((acc, w) => acc + w, 0) || 1;
  const normalizedWeights = activeWeights.map((w) => w / weightSum);

  let remainingCr = racerSplitCr;
  let remainingCrystals = racerSplitCrystals;

  const perRank = normalizedWeights.map((w, idx) => {
    const isLast = idx === normalizedWeights.length - 1;
    const credits = isLast ? Math.max(0, remainingCr) : Math.round(racerSplitCr * w);
    const crystals = isLast
      ? Math.max(0, remainingCrystals)
      : Math.round(racerSplitCrystals * w);

    remainingCr -= credits;
    remainingCrystals -= crystals;

    return {
      rank: idx + 1,
      weightPct: Number((w * 100).toFixed(1)),
      credits,
      crystals
    };
  });

  return {
    totalCr: safeCr,
    totalCrystals: safeCrystals,
    bankCutCr,
    bankCutCrystals,
    racerSplitCr,
    racerSplitCrystals,
    perRank
  };
}

const SYNDICATE_OWNER_CALLSIGNS = [
  "Kaelen Voss",
  "Nyx Silver",
  "Renjiro Takahashi",
  "Elena Rostova",
  "Drakon-01",
  "A3-Quantum",
  "Malik Zane",
  "Vesper Night",
  "Zero-X",
  "Soren Falk",
  "Kira Vance",
  "Orion Helix",
  "Mako Tanaka",
  "Rhea Kurosawa",
  "Dante Vettori",
  "Sable Moreau"
];

export function formatVehicleOwnerDisplay(owner: string, playerUsername = "You"): string {
  if (!owner || owner === "Player") {
    return `${playerUsername.replace(/\s*\(You\)/i, "")} (You)`;
  }
  if (owner.startsWith("0x") && owner.length > 12) {
    return `Pilot #${owner.slice(-4).toUpperCase()}`;
  }
  return owner;
}

interface ProPilotTemplate {
  id: string;
  driver: string;
  manufacturer: string;
  model: string;
  color: string;
  underglow: string;
  spoiler: string;
  baseCprOffset: number;
  accel: number;
}

const PRO_PILOTS: ProPilotTemplate[] = [
  {
    id: "pilot-nyx",
    driver: "Nyx Silver",
    manufacturer: "Echelon",
    model: "S7 Twin-Turbo",
    color: "#9333ea",
    underglow: "#a855f7",
    spoiler: "Hyper TimeAttack",
    baseCprOffset: 24,
    accel: 1.18
  },
  {
    id: "pilot-drakon",
    driver: "Drakon-01",
    manufacturer: "Caliber",
    model: "Caliber Striker SRT-10",
    color: "#0284c7",
    underglow: "#00f0ff",
    spoiler: "Tailgate Wickerbill Spoiler",
    baseCprOffset: 10,
    accel: 1.22
  },
  {
    id: "pilot-kaelen",
    driver: "Kaelen Voss",
    manufacturer: "Kestrel",
    model: "Kestrel Inferno R",
    color: "#dc2626",
    underglow: "#ef4444",
    spoiler: "Hyper TimeAttack",
    baseCprOffset: 38,
    accel: 1.25
  },
  {
    id: "pilot-renjiro",
    driver: "Renjiro Takahashi",
    manufacturer: "Tetsuo",
    model: "Tetsuo Type-R 4-Rotor",
    color: "#ec4899",
    underglow: "#f43f5e",
    spoiler: "Ducktail",
    baseCprOffset: -12,
    accel: 1.14
  },
  {
    id: "pilot-a3",
    driver: "A3-Quantum Synth",
    manufacturer: "Kyber",
    model: "Tachyon Hyperdrive",
    color: "#f59e0b",
    underglow: "#ffb700",
    spoiler: "GT Wing",
    baseCprOffset: 45,
    accel: 1.28
  },
  {
    id: "pilot-elena",
    driver: "Elena Rostova",
    manufacturer: "Vettori",
    model: "Stradale MK7",
    color: "#10b981",
    underglow: "#39ff14",
    spoiler: "Carbon Blade",
    baseCprOffset: 4,
    accel: 1.16
  },
  {
    id: "pilot-malik",
    driver: "Malik Zane",
    manufacturer: "Hellion",
    model: "Hellion Baja-X Trophy",
    color: "#f97316",
    underglow: "#ff7b00",
    spoiler: "Hellion Baja Chase Rack w/ Angled Spare",
    baseCprOffset: -24,
    accel: 1.3
  },
  {
    id: "pilot-vesper",
    driver: "Vesper Night",
    manufacturer: "Celeris",
    model: "V10 Atelier",
    color: "#64748b",
    underglow: "#ffffff",
    spoiler: "GT Wing",
    baseCprOffset: 16,
    accel: 1.17
  },
  {
    id: "pilot-zerox",
    driver: "Zero-X Prototype",
    manufacturer: "Acheron",
    model: "Blackout GT",
    color: "#38bdf8",
    underglow: "#00f0ff",
    spoiler: "Hyper TimeAttack",
    baseCprOffset: 31,
    accel: 1.24
  },
  {
    id: "pilot-soren",
    driver: "Soren Falk",
    manufacturer: "Vettori",
    model: "Corso V12",
    color: "#22c55e",
    underglow: "#39ff14",
    spoiler: "Carbon Blade",
    baseCprOffset: 18,
    accel: 1.21
  },
  {
    id: "pilot-kira",
    driver: "Kira Vance",
    manufacturer: "Bruckner",
    model: "Weissach GT3 RS",
    color: "#e11d48",
    underglow: "#ff007f",
    spoiler: "GT Wing",
    baseCprOffset: -6,
    accel: 1.15
  },
  {
    id: "pilot-orion",
    driver: "Orion Helix",
    manufacturer: "Vettori",
    model: "Corso Stradale",
    color: "#eab308",
    underglow: "#ffb700",
    spoiler: "Stock Lip",
    baseCprOffset: 28,
    accel: 1.23
  }
];

function computeRosterWithOdds(
  rawItems: Array<Omit<RaceRacerLineupItem, "winChancePct" | "odds">>
): RaceRacerLineupItem[] {
  const weights = rawItems.map((item) => {
    const score = (item.cpr - 650) * 0.018 + (item.accel - 1.15) * 4.5;
    return Math.exp(Math.max(-1.6, Math.min(1.6, score * 0.12)));
  });
  const totalWeight = weights.reduce((acc, w) => acc + w, 0) || 1;

  return rawItems.map((item, idx) => {
    const rawShare = weights[idx] / totalWeight;
    const pct = Math.max(6, Math.min(22, Math.round(rawShare * 100)));
    const decimalOdds = Math.max(2.1, Math.min(8.2, Number((0.92 / Math.max(0.11, rawShare)).toFixed(2))));
    return {
      ...item,
      winChancePct: pct,
      odds: decimalOdds
    };
  });
}

function mintedVehicleToLineupItem(
  v: Vehicle,
  seed: number,
  playerUsername: string
): Omit<RaceRacerLineupItem, "winChancePct" | "odds"> {
  const isPlayerOwned = v.owner === "Player";
  const cpr = Math.max(500, Math.min(1000, v.totalCPR || v.baseCPR || 750));
  const topSpeed = v.topSpeed || Math.round(146 + ((cpr - 450) / 550) * 86);
  const callsign = isPlayerOwned
    ? `${playerUsername.replace(/\s*\(You\)/i, "")} Bot`
    : SYNDICATE_OWNER_CALLSIGNS[(v.tokenId + seed) % SYNDICATE_OWNER_CALLSIGNS.length];

  const ownerDisplay = formatVehicleOwnerDisplay(v.owner, playerUsername);
  const driverLabel = isPlayerOwned
    ? `${callsign} · #${v.tokenId}`
    : `${callsign} (${ownerDisplay})`;

  // Seed deterministic spectator CR + Crystal stakes already placed on this minted car
  const hashVal = Math.abs((v.tokenId * 37 + seed * 17) % 100);
  const placedPoolCr = 1600 + hashVal * 45;
  const placedPoolCrystals = 25 + (hashVal % 12) * 8;

  return {
    id: `minted-${v.id}-s${seed}`,
    driver: driverLabel,
    vehicle: v,
    vehicleId: v.id,
    tokenId: v.tokenId,
    ownerAddress: ownerDisplay,
    isPlayerOwned,
    placedPoolCr,
    placedPoolCrystals,
    color: v.cosmetics?.paintColor || "#00f0ff",
    isPlayer: false,
    isBot: true,
    cpr,
    topSpeed,
    accel: Number((1.14 + ((v.stats?.drivetrain || 80) % 18) * 0.01).toFixed(2))
  };
}

export function formatScheduledClockTime(timestampMs: number): string {
  const d = new Date(timestampMs);
  return d.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
}

interface TrackScheduleTemplate {
  trackId: string;
  liveOffsetsSec: number[];      // negative seconds since start (already in progress)
  upcomingOffsetsSec: number[];  // future seconds until start (rounded to crisp minutes)
}

const TRACK_TIMETABLE_TEMPLATES: TrackScheduleTemplate[] = [
  {
    trackId: "neo-shinjuku",
    liveOffsetsSec: [-42, -98],
    upcomingOffsetsSec: [180, 540, 960]
  },
  {
    trackId: "cyber-ring",
    liveOffsetsSec: [-56],
    upcomingOffsetsSec: [240, 660, 1140]
  },
  {
    trackId: "akina-drift",
    liveOffsetsSec: [-34],
    upcomingOffsetsSec: [300, 780, 1260]
  },
  {
    trackId: "metro-drag",
    liveOffsetsSec: [-25, -88],
    upcomingOffsetsSec: [420, 840, 1380]
  },
  {
    trackId: "outlaw-highway",
    liveOffsetsSec: [],
    upcomingOffsetsSec: [150, 480, 900, 1440]
  }
];

/**
 * Schedules ALL currently minted vehicles across real timed track heats,
 * keeping all 10 grid slots filled with Bots initially (players take priority when joining),
 * with varied live counts per track and exact wall-clock upcoming start times.
 */
export function generateDailyMintedRaceSchedule(
  vehicles: Vehicle[],
  playerUsername = "01 Nova (You)",
  nowMs: number = Date.now()
): TrackRaceEvent[] {
  if (!vehicles || vehicles.length === 0) {
    return generateInitialRaceSchedule(
      {
        id: "#0",
        tokenId: 0,
        manufacturer: "Kestrel",
        model: "667 GT2",
        class: "S",
        baseCPR: 780,
        totalCPR: 790,
        stats: { engine: 90, drivetrain: 90, handling: 90 },
        parts: {} as any,
        cosmetics: { paintColor: "#00f0ff", underglow: "#00f0ff", spoiler: "GT Wing" } as any,
        owner: "Player",
        isListed: false,
        rarity: "Legendary",
        imageUrl: "",
        history: []
      },
      playerUsername,
      nowMs
    );
  }

  // Round base anchor to nearest minute so scheduled times look crisp (e.g. 8:05 AM, 8:10 AM)
  const minuteAnchorMs = Math.floor(nowMs / 60000) * 60000;

  // Build ordered slot blueprints from per-track templates
  const slotBlueprints: Array<{
    trackId: string;
    status: "live" | "upcoming";
    offsetSec: number;
    trackSlotIdx: number;
  }> = [];

  TRACK_TIMETABLE_TEMPLATES.forEach((tpl) => {
    let idx = 0;
    tpl.liveOffsetsSec.forEach((sec) => {
      slotBlueprints.push({
        trackId: tpl.trackId,
        status: "live",
        offsetSec: sec,
        trackSlotIdx: idx++
      });
    });
    tpl.upcomingOffsetsSec.forEach((sec) => {
      slotBlueprints.push({
        trackId: tpl.trackId,
        status: "upcoming",
        offsetSec: sec,
        trackSlotIdx: idx++
      });
    });
  });

  const gridSize = Math.min(10, Math.max(2, vehicles.length));
  const totalHeats = slotBlueprints.length;

  const heatVehicleBuckets: Vehicle[][] = Array.from({ length: totalHeats }, () => []);
  const carAssignCounts = new Map<string, number>();

  // Pass 1: Assign every minted car to a primary heat
  vehicles.forEach((car, idx) => {
    const startHeat = idx % totalHeats;
    for (let offset = 0; offset < totalHeats; offset++) {
      const targetHeat = (startHeat + offset) % totalHeats;
      const bucket = heatVehicleBuckets[targetHeat];
      if (bucket.length < gridSize && !bucket.some((b) => b.id === car.id)) {
        bucket.push(car);
        carAssignCounts.set(car.id, (carAssignCounts.get(car.id) || 0) + 1);
        break;
      }
    }
  });

  // Pass 2: Assign every minted car to at least a SECOND distinct heat
  const halfStep = Math.max(1, Math.floor(totalHeats / 2));
  vehicles.forEach((car, idx) => {
    if ((carAssignCounts.get(car.id) || 0) >= 2) return;
    const secondStart = (idx + halfStep) % totalHeats;
    for (let offset = 0; offset < totalHeats; offset++) {
      const targetHeat = (secondStart + offset) % totalHeats;
      const bucket = heatVehicleBuckets[targetHeat];
      if (bucket.length < gridSize && !bucket.some((b) => b.id === car.id)) {
        bucket.push(car);
        carAssignCounts.set(car.id, (carAssignCounts.get(car.id) || 0) + 1);
        break;
      }
    }
  });

  // Pass 3: Fill every heat cleanly to 10 bot-driven entries without duplicates
  for (let h = 0; h < totalHeats; h++) {
    const bucket = heatVehicleBuckets[h];
    if (bucket.length >= gridSize) continue;

    const sortedCandidates = [...vehicles].sort((a, b) => {
      const diff = (carAssignCounts.get(a.id) || 0) - (carAssignCounts.get(b.id) || 0);
      if (diff !== 0) return diff;
      return ((a.tokenId + h * 11) % 97) - ((b.tokenId + h * 11) % 97);
    });

    for (const candidate of sortedCandidates) {
      if (bucket.length >= gridSize) break;
      if (!bucket.some((b) => b.id === candidate.id)) {
        bucket.push(candidate);
        carAssignCounts.set(candidate.id, (carAssignCounts.get(candidate.id) || 0) + 1);
      }
    }
  }

  const events: TrackRaceEvent[] = slotBlueprints.map((bp, h) => {
    const tName = TRACK_NAMES_BY_ID[bp.trackId] || bp.trackId;
    const isLive = bp.status === "live";
    const startMs = minuteAnchorMs + bp.offsetSec * 1000;
    const elapsedSeconds = isLive ? Math.abs(bp.offsetSec) : 0;
    const totalLaps = 3;
    const lapDuration = 45;
    const currentLap = isLive ? Math.min(totalLaps, Math.floor(elapsedSeconds / lapDuration) + 1) : 1;
    const initialProgressRatio = isLive
      ? Math.min(0.82, Math.max(0.14, elapsedSeconds / (totalLaps * lapDuration)))
      : 0;

    const heatNumber = 401 + h * 3 + bp.trackSlotIdx;
    const rawItems = heatVehicleBuckets[h].map((car) =>
      mintedVehicleToLineupItem(car, h + 1, playerUsername)
    );

    // Pad with AI syndicate bots if fleet ever has < 10 vehicles so grid is always full of bots initially
    let botIdx = 0;
    while (rawItems.length < 10) {
      const pilot = PRO_PILOTS[(h + botIdx) % PRO_PILOTS.length];
      const cpr = Math.max(620, Math.min(960, 760 + pilot.baseCprOffset));
      rawItems.push({
        id: `${pilot.id}-h${h}-b${botIdx}`,
        driver: `${pilot.driver} (Bot)`,
        vehicle: {
          manufacturer: pilot.manufacturer,
          model: pilot.model,
          totalCPR: cpr,
          cosmetics: {
            paintColor: pilot.color,
            underglow: pilot.underglow,
            spoiler: pilot.spoiler
          } as any
        },
        ownerAddress: `Bot Grid #${botIdx + 1}`,
        isPlayerOwned: false,
        placedPoolCr: 1800 + botIdx * 240,
        placedPoolCrystals: 30 + (botIdx % 4) * 10,
        color: pilot.color,
        isPlayer: false,
        isBot: true,
        cpr,
        topSpeed: Math.round(146 + ((cpr - 450) / 550) * 84),
        accel: pilot.accel
      });
      botIdx++;
    }

    const roster = computeRosterWithOdds(rawItems);
    const poolCredits = roster.reduce((sum, r) => sum + (r.placedPoolCr || 0), 0);
    const poolCrystals = Math.round(roster.reduce((sum, r) => sum + (r.placedPoolCrystals || 0), 0));

    return {
      id: `${bp.trackId}-sched-${heatNumber}`,
      trackId: bp.trackId,
      title: `${tName.split(" ")[0]} Heat #${heatNumber}`,
      heatNumber,
      scheduledTimeLabel: formatScheduledClockTime(startMs),
      scheduledTimestampMs: startMs,
      slotIndex: bp.trackSlotIdx,
      maxSlots: 10,
      status: isLive ? "live" : "upcoming",
      currentLap,
      totalLaps,
      startsInSeconds: isLive ? 0 : bp.offsetSec,
      elapsedSeconds,
      initialProgressRatio,
      poolCredits,
      poolCrystals,
      bankSharePct: 10,
      racerSharePct: 90,
      requiredBroadcast: true,
      roster
    };
  });

  return events;
}

export interface MintedFleetScheduleStats {
  totalMintedCars: number;
  scheduledWithMinTwo: number;
  minRacesPerCar: number;
  maxRacesPerCar: number;
  totalDailyHeats: number;
  heatsByVehicleId: Record<
    string,
    Array<{
      heatId: string;
      title: string;
      trackId: string;
      trackName: string;
      timeLabel: string;
      status: "live" | "upcoming";
    }>
  >;
}

export function computeMintedFleetScheduleStats(
  schedule: TrackRaceEvent[],
  vehicles: Vehicle[]
): MintedFleetScheduleStats {
  const heatsByVehicleId: MintedFleetScheduleStats["heatsByVehicleId"] = {};
  vehicles.forEach((v) => {
    heatsByVehicleId[v.id] = [];
  });

  schedule.forEach((ev) => {
    const tName = TRACK_NAMES_BY_ID[ev.trackId] || ev.trackId;
    ev.roster.forEach((r) => {
      const key = r.vehicleId || (r.tokenId ? `#${r.tokenId}` : undefined);
      if (key && heatsByVehicleId[key]) {
        heatsByVehicleId[key].push({
          heatId: ev.id,
          title: ev.title,
          trackId: ev.trackId,
          trackName: tName,
          timeLabel: ev.scheduledTimeLabel || "Live",
          status: ev.status
        });
      }
    });
  });

  const counts = vehicles.map((v) => heatsByVehicleId[v.id]?.length || 0);
  const minRacesPerCar = counts.length > 0 ? Math.min(...counts) : 0;
  const maxRacesPerCar = counts.length > 0 ? Math.max(...counts) : 0;
  const scheduledWithMinTwo = counts.filter((c) => c >= 2).length;

  return {
    totalMintedCars: vehicles.length,
    scheduledWithMinTwo,
    minRacesPerCar,
    maxRacesPerCar,
    totalDailyHeats: schedule.length,
    heatsByVehicleId
  };
}

export function buildBalancedRoster(
  referenceCpr: number,
  seedOffset: number,
  includePlayerCar?: { vehicle: Vehicle; driverName: string }
): RaceRacerLineupItem[] {
  const baseAnchor = Math.max(680, Math.min(930, referenceCpr || 790));
  const raw: Array<Omit<RaceRacerLineupItem, "winChancePct" | "odds">> = [];

  const shuffledPilots = [...PRO_PILOTS];
  for (let i = shuffledPilots.length - 1; i > 0; i--) {
    const j = Math.floor(
      ((Math.sin((i + 1) * 91.7 + seedOffset * 37.3) + 1) * 0.5) * (i + 1)
    );
    const safeJ = Math.max(0, Math.min(i, j));
    [shuffledPilots[i], shuffledPilots[safeJ]] = [shuffledPilots[safeJ], shuffledPilots[i]];
  }

  const pilotCount = includePlayerCar ? 9 : 10;
  for (let i = 0; i < pilotCount; i++) {
    const pilot = shuffledPilots[i % shuffledPilots.length];
    const formSwing = Math.round(Math.sin(seedOffset * 7 + i * 3) * 26);
    const compressedOffset = Math.round(pilot.baseCprOffset * 0.55);
    const cpr = Math.max(600, Math.min(990, baseAnchor + compressedOffset + formSwing));
    const clampedCpr = Math.max(450, Math.min(1000, cpr));
    const topSpeed = Math.round(145 + ((clampedCpr - 450) / 550) * 84);

    raw.push({
      id: `${pilot.id}-h${seedOffset}-${i}`,
      driver: `${pilot.driver} (Bot)`,
      vehicle: {
        manufacturer: pilot.manufacturer,
        model: pilot.model,
        totalCPR: cpr,
        cosmetics: {
          paintColor: pilot.color,
          underglow: pilot.underglow,
          spoiler: pilot.spoiler
        } as any
      },
      ownerAddress: `Bot Grid #${i + 1}`,
      isPlayerOwned: false,
      placedPoolCr: 2200 + i * 350,
      placedPoolCrystals: 40 + (i % 4) * 15,
      color: pilot.color,
      isPlayer: false,
      isBot: true,
      cpr,
      topSpeed,
      accel: pilot.accel
    });
  }

  if (includePlayerCar) {
    const pCpr = includePlayerCar.vehicle.totalCPR || 785;
    const clampedP = Math.max(450, Math.min(1000, pCpr));
    raw.unshift({
      id: "player",
      driver: includePlayerCar.driverName || "You (Main Driver)",
      vehicle: includePlayerCar.vehicle,
      vehicleId: includePlayerCar.vehicle.id,
      tokenId: includePlayerCar.vehicle.tokenId,
      ownerAddress: formatVehicleOwnerDisplay(includePlayerCar.vehicle.owner, includePlayerCar.driverName),
      isPlayerOwned: includePlayerCar.vehicle.owner === "Player",
      placedPoolCr: 3400,
      placedPoolCrystals: 65,
      color: includePlayerCar.vehicle.cosmetics?.paintColor || "#00f0ff",
      isPlayer: true,
      isBot: false,
      cpr: pCpr,
      topSpeed: Math.round(145 + ((clampedP - 450) / 550) * 84),
      accel: 1.2
    });
  }

  return computeRosterWithOdds(raw);
}

/**
 * Ensures the player vehicle takes priority over a Bot slot on the race grid
 * without removing any racer that the player placed an active bet on.
 */
export function injectPlayerIntoRoster(
  roster: RaceRacerLineupItem[],
  playerVehicle: Vehicle,
  driverName: string,
  protectedRacerIds: string[] = []
): RaceRacerLineupItem[] {
  const existingPlayerIdx = roster.findIndex((r) => r.isPlayer);
  if (existingPlayerIdx !== -1) {
    return roster.map((r, idx) =>
      idx === existingPlayerIdx
        ? {
            ...r,
            driver: `${driverName.replace(/\s*\(You\)/i, "")} · #${playerVehicle.tokenId} (Player)`,
            vehicle: playerVehicle,
            vehicleId: playerVehicle.id,
            tokenId: playerVehicle.tokenId,
            color: playerVehicle.cosmetics?.paintColor || "#00f0ff",
            isPlayer: true,
            isBot: false,
            isPlayerOwned: true,
            cpr: playerVehicle.totalCPR || r.cpr
          }
        : r
    );
  }

  // Prefer upgrading player's own bot-piloted NFT if it is already scheduled in this heat
  const existingOwnedIdx = roster.findIndex(
    (r) => r.vehicleId === playerVehicle.id || (playerVehicle.tokenId && r.tokenId === playerVehicle.tokenId)
  );
  if (existingOwnedIdx !== -1) {
    return roster.map((r, idx) =>
      idx === existingOwnedIdx
        ? {
            ...r,
            driver: `${driverName.replace(/\s*\(You\)/i, "")} · #${playerVehicle.tokenId} (Player)`,
            vehicle: playerVehicle,
            color: playerVehicle.cosmetics?.paintColor || "#00f0ff",
            isPlayer: true,
            isBot: false,
            isPlayerOwned: true,
            replacedBotDriver: r.driver,
            cpr: playerVehicle.totalCPR || r.cpr
          }
        : r
    );
  }

  // Otherwise displace the lowest-grid Bot slot (players take priority over bots!)
  const pCpr = playerVehicle.totalCPR || 785;
  const clampedP = Math.max(450, Math.min(1000, pCpr));

  const updated = [...roster];
  let replaceIdx = updated.length - 1;
  for (let i = updated.length - 1; i >= 0; i--) {
    const candidate = updated[i];
    if (!candidate.isPlayer && candidate.isBot !== false && !protectedRacerIds.includes(candidate.id)) {
      replaceIdx = i;
      break;
    }
  }

  const bumpedBot = updated[replaceIdx];
  const playerItem: RaceRacerLineupItem = {
    id: "player",
    driver: `${driverName.replace(/\s*\(You\)/i, "")} · #${playerVehicle.tokenId} (Player)`,
    vehicle: playerVehicle,
    vehicleId: playerVehicle.id,
    tokenId: playerVehicle.tokenId,
    ownerAddress: formatVehicleOwnerDisplay(playerVehicle.owner, driverName),
    isPlayerOwned: true,
    placedPoolCr: 3200,
    placedPoolCrystals: 55,
    color: playerVehicle.cosmetics?.paintColor || "#00f0ff",
    isPlayer: true,
    isBot: false,
    replacedBotDriver: bumpedBot?.driver,
    cpr: pCpr,
    topSpeed: Math.round(136 + ((clampedP - 450) / 550) * 94),
    accel: 1.2,
    winChancePct: 12,
    odds: 3.1
  };

  updated[replaceIdx] = playerItem;
  return updated;
}

/**
 * Releases a claimed player priority slot back to a Bot pilot so the 10-car grid stays full.
 */
export function releasePlayerFromRoster(
  roster: RaceRacerLineupItem[],
  seedOffset = 1
): RaceRacerLineupItem[] {
  const playerIdx = roster.findIndex((r) => r.isPlayer);
  if (playerIdx === -1) return roster;

  const pilot = PRO_PILOTS[(seedOffset + playerIdx) % PRO_PILOTS.length];
  const restoredDriver = roster[playerIdx].replacedBotDriver || `${pilot.driver} (Bot)`;
  const cpr = Math.max(650, Math.min(960, 775 + pilot.baseCprOffset));

  const updated = [...roster];
  updated[playerIdx] = {
    id: `${pilot.id}-restored-${seedOffset}-${playerIdx}`,
    driver: restoredDriver,
    vehicle: {
      manufacturer: pilot.manufacturer,
      model: pilot.model,
      totalCPR: cpr,
      cosmetics: {
        paintColor: pilot.color,
        underglow: pilot.underglow,
        spoiler: pilot.spoiler
      } as any
    },
    ownerAddress: `Bot Grid #${playerIdx + 1}`,
    isPlayerOwned: false,
    placedPoolCr: 2100 + playerIdx * 280,
    placedPoolCrystals: 45,
    color: pilot.color,
    isPlayer: false,
    isBot: true,
    cpr,
    topSpeed: Math.round(146 + ((cpr - 450) / 550) * 84),
    accel: pilot.accel,
    winChancePct: 10,
    odds: 3.4
  };
  return computeRosterWithOdds(updated);
}

export function generateInitialRaceSchedule(
  playerVehicle: Vehicle,
  playerName = "You",
  nowMs: number = Date.now()
): TrackRaceEvent[] {
  const minuteAnchorMs = Math.floor(nowMs / 60000) * 60000;
  const refCpr = playerVehicle?.totalCPR || 785;
  const events: TrackRaceEvent[] = [];

  TRACK_TIMETABLE_TEMPLATES.forEach((tpl, tIdx) => {
    const tName = TRACK_NAMES_BY_ID[tpl.trackId] || tpl.trackId;
    const baseHeat = (tIdx + 4) * 100 + 1;
    let offsetIdx = 0;

    tpl.liveOffsetsSec.forEach((sec) => {
      const heatNum = baseHeat + offsetIdx++;
      const startMs = minuteAnchorMs + sec * 1000;
      const elapsedSec = Math.abs(sec);
      events.push({
        id: `${tpl.trackId}-sched-${heatNum}`,
        trackId: tpl.trackId,
        title: `${tName.split(" ")[0]} Heat #${heatNum}`,
        heatNumber: heatNum,
        scheduledTimeLabel: formatScheduledClockTime(startMs),
        scheduledTimestampMs: startMs,
        slotIndex: offsetIdx - 1,
        maxSlots: 10,
        status: "live",
        currentLap: Math.min(3, Math.floor(elapsedSec / 45) + 1),
        totalLaps: 3,
        startsInSeconds: 0,
        elapsedSeconds: elapsedSec,
        initialProgressRatio: Math.min(0.82, Math.max(0.14, elapsedSec / 135)),
        poolCredits: 26000 + tIdx * 3500,
        poolCrystals: 450 + tIdx * 90,
        bankSharePct: 10,
        racerSharePct: 90,
        requiredBroadcast: true,
        roster: buildBalancedRoster(refCpr, heatNum)
      });
    });

    tpl.upcomingOffsetsSec.forEach((sec) => {
      const heatNum = baseHeat + offsetIdx++;
      const startMs = minuteAnchorMs + sec * 1000;
      events.push({
        id: `${tpl.trackId}-sched-${heatNum}`,
        trackId: tpl.trackId,
        title: `${tName.split(" ")[0]} Heat #${heatNum}`,
        heatNumber: heatNum,
        scheduledTimeLabel: formatScheduledClockTime(startMs),
        scheduledTimestampMs: startMs,
        slotIndex: offsetIdx - 1,
        maxSlots: 10,
        status: "upcoming",
        currentLap: 1,
        totalLaps: 3,
        startsInSeconds: sec,
        elapsedSeconds: 0,
        initialProgressRatio: 0,
        poolCredits: 32000 + tIdx * 4000,
        poolCrystals: 580 + tIdx * 110,
        bankSharePct: 10,
        racerSharePct: 90,
        requiredBroadcast: true,
        roster: buildBalancedRoster(refCpr, heatNum)
      });
    });
  });

  return events;
}
