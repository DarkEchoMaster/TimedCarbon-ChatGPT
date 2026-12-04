/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Vehicle3DThumbnail Component
 * Displays cached Three.js 3D vehicle studio snapshots rendered through a single
 * pooled offscreen WebGLRenderer so card grids display real 3D geometry without
 * hitting browser WebGL context limits.
 */

import React, { useEffect, useState } from "react";
import { Car } from "lucide-react";
import { Vehicle, VehicleCosmetics, VehicleParts } from "../../types";
import {
  buildVehicleThumbnailKey,
  getCachedVehicleThumbnail,
  requestVehicleThumbnailAsync
} from "./Thumbnail3DRenderer";

interface Vehicle3DThumbnailProps {
  vehicle: Omit<Partial<Vehicle>, "cosmetics" | "parts"> & {
    cosmetics?: Partial<VehicleCosmetics>;
    parts?: Partial<VehicleParts>;
  };
  width?: number;
  height?: number;
  className?: string;
}

export default function Vehicle3DThumbnail({
  vehicle,
  width = 340,
  height = 190,
  className = "w-full h-full"
}: Vehicle3DThumbnailProps) {
  const c = vehicle.cosmetics;
  const thumbKey = buildVehicleThumbnailKey(vehicle, width, height);

  const [src, setSrc] = useState<string>(
    () => getCachedVehicleThumbnail(vehicle, width, height) || ""
  );

  useEffect(() => {
    const immediate = getCachedVehicleThumbnail(vehicle, width, height);
    if (immediate) {
      setSrc(immediate);
      return;
    }
    let active = true;
    const cancel = requestVehicleThumbnailAsync(vehicle, width, height, (url) => {
      if (active && url) setSrc(url);
    });
    return () => {
      active = false;
      cancel();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [thumbKey, width, height]);

  const glowColor =
    c?.underglow && c.underglow !== "off" && c.underglow !== "rainbow"
      ? c.underglow
      : c?.paintColor || "#00f0ff";

  if (!src) {
    return (
      <div className={`flex flex-col items-center justify-center bg-slate-950/70 rounded-lg border border-white/10 ${className}`}>
        <Car className="w-6 h-6 text-cyan-400" />
        <span className="text-[9px] font-mono text-slate-400 mt-1">
          {vehicle.manufacturer} {vehicle.model}
        </span>
      </div>
    );
  }

  return (
    <div className={`relative flex items-center justify-center overflow-hidden select-none ${className}`}>
      <div
        className="absolute bottom-2 left-1/2 -translate-x-1/2 w-3/4 h-3 rounded-full blur-md opacity-40 pointer-events-none"
        style={{ backgroundColor: glowColor }}
      />
      <img
        src={src}
        alt={`${vehicle.manufacturer || ""} ${vehicle.model || "3D Vehicle"}`}
        className="relative z-10 w-full h-full object-contain pointer-events-none"
        draggable={false}
      />
    </div>
  );
}
