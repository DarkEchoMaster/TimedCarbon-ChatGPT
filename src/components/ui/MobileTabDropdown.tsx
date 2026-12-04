/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from "react";
import { ChevronDown } from "lucide-react";

export interface TabSelectOption<T extends string = string> {
  value: T;
  label: string;
}

interface MobileTabDropdownProps<T extends string = string> {
  value: T;
  onChange: (value: T) => void;
  options: TabSelectOption<T>[];
  label?: string;
  ariaLabel?: string;
  id?: string;
  accent?: "purple" | "cyan" | "amber" | "emerald" | "red";
  className?: string;
}

const ACCENT_STYLES: Record<NonNullable<MobileTabDropdownProps["accent"]>, string> = {
  purple: "border-purple-500/40 focus:border-purple-400 text-white",
  cyan: "border-cyan-500/40 focus:border-cyan-400 text-white",
  amber: "border-amber-500/40 focus:border-amber-400 text-white",
  emerald: "border-emerald-500/40 focus:border-emerald-400 text-white",
  red: "border-red-500/40 focus:border-red-400 text-white"
};

const ICON_ACCENT: Record<NonNullable<MobileTabDropdownProps["accent"]>, string> = {
  purple: "text-purple-400",
  cyan: "text-cyan-400",
  amber: "text-amber-400",
  emerald: "text-emerald-400",
  red: "text-red-400"
};

export default function MobileTabDropdown<T extends string = string>({
  value,
  onChange,
  options,
  label,
  ariaLabel,
  id,
  accent = "cyan",
  className = ""
}: MobileTabDropdownProps<T>) {
  return (
    <div className={`w-full space-y-1 ${className}`}>
      {label && (
        <label
          htmlFor={id}
          className="block text-[10px] font-mono font-bold uppercase tracking-wider text-slate-400"
        >
          {label}
        </label>
      )}
      <div className="relative w-full">
        <select
          id={id}
          value={value}
          onChange={(e) => onChange(e.target.value as T)}
          aria-label={ariaLabel || label || "Select view option"}
          className={`w-full min-h-[44px] appearance-none bg-[#090e1c] border rounded-xl pl-3.5 pr-10 py-2.5 text-xs font-mono font-bold uppercase tracking-wider focus:outline-none cursor-pointer transition-colors shadow-inner ${ACCENT_STYLES[accent]}`}
        >
          {options.map((opt) => (
            <option
              key={opt.value}
              value={opt.value}
              className="bg-[#0b101e] text-white font-mono text-xs"
            >
              {opt.label}
            </option>
          ))}
        </select>
        <ChevronDown
          className={`w-4 h-4 pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 ${ICON_ACCENT[accent]}`}
          aria-hidden="true"
        />
      </div>
    </div>
  );
}
