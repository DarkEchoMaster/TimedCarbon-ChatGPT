/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface LapRecord {
  id: string;
  rank: number;
  username: string;
  avatar: string;
  crewTag?: string;
  trackId: "downtown-sprint" | "aetheris-gp" | "drag-strip" | "highway-9" | "mountain-pass";
  trackName: string;
  lapTime: string; // e.g. "1:08.412" or "21.840s"
  lapTimeMs: number;
  sectors: {
    s1: string;
    s2: string;
    s3: string;
  };
  carName: string;
  carClass: "S" | "A" | "B" | "C";
  carCpr: number;
  topSpeedMph: number;
  engineType: string;
  weather: "dry" | "rain" | "fog" | "night";
  verified: boolean;
  txHash: string;
  date: string;
  isPlayer: boolean;
  ghostTelemetry: Array<{ distPercent: number; speedMph: number; throttle: number; gear: number }>;
}

export interface TrackInfo {
  id: "downtown-sprint" | "aetheris-gp" | "drag-strip" | "highway-9" | "mountain-pass";
  name: string;
  subtitle: string;
  distance: string;
  turns: number;
  recordHolder: string;
  recordTime: string;
  difficulty: "Beginner" | "Intermediate" | "Expert" | "Pro";
  description: string;
  ambientColor: string;
}

export const TRACK_LIST: TrackInfo[] = [
  {
    id: "downtown-sprint",
    name: "DOWNTOWN NEON SPRINT",
    subtitle: "High-speed urban grid under neon twilight",
    distance: "2.40 KM",
    turns: 8,
    recordHolder: "01 Nova",
    recordTime: "1:06.182",
    difficulty: "Intermediate",
    description: "Tight 90-degree street corners with long high-speed boulevard straights. Heavy traction and quick turbo spool required.",
    ambientColor: "from-pink-500/20 to-purple-600/30"
  },
  {
    id: "aetheris-gp",
    name: "GRAND PRIX OF AETHERIS",
    subtitle: "Premier FIA Grade-1 circuit with high-downforce esses",
    distance: "4.85 KM",
    turns: 16,
    recordHolder: "A3-Quantum Synth",
    recordTime: "1:24.490",
    difficulty: "Pro",
    description: "Demanding technical sweepers and aerodynamic esses where handling rating and downforce dominate lap completion times.",
    ambientColor: "from-cyan-500/20 to-blue-600/30"
  },
  {
    id: "drag-strip",
    name: "1-MILE TIMED CARBON STRIP",
    subtitle: "Standing 1-mile all-out acceleration & top-speed trap",
    distance: "1.00 MILE (5,280 FT)",
    turns: 0,
    recordHolder: "TITAN PROTO REAPER",
    recordTime: "21.140s",
    difficulty: "Expert",
    description: "Zero turns, pure raw horsepower, transmission gearing ratios, nitrous boost deployment, and clutch launch reaction speed.",
    ambientColor: "from-amber-500/20 to-red-600/30"
  },
  {
    id: "highway-9",
    name: "HIGHWAY-9 TRACTION TRIAL",
    subtitle: "High-speed coastal expressway endurance loop",
    distance: "6.20 KM",
    turns: 6,
    recordHolder: "Nova Prime",
    recordTime: "1:48.320",
    difficulty: "Intermediate",
    description: "Sweeping banked highway turns with wind shear. Tests top gear pull, aerodynamic stability, and engine thermal stamina.",
    ambientColor: "from-emerald-500/20 to-teal-600/30"
  },
  {
    id: "mountain-pass",
    name: "MIDNIGHT MOUNTAIN PASS",
    subtitle: "Narrow downhill touge hairpin switchbacks",
    distance: "3.75 KM",
    turns: 22,
    recordHolder: "Renjiro Takahashi",
    recordTime: "1:32.610",
    difficulty: "Expert",
    description: "Technical hairpin corners where rotary throttle response, brake bias balance, and lightweight agility triumph over sheer power.",
    ambientColor: "from-purple-500/20 to-indigo-600/30"
  }
];

