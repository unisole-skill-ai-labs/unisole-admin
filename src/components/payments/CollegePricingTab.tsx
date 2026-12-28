import React, { useEffect, useState, useCallback } from "react";
import { useSelector } from "react-redux";
import { GraduationCap, Plus, Trash2, RefreshCw, ShieldAlert, CheckCircle2, XCircle } from "lucide-react";
import Button from "../ui/Button";

interface CollegePricingRule {
  id: string;
  collegeId: string;
  collegeName?: string;
  collegeShortName?: string | null;
  itemId: string | null;
  itemTitle?: string | null;
  pricePaise: number;
  basePaise: number;
  gstPaise: number;
  gstRate: number;
  label: string | null;
  isActive: boolean;
  validFrom: string | null;
  validUntil: string | null;
}

interface CollegePricingTabProps {
  baseUrl: string;
  pricingItems: any[];
}

export default function CollegePricingTab({ baseUrl, pricingItems }: CollegePricingTabProps) {
  const token = useSelector((s: any) => s.auth.token);
  const [rules, setRules] = useState<CollegePricingRule[]>([]);
  const [colleges, setColleges] = useState<Array<{ id: string; name: string; shortName?: string | null }>>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const [collegeId, setCollegeId] = useState("");
  const [itemId, setItemId] = useState(""); // "" = ALL internship tracks
  const [priceRupees, setPriceRupees] = useState("800");
  const [label, setLabel] = useState("");
  const [validUntil, setValidUntil] = useState("");

  const headers = {
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [rulesRes, colRes] = await Promise.all([
        fetch(`${baseUrl}/api/admin/college-pricing`, { headers }),
        fetch(`${baseUrl}/api/admin/colleges`, { headers }),
      ]);
      const rulesJson = await rulesRes.json();
      const colJson = await colRes.json();
      if (!rulesRes.ok) throw new Error(rulesJson?.error || rulesJson?.message || "Failed to load rules");
      setRules(Array.isArray(rulesJson.data) ? rulesJson.data : []);
      const rawColleges = Array.isArray(colJson) ? colJson : colJson?.data || colJson?.colleges || [];
      setColleges(
        rawColleges
          .filter((c: any) => c.isActive !== false && c.is_active !== false)
          .sort((a: any, b: any) => String(a.name || "").localeCompare(String(b.name || "")))
      );
    } catch (e: any) {
      setError(e?.message || "Failed to load college pricing rules.");
    } finally {
      setLoading(false);
    }
  }, [baseUrl, token]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const internshipTracks = pricingItems.filter(
    (p: any) => p.itemType === "PATHWAY" && (p.metadata?.isInternship || String(p.slug || "").startsWith("internship-"))
  );

  const numericRupees = Number(priceRupees) || 0;
  const previewBase = numericRupees > 0 ? numericRupees / 1.18 : 0;
  const previewGst = numericRupees > 0 ? numericRupees - previewBase : 0;

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    if (!collegeId) {
      setError("Please select a college.");
      return;
    }
    if (!Number.isFinite(numericRupees) || numericRupees <= 0) {
      setError("Please enter a valid fee in ₹.");
      return;
    }
    setSaving(true);
    try {
      const res = await fetch(`${baseUrl}/api/admin/college-pricing`, {
        method: "POST",
        headers,
        body: JSON.stringify({
          collegeId,
          itemId: itemId || null,
          pricePaise: Math.round(numericRupees * 100),
          label: label.trim() || null,
          isActive: true,
          validUntil: validUntil || null,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json?.error || json?.message || "Failed to save rule");
      setSuccess("College pricing rule saved. Promo codes will not stack on this rate.");
      setLabel("");
      setValidUntil("");
      await loadData();
    } catch (e: any) {
      setError(e?.message || "Failed to create rule.");
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (rule: CollegePricingRule) => {
    setError(null);
    try {
      const res = await fetch(`${baseUrl}/api/admin/college-pricing/${rule.id}`, {
        method: "PUT",
        headers,
        body: JSON.stringify({ isActive: !rule.isActive }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json?.error || json?.message || "Failed to update rule");
      await loadData();
    } catch (e: any) {
      setError(e?.message || "Failed to toggle rule.");
    }
  };

  const handleDelete = async (rule: CollegePricingRule) => {
    if (!window.confirm(`Delete pricing rule for ${rule.collegeName || rule.collegeId}?`)) return;
    setError(null);
    try {
      const res = await fetch(`${baseUrl}/api/admin/college-pricing/${rule.id}`, {
        method: "DELETE",
        headers,
      });
      if (!res.ok) {
        const json = await res.json().catch(() => ({}));
        throw new Error(json?.error || json?.message || "Failed to delete rule");
      }
      await loadData();
    } catch (e: any) {
      setError(e?.message || "Failed to delete rule.");
    }
  };

  return (
    <div className="space-y-5">
      {/* Add Rule Card */}
      <form
        onSubmit={handleCreate}
        className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111113] p-5 space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-bold text-zinc-950 dark:text-zinc-50 flex items-center gap-2">
              <GraduationCap className="w-4 h-4" />
              Add College Partner Fee Rule
            </h3>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
              Overrides apply automatically at checkout (server-side). Specific track rules override "All Tracks".
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-medium bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 border border-amber-200/70 dark:border-amber-800/50">
            <ShieldAlert className="w-3.5 h-3.5" />
            No promo code stacking
          </span>
        </div>

        {error && (
          <div className="p-3 rounded-lg bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-xs font-medium text-red-700 dark:text-red-300">
            {error}
          </div>
        )}
        {success && (
          <div className="p-3 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900 text-xs font-medium text-emerald-700 dark:text-emerald-300">
            {success}
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
          <label className="block space-y-1">
            <span className="text-[11px] font-semibold text-zinc-600 dark:text-zinc-400">College *</span>
            <select
              value={collegeId}
              onChange={(e) => setCollegeId(e.target.value)}
              required
              className="w-full px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 text-xs"
            >
              <option value="">Select active college...</option>
              {colleges.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </label>

          <label className="block space-y-1">
            <span className="text-[11px] font-semibold text-zinc-600 dark:text-zinc-400">Track Scope</span>
            <select
              value={itemId}
              onChange={(e) => setItemId(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 text-xs"
            >
              <option value="">All Internship Tracks (Recommended)</option>
              {internshipTracks.map((t: any) => (
                <option key={t.itemId} value={t.itemId}>
                  {t.title}
                </option>
              ))}
            </select>
          </label>

          <label className="block space-y-1">
            <span className="text-[11px] font-semibold text-zinc-600 dark:text-zinc-400">
              Fee in ₹ (incl. 18% GST) *
            </span>
            <input
              type="number"
              min="1"
              step="1"
              value={priceRupees}
              onChange={(e) => setPriceRupees(e.target.value)}
              placeholder="800"
              required
              className="w-full px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 text-xs font-mono"
            />
            {numericRupees > 0 && (
              <span className="block text-[10px] text-zinc-500 font-mono">
                ₹{previewBase.toFixed(2)} base + ₹{previewGst.toFixed(2)} GST
              </span>
            )}
          </label>

          <label className="block space-y-1">
            <span className="text-[11px] font-semibold text-zinc-600 dark:text-zinc-400">Label (optional)</span>
            <input
              type="text"
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              placeholder="e.g. Kotshera MOU Fee"
              className="w-full px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 text-xs"
            />
          </label>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <label className="flex items-center gap-2 text-xs text-zinc-500">
            <span>Valid until (optional):</span>
            <input
              type="date"
              value={validUntil}
              onChange={(e) => setValidUntil(e.target.value)}
              className="px-2.5 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 text-xs"
            />
          </label>
          <Button type="submit" size="sm" variant="primary" loading={saving} icon={Plus}>
            Save College Rule
          </Button>
        </div>
      </form>

      {/* Active Rules Table */}
      <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111113] overflow-hidden">
        <div className="px-5 py-3.5 border-b border-zinc-200/80 dark:border-zinc-800 flex items-center justify-between">
          <h3 className="text-sm font-bold text-zinc-950 dark:text-zinc-50">
            Active College Pricing Rules ({rules.length})
          </h3>
          <Button variant="ghost" size="sm" onClick={loadData} icon={RefreshCw}>
            Refresh
          </Button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-zinc-100 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-950/40 text-zinc-400 font-mono">
                <th className="py-3 px-4 font-semibold">College</th>
                <th className="py-3 px-4 font-semibold">Scope</th>
                <th className="py-3 px-4 font-semibold">Fee (incl. GST)</th>
                <th className="py-3 px-4 font-semibold">Label</th>
                <th className="py-3 px-4 font-semibold">Status</th>
                <th className="py-3 px-4 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800/70">
              {loading ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-zinc-400">
                    Loading college pricing rules...
                  </td>
                </tr>
              ) : rules.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-zinc-400">
                    No college overrides configured yet. Add one above (e.g. RGGDC Kotshera → ₹800).
                  </td>
                </tr>
              ) : (
                rules.map((r) => (
                  <tr key={r.id} className="hover:bg-zinc-50/60 dark:hover:bg-zinc-900/40">
                    <td className="py-3 px-4">
                      <div className="font-semibold text-zinc-950 dark:text-zinc-50">{r.collegeName || r.collegeId}</div>
                      {r.collegeShortName && (
                        <div className="text-[11px] text-zinc-500 font-mono">{r.collegeShortName}</div>
                      )}
                    </td>
                    <td className="py-3 px-4">
                      {r.itemId ? (
                        <span className="px-2 py-0.5 rounded-md bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 font-medium">
                          {r.itemTitle || r.itemId}
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 rounded-md bg-zinc-950 text-white dark:bg-zinc-100 dark:text-zinc-950 text-[10px] font-bold">
                          ALL TRACKS
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4 font-mono">
                      <div className="font-bold text-zinc-950 dark:text-zinc-50">
                        ₹{Math.round(r.pricePaise / 100).toLocaleString("en-IN")}
                      </div>
                      <div className="text-[10px] text-zinc-400">
                        ₹{(r.basePaise / 100).toFixed(0)} + ₹{(r.gstPaise / 100).toFixed(0)} GST
                      </div>
                    </td>
                    <td className="py-3 px-4 text-zinc-600 dark:text-zinc-300">{r.label || "—"}</td>
                    <td className="py-3 px-4">
                      <button
                        type="button"
                        onClick={() => handleToggleActive(r)}
                        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold border cursor-pointer ${
                          r.isActive
                            ? "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-500/10 dark:text-emerald-300 dark:border-emerald-500/20"
                            : "bg-zinc-100 text-zinc-500 border-zinc-200 dark:bg-zinc-800 dark:text-zinc-400 dark:border-zinc-700"
                        }`}
                      >
                        {r.isActive ? <CheckCircle2 className="w-3 h-3" /> : <XCircle className="w-3 h-3" />}
                        {r.isActive ? "ACTIVE" : "PAUSED"}
                      </button>
                    </td>
                    <td className="py-3 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => handleDelete(r)}
                        title="Delete rule"
                        className="p-1.5 rounded-lg text-zinc-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
