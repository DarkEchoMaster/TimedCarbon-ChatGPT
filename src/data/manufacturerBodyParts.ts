/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Manufacturer-Specific Body Types & Bespoke Exterior Body Part Catalogs
 * Keeps dependencies strictly acyclic (types only) so genesisData, Car3DFactory,
 * FactoryShowroomView, and GarageView share consistent manufacturer body architectures.
 */

import { VehicleCosmetics } from "../types";

export interface ManufacturerBodyKitOption {
  name: string;
  tag: string;
  description: string;
  aeroBonus: number;
  handlingBonus: number;
  topSpeedDelta: number;
}

export interface ManufacturerBodyCatalog {
  familyId: string;
  manufacturerName: string;
  manufacturerLabel: string;
  bodyTypeTitle: string;
  bodyArchitectureCode: string;
  bodyTypeSummary: string;
  accentColor: string;
  bodyKits: ManufacturerBodyKitOption[];
  spoilers: string[];
  frontBumpers: string[];
  rearBumpers: string[];
  hoods: string[];
  sideSkirts: string[];
  exhausts: string[];
  isTruck?: boolean;
  trunks?: string[];
  roofs?: string[];
  roofFronts?: string[];
  roofRears?: string[];
  defaultBodyCosmetics: Partial<VehicleCosmetics>;
}

const KESTREL_CATALOG: ManufacturerBodyCatalog = {
  familyId: "kestrel",
  manufacturerName: "Kestrel",
  manufacturerLabel: "Kestrel Motorsport",
  bodyTypeTitle: "GT3 Endurance Carbon Coupe",
  bodyArchitectureCode: "ARCH-GT3-CARBON",
  bodyTypeSummary:
    "Low-drag endurance coupe with louvered front wheel arches, recessed aero side channels, NACA bonnet ducting, and swan-neck downforce mounts.",
  accentColor: "#00f0ff",
  bodyKits: [
    {
      name: "Kestrel Factory GT2",
      tag: "OEM SPEC",
      description: "Balanced endurance carbon aero channels with flush wheel arches.",
      aeroBonus: 3,
      handlingBonus: 2,
      topSpeedDelta: 1
    },
    {
      name: "Kestrel LM-GT3 Widebody",
      tag: "FIA GT3",
      description: "Extended carbon front/rear quarter fenders with louvered brake extractors.",
      aeroBonus: 7,
      handlingBonus: 5,
      topSpeedDelta: -1
    },
    {
      name: "Kestrel Carbon Prototype",
      tag: "TIME ATTACK",
      description: "Full dry-carbon underbody aero package with aggressive diveplanes and bargeboards.",
      aeroBonus: 9,
      handlingBonus: 6,
      topSpeedDelta: -2
    }
  ],
  spoilers: [
    "Kestrel Swan-Neck GT3 Wing",
    "Kestrel Endurance Dual-Plane",
    "Active Hydraulic Wing",
    "Wickerbill Track Spoiler",
    "Carbon Blade",
    "Stock Lip",
    "None"
  ],
  frontBumpers: [
    "Kestrel GT3 Carbon Splitter",
    "Kestrel Twin-Dive Canards",
    "Kestrel Widebody Nose",
    "Time-Attack Splitter Rods",
    "Vented Carbon Whiskers",
    "Stock Bumper"
  ],
  rearBumpers: [
    "Kestrel Venturi Diffuser",
    "Center-Exit Venturi Tunnels",
    "DTM Deep Strake Diffuser",
    "LED Diffuser",
    "Carbon GT Diffuser",
    "Stock Bumper"
  ],
  hoods: [
    "Kestrel NACA Carbon Bonnet",
    "Kestrel Center Louver Hood",
    "Triple Heat Extractors",
    "Forged Carbon Aero Hood",
    "Glass Engine Window",
    "Stock Body"
  ],
  sideSkirts: [
    "Kestrel Bargeboard Carbon",
    "DTM Dual Bargeboards",
    "Venturi Ground-Effect Skirts",
    "Widebody Flare",
    "Carbon Blade Extension",
    "Stock Skirt"
  ],
  exhausts: [
    "Kestrel Center Inconel Twin",
    "Titanium Flame Tip",
    "Quad Carbon Fiber",
    "Center Dual Oval",
    "Dual Chrome"
  ],
  defaultBodyCosmetics: {
    bodyKit: "Kestrel Factory GT2",
    spoiler: "Kestrel Swan-Neck GT3 Wing",
    bumperFront: "Kestrel GT3 Carbon Splitter",
    bumperRear: "Kestrel Venturi Diffuser",
    hood: "Kestrel NACA Carbon Bonnet",
    sideSkirts: "Kestrel Bargeboard Carbon",
    exhaust: "Kestrel Center Inconel Twin",
    roof: "Roof Scoop"
  }
};

const MERCER_CATALOG: ManufacturerBodyCatalog = {
  familyId: "mercer",
  manufacturerName: "Mercer",
  manufacturerLabel: "Mercer Coachbuilders",
  bodyTypeTitle: "Open-Top Heritage Speedster",
  bodyArchitectureCode: "ARCH-SPEEDSTER-1967",
  bodyTypeSummary:
    "Coachbuilt open-cockpit vintage roadster featuring curved pontoon fenders, chrome split windshield stanchions, twin headrest cowls, and polished overrider metalwork.",
  accentColor: "#f59e0b",
  bodyKits: [
    {
      name: "Mercer Coachbuilt Classic",
      tag: "CONCOURS",
      description: "Hand-rolled steel pontoon fenders, chrome trim rings, and clean vintage touring stance.",
      aeroBonus: 1,
      handlingBonus: 3,
      topSpeedDelta: 2
    },
    {
      name: "Mercer Carrera Panamericana",
      tag: "RALLY ROAD",
      description: "Flared historic racing arches, riveted alloy front chin dam, and endurance road lamps.",
      aeroBonus: 4,
      handlingBonus: 5,
      topSpeedDelta: 1
    },
    {
      name: "Mercer Mille Miglia Spec",
      tag: "MONZA WORKS",
      description: "Lightweight alloy speedster tail fairing, twin aero windscreens, and rear luggage rack.",
      aeroBonus: 5,
      handlingBonus: 4,
      topSpeedDelta: 3
    }
  ],
  spoilers: [
    "Mercer Heritage Ducktail",
    "Mercer Chrome Luggage Lip",
    "Mercer Touring Brass Lip",
    "Wickerbill Track Spoiler",
    "Stock Lip",
    "None"
  ],
  frontBumpers: [
    "Mercer Chrome Overrider Bars",
    "Mercer Riveted Chin Dam",
    "Mercer Wire-Mesh Valance",
    "Fog-Light Rally Dam",
    "Stock Bumper"
  ],
  rearBumpers: [
    "Mercer Split Chrome Bumperettes",
    "Mercer Vintage Valance",
    "Mercer Alloy Vent Diffuser",
    "Center-Exit Venturi Tunnels",
    "Stock Bumper"
  ],
  hoods: [
    "Mercer Leather-Strapped Bonnet",
    "Mercer Brass Louvered Hood",
    "Mercer Twin-Bulge Bonnet",
    "Triple Heat Extractors",
    "Stock Body"
  ],
  sideSkirts: [
    "Mercer Chrome Rocker Trim",
    "Mercer Touring Flare",
    "Mercer Alloy Sill Plates",
    "Bolted Street Overfender Sills",
    "Stock Skirt"
  ],
  exhausts: [
    "Mercer Twin Megaphone Chrome",
    "Mercer Lake-Pipe Side Exit",
    "Center Dual Oval",
    "Dual Chrome"
  ],
  defaultBodyCosmetics: {
    bodyKit: "Mercer Coachbuilt Classic",
    spoiler: "Mercer Heritage Ducktail",
    bumperFront: "Mercer Chrome Overrider Bars",
    bumperRear: "Mercer Split Chrome Bumperettes",
    hood: "Mercer Leather-Strapped Bonnet",
    sideSkirts: "Mercer Chrome Rocker Trim",
    exhaust: "Mercer Twin Megaphone Chrome",
    roof: "Stock Body"
  }
};

