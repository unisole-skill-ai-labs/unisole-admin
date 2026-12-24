import React, { useState, useRef, useEffect } from "react";
import {
  Plus,
  Copy,
  Trash2,
  GripVertical,
  ChevronUp,
  ChevronDown,
  Save,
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
  publicUrl?: string;
}

function getTypeIcon(type?: string) {
  const t = normalizeQuestionType(type);
  switch (t) {
    case "short_text":
    case "long_text":
      return <AlignLeft className="w-4 h-4 text-zinc-400 shrink-0" />;
    case "single-select":
      return <Circle className="w-4 h-4 text-[#5746e3] shrink-0" />;
    case "multi-select":
      return <ListChecks className="w-4 h-4 text-[#5746e3] shrink-0" />;
    case "dropdown":
      return <ChevronDownSquare className="w-4 h-4 text-[#5746e3] shrink-0" />;
    case "phone":
      return <Phone className="w-4 h-4 text-emerald-500 shrink-0" />;
    case "email":
      return <Mail className="w-4 h-4 text-blue-500 shrink-0" />;
    case "number":
      return <Hash className="w-4 h-4 text-amber-500 shrink-0" />;
    case "date":
      return <Calendar className="w-4 h-4 text-rose-500 shrink-0" />;
    case "rating":
      return <Star className="w-4 h-4 text-amber-500 shrink-0" />;
    default:
      return <AlignLeft className="w-4 h-4 text-zinc-400 shrink-0" />;
  }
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
}: GoogleFormBuilderProps) {
  const [activeId, setActiveId] = useState<string>("header");
  const [dragIdx, setDragIdx] = useState<number | null>(null);
  const [dragOverIdx, setDragOverIdx] = useState<number | null>(null);
  const [showDescIds, setShowDescIds] = useState<Record<string, boolean>>({});
  const [showStyleSettings, setShowStyleSettings] = useState(displayStyle === "BOARDING_PASS");
  const optionFocusRef = useRef<{ qId: string; optIdx: number } | null>(null);
  const newItemFocusRef = useRef<string | null>(null);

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

  // Focus newly added option input cleanly without shifting scroll
  useEffect(() => {
    if (optionFocusRef.current) {
      const { qId, optIdx } = optionFocusRef.current;
      const el = document.getElementById(`opt-input-${qId}-${optIdx}`) as HTMLInputElement | null;
      if (el) {
        el.focus({ preventScroll: true });
        el.select();
      }
      optionFocusRef.current = null;
    }
  }, [questions]);

  // Focus newly added question/section title and gently reveal only if offscreen
  useEffect(() => {
    if (!newItemFocusRef.current) return;
    const targetId = newItemFocusRef.current;
    newItemFocusRef.current = null;

    requestAnimationFrame(() => {
      const card = document.getElementById(`q-card-${targetId}`);
      if (!card) return;
      const rect = card.getBoundingClientRect();
      const isOffscreen = rect.top < 72 || rect.bottom > window.innerHeight - 24;
      if (isOffscreen) {
        card.scrollIntoView({ behavior: "auto", block: "nearest" });
      }
      const input = document.getElementById(`q-title-${targetId}`) as HTMLInputElement | null;
      if (input) {
        input.focus({ preventScroll: true });
        input.select();
      }
    });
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

  const getInsertIndex = (afterIdx?: number) => {
    if (afterIdx !== undefined) return afterIdx + 1;
    if (activeId !== "header") {
      const found = questions.findIndex((q) => q.id === activeId);
      if (found >= 0) return found + 1;
    }
    return questions.length;
  };

  const handleAddQuestion = (afterIdx?: number) => {
    const newQ = createEmptyQuestion("single-select");
    const copy = [...questions];
    copy.splice(getInsertIndex(afterIdx), 0, newQ);
    onQuestionsChange(copy);
    setActiveId(newQ.id);
    newItemFocusRef.current = newQ.id;
  };

  const handleAddSection = (afterIdx?: number) => {
    const sec = createSectionBreak();
    const copy = [...questions];
    copy.splice(getInsertIndex(afterIdx), 0, sec);
    onQuestionsChange(copy);
    setActiveId(sec.id);
    newItemFocusRef.current = sec.id;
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
    newItemFocusRef.current = clone.id;
  };

  const handleDeleteQuestion = (idx: number) => {
    const copy = questions.filter((_, i) => i !== idx);
    onQuestionsChange(copy);
    if (copy.length === 0) {
      setActiveId("header");
    } else {
      setActiveId(copy[Math.min(idx, copy.length - 1)].id);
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

  // Drag & drop
  const onDragStart = (idx: number) => setDragIdx(idx);
  const onDragOver = (e: React.DragEvent, idx: number) => {
    e.preventDefault();
    if (dragOverIdx !== idx) setDragOverIdx(idx);
  };
  const onDrop = (e: React.DragEvent, idx: number) => {
    e.preventDefault();
    if (dragIdx !== null && dragIdx !== idx) handleMoveQuestion(dragIdx, idx);
    setDragIdx(null);
    setDragOverIdx(null);
  };
  const onDragEnd = () => {
    setDragIdx(null);
    setDragOverIdx(null);
  };

  let runningNum = 0;
  const totalSections = questions.filter((q) => isSectionType(q.type)).length;
  let runningSec = 0;

  return (
    <div className="max-w-2xl mx-auto pt-1 pb-20">
      {/* Compact Save Status Bar */}
      <div className="flex items-center justify-between gap-3 mb-4 min-h-[34px]">
        <div className="text-xs">
          {saveSuccessMsg ? (
            <span className="inline-flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400 font-medium">
              <CheckCircle2 className="w-3.5 h-3.5" />
              {saveSuccessMsg}
            </span>
          ) : saveErrorMsg ? (
            <span className="inline-flex items-center gap-1.5 text-rose-600 dark:text-rose-400 font-medium">
              <AlertCircle className="w-3.5 h-3.5" />
              {saveErrorMsg}
            </span>
          ) : hasUnsavedChanges ? (
            <span className="inline-flex items-center gap-1.5 text-amber-600 dark:text-amber-400 font-medium">
              <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
              Unsaved changes
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 text-zinc-400 font-medium">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
              Saved
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={onSave}
          disabled={isSaving}
          className={`inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer disabled:opacity-60 ${
            hasUnsavedChanges
              ? "bg-[#5746e3] hover:bg-[#4636c7] text-white"
              : "bg-zinc-200/80 dark:bg-zinc-800 hover:bg-zinc-300/80 dark:hover:bg-zinc-700 text-zinc-700 dark:text-zinc-200"
          }`}
        >
          <Save className="w-3.5 h-3.5" />
          <span>{isSaving ? "Saving..." : "Save"}</span>
        </button>
      </div>

      {/* Main Canvas + Minimal Side Rail */}
      <div className="relative flex gap-3 items-start">
        <div className="flex-1 min-w-0 space-y-3">
          {/* Header Card */}
          <div
            onClick={() => setActiveId("header")}
            className={`bg-white dark:bg-zinc-900 rounded-xl border border-zinc-200 dark:border-zinc-800 overflow-hidden cursor-text ${
              activeId === "header" ? "border-l-4 border-l-[#5746e3]" : ""
            }`}
          >
            <div className="h-2 bg-[#5746e3]" />
            <div className="p-5 sm:p-6 space-y-3">
              <div className="flex items-start justify-between gap-4">
                <input
                  type="text"
                  value={title}
                  onChange={(e) => onTitleChange(e.target.value)}
                  placeholder="Form title"
                  className="flex-1 min-w-0 text-2xl font-bold text-zinc-900 dark:text-white bg-transparent border-b border-transparent focus:border-[#5746e3] focus:outline-none pb-0.5 placeholder:text-zinc-400"
                />

                <label
                  onClick={(e) => e.stopPropagation()}
                  className="inline-flex items-center gap-2 pt-1.5 text-xs text-zinc-500 dark:text-zinc-400 cursor-pointer select-none shrink-0"
                  title="Accepting responses"
                >
                  <span className="hidden sm:inline">{isActive ? "Open" : "Closed"}</span>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={isActive}
                    onClick={() => onIsActiveChange(!isActive)}
                    className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors ${
                      isActive ? "bg-[#5746e3]" : "bg-zinc-300 dark:bg-zinc-700"
                    }`}
                  >
                    <span
                      className={`inline-block h-3.5 w-3.5 rounded-full bg-white shadow transition-transform ${
                        isActive ? "translate-x-4" : "translate-x-1"
                      }`}
                    />
                  </button>
                </label>
              </div>

              <textarea
                rows={Math.max(1, (description.match(/\n/g)?.length || 0) + 1)}
                value={description}
                onChange={(e) => onDescriptionChange(e.target.value)}
                placeholder="Form description (optional)"
                className="w-full text-sm text-zinc-600 dark:text-zinc-300 bg-transparent border-b border-transparent hover:border-zinc-200 dark:hover:border-zinc-700 focus:border-[#5746e3] focus:outline-none resize-none py-1 placeholder:text-zinc-500"
              />
            </div>
          </div>

          {/* Empty State */}
          {questions.length === 0 && (
            <div className="bg-white dark:bg-zinc-900 rounded-xl border border-dashed border-zinc-300 dark:border-zinc-700 p-8 text-center">
              <button
                type="button"
                onClick={() => handleAddQuestion()}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#5746e3] hover:bg-[#4636c7] text-white text-xs font-semibold cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Add Question</span>
              </button>
            </div>
          )}

          {/* Questions & Sections */}
          {questions.map((q, idx) => {
            const isSection = isSectionType(q.type);
            if (isSection) runningSec += 1;
            else runningNum += 1;
            const displayNum = runningNum;
            const displaySecNum = runningSec;
            const isFocused = activeId === q.id;
            const qType = normalizeQuestionType(q.type);
            const showDesc = Boolean(showDescIds[q.id] || q.description || q.subtitle);
            const isDropTarget = dragOverIdx === idx && dragIdx !== idx;

            if (isSection) {
              return (
                <div
                  key={q.id}
                  id={`q-card-${q.id}`}
                  draggable
                  onDragStart={() => onDragStart(idx)}
                  onDragOver={(e) => onDragOver(e, idx)}
                  onDrop={(e) => onDrop(e, idx)}
                  onDragEnd={onDragEnd}
                  onClick={() => setActiveId(q.id)}
                  className={`bg-white dark:bg-zinc-900 rounded-xl border overflow-hidden cursor-pointer ${
                    isDropTarget
                      ? "border-[#5746e3] ring-1 ring-[#5746e3]"
                      : isFocused
                      ? "border-zinc-300 dark:border-zinc-700 border-l-4 border-l-[#5746e3]"
                      : "border-zinc-200 dark:border-zinc-800 hover:border-zinc-300 dark:hover:border-zinc-700"
                  }`}
                >
                  <div className="bg-[#5746e3] px-4 py-1 flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-white">
                    <span>
                      Section {displaySecNum} of {totalSections}
                    </span>
                    <GripVertical className="w-3.5 h-3.5 opacity-80 cursor-grab" />
                  </div>
                  <div className="p-4 sm:p-5 space-y-2">
                    {isFocused ? (
                      <>
                        <input
                          id={`q-title-${q.id}`}
                          type="text"
                          value={q.title || ""}
                          onChange={(e) => updateQuestion(idx, { title: e.target.value })}
                          placeholder="Section title"
                          className="w-full text-base font-bold text-zinc-900 dark:text-white bg-transparent border-b border-zinc-200 dark:border-zinc-700 focus:border-[#5746e3] focus:outline-none pb-1"
                        />
                        <input
                          type="text"
                          value={q.description || ""}
                          onChange={(e) => updateQuestion(idx, { description: e.target.value })}
                          placeholder="Description (optional)"
                          className="w-full text-xs text-zinc-500 dark:text-zinc-400 bg-transparent border-b border-transparent focus:border-[#5746e3] focus:outline-none py-1"
                        />
                        <div className="pt-2 flex items-center justify-end gap-1">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleMoveQuestion(idx, idx - 1);
                            }}
                            disabled={idx === 0}
                            className="p-1.5 rounded-md text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 disabled:opacity-30"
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
                            className="p-1.5 rounded-md text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 disabled:opacity-30"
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
                            className="p-1.5 rounded-md text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800"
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
                            className="p-1.5 rounded-md text-zinc-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                            title="Delete"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </>
                    ) : (
                      <div>
                        <h3 className="text-base font-bold text-zinc-900 dark:text-white">
                          {q.title || "Untitled section"}
                        </h3>
                        {q.description && (
                          <p className="text-xs text-zinc-500 mt-0.5">{q.description}</p>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              );
            }

            return (
              <div
                key={q.id}
                id={`q-card-${q.id}`}
                draggable
                onDragStart={() => onDragStart(idx)}
                onDragOver={(e) => onDragOver(e, idx)}
                onDrop={(e) => onDrop(e, idx)}
                onDragEnd={onDragEnd}
                onClick={() => setActiveId(q.id)}
                className={`group bg-white dark:bg-zinc-900 rounded-xl border p-5 cursor-pointer ${
                  isDropTarget
                    ? "border-[#5746e3] ring-1 ring-[#5746e3]"
                    : isFocused
                    ? "border-zinc-300 dark:border-zinc-700 border-l-4 border-l-[#5746e3]"
                    : "border-zinc-200 dark:border-zinc-800 hover:border-zinc-300 dark:hover:border-zinc-700"
                }`}
              >
                {isFocused ? (
                  <div className="space-y-3.5">
                    {/* Row 1: Title + Type selector */}
                    <div className="flex flex-col sm:flex-row gap-2.5 items-stretch sm:items-center">
                      <div className="flex-1 flex items-center gap-2 border-b border-zinc-300 dark:border-zinc-700 focus-within:border-[#5746e3] pb-1.5">
                        <span className="text-sm font-semibold text-[#5746e3] dark:text-[#8b7ff5] shrink-0">
                          {displayNum}.
                        </span>
                        <input
                          id={`q-title-${q.id}`}
                          type="text"
                          value={q.title || ""}
                          onChange={(e) => updateQuestion(idx, { title: e.target.value })}
                          placeholder="Question"
                          className="w-full text-sm sm:text-base font-semibold text-zinc-900 dark:text-white bg-transparent focus:outline-none placeholder:text-zinc-500"
                        />
                      </div>

                      <div className="flex items-center gap-2 px-2.5 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 sm:w-44 shrink-0">
                        {getTypeIcon(qType)}
                        <select
                          value={qType}
                          onChange={(e) =>
                            handleTypeChange(idx, e.target.value as FormQuestionType)
                          }
                          className="w-full text-xs font-medium text-zinc-800 dark:text-zinc-100 bg-transparent focus:outline-none cursor-pointer"
                        >
                          {QUESTION_TYPE_OPTIONS.map((opt) => (
                            <option
                              key={opt.value}
                              value={opt.value}
                              className="text-zinc-900 bg-white"
                            >
                              {opt.label}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    {/* Optional description */}
                    {showDesc ? (
                      <input
                        type="text"
                        value={q.description ?? q.subtitle ?? ""}
                        onChange={(e) =>
                          updateQuestion(idx, { description: e.target.value, subtitle: undefined })
                        }
                        placeholder="Helper text (optional)"
                        className="w-full text-xs text-zinc-500 dark:text-zinc-400 bg-transparent border-b border-zinc-200 dark:border-zinc-700 focus:border-[#5746e3] focus:outline-none py-1"
                      />
                    ) : (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setShowDescIds((prev) => ({ ...prev, [q.id]: true }));
                        }}
                        className="text-[11px] text-zinc-400 hover:text-[#5746e3]"
                      >
                        + Helper text
                      </button>
                    )}

                    {/* Answer Editor / Input preview */}
                    <div>
                      {isChoiceType(qType) && (
                        <div className="space-y-2">
                          {(q.options || []).map((opt, optIdx) => (
                            <div key={optIdx} className="flex items-center gap-2.5">
                              {qType === "single-select" && (
                                <Circle className="w-4 h-4 text-zinc-400 shrink-0" />
                              )}
                              {qType === "multi-select" && (
                                <Square className="w-4 h-4 text-zinc-400 shrink-0" />
                              )}
                              {qType === "dropdown" && (
                                <span className="text-xs font-mono text-zinc-400 w-4 text-center shrink-0">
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
                                className="flex-1 text-sm text-zinc-800 dark:text-zinc-100 bg-transparent border-b border-transparent hover:border-zinc-200 dark:hover:border-zinc-700 focus:border-[#5746e3] focus:outline-none py-1"
                              />
                              {(q.options || []).length > 1 && (
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleRemoveOption(idx, optIdx);
                                  }}
                                  className="p-1 rounded text-zinc-400 hover:text-rose-500"
                                  title="Remove"
                                >
                                  <X className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </div>
                          ))}

                          {q.allowOther && qType !== "dropdown" && (
                            <div className="flex items-center gap-2.5 text-sm text-zinc-400">
                              {qType === "single-select" ? (
                                <Circle className="w-4 h-4 shrink-0" />
                              ) : (
                                <Square className="w-4 h-4 shrink-0" />
                              )}
                              <span className="flex-1 border-b border-dashed border-zinc-300 dark:border-zinc-700 py-1">
                                Other
                              </span>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  updateQuestion(idx, { allowOther: false });
                                }}
                                className="p-1 rounded text-zinc-400 hover:text-rose-500"
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          )}

                          <div className="flex items-center gap-2 pt-1 pl-6 text-xs">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleAddOption(idx, true);
                              }}
                              className="font-medium text-zinc-500 hover:text-zinc-900 dark:hover:text-white cursor-pointer"
                            >
                              + Add option
                            </button>
                            {qType !== "dropdown" && !q.allowOther && (
                              <>
                                <span className="text-zinc-500">·</span>
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    updateQuestion(idx, { allowOther: true });
                                  }}
                                  className="font-medium text-[#5746e3] dark:text-[#8b7ff5] hover:underline cursor-pointer"
                                >
                                  Add "Other"
                                </button>
                              </>
                            )}
                          </div>
                        </div>
                      )}

                      {qType === "short_text" && (
                        <div className="max-w-sm border-b border-dotted border-zinc-300 dark:border-zinc-700 py-1.5 text-sm text-zinc-400">
                          Short answer text
                        </div>
                      )}
                      {qType === "long_text" && (
                        <div className="max-w-md border-b border-dotted border-zinc-300 dark:border-zinc-700 py-1.5 text-sm text-zinc-400">
                          Long answer text
                        </div>
                      )}
                      {qType === "phone" && (
                        <div className="max-w-xs border-b border-dotted border-zinc-300 dark:border-zinc-700 py-1.5 text-sm font-mono text-zinc-400">
                          10-digit mobile number
                        </div>
                      )}
                      {qType === "email" && (
                        <div className="max-w-xs border-b border-dotted border-zinc-300 dark:border-zinc-700 py-1.5 text-sm text-zinc-400">
                          name@example.com
                        </div>
                      )}
                      {qType === "number" && (
                        <div className="max-w-[140px] border-b border-dotted border-zinc-300 dark:border-zinc-700 py-1.5 text-sm text-zinc-400">
                          Number
                        </div>
                      )}
                      {qType === "date" && (
                        <div className="inline-flex items-center gap-2 border-b border-dotted border-zinc-300 dark:border-zinc-700 py-1.5 text-sm text-zinc-400">
                          <span>DD / MM / YYYY</span>
                          <Calendar className="w-4 h-4" />
                        </div>
                      )}
                      {qType === "rating" && (
                        <div className="flex items-center gap-2 py-1">
                          {[1, 2, 3, 4, 5].map((n) => (
                            <Star key={n} className="w-5 h-5 text-zinc-400" />
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Clean Action Footer (no internal key clutter!) */}
                    <div className="pt-3 border-t border-zinc-100 dark:border-zinc-800 flex items-center justify-end gap-1">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleMoveQuestion(idx, idx - 1);
                        }}
                        disabled={idx === 0}
                        className="p-1.5 rounded-md text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 disabled:opacity-30"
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
                        className="p-1.5 rounded-md text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 disabled:opacity-30"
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
                        className="p-1.5 rounded-md text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800"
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
                        className="p-1.5 rounded-md text-zinc-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                        title="Delete"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>

                      <div className="w-px h-4 bg-zinc-200 dark:bg-zinc-700 mx-1.5" />

                      <label
                        onClick={(e) => e.stopPropagation()}
                        className="flex items-center gap-2 text-xs text-zinc-600 dark:text-zinc-300 cursor-pointer select-none"
                      >
                        <span>Required</span>
                        <button
                          type="button"
                          role="switch"
                          aria-checked={Boolean(q.required)}
                          onClick={() => updateQuestion(idx, { required: !q.required })}
                          className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors ${
                            q.required ? "bg-[#5746e3]" : "bg-zinc-300 dark:bg-zinc-700"
                          }`}
                        >
                          <span
                            className={`inline-block h-3.5 w-3.5 rounded-full bg-white shadow transition-transform ${
                              q.required ? "translate-x-4" : "translate-x-1"
                            }`}
                          />
                        </button>
                      </label>
                    </div>
                  </div>
                ) : (
                  /* Preview State (matches public form cleanly) */
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex-1 min-w-0 space-y-2.5">
                      <div>
                        <h3 className="text-sm sm:text-base font-semibold text-zinc-900 dark:text-white leading-snug">
                          {displayNum}. {q.title || q.label || "Untitled question"}
                          {q.required && <span className="text-red-500 ml-1">*</span>}
                        </h3>
                        {(q.description || q.subtitle) && (
                          <p className="text-xs text-zinc-500 mt-0.5">
                            {q.description || q.subtitle}
                          </p>
                        )}
                      </div>

                      {qType === "single-select" && (
                        <div className="space-y-1.5">
                          {(q.options || []).map((opt, i) => (
                            <div
                              key={i}
                              className="flex items-center gap-2.5 text-sm text-zinc-600 dark:text-zinc-300"
                            >
                              <Circle className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
                              <span>{opt}</span>
                            </div>
                          ))}
                          {q.allowOther && (
                            <div className="flex items-center gap-2.5 text-sm text-zinc-400">
                              <Circle className="w-3.5 h-3.5 shrink-0" />
                              <span>Other</span>
                            </div>
                          )}
                        </div>
                      )}

                      {qType === "multi-select" && (
                        <div className="space-y-1.5">
                          {(q.options || []).map((opt, i) => (
                            <div
                              key={i}
                              className="flex items-center gap-2.5 text-sm text-zinc-600 dark:text-zinc-300"
                            >
                              <Square className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
                              <span>{opt}</span>
                            </div>
                          ))}
                        </div>
                      )}

                      {qType === "dropdown" && (
                        <div className="w-56 px-3 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 text-xs text-zinc-400 flex items-center justify-between">
                          <span>Select ({q.options?.length || 0})</span>
                          <ChevronDown className="w-3.5 h-3.5" />
                        </div>
                      )}

                      {qType === "rating" && (
                        <div className="flex items-center gap-1.5">
                          {[1, 2, 3, 4, 5].map((star) => (
                            <Star key={star} className="w-5 h-5 text-zinc-500" />
                          ))}
                        </div>
                      )}

                      {(qType === "short_text" ||
                        qType === "long_text" ||
                        qType === "phone" ||
                        qType === "email" ||
                        qType === "number" ||
                        qType === "date") && (
                        <div className="w-full sm:w-2/3 border-b border-zinc-200 dark:border-zinc-700 pb-1.5 text-xs text-zinc-400">
                          {qType === "phone"
                            ? "10-digit mobile number"
                            : qType === "email"
                            ? "name@example.com"
                            : qType === "date"
                            ? "DD / MM / YYYY"
                            : "Your answer"}
                        </div>
                      )}
                    </div>

                    <GripVertical className="w-4 h-4 text-zinc-400 opacity-0 group-hover:opacity-60 shrink-0 cursor-grab mt-1" />
                  </div>
                )}
              </div>
            );
          })}

          {/* Single subtle inline add button */}
          {questions.length > 0 && (
            <div className="flex items-center justify-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => handleAddQuestion(questions.length - 1)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium text-zinc-600 dark:text-zinc-300 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 hover:border-[#5746e3] hover:text-[#5746e3] transition cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add question</span>
              </button>
              <button
                type="button"
                onClick={() => handleAddSection(questions.length - 1)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium text-zinc-600 dark:text-zinc-300 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 hover:border-[#5746e3] hover:text-[#5746e3] transition cursor-pointer"
              >
                <Heading2 className="w-3.5 h-3.5" />
                <span>Add section</span>
              </button>
            </div>
          )}

          {/* Optional Form Style Settings */}
          {!isLegacySurvey && (
            <div className="bg-white dark:bg-zinc-900 rounded-xl border border-zinc-200 dark:border-zinc-800 overflow-hidden mt-2">
              <button
                type="button"
                onClick={() => setShowStyleSettings((v) => !v)}
                className="w-full px-4 py-3 flex items-center justify-between text-xs font-medium text-zinc-600 dark:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-zinc-800/40 cursor-pointer"
              >
                <span className="flex items-center gap-2">
                  <Settings2 className="w-3.5 h-3.5 text-[#5746e3]" />
                  Form style
                  <span className="text-zinc-400">
                    · {displayStyle === "BOARDING_PASS" ? "Boarding Pass" : "Standard"}
                  </span>
                </span>
                <ChevronDown
                  className={`w-4 h-4 text-zinc-400 transition-transform ${
                    showStyleSettings ? "rotate-180" : ""
                  }`}
                />
              </button>

              {showStyleSettings && (
                <div className="px-4 pb-4 pt-2 border-t border-zinc-100 dark:border-zinc-800 space-y-3">
                  <div>
                    <select
                      id="form-display-style"
                      value={displayStyle}
                      onChange={(e) =>
                        onDisplayStyleChange(
                          e.target.value === "BOARDING_PASS" ? "BOARDING_PASS" : "STANDARD"
                        )
                      }
                      className="w-full sm:w-64 px-3 py-2 text-xs rounded-lg bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 text-zinc-900 dark:text-zinc-100"
                    >
                      <option value="STANDARD">Standard</option>
                      <option value="BOARDING_PASS">Boarding Pass</option>
                    </select>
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
                      <div className="p-3 rounded-lg bg-indigo-50/60 dark:bg-indigo-950/30 border border-indigo-200/60 dark:border-indigo-900/60 space-y-2.5">
                        <div className="flex items-center gap-1.5 text-xs font-semibold text-indigo-900 dark:text-indigo-200">
                          <Ticket className="w-3.5 h-3.5" />
                          <span>Boarding Pass mapping</span>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                          {mappingFields.map((field) => {
                            const selectable = field.options.filter(
                              (q) => !field.excludeId || q.id !== field.excludeId
                            );
                            return (
                              <div key={field.key}>
                                <label
                                  htmlFor={`bp-map-${field.key}`}
                                  className="block text-[11px] font-medium text-zinc-600 dark:text-zinc-300 mb-1"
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
                                  className="w-full px-2.5 py-1.5 text-xs rounded-lg bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 text-zinc-900 dark:text-zinc-100"
                                >
                                  <option value="">Not mapped</option>
                                  {selectable.map((q) => (
                                    <option key={q.id} value={q.id}>
                                      {q.title || q.label || q.id}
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

        {/* Minimal Desktop Floating Toolbar (+ Question, Section only) */}
        <div className="hidden md:flex flex-col gap-1 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-1 sticky top-20 shrink-0">
          <button
            type="button"
            onClick={() => handleAddQuestion()}
            title="Add question"
            className="w-9 h-9 rounded-lg flex items-center justify-center text-zinc-500 dark:text-zinc-300 hover:bg-[#5746e3]/10 hover:text-[#5746e3] transition cursor-pointer"
          >
            <Plus className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => handleAddSection()}
            title="Add section"
            className="w-9 h-9 rounded-lg flex items-center justify-center text-zinc-500 dark:text-zinc-300 hover:bg-[#5746e3]/10 hover:text-[#5746e3] transition cursor-pointer"
          >
            <Heading2 className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
