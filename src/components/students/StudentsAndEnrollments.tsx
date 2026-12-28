import React, { useState, useEffect } from "react";
import { useSelector } from "react-redux";
import {
  useGetStudentsQuery,
  useGetStudentDetailsQuery,
  useCreateStudentMutation,
  useUpdateStudentMutation,
  useDeleteStudentMutation,
  useDeactivateStudentMutation,
  useImpersonateUserMutation,
  useGetEnrollmentsQuery,
  useCreateEnrollmentMutation,
  useUpdateEnrollmentMutation,
  useManualGrantEnrollmentMutation,
  useUpdateEnrollmentPayLaterMutation,
  useGetPathwaysQuery,
  useGetAdminMentorsQuery,
  useAssignMentorMutation,
  useUnassignMentorMutation,
} from "../../store";

// Helper to resolve pathway title directly from DB query results
const resolvePathwayTitle = (idOrSlug: string, pathwayList: any[] = []): string => {
  if (!idOrSlug) return "Unknown Pathway";
  const found = pathwayList.find(
    (p: any) => p.id === idOrSlug || p.slug === idOrSlug
  );
  return found?.title || idOrSlug;
};
import {
  Users,
  GraduationCap,
  Plus,
  Edit2,
  Trash2,
  UserX,
  UserCheck,
  LogIn,
  Search,
  CheckCircle,
  XCircle,
  Shield,
  X,
  RefreshCw,
  Phone,
  Calendar,
  Download,
  Eye,
  ArrowRightLeft,
  ShieldCheck,
  Loader2,
  AlertCircle,
} from "lucide-react";
import Badge from "../ui/Badge";
import Button from "../ui/Button";
import Modal from "../ui/Modal";
import { formatPhone } from "../../utils/formatters";
import Input from "../ui/Input";

interface StudentsAndEnrollmentsProps {
  baseUrl: string;
}

// ─── CSV EXPORT HELPERS ───────────────────────────────────────────────────────
const escapeCsv = (val: any): string => {
  if (val === null || val === undefined) return '""';
  const str = String(val).replace(/"/g, '""');
  return `"${str}"`;
};

const exportLearnersCsv = (data: any[], filterLabel: string) => {
  const headers = [
    "User ID",
    "Full Name",
    "Mobile Number",
    "Role",
    "Campus / College",
    "College ID",
    "Branch / Stream",
    "Designation / Title",
    "Acquisition Source",
    "Signup Session Code",
    "Signup College Name",
    "Account Status",
    "Joined Date",
    "Updated Date",
  ];

  const rows = data.map((s: any) => {
    const sourceLabel =
      s.role !== "STUDENT"
        ? "Staff / Admin"
        : s.signupSource === "SURVEY" || s.signupSource === "STUDENT_SURVEY"
        ? "Student Survey"
        : s.signupSource === "IAPT"
        ? "IAPT Portal"
        : s.signupSource === "PAMPHLET_QR" || s.signupSource === "PAMPHLET"
        ? "Pamphlet QR"
        : s.signupSource === "SESSION_QR" || s.signupSessionCode
        ? "Session QR"
        : "Organic Web";

    const formattedPhone = s.phone ? formatPhone(s.phone) : "";
    const joinedDate = s.createdAt
      ? new Date(s.createdAt).toISOString().replace("T", " ").substring(0, 19)
      : "";
    const updatedDate = s.updatedAt
      ? new Date(s.updatedAt).toISOString().replace("T", " ").substring(0, 19)
      : "";

    return [
      s.id || "",
      s.name || "Student",
      formattedPhone,
      s.role || "STUDENT",
      s.collegeName || s.signupCollegeName || "",
      s.collegeId || s.signupCollegeId || "",
      s.branch || "",
      s.designation || "",
      sourceLabel,
      s.signupSessionCode || "",
      s.signupCollegeName || "",
      s.isActive !== false ? "Active" : "Deactivated",
      joinedDate,
      updatedDate,
    ];
  });

  const csvContent =
    "\uFEFF" +
    [headers.map(escapeCsv).join(","), ...rows.map((row) => row.map(escapeCsv).join(","))].join(
      "\r\n"
    );

  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  const now = new Date().toISOString().split("T")[0];
  const filterTag = filterLabel && filterLabel !== "ALL" ? `_${filterLabel.toLowerCase()}` : "";
  link.setAttribute("href", url);
  link.setAttribute("download", `unisole_learners_accounts${filterTag}_${now}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
};

const exportEnrollmentsCsv = (data: any[], allStudents: any[], allPathways: any[]) => {
  const headers = [
    "Enrollment ID",
    "Learner ID",
    "Learner Name",
    "Learner Phone",
    "Learner College",
    "Pathway ID",
    "Pathway Title",
    "Status",
    "Enrolled Date",
    "Created Date",
  ];

  const rows = data.map((e: any) => {
    const student = allStudents.find((s: any) => s.id === e.userId) || e.user;
    const offeringId = e.pathwayId || e.itemId || "";
    const offeringTitle = resolvePathwayTitle(offeringId, allPathways);
    const formattedPhone = student?.phone ? formatPhone(student.phone) : "";
    const enrolledDate = e.enrolledAt
      ? new Date(e.enrolledAt).toISOString().replace("T", " ").substring(0, 19)
      : "";
    const createdDate = e.createdAt
      ? new Date(e.createdAt).toISOString().replace("T", " ").substring(0, 19)
      : "";

    return [
      e.id || "",
      e.userId || "",
      student?.name || "",
      formattedPhone,
      student?.collegeName || "",
      offeringId,
      offeringTitle,
      e.status || "",
      enrolledDate,
      createdDate,
    ];
  });

  const csvContent =
    "\uFEFF" +
    [headers.map(escapeCsv).join(","), ...rows.map((row) => row.map(escapeCsv).join(","))].join(
      "\r\n"
    );

  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  const now = new Date().toISOString().split("T")[0];
  link.setAttribute("href", url);
  link.setAttribute("download", `unisole_pathway_enrollments_${now}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
};

export default function StudentsAndEnrollments({ baseUrl }: StudentsAndEnrollmentsProps) {
  const [activeTab, setActiveTab] = useState<"students" | "enrollments">("students");

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black text-zinc-900 dark:text-zinc-100 tracking-tight">
            Students & Course Enrollments
          </h1>
          <p className="text-xs text-zinc-500 dark:text-zinc-400 font-medium mt-1">
            Manage student accounts and course enrollments
          </p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-1.5 p-1 bg-zinc-100 dark:bg-zinc-900 rounded-2xl w-fit border border-zinc-200/80 dark:border-zinc-800">
        <button
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all ${
            activeTab === "students"
              ? "bg-white dark:bg-zinc-800 text-indigo-600 dark:text-indigo-400 shadow-sm"
              : "text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100"
          }`}
          onClick={() => setActiveTab("students")}
        >
          <Users className="w-4 h-4" /> Students
        </button>
        <button
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all ${
            activeTab === "enrollments"
              ? "bg-white dark:bg-zinc-800 text-indigo-600 dark:text-indigo-400 shadow-sm"
              : "text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100"
          }`}
          onClick={() => setActiveTab("enrollments")}
        >
          <GraduationCap className="w-4 h-4" /> Course Enrollments
        </button>
      </div>

      <div>
        {activeTab === "students" && <StudentsSection baseUrl={baseUrl} />}
        {activeTab === "enrollments" && <EnrollmentsSection baseUrl={baseUrl} />}
      </div>
    </div>
  );
}