const TETSUO_CATALOG: ManufacturerBodyCatalog = {
  familyId: "tetsuo",
  manufacturerName: "Tetsuo",
  manufacturerLabel: "Tetsuo Heavy Works",
  bodyTypeTitle: "Touge Time-Attack Widebody Coupe",
  bodyArchitectureCode: "ARCH-JDM-FASTBACK",
  bodyTypeSummary:
    "Street-to-Tsukuba rotary & turbo coupe with bolted wide overfenders, deep front-mount intercooler opening, and chassis-mounted aero stays.",
  accentColor: "#ec4899",
  bodyKits: [
    {
      name: "Tetsuo Street Aero",
      tag: "WANGAN",
      description: "Clean factory coupe skirts with deep intercooler air dam.",
      aeroBonus: 3,
      handlingBonus: 3,
      topSpeedDelta: 2
    },
    {
      name: "Tetsuo Riveted Pandem Kit",
      tag: "WIDEBODY",
      description: "Bolted +65mm blistered overfenders and extended side underboards.",
      aeroBonus: 6,
      handlingBonus: 6,
      topSpeedDelta: -1
    },
    {
      name: "Tetsuo Tsukuba Time-Attack",
      tag: "TIME ATTACK",
      description: "Ultra-aggressive twin diveplanes, reverse-vented hood, and rear sharkfin diffuser.",
      aeroBonus: 9,
      handlingBonus: 7,
      topSpeedDelta: -2
    }
  ],
  spoilers: [
    "Tetsuo Chassis-Mount GT Wing",
    "Tetsuo Wangan Ducktail",
    "Wickerbill Track Spoiler",
    "Hyper TimeAttack",
    "Carbon Blade",
    "None"
  ],
  frontBumpers: [
    "Tetsuo FMIC Cutout Bumper",
    "Tetsuo Twin Canards",
    "Tetsuo Bosozoku Chin",
    "Time-Attack Splitter Rods",
    "Stock Bumper"
  ],
  rearBumpers: [
    "Tetsuo Sharkfin Diffuser",
    "Widebody Rear Aero Fins",
    "LED Diffuser",
    "Carbon GT Diffuser",
    "Stock Bumper"
  ],
  hoods: [
    "Tetsuo Reverse-Vented Hood",
    "Triple Heat Extractors",
    "Vented Carbon",
    "Double Scoop",
    "Stock Body"
  ],
  sideSkirts: [
    "Tetsuo Carbon Side Underboard",
    "Bolted Street Overfender Sills",
    "Widebody Flare",
    "Carbon Blade Extension",
    "Stock Skirt"
  ],
  exhausts: [
    "Tetsuo Burnt-Ti Cannon",
    "Titanium Flame Tip",
    "Quad Carbon Fiber",
    "Flame Thrower Straight"
  ],
  defaultBodyCosmetics: {
    bodyKit: "Tetsuo Riveted Pandem Kit",
    spoiler: "Tetsuo Chassis-Mount GT Wing",
    bumperFront: "Tetsuo FMIC Cutout Bumper",
    bumperRear: "Tetsuo Sharkfin Diffuser",
    hood: "Tetsuo Reverse-Vented Hood",
    sideSkirts: "Tetsuo Carbon Side Underboard",
    exhaust: "Tetsuo Burnt-Ti Cannon"
  }
};

const VETTORI_CATALOG: ManufacturerBodyCatalog = {
  familyId: "vettori",
  manufacturerName: "Vettori",
  manufacturerLabel: "Vettori Automobili",
  bodyTypeTitle: "Mid-Engine V12 Wedge Exotic",
  bodyArchitectureCode: "ARCH-ITALIAN-V12",
  bodyTypeSummary:
    "Cab-forward mid-engine exotic sculpted around twin flying C-pillar buttresses, louvered V12 glass engine bay, and deep side cooling intakes.",
  accentColor: "#ef4444",
  bodyKits: [
    {
      name: "Vettori Stradale Corsa",
      tag: "STRADALE",
      description: "Wind-tunnel honed carbon splitter and clean sculpted wedge flanks.",
      aeroBonus: 4,
      handlingBonus: 4,
      topSpeedDelta: 2
    },
    {
      name: "Vettori Competizione Wide",
      tag: "CORSA GT",
      description: "Extended LM rear diffuser tunnels, fender louvers, and wide track stance.",
      aeroBonus: 8,
      handlingBonus: 5,
      topSpeedDelta: 0
    }
  ],
  spoilers: [
    "Vettori Active Swan Wing",
    "Active Hydraulic Wing",
    "GT Wing",
    "Carbon Blade",
    "Stock Lip",
    "None"
  ],
  frontBumpers: [
    "Vettori Scuderia Carbon Nose",
    "Vented Carbon Whiskers",
    "Twin Canards",
    "Carbon Splitter",
    "Stock Bumper"
  ],
  rearBumpers: [
    "Vettori Venturi Tunnel Diffuser",
    "Center-Exit Venturi Tunnels",
    "LED Diffuser",
    "Carbon GT Diffuser",
    "Stock Bumper"
  ],
  hoods: [
    "Glass Engine Window",
    "Vettori Frunk Extractor Carbon",
    "Forged Carbon Aero Hood",
    "Vented Carbon",
    "Stock Body"
  ],
  sideSkirts: [
    "Vettori Intake Aero Blades",
    "Venturi Ground-Effect Skirts",
    "Carbon Blade Extension",
    "Widebody Flare",
    "Stock Skirt"
  ],
  exhausts: [
    "Vettori Center Quad Inconel",
    "Center Dual Oval",
    "Titanium Flame Tip",
    "Quad Carbon Fiber",
    "Dual Chrome"
  ],
  defaultBodyCosmetics: {
    bodyKit: "Vettori Stradale Corsa",
    spoiler: "Vettori Active Swan Wing",
    bumperFront: "Vettori Scuderia Carbon Nose",
    bumperRear: "Vettori Venturi Tunnel Diffuser",
    hood: "Glass Engine Window",
    sideSkirts: "Vettori Intake Aero Blades",
    exhaust: "Vettori Center Quad Inconel"
  }
};

