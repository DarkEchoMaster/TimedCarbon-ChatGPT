/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { createContext, useContext, useState, useEffect, useMemo } from "react";
import {
  Vehicle,
  PlayerProfile,
  Crew,
  VehicleParts,
  VehicleCosmetics,
  TransactionRecord,
  Friend,
  CrewInvite,
  CrewMember,
  SalvagePart,
  VehicleProject,
  PartCategory,
  DailyMission,
  DailyMissionReward,
  DailyMissionsState,
  RaceBet,
  RaceResultEntry,
  RaceSettlementSummary,
  BotChallenge,
  TrackRaceEvent,
  ManufacturerSpecializedPart,
  PackCurrency,
  PackOpeningResult,
  TimedCarbonBankState,
  CurrencyCode,
  MarketplacePartListing
} from "../types";
import { 
  generateInitialCollection, 
  INITIAL_PLAYER_PROFILE, 
  CREWS, 
  calculateCPR, 
  MARKETPLACE_STATS,
  createDefaultCosmetics,
  DEFAULT_PARTS,
  getVehicleEngineSpecs,
  PAINT_COLORS,
  PAINT_FINISHES,
  RIM_STYLES,
  UNDERGLOW_OPTIONS,
  HEADLIGHT_TINTS
} from "../data/genesisData";
import {
  INITIAL_PARTS_INVENTORY,
  INITIAL_VEHICLE_PROJECTS,
  MANUFACTURER_SPECIALIZED_PARTS,
  getSpecializedPartsForVehicle,
  PART_PACKS,
  CAR_PACKS
} from "../data/partsData";
import { ACHIEVEMENT_UNLOCKS } from "../data/racerAvatars";
import { INITIAL_DAILY_MISSIONS, GRAND_BONUS_REWARD } from "../data/dailyMissionsData";
import { buildDynamicBotChallenges, buildChallengeRaceEvent } from "../data/challengesData";
import { getManufacturerBodyCatalog } from "../data/manufacturerBodyParts";
import {
  generateDailyMintedRaceSchedule,
  calculateRacePoolSplit,
  injectPlayerIntoRoster,
  releasePlayerFromRoster,
  formatScheduledClockTime
} from "../utils/raceSchedule";

// Legacy -> Canonical 16 Unique Manufacturer migration helper (preserves saved garages across upgrades)
export function normalizeLegacyManufacturer(mfg?: string): string {
  if (!mfg) return "Kestrel";
  const m = mfg.toLowerCase();
  if (m.includes("kaze") || m.includes("scion")) return "Kaze";
  if (m.includes("kranz") || m.includes("bmw")) return "Kranz";
  if (m.includes("verona") || m.includes("ferrari")) return "Verona";
  if (m.includes("hoshino") || m.includes("nissan")) return "Hoshino";
  if (m.includes("mercer") || m.includes("belmont") || m.includes("heirloom")) return "Mercer";
  if (m.includes("tetsuo") || m.includes("kurogane") || m.includes("shinobi") || m.includes("takumi") || m.includes("kuro")) return "Tetsuo";
  if (m.includes("vettori") || m.includes("bellini") || m.includes("centurion") || m.includes("veloce") || m.includes("lamborghini")) return "Vettori";
  if (m.includes("caliber") || m.includes("ironclad") || m.includes("bolt") || m.includes("volt")) return "Caliber";
  if (m.includes("kyber") || m.includes("kinetix") || m.includes("spire") || m.includes("nexus")) return "Kyber";
  if (m.includes("bruckner") || m.includes("zeller") || m.includes("enigma") || m.includes("porsche")) return "Bruckner";
  if (m.includes("echelon") || m.includes("halcyon") || m.includes("valkyrie")) return "Echelon";
  if (m.includes("acheron") || m.includes("vexor") || m.includes("obsidian")) return "Acheron";
  if (m.includes("hellion") || m.includes("riot") || m.includes("renegade") || m.includes("outlaw")) return "Hellion";
  if (m.includes("bramwell") || m.includes("sterling") || m.includes("aura") || m.includes("horizon") || m.includes("aston")) return "Bramwell";
  if (m.includes("celeris") || m.includes("mirage") || m.includes("specter")) return "Celeris";
  if (m.includes("kestrel") || m.includes("apex") || m.includes("timed carbon")) return "Kestrel";
  return mfg;
}

export function normalizeLegacyModel(model?: string): string {
  if (!model) return "Kestrel 667 GT2";
  return model
    .replace(/Apex Motorsport/gi, "Kestrel Motorsport")
    .replace(/Apex 667 GT2/gi, "Kestrel 667 GT2")
    .replace(/Inferno R/gi, "Kestrel Inferno R")
    .replace(/Shinobi X/gi, "Tetsuo X")
    .replace(/Volt S/gi, "Caliber S")
    .replace(/Ironclad S/gi, "Caliber S")
    .replace(/Horizon GT/gi, "Bramwell GT")
    .replace(/Sterling GT/gi, "Bramwell GT")
    .replace(/Specter GT/gi, "Celeris GT")
    .replace(/Mirage GT/gi, "Celeris GT")
    .replace(/Ghost V10/gi, "V10 Atelier")
    .replace(/Valkyrie RS Prototype/gi, "Echelon RS Prototype")
    .replace(/Halcyon RS Prototype/gi, "Echelon RS Prototype")
    .replace(/Outlaw Pro-Mod 1500/gi, "Pro-Mod 1500 Drag Spec")
    .replace(/Belmont Heritage Speedster/gi, "Mercer Heritage Speedster")
    .replace(/Kurogane/gi, "Tetsuo")
    .replace(/Heirloom/gi, "Mercer")
    .replace(/Centurion/gi, "Vettori")
    .replace(/Obsidian/gi, "Acheron");
}

const INITIAL_FRIENDS: Friend[] = [
  {
    id: "f-1",
    username: "01 Nova",
    driverTag: "#KES-01",
    level: 48,
    rep: 25480,
    status: "in-race",
    avatarUrl: "/avatars/01_nova.jpg",
    favoriteCar: "Kestrel 667 GT2",
    crewTag: "AVG",
    crewName: "Apex Vanguard"
  },
  {
    id: "f-2",
    username: "02 Axel",
    driverTag: "#AXL-02",
    level: 42,
    rep: 23100,
    status: "online",
    avatarUrl: "/avatars/02_axel.jpg",
    favoriteCar: "Vettori Spirit Z",
    crewTag: "SDM",
    crewName: "Synthetic Demons"
  },
  {
    id: "f-3",
    username: "03 Kai",
    driverTag: "#KAI-03",
    level: 36,
    rep: 19800,
    status: "tuning",
    avatarUrl: "/avatars/03_kai.jpg",
    favoriteCar: "Kyber ZHX",
    crewTag: "NOL",
    crewName: "Nitrous Outlaws"
  },
  {
    id: "f-4",
    username: "05 Razor",
    driverTag: "#RZR-05",
    level: 29,
    rep: 14200,
    status: "online",
    avatarUrl: "/avatars/05_razor.jpg",
    favoriteCar: "Tetsuo Type-R 4-Rotor"
  },
  {
    id: "f-5",
    username: "07 Pixel",
    driverTag: "#PXL-07",
    level: 31,
    rep: 15600,
    status: "offline",
    avatarUrl: "/avatars/07_pixel.jpg",
    favoriteCar: "Acheron Stealth Interceptor"
  }
];

const INITIAL_INVITES: CrewInvite[] = [
  {
    id: "inv-1",
    crewId: "apex_vanguard",
    crewName: "Apex Vanguard",
    crewTag: "AVG",
    fromUser: "01 Nova",
    toUser: "Logan Smith (You)",
    timestamp: "10 mins ago",
    status: "pending"
  },
  {
    id: "inv-2",
    crewId: "synthetic_demons",
    crewName: "Synthetic Demons",
    crewTag: "SDM",
    fromUser: "Nova Prime",
    toUser: "Logan Smith (You)",
    timestamp: "2 hours ago",
    status: "pending"
  }
];

export interface RacingPreferences {
  mode: "3d-grandprix" | "topdown" | "drag";
  trackIndex?: number;
  trackId?: string;
  opponent?: string;
  directLaunch?: boolean;
  spectateMode?: boolean;
  weather?: "clear" | "rain" | "fog";
  raceEvent?: TrackRaceEvent;
  challengeId?: string;
}

export interface FuelMissionResult {
  success: boolean;
  message: string;
  challengeId?: string;
  rank?: number;
  gridSize?: number;
  creditsWon?: number;
  fuelSpent?: number;
  xpEarned?: number;
  lapTimeSec?: number;
  topSpeedMph?: number;
  missionProgressUpdated?: boolean;
}

interface GameContextType {
  vehicles: Vehicle[];
  playerProfile: PlayerProfile;
  crews: Crew[];
  myCrewId: string | null;
  friends: Friend[];
  crewInvites: CrewInvite[];
  partsInventory: SalvagePart[];
  marketplacePartListings: MarketplacePartListing[];
  vehicleProjects: VehicleProject[];
  activeTab: string;
  previousTab: string;
  selectedVehicleId: string | null;
  racingPreferences: RacingPreferences | null;
  hqRenderMode: boolean;
  setHqRenderMode: (val: boolean) => void;
  connectWallet: (walletType?: "PilotVault") => void;
  disconnectWallet: () => void;
  purchaseWalletAsset: (params: {
    asset: "CR" | "CRYSTALS" | "FUEL";
    amount: number;
    priceUsd: number;
    label: string;
  }) => { success: boolean; message: string };
  convertCreditsToFuel: (creditsAmount: number) => {
    success: boolean;
    message: string;
    fuelAdded?: number;
  };
  exchangeCurrencies: (params: {
    fromCurrency: CurrencyCode;
    toCurrency: CurrencyCode;
    amount: number;
  }) => { success: boolean; message: string; receivedAmount?: number };
  purchaseMarketPart: (params: {
    part: Omit<SalvagePart, "id"> & { id?: string };
    price: number;
    currency: CurrencyCode;
  }) => { success: boolean; message: string; addedPart?: SalvagePart };
  purchaseMarketPartListing: (listingId: string) => {
    success: boolean;
    message: string;
    addedPart?: SalvagePart;
  };
  listPartForSale: (params: {
    partId: string;
    price: number;
    currency: "CRYSTALS" | "CR";
  }) => { success: boolean; message: string; listing?: MarketplacePartListing };
  listPartsBulkForSale: (params: {
    items: Array<{ partId: string; price: number }>;
    currency: "CRYSTALS" | "CR";
  }) => { success: boolean; message: string; listedCount?: number };
  unlistPartListing: (listingId: string) => {
    success: boolean;
    message: string;
  };
  sellOwnedPart: (params: {
    partId: string;
    currency: CurrencyCode;
    customPrice?: number;
  }) => { success: boolean; message: string; payout?: number };
  sellPartsBulkForCredits: (partIds: string[]) => {
    success: boolean;
    message: string;
    payout?: number;
    soldCount?: number;
  };
  tradeOwnedPart: (params: {
    offeredPartId: string;
    requestedPart: Omit<SalvagePart, "id">;
    cashAdjustment?: {
      currency: CurrencyCode;
      amount: number;
      direction: "pay" | "receive";
    };
  }) => { success: boolean; message: string; receivedPart?: SalvagePart };
  tradeVehicles: (params: {
    playerVehicleId: string;
    targetVehicleId: string;
    sweetenerCurrency?: "CR" | "CRYSTALS";
    sweetenerAmount?: number;
  }) => { success: boolean; message: string };
  setActiveTab: (tab: string) => void;
  goBackTab: () => void;
  setSelectedVehicleId: (id: string | null) => void;
  setRacingPreferences: (prefs: RacingPreferences | null) => void;
  startRacing: (prefs?: RacingPreferences) => void;
  purchaseVehicle: (vehicleId: string, paymentMethod: "crypto" | "stripe") => boolean;
  listVehicle: (vehicleId: string, price: number, currency?: "CRYSTALS" | "Credits") => void;
  unlistVehicle: (vehicleId: string) => void;
  installPart: (vehicleId: string, partKey: keyof VehicleParts, level: any) => void;
  updateCosmetics: (vehicleId: string, updates: Partial<VehicleCosmetics>) => void;
  placeBid: (vehicleId: string, bidAmount: number) => void;
  createCrew: (name: string, tag: string, desc: string, emblem?: string, accentColor?: string) => void;
  joinCrew: (crewId: string) => void;
  leaveCrew: () => void;
  addFriend: (username: string, driverTag?: string) => boolean;
  removeFriend: (friendId: string) => void;
  sendCrewInvite: (toUsername: string, crewId: string) => void;
  acceptCrewInvite: (inviteId: string) => void;
  declineCrewInvite: (inviteId: string) => void;
  disassembleVehicle: (vehicleId: string) => { success: boolean; partsCount: number; message: string };
  assembleVehicleFromParts: (params: {
    chassisPart: SalvagePart;
    enginePart: SalvagePart;
    forcedInductionPart?: SalvagePart;
    transmissionPart?: SalvagePart;
    suspensionPart?: SalvagePart;
    brakesPart?: SalvagePart;
    aeroPart?: SalvagePart;
    wheelsPart?: SalvagePart;
    customName?: string;
    paintColor?: string;
  }) => Vehicle | null;
  assembleProject: (projectId: string) => { success: boolean; vehicle?: Vehicle; message: string };
  installPartToProject: (projectId: string, category: PartCategory, partId: string) => boolean;
  addSalvagePartToInventory: (part: SalvagePart) => void;
  scavengeSalvageYard: () => SalvagePart;
  updatePlayerAvatar: (avatarUrl: string, username?: string) => void;
  unlockRacer: (racerId: number) => void;
  unlockAllRacers: () => void;
  claimAchievement: (achievementId: string) => void;
  dailyMissions: DailyMission[];
  dailyStreak: number;
  isGrandBonusClaimed: boolean;
  claimDailyMissionReward: (missionId: string) => { success: boolean; message: string; reward?: DailyMissionReward };
  claimGrandDailyBonus: () => { success: boolean; message: string };
  recordDailyMissionProgress: (action: "race_completed" | "top_speed" | "drag_reaction" | "tune_part" | "cosmetics_updated" | "storefront_mint", value?: number) => void;
  simulateCompleteMission: (missionId: string) => void;
  resetDailyMissions: () => void;
  botChallenges: BotChallenge[];
  launchChallengeRace: (challenge: BotChallenge, vehicle: Vehicle) => void;
  competeFuelMission: (params: {
    challenge: BotChallenge;
    vehicle: Vehicle;
    fuelCost: number;
    useOverboost?: boolean;
  }) => FuelMissionResult;
  claimChallengeReward: (challengeId: string) => { success: boolean; message: string };
  resetChallengeProgress: () => void;
  activeBets: RaceBet[];
  settledBets: RaceBet[];
  dailyRaceSchedule: TrackRaceEvent[];
  timedCarbonBank: TimedCarbonBankState;
  claimRaceSlot: (raceId: string, vehicle?: Vehicle) => { success: boolean; message: string };
  releaseRaceSlot: (raceId: string) => void;
  placeRaceBet: (params: {
    raceId: string;
    trackId: string;
    trackName: string;
    racerId: string;
    racerDriver: string;
    racerColor: string;
    currency: "CR" | "CRYSTALS" | "FUEL";
    amount: number;
    odds: number;
    vehicleTokenId?: number;
    vehicleOwner?: string;
  }) => { success: boolean; message: string; bet?: RaceBet };
  settleRaceResults: (params: {
    raceId: string;
    trackName: string;
    standings: RaceResultEntry[];
    isSpectatorOnly: boolean;
    challengeId?: string;
    poolCredits?: number;
    poolCrystals?: number;
  }) => RaceSettlementSummary;
  unlockedSpecializedParts: Record<string, number>;
  equipSpecializedPart: (
    vehicleId: string,
    partId: string,
    paymentCurrency: "FREE" | "CR" | "CRYSTALS"
  ) => { success: boolean; message: string };
  removeSpecializedPart: (vehicleId: string, partId: string) => void;
  openPartPack: (
    packId: string,
    currency: PackCurrency,
    manufacturerFilter?: string
  ) => { success: boolean; message: string; result?: PackOpeningResult };
  openCarPack: (
    packId: string,
    currency: PackCurrency,
    manufacturerFilter?: string
  ) => { success: boolean; message: string; result?: PackOpeningResult };
  mintFactoryVehicle: (params: {
    manufacturer: string;
    model: string;
    priceCrystals: number;
    priceCr: number;
    baseCPR: number;
    horsepower: number;
    rarity: "Standard" | "Rare" | "Epic" | "Legendary";
    paintColor?: string;
    currency: PackCurrency;
  }) => { success: boolean; message: string; vehicle?: Vehicle };
}

export const GameContext = createContext<GameContextType | undefined>(undefined);

