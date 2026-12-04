import React, { useMemo, useState, useEffect, useRef } from "react";
import { Search, X, ChevronRight, Compass } from "lucide-react";
import { NAV_CATEGORIES, SITE_PAGES, normalizeTabId } from "../../data/siteNavigation";

interface SiteDirectoryPanelProps {
  isOpen: boolean;
  activeTab: string;
  onSelectTab: (tabId: string) => void;
  onClose: () => void;
}

export default function SiteDirectoryPanel({
  isOpen,
  activeTab,
  onSelectTab,
  onClose
}: SiteDirectoryPanelProps) {
  const [query, setQuery] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!isOpen) {
      setQuery("");
      return;
    }
    const timer = window.setTimeout(() => {
      inputRef.current?.focus();
    }, 40);
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [isOpen, onClose]);

  const normalizedActive = normalizeTabId(activeTab);

  const filteredPages = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return SITE_PAGES;
    return SITE_PAGES.filter(
      (p) =>
        p.title.toLowerCase().includes(q) ||
        p.shortLabel.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q)
    );
  }, [query]);

  if (!isOpen) return null;

  return (
    <section
      id="site-directory-panel"
      aria-label="Site Directory and Quick Navigator"
      className="w-full bg-[#060a15]/98 border-b border-cyan-500/30 shadow-2xl"
    >
      <div className="max-w-[1440px] mx-auto px-4 md:px-6 py-4 space-y-4">
        {/* Directory Header & Search */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-white/10">
          <div className="flex items-center gap-2.5">
            <span className="w-8 h-8 rounded-lg bg-cyan-500/15 border border-cyan-500/30 text-cyan-300 flex items-center justify-center shrink-0">
              <Compass className="w-4 h-4" />
            </span>
            <div>
              <h2 className="text-sm font-bold text-white tracking-tight">
                Website Navigator &amp; Page Directory
              </h2>
              <p className="text-xs text-slate-400">
                Jump directly to any view across driving, tuning, marketplace, and crew operations.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto">
            <div className="relative flex-1 sm:w-64">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search pages or features..."
                aria-label="Search site pages"
                className="w-full min-h-[38px] pl-8 pr-3 py-1.5 rounded-lg bg-black/60 border border-white/15 focus:border-cyan-400 text-xs text-white placeholder-slate-500 focus:outline-none"
              />
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close site navigator"
              className="min-h-[38px] px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-mono text-slate-300 hover:text-white flex items-center gap-1 cursor-pointer shrink-0"
            >
              <X className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Close</span>
            </button>
          </div>
        </div>

        {/* Categorized 4-Column Page Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
          {NAV_CATEGORIES.map((cat) => {
            const items = filteredPages.filter((p) => p.category === cat.id);
            if (items.length === 0) return null;

            return (
              <div
                key={cat.id}
                className="rounded-xl bg-black/40 border border-white/10 p-3 space-y-2.5"
              >
                <div className="pb-2 border-b border-white/10">
                  <h3 className="text-xs font-bold text-cyan-300 tracking-wide">
                    {cat.title}
                  </h3>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    {cat.description}
                  </p>
                </div>

                <div className="space-y-1.5">
                  {items.map((page) => {
                    const isCurrent = normalizedActive === page.id;
                    return (
                      <button
                        key={page.id}
                        type="button"
                        onClick={() => {
                          onSelectTab(page.id);
                          onClose();
                        }}
                        className={`w-full text-left px-2.5 py-2 rounded-lg border transition-colors flex items-start justify-between gap-2 cursor-pointer ${
                          isCurrent
                            ? "bg-cyan-500/15 border-cyan-400/60 text-white"
                            : "bg-white/[0.02] hover:bg-white/[0.07] border-transparent hover:border-white/10 text-slate-200"
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="text-xs font-semibold truncate">
                              {page.title}
                            </span>
                            {isCurrent && (
                              <span className="text-[10px] font-mono text-cyan-300 shrink-0">
                                · Current
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] text-slate-400 line-clamp-2 mt-0.5 leading-snug">
                            {page.description}
                          </p>
                        </div>
                        <ChevronRight className="w-3.5 h-3.5 text-slate-500 shrink-0 mt-0.5" />
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
