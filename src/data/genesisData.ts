/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import {
  Vehicle,
  VehicleParts,
  VehicleCosmetics,
  TransactionRecord,
  Crew,
  PlayerProfile,
  UpgradeLevel,
  MarketplaceStats,
  ManufacturerSpecializedPart,
  VehiclePerformanceMetrics
} from "../types";
import { EngineType } from "../utils/engineAudio";
import { getManufacturerBodyCatalog } from "./manufacturerBodyParts";
import { calculateVehicleEconomyProfile, estimateVehicleTopSpeedMph, getVehicleClassForCPR, inferVehicleDiscipline } from "./vehicleEconomy";

export const MANUFACTURERS = [
  "Kestrel",
  "Bramwell",
  "Caliber",
  "Vettori",
  "Bruckner",
  "Mercer",
  "Hellion",
  "Celeris",
  "Kyber",
  "Tetsuo",
  "Echelon",
  "Acheron",
  "Kaze",
  "Kranz",
  "Verona",
  "Hoshino"
];

export const VEHICLE_MODELS = [
  "667 GT2",
  "Aeon 27B",
  "Dart 250E",
  "Enterprise F77",
  "Pacifica MX10",
  "Sierra-X",
  "Spirit Z",
  "Stadale MK7",
  "ZHX",
  "Thor Supercharger",
  "Type-R 4-Rotor",
  "Cyber-9 Boxer Turbo",
  "Stradale V12",
  "V10 Atelier",
  "Tachyon Hyperdrive",
  "FR-S Rocket Bunny",
  "tC Time-Attack",
  "M4 GT3",
  "M3 Touring Spec",
  "SF90 Stradale",
  "488 Pista",
  "GT-R Nismo R35",
  "Skyline GT-R R34",
  "Caliber Striker SRT-10",
  "Caliber Thunderbolt Stepside",
  "Hellion Baja-X Trophy",
  "Hellion Dune-Runner 4x4",
  "Pro-Mod 1500 Baja Truck"
];

export const PAINT_COLORS = [
  "#ef4444", // Racing Red
  "#38bdf8", // Electric Blue
  "#10b981", // Acid Emerald
  "#f59e0b", // Solar Gold
  "#a855f7", // Ultra Violet
  "#ec4899", // Hot Magenta
  "#f97316", // Sunset Orange
  "#64748b", // Nardo Grey
  "#0f172a", // Midnight Black
  "#f8fafc", // Alpine White
  "#06b6d4", // Cyber Teal
  "#84cc16", // Toxic Lime
  "#facc15", // Solar Yellow
  "#2563eb", // Cobalt Works Blue
  "#be123c", // Crimson Burgundy
  "#14b8a6", // Petronas Mint
  "#e2e8f0", // Liquid Silver
  "#4f46e5"  // Indigo Pearl
];

export const PAINT_FINISHES = ["gloss", "matte", "metallic", "satin", "chrome", "chameleon"] as const;

export const UNDERGLOW_OPTIONS = [
  "#00f0ff", // Cyber Blue
  "#ff007f", // Neon Pink
  "#39ff14", // Toxic Green
  "#ffb700", // Solar Gold
  "#9d00ff", // Ultra Violet
  "#ef4444", // Infernus Red
  "rainbow", // Rainbow RGB
  "off"      // Off
];

export const SPOILER_OPTIONS = [
  "GT Wing",
  "Swan-Neck Endurance Wing",
  "Chassis-Mount GT3 Wing",
  "Active Hydraulic Wing",
  "Dual-Plane Drag Wing",
  "Carbon Blade",
  "Ducktail",
  "Wickerbill Track Spoiler",
  "Tailgate Wickerbill Spoiler",
  "Cab-Top Sport Truck Wing",
  "Hellion Baja Chase Rack w/ Angled Spare",
  "Sport Truck Rollbar w/ Twin Spots",
  "Bed-Rail Carbon GT Wing",
  "Stock Lip",
  "Hyper TimeAttack",
  "None"
];

export const EXHAUST_OPTIONS = [
  "Dual Chrome",
  "Titanium Flame Tip",
  "Quad Carbon Fiber",
  "Side Pipe Exhaust",
  "Stepside Side-Exit Chrome Pipes",
  "Dual Behind-Cab Vertical Smokestacks",
  "Baja High-Clearance Turn-Down Dump",
  "Flame Thrower Straight",
  "Center Dual Oval",
  "Quad Burnt Titanium"
];

export const HOOD_OPTIONS = [
  "Vented Carbon",
  "Center NACA Duct Hood",
  "Triple Heat Extractors",
  "Blower Cutout Scoop",
  "Functional Shaker Supercharger Hood",
  "Cowl Induction Street-Truck Dome",
  "Louvered Desert Heat Extractor Hood",
  "Forged Carbon Aero Hood",
  "Double Scoop",
  "Glass Engine Window",
  "Stock Body"
];

export const BUMPER_FRONT_OPTIONS = [
  "Carbon Splitter",
  "Time-Attack Splitter Rods",
  "Twin Canards",
  "Fog-Light Rally Dam",
  "Vented Carbon Whiskers",
  "Widebody Kestrel",
  "Tubular Baja Prerunner Bull Bar",
  "Steel Winch Recovery Bumper + D-Rings",
  "Aluminum Desert Bash Skid Plate",
  "Lowered Air-Dam Splitter Bar",
  "Stock Bumper"
];

export const BUMPER_REAR_OPTIONS = [
  "LED Diffuser",
  "Carbon GT Diffuser",
  "Center-Exit Venturi Tunnels",
  "DTM Deep Strake Diffuser",
  "Widebody Rear Aero Fins",
  "High-Clearance Baja Tube Bumper",
  "Flush Painted Street Roll Pan",
  "Heavy-Duty Step Bumper + Hitch",
  "Stock Bumper"
];

export const SIDE_SKIRTS_OPTIONS = [
  "Carbon Blade Extension",
  "DTM Dual Bargeboards",
  "Venturi Ground-Effect Skirts",
  "Bolted Street Overfender Sills",
  "Heavy-Duty Tubular Rock Sliders",
  "Blacked-Out Baja Nerf Step Bars",
  "Flared Stepside Haunch Sills",
  "Widebody Flare",
  "Stock Skirt"
];

export const CANARDS_OPTIONS = [
  "None",
  "Single Carbon Diveplanes",
  "Twin-Tier GT3 Canards",
  "Rear Bumper Aero Spats",
  "Full Time-Attack Aero Fins"
];

export const SPLITTER_RODS_OPTIONS = [
  "None",
  "Chrome Titanium Rods",
  "Red Anodized Turnbuckles",
  "Cyan Cyber Struts",
  "Gold Motorsport Rods"
];

export const MIRROR_OPTIONS = [
  "Carbon GT",
  "Aero Blade",
  "DTM Carbon Stalk",
  "Body Color",
  "Chrome Bullet",
  "Stock",
  "None"
];

export const TINT_OPTIONS = [
  "Limo Black 5%",
  "Chameleon Violet",
  "Gold Reflective",
  "Midnight Blue",
  "Clear Glass"
];

export const WINDSHIELD_DECALS = [
  "TIMED CARBON",
  "SPEEDHUNTER",
  "KESTREL RACING",
  "DRIFT KING",
  "M MOTORSPORT",
  "SCUDERIA",
  "NISMO SPEC",
  "HERITAGE",
  "NONE"
];

export const WINDOW_DECALS = [
  "NONE",
  "SPONSOR STACK",
  "CREW EMBLEM",
  "RACE NUMBER 07",
  "APEX GARAGE"
];

export const DECAL_PATTERNS = [
  "Timed Carbon Livery",
  "Dual Le Mans Stripes",
  "Apex Offset Stripe",
  "Touge Drift Slash",
  "Works Tri-Stripe",
  "Cyber Drift Pattern",
  "Heritage Roundel",
  "Scuderia Tricolore",
  "Timed Carbon #67",
  "Carbon Body Accents",
  "None"
] as const;

export const BODY_DECALS = [
  "Timed Carbon Livery",
  "Dual Le Mans Stripes",
  "Apex Offset Stripe",
  "Touge Drift Slash",
  "Works Tri-Stripe",
  "Kestrel Racing Stripes",
  "Cyber Drift Pattern",
  "Heritage Roundel",
  "Scuderia Tricolore",
  "Timed Carbon #67",
  "Carbon Body Accents",
  "None"
];

export const DOOR_DECALS = [
  "TIMED CARBON GT",
  "#07 TIMED CARBON",
  "DRIFT KING #01",
  "#86",
  "#40",
  "#48",
  "#35",
  "#67",
  "NONE"
];

export const DECAL_INK_COLORS = [
  { name: "Championship White", hex: "#f8fafc" },
  { name: "Cyber Cyan", hex: "#00f0ff" },
  { name: "Scuderia Red", hex: "#ef4444" },
  { name: "Solar Gold", hex: "#f59e0b" },
  { name: "Hot Magenta", hex: "#ec4899" },
  { name: "Motorsport Blue", hex: "#38bdf8" },
  { name: "Acid Lime", hex: "#84cc16" },
  { name: "Sunset Orange", hex: "#f97316" },
  { name: "Electric Violet", hex: "#a855f7" },
  { name: "Matte Carbon", hex: "#0f172a" }
];

export interface DecalDesignPreset {
  id: string;
  name: string;
  category: "Works" | "Drift" | "Track" | "Heritage";
  pattern: string;
  primaryColor: string;
  secondaryColor: string;
  placement: "full" | "hood_roof" | "sides" | "rear";
  doorText: string;
  windshield: string;
  mirrors: string;
  scale: number;
  opacity: number;
}

