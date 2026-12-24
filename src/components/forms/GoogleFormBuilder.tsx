import React, { useState, useRef, useEffect } from "react";
import {
  Plus,
  Copy,
  Trash2,
  GripVertical,
  ChevronUp,
  ChevronDown,
  Save,
  Eye,
  X,
  CheckCircle2,
  AlertCircle,
  Star,
  Circle,
  Square,
  AlignLeft,
  ListChecks,
  ChevronDownSquare,
  Phone,
  Mail,
  Hash,
  Calendar,
  Heading2,
  Ticket,
  Settings2,
} from "lucide-react";
import {
  FormQuestion,
  FormQuestionType,
  QUESTION_TYPE_OPTIONS,
  createEmptyQuestion,
  createQuestionId,
  createSectionBreak,
  isChoiceType,
  isSectionType,
  normalizeQuestionType,
} from "./types";

interface PassMapping {
  passenger: string;
  from: string;
  to: string;
  date: string;
  travelClass: string;
}

interface GoogleFormBuilderProps {
  title: string;
  onTitleChange: (val: string) => void;
  description: string;
  onDescriptionChange: (val: string) => void;
  isActive: boolean;
  onIsActiveChange: (val: boolean) => void;
  questions: FormQuestion[];
  onQuestionsChange: (questions: FormQuestion[]) => void;
  displayStyle: "STANDARD" | "BOARDING_PASS";
  onDisplayStyleChange: (style: "STANDARD" | "BOARDING_PASS") => void;
  passMapping: PassMapping;
  onPassMappingChange: (mapping: PassMapping) => void;
  isLegacySurvey: boolean;
  isSaving: boolean;
  hasUnsavedChanges: boolean;
  saveSuccessMsg: string;
  saveErrorMsg: string;
  onSave: () => void;
  publicUrl: string;
}

function getTypeIcon(type?: string) {
  const t = normalizeQuestionType(type);
  switch (t) {
    case "short_text":
      return <AlignLeft className="w-4 h-4 text-slate-500 rotate-0" />;
    case "long_text":
      return <AlignLeft className="w-4 h-4 text-slate-500" />;
    case "single-select":
      return <Circle className="w-4 h-4 text-[#5746e3]" />;
    case "multi-select":
      return <ListChecks className="w-4 h-4 text-[#5746e3]" />;
    case "dropdown":
      return <ChevronDownSquare className="w-4 h-4 text-[#5746e3]" />;
    case "phone":
      return <Phone className="w-4 h-4 text-emerald-600" />;
    case "email":
      return <Mail className="w-4 h-4 text-blue-600" />;
    case "number":
      return <Hash className="w-4 h-4 text-amber-600" />;
    case "date":
      return <Calendar className="w-4 h-4 text-rose-500" />;
    case "rating":
      return <Star className="w-4 h-4 text-amber-500" />;
    default:
      return <ShortTextPlaceholder />;
  }
}

function ShortTextPlaceholder() {
  return <AlignLeft className="w-4 h-4 text-slate-500" />;
}

