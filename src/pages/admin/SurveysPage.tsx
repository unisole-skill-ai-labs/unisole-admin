import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useSelector } from "react-redux";
import {
  useGetSurveysQuery,
  useCreateFormMutation,
  useDeleteFormMutation,
} from "../../store";
import {
  ClipboardList,
  ArrowRight,
  ExternalLink,
  Users,
  FileCheck2,
  Calendar,
  Layers,
  Sparkles,
  RefreshCw,
  Clock,
  Copy,
  Check,
  Plus,
  Trash2,
  X,
} from "lucide-react";
import Button from "../../components/ui/Button";
import Badge from "../../components/ui/Badge";
import { getSurveyPublicUrl } from "../../utils/surveyUrl";

export default function SurveysPage() {
  const baseUrl = useSelector((s: any) => s.settings.baseUrl);
  const navigate = useNavigate();

  const { data: surveysRes, isLoading, error, refetch } = useGetSurveysQuery(baseUrl);
  const [createForm, { isLoading: isCreating }] = useCreateFormMutation();
  const [deleteForm] = useDeleteFormMutation();
  const surveys = surveysRes?.data || [];

  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [newSlug, setNewSlug] = useState("");
  const [newDescription, setNewDescription] = useState("");
  const [includeContactFields, setIncludeContactFields] = useState(true);
  const [createError, setCreateError] = useState("");
  const [copiedSlug, setCopiedSlug] = useState<string | null>(null);

  const totalResponses = surveys.reduce(
    (acc: number, s: any) => acc + (Number(s.totalResponses ?? s.responseCount) || 0),
    0
  );
  const activeCount = surveys.filter((s: any) => s.isActive).length;

  const handleCreateForm = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreateError("");
    if (newTitle.trim().length < 2) {
      setCreateError("Please enter a form title (at least 2 characters).");
      return;
    }

    const starterQuestions = includeContactFields
      ? [
          { id: "full_name", title: "Full Name", type: "short_text", required: true },
          { id: "phone", title: "WhatsApp / Mobile Number", type: "phone", required: true },
          { id: "email", title: "Email Address", type: "email", required: false },
        ]
      : [
          { id: `q_${Date.now()}`, title: "Untitled Question", type: "short_text", required: true },
        ];

    try {
      const res: any = await createForm({
        baseUrl,
        body: {
          title: newTitle.trim(),
          slug: newSlug.trim() || undefined,
          description: newDescription.trim() || undefined,
          schema: { version: 1, questions: starterQuestions },
          isActive: true,
          metadata: { syncToLeads: true },
        },
      }).unwrap();
      setIsCreateOpen(false);
      setNewTitle("");
      setNewSlug("");
      setNewDescription("");
      if (res?.data?.slug) {
        navigate(`/forms/${res.data.slug}?tab=schema`);
      }
    } catch (err: any) {
      setCreateError(err?.data?.message || err?.message || "Failed to create form");
    }
  };

  const handleDeleteForm = async (slug: string, title: string) => {
    if (!confirm(`Delete form "${title}" and all its responses permanently?`)) return;
    try {
      await deleteForm({ baseUrl, slug }).unwrap();
    } catch (err: any) {
      alert(err?.data?.message || err?.message || "Failed to delete form");
    }
  };

  const handleCopyUrl = (slug: string) => {
    const url = getSurveyPublicUrl(slug);
    navigator.clipboard.writeText(url);
    setCopiedSlug(slug);
    setTimeout(() => setCopiedSlug(null), 2000);
  };

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-8 animate-fade-in">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-zinc-200/80 dark:border-zinc-800/80 pb-6">
        <div>
          <div className="flex items-center gap-2 text-xs font-mono font-bold uppercase tracking-wider text-violet-600 dark:text-violet-400 mb-1">
            <ClipboardList className="w-4 h-4" />
            <span>In-House Forms & Intake</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-zinc-900 dark:text-zinc-100">
            Forms
          </h1>
          <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-1 max-w-2xl">
            Create custom forms, share public links on unisole.org, collect responses, and export
            submissions to CSV.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Button
            variant="outline"
            size="sm"
            onClick={() => refetch()}
            className="flex items-center gap-2"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Refresh</span>
          </Button>
          <Button
            size="sm"
            onClick={() => setIsCreateOpen(true)}
            className="flex items-center gap-2 bg-violet-600 hover:bg-violet-700 text-white font-bold"
          >
            <Plus className="w-4 h-4" />
            <span>Create Form</span>
          </Button>
          <a
            href={getSurveyPublicUrl()}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold bg-violet-50 dark:bg-violet-950/50 text-violet-700 dark:text-violet-300 border border-violet-200 dark:border-violet-800 hover:bg-violet-100 transition-colors"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            <span>Preview Live Survey</span>
          </a>
        </div>
      </div>

      {/* Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white dark:bg-zinc-900/90 border border-zinc-200/80 dark:border-zinc-800 rounded-2xl p-5 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-bold uppercase font-mono tracking-wider text-zinc-400">
              Total Surveys
            </p>
            <h3 className="text-3xl font-black text-zinc-900 dark:text-zinc-100 mt-1">
              {surveys.length}
            </h3>
            <p className="text-[11px] text-zinc-500 mt-1 flex items-center gap-1">
              <Layers className="w-3 h-3 text-violet-500" />
              <span>Configured forms</span>
            </p>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-violet-50 dark:bg-violet-950/60 text-violet-600 dark:text-violet-400 flex items-center justify-center">
            <ClipboardList className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-white dark:bg-zinc-900/90 border border-zinc-200/80 dark:border-zinc-800 rounded-2xl p-5 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-bold uppercase font-mono tracking-wider text-zinc-400">
              Active Campaigns
            </p>
            <h3 className="text-3xl font-black text-emerald-600 dark:text-emerald-400 mt-1">
              {activeCount}
            </h3>
            <p className="text-[11px] text-zinc-500 mt-1 flex items-center gap-1">
              <Sparkles className="w-3 h-3 text-emerald-500" />
              <span>Receiving submissions</span>
            </p>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
            <FileCheck2 className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-white dark:bg-zinc-900/90 border border-zinc-200/80 dark:border-zinc-800 rounded-2xl p-5 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-bold uppercase font-mono tracking-wider text-zinc-400">
              Total Responses
            </p>
            <h3 className="text-3xl font-black text-indigo-600 dark:text-indigo-400 mt-1">
              {totalResponses}
            </h3>
            <p className="text-[11px] text-zinc-500 mt-1 flex items-center gap-1">
              <Users className="w-3 h-3 text-indigo-500" />
              <span>Syncing to Leads & Learners</span>
            </p>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
            <Users className="w-6 h-6" />
          </div>
        </div>
      </div>

      {/* Survey List Section */}
      <div className="space-y-4">
        <h2 className="text-lg font-bold text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
          <span>Configured Survey Catalog</span>
          <span className="text-xs px-2 py-0.5 rounded-full font-mono bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400">
            {surveys.length}
          </span>
        </h2>

        {isLoading ? (
          <div className="flex flex-col items-center justify-center py-16 text-zinc-400">
            <RefreshCw className="w-8 h-8 animate-spin mb-3 text-violet-500" />
            <p className="text-sm font-semibold">Loading surveys...</p>
          </div>
        ) : error ? (
          <div className="bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 rounded-2xl p-6 text-center text-rose-700 dark:text-rose-400">
            <p className="font-bold">Failed to load surveys</p>
            <p className="text-xs mt-1">Please ensure the backend engine is running.</p>
            <Button
              variant="outline"
              size="sm"
              onClick={() => refetch()}
              className="mt-3 border-rose-300 text-rose-700"
            >
              Retry
            </Button>
          </div>
        ) : surveys.length === 0 ? (
          <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-12 text-center">
            <ClipboardList className="w-12 h-12 mx-auto text-zinc-300 dark:text-zinc-600 mb-3" />
            <h3 className="text-base font-bold text-zinc-700 dark:text-zinc-300">
              No Surveys Configured Yet
            </h3>
            <p className="text-xs text-zinc-500 mt-1">
              Run the seed script `npm run db:seed:survey` in unisole-engine to seed the student skills survey.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {surveys.map((survey: any) => {
              const questionsCount = survey.schema?.questions?.length || 0;
              return (
                <div
                  key={survey.id}
                  className="group bg-white dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-800 hover:border-violet-500/50 dark:hover:border-violet-500/50 rounded-2xl p-6 shadow-xs hover:shadow-md transition-all flex flex-col justify-between"
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <h3 className="text-lg font-bold text-zinc-900 dark:text-zinc-100 group-hover:text-violet-600 dark:group-hover:text-violet-400 transition-colors">
                            {survey.title}
                          </h3>
                        </div>
                        <p className="text-xs font-mono text-zinc-400">
                          slug: <span className="text-zinc-600 dark:text-zinc-300 font-semibold">{survey.slug}</span>
                        </p>
                      </div>

                      {survey.isActive ? (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                          Active
                        </span>
                      ) : (
                        <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-zinc-100 dark:bg-zinc-800 text-zinc-500">
                          Inactive
                        </span>
                      )}
                    </div>

                    <p className="text-xs text-zinc-600 dark:text-zinc-400 line-clamp-2 leading-relaxed">
                      {survey.description || "Custom Unisole intake and feedback form."}
                    </p>

                    <div className="flex flex-wrap items-center gap-3 text-xs text-zinc-500 pt-2 border-t border-zinc-100 dark:border-zinc-800/80">
                      <div className="flex items-center gap-1.5 font-semibold text-indigo-600 dark:text-indigo-400">
                        <Users className="w-3.5 h-3.5" />
                        <span>{survey.totalResponses ?? survey.responseCount ?? 0} Submissions</span>
                      </div>
                      <div className="flex items-center gap-1.5 text-zinc-400">
                        <Layers className="w-3.5 h-3.5" />
                        <span>{questionsCount} Questions</span>
                      </div>
                      <div className="flex items-center gap-1.5 text-zinc-400">
                        <Clock className="w-3.5 h-3.5" />
                        <span>Updated {new Date(survey.updatedAt || survey.createdAt).toLocaleDateString()}</span>
                      </div>
                    </div>
                  </div>

                  <div className="mt-6 pt-4 border-t border-zinc-100 dark:border-zinc-800 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() => navigate(`/forms/${survey.slug}?tab=schema`)}
                        className="text-xs font-semibold"
                      >
                        Edit Form
                      </Button>
                      <button
                        type="button"
                        onClick={() => handleCopyUrl(survey.slug)}
                        className="p-2 rounded-xl text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
                        title="Copy Share Link"
                      >
                        {copiedSlug === survey.slug ? <Check className="w-4 h-4 text-emerald-500" /> : <Copy className="w-4 h-4" />}
                      </button>
                      <a
                        href={getSurveyPublicUrl(survey.slug)}
                        target="_blank"
                        rel="noreferrer"
                        className="p-2 rounded-xl text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
                        title="Open Live Form"
                      >
                        <ExternalLink className="w-4 h-4" />
                      </a>
                      <button
                        type="button"
                        onClick={() => handleDeleteForm(survey.slug, survey.title)}
                        className="p-2 rounded-xl text-zinc-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors"
                        title="Delete Form"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>

                    <Button
                      size="sm"
                      onClick={() => navigate(`/forms/${survey.slug}`)}
                      className="flex items-center gap-2 bg-violet-600 hover:bg-violet-700 text-white font-bold"
                    >
                      <span>Responses</span>
                      <ArrowRight className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {isCreateOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl shadow-xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-zinc-900 dark:text-zinc-100">Create New Form</h2>
              <button
                type="button"
                onClick={() => setIsCreateOpen(false)}
                className="p-1 text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleCreateForm} className="space-y-4">
              {createError && (
                <div className="p-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-xs text-rose-600 dark:text-rose-300">
                  {createError}
                </div>
              )}
              <div>
                <label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300 mb-1">
                  Form Title
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Summer Workshop Registration"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-xl bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300 mb-1">
                  Custom URL Slug (optional)
                </label>
                <input
                  type="text"
                  placeholder="e.g. summer-workshop-2026"
                  value={newSlug}
                  onChange={(e) => setNewSlug(e.target.value)}
                  className="w-full px-3 py-2 text-xs font-mono rounded-xl bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300 mb-1">
                  Description (optional)
                </label>
                <textarea
                  rows={2}
                  placeholder="Short instructions shown at the top of the form..."
                  value={newDescription}
                  onChange={(e) => setNewDescription(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-xl bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800"
                />
              </div>
              <label className="flex items-center gap-2 text-xs text-zinc-700 dark:text-zinc-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={includeContactFields}
                  onChange={(e) => setIncludeContactFields(e.target.checked)}
                />
                <span>Start with Name, WhatsApp Phone & Email fields</span>
              </label>
              <div className="flex justify-end gap-2 pt-2 border-t border-zinc-100 dark:border-zinc-800">
                <Button type="button" variant="ghost" size="sm" onClick={() => setIsCreateOpen(false)}>
                  Cancel
                </Button>
                <Button
                  type="submit"
                  size="sm"
                  disabled={isCreating}
                  className="bg-violet-600 hover:bg-violet-700 text-white font-bold"
                >
                  {isCreating ? "Creating..." : "Create & Edit Questions"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
