import React from "react";

export function SpoilerAssetIcon({ type, className = "w-10 h-7" }: { type: string; className?: string }) {
  const t = type.toLowerCase();
  if (t.includes("gt wing") || t.includes("timeattack")) {
    return (
      <svg className={className} viewBox="0 0 40 28" fill="none">
        {/* Double swan-neck stanchions */}
        <path d="M12 24 L14 10 L16 8" stroke="#00f0ff" strokeWidth="1.5" strokeLinecap="round" />
        <path d="M26 24 L24 10 L22 8" stroke="#00f0ff" strokeWidth="1.5" strokeLinecap="round" />
        {/* Aerofoil blade */}
        <path d="M4 8 Q20 5 36 8 L35 11 Q20 8 5 11 Z" fill="#38bdf8" />
        {/* Carbon endplates */}
        <path d="M3 5 L6 5 L4 14 L1 14 Z" fill="#0284c7" />
        <path d="M34 5 L37 5 L39 14 L36 14 Z" fill="#0284c7" />
      </svg>
    );
  }
  if (t.includes("ducktail")) {
    return (
      <svg className={className} viewBox="0 0 40 28" fill="none">
        <path d="M8 20 Q18 20 28 20 L36 10 L32 9 L24 18 Q16 18 8 18 Z" fill="#a855f7" />
        <path d="M24 18 L36 10" stroke="#c084fc" strokeWidth="1.5" />
      </svg>
    );
  }
  if (t.includes("whaletail") || t.includes("blade")) {
    return (
      <svg className={className} viewBox="0 0 40 28" fill="none">
        <path d="M6 14 Q20 10 34 14 L32 17 Q20 13 8 17 Z" fill="#eab308" />
        <rect x="10" y="15" width="20" height="2" fill="#713f12" />
        <path d="M16 18 L16 23 M24 18 L24 23" stroke="#facc15" strokeWidth="1.5" />
      </svg>
    );
  }
  if (t.includes("none") || t.includes("stock")) {
    return (
      <svg className={className} viewBox="0 0 40 28" fill="none">
        <path d="M10 20 L30 20" stroke="#64748b" strokeWidth="2" strokeDasharray="3 3" />
        <circle cx="20" cy="20" r="3" fill="#475569" />
      </svg>
    );
  }
  // Default active aero
  return (
    <svg className={className} viewBox="0 0 40 28" fill="none">
      <path d="M8 12 Q20 7 32 12" stroke="#38bdf8" strokeWidth="2.5" strokeLinecap="round" />
      <path d="M14 14 L14 22 M26 14 L26 22" stroke="#0284c7" strokeWidth="1.5" />
    </svg>
  );
}

