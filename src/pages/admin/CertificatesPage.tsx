import React, { useCallback, useEffect, useState } from "react";
import { useSelector } from "react-redux";
import {
  Award,
  CheckCircle2,
  Copy,
  Download,
  ExternalLink,
  Pencil,
  Plus,
  QrCode,
  Search,
  Trash2,
  X,
} from "lucide-react";

interface CertificateItem {
  id: string;
  certificateNumber: string;
  recipientName: string;
  description: string;
  programName?: string | null;
  issuedAt?: string | null;
  status: "ACTIVE" | "REVOKED" | string;
  verifyUrl: string;
}

export default function CertificatesPage() {
  const baseUrl = useSelector((s: any) => s.settings.baseUrl);
  const token = useSelector((s: any) => s.auth.token);

  const [items, setItems] = useState<CertificateItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [saving, setSaving] = useState(false);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [certificateNumber, setCertificateNumber] = useState("");
  const [recipientName, setRecipientName] = useState("");
  const [description, setDescription] = useState("");
  const [programName, setProgramName] = useState("");
  const [issuedAt, setIssuedAt] = useState(() => new Date().toISOString().slice(0, 10));
  const [status, setStatus] = useState<"ACTIVE" | "REVOKED">("ACTIVE");

  const [feedback, setFeedback] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const [qrModal, setQrModal] = useState<{
    certificateNumber: string;
    verifyUrl: string;
    svg: string;
    pngDataUrl: string;
  } | null>(null);

  const fetchCertificates = useCallback(async () => {
    setLoading(true);
    try {
      const q = search.trim() ? `?q=${encodeURIComponent(search.trim())}` : "";
      const res = await fetch(`${baseUrl}/api/admin/certificates${q}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data?.error || "Failed to load certificates");
      setItems(data.certificates || []);
    } catch (err: any) {
      setErrorMsg(err?.message || "Failed to load certificates");
    } finally {
      setLoading(false);
    }
  }, [baseUrl, token, search]);

  useEffect(() => {
    fetchCertificates();
  }, [fetchCertificates]);

  const resetForm = () => {
    setEditingId(null);
    setCertificateNumber("");
    setRecipientName("");
    setDescription("");
    setProgramName("");
    setIssuedAt(new Date().toISOString().slice(0, 10));
    setStatus("ACTIVE");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setFeedback(null);
    if (!certificateNumber.trim() || !recipientName.trim() || !description.trim()) {
      setErrorMsg("Certificate number, recipient name, and description are required.");
      return;
    }

    setSaving(true);
    try {
      const payload = {
        certificateNumber: certificateNumber.trim(),
        recipientName: recipientName.trim(),
        description: description.trim(),
        programName: programName.trim() || null,
        issuedAt: issuedAt.trim() || null,
        status,
      };
      const url = editingId
        ? `${baseUrl}/api/admin/certificates/${editingId}`
        : `${baseUrl}/api/admin/certificates`;
      const res = await fetch(url, {
        method: editingId ? "PATCH" : "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data?.error || data?.message || "Failed to save certificate.");
      setFeedback(
        editingId
          ? `Updated certificate ${payload.certificateNumber}.`
          : `Added certificate ${payload.certificateNumber}.`
      );
      resetForm();
      await fetchCertificates();
    } catch (err: any) {
      setErrorMsg(err?.message || "Failed to save certificate.");
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = (c: CertificateItem) => {
    setEditingId(c.id);
    setCertificateNumber(c.certificateNumber || "");
    setRecipientName(c.recipientName || "");
    setDescription(c.description || "");
    setProgramName(c.programName || "");
    setIssuedAt(c.issuedAt || new Date().toISOString().slice(0, 10));
    setStatus(c.status === "REVOKED" ? "REVOKED" : "ACTIVE");
    setErrorMsg(null);
    setFeedback(null);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleDelete = async (c: CertificateItem) => {
    if (!window.confirm(`Delete certificate ${c.certificateNumber} (${c.recipientName})?`)) {
      return;
    }
    try {
      const res = await fetch(`${baseUrl}/api/admin/certificates/${c.id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error("Failed to delete certificate.");
      if (editingId === c.id) resetForm();
      await fetchCertificates();
    } catch (err: any) {
      setErrorMsg(err?.message || "Failed to delete certificate.");
    }
  };

  const handleOpenQr = async (c: CertificateItem) => {
    try {
      const res = await fetch(`${baseUrl}/api/admin/certificates/${c.id}/qr`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data?.error || "Failed to generate QR code.");
      setQrModal(data);
    } catch (err: any) {
      setErrorMsg(err?.message || "Failed to generate QR code.");
    }
  };

  const handleCopy = (id: string, url: string) => {
    navigator.clipboard.writeText(url);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const downloadDataUrl = (href: string, filename: string) => {
    const a = document.createElement("a");
    a.href = href;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
  };

  const downloadSvg = (svg: string, filename: string) => {
    const blob = new Blob([svg], { type: "image/svg+xml;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    downloadDataUrl(url, filename);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="p-6 max-w-6xl mx-auto space-y-6">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-indigo-600/10 text-indigo-600 flex items-center justify-center">
          <Award className="w-5 h-5" />
        </div>
        <div>
          <h1 className="text-xl font-extrabold text-zinc-900 dark:text-white">
            Certificates &amp; Verification QR
          </h1>
          <p className="text-xs text-zinc-500 dark:text-zinc-400">
            Manage issued certificates and generate QR codes for{" "}
            <span className="font-mono font-semibold">unisole.org/verify</span>
          </p>
        </div>
      </div>

      {/* Add / Edit Form */}
      <form
        onSubmit={handleSubmit}
        className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 p-5 space-y-4 shadow-xs"
      >
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold text-zinc-900 dark:text-white flex items-center gap-2">
            <Plus className="w-4 h-4 text-indigo-600" />
            {editingId ? "Edit Certificate" : "Add New Certificate"}
          </h2>
          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              className="text-xs font-semibold text-zinc-500 hover:text-zinc-700 cursor-pointer"
            >
              Cancel Edit
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div>
            <label className="block text-[11px] font-bold text-zinc-600 dark:text-zinc-300 mb-1">
              Certificate Number *
            </label>
            <input
              type="text"
              value={certificateNumber}
              onChange={(e) => setCertificateNumber(e.target.value)}
              placeholder="e.g. UNISOLE-2026-001"
              className="w-full px-3 py-2 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-xs font-mono"
              required
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold text-zinc-600 dark:text-zinc-300 mb-1">
              Recipient Name *
            </label>
            <input
              type="text"
              value={recipientName}
              onChange={(e) => setRecipientName(e.target.value)}
              placeholder="e.g. Aarav Sharma"
              className="w-full px-3 py-2 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-xs"
              required
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold text-zinc-600 dark:text-zinc-300 mb-1">
              Program / Course (optional)
            </label>
            <input
              type="text"
              value={programName}
              onChange={(e) => setProgramName(e.target.value)}
              placeholder="e.g. AI Agent Engineering"
              className="w-full px-3 py-2 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-xs"
            />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-[11px] font-bold text-zinc-600 dark:text-zinc-300 mb-1">
                Issue Date
              </label>
              <input
                type="date"
                value={issuedAt}
                onChange={(e) => setIssuedAt(e.target.value)}
                className="w-full px-2.5 py-2 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-xs"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-zinc-600 dark:text-zinc-300 mb-1">
                Status
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as "ACTIVE" | "REVOKED")}
                className="w-full px-2.5 py-2 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-xs"
              >
                <option value="ACTIVE">ACTIVE</option>
                <option value="REVOKED">REVOKED</option>
              </select>
            </div>
          </div>
        </div>

        <div>
          <label className="block text-[11px] font-bold text-zinc-600 dark:text-zinc-300 mb-1">
            Certificate Description *
          </label>
          <textarea
            rows={2}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="e.g. Successfully completed the 12-week AI Agent Engineering Bootcamp with hands-on projects."
            className="w-full px-3 py-2 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-xs"
            required
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            {feedback && (
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-600">
                <CheckCircle2 className="w-4 h-4" />
                {feedback}
              </span>
            )}
            {errorMsg && (
              <span className="text-xs font-semibold text-rose-600">{errorMsg}</span>
            )}
          </div>
          <button
            type="submit"
            disabled={saving}
            className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-xs font-bold cursor-pointer"
          >
            {saving ? "Saving..." : editingId ? "Update Certificate" : "Add Certificate"}
          </button>
        </div>
      </form>

      {/* Search & Registry List */}
      <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 p-5 space-y-4 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-sm font-bold text-zinc-900 dark:text-white">
            Issued Certificates ({items.length})
          </h2>
          <div className="relative w-full sm:w-72">
            <Search className="w-3.5 h-3.5 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search certificate #, name..."
              className="w-full pl-8 pr-3 py-1.5 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 text-xs"
            />
          </div>
        </div>

        {loading ? (
          <p className="text-xs text-zinc-500 py-6 text-center">Loading certificates...</p>
        ) : items.length === 0 ? (
          <p className="text-xs text-zinc-500 py-8 text-center">
            No certificates found. Add your first certificate above.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-zinc-200 dark:border-zinc-800 text-zinc-500">
                  <th className="py-2.5 px-3 font-bold">Certificate #</th>
                  <th className="py-2.5 px-3 font-bold">Recipient</th>
                  <th className="py-2.5 px-3 font-bold">Description</th>
                  <th className="py-2.5 px-3 font-bold">Issued</th>
                  <th className="py-2.5 px-3 font-bold">Status</th>
                  <th className="py-2.5 px-3 font-bold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800/70">
                {items.map((c) => (
                  <tr key={c.id} className="hover:bg-zinc-50/70 dark:hover:bg-zinc-900/40">
                    <td className="py-3 px-3 font-mono font-bold text-zinc-900 dark:text-white whitespace-nowrap">
                      {c.certificateNumber}
                    </td>
                    <td className="py-3 px-3">
                      <div className="font-semibold text-zinc-900 dark:text-white">
                        {c.recipientName}
                      </div>
                      {c.programName && (
                        <div className="text-[11px] text-zinc-500">{c.programName}</div>
                      )}
                    </td>
                    <td className="py-3 px-3 text-zinc-600 dark:text-zinc-300 max-w-md">
                      {c.description}
                    </td>
                    <td className="py-3 px-3 text-zinc-500 whitespace-nowrap">
                      {c.issuedAt || "—"}
                    </td>
                    <td className="py-3 px-3">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          c.status === "ACTIVE"
                            ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                            : "bg-rose-50 text-rose-700 border border-rose-200"
                        }`}
                      >
                        {c.status}
                      </span>
                    </td>
                    <td className="py-3 px-3 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleOpenQr(c)}
                          title="View & Download QR Code"
                          className="p-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 hover:bg-indigo-50 text-indigo-600 cursor-pointer"
                        >
                          <QrCode className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleCopy(c.id, c.verifyUrl)}
                          title="Copy Verification Link"
                          className="p-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 hover:bg-zinc-100 text-zinc-600 cursor-pointer"
                        >
                          {copiedId === c.id ? (
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleEdit(c)}
                          title="Edit"
                          className="p-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 hover:bg-zinc-100 text-zinc-600 cursor-pointer"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(c)}
                          title="Delete"
                          className="p-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 hover:bg-rose-50 text-rose-600 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* QR Code Modal */}
      {qrModal && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-zinc-950 rounded-2xl border border-zinc-200 dark:border-zinc-800 max-w-sm w-full p-6 space-y-4 shadow-xl">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-zinc-900 dark:text-white">
                  Verification QR Code
                </h3>
                <p className="text-xs font-mono text-zinc-500">{qrModal.certificateNumber}</p>
              </div>
              <button
                type="button"
                onClick={() => setQrModal(null)}
                className="p-1 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex justify-center p-4 rounded-xl bg-white border border-zinc-200">
              <img
                src={qrModal.pngDataUrl}
                alt={`QR for ${qrModal.certificateNumber}`}
                className="w-52 h-52 object-contain"
              />
            </div>

            <a
              href={qrModal.verifyUrl}
              target="_blank"
              rel="noreferrer"
              className="flex items-center justify-center gap-1.5 text-xs text-indigo-600 hover:underline break-all text-center"
            >
              <span>{qrModal.verifyUrl}</span>
              <ExternalLink className="w-3 h-3 shrink-0" />
            </a>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() =>
                  downloadDataUrl(qrModal.pngDataUrl, `${qrModal.certificateNumber}-qr.png`)
                }
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                Download PNG
              </button>
              <button
                type="button"
                onClick={() =>
                  downloadSvg(qrModal.svg, `${qrModal.certificateNumber}-qr.svg`)
                }
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl border border-zinc-200 dark:border-zinc-700 hover:bg-zinc-50 text-xs font-bold cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                Download SVG
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
