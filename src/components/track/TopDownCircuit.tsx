/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * 
 * TimedCarbon & Foreign Fuels — Top-Down Circuit Grand Prix Engine
 * 
 * Features:
 * - Real 2D Top-Down Circuit Racing with Camera Follow & Speed Zoom
 * - 3 Distinct Track Layouts: Neo Shinjuku Street Circuit, Cyber-Ring Speedway, Akina Drift Pass
 * - Realistic Top-Down Driving Physics: Acceleration, Lateral Grip vs Drift Slip, Counter-Steering, Wall/Car Bounces
 * - AI Rivals (3-4 Bots) with dynamic racing lines, obstacle avoidance, braking into apexes, and overtaking
 * - Ghost Following Mode from Last Races: High-frequency telemetry recorder, Personal Best vs Last Lap ghost,
 *   spectral holographic vehicle rendering, and real-time delta time readout (+/- 0.xx s)
 * - Rich Driving Effects: Persistent tire skidmarks, volumetric smoke clouds, dual exhaust backfire & NOS flames,
 *   dynamic headlight illumination cones, pulsing neon underglow, metal collision sparks, and speed warp lines
 * - Full Mobile Controls: Ergonomic dual touch steering (Buttons or Virtual Thumbstick), Gas pedal, Brake/Reverse,
 *   NOS boost button, Drift handbrake, Haptic feedback (vibrate), and Keyboard (WASD / Arrows / Space / Shift)
 */

import React, { useState, useEffect, useRef, useCallback } from "react";
import { useGame } from "../../context/GameContext";
import { engineAudio, EngineType, ENGINE_PROFILES } from "../../utils/engineAudio";
import { getAudioSettings, subscribeAudioSettings, updateAudioSettings } from "../../utils/audioSettings";
import { Vehicle } from "../../types";
import { 
  Trophy, RotateCcw, Zap, Flag, Activity, CloudRain, Sun, 
  Bot, User, Sparkles, Volume2, VolumeX, Smartphone, 
  Eye, EyeOff, Play, Pause, ChevronRight, Gauge, Radio, Shield, 
  Flame, Compass, Award, Sliders
} from "lucide-react";
import { drawTopDownVehicle } from "./TopDownVehicleRender";
import type { TelemetrySnapshot } from "./LiveTelemetryPanel";

// ==========================================
// TRACK DEFINITIONS & WAYPOINTS
// ==========================================

export function drawRoundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  if (typeof (ctx as any).roundRect === "function") {
    try {
      (ctx as any).roundRect(x, y, w, h, r);
      return;
    } catch {
      // Fall through to path
    }
  }
  const radius = Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

export interface TrackPoint {
  x: number;
  y: number;
  width?: number; // Road width at this segment
  targetSpeed?: number; // Target AI speed (MPH)
}

export interface TrackMapAsset {
  id: string;
  type: "skyscraper" | "grandstand" | "gantry" | "paddock" | "tree";
  x: number;
  y: number;
  w: number;
  h: number;
  title?: string;
  color?: string;
  accent?: string;
}

export interface TrackConfig {
  id: string;
  name: string;
  tagline: string;
  lengthMeters: number;
  laps: number;
  difficulty: "Beginner" | "Intermediate" | "Expert";
  ambientColor: string;
  roadColor: string;
  curbColorA: string;
  curbColorB: string;
  barrierColor: string;
  waypoints: TrackPoint[];
  startPosition: { x: number; y: number; angle: number };
  gridSlots: { x: number; y: number; angle: number }[];
  mapAssets?: TrackMapAsset[];
}

// Compute equidistant normal offsets for track boundaries
function getTrackOffsetPoints(waypoints: TrackPoint[], offsetDistance: number): { x: number; y: number }[] {
  const n = waypoints.length;
  const points: { x: number; y: number }[] = [];

  for (let i = 0; i < n; i++) {
    const prev = waypoints[(i - 1 + n) % n];
    const curr = waypoints[i];
    const next = waypoints[(i + 1) % n];

    // Tangent vectors
    const dx1 = curr.x - prev.x;
    const dy1 = curr.y - prev.y;
    const dx2 = next.x - curr.x;
    const dy2 = next.y - curr.y;

    const angle1 = Math.atan2(dy1, dx1);
    const angle2 = Math.atan2(dy2, dx2);

    let normAngle = (angle1 + angle2) / 2 + Math.PI / 2;
    const segNormal = angle2 + Math.PI / 2;
    if (Math.cos(normAngle - segNormal) < 0) {
      normAngle += Math.PI;
    }

    points.push({
      x: curr.x + Math.cos(normAngle) * offsetDistance,
      y: curr.y + Math.sin(normAngle) * offsetDistance
    });
  }

  return points;
}

