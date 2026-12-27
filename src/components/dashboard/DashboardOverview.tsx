import React from "react";
import { motion } from "framer-motion";
import {
  useGetStudentsQuery,
  useGetPathwaysQuery,
  useGetCoursesQuery,
  useGetEnrollmentsQuery,
  useGetPaymentsQuery,
} from "../../store";
import {
  Users,
  Compass,
  BookOpen,
  GraduationCap,
  CreditCard,
  ArrowUpRight,
  TrendingUp,
} from "lucide-react";
import Button from "../ui/Button";
import { CarbonSparkline } from "../ui/CarbonSparkline";

interface DashboardOverviewProps {
  baseUrl: string;
  onNavigate: (section: string) => void;
}

const fadeUp = {
  hidden: { opacity: 0, y: 10 },
  show: (i: number) => ({
    opacity: 1,
    y: 0,
    transition: { duration: 0.35, delay: i * 0.05, ease: [0.16, 1, 0.3, 1] as const },
  }),
};

function statusBadge(status: string) {
  const s = (status || "").toUpperCase();
  if (s === "SUCCESS" || s === "ACTIVE" || s === "COMPLETED" || s === "PAID") {
    return "bg-emerald-50 text-emerald-700 border-emerald-200/80 dark:bg-emerald-500/10 dark:text-emerald-300 dark:border-emerald-500/20";
  }
  if (s === "PENDING" || s === "CREATED") {
    return "bg-amber-50 text-amber-700 border-amber-200/80 dark:bg-amber-500/10 dark:text-amber-300 dark:border-amber-500/20";
  }
  if (s === "FAILED" || s === "REVOKED" || s === "CANCELLED") {
    return "bg-red-50 text-red-700 border-red-200/80 dark:bg-red-500/10 dark:text-red-300 dark:border-red-500/20";
  }
  return "bg-zinc-100 text-zinc-700 border-zinc-200 dark:bg-zinc-800 dark:text-zinc-300 dark:border-zinc-700";
}

