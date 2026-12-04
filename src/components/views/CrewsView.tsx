/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Timed Carbon - Crew Alliances & Social Hub
 */

import React, { useState } from "react";
import { useGame } from "../../context/GameContext";
import RacerAvatar from "../RacerAvatar";
import {
  Shield,
  Users,
  Trophy,
  Map,
  Plus,
  CheckCircle,
  Info,
  UserPlus,
  Send,
  Copy,
  Check,
  Award,
  UserX,
  Swords,
  Search,
  Flag,
  LogOut,
  ArrowRight
} from "lucide-react";
import MobileTabDropdown from "../ui/MobileTabDropdown";

const CREW_EMBLEMS = ["⚡", "💀", "🛡️", "🐉", "🐺", "🏎️", "👑", "🔥", "💎", "🦅", "⚔️", "🌪️"];
const CREW_ACCENT_COLORS = [
  { name: "Electric Purple", hex: "#a855f7" },
  { name: "Cyber Cyan", hex: "#06b6d4" },
  { name: "Acid Emerald", hex: "#10b981" },
  { name: "Solar Gold", hex: "#f59e0b" },
  { name: "Demon Red", hex: "#ef4444" },
  { name: "Sunset Orange", hex: "#f97316" },
  { name: "Hot Pink", hex: "#ec4899" }
];

