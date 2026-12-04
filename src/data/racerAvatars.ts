// TIMED CARBON: 50 Official Roster Characters from the Master Sprite Sheet
import racerSpriteSheet from "../assets/images/racer_sprite_sheet_50_final.jpg";

export const SPRITE_SHEET_WIDTH = 1146;
export const SPRITE_SHEET_HEIGHT = 768;

export interface RacerCharacter {
  id: number;
  code: string; // "01", "02", etc.
  name: string;
  tagline: string;
  archetype: string;
  reputation: string;
  level: number;
  col: number; // 0 to 9
  row: number; // 0 to 4
  color: string;
  avatarFile: string;
  quote: string;
}

export const MASTER_SPRITE_SHEET_URL = racerSpriteSheet;

export const RACER_CHARACTERS: RacerCharacter[] = [
  // ROW 1: 01 - 10
  {
    id: 1,
    code: "01",
    name: "Nova",
    tagline: "Neon Velocity & Cyber Glamour",
    archetype: "Hyper Speedster",
    reputation: "GRID LEGEND",
    level: 24,
    col: 0,
    row: 0,
    color: "#ec4899",
    avatarFile: "/avatars/01_nova.jpg",
    quote: "If you blink, you're looking at my taillights."
  },
  {
    id: 2,
    code: "02",
    name: "Axel",
    tagline: "Tactical Sensor Ops",
    archetype: "Cyber Vanguard",
    reputation: "APEX ENFORCER",
    level: 22,
    col: 1,
    row: 0,
    color: "#06b6d4",
    avatarFile: "/avatars/02_axel.jpg",
    quote: "Trajectory plotted. Victory is deterministic."
  },
  {
    id: 3,
    code: "03",
    name: "Kai",
    tagline: "High-RPM Bionic Fist",
    archetype: "Street Bruiser",
    reputation: "DISTRICT TITAN",
    level: 19,
    col: 2,
    row: 0,
    color: "#10b981",
    avatarFile: "/avatars/03_kai.jpg",
    quote: "Steel muscle, pure nitrous, zero fear."
  },
  {
    id: 4,
    code: "04",
    name: "Lume",
    tagline: "Photon Stream Synchronizer",
    archetype: "AI Prodigy",
    reputation: "SYNTH ACE",
    level: 25,
    col: 3,
    row: 0,
    color: "#14b8a6",
    avatarFile: "/avatars/04_lume.jpg",
    quote: "Connecting with the machine soul."
  },
  {
    id: 5,
    code: "05",
    name: "Razor",
    tagline: "Crimson Outlaw Interceptor",
    archetype: "Drift Phantom",
    reputation: "OUTLAW KING",
    level: 27,
    col: 4,
    row: 0,
    color: "#ef4444",
    avatarFile: "/avatars/05_razor.jpg",
    quote: "The street belongs to the fastest blade."
  },
  {
    id: 6,
    code: "06",
    name: "Zen",
    tagline: "Harmonic Kinetic Martialist",
    archetype: "Cyber Monk",
    reputation: "FLOW MASTER",
    level: 21,
    col: 5,
    row: 0,
    color: "#f59e0b",
    avatarFile: "/avatars/06_zen.jpg",
    quote: "Breathe in the friction. Exhale the acceleration."
  },
  {
    id: 7,
    code: "07",
    name: "Pixel",
    tagline: "Chroma Beat Pop Star",
    archetype: "Synth Idol",
    reputation: "HYPER SENSATION",
    level: 20,
    col: 6,
    row: 0,
    color: "#d946ef",
    avatarFile: "/avatars/07_pixel.jpg",
    quote: "Live-streaming from first place in 8K!"
  },
  {
    id: 8,
    code: "08",
    name: "Bricks",
    tagline: "Armor Plated Wall",
    archetype: "Heavy Rammer",
    reputation: "CRUSH KING",
    level: 23,
    col: 7,
    row: 0,
    color: "#ea580c",
    avatarFile: "/avatars/08_bricks.jpg",
    quote: "You can't pass what you can't push."
  },
  {
    id: 9,
    code: "09",
    name: "Vex",
    tagline: "Shadow Veil Infiltrator",
    archetype: "Stealth Ninja",
    reputation: "NIGHT BLADE",
    level: 26,
    col: 8,
    row: 0,
    color: "#8b5cf6",
    avatarFile: "/avatars/09_vex.jpg",
    quote: "Before the radar beeps, the race is over."
  },
  {
    id: 10,
    code: "10",
    name: "Sol",
    tagline: "Radiant Golden Burnout",
    archetype: "Solar Pilot",
    reputation: "SUN CHASER",
    level: 18,
    col: 9,
    row: 0,
    color: "#eab308",
    avatarFile: "/avatars/10_sol.jpg",
    quote: "Burning daylight and high octane."
  },

  // ROW 2: 11 - 20
  {
    id: 11,
    code: "11",
    name: "Mika",
    tagline: "Cryo Precision Apex",
    archetype: "Ice Specialist",
    reputation: "FROST QUEEN",
    level: 20,
    col: 0,
    row: 1,
    color: "#0284c7",
    avatarFile: "/avatars/11_mika.jpg",
    quote: "Cold tires, hot reflexes, zero mistakes."
  },
  {
    id: 12,
    code: "12",
    name: "Diesel",
    tagline: "Underground Forge Brawler",
    archetype: "Torque Veteran",
    reputation: "IRON LUNG",
    level: 28,
    col: 1,
    row: 1,
    color: "#64748b",
    avatarFile: "/avatars/12_diesel.jpg",
    quote: "Raw mechanical combustion beats software every day."
  },
  {
    id: 13,
    code: "13",
    name: "Yu",
    tagline: "Neon Rebel Speedster",
    archetype: "Legacy Racer",
    reputation: "STREET PRODIGY",
    level: 17,
    col: 2,
    row: 1,
    color: "#dc2626",
    avatarFile: "/avatars/13_yu.jpg",
    quote: "Red leather jacket, flat out till dawn."
  },
  {
    id: 14,
    code: "14",
    name: "Ghost",
    tagline: "Phase Camouflage Pilot",
    archetype: "Spectre",
    reputation: "UNTRACEABLE",
    level: 29,
    col: 3,
    row: 1,
    color: "#6366f1",
    avatarFile: "/avatars/14_ghost.jpg",
    quote: "You're chasing reflections in the smog."
  },
  {
    id: 15,
    code: "15",
    name: "Kora",
    tagline: "High Altitude Nitro Striker",
    archetype: "Aero Pilot",
    reputation: "SKY RACER",
    level: 21,
    col: 4,
    row: 1,
    color: "#f59e0b",
    avatarFile: "/avatars/15_kora.jpg",
    quote: "G-forces don't scare me, they keep me awake."
  },
  {
    id: 16,
    code: "16",
    name: "Jinx",
    tagline: "Cyberpunk Gremlin Tuner",
    archetype: "Overclock Guru",
    reputation: "TECH SABOTEUR",
    level: 18,
    col: 5,
    row: 1,
    color: "#84cc16",
    avatarFile: "/avatars/16_jinx.jpg",
    quote: "I tuned this car with junkyard scraps and it flies."
  },
  {
    id: 17,
    code: "17",
    name: "Titan",
    tagline: "Autonomous Steel Goliath",
    archetype: "Combat Mech",
    reputation: "MACHINE GOD",
    level: 30,
    col: 6,
    row: 1,
    color: "#71717a",
    avatarFile: "/avatars/17_titan.jpg",
    quote: "Biological limits eliminated. Acceleration optimal."
  },
  {
    id: 18,
    code: "18",
    name: "Sage",
    tagline: "Aero Balance Specialist",
    archetype: "Precision Test Pilot",
    reputation: "WIND DANCER",
    level: 22,
    col: 7,
    row: 1,
    color: "#a855f7",
    avatarFile: "/avatars/18_sage.jpg",
    quote: "Every corner is a geometry equation."
  },
  {
    id: 19,
    code: "19",
    name: "Recall",
    tagline: "Micro-Sector Telemetry Ace",
    archetype: "Data Analyst",
    reputation: "CHRONO ARCHITECT",
    level: 23,
    col: 8,
    row: 1,
    color: "#0891b2",
    avatarFile: "/avatars/19_recall.jpg",
    quote: "I've already memorized 4,000 ways to win this drag."
  },
  {
    id: 20,
    code: "20",
    name: "Flare",
    tagline: "Infernal Exhaust Surge",
    archetype: "Nitro Demon",
    reputation: "HEAT SINK",
    level: 25,
    col: 9,
    row: 1,
    color: "#f43f5e",
    avatarFile: "/avatars/20_flare.jpg",
    quote: "Spitting flames out the back is just my greeting."
  },

  // ROW 3: 21 - 30
  {
    id: 21,
    code: "21",
    name: "Orbit",
    tagline: "Orbital Space Helmet Ace",
    archetype: "Cosmo Pilot",
    reputation: "ZERO-G VOYAGER",
    level: 26,
    col: 0,
    row: 2,
    color: "#3b82f6",
    avatarFile: "/avatars/21_orbit.jpg",
    quote: "Escaping gravity was just practice."
  },
  {
    id: 22,
    code: "22",
    name: "Lennox",
    tagline: "Golden Boulevard Monarch",
    archetype: "Street Royal",
    reputation: "CROWN DRIVER",
    level: 24,
    col: 1,
    row: 2,
    color: "#ca8a04",
    avatarFile: "/avatars/22_lennox.jpg",
    quote: "Style and speed aren't separate. They're identical."
  },
  {
    id: 23,
    code: "23",
    name: "Echo",
    tagline: "Alley Acoustic Sensor",
    archetype: "Midnight Scout",
    reputation: "SILENT SPEED",
    level: 19,
    col: 2,
    row: 2,
    color: "#94a3b8",
    avatarFile: "/avatars/23_echo.jpg",
    quote: "Listen to the tunnel reverb. That's your cue to yield."
  },
  {
    id: 24,
    code: "24",
    name: "Volt",
    tagline: "10,000V Electric Stator",
    archetype: "EV Hyper Pilot",
    reputation: "LIGHTNING SURGE",
    level: 27,
    col: 3,
    row: 2,
    color: "#facc15",
    avatarFile: "/avatars/24_volt.jpg",
    quote: "Instant torque, zero delay, pure current."
  },
  {
    id: 25,
    code: "25",
    name: "Nyx",
    tagline: "Midnight High-Heel Cyberpunk",
    archetype: "Shadow Sovereign",
    reputation: "QUEEN OF NIGHT",
    level: 28,
    col: 4,
    row: 2,
    color: "#c026d3",
    avatarFile: "/avatars/25_nyx.jpg",
    quote: "The dark doesn't hide me. It crowns me."
  },
  {
    id: 26,
    code: "26",
    name: "Crash",
    tagline: "Red Mohawk Riot Specialist",
    archetype: "Biker Raider",
    reputation: "ROAD MENACE",
    level: 22,
    col: 5,
    row: 2,
    color: "#b91c1c",
    avatarFile: "/avatars/26_crash.jpg",
    quote: "Brakes are just suggestions for cowards."
  },
  {
    id: 27,
    code: "27",
    name: "Blitz",
    tagline: "Electro-Bionic Arm Sprint",
    archetype: "Cyber Kinetic",
    reputation: "FAST FORWARD",
    level: 21,
    col: 6,
    row: 2,
    color: "#38bdf8",
    avatarFile: "/avatars/27_blitz.jpg",
    quote: "My reflexes are wired straight to the injectors."
  },
  {
    id: 28,
    code: "28",
    name: "Haven",
    tagline: "High-Tech Wheeled Cyber Ace",
    archetype: "Apex Tactician",
    reputation: "UNSTOPPABLE",
    level: 29,
    col: 7,
    row: 2,
    color: "#0d9488",
    avatarFile: "/avatars/28_haven.jpg",
    quote: "Wheels are my anatomy. The track is my domain."
  },
  {
    id: 29,
    code: "29",
    name: "Drift",
    tagline: "Scarlet Scarf Slipstream",
    archetype: "Mountain Ronin",
    reputation: "APEX SCULPTOR",
    level: 23,
    col: 8,
    row: 2,
    color: "#e11d48",
    avatarFile: "/avatars/29_drift.jpg",
    quote: "Sliding sideways at 180 is true peace."
  },
  {
    id: 30,
    code: "30",
    name: "Zero",
    tagline: "Monochrome Mask Phantom",
    archetype: "Null Operative",
    reputation: "VOID RUNNER",
    level: 30,
    col: 9,
    row: 2,
    color: "#e2e8f0",
    avatarFile: "/avatars/30_zero.jpg",
    quote: "Zero friction. Zero hesitation. Zero rival."
  },

  // ROW 4: 31 - 40
  {
    id: 31,
    code: "31",
    name: "Sprint",
    tagline: "Bio-Engineered Drag Champion",
    archetype: "Velocity Athlete",
    reputation: "FLASH STEP",
    level: 20,
    col: 0,
    row: 3,
    color: "#22c55e",
    avatarFile: "/avatars/31_sprint.jpg",
    quote: "Quarter mile in seven seconds or don't bother."
  },
  {
    id: 32,
    code: "32",
    name: "Mondo",
    tagline: "Heavy Cyber Panda Bionic",
    archetype: "Mech Juggernaut",
    reputation: "BIG BOSS",
    level: 25,
    col: 1,
    row: 3,
    color: "#7c3aed",
    avatarFile: "/avatars/32_mondo.jpg",
    quote: "Cute suit, five thousand horsepower underneath."
  },
  {
    id: 33,
    code: "33",
    name: "Rei",
    tagline: "Kimono Tech Highway Sword",
    archetype: "Neo Ronin",
    reputation: "SHADOW PRINCESS",
    level: 27,
    col: 2,
    row: 3,
    color: "#e11d48",
    avatarFile: "/avatars/33_rei.jpg",
    quote: "My line through the hairpin is a katana cut."
  },
  {
    id: 34,
    code: "34",
    name: "Torque",
    tagline: "Red Horned Drag Demon",
    archetype: "Muscle Beast",
    reputation: "RED DEMON",
    level: 26,
    col: 3,
    row: 3,
    color: "#dc2626",
    avatarFile: "/avatars/34_torque.jpg",
    quote: "Tires smoke when I merely glance at the pedal."
  },
  {
    id: 35,
    code: "35",
    name: "Neon",
    tagline: "Holographic Roller Skater",
    archetype: "Cyberpunk Rave",
    reputation: "COLOR OVERLOAD",
    level: 19,
    col: 4,
    row: 3,
    color: "#f472b6",
    avatarFile: "/avatars/35_neon.jpg",
    quote: "Painting the asphalt with laser light!"
  },
  {
    id: 36,
    code: "36",
    name: "Bullet",
    tagline: "Masked Tactical Courier",
    archetype: "Midnight Courier",
    reputation: "LETHAL DELIVERY",
    level: 24,
    col: 5,
    row: 3,
    color: "#475569",
    avatarFile: "/avatars/36_bullet.jpg",
    quote: "Guaranteed arrival before the clock strikes zero."
  },
  {
    id: 37,
    code: "37",
    name: "Ivy",
    tagline: "Braid Matrix Track Strategist",
    archetype: "Bio Techie",
    reputation: "VIPER STRIKE",
    level: 22,
    col: 6,
    row: 3,
    color: "#059669",
    avatarFile: "/avatars/37_ivy.jpg",
    quote: "The venom hits right at the finish line."
  },
  {
    id: 38,
    code: "38",
    name: "Crux",
    tagline: "Electric Blue Mohawk Vanguard",
    archetype: "Grid Enforcer",
    reputation: "SHOCKWAVE",
    level: 23,
    col: 7,
    row: 3,
    color: "#2563eb",
    avatarFile: "/avatars/38_crux.jpg",
    quote: "Stand in my lane and get atomized."
  },
  {
    id: 39,
    code: "39",
    name: "Muse",
    tagline: "Pop Bun Soundwave Champion",
    archetype: "Electro Siren",
    reputation: "SONIC STAR",
    level: 21,
    col: 8,
    row: 3,
    color: "#ec4899",
    avatarFile: "/avatars/39_muse.jpg",
    quote: "Turn the bass up and let the engine sing."
  },
  {
    id: 40,
    code: "40",
    name: "Grid",
    tagline: "Tactical Visor Path Finder",
    archetype: "System Operator",
    reputation: "CYBER EYE",
    level: 25,
    col: 9,
    row: 3,
    color: "#06b6d4",
    avatarFile: "/avatars/40_grid.jpg",
    quote: "I can see every slipstream vortex in real time."
  },

  // ROW 5: 41 - 50
  {
    id: 41,
    code: "41",
    name: "Atlas",
    tagline: "Golden Armor Heavyweight",
    archetype: "Endurance Colossus",
    reputation: "GOLDEN BULWARK",
    level: 28,
    col: 0,
    row: 4,
    color: "#d97706",
    avatarFile: "/avatars/41_atlas.jpg",
    quote: "Endurance wins what pure speed gambles away."
  },
  {
    id: 42,
    code: "42",
    name: "Chrome",
    tagline: "Polished Mirror Cyber Knight",
    archetype: "Mirror Vanguard",
    reputation: "SILVER LANCE",
    level: 27,
    col: 1,
    row: 4,
    color: "#cbd5e1",
    avatarFile: "/avatars/42_chrome.jpg",
    quote: "My armor reflects the neon skyline as I pass."
  },
  {
    id: 43,
    code: "43",
    name: "Vapor",
    tagline: "Amethyst Hooded Assassin",
    archetype: "Fog Infiltrator",
    reputation: "HAZE STRIKER",
    level: 24,
    col: 2,
    row: 4,
    color: "#9333ea",
    avatarFile: "/avatars/43_vapor.jpg",
    quote: "Now you see me. Now you're second place."
  },
  {
    id: 44,
    code: "44",
    name: "Zeke",
    tagline: "Red Spiked Garage Renegade",
    archetype: "Alley Mechanic",
    reputation: "TWIN TURBO REBEL",
    level: 20,
    col: 3,
    row: 4,
    color: "#f97316",
    avatarFile: "/avatars/44_zeke.jpg",
    quote: "No computers. Just twin blowers and heavy grease."
  },
  {
    id: 45,
    code: "45",
    name: "Halo",
    tagline: "Celestial Cyber Angel Wings",
    archetype: "Aero Valkyrie",
    reputation: "ARCHANGEL",
    level: 30,
    col: 4,
    row: 4,
    color: "#fef08a",
    avatarFile: "/avatars/45_halo.jpg",
    quote: "Flying down the strip with wings of light."
  },
  {
    id: 46,
    code: "46",
    name: "Rush",
    tagline: "Yellow Bug-Eye Speed Fiend",
    archetype: "Hyper Kinetic",
    reputation: "TACHYON",
    level: 23,
    col: 5,
    row: 4,
    color: "#b45309",
    avatarFile: "/avatars/46_rush.jpg",
    quote: "Too fast for the human eye, perfect for the camera."
  },
  {
    id: 47,
    code: "47",
    name: "Onyx",
    tagline: "Monochrome Stealth Sniper",
    archetype: "Dark Matrix",
    reputation: "OBSIDIAN GHOST",
    level: 26,
    col: 6,
    row: 4,
    color: "#52525b",
    avatarFile: "/avatars/47_onyx.jpg",
    quote: "Precision over noise. Distance over drama."
  },
  {
    id: 48,
    code: "48",
    name: "Cipher",
    tagline: "Encrypted Cyan Hologram Hood",
    archetype: "Codebreaker",
    reputation: "MATRIX HACKER",
    level: 29,
    col: 7,
    row: 4,
    color: "#0ea5e9",
    avatarFile: "/avatars/48_cipher.jpg",
    quote: "I unlocked your speed limiter and stole your lead."
  },
  {
    id: 49,
    code: "49",
    name: "Blaze",
    tagline: "Molten Skull Exhaust Titan",
    archetype: "Inferno Brawler",
    reputation: "HELLFIRE",
    level: 28,
    col: 8,
    row: 4,
    color: "#ea580c",
    avatarFile: "/avatars/49_blaze.jpg",
    quote: "The road melts beneath my burnout."
  },
  {
    id: 50,
    code: "50",
    name: "Spectra",
    tagline: "Prismatic Multiverse Sovereign",
    archetype: "Cosmic Champion",
    reputation: "GRAND MASTER",
    level: 30,
    col: 9,
    row: 4,
    color: "#a855f7",
    avatarFile: "/avatars/50_spectra.jpg",
    quote: "50 racers, one city, and I hold the crown."
  }
];

