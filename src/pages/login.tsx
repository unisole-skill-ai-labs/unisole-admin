import React, { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { setCredentials } from "../store/auth-slice";
import { useTheme } from "../context/ThemeContext";
import {
  ArrowRight,
  AlertCircle,
  Sun,
  Moon,
  User,
  Lock,
  Eye,
  EyeOff,
  Loader2,
  Terminal,
} from "lucide-react";

export default function LoginPage() {
  const baseUrl = useSelector((s: any) => s.settings.baseUrl);
  const isAuthenticated = useSelector((s: any) => s.auth.isAuthenticated);
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { theme, toggleTheme } = useTheme();

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const user = useSelector((s: any) => s.auth.user);
  const isSales = user?.role === "SALES" || (user?.designation || "").toUpperCase().includes("SALES");

  useEffect(() => {
    if (isAuthenticated) {
      navigate(isSales ? "/leads" : "/my-work", { replace: true });
    }
  }, [isAuthenticated, isSales, navigate]);

  const handleLogin = async (e?: React.FormEvent) => {
    e?.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const res = await fetch(`${baseUrl}/api/auth/admin-login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: username.trim(), password }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || data.error || `HTTP ${res.status}`);
      }

      const userRoles = [
        data.user?.role,
        ...(Array.isArray(data.user?.roles) ? data.user.roles : []),
        ...(Array.isArray(data.user?.metadata?.roles) ? data.user.metadata.roles : []),
      ];

      const hasStaffPrivileges = userRoles.some((r) =>
        ["SUPER_ADMIN", "ADMIN", "MEMBER", "SALES", "COURSE_MANAGER", "PROGRAM_MANAGER", "MENTOR"].includes(r)
      );

      if (!hasStaffPrivileges) {
        throw new Error("Access denied. Internal staff privileges required.");
      }

      dispatch(setCredentials({ token: data.token, user: data.user }));
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen w-full flex bg-white dark:bg-[#09090B] text-zinc-950 dark:text-zinc-50">
      {/* Left: Pure Monochrome Carbon Architectural Panel */}
      <div className="relative hidden lg:flex lg:w-[54%] flex-col justify-between overflow-hidden bg-[#09090B] text-white p-12 xl:p-16 border-r border-zinc-800/80 select-none">
        {/* Crisp Architectural Line Grid */}
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.08]"
          style={{
            backgroundImage:
              "linear-gradient(to right, rgba(255,255,255,0.5) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.5) 1px, transparent 1px)",
            backgroundSize: "56px 56px",
          }}
        />
        {/* Subtle Radial Spotlight */}
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              "radial-gradient(600px circle at 25% 30%, rgba(255,255,255,0.08), transparent 65%)",
          }}
        />

        {/* Top Brand Row */}
        <div className="relative z-10 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <img
              src="https://res.cloudinary.com/hehmsemf/image/upload/f_auto,q_auto,w_64/v1785299421/Unisole_logo_new_mhqbma.png"
              alt="Unisole"
              className="w-8 h-8 rounded-lg object-contain ring-1 ring-white/20"
            />
            <div className="flex items-center gap-2">
              <span className="font-display font-bold text-base tracking-tight">Unisole</span>
              <span className="rounded border border-white/20 bg-white/5 px-1.5 py-0.5 text-[10px] font-mono uppercase tracking-wider text-zinc-300">
                Ops
              </span>
            </div>
          </div>

          <span className="inline-flex items-center gap-2 text-[11px] font-mono text-zinc-400">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
            Internal Console
          </span>
        </div>

        {/* Center Editorial Headline */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] as const }}
          className="relative z-10 my-auto max-w-lg space-y-6"
        >
          <div className="inline-flex items-center gap-2 text-xs font-mono text-zinc-400 uppercase tracking-widest">
            <Terminal className="w-3.5 h-3.5" />
            <span>Platform Operations</span>
          </div>
          <h1 className="font-display text-4xl xl:text-[50px] font-bold tracking-[-0.035em] leading-[1.04] text-white">
            Every college, cohort &amp; rupee in one view.
          </h1>
          <p className="text-sm text-zinc-400 leading-relaxed max-w-md">
            Internal control plane for admissions CRM, partner campuses, curriculum delivery, certificates, and revenue ledger.
          </p>

          {/* Minimal Carbon Metric Strip */}
          <div className="grid grid-cols-3 gap-4 pt-6 border-t border-white/10">
            {[
              { label: "Workspaces", value: "22 Tools" },
              { label: "Navigation", value: "⌘K Fast" },
              { label: "Access", value: "RBAC" },
            ].map((m) => (
              <div key={m.label}>
                <div className="font-display text-xl font-bold text-white tracking-tight">
                  {m.value}
                </div>
                <div className="text-[11px] font-mono uppercase tracking-wider text-zinc-500 mt-0.5">
                  {m.label}
                </div>
              </div>
            ))}
          </div>
        </motion.div>

        {/* Bottom Footnote */}
        <div className="relative z-10 flex items-center justify-between text-[11px] font-mono text-zinc-500 border-t border-white/10 pt-5">
          <span>Unisole Skill AI Labs Pvt. Ltd.</span>
          <span>Authorized Personnel Only</span>
        </div>
      </div>

      {/* Right: Ultra-Clean Auth Form */}
      <div className="relative flex-1 flex flex-col justify-between p-6 sm:p-10 lg:p-14">
        <div className="flex items-center justify-between">
          <div className="flex lg:hidden items-center gap-2.5">
            <img
              src="https://res.cloudinary.com/hehmsemf/image/upload/f_auto,q_auto,w_64/v1785299421/Unisole_logo_new_mhqbma.png"
              alt="Unisole"
              className="w-7 h-7 rounded-lg object-contain ring-1 ring-zinc-200 dark:ring-zinc-800"
            />
            <span className="font-display font-bold text-sm tracking-tight">Unisole Ops</span>
          </div>

          <button
            onClick={toggleTheme}
            className="ml-auto p-2 rounded-lg border border-zinc-200 dark:border-zinc-800 text-zinc-500 hover:text-zinc-950 dark:hover:text-zinc-50 transition-colors cursor-pointer"
            title="Toggle Dark/Light Mode"
            aria-label="Toggle theme"
          >
            {theme === "dark" ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] as const }}
          className="my-auto w-full max-w-[360px] mx-auto space-y-6"
        >
          <div className="space-y-1.5">
            <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-[-0.025em] text-zinc-950 dark:text-zinc-50">
              Sign in
            </h2>
            <p className="text-sm text-zinc-500 dark:text-zinc-400">
              Enter your staff credentials to access the Operations Console.
            </p>
          </div>

          {error && (
            <div className="p-3 rounded-lg bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/60 text-red-700 dark:text-red-300 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-4">
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300">
                Username
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="Enter username"
                  required
                  autoFocus
                  className="w-full pl-10 pr-3.5 py-2.5 bg-white dark:bg-[#111113] border border-zinc-200 dark:border-zinc-800 rounded-lg text-sm text-zinc-950 dark:text-zinc-50 placeholder:text-zinc-400 transition-colors"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300">
                Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter password"
                  required
                  className="w-full pl-10 pr-10 py-2.5 bg-white dark:bg-[#111113] border border-zinc-200 dark:border-zinc-800 rounded-lg text-sm text-zinc-950 dark:text-zinc-50 placeholder:text-zinc-400 transition-colors"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 p-0.5 cursor-pointer"
                  title={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full mt-2 inline-flex items-center justify-center gap-2 rounded-lg bg-zinc-950 hover:bg-zinc-800 dark:bg-zinc-50 dark:hover:bg-zinc-200 text-white dark:text-zinc-950 py-2.5 px-4 text-sm font-semibold disabled:opacity-50 transition-colors cursor-pointer"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Signing in...</span>
                </>
              ) : (
                <>
                  <span>Continue to Console</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>
        </motion.div>

        <div className="flex items-center justify-between text-[11px] font-mono text-zinc-400 border-t border-zinc-200/70 dark:border-zinc-800/70 pt-4">
          <span>Carbon v2</span>
          <span>Secure Staff Auth</span>
        </div>
      </div>
    </div>
  );
}
