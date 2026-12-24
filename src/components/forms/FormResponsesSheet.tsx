import React, { useMemo, useState } from "react";
import {
  Search,
  RefreshCw,
  FileSpreadsheet,
  Copy,
  Check,
  Table2,
  PieChart,
  User,
  ChevronLeft,
  ChevronRight,
  ArrowUpDown,
  WrapText,
  Eye,
  Star,
  Download,
} from "lucide-react";
import {
  FormQuestion,
  escapeCsvCell,
  formatAnswerCell,
  isChoiceType,
  isSectionType,
  normalizeQuestionType,
} from "./types";

interface FormResponsesSheetProps {
  formTitle: string;
  questions: FormQuestion[];
  responses: any[];
  isLoading: boolean;
  isExporting: boolean;
  searchTerm: string;
  onSearchTermChange: (val: string) => void;
  streamFilter: string;
  onStreamFilterChange: (val: string) => void;
  yearFilter: string;
  onYearFilterChange: (val: string) => void;
  isLegacySurvey: boolean;
  onRefresh: () => void;
  onExportCsv: () => void;
  onSelectResponse: (resp: any) => void;
}

type ResponseSubTab = "sheet" | "summary" | "individual";

interface SheetColumn {
  key: string;
  label: string;
  isMeta?: boolean;
  getValue: (resp: any) => string;
}