export function getRacerById(id: number | string): RacerCharacter {
  const numId = typeof id === "string" ? parseInt(id, 10) : id;
  const found = RACER_CHARACTERS.find((r) => r.id === numId);
  return found || RACER_CHARACTERS[0];
}

export function getRacerByName(name: string): RacerCharacter {
  const found = RACER_CHARACTERS.find((r) => r.name.toLowerCase() === name.toLowerCase());
  return found || RACER_CHARACTERS[0];
}

export interface AchievementUnlock {
  id: string;
  title: string;
  desc: string;
  category: "tuning" | "progression" | "racing" | "social" | "market";
  unlockedRacerIds: number[];
  isSatisfied: (profile: any, vehicles: any[], myCrewId: string | null) => boolean;
}

export const STARTER_RACER_IDS = [1, 2, 3, 4, 5, 6, 7, 8];

export const ACHIEVEMENT_UNLOCKS: AchievementUnlock[] = [
  {
    id: "ach_nitrous_purger",
    title: "Nitrous Purger",
    desc: "Install a Sport or higher Forced Induction part on any vehicle.",
    category: "tuning",
    unlockedRacerIds: [15, 20], // Kora & Flare
    isSatisfied: (_, vehicles) => vehicles.some(v => v.parts && v.parts.forcedInduction && v.parts.forcedInduction !== "Stock")
  },
  {
    id: "ach_carbon_pioneer",
    title: "Carbon Pioneer",
    desc: "Acquire or own a Legendary Genesis vehicle.",
    category: "market",
    unlockedRacerIds: [30, 42], // Zero & Chrome
    isSatisfied: (_, vehicles) => vehicles.some(v => v.owner === "Player" && (v.rarity === "Legendary" || v.rarity === "Epic"))
  },
  {
    id: "ach_immutable",
    title: "Vault Synchronized",
    desc: "Sync your Pilot Telemetry Vault in the Wallet & Vault hub.",
    category: "social",
    unlockedRacerIds: [28, 40], // Haven & Grid
    isSatisfied: (profile) => Boolean(profile?.walletConnected)
  },
  {
    id: "ach_double_turbo",
    title: "Double Turbo",
    desc: "Equip any vehicle with Twin Turbo or Twin Supercharger.",
    category: "tuning",
    unlockedRacerIds: [34, 44], // Torque & Zeke
    isSatisfied: (_, vehicles) => vehicles.some(v => 
      v.parts && (
        (v.parts.engine && v.parts.engine.toLowerCase().includes("twin")) ||
        (v.parts.forcedInduction && v.parts.forcedInduction.toLowerCase().includes("twin"))
      )
    )
  },
  {
    id: "ach_street_broker",
    title: "Street Broker",
    desc: "List a vehicle on the player driven trading floor.",
    category: "market",
    unlockedRacerIds: [22, 41], // Lennox & Atlas
    isSatisfied: (_, vehicles) => vehicles.some(v => v.owner === "Player" && v.isListed)
  },
  {
    id: "ach_territory_ruler",
    title: "Territory Ruler",
    desc: "Join an active racing Crew alliance.",
    category: "social",
    unlockedRacerIds: [25, 32], // Nyx & Mondo
    isSatisfied: (_, __, myCrewId) => Boolean(myCrewId)
  },
  {
    id: "ach_drag_strip",
    title: "Quarter-Mile Demon",
    desc: "Launch on the Drag Strip or complete a dyno pull.",
    category: "racing",
    unlockedRacerIds: [10, 31], // Sol & Sprint
    isSatisfied: (profile) => Boolean((profile?.xp || 0) > 1000)
  },
  {
    id: "ach_garage_fleet",
    title: "Garage Fleet",
    desc: "Own 3 or more vehicles in your collection.",
    category: "progression",
    unlockedRacerIds: [12, 17], // Diesel & Titan
    isSatisfied: (_, vehicles) => vehicles.filter(v => v.owner === "Player").length >= 3
  },
  {
    id: "ach_telemetry_ace",
    title: "Telemetry Phantom",
    desc: "Compete on the competitive leaderboard with verified lap telemetry.",
    category: "racing",
    unlockedRacerIds: [14, 19], // Ghost & Recall
    isSatisfied: (profile) => Boolean((profile?.reputation || "").includes("LEGEND") || (profile?.level || 0) >= 14)
  },
  {
    id: "ach_rank_15",
    title: "Rank 15 Veteran",
    desc: "Reach Pilot Rank 15 through racing and tuning XP.",
    category: "progression",
    unlockedRacerIds: [9, 11, 13, 16, 18], // Vex, Mika, Yu, Jinx, Sage
    isSatisfied: (profile) => (profile?.level || 0) >= 15
  },
  {
    id: "ach_rank_25",
    title: "Rank 25 Master",
    desc: "Reach Pilot Rank 25 across city districts.",
    category: "progression",
    unlockedRacerIds: [21, 23, 24, 26, 27, 29, 46], // Orbit, Echo, Volt, Crash, Blitz, Drift, Rush
    isSatisfied: (profile) => (profile?.level || 0) >= 25
  },
  {
    id: "ach_apex_sovereign",
    title: "Apex Sovereign",
    desc: "Reach Pilot Rank 30 and claim sovereign grid status.",
    category: "progression",
    unlockedRacerIds: [33, 35, 36, 37, 38, 39, 43, 45, 47, 48, 49, 50],
    isSatisfied: (profile) => (profile?.level || 0) >= 30
  }
];

