/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { DailyMission, SalvagePart } from "../types";

// ==========================================
// EXCLUSIVE REWARD PARTS
// ==========================================

export const EXCLUSIVE_PARTS: Record<string, SalvagePart> = {
  CARBON_WING: {
    id: "exclusive-part-aero-wing",
    name: "Kestrel Prototype Dual-Element GT Carbon Wing",
    category: "aero",
    rarity: "Epic",
    manufacturer: "Kestrel Motorsport",
    compatibleArchetype: "gt3_prototype",
    level: "Exotic",
    cprContribution: 38,
    description: "Ultra-high downforce dry carbon wing designed for maximum high-speed cornering stability.",
    iconName: "Wind",
    valueCredits: 6500,
    obtainedFrom: "Daily Mission: Kestrel Qualifier"
  },
  NEON_CONTROLLER: {
    id: "exclusive-part-neon-mod",
    name: "Cyber-Pulse Addressable Underglow Controller",
    category: "chassis",
    rarity: "Rare",
    manufacturer: "Underground Customs",
    compatibleArchetype: "jdm_tuner",
    level: "Sport",
    cprContribution: 22,
    description: "Multichannel addressable LED controller providing synchronized cyber underglow pulses.",
    iconName: "Zap",
    valueCredits: 3500,
    obtainedFrom: "Daily Mission: Neon Outlaw"
  },
  CERAMIC_ROTOR: {
    id: "exclusive-part-brakes-rotors",
    name: "Cross-Drilled Monobloc Carbon-Silicon Rotors",
    category: "brakes",
    rarity: "Legendary",
    manufacturer: "Brembo Motorsport",
    compatibleArchetype: "italian_super",
    level: "Exotic",
    cprContribution: 42,
    description: "Ultra-lightweight 420mm carbon-silicon carbide rotors delivering fade-free 220 MPH deceleration.",
    iconName: "Disc",
    valueCredits: 8500,
    obtainedFrom: "Daily Mission: Factory Showroom"
  },
  GRAND_TWIN_TURBO: {
    id: "exclusive-part-grand-twin-turbo",
    name: "Garrett Twin-Scroll Titanium Prototype Turbo",
    category: "forced_induction",
    rarity: "Legendary",
    manufacturer: "Garrett Motorsport",
    compatibleArchetype: "gt3_prototype",
    level: "Exotic",
    cprContribution: 58,
    horsepowerBoost: 175,
    description: "Billet compressor wheel twin-scroll turbocharger with ceramic dual ball bearings and titanium turbine.",
    iconName: "Flame",
    valueCredits: 15000,
    obtainedFrom: "Daily Grand Protocol Bonus (All Missions Cleared)"
  }
};

// ==========================================
// DEFAULT DAILY MISSIONS TEMPLATE
// ==========================================

export const INITIAL_DAILY_MISSIONS: DailyMission[] = [
  {
    id: "dm-speed-demon",
    title: "Velocity Threshold: 200 MPH",
    description: "Hit 200+ MPH in any 3D Grand Prix circuit, Touge battle, or 1-Mile Drag Strip run.",
    category: "racing",
    currentProgress: 0,
    targetGoal: 200,
    unit: "MPH",
    isCompleted: false,
    isClaimed: false,
    reward: {
      credits: 2500,
      fuel: 150,
      xp: 400
    },
    actionTab: "race",
    actionLabel: "ENTER RACE",
    rarity: "Rare",
    iconName: "Gauge"
  },
  {
    id: "dm-grandprix-podium",
    title: "Apex Predator: 10-Man Grand Prix",
    description: "Complete a full 10-car autonomous 3D Grand Prix circuit race and cross the checkered flag.",
    category: "racing",
    currentProgress: 0,
    targetGoal: 1,
    unit: "Race",
    isCompleted: false,
    isClaimed: false,
    reward: {
      credits: 3500,
      xp: 600,
      part: EXCLUSIVE_PARTS.CARBON_WING
    },
    actionTab: "race",
    actionLabel: "LAUNCH GP",
    rarity: "Epic",
    iconName: "Trophy"
  },
  {
    id: "dm-drag-reaction",
    title: "Lightning Stage: Pro Drag Tree",
    description: "Launch off the Christmas tree with a sub-0.25s reaction time on the 1-Mile Drag Strip.",
    category: "racing",
    currentProgress: 0,
    targetGoal: 1,
    unit: "Launch",
    isCompleted: false,
    isClaimed: false,
    reward: {
      credits: 2000,
      fuel: 200,
      xp: 350
    },
    actionTab: "race",
    actionLabel: "DRAG STRIP",
    rarity: "Standard",
    iconName: "Zap"
  },
  {
    id: "dm-cpr-tuning",
    title: "Chamber Calibration: Garage Tuning",
    description: "Upgrade any vehicle component (Turbo, Camshaft, Exhaust, Brakes) in the Garage Workshop.",
    category: "tuning",
    currentProgress: 0,
    targetGoal: 1,
    unit: "Upgrade",
    isCompleted: false,
    isClaimed: false,
    reward: {
      credits: 3000,
      fuel: 100,
      xp: 500
    },
    actionTab: "garage",
    actionLabel: "TUNE CAR",
    rarity: "Rare",
    iconName: "Wrench"
  },
  {
    id: "dm-cosmetic-livery",
    title: "Neon Outlaw: Custom Livery",
    description: "Customize a vehicle with custom paint finish, neon underglow, or carbon spoiler in the workbench.",
    category: "tuning",
    currentProgress: 0,
    targetGoal: 1,
    unit: "Custom",
    isCompleted: false,
    isClaimed: false,
    reward: {
      credits: 1800,
      xp: 300,
      part: EXCLUSIVE_PARTS.NEON_CONTROLLER
    },
    actionTab: "garage",
    actionLabel: "WORKBENCH",
    rarity: "Standard",
    iconName: "Palette"
  },
  {
    id: "dm-imx-mint",
    title: "Factory Showroom: Crystal Order",
    description: "Inspect or acquire any Genesis vehicle, modular part, or execute a custom upgrade in the Showroom.",
    category: "exotic",
    currentProgress: 0,
    targetGoal: 1,
    unit: "Order",
    isCompleted: false,
    isClaimed: false,
    reward: {
      credits: 6000,
      fuel: 300,
      xp: 800,
      part: EXCLUSIVE_PARTS.CERAMIC_ROTOR
    },
    actionTab: "contracts",
    actionLabel: "SHOWROOM",
    rarity: "Legendary",
    iconName: "ShieldCheck"
  }
];

export const GRAND_BONUS_REWARD = {
  credits: 15000,
  fuel: 500,
  xp: 1500,
  part: EXCLUSIVE_PARTS.GRAND_TWIN_TURBO
};
