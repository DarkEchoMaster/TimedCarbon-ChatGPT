/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Manufacturer-Direct Storefront & Pack Ordering System
 * - Step-by-step purchase flow organized directly by vehicle manufacturer:
 *   Step 1: Select Manufacturer
 *   Step 2: Select Factory Vehicle or Manufacturer Supply Pack
 *   Step 3: Choose Payment Method (CRYSTALS, In-Game $CR, or Express Card Checkout)
 *   Step 4: Order Confirmation & Instant Delivery / Pack Reveal
 */

import React, { useState, useMemo, useEffect } from "react";
import { useGame } from "../../context/GameContext";
import { ALL_MANUFACTURER_BODY_CATALOGS, ManufacturerBodyCatalog } from "../../data/manufacturerBodyParts";
import { CAR_PACKS, PART_PACKS } from "../../data/partsData";
import { PackCurrency, PackOpeningResult, Vehicle } from "../../types";
import Vehicle3DViewer from "../track/Vehicle3DViewer";
import Vehicle3DThumbnail from "../track/Vehicle3DThumbnail";
import Pack3DViewer from "../track/Pack3DViewer";
import Part3DThumbnail from "../track/Part3DThumbnail";
import PacksStoreSection from "../packs/PacksStoreSection";
import MobileTabDropdown from "../ui/MobileTabDropdown";
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  CheckCircle2,
  Coins,
  CreditCard,
  Gem,
  Package,
  Rotate3d,
  Search,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Wrench,
  Zap,
  AlertCircle
} from "lucide-react";

interface FactoryShowroomViewProps {
  initialSubTab?: string;
}

type StoreMode = "manufacturer" | "packs";
type CheckoutStep = 1 | 2 | 3 | 4;
type DisciplineFilter = "all" | "gt" | "jdm" | "hyper" | "muscle" | "classic";
type GatewayPartner = "Credit / Debit Card" | "Apple Pay / Google Pay" | "Express Pay";

interface FactoryVehicleOffer {
  id: string;
  manufacturer: string;
  model: string;
  tagline: string;
  rarity: "Rare" | "Epic" | "Legendary";
  baseCPR: number;
  horsepower: number;
  topSpeedMph: number;
  priceCrystals: number;
  priceCr: number;
  priceUsd: number;
  paintColor: string;
}

type SelectedItem =
  | { kind: "vehicle"; vehicle: FactoryVehicleOffer }
  | { kind: "car_pack"; packId: string; title: string; subtitle: string; priceCrystals: number; priceCr: number; priceUsd: number; accentColor: string }
  | { kind: "part_pack"; packId: string; title: string; subtitle: string; priceCrystals: number; priceCr: number; priceUsd: number; accentColor: string };

interface ManufacturerModelBlueprint {
  model: string;
  tagline: string;
  rarity: "Rare" | "Epic" | "Legendary";
  baseCPR: number;
  horsepower: number;
  topSpeedMph: number;
  priceCrystals: number;
  priceCr: number;
  discipline: DisciplineFilter;
}

