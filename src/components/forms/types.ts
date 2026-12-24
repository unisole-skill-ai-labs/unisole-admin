export type FormQuestionType =
  | "short_text"
  | "long_text"
  | "single-select"
  | "multi-select"
  | "dropdown"
  | "phone"
  | "email"
  | "number"
  | "date"
  | "rating"
  | "section"
  | "text"
  | "textarea";

export interface FormQuestion {
  id: string;
  title?: string;
  label?: string;
  description?: string;
  subtitle?: string;
  type?: FormQuestionType | string;
  required?: boolean;
  placeholder?: string;
  category?: string;
  options?: string[];
  allowOther?: boolean;
}

export interface QuestionTypeOption {
  value: FormQuestionType;
  label: string;
  group: "text" | "choice" | "other";
  shortLabel: string;
}

export const QUESTION_TYPE_OPTIONS: QuestionTypeOption[] = [
  { value: "short_text", label: "Short answer", shortLabel: "Short text", group: "text" },
  { value: "long_text", label: "Paragraph", shortLabel: "Paragraph", group: "text" },
  { value: "single-select", label: "Multiple choice", shortLabel: "Multiple choice", group: "choice" },
  { value: "multi-select", label: "Checkboxes", shortLabel: "Checkboxes", group: "choice" },
  { value: "dropdown", label: "Dropdown", shortLabel: "Dropdown", group: "choice" },
  { value: "phone", label: "Phone number", shortLabel: "Phone", group: "other" },
  { value: "email", label: "Email address", shortLabel: "Email", group: "other" },
  { value: "number", label: "Number", shortLabel: "Number", group: "other" },
  { value: "date", label: "Date", shortLabel: "Date", group: "other" },
  { value: "rating", label: "Rating (1–5 stars)", shortLabel: "Rating", group: "other" },
];

export function normalizeQuestionType(type?: string): FormQuestionType {
  if (!type) return "short_text";
  if (type === "text") return "short_text";
  if (type === "textarea") return "long_text";
  return type as FormQuestionType;
}

export function isChoiceType(type?: string): boolean {
  const t = normalizeQuestionType(type);
  return t === "single-select" || t === "multi-select" || t === "dropdown";
}

export function isSectionType(type?: string): boolean {
  return type === "section";
}

export function createQuestionId(prefix = "q"): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
}

export function createEmptyQuestion(type: FormQuestionType = "single-select"): FormQuestion {
  const base: FormQuestion = {
    id: createQuestionId("q"),
    title: "Untitled question",
    description: "",
    type,
    required: false,
  };
  if (isChoiceType(type)) {
    base.options = ["Option 1", "Option 2"];
  }
  return base;
}

export function createSectionBreak(): FormQuestion {
  return {
    id: createQuestionId("sec"),
    title: "Untitled section",
    description: "",
    type: "section",
    required: false,
  };
}

export function formatAnswerCell(val: any, otherVal?: any): string {
  if (val === undefined || val === null || val === "") return "";
  if (Array.isArray(val)) {
    const items = val.map((v) =>
      v === "__OTHER__" ? (otherVal ? `Other: ${otherVal}` : "Other") : String(v)
    );
    return items.join(", ");
  }
  if (val === "__OTHER__") {
    return otherVal ? `Other: ${otherVal}` : "Other";
  }
  if (typeof val === "object") {
    try {
      return JSON.stringify(val);
    } catch {
      return String(val);
    }
  }
  return String(val);
}

export function escapeCsvCell(val: any): string {
  if (val === null || val === undefined) return '""';
  const str = Array.isArray(val) ? val.join("; ") : String(val);
  return `"${str.replace(/"/g, '""')}"`;
}
