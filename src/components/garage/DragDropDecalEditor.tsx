/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Interactive Drag-and-Drop Decal & Sticker Wrap Studio
 * Supports placing, dragging, resizing, rotating, colorizing, flipping, mirroring (L <-> R),
 * and layering basic geometric shapes & racing/street stickers across:
 *   - Body Panels: Hood, Roof, Left Side, Right Side, Rear Deck
 *   - Glass: Front Windshield Wrap & Sunstrip
 */

import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  Copy,
  Eye,
  FlipHorizontal,
  Layers,
  Plus,
  RotateCcw,
  Sparkles,
  Trash2
} from "lucide-react";
import {
  DecalStickerShape,
  DecalZone,
  PlacedDecalSticker,
  Vehicle,
  VehicleCosmetics
} from "../../types";
import {
  DECAL_STICKER_CATALOG,
  DECAL_ZONE_META,
  DecalStickerCatalogItem,
  drawStickerOnCanvas,
  getStickersForZone
} from "../../utils/decalStickerRenderer";

interface DragDropDecalEditorProps {
  vehicle: Vehicle;
  onUpdateCosmetics: (patch: Partial<VehicleCosmetics>) => void;
  onNotify?: (msg: string) => void;
}

const SWATCH_COLORS = [
  "#f8fafc",
  "#090d16",
  "#00f0ff",
  "#ef4444",
  "#f59e0b",
  "#facc15",
  "#10b981",
  "#3b82f6",
  "#a855f7",
  "#ec4899"
];

const PAINT_NAME_TO_HEX: Record<string, string> = {
  "Army Green": "#3b5334",
  "Black": "#111115",
  "Cobalt": "#2563eb",
  "Lavender": "#a78bfa",
  "Magenta": "#db2777",
  "Midnight Blue": "#0f2042",
  "Orange": "#ea580c",
  "Red": "#dc2626",
  "Teal": "#0d9488",
  "Titanium Silver": "#94a3b8",
  "White": "#f1f5f9",
  "Yellow": "#eab308",
  "Cyan": "#00f0ff",
  "Forest Green": "#15803d",
  "Burgundy": "#881337",
  "Charcoal": "#27272a",
  "Gold": "#d97706",
  "Sky Blue": "#38bdf8",
  "Olive": "#4d7c0f",
  "Bronze": "#92400e",
  "Gunmetal Gray": "#3f3f46",
  "Obsidian Matte": "#141418",
  "Carbon Weave": "#181c24",
  "Championship White": "#f8fafc",
  "Nardo Grey": "#64748b",
  "British Racing Green": "#064e3b",
  "Midnight Purple": "#3b0764",
  "Crimson Red": "#b91c1c",
  "Bayside Blue": "#0284c7"
};

function resolvePaintHex(color: string | undefined): string {
  if (!color) return "#1e293b";
  if (color.startsWith("#") || color.startsWith("rgb")) return color;
  return PAINT_NAME_TO_HEX[color] || "#1e293b";
}