export function RimAssetIcon({ style, spokeColor = "#38bdf8", className = "w-9 h-9" }: { style: string; spokeColor?: string; className?: string }) {
  const s = style.toLowerCase();
  if (s.includes("te37") || s.includes("6-spoke")) {
    return (
      <svg className={className} viewBox="0 0 36 36">
        <circle cx="18" cy="18" r="16" stroke="#475569" strokeWidth="2.5" fill="#090d16" />
        <circle cx="18" cy="18" r="4.5" fill="#1e293b" stroke="#cbd5e1" strokeWidth="1" />
        {/* 6 Concave Volk TE37 spokes */}
        {[0, 60, 120, 180, 240, 300].map((deg) => (
          <line
            key={deg}
            x1="18"
            y1="18"
            x2={18 + 12 * Math.cos((deg * Math.PI) / 180)}
            y2={18 + 12 * Math.sin((deg * Math.PI) / 180)}
            stroke={spokeColor}
            strokeWidth="3.2"
            strokeLinecap="round"
          />
        ))}
      </svg>
    );
  }
  if (s.includes("mesh") || s.includes("bbs")) {
    return (
      <svg className={className} viewBox="0 0 36 36">
        <circle cx="18" cy="18" r="16" stroke="#f59e0b" strokeWidth="2" fill="#090d16" />
        <circle cx="18" cy="18" r="3.5" fill="#1e293b" />
        {/* BBS Mesh criss-cross spokes */}
        {[0, 36, 72, 108, 144, 180, 216, 252, 288, 324].map((deg) => (
          <g key={deg}>
            <line
              x1="18"
              y1="18"
              x2={18 + 13 * Math.cos((deg * Math.PI) / 180)}
              y2={18 + 13 * Math.sin((deg * Math.PI) / 180)}
              stroke="#fbbf24"
              strokeWidth="1.2"
            />
            <line
              x1={18 + 7 * Math.cos(((deg + 18) * Math.PI) / 180)}
              y1={18 + 7 * Math.sin(((deg + 18) * Math.PI) / 180)}
              x2={18 + 14 * Math.cos((deg * Math.PI) / 180)}
              y2={18 + 14 * Math.sin((deg * Math.PI) / 180)}
              stroke="#f59e0b"
              strokeWidth="1"
            />
          </g>
        ))}
      </svg>
    );
  }
  if (s.includes("aerodisc") || s.includes("turbofan")) {
    return (
      <svg className={className} viewBox="0 0 36 36">
        <circle cx="18" cy="18" r="16" stroke="#00f0ff" strokeWidth="1.5" fill="#0f172a" />
        <circle cx="18" cy="18" r="12" fill="#1e293b" stroke="#334155" strokeWidth="1" />
        <circle cx="18" cy="18" r="4" fill="#00f0ff" />
        {/* Turbofan directional cooling vents */}
        {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
          <path
            key={deg}
            d={`M${18 + 6 * Math.cos((deg * Math.PI) / 180)} ${18 + 6 * Math.sin((deg * Math.PI) / 180)} L${18 + 12 * Math.cos(((deg + 15) * Math.PI) / 180)} ${18 + 12 * Math.sin(((deg + 15) * Math.PI) / 180)}`}
            stroke="#38bdf8"
            strokeWidth="1.5"
          />
        ))}
      </svg>
    );
  }
  // Standard 5-Spoke / Star
  return (
    <svg className={className} viewBox="0 0 36 36">
      <circle cx="18" cy="18" r="16" stroke="#64748b" strokeWidth="2.5" fill="#090d16" />
      <circle cx="18" cy="18" r="4" fill="#334155" />
      {[0, 72, 144, 216, 288].map((deg) => (
        <line
          key={deg}
          x1="18"
          y1="18"
          x2={18 + 13 * Math.cos((deg * Math.PI) / 180)}
          y2={18 + 13 * Math.sin((deg * Math.PI) / 180)}
          stroke={spokeColor}
          strokeWidth="3"
          strokeLinecap="round"
        />
      ))}
    </svg>
  );
}

export function HoodAssetIcon({ style, className = "w-10 h-7" }: { style: string; className?: string }) {
  const s = style.toLowerCase();
  if (s.includes("vented") || s.includes("carbon")) {
    return (
      <svg className={className} viewBox="0 0 40 24" fill="none">
        <path d="M4 18 L12 4 L28 4 L36 18 Z" fill="#1e293b" stroke="#00f0ff" strokeWidth="1" />
        <line x1="16" y1="8" x2="24" y2="8" stroke="#38bdf8" strokeWidth="1.5" strokeLinecap="round" />
        <line x1="15" y1="12" x2="25" y2="12" stroke="#38bdf8" strokeWidth="1.5" strokeLinecap="round" />
        <line x1="14" y1="15" x2="26" y2="15" stroke="#38bdf8" strokeWidth="1.5" strokeLinecap="round" />
      </svg>
    );
  }
  if (s.includes("scoop") || s.includes("double")) {
    return (
      <svg className={className} viewBox="0 0 40 24" fill="none">
        <path d="M4 18 L12 4 L28 4 L36 18 Z" fill="#1e293b" stroke="#f59e0b" strokeWidth="1" />
        {/* Twin raised ram-air velocity scoops */}
        <path d="M14 14 L14 8 L18 8 L18 14" stroke="#f59e0b" strokeWidth="1.5" fill="#78350f" />
        <path d="M22 14 L22 8 L26 8 L26 14" stroke="#f59e0b" strokeWidth="1.5" fill="#78350f" />
      </svg>
    );
  }
  if (s.includes("glass") || s.includes("window")) {
    return (
      <svg className={className} viewBox="0 0 40 24" fill="none">
        <path d="M4 18 L12 4 L28 4 L36 18 Z" fill="#0f172a" stroke="#38bdf8" strokeWidth="1" />
        <rect x="14" y="6" width="12" height="11" rx="2" fill="rgba(56, 189, 248, 0.4)" stroke="#38bdf8" strokeWidth="1" />
        <rect x="17" y="8" width="6" height="7" rx="1" fill="#ef4444" />
      </svg>
    );
  }
  // Stock smooth hood
  return (
    <svg className={className} viewBox="0 0 40 24" fill="none">
      <path d="M4 18 L12 4 L28 4 L36 18 Z" fill="#1e293b" stroke="#475569" strokeWidth="1.2" />
      <path d="M20 4 L20 18" stroke="#334155" strokeWidth="1" strokeDasharray="2 2" />
    </svg>
  );
}

