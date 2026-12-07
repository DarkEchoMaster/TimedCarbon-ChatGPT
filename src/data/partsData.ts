/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * 
 * Timed Carbon - Modular Vehicle Parts, Manufacturer Works Specs & Packs System
 */

import {
  SalvagePart,
  VehicleProject,
  ManufacturerSpecializedPart,
  PartPackDefinition,
  CarPackDefinition
} from "../types";
import { resolveCarArchetype } from "../components/VehicleRender";

export const INITIAL_PARTS_INVENTORY: SalvagePart[] = [
  // 1. CHASSIS / FRAMES
  {
    id: "part-chassis-1",
    name: "Kestrel GT3 Carbon Fiber Monocoque",
    category: "chassis",
    rarity: "Legendary",
    manufacturer: "Kestrel",
    compatibleArchetype: "gt3_prototype",
    level: "Exotic",
    cprContribution: 160,
    description: "FIA-homologated carbon-fiber tub designed for maximum torsional rigidity and high-downforce cornering.",
    iconName: "Shield",
    valueCredits: 150000,
    obtainedFrom: "Kestrel R&D Prototype Salvage"
  },
  {
    id: "part-chassis-2",
    name: "Tetsuo JDM Lightweight Steel Frame",
    category: "chassis",
    rarity: "Epic",
    manufacturer: "Tetsuo",
    compatibleArchetype: "jdm_tuner",
    level: "Race",
    cprContribution: 135,
    description: "Seam-welded ultra-lightweight chassis built for lightning-fast weight transfers and drift control.",
    iconName: "Zap",
    valueCredits: 102000,
    obtainedFrom: "Underground Drift Yard"
  },
  {
    id: "part-chassis-3",
    name: "Vettori Mid-Engine Carbon-Titanium Tub",
    category: "chassis",
    rarity: "Legendary",
    manufacturer: "Vettori",
    compatibleArchetype: "italian_super",
    level: "Exotic",
    cprContribution: 175,
    description: "Handcrafted Italian carbon-titanium composite chassis engineered for mid-rear V12 powertrain mounting.",
    iconName: "Shield",
    valueCredits: 180000,
    obtainedFrom: "Exotic Autodrome Salvage"
  },
  {
    id: "part-chassis-4",
    name: "Caliber Striker Hydroformed Boxed Sport-Truck Frame",
    category: "chassis",
    rarity: "Epic",
    manufacturer: "Caliber",
    compatibleArchetype: "truck_sport",
    level: "Race",
    cprContribution: 138,
    description: "Lowered Detroit boxed-rail pickup truck frame with integrated cab roll-cage and anti-squat 4-link bed mounts.",
    iconName: "Shield",
    valueCredits: 93600,
    obtainedFrom: "Detroit Street-Truck Foundry"
  },
  {
    id: "part-chassis-10",
    name: "Hellion Baja-X Chromoly Trophy Truck Spaceframe",
    category: "chassis",
    rarity: "Legendary",
    manufacturer: "Hellion",
    compatibleArchetype: "truck_trophy",
    level: "Exotic",
    cprContribution: 176,
    description: "Desert-rated 4130 chromoly tube pickup spaceframe with 26-inch long-travel wheel wells and rear spare bed cradle.",
    iconName: "Shield",
    valueCredits: 184800,
    obtainedFrom: "Baja 1000 Desert Paddock"
  },
  {
    id: "part-chassis-5",
    name: "Kyber Cyber-Cell Monocoque",
    category: "chassis",
    rarity: "Legendary",
    manufacturer: "Kyber",
    compatibleArchetype: "cyber_hyper",
    level: "Exotic",
    cprContribution: 190,
    description: "Honeycomb graphene cell housing high-voltage solid-state battery packs with integrated active aero conduits.",
    iconName: "Zap",
    valueCredits: 216000,
    obtainedFrom: "Quantum Syndicate Lab"
  },
  {
    id: "part-chassis-6",
    name: "Kaze FR-S Seam-Welded Rocket Bunny Tub",
    category: "chassis",
    rarity: "Epic",
    manufacturer: "Kaze",
    compatibleArchetype: "scion_tuner",
    level: "Race",
    cprContribution: 132,
    description: "Short-wheelbase rear-drive street-drift unibody with chromoly weld-in rollcage and widebody fender mounts.",
    iconName: "Zap",
    valueCredits: 98400,
    obtainedFrom: "SoCal Touge Street Yard"
  },
  {
    id: "part-chassis-7",
    name: "Kranz M4 GT3 CFRP Touring Chassis",
    category: "chassis",
    rarity: "Legendary",
    manufacturer: "Kranz",
    compatibleArchetype: "bmw_gt",
    level: "Exotic",
    cprContribution: 170,
    description: "Carbon-fiber reinforced polymer Bavarian GT3 touring frame engineered for balanced front-mid weight distribution.",
    iconName: "Shield",
    valueCredits: 174000,
    obtainedFrom: "Munich Kranz Motorsport Works"
  },
  {
    id: "part-chassis-8",
    name: "Verona Corse Mid-Engine Carbon Cell",
    category: "chassis",
    rarity: "Legendary",
    manufacturer: "Verona",
    compatibleArchetype: "ferrari_berlinetta",
    level: "Exotic",
    cprContribution: 185,
    description: "Autoclaved Formula-grade carbon monocoque with integrated S-duct nose tunnels and rear buttress bracing.",
    iconName: "Shield",
    valueCredits: 210000,
    obtainedFrom: "Maranello Corse Vault"
  },
  {
    id: "part-chassis-9",
    name: "Hoshino GT-R Omori ATTESA AWD Frame",
    category: "chassis",
    rarity: "Legendary",
    manufacturer: "Hoshino",
    compatibleArchetype: "nissan_gtr",
    level: "Exotic",
    cprContribution: 178,
    description: "Bespoke aluminum-carbon hybrid chassis with twin-transaxle AWD load paths and Nismo structural bonding.",
    iconName: "Shield",
    valueCredits: 194400,
    obtainedFrom: "Yokohama Omori Factory"
  },

  // 2. ENGINES / POWERTRAINS
  {
    id: "part-engine-1",
    name: "3.8L Twin-Turbo V6 Engine Block",
    category: "engine",
    rarity: "Epic",
    manufacturer: "Kestrel",
    engineType: "Twin-Turbo V6",
    level: "Race",
    cprContribution: 220,
    horsepowerBoost: 780,
    description: "Billet aluminum twin-turbo V6 with forged internals, capable of screaming to 8,200 RPM under 2.4 bar boost.",
    iconName: "Flame",
    valueCredits: 168000,
    obtainedFrom: "Kestrel Factory Engine Bay"
  },
  {
    id: "part-engine-2",
    name: "2.6L Quad-Rotor 26B Rotary Engine",
    category: "engine",
    rarity: "Legendary",
    manufacturer: "Tetsuo",
    engineType: "Quad-Rotor Rotary",
    level: "Exotic",
    cprContribution: 240,
    horsepowerBoost: 820,
    description: "Iconic peripheral-port 4-rotor Wankel powerplant revving past 10,500 RPM with legendary bridgeport idle.",
    iconName: "Flame",
    valueCredits: 210000,
    obtainedFrom: "24-Hour Endurance Prototype"
  },
  {
    id: "part-engine-3",
    name: "6.5L Naturally Aspirated V12 Symphony",
    category: "engine",
    rarity: "Legendary",
    manufacturer: "Vettori",
    engineType: "N/A V12",
    level: "Exotic",
    cprContribution: 260,
    horsepowerBoost: 890,
    description: "Naturally aspirated 65° V12 engine featuring titanium conrods, dry-sump lubrication, and 9,200 RPM redline.",
    iconName: "Flame",
    valueCredits: 252000,
    obtainedFrom: "Vettori Prototype Dismantle"
  },
  {
    id: "part-engine-4",
    name: "6.2L Supercharged Hell-Truck HEMI V8 Block",
    category: "engine",
    rarity: "Epic",
    manufacturer: "Caliber",
    engineType: "Supercharged V8",
    level: "Race",
    cprContribution: 235,
    horsepowerBoost: 920,
    description: "Heavy-duty Detroit pickup iron-block V8 topped with a twin-screw blower housing and forged crank.",
    iconName: "Flame",
    valueCredits: 163200,
    obtainedFrom: "Detroit Street-Truck Foundry"
  },
  {
    id: "part-engine-10",
    name: "7.0L Hellion Baja Trophy Twin-Turbo V8",
    category: "engine",
    rarity: "Legendary",
    manufacturer: "Hellion",
    engineType: "Twin-Turbo V8",
    level: "Exotic",
    cprContribution: 262,
    horsepowerBoost: 980,
    description: "Dry-sump desert trophy truck V8 fed by top-mount ceramic twin turbos built to survive full-throttle dunes.",
    iconName: "Flame",
    valueCredits: 258000,
    obtainedFrom: "Baja 1000 Paddock Vault"
  },
  {
    id: "part-engine-5",
    name: "1,900 HP Quad-Inverter Electric Hyperdrive",
    category: "engine",
    rarity: "Legendary",
    manufacturer: "Kyber",
    engineType: "Electric Quad-Motor Hyperdrive",
    level: "Exotic",
    cprContribution: 290,
    horsepowerBoost: 1950,
    description: "Four independent silicon-carbide axial flux permanent magnet motors with vector torque distribution.",
    iconName: "Zap",
    valueCredits: 312000,
    obtainedFrom: "Cyber Dystopia Tech Core"
  },
  {
    id: "part-engine-6",
    name: "2.4L Forged FA24 Boosted Boxer-4",
    category: "engine",
    rarity: "Epic",
    manufacturer: "Kaze",
    engineType: "Turbo Inline-4",
    level: "Race",
    cprContribution: 195,
    horsepowerBoost: 560,
    description: "Closed-deck billet boxer-4 stroker built for 28 PSI big-turbo street drift and time-attack pulls.",
    iconName: "Flame",
    valueCredits: 134400,
    obtainedFrom: "Kaze Street Tuner Vault"
  },
  {
    id: "part-engine-7",
    name: "3.0L S58 Twin-Turbo Straight-Six Block",
    category: "engine",
    rarity: "Legendary",
    manufacturer: "Kranz",
    engineType: "Twin-Turbo V6",
    level: "Exotic",
    cprContribution: 235,
    horsepowerBoost: 790,
    description: "Billet forged-crank Munich twin-turbo inline-six Motorsport unit with 3D-printed cylinder head cooling.",
    iconName: "Flame",
    valueCredits: 201600,
    obtainedFrom: "Kranz Motorsport Bay"
  },
  {
    id: "part-engine-8",
    name: "4.0L F154 Twin-Turbo Flat-Plane V8",
    category: "engine",
    rarity: "Legendary",
    manufacturer: "Verona",
    engineType: "Twin-Turbo V8",
    level: "Exotic",
    cprContribution: 265,
    horsepowerBoost: 920,
    description: "Zero-lag flat-plane crankshaft Maranello V8 screaming to 8,500 RPM with dry-sump titanium valvetrain.",
    iconName: "Flame",
    valueCredits: 270000,
    obtainedFrom: "Verona Prototype Dismantle"
  },
  {
    id: "part-engine-9",
    name: "3.8L VR38DETT Hand-Built Takumi V6",
    category: "engine",
    rarity: "Legendary",
    manufacturer: "Hoshino",
    engineType: "Twin-Turbo V6",
    level: "Exotic",
    cprContribution: 255,
    horsepowerBoost: 885,
    description: "Plasma-sprayed bore twin-turbo Godzilla powerplant hand-assembled in a cleanroom by Omori master builders.",
    iconName: "Flame",
    valueCredits: 246000,
    obtainedFrom: "Hoshino Cleanroom Salvage"
  },

  // 3. FORCED INDUCTION
  {
    id: "part-fi-1",
    name: "Twin Ball-Bearing Garrett Ceramic Turbos",
    category: "forced_induction",
    rarity: "Epic",
    level: "Race",
    cprContribution: 95,
    horsepowerBoost: 180,
    description: "Dual ceramic ball-bearing turbochargers with billet compressor wheels and external 44mm wastegates.",
    iconName: "Flame",
    valueCredits: 90000,
    obtainedFrom: "Speed Shop High-Boost Crate"
  },
  {
    id: "part-fi-2",
    name: "Roots 3.0L High-Helix Supercharger Blower",
    category: "forced_induction",
    rarity: "Epic",
    level: "Race",
    cprContribution: 105,
    horsepowerBoost: 210,
    description: "Positive-displacement twin-screw blower delivering instantaneous boost pressure right off idle.",
    iconName: "Flame",
    valueCredits: 98400,
    obtainedFrom: "Drag Specialist Yard"
  },
  {
    id: "part-fi-3",
    name: "Titanium Individual Velocity Stacks (N/A)",
    category: "forced_induction",
    rarity: "Rare",
    level: "Sport",
    cprContribution: 65,
    horsepowerBoost: 75,
    description: "Harmonically tuned individual throttle bodies offering razor-sharp throttle response and acoustic howl.",
    iconName: "Sparkles",
    valueCredits: 57600,
    obtainedFrom: "Hillclimb Tuning Depot"
  },

  // 4. TRANSMISSION & DRIVELINE
  {
    id: "part-trans-1",
    name: "7-Speed Dual-Clutch F1 Paddle Shift Box",
    category: "transmission",
    rarity: "Legendary",
    level: "Exotic",
    cprContribution: 90,
    description: "Lightning-fast 40-millisecond dual-clutch transmission with launch control staging and rev-matching.",
    iconName: "Gauge",
    valueCredits: 114000,
    obtainedFrom: "GT Championship Paddock"
  },
  {
    id: "part-trans-2",
    name: "6-Speed Dog-Box Sequential Straight-Cut",
    category: "transmission",
    rarity: "Epic",
    level: "Race",
    cprContribution: 80,
    description: "Straight-cut gearset built for clutchless flat-shifting under maximum acceleration loads.",
    iconName: "Gauge",
    valueCredits: 84000,
    obtainedFrom: "Rally Raid Warehouse"
  },

  // 5. SUSPENSION & CHASSIS DYNAMICS
  {
    id: "part-susp-1",
    name: "Multimatic DSSV 3-Way Adjustable Coilovers",
    category: "suspension",
    rarity: "Epic",
    level: "Race",
    cprContribution: 75,
    description: "Spool-valve race dampers with remote nitrogen reservoirs and billet titanium spring perches.",
    iconName: "Sliders",
    valueCredits: 69600,
    obtainedFrom: "Circuit Setup Garage"
  },
  {
    id: "part-susp-2",
    name: "Active Magnetic Dynamic Ride System",
    category: "suspension",
    rarity: "Legendary",
    level: "Exotic",
    cprContribution: 90,
    description: "Magnetorheological fluid dampers reading track surface 1,000 times per second for flat cornering.",
    iconName: "Sliders",
    valueCredits: 106800,
    obtainedFrom: "Hypercar Experimental Hub"
  },

  // 6. BRAKING SYSTEMS
  {
    id: "part-brake-1",
    name: "410mm Carbon-Ceramic Brembo 6-Piston Kit",
    category: "brakes",
    rarity: "Legendary",
    level: "Exotic",
    cprContribution: 85,
    description: "Massive carbon-ceramic matrix discs with forged monobloc calipers resistant to 1,000°C fade.",
    iconName: "Disc",
    valueCredits: 110400,
    obtainedFrom: "Motorsport Brake Depot"
  },
  {
    id: "part-brake-2",
    name: "Slotted Two-Piece Floating Steel Rotors",
    category: "brakes",
    rarity: "Rare",
    level: "Sport",
    cprContribution: 55,
    description: "Curved-vane heat-treated steel rotors paired with high-coefficient race compound pads.",
    iconName: "Disc",
    valueCredits: 50400,
    obtainedFrom: "Street Tuner Shop"
  },

  // 7. AERO & BODYWORK
  {
    id: "part-aero-1",
    name: "Carbon Fiber Super GT Active Blade Wing",
    category: "aero",
    rarity: "Epic",
    level: "Race",
    cprContribution: 70,
    description: "Dual-element swan-neck carbon wing producing 650kg of downforce at 150 MPH with DRS mode.",
    iconName: "Layers",
    valueCredits: 76800,
    obtainedFrom: "Wind Tunnel Testing Lab"
  },
  {
    id: "part-aero-2",
    name: "Kestrel Widebody Flare Kit & LED Venturi Diffuser",
    category: "aero",
    rarity: "Legendary",
    level: "Exotic",
    cprContribution: 85,
    description: "Expanded front and rear track aerodynamic widebody fenders with rear ground-effect tunnels.",
    iconName: "Layers",
    valueCredits: 97200,
    obtainedFrom: "Custom Speed Works"
  },

  // 8. WHEELS & TRACK TIRES
  {
    id: "part-wheel-1",
    name: "Centerlock BBS Super Forged Mesh 20-Inch",
    category: "wheels",
    rarity: "Epic",
    level: "Race",
    cprContribution: 65,
    description: "Ultra-lightweight forged magnesium wheels shod in competition-grade semi-slick sticky rubber.",
    iconName: "CircleDot",
    valueCredits: 66000,
    obtainedFrom: "Racing Rim Supply"
  },
  {
    id: "part-wheel-2",
    name: "Volk Racing TE37 Anodized Bronze Rims",
    category: "wheels",
    rarity: "Rare",
    level: "Sport",
    cprContribution: 50,
    description: "Timeless 6-spoke forged Japanese wheels with reinforced rim lips for track and drift punishment.",
    iconName: "CircleDot",
    valueCredits: 54000,
    obtainedFrom: "Tokyo Underground Import"
  },
  {
    id: "part-engine-flexfuel",
    name: "Kestrel E85 Billet Flex-Fuel Sensor & Rail Kit",
    category: "engine",
    rarity: "Epic",
    manufacturer: "Kestrel",
    level: "Race",
    cprContribution: 128,
    horsepowerBoost: 115,
    description: "Dual-feed anodized fuel rails with optical ethanol analyzer and high-pressure regulator.",
    iconName: "Flame",
    valueCredits: 94800,
    obtainedFrom: "Kestrel Endurance Works"
  },
  {
    id: "part-trans-flywheel",
    name: "Bramwell Ultra-Light Chromoly Flywheel & Twin Clutch",
    category: "transmission",
    rarity: "Epic",
    manufacturer: "Bramwell",
    level: "Race",
    cprContribution: 122,
    description: "Scalloped 4.2 kg billet flywheel with sintered metallic twin-plate clutch pack for instant throttle snap.",
    iconName: "Gauge",
    valueCredits: 81600,
    obtainedFrom: "Silverstone Heritage Works"
  },
  {
    id: "part-susp-controlarms",
    name: "Bruckner Billet Heim-Joint Control Arm Kit",
    category: "suspension",
    rarity: "Legendary",
    manufacturer: "Bruckner",
    level: "Exotic",
    cprContribution: 138,
    description: "CNC-machined aerospace aluminum wishbones with adjustable roll-center geometry.",
    iconName: "Sliders",
    valueCredits: 112800,
    obtainedFrom: "Stuttgart Weissach Lab"
  },
  {
    id: "part-brake-monobloc",
    name: "Vettori Titanium-Piston Carbon-Ceramic Caliper Set",
    category: "brakes",
    rarity: "Legendary",
    manufacturer: "Vettori",
    level: "Exotic",
    cprContribution: 145,
    description: "Forged 6-piston monobloc calipers paired with braided stainless lines and ventilated titanium pistons.",
    iconName: "Disc",
    valueCredits: 134400,
    obtainedFrom: "Modena Track Dept."
  },
  // TRUCK & EXPANDED VARIATION PARTS
  {
    id: "part-susp-baja",
    name: "Hellion 4.0\" Dual-Bypass Baja Trophy Coilovers",
    category: "suspension",
    rarity: "Legendary",
    manufacturer: "Hellion",
    compatibleArchetype: "truck_trophy",
    level: "Exotic",
    cprContribution: 148,
    description: "Triple-bypass external-reservoir nitrogen shocks engineered for 24 inches of trophy truck suspension travel.",
    iconName: "Sliders",
    valueCredits: 141600,
    obtainedFrom: "Ensenada Desert Test Grounds"
  },
  {
    id: "part-susp-caliber-drop",
    name: "Caliber Lowered Billet Sport-Truck Coilover Cradle",
    category: "suspension",
    rarity: "Epic",
    manufacturer: "Caliber",
    compatibleArchetype: "truck_sport",
    level: "Race",
    cprContribution: 124,
    description: "3-inch drop street-pickup billet coilover conversion eliminating wheel-hop under high-torque launches.",
    iconName: "Sliders",
    valueCredits: 91200,
    obtainedFrom: "Detroit Street-Truck Foundry"
  },
  {
    id: "part-aero-baja-chase",
    name: "Hellion Tubular Baja Chase Rack & Winch Bull Bar",
    category: "aero",
    rarity: "Legendary",
    manufacturer: "Hellion",
    compatibleArchetype: "truck_trophy",
    level: "Exotic",
    cprContribution: 132,
    description: "4130 bed-cage chase rack with overhead floodlights, desert bash skid plate, and tubular winch bull bar.",
    iconName: "Layers",
    valueCredits: 117600,
    obtainedFrom: "Baja 1000 Desert Paddock"
  },
  {
    id: "part-aero-caliber-tonneau",
    name: "Caliber Fastback Carbon Tonneau & Tailgate Wickerbill",
    category: "aero",
    rarity: "Epic",
    manufacturer: "Caliber",
    compatibleArchetype: "truck_sport",
    level: "Race",
    cprContribution: 116,
    description: "Sloped dry-carbon bed cover reducing pickup tailgate wake drag paired with an anodized wickerbill lip.",
    iconName: "Layers",
    valueCredits: 86400,
    obtainedFrom: "Wind Tunnel Testing Lab"
  },
  {
    id: "part-wheel-baja-beadlock",
    name: "Hellion 37\" Knobby Baja Method Beadlock Wheel Set",
    category: "wheels",
    rarity: "Legendary",
    manufacturer: "Hellion",
    compatibleArchetype: "truck_trophy",
    level: "Exotic",
    cprContribution: 126,
    description: "Forged Desert-Spec Beadlocks wrapped in deep-lug 37-inch knobby Baja T/A tires for relentless traction.",
    iconName: "CircleDot",
    valueCredits: 109200,
    obtainedFrom: "Ensenada Desert Test Grounds"
  },
  {
    id: "part-wheel-caliber-billet",
    name: "Caliber 22\" Deep-Dish Sport-Truck Forged Wheels",
    category: "wheels",
    rarity: "Epic",
    manufacturer: "Caliber",
    compatibleArchetype: "truck_sport",
    level: "Race",
    cprContribution: 112,
    description: "Staggered 22x12 billet sport-truck wheels paired with wide 335mm street drag radials.",
    iconName: "CircleDot",
    valueCredits: 82800,
    obtainedFrom: "Detroit Drag Strip Yard"
  },
  {
    id: "part-brake-baja-6pot",
    name: "Hellion Heavy-Duty Slotted Trophy 6-Piston Brakes",
    category: "brakes",
    rarity: "Epic",
    manufacturer: "Hellion",
    compatibleArchetype: "truck_trophy",
    level: "Race",
    cprContribution: 114,
    description: "Oversized ventilated rotors with dust-sealed desert piston boots engineered to halt a 2-ton trophy truck.",
    iconName: "Disc",
    valueCredits: 88800,
    obtainedFrom: "Baja 1000 Desert Paddock"
  },
  {
    id: "part-trans-tcase-awd",
    name: "Hellion Billet 4x4 Trophy Transfer Case & 8-Speed Box",
    category: "transmission",
    rarity: "Legendary",
    manufacturer: "Hellion",
    compatibleArchetype: "truck_trophy",
    level: "Exotic",
    cprContribution: 134,
    description: "Gear-driven center transfer case with planetary torque split and desert-grade cooler lines.",
    iconName: "Gauge",
    valueCredits: 122400,
    obtainedFrom: "Baja 1000 Desert Paddock"
  },
  {
    id: "part-fi-caliber-blower",
    name: "Caliber 4.5L Polished Top-Mount Twin-Screw Blower",
    category: "forced_induction",
    rarity: "Legendary",
    manufacturer: "Caliber",
    compatibleArchetype: "truck_sport",
    level: "Exotic",
    cprContribution: 136,
    horsepowerBoost: 245,
    description: "Massive billet supercharger assembly protruding through the truck hood with twin butterfly throttle scoop.",
    iconName: "Flame",
    valueCredits: 127200,
    obtainedFrom: "Detroit Street-Truck Foundry"
  },
  {
    id: "part-susp-street-common",
    name: "Street-Spec Twin-Tube Lowering Springs",
    category: "suspension",
    rarity: "Standard",
    level: "Street",
    cprContribution: 35,
    description: "Progressive-rate street lowering springs offering sharper turn-in without sacrificing daily compliance.",
    iconName: "Sliders",
    valueCredits: 21600,
    obtainedFrom: "Starter Garage Locker"
  },
  {
    id: "part-brake-street-common",
    name: "OEM+ Vented Iron Street Brake Rotors",
    category: "brakes",
    rarity: "Standard",
    level: "Street",
    cprContribution: 32,
    description: "Mill-balanced vented cast-iron discs paired with ceramic low-dust street pads.",
    iconName: "Disc",
    valueCredits: 18000,
    obtainedFrom: "Starter Garage Locker"
  }
];