export const DECAL_PRESET_DESIGNS: DecalDesignPreset[] = [
  {
    id: "timed_carbon_67",
    name: "Timed Carbon #67 Works",
    category: "Works",
    pattern: "Timed Carbon #67",
    primaryColor: "#00f0ff",
    secondaryColor: "#ec4899",
    placement: "full",
    doorText: "67",
    windshield: "TIMED CARBON",
    mirrors: "Carbon GT",
    scale: 105,
    opacity: 95
  },
  {
    id: "m_motorsport",
    name: "Kranz M-Motorsport Works",
    category: "Works",
    pattern: "Works Tri-Stripe",
    primaryColor: "#38bdf8",
    secondaryColor: "#ef4444",
    placement: "full",
    doorText: "40",
    windshield: "M MOTORSPORT",
    mirrors: "Aero Blade",
    scale: 100,
    opacity: 96
  },
  {
    id: "scuderia_corsa",
    name: "Verona Corsa Tricolore",
    category: "Works",
    pattern: "Scuderia Tricolore",
    primaryColor: "#f8fafc",
    secondaryColor: "#10b981",
    placement: "full",
    doorText: "48",
    windshield: "SCUDERIA",
    mirrors: "Carbon GT",
    scale: 100,
    opacity: 95
  },
  {
    id: "nismo_omori",
    name: "Hoshino Omori Redline",
    category: "Track",
    pattern: "Apex Offset Stripe",
    primaryColor: "#ef4444",
    secondaryColor: "#0f172a",
    placement: "full",
    doorText: "35",
    windshield: "NISMO SPEC",
    mirrors: "Carbon GT",
    scale: 100,
    opacity: 95
  },
  {
    id: "touge_drift_slash",
    name: "Touge Drift Slash #86",
    category: "Drift",
    pattern: "Touge Drift Slash",
    primaryColor: "#f8fafc",
    secondaryColor: "#f97316",
    placement: "full",
    doorText: "86",
    windshield: "DRIFT KING",
    mirrors: "Aero Blade",
    scale: 110,
    opacity: 94
  },
  {
    id: "heritage_roundel",
    name: "1967 Heritage Roundel",
    category: "Heritage",
    pattern: "Heritage Roundel",
    primaryColor: "#f8fafc",
    secondaryColor: "#ef4444",
    placement: "full",
    doorText: "67",
    windshield: "HERITAGE",
    mirrors: "Chrome Bullet",
    scale: 100,
    opacity: 95
  },
  {
    id: "cyber_circuit",
    name: "Neon Cyber Circuit",
    category: "Drift",
    pattern: "Cyber Drift Pattern",
    primaryColor: "#00f0ff",
    secondaryColor: "#ec4899",
    placement: "full",
    doorText: "77",
    windshield: "TIMED CARBON",
    mirrors: "Aero Blade",
    scale: 108,
    opacity: 96
  },
  {
    id: "lemans_twin",
    name: "Dual Le Mans Twin Stripes",
    category: "Track",
    pattern: "Dual Le Mans Stripes",
    primaryColor: "#f8fafc",
    secondaryColor: "#f59e0b",
    placement: "hood_roof",
    doorText: "01",
    windshield: "SPEEDHUNTER",
    mirrors: "Body Color",
    scale: 100,
    opacity: 95
  }
];

export const RIM_STYLES = [
  "Forged 5-Spoke",
  "BBS Mesh",
  "Chrome Deep Dish",
  "Carbon Aero",
  "Volk TE37",
  "White Burst",
  "Cyber Turbine",
  "Starlight Multi-Spoke",
  "Forged Monoblock Track",
  "Beadlock Drag Billet",
  "22\" Forged Sport-Truck Billet",
  "Baja Method Off-Road Beadlock"
];

export const OUTER_RIM_COLORS = [
  "Same as Rim",
  "#00f0ff", // Cyan Lip
  "#ef4444", // Red Lip
  "#f59e0b", // Gold Lip
  "#a855f7", // Violet Lip
  "#10b981", // Emerald Lip
  "#ffffff"  // Chrome Lip
];

export const TIRE_STYLES = [
  "White Lettering",
  "Semi-Slick Red Line",
  "Nitro Tread",
  "Street Slick",
  "Circuit Yellow Stencil",
  "Gold Formula Ring",
  "Hoosier Drag Radial",
  "Toxic Acid Green",
  "Cyber Violet Pulse",
  "Michelin Endurance Stripe",
  "Baja Knobby Off-Road",
  "Sport-Truck Street Radial"
];

export const TIRE_COMPOUNDS = [
  "Street Hard (Longevity & Low Wear)",
  "Sport Semi-Slick (Road & Canyon)",
  "Competition Soft Slick (Track Grip)",
  "Drag Radial Compound (Instant Launch)",
  "Drift Pro Compound (Massive Smoke)"
];

export const TIRE_PROFILES = [
  "Ultra Low Profile (25 Series)",
  "Track Spec (30 Series)",
  "Street Performance (35 Series)",
  "Drag Meat Sidewall (45 Series)"
];

export const TIRE_WIDTHS = [
  "Standard (275mm)",
  "Staggered Sport (305mm)",
  "Widebody Track (335mm)",
  "Drag Strip Monster (355mm)"
];

export const TIRE_SMOKE_COLORS = [
  { name: "Pure White Ash", hex: "#ffffff" },
  { name: "Electric Cyan", hex: "#00f0ff" },
  { name: "Demon Infernus Red", hex: "#ef4444" },
  { name: "Ultra Violet Haze", hex: "#a855f7" },
  { name: "Toxic Acid Green", hex: "#10b981" },
  { name: "Solar Gold Blaze", hex: "#f59e0b" },
  { name: "Hot Pink Neon", hex: "#ec4899" }
];

export const CALIPER_COLORS = [
  "#ef4444", // Brembo Red
  "#38bdf8", // Electric Blue
  "#ccff00", // Acid Green
  "#f59e0b", // Anodized Gold
  "#a855f7", // Violet
  "#ffffff"  // Silver Chrome
];

export const HEADLIGHT_TINTS = [
  "Electric Blue",
  "Acid Yellow",
  "Demon Red",
  "Violet LED",
  "Crystal White"
];

export const HEADLIGHT_STYLE_OPTIONS = [
  "Factory Projector",
  "Quad Angel-Eye Halo",
  "LED Matrix Blade",
  "Endurance GT Yellow",
  "X-Cross Rally Tape",
  "Cyber Laser Bar"
];

export const BRAKE_ROTOR_STYLES = [
  "Cross-Drilled Steel",
  "Slotted J-Hook Track",
  "Wave Carbon-Ceramic",
  "Gold-Hat Floating GT3",
  "Drilled & Slotted Two-Piece"
];

export const WHEEL_HUB_STYLES = [
  "5-Lug Chrome Studs",
  "Red Titanium Lug Ring",
  "Gold Centerlock Nut",
  "Cyan Billet Centerlock",
  "Carbon Race Centerlock"
];

export const ROOF_OPTIONS = [
  "Carbon Roof",
  "Panoramic Glass",
  "Roof Scoop",
  "Twin-Vented GT3 Roof",
  "Roof Rack",
  "Baja Roof Overland Cage",
  "Flush Cab Aluminum Rack",
  "Stock Body"
];

export const ROOF_FRONT_OPTIONS = [
  "None",
  "Sunvisor Banner",
  "LED Rally Lightbar",
  "Curved 50\" Baja LED Lightbar",
  "Quad Amber Desert Pods",
  "Amber Cab Clearance Lights",
  "Carbon Gurney Strip"
];

export const ROOF_REAR_OPTIONS = [
  "None",
  "Vortex Generators",
  "Roof Lip Spoiler",
  "Center Dorsal Fin"
];

export const TRUNK_OPTIONS = [
  "Carbon Trunk Lid",
  "Molded Ducktail Lid",
  "Vented Heat-Extractor Deck",
  "Exposed Carbon Spine",
  "Heritage Louvered Deck",
  "Aero Gurney Trunk Lip",
  "Ducktail Molding",
  "Open Ribbed Bedliner",
  "Hard Trifold Tonneau Cover",
  "Fastback Sloped Carbon Tonneau",
  "Aluminum Diamond-Plate Toolbox",
  "Bed-Mounted Full-Size Spare Tire",
  "Stock Trunk"
];

export const ANTENNA_OPTIONS = [
  "Sharkfin",
  "Twin Whip",
  "Stubby Carbon",
  "Delete"
];

export const REAR_LOUVERS_OPTIONS = [
  "None",
  "Matte Black Slats",
  "Forged Carbon Louvers",
  "Body Color Slats",
  "Brushed Alloy Louvers"
];

export const ROLL_CAGE_OPTIONS = [
  "None",
  "Titanium Half-Cage",
  "Chromoly Neon X-Brace",
  "FIA Full Carbon Cage",
  "Red Clubsport Harness Bar"
];

export const INTERIOR_TRIM_OPTIONS = [
  "Stock Trim",
  "Carbon Bucket + Red Harness",
  "Alcantara GT3 + Telemetry",
  "Stripped Drift Spec"
];

export const TOW_HOOK_OPTIONS = [
  "None",
  "Red Billet Race Ring",
  "Neon Cyan Anodized",
  "Carbon Tow Strap",
  "Gold Endurance Loop",
  "Chrome Forged Eye"
];

export const FENDER_VENTS_OPTIONS = [
  "None",
  "GT3 Carbon Louvers",
  "Nismo Twin Extractors",
  "Alloy Side Gills",
  "Body Color Vents"
];

export const TAILLIGHT_OPTIONS = [
  "Factory Ruby Red",
  "Sequential Tri-Bar",
  "Quad Afterburner Halo",
  "OLED Matrix Honeycomb",
  "Smoked Blackout",
  "Clear Euro LED",
  "Neon Cyber Pulse",
  "Yellow Endurance GT"
];

export const PLATE_STYLE_OPTIONS = [
  "None",
  "JDM Tilted Plate",
  "Carbon Race Frame",
  "Timed Carbon Tag",
  "Euro Wide Plate"
];

export function createDefaultCosmetics(overrides?: Partial<VehicleCosmetics>): VehicleCosmetics {
  return {
    paintColor: "#ef4444",
    paintFinish: "metallic",
    underglow: "#00f0ff",
    spoiler: "GT Wing",
    mirrors: "Carbon GT",
    tint: "Limo Black 5%",
    windshieldDecal: "TIMED CARBON",
    windowDecals: "NONE",
    bodyDecals: "Timed Carbon Livery",
    doorDecal: "TIMED CARBON GT",
    decalPattern: overrides?.bodyDecals || "Timed Carbon Livery",
    decalPrimaryColor: "#f8fafc",
    decalSecondaryColor: "#00f0ff",
    decalPlacement: "full",
    decalScale: 100,
    decalOpacity: 95,
    customDoorText: "",
    customStickers: [],
    rimStyle: "Forged 5-Spoke",
    outerRimColor: "Same as Rim",
    tireStyle: "White Lettering",
    tireCompound: "Sport Semi-Slick (Road & Canyon)",
    tireProfile: "Track Spec (30 Series)",
    tireWidth: "Staggered Sport (305mm)",
    tireSmokeColor: "#ffffff",
    caliperColor: "#ef4444",
    brakeRotorStyle: "Cross-Drilled Steel",
    wheelHubStyle: "5-Lug Chrome Studs",
    headlights: "Electric Blue",
    headlightStyle: "Factory Projector",
    taillights: "Factory Ruby Red",
    bumperFront: "Carbon Splitter",
    bumperRear: "LED Diffuser",
    sideSkirts: "Carbon Blade Extension",
    canards: "None",
    splitterRods: "None",
    hood: "Vented Carbon",
    roof: "Carbon Roof",
    roofFront: "None",
    roofRear: "Vortex Generators",
    trunk: "Carbon Trunk Lid",
    antenna: "Sharkfin",
    rearLouvers: "None",
    rollCage: "None",
    interiorTrim: "Stock Trim",
    towHook: "None",
    fenderVents: "None",
    plateStyle: "None",
    exhaust: "Titanium Flame Tip",
    bodyKit: "Stock",
    ...overrides
  };
}

