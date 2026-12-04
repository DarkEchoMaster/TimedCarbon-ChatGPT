/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Level- & Ownership-Scaled Daily & Weekly AI Bot Challenges
 * Generates dynamic AI bot race missions tailored to the pilot's current level,
 * owned vehicle classes, owned manufacturers, and parts inventory.
 */

import { BotChallenge, RaceRacerLineupItem, TrackRaceEvent, Vehicle } from "../types";
import { EXCLUSIVE_PARTS } from "./dailyMissionsData";

const BOT_POOL = [
  { name: "Nyx Silver", mfg: "Echelon", model: "S7 Twin-Turbo", color: "#9333ea", underglow: "#a855f7", spoiler: "Hyper TimeAttack" },
  { name: "Drakon-01", mfg: "Caliber", model: "Caliber Striker SRT-10", color: "#0284c7", underglow: "#00f0ff", spoiler: "Tailgate Wickerbill Spoiler" },
  { name: "Kaelen Voss", mfg: "Kestrel", model: "Kestrel Inferno R", color: "#dc2626", underglow: "#ef4444", spoiler: "Hyper TimeAttack" },
  { name: "Renjiro Takahashi", mfg: "Tetsuo", model: "Tetsuo Type-R 4-Rotor", color: "#ec4899", underglow: "#f43f5e", spoiler: "Ducktail" },
  { name: "A3-Quantum Synth", mfg: "Kyber", model: "Tachyon Hyperdrive", color: "#f59e0b", underglow: "#ffb700", spoiler: "GT Wing" },
  { name: "Elena Rostova", mfg: "Vettori", model: "Stradale MK7", color: "#10b981", underglow: "#39ff14", spoiler: "Carbon Blade" },
  { name: "Malik Zane", mfg: "Hellion", model: "Hellion Baja-X Trophy", color: "#f97316", underglow: "#ff7b00", spoiler: "Hellion Baja Chase Rack w/ Angled Spare" },
  { name: "Vesper Night", mfg: "Celeris", model: "V10 Atelier", color: "#64748b", underglow: "#ffffff", spoiler: "GT Wing" },
  { name: "Zero-X Prototype", mfg: "Acheron", model: "Blackout GT", color: "#38bdf8", underglow: "#00f0ff", spoiler: "Hyper TimeAttack" }
];

const CLASS_ORDER: Record<"C" | "B" | "A" | "S", number> = {
  C: 1,
  B: 2,
  A: 3,
  S: 4
};

export function getChallengeKeyDatePrefix(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
}