export function isRacerUnlocked(
  racerId: number,
  profile?: any,
  vehicles: any[] = [],
  myCrewId: string | null = null
): boolean {
  if (STARTER_RACER_IDS.includes(racerId)) return true;
  if (!profile) return false;

  // Manually unlocked or saved in profile
  if (profile.unlockedRacerIds && profile.unlockedRacerIds.includes(racerId)) {
    return true;
  }

  // Check achievements
  for (const ach of ACHIEVEMENT_UNLOCKS) {
    if (ach.unlockedRacerIds.includes(racerId)) {
      if (profile.claimedAchievementIds && profile.claimedAchievementIds.includes(ach.id)) {
        return true;
      }
      if (ach.isSatisfied(profile, vehicles, myCrewId)) {
        return true;
      }
    }
  }

  return false;
}

export function getRacerUnlockInfo(racerId: number): {
  isStarter: boolean;
  achievementTitle?: string;
  requirementDesc: string;
} {
  if (STARTER_RACER_IDS.includes(racerId)) {
    return {
      isStarter: true,
      requirementDesc: "Unlocked by default as starter pilot."
    };
  }

  const match = ACHIEVEMENT_UNLOCKS.find(ach => ach.unlockedRacerIds.includes(racerId));
  if (match) {
    return {
      isStarter: false,
      achievementTitle: match.title,
      requirementDesc: `Unlock via [${match.title}]: ${match.desc}`
    };
  }

  return {
    isStarter: false,
    achievementTitle: "Grid Milestone",
    requirementDesc: "Unlock by participating in grid races."
  };
}