const CALIBER_CATALOG: ManufacturerBodyCatalog = {
  familyId: "caliber",
  manufacturerName: "Caliber",
  manufacturerLabel: "Caliber Detroit Trucks",
  bodyTypeTitle: "Street-Muscle V8 Sport Pickup",
  bodyArchitectureCode: "ARCH-SPORT-PICKUP",
  isTruck: true,
  bodyTypeSummary:
    "Lowered wide-stance Detroit V8 sport pickup featuring a chiseled shaker hood, single/extended cab, stepside muscular rear haunches, and street tonneau bed.",
  accentColor: "#f97316",
  bodyKits: [
    {
      name: "Caliber Street Stepside",
      tag: "STREET TRUCK",
      description: "Sculpted stepside rear fenders, lowered sport stance, and clean flush street roll pan.",
      aeroBonus: 3,
      handlingBonus: 4,
      topSpeedDelta: 3
    },
    {
      name: "Caliber Widebody Hauler",
      tag: "WIDEBODY V8",
      description: "Blistered +70mm street-truck fender arches, chin aero splitter, and flared bed rails.",
      aeroBonus: 6,
      handlingBonus: 6,
      topSpeedDelta: 1
    },
    {
      name: "Caliber Slam-Spec Baja",
      tag: "PRO TRUCK",
      description: "Track-tuned lowered truck kit with vented fender louvers and bed-rail aero wing brackets.",
      aeroBonus: 8,
      handlingBonus: 7,
      topSpeedDelta: 0
    }
  ],
  spoilers: [
    "Caliber Tailgate Wickerbill",
    "Caliber Cab-Top Aero Wing",
    "Caliber Bed-Rail Carbon GT Wing",
    "Caliber Sport Rollbar + Twin Spots",
    "Baja Chase Rack w/ Angled Spare",
    "None"
  ],
  frontBumpers: [
    "Caliber Street Chin Splitter",
    "Caliber Ram-Air Deep Valance",
    "Caliber Chrome Split Overrider",
    "Caliber Pre-Runner Bull Bar",
    "Stock Bumper"
  ],
  rearBumpers: [
    "Caliber Step-Notch Roll Pan",
    "Caliber Twin-Cutout Street Diffuser",
    "Caliber Heavy Steel Step Bumper",
    "Stock Bumper"
  ],
  hoods: [
    "Caliber Shaker Blower Scoop",
    "Caliber Supercharged Power Bulge",
    "Caliber Dual Cowl Louver Hood",
    "Vented Carbon",
    "Stock Body"
  ],
  sideSkirts: [
    "Caliber Stepside Ground Flanks",
    "Caliber Twin-Pipe Side Rocker",
    "Caliber Brushed Alloy Step Bars",
    "Stock Skirt"
  ],
  exhausts: [
    "Caliber Side-Exit Stepside Tips",
    "Caliber Twin Behind-Cab Smokestacks",
    "Caliber Quad Chrome Tailpipes",
    "Caliber Center Dual Oval"
  ],
  trunks: [
    "Hard Trifold Tonneau",
    "Carbon Aero Fastback Tonneau",
    "Open Ribbed Bedliner",
    "Diamond-Plate Toolbox",
    "Bed-Mounted Full Spare"
  ],
  roofs: [
    "Carbon Cab Roof",
    "Panoramic Cab Glass",
    "Cab Roof Air Scoop",
    "Stock Body"
  ],
  roofFronts: [
    "Sunvisor Cab Shield",
    "Twin Amber Cab Markers",
    "LED Slim Cab Lightbar",
    "None"
  ],
  roofRears: [
    "Cab Spoiler Fin",
    "Vortex Generators",
    "None"
  ],
  defaultBodyCosmetics: {
    bodyKit: "Caliber Street Stepside",
    spoiler: "Caliber Tailgate Wickerbill",
    bumperFront: "Caliber Street Chin Splitter",
    bumperRear: "Caliber Twin-Cutout Street Diffuser",
    hood: "Caliber Shaker Blower Scoop",
    sideSkirts: "Caliber Stepside Ground Flanks",
    exhaust: "Caliber Side-Exit Stepside Tips",
    trunk: "Hard Trifold Tonneau",
    roof: "Carbon Cab Roof",
    roofFront: "Sunvisor Cab Shield",
    roofRear: "Cab Spoiler Fin"
  }
};

const KYBER_CATALOG: ManufacturerBodyCatalog = {
  familyId: "kyber",
  manufacturerName: "Kyber",
  manufacturerLabel: "Kyber Hyperlabs",
  bodyTypeTitle: "Active-Aero Monolith Hyper-EV",
  bodyArchitectureCode: "ARCH-CYBER-EV",
  bodyTypeSummary:
    "Razor-edged zero-drag cyber hypercar wrapped around a panoramic canopy visor, glowing dorsal energy spine, and aero wheel turbine shrouds.",
  accentColor: "#06b6d4",
  bodyKits: [
    {
      name: "Kyber Monolith Aero",
      tag: "ZERO DRAG",
      description: "Flush cyber body panels with active undertray channels and turbine covers.",
      aeroBonus: 6,
      handlingBonus: 5,
      topSpeedDelta: 4
    },
    {
      name: "Kyber Overdrive Wide-Spec",
      tag: "CYBER TRACK",
      description: "Extended vector ground-effect skirts and twin-tier plasma airbrake wing.",
      aeroBonus: 9,
      handlingBonus: 6,
      topSpeedDelta: 1
    }
  ],
  spoilers: [
    "Kyber Active Plasma Wing",
    "Active Hydraulic Wing",
    "Hyper TimeAttack",
    "Carbon Blade",
    "None"
  ],
  frontBumpers: [
    "Kyber Vector Air-Curtain Nose",
    "Vented Carbon Whiskers",
    "Twin Canards",
    "Carbon Splitter",
    "Stock Bumper"
  ],
  rearBumpers: [
    "Kyber Photon Venturi Diffuser",
    "DTM Deep Strake Diffuser",
    "LED Diffuser",
    "Carbon GT Diffuser",
    "Stock Bumper"
  ],
  hoods: [
    "Kyber Sealed Aero Nose",
    "Center NACA Duct Hood",
    "Vented Carbon",
    "Glass Engine Window",
    "Stock Body"
  ],
  sideSkirts: [
    "Kyber Ground-Effect Blades",
    "Venturi Ground-Effect Skirts",
    "Carbon Blade Extension",
    "Widebody Flare",
    "Stock Skirt"
  ],
  exhausts: [
    "Kyber Plasma Vent Ports",
    "Titanium Flame Tip",
    "Quad Carbon Fiber",
    "Center Dual Oval"
  ],
  defaultBodyCosmetics: {
    bodyKit: "Kyber Monolith Aero",
    spoiler: "Kyber Active Plasma Wing",
    bumperFront: "Kyber Vector Air-Curtain Nose",
    bumperRear: "Kyber Photon Venturi Diffuser",
    hood: "Kyber Sealed Aero Nose",
    sideSkirts: "Kyber Ground-Effect Blades",
    exhaust: "Kyber Plasma Vent Ports"
  }
};

