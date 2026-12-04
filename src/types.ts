/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { EngineType } from "./utils/engineAudio";

export interface VehicleStats {
  engine: number;
  drivetrain: number;
  handling: number;
}

export type UpgradeLevel = "Stock" | "Street" | "Sport" | "Race" | "Exotic";

export interface VehicleParts {
  // Engine Components
  engine: UpgradeLevel;
  camshaft: UpgradeLevel;
  pistons: UpgradeLevel;
  valves: UpgradeLevel;
  displacement: UpgradeLevel;
  connectingRods?: UpgradeLevel;
  headers?: UpgradeLevel;
  engineManifold: UpgradeLevel;
  ignition: UpgradeLevel;
  oil: UpgradeLevel;
  fuelSystem: UpgradeLevel;
  flexFuel?: UpgradeLevel;
  airFilter: UpgradeLevel;
  // Cooling & Chassis Electronics / Aero Actuation
  intercooler?: UpgradeLevel;
  radiator?: UpgradeLevel;
  ecuTune?: UpgradeLevel;
  nitrousSystem?: UpgradeLevel;
  oilCooler?: UpgradeLevel;
  activeAero?: UpgradeLevel;

  // Forced Induction
  forcedInduction: "None" | "Single Turbo" | "Twin Turbo" | "Supercharger";
  forcedInductionLevel: UpgradeLevel;

  // Drivetrain
  transmission: UpgradeLevel;
  flywheel?: UpgradeLevel;
  clutch: UpgradeLevel;
  differential: UpgradeLevel;
  driveshaft: UpgradeLevel;
  driveline: UpgradeLevel;
  shortShifter?: UpgradeLevel;
  axles?: UpgradeLevel;

  // Suspension
  suspension: UpgradeLevel;
  controlArms?: UpgradeLevel;
  strutBars: UpgradeLevel;
  swayBars: UpgradeLevel;
  chassisBracing?: UpgradeLevel;

  // Braking
  brakePads: UpgradeLevel;
  brakeRotors: UpgradeLevel;
  masterCylinder?: UpgradeLevel;
  brakeLines?: UpgradeLevel;
}

export type DecalZone =
  | "hood"
  | "roof"
  | "left_side"
  | "right_side"
  | "rear"
  | "windshield";

export type DecalStickerShape =
  | "stripe_band"
  | "double_stripe"
  | "circle"
  | "triangle"
  | "chevron"
  | "diamond"
  | "hexagon"
  | "star"
  | "slash"
  | "flame"
  | "lightning"
  | "wing_crest"
  | "checkered"
  | "crosshair"
  | "shield"
  | "crown"
  | "kanji_drift"
  | "number_plate"
  | "timed_carbon";

export interface PlacedDecalSticker {
  id: string;
  zone: DecalZone;
  shape: DecalStickerShape;
  label?: string;
  x: number; // 0..1 normalized
  y: number; // 0..1 normalized
  scale: number; // 0.25..2.4
  rotation: number; // -180..180 deg
  color: string;
  strokeColor?: string;
  opacity: number; // 0.15..1.0
  flipX?: boolean;
  mirrorBothSides?: boolean;
}