export const INITIAL_VEHICLE_PROJECTS: VehicleProject[] = [
  {
    id: "proj-1",
    name: "Project: Tetsuo Rotary 787 Demon",
    targetManufacturer: "Tetsuo",
    targetModel: "Type-R 4-Rotor",
    targetEngineType: "Quad-Rotor Rotary",
    description: "Assemble a high-revving 10,500 RPM quad-rotor JDM track demon from lightweight chassis and 26B engine core.",
    difficulty: "Intermediate",
    rewardCPR: 925,
    rewardHP: 820,
    requiredParts: [
      { category: "chassis", name: "Tetsuo JDM Lightweight Steel Frame", partId: "part-chassis-2", isInstalled: true },
      { category: "engine", name: "2.6L Quad-Rotor 26B Rotary Engine", partId: "part-engine-2", isInstalled: true },
      { category: "forced_induction", name: "Titanium Individual Velocity Stacks (N/A)", partId: "part-fi-3", isInstalled: true },
      { category: "transmission", name: "6-Speed Dog-Box Sequential Straight-Cut", partId: "part-trans-2", isInstalled: true },
      { category: "suspension", name: "Multimatic DSSV 3-Way Adjustable Coilovers", partId: "part-susp-1", isInstalled: false },
      { category: "brakes", name: "Slotted Two-Piece Floating Steel Rotors", partId: "part-brake-2", isInstalled: false },
      { category: "aero", name: "Carbon Fiber Super GT Active Blade Wing", partId: "part-aero-1", isInstalled: false },
      { category: "wheels", name: "Volk Racing TE37 Anodized Bronze Rims", partId: "part-wheel-2", isInstalled: true }
    ],
    isCompleted: false
  },
  {
    id: "proj-2",
    name: "Project: Vettori V12 Stradale Hypercar",
    targetManufacturer: "Vettori",
    targetModel: "Stradale V12",
    targetEngineType: "N/A V12",
    description: "Combine a handcrafted carbon-titanium tub with a 6.5L operatic V12 powerplant and F1 dual-clutch gearbox.",
    difficulty: "Master Builder",
    rewardCPR: 945,
    rewardHP: 890,
    requiredParts: [
      { category: "chassis", name: "Vettori Mid-Engine Carbon-Titanium Tub", partId: "part-chassis-3", isInstalled: true },
      { category: "engine", name: "6.5L Naturally Aspirated V12 Symphony", partId: "part-engine-3", isInstalled: true },
      { category: "forced_induction", name: "Titanium Individual Velocity Stacks (N/A)", partId: "part-fi-3", isInstalled: true },
      { category: "transmission", name: "7-Speed Dual-Clutch F1 Paddle Shift Box", partId: "part-trans-1", isInstalled: true },
      { category: "suspension", name: "Active Magnetic Dynamic Ride System", partId: "part-susp-2", isInstalled: true },
      { category: "brakes", name: "410mm Carbon-Ceramic Brembo 6-Piston Kit", partId: "part-brake-1", isInstalled: true },
      { category: "aero", name: "Kestrel Widebody Flare Kit & LED Venturi Diffuser", partId: "part-aero-2", isInstalled: false },
      { category: "wheels", name: "Centerlock BBS Super Forged Mesh 20-Inch", partId: "part-wheel-1", isInstalled: false }
    ],
    isCompleted: false
  },
  {
    id: "proj-3",
    name: "Project: Kyber Tachyon Quantum Hyperdrive",
    targetManufacturer: "Kyber",
    targetModel: "Tachyon Hyperdrive",
    targetEngineType: "Electric Quad-Motor Hyperdrive",
    description: "Construct a 1,950 HP electric hypercar utilizing a graphene cell monocoque and active magnetic suspension.",
    difficulty: "Exotic Prototype",
    rewardCPR: 995,
    rewardHP: 1950,
    requiredParts: [
      { category: "chassis", name: "Kyber Cyber-Cell Monocoque", partId: "part-chassis-5", isInstalled: true },
      { category: "engine", name: "1,900 HP Quad-Inverter Electric Hyperdrive", partId: "part-engine-5", isInstalled: true },
      { category: "forced_induction", name: "Twin Ball-Bearing Garrett Ceramic Turbos", partId: "part-fi-1", isInstalled: true },
      { category: "transmission", name: "7-Speed Dual-Clutch F1 Paddle Shift Box", partId: "part-trans-1", isInstalled: true },
      { category: "suspension", name: "Active Magnetic Dynamic Ride System", partId: "part-susp-2", isInstalled: true },
      { category: "brakes", name: "410mm Carbon-Ceramic Brembo 6-Piston Kit", partId: "part-brake-1", isInstalled: true },
      { category: "aero", name: "Kestrel Widebody Flare Kit & LED Venturi Diffuser", partId: "part-aero-2", isInstalled: true },
      { category: "wheels", name: "Centerlock BBS Super Forged Mesh 20-Inch", partId: "part-wheel-1", isInstalled: true }
    ],
    isCompleted: false
  },
  {
    id: "proj-4",
    name: "Project: Caliber Striker SRT-10 Sport Truck",
    targetManufacturer: "Caliber",
    targetModel: "Caliber Striker SRT-10",
    targetEngineType: "Supercharged V8",
    description: "Build a slammed Detroit street-muscle V8 pickup truck with a 4.5L shaker blower and fastback carbon tonneau.",
    difficulty: "Intermediate",
    rewardCPR: 910,
    rewardHP: 960,
    requiredParts: [
      { category: "chassis", name: "Caliber Striker Hydroformed Boxed Sport-Truck Frame", partId: "part-chassis-4", isInstalled: true },
      { category: "engine", name: "6.2L Supercharged Hell-Truck HEMI V8 Block", partId: "part-engine-4", isInstalled: true },
      { category: "forced_induction", name: "Caliber 4.5L Polished Top-Mount Twin-Screw Blower", partId: "part-fi-caliber-blower", isInstalled: false },
      { category: "transmission", name: "6-Speed Dog-Box Sequential Straight-Cut", partId: "part-trans-2", isInstalled: true },
      { category: "suspension", name: "Caliber Lowered Billet Sport-Truck Coilover Cradle", partId: "part-susp-caliber-drop", isInstalled: true },
      { category: "brakes", name: "Slotted Two-Piece Floating Steel Rotors", partId: "part-brake-2", isInstalled: true },
      { category: "aero", name: "Caliber Fastback Carbon Tonneau & Tailgate Wickerbill", partId: "part-aero-caliber-tonneau", isInstalled: false },
      { category: "wheels", name: "Caliber 22\" Deep-Dish Sport-Truck Forged Wheels", partId: "part-wheel-caliber-billet", isInstalled: false }
    ],
    isCompleted: false
  },
  {
    id: "proj-5",
    name: "Project: Hellion Baja-X Trophy Runner",
    targetManufacturer: "Hellion",
    targetModel: "Hellion Baja-X Trophy",
    targetEngineType: "Twin-Turbo V8",
    description: "Assemble a long-travel 4x4 Baja Trophy Pickup with dual-bypass coilovers, chase rack spare, and knobby 37\" tires.",
    difficulty: "Master Builder",
    rewardCPR: 965,
    rewardHP: 1020,
    requiredParts: [
      { category: "chassis", name: "Hellion Baja-X Chromoly Trophy Truck Spaceframe", partId: "part-chassis-10", isInstalled: true },
      { category: "engine", name: "7.0L Hellion Baja Trophy Twin-Turbo V8", partId: "part-engine-10", isInstalled: true },
      { category: "forced_induction", name: "Twin Ball-Bearing Garrett Ceramic Turbos", partId: "part-fi-1", isInstalled: true },
      { category: "transmission", name: "Hellion Billet 4x4 Trophy Transfer Case & 8-Speed Box", partId: "part-trans-tcase-awd", isInstalled: false },
      { category: "suspension", name: "Hellion 4.0\" Dual-Bypass Baja Trophy Coilovers", partId: "part-susp-baja", isInstalled: true },
      { category: "brakes", name: "Hellion Heavy-Duty Slotted Trophy 6-Piston Brakes", partId: "part-brake-baja-6pot", isInstalled: false },
      { category: "aero", name: "Hellion Tubular Baja Chase Rack & Winch Bull Bar", partId: "part-aero-baja-chase", isInstalled: false },
      { category: "wheels", name: "Hellion 37\" Knobby Baja Method Beadlock Wheel Set", partId: "part-wheel-baja-beadlock", isInstalled: true }
    ],
    isCompleted: false
  }
];