const BRUCKNER_CATALOG: ManufacturerBodyCatalog = {
  familyId: "bruckner",
  manufacturerName: "Bruckner",
  manufacturerLabel: "Bruckner Motorsport",
  bodyTypeTitle: "Rear-Engine Boxer Track RS",
  bodyArchitectureCode: "ARCH-BOXER-RS",
  bodyTypeSummary:
    "Iconic sloped fastback silhouette with prominent sculpted front fender tubes, rear-mounted flat-six cooling deck, and Weissach swan-neck wing.",
  accentColor: "#10b981",
  bodyKits: [
    {
      name: "Bruckner Touring Fastback",
      tag: "CUP SPEC",
      description: "Sculpted classic boxer silhouette with subtle ducktail deck.",
      aeroBonus: 4,
      handlingBonus: 5,
      topSpeedDelta: 2
    },
    {
      name: "Bruckner Weissach RSR Widebody",
      tag: "RSR TRACK",
      description: "Vented front RS fenders, deep center radiator splitter, and wide rear hips.",
      aeroBonus: 8,
      handlingBonus: 8,
      topSpeedDelta: -1
    }
  ],
  spoilers: [
    "Bruckner Weissach Swan-Neck Wing",
    "Wickerbill Track Spoiler",
    "Ducktail",
    "GT Wing",
    "Stock Lip"
  ],
  frontBumpers: [
    "Bruckner RS Louvered Front Lip",
    "Time-Attack Splitter Rods",
    "Twin Canards",
    "Carbon Splitter",
    "Stock Bumper"
  ],
  rearBumpers: [
    "Bruckner RSR Center-Exit Diffuser",
    "DTM Deep Strake Diffuser",
    "Carbon GT Diffuser",
    "LED Diffuser",
    "Stock Bumper"
  ],
  hoods: [
    "Bruckner NACA Carbon Bonnet",
    "Triple Heat Extractors",
    "Vented Carbon",
    "Stock Body"
  ],
  sideSkirts: [
    "Bruckner RS Side Aero Ducts",
    "DTM Dual Bargeboards",
    "Carbon Blade Extension",
    "Stock Skirt"
  ],
  exhausts: [
    "Bruckner Center Titanium Twin",
    "Titanium Flame Tip",
    "Quad Carbon Fiber",
    "Dual Chrome"
  ],
  defaultBodyCosmetics: {
    bodyKit: "Bruckner Weissach RSR Widebody",
    spoiler: "Bruckner Weissach Swan-Neck Wing",
    bumperFront: "Bruckner RS Louvered Front Lip",
    bumperRear: "Bruckner RSR Center-Exit Diffuser",
    hood: "Bruckner NACA Carbon Bonnet",
    sideSkirts: "Bruckner RS Side Aero Ducts",
    exhaust: "Bruckner Center Titanium Twin"
  }
};

const ECHELON_CATALOG: ManufacturerBodyCatalog = {
  familyId: "echelon",
  manufacturerName: "Echelon",
  manufacturerLabel: "Echelon Works",
  bodyTypeTitle: "Le Mans LMH Closed Prototype",
  bodyArchitectureCode: "ARCH-LMH-PROTO",
  bodyTypeSummary:
    "Endurance Hypercar prototype with towering front/rear wheel-arch pontoons, teardrop canopy pod, and central carbon dorsal sharkfin.",
  accentColor: "#34d399",
  bodyKits: [
    {
      name: "Echelon Le Mans Low-Drag",
      tag: "LMH SARTHE",
      description: "Long-tail prototype fairings sculpted for 235+ MPH Mulsanne straights.",
      aeroBonus: 7,
      handlingBonus: 6,
      topSpeedDelta: 4
    },
    {
      name: "Echelon High-Downforce Spec",
      tag: "EVO AERO",
      description: "Dual diveplane front pontoon fenders and tall central sharkfin wing bridge.",
      aeroBonus: 10,
      handlingBonus: 8,
      topSpeedDelta: 0
    }
  ],
  spoilers: [
    "Echelon Sharkfin Bridge Wing",
    "Swan-Neck Endurance Wing",
    "Hyper TimeAttack",
    "GT Wing",
    "None"
  ],
  frontBumpers: [
    "Echelon LMH Pontoon Splitter",
    "Time-Attack Splitter Rods",
    "Twin Canards",
    "Carbon Splitter",
    "Stock Bumper"
  ],
  rearBumpers: [
    "Echelon Venturi Rain Diffuser",
    "DTM Deep Strake Diffuser",
    "LED Diffuser",
    "Carbon GT Diffuser",
    "Stock Bumper"
  ],
  hoods: [
    "Echelon Twin-Tunnel Carbon Nose",
    "Center NACA Duct Hood",
    "Vented Carbon",
    "Glass Engine Window",
    "Stock Body"
  ],
  sideSkirts: [
    "Echelon Underfloor Floorboards",
    "Venturi Ground-Effect Skirts",
    "Carbon Blade Extension",
    "Widebody Flare"
  ],
  exhausts: [
    "Echelon Top-Exit Inconel",
    "Titanium Flame Tip",
    "Quad Carbon Fiber"
  ],
  defaultBodyCosmetics: {
    bodyKit: "Echelon High-Downforce Spec",
    spoiler: "Echelon Sharkfin Bridge Wing",
    bumperFront: "Echelon LMH Pontoon Splitter",
    bumperRear: "Echelon Venturi Rain Diffuser",
    hood: "Echelon Twin-Tunnel Carbon Nose",
    sideSkirts: "Echelon Underfloor Floorboards",
    exhaust: "Echelon Top-Exit Inconel",
    roof: "Roof Scoop"
  }
};

