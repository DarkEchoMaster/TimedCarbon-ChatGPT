import React from "react";
import {
  RACER_CHARACTERS,
  RacerCharacter,
  getRacerById,
  getRacerByName,
  getSpriteCoordinates,
  MASTER_SPRITE_SHEET_URL,
  SPRITE_SHEET_WIDTH,
  SPRITE_SHEET_HEIGHT
} from "../data/racerAvatars";

export interface RacerAvatarProps {
  racerId?: number | string;
  racerName?: string;
  racer?: RacerCharacter;
  src?: string;
  size?: "xs" | "sm" | "md" | "lg" | "xl" | "2xl";
  showBadge?: boolean;
  showGlow?: boolean;
  className?: string;
  onClick?: () => void;
  title?: string;
}

const SIZE_MAP = {
  xs: "w-6 h-6 text-[8px]",
  sm: "w-8 h-8 text-[9px]",
  md: "w-11 h-11 text-[10px]",
  lg: "w-16 h-16 text-xs",
  xl: "w-24 h-24 text-sm",
  "2xl": "w-32 h-32 text-base"
};

export const RacerAvatar: React.FC<RacerAvatarProps> = ({
  racerId,
  racerName,
  racer,
  src,
  size = "md",
  showBadge = false,
  showGlow = false,
  className = "",
  onClick,
  title
}) => {
  // Resolve racer metadata
  let targetRacer: RacerCharacter | undefined = racer;
  if (!targetRacer && racerId !== undefined) {
    targetRacer = getRacerById(racerId);
  } else if (!targetRacer && racerName) {
    targetRacer = getRacerByName(racerName);
  } else if (!targetRacer && src) {
    // Check if src contains racer number or name
    const matchNumber = src.match(/(\d{2})_([a-zA-Z]+)/);
    if (matchNumber) {
      targetRacer = getRacerById(parseInt(matchNumber[1], 10));
    } else {
      // Deterministic fallback based on string hash
      const hash = src.split("").reduce((acc, char) => acc + char.charCodeAt(0), 0);
      const index = (hash % RACER_CHARACTERS.length);
      targetRacer = RACER_CHARACTERS[index];
    }
  }

  // Default fallback if still unresolved
  if (!targetRacer) {
    targetRacer = RACER_CHARACTERS[0];
  }

  const sizeClass = SIZE_MAP[size] || SIZE_MAP.md;
  const coords = getSpriteCoordinates(targetRacer);

  return (
    <div
      onClick={onClick}
      title={title || `#${targetRacer.code} ${targetRacer.name} (${targetRacer.archetype})`}
      className={`relative inline-flex items-center justify-center shrink-0 rounded-xl overflow-hidden select-none transition-transform duration-200 bg-[#050811] ${sizeClass} ${
        onClick ? "cursor-pointer hover:scale-105 active:scale-95" : ""
      } ${className}`}
      style={{
        boxShadow: showGlow
          ? `0 0 15px ${targetRacer.color}60, inset 0 0 10px ${targetRacer.color}30`
          : undefined,
        border: `2px solid ${targetRacer.color}80`
      }}
    >
      {/* Precision SVG Sprite Slice from Master 10x5 50-Portrait Sprite Sheet */}
      <svg
        viewBox={`${coords.x} ${coords.y} ${coords.w} ${coords.h}`}
        className="w-full h-full block select-none pointer-events-none"
        preserveAspectRatio="xMidYMin slice"
        xmlns="http://www.w3.org/2000/svg"
        // @ts-ignore
        xmlnsXlink="http://www.w3.org/1999/xlink"
      >
        <image
          href={MASTER_SPRITE_SHEET_URL}
          // @ts-ignore
          xlinkHref={MASTER_SPRITE_SHEET_URL}
          width={SPRITE_SHEET_WIDTH}
          height={SPRITE_SHEET_HEIGHT}
        />
      </svg>

      {/* Number badge (optional) */}
      {showBadge && (
        <div
          className="absolute bottom-0 right-0 z-20 px-1 py-0.5 rounded-tl font-mono font-black text-[7px] leading-none text-black uppercase"
          style={{ backgroundColor: targetRacer.color }}
        >
          {targetRacer.code}
        </div>
      )}
    </div>
  );
};

export default RacerAvatar;