// ==========================================
// MANUFACTURER-SPECIALIZED FACTORY WORKS PARTS
// ==========================================

export const MANUFACTURER_SPECIALIZED_PARTS: ManufacturerSpecializedPart[] = [
  // KESTREL (GT3 Endurance & Downforce)
  {
    id: "spec-apex-vortex",
    name: "Kestrel Twin-Vortex Carbon Plenums",
    manufacturer: "Kestrel",
    archetype: "gt3_prototype",
    slot: "powertrain",
    rarity: "Epic",
    cprBonus: 36,
    hpBonus: 78,
    metricBoosts: { acceleration: 7, topSpeed: 9, braking: 0, handling: 2, aero: 3 },
    costCredits: 115200,
    costCrystals: 45,
    hardwareTag: "DUAL CARBON PLENUM",
    description: "Pre-preg autoclave intake plenums engineered for Kestrel GT3 twin-turbo powerbands."
  },
  {
    id: "spec-apex-swan",
    name: "Kestrel GT2 Swan-Neck Active Wing & Dive Planes",
    manufacturer: "Kestrel",
    archetype: "gt3_prototype",
    slot: "chassis_aero",
    rarity: "Legendary",
    cprBonus: 42,
    hpBonus: 0,
    metricBoosts: { acceleration: 2, topSpeed: 4, braking: 5, handling: 9, aero: 12 },
    costCredits: 153000,
    costCrystals: 62,
    hardwareTag: "GT2 SWAN-NECK DRS",
    description: "Endurance-spec hydraulic DRS wing assembly paired with dual front bumper dive planes."
  },
  {
    id: "spec-apex-ceramic",
    name: "Kestrel Endurance 6-Pot Monobloc Telemetry Brakes",
    manufacturer: "Kestrel",
    archetype: "gt3_prototype",
    slot: "handling_electronics",
    rarity: "Rare",
    cprBonus: 28,
    hpBonus: 0,
    metricBoosts: { acceleration: 1, topSpeed: 0, braking: 12, handling: 6, aero: 2 },
    costCredits: 86400,
    costCrystals: 32,
    hardwareTag: "ENDURANCE TELEMETRY ABS",
    description: "24-hour Le Mans grade billet calipers with laser-slotted thermal-recovery rotors."
  },

  // TETSUO (JDM Rotary & Drift Precision)
  {
    id: "spec-kurogane-port",
    name: "Tetsuo Peripheral-Port 26B Rotor Housing",
    manufacturer: "Tetsuo",
    archetype: "jdm_tuner",
    slot: "powertrain",
    rarity: "Legendary",
    cprBonus: 44,
    hpBonus: 115,
    metricBoosts: { acceleration: 10, topSpeed: 8, braking: 0, handling: 4, aero: 0 },
    costCredits: 147600,
    costCrystals: 58,
    hardwareTag: "PERIPHERAL-PORT 10.5K RPM",
    description: "CNC-ported quad-rotor apex seals and ceramic eccentric shaft pushing redline past 10,500 RPM."
  },
  {
    id: "spec-kurogane-angle",
    name: "Tetsuo Wangan Wide-Angle Drift & Touge Knuckles",
    manufacturer: "Tetsuo",
    archetype: "jdm_tuner",
    slot: "handling_electronics",
    rarity: "Epic",
    cprBonus: 34,
    hpBonus: 0,
    metricBoosts: { acceleration: 3, topSpeed: 0, braking: 6, handling: 13, aero: 4 },
    costCredits: 106200,
    costCrystals: 42,
    hardwareTag: "65° TOUGE STEERING ANGLE",
    description: "Forged billet front steering knuckles and quick-ratio rack tuned for instantaneous corner rotation."
  },
  {
    id: "spec-kurogane-intercooler",
    name: "Tetsuo Twin-Pass Titanium V-Mount Intercooler",
    manufacturer: "Tetsuo",
    archetype: "jdm_tuner",
    slot: "chassis_aero",
    rarity: "Rare",
    cprBonus: 30,
    hpBonus: 45,
    metricBoosts: { acceleration: 5, topSpeed: 5, braking: 2, handling: 4, aero: 6 },
    costCredits: 82800,
    costCrystals: 30,
    hardwareTag: "TITANIUM V-MOUNT FMIC",
    description: "Front-bumper core ducting dense chilled charge air with zero hood lift at highway velocity."
  },

  // VETTORI (Italian Mid-Engine V12)
  {
    id: "spec-centurion-v12",
    name: "Vettori Dry-Sump Inconel V12 Headers",
    manufacturer: "Vettori",
    archetype: "italian_super",
    slot: "powertrain",
    rarity: "Exotic",
    cprBonus: 48,
    hpBonus: 120,
    metricBoosts: { acceleration: 9, topSpeed: 12, braking: 0, handling: 3, aero: 0 },
    costCredits: 189000,
    costCrystals: 78,
    hardwareTag: "INCONEL 12-INTO-2 EXHAUST",
    description: "Equal-length 3D-printed Inconel manifolds unlocking F1-pitch harmonic top-end power."
  },
  {
    id: "spec-centurion-louvers",
    name: "Vettori Active Underbody Venturi & Buttress Louvers",
    manufacturer: "Vettori",
    archetype: "italian_super",
    slot: "chassis_aero",
    rarity: "Epic",
    cprBonus: 38,
    hpBonus: 0,
    metricBoosts: { acceleration: 2, topSpeed: 7, braking: 4, handling: 8, aero: 11 },
    costCredits: 133200,
    costCrystals: 54,
    hardwareTag: "ACTIVE FLYING BUTTRESS",
    description: "Electronically actuated rear buttress flaps reducing drag on straights and locking downforce in sweepers."
  },

  // CALIBER (Detroit Street-Muscle Sport Pickup)
  {
    id: "spec-bolt-whipple",
    name: "Caliber 4.5L Billet Top-Mount Truck Supercharger",
    manufacturer: "Caliber",
    archetype: "truck_sport",
    slot: "powertrain",
    rarity: "Legendary",
    cprBonus: 46,
    hpBonus: 185,
    metricBoosts: { acceleration: 14, topSpeed: 9, braking: 0, handling: 0, aero: 1 },
    costCredits: 160200,
    costCrystals: 65,
    hardwareTag: "4.5L TRUCK BLOWER",
    description: "Massive twin-screw positive displacement blower tuned for Caliber pickups delivering 1,100 lb-ft of launch torque."
  },
  {
    id: "spec-bolt-suspension",
    name: "Caliber Striker Lowered 4-Link & Anti-Squat Truck Cradle",
    manufacturer: "Caliber",
    archetype: "truck_sport",
    slot: "handling_electronics",
    rarity: "Epic",
    cprBonus: 36,
    hpBonus: 0,
    metricBoosts: { acceleration: 9, topSpeed: 2, braking: 8, handling: 10, aero: 4 },
    costCredits: 109800,
    costCrystals: 44,
    hardwareTag: "4-LINK TRUCK CRADLE",
    description: "Boxed rear 4-link pickup suspension and Watts-link axle locator converting brute V8 truck torque into crisp corner exit."
  },

  // KYBER (Cyber EV Quad-Motor Hypercar)
  {
    id: "spec-spire-inverter",
    name: "Kyber Silicon-Carbide Quad-Axial 1200V Inverter",
    manufacturer: "Kyber",
    archetype: "cyber_hyper",
    slot: "powertrain",
    rarity: "Exotic",
    cprBonus: 52,
    hpBonus: 240,
    metricBoosts: { acceleration: 15, topSpeed: 10, braking: 3, handling: 2, aero: 0 },
    costCredits: 216000,
    costCrystals: 90,
    hardwareTag: "1200V QUAD-AXIAL DRIVE",
    description: "Liquid-cooled gallium-nitride power inverter pushing instantaneous 4-wheel torque vectoring launches."
  },
  {
    id: "spec-spire-magride",
    name: "Kyber Active Cyber-Blade Ground Seal & Regen Brake Matrix",
    manufacturer: "Kyber",
    archetype: "cyber_hyper",
    slot: "handling_electronics",
    rarity: "Legendary",
    cprBonus: 40,
    hpBonus: 0,
    metricBoosts: { acceleration: 3, topSpeed: 4, braking: 13, handling: 10, aero: 9 },
    costCredits: 154800,
    costCrystals: 62,
    hardwareTag: "REGEN TORQUE VECTORING",
    description: "Bi-directional motor braking synchronized with laser ride-height actuators for razor-flat apexes."
  },

  // BRUCKNER (Boxer-6 Track Specialist)
  {
    id: "spec-enigma-rws",
    name: "Bruckner Weissach Rear-Axle Steering & Carbon Torsion Cage",
    manufacturer: "Bruckner",
    archetype: "boxer_track",
    slot: "handling_electronics",
    rarity: "Legendary",
    cprBonus: 40,
    hpBonus: 0,
    metricBoosts: { acceleration: 3, topSpeed: 2, braking: 10, handling: 14, aero: 6 },
    costCredits: 151200,
    costCrystals: 60,
    hardwareTag: "WEISSACH REAR-AXLE STEER",
    description: "Active 2.8-degree rear-wheel counter-steering system giving Bruckner Boxer chassis telepathic agility."
  },
  {
    id: "spec-enigma-boxer",
    name: "Bruckner Twin-VTG Variable Geometry Boxer Intake",
    manufacturer: "Bruckner",
    archetype: "boxer_track",
    slot: "powertrain",
    rarity: "Epic",
    cprBonus: 36,
    hpBonus: 88,
    metricBoosts: { acceleration: 9, topSpeed: 8, braking: 0, handling: 3, aero: 1 },
    costCredits: 118800,
    costCrystals: 48,
    hardwareTag: "VTG FLAT-6 TURBINE",
    description: "Titanium variable turbine blades eliminate boost threshold across every hairpin exit."
  },

  // ECHELON (LM Prototype)
  {
    id: "spec-valkyrie-venturi",
    name: "Echelon Full-Length Ground-Effect Venturi Tunnels",
    manufacturer: "Echelon",
    archetype: "gt3_prototype",
    slot: "chassis_aero",
    rarity: "Exotic",
    cprBonus: 48,
    hpBonus: 0,
    metricBoosts: { acceleration: 3, topSpeed: 6, braking: 7, handling: 11, aero: 15 },
    costCredits: 194400,
    costCrystals: 80,
    hardwareTag: "LMH VENTURI TUNNELS",
    description: "Underfloor sculpted diffuser tunnels generating peak downforce without top-speed drag penalty."
  },

  // ACHERON (Stealth Interceptor)
  {
    id: "spec-obsidian-stealth",
    name: "Acheron Radar-Absorbent Titanium Active Splitter",
    manufacturer: "Acheron",
    archetype: "stealth_fighter",
    slot: "chassis_aero",
    rarity: "Legendary",
    cprBonus: 42,
    hpBonus: 30,
    metricBoosts: { acceleration: 4, topSpeed: 10, braking: 5, handling: 7, aero: 11 },
    costCredits: 158400,
    costCrystals: 64,
    hardwareTag: "RAM STEALTH CHINES",
    description: "Faceted titanium-carbon splitter and V-tail stabilizers engineered for 235+ MPH aerodynamic stability."
  },

  // CELERIS (Luxury Hyper)
  {
    id: "spec-specter-v10",
    name: "Celeris Cryo-Cooled 9,500 RPM Titanium V10 Valvetrain",
    manufacturer: "Celeris",
    archetype: "luxury_hyper",
    slot: "powertrain",
    rarity: "Legendary",
    cprBonus: 42,
    hpBonus: 110,
    metricBoosts: { acceleration: 8, topSpeed: 12, braking: 0, handling: 3, aero: 2 },
    costCredits: 153000,
    costCrystals: 62,
    hardwareTag: "TITANIUM V10 VALVETRAIN",
    description: "Cryogenically treated finger followers and hollow intake valves built for sustained top-end fury."
  },

  // BRAMWELL (British GT)
  {
    id: "spec-aura-gt",
    name: "Bramwell Carbon Prop-Shaft & Twin-Scroll GT Remap",
    manufacturer: "Bramwell",
    archetype: "british_gt",
    slot: "powertrain",
    rarity: "Epic",
    cprBonus: 34,
    hpBonus: 72,
    metricBoosts: { acceleration: 7, topSpeed: 8, braking: 3, handling: 6, aero: 3 },
    costCredits: 104400,
    costCrystals: 40,
    hardwareTag: "BRITISH GT WORKS SPEC",
    description: "Featherweight filament-wound carbon driveshaft paired with bespoke factory grand-tourer calibration."
  },

  // HELLION (Baja Trophy 4x4 Utility Pickup)
  {
    id: "spec-renegade-chute",
    name: "Hellion Baja-X Long-Travel Bypass Coilover & Chase Pack",
    manufacturer: "Hellion",
    archetype: "truck_trophy",
    slot: "chassis_aero",
    rarity: "Legendary",
    cprBonus: 46,
    hpBonus: 70,
    metricBoosts: { acceleration: 12, topSpeed: 7, braking: 10, handling: 9, aero: 6 },
    costCredits: 151200,
    costCrystals: 60,
    hardwareTag: "BAJA LONG-TRAVEL CHASE",
    description: "External-reservoir Baja trophy bypass shocks, tubular bed chase cage, and desert skid protection."
  },

  // MERCER (Classic Speedster)
  {
    id: "spec-heirloom-itb",
    name: "Mercer Heritage Magnesium 6-Barrel ITBs",
    manufacturer: "Mercer",
    archetype: "vintage_speedster",
    slot: "powertrain",
    rarity: "Epic",
    cprBonus: 36,
    hpBonus: 80,
    metricBoosts: { acceleration: 8, topSpeed: 7, braking: 2, handling: 6, aero: 1 },
    costCredits: 111600,
    costCrystals: 44,
    hardwareTag: "MAGNESIUM VELOCITY STACKS",
    description: "Period-authentic sand-cast magnesium individual throttle bodies with modern digital fuel metering."
  },

  // KAZE (Widebody Street / Drift Coupe)
  {
    id: "spec-scion-fa24-stroker",
    name: "Kaze FA24 Forged Big-Turbo Street Kit",
    manufacturer: "Kaze",
    archetype: "scion_tuner",
    slot: "powertrain",
    rarity: "Epic",
    cprBonus: 38,
    hpBonus: 145,
    metricBoosts: { acceleration: 10, topSpeed: 6, braking: 2, handling: 7, aero: 3 },
    costCredits: 104400,
    costCrystals: 42,
    hardwareTag: "BALL-BEARING BIG TURBO",
    description: "Forged rods, equal-length titanium header, and quick-spool GTX3076R turbo tuned for Kaze FR-S / tC."
  },
  {
    id: "spec-scion-rb-widebody",
    name: "Kaze Rocket Bunny V3 Chassis-Mount Aero",
    manufacturer: "Kaze",
    archetype: "scion_tuner",
    slot: "chassis_aero",
    rarity: "Legendary",
    cprBonus: 42,
    hpBonus: 40,
    metricBoosts: { acceleration: 3, topSpeed: 2, braking: 8, handling: 13, aero: 12 },
    costCredits: 127800,
    costCrystals: 50,
    hardwareTag: "CHASSIS-MOUNT CARBON WING",
    description: "Full bolt-on Rocket Bunny overfenders, exposed front bash bar, and upright chassis-mounted GT wing."
  },

  // KRANZ (M4 GT3 / Touring Coupe)
  {
    id: "spec-bmw-s58-motorsport",
    name: "Kranz M4 GT3 P58 Dry-Sump Twin-Turbo Calibration",
    manufacturer: "Kranz",
    archetype: "bmw_gt",
    slot: "powertrain",
    rarity: "Legendary",
    cprBonus: 46,
    hpBonus: 165,
    metricBoosts: { acceleration: 11, topSpeed: 10, braking: 3, handling: 5, aero: 2 },
    costCredits: 151200,
    costCrystals: 62,
    hardwareTag: "KRANZ M-MOTORSPORT ECU",
    description: "GT3-homologated twin-scroll turbochargers, anti-lag manifold tuning, and titanium M quad exhaust."
  },
  {
    id: "spec-bmw-hofmeister-aero",
    name: "Kranz M Performance CSL Swan-Neck Aero Package",
    manufacturer: "Kranz",
    archetype: "bmw_gt",
    slot: "chassis_aero",
    rarity: "Epic",
    cprBonus: 39,
    hpBonus: 35,
    metricBoosts: { acceleration: 3, topSpeed: 5, braking: 9, handling: 11, aero: 12 },
    costCredits: 124200,
    costCrystals: 49,
    hardwareTag: "HOFMEISTER CFRP PACK",
    description: "Pre-preg carbon kidney ducts, front diveplanes, and FIA GT3 swan-neck rear wing for planted high-speed grip."
  },

  // VERONA (Mid-Engine F1 Berlinetta)
  {
    id: "spec-ferrari-f154-hybrid",
    name: "Verona SF90 Tri-Motor e-Axial & F154 Corse Kit",
    manufacturer: "Verona",
    archetype: "ferrari_berlinetta",
    slot: "powertrain",
    rarity: "Exotic",
    cprBonus: 54,
    hpBonus: 210,
    metricBoosts: { acceleration: 14, topSpeed: 12, braking: 4, handling: 6, aero: 2 },
    costCredits: 194400,
    costCrystals: 78,
    hardwareTag: "MARANELLO HY-KERS",
    description: "Instant front-axle electric torque fill paired with 8,500 RPM flat-plane twin-turbo Verona V8 calibration."
  },
  {
    id: "spec-ferrari-sduct-aero",
    name: "Verona Pista F1 S-Duct & Active Flap Floor",
    manufacturer: "Verona",
    archetype: "ferrari_berlinetta",
    slot: "chassis_aero",
    rarity: "Legendary",
    cprBonus: 48,
    hpBonus: 40,
    metricBoosts: { acceleration: 4, topSpeed: 8, braking: 10, handling: 12, aero: 15 },
    costCredits: 165600,
    costCrystals: 68,
    hardwareTag: "F1 S-DUCT CORSE",
    description: "Nose-to-hood F1 pressure-relief duct and servo-driven rear Venturi diffuser flaps for 480 kg peak downforce."
  },

  // HOSHINO (GT-R Nismo / Skyline)
  {
    id: "spec-nissan-vr38-nismo",
    name: "Hoshino GT-R Nismo GT3 Twin-Ball-Bearing Turbos",
    manufacturer: "Hoshino",
    archetype: "nissan_gtr",
    slot: "powertrain",
    rarity: "Exotic",
    cprBonus: 52,
    hpBonus: 195,
    metricBoosts: { acceleration: 14, topSpeed: 11, braking: 3, handling: 5, aero: 2 },
    costCredits: 176400,
    costCrystals: 72,
    hardwareTag: "OMORI HOSHINO VR38",
    description: "GT3-spec twin turbos, oversized brushed front-mount intercooler, and reinforced dual-clutch transaxle."
  },
  {
    id: "spec-nissan-attesa-chassis",
    name: "Hoshino ATTESA E-TS Pro & Omori Carbon Wing Kit",
    manufacturer: "Hoshino",
    archetype: "nissan_gtr",
    slot: "handling_electronics",
    rarity: "Legendary",
    cprBonus: 45,
    hpBonus: 45,
    metricBoosts: { acceleration: 8, topSpeed: 3, braking: 11, handling: 13, aero: 8 },
    costCredits: 149400,
    costCrystals: 58,
    hardwareTag: "ATTESA AWD TELEMETRY",
    description: "Predictive front/rear torque split ECU paired with Bilstein DampTronic coilovers and dry-carbon GT wing."
  },

  // ECHELON (Le Mans Hypercar / LMP Aero)
  {
    id: "spec-echelon-incondiff",
    name: "Echelon Halcyon Active Inconel Exhaust & Plenum",
    manufacturer: "Echelon",
    archetype: "gt3_prototype",
    slot: "powertrain",
    rarity: "Exotic",
    cprBonus: 49,
    hpBonus: 165,
    metricBoosts: { acceleration: 11, topSpeed: 12, braking: 0, handling: 4, aero: 4 },
    costCredits: 169200,
    costCrystals: 68,
    hardwareTag: "ECHELON LE MANS V8",
    description: "Flat-crank twin-turbo valvetrain and 3D-printed Inconel equal-length headers built for 24h durability."
  },
  {
    id: "spec-echelon-venturi",
    name: "Echelon Valkyrie Ground-Effect Underfloor & Diveblades",
    manufacturer: "Echelon",
    archetype: "gt3_prototype",
    slot: "chassis_aero",
    rarity: "Legendary",
    cprBonus: 44,
    hpBonus: 0,
    metricBoosts: { acceleration: 3, topSpeed: 6, braking: 8, handling: 11, aero: 15 },
    costCredits: 145800,
    costCrystals: 56,
    hardwareTag: "VENTURI ACTIVE FLOOR",
    description: "Active carbon splitter vanes and underbody Venturi tunnels generating 540 kg downforce without drag penalty."
  },

  // ACHERON (Twin-Turbo V10 Hypercar)
  {
    id: "spec-acheron-v10-boost",
    name: "Acheron Obsidian Titanium Bi-Turbo V10 Cartridge Kit",
    manufacturer: "Acheron",
    archetype: "italian_super",
    slot: "powertrain",
    rarity: "Exotic",
    cprBonus: 55,
    hpBonus: 215,
    metricBoosts: { acceleration: 14, topSpeed: 13, braking: 0, handling: 3, aero: 2 },
    costCredits: 201600,
    costCrystals: 82,
    hardwareTag: "ACHERON V10 BI-TURBO",
    description: "Twin ceramic ball-bearing V10 turbochargers with billet water-to-air intercoolers for explosive mid-range thrust."
  },

  // CELERIS (High-Revving V10 Track Spec)
  {
    id: "spec-celeris-v10-headers",
    name: "Celeris Ghost 9,200 RPM Titanium Intake & Exhaust Kit",
    manufacturer: "Celeris",
    archetype: "italian_super",
    slot: "powertrain",
    rarity: "Legendary",
    cprBonus: 43,
    hpBonus: 135,
    metricBoosts: { acceleration: 9, topSpeed: 10, braking: 0, handling: 5, aero: 2 },
    costCredits: 140400,
    costCrystals: 55,
    hardwareTag: "CELERIS ATELIER V10",
    description: "Individual carbon throttle trumpets paired with hydroformed titanium 10-into-2 headers."
  },

  // BRAMWELL (Lightweight Touring & Clubsport)
  {
    id: "spec-bramwell-clubsport",
    name: "Bramwell Sterling Forged Connecting Rods & Short-Ratio Box",
    manufacturer: "Bramwell",
    archetype: "jdm_tuner",
    slot: "powertrain",
    rarity: "Epic",
    cprBonus: 36,
    hpBonus: 92,
    metricBoosts: { acceleration: 10, topSpeed: 6, braking: 4, handling: 6, aero: 0 },
    costCredits: 104400,
    costCrystals: 40,
    hardwareTag: "CLUBSPORT CLOSE-RATIO",
    description: "Cryo-treated billet connecting rods paired with a lightweight chromoly flywheel and close-ratio dog gears."
  },

  // HELLION (Baja Trophy 4x4 Pickup Powertrain)
  {
    id: "spec-hellion-procharger",
    name: "Hellion Baja-X Twin-Scroll Trophy Truck Supercharger",
    manufacturer: "Hellion",
    archetype: "truck_trophy",
    slot: "powertrain",
    rarity: "Legendary",
    cprBonus: 48,
    hpBonus: 205,
    metricBoosts: { acceleration: 14, topSpeed: 10, braking: 0, handling: 4, aero: 1 },
    costCredits: 154800,
    costCrystals: 62,
    hardwareTag: "HELLION BAJA BLOWER",
    description: "Dust-filtered centrifugal supercharger and E85 flex-fuel rails calibrated for relentless off-road and street pickup acceleration."
  },

  // MERCER (Heritage N/A Flat-Six)
  {
    id: "spec-mercer-itb-flat6",
    name: "Mercer Heirloom CNC Velocity Stack Flat-Six Conversion",
    manufacturer: "Mercer",
    archetype: "porsche_gt",
    slot: "powertrain",
    rarity: "Legendary",
    cprBonus: 42,
    hpBonus: 118,
    metricBoosts: { acceleration: 8, topSpeed: 7, braking: 5, handling: 10, aero: 2 },
    costCredits: 136800,
    costCrystals: 52,
    hardwareTag: "MERCER 9K FLAT-SIX",
    description: "Individual billet throttle trumpets with equal-length Inconel headers for instant analog throttle response."
  },
  // Expanded manufacturer Works hardware for the additional factory models.
  {
    id: "spec-exp-kestrel-kestrel-vortex-ceramic-hybrid-turbo-kit",
    name: "Kestrel Vortex Ceramic Hybrid Turbo Kit",
    manufacturer: "Kestrel",
    archetype: "gt3_prototype",
    slot: "powertrain",
    rarity: "Legendary",
    cprBonus: 48,
    hpBonus: 115,
    metricBoosts: { acceleration: 10, topSpeed: 9, braking: 7, handling: 8, aero: 3 },
    costCredits: 158400,
    costCrystals: 64,
    hardwareTag: "VORTEX HYBRID BOOST",
    description: "Twin ceramic ball-bearing turbos and charge-cooling system calibrated for the Vortex GT-R."
  },
  {
    id: "spec-exp-mercer-mercer-sovereign-billet-intake-valvetrain",
    name: "Mercer Sovereign Billet Intake & Valvetrain",
    manufacturer: "Mercer",
    archetype: "vintage_speedster",
    slot: "powertrain",
    rarity: "Epic",
    cprBonus: 38,
    hpBonus: 75,
    metricBoosts: { acceleration: 10, topSpeed: 9, braking: 7, handling: 8, aero: 3 },
    costCredits: 118800,
    costCrystals: 46,
    hardwareTag: "SOVEREIGN V12 INTAKE",
    description: "Lightweight billet intake runners and revised valve timing for the Sovereign grand tourer."
  },
  {
    id: "spec-exp-tetsuo-tetsuo-kaijin-sequential-awd-control-pack",
    name: "Tetsuo Kaijin Sequential AWD Control Pack",
    manufacturer: "Tetsuo",
    archetype: "jdm_tuner",
    slot: "handling_electronics",
    rarity: "Legendary",
    cprBonus: 45,
    hpBonus: 55,
    metricBoosts: { acceleration: 10, topSpeed: 9, braking: 7, handling: 8, aero: 3 },
    costCredits: 145200,
    costCrystals: 58,
    hardwareTag: "KAIJIN AWD CONTROL",
    description: "Motorsport torque-split controller and reinforced sequential transmission calibration."
  },
  {
    id: "spec-exp-vettori-vettori-tempesta-active-venturi-floor",
    name: "Vettori Tempesta Active Venturi Floor",
    manufacturer: "Vettori",
    archetype: "italian_super",
    slot: "chassis_aero",
    rarity: "Legendary",
    cprBonus: 52,
    hpBonus: 25,
    metricBoosts: { acceleration: 10, topSpeed: 9, braking: 7, handling: 8, aero: 13 },
    costCredits: 172800,
    costCrystals: 70,
    hardwareTag: "TEMPESTA ACTIVE FLOOR",
    description: "Carbon venturi tunnels and active diffuser vanes for high-speed stability."
  },
  {
    id: "spec-exp-caliber-caliber-rampage-900-blower-fuel-system",
    name: "Caliber Rampage 900 Blower & Fuel System",
    manufacturer: "Caliber",
    archetype: "truck_sport",
    slot: "powertrain",
    rarity: "Legendary",
    cprBonus: 50,
    hpBonus: 180,
    metricBoosts: { acceleration: 10, topSpeed: 9, braking: 7, handling: 8, aero: 3 },
    costCredits: 165600,
    costCrystals: 68,
    hardwareTag: "RAMPAGE 900 BLOWER",
    description: "Forged supercharger drive, high-flow injectors, and reinforced fuel rails."
  },
  {
    id: "spec-exp-kyber-kyber-singularity-torque-vectoring-ecu",
    name: "Kyber Singularity Torque Vectoring ECU",
    manufacturer: "Kyber",
    archetype: "electric_hyper",
    slot: "handling_electronics",
    rarity: "Legendary",
    cprBonus: 48,
    hpBonus: 0,
    metricBoosts: { acceleration: 3, topSpeed: 4, braking: 7, handling: 8, aero: 3 },
    costCredits: 169200,
    costCrystals: 68,
    hardwareTag: "SINGULARITY VECTOR ECU",
    description: "Four-motor torque control software with predictive corner-exit power delivery."
  },
  {
    id: "spec-exp-bruckner-bruckner-rsr-x-lightweight-suspension",
    name: "Bruckner RSR-X Lightweight Suspension",
    manufacturer: "Bruckner",
    archetype: "porsche_gt",
    slot: "chassis_aero",
    rarity: "Legendary",
    cprBonus: 44,
    hpBonus: 0,
    metricBoosts: { acceleration: 3, topSpeed: 4, braking: 7, handling: 8, aero: 13 },
    costCredits: 147600,
    costCrystals: 60,
    hardwareTag: "RSR-X CLUBSPORT SUSPENSION",
    description: "Adjustable competition dampers and forged control arms for the rear-engine platform."
  },
  {
    id: "spec-exp-echelon-echelon-valkyrie-lm-hybrid-ers",
    name: "Echelon Valkyrie LM Hybrid ERS",
    manufacturer: "Echelon",
    archetype: "gt3_prototype",
    slot: "powertrain",
    rarity: "Exotic",
    cprBonus: 56,
    hpBonus: 140,
    metricBoosts: { acceleration: 10, topSpeed: 9, braking: 7, handling: 8, aero: 3 },
    costCredits: 194400,
    costCrystals: 78,
    hardwareTag: "VALKYRIE LM ERS",
    description: "Race-hybrid energy recovery and deployment calibration for the Le Mans prototype."
  },
  {
    id: "spec-exp-acheron-acheron-nightfall-titanium-v12-turbo-core",
    name: "Acheron Nightfall Titanium V12 Turbo Core",
    manufacturer: "Acheron",
    archetype: "italian_super",
    slot: "powertrain",
    rarity: "Exotic",
    cprBonus: 58,
    hpBonus: 220,
    metricBoosts: { acceleration: 10, topSpeed: 9, braking: 7, handling: 8, aero: 3 },
    costCredits: 205200,
    costCrystals: 82,
    hardwareTag: "NIGHTFALL V12 CORE",
    description: "Titanium compressor wheels and reinforced high-temperature V12 turbo hardware."
  },
  {
    id: "spec-exp-hellion-hellion-raptor-long-travel-race-dampers",
    name: "Hellion Raptor Long-Travel Race Dampers",
    manufacturer: "Hellion",
    archetype: "truck_trophy",
    slot: "chassis_aero",
    rarity: "Legendary",
    cprBonus: 48,
    hpBonus: 0,
    metricBoosts: { acceleration: 3, topSpeed: 4, braking: 7, handling: 8, aero: 13 },
    costCredits: 158400,
    costCrystals: 64,
    hardwareTag: "RAPTOR DESERT DAMPERS",
    description: "Remote-reservoir bypass dampers and progressive-rate springs for high-speed desert stages."
  },
  {
    id: "spec-exp-bramwell-bramwell-sovereign-active-ride-controller",
    name: "Bramwell Sovereign Active Ride Controller",
    manufacturer: "Bramwell",
    archetype: "british_gt",
    slot: "handling_electronics",
    rarity: "Legendary",
    cprBonus: 42,
    hpBonus: 0,
    metricBoosts: { acceleration: 3, topSpeed: 4, braking: 7, handling: 8, aero: 3 },
    costCredits: 140400,
    costCrystals: 56,
    hardwareTag: "SOVEREIGN ACTIVE RIDE",
    description: "Adaptive damping and rear-steer calibration for the coachbuilt GT chassis."
  },
  {
    id: "spec-exp-celeris-celeris-v10-r-spec-titanium-header-set",
    name: "Celeris V10 R-Spec Titanium Header Set",
    manufacturer: "Celeris",
    archetype: "italian_super",
    slot: "powertrain",
    rarity: "Legendary",
    cprBonus: 46,
    hpBonus: 105,
    metricBoosts: { acceleration: 10, topSpeed: 9, braking: 7, handling: 8, aero: 3 },
    costCredits: 151200,
    costCrystals: 60,
    hardwareTag: "R-SPEC TITANIUM HEADERS",
    description: "Equal-length titanium headers and tuned intake trumpets for the high-revving V10."
  },
  {
    id: "spec-exp-kaze-kaze-shogun-forged-awd-gearset",
    name: "Kaze Shogun Forged AWD Gearset",
    manufacturer: "Kaze",
    archetype: "scion_tuner",
    slot: "powertrain",
    rarity: "Epic",
    cprBonus: 40,
    hpBonus: 85,
    metricBoosts: { acceleration: 10, topSpeed: 9, braking: 7, handling: 8, aero: 3 },
    costCredits: 126000,
    costCrystals: 50,
    hardwareTag: "SHOGUN FORGED AWD",
    description: "Close-ratio forged gears and strengthened center differential for time-attack launches."
  },
  {
    id: "spec-exp-kranz-kranz-m8-csl-carbon-aero-brake-pack",
    name: "Kranz M8 CSL Carbon Aero & Brake Pack",
    manufacturer: "Kranz",
    archetype: "bmw_gt",
    slot: "chassis_aero",
    rarity: "Legendary",
    cprBonus: 47,
    hpBonus: 0,
    metricBoosts: { acceleration: 3, topSpeed: 4, braking: 7, handling: 8, aero: 13 },
    costCredits: 162000,
    costCrystals: 66,
    hardwareTag: "M8 CSL CARBON PACK",
    description: "Carbon splitter, underbody aero, and high-capacity track brake cooling."
  },
  {
    id: "spec-exp-verona-verona-fxx-corse-hybrid-deployment-module",
    name: "Verona FXX Corse Hybrid Deployment Module",
    manufacturer: "Verona",
    archetype: "ferrari_berlinetta",
    slot: "handling_electronics",
    rarity: "Exotic",
    cprBonus: 58,
    hpBonus: 160,
    metricBoosts: { acceleration: 10, topSpeed: 9, braking: 7, handling: 8, aero: 3 },
    costCredits: 201600,
    costCrystals: 82,
    hardwareTag: "FXX CORSE HYBRID ECU",
    description: "Race-mode energy deployment and traction mapping for the hybrid V12 platform."
  },
  {
    id: "spec-exp-hoshino-hoshino-skyline-rz-x-twin-turbo-works-kit",
    name: "Hoshino Skyline RZ-X Twin-Turbo Works Kit",
    manufacturer: "Hoshino",
    archetype: "nissan_gtr",
    slot: "powertrain",
    rarity: "Legendary",
    cprBonus: 50,
    hpBonus: 185,
    metricBoosts: { acceleration: 10, topSpeed: 9, braking: 7, handling: 8, aero: 3 },
    costCredits: 169200,
    costCrystals: 68,
    hardwareTag: "RZ-X WORKS TURBOS",
    description: "Matched twin turbos, high-flow intercoolers, and reinforced boost plumbing."
  }

];

