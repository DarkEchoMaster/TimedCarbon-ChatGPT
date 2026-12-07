/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { lazy, Suspense, useEffect, useState } from "react";
import { GameProvider, useGame } from "./context/GameContext";
import Navbar from "./components/Navbar";
import NotificationsDrawer from "./components/NotificationsDrawer";
import PilotSelectorModal from "./components/PilotSelectorModal";
import HomeView from "./components/views/HomeView";
import SiteDirectoryPanel from "./components/ui/SiteDirectoryPanel";
import cyberDystopianBg from "./assets/images/cyber_dystopian_bg_1787670278347.jpg";
import AuthScreen from "./components/AuthScreen";
import PublicLandingPage from "./components/PublicLandingPage";

// Code-split dynamic imports for massive speedup of initial page load
const CollectionView = lazy(() => import("./components/views/CollectionView"));
const VehicleDetailsView = lazy(() => import("./components/views/VehicleDetailsView"));
const GarageView = lazy(() => import("./components/views/GarageView"));
const PartsWorkshopView = lazy(() => import("./components/views/PartsWorkshopView"));
const StoryView = lazy(() => import("./components/views/StoryView"));
const CareerView = lazy(() => import("./components/views/CareerView"));
const CompetitiveView = lazy(() => import("./components/views/CompetitiveView"));
const TrackSimulatorView = lazy(() => import("./components/views/TrackSimulatorView"));
const CrewsView = lazy(() => import("./components/views/CrewsView"));
const ProfileView = lazy(() => import("./components/views/ProfileView"));
const FactoryShowroomView = lazy(() => import("./components/views/FactoryShowroomView"));
const CurrencyStoreView = lazy(() => import("./components/views/CurrencyStoreView"));
const GasStationView = lazy(() => import("./components/views/GasStationView"));

function ViewLoadingFallback() {
  return (
    <div className="flex flex-col items-center justify-center min-h-[55vh] space-y-4">
      <div className="relative">
        <div className="w-12 h-12 rounded-full border-2 border-cyan-500/20 border-t-cyan-400 animate-spin" />
        <div className="absolute inset-0 w-12 h-12 rounded-full border-2 border-purple-500/20 border-b-purple-400 animate-spin" style={{ animationDirection: "reverse", animationDuration: "1.5s" }} />
      </div>
      <div className="text-center font-mono">
        <span className="text-xs font-bold text-cyan-400 tracking-widest block uppercase">
          INITIALIZING TELEMETRY STREAM
        </span>
        <span className="text-[10px] text-slate-500">SPEED-OPTIMIZED ASSET PIPELINE</span>
      </div>
    </div>
  );
}

