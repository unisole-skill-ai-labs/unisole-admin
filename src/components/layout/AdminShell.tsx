import React, { useEffect, useState, useRef } from "react";
import { NavLink, Outlet, useLocation } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { logout } from "../../store/auth-slice";
import { useTheme } from "../../context/ThemeContext";
import { useGetLeaderRadarQuery } from "../../store";
import { hasPermission } from "../../utils/permissions";
import AdminCommandPalette from "../ui/AdminCommandPalette";
import {
  LayoutDashboard,
  Compass,
  BookOpen,
  GraduationCap,
  Users,
  CreditCard,
  LogOut,
  Sun,
  Moon,
  Menu,
  X,
  ChevronDown,
  Sparkles,
  UsersRound,
  CalendarCheck,
  Folder,
  Award,
  PhoneCall,
  ListTodo,
  ClipboardList,
  Search,
} from "lucide-react";
import { formatPhone } from "../../utils/formatters";

type NavItem = {
  label: string;
  to: string;
  icon: React.ComponentType<{ className?: string }>;
  end?: boolean;
  match?: (pathname: string) => boolean;
  badge?: string;
};

export default function AdminShell() {
  const user = useSelector((s: any) => s.auth.user);
  const baseUrl = useSelector((s: any) => s.settings.baseUrl);
  const dispatch = useDispatch();
  const location = useLocation();
  const { theme, toggleTheme } = useTheme();

  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [cmdOpen, setCmdOpen] = useState(false);
  const profileDropdownRef = useRef<HTMLDivElement>(null);

  const { data: radarRes } = useGetLeaderRadarQuery(baseUrl, {
    pollingInterval: 60000,
  });
  const radar = radarRes?.data || null;

  const isSuperAdmin = user?.role === "SUPER_ADMIN";
  const isAdmin = user?.role === "ADMIN" || isSuperAdmin;
  const isMember = user?.role === "MEMBER";
  const isSales = user?.role === "SALES" || (user?.designation || "").toUpperCase().includes("SALES");

  const canViewMyWork = !isSales && (hasPermission(user, "my_work:view") || true);
  const canViewWorkSole = !isSales && (hasPermission(user, "worksole:manage") || isSuperAdmin);
  const canViewTeam = !isSales && (hasPermission(user, "team:view") || hasPermission(user, "team:manage") || isSuperAdmin);
  const canViewLeads = hasPermission(user, "leads:view") || hasPermission(user, "leads:manage") || isSuperAdmin;
  const canViewDashboard = !isSales && (hasPermission(user, "analytics:view") || isSuperAdmin || isAdmin);
  const canViewPathways = !isSales && (hasPermission(user, "curriculum:view") || hasPermission(user, "curriculum:manage") || isSuperAdmin);
  const canViewCurriculum = !isSales && (hasPermission(user, "curriculum:view") || hasPermission(user, "curriculum:manage") || isSuperAdmin);
  const canViewColleges = !isSales && (hasPermission(user, "colleges:view") || hasPermission(user, "colleges:manage") || isSuperAdmin);
  const canViewPresentations = !isSales && (hasPermission(user, "presentations:manage") || isSuperAdmin);
  const canViewStudents = !isSales && (hasPermission(user, "students:manage") || isSuperAdmin);
  const canViewSurveys = !isSales && (hasPermission(user, "surveys:view") || isSuperAdmin || isAdmin);
  const canViewPayments = !isSales && hasPermission(user, "payments:view");

  useEffect(() => {
    setMobileSidebarOpen(false);
    setProfileOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (profileDropdownRef.current && !profileDropdownRef.current.contains(event.target as Node)) {
        setProfileOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const sections: { title: string; dot?: boolean; items: NavItem[] }[] = [
    {
      title: "Workspace",
      dot: Boolean(radar?.blockedCount),
      items: [
        ...(canViewMyWork ? [{ label: "My Work", to: "/my-work", icon: ListTodo }] : []),
        ...(canViewMyWork ? [{ label: "Calendar", to: "/calendar", icon: CalendarCheck }] : []),
        ...(canViewWorkSole
          ? [{ label: "WorkSole Projects", to: "/worksole", icon: Folder, match: (p: string) => p.startsWith("/worksole") }]
          : []),
        ...(canViewTeam ? [{ label: "Team & Roles", to: "/team", icon: UsersRound }] : []),
      ],
    },
    {
      title: "Growth & Campus",
      items: [
        ...(canViewLeads
          ? [{ label: "Leads (CRM)", to: "/leads", icon: PhoneCall, match: (p: string) => p.startsWith("/leads") }]
          : []),
        ...(canViewColleges
          ? [{ label: "Colleges", to: "/colleges", icon: GraduationCap, match: (p: string) => p.startsWith("/colleges") }]
          : []),
        ...(canViewStudents ? [{ label: "Students", to: "/students", icon: Users }] : []),
        ...(canViewStudents ? [{ label: "Certificates", to: "/certificates", icon: Award }] : []),
        ...(canViewPresentations
          ? [{ label: "Roadshow Decks", to: "/presentations", icon: Sparkles, match: (p: string) => p.startsWith("/presentations") }]
          : []),
      ],
    },
    {
      title: "Academics",
      items: [
        ...(canViewDashboard ? [{ label: "Overview", to: "/dashboard", icon: LayoutDashboard, end: true }] : []),
        ...(canViewPathways ? [{ label: "Pathways", to: "/pathways", icon: Compass }] : []),
        ...(canViewPathways ? [{ label: "Internships", to: "/internship-courses", icon: BookOpen }] : []),
        ...(canViewCurriculum ? [{ label: "Curriculum", to: "/curriculum", icon: BookOpen }] : []),
      ],
    },
    {
      title: "Operations",
      items: [
        ...(canViewSurveys
          ? [{
              label: "Forms",
              to: "/forms",
              icon: ClipboardList,
              match: (p: string) => p.startsWith("/forms") || p.startsWith("/surveys"),
            }]
          : []),
        ...(canViewPayments ? [{ label: "Payments", to: "/payments", icon: CreditCard }] : []),
      ],
    },
  ].filter((sec) => sec.items.length > 0);

  return (
    <div className="min-h-screen flex bg-[#FAFAFA] dark:bg-[#09090B] text-zinc-950 dark:text-zinc-50 antialiased">
      <AdminCommandPalette open={cmdOpen} onOpenChange={setCmdOpen} />

      {/* Mobile Backdrop */}
      {mobileSidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/55 backdrop-blur-[2px] lg:hidden"
          onClick={() => setMobileSidebarOpen(false)}
        />
      )}

      {/* Left Carbon Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-60 flex flex-col bg-white dark:bg-[#0D0D0F] border-r border-zinc-200 dark:border-zinc-800/90 lg:sticky lg:top-0 lg:h-screen transition-transform duration-200 select-none ${
          mobileSidebarOpen ? "translate-x-0 shadow-2xl" : "-translate-x-full lg:translate-x-0"
        }`}
      >
        {/* Brand */}
        <div className="h-14 px-4 border-b border-zinc-200/80 dark:border-zinc-800/80 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <img
              src="https://res.cloudinary.com/hehmsemf/image/upload/f_auto,q_auto,w_64/v1785299421/Unisole_logo_new_mhqbma.png"
              alt="Unisole"
              className="w-7 h-7 rounded-md object-contain ring-1 ring-zinc-200 dark:ring-zinc-800 shrink-0"
            />
            <div className="flex items-center gap-1.5 min-w-0">
              <span className="font-display font-bold text-sm tracking-tight text-zinc-950 dark:text-zinc-50 truncate">
                Unisole
              </span>
              <span className="rounded border border-zinc-200 dark:border-zinc-700 bg-zinc-100 dark:bg-zinc-900 px-1.5 py-0.5 text-[9px] font-mono font-semibold uppercase tracking-wider text-zinc-600 dark:text-zinc-400">
                Ops
              </span>
            </div>
          </div>
          <button
            onClick={() => setMobileSidebarOpen(false)}
            className="lg:hidden p-1.5 rounded-md text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Command Jump Trigger */}
        <div className="px-3 pt-3 shrink-0">
          <button
            type="button"
            onClick={() => setCmdOpen(true)}
            className="w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/70 hover:bg-zinc-100 dark:hover:bg-zinc-800/80 text-xs text-zinc-500 transition-colors cursor-pointer"
          >
            <span className="flex items-center gap-2 truncate">
              <Search className="w-3.5 h-3.5 shrink-0" />
              <span>Jump to...</span>
            </span>
            <kbd className="rounded border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-950 px-1.5 py-0.5 text-[10px] font-mono text-zinc-400">
              ⌘K
            </kbd>
          </button>
        </div>

        {/* Nav Sections */}
        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
          {sections.map((section) => (
            <div key={section.title} className="space-y-0.5">
              <div className="px-2.5 pb-1.5 flex items-center justify-between">
                <span className="text-[10px] font-mono font-semibold uppercase tracking-wider text-zinc-400 dark:text-zinc-500">
                  {section.title}
                </span>
                {section.dot && <span className="w-1.5 h-1.5 rounded-full bg-red-500 animate-pulse" />}
              </div>

              {section.items.map((item) => {
                const Icon = item.icon;
                const customActive = item.match ? item.match(location.pathname) : false;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.end}
                    className={({ isActive }) => {
                      const active = isActive || customActive;
                      return `relative flex items-center gap-2.5 px-2.5 py-1.5 rounded-lg text-[13px] transition-colors duration-100 ${
                        active
                          ? "bg-zinc-950 text-white dark:bg-zinc-100 dark:text-zinc-950 font-semibold"
                          : "text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-zinc-100 hover:bg-zinc-100/80 dark:hover:bg-zinc-800/50 font-medium"
                      }`;
                    }}
                  >
                    <Icon className="w-4 h-4 stroke-[1.8] shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </NavLink>
                );
              })}
            </div>
          ))}
        </nav>

        {/* Bottom Profile Summary */}
        <div className="p-3 border-t border-zinc-200/80 dark:border-zinc-800/80 shrink-0">
          <button
            onClick={() => dispatch(logout())}
            className="w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg text-xs font-medium text-zinc-600 dark:text-zinc-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors cursor-pointer"
          >
            <span className="flex items-center gap-2 truncate">
              <LogOut className="w-3.5 h-3.5 shrink-0" />
              <span>Sign out</span>
            </span>
            <span className="text-[10px] font-mono text-zinc-400 truncate max-w-[90px]">
              {user?.username || ""}
            </span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col min-h-screen">
        {/* Sticky Frosted Carbon Topbar */}
        <header className="sticky top-0 z-30 h-14 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-3 border-b border-zinc-200/80 dark:border-zinc-800/80 bg-[#FAFAFA]/85 dark:bg-[#09090B]/85 backdrop-blur-xl">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setMobileSidebarOpen((prev) => !prev)}
              className="lg:hidden p-1.5 -ml-1.5 rounded-lg text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800"
              aria-label="Toggle navigation"
            >
              <Menu className="w-5 h-5" />
            </button>
            <span className="text-xs font-mono text-zinc-500 truncate">
              Unisole / Operations Console
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setCmdOpen(true)}
              className="hidden sm:inline-flex items-center gap-2 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111113] px-3 py-1.5 text-xs text-zinc-500 hover:text-zinc-950 dark:hover:text-zinc-100 transition-colors cursor-pointer"
            >
              <Search className="w-3.5 h-3.5" />
              <span>Search</span>
              <kbd className="rounded bg-zinc-100 dark:bg-zinc-800 px-1.5 py-0.5 text-[10px] font-mono">
                ⌘K
              </kbd>
            </button>

            <button
              onClick={toggleTheme}
              aria-label="Toggle Theme"
              className="p-2 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111113] text-zinc-500 hover:text-zinc-950 dark:hover:text-zinc-50 transition-colors cursor-pointer"
            >
              {theme === "dark" ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            <div className="relative" ref={profileDropdownRef}>
              <button
                onClick={() => setProfileOpen((prev) => !prev)}
                className="flex items-center gap-2 pl-1 pr-2 py-1 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111113] hover:border-zinc-300 dark:hover:border-zinc-700 transition-colors cursor-pointer"
              >
                <div className="w-6 h-6 rounded-md bg-zinc-950 dark:bg-zinc-100 text-white dark:text-zinc-950 text-[11px] font-bold flex items-center justify-center">
                  {(user?.name || user?.phone || "A").charAt(0).toUpperCase()}
                </div>
                <span className="hidden sm:inline text-xs font-medium text-zinc-900 dark:text-zinc-100 max-w-[100px] truncate">
                  {user?.name || "Admin"}
                </span>
                <ChevronDown className="w-3.5 h-3.5 text-zinc-400" />
              </button>

              {profileOpen && (
                <div className="absolute right-0 mt-2 w-56 bg-white dark:bg-[#111113] rounded-xl shadow-2xl border border-zinc-200 dark:border-zinc-800 p-1.5 z-50">
                  <div className="px-3 py-2 border-b border-zinc-100 dark:border-zinc-800">
                    <p className="text-xs font-semibold text-zinc-950 dark:text-zinc-50 truncate">
                      {user?.name || "Internal Staff"}
                    </p>
                    <p className="text-[11px] text-zinc-500 font-mono truncate">
                      {user?.phone ? formatPhone(user.phone) : user?.username || "Staff"}
                    </p>
                    <span className="inline-block mt-1.5 px-1.5 py-0.5 rounded text-[10px] font-mono font-semibold bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300">
                      {isSuperAdmin ? "SUPER ADMIN" : user?.designation || (isMember ? "MEMBER" : "ADMIN")}
                    </span>
                  </div>
                  <button
                    onClick={() => dispatch(logout())}
                    className="w-full mt-1 flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-medium text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors cursor-pointer"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span>Sign out</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8">
          <div className="max-w-7xl mx-auto">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}
