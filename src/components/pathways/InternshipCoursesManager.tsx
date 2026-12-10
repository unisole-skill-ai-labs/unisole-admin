import React, { useCallback, useEffect, useState } from "react";
import { useSelector } from "react-redux";
import {
  Plus,
  Edit2,
  Search,
  CheckCircle,
  XCircle,
  AlertCircle,
  RefreshCw,
  BookOpen,
  Link2,
} from "lucide-react";
import Badge from "../ui/Badge";
import Button from "../ui/Button";
import Modal from "../ui/Modal";
import Input from "../ui/Input";

interface ProgramOption {
  id: string;
  code: string;
  name: string;
  streams: Array<{ id: string; name: string }>;
}

interface ExistingCourseOption {
  id: string;
  title: string;
  slug: string;
  status: string;
}

interface InternshipCourseItem {
  pricingId: string;
  pathwayId: string;
  slug: string;
  title: string;
  description: string;
  pricePaise: number;
  isActive: boolean;
  linkedCourseId: string | null;
  linkedCourseTitle: string | null;
  streamLabel: string;
  streamGroup: string;
  duration: string;
  eligibleProgramIds: string[];
  eligibleStreamIds: string[];
  excludeStreamIds: string[];
  highlights: string[];
}

interface FormState {
  title: string;
  description: string;
  streamLabel: string;
  streamGroup: string;
  duration: string;
  priceRupees: string;
  existingCourseId: string;
  eligibleProgramIds: string[];
  eligibleStreamIds: string[];
  excludeStreamIds: string[];
  isActive: boolean;
}

const EMPTY_FORM: FormState = {
  title: "",
  description: "",
  streamLabel: "",
  streamGroup: "GENERAL",
  duration: "120 Hours (8–10 Weeks)",
  priceRupees: "988",
  existingCourseId: "",
  eligibleProgramIds: [],
  eligibleStreamIds: [],
  excludeStreamIds: [],
  isActive: true,
};