export function getSpecializedPartsForVehicle(
  manufacturer: string = "",
  model: string = ""
): ManufacturerSpecializedPart[] {
  const mLow = manufacturer.toLowerCase();
  const archetype = resolveCarArchetype(manufacturer, model);

  // First match by direct manufacturer family alias, then fill in archetype-compatible works parts
  const exactMatches = MANUFACTURER_SPECIALIZED_PARTS.filter((part) => {
    const pMfg = part.manufacturer.toLowerCase();
    if (mLow.includes(pMfg)) return true;
    if ((mLow.includes("apex") || mLow.includes("timed carbon")) && pMfg === "kestrel") return true;
    if ((mLow.includes("kurogane") || mLow.includes("shinobi") || mLow.includes("takumi") || mLow.includes("kuro")) && pMfg === "tetsuo") return true;
    if ((mLow.includes("bellini") || mLow.includes("centurion") || mLow.includes("veloce") || mLow.includes("lamborghini")) && pMfg === "vettori") return true;
    if ((mLow.includes("ironclad") || mLow.includes("bolt") || mLow.includes("volt")) && pMfg === "caliber") return true;
    if ((mLow.includes("kinetix") || mLow.includes("spire") || mLow.includes("nexus")) && pMfg === "kyber") return true;
    if ((mLow.includes("zeller") || mLow.includes("enigma") || mLow.includes("porsche")) && pMfg === "bruckner") return true;
    if ((mLow.includes("halcyon") || mLow.includes("valkyrie")) && pMfg === "echelon") return true;
    if ((mLow.includes("vexor") || mLow.includes("obsidian")) && pMfg === "acheron") return true;
    if ((mLow.includes("riot") || mLow.includes("renegade") || mLow.includes("outlaw")) && pMfg === "hellion") return true;
    if ((mLow.includes("sterling") || mLow.includes("aura") || mLow.includes("horizon")) && pMfg === "bramwell") return true;
    if ((mLow.includes("mirage") || mLow.includes("specter")) && pMfg === "celeris") return true;
    if ((mLow.includes("belmont") || mLow.includes("heirloom")) && pMfg === "mercer") return true;
    if ((mLow.includes("scion")) && pMfg === "kaze") return true;
    if ((mLow.includes("bmw")) && pMfg === "kranz") return true;
    if ((mLow.includes("ferrari")) && pMfg === "verona") return true;
    if ((mLow.includes("nissan")) && pMfg === "hoshino") return true;
    return false;
  });

  if (exactMatches.length >= 2) {
    return exactMatches;
  }

  const archMatches = MANUFACTURER_SPECIALIZED_PARTS.filter(
    (part) => part.archetype === archetype && !exactMatches.some((e) => e.id === part.id)
  );

  const combined = [...exactMatches, ...archMatches];
  if (combined.length > 0) return combined;

  return MANUFACTURER_SPECIALIZED_PARTS.filter((p) => p.manufacturer === "Kestrel");
}