export const UPGRADE_LEVELS = ["Stock", "Street", "Sport", "Race", "Exotic"] as const;

export const DEFAULT_PARTS: VehicleParts = {
  engine: "Stock",
  camshaft: "Stock",
  pistons: "Stock",
  valves: "Stock",
  displacement: "Stock",
  connectingRods: "Stock",
  headers: "Stock",
  engineManifold: "Stock",
  ignition: "Stock",
  oil: "Stock",
  fuelSystem: "Stock",
  flexFuel: "Stock",
  airFilter: "Stock",
  intercooler: "Stock",
  radiator: "Stock",
  ecuTune: "Stock",
  nitrousSystem: "Stock",
  oilCooler: "Stock",
  activeAero: "Stock",
  forcedInduction: "None",
  forcedInductionLevel: "Stock",
  transmission: "Stock",
  flywheel: "Stock",
  clutch: "Stock",
  differential: "Stock",
  driveshaft: "Stock",
  driveline: "Stock",
  shortShifter: "Stock",
  axles: "Stock",
  suspension: "Stock",
  controlArms: "Stock",
  strutBars: "Stock",
  swayBars: "Stock",
  chassisBracing: "Stock",
  brakePads: "Stock",
  brakeRotors: "Stock",
  masterCylinder: "Stock",
  brakeLines: "Stock"
};

// Character profile images based on 50-racer official sprite sheet
export const AVATAR_IMAGES = [
  "/avatars/01_nova.jpg",
  "/avatars/02_axel.jpg",
  "/avatars/03_kai.jpg",
  "/avatars/04_lume.jpg",
  "/avatars/05_razor.jpg"
];

import { RACER_CHARACTERS } from "./racerAvatars";

export const CYBER_PORTRAITS = RACER_CHARACTERS.map(racer => ({
  id: racer.name.toLowerCase().replace(/\s+/g, '_'),
  code: racer.code,
  name: `${racer.code} ${racer.name}`,
  avatar: racer.avatarFile,
  reputation: racer.reputation,
  level: racer.level,
  color: racer.color,
  archetype: racer.archetype,
  tagline: racer.tagline,
  quote: racer.quote
}));

export const INITIAL_PLAYER_PROFILE: PlayerProfile = {
  username: "New Driver",
  email: "",
  level: 1,
  xp: 0,
  racesCompleted: 0,
  raceWins: 0,
  podiumFinishes: 0,
  bestRaceFinish: 0,
  processedRaceIds: [],
  nextLevelXp: 1000,
  avatarUrl: "/avatars/01_nova.jpg",
  credits: 0,
  fuel: 0,
  crystalBalance: 0,
  reputation: "ROOKIE",
  achievementsCount: 0,
  marketplaceReputation: 0,
  walletConnected: false,
  walletType: "None"
};

// Generates dynamic CPR calculations based on parts level + optional specialized works bonus
export function calculateCPR(
  baseCPR: number,
  parts: VehicleParts,
  specializedCprBonus: number = 0
): { total: number; engine: number; drivetrain: number; handling: number } {
  const levelModifier = (level?: UpgradeLevel): number => {
    switch (level) {
      case "Street": return 4;
      case "Sport": return 8;
      case "Race": return 13;
      case "Exotic": return 20;
      case "Stock":
      default: return 0;
    }
  };

  const forcedInductionModifier = (fi: string, level: UpgradeLevel): number => {
    if (fi === "None") return 0;
    const base = fi === "Single Turbo" ? 8 : fi === "Twin Turbo" ? 15 : 12;
    return base + levelModifier(level);
  };

  // Base subdivisions of baseCPR
  const baseEngine = Math.floor(baseCPR * 0.38);
  const baseDrivetrain = Math.floor(baseCPR * 0.28);
  const baseHandling = Math.floor(baseCPR * 0.34);

  // Engine modifications
  const engineAdd = 
    levelModifier(parts.engine) + 
    levelModifier(parts.camshaft) + 
    levelModifier(parts.pistons) + 
    levelModifier(parts.valves) + 
    levelModifier(parts.displacement) + 
    levelModifier(parts.connectingRods) + 
    levelModifier(parts.headers) + 
    levelModifier(parts.engineManifold) + 
    levelModifier(parts.ignition) + 
    levelModifier(parts.oil) + 
    levelModifier(parts.fuelSystem) + 
    levelModifier(parts.flexFuel) + 
    levelModifier(parts.airFilter) + 
    levelModifier(parts.intercooler) + 
    levelModifier(parts.radiator) + 
    levelModifier(parts.ecuTune) + 
    levelModifier(parts.nitrousSystem) + 
    levelModifier(parts.oilCooler) + 
    forcedInductionModifier(parts.forcedInduction, parts.forcedInductionLevel);

  // Drivetrain modifications
  const drivetrainAdd = 
    levelModifier(parts.transmission) + 
    levelModifier(parts.flywheel) + 
    levelModifier(parts.clutch) + 
    levelModifier(parts.differential) + 
    levelModifier(parts.driveshaft) + 
    levelModifier(parts.driveline) + 
    levelModifier(parts.shortShifter) + 
    levelModifier(parts.axles);

  // Handling modifications
  const handlingAdd = 
    levelModifier(parts.suspension) + 
    levelModifier(parts.controlArms) + 
    levelModifier(parts.strutBars) + 
    levelModifier(parts.swayBars) + 
    levelModifier(parts.chassisBracing) + 
    levelModifier(parts.activeAero) + 
    levelModifier(parts.brakePads) + 
    levelModifier(parts.brakeRotors) + 
    levelModifier(parts.masterCylinder) + 
    levelModifier(parts.brakeLines);

  const specEngine = Math.round(specializedCprBonus * 0.45);
  const specDrivetrain = Math.round(specializedCprBonus * 0.25);
  const specHandling = Math.max(0, specializedCprBonus - specEngine - specDrivetrain);

  const engine = baseEngine + engineAdd + specEngine;
  const drivetrain = baseDrivetrain + drivetrainAdd + specDrivetrain;
  const handling = baseHandling + handlingAdd + specHandling;
  const total = baseCPR + engineAdd + drivetrainAdd + handlingAdd + specializedCprBonus;

  return { total, engine, drivetrain, handling };
}

/**
 * Computes normalized 0-100 performance radar metrics (Acceleration, Top Speed, Braking, Handling, Aero)
 * with Stock Baseline comparison + live tuning deltas from parts, cosmetics, and Manufacturer Works parts.
 */
