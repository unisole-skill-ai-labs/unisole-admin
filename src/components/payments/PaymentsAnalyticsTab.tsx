import React, { useEffect, useMemo, useState } from "react";
import { useSelector } from "react-redux";
import { Search, Download, Loader2, X, BarChart3, Building2, GraduationCap, BookOpen } from "lucide-react";
import { formatPhone } from "../../utils/formatters";
import Button from "../ui/Button";

export interface PaymentsAnalyticsData {
  summary: {
    totalRevenuePaise: number;
    paidOrdersCount: number;
    pendingOrdersCount: number;
    paidStudentsCount: number;
    unpaidStudentsCount: number;
    totalRegistrationsCount: number;
    conversionRate: number;
  };
  byProgram: Array<{ id: string; name: string; paidCount: number; unpaidCount: number; totalCount: number; revenuePaise: number }>;
  byCourse: Array<{ id: string; name: string; paidCount: number; unpaidCount: number; totalCount: number; revenuePaise: number }>;
  byCollege: Array<{ id: string; name: string; paidCount: number; unpaidCount: number; totalCount: number; revenuePaise: number }>;
  students: Array<{
    registrationId: string;
    userId: string;
    name: string;
    phone: string | null;
    collegeId: string;
    collegeName: string;
    programId: string;
    programName: string;
    pathwayId: string;
    pathwayTitle: string;
    yearOfStudy: number | null;
    isPaid: boolean;
    paymentStatus: string;
    amountPaise: number;
    orderNumber: string | null;
    paidAt: string | null;
    updatedAt: string | null;
    hasActiveEnrollment: boolean;
  }>;
}

interface PaymentsAnalyticsTabProps {
  baseUrl: string;
  onSummaryLoaded?: (summary: PaymentsAnalyticsData["summary"], programCount: number) => void;
}

type GroupMode = "program" | "course" | "college";

