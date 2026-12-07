import React, { useState } from "react";

type AuthUser = { id: string; username: string; email: string };
type Props = { onAuthenticated: (user: AuthUser) => void; onBack?: () => void; initialMode?: "login" | "signup" };

export default function AuthScreen({ onAuthenticated, onBack, initialMode = "signup" }: Props) {
  const [mode, setMode] = useState<"login" | "signup">(initialMode);
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setError("");
    setBusy(true);
    try {
      const response = await fetch(`/api/auth/${mode === "signup" ? "register" : "login"}`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({ username, email, password })
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error || "Authentication failed.");
      onAuthenticated(payload.user);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to connect. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="min-h-screen bg-[#030308] text-slate-100 relative overflow-hidden flex items-center justify-center px-4 py-10">
      <div className="absolute inset-0 pointer-events-none opacity-25" style={{ backgroundImage: "linear-gradient(rgba(34,211,238,.08) 1px, transparent 1px), linear-gradient(90deg, rgba(34,211,238,.08) 1px, transparent 1px)", backgroundSize: "42px 42px" }} />
      <div className="absolute -top-40 -right-20 w-96 h-96 rounded-full bg-cyan-500/10 blur-3xl pointer-events-none" />
      <div className="absolute -bottom-40 -left-20 w-96 h-96 rounded-full bg-fuchsia-500/10 blur-3xl pointer-events-none" />
      <section className="relative z-10 w-full max-w-md border border-white/10 bg-[#090b14]/95 rounded-2xl p-6 sm:p-8 shadow-2xl">
        {onBack && <button type="button" onClick={onBack} className="mb-5 text-xs font-bold uppercase tracking-wider text-cyan-300 hover:text-cyan-200">← Back to Timed Carbon</button>}
        <div className="text-center mb-8">
          <div className="mx-auto mb-4 w-12 h-12 rounded-xl border border-cyan-400/40 bg-cyan-400/10 flex items-center justify-center text-cyan-300 font-black text-xl">TC</div>
          <p className="text-xs tracking-[.35em] text-cyan-300 font-mono mb-2">TIMED CARBON</p>
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight">{mode === "signup" ? "CREATE YOUR DRIVER ID" : "WELCOME BACK"}</h1>
          <p className="text-sm text-slate-400 mt-2">Sign in to enter the grid and build your garage.</p>
        </div>
        <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-black/40 border border-white/10 mb-6">
          <button type="button" onClick={() => { setMode("signup"); setError(""); }} className={`rounded-lg py-2.5 text-xs font-bold tracking-wider ${mode === "signup" ? "bg-cyan-500 text-slate-950" : "text-slate-400 hover:text-white"}`}>SIGN UP</button>
          <button type="button" onClick={() => { setMode("login"); setError(""); }} className={`rounded-lg py-2.5 text-xs font-bold tracking-wider ${mode === "login" ? "bg-cyan-500 text-slate-950" : "text-slate-400 hover:text-white"}`}>LOG IN</button>
        </div>
        <form onSubmit={submit} className="space-y-4">
          {mode === "signup" && <label className="block text-xs font-mono text-slate-400 tracking-wider">DRIVER NAME<input value={username} onChange={e => setUsername(e.target.value)} autoComplete="username" minLength={3} maxLength={24} required className="mt-2 w-full rounded-xl border border-white/10 bg-black/40 px-4 py-3 text-sm text-white outline-none focus:border-cyan-400" placeholder="Choose a driver name" /></label>}
          <label className="block text-xs font-mono text-slate-400 tracking-wider">EMAIL ADDRESS<input type="email" value={email} onChange={e => setEmail(e.target.value)} autoComplete="email" required className="mt-2 w-full rounded-xl border border-white/10 bg-black/40 px-4 py-3 text-sm text-white outline-none focus:border-cyan-400" placeholder="you@example.com" /></label>
          <label className="block text-xs font-mono text-slate-400 tracking-wider">PASSWORD<input type="password" value={password} onChange={e => setPassword(e.target.value)} autoComplete={mode === "signup" ? "new-password" : "current-password"} minLength={mode === "signup" ? 10 : 1} required className="mt-2 w-full rounded-xl border border-white/10 bg-black/40 px-4 py-3 text-sm text-white outline-none focus:border-cyan-400" placeholder={mode === "signup" ? "At least 10 characters" : "Your password"} /></label>
          {error && <p role="alert" className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-sm text-red-300">{error}</p>}
          <button disabled={busy} className="w-full rounded-xl bg-cyan-400 hover:bg-cyan-300 disabled:opacity-60 text-slate-950 font-black tracking-widest py-3.5 transition-colors">{busy ? "PLEASE WAIT…" : mode === "signup" ? "CREATE ACCOUNT" : "LOG IN"}</button>
        </form>
        <p className="text-[11px] text-slate-500 text-center mt-6">Your driver account is secured with an encrypted password hash and a private sign-in session.</p>
      </section>
    </main>
  );
}
