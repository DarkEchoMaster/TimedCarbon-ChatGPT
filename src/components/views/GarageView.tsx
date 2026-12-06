/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo, useEffect, useRef } from "react";
import { useGame } from "../../context/GameContext";
import GarageDriveSpot, { DriveMode } from "../GarageDriveSpot";
import Vehicle3DViewer from "../track/Vehicle3DViewer";
import Part3DViewer from "../track/Part3DViewer";
import Part3DThumbnail from "../track/Part3DThumbnail";
import VehiclePerformanceRadar from "../garage/VehiclePerformanceRadar";
import CollapsibleSection from "../ui/CollapsibleSection";
import { getSpecializedPartsForVehicle } from "../../data/partsData";
import { getManufacturerBodyCatalog } from "../../data/manufacturerBodyParts";
import {
  PAINT_COLORS,
  PAINT_FINISHES,
  UNDERGLOW_OPTIONS,
  TINT_OPTIONS,
  MIRROR_OPTIONS,
  WINDSHIELD_DECALS,
  WINDOW_DECALS,
  BODY_DECALS,
  DOOR_DECALS,
  DECAL_PATTERNS,
  DECAL_INK_COLORS,
  DECAL_PRESET_DESIGNS,
  RIM_STYLES,
  OUTER_RIM_COLORS,
  TIRE_STYLES,
  TIRE_COMPOUNDS,
  TIRE_PROFILES,
  TIRE_WIDTHS,
  TIRE_SMOKE_COLORS,
  CALIPER_COLORS,
  HEADLIGHT_TINTS,
  TAILLIGHT_OPTIONS,
  ROOF_OPTIONS,
  ROOF_FRONT_OPTIONS,
  ROOF_REAR_OPTIONS,
  TRUNK_OPTIONS,
  ANTENNA_OPTIONS,
  REAR_LOUVERS_OPTIONS,
  ROLL_CAGE_OPTIONS,
  TOW_HOOK_OPTIONS,
  FENDER_VENTS_OPTIONS,
  PLATE_STYLE_OPTIONS,
  CANARDS_OPTIONS,
  SPLITTER_RODS_OPTIONS,
  HEADLIGHT_STYLE_OPTIONS,
  BRAKE_ROTOR_STYLES,
  WHEEL_HUB_STYLES,
  INTERIOR_TRIM_OPTIONS,
  UPGRADE_LEVELS,
  calculateVehiclePerformanceMetrics
} from "../../data/genesisData";
import DragDropDecalEditor from "../garage/DragDropDecalEditor";
import {
  Wrench,
  Palette,
  Sparkles,
  Flame,
  ShieldCheck,
  Compass,
  Database,
  BookmarkCheck,
  Plus,
  Trash2,
  Copy,
  Check,
  Disc,
  Activity,
  Camera,
  Sun,
  Zap,
  Car,
  Box,
  Package,
  Gem,
  Coins,
  Layers,
  SlidersHorizontal,
  RotateCcw,
  Type,
  ChevronLeft,
  ChevronRight,
  Gauge,
  ArrowLeft,
  Search
} from "lucide-react";
import Vehicle3DThumbnail from "../track/Vehicle3DThumbnail";
import { VehicleCosmetics, VehicleParts } from "../../types";
import { getVehicleClassForCPR, getVehicleClassRange } from "../../data/vehicleEconomy";

export interface SavedCarDesign {
  id: string;
  name: string;
  savedAt: string;
  carModel: string;
  manufacturer: string;
  totalCPR: number;
  cosmetics: VehicleCosmetics;
  parts: VehicleParts;
  notes?: string;
}

const DEFAULT_SAVED_BUILDS: SavedCarDesign[] = [
  {
    id: "preset-cyber-redline",
    name: "CYBER DEMON REDLINE",
    savedAt: "2026-08-25 14:30",
    carModel: "Corso Stradale",
    manufacturer: "Vettori",
    totalCPR: 890,
    cosmetics: {
      paintColor: "#dc2626",
      paintFinish: "metallic",
      underglow: "#ef4444",
      spoiler: "GT Wing",
      exhaust: "Titanium Flame Tip",
      hood: "Vented Carbon",
      bumperFront: "Carbon Splitter",
      bumperRear: "LED Diffuser",
      sideSkirts: "Carbon Blade Extension",
      mirrors: "Carbon GT",
      tint: "Limo Black 5%",
      windshieldDecal: "TIMED CARBON",
      windowDecals: "TEAM RACING",
      bodyDecals: "Timed Carbon Livery",
      doorDecal: "#01 KESTREL",
      rimStyle: "Forged 5-Spoke",
      outerRimColor: "#ef4444",
      tireStyle: "Red Line",
      caliperColor: "#ef4444",
      headlights: "Demon Red",
      taillights: "Smoked Blackout",
      roof: "Carbon Roof",
      roofFront: "Carbon Gurney Strip",
      roofRear: "Vortex Generators",
      trunk: "Carbon Trunk Lid",
      antenna: "Sharkfin",
      fenderVents: "GT3 Carbon Louvers",
      towHook: "Red Billet Race Ring",
      rollCage: "FIA Full Carbon Cage"
    },
    parts: {
      engine: "Exotic",
      transmission: "Race",
      suspension: "Race",
      camshaft: "Race",
      pistons: "Exotic",
      valves: "Sport",
      displacement: "Exotic",
      engineManifold: "Race",
      ignition: "Race",
      oil: "Exotic",
      fuelSystem: "Race",
      airFilter: "Exotic",
      intercooler: "Race",
      radiator: "Race",
      forcedInduction: "Twin Turbo",
      forcedInductionLevel: "Exotic",
      clutch: "Race",
      differential: "Sport",
      driveshaft: "Exotic",
      driveline: "Race",
      strutBars: "Race",
      swayBars: "Sport",
      chassisBracing: "Race",
      brakePads: "Exotic",
      brakeRotors: "Exotic",
      masterCylinder: "Race"
    },
    notes: "High-downforce track monster tuned for maximum top speed sprints and heavy red underglow."
  },
  {
    id: "preset-neon-violet",
    name: "NEON AETHERIS DRIFT",
    savedAt: "2026-08-25 12:15",
    carModel: "S7 Twin-Turbo",
    manufacturer: "Echelon",
    totalCPR: 865,
    cosmetics: {
      paintColor: "#9333ea",
      paintFinish: "chameleon",
      underglow: "#9d00ff",
      spoiler: "Hyper TimeAttack",
      exhaust: "Quad Carbon Fiber",
      hood: "Double Scoop",
      bumperFront: "Carbon Canards",
      bumperRear: "GT Spec Diffuser",
      sideSkirts: "Aero Side Skirts",
      mirrors: "DTM Carbon Stalk",
      tint: "Purple Tint",
      windshieldDecal: "GENESIS GP",
      windowDecals: "TIMED CARBON",
      bodyDecals: "Side Stripes",
      doorDecal: "DRIFT KING",
      rimStyle: "Cyber Turbine",
      outerRimColor: "#a855f7",
      tireStyle: "Nitro Blue",
      caliperColor: "#a855f7",
      headlights: "Violet LED",
      taillights: "Neon Cyber Pulse",
      roof: "Panoramic Glass",
      roofFront: "None",
      roofRear: "Vortex Generators",
      trunk: "Ducktail Molding",
      antenna: "Stubby Carbon",
      rearLouvers: "Forged Carbon Louvers",
      towHook: "Neon Cyan Anodized"
    },
    parts: {
      engine: "Race",
      transmission: "Exotic",
      suspension: "Exotic",
      camshaft: "Race",
      pistons: "Race",
      valves: "Race",
      displacement: "Sport",
      engineManifold: "Exotic",
      ignition: "Race",
      oil: "Race",
      fuelSystem: "Exotic",
      airFilter: "Race",
      intercooler: "Race",
      radiator: "Sport",
      forcedInduction: "Single Turbo",
      forcedInductionLevel: "Race",
      clutch: "Exotic",
      differential: "Exotic",
      driveshaft: "Race",
      driveline: "Exotic",
      strutBars: "Exotic",
      swayBars: "Exotic",
      chassisBracing: "Exotic",
      brakePads: "Race",
      brakeRotors: "Race",
      masterCylinder: "Sport"
    },
    notes: "Balanced weight distribution and stiffened sway bars for ultra-responsive cornering drift arcs."
  },
  {
    id: "preset-ice-phantom",
    name: "ICE BLUE GHOST SPEC",
    savedAt: "2026-08-24 19:40",
    carModel: "Corso V12",
    manufacturer: "Vettori",
    totalCPR: 915,
    cosmetics: {
      paintColor: "#0284c7",
      paintFinish: "matte",
      underglow: "#00f0ff",
      spoiler: "Carbon Blade",
      exhaust: "Center Dual Oval",
      hood: "Glass Engine Window",
      bumperFront: "Track Aero Bumper",
      bumperRear: "LED Diffuser",
      sideSkirts: "Widebody Extension",
      mirrors: "Aero Blade",
      tint: "Midnight Blue",
      windshieldDecal: "TIMED CARBON",
      windowDecals: "NITROUS SYSTEM",
      bodyDecals: "Tribal Camo",
      doorDecal: "VIP CLUB",
      rimStyle: "Volk TE37",
      outerRimColor: "#00f0ff",
      tireStyle: "White Lettering",
      caliperColor: "#38bdf8",
      headlights: "Electric Blue",
      taillights: "Clear Euro LED",
      roof: "Twin-Vented GT3 Roof",
      roofFront: "None",
      roofRear: "Center Dorsal Fin",
      trunk: "Carbon Trunk Lid",
      antenna: "Sharkfin",
      fenderVents: "Nismo Twin Extractors",
      rollCage: "Chromoly Neon X-Brace"
    },
    parts: {
      engine: "Exotic",
      transmission: "Exotic",
      suspension: "Race",
      camshaft: "Exotic",
      pistons: "Exotic",
      valves: "Exotic",
      displacement: "Exotic",
      engineManifold: "Exotic",
      ignition: "Exotic",
      oil: "Exotic",
      fuelSystem: "Exotic",
      airFilter: "Exotic",
      intercooler: "Exotic",
      radiator: "Exotic",
      forcedInduction: "Supercharger",
      forcedInductionLevel: "Exotic",
      clutch: "Exotic",
      differential: "Race",
      driveshaft: "Exotic",
      driveline: "Exotic",
      strutBars: "Exotic",
      swayBars: "Race",
      chassisBracing: "Exotic",
      brakePads: "Exotic",
      brakeRotors: "Exotic",
      masterCylinder: "Exotic"
    },
    notes: "Peak hypercar performance package with frozen matte ice coat and supercharged blower."
  }
];

type TopCategoryId =
  | "performance"
  | "body_aero"
  | "wheels_tires"
  | "exterior_trim"
  | "paint_lights"
  | "decals_livery"
  | "exhaust"
  | "saved_designs"
  | "drive";

function HorizontalScrollRow({
  children,
  className = "",
  ariaLabel = "Scrollable editor strip"
}: {
  children: React.ReactNode;
  className?: string;
  ariaLabel?: string;
}) {
  const scrollRef = useRef<HTMLDivElement>(null);

  const nudge = (dir: -1 | 1) => {
    scrollRef.current?.scrollBy({ left: dir * 320, behavior: "smooth" });
  };

  return (
    <div className={`relative flex items-center gap-1.5 ${className}`}>
      <button
        type="button"
        onClick={() => nudge(-1)}
        aria-label={`Scroll ${ariaLabel} left`}
        className="hidden sm:flex w-8 h-8 rounded-lg bg-black/70 hover:bg-white/10 border border-white/15 text-slate-300 hover:text-white items-center justify-center shrink-0 transition-colors cursor-pointer"
      >
        <ChevronLeft className="w-4 h-4" />
      </button>

      <div
        ref={scrollRef}
        role="region"
        aria-label={ariaLabel}
        className="flex-1 flex items-stretch gap-2.5 overflow-x-auto pb-1.5 snap-x"
      >
        {children}
      </div>

      <button
        type="button"
        onClick={() => nudge(1)}
        aria-label={`Scroll ${ariaLabel} right`}
        className="hidden sm:flex w-8 h-8 rounded-lg bg-black/70 hover:bg-white/10 border border-white/15 text-slate-300 hover:text-white items-center justify-center shrink-0 transition-colors cursor-pointer"
      >
        <ChevronRight className="w-4 h-4" />
      </button>
    </div>
  );
}