export interface VehicleCosmetics {
  paintColor: string; // Hex color code
  paintFinish?: "gloss" | "matte" | "metallic" | "satin" | "chrome" | "chameleon";
  underglow: string; // Hex color, "rainbow" or "off"
  spoiler: string; // "none" | "stock" | "ducktail" | "carbon-blade" | "gt-wing" | "timeattack-race" | ...
  mirrors: string; // "stock" | "carbon-gt" | "aero-blade" | "body" | "chrome-bullet" | "dtm-carbon"
  tint: string; // "clear" | "limo-black" | "chameleon" | "gold-reflect" | "midnight-blue"
  windshieldDecal: string; // "TIMED CARBON" | "SPEEDHUNTER" | "KESTREL RACING" | "DRIFT KING" | "NONE"
  windowDecals: string; // "NONE" | "SPONSOR STACK" | "CREW EMBLEM" | "RACE NUMBER 07"
  bodyDecals: string; // "none" | "timed-carbon-livery" | "kestrel-stripes" | "cyber-drift" | "carbon-accents"
  doorDecal: string; // "NONE" | "#07" | "TIMED CARBON" | "DRIFT"
  rimStyle: string; // "BBS Mesh" | "Forged 5-Spoke" | "Chrome Deep Dish" | "Carbon Aero" | "Volk TE37"
  outerRimColor: string; // "Same as Rim" | "Cyan Glow" | "Ruby Red" | "Anodized Gold" | "Chrome Edge"
  tireStyle: string; // "Street Slick" | "White Lettering" | "Semi-Slick Red" | "Nitro Tread" | "Hoosier Drag Radial"
  tireCompound?: string; // "Street Hard" | "Sport Semi-Slick" | "Competition Soft" | "Drag Radial" | "Drift Compound"
  tireSmokeColor?: string; // Hex color for burnout smoke
  tireProfile?: string; // "Ultra Low (25)" | "Track Spec (30)" | "Street (35)" | "Drag Meat (45)"
  tireWidth?: string; // "275mm" | "305mm" | "335mm" | "355mm"
  caliperColor: string; // "#ef4444" | "#38bdf8" | "#ccff00" | "#eab308" | "#a855f7"
  brakeRotorStyle?: string; // "Cross-Drilled Steel" | "Slotted J-Hook Track" | "Wave Carbon-Ceramic" | "Gold-Hat Floating GT3"
  wheelHubStyle?: string; // "5-Lug Chrome Studs" | "Red Titanium Lug Ring" | "Gold Centerlock Nut" | "Cyan Billet Centerlock"
  headlights: string; // "Crystal White" | "Electric Blue" | "Acid Yellow" | "Demon Red" | "Violet LED"
  headlightStyle?: string; // "Factory Projector" | "Quad Angel-Eye Halo" | "LED Matrix Blade" | "Endurance GT Yellow" | "X-Cross Rally Tape" | "Cyber Laser Bar"
  taillights?: string; // "Factory Ruby Red" | "Smoked Blackout" | "Clear Euro LED" | "Neon Cyber Pulse" | "Yellow Endurance GT" | "Sequential Tri-Bar" | "Quad Afterburner Halo"
  bumperFront: string; // "Stock" | "Carbon Splitter" | "Twin Canards" | "Widebody Kestrel" | ...
  bumperRear: string; // "Stock" | "LED Diffuser" | "Carbon GT Diffuser" | ...
  sideSkirts: string; // "Stock" | "Carbon Blade" | "Widebody Flare" | ...
  canards?: string; // "None" | "Single Carbon Diveplanes" | "Twin-Tier GT3 Canards" | "Rear Bumper Aero Spats" | "Full Time-Attack Aero Fins"
  splitterRods?: string; // "None" | "Chrome Titanium Rods" | "Red Anodized Turnbuckles" | "Cyan Cyber Struts" | "Gold Motorsport Rods"
  hood: string; // "Stock" | "Vented Carbon" | "Double Scoop" | "Glass Engine Window" | ...
  roof: string; // "Stock Body" | "Carbon Roof" | "Panoramic Glass" | "Roof Scoop" | "Roof Rack"
  roofFront: string; // "None" | "Sunvisor Banner" | "LED Lightbar" | "Carbon Gurney Strip"
  roofRear: string; // "None" | "Vortex Generators" | "Roof Lip Spoiler" | "Center Dorsal Fin"
  trunk: string; // "Stock Trunk" | "Carbon Trunk Lid" | "Ducktail Molding" | ...
  antenna: string; // "Sharkfin" | "Twin Whip" | "Stubby Carbon" | "Delete"
  exhaust: string; // "Dual Chrome" | "Titanium Flame" | "Quad Carbon" | "Side Pipe Exhaust" | "Straight Flame Thrower"
  bodyKit?: string; // e.g. "Stock", "Vettori V1", "Street Fighter", "Carbon Aero"
  rearLouvers?: string; // "None" | "Matte Aero Louvers" | "Carbon Race Slats" | "Aluminum Heritage Louvers"
  rollCage?: string; // "None" | "Street Half-Cage" | "FIA GT3 Neon Cage" | "Titanium Full Cage"
  interiorTrim?: string; // "Stock Trim" | "Carbon Bucket + Red Harness" | "Alcantara GT3 + Telemetry" | "Stripped Drift Spec"
  towHook?: string; // "None" | "Track Red Billet Loop" | "Gold Anodized Ring" | "Nylon Race Strap" | "Cyan Forged Hook"
  fenderVents?: string; // "Stock Clean" | "GT3 Carbon Louvers" | "Side Extractors" | "Forged Aero Gills"
  plateStyle?: string; // "Clean Delete" | "Timed Carbon Plate" | "JDM Tilted Plate" | "Euro Spec Plate" | "Race Transponder"
  decalPattern?: string; // e.g. "Dual Le Mans Stripes" | "Touge Drift Slash" | "Works Tri-Stripe" | "Heritage Roundel" | "None"
  decalPrimaryColor?: string; // Hex color for primary decal graphic
  decalSecondaryColor?: string; // Hex color for secondary accent decal layer
  decalPlacement?: "full" | "hood_roof" | "sides" | "rear"; // Decal zone coverage
  decalScale?: number; // 60 - 140 (%)
  decalOpacity?: number; // 20 - 100 (%)
  customDoorText?: string; // Custom door racing number / callsign (up to 10 chars)
  customStickers?: PlacedDecalSticker[]; // Interactive drag-and-drop wrap & windshield stickers
}

