export type NavCategoryId = "drive" | "garage" | "market" | "identity";

export interface SitePageMeta {
  id: string;
  title: string;
  shortLabel: string;
  description: string;
  category: NavCategoryId;
  parentTab?: string;
  relatedTabs: string[];
}

export const NAV_CATEGORIES: Array<{
  id: NavCategoryId;
  title: string;
  description: string;
}> = [
  {
    id: "drive",
    title: "Drive & Compete",
    description: "Launch races, missions, and competitive time trials."
  },
  {
    id: "garage",
    title: "Garage & Engineering",
    description: "Tune vehicles, forge 3D parts, and inspect the 45-car registry."
  },
  {
    id: "market",
    title: "Showroom & Economy",
    description: "Buy manufacturer-direct cars/packs, trade P2P, and manage balances."
  },
  {
    id: "identity",
    title: "Crews & Identity",
    description: "Manage racing crews, pilot profiles, unlocked avatars, and alerts."
  }
];

export const SITE_PAGES: SitePageMeta[] = [
  {
    id: "home",
    title: "Showroom & Command Hub",
    shortLabel: "Home",
    description: "Featured 3D supercar stage, daily directives, manufacturer roster, and Genesis showcase.",
    category: "drive",
    relatedTabs: ["race", "garage", "contracts", "story"]
  },
  {
    id: "race",
    title: "Track & Race Simulator",
    shortLabel: "Race Track",
    description: "3D Grand Prix circuits, top-down drift tracks, 1-mile drag strip, and Live Telemetry stream.",
    category: "drive",
    parentTab: "home",
    relatedTabs: ["competitive", "garage", "story"]
  },
  {
    id: "competitive",
    title: "Competitive Leaderboards & Sprints",
    shortLabel: "Leaderboards",
    description: "Track world record lap times, crew RP rankings, and timed sprint tournaments.",
    category: "drive",
    parentTab: "race",
    relatedTabs: ["race", "crews", "story"]
  },
  {
    id: "story",
    title: "Neo-Shinjuku Operations & Missions",
    shortLabel: "Missions",
    description: "Interactive district sector map, 7-day weekly objectives, and fuel-for-credits heats.",
    category: "drive",
    parentTab: "home",
    relatedTabs: ["race", "competitive", "wallet"]
  },
  {
    id: "garage",
    title: "3D Tuning Garage",
    shortLabel: "Garage",
    description: "Swap 3D performance parts, works specs, body kits, paint, and live radar telemetry.",
    category: "garage",
    parentTab: "home",
    relatedTabs: ["workshop", "race", "collection"]
  },
  {
    id: "workshop",
    title: "Parts & Vehicle Inventory",
    shortLabel: "Inventory",
    description: "Browse owned parts by category with rarity borders, review owned cars, and jump to Part & Car Packs.",
    category: "garage",
    parentTab: "garage",
    relatedTabs: ["garage", "packs", "marketplace"]
  },
  {
    id: "collection",
    title: "Genesis 3D Vehicle Registry",
    shortLabel: "Collection",
    description: "Search and orbit all 45 Genesis vehicles across 12 exotic manufacturers.",
    category: "garage",
    parentTab: "home",
    relatedTabs: ["garage", "marketplace", "contracts"]
  },
  {
    id: "details",
    title: "Vehicle Dossier & Provenance",
    shortLabel: "Vehicle Specs",
    description: "Inspect full 3D vehicle specs, performance breakdowns, and ownership history.",
    category: "garage",
    parentTab: "collection",
    relatedTabs: ["garage", "collection", "race"]
  },
  {
    id: "contracts",
    title: "Manufacturer Showroom & Packs",
    shortLabel: "Showroom",
    description: "Step-by-step manufacturer-direct vehicle orders and sealed works part packs.",
    category: "market",
    parentTab: "home",
    relatedTabs: ["packs", "marketplace", "wallet"]
  },
  {
    id: "packs",
    title: "Supply Packs & Crates",
    shortLabel: "Supply Packs",
    description: "Open sealed car and specialized hardware packs using Crystals, Credits, or Card.",
    category: "market",
    parentTab: "contracts",
    relatedTabs: ["contracts", "workshop", "garage"]
  },
  {
    id: "marketplace",
    title: "Player Trading Hub",
    shortLabel: "Trading",
    description: "Exchange CR, Crystals, and FUEL currencies, trade or buy 3D Genesis vehicles, and trade performance parts.",
    category: "market",
    parentTab: "home",
    relatedTabs: ["contracts", "collection", "wallet"]
  },
  {
    id: "wallet",
    title: "Crystal Economy & Vault",
    shortLabel: "Wallet",
    description: "Manage Pilot Telemetry Vault credentials, buy or swap currencies, set active track car, and view logs.",
    category: "market",
    parentTab: "home",
    relatedTabs: ["contracts", "marketplace", "story"]
  },
  {
    id: "crews",
    title: "Racing Crews & Social Alliances",
    shortLabel: "Crews",
    description: "Create or join racing factions, manage crew invites, friends, and territory control.",
    category: "identity",
    parentTab: "home",
    relatedTabs: ["competitive", "profile", "story"]
  },
  {
    id: "profile",
    title: "Pilot Profile & Telemetry Stats",
    shortLabel: "Profile",
    description: "Track XP rank, 30-day race heatmap, 7-day win rate, and achievement unlocks.",
    category: "identity",
    parentTab: "home",
    relatedTabs: ["pilot-locker", "crews", "garage"]
  },
  {
    id: "pilot-locker",
    title: "50-Pilot Identity Locker",
    shortLabel: "Pilot Locker",
    description: "Browse all 50 cyber-racing pilot portraits and unlock requirements.",
    category: "identity",
    parentTab: "profile",
    relatedTabs: ["profile", "crews", "home"]
  },
  {
    id: "notifications",
    title: "Telemetry & Race Notifications",
    shortLabel: "Notifications",
    description: "Recent race payouts, pack deliveries, crew alerts, and system updates.",
    category: "identity",
    parentTab: "home",
    relatedTabs: ["story", "wallet", "crews"]
  }
];

export function normalizeTabId(tabId: string): string {
  if (tabId === "track") return "race";
  if (tabId === "parts" || tabId === "inventory") return "workshop";
  if (tabId === "trading") return "marketplace";
  return tabId;
}

export function getPageMeta(tabId: string): SitePageMeta {
  const normalized = normalizeTabId(tabId);
  return SITE_PAGES.find((p) => p.id === normalized) || SITE_PAGES[0];
}
