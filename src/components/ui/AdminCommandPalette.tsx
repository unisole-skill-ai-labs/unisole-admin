import React, { useEffect, useState } from "react";
import { Command } from "cmdk";
import { useNavigate } from "react-router-dom";
import {
  LayoutDashboard,
  ListTodo,
  CalendarCheck,
  Folder,
  UsersRound,
  PhoneCall,
  Compass,
  BookOpen,
  GraduationCap,
  Sparkles,
  Users,
  Award,
  ClipboardList,
  CreditCard,
  Search,
  Sun,
  Moon,
} from "lucide-react";
import { useTheme } from "../../context/ThemeContext";

const ADMIN_COMMANDS = [
  { label: "Dashboard Overview", path: "/dashboard", icon: LayoutDashboard, group: "Core" },
  { label: "My Assigned Work", path: "/my-work", icon: ListTodo, group: "Core" },
  { label: "Calendar & Timeline", path: "/calendar", icon: CalendarCheck, group: "Core" },
  { label: "WorkSole Projects", path: "/worksole", icon: Folder, group: "Core" },
  { label: "Team & Roles", path: "/team", icon: UsersRound, group: "Core" },
  { label: "Lead Management (CRM)", path: "/leads", icon: PhoneCall, group: "Growth & Campus" },
  { label: "Colleges & Campuses", path: "/colleges", icon: GraduationCap, group: "Growth & Campus" },
  { label: "Students & Enrollments", path: "/students", icon: Users, group: "Growth & Campus" },
  { label: "Certificates", path: "/certificates", icon: Award, group: "Growth & Campus" },
  { label: "Roadshow Decks", path: "/presentations", icon: Sparkles, group: "Growth & Campus" },
  { label: "Pathways Manager", path: "/pathways", icon: Compass, group: "Academics" },
  { label: "Internship Courses", path: "/internship-courses", icon: BookOpen, group: "Academics" },
  { label: "Curriculum & Content", path: "/curriculum", icon: BookOpen, group: "Academics" },
  { label: "Forms & Intake", path: "/forms", icon: ClipboardList, group: "Operations" },
  { label: "Billing & Payments", path: "/payments", icon: CreditCard, group: "Operations" },
];

export default function AdminCommandPalette({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const navigate = useNavigate();
  const { theme, toggleTheme } = useTheme();
  const [search, setSearch] = useState("");

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if ((e.key === "k" || e.key === "K") && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        onOpenChange(!open);
      } else if (e.key === "Escape" && open) {
        onOpenChange(false);
      }
    };
    document.addEventListener("keydown", down);
    return () => document.removeEventListener("keydown", down);
  }, [open, onOpenChange]);

  if (!open) return null;

  const run = (path: string) => {
    onOpenChange(false);
    setSearch("");
    navigate(path);
  };

  const groups = Array.from(new Set(ADMIN_COMMANDS.map((c) => c.group)));

  return (
    <div
      className="fixed inset-0 z-[100] flex items-start justify-center bg-black/55 backdrop-blur-[3px] pt-[14vh] px-4"
      onClick={() => onOpenChange(false)}
    >
      <div
        className="w-full max-w-lg overflow-hidden rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111113] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <Command label="Admin Command Menu" className="w-full">
          <div className="flex items-center gap-2.5 border-b border-zinc-200 dark:border-zinc-800 px-4">
            <Search className="h-4 w-4 text-zinc-400 shrink-0" />
            <Command.Input
              value={search}
              onValueChange={setSearch}
              placeholder="Jump to any page, tool, or action..."
              autoFocus
              className="w-full bg-transparent py-3.5 text-sm text-zinc-950 dark:text-zinc-50 placeholder:text-zinc-400 border-0 focus:outline-none focus:ring-0"
              style={{ boxShadow: "none", border: "none" }}
            />
            <kbd className="hidden sm:inline-flex items-center rounded border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 px-1.5 py-0.5 text-[10px] font-mono text-zinc-500">
              ESC
            </kbd>
          </div>

          <Command.List className="max-h-[340px] overflow-y-auto p-2">
            <Command.Empty className="py-10 text-center text-xs text-zinc-500">
              No matching pages or actions.
            </Command.Empty>

            {groups.map((group) => (
              <Command.Group
                key={group}
                heading={group}
                className="[&_[cmdk-group-heading]]:px-2.5 [&_[cmdk-group-heading]]:py-1.5 [&_[cmdk-group-heading]]:text-[10px] [&_[cmdk-group-heading]]:font-semibold [&_[cmdk-group-heading]]:uppercase [&_[cmdk-group-heading]]:tracking-wider [&_[cmdk-group-heading]]:text-zinc-400"
              >
                {ADMIN_COMMANDS.filter((c) => c.group === group).map((item) => {
                  const Icon = item.icon;
                  return (
                    <Command.Item
                      key={item.path}
                      value={`${item.label} ${item.group}`}
                      onSelect={() => run(item.path)}
                      className="flex items-center gap-3 rounded-lg px-2.5 py-2 text-[13px] font-medium text-zinc-700 dark:text-zinc-300 cursor-pointer aria-selected:bg-zinc-950 aria-selected:text-white dark:aria-selected:bg-zinc-100 dark:aria-selected:text-zinc-950 transition-colors"
                    >
                      <Icon className="h-4 w-4 shrink-0 opacity-75" />
                      <span>{item.label}</span>
                    </Command.Item>
                  );
                })}
              </Command.Group>
            ))}

            <Command.Group
              heading="Preferences"
              className="[&_[cmdk-group-heading]]:px-2.5 [&_[cmdk-group-heading]]:py-1.5 [&_[cmdk-group-heading]]:text-[10px] [&_[cmdk-group-heading]]:font-semibold [&_[cmdk-group-heading]]:uppercase [&_[cmdk-group-heading]]:tracking-wider [&_[cmdk-group-heading]]:text-zinc-400"
            >
              <Command.Item
                value="toggle theme dark light mode"
                onSelect={() => {
                  toggleTheme();
                  onOpenChange(false);
                }}
                className="flex items-center gap-3 rounded-lg px-2.5 py-2 text-[13px] font-medium text-zinc-700 dark:text-zinc-300 cursor-pointer aria-selected:bg-zinc-950 aria-selected:text-white dark:aria-selected:bg-zinc-100 dark:aria-selected:text-zinc-950 transition-colors"
              >
                {theme === "dark" ? <Sun className="h-4 w-4 shrink-0" /> : <Moon className="h-4 w-4 shrink-0" />}
                <span>Switch to {theme === "dark" ? "Light" : "Dark"} mode</span>
              </Command.Item>
            </Command.Group>
          </Command.List>
        </Command>
      </div>
    </div>
  );
}
