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

  const formQuestions = useMemo(
    () => (questions || []).filter((q) => !isSectionType(q.type)),
    [questions]
  );

  const columns: SheetColumn[] = useMemo(() => {
    const cols: SheetColumn[] = [
      {
        key: "__submitted_at",
        label: "Timestamp",
        getValue: (r) => (r.createdAt ? new Date(r.createdAt).toLocaleString() : ""),
      },
    ];

    const seenKeys = new Set<string>();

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
        if (isLegacySurvey || responses.some((r) => Boolean(mf.get(r)))) {
          cols.push({ key: mf.key, label: mf.label, getValue: mf.get });
        }
      }
    }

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
    if (sortCol === colKey) setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    else {
      setSortCol(colKey);
      setSortDir("asc");
    }
  };

  const handleCopyCsv = async () => {
    const headerRow = columns.map((c) => escapeCsvCell(c.label)).join(",");
    const bodyRows = sortedResponses.map((r) =>
      columns.map((c) => escapeCsvCell(c.getValue(r))).join(",")
    );
    try {
      await navigator.clipboard.writeText([headerRow, ...bodyRows].join("\n"));
      setCopiedCsv(true);
      setTimeout(() => setCopiedCsv(false), 2000);
    } catch {
      alert("Could not copy CSV.");
    }
  };

  const currentIndividual =
    sortedResponses.length > 0
      ? sortedResponses[Math.min(individualIdx, sortedResponses.length - 1)]
      : null;

  return (
    <div className="space-y-3">
      {/* Single clean toolbar card */}
      <div className="bg-white dark:bg-zinc-900 rounded-xl border border-zinc-200 dark:border-zinc-800 px-4 py-3 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          {/* Sub-view segmented toggle */}
          <div className="inline-flex items-center p-0.5 rounded-lg bg-zinc-100 dark:bg-zinc-800">
            <button
              type="button"
              onClick={() => setSubTab("sheet")}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition cursor-pointer ${
                subTab === "sheet"
                  ? "bg-white dark:bg-zinc-900 text-zinc-900 dark:text-white shadow-xs"
                  : "text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200"
              }`}
            >
              <Table2 className="w-3.5 h-3.5" />
              <span>CSV Sheet</span>
            </button>
            <button
              type="button"
              onClick={() => setSubTab("summary")}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition cursor-pointer ${
                subTab === "summary"
                  ? "bg-white dark:bg-zinc-900 text-zinc-900 dark:text-white shadow-xs"
                  : "text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200"
              }`}
            >
              <PieChart className="w-3.5 h-3.5" />
              <span>Summary</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setSubTab("individual");
                setIndividualIdx(0);
              }}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition cursor-pointer ${
                subTab === "individual"
                  ? "bg-white dark:bg-zinc-900 text-zinc-900 dark:text-white shadow-xs"
                  : "text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200"
              }`}
            >
              <User className="w-3.5 h-3.5" />
              <span>Individual</span>
            </button>
          </div>

          <div className="relative w-full sm:w-60">
            <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-zinc-400" />
            <input
              type="text"
              placeholder="Search..."
              value={searchTerm}
              onChange={(e) => onSearchTermChange(e.target.value)}
              className="w-full pl-8 pr-3 py-1.5 text-xs rounded-lg bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-[#5746e3]"
            />
          </div>

          {isLegacySurvey && (
            <>
              <select
                value={streamFilter}
                onChange={(e) => onStreamFilterChange(e.target.value)}
                className="text-xs px-2.5 py-1.5 rounded-lg bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 text-zinc-700 dark:text-zinc-200"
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
                className="text-xs px-2.5 py-1.5 rounded-lg bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 text-zinc-700 dark:text-zinc-200"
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
        </div>

        <div className="flex flex-wrap items-center gap-1.5 justify-end">
          {subTab === "sheet" && (
            <button
              type="button"
              onClick={() => setWrapCells((w) => !w)}
              className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium border transition cursor-pointer ${
                wrapCells
                  ? "bg-[#5746e3]/10 border-[#5746e3]/40 text-[#5746e3] dark:text-[#8b7ff5]"
                  : "border-zinc-200 dark:border-zinc-700 text-zinc-600 dark:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-zinc-800"
              }`}
              title="Wrap text"
            >
              <WrapText className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Wrap</span>
            </button>
          )}

          <button
            type="button"
            onClick={onRefresh}
            className="p-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 text-zinc-600 dark:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-zinc-800 cursor-pointer"
            title="Refresh"
          >
            <RefreshCw className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={handleCopyCsv}
            disabled={responses.length === 0}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium border border-zinc-200 dark:border-zinc-700 text-zinc-700 dark:text-zinc-200 hover:bg-zinc-50 dark:hover:bg-zinc-800 disabled:opacity-40 cursor-pointer"
          >
            {copiedCsv ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copiedCsv ? "Copied" : "Copy"}</span>
          </button>

          <button
            type="button"
            onClick={onExportCsv}
            disabled={isExporting}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer disabled:opacity-60"
          >
            <Download className="w-3.5 h-3.5" />
            <span>{isExporting ? "..." : "Export CSV"}</span>
          </button>
        </div>
      </div>

      {/* Loading / Empty */}
      {isLoading ? (
        <div className="bg-white dark:bg-zinc-900 rounded-xl border border-zinc-200 dark:border-zinc-800 p-14 text-center text-zinc-400">
          <RefreshCw className="w-5 h-5 animate-spin text-[#5746e3] mx-auto mb-2" />
          <p className="text-xs">Loading...</p>
        </div>
      ) : responses.length === 0 ? (
        <div className="bg-white dark:bg-zinc-900 rounded-xl border border-zinc-200 dark:border-zinc-800 p-12 text-center space-y-1.5">
          <FileSpreadsheet className="w-8 h-8 text-zinc-400 mx-auto" />
          <p className="text-sm font-semibold text-zinc-700 dark:text-zinc-200">
            No responses yet
          </p>
        </div>
      ) : subTab === "sheet" ? (
        /* CSV Sheet — border-separate + opaque sticky # column prevents text bleed */
        <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl overflow-hidden">
          <div className="overflow-x-auto max-h-[65vh]">
            <table className="w-full border-separate border-spacing-0 text-left text-xs">
              <thead>
                <tr>
                  <th className="sticky top-0 left-0 z-30 bg-zinc-100 dark:bg-zinc-800 border-b border-r border-zinc-200 dark:border-zinc-700 px-3 py-2.5 text-center font-mono text-[10px] font-bold text-zinc-500 w-12 min-w-[48px]">
                    #
                  </th>
                  {columns.map((col, ci) => (
                    <th
                      key={col.key}
                      onClick={() => handleSort(col.key)}
                      className={`sticky top-0 z-20 bg-zinc-100 dark:bg-zinc-800 border-b border-r border-zinc-200 dark:border-zinc-700 px-3 py-2.5 font-semibold text-zinc-700 dark:text-zinc-200 whitespace-nowrap cursor-pointer select-none hover:bg-zinc-200/70 dark:hover:bg-zinc-700/80 ${
                        ci === 0 ? "min-w-[155px]" : "min-w-[150px] max-w-[260px]"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="truncate max-w-[210px]" title={col.label}>
                          {col.label}
                        </span>
                        <ArrowUpDown
                          className={`w-3 h-3 shrink-0 ${
                            sortCol === col.key ? "text-[#5746e3]" : "text-zinc-400 opacity-50"
                          }`}
                        />
                      </div>
                    </th>
                  ))}
                  <th className="sticky top-0 z-20 bg-zinc-100 dark:bg-zinc-800 border-b border-zinc-200 dark:border-zinc-700 px-3 py-2.5 text-center font-semibold text-zinc-700 dark:text-zinc-200 whitespace-nowrap w-14">
                    View
                  </th>
                </tr>
              </thead>
              <tbody>
                {sortedResponses.map((resp, rowIdx) => (
                  <tr
                    key={resp.id || rowIdx}
                    onClick={() => onSelectResponse(resp)}
                    className="group cursor-pointer"
                  >
                    <td className="sticky left-0 z-10 bg-zinc-50 dark:bg-zinc-900 group-hover:bg-zinc-100 dark:group-hover:bg-zinc-800 border-b border-r border-zinc-200 dark:border-zinc-800 px-3 py-2 text-center font-mono text-[10px] font-bold text-zinc-500">
                      {rowIdx + 1}
                    </td>
                    {columns.map((col) => {
                      const val = col.getValue(resp);
                      return (
                        <td
                          key={col.key}
                          className={`bg-white dark:bg-zinc-900 group-hover:bg-zinc-50 dark:group-hover:bg-zinc-800/70 border-b border-r border-zinc-200 dark:border-zinc-800 px-3 py-2 text-zinc-800 dark:text-zinc-200 align-top ${
                            wrapCells
                              ? "whitespace-pre-wrap min-w-[150px] max-w-[300px]"
                              : "whitespace-nowrap truncate max-w-[240px]"
                          }`}
                          title={val}
                        >
                          {val || <span className="text-zinc-400">—</span>}
                        </td>
                      );
                    })}
                    <td className="bg-white dark:bg-zinc-900 group-hover:bg-zinc-50 dark:group-hover:bg-zinc-800/70 border-b border-zinc-200 dark:border-zinc-800 px-2 py-1.5 text-center">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onSelectResponse(resp);
                        }}
                        className="inline-flex items-center justify-center p-1 rounded text-zinc-400 hover:text-[#5746e3]"
                      >
                        <Eye className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="bg-zinc-50 dark:bg-zinc-800/60 border-t border-zinc-200 dark:border-zinc-800 px-3.5 py-1.5 flex items-center justify-between text-[11px] text-zinc-500">
            <span>
              {sortedResponses.length} {sortedResponses.length === 1 ? "row" : "rows"} × {columns.length} cols
            </span>
          </div>
        </div>
      ) : subTab === "summary" ? (
        <div className="max-w-2xl mx-auto space-y-3">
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
                  className="bg-white dark:bg-zinc-900 rounded-xl border border-zinc-200 dark:border-zinc-800 p-5 space-y-3"
                >
                  <div className="flex items-baseline justify-between gap-2">
                    <h3 className="text-sm font-semibold text-zinc-900 dark:text-white">
                      {idx + 1}. {q.title || q.label || q.id}
                    </h3>
                    <span className="text-[11px] text-zinc-400 shrink-0">{rawVals.length}</span>
                  </div>
                  <div className="space-y-2.5">
                    {entries.map(([label, count]) => {
                      const pct = Math.round((count / denom) * 100);
                      return (
                        <div key={label} className="space-y-1">
                          <div className="flex items-center justify-between text-xs">
                            <span className="text-zinc-700 dark:text-zinc-200 truncate pr-3">{label}</span>
                            <span className="font-mono text-zinc-500 shrink-0">
                              {count} ({pct}%)
                            </span>
                          </div>
                          <div className="h-2 w-full rounded-full bg-zinc-100 dark:bg-zinc-800 overflow-hidden">
                            <div className="h-full rounded-full bg-[#5746e3]" style={{ width: `${pct}%` }} />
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
                  className="bg-white dark:bg-zinc-900 rounded-xl border border-zinc-200 dark:border-zinc-800 p-5 space-y-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-sm font-semibold text-zinc-900 dark:text-white">
                      {idx + 1}. {q.title || q.label || q.id}
                    </h3>
                    <span className="inline-flex items-center gap-1 text-xs font-bold text-amber-500">
                      <Star className="w-3.5 h-3.5 fill-amber-400" />
                      {avg}
                    </span>
                  </div>
                  <div className="space-y-1.5">
                    {[5, 4, 3, 2, 1].map((star) => {
                      const c = nums.filter((n) => n === star).length;
                      const pct = nums.length ? Math.round((c / nums.length) * 100) : 0;
                      return (
                        <div key={star} className="flex items-center gap-2.5 text-xs">
                          <span className="w-6 font-mono text-zinc-500">{star}★</span>
                          <div className="flex-1 h-2 rounded-full bg-zinc-100 dark:bg-zinc-800 overflow-hidden">
                            <div className="h-full rounded-full bg-amber-400" style={{ width: `${pct}%` }} />
                          </div>
                          <span className="w-10 text-right font-mono text-zinc-500">{c}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            }

            return (
              <div
                key={q.id}
                className="bg-white dark:bg-zinc-900 rounded-xl border border-zinc-200 dark:border-zinc-800 p-5 space-y-2.5"
              >
                <div className="flex items-baseline justify-between gap-2">
                  <h3 className="text-sm font-semibold text-zinc-900 dark:text-white">
                    {idx + 1}. {q.title || q.label || q.id}
                  </h3>
                  <span className="text-[11px] text-zinc-400 shrink-0">{rawVals.length}</span>
                </div>
                {rawVals.length > 0 && (
                  <div className="max-h-44 overflow-y-auto space-y-1.5">
                    {rawVals.map(({ val, other }, i) => (
                      <div key={i} className="px-3 py-1.5 rounded-lg bg-zinc-50 dark:bg-zinc-800/60 text-xs text-zinc-800 dark:text-zinc-200">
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
        currentIndividual && (
          <div className="max-w-2xl mx-auto space-y-3">
            <div className="bg-white dark:bg-zinc-900 rounded-xl border border-zinc-200 dark:border-zinc-800 px-4 py-2.5 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={individualIdx === 0}
                  onClick={() => setIndividualIdx((i) => Math.max(0, i - 1))}
                  className="p-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 disabled:opacity-30 cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <span className="text-xs font-mono font-semibold text-zinc-700 dark:text-zinc-200">
                  {individualIdx + 1} / {sortedResponses.length}
                </span>
                <button
                  type="button"
                  disabled={individualIdx >= sortedResponses.length - 1}
                  onClick={() => setIndividualIdx((i) => Math.min(sortedResponses.length - 1, i + 1))}
                  className="p-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 disabled:opacity-30 cursor-pointer"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
              <span className="text-xs text-zinc-400 font-mono">
                {currentIndividual.createdAt
                  ? new Date(currentIndividual.createdAt).toLocaleString()
                  : ""}
              </span>
            </div>

            <div className="bg-white dark:bg-zinc-900 rounded-xl border border-zinc-200 dark:border-zinc-800 overflow-hidden">
              <div className="h-2 bg-[#5746e3]" />
              <div className="px-5 py-4 border-b border-zinc-100 dark:border-zinc-800">
                <h3 className="text-base font-bold text-zinc-900 dark:text-white">{formTitle}</h3>
              </div>
              <div className="divide-y divide-zinc-100 dark:divide-zinc-800">
                {formQuestions.map((q, idx) => {
                  const ans = currentIndividual.answers || {};
                  const val = formatAnswerCell(ans[q.id], ans[`${q.id}_other`]);
                  return (
                    <div key={q.id} className="px-5 py-3.5 space-y-1">
                      <div className="text-xs font-medium text-zinc-500">
                        {idx + 1}. {q.title || q.label || q.id}
                      </div>
                      <div className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
                        {val || <span className="text-zinc-400 font-normal">—</span>}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )
      )}
    </div>
  );
}