export interface Vehicle {
  id: string; // e.g. "#428"
  tokenId: number; // e.g. 428
  manufacturer: string;
  model: string;
  class: "S" | "A" | "B" | "C";
  baseCPR: number;
  totalCPR: number;
  stats: VehicleStats;
  parts: VehicleParts;
  cosmetics: VehicleCosmetics;
  engineType?: EngineType;
  horsepower?: number;
  topSpeed?: number;
  cprRating?: number;
  owner: string; // pilot tag or "Player" or "Market"
  isListed: boolean;
  listPrice?: number; // In Crystals or Credits
  listCurrency?: "CRYSTALS" | "Credits" | "USD";
  rarity: "Standard" | "Rare" | "Epic" | "Legendary";
  imageUrl: string; // gradient / design placeholder or local canvas path
  history: TransactionRecord[];
  set?: string;
  year?: number;
  weightKg?: number;
  drive?: "RWD" | "AWD" | "FWD";
  speedRating?: number;
  accelRating?: number;
  handlingRating?: number;
  gripRating?: number;
  isFavorite?: boolean;
  totalMints?: number;
  editionBadge?: string;
  tagline?: string;
  specializedPartIds?: string[];
}

export type CurrencyCode = "CR" | "CRYSTALS" | "FUEL";

export interface TransactionRecord {
  id: string;
  tokenId: number;
  type: "Mint" | "Sale" | "Listing" | "Transfer" | "Bid" | "Trade";
  from: string;
  to: string;
  price?: number;
  currency?: "CRYSTALS" | "Credits" | "USD";
  timestamp: string;
}

export interface MarketplaceStats {
  floorPrice: number; // In Crystals
  highestOffer: number; // In Crystals
  lastSale: number; // In Crystals
  activeListings: number;
  collectionVolume: number; // In Crystals
  totalOwners: number;
}

export interface Crew {
  id: string;
  name: string;
  tag: string;
  logoUrl: string;
  accentColor: string;
  membersCount: number;
  territoryRank: number;
  totalReputation: number;
  crewGarage: Vehicle[];
  description: string;
  leader?: string;
  members?: CrewMember[];
}

export interface CrewMember {
  id: string;
  username: string;
  role: "Leader" | "Co-Leader" | "Officer" | "Driver" | "Recruit";
  joinedDate: string;
  repContributed: number;
  activeCar: string;
  avatarUrl: string;
  isOnline: boolean;
}

export interface Friend {
  id: string;
  username: string;
  driverTag: string;
  level: number;
  rep: number;
  status: "online" | "in-race" | "tuning" | "offline";
  avatarUrl: string;
  favoriteCar: string;
  crewTag?: string;
  crewName?: string;
}

export interface CrewInvite {
  id: string;
  crewId: string;
  crewName: string;
  crewTag: string;
  fromUser: string;
  toUser: string;
  timestamp: string;
  status: "pending" | "accepted" | "declined";
}

export interface PlayerProfile {
  username: string;
  email: string;
  level: number;
  xp: number;
  nextLevelXp: number;
  avatarUrl: string;
  credits: number; // CR
  fuel: number; // FUEL token
  crystalBalance: number; // Crystals
  reputation: string; // e.g. "LEGEND" or "UNDERGROUND"
  achievementsCount: number;
  marketplaceReputation: number; // out of 100
  walletConnected: boolean;
  walletAddress?: string;
  walletType?: "PilotVault" | "None";
  unlockedRacerIds?: number[];
  claimedAchievementIds?: string[];
}

export type PartCategory = 
  | "chassis"
  | "engine"
  | "forced_induction"
  | "transmission"
  | "suspension"
  | "brakes"
  | "aero"
  | "wheels";

