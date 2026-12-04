import React from "react";
import { ArrowLeft, ChevronRight, Compass, Home } from "lucide-react";
import { getPageMeta, normalizeTabId } from "../../data/siteNavigation";

interface PageNavigatorBarProps {
  activeTab: string;
  onNavigate: (tabId: string) => void;
  onBack: () => void;
  onOpenDirectory: () => void;
}

export default function PageNavigatorBar({
  activeTab,
  onNavigate,
  onBack,
  onOpenDirectory
}: PageNavigatorBarProps) {
  const normalized = normalizeTabId(activeTab);
  const current = getPageMeta(normalized);
  const parent = current.parentTab && current.parentTab !== "home" ? getPageMeta(current.parentTab) : null;
  const related = current.relatedTabs.map((id) => getPageMeta(id));

  return (
    <nav
      aria-label="Page Breadcrumb and Quick Navigation"
      className="mt-2 mb-1 rounded-xl bg-[#070b14]/85 border border-white/10 px-3.5 py-2.5 flex flex-col lg:flex-row lg:items-center justify-between gap-2.5"
    >
      {/* Left: Back + Breadcrumb + Concise Page Context */}
      <div className="flex items-start sm:items-center gap-2.5 min-w-0">
        <button
          type="button"
          id="page-nav-back-btn"
          onClick={onBack}
          className="min-h-[36px] px-2.5 py-1 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-mono text-slate-300 hover:text-white flex items-center gap-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          title="Return to previous page"
        >
          <ArrowLeft className="w-3.5 h-3.5 text-cyan-400" />
          <span>Back</span>
        </button>

        <div className="min-w-0">
          <ol className="flex items-center gap-1 text-[11px] font-mono text-slate-400 flex-wrap">
            <li>
              <button
                type="button"
                onClick={() => onNavigate("home")}
                className="inline-flex items-center gap-1 hover:text-cyan-300 transition-colors cursor-pointer whitespace-nowrap"
              >
                <Home className="w-3 h-3" />
                <span>Home</span>
              </button>
            </li>
            {parent && (
              <>
                <li aria-hidden="true">
                  <ChevronRight className="w-3 h-3 text-slate-600" />
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onNavigate(parent.id)}
                    className="hover:text-cyan-300 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    {parent.shortLabel}
                  </button>
                </li>
              </>
            )}
            <li aria-hidden="true">
              <ChevronRight className="w-3 h-3 text-slate-600" />
            </li>
            <li className="text-white font-semibold truncate">{current.title}</li>
          </ol>
          <p className="text-[11px] text-slate-400 truncate mt-0.5">
            {current.description}
          </p>
        </div>
      </div>

      {/* Right: Related Sibling Pages + Site Directory Trigger */}
      <div className="flex items-center gap-1.5 flex-wrap shrink-0">
        <span className="text-[10px] font-mono text-slate-500 hidden sm:inline mr-0.5">
          Quick Jump:
        </span>
        {related.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => onNavigate(item.id)}
            className="min-h-[32px] px-2.5 py-1 rounded-lg bg-black/40 hover:bg-white/10 border border-white/10 hover:border-cyan-400/40 text-[11px] font-mono text-slate-300 hover:text-cyan-200 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {item.shortLabel}
          </button>
        ))}

        <button
          type="button"
          id="page-nav-all-pages-btn"
          onClick={onOpenDirectory}
          className="min-h-[32px] px-2.5 py-1 rounded-lg bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-400/40 text-[11px] font-mono font-semibold text-cyan-200 flex items-center gap-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Compass className="w-3.5 h-3.5 text-cyan-400" />
          <span>All Pages</span>
        </button>
      </div>
    </nav>
  );
}