export function ExhaustAssetIcon({ style, className = "w-10 h-7" }: { style: string; className?: string }) {
  const s = style.toLowerCase();
  if (s.includes("titanium") || s.includes("flame")) {
    return (
      <svg className={className} viewBox="0 0 40 24" fill="none">
        {/* Titanium cannon tip with burnt purple/blue lip */}
        <rect x="6" y="8" width="18" height="8" rx="2" fill="#475569" stroke="#38bdf8" strokeWidth="1" />
        <rect x="20" y="8" width="4" height="8" fill="#a855f7" />
        {/* Flame blast */}
        <path d="M24 12 Q32 6 38 12 Q32 18 24 12" fill="url(#flameGrad)" />
        <defs>
          <linearGradient id="flameGrad" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#00f0ff" />
            <stop offset="50%" stopColor="#f59e0b" />
            <stop offset="100%" stopColor="#ef4444" stopOpacity="0" />
          </linearGradient>
        </defs>
      </svg>
    );
  }
  if (s.includes("quad") || s.includes("center")) {
    return (
      <svg className={className} viewBox="0 0 40 24" fill="none">
        <circle cx="10" cy="12" r="3.5" fill="#1e293b" stroke="#38bdf8" strokeWidth="1.2" />
        <circle cx="17" cy="12" r="3.5" fill="#1e293b" stroke="#38bdf8" strokeWidth="1.2" />
        <circle cx="24" cy="12" r="3.5" fill="#1e293b" stroke="#38bdf8" strokeWidth="1.2" />
        <circle cx="31" cy="12" r="3.5" fill="#1e293b" stroke="#38bdf8" strokeWidth="1.2" />
      </svg>
    );
  }
  if (s.includes("side")) {
    return (
      <svg className={className} viewBox="0 0 40 24" fill="none">
        <path d="M6 14 L28 14 L34 10" stroke="#cbd5e1" strokeWidth="3" strokeLinecap="round" />
        <circle cx="34" cy="10" r="2" fill="#f59e0b" />
      </svg>
    );
  }
  // Dual chrome
  return (
    <svg className={className} viewBox="0 0 40 24" fill="none">
      <circle cx="14" cy="12" r="4" fill="#0f172a" stroke="#cbd5e1" strokeWidth="1.5" />
      <circle cx="26" cy="12" r="4" fill="#0f172a" stroke="#cbd5e1" strokeWidth="1.5" />
    </svg>
  );
}