// ─── 1. STUDENTS SECTION ───────────────────────────────────────────────────────
function StudentsSection({ baseUrl }: { baseUrl: string }) {
  const { data: students = [], isLoading, refetch } = useGetStudentsQuery(baseUrl);
  const [createStudent, { isLoading: isCreating }] = useCreateStudentMutation();
  const [updateStudent, { isLoading: isUpdating }] = useUpdateStudentMutation();
  const [deleteStudent, { isLoading: isDeleting }] = useDeleteStudentMutation();
  const [deactivateStudent, { isLoading: isDeactivating }] = useDeactivateStudentMutation();

  const [search, setSearch] = useState("");
  const [sourceFilter, setSourceFilter] = useState<string>("ALL");
  const [page, setPage] = useState(1);
  const PAGE_SIZE = 50;
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [editingStudent, setEditingStudent] = useState<any>(null);
  const [viewingStudent, setViewingStudent] = useState<any>(null);

  // Mentorship Assignment State
  const { data: mentors = [] } = useGetAdminMentorsQuery(baseUrl);
  const [assignMentor, { isLoading: isAssigningMentor }] = useAssignMentorMutation();
  const [unassignMentor, { isLoading: isUnassigningMentor }] = useUnassignMentorMutation();
  const [impersonateUser, { isLoading: isImpersonating }] = useImpersonateUserMutation();
  const [assigningStudent, setAssigningStudent] = useState<any>(null);

  const getLmsBaseUrl = () => {
    const envUrl = (import.meta as any).env?.VITE_LMS_URL;
    if (envUrl) return String(envUrl).replace(/\/+$/, "");
    if (typeof window !== "undefined") {
      if (window.location.hostname.includes("stg")) return "https://stg.lms.unisole.org";
      if (window.location.hostname !== "localhost" && window.location.hostname !== "127.0.0.1") {
        return "https://lms.unisole.org";
      }
    }
    return "http://localhost:5173";
  };

  const handleMasquerade = async (student: any) => {
    const confirmed = window.confirm(
      `Open learner portal as "${student.name || student.phone}"?\n\nThis creates a 60-minute impersonation session (audit-logged). Sensitive actions like password changes and payments are disabled.`
    );
    if (!confirmed) return;

    try {
      const res: any = await impersonateUser({ baseUrl, userId: student.id }).unwrap();
      const token = res?.accessToken || res?.token;
      if (!token) {
        alert("Failed to start impersonation: no token returned.");
        return;
      }
      const targetUrl = `${getLmsBaseUrl()}/dashboard?token=${encodeURIComponent(token)}&impersonated=1`;
      window.open(targetUrl, "_blank", "noopener,noreferrer");
    } catch (err: any) {
      alert("Failed to masquerade: " + (err?.data?.error || err?.message || "Unknown error"));
    }
  };

  const handleAssignMentor = async (data: { mentorId: string; courseId?: string }) => {
    if (!assigningStudent) return;
    try {
      await assignMentor({
        baseUrl,
        body: {
          mentorId: data.mentorId,
          menteeIds: [assigningStudent.id],
          courseId: data.courseId,
        },
      }).unwrap();
      setAssigningStudent(null);
      refetch();
    } catch (err: any) {
      alert("Failed to assign mentor: " + (err?.data?.error || err.message));
    }
  };

  const handleUnassignMentor = async () => {
    if (!assigningStudent) return;
    try {
      await unassignMentor({
        baseUrl,
        body: {
          menteeId: assigningStudent.id,
        },
      }).unwrap();
      setAssigningStudent(null);
      refetch();
    } catch (err: any) {
      alert("Failed to unassign mentor: " + (err?.data?.error || err.message));
    }
  };

  const filtered = students.filter((s: any) => {
    const matchesSearch =
      s.name?.toLowerCase().includes(search.toLowerCase()) ||
      s.phone?.includes(search) ||
      s.id?.toLowerCase().includes(search.toLowerCase()) ||
      s.collegeName?.toLowerCase().includes(search.toLowerCase()) ||
      s.branch?.toLowerCase().includes(search.toLowerCase()) ||
      s.signupSessionCode?.toLowerCase().includes(search.toLowerCase());

    const matchesSource =
      sourceFilter === "ALL" ||
      (sourceFilter === "SURVEY" && (s.signupSource === "SURVEY" || s.signupSource === "STUDENT_SURVEY")) ||
      (sourceFilter === "PAMPHLET_QR" && (s.signupSource === "PAMPHLET_QR" || s.signupSource === "PAMPHLET")) ||
      (sourceFilter === "SESSION_QR" && (s.signupSource === "SESSION_QR" || !!s.signupSessionCode)) ||
      (sourceFilter === "IAPT" && s.signupSource === "IAPT") ||
      (sourceFilter === "NON_PAMPHLET" && (s.signupSource === "NON_PAMPHLET" || !s.signupSource));

    return matchesSearch && matchesSource;
  });

  const handleCreate = async (formData: any) => {
    try {
      await createStudent({ baseUrl, body: formData }).unwrap();
      setIsCreateModalOpen(false);
    } catch (err: any) {
      alert("Failed to create user: " + (err?.data?.error || err.message));
    }
  };

  const handleDeactivate = async (student: any) => {
    if (!window.confirm(`Deactivate account for ${student.name || student.phone}?`)) return;
    try {
      await deactivateStudent({ baseUrl, id: student.id }).unwrap();
    } catch (err: any) {
      alert("Failed to deactivate: " + (err?.data?.error || err.message));
    }
  };

  const handleDelete = async (student: any) => {
    const studentName = student.name || student.phone || student.id;
    if (
      !window.confirm(
        `Are you sure you want to permanently DELETE learner "${studentName}"?\n\n⚠️ Cascading Deletion Notice:\nThis will permanently remove:\n- The learner user account\n- All pathway enrollments\n- All payment records\n- All presentation quiz attendance & leads\n\nThis action is irreversible. Proceed?`
      )
    ) {
      return;
    }
    try {
      await deleteStudent({ baseUrl, id: student.id }).unwrap();
    } catch (err: any) {
      alert("Failed to delete learner: " + (err?.data?.error || err.message));
    }
  };

  const handleSave = async (formData: any) => {
    try {
      await updateStudent({ baseUrl, id: editingStudent.id, body: formData }).unwrap();
      setEditingStudent(null);
    } catch (err: any) {
      alert("Failed to update student: " + (err?.data?.error || err.message));
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3 p-3 bg-white dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-800 rounded-2xl shadow-xs">
        <div className="flex flex-col sm:flex-row items-center gap-2 flex-1">
          <div className="relative w-full sm:max-w-md">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-400" />
            <input
              type="text"
              placeholder="Search by name, phone, session, college..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-10 pr-4 py-2 bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl text-xs sm:text-sm text-zinc-900 dark:text-zinc-100 placeholder-zinc-400 focus:outline-hidden"
            />
          </div>
        </div>

        <div className="flex items-center gap-2 w-full md:w-auto justify-end">
          <Button
            variant="secondary"
            size="sm"
            onClick={() => exportLearnersCsv(filtered, sourceFilter)}
            icon={Download}
            disabled={filtered.length === 0}
            className="border-indigo-200 dark:border-indigo-900/50 hover:bg-indigo-50 dark:hover:bg-indigo-950/30 text-indigo-600 dark:text-indigo-400 font-semibold"
            title="Download CSV for currently filtered students"
          >
            Export CSV ({filtered.length})
          </Button>
          <Button variant="secondary" size="sm" onClick={refetch} icon={RefreshCw}>
            Refresh
          </Button>
          <Button variant="primary" size="sm" onClick={() => setIsCreateModalOpen(true)} icon={Plus}>
            Add Student
          </Button>
        </div>
      </div>

      <div className="bg-white dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-800 rounded-3xl overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-zinc-100 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-950/50 text-zinc-400 font-mono">
                <th className="py-3 px-4 font-semibold">Student Info</th>
                <th className="py-3 px-4 font-semibold">Mobile Number</th>
                <th className="py-3 px-4 font-semibold min-w-[240px]">Campus & Branch</th>
                <th className="py-3 px-4 font-semibold">Status</th>
                <th className="py-3 px-4 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800/60">
              {isLoading ? (
                <tr><td colSpan={5} className="py-8 text-center text-zinc-400">Loading students...</td></tr>
              ) : filtered.length === 0 ? (
                <tr><td colSpan={5} className="py-8 text-center text-zinc-400">No students found.</td></tr>
              ) : (
                filtered
                  .slice((Math.min(page, Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))) - 1) * PAGE_SIZE, Math.min(page, Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))) * PAGE_SIZE)
                  .map((s: any) => (
                  <tr key={s.id} className="hover:bg-zinc-50/50 dark:hover:bg-zinc-800/40">
                    <td className="py-3.5 px-4">
                      <div className="font-extrabold text-sm text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
                        <div className="w-6 h-6 rounded-full bg-indigo-50 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-400 flex items-center justify-center text-[10px] font-bold">
                          {(s.name || s.phone || "S").charAt(0).toUpperCase()}
                        </div>
                        <span>{s.name || "Student"}</span>
                      </div>
                      <div className="text-[11px] text-zinc-400 font-mono mt-0.5">ID: {s.id}</div>
                    </td>
                    <td className="py-3.5 px-4 font-mono font-semibold text-zinc-700 dark:text-zinc-300">
                      {s.phone ? formatPhone(s.phone) : "—"}
                    </td>
                    <td className="py-3.5 px-4 min-w-[240px]">
                      {s.role !== "STUDENT" ? (
                        <div>
                          <div className="text-xs font-bold text-zinc-900 dark:text-zinc-100 leading-snug">
                            {s.designation || "Core Team"}
                          </div>
                          <div className="text-[11px] text-zinc-400 font-mono mt-0.5 leading-snug">
                            Internal Staff
                          </div>
                        </div>
                      ) : (
                        <div>
                          <div className="text-xs font-bold text-zinc-900 dark:text-zinc-100 leading-snug break-words" title={s.collegeName || s.signupCollegeName}>
                            {s.collegeName || s.signupCollegeName || "—"}
                          </div>
                          <div className="text-[11px] text-zinc-400 font-mono mt-0.5 leading-snug break-words" title={s.branch}>
                            {s.branch || "General"}
                          </div>
                        </div>
                      )}
                    </td>
                    <td className="py-3.5 px-4">
                      <span className={`text-[10px] font-bold ${s.isActive !== false ? "text-emerald-500" : "text-rose-500"}`}>
                        {s.isActive !== false ? "ACTIVE" : "DEACTIVATED"}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        {s.role !== "SUPER_ADMIN" && s.isActive !== false && (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleMasquerade(s)}
                            disabled={isImpersonating}
                            icon={LogIn}
                            className="text-amber-600 hover:text-amber-700 hover:bg-amber-50 dark:hover:bg-amber-950/30"
                            title="Masquerade (View as Learner)"
                          />
                        )}
                        <Button variant="ghost" size="sm" onClick={() => setViewingStudent(s)} icon={Eye} className="text-indigo-600 hover:text-indigo-700 hover:bg-indigo-50 dark:hover:bg-indigo-950/30" title="View Full Details" />
                        <Button variant="ghost" size="sm" onClick={() => setAssigningStudent(s)} icon={UserCheck} className="text-purple-600 hover:text-purple-700 hover:bg-purple-50 dark:hover:bg-purple-950/30" title="Assign / Change Mentor" />
                        <Button variant="ghost" size="sm" onClick={() => setEditingStudent(s)} icon={Edit2} title="Edit Learner" />
                        <Button variant="ghost" size="sm" onClick={() => handleDeactivate(s)} icon={UserX} className="text-amber-500 hover:text-amber-700" title={s.isActive !== false ? "Deactivate Account" : "Activate Account"} />
                        <Button variant="ghost" size="sm" onClick={() => handleDelete(s)} icon={Trash2} className="text-rose-500 hover:text-rose-700 hover:bg-rose-50 dark:hover:bg-rose-950/30" title="Delete Learner (Permanent Cascade)" />
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        {!isLoading && filtered.length > PAGE_SIZE && (() => {
          const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
          const safePage = Math.min(page, totalPages);
          const start = (safePage - 1) * PAGE_SIZE + 1;
          const end = Math.min(safePage * PAGE_SIZE, filtered.length);
          return (
            <div className="px-4 py-3 border-t border-zinc-200/80 dark:border-zinc-800 flex items-center justify-between gap-3 text-xs text-zinc-500">
              <span className="tabular-nums">
                Showing <strong className="text-zinc-900 dark:text-zinc-100">{start}–{end}</strong> of{" "}
                <strong className="text-zinc-900 dark:text-zinc-100">{filtered.length}</strong>
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={safePage <= 1}
                  onClick={() => setPage(Math.max(1, safePage - 1))}
                  className="px-2.5 py-1 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111113] text-zinc-700 dark:text-zinc-300 disabled:opacity-40 hover:bg-zinc-50 dark:hover:bg-zinc-900 cursor-pointer disabled:cursor-default"
                >
                  Previous
                </button>
                <span className="px-2 font-mono text-[11px] tabular-nums">
                  {safePage} / {totalPages}
                </span>
                <button
                  type="button"
                  disabled={safePage >= totalPages}
                  onClick={() => setPage(Math.min(totalPages, safePage + 1))}
                  className="px-2.5 py-1 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111113] text-zinc-700 dark:text-zinc-300 disabled:opacity-40 hover:bg-zinc-50 dark:hover:bg-zinc-900 cursor-pointer disabled:cursor-default"
                >
                  Next
                </button>
              </div>
            </div>
          );
        })()}
      </div>

      {isCreateModalOpen && (
        <CreateUserModal
          isLoading={isCreating}
          onClose={() => setIsCreateModalOpen(false)}
          onSave={handleCreate}
        />
      )}

      {editingStudent && (
        <StudentModal
          baseUrl={baseUrl}
          student={editingStudent}
          onClose={() => setEditingStudent(null)}
          onUpdated={() => {
            setEditingStudent(null);
            refetch();
          }}
        />
      )}

      {assigningStudent && (
        <AssignMentorModal
          student={assigningStudent}
          mentors={mentors}
          isLoading={isAssigningMentor || isUnassigningMentor}
          onClose={() => setAssigningStudent(null)}
          onAssign={handleAssignMentor}
          onUnassign={handleUnassignMentor}
        />
      )}

      {viewingStudent && (
        <StudentDetailsModal
          baseUrl={baseUrl}
          student={viewingStudent}
          onClose={() => setViewingStudent(null)}
        />
      )}
    </div>
  );
}

