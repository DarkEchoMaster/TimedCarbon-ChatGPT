/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from "react";
import { getCachedPartThumbnail, requestPartThumbnailAsync } from "./Thumbnail3DRenderer";
import { Box } from "lucide-react";

interface Part3DThumbnailProps {
  category: string;
  variant?: string;
  accentColor?: string;
  tier?: string;
  width?: number;
  height?: number;
  className?: string;
}

const Part3DThumbnail = React.memo(function Part3DThumbnail({
  category,
  variant,
  accentColor,
  tier,
  width = 128,
  height = 92,
  className = "w-14 h-10"
}: Part3DThumbnailProps) {
  const [src, setSrc] = useState<string>(
    () => getCachedPartThumbnail({ category, variant, accentColor, tier }, width, height) || ""
  );

  useEffect(() => {
    const immediate = getCachedPartThumbnail({ category, variant, accentColor, tier }, width, height);
    if (immediate) {
      setSrc(immediate);
      return;
    }
    let active = true;
    const cancel = requestPartThumbnailAsync(
      { category, variant, accentColor, tier },
      width,
      height,
      (url) => {
        if (active && url) setSrc(url);
      }
    );
    return () => {
      active = false;
      cancel();
    };
  }, [category, variant, accentColor, tier, width, height]);

  if (!src) {
    return (
      <div className={`flex items-center justify-center bg-slate-900/80 rounded-lg border border-white/10 ${className}`}>
        <Box className="w-4 h-4 text-cyan-400/70" />
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={variant || category}
      className={`object-contain drop-shadow-[0_4px_10px_rgba(0,240,255,0.28)] select-none pointer-events-none ${className}`}
      draggable={false}
    />
  );
});

export default Part3DThumbnail;
