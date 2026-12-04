/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState } from "react";
import { 
  Bell, X, CheckCheck, Trash2, Flame, Trophy, Coins, 
  CreditCard, ShieldAlert, Sparkles, ChevronRight, Wrench, ArrowLeft
} from "lucide-react";
import { useGame } from "../context/GameContext";
import MobileTabDropdown from "./ui/MobileTabDropdown";

export interface NotificationItem {
  id: string;
  title: string;
  message: string;
  timestamp: string;
  type: "race" | "marketplace" | "garage" | "crew" | "system";
  read: boolean;
  actionTab?: string;
  badge?: string;
}

const INITIAL_NOTIFICATIONS: NotificationItem[] = [
  {
    id: "notif-1",
    title: "1-Mile Drag Victory!",
    message: "Your Kestrel 667 GT2 clocked an impressive 08.42s on the Neon Strip. +2,500 CR added to your wallet.",
    timestamp: "2 mins ago",
    type: "race",
    read: false,
    actionTab: "track",
    badge: "+2,500 CR"
  },
  {
    id: "notif-2",
    title: "Marketplace Bid Received",
    message: "Driver 'Akiro-9' placed an offer of 145 CRYSTALS on your listed Vettori Spirit Z (#949).",
    timestamp: "18 mins ago",
    type: "marketplace",
    read: false,
    actionTab: "marketplace",
    badge: "145 CRYSTALS"
  },
  {
    id: "notif-3",
    title: "Exotic Induction Parts Ready",
    message: "Titanium Twin-Turbo Induction packages and Neon Underglow kits are now unlocked in the Tuning Garage.",
    timestamp: "1 hour ago",
    type: "garage",
    read: false,
    actionTab: "garage",
    badge: "UNLOCKED"
  },
  {
    id: "notif-4",
    title: "Crew Warfare Challenge",
    message: "Night Syndicate has staked a 5,000 FUEL wager for supremacy over the Sector 4 Highway.",
    timestamp: "3 hours ago",
    type: "crew",
    read: true,
    actionTab: "crews",
    badge: "5,000 FUEL"
  },
  {
    id: "notif-5",
    title: "Pilot Vault Sync Confirmed",
    message: "Pilot Telemetry Vault ownership metadata synced with Race Log #18,495,200.",
    timestamp: "5 hours ago",
    type: "system",
    read: true,
    actionTab: "contracts",
    badge: "VAULT SYNC"
  }
];