export function calculateVehiclePerformanceMetrics(
  vehicle: Vehicle,
  specializedCatalog: ManufacturerSpecializedPart[] = []
): VehiclePerformanceMetrics {
  const mfg = (vehicle.manufacturer || "").toLowerCase();
  const cls = vehicle.class || "B";

  const tierScore = (level?: UpgradeLevel): number => {
    switch (level) {
      case "Street": return 1;
      case "Sport": return 2;
      case "Race": return 3;
      case "Exotic": return 4;
      default: return 0;
    }
  };

  // Manufacturer DNA baselines (distinct vehicle physics personalities)
  let dnaAccel = 0;
  let dnaTopSpeed = 0;
  let dnaBraking = 0;
  let dnaHandling = 0;
  let dnaAero = 0;

  if (mfg.includes("caliber") || mfg.includes("ironclad") || mfg.includes("bolt") || mfg.includes("volt") || mfg.includes("hellion") || mfg.includes("riot") || mfg.includes("renegade") || mfg.includes("outlaw")) {
    dnaAccel = 9;
    dnaTopSpeed = 4;
    dnaBraking = -3;
    dnaHandling = -5;
    dnaAero = -2;
  } else if (mfg.includes("kyber") || mfg.includes("kinetix") || mfg.includes("spire") || mfg.includes("nexus")) {
    dnaAccel = 11;
    dnaTopSpeed = 6;
    dnaBraking = 5;
    dnaHandling = 3;
    dnaAero = 7;
  } else if (mfg.includes("tetsuo") || mfg.includes("kurogane") || mfg.includes("shinobi") || mfg.includes("takumi") || mfg.includes("kuro")) {
    dnaAccel = 4;
    dnaTopSpeed = 1;
    dnaBraking = 4;
    dnaHandling = 9;
    dnaAero = 5;
  } else if (mfg.includes("vettori") || mfg.includes("bellini") || mfg.includes("centurion") || mfg.includes("veloce")) {
    dnaAccel = 5;
    dnaTopSpeed = 9;
    dnaBraking = 5;
    dnaHandling = 6;
    dnaAero = 7;
  } else if (mfg.includes("bruckner") || mfg.includes("zeller") || mfg.includes("enigma")) {
    dnaAccel = 3;
    dnaTopSpeed = 2;
    dnaBraking = 9;
    dnaHandling = 10;
    dnaAero = 5;
  } else if (mfg.includes("kaze") || mfg.includes("scion")) {
    dnaAccel = 5;
    dnaTopSpeed = 1;
    dnaBraking = 5;
    dnaHandling = 10;
    dnaAero = 5;
  } else if (mfg.includes("kranz") || mfg.includes("bmw")) {
    dnaAccel = 6;
    dnaTopSpeed = 7;
    dnaBraking = 7;
    dnaHandling = 8;
    dnaAero = 7;
  } else if (mfg.includes("verona") || mfg.includes("ferrari")) {
    dnaAccel = 8;
    dnaTopSpeed = 10;
    dnaBraking = 8;
    dnaHandling = 9;
    dnaAero = 10;
  } else if (mfg.includes("hoshino") || mfg.includes("nissan")) {
    dnaAccel = 10;
    dnaTopSpeed = 8;
    dnaBraking = 7;
    dnaHandling = 8;
    dnaAero = 7;
  } else if (mfg.includes("echelon") || mfg.includes("halcyon") || mfg.includes("valkyrie") || mfg.includes("acheron") || mfg.includes("vexor") || mfg.includes("obsidian") || mfg.includes("celeris") || mfg.includes("mirage") || mfg.includes("specter")) {
    dnaAccel = 5;
    dnaTopSpeed = 8;
    dnaBraking = 6;
    dnaHandling = 7;
    dnaAero = 10;
  } else {
    // Kestrel / Bramwell / Mercer
    dnaAccel = 4;
    dnaTopSpeed = 5;
    dnaBraking = 5;
    dnaHandling = 7;
    dnaAero = 7;
  }

  const classBase = cls === "S" ? 64 : cls === "A" ? 56 : cls === "B" ? 48 : 40;
  const clamp = (val: number) => Math.max(18, Math.min(99, Math.round(val)));

  const stock = {
    acceleration: clamp(vehicle.accelRating ? vehicle.accelRating * 7.2 : classBase + dnaAccel),
    topSpeed: clamp(vehicle.speedRating ? vehicle.speedRating * 7.4 : classBase + dnaTopSpeed),
    braking: clamp(classBase + 2 + dnaBraking),
    handling: clamp(vehicle.handlingRating ? vehicle.handlingRating * 7.3 : classBase + dnaHandling),
    aero: clamp(vehicle.gripRating ? vehicle.gripRating * 7.1 : classBase - 2 + dnaAero)
  };

  const p = vehicle.parts;
  const c = vehicle.cosmetics;

  // Powertrain -> Acceleration & Top Speed
  const engineSum =
    tierScore(p.engine) * 2.2 +
    tierScore(p.camshaft) * 1.1 +
    tierScore(p.pistons) * 1.1 +
    tierScore(p.valves) * 0.9 +
    tierScore(p.displacement) * 1.5 +
    tierScore(p.connectingRods) * 1.2 +
    tierScore(p.headers) * 1.3 +
    tierScore(p.engineManifold) * 0.9 +
    tierScore(p.ignition) * 0.6 +
    tierScore(p.oil) * 0.5 +
    tierScore(p.fuelSystem) * 1.0 +
    tierScore(p.flexFuel) * 1.4 +
    tierScore(p.airFilter) * 0.8 +
    tierScore(p.intercooler) * 1.0 +
    tierScore(p.radiator) * 0.6 +
    tierScore(p.ecuTune) * 1.6 +
    tierScore(p.nitrousSystem) * 1.9 +
    tierScore(p.oilCooler) * 0.7;

  const fiType = p.forcedInduction || "None";
  const fiTier = tierScore(p.forcedInductionLevel);
  const fiAccel =
    fiType === "Supercharger" ? 7 + fiTier * 2.1 :
    fiType === "Twin Turbo" ? 6 + fiTier * 2.2 :
    fiType === "Single Turbo" ? 4 + fiTier * 1.7 : 0;
  const fiTopSpeed =
    fiType === "Twin Turbo" ? 8 + fiTier * 2.4 :
    fiType === "Single Turbo" ? 5.5 + fiTier * 1.8 :
    fiType === "Supercharger" ? 4.5 + fiTier * 1.4 : 0;

  // Drivetrain -> Acceleration & Top Speed
  const transTier = tierScore(p.transmission);
  const driveSum =
    transTier * 2.1 +
    tierScore(p.flywheel) * 1.2 +
    tierScore(p.clutch) * 1.3 +
    tierScore(p.differential) * 1.4 +
    tierScore(p.driveshaft) * 1.1 +
    tierScore(p.driveline) * 1.0 +
    tierScore(p.shortShifter) * 0.9 +
    tierScore(p.axles) * 1.1;

  // Suspension & Chassis -> Handling & Aero stability
  const suspSum =
    tierScore(p.suspension) * 3.2 +
    tierScore(p.controlArms) * 2.0 +
    tierScore(p.strutBars) * 1.9 +
    tierScore(p.swayBars) * 2.1 +
    tierScore(p.chassisBracing) * 1.8 +
    tierScore(p.activeAero) * 1.6;

  // Brakes -> Braking & Trail-braking handling
  const brakeSum =
    tierScore(p.brakePads) * 3.6 +
    tierScore(p.brakeRotors) * 3.8 +
    tierScore(p.masterCylinder) * 1.9 +
    tierScore(p.brakeLines) * 1.5;

  // Cosmetic bodyKit, aero & tire physics modifiers
  const bodyCatalog = getManufacturerBodyCatalog(vehicle.manufacturer, vehicle.model);
  const activeBodyKitLower = (c.bodyKit || "").toLowerCase();
  const matchedBodyKit =
    bodyCatalog.bodyKits.find((bk) => bk.name.toLowerCase() === activeBodyKitLower) ||
    bodyCatalog.bodyKits.find(
      (bk) => activeBodyKitLower && (activeBodyKitLower.includes(bk.name.toLowerCase()) || bk.name.toLowerCase().includes(activeBodyKitLower))
    );
  const bodyKitAero = matchedBodyKit ? matchedBodyKit.aeroBonus : 0;
  const bodyKitHandling = matchedBodyKit ? matchedBodyKit.handlingBonus : 0;
  const bodyKitTopSpeed = matchedBodyKit ? matchedBodyKit.topSpeedDelta : 0;

  const spoilerLower = (c.spoiler || "").toLowerCase();
  const spoilerAero =
    spoilerLower.includes("hyper") || spoilerLower.includes("timeattack") || spoilerLower.includes("dual-plane") || spoilerLower.includes("chassis") ? 12 :
    spoilerLower.includes("swan") || spoilerLower.includes("gt wing") || spoilerLower.includes("active") ? 10 :
    spoilerLower.includes("drag") || spoilerLower.includes("chase") || spoilerLower.includes("cab-top") ? 8 :
    spoilerLower.includes("blade") || spoilerLower.includes("wicker") || spoilerLower.includes("whale") || spoilerLower.includes("rollbar") ? 6 :
    spoilerLower.includes("ducktail") || spoilerLower.includes("gurney") ? 4.5 :
    spoilerLower.includes("luggage") || spoilerLower.includes("brass") ? 2.5 :
    spoilerLower.includes("stock") ? 2 : 0;
  const spoilerTopSpeedDrag =
    spoilerLower.includes("hyper") || spoilerLower.includes("chassis") || spoilerLower.includes("dual-plane") || spoilerLower.includes("chase") ? -2 :
    spoilerLower.includes("gt wing") || spoilerLower.includes("swan") ? -1 :
    spoilerLower.includes("drag") || spoilerLower.includes("active") ? 1.5 : 0;

  const frontLower = (c.bumperFront || "").toLowerCase();
  const frontAero =
    frontLower.includes("widebody") || frontLower.includes("dive") || frontLower.includes("bull") || frontLower.includes("winch") ? 6 :
    frontLower.includes("canard") || frontLower.includes("time-attack") || frontLower.includes("fanged") || frontLower.includes("ram") || frontLower.includes("skid") || frontLower.includes("bash") ? 5.5 :
    frontLower.includes("splitter") || frontLower.includes("chin") || frontLower.includes("snout") || frontLower.includes("valance") || frontLower.includes("air-dam") ? 4 :
    frontLower.includes("overrider") ? 2 : 0;

  const rearLower = (c.bumperRear || "").toLowerCase();
  const rearAero =
    rearLower.includes("venturi") || rearLower.includes("tunnel") || rearLower.includes("sharkfin") || rearLower.includes("gt diffuser") || rearLower.includes("carbon") ? 5 :
    rearLower.includes("led") || rearLower.includes("sawtooth") || rearLower.includes("valance") || rearLower.includes("roll pan") ? 3.5 :
    rearLower.includes("bumperette") || rearLower.includes("parachut") || rearLower.includes("tube") || rearLower.includes("step") ? 2.5 : 0;

  const skirtLower = (c.sideSkirts || "").toLowerCase();
  const skirtAero =
    skirtLower.includes("bargeboard") || skirtLower.includes("underboard") ? 3.5 :
    skirtLower.includes("flare") || skirtLower.includes("extension") || skirtLower.includes("fin") || skirtLower.includes("stepside") ? 2.5 :
    skirtLower.includes("rocker") || skirtLower.includes("sill") || skirtLower.includes("slider") || skirtLower.includes("nerf") ? 1.8 : 0;

  const trunkLower = (c.trunk || "").toLowerCase();
  const trunkAeroBonus =
    trunkLower.includes("fastback") || trunkLower.includes("trifold") || trunkLower.includes("tonneau") ? 3.5 : 0;

  const hoodLower = (c.hood || "").toLowerCase();
  const hoodAero =
    hoodLower.includes("naca") || hoodLower.includes("louver") || hoodLower.includes("vented") || hoodLower.includes("extractor") ? 2.5 :
    hoodLower.includes("shaker") || hoodLower.includes("scoop") || hoodLower.includes("bulge") || hoodLower.includes("strapped") || hoodLower.includes("cowl") ? 1.5 : 0;

  const canardsLower = (c.canards || "none").toLowerCase();
  const canardsAero =
    canardsLower.includes("full") ? 4 :
    canardsLower.includes("twin") || canardsLower.includes("spats") ? 2.5 :
    canardsLower !== "none" ? 1.5 : 0;
  const splitterRodAero = (c.splitterRods && c.splitterRods !== "None" ? 1.5 : 0) + trunkAeroBonus;

  const compoundLower = (c.tireCompound || "").toLowerCase();
  const tireAccel =
    compoundLower.includes("drag") ? 6 :
    compoundLower.includes("soft slick") ? 4 :
    compoundLower.includes("semi-slick") ? 2.5 : 1;
  const tireHandling =
    compoundLower.includes("soft slick") ? 6 :
    compoundLower.includes("semi-slick") ? 4 :
    compoundLower.includes("drift") ? 3 : 1;
  const tireBraking =
    compoundLower.includes("soft slick") ? 5 :
    compoundLower.includes("semi-slick") ? 3 : 1;

  const widthLower = (c.tireWidth || "").toLowerCase();
  const tireWidthGrip =
    widthLower.includes("355") ? 4.5 :
    widthLower.includes("335") ? 3.5 :
    widthLower.includes("305") ? 2 : 0;

  // Equipped Manufacturer-Specialized Works Parts
  const equippedIds = vehicle.specializedPartIds || [];
  const equippedSpecs = specializedCatalog.filter((sp) => equippedIds.includes(sp.id));

  let specAccel = 0;
  let specTopSpeed = 0;
  let specBraking = 0;
  let specHandling = 0;
  let specAero = 0;
  let specHp = 0;

  for (const sp of equippedSpecs) {
    specAccel += sp.metricBoosts.acceleration;
    specTopSpeed += sp.metricBoosts.topSpeed;
    specBraking += sp.metricBoosts.braking;
    specHandling += sp.metricBoosts.handling;
    specAero += sp.metricBoosts.aero;
    specHp += sp.hpBonus;
  }

  const acceleration = clamp(stock.acceleration + engineSum * 0.45 + fiAccel + driveSum * 0.65 + tireAccel + specAccel);
  const topSpeed = clamp(stock.topSpeed + engineSum * 0.55 + fiTopSpeed + transTier * 2.2 + spoilerTopSpeedDrag + bodyKitTopSpeed + specTopSpeed);
  const braking = clamp(stock.braking + brakeSum + tireBraking + Math.round(suspSum * 0.15) + specBraking);
  const handling = clamp(stock.handling + suspSum + Math.round(brakeSum * 0.18) + tireHandling + tireWidthGrip + (spoilerAero * 0.35) + canardsAero * 0.4 + bodyKitHandling + specHandling);
  const aero = clamp(stock.aero + spoilerAero + frontAero + rearAero + skirtAero + hoodAero + canardsAero + splitterRodAero + bodyKitAero + Math.round(suspSum * 0.25) + specAero);

  const deltas = {
    acceleration: acceleration - stock.acceleration,
    topSpeed: topSpeed - stock.topSpeed,
    braking: braking - stock.braking,
    handling: handling - stock.handling,
    aero: aero - stock.aero
  };

  const baseHp = vehicle.horsepower || 650;
  const effectiveHp = Math.round(
    baseHp +
    engineSum * 6.5 +
    fiAccel * 11 +
    specHp
  );
  const estimatedTopSpeedMph = Math.round(162 + topSpeed * 0.92 + (effectiveHp > 1000 ? 12 : 0));
  const zeroToSixtySec = parseFloat(Math.max(1.55, 4.45 - acceleration * 0.027).toFixed(2));

  return {
    acceleration,
    topSpeed,
    braking,
    handling,
    aero,
    stock,
    deltas,
    effectiveHp,
    estimatedTopSpeedMph,
    zeroToSixtySec
  };
}

