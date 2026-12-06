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
  { id: "drive", title: "Drive", description: "Race, improve lap times, and complete missions." },
  { id: "garage", title: "Garage", description: "Manage your cars, parts, and custom builds." },
  { id: "market", title: "Showroom & Trading", description: "Browse vehicles and trade using earned in-game credits." },
  { id: "identity", title: "Community", description: "Connect with crews, friends, and your driver profile." }
];

export const SITE_PAGES: SitePageMeta[] = [
  { id: "home", title: "Command Center", shortLabel: "Home", description: "Your starting point for driving, garage access, missions, and featured vehicles.", category: "drive", relatedTabs: ["race", "garage", "story"] },
  { id: "race", title: "Race & Track", shortLabel: "Race", description: "Choose a circuit, launch a driving session, and review your race telemetry.", category: "drive", parentTab: "home", relatedTabs: ["competitive", "garage", "story"] },
  { id: "competitive", title: "Records & Rankings", shortLabel: "Rankings", description: "Compare lap records, personal bests, and crew standings.", category: "drive", parentTab: "race", relatedTabs: ["race", "crews", "story"] },
  { id: "story", title: "Missions", shortLabel: "Missions", description: "Complete driving and workshop objectives to earn in-game progression rewards.", category: "drive", parentTab: "home", relatedTabs: ["race", "garage", "competitive"] },
  { id: "garage", title: "Vehicle Garage", shortLabel: "Garage", description: "Select a vehicle and customize its performance, appearance, and setup.", category: "garage", parentTab: "home", relatedTabs: ["workshop", "race", "collection"] },
  { id: "workshop", title: "Mechanic Pack Store", shortLabel: "Mechanic", description: "Browse and purchase vehicle packs and performance part packs.", category: "garage", parentTab: "garage", relatedTabs: ["inventory", "garage", "marketplace"] },
  { id: "inventory", title: "My Inventory", shortLabel: "Inventory", description: "Manage owned parts and vehicles, equip upgrades, and prepare your builds.", category: "garage", parentTab: "workshop", relatedTabs: ["workshop", "garage", "collection"] },
  { id: "collection", title: "Vehicle Collection", shortLabel: "Collection", description: "Browse the vehicle registry and inspect available models.", category: "garage", parentTab: "home", relatedTabs: ["garage", "marketplace", "contracts"] },
  { id: "details", title: "Vehicle Details", shortLabel: "Vehicle Specs", description: "Review vehicle specifications, performance, and ownership details.", category: "garage", parentTab: "collection", relatedTabs: ["garage", "collection", "race"] },
  { id: "contracts", title: "Vehicle Showroom", shortLabel: "Showroom", description: "Explore manufacturer vehicles and available in-game unlocks.", category: "market", parentTab: "home", relatedTabs: ["marketplace", "collection", "garage"] },
  { id: "packs", title: "Parts & Supply", shortLabel: "Parts Supply", description: "Browse progression-based parts and vehicle supplies.", category: "market", parentTab: "contracts", relatedTabs: ["contracts", "workshop", "garage"] },
  { id: "marketplace", title: "Pack Store", shortLabel: "Marketplace", description: "Purchase car packs and performance part packs, then manage rewards in your separate inventory.", category: "market", parentTab: "home", relatedTabs: ["packs", "workshop", "garage"] },
  { id: "crews", title: "Crews & Friends", shortLabel: "Crews", description: "Create or join a crew, manage invitations, and connect with other drivers.", category: "identity", parentTab: "home", relatedTabs: ["competitive", "profile", "story"] },
  { id: "profile", title: "Driver Profile", shortLabel: "Profile", description: "View your driver level, progress, achievements, and personal statistics.", category: "identity", parentTab: "home", relatedTabs: ["pilot-locker", "crews", "garage"] },
  { id: "pilot-locker", title: "Driver Locker", shortLabel: "Driver Locker", description: "Browse driver portraits and progression unlocks.", category: "identity", parentTab: "profile", relatedTabs: ["profile", "crews", "home"] },
  { id: "notifications", title: "Notifications", shortLabel: "Alerts", description: "Review crew activity, race updates, and system notices.", category: "identity", parentTab: "home", relatedTabs: ["story", "crews", "profile"] }
];

export function normalizeTabId(tabId: string): string {
  if (tabId === "track") return "race";
  if (tabId === "parts") return "inventory";
  if (tabId === "trading") return "marketplace";
  return tabId;
}

export function getPageMeta(tabId: string): SitePageMeta {
  const normalized = normalizeTabId(tabId);
  return SITE_PAGES.find((p) => p.id === normalized) || SITE_PAGES[0];
}