const ACHERON_CATALOG: ManufacturerBodyCatalog = {
  familyId: "acheron",
  manufacturerName: "Acheron",
  manufacturerLabel: "Acheron Skunkworks",
  bodyTypeTitle: "Faceted Stealth-Fighter Interceptor",
  bodyArchitectureCode: "ARCH-STEALTH-F117",
  bodyTypeSummary:
    "Radar-faceted zero-bevel stealth fuselage featuring chined armor flanks, sawtooth front splitter, and twin canted V-tail vertical stabilizers.",
  accentColor: "#a855f7",
  bodyKits: [
    {
      name: "Acheron Skunkworks Stealth",
      tag: "CHINED FUSELAGE",
      description: "Radar-faceted matte bodywork with twin V-tail rear stabilizers.",
      aeroBonus: 6,
      handlingBonus: 5,
      topSpeedDelta: 3
    },
    {
      name: "Acheron Interceptor Armor",
      tag: "BLACK OPS",
      description: "Armored wide-track fender chines and sawtooth front aero blades.",
      aeroBonus: 9,
      handlingBonus: 7,
      topSpeedDelta: 1
    }
  ],
  spoilers: [
    "Acheron Twin V-Tail Deck",
    "Active Hydraulic Wing",
    "Hyper TimeAttack",
    "Carbon Blade",
    "None"
  ],
  frontBumpers: [
    "Acheron Sawtooth Stealth Splitter",
    "Vented Carbon Whiskers",
    "Twin Canards",
    "Carbon Splitter",
    "Stock Bumper"
  ],
  rearBumpers: [
    "Acheron Stealth Vector Diffuser",
    "DTM Deep Strake Diffuser",
    "LED Diffuser",
    "Carbon GT Diffuser",
    "Stock Bumper"
  ],
  hoods: [
    "Acheron Faceted Louver Bonnet",
    "Forged Carbon Aero Hood",
    "Vented Carbon",
    "Stock Body"
  ],
  sideSkirts: [
    "Acheron Chined Side Armor",
    "DTM Dual Bargeboards",
    "Carbon Blade Extension",
    "Widebody Flare"
  ],
  exhausts: [
    "Acheron Rectangular Stealth Thrusters",
    "Quad Carbon Fiber",
    "Titanium Flame Tip"
  ],
  defaultBodyCosmetics: {
    bodyKit: "Acheron Skunkworks Stealth",
    spoiler: "Acheron Twin V-Tail Deck",
    bumperFront: "Acheron Sawtooth Stealth Splitter",
    bumperRear: "Acheron Stealth Vector Diffuser",
    hood: "Acheron Faceted Louver Bonnet",
    sideSkirts: "Acheron Chined Side Armor",
    exhaust: "Acheron Rectangular Stealth Thrusters"
  }
};

const HELLION_CATALOG: ManufacturerBodyCatalog = {
  familyId: "hellion",
  manufacturerName: "Hellion",
  manufacturerLabel: "Hellion Baja Works",
  bodyTypeTitle: "Baja Trophy 4x4 Utility Pickup",
  bodyArchitectureCode: "ARCH-BAJA-TROPHY",
  isTruck: true,
  bodyTypeSummary:
    "Lifted desert trophy pickup featuring long-travel coilover suspension, tubular steel bull-bar + bash skid plate, roof LED array, and open chase-rack bed.",
  accentColor: "#f43f5e",
  bodyKits: [
    {
      name: "Hellion Baja-X Trophy Wide",
      tag: "TROPHY SPEC",
      description: "High-clearance desert trophy fenders, exposed coilover towers, and armored wheel arches.",
      aeroBonus: 4,
      handlingBonus: 6,
      topSpeedDelta: 2
    },
    {
      name: "Hellion Desert Pre-Runner",
      tag: "BAJA 1000",
      description: "Extended tubular bumper guards, wide flared fiberglass bedside panels, and rally mud flaps.",
      aeroBonus: 5,
      handlingBonus: 7,
      topSpeedDelta: 1
    },
    {
      name: "Hellion Iron Rock-Crawler",
      tag: "UTILITY 4X4",
      description: "Heavy-duty steel fender armor, high-approach bash plate, and side rock sliders.",
      aeroBonus: 3,
      handlingBonus: 8,
      topSpeedDelta: -1
    }
  ],
  spoilers: [
    "Hellion Baja Chase Rack w/ Angled Spare",
    "Hellion Tubular Rollbar + Quad KC Spots",
    "Hellion Desert Tailgate Aero Wing",
    "Caliber Cab-Top Aero Wing",
    "None"
  ],
  frontBumpers: [
    "Hellion Heavy Winch Bull Bar + Skid",
    "Hellion Tubular Desert Pre-Runner",
    "Hellion Exposed Titanium Bash Plate",
    "Hellion Twin-Shackle Ram Bumper",
    "Stock Bumper"
  ],
  rearBumpers: [
    "Hellion High-Clearance Steel Tube",
    "Hellion Recovery Shackles & Bash",
    "Hellion Baja Twin-Cutout Bumper",
    "Stock Bumper"
  ],
  hoods: [
    "Hellion Trophy Ram-Air Cowl",
    "Hellion Triple Desert Louver Hood",
    "Hellion Twin-Fan Extractor Bonnet",
    "Blower Cutout Scoop",
    "Stock Body"
  ],
  sideSkirts: [
    "Hellion Tubular Rock Sliders",
    "Hellion Heavy Nerf Step Bars",
    "Hellion Flared Beadlock Sills",
    "Stock Skirt"
  ],
  exhausts: [
    "Hellion Twin Vertical Smokestacks",
    "Hellion High-Clearance Baja Dump",
    "Hellion Side-Exit Desert Pipes",
    "Flame Thrower Straight"
  ],
  trunks: [
    "Bed-Mounted Full Spare",
    "Open Ribbed Bedliner",
    "Diamond-Plate Toolbox",
    "Hard Trifold Tonneau",
    "Carbon Aero Fastback Tonneau"
  ],
  roofs: [
    "Expedition Overland Rack",
    "Cab Roof Air Scoop",
    "Carbon Cab Roof",
    "Stock Body"
  ],
  roofFronts: [
    "LED Baja Roof Lightbar",
    "Quad Amber Desert Pods",
    "Sunvisor Cab Shield",
    "None"
  ],
  roofRears: [
    "Twin Whip Trail Antennas",
    "Center Dorsal Fin",
    "None"
  ],
  defaultBodyCosmetics: {
    bodyKit: "Hellion Baja-X Trophy Wide",
    spoiler: "Hellion Baja Chase Rack w/ Angled Spare",
    bumperFront: "Hellion Heavy Winch Bull Bar + Skid",
    bumperRear: "Hellion High-Clearance Steel Tube",
    hood: "Hellion Trophy Ram-Air Cowl",
    sideSkirts: "Hellion Tubular Rock Sliders",
    exhaust: "Hellion Twin Vertical Smokestacks",
    trunk: "Bed-Mounted Full Spare",
    roof: "Expedition Overland Rack",
    roofFront: "LED Baja Roof Lightbar",
    roofRear: "Twin Whip Trail Antennas",
    tireStyle: "Baja Knobby Off-Road",
    rimStyle: "Beadlock Drag Billet"
  }
};