// Calibrated offsets matching the 50 portraits (10x5) on the 1146x768 master sprite sheet
const SPRITE_COL_STARTS = [4, 118, 233, 348, 463, 577, 692, 807, 921, 1036];
const SPRITE_ROW_STARTS = [4, 155, 309, 464, 619];
const SPRITE_CARD_W = 107;
const SPRITE_CARD_H = 140;

// Compute CSS background positioning on the master sprite sheet
export function getSpriteStyle(racer: RacerCharacter) {
  const colIndex = Math.max(0, Math.min(9, racer.col));
  const rowIndex = Math.max(0, Math.min(4, racer.row));
  const x = SPRITE_COL_STARTS[colIndex];
  const y = SPRITE_ROW_STARTS[rowIndex];

  return {
    backgroundImage: `url(${MASTER_SPRITE_SHEET_URL})`,
    backgroundSize: `${SPRITE_SHEET_WIDTH}px ${SPRITE_SHEET_HEIGHT}px`,
    backgroundPosition: `-${x}px -${y}px`,
    backgroundRepeat: "no-repeat"
  };
}

// Exact floating-point subpixel coordinates for precision SVG sprite slicing
export function getSpriteCoordinates(racer: RacerCharacter) {
  const colIndex = Math.max(0, Math.min(9, racer.col));
  const rowIndex = Math.max(0, Math.min(4, racer.row));
  return {
    x: SPRITE_COL_STARTS[colIndex],
    y: SPRITE_ROW_STARTS[rowIndex],
    w: SPRITE_CARD_W,
    h: SPRITE_CARD_H
  };
}