// Helper to resolve engine type and horsepower by manufacturer/model/token
export function getVehicleEngineSpecs(manufacturer: string, model: string, tokenId: number): { engineType: EngineType; horsepower: number } {
  // Specific famous tokens
  if (tokenId === 235) return { engineType: "Supercharged V8", horsepower: 850 };
  if (tokenId === 428) return { engineType: "Twin-Turbo V6", horsepower: 720 };
  if (tokenId === 892) return { engineType: "Supercharged V8", horsepower: 790 };
  if (tokenId === 318) return { engineType: "Supercharged V8", horsepower: 835 };
  if (tokenId === 711) return { engineType: "Twin-Turbo V8", horsepower: 940 };
  if (tokenId === 1559) return { engineType: "N/A V12", horsepower: 820 };
  if (tokenId === 787) return { engineType: "Quad-Rotor Rotary", horsepower: 710 };
  if (tokenId === 911) return { engineType: "Boxer-6 Twin-Turbo", horsepower: 760 };
  if (tokenId === 2077) return { engineType: "Electric Quad-Motor Hyperdrive", horsepower: 1920 };
  if (tokenId === 312) return { engineType: "High-Revving V10", horsepower: 680 };
  if (tokenId === 114) return { engineType: "Turbo Inline-4", horsepower: 430 };

  // Model-specific mapping
  const mfgLower = (manufacturer || "").toLowerCase();
  const modLower = (model || "").toLowerCase();
  if (mfgLower.includes("kaze") || mfgLower.includes("scion") || modLower.includes("fr-s") || modLower.includes("tc time")) {
    return modLower.includes("fr-s")
      ? { engineType: "Boxer-6 Twin-Turbo", horsepower: 540 + (tokenId % 50) }
      : { engineType: "Turbo Inline-4", horsepower: 485 + (tokenId % 45) };
  }
  if (mfgLower.includes("kranz") || mfgLower.includes("bmw") || modLower.includes("m4 gt3") || modLower.includes("m3 touring")) {
    return modLower.includes("touring")
      ? { engineType: "Twin-Turbo V8", horsepower: 710 + (tokenId % 55) }
      : { engineType: "Twin-Turbo V6", horsepower: 690 + (tokenId % 60) };
  }
  if (mfgLower.includes("verona") || mfgLower.includes("ferrari") || modLower.includes("sf90") || modLower.includes("488")) {
    return modLower.includes("sf90")
      ? { engineType: "Twin-Turbo V8", horsepower: 986 + (tokenId % 40) }
      : { engineType: "N/A V12", horsepower: 830 + (tokenId % 60) };
  }
  if (mfgLower.includes("hoshino") || mfgLower.includes("nissan") || modLower.includes("gt-r") || modLower.includes("skyline")) {
    return { engineType: "Twin-Turbo V6", horsepower: 810 + (tokenId % 75) };
  }
  if (model.includes("4-Rotor") || mfgLower.includes("tetsuo") || mfgLower.includes("kurogane") || mfgLower.includes("shinobi")) {
    return { engineType: "Quad-Rotor Rotary", horsepower: 700 + (tokenId % 60) };
  }
  if (model.includes("Supercharger") || modLower.includes("striker") || modLower.includes("thunderbolt") || ((mfgLower.includes("caliber") || mfgLower.includes("ironclad") || mfgLower.includes("bolt")) && model !== "Dart 250E")) {
    return { engineType: "Supercharged V8", horsepower: 840 + (tokenId % 80) };
  }
  if (model.includes("Stradale") || mfgLower.includes("vettori") || mfgLower.includes("bellini") || mfgLower.includes("centurion")) {
    return { engineType: "N/A V12", horsepower: 800 + (tokenId % 90) };
  }
  if (model.includes("Hyperdrive") || ((mfgLower.includes("kyber") || mfgLower.includes("kinetix") || mfgLower.includes("spire")) && model.includes("Tachyon"))) {
    return { engineType: "Electric Quad-Motor Hyperdrive", horsepower: 1850 + (tokenId % 150) };
  }
  if (model.includes("Boxer") || ((mfgLower.includes("bruckner") || mfgLower.includes("zeller") || mfgLower.includes("enigma")) && model.includes("Cyber"))) {
    return { engineType: "Boxer-6 Twin-Turbo", horsepower: 740 + (tokenId % 70) };
  }
  if (model.includes("Atelier") || model.includes("Ghost") || mfgLower.includes("celeris") || mfgLower.includes("mirage") || mfgLower.includes("specter")) {
    return { engineType: "High-Revving V10", horsepower: 660 + (tokenId % 60) };
  }
  if (mfgLower.includes("echelon") || mfgLower.includes("halcyon") || mfgLower.includes("valkyrie")) {
    return { engineType: "Twin-Turbo V8", horsepower: 790 + (tokenId % 80) };
  }
  if (mfgLower.includes("acheron") || mfgLower.includes("vexor") || mfgLower.includes("obsidian")) {
    return { engineType: "Twin-Turbo V10", horsepower: 920 + (tokenId % 120) };
  }
  if (model.includes("Aeon") || mfgLower.includes("bramwell") || mfgLower.includes("sterling") || mfgLower.includes("aura") || mfgLower.includes("horizon")) {
    return { engineType: "Turbo Inline-4", horsepower: 410 + (tokenId % 50) };
  }
  if (model.includes("Baja") || model.includes("Dune") || model.includes("Sierra") || mfgLower.includes("hellion") || mfgLower.includes("riot") || mfgLower.includes("renegade") || mfgLower.includes("outlaw")) {
    return { engineType: "Twin-Turbo V8", horsepower: 890 + (tokenId % 80) };
  }
  if (model.includes("Dart") || model.includes("250E")) {
    return { engineType: "EV Drivetrain", horsepower: 580 + (tokenId % 70) };
  }
  if (model.includes("Pacifica") || mfgLower.includes("mercer") || mfgLower.includes("belmont") || mfgLower.includes("heirloom")) {
    return { engineType: "N/A Flat-Six", horsepower: 510 + (tokenId % 50) };
  }

  return { engineType: "Twin-Turbo V6", horsepower: 670 + (tokenId % 60) };
}

