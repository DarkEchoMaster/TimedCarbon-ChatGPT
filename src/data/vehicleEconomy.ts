/**
 * Timed Carbon vehicle economy balancing.
 *
 * CPR is based on measurable performance, while purchase value also includes
 * a modest rarity premium. Credits and Crystals use the existing 100:1 rate.
 */

export type VehicleEconomyDiscipline = "gt" | "jdm" | "hyper" | "muscle" | "classic";
export type VehicleEconomyRarity = "Standard" | "Rare" | "Epic" | "Legendary";
export type VehicleEconomyClass = "S" | "A" | "B" | "C";

/** Shared garage upgrade economy. Prices are cumulative tier values; players pay only the difference. */
export const UPGRADE_TIER_COSTS: Record<"Stock" | "Street" | "Sport" | "Race" | "Exotic", number> = {
  Stock: 0, Street: 400, Sport: 1000, Race: 2200, Exotic: 4000
};

export function getUpgradeCost(nextLevel: string, currentLevel: string = "Stock"): number {
  const next = UPGRADE_TIER_COSTS[nextLevel as keyof typeof UPGRADE_TIER_COSTS] ?? 0;
  const current = UPGRADE_TIER_COSTS[currentLevel as keyof typeof UPGRADE_TIER_COSTS] ?? 0;
  return Math.max(0, next - current);
}

export interface VehicleEconomyProfile {
  baseCPR: number;
  vehicleClass: VehicleEconomyClass;
  priceCr: number;
  priceCrystals: number;
  performanceScore: number;
}

const clamp = (value: number, min: number, max: number) =>
  Math.max(min, Math.min(max, value));

const roundTo = (value: number, step: number) =>
  Math.round(value / step) * step;

const DISCIPLINE_RATINGS: Record<VehicleEconomyDiscipline, { acceleration: number; handling: number; speedOffset: number }> = {
  gt: { acceleration: 8, handling: 8, speedOffset: 10 },
  jdm: { acceleration: 7.5, handling: 9, speedOffset: 2 },
  hyper: { acceleration: 9.5, handling: 8.5, speedOffset: 18 },
  muscle: { acceleration: 9, handling: 6.5, speedOffset: -6 },
  classic: { acceleration: 6.5, handling: 7.5, speedOffset: -8 }
};

export function inferVehicleDiscipline(manufacturer = "", model = ""): VehicleEconomyDiscipline {
  const identity = `${manufacturer} ${model}`.toLowerCase();
  if (/kyber|echelon|acheron|celeris|tachyon|hyper|stealth|v10 atelier/.test(identity)) return "hyper";
  if (/tetsuo|kaze|hoshino|nissan|skyline|gt-r|jdm|ronin|kaijin/.test(identity)) return "jdm";
  if (/caliber|hellion|truck|baja|srt|thunderbolt|drag|muscle/.test(identity)) return "muscle";
  if (/mercer|bramwell|pacifica|heritage|speedster|classic/.test(identity)) return "classic";
  return "gt";
}

export function estimateVehicleTopSpeedMph(
  horsepower: number,
  discipline: VehicleEconomyDiscipline = "gt"
): number {
  const baseline = 154 + Math.sqrt(Math.max(250, horsepower || 0)) * 2.15;
  return Math.round(clamp(baseline + DISCIPLINE_RATINGS[discipline].speedOffset, 170, 310));
}

export function getVehicleClassForCPR(cpr: number): VehicleEconomyClass {
  // Manufacturer class is assigned from BASE CPR, before installed upgrades.
  return cpr >= 900 ? "S" : cpr >= 800 ? "A" : cpr >= 700 ? "B" : "C";
}

export function getVehicleClassRange(vehicleClass: VehicleEconomyClass): string {
  const ranges: Record<VehicleEconomyClass, string> = {
    C: "< 700",
    B: "700–799",
    A: "800–899",
    S: "900+"
  };
  return ranges[vehicleClass];
}

export function calculateVehicleEconomyProfile(input: {
  horsepower: number;
  topSpeedMph: number;
  acceleration?: number;
  handling?: number;
  rarity?: VehicleEconomyRarity;
  discipline?: VehicleEconomyDiscipline;
}): VehicleEconomyProfile {
  const discipline = input.discipline || "gt";
  const disciplineRatings = DISCIPLINE_RATINGS[discipline];
  const acceleration = input.acceleration ?? disciplineRatings.acceleration;
  const handling = input.handling ?? disciplineRatings.handling;

  const horsepowerScore = clamp(((input.horsepower || 0) - 350) / 1650, 0, 1);
  const topSpeedScore = clamp(((input.topSpeedMph || 0) - 170) / 130, 0, 1);
  const accelerationScore = clamp((acceleration - 5) / 5, 0, 1);
  const handlingScore = clamp((handling - 5) / 5, 0, 1);

  const performanceScore =
    horsepowerScore * 0.36 +
    topSpeedScore * 0.28 +
    accelerationScore * 0.18 +
    handlingScore * 0.18;

  // CPR is a performance rating; rarity affects market value, not the car's speed.
  const baseCPR = Math.round(540 + performanceScore * 300);
  const vehicleClass = getVehicleClassForCPR(baseCPR);

  const rarityMultiplier: Record<VehicleEconomyRarity, number> = {
    Standard: 0.92,
    Rare: 1,
    Epic: 1.08,
    Legendary: 1.16
  };
  const rarity = input.rarity || "Rare";
  // Keep the full vehicle ladder inside a readable 10,000–1,200,000 CR range.
  // The curved scale makes entry cars attainable while reserving multi-million
  // prices for the very highest-performance factory flagships.
  const economyIndex = Math.pow(clamp((performanceScore - 0.25) / 0.5, 0, 1), 2);
  const priceCr = roundTo((10000 + economyIndex * 1190000) * rarityMultiplier[rarity], 5000);
  const priceCrystals = roundTo(priceCr / 100, 5);

  return { baseCPR, vehicleClass, priceCr, priceCrystals, performanceScore };
}
