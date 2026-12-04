/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Shared Procedural Canvas 2D Decal & Sticker Renderer
 * Used by:
 *  - DragDropDecalEditor (interactive studio preview)
 *  - Car3DFactory (3D WebGL CanvasTexture wraps for Body & Windshield)
 *  - VehicleRender (2D side-profile render)
 */

import { DecalStickerShape, DecalZone, PlacedDecalSticker } from "../types";

export interface DecalStickerCatalogItem {
  shape: DecalStickerShape;
  name: string;
  category: "shape" | "sticker";
  defaultColor: string;
  supportsLabel?: boolean;
  defaultLabel?: string;
}

export const DECAL_STICKER_CATALOG: DecalStickerCatalogItem[] = [
  // Basic Geometric Shapes
  { shape: "stripe_band", name: "Racing Stripe", category: "shape", defaultColor: "#f8fafc" },
  { shape: "double_stripe", name: "Twin Stripes", category: "shape", defaultColor: "#00f0ff" },
  { shape: "circle", name: "Circle / Dot", category: "shape", defaultColor: "#f8fafc" },
  { shape: "triangle", name: "Apex Triangle", category: "shape", defaultColor: "#f59e0b" },
  { shape: "chevron", name: "Aero Chevron", category: "shape", defaultColor: "#00f0ff" },
  { shape: "diamond", name: "Diamond Wedge", category: "shape", defaultColor: "#ec4899" },
  { shape: "hexagon", name: "Hex Cell", category: "shape", defaultColor: "#38bdf8" },
  { shape: "star", name: "5-Point Star", category: "shape", defaultColor: "#facc15" },
  { shape: "slash", name: "Drift Slash", category: "shape", defaultColor: "#ef4444" },

  // Racing & Street Stickers
  { shape: "flame", name: "Nitro Flame", category: "sticker", defaultColor: "#f97316" },
  { shape: "lightning", name: "Volt Bolt", category: "sticker", defaultColor: "#00f0ff" },
  { shape: "wing_crest", name: "Aero Wings", category: "sticker", defaultColor: "#f8fafc" },
  { shape: "checkered", name: "Checkered Wave", category: "sticker", defaultColor: "#f8fafc" },
  { shape: "crosshair", name: "Apex Target", category: "sticker", defaultColor: "#ef4444" },
  { shape: "shield", name: "Works Shield", category: "sticker", defaultColor: "#a855f7" },
  { shape: "crown", name: "Street Crown", category: "sticker", defaultColor: "#f59e0b" },
  { shape: "kanji_drift", name: "Drift Kanji", category: "sticker", defaultColor: "#ec4899" },
  { shape: "number_plate", name: "Race Number", category: "sticker", defaultColor: "#f8fafc", supportsLabel: true, defaultLabel: "67" },
  { shape: "timed_carbon", name: "Timed Carbon Tag", category: "sticker", defaultColor: "#00f0ff", supportsLabel: true, defaultLabel: "TIMED CARBON" }
];

export interface DecalZoneMeta {
  id: DecalZone;
  label: string;
  surface: "body" | "glass";
  aspectRatio: number; // width / height
  hint: string;
}

export const DECAL_ZONE_META: DecalZoneMeta[] = [
  { id: "hood", label: "Hood", surface: "body", aspectRatio: 1.25, hint: "Bonnet top panel" },
  { id: "roof", label: "Roof", surface: "body", aspectRatio: 1.35, hint: "Roof & canopy cap" },
  { id: "left_side", label: "Left Side", surface: "body", aspectRatio: 2.15, hint: "Driver door & quarter" },
  { id: "right_side", label: "Right Side", surface: "body", aspectRatio: 2.15, hint: "Passenger door & quarter" },
  { id: "rear", label: "Rear Deck", surface: "body", aspectRatio: 1.6, hint: "Trunk & tail deck" },
  { id: "windshield", label: "Windshield", surface: "glass", aspectRatio: 2.35, hint: "Front glass wrap & sunstrip" }
];