const INITIAL_MARKET_PART_LISTINGS: MarketplacePartListing[] = [
  {
    id: "trade-offer-twin-turbo",
    seller: "05 Razor",
    price: 120,
    currency: "CRYSTALS",
    listedAt: "2026-11-18T14:20:00.000Z",
    part: {
      id: "mkt-part-twin-turbo",
      name: "Exotic Twin-Scroll Titanium Turbo",
      category: "forced_induction",
      rarity: "Legendary",
      level: "Exotic",
      cprContribution: 45,
      horsepowerBoost: 185,
      description: "Ball-bearing twin-turbo kit tuned for high-RPM cyber circuit boost.",
      iconName: "forced_induction",
      valueCredits: 9500,
      obtainedFrom: "Player Trading Hub"
    }
  },
  {
    id: "trade-offer-race-block",
    seller: "01 Nova",
    price: 450,
    currency: "FUEL",
    listedAt: "2026-11-18T15:10:00.000Z",
    part: {
      id: "mkt-part-race-block",
      name: "Billet Dry-Sump Fuel Block",
      category: "engine",
      rarity: "Epic",
      level: "Race",
      cprContribution: 28,
      horsepowerBoost: 110,
      description: "CNC-machined high-compression block with methanol-ready fuel rails.",
      iconName: "engine",
      valueCredits: 6200,
      obtainedFrom: "Player Trading Hub"
    }
  },
  {
    id: "trade-offer-ceramic-brakes",
    seller: "04 Lume",
    price: 2800,
    currency: "CR",
    listedAt: "2026-11-19T09:30:00.000Z",
    part: {
      id: "mkt-part-ceramic-brakes",
      name: "Sport Carbon-Ceramic Rotor Kit",
      category: "brakes",
      rarity: "Rare",
      level: "Sport",
      cprContribution: 16,
      horsepowerBoost: 0,
      description: "Cross-drilled ceramic rotors with 6-piston billet calipers.",
      iconName: "brakes",
      valueCredits: 2200,
      obtainedFrom: "Player Trading Hub"
    }
  },
  {
    id: "trade-offer-baja-coilovers",
    seller: "19 Kage",
    price: 145,
    currency: "CRYSTALS",
    listedAt: "2026-11-19T12:00:00.000Z",
    part: {
      id: "mkt-part-baja-coilovers",
      name: "Exotic Dual-Bypass Telemetry Coilovers",
      category: "suspension",
      rarity: "Legendary",
      level: "Exotic",
      cprContribution: 40,
      horsepowerBoost: 0,
      description: "Adaptive magnetorheological dampers calibrated for track and Baja rigs.",
      iconName: "suspension",
      valueCredits: 11500,
      obtainedFrom: "Player Trading Hub"
    }
  },
  {
    id: "trade-offer-drag-radials",
    seller: "03 Kai",
    price: 260,
    currency: "FUEL",
    listedAt: "2026-11-19T16:40:00.000Z",
    part: {
      id: "mkt-part-drag-radials",
      name: "Semi-Slick Cyber Beadlock Wheels",
      category: "wheels",
      rarity: "Rare",
      level: "Race",
      cprContribution: 22,
      horsepowerBoost: 0,
      description: "Forged monoblock wheels wrapped in soft-compound launch rubber.",
      iconName: "wheels",
      valueCredits: 3800,
      obtainedFrom: "Player Trading Hub"
    }
  },
  {
    id: "trade-offer-gt-wing",
    seller: "02 Axel",
    price: 6500,
    currency: "CR",
    listedAt: "2026-11-19T18:15:00.000Z",
    part: {
      id: "mkt-part-gt-wing",
      name: "Swan-Neck Carbon GT Aero Wing",
      category: "aero",
      rarity: "Epic",
      level: "Race",
      cprContribution: 25,
      horsepowerBoost: 0,
      description: "High-downforce active carbon rear airfoil with titanium uprights.",
      iconName: "aero",
      valueCredits: 5100,
      obtainedFrom: "Player Trading Hub"
    }
  },
  {
    id: "trade-offer-street-gearbox",
    seller: "07 Mako",
    price: 1400,
    currency: "CR",
    listedAt: "2026-11-20T08:00:00.000Z",
    part: {
      id: "mkt-part-street-gearbox",
      name: "Street Dog-Box 6-Speed Transmission",
      category: "transmission",
      rarity: "Standard",
      level: "Street",
      cprContribution: 12,
      horsepowerBoost: 20,
      description: "Crisp short-throw street gearbox with reinforced synchros.",
      iconName: "transmission",
      valueCredits: 1100,
      obtainedFrom: "Player Trading Hub"
    }
  },
  {
    id: "trade-offer-chassis-cage",
    seller: "11 Vega",
    price: 75,
    currency: "CRYSTALS",
    listedAt: "2026-11-20T10:30:00.000Z",
    part: {
      id: "mkt-part-chassis-cage",
      name: "Chromoly Trophy Chassis Subframe",
      category: "chassis",
      rarity: "Epic",
      level: "Race",
      cprContribution: 30,
      horsepowerBoost: 0,
      description: "Laser-welded tubular subframe built for extreme torsional rigidity.",
      iconName: "chassis",
      valueCredits: 5900,
      obtainedFrom: "Player Trading Hub"
    }
  }
];