// ==========================================
// PART PACKS & CAR PACKS (CRYSTALS + CR CREDITS)
// ==========================================

export const PART_PACKS: PartPackDefinition[] = [
  {
    id: "pack-part-street",
    name: "Street Spec Hardware Crate",
    tierLabel: "TIER 1 SUPPLY",
    tagline: "Essential Tuning & Replacement Components",
    description: "Contains 3 modular racing parts with at least 1 guaranteed Rare component plus a chance at Manufacturer Works hardware.",
    itemCount: 3,
    guaranteedRarity: "Rare",
    specializedDropChancePct: 28,
    priceCrystals: 25,
    priceCr: 140000,
    accentColor: "#38bdf8",
    odds: [
      { rarity: "Standard", chancePct: 45 },
      { rarity: "Rare", chancePct: 38 },
      { rarity: "Epic", chancePct: 14 },
      { rarity: "Legendary", chancePct: 3 }
    ]
  },
  {
    id: "pack-part-works",
    name: "Factory Works Telemetry Pack",
    tierLabel: "TIER 2 PRO DROP",
    tagline: "Manufacturer-Specific Tuning & Forced Induction",
    description: "Includes 3 high-grade racing parts (1 guaranteed Epic+) plus a 75% chance to unlock a Manufacturer-Specialized Works Part.",
    itemCount: 3,
    guaranteedRarity: "Epic",
    specializedDropChancePct: 75,
    priceCrystals: 65,
    priceCr: 340000,
    accentColor: "#a855f7",
    odds: [
      { rarity: "Rare", chancePct: 35 },
      { rarity: "Epic", chancePct: 45 },
      { rarity: "Legendary", chancePct: 17 },
      { rarity: "Exotic", chancePct: 3 }
    ]
  },
  {
    id: "pack-part-exotic",
    name: "Kestrel Exotic Prototype Vault",
    tierLabel: "TIER 3 EXOTIC DROP",
    tagline: "Guaranteed Legendary Hardware & OEM Works Tech",
    description: "Unlocks 4 elite components with 1 guaranteed Legendary part and 100% guaranteed Manufacturer-Specialized Works Part certificate.",
    itemCount: 4,
    guaranteedRarity: "Legendary",
    specializedDropChancePct: 100,
    priceCrystals: 135,
    priceCr: 675000,
    accentColor: "#f59e0b",
    odds: [
      { rarity: "Epic", chancePct: 40 },
      { rarity: "Legendary", chancePct: 45 },
      { rarity: "Exotic", chancePct: 15 }
    ]
  },
  {
    id: "pack-part-global",
    name: "World Grid All-Works Parts Vault",
    tierLabel: "GLOBAL MANUFACTURER DROP",
    tagline: "Parts and specialist hardware from every manufacturer",
    description: "Opens 5 high-grade parts drawn from the complete manufacturer inventory, with a guaranteed Legendary component and one guaranteed Works hardware unlock from across the full 16-manufacturer lineup.",
    itemCount: 5,
    guaranteedRarity: "Legendary",
    specializedDropChancePct: 100,
    priceCrystals: 185,
    priceCr: 925000,
    accentColor: "#a855f7",
    odds: [
      { rarity: "Epic", chancePct: 35 },
      { rarity: "Legendary", chancePct: 50 },
      { rarity: "Exotic", chancePct: 15 }
    ]
  }
];