export default function GoogleFormBuilder({
  title,
  onTitleChange,
  description,
  onDescriptionChange,
  isActive,
  onIsActiveChange,
  questions,
  onQuestionsChange,
  displayStyle,
  onDisplayStyleChange,
  passMapping,
  onPassMappingChange,
  isLegacySurvey,
  isSaving,
  hasUnsavedChanges,
  saveSuccessMsg,
  saveErrorMsg,
  onSave,
  publicUrl,
}: GoogleFormBuilderProps) {
  // "header" | question index
  const [activeId, setActiveId] = useState<string>("header");
  const [dragIdx, setDragIdx] = useState<number | null>(null);
  const [dragOverIdx, setDragOverIdx] = useState<number | null>(null);
  const [showDescIds, setShowDescIds] = useState<Record<string, boolean>>({});
  const [showAdvanced, setShowAdvanced] = useState(displayStyle === "BOARDING_PASS");
  const optionFocusRef = useRef<{ qId: string; optIdx: number } | null>(null);

  // Ctrl+S / Cmd+S to save
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") {
        e.preventDefault();
        onSave();
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [onSave]);

  // Focus newly added option input
  useEffect(() => {
    if (optionFocusRef.current) {
      const { qId, optIdx } = optionFocusRef.current;
      const el = document.getElementById(`opt-input-${qId}-${optIdx}`) as HTMLInputElement | null;
      if (el) {
        el.focus();
        el.select();
      }
      optionFocusRef.current = null;
    }
  }, [questions]);

  const updateQuestion = (idx: number, patch: Partial<FormQuestion>) => {
    const copy = [...questions];
    copy[idx] = { ...copy[idx], ...patch };
    onQuestionsChange(copy);
  };

  const handleTypeChange = (idx: number, nextType: FormQuestionType) => {
    const current = questions[idx];
    const patch: Partial<FormQuestion> = { type: nextType };
    if (isChoiceType(nextType) && (!current.options || current.options.length === 0)) {
      patch.options = ["Option 1", "Option 2"];
    }
    updateQuestion(idx, patch);
  };

  const handleAddQuestion = (afterIdx?: number) => {
    const newQ = createEmptyQuestion("single-select");
    const copy = [...questions];
    const insertAt =
      afterIdx !== undefined
        ? afterIdx + 1
        : activeId !== "header"
        ? Math.max(
            0,
            copy.findIndex((q) => q.id === activeId) + 1
          )
        : copy.length;
    copy.splice(insertAt, 0, newQ);
    onQuestionsChange(copy);
    setActiveId(newQ.id);
    setTimeout(() => {
      document.getElementById(`q-card-${newQ.id}`)?.scrollIntoView({
        behavior: "smooth",
        block: "center",
      });
    }, 60);
  };

  const handleAddSection = () => {
    const sec = createSectionBreak();
    const copy = [...questions];
    const insertAt =
      activeId !== "header"
        ? Math.max(
            0,
            copy.findIndex((q) => q.id === activeId) + 1
          )
        : copy.length;
    copy.splice(insertAt, 0, sec);
    onQuestionsChange(copy);
    setActiveId(sec.id);
    setTimeout(() => {
      document.getElementById(`q-card-${sec.id}`)?.scrollIntoView({
        behavior: "smooth",
        block: "center",
      });
    }, 60);
  };

  const handleDuplicateQuestion = (idx: number) => {
    const original = questions[idx];
    const clone: FormQuestion = {
      ...JSON.parse(JSON.stringify(original)),
      id: createQuestionId(isSectionType(original.type) ? "sec" : "q"),
    };
    const copy = [...questions];
    copy.splice(idx + 1, 0, clone);
    onQuestionsChange(copy);
    setActiveId(clone.id);
  };

  const handleDeleteQuestion = (idx: number) => {
    const copy = questions.filter((_, i) => i !== idx);
    onQuestionsChange(copy);
    if (copy.length === 0) {
      setActiveId("header");
    } else {
      const nextActive = copy[Math.min(idx, copy.length - 1)];
      setActiveId(nextActive.id);
    }
  };

  const handleMoveQuestion = (fromIdx: number, toIdx: number) => {
    if (toIdx < 0 || toIdx >= questions.length || fromIdx === toIdx) return;
    const copy = [...questions];
    const [moved] = copy.splice(fromIdx, 1);
    copy.splice(toIdx, 0, moved);
    onQuestionsChange(copy);
  };

  const handleUpdateOption = (qIdx: number, optIdx: number, val: string) => {
    const currentOpts = [...(questions[qIdx].options || [])];
    currentOpts[optIdx] = val;
    updateQuestion(qIdx, { options: currentOpts });
  };

  const handleAddOption = (qIdx: number, focusNew = true) => {
    const q = questions[qIdx];
    const currentOpts = [...(q.options || [])];
    const nextIdx = currentOpts.length;
    currentOpts.push(`Option ${nextIdx + 1}`);
    updateQuestion(qIdx, { options: currentOpts });
    if (focusNew) {
      optionFocusRef.current = { qId: q.id, optIdx: nextIdx };
    }
  };

  const handleRemoveOption = (qIdx: number, optIdx: number) => {
    const currentOpts = (questions[qIdx].options || []).filter((_, i) => i !== optIdx);
    updateQuestion(qIdx, { options: currentOpts });
  };

  // Drag and Drop handlers
  const onDragStart = (idx: number) => {
    setDragIdx(idx);
  };
  const onDragOver = (e: React.DragEvent, idx: number) => {
    e.preventDefault();
    if (dragOverIdx !== idx) setDragOverIdx(idx);
  };
  const onDrop = (e: React.DragEvent, idx: number) => {
    e.preventDefault();
    if (dragIdx !== null && dragIdx !== idx) {
      handleMoveQuestion(dragIdx, idx);
    }
    setDragIdx(null);
    setDragOverIdx(null);
  };
  const onDragEnd = () => {
    setDragIdx(null);
    setDragOverIdx(null);
  };

  // Compute question display numbers (skipping section headers)
  let runningNum = 0;
  const totalSections = questions.filter((q) => isSectionType(q.type)).length;
  let runningSec = 0;

  return (
    <div className="relative rounded-3xl bg-[#f3f2fb] dark:bg-zinc-950/90 border border-slate-200/80 dark:border-zinc-800/80 px-3 sm:px-6 py-6 sm:py-8 transition-colors">
      {/* Top Floating Status / Save Bar */}
      <div className="max-w-3xl mx-auto mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 text-xs">
          {saveSuccessMsg ? (
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 font-semibold">
              <CheckCircle2 className="w-3.5 h-3.5" />
              {saveSuccessMsg}
            </span>
          ) : saveErrorMsg ? (
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800 font-semibold">
              <AlertCircle className="w-3.5 h-3.5" />
              {saveErrorMsg}
            </span>
          ) : hasUnsavedChanges ? (
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800 font-semibold">
              <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse" />
              Unsaved changes (Ctrl+S to save)
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/80 dark:bg-zinc-900/80 text-slate-500 dark:text-zinc-400 border border-slate-200/70 dark:border-zinc-800 font-medium">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
              All changes saved
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          <a
            href={publicUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-white dark:bg-zinc-900 text-slate-700 dark:text-zinc-200 border border-slate-200 dark:border-zinc-700 hover:border-[#5746e3]/50 hover:text-[#5746e3] transition shadow-xs"
          >
            <Eye className="w-3.5 h-3.5" />
            <span>Preview</span>
          </a>

          <button
            type="button"
            onClick={onSave}
            disabled={isSaving}
            className={`inline-flex items-center gap-1.5 px-4 py-1.5 rounded-xl text-xs font-bold transition shadow-xs cursor-pointer disabled:opacity-60 ${
              hasUnsavedChanges
                ? "bg-[#5746e3] hover:bg-[#4636c7] text-white ring-2 ring-[#5746e3]/30"
                : "bg-[#5746e3] hover:bg-[#4636c7] text-white"
            }`}
          >
            <Save className="w-3.5 h-3.5" />
            <span>{isSaving ? "Saving..." : "Save Form"}</span>
          </button>
        </div>
      </div>

      {/* Main Editor Grid: Centered Public-View Canvas + Sticky Google Forms Side Toolbar */}
      <div className="max-w-3xl mx-auto relative flex gap-4 items-start">
        <div className="flex-1 min-w-0 space-y-4 pb-16">
          {/* =====================================================
              FORM HEADER CARD (Matches Screenshot 2 Public View!)
          ===================================================== */}
          <div
            onClick={() => setActiveId("header")}
            className={`bg-white dark:bg-zinc-900 rounded-2xl shadow-sm border border-slate-200 dark:border-zinc-800 overflow-hidden transition-all cursor-text ${
              activeId === "header"
                ? "ring-1 ring-[#5746e3]/20 shadow-md"
                : "hover:border-slate-300 dark:hover:border-zinc-700"
            }`}
          >
            {/* Signature Purple/Indigo Top Accent Bar from Public View */}
            <div className="h-2.5 w-full bg-[#5746e3]" />

            <div
              className={`p-6 sm:p-7 space-y-4 transition-all ${
                activeId === "header" ? "border-l-[6px] border-l-[#5746e3]" : "border-l-[6px] border-l-transparent"
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#5746e3] dark:text-[#8b7ff5] uppercase tracking-wider">
                  Unisole Form Builder
                </span>

                <label
                  onClick={(e) => e.stopPropagation()}
                  className="inline-flex items-center gap-2 text-xs font-semibold cursor-pointer select-none"
                >
                  <span className={isActive ? "text-emerald-600 dark:text-emerald-400" : "text-slate-400"}>
                    {isActive ? "Accepting responses" : "Closed"}
                  </span>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={isActive}
                    onClick={() => onIsActiveChange(!isActive)}
                    className={`relative inline-flex h-5 w-9 shrink-0 rounded-full transition-colors ${
                      isActive ? "bg-[#5746e3]" : "bg-slate-300 dark:bg-zinc-700"
                    }`}
                  >
                    <span
                      className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform mt-0.5 ${
                        isActive ? "translate-x-4.5" : "translate-x-0.5"
                      }`}
                    />
                  </button>
                </label>
              </div>

              <input
                type="text"
                value={title}
                onChange={(e) => onTitleChange(e.target.value)}
                placeholder="Untitled form"
                className="w-full text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white tracking-tight bg-transparent border-b border-transparent hover:border-slate-200 dark:hover:border-zinc-700 focus:border-[#5746e3] focus:outline-none pb-1 transition-colors placeholder:text-slate-300"
              />

              <textarea
                rows={Math.max(2, (description.match(/\n/g)?.length || 0) + 1)}
                value={description}
                onChange={(e) => onDescriptionChange(e.target.value)}
                placeholder="Form description (tell respondents what this form is about...)"
                className="w-full text-sm text-slate-600 dark:text-slate-300 leading-relaxed bg-slate-50/70 dark:bg-zinc-800/40 rounded-xl px-3.5 py-2.5 border border-slate-100 dark:border-zinc-800 focus:border-[#5746e3] focus:bg-white dark:focus:bg-zinc-900 focus:outline-none resize-none transition-colors placeholder:text-slate-400"
              />

              <div className="pt-2 border-t border-slate-100 dark:border-zinc-800 flex items-center justify-between text-xs">
                <span className="text-red-500 font-medium">* Indicates required question</span>
                <span className="text-slate-400 font-mono">
                  {questions.filter((q) => !isSectionType(q.type)).length} questions
                  {totalSections > 0 ? ` • ${totalSections} sections` : ""}
                </span>
              </div>
            </div>
          </div>

          {/* =====================================================
              EMPTY STATE
          ===================================================== */}
          {questions.length === 0 && (
            <div className="bg-white dark:bg-zinc-900 rounded-2xl border-2 border-dashed border-slate-300 dark:border-zinc-700 p-10 text-center space-y-3">
              <p className="text-sm font-semibold text-slate-700 dark:text-zinc-300">
                Your form has no questions yet
              </p>
              <p className="text-xs text-slate-500 dark:text-zinc-400">
                Click the button below to add your first question, just like Google Forms.
              </p>
              <button
                type="button"
                onClick={() => handleAddQuestion()}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#5746e3] hover:bg-[#4636c7] text-white text-xs font-bold shadow-xs cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Add Question</span>
              </button>
            </div>
          )}

          {/* =====================================================
              QUESTION & SECTION CARDS
          ===================================================== */}
          {questions.map((q, idx) => {
            const isSection = isSectionType(q.type);
            if (isSection) {
              runningSec += 1;
            } else {
              runningNum += 1;
            }
            const displayNum = runningNum;
            const displaySecNum = runningSec;
            const isFocused = activeId === q.id;
            const qType = normalizeQuestionType(q.type);
            const showDesc = Boolean(showDescIds[q.id] || q.description || q.subtitle);
            const isDropTarget = dragOverIdx === idx && dragIdx !== idx;

            if (isSection) {
              return (
                <div
                  key={q.id || idx}
                  id={`q-card-${q.id}`}
                  draggable
                  onDragStart={() => onDragStart(idx)}
                  onDragOver={(e) => onDragOver(e, idx)}
                  onDrop={(e) => onDrop(e, idx)}
                  onDragEnd={onDragEnd}
                  onClick={() => setActiveId(q.id)}
                  className={`group rounded-2xl overflow-hidden transition-all cursor-pointer ${
                    isDropTarget ? "ring-2 ring-[#5746e3] translate-y-0.5" : ""
                  } ${
                    isFocused
                      ? "bg-white dark:bg-zinc-900 shadow-md border border-slate-200 dark:border-zinc-700"
                      : "bg-white/95 dark:bg-zinc-900/90 shadow-sm border border-slate-200 dark:border-zinc-800 hover:border-slate-300"
                  }`}
                >
                  {/* Section header pill bar */}
                  <div className="bg-[#5746e3] px-4 py-1.5 flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-white">
                    <span>Section {displaySecNum} of {totalSections}</span>
                    <div className="flex items-center gap-1 opacity-80">
                      <GripVertical className="w-3.5 h-3.5 cursor-grab" />
                    </div>
                  </div>
                  <div
                    className={`p-5 space-y-2 ${
                      isFocused ? "border-l-[6px] border-l-[#5746e3]" : "border-l-[6px] border-l-transparent"
                    }`}
                  >
                    {isFocused ? (
                      <>
                        <input
                          type="text"
                          value={q.title || ""}
                          onChange={(e) => updateQuestion(idx, { title: e.target.value })}
                          placeholder="Section title"
                          className="w-full text-lg font-bold text-slate-900 dark:text-white bg-transparent border-b border-slate-200 dark:border-zinc-700 focus:border-[#5746e3] focus:outline-none pb-1"
                        />
                        <input
                          type="text"
                          value={q.description || ""}
                          onChange={(e) => updateQuestion(idx, { description: e.target.value })}
                          placeholder="Section description (optional)"
                          className="w-full text-xs text-slate-600 dark:text-slate-300 bg-transparent border-b border-transparent focus:border-[#5746e3] focus:outline-none py-1"
                        />
                        <div className="pt-3 mt-2 border-t border-slate-100 dark:border-zinc-800 flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={(e) => { e.stopPropagation(); handleMoveQuestion(idx, idx - 1); }}
                            disabled={idx === 0}
                            className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-zinc-800 disabled:opacity-30"
                            title="Move up"
                          >
                            <ChevronUp className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={(e) => { e.stopPropagation(); handleMoveQuestion(idx, idx + 1); }}
                            disabled={idx === questions.length - 1}
                            className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-zinc-800 disabled:opacity-30"
                            title="Move down"
                          >
                            <ChevronDown className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={(e) => { e.stopPropagation(); handleDuplicateQuestion(idx); }}
                            className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-zinc-800"
                            title="Duplicate section"
                          >
                            <Copy className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={(e) => { e.stopPropagation(); handleDeleteQuestion(idx); }}
                            className="p-2 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                            title="Delete section"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </>
                    ) : (
                      <div>
                        <h3 className="text-base font-bold text-slate-900 dark:text-white">
                          {q.title || "Untitled section"}
                        </h3>
                        {q.description && (
                          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                            {q.description}
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              );
            }

            return (
              <div
                key={q.id || idx}
                id={`q-card-${q.id}`}
                draggable
                onDragStart={() => onDragStart(idx)}
                onDragOver={(e) => onDragOver(e, idx)}
                onDrop={(e) => onDrop(e, idx)}
                onDragEnd={onDragEnd}
                onClick={() => setActiveId(q.id)}
                className={`group bg-white dark:bg-zinc-900 rounded-2xl border transition-all relative overflow-hidden ${
                  isDropTarget ? "ring-2 ring-[#5746e3] translate-y-0.5" : ""
                } ${
                  isFocused
                    ? "border-slate-200 dark:border-zinc-700 shadow-lg"
                    : "border-slate-200 dark:border-zinc-800 shadow-sm hover:border-slate-300 dark:hover:border-zinc-700 cursor-pointer"
                }`}
              >
                {/* Drag Handle centered at top (classic Google Forms cue) */}
                <div
                  className={`flex justify-center pt-1.5 pb-0.5 transition-opacity ${
                    isFocused ? "opacity-60" : "opacity-0 group-hover:opacity-50"
                  }`}
                >
                  <GripVertical className="w-4 h-4 text-slate-400 rotate-90 cursor-grab active:cursor-grabbing" />
                </div>

                <div
                  className={`px-6 pb-6 pt-2 transition-all ${
                    isFocused
                      ? "border-l-[6px] border-l-[#5746e3]"
                      : "border-l-[6px] border-l-transparent"
                  }`}
                >
                  {isFocused ? (
                    /* =============================================
                       EDIT MODE (Google Forms Active Card)
                    ============================================= */
                    <div className="space-y-4">
                      {/* Row 1: Question Title + Type Dropdown */}
                      <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-start">
                        <div className="flex-1 flex items-center gap-2 bg-slate-50 dark:bg-zinc-800/70 rounded-t-lg px-3.5 py-2.5 border-b-2 border-slate-300 dark:border-zinc-600 focus-within:border-[#5746e3] transition-colors">
                          <span className="text-sm font-bold text-[#5746e3] dark:text-[#8b7ff5] shrink-0">
                            {displayNum}.
                          </span>
                          <input
                            type="text"
                            value={q.title || ""}
                            onChange={(e) => updateQuestion(idx, { title: e.target.value })}
                            placeholder="Question"
                            className="w-full text-base font-semibold text-slate-900 dark:text-white bg-transparent focus:outline-none placeholder:text-slate-400"
                          />
                        </div>

                        <div className="relative sm:w-52 shrink-0">
                          <div className="flex items-center gap-2 px-3 py-2.5 rounded-lg border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 hover:border-slate-300">
                            {getTypeIcon(qType)}
                            <select
                              value={qType}
                              onChange={(e) =>
                                handleTypeChange(idx, e.target.value as FormQuestionType)
                              }
                              className="w-full text-xs font-semibold text-slate-800 dark:text-zinc-100 bg-transparent focus:outline-none cursor-pointer"
                            >
                              {QUESTION_TYPE_OPTIONS.map((opt) => (
                                <option
                                  key={opt.value}
                                  value={opt.value}
                                  className="text-slate-900 bg-white"
                                >
                                  {opt.label}
                                </option>
                              ))}
                            </select>
                          </div>
                        </div>
                      </div>

                      {/* Optional Description / Helper text */}
                      {showDesc ? (
                        <input
                          type="text"
                          value={q.description ?? q.subtitle ?? ""}
                          onChange={(e) =>
                            updateQuestion(idx, { description: e.target.value, subtitle: undefined })
                          }
                          placeholder="Description (optional helper text shown under question)"
                          className="w-full text-xs text-slate-600 dark:text-slate-300 bg-transparent border-b border-slate-200 dark:border-zinc-700 focus:border-[#5746e3] focus:outline-none py-1.5"
                        />
                      ) : (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setShowDescIds((prev) => ({ ...prev, [q.id]: true }));
                          }}
                          className="text-[11px] font-medium text-slate-400 hover:text-[#5746e3] transition-colors"
                        >
                          + Add description
                        </button>
                      )}

                      {/* Type-specific Inline Editor */}
                      <div className="pt-1">
                        {isChoiceType(qType) && (
                          <div className="space-y-2">
                            {(q.options || []).map((opt, optIdx) => (
                              <div key={optIdx} className="flex items-center gap-3 group/opt">
                                {qType === "single-select" && (
                                  <Circle className="w-4 h-4 text-slate-300 dark:text-zinc-600 shrink-0" />
                                )}
                                {qType === "multi-select" && (
                                  <Square className="w-4 h-4 text-slate-300 dark:text-zinc-600 shrink-0" />
                                )}
                                {qType === "dropdown" && (
                                  <span className="text-xs font-mono text-slate-400 w-4 text-center shrink-0">
                                    {optIdx + 1}.
                                  </span>
                                )}
                                <input
                                  id={`opt-input-${q.id}-${optIdx}`}
                                  type="text"
                                  value={opt}
                                  onChange={(e) => handleUpdateOption(idx, optIdx, e.target.value)}
                                  onKeyDown={(e) => {
                                    if (e.key === "Enter") {
                                      e.preventDefault();
                                      handleAddOption(idx, true);
                                    }
                                  }}
                                  placeholder={`Option ${optIdx + 1}`}
                                  className="flex-1 text-sm text-slate-800 dark:text-slate-100 bg-transparent border-b border-transparent hover:border-slate-200 dark:hover:border-zinc-700 focus:border-[#5746e3] focus:outline-none py-1 transition-colors"
                                />
                                {(q.options || []).length > 1 && (
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      handleRemoveOption(idx, optIdx);
                                    }}
                                    className="p-1 rounded-md text-slate-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 opacity-60 group-hover/opt:opacity-100 transition"
                                    title="Remove option"
                                  >
                                    <X className="w-4 h-4" />
                                  </button>
                                )}
                              </div>
                            ))}

                            {/* Other option indicator */}
                            {q.allowOther && qType !== "dropdown" && (
                              <div className="flex items-center gap-3 text-sm text-slate-400">
                                {qType === "single-select" ? (
                                  <Circle className="w-4 h-4 text-slate-300 shrink-0" />
                                ) : (
                                  <Square className="w-4 h-4 text-slate-300 shrink-0" />
                                )}
                                <span className="flex-1 border-b border-dashed border-slate-300 dark:border-zinc-700 py-1">
                                  Other...
                                </span>
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    updateQuestion(idx, { allowOther: false });
                                  }}
                                  className="p-1 rounded-md text-slate-400 hover:text-rose-500"
                                  title='Remove "Other" option'
                                >
                                  <X className="w-4 h-4" />
                                </button>
                              </div>
                            )}

                            {/* Add Option / Add Other row */}
                            <div className="flex flex-wrap items-center gap-2 pt-1 pl-7 text-xs">
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleAddOption(idx, true);
                                }}
                                className="font-semibold text-slate-500 hover:text-slate-900 dark:hover:text-white border-b border-transparent hover:border-slate-300 py-0.5 cursor-pointer"
                              >
                                Add option
                              </button>
                              {qType !== "dropdown" && !q.allowOther && (
                                <>
                                  <span className="text-slate-400">or</span>
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      updateQuestion(idx, { allowOther: true });
                                    }}
                                    className="font-semibold text-[#5746e3] dark:text-[#8b7ff5] hover:underline py-0.5 cursor-pointer"
                                  >
                                    add "Other"
                                  </button>
                                </>
                              )}
                            </div>
                          </div>
                        )}

                        {qType === "short_text" && (
                          <div className="max-w-md space-y-1.5">
                            <input
                              type="text"
                              value={q.placeholder || ""}
                              onChange={(e) => updateQuestion(idx, { placeholder: e.target.value })}
                              placeholder="Short answer text (optional placeholder)"
                              className="w-full text-sm text-slate-500 dark:text-slate-400 bg-transparent border-b border-dotted border-slate-300 dark:border-zinc-700 focus:border-[#5746e3] focus:outline-none py-1.5"
                            />
                          </div>
                        )}

                        {qType === "long_text" && (
                          <div className="max-w-lg">
                            <input
                              type="text"
                              value={q.placeholder || ""}
                              onChange={(e) => updateQuestion(idx, { placeholder: e.target.value })}
                              placeholder="Long answer text (optional placeholder)"
                              className="w-full text-sm text-slate-500 dark:text-slate-400 bg-transparent border-b border-dotted border-slate-300 dark:border-zinc-700 focus:border-[#5746e3] focus:outline-none py-1.5"
                            />
                          </div>
                        )}

                        {qType === "phone" && (
                          <div className="max-w-xs border-b border-dotted border-slate-300 dark:border-zinc-700 py-1.5 text-sm font-mono text-slate-400">
                            10-digit mobile number
                          </div>
                        )}

                        {qType === "email" && (
                          <div className="max-w-xs border-b border-dotted border-slate-300 dark:border-zinc-700 py-1.5 text-sm text-slate-400">
                            name@example.com
                          </div>
                        )}

                        {qType === "number" && (
                          <div className="max-w-[160px] border-b border-dotted border-slate-300 dark:border-zinc-700 py-1.5 text-sm text-slate-400">
                            123
                          </div>
                        )}

                        {qType === "date" && (
                          <div className="inline-flex items-center gap-2 border-b border-dotted border-slate-300 dark:border-zinc-700 py-1.5 text-sm text-slate-400">
                            <span>Day, Month, Year</span>
                            <Calendar className="w-4 h-4" />
                          </div>
                        )}

                        {qType === "rating" && (
                          <div className="flex items-center gap-2 py-1">
                            {[1, 2, 3, 4, 5].map((n) => (
                              <div key={n} className="flex flex-col items-center gap-1">
                                <span className="text-[11px] text-slate-400">{n}</span>
                                <Star className="w-6 h-6 text-slate-300 dark:text-zinc-600" />
                              </div>
                            ))}
                          </div>
                        )}
                      </div>

                      {/* Bottom Google Forms Action Bar */}
                      <div className="pt-4 mt-2 border-t border-slate-100 dark:border-zinc-800 flex flex-wrap items-center justify-between gap-3">
                        <span className="text-[10px] font-mono text-slate-400">
                          key: {q.id}
                        </span>

                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleMoveQuestion(idx, idx - 1);
                            }}
                            disabled={idx === 0}
                            className="p-2 rounded-lg text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-zinc-800 disabled:opacity-30 transition"
                            title="Move up"
                          >
                            <ChevronUp className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleMoveQuestion(idx, idx + 1);
                            }}
                            disabled={idx === questions.length - 1}
                            className="p-2 rounded-lg text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-zinc-800 disabled:opacity-30 transition"
                            title="Move down"
                          >
                            <ChevronDown className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleDuplicateQuestion(idx);
                            }}
                            className="p-2 rounded-lg text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-zinc-800 transition"
                            title="Duplicate"
                          >
                            <Copy className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleDeleteQuestion(idx);
                            }}
                            className="p-2 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition"
                            title="Delete"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>

                          <div className="w-px h-5 bg-slate-200 dark:bg-zinc-700 mx-2" />

                          <label
                            onClick={(e) => e.stopPropagation()}
                            className="flex items-center gap-2 text-xs font-medium text-slate-700 dark:text-zinc-300 cursor-pointer select-none"
                          >
                            <span>Required</span>
                            <button
                              type="button"
                              role="switch"
                              aria-checked={Boolean(q.required)}
                              onClick={() => updateQuestion(idx, { required: !q.required })}
                              className={`relative inline-flex h-5 w-9 shrink-0 rounded-full transition-colors ${
                                q.required ? "bg-[#5746e3]" : "bg-slate-300 dark:bg-zinc-700"
                              }`}
                            >
                              <span
                                className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform mt-0.5 ${
                                  q.required ? "translate-x-4.5" : "translate-x-0.5"
                                }`}
                              />
                            </button>
                          </label>
                        </div>
                      </div>
                    </div>
                  ) : (
                    /* =============================================
                       PREVIEW MODE (Matches Public View!)
                    ============================================= */
                    <div className="space-y-3">
                      <div>
                        <h3 className="text-base font-semibold text-slate-900 dark:text-white leading-snug">
                          {displayNum}. {q.title || q.label || "Untitled question"}
                          {q.required && <span className="text-red-500 ml-1">*</span>}
                        </h3>
                        {(q.description || q.subtitle) && (
                          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                            {q.description || q.subtitle}
                          </p>
                        )}
                      </div>

                      {qType === "short_text" && (
                        <div className="w-full sm:w-2/3 border-b border-slate-300 dark:border-zinc-700 py-2 text-sm text-slate-400">
                          {q.placeholder || "Your answer"}
                        </div>
                      )}

                      {qType === "long_text" && (
                        <div className="w-full border-b border-slate-300 dark:border-zinc-700 py-2 text-sm text-slate-400">
                          {q.placeholder || "Your answer"}
                        </div>
                      )}

                      {qType === "phone" && (
                        <div className="w-full sm:w-1/2 border-b border-slate-300 dark:border-zinc-700 py-2 text-sm font-mono text-slate-400">
                          {q.placeholder || "10-digit mobile number"}
                        </div>
                      )}

                      {qType === "email" && (
                        <div className="w-full sm:w-2/3 border-b border-slate-300 dark:border-zinc-700 py-2 text-sm text-slate-400">
                          {q.placeholder || "name@example.com"}
                        </div>
                      )}

                      {qType === "number" && (
                        <div className="w-40 border-b border-slate-300 dark:border-zinc-700 py-2 text-sm text-slate-400">
                          {q.placeholder || "Enter number"}
                        </div>
                      )}

                      {qType === "date" && (
                        <div className="inline-flex items-center gap-4 border-b border-slate-300 dark:border-zinc-700 py-2 text-sm text-slate-400">
                          <span>DD / MM / YYYY</span>
                          <Calendar className="w-4 h-4" />
                        </div>
                      )}

                      {qType === "dropdown" && (
                        <div className="w-full sm:w-64 px-3 py-2 rounded-lg border border-slate-200 dark:border-zinc-700 text-sm text-slate-500 flex items-center justify-between">
                          <span>Choose ({q.options?.length || 0} options)</span>
                          <ChevronDown className="w-4 h-4" />
                        </div>
                      )}

                      {qType === "single-select" && (
                        <div className="space-y-2 pt-0.5">
                          {(q.options || []).map((opt, i) => (
                            <div
                              key={i}
                              className="flex items-center gap-3 text-sm text-slate-700 dark:text-slate-300"
                            >
                              <Circle className="w-4 h-4 text-slate-300 dark:text-zinc-600 shrink-0" />
                              <span>{opt}</span>
                            </div>
                          ))}
                          {q.allowOther && (
                            <div className="flex items-center gap-3 text-sm text-slate-400">
                              <Circle className="w-4 h-4 text-slate-300 shrink-0" />
                              <span>Other...</span>
                            </div>
                          )}
                        </div>
                      )}

                      {qType === "multi-select" && (
                        <div className="space-y-2 pt-0.5">
                          {(q.options || []).map((opt, i) => (
                            <div
                              key={i}
                              className="flex items-center gap-3 text-sm text-slate-700 dark:text-slate-300"
                            >
                              <Square className="w-4 h-4 text-slate-300 dark:text-zinc-600 shrink-0" />
                              <span>{opt}</span>
                            </div>
                          ))}
                          {q.allowOther && (
                            <div className="flex items-center gap-3 text-sm text-slate-400">
                              <Square className="w-4 h-4 text-slate-300 shrink-0" />
                              <span>Other...</span>
                            </div>
                          )}
                        </div>
                      )}

                      {qType === "rating" && (
                        <div className="flex items-center gap-2 pt-1">
                          {[1, 2, 3, 4, 5].map((star) => (
                            <Star key={star} className="w-6 h-6 text-slate-300 dark:text-zinc-600" />
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            );
          })}

          {/* Inline quick-add row at the bottom */}
          {questions.length > 0 && (
            <div className="flex items-center justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => handleAddQuestion(questions.length - 1)}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 hover:border-[#5746e3] text-xs font-semibold text-slate-700 dark:text-zinc-200 hover:text-[#5746e3] shadow-xs transition cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Add question</span>
              </button>
              <button
                type="button"
                onClick={handleAddSection}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 hover:border-[#5746e3] text-xs font-semibold text-slate-700 dark:text-zinc-200 hover:text-[#5746e3] shadow-xs transition cursor-pointer"
              >
                <Heading2 className="w-4 h-4" />
                <span>Add section</span>
              </button>
            </div>
          )}

          {/* Advanced Form Presentation Settings (Collapsible) */}
          {!isLegacySurvey && (
            <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-slate-200 dark:border-zinc-800 shadow-sm overflow-hidden mt-4">
              <button
                type="button"
                onClick={() => setShowAdvanced((v) => !v)}
                className="w-full px-5 py-3.5 flex items-center justify-between text-xs font-semibold text-slate-700 dark:text-zinc-200 hover:bg-slate-50 dark:hover:bg-zinc-800/50 transition cursor-pointer"
              >
                <span className="flex items-center gap-2">
                  <Settings2 className="w-4 h-4 text-[#5746e3]" />
                  Display style &amp; presentation settings
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#5746e3]/10 text-[#5746e3] dark:text-[#8b7ff5]">
                    {displayStyle === "BOARDING_PASS" ? "Boarding Pass" : "Standard"}
                  </span>
                </span>
                <ChevronDown
                  className={`w-4 h-4 text-slate-400 transition-transform ${
                    showAdvanced ? "rotate-180" : ""
                  }`}
                />
              </button>

              {showAdvanced && (
                <div className="px-5 pb-5 pt-2 border-t border-slate-100 dark:border-zinc-800 space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label
                        htmlFor="form-display-style"
                        className="block text-xs font-bold text-slate-700 dark:text-zinc-300 mb-1"
                      >
                        Display style
                      </label>
                      <select
                        id="form-display-style"
                        value={displayStyle}
                        onChange={(e) =>
                          onDisplayStyleChange(
                            e.target.value === "BOARDING_PASS" ? "BOARDING_PASS" : "STANDARD"
                          )
                        }
                        className="w-full px-3 py-2 text-xs rounded-xl bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 text-slate-900 dark:text-zinc-100 font-semibold"
                      >
                        <option value="STANDARD">Standard (Google Form style)</option>
                        <option value="BOARDING_PASS">Boarding Pass (Interactive ticket)</option>
                      </select>
                    </div>
                  </div>

                  {displayStyle === "BOARDING_PASS" && (() => {
                    const nonSectionQuestions = questions.filter((q) => !isSectionType(q.type));
                    const singleValueQuestions = nonSectionQuestions.filter(
                      (q) => (q.type || "short_text") !== "multi-select"
                    );
                    const dateQuestions = nonSectionQuestions.filter((q) => q.type === "date");

                    const mappingFields: Array<{
                      key: keyof PassMapping;
                      label: string;
                      options: FormQuestion[];
                      excludeId?: string;
                    }> = [
                      { key: "passenger", label: "Passenger", options: singleValueQuestions },
                      {
                        key: "from",
                        label: "From",
                        options: singleValueQuestions,
                        excludeId: passMapping.to,
                      },
                      {
                        key: "to",
                        label: "To",
                        options: singleValueQuestions,
                        excludeId: passMapping.from,
                      },
                      { key: "date", label: "Date", options: dateQuestions },
                      { key: "travelClass", label: "Class", options: singleValueQuestions },
                    ];

                    return (
                      <div className="p-4 rounded-xl bg-indigo-50/60 dark:bg-indigo-950/30 border border-indigo-200/70 dark:border-indigo-900/60 space-y-3">
                        <div className="flex items-center gap-1.5 text-xs font-bold text-indigo-900 dark:text-indigo-200">
                          <Ticket className="w-4 h-4" />
                          <span>Boarding Pass Field Mapping</span>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                          {mappingFields.map((field) => {
                            const selectable = field.options.filter(
                              (q) => !field.excludeId || q.id !== field.excludeId
                            );
                            return (
                              <div key={field.key}>
                                <label
                                  htmlFor={`bp-map-${field.key}`}
                                  className="block text-[11px] font-bold text-slate-600 dark:text-zinc-300 mb-1"
                                >
                                  {field.label}
                                </label>
                                <select
                                  id={`bp-map-${field.key}`}
                                  value={passMapping[field.key]}
                                  onChange={(e) =>
                                    onPassMappingChange({
                                      ...passMapping,
                                      [field.key]: e.target.value,
                                    })
                                  }
                                  className="w-full px-2.5 py-1.5 text-xs rounded-lg bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-700 text-slate-900 dark:text-zinc-100"
                                >
                                  <option value="">Not mapped</option>
                                  {selectable.map((q) => (
                                    <option key={q.id} value={q.id}>
                                      {q.title || q.label || q.id} ({q.id})
                                    </option>
                                  ))}
                                </select>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })()}
                </div>
              )}
            </div>
          )}
        </div>

        {/* =====================================================
            FLOATING VERTICAL GOOGLE FORMS TOOLBAR (Desktop)
        ===================================================== */}
        <div className="hidden md:flex flex-col gap-1.5 bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-2xl p-1.5 shadow-md sticky top-20 shrink-0">
          <button
            type="button"
            onClick={() => handleAddQuestion()}
            title="Add question"
            className="w-10 h-10 rounded-xl flex items-center justify-center text-slate-600 dark:text-zinc-300 hover:bg-[#5746e3]/10 hover:text-[#5746e3] transition cursor-pointer"
          >
            <Plus className="w-5 h-5" />
          </button>
          <button
            type="button"
            onClick={handleAddSection}
            title="Add section"
            className="w-10 h-10 rounded-xl flex items-center justify-center text-slate-600 dark:text-zinc-300 hover:bg-[#5746e3]/10 hover:text-[#5746e3] transition cursor-pointer"
          >
            <Heading2 className="w-5 h-5" />
          </button>
          <div className="h-px bg-slate-100 dark:bg-zinc-800 my-0.5" />
          <a
            href={publicUrl}
            target="_blank"
            rel="noreferrer"
            title="Preview live form"
            className="w-10 h-10 rounded-xl flex items-center justify-center text-slate-600 dark:text-zinc-300 hover:bg-[#5746e3]/10 hover:text-[#5746e3] transition"
          >
            <Eye className="w-4 h-4" />
          </a>
          <button
            type="button"
            onClick={onSave}
            disabled={isSaving}
            title="Save form (Ctrl+S)"
            className={`w-10 h-10 rounded-xl flex items-center justify-center transition cursor-pointer ${
              hasUnsavedChanges
                ? "bg-[#5746e3] text-white hover:bg-[#4636c7]"
                : "text-slate-600 dark:text-zinc-300 hover:bg-[#5746e3]/10 hover:text-[#5746e3]"
            }`}
          >
            <Save className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Mobile Sticky Bottom Toolbar */}
      <div className="md:hidden fixed bottom-4 left-1/2 -translate-x-1/2 z-30 flex items-center gap-1 bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-700 rounded-2xl p-1.5 shadow-xl">
        <button
          type="button"
          onClick={() => handleAddQuestion()}
          className="flex items-center gap-1 px-3 py-2 rounded-xl text-xs font-semibold text-slate-700 dark:text-zinc-200 hover:bg-[#5746e3]/10 hover:text-[#5746e3]"
        >
          <Plus className="w-4 h-4" />
          <span>Question</span>
        </button>
        <button
          type="button"
          onClick={handleAddSection}
          className="flex items-center gap-1 px-3 py-2 rounded-xl text-xs font-semibold text-slate-700 dark:text-zinc-200 hover:bg-[#5746e3]/10 hover:text-[#5746e3]"
        >
          <Heading2 className="w-4 h-4" />
          <span>Section</span>
        </button>
        <button
          type="button"
          onClick={onSave}
          disabled={isSaving}
          className="flex items-center gap-1 px-3.5 py-2 rounded-xl text-xs font-bold bg-[#5746e3] text-white"
        >
          <Save className="w-4 h-4" />
          <span>{isSaving ? "..." : "Save"}</span>
        </button>
      </div>
    </div>
  );
}