export default function GarageView() {
  const {
    vehicles,
    playerProfile,
    installPart,
    updateCosmetics,
    setActiveTab,
    selectedVehicleId,
    setSelectedVehicleId,
    unlockedSpecializedParts,
    equipSpecializedPart,
    removeSpecializedPart
  } = useGame();

  const myOwnedCars = useMemo(() => {
    return vehicles.filter((v) => v.owner === "Player");
  }, [vehicles]);

  const [garageMode, setGarageMode] = useState<"select" | "editor">("select");
  const [fleetSearch, setFleetSearch] = useState("");
  const [fleetClassFilter, setFleetClassFilter] = useState("All");
  const [fleetSort, setFleetSort] = useState<"cpr-desc" | "topspeed-desc" | "handling-desc" | "token-asc" | "name-asc">("cpr-desc");

  const [activeCarId, setActiveCarId] = useState(() => {
    if (selectedVehicleId && myOwnedCars.some((c) => c.id === selectedVehicleId)) {
      return selectedVehicleId;
    }
    return myOwnedCars[0]?.id || "";
  });

  useEffect(() => {
    if (selectedVehicleId && myOwnedCars.some((c) => c.id === selectedVehicleId) && selectedVehicleId !== activeCarId) {
      setActiveCarId(selectedVehicleId);
    }
  }, [selectedVehicleId, myOwnedCars, activeCarId]);

  const ownedClasses = useMemo(() => {
    return Array.from(new Set(myOwnedCars.map((c) => c.class).filter(Boolean)));
  }, [myOwnedCars]);

  const fleetMetricsById = useMemo(() => {
    const map = new Map<string, ReturnType<typeof calculateVehiclePerformanceMetrics>>();
    for (const car of myOwnedCars) {
      map.set(car.id, calculateVehiclePerformanceMetrics(car));
    }
    return map;
  }, [myOwnedCars]);

  const filteredFleet = useMemo(() => {
    const q = fleetSearch.trim().toLowerCase();
    let list = [...myOwnedCars];
    if (q) {
      list = list.filter(
        (v) =>
          v.manufacturer.toLowerCase().includes(q) ||
          v.model.toLowerCase().includes(q) ||
          String(v.tokenId).includes(q)
      );
    }
    if (fleetClassFilter !== "All") {
      list = list.filter((v) => v.class === fleetClassFilter);
    }
    list.sort((a, b) => {
      if (fleetSort === "cpr-desc") return b.totalCPR - a.totalCPR;
      if (fleetSort === "topspeed-desc") {
        const mb = fleetMetricsById.get(b.id)?.estimatedTopSpeedMph ?? 0;
        const ma = fleetMetricsById.get(a.id)?.estimatedTopSpeedMph ?? 0;
        return mb - ma;
      }
      if (fleetSort === "handling-desc") {
        const hb = fleetMetricsById.get(b.id)?.handling ?? b.stats.handling;
        const ha = fleetMetricsById.get(a.id)?.handling ?? a.stats.handling;
        return hb - ha;
      }
      if (fleetSort === "token-asc") return a.tokenId - b.tokenId;
      return `${a.manufacturer} ${a.model}`.localeCompare(`${b.manufacturer} ${b.model}`);
    });
    return list;
  }, [myOwnedCars, fleetSearch, fleetClassFilter, fleetSort, fleetMetricsById]);

  const selectedCar = useMemo(() => {
    if (activeCarId) {
      return myOwnedCars.find((c) => c.id === activeCarId) || myOwnedCars[0];
    }
    return myOwnedCars[0];
  }, [myOwnedCars, activeCarId]);

  const bodyCatalog = useMemo(() => {
    return getManufacturerBodyCatalog(selectedCar?.manufacturer || "Kestrel", selectedCar?.model || "");
  }, [selectedCar?.manufacturer, selectedCar?.model]);

  const mergeOption = (list: string[], current?: string) => {
    if (!current || list.includes(current)) return list;
    return [current, ...list];
  };

  const spoilerChoices = useMemo(
    () => mergeOption(bodyCatalog.spoilers, selectedCar?.cosmetics.spoiler),
    [bodyCatalog.spoilers, selectedCar?.cosmetics.spoiler]
  );
  const frontBumperChoices = useMemo(
    () => mergeOption(bodyCatalog.frontBumpers, selectedCar?.cosmetics.bumperFront),
    [bodyCatalog.frontBumpers, selectedCar?.cosmetics.bumperFront]
  );
  const rearBumperChoices = useMemo(
    () => mergeOption(bodyCatalog.rearBumpers, selectedCar?.cosmetics.bumperRear),
    [bodyCatalog.rearBumpers, selectedCar?.cosmetics.bumperRear]
  );
  const hoodChoices = useMemo(
    () => mergeOption(bodyCatalog.hoods, selectedCar?.cosmetics.hood),
    [bodyCatalog.hoods, selectedCar?.cosmetics.hood]
  );
  const sideSkirtChoices = useMemo(
    () => mergeOption(bodyCatalog.sideSkirts, selectedCar?.cosmetics.sideSkirts),
    [bodyCatalog.sideSkirts, selectedCar?.cosmetics.sideSkirts]
  );
  const exhaustChoices = useMemo(
    () => mergeOption(bodyCatalog.exhausts, selectedCar?.cosmetics.exhaust),
    [bodyCatalog.exhausts, selectedCar?.cosmetics.exhaust]
  );
  const trunkChoices = useMemo(
    () => mergeOption(bodyCatalog.trunks || TRUNK_OPTIONS, selectedCar?.cosmetics.trunk),
    [bodyCatalog.trunks, selectedCar?.cosmetics.trunk]
  );
  const roofChoices = useMemo(
    () => mergeOption(bodyCatalog.roofs || ROOF_OPTIONS, selectedCar?.cosmetics.roof),
    [bodyCatalog.roofs, selectedCar?.cosmetics.roof]
  );
  const roofFrontChoices = useMemo(
    () => mergeOption(bodyCatalog.roofFronts || ROOF_FRONT_OPTIONS, selectedCar?.cosmetics.roofFront),
    [bodyCatalog.roofFronts, selectedCar?.cosmetics.roofFront]
  );
  const roofRearChoices = useMemo(
    () => mergeOption(bodyCatalog.roofRears || ROOF_REAR_OPTIONS, selectedCar?.cosmetics.roofRear),
    [bodyCatalog.roofRears, selectedCar?.cosmetics.roofRear]
  );

  // Top-level Horizontal Category & Sub-Category State
  const [topCategory, setTopCategory] = useState<TopCategoryId>("performance");
  const [driveInitialMode, setDriveInitialMode] = useState<DriveMode>("drag_test");
  const [subCategoryByTop, setSubCategoryByTop] = useState<Record<TopCategoryId, string>>({
    performance: "engine",
    body_aero: "body_kits",
    wheels_tires: "rims",
    exterior_trim: "roof",
    paint_lights: "paint_color",
    decals_livery: "wrap_studio",
    exhaust: "exhaust_systems",
    saved_designs: "saved",
    drive: "drive"
  });

  const activeSubCategory = subCategoryByTop[topCategory] || "";
  const setActiveSubCategory = (subId: string) => {
    setSubCategoryByTop((prev) => ({ ...prev, [topCategory]: subId }));
  };

  const handleEnterGarageWithCar = (carId: string, startInDragTest = false) => {
    setActiveCarId(carId);
    setSelectedVehicleId(carId);
    if (startInDragTest) {
      setDriveInitialMode("drag_test");
      setTopCategory("drive");
    } else if (topCategory === "drive") {
      setTopCategory("performance");
    }
    setGarageMode("editor");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleLaunchGarageDragTest = () => {
    setDriveInitialMode("drag_test");
    setTopCategory("drive");
    setTimeout(() => {
      document.getElementById("garage-horizontal-editor")?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 40);
  };

  // 3D Stage Lighting & Camera Focus
  const [previewLighting, setPreviewLighting] = useState<"studio" | "cyber" | "sunset" | "stealth">("cyber");
  const [cameraFocus, setCameraFocus] = useState<"all" | "tires" | "aero" | "front">("all");
  const [isBurnoutActive, setIsBurnoutActive] = useState(false);

  // 3D Part Inspector State
  const [inspectedPart, setInspectedPart] = useState<{
    category: string;
    label: string;
    variant: string;
    tier: string;
    accentColor?: string;
  }>({
    category: "engine",
    label: "Internal Combustion Engine",
    variant: "Engine Block",
    tier: "Stock",
    accentColor: "#00f0ff"
  });

  // Saved builds DB
  const [savedDesigns, setSavedDesigns] = useState<SavedCarDesign[]>(() => {
    try {
      const stored =
        localStorage.getItem("timed_carbon_car_designs_db") ||
        localStorage.getItem("foreign_fuels_car_designs_db");
      if (stored) return JSON.parse(stored);
    } catch (e) {
      console.warn("Could not parse saved designs DB from localStorage:", e);
    }
    return DEFAULT_SAVED_BUILDS;
  });

  useEffect(() => {
    try {
      localStorage.setItem("timed_carbon_car_designs_db", JSON.stringify(savedDesigns));
    } catch (e) {
      console.warn("Could not save designs DB to localStorage:", e);
    }
  }, [savedDesigns]);

  const [newDesignName, setNewDesignName] = useState("");
  const [newDesignNotes, setNewDesignNotes] = useState("");
  const [dbNotification, setDbNotification] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setDbNotification(msg);
    setTimeout(() => setDbNotification(null), 3500);
  };

  const partCostMap: Record<string, number> = {
    Stock: 0,
    Street: 1200,
    Sport: 2800,
    Race: 5500,
    Exotic: 12000
  };

  const safeInstallPart = (partKey: keyof VehicleParts, level: any, label: string, cat3d: string, variant: string) => {
    if (!selectedCar) return;
    if (partKey !== "forcedInduction") {
      const cost = partCostMap[level] || 0;
      if (playerProfile.credits < cost) {
        showToast(`Need ${cost.toLocaleString()} CR to install ${level} ${label}.`);
        return;
      }
    }
    installPart(selectedCar.id, partKey, level);
    setInspectedPart({
      category: cat3d,
      label,
      variant,
      tier: String(level),
      accentColor: selectedCar.cosmetics.paintColor
    });
  };

  const handleSaveCurrentDesign = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCar) return;

    const designName = newDesignName.trim() || `${selectedCar.model} Custom Build #${savedDesigns.length + 1}`;
    const now = new Date();
    const timeFormatted = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(
      now.getDate()
    ).padStart(2, "0")} ${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;

    const newRecord: SavedCarDesign = {
      id: `design-${Date.now()}`,
      name: designName,
      savedAt: timeFormatted,
      carModel: selectedCar.model,
      manufacturer: selectedCar.manufacturer,
      totalCPR: selectedCar.totalCPR,
      cosmetics: JSON.parse(JSON.stringify(selectedCar.cosmetics)),
      parts: JSON.parse(JSON.stringify(selectedCar.parts)),
      notes: newDesignNotes.trim() || `Tuned in Timed Carbon 3D Garage (${selectedCar.cosmetics.paintColor}).`
    };

    setSavedDesigns((prev) => [newRecord, ...prev]);
    setNewDesignName("");
    setNewDesignNotes("");
    showToast(`Saved design "${newRecord.name}" to local garage database.`);
  };

  const handleLoadDesign = (design: SavedCarDesign) => {
    if (!selectedCar) return;
    updateCosmetics(selectedCar.id, design.cosmetics);
    Object.entries(design.parts).forEach(([partKey, level]) => {
      installPart(selectedCar.id, partKey as keyof VehicleParts, level as any);
    });
    showToast(`Loaded "${design.name}" onto ${selectedCar.manufacturer} ${selectedCar.model}.`);
  };

  const handleDeleteDesign = (id: string, name: string) => {
    setSavedDesigns((prev) => prev.filter((d) => d.id !== id));
    showToast(`Deleted "${name}" from local database.`);
  };

  const handleCopyDesign = (design: SavedCarDesign) => {
    navigator.clipboard.writeText(JSON.stringify(design, null, 2));
    setCopiedId(design.id);
    setTimeout(() => setCopiedId(null), 2000);
    showToast(`Copied JSON config for "${design.name}" to clipboard.`);
  };

  const compatibleSpecializedParts = useMemo(() => {
    if (!selectedCar) return [];
    return getSpecializedPartsForVehicle(selectedCar.manufacturer, selectedCar.model);
  }, [selectedCar]);

  if (myOwnedCars.length === 0) {
    return (
      <div className="py-20 text-center space-y-4 bg-glass rounded-xl" id="garage-empty-view">
        <Wrench className="w-12 h-12 text-slate-600 mx-auto" />
        <h3 className="text-lg font-bold text-white">YOUR GARAGE IS EMPTY</h3>
        <p className="text-xs text-slate-400 max-w-sm mx-auto leading-relaxed">
          Your garage is empty. Get a vehicle from the Marketplace to start customizing it in 3D.
        </p>
        <button
          onClick={() => setActiveTab("marketplace")}
          className="px-5 py-2.5 bg-electric-purple text-white font-bold text-xs tracking-wider rounded uppercase hover:bg-purple-600 transition-colors cursor-pointer"
        >
          GO TO TRADING
        </button>
      </div>
    );
  }

  const performancePartsGroups: Record<
    string,
    Array<{ label: string; key: keyof VehicleParts; cat3d: string }>
  > = {
    engine: [
      { label: "Internal Combustion Engine", key: "engine", cat3d: "engine" },
      { label: "High-lift Camshaft", key: "camshaft", cat3d: "camshaft" },
      { label: "Forged Pistons", key: "pistons", cat3d: "piston" },
      { label: "H-Beam Connecting Rods", key: "connectingRods", cat3d: "connecting_rod" },
      { label: "Stainless Valves", key: "valves", cat3d: "valve" },
      { label: "Cylinder Displacement", key: "displacement", cat3d: "displacement" }
    ],
    cooling_fuel: [
      { label: "CNC Intake Manifold", key: "engineManifold", cat3d: "manifold" },
      { label: "Equal-Length Exhaust Headers", key: "headers", cat3d: "header" },
      { label: "Front-Mount Intercooler", key: "intercooler", cat3d: "intercooler" },
      { label: "Aluminum Track Radiator", key: "radiator", cat3d: "radiator" },
      { label: "High-Flow Fuel Pump", key: "fuelSystem", cat3d: "fuel" },
      { label: "E85 Flex-Fuel Conversion", key: "flexFuel", cat3d: "flexfuel" },
      { label: "Carbon Cold Air Intake", key: "airFilter", cat3d: "airfilter" },
      { label: "Racing Coil Ignition", key: "ignition", cat3d: "ignition" },
      { label: "Synthetic Ester Oil", key: "oil", cat3d: "oil" }
    ],
    forced_induction: [
      { label: "Boost Hardware Tier", key: "forcedInductionLevel", cat3d: "forced_induction" }
    ],
    drivetrain: [
      { label: "Sequential Gearbox", key: "transmission", cat3d: "transmission" },
      { label: "Twin-Plate Clutch Pack", key: "clutch", cat3d: "clutch" },
      { label: "Chromoly Flywheel", key: "flywheel", cat3d: "flywheel" },
      { label: "Billet Short Shifter", key: "shortShifter", cat3d: "shortshifter" },
      { label: "Limited Slip Diff", key: "differential", cat3d: "differential" },
      { label: "Carbon Driveshaft", key: "driveshaft", cat3d: "driveshaft" },
      { label: "Pro-Level Half-Shaft Axles", key: "axles", cat3d: "axle" },
      { label: "Driveline Reinforcement", key: "driveline", cat3d: "driveline" }
    ],
    suspension: [
      { label: "2-Way Coilovers", key: "suspension", cat3d: "suspension" },
      { label: "Forged Tubular Control Arms", key: "controlArms", cat3d: "controlarm" },
      { label: "Upper Strut Tower Bars", key: "strutBars", cat3d: "strut" },
      { label: "Reinforced Sway Bars", key: "swayBars", cat3d: "sway" },
      { label: "Underbody Chassis Bracing", key: "chassisBracing", cat3d: "chassisbracing" }
    ],
    braking: [
      { label: "Carbon-Ceramic Pads", key: "brakePads", cat3d: "brakepad" },
      { label: "Slotted Track Rotors", key: "brakeRotors", cat3d: "brakes" },
      { label: "Stainless Braided Brake Lines", key: "brakeLines", cat3d: "brakeline" },
      { label: "Billet Master Cylinder", key: "masterCylinder", cat3d: "master" }
    ],
    electronics_aero: [
      { label: "Standalone ECU Tune", key: "ecuTune", cat3d: "ecu" },
      { label: "Nitrous Oxide System", key: "nitrousSystem", cat3d: "nitrous" },
      { label: "Oil & Diff Cooler", key: "oilCooler", cat3d: "oil" },
      { label: "Active Aero Actuator", key: "activeAero", cat3d: "activeaero" }
    ]
  };

  const TOP_CATEGORIES: Array<{ id: TopCategoryId; label: string; icon: React.ComponentType<{ className?: string }> }> = [
    { id: "performance", label: "Performance", icon: Wrench },
    { id: "body_aero", label: "Body & Aero", icon: Car },
    { id: "wheels_tires", label: "Wheels & Tires", icon: Disc },
    { id: "exterior_trim", label: "Exterior Trim", icon: Box },
    { id: "paint_lights", label: "Paint & Lights", icon: Palette },
    { id: "decals_livery", label: "Decals & Livery", icon: Layers },
    { id: "exhaust", label: "Exhaust", icon: Flame },
    { id: "saved_designs", label: `Saved Builds (${savedDesigns.length})`, icon: Database },
    { id: "drive", label: "Drag Strip & Dyno", icon: Gauge }
  ];

  const SUB_CATEGORIES: Record<TopCategoryId, Array<{ id: string; label: string }>> = {
    performance: [
      { id: "engine", label: "Engine & Valvetrain" },
      { id: "cooling_fuel", label: "Cooling, Fuel & Ignition" },
      { id: "forced_induction", label: "Forced Induction" },
      { id: "drivetrain", label: "Drivetrain & Axles" },
      { id: "suspension", label: "Suspension & Bracing" },
      { id: "braking", label: "Braking Hardware" },
      { id: "electronics_aero", label: "ECU, Nitrous & Cooling" },
      { id: "works_spec", label: `${selectedCar?.manufacturer || "Works"} Factory Spec` }
    ],
    body_aero: [
      { id: "body_kits", label: "Body Kits" },
      { id: "spoilers", label: "Rear Spoilers" },
      { id: "front_bumpers", label: "Front Bumpers" },
      { id: "rear_bumpers", label: "Rear Diffusers" },
      { id: "hoods", label: "Hood & Bonnets" },
      { id: "side_skirts", label: "Side Skirts" },
      { id: "canards", label: "Canards & Diveplanes" },
      { id: "splitter_rods", label: "Splitter Rods" },
      { id: "mirrors", label: "Side Mirrors" },
      { id: "fender_vents", label: "Fender Vents" }
    ],
    wheels_tires: [
      { id: "rims", label: "Forged Rims" },
      { id: "rim_lip", label: "Outer Rim Lip" },
      { id: "calipers", label: "Brake Calipers" },
      { id: "brake_rotors", label: "Brake Rotor Discs" },
      { id: "wheel_hubs", label: "Wheel Hubs & Lugs" },
      { id: "tire_styles", label: "Tire Sidewalls" },
      { id: "tire_compound", label: "Tire Compound" },
      { id: "tire_profile", label: "Sidewall Profile" },
      { id: "tire_width", label: "Tire Width" },
      { id: "burnout_smoke", label: "Burnout Smoke" }
    ],
    exterior_trim: [
      { id: "roof", label: "Roof Panel" },
      { id: "roof_front", label: "Roof Front" },
      { id: "roof_rear", label: "Roof Rear Aero" },
      { id: "trunk", label: "Trunk & Decklid" },
      { id: "interior_trim", label: "Interior & Seats" },
      { id: "antenna", label: "Antennas" },
      { id: "rear_louvers", label: "Rear Louvers" },
      { id: "roll_cage", label: "Roll Cage" },
      { id: "tow_hook", label: "Tow Hooks" },
      { id: "plate_style", label: "License Plates" }
    ],
    paint_lights: [
      { id: "paint_color", label: "Paint Color" },
      { id: "paint_finish", label: "Paint Finish" },
      { id: "underglow", label: "Neon Underglow" },
      { id: "headlight_style", label: "Headlight Housing Style" },
      { id: "headlights", label: "Headlight Halos" },
      { id: "taillights", label: "Taillight Lenses" }
    ],
    decals_livery: [
      { id: "wrap_studio", label: "Wrap Studio (Drag & Drop)" },
      { id: "livery_presets", label: "Livery Presets" },
      { id: "pattern_layer", label: "Pattern Layer" },
      { id: "ink_colors", label: "Ink Colors" },
      { id: "door_number", label: "Door Number & Plate" },
      { id: "scale_placement", label: "Scale & Placement" },
      { id: "windshield", label: "Windshield Banner" },
      { id: "window_stickers", label: "Window Tint & Decals" }
    ],
    exhaust: [{ id: "exhaust_systems", label: "Exhaust Systems" }],
    saved_designs: [],
    drive: []
  };

  // Focus camera helper when choosing categories
  const handleSelectTopCategory = (catId: TopCategoryId) => {
    setTopCategory(catId);
    if (catId === "wheels_tires") setCameraFocus("tires");
    else if (catId === "exhaust") setCameraFocus("aero");
    else if (catId === "body_aero" || catId === "exterior_trim") setCameraFocus("all");
  };

  // Helper to render simple horizontal part cards for cosmetic options
  const renderCosmeticPartCards = (
    options: readonly string[],
    currentVal: string | undefined,
    onSelect: (val: string) => void,
    thumbCategory: string,
    getVariant?: (val: string) => string,
    accentColor?: string
  ) => (
    <HorizontalScrollRow ariaLabel="Part selection strip">
      {options.map((opt) => {
        const isSelected = currentVal === opt;
        const variant = getVariant ? getVariant(opt) : opt;
        return (
          <button
            key={opt}
            type="button"
            onClick={() => {
              onSelect(opt);
              setInspectedPart({
                category: thumbCategory,
                label: opt,
                variant,
                tier: isSelected ? "INSTALLED" : "CUSTOM",
                accentColor: accentColor || selectedCar.cosmetics.paintColor
              });
            }}
            className={`w-44 shrink-0 snap-start p-2.5 rounded-xl border text-left flex flex-col justify-between gap-2 transition-colors cursor-pointer ${
              isSelected
                ? "border-cyan-400 bg-cyan-500/20 text-white ring-1 ring-cyan-400/50"
                : "border-white/10 hover:border-slate-500 bg-black/45 hover:bg-black/65 text-slate-300"
            }`}
          >
            <div className="w-full h-16 rounded-lg bg-black/80 border border-white/10 flex items-center justify-center overflow-hidden">
              <Part3DThumbnail
                category={thumbCategory}
                variant={variant}
                accentColor={accentColor || "#38bdf8"}
                className="w-24 h-14"
              />
            </div>
            <div className="flex items-center justify-between gap-1.5 min-w-0">
              <span className="text-[11px] font-mono font-bold truncate">{opt}</span>
              {isSelected && (
                <span className="text-[9px] font-mono font-black text-cyan-300 uppercase shrink-0">
                  ON
                </span>
              )}
            </div>
          </button>
        );
      })}
    </HorizontalScrollRow>
  );

  if (garageMode === "select") {
    return (
      <div className="space-y-6 py-5" id="garage-vehicle-selector">
        {/* Selector Header */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-white/10 pb-5">
          <div className="space-y-1.5">
            <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight text-balance">
              Select a Vehicle to Customize
            </h1>
            <p className="text-sm text-slate-400">
              Preview all {myOwnedCars.length} vehicles in your fleet before entering the 3D tuning bay.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setActiveTab("workshop")}
              className="px-4 py-2 bg-amber-400 hover:bg-amber-300 text-black font-bold text-xs rounded-lg flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Package className="w-3.5 h-3.5" />
              <span>Inventory</span>
            </button>

            {selectedCar && (
              <button
                type="button"
                onClick={() => handleEnterGarageWithCar(selectedCar.id)}
                className="px-4 py-2 bg-cyan-500 hover:bg-cyan-400 text-black font-bold text-xs rounded-lg flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <Wrench className="w-3.5 h-3.5" />
                <span>Resume {selectedCar.model}</span>
              </button>
            )}
          </div>
        </div>

        {/* Fleet Search, Class Filter & Sort Toolbar */}
        {myOwnedCars.length > 2 && (
          <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative flex-1 sm:w-64 min-w-[200px]">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={fleetSearch}
                  onChange={(e) => setFleetSearch(e.target.value)}
                  placeholder="Search model, make, or #ID..."
                  aria-label="Search your owned vehicles"
                  className="w-full bg-[#070b14] border border-white/10 focus:border-cyan-400 rounded-lg pl-8 pr-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none"
                />
              </div>

              {ownedClasses.length > 1 && (
                <div className="flex items-center gap-1 p-1 bg-[#070b14] border border-white/10 rounded-lg overflow-x-auto">
                  {["All", ...ownedClasses].map((cls) => {
                    const active = fleetClassFilter === cls;
                    return (
                      <button
                        key={cls}
                        type="button"
                        onClick={() => setFleetClassFilter(cls)}
                        className={`px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                          active
                            ? "bg-white/15 text-white"
                            : "text-slate-400 hover:text-white"
                        }`}
                      >
                        {cls}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <label htmlFor="garage-fleet-sort" className="text-xs text-slate-400 whitespace-nowrap">
                Sort by
              </label>
              <select
                id="garage-fleet-sort"
                value={fleetSort}
                onChange={(e) =>
                  setFleetSort(
                    e.target.value as "cpr-desc" | "topspeed-desc" | "handling-desc" | "token-asc" | "name-asc"
                  )
                }
                className="bg-[#070b14] border border-white/10 focus:border-cyan-400 rounded-lg px-3 py-2 text-xs text-white font-mono focus:outline-none"
              >
                <option value="cpr-desc">CPR Rating (High to Low)</option>
                <option value="topspeed-desc">Top Speed (Fastest)</option>
                <option value="handling-desc">Handling (Best Cornering)</option>
                <option value="token-asc">Token ID (Low to High)</option>
                <option value="name-asc">Vehicle Name (A–Z)</option>
              </select>
            </div>
          </div>
        )}

        {/* Vehicle Preview Cards Grid */}
        {filteredFleet.length === 0 ? (
          <div className="py-12 text-center space-y-3 bg-[#070b14] border border-white/10 rounded-xl">
            <p className="text-sm text-slate-300">No owned vehicles match your current filter.</p>
            <button
              type="button"
              onClick={() => {
                setFleetSearch("");
                setFleetClassFilter("All");
              }}
              className="px-4 py-2 bg-white/10 hover:bg-white/15 text-white text-xs font-semibold rounded-lg cursor-pointer"
            >
              Reset Filter
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {filteredFleet.map((car) => {
              const carBody = getManufacturerBodyCatalog(car.manufacturer, car.model);
              const metrics = fleetMetricsById.get(car.id) || calculateVehiclePerformanceMetrics(car);
              const isCurrent = selectedCar?.id === car.id;
              return (
                <div
                  key={car.id}
                  className={`group rounded-2xl bg-[#080c18] border transition-colors duration-200 overflow-hidden flex flex-col justify-between ${
                    isCurrent
                      ? "border-cyan-400/60 shadow-lg shadow-cyan-950/30"
                      : "border-white/10 hover:border-cyan-400/40"
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => handleEnterGarageWithCar(car.id)}
                    aria-label={`Select ${car.manufacturer} ${car.model} for garage edits`}
                    className="w-full text-left flex-1 flex flex-col cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
                  >
                    {/* 3D Vehicle Studio Preview Thumbnail with Built-in Performance Comparison Scrim */}
                    <div className="w-full relative h-56 bg-gradient-to-b from-[#11182c] via-[#090d18] to-[#05070e] border-b border-white/10 overflow-hidden flex flex-col justify-between">
                      {/* Top Scrim Metadata Row */}
                      <div className="relative z-10 flex items-center justify-between gap-2 px-3.5 pt-2.5 text-[11px] font-mono tabular-nums text-slate-300">
                        <span className="truncate">
                          #{car.tokenId} <span aria-hidden="true">·</span> {car.manufacturer}{" "}
                          <span aria-hidden="true">·</span> Class {car.class}
                        </span>
                        <span className="text-cyan-300 font-semibold whitespace-nowrap shrink-0 flex items-center gap-1.5">
                          <span className="inline-flex items-center gap-1 rounded-md border border-purple-400/40 bg-purple-500/15 px-1.5 py-0.5 text-purple-200"><ShieldCheck className="w-3 h-3" /> {getVehicleClassForCPR(car.baseCPR)}</span>
                          {metrics.effectiveHp} HP <span aria-hidden="true">·</span> {car.totalCPR} CPR
                        </span>
                      </div>

                      {/* 3D Vehicle Render Stage */}
                      <div className="flex-1 flex items-center justify-center px-3 pb-11 min-h-0">
                        <Vehicle3DThumbnail
                          vehicle={car}
                          width={380}
                          height={185}
                          className="w-full h-full transition-transform duration-200 group-hover:scale-[1.03]"
                        />
                      </div>

                      {/* Bottom Thumbnail Performance Overlay Scrim */}
                      <div className="absolute inset-x-0 bottom-0 z-10 bg-gradient-to-t from-[#05070e] via-[#05070e]/92 to-transparent pt-7 pb-2.5 px-3.5">
                        <div className="grid grid-cols-3 gap-3 font-mono tabular-nums">
                          <div>
                            <span className="text-[10px] text-slate-400 block leading-tight">Top Speed</span>
                            <span className="text-xs text-white font-bold block mt-0.5">{metrics.estimatedTopSpeedMph} MPH</span>
                            <div className="h-1 w-full rounded-full bg-white/10 overflow-hidden mt-1">
                              <div
                                className="h-full bg-cyan-400 rounded-full"
                                style={{ width: `${Math.min(100, metrics.topSpeed)}%` }}
                              />
                            </div>
                          </div>

                          <div>
                            <span className="text-[10px] text-slate-400 block leading-tight">Handling</span>
                            <span className="text-xs text-emerald-300 font-bold block mt-0.5">{metrics.handling} / 99</span>
                            <div className="h-1 w-full rounded-full bg-white/10 overflow-hidden mt-1">
                              <div
                                className="h-full bg-emerald-400 rounded-full"
                                style={{ width: `${Math.min(100, metrics.handling)}%` }}
                              />
                            </div>
                          </div>

                          <div>
                            <span className="text-[10px] text-slate-400 block leading-tight">0–60 MPH</span>
                            <span className="text-xs text-amber-300 font-bold block mt-0.5">{metrics.zeroToSixtySec}s</span>
                            <div className="h-1 w-full rounded-full bg-white/10 overflow-hidden mt-1">
                              <div
                                className="h-full bg-amber-400 rounded-full"
                                style={{ width: `${Math.min(100, metrics.acceleration)}%` }}
                              />
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Vehicle Identity & Secondary Spec Summary */}
                    <div className="w-full px-4 pt-3 pb-2.5 space-y-1.5 flex-1 flex flex-col justify-between">
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <h2 className="text-lg font-bold text-white tracking-tight truncate">
                            {car.model}
                          </h2>
                          {isCurrent && (
                            <span className="text-[11px] font-mono text-cyan-300 font-semibold whitespace-nowrap shrink-0">
                              Last Active
                            </span>
                          )}
                        </div>

                        <p className="text-xs text-slate-400 truncate mt-0.5">
                          {car.cosmetics.paintFinish || "Metallic"} <span aria-hidden="true">·</span>{" "}
                          {car.cosmetics.bodyKit || carBody.bodyTypeTitle} <span aria-hidden="true">·</span>{" "}
                          {car.cosmetics.spoiler}
                        </p>
                      </div>

                      <div className="flex items-center justify-between text-[11px] font-mono tabular-nums text-slate-400 pt-2 border-t border-white/10">
                        <span>Accel {metrics.acceleration}</span>
                        <span aria-hidden="true">·</span>
                        <span>Braking {metrics.braking}</span>
                        <span aria-hidden="true">·</span>
                        <span>Aero {metrics.aero}</span>
                      </div>
                    </div>
                  </button>

                  {/* Actions Footer */}
                  <div className="px-4 pb-4 pt-1 flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleEnterGarageWithCar(car.id)}
                      className="flex-1 min-h-[40px] px-4 py-2 bg-cyan-500 hover:bg-cyan-400 text-black font-bold text-xs rounded-lg flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer"
                    >
                      <Wrench className="w-3.5 h-3.5" />
                      <span>Edit in Garage</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleEnterGarageWithCar(car.id, true)}
                      className="min-h-[40px] px-3.5 py-2 bg-white/5 hover:bg-rose-500/20 border border-white/10 hover:border-rose-400/50 text-slate-200 hover:text-white font-semibold text-xs rounded-lg flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <Gauge className="w-3.5 h-3.5 text-rose-400" />
                      <span>Drag Test</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-5 py-5" id={`garage-view-for-${selectedCar?.tokenId}`}>
      {dbNotification && (
        <div className="bg-gradient-to-r from-purple-900/90 via-blue-900/90 to-cyan-900/90 border border-cyan-400/50 text-white px-4 py-2.5 rounded-xl text-xs font-mono font-bold flex items-center justify-between shadow-2xl">
          <span className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-cyan-300" />
            <span>{dbNotification}</span>
          </span>
          <button
            type="button"
            onClick={() => setDbNotification(null)}
            className="text-slate-300 hover:text-white text-sm cursor-pointer"
          >
            ✕
          </button>
        </div>
      )}

      {/* Top Header & Car Selector */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-white/10 pb-4">
        <div>
          <div className="flex items-center gap-2.5 flex-wrap">
            <button
              type="button"
              onClick={() => setGarageMode("select")}
              className="px-3 py-1.5 bg-white/5 hover:bg-white/10 border border-white/15 text-slate-200 hover:text-white text-xs font-semibold rounded-lg flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>All Vehicles ({myOwnedCars.length})</span>
            </button>

            <h1 className="text-xl sm:text-2xl font-black italic text-white uppercase tracking-wider flex items-center gap-2">
              <Wrench className="w-5 h-5 text-purple-400" />
              <span>Driver Garage</span>
            </h1>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Your workshop, vehicle setup, and factory hardware in one place. Select a vehicle, review its build, then tune or test it.
          </p>
          <div className="mt-3 flex flex-wrap gap-2 text-[10px] font-mono uppercase tracking-wider">
            <span className="rounded-full border border-purple-400/25 bg-purple-400/10 px-3 py-1.5 text-purple-200">{myOwnedCars.length} vehicles</span>
            <span className="rounded-full border border-purple-400/30 bg-purple-500/10 px-3 py-1.5 text-purple-200 inline-flex items-center gap-1.5"><ShieldCheck className="w-3.5 h-3.5" /> Class {selectedCar ? getVehicleClassForCPR(selectedCar.baseCPR) : "—"} · Base {selectedCar?.baseCPR || 0} CPR</span>
            <span className="rounded-full border border-cyan-400/25 bg-cyan-400/10 px-3 py-1.5 text-cyan-200">{selectedCar?.totalCPR || 0} CPR · tuned</span>
            <span className="rounded-full border border-amber-400/25 bg-amber-400/10 px-3 py-1.5 text-amber-200">{playerProfile.credits.toLocaleString()} CR available</span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleLaunchGarageDragTest}
            className="px-3.5 py-2 bg-rose-500 hover:bg-rose-400 text-white font-black text-xs uppercase tracking-wider rounded-lg flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shadow-md"
          >
            <Gauge className="w-3.5 h-3.5" />
            <span>Drag Strip Test</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("workshop")}
            className="px-3.5 py-2 bg-amber-400 hover:bg-amber-300 text-black font-black text-xs uppercase tracking-wider rounded-lg flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Inventory</span>
          </button>

          <select
            value={selectedCar?.id || ""}
            onChange={(e) => {
              setActiveCarId(e.target.value);
              setSelectedVehicleId(e.target.value);
            }}
            aria-label="Select vehicle to tune"
            className="bg-black/60 border border-white/15 focus:border-cyan-400 rounded-lg px-3 py-2 text-xs text-white font-mono font-bold focus:outline-none"
          >
            {myOwnedCars.map((c) => (
              <option key={c.id} value={c.id}>
                #{c.tokenId} · {c.manufacturer} {c.model} ({c.totalCPR} CPR)
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* ===================================================================== */}
      {/* 1. HERO FULL-WIDTH 3D CAR STAGE ON TOP                                */}
      {/* ===================================================================== */}
      {selectedCar && (
        <div
          className={`rounded-2xl p-4 sm:p-5 flex flex-col gap-3 relative overflow-hidden border transition-all duration-300 ${
            previewLighting === "cyber"
              ? "bg-gradient-to-b from-[#0e091e] via-[#090812] to-black border-purple-500/30 shadow-xl shadow-purple-950/30"
              : previewLighting === "sunset"
              ? "bg-gradient-to-b from-[#1c0d0a] via-[#120807] to-black border-amber-500/30 shadow-xl shadow-amber-950/30"
              : previewLighting === "stealth"
              ? "bg-gradient-to-b from-[#0a0a0f] via-[#060608] to-black border-slate-700/40 shadow-xl shadow-black/60"
              : "bg-gradient-to-b from-[#141b2d] via-[#0b101c] to-black border-cyan-500/30 shadow-xl shadow-cyan-950/30"
          }`}
        >
          {/* Car Identity + Stage Toolbars */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <span className="text-[11px] text-slate-400 font-mono block">
                #{selectedCar.tokenId} · {bodyCatalog.bodyArchitectureCode} · {bodyCatalog.bodyTypeTitle}
              </span>
              <span className="text-xl sm:text-2xl font-black text-white italic tracking-wide">
                {selectedCar.manufacturer} {selectedCar.model}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              {/* Lighting Controls */}
              <div className="flex items-center gap-1 bg-black/50 border border-white/10 rounded-lg px-2 py-1 text-[10px] font-mono">
                <Sun className="w-3 h-3 text-amber-400 mr-0.5" />
                {[
                  { id: "cyber", label: "Cyber" },
                  { id: "studio", label: "Studio" },
                  { id: "sunset", label: "Sunset" },
                  { id: "stealth", label: "Stealth" }
                ].map((l) => (
                  <button
                    key={l.id}
                    type="button"
                    onClick={() => setPreviewLighting(l.id as any)}
                    className={`px-2 py-0.5 rounded transition-colors cursor-pointer ${
                      previewLighting === l.id ? "bg-white/15 text-white font-bold" : "text-slate-400 hover:text-white"
                    }`}
                  >
                    {l.label}
                  </button>
                ))}
              </div>

              {/* Camera Focus Controls */}
              <div className="flex items-center gap-1 bg-black/50 border border-white/10 rounded-lg px-2 py-1 text-[10px] font-mono">
                <Camera className="w-3 h-3 text-cyan-400 mr-0.5" />
                {[
                  { id: "all", label: "Full" },
                  { id: "front", label: "Front" },
                  { id: "tires", label: "Tires" },
                  { id: "aero", label: "Aero" }
                ].map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setCameraFocus(f.id as any)}
                    className={`px-2 py-0.5 rounded transition-colors cursor-pointer ${
                      cameraFocus === f.id ? "bg-cyan-500/20 text-cyan-300 font-bold" : "text-slate-400 hover:text-white"
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>

              {/* Total CPR Readout */}
              <div id="garage-cpr-badge" className="text-right font-mono tabular-nums pl-2 border-l border-white/10">
                <span className="text-[10px] text-slate-400 uppercase block">Total CPR</span>
                <span className="text-xl font-black text-cyan-300 flex items-center justify-end gap-1">
                  <Zap className="w-4 h-4 text-amber-400" />
                  <span>{selectedCar.totalCPR}</span>
                </span>
              </div>
            </div>
          </div>

          {/* 3D Viewport */}
          <div className="w-full rounded-xl bg-black/75 border border-white/10 overflow-hidden">
            <Vehicle3DViewer
              vehicle={selectedCar}
              height={320}
              autoRotate={true}
              interactive={true}
              showControls={true}
              lightingPreset={previewLighting}
              focusSection={cameraFocus}
              isBurnoutActive={isBurnoutActive}
              className="w-full"
            />
          </div>

          {/* Active Spec Summary Footer */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[11px] font-mono">
            <div className="text-slate-300 truncate">
              <span>{selectedCar.cosmetics.bodyKit || bodyCatalog.bodyTypeTitle}</span>
              <span className="text-slate-600 mx-1.5">·</span>
              <span>{selectedCar.cosmetics.spoiler}</span>
              <span className="text-slate-600 mx-1.5">·</span>
              <span>{selectedCar.cosmetics.rimStyle}</span>
              <span className="text-slate-600 mx-1.5">·</span>
              <span>{selectedCar.cosmetics.mirrors}</span>
              {selectedCar.parts.forcedInduction !== "None" && (
                <>
                  <span className="text-slate-600 mx-1.5">·</span>
                  <span className="text-amber-300">{selectedCar.parts.forcedInduction}</span>
                </>
              )}
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <span className="text-slate-400 tabular-nums">
                CR Balance: <strong className="text-amber-300">{playerProfile.credits.toLocaleString()}</strong>
              </span>
              <button
                type="button"
                onClick={() => setIsBurnoutActive(!isBurnoutActive)}
                className={`px-2.5 py-1 rounded text-[10px] font-mono font-bold flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap ${
                  isBurnoutActive ? "bg-red-500 text-white" : "bg-white/10 hover:bg-white/15 text-slate-300"
                }`}
              >
                <Flame className="w-3 h-3 text-amber-400" />
                <span>{isBurnoutActive ? "Burnout On" : "Burnout"}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* 2. 3-TIER HORIZONTAL SCROLL EDITOR RIGHT BELOW THE 3D CAR VIEW        */}
      {/* ===================================================================== */}
      {selectedCar && (
        <div
          id="garage-horizontal-editor"
          className="bg-[#0a0a14]/95 rounded-2xl border border-purple-500/20 p-4 space-y-3"
        >
          {/* TIER 1: TOP CATEGORIES HORIZONTAL SCROLL BAR */}
          <div className="space-y-1">
            <div className="flex items-center justify-between text-[10px] font-mono text-slate-400 uppercase px-1">
              <span>1. Top Category</span>
              <span className="text-slate-500">Scroll horizontally →</span>
            </div>
            <HorizontalScrollRow ariaLabel="Top garage categories">
              {TOP_CATEGORIES.map((cat) => {
                const Icon = cat.icon;
                const isActive = topCategory === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => handleSelectTopCategory(cat.id)}
                    className={`px-3.5 py-2.5 rounded-xl border text-xs font-mono font-bold uppercase tracking-wider flex items-center gap-2 whitespace-nowrap shrink-0 snap-start transition-all cursor-pointer ${
                      isActive
                        ? "bg-gradient-to-r from-purple-600 to-cyan-500 border-cyan-300 text-white font-black shadow-lg"
                        : "bg-black/50 border-white/10 text-slate-300 hover:border-white/30 hover:text-white"
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5 shrink-0" />
                    <span>{cat.label}</span>
                  </button>
                );
              })}
            </HorizontalScrollRow>
          </div>

          {/* TIER 2: SUB-CATEGORIES HORIZONTAL SCROLL BAR */}
          {SUB_CATEGORIES[topCategory].length > 0 && (
            <div className="space-y-1 pt-1 border-t border-white/10">
              <div className="flex items-center justify-between text-[10px] font-mono text-slate-400 uppercase px-1">
                <span>2. Sub-Category</span>
                <span className="text-cyan-400 font-bold">
                  {SUB_CATEGORIES[topCategory].find((s) => s.id === activeSubCategory)?.label}
                </span>
              </div>
              <HorizontalScrollRow ariaLabel="Garage sub-categories">
                {SUB_CATEGORIES[topCategory].map((sub) => {
                  const isActive = activeSubCategory === sub.id;
                  return (
                    <button
                      key={sub.id}
                      type="button"
                      onClick={() => {
                        setActiveSubCategory(sub.id);
                        if (sub.id === "mirrors" || sub.id === "hoods" || sub.id === "front_bumpers" || sub.id === "headlights") {
                          setCameraFocus("front");
                        } else if (sub.id === "rear_bumpers" || sub.id === "spoilers" || sub.id === "taillights" || sub.id === "exhaust_systems") {
                          setCameraFocus("aero");
                        } else if (topCategory === "wheels_tires") {
                          setCameraFocus("tires");
                        } else {
                          setCameraFocus("all");
                        }
                      }}
                      className={`px-3 py-2 rounded-lg border text-[11px] font-mono font-bold uppercase tracking-wider whitespace-nowrap shrink-0 snap-start transition-all cursor-pointer ${
                        isActive
                          ? "bg-cyan-500/20 border-cyan-400 text-cyan-200 font-black"
                          : "bg-black/40 border-white/10 text-slate-400 hover:border-slate-500 hover:text-white"
                      }`}
                    >
                      {sub.label}
                    </button>
                  );
                })}
              </HorizontalScrollRow>
            </div>
          )}

          {/* TIER 3: HORIZONTAL PART SELECTION SHELF */}
          <div className="space-y-2 pt-2 border-t border-white/10">
            <div className="flex items-center justify-between text-[10px] font-mono text-slate-400 uppercase px-1">
              <span>3. Part Selection</span>
              <span className="text-slate-500">Click any part to mount live in 3D</span>
            </div>

            {/* ---------- PERFORMANCE TOP CATEGORY ---------- */}
            {topCategory === "performance" && activeSubCategory === "works_spec" && (
              <div className="space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2 bg-cyan-950/25 border border-cyan-500/30 rounded-xl px-3 py-2">
                  <span className="text-[11px] font-mono font-bold text-cyan-300">
                    {selectedCar.manufacturer} Factory Works Catalog ({compatibleSpecializedParts.length} hardware kits)
                  </span>
                  <button
                    type="button"
                    onClick={() => setActiveTab("packs")}
                    className="px-3 py-1 rounded-lg bg-gradient-to-r from-purple-600 to-cyan-600 text-white text-[10px] font-mono font-black uppercase flex items-center gap-1.5 cursor-pointer"
                  >
                    <Package className="w-3.5 h-3.5" /> Open Part Packs
                  </button>
                </div>

                <HorizontalScrollRow ariaLabel="Factory works parts">
                  {compatibleSpecializedParts.map((spec) => {
                    const isEquipped = (selectedCar.specializedPartIds || []).includes(spec.id);
                    const certCount = unlockedSpecializedParts[spec.id] || 0;
                    const requiredLevel = spec.rarity === "Rare" ? 1 : spec.rarity === "Epic" ? 3 : 6;
                    const levelLocked = (playerProfile.level || 1) < requiredLevel;
                    const part3dCategory =
                      spec.slot === "chassis_aero"
                        ? "aero"
                        : spec.slot === "handling_electronics"
                        ? "brakes"
                        : "forced_induction";

                    return (
                      <div
                        key={spec.id}
                        onClick={() =>
                          setInspectedPart({
                            category: part3dCategory,
                            label: spec.name,
                            variant: spec.hardwareTag,
                            tier: spec.rarity
                          })
                        }
                        className={`w-72 shrink-0 snap-start p-3 rounded-xl border flex flex-col justify-between gap-2.5 cursor-pointer transition-all ${
                          isEquipped
                            ? "bg-emerald-950/25 border-emerald-400/50"
                            : "bg-black/45 border-white/10 hover:border-cyan-400/40"
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-center gap-2 min-w-0">
                            <div className="w-12 h-10 rounded-lg bg-black/80 border border-white/10 flex items-center justify-center shrink-0 overflow-hidden">
                              <Part3DThumbnail
                                category={part3dCategory}
                                variant={spec.hardwareTag}
                                tier={spec.rarity}
                                className="w-11 h-9"
                              />
                            </div>
                            <div className="min-w-0">
                              <div className="text-[9px] font-mono text-amber-300 font-bold">{spec.rarity}</div>
                              <h4 className="text-xs font-black text-white truncate">{spec.name}</h4>
                            </div>
                          </div>
                          <div className="text-right font-mono shrink-0 tabular-nums">
                            <span className="text-xs font-black text-cyan-300 block">+{spec.cprBonus} CPR</span>
                            <span className="text-[10px] text-amber-300">+{spec.hpBonus} HP</span>
                          </div>
                        </div>

                        <p className="text-[10px] text-slate-300 line-clamp-2">{spec.description}</p>
                        <div className={`text-[9px] font-mono uppercase tracking-wider ${levelLocked ? "text-rose-300" : certCount > 0 ? "text-emerald-300" : "text-slate-500"}`}>
                          {levelLocked ? `LOCKED · DRIVER LEVEL ${requiredLevel} REQUIRED` : certCount > 0 ? `UNLOCKED · ${certCount} IN INVENTORY` : "NOT OWNED · PURCHASE IN SHOWROOM"}
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5 pt-1 border-t border-white/10">
                          {isEquipped ? (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                removeSpecializedPart(selectedCar.id, spec.id);
                                showToast(`Unmounted ${spec.name}.`);
                              }}
                              className="w-full py-1.5 rounded-lg bg-emerald-500/20 hover:bg-red-500/25 border border-emerald-400/50 text-emerald-200 hover:text-red-200 text-[10px] font-mono font-bold cursor-pointer"
                            >
                              MOUNTED · UNMOUNT
                            </button>
                          ) : (
                            <>
                              {certCount > 0 && (
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    const res = equipSpecializedPart(selectedCar.id, spec.id, "FREE");
                                    showToast(res.message);
                                  }}
                                  disabled={levelLocked}
                                  className="px-2 py-1 rounded-lg bg-emerald-500 hover:bg-emerald-400 disabled:bg-white/10 disabled:text-slate-500 text-black text-[10px] font-mono font-black cursor-pointer"
                                >
                                  CERT ({certCount})
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setActiveTab("workshop");
                                }}
                                className="flex-1 py-1 px-2 rounded-lg text-[10px] font-mono font-bold flex items-center justify-center gap-1 tabular-nums bg-amber-500/15 hover:bg-amber-500/25 border border-amber-400/40 text-amber-200 cursor-pointer"
                              >
                                <Coins className="w-3 h-3" /> BUY IN SHOWROOM · {spec.costCredits.toLocaleString()} CR
                              </button>

                            </>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </HorizontalScrollRow>
              </div>
            )}

            {topCategory === "performance" && activeSubCategory !== "works_spec" && (
              <HorizontalScrollRow ariaLabel="Performance part upgrades">
                {activeSubCategory === "forced_induction" &&
                  (["None", "Single Turbo", "Twin Turbo", "Supercharger"] as const).map((fiType) => {
                    const isSel = (selectedCar.parts.forcedInduction || "None") === fiType;
                    return (
                      <button
                        key={fiType}
                        type="button"
                        onClick={() => {
                          installPart(selectedCar.id, "forcedInduction", fiType);
                          setInspectedPart({
                            category: "forced_induction",
                            label: fiType === "None" ? "Natural Aspiration" : fiType,
                            variant: fiType,
                            tier: selectedCar.parts.forcedInductionLevel || "Stock"
                          });
                        }}
                        className={`w-44 shrink-0 snap-start p-3 rounded-xl border flex flex-col items-center justify-between gap-2 transition-all cursor-pointer ${
                          isSel
                            ? "border-amber-400 bg-amber-500/20 text-white ring-1 ring-amber-400/40"
                            : "border-white/10 bg-black/45 text-slate-300 hover:border-slate-500"
                        }`}
                      >
                        <div className="w-full h-16 rounded-lg bg-black/80 border border-white/10 flex items-center justify-center overflow-hidden">
                          <Part3DThumbnail
                            category="forced_induction"
                            variant={fiType}
                            tier={selectedCar.parts.forcedInductionLevel}
                            className="w-24 h-14"
                          />
                        </div>
                        <div className="w-full flex items-center justify-between text-[11px] font-mono font-bold">
                          <span className="truncate">{fiType}</span>
                          {isSel && <span className="text-[9px] text-amber-300 font-black">ON</span>}
                        </div>
                      </button>
                    );
                  })}

                {(performancePartsGroups[activeSubCategory] || performancePartsGroups.engine).map((part) => {
                  const currentLvl = (selectedCar.parts[part.key] as string) || "Stock";
                  const fiVariant =
                    activeSubCategory === "forced_induction"
                      ? selectedCar.parts.forcedInduction || "Twin Turbo"
                      : part.label;

                  return (
                    <div
                      key={part.key}
                      onClick={() =>
                        setInspectedPart({
                          category: part.cat3d,
                          label: part.label,
                          variant: fiVariant,
                          tier: currentLvl
                        })
                      }
                      className="w-72 shrink-0 snap-start bg-black/45 hover:bg-black/65 border border-white/10 hover:border-cyan-500/40 p-3 rounded-xl flex flex-col justify-between gap-2.5 cursor-pointer transition-all"
                    >
                      <div className="flex items-center gap-2.5">
                        <div className="w-14 h-11 rounded-lg bg-black/80 border border-white/10 flex items-center justify-center shrink-0 overflow-hidden">
                          <Part3DThumbnail
                            category={part.cat3d}
                            variant={fiVariant}
                            tier={currentLvl}
                            className="w-12 h-10"
                          />
                        </div>
                        <div className="min-w-0">
                          <h4 className="text-xs font-extrabold text-slate-100 truncate">{part.label}</h4>
                          <span className="text-[10px] font-mono font-bold text-cyan-400 uppercase block">
                            Installed: {currentLvl}
                          </span>
                        </div>
                      </div>

                      <div className="grid grid-cols-5 gap-1">
                        {UPGRADE_LEVELS.map((level) => {
                          const isCurrent = currentLvl === level;
                          const cost = partCostMap[level];
                          return (
                            <button
                              key={level}
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                if (isCurrent) return;
                                safeInstallPart(part.key, level, part.label, part.cat3d, fiVariant);
                              }}
                              disabled={isCurrent}
                              title={level !== "Stock" ? `${cost.toLocaleString()} CR` : "Stock"}
                              className={`py-1.5 px-0.5 rounded text-[9px] font-mono border uppercase tracking-tight transition-all cursor-pointer flex flex-col items-center justify-center gap-0.5 ${
                                isCurrent
                                  ? "bg-electric-purple text-white border-electric-purple font-black"
                                  : "bg-black/50 text-slate-300 border-white/10 hover:border-slate-400 hover:text-white"
                              }`}
                            >
                              <span>{level}</span>
                              <span className={`text-[8px] leading-none ${isCurrent ? "text-white/80" : "text-amber-300"}`}>{cost === 0 ? "FREE" : `${cost.toLocaleString()} CR`}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </HorizontalScrollRow>
            )}

            {/* ---------- BODY & AERO TOP CATEGORY ---------- */}
            {topCategory === "body_aero" && (
              <>
                {activeSubCategory === "body_kits" && (
                  <HorizontalScrollRow ariaLabel="Chassis body kits">
                    <button
                      type="button"
                      onClick={() => {
                        updateCosmetics(selectedCar.id, { ...bodyCatalog.defaultBodyCosmetics });
                        showToast(`Applied Factory ${bodyCatalog.bodyArchitectureCode} Body Spec.`);
                      }}
                      className="w-56 shrink-0 snap-start p-3 rounded-xl border border-cyan-500/40 bg-cyan-950/30 hover:bg-cyan-950/50 text-left flex flex-col justify-between gap-1.5 cursor-pointer"
                    >
                      <span className="text-[10px] font-mono font-bold text-cyan-300 uppercase">
                        {bodyCatalog.bodyArchitectureCode} Factory Package
                      </span>
                      <span className="text-xs font-black text-white">{bodyCatalog.bodyTypeTitle}</span>
                      <span className="text-[10px] text-slate-300 line-clamp-2">{bodyCatalog.bodyTypeSummary}</span>
                    </button>

                    {bodyCatalog.bodyKits.map((bk) => {
                      const isSelected = (selectedCar.cosmetics.bodyKit || bodyCatalog.bodyKits[0].name) === bk.name;
                      return (
                        <button
                          key={bk.name}
                          type="button"
                          onClick={() => {
                            updateCosmetics(selectedCar.id, { bodyKit: bk.name });
                            setInspectedPart({
                              category: "bodykit",
                              label: bk.name,
                              variant: `${selectedCar.manufacturer} ${bk.name}`,
                              tier: bk.tag,
                              accentColor: selectedCar.cosmetics.paintColor
                            });
                          }}
                          className={`w-56 shrink-0 snap-start p-3 rounded-xl border text-left flex flex-col justify-between gap-2 transition-all cursor-pointer ${
                            isSelected
                              ? "border-cyan-400 bg-cyan-500/20 text-white ring-1 ring-cyan-400/50"
                              : "border-white/10 hover:border-slate-500 bg-black/45 text-slate-300"
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <Part3DThumbnail
                              category="bodykit"
                              variant={`${selectedCar.manufacturer} ${bk.name}`}
                              accentColor={bodyCatalog.accentColor || "#38bdf8"}
                              className="w-16 h-11 shrink-0"
                            />
                            <span className="text-[9px] font-mono font-black uppercase px-1.5 py-0.5 rounded bg-white/10 text-cyan-300">
                              {bk.tag}
                            </span>
                          </div>
                          <div>
                            <div className="text-xs font-black text-white truncate">{bk.name}</div>
                            <div className="text-[10px] text-slate-400 truncate mt-0.5">{bk.description}</div>
                          </div>
                        </button>
                      );
                    })}
                  </HorizontalScrollRow>
                )}

                {activeSubCategory === "spoilers" &&
                  renderCosmeticPartCards(
                    spoilerChoices,
                    selectedCar.cosmetics.spoiler,
                    (v) => updateCosmetics(selectedCar.id, { spoiler: v }),
                    "spoiler"
                  )}
                {activeSubCategory === "front_bumpers" &&
                  renderCosmeticPartCards(
                    frontBumperChoices,
                    selectedCar.cosmetics.bumperFront,
                    (v) => updateCosmetics(selectedCar.id, { bumperFront: v }),
                    "bumperFront"
                  )}
                {activeSubCategory === "rear_bumpers" &&
                  renderCosmeticPartCards(
                    rearBumperChoices,
                    selectedCar.cosmetics.bumperRear,
                    (v) => updateCosmetics(selectedCar.id, { bumperRear: v }),
                    "bumperRear"
                  )}
                {activeSubCategory === "hoods" &&
                  renderCosmeticPartCards(
                    hoodChoices,
                    selectedCar.cosmetics.hood,
                    (v) => updateCosmetics(selectedCar.id, { hood: v }),
                    "hood"
                  )}
                {activeSubCategory === "side_skirts" &&
                  renderCosmeticPartCards(
                    sideSkirtChoices,
                    selectedCar.cosmetics.sideSkirts,
                    (v) => updateCosmetics(selectedCar.id, { sideSkirts: v }),
                    "sideSkirts"
                  )}
                {activeSubCategory === "canards" &&
                  renderCosmeticPartCards(
                    CANARDS_OPTIONS,
                    selectedCar.cosmetics.canards || "None",
                    (v) => updateCosmetics(selectedCar.id, { canards: v }),
                    "canard"
                  )}
                {activeSubCategory === "splitter_rods" &&
                  renderCosmeticPartCards(
                    SPLITTER_RODS_OPTIONS,
                    selectedCar.cosmetics.splitterRods || "None",
                    (v) => updateCosmetics(selectedCar.id, { splitterRods: v }),
                    "splitterrod"
                  )}
                {activeSubCategory === "mirrors" &&
                  renderCosmeticPartCards(
                    MIRROR_OPTIONS,
                    selectedCar.cosmetics.mirrors,
                    (v) => updateCosmetics(selectedCar.id, { mirrors: v }),
                    "mirror"
                  )}
                {activeSubCategory === "fender_vents" &&
                  renderCosmeticPartCards(
                    FENDER_VENTS_OPTIONS,
                    selectedCar.cosmetics.fenderVents || "None",
                    (v) => updateCosmetics(selectedCar.id, { fenderVents: v }),
                    "fender"
                  )}
              </>
            )}

            {/* ---------- WHEELS & TIRES TOP CATEGORY ---------- */}
            {topCategory === "wheels_tires" && (
              <>
                {activeSubCategory === "rims" &&
                  renderCosmeticPartCards(
                    RIM_STYLES,
                    selectedCar.cosmetics.rimStyle,
                    (v) => updateCosmetics(selectedCar.id, { rimStyle: v }),
                    "wheels",
                    undefined,
                    "#38bdf8"
                  )}

                {activeSubCategory === "rim_lip" && (
                  <HorizontalScrollRow ariaLabel="Outer rim lip colors">
                    {OUTER_RIM_COLORS.map((orc) => {
                      const isSel = selectedCar.cosmetics.outerRimColor === orc;
                      return (
                        <button
                          key={orc}
                          type="button"
                          onClick={() => updateCosmetics(selectedCar.id, { outerRimColor: orc })}
                          className={`w-40 shrink-0 snap-start p-3 rounded-xl border flex items-center gap-2.5 transition-all cursor-pointer ${
                            isSel
                              ? "border-cyan-400 bg-cyan-500/20 text-white"
                              : "border-white/10 hover:border-slate-500 bg-black/45 text-slate-300"
                          }`}
                        >
                          <span
                            className="w-6 h-6 rounded-full border border-white/30 shrink-0"
                            style={{ backgroundColor: orc === "Same as Rim" ? "#94a3b8" : orc }}
                          />
                          <span className="text-[11px] font-mono font-bold truncate">{orc}</span>
                        </button>
                      );
                    })}
                  </HorizontalScrollRow>
                )}

                {activeSubCategory === "calipers" && (
                  <HorizontalScrollRow ariaLabel="Brake caliper finishes">
                    {CALIPER_COLORS.map((cc) => {
                      const isSel = selectedCar.cosmetics.caliperColor === cc;
                      return (
                        <button
                          key={cc}
                          type="button"
                          onClick={() => {
                            updateCosmetics(selectedCar.id, { caliperColor: cc });
                            setInspectedPart({
                              category: "brakes",
                              label: `Brembo ${cc} Caliper`,
                              variant: "Slotted Rotor",
                              tier: "PRO SPEC",
                              accentColor: cc
                            });
                          }}
                          className={`w-40 shrink-0 snap-start p-2.5 rounded-xl border flex flex-col items-center gap-2 transition-all cursor-pointer ${
                            isSel
                              ? "border-red-400 bg-red-500/20 text-white"
                              : "border-white/10 hover:border-slate-500 bg-black/45 text-slate-300"
                          }`}
                        >
                          <Part3DThumbnail category="brakes" variant="Slotted Rotor" accentColor={cc} className="w-16 h-12" />
                          <div className="flex items-center gap-2 text-[10px] font-mono font-bold">
                            <span className="w-3 h-3 rounded-full border border-white/30" style={{ backgroundColor: cc }} />
                            <span>{cc}</span>
                          </div>
                        </button>
                      );
                    })}
                  </HorizontalScrollRow>
                )}

                {activeSubCategory === "brake_rotors" &&
                  renderCosmeticPartCards(
                    BRAKE_ROTOR_STYLES,
                    selectedCar.cosmetics.brakeRotorStyle || "Cross-Drilled Steel",
                    (v) => updateCosmetics(selectedCar.id, { brakeRotorStyle: v }),
                    "brakes",
                    undefined,
                    "#ef4444"
                  )}

                {activeSubCategory === "wheel_hubs" &&
                  renderCosmeticPartCards(
                    WHEEL_HUB_STYLES,
                    selectedCar.cosmetics.wheelHubStyle || "Chrome 5-Lug",
                    (v) => updateCosmetics(selectedCar.id, { wheelHubStyle: v }),
                    "wheelhub",
                    undefined,
                    "#00f0ff"
                  )}

                {activeSubCategory === "tire_styles" &&
                  renderCosmeticPartCards(
                    TIRE_STYLES,
                    selectedCar.cosmetics.tireStyle,
                    (v) => updateCosmetics(selectedCar.id, { tireStyle: v }),
                    "wheels",
                    (ts) => `${selectedCar.cosmetics.rimStyle} ${ts}`,
                    "#00f0ff"
                  )}

                {activeSubCategory === "tire_compound" && (
                  <HorizontalScrollRow ariaLabel="Rubber compound options">
                    {TIRE_COMPOUNDS.map((tc) => {
                      const isSel = selectedCar.cosmetics.tireCompound === tc;
                      return (
                        <button
                          key={tc}
                          type="button"
                          onClick={() => updateCosmetics(selectedCar.id, { tireCompound: tc })}
                          className={`w-56 shrink-0 snap-start p-3 rounded-xl border text-left flex items-center justify-between gap-2 transition-all cursor-pointer ${
                            isSel
                              ? "border-amber-400 bg-amber-500/20 text-white"
                              : "border-white/10 hover:border-slate-500 bg-black/45 text-slate-300"
                          }`}
                        >
                          <span className="text-[11px] font-mono font-bold leading-snug">{tc}</span>
                          {isSel && <Check className="w-4 h-4 text-amber-400 shrink-0" />}
                        </button>
                      );
                    })}
                  </HorizontalScrollRow>
                )}

                {activeSubCategory === "tire_profile" && (
                  <HorizontalScrollRow ariaLabel="Sidewall profile options">
                    {TIRE_PROFILES.map((tp) => {
                      const isSel = selectedCar.cosmetics.tireProfile === tp;
                      return (
                        <button
                          key={tp}
                          type="button"
                          onClick={() => updateCosmetics(selectedCar.id, { tireProfile: tp })}
                          className={`w-52 shrink-0 snap-start p-3 rounded-xl border text-left font-mono text-[11px] font-bold transition-all cursor-pointer ${
                            isSel
                              ? "border-cyan-400 bg-cyan-500/20 text-white"
                              : "border-white/10 hover:border-slate-500 bg-black/45 text-slate-300"
                          }`}
                        >
                          {tp}
                        </button>
                      );
                    })}
                  </HorizontalScrollRow>
                )}

                {activeSubCategory === "tire_width" && (
                  <HorizontalScrollRow ariaLabel="Tire width options">
                    {TIRE_WIDTHS.map((tw) => {
                      const isSel = selectedCar.cosmetics.tireWidth === tw;
                      return (
                        <button
                          key={tw}
                          type="button"
                          onClick={() => updateCosmetics(selectedCar.id, { tireWidth: tw })}
                          className={`w-52 shrink-0 snap-start p-3 rounded-xl border text-left font-mono text-[11px] font-bold transition-all cursor-pointer ${
                            isSel
                              ? "border-purple-400 bg-purple-500/20 text-white"
                              : "border-white/10 hover:border-slate-500 bg-black/45 text-slate-300"
                          }`}
                        >
                          {tw}
                        </button>
                      );
                    })}
                  </HorizontalScrollRow>
                )}

                {activeSubCategory === "burnout_smoke" && (
                  <HorizontalScrollRow ariaLabel="Burnout smoke color options">
                    {TIRE_SMOKE_COLORS.map((smoke) => {
                      const isSel = selectedCar.cosmetics.tireSmokeColor === smoke.hex;
                      return (
                        <button
                          key={smoke.hex}
                          type="button"
                          onClick={() => {
                            updateCosmetics(selectedCar.id, { tireSmokeColor: smoke.hex });
                            setIsBurnoutActive(true);
                          }}
                          className={`w-48 shrink-0 snap-start p-3 rounded-xl border flex items-center justify-between gap-2 font-mono text-[11px] font-bold transition-all cursor-pointer ${
                            isSel
                              ? "border-red-400 bg-red-500/20 text-white"
                              : "border-white/10 hover:border-slate-500 bg-black/45 text-slate-300"
                          }`}
                        >
                          <span className="truncate">{smoke.name}</span>
                          <span
                            className="w-4 h-4 rounded-full border border-white/30 shrink-0"
                            style={{ backgroundColor: smoke.hex }}
                          />
                        </button>
                      );
                    })}
                  </HorizontalScrollRow>
                )}
              </>
            )}

            {/* ---------- EXTERIOR TRIM TOP CATEGORY ---------- */}
            {topCategory === "exterior_trim" && (
              <>
                {activeSubCategory === "roof" &&
                  renderCosmeticPartCards(
                    roofChoices,
                    selectedCar.cosmetics.roof,
                    (v) => updateCosmetics(selectedCar.id, { roof: v }),
                    "roof"
                  )}
                {activeSubCategory === "roof_front" &&
                  renderCosmeticPartCards(
                    roofFrontChoices,
                    selectedCar.cosmetics.roofFront,
                    (v) => updateCosmetics(selectedCar.id, { roofFront: v }),
                    "roof"
                  )}
                {activeSubCategory === "roof_rear" &&
                  renderCosmeticPartCards(
                    roofRearChoices,
                    selectedCar.cosmetics.roofRear,
                    (v) => updateCosmetics(selectedCar.id, { roofRear: v }),
                    "roof"
                  )}
                {activeSubCategory === "trunk" &&
                  renderCosmeticPartCards(
                    trunkChoices,
                    selectedCar.cosmetics.trunk,
                    (v) => updateCosmetics(selectedCar.id, { trunk: v }),
                    "trunk"
                  )}
                {activeSubCategory === "interior_trim" &&
                  renderCosmeticPartCards(
                    INTERIOR_TRIM_OPTIONS,
                    selectedCar.cosmetics.interiorTrim || "Factory Sport",
                    (v) => updateCosmetics(selectedCar.id, { interiorTrim: v }),
                    "interior"
                  )}
                {activeSubCategory === "antenna" &&
                  renderCosmeticPartCards(
                    ANTENNA_OPTIONS,
                    selectedCar.cosmetics.antenna,
                    (v) => updateCosmetics(selectedCar.id, { antenna: v }),
                    "antenna"
                  )}
                {activeSubCategory === "rear_louvers" &&
                  renderCosmeticPartCards(
                    REAR_LOUVERS_OPTIONS,
                    selectedCar.cosmetics.rearLouvers || "None",
                    (v) => updateCosmetics(selectedCar.id, { rearLouvers: v }),
                    "louvers"
                  )}
                {activeSubCategory === "roll_cage" &&
                  renderCosmeticPartCards(
                    ROLL_CAGE_OPTIONS,
                    selectedCar.cosmetics.rollCage || "None",
                    (v) => updateCosmetics(selectedCar.id, { rollCage: v }),
                    "rollcage"
                  )}
                {activeSubCategory === "tow_hook" &&
                  renderCosmeticPartCards(
                    TOW_HOOK_OPTIONS,
                    selectedCar.cosmetics.towHook || "None",
                    (v) => updateCosmetics(selectedCar.id, { towHook: v }),
                    "tow"
                  )}
                {activeSubCategory === "plate_style" &&
                  renderCosmeticPartCards(
                    PLATE_STYLE_OPTIONS,
                    selectedCar.cosmetics.plateStyle || "None",
                    (v) => updateCosmetics(selectedCar.id, { plateStyle: v }),
                    "plate"
                  )}
              </>
            )}

            {/* ---------- PAINT & LIGHTS TOP CATEGORY ---------- */}
            {topCategory === "paint_lights" && (
              <>
                {activeSubCategory === "paint_color" && (
                  <HorizontalScrollRow ariaLabel="Exterior paint swatches">
                    {PAINT_COLORS.map((color) => {
                      const isSel = selectedCar.cosmetics.paintColor === color;
                      return (
                        <button
                          key={color}
                          type="button"
                          onClick={() => updateCosmetics(selectedCar.id, { paintColor: color })}
                          className={`w-28 shrink-0 snap-start p-3 rounded-xl flex flex-col items-center justify-center gap-1.5 border transition-all cursor-pointer ${
                            isSel
                              ? "border-cyan-400 bg-cyan-500/20 text-white"
                              : "border-white/10 hover:border-slate-500 bg-black/45 text-slate-300"
                          }`}
                        >
                          <span
                            className="w-8 h-8 rounded-full border border-white/30 shadow-inner"
                            style={{ backgroundColor: color }}
                          />
                          <span className="text-[10px] font-mono uppercase font-bold">{color}</span>
                        </button>
                      );
                    })}
                  </HorizontalScrollRow>
                )}

                {activeSubCategory === "paint_finish" &&
                  renderCosmeticPartCards(
                    PAINT_FINISHES,
                    selectedCar.cosmetics.paintFinish || "metallic",
                    (v) => updateCosmetics(selectedCar.id, { paintFinish: v as any }),
                    "paint_swatch",
                    undefined,
                    "#38bdf8"
                  )}

                {activeSubCategory === "underglow" &&
                  renderCosmeticPartCards(
                    UNDERGLOW_OPTIONS,
                    selectedCar.cosmetics.underglow,
                    (v) => updateCosmetics(selectedCar.id, { underglow: v }),
                    "underglow",
                    undefined,
                    "#00f0ff"
                  )}

                {activeSubCategory === "headlight_style" &&
                  renderCosmeticPartCards(
                    HEADLIGHT_STYLE_OPTIONS,
                    selectedCar.cosmetics.headlightStyle || "Factory Spec",
                    (v) => updateCosmetics(selectedCar.id, { headlightStyle: v }),
                    "headlight",
                    undefined,
                    "#38bdf8"
                  )}

                {activeSubCategory === "headlights" && (
                  <HorizontalScrollRow ariaLabel="Headlight halo colors">
                    {HEADLIGHT_TINTS.map((tint) => {
                      const isSel = selectedCar.cosmetics.headlights === tint;
                      return (
                        <button
                          key={tint}
                          type="button"
                          onClick={() => updateCosmetics(selectedCar.id, { headlights: tint })}
                          className={`w-44 shrink-0 snap-start p-3 rounded-xl border font-mono text-xs font-bold transition-all cursor-pointer ${
                            isSel
                              ? "border-cyan-400 bg-cyan-500/20 text-white"
                              : "border-white/10 hover:border-slate-500 bg-black/45 text-slate-300"
                          }`}
                        >
                          {tint}
                        </button>
                      );
                    })}
                  </HorizontalScrollRow>
                )}

                {activeSubCategory === "taillights" &&
                  renderCosmeticPartCards(
                    TAILLIGHT_OPTIONS,
                    selectedCar.cosmetics.taillights || "Factory Ruby Red",
                    (v) => updateCosmetics(selectedCar.id, { taillights: v }),
                    "taillight"
                  )}
              </>
            )}

            {/* ---------- DECALS & LIVERY TOP CATEGORY ---------- */}
            {topCategory === "decals_livery" && (
              <>
                {activeSubCategory === "wrap_studio" && (
                  <DragDropDecalEditor
                    vehicle={selectedCar}
                    onUpdateCosmetics={(patch) => updateCosmetics(selectedCar.id, patch)}
                    onNotify={showToast}
                  />
                )}

                {activeSubCategory === "livery_presets" && (
                  <HorizontalScrollRow ariaLabel="Livery presets">
                    {DECAL_PRESET_DESIGNS.map((preset) => {
                      const isActive =
                        (selectedCar.cosmetics.decalPattern || selectedCar.cosmetics.bodyDecals) === preset.pattern &&
                        (selectedCar.cosmetics.decalPrimaryColor || "").toLowerCase() ===
                          preset.primaryColor.toLowerCase();
                      return (
                        <button
                          key={preset.id}
                          type="button"
                          onClick={() => {
                            updateCosmetics(selectedCar.id, {
                              bodyDecals: preset.pattern,
                              decalPattern: preset.pattern,
                              decalPrimaryColor: preset.primaryColor,
                              decalSecondaryColor: preset.secondaryColor,
                              decalPlacement: preset.placement,
                              customDoorText: preset.doorText,
                              doorDecal: `#${preset.doorText}`,
                              windshieldDecal: preset.windshield,
                              mirrors: preset.mirrors,
                              decalScale: preset.scale,
                              decalOpacity: preset.opacity
                            });
                            showToast(`Applied "${preset.name}" livery.`);
                          }}
                          className={`w-60 shrink-0 snap-start p-3 rounded-xl border text-left flex items-center justify-between gap-2 transition-all cursor-pointer ${
                            isActive
                              ? "border-cyan-400 bg-cyan-500/20 text-white"
                              : "border-white/10 hover:border-slate-500 bg-black/45 text-slate-300"
                          }`}
                        >
                          <div className="min-w-0">
                            <div className="text-xs font-black text-white truncate">{preset.name}</div>
                            <div className="text-[10px] font-mono text-slate-400 truncate mt-0.5">
                              {preset.pattern} · #{preset.doorText}
                            </div>
                          </div>
                          <div className="flex items-center gap-1 shrink-0">
                            <span
                              className="w-3.5 h-3.5 rounded-full border border-white/30"
                              style={{ backgroundColor: preset.primaryColor }}
                            />
                            <span
                              className="w-3.5 h-3.5 rounded-full border border-white/30"
                              style={{ backgroundColor: preset.secondaryColor }}
                            />
                          </div>
                        </button>
                      );
                    })}
                  </HorizontalScrollRow>
                )}

                {activeSubCategory === "pattern_layer" && (
                  <HorizontalScrollRow ariaLabel="Decal pattern layer">
                    {Array.from(new Set([...DECAL_PATTERNS, ...BODY_DECALS])).map((pat) => {
                      const activePat = selectedCar.cosmetics.decalPattern || selectedCar.cosmetics.bodyDecals || "None";
                      const isSel = activePat === pat;
                      return (
                        <button
                          key={pat}
                          type="button"
                          onClick={() =>
                            updateCosmetics(selectedCar.id, {
                              bodyDecals: pat,
                              decalPattern: pat
                            })
                          }
                          className={`w-48 shrink-0 snap-start p-3 rounded-xl border text-left font-mono text-xs font-bold transition-all cursor-pointer ${
                            isSel
                              ? "border-cyan-400 bg-cyan-500/20 text-white"
                              : "border-white/10 hover:border-slate-500 bg-black/45 text-slate-300"
                          }`}
                        >
                          {pat}
                        </button>
                      );
                    })}
                  </HorizontalScrollRow>
                )}

                {activeSubCategory === "ink_colors" && (
                  <div className="space-y-2.5">
                    <div>
                      <span className="text-[10px] font-mono text-slate-400 uppercase block mb-1">Primary Ink</span>
                      <HorizontalScrollRow ariaLabel="Primary ink color">
                        {DECAL_INK_COLORS.map((ink) => {
                          const isPrim = (selectedCar.cosmetics.decalPrimaryColor || "#f8fafc") === ink.hex;
                          return (
                            <button
                              key={ink.hex}
                              type="button"
                              onClick={() => updateCosmetics(selectedCar.id, { decalPrimaryColor: ink.hex })}
                              className={`w-40 shrink-0 snap-start p-2.5 rounded-xl border flex items-center gap-2 text-[11px] font-mono font-bold transition-all cursor-pointer ${
                                isPrim
                                  ? "border-cyan-400 bg-cyan-500/20 text-white"
                                  : "border-white/10 bg-black/45 text-slate-300 hover:border-slate-500"
                              }`}
                            >
                              <span
                                className="w-4 h-4 rounded-full border border-white/30 shrink-0"
                                style={{ backgroundColor: ink.hex }}
                              />
                              <span className="truncate">{ink.name}</span>
                            </button>
                          );
                        })}
                      </HorizontalScrollRow>
                    </div>
                    <div>
                      <span className="text-[10px] font-mono text-slate-400 uppercase block mb-1">Secondary Accent</span>
                      <HorizontalScrollRow ariaLabel="Secondary ink color">
                        {DECAL_INK_COLORS.map((ink) => {
                          const isSec = (selectedCar.cosmetics.decalSecondaryColor || "#00f0ff") === ink.hex;
                          return (
                            <button
                              key={ink.hex}
                              type="button"
                              onClick={() => updateCosmetics(selectedCar.id, { decalSecondaryColor: ink.hex })}
                              className={`w-40 shrink-0 snap-start p-2.5 rounded-xl border flex items-center gap-2 text-[11px] font-mono font-bold transition-all cursor-pointer ${
                                isSec
                                  ? "border-purple-400 bg-purple-500/20 text-white"
                                  : "border-white/10 bg-black/45 text-slate-300 hover:border-slate-500"
                              }`}
                            >
                              <span
                                className="w-4 h-4 rounded-full border border-white/30 shrink-0"
                                style={{ backgroundColor: ink.hex }}
                              />
                              <span className="truncate">{ink.name}</span>
                            </button>
                          );
                        })}
                      </HorizontalScrollRow>
                    </div>
                  </div>
                )}

                {activeSubCategory === "door_number" && (
                  <div className="space-y-2.5">
                    <div className="flex flex-wrap items-center gap-2 bg-black/40 border border-white/10 rounded-xl p-2.5">
                      <Type className="w-4 h-4 text-cyan-400 shrink-0" />
                      <input
                        type="text"
                        maxLength={10}
                        placeholder="Custom Door Number / Callsign"
                        value={
                          selectedCar.cosmetics.customDoorText ??
                          (selectedCar.cosmetics.doorDecal !== "NONE" ? selectedCar.cosmetics.doorDecal : "")
                        }
                        onChange={(e) => {
                          const val = e.target.value.toUpperCase();
                          updateCosmetics(selectedCar.id, {
                            customDoorText: val,
                            doorDecal: val || "NONE"
                          });
                        }}
                        className="flex-1 min-w-[180px] bg-black/60 border border-white/15 focus:border-cyan-400 rounded-lg px-3 py-1.5 text-xs font-mono font-bold text-white uppercase focus:outline-none"
                      />
                    </div>
                    <HorizontalScrollRow ariaLabel="Door number presets">
                      {DOOR_DECALS.map((dd) => {
                        const isSel = selectedCar.cosmetics.doorDecal === dd;
                        return (
                          <button
                            key={dd}
                            type="button"
                            onClick={() =>
                              updateCosmetics(selectedCar.id, {
                                doorDecal: dd,
                                customDoorText: dd === "NONE" ? "" : dd
                              })
                            }
                            className={`w-40 shrink-0 snap-start p-2.5 rounded-xl border font-mono text-[11px] font-bold transition-all cursor-pointer ${
                              isSel
                                ? "border-cyan-400 bg-cyan-500/20 text-white"
                                : "border-white/10 hover:border-slate-500 bg-black/45 text-slate-300"
                            }`}
                          >
                            {dd}
                          </button>
                        );
                      })}
                    </HorizontalScrollRow>
                  </div>
                )}

                {activeSubCategory === "scale_placement" && (
                  <HorizontalScrollRow ariaLabel="Scale and zone controls">
                    {[
                      { id: "full", label: "Full Car Wrap" },
                      { id: "hood_roof", label: "Hood & Roof" },
                      { id: "sides", label: "Doors & Sides" },
                      { id: "rear", label: "Rear Deck" }
                    ].map((zone) => {
                      const isZone = (selectedCar.cosmetics.decalPlacement || "full") === zone.id;
                      return (
                        <button
                          key={zone.id}
                          type="button"
                          onClick={() => updateCosmetics(selectedCar.id, { decalPlacement: zone.id as any })}
                          className={`w-44 shrink-0 snap-start p-3 rounded-xl border font-mono text-xs font-bold transition-all cursor-pointer ${
                            isZone
                              ? "border-cyan-400 bg-cyan-500/20 text-white"
                              : "border-white/10 bg-black/45 text-slate-300 hover:border-slate-500"
                          }`}
                        >
                          {zone.label}
                        </button>
                      );
                    })}

                    <div className="w-60 shrink-0 snap-start p-3 rounded-xl border border-white/10 bg-black/45 font-mono text-[11px]">
                      <div className="flex justify-between text-slate-300 mb-1.5">
                        <span>Graphic Scale</span>
                        <span className="text-cyan-300 font-bold">{selectedCar.cosmetics.decalScale ?? 100}%</span>
                      </div>
                      <input
                        type="range"
                        min={60}
                        max={140}
                        step={2}
                        value={selectedCar.cosmetics.decalScale ?? 100}
                        onChange={(e) => updateCosmetics(selectedCar.id, { decalScale: Number(e.target.value) })}
                        className="w-full accent-cyan-400 cursor-pointer"
                      />
                    </div>

                    <div className="w-60 shrink-0 snap-start p-3 rounded-xl border border-white/10 bg-black/45 font-mono text-[11px]">
                      <div className="flex justify-between text-slate-300 mb-1.5">
                        <span>Ink Opacity</span>
                        <span className="text-amber-300 font-bold">{selectedCar.cosmetics.decalOpacity ?? 95}%</span>
                      </div>
                      <input
                        type="range"
                        min={20}
                        max={100}
                        step={5}
                        value={selectedCar.cosmetics.decalOpacity ?? 95}
                        onChange={(e) => updateCosmetics(selectedCar.id, { decalOpacity: Number(e.target.value) })}
                        className="w-full accent-amber-400 cursor-pointer"
                      />
                    </div>
                  </HorizontalScrollRow>
                )}

                {activeSubCategory === "windshield" && (
                  <HorizontalScrollRow ariaLabel="Windshield sunstrip banners">
                    {WINDSHIELD_DECALS.map((ws) => {
                      const isSel = selectedCar.cosmetics.windshieldDecal === ws;
                      return (
                        <button
                          key={ws}
                          type="button"
                          onClick={() => updateCosmetics(selectedCar.id, { windshieldDecal: ws })}
                          className={`w-44 shrink-0 snap-start p-3 rounded-xl border font-mono text-xs font-bold transition-all cursor-pointer ${
                            isSel
                              ? "border-cyan-400 bg-cyan-500/20 text-white"
                              : "border-white/10 hover:border-slate-500 bg-black/45 text-slate-300"
                          }`}
                        >
                          {ws}
                        </button>
                      );
                    })}
                  </HorizontalScrollRow>
                )}

                {activeSubCategory === "window_stickers" && (
                  <div className="space-y-2.5">
                    <HorizontalScrollRow ariaLabel="Window glass tints">
                      {TINT_OPTIONS.map((t) => {
                        const isSel = selectedCar.cosmetics.tint === t;
                        return (
                          <button
                            key={t}
                            type="button"
                            onClick={() => updateCosmetics(selectedCar.id, { tint: t })}
                            className={`w-44 shrink-0 snap-start p-2.5 rounded-xl border font-mono text-[11px] font-bold transition-all cursor-pointer ${
                              isSel
                                ? "border-emerald-400 bg-emerald-400/20 text-white"
                                : "border-white/10 hover:border-slate-500 bg-black/45 text-slate-300"
                            }`}
                          >
                            Tint: {t}
                          </button>
                        );
                      })}
                    </HorizontalScrollRow>
                    <HorizontalScrollRow ariaLabel="Side window decals">
                      {WINDOW_DECALS.map((wd) => {
                        const isSel = selectedCar.cosmetics.windowDecals === wd;
                        return (
                          <button
                            key={wd}
                            type="button"
                            onClick={() => updateCosmetics(selectedCar.id, { windowDecals: wd })}
                            className={`w-44 shrink-0 snap-start p-2.5 rounded-xl border font-mono text-[11px] font-bold transition-all cursor-pointer ${
                              isSel
                                ? "border-purple-400 bg-purple-400/20 text-white"
                                : "border-white/10 hover:border-slate-500 bg-black/45 text-slate-300"
                            }`}
                          >
                            {wd}
                          </button>
                        );
                      })}
                    </HorizontalScrollRow>
                  </div>
                )}
              </>
            )}

            {/* ---------- EXHAUST TOP CATEGORY ---------- */}
            {topCategory === "exhaust" &&
              renderCosmeticPartCards(
                exhaustChoices,
                selectedCar.cosmetics.exhaust,
                (v) => updateCosmetics(selectedCar.id, { exhaust: v }),
                "exhaust",
                undefined,
                "#00f0ff"
              )}

            {/* ---------- SAVED BUILDS TOP CATEGORY ---------- */}
            {topCategory === "saved_designs" && (
              <div className="space-y-3">
                <form onSubmit={handleSaveCurrentDesign} className="grid grid-cols-1 md:grid-cols-12 gap-2">
                  <input
                    type="text"
                    placeholder={`Build name (e.g. ${selectedCar.model} Spec)`}
                    value={newDesignName}
                    onChange={(e) => setNewDesignName(e.target.value)}
                    className="md:col-span-5 bg-black/50 border border-white/10 focus:border-purple-400 rounded-lg px-3 py-2 text-xs text-white placeholder-slate-500 font-mono focus:outline-none"
                  />
                  <input
                    type="text"
                    placeholder="Optional tuning notes..."
                    value={newDesignNotes}
                    onChange={(e) => setNewDesignNotes(e.target.value)}
                    className="md:col-span-5 bg-black/50 border border-white/10 focus:border-cyan-400 rounded-lg px-3 py-2 text-xs text-slate-300 placeholder-slate-600 font-mono focus:outline-none"
                  />
                  <button
                    type="submit"
                    className="md:col-span-2 bg-purple-600 hover:bg-purple-500 text-white font-bold text-xs rounded-lg px-3 py-2 flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Save Build</span>
                  </button>
                </form>

                <HorizontalScrollRow ariaLabel="Saved car builds">
                  {savedDesigns.map((design) => {
                    const isCopied = copiedId === design.id;
                    return (
                      <div
                        key={design.id}
                        className="w-72 shrink-0 snap-start p-3 rounded-xl bg-black/45 border border-white/10 flex flex-col justify-between gap-2.5"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <h4 className="text-xs font-black text-white truncate">{design.name}</h4>
                            <div className="text-[10px] text-slate-400 font-mono truncate">
                              {design.manufacturer} {design.carModel}
                            </div>
                          </div>
                          <span className="text-cyan-300 text-xs font-mono font-black tabular-nums shrink-0">
                            {design.totalCPR} CPR
                          </span>
                        </div>

                        <div className="flex items-center justify-between pt-1 border-t border-white/10">
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => handleCopyDesign(design)}
                              className="px-2 py-1 bg-white/5 hover:bg-white/10 text-slate-300 rounded text-[10px] font-mono flex items-center gap-1 cursor-pointer"
                            >
                              {isCopied ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                              <span>{isCopied ? "Copied" : "JSON"}</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteDesign(design.id, design.name)}
                              className="p-1 bg-white/5 hover:bg-red-950/40 text-slate-400 hover:text-red-400 rounded cursor-pointer"
                              title="Delete build"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>

                          <button
                            type="button"
                            onClick={() => handleLoadDesign(design)}
                            className="px-3 py-1 bg-cyan-500 hover:bg-cyan-400 text-black font-black text-[10px] font-mono rounded-lg uppercase flex items-center gap-1 cursor-pointer"
                          >
                            <BookmarkCheck className="w-3.5 h-3.5" />
                            <span>Load</span>
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </HorizontalScrollRow>
              </div>
            )}

            {/* ---------- TEST DRIVE & 1-MILE DRAG STRIP SPOT ---------- */}
            {topCategory === "drive" && (
              <GarageDriveSpot car={selectedCar} initialMode={driveInitialMode} />
            )}
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* 3. COLLAPSIBLE INSPECTOR & TELEMETRY DRAWERS BENEATH EDITOR           */}
      {/* ===================================================================== */}
      {selectedCar && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <CollapsibleSection
            id="garage-inspector-section"
            title="3D Part Inspector & Powertrain Specs"
            description="Rotate the currently selected hardware piece and inspect engine/drivetrain ratings."
            summary={`${inspectedPart.label} · ${selectedCar.engineType || "Twin-Turbo V6"}`}
            icon={<SlidersHorizontal className="w-4 h-4" />}
            accent="purple"
            defaultOpen={false}
            bodyClassName="p-4 space-y-3"
          >
            <div className="flex flex-col sm:flex-row items-center gap-3 bg-black/50 border border-white/10 rounded-xl p-3">
              <div className="w-full sm:w-44 h-28 bg-black/85 rounded-lg border border-white/10 overflow-hidden shrink-0">
                <Part3DViewer
                  category={inspectedPart.category}
                  variant={inspectedPart.variant}
                  name={inspectedPart.label}
                  tier={inspectedPart.tier}
                  accentColor={inspectedPart.accentColor}
                  height={112}
                  autoRotate={true}
                  interactive={true}
                  className="w-full h-full"
                />
              </div>
              <div className="flex-1 space-y-1 text-left w-full">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10px] font-mono font-bold text-cyan-400 uppercase flex items-center gap-1">
                    <Box className="w-3 h-3" /> {inspectedPart.tier}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      updateCosmetics(selectedCar.id, {
                        bodyDecals: "None",
                        decalPattern: "None",
                        windshieldDecal: "NONE",
                        windowDecals: "NONE",
                        customStickers: []
                      });
                      showToast("Cleared wrap decals and custom stickers on active car.");
                    }}
                    className="text-[10px] font-mono text-slate-400 hover:text-white flex items-center gap-1 cursor-pointer"
                  >
                    <RotateCcw className="w-3 h-3" /> Clear Wrap
                  </button>
                </div>
                <h4 className="text-sm font-black text-white">{inspectedPart.label}</h4>
                <div className="grid grid-cols-3 gap-2 pt-2 text-center font-mono tabular-nums">
                  <div className="bg-black/40 rounded-lg p-1.5 border border-white/5">
                    <span className="text-[9px] text-slate-400 block">Power</span>
                    <span className="text-xs font-bold text-white">{selectedCar.stats.engine}</span>
                  </div>
                  <div className="bg-black/40 rounded-lg p-1.5 border border-white/5">
                    <span className="text-[9px] text-slate-400 block">Drivetrain</span>
                    <span className="text-xs font-bold text-cyan-300">{selectedCar.stats.drivetrain}</span>
                  </div>
                  <div className="bg-black/40 rounded-lg p-1.5 border border-white/5">
                    <span className="text-[9px] text-slate-400 block">Handling</span>
                    <span className="text-xs font-bold text-emerald-400">{selectedCar.stats.handling}</span>
                  </div>
                </div>
              </div>
            </div>
          </CollapsibleSection>

          <CollapsibleSection
            id="garage-radar-section"
            title="Performance Telemetry Radar"
            description="5-axis breakdown of Acceleration, Top Speed, Braking, Handling, and Aero."
            summary={`${selectedCar.totalCPR} CPR`}
            icon={<Activity className="w-4 h-4" />}
            accent="cyan"
            defaultOpen={false}
            bodyClassName="p-3"
          >
            <VehiclePerformanceRadar vehicle={selectedCar} />
          </CollapsibleSection>
        </div>
      )}
    </div>
  );
}