export interface SalvagePart {
  id: string;
  name: string;
  category: PartCategory;
  rarity: "Standard" | "Rare" | "Epic" | "Legendary";
  manufacturer?: string;
  compatibleArchetype?: string; // "gt3_prototype", "jdm_tuner", "italian_super", "american_muscle", "cyber_hyper", etc.
  engineType?: EngineType;
  level: UpgradeLevel;
  cprContribution: number;
  horsepowerBoost?: number;
  description: string;
  iconName: string;
  imageUrl?: string;
  valueCredits: number;
  obtainedFrom?: string;
  specializedPartId?: string;
}

export interface MarketplacePartListing {
  id: string;
  seller: string;
  part: SalvagePart;
  price: number;
  currency: CurrencyCode;
  listedAt: string;
}

export interface VehicleProject {
  id: string;
  name: string;
  targetManufacturer: string;
  targetModel: string;
  targetEngineType: EngineType;
  description: string;
  difficulty: "Beginner" | "Intermediate" | "Master Builder" | "Exotic Prototype";
  rewardCPR: number;
  rewardHP: number;
  requiredParts: {
    category: PartCategory;
    name: string;
    partId?: string;
    isInstalled: boolean;
  }[];
  isCompleted: boolean;
  assembledVehicleId?: string;
}

// ==========================================
// DAILY MISSIONS SYSTEM TYPES
// ==========================================

export type MissionCategory = "racing" | "tuning" | "exotic";

export interface DailyMissionReward {
  credits?: number;
  fuel?: number;
  crystals?: number;
  xp?: number;
  part?: SalvagePart;
}

export interface DailyMission {
  id: string;
  title: string;
  description: string;
  category: MissionCategory;
  currentProgress: number;
  targetGoal: number;
  unit: string;
  isCompleted: boolean;
  isClaimed: boolean;
  reward: DailyMissionReward;
  actionTab: "race" | "garage" | "contracts" | "workshop";
  actionLabel: string;
  rarity: "Standard" | "Rare" | "Epic" | "Legendary";
  iconName: string;
}

export interface DailyMissionsState {
  lastResetDate: string; // YYYY-MM-DD
  streakDays: number;
  missions: DailyMission[];
  grandBonusClaimed: boolean;
}

// ==========================================
// TRACK RACE SCHEDULE, BETTING & PAYOUT TYPES
// ==========================================

export interface TimedCarbonBankState {
  totalCredits: number;
  totalCrystals: number;
  racesSettled: number;
}

export interface RaceRacerLineupItem {
  id: string;
  driver: string;
  avatarUrl?: string;
  vehicle: Partial<Vehicle>;
  vehicleId?: string;
  tokenId?: number;
  ownerAddress?: string;
  isPlayerOwned?: boolean;
  placedPoolCr?: number;
  placedPoolCrystals?: number;
  color: string;
  isPlayer: boolean;
  isBot?: boolean;
  replacedBotDriver?: string;
  cpr: number;
  topSpeed: number;
  accel: number;
  winChancePct: number;
  odds: number; // Decimal multiplier e.g. 2.4 means 2.4x wager return for 1st
}

export interface TrackRaceEvent {
  id: string;
  trackId: string;
  title: string;
  heatNumber: number;
  scheduledTimeLabel?: string;
  scheduledTimestampMs?: number;
  slotIndex?: number;
  maxSlots?: number;
  status: "live" | "upcoming";
  currentLap: number;
  totalLaps: number;
  startsInSeconds: number;
  elapsedSeconds: number;
  initialProgressRatio: number; // 0 for upcoming, 0.25..0.72 for live races
  poolCredits: number;
  poolCrystals?: number;
  bankSharePct?: number;
  racerSharePct?: number;
  requiredBroadcast?: boolean;
  roster: RaceRacerLineupItem[];
}

export interface RaceBet {
  id: string;
  raceId: string;
  trackId: string;
  trackName: string;
  racerId: string;
  racerDriver: string;
  racerColor: string;
  vehicleTokenId?: number;
  vehicleOwner?: string;
  currency: "CR" | "CRYSTALS" | "FUEL";
  amount: number;
  odds: number;
  potentialPayout: number;
  timestamp: string;
  status: "active" | "settled";
  finalRank?: number;
  payoutAmount?: number;
  crystalPayoutAmount?: number;
}

export interface RaceResultEntry {
  rank: number;
  id: string;
  driver: string;
  model: string;
  color: string;
  isPlayer: boolean;
  isPlayerOwned?: boolean;
  tokenId?: number;
  ownerAddress?: string;
  speedMph: number;
  gapString: string;
  totalDistance: number;
  participantPayoutCr?: number;
  participantPayoutCrystals?: number;
}