export function SplitterAssetIcon({ style, className = "w-10 h-7" }: { style: string; className?: string }) {
  const s = style.toLowerCase();
  if (s.includes("canard") || s.includes("dive")) {
    return (
      <svg className={className} viewBox="0 0 40 24" fill="none">
        <path d="M4 16 L36 16" stroke="#38bdf8" strokeWidth="2.5" strokeLinecap="round" />
        {/* Dual carbon dive canards */}
        <path d="M26 12 L34 8 L32 12 Z" fill="#0284c7" />
        <path d="M24 16 L32 13 L30 16 Z" fill="#0284c7" />
      </svg>
    );
  }
  if (s.includes("splitter") || s.includes("carbon")) {
    return (
      <svg className={className} viewBox="0 0 40 24" fill="none">
        <path d="M4 17 L36 17" stroke="#00f0ff" strokeWidth="3" strokeLinecap="round" />
        {/* Support tie rods */}
        <line x1="16" y1="8" x2="16" y2="16" stroke="#cbd5e1" strokeWidth="1" />
        <line x1="24" y1="8" x2="24" y2="16" stroke="#cbd5e1" strokeWidth="1" />
      </svg>
    );
  }
  // Standard bumper
  return (
    <svg className={className} viewBox="0 0 40 24" fill="none">
      <path d="M6 16 L34 16" stroke="#475569" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

export function RearDiffuserAssetIcon({ style, className = "w-10 h-7" }: { style: string; className?: string }) {
  const s = style.toLowerCase();
  if (s.includes("led") || s.includes("rain")) {
    return (
      <svg className={className} viewBox="0 0 40 24" fill="none">
        <rect x="6" y="14" width="28" height="6" rx="1.5" fill="#0f172a" stroke="#ef4444" strokeWidth="1.2" />
        {/* Aerodynamic strakes */}
        <line x1="12" y1="14" x2="12" y2="20" stroke="#ef4444" strokeWidth="1.5" />
        <line x1="28" y1="14" x2="28" y2="20" stroke="#ef4444" strokeWidth="1.5" />
        {/* Center F1 pulsing rain light */}
        <rect x="18" y="15" width="4" height="4" rx="0.5" fill="#ef4444" className="animate-pulse" />
      </svg>
    );
  }
  if (s.includes("carbon") || s.includes("gt")) {
    return (
      <svg className={className} viewBox="0 0 40 24" fill="none">
        <path d="M4 12 L36 12 L33 21 L7 21 Z" fill="#0f172a" stroke="#00f0ff" strokeWidth="1.2" />
        {/* Quad carbon aero strakes */}
        <line x1="11" y1="13" x2="11" y2="20" stroke="#00f0ff" strokeWidth="1.5" />
        <line x1="17" y1="13" x2="17" y2="20" stroke="#00f0ff" strokeWidth="1.5" />
        <line x1="23" y1="13" x2="23" y2="20" stroke="#00f0ff" strokeWidth="1.5" />
        <line x1="29" y1="13" x2="29" y2="20" stroke="#00f0ff" strokeWidth="1.5" />
      </svg>
    );
  }
  if (s.includes("cannon") || s.includes("exhaust")) {
    return (
      <svg className={className} viewBox="0 0 40 24" fill="none">
        {/* Dual angled titanium cannon exhausts with blue flame */}
        <rect x="8" y="10" width="8" height="8" rx="4" fill="#0284c7" stroke="#38bdf8" strokeWidth="1.5" />
        <rect x="24" y="10" width="8" height="8" rx="4" fill="#0284c7" stroke="#38bdf8" strokeWidth="1.5" />
        <circle cx="12" cy="14" r="2.5" fill="#f59e0b" />
        <circle cx="28" cy="14" r="2.5" fill="#f59e0b" />
      </svg>
    );
  }
  return (
    <svg className={className} viewBox="0 0 40 24" fill="none">
      <rect x="8" y="14" width="24" height="5" rx="1" fill="#1e293b" stroke="#475569" strokeWidth="1" />
    </svg>
  );
}

export function SideSkirtAssetIcon({ style, className = "w-12 h-6" }: { style: string; className?: string }) {
  const s = style.toLowerCase();
  if (s.includes("blade") || s.includes("carbon")) {
    return (
      <svg className={className} viewBox="0 0 48 20" fill="none">
        <path d="M4 14 L40 14 L44 9 L42 9 L38 13 L4 13 Z" fill="#00f0ff" stroke="#38bdf8" strokeWidth="1" />
        <line x1="4" y1="13.5" x2="44" y2="13.5" stroke="#ffffff" strokeWidth="0.8" opacity="0.6" />
      </svg>
    );
  }
  if (s.includes("winglet") || s.includes("aero")) {
    return (
      <svg className={className} viewBox="0 0 48 20" fill="none">
        <path d="M4 15 L44 15" stroke="#a855f7" strokeWidth="2.5" strokeLinecap="round" />
        {/* Front and rear aero winglets */}
        <path d="M5 15 L3 8 L7 10 Z" fill="#c084fc" />
        <path d="M43 15 L45 8 L41 10 Z" fill="#c084fc" />
      </svg>
    );
  }
  return (
    <svg className={className} viewBox="0 0 48 20" fill="none">
      <line x1="6" y1="14" x2="42" y2="14" stroke="#475569" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

export function TireStencilAssetIcon({ style, className = "w-10 h-10" }: { style: string; className?: string }) {
  const s = style.toLowerCase();
  let text = "P-ZERO";
  let textColor = "#f8fafc";
  let rimColor = "#475569";
  if (s.includes("white")) {
    text = "KESTREL";
    textColor = "#ffffff";
    rimColor = "#00f0ff";
  } else if (s.includes("gold")) {
    text = "ATTACK";
    textColor = "#facc15";
    rimColor = "#eab308";
  } else if (s.includes("red")) {
    text = "COMP";
    textColor = "#ef4444";
    rimColor = "#f43f5e";
  } else if (s.includes("yellow") || s.includes("hoosier")) {
    text = "HOOSIER";
    textColor = "#fde047";
    rimColor = "#f59e0b";
  } else if (s.includes("cyan") || s.includes("cyber")) {
    text = "CYBER";
    textColor = "#38bdf8";
    rimColor = "#06b6d4";
  }

  return (
    <svg className={className} viewBox="0 0 40 40" fill="none">
      {/* Outer sidewall */}
      <circle cx="20" cy="20" r="18" fill="#090d16" stroke="#1e293b" strokeWidth="3" />
      {/* Rim bead */}
      <circle cx="20" cy="20" r="11" fill="#111827" stroke={rimColor} strokeWidth="1.5" />
      {/* Stencil text along curve */}
      <path id={`curve-${s.slice(0, 4)}`} d="M 9 20 A 11 11 0 0 1 31 20" fill="none" />
      <text fill={textColor} fontSize="3.5" fontWeight="bold" fontFamily="monospace">
        <textPath href={`#curve-${s.slice(0, 4)}`} startOffset="50%" textAnchor="middle">
          {text}
        </textPath>
      </text>
    </svg>
  );
}

export function PaintFinishAssetIcon({ finish, baseColor = "#ef4444", className = "w-10 h-7" }: { finish: string; baseColor?: string; className?: string }) {
  const f = finish.toLowerCase();
  if (f === "metallic") {
    return (
      <svg className={className} viewBox="0 0 40 28" fill="none">
        <defs>
          <linearGradient id={`metal-${baseColor.replace('#', '')}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.8" />
            <stop offset="30%" stopColor={baseColor} />
            <stop offset="70%" stopColor="#000000" stopOpacity="0.7" />
            <stop offset="100%" stopColor="#ffffff" stopOpacity="0.5" />
          </linearGradient>
        </defs>
        <rect x="2" y="2" width="36" height="24" rx="6" fill={`url(#metal-${baseColor.replace('#', '')})`} stroke="#ffffff" strokeWidth="0.8" strokeOpacity="0.4" />
        <circle cx="12" cy="8" r="1.5" fill="#ffffff" />
      </svg>
    );
  }
  if (f === "carbon") {
    return (
      <svg className={className} viewBox="0 0 40 28" fill="none">
        <rect x="2" y="2" width="36" height="24" rx="6" fill="#111827" stroke="#334155" strokeWidth="1" />
        {/* Carbon fiber diagonal weave lines */}
        {[6, 12, 18, 24, 30, 36].map((x) => (
          <line key={x} x1={x} y1="3" x2={x - 4} y2="25" stroke="#374151" strokeWidth="1.2" />
        ))}
        {[6, 12, 18, 24, 30, 36].map((x) => (
          <line key={`b-${x}`} x1={x} y1="25" x2={x - 4} y2="3" stroke="#1f2937" strokeWidth="1.2" />
        ))}
      </svg>
    );
  }
  if (f === "chrome") {
    return (
      <svg className={className} viewBox="0 0 40 28" fill="none">
        <defs>
          <linearGradient id="chrome-grad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#e2e8f0" />
            <stop offset="48%" stopColor="#ffffff" />
            <stop offset="50%" stopColor="#0284c7" />
            <stop offset="55%" stopColor="#0f172a" />
            <stop offset="100%" stopColor="#94a3b8" />
          </linearGradient>
        </defs>
        <rect x="2" y="2" width="36" height="24" rx="6" fill="url(#chrome-grad)" stroke="#ffffff" strokeWidth="1" />
      </svg>
    );
  }
  if (f === "chameleon") {
    return (
      <svg className={className} viewBox="0 0 40 28" fill="none">
        <defs>
          <linearGradient id="cham-grad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#a855f7" />
            <stop offset="50%" stopColor="#06b6d4" />
            <stop offset="100%" stopColor="#10b981" />
          </linearGradient>
        </defs>
        <rect x="2" y="2" width="36" height="24" rx="6" fill="url(#cham-grad)" stroke="#ffffff" strokeWidth="0.8" strokeOpacity="0.4" />
      </svg>
    );
  }
  if (f === "matte") {
    return (
      <svg className={className} viewBox="0 0 40 28" fill="none">
        <rect x="2" y="2" width="36" height="24" rx="6" fill={baseColor} filter="brightness(0.7)" stroke="#475569" strokeWidth="1" />
      </svg>
    );
  }
  // Pearlescent
  return (
    <svg className={className} viewBox="0 0 40 28" fill="none">
      <defs>
        <linearGradient id="pearl-grad" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={baseColor} />
          <stop offset="60%" stopColor="#f472b6" />
          <stop offset="100%" stopColor="#38bdf8" />
        </linearGradient>
      </defs>
      <rect x="2" y="2" width="36" height="24" rx="6" fill="url(#pearl-grad)" stroke="#ffffff" strokeWidth="0.8" strokeOpacity="0.5" />
    </svg>
  );
}

export function DecalLiveryAssetIcon({ decal, className = "w-12 h-7" }: { decal: string; className?: string }) {
  const d = decal.toLowerCase();
  if (d.includes("stripe")) {
    return (
      <svg className={className} viewBox="0 0 48 24" fill="none">
        <rect x="2" y="2" width="44" height="20" rx="4" fill="#0f172a" stroke="#334155" strokeWidth="1" />
        {/* Dual central racing stripes */}
        <line x1="20" y1="2" x2="20" y2="22" stroke="#ffffff" strokeWidth="2.5" />
        <line x1="25" y1="2" x2="25" y2="22" stroke="#ffffff" strokeWidth="2.5" />
      </svg>
    );
  }
  if (d.includes("tribal") || d.includes("cyber")) {
    return (
      <svg className={className} viewBox="0 0 48 24" fill="none">
        <rect x="2" y="2" width="44" height="20" rx="4" fill="#0f172a" stroke="#334155" strokeWidth="1" />
        {/* Cyber tribal sharp vectors */}
        <path d="M6 18 L16 8 L24 14 L34 6 L30 18 L18 12 Z" fill="#00f0ff" fillOpacity="0.8" />
        <path d="M26 18 L36 8 L42 16 Z" fill="#ec4899" fillOpacity="0.8" />
      </svg>
    );
  }
  if (d.includes("splatter") || d.includes("drift")) {
    return (
      <svg className={className} viewBox="0 0 48 24" fill="none">
        <rect x="2" y="2" width="44" height="20" rx="4" fill="#0f172a" stroke="#334155" strokeWidth="1" />
        <circle cx="14" cy="11" r="4" fill="#f59e0b" />
        <circle cx="20" cy="15" r="2.5" fill="#f59e0b" />
        <circle cx="28" cy="8" r="3" fill="#ef4444" />
        <circle cx="34" cy="14" r="5" fill="#ef4444" />
        <circle cx="40" cy="9" r="1.5" fill="#f59e0b" />
      </svg>
    );
  }
  if (d.includes("carbon") || d.includes("hood")) {
    return (
      <svg className={className} viewBox="0 0 48 24" fill="none">
        <rect x="2" y="2" width="44" height="20" rx="4" fill="#0f172a" stroke="#334155" strokeWidth="1" />
        {/* Center carbon hood trapezoid */}
        <polygon points="12,2 36,2 32,22 16,22" fill="#1e293b" stroke="#475569" strokeWidth="1" />
        <line x1="24" y1="2" x2="24" y2="22" stroke="#00f0ff" strokeWidth="1" />
      </svg>
    );
  }
  return (
    <svg className={className} viewBox="0 0 48 24" fill="none">
      <rect x="2" y="2" width="44" height="20" rx="4" fill="#0f172a" stroke="#334155" strokeWidth="1" />
      <line x1="16" y1="12" x2="32" y2="12" stroke="#64748b" strokeWidth="1.5" strokeDasharray="3 3" />
    </svg>
  );
}

export function UnderglowAssetIcon({ color, className = "w-12 h-6" }: { color: string; className?: string }) {
  if (color === "off") {
    return (
      <svg className={className} viewBox="0 0 48 20" fill="none">
        <rect x="4" y="8" width="40" height="4" rx="2" fill="#1e293b" stroke="#334155" strokeWidth="1" />
      </svg>
    );
  }
  const isRainbow = color === "rainbow";
  return (
    <svg className={className} viewBox="0 0 48 20" fill="none">
      <defs>
        {isRainbow ? (
          <linearGradient id="rain-ug" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#ef4444" />
            <stop offset="25%" stopColor="#f59e0b" />
            <stop offset="50%" stopColor="#10b981" />
            <stop offset="75%" stopColor="#06b6d4" />
            <stop offset="100%" stopColor="#a855f7" />
          </linearGradient>
        ) : null}
      </defs>
      {/* Light tube glow */}
      <rect
        x="4"
        y="8"
        width="40"
        height="4"
        rx="2"
        fill={isRainbow ? "url(#rain-ug)" : color}
        style={{ filter: `drop-shadow(0 0 5px ${isRainbow ? "#00f0ff" : color})` }}
      />
    </svg>
  );
}

export function WindowTintAssetIcon({ tint, className = "w-11 h-7" }: { tint: string; className?: string }) {
  const t = tint.toLowerCase();
  let fill = "rgba(15, 23, 42, 0.95)";
  let stroke = "#38bdf8";
  let badge = "5%";
  if (t.includes("chameleon")) {
    fill = "url(#tint-cham)";
    stroke = "#c084fc";
    badge = "VIOLET";
  } else if (t.includes("gold")) {
    fill = "url(#tint-gold)";
    stroke = "#f59e0b";
    badge = "GOLD";
  } else if (t.includes("midnight")) {
    fill = "rgba(30, 58, 138, 0.9)";
    stroke = "#60a5fa";
    badge = "BLUE";
  } else if (t.includes("clear")) {
    fill = "rgba(203, 213, 225, 0.35)";
    stroke = "#94a3b8";
    badge = "CLEAR";
  }

  return (
    <svg className={className} viewBox="0 0 44 26" fill="none">
      <defs>
        <linearGradient id="tint-cham" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#a855f7" stopOpacity="0.85" />
          <stop offset="100%" stopColor="#06b6d4" stopOpacity="0.85" />
        </linearGradient>
        <linearGradient id="tint-gold" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#f59e0b" stopOpacity="0.8" />
          <stop offset="100%" stopColor="#78350f" stopOpacity="0.8" />
        </linearGradient>
      </defs>
      {/* Curved car window profile shape */}
      <path d="M4 20 L12 6 L32 6 L40 20 Z" fill={fill} stroke={stroke} strokeWidth="1.2" />
      {/* Glare reflection highlight */}
      <path d="M14 8 L22 8 L18 18 L10 18 Z" fill="#ffffff" fillOpacity="0.15" />
      <text x="22" y="16" fill="#ffffff" fontSize="4.5" fontWeight="bold" fontFamily="monospace" textAnchor="middle">
        {badge}
      </text>
    </svg>
  );
}

export function WindshieldBannerAssetIcon({ banner, className = "w-11 h-7" }: { banner: string; className?: string }) {
  const b = banner.toUpperCase();
  const isNone = b === "NONE";
  return (
    <svg className={className} viewBox="0 0 44 26" fill="none">
      {/* Windshield frame */}
      <path d="M4 22 L11 5 L33 5 L40 22 Z" fill="#090d16" stroke="#334155" strokeWidth="1" />
      {!isNone ? (
        <>
          {/* Top sunstrip banner */}
          <path d="M9 9 L11 5 L33 5 L35 9 Z" fill="#00f0ff" fillOpacity="0.9" />
          <text x="22" y="8" fill="#000000" fontSize="3.2" fontWeight="900" fontFamily="monospace" textAnchor="middle">
            {b.slice(0, 7)}
          </text>
        </>
      ) : (
        <text x="22" y="14" fill="#64748b" fontSize="4" fontWeight="bold" fontFamily="monospace" textAnchor="middle">
          NO BANNER
        </text>
      )}
    </svg>
  );
}

export function DoorDecalAssetIcon({ decal, className = "w-12 h-7" }: { decal: string; className?: string }) {
  const d = decal.toUpperCase();
  const isNone = d === "NONE";
  return (
    <svg className={className} viewBox="0 0 48 26" fill="none">
      {/* Car door panel silhouette */}
      <path d="M4 5 L44 5 L40 21 L8 21 Z" fill="#111827" stroke="#374151" strokeWidth="1" />
      {/* Door handle */}
      <rect x="32" y="8" width="6" height="2" rx="1" fill="#475569" />
      
      {!isNone ? (
        <>
          {/* Decal badge / roundel or livery sticker */}
          {d.includes("#01") || d.includes("07") ? (
            <g>
              <rect x="12" y="9" width="18" height="10" rx="2" fill="#ffffff" stroke="#ef4444" strokeWidth="1" />
              <text x="21" y="17" fill="#000000" fontSize="7" fontWeight="900" fontFamily="monospace" textAnchor="middle">
                {d.replace(/[^0-9]/g, "") || "01"}
              </text>
            </g>
          ) : d.includes("DRIFT") ? (
            <g>
              <path d="M8 12 L30 12 L34 16 L12 16 Z" fill="#f43f5e" />
              <text x="20" y="15.5" fill="#ffffff" fontSize="4" fontWeight="900" fontFamily="monospace" fontStyle="italic" textAnchor="middle">
                DRIFT
              </text>
            </g>
          ) : d.includes("VIP") ? (
            <g>
              <rect x="13" y="10" width="18" height="8" rx="1" fill="#78350f" stroke="#fbbf24" strokeWidth="1" />
              <text x="22" y="16" fill="#fef08a" fontSize="5" fontWeight="900" fontFamily="serif" textAnchor="middle">
                VIP
              </text>
            </g>
          ) : (
            <g>
              <path d="M9 11 L33 11 L31 16 L7 16 Z" fill="#0284c7" />
              <text x="20" y="15" fill="#ffffff" fontSize="3.5" fontWeight="900" fontFamily="monospace" textAnchor="middle">
                {d.slice(0, 8)}
              </text>
            </g>
          )}
        </>
      ) : (
        <text x="24" y="15" fill="#4b5563" fontSize="4.5" fontFamily="monospace" textAnchor="middle">
          CLEAN
        </text>
      )}
    </svg>
  );
}

export function OuterRimLipAssetIcon({ color, className = "w-7 h-7" }: { color: string; className?: string }) {
  return (
    <svg className={className} viewBox="0 0 28 28" fill="none">
      <circle cx="14" cy="14" r="12" fill="#090d16" stroke={color} strokeWidth="3" />
      <circle cx="14" cy="14" r="6" fill="#1e293b" />
    </svg>
  );
}

export function CaliperColorAssetIcon({ color, className = "w-7 h-5" }: { color: string; className?: string }) {
  return (
    <svg className={className} viewBox="0 0 28 20" fill="none">
      {/* Monoblock multi-piston caliper body */}
      <path d="M4 4 Q14 2 24 4 L22 16 Q14 18 6 16 Z" fill={color} stroke="#ffffff" strokeWidth="0.8" strokeOpacity="0.4" />
      {/* Twin piston cutouts */}
      <circle cx="10" cy="10" r="2.5" fill="#0f172a" />
      <circle cx="18" cy="10" r="2.5" fill="#0f172a" />
    </svg>
  );
}