// Generate the initial 45 vehicle collection
export const generateInitialCollection = (): Vehicle[] => {
  const collection: Vehicle[] = [];

  // Define the showcase vehicles with updated Timed Carbon manufacturer marques
  const showcaseConfig = [
    {
      tokenId: 428,
      mfg: "Kestrel",
      model: "Kestrel 667 GT2",
      color: "#00f0ff",
      finish: "metallic" as const,
      rim: "Race Gold",
      spoiler: "GT Wing",
      hood: "Vented Carbon",
      cpr: 684,
      class: "B" as const,
      livery: "Timed Carbon #67",
      doorDecal: "#67",
      set: "Initial Set",
      totalMints: 1500,
      editionBadge: "LIMITED EDITION",
      weightKg: 1240,
      drive: "RWD" as const,
      year: 2024,
      speedRating: 8.4,
      accelRating: 8.1,
      handlingRating: 8.7,
      gripRating: 8.6,
      isPlayerOwned: true,
      isFavorite: true,
      tagline: "Speed leaves a mark.",
      rarity: "Legendary" as const
    },
    {
      tokenId: 112,
      mfg: "Tetsuo",
      model: "Kaijin R",
      color: "#f8fafc",
      finish: "gloss" as const,
      rim: "BBS Mesh",
      spoiler: "Hyper TimeAttack",
      hood: "Vented Carbon",
      cpr: 812,
      class: "S" as const,
      livery: "Carbon Body Accents",
      set: "Cyber Pack",
      totalMints: 750,
      editionBadge: "LIMITED EDITION",
      weightKg: 1180,
      drive: "AWD" as const,
      year: 2025,
      speedRating: 9.1,
      accelRating: 9.4,
      handlingRating: 8.8,
      gripRating: 9.0,
      isPlayerOwned: true,
      isListed: true,
      listPrice: 1880,
      rarity: "Legendary" as const
    },
    {
      tokenId: 347,
      mfg: "Tetsuo",
      model: "Tetsuo X",
      color: "#eab308",
      finish: "satin" as const,
      rim: "Volk TE37",
      spoiler: "Carbon Blade",
      hood: "Double Scoop",
      cpr: 726,
      class: "A" as const,
      livery: "Timed Carbon #67",
      doorDecal: "#67",
      set: "Cyber Pack",
      totalMints: 2000,
      editionBadge: "TRACK SPEC",
      weightKg: 1290,
      drive: "RWD" as const,
      year: 2024,
      speedRating: 8.7,
      accelRating: 8.5,
      handlingRating: 8.6,
      gripRating: 8.4,
      isPlayerOwned: true,
      isListed: true,
      listPrice: 950,
      rarity: "Epic" as const
    },
    {
      tokenId: 892,
      mfg: "Caliber",
      model: "Caliber Striker SRT-10",
      color: "#ef4444",
      finish: "gloss" as const,
      rim: "22\" Forged Sport-Truck Billet",
      spoiler: "Tailgate Wickerbill Spoiler",
      hood: "Functional Shaker Supercharger Hood",
      cpr: 718,
      class: "A" as const,
      livery: "Kestrel Racing Stripes",
      doorDecal: "鉄",
      set: "Neon Legends",
      totalMints: 3000,
      editionBadge: "STREET PICKUP",
      weightKg: 1840,
      drive: "RWD" as const,
      year: 2025,
      speedRating: 8.6,
      accelRating: 8.8,
      handlingRating: 7.9,
      gripRating: 8.2,
      isPlayerOwned: true,
      isListed: true,
      listPrice: 420,
      rarity: "Rare" as const
    },
    {
      tokenId: 552,
      mfg: "Tetsuo",
      model: "Raijin",
      color: "#06b6d4",
      finish: "metallic" as const,
      rim: "Volk TE37",
      spoiler: "Ducktail",
      hood: "Stock Body",
      cpr: 552,
      class: "C" as const,
      livery: "Cyber Drift Pattern",
      doorDecal: "蓮",
      set: "Street Icons",
      totalMints: 5000,
      editionBadge: "STREET ICONS",
      weightKg: 1210,
      drive: "RWD" as const,
      year: 2023,
      speedRating: 7.2,
      accelRating: 7.4,
      handlingRating: 7.8,
      gripRating: 7.6,
      isPlayerOwned: false,
      rarity: "Standard" as const
    },
    {
      tokenId: 639,
      mfg: "Bramwell",
      model: "Bramwell GT",
      color: "#3b82f6",
      finish: "satin" as const,
      rim: "Race Gold",
      spoiler: "Carbon Blade",
      hood: "Vented Carbon",
      cpr: 639,
      class: "B" as const,
      livery: "Timed Carbon #67",
      doorDecal: "09",
      set: "Sunset Run",
      totalMints: 2500,
      editionBadge: "SUNSET RUN",
      weightKg: 1270,
      drive: "AWD" as const,
      year: 2024,
      speedRating: 7.9,
      accelRating: 7.8,
      handlingRating: 8.2,
      gripRating: 8.0,
      isPlayerOwned: false,
      isFavorite: true,
      rarity: "Rare" as const
    },
    {
      tokenId: 790,
      mfg: "Kyber",
      model: "Phantom R",
      color: "#9333ea",
      finish: "chameleon" as const,
      rim: "Carbon Aero",
      spoiler: "Hyper TimeAttack",
      hood: "Vented Carbon",
      cpr: 790,
      class: "S" as const,
      livery: "Carbon Body Accents",
      doorDecal: "幻影",
      set: "Midnight Protocol",
      totalMints: 1000,
      editionBadge: "MIDNIGHT PROTOCOL",
      weightKg: 1150,
      drive: "AWD" as const,
      year: 2025,
      speedRating: 8.9,
      accelRating: 9.1,
      handlingRating: 8.7,
      gripRating: 8.8,
      isPlayerOwned: false,
      rarity: "Legendary" as const
    },
    {
      tokenId: 508,
      mfg: "Tetsuo",
      model: "Ronin Z",
      color: "#f97316",
      finish: "matte" as const,
      rim: "Volk TE37",
      spoiler: "Ducktail",
      hood: "Stock Body",
      cpr: 508,
      class: "C" as const,
      livery: "Cyber Drift Pattern",
      doorDecal: "匠",
      set: "Street Icons",
      totalMints: 5000,
      editionBadge: "STREET ICONS",
      weightKg: 1060,
      drive: "RWD" as const,
      year: 2023,
      speedRating: 6.9,
      accelRating: 7.1,
      handlingRating: 8.0,
      gripRating: 7.5,
      isPlayerOwned: false,
      rarity: "Standard" as const
    },
    {
      tokenId: 733,
      mfg: "Kyber",
      model: "Nebula",
      color: "#ec4899",
      finish: "metallic" as const,
      rim: "Forged 5-Spoke",
      spoiler: "Carbon Blade",
      hood: "Vented Carbon",
      cpr: 733,
      class: "A" as const,
      livery: "Kestrel Racing Stripes",
      doorDecal: "ネビュラ",
      set: "Midnight Protocol",
      totalMints: 1800,
      editionBadge: "MIDNIGHT PROTOCOL",
      weightKg: 1220,
      drive: "RWD" as const,
      year: 2024,
      speedRating: 8.6,
      accelRating: 8.4,
      handlingRating: 8.5,
      gripRating: 8.3,
      isPlayerOwned: false,
      rarity: "Epic" as const
    },
    {
      tokenId: 810,
      mfg: "Kestrel",
      model: "Kestrel Inferno R",
      color: "#dc2626",
      finish: "gloss" as const,
      rim: "Race Gold",
      spoiler: "Hyper TimeAttack",
      hood: "Double Scoop",
      cpr: 810,
      class: "S" as const,
      livery: "Carbon Body Accents",
      doorDecal: "INFERNO",
      set: "Infernus Racing",
      totalMints: 500,
      editionBadge: "AUCTION SPEC",
      weightKg: 1190,
      drive: "AWD" as const,
      year: 2025,
      speedRating: 9.2,
      accelRating: 9.3,
      handlingRating: 8.8,
      gripRating: 8.9,
      isPlayerOwned: false,
      isListed: true,
      listPrice: 1250,
      rarity: "Legendary" as const
    },
    {
      tokenId: 576,
      mfg: "Celeris",
      model: "Celeris GT",
      color: "#f8fafc",
      finish: "satin" as const,
      rim: "Chrome Deep Dish",
      spoiler: "GT Wing",
      hood: "Glass Engine Window",
      cpr: 576,
      class: "B" as const,
      livery: "Timed Carbon #67",
      doorDecal: "#67",
      set: "V10 Atelier Spec",
      totalMints: 1200,
      editionBadge: "AUCTION SPEC",
      weightKg: 1340,
      drive: "RWD" as const,
      year: 2024,
      speedRating: 7.7,
      accelRating: 7.5,
      handlingRating: 7.9,
      gripRating: 7.8,
      isPlayerOwned: false,
      isListed: true,
      listPrice: 680,
      rarity: "Rare" as const
    },
    {
      tokenId: 728,
      mfg: "Tetsuo",
      model: "Ronin Z",
      color: "#eab308",
      finish: "metallic" as const,
      rim: "Volk TE37",
      spoiler: "Ducktail",
      hood: "Double Scoop",
      cpr: 728,
      class: "A" as const,
      livery: "Kestrel Racing Stripes",
      doorDecal: "RONIN",
      set: "Tetsuo Works",
      totalMints: 1500,
      editionBadge: "AUCTION SPEC",
      weightKg: 1260,
      drive: "RWD" as const,
      year: 2024,
      speedRating: 8.6,
      accelRating: 8.5,
      handlingRating: 8.4,
      gripRating: 8.3,
      isPlayerOwned: false,
      isListed: true,
      listPrice: 410,
      rarity: "Epic" as const
    }
  ];

  const screenshotStats = [
    { engine: 72, drivetrain: 68, handling: 74 }, // #428 (Featured!)
    { engine: 78, drivetrain: 76, handling: 72 }, // #112
    { engine: 74, drivetrain: 70, handling: 72 }, // #347
    { engine: 73, drivetrain: 69, handling: 70 }, // #892
    { engine: 62, drivetrain: 60, handling: 66 }, // #552
    { engine: 68, drivetrain: 66, handling: 71 }, // #639
    { engine: 76, drivetrain: 75, handling: 73 }, // #790
    { engine: 58, drivetrain: 56, handling: 68 }, // #508
    { engine: 73, drivetrain: 71, handling: 72 }, // #733
    { engine: 78, drivetrain: 77, handling: 73 }, // #810
    { engine: 64, drivetrain: 62, handling: 68 }, // #576
    { engine: 73, drivetrain: 71, handling: 72 }  // #728
  ];

  // 1. Create matching vehicles
  for (let i = 0; i < showcaseConfig.length; i++) {
    const cfg = showcaseConfig[i];
    const tokenId = cfg.tokenId;
    const stats = screenshotStats[i] || { engine: 70, drivetrain: 65, handling: 70 };

    // Set parts levels dynamically
    const parts: VehicleParts = {
      ...DEFAULT_PARTS,
      engine: i % 3 === 0 ? "Street" : i % 3 === 1 ? "Sport" : "Stock",
      forcedInduction: (tokenId === 428 || tokenId === 112 || tokenId === 790) ? "Twin Turbo" : i === 1 ? "Single Turbo" : "None",
      forcedInductionLevel: i === 1 ? "Street" : "Stock",
      transmission: i % 2 === 0 ? "Street" : "Stock",
      suspension: i % 4 === 0 ? "Street" : "Stock"
    };

    const manufacturer = cfg.mfg;
    const model = cfg.model;
    const { engineType, horsepower } = getVehicleEngineSpecs(manufacturer, model, tokenId);
    const discipline = inferVehicleDiscipline(manufacturer, model);
    const economy = calculateVehicleEconomyProfile({
      horsepower,
      topSpeedMph: 145 + cfg.speedRating * 8.5,
      acceleration: cfg.accelRating,
      handling: cfg.handlingRating,
      rarity: cfg.rarity,
      discipline
    });
    const calculated = calculateCPR(economy.baseCPR, parts);
    const totalCPR = calculated.total;

    const bodyCatalog = getManufacturerBodyCatalog(cfg.mfg, cfg.model);
    const mirrorChoices = ["Carbon GT", "Aero Blade", "Body Color", "Chrome Bullet", "Stock"];
    const cosmetics: VehicleCosmetics = createDefaultCosmetics({
      ...bodyCatalog.defaultBodyCosmetics,
      paintColor: cfg.color,
      paintFinish: cfg.finish,
      rimStyle: cfg.rim,
      headlights: i === 0 ? "Electric Blue" : i === 1 ? "Crystal White" : i === 2 ? "Acid Yellow" : "Demon Red",
      windshieldDecal: i === 0 ? "TIMED CARBON" : i % 3 === 0 ? "SPEEDHUNTER" : "KESTREL RACING",
      underglow: i % 2 === 0 ? "#00f0ff" : "#ff007f",
      mirrors: cfg.mfg === "Mercer" ? "Chrome Bullet" : mirrorChoices[i % mirrorChoices.length],
      spoiler: tokenId === 428 ? (bodyCatalog.defaultBodyCosmetics.spoiler || cfg.spoiler) : cfg.spoiler,
      hood: tokenId === 428 ? (bodyCatalog.defaultBodyCosmetics.hood || cfg.hood) : cfg.hood,
      bodyDecals: cfg.livery,
      decalPattern: cfg.livery,
      decalPrimaryColor: cfg.color === "#f8fafc" ? "#ef4444" : "#f8fafc",
      decalSecondaryColor: i % 2 === 0 ? "#00f0ff" : "#f59e0b",
      decalPlacement: "full",
      decalScale: 100,
      decalOpacity: 94,
      doorDecal: cfg.doorDecal,
      customDoorText: cfg.doorDecal
    });

    const isPlayerOwned = cfg.isPlayerOwned;
    const owner = isPlayerOwned ? "Player" : `Pilot #${1000 + ((tokenId * 37) % 8999)}`;
    const isListed = Boolean(cfg.isListed);
    const listPrice = isListed ? economy.priceCrystals : undefined;

    collection.push({
      id: `#${tokenId}`,
      tokenId,
      manufacturer,
      model,
      class: getVehicleClassForCPR(economy.baseCPR),
      baseCPR: economy.baseCPR,
      totalCPR,
      stats,
      parts,
      cosmetics,
      engineType,
      horsepower,
      owner,
      isListed,
      listPrice,
      listCurrency: "CRYSTALS",
      rarity: cfg.rarity,
      imageUrl: "",
      set: cfg.set,
      totalMints: cfg.totalMints,
      editionBadge: cfg.editionBadge,
      weightKg: cfg.weightKg,
      drive: cfg.drive,
      year: cfg.year,
      speedRating: cfg.speedRating,
      accelRating: cfg.accelRating,
      handlingRating: cfg.handlingRating,
      gripRating: cfg.gripRating,
      isFavorite: cfg.isFavorite,
      tagline: cfg.tagline,
      history: [
        {
          id: `tx-init-${tokenId}`,
          tokenId,
          type: "Mint",
          from: "Timed Carbon Factory",
          to: owner === "Player" ? "TC-PILOT-01" : owner,
          timestamp: "2026-01-10T14:22:15Z"
        }
      ]
    });
  }

  // 2. Add legendary showcase cars explicitly to player garage with diverse sound profiles, mirrors & custom decals
  const bonusPlayerCars = [
    {
      tokenId: 86,
      manufacturer: "Kaze",
      model: "FR-S Rocket Bunny",
      cpr: 712,
      rarity: "Epic" as const,
      color: "#f97316",
      mirrors: "Aero Blade",
      livery: "Touge Drift Slash",
      primaryDecal: "#f8fafc",
      secondaryDecal: "#0f172a",
      doorText: "86",
      windshield: "DRIFT KING"
    },
    {
      tokenId: 404,
      manufacturer: "Kranz",
      model: "M4 GT3",
      cpr: 805,
      rarity: "Legendary" as const,
      color: "#f8fafc",
      mirrors: "Aero Blade",
      livery: "Works Tri-Stripe",
      primaryDecal: "#38bdf8",
      secondaryDecal: "#ef4444",
      doorText: "40",
      windshield: "M MOTORSPORT"
    },
    {
      tokenId: 488,
      manufacturer: "Verona",
      model: "SF90 Stradale",
      cpr: 838,
      rarity: "Legendary" as const,
      color: "#ef4444",
      mirrors: "Carbon GT",
      livery: "Scuderia Tricolore",
      primaryDecal: "#f8fafc",
      secondaryDecal: "#10b981",
      doorText: "48",
      windshield: "SCUDERIA"
    },
    {
      tokenId: 35,
      manufacturer: "Hoshino",
      model: "GT-R Nismo R35",
      cpr: 818,
      rarity: "Legendary" as const,
      color: "#f8fafc",
      mirrors: "Carbon GT",
      livery: "Apex Offset Stripe",
      primaryDecal: "#ef4444",
      secondaryDecal: "#0f172a",
      doorText: "35",
      windshield: "NISMO SPEC"
    },
    {
      tokenId: 1967,
      manufacturer: "Mercer",
      model: "Mercer Heritage Speedster",
      cpr: 718,
      rarity: "Epic" as const,
      color: "#f59e0b",
      mirrors: "Chrome Bullet",
      livery: "Heritage Roundel",
      primaryDecal: "#f8fafc",
      secondaryDecal: "#0f172a",
      doorText: "67",
      windshield: "HERITAGE"
    },
    {
      tokenId: 787,
      manufacturer: "Tetsuo",
      model: "Tetsuo Type-R 4-Rotor",
      cpr: 765,
      rarity: "Legendary" as const,
      color: "#ec4899",
      mirrors: "Aero Blade",
      livery: "Timed Carbon #67",
      primaryDecal: "#00f0ff",
      secondaryDecal: "#f8fafc",
      doorText: "78",
      windshield: "TIMED CARBON"
    },
    {
      tokenId: 911,
      manufacturer: "Bruckner",
      model: "Cyber-9 Boxer Turbo",
      cpr: 778,
      rarity: "Legendary" as const,
      color: "#10b981",
      mirrors: "Body Color",
      livery: "Dual Le Mans Stripes",
      primaryDecal: "#f8fafc",
      secondaryDecal: "#f59e0b",
      doorText: "91",
      windshield: "SPEEDHUNTER"
    },
    {
      tokenId: 2077,
      manufacturer: "Kyber",
      model: "Tachyon Hyperdrive",
      cpr: 890,
      rarity: "Legendary" as const,
      color: "#00f0ff",
      mirrors: "Aero Blade",
      livery: "Cyber Drift Pattern",
      primaryDecal: "#00f0ff",
      secondaryDecal: "#ec4899",
      doorText: "77",
      windshield: "TIMED CARBON"
    },
    {
      tokenId: 312,
      manufacturer: "Celeris",
      model: "V10 Atelier",
      cpr: 745,
      rarity: "Epic" as const,
      color: "#a855f7",
      mirrors: "Carbon GT",
      livery: "Apex Offset Stripe",
      primaryDecal: "#f8fafc",
      secondaryDecal: "#f59e0b",
      doorText: "12",
      windshield: "KESTREL RACING"
    },
    {
      tokenId: 114,
      manufacturer: "Bramwell",
      model: "Aeon 27B",
      cpr: 685,
      rarity: "Rare" as const,
      color: "#84cc16",
      mirrors: "Stock",
      livery: "Dual Le Mans Stripes",
      primaryDecal: "#0f172a",
      secondaryDecal: "#f8fafc",
      doorText: "14",
      windshield: "SPEEDHUNTER"
    },
    {
      tokenId: 711,
      manufacturer: "Hellion",
      model: "Hellion Baja-X Trophy",
      cpr: 814,
      rarity: "Legendary" as const,
      color: "#f97316",
      mirrors: "Baja Tubular Mirrors",
      livery: "Touge Drift Slash",
      primaryDecal: "#0f172a",
      secondaryDecal: "#facc15",
      doorText: "11",
      windshield: "SPEEDHUNTER"
    },
    {
      tokenId: 318,
      manufacturer: "Caliber",
      model: "Caliber Thunderbolt Stepside",
      cpr: 742,
      rarity: "Epic" as const,
      color: "#38bdf8",
      mirrors: "Sport Truck Billet",
      livery: "Dual Le Mans Stripes",
      primaryDecal: "#f8fafc",
      secondaryDecal: "#ef4444",
      doorText: "18",
      windshield: "TIMED CARBON"
    }
  ];

  for (const bonus of bonusPlayerCars) {
    const { engineType, horsepower } = getVehicleEngineSpecs(bonus.manufacturer, bonus.model, bonus.tokenId);
    const discipline = inferVehicleDiscipline(bonus.manufacturer, bonus.model);
    const economy = calculateVehicleEconomyProfile({
      horsepower,
      topSpeedMph: estimateVehicleTopSpeedMph(horsepower, discipline),
      rarity: bonus.rarity,
      discipline
    });
    const parts: VehicleParts = {
      ...DEFAULT_PARTS,
      engine: bonus.rarity === "Legendary" ? "Sport" : "Street",
      forcedInduction: engineType.includes("Turbo") ? "Twin Turbo" : engineType.includes("Supercharge") ? "Supercharger" : "None",
      transmission: "Sport",
      suspension: "Sport"
    };

    const totalCPR = calculateCPR(economy.baseCPR, parts).total;
    const bodyCatalog = getManufacturerBodyCatalog(bonus.manufacturer, bonus.model);
    const isBajaTruck = bonus.manufacturer === "Hellion";
    const isSportTruck = bonus.manufacturer === "Caliber";
    const cosmetics: VehicleCosmetics = createDefaultCosmetics({
      ...bodyCatalog.defaultBodyCosmetics,
      paintColor: bonus.color,
      paintFinish: bonus.manufacturer === "Mercer" ? "gloss" : isBajaTruck ? "satin" : "metallic",
      rimStyle:
        bonus.manufacturer === "Mercer" ? "Chrome Deep Dish" :
        isBajaTruck ? "Baja Method Off-Road Beadlock" :
        isSportTruck ? "22\" Forged Sport-Truck Billet" :
        "Five Spoke",
      tireStyle:
        isBajaTruck ? "Baja Knobby Off-Road" :
        isSportTruck ? "Sport-Truck Street Radial" :
        bodyCatalog.defaultBodyCosmetics.tireStyle || "White Lettering",
      headlights: bonus.manufacturer === "Mercer" ? "Crystal White" : isBajaTruck ? "Acid Yellow" : "Electric Blue",
      underglow: bonus.manufacturer === "Mercer" ? "off" : bonus.color,
      mirrors: bonus.mirrors,
      bodyKit: isSportTruck ? "Thunderbolt Stepside Widebody" : bodyCatalog.defaultBodyCosmetics.bodyKit,
      spoiler: isSportTruck ? "Cab-Top Sport Truck Wing" : bodyCatalog.defaultBodyCosmetics.spoiler,
      exhaust: isSportTruck ? "Dual Behind-Cab Vertical Smokestacks" : bodyCatalog.defaultBodyCosmetics.exhaust,
      trunk: isSportTruck ? "Fastback Sloped Carbon Tonneau" : bodyCatalog.defaultBodyCosmetics.trunk,
      bodyDecals: bonus.livery,
      decalPattern: bonus.livery,
      decalPrimaryColor: bonus.primaryDecal,
      decalSecondaryColor: bonus.secondaryDecal,
      decalPlacement: "full",
      decalScale: 102,
      decalOpacity: 95,
      doorDecal: `#${bonus.doorText}`,
      customDoorText: bonus.doorText,
      windshieldDecal: bonus.windshield
    });

    collection.push({
      id: `#${bonus.tokenId}`,
      tokenId: bonus.tokenId,
      manufacturer: bonus.manufacturer,
      model: bonus.model,
      class: getVehicleClassForCPR(economy.baseCPR),
      baseCPR: economy.baseCPR,
      totalCPR,
      drive: isBajaTruck ? "AWD" : undefined,
      weightKg: isBajaTruck ? 2140 : isSportTruck ? 1890 : undefined,
      stats: {
        engine: Math.round(economy.baseCPR * 0.12),
        drivetrain: Math.round(economy.baseCPR * 0.11),
        handling: Math.round(economy.baseCPR * 0.11)
      },
      parts,
      cosmetics,
      engineType,
      horsepower,
      owner: "Player",
      isListed: false,
      listCurrency: "CRYSTALS",
      rarity: bonus.rarity,
      imageUrl: "",
      history: [
        {
          id: `tx-init-${bonus.tokenId}`,
          tokenId: bonus.tokenId,
          type: "Mint",
          from: "Timed Carbon Factory",
          to: "TC-PILOT-01",
          timestamp: "2026-02-15T10:00:00Z"
        }
      ]
    });
  }

  // 3. Generate remaining dynamic vehicles to total 50+, covering all manufacturers & models
  const rarities: Array<"Standard" | "Rare" | "Epic" | "Legendary"> = ["Standard", "Rare", "Epic", "Legendary"];

  let carCount = 16;
  for (let m = 0; m < MANUFACTURERS.length; m++) {
    const manufacturer = MANUFACTURERS[m];
    for (let modelIndex = 0; modelIndex < VEHICLE_MODELS.length; modelIndex++) {
      if (collection.length >= 52) break;

      const model = VEHICLE_MODELS[modelIndex];
      const tokenId = 3000 + carCount * 123;
      const rarity = rarities[(m * 3 + modelIndex) % rarities.length];
      const { engineType, horsepower } = getVehicleEngineSpecs(manufacturer, model, tokenId);
      const discipline = inferVehicleDiscipline(manufacturer, model);
      const economy = calculateVehicleEconomyProfile({
        horsepower,
        topSpeedMph: estimateVehicleTopSpeedMph(horsepower, discipline),
        rarity,
        discipline
      });
      const baseCPR = economy.baseCPR;
      const parts: VehicleParts = {
        ...DEFAULT_PARTS,
        engine: rarity === "Legendary" ? "Sport" : rarity === "Epic" ? "Street" : "Stock",
        transmission: rarity === "Legendary" ? "Sport" : "Stock",
        suspension: "Stock"
      };

      const bodyCatalog = getManufacturerBodyCatalog(manufacturer, model);
      const selectedPattern = BODY_DECALS[tokenId % BODY_DECALS.length];
      const primaryDecalHex = DECAL_INK_COLORS[tokenId % DECAL_INK_COLORS.length].hex;
      const secondaryDecalHex = DECAL_INK_COLORS[(tokenId + 3) % DECAL_INK_COLORS.length].hex;
      const cosmetics: VehicleCosmetics = createDefaultCosmetics({
        ...bodyCatalog.defaultBodyCosmetics,
        paintColor: PAINT_COLORS[tokenId % PAINT_COLORS.length],
        paintFinish: PAINT_FINISHES[tokenId % PAINT_FINISHES.length],
        rimStyle: RIM_STYLES[tokenId % RIM_STYLES.length],
        headlights: HEADLIGHT_TINTS[tokenId % HEADLIGHT_TINTS.length],
        windshieldDecal: WINDSHIELD_DECALS[tokenId % WINDSHIELD_DECALS.length],
        underglow: UNDERGLOW_OPTIONS[tokenId % UNDERGLOW_OPTIONS.length],
        mirrors: manufacturer === "Mercer" ? "Chrome Bullet" : MIRROR_OPTIONS[tokenId % (MIRROR_OPTIONS.length - 1)],
        bodyKit: bodyCatalog.bodyKits[tokenId % bodyCatalog.bodyKits.length].name,
        spoiler: bodyCatalog.spoilers[tokenId % Math.max(1, bodyCatalog.spoilers.length - 1)],
        bumperFront: bodyCatalog.frontBumpers[tokenId % bodyCatalog.frontBumpers.length],
        bumperRear: bodyCatalog.rearBumpers[tokenId % bodyCatalog.rearBumpers.length],
        hood: bodyCatalog.hoods[tokenId % bodyCatalog.hoods.length],
        sideSkirts: bodyCatalog.sideSkirts[tokenId % bodyCatalog.sideSkirts.length],
        exhaust: bodyCatalog.exhausts[tokenId % bodyCatalog.exhausts.length],
        bodyDecals: selectedPattern,
        decalPattern: selectedPattern,
        decalPrimaryColor: primaryDecalHex,
        decalSecondaryColor: secondaryDecalHex,
        decalPlacement: tokenId % 3 === 0 ? "hood_roof" : "full",
        decalScale: 100,
        decalOpacity: 92,
        doorDecal: tokenId % 2 === 0 ? `#${String(tokenId).slice(-2)}` : DOOR_DECALS[tokenId % DOOR_DECALS.length],
        customDoorText: tokenId % 2 === 0 ? String(tokenId).slice(-2) : ""
      });

      const calculated = calculateCPR(baseCPR, parts);
      const owner = (carCount % 8 === 0) ? "Player" : `Pilot #${1000 + ((tokenId * 37) % 8999)}`;
      const isListed = owner !== "Player" && tokenId % 3 !== 0;
      const listPrice = isListed ? economy.priceCrystals : undefined;

      collection.push({
        id: `#${tokenId}`,
        tokenId,
        manufacturer,
        model,
        class: getVehicleClassForCPR(baseCPR),
        baseCPR,
        totalCPR: calculated.total,
        stats: {
          engine: calculated.engine,
          drivetrain: calculated.drivetrain,
          handling: calculated.handling
        },
        parts,
        cosmetics,
        engineType,
        horsepower,
        owner,
        isListed,
        listPrice,
        listCurrency: "CRYSTALS",
        rarity,
        imageUrl: "",
        history: [
          {
            id: `tx-init-${tokenId}`,
            tokenId,
            type: "Mint",
            from: "Timed Carbon Factory",
            to: owner === "Player" ? "TC-PILOT-01" : owner,
            timestamp: "2026-03-04T08:12:00Z"
          }
        ]
      });

      carCount++;
    }
  }

  return collection;
};