interface NotificationsDrawerProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function NotificationsDrawer({ isOpen, onClose }: NotificationsDrawerProps) {
  const { setActiveTab } = useGame();
  const [notifications, setNotifications] = useState<NotificationItem[]>(() => {
    try {
      const saved = localStorage.getItem("timed_carbon_notifications") || localStorage.getItem("foreign_fuels_notifications");
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed.map((item: NotificationItem) => {
            if (item.id === "notif-2") {
              const fresh = INITIAL_NOTIFICATIONS.find((n) => n.id === "notif-2");
              return fresh ? { ...fresh, read: item.read } : item;
            }
            if (item.id === "notif-5") {
              const fresh = INITIAL_NOTIFICATIONS.find((n) => n.id === "notif-5");
              return fresh ? { ...fresh, read: item.read } : item;
            }
            const cleanText = (val?: string) =>
              val
                ? val
                    .replace(/Immutable\s*X/gi, "Crystal Economy")
                    .replace(/Immutable/gi, "Timed Carbon")
                    .replace(/ERC-721/gi, "Pro-Spec")
                    .replace(/\bL2 SYNC\b/gi, "VAULT SYNC")
                    .replace(/\bIMX\b/g, "CRYSTALS")
                : val;
            return {
              ...item,
              title: cleanText(item.title) || item.title,
              message: cleanText(item.message) || item.message,
              badge: cleanText(item.badge)
            };
          });
        }
      }
    } catch (e) {
      console.warn("Failed to parse notifications:", e);
    }
    return INITIAL_NOTIFICATIONS;
  });

  const [activeFilter, setActiveFilter] = useState<"all" | "race" | "marketplace" | "garage">("all");

  const persistNotifications = (updated: NotificationItem[]) => {
    setNotifications(updated);
    try {
      localStorage.setItem("timed_carbon_notifications", JSON.stringify(updated));
    } catch (e) {
      console.warn("Failed to persist notifications:", e);
    }
  };

  const markAllAsRead = () => {
    const updated = notifications.map(n => ({ ...n, read: true }));
    persistNotifications(updated);
  };

  const markAsRead = (id: string) => {
    const updated = notifications.map(n => n.id === id ? { ...n, read: true } : n);
    persistNotifications(updated);
  };

  const deleteNotification = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const updated = notifications.filter(n => n.id !== id);
    persistNotifications(updated);
  };

  const clearAll = () => {
    persistNotifications([]);
  };

  const handleNotificationClick = (item: NotificationItem) => {
    markAsRead(item.id);
    if (item.actionTab) {
      setActiveTab(item.actionTab);
      onClose();
    }
  };

  const filteredNotifications = notifications.filter(n => {
    if (activeFilter === "all") return true;
    return n.type === activeFilter;
  });

  const unreadCount = notifications.filter(n => !n.read).length;

  const getTypeIcon = (type: NotificationItem["type"]) => {
    switch (type) {
      case "race":
        return <Trophy className="w-4 h-4 text-cyan-400" />;
      case "marketplace":
        return <CreditCard className="w-4 h-4 text-purple-400" />;
      case "garage":
        return <Wrench className="w-4 h-4 text-red-400" />;
      case "crew":
        return <Flame className="w-4 h-4 text-purple-500" />;
      default:
        return <Sparkles className="w-4 h-4 text-blue-400" />;
    }
  };

  if (!isOpen) return null;

  return (
    <div id="notifications-page" className="py-6 space-y-6">
      {/* Page Back Navigation + Title Header */}
      <div className="bg-glass rounded-2xl p-4 sm:p-5 border border-purple-500/30 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start sm:items-center gap-3.5">
          <button
            type="button"
            id="notifications-back-btn"
            onClick={onClose}
            className="min-h-[44px] px-3.5 py-2 rounded-xl bg-white/5 hover:bg-white/15 border border-white/15 text-slate-200 hover:text-white text-xs font-mono font-bold flex items-center gap-1.5 transition-colors cursor-pointer shrink-0"
          >
            <ArrowLeft className="w-4 h-4 text-cyan-400" />
            <span>Back</span>
          </button>

          <div className="flex items-center gap-3">
            <div className="relative p-2.5 rounded-xl bg-gradient-to-br from-purple-600/30 to-cyan-500/20 border border-purple-500/40 shrink-0">
              <Bell className="w-5 h-5 text-white" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 w-4 h-4 bg-red-500 text-white rounded-full text-[9px] font-black flex items-center justify-center border border-black">
                  {unreadCount}
                </span>
              )}
            </div>
            <div>
              <h1 className="text-lg sm:text-2xl font-black italic tracking-wider text-white uppercase">
                TELEMETRY ALERTS
              </h1>
              <span className="text-xs font-mono text-slate-400 block">
                {unreadCount} Unread • Timed Carbon Network Broadcasts
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 self-end sm:self-auto">
          {notifications.length > 0 && (
            <button
              type="button"
              onClick={markAllAsRead}
              className="min-h-[40px] px-3 py-1.5 bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-500/40 text-cyan-300 rounded-xl text-xs font-mono font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <CheckCheck className="w-4 h-4" />
              <span>Mark All Read</span>
            </button>
          )}
          {notifications.length > 0 && (
            <button
              type="button"
              onClick={clearAll}
              className="min-h-[40px] px-3 py-1.5 bg-red-500/10 hover:bg-red-500/20 border border-red-500/30 text-red-400 rounded-xl text-xs font-mono font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Clear All</span>
            </button>
          )}
        </div>
      </div>

      {/* Category Filters */}
      <div className="bg-black/60 px-4 py-3 rounded-xl border border-white/10 flex items-center justify-between gap-2">
        <div className="sm:hidden flex-1 min-w-0">
          <MobileTabDropdown
            id="mobile-notifications-filter-select"
            ariaLabel="Filter notifications by category"
            value={activeFilter}
            onChange={(val) => setActiveFilter(val as "all" | "race" | "marketplace" | "garage")}
            accent="purple"
            options={[
              { value: "all", label: "ALL ALERTS" },
              { value: "race", label: "RACES" },
              { value: "marketplace", label: "MARKET" },
              { value: "garage", label: "GARAGE" }
            ]}
          />
        </div>

        <div className="hidden sm:flex items-center gap-2">
          {[
            { id: "all", label: "ALL ALERTS" },
            { id: "race", label: "RACES" },
            { id: "marketplace", label: "MARKET" },
            { id: "garage", label: "GARAGE" }
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveFilter(tab.id as "all" | "race" | "marketplace" | "garage")}
              className={`px-3 py-1.5 rounded-lg text-xs font-mono font-bold uppercase transition-all whitespace-nowrap cursor-pointer ${
                activeFilter === tab.id
                  ? "bg-gradient-to-r from-purple-600 to-cyan-600 text-white shadow-md shadow-purple-600/20"
                  : "text-slate-400 hover:text-slate-200 bg-white/5 hover:bg-white/10"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <span className="hidden sm:inline-block text-[10px] font-mono text-purple-400 font-bold">
          CRYSTAL TELEMETRY LINK
        </span>
      </div>

      {/* Notification List */}
      <div className="space-y-3">
          {filteredNotifications.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center p-6 space-y-3 text-slate-500">
              <div className="w-12 h-12 rounded-full bg-white/5 flex items-center justify-center">
                <Bell className="w-6 h-6 text-slate-600" />
              </div>
              <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">NO ACTIVE NOTIFICATIONS</p>
              <p className="text-[10px] text-slate-500 max-w-xs font-mono">
                All racing broadcasts and contract logs are cleared. Compete on the 1-mile strip to trigger live telemetry.
              </p>
            </div>
          ) : (
            filteredNotifications.map(item => (
              <div
                key={item.id}
                onClick={() => handleNotificationClick(item)}
                className={`p-3.5 rounded-xl border transition-all cursor-pointer relative group ${
                  item.read
                    ? "bg-black/40 border-white/5 hover:border-white/15 text-slate-300"
                    : "bg-gradient-to-r from-purple-950/40 via-black/80 to-blue-950/30 border-purple-500/30 hover:border-purple-500/60 shadow-lg shadow-purple-900/10 text-white"
                }`}
              >
                {/* Unread indicator bar */}
                {!item.read && (
                  <span className="absolute left-0 top-3 bottom-3 w-1 bg-gradient-to-b from-purple-500 via-cyan-400 to-red-500 rounded-r" />
                )}

                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <div className="p-1.5 rounded-lg bg-black/60 border border-white/10">
                      {getTypeIcon(item.type)}
                    </div>
                    <h3 className="text-xs font-bold truncate max-w-[200px]">{item.title}</h3>
                  </div>

                  <div className="flex items-center gap-1.5">
                    {item.badge && (
                      <span className="text-[8px] font-mono font-bold px-1.5 py-0.5 rounded bg-purple-500/20 text-purple-400 border border-purple-500/30 uppercase">
                        {item.badge}
                      </span>
                    )}
                    <button
                      onClick={(e) => deleteNotification(item.id, e)}
                      className="opacity-0 group-hover:opacity-100 text-slate-500 hover:text-red-400 transition-opacity p-1"
                      title="Delete alert"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                </div>

                <p className="text-[11px] text-slate-400 mt-2 leading-relaxed pl-8">
                  {item.message}
                </p>

                <div className="flex items-center justify-between mt-3 pt-2 border-t border-white/5 pl-8 text-[9px] font-mono text-slate-500">
                  <span>{item.timestamp}</span>
                  {item.actionTab && (
                    <span className="text-cyan-400 font-bold group-hover:text-white flex items-center gap-0.5">
                      VIEW <ChevronRight className="w-3 h-3" />
                    </span>
                  )}
                </div>
              </div>
            ))
          )}
        </div>

      {/* Footer info */}
      <div className="p-3.5 bg-black/60 rounded-xl border border-white/10 flex items-center justify-between text-[10px] font-mono text-slate-500">
        <span className="flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-emerald-400" />
          TELEMETRY LINK: ONLINE
        </span>
        <span className="text-purple-400 font-bold">PRO SERIES</span>
      </div>
    </div>
  );
}