// Draw realistic Armco corrugated metallic guard rails with support posts, hazard chevrons & tire barriers
function drawGuardRails(ctx: CanvasRenderingContext2D, waypoints: TrackPoint[], track: TrackConfig) {
  if (waypoints.length < 3) return;

  const roadHalfW = 64; // Half of 128 road width
  const outerDist = roadHalfW + 10;
  const innerDist = -(roadHalfW + 10);

  const outerPts = getTrackOffsetPoints(waypoints, outerDist);
  const innerPts = getTrackOffsetPoints(waypoints, innerDist);

  // 1. Draw Armco Metallic Steel Rails
  [outerPts, innerPts].forEach((pts, isInner) => {
    ctx.save();
    
    // Base rail shadow
    ctx.strokeStyle = "rgba(0, 0, 0, 0.75)";
    ctx.lineWidth = 10;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length; i++) {
      ctx.lineTo(pts[i].x, pts[i].y);
    }
    ctx.closePath();
    ctx.stroke();

    // Dark steel corrugated beam
    ctx.strokeStyle = "#1e293b";
    ctx.lineWidth = 7;
    ctx.stroke();

    // Metallic highlight line
    ctx.strokeStyle = "#94a3b8";
    ctx.lineWidth = 3;
    ctx.stroke();

    // Specular top chrome reflection
    ctx.strokeStyle = "#f8fafc";
    ctx.lineWidth = 1;
    ctx.stroke();

    // Neon barrier accent glow
    ctx.strokeStyle = track.barrierColor;
    ctx.shadowColor = track.barrierColor;
    ctx.shadowBlur = 8;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.restore();

    // 2. Vertical Steel I-Beam Support Posts
    ctx.save();
    for (let i = 0; i < pts.length; i++) {
      const p1 = pts[i];
      const p2 = pts[(i + 1) % pts.length];
      const dist = Math.hypot(p2.x - p1.x, p2.y - p1.y);
      const postSteps = Math.max(2, Math.floor(dist / 38));

      for (let s = 0; s < postSteps; s++) {
        const t = s / postSteps;
        const px = p1.x + (p2.x - p1.x) * t;
        const py = p1.y + (p2.y - p1.y) * t;

        // Post footprint
        ctx.fillStyle = "#0f172a";
        ctx.fillRect(px - 2.5, py - 2.5, 5, 5);
        ctx.fillStyle = "#cbd5e1";
        ctx.fillRect(px - 1.5, py - 1.5, 3, 3);
      }
    }
    ctx.restore();
  });

  // 3. Safety Tire Barrier Stacks on Key Runoff Zones
  ctx.save();
  for (let i = 0; i < waypoints.length; i += 3) {
    const wp = waypoints[i];
    const nextWp = waypoints[(i + 1) % waypoints.length];
    const angle = Math.atan2(nextWp.y - wp.y, nextWp.x - wp.x);
    const perp = angle + Math.PI / 2;

    // Corner runoff tire barrier
    const bx = wp.x + Math.cos(perp) * (roadHalfW + 22);
    const by = wp.y + Math.sin(perp) * (roadHalfW + 22);

    // 3 rows of tied safety tires
    for (let row = -1; row <= 1; row++) {
      for (let col = -1; col <= 1; col++) {
        const tx = bx + Math.cos(angle) * (col * 10) + Math.cos(perp) * (row * 10);
        const ty = by + Math.sin(angle) * (col * 10) + Math.sin(perp) * (row * 10);

        ctx.fillStyle = "#0b0f19";
        ctx.beginPath();
        ctx.arc(tx, ty, 5.5, 0, Math.PI * 2);
        ctx.fill();

        // White or red tire safety paint
        const isRed = (i + row + col) % 2 === 0;
        ctx.strokeStyle = isRed ? "#ef4444" : "#f8fafc";
        ctx.lineWidth = 1.5;
        ctx.stroke();

        ctx.fillStyle = "#1e293b";
        ctx.beginPath();
        ctx.arc(tx, ty, 2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  ctx.restore();
}

// Draw environmental Map Assets: Skyscrapers, Grandstands, Paddocks, Trees, and Neon Signs
function drawMapAssets(ctx: CanvasRenderingContext2D, mapAssets: TrackMapAsset[] | undefined, track: TrackConfig, timeMs: number) {
  if (!mapAssets || mapAssets.length === 0) return;

  mapAssets.forEach(asset => {
    const { type, x, y, w, h, title, color = "#0f172a", accent = "#00f0ff" } = asset;

    if (type === "skyscraper") {
      ctx.save();
      // Drop shadow for 3D depth
      ctx.fillStyle = "rgba(0, 0, 0, 0.65)";
      ctx.fillRect(x + 12, y + 14, w, h);

      // Building main body
      const grad = ctx.createLinearGradient(x, y, x + w, y + h);
      grad.addColorStop(0, color);
      grad.addColorStop(1, "#040711");
      ctx.fillStyle = grad;
      ctx.fillRect(x, y, w, h);

      // Cyber Edge Highlight
      ctx.strokeStyle = `${accent}60`;
      ctx.lineWidth = 1.5;
      ctx.strokeRect(x, y, w, h);

      // Matrix of Lit Office Windows
      const winCols = Math.max(3, Math.floor(w / 18));
      const winRows = Math.max(4, Math.floor(h / 18));
      const cellW = (w - 12) / winCols;
      const cellH = (h - 14) / winRows;

      for (let r = 0; r < winRows; r++) {
        for (let c = 0; c < winCols; c++) {
          const pseudoSeed = (x * 7 + y * 13 + r * 19 + c * 31) % 100;
          if (pseudoSeed > 38) { // 62% of windows illuminated
            const wx = x + 6 + c * cellW + 2;
            const wy = y + 8 + r * cellH + 2;
            const ww = Math.max(3, cellW - 4);
            const wh = Math.max(3, cellH - 4);

            let winColor = "rgba(255, 255, 255, 0.75)";
            if (pseudoSeed > 82) winColor = accent;
            else if (pseudoSeed > 65) winColor = "rgba(245, 158, 11, 0.85)";

            ctx.fillStyle = winColor;
            ctx.fillRect(wx, wy, ww, wh);
          }
        }
      }

      // Rooftop Equipment: HVAC Units & Heliport
      ctx.fillStyle = "#1e293b";
      ctx.fillRect(x + w * 0.15, y + 8, w * 0.3, 14);
      ctx.fillRect(x + w * 0.55, y + 8, w * 0.3, 14);

      // Rooftop Heliport 'H'
      if (w > 120 && h > 120) {
        const hcx = x + w / 2;
        const hcy = y + h * 0.65;
        ctx.strokeStyle = "rgba(255, 255, 255, 0.4)";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(hcx, hcy, 18, 0, Math.PI * 2);
        ctx.stroke();

        ctx.font = "bold 14px monospace";
        ctx.fillStyle = "#ffffff";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText("H", hcx, hcy);
      }

      // Antenna Mast with Pulsing Aviation Beacon
      const antX = x + w * 0.82;
      const antY = y - 18;
      ctx.strokeStyle = "#64748b";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(antX, y);
      ctx.lineTo(antX, antY);
      ctx.stroke();

      const beaconAlpha = (Math.sin(timeMs / 220) + 1) / 2;
      ctx.fillStyle = `rgba(239, 68, 68, ${0.4 + beaconAlpha * 0.6})`;
      ctx.shadowColor = "#ef4444";
      ctx.shadowBlur = 10;
      ctx.beginPath();
      ctx.arc(antX, antY, 3.5, 0, Math.PI * 2);
      ctx.fill();

      // Glowing Rooftop Corporate Neon Sign
      if (title) {
        ctx.save();
        ctx.shadowColor = accent;
        ctx.shadowBlur = 12;
        ctx.fillStyle = accent;
        ctx.font = "bold 9px monospace";
        ctx.textAlign = "center";
        ctx.fillText(title, x + w / 2, y + 26);
        ctx.restore();
      }

      ctx.restore();
    } else if (type === "grandstand") {
      ctx.save();
      // Drop shadow
      ctx.fillStyle = "rgba(0, 0, 0, 0.6)";
      ctx.fillRect(x + 6, y + 8, w, h);

      // Grandstand structure base
      ctx.fillStyle = "#111827";
      ctx.fillRect(x, y, w, h);
      ctx.strokeStyle = "#374151";
      ctx.lineWidth = 1.5;
      ctx.strokeRect(x, y, w, h);

      // Stepped Tiered Seating Rows
      const tiers = Math.max(4, Math.floor(h / 14));
      const tierH = h / tiers;
      for (let t = 0; t < tiers; t++) {
        const ty = y + t * tierH;
        ctx.fillStyle = t % 2 === 0 ? "#1f2937" : "#111827";
        ctx.fillRect(x, ty, w, tierH);

        // Spectator Crowd Dots
        const spectators = Math.floor(w / 8);
        for (let s = 0; s < spectators; s++) {
          const sx = x + 4 + s * 8;
          const crowdSeed = (t * 17 + s * 23) % 10;
          let specColor = "#38bdf8";
          if (crowdSeed > 7) specColor = "#ec4899";
          else if (crowdSeed > 5) specColor = "#facc15";
          else if (crowdSeed > 3) specColor = "#ffffff";
          else specColor = "#a855f7";

          ctx.fillStyle = specColor;
          ctx.beginPath();
          ctx.arc(sx, ty + tierH / 2, 1.8, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Trackside Sponsor Banner
      ctx.fillStyle = accent;
      ctx.shadowColor = accent;
      ctx.shadowBlur = 8;
      ctx.fillRect(x, y + h - 6, w, 6);

      if (title) {
        ctx.font = "bold 8px monospace";
        ctx.fillStyle = "#ffffff";
        ctx.textAlign = "center";
        ctx.fillText(title, x + w / 2, y - 5);
      }
      ctx.restore();
    } else if (type === "paddock") {
      ctx.save();
      // Pit Garages
      ctx.fillStyle = "rgba(0, 0, 0, 0.55)";
      ctx.fillRect(x + 6, y + 6, w, h);

      ctx.fillStyle = "#0f172a";
      ctx.fillRect(x, y, w, h);
      ctx.strokeStyle = `${accent}80`;
      ctx.lineWidth = 1.5;
      ctx.strokeRect(x, y, w, h);

      // Garage Bay Doors
      const bays = 3;
      const bayH = (h - 16) / bays;
      for (let b = 0; b < bays; b++) {
        const by = y + 8 + b * bayH;
        ctx.fillStyle = "#1e293b";
        ctx.fillRect(x + 6, by + 2, w - 12, bayH - 4);
        ctx.strokeStyle = "#475569";
        ctx.lineWidth = 1;
        ctx.strokeRect(x + 6, by + 2, w - 12, bayH - 4);

        // Bay label
        ctx.font = "bold 7px monospace";
        ctx.fillStyle = accent;
        ctx.fillText(`BAY 0${b + 1}`, x + 10, by + 12);
      }
      ctx.restore();
    } else if (type === "tree") {
      ctx.save();
      // Tree canopy shadow
      ctx.fillStyle = "rgba(0, 0, 0, 0.4)";
      ctx.beginPath();
      ctx.arc(x + 3, y + 3, w / 2, 0, Math.PI * 2);
      ctx.fill();

      // Cyber tree canopy
      ctx.fillStyle = color || "#065f46";
      ctx.beginPath();
      ctx.arc(x, y, w / 2, 0, Math.PI * 2);
      ctx.fill();

      // Top highlighted blossom
      ctx.fillStyle = accent || "#10b981";
      ctx.beginPath();
      ctx.arc(x - 2, y - 2, w / 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  });
}

// Draw Overhead Speed Trap & Telemetry Gantries spanning the track
function drawOverheadGantries(ctx: CanvasRenderingContext2D, mapAssets: TrackMapAsset[] | undefined, track: TrackConfig, timeMs: number) {
  if (!mapAssets) return;
  const gantries = mapAssets.filter(a => a.type === "gantry");

  gantries.forEach(g => {
    ctx.save();
    // Steel Truss Bridge Structure
    ctx.fillStyle = "rgba(0, 0, 0, 0.7)";
    ctx.fillRect(g.x - g.w / 2 + 5, g.y - g.h / 2 + 6, g.w, g.h);

    ctx.fillStyle = "#090d16";
    ctx.fillRect(g.x - g.w / 2, g.y - g.h / 2, g.w, g.h);

    ctx.strokeStyle = g.color || "#00f0ff";
    ctx.lineWidth = 2;
    ctx.strokeRect(g.x - g.w / 2, g.y - g.h / 2, g.w, g.h);

    // Cross-bracing truss lines
    ctx.strokeStyle = "#334155";
    ctx.lineWidth = 1;
    const numTrusses = Math.floor(g.w / 20);
    for (let i = 0; i < numTrusses; i++) {
      const tx = g.x - g.w / 2 + i * 20;
      ctx.beginPath();
      ctx.moveTo(tx, g.y - g.h / 2);
      ctx.lineTo(tx + 20, g.y + g.h / 2);
      ctx.stroke();
    }

    // Digital LED Display Screen
    const screenW = g.w * 0.7;
    const screenH = g.h - 8;
    ctx.fillStyle = "#000000";
    ctx.fillRect(g.x - screenW / 2, g.y - screenH / 2, screenW, screenH);
    ctx.strokeStyle = g.color || "#00f0ff";
    ctx.lineWidth = 1;
    ctx.strokeRect(g.x - screenW / 2, g.y - screenH / 2, screenW, screenH);

    // Live animated radar text
    ctx.font = "bold 9px monospace";
    ctx.fillStyle = g.color || "#00f0ff";
    ctx.shadowColor = g.color || "#00f0ff";
    ctx.shadowBlur = 8;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(g.title || "RADAR TRAP // 215 MPH", g.x, g.y);

    // Flashing speed camera strobes
    const isFlash = Math.floor(timeMs / 400) % 2 === 0;
    ctx.fillStyle = isFlash ? "#ffffff" : "#ef4444";
    ctx.beginPath();
    ctx.arc(g.x - screenW / 2 - 8, g.y, 3, 0, Math.PI * 2);
    ctx.arc(g.x + screenW / 2 + 8, g.y, 3, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  });
}

export const TRACK_CIRCUITS: TrackConfig[] = [
  {
    id: "neo-shinjuku",
    name: "Neo Shinjuku Street GP",
    tagline: "High-speed neon canyon with tight chicanes and bridge straightaway",
    lengthMeters: 2840,
    laps: 3,
    difficulty: "Intermediate",
    ambientColor: "#050510",
    roadColor: "#12131c",
    curbColorA: "#ef4444",
    curbColorB: "#f8fafc",
    barrierColor: "#00f0ff",
    startPosition: { x: 350, y: 1100, angle: -Math.PI / 2 },
    gridSlots: [
      { x: 350, y: 1100, angle: -Math.PI / 2 }, // P1 (Player)
      { x: 410, y: 1180, angle: -Math.PI / 2 }, // P2 (AI 1)
      { x: 350, y: 1260, angle: -Math.PI / 2 }, // P3 (AI 2)
      { x: 410, y: 1340, angle: -Math.PI / 2 }, // P4 (AI 3)
      { x: 350, y: 1420, angle: -Math.PI / 2 }, // P5 (AI 4)
    ],
    mapAssets: [
      { id: "ns-sky-1", type: "skyscraper", x: 140, y: 460, w: 140, h: 260, title: "APEX CORP HQ", color: "#0b1120", accent: "#00f0ff" },
      { id: "ns-sky-2", type: "skyscraper", x: 130, y: 760, w: 150, h: 280, title: "TIMED CARBON TOWER", color: "#140e2b", accent: "#a855f7" },
      { id: "ns-sky-3", type: "skyscraper", x: 620, y: 60, w: 240, h: 140, title: "KUROGANE HEAVY IND", color: "#09131e", accent: "#06b6d4" },
      { id: "ns-sky-4", type: "skyscraper", x: 1040, y: 50, w: 200, h: 140, title: "NEO AETHERIS SPIRE", color: "#1a0b2e", accent: "#ec4899" },
      { id: "ns-sky-5", type: "skyscraper", x: 1720, y: 380, w: 170, h: 260, title: "CYBER MATRIX LABS", color: "#091a18", accent: "#10b981" },
      { id: "ns-sky-6", type: "skyscraper", x: 880, y: 780, w: 240, h: 320, title: "CENTURION PLAZA", color: "#1e1408", accent: "#f59e0b" },
      { id: "ns-stand-1", type: "grandstand", x: 180, y: 1100, w: 90, h: 320, title: "PIT STRAIGHT GRANDSTAND", color: "#16192b", accent: "#ef4444" },
      { id: "ns-stand-2", type: "grandstand", x: 1420, y: 1050, w: 90, h: 240, title: "NEON PLAZA STANDS", color: "#16192b", accent: "#00f0ff" },
      { id: "ns-pad-1", type: "paddock", x: 500, y: 1080, w: 90, h: 220, title: "PADDOCK GARAGE 01", color: "#0f172a", accent: "#38bdf8" },
      { id: "ns-gantry-1", type: "gantry", x: 380, y: 880, w: 180, h: 28, title: "APEX SPEED TRAP // 215 MPH", color: "#00f0ff" },
      { id: "ns-gantry-2", type: "gantry", x: 1050, y: 240, w: 180, h: 28, title: "TIMED CARBON HIGH-SPEED PASS", color: "#a855f7" }
    ],
    waypoints: [
      { x: 380, y: 1100, width: 140, targetSpeed: 170 }, // Start / Finish Line
      { x: 380, y: 650, width: 140, targetSpeed: 180 },  // Front Straight
      { x: 420, y: 400, width: 130, targetSpeed: 110 },  // Turn 1 Entry
      { x: 600, y: 260, width: 130, targetSpeed: 100 },  // Turn 1 Apex
      { x: 950, y: 240, width: 140, targetSpeed: 165 },  // Overpass Straight
      { x: 1300, y: 290, width: 130, targetSpeed: 120 }, // Turn 2 Sweeper
      { x: 1550, y: 480, width: 130, targetSpeed: 95 },  // Chicane Entry
      { x: 1480, y: 720, width: 130, targetSpeed: 85 },  // Chicane Exit
      { x: 1620, y: 950, width: 140, targetSpeed: 130 }, // Neon Plaza
      { x: 1750, y: 1250, width: 130, targetSpeed: 80 }, // Hairpin Entry
      { x: 1680, y: 1450, width: 130, targetSpeed: 70 }, // Hairpin Apex
      { x: 1420, y: 1480, width: 140, targetSpeed: 120 },// Hairpin Exit
      { x: 1100, y: 1380, width: 140, targetSpeed: 145 },// Warehouse Curve
      { x: 800, y: 1480, width: 130, targetSpeed: 115 }, // S-Bend 1
      { x: 550, y: 1380, width: 130, targetSpeed: 105 }, // Final Turn
      { x: 380, y: 1220, width: 140, targetSpeed: 150 }, // Grid Approach
    ]
  },
  {
    id: "cyber-ring",
    name: "Cyber-Ring Super Speedway",
    tagline: "Ultra-fast banked tri-oval with slipstream overtaking zones",
    lengthMeters: 3400,
    laps: 3,
    difficulty: "Beginner",
    ambientColor: "#060714",
    roadColor: "#131522",
    curbColorA: "#06b6d4",
    curbColorB: "#3b82f6",
    barrierColor: "#f43f5e",
    startPosition: { x: 400, y: 1250, angle: -Math.PI / 2 },
    gridSlots: [
      { x: 400, y: 1250, angle: -Math.PI / 2 },
      { x: 470, y: 1340, angle: -Math.PI / 2 },
      { x: 400, y: 1430, angle: -Math.PI / 2 },
      { x: 470, y: 1520, angle: -Math.PI / 2 },
      { x: 400, y: 1610, angle: -Math.PI / 2 },
    ],
    mapAssets: [
      { id: "cr-sky-1", type: "skyscraper", x: 180, y: 550, w: 180, h: 280, title: "AETHERIS SPEEDWAY TOWER", color: "#111827", accent: "#f43f5e" },
      { id: "cr-sky-2", type: "skyscraper", x: 1450, y: 700, w: 200, h: 320, title: "SPEEDWAY MEDIA COMPLEX", color: "#0b1329", accent: "#06b6d4" },
      { id: "cr-stand-1", type: "grandstand", x: 230, y: 1100, w: 110, h: 360, title: "MAIN TRI-OVAL MEGASTAND", color: "#1e1b4b", accent: "#3b82f6" },
      { id: "cr-stand-2", type: "grandstand", x: 1840, y: 700, w: 90, h: 360, title: "BACKSTRETCH GRANDSTAND", color: "#1e1b4b", accent: "#f43f5e" },
      { id: "cr-pad-1", type: "paddock", x: 570, y: 1150, w: 110, h: 260, title: "SUPERSPEEDWAY PIT COMPLEX", color: "#090d16", accent: "#06b6d4" },
      { id: "cr-gantry-1", type: "gantry", x: 435, y: 920, w: 200, h: 30, title: "TIMED CARBON RADAR // 230 MPH", color: "#f43f5e" },
      { id: "cr-gantry-2", type: "gantry", x: 1750, y: 850, w: 200, h: 30, title: "BACKSTRETCH SPEED TRAP // 240 MPH", color: "#06b6d4" }
    ],
    waypoints: [
      { x: 435, y: 1250, width: 160, targetSpeed: 210 }, // Start / Finish
      { x: 435, y: 600, width: 160, targetSpeed: 225 },  // Main Straight
      { x: 550, y: 300, width: 160, targetSpeed: 175 },  // Banked Turn 1
      { x: 850, y: 180, width: 160, targetSpeed: 190 },  // High Bank Apex
      { x: 1250, y: 220, width: 160, targetSpeed: 195 }, // Turn 2 Sweep
      { x: 1600, y: 450, width: 160, targetSpeed: 170 }, // Banked Turn 3
      { x: 1750, y: 850, width: 160, targetSpeed: 200 }, // Backstretch
      { x: 1700, y: 1300, width: 160, targetSpeed: 185 },// South Tri-Oval Turn
      { x: 1400, y: 1600, width: 160, targetSpeed: 180 },// Oval Corner 4
      { x: 950, y: 1650, width: 160, targetSpeed: 215 }, // Transition Straight
      { x: 550, y: 1520, width: 160, targetSpeed: 175 }, // Final Turn
    ]
  },
  {
    id: "akina-drift",
    name: "Akina Midnight Touge Pass",
    tagline: "Technical mountain switchbacks engineered for max drift angle",
    lengthMeters: 2650,
    laps: 2,
    difficulty: "Expert",
    ambientColor: "#050811",
    roadColor: "#11141f",
    curbColorA: "#eab308",
    curbColorB: "#1e293b",
    barrierColor: "#a855f7",
    startPosition: { x: 300, y: 1200, angle: -Math.PI / 2 },
    gridSlots: [
      { x: 300, y: 1200, angle: -Math.PI / 2 },
      { x: 360, y: 1280, angle: -Math.PI / 2 },
      { x: 300, y: 1360, angle: -Math.PI / 2 },
      { x: 360, y: 1440, angle: -Math.PI / 2 },
      { x: 300, y: 1520, angle: -Math.PI / 2 },
    ],
    mapAssets: [
      { id: "ak-sky-1", type: "skyscraper", x: 120, y: 680, w: 130, h: 220, title: "MOUNTAIN PASS RADAR STATION", color: "#141b2d", accent: "#a855f7" },
      { id: "ak-sky-2", type: "skyscraper", x: 1100, y: 150, w: 160, h: 180, title: "TOUGE SUMMIT OBSERVATORY", color: "#091728", accent: "#38bdf8" },
      { id: "ak-stand-1", type: "grandstand", x: 180, y: 1120, w: 80, h: 240, title: "SUMMIT DRIFT SPECTATORS", color: "#1e142e", accent: "#eab308" },
      { id: "ak-paddock-1", type: "paddock", x: 440, y: 1160, w: 90, h: 180, title: "DRIFT PIT GARAGE", color: "#181024", accent: "#c084fc" },
      { id: "ak-tree-1", type: "tree", x: 520, y: 550, w: 45, h: 45, color: "#064e3b", accent: "#10b981" },
      { id: "ak-tree-2", type: "tree", x: 880, y: 520, w: 50, h: 50, color: "#064e3b", accent: "#10b981" },
      { id: "ak-tree-3", type: "tree", x: 1380, y: 720, w: 55, h: 55, color: "#064e3b", accent: "#10b981" },
      { id: "ak-tree-4", type: "tree", x: 700, y: 1150, w: 48, h: 48, color: "#064e3b", accent: "#10b981" },
      { id: "ak-gantry-1", type: "gantry", x: 330, y: 950, w: 160, h: 28, title: "TOUGE DRIFT SECTOR 01", color: "#a855f7" },
      { id: "ak-gantry-2", type: "gantry", x: 1480, y: 900, w: 160, h: 28, title: "APEX DRIFT SPEED // 118 MPH", color: "#eab308" }
    ],
    waypoints: [
      { x: 330, y: 1200, width: 125, targetSpeed: 140 }, // Start
      { x: 330, y: 700, width: 125, targetSpeed: 150 },
      { x: 420, y: 450, width: 120, targetSpeed: 80 },  // Hairpin 1
      { x: 650, y: 400, width: 120, targetSpeed: 85 },
      { x: 750, y: 650, width: 120, targetSpeed: 90 },  // Hairpin 2
      { x: 980, y: 700, width: 120, targetSpeed: 95 },
      { x: 1050, y: 420, width: 120, targetSpeed: 85 }, // Hairpin 3
      { x: 1300, y: 380, width: 125, targetSpeed: 135 },
      { x: 1550, y: 550, width: 120, targetSpeed: 90 }, // S-Bend Apex
      { x: 1480, y: 900, width: 120, targetSpeed: 85 }, // Downhill Switchback
      { x: 1650, y: 1150, width: 120, targetSpeed: 80 },// 5-Consecutive Hairpin
      { x: 1520, y: 1400, width: 125, targetSpeed: 95 },
      { x: 1200, y: 1480, width: 125, targetSpeed: 120 },
      { x: 850, y: 1320, width: 120, targetSpeed: 100 },
      { x: 550, y: 1450, width: 125, targetSpeed: 95 },
      { x: 330, y: 1350, width: 125, targetSpeed: 130 }
    ]
  }
];

// ==========================================
// TELEMETRY & GHOST INTERFACES
// ==========================================

export interface TelemetryFrame {
  timeMs: number;
  x: number;
  y: number;
  angle: number;
  speedMph: number;
  isDrifting: boolean;
  isNos: boolean;
  lap: number;
}

export interface GhostRecording {
  trackId: string;
  driverName: string;
  carModel: string;
  lapTimeSeconds: number;
  recordedAt: string;
  frames: TelemetryFrame[];
}

// Particle System Interfaces
export interface VisualParticle {
  id: number;
  type: "smoke" | "spark" | "nos-flame" | "rain-splash" | "dust";
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  maxRadius: number;
  alpha: number;
  decay: number;
  color: string;
  rotation?: number;
}

export interface SkidMarkSegment {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  alpha: number;
  width: number;
  color: string;
}

// AI Bot Interface
export interface TopDownBot {
  id: string;
  name: string;
  driver: string;
  model: string;
  manufacturer?: string;
  cpr?: number;
  color: string;
  accentColor: string;
  underglow: string;
  x: number;
  y: number;
  angle: number;
  speed: number;
  speedMph: number;
  topSpeedMph: number;
  accelRate: number;
  grip: number;
  targetWaypointIndex: number;
  currentLap: number;
  lapDistance: number;
  isDrifting: boolean;
  isNos: boolean;
  wheelAngle: number;
  offsetLateral: number; // Lateral racing line offset so bots don't single-file
  nosDurationRemaining: number;
  finished: boolean;
  finishTime?: number;
}

export interface TopDownCircuitProps {
  onReturnToLobby?: () => void;
  initialTrackId?: string;
  selectedVehicle?: Vehicle;
  onTelemetryUpdate?: (snapshot: TelemetrySnapshot) => void;
}

export default function TopDownCircuit({ onReturnToLobby, initialTrackId, selectedVehicle, onTelemetryUpdate }: TopDownCircuitProps = {}) {
  const { vehicles, selectedVehicleId, setSelectedVehicleId, playerProfile, claimAchievement, racingPreferences } = useGame();

  // Find player vehicle (prioritize passed selectedVehicle prop, then selectedVehicleId, then owned player car, then fallback)
  const currentVehicle: Vehicle = selectedVehicle || vehicles.find(v => v.id === selectedVehicleId) || vehicles.find(v => v.owner === "Player") || vehicles[0] || {
    id: "player-car-1",
    tokenId: "001",
    manufacturer: "Kestrel Motorsport",
    model: "Kestrel 667 GT2",
    class: "A",
    totalCPR: 820,
    baseCPR: 780,
    topSpeed: 215,
    horsepower: 780,
    cosmetics: {
      paintColor: "#00f0ff",
      underglow: "#00f0ff"
    } as any,
    engineType: "Twin-Turbo V6"
  } as any;

  // Selected Track
  const [selectedTrackIndex, setSelectedTrackIndex] = useState(() => {
    const trackIdToFind = initialTrackId || racingPreferences?.trackId;
    if (trackIdToFind) {
      const idx = TRACK_CIRCUITS.findIndex(t => t.id === trackIdToFind);
      if (idx !== -1) return idx;
    }
    return 0;
  });

  useEffect(() => {
    const trackIdToFind = initialTrackId || racingPreferences?.trackId;
    if (trackIdToFind) {
      const idx = TRACK_CIRCUITS.findIndex(t => t.id === trackIdToFind);
      if (idx !== -1) setSelectedTrackIndex(idx);
    }
  }, [initialTrackId, racingPreferences]);

  const activeTrack = TRACK_CIRCUITS[selectedTrackIndex] || TRACK_CIRCUITS[0];

  // Game / Race States
  const [raceState, setRaceState] = useState<"countdown" | "racing" | "paused" | "finished">("countdown");
  const [countdownNumber, setCountdownNumber] = useState(3);
  const [isAudioMuted, setIsAudioMuted] = useState(() => getAudioSettings().sfxMuted);
  const lastNosSfxRef = useRef<number>(0);

  useEffect(() => {
    const unsub = subscribeAudioSettings((settings) => {
      setIsAudioMuted(settings.sfxMuted);
      engineAudio.setMuted(settings.sfxMuted);
    });
    return unsub;
  }, []);
  const [weather, setWeather] = useState<"night" | "rain" | "fog">("night");

  // Ghost Mode State
  const [isGhostActive, setIsGhostActive] = useState(true);
  const [ghostSource, setGhostSource] = useState<"best" | "last">("best");
  const [ghostDeltaSeconds, setGhostDeltaSeconds] = useState<number | null>(null);
  const [bestLapGhost, setBestLapGhost] = useState<GhostRecording | null>(null);
  const [lastLapGhost, setLastLapGhost] = useState<GhostRecording | null>(null);

  // Driving & Telemetry States
  const [playerSpeedMph, setPlayerSpeedMph] = useState(0);
  const [playerRpm, setPlayerRpm] = useState(1000);
  const [playerGear, setPlayerGear] = useState(1);
  const [playerNosFuel, setPlayerNosFuel] = useState(100);
  const [isPlayerNosActive, setIsPlayerNosActive] = useState(false);
  const [isPlayerDrifting, setIsPlayerDrifting] = useState(false);
  const [driftScore, setDriftScore] = useState(0);
  const [currentLap, setCurrentLap] = useState(1);
  const [lapTimeMs, setLapTimeMs] = useState(0);
  const [lastLapTimeSeconds, setLastLapTimeSeconds] = useState<number | null>(null);
  const [bestLapTimeSeconds, setBestLapTimeSeconds] = useState<number | null>(null);
  const [raceRank, setRaceRank] = useState(1);
  const [screenShake, setScreenShake] = useState(0);

  // Mobile Controls Overlay States
  const [isMobileMode, setIsMobileMode] = useState(() => {
    return typeof window !== "undefined" && ("ontouchstart" in window || navigator.maxTouchPoints > 0);
  });
  const [controlOpacity, setControlOpacity] = useState<number>(90); // 90% opacity

  // Tactile Movement Circle Joystick State
  const [stickPos, setStickPos] = useState<{ x: number; y: number; active: boolean }>({ x: 0, y: 0, active: false });
  const stickBaseRef = useRef<HTMLDivElement>(null);

  const updateStickMovement = (clientX: number, clientY: number) => {
    if (!stickBaseRef.current) return;
    const rect = stickBaseRef.current.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;
    const dx = clientX - centerX;
    const dy = clientY - centerY;
    const maxRadius = Math.max(20, rect.width / 2 - 8);
    const dist = Math.hypot(dx, dy);

    let clampedX = dx;
    let clampedY = dy;
    if (dist > maxRadius) {
      clampedX = (dx / dist) * maxRadius;
      clampedY = (dy / dist) * maxRadius;
    }

    setStickPos({ x: clampedX, y: clampedY, active: true });

    // Analog Steer: -1 (full left) to +1 (full right)
    const steerVal = Math.max(-1, Math.min(1, clampedX / maxRadius));
    inputRef.current.analogSteer = steerVal;
    inputRef.current.steerLeft = steerVal < -0.15;
    inputRef.current.steerRight = steerVal > 0.15;
  };

  const handleStickStart = (e: React.TouchEvent | React.MouseEvent) => {
    e.preventDefault();
    triggerHaptic(10);
    const touch = "touches" in e ? e.touches[0] : e;
    if (touch) {
      updateStickMovement(touch.clientX, touch.clientY);
    }
  };

  const handleStickMove = (e: React.TouchEvent | React.MouseEvent) => {
    e.preventDefault();
    const touch = "touches" in e ? e.touches[0] : e;
    if (touch) {
      updateStickMovement(touch.clientX, touch.clientY);
    }
  };

  const handleStickEnd = (e: React.TouchEvent | React.MouseEvent) => {
    e.preventDefault();
    setStickPos({ x: 0, y: 0, active: false });
    inputRef.current.analogSteer = 0;
    inputRef.current.steerLeft = false;
    inputRef.current.steerRight = false;
  };

  // Touch & Key Inputs Ref
  const inputRef = useRef({
    gas: false,
    brake: false,
    steerLeft: false,
    steerRight: false,
    handbrake: false,
    nos: false,
    analogSteer: 0 // -1 (full left) to +1 (full right)
  });

  // Main Canvas & Skidmark Canvas Refs
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const skidCanvasRef = useRef<HTMLCanvasElement | null>(null);

  // Animation & Physics Refs
  const animFrameRef = useRef<number | null>(null);
  const lastTimeRef = useRef<number>(0);
  const currentTelemetryLapRef = useRef<TelemetryFrame[]>([]);
  const particlesRef = useRef<VisualParticle[]>([]);
  const skidMarksRef = useRef<SkidMarkSegment[]>([]);

  // Player Vehicle Physics Ref
  const playerPhysicsRef = useRef({
    x: activeTrack.startPosition.x,
    y: activeTrack.startPosition.y,
    angle: activeTrack.startPosition.angle,
    vx: 0,
    vy: 0,
    speed: 0, // forward velocity
    speedMph: 0,
    wheelAngle: 0,
    slipAngle: 0,
    angularVelocity: 0,
    currentWaypoint: 0,
    lap: 1,
    lapDistance: 0,
    lapStartTime: Date.now(),
    isDrifting: false,
    isNos: false,
    nosFuel: 100,
    driftPoints: 0,
    finished: false,
    finishTime: 0
  });

  // AI Bots Ref
  const aiBotsRef = useRef<TopDownBot[]>([]);

  // Ghost Playback Ref
  const ghostPlaybackRef = useRef<{
    activeGhost: GhostRecording | null;
    currentIndex: number;
    interpolatedPos: { x: number; y: number; angle: number; speedMph: number } | null;
  }>({
    activeGhost: null,
    currentIndex: 0,
    interpolatedPos: null
  });

  // Load Saved Ghosts from LocalStorage
  useEffect(() => {
    try {
      const savedBest = localStorage.getItem(`ff_ghost_best_${activeTrack.id}`);
      if (savedBest) {
        const parsed = JSON.parse(savedBest) as GhostRecording;
        setBestLapGhost(parsed);
        setBestLapTimeSeconds(parsed.lapTimeSeconds);
      } else {
        setBestLapGhost(null);
        setBestLapTimeSeconds(null);
      }

      const savedLast = localStorage.getItem(`ff_ghost_last_${activeTrack.id}`);
      if (savedLast) {
        setLastLapGhost(JSON.parse(savedLast));
      }
    } catch {
      // LocalStorage access error ignored
    }
  }, [activeTrack.id]);

  // Sync active ghost reference
  useEffect(() => {
    const chosen = ghostSource === "best" ? (bestLapGhost || lastLapGhost) : (lastLapGhost || bestLapGhost);
    ghostPlaybackRef.current.activeGhost = chosen;
    ghostPlaybackRef.current.currentIndex = 0;
  }, [ghostSource, bestLapGhost, lastLapGhost]);

  // Audio start/stop strictly during active racing (never during countdown, pause, or finished state)
  useEffect(() => {
    if (!isAudioMuted && raceState === "racing") {
      engineAudio.startEngine(
        currentVehicle.engineType || "Twin-Turbo V6",
        currentVehicle.manufacturer,
        currentVehicle.model
      );
    } else {
      engineAudio.stopEngine();
    }
    return () => {
      engineAudio.stopEngine();
    };
  }, [isAudioMuted, raceState, currentVehicle.engineType, currentVehicle.manufacturer, currentVehicle.model]);

  // Initialize Skid Canvas
  useEffect(() => {
    const skidCanvas = document.createElement("canvas");
    skidCanvas.width = 2400;
    skidCanvas.height = 2000;
    const ctx = skidCanvas.getContext("2d");
    if (ctx) {
      ctx.clearRect(0, 0, skidCanvas.width, skidCanvas.height);
    }
    skidCanvasRef.current = skidCanvas;
  }, [activeTrack.id]);

  // Initialize or Reset Race
  const resetRace = useCallback(() => {
    const track = activeTrack;

    // Reset Player Physics
    playerPhysicsRef.current = {
      x: track.gridSlots[0]?.x || track.startPosition.x,
      y: track.gridSlots[0]?.y || track.startPosition.y,
      angle: track.gridSlots[0]?.angle ?? track.startPosition.angle,
      vx: 0,
      vy: 0,
      speed: 0,
      speedMph: 0,
      wheelAngle: 0,
      slipAngle: 0,
      angularVelocity: 0,
      currentWaypoint: 0,
      lap: 1,
      lapDistance: 0,
      lapStartTime: Date.now(),
      isDrifting: false,
      isNos: false,
      nosFuel: 100,
      driftPoints: 0,
      finished: false,
      finishTime: 0
    };

    // Initialize 4 AI Bots
    const botArchetypes = [
      {
        name: "Kaelen Voss (AI)",
        driver: "Kaelen Voss",
        model: "Kestrel 667 GT2",
        manufacturer: "Kestrel Motorsport",
        cpr: 875,
        color: "#dc2626",
        accentColor: "#f87171",
        underglow: "#ef4444",
        topSpeedMph: 205,
        accelRate: 0.18,
        grip: 0.94,
        offsetLateral: -18
      },
      {
        name: "Nyx Silver (AI)",
        driver: "Nyx Silver",
        model: "Echelon Twin-Turbo",
        manufacturer: "Echelon",
        cpr: 910,
        color: "#9333ea",
        accentColor: "#c084fc",
        underglow: "#a855f7",
        topSpeedMph: 212,
        accelRate: 0.17,
        grip: 0.96,
        offsetLateral: 16
      },
      {
        name: "Drakon-01 (Synth AI)",
        driver: "Drakon-01",
        model: "Titan Reaper",
        manufacturer: "Caliber",
        cpr: 940,
        color: "#0284c7",
        accentColor: "#38bdf8",
        underglow: "#00f0ff",
        topSpeedMph: 202,
        accelRate: 0.20,
        grip: 0.92,
        offsetLateral: -10
      },
      {
        name: "Renjiro Takahashi (AI)",
        driver: "Renjiro Takahashi",
        model: "Tetsuo 4-Rotor",
        manufacturer: "Tetsuo",
        cpr: 925,
        color: "#ec4899",
        accentColor: "#f472b6",
        underglow: "#f43f5e",
        topSpeedMph: 198,
        accelRate: 0.19,
        grip: 0.91,
        offsetLateral: 12
      }
    ];

    aiBotsRef.current = botArchetypes.map((archetype, idx) => {
      const slot = track.gridSlots[idx + 1] || track.gridSlots[0];
      return {
        id: `ai-bot-${idx + 1}`,
        name: archetype.name,
        driver: archetype.driver,
        model: archetype.model,
        manufacturer: archetype.manufacturer,
        cpr: archetype.cpr,
        color: archetype.color,
        accentColor: archetype.accentColor,
        underglow: archetype.underglow,
        x: slot.x,
        y: slot.y,
        angle: slot.angle,
        speed: 0,
        speedMph: 0,
        topSpeedMph: archetype.topSpeedMph,
        accelRate: archetype.accelRate,
        grip: archetype.grip,
        targetWaypointIndex: 0,
        currentLap: 1,
        lapDistance: 0,
        isDrifting: false,
        isNos: false,
        wheelAngle: 0,
        offsetLateral: archetype.offsetLateral,
        nosDurationRemaining: 0,
        finished: false
      };
    });

    // Clear particles, telemetry, and skidmarks
    particlesRef.current = [];
    currentTelemetryLapRef.current = [];
    if (skidCanvasRef.current) {
      const ctx = skidCanvasRef.current.getContext("2d");
      ctx?.clearRect(0, 0, skidCanvasRef.current.width, skidCanvasRef.current.height);
    }

    setPlayerSpeedMph(0);
    setPlayerNosFuel(100);
    setCurrentLap(1);
    setLapTimeMs(0);
    setRaceRank(1);
    setDriftScore(0);
    setGhostDeltaSeconds(null);

    // Trigger Countdown (3, 2, 1, GO)
    setRaceState("countdown");
    setCountdownNumber(3);
  }, [activeTrack]);

  // Handle Countdown Timer
  useEffect(() => {
    resetRace();
  }, [selectedTrackIndex, resetRace]);

  useEffect(() => {
    if (raceState !== "countdown") return;

    if (countdownNumber > 0) {
      const timer = setTimeout(() => {
        setCountdownNumber(prev => prev - 1);
      }, 900);
      return () => clearTimeout(timer);
    } else {
      // 0 means GO!
      const startTimer = setTimeout(() => {
        setRaceState("racing");
        playerPhysicsRef.current.lapStartTime = Date.now();
      }, 600);
      return () => clearTimeout(startTimer);
    }
  }, [raceState, countdownNumber]);

  // Keyboard Event Listeners for Desktop Control
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Prevent page scrolling on arrow keys & space
      if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"].includes(e.code)) {
        e.preventDefault();
      }

      if (e.code === "ArrowUp" || e.code === "KeyW") inputRef.current.gas = true;
      if (e.code === "ArrowDown" || e.code === "KeyS") inputRef.current.brake = true;
      if (e.code === "ArrowLeft" || e.code === "KeyA") inputRef.current.steerLeft = true;
      if (e.code === "ArrowRight" || e.code === "KeyD") inputRef.current.steerRight = true;
      if (e.code === "Space") inputRef.current.handbrake = true;
      if (e.code === "ShiftLeft" || e.code === "ShiftRight" || e.code === "KeyN") inputRef.current.nos = true;
      if (e.code === "KeyR") resetRace();
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      if (e.code === "ArrowUp" || e.code === "KeyW") inputRef.current.gas = false;
      if (e.code === "ArrowDown" || e.code === "KeyS") inputRef.current.brake = false;
      if (e.code === "ArrowLeft" || e.code === "KeyA") inputRef.current.steerLeft = false;
      if (e.code === "ArrowRight" || e.code === "KeyD") inputRef.current.steerRight = false;
      if (e.code === "Space") inputRef.current.handbrake = false;
      if (e.code === "ShiftLeft" || e.code === "ShiftRight" || e.code === "KeyN") inputRef.current.nos = false;
    };

    window.addEventListener("keydown", handleKeyDown, { passive: false });
    window.addEventListener("keyup", handleKeyUp);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("keyup", handleKeyUp);
    };
  }, [resetRace]);

  // Touch Haptic Vibration Helper
  const triggerHaptic = (pattern: number | number[]) => {
    if (typeof navigator !== "undefined" && navigator.vibrate) {
      try {
        navigator.vibrate(pattern);
      } catch {
        // Ignore haptic failure
      }
    }
  };

  // ==========================================
  // DISTANCE & TRACK UTILITIES
  // ==========================================
  const getClosestWaypointDistance = (x: number, y: number, track: TrackConfig) => {
    let minDist = Infinity;
    let closestIndex = 0;
    for (let i = 0; i < track.waypoints.length; i++) {
      const wp = track.waypoints[i];
      const dist = Math.hypot(x - wp.x, y - wp.y);
      if (dist < minDist) {
        minDist = dist;
        closestIndex = i;
      }
    }
    return { minDist, closestIndex };
  };

  // ==========================================
  // MAIN ANIMATION & PHYSICS GAME LOOP
  // ==========================================
  useEffect(() => {
    let lastTimestamp = performance.now();

    const gameLoop = (timestamp: number) => {
      const dt = Math.min((timestamp - lastTimestamp) / 1000, 0.05); // Cap max dt to 50ms
      lastTimestamp = timestamp;

      const canvas = canvasRef.current;
      if (!canvas || (typeof document !== "undefined" && document.hidden)) {
        animFrameRef.current = requestAnimationFrame(gameLoop);
        return;
      }
      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      const track = activeTrack;
      const player = playerPhysicsRef.current;
      const input = inputRef.current;
      const particles = particlesRef.current;
      const skidCanvas = skidCanvasRef.current;
      const skidCtx = skidCanvas?.getContext("2d");

      // ------------------------------------------
      // 1. UPDATE PLAYER PHYSICS
      // ------------------------------------------
      if (raceState === "racing" && !player.finished) {
        // Calculate Steering
        const steerDir = input.analogSteer !== 0 
          ? input.analogSteer 
          : (input.steerLeft ? -1 : 0) + (input.steerRight ? 1 : 0);

        const targetWheelAngle = steerDir * 0.42; // max ~24 degrees wheel turn
        player.wheelAngle += (targetWheelAngle - player.wheelAngle) * Math.min(dt * 14, 1);

        // Turn Rate scales inversely with speed (stability at high speeds, agile at low)
        const speedRatio = Math.abs(player.speed) / 22;
        const turnSensitivity = Math.max(0.6, 2.2 - speedRatio * 0.85);
        player.angle += player.wheelAngle * (player.speed >= 0 ? 1 : -1) * turnSensitivity * dt * 3.2;

        // Calculate Surface Friction & Road Off-Track Detection
        const { minDist } = getClosestWaypointDistance(player.x, player.y, track);
        const roadHalfWidth = 65; // average road boundary
        const isOnRoad = minDist <= roadHalfWidth;
        const isOnCurb = minDist > roadHalfWidth && minDist <= roadHalfWidth + 18;
        const surfaceDrag = isOnRoad ? 0.988 : isOnCurb ? 0.975 : 0.91; // Grass penalty

        // Rumble curb vibration
        if (isOnCurb && Math.abs(player.speed) > 5) {
          setScreenShake(prev => Math.max(prev, 1.5));
          if (Math.random() < 0.15) triggerHaptic(8);
        }

        // Acceleration & NOS Boost
        const maxCarSpeed = ((currentVehicle as any).topSpeed || 215) * 0.105; // world units
        let acceleration = 0;

        // NOS Boost Logic
        const isNosPressed = input.nos && player.nosFuel > 0;
        const wasNosActive = player.isNos;
        player.isNos = isNosPressed;
        if (isNosPressed) {
          if (!wasNosActive && performance.now() - lastNosSfxRef.current > 700) {
            lastNosSfxRef.current = performance.now();
            engineAudio.playNitrousBoost();
          }
          player.nosFuel = Math.max(0, player.nosFuel - dt * 28); // 3.5s total NOS
          acceleration += 24.0 * dt;
          setScreenShake(prev => Math.max(prev, 2.8));
          if (Math.random() < 0.3) triggerHaptic(12);
        } else {
          // Slow recharge when not in use
          player.nosFuel = Math.min(100, player.nosFuel + dt * 4.5);
        }

        if (input.gas) {
          acceleration += (isNosPressed ? 18.0 : 11.5) * dt;
        }

        if (input.brake) {
          if (player.speed > 0.5) {
            // Braking
            player.speed -= 16.0 * dt;
            if (player.speed < 0) player.speed = 0;
          } else {
            // Reverse Gear
            player.speed -= 6.0 * dt;
            if (player.speed < -maxCarSpeed * 0.35) player.speed = -maxCarSpeed * 0.35;
          }
        }

        // Handbrake / Drift Calculation
        const isDrifting = input.handbrake && Math.abs(player.speed) > 6;
        player.isDrifting = isDrifting;
        const lateralGrip = isDrifting ? 0.72 : (isOnRoad ? 0.93 : 0.78);

        // Apply Speed & Friction
        player.speed = (player.speed + acceleration) * surfaceDrag;
        if (Math.abs(player.speed) < 0.05) player.speed = 0;

        // Velocity components along car heading
        const forwardX = Math.cos(player.angle) * player.speed;
        const forwardY = Math.sin(player.angle) * player.speed;

        // Blend with previous lateral velocity for drift sliding inertia
        player.vx = player.vx * lateralGrip + forwardX * (1 - lateralGrip);
        player.vy = player.vy * lateralGrip + forwardY * (1 - lateralGrip);

        // Position Step
        player.x += player.vx;
        player.y += player.vy;

        // Calculate actual speed in MPH
        const actualVelocity = Math.hypot(player.vx, player.vy);
        player.speedMph = actualVelocity * 9.5;
        const calculatedRpm = Math.min(8500, 1000 + (player.speedMph % 45) * 160 + (isNosPressed ? 1200 : 0));
        const calculatedGear = Math.max(1, Math.min(6, Math.floor(player.speedMph / 36) + 1));

        // Engine Audio Pitch & Throttle Sync
        if (!isAudioMuted && engineAudio) {
          engineAudio.updateThrottle(input.gas || isNosPressed ? 0.85 : 0.15);
        }

        // Drift Score Accrual
        const velocityHeading = Math.atan2(player.vy, player.vx);
        let slipAngle = Math.abs(player.angle - velocityHeading);
        while (slipAngle > Math.PI) slipAngle -= Math.PI * 2;
        slipAngle = Math.abs(slipAngle);
        player.slipAngle = slipAngle;

        if (player.speedMph > 25 && (isDrifting || slipAngle > 0.32)) {
          const pts = Math.round(player.speedMph * slipAngle * 12 * dt);
          player.driftPoints += pts;
          setDriftScore(player.driftPoints);
          if (Math.random() < 0.25) {
            engineAudio.playTireSqueal();
          }
        }

        // ------------------------------------------
        // SPAWN VISUAL PARTICLES & SKID MARKS
        // ------------------------------------------
        const rearWheelDist = 18;
        const rearWheelOffset = 11;
        const cosAngle = Math.cos(player.angle);
        const sinAngle = Math.sin(player.angle);
        const cosNorm = Math.cos(player.angle + Math.PI / 2);
        const sinNorm = Math.sin(player.angle + Math.PI / 2);

        // Rear Left and Rear Right Wheel coordinates
        const rlX = player.x - cosAngle * rearWheelDist + cosNorm * rearWheelOffset;
        const rlY = player.y - sinAngle * rearWheelDist + sinNorm * rearWheelOffset;
        const rrX = player.x - cosAngle * rearWheelDist - cosNorm * rearWheelOffset;
        const rrY = player.y - sinAngle * rearWheelDist - sinNorm * rearWheelOffset;

        // Skid marks on drift or hard braking
        if (isDrifting || (input.brake && player.speedMph > 20) || slipAngle > 0.35) {
          if (skidCtx) {
            skidCtx.strokeStyle = "rgba(10, 10, 15, 0.4)";
            skidCtx.lineWidth = 4;
            skidCtx.lineCap = "round";
            skidCtx.beginPath();
            skidCtx.arc(rlX, rlY, 2, 0, Math.PI * 2);
            skidCtx.arc(rrX, rrY, 2, 0, Math.PI * 2);
            skidCtx.stroke();
          }

          // Tire Smoke billows
          if (Math.random() < 0.8) {
            particles.push({
              id: Math.random(),
              type: "smoke",
              x: rlX + (Math.random() - 0.5) * 4,
              y: rlY + (Math.random() - 0.5) * 4,
              vx: -player.vx * 0.2 + (Math.random() - 0.5) * 1.5,
              vy: -player.vy * 0.2 + (Math.random() - 0.5) * 1.5,
              radius: 5 + Math.random() * 4,
              maxRadius: 22 + Math.random() * 10,
              alpha: 0.65,
              decay: 0.025,
              color: "rgba(220, 225, 235, ",
              rotation: Math.random() * Math.PI
            });
          }
        }

        // Exhaust / NOS Jet Flames
        if (isNosPressed || (input.gas && Math.random() < 0.45)) {
          const exhaustX = player.x - cosAngle * 22;
          const exhaustY = player.y - sinAngle * 22;
          particles.push({
            id: Math.random(),
            type: "nos-flame",
            x: exhaustX,
            y: exhaustY,
            vx: -cosAngle * (isNosPressed ? 14 : 7) + (Math.random() - 0.5) * 2,
            vy: -sinAngle * (isNosPressed ? 14 : 7) + (Math.random() - 0.5) * 2,
            radius: isNosPressed ? 4.5 : 2.5,
            maxRadius: isNosPressed ? 11 : 6,
            alpha: 0.95,
            decay: 0.08,
            color: isNosPressed ? "rgba(0, 240, 255, " : "rgba(255, 120, 20, "
          });
        }

        // Rain Spray Particles
        if (weather === "rain" && player.speedMph > 20) {
          particles.push({
            id: Math.random(),
            type: "rain-splash",
            x: rlX + (Math.random() - 0.5) * 8,
            y: rlY + (Math.random() - 0.5) * 8,
            vx: -player.vx * 0.3 + (Math.random() - 0.5) * 2,
            vy: -player.vy * 0.3 + (Math.random() - 0.5) * 2,
            radius: 2,
            maxRadius: 6,
            alpha: 0.5,
            decay: 0.04,
            color: "rgba(180, 220, 255, "
          });
        }

        // ------------------------------------------
        // CHECKPOINT & LAP PROGRESSION
        // ------------------------------------------
        const nextWpIdx = (player.currentWaypoint + 1) % track.waypoints.length;
        const nextWp = track.waypoints[nextWpIdx];
        const distToNextWp = Math.hypot(player.x - nextWp.x, player.y - nextWp.y);

        if (distToNextWp < 110) {
          player.currentWaypoint = nextWpIdx;

          // Lap completed upon passing waypoint 0 from final waypoint
          if (nextWpIdx === 0) {
            const now = Date.now();
            const elapsedLapSeconds = (now - player.lapStartTime) / 1000;

            if (elapsedLapSeconds > 8.0) { // Anti-cheat minimum lap threshold
              setLastLapTimeSeconds(elapsedLapSeconds);

              // Create Ghost Recording from this lap
              const newGhost: GhostRecording = {
                trackId: track.id,
                driverName: playerProfile.username || "Player",
                carModel: currentVehicle.model,
                lapTimeSeconds: elapsedLapSeconds,
                recordedAt: new Date().toLocaleTimeString(),
                frames: [...currentTelemetryLapRef.current]
              };
              setLastLapGhost(newGhost);
              try {
                localStorage.setItem(`ff_ghost_last_${track.id}`, JSON.stringify(newGhost));
              } catch {}

              // Update Best Lap
              if (!bestLapTimeSeconds || elapsedLapSeconds < bestLapTimeSeconds) {
                setBestLapTimeSeconds(elapsedLapSeconds);
                setBestLapGhost(newGhost);
                try {
                  localStorage.setItem(`ff_ghost_best_${track.id}`, JSON.stringify(newGhost));
                } catch {}
              }

              // Check if entire race finished
              if (player.lap >= track.laps) {
                player.finished = true;
                player.finishTime = Date.now();
                setRaceState("finished");
                triggerHaptic([50, 100, 150]);
              } else {
                player.lap += 1;
                setCurrentLap(player.lap);
                player.lapStartTime = Date.now();
                currentTelemetryLapRef.current = [];
              }
            }
          }
        }

        // Record Telemetry Frame for Ghost playback
        const currentLapTime = Date.now() - player.lapStartTime;
        setLapTimeMs(currentLapTime);

        currentTelemetryLapRef.current.push({
          timeMs: currentLapTime,
          x: player.x,
          y: player.y,
          angle: player.angle,
          speedMph: player.speedMph,
          isDrifting: player.isDrifting,
          isNos: player.isNos,
          lap: player.lap
        });

        // Sync React HUD States periodically
        setPlayerSpeedMph(Math.round(player.speedMph));
        setPlayerRpm(Math.round(calculatedRpm));
        setPlayerGear(calculatedGear);
        setPlayerNosFuel(Math.round(player.nosFuel));
        setIsPlayerNosActive(player.isNos);
        setIsPlayerDrifting(player.isDrifting);

        if (onTelemetryUpdate) {
          onTelemetryUpdate({
            speedMph: player.speedMph,
            rpm: Math.round(calculatedRpm),
            gear: calculatedGear,
            isThrottle: Boolean(input.gas || isNosPressed),
            isBrake: Boolean(input.brake || isDrifting),
            isNos: Boolean(player.isNos),
            isRunning: raceState === "racing",
            slipAngle: player.slipAngle
          });
        }
      }

      // ------------------------------------------
      // 2. UPDATE AI BOTS
      // ------------------------------------------
      if (raceState === "racing") {
        aiBotsRef.current.forEach((bot, botIdx) => {
          if (bot.finished) return;

          const targetWp = track.waypoints[bot.targetWaypointIndex];
          if (!targetWp) return;

          // Target position with lateral offset for natural overtaking lines
          const wpAngle = Math.atan2(
            track.waypoints[(bot.targetWaypointIndex + 1) % track.waypoints.length].y - targetWp.y,
            track.waypoints[(bot.targetWaypointIndex + 1) % track.waypoints.length].x - targetWp.x
          );
          const targetX = targetWp.x + Math.cos(wpAngle + Math.PI / 2) * bot.offsetLateral;
          const targetY = targetWp.y + Math.sin(wpAngle + Math.PI / 2) * bot.offsetLateral;

          // Distance and desired angle to target waypoint
          const dx = targetX - bot.x;
          const dy = targetY - bot.y;
          const distToTarget = Math.hypot(dx, dy);
          const desiredAngle = Math.atan2(dy, dx);

          // Smooth steering towards waypoint
          let angleDiff = desiredAngle - bot.angle;
          while (angleDiff > Math.PI) angleDiff -= Math.PI * 2;
          while (angleDiff < -Math.PI) angleDiff += Math.PI * 2;

          bot.angle += Math.sign(angleDiff) * Math.min(Math.abs(angleDiff), dt * 3.8);
          bot.wheelAngle = Math.sign(angleDiff) * Math.min(Math.abs(angleDiff), 0.35);

          // Speed Regulation: Slow down before sharp corners, accelerate on straightaways
          const cornerSeverity = Math.abs(angleDiff);
          const idealSpeed = cornerSeverity > 0.8 
            ? (targetWp.targetSpeed || 110) * 0.055 
            : (bot.topSpeedMph * 0.10);

          if (bot.speed < idealSpeed) {
            bot.speed += bot.accelRate * 45 * dt;
          } else {
            bot.speed -= 18 * dt;
          }

          // Random NOS boost on long straights
          if (cornerSeverity < 0.25 && bot.nosDurationRemaining <= 0 && Math.random() < 0.015) {
            bot.nosDurationRemaining = 2.5; // 2.5s NOS burst
          }

          if (bot.nosDurationRemaining > 0) {
            bot.nosDurationRemaining -= dt;
            bot.speed += 8.0 * dt;
            bot.isNos = true;

            // Bot NOS exhaust sparks
            if (Math.random() < 0.4) {
              particles.push({
                id: Math.random(),
                type: "nos-flame",
                x: bot.x - Math.cos(bot.angle) * 20,
                y: bot.y - Math.sin(bot.angle) * 20,
                vx: -Math.cos(bot.angle) * 10,
                vy: -Math.sin(bot.angle) * 10,
                radius: 3.5,
                maxRadius: 9,
                alpha: 0.9,
                decay: 0.08,
                color: bot.underglow.startsWith("#") ? `${bot.underglow}bb` : "rgba(0, 240, 255, "
              });
            }
          } else {
            bot.isNos = false;
          }

          // Advance bot position
          bot.x += Math.cos(bot.angle) * bot.speed;
          bot.y += Math.sin(bot.angle) * bot.speed;
          bot.speedMph = bot.speed * 9.5;

          // Check if reached waypoint
          if (distToTarget < 90) {
            bot.targetWaypointIndex = (bot.targetWaypointIndex + 1) % track.waypoints.length;
            if (bot.targetWaypointIndex === 0) {
              bot.currentLap += 1;
              if (bot.currentLap > track.laps) {
                bot.finished = true;
                bot.finishTime = Date.now();
              }
            }
          }

          // Collision detection between player and AI Bot
          const pDist = Math.hypot(player.x - bot.x, player.y - bot.y);
          if (pDist < 26) {
            // Collision Impulse
            const pushAngle = Math.atan2(player.y - bot.y, player.x - bot.x);
            player.vx += Math.cos(pushAngle) * 4.5;
            player.vy += Math.sin(pushAngle) * 4.5;
            player.speed *= 0.85;

            bot.x -= Math.cos(pushAngle) * 3;
            bot.y -= Math.sin(pushAngle) * 3;

            setScreenShake(prev => Math.max(prev, 4.0));
            triggerHaptic([30, 40]);

            // Spawn collision metal sparks
            for (let i = 0; i < 7; i++) {
              particles.push({
                id: Math.random(),
                type: "spark",
                x: (player.x + bot.x) / 2,
                y: (player.y + bot.y) / 2,
                vx: (Math.random() - 0.5) * 9,
                vy: (Math.random() - 0.5) * 9,
                radius: 2,
                maxRadius: 4,
                alpha: 1,
                decay: 0.05,
                color: "rgba(255, 230, 80, "
              });
            }
          }
        });

        // Calculate Real-Time Race Rank (P1, P2, P3...)
        const allRacers = [
          {
            id: "player",
            score: player.lap * 10000 + player.currentWaypoint * 100 - Math.hypot(
              player.x - track.waypoints[player.currentWaypoint].x,
              player.y - track.waypoints[player.currentWaypoint].y
            )
          },
          ...aiBotsRef.current.map(b => ({
            id: b.id,
            score: b.currentLap * 10000 + b.targetWaypointIndex * 100 - Math.hypot(
              b.x - track.waypoints[b.targetWaypointIndex].x,
              b.y - track.waypoints[b.targetWaypointIndex].y
            )
          }))
        ];
        allRacers.sort((a, b) => b.score - a.score);
        const myRank = allRacers.findIndex(r => r.id === "player") + 1;
        setRaceRank(myRank > 0 ? myRank : 1);
      }

      // ------------------------------------------
      // 3. UPDATE GHOST PLAYBACK & DELTA TIME
      // ------------------------------------------
      if (isGhostActive && ghostPlaybackRef.current.activeGhost && raceState === "racing") {
        const ghost = ghostPlaybackRef.current.activeGhost;
        const currentLapTime = Date.now() - player.lapStartTime;

        // Find frame corresponding to current lap time
        const frames = ghost.frames;
        if (frames && frames.length > 1) {
          let low = 0;
          let high = frames.length - 1;
          let bestIdx = 0;

          while (low <= high) {
            const mid = Math.floor((low + high) / 2);
            if (frames[mid].timeMs <= currentLapTime) {
              bestIdx = mid;
              low = mid + 1;
            } else {
              high = mid - 1;
            }
          }

          const currentGhostFrame = frames[bestIdx];
          const nextGhostFrame = frames[Math.min(frames.length - 1, bestIdx + 1)];

          // Interpolation factor
          const frameSpan = (nextGhostFrame.timeMs - currentGhostFrame.timeMs) || 1;
          const factor = Math.max(0, Math.min(1, (currentLapTime - currentGhostFrame.timeMs) / frameSpan));

          const ghostX = currentGhostFrame.x + (nextGhostFrame.x - currentGhostFrame.x) * factor;
          const ghostY = currentGhostFrame.y + (nextGhostFrame.y - currentGhostFrame.y) * factor;
          const ghostAngle = currentGhostFrame.angle + (nextGhostFrame.angle - currentGhostFrame.angle) * factor;

          ghostPlaybackRef.current.interpolatedPos = {
            x: ghostX,
            y: ghostY,
            angle: ghostAngle,
            speedMph: currentGhostFrame.speedMph
          };

          // Calculate Delta: compare distance along track or waypoint index
          const playerDistToFinish = track.waypoints.length - player.currentWaypoint;
          const ghostDistToFinish = track.waypoints.length - (Math.floor(bestIdx / (frames.length / track.waypoints.length)) % track.waypoints.length);
          const estimatedDelta = (playerDistToFinish - ghostDistToFinish) * 0.12;
          setGhostDeltaSeconds(Number(estimatedDelta.toFixed(2)));
        }
      } else {
        ghostPlaybackRef.current.interpolatedPos = null;
      }

      // ------------------------------------------
      // 4. UPDATE VISUAL PARTICLES
      // ------------------------------------------
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.x += p.vx;
        p.y += p.vy;
        p.alpha -= p.decay;
        if (p.type === "smoke") {
          p.radius += (p.maxRadius - p.radius) * 0.06;
        }

        if (p.alpha <= 0) {
          particles.splice(i, 1);
        }
      }

      // Decay Screen Shake
      setScreenShake(prev => (prev > 0.05 ? prev * 0.88 : 0));

      // ------------------------------------------
      // 5. CANVAS RENDERING ENGINE (CAMERA FOLLOW)
      // ------------------------------------------
      const width = canvas.width;
      const height = canvas.height;

      // Dynamic Camera Position (Center on player with lead-ahead in travel direction)
      const leadFactor = 3.5;
      const targetCamX = player.x + Math.cos(player.angle) * player.speed * leadFactor;
      const targetCamY = player.y + Math.sin(player.angle) * player.speed * leadFactor;

      // Dynamic Speed Zoom: high speed pulls camera back slightly
      const speedZoom = Math.max(0.78, 1.0 - (player.speedMph / 240) * 0.22);

      ctx.save();
      ctx.clearRect(0, 0, width, height);

      // Apply Screen Shake
      const shakeX = (Math.random() - 0.5) * screenShake * 4;
      const shakeY = (Math.random() - 0.5) * screenShake * 4;

      // Camera Transformation Matrix
      ctx.translate(width / 2 + shakeX, height / 2 + shakeY);
      ctx.scale(speedZoom, speedZoom);
      ctx.translate(-targetCamX, -targetCamY);

      const timeNow = Date.now();

      // A. Draw Rich Theme-Specific Ground Designs (Mountain Grass, Speedway Turf, Urban Plaza)
      const camMinX = Math.floor((targetCamX - width * 1.1) / 140) * 140;
      const camMaxX = Math.ceil((targetCamX + width * 1.1) / 140) * 140;
      const camMinY = Math.floor((targetCamY - height * 1.1) / 140) * 140;
      const camMaxY = Math.ceil((targetCamY + height * 1.1) / 140) * 140;

      if (track.id === "akina-drift") {
        // Mountain Circuit: Lush alpine grass meadow landscape + topographic ridges
        ctx.fillStyle = "#0d2918";
        ctx.fillRect(targetCamX - width * 1.5, targetCamY - height * 1.5, width * 3, height * 3);

        for (let gx = camMinX; gx <= camMaxX; gx += 140) {
          for (let gy = camMinY; gy <= camMaxY; gy += 140) {
            const seed = Math.abs(Math.sin(gx * 0.017 + gy * 0.031) * 10000);
            const patchIdx = Math.floor(seed) % 4;
            ctx.fillStyle =
              patchIdx === 0
                ? "rgba(22, 101, 52, 0.42)"
                : patchIdx === 1
                ? "rgba(20, 83, 45, 0.36)"
                : patchIdx === 2
                ? "rgba(34, 139, 75, 0.28)"
                : "rgba(13, 59, 34, 0.32)";
            ctx.beginPath();
            ctx.ellipse(gx + 70, gy + 70, 68, 52, (seed % 3.14), 0, Math.PI * 2);
            ctx.fill();

            // Grass tufts & alpine wildflowers
            ctx.strokeStyle = "rgba(74, 222, 128, 0.35)";
            ctx.lineWidth = 1.4;
            for (let b = 0; b < 3; b++) {
              const bx = gx + ((seed * (b + 3)) % 110) + 15;
              const by = gy + ((seed * (b + 7)) % 110) + 15;
              ctx.beginPath();
              ctx.moveTo(bx, by);
              ctx.lineTo(bx - 3, by - 7);
              ctx.moveTo(bx, by);
              ctx.lineTo(bx + 3, by - 6);
              ctx.stroke();
            }

            if (Math.floor(seed) % 3 === 0) {
              ctx.fillStyle = Math.floor(seed) % 2 === 0 ? "rgba(250, 204, 21, 0.55)" : "rgba(196, 181, 253, 0.55)";
              ctx.beginPath();
              ctx.arc(gx + (seed % 90) + 25, gy + ((seed * 2) % 90) + 25, 2.2, 0, Math.PI * 2);
              ctx.fill();
            }
          }
        }

        // Gentle mountain contour rings
        ctx.strokeStyle = "rgba(16, 185, 129, 0.09)";
        ctx.lineWidth = 2;
        for (let r = 240; r <= 960; r += 240) {
          ctx.beginPath();
          ctx.ellipse(900, 900, r * 1.15, r * 0.8, 0.25, 0, Math.PI * 2);
          ctx.stroke();
        }
      } else if (track.id === "cyber-ring") {
        // Speedway: Mowed two-tone stadium turf strips & apron tarmac
        ctx.fillStyle = "#0b2419";
        ctx.fillRect(targetCamX - width * 1.5, targetCamY - height * 1.5, width * 3, height * 3);

        for (let gx = camMinX; gx <= camMaxX; gx += 140) {
          ctx.fillStyle = Math.floor(gx / 140) % 2 === 0 ? "rgba(16, 185, 129, 0.07)" : "rgba(6, 78, 59, 0.12)";
          ctx.fillRect(gx, targetCamY - height * 1.5, 140, height * 3);
        }
        // Subtle stadium yard markers
        ctx.strokeStyle = "rgba(56, 189, 248, 0.08)";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        for (let gy = camMinY; gy <= camMaxY; gy += 140) {
          ctx.moveTo(targetCamX - width * 1.5, gy);
          ctx.lineTo(targetCamX + width * 1.5, gy);
        }
        ctx.stroke();
      } else {
        // Clean Dark Grey Urban Ground
        ctx.fillStyle = "#1d222b";
        ctx.fillRect(targetCamX - width * 1.5, targetCamY - height * 1.5, width * 3, height * 3);
      }

      // Draw Starry Rim Sparkles on Outer Grounds (World-space ambient starlight sheen)
      for (let gx = camMinX; gx <= camMaxX; gx += 280) {
        for (let gy = camMinY; gy <= camMaxY; gy += 280) {
          const starSeed = Math.abs(Math.sin(gx * 0.11 + gy * 0.19) * 1000);
          const sx = gx + ((starSeed * 17) % 240) + 20;
          const sy = gy + ((starSeed * 29) % 240) + 20;
          const twinkle = 0.2 + 0.3 * Math.sin(timeNow * 0.002 + starSeed);
          ctx.fillStyle = `rgba(226, 232, 240, ${twinkle.toFixed(2)})`;
          ctx.beginPath();
          ctx.arc(sx, sy, 1.4, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Draw Trackside Overhead Stadium Floodlights (light beam anchored directly to bulb toward track road)
      track.waypoints.forEach((wp, idx) => {
        if (idx % 2 !== 0) return;
        const next = track.waypoints[(idx + 1) % track.waypoints.length];
        const segAng = Math.atan2(next.y - wp.y, next.x - wp.x);
        const sideSign = idx % 4 === 0 ? 1 : -1;
        const perp = segAng + (Math.PI / 2) * sideSign;
        const poleX = wp.x + Math.cos(perp) * 102;
        const poleY = wp.y + Math.sin(perp) * 102;
        const bulbX = poleX - Math.cos(perp) * 6;
        const bulbY = poleY - Math.sin(perp) * 6;
        const poolX = wp.x + Math.cos(perp) * 32;
        const poolY = wp.y + Math.sin(perp) * 32;

        // Warm floodlight radial pool anchored beneath the extended lamp arm
        const lightGrad = ctx.createRadialGradient(bulbX, bulbY, 4, poolX, poolY, 112);
        const tint =
          track.id === "akina-drift"
            ? "rgba(253, 224, 71, 0.14)"
            : track.id === "cyber-ring"
            ? "rgba(56, 189, 248, 0.16)"
            : "rgba(168, 85, 247, 0.15)";
        lightGrad.addColorStop(0, tint);
        lightGrad.addColorStop(0.55, tint);
        lightGrad.addColorStop(1, "rgba(0, 0, 0, 0)");
        ctx.fillStyle = lightGrad;
        ctx.beginPath();
        ctx.arc(poolX, poolY, 112, 0, Math.PI * 2);
        ctx.fill();

        // Stadium Lamp Mast, Overhanging Arm & Bulb
        ctx.strokeStyle = "#475569";
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(poleX, poleY);
        ctx.lineTo(bulbX, bulbY);
        ctx.stroke();

        ctx.fillStyle = "#475569";
        ctx.beginPath();
        ctx.arc(poleX, poleY, 4.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#fef08a";
        ctx.beginPath();
        ctx.arc(bulbX, bulbY, 3, 0, Math.PI * 2);
        ctx.fill();
      });

      // Trackside Cheering Fan Clusters + Wildlife (Grazing Deer, Soaring Birds & Fireflies)
      track.waypoints.forEach((wp, idx) => {
        const next = track.waypoints[(idx + 1) % track.waypoints.length];
        const segAng = Math.atan2(next.y - wp.y, next.x - wp.x);
        const sideSign = idx % 2 === 0 ? -1 : 1;
        const perp = segAng + (Math.PI / 2) * sideSign;

        // Cheering trackside crowd clusters along straightaways & hairpins
        if (idx % 3 === 0) {
          const cx = wp.x + Math.cos(perp) * 98;
          const cy = wp.y + Math.sin(perp) * 98;
          const palette = ["#38bdf8", "#f43f5e", "#facc15", "#e2e8f0", "#a855f7"];
          for (let f = -2; f <= 2; f++) {
            const fx = cx + Math.cos(segAng) * (f * 8);
            const fy = cy + Math.sin(segAng) * (f * 8) + Math.sin(timeNow * 0.008 + f + idx) * 1.8;
            ctx.fillStyle = palette[(idx + f + 5) % palette.length];
            ctx.beginPath();
            ctx.arc(fx, fy, 2.5, 0, Math.PI * 2);
            ctx.fill();
          }
        }

        // Wildlife: Grazing Alpine Deer (Mountain & Speedway outer meadows) + Fireflies
        if (track.id === "akina-drift" && idx % 4 === 1) {
          const dx = wp.x + Math.cos(perp) * 158;
          const dy = wp.y + Math.sin(perp) * 158;
          // Deer silhouette (body + head)
          ctx.save();
          ctx.translate(dx, dy);
          ctx.rotate(segAng + Math.sin(timeNow * 0.001 + idx) * 0.25);
          ctx.fillStyle = "#92572b";
          ctx.beginPath();
          ctx.ellipse(0, 0, 7, 3.5, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = "#b47342";
          ctx.beginPath();
          ctx.arc(6.5, -1, 2.4, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();

          // Meadow firefly cluster
          for (let ff = 0; ff < 3; ff++) {
            const fx = dx + Math.cos(timeNow * 0.0015 + ff * 2.1 + idx) * 26;
            const fy = dy + Math.sin(timeNow * 0.0018 + ff * 1.7 + idx) * 22;
            const glow = 0.4 + 0.5 * Math.sin(timeNow * 0.005 + ff + idx);
            ctx.fillStyle = `rgba(190, 242, 100, ${glow.toFixed(2)})`;
            ctx.beginPath();
            ctx.arc(fx, fy, 2, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      });

      // Draw Environmental Map Assets (Skyscrapers, Grandstands, Paddocks, Trees, Neon Signs)
      drawMapAssets(ctx, track.mapAssets, track, timeNow);

      // B. Draw Track Surface & Road Geometry
      const waypoints = track.waypoints;

      // Draw Outer Barrier / Guardrail Glow
      ctx.save();
      ctx.strokeStyle = track.barrierColor;
      ctx.shadowColor = track.barrierColor;
      ctx.shadowBlur = 12;
      ctx.lineWidth = 150;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.beginPath();
      ctx.moveTo(waypoints[0].x, waypoints[0].y);
      for (let i = 1; i < waypoints.length; i++) {
        ctx.lineTo(waypoints[i].x, waypoints[i].y);
      }
      ctx.closePath();
      ctx.stroke();
      ctx.restore();

      // Draw Striped Curbs / Rumble Strips (Red / White or Neon)
      ctx.strokeStyle = track.curbColorA;
      ctx.lineWidth = 142;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.stroke();

      // Draw Dark Asphalt Track Bed
      ctx.strokeStyle = track.roadColor;
      ctx.lineWidth = 128;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.stroke();

      // C. Draw Center Road Dashed Guideline
      ctx.save();
      ctx.strokeStyle = "rgba(255, 255, 255, 0.18)";
      ctx.lineWidth = 3;
      ctx.setLineDash([14, 20]);
      ctx.stroke();
      ctx.restore();

      // Draw Realistic Armco Metallic Guard Rails, Support Posts & Corner Tire Barriers
      drawGuardRails(ctx, track.waypoints, track);

      // D. Draw Checkered Start / Finish Line Gantry
      const startWp = waypoints[0];
      const nextWp = waypoints[1];
      const startAngle = Math.atan2(nextWp.y - startWp.y, nextWp.x - startWp.x);
      const perpAngle = startAngle + Math.PI / 2;
      const gantryWidth = 132;

      ctx.save();
      ctx.translate(startWp.x, startWp.y);
      ctx.rotate(perpAngle);

      // Checkered squares
      const checkerCols = 8;
      const checkerSquare = gantryWidth / checkerCols;
      for (let c = 0; c < checkerCols; c++) {
        const isWhite = c % 2 === 0;
        ctx.fillStyle = isWhite ? "#ffffff" : "#111111";
        ctx.fillRect(-gantryWidth / 2 + c * checkerSquare, -8, checkerSquare, 8);
        ctx.fillStyle = !isWhite ? "#ffffff" : "#111111";
        ctx.fillRect(-gantryWidth / 2 + c * checkerSquare, 0, checkerSquare, 8);
      }

      // Start line neon edge glow
      ctx.strokeStyle = "#00f0ff";
      ctx.lineWidth = 3;
      ctx.shadowColor = "#00f0ff";
      ctx.shadowBlur = 10;
      ctx.beginPath();
      ctx.moveTo(-gantryWidth / 2, -9);
      ctx.lineTo(gantryWidth / 2, -9);
      ctx.stroke();
      ctx.restore();

      // E. Draw Persistent Skidmarks Canvas Layer
      if (skidCanvas) {
        ctx.drawImage(skidCanvas, 0, 0);
      }

      // F. Render Visual Particles (Smoke, Sparks, NOS Jet)
      particles.forEach(p => {
        ctx.save();
        ctx.fillStyle = `${p.color}${Math.max(0, p.alpha)})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      });

      // G. Render Ghost Vehicle (if enabled & active)
      if (isGhostActive && ghostPlaybackRef.current.interpolatedPos) {
        const gPos = ghostPlaybackRef.current.interpolatedPos;
        ctx.save();
        ctx.translate(gPos.x, gPos.y);
        ctx.rotate(gPos.angle);

        // Ghost Holographic Aura & Pulse
        ctx.shadowColor = "#00f0ff";
        ctx.shadowBlur = 18;
        ctx.fillStyle = "rgba(0, 240, 255, 0.45)";
        ctx.strokeStyle = "rgba(168, 85, 247, 0.75)";
        ctx.lineWidth = 2;

        // Vehicle Chassis Outline
        ctx.beginPath();
        drawRoundRect(ctx, -24, -13, 48, 26, 6);
        ctx.fill();
        ctx.stroke();

        // Ghost Cabin / Scanlines
        ctx.fillStyle = "rgba(255, 255, 255, 0.35)";
        ctx.fillRect(-6, -8, 16, 16);

        // Ghost Label
        ctx.restore();
        ctx.save();
        ctx.fillStyle = "rgba(0, 240, 255, 0.9)";
        ctx.font = "bold 10px monospace";
        ctx.textAlign = "center";
        ctx.fillText(`👻 GHOST (${ghostSource.toUpperCase()})`, gPos.x, gPos.y - 24);
        ctx.restore();
      }

      // H. Render AI Rival Bots
      aiBotsRef.current.forEach(bot => {
        ctx.save();
        ctx.translate(bot.x, bot.y);
        ctx.rotate(bot.angle);

        // Bot Underglow
        ctx.save();
        ctx.shadowColor = bot.underglow;
        ctx.shadowBlur = 14;
        ctx.fillStyle = `${bot.underglow}55`;
        ctx.fillRect(-22, -12, 44, 24);
        ctx.restore();

        // Bot Headlights forward cone
        const hlGrad = ctx.createLinearGradient(16, 0, 140, 0);
        hlGrad.addColorStop(0, "rgba(255, 255, 255, 0.35)");
        hlGrad.addColorStop(1, "rgba(255, 255, 255, 0.0)");
        ctx.fillStyle = hlGrad;
        ctx.beginPath();
        ctx.moveTo(22, -8);
        ctx.lineTo(130, -32);
        ctx.lineTo(130, 32);
        ctx.lineTo(22, 8);
        ctx.closePath();
        ctx.fill();

        // Render Bot Vehicle using TopDownVehicleRender with distinct archetype, livery, aero, and headlights
        const botCpr = bot.cpr || 850;
        drawTopDownVehicle(ctx, {
          manufacturer: bot.manufacturer || "Kestrel Motorsport",
          model: bot.name || "AI GT",
          cosmetics: {
            paintColor: bot.color,
            underglow: bot.accentColor || "#00f0ff",
            spoiler: botCpr > 910 ? "Hyper TimeAttack" : botCpr > 850 ? "GT Wing" : "Ducktail",
            hood: botCpr > 900 ? "Vented Carbon" : "Stock Body",
            bodyDecals: botCpr > 880 ? "Kestrel Racing Stripes" : "None",
            headlights: "Electric Blue"
          }
        }, {
          x: bot.x,
          y: bot.y,
          angle: bot.angle,
          wheelAngle: bot.wheelAngle,
          isBraking: false,
          isNosActive: bot.isNos,
          headlightsOn: true,
          isAi: true,
          label: bot.driver,
          timeNow
        });
      });

      // I. Render Player Vehicle with Exact Physical Archetype, Custom Aero, Paint, Decals, Wheels, & Lights
      drawTopDownVehicle(ctx, currentVehicle, {
        x: player.x,
        y: player.y,
        angle: player.angle,
        wheelAngle: player.wheelAngle,
        isBraking: input.brake,
        isNosActive: player.isNos,
        headlightsOn: true,
        isAi: false,
        timeNow
      });

      // Render Overhead Radar & Telemetry Gantries Spanning the Circuit
      drawOverheadGantries(ctx, track.mapAssets, track, timeNow);

      // Overhead Soaring Wildlife Birds & Drifting Translucent Clouds
      for (let b = 0; b < 7; b++) {
        const bx = ((timeNow * 0.032 + b * 290) % 2100) - 100;
        const by = 260 + ((b * 185) % 1200) + Math.sin(timeNow * 0.002 + b) * 35;
        const flap = Math.sin(timeNow * 0.012 + b * 1.9) * 4;
        ctx.save();
        ctx.strokeStyle = "#e2e8f0";
        ctx.lineWidth = 1.7;
        ctx.beginPath();
        ctx.moveTo(bx - 7, by + flap);
        ctx.quadraticCurveTo(bx - 3, by - 3, bx, by);
        ctx.quadraticCurveTo(bx + 3, by - 3, bx + 7, by + flap);
        ctx.stroke();
        ctx.restore();
      }

      for (let c = 0; c < 5; c++) {
        const cx = ((timeNow * 0.014 + c * 460) % 2400) - 200;
        const cy = 220 + ((c * 310) % 1250);
        ctx.save();
        ctx.fillStyle = "rgba(186, 230, 253, 0.045)";
        ctx.beginPath();
        ctx.ellipse(cx, cy, 130, 52, 0.12, 0, Math.PI * 2);
        ctx.ellipse(cx + 65, cy - 18, 95, 42, -0.1, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Restore World Camera Matrix
      ctx.restore();

      // ------------------------------------------
      // 6. SCREEN-SPACE HUD & SPEED WARP LINES
      // ------------------------------------------
      if (player.speedMph > 140 || player.isNos) {
        // High-Speed Cyber Warp Lines
        ctx.save();
        ctx.strokeStyle = player.isNos ? "rgba(0, 240, 255, 0.35)" : "rgba(255, 255, 255, 0.25)";
        ctx.lineWidth = 1.5;
        for (let i = 0; i < 12; i++) {
          const edgeAngle = Math.random() * Math.PI * 2;
          const outerR = Math.max(width, height) * 0.7;
          const innerR = outerR * 0.75;
          const cx = width / 2;
          const cy = height / 2;
          ctx.beginPath();
          ctx.moveTo(cx + Math.cos(edgeAngle) * innerR, cy + Math.sin(edgeAngle) * innerR);
          ctx.lineTo(cx + Math.cos(edgeAngle) * outerR, cy + Math.sin(edgeAngle) * outerR);
          ctx.stroke();
        }
        ctx.restore();
      }

      // Next Animation Frame
      animFrameRef.current = requestAnimationFrame(gameLoop);
    };

    animFrameRef.current = requestAnimationFrame(gameLoop);
    return () => {
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
    };
  }, [activeTrack, raceState, currentVehicle, weather, isAudioMuted, isGhostActive, ghostSource, bestLapTimeSeconds]);

  // Handle Canvas Resize
  useEffect(() => {
    const handleResize = () => {
      if (canvasRef.current) {
        const parent = canvasRef.current.parentElement;
        if (parent) {
          canvasRef.current.width = parent.clientWidth;
          canvasRef.current.height = Math.max(480, Math.min(window.innerHeight * 0.72, 700));
        }
      }
    };
    handleResize();
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  return (
    <div className="space-y-4">
      
      {/* Top Header & Track Selector Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 bg-glass border border-white/10 rounded-2xl p-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-mono font-bold px-2 py-0.5 rounded bg-cyan-950 text-cyan-400 border border-cyan-500/40">
              TOP-DOWN GRAND PRIX
            </span>
            <span className="text-xs font-mono text-slate-400">
              PHYSICS & GHOST ENGINE V2
            </span>
          </div>
          <h2 className="text-lg md:text-xl font-black text-white tracking-wide mt-1 flex items-center gap-2">
            <Compass className="w-5 h-5 text-cyan-400" />
            {activeTrack.name}
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">{activeTrack.tagline}</p>
        </div>

        {/* Track Circuits Switcher & Controls */}
        <div className="flex items-center gap-2 flex-wrap">
          {/* Active Car Selector */}
          <div className="flex items-center gap-1.5 bg-black/60 border border-cyan-500/40 px-2.5 py-1.5 rounded-lg shadow-sm">
            <User className="w-3.5 h-3.5 text-cyan-400" />
            <select
              value={currentVehicle.id}
              onChange={(e) => {
                setSelectedVehicleId(e.target.value);
              }}
              className="bg-transparent text-[11px] text-cyan-300 font-mono font-bold focus:outline-none cursor-pointer max-w-[200px] truncate"
              title="Active Race Car"
            >
              {vehicles.map((v) => (
                <option key={v.id} value={v.id} className="bg-slate-900 text-white">
                  {v.manufacturer} {v.model} • {v.totalCPR} CPR
                </option>
              ))}
            </select>
          </div>

          {onReturnToLobby && (
            <button
              onClick={onReturnToLobby}
              className="px-3 py-1.5 rounded-lg bg-cyan-500/20 hover:bg-cyan-500/30 text-cyan-300 border border-cyan-500/40 font-mono text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer shadow-md shadow-cyan-950/40"
              title="Return to Race Type & Track Selection Lobby"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>RACE LOBBY</span>
            </button>
          )}

          {TRACK_CIRCUITS.map((trk, idx) => (
            <button
              key={trk.id}
              onClick={() => setSelectedTrackIndex(idx)}
              className={`px-3 py-1.5 rounded-lg font-mono text-xs font-bold transition-all border ${
                selectedTrackIndex === idx
                  ? "bg-cyan-500/20 border-cyan-400 text-cyan-300 shadow-[0_0_12px_rgba(0,240,255,0.3)]"
                  : "bg-black/40 border-white/10 text-slate-400 hover:text-white hover:border-white/20"
              }`}
            >
              {trk.name.split(" ")[0]}
            </button>
          ))}

          {/* Sound Toggle */}
          <button
            onClick={() => {
              const nextMuted = !isAudioMuted;
              setIsAudioMuted(nextMuted);
              updateAudioSettings({ sfxMuted: nextMuted });
              engineAudio.setMuted(nextMuted);
            }}
            className="p-2 rounded-lg bg-black/40 border border-white/10 text-slate-300 hover:text-white"
            title={isAudioMuted ? "Unmute Engine Audio" : "Mute Engine Audio"}
          >
            {isAudioMuted ? <VolumeX className="w-4 h-4 text-red-400" /> : <Volume2 className="w-4 h-4 text-emerald-400" />}
          </button>

          {/* Mobile Controls Toggle */}
          <button
            onClick={() => setIsMobileMode(!isMobileMode)}
            className={`p-2 rounded-lg border font-mono text-xs flex items-center gap-1.5 transition-all ${
              isMobileMode
                ? "bg-purple-950/60 border-purple-400 text-purple-300"
                : "bg-black/40 border-white/10 text-slate-400 hover:text-white"
            }`}
            title="Toggle Mobile Touch Controls Overlay"
          >
            <Smartphone className="w-4 h-4" />
            <span className="hidden sm:inline">TOUCH</span>
          </button>
        </div>
      </div>

      {/* Main Top-Down Canvas Viewport Container */}
      <div className="relative w-full rounded-2xl overflow-hidden border border-white/10 bg-[#050510] shadow-2xl select-none touch-none">
        
        {/* HTML5 Canvas */}
        <canvas
          ref={canvasRef}
          className="w-full block bg-[#050510]"
          style={{ height: "560px" }}
        />

        {/* ------------------------------------------ */}
        {/* OVERLAY: COUNTDOWN LIGHTS & GO BANNER     */}
        {/* ------------------------------------------ */}
        {raceState === "countdown" && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/50 backdrop-blur-xs pointer-events-none z-30">
            <div className="flex items-center gap-4 bg-black/80 px-8 py-5 rounded-2xl border border-white/20 shadow-2xl">
              <div className="flex gap-3">
                <div className={`w-8 h-8 rounded-full border-2 border-red-500/50 ${countdownNumber <= 3 && countdownNumber > 0 ? "bg-red-500 shadow-[0_0_16px_#ef4444]" : "bg-red-950/40"}`} />
                <div className={`w-8 h-8 rounded-full border-2 border-yellow-500/50 ${countdownNumber <= 2 && countdownNumber > 0 ? "bg-yellow-400 shadow-[0_0_16px_#eab308]" : "bg-yellow-950/40"}`} />
                <div className={`w-8 h-8 rounded-full border-2 border-emerald-500/50 ${countdownNumber === 0 ? "bg-emerald-400 shadow-[0_0_20px_#10b981]" : "bg-emerald-950/40"}`} />
              </div>
              <span className="text-4xl font-black font-mono text-white tracking-widest">
                {countdownNumber > 0 ? countdownNumber : "GO!"}
              </span>
            </div>
            <p className="text-xs font-mono text-cyan-400 mt-3 animate-pulse">
              USE TOUCH PEDALS OR WASD / ARROW KEYS
            </p>
          </div>
        )}

        {/* ------------------------------------------ */}
        {/* OVERLAY: RACE FINISHED PODIUM MODAL       */}
        {/* ------------------------------------------ */}
        {raceState === "finished" && (
          <div className="absolute inset-0 flex items-center justify-center bg-black/80 backdrop-blur-sm z-30 p-4">
            <div className="bg-[#0b0d18] border border-cyan-500/40 rounded-2xl p-6 max-w-md w-full shadow-[0_0_40px_rgba(0,240,255,0.25)] text-center space-y-4">
              <div className="w-14 h-14 mx-auto rounded-full bg-cyan-950 border border-cyan-400 flex items-center justify-center">
                <Trophy className="w-7 h-7 text-yellow-400 animate-bounce" />
              </div>

              <div>
                <span className="text-[10px] font-mono text-cyan-400 uppercase tracking-widest">GRAND PRIX FINISH</span>
                <h3 className="text-2xl font-black text-white">
                  {raceRank === 1 ? "VICTORY! 1ST PLACE" : `RACE COMPLETE: P${raceRank}`}
                </h3>
                <p className="text-xs text-slate-400 mt-1">
                  Best Lap: <strong className="text-cyan-300 font-mono">{bestLapTimeSeconds ? `${bestLapTimeSeconds.toFixed(3)}s` : "--"}</strong> • Drift Score: <strong className="text-yellow-400 font-mono">{driftScore} pts</strong>
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs font-mono bg-black/50 p-3 rounded-xl border border-white/5">
                <div>
                  <span className="text-slate-400 block text-[10px]">XP EARNED</span>
                  <span className="text-emerald-400 font-bold text-sm">+{raceRank === 1 ? "1,200" : "600"} XP</span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px]">CREDIT PURSE</span>
                  <span className="text-yellow-400 font-bold text-sm">+{raceRank === 1 ? "4,500" : "2,000"} CR</span>
                </div>
              </div>

              <div className="flex gap-2">
                <button
                  onClick={resetRace}
                  className="flex-1 py-2.5 rounded-xl bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white font-mono font-bold text-xs flex items-center justify-center gap-1.5 shadow-lg shadow-cyan-500/20 active:scale-95"
                >
                  <RotateCcw className="w-4 h-4" /> RACE AGAIN
                </button>
                <button
                  onClick={() => {
                    setSelectedTrackIndex((selectedTrackIndex + 1) % TRACK_CIRCUITS.length);
                  }}
                  className="flex-1 py-2.5 rounded-xl bg-purple-900/60 hover:bg-purple-800/80 border border-purple-500/30 text-purple-200 font-mono font-bold text-xs flex items-center justify-center gap-1.5 active:scale-95"
                >
                  NEXT TRACK <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ------------------------------------------ */}
        {/* OVERLAY: TOP HUD BAR (RANK, LAP, TIMERS)  */}
        {/* ------------------------------------------ */}
        <div className="absolute top-3 left-3 right-3 flex items-center justify-between pointer-events-none z-20">
          
          {/* Left: Position Rank & Lap Count */}
          <div className="flex items-center gap-2">
            <div className="bg-black/80 backdrop-blur-md border border-cyan-500/40 px-3 py-1.5 rounded-xl flex items-center gap-2">
              <span className="text-[10px] text-slate-400 font-mono">POS</span>
              <span className="text-base font-black text-cyan-400 font-mono">
                P{raceRank}<span className="text-xs text-slate-500 font-normal">/5</span>
              </span>
            </div>

            <div className="bg-black/80 backdrop-blur-md border border-white/10 px-3 py-1.5 rounded-xl flex items-center gap-2 font-mono">
              <span className="text-[10px] text-slate-400">LAP</span>
              <span className="text-sm font-bold text-white">
                {currentLap} / {activeTrack.laps}
              </span>
            </div>
          </div>

          {/* Center: Live Drift Points Banner (Active when drifting) */}
          {isPlayerDrifting && (
            <div className="bg-gradient-to-r from-amber-600/90 to-red-600/90 border border-amber-400 px-4 py-1 rounded-full text-white font-mono text-xs font-black shadow-[0_0_16px_rgba(245,158,11,0.6)] animate-pulse">
              DRIFT +{driftScore} PTS
            </div>
          )}

          {/* Right: Ghost Mode Delta Readout & Lap Time */}
          <div className="flex items-center gap-2">
            {/* Ghost Delta Badge */}
            {isGhostActive && ghostPlaybackRef.current.activeGhost && (
              <div className={`px-2.5 py-1 rounded-xl font-mono text-xs font-bold border backdrop-blur-md flex items-center gap-1 ${
                ghostDeltaSeconds !== null && ghostDeltaSeconds <= 0
                  ? "bg-emerald-950/80 border-emerald-500 text-emerald-300"
                  : "bg-red-950/80 border-red-500 text-red-300"
              }`}>
                <span>👻</span>
                <span>
                  {ghostDeltaSeconds !== null 
                    ? (ghostDeltaSeconds <= 0 ? `${ghostDeltaSeconds.toFixed(2)}s` : `+${ghostDeltaSeconds.toFixed(2)}s`)
                    : "--"}
                </span>
              </div>
            )}

            {/* Current Lap Timer */}
            <div className="bg-black/80 backdrop-blur-md border border-white/10 px-3 py-1.5 rounded-xl font-mono text-right">
              <span className="text-[9px] text-slate-400 block">TIME</span>
              <span className="text-xs font-bold text-white">
                {(lapTimeMs / 1000).toFixed(2)}s
              </span>
            </div>
          </div>
        </div>

        {/* ------------------------------------------ */}
        {/* OVERLAY: BOTTOM SPEEDOMETER & NOS GAUGE    */}
        {/* ------------------------------------------ */}
        <div className="absolute bottom-3 left-1/2 -translate-x-1/2 pointer-events-none z-20 hidden sm:flex items-center gap-4 bg-black/80 backdrop-blur-md border border-white/10 px-5 py-2.5 rounded-2xl shadow-xl">
          {/* Speed Digital Readout */}
          <div className="text-center font-mono">
            <span className="text-2xl font-black text-cyan-400 block leading-none">
              {playerSpeedMph}
            </span>
            <span className="text-[9px] text-slate-400 font-bold">MPH</span>
          </div>

          <div className="h-8 w-[1px] bg-white/10" />

          {/* Gear & RPM */}
          <div className="text-center font-mono">
            <span className="text-sm font-bold text-white block leading-none">
              GEAR {playerGear}
            </span>
            <span className="text-[9px] text-emerald-400">
              {playerRpm} RPM
            </span>
          </div>

          <div className="h-8 w-[1px] bg-white/10" />

          {/* NOS Fuel Gauge */}
          <div className="w-24 font-mono">
            <div className="flex justify-between text-[9px] text-slate-400 mb-1">
              <span>NOS</span>
              <span className={playerNosFuel > 25 ? "text-cyan-400 font-bold" : "text-red-400 font-bold"}>
                {playerNosFuel}%
              </span>
            </div>
            <div className="h-2 w-full bg-slate-800 rounded-full overflow-hidden border border-white/10">
              <div 
                className="h-full bg-gradient-to-r from-cyan-500 to-blue-500 transition-all"
                style={{ width: `${playerNosFuel}%` }}
              />
            </div>
          </div>
        </div>

        {/* ---------------------------------------------------- */}
        {/* OVERLAY: MOBILE TOUCH CONTROLS (TACTILE CIRCLE + 3 BUTTONS) */}
        {/* ---------------------------------------------------- */}
        {isMobileMode && (
          <div 
            className="absolute inset-0 pointer-events-auto z-20 flex justify-between items-end p-3 sm:p-5 select-none touch-none"
            style={{ opacity: controlOpacity / 100 }}
          >
            {/* LEFT HAND ZONE: TACTILE CIRCLE MOVEMENT CONTROLLER */}
            <div className="flex flex-col items-center gap-1.5">
              <div
                ref={stickBaseRef}
                onTouchStart={handleStickStart}
                onTouchMove={handleStickMove}
                onTouchEnd={handleStickEnd}
                onTouchCancel={handleStickEnd}
                onMouseDown={handleStickStart}
                onMouseMove={(e) => { if (stickPos.active) handleStickMove(e); }}
                onMouseUp={handleStickEnd}
                onMouseLeave={handleStickEnd}
                className={`relative w-28 h-28 sm:w-32 sm:h-32 rounded-full border-2 flex items-center justify-center cursor-pointer select-none transition-colors backdrop-blur-md shadow-2xl ${
                  stickPos.active 
                    ? "border-cyan-400 bg-cyan-950/70 shadow-[0_0_25px_rgba(0,240,255,0.4)]" 
                    : "border-cyan-500/40 bg-black/70 shadow-[0_0_15px_rgba(0,240,255,0.15)]"
                }`}
                title="Tactile Steering Circle"
              >
                {/* Direction Guides */}
                <span className="absolute top-1 text-[9px] font-mono text-cyan-400/50 pointer-events-none">▲</span>
                <span className="absolute bottom-1 text-[9px] font-mono text-cyan-400/50 pointer-events-none">▼</span>
                <span className="absolute left-1.5 text-[9px] font-mono text-cyan-400/50 pointer-events-none">◀</span>
                <span className="absolute right-1.5 text-[9px] font-mono text-cyan-400/50 pointer-events-none">▶</span>
                
                {/* Inner Reference Ring */}
                <div className="w-14 h-14 rounded-full border border-dashed border-cyan-500/20 pointer-events-none" />

                {/* Tactile Movable Knob (Center Circle) */}
                <div
                  className={`absolute w-12 h-12 rounded-full border-2 transition-transform duration-75 flex items-center justify-center pointer-events-none shadow-xl ${
                    stickPos.active
                      ? "border-cyan-300 bg-gradient-to-tr from-cyan-500 to-blue-500 shadow-[0_0_18px_rgba(0,240,255,0.9)] scale-105"
                      : "border-cyan-400/60 bg-gradient-to-tr from-cyan-900 to-slate-900 shadow-md"
                  }`}
                  style={{
                    transform: `translate(${stickPos.x}px, ${stickPos.y}px)`
                  }}
                >
                  <div className="w-3.5 h-3.5 rounded-full bg-cyan-300 shadow-sm" />
                </div>
              </div>
              <span className="text-[9px] font-mono font-bold text-cyan-400 uppercase tracking-widest">
                STEER CIRCLE
              </span>
            </div>

            {/* RIGHT HAND ZONE: THREE PROMINENT TACTILE PEDALS (NITROUS, BRAKE, GAS) */}
            <div className="flex items-end gap-2.5 sm:gap-3">
              
              {/* 1. NITROUS BUTTON (NOS) */}
              <div className="flex flex-col items-center gap-1">
                <button
                  onTouchStart={(e) => {
                    e.preventDefault();
                    inputRef.current.nos = true;
                    triggerHaptic([15, 20]);
                  }}
                  onTouchEnd={(e) => {
                    e.preventDefault();
                    inputRef.current.nos = false;
                  }}
                  onMouseDown={() => { inputRef.current.nos = true; }}
                  onMouseUp={() => { inputRef.current.nos = false; }}
                  className={`w-14 h-14 sm:w-16 sm:h-16 rounded-2xl border-2 flex flex-col items-center justify-center text-xs font-mono font-black shadow-xl backdrop-blur-md active:scale-95 transition-all cursor-pointer ${
                    isPlayerNosActive || inputRef.current.nos
                      ? "bg-gradient-to-tr from-cyan-400 to-blue-500 border-white text-black shadow-[0_0_22px_rgba(0,240,255,0.8)] scale-105"
                      : "bg-gradient-to-tr from-cyan-950/90 to-blue-900/90 border-cyan-400 text-cyan-200 hover:border-cyan-300 shadow-cyan-500/20"
                  }`}
                  title="NITROUS (NOS Boost)"
                >
                  <Zap className="w-6 h-6 text-cyan-300 fill-cyan-400" />
                  <span className="text-[8px] font-mono tracking-widest font-black">NITROUS</span>
                </button>
                <span className="text-[8px] font-mono text-cyan-400 font-bold">NOS</span>
              </div>

              {/* 2. BRAKE / REVERSE PEDAL */}
              <div className="flex flex-col items-center gap-1">
                <button
                  onTouchStart={(e) => {
                    e.preventDefault();
                    inputRef.current.brake = true;
                    triggerHaptic(12);
                  }}
                  onTouchEnd={(e) => {
                    e.preventDefault();
                    inputRef.current.brake = false;
                  }}
                  onMouseDown={() => { inputRef.current.brake = true; }}
                  onMouseUp={() => { inputRef.current.brake = false; }}
                  className="w-14 h-22 sm:w-16 sm:h-24 rounded-2xl bg-red-950/80 active:bg-red-600/80 border-2 border-red-500/60 active:border-red-400 text-red-200 flex flex-col items-center justify-between py-2 font-mono font-black text-xs shadow-xl backdrop-blur-md active:scale-95 transition-all cursor-pointer"
                  title="Brake / Reverse Pedal"
                >
                  <span className="text-[9px] text-red-300">🛑 BRAKE</span>
                  <div className="w-8 h-1 bg-red-500/50 rounded-full" />
                  <span className="text-[8px] text-red-400 font-bold">REV ▼</span>
                </button>
                <span className="text-[8px] font-mono text-red-400 font-bold">PEDAL</span>
              </div>

              {/* 3. GAS / ACCELERATOR PEDAL */}
              <div className="flex flex-col items-center gap-1">
                <button
                  onTouchStart={(e) => {
                    e.preventDefault();
                    inputRef.current.gas = true;
                    triggerHaptic(8);
                  }}
                  onTouchEnd={(e) => {
                    e.preventDefault();
                    inputRef.current.gas = false;
                  }}
                  onMouseDown={() => { inputRef.current.gas = true; }}
                  onMouseUp={() => { inputRef.current.gas = false; }}
                  className="w-16 h-26 sm:w-18 sm:h-28 rounded-2xl bg-emerald-950/85 active:bg-emerald-600/85 border-2 border-emerald-400/80 active:border-emerald-300 text-emerald-200 flex flex-col items-center justify-between py-2.5 font-mono font-black text-sm shadow-xl backdrop-blur-md active:scale-95 transition-all cursor-pointer"
                  title="Gas / Accelerate Pedal"
                >
                  <span className="text-[9px] text-emerald-300">⚡ GAS</span>
                  <div className="space-y-1">
                    <div className="w-10 h-1 bg-emerald-400/40 rounded-full" />
                    <div className="w-10 h-1 bg-emerald-400/60 rounded-full" />
                  </div>
                  <span className="text-[10px] text-emerald-400 font-black">GO ▲</span>
                </button>
                <span className="text-[8px] font-mono text-emerald-400 font-bold">PEDAL</span>
              </div>

            </div>
          </div>
        )}

      </div>

      {/* ------------------------------------------ */}
      {/* GHOST FOLLOWING MODE & SETTINGS DASHBOARD  */}
      {/* ------------------------------------------ */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        
        {/* Ghost Telemetry & Mode Controller */}
        <div className="bg-glass rounded-xl p-4 border border-cyan-500/20 font-mono space-y-3">
          <div className="flex items-center justify-between border-b border-white/10 pb-2">
            <h3 className="text-xs font-bold text-cyan-400 tracking-wider flex items-center gap-1.5 uppercase">
              <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
              GHOST FOLLOWING MODE
            </h3>
            
            {/* Ghost Toggle Switch */}
            <button
              onClick={() => setIsGhostActive(!isGhostActive)}
              className={`px-2.5 py-0.5 rounded text-[10px] font-bold border transition-all ${
                isGhostActive 
                  ? "bg-cyan-950 border-cyan-400 text-cyan-300 shadow-[0_0_8px_rgba(0,240,255,0.4)]"
                  : "bg-slate-900 border-white/10 text-slate-500"
              }`}
            >
              {isGhostActive ? "GHOST ON" : "GHOST OFF"}
            </button>
          </div>

          <p className="text-[11px] text-slate-400 leading-relaxed font-sans">
            A spectral holographic projection of your previous best laps races against you in real time to train optimal apex lines and braking points.
          </p>

          <div className="flex gap-2">
            <button
              onClick={() => setGhostSource("best")}
              className={`flex-1 py-1.5 rounded-lg text-xs font-bold border transition-all ${
                ghostSource === "best"
                  ? "bg-cyan-500/20 border-cyan-400 text-cyan-300"
                  : "bg-black/30 border-white/5 text-slate-400 hover:text-white"
              }`}
            >
              BEST LAP GHOST
            </button>

            <button
              onClick={() => setGhostSource("last")}
              className={`flex-1 py-1.5 rounded-lg text-xs font-bold border transition-all ${
                ghostSource === "last"
                  ? "bg-purple-500/20 border-purple-400 text-purple-300"
                  : "bg-black/30 border-white/5 text-slate-400 hover:text-white"
              }`}
            >
              LAST RACE GHOST
            </button>
          </div>

          {/* Ghost Status Card */}
          <div className="bg-black/40 border border-white/5 p-2.5 rounded-lg text-[10px] space-y-1">
            <div className="flex justify-between">
              <span className="text-slate-400">RECORDED LAP RECORD:</span>
              <span className="text-yellow-400 font-bold">
                {bestLapGhost ? `${bestLapGhost.lapTimeSeconds.toFixed(3)}s` : "No Record Yet"}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">TELEMETRY FRAMES:</span>
              <span className="text-cyan-300">
                {bestLapGhost ? `${bestLapGhost.frames.length} data points` : "0"}
              </span>
            </div>
          </div>
        </div>

        {/* AI Competitors Roster Card */}
        <div className="bg-glass rounded-xl p-4 border border-purple-500/20 font-mono space-y-3">
          <div className="flex items-center justify-between border-b border-white/10 pb-2">
            <h3 className="text-xs font-bold text-purple-400 tracking-wider flex items-center gap-1.5 uppercase">
              <Bot className="w-3.5 h-3.5 text-purple-400" />
              RIVAL AI BOTS ON TRACK
            </h3>
            <span className="text-[10px] text-purple-300">4 RIVALS</span>
          </div>

          <div className="space-y-1.5 text-xs">
            <div className="bg-black/40 border border-white/5 p-2 rounded-lg flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-red-500 shadow-[0_0_6px_#ef4444]" />
                <span className="text-white font-bold text-[11px]">Kaelen Voss (AI)</span>
              </div>
              <span className="text-[10px] text-slate-400">Kestrel 667 GT2 • Aggressive</span>
            </div>

            <div className="bg-black/40 border border-white/5 p-2 rounded-lg flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-purple-500 shadow-[0_0_6px_#a855f7]" />
                <span className="text-white font-bold text-[11px]">Nyx Silver (AI)</span>
              </div>
              <span className="text-[10px] text-slate-400">Echelon • Precision</span>
            </div>

            <div className="bg-black/40 border border-white/5 p-2 rounded-lg flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-cyan-500 shadow-[0_0_6px_#00f0ff]" />
                <span className="text-white font-bold text-[11px]">Drakon-01 (Synth AI)</span>
              </div>
              <span className="text-[10px] text-slate-400">Caliber Reaper • High HP</span>
            </div>

            <div className="bg-black/40 border border-white/5 p-2 rounded-lg flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-pink-500 shadow-[0_0_6px_#ec4899]" />
                <span className="text-white font-bold text-[11px]">Renjiro Takahashi (AI)</span>
              </div>
              <span className="text-[10px] text-slate-400">Tetsuo • Drift Specialist</span>
            </div>
          </div>
        </div>

        {/* Driving Effects & Controls Config */}
        <div className="bg-glass rounded-xl p-4 border border-emerald-500/20 font-mono space-y-3">
          <div className="flex items-center justify-between border-b border-white/10 pb-2">
            <h3 className="text-xs font-bold text-emerald-400 tracking-wider flex items-center gap-1.5 uppercase">
              <Sliders className="w-3.5 h-3.5 text-emerald-400" />
              EFFECTS & TOUCH CONFIG
            </h3>
            <span className="text-[10px] text-slate-400">SETTINGS</span>
          </div>

          <div className="space-y-2 text-xs">
            {/* Weather Mode Toggle */}
            <div className="flex items-center justify-between">
              <span className="text-slate-400 text-[11px]">WEATHER:</span>
              <div className="flex gap-1">
                {(["night", "rain", "fog"] as const).map(w => (
                  <button
                    key={w}
                    onClick={() => setWeather(w)}
                    className={`px-2 py-0.5 rounded text-[10px] uppercase font-bold border ${
                      weather === w 
                        ? "bg-emerald-950 border-emerald-400 text-emerald-300"
                        : "bg-black/30 border-white/5 text-slate-400"
                    }`}
                  >
                    {w}
                  </button>
                ))}
              </div>
            </div>

            {/* Mobile Controls Opacity */}
            <div className="flex items-center justify-between">
              <span className="text-slate-400 text-[11px]">TOUCH OPACITY:</span>
              <div className="flex gap-1">
                {[50, 75, 95].map(op => (
                  <button
                    key={op}
                    onClick={() => setControlOpacity(op)}
                    className={`px-2 py-0.5 rounded text-[10px] font-bold border ${
                      controlOpacity === op
                        ? "bg-cyan-950 border-cyan-400 text-cyan-300"
                        : "bg-black/30 border-white/5 text-slate-400"
                    }`}
                  >
                    {op}%
                  </button>
                ))}
              </div>
            </div>

            {/* Keyboard Desktop Legend */}
            <div className="bg-black/40 border border-white/5 p-2 rounded-lg text-[10px] text-slate-400 space-y-0.5">
              <span className="text-white font-bold block mb-1">KEYBOARD SHORTCUTS:</span>
              <div>• <strong>W / UP</strong>: Throttle • <strong>S / DOWN</strong>: Brake/Rev</div>
              <div>• <strong>A / LEFT & D / RIGHT</strong>: Steer</div>
              <div>• <strong>SPACE</strong>: Handbrake Drift • <strong>SHIFT</strong>: NOS</div>
              <div>• <strong>R</strong>: Reset Race Car</div>
            </div>
          </div>
        </div>

      </div>

    </div>
  );
}