const BRAMWELL_CATALOG: ManufacturerBodyCatalog = {
  familyId: "bramwell",
  manufacturerName: "Bramwell",
  manufacturerLabel: "Bramwell Coachworks",
  bodyTypeTitle: "British Touring Grand Coupe",
  bodyArchitectureCode: "ARCH-BRITISH-GT",
  bodyTypeSummary:
    "Long-bonnet grand tourer featuring a wide chrome-surround oval mesh grille, sweeping side fender strakes, and refined rear-set fastback cabin.",
  accentColor: "#38bdf8",
  bodyKits: [
    {
      name: "Bramwell Vantage Touring",
      tag: "GT TOURING",
      description: "Sculpted aluminum touring fenders and signature oval mesh grille.",
      aeroBonus: 3,
      handlingBonus: 4,
      topSpeedDelta: 2
    },
    {
      name: "Bramwell GT3AMR Carbon Pack",
      tag: "AMR TRACK",
      description: "Deep carbon splitter, fender gill vents, and swan-mount endurance wing.",
      aeroBonus: 7,
      handlingBonus: 6,
      topSpeedDelta: 0
    }
  ],
  spoilers: [
    "Bramwell Touring Swan Wing",
    "Active Hydraulic Wing",
    "Carbon Blade",
    "Ducktail",
    "Stock Lip"
  ],
  frontBumpers: [
    "Bramwell Oval Mesh Carbon Valance",
    "Vented Carbon Whiskers",
    "Carbon Splitter",
    "Twin Canards",
    "Stock Bumper"
  ],
  rearBumpers: [
    "Bramwell Twin-Tunnel GT Diffuser",
    "Center-Exit Venturi Tunnels",
    "Carbon GT Diffuser",
    "Stock Bumper"
  ],
  hoods: [
    "Bramwell Clamshell Louvered Bonnet",
    "Triple Heat Extractors",
    "Vented Carbon",
    "Stock Body"
  ],
  sideSkirts: [
    "Bramwell Fender-Strake Carbon Skirts",
    "Venturi Ground-Effect Skirts",
    "Carbon Blade Extension",
    "Stock Skirt"
  ],
  exhausts: [
    "Bramwell Quad Titanium Touring",
    "Quad Carbon Fiber",
    "Center Dual Oval",
    "Dual Chrome"
  ],
  defaultBodyCosmetics: {
    bodyKit: "Bramwell Vantage Touring",
    spoiler: "Bramwell Touring Swan Wing",
    bumperFront: "Bramwell Oval Mesh Carbon Valance",
    bumperRear: "Bramwell Twin-Tunnel GT Diffuser",
    hood: "Bramwell Clamshell Louvered Bonnet",
    sideSkirts: "Bramwell Fender-Strake Carbon Skirts",
    exhaust: "Bramwell Quad Titanium Touring"
  }
};

const CELERIS_CATALOG: ManufacturerBodyCatalog = {
  familyId: "celeris",
  manufacturerName: "Celeris",
  manufacturerLabel: "Celeris Atelier",
  bodyTypeTitle: "Longtail Bespoke Hyper-GT",
  bodyArchitectureCode: "ARCH-LONGTAIL-GT",
  bodyTypeSummary:
    "Extended teardrop hyper-GT silhouette optimized for 230+ MPH stability with sweeping boat-tail rear deck and sculpted full-carbon aero channels.",
  accentColor: "#94a3b8",
  bodyKits: [
    {
      name: "Celeris Ghost Tail",
      tag: "BESPOKE",
      description: "Seamless extended longtail rear deck and sleek satin aero trim.",
      aeroBonus: 5,
      handlingBonus: 4,
      topSpeedDelta: 4
    },
    {
      name: "Celeris Sovereign Track",
      tag: "HYPER GT",
      description: "Extended carbon diffuser, fender diveplanes, and top-mount longtail wing.",
      aeroBonus: 8,
      handlingBonus: 6,
      topSpeedDelta: 2
    }
  ],
  spoilers: [
    "Celeris Active Longtail Blade",
    "Active Hydraulic Wing",
    "GT Wing",
    "Carbon Blade",
    "None"
  ],
  frontBumpers: [
    "Celeris Sculpted Carbon Nose",
    "Time-Attack Splitter Rods",
    "Carbon Splitter",
    "Twin Canards",
    "Stock Bumper"
  ],
  rearBumpers: [
    "Celeris Boat-Tail Carbon Diffuser",
    "Center-Exit Venturi Tunnels",
    "LED Diffuser",
    "Carbon GT Diffuser"
  ],
  hoods: [
    "Glass Engine Window",
    "Forged Carbon Aero Hood",
    "Vented Carbon",
    "Stock Body"
  ],
  sideSkirts: [
    "Celeris Flow-Through Aero Sills",
    "Venturi Ground-Effect Skirts",
    "Carbon Blade Extension",
    "Stock Skirt"
  ],
  exhausts: [
    "Celeris Center Quad Titanium",
    "Titanium Flame Tip",
    "Quad Carbon Fiber",
    "Center Dual Oval"
  ],
  defaultBodyCosmetics: {
    bodyKit: "Celeris Ghost Tail",
    spoiler: "Celeris Active Longtail Blade",
    bumperFront: "Celeris Sculpted Carbon Nose",
    bumperRear: "Celeris Boat-Tail Carbon Diffuser",
    hood: "Glass Engine Window",
    sideSkirts: "Celeris Flow-Through Aero Sills",
    exhaust: "Celeris Center Quad Titanium"
  }
};

const KAZE_CATALOG: ManufacturerBodyCatalog = {
  familyId: "kaze",
  manufacturerName: "Kaze",
  manufacturerLabel: "Kaze Street Division",
  bodyTypeTitle: "FR-S / tC Widebody Street Hatch",
  bodyArchitectureCode: "ARCH-KAZE-RWB",
  bodyTypeSummary:
    "Riveted overfender street-tuner hatch & coupe chassis with exposed front bash-bar splitter, vortex hatch wing, and aggressive offset stance.",
  accentColor: "#f97316",
  bodyKits: [
    {
      name: "Kaze Factory RS 1.0 Aero",
      tag: "OEM SPEC",
      description: "Clean street-sport chin lip, side valances, and balanced ducktail boot profile.",
      aeroBonus: 3,
      handlingBonus: 4,
      topSpeedDelta: 1
    },
    {
      name: "Kaze Rocket Bunny V3 Widebody",
      tag: "WIDEBODY",
      description: "Bolt-on blistered fender arches, front diveplanes, and chassis-mount track GT wing.",
      aeroBonus: 7,
      handlingBonus: 6,
      topSpeedDelta: -1
    },
    {
      name: "Kaze Time-Attack Carbon Aero",
      tag: "TRACK SPEC",
      description: "Full dry-carbon front splitter tunnels and high-downforce hatch deck spoiler.",
      aeroBonus: 9,
      handlingBonus: 7,
      topSpeedDelta: 0
    }
  ],
  spoilers: [
    "Kaze Rocket Bunny Ducktail",
    "Kaze Chassis-Mount GT Wing",
    "Wickerbill Track Spoiler",
    "Carbon Blade",
    "None"
  ],
  frontBumpers: [
    "Kaze Exposed Bash-Bar & Splitter",
    "Time-Attack Splitter Rods",
    "Carbon Splitter",
    "Twin Canards",
    "Stock Bumper"
  ],
  rearBumpers: [
    "Kaze Street Cutout Diffuser",
    "Widebody Rear Aero Fins",
    "Carbon GT Diffuser",
    "LED Diffuser"
  ],
  hoods: [
    "Kaze Louvered Drift Hood",
    "Triple Heat Extractors",
    "Vented Carbon",
    "Stock Body"
  ],
  sideSkirts: [
    "Kaze Riveted Wide Skirts",
    "Bolted Street Overfender Sills",
    "Carbon Blade Extension",
    "Stock Skirt"
  ],
  exhausts: [
    "Kaze Burnt Titanium Blast Pipes",
    "Titanium Flame Tip",
    "Quad Carbon Fiber",
    "Flame Thrower Straight"
  ],
  defaultBodyCosmetics: {
    bodyKit: "Kaze Rocket Bunny V3 Widebody",
    spoiler: "Kaze Rocket Bunny Ducktail",
    bumperFront: "Kaze Exposed Bash-Bar & Splitter",
    bumperRear: "Kaze Street Cutout Diffuser",
    hood: "Kaze Louvered Drift Hood",
    sideSkirts: "Kaze Riveted Wide Skirts",
    exhaust: "Kaze Burnt Titanium Blast Pipes"
  }
};