export default function CrewsView() {
  const {
    crews,
    myCrewId,
    friends,
    crewInvites,
    playerProfile,
    createCrew,
    joinCrew,
    leaveCrew,
    addFriend,
    removeFriend,
    sendCrewInvite,
    acceptCrewInvite,
    declineCrewInvite,
    setActiveTab
  } = useGame();

  const [activeSubTab, setActiveSubTab] = useState<"my-crew" | "create" | "invite" | "friends" | "directory">("my-crew");

  const [newCrewName, setNewCrewName] = useState("");
  const [newCrewTag, setNewCrewTag] = useState("");
  const [newCrewDesc, setNewCrewDesc] = useState("");
  const [selectedEmblem, setSelectedEmblem] = useState("⚡");
  const [selectedColor, setSelectedColor] = useState("#a855f7");
  const [createSuccessMessage, setCreateSuccessMessage] = useState("");

  const [friendUsernameInput, setFriendUsernameInput] = useState("");
  const [friendTagInput, setFriendTagInput] = useState("");
  const [friendFeedback, setFriendFeedback] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const [inviteTargetUser, setInviteTargetUser] = useState("");
  const [inviteSuccessMessage, setInviteSuccessMessage] = useState("");
  const [copiedLink, setCopiedLink] = useState(false);
  const [confirmLeaveCrew, setConfirmLeaveCrew] = useState(false);

  const [friendSearchQuery, setFriendSearchQuery] = useState("");
  const [crewSearchQuery, setCrewSearchQuery] = useState("");

  const myCrew = crews.find((c) => c.id === myCrewId) || (crews.length > 0 ? crews[0] : null);

  const territoryDistricts = [
    { name: "Downtown District", control: "Synthetic Demons", tag: "SDM" },
    { name: "Waterfront & Beachside", control: "Apex Vanguard", tag: "AVG" },
    { name: "Industrial Refinery", control: "Nitrous Outlaws", tag: "NOL" },
    { name: "Southside Slums", control: "Uncontested Outlaws", tag: "OUT" }
  ];

  const handleCreateCrewSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCrewName.trim() || !newCrewTag.trim()) return;

    createCrew(newCrewName.trim(), newCrewTag.trim(), newCrewDesc.trim(), selectedEmblem, selectedColor);
    setCreateSuccessMessage(`Alliance [${newCrewTag.toUpperCase()}] ${newCrewName} has been established.`);
    setActiveSubTab("my-crew");

    setTimeout(() => {
      setCreateSuccessMessage("");
      setNewCrewName("");
      setNewCrewTag("");
      setNewCrewDesc("");
    }, 4000);
  };

  const handleAddFriendSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!friendUsernameInput.trim()) return;

    const success = addFriend(friendUsernameInput.trim(), friendTagInput.trim() || undefined);
    if (success) {
      setFriendFeedback({ type: "success", text: `Driver "${friendUsernameInput}" added to your network.` });
      setFriendUsernameInput("");
      setFriendTagInput("");
    } else {
      setFriendFeedback({ type: "error", text: `Driver "${friendUsernameInput}" is already in your friends list.` });
    }

    setTimeout(() => setFriendFeedback(null), 3500);
  };

  const handleSendInviteSubmit = (username: string) => {
    if (!username.trim() || !myCrew) return;
    sendCrewInvite(username.trim(), myCrew.id);
    setInviteSuccessMessage(`Recruitment invitation sent to ${username}.`);
    setInviteTargetUser("");
    setTimeout(() => setInviteSuccessMessage(""), 3500);
  };

  const handleCopyInviteLink = () => {
    const inviteLink = `https://timedcarbon.race/join-crew?tag=${myCrew?.tag || "AVG"}&commander=${encodeURIComponent(playerProfile.username)}`;
    navigator.clipboard?.writeText(inviteLink);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2500);
  };

  const filteredFriends = friends.filter(
    (f) =>
      f.username.toLowerCase().includes(friendSearchQuery.toLowerCase()) ||
      f.driverTag.toLowerCase().includes(friendSearchQuery.toLowerCase())
  );

  const filteredCrews = crews.filter(
    (c) =>
      c.name.toLowerCase().includes(crewSearchQuery.toLowerCase()) ||
      c.tag.toLowerCase().includes(crewSearchQuery.toLowerCase()) ||
      c.description.toLowerCase().includes(crewSearchQuery.toLowerCase())
  );

  const pendingReceivedInvites = crewInvites.filter(
    (i) => i.toUser.includes("Logan") || i.toUser === playerProfile.username
  );
  const pendingSentInvites = crewInvites.filter((i) => i.fromUser === playerProfile.username);

  return (
    <div className="space-y-6 py-6" id="crews-view-root">
      {/* Header & Sub-Navigation */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-white/10 pb-5">
        <div>
          <h1 className="text-2xl font-black italic text-white uppercase tracking-wider flex items-center gap-2.5">
            <Shield className="w-6 h-6 text-purple-400 shrink-0" />
            <span>Racing Crews &amp; Alliances</span>
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Build racing syndicates, manage your roster, invite drivers, and contest city sectors.
          </p>
        </div>

        <div className="w-full md:hidden">
          <MobileTabDropdown
            id="mobile-crews-tab-select"
            label="Crew Section"
            accent="purple"
            value={activeSubTab}
            onChange={(val) =>
              setActiveSubTab(val as "my-crew" | "create" | "invite" | "friends" | "directory")
            }
            options={[
              { value: "my-crew", label: "My Crew" },
              { value: "create", label: "Create Crew" },
              {
                value: "invite",
                label: pendingReceivedInvites.length > 0 ? `Invites (${pendingReceivedInvites.length} Pending)` : "Invites"
              },
              { value: "friends", label: `Friends (${friends.length})` },
              { value: "directory", label: "All Factions" }
            ]}
          />
        </div>

        <div className="hidden md:flex flex-wrap items-center gap-1 bg-black/50 p-1 rounded-xl border border-white/10 text-xs shrink-0">
          <button
            type="button"
            onClick={() => setActiveSubTab("my-crew")}
            className={`px-3 py-2 rounded-lg font-bold transition-colors flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
              activeSubTab === "my-crew"
                ? "bg-purple-600 text-white"
                : "text-slate-400 hover:text-white"
            }`}
          >
            <Shield className="w-3.5 h-3.5" />
            <span>My Crew</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveSubTab("create")}
            className={`px-3 py-2 rounded-lg font-bold transition-colors flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
              activeSubTab === "create"
                ? "bg-purple-600 text-white"
                : "text-slate-400 hover:text-white"
            }`}
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Create</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveSubTab("invite")}
            className={`px-3 py-2 rounded-lg font-bold transition-colors flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
              activeSubTab === "invite"
                ? "bg-purple-600 text-white"
                : "text-slate-400 hover:text-white"
            }`}
          >
            <Send className="w-3.5 h-3.5" />
            <span>Invites{pendingReceivedInvites.length > 0 ? ` (${pendingReceivedInvites.length})` : ""}</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveSubTab("friends")}
            className={`px-3 py-2 rounded-lg font-bold transition-colors flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
              activeSubTab === "friends"
                ? "bg-purple-600 text-white"
                : "text-slate-400 hover:text-white"
            }`}
          >
            <UserPlus className="w-3.5 h-3.5" />
            <span>Friends ({friends.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveSubTab("directory")}
            className={`px-3 py-2 rounded-lg font-bold transition-colors flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
              activeSubTab === "directory"
                ? "bg-purple-600 text-white"
                : "text-slate-400 hover:text-white"
            }`}
          >
            <Trophy className="w-3.5 h-3.5" />
            <span>All Factions</span>
          </button>
        </div>
      </div>

      {createSuccessMessage && (
        <div className="bg-emerald-950/40 border border-emerald-500/40 rounded-xl p-3.5 text-emerald-300 text-xs flex items-center gap-2.5 font-bold">
          <CheckCircle className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{createSuccessMessage}</span>
        </div>
      )}

      {/* TAB 1: MY CREW & ROSTER */}
      {activeSubTab === "my-crew" && (
        <div className="space-y-6">
          {myCrew ? (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Left: Crew Hero & Roster */}
              <div className="lg:col-span-8 space-y-6">
                <div className="bg-glass rounded-2xl p-5 sm:p-6 border border-white/10 space-y-5">
                  <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                    <div className="flex items-center gap-4">
                      <div className="w-14 h-14 rounded-xl bg-black/60 border border-white/15 flex items-center justify-center text-3xl shrink-0">
                        {myCrew.logoUrl || "⚡"}
                      </div>
                      <div>
                        <div className="flex items-baseline gap-2 flex-wrap">
                          <h2 className="text-xl sm:text-2xl font-black text-white italic">
                            {myCrew.name}
                          </h2>
                          <span className="text-purple-300 font-mono text-xs font-black">
                            [{myCrew.tag}]
                          </span>
                        </div>
                        <p className="text-xs text-slate-400 mt-1 max-w-xl leading-relaxed">
                          {myCrew.description || "Underground motorsport syndicate racing for circuit territory."}
                        </p>
                      </div>
                    </div>

                    <div className="font-mono sm:text-right shrink-0 tabular-nums">
                      <div className="text-[10px] text-slate-400 uppercase">Standing</div>
                      <div className="text-xl font-black text-amber-400">#{myCrew.territoryRank}</div>
                    </div>
                  </div>

                  {/* Flat 4-Column Metrics Strip */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 border-y border-white/10 py-3.5 font-mono">
                    <div>
                      <div className="text-[10px] text-slate-400 uppercase">Members</div>
                      <div className="text-base font-black text-white tabular-nums mt-0.5">
                        {myCrew.membersCount} Drivers
                      </div>
                    </div>
                    <div>
                      <div className="text-[10px] text-slate-400 uppercase">Reputation</div>
                      <div className="text-base font-black text-purple-300 tabular-nums mt-0.5">
                        {myCrew.totalReputation.toLocaleString()} REP
                      </div>
                    </div>
                    <div>
                      <div className="text-[10px] text-slate-400 uppercase">Influence</div>
                      <div className="text-base font-black text-emerald-400 mt-0.5">Zone Leader</div>
                    </div>
                    <div>
                      <div className="text-[10px] text-slate-400 uppercase">Commander</div>
                      <div className="text-sm font-bold text-amber-300 truncate mt-1">
                        {myCrew.leader || playerProfile.username}
                      </div>
                    </div>
                  </div>

                  {/* Quick Actions */}
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setActiveSubTab("invite")}
                        className="px-4 py-2 bg-purple-600 hover:bg-purple-500 text-white font-bold text-xs rounded-lg flex items-center gap-1.5 transition-colors cursor-pointer"
                      >
                        <UserPlus className="w-3.5 h-3.5" />
                        <span>Invite Drivers</span>
                      </button>
                      <button
                        type="button"
                        onClick={handleCopyInviteLink}
                        className="px-3 py-2 bg-white/5 hover:bg-white/10 text-slate-200 font-medium text-xs rounded-lg border border-white/10 flex items-center gap-1.5 transition-colors cursor-pointer"
                      >
                        {copiedLink ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5 text-slate-400" />}
                        <span>{copiedLink ? "Copied" : "Copy Link"}</span>
                      </button>
                    </div>

                    {confirmLeaveCrew ? (
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            leaveCrew();
                            setConfirmLeaveCrew(false);
                          }}
                          className="px-3 py-1.5 bg-red-600 hover:bg-red-500 text-white font-bold text-xs rounded-lg cursor-pointer"
                        >
                          Confirm Leave
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmLeaveCrew(false)}
                          className="px-2.5 py-1.5 bg-white/5 hover:bg-white/10 text-slate-300 text-xs rounded-lg cursor-pointer"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmLeaveCrew(true)}
                        className="px-3 py-1.5 bg-red-950/35 hover:bg-red-900/50 text-red-300 border border-red-500/30 font-medium text-xs rounded-lg flex items-center gap-1.5 transition-colors cursor-pointer"
                      >
                        <LogOut className="w-3.5 h-3.5" />
                        <span>Leave Alliance</span>
                      </button>
                    )}
                  </div>
                </div>

                {/* Member Roster */}
                <div className="bg-glass rounded-2xl p-5 border border-white/10 space-y-4">
                  <div className="flex justify-between items-center border-b border-white/10 pb-3">
                    <h3 className="text-sm font-black text-white uppercase tracking-wider flex items-center gap-2">
                      <Users className="w-4 h-4 text-purple-400" />
                      <span>Active Crew Roster ({myCrew.membersCount})</span>
                    </h3>
                  </div>

                  <div className="divide-y divide-white/10">
                    {[
                      {
                        name: `${playerProfile.username} (You)`,
                        role: myCrew.leader === playerProfile.username ? "Leader" : "Driver",
                        car: "Kestrel 667 GT2 · Twin-Turbo V6",
                        rep: 2500,
                        status: "Online",
                        statusColor: "text-emerald-400",
                        avatar: playerProfile.avatarUrl
                      },
                      {
                        name: "02 Axel",
                        role: "Co-Leader",
                        car: "Kestrel 667 GT2 · 920 HP",
                        rep: 25480,
                        status: "In Race",
                        statusColor: "text-amber-300",
                        avatar: "/avatars/02_axel.jpg"
                      },
                      {
                        name: "03 Kai",
                        role: "Officer",
                        car: "Vettori Spirit Z · V12",
                        rep: 23100,
                        status: "Online",
                        statusColor: "text-emerald-400",
                        avatar: "/avatars/03_kai.jpg"
                      },
                      {
                        name: "05 Razor",
                        role: "Driver",
                        car: "Kyber ZHX · Cyber EV",
                        rep: 19800,
                        status: "Tuning",
                        statusColor: "text-cyan-300",
                        avatar: "/avatars/05_razor.jpg"
                      }
                    ].map((member, idx) => (
                      <div
                        key={idx}
                        className="py-3 first:pt-0 last:pb-0 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <RacerAvatar
                            src={member.avatar}
                            racerName={member.name}
                            size="md"
                            className="w-10 h-10 rounded-xl border border-white/15 shrink-0"
                          />
                          <div className="min-w-0">
                            <div className="flex items-center gap-2 text-xs">
                              <span className="font-black text-white truncate">{member.name}</span>
                              <span className="text-slate-600">·</span>
                              <span className="font-mono text-purple-300 font-semibold">{member.role}</span>
                            </div>
                            <span className="text-[11px] text-slate-400 font-mono block truncate mt-0.5">
                              {member.car}
                            </span>
                          </div>
                        </div>

                        <div className="flex items-center gap-4 text-xs font-mono shrink-0 tabular-nums">
                          <span className="text-purple-300 font-bold">+{member.rep.toLocaleString()} REP</span>
                          <span className={`font-bold ${member.statusColor}`}>{member.status}</span>
                          <button
                            type="button"
                            onClick={() => setActiveTab("track")}
                            title="Challenge to race"
                            className="p-1.5 bg-white/5 hover:bg-white/15 text-slate-300 hover:text-white rounded-lg border border-white/10 transition-colors cursor-pointer"
                          >
                            <Swords className="w-3.5 h-3.5 text-cyan-400" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Right: Territory Influence & Perks */}
              <div className="lg:col-span-4 space-y-5">
                <div className="bg-glass rounded-2xl p-5 border border-white/10 space-y-4">
                  <div className="flex items-center justify-between border-b border-white/10 pb-2.5">
                    <h3 className="text-xs font-black text-white tracking-wider uppercase flex items-center gap-1.5">
                      <Map className="w-4 h-4 text-cyan-400" />
                      <span>Territory Control</span>
                    </h3>
                    <span className="text-[11px] font-mono text-slate-400">4 Sectors</span>
                  </div>

                  <div className="divide-y divide-white/10">
                    {territoryDistricts.map((d) => (
                      <div key={d.name} className="py-3 first:pt-0 last:pb-0">
                        <div className="flex items-center justify-between gap-2">
                          <h4 className="text-xs font-bold text-white">{d.name}</h4>
                          <span className="text-[11px] font-mono text-cyan-300 font-bold">[{d.tag}]</span>
                        </div>
                        <div className="flex items-center justify-between text-[11px] font-mono text-slate-400 mt-1">
                          <span>{d.control}</span>
                          <span className="text-purple-300 font-bold">+15% CR Bonus</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="bg-glass rounded-2xl p-5 border border-white/10 space-y-3">
                  <h4 className="text-xs font-black text-white uppercase tracking-wider">Alliance Perks</h4>
                  <ul className="text-xs text-slate-300 space-y-2 font-mono">
                    <li className="flex items-center gap-2">
                      <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                      <span>+10% Extra CR credits from Sprint heats</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                      <span>Shared Alliance Garage parts discount</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                      <span>Priority staging in tournament queues</span>
                    </li>
                  </ul>
                </div>
              </div>
            </div>
          ) : (
            <div className="bg-glass rounded-2xl p-10 text-center border border-white/10 max-w-xl mx-auto space-y-4">
              <Shield className="w-10 h-10 text-purple-400 mx-auto" />
              <h2 className="text-xl font-black text-white uppercase">No Active Racing Alliance</h2>
              <p className="text-xs text-slate-400 leading-relaxed">
                Form your own street syndicate or join an established crew to unlock territory bonuses.
              </p>
              <div className="flex justify-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => setActiveSubTab("create")}
                  className="px-5 py-2.5 bg-purple-600 hover:bg-purple-500 text-white font-bold text-xs uppercase rounded-xl transition-colors cursor-pointer"
                >
                  Create New Alliance
                </button>
                <button
                  type="button"
                  onClick={() => setActiveSubTab("directory")}
                  className="px-5 py-2.5 bg-white/10 hover:bg-white/15 text-white font-bold text-xs uppercase rounded-xl transition-colors cursor-pointer"
                >
                  Browse Factions
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 2: CREATE CREW */}
      {activeSubTab === "create" && (
        <div className="max-w-3xl mx-auto bg-glass rounded-2xl p-6 border border-white/10 space-y-6">
          <div className="border-b border-white/10 pb-4">
            <h2 className="text-xl font-black text-white uppercase tracking-wider flex items-center gap-2">
              <Plus className="w-5 h-5 text-purple-400" />
              <span>Register New Racing Alliance</span>
            </h2>
            <p className="text-xs text-slate-400 mt-1">
              Choose an alliance name, 3–4 letter tag, emblem seal, and ethos.
            </p>
          </div>

          <form onSubmit={handleCreateCrewSubmit} className="space-y-5">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="md:col-span-2 space-y-1.5">
                <label className="text-xs text-slate-300 font-mono font-bold block">Alliance Name</label>
                <input
                  type="text"
                  value={newCrewName}
                  onChange={(e) => setNewCrewName(e.target.value)}
                  required
                  placeholder="e.g. Skyline Shifters"
                  className="w-full bg-black/50 border border-white/10 focus:border-purple-500 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none placeholder:text-slate-600"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs text-slate-300 font-mono font-bold block">Tag (3–4 Chars)</label>
                <input
                  type="text"
                  maxLength={4}
                  value={newCrewTag}
                  onChange={(e) => setNewCrewTag(e.target.value.toUpperCase())}
                  required
                  placeholder="SKL"
                  className="w-full bg-black/50 border border-white/10 focus:border-purple-500 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none placeholder:text-slate-600 font-mono font-black text-center uppercase tracking-widest"
                />
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-xs text-slate-300 font-mono font-bold block">Emblem Seal</label>
              <div className="flex flex-wrap gap-2">
                {CREW_EMBLEMS.map((emblem) => (
                  <button
                    key={emblem}
                    type="button"
                    onClick={() => setSelectedEmblem(emblem)}
                    className={`w-11 h-11 rounded-xl text-xl flex items-center justify-center transition-colors cursor-pointer ${
                      selectedEmblem === emblem
                        ? "bg-purple-600 text-white border-2 border-white"
                        : "bg-black/50 hover:bg-black/80 border border-white/10 opacity-75 hover:opacity-100"
                    }`}
                  >
                    {emblem}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-xs text-slate-300 font-mono font-bold block">Accent Color</label>
              <div className="flex flex-wrap gap-2.5">
                {CREW_ACCENT_COLORS.map((col) => (
                  <button
                    key={col.hex}
                    type="button"
                    onClick={() => setSelectedColor(col.hex)}
                    className={`flex items-center gap-2 px-3 py-1.5 rounded-lg border text-xs font-mono font-bold transition-colors cursor-pointer ${
                      selectedColor === col.hex
                        ? "border-white bg-white/15 text-white"
                        : "border-white/10 text-slate-400 hover:text-white"
                    }`}
                  >
                    <span className="w-3 h-3 rounded-full" style={{ backgroundColor: col.hex }} />
                    <span>{col.name}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs text-slate-300 font-mono font-bold block">Alliance Ethos</label>
              <textarea
                value={newCrewDesc}
                onChange={(e) => setNewCrewDesc(e.target.value)}
                rows={3}
                placeholder="State your syndicate rules or racing focus..."
                className="w-full bg-black/50 border border-white/10 focus:border-purple-500 rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none resize-none placeholder:text-slate-600 leading-relaxed"
              />
            </div>

            <div className="border-t border-white/10 pt-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-2.5 text-xs text-purple-200">
                <Award className="w-4 h-4 text-amber-400 shrink-0" />
                <span>Founding bonus: +2,500 Alliance Rep &amp; Commander status</span>
              </div>

              <button
                type="submit"
                id="btn-confirm-create-crew"
                className="px-6 py-3 bg-purple-600 hover:bg-purple-500 text-white font-black text-xs uppercase tracking-wider rounded-xl transition-colors cursor-pointer whitespace-nowrap"
              >
                Create Alliance
              </button>
            </div>
          </form>
        </div>
      )}

      {/* TAB 3: INVITES */}
      {activeSubTab === "invite" && (
        <div className="space-y-6 max-w-5xl mx-auto">
          <div className="bg-glass rounded-2xl p-6 border border-white/10 space-y-5">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-white/10 pb-4">
              <div>
                <h2 className="text-lg font-black text-white uppercase tracking-wider flex items-center gap-2">
                  <Send className="w-5 h-5 text-cyan-400" />
                  <span>Recruit Drivers</span>
                </h2>
                <p className="text-xs text-slate-400 mt-0.5">
                  Dispatch invitations directly by gamer tag or invite friends from your network.
                </p>
              </div>

              {myCrew && (
                <div className="text-xs font-mono text-purple-300 font-bold">
                  {myCrew.logoUrl} Inviting to [{myCrew.tag}] {myCrew.name}
                </div>
              )}
            </div>

            {inviteSuccessMessage && (
              <div className="bg-emerald-950/40 border border-emerald-500/40 rounded-xl p-3 text-emerald-300 text-xs flex items-center gap-2 font-bold">
                <CheckCircle className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>{inviteSuccessMessage}</span>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
              <div className="md:col-span-8 flex gap-2">
                <div className="relative flex-1">
                  <UserPlus className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={inviteTargetUser}
                    onChange={(e) => setInviteTargetUser(e.target.value)}
                    placeholder="Enter gamer tag or username..."
                    className="w-full bg-black/50 border border-white/10 focus:border-cyan-400 rounded-xl pl-10 pr-4 py-2.5 text-xs text-white focus:outline-none"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => handleSendInviteSubmit(inviteTargetUser)}
                  disabled={!inviteTargetUser.trim()}
                  className="px-5 py-2.5 bg-cyan-500 hover:bg-cyan-400 disabled:opacity-40 text-black font-black text-xs uppercase rounded-xl transition-colors flex items-center gap-1.5 shrink-0 cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Send</span>
                </button>
              </div>

              <div className="md:col-span-4">
                <button
                  type="button"
                  onClick={handleCopyInviteLink}
                  className="w-full py-2.5 bg-white/5 hover:bg-white/10 border border-white/10 text-purple-200 font-bold text-xs rounded-xl flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  {copiedLink ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedLink ? "Link Copied" : "Copy Invite Link"}</span>
                </button>
              </div>
            </div>

            <div className="space-y-3 border-t border-white/10 pt-4">
              <div className="text-xs text-slate-400 font-mono font-bold uppercase">
                Quick-Invite Network Friends
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                {friends.map((friend) => (
                  <div
                    key={friend.id}
                    className="bg-black/40 p-3 rounded-xl border border-white/10 flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <RacerAvatar
                        src={friend.avatarUrl}
                        racerName={friend.username}
                        size="sm"
                        className="w-8 h-8 rounded-lg shrink-0 border border-white/10"
                      />
                      <div className="min-w-0">
                        <span className="text-xs font-bold text-white block truncate">{friend.username}</span>
                        <span className="text-[11px] text-slate-400 font-mono">{friend.driverTag}</span>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleSendInviteSubmit(friend.username)}
                      className="px-2.5 py-1 bg-white/10 hover:bg-purple-600 text-white font-bold text-[11px] uppercase rounded-lg transition-colors shrink-0 cursor-pointer"
                    >
                      Invite
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-glass rounded-2xl p-5 border border-white/10 space-y-4">
              <div className="flex justify-between items-center border-b border-white/10 pb-2.5">
                <h3 className="text-xs font-black text-white uppercase tracking-wider flex items-center gap-2">
                  <Flag className="w-4 h-4 text-purple-400" />
                  <span>Incoming Summons ({pendingReceivedInvites.length})</span>
                </h3>
              </div>

              {pendingReceivedInvites.length > 0 ? (
                <div className="divide-y divide-white/10">
                  {pendingReceivedInvites.map((invite) => (
                    <div key={invite.id} className="py-3 first:pt-0 last:pb-0 space-y-2.5">
                      <div>
                        <div className="flex items-center gap-1.5">
                          <span className="text-xs font-bold text-white">{invite.crewName}</span>
                          <span className="text-xs text-purple-300 font-mono font-bold">[{invite.crewTag}]</span>
                        </div>
                        <span className="text-[11px] text-slate-400 block mt-0.5">
                          Invited by {invite.fromUser} · {invite.timestamp}
                        </span>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => acceptCrewInvite(invite.id)}
                          className="flex-1 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs uppercase rounded-lg flex items-center justify-center gap-1 transition-colors cursor-pointer"
                        >
                          <Check className="w-3.5 h-3.5" />
                          <span>Accept</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => declineCrewInvite(invite.id)}
                          className="px-3 py-1.5 bg-white/10 hover:bg-white/15 text-slate-300 font-bold text-xs uppercase rounded-lg transition-colors cursor-pointer"
                        >
                          Decline
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="py-6 text-center text-slate-500 text-xs font-mono">
                  No incoming crew invitations.
                </div>
              )}
            </div>

            <div className="bg-glass rounded-2xl p-5 border border-white/10 space-y-4">
              <div className="flex justify-between items-center border-b border-white/10 pb-2.5">
                <h3 className="text-xs font-black text-white uppercase tracking-wider flex items-center gap-2">
                  <Send className="w-4 h-4 text-cyan-400" />
                  <span>Sent Invitations ({pendingSentInvites.length})</span>
                </h3>
              </div>

              {pendingSentInvites.length > 0 ? (
                <div className="divide-y divide-white/10">
                  {pendingSentInvites.map((invite) => (
                    <div key={invite.id} className="py-3 first:pt-0 last:pb-0 flex justify-between items-center gap-2">
                      <div>
                        <span className="text-xs font-bold text-white block">To: {invite.toUser}</span>
                        <span className="text-[11px] text-slate-400 font-mono">
                          {invite.crewName} [{invite.crewTag}] · {invite.timestamp}
                        </span>
                      </div>
                      <span className="text-xs text-amber-300 font-mono font-bold uppercase shrink-0">
                        {invite.status}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="py-6 text-center text-slate-500 text-xs font-mono">
                  No outgoing invitations sent.
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: FRIENDS */}
      {activeSubTab === "friends" && (
        <div className="space-y-6 max-w-5xl mx-auto">
          <div className="bg-glass rounded-2xl p-5 sm:p-6 border border-white/10 space-y-4">
            <div className="border-b border-white/10 pb-3">
              <h2 className="text-lg font-black text-white uppercase tracking-wider flex items-center gap-2">
                <UserPlus className="w-5 h-5 text-purple-400" />
                <span>Add Friends</span>
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Connect with racers by username or driver tag to challenge heats and crew up.
              </p>
            </div>

            {friendFeedback && (
              <div
                className={`p-3 rounded-xl text-xs font-bold flex items-center gap-2 ${
                  friendFeedback.type === "success"
                    ? "bg-emerald-950/40 border border-emerald-500/40 text-emerald-300"
                    : "bg-red-950/40 border border-red-500/40 text-red-300"
                }`}
              >
                {friendFeedback.type === "success" ? (
                  <CheckCircle className="w-4 h-4 text-emerald-400" />
                ) : (
                  <Info className="w-4 h-4 text-red-400" />
                )}
                <span>{friendFeedback.text}</span>
              </div>
            )}

            <form onSubmit={handleAddFriendSubmit} className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-center">
              <div className="sm:col-span-7">
                <input
                  type="text"
                  value={friendUsernameInput}
                  onChange={(e) => setFriendUsernameInput(e.target.value)}
                  required
                  placeholder="Driver username or pilot tag..."
                  className="w-full bg-black/50 border border-white/10 focus:border-purple-500 rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none placeholder:text-slate-600"
                />
              </div>
              <div className="sm:col-span-3">
                <input
                  type="text"
                  value={friendTagInput}
                  onChange={(e) => setFriendTagInput(e.target.value)}
                  placeholder="Tag (e.g. #VEL-01)"
                  className="w-full bg-black/50 border border-white/10 focus:border-purple-500 rounded-xl px-3 py-2.5 text-xs text-white focus:outline-none placeholder:text-slate-600 font-mono text-center"
                />
              </div>
              <div className="sm:col-span-2">
                <button
                  type="submit"
                  className="w-full py-2.5 bg-purple-600 hover:bg-purple-500 text-white font-bold text-xs uppercase rounded-xl transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <UserPlus className="w-3.5 h-3.5" />
                  <span>Add</span>
                </button>
              </div>
            </form>
          </div>

          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
            <span className="text-xs font-bold text-white uppercase font-mono">
              Friends Roster ({filteredFriends.length})
            </span>

            <div className="relative w-full sm:w-64">
              <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={friendSearchQuery}
                onChange={(e) => setFriendSearchQuery(e.target.value)}
                placeholder="Search friends..."
                className="w-full bg-black/50 border border-white/10 rounded-lg pl-8 pr-3 py-1.5 text-xs text-white placeholder:text-slate-600 focus:outline-none focus:border-purple-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredFriends.map((friend) => (
              <div
                key={friend.id}
                className="bg-glass rounded-2xl p-4 border border-white/10 hover:border-purple-500/40 transition-colors space-y-3"
              >
                <div className="flex justify-between items-start gap-2">
                  <div className="flex items-center gap-3 min-w-0">
                    <RacerAvatar
                      src={friend.avatarUrl}
                      racerName={friend.username}
                      size="md"
                      className="w-11 h-11 rounded-xl border border-white/15 shrink-0"
                    />
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="text-sm font-black text-white truncate">{friend.username}</span>
                        <span className="text-xs text-purple-300 font-mono font-bold">{friend.driverTag}</span>
                      </div>
                      <span className="text-[11px] text-slate-400 font-mono block mt-0.5 tabular-nums">
                        {friend.status} · Lvl {friend.level} · {friend.rep.toLocaleString()} REP
                      </span>
                    </div>
                  </div>

                  <span className="text-xs font-mono font-bold text-purple-300 shrink-0">
                    {friend.crewTag ? `[${friend.crewTag}]` : "Free Agent"}
                  </span>
                </div>

                <div className="text-xs font-mono text-slate-400">
                  Main Machine: <span className="text-cyan-300 font-semibold">{friend.favoriteCar}</span>
                </div>

                <div className="flex items-center justify-between gap-2 border-t border-white/10 pt-3 text-xs">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleSendInviteSubmit(friend.username)}
                      className="px-3 py-1.5 bg-purple-600 hover:bg-purple-500 text-white font-bold text-[11px] uppercase rounded-lg flex items-center gap-1 transition-colors cursor-pointer"
                    >
                      <UserPlus className="w-3 h-3" />
                      <span>Invite</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveTab("track")}
                      className="px-3 py-1.5 bg-cyan-500/20 hover:bg-cyan-500/30 text-cyan-200 font-bold text-[11px] uppercase rounded-lg flex items-center gap-1 transition-colors cursor-pointer"
                    >
                      <Swords className="w-3 h-3" />
                      <span>Challenge</span>
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => removeFriend(friend.id)}
                    title="Remove friend"
                    className="p-1.5 text-slate-500 hover:text-red-400 transition-colors cursor-pointer"
                  >
                    <UserX className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 5: ALL FACTIONS DIRECTORY */}
      {activeSubTab === "directory" && (
        <div className="space-y-5">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
            <div>
              <h2 className="text-sm font-black text-white uppercase tracking-wider flex items-center gap-2">
                <Trophy className="w-4 h-4 text-amber-400" />
                <span>Registered Racing Factions ({crews.length})</span>
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">Official city standings and faction directory</p>
            </div>

            <div className="relative w-full sm:w-64">
              <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={crewSearchQuery}
                onChange={(e) => setCrewSearchQuery(e.target.value)}
                placeholder="Search alliances..."
                className="w-full bg-black/50 border border-white/10 rounded-lg pl-8 pr-3 py-1.5 text-xs text-white placeholder:text-slate-600 focus:outline-none focus:border-purple-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredCrews.map((crew) => {
              const isMyCurrent = myCrewId === crew.id;

              return (
                <div
                  key={crew.id}
                  className="bg-glass rounded-2xl p-5 border border-white/10 hover:border-purple-400/40 transition-colors space-y-4"
                >
                  <div className="flex justify-between items-start gap-3">
                    <div className="flex items-start gap-3 min-w-0">
                      <span className="text-2xl shrink-0">{crew.logoUrl}</span>
                      <div className="min-w-0">
                        <div className="flex items-baseline gap-2 flex-wrap">
                          <h3 className="text-base font-black text-white truncate">{crew.name}</h3>
                          <span className="text-xs text-purple-300 font-mono font-bold">[{crew.tag}]</span>
                        </div>
                        <p className="text-xs text-slate-400 mt-1 leading-relaxed">{crew.description}</p>
                      </div>
                    </div>

                    <div className="text-right font-mono text-xs shrink-0 tabular-nums">
                      <span className="text-[10px] text-slate-500 block uppercase">Rank</span>
                      <span className="text-amber-300 font-black">#{crew.territoryRank}</span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between border-t border-white/10 pt-3 text-xs font-mono text-slate-400 gap-2 tabular-nums">
                    <div>
                      <span>{crew.membersCount} Drivers</span>
                      <span className="text-slate-600 mx-2">·</span>
                      <span className="text-purple-300 font-bold">{crew.totalReputation.toLocaleString()} REP</span>
                    </div>

                    {isMyCurrent ? (
                      <span className="text-purple-300 font-bold text-xs uppercase">Your Alliance</span>
                    ) : (
                      <button
                        type="button"
                        id={`btn-join-crew-${crew.id}`}
                        onClick={() => {
                          joinCrew(crew.id);
                          setActiveSubTab("my-crew");
                        }}
                        className="px-3.5 py-1.5 bg-purple-600 hover:bg-purple-500 text-white font-bold text-xs uppercase rounded-lg transition-colors flex items-center gap-1 cursor-pointer"
                      >
                        <span>Join Alliance</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