export interface RaceSettlementSummary {
  raceId: string;
  trackName: string;
  isSpectatorOnly: boolean;
  participantRank?: number;
  participantRewardCredits: number;
  participantRewardCrystals?: number;
  participantRewardFuel: number;
  participantRewardXp: number;
  totalPoolCr?: number;
  totalPoolCrystals?: number;
  bankCutCr?: number;
  bankCutCrystals?: number;
  racerSplitCr?: number;
  racerSplitCrystals?: number;
  ownedCarsSplitCr?: number;
  ownedCarsSplitCrystals?: number;
  settledBets: RaceBet[];
  totalBetPayoutCr: number;
  totalBetPayoutCrystals?: number;
  totalBetPayoutFuel: number;
  standings: RaceResultEntry[];
  challengeId?: string;
  challengeTitle?: string;
  challengeProgressUpdated?: boolean;
  challengeCompletedNow?: boolean;
}

// ==========================================
// DAILY & WEEKLY AI BOT CHALLENGES (LEVEL & OWNERSHIP SCALED)
// ==========================================

export type BotChallengeCadence = "daily" | "weekly";

export interface BotChallengeReward {
  credits: number;
  fuel: number;
  crystals?: number;
  xp: number;
  part?: SalvagePart;
}

export interface BotChallenge {
  id: string;
  cadence: BotChallengeCadence;
  title: string;
  subtitle: string;
  description: string;
  trackId: string;
  trackName: string;
  totalLaps: number;
  requiredMinLevel: number;
  requiredCarClass?: "C" | "B" | "A" | "S";
  requiredManufacturer?: string;
  requiredMinCarsOwned?: number;
  requiredMinPartsOwned?: number;
  isUnlocked: boolean;
  unlockReason: string;
  lockReason?: string;
  targetRankMax: number;
  targetCompletions: number;
  currentCompletions: number;
  isCompleted: boolean;
  isClaimed: boolean;
  aiGridSize: number;
  aiCprOffset: number;
  aiBossName: string;
  aiBossCar: string;
  rewards: BotChallengeReward;
}

// ==========================================
// MANUFACTURER SPECIALIZED PARTS & RADAR TELEMETRY
// ==========================================

export type SpecializedPartSlot = "powertrain" | "chassis_aero" | "handling_electronics";

export interface PerformanceMetricSet {
  acceleration: number;
  topSpeed: number;
  braking: number;
  handling: number;
  aero: number;
}

export interface VehiclePerformanceMetrics {
  acceleration: number;
  topSpeed: number;
  braking: number;
  handling: number;
  aero: number;
  stock: PerformanceMetricSet;
  deltas: PerformanceMetricSet;
  effectiveHp: number;
  estimatedTopSpeedMph: number;
  zeroToSixtySec: number;
}

export interface ManufacturerSpecializedPart {
  id: string;
  name: string;
  manufacturer: string;
  archetype: string;
  slot: SpecializedPartSlot;
  rarity: "Rare" | "Epic" | "Legendary" | "Exotic";
  cprBonus: number;
  hpBonus: number;
  metricBoosts: PerformanceMetricSet;
  costCredits: number;
  costCrystals: number;
  hardwareTag: string;
  description: string;
}

// ==========================================
// PART PACKS & CAR PACKS (CRYSTALS + CR)
// ==========================================

export type PackCurrency = "CRYSTALS" | "CR" | "CARD";

export interface PackOddsEntry {
  rarity: "Standard" | "Rare" | "Epic" | "Legendary" | "Exotic";
  chancePct: number;
}

export interface PartPackDefinition {
  id: string;
  name: string;
  tierLabel: string;
  tagline: string;
  description: string;
  itemCount: number;
  guaranteedRarity: "Rare" | "Epic" | "Legendary";
  specializedDropChancePct: number;
  priceCrystals: number;
  priceCr: number;
  accentColor: string;
  odds: PackOddsEntry[];
}

export interface CarPackDefinition {
  id: string;
  name: string;
  tierLabel: string;
  tagline: string;
  description: string;
  guaranteedMinClass: "B" | "A" | "S";
  specializedEquipChancePct: number;
  featuredManufacturers: string[];
  priceCrystals: number;
  priceCr: number;
  accentColor: string;
  odds: PackOddsEntry[];
}

export interface PackOpeningResult {
  packType: "part" | "car";
  packName: string;
  currency: PackCurrency;
  amountPaid: number;
  pulledParts?: SalvagePart[];
  unlockedSpecializedParts?: ManufacturerSpecializedPart[];
  pulledVehicle?: Vehicle;
  bonusPreInstalledSpec?: ManufacturerSpecializedPart;
}