function MainLayout({ onSignOut }: { onSignOut: () => void }) {
  const { activeTab, setActiveTab, goBackTab } = useGame();
  const [isDirectoryOpen, setIsDirectoryOpen] = useState(false);

  // Every primary-page navigation starts at the top of the new view.
  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: "instant" as ScrollBehavior });
  }, [activeTab]);

  useEffect(() => {
    const handleShortcut = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setIsDirectoryOpen((prev) => !prev);
      }
    };
    window.addEventListener("keydown", handleShortcut);
    return () => window.removeEventListener("keydown", handleShortcut);
  }, []);

  const renderActiveView = () => {
    switch (activeTab) {
      case "home":
        return <HomeView />;
      case "race":
      case "track":
        return <TrackSimulatorView />;
      case "collection":
        return <CollectionView />;
      case "details":
        return <VehicleDetailsView />;
      case "marketplace":
      case "trading":
        return <FactoryShowroomView initialSubTab="storefront" />;
      case "garage":
        return <GarageView />;
      case "workshop":
        return <FactoryShowroomView initialSubTab="mechanic" />;
      case "inventory":
      case "parts":
        return <PartsWorkshopView />;
      case "story":
        return <StoryView />;
      case "career":
        return <CareerView />;
      case "competitive":
        return <CompetitiveView />;
      case "crews":
        return <CrewsView />;
      case "contracts":
        return <FactoryShowroomView initialSubTab="storefront" />;
      case "packs":
        return <FactoryShowroomView initialSubTab="packs" />;
      case "profile":
        return <ProfileView />;
      case "currency-store":
        return <CurrencyStoreView />;
      case "gas-station":
        return <GasStationView />;
      case "notifications":
        return <NotificationsDrawer isOpen={true} onClose={goBackTab} />;
      case "pilot-locker":
        return <PilotSelectorModal isOpen={true} onClose={goBackTab} />;
      default:
        return <HomeView />;
    }
  };

  return (
    <div className="min-h-screen bg-[#030308] text-slate-100 selection:bg-purple-600 selection:text-white flex flex-col relative overflow-x-clip">
      
      {/* Cyber Dystopian World Background Layer */}
      <div 
        className="fixed inset-0 pointer-events-none z-0 bg-cover bg-center bg-no-repeat opacity-15"
        style={{ backgroundImage: `url(${cyberDystopianBg})` }}
      />
      
      {/* Darkened Vignette Overlay */}
      <div className="fixed inset-0 pointer-events-none z-0 bg-radial-gradient from-transparent via-[#030308]/60 to-[#030308]/95" />
      
      {/* GPU-Accelerated Native Radial Orbs (Replaces CPU-intensive blur filters for 60fps rendering) */}
      <div 
        className="fixed top-[-10%] left-[15%] w-[600px] h-[600px] pointer-events-none z-0 opacity-40" 
        style={{ background: 'radial-gradient(circle, rgba(88, 28, 135, 0.35) 0%, transparent 70%)' }} 
      />
      <div 
        className="fixed top-[40%] right-[-5%] w-[550px] h-[550px] pointer-events-none z-0 opacity-40" 
        style={{ background: 'radial-gradient(circle, rgba(14, 116, 144, 0.35) 0%, transparent 70%)' }} 
      />
      <div 
        className="fixed bottom-[-10%] left-[5%] w-[500px] h-[500px] pointer-events-none z-0 opacity-40" 
        style={{ background: 'radial-gradient(circle, rgba(185, 28, 28, 0.35) 0%, transparent 70%)' }} 
      />
      
      {/* Cybernetic Subtle Grid Lines */}
      <div className="fixed inset-0 cyber-grid-overlay pointer-events-none z-0 opacity-25" />

      {/* Main Content (Above Background) */}
      <div className="relative z-10 flex flex-col min-h-screen">
        {/* Navbar Header */}
        <Navbar
          onOpenNotifications={() => setActiveTab("notifications")}
          onSignOut={onSignOut}
          isDirectoryOpen={isDirectoryOpen}
          onToggleDirectory={() => setIsDirectoryOpen((prev) => !prev)}
        />

        {/* Categorized Searchable Site Directory Panel */}
        <SiteDirectoryPanel
          isOpen={isDirectoryOpen}
          activeTab={activeTab}
          onSelectTab={(tabId) => setActiveTab(tabId)}
          onClose={() => setIsDirectoryOpen(false)}
        />

        {/* Workspace Container: Main Viewport + Persistent Desktop Crew Comms Sidebar */}
        <div className="flex-1 max-w-[1440px] w-full mx-auto px-4 md:px-6 pb-12 pt-4">
          <main className="flex-1 min-w-0">
            <Suspense fallback={<ViewLoadingFallback />}>
              {renderActiveView()}
            </Suspense>
          </main>

       </div>

        {/* TimedCarbon site footer */}
        <footer className="w-full border-t border-cyan-500/20 bg-[#02040b] mt-10">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div className="space-y-2"><div className="text-lg font-black italic tracking-[.18em] text-white">TIMED <span className="text-cyan-400">CARBON</span></div><p className="max-w-xs text-xs leading-relaxed text-slate-500">Build your machine. Tune every detail. Own the streets of Neo‑Shinjuku.</p></div>

          </div>
          <div className="border-t border-white/5 py-3 px-4 text-center text-[9px] font-mono tracking-wider text-slate-600">© 2026 TIMED CARBON • NEO-SHINJUKU MOTORSPORT • ALL SYSTEMS ONLINE</div>
        </footer>
      </div>

    </div>
  );
}

type AuthUser = { id: string; username: string; email: string };

function AuthGate() {
  const [authUser, setAuthUser] = useState<AuthUser | null>(null);
  const [checkingSession, setCheckingSession] = useState(true);
  const [authMode, setAuthMode] = useState<"signup" | "login" | null>(null);

  const activateUser = (user: AuthUser) => {
    const activeUserId = localStorage.getItem("timedcarbon_active_user_id");
    if (activeUserId && activeUserId !== user.id) {
      // A previous account's browser cache must never be loaded into this account.
      // Its progress is stored remotely under that account's authenticated user ID.
      Object.keys(localStorage)
        .filter(key => key.startsWith("genesis_") || key.startsWith("timedcarbon_career_"))
        .forEach(key => localStorage.removeItem(key));
    }
    localStorage.setItem("timedcarbon_active_user_id", user.id);
    setAuthUser(user);
  };

  useEffect(() => {
    let active = true;
    fetch("/api/auth/me", { credentials: "same-origin", cache: "no-store" })
      .then(async response => {
        if (!response.ok) throw new Error("No active session");
        const payload = await response.json();
        if (active && payload.user) activateUser(payload.user);
      })
      .catch(() => { if (active) setAuthUser(null); })
      .finally(() => { if (active) setCheckingSession(false); });
    return () => { active = false; };
  }, []);

  const signOut = async () => {
    try { await fetch("/api/auth/logout", { method: "POST", credentials: "same-origin" }); }
    finally { setAuthUser(null); }
  };

  if (checkingSession) {
    return <div className="min-h-screen bg-[#030308] flex items-center justify-center text-cyan-300 font-mono text-xs tracking-widest">CONNECTING TO DRIVER VAULT…</div>;
  }
  if (!authUser) return authMode
    ? <AuthScreen initialMode={authMode} onAuthenticated={activateUser} onBack={() => setAuthMode(null)} />
    : <PublicLandingPage onGetStarted={() => setAuthMode("signup")} onLogin={() => setAuthMode("login")} />;
  return <GameProvider><MainLayout onSignOut={signOut} /></GameProvider>;
}

export default function App() {
  return <AuthGate />;
}