export default function FormResponsesSheet({
  formTitle,
  questions,
  responses,
  isLoading,
  isExporting,
  searchTerm,
  onSearchTermChange,
  streamFilter,
  onStreamFilterChange,
  yearFilter,
  onYearFilterChange,
  isLegacySurvey,
  onRefresh,
  onExportCsv,
  onSelectResponse,
}: FormResponsesSheetProps) {
  const [subTab, setSubTab] = useState<ResponseSubTab>("sheet");
  const [wrapCells, setWrapCells] = useState(false);
  const [copiedCsv, setCopiedCsv] = useState(false);
  const [sortCol, setSortCol] = useState<string>("__submitted_at");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("desc");
  const [individualIdx, setIndividualIdx] = useState(0);

  // Build ordered columns directly from form schema + any extra answer keys in responses
  const formQuestions = useMemo(
    () => (questions || []).filter((q) => !isSectionType(q.type)),
    [questions]
  );

  const columns: SheetColumn[] = useMemo(() => {
    const cols: SheetColumn[] = [
      {
        key: "__submitted_at",
        label: "Timestamp",
        isMeta: true,
        getValue: (r) => (r.createdAt ? new Date(r.createdAt).toLocaleString() : ""),
      },
    ];

    const seenKeys = new Set<string>();

    // Add schema questions in exact form order
    for (const q of formQuestions) {
      if (!q?.id || seenKeys.has(q.id)) continue;
      seenKeys.add(q.id);
      cols.push({
        key: q.id,
        label: q.title || q.label || q.id,
        getValue: (r) => {
          const ans = r.answers || {};
          return formatAnswerCell(ans[q.id], ans[`${q.id}_other`]);
        },
      });
    }

    // Add legacy identity columns if legacy survey or if responses contain them outside schema
    const hasIdentityOutsideSchema = responses.some(
      (r) =>
        (r.name && !seenKeys.has("full_name") && !seenKeys.has("name")) ||
        (r.phone && !seenKeys.has("phone") && !seenKeys.has("mobile"))
    );

    if (isLegacySurvey || hasIdentityOutsideSchema) {
      const metaFields: Array<{ key: string; label: string; get: (r: any) => string }> = [
        { key: "__name", label: "Name", get: (r) => r.name || r.user?.name || r.answers?.student_name || "" },
        { key: "__phone", label: "Phone", get: (r) => r.phone || r.user?.phone || r.answers?.student_phone || "" },
        { key: "__email", label: "Email", get: (r) => r.email || r.user?.email || r.answers?.student_email || "" },
        { key: "__college", label: "College", get: (r) => r.collegeName || r.college?.name || r.answers?.student_college || "" },
        { key: "__stream", label: "Stream", get: (r) => r.stream || r.answers?.student_stream || "" },
        { key: "__year", label: "Year", get: (r) => r.yearOfStudy || r.answers?.student_year || "" },
      ];
      for (const mf of metaFields) {
        const hasAny = responses.some((r) => Boolean(mf.get(r)));
        if (hasAny || isLegacySurvey) {
          cols.push({
            key: mf.key,
            label: mf.label,
            isMeta: true,
            getValue: mf.get,
          });
        }
      }
    }

    // Add any extra answer keys not in schema (excluding _other companion keys)
    for (const r of responses) {
      const ans = r.answers || {};
      for (const k of Object.keys(ans)) {
        if (
          seenKeys.has(k) ||
          k.endsWith("_other") ||
          (isLegacySurvey &&
            ["student_name", "student_phone", "student_email", "student_college", "student_stream", "student_year"].includes(k))
        ) {
          continue;
        }
        seenKeys.add(k);
        cols.push({
          key: k,
          label: k.replace(/_/g, " "),
          getValue: (resp) => {
            const a = resp.answers || {};
            return formatAnswerCell(a[k], a[`${k}_other`]);
          },
        });
      }
    }

    return cols;
  }, [formQuestions, responses, isLegacySurvey]);

  // Sorted rows
  const sortedResponses = useMemo(() => {
    const col = columns.find((c) => c.key === sortCol);
    if (!col) return responses;
    return [...responses].sort((a, b) => {
      if (sortCol === "__submitted_at") {
        const ta = new Date(a.createdAt || 0).getTime();
        const tb = new Date(b.createdAt || 0).getTime();
        return sortDir === "asc" ? ta - tb : tb - ta;
      }
      const va = col.getValue(a).toLowerCase();
      const vb = col.getValue(b).toLowerCase();
      if (va < vb) return sortDir === "asc" ? -1 : 1;
      if (va > vb) return sortDir === "asc" ? 1 : -1;
      return 0;
    });
  }, [responses, columns, sortCol, sortDir]);

  const handleSort = (colKey: string) => {
    if (sortCol === colKey) {
      setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    } else {
      setSortCol(colKey);
      setSortDir("asc");
    }
  };

  // Copy visible CSV to clipboard
  const handleCopyCsv = async () => {
    const headerRow = columns.map((c) => escapeCsvCell(c.label)).join(",");
    const bodyRows = sortedResponses.map((r) =>
      columns.map((c) => escapeCsvCell(c.getValue(r))).join(",")
    );
    const csv = [headerRow, ...bodyRows].join("\n");
    try {
      await navigator.clipboard.writeText(csv);
      setCopiedCsv(true);
      setTimeout(() => setCopiedCsv(false), 2500);
    } catch {
      alert("Could not copy CSV to clipboard.");
    }
  };

  const currentIndividual =
    sortedResponses.length > 0
      ? sortedResponses[Math.min(individualIdx, sortedResponses.length - 1)]
      : null;

  return (
    <div className="space-y-4">
      {/* Google Forms Responses Header & Sub-Tabs */}
      <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-slate-200 dark:border-zinc-800 shadow-sm overflow-hidden">
        <div className="h-2 bg-[#5746e3]" />
        <div className="p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold text-slate-900 dark:text-white">
              {responses.length} {responses.length === 1 ? "response" : "responses"}
            </h2>
            <p className="text-xs text-slate-500 dark:text-zinc-400 mt-0.5">
              View live spreadsheet (CSV), summary charts, or individual submissions.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleCopyCsv}
              disabled={responses.length === 0}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border border-slate-200 dark:border-zinc-700 text-slate-700 dark:text-zinc-200 hover:bg-slate-50 dark:hover:bg-zinc-800 disabled:opacity-50 transition cursor-pointer"
            >
              {copiedCsv ? (
                <Check className="w-3.5 h-3.5 text-emerald-500" />
              ) : (
                <Copy className="w-3.5 h-3.5" />
              )}
              <span>{copiedCsv ? "CSV Copied!" : "Copy CSV"}</span>
            </button>

            <button
              type="button"
              onClick={onExportCsv}
              disabled={isExporting}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs transition cursor-pointer disabled:opacity-60"
            >
              <Download className="w-3.5 h-3.5" />
              <span>{isExporting ? "Exporting..." : "Download CSV"}</span>
            </button>
          </div>
        </div>

        {/* Sub-tab switcher: CSV Sheet | Summary | Individual */}
        <div className="flex items-center gap-1 px-5 border-t border-slate-100 dark:border-zinc-800">
          <button
            type="button"
            onClick={() => setSubTab("sheet")}
            className={`flex items-center gap-1.5 px-4 py-3 text-xs font-bold border-b-2 transition cursor-pointer ${
              subTab === "sheet"
                ? "border-[#5746e3] text-[#5746e3] dark:text-[#8b7ff5]"
                : "border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-zinc-200"
            }`}
          >
            <Table2 className="w-4 h-4" />
            <span>CSV Sheet</span>
          </button>

          <button
            type="button"
            onClick={() => setSubTab("summary")}
            className={`flex items-center gap-1.5 px-4 py-3 text-xs font-bold border-b-2 transition cursor-pointer ${
              subTab === "summary"
                ? "border-[#5746e3] text-[#5746e3] dark:text-[#8b7ff5]"
                : "border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-zinc-200"
            }`}
          >
            <PieChart className="w-4 h-4" />
            <span>Summary</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setSubTab("individual");
              setIndividualIdx(0);
            }}
            className={`flex items-center gap-1.5 px-4 py-3 text-xs font-bold border-b-2 transition cursor-pointer ${
              subTab === "individual"
                ? "border-[#5746e3] text-[#5746e3] dark:text-[#8b7ff5]"
                : "border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-zinc-200"
            }`}
          >
            <User className="w-4 h-4" />
            <span>Individual</span>
          </button>
        </div>
      </div>

      {/* Filter & Toolbar */}
      <div className="bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-2xl p-3.5 shadow-xs flex flex-col md:flex-row items-center gap-3 justify-between">
        <div className="relative w-full md:w-80">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Search responses..."
            value={searchTerm}
            onChange={(e) => onSearchTermChange(e.target.value)}
            className="w-full pl-9 pr-3 py-2 text-xs rounded-xl bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 text-slate-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-[#5746e3]/40 focus:border-[#5746e3]"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2 w-full md:w-auto justify-end">
          {isLegacySurvey && (
            <>
              <select
                value={streamFilter}
                onChange={(e) => onStreamFilterChange(e.target.value)}
                className="text-xs px-3 py-2 rounded-xl bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 text-slate-800 dark:text-zinc-200"
              >
                <option value="">All Streams</option>
                <option value="BCA">BCA</option>
                <option value="MCA">MCA</option>
                <option value="B.Com">B.Com</option>
                <option value="B.Sc CS / IT">B.Sc CS / IT</option>
                <option value="B.Sc">B.Sc</option>
                <option value="B.A.">B.A.</option>
                <option value="BBA">BBA</option>
              </select>

              <select
                value={yearFilter}
                onChange={(e) => onYearFilterChange(e.target.value)}
                className="text-xs px-3 py-2 rounded-xl bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 text-slate-800 dark:text-zinc-200"
              >
                <option value="">All Years</option>
                <option value="1st Year">1st Year</option>
                <option value="2nd Year">2nd Year</option>
                <option value="3rd Year">3rd Year</option>
                <option value="Final Year">Final Year</option>
                <option value="Graduated">Graduated</option>
              </select>
            </>
          )}

          {subTab === "sheet" && (
            <button
              type="button"
              onClick={() => setWrapCells((w) => !w)}
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border transition cursor-pointer ${
                wrapCells
                  ? "bg-[#5746e3]/10 border-[#5746e3]/40 text-[#5746e3] dark:text-[#8b7ff5]"
                  : "bg-slate-50 dark:bg-zinc-800 border-slate-200 dark:border-zinc-700 text-slate-600 dark:text-zinc-300"
              }`}
              title="Toggle text wrap"
            >
              <WrapText className="w-3.5 h-3.5" />
              <span>Wrap</span>
            </button>
          )}

          <button
            type="button"
            onClick={onRefresh}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 text-slate-700 dark:text-zinc-200 hover:bg-slate-100 dark:hover:bg-zinc-700 transition cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* Loading / Empty states */}
      {isLoading ? (
        <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-slate-200 dark:border-zinc-800 p-16 text-center text-slate-400">
          <RefreshCw className="w-6 h-6 animate-spin text-[#5746e3] mx-auto mb-2" />
          <p className="text-xs font-medium">Loading responses...</p>
        </div>
      ) : responses.length === 0 ? (
        <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-slate-200 dark:border-zinc-800 p-14 text-center space-y-2">
          <FileSpreadsheet className="w-10 h-10 text-slate-300 dark:text-zinc-600 mx-auto" />
          <p className="text-sm font-bold text-slate-700 dark:text-zinc-200">
            Waiting for responses
          </p>
          <p className="text-xs text-slate-500 dark:text-zinc-400">
            Share the form link. As soon as people submit, their answers will appear here in CSV spreadsheet format.
          </p>
        </div>
      ) : subTab === "sheet" ? (
        /* =====================================================
           VIEW 1: CSV SPREADSHEET GRID (Google Sheets Style)
        ===================================================== */
        <div className="bg-white dark:bg-zinc-900 border border-slate-300 dark:border-zinc-700 rounded-2xl overflow-hidden shadow-xs">
          <div className="overflow-x-auto max-h-[65vh]">
            <table className="w-full border-collapse text-left text-xs">
              <thead className="sticky top-0 z-20 bg-slate-100 dark:bg-zinc-800 text-slate-700 dark:text-zinc-200">
                <tr>
                  <th className="sticky left-0 z-30 bg-slate-200/90 dark:bg-zinc-800 border-b border-r border-slate-300 dark:border-zinc-700 px-3 py-2.5 text-center font-mono text-[10px] font-bold text-slate-500 w-12">
                    #
                  </th>
                  {columns.map((col, ci) => (
                    <th
                      key={col.key}
                      onClick={() => handleSort(col.key)}
                      className={`border-b border-r border-slate-300 dark:border-zinc-700 px-3 py-2.5 font-semibold whitespace-nowrap cursor-pointer select-none hover:bg-slate-200/60 dark:hover:bg-zinc-700/60 transition ${
                        ci === 0 ? "min-w-[155px]" : "min-w-[160px] max-w-[280px]"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="truncate max-w-[220px]" title={col.label}>
                          {col.label}
                        </span>
                        <ArrowUpDown
                          className={`w-3 h-3 shrink-0 ${
                            sortCol === col.key
                              ? "text-[#5746e3]"
                              : "text-slate-400 opacity-50"
                          }`}
                        />
                      </div>
                    </th>
                  ))}
                  <th className="border-b border-slate-300 dark:border-zinc-700 px-3 py-2.5 text-center font-semibold whitespace-nowrap w-20">
                    Open
                  </th>
                </tr>
              </thead>
              <tbody>
                {sortedResponses.map((resp, rowIdx) => (
                  <tr
                    key={resp.id || rowIdx}
                    onClick={() => onSelectResponse(resp)}
                    className="group hover:bg-[#5746e3]/5 dark:hover:bg-[#5746e3]/15 transition-colors cursor-pointer"
                  >
                    <td className="sticky left-0 z-10 bg-slate-50 dark:bg-zinc-800/80 group-hover:bg-[#ece9fc] dark:group-hover:bg-zinc-800 border-b border-r border-slate-200 dark:border-zinc-700/80 px-3 py-2 text-center font-mono text-[10px] font-bold text-slate-500">
                      {rowIdx + 1}
                    </td>
                    {columns.map((col) => {
                      const val = col.getValue(resp);
                      return (
                        <td
                          key={col.key}
                          className={`border-b border-r border-slate-200 dark:border-zinc-800 px-3 py-2 text-slate-800 dark:text-zinc-200 align-top ${
                            wrapCells
                              ? "whitespace-pre-wrap min-w-[160px] max-w-[320px]"
                              : "whitespace-nowrap truncate max-w-[260px]"
                          }`}
                          title={val}
                        >
                          {val || <span className="text-slate-300 dark:text-zinc-600">—</span>}
                        </td>
                      );
                    })}
                    <td className="border-b border-slate-200 dark:border-zinc-800 px-2 py-1.5 text-center">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onSelectResponse(resp);
                        }}
                        className="inline-flex items-center justify-center p-1.5 rounded-lg text-slate-400 hover:text-[#5746e3] hover:bg-[#5746e3]/10 transition"
                        title="View full response"
                      >
                        <Eye className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="bg-slate-50 dark:bg-zinc-800/60 border-t border-slate-200 dark:border-zinc-700 px-4 py-2 flex items-center justify-between text-[11px] text-slate-500 dark:text-zinc-400">
            <span>
              {formTitle} — {sortedResponses.length} rows × {columns.length} columns
            </span>
            <span>Click any row to inspect full answer card</span>
          </div>
        </div>
      ) : subTab === "summary" ? (
        /* =====================================================
           VIEW 2: SUMMARY CHARTS (Google Forms Summary Style)
        ===================================================== */
        <div className="max-w-3xl mx-auto space-y-4">
          {formQuestions.map((q, idx) => {
            const qType = normalizeQuestionType(q.type);
            const rawVals = responses
              .map((r) => {
                const ans = r.answers || {};
                return { val: ans[q.id], other: ans[`${q.id}_other`] };
              })
              .filter(({ val }) => val !== undefined && val !== null && val !== "" && (!Array.isArray(val) || val.length > 0));

            if (isChoiceType(qType)) {
              const counts: Record<string, number> = {};
              for (const opt of q.options || []) counts[opt] = 0;
              for (const { val, other } of rawVals) {
                const arr = Array.isArray(val) ? val : [val];
                for (const item of arr) {
                  const key = item === "__OTHER__" ? (other ? `Other: ${other}` : "Other") : String(item);
                  counts[key] = (counts[key] || 0) + 1;
                }
              }
              const entries = Object.entries(counts).sort((a, b) => b[1] - a[1]);
              const denom = Math.max(1, rawVals.length);

              return (
                <div
                  key={q.id}
                  className="bg-white dark:bg-zinc-900 rounded-2xl border border-slate-200 dark:border-zinc-800 p-6 shadow-xs space-y-4"
                >
                  <div>
                    <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                      {idx + 1}. {q.title || q.label || q.id}
                    </h3>
                    <p className="text-xs text-slate-400 mt-0.5">
                      {rawVals.length} {rawVals.length === 1 ? "response" : "responses"}
                    </p>
                  </div>
                  <div className="space-y-3">
                    {entries.map(([label, count]) => {
                      const pct = Math.round((count / denom) * 100);
                      return (
                        <div key={label} className="space-y-1">
                          <div className="flex items-center justify-between text-xs">
                            <span className="font-medium text-slate-700 dark:text-zinc-200 truncate pr-4">
                              {label}
                            </span>
                            <span className="font-mono font-bold text-slate-600 dark:text-zinc-300 shrink-0">
                              {count} ({pct}%)
                            </span>
                          </div>
                          <div className="h-2.5 w-full rounded-full bg-slate-100 dark:bg-zinc-800 overflow-hidden">
                            <div
                              className="h-full rounded-full bg-[#5746e3] transition-all duration-300"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            }

            if (qType === "rating") {
              const nums = rawVals.map(({ val }) => Number(val)).filter((n) => !Number.isNaN(n) && n >= 1 && n <= 5);
              const avg = nums.length ? (nums.reduce((a, b) => a + b, 0) / nums.length).toFixed(1) : "—";
              return (
                <div
                  key={q.id}
                  className="bg-white dark:bg-zinc-900 rounded-2xl border border-slate-200 dark:border-zinc-800 p-6 shadow-xs space-y-4"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                        {idx + 1}. {q.title || q.label || q.id}
                      </h3>
                      <p className="text-xs text-slate-400 mt-0.5">{nums.length} ratings</p>
                    </div>
                    <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 font-bold text-sm">
                      <Star className="w-4 h-4 fill-amber-400 text-amber-400" />
                      <span>{avg} / 5</span>
                    </div>
                  </div>
                  <div className="space-y-2">
                    {[5, 4, 3, 2, 1].map((star) => {
                      const c = nums.filter((n) => n === star).length;
                      const pct = nums.length ? Math.round((c / nums.length) * 100) : 0;
                      return (
                        <div key={star} className="flex items-center gap-3 text-xs">
                          <span className="w-8 font-mono font-semibold text-slate-600 dark:text-zinc-300">
                            {star} ★
                          </span>
                          <div className="flex-1 h-2 rounded-full bg-slate-100 dark:bg-zinc-800 overflow-hidden">
                            <div
                              className="h-full rounded-full bg-amber-400"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                          <span className="w-12 text-right font-mono text-slate-500">
                            {c} ({pct}%)
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            }

            // Text / phone / email / date / number
            return (
              <div
                key={q.id}
                className="bg-white dark:bg-zinc-900 rounded-2xl border border-slate-200 dark:border-zinc-800 p-6 shadow-xs space-y-3"
              >
                <div>
                  <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                    {idx + 1}. {q.title || q.label || q.id}
                  </h3>
                  <p className="text-xs text-slate-400 mt-0.5">
                    {rawVals.length} {rawVals.length === 1 ? "response" : "responses"}
                  </p>
                </div>
                {rawVals.length === 0 ? (
                  <p className="text-xs text-slate-400 italic">No answers yet.</p>
                ) : (
                  <div className="max-h-52 overflow-y-auto space-y-1.5 pr-1">
                    {rawVals.map(({ val, other }, i) => (
                      <div
                        key={i}
                        className="px-3 py-2 rounded-lg bg-slate-50 dark:bg-zinc-800/60 text-xs text-slate-800 dark:text-zinc-200"
                      >
                        {formatAnswerCell(val, other)}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      ) : (
        /* =====================================================
           VIEW 3: INDIVIDUAL RESPONSE STEPPER (Google Forms Style)
        ===================================================== */
        currentIndividual && (
          <div className="max-w-3xl mx-auto space-y-4">
            <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-slate-200 dark:border-zinc-800 p-4 flex items-center justify-between shadow-xs">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={individualIdx === 0}
                  onClick={() => setIndividualIdx((i) => Math.max(0, i - 1))}
                  className="p-2 rounded-xl border border-slate-200 dark:border-zinc-700 hover:bg-slate-50 dark:hover:bg-zinc-800 disabled:opacity-40 cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <span className="text-xs font-bold text-slate-700 dark:text-zinc-200 font-mono px-2">
                  {individualIdx + 1} of {sortedResponses.length}
                </span>
                <button
                  type="button"
                  disabled={individualIdx >= sortedResponses.length - 1}
                  onClick={() =>
                    setIndividualIdx((i) => Math.min(sortedResponses.length - 1, i + 1))
                  }
                  className="p-2 rounded-xl border border-slate-200 dark:border-zinc-700 hover:bg-slate-50 dark:hover:bg-zinc-800 disabled:opacity-40 cursor-pointer"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
              <span className="text-xs text-slate-500 font-mono">
                {currentIndividual.createdAt
                  ? new Date(currentIndividual.createdAt).toLocaleString()
                  : ""}
              </span>
            </div>

            <div className="rounded-3xl bg-[#f3f2fb] dark:bg-zinc-950/80 border border-slate-200/80 dark:border-zinc-800 p-5 sm:p-6 space-y-4">
              <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-slate-200 dark:border-zinc-800 overflow-hidden shadow-xs">
                <div className="h-2.5 bg-[#5746e3]" />
                <div className="p-6">
                  <h3 className="text-xl font-bold text-slate-900 dark:text-white">
                    {formTitle}
                  </h3>
                  <p className="text-xs text-slate-500 mt-1">
                    Response ID: <span className="font-mono">{currentIndividual.id}</span>
                  </p>
                </div>
              </div>

              {formQuestions.map((q, idx) => {
                const ans = currentIndividual.answers || {};
                const val = formatAnswerCell(ans[q.id], ans[`${q.id}_other`]);
                return (
                  <div
                    key={q.id}
                    className="bg-white dark:bg-zinc-900 rounded-2xl border border-slate-200 dark:border-zinc-800 p-5 shadow-xs space-y-2"
                  >
                    <div className="text-sm font-semibold text-slate-900 dark:text-white">
                      {idx + 1}. {q.title || q.label || q.id}
                      {q.required && <span className="text-red-500 ml-1">*</span>}
                    </div>
                    <div className="text-sm text-slate-700 dark:text-zinc-200 bg-slate-50 dark:bg-zinc-800/60 px-3.5 py-2.5 rounded-xl border border-slate-100 dark:border-zinc-800">
                      {val || <span className="text-slate-400 italic">No answer</span>}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )
      )}
    </div>
  );
}