export default function InternshipCoursesManager({ baseUrl }: { baseUrl: string }) {
  const token = useSelector((s: any) => s.auth?.token);
  const [courses, setCourses] = useState<InternshipCourseItem[]>([]);
  const [existingCourses, setExistingCourses] = useState<ExistingCourseOption[]>([]);
  const [programs, setPrograms] = useState<ProgramOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [streamFilter, setStreamFilter] = useState("ALL");
  const [editing, setEditing] = useState<"create" | InternshipCourseItem | null>(null);
  const [form, setForm] = useState<FormState>(EMPTY_FORM);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`${baseUrl}/api/admin/internship-courses`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to load internship courses");
      setCourses(data.courses || []);
      setExistingCourses(data.existingCourses || []);
      setPrograms(data.programs || []);
    } catch (err: any) {
      setError(err?.message || "Failed to load internship courses");
    } finally {
      setLoading(false);
    }
  }, [baseUrl, token]);

  useEffect(() => {
    if (token) loadData();
  }, [token, loadData]);

  const openCreate = () => {
    setForm(EMPTY_FORM);
    setEditing("create");
    setError(null);
  };

  const openEdit = (item: InternshipCourseItem) => {
    setForm({
      title: item.title,
      description: item.description,
      streamLabel: item.streamLabel,
      streamGroup: item.streamGroup || "GENERAL",
      duration: item.duration || "120 Hours (8–10 Weeks)",
      priceRupees: String(Math.round((item.pricePaise || 98800) / 100)),
      existingCourseId: item.linkedCourseId || "",
      eligibleProgramIds: item.eligibleProgramIds || [],
      eligibleStreamIds: item.eligibleStreamIds || [],
      excludeStreamIds: item.excludeStreamIds || [],
      isActive: item.isActive,
    });
    setEditing(item);
    setError(null);
  };

  const toggleId = (list: string[], id: string): string[] =>
    list.includes(id) ? list.filter((x) => x !== id) : [...list, id];

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const payload = {
        title: form.title.trim(),
        description: form.description.trim(),
        streamLabel: form.streamLabel.trim(),
        streamGroup: form.streamGroup,
        duration: form.duration.trim(),
        pricePaise: Math.round(Number(form.priceRupees || 988) * 100),
        existingCourseId: form.existingCourseId || null,
        eligibleProgramIds: form.eligibleProgramIds,
        eligibleStreamIds: form.eligibleStreamIds,
        excludeStreamIds: form.excludeStreamIds,
        isActive: form.isActive,
      };

      const isCreate = editing === "create";
      const url = isCreate
        ? `${baseUrl}/api/admin/internship-courses`
        : `${baseUrl}/api/admin/internship-courses/${(editing as InternshipCourseItem).pathwayId}`;

      const res = await fetch(url, {
        method: isCreate ? "POST" : "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to save internship course");

      setEditing(null);
      await loadData();
    } catch (err: any) {
      setError(err?.message || "Failed to save internship course");
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (item: InternshipCourseItem) => {
    try {
      const res = await fetch(`${baseUrl}/api/admin/internship-courses/${item.pathwayId}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ isActive: !item.isActive }),
      });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Failed to update status");
      }
      await loadData();
    } catch (err: any) {
      setError(err?.message || "Failed to toggle status");
    }
  };

  const streamGroups = Array.from(new Set(courses.map((c) => c.streamLabel).filter(Boolean)));
  const filtered = courses.filter((c) => {
    const q = search.toLowerCase();
    const matchesSearch =
      !q ||
      c.title.toLowerCase().includes(q) ||
      c.streamLabel.toLowerCase().includes(q) ||
      (c.linkedCourseTitle || "").toLowerCase().includes(q);
    const matchesStream = streamFilter === "ALL" || c.streamLabel === streamFilter;
    return matchesSearch && matchesStream;
  });

  const bscStreams = programs.find((p) => p.id === "prg_bsc")?.streams || [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black tracking-tight text-zinc-900 dark:text-zinc-100">
            Internship Courses &amp; Projects
          </h1>
          <p className="text-sm text-zinc-500 dark:text-zinc-400">
            Manage /internship project tracks, pricing (₹988), stream eligibility, or link existing LMS courses.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={loadData} disabled={loading}>
            <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
            <span>Refresh</span>
          </Button>
          <Button size="sm" onClick={openCreate}>
            <Plus className="w-4 h-4" />
            <span>Add Internship Course</span>
          </Button>
        </div>
      </div>

      {error && (
        <div className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 dark:border-rose-900/50 dark:bg-rose-950/30 dark:text-rose-300">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <Input
            value={search}
            onChange={(e: any) => setSearch(e.target.value)}
            placeholder="Search courses or streams..."
            className="pl-9"
          />
        </div>
        <select
          value={streamFilter}
          onChange={(e) => setStreamFilter(e.target.value)}
          className="h-10 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-3 text-sm"
        >
          <option value="ALL">All Streams ({courses.length})</option>
          {streamGroups.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
      </div>

      <div className="grid grid-cols-1 gap-3">
        {filtered.map((item) => (
          <div
            key={item.pathwayId}
            className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-4 flex flex-wrap items-start justify-between gap-4"
          >
            <div className="space-y-1.5 flex-1 min-w-[260px]">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                  {item.streamLabel || "General"}
                </span>
                <Badge variant={item.isActive ? "emerald" : "rose"}>
                  {item.isActive ? "Active" : "Hidden"}
                </Badge>
                <span className="text-xs font-mono font-bold px-2 py-0.5 rounded bg-zinc-100 dark:bg-zinc-800">
                  ₹{Math.round((item.pricePaise || 0) / 100)}
                </span>
              </div>
              <h3 className="text-base font-bold text-zinc-900 dark:text-zinc-100">{item.title}</h3>
              <p className="text-xs text-zinc-500 dark:text-zinc-400 line-clamp-2">{item.description}</p>
              <div className="flex flex-wrap items-center gap-3 pt-1 text-[11px] text-zinc-500">
                <span className="inline-flex items-center gap-1">
                  <BookOpen className="w-3.5 h-3.5" />
                  {item.duration}
                </span>
                {item.linkedCourseTitle && (
                  <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-medium">
                    <Link2 className="w-3.5 h-3.5" />
                    LMS Course: {item.linkedCourseTitle}
                  </span>
                )}
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <Button variant="outline" size="sm" onClick={() => openEdit(item)}>
                <Edit2 className="w-3.5 h-3.5" />
                <span>Edit</span>
              </Button>
              <Button variant="outline" size="sm" onClick={() => handleToggleActive(item)}>
                {item.isActive ? (
                  <>
                    <XCircle className="w-3.5 h-3.5 text-rose-500" />
                    <span>Hide</span>
                  </>
                ) : (
                  <>
                    <CheckCircle className="w-3.5 h-3.5 text-emerald-500" />
                    <span>Activate</span>
                  </>
                )}
              </Button>
            </div>
          </div>
        ))}
      </div>

      {editing && (
        <Modal
          isOpen={true}
          onClose={() => setEditing(null)}
          title={editing === "create" ? "Add Internship Course / Project" : "Edit Internship Course"}
        >
          <form onSubmit={handleSave} className="space-y-4 max-h-[75vh] overflow-y-auto pr-1">
            <div>
              <label className="block text-xs font-bold uppercase text-zinc-500 mb-1">
                Course / Project Title *
              </label>
              <Input
                required
                value={form.title}
                onChange={(e: any) => setForm((f) => ({ ...f, title: e.target.value }))}
                placeholder="e.g., Generative AI"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold uppercase text-zinc-500 mb-1">
                  Stream Label
                </label>
                <Input
                  value={form.streamLabel}
                  onChange={(e: any) => setForm((f) => ({ ...f, streamLabel: e.target.value }))}
                  placeholder="e.g., BCA – Computer Applications & CS"
                />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase text-zinc-500 mb-1">
                  Program Fee (₹ incl. 18% GST)
                </label>
                <Input
                  type="number"
                  min={0}
                  value={form.priceRupees}
                  onChange={(e: any) => setForm((f) => ({ ...f, priceRupees: e.target.value }))}
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase text-zinc-500 mb-1">
                Description
              </label>
              <textarea
                rows={3}
                value={form.description}
                onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                className="w-full rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-3 text-sm"
                placeholder="Brief summary shown to students on /internship"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase text-zinc-500 mb-1">
                Link Existing LMS Course (Optional — unlocks its modules/lessons on payment)
              </label>
              <select
                value={form.existingCourseId}
                onChange={(e) => setForm((f) => ({ ...f, existingCourseId: e.target.value }))}
                className="w-full h-10 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-3 text-sm"
              >
                <option value="">Create / Keep Dedicated Internship Course</option>
                {existingCourses.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.title} ({c.id})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase text-zinc-500 mb-1.5">
                Eligible Degree Programs (leave empty to show for all)
              </label>
              <div className="flex flex-wrap gap-2">
                {programs
                  .filter((p) => p.code !== "OTHER")
                  .map((p) => {
                    const checked = form.eligibleProgramIds.includes(p.id);
                    return (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() =>
                          setForm((f) => ({
                            ...f,
                            eligibleProgramIds: toggleId(f.eligibleProgramIds, p.id),
                          }))
                        }
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                          checked
                            ? "bg-indigo-600 text-white border-indigo-600"
                            : "bg-zinc-50 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 border-zinc-200 dark:border-zinc-700"
                        }`}
                      >
                        {p.name}
                      </button>
                    );
                  })}
              </div>
            </div>

            {form.eligibleProgramIds.includes("prg_bsc") && bscStreams.length > 0 && (
              <div>
                <label className="block text-xs font-bold uppercase text-zinc-500 mb-1.5">
                  Eligible B.Sc. Streams
                </label>
                <div className="flex flex-wrap gap-2">
                  {bscStreams.map((s) => {
                    const checked = form.eligibleStreamIds.includes(s.id);
                    return (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() =>
                          setForm((f) => ({
                            ...f,
                            eligibleStreamIds: toggleId(f.eligibleStreamIds, s.id),
                          }))
                        }
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                          checked
                            ? "bg-emerald-600 text-white border-emerald-600"
                            : "bg-zinc-50 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 border-zinc-200 dark:border-zinc-700"
                        }`}
                      >
                        {s.name}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <label className="flex items-center gap-2 text-sm font-medium pt-1">
              <input
                type="checkbox"
                checked={form.isActive}
                onChange={(e) => setForm((f) => ({ ...f, isActive: e.target.checked }))}
              />
              <span>Visible &amp; active on /internship</span>
            </label>

            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" onClick={() => setEditing(null)}>
                Cancel
              </Button>
              <Button type="submit" disabled={saving}>
                {saving ? "Saving..." : editing === "create" ? "Create Course" : "Save Changes"}
              </Button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