export default function PaymentsAnalyticsTab({ baseUrl, onSummaryLoaded }: PaymentsAnalyticsTabProps) {
  const token = useSelector((s: any) => s.auth.token);
  const [data, setData] = useState<PaymentsAnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [groupMode, setGroupMode] = useState<GroupMode>("program");
  const [statusFilter, setStatusFilter] = useState<"ALL" | "PAID" | "UNPAID">("ALL");
  const [categoryFilter, setCategoryFilter] = useState<"ALL" | "INTERNSHIP" | "FULL_COURSE">("ALL");
  const [programFilter, setProgramFilter] = useState("ALL");
  const [courseFilter, setCourseFilter] = useState("ALL");
  const [collegeFilter, setCollegeFilter] = useState("ALL");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const PAGE_SIZE = 40;

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      setLoading(true);
      setError(null);
      try {
        const cleanBase = (baseUrl || "").replace(/\/+$/, "");
        const res = await fetch(`${cleanBase}/api/admin/payments/analytics`, {
          headers: {
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
        });
        const json = await res.json().catch(() => ({}));
        if (!res.ok) {
          throw new Error(json?.error || json?.message || `Failed to load analytics (${res.status})`);
        }
        if (cancelled) return;
        const payload: PaymentsAnalyticsData = json?.data;
        setData(payload);
        if (payload?.summary && onSummaryLoaded) {
          const activePrograms = payload.byProgram.filter((p) => p.id !== "unassigned").length;
          onSummaryLoaded(payload.summary, activePrograms);
        }
      } catch (err: any) {
        if (!cancelled) setError(err?.message || "Failed to load payment analytics.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    load();
    return () => {
      cancelled = true;
    };
  }, [baseUrl, token]);

  const breakdownRows = useMemo(() => {
    if (!data) return [];
    if (groupMode === "program") return data.byProgram;
    if (groupMode === "course") return data.byCourse;
    return data.byCollege;
  }, [data, groupMode]);

  const filteredStudents = useMemo(() => {
    if (!data) return [];
    const q = search.trim().toLowerCase();
    return data.students.filter((s) => {
      if (statusFilter === "PAID" && !s.isPaid) return false;
      if (statusFilter === "UNPAID" && s.isPaid) return false;
      if (categoryFilter !== "ALL") {
        const isInt = String(s.pathwayId || "").startsWith("pwy_int_");
        if (categoryFilter === "INTERNSHIP" && !isInt) return false;
        if (categoryFilter === "FULL_COURSE" && isInt) return false;
      }
      if (programFilter !== "ALL" && s.programId !== programFilter) return false;
      if (courseFilter !== "ALL" && s.pathwayId !== courseFilter) return false;
      if (collegeFilter !== "ALL" && s.collegeId !== collegeFilter) return false;
      if (q) {
        const hay = `${s.name} ${s.phone || ""} ${s.collegeName} ${s.programName} ${s.pathwayTitle} ${s.orderNumber || ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [data, statusFilter, categoryFilter, programFilter, courseFilter, collegeFilter, search]);

  const totalPages = Math.max(1, Math.ceil(filteredStudents.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const visibleStudents = filteredStudents.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const handleRowClick = (id: string) => {
    setPage(1);
    if (groupMode === "program") setProgramFilter((prev) => (prev === id ? "ALL" : id));
    else if (groupMode === "course") setCourseFilter((prev) => (prev === id ? "ALL" : id));
    else setCollegeFilter((prev) => (prev === id ? "ALL" : id));
  };

  const resetFilters = () => {
    setStatusFilter("ALL");
    setCategoryFilter("ALL");
    setProgramFilter("ALL");
    setCourseFilter("ALL");
    setCollegeFilter("ALL");
    setSearch("");
    setPage(1);
  };

  const exportCsv = () => {
    const esc = (v: any) => `"${String(v ?? "").replace(/"/g, '""')}"`;
    const headers = ["Name", "Phone", "Program", "Course", "College", "Status", "Amount (INR)", "Order #"];
    const rows = filteredStudents.map((s) =>
      [
        esc(s.name),
        esc(s.phone || ""),
        esc(s.programName),
        esc(s.pathwayTitle),
        esc(s.collegeName),
        esc(s.isPaid ? "PAID" : "UNPAID"),
        esc(s.isPaid ? (s.amountPaise / 100).toFixed(0) : "0"),
        esc(s.orderNumber || ""),
      ].join(",")
    );
    const blob = new Blob([[headers.join(","), ...rows].join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `payments-analytics-${statusFilter.toLowerCase()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (loading) {
    return (
      <div className="py-16 flex flex-col items-center justify-center gap-3 rounded-2xl bg-white dark:bg-[#111113] border border-zinc-200 dark:border-zinc-800 text-zinc-500">
        <Loader2 className="w-5 h-5 animate-spin" />
        <span className="text-xs font-medium">Loading payment breakdown...</span>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="p-6 rounded-2xl bg-white dark:bg-[#111113] border border-red-200 dark:border-red-900/60 text-xs text-red-600 dark:text-red-400">
        {error || "No analytics data available."}
      </div>
    );
  }

  const hasFilters = statusFilter !== "ALL" || categoryFilter !== "ALL" || programFilter !== "ALL" || courseFilter !== "ALL" || collegeFilter !== "ALL" || search.trim() !== "";

  return (
    <div className="space-y-4">
      {/* Breakdown Card */}
      <div className="rounded-2xl bg-white dark:bg-[#111113] border border-zinc-200 dark:border-zinc-800 overflow-hidden">
        <div className="px-5 py-3.5 border-b border-zinc-200/80 dark:border-zinc-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <BarChart3 className="w-4 h-4 text-zinc-400" />
            <h3 className="text-sm font-semibold text-zinc-950 dark:text-zinc-50">
              Paid vs Unpaid Breakdown
            </h3>
            <span className="text-[11px] text-zinc-500 font-mono">Click any row to filter</span>
          </div>

          <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-zinc-100 dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-800">
            {([
              { id: "program", label: "Program", icon: GraduationCap },
              { id: "course", label: "Course / Track", icon: BookOpen },
              { id: "college", label: "College", icon: Building2 },
            ] as const).map((tab) => {
              const Icon = tab.icon;
              const active = groupMode === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setGroupMode(tab.id)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer ${
                    active
                      ? "bg-zinc-950 text-white dark:bg-zinc-100 dark:text-zinc-950"
                      : "text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-zinc-100"
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="overflow-x-auto max-h-[300px] overflow-y-auto">
          <table className="w-full text-left text-xs">
            <thead className="sticky top-0 bg-zinc-50 dark:bg-[#09090B] border-b border-zinc-200/80 dark:border-zinc-800 text-[10px] uppercase tracking-wider font-mono text-zinc-500">
              <tr>
                <th className="py-2.5 px-5 font-semibold">
                  {groupMode === "program" ? "Program" : groupMode === "course" ? "Course / Track" : "College"}
                </th>
                <th className="py-2.5 px-3 font-semibold text-right">Paid</th>
                <th className="py-2.5 px-3 font-semibold text-right">Unpaid</th>
                <th className="py-2.5 px-3 font-semibold w-36">Conversion</th>
                <th className="py-2.5 px-5 font-semibold text-right">Revenue</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-200/60 dark:divide-zinc-800/70">
              {breakdownRows.map((row) => {
                const pct = row.totalCount > 0 ? Math.round((row.paidCount / row.totalCount) * 100) : 0;
                const isSelected =
                  (groupMode === "program" && programFilter === row.id) ||
                  (groupMode === "course" && courseFilter === row.id) ||
                  (groupMode === "college" && collegeFilter === row.id);
                return (
                  <tr
                    key={row.id}
                    onClick={() => handleRowClick(row.id)}
                    className={`cursor-pointer transition-colors ${
                      isSelected
                        ? "bg-zinc-100 dark:bg-zinc-800/70"
                        : "hover:bg-zinc-50 dark:hover:bg-zinc-900/50"
                    }`}
                  >
                    <td className="py-2.5 px-5 font-medium text-zinc-950 dark:text-zinc-100 max-w-[320px] truncate">
                      {row.name}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono font-semibold text-emerald-600 dark:text-emerald-400 tabular-nums">
                      {row.paidCount}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono text-zinc-500 dark:text-zinc-400 tabular-nums">
                      {row.unpaidCount}
                    </td>
                    <td className="py-2.5 px-3">
                      <div className="flex items-center gap-2">
                        <div className="flex-1 h-1.5 rounded-full bg-zinc-200 dark:bg-zinc-800 overflow-hidden">
                          <div
                            className="h-full rounded-full bg-zinc-900 dark:bg-zinc-100"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                        <span className="font-mono text-[10px] text-zinc-500 w-8 text-right tabular-nums">
                          {pct}%
                        </span>
                      </div>
                    </td>
                    <td className="py-2.5 px-5 text-right font-mono font-semibold text-zinc-900 dark:text-zinc-100 tabular-nums whitespace-nowrap">
                      ₹{Math.round(row.revenuePaise / 100).toLocaleString("en-IN")}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Filters Toolbar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2.5 p-3 rounded-2xl bg-white dark:bg-[#111113] border border-zinc-200 dark:border-zinc-800">
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-zinc-100 dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-800">
            {(["ALL", "PAID", "UNPAID"] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => {
                  setStatusFilter(st);
                  setPage(1);
                }}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer ${
                  statusFilter === st
                    ? "bg-zinc-950 text-white dark:bg-zinc-100 dark:text-zinc-950"
                    : "text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-zinc-100"
                }`}
              >
                {st}
              </button>
            ))}
          </div>

          <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-zinc-100 dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-800">
            {([
              { id: "ALL", label: "All Types" },
              { id: "INTERNSHIP", label: "Internships" },
              { id: "FULL_COURSE", label: "Full Courses" },
            ] as const).map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => {
                  setCategoryFilter(cat.id);
                  setPage(1);
                }}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer ${
                  categoryFilter === cat.id
                    ? "bg-zinc-950 text-white dark:bg-zinc-100 dark:text-zinc-950"
                    : "text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-zinc-100"
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>

          <div className="relative min-w-[200px] flex-1 sm:flex-none">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-zinc-400" />
            <input
              type="text"
              placeholder="Search student, phone, course..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              className="w-full pl-8 pr-3 py-1.5 bg-zinc-50 dark:bg-[#09090B] border border-zinc-200 dark:border-zinc-800 rounded-xl text-xs text-zinc-900 dark:text-zinc-100 placeholder-zinc-400 focus:outline-none"
            />
          </div>

          <select
            value={programFilter}
            onChange={(e) => { setProgramFilter(e.target.value); setPage(1); }}
            className="px-2.5 py-1.5 bg-zinc-50 dark:bg-[#09090B] border border-zinc-200 dark:border-zinc-800 rounded-xl text-xs text-zinc-700 dark:text-zinc-300 max-w-[160px]"
          >
            <option value="ALL">All Programs</option>
            {data.byProgram.map((p) => (
              <option key={p.id} value={p.id}>{p.name} ({p.paidCount}/{p.totalCount})</option>
            ))}
          </select>

          <select
            value={courseFilter}
            onChange={(e) => { setCourseFilter(e.target.value); setPage(1); }}
            className="px-2.5 py-1.5 bg-zinc-50 dark:bg-[#09090B] border border-zinc-200 dark:border-zinc-800 rounded-xl text-xs text-zinc-700 dark:text-zinc-300 max-w-[180px]"
          >
            <option value="ALL">All Courses</option>
            {data.byCourse.map((c) => (
              <option key={c.id} value={c.id}>{c.name} ({c.paidCount}/{c.totalCount})</option>
            ))}
          </select>

          <select
            value={collegeFilter}
            onChange={(e) => { setCollegeFilter(e.target.value); setPage(1); }}
            className="px-2.5 py-1.5 bg-zinc-50 dark:bg-[#09090B] border border-zinc-200 dark:border-zinc-800 rounded-xl text-xs text-zinc-700 dark:text-zinc-300 max-w-[180px]"
          >
            <option value="ALL">All Colleges</option>
            {data.byCollege.map((c) => (
              <option key={c.id} value={c.id}>{c.name} ({c.paidCount}/{c.totalCount})</option>
            ))}
          </select>

          {hasFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" /> Reset
            </button>
          )}
        </div>

        <Button variant="outline" size="sm" onClick={exportCsv} icon={Download}>
          Export ({filteredStudents.length})
        </Button>
      </div>

      {/* Compact Student Ledger Table */}
      <div className="rounded-2xl bg-white dark:bg-[#111113] border border-zinc-200 dark:border-zinc-800 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-zinc-50 dark:bg-[#09090B] border-b border-zinc-200/80 dark:border-zinc-800 text-[10px] uppercase tracking-wider font-mono text-zinc-500">
              <tr>
                <th className="py-2.5 px-5 font-semibold">Learner</th>
                <th className="py-2.5 px-3 font-semibold">Course / Track</th>
                <th className="py-2.5 px-3 font-semibold">College · Program</th>
                <th className="py-2.5 px-3 font-semibold">Status</th>
                <th className="py-2.5 px-5 font-semibold text-right">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-200/60 dark:divide-zinc-800/70">
              {visibleStudents.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-10 text-center text-zinc-500">
                    No matching learners for current filters.
                  </td>
                </tr>
              ) : (
                visibleStudents.map((s) => (
                  <tr key={s.registrationId} className="hover:bg-zinc-50 dark:hover:bg-zinc-900/50 transition-colors">
                    <td className="py-2.5 px-5">
                      <div className="font-semibold text-zinc-950 dark:text-zinc-100">{s.name}</div>
                      <div className="font-mono text-[10px] text-zinc-500">{s.phone ? formatPhone(s.phone) : s.userId}</div>
                    </td>
                    <td className="py-2.5 px-3 text-zinc-800 dark:text-zinc-200 max-w-[260px]">
                      <div className="truncate">{s.pathwayTitle}</div>
                      <span className="text-[9px] font-mono uppercase tracking-wider text-zinc-500">
                        {String(s.pathwayId || "").startsWith("pwy_int_") ? "Internship" : "Full Course"}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 text-zinc-500 dark:text-zinc-400 max-w-[260px] truncate">
                      {s.collegeName} · <span className="text-zinc-700 dark:text-zinc-300 font-medium">{s.programName}</span>
                    </td>
                    <td className="py-2.5 px-3">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border ${
                          s.isPaid
                            ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20"
                            : "bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400 border-zinc-200 dark:border-zinc-700"
                        }`}
                      >
                        {s.isPaid ? "PAID" : "UNPAID"}
                      </span>
                    </td>
                    <td className="py-2.5 px-5 text-right font-mono font-semibold text-zinc-900 dark:text-zinc-100 tabular-nums whitespace-nowrap">
                      {s.isPaid ? `₹${Math.round(s.amountPaise / 100).toLocaleString("en-IN")}` : "—"}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {totalPages > 1 && (
          <div className="px-5 py-2.5 border-t border-zinc-200/80 dark:border-zinc-800 flex items-center justify-between text-[11px] text-zinc-500">
            <span>
              Showing {(safePage - 1) * PAGE_SIZE + 1}–{Math.min(safePage * PAGE_SIZE, filteredStudents.length)} of {filteredStudents.length}
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={safePage <= 1}
                onClick={() => setPage(Math.max(1, safePage - 1))}
                className="px-2.5 py-1 rounded-lg border border-zinc-200 dark:border-zinc-800 disabled:opacity-40 cursor-pointer"
              >
                Prev
              </button>
              <span className="font-mono px-1.5">{safePage} / {totalPages}</span>
              <button
                type="button"
                disabled={safePage >= totalPages}
                onClick={() => setPage(Math.min(totalPages, safePage + 1))}
                className="px-2.5 py-1 rounded-lg border border-zinc-200 dark:border-zinc-800 disabled:opacity-40 cursor-pointer"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