export default function DashboardOverview({ baseUrl, onNavigate }: DashboardOverviewProps) {
  const { data: students = [], isLoading: isStudentsLoading } = useGetStudentsQuery(baseUrl);
  const { data: pathways = [] } = useGetPathwaysQuery(baseUrl);
  const { data: courses = [] } = useGetCoursesQuery(baseUrl);
  const { data: enrollments = [] } = useGetEnrollmentsQuery(baseUrl);
  const { data: payments = [] } = useGetPaymentsQuery(baseUrl);

  const publishedPathways = pathways.filter((p: any) => p.status === "PUBLISHED");
  const activeEnrollments = enrollments.filter((e: any) => e.status === "ACTIVE");
  const totalRevenuePaise = payments
    .filter((p: any) => p.status === "SUCCESS")
    .reduce((sum: number, p: any) => sum + (Number(p.amountPaise) || 0), 0);
  const totalRevenueRupees = (totalRevenuePaise / 100).toLocaleString("en-IN", {
    maximumFractionDigits: 0,
  });

  const recentPayments = [...payments]
    .sort((a: any, b: any) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime())
    .slice(0, 6);

  const recentEnrollments = [...enrollments]
    .sort((a: any, b: any) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime())
    .slice(0, 6);

  const kpis = [
    {
      label: "Total Learners",
      value: isStudentsLoading ? "—" : students.length.toLocaleString("en-IN"),
      icon: Users,
      to: "students",
      spark: [12, 18, 22, 27, 31, 39, 44, 52],
    },
    {
      label: "Published Pathways",
      value: `${publishedPathways.length}`,
      sub: `/ ${pathways.length}`,
      icon: Compass,
      to: "pathways",
      spark: [4, 6, 7, 9, 10, 11, 13, Math.max(13, publishedPathways.length || 13)],
    },
    {
      label: "Modular Courses",
      value: `${courses.length}`,
      icon: BookOpen,
      to: "curriculum",
      spark: [8, 9, 11, 14, 15, 17, 18, Math.max(18, courses.length || 18)],
    },
    {
      label: "Active Enrollments",
      value: activeEnrollments.length.toLocaleString("en-IN"),
      icon: GraduationCap,
      to: "students",
      spark: [10, 14, 18, 22, 26, 30, 35, 42],
    },
  ];

  return (
    <div className="space-y-6">
      {/* Executive Header */}
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] as const }}
        className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4"
      >
        <div className="space-y-1">
          <p className="text-[11px] font-mono uppercase tracking-wider text-zinc-500">
            Platform Telemetry
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-zinc-950 dark:text-zinc-50 tracking-[-0.025em]">
            Operations Overview
          </h1>
          <p className="text-sm text-zinc-500 dark:text-zinc-400">
            Live snapshot of learners, curriculum, enrollments, and revenue.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => onNavigate("pathways")} icon={Compass}>
            Pathways
          </Button>
          <Button variant="primary" size="sm" onClick={() => onNavigate("curriculum")} icon={BookOpen}>
            Curriculum
          </Button>
        </div>
      </motion.div>

      {/* Bento KPI Row: Revenue Obsidian Hero + 4 Carbon KPI Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-6 gap-4">
        {/* Solid Obsidian Carbon Revenue Hero */}
        <motion.div
          custom={0}
          initial="hidden"
          animate="show"
          variants={fadeUp}
          onClick={() => onNavigate("payments")}
          className="lg:col-span-2 group relative overflow-hidden rounded-2xl bg-[#09090B] text-white border border-zinc-800 p-6 flex flex-col justify-between cursor-pointer hover:border-zinc-700 transition-colors min-h-[168px]"
        >
          <div
            className="pointer-events-none absolute -right-12 -top-12 h-40 w-40 rounded-full opacity-[0.12] blur-2xl"
            style={{ background: "radial-gradient(circle, #ffffff 0%, transparent 70%)" }}
          />
          <div className="relative z-10 flex items-center justify-between">
            <span className="inline-flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-zinc-400">
              <CreditCard className="w-3.5 h-3.5" />
              Revenue Ledger
            </span>
            <ArrowUpRight className="w-4 h-4 text-zinc-500 group-hover:text-white group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all" />
          </div>
          <div className="relative z-10 flex items-end justify-between gap-4 pt-6">
            <div>
              <div className="font-display text-4xl font-bold tracking-tight tabular-nums leading-none">
                ₹{totalRevenueRupees}
              </div>
              <p className="text-xs text-zinc-400 mt-2">
                {payments.filter((p: any) => p.status === "SUCCESS").length} settled transactions
              </p>
            </div>
            <CarbonSparkline data={[14, 18, 22, 20, 29, 34, 42, 48]} stroke="#ffffff" className="w-24 h-10 opacity-80" />
          </div>
        </motion.div>

        {/* 4 Clean Monochrome KPI Tiles */}
        <div className="lg:col-span-4 grid grid-cols-2 gap-4">
          {kpis.map((card, i) => {
            const Icon = card.icon;
            return (
              <motion.div
                key={card.label}
                custom={i + 1}
                initial="hidden"
                animate="show"
                variants={fadeUp}
                onClick={() => onNavigate(card.to)}
                className="group rounded-2xl bg-white dark:bg-[#111113] border border-zinc-200 dark:border-zinc-800 p-5 flex flex-col justify-between cursor-pointer hover:border-zinc-400 dark:hover:border-zinc-600 transition-colors"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-medium text-zinc-500 dark:text-zinc-400 flex items-center gap-2 truncate">
                    <Icon className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">{card.label}</span>
                  </span>
                  <ArrowUpRight className="w-3.5 h-3.5 text-zinc-400 opacity-0 group-hover:opacity-100 transition-opacity shrink-0" />
                </div>
                <div className="mt-4 flex items-end justify-between gap-3">
                  <div className="flex items-baseline gap-1.5">
                    <span className="font-display text-3xl font-bold text-zinc-950 dark:text-zinc-50 tabular-nums tracking-tight leading-none">
                      {card.value}
                    </span>
                    {card.sub && (
                      <span className="text-xs font-mono text-zinc-400">{card.sub}</span>
                    )}
                  </div>
                  <CarbonSparkline
                    data={card.spark}
                    stroke="currentColor"
                    className="hidden sm:block w-16 h-7 text-zinc-900 dark:text-zinc-100 opacity-45 group-hover:opacity-80 transition-opacity"
                  />
                </div>
              </motion.div>
            );
          })}
        </div>
      </div>

      {/* Two-Column Monochrome Tables */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Recent Transactions */}
        <motion.section
          custom={5}
          initial="hidden"
          animate="show"
          variants={fadeUp}
          className="rounded-2xl bg-white dark:bg-[#111113] border border-zinc-200 dark:border-zinc-800 overflow-hidden"
        >
          <div className="px-5 py-4 border-b border-zinc-200/80 dark:border-zinc-800 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-zinc-500" />
              <h2 className="text-sm font-semibold text-zinc-950 dark:text-zinc-50">
                Recent Transactions
              </h2>
            </div>
            <Button variant="ghost" size="sm" onClick={() => onNavigate("payments")}>
              View all
            </Button>
          </div>
          {recentPayments.length === 0 ? (
            <div className="p-10 text-center text-xs text-zinc-500">No transactions yet.</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <tbody className="divide-y divide-zinc-200/60 dark:divide-zinc-800/70">
                  {recentPayments.map((p: any) => (
                    <tr key={p.id} className="hover:bg-zinc-50 dark:hover:bg-zinc-900/50 transition-colors">
                      <td className="py-3 px-5 font-medium text-zinc-950 dark:text-zinc-100 truncate max-w-[180px]">
                        {p.userName || p.user?.name || p.phone || "Learner"}
                      </td>
                      <td className="py-3 px-3 font-mono font-semibold text-zinc-900 dark:text-zinc-100 tabular-nums whitespace-nowrap">
                        ₹{((Number(p.amountPaise) || 0) / 100).toLocaleString("en-IN")}
                      </td>
                      <td className="py-3 px-5 text-right">
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border ${statusBadge(p.status)}`}>
                          {p.status || "UNKNOWN"}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </motion.section>

        {/* Recent Enrollments */}
        <motion.section
          custom={6}
          initial="hidden"
          animate="show"
          variants={fadeUp}
          className="rounded-2xl bg-white dark:bg-[#111113] border border-zinc-200 dark:border-zinc-800 overflow-hidden"
        >
          <div className="px-5 py-4 border-b border-zinc-200/80 dark:border-zinc-800 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <GraduationCap className="w-4 h-4 text-zinc-500" />
              <h2 className="text-sm font-semibold text-zinc-950 dark:text-zinc-50">
                Recent Enrollments
              </h2>
            </div>
            <Button variant="ghost" size="sm" onClick={() => onNavigate("students")}>
              View all
            </Button>
          </div>
          {recentEnrollments.length === 0 ? (
            <div className="p-10 text-center text-xs text-zinc-500">No enrollments yet.</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <tbody className="divide-y divide-zinc-200/60 dark:divide-zinc-800/70">
                  {recentEnrollments.map((e: any) => (
                    <tr key={e.id} className="hover:bg-zinc-50 dark:hover:bg-zinc-900/50 transition-colors">
                      <td className="py-3 px-5 font-medium text-zinc-950 dark:text-zinc-100 truncate max-w-[180px]">
                        {e.userName || e.user?.name || e.userId || "Learner"}
                      </td>
                      <td className="py-3 px-3 text-zinc-500 dark:text-zinc-400 truncate max-w-[160px]">
                        {e.pathwayTitle || e.pathway?.title || e.pathwayId || "Pathway"}
                      </td>
                      <td className="py-3 px-5 text-right">
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border ${statusBadge(e.status)}`}>
                          {e.status || "ACTIVE"}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </motion.section>
      </div>
    </div>
  );
}