export const INITIAL_LAP_RECORDS: LapRecord[] = [
  // --- Downtown Neon Sprint ---
  {
    id: "rec-dt-1",
    rank: 1,
    username: "01 Nova",
    avatar: "/avatars/01_nova.jpg",
    crewTag: "SDM",
    trackId: "downtown-sprint",
    trackName: "DOWNTOWN NEON SPRINT",
    lapTime: "1:06.182",
    lapTimeMs: 66182,
    sectors: { s1: "21.410", s2: "22.350", s3: "22.422" },
    carName: "Kestrel 667 GT2 Twin-Turbo",
    carClass: "S",
    carCpr: 895,
    topSpeedMph: 214.2,
    engineType: "Twin-Turbo V6",
    weather: "night",
    verified: true,
    txHash: "TC-LOG-7A89F3",
    date: "2026-08-25",
    isPlayer: false,
    ghostTelemetry: [
      { distPercent: 0, speedMph: 0, throttle: 1, gear: 1 },
      { distPercent: 25, speedMph: 145, throttle: 1, gear: 4 },
      { distPercent: 50, speedMph: 95, throttle: 0.6, gear: 3 },
      { distPercent: 75, speedMph: 180, throttle: 1, gear: 5 },
      { distPercent: 100, speedMph: 214, throttle: 1, gear: 6 }
    ]
  },
  {
    id: "rec-dt-2",
    rank: 2,
    username: "Nova Prime",
    avatar: "/avatars/02_axel.jpg",
    crewTag: "AVG",
    trackId: "downtown-sprint",
    trackName: "DOWNTOWN NEON SPRINT",
    lapTime: "1:07.045",
    lapTimeMs: 67045,
    sectors: { s1: "21.650", s2: "22.510", s3: "22.885" },
    carName: "Vettori Stradale V12",
    carClass: "S",
    carCpr: 880,
    topSpeedMph: 218.6,
    engineType: "N/A V12",
    weather: "dry",
    verified: true,
    txHash: "TC-LOG-91BC2F",
    date: "2026-08-24",
    isPlayer: false,
    ghostTelemetry: [
      { distPercent: 0, speedMph: 0, throttle: 1, gear: 1 },
      { distPercent: 25, speedMph: 142, throttle: 1, gear: 4 },
      { distPercent: 50, speedMph: 90, throttle: 0.5, gear: 3 },
      { distPercent: 75, speedMph: 184, throttle: 1, gear: 5 },
      { distPercent: 100, speedMph: 218, throttle: 1, gear: 6 }
    ]
  },
  {
    id: "rec-dt-3",
    rank: 3,
    username: "Akiro-9",
    avatar: "/avatars/03_kai.jpg",
    crewTag: "NOL",
    trackId: "downtown-sprint",
    trackName: "DOWNTOWN NEON SPRINT",
    lapTime: "1:07.890",
    lapTimeMs: 67890,
    sectors: { s1: "21.920", s2: "22.840", s3: "23.130" },
    carName: "Kyber Tachyon Hyperdrive",
    carClass: "S",
    carCpr: 910,
    topSpeedMph: 226.4,
    engineType: "Electric Quad-Motor Hyperdrive",
    weather: "dry",
    verified: true,
    txHash: "TC-LOG-43DA1C",
    date: "2026-08-23",
    isPlayer: false,
    ghostTelemetry: [
      { distPercent: 0, speedMph: 0, throttle: 1, gear: 1 },
      { distPercent: 25, speedMph: 158, throttle: 1, gear: 2 },
      { distPercent: 50, speedMph: 88, throttle: 0.5, gear: 1 },
      { distPercent: 75, speedMph: 195, throttle: 1, gear: 2 },
      { distPercent: 100, speedMph: 226, throttle: 1, gear: 2 }
    ]
  },
  {
    id: "rec-dt-4",
    rank: 4,
    username: "Logan Smith (You)",
    avatar: "/avatars/04_lume.jpg",
    crewTag: "AVG",
    trackId: "downtown-sprint",
    trackName: "DOWNTOWN NEON SPRINT",
    lapTime: "1:08.412",
    lapTimeMs: 68412,
    sectors: { s1: "22.110", s2: "23.010", s3: "23.292" },
    carName: "Kestrel 667 GT2 Twin-Turbo",
    carClass: "A",
    carCpr: 765,
    topSpeedMph: 211.8,
    engineType: "Twin-Turbo V6",
    weather: "dry",
    verified: true,
    txHash: "TC-LOG-9043EF",
    date: "2026-08-26",
    isPlayer: true,
    ghostTelemetry: [
      { distPercent: 0, speedMph: 0, throttle: 1, gear: 1 },
      { distPercent: 25, speedMph: 138, throttle: 1, gear: 4 },
      { distPercent: 50, speedMph: 92, throttle: 0.6, gear: 3 },
      { distPercent: 75, speedMph: 176, throttle: 1, gear: 5 },
      { distPercent: 100, speedMph: 211, throttle: 1, gear: 6 }
    ]
  },
  {
    id: "rec-dt-5",
    rank: 5,
    username: "Zero_Friction",
    avatar: "/avatars/05_razor.jpg",
    crewTag: "SDM",
    trackId: "downtown-sprint",
    trackName: "DOWNTOWN NEON SPRINT",
    lapTime: "1:09.115",
    lapTimeMs: 69115,
    sectors: { s1: "22.450", s2: "23.220", s3: "23.445" },
    carName: "Bruckner Cyber-9 Boxer Turbo",
    carClass: "A",
    carCpr: 778,
    topSpeedMph: 206.5,
    engineType: "Boxer-6 Twin-Turbo",
    weather: "night",
    verified: true,
    txHash: "TC-LOG-12BB98",
    date: "2026-08-22",
    isPlayer: false,
    ghostTelemetry: [
      { distPercent: 0, speedMph: 0, throttle: 1, gear: 1 },
      { distPercent: 25, speedMph: 136, throttle: 1, gear: 4 },
      { distPercent: 50, speedMph: 94, throttle: 0.6, gear: 3 },
      { distPercent: 75, speedMph: 172, throttle: 1, gear: 5 },
      { distPercent: 100, speedMph: 206, throttle: 1, gear: 6 }
    ]
  },
  {
    id: "rec-dt-6",
    rank: 6,
    username: "Drakon-01",
    avatar: "/avatars/06_zen.jpg",
    crewTag: "NOL",
    trackId: "downtown-sprint",
    trackName: "DOWNTOWN NEON SPRINT",
    lapTime: "1:09.840",
    lapTimeMs: 69840,
    sectors: { s1: "22.610", s2: "23.490", s3: "23.740" },
    carName: "Caliber Thor Supercharger",
    carClass: "S",
    carCpr: 840,
    topSpeedMph: 219.0,
    engineType: "Supercharged V8",
    weather: "dry",
    verified: true,
    txHash: "TC-LOG-33AA5E",
    date: "2026-08-21",
    isPlayer: false,
    ghostTelemetry: []
  },
  {
    id: "rec-dt-7",
    rank: 7,
    username: "Renjiro Takahashi",
    avatar: "/avatars/07_pixel.jpg",
    crewTag: "SDM",
    trackId: "downtown-sprint",
    trackName: "DOWNTOWN NEON SPRINT",
    lapTime: "1:10.420",
    lapTimeMs: 70420,
    sectors: { s1: "22.880", s2: "23.680", s3: "23.860" },
    carName: "Tetsuo Type-R 4-Rotor",
    carClass: "A",
    carCpr: 765,
    topSpeedMph: 202.8,
    engineType: "Quad-Rotor Rotary",
    weather: "rain",
    verified: true,
    txHash: "TC-LOG-89EE15",
    date: "2026-08-20",
    isPlayer: false,
    ghostTelemetry: []
  },

  // --- Grand Prix of Aetheris ---
  {
    id: "rec-gp-1",
    rank: 1,
    username: "A3-Quantum Synth",
    avatar: "/avatars/08_bricks.jpg",
    crewTag: "AVG",
    trackId: "aetheris-gp",
    trackName: "GRAND PRIX OF AETHERIS",
    lapTime: "1:24.490",
    lapTimeMs: 84490,
    sectors: { s1: "27.120", s2: "28.340", s3: "29.030" },
    carName: "Kyber Tachyon Hyperdrive",
    carClass: "S",
    carCpr: 940,
    topSpeedMph: 238.5,
    engineType: "Electric Quad-Motor Hyperdrive",
    weather: "dry",
    verified: true,
    txHash: "TC-LOG-FA7190",
    date: "2026-08-26",
    isPlayer: false,
    ghostTelemetry: []
  },
  {
    id: "rec-gp-2",
    rank: 2,
    username: "01 Nova",
    avatar: "/avatars/09_vex.jpg",
    crewTag: "SDM",
    trackId: "aetheris-gp",
    trackName: "GRAND PRIX OF AETHERIS",
    lapTime: "1:25.110",
    lapTimeMs: 85110,
    sectors: { s1: "27.350", s2: "28.520", s3: "29.240" },
    carName: "Echelon S7 Twin-Turbo",
    carClass: "S",
    carCpr: 910,
    topSpeedMph: 228.1,
    engineType: "Twin-Turbo V8",
    weather: "dry",
    verified: true,
    txHash: "TC-LOG-82BFA4",
    date: "2026-08-25",
    isPlayer: false,
    ghostTelemetry: []
  },
  {
    id: "rec-gp-3",
    rank: 3,
    username: "Logan Smith (You)",
    avatar: "/avatars/10_sol.jpg",
    crewTag: "AVG",
    trackId: "aetheris-gp",
    trackName: "GRAND PRIX OF AETHERIS",
    lapTime: "1:26.780",
    lapTimeMs: 86780,
    sectors: { s1: "27.910", s2: "29.110", s3: "29.760" },
    carName: "Kestrel 667 GT2 Twin-Turbo",
    carClass: "A",
    carCpr: 765,
    topSpeedMph: 216.4,
    engineType: "Twin-Turbo V6",
    weather: "dry",
    verified: true,
    txHash: "TC-LOG-9043EF",
    date: "2026-08-26",
    isPlayer: true,
    ghostTelemetry: []
  },

  // --- 1-Mile Timed Carbon Drag Strip ---
  {
    id: "rec-ds-1",
    rank: 1,
    username: "TITAN PROTO REAPER",
    avatar: "/avatars/11_mika.jpg",
    crewTag: "NOL",
    trackId: "drag-strip",
    trackName: "1-MILE TIMED CARBON STRIP",
    lapTime: "21.140s",
    lapTimeMs: 21140,
    sectors: { s1: "3.210 (60FT)", s2: "9.180 (1/4M)", s3: "14.850 (1/2M)" },
    carName: "Caliber Thor Supercharger",
    carClass: "S",
    carCpr: 940,
    topSpeedMph: 248.6,
    engineType: "Supercharged V8",
    weather: "dry",
    verified: true,
    txHash: "TC-LOG-55AA31",
    date: "2026-08-26",
    isPlayer: false,
    ghostTelemetry: []
  },
  {
    id: "rec-ds-2",
    rank: 2,
    username: "Akiro-9",
    avatar: "/avatars/12_diesel.jpg",
    crewTag: "NOL",
    trackId: "drag-strip",
    trackName: "1-MILE TIMED CARBON STRIP",
    lapTime: "21.650s",
    lapTimeMs: 21650,
    sectors: { s1: "2.980 (60FT)", s2: "9.320 (1/4M)", s3: "15.110 (1/2M)" },
    carName: "Kyber Tachyon Hyperdrive",
    carClass: "S",
    carCpr: 890,
    topSpeedMph: 254.2,
    engineType: "Electric Quad-Motor Hyperdrive",
    weather: "dry",
    verified: true,
    txHash: "TC-LOG-CC2199",
    date: "2026-08-25",
    isPlayer: false,
    ghostTelemetry: []
  },
  {
    id: "rec-ds-3",
    rank: 3,
    username: "Logan Smith (You)",
    avatar: "/avatars/13_yu.jpg",
    crewTag: "AVG",
    trackId: "drag-strip",
    trackName: "1-MILE TIMED CARBON STRIP",
    lapTime: "22.420s",
    lapTimeMs: 22420,
    sectors: { s1: "3.450 (60FT)", s2: "9.840 (1/4M)", s3: "15.890 (1/2M)" },
    carName: "Kestrel 667 GT2 Twin-Turbo",
    carClass: "A",
    carCpr: 765,
    topSpeedMph: 232.8,
    engineType: "Twin-Turbo V6",
    weather: "dry",
    verified: true,
    txHash: "TC-LOG-9043EF",
    date: "2026-08-26",
    isPlayer: true,
    ghostTelemetry: []
  },

  // --- Highway-9 Traction Trial ---
  {
    id: "rec-hw-1",
    rank: 1,
    username: "Nova Prime",
    avatar: "/avatars/14_ghost.jpg",
    crewTag: "AVG",
    trackId: "highway-9",
    trackName: "HIGHWAY-9 TRACTION TRIAL",
    lapTime: "1:48.320",
    lapTimeMs: 108320,
    sectors: { s1: "35.410", s2: "36.220", s3: "36.690" },
    carName: "Vettori Stradale V12",
    carClass: "S",
    carCpr: 880,
    topSpeedMph: 242.0,
    engineType: "N/A V12",
    weather: "night",
    verified: true,
    txHash: "TC-LOG-BB7891",
    date: "2026-08-24",
    isPlayer: false,
    ghostTelemetry: []
  },
  {
    id: "rec-hw-2",
    rank: 2,
    username: "Logan Smith (You)",
    avatar: "/avatars/15_kora.jpg",
    crewTag: "AVG",
    trackId: "highway-9",
    trackName: "HIGHWAY-9 TRACTION TRIAL",
    lapTime: "1:50.940",
    lapTimeMs: 110940,
    sectors: { s1: "36.180", s2: "37.210", s3: "37.550" },
    carName: "Kestrel 667 GT2 Twin-Turbo",
    carClass: "A",
    carCpr: 765,
    topSpeedMph: 231.5,
    engineType: "Twin-Turbo V6",
    weather: "night",
    verified: true,
    txHash: "TC-LOG-9043EF",
    date: "2026-08-26",
    isPlayer: true,
    ghostTelemetry: []
  },

  // --- Midnight Mountain Pass ---
  {
    id: "rec-mp-1",
    rank: 1,
    username: "Renjiro Takahashi",
    avatar: "/avatars/16_jinx.jpg",
    crewTag: "SDM",
    trackId: "mountain-pass",
    trackName: "MIDNIGHT MOUNTAIN PASS",
    lapTime: "1:32.610",
    lapTimeMs: 92610,
    sectors: { s1: "29.810", s2: "31.200", s3: "31.600" },
    carName: "Tetsuo Type-R 4-Rotor",
    carClass: "A",
    carCpr: 765,
    topSpeedMph: 194.2,
    engineType: "Quad-Rotor Rotary",
    weather: "night",
    verified: true,
    txHash: "TC-LOG-11CC47",
    date: "2026-08-25",
    isPlayer: false,
    ghostTelemetry: []
  },
  {
    id: "rec-mp-2",
    rank: 2,
    username: "01 Nova",
    avatar: "/avatars/17_titan.jpg",
    crewTag: "SDM",
    trackId: "mountain-pass",
    trackName: "MIDNIGHT MOUNTAIN PASS",
    lapTime: "1:33.450",
    lapTimeMs: 93450,
    sectors: { s1: "30.120", s2: "31.480", s3: "31.850" },
    carName: "Bruckner Cyber-9 Boxer Turbo",
    carClass: "A",
    carCpr: 778,
    topSpeedMph: 198.0,
    engineType: "Boxer-6 Twin-Turbo",
    weather: "rain",
    verified: true,
    txHash: "TC-LOG-89EE24",
    date: "2026-08-24",
    isPlayer: false,
    ghostTelemetry: []
  },
  {
    id: "rec-mp-3",
    rank: 3,
    username: "Logan Smith (You)",
    avatar: "/avatars/18_sage.jpg",
    crewTag: "AVG",
    trackId: "mountain-pass",
    trackName: "MIDNIGHT MOUNTAIN PASS",
    lapTime: "1:34.820",
    lapTimeMs: 94820,
    sectors: { s1: "30.650", s2: "31.940", s3: "32.230" },
    carName: "Kestrel 667 GT2 Twin-Turbo",
    carClass: "A",
    carCpr: 765,
    topSpeedMph: 192.4,
    engineType: "Twin-Turbo V6",
    weather: "night",
    verified: true,
    txHash: "TC-LOG-9043EF",
    date: "2026-08-26",
    isPlayer: true,
    ghostTelemetry: []
  }
];