export function buildDynamicBotChallenges(params: {
  playerLevel: number;
  ownedVehicles: Vehicle[];
  partsCount: number;
  progressById: Record<string, number>;
  claimedIds: string[];
}): BotChallenge[] {
  const { playerLevel, ownedVehicles, partsCount, progressById, claimedIds } = params;

  const ownedCount = ownedVehicles.length;
  const highestOwnedCar = [...ownedVehicles].sort((a, b) => b.totalCPR - a.totalCPR)[0];
  const highestClass = highestOwnedCar?.class || "C";
  const ownedManufacturers = Array.from(new Set(ownedVehicles.map(v => v.manufacturer)));
  const primaryMfg = highestOwnedCar?.manufacturer || ownedManufacturers[0] || "Kestrel";
  const secondaryMfg = ownedManufacturers[1] || (primaryMfg === "Kestrel" ? "Caliber" : "Kestrel");

  // Level-based scaling multiplier for CR/FUEL/XP payouts
  const levelScale = 1 + Math.floor(playerLevel / 10) * 0.25;
  const scaleCr = (base: number) => Math.round((base * levelScale) / 50) * 50;
  const scaleFuel = (base: number) => Math.round((base * levelScale) / 5) * 5;
  const scaleXp = (base: number) => Math.round((base * levelScale) / 25) * 25;

  const hasMinClass = (req?: "C" | "B" | "A" | "S") => {
    if (!req) return ownedCount > 0;
    return ownedVehicles.some(v => CLASS_ORDER[v.class] >= CLASS_ORDER[req]);
  };

  const levelBracketLabel =
    playerLevel >= 35 ? "Legend Tier (Lvl 35+)" :
    playerLevel >= 18 ? "Pro Tier (Lvl 18+)" :
    "Street Tier (Lvl 1+)";

  const makeEntry = (
    raw: Omit<BotChallenge, "isUnlocked" | "unlockReason" | "lockReason" | "currentCompletions" | "isCompleted" | "isClaimed">
  ): BotChallenge => {
    const meetsLevel = playerLevel >= raw.requiredMinLevel;
    const meetsClass = hasMinClass(raw.requiredCarClass);
    const meetsMfg = !raw.requiredManufacturer || ownedManufacturers.includes(raw.requiredManufacturer);
    const meetsCount = !raw.requiredMinCarsOwned || ownedCount >= raw.requiredMinCarsOwned;
    const meetsParts = !raw.requiredMinPartsOwned || partsCount >= raw.requiredMinPartsOwned;

    const isUnlocked = meetsLevel && meetsClass && meetsMfg && meetsCount && meetsParts;

    let lockReason: string | undefined;
    if (!meetsLevel) {
      lockReason = `Requires Pilot Level ${raw.requiredMinLevel}`;
    } else if (!meetsClass && raw.requiredCarClass) {
      lockReason = `Requires owning a Class-${raw.requiredCarClass} (or higher) vehicle`;
    } else if (!meetsMfg && raw.requiredManufacturer) {
      lockReason = `Requires owning a ${raw.requiredManufacturer} chassis`;
    } else if (!meetsCount && raw.requiredMinCarsOwned) {
      lockReason = `Requires owning ${raw.requiredMinCarsOwned}+ vehicles (${ownedCount}/${raw.requiredMinCarsOwned})`;
    } else if (!meetsParts && raw.requiredMinPartsOwned) {
      lockReason = `Requires ${raw.requiredMinPartsOwned}+ garage salvage parts (${partsCount}/${raw.requiredMinPartsOwned})`;
    }

    const reasonParts: string[] = [levelBracketLabel];
    if (highestOwnedCar) {
      reasonParts.push(`${highestOwnedCar.manufacturer} ${highestOwnedCar.model} (${highestOwnedCar.class}-Class)`);
    } else {
      reasonParts.push("Starter Roster");
    }

    const currentCompletions = Math.min(raw.targetCompletions, progressById[raw.id] || 0);
    const isCompleted = currentCompletions >= raw.targetCompletions;
    const isClaimed = claimedIds.includes(raw.id);

    return {
      ...raw,
      isUnlocked,
      unlockReason: reasonParts.join(" · "),
      lockReason,
      currentCompletions,
      isCompleted,
      isClaimed
    };
  };

  // ========================================================
  // DAILY AI BOT CHALLENGES (4 Daily Missions)
  // ========================================================
  const daily1 = makeEntry({
    id: "bot-daily-shinjuku-sprint",
    cadence: "daily",
    title: `${primaryMfg} District Skirmish`,
    subtitle: `${levelBracketLabel} · Daily Qualifier`,
    description: `Pilot your ${primaryMfg} build against 9 calibrated AI rivals on Neo Shinjuku Street GP and finish Top 3.`,
    trackId: "neo-shinjuku",
    trackName: "Neo Shinjuku Street GP",
    totalLaps: 2,
    requiredMinLevel: 1,
    requiredManufacturer: ownedCount > 0 ? primaryMfg : undefined,
    targetRankMax: 3,
    targetCompletions: 1,
    aiGridSize: 10,
    aiCprOffset: -12,
    aiBossName: "Kaelen Voss (Bot)",
    aiBossCar: "Kestrel Inferno R",
    rewards: {
      credits: scaleCr(2800),
      fuel: scaleFuel(90),
      xp: scaleXp(450)
    }
  });

  const daily2 = makeEntry({
    id: "bot-daily-touge-battle",
    cadence: "daily",
    title: "Akina Touge Canyon Duel",
    subtitle: "Flat Touge Switchbacks · Top 2 Finish",
    description: "Out-corner 9 autonomous touge AI bots through Akina Midnight Pass and claim P1 or P2.",
    trackId: "akina-drift",
    trackName: "Akina Midnight Touge Pass",
    totalLaps: 2,
    requiredMinLevel: Math.min(playerLevel, 10),
    requiredCarClass: CLASS_ORDER[highestClass] >= 2 ? "B" : undefined,
    targetRankMax: 2,
    targetCompletions: 1,
    aiGridSize: 10,
    aiCprOffset: 4,
    aiBossName: "Renjiro Takahashi (Bot)",
    aiBossCar: "Tetsuo Type-R 4-Rotor",
    rewards: {
      credits: scaleCr(3600),
      fuel: scaleFuel(120),
      xp: scaleXp(625),
      part: EXCLUSIVE_PARTS.NEON_CONTROLLER
    }
  });

  const daily3 = makeEntry({
    id: "bot-daily-speedway-pack",
    cadence: "daily",
    title: "Cyber-Ring Slipstream Pack",
    subtitle: "Fleet Ownership Trial · Win P1",
    description: "Draft across 5 lanes on Cyber-Ring Super Speedway and beat the AI pack to take P1.",
    trackId: "cyber-ring",
    trackName: "Cyber-Ring Super Speedway",
    totalLaps: 2,
    requiredMinLevel: Math.min(playerLevel, 15),
    requiredMinCarsOwned: ownedCount >= 2 ? 2 : 1,
    targetRankMax: 1,
    targetCompletions: 1,
    aiGridSize: 10,
    aiCprOffset: 10,
    aiBossName: "Nyx Silver (Bot)",
    aiBossCar: "Echelon S7 Twin-Turbo",
    rewards: {
      credits: scaleCr(4800),
      fuel: scaleFuel(150),
      xp: scaleXp(800)
    }
  });

  const daily4 = makeEntry({
    id: "bot-daily-highstakes-expressway",
    cadence: "daily",
    title: "Outlaw Expressway S-Spec",
    subtitle: `${highestClass}-Class Ownership Challenge`,
    description: "High-speed midnight expressway run against boosted AI bots calibrated above your current CPR.",
    trackId: "outlaw-highway",
    trackName: "Midnight Outlaw Expressway",
    totalLaps: 2,
    requiredMinLevel: 20,
    requiredCarClass: "A",
    targetRankMax: 3,
    targetCompletions: 1,
    aiGridSize: 10,
    aiCprOffset: 18,
    aiBossName: "A3-Quantum Synth (Bot)",
    aiBossCar: "Kyber Tachyon Hyperdrive",
    rewards: {
      credits: scaleCr(8000),
      fuel: scaleFuel(190),
      xp: scaleXp(950),
      part: EXCLUSIVE_PARTS.CARBON_WING
    }
  });

  // ========================================================
  // WEEKLY AI BOT CHAMPIONSHIPS (3 Weekly Challenges)
  // ========================================================
  const weekly1 = makeEntry({
    id: "bot-weekly-circuit-series",
    cadence: "weekly",
    title: "District 4 Street Series",
    subtitle: "Weekly Championship · 2 Podium Finishes",
    description: "Place Top 3 twice in 3-lap races against competitive AI bots on Neo Shinjuku Street GP.",
    trackId: "neo-shinjuku",
    trackName: "Neo Shinjuku Street GP",
    totalLaps: 3,
    requiredMinLevel: 1,
    targetRankMax: 3,
    targetCompletions: 2,
    aiGridSize: 10,
    aiCprOffset: 8,
    aiBossName: "Elena Rostova (Bot)",
    aiBossCar: "Vettori Stradale MK7",
    rewards: {
      credits: scaleCr(14000),
      fuel: scaleFuel(350),
      xp: scaleXp(1800)
    }
  });

  const weekly2 = makeEntry({
    id: "bot-weekly-manufacturer-cup",
    cadence: "weekly",
    title: `${secondaryMfg} Heritage Cup`,
    subtitle: `Ownership Series (${ownedCount} Cars Owned)`,
    description: "Prove garage versatility on the Metro 1-Mile 3D Track against 9 factory AI bots. Win 2 heats.",
    trackId: "metro-drag",
    trackName: "Metro 1-Mile Pro 3D Drag Strip",
    totalLaps: 3,
    requiredMinLevel: 12,
    requiredMinCarsOwned: 2,
    targetRankMax: 2,
    targetCompletions: 2,
    aiGridSize: 10,
    aiCprOffset: 16,
    aiBossName: "Drakon-01 (Bot)",
    aiBossCar: "Caliber Thor Supercharger",
    rewards: {
      credits: scaleCr(18500),
      fuel: scaleFuel(450),
      xp: scaleXp(2400),
      part: EXCLUSIVE_PARTS.CERAMIC_ROTOR
    }
  });

  const weekly3 = makeEntry({
    id: "bot-weekly-kestrel-boss",
    cadence: "weekly",
    title: "Overlord S-Class Gauntlet",
    subtitle: "Weekly Boss Trial · 3 P1 Victories",
    description: "Dominate 3 full 3-lap races at P1 against top-tier Legend AI bots on Cyber-Ring Super Speedway.",
    trackId: "cyber-ring",
    trackName: "Cyber-Ring Super Speedway",
    totalLaps: 3,
    requiredMinLevel: 30,
    requiredCarClass: "S",
    targetRankMax: 1,
    targetCompletions: 3,
    aiGridSize: 10,
    aiCprOffset: 24,
    aiBossName: "Zero-X Prototype (Bot)",
    aiBossCar: "Acheron Blackout GT",
    rewards: {
      credits: scaleCr(28000),
      fuel: scaleFuel(700),
      xp: scaleXp(3600),
      part: EXCLUSIVE_PARTS.GRAND_TWIN_TURBO
    }
  });

  return [daily1, daily2, daily3, daily4, weekly1, weekly2, weekly3];
}