function EnrollmentsSection({ baseUrl }: { baseUrl: string }) {
  const { data: enrollments = [], isLoading, refetch } = useGetEnrollmentsQuery(baseUrl);
  const { data: students = [] } = useGetStudentsQuery(baseUrl);
  const { data: pathways = [] } = useGetPathwaysQuery(baseUrl);
  const [manualGrantEnrollment, { isLoading: isGranting }] = useManualGrantEnrollmentMutation();
  const [createEnrollment, { isLoading: isCreating }] = useCreateEnrollmentMutation();
  const [updateEnrollment, { isLoading: isUpdating }] = useUpdateEnrollmentMutation();
  const [updateEnrollmentPayLater, { isLoading: isUpdatingPayLater }] = useUpdateEnrollmentPayLaterMutation();

  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const PAGE_SIZE = 50;
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingEnrollment, setEditingEnrollment] = useState<any>(null);

  const rawList = Array.isArray(enrollments) ? enrollments : [];
  const normalizedEnrollments = rawList.map((item: any) => {
    if (item?.enrollment) {
      return {
        ...item.enrollment,
        user: item.user,
        order: item.order,
      };
    }
    return item;
  });

  const filtered = normalizedEnrollments.filter((e: any) => {
    if (!search.trim()) return true;
    const term = search.toLowerCase();
    const student = students.find((s: any) => s.id === e.userId) || e.user;
    const offeringId = e.pathwayId || e.itemId || "";
    const offeringTitle = resolvePathwayTitle(offeringId, pathways);
    return (
      e.id?.toLowerCase().includes(term) ||
      e.userId?.toLowerCase().includes(term) ||
      offeringId.toLowerCase().includes(term) ||
      offeringTitle.toLowerCase().includes(term) ||
      student?.name?.toLowerCase().includes(term) ||
      student?.phone?.includes(term) ||
      student?.email?.toLowerCase().includes(term)
    );
  });

  const handleCreate = async (formData: {
    userId?: string;
    phone?: string;
    studentName?: string;
    itemId: string;
    itemType: string;
    paymentMode: "FREE" | "CASH_PAID" | "PAY_LATER";
    dueDate?: string;
    amountPaise?: number;
  }) => {
    try {
      await manualGrantEnrollment({
        baseUrl,
        body: {
          userId: formData.userId || undefined,
          phone: formData.phone || undefined,
          studentName: formData.studentName || undefined,
          itemType: formData.itemType || "PATHWAY",
          itemId: formData.itemId,
          paymentMode: formData.paymentMode,
          dueDate: formData.dueDate || undefined,
          amountPaise: formData.amountPaise,
          source: "ADMIN_MANUAL",
        },
      }).unwrap();
      setShowCreateModal(false);
      refetch();
    } catch (err: any) {
      alert("Failed to grant access: " + (err?.data?.error || err?.message || "Unknown error"));
    }
  };

  const handleUpdate = async (formData: any) => {
    if (formData.payLaterAction) {
      await updateEnrollmentPayLater({
        baseUrl,
        id: editingEnrollment.id,
        body: formData.payLaterAction,
      }).unwrap();
    } else {
      await updateEnrollment({ baseUrl, id: editingEnrollment.id, body: formData }).unwrap();
    }
    setEditingEnrollment(null);
    refetch();
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 p-3 bg-white dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-800 rounded-2xl shadow-xs">
        <div className="relative w-full sm:max-w-md">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-400" />
          <input
            type="text"
            placeholder="Search by student name, phone, or course..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2 bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl text-xs sm:text-sm text-zinc-900 dark:text-zinc-100 placeholder-zinc-400 focus:outline-hidden"
          />
        </div>
        <div className="flex items-center gap-2 w-full sm:w-auto">
          <Button
            variant="secondary"
            size="sm"
            onClick={() => exportEnrollmentsCsv(filtered, students, pathways)}
            icon={Download}
            disabled={filtered.length === 0}
            className="border-indigo-200 dark:border-indigo-900/50 hover:bg-indigo-50 dark:hover:bg-indigo-950/30 text-indigo-600 dark:text-indigo-400 font-semibold"
            title="Download CSV for course enrollments"
          >
            Export CSV ({filtered.length})
          </Button>
          <Button variant="secondary" size="sm" onClick={refetch} icon={RefreshCw}>
            Refresh
          </Button>
          <Button variant="primary" size="sm" onClick={() => setShowCreateModal(true)} icon={Plus}>
            Grant Enrollment
          </Button>
        </div>
      </div>

      <div className="bg-white dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-800 rounded-3xl overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-zinc-100 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-950/50 text-zinc-400 font-mono">
                <th className="py-3 px-4 font-semibold">Student Name & ID</th>
                <th className="py-3 px-4 font-semibold">Enrolled Course</th>
                <th className="py-3 px-4 font-semibold">Enrolled Date</th>
                <th className="py-3 px-4 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800/60">
              {isLoading ? (
                <tr><td colSpan={4} className="py-8 text-center text-zinc-400">Loading course enrollments...</td></tr>
              ) : filtered.length === 0 ? (
                <tr><td colSpan={4} className="py-8 text-center text-zinc-400">No enrollments recorded yet.</td></tr>
              ) : (
                filtered.map((e: any) => {
                  const student = students.find((s: any) => s.id === e.userId) || e.user;
                  const offeringId = e.pathwayId || e.itemId || "";
                  const offeringTitle = resolvePathwayTitle(offeringId, pathways);
                  return (
                    <tr key={e.id} className="hover:bg-zinc-50/50 dark:hover:bg-zinc-800/40">
                      <td className="py-3.5 px-4">
                        <div className="font-extrabold text-sm text-zinc-900 dark:text-zinc-100">
                          {student ? student.name : "Student"}
                        </div>
                        <div className="text-[11px] text-zinc-400 font-mono mt-0.5">
                          {e.userId} · {student?.phone ? formatPhone(student.phone) : ""}
                        </div>
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="font-extrabold text-sm text-zinc-900 dark:text-zinc-100">
                          {offeringTitle}
                        </div>
                        <div className="text-[11px] text-zinc-400 font-mono mt-0.5">
                          {e.itemType ? `${e.itemType} • ` : ""}ID: {offeringId}
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-zinc-400 font-mono text-[11px]">
                        {e.enrolledAt ? new Date(e.enrolledAt).toLocaleDateString("en-IN") : "—"}
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <Button variant="ghost" size="sm" onClick={() => setEditingEnrollment(e)} icon={Edit2} />
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
        {!isLoading && filtered.length > PAGE_SIZE && (() => {
          const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
          const safePage = Math.min(page, totalPages);
          const start = (safePage - 1) * PAGE_SIZE + 1;
          const end = Math.min(safePage * PAGE_SIZE, filtered.length);
          return (
            <div className="px-4 py-3 border-t border-zinc-200/80 dark:border-zinc-800 flex items-center justify-between gap-3 text-xs text-zinc-500">
              <span className="tabular-nums">
                Showing <strong className="text-zinc-900 dark:text-zinc-100">{start}–{end}</strong> of{" "}
                <strong className="text-zinc-900 dark:text-zinc-100">{filtered.length}</strong>
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={safePage <= 1}
                  onClick={() => setPage(Math.max(1, safePage - 1))}
                  className="px-2.5 py-1 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111113] text-zinc-700 dark:text-zinc-300 disabled:opacity-40 hover:bg-zinc-50 dark:hover:bg-zinc-900 cursor-pointer disabled:cursor-default"
                >
                  Previous
                </button>
                <span className="px-2 font-mono text-[11px] tabular-nums">
                  {safePage} / {totalPages}
                </span>
                <button
                  type="button"
                  disabled={safePage >= totalPages}
                  onClick={() => setPage(Math.min(totalPages, safePage + 1))}
                  className="px-2.5 py-1 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111113] text-zinc-700 dark:text-zinc-300 disabled:opacity-40 hover:bg-zinc-50 dark:hover:bg-zinc-900 cursor-pointer disabled:cursor-default"
                >
                  Next
                </button>
              </div>
            </div>
          );
        })()}
      </div>

      {showCreateModal && (
        <CreateEnrollmentModal
          students={students}
          pathways={pathways}
          isLoading={isCreating || isGranting}
          onClose={() => setShowCreateModal(false)}
          onSave={handleCreate}
        />
      )}

      {editingEnrollment && (
        <EditEnrollmentModal
          enrollment={editingEnrollment}
          isLoading={isUpdating || isUpdatingPayLater}
          onClose={() => setEditingEnrollment(null)}
          onSave={handleUpdate}
        />
      )}
    </div>
  );
}

function StudentModal({
  baseUrl,
  student,
  onClose,
  onUpdated,
}: {
  baseUrl: string;
  student: any;
  onClose: () => void;
  onUpdated: () => void;
}) {
  const token = useSelector((s: any) => s.auth.token);

  const [loadingProfile, setLoadingProfile] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Account fields
  const [name, setName] = useState(student?.name || "");
  const [phone, setPhone] = useState(student?.phone || "");
  const [email, setEmail] = useState(student?.email || "");
  const [role, setRole] = useState(student?.role || "STUDENT");
  const [isActive, setIsActive] = useState(student?.isActive !== false);

  // Academic / Internship Profile
  const [collegeId, setCollegeId] = useState("");
  const [programId, setProgramId] = useState("");
  const [streamId, setStreamId] = useState("");
  const [yearOfStudy, setYearOfStudy] = useState<string>("");
  const [universityRollNumber, setUniversityRollNumber] = useState("");

  // Course Transfer (Optional)
  const [transferFromEnrollmentId, setTransferFromEnrollmentId] = useState("");
  const [transferToPathwayId, setTransferToPathwayId] = useState("");
  const [reason, setReason] = useState("");

  // Options & audit metadata from backend
  const [colleges, setColleges] = useState<any[]>([]);
  const [programs, setPrograms] = useState<any[]>([]);
  const [pathways, setPathways] = useState<any[]>([]);
  const [enrollments, setEnrollments] = useState<any[]>([]);
  const [auditLog, setAuditLog] = useState<any[]>([]);
  const [hasInternshipReg, setHasInternshipReg] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const loadProfile = async () => {
      setLoadingProfile(true);
      setError(null);
      try {
        const cleanBase = (baseUrl || "").replace(/\/+$/, "");
        const res = await fetch(`${cleanBase}/api/admin/students/${student.id}/full-profile`, {
          headers: {
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
        });
        const json = await res.json().catch(() => ({}));
        if (!res.ok) {
          throw new Error(json?.error || json?.message || `Failed to load student profile (${res.status})`);
        }
        if (cancelled) return;
        const d = json?.data || {};
        const u = d.user || {};
        const reg = d.internshipRegistration || null;

        setName(u.name || "");
        setPhone(u.phone || "");
        setEmail(u.email || "");
        setRole(u.role || "STUDENT");
        setIsActive(u.isActive !== false);

        setCollegeId(reg?.collegeId || u.collegeId || "");
        setProgramId(reg?.programId || "");
        setStreamId(reg?.streamId || "");
        setYearOfStudy(
          reg?.yearOfStudy !== null && reg?.yearOfStudy !== undefined
            ? String(reg.yearOfStudy)
            : ""
        );
        setUniversityRollNumber(reg?.universityRollNumber || u.universityRollNumber || "");
        setHasInternshipReg(Boolean(reg));

        setColleges(Array.isArray(d.options?.colleges) ? d.options.colleges : []);
        setPrograms(Array.isArray(d.options?.programs) ? d.options.programs : []);
        setPathways(Array.isArray(d.options?.pathways) ? d.options.pathways : []);
        setEnrollments(Array.isArray(d.enrollments) ? d.enrollments : []);
        setAuditLog(Array.isArray(d.auditLog) ? d.auditLog : []);
      } catch (err: any) {
        if (!cancelled) {
          setError(err?.message || "Failed to load student profile.");
        }
      } finally {
        if (!cancelled) setLoadingProfile(false);
      }
    };
    loadProfile();
    return () => {
      cancelled = true;
    };
  }, [baseUrl, student?.id, token]);

  const selectedProgram = programs.find((p: any) => p.id === programId) || null;
  const availableStreams = Array.isArray(selectedProgram?.streams) ? selectedProgram.streams : [];
  const activeEnrollments = enrollments.filter((e: any) => e.status === "ACTIVE");
  const selectedSourceEnrollment = activeEnrollments.find((e: any) => e.id === transferFromEnrollmentId) || null;
  const sourcePathwayId = selectedSourceEnrollment?.pathwayId || selectedSourceEnrollment?.itemId || null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (transferFromEnrollmentId && !transferToPathwayId) {
      setError("Please select a target course/pathway to complete the transfer, or clear the source enrollment.");
      return;
    }
    if (!transferFromEnrollmentId && transferToPathwayId) {
      setError("Please select which active enrollment you want to transfer from.");
      return;
    }

    setSaving(true);
    try {
      const cleanBase = (baseUrl || "").replace(/\/+$/, "");
      const payload: Record<string, any> = {
        name: name.trim(),
        phone: phone.trim(),
        email: email.trim() || null,
        role,
        isActive,
        collegeId: collegeId || null,
        programId: programId || null,
        streamId: streamId || null,
        yearOfStudy: yearOfStudy === "" ? null : Number(yearOfStudy),
        universityRollNumber: universityRollNumber.trim() || null,
      };
      if (transferFromEnrollmentId && transferToPathwayId) {
        payload.transferFromEnrollmentId = transferFromEnrollmentId;
        payload.transferToPathwayId = transferToPathwayId;
      }
      if (reason.trim()) {
        payload.reason = reason.trim();
      }

      const res = await fetch(`${cleanBase}/api/admin/students/${student.id}/full-profile`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify(payload),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(json?.error || json?.message || `Failed to save changes (${res.status})`);
      }
      onUpdated();
    } catch (err: any) {
      setError(err?.message || "Failed to save changes.");
    } finally {
      setSaving(false);
    }
  };

  const selectClass =
    "w-full px-3.5 py-2.5 bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl text-xs font-medium text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-zinc-900/10 dark:focus:ring-zinc-100/15";
  const labelClass = "block text-[11px] font-semibold uppercase tracking-wide text-zinc-500 dark:text-zinc-400 mb-1.5";

  return (
    <Modal isOpen={true} onClose={onClose} title="Edit Learner Profile & Course Transfer" maxWidth="max-w-2xl">
      {loadingProfile ? (
        <div className="py-12 flex flex-col items-center justify-center gap-3 text-zinc-500 dark:text-zinc-400">
          <Loader2 className="w-5 h-5 animate-spin" />
          <p className="text-xs font-medium">Loading full learner profile...</p>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-6 max-h-[75vh] overflow-y-auto pr-1">
          {error && (
            <div className="flex items-start gap-2.5 p-3 rounded-xl border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-300 text-xs">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {/* 1. Account */}
          <section className="space-y-3">
            <div className="flex items-center justify-between border-b border-zinc-100 dark:border-zinc-800 pb-2">
              <h4 className="text-xs font-bold uppercase tracking-wider text-zinc-900 dark:text-zinc-100">
                1. Account
              </h4>
              <span className="font-mono text-[10px] text-zinc-400">{student.id}</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <Input label="Learner Full Name" value={name} onChange={(e) => setName(e.target.value)} />
              <Input label="Phone Number" value={phone} onChange={(e) => setPhone(e.target.value)} required />
              <Input label="Email Address" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="student@example.com" />
              <div>
                <label className={labelClass}>User Role</label>
                <select value={role} onChange={(e) => setRole(e.target.value)} className={selectClass}>
                  <option value="STUDENT">STUDENT</option>
                  <option value="ADMIN">ADMIN</option>
                </select>
              </div>
            </div>
            <label className="inline-flex items-center gap-2.5 pt-1 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={isActive}
                onChange={(e) => setIsActive(e.target.checked)}
                className="w-4 h-4 rounded border-zinc-300 dark:border-zinc-700 accent-zinc-900 dark:accent-zinc-100"
              />
              <span className="text-xs font-medium text-zinc-700 dark:text-zinc-300">
                Account Active (uncheck to suspend login)
              </span>
            </label>
          </section>

          {/* 2. Academic & Internship Profile */}
          <section className="space-y-3">
            <div className="flex items-center justify-between border-b border-zinc-100 dark:border-zinc-800 pb-2">
              <h4 className="text-xs font-bold uppercase tracking-wider text-zinc-900 dark:text-zinc-100">
                2. Academic & Internship Profile
              </h4>
              {hasInternshipReg ? (
                <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300">
                  Syncs Registration
                </span>
              ) : (
                <span className="text-[10px] font-medium text-zinc-400">No internship form yet</span>
              )}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div className="sm:col-span-2">
                <label className={labelClass}>College / University</label>
                <select value={collegeId} onChange={(e) => setCollegeId(e.target.value)} className={selectClass}>
                  <option value="">— Not set —</option>
                  {colleges.map((c: any) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className={labelClass}>Program</label>
                <select
                  value={programId}
                  onChange={(e) => {
                    setProgramId(e.target.value);
                    setStreamId("");
                  }}
                  className={selectClass}
                >
                  <option value="">— Select Program —</option>
                  {programs.map((p: any) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className={labelClass}>Stream / Specialization</label>
                <select
                  value={streamId}
                  onChange={(e) => setStreamId(e.target.value)}
                  disabled={!programId || availableStreams.length === 0}
                  className={`${selectClass} disabled:opacity-50`}
                >
                  <option value="">
                    {!programId ? "Select a program first" : availableStreams.length === 0 ? "No streams available" : "— Select Stream —"}
                  </option>
                  {availableStreams.map((s: any) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className={labelClass}>Year of Study</label>
                <select value={yearOfStudy} onChange={(e) => setYearOfStudy(e.target.value)} className={selectClass}>
                  <option value="">— Not set —</option>
                  <option value="1">1st Year</option>
                  <option value="2">2nd Year</option>
                  <option value="3">3rd Year</option>
                  <option value="4">4th Year</option>
                  <option value="0">Other</option>
                </select>
              </div>
              <Input
                label="University Roll Number"
                value={universityRollNumber}
                onChange={(e) => setUniversityRollNumber(e.target.value)}
                placeholder="e.g. 22CS101"
              />
            </div>
          </section>

          {/* 3. Course Transfer (Optional) */}
          <section className="space-y-3">
            <div className="flex items-center justify-between border-b border-zinc-100 dark:border-zinc-800 pb-2">
              <h4 className="text-xs font-bold uppercase tracking-wider text-zinc-900 dark:text-zinc-100 flex items-center gap-1.5">
                <ArrowRightLeft className="w-3.5 h-3.5" />
                3. Transfer Course (Optional)
              </h4>
              <span className="inline-flex items-center gap-1 text-[10px] font-medium text-zinc-500 dark:text-zinc-400">
                <ShieldCheck className="w-3.5 h-3.5" />
                Immutable Order & Payment IDs
              </span>
            </div>

            {activeEnrollments.length === 0 ? (
              <p className="text-xs text-zinc-500 dark:text-zinc-400 bg-zinc-50 dark:bg-zinc-900/60 border border-zinc-200/70 dark:border-zinc-800 rounded-xl px-3.5 py-2.5">
                No active enrollments found for this learner. Use <strong>Enrollments → Grant Pathway</strong> to assign a new course.
              </p>
            ) : (
              <div className="space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label className={labelClass}>From Active Enrollment</label>
                    <select
                      value={transferFromEnrollmentId}
                      onChange={(e) => {
                        setTransferFromEnrollmentId(e.target.value);
                        if (!e.target.value) setTransferToPathwayId("");
                      }}
                      className={selectClass}
                    >
                      <option value="">— No transfer —</option>
                      {activeEnrollments.map((enr: any) => {
                        const amount =
                          enr.orderTotalPaise !== null && enr.orderTotalPaise !== undefined
                            ? ` • ₹${(Number(enr.orderTotalPaise) / 100).toFixed(0)}`
                            : "";
                        const orderInfo = enr.orderNumber ? ` (${enr.orderNumber}${amount})` : "";
                        return (
                          <option key={enr.id} value={enr.id}>
                            {(enr.pathwayTitle || enr.pathwayId || enr.itemId) + orderInfo}
                          </option>
                        );
                      })}
                    </select>
                  </div>
                  <div>
                    <label className={labelClass}>To Target Course / Pathway</label>
                    <select
                      value={transferToPathwayId}
                      onChange={(e) => setTransferToPathwayId(e.target.value)}
                      disabled={!transferFromEnrollmentId}
                      className={`${selectClass} disabled:opacity-50`}
                    >
                      <option value="">
                        {transferFromEnrollmentId ? "— Select New Pathway —" : "Pick source enrollment first"}
                      </option>
                      {pathways
                        .filter((p: any) => p.id !== sourcePathwayId)
                        .map((p: any) => (
                          <option key={p.id} value={p.id}>
                            {p.title}
                          </option>
                        ))}
                    </select>
                  </div>
                </div>
                <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                  Order ID & Razorpay Payment ID remain unchanged (immutable ledger). Old enrollment is marked <code className="font-mono">CANCELLED</code> and the new enrollment is created as <code className="font-mono">ACTIVE</code> linked to the same order.
                </p>
              </div>
            )}

            <Input
              label="Reason / Audit Note (Optional)"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="e.g. Student requested track switch from Music to Physical Education"
            />
          </section>

          {auditLog.length > 0 && (
            <section className="space-y-2 pt-1">
              <h5 className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">
                Recent Admin Audit Log
              </h5>
              <div className="space-y-1.5 max-h-28 overflow-y-auto pr-1">
                {auditLog.slice(0, 5).map((entry: any, idx: number) => (
                  <div
                    key={idx}
                    className="text-[11px] px-3 py-1.5 rounded-lg bg-zinc-50 dark:bg-zinc-900/70 border border-zinc-200/60 dark:border-zinc-800 text-zinc-600 dark:text-zinc-400 flex items-center justify-between gap-2"
                  >
                    <span className="truncate">
                      <strong className="text-zinc-800 dark:text-zinc-200 font-semibold">{entry.action}</strong>
                      {entry.reason ? ` — ${entry.reason}` : ""}
                    </span>
                    <span className="font-mono text-[10px] shrink-0 text-zinc-400">
                      {entry.at ? new Date(entry.at).toLocaleDateString() : ""}
                    </span>
                  </div>
                ))}
              </div>
            </section>
          )}

          <div className="pt-3 flex justify-end gap-2 border-t border-zinc-100 dark:border-zinc-800 sticky bottom-0 bg-white dark:bg-zinc-950">
            <Button type="button" variant="ghost" size="sm" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" size="sm" loading={saving}>
              {transferFromEnrollmentId && transferToPathwayId ? "Save & Transfer Course" : "Save Changes"}
            </Button>
          </div>
        </form>
      )}
    </Modal>
  );
}
function CreateEnrollmentModal({
  students,
  pathways,
  isLoading,
  onClose,
  onSave,
}: {
  students: any[];
  pathways: any[];
  isLoading: boolean;
  onClose: () => void;
  onSave: (data: {
    userId?: string;
    phone?: string;
    studentName?: string;
    itemId: string;
    itemType: string;
    paymentMode: "FREE" | "CASH_PAID" | "PAY_LATER";
    dueDate?: string;
    amountPaise?: number;
  }) => void;
}) {
  const [userId, setUserId] = useState("");
  const [phone, setPhone] = useState("");
  const [studentName, setStudentName] = useState("");
  const [learnerSearch, setLearnerSearch] = useState("");
  const [learnerDropdownOpen, setLearnerDropdownOpen] = useState(false);
  const [selectedPathwayId, setSelectedPathwayId] = useState("");
  const [pathwaySearch, setPathwaySearch] = useState("");
  const [pathwayDropdownOpen, setPathwayDropdownOpen] = useState(false);
  const [paymentMode, setPaymentMode] = useState<"FREE" | "CASH_PAID" | "PAY_LATER">("PAY_LATER");
  const [paymentModeDropdownOpen, setPaymentModeDropdownOpen] = useState(false);
  const [dueDate, setDueDate] = useState("");
  const [amountRupees, setAmountRupees] = useState("");
  const dueDateInputRef = React.useRef<HTMLInputElement>(null);
  const learnerBoxRef = React.useRef<HTMLDivElement>(null);
  const pathwayBoxRef = React.useRef<HTMLDivElement>(null);
  const paymentModeBoxRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Node;
      if (learnerBoxRef.current && !learnerBoxRef.current.contains(target)) {
        setLearnerDropdownOpen(false);
      }
      if (pathwayBoxRef.current && !pathwayBoxRef.current.contains(target)) {
        setPathwayDropdownOpen(false);
      }
      if (paymentModeBoxRef.current && !paymentModeBoxRef.current.contains(target)) {
        setPaymentModeDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const selectedStudent = students.find((s: any) => s.id === userId) || null;
  const typedDigits = learnerSearch.replace(/\D/g, "");
  const isNewTenDigitPhone = !userId && typedDigits.length === 10 && !students.some((s: any) => (s.phone || "").replace(/\D/g, "").slice(-10) === typedDigits);

  const filteredStudents = students.filter((s: any) => {
    const term = learnerSearch.trim().toLowerCase();
    if (!term) return true;
    return (
      s.name?.toLowerCase().includes(term) ||
      (s.phone || "").toLowerCase().includes(term) ||
      s.id?.toLowerCase().includes(term)
    );
  });

  const selectedPathway = pathways.find(
    (p: any) => p.id === selectedPathwayId || p.slug === selectedPathwayId
  );

  const filteredPathways = pathways.filter((p: any) => {
    if (p.isActive === false || p.is_active === false) return false;
    const st = String(p.status || "").toUpperCase();
    if (st === "DRAFT" || st === "ARCHIVED" || st === "HIDDEN") return false;
    const term = pathwaySearch.trim().toLowerCase();
    if (!term) return true;
    return (
      p.title?.toLowerCase().includes(term) ||
      (p.id || "").toLowerCase().includes(term) ||
      (p.slug || "").toLowerCase().includes(term)
    );
  });

  const handlePathwayChange = (nextId: string) => {
    setSelectedPathwayId(nextId);
    const p = pathways.find((x: any) => x.id === nextId || x.slug === nextId);
    setPathwaySearch(p ? `${p.title} (${p.id || p.slug})` : "");
    setPathwayDropdownOpen(false);
    if (p?.pricePaise && Number(p.pricePaise) > 0) {
      setAmountRupees(String(Math.round(Number(p.pricePaise) / 100)));
    } else {
      setAmountRupees("");
    }
  };

  const clearPathwaySelection = () => {
    setSelectedPathwayId("");
    setPathwaySearch("");
    setAmountRupees("");
    setPathwayDropdownOpen(true);
  };

  const handleSelectStudent = (s: any) => {
    setUserId(s.id);
    setPhone("");
    setStudentName("");
    setLearnerSearch(`${s.name || "Learner"} (${formatPhone(s.phone)})`);
    setLearnerDropdownOpen(false);
  };

  const handleUseNewPhone = (digits: string) => {
    setUserId("");
    setPhone(digits);
    setLearnerSearch(digits);
    setLearnerDropdownOpen(false);
  };

  const clearLearnerSelection = () => {
    setUserId("");
    setPhone("");
    setStudentName("");
    setLearnerSearch("");
    setLearnerDropdownOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPathwayId) return;
    const effectivePhone = phone || (isNewTenDigitPhone ? typedDigits : "");
    if (!userId && effectivePhone.replace(/\D/g, "").length !== 10) return;
    if (paymentMode === "PAY_LATER" && !dueDate) return;

    const parsedRupees = Number(amountRupees);
    const amountPaise =
      paymentMode !== "FREE" && !isNaN(parsedRupees) && parsedRupees > 0
        ? Math.round(parsedRupees * 100)
        : undefined;

    onSave({
      userId: userId || undefined,
      phone: !userId ? effectivePhone.replace(/\D/g, "") : undefined,
      studentName: !userId ? studentName.trim() || undefined : undefined,
      itemId: selectedPathwayId,
      itemType: "PATHWAY",
      paymentMode,
      dueDate: paymentMode === "PAY_LATER" ? dueDate : undefined,
      amountPaise,
    });
  };

  return (
    <Modal isOpen={true} onClose={onClose} title="Grant Pathway Access" maxWidth="max-w-md">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div ref={learnerBoxRef} className="relative">
          <label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300 mb-1.5">
            Learner (Name or 10-digit Mobile)
          </label>
          <div className="relative flex items-center">
            <Search className="w-3.5 h-3.5 text-zinc-400 absolute left-3 pointer-events-none" />
            <input
              type="text"
              placeholder="Search name / phone, or type 10-digit mobile..."
              value={learnerSearch}
              onFocus={() => setLearnerDropdownOpen(true)}
              onChange={(e) => {
                const val = e.target.value;
                setLearnerSearch(val);
                if (userId) setUserId("");
                const digits = val.replace(/\D/g, "");
                setPhone(digits.length === 10 ? digits : "");
                setLearnerDropdownOpen(true);
              }}
              className="w-full pl-9 pr-8 py-2.5 bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl text-xs font-medium"
              required={!userId && phone.length !== 10 && !isNewTenDigitPhone}
            />
            {(learnerSearch || userId || phone) && (
              <button
                type="button"
                onClick={clearLearnerSelection}
                className="absolute right-2.5 p-0.5 text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200"
                title="Clear selection"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {selectedStudent && (
            <p className="mt-1 text-[11px] text-emerald-600 dark:text-emerald-400 font-medium">
              Selected: {selectedStudent.name || "Learner"} ({formatPhone(selectedStudent.phone)})
            </p>
          )}
          {!selectedStudent && phone.length === 10 && (
            <p className="mt-1 text-[11px] text-indigo-600 dark:text-indigo-400 font-medium">
              Using mobile number: +91 {phone}
            </p>
          )}

          {learnerDropdownOpen && (
            <div className="absolute z-30 mt-1 w-full max-h-52 overflow-y-auto rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 shadow-lg divide-y divide-zinc-100 dark:divide-zinc-800">
              {filteredStudents.slice(0, 30).map((s: any) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => handleSelectStudent(s)}
                  className="w-full text-left px-3 py-2 hover:bg-zinc-50 dark:hover:bg-zinc-900 flex items-center justify-between gap-2 text-xs"
                >
                  <span className="font-semibold text-zinc-900 dark:text-zinc-100 truncate">
                    {s.name || "Learner"}
                  </span>
                  <span className="font-mono text-[11px] text-zinc-500 shrink-0">
                    {formatPhone(s.phone)}
                  </span>
                </button>
              ))}
              {filteredStudents.length === 0 && typedDigits.length !== 10 && (
                <div className="px-3 py-2.5 text-xs text-zinc-500">
                  No matching learner. Type a 10-digit mobile number to add.
                </div>
              )}
              {typedDigits.length === 10 && (
                <button
                  type="button"
                  onClick={() => handleUseNewPhone(typedDigits)}
                  className="w-full text-left px-3 py-2.5 bg-indigo-50/70 dark:bg-indigo-950/30 hover:bg-indigo-100/70 dark:hover:bg-indigo-900/40 text-xs font-semibold text-indigo-700 dark:text-indigo-300"
                >
                  + Use mobile number: +91 {typedDigits}
                </button>
              )}
            </div>
          )}
        </div>

        {!userId && (phone.length === 10 || isNewTenDigitPhone) && (
          <div>
            <label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300 mb-1">
              Student Name (optional, if new)
            </label>
            <input
              type="text"
              placeholder="e.g. Rahul Sharma"
              value={studentName}
              onChange={(e) => setStudentName(e.target.value)}
              className="w-full px-3.5 py-2 bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl text-xs"
            />
          </div>
        )}

        <div ref={pathwayBoxRef} className="relative">
          <label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300 mb-1.5">
            Select Pathway / Internship Topic ({pathways.length} active)
          </label>
          <div className="relative flex items-center">
            <Search className="w-3.5 h-3.5 text-zinc-400 absolute left-3 pointer-events-none" />
            <input
              type="text"
              placeholder="Search pathway title or ID..."
              value={pathwaySearch}
              onFocus={() => setPathwayDropdownOpen(true)}
              onChange={(e) => {
                setPathwaySearch(e.target.value);
                if (selectedPathwayId) setSelectedPathwayId("");
                setPathwayDropdownOpen(true);
              }}
              className="w-full pl-9 pr-8 py-2.5 bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl text-xs font-semibold"
              required={!selectedPathwayId}
            />
            {(pathwaySearch || selectedPathwayId) && (
              <button
                type="button"
                onClick={clearPathwaySelection}
                className="absolute right-2.5 p-0.5 text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200"
                title="Clear pathway"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {pathwayDropdownOpen && (
            <div className="absolute z-30 mt-1 w-full max-h-52 overflow-y-auto rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 shadow-lg divide-y divide-zinc-100 dark:divide-zinc-800">
              {filteredPathways.map((p: any) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => handlePathwayChange(p.id)}
                  className={`w-full text-left px-3 py-2 hover:bg-zinc-50 dark:hover:bg-zinc-900 flex items-center justify-between gap-2 text-xs ${
                    selectedPathwayId === p.id ? "bg-indigo-50/70 dark:bg-indigo-950/30" : ""
                  }`}
                >
                  <span className="font-semibold text-zinc-900 dark:text-zinc-100 truncate">
                    {p.title}
                  </span>
                  <span className="font-mono text-[11px] text-zinc-500 shrink-0">
                    {p.id || p.slug}
                  </span>
                </button>
              ))}
              {filteredPathways.length === 0 && (
                <div className="px-3 py-2.5 text-xs text-zinc-500">
                  No matching pathways found.
                </div>
              )}
            </div>
          )}
        </div>

        <div ref={paymentModeBoxRef} className="relative">
          <label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300 mb-1.5">
            Payment Mode
          </label>
          <button
            type="button"
            onClick={() => setPaymentModeDropdownOpen((v) => !v)}
            className="w-full px-3.5 py-2.5 bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl text-xs font-semibold text-left flex items-center justify-between"
          >
            <span>
              {paymentMode === "PAY_LATER"
                ? "Pay Later"
                : paymentMode === "CASH_PAID"
                ? "Paid"
                : "Free"}
            </span>
            <span className="text-[10px] text-zinc-400">▼</span>
          </button>

          {paymentModeDropdownOpen && (
            <div className="absolute z-30 mt-1 w-full rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 shadow-lg divide-y divide-zinc-100 dark:divide-zinc-800 overflow-hidden">
              {(
                [
                  { value: "PAY_LATER", label: "Pay Later" },
                  { value: "CASH_PAID", label: "Paid" },
                  { value: "FREE", label: "Free" },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => {
                    setPaymentMode(opt.value);
                    setPaymentModeDropdownOpen(false);
                  }}
                  className={`w-full text-left px-3.5 py-2.5 text-xs font-semibold hover:bg-zinc-50 dark:hover:bg-zinc-900 ${
                    paymentMode === opt.value
                      ? "bg-indigo-50/70 dark:bg-indigo-950/30 text-indigo-700 dark:text-indigo-300"
                      : "text-zinc-900 dark:text-zinc-100"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          )}
        </div>

        {paymentMode !== "FREE" && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300 mb-1">
                Fee Amount (₹)
              </label>
              <input
                type="number"
                min="1"
                placeholder="e.g. 988"
                value={amountRupees}
                onChange={(e) => setAmountRupees(e.target.value)}
                className="w-full px-3 py-2 bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl text-xs font-mono"
              />
            </div>
            {paymentMode === "PAY_LATER" && (
              <div>
                <label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300 mb-1">
                  Promised Payment Date
                </label>
                <div
                  onClick={() => {
                    dueDateInputRef.current?.showPicker?.();
                    dueDateInputRef.current?.focus();
                  }}
                  className="relative flex items-center cursor-pointer"
                >
                  <input
                    ref={dueDateInputRef}
                    type="date"
                    value={dueDate}
                    onChange={(e) => setDueDate(e.target.value)}
                    className="w-full pl-3 pr-9 py-2 bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl text-xs font-mono cursor-pointer"
                    required
                  />
                  <Calendar className="w-3.5 h-3.5 text-zinc-500 absolute right-3 pointer-events-none" />
                </div>
              </div>
            )}
          </div>
        )}

        {selectedPathway && (
          <div className="p-3 bg-indigo-50/70 dark:bg-indigo-950/30 border border-indigo-100 dark:border-indigo-900/50 rounded-xl text-xs space-y-1">
            <div className="font-bold text-indigo-900 dark:text-indigo-200">
              {selectedPathway.title}
            </div>
            <div className="text-[11px] text-indigo-700 dark:text-indigo-300 font-mono">
              ID: {selectedPathway.id} • Status: {selectedPathway.status || "ACTIVE"}
            </div>
          </div>
        )}

        <div className="pt-2 flex justify-end gap-2 border-t border-zinc-100 dark:border-zinc-800">
          <Button type="button" variant="ghost" size="sm" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" size="sm" loading={isLoading}>
            Grant Access
          </Button>
        </div>
      </form>
    </Modal>
  );
}
function EditEnrollmentModal({ enrollment, isLoading, onClose, onSave }: any) {
  const [status, setStatus] = useState(enrollment?.status || "ACTIVE");
  const isPayLater = Boolean(enrollment?.order?.isPayLater);
  const isPending = enrollment?.order?.status === "PENDING";
  const initialDate = enrollment?.order?.dueDate ? String(enrollment.order.dueDate).slice(0, 10) : "";
  const [dueDate, setDueDate] = useState(initialDate);

  return (
    <Modal isOpen={true} onClose={onClose} title="Update Enrollment & Dues" maxWidth="max-w-md">
      <div className="space-y-4">
        {isPayLater && (
          <div className="p-3.5 rounded-2xl border border-amber-200 dark:border-amber-900/60 bg-amber-50/60 dark:bg-amber-950/20 space-y-3">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-amber-800 dark:text-amber-300">Pay Later Fee Status</span>
              <Badge variant={isPending ? "amber" : "emerald"} size="sm">
                {enrollment.order.status}
              </Badge>
            </div>
            {isPending && (
              <>
                <div>
                  <label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300 mb-1">
                    Update Due Date
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="date"
                      value={dueDate}
                      onChange={(e) => setDueDate(e.target.value)}
                      className="flex-1 px-3 py-2 bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl text-xs font-mono"
                    />
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      loading={isLoading}
                      disabled={!dueDate}
                      onClick={() => onSave({ payLaterAction: { dueDate } })}
                    >
                      Save Date
                    </Button>
                  </div>
                </div>
                <Button
                  type="button"
                  variant="primary"
                  size="sm"
                  loading={isLoading}
                  onClick={() => onSave({ payLaterAction: { markAsPaid: true } })}
                  className="w-full"
                >
                  Mark as Paid (Cash / Offline)
                </Button>
              </>
            )}
          </div>
        )}

        <form onSubmit={(e) => { e.preventDefault(); onSave({ status }); }} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300 mb-1.5">Enrollment Status</label>
            <select value={status} onChange={(e) => setStatus(e.target.value)} className="w-full px-3.5 py-2.5 bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl text-xs font-semibold">
              <option value="ACTIVE">ACTIVE</option>
              <option value="EXPIRED">EXPIRED</option>
              <option value="CANCELLED">CANCELLED</option>
            </select>
          </div>
          <div className="pt-2 flex justify-end gap-2 border-t border-zinc-100 dark:border-zinc-800">
            <Button type="button" variant="ghost" size="sm" onClick={onClose}>Cancel</Button>
            <Button type="submit" variant="primary" size="sm" loading={isLoading}>Update Status</Button>
          </div>
        </form>
      </div>
    </Modal>
  );
}
function CreateUserModal({ isLoading, onClose, onSave }: any) {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("+91");
  const [role, setRole] = useState("STUDENT");
  const [isActive, setIsActive] = useState(true);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave({ name: name.trim() || undefined, phone: phone.trim(), role, isActive });
  };

  return (
    <Modal isOpen={true} onClose={onClose} title="Add New User / Admin" maxWidth="max-w-md">
      <form onSubmit={handleSubmit} className="space-y-4">
        <Input
          label="Full Name"
          placeholder="e.g. Rahul Sharma"
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
        <div>
          <Input
            label="Mobile Number *"
            type="tel"
            placeholder="+919876543210"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            required
          />
          <p className="text-[11px] text-zinc-400 dark:text-zinc-500 mt-1">
            E.164 format with country code (e.g. +919876543210)
          </p>
        </div>
        <div>
          <label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300 mb-1.5">
            System Role *
          </label>
          <select
            value={role}
            onChange={(e) => setRole(e.target.value)}
            className="w-full px-3.5 py-2.5 bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl text-xs font-semibold"
          >
            <option value="STUDENT">STUDENT (Learner)</option>
            <option value="MEMBER">MEMBER (Team Associate)</option>
            <option value="ADMIN">ADMIN (Platform Manager)</option>
            <option value="SUPER_ADMIN">SUPER_ADMIN (Co-Founder)</option>
          </select>
        </div>
        <div className="flex items-center gap-2 pt-1">
          <input
            type="checkbox"
            id="newUserActive"
            checked={isActive}
            onChange={(e) => setIsActive(e.target.checked)}
            className="rounded border-zinc-300 dark:border-zinc-700 text-indigo-600 focus:ring-indigo-500 h-4 w-4"
          />
          <label htmlFor="newUserActive" className="text-xs font-semibold text-zinc-700 dark:text-zinc-300 cursor-pointer">
            Account Active immediately
          </label>
        </div>
        <div className="pt-2 flex justify-end gap-2 border-t border-zinc-100 dark:border-zinc-800">
          <Button type="button" variant="ghost" size="sm" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" size="sm" loading={isLoading} disabled={!phone}>
            Create Account
          </Button>
        </div>
      </form>
    </Modal>
  );
}
function AssignMentorModal({
  student,
  mentors,
  isLoading,
  onClose,
  onAssign,
  onUnassign,
}: {
  student: any;
  mentors: any[];
  isLoading: boolean;
  onClose: () => void;
  onAssign: (data: { mentorId: string; courseId?: string }) => void;
  onUnassign: () => void;
}) {
  const currentMentorId = student.assignedMentor?.mentorId || mentors[0]?.id || "";
  const [selectedMentorId, setSelectedMentorId] = useState(currentMentorId);
  const [selectedCourseId, setSelectedCourseId] = useState("");

  const enrolledCourses = student.enrolledCourses || [];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedMentorId) return;
    onAssign({
      mentorId: selectedMentorId,
      courseId: selectedCourseId || undefined,
    });
  };

  return (
    <Modal isOpen={true} onClose={onClose} title="Assign Mentor to Learner" maxWidth="max-w-md">
      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Learner Info Card */}
        <div className="p-3.5 bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-2xl text-xs space-y-1.5">
          <div className="flex justify-between">
            <span className="text-zinc-400 font-medium">Learner Name:</span>
            <span className="font-bold text-zinc-900 dark:text-zinc-100">{student.name || "Student"}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-zinc-400 font-medium">Mobile Number:</span>
            <span className="font-mono text-zinc-700 dark:text-zinc-300">{student.phone ? formatPhone(student.phone) : "—"}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-zinc-400 font-medium">Campus:</span>
            <span className="text-zinc-700 dark:text-zinc-300 font-semibold truncate max-w-[200px]">{student.collegeName || "—"}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-zinc-400 font-medium">Current Status:</span>
            <span>
              {student.assignedMentor ? (
                <span className="text-emerald-600 dark:text-emerald-400 font-bold">
                  Guided by {student.assignedMentor.mentorName}
                </span>
              ) : (
                <span className="text-amber-500 font-bold">Unassigned</span>
              )}
            </span>
          </div>
        </div>

        {/* Mentor Selector */}
        <div>
          <label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300 mb-1.5">
            Select Academic Mentor *
          </label>
          <select
            value={selectedMentorId}
            onChange={(e) => setSelectedMentorId(e.target.value)}
            required
            className="w-full px-3.5 py-2.5 bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl text-xs font-semibold focus:outline-hidden"
          >
            <option value="" disabled>Choose an authorized mentor...</option>
            {mentors.map((m: any) => (
              <option key={m.id} value={m.id}>
                {m.name} — {m.specialization || "Technical Mentor"} ({m.activeMenteesCount || 0} active mentees)
              </option>
            ))}
          </select>
          <p className="text-[11px] text-zinc-400 mt-1">
            Platform administrators can allocate and balance mentor bandwidth across learners.
          </p>
        </div>

        {/* Course Scope (Optional) */}
        {enrolledCourses.length > 0 && (
          <div>
            <label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300 mb-1.5">
              Course / Curriculum Scope
            </label>
            <select
              value={selectedCourseId}
              onChange={(e) => setSelectedCourseId(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl text-xs font-semibold focus:outline-hidden"
            >
              <option value="">Global (All enrolled courses)</option>
              {enrolledCourses.map((c: any) => (
                <option key={c.id} value={c.id}>
                  {c.title}
                </option>
              ))}
            </select>
          </div>
        )}

        {/* Modal Actions */}
        <div className="pt-3 flex items-center justify-between border-t border-zinc-100 dark:border-zinc-800">
          {student.assignedMentor ? (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={onUnassign}
              loading={isLoading}
              className="text-rose-600 hover:text-rose-700 hover:bg-rose-50 dark:hover:bg-rose-950/40 text-xs font-bold"
            >
              <Trash2 className="w-3.5 h-3.5 mr-1" />
              Unassign
            </Button>
          ) : <div />}

          <div className="flex items-center gap-2">
            <Button type="button" variant="ghost" size="sm" onClick={onClose}>
              Cancel
            </Button>
            <Button
              type="submit"
              variant="primary"
              size="sm"
              loading={isLoading}
              disabled={!selectedMentorId}
              className="bg-purple-600 hover:bg-purple-700 text-white"
            >
              <UserCheck className="w-3.5 h-3.5 mr-1" />
              Confirm Assignment
            </Button>
          </div>
        </div>
      </form>
    </Modal>
  );
}

function StudentDetailsModal({
  baseUrl,
  student,
  onClose,
}: {
  baseUrl: string;
  student: any;
  onClose: () => void;
}) {
  const { data, isLoading, error } = useGetStudentDetailsQuery({
    baseUrl,
    id: student.id,
  });

  const user = data?.user || student;
  const reg = data?.internshipRegistration || null;
  const enrollments = data?.enrollments || [];
  const mentor = data?.assignedMentor || student.assignedMentor || null;

  const yearLabel = (yr: number | null | undefined) => {
    if (yr === null || yr === undefined) return "—";
    if (yr === 0) return "Other / Passed Out";
    if (yr === 1) return "1st Year";
    if (yr === 2) return "2nd Year";
    if (yr === 3) return "3rd Year";
    if (yr === 4) return "4th Year";
    return `Year ${yr}`;
  };

  const rollNumber = reg?.universityRollNumber || user?.universityRollNumber || "—";

  return (
    <Modal
      isOpen={true}
      onClose={onClose}
      title={`Learner Details — ${user?.name || "Student"}`}
      maxWidth="max-w-2xl"
    >
      <div className="space-y-5 text-xs">
        {isLoading && (
          <div className="py-6 text-center text-zinc-400">Loading full student details...</div>
        )}
        {error && (
          <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 border border-rose-200 dark:border-rose-900">
            Could not load full details from server; showing cached summary.
          </div>
        )}

        {/* Basic Profile */}
        <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 p-4 space-y-3">
          <h4 className="text-[11px] font-mono font-bold uppercase tracking-wider text-zinc-400">
            Profile &amp; Contact
          </h4>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <span className="text-zinc-400 block">Full Name</span>
              <span className="font-bold text-zinc-900 dark:text-zinc-100">{user?.name || "—"}</span>
            </div>
            <div>
              <span className="text-zinc-400 block">User ID</span>
              <span className="font-mono text-zinc-700 dark:text-zinc-300">{user?.id || "—"}</span>
            </div>
            <div>
              <span className="text-zinc-400 block">WhatsApp / Phone</span>
              <span className="font-mono font-semibold text-zinc-900 dark:text-zinc-100">
                {user?.phone ? formatPhone(user.phone) : "—"}
              </span>
            </div>
            <div>
              <span className="text-zinc-400 block">Email Address</span>
              <span className="text-zinc-800 dark:text-zinc-200 break-all">{user?.email || "—"}</span>
            </div>
            <div>
              <span className="text-zinc-400 block">Acquisition Source</span>
              <span className="font-mono text-zinc-700 dark:text-zinc-300">
                {user?.signupSource || "—"}
                {user?.signupSessionCode ? ` (${user.signupSessionCode})` : ""}
              </span>
            </div>
            <div>
              <span className="text-zinc-400 block">Assigned Mentor</span>
              <span className="text-zinc-800 dark:text-zinc-200">
                {mentor ? `${mentor.mentorName}${mentor.mentorPhone ? ` (${mentor.mentorPhone})` : ""}` : "Unassigned"}
              </span>
            </div>
          </div>
        </div>

        {/* Academic & University Roll Number */}
        <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 p-4 space-y-3">
          <h4 className="text-[11px] font-mono font-bold uppercase tracking-wider text-zinc-400">
            Academic &amp; University Details
          </h4>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="sm:col-span-2">
              <span className="text-zinc-400 block">College / University</span>
              <span className="font-semibold text-zinc-900 dark:text-zinc-100">
                {reg?.collegeName || user?.collegeName || user?.signupCollegeName || "—"}
              </span>
            </div>
            <div>
              <span className="text-zinc-400 block">University Roll Number</span>
              <span className="font-mono font-bold text-indigo-600 dark:text-indigo-400">
                {rollNumber}
              </span>
            </div>
            <div>
              <span className="text-zinc-400 block">Year of Study</span>
              <span className="text-zinc-800 dark:text-zinc-200">
                {yearLabel(reg?.yearOfStudy ?? user?.yearOfStudy)}
              </span>
            </div>
            <div>
              <span className="text-zinc-400 block">Program / Course</span>
              <span className="text-zinc-800 dark:text-zinc-200">
                {reg?.programName || user?.programName || user?.branch || "—"}
              </span>
            </div>
            <div>
              <span className="text-zinc-400 block">Stream / Branch</span>
              <span className="text-zinc-800 dark:text-zinc-200">
                {reg?.streamName || user?.streamName || user?.branch || "—"}
              </span>
            </div>
          </div>
        </div>

        {/* Internship Registration */}
        {reg && (
          <div className="rounded-2xl border border-emerald-200/80 dark:border-emerald-900/50 bg-emerald-50/40 dark:bg-emerald-950/20 p-4 space-y-2">
            <h4 className="text-[11px] font-mono font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
              Internship Registration
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <div className="sm:col-span-2">
                <span className="text-zinc-500 block">Selected Internship Topic</span>
                <span className="font-bold text-zinc-900 dark:text-zinc-100">
                  {reg.selectedPathwayTitle || reg.selectedPathwayId || "—"}
                </span>
              </div>
              <div>
                <span className="text-zinc-500 block">Registered At</span>
                <span className="font-mono text-zinc-700 dark:text-zinc-300">
                  {reg.createdAt ? new Date(reg.createdAt).toLocaleString("en-IN") : "—"}
                </span>
              </div>
              <div>
                <span className="text-zinc-500 block">Last Updated</span>
                <span className="font-mono text-zinc-700 dark:text-zinc-300">
                  {reg.updatedAt ? new Date(reg.updatedAt).toLocaleString("en-IN") : "—"}
                </span>
              </div>
            </div>
          </div>
        )}

        {/* Enrollments */}
        <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 p-4 space-y-3">
          <h4 className="text-[11px] font-mono font-bold uppercase tracking-wider text-zinc-400">
            Enrolled Courses / Pathways ({enrollments.length})
          </h4>
          {enrollments.length === 0 ? (
            <p className="text-zinc-400 italic">No active or past enrollments.</p>
          ) : (
            <div className="space-y-2">
              {enrollments.map((enr: any) => (
                <div
                  key={enr.id}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-2.5 rounded-xl bg-zinc-50 dark:bg-zinc-950 border border-zinc-200/70 dark:border-zinc-800"
                >
                  <div>
                    <div className="font-bold text-zinc-900 dark:text-zinc-100">
                      {enr.title || enr.pathwayId || enr.itemId}
                    </div>
                    <div className="text-[11px] font-mono text-zinc-400">
                      {enr.source}
                      {enr.orderNumber ? ` • Order ${enr.orderNumber}` : ""}
                      {enr.totalPaise != null ? ` • ₹${(Number(enr.totalPaise) / 100).toLocaleString("en-IN")}` : ""}
                    </div>
                  </div>
                  <Badge variant={enr.status === "ACTIVE" ? "emerald" : "default"} size="sm">
                    {enr.status}
                  </Badge>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="flex justify-end pt-1">
          <Button type="button" variant="secondary" size="sm" onClick={onClose}>
            Close
          </Button>
        </div>
      </div>
    </Modal>
  );
}