const MANUFACTURER_CATALOG_MODELS: Record<string, ManufacturerModelBlueprint[]> = {
  Kestrel: [
    {
      model: "Kestrel 667 GT2",
      tagline: "FIA GT2 Twin-Turbo Carbon Endurance Coupe",
      rarity: "Epic",
      baseCPR: 775,
      horsepower: 780,
      topSpeedMph: 218,
      priceCrystals: 145,
      priceCr: 15000,
      discipline: "gt"
    },
    {
      model: "Kestrel Inferno R",
      tagline: "Factory Works Dry-Carbon Time-Attack Flagship",
      rarity: "Legendary",
      baseCPR: 825,
      horsepower: 880,
      topSpeedMph: 230,
      priceCrystals: 235,
      priceCr: 23500,
      discipline: "gt"
    }
  ],
  Mercer: [
    {
      model: "Mercer Heritage Speedster",
      tagline: "Hand-Rolled Open-Cockpit Vintage Speedster",
      rarity: "Rare",
      baseCPR: 710,
      horsepower: 540,
      topSpeedMph: 189,
      priceCrystals: 95,
      priceCr: 9800,
      discipline: "classic"
    },
    {
      model: "Pacifica MX10",
      tagline: "Mille Miglia Works Alloy Collector Roadster",
      rarity: "Epic",
      baseCPR: 760,
      horsepower: 640,
      topSpeedMph: 204,
      priceCrystals: 155,
      priceCr: 16000,
      discipline: "classic"
    }
  ],
  Tetsuo: [
    {
      model: "Tetsuo Type-R 4-Rotor",
      tagline: "10,500 RPM Quad-Rotor Widebody Drift & Touge Icon",
      rarity: "Epic",
      baseCPR: 770,
      horsepower: 820,
      topSpeedMph: 214,
      priceCrystals: 140,
      priceCr: 14500,
      discipline: "jdm"
    },
    {
      model: "Ronin Z",
      tagline: "Tsukuba Carbon Time-Attack GT Wing Machine",
      rarity: "Legendary",
      baseCPR: 815,
      horsepower: 865,
      topSpeedMph: 224,
      priceCrystals: 215,
      priceCr: 21500,
      discipline: "jdm"
    }
  ],
  Vettori: [
    {
      model: "Spirit Z",
      tagline: "Mid-Engine Italian V12 Exotic Coupe",
      rarity: "Epic",
      baseCPR: 785,
      horsepower: 840,
      topSpeedMph: 222,
      priceCrystals: 175,
      priceCr: 17800,
      discipline: "gt"
    },
    {
      model: "Stradale V12",
      tagline: "Forged Carbon Corsa Monocoque 9,200 RPM Flagship",
      rarity: "Legendary",
      baseCPR: 835,
      horsepower: 915,
      topSpeedMph: 234,
      priceCrystals: 265,
      priceCr: 26500,
      discipline: "gt"
    }
  ],
  Caliber: [
    {
      model: "Thor Supercharger",
      tagline: "6.2L Blower-Fed Detroit Widebody Muscle Pickup",
      rarity: "Rare",
      baseCPR: 735,
      horsepower: 840,
      topSpeedMph: 208,
      priceCrystals: 115,
      priceCr: 12000,
      discipline: "muscle"
    },
    {
      model: "Caliber S",
      tagline: "3.0L Whipple Strip-Spec Heavy Torque Interceptor Truck",
      rarity: "Epic",
      baseCPR: 785,
      horsepower: 980,
      topSpeedMph: 216,
      priceCrystals: 170,
      priceCr: 17200,
      discipline: "muscle"
    }
  ],
  Kyber: [
    {
      model: "ZHX",
      tagline: "Quad-Motor Torque-Vectoring Cyber Hyper-EV",
      rarity: "Epic",
      baseCPR: 790,
      horsepower: 1120,
      topSpeedMph: 226,
      priceCrystals: 180,
      priceCr: 18500,
      discipline: "hyper"
    },
    {
      model: "Tachyon Hyperdrive",
      tagline: "Solid-State 900V Active-Aero Track Hypercar",
      rarity: "Legendary",
      baseCPR: 845,
      horsepower: 1280,
      topSpeedMph: 238,
      priceCrystals: 275,
      priceCr: 27500,
      discipline: "hyper"
    }
  ],
  Bruckner: [
    {
      model: "Cyber-9 Boxer Turbo",
      tagline: "Rear-Engined Twin-Turbo Flat-6 Precision Weapon",
      rarity: "Epic",
      baseCPR: 775,
      horsepower: 730,
      topSpeedMph: 215,
      priceCrystals: 150,
      priceCr: 15500,
      discipline: "gt"
    },
    {
      model: "Weissach GT3 RS",
      tagline: "Center-Lock Magnesium Track-Focused Endurance Spec",
      rarity: "Legendary",
      baseCPR: 820,
      horsepower: 790,
      topSpeedMph: 223,
      priceCrystals: 225,
      priceCr: 22800,
      discipline: "gt"
    }
  ],
  Echelon: [
    {
      model: "Echelon RS Prototype",
      tagline: "Teardrop Le Mans Closed-Cockpit Ground-Effect Racer",
      rarity: "Legendary",
      baseCPR: 830,
      horsepower: 960,
      topSpeedMph: 236,
      priceCrystals: 250,
      priceCr: 25000,
      discipline: "hyper"
    },
    {
      model: "S7 Twin-Turbo",
      tagline: "Venturi-Tunnel Carbon Prototype Long-Distance Spec",
      rarity: "Epic",
      baseCPR: 790,
      horsepower: 880,
      topSpeedMph: 227,
      priceCrystals: 185,
      priceCr: 18800,
      discipline: "hyper"
    }
  ],
  Acheron: [
    {
      model: "Stealth Interceptor",
      tagline: "Faceted Angular Titanium Stealth Fighter",
      rarity: "Epic",
      baseCPR: 795,
      horsepower: 890,
      topSpeedMph: 229,
      priceCrystals: 190,
      priceCr: 19200,
      discipline: "hyper"
    },
    {
      model: "Ramjet V10",
      tagline: "MATTE-RAM Dual-Intake Top-Speed Interceptor",
      rarity: "Legendary",
      baseCPR: 840,
      horsepower: 990,
      topSpeedMph: 240,
      priceCrystals: 260,
      priceCr: 26000,
      discipline: "hyper"
    }
  ],
  Hellion: [
    {
      model: "Sierra-X Drag",
      tagline: "Beadlock Slick Street-Legal Quarter-Mile Drag Truck",
      rarity: "Epic",
      baseCPR: 765,
      horsepower: 1180,
      topSpeedMph: 212,
      priceCrystals: 155,
      priceCr: 15800,
      discipline: "muscle"
    },
    {
      model: "Pro-Mod 1500 Drag Spec",
      tagline: "Tubular Wheelie-Bar Twin-Chute Top-Fuel Monster Truck",
      rarity: "Legendary",
      baseCPR: 825,
      horsepower: 1500,
      topSpeedMph: 228,
      priceCrystals: 240,
      priceCr: 24000,
      discipline: "muscle"
    }
  ],
  Bramwell: [
    {
      model: "Aeon 27B",
      tagline: "Clamshell-Bonnet British Twin-Turbo Grand Tourer",
      rarity: "Rare",
      baseCPR: 730,
      horsepower: 680,
      topSpeedMph: 207,
      priceCrystals: 115,
      priceCr: 11800,
      discipline: "classic"
    },
    {
      model: "Bramwell GT",
      tagline: "Swan-Wing Satin Coachbuilt Executive Track GT",
      rarity: "Epic",
      baseCPR: 775,
      horsepower: 765,
      topSpeedMph: 219,
      priceCrystals: 165,
      priceCr: 16800,
      discipline: "gt"
    }
  ],
  Celeris: [
    {
      model: "Celeris GT",
      tagline: "Boat-Tail Streamlined V10 Speed-Record Coupe",
      rarity: "Epic",
      baseCPR: 790,
      horsepower: 890,
      topSpeedMph: 232,
      priceCrystals: 185,
      priceCr: 18600,
      discipline: "hyper"
    },
    {
      model: "V10 Atelier",
      tagline: "9,500 RPM Titanium Valvetrain Longtail Flagship",
      rarity: "Legendary",
      baseCPR: 838,
      horsepower: 970,
      topSpeedMph: 242,
      priceCrystals: 255,
      priceCr: 25500,
      discipline: "hyper"
    }
  ],
  Kaze: [
    {
      model: "FR-S Rocket Bunny",
      tagline: "Riveted Widebody Drift Coupe w/ Exposed Bash Bar",
      rarity: "Epic",
      baseCPR: 712,
      horsepower: 540,
      topSpeedMph: 184,
      priceCrystals: 95,
      priceCr: 9800,
      discipline: "jdm"
    },
    {
      model: "tC Time-Attack",
      tagline: "Front-Track Street Hatch w/ Chassis-Mount Wing",
      rarity: "Rare",
      baseCPR: 675,
      horsepower: 485,
      topSpeedMph: 176,
      priceCrystals: 72,
      priceCr: 7400,
      discipline: "jdm"
    }
  ],
  Kranz: [
    {
      model: "M4 GT3",
      tagline: "Twin-Kidney CFRP GT3 Coupe w/ Hofmeister Kink",
      rarity: "Legendary",
      baseCPR: 805,
      horsepower: 710,
      topSpeedMph: 214,
      priceCrystals: 195,
      priceCr: 19600,
      discipline: "gt"
    },
    {
      model: "M3 Touring Spec",
      tagline: "CSL Power-Dome Bavarian Twin-Turbo Performance Spec",
      rarity: "Epic",
      baseCPR: 752,
      horsepower: 660,
      topSpeedMph: 204,
      priceCrystals: 140,
      priceCr: 14200,
      discipline: "gt"
    }
  ],
  Verona: [
    {
      model: "SF90 Stradale",
      tagline: "Mid-Engine F1 S-Duct Hybrid V8 Maranello Flagship",
      rarity: "Legendary",
      baseCPR: 838,
      horsepower: 986,
      topSpeedMph: 238,
      priceCrystals: 285,
      priceCr: 28500,
      discipline: "hyper"
    },
    {
      model: "488 Pista",
      tagline: "Lexan Glass Engine Deck & Corse Aero Berlinetta",
      rarity: "Legendary",
      baseCPR: 816,
      horsepower: 840,
      topSpeedMph: 228,
      priceCrystals: 235,
      priceCr: 23500,
      discipline: "gt"
    }
  ],
  Hoshino: [
    {
      model: "GT-R Nismo R35",
      tagline: "Exposed FMIC Godzilla AWD Coupe w/ Quad-Ring Taillights",
      rarity: "Legendary",
      baseCPR: 818,
      horsepower: 865,
      topSpeedMph: 224,
      priceCrystals: 220,
      priceCr: 22000,
      discipline: "jdm"
    },
    {
      model: "Skyline GT-R R34",
      tagline: "Z-Tune Omori Factory ATTESA E-TS Legend",
      rarity: "Epic",
      baseCPR: 768,
      horsepower: 740,
      topSpeedMph: 208,
      priceCrystals: 165,
      priceCr: 16500,
      discipline: "jdm"
    }
  ]
};