export function GameProvider({ children }: { children: React.ReactNode }) {
  const [vehicles, setVehicles] = useState<Vehicle[]>(() => {
    const initialList = generateInitialCollection();
    try {
      const saved = localStorage.getItem("genesis_vehicles");
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          const initialMap = new Map(initialList.map(v => [v.id, v]));
          const existingIds = new Set(parsed.map((v: any) => v.id));
          const mergedShowcaseAdditions = initialList.filter(
            v => v.owner === "Player" && ["#86", "#404", "#488", "#35", "#711", "#318"].includes(v.id) && !existingIds.has(v.id)
          );
          const migrated = parsed.map(v => {
            const fresh = initialMap.get(v.id);
            const normalizedMfg = fresh ? fresh.manufacturer : normalizeLegacyManufacturer(v.manufacturer);
            const normalizedModel = fresh ? fresh.model : normalizeLegacyModel(v.model);
            const migratePrice = (rawPrice?: number, rawCur?: string) => {
              if (typeof rawPrice !== "number") return rawPrice;
              if (rawCur === "IMX" || (!Number.isInteger(rawPrice) && rawPrice > 0 && rawPrice < 50)) {
                return Math.max(1, Math.round(rawPrice * 100));
              }
              return rawPrice;
            };
            const migrateOwner = (rawOwner?: string) => {
              if (!rawOwner) return `Pilot #${1000 + (((v.tokenId || 1) * 37) % 8999)}`;
              if (rawOwner.startsWith("0x")) {
                return `Pilot #${1000 + (((v.tokenId || 1) * 37) % 8999)}`;
              }
              return rawOwner;
            };
            const migratedHistory = Array.isArray(v.history)
              ? v.history.map((h: any) => ({
                  ...h,
                  from:
                    typeof h.from === "string" && h.from.startsWith("0x")
                      ? h.type === "Mint"
                        ? "Timed Carbon Factory"
                        : `Pilot #${1000 + (((v.tokenId || 1) * 37) % 8999)}`
                      : h.from,
                  to:
                    typeof h.to === "string" && h.to.startsWith("0x")
                      ? v.owner === "Player"
                        ? "TC-PILOT-01"
                        : `Pilot #${1000 + (((v.tokenId || 1) * 37) % 8999)}`
                      : h.to,
                  currency: h.currency === "IMX" ? "CRYSTALS" : h.currency,
                  price: migratePrice(h.price, h.currency)
                }))
              : v.history;
            const migratedListCurrency = v.listCurrency === "IMX" ? "CRYSTALS" : v.listCurrency;
            const migratedListPrice = migratePrice(v.listPrice, v.listCurrency);
            const migratedOwner = migrateOwner(v.owner);

            // Upgrade legacy #892 "Caliber S" coupe into the new "Caliber Striker SRT-10" truck
            if (fresh && v.id === "#892" && (v.model === "Caliber S" || v.model === "Volt S" || v.model === "Ironclad S")) {
              return {
                ...fresh,
                owner: migratedOwner || fresh.owner,
                parts: v.parts || fresh.parts,
                totalCPR: Math.max(fresh.totalCPR, v.totalCPR || fresh.totalCPR),
                stats: v.stats || fresh.stats,
                specializedPartIds: v.specializedPartIds || fresh.specializedPartIds,
                isListed: v.isListed !== undefined ? v.isListed : fresh.isListed,
                listPrice: migratedListPrice || fresh.listPrice,
                listCurrency: migratedListCurrency || fresh.listCurrency,
                history: migratedHistory || fresh.history
              };
            }
            if (fresh && normalizedMfg !== v.manufacturer) {
              return {
                ...fresh,
                owner: migratedOwner || fresh.owner,
                parts: v.parts || fresh.parts,
                totalCPR: v.totalCPR || fresh.totalCPR,
                stats: v.stats || fresh.stats,
                specializedPartIds: v.specializedPartIds || fresh.specializedPartIds,
                isListed: v.isListed !== undefined ? v.isListed : fresh.isListed,
                listPrice: migratedListPrice || fresh.listPrice,
                listCurrency: migratedListCurrency || fresh.listCurrency,
                history: migratedHistory || fresh.history
              };
            }
            return {
              ...v,
              owner: migratedOwner,
              listCurrency: migratedListCurrency,
              listPrice: migratedListPrice,
              history: migratedHistory,
              manufacturer: normalizedMfg,
              model: normalizedModel,
              cosmetics: fresh && !v.cosmetics?.decalPattern
                ? {
                    ...fresh.cosmetics,
                    ...v.cosmetics,
                    mirrors: v.cosmetics?.mirrors || fresh.cosmetics.mirrors,
                    bodyDecals: fresh.cosmetics.bodyDecals,
                    decalPattern: fresh.cosmetics.decalPattern,
                    decalPrimaryColor: fresh.cosmetics.decalPrimaryColor,
                    decalSecondaryColor: fresh.cosmetics.decalSecondaryColor,
                    decalPlacement: fresh.cosmetics.decalPlacement,
                    decalScale: fresh.cosmetics.decalScale,
                    decalOpacity: fresh.cosmetics.decalOpacity,
                    customDoorText: v.cosmetics?.customDoorText || fresh.cosmetics.customDoorText,
                    doorDecal: v.cosmetics?.doorDecal && v.cosmetics.doorDecal !== "TIMED CARBON GT"
                      ? v.cosmetics.doorDecal
                      : fresh.cosmetics.doorDecal
                  }
                : v.cosmetics
            };
          });
          return [...mergedShowcaseAdditions, ...migrated];
        }
      }
    } catch (e) {
      console.warn("Failed to load saved garage vehicles:", e);
    }
    return initialList;
  });

  const [playerProfile, setPlayerProfile] = useState<PlayerProfile>(() => {
    try {
      const saved = localStorage.getItem("genesis_player_profile");
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && typeof parsed === "object") {
          // Automatic Migration: purge legacy unsplash links
          if (!parsed.avatarUrl || parsed.avatarUrl.includes("unsplash") || parsed.avatarUrl.includes("1534528741775")) {
            parsed.avatarUrl = "/avatars/01_nova.jpg";
            if (parsed.username === "Logan Smith" || !parsed.username) {
              parsed.username = "01 Nova (You)";
            }
          }
          // Migrate legacy IMX / Web3 profile fields to Crystal Economy + PilotVault
          if (parsed.crystalBalance === undefined) {
            const legacyImx = Number(parsed.imxBalance ?? 850);
            parsed.crystalBalance = legacyImx > 0 && legacyImx < 50 ? Math.round(legacyImx * 100) : Math.round(legacyImx);
          } else {
            parsed.crystalBalance = Math.round(Number(parsed.crystalBalance) || 0);
          }
          delete parsed.imxBalance;
          if (parsed.walletType === "Passport" || parsed.walletType === "Metamask") {
            parsed.walletType = "PilotVault";
          }
          if (typeof parsed.walletAddress === "string" && parsed.walletAddress.startsWith("0x")) {
            parsed.walletAddress = "TC-PILOT-01";
          }
          if (!parsed.unlockedRacerIds || parsed.unlockedRacerIds.length === 0) {
            parsed.unlockedRacerIds = [1, 2, 3, 4, 5, 6, 7, 8];
          }
          try {
            localStorage.setItem("genesis_player_profile", JSON.stringify(parsed));
          } catch {}
          return parsed;
        }
      }
    } catch (e) {
      console.warn("Failed to load saved profile:", e);
    }
    return INITIAL_PLAYER_PROFILE;
  });

  const [crews, setCrews] = useState<Crew[]>(() => {
    try {
      const saved = localStorage.getItem("genesis_crews");
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch (e) {
      console.warn("Failed to load saved crews:", e);
    }
    return CREWS;
  });

  const [myCrewId, setMyCrewId] = useState<string | null>(() => {
    try {
      return localStorage.getItem("genesis_my_crew_id") || "apex_vanguard";
    } catch {
      return "apex_vanguard";
    }
  });

  const [friends, setFriends] = useState<Friend[]>(() => {
    try {
      const saved = localStorage.getItem("genesis_friends");
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch (e) {
      console.warn("Failed to load saved friends:", e);
    }
    return INITIAL_FRIENDS;
  });

  const [crewInvites, setCrewInvites] = useState<CrewInvite[]>(() => {
    try {
      const saved = localStorage.getItem("genesis_crew_invites");
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch (e) {
      console.warn("Failed to load saved crew invites:", e);
    }
    return INITIAL_INVITES;
  });

  const [partsInventory, setPartsInventory] = useState<SalvagePart[]>(() => {
    try {
      const saved = localStorage.getItem("genesis_parts_inventory");
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          const normalized = parsed.map((p: SalvagePart) => ({
            ...p,
            manufacturer: p.manufacturer ? normalizeLegacyManufacturer(p.manufacturer) : p.manufacturer,
            name: normalizeLegacyModel(p.name)
          }));
          const existingPartIds = new Set(normalized.map((p: SalvagePart) => p.id));
          const TRUCK_ADDITION_IDS = new Set([
            "part-chassis-10",
            "part-engine-10",
            "part-susp-baja",
            "part-susp-caliber-drop",
            "part-aero-baja-chase",
            "part-aero-caliber-tonneau",
            "part-wheel-baja-beadlock",
            "part-wheel-caliber-billet",
            "part-brake-baja-6pot",
            "part-trans-tcase-awd",
            "part-fi-caliber-blower",
            "part-susp-street-common",
            "part-brake-street-common"
          ]);
          const missingTruckParts = INITIAL_PARTS_INVENTORY.filter(
            p => TRUCK_ADDITION_IDS.has(p.id) && !existingPartIds.has(p.id)
          );
          return [...normalized, ...missingTruckParts];
        }
      }
    } catch (e) {
      console.warn("Failed to load saved parts inventory:", e);
    }
    return INITIAL_PARTS_INVENTORY;
  });

  const [marketplacePartListings, setMarketplacePartListings] = useState<MarketplacePartListing[]>(() => {
    try {
      const saved = localStorage.getItem("genesis_market_part_listings");
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed.map((item: any) => {
            if (item?.currency === "IMX") {
              const rawPrice = Number(item.price || 1);
              return {
                ...item,
                currency: "CRYSTALS" as CurrencyCode,
                price: !Number.isInteger(rawPrice) || rawPrice < 20 ? Math.max(1, Math.round(rawPrice * 100)) : rawPrice
              };
            }
            return item;
          });
        }
      }
    } catch (e) {
      console.warn("Failed to load saved marketplace part listings:", e);
    }
    return INITIAL_MARKET_PART_LISTINGS;
  });

  const [vehicleProjects, setVehicleProjects] = useState<VehicleProject[]>(() => {
    try {
      const saved = localStorage.getItem("genesis_vehicle_projects");
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          const normalizedProjects = parsed.map((proj: VehicleProject) => ({
            ...proj,
            targetManufacturer: normalizeLegacyManufacturer(proj.targetManufacturer),
            targetModel: normalizeLegacyModel(proj.targetModel)
          }));
          const existingProjIds = new Set(normalizedProjects.map((p: VehicleProject) => p.id));
          const missingInitialProjects = INITIAL_VEHICLE_PROJECTS.filter(p => !existingProjIds.has(p.id));
          return [...normalizedProjects, ...missingInitialProjects];
        }
      }
    } catch (e) {
      console.warn("Failed to load saved vehicle projects:", e);
    }
    return INITIAL_VEHICLE_PROJECTS;
  });

  const [activeTab, setActiveTabState] = useState<string>("home");
  const [previousTab, setPreviousTab] = useState<string>("home");
  const [selectedVehicleId, setSelectedVehicleId] = useState<string | null>(null);
  const [racingPreferences, setRacingPreferences] = useState<RacingPreferences | null>(null);
  const [hqRenderMode, setHqRenderMode] = useState<boolean>(true);
  const [unlockedSpecializedParts, setUnlockedSpecializedParts] = useState<Record<string, number>>(() => {
    try {
      const saved = localStorage.getItem("genesis_unlocked_specialized_parts");
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && typeof parsed === "object") return parsed;
      }
    } catch {}
    // Seed 1 starter certificate so player can try equipping right away
    return { "spec-apex-vortex": 1 };
  });

  useEffect(() => {
    const t = window.setTimeout(() => {
      try {
        localStorage.setItem("genesis_unlocked_specialized_parts", JSON.stringify(unlockedSpecializedParts));
      } catch {}
    }, 350);
    return () => window.clearTimeout(t);
  }, [unlockedSpecializedParts]);

  const startRacing = (prefs?: RacingPreferences) => {
    if (prefs) {
      setRacingPreferences(prefs);
    }
    setActiveTabState("race");
  };

  // Auto-save vehicles and profile state (debounced to keep rapid garage edits & UI silky smooth)
  useEffect(() => {
    const t = window.setTimeout(() => {
      try {
        localStorage.setItem("genesis_vehicles", JSON.stringify(vehicles));
      } catch (e) {
        console.warn("Failed to persist vehicles state:", e);
      }
    }, 450);
    return () => window.clearTimeout(t);
  }, [vehicles]);

  useEffect(() => {
    const t = window.setTimeout(() => {
      try {
        localStorage.setItem("genesis_player_profile", JSON.stringify(playerProfile));
      } catch (e) {
        console.warn("Failed to persist profile state:", e);
      }
    }, 450);
    return () => window.clearTimeout(t);
  }, [playerProfile]);

  useEffect(() => {
    const t = window.setTimeout(() => {
      try {
        localStorage.setItem("genesis_crews", JSON.stringify(crews));
      } catch (e) {
        console.warn("Failed to persist crews state:", e);
      }
    }, 450);
    return () => window.clearTimeout(t);
  }, [crews]);

  useEffect(() => {
    try {
      if (myCrewId) {
        localStorage.setItem("genesis_my_crew_id", myCrewId);
      } else {
        localStorage.removeItem("genesis_my_crew_id");
      }
    } catch (e) {
      console.warn("Failed to persist my crew id:", e);
    }
  }, [myCrewId]);

  useEffect(() => {
    const t = window.setTimeout(() => {
      try {
        localStorage.setItem("genesis_friends", JSON.stringify(friends));
      } catch (e) {
        console.warn("Failed to persist friends state:", e);
      }
    }, 450);
    return () => window.clearTimeout(t);
  }, [friends]);

  useEffect(() => {
    const t = window.setTimeout(() => {
      try {
        localStorage.setItem("genesis_crew_invites", JSON.stringify(crewInvites));
      } catch (e) {
        console.warn("Failed to persist crew invites state:", e);
      }
    }, 450);
    return () => window.clearTimeout(t);
  }, [crewInvites]);

  useEffect(() => {
    const t = window.setTimeout(() => {
      try {
        localStorage.setItem("genesis_parts_inventory", JSON.stringify(partsInventory));
      } catch (e) {
        console.warn("Failed to persist parts inventory:", e);
      }
    }, 450);
    return () => window.clearTimeout(t);
  }, [partsInventory]);

  useEffect(() => {
    const t = window.setTimeout(() => {
      try {
        localStorage.setItem(
          "genesis_market_part_listings",
          JSON.stringify(marketplacePartListings)
        );
      } catch (e) {
        console.warn("Failed to persist marketplace part listings:", e);
      }
    }, 450);
    return () => window.clearTimeout(t);
  }, [marketplacePartListings]);

  useEffect(() => {
    const t = window.setTimeout(() => {
      try {
        localStorage.setItem("genesis_vehicle_projects", JSON.stringify(vehicleProjects));
      } catch (e) {
        console.warn("Failed to persist vehicle projects:", e);
      }
    }, 450);
    return () => window.clearTimeout(t);
  }, [vehicleProjects]);

  // ==========================================
  // DAILY MISSIONS STATE & LOGIC
  // ==========================================
  const [dailyMissions, setDailyMissions] = useState<DailyMission[]>(() => {
    try {
      const saved = localStorage.getItem("genesis_daily_missions");
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          const freshShowroomMission = INITIAL_DAILY_MISSIONS.find(m => m.id === "dm-imx-mint");
          return parsed.map((m: DailyMission) => {
            if (m.id === "dm-imx-mint" && freshShowroomMission) {
              return {
                ...m,
                title: freshShowroomMission.title,
                description: freshShowroomMission.description,
                unit: freshShowroomMission.unit,
                actionLabel: freshShowroomMission.actionLabel,
                reward: freshShowroomMission.reward
              };
            }
            return m;
          });
        }
      }
    } catch (e) {
      console.warn("Failed to load daily missions:", e);
    }
    return INITIAL_DAILY_MISSIONS;
  });

  const [dailyStreak, setDailyStreak] = useState<number>(() => {
    try {
      const saved = localStorage.getItem("genesis_daily_streak");
      if (saved) return Number(saved) || 5;
    } catch {}
    return 5;
  });

  const [isGrandBonusClaimed, setIsGrandBonusClaimed] = useState<boolean>(() => {
    try {
      return localStorage.getItem("genesis_grand_bonus_claimed") === "true";
    } catch {
      return false;
    }
  });

  useEffect(() => {
    const t = window.setTimeout(() => {
      try {
        localStorage.setItem("genesis_daily_missions", JSON.stringify(dailyMissions));
      } catch (e) {
        console.warn("Failed to persist daily missions:", e);
      }
    }, 450);
    return () => window.clearTimeout(t);
  }, [dailyMissions]);

  useEffect(() => {
    try {
      localStorage.setItem("genesis_daily_streak", String(dailyStreak));
    } catch {}
  }, [dailyStreak]);

  useEffect(() => {
    try {
      localStorage.setItem("genesis_grand_bonus_claimed", String(isGrandBonusClaimed));
    } catch {}
  }, [isGrandBonusClaimed]);

  // ==========================================
  // LEVEL & OWNERSHIP SCALED AI BOT CHALLENGES
  // ==========================================
  const [challengeProgressById, setChallengeProgressById] = useState<Record<string, number>>(() => {
    try {
      const saved = localStorage.getItem("genesis_bot_challenge_progress");
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && typeof parsed === "object") return parsed;
      }
    } catch {}
    return {};
  });

  const [claimedChallengeIds, setClaimedChallengeIds] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem("genesis_bot_challenge_claimed");
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {}
    return [];
  });

  useEffect(() => {
    try {
      localStorage.setItem("genesis_bot_challenge_progress", JSON.stringify(challengeProgressById));
    } catch {}
  }, [challengeProgressById]);

  useEffect(() => {
    try {
      localStorage.setItem("genesis_bot_challenge_claimed", JSON.stringify(claimedChallengeIds));
    } catch {}
  }, [claimedChallengeIds]);

  const ownedVehicles = useMemo(
    () => vehicles.filter(v => v.owner === "Player"),
    [vehicles]
  );

  const botChallenges = useMemo(
    () =>
      buildDynamicBotChallenges({
        playerLevel: playerProfile.level || 1,
        ownedVehicles,
        partsCount: partsInventory.length,
        progressById: challengeProgressById,
        claimedIds: claimedChallengeIds
      }),
    [playerProfile.level, ownedVehicles, partsInventory.length, challengeProgressById, claimedChallengeIds]
  );

  const launchChallengeRace = (challenge: BotChallenge, vehicle: Vehicle) => {
    const raceEvent = buildChallengeRaceEvent({
      challenge,
      playerVehicle: vehicle,
      playerName: playerProfile.username || "01 Nova"
    });
    setSelectedVehicleId(vehicle.id);
    startRacing({
      mode: "3d-grandprix",
      trackId: challenge.trackId,
      directLaunch: true,
      weather: "clear",
      raceEvent,
      challengeId: challenge.id
    });
  };

  const claimChallengeReward = (challengeId: string): { success: boolean; message: string } => {
    const challenge = botChallenges.find(c => c.id === challengeId);
    if (!challenge) {
      return { success: false, message: "Challenge not found." };
    }
    if (!challenge.isCompleted) {
      return { success: false, message: "Complete the AI bot race objective first." };
    }
    if (challenge.isClaimed) {
      return { success: false, message: "Challenge reward already claimed." };
    }

    const { rewards } = challenge;
    setPlayerProfile(prev => ({
      ...prev,
      credits: prev.credits + rewards.credits,
      fuel: (prev.fuel || 0) + rewards.fuel,
      xp: (prev.xp || 0) + rewards.xp
    }));

    if (rewards.part) {
      addSalvagePartToInventory({
        ...rewards.part,
        id: `challenge-part-${rewards.part.id}-${Date.now()}`
      });
    }

    setClaimedChallengeIds(prev => (prev.includes(challengeId) ? prev : [...prev, challengeId]));

    return {
      success: true,
      message: `Claimed +${rewards.credits.toLocaleString()} CR, +${rewards.fuel} FUEL & +${rewards.xp} XP!`
    };
  };

  const competeFuelMission = (params: {
    challenge: BotChallenge;
    vehicle: Vehicle;
    fuelCost: number;
    useOverboost?: boolean;
  }): FuelMissionResult => {
    const { challenge, vehicle, fuelCost, useOverboost = false } = params;
    if (!challenge.isUnlocked) {
      return { success: false, message: challenge.lockReason || "Sector locked. Meet qualification requirements first." };
    }

    const totalFuelSpent = useOverboost ? Math.round(fuelCost * 1.5) : fuelCost;
    if ((playerProfile.fuel || 0) < totalFuelSpent) {
      return {
        success: false,
        message: `Insufficient FUEL (${totalFuelSpent} FUEL needed, ${(playerProfile.fuel || 0).toLocaleString()} available).`
      };
    }

    const gridSize = challenge.aiGridSize || 10;
    const playerCpr = (vehicle.totalCPR || 760) + (useOverboost ? 32 : 0);
    const rivalBaseCpr = (vehicle.totalCPR || 760) + challenge.aiCprOffset;
    const cprEdge = playerCpr - rivalBaseCpr;
    const randomVariance = (Math.random() - 0.42) * 38;
    const scoreDelta = cprEdge + randomVariance;

    let rank = 1;
    if (scoreDelta >= 14) rank = 1;
    else if (scoreDelta >= 2) rank = 2;
    else if (scoreDelta >= -10) rank = 3;
    else if (scoreDelta >= -22) rank = 4;
    else rank = Math.min(gridSize, 5 + Math.floor(Math.random() * 3));

    const rankMultipliers = [1.0, 0.72, 0.52, 0.36, 0.24, 0.18, 0.14, 0.1, 0.08, 0.05];
    const basePurse = Math.round(challenge.rewards.credits * (useOverboost ? 1.35 : 1.0));
    const creditsWon = Math.max(350, Math.round((basePurse * (rankMultipliers[rank - 1] ?? 0.12)) / 25) * 25);
    const xpEarned = Math.max(120, Math.round(challenge.rewards.xp * (rank <= 3 ? 0.65 : 0.35)));

    const topSpeedMph = Math.round(
      (vehicle.topSpeed || 195) + (useOverboost ? 14 : 4) + Math.random() * 12
    );
    const lapTimeSec = Number(
      Math.max(32.5, (52 - Math.min(16, (playerCpr - 600) / 30)) + (rank - 1) * 0.45 + Math.random() * 0.6).toFixed(2)
    );

    setPlayerProfile(prev => ({
      ...prev,
      fuel: Math.max(0, (prev.fuel || 0) - totalFuelSpent),
      credits: prev.credits + creditsWon,
      xp: (prev.xp || 0) + xpEarned
    }));

    recordDailyMissionProgress("race_completed");
    recordDailyMissionProgress("top_speed", topSpeedMph);

    let missionProgressUpdated = false;
    if (rank <= challenge.targetRankMax && !challenge.isCompleted) {
      const nextCount = Math.min(challenge.targetCompletions, challenge.currentCompletions + 1);
      setChallengeProgressById(prev => ({
        ...prev,
        [challenge.id]: nextCount
      }));
      missionProgressUpdated = true;
    }

    return {
      success: true,
      message: `Finished P${rank}/${gridSize} on ${challenge.trackName}! Won +${creditsWon.toLocaleString()} CR for ${totalFuelSpent} FUEL.`,
      challengeId: challenge.id,
      rank,
      gridSize,
      creditsWon,
      fuelSpent: totalFuelSpent,
      xpEarned,
      lapTimeSec,
      topSpeedMph,
      missionProgressUpdated
    };
  };

  const resetChallengeProgress = () => {
    setChallengeProgressById({});
    setClaimedChallengeIds([]);
  };

  // ==========================================
  // TIMED CARBON BANK & MINTED FLEET DAILY SCHEDULE
  // ==========================================
  const [timedCarbonBank, setTimedCarbonBank] = useState<TimedCarbonBankState>(() => {
    try {
      const saved = localStorage.getItem("genesis_timed_carbon_bank");
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && typeof parsed.totalCredits === "number") {
          const totalCrystals =
            typeof parsed.totalCrystals === "number"
              ? Math.round(parsed.totalCrystals)
              : Math.round(Number(parsed.totalImx ?? 4.85) * 100);
          return {
            totalCredits: parsed.totalCredits,
            totalCrystals,
            racesSettled: Number(parsed.racesSettled || 0)
          };
        }
      }
    } catch {}
    return {
      totalCredits: 18450,
      totalCrystals: 485,
      racesSettled: 6
    };
  });

  useEffect(() => {
    try {
      localStorage.setItem("genesis_timed_carbon_bank", JSON.stringify(timedCarbonBank));
    } catch {}
  }, [timedCarbonBank]);

  const [dailyRaceSchedule, setDailyRaceSchedule] = useState<TrackRaceEvent[]>(() =>
    generateDailyMintedRaceSchedule(vehicles, playerProfile.username)
  );

  // Ensure every minted vehicle (including newly opened packs / factory mints) appears in >= 2 heats per day
  const mintedVehicleKeySignature = useMemo(
    () => vehicles.map((v) => `${v.id}:${v.owner}:${v.totalCPR}`).join("|"),
    [vehicles]
  );

  useEffect(() => {
    setDailyRaceSchedule((prev) => {
      if (prev.length === 0) {
        return generateDailyMintedRaceSchedule(vehicles, playerProfile.username);
      }
      const counts = new Map<string, number>();
      prev.forEach((ev) => {
        ev.roster.forEach((r) => {
          const vid = r.vehicleId || (r.tokenId ? `#${r.tokenId}` : undefined);
          if (vid) counts.set(vid, (counts.get(vid) || 0) + 1);
        });
      });
      const needsReschedule = vehicles.some((v) => (counts.get(v.id) || 0) < 2);
      if (!needsReschedule) return prev;

      const fresh = generateDailyMintedRaceSchedule(vehicles, playerProfile.username);
      // Preserve any live/upcoming races that currently hold user bets so active slips stay bound
      const betRaceIds = new Set(activeBets.map((b) => b.raceId));
      const preservedBetEvents = prev.filter((ev) => betRaceIds.has(ev.id));
      if (preservedBetEvents.length === 0) return fresh;

      const freshFiltered = fresh.filter((ev) => !betRaceIds.has(ev.id));
      return [...preservedBetEvents, ...freshFiltered];
    });
  }, [mintedVehicleKeySignature, playerProfile.username]);

  // Live broadcast & scheduled start clock ticker (1s on race-facing views, 10s step elsewhere to prevent global re-renders)
  const isRaceScheduleVisible =
    activeTab === "race" ||
    activeTab === "track" ||
    activeTab === "home" ||
    activeTab === "competitive";

  useEffect(() => {
    const stepSeconds = isRaceScheduleVisible ? 1 : 10;
    const timer = setInterval(() => {
      setDailyRaceSchedule((prev) =>
        prev.map((ev) => {
          if (ev.status === "upcoming") {
            const nextSec = ev.startsInSeconds - stepSeconds;
            if (nextSec <= 0) {
              return {
                ...ev,
                status: "live",
                startsInSeconds: 0,
                currentLap: 1,
                elapsedSeconds: 0,
                initialProgressRatio: 0
              };
            }
            return { ...ev, startsInSeconds: nextSec };
          }

          const nextElapsed = ev.elapsedSeconds + stepSeconds;
          const lapDuration = 45;
          const totalDuration = ev.totalLaps * lapDuration;
          const nextLap = Math.min(ev.totalLaps, Math.floor(nextElapsed / lapDuration) + 1);
          if (nextElapsed >= totalDuration) {
            const nextSlotMs = (ev.scheduledTimestampMs || Date.now()) + 24 * 60 * 1000;
            const secsUntilNext = Math.max(240, Math.round((nextSlotMs - Date.now()) / 1000));
            return {
              ...ev,
              status: "upcoming",
              scheduledTimestampMs: nextSlotMs,
              scheduledTimeLabel: formatScheduledClockTime(nextSlotMs),
              startsInSeconds: secsUntilNext,
              elapsedSeconds: 0,
              currentLap: 1,
              initialProgressRatio: 0,
              roster: releasePlayerFromRoster(ev.roster, ev.heatNumber)
            };
          }
          return {
            ...ev,
            elapsedSeconds: nextElapsed,
            currentLap: nextLap,
            initialProgressRatio: Math.min(0.95, nextElapsed / totalDuration)
          };
        })
      );
    }, stepSeconds * 1000);
    return () => clearInterval(timer);
  }, [isRaceScheduleVisible]);

  const claimRaceSlot = (
    raceId: string,
    vehicle?: Vehicle
  ): { success: boolean; message: string } => {
    const targetRace = dailyRaceSchedule.find((ev) => ev.id === raceId);
    if (!targetRace) {
      return { success: false, message: "Scheduled race not found." };
    }
    if (targetRace.status === "live") {
      return {
        success: false,
        message: "Race is already underway — ongoing races can only be watched, not entered."
      };
    }
    const chosenVehicle =
      vehicle ||
      vehicles.find((v) => v.id === selectedVehicleId) ||
      vehicles.find((v) => v.owner === "Player") ||
      vehicles[0];
    if (!chosenVehicle) {
      return { success: false, message: "No vehicle available in your garage." };
    }

    const protectedIds = activeBets
      .filter((b) => b.raceId === raceId)
      .map((b) => b.racerId);

    const alreadyIn = targetRace.roster.some((r) => r.isPlayer);
    const updatedRoster = injectPlayerIntoRoster(
      targetRace.roster,
      chosenVehicle,
      playerProfile.username || "You",
      protectedIds
    );
    const playerSlotIdx = updatedRoster.findIndex((r) => r.isPlayer);

    setDailyRaceSchedule((prev) =>
      prev.map((ev) => (ev.id === raceId ? { ...ev, roster: updatedRoster } : ev))
    );

    const gridPos = playerSlotIdx !== -1 ? `P${playerSlotIdx + 1}` : "Grid";
    return {
      success: true,
      message: alreadyIn
        ? `Updated your priority seat (${gridPos}) to #${chosenVehicle.tokenId} ${chosenVehicle.model}.`
        : `Priority slot ${gridPos} claimed for #${chosenVehicle.tokenId} ${chosenVehicle.model} (replaced Bot).`
    };
  };

  const releaseRaceSlot = (raceId: string) => {
    setDailyRaceSchedule((prev) =>
      prev.map((ev) =>
        ev.id === raceId && ev.status !== "live"
          ? { ...ev, roster: releasePlayerFromRoster(ev.roster, ev.heatNumber) }
          : ev
      )
    );
  };

  // ==========================================
  // RACE BETTING & PAYOUT SETTLEMENT
  // ==========================================
  const migrateSavedBets = (list: any[]): RaceBet[] =>
    list.map((b) => {
      const isLegacyImx = b?.currency === "IMX";
      const crystalPayout =
        typeof b?.crystalPayoutAmount === "number"
          ? Math.round(b.crystalPayoutAmount)
          : typeof b?.imxPayoutAmount === "number"
          ? Math.round(b.imxPayoutAmount * 100)
          : undefined;
      return {
        ...b,
        currency: isLegacyImx ? ("CRYSTALS" as const) : b.currency,
        amount: isLegacyImx && b.amount < 50 ? Math.max(1, Math.round(b.amount * 100)) : Math.round(b.amount || 0),
        potentialPayout:
          isLegacyImx && b.potentialPayout < 100
            ? Math.max(1, Math.round(b.potentialPayout * 100))
            : Math.round(b.potentialPayout || 0),
        payoutAmount:
          b.payoutAmount !== undefined
            ? isLegacyImx && b.payoutAmount < 100
              ? Math.max(1, Math.round(b.payoutAmount * 100))
              : Math.round(b.payoutAmount)
            : undefined,
        crystalPayoutAmount: crystalPayout,
        vehicleOwner:
          typeof b.vehicleOwner === "string" && b.vehicleOwner.startsWith("0x")
            ? `Pilot #${b.vehicleTokenId || 1000}`
            : b.vehicleOwner
      };
    });

  const [activeBets, setActiveBets] = useState<RaceBet[]>(() => {
    try {
      const saved = localStorage.getItem("genesis_active_race_bets");
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return migrateSavedBets(parsed);
      }
    } catch {}
    return [];
  });

  const [settledBets, setSettledBets] = useState<RaceBet[]>(() => {
    try {
      const saved = localStorage.getItem("genesis_settled_race_bets");
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return migrateSavedBets(parsed);
      }
    } catch {}
    return [];
  });

  useEffect(() => {
    try {
      localStorage.setItem("genesis_active_race_bets", JSON.stringify(activeBets));
    } catch {}
  }, [activeBets]);

  useEffect(() => {
    try {
      localStorage.setItem("genesis_settled_race_bets", JSON.stringify(settledBets));
    } catch {}
  }, [settledBets]);

  const placeRaceBet = (params: {
    raceId: string;
    trackId: string;
    trackName: string;
    racerId: string;
    racerDriver: string;
    racerColor: string;
    currency: "CR" | "CRYSTALS" | "FUEL";
    amount: number;
    odds: number;
    vehicleTokenId?: number;
    vehicleOwner?: string;
  }): { success: boolean; message: string; bet?: RaceBet } => {
    const cleanAmount = Math.floor(params.amount);

    if (!Number.isFinite(cleanAmount) || cleanAmount <= 0) {
      return { success: false, message: "Enter a valid wager amount greater than 0." };
    }

    if (params.currency === "CR" && playerProfile.credits < cleanAmount) {
      return { success: false, message: `Insufficient CR balance (${playerProfile.credits.toLocaleString()} CR available).` };
    }
    if (params.currency === "CRYSTALS" && (playerProfile.crystalBalance || 0) < cleanAmount) {
      return { success: false, message: `Insufficient Crystals (${Math.round(playerProfile.crystalBalance || 0).toLocaleString()} CRYSTALS available).` };
    }
    if (params.currency === "FUEL" && (playerProfile.fuel || 0) < cleanAmount) {
      return { success: false, message: `Insufficient FUEL balance (${(playerProfile.fuel || 0).toLocaleString()} FUEL available).` };
    }

    setPlayerProfile((prev) => ({
      ...prev,
      credits: params.currency === "CR" ? prev.credits - cleanAmount : prev.credits,
      crystalBalance:
        params.currency === "CRYSTALS"
          ? Math.max(0, Math.round((prev.crystalBalance || 0) - cleanAmount))
          : prev.crystalBalance,
      fuel: params.currency === "FUEL" ? Math.max(0, (prev.fuel || 0) - cleanAmount) : prev.fuel
    }));

    const potentialPayout = Math.round(cleanAmount * params.odds);

    const newBet: RaceBet = {
      id: `bet-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      raceId: params.raceId,
      trackId: params.trackId,
      trackName: params.trackName,
      racerId: params.racerId,
      racerDriver: params.racerDriver,
      racerColor: params.racerColor,
      vehicleTokenId: params.vehicleTokenId,
      vehicleOwner: params.vehicleOwner,
      currency: params.currency,
      amount: cleanAmount,
      odds: params.odds,
      potentialPayout,
      timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      status: "active"
    };

    setActiveBets((prev) => [newBet, ...prev]);

    // Add wager into the scheduled race's CR / Crystals total pool & racer's backing pool
    if (params.currency === "CR" || params.currency === "CRYSTALS") {
      setDailyRaceSchedule((prev) =>
        prev.map((ev) => {
          if (ev.id !== params.raceId) return ev;
          return {
            ...ev,
            poolCredits: params.currency === "CR" ? ev.poolCredits + cleanAmount : ev.poolCredits,
            poolCrystals:
              params.currency === "CRYSTALS"
                ? Math.round((ev.poolCrystals || 0) + cleanAmount)
                : ev.poolCrystals,
            roster: ev.roster.map((r) => {
              if (r.id !== params.racerId) return r;
              return {
                ...r,
                placedPoolCr:
                  params.currency === "CR"
                    ? (r.placedPoolCr || 0) + cleanAmount
                    : r.placedPoolCr,
                placedPoolCrystals:
                  params.currency === "CRYSTALS"
                    ? Math.round((r.placedPoolCrystals || 0) + cleanAmount)
                    : r.placedPoolCrystals
              };
            })
          };
        })
      );
    }

    const tokenSuffix = params.vehicleTokenId ? ` (#${params.vehicleTokenId})` : "";
    return {
      success: true,
      message: `Locked ${cleanAmount.toLocaleString()} ${params.currency} bet on ${params.racerDriver}${tokenSuffix} @ ${params.odds.toFixed(2)}x!`,
      bet: newBet
    };
  };

  const settleRaceResults = (params: {
    raceId: string;
    trackName: string;
    standings: RaceResultEntry[];
    isSpectatorOnly: boolean;
    challengeId?: string;
    poolCredits?: number;
    poolCrystals?: number;
  }): RaceSettlementSummary => {
    const { raceId, trackName, standings, isSpectatorOnly, challengeId } = params;

    // 1. Resolve total CR + Crystals placed on the race -> 10% Timed Carbon Bank, 90% Split Across Participating Racers
    // Missions / Bot Challenge races award Credits only (no Crystals); Crystal pools & payouts apply strictly on scheduled public races.
    const isPublicScheduledRace = !challengeId;
    const matchedRace = dailyRaceSchedule.find((ev) => ev.id === raceId);
    const totalPoolCr = params.poolCredits ?? matchedRace?.poolCredits ?? 24000;
    const totalPoolCrystals = isPublicScheduledRace ? (params.poolCrystals ?? matchedRace?.poolCrystals ?? 360) : 0;
    const split = calculateRacePoolSplit(totalPoolCr, totalPoolCrystals, Math.max(1, standings.length));

    setTimedCarbonBank((prev) => ({
      totalCredits: prev.totalCredits + split.bankCutCr,
      totalCrystals: Math.round((prev.totalCrystals || 0) + split.bankCutCrystals),
      racesSettled: prev.racesSettled + 1
    }));

    const standingsWithPurse: RaceResultEntry[] = standings.map((entry, idx) => {
      const rankSplit = split.perRank[entry.rank - 1] ?? split.perRank[idx] ?? { credits: 0, crystals: 0 };
      return {
        ...entry,
        participantPayoutCr: rankSplit.credits,
        participantPayoutCrystals: isPublicScheduledRace ? rankSplit.crystals : 0
      };
    });

    // Owned vehicles participating in this race receive their share of the 90% racer split (whether driven or watched live)
    const ownedParticipatingEntries = standingsWithPurse.filter(
      (s) => s.isPlayer || s.isPlayerOwned
    );
    const ownedCarsSplitCr = ownedParticipatingEntries.reduce(
      (sum, s) => sum + (s.participantPayoutCr || 0),
      0
    );
    const ownedCarsSplitCrystals = isPublicScheduledRace
      ? Math.round(
          ownedParticipatingEntries.reduce(
            (sum, s) => sum + (s.participantPayoutCrystals || 0),
            0
          )
        )
      : 0;

    const playerEntry = standingsWithPurse.find((s) => s.isPlayer);
    const participantFuelByRank = [120, 80, 55, 35, 25, 20, 15, 12, 10, 8];
    const participantRank = !isSpectatorOnly && playerEntry ? playerEntry.rank : undefined;

    const participantRewardCredits =
      ownedCarsSplitCr > 0
        ? ownedCarsSplitCr
        : !isSpectatorOnly && playerEntry
        ? playerEntry.participantPayoutCr || 0
        : 0;
    const participantRewardCrystals = isPublicScheduledRace
      ? ownedCarsSplitCrystals > 0
        ? ownedCarsSplitCrystals
        : !isSpectatorOnly && playerEntry
        ? playerEntry.participantPayoutCrystals || 0
        : 0
      : 0;
    const participantRewardFuel = participantRank
      ? participantFuelByRank[participantRank - 1] ?? 10
      : 0;
    const participantRewardXp = participantRank
      ? Math.max(120, 650 - (participantRank - 1) * 55)
      : 75;

    // 2. Placement-based Betting Payout Multipliers (CR, CRYSTALS, FUEL) — plus Crystal pool dividends on winning public race bets
    const roundBetPayout = (_currency: "CR" | "CRYSTALS" | "FUEL", raw: number): number =>
      Math.round(raw);

    const getBetPayoutForRank = (bet: RaceBet, rank: number): number => {
      const fullWin = bet.amount * bet.odds;
      if (rank === 1) return roundBetPayout(bet.currency, fullWin);
      if (rank === 2)
        return roundBetPayout(
          bet.currency,
          Math.max(bet.amount * 1.1, fullWin * 0.55)
        );
      if (rank === 3)
        return roundBetPayout(
          bet.currency,
          Math.max(bet.amount * 0.75, fullWin * 0.3)
        );
      if (rank === 4) return roundBetPayout(bet.currency, bet.amount * 0.4);
      if (rank === 5) return roundBetPayout(bet.currency, bet.amount * 0.2);
      return 0;
    };

    const matchingBets = activeBets.filter((b) => b.raceId === raceId);
    const remainingBets = activeBets.filter((b) => b.raceId !== raceId);

    let totalBetPayoutCr = 0;
    let totalBetPayoutCrystals = 0;
    let totalBetPayoutFuel = 0;

    const settledForRace: RaceBet[] = matchingBets.map((bet) => {
      const matchedStanding = standingsWithPurse.find(
        (s) =>
          s.id === bet.racerId ||
          s.driver === bet.racerDriver ||
          (bet.vehicleTokenId && s.tokenId === bet.vehicleTokenId)
      );
      const finalRank = matchedStanding?.rank ?? 10;
      const payoutAmount = getBetPayoutForRank(bet, finalRank);

      let crystalPayoutAmount = 0;
      if (isPublicScheduledRace && payoutAmount > 0) {
        if (bet.currency === "CRYSTALS") {
          crystalPayoutAmount = payoutAmount;
        } else if (finalRank <= 5) {
          const crEq = bet.currency === "CR" ? bet.amount : bet.amount * 40;
          const rankMult =
            finalRank === 1
              ? 0.45
              : finalRank === 2
              ? 0.25
              : finalRank === 3
              ? 0.14
              : finalRank === 4
              ? 0.08
              : 0.04;
          crystalPayoutAmount = Math.round(
            Math.min(
              Math.max(5, totalPoolCrystals * 0.45),
              (crEq / 25) * bet.odds * rankMult
            )
          );
        }
      }

      if (bet.currency === "CR") totalBetPayoutCr += payoutAmount;
      else if (bet.currency === "FUEL") totalBetPayoutFuel += payoutAmount;

      if (crystalPayoutAmount > 0) {
        totalBetPayoutCrystals += Math.round(crystalPayoutAmount);
      }

      return {
        ...bet,
        status: "settled" as const,
        finalRank,
        payoutAmount,
        crystalPayoutAmount
      };
    });

    if (matchingBets.length > 0) {
      setActiveBets(remainingBets);
      setSettledBets((prev) => [...settledForRace, ...prev].slice(0, 30));
    }

    // Credit player balance for owned fleet / participant placement & settled bets (CR + CRYSTALS + FUEL)
    setPlayerProfile((prev) => ({
      ...prev,
      credits: prev.credits + participantRewardCredits + totalBetPayoutCr,
      crystalBalance: Math.round(
        (prev.crystalBalance || 0) + participantRewardCrystals + totalBetPayoutCrystals
      ),
      fuel: (prev.fuel || 0) + participantRewardFuel + totalBetPayoutFuel,
      xp: (prev.xp || 0) + participantRewardXp
    }));

    if (!isSpectatorOnly) {
      recordDailyMissionProgress("race_completed");
      if (playerEntry) {
        recordDailyMissionProgress("top_speed", playerEntry.speedMph);
      }
    }

    // 3. Evaluate Daily / Weekly AI Bot Challenge Progression
    let challengeTitle: string | undefined;
    let challengeProgressUpdated = false;
    let challengeCompletedNow = false;
    if (!isSpectatorOnly && challengeId && participantRank !== undefined) {
      const matchedChallenge = botChallenges.find((c) => c.id === challengeId);
      if (matchedChallenge) {
        challengeTitle = matchedChallenge.title;
        if (
          participantRank <= matchedChallenge.targetRankMax &&
          !matchedChallenge.isCompleted
        ) {
          const nextCount = Math.min(
            matchedChallenge.targetCompletions,
            matchedChallenge.currentCompletions + 1
          );
          setChallengeProgressById((prev) => ({
            ...prev,
            [challengeId]: nextCount
          }));
          challengeProgressUpdated = true;
          challengeCompletedNow = nextCount >= matchedChallenge.targetCompletions;
        }
      }
    }

    return {
      raceId,
      trackName,
      isSpectatorOnly,
      participantRank,
      participantRewardCredits,
      participantRewardCrystals,
      participantRewardFuel,
      participantRewardXp,
      totalPoolCr: split.totalCr,
      totalPoolCrystals: split.totalCrystals,
      bankCutCr: split.bankCutCr,
      bankCutCrystals: split.bankCutCrystals,
      racerSplitCr: split.racerSplitCr,
      racerSplitCrystals: split.racerSplitCrystals,
      ownedCarsSplitCr,
      ownedCarsSplitCrystals,
      settledBets: settledForRace,
      totalBetPayoutCr,
      totalBetPayoutCrystals,
      totalBetPayoutFuel,
      standings: standingsWithPurse,
      challengeId,
      challengeTitle,
      challengeProgressUpdated,
      challengeCompletedNow
    };
  };

  const recordDailyMissionProgress = (
    action: "race_completed" | "top_speed" | "drag_reaction" | "tune_part" | "cosmetics_updated" | "storefront_mint",
    value?: number
  ) => {
    setDailyMissions(prev => {
      let anyChanged = false;
      const next = prev.map(mission => {
        if (mission.isCompleted) return mission;

        let newProgress = mission.currentProgress;
        let isCompleted = false;

        if (action === "top_speed" && mission.id === "dm-speed-demon") {
          newProgress = Math.max(mission.currentProgress, Math.round(value || 0));
          isCompleted = newProgress >= mission.targetGoal;
        } else if (action === "race_completed" && mission.id === "dm-grandprix-podium") {
          newProgress = Math.min(mission.targetGoal, mission.currentProgress + 1);
          isCompleted = newProgress >= mission.targetGoal;
        } else if (action === "drag_reaction" && mission.id === "dm-drag-reaction") {
          if (value !== undefined && value <= 0.25) {
            newProgress = 1;
            isCompleted = true;
          }
        } else if (action === "tune_part" && mission.id === "dm-cpr-tuning") {
          newProgress = Math.min(mission.targetGoal, mission.currentProgress + 1);
          isCompleted = newProgress >= mission.targetGoal;
        } else if (action === "cosmetics_updated" && mission.id === "dm-cosmetic-livery") {
          newProgress = Math.min(mission.targetGoal, mission.currentProgress + 1);
          isCompleted = newProgress >= mission.targetGoal;
        } else if (action === "storefront_mint" && mission.id === "dm-imx-mint") {
          newProgress = Math.min(mission.targetGoal, mission.currentProgress + 1);
          isCompleted = newProgress >= mission.targetGoal;
        }

        if (newProgress !== mission.currentProgress || isCompleted !== mission.isCompleted) {
          anyChanged = true;
          return {
            ...mission,
            currentProgress: newProgress,
            isCompleted: isCompleted || newProgress >= mission.targetGoal
          };
        }
        return mission;
      });
      return anyChanged ? next : prev;
    });
  };

  const simulateCompleteMission = (missionId: string) => {
    setDailyMissions(prev => prev.map(m => {
      if (m.id === missionId) {
        return {
          ...m,
          currentProgress: m.targetGoal,
          isCompleted: true
        };
      }
      return m;
    }));
  };

  const claimDailyMissionReward = (missionId: string): { success: boolean; message: string; reward?: DailyMissionReward } => {
    const mission = dailyMissions.find(m => m.id === missionId);
    if (!mission) {
      return { success: false, message: "Mission not found." };
    }
    if (!mission.isCompleted) {
      return { success: false, message: "Mission objective not yet reached." };
    }
    if (mission.isClaimed) {
      return { success: false, message: "Reward has already been claimed." };
    }

    const { reward } = mission;

    setPlayerProfile(prev => ({
      ...prev,
      credits: prev.credits + (reward.credits || 0),
      fuel: (prev.fuel || 1200) + (reward.fuel || 0),
      xp: (prev.xp || 0) + (reward.xp || 0)
    }));

    if (reward.part) {
      addSalvagePartToInventory({
        ...reward.part,
        id: `reward-${reward.part.id}-${Date.now()}`
      });
    }

    setDailyMissions(prev => prev.map(m => m.id === missionId ? { ...m, isClaimed: true } : m));

    return {
      success: true,
      message: `Reward Claimed! +${(reward.credits || 0).toLocaleString()} CR${reward.part ? ` & exclusive ${reward.part.name}` : ""}!`,
      reward
    };
  };

  const claimGrandDailyBonus = (): { success: boolean; message: string } => {
    const completedCount = dailyMissions.filter(m => m.isCompleted).length;
    if (completedCount < 4) {
      return { success: false, message: "Complete at least 4 missions to unlock the Grand Daily Bonus crate!" };
    }
    if (isGrandBonusClaimed) {
      return { success: false, message: "Grand Bonus crate already claimed for today!" };
    }

    setPlayerProfile(prev => ({
      ...prev,
      credits: prev.credits + GRAND_BONUS_REWARD.credits,
      fuel: (prev.fuel || 1200) + GRAND_BONUS_REWARD.fuel,
      xp: (prev.xp || 0) + GRAND_BONUS_REWARD.xp
    }));

    addSalvagePartToInventory({
      ...GRAND_BONUS_REWARD.part,
      id: `grand-bonus-${Date.now()}`
    });

    setIsGrandBonusClaimed(true);
    setDailyStreak(prev => prev + 1);

    return {
      success: true,
      message: `Grand Daily Protocol Cleared! +${GRAND_BONUS_REWARD.credits.toLocaleString()} CR, +${GRAND_BONUS_REWARD.fuel} FUEL & ${GRAND_BONUS_REWARD.part.name} added to inventory!`
    };
  };

  const resetDailyMissions = () => {
    setDailyMissions(INITIAL_DAILY_MISSIONS);
    setIsGrandBonusClaimed(false);
  };

  const setActiveTab = (tab: string) => {
    setActiveTabState((prev) => {
      if (prev !== tab && prev !== "notifications" && prev !== "pilot-locker") {
        setPreviousTab(prev);
      }
      return tab;
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const goBackTab = () => {
    setActiveTabState(previousTab || "home");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  // Pilot Telemetry Vault connection
  const connectWallet = (walletType: "PilotVault" = "PilotVault") => {
    setPlayerProfile(prev => ({
      ...prev,
      walletConnected: true,
      walletType,
      walletAddress: "TC-PILOT-01",
      crystalBalance: (prev.crystalBalance || 0) > 0 ? Math.round(prev.crystalBalance) : 850
    }));
  };

  const disconnectWallet = () => {
    setPlayerProfile(prev => ({
      ...prev,
      walletConnected: false,
      walletType: "None",
      walletAddress: undefined
    }));
  };

  // Purchase vehicle (Card OR Crystals)
  const purchaseVehicle = (vehicleId: string, paymentMethod: "crypto" | "stripe"): boolean => {
    const targetIdx = vehicles.findIndex(v => v.id === vehicleId);
    if (targetIdx === -1) return false;
    const vehicle = vehicles[targetIdx];

    const price = Math.round(vehicle.listPrice || 150);

    if (paymentMethod === "crypto") {
      if ((playerProfile.crystalBalance || 0) < price) {
        return false;
      }
      // Deduct balance
      setPlayerProfile(prev => ({
        ...prev,
        crystalBalance: Math.max(0, Math.round((prev.crystalBalance || 0) - price))
      }));
    } else {
      // Card checkout simulation
      setPlayerProfile(prev => ({
        ...prev,
        credits: prev.credits > 200 ? prev.credits - 100 : prev.credits
      }));
    }

    // Transfer ownership to player
    const updatedVehicles = [...vehicles];
    const originalOwner = vehicle.owner;
    
    updatedVehicles[targetIdx] = {
      ...vehicle,
      owner: "Player",
      isListed: false,
      listPrice: undefined,
      history: [
        {
          id: `tx-sale-${Date.now()}`,
          tokenId: vehicle.tokenId,
          type: "Sale",
          from: originalOwner,
          to: playerProfile.walletAddress || "Player",
          price,
          currency: paymentMethod === "crypto" ? "CRYSTALS" : "USD",
          timestamp: new Date().toISOString()
        },
        ...vehicle.history
      ]
    };

    setVehicles(updatedVehicles);
    return true;
  };

  // List a vehicle for sale on the player driven trading floor
  const listVehicle = (
    vehicleId: string,
    price: number,
    currency: "CRYSTALS" | "Credits" = "CRYSTALS"
  ) => {
    const cleanPrice = Math.max(1, Math.round(price));
    setVehicles(prev => prev.map(v => {
      if (v.id === vehicleId) {
        return {
          ...v,
          isListed: true,
          listPrice: cleanPrice,
          listCurrency: currency,
          history: [
            {
              id: `tx-list-${Date.now()}`,
              tokenId: v.tokenId,
              type: "Listing",
              from: "Player",
              to: "Trading Floor",
              price: cleanPrice,
              currency,
              timestamp: new Date().toISOString()
            },
            ...v.history
          ]
        };
      }
      return v;
    }));
  };

  // Cancel/Unlist listing
  const unlistVehicle = (vehicleId: string) => {
    setVehicles(prev => prev.map(v => {
      if (v.id === vehicleId) {
        return {
          ...v,
          isListed: false,
          listPrice: undefined,
          history: [
            {
              id: `tx-unlist-${Date.now()}`,
              tokenId: v.tokenId,
              type: "Transfer", // back to player state
              from: "Marketplace",
              to: "Player",
              timestamp: new Date().toISOString()
            },
            ...v.history
          ]
        };
      }
      return v;
    }));
  };

  // Upgrade part inside Garage (cost is deducted from CR credits!)
  const installPart = (vehicleId: string, partKey: keyof VehicleParts, level: any) => {
    // Upgrades cost Credits (CR) depending on level
    const costMap: Record<string, number> = {
      "Stock": 0,
      "Street": 1200,
      "Sport": 2800,
      "Race": 5500,
      "Exotic": 12000
    };
    const cost = costMap[level] || 0;

    if (playerProfile.credits < cost) {
      alert("Insufficient CR (Credits)! Compete in multiplayer races to earn more.");
      return;
    }

    setPlayerProfile(prev => ({
      ...prev,
      credits: prev.credits - cost
    }));

    setVehicles(prev => prev.map(v => {
      if (v.id === vehicleId) {
        const updatedParts = { ...v.parts, [partKey]: level };
        const specBonus = (v.specializedPartIds || []).reduce((acc, spId) => {
          const found = MANUFACTURER_SPECIALIZED_PARTS.find(sp => sp.id === spId);
          return acc + (found?.cprBonus || 0);
        }, 0);
        const { total, engine, drivetrain, handling } = calculateCPR(v.baseCPR, updatedParts, specBonus);
        
        return {
          ...v,
          parts: updatedParts,
          totalCPR: total,
          stats: { engine, drivetrain, handling }
        };
      }
      return v;
    }));

    recordDailyMissionProgress("tune_part");
  };

  // Paint & visual options updates (free or cheap)
  const updateCosmetics = (vehicleId: string, updates: Partial<VehicleCosmetics>) => {
    setVehicles(prev => prev.map(v => {
      if (v.id === vehicleId) {
        return {
          ...v,
          cosmetics: {
            ...v.cosmetics,
            ...updates
          }
        };
      }
      return v;
    }));

    recordDailyMissionProgress("cosmetics_updated");
  };

  // Place bids/offers
  const placeBid = (vehicleId: string, bidAmount: number) => {
    const cleanBid = Math.max(1, Math.round(bidAmount));
    setVehicles(prev => prev.map(v => {
      if (v.id === vehicleId) {
        return {
          ...v,
          history: [
            {
              id: `tx-bid-${Date.now()}`,
              tokenId: v.tokenId,
              type: "Bid",
              from: playerProfile.walletAddress || "Player",
              to: v.owner,
              price: cleanBid,
              currency: "CRYSTALS",
              timestamp: new Date().toISOString()
            },
            ...v.history
          ]
        };
      }
      return v;
    }));
  };

  // Crew Creation
  const createCrew = (name: string, tag: string, desc: string, emblem: string = "⚡", accentColor: string = "#ef4444") => {
    const newCrewId = `crew-${Date.now()}`;
    const newCrew: Crew = {
      id: newCrewId,
      name,
      tag: tag.toUpperCase().slice(0, 4),
      logoUrl: emblem,
      accentColor,
      membersCount: 1,
      territoryRank: crews.length + 1,
      totalReputation: 2500,
      leader: playerProfile.username,
      description: desc,
      crewGarage: vehicles.filter(v => v.owner === "Player"),
      members: [
        {
          id: `mem-${Date.now()}`,
          username: playerProfile.username,
          role: "Leader",
          joinedDate: "Just now",
          repContributed: 2500,
          activeCar: vehicles.find(v => v.owner === "Player")?.model || "Kestrel 667 GT2",
          avatarUrl: playerProfile.avatarUrl,
          isOnline: true
        }
      ]
    };
    setCrews(prev => [...prev, newCrew]);
    setMyCrewId(newCrewId);
  };

  // Join Crew
  const joinCrew = (crewId: string) => {
    setMyCrewId(crewId);
    setCrews(prev => prev.map(c => {
      if (c.id === crewId) {
        const alreadyMember = c.members?.some(m => m.username === playerProfile.username);
        const existingMembers = c.members || [];
        const updatedMembers: CrewMember[] = alreadyMember 
          ? existingMembers 
          : [
              ...existingMembers,
              {
                id: `mem-${Date.now()}`,
                username: playerProfile.username,
                role: "Driver",
                joinedDate: "Today",
                repContributed: 1500,
                activeCar: vehicles.find(v => v.owner === "Player")?.model || "Kestrel 667 GT2",
                avatarUrl: playerProfile.avatarUrl,
                isOnline: true
              }
            ];

        return {
          ...c,
          membersCount: alreadyMember ? c.membersCount : c.membersCount + 1,
          totalReputation: c.totalReputation + 1500,
          members: updatedMembers
        };
      }
      return c;
    }));
  };

  const leaveCrew = () => {
    if (!myCrewId) return;
    const oldCrewId = myCrewId;
    setMyCrewId(null);
    setCrews(prev => prev.map(c => {
      if (c.id === oldCrewId) {
        return {
          ...c,
          membersCount: Math.max(1, c.membersCount - 1),
          members: c.members?.filter(m => m.username !== playerProfile.username)
        };
      }
      return c;
    }));
  };

  // Add Friend
  const addFriend = (username: string, driverTag?: string): boolean => {
    if (!username.trim()) return false;
    const trimmed = username.trim();
    if (friends.some(f => f.username.toLowerCase() === trimmed.toLowerCase())) {
      return false;
    }
    const tag = driverTag || `#FF-${Math.floor(10 + Math.random() * 90)}`;
    const randomId = Math.floor(1 + Math.random() * 50);
    const pad = String(randomId).padStart(2, '0');
    const newFriend: Friend = {
      id: `f-${Date.now()}`,
      username: trimmed,
      driverTag: tag,
      level: Math.floor(15 + Math.random() * 35),
      rep: Math.floor(8000 + Math.random() * 15000),
      status: "online",
      avatarUrl: `/avatars/${pad}_racer.jpg`,
      favoriteCar: "Kestrel 667 GT2"
    };
    setFriends(prev => [newFriend, ...prev]);
    return true;
  };

  // Update Player Avatar
  const updatePlayerAvatar = (avatarUrl: string, username?: string) => {
    setPlayerProfile(prev => {
      const updated = {
        ...prev,
        avatarUrl,
        username: username || prev.username
      };
      try {
        localStorage.setItem("genesis_player_profile", JSON.stringify(updated));
      } catch (e) {
        console.warn("Failed to persist avatar:", e);
      }
      return updated;
    });
  };

  // Unlock single racer
  const unlockRacer = (racerId: number) => {
    setPlayerProfile(prev => {
      const current = prev.unlockedRacerIds || [1, 2, 3, 4, 5, 6, 7, 8];
      if (current.includes(racerId)) return prev;
      const updated = {
        ...prev,
        unlockedRacerIds: [...current, racerId]
      };
      try {
        localStorage.setItem("genesis_player_profile", JSON.stringify(updated));
      } catch (e) {
        console.warn("Failed to persist unlocked racer:", e);
      }
      return updated;
    });
  };

  // Unlock all 50 racers (VIP / test mode)
  const unlockAllRacers = () => {
    const allIds = Array.from({ length: 50 }, (_, i) => i + 1);
    setPlayerProfile(prev => {
      const updated = {
        ...prev,
        unlockedRacerIds: allIds
      };
      try {
        localStorage.setItem("genesis_player_profile", JSON.stringify(updated));
      } catch (e) {
        console.warn("Failed to persist all unlocked racers:", e);
      }
      return updated;
    });
  };

  // Claim Achievement and grant corresponding racers + XP
  const claimAchievement = (achievementId: string) => {
    setPlayerProfile(prev => {
      const claimed = prev.claimedAchievementIds || [];
      if (claimed.includes(achievementId)) return prev;

      const ach = ACHIEVEMENT_UNLOCKS.find(a => a.id === achievementId);
      const newRacers = ach ? ach.unlockedRacerIds : [];
      const currentUnlocked = prev.unlockedRacerIds || [1, 2, 3, 4, 5, 6, 7, 8];
      const mergedUnlocked = Array.from(new Set([...currentUnlocked, ...newRacers]));

      const updated = {
        ...prev,
        claimedAchievementIds: [...claimed, achievementId],
        unlockedRacerIds: mergedUnlocked,
        achievementsCount: (prev.achievementsCount || 0) + 1,
        xp: (prev.xp || 0) + 1500,
        credits: (prev.credits || 0) + 2500
      };

      try {
        localStorage.setItem("genesis_player_profile", JSON.stringify(updated));
      } catch (e) {
        console.warn("Failed to persist claimed achievement:", e);
      }
      return updated;
    });
  };

  // Remove Friend
  const removeFriend = (friendId: string) => {
    setFriends(prev => prev.filter(f => f.id !== friendId));
  };

  // Send Crew Invite to a friend or driver
  const sendCrewInvite = (toUsername: string, crewId: string) => {
    const targetCrew = crews.find(c => c.id === crewId);
    if (!targetCrew) return;

    const newInvite: CrewInvite = {
      id: `inv-${Date.now()}`,
      crewId: targetCrew.id,
      crewName: targetCrew.name,
      crewTag: targetCrew.tag,
      fromUser: playerProfile.username,
      toUser: toUsername,
      timestamp: "Just now",
      status: "pending"
    };
    setCrewInvites(prev => [newInvite, ...prev]);
  };

  // Accept incoming invite
  const acceptCrewInvite = (inviteId: string) => {
    const invite = crewInvites.find(i => i.id === inviteId);
    if (!invite) return;

    joinCrew(invite.crewId);
    setCrewInvites(prev => prev.map(i => i.id === inviteId ? { ...i, status: "accepted" as const } : i));
  };

  // Decline incoming invite
  const declineCrewInvite = (inviteId: string) => {
    setCrewInvites(prev => prev.filter(i => i.id !== inviteId));
  };

  // Add Salvage Part directly to player inventory
  const addSalvagePartToInventory = (part: SalvagePart) => {
    setPartsInventory(prev => [part, ...prev]);
  };

  // Disassemble / Part Out a Vehicle into component parts
  const disassembleVehicle = (vehicleId: string): { success: boolean; partsCount: number; message: string } => {
    const target = vehicles.find(v => v.id === vehicleId);
    if (!target) {
      return { success: false, partsCount: 0, message: "Vehicle not found in inventory." };
    }

    // Determine archetype and engine
    const mLow = (target.manufacturer || "").toLowerCase();
    const archetype = mLow.includes("kaze") || mLow.includes("scion") ? "scion_tuner" :
      mLow.includes("kranz") || mLow.includes("bmw") ? "bmw_gt" :
      mLow.includes("verona") || mLow.includes("ferrari") ? "ferrari_berlinetta" :
      mLow.includes("hoshino") || mLow.includes("nissan") ? "nissan_gtr" :
      mLow.includes("tetsuo") || mLow.includes("kurogane") ? "jdm_tuner" :
      mLow.includes("vettori") || mLow.includes("bellini") || mLow.includes("centurion") ? "italian_super" :
      mLow.includes("caliber") || mLow.includes("ironclad") || mLow.includes("bolt") ? "truck_sport" :
      mLow.includes("hellion") || mLow.includes("riot") || mLow.includes("renegade") || mLow.includes("outlaw") ? "truck_trophy" :
      mLow.includes("kyber") || mLow.includes("kinetix") || mLow.includes("spire") ? "cyber_hyper" :
      mLow.includes("bruckner") || mLow.includes("zeller") || mLow.includes("enigma") ? "boxer_track" : "gt3_prototype";

    const timestamp = Date.now();
    const generatedParts: SalvagePart[] = [
      // Chassis
      {
        id: `salv-chassis-${timestamp}`,
        name: `${target.manufacturer} ${target.model} Lightweight Monocoque`,
        category: "chassis",
        rarity: target.rarity || "Rare",
        manufacturer: target.manufacturer,
        compatibleArchetype: archetype,
        level: target.parts.engine || "Sport",
        cprContribution: Math.round(target.baseCPR * 0.22),
        description: `Precision-machined structural chassis salvaged from ${target.manufacturer} ${target.model}.`,
        iconName: "Shield",
        valueCredits: Math.round(target.baseCPR * 12),
        obtainedFrom: `Disassembled ${target.manufacturer} ${target.model} (#${target.tokenId})`
      },
      // Engine Block
      {
        id: `salv-engine-${timestamp + 1}`,
        name: `${target.manufacturer} ${target.engineType || "Twin-Turbo V6"} Core`,
        category: "engine",
        rarity: target.rarity === "Legendary" ? "Legendary" : "Epic",
        manufacturer: target.manufacturer,
        engineType: target.engineType || "Twin-Turbo V6",
        level: target.parts.engine || "Race",
        cprContribution: Math.round(target.baseCPR * 0.32),
        horsepowerBoost: target.horsepower || 750,
        description: `High-compression powerplant block extracted from ${target.model}.`,
        iconName: "Flame",
        valueCredits: Math.round(target.baseCPR * 18),
        obtainedFrom: `Disassembled ${target.manufacturer} ${target.model}`
      },
      // Forced Induction
      {
        id: `salv-fi-${timestamp + 2}`,
        name: `${target.parts.forcedInduction !== "None" ? target.parts.forcedInduction : "High-Flow Velocity Induction"} Module`,
        category: "forced_induction",
        rarity: target.parts.forcedInductionLevel === "Exotic" ? "Legendary" : "Epic",
        level: target.parts.forcedInductionLevel || "Sport",
        cprContribution: Math.round(target.baseCPR * 0.12),
        horsepowerBoost: target.parts.forcedInduction !== "None" ? 140 : 60,
        description: `Boost induction assembly with precision wastegates.`,
        iconName: "Flame",
        valueCredits: Math.round(target.baseCPR * 8),
        obtainedFrom: `Disassembled ${target.manufacturer} ${target.model}`
      },
      // Transmission
      {
        id: `salv-trans-${timestamp + 3}`,
        name: `${target.parts.transmission} Spec Motorsport Transmission`,
        category: "transmission",
        rarity: target.parts.transmission === "Exotic" ? "Legendary" : "Epic",
        level: target.parts.transmission || "Sport",
        cprContribution: Math.round(target.baseCPR * 0.11),
        description: `Gearbox unit with close-ratio straight-cut gears.`,
        iconName: "Gauge",
        valueCredits: Math.round(target.baseCPR * 7),
        obtainedFrom: `Disassembled ${target.manufacturer} ${target.model}`
      },
      // Suspension
      {
        id: `salv-susp-${timestamp + 4}`,
        name: `${target.parts.suspension} Adjustable Track Dampers`,
        category: "suspension",
        rarity: "Epic",
        level: target.parts.suspension || "Sport",
        cprContribution: Math.round(target.baseCPR * 0.10),
        description: `Inverted nitrogen coilovers for track agility.`,
        iconName: "Sliders",
        valueCredits: Math.round(target.baseCPR * 6),
        obtainedFrom: `Disassembled ${target.manufacturer} ${target.model}`
      },
      // Brakes
      {
        id: `salv-brake-${timestamp + 5}`,
        name: `${target.parts.brakeRotors} Floating Rotors & Calipers`,
        category: "brakes",
        rarity: "Epic",
        level: target.parts.brakeRotors || "Sport",
        cprContribution: Math.round(target.baseCPR * 0.09),
        description: `Heat-dissipating ventilated brake package.`,
        iconName: "Disc",
        valueCredits: Math.round(target.baseCPR * 5),
        obtainedFrom: `Disassembled ${target.manufacturer} ${target.model}`
      },
      // Aero Kit
      {
        id: `salv-aero-${timestamp + 6}`,
        name: `${target.cosmetics.spoiler !== "none" ? target.cosmetics.spoiler : "Carbon Ground Effects"} Aero Package`,
        category: "aero",
        rarity: "Epic",
        level: "Race",
        cprContribution: Math.round(target.baseCPR * 0.08),
        description: `High-downforce aerodynamic wing and front splitter setup.`,
        iconName: "Layers",
        valueCredits: Math.round(target.baseCPR * 6),
        obtainedFrom: `Disassembled ${target.manufacturer} ${target.model}`
      },
      // Wheels
      {
        id: `salv-wheel-${timestamp + 7}`,
        name: `${target.cosmetics.rimStyle} Motorsport Forged Wheels`,
        category: "wheels",
        rarity: "Epic",
        level: "Race",
        cprContribution: Math.round(target.baseCPR * 0.08),
        description: `Forged lightweight rims paired with semi-slick rubber.`,
        iconName: "CircleDot",
        valueCredits: Math.round(target.baseCPR * 5),
        obtainedFrom: `Disassembled ${target.manufacturer} ${target.model}`
      }
    ];

    // Remove vehicle from collection
    setVehicles(prev => prev.filter(v => v.id !== vehicleId));
    // Add parted components to inventory
    setPartsInventory(prev => [...generatedParts, ...prev]);

    // Give salvage reward credits and XP
    const creditsAward = Math.round(target.baseCPR * 4);
    setPlayerProfile(prev => ({
      ...prev,
      credits: prev.credits + creditsAward,
      xp: prev.xp + 450
    }));

    return {
      success: true,
      partsCount: generatedParts.length,
      message: `Successfully parted out ${target.manufacturer} ${target.model} into ${generatedParts.length} modular components! +${creditsAward} CR & +450 XP earned.`
    };
  };

  // Combine / Assemble Parts into a Brand New Vehicle
  const assembleVehicleFromParts = (params: {
    chassisPart: SalvagePart;
    enginePart: SalvagePart;
    forcedInductionPart?: SalvagePart;
    transmissionPart?: SalvagePart;
    suspensionPart?: SalvagePart;
    brakesPart?: SalvagePart;
    aeroPart?: SalvagePart;
    wheelsPart?: SalvagePart;
    customName?: string;
    paintColor?: string;
  }): Vehicle | null => {
    const { chassisPart, enginePart, forcedInductionPart, transmissionPart, suspensionPart, brakesPart, aeroPart, wheelsPart, customName, paintColor } = params;

    if (!chassisPart || !enginePart) return null;

    // Calculate CPR and HP
    const cprTotal = Math.round(
      chassisPart.cprContribution +
      enginePart.cprContribution +
      (forcedInductionPart?.cprContribution || 50) +
      (transmissionPart?.cprContribution || 50) +
      (suspensionPart?.cprContribution || 45) +
      (brakesPart?.cprContribution || 40) +
      (aeroPart?.cprContribution || 40) +
      (wheelsPart?.cprContribution || 35) + 300
    );

    const horsepower = Math.round(
      (enginePart.horsepowerBoost || 650) +
      (forcedInductionPart?.horsepowerBoost || 80) +
      (chassisPart.level === "Exotic" ? 50 : 20)
    );

    const manufacturer = normalizeLegacyManufacturer(chassisPart.manufacturer || enginePart.manufacturer || "Kestrel");
    const archModelDefault =
      chassisPart.compatibleArchetype === "scion_tuner" ? "FR-S Rocket Bunny" :
      chassisPart.compatibleArchetype === "bmw_gt" ? "M4 GT3" :
      chassisPart.compatibleArchetype === "ferrari_berlinetta" ? "SF90 Stradale" :
      chassisPart.compatibleArchetype === "nissan_gtr" ? "GT-R Nismo R35" :
      chassisPart.compatibleArchetype === "jdm_tuner" ? "Type-R 4-Rotor" :
      chassisPart.compatibleArchetype === "italian_super" ? "Stradale V12" :
      chassisPart.compatibleArchetype === "truck_sport" || chassisPart.compatibleArchetype === "american_muscle" ? "Caliber Striker SRT-10" :
      chassisPart.compatibleArchetype === "truck_trophy" || chassisPart.compatibleArchetype === "outlaw_dragster" ? "Hellion Baja-X Trophy" :
      chassisPart.compatibleArchetype === "cyber_hyper" ? "Tachyon Hyperdrive" :
      "667 GT2";
    const model = customName || `${archModelDefault} [CUSTOM]`;
    const tokenId = Math.floor(1000 + Math.random() * 9000);
    const newId = `#${tokenId}`;

    const newVehicle: Vehicle = {
      id: newId,
      tokenId,
      manufacturer,
      model,
      class: cprTotal >= 900 ? "S" : cprTotal >= 750 ? "A" : "B",
      baseCPR: cprTotal,
      totalCPR: cprTotal,
      horsepower,
      engineType: enginePart.engineType || "Twin-Turbo V6",
      stats: {
        engine: Math.min(100, Math.round(enginePart.cprContribution / 2.6)),
        drivetrain: Math.min(100, Math.round((transmissionPart?.cprContribution || 70) / 1.1)),
        handling: Math.min(100, Math.round(((suspensionPart?.cprContribution || 60) + (chassisPart.cprContribution / 2)) / 1.8))
      },
      parts: {
        engine: enginePart.level || "Race",
        camshaft: "Race",
        pistons: "Race",
        valves: "Race",
        displacement: "Race",
        engineManifold: "Race",
        ignition: "Race",
        oil: "Race",
        fuelSystem: "Race",
        airFilter: "Race",
        forcedInduction: forcedInductionPart?.name.includes("Supercharger") ? "Supercharger" : forcedInductionPart?.name.includes("Turbo") ? "Twin Turbo" : "None",
        forcedInductionLevel: forcedInductionPart?.level || "Race",
        transmission: transmissionPart?.level || "Race",
        clutch: "Race",
        differential: "Race",
        driveshaft: "Race",
        driveline: "Race",
        suspension: suspensionPart?.level || "Race",
        strutBars: "Race",
        swayBars: "Race",
        brakePads: brakesPart?.level || "Race",
        brakeRotors: brakesPart?.level || "Race"
      },
      cosmetics: createDefaultCosmetics({
        paintColor: paintColor || "#00f0ff",
        underglow: "#00f0ff",
        spoiler: aeroPart?.name || "GT Wing",
        rimStyle: wheelsPart?.name.includes("BBS") ? "BBS Mesh" : wheelsPart?.name.includes("TE37") ? "Volk TE37" : "Forged 5-Spoke"
      }),
      owner: "Player",
      isListed: false,
      rarity: cprTotal >= 920 ? "Legendary" : cprTotal >= 800 ? "Epic" : "Rare",
      imageUrl: "",
      history: [
        {
          id: `tx-forge-${Date.now()}`,
          tokenId,
          type: "Mint",
          from: "PARTS_ASSEMBLER",
          to: playerProfile.username,
          timestamp: "Just now"
        }
      ]
    };

    // Remove used parts from inventory
    const usedPartIds = new Set([
      chassisPart.id,
      enginePart.id,
      forcedInductionPart?.id,
      transmissionPart?.id,
      suspensionPart?.id,
      brakesPart?.id,
      aeroPart?.id,
      wheelsPart?.id
    ].filter(Boolean));

    setPartsInventory(prev => prev.filter(p => !usedPartIds.has(p.id)));

    // Add assembled vehicle to garage
    setVehicles(prev => [newVehicle, ...prev]);
    setSelectedVehicleId(newVehicle.id);

    // Reward XP
    setPlayerProfile(prev => ({
      ...prev,
      xp: prev.xp + 800,
      achievementsCount: prev.achievementsCount + 1
    }));

    return newVehicle;
  };

  // Assemble a Blueprint Project
  const assembleProject = (projectId: string): { success: boolean; vehicle?: Vehicle; message: string } => {
    const projIndex = vehicleProjects.findIndex(p => p.id === projectId);
    if (projIndex === -1) return { success: false, message: "Project not found." };
    const project = vehicleProjects[projIndex];

    // Auto-install missing parts if player wants to complete blueprint
    const updatedRequired = project.requiredParts.map(rp => ({ ...rp, isInstalled: true }));
    
    // Create assembled vehicle
    const tokenId = Math.floor(1000 + Math.random() * 9000);
    const newId = `#${tokenId}`;
    const assembled: Vehicle = {
      id: newId,
      tokenId,
      manufacturer: project.targetManufacturer,
      model: project.targetModel,
      class: "S",
      baseCPR: project.rewardCPR,
      totalCPR: project.rewardCPR,
      horsepower: project.rewardHP,
      engineType: project.targetEngineType,
      stats: {
        engine: 95,
        drivetrain: 92,
        handling: 90
      },
      parts: {
        engine: "Exotic",
        camshaft: "Exotic",
        pistons: "Exotic",
        valves: "Exotic",
        displacement: "Race",
        engineManifold: "Exotic",
        ignition: "Race",
        oil: "Exotic",
        fuelSystem: "Exotic",
        airFilter: "Exotic",
        forcedInduction: project.targetEngineType.includes("Supercharger") ? "Supercharger" : project.targetEngineType.includes("Turbo") ? "Twin Turbo" : "None",
        forcedInductionLevel: "Exotic",
        transmission: "Exotic",
        clutch: "Exotic",
        differential: "Race",
        driveshaft: "Exotic",
        driveline: "Exotic",
        suspension: "Exotic",
        strutBars: "Exotic",
        swayBars: "Exotic",
        brakePads: "Exotic",
        brakeRotors: "Exotic"
      },
      cosmetics: createDefaultCosmetics({
        paintColor: project.targetManufacturer.includes("Tetsuo") ? "#10b981" : (project.targetManufacturer.includes("Vettori") || project.targetManufacturer.includes("Bellini")) ? "#eab308" : "#06b6d4",
        underglow: project.targetManufacturer.includes("Tetsuo") ? "#39ff14" : (project.targetManufacturer.includes("Vettori") || project.targetManufacturer.includes("Bellini")) ? "#ffb700" : "#00f0ff",
        spoiler: "GT Wing",
        rimStyle: project.targetManufacturer.includes("Tetsuo") ? "Volk TE37" : "BBS Mesh"
      }),
      owner: "Player",
      isListed: false,
      rarity: "Legendary",
      imageUrl: "",
      history: [
        {
          id: `tx-proj-${Date.now()}`,
          tokenId,
          type: "Mint",
          from: "BLUEPRINT_WORKSHOP",
          to: playerProfile.username,
          timestamp: "Just now"
        }
      ]
    };

    // Update project state
    const updatedProjects = [...vehicleProjects];
    updatedProjects[projIndex] = {
      ...project,
      requiredParts: updatedRequired,
      isCompleted: true,
      assembledVehicleId: assembled.id
    };
    setVehicleProjects(updatedProjects);

    // Add to vehicles
    setVehicles(prev => [assembled, ...prev]);
    setSelectedVehicleId(assembled.id);

    // Give credits and XP
    setPlayerProfile(prev => ({
      ...prev,
      credits: prev.credits + 5000,
      xp: prev.xp + 1200,
      achievementsCount: prev.achievementsCount + 1
    }));

    return {
      success: true,
      vehicle: assembled,
      message: `Project [${project.name}] completed! The legendary ${assembled.manufacturer} ${assembled.model} (${assembled.totalCPR} CPR, ${assembled.horsepower} HP) has been forged into your garage!`
    };
  };

  const installPartToProject = (projectId: string, category: PartCategory, partId: string): boolean => {
    const projIndex = vehicleProjects.findIndex(p => p.id === projectId);
    if (projIndex === -1) return false;

    const project = vehicleProjects[projIndex];
    const updatedParts = project.requiredParts.map(rp => {
      if (rp.category === category) {
        return { ...rp, partId, isInstalled: true };
      }
      return rp;
    });

    const isAllInstalled = updatedParts.every(rp => rp.isInstalled);

    const updatedProjects = [...vehicleProjects];
    updatedProjects[projIndex] = {
      ...project,
      requiredParts: updatedParts
    };
    setVehicleProjects(updatedProjects);

    if (isAllInstalled) {
      assembleProject(projectId);
    }
    return true;
  };

  // Scavenge / Loot a random high-grade part from the city salvage yards
  const scavengeSalvageYard = (): SalvagePart => {
    const pool = INITIAL_PARTS_INVENTORY;
    const randomPick = pool[Math.floor(Math.random() * pool.length)];
    const uniquePart: SalvagePart = {
      ...randomPick,
      id: `scav-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      obtainedFrom: "Underground Salvage Yard Raid"
    };

    setPartsInventory(prev => [uniquePart, ...prev]);
    setPlayerProfile(prev => ({
      ...prev,
      credits: Math.max(0, prev.credits - 500),
      xp: prev.xp + 150
    }));

    return uniquePart;
  };

  // ==========================================
  // MANUFACTURER SPECIALIZED PARTS & PACKS SYSTEM
  // ==========================================

  const getSpecCprBonusForIds = (ids: string[] = []): number => {
    return ids.reduce((sum, id) => {
      const sp = MANUFACTURER_SPECIALIZED_PARTS.find(p => p.id === id);
      return sum + (sp?.cprBonus || 0);
    }, 0);
  };

  const equipSpecializedPart = (
    vehicleId: string,
    partId: string,
    paymentCurrency: "FREE" | "CR" | "CRYSTALS"
  ): { success: boolean; message: string } => {
    const targetCar = vehicles.find(v => v.id === vehicleId);
    const specPart = MANUFACTURER_SPECIALIZED_PARTS.find(p => p.id === partId);
    if (!targetCar || !specPart) {
      return { success: false, message: "Vehicle or specialized part not found." };
    }

    const currentlyEquipped = targetCar.specializedPartIds || [];
    if (currentlyEquipped.includes(partId)) {
      return { success: false, message: `${specPart.name} is already mounted on this vehicle.` };
    }

    if (paymentCurrency === "FREE") {
      const availableCount = unlockedSpecializedParts[partId] || 0;
      if (availableCount <= 0) {
        return { success: false, message: "No unlocked certificate available. Purchase with CR/Crystals or pull from Part Packs." };
      }
      setUnlockedSpecializedParts(prev => ({
        ...prev,
        [partId]: Math.max(0, (prev[partId] || 0) - 1)
      }));
    } else if (paymentCurrency === "CR") {
      if (playerProfile.credits < specPart.costCredits) {
        return { success: false, message: `Insufficient CR (${specPart.costCredits.toLocaleString()} CR required).` };
      }
      setPlayerProfile(prev => ({
        ...prev,
        credits: prev.credits - specPart.costCredits
      }));
    } else if (paymentCurrency === "CRYSTALS") {
      if ((playerProfile.crystalBalance || 0) < specPart.costCrystals) {
        return { success: false, message: `Insufficient Crystals (${specPart.costCrystals.toLocaleString()} CRYSTALS required).` };
      }
      setPlayerProfile(prev => ({
        ...prev,
        crystalBalance: Math.max(0, Math.round((prev.crystalBalance || 0) - specPart.costCrystals))
      }));
    }

    setVehicles(prev =>
      prev.map(v => {
        if (v.id !== vehicleId) return v;
        // Replace any existing specialized part occupying the same slot
        const keptIds = (v.specializedPartIds || []).filter(existingId => {
          const existing = MANUFACTURER_SPECIALIZED_PARTS.find(p => p.id === existingId);
          return existing ? existing.slot !== specPart.slot : true;
        });
        const nextIds = [...keptIds, specPart.id];
        const nextBonus = getSpecCprBonusForIds(nextIds);
        const { total, engine, drivetrain, handling } = calculateCPR(v.baseCPR, v.parts, nextBonus);
        return {
          ...v,
          specializedPartIds: nextIds,
          totalCPR: total,
          stats: { engine, drivetrain, handling }
        };
      })
    );

    recordDailyMissionProgress("tune_part");
    return {
      success: true,
      message: `Mounted ${specPart.name} (+${specPart.cprBonus} CPR) onto ${targetCar.manufacturer} ${targetCar.model}!`
    };
  };

  const removeSpecializedPart = (vehicleId: string, partId: string) => {
    setVehicles(prev =>
      prev.map(v => {
        if (v.id !== vehicleId) return v;
        const nextIds = (v.specializedPartIds || []).filter(id => id !== partId);
        const nextBonus = getSpecCprBonusForIds(nextIds);
        const { total, engine, drivetrain, handling } = calculateCPR(v.baseCPR, v.parts, nextBonus);
        return {
          ...v,
          specializedPartIds: nextIds,
          totalCPR: total,
          stats: { engine, drivetrain, handling }
        };
      })
    );
    // Return certificate back to inventory so player never loses an unlocked works part
    setUnlockedSpecializedParts(prev => ({
      ...prev,
      [partId]: (prev[partId] || 0) + 1
    }));
  };

  const openPartPack = (
    packId: string,
    currency: PackCurrency,
    manufacturerFilter?: string
  ): { success: boolean; message: string; result?: PackOpeningResult } => {
    const pack = PART_PACKS.find(p => p.id === packId) || PART_PACKS[0];
    if (!pack) {
      return { success: false, message: "Part pack not found." };
    }

    const amountPaid =
      currency === "CRYSTALS" ? pack.priceCrystals :
      currency === "CARD" ? parseFloat((pack.priceCrystals * 0.0145 + 1.99).toFixed(2)) :
      pack.priceCr;

    if (currency === "CRYSTALS") {
      if ((playerProfile.crystalBalance || 0) < amountPaid) {
        return { success: false, message: `Insufficient Crystals (${amountPaid.toLocaleString()} CRYSTALS required).` };
      }
    } else if (currency === "CR") {
      if (playerProfile.credits < amountPaid) {
        return { success: false, message: `Insufficient CR balance (${amountPaid.toLocaleString()} CR required).` };
      }
    }

    // Deduct pack currency (CARD clears directly via third-party checkout)
    setPlayerProfile(prev => ({
      ...prev,
      crystalBalance: currency === "CRYSTALS" ? Math.max(0, Math.round((prev.crystalBalance || 0) - amountPaid)) : prev.crystalBalance,
      credits: currency === "CR" ? prev.credits - amountPaid : prev.credits,
      xp: (prev.xp || 0) + 250
    }));

    const rarityRank: Record<string, number> = {
      Standard: 1,
      Rare: 2,
      Epic: 3,
      Legendary: 4,
      Exotic: 5
    };

    const pickWeightedRarity = (minRarity?: string): "Standard" | "Rare" | "Epic" | "Legendary" => {
      const roll = Math.random() * 100;
      let cumulative = 0;
      let selected: string = pack.guaranteedRarity;
      for (const entry of pack.odds) {
        cumulative += entry.chancePct;
        if (roll <= cumulative) {
          selected = entry.rarity === "Exotic" ? "Legendary" : entry.rarity;
          break;
        }
      }
      if (minRarity && (rarityRank[selected] || 1) < (rarityRank[minRarity] || 1)) {
        return (minRarity === "Exotic" ? "Legendary" : minRarity) as "Standard" | "Rare" | "Epic" | "Legendary";
      }
      return (selected === "Exotic" ? "Legendary" : selected) as "Standard" | "Rare" | "Epic" | "Legendary";
    };

    const canonicalMfg = manufacturerFilter ? normalizeLegacyManufacturer(manufacturerFilter) : undefined;
    const pulledParts: SalvagePart[] = [];
    for (let i = 0; i < pack.itemCount; i++) {
      const targetRarity = i === 0 ? pickWeightedRarity(pack.guaranteedRarity) : pickWeightedRarity();
      const mfgCandidates = canonicalMfg
        ? INITIAL_PARTS_INVENTORY.filter(p => (p.manufacturer || "").toLowerCase().includes(canonicalMfg.toLowerCase()))
        : [];
      const rarityCandidates = INITIAL_PARTS_INVENTORY.filter(p => p.rarity === targetRarity);
      const pool =
        (i === 0 && mfgCandidates.length > 0) ? mfgCandidates :
        rarityCandidates.length > 0 ? rarityCandidates :
        INITIAL_PARTS_INVENTORY;
      const basePick = pool[Math.floor(Math.random() * pool.length)];
      pulledParts.push({
        ...basePick,
        manufacturer: canonicalMfg || basePick.manufacturer,
        id: `pack-part-${Date.now()}-${i}-${Math.random().toString(36).slice(2, 6)}`,
        obtainedFrom: `${canonicalMfg ? `${canonicalMfg} ` : ""}${pack.name} (${currency})`
      });
    }

    // Roll Manufacturer-Specialized Works Part drop (prioritize requested manufacturer if selected)
    const unlockedSpecializedPartsList: ManufacturerSpecializedPart[] = [];
    const dropRoll = canonicalMfg ? 100 : pack.specializedDropChancePct;
    if (canonicalMfg || Math.random() * 100 <= dropRoll) {
      const mfgSpecPool = canonicalMfg
        ? getSpecializedPartsForVehicle(canonicalMfg, "")
        : [];
      const specCandidates =
        mfgSpecPool.length > 0
          ? mfgSpecPool
          : pack.guaranteedRarity === "Legendary"
          ? MANUFACTURER_SPECIALIZED_PARTS.filter(p => p.rarity === "Legendary" || p.rarity === "Exotic")
          : MANUFACTURER_SPECIALIZED_PARTS;
      const specPick = specCandidates[Math.floor(Math.random() * specCandidates.length)];
      if (specPick) {
        unlockedSpecializedPartsList.push(specPick);
        setUnlockedSpecializedParts(prev => ({
          ...prev,
          [specPick.id]: (prev[specPick.id] || 0) + 1
        }));
      }
    }

    setPartsInventory(prev => [...pulledParts, ...prev]);

    const packTitle = canonicalMfg ? `${canonicalMfg} Works ${pack.name}` : pack.name;
    const result: PackOpeningResult = {
      packType: "part",
      packName: packTitle,
      currency,
      amountPaid,
      pulledParts,
      unlockedSpecializedParts: unlockedSpecializedPartsList
    };

    recordDailyMissionProgress("storefront_mint");
    return {
      success: true,
      message: `Opened ${packTitle}! Added ${pulledParts.length} parts${unlockedSpecializedPartsList.length > 0 ? ` + ${unlockedSpecializedPartsList[0].name}` : ""}.`,
      result
    };
  };

  const openCarPack = (
    packId: string,
    currency: PackCurrency,
    manufacturerFilter?: string
  ): { success: boolean; message: string; result?: PackOpeningResult } => {
    const pack = CAR_PACKS.find(p => p.id === packId) || CAR_PACKS[0];
    if (!pack) {
      return { success: false, message: "Car pack not found." };
    }

    const amountPaid =
      currency === "CRYSTALS" ? pack.priceCrystals :
      currency === "CARD" ? parseFloat((pack.priceCrystals * 0.0145 + 2.99).toFixed(2)) :
      pack.priceCr;

    if (currency === "CRYSTALS") {
      if ((playerProfile.crystalBalance || 0) < amountPaid) {
        return { success: false, message: `Insufficient Crystals (${amountPaid.toLocaleString()} CRYSTALS required).` };
      }
    } else if (currency === "CR") {
      if (playerProfile.credits < amountPaid) {
        return { success: false, message: `Insufficient CR balance (${amountPaid.toLocaleString()} CR required).` };
      }
    }

    // Roll manufacturer & model matching manufacturer DNA
    const mfg = manufacturerFilter
      ? normalizeLegacyManufacturer(manufacturerFilter)
      : (pack.featuredManufacturers[Math.floor(Math.random() * pack.featuredManufacturers.length)] || "Kestrel");

    const mfgModels: Record<string, string[]> = {
      "Kestrel": ["Kestrel 667 GT2", "Enterprise F77", "Kestrel Inferno R"],
      "Tetsuo": ["Tetsuo Type-R 4-Rotor", "Ronin Z", "Kaijin R"],
      "Vettori": ["Stradale V12", "Spirit Z", "Corso V12"],
      "Caliber": ["Caliber Striker SRT-10", "Caliber Thunderbolt Stepside", "Thor Supercharger V8 Truck"],
      "Kyber": ["Tachyon Hyperdrive", "ZHX", "Phantom R"],
      "Bruckner": ["Cyber-9 Boxer Turbo", "Weissach GT3 RS"],
      "Echelon": ["Echelon RS Prototype", "S7 Twin-Turbo"],
      "Acheron": ["Stealth Interceptor", "Ramjet V10"],
      "Celeris": ["V10 Atelier", "Celeris GT"],
      "Bramwell": ["Aeon 27B", "Bramwell GT"],
      "Hellion": ["Hellion Baja-X Trophy", "Hellion Dune-Runner 4x4", "Pro-Mod 1500 Baja Truck"],
      "Mercer": ["Pacifica MX10", "Mercer Heritage Speedster"],
      "Kaze": ["FR-S Rocket Bunny", "tC Time-Attack"],
      "Kranz": ["M4 GT3", "M3 Touring Spec"],
      "Verona": ["SF90 Stradale", "488 Pista"],
      "Hoshino": ["GT-R Nismo R35", "Skyline GT-R R34"]
    };
    const modelOptions = mfgModels[mfg] || ["Kestrel 667 GT2"];
    const model = modelOptions[Math.floor(Math.random() * modelOptions.length)];

    // Roll rarity
    const roll = Math.random() * 100;
    let cumulative = 0;
    let rolledRarity: "Standard" | "Rare" | "Epic" | "Legendary" = "Rare";
    for (const entry of pack.odds) {
      cumulative += entry.chancePct;
      if (roll <= cumulative) {
        rolledRarity = (entry.rarity === "Exotic" ? "Legendary" : entry.rarity) as "Standard" | "Rare" | "Epic" | "Legendary";
        break;
      }
    }

    const tokenId = Math.floor(4000 + Math.random() * 5900);
    const vehicleClass: "S" | "A" | "B" =
      pack.guaranteedMinClass === "S" || rolledRarity === "Legendary"
        ? "S"
        : pack.guaranteedMinClass === "A" || rolledRarity === "Epic"
        ? "A"
        : "B";

    const baseCPR =
      vehicleClass === "S" ? 790 + Math.floor(Math.random() * 65) :
      vehicleClass === "A" ? 715 + Math.floor(Math.random() * 55) :
      640 + Math.floor(Math.random() * 55);

    const { engineType, horsepower } = getVehicleEngineSpecs(mfg, model, tokenId);

    const parts: VehicleParts = {
      ...DEFAULT_PARTS,
      engine: rolledRarity === "Legendary" ? "Race" : rolledRarity === "Epic" ? "Sport" : "Street",
      forcedInduction: engineType.includes("Electric")
        ? "None"
        : engineType.includes("Supercharge")
        ? "Supercharger"
        : rolledRarity === "Legendary"
        ? "Twin Turbo"
        : "Single Turbo",
      forcedInductionLevel: rolledRarity === "Legendary" ? "Race" : "Street",
      transmission: rolledRarity === "Legendary" ? "Race" : "Sport",
      suspension: rolledRarity === "Legendary" ? "Race" : "Street",
      brakePads: rolledRarity === "Legendary" ? "Race" : "Street",
      brakeRotors: rolledRarity === "Legendary" ? "Race" : "Street"
    };

    // Optional pre-installed Manufacturer-Specialized Works Part
    let bonusSpec: ManufacturerSpecializedPart | undefined;
    const specIds: string[] = [];
    if (Math.random() * 100 <= pack.specializedEquipChancePct) {
      const mfgSpecs = getSpecializedPartsForVehicle(mfg, model);
      if (mfgSpecs.length > 0) {
        bonusSpec = mfgSpecs[Math.floor(Math.random() * mfgSpecs.length)];
        specIds.push(bonusSpec.id);
      }
    }

    const specBonusCpr = bonusSpec?.cprBonus || 0;
    const calculated = calculateCPR(baseCPR, parts, specBonusCpr);

    const mfgDefaultColor: Record<string, string> = {
      "Kestrel": "#00f0ff",
      "Tetsuo": "#ec4899",
      "Vettori": "#ef4444",
      "Caliber": "#f97316",
      "Kyber": "#06b6d4",
      "Bruckner": "#10b981",
      "Echelon": "#10b981",
      "Acheron": "#a855f7",
      "Celeris": "#64748b",
      "Bramwell": "#38bdf8",
      "Hellion": "#f59e0b",
      "Mercer": "#f59e0b",
      "Kaze": "#f97316",
      "Kranz": "#38bdf8",
      "Verona": "#ef4444",
      "Hoshino": "#f8fafc"
    };

    const newVehicle: Vehicle = {
      id: `#${tokenId}`,
      tokenId,
      manufacturer: mfg,
      model,
      class: vehicleClass,
      baseCPR,
      totalCPR: calculated.total,
      stats: {
        engine: calculated.engine,
        drivetrain: calculated.drivetrain,
        handling: calculated.handling
      },
      parts,
      cosmetics: createDefaultCosmetics({
        ...getManufacturerBodyCatalog(mfg, model).defaultBodyCosmetics,
        paintColor: mfgDefaultColor[mfg] || PAINT_COLORS[tokenId % PAINT_COLORS.length],
        paintFinish: rolledRarity === "Legendary" ? "chameleon" : PAINT_FINISHES[tokenId % PAINT_FINISHES.length],
        rimStyle: mfg === "Tetsuo" ? "Volk TE37" : mfg === "Kyber" ? "Cyber Turbine" : mfg === "Mercer" ? "Chrome Deep Dish" : RIM_STYLES[tokenId % RIM_STYLES.length],
        underglow: mfg === "Mercer" ? "off" : UNDERGLOW_OPTIONS[tokenId % (UNDERGLOW_OPTIONS.length - 2)],
        headlights: HEADLIGHT_TINTS[tokenId % HEADLIGHT_TINTS.length]
      }),
      engineType,
      horsepower,
      owner: "Player",
      isListed: false,
      listCurrency: currency === "CR" ? "Credits" : currency === "CARD" ? "USD" : "CRYSTALS",
      rarity: rolledRarity,
      imageUrl: "",
      specializedPartIds: specIds,
      editionBadge: `${pack.tierLabel}`,
      history: [
        {
          id: `tx-pack-${Date.now()}`,
          tokenId,
          type: "Mint",
          from: `FACTORY_${mfg.toUpperCase()}`,
          to: playerProfile.walletAddress || "Player",
          price: amountPaid,
          currency: currency === "CRYSTALS" ? "CRYSTALS" : currency === "CARD" ? "USD" : "Credits",
          timestamp: new Date().toISOString()
        }
      ]
    };

    setPlayerProfile(prev => ({
      ...prev,
      crystalBalance: currency === "CRYSTALS" ? Math.max(0, Math.round((prev.crystalBalance || 0) - amountPaid)) : prev.crystalBalance,
      credits: currency === "CR" ? prev.credits - amountPaid : prev.credits,
      xp: (prev.xp || 0) + 500
    }));

    setVehicles(prev => [newVehicle, ...prev]);

    const packTitle = manufacturerFilter ? `${mfg} ${pack.name}` : pack.name;
    const result: PackOpeningResult = {
      packType: "car",
      packName: packTitle,
      currency,
      amountPaid,
      pulledVehicle: newVehicle,
      bonusPreInstalledSpec: bonusSpec,
      unlockedSpecializedParts: bonusSpec ? [bonusSpec] : []
    };

    recordDailyMissionProgress("storefront_mint");
    return {
      success: true,
      message: `Delivered ${newVehicle.manufacturer} ${newVehicle.model} (#${newVehicle.tokenId}) from ${packTitle}!`,
      result
    };
  };

  const mintFactoryVehicle = (params: {
    manufacturer: string;
    model: string;
    priceCrystals: number;
    priceCr: number;
    baseCPR: number;
    horsepower: number;
    rarity: "Standard" | "Rare" | "Epic" | "Legendary";
    paintColor?: string;
    currency: PackCurrency;
  }): { success: boolean; message: string; vehicle?: Vehicle } => {
    const { manufacturer, model, priceCrystals, priceCr, baseCPR, horsepower, rarity, paintColor, currency } = params;
    const amountPaid =
      currency === "CRYSTALS" ? priceCrystals :
      currency === "CARD" ? parseFloat((priceCrystals * 0.0145 + 4.99).toFixed(2)) :
      priceCr;

    if (currency === "CRYSTALS" && (playerProfile.crystalBalance || 0) < amountPaid) {
      return { success: false, message: `Insufficient Crystals (${amountPaid.toLocaleString()} CRYSTALS required).` };
    }
    if (currency === "CR" && playerProfile.credits < amountPaid) {
      return { success: false, message: `Insufficient CR balance (${amountPaid.toLocaleString()} CR required).` };
    }

    const tokenId = Math.floor(1100 + Math.random() * 8800);
    const { engineType } = getVehicleEngineSpecs(manufacturer, model, tokenId);
    const parts: VehicleParts = {
      ...DEFAULT_PARTS,
      engine: rarity === "Legendary" ? "Race" : rarity === "Epic" ? "Sport" : "Street",
      forcedInduction: engineType.includes("Electric")
        ? "None"
        : engineType.includes("Supercharge")
        ? "Supercharger"
        : rarity === "Legendary"
        ? "Twin Turbo"
        : "Single Turbo",
      forcedInductionLevel: rarity === "Legendary" ? "Race" : "Street",
      transmission: rarity === "Legendary" ? "Race" : "Sport",
      suspension: rarity === "Legendary" ? "Race" : "Street"
    };
    const calculated = calculateCPR(baseCPR, parts);
    const bodyCatalog = getManufacturerBodyCatalog(manufacturer, model);

    const newVehicle: Vehicle = {
      id: `#${tokenId}`,
      tokenId,
      manufacturer,
      model,
      class: calculated.total >= 800 ? "S" : calculated.total >= 700 ? "A" : "B",
      baseCPR,
      totalCPR: calculated.total,
      stats: {
        engine: calculated.engine,
        drivetrain: calculated.drivetrain,
        handling: calculated.handling
      },
      parts,
      cosmetics: createDefaultCosmetics({
        ...bodyCatalog.defaultBodyCosmetics,
        paintColor: paintColor || bodyCatalog.accentColor || "#00f0ff",
        paintFinish: rarity === "Legendary" ? "metallic" : "gloss"
      }),
      engineType,
      horsepower,
      owner: "Player",
      isListed: false,
      listCurrency: currency === "CR" ? "Credits" : currency === "CARD" ? "USD" : "CRYSTALS",
      rarity,
      imageUrl: "",
      editionBadge: "FACTORY DIRECT",
      history: [
        {
          id: `tx-factory-${Date.now()}`,
          tokenId,
          type: "Mint",
          from: `${manufacturer.toUpperCase()}_DIRECT`,
          to: playerProfile.walletAddress || "Player",
          price: amountPaid,
          currency: currency === "CRYSTALS" ? "CRYSTALS" : currency === "CARD" ? "USD" : "Credits",
          timestamp: new Date().toISOString()
        }
      ]
    };

    setPlayerProfile(prev => ({
      ...prev,
      crystalBalance: currency === "CRYSTALS" ? Math.max(0, Math.round((prev.crystalBalance || 0) - amountPaid)) : prev.crystalBalance,
      credits: currency === "CR" ? prev.credits - amountPaid : prev.credits,
      xp: (prev.xp || 0) + 600
    }));

    setVehicles(prev => [newVehicle, ...prev]);
    setSelectedVehicleId(newVehicle.id);
    recordDailyMissionProgress("storefront_mint");

    return {
      success: true,
      message: `Purchased ${manufacturer} ${model} (#${tokenId}) via ${currency === "CARD" ? "Express Checkout" : currency}!`,
      vehicle: newVehicle
    };
  };

  const purchaseWalletAsset = (params: {
    asset: "CR" | "CRYSTALS" | "FUEL";
    amount: number;
    priceUsd: number;
    label: string;
  }): { success: boolean; message: string } => {
    const cleanAmt = Math.max(0, Math.round(params.amount));
    if (!Number.isFinite(cleanAmt) || cleanAmt <= 0) {
      return { success: false, message: "Enter a valid positive amount." };
    }
    setPlayerProfile((prev) => ({
      ...prev,
      credits: params.asset === "CR" ? prev.credits + cleanAmt : prev.credits,
      crystalBalance:
        params.asset === "CRYSTALS"
          ? Math.round((prev.crystalBalance || 0) + cleanAmt)
          : prev.crystalBalance,
      fuel: params.asset === "FUEL" ? (prev.fuel || 0) + cleanAmt : prev.fuel
    }));
    const displayAmt = cleanAmt.toLocaleString();
    return {
      success: true,
      message: `Purchased ${displayAmt} ${params.asset} (${params.label}) for $${params.priceUsd.toFixed(2)}.`
    };
  };

  const convertCreditsToFuel = (
    creditsAmount: number
  ): { success: boolean; message: string; fuelAdded?: number } => {
    const cleanCr = Math.floor(creditsAmount);
    if (!Number.isFinite(cleanCr) || cleanCr < 20) {
      return { success: false, message: "Minimum swap is 20 CR." };
    }
    if (playerProfile.credits < cleanCr) {
      return { success: false, message: "Insufficient CR balance for this swap." };
    }
    const fuelAdded = Math.floor(cleanCr * 0.05);
    if (fuelAdded <= 0) {
      return { success: false, message: "Amount too small to convert into FUEL." };
    }
    setPlayerProfile((prev) => ({
      ...prev,
      credits: prev.credits - cleanCr,
      fuel: (prev.fuel || 0) + fuelAdded
    }));
    return {
      success: true,
      fuelAdded,
      message: `Converted ${cleanCr.toLocaleString()} CR into ${fuelAdded.toLocaleString()} FUEL.`
    };
  };

  const CR_VALUE_PER_UNIT: Record<CurrencyCode, number> = {
    CR: 1,
    FUEL: 20,
    CRYSTALS: 100
  };

  const exchangeCurrencies = (params: {
    fromCurrency: CurrencyCode;
    toCurrency: CurrencyCode;
    amount: number;
  }): { success: boolean; message: string; receivedAmount?: number } => {
    const { fromCurrency, toCurrency, amount } = params;
    if (fromCurrency === toCurrency) {
      return { success: false, message: "Choose two different currencies to exchange." };
    }
    if (!Number.isFinite(amount) || amount <= 0) {
      return { success: false, message: "Enter an amount greater than 0." };
    }

    const cleanFrom = Math.floor(amount);

    if (cleanFrom <= 0) {
      return { success: false, message: "Amount is too small to exchange." };
    }

    const available =
      fromCurrency === "CR"
        ? playerProfile.credits
        : fromCurrency === "FUEL"
        ? playerProfile.fuel || 0
        : Math.round(playerProfile.crystalBalance || 0);

    if (available < cleanFrom) {
      return {
        success: false,
        message: `Insufficient ${fromCurrency} balance (${available.toLocaleString()} available).`
      };
    }

    const crEquivalent = cleanFrom * CR_VALUE_PER_UNIT[fromCurrency];
    const rawTarget = crEquivalent / CR_VALUE_PER_UNIT[toCurrency];
    const receivedAmount = Math.floor(rawTarget);

    if (receivedAmount <= 0) {
      return {
        success: false,
        message: `Increase ${fromCurrency} amount to receive at least 1 ${toCurrency}.`
      };
    }

    setPlayerProfile((prev) => {
      const next = { ...prev };
      if (fromCurrency === "CR") next.credits = Math.max(0, prev.credits - cleanFrom);
      if (fromCurrency === "FUEL") next.fuel = Math.max(0, (prev.fuel || 0) - cleanFrom);
      if (fromCurrency === "CRYSTALS") {
        next.crystalBalance = Math.max(0, Math.round((prev.crystalBalance || 0) - cleanFrom));
      }

      if (toCurrency === "CR") next.credits = next.credits + receivedAmount;
      if (toCurrency === "FUEL") next.fuel = (next.fuel || 0) + receivedAmount;
      if (toCurrency === "CRYSTALS") {
        next.crystalBalance = Math.round((next.crystalBalance || 0) + receivedAmount);
      }
      return next;
    });

    return {
      success: true,
      receivedAmount,
      message: `Exchanged ${cleanFrom.toLocaleString()} ${fromCurrency} for ${receivedAmount.toLocaleString()} ${toCurrency}.`
    };
  };

  const purchaseMarketPart = (params: {
    part: Omit<SalvagePart, "id"> & { id?: string };
    price: number;
    currency: CurrencyCode;
  }): { success: boolean; message: string; addedPart?: SalvagePart } => {
    const { part, price, currency } = params;
    const cleanPrice = Math.max(1, Math.floor(price));
    const available =
      currency === "CR"
        ? playerProfile.credits
        : currency === "FUEL"
        ? playerProfile.fuel || 0
        : Math.round(playerProfile.crystalBalance || 0);

    if (available < cleanPrice) {
      return {
        success: false,
        message: `Insufficient ${currency} balance for ${part.name}.`
      };
    }

    const newPart: SalvagePart = {
      ...part,
      id: `trade-part-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      obtainedFrom: part.obtainedFrom || "Player Trading Hub"
    };

    setPlayerProfile((prev) => {
      const next = { ...prev };
      if (currency === "CR") next.credits = Math.max(0, prev.credits - cleanPrice);
      if (currency === "FUEL") next.fuel = Math.max(0, (prev.fuel || 0) - cleanPrice);
      if (currency === "CRYSTALS") {
        next.crystalBalance = Math.max(0, Math.round((prev.crystalBalance || 0) - cleanPrice));
      }
      return next;
    });

    setPartsInventory((prev) => [newPart, ...prev]);

    return {
      success: true,
      addedPart: newPart,
      message: `Acquired ${newPart.name} for ${cleanPrice.toLocaleString()} ${currency}. Added to your Inventory.`
    };
  };

  const sellOwnedPart = (params: {
    partId: string;
    currency: CurrencyCode;
    customPrice?: number;
  }): { success: boolean; message: string; payout?: number } => {
    const { partId, currency, customPrice } = params;
    const target = partsInventory.find((p) => p.id === partId);
    if (!target) {
      return { success: false, message: "Selected part is no longer in your inventory." };
    }

    const baseCr = Math.max(100, target.valueCredits || 500);
    const payout =
      typeof customPrice === "number" && customPrice > 0
        ? Math.max(1, Math.floor(customPrice))
        : currency === "CR"
        ? baseCr
        : currency === "FUEL"
        ? Math.max(5, Math.round(baseCr / 20))
        : Math.max(1, Math.round(baseCr / 100));

    setPartsInventory((prev) => prev.filter((p) => p.id !== partId));
    setPlayerProfile((prev) => {
      const next = { ...prev };
      if (currency === "CR") next.credits = prev.credits + payout;
      if (currency === "FUEL") next.fuel = (prev.fuel || 0) + payout;
      if (currency === "CRYSTALS") {
        next.crystalBalance = Math.round((prev.crystalBalance || 0) + payout);
      }
      return next;
    });

    return {
      success: true,
      payout,
      message: `Traded ${target.name} for ${payout.toLocaleString()} ${currency}.`
    };
  };

  const sellPartsBulkForCredits = (
    partIds: string[]
  ): { success: boolean; message: string; payout?: number; soldCount?: number } => {
    const idSet = new Set(partIds);
    const targets = partsInventory.filter((p) => idSet.has(p.id));
    if (targets.length === 0) {
      return { success: false, message: "No valid owned parts selected to sell." };
    }
    const payout = targets.reduce(
      (sum, part) => sum + Math.max(100, part.valueCredits || 500),
      0
    );
    setPartsInventory((prev) => prev.filter((p) => !idSet.has(p.id)));
    setPlayerProfile((prev) => ({
      ...prev,
      credits: prev.credits + payout
    }));
    return {
      success: true,
      payout,
      soldCount: targets.length,
      message: `Sold ${targets.length} part${targets.length === 1 ? "" : "s"} directly for ${payout.toLocaleString()} CR.`
    };
  };

  const listPartForSale = (params: {
    partId: string;
    price: number;
    currency: "CRYSTALS" | "CR";
  }): { success: boolean; message: string; listing?: MarketplacePartListing } => {
    const { partId, price, currency } = params;
    const target = partsInventory.find((p) => p.id === partId);
    if (!target) {
      return { success: false, message: "Part not found in your inventory." };
    }
    if (!Number.isFinite(price) || price <= 0) {
      return { success: false, message: "Enter a listing price greater than 0." };
    }
    const cleanPrice =
      currency === "CRYSTALS" ? Math.max(1, Math.round(price)) : Math.max(100, Math.floor(price));
    const listing: MarketplacePartListing = {
      id: `part-list-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      seller: "Player",
      part: target,
      price: cleanPrice,
      currency,
      listedAt: new Date().toISOString()
    };
    setPartsInventory((prev) => prev.filter((p) => p.id !== partId));
    setMarketplacePartListings((prev) => [listing, ...prev]);
    return {
      success: true,
      listing,
      message: `Listed ${target.name} on the Marketplace for ${cleanPrice.toLocaleString()} ${currency}.`
    };
  };

  const listPartsBulkForSale = (params: {
    items: Array<{ partId: string; price: number }>;
    currency: "CRYSTALS" | "CR";
  }): { success: boolean; message: string; listedCount?: number } => {
    const { items, currency } = params;
    const priceById = new Map<string, number>();
    items.forEach((item) => {
      if (Number.isFinite(item.price) && item.price > 0) {
        priceById.set(
          item.partId,
          currency === "CRYSTALS" ? Math.max(1, Math.round(item.price)) : Math.max(100, Math.floor(item.price))
        );
      }
    });

    const targets = partsInventory.filter((p) => priceById.has(p.id));
    if (targets.length === 0) {
      return { success: false, message: "No valid owned parts selected to list." };
    }

    const nowIso = new Date().toISOString();
    const newListings: MarketplacePartListing[] = targets.map((part, idx) => ({
      id: `part-bulk-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 5)}`,
      seller: "Player",
      part,
      price: priceById.get(part.id) || 10,
      currency,
      listedAt: nowIso
    }));

    const listedSet = new Set(targets.map((p) => p.id));
    setPartsInventory((prev) => prev.filter((p) => !listedSet.has(p.id)));
    setMarketplacePartListings((prev) => [...newListings, ...prev]);

    const totalVal = newListings.reduce((sum, l) => sum + l.price, 0);
    return {
      success: true,
      listedCount: newListings.length,
      message: `Listed ${newListings.length} part${newListings.length === 1 ? "" : "s"} on the Marketplace (${totalVal.toLocaleString()} ${currency} total).`
    };
  };

  const unlistPartListing = (
    listingId: string
  ): { success: boolean; message: string } => {
    const target = marketplacePartListings.find((l) => l.id === listingId);
    if (!target) {
      return { success: false, message: "Marketplace listing not found." };
    }
    setMarketplacePartListings((prev) => prev.filter((l) => l.id !== listingId));
    setPartsInventory((prev) => [target.part, ...prev]);
    return {
      success: true,
      message: `Removed ${target.part.name} from the Marketplace and returned it to Inventory.`
    };
  };

  const purchaseMarketPartListing = (
    listingId: string
  ): { success: boolean; message: string; addedPart?: SalvagePart } => {
    const target = marketplacePartListings.find((l) => l.id === listingId);
    if (!target) {
      return { success: false, message: "Listing is no longer available." };
    }
    if (target.seller === "Player") {
      return unlistPartListing(listingId);
    }
    const res = purchaseMarketPart({
      part: target.part,
      price: target.price,
      currency: target.currency
    });
    if (res.success) {
      setMarketplacePartListings((prev) => prev.filter((l) => l.id !== listingId));
    }
    return res;
  };

  const tradeOwnedPart = (params: {
    offeredPartId: string;
    requestedPart: Omit<SalvagePart, "id">;
    cashAdjustment?: {
      currency: CurrencyCode;
      amount: number;
      direction: "pay" | "receive";
    };
  }): { success: boolean; message: string; receivedPart?: SalvagePart } => {
    const { offeredPartId, requestedPart, cashAdjustment } = params;
    const offered = partsInventory.find((p) => p.id === offeredPartId);
    if (!offered) {
      return { success: false, message: "Offered part could not be found in your inventory." };
    }

    const adjAmount = cashAdjustment ? Math.max(0, cashAdjustment.amount) : 0;
    const adjCurrency = cashAdjustment?.currency || "CR";
    const cleanAdj = Math.floor(adjAmount);

    if (cashAdjustment?.direction === "pay" && cleanAdj > 0) {
      const available =
        adjCurrency === "CR"
          ? playerProfile.credits
          : adjCurrency === "FUEL"
          ? playerProfile.fuel || 0
          : Math.round(playerProfile.crystalBalance || 0);
      if (available < cleanAdj) {
        return {
          success: false,
          message: `Need ${cleanAdj.toLocaleString()} ${adjCurrency} to balance this part trade.`
        };
      }
    }

    const receivedPart: SalvagePart = {
      ...requestedPart,
      id: `trade-swap-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      obtainedFrom: "Player Part Trade"
    };

    if (cashAdjustment && cleanAdj > 0) {
      setPlayerProfile((prev) => {
        const next = { ...prev };
        const sign = cashAdjustment.direction === "pay" ? -1 : 1;
        if (adjCurrency === "CR") next.credits = Math.max(0, prev.credits + sign * cleanAdj);
        if (adjCurrency === "FUEL") next.fuel = Math.max(0, (prev.fuel || 0) + sign * cleanAdj);
        if (adjCurrency === "CRYSTALS") {
          next.crystalBalance = Math.max(
            0,
            Math.round((prev.crystalBalance || 0) + sign * cleanAdj)
          );
        }
        return next;
      });
    }

    setPartsInventory((prev) => [receivedPart, ...prev.filter((p) => p.id !== offeredPartId)]);

    const diffLabel =
      cleanAdj > 0
        ? cashAdjustment?.direction === "pay"
          ? ` + ${cleanAdj.toLocaleString()} ${adjCurrency}`
          : ` (and received +${cleanAdj.toLocaleString()} ${adjCurrency})`
        : "";

    return {
      success: true,
      receivedPart,
      message: `Swapped ${offered.name}${diffLabel} for ${receivedPart.name}.`
    };
  };

  const tradeVehicles = (params: {
    playerVehicleId: string;
    targetVehicleId: string;
    sweetenerCurrency?: "CR" | "CRYSTALS";
    sweetenerAmount?: number;
  }): { success: boolean; message: string } => {
    const {
      playerVehicleId,
      targetVehicleId,
      sweetenerCurrency = "CRYSTALS",
      sweetenerAmount = 0
    } = params;

    if (playerVehicleId === targetVehicleId) {
      return { success: false, message: "Cannot trade a vehicle for itself." };
    }

    const playerCar = vehicles.find((v) => v.id === playerVehicleId && v.owner === "Player");
    const targetCar = vehicles.find((v) => v.id === targetVehicleId && v.owner !== "Player");

    if (!playerCar) {
      return { success: false, message: "Selected offered vehicle is not in your garage." };
    }
    if (!targetCar) {
      return { success: false, message: "Target vehicle is unavailable for trade." };
    }

    const cleanSweetener = Math.max(0, Math.floor(sweetenerAmount));

    if (cleanSweetener > 0) {
      const available =
        sweetenerCurrency === "CR" ? playerProfile.credits : Math.round(playerProfile.crystalBalance || 0);
      if (available < cleanSweetener) {
        return {
          success: false,
          message: `Insufficient ${sweetenerCurrency} for the trade difference.`
        };
      }

      setPlayerProfile((prev) => ({
        ...prev,
        credits:
          sweetenerCurrency === "CR"
            ? Math.max(0, prev.credits - cleanSweetener)
            : prev.credits,
        crystalBalance:
          sweetenerCurrency === "CRYSTALS"
            ? Math.max(0, Math.round((prev.crystalBalance || 0) - cleanSweetener))
            : prev.crystalBalance
      }));
    }

    const counterOwner = targetCar.owner || "Rival Collector";
    const nowIso = new Date().toISOString();

    setVehicles((prev) =>
      prev.map((v) => {
        if (v.id === targetCar.id) {
          return {
            ...v,
            owner: "Player",
            isListed: false,
            listPrice: undefined,
            history: [
              {
                id: `tx-trade-in-${Date.now()}`,
                tokenId: v.tokenId,
                type: "Trade",
                from: counterOwner,
                to: playerProfile.walletAddress || "Player",
                price: cleanSweetener > 0 ? cleanSweetener : undefined,
                currency:
                  cleanSweetener > 0
                    ? sweetenerCurrency === "CR"
                      ? "Credits"
                      : "CRYSTALS"
                    : undefined,
                timestamp: nowIso
              },
              ...v.history
            ]
          };
        }
        if (v.id === playerCar.id) {
          return {
            ...v,
            owner: counterOwner,
            isListed: false,
            listPrice: undefined,
            history: [
              {
                id: `tx-trade-out-${Date.now()}`,
                tokenId: v.tokenId,
                type: "Trade",
                from: playerProfile.walletAddress || "Player",
                to: counterOwner,
                price: cleanSweetener > 0 ? cleanSweetener : undefined,
                currency:
                  cleanSweetener > 0
                    ? sweetenerCurrency === "CR"
                      ? "Credits"
                      : "CRYSTALS"
                    : undefined,
                timestamp: nowIso
              },
              ...v.history
            ]
          };
        }
        return v;
      })
    );

    if (selectedVehicleId === playerCar.id) {
      setSelectedVehicleId(targetCar.id);
    }

    return {
      success: true,
      message: `Trade completed! Received ${targetCar.manufacturer} ${targetCar.model} #${targetCar.tokenId} for your ${playerCar.manufacturer} ${playerCar.model} #${playerCar.tokenId}${
        cleanSweetener > 0 ? ` + ${cleanSweetener.toLocaleString()} ${sweetenerCurrency}` : ""
      }.`
    };
  };

  return (
    <GameContext.Provider value={{
      vehicles,
      playerProfile,
      crews,
      myCrewId,
      friends,
      crewInvites,
      partsInventory,
      marketplacePartListings,
      vehicleProjects,
      activeTab,
      previousTab,
      selectedVehicleId,
      racingPreferences,
      setRacingPreferences,
      startRacing,
      hqRenderMode,
      setHqRenderMode,
      connectWallet,
      disconnectWallet,
      purchaseWalletAsset,
      convertCreditsToFuel,
      exchangeCurrencies,
      purchaseMarketPart,
      purchaseMarketPartListing,
      listPartForSale,
      listPartsBulkForSale,
      unlistPartListing,
      sellOwnedPart,
      sellPartsBulkForCredits,
      tradeOwnedPart,
      tradeVehicles,
      setActiveTab,
      goBackTab,
      setSelectedVehicleId,
      purchaseVehicle,
      listVehicle,
      unlistVehicle,
      installPart,
      updateCosmetics,
      placeBid,
      createCrew,
      joinCrew,
      leaveCrew,
      addFriend,
      removeFriend,
      sendCrewInvite,
      acceptCrewInvite,
      declineCrewInvite,
      disassembleVehicle,
      assembleVehicleFromParts,
      assembleProject,
      installPartToProject,
      addSalvagePartToInventory,
      scavengeSalvageYard,
      updatePlayerAvatar,
      unlockRacer,
      unlockAllRacers,
      claimAchievement,
      dailyMissions,
      dailyStreak,
      isGrandBonusClaimed,
      claimDailyMissionReward,
      claimGrandDailyBonus,
      recordDailyMissionProgress,
      simulateCompleteMission,
      resetDailyMissions,
      botChallenges,
      launchChallengeRace,
      competeFuelMission,
      claimChallengeReward,
      resetChallengeProgress,
      activeBets,
      settledBets,
      dailyRaceSchedule,
      timedCarbonBank,
      claimRaceSlot,
      releaseRaceSlot,
      placeRaceBet,
      settleRaceResults,
      unlockedSpecializedParts,
      equipSpecializedPart,
      removeSpecializedPart,
      openPartPack,
      openCarPack,
      mintFactoryVehicle
    }}>
      {children}
    </GameContext.Provider>
  );
}

export function useGame(): GameContextType {
  const context = useContext(GameContext);
  if (context === undefined) {
    return {
      vehicles: [],
      playerProfile: INITIAL_PLAYER_PROFILE,
      crews: CREWS,
      myCrewId: null,
      friends: INITIAL_FRIENDS,
      crewInvites: INITIAL_INVITES,
      partsInventory: INITIAL_PARTS_INVENTORY,
      marketplacePartListings: INITIAL_MARKET_PART_LISTINGS,
      vehicleProjects: INITIAL_VEHICLE_PROJECTS,
      activeTab: "home",
      previousTab: "home",
      selectedVehicleId: null,
      racingPreferences: null,
      hqRenderMode: false,
      setHqRenderMode: () => {},
      connectWallet: () => {},
      disconnectWallet: () => {},
      purchaseWalletAsset: () => ({ success: false, message: "Context unavailable" }),
      convertCreditsToFuel: () => ({ success: false, message: "Context unavailable" }),
      exchangeCurrencies: () => ({ success: false, message: "Context unavailable" }),
      purchaseMarketPart: () => ({ success: false, message: "Context unavailable" }),
      purchaseMarketPartListing: () => ({ success: false, message: "Context unavailable" }),
      listPartForSale: () => ({ success: false, message: "Context unavailable" }),
      listPartsBulkForSale: () => ({ success: false, message: "Context unavailable" }),
      unlistPartListing: () => ({ success: false, message: "Context unavailable" }),
      sellOwnedPart: () => ({ success: false, message: "Context unavailable" }),
      sellPartsBulkForCredits: () => ({ success: false, message: "Context unavailable" }),
      tradeOwnedPart: () => ({ success: false, message: "Context unavailable" }),
      tradeVehicles: () => ({ success: false, message: "Context unavailable" }),
      setActiveTab: () => {},
      goBackTab: () => {},
      setSelectedVehicleId: () => {},
      setRacingPreferences: () => {},
      startRacing: () => {},
      purchaseVehicle: () => false,
      listVehicle: () => {},
      unlistVehicle: () => {},
      installPart: () => {},
      updateCosmetics: () => {},
      placeBid: () => {},
      createCrew: () => {},
      joinCrew: () => {},
      leaveCrew: () => {},
      addFriend: () => false,
      removeFriend: () => {},
      sendCrewInvite: () => {},
      acceptCrewInvite: () => {},
      declineCrewInvite: () => {},
      disassembleVehicle: () => ({ success: false, partsCount: 0, message: "" }),
      assembleVehicleFromParts: () => null,
      assembleProject: () => ({ success: false, message: "" }),
      installPartToProject: () => false,
      addSalvagePartToInventory: () => {},
      scavengeSalvageYard: () => INITIAL_PARTS_INVENTORY[0],
      updatePlayerAvatar: () => {},
      unlockRacer: () => {},
      unlockAllRacers: () => {},
      claimAchievement: () => {},
      dailyMissions: INITIAL_DAILY_MISSIONS,
      dailyStreak: 5,
      isGrandBonusClaimed: false,
      claimDailyMissionReward: () => ({ success: false, message: "" }),
      claimGrandDailyBonus: () => ({ success: false, message: "" }),
      recordDailyMissionProgress: () => {},
      simulateCompleteMission: () => {},
      resetDailyMissions: () => {},
      botChallenges: [],
      launchChallengeRace: () => {},
      competeFuelMission: () => ({ success: false, message: "Context unavailable" }),
      claimChallengeReward: () => ({ success: false, message: "" }),
      resetChallengeProgress: () => {},
      activeBets: [],
      settledBets: [],
      dailyRaceSchedule: [],
      timedCarbonBank: { totalCredits: 18450, totalCrystals: 485, racesSettled: 6 },
      claimRaceSlot: () => ({ success: false, message: "Context unavailable" }),
      releaseRaceSlot: () => {},
      placeRaceBet: () => ({ success: false, message: "Context unavailable" }),
      settleRaceResults: (params) => ({
        raceId: params.raceId,
        trackName: params.trackName,
        isSpectatorOnly: params.isSpectatorOnly,
        participantRewardCredits: 0,
        participantRewardCrystals: 0,
        participantRewardFuel: 0,
        participantRewardXp: 0,
        totalPoolCr: 0,
        totalPoolCrystals: 0,
        bankCutCr: 0,
        bankCutCrystals: 0,
        racerSplitCr: 0,
        racerSplitCrystals: 0,
        ownedCarsSplitCr: 0,
        ownedCarsSplitCrystals: 0,
        settledBets: [],
        totalBetPayoutCr: 0,
        totalBetPayoutCrystals: 0,
        totalBetPayoutFuel: 0,
        standings: params.standings
      }),
      unlockedSpecializedParts: {},
      equipSpecializedPart: () => ({ success: false, message: "Context unavailable" }),
      removeSpecializedPart: () => {},
      openPartPack: () => ({ success: false, message: "Context unavailable" }),
      openCarPack: () => ({ success: false, message: "Context unavailable" }),
      mintFactoryVehicle: () => ({ success: false, message: "Context unavailable" })
    };
  }
  return context;
}


