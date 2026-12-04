import React, { useState } from "react";
import { ChevronDown, ChevronUp } from "lucide-react";

interface CollapsibleSectionProps {
  id?: string;
  title: string;
  description?: string;
  summary?: string;
  icon?: React.ReactNode;
  defaultOpen?: boolean;
  isOpen?: boolean;
  onToggle?: (nextOpen: boolean) => void;
  headerActions?: React.ReactNode;
  accent?: "cyan" | "purple" | "amber" | "emerald" | "slate";
  className?: string;
  bodyClassName?: string;
  children: React.ReactNode;
}

const ACCENT_ICON_STYLES: Record<NonNullable<CollapsibleSectionProps["accent"]>, string> = {
  cyan: "bg-cyan-500/15 border-cyan-500/30 text-cyan-300",
  purple: "bg-purple-500/15 border-purple-500/30 text-purple-300",
  amber: "bg-amber-500/15 border-amber-500/30 text-amber-300",
  emerald: "bg-emerald-500/15 border-emerald-500/30 text-emerald-300",
  slate: "bg-white/5 border-white/15 text-slate-300"
};

export default function CollapsibleSection({
  id,
  title,
  description,
  summary,
  icon,
  defaultOpen = true,
  isOpen: controlledOpen,
  onToggle,
  headerActions,
  accent = "cyan",
  className = "",
  bodyClassName = "p-4 sm:p-5",
  children
}: CollapsibleSectionProps) {
  const [internalOpen, setInternalOpen] = useState(defaultOpen);
  const open = controlledOpen !== undefined ? controlledOpen : internalOpen;

  const handleToggle = () => {
    const next = !open;
    if (controlledOpen === undefined) {
      setInternalOpen(next);
    }
    onToggle?.(next);
  };

  return (
    <section
      id={id}
      className={`rounded-xl bg-[#070b14]/90 border border-white/10 overflow-hidden ${className}`}
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 px-4 py-3 sm:px-5 sm:py-3.5 bg-white/[0.02]">
        <button
          type="button"
          onClick={handleToggle}
          aria-expanded={open}
          className="flex-1 min-w-0 min-h-[40px] flex items-start sm:items-center gap-3 text-left cursor-pointer group focus:outline-none"
        >
          {icon && (
            <span
              className={`w-8 h-8 rounded-lg border flex items-center justify-center shrink-0 mt-0.5 sm:mt-0 ${ACCENT_ICON_STYLES[accent]}`}
            >
              {icon}
            </span>
          )}
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-sm sm:text-base font-bold text-white tracking-tight group-hover:text-cyan-300 transition-colors">
                {title}
              </h2>
              {summary && (
                <span className="text-[11px] font-mono text-slate-400 tabular-nums">
                  · {summary}
                </span>
              )}
            </div>
            {description && (
              <p className="text-xs text-slate-400 mt-0.5 leading-relaxed">
                {description}
              </p>
            )}
          </div>
        </button>

        <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
          {headerActions && (
            <div
              className="flex items-center gap-2"
              onClick={(e) => e.stopPropagation()}
            >
              {headerActions}
            </div>
          )}

          <button
            type="button"
            onClick={handleToggle}
            aria-expanded={open}
            aria-label={open ? `Collapse ${title}` : `Expand ${title}`}
            className="min-h-[36px] px-2.5 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-[11px] font-mono font-medium text-slate-300 hover:text-white flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span className="hidden sm:inline">{open ? "Collapse" : "Expand"}</span>
            {open ? (
              <ChevronUp className="w-3.5 h-3.5 text-slate-400" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
            )}
          </button>
        </div>
      </div>

      {open && (
        <div className={`border-t border-white/10 ${bodyClassName}`}>
          {children}
        </div>
      )}
    </section>
  );
}