const KRANZ_CATALOG: ManufacturerBodyCatalog = {
  familyId: "kranz",
  manufacturerName: "Kranz",
  manufacturerLabel: "Kranz M Motorsport",
  bodyTypeTitle: "M4 GT3 Hofmeister Touring Coupe",
  bodyArchitectureCode: "ARCH-KRANZ-MGT3",
  bodyTypeSummary:
    "Muscular front-engine Bavarian GT touring silhouette featuring twin kidney grilles, angel-eye DRL halos, Hofmeister-kink C-pillar, and sculpted power-dome hood.",
  accentColor: "#38bdf8",
  bodyKits: [
    {
      name: "Kranz M Competition Carbon Pack",
      tag: "M SPORT",
      description: "Forged carbon M mirror caps, split kidney intake shrouds, and sculpted M rocker panels.",
      aeroBonus: 4,
      handlingBonus: 4,
      topSpeedDelta: 2
    },
    {
      name: "Kranz M4 GT3 Homologation Widebody",
      tag: "FIA GT3",
      description: "Extended box-flare M fenders with louvered wheel-arch vents and swan-neck carbon GT3 wing.",
      aeroBonus: 8,
      handlingBonus: 7,
      topSpeedDelta: 1
    },
    {
      name: "Kranz 3.0 CSL Heritage Aero",
      tag: "CSL SPEC",
      description: "Roofline air deflectors, batmobile rear wing, and deep front motorsport air dam.",
      aeroBonus: 7,
      handlingBonus: 6,
      topSpeedDelta: 3
    }
  ],
  spoilers: [
    "Kranz M4 GT3 Swan-Neck Wing",
    "Swan-Neck Endurance Wing",
    "GT Wing",
    "Ducktail Carbon",
    "None"
  ],
  frontBumpers: [
    "Kranz M4 Twin-Kidney Grille",
    "Vented Carbon Whiskers",
    "Carbon Splitter",
    "Twin Canards",
    "Stock Bumper"
  ],
  rearBumpers: [
    "Kranz M Quad-Valance Carbon Diffuser",
    "DTM Deep Strake Diffuser",
    "Carbon GT Diffuser",
    "LED Diffuser"
  ],
  hoods: [
    "Kranz M Sculpted Power-Dome Hood",
    "Center NACA Duct Hood",
    "Vented Carbon",
    "Stock Body"
  ],
  sideSkirts: [
    "Kranz M Performance Carbon Blades",
    "DTM Dual Bargeboards",
    "Carbon Blade Extension",
    "Stock Skirt"
  ],
  exhausts: [
    "Kranz M Performance Titanium Quad",
    "Quad Carbon Fiber",
    "Titanium Flame Tip",
    "Center Dual Oval"
  ],
  defaultBodyCosmetics: {
    bodyKit: "Kranz M4 GT3 Homologation Widebody",
    spoiler: "Kranz M4 GT3 Swan-Neck Wing",
    bumperFront: "Kranz M4 Twin-Kidney Grille",
    bumperRear: "Kranz M Quad-Valance Carbon Diffuser",
    hood: "Kranz M Sculpted Power-Dome Hood",
    sideSkirts: "Kranz M Performance Carbon Blades",
    exhaust: "Kranz M Performance Titanium Quad"
  }
};

const VERONA_CATALOG: ManufacturerBodyCatalog = {
  familyId: "verona",
  manufacturerName: "Verona",
  manufacturerLabel: "Verona Corse Maranello",
  bodyTypeTitle: "Mid-Engine F1 Berlinetta Wedge",
  bodyArchitectureCode: "ARCH-VERONA-F1",
  bodyTypeSummary:
    "Pininfarina-inspired mid-engine berlinetta with razor-sharp F1 nosecone, flying buttress air channels, transparent V8 engine cover, and twin circular tailpipes.",
  accentColor: "#ef4444",
  bodyKits: [
    {
      name: "Verona Assetto Fiorano Spec",
      tag: "OEM CORSE",
      description: "Lexan rear engine bay window, carbon door cards, and active blown rear winglet.",
      aeroBonus: 5,
      handlingBonus: 5,
      topSpeedDelta: 3
    },
    {
      name: "Verona Pista S-Duct Aero",
      tag: "PISTA SPEC",
      description: "Front nose F1 S-duct pass-through channel, dual side intercooler gills, and blown diffuser.",
      aeroBonus: 8,
      handlingBonus: 7,
      topSpeedDelta: 2
    },
    {
      name: "Verona XX Evoluzione Track Kit",
      tag: "XX CORSE",
      description: "Split shark-fin rear buttress stabilizers, extreme underfloor Venturi floor, and diveplanes.",
      aeroBonus: 10,
      handlingBonus: 8,
      topSpeedDelta: 1
    }
  ],
  spoilers: [
    "Verona XX Active Swan Winglet",
    "Active Hydraulic Wing",
    "Carbon Blade",
    "GT Wing",
    "None"
  ],
  frontBumpers: [
    "Verona F1 S-Duct Nosecone",
    "Vented Carbon Whiskers",
    "Carbon Splitter",
    "Twin Canards",
    "Stock Bumper"
  ],
  rearBumpers: [
    "Verona Active Flap Venturi Diffuser",
    "Center-Exit Venturi Tunnels",
    "Carbon GT Diffuser",
    "LED Diffuser"
  ],
  hoods: [
    "Verona Lexan V8 Glass Deck",
    "Forged Carbon Aero Hood",
    "Glass Engine Window",
    "Vented Carbon"
  ],
  sideSkirts: [
    "Verona Side-Gill Carbon Channels",
    "Venturi Ground-Effect Skirts",
    "Carbon Blade Extension",
    "Stock Skirt"
  ],
  exhausts: [
    "Verona High-Mount Inconel Twin Pipes",
    "Center Dual Oval",
    "Quad Carbon Fiber",
    "Titanium Flame Tip"
  ],
  defaultBodyCosmetics: {
    bodyKit: "Verona Pista S-Duct Aero",
    spoiler: "Verona XX Active Swan Winglet",
    bumperFront: "Verona F1 S-Duct Nosecone",
    bumperRear: "Verona Active Flap Venturi Diffuser",
    hood: "Verona Lexan V8 Glass Deck",
    sideSkirts: "Verona Side-Gill Carbon Channels",
    exhaust: "Verona High-Mount Inconel Twin Pipes"
  }
};