function getStickerBounds(shape: DecalStickerShape, scale: number, aspectRatio: number) {
  const base = 30 * Math.max(0.2, scale);
  let widthFactor = 1.8;
  let heightFactor = 1.8;
  if (shape === "stripe_band") { widthFactor = 1.65; heightFactor = 0.34; }
  else if (shape === "double_stripe") { widthFactor = 1.65; heightFactor = 0.41; }
  return { width: Math.min(88, base * widthFactor / Math.max(1, aspectRatio) + 2), height: Math.min(88, base * heightFactor + 2) };
}
function clampStickerPosition(shape: DecalStickerShape, scale: number, rotation: number, x: number, y: number, aspectRatio: number) {
  const bounds = getStickerBounds(shape, scale, aspectRatio);
  const radians = rotation * Math.PI / 180;
  const halfW = (Math.abs(bounds.width * Math.cos(radians)) + Math.abs(bounds.height * Math.sin(radians))) / 200;
  const halfH = (Math.abs(bounds.height * Math.cos(radians)) + Math.abs(bounds.width * Math.sin(radians))) / 200;
  return { x: Math.max(halfW, Math.min(1 - halfW, x)), y: Math.max(halfH, Math.min(1 - halfH, y)) };
}
function makeStickerId(): string {
  return `stk_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
}

/**
 * Tiny canvas thumbnail powered by the exact same Canvas 2D renderer used on the 3D vehicle
 */
const StickerThumb: React.FC<{ item: DecalStickerCatalogItem }> = ({ item }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const cvs = canvasRef.current;
    if (!cvs) return;
    const ctx = cvs.getContext("2d");
    if (!ctx) return;
    ctx.clearRect(0, 0, cvs.width, cvs.height);
    drawStickerOnCanvas(
      ctx,
      {
        id: "thumb",
        shape: item.shape,
        zone: "hood",
        x: 0.5,
        y: 0.5,
        scale: item.shape === "stripe_band" || item.shape === "double_stripe" || item.shape === "timed_carbon" ? 1.05 : 1.5,
        rotation: 0,
        color: item.defaultColor,
        strokeColor: item.shape === "number_plate" ? "#ef4444" : undefined,
        opacity: 1,
        label: item.defaultLabel
      },
      cvs.width,
      cvs.height
    );
  }, [item]);

  return <canvas ref={canvasRef} width={88} height={60} className="w-14 h-9 pointer-events-none" />;
};

export const DragDropDecalEditor: React.FC<DragDropDecalEditorProps> = ({
  vehicle,
  onUpdateCosmetics,
  onNotify
}) => {
  const [activeZone, setActiveZone] = useState<DecalZone>("left_side");
  const [catalogFilter, setCatalogFilter] = useState<"all" | "shape" | "sticker">("all");
  const [stickers, setStickers] = useState<PlacedDecalSticker[]>(
    vehicle.cosmetics?.customStickers || []
  );
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [isDragOverCanvas, setIsDragOverCanvas] = useState(false);
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [snapAxis, setSnapAxis] = useState<{ x: boolean; y: boolean }>({ x: false, y: false });

  const dropSurfaceRef = useRef<HTMLDivElement | null>(null);
  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const dragOriginRef = useRef<{
    stickerId: string;
    startClientX: number;
    startClientY: number;
    origX: number;
    origY: number;
  } | null>(null);

  // Sync local state when switching vehicle or when external reset clears stickers
  const externalKey = `${vehicle.id}:${JSON.stringify(vehicle.cosmetics?.customStickers || [])}`;
  useEffect(() => {
    setStickers(vehicle.cosmetics?.customStickers || []);
    setSelectedId((prev) => {
      const list = vehicle.cosmetics?.customStickers || [];
      return list.some((s) => s.id === prev) ? prev : null;
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [externalKey]);

  const zoneMeta = useMemo(
    () => DECAL_ZONE_META.find((z) => z.id === activeZone) || DECAL_ZONE_META[2],
    [activeZone]
  );

  const filteredCatalog = useMemo(
    () =>
      DECAL_STICKER_CATALOG.filter((item) =>
        catalogFilter === "all" ? true : item.category === catalogFilter
      ),
    [catalogFilter]
  );

  const ownZoneStickers = useMemo(
    () => stickers.filter((s) => s.zone === activeZone),
    [stickers, activeZone]
  );

  const mirroredZoneStickers = useMemo(
    () =>
      getStickersForZone(stickers, activeZone).filter(
        (s) => s.zone === activeZone && !ownZoneStickers.some((own) => own.id === s.id)
      ),
    [stickers, activeZone, ownZoneStickers]
  );

  const selectedSticker = useMemo(
    () => stickers.find((s) => s.id === selectedId) || null,
    [stickers, selectedId]
  );

  const selectedCatalogMeta = useMemo(
    () =>
      selectedSticker
        ? DECAL_STICKER_CATALOG.find((c) => c.shape === selectedSticker.shape) || null
        : null,
    [selectedSticker]
  );

  const zoneCounts = useMemo(() => {
    const map: Record<DecalZone, number> = {
      hood: 0,
      roof: 0,
      left_side: 0,
      right_side: 0,
      rear: 0,
      windshield: 0
    };
    for (const s of stickers) {
      map[s.zone] = (map[s.zone] || 0) + 1;
    }
    return map;
  }, [stickers]);

  const commitStickers = (next: PlacedDecalSticker[]) => {
    setStickers(next);
    onUpdateCosmetics({ customStickers: next });
  };

  const addStickerAt = (shape: DecalStickerShape, normX = 0.5, normY = 0.5) => {
    const meta = DECAL_STICKER_CATALOG.find((c) => c.shape === shape);
    if (!meta) return;
    const isSide = activeZone === "left_side" || activeZone === "right_side";
    const initialScale = shape === "stripe_band" || shape === "double_stripe" ? 1.0 : 0.85;
    const safePosition = clampStickerPosition(shape, initialScale, 0, normX, normY, zoneMeta.aspectRatio);
    const newSticker: PlacedDecalSticker = {
      id: makeStickerId(),
      shape,
      zone: activeZone,
      x: safePosition.x,
      y: safePosition.y,
      scale: initialScale,
      rotation: 0,
      color: meta.defaultColor,
      strokeColor: shape === "number_plate" ? "#ef4444" : undefined,
      opacity: 0.96,
      flipX: false,
      mirrorBothSides: isSide,
      label: meta.defaultLabel
    };
    const next = [...stickers, newSticker];
    commitStickers(next);
    setSelectedId(newSticker.id);
  };

  // Render high-DPI 2D wrap canvas preview whenever zone/stickers/paint changes
  useEffect(() => {
    const cvs = previewCanvasRef.current;
    if (!cvs) return;
    const w = 640;
    const h = Math.round(640 / zoneMeta.aspectRatio);
    if (cvs.width !== w || cvs.height !== h) {
      cvs.width = w;
      cvs.height = h;
    }
    const ctx = cvs.getContext("2d");
    if (!ctx) return;
    ctx.clearRect(0, 0, w, h);

    // Draw mirrored stickers faintly first so user sees L/R symmetry
    if (mirroredZoneStickers.length > 0) {
      ctx.save();
      ctx.globalAlpha = 0.5;
      for (const ms of mirroredZoneStickers) {
        drawStickerOnCanvas(ctx, ms, w, h);
      }
      ctx.restore();
    }

    // Draw active zone's own stickers in order
    for (const st of ownZoneStickers) {
      drawStickerOnCanvas(ctx, st, w, h);
    }
  }, [ownZoneStickers, mirroredZoneStickers, zoneMeta.aspectRatio]);

  // HTML5 Drag & Drop from palette to wrap canvas
  const handlePaletteDragStart = (e: React.DragEvent, shape: DecalStickerShape) => {
    e.dataTransfer.setData("application/x-sticker-shape", shape);
    e.dataTransfer.setData("text/plain", shape);
    e.dataTransfer.effectAllowed = "copy";
  };

  const handleCanvasDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = "copy";
    if (!isDragOverCanvas) setIsDragOverCanvas(true);
  };

  const handleCanvasDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOverCanvas(false);
    const shape = (e.dataTransfer.getData("application/x-sticker-shape") ||
      e.dataTransfer.getData("text/plain")) as DecalStickerShape;
    if (!shape || !dropSurfaceRef.current) return;
    const rect = dropSurfaceRef.current.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / Math.max(1, rect.width);
    const ny = (e.clientY - rect.top) / Math.max(1, rect.height);
    addStickerAt(shape, nx, ny);
  };

  // Pointer drag for repositioning already-placed stickers
  const handleStickerPointerDown = (e: React.PointerEvent, sticker: PlacedDecalSticker) => {
    e.stopPropagation();
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    setSelectedId(sticker.id);
    setDraggingId(sticker.id);
    dragOriginRef.current = {
      stickerId: sticker.id,
      startClientX: e.clientX,
      startClientY: e.clientY,
      origX: sticker.x,
      origY: sticker.y
    };
  };

  const handleStickerPointerMove = (e: React.PointerEvent) => {
    const origin = dragOriginRef.current;
    const box = dropSurfaceRef.current;
    if (!origin || !box) return;
    const rect = box.getBoundingClientRect();
    let nx = origin.origX + (e.clientX - origin.startClientX) / Math.max(1, rect.width);
    let ny = origin.origY + (e.clientY - origin.startClientY) / Math.max(1, rect.height);
    const movingSticker = stickers.find((sticker) => sticker.id === origin.stickerId);
    if (movingSticker) {
      const safe = clampStickerPosition(movingSticker.shape, movingSticker.scale, movingSticker.rotation, nx, ny, zoneMeta.aspectRatio);
      nx = safe.x;
      ny = safe.y;
    }

    // Gentle center-line magnetic snap
    const snapX = Math.abs(nx - 0.5) < 0.025;
    const snapY = Math.abs(ny - 0.5) < 0.025;
    if (snapX) nx = 0.5;
    if (snapY) ny = 0.5;
    setSnapAxis({ x: snapX, y: snapY });

    // Local 60fps preview update (commits to 3D car on pointerUp)
    setStickers((prev) =>
      prev.map((s) => (s.id === origin.stickerId ? { ...s, x: nx, y: ny } : s))
    );
  };

  const handleStickerPointerUp = (e: React.PointerEvent) => {
    if (!dragOriginRef.current) return;
    try {
      (e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId);
    } catch {
      // ignore if already released
    }
    dragOriginRef.current = null;
    setDraggingId(null);
    setSnapAxis({ x: false, y: false });
    onUpdateCosmetics({ customStickers: stickers });
  };

  const patchSelected = (patch: Partial<PlacedDecalSticker>, commitNow = true) => {
    if (!selectedId) return;
    const next = stickers.map((s) => {
      if (s.id !== selectedId) return s;
      const merged = { ...s, ...patch };
      const safe = clampStickerPosition(merged.shape, merged.scale, merged.rotation, merged.x, merged.y, zoneMeta.aspectRatio);
      return { ...merged, x: safe.x, y: safe.y };
    });
    if (commitNow) {
      commitStickers(next);
    } else {
      setStickers(next);
    }
  };

  const moveSelectedLayer = (dir: 1 | -1) => {
    if (!selectedId) return;
    const idx = stickers.findIndex((s) => s.id === selectedId);
    if (idx < 0) return;
    const targetIdx = idx + dir;
    if (targetIdx < 0 || targetIdx >= stickers.length) return;
    const next = [...stickers];
    const [item] = next.splice(idx, 1);
    next.splice(targetIdx, 0, item);
    commitStickers(next);
  };

  const duplicateSelected = () => {
    if (!selectedSticker) return;
    const clonePosition = clampStickerPosition(selectedSticker.shape, selectedSticker.scale, selectedSticker.rotation, selectedSticker.x + 0.06, selectedSticker.y + 0.06, zoneMeta.aspectRatio);
    const clone: PlacedDecalSticker = { ...selectedSticker, id: makeStickerId(), x: clonePosition.x, y: clonePosition.y };
    commitStickers([...stickers, clone]);
    setSelectedId(clone.id);
  };

  const deleteSelected = () => {
    if (!selectedId) return;
    commitStickers(stickers.filter((s) => s.id !== selectedId));
    setSelectedId(null);
  };

  const clearCurrentZone = () => {
    const next = stickers.filter((s) => s.zone !== activeZone);
    commitStickers(next);
    setSelectedId(null);
    onNotify?.(`Cleared ${zoneMeta.label} wrap stickers.`);
  };

  const applyWrapKit = (kit: "gt_works" | "windshield_pro" | "drift_kanji") => {
    let added: PlacedDecalSticker[] = [];
    if (kit === "gt_works") {
      added = [
        {
          id: makeStickerId(),
          shape: "double_stripe",
          zone: "hood",
          x: 0.5,
          y: 0.5,
          scale: 1.85,
          rotation: 90,
          color: "#00f0ff",
          opacity: 0.95
        },
        {
          id: makeStickerId(),
          shape: "double_stripe",
          zone: "roof",
          x: 0.5,
          y: 0.5,
          scale: 1.85,
          rotation: 90,
          color: "#00f0ff",
          opacity: 0.95
        },
        {
          id: makeStickerId(),
          shape: "number_plate",
          zone: "left_side",
          x: 0.52,
          y: 0.48,
          scale: 0.85,
          rotation: 0,
          color: "#f8fafc",
          strokeColor: "#00f0ff",
          opacity: 0.98,
          mirrorBothSides: true,
          label: "67"
        },
        {
          id: makeStickerId(),
          shape: "chevron",
          zone: "left_side",
          x: 0.25,
          y: 0.62,
          scale: 0.95,
          rotation: -12,
          color: "#00f0ff",
          opacity: 0.92,
          mirrorBothSides: true
        }
      ];
      setActiveZone("left_side");
    } else if (kit === "windshield_pro") {
      added = [
        {
          id: makeStickerId(),
          shape: "timed_carbon",
          zone: "windshield",
          x: 0.5,
          y: 0.22,
          scale: 1.55,
          rotation: 0,
          color: "#00f0ff",
          opacity: 0.98,
          label: "TIMED CARBON"
        },
        {
          id: makeStickerId(),
          shape: "crosshair",
          zone: "windshield",
          x: 0.16,
          y: 0.72,
          scale: 0.58,
          rotation: 0,
          color: "#ef4444",
          opacity: 0.9
        },
        {
          id: makeStickerId(),
          shape: "lightning",
          zone: "windshield",
          x: 0.85,
          y: 0.72,
          scale: 0.58,
          rotation: 12,
          color: "#facc15",
          opacity: 0.92
        }
      ];
      setActiveZone("windshield");
    } else {
      added = [
        {
          id: makeStickerId(),
          shape: "slash",
          zone: "left_side",
          x: 0.34,
          y: 0.56,
          scale: 1.35,
          rotation: 0,
          color: "#ec4899",
          opacity: 0.95,
          mirrorBothSides: true
        },
        {
          id: makeStickerId(),
          shape: "kanji_drift",
          zone: "left_side",
          x: 0.68,
          y: 0.48,
          scale: 0.85,
          rotation: -8,
          color: "#f8fafc",
          strokeColor: "#ec4899",
          opacity: 0.96,
          mirrorBothSides: true
        },
        {
          id: makeStickerId(),
          shape: "flame",
          zone: "hood",
          x: 0.5,
          y: 0.56,
          scale: 1.35,
          rotation: -90,
          color: "#f97316",
          opacity: 0.94
        }
      ];
      setActiveZone("left_side");
    }
    const next = [...stickers, ...added];
    commitStickers(next);
    setSelectedId(added[0].id);
    onNotify?.("Applied starter wrap kit to 3D car.");
  };

  const paintHex = resolvePaintHex(vehicle.cosmetics?.paintColor);

  return (
    <div className="rounded-2xl border border-white/10 bg-[#0b0e16]/90 p-3 md:p-4 space-y-3">
      {/* Top Row: Zone Switcher (Body vs Windshield) + Quick Kits */}
      <div className="grid grid-cols-1 xl:grid-cols-[1fr_auto] gap-3 pb-3 border-b border-white/10">
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
          <span className="col-span-2 sm:col-span-3 text-[10px] font-black uppercase tracking-wider text-slate-400">
            Body panels · select where the decal belongs
          </span>
          {DECAL_ZONE_META.filter((z) => z.surface === "body").map((z) => {
            const active = activeZone === z.id;
            const count = zoneCounts[z.id];
            return (
              <button
                key={z.id}
                type="button"
                onClick={() => {
                  setActiveZone(z.id);
                  setSelectedId(null);
                }}
                className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold whitespace-nowrap shrink-0 flex items-center gap-1.5 border transition-colors ${
                  active
                    ? "bg-cyan-500/20 text-cyan-300 border-cyan-400"
                    : "bg-[#121622] text-slate-300 border-white/10 hover:border-white/25"
                }`}
              >
                <span>{z.label}</span>
                {count > 0 && (
                  <span className="px-1.5 py-0.2 rounded bg-cyan-500/25 text-cyan-200 text-[9px] tabular-nums">
                    {count}
                  </span>
                )}
              </button>
            );
          })}

          <span className="col-span-2 sm:col-span-3 text-[10px] font-black uppercase tracking-wider text-slate-400 mt-1">
            Glass surfaces
          </span>
          {DECAL_ZONE_META.filter((z) => z.surface === "glass").map((z) => {
            const active = activeZone === z.id;
            const count = zoneCounts[z.id];
            return (
              <button
                key={z.id}
                type="button"
                onClick={() => {
                  setActiveZone(z.id);
                  setSelectedId(null);
                }}
                className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold whitespace-nowrap shrink-0 flex items-center gap-1.5 border transition-colors ${
                  active
                    ? "bg-sky-500/25 text-sky-200 border-sky-400"
                    : "bg-[#121622] text-slate-300 border-white/10 hover:border-white/25"
                }`}
              >
                <span>{z.label}</span>
                {count > 0 && (
                  <span className="px-1.5 py-0.2 rounded bg-sky-500/30 text-sky-200 text-[9px] tabular-nums">
                    {count}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 xl:grid-cols-1 gap-1.5">
          <button
            type="button"
            onClick={() => applyWrapKit("windshield_pro")}
            className="px-2.5 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-wider bg-sky-500/15 hover:bg-sky-500/25 text-sky-300 border border-sky-500/30 whitespace-nowrap shrink-0 flex items-center gap-1"
          >
            <Sparkles className="w-3 h-3" /> + Windshield Kit
          </button>
          <button
            type="button"
            onClick={() => applyWrapKit("gt_works")}
            className="px-2.5 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-wider bg-cyan-500/15 hover:bg-cyan-500/25 text-cyan-300 border border-cyan-500/30 whitespace-nowrap shrink-0 flex items-center gap-1"
          >
            <Sparkles className="w-3 h-3" /> + GT3 Wrap
          </button>
          <button
            type="button"
            onClick={() => applyWrapKit("drift_kanji")}
            className="px-2.5 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-wider bg-pink-500/15 hover:bg-pink-500/25 text-pink-300 border border-pink-500/30 whitespace-nowrap shrink-0 flex items-center gap-1"
          >
            <Sparkles className="w-3 h-3" /> + Drift Kit
          </button>
        </div>
      </div>

      {/* Main 3-Column Interactive Studio */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-start">
        {/* Column 1: Shape & Sticker Palette */}
        <div className="order-3 lg:order-1 lg:col-span-3 rounded-xl border border-white/10 bg-[#10141f] p-2.5 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1">
              {(
                [
                  { id: "all", label: "All" },
                  { id: "shape", label: "Shapes" },
                  { id: "sticker", label: "Stickers" }
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setCatalogFilter(tab.id)}
                  className={`px-2 py-1 rounded text-[10px] font-black uppercase tracking-wider transition-colors ${
                    catalogFilter === tab.id
                      ? "bg-cyan-500 text-slate-950"
                      : "bg-slate-800/80 text-slate-300 hover:bg-slate-700"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
            <span className="text-[10px] text-slate-400">Drag or click</span>
          </div>

          <div className="grid grid-cols-3 sm:grid-cols-4 lg:grid-cols-3 gap-1.5 max-h-[245px] overflow-y-auto pr-0.5 custom-scrollbar">
            {filteredCatalog.map((item) => (
              <div
                key={item.shape}
                draggable
                onDragStart={(e) => handlePaletteDragStart(e, item.shape)}
                onClick={() => addStickerAt(item.shape, 0.5, 0.5)}
                title={`Drag onto ${zoneMeta.label} or click to stamp`}
                className="group cursor-grab active:cursor-grabbing rounded-lg border border-white/10 bg-[#161c2b] hover:border-cyan-400/60 hover:bg-[#1b2336] p-1.5 flex flex-col items-center justify-center gap-1 transition-all select-none"
              >
                <StickerThumb item={item} />
                <div className="flex items-center gap-0.5 max-w-full">
                  <Plus className="w-2.5 h-2.5 text-cyan-400 opacity-0 group-hover:opacity-100 shrink-0" />
                  <span className="text-[9px] font-bold text-slate-300 truncate">
                    {item.name}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Column 2: Interactive Drop Canvas */}
        <div className="order-1 lg:order-2 lg:col-span-6 flex flex-col items-center space-y-2">
          <div className="w-full flex items-center justify-between text-[11px] text-slate-400 px-1">
            <div>
              <span className="font-bold text-slate-200">{zoneMeta.label}</span>
              <span className="ml-1.5 text-slate-400">({zoneMeta.hint})</span>
            </div>
            <div className="flex items-center gap-2">
              {draggingId && (
                <span className="text-[10px] font-bold text-cyan-300">
                  Release to apply to 3D car
                </span>
              )}
              {ownZoneStickers.length > 0 && (
                <button
                  type="button"
                  onClick={clearCurrentZone}
                  className="text-[10px] font-bold text-rose-400 hover:text-rose-300 flex items-center gap-1"
                >
                  <RotateCcw className="w-3 h-3" /> Clear Zone
                </button>
              )}
            </div>
          </div>

          <div
            ref={dropSurfaceRef}
            onDragOver={handleCanvasDragOver}
            onDragLeave={() => setIsDragOverCanvas(false)}
            onDrop={handleCanvasDrop}
            onClick={() => setSelectedId(null)}
            style={{
              aspectRatio: `${zoneMeta.aspectRatio} / 1`,
              background:
                zoneMeta.surface === "glass"
                  ? "linear-gradient(175deg, #070e1c 0%, #16243d 48%, #0a1222 100%)"
                  : `radial-gradient(circle at 35% 30%, ${paintHex}, #0b0f19 145%)`
            }}
            className={`relative w-full min-h-[210px] max-h-[360px] rounded-xl border-2 overflow-hidden select-none transition-colors shadow-inner ${
              isDragOverCanvas
                ? "border-cyan-400 ring-2 ring-cyan-400/40"
                : "border-white/15"
            }`}
          >
            {/* Panel Blueprint Wireframe Guide */}
            <svg
              viewBox="0 0 200 100"
              preserveAspectRatio="none"
              className="absolute inset-0 w-full h-full pointer-events-none opacity-40"
            >
              {zoneMeta.id === "windshield" && (
                <>
                  <polygon
                    points="22,10 178,10 192,90 8,90"
                    fill="none"
                    stroke="#38bdf8"
                    strokeWidth="1.2"
                    strokeDasharray="4 3"
                  />
                  <line x1="18" y1="26" x2="182" y2="26" stroke="#38bdf8" strokeWidth="0.7" strokeDasharray="2 3" />
                  <path d="M 38 88 L 92 78 M 112 88 L 164 78" stroke="#94a3b8" strokeWidth="1.8" strokeLinecap="round" />
                </>
              )}
              {(zoneMeta.id === "left_side" || zoneMeta.id === "right_side") && (
                <>
                  <path
                    d="M 10 88 A 18 18 0 0 1 46 88 M 154 88 A 18 18 0 0 1 190 88"
                    fill="rgba(0,0,0,0.45)"
                    stroke="#94a3b8"
                    strokeWidth="1.2"
                  />
                  <line x1="60" y1="18" x2="60" y2="84" stroke="#cbd5e1" strokeWidth="0.8" strokeDasharray="3 3" />
                  <line x1="138" y1="18" x2="138" y2="84" stroke="#cbd5e1" strokeWidth="0.8" strokeDasharray="3 3" />
                  <line x1="20" y1="44" x2="180" y2="44" stroke="#cbd5e1" strokeWidth="0.6" strokeDasharray="2 4" />
                </>
              )}
              {zoneMeta.id === "hood" && (
                <>
                  <rect x="14" y="10" width="172" height="80" rx="8" fill="none" stroke="#cbd5e1" strokeWidth="1" strokeDasharray="4 3" />
                  <line x1="58" y1="14" x2="52" y2="86" stroke="#cbd5e1" strokeWidth="0.7" strokeDasharray="2 3" />
                  <line x1="142" y1="14" x2="148" y2="86" stroke="#cbd5e1" strokeWidth="0.7" strokeDasharray="2 3" />
                </>
              )}
              {(zoneMeta.id === "roof" || zoneMeta.id === "rear") && (
                <rect x="14" y="12" width="172" height="76" rx="6" fill="none" stroke="#cbd5e1" strokeWidth="1" strokeDasharray="4 3" />
              )}
            </svg>

            {/* Snap Center Guides */}
            {(snapAxis.x || snapAxis.y || isDragOverCanvas) && (
              <div className="absolute inset-0 pointer-events-none">
                {(snapAxis.x || isDragOverCanvas) && (
                  <div className="absolute top-0 bottom-0 left-1/2 w-px bg-cyan-400/60" />
                )}
                {(snapAxis.y || isDragOverCanvas) && (
                  <div className="absolute left-0 right-0 top-1/2 h-px bg-cyan-400/60" />
                )}
              </div>
            )}

            {/* Panel orientation labels */}
            {(zoneMeta.id === "left_side" || zoneMeta.id === "right_side") && (
              <div className="absolute inset-x-3 top-2 z-10 flex justify-between pointer-events-none text-[9px] font-mono font-black uppercase tracking-widest text-white/70 drop-shadow">
                <span>Front · Nose</span>
                <span>Rear · Tail</span>
              </div>
            )}
            {zoneMeta.id === "hood" && (
              <div className="absolute inset-x-3 top-2 z-10 flex justify-center pointer-events-none text-[9px] font-mono font-black uppercase tracking-widest text-white/70 drop-shadow">
                Front of vehicle
              </div>
            )}

            {/* Canvas Sticker Layer */}
            <canvas
              ref={previewCanvasRef}
              className="absolute inset-0 w-full h-full pointer-events-none"
            />

            {/* Interactive Hit Handles for Own-Zone Stickers */}
            {ownZoneStickers.map((stk) => {
              const isSelected = stk.id === selectedId;
              const bounds = getStickerBounds(stk.shape, stk.scale || 1, zoneMeta.aspectRatio);
              return (
                <div
                  key={stk.id}
                  onPointerDown={(e) => handleStickerPointerDown(e, stk)}
                  onPointerMove={handleStickerPointerMove}
                  onPointerUp={handleStickerPointerUp}
                  onClick={(e) => e.stopPropagation()}
                  style={{
                    left: `${stk.x * 100}%`,
                    top: `${stk.y * 100}%`,
                    width: `${bounds.width}%`,
                    height: `${bounds.height}%`,
                    transform: `translate(-50%, -50%) rotate(${stk.rotation}deg)`
                  }}
                  className={`absolute cursor-move touch-none rounded-md transition-shadow ${
                    isSelected
                      ? "border-2 border-cyan-400 bg-cyan-400/10 shadow-[0_0_12px_rgba(34,211,238,0.45)]"
                      : "border border-transparent hover:border-white/40"
                  }`}
                >
                  {isSelected && (
                    <span className="absolute -top-2 -right-2 w-3.5 h-3.5 rounded-full bg-cyan-400 border border-slate-950 shadow" />
                  )}
                </div>
              );
            })}

            {/* Empty Hint */}
            {ownZoneStickers.length === 0 && mirroredZoneStickers.length === 0 && (
              <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none text-center px-4">
                <Layers className="w-6 h-6 text-cyan-300/70 mb-1" />
                <div className="text-xs font-bold text-slate-200 drop-shadow">
                  Drop Shapes or Stickers Here
                </div>
                <div className="text-[10px] text-slate-300/80 drop-shadow">
                  or click any item on the left to stamp onto {zoneMeta.label}
                </div>
              </div>
            )}
          </div>

          {/* Active Zone Layer Chips */}
          {ownZoneStickers.length > 0 && (
            <div className="w-full flex items-center gap-1.5 overflow-x-auto pb-1">
              <span className="text-[10px] font-bold text-slate-400 uppercase shrink-0">
                Layers:
              </span>
              {ownZoneStickers.map((stk, idx) => {
                const itemMeta = DECAL_STICKER_CATALOG.find((c) => c.shape === stk.shape);
                const active = stk.id === selectedId;
                return (
                  <button
                    key={stk.id}
                    type="button"
                    onClick={() => setSelectedId(stk.id)}
                    className={`px-2 py-1 rounded text-[10px] font-bold whitespace-nowrap shrink-0 flex items-center gap-1.5 border ${
                      active
                        ? "bg-cyan-500/20 text-cyan-200 border-cyan-400"
                        : "bg-slate-800/70 text-slate-300 border-white/10 hover:border-white/25"
                    }`}
                  >
                    <span
                      className="w-2.5 h-2.5 rounded-full border border-white/30"
                      style={{ backgroundColor: stk.color }}
                    />
                    <span>
                      #{idx + 1} {itemMeta?.name || stk.shape}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Column 3: Selected Sticker Inspector */}
        <div className="order-2 lg:order-3 lg:col-span-3 rounded-xl border border-white/10 bg-[#10141f] p-3 space-y-2.5">
          {!selectedSticker ? (
            <div className="py-6 text-center space-y-2">
              <Eye className="w-6 h-6 text-slate-500 mx-auto" />
              <div className="text-xs font-bold text-slate-300">No Sticker Selected</div>
              <p className="text-[11px] text-slate-400 leading-relaxed">
                Drag a shape or sticker onto the wrap canvas, or click an existing sticker to resize, rotate, colorize, or mirror it.
              </p>
              {mirroredZoneStickers.length > 0 && (
                <div className="text-[10px] text-cyan-300/90 bg-cyan-500/10 border border-cyan-500/20 rounded-lg px-2 py-1.5">
                  Showing {mirroredZoneStickers.length} mirrored layer(s) from the opposite flank.
                </div>
              )}
            </div>
          ) : (
            <>
              <div className="flex items-center justify-between border-b border-white/10 pb-2">
                <div className="text-xs font-black text-white truncate">
                  {selectedCatalogMeta?.name || selectedSticker.shape}
                </div>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => moveSelectedLayer(1)}
                    title="Bring Forward"
                    className="p-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-300"
                  >
                    <ArrowUp className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => moveSelectedLayer(-1)}
                    title="Send Backward"
                    className="p-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-300"
                  >
                    <ArrowDown className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={duplicateSelected}
                    title="Duplicate Sticker"
                    className="p-1 rounded bg-slate-800 hover:bg-slate-700 text-cyan-300"
                  >
                    <Copy className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={deleteSelected}
                    title="Delete Sticker"
                    className="p-1 rounded bg-rose-500/20 hover:bg-rose-500/35 text-rose-300"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* Optional Text Label for Number Plate / Banner */}
              {selectedCatalogMeta?.supportsLabel && (
                <div>
                  <label className="block text-[10px] font-bold uppercase text-slate-400 mb-1">
                    Custom Text / Number
                  </label>
                  <input
                    type="text"
                    maxLength={16}
                    value={selectedSticker.label || ""}
                    onChange={(e) => patchSelected({ label: e.target.value })}
                    className="w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-white/15 text-xs font-bold text-white uppercase focus:outline-none focus:border-cyan-400"
                    placeholder="TIMED CARBON"
                  />
                </div>
              )}

              {/* Color Swatches + Custom Color */}
              <div>
                <div className="flex items-center justify-between mb-1">
                  <span className="text-[10px] font-bold uppercase text-slate-400">Color</span>
                  <input
                    type="color"
                    value={selectedSticker.color}
                    onChange={(e) => patchSelected({ color: e.target.value })}
                    className="w-6 h-5 rounded cursor-pointer bg-transparent border-0 p-0"
                  />
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {SWATCH_COLORS.map((hex) => (
                    <button
                      key={hex}
                      type="button"
                      onClick={() => patchSelected({ color: hex })}
                      style={{ backgroundColor: hex }}
                      className={`w-5 h-5 rounded-full border transition-transform ${
                        selectedSticker.color.toLowerCase() === hex.toLowerCase()
                          ? "border-cyan-300 scale-110 ring-1 ring-cyan-400"
                          : "border-white/25 hover:scale-105"
                      }`}
                    />
                  ))}
                </div>
              </div>

              {/* Scale Slider */}
              <div>
                <div className="flex justify-between text-[10px] font-bold text-slate-400 mb-0.5">
                  <span>Size</span>
                  <span className="tabular-nums text-cyan-300">
                    {Math.round(selectedSticker.scale * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0.35}
                  max={2.4}
                  step={0.05}
                  value={selectedSticker.scale}
                  onChange={(e) => patchSelected({ scale: parseFloat(e.target.value) }, false)}
                  onMouseUp={() => onUpdateCosmetics({ customStickers: stickers })}
                  onTouchEnd={() => onUpdateCosmetics({ customStickers: stickers })}
                  className="w-full accent-cyan-400"
                />
              </div>

              {/* Rotation Slider */}
              <div>
                <div className="flex justify-between text-[10px] font-bold text-slate-400 mb-0.5">
                  <span>Rotation</span>
                  <span className="tabular-nums text-cyan-300">
                    {Math.round(selectedSticker.rotation)}°
                  </span>
                </div>
                <input
                  type="range"
                  min={-180}
                  max={180}
                  step={2}
                  value={selectedSticker.rotation}
                  onChange={(e) => patchSelected({ rotation: parseFloat(e.target.value) }, false)}
                  onMouseUp={() => onUpdateCosmetics({ customStickers: stickers })}
                  onTouchEnd={() => onUpdateCosmetics({ customStickers: stickers })}
                  className="w-full accent-cyan-400"
                />
              </div>

              {/* Opacity Slider */}
              <div>
                <div className="flex justify-between text-[10px] font-bold text-slate-400 mb-0.5">
                  <span>Opacity</span>
                  <span className="tabular-nums text-cyan-300">
                    {Math.round((selectedSticker.opacity ?? 0.96) * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0.15}
                  max={1}
                  step={0.05}
                  value={selectedSticker.opacity ?? 0.96}
                  onChange={(e) => patchSelected({ opacity: parseFloat(e.target.value) }, false)}
                  onMouseUp={() => onUpdateCosmetics({ customStickers: stickers })}
                  onTouchEnd={() => onUpdateCosmetics({ customStickers: stickers })}
                  className="w-full accent-cyan-400"
                />
              </div>

              {/* Flip & Mirror & Outline Toggles */}
              <div className="flex flex-wrap gap-1.5 pt-1">
                <button
                  type="button"
                  onClick={() => patchSelected({ flipX: !selectedSticker.flipX })}
                  className={`px-2 py-1.5 rounded-lg text-[10px] font-bold flex items-center gap-1 border ${
                    selectedSticker.flipX
                      ? "bg-cyan-500/20 text-cyan-300 border-cyan-400"
                      : "bg-slate-800 text-slate-300 border-white/10"
                  }`}
                >
                  <FlipHorizontal className="w-3 h-3" /> Flip X
                </button>

                <button
                  type="button"
                  onClick={() =>
                    patchSelected({
                      strokeColor: selectedSticker.strokeColor ? undefined : "#090d16"
                    })
                  }
                  className={`px-2 py-1.5 rounded-lg text-[10px] font-bold border ${
                    selectedSticker.strokeColor
                      ? "bg-cyan-500/20 text-cyan-300 border-cyan-400"
                      : "bg-slate-800 text-slate-300 border-white/10"
                  }`}
                >
                  Outline
                </button>

                {(selectedSticker.zone === "left_side" ||
                  selectedSticker.zone === "right_side") && (
                  <button
                    type="button"
                    onClick={() =>
                      patchSelected({ mirrorBothSides: !selectedSticker.mirrorBothSides })
                    }
                    className={`px-2 py-1.5 rounded-lg text-[10px] font-bold border ${
                      selectedSticker.mirrorBothSides
                        ? "bg-emerald-500/20 text-emerald-300 border-emerald-400"
                        : "bg-slate-800 text-slate-300 border-white/10"
                    }`}
                  >
                    Mirror L↔R
                  </button>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default DragDropDecalEditor;