// Mock marketplace statistics
export const MARKETPLACE_STATS: MarketplaceStats = {
  floorPrice: 85,
  highestOffer: 425,
  lastSale: 145,
  activeListings: 24,
  collectionVolume: 148250,
  totalOwners: 18
};

// Mock crews
export const CREWS: Crew[] = [
  {
    id: "synthetic_demons",
    name: "Synthetic Demons",
    tag: "SDM",
    logoUrl: "💀",
    accentColor: "#a855f7", // Purple
    membersCount: 14,
    territoryRank: 1,
    totalReputation: 145200,
    description: "Ruling the downtown neon underground. None can match our dual turbochargers.",
    crewGarage: []
  },
  {
    id: "nitrous_outlaws",
    name: "Nitrous Outlaws",
    tag: "NOL",
    logoUrl: "⚡",
    accentColor: "#10b981", // Nitrous green
    membersCount: 9,
    territoryRank: 2,
    totalReputation: 98400,
    description: "Fueled by adrenaline and raw NOS. We ride on the edge of friction.",
    crewGarage: []
  },
  {
    id: "apex_vanguard",
    name: "Apex Vanguard",
    tag: "AVG",
    logoUrl: "🛡️",
    accentColor: "#06b6d4", // Ice blue
    membersCount: 12,
    territoryRank: 3,
    totalReputation: 89100,
    description: "The pristine collectors. Racing with tactical precision and immaculate setups.",
    crewGarage: []
  }
];

// Leaderboards
export interface LeaderboardEntry {
  rank: number;
  username: string;
  avatar: string;
  rep: number;
  winRatio: string;
  favoriteCar: string;
}

export const LEADERBOARD: LeaderboardEntry[] = [
  { rank: 1, username: "01 Nova", avatar: "/avatars/01_nova.jpg", rep: 25480, winRatio: "78%", favoriteCar: "Kestrel 667 GT2" },
  { rank: 2, username: "02 Axel", avatar: "/avatars/02_axel.jpg", rep: 23100, winRatio: "74%", favoriteCar: "Vettori Spirit Z" },
  { rank: 3, username: "03 Kai", avatar: "/avatars/03_kai.jpg", rep: 19800, winRatio: "71%", favoriteCar: "Kyber ZHX" },
  { rank: 4, username: "05 Razor", avatar: "/avatars/05_razor.jpg", rep: 16500, winRatio: "68%", favoriteCar: "Caliber Striker V8" },
  { rank: 5, username: "07 Pixel", avatar: "/avatars/07_pixel.jpg", rep: 14200, winRatio: "65%", favoriteCar: "Tetsuo Type-R 4-Rotor" }
];