const HOSHINO_CATALOG: ManufacturerBodyCatalog = {
  familyId: "hoshino",
  manufacturerName: "Hoshino",
  manufacturerLabel: "Hoshino Omori Factory",
  bodyTypeTitle: "GT-R Godzilla AWD Coupe",
  bodyArchitectureCode: "ARCH-HOSHINO-GTR",
  bodyTypeSummary:
    "Box-flared twin-turbo Godzilla AWD silhouette with exposed front-mount intercooler (FMIC) grille cutout, NACA bonnet scoops, and signature quad-ring afterburner taillights.",
  accentColor: "#e11d48",
  bodyKits: [
    {
      name: "Hoshino Nismo Street Spec",
      tag: "OMORI OEM",
      description: "Red pinstripe carbon lower aero trim, twin NACA hood ducts, and factory R35 carbon wing.",
      aeroBonus: 4,
      handlingBonus: 5,
      topSpeedDelta: 2
    },
    {
      name: "Hoshino GT3 Nismo Widebody",
      tag: "OMORI GT3",
      description: "Boxed blister fenders, exposed FMIC front cooling mouth, and titanium rear diffuser.",
      aeroBonus: 8,
      handlingBonus: 7,
      topSpeedDelta: 1
    },
    {
      name: "Hoshino Z-Tune / Omori Clubsport",
      tag: "Z-TUNE",
      description: "Carbon vented front fenders, twin-blade GT rear wing, and stripped endurance aero floor.",
      aeroBonus: 9,
      handlingBonus: 8,
      topSpeedDelta: 2
    }
  ],
  spoilers: [
    "Hoshino Nismo Carbon GT Wing",
    "Chassis-Mount GT3 Wing",
    "GT Wing",
    "Carbon Blade",
    "None"
  ],
  frontBumpers: [
    "Hoshino Nismo FMIC Cutout Bumper",
    "Time-Attack Splitter Rods",
    "Carbon Splitter",
    "Twin Canards",
    "Stock Bumper"
  ],
  rearBumpers: [
    "Hoshino Quad-Halo Titanium Diffuser",
    "DTM Deep Strake Diffuser",
    "Carbon GT Diffuser",
    "LED Diffuser"
  ],
  hoods: [
    "Hoshino Twin-NACA Vented Bonnet",
    "Triple Heat Extractors",
    "Vented Carbon",
    "Stock Body"
  ],
  sideSkirts: [
    "Hoshino Red-Pinstripe Skirts",
    "Bolted Street Overfender Sills",
    "Carbon Blade Extension",
    "Stock Skirt"
  ],
  exhausts: [
    "Hoshino Quad Titanium Bazooka",
    "Titanium Flame Tip",
    "Quad Carbon Fiber",
    "Flame Thrower Straight"
  ],
  defaultBodyCosmetics: {
    bodyKit: "Hoshino GT3 Nismo Widebody",
    spoiler: "Hoshino Nismo Carbon GT Wing",
    bumperFront: "Hoshino Nismo FMIC Cutout Bumper",
    bumperRear: "Hoshino Quad-Halo Titanium Diffuser",
    hood: "Hoshino Twin-NACA Vented Bonnet",
    sideSkirts: "Hoshino Red-Pinstripe Skirts",
    exhaust: "Hoshino Quad Titanium Bazooka"
  }
};

export const ALL_MANUFACTURER_BODY_CATALOGS: ManufacturerBodyCatalog[] = [
  KESTREL_CATALOG,
  MERCER_CATALOG,
  TETSUO_CATALOG,
  KAZE_CATALOG,
  KRANZ_CATALOG,
  VERONA_CATALOG,
  HOSHINO_CATALOG,
  VETTORI_CATALOG,
  CALIBER_CATALOG,
  KYBER_CATALOG,
  BRUCKNER_CATALOG,
  ECHELON_CATALOG,
  ACHERON_CATALOG,
  HELLION_CATALOG,
  BRAMWELL_CATALOG,
  CELERIS_CATALOG
];

export function getManufacturerBodyCatalog(
  manufacturer: string = "",
  model: string = ""
): ManufacturerBodyCatalog {
  const m = manufacturer.toLowerCase();
  const mod = model.toLowerCase();

  if (m.includes("kaze") || m.includes("scion") || mod.includes("fr-s") || mod.includes("rocket bunny") || mod.includes("tc time")) {
    return KAZE_CATALOG;
  }
  if (m.includes("kranz") || m.includes("bmw") || mod.includes("m4 gt3") || mod.includes("m3 touring") || mod.includes("bimmer")) {
    return KRANZ_CATALOG;
  }
  if (m.includes("verona") || m.includes("ferrari") || mod.includes("sf90") || mod.includes("488") || mod.includes("pista") || mod.includes("berlinetta")) {
    return VERONA_CATALOG;
  }
  if (m.includes("hoshino") || m.includes("nissan") || mod.includes("gt-r") || mod.includes("skyline") || mod.includes("nismo") || mod.includes("r35") || mod.includes("r34")) {
    return HOSHINO_CATALOG;
  }
  if (m.includes("mercer") || m.includes("belmont") || m.includes("heirloom") || mod.includes("speedster") || mod.includes("classic") || mod.includes("vintage")) {
    return MERCER_CATALOG;
  }
  if (m.includes("echelon") || m.includes("halcyon") || m.includes("valkyrie")) {
    return ECHELON_CATALOG;
  }
  if (m.includes("acheron") || m.includes("vexor") || m.includes("obsidian")) {
    return ACHERON_CATALOG;
  }
  if (m.includes("hellion") || m.includes("riot") || m.includes("renegade") || m.includes("outlaw") || mod.includes("drag")) {
    return HELLION_CATALOG;
  }
  if (
    m.includes("tetsuo") ||
    m.includes("kurogane") ||
    m.includes("shinobi") ||
    m.includes("takumi") ||
    m.includes("kuro") ||
    mod.includes("4-rotor") ||
    mod.includes("ronin") ||
    mod.includes("kaijin") ||
    mod.includes("raijin")
  ) {
    return TETSUO_CATALOG;
  }
  if (m.includes("vettori") || m.includes("bellini") || m.includes("centurion") || m.includes("veloce") || m.includes("lamborghini") || mod.includes("stradale")) {
    return VETTORI_CATALOG;
  }
  if (m.includes("caliber") || m.includes("ironclad") || m.includes("bolt") || m.includes("volt") || mod.includes("thor") || mod.includes("supercharger")) {
    return CALIBER_CATALOG;
  }
  if (
    m.includes("kyber") ||
    m.includes("kinetix") ||
    m.includes("spire") ||
    m.includes("nexus") ||
    mod.includes("tachyon") ||
    mod.includes("zhx") ||
    mod.includes("phantom") ||
    mod.includes("nebula")
  ) {
    return KYBER_CATALOG;
  }
  if (m.includes("bruckner") || m.includes("zeller") || m.includes("enigma") || m.includes("porsche") || mod.includes("boxer") || mod.includes("cyber-9") || mod.includes("weissach")) {
    return BRUCKNER_CATALOG;
  }
  if (m.includes("celeris") || m.includes("mirage") || m.includes("specter") || mod.includes("ghost")) {
    return CELERIS_CATALOG;
  }
  if (m.includes("bramwell") || m.includes("sterling") || m.includes("aura") || m.includes("horizon") || m.includes("aston") || mod.includes("aeon")) {
    return BRAMWELL_CATALOG;
  }
  return KESTREL_CATALOG;
}