export function drawStickerOnCanvas(
  ctx: CanvasRenderingContext2D,
  sticker: PlacedDecalSticker,
  canvasW: number,
  canvasH: number
) {
  const px = sticker.x * canvasW;
  const py = sticker.y * canvasH;
  const baseSize = Math.min(canvasW, canvasH) * 0.30 * Math.max(0.2, sticker.scale || 1);
  const half = baseSize / 2;
  const fill = sticker.color || "#f8fafc";
  const stroke = sticker.strokeColor;
  const rotRad = ((sticker.rotation || 0) * Math.PI) / 180;

  ctx.save();
  ctx.globalAlpha = Math.max(0.1, Math.min(1, sticker.opacity ?? 0.95));
  ctx.translate(px, py);
  ctx.rotate(rotRad);
  if (sticker.flipX) {
    ctx.scale(-1, 1);
  }

  ctx.fillStyle = fill;
  ctx.strokeStyle = stroke || "#090d16";
  ctx.lineWidth = Math.max(2, baseSize * 0.055);
  ctx.lineJoin = "round";
  ctx.lineCap = "round";

  const finishShape = (doStroke = Boolean(stroke)) => {
    ctx.fill();
    if (doStroke) ctx.stroke();
  };

  switch (sticker.shape) {
    case "stripe_band": {
      const bw = baseSize * 1.65;
      const bh = baseSize * 0.34;
      ctx.fillRect(-bw / 2, -bh / 2, bw, bh);
      if (stroke) ctx.strokeRect(-bw / 2, -bh / 2, bw, bh);
      break;
    }

    case "double_stripe": {
      const bw = baseSize * 1.65;
      const barH = baseSize * 0.16;
      const gap = baseSize * 0.09;
      ctx.fillRect(-bw / 2, -gap / 2 - barH, bw, barH);
      ctx.fillRect(-bw / 2, gap / 2, bw, barH);
      if (stroke) {
        ctx.strokeRect(-bw / 2, -gap / 2 - barH, bw, barH);
        ctx.strokeRect(-bw / 2, gap / 2, bw, barH);
      }
      break;
    }

    case "circle": {
      ctx.beginPath();
      ctx.arc(0, 0, half * 0.88, 0, Math.PI * 2);
      finishShape();
      break;
    }

    case "triangle": {
      ctx.beginPath();
      ctx.moveTo(0, -half * 0.92);
      ctx.lineTo(half * 0.88, half * 0.78);
      ctx.lineTo(-half * 0.88, half * 0.78);
      ctx.closePath();
      finishShape();
      break;
    }

    case "chevron": {
      ctx.beginPath();
      ctx.moveTo(-half * 0.85, -half * 0.75);
      ctx.lineTo(0.15 * half, -half * 0.75);
      ctx.lineTo(half * 0.88, 0);
      ctx.lineTo(0.15 * half, half * 0.75);
      ctx.lineTo(-half * 0.85, half * 0.75);
      ctx.lineTo(-half * 0.12, 0);
      ctx.closePath();
      finishShape();
      break;
    }

    case "diamond": {
      ctx.beginPath();
      ctx.moveTo(0, -half * 0.95);
      ctx.lineTo(half * 0.72, 0);
      ctx.lineTo(0, half * 0.95);
      ctx.lineTo(-half * 0.72, 0);
      ctx.closePath();
      finishShape();
      break;
    }

    case "hexagon": {
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3 - Math.PI / 6;
        const hx = Math.cos(a) * half * 0.9;
        const hy = Math.sin(a) * half * 0.9;
        if (i === 0) ctx.moveTo(hx, hy);
        else ctx.lineTo(hx, hy);
      }
      ctx.closePath();
      finishShape();
      break;
    }

    case "star": {
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const a = (i * Math.PI) / 5 - Math.PI / 2;
        const r = i % 2 === 0 ? half * 0.95 : half * 0.42;
        const sx = Math.cos(a) * r;
        const sy = Math.sin(a) * r;
        if (i === 0) ctx.moveTo(sx, sy);
        else ctx.lineTo(sx, sy);
      }
      ctx.closePath();
      finishShape();
      break;
    }

    case "slash": {
      ctx.beginPath();
      ctx.moveTo(-half * 0.95, half * 0.75);
      ctx.lineTo(-half * 0.35, -half * 0.75);
      ctx.lineTo(half * 0.10, -half * 0.75);
      ctx.lineTo(-half * 0.50, half * 0.75);
      ctx.closePath();
      finishShape();

      ctx.beginPath();
      ctx.moveTo(half * 0.05, half * 0.75);
      ctx.lineTo(half * 0.65, -half * 0.75);
      ctx.lineTo(half * 0.95, -half * 0.75);
      ctx.lineTo(half * 0.35, half * 0.75);
      ctx.closePath();
      finishShape();
      break;
    }

    case "flame": {
      ctx.beginPath();
      ctx.moveTo(-half * 0.95, half * 0.45);
      ctx.quadraticCurveTo(-half * 0.25, -half * 0.85, half * 0.92, -half * 0.45);
      ctx.quadraticCurveTo(half * 0.25, -half * 0.05, half * 0.80, half * 0.18);
      ctx.quadraticCurveTo(half * 0.05, half * 0.28, half * 0.55, half * 0.65);
      ctx.quadraticCurveTo(-half * 0.25, half * 0.85, -half * 0.95, half * 0.45);
      ctx.closePath();
      finishShape();
      break;
    }

    case "lightning": {
      ctx.beginPath();
      ctx.moveTo(half * 0.25, -half * 0.98);
      ctx.lineTo(-half * 0.62, half * 0.08);
      ctx.lineTo(-half * 0.05, half * 0.08);
      ctx.lineTo(-half * 0.30, half * 0.98);
      ctx.lineTo(half * 0.65, -half * 0.14);
      ctx.lineTo(half * 0.06, -half * 0.14);
      ctx.closePath();
      finishShape();
      break;
    }

    case "wing_crest": {
      for (const dir of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(dir * half * 0.14, 0);
        ctx.lineTo(dir * half * 1.05, -half * 0.56);
        ctx.lineTo(dir * half * 0.82, -half * 0.12);
        ctx.lineTo(dir * half * 0.92, -half * 0.04);
        ctx.lineTo(dir * half * 0.68, half * 0.24);
        ctx.lineTo(dir * half * 0.76, half * 0.30);
        ctx.lineTo(dir * half * 0.14, half * 0.50);
        ctx.closePath();
        finishShape();
      }
      ctx.beginPath();
      ctx.arc(0, half * 0.12, half * 0.22, 0, Math.PI * 2);
      finishShape(true);
      break;
    }

    case "checkered": {
      const cols = 4;
      const rows = 3;
      const w = baseSize * 1.25;
      const h = baseSize * 0.76;
      const cw = w / cols;
      const ch = h / rows;
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          ctx.fillStyle = (r + c) % 2 === 0 ? fill : stroke || "#090d16";
          const slant = (c - cols / 2) * 2.5;
          ctx.fillRect(-w / 2 + c * cw, -h / 2 + r * ch - slant, cw + 0.6, ch + 0.6);
        }
      }
      break;
    }

    case "crosshair": {
      ctx.strokeStyle = fill;
      ctx.lineWidth = Math.max(2.5, baseSize * 0.09);
      ctx.beginPath();
      ctx.arc(0, 0, half * 0.72, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-half * 0.98, 0);
      ctx.lineTo(-half * 0.35, 0);
      ctx.moveTo(half * 0.35, 0);
      ctx.lineTo(half * 0.98, 0);
      ctx.moveTo(0, -half * 0.98);
      ctx.lineTo(0, -half * 0.35);
      ctx.moveTo(0, half * 0.35);
      ctx.lineTo(0, half * 0.98);
      ctx.stroke();
      ctx.fillStyle = stroke || fill;
      ctx.beginPath();
      ctx.arc(0, 0, half * 0.16, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case "shield": {
      ctx.beginPath();
      ctx.moveTo(0, -half * 0.92);
      ctx.lineTo(half * 0.78, -half * 0.62);
      ctx.quadraticCurveTo(half * 0.74, half * 0.42, 0, half * 0.95);
      ctx.quadraticCurveTo(-half * 0.74, half * 0.42, -half * 0.78, -half * 0.62);
      ctx.closePath();
      finishShape(true);
      break;
    }

    case "crown": {
      ctx.beginPath();
      ctx.moveTo(-half * 0.84, half * 0.56);
      ctx.lineTo(-half * 0.94, -half * 0.45);
      ctx.lineTo(-half * 0.38, half * 0.05);
      ctx.lineTo(0, -half * 0.78);
      ctx.lineTo(half * 0.38, half * 0.05);
      ctx.lineTo(half * 0.94, -half * 0.45);
      ctx.lineTo(half * 0.84, half * 0.56);
      ctx.closePath();
      finishShape();
      break;
    }

    case "kanji_drift": {
      ctx.fillStyle = fill;
      ctx.font = `900 ${Math.max(14, Math.round(baseSize * 0.86))}px sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      if (stroke) {
        ctx.strokeStyle = stroke;
        ctx.lineWidth = Math.max(2, baseSize * 0.07);
        ctx.strokeText("疾走", 0, 0);
      }
      ctx.fillText("疾走", 0, 0);
      break;
    }

    case "number_plate": {
      const txt = (sticker.label || "67").toUpperCase().slice(0, 6);
      const pw = baseSize * 1.15;
      const ph = baseSize * 0.88;
      ctx.fillStyle = fill;
      ctx.fillRect(-pw / 2, -ph / 2, pw, ph);
      ctx.strokeStyle = stroke || "#ef4444";
      ctx.lineWidth = Math.max(2.5, baseSize * 0.075);
      ctx.strokeRect(-pw / 2, -ph / 2, pw, ph);
      ctx.fillStyle = fill.toLowerCase() === "#0f172a" || fill.toLowerCase() === "#090d16" ? "#f8fafc" : "#090d16";
      const fontSz = Math.max(12, Math.round(baseSize * (txt.length <= 2 ? 0.56 : txt.length <= 4 ? 0.38 : 0.28)));
      ctx.font = `italic 900 ${fontSz}px sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(txt, 0, baseSize * 0.02);
      break;
    }

    case "timed_carbon": {
      const txt = (sticker.label || "TIMED CARBON").toUpperCase().slice(0, 16);
      const bw = Math.max(baseSize * 1.45, txt.length * baseSize * 0.16);
      const bh = baseSize * 0.42;
      ctx.fillStyle = "rgba(9, 13, 22, 0.9)";
      ctx.fillRect(-bw / 2, -bh / 2, bw, bh);
      ctx.strokeStyle = fill;
      ctx.lineWidth = Math.max(2, baseSize * 0.05);
      ctx.strokeRect(-bw / 2, -bh / 2, bw, bh);
      ctx.fillStyle = fill;
      ctx.fillRect(-bw / 2, bh / 2 - Math.max(2, bh * 0.16), bw, Math.max(2, bh * 0.16));
      ctx.fillStyle = "#f8fafc";
      ctx.font = `italic 900 ${Math.max(10, Math.round(bh * 0.48))}px sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(txt, 0, -bh * 0.04);
      break;
    }
  }

  ctx.restore();
}

export function getStickersForZone(
  stickers: PlacedDecalSticker[] | undefined,
  zone: DecalZone
): PlacedDecalSticker[] {
  if (!stickers || stickers.length === 0) return [];
  const result: PlacedDecalSticker[] = [];
  for (const s of stickers) {
    if (s.zone === zone) {
      result.push(s);
    } else if (
      s.mirrorBothSides &&
      ((zone === "left_side" && s.zone === "right_side") ||
        (zone === "right_side" && s.zone === "left_side"))
    ) {
      // Mirror horizontally & invert rotation across opposite car flank
      result.push({
        ...s,
        zone,
        x: 1 - s.x,
        rotation: -s.rotation,
        flipX: !s.flipX
      });
    }
  }
  return result;
}

export function drawZoneStickers(
  ctx: CanvasRenderingContext2D,
  stickers: PlacedDecalSticker[] | undefined,
  zone: DecalZone,
  canvasW: number,
  canvasH: number
) {
  const list = getStickersForZone(stickers, zone);
  for (const s of list) {
    drawStickerOnCanvas(ctx, s, canvasW, canvasH);
  }
}