const DISCIPLINE_OPTIONS: { id: DisciplineFilter; label: string }[] = [
  { id: "all", label: "All Manufacturers (16)" },
  { id: "gt", label: "GT & Endurance" },
  { id: "jdm", label: "JDM & Touge" },
  { id: "hyper", label: "Hyper-EV & Stealth" },
  { id: "muscle", label: "Muscle & Drag" },
  { id: "classic", label: "Classic & Heritage" }
];

export default function FactoryShowroomView({ initialSubTab = "storefront" }: FactoryShowroomViewProps) {
  const {
    playerProfile,
    setActiveTab,
    setSelectedVehicleId,
    mintFactoryVehicle,
    openCarPack,
    openPartPack
  } = useGame();

  const [storeMode, setStoreMode] = useState<StoreMode>(
    initialSubTab === "packs" ? "packs" : "manufacturer"
  );
  const [step, setStep] = useState<CheckoutStep>(1);
  const [searchQuery, setSearchQuery] = useState("");
  const [disciplineFilter, setDisciplineFilter] = useState<DisciplineFilter>("all");
  const [selectedCatalog, setSelectedCatalog] = useState<ManufacturerBodyCatalog>(ALL_MANUFACTURER_BODY_CATALOGS[0]);
  const [previewModelInStep2, setPreviewModelInStep2] = useState<string | null>(null);
  const [selectedItem, setSelectedItem] = useState<SelectedItem | null>(null);

  // Step 3 Payment State
  const [paymentMethod, setPaymentMethod] = useState<PackCurrency>("CRYSTALS");
  const [gatewayPartner, setGatewayPartner] = useState<GatewayPartner>("Credit / Debit Card");
  const [buyerEmail, setBuyerEmail] = useState("pilot@timedcarbon.io");
  const [isProcessing, setIsProcessing] = useState(false);
  const [checkoutError, setCheckoutError] = useState<string | null>(null);

  // Step 4 Confirmation State
  const [orderNumber, setOrderNumber] = useState("");
  const [confirmedVehicle, setConfirmedVehicle] = useState<Vehicle | null>(null);
  const [confirmedPackResult, setConfirmedPackResult] = useState<PackOpeningResult | null>(null);
  const [confirmedPaymentLabel, setConfirmedPaymentLabel] = useState("");

  useEffect(() => {
    setStoreMode(initialSubTab === "packs" ? "packs" : "manufacturer");
  }, [initialSubTab]);

  const filteredManufacturers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return ALL_MANUFACTURER_BODY_CATALOGS.filter((cat) => {
      const models = MANUFACTURER_CATALOG_MODELS[cat.manufacturerName] || [];
      const matchesDiscipline =
        disciplineFilter === "all" || models.some((m) => m.discipline === disciplineFilter);
      const matchesQuery =
        !q ||
        cat.manufacturerName.toLowerCase().includes(q) ||
        cat.manufacturerLabel.toLowerCase().includes(q) ||
        cat.bodyTypeTitle.toLowerCase().includes(q) ||
        models.some((m) => m.model.toLowerCase().includes(q));
      return matchesDiscipline && matchesQuery;
    });
  }, [searchQuery, disciplineFilter]);

  const activeCatalogVehicles: FactoryVehicleOffer[] = useMemo(() => {
    const blueprints = MANUFACTURER_CATALOG_MODELS[selectedCatalog.manufacturerName] || [];
    return blueprints.map((bp, index) => ({
      id: `factory-${selectedCatalog.familyId}-${index + 1}`,
      manufacturer: selectedCatalog.manufacturerName,
      model: bp.model,
      tagline: bp.tagline,
      rarity: bp.rarity,
      baseCPR: bp.baseCPR,
      horsepower: bp.horsepower,
      topSpeedMph: bp.topSpeedMph,
      priceCrystals: bp.priceCrystals,
      priceCr: bp.priceCr,
      priceUsd: parseFloat((bp.priceCrystals * 0.0145 + 4.99).toFixed(2)),
      paintColor: selectedCatalog.accentColor
    }));
  }, [selectedCatalog]);

  const activeCatalogPacks = useMemo(() => {
    const factoryCarPack = CAR_PACKS[1] || CAR_PACKS[0];
    const worksPartPack = PART_PACKS[1] || PART_PACKS[0];
    return {
      carPack: {
        kind: "car_pack" as const,
        packId: factoryCarPack.id,
        title: `${selectedCatalog.manufacturerName} Factory Car Pack`,
        subtitle: `Guaranteed ${selectedCatalog.manufacturerName} chassis drop + pre-installed Works hardware chance`,
        priceCrystals: factoryCarPack.priceCrystals,
        priceCr: factoryCarPack.priceCr,
        priceUsd: parseFloat((factoryCarPack.priceCrystals * 0.0145 + 2.99).toFixed(2)),
        accentColor: selectedCatalog.accentColor
      },
      partPack: {
        kind: "part_pack" as const,
        packId: worksPartPack.id,
        title: `${selectedCatalog.manufacturerName} Works Part Pack`,
        subtitle: `${worksPartPack.itemCount} modular performance components + guaranteed ${selectedCatalog.manufacturerName} Works Part`,
        priceCrystals: worksPartPack.priceCrystals,
        priceCr: worksPartPack.priceCr,
        priceUsd: parseFloat((worksPartPack.priceCrystals * 0.0145 + 1.99).toFixed(2)),
        accentColor: selectedCatalog.accentColor
      }
    };
  }, [selectedCatalog]);

  const handleSelectManufacturer = (catalog: ManufacturerBodyCatalog) => {
    setSelectedCatalog(catalog);
    const firstModel = MANUFACTURER_CATALOG_MODELS[catalog.manufacturerName]?.[0]?.model || null;
    setPreviewModelInStep2(firstModel);
    setCheckoutError(null);
    setStep(2);
  };

  const handleProceedToCheckout = (item: SelectedItem) => {
    setSelectedItem(item);
    setCheckoutError(null);
    setStep(3);
  };

  const handleCompletePurchase = () => {
    if (!selectedItem || isProcessing) return;
    setCheckoutError(null);
    setIsProcessing(true);

    const delayMs = paymentMethod === "CARD" ? 450 : 220;
    setTimeout(() => {
      if (selectedItem.kind === "vehicle") {
        const res = mintFactoryVehicle({
          manufacturer: selectedItem.vehicle.manufacturer,
          model: selectedItem.vehicle.model,
          priceCrystals: selectedItem.vehicle.priceCrystals,
          priceCr: selectedItem.vehicle.priceCr,
          baseCPR: selectedItem.vehicle.baseCPR,
          horsepower: selectedItem.vehicle.horsepower,
          rarity: selectedItem.vehicle.rarity,
          paintColor: selectedItem.vehicle.paintColor,
          currency: paymentMethod
        });
        if (!res.success || !res.vehicle) {
          setCheckoutError(res.message);
          setIsProcessing(false);
          return;
        }
        setConfirmedVehicle(res.vehicle);
        setConfirmedPackResult(null);
        setConfirmedPaymentLabel(
          paymentMethod === "CRYSTALS"
            ? `${selectedItem.vehicle.priceCrystals.toLocaleString()} CRYS`
            : paymentMethod === "CARD"
            ? `$${selectedItem.vehicle.priceUsd.toFixed(2)} USD via ${gatewayPartner}`
            : `${selectedItem.vehicle.priceCr.toLocaleString()} CR`
        );
      } else if (selectedItem.kind === "car_pack") {
        const res = openCarPack(selectedItem.packId, paymentMethod, selectedCatalog.manufacturerName);
        if (!res.success || !res.result) {
          setCheckoutError(res.message);
          setIsProcessing(false);
          return;
        }
        setConfirmedPackResult(res.result);
        setConfirmedVehicle(res.result.pulledVehicle || null);
        setConfirmedPaymentLabel(
          paymentMethod === "CRYSTALS"
            ? `${selectedItem.priceCrystals.toLocaleString()} CRYS`
            : paymentMethod === "CARD"
            ? `$${selectedItem.priceUsd.toFixed(2)} USD via ${gatewayPartner}`
            : `${selectedItem.priceCr.toLocaleString()} CR`
        );
      } else {
        const res = openPartPack(selectedItem.packId, paymentMethod, selectedCatalog.manufacturerName);
        if (!res.success || !res.result) {
          setCheckoutError(res.message);
          setIsProcessing(false);
          return;
        }
        setConfirmedPackResult(res.result);
        setConfirmedVehicle(null);
        setConfirmedPaymentLabel(
          paymentMethod === "CRYSTALS"
            ? `${selectedItem.priceCrystals.toLocaleString()} CRYS`
            : paymentMethod === "CARD"
            ? `$${selectedItem.priceUsd.toFixed(2)} USD via ${gatewayPartner}`
            : `${selectedItem.priceCr.toLocaleString()} CR`
        );
      }

      setOrderNumber(`TC-${Date.now().toString().slice(-6)}`);
      setIsProcessing(false);
      setStep(4);
    }, delayMs);
  };

  return (
    <div className="space-y-6 pb-8">
      {/* Top Store Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-white/10 pb-5">
        <div>
          <h1 className="text-2xl font-black italic text-white uppercase tracking-wider">
            Manufacturer Showroom
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Buy direct vehicles and sealed packs from any of 16 manufacturers with CRYSTALS, CR, or Card.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center gap-4 shrink-0">
          <div className="flex items-center gap-4 font-mono text-xs tabular-nums">
            <span className="text-cyan-300 font-bold">
              {Math.round(playerProfile.crystalBalance || 0).toLocaleString()} CRYS
            </span>
            <span className="text-slate-600">·</span>
            <span className="text-amber-300 font-bold">{playerProfile.credits.toLocaleString()} CR</span>
          </div>

          <div className="md:hidden">
            <MobileTabDropdown
              id="mobile-store-mode-select"
              label="Storefront Mode"
              ariaLabel="Switch storefront view"
              value={storeMode}
              onChange={(val) => setStoreMode(val as StoreMode)}
              accent="cyan"
              options={[
                { value: "manufacturer", label: "Manufacturer Direct (Step-by-Step)" },
                { value: "packs", label: "All Car & Part Packs" }
              ]}
            />
          </div>

          <div className="hidden md:flex items-center gap-2">
            <button
              type="button"
              onClick={() => setStoreMode("manufacturer")}
              className={`px-3.5 py-2 rounded-lg font-bold text-xs flex items-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer ${
                storeMode === "manufacturer"
                  ? "bg-cyan-500 text-black font-black"
                  : "bg-white/5 text-slate-300 hover:text-white"
              }`}
            >
              <Building2 className="w-4 h-4" />
              <span>By Manufacturer</span>
            </button>
            <button
              type="button"
              onClick={() => setStoreMode("packs")}
              className={`px-3.5 py-2 rounded-lg font-bold text-xs flex items-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer ${
                storeMode === "packs"
                  ? "bg-purple-600 text-white"
                  : "bg-white/5 text-slate-300 hover:text-white"
              }`}
            >
              <Package className="w-4 h-4" />
              <span>All Packs</span>
            </button>
          </div>
        </div>
      </div>

      {/* Quick Packs Storefront Mode */}
      {storeMode === "packs" ? (
        <PacksStoreSection />
      ) : (
        <div className="space-y-6">
          {/* 4-Step Progress Bar */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-2.5">
            {[
              { num: 1 as CheckoutStep, title: "1. Manufacturer", sub: "Select brand" },
              { num: 2 as CheckoutStep, title: "2. Car or Pack", sub: selectedCatalog.manufacturerName },
              { num: 3 as CheckoutStep, title: "3. Payment", sub: "CRYS · CR · Card" },
              { num: 4 as CheckoutStep, title: "4. Delivered", sub: "In Garage" }
            ].map((s) => {
              const isCurrent = step === s.num;
              const isCompleted = step > s.num;
              const canJumpBack = isCompleted && step !== 4;
              return (
                <button
                  key={s.num}
                  type="button"
                  disabled={!canJumpBack}
                  onClick={() => canJumpBack && setStep(s.num)}
                  className={`px-3.5 py-2.5 rounded-xl border text-left transition-colors flex items-center justify-between gap-2 ${
                    isCurrent
                      ? "bg-cyan-500/15 border-cyan-400 text-white"
                      : isCompleted
                      ? "bg-emerald-950/25 border-emerald-500/35 text-emerald-200 cursor-pointer"
                      : "bg-black/40 border-white/10 text-slate-500 cursor-default"
                  }`}
                >
                  <div className="min-w-0">
                    <div className="text-xs font-bold truncate">{s.title}</div>
                    <div className="text-[11px] font-mono opacity-75 truncate">{s.sub}</div>
                  </div>
                  {isCompleted && <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />}
                </button>
              );
            })}
          </div>

          {/* STEP 1: SELECT MANUFACTURER */}
          {step === 1 && (
            <div className="space-y-5">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                <div className="relative flex-1 max-w-sm">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search manufacturer or model..."
                    className="w-full bg-black/50 border border-white/10 focus:border-cyan-400 rounded-xl pl-9 pr-4 py-2 text-xs text-white placeholder:text-slate-500 focus:outline-none"
                  />
                </div>

                <div className="md:hidden">
                  <MobileTabDropdown
                    id="mobile-mfg-discipline-select"
                    label="Discipline"
                    ariaLabel="Filter manufacturers by discipline"
                    value={disciplineFilter}
                    onChange={(val) => setDisciplineFilter(val as DisciplineFilter)}
                    accent="cyan"
                    options={DISCIPLINE_OPTIONS.map((opt) => ({ value: opt.id, label: opt.label }))}
                  />
                </div>

                <div className="hidden md:flex items-center gap-1.5 flex-wrap">
                  {DISCIPLINE_OPTIONS.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setDisciplineFilter(opt.id)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap cursor-pointer ${
                        disciplineFilter === opt.id
                          ? "bg-cyan-500 text-black"
                          : "bg-white/5 text-slate-300 hover:text-white"
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                {filteredManufacturers.map((catalog) => {
                  const models = MANUFACTURER_CATALOG_MODELS[catalog.manufacturerName] || [];
                  const flagshipModel = models[0]?.model || `${catalog.manufacturerName} GT`;
                  const startingCrystals = models[0]?.priceCrystals ?? 125;

                  return (
                    <div
                      key={catalog.familyId}
                      onClick={() => handleSelectManufacturer(catalog)}
                      className="rounded-xl overflow-hidden bg-black/50 border border-white/10 hover:border-cyan-400/60 flex flex-col justify-between group cursor-pointer transition-all"
                    >
                      <div className="h-44 bg-gradient-to-b from-slate-900/90 to-black flex items-center justify-center p-2">
                        <Vehicle3DThumbnail
                          vehicle={{
                            manufacturer: catalog.manufacturerName,
                            model: flagshipModel,
                            cosmetics: {
                              ...catalog.defaultBodyCosmetics,
                              paintColor: catalog.accentColor,
                              paintFinish: "metallic"
                            }
                          }}
                          width={420}
                          height={220}
                          className="w-full h-full transition-transform duration-300 group-hover:scale-105"
                        />
                      </div>

                      <div className="p-4 space-y-2.5 border-t border-white/5">
                        <div className="flex items-baseline justify-between gap-2">
                          <h2 className="text-base font-black text-white group-hover:text-cyan-300 transition-colors truncate">
                            {catalog.manufacturerLabel}
                          </h2>
                          <span className="text-xs font-mono text-cyan-300 font-bold tabular-nums shrink-0">
                            From {startingCrystals.toLocaleString()} CRYS
                          </span>
                        </div>

                        <div className="text-xs text-slate-400 truncate">
                          {catalog.bodyTypeTitle} · {models.length} Models
                        </div>

                        <div className="pt-1 flex items-center justify-between text-xs font-bold text-cyan-400">
                          <span>Browse Showroom</span>
                          <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* STEP 2: SELECT CAR OR MANUFACTURER PACK */}
          {step === 2 && (
            <div className="space-y-6">
              <div className="flex items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setStep(1)}
                    className="px-3 py-2 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-slate-200 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                  >
                    <ArrowLeft className="w-4 h-4 text-cyan-400" />
                    <span>All Brands</span>
                  </button>
                  <h2 className="text-xl font-black italic text-white uppercase">
                    {selectedCatalog.manufacturerLabel}
                  </h2>
                </div>
              </div>

              {previewModelInStep2 && (
                <div className="bg-glass rounded-2xl border border-white/10 p-5 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
                  <div className="lg:col-span-7 rounded-xl overflow-hidden bg-black/80 border border-white/10">
                    <Vehicle3DViewer
                      vehicle={{
                        manufacturer: selectedCatalog.manufacturerName,
                        model: previewModelInStep2,
                        cosmetics: {
                          ...selectedCatalog.defaultBodyCosmetics,
                          paintColor: selectedCatalog.accentColor,
                          paintFinish: "metallic"
                        }
                      }}
                      height={260}
                      autoRotate
                      interactive
                      lightingPreset="cyber"
                    />
                  </div>
                  <div className="lg:col-span-5 space-y-2.5">
                    <span className="text-xs font-mono text-cyan-400 flex items-center gap-1.5">
                      <Rotate3d className="w-3.5 h-3.5" /> 3D Chassis Preview
                    </span>
                    <h3 className="text-2xl font-black italic text-white">{previewModelInStep2}</h3>
                    <p className="text-xs text-slate-400 leading-relaxed">{selectedCatalog.bodyTypeSummary}</p>
                    <div className="text-xs font-mono text-slate-300 pt-1">
                      Factory Kit: {selectedCatalog.defaultBodyCosmetics.bodyKit}
                    </div>
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {activeCatalogVehicles.map((offer) => (
                  <div
                    key={offer.id}
                    className="rounded-xl overflow-hidden bg-black/50 border border-white/10 hover:border-cyan-400/50 flex flex-col justify-between transition-all"
                  >
                    <div className="h-44 bg-gradient-to-b from-slate-900/90 to-black flex items-center justify-center p-2">
                      <Vehicle3DThumbnail
                        vehicle={{
                          manufacturer: offer.manufacturer,
                          model: offer.model,
                          cosmetics: {
                            ...selectedCatalog.defaultBodyCosmetics,
                            paintColor: offer.paintColor,
                            paintFinish: "metallic"
                          }
                        }}
                        width={420}
                        height={220}
                        className="w-full h-full"
                      />
                    </div>

                    <div className="p-4 space-y-3 border-t border-white/5">
                      <div>
                        <div className="flex items-baseline justify-between gap-2">
                          <h4 className="text-base font-black text-white">{offer.model}</h4>
                          <span className="text-sm font-mono font-black text-cyan-300 tabular-nums">
                            {offer.priceCrystals.toLocaleString()} CRYS
                          </span>
                        </div>
                        <div className="text-xs font-mono text-slate-400 mt-0.5 tabular-nums">
                          {offer.rarity} · {offer.baseCPR} CPR · {offer.horsepower} HP · {offer.topSpeedMph} MPH
                        </div>
                        <div className="text-[11px] font-mono text-slate-400 mt-1 tabular-nums">
                          Or {offer.priceCr.toLocaleString()} CR · ${offer.priceUsd.toFixed(2)} Card
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setPreviewModelInStep2(offer.model)}
                          className="px-3 py-2 rounded-lg bg-white/5 hover:bg-white/10 text-slate-300 text-xs font-bold whitespace-nowrap cursor-pointer"
                        >
                          Preview
                        </button>
                        <button
                          type="button"
                          onClick={() => handleProceedToCheckout({ kind: "vehicle", vehicle: offer })}
                          className="flex-1 py-2 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-black font-black text-xs uppercase flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          <span>Select Vehicle</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {[activeCatalogPacks.carPack, activeCatalogPacks.partPack].map((pack) => (
                  <div
                    key={pack.kind}
                    className="rounded-xl overflow-hidden bg-black/50 border border-white/10 hover:border-purple-400/50 flex flex-col justify-between transition-all"
                  >
                    <Pack3DViewer
                      packType={pack.kind === "car_pack" ? "car" : "part"}
                      packId={pack.packId}
                      tierLabel={`${selectedCatalog.manufacturerName.toUpperCase()} SUPPLY`}
                      accentColor={pack.accentColor}
                      manufacturerHint={selectedCatalog.manufacturerName}
                      height={175}
                      autoRotate
                    />

                    <div className="p-4 space-y-3 border-t border-white/5">
                      <div>
                        <div className="flex items-baseline justify-between gap-2">
                          <h4 className="text-base font-black text-white">{pack.title}</h4>
                          <span className="text-sm font-mono font-black text-purple-300 tabular-nums shrink-0">
                            {pack.priceCrystals.toLocaleString()} CRYS
                          </span>
                        </div>
                        <p className="text-xs text-slate-400 mt-1">{pack.subtitle}</p>
                        <div className="text-[11px] font-mono text-slate-400 mt-1 tabular-nums">
                          Or {pack.priceCr.toLocaleString()} CR · ${pack.priceUsd.toFixed(2)} Card
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleProceedToCheckout(pack)}
                        className="w-full py-2.5 rounded-lg bg-purple-600 hover:bg-purple-500 text-white font-black text-xs uppercase flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <span>Select Pack</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ========================================================== */}
          {/* STEP 3: CHECKOUT & EXPRESS PAYMENT                         */}
          {/* ========================================================== */}
          {step === 3 && selectedItem && (
            <div className="space-y-6">
              <div className="bg-glass rounded-2xl p-4 sm:p-5 border border-cyan-500/35 flex items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setStep(2)}
                    className="min-h-[44px] px-3.5 py-2 rounded-xl bg-white/5 hover:bg-white/15 border border-white/15 text-slate-200 hover:text-white font-mono text-xs font-bold flex items-center gap-2 transition-all cursor-pointer shrink-0"
                  >
                    <ArrowLeft className="w-4 h-4 text-cyan-400" />
                    <span>Back to {selectedCatalog.manufacturerName}</span>
                  </button>
                  <div>
                    <div className="text-[10px] font-mono uppercase tracking-widest text-cyan-400 font-bold">
                      STEP 3 · CHECKOUT &amp; PAYMENT METHOD
                    </div>
                    <h2 className="text-xl sm:text-2xl font-black italic text-white uppercase">
                      Complete Your Order
                    </h2>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                {/* Order Summary Preview */}
                <div className="lg:col-span-6 bg-glass rounded-2xl border border-white/10 p-5 space-y-4">
                  <div className="text-[11px] font-mono font-bold uppercase tracking-widest text-slate-400">
                    SELECTED ITEM · {selectedCatalog.manufacturerLabel.toUpperCase()}
                  </div>

                  {selectedItem.kind === "vehicle" ? (
                    <>
                      <div className="rounded-2xl overflow-hidden bg-[#050711] border border-white/10">
                        <Vehicle3DViewer
                          vehicle={{
                            manufacturer: selectedItem.vehicle.manufacturer,
                            model: selectedItem.vehicle.model,
                            cosmetics: {
                              ...selectedCatalog.defaultBodyCosmetics,
                              paintColor: selectedItem.vehicle.paintColor,
                              paintFinish: "metallic"
                            }
                          }}
                          height={250}
                          autoRotate
                          interactive
                          lightingPreset="cyber"
                        />
                      </div>
                      <div>
                        <h3 className="text-2xl font-black italic text-white">{selectedItem.vehicle.model}</h3>
                        <p className="text-xs text-slate-300 mt-1">{selectedItem.vehicle.tagline}</p>
                      </div>
                      <div className="grid grid-cols-3 gap-3 font-mono text-xs bg-black/50 border border-white/10 rounded-xl p-3 tabular-nums">
                        <div>
                          <span className="text-[10px] text-slate-400 block">BASE CPR</span>
                          <span className="text-cyan-300 font-black">{selectedItem.vehicle.baseCPR}</span>
                        </div>
                        <div>
                          <span className="text-[10px] text-slate-400 block">POWER</span>
                          <span className="text-white font-black">{selectedItem.vehicle.horsepower} HP</span>
                        </div>
                        <div>
                          <span className="text-[10px] text-slate-400 block">TOP SPEED</span>
                          <span className="text-emerald-300 font-black">{selectedItem.vehicle.topSpeedMph} MPH</span>
                        </div>
                      </div>
                    </>
                  ) : (
                    <>
                      <Pack3DViewer
                        packType={selectedItem.kind === "car_pack" ? "car" : "part"}
                        packId={selectedItem.packId}
                        tierLabel={`${selectedCatalog.manufacturerName.toUpperCase()} DIRECT`}
                        accentColor={selectedItem.accentColor}
                        manufacturerHint={selectedCatalog.manufacturerName}
                        height={240}
                        autoRotate
                      />
                      <div>
                        <h3 className="text-2xl font-black italic text-white">{selectedItem.title}</h3>
                        <p className="text-xs text-slate-300 mt-1">{selectedItem.subtitle}</p>
                      </div>
                    </>
                  )}
                </div>

                {/* Payment Method Selector */}
                <div className="lg:col-span-6 bg-glass rounded-2xl border border-cyan-500/30 p-5 sm:p-6 space-y-5">
                  <div>
                    <h3 className="text-sm font-mono font-black uppercase tracking-wider text-white">
                      Choose Payment Rail
                    </h3>
                    <p className="text-xs text-slate-400 mt-0.5">
                      Pay directly with in-game balances or complete instant express card checkout.
                    </p>
                  </div>

                  {checkoutError && (
                    <div className="bg-red-950/60 border border-red-500/60 text-red-200 px-4 py-3 rounded-xl font-mono text-xs flex items-center gap-2">
                      <AlertCircle className="w-4 h-4 text-red-400 shrink-0" />
                      <span>{checkoutError}</span>
                    </div>
                  )}

                  {(() => {
                    const priceCrystals = selectedItem.kind === "vehicle" ? selectedItem.vehicle.priceCrystals : selectedItem.priceCrystals;
                    const priceCr = selectedItem.kind === "vehicle" ? selectedItem.vehicle.priceCr : selectedItem.priceCr;
                    const priceUsd = selectedItem.kind === "vehicle" ? selectedItem.vehicle.priceUsd : selectedItem.priceUsd;
                    const hasCrystals = (playerProfile.crystalBalance || 0) >= priceCrystals;
                    const hasCr = playerProfile.credits >= priceCr;

                    return (
                      <>
                        <div className="space-y-3">
                          {/* Option 1: CRYSTALS */}
                          <button
                            type="button"
                            onClick={() => setPaymentMethod("CRYSTALS")}
                            className={`w-full p-4 rounded-xl border text-left transition-all flex items-center justify-between gap-3 cursor-pointer ${
                              paymentMethod === "CRYSTALS"
                                ? "bg-cyan-500/15 border-cyan-400 shadow-md shadow-cyan-500/10"
                                : "bg-black/45 border-white/10 hover:border-white/25"
                            }`}
                          >
                            <div className="flex items-center gap-3">
                              <Gem className="w-5 h-5 text-cyan-400 shrink-0" />
                              <div>
                                <div className="text-xs font-mono font-black text-white uppercase">Crystal Vault Balance</div>
                                <div className="text-[11px] font-mono text-slate-400 tabular-nums">
                                  Available: {Math.round(playerProfile.crystalBalance || 0).toLocaleString()} CRYS {!hasCrystals && "· Insufficient"}
                                </div>
                              </div>
                            </div>
                            <span className="text-sm font-mono font-black text-cyan-300 tabular-nums">
                              {priceCrystals.toLocaleString()} CRYS
                            </span>
                          </button>

                          {/* Option 2: $CR Credits */}
                          <button
                            type="button"
                            onClick={() => setPaymentMethod("CR")}
                            className={`w-full p-4 rounded-xl border text-left transition-all flex items-center justify-between gap-3 cursor-pointer ${
                              paymentMethod === "CR"
                                ? "bg-amber-500/15 border-amber-400 shadow-md shadow-amber-500/10"
                                : "bg-black/45 border-white/10 hover:border-white/25"
                            }`}
                          >
                            <div className="flex items-center gap-3">
                              <Coins className="w-5 h-5 text-amber-400 shrink-0" />
                              <div>
                                <div className="text-xs font-mono font-black text-white uppercase">In-Game $CR Credits</div>
                                <div className="text-[11px] font-mono text-slate-400 tabular-nums">
                                  Available: {playerProfile.credits.toLocaleString()} CR {!hasCr && "· Insufficient"}
                                </div>
                              </div>
                            </div>
                            <span className="text-sm font-mono font-black text-amber-300 tabular-nums">
                              {priceCr.toLocaleString()} CR
                            </span>
                          </button>

                          {/* Option 3: Express Card Checkout */}
                          <button
                            type="button"
                            onClick={() => setPaymentMethod("CARD")}
                            className={`w-full p-4 rounded-xl border text-left transition-all flex items-center justify-between gap-3 cursor-pointer ${
                              paymentMethod === "CARD"
                                ? "bg-emerald-500/15 border-emerald-400 shadow-md shadow-emerald-500/10"
                                : "bg-black/45 border-white/10 hover:border-white/25"
                            }`}
                          >
                            <div className="flex items-center gap-3">
                              <CreditCard className="w-5 h-5 text-emerald-400 shrink-0" />
                              <div>
                                <div className="text-xs font-mono font-black text-white uppercase">Express Card Checkout</div>
                                <div className="text-[11px] font-mono text-slate-400">
                                  Credit/Debit Card, Apple Pay, or Express Pay
                                </div>
                              </div>
                            </div>
                            <span className="text-sm font-mono font-black text-emerald-300 tabular-nums">
                              ${priceUsd.toFixed(2)} USD
                            </span>
                          </button>
                        </div>

                        {/* Express Card Details */}
                        {paymentMethod === "CARD" && (
                          <div className="bg-black/55 border border-emerald-500/35 rounded-xl p-4 space-y-3">
                            <div className="text-[10px] font-mono font-bold uppercase tracking-wider text-emerald-300">
                              PAYMENT METHOD
                            </div>
                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                              {(["Credit / Debit Card", "Apple Pay / Google Pay", "Express Pay"] as GatewayPartner[]).map((gw) => (
                                <button
                                  key={gw}
                                  type="button"
                                  onClick={() => setGatewayPartner(gw)}
                                  className={`min-h-[40px] px-3 py-2 rounded-lg font-mono text-[11px] font-bold border transition-all cursor-pointer ${
                                    gatewayPartner === gw
                                      ? "bg-emerald-500/20 border-emerald-400 text-emerald-200"
                                      : "bg-black/50 border-white/10 text-slate-400 hover:text-white"
                                  }`}
                                >
                                  {gw}
                                </button>
                              ))}
                            </div>
                            <div>
                              <label className="block text-[10px] font-mono text-slate-400 uppercase mb-1">
                                Order Receipt Email
                              </label>
                              <input
                                type="email"
                                value={buyerEmail}
                                onChange={(e) => setBuyerEmail(e.target.value)}
                                className="w-full min-h-[42px] bg-black/70 border border-white/15 focus:border-emerald-400 rounded-lg px-3 py-2 text-xs font-mono text-white focus:outline-none"
                              />
                            </div>
                          </div>
                        )}

                        <button
                          type="button"
                          onClick={handleCompletePurchase}
                          disabled={
                            isProcessing ||
                            (paymentMethod === "CRYSTALS" && !hasCrystals) ||
                            (paymentMethod === "CR" && !hasCr)
                          }
                          className={`w-full min-h-[48px] px-5 py-3 rounded-xl font-mono font-black text-xs uppercase tracking-wider flex items-center justify-center gap-2 transition-all cursor-pointer ${
                            isProcessing ||
                            (paymentMethod === "CRYSTALS" && !hasCrystals) ||
                            (paymentMethod === "CR" && !hasCr)
                              ? "bg-slate-800 text-slate-500 border border-white/10 cursor-not-allowed"
                              : "bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-black shadow-lg shadow-cyan-500/25"
                          }`}
                        >
                          <ShoppingBag className="w-4 h-4" />
                          <span>
                            {isProcessing
                              ? "PROCESSING ORDER..."
                              : paymentMethod === "CARD"
                              ? `PAY $${priceUsd.toFixed(2)} VIA ${gatewayPartner.toUpperCase()}`
                              : paymentMethod === "CRYSTALS"
                              ? `CONFIRM ORDER (${priceCrystals.toLocaleString()} CRYS)`
                              : `CONFIRM ORDER (${priceCr.toLocaleString()} CR)`}
                          </span>
                        </button>
                      </>
                    );
                  })()}
                </div>
              </div>
            </div>
          )}

          {/* ========================================================== */}
          {/* STEP 4: ORDER CONFIRMATION & INSTANT DELIVERY / REVEAL     */}
          {/* ========================================================== */}
          {step === 4 && (
            <div className="space-y-6">
              <div className="bg-glass rounded-2xl p-5 border border-emerald-500/45 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-xl">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 text-emerald-400 text-[11px] font-mono font-bold uppercase tracking-widest">
                    <CheckCircle2 className="w-4 h-4" />
                    ORDER #{orderNumber} CONFIRMED · PAID {confirmedPaymentLabel}
                  </div>
                  <h2 className="text-2xl font-black italic text-white uppercase">
                    {confirmedVehicle
                      ? `${confirmedVehicle.manufacturer} ${confirmedVehicle.model} Delivered`
                      : confirmedPackResult?.packName || "Supply Drop Unsealed"}
                  </h2>
                </div>

                <div className="flex items-center gap-2 flex-wrap">
                  <button
                    type="button"
                    onClick={() => setStep(2)}
                    className="min-h-[44px] px-4 py-2 rounded-xl bg-white/5 hover:bg-white/15 border border-white/15 text-slate-200 font-mono text-xs font-bold cursor-pointer"
                  >
                    More from {selectedCatalog.manufacturerName}
                  </button>
                  <button
                    type="button"
                    onClick={() => setStep(1)}
                    className="min-h-[44px] px-4 py-2 rounded-xl bg-white/5 hover:bg-white/15 border border-white/15 text-slate-200 font-mono text-xs font-bold cursor-pointer"
                  >
                    All Manufacturers
                  </button>
                </div>
              </div>

              {/* Vehicle Delivered Card */}
              {confirmedVehicle && (
                <div className="bg-glass rounded-2xl border border-cyan-500/35 p-5 sm:p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
                  <div className="lg:col-span-7 rounded-2xl overflow-hidden bg-[#050711] border border-white/10">
                    <Vehicle3DViewer
                      vehicle={confirmedVehicle}
                      height={310}
                      autoRotate
                      interactive
                      lightingPreset="cyber"
                    />
                  </div>
                  <div className="lg:col-span-5 space-y-4">
                    <div className="text-xs font-mono text-cyan-300 font-bold uppercase">
                      CLASS {confirmedVehicle.class} · {confirmedVehicle.rarity} · UNIT #{confirmedVehicle.tokenId}
                    </div>
                    <div>
                      <div className="text-xs font-mono text-purple-300 uppercase font-bold">
                        {confirmedVehicle.manufacturer}
                      </div>
                      <h3 className="text-2xl sm:text-3xl font-black italic text-white">
                        {confirmedVehicle.model}
                      </h3>
                    </div>
                    <div className="grid grid-cols-2 gap-3 font-mono text-xs">
                      <div className="bg-black/60 rounded-xl p-3 border border-white/10">
                        <span className="text-[10px] text-slate-400 block">TOTAL CPR</span>
                        <span className="text-lg text-cyan-300 font-black tabular-nums flex items-center gap-1.5 mt-0.5">
                          <Zap className="w-4 h-4 text-amber-400" />
                          {confirmedVehicle.totalCPR}
                        </span>
                      </div>
                      <div className="bg-black/60 rounded-xl p-3 border border-white/10">
                        <span className="text-[10px] text-slate-400 block">HORSEPOWER</span>
                        <span className="text-lg text-white font-black tabular-nums block mt-0.5">
                          {confirmedVehicle.horsepower || 760} HP
                        </span>
                      </div>
                    </div>

                    {confirmedPackResult?.unlockedSpecializedParts && confirmedPackResult.unlockedSpecializedParts.length > 0 && (
                      <div className="bg-purple-950/40 border border-purple-500/40 rounded-xl p-3.5">
                        <div className="text-[10px] font-mono text-purple-300 font-bold uppercase flex items-center gap-1.5">
                          <ShieldCheck className="w-4 h-4 text-emerald-400" /> PRE-INSTALLED WORKS HARDWARE
                        </div>
                        <div className="text-sm font-bold text-white mt-1">
                          {confirmedPackResult.unlockedSpecializedParts[0].name} (+{confirmedPackResult.unlockedSpecializedParts[0].cprBonus} CPR)
                        </div>
                      </div>
                    )}

                    <button
                      type="button"
                      onClick={() => {
                        setSelectedVehicleId(confirmedVehicle.id);
                        setActiveTab("garage");
                      }}
                      className="w-full min-h-[46px] px-5 py-2.5 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-black font-mono font-black text-xs uppercase tracking-wider flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <span>INSPECT &amp; TUNE IN 3D GARAGE</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              )}

              {/* Part Pack Delivered Card */}
              {!confirmedVehicle && confirmedPackResult && (
                <div className="bg-glass rounded-2xl border border-purple-500/35 p-5 sm:p-6 space-y-5">
                  {confirmedPackResult.pulledParts && confirmedPackResult.pulledParts.length > 0 && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                      {confirmedPackResult.pulledParts.map((part) => (
                        <div
                          key={part.id}
                          className="bg-black/60 border border-white/10 rounded-xl p-3.5 flex items-center gap-3"
                        >
                          <div className="w-14 h-12 rounded-lg bg-slate-900 border border-white/10 flex items-center justify-center shrink-0 overflow-hidden">
                            <Part3DThumbnail
                              category={part.category.toLowerCase()}
                              variant={part.name}
                              tier={part.rarity}
                              className="w-12 h-10"
                            />
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="text-[10px] font-mono text-cyan-300 font-bold uppercase">
                              {part.rarity} · +{part.cprContribution} CPR
                            </div>
                            <div className="text-xs font-black text-white truncate mt-0.5">{part.name}</div>
                            <div className="text-[10px] font-mono text-slate-400 truncate">
                              {part.manufacturer} · {part.category}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {confirmedPackResult.unlockedSpecializedParts && confirmedPackResult.unlockedSpecializedParts.length > 0 && (
                    <div className="bg-purple-950/35 border border-purple-500/45 rounded-xl p-4 space-y-2">
                      <div className="flex items-center gap-2 text-xs font-mono font-black text-purple-300 uppercase">
                        <Sparkles className="w-4 h-4 text-emerald-400" />
                        UNLOCKED {selectedCatalog.manufacturerName.toUpperCase()} WORKS HARDWARE
                      </div>
                      {confirmedPackResult.unlockedSpecializedParts.map((spec) => (
                        <div key={spec.id} className="bg-black/50 border border-white/10 rounded-lg p-3 flex items-center justify-between gap-3">
                          <div>
                            <div className="text-sm font-black text-white">{spec.name}</div>
                            <p className="text-xs text-slate-300 mt-0.5">{spec.description}</p>
                          </div>
                          <div className="text-right font-mono shrink-0">
                            <span className="text-xs font-black text-amber-300 block">+{spec.cprBonus} CPR</span>
                            <span className="text-[10px] text-emerald-300">+{spec.hpBonus} HP</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={() => setActiveTab("garage")}
                      className="min-h-[46px] px-5 py-2.5 rounded-xl bg-gradient-to-r from-purple-500 to-cyan-500 hover:from-purple-400 hover:to-cyan-400 text-white font-mono font-black text-xs uppercase tracking-wider flex items-center gap-2 cursor-pointer"
                    >
                      <Wrench className="w-4 h-4" />
                      <span>EQUIP PARTS IN GARAGE</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