export function buildChallengeRaceEvent(params: {
  challenge: BotChallenge;
  playerVehicle: Vehicle;
  playerName: string;
}): TrackRaceEvent {
  const { challenge, playerVehicle, playerName } = params;
  const baseCpr = Math.max(550, Math.min(960, (playerVehicle?.totalCPR || 785) + challenge.aiCprOffset));

  const playerTopSpeed = Math.round(148 + ((Math.max(450, Math.min(1000, playerVehicle?.totalCPR || 785)) - 450) / 550) * 82);

  const playerEntry: RaceRacerLineupItem = {
    id: "player",
    driver: `${playerName} (You)`,
    vehicle: playerVehicle,
    color: playerVehicle?.cosmetics?.paintColor || "#00f0ff",
    isPlayer: true,
    cpr: playerVehicle?.totalCPR || 785,
    topSpeed: playerTopSpeed,
    accel: 1.22,
    winChancePct: 14,
    odds: 3.1
  };

  const botEntries: RaceRacerLineupItem[] = BOT_POOL.slice(0, Math.max(1, challenge.aiGridSize - 1)).map((bot, idx) => {
    const spread = [-18, -6, 6, 14, 22, -10, 4, 18, 28][idx % 9];
    const botCpr = Math.max(520, Math.min(995, baseCpr + spread));
    const botTopSpeed = Math.round(148 + ((Math.max(450, Math.min(1000, botCpr)) - 450) / 550) * 68);

    return {
      id: `challenge-ai-${idx + 1}`,
      driver: idx === 0 ? challenge.aiBossName : `${bot.name} (Bot)`,
      vehicle: {
        manufacturer: bot.mfg,
        model: bot.model,
        totalCPR: botCpr,
        cosmetics: {
          paintColor: bot.color,
          underglow: bot.underglow,
          spoiler: bot.spoiler
        } as any
      },
      color: bot.color,
      isPlayer: false,
      cpr: botCpr,
      topSpeed: botTopSpeed,
      accel: 1.15 + (idx % 4) * 0.03,
      winChancePct: Math.max(6, 14 - idx),
      odds: Number((2.2 + idx * 0.45).toFixed(2))
    };
  });

  return {
    id: `challenge-${challenge.id}-${Date.now()}`,
    trackId: challenge.trackId,
    title: `${challenge.title} (${challenge.cadence.toUpperCase()})`,
    heatNumber: 1,
    status: "upcoming",
    currentLap: 1,
    totalLaps: challenge.totalLaps,
    startsInSeconds: 0,
    elapsedSeconds: 0,
    initialProgressRatio: 0,
    poolCredits: challenge.rewards.credits,
    roster: [playerEntry, ...botEntries]
  };
}