export const CAR_PACKS: CarPackDefinition[] = [
  {
    id: "pack-car-genesis",
    name: "Genesis Street Grid Pack",
    tierLabel: "STANDARD VEHICLE DROP",
    tagline: "Build Your Fleet Across 16 Manufacturers",
    description: "Unlocks 1 randomized Genesis vehicle (Class B or higher) ready for 3D tuning, daily bot challenges, and live circuit heats.",
    guaranteedMinClass: "B",
    specializedEquipChancePct: 25,
    featuredManufacturers: ["Kaze", "Hoshino", "Kranz", "Tetsuo", "Caliber", "Hellion", "Kestrel"],
    priceCrystals: 115,
    priceCr: 600000,
    accentColor: "#06b6d4",
    odds: [
      { rarity: "Standard", chancePct: 30 },
      { rarity: "Rare", chancePct: 45 },
      { rarity: "Epic", chancePct: 20 },
      { rarity: "Legendary", chancePct: 5 }
    ]
  },
  {
    id: "pack-car-cyber",
    name: "Night Grid Exotic & Hypercar Pack",
    tierLabel: "HIGH-ROLLER DROP",
    tagline: "Guaranteed Class A or Class S Supercar Chassis",
    description: "Delivers an A/S-Class supercar with upgraded drivetrain internals and 65% chance of a pre-installed Manufacturer Works Part.",
    guaranteedMinClass: "A",
    specializedEquipChancePct: 65,
    featuredManufacturers: ["Verona", "Hoshino", "Kranz", "Vettori", "Kyber", "Echelon"],
    priceCrystals: 225,
    priceCr: 1125000,
    accentColor: "#ec4899",
    odds: [
      { rarity: "Rare", chancePct: 15 },
      { rarity: "Epic", chancePct: 52 },
      { rarity: "Legendary", chancePct: 28 },
      { rarity: "Exotic", chancePct: 5 }
    ]
  },
  {
    id: "pack-car-legends",
    name: "Factory Legends Bespoke Vault",
    tierLabel: "FLAGSHIP COLLECTOR VAULT",
    tagline: "Guaranteed Class S Flagship + OEM Works Spec",
    description: "Acquires a flagship Class-S collector build featuring Race/Exotic parts and a 100% pre-installed Manufacturer-Specialized Part.",
    guaranteedMinClass: "S",
    specializedEquipChancePct: 100,
    featuredManufacturers: ["Verona", "Hoshino", "Kranz", "Kestrel", "Kyber"],
    priceCrystals: 380,
    priceCr: 1800000,
    accentColor: "#f59e0b",
    odds: [
      { rarity: "Epic", chancePct: 25 },
      { rarity: "Legendary", chancePct: 55 },
      { rarity: "Exotic", chancePct: 20 }
    ]
  },
  {
    id: "pack-car-global",
    name: "World Grid All-Manufacturer Car Vault",
    tierLabel: "GLOBAL VEHICLE DROP",
    tagline: "A randomized chassis from the complete manufacturer roster",
    description: "Unlocks one vehicle selected from all 16 manufacturers, with an A-Class minimum and a chance at a Legendary flagship. Every manufacturer is in the draw.",
    guaranteedMinClass: "A",
    specializedEquipChancePct: 100,
    featuredManufacturers: ["Kestrel", "Mercer", "Tetsuo", "Vettori", "Caliber", "Kyber", "Bruckner", "Echelon", "Acheron", "Hellion", "Bramwell", "Celeris", "Kaze", "Kranz", "Verona", "Hoshino"],
    priceCrystals: 450,
    priceCr: 2250000,
    accentColor: "#06b6d4",
    odds: [
      { rarity: "Epic", chancePct: 35 },
      { rarity: "Legendary", chancePct: 50 },
      { rarity: "Exotic", chancePct: 15 }
    ]
  }
];
