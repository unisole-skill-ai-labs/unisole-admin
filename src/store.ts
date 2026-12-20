import { configureStore, createSlice } from "@reduxjs/toolkit";
import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";
import authReducer, { logout } from "./store/auth-slice";

const STORAGE_KEY = "unisole-admin:baseUrl";

const DEFAULT_BASE_URL =
  import.meta.env.VITE_API_BASE_URL ||
  (typeof window !== "undefined"
    ? window.location.hostname.includes("stg")
      ? "https://stg.engine.unisole.org"
      : window.location.hostname !== "localhost" && window.location.hostname !== "127.0.0.1"
      ? "https://api.unisole.org"
      : "http://localhost:3000"
    : "http://localhost:3000");

const getInitialBaseUrl = () => {
  if (typeof window === "undefined") return "http://localhost:3000";
  const stored = localStorage.getItem(STORAGE_KEY);
  if (stored && (stored.includes("stg-engine.unisole.org") || stored.includes("stg-engine"))) {
    localStorage.setItem(STORAGE_KEY, "https://stg.engine.unisole.org");
    return "https://stg.engine.unisole.org";
  }
  if (window.location.hostname.includes("stg") && (!stored || stored.includes("localhost"))) {
    localStorage.setItem(STORAGE_KEY, "https://stg.engine.unisole.org");
    return "https://stg.engine.unisole.org";
  }
  return stored || DEFAULT_BASE_URL;
};

const settingsSlice = createSlice({
  name: "settings",
  initialState: {
    baseUrl: getInitialBaseUrl(),
  },
  reducers: {
    setBaseUrl(state, action) {
      state.baseUrl = action.payload;
      localStorage.setItem(STORAGE_KEY, action.payload);
    },
  },
});

export const { setBaseUrl } = settingsSlice.actions;

const baseQuery = fetchBaseQuery({
  baseUrl: "",
  prepareHeaders: (headers, { getState }) => {
    const token = (getState() as any)?.auth?.token;
    if (token) headers.set("Authorization", `Bearer ${token}`);
    return headers;
  },
});

const baseQueryWithReauth = async (args, apiInstance, extraOptions) => {
  const result = await baseQuery(args, apiInstance, extraOptions);
  if (result.error && result.error.status === 401) {
    apiInstance.dispatch(logout());
  }
  return result;
};

export const adminApi = createApi({
  reducerPath: "adminApi",
  baseQuery: baseQueryWithReauth,
  tagTypes: [
    "Students",
    "Colleges",
    "Branches",
    "Categories",
    "Pathways",
    "Courses",
    "Modules",
    "Lessons",
    "Enrollments",
    "Payments",
    "Orders",
    "Pricing",
    "Coupons",
    "Presentations",
    "Sessions",
    "Leads",
    "Tasks",
    "TeamMembers",
    "Departments",
    "Templates",
    "DailyLogs",
    "LeaderRadar",
    "Projects",
    "SubProjects",
    "Surveys",
    "LeadAnalytics",
    "LeadMeta",
    "MyWork",
  ],
  endpoints: (build) => ({
    // Students
    getStudents: build.query({
      query: (arg) => {
        const baseUrl = typeof arg === "string" ? arg : arg?.baseUrl;
        const params: Record<string, string> = {};
        if (typeof arg === "object" && arg) {
          if (arg.collegeId) params.collegeId = arg.collegeId;
          if (arg.branch) params.branch = arg.branch;
          if (arg.role) params.role = arg.role;
          if (arg.search) params.search = arg.search;
        }
        return {
          url: `${baseUrl}/api/admin/students`,
          params: Object.keys(params).length > 0 ? params : undefined,
        };
      },
      providesTags: ["Students"],
    }),
    getStudentDetails: build.query({
      query: ({ baseUrl, id }: { baseUrl: string; id: string }) =>
        `${baseUrl}/api/admin/students/${id}/details`,
      providesTags: ["Students", "Enrollments"],
    }),
    createStudent: build.mutation({
      query: ({ baseUrl, body }) => ({
        url: `${baseUrl}/api/admin/students`,
        method: "POST",
        body,
      }),
      invalidatesTags: ["Students", "Colleges", "Branches"],
    }),
    updateStudent: build.mutation({
      query: ({ baseUrl, id, body }) => ({
        url: `${baseUrl}/api/admin/students/${id}`,
        method: "PUT",
        body,
      }),
      invalidatesTags: ["Students", "Colleges", "Branches"],
    }),
    deleteStudent: build.mutation({
      query: ({ baseUrl, id }) => ({
        url: `${baseUrl}/api/admin/students/${id}`,
        method: "DELETE",
      }),
      invalidatesTags: ["Students", "Enrollments", "Payments", "Colleges", "Branches"],
    }),
    deactivateStudent: build.mutation({
      query: ({ baseUrl, id }) => ({
        url: `${baseUrl}/api/admin/students/${id}/deactivate`,
        method: "POST",
      }),
      invalidatesTags: ["Students", "Colleges", "Branches"],
    }),
    impersonateUser: build.mutation({
      query: ({ baseUrl, userId }) => ({
        url: `${baseUrl}/api/auth/impersonate`,
        method: "POST",
        body: { userId },
      }),
    }),

    // Mentorship Allocations
    getAdminMentors: build.query({
      query: (baseUrl) => ({ url: `${baseUrl}/api/admin/mentorship/mentors` }),
      providesTags: ["Students"],
    }),
    assignMentor: build.mutation({
      query: ({ baseUrl, body }) => ({
        url: `${baseUrl}/api/admin/mentorship/assign`,
        method: "POST",
        body,
      }),
      invalidatesTags: ["Students", "Enrollments"],
    }),
    unassignMentor: build.mutation({
      query: ({ baseUrl, body }) => ({
        url: `${baseUrl}/api/admin/mentorship/unassign`,
        method: "POST",
        body,
      }),
      invalidatesTags: ["Students", "Enrollments"],
    }),

    // Colleges
    getColleges: build.query({
      query: (baseUrl) => ({ url: `${baseUrl}/api/admin/colleges` }),
      providesTags: ["Colleges"],
    }),
    createCollege: build.mutation({
      query: ({ baseUrl, body }) => ({
        url: `${baseUrl}/api/admin/colleges`,
        method: "POST",
        body,
      }),
      invalidatesTags: ["Colleges"],
    }),
    updateCollege: build.mutation({
      query: ({ baseUrl, id, body }) => ({
        url: `${baseUrl}/api/admin/colleges/${id}`,
        method: "PUT",
        body,
      }),
      invalidatesTags: ["Colleges"],
    }),
    deleteCollege: build.mutation({
      query: ({ baseUrl, id }) => ({
        url: `${baseUrl}/api/admin/colleges/${id}`,
        method: "DELETE",
      }),
      invalidatesTags: ["Colleges", "Branches", "Presentations", "Sessions", "Leads"],
    }),
    getCollegeAnalytics: build.query({
      query: ({ baseUrl, id }) => ({ url: `${baseUrl}/api/admin/colleges/${id}/analytics` }),
      providesTags: (_res, _err, { id }) => [{ type: "Colleges", id }, "Branches", "Presentations", "Sessions", "Leads"],
    }),
    getLeadDiversification: build.query({
      query: (baseUrl) => ({ url: `${baseUrl}/api/admin/colleges/lead-diversification` }),
      providesTags: ["Colleges", "Sessions", "Leads", "Branches"],
    }),

    // Branches
    getBranches: build.query({
      query: (arg) => {
        const baseUrl = typeof arg === "string" ? arg : arg.baseUrl;
        const collegeId = typeof arg === "object" ? arg.collegeId : undefined;
        return {
          url: `${baseUrl}/api/admin/branches${collegeId ? `?collegeId=${collegeId}` : ""}`,
        };
      },
      providesTags: ["Branches"],
    }),
    createBranch: build.mutation({
      query: ({ baseUrl, body }) => ({
        url: `${baseUrl}/api/admin/branches`,
        method: "POST",
        body,
      }),
      invalidatesTags: ["Branches"],
    }),
    updateBranch: build.mutation({
      query: ({ baseUrl, id, body }) => ({
        url: `${baseUrl}/api/admin/branches/${id}`,
        method: "PUT",
        body,
      }),
      invalidatesTags: ["Branches"],
    }),
    deleteBranch: build.mutation({
      query: ({ baseUrl, id }) => ({
        url: `${baseUrl}/api/admin/branches/${id}`,
        method: "DELETE",
      }),
      invalidatesTags: ["Branches"],
    }),

    // Categories
    getCategories: build.query({
      query: (baseUrl) => ({ url: `${baseUrl}/api/admin/categories` }),
      providesTags: ["Categories"],
    }),
    createCategory: build.mutation({
      query: ({ baseUrl, body }) => ({
        url: `${baseUrl}/api/admin/categories`,
        method: "POST",
        body,
      }),
      invalidatesTags: ["Categories"],
    }),
    updateCategory: build.mutation({
      query: ({ baseUrl, id, body }) => ({
        url: `${baseUrl}/api/admin/categories/${id}`,
        method: "PUT",
        body,
      }),
      invalidatesTags: ["Categories"],
    }),

    // Pathways
    getPathways: build.query({
      query: (baseUrl) => ({ url: `${baseUrl}/api/admin/pathways` }),
      providesTags: ["Pathways"],
    }),
    getPathway: build.query({
      query: ({ baseUrl, id }) => ({ url: `${baseUrl}/api/admin/pathways/${id}` }),
      providesTags: (_res, _err, { id }) => [{ type: "Pathways", id }],
    }),
    createPathway: build.mutation({
      query: ({ baseUrl, body }) => ({
        url: `${baseUrl}/api/admin/pathways`,
        method: "POST",
        body,
      }),
      invalidatesTags: ["Pathways"],
    }),
    updatePathway: build.mutation({
      query: ({ baseUrl, id, body }) => ({
        url: `${baseUrl}/api/admin/pathways/${id}`,
        method: "PUT",
        body,
      }),
      invalidatesTags: ["Pathways"],
    }),
    getPathwayCourses: build.query({
      query: ({ baseUrl, id }) => ({ url: `${baseUrl}/api/admin/pathways/${id}/courses` }),
      providesTags: (_res, _err, { id }) => [{ type: "Pathways", id: `${id}-courses` }],
    }),
    attachPathwayCategory: build.mutation({
      query: ({ baseUrl, pathwayId, categoryId }) => ({
        url: `${baseUrl}/api/admin/pathways/${pathwayId}/categories`,
        method: "POST",
        body: { categoryId },
      }),
      invalidatesTags: ["Pathways"],
    }),
    detachPathwayCategory: build.mutation({
      query: ({ baseUrl, pathwayId, categoryId }) => ({
        url: `${baseUrl}/api/admin/pathways/${pathwayId}/categories/${categoryId}`,
        method: "DELETE",
      }),
      invalidatesTags: ["Pathways"],
    }),
    attachPathwayCollege: build.mutation({
      query: ({ baseUrl, pathwayId, collegeId }) => ({
        url: `${baseUrl}/api/admin/pathways/${pathwayId}/colleges`,
        method: "POST",
        body: { collegeId },
      }),
      invalidatesTags: ["Pathways"],
    }),
    detachPathwayCollege: build.mutation({
      query: ({ baseUrl, pathwayId, collegeId }) => ({
        url: `${baseUrl}/api/admin/pathways/${pathwayId}/colleges/${collegeId}`,
        method: "DELETE",
      }),
      invalidatesTags: ["Pathways"],
    }),
    attachPathwayCourse: build.mutation({
      query: ({ baseUrl, pathwayId, courseId, position }) => ({
        url: `${baseUrl}/api/admin/pathways/${pathwayId}/courses`,
        method: "POST",
        body: { courseId, position },
      }),
      invalidatesTags: (_res, _err, { pathwayId }) => [
        "Pathways",
        { type: "Pathways", id: `${pathwayId}-courses` },
      ],
    }),
    detachPathwayCourse: build.mutation({
      query: ({ baseUrl, pathwayId, courseId }) => ({
        url: `${baseUrl}/api/admin/pathways/${pathwayId}/courses/${courseId}`,
        method: "DELETE",
      }),
      invalidatesTags: (_res, _err, { pathwayId }) => [
        "Pathways",
        { type: "Pathways", id: `${pathwayId}-courses` },
      ],
    }),

    // Courses
    getCourses: build.query({
      query: (baseUrl) => ({ url: `${baseUrl}/api/admin/courses` }),
      providesTags: ["Courses"],
    }),
    createCourse: build.mutation({
      query: ({ baseUrl, body }) => ({
        url: `${baseUrl}/api/admin/courses`,
        method: "POST",
        body,
      }),
      invalidatesTags: ["Courses"],
    }),
    updateCourse: build.mutation({
      query: ({ baseUrl, id, body }) => ({
        url: `${baseUrl}/api/admin/courses/${id}`,
        method: "PUT",
        body,
      }),
      invalidatesTags: ["Courses"],
    }),
    deleteCourse: build.mutation({
      query: ({ baseUrl, id }) => ({
        url: `${baseUrl}/api/admin/courses/${id}`,
        method: "DELETE",
      }),
      invalidatesTags: ["Courses"],
    }),
    syncCanonicalCurriculum: build.mutation({
      query: (baseUrl) => ({
        url: `${baseUrl}/api/admin/courses/sync-canonical`,
        method: "POST",
      }),
      invalidatesTags: ["Courses", "Pathways", "Modules", "Lessons", "Pricing"],
    }),
    getCourseModules: build.query({
      query: ({ baseUrl, id }) => ({ url: `${baseUrl}/api/admin/courses/${id}/modules` }),
      providesTags: (_res, _err, { id }) => [{ type: "Courses", id: `${id}-modules` }],
    }),
    attachCourseModule: build.mutation({
      query: ({ baseUrl, courseId, moduleId, position }) => ({
        url: `${baseUrl}/api/admin/courses/${courseId}/modules`,
        method: "POST",
        body: { moduleId, position },
      }),
      invalidatesTags: (_res, _err, { courseId }) => [
        "Courses",
        { type: "Courses", id: `${courseId}-modules` },
      ],
    }),
    detachCourseModule: build.mutation({
      query: ({ baseUrl, courseId, moduleId }) => ({
        url: `${baseUrl}/api/admin/courses/${courseId}/modules/${moduleId}`,
        method: "DELETE",
      }),
      invalidatesTags: (_res, _err, { courseId }) => [
        "Courses",
        { type: "Courses", id: `${courseId}-modules` },
      ],
    }),

    // Modules
    getModules: build.query({
      query: (baseUrl) => ({ url: `${baseUrl}/api/admin/modules` }),
      providesTags: ["Modules"],
    }),
    createModule: build.mutation({
      query: ({ baseUrl, body }) => ({
        url: `${baseUrl}/api/admin/modules`,
        method: "POST",
        body,
      }),
      invalidatesTags: ["Modules"],
    }),
    updateModule: build.mutation({
      query: ({ baseUrl, id, body }) => ({
        url: `${baseUrl}/api/admin/modules/${id}`,
        method: "PUT",
        body,
      }),
      invalidatesTags: ["Modules"],
    }),
    getModuleLessons: build.query({
      query: ({ baseUrl, id }) => ({ url: `${baseUrl}/api/admin/modules/${id}/lessons` }),
      providesTags: (_res, _err, { id }) => [{ type: "Modules", id: `${id}-lessons` }],
    }),
    attachModuleLesson: build.mutation({
      query: ({ baseUrl, moduleId, lessonId, position }) => ({
        url: `${baseUrl}/api/admin/modules/${moduleId}/lessons`,
        method: "POST",
        body: { lessonId, position },
      }),
      invalidatesTags: (_res, _err, { moduleId }) => [
        "Modules",
        { type: "Modules", id: `${moduleId}-lessons` },
      ],
    }),
    detachModuleLesson: build.mutation({
      query: ({ baseUrl, moduleId, lessonId }) => ({
        url: `${baseUrl}/api/admin/modules/${moduleId}/lessons/${lessonId}`,
        method: "DELETE",
      }),
      invalidatesTags: (_res, _err, { moduleId }) => [
        "Modules",
        { type: "Modules", id: `${moduleId}-lessons` },
      ],
    }),

    // Lessons
    getLessons: build.query({
      query: (baseUrl) => ({ url: `${baseUrl}/api/admin/lessons` }),
      providesTags: ["Lessons"],
    }),
    createLesson: build.mutation({
      query: ({ baseUrl, body }) => ({
        url: `${baseUrl}/api/admin/lessons`,
        method: "POST",
        body,
      }),
      invalidatesTags: ["Lessons"],
    }),
    updateLesson: build.mutation({
      query: ({ baseUrl, id, body }) => ({
        url: `${baseUrl}/api/admin/lessons/${id}`,
        method: "PUT",
        body,
      }),
      invalidatesTags: ["Lessons"],
    }),

    // Enrollments
    getEnrollments: build.query({
      query: (baseUrl) => ({ url: `${baseUrl}/api/admin/enrollments` }),
      transformResponse: (res: any) => {
        const list = Array.isArray(res) ? res : res?.data || [];
        return list.map((item: any) => {
          if (item?.enrollment) {
            return {
              ...item.enrollment,
              user: item.user,
              order: item.order,
            };
          }
          return item;
        });
      },
      providesTags: ["Enrollments"],
    }),
    createEnrollment: build.mutation({
      query: ({ baseUrl, body }) => ({
        url: `${baseUrl}/api/admin/enrollments`,
        method: "POST",
        body,
      }),
      invalidatesTags: ["Enrollments"],
    }),
    updateEnrollment: build.mutation({
      query: ({ baseUrl, id, body }) => ({
        url: `${baseUrl}/api/admin/enrollments/${id}`,
        method: "PUT",
        body,
      }),
      invalidatesTags: ["Enrollments"],
    }),
    manualGrantEnrollment: build.mutation({
      query: ({ baseUrl, body }) => ({
        url: `${baseUrl}/api/admin/enrollments/manual-grant`,
        method: "POST",
        body,
      }),
      invalidatesTags: ["Enrollments", "Students", "Payments", "Orders"],
    }),
    updateEnrollmentPayLater: build.mutation({
      query: ({ baseUrl, id, body }: { baseUrl: string; id: string; body: { dueDate?: string; markAsPaid?: boolean; notes?: string } }) => ({
        url: `${baseUrl}/api/admin/enrollments/${id}/pay-later`,
        method: "PATCH",
        body,
      }),
      invalidatesTags: ["Enrollments", "Students", "Payments", "Orders"],
    }),
    revokeEnrollment: build.mutation({
      query: ({ baseUrl, id }) => ({
        url: `${baseUrl}/api/admin/enrollments/${id}/revoke`,
        method: "POST",
      }),
      invalidatesTags: ["Enrollments"],
    }),

    // Payments
    getPayments: build.query({
      query: (baseUrl) => ({ url: `${baseUrl}/api/admin/payments` }),
      providesTags: ["Payments"],
    }),

    // Commercial Orders & Invoices
    getOrders: build.query({
      query: (arg) => {
        const baseUrl = typeof arg === "string" ? arg : arg?.baseUrl;
        const params: Record<string, string> = {};
        if (typeof arg === "object" && arg) {
          if (arg.status) params.status = arg.status;
          if (arg.search) params.search = arg.search;
          if (arg.limit) params.limit = String(arg.limit);
          if (arg.offset) params.offset = String(arg.offset);
        }
        return {
          url: `${baseUrl}/api/admin/orders`,
          params: Object.keys(params).length > 0 ? params : undefined,
        };
      },
      providesTags: ["Orders"],
    }),
    getOrderById: build.query({
      query: ({ baseUrl, id }) => ({
        url: `${baseUrl}/api/admin/orders/${id}`,
      }),
      providesTags: ["Orders"],
    }),
    confirmManualOrder: build.mutation({
      query: ({ baseUrl, id, notes }) => ({
        url: `${baseUrl}/api/admin/orders/${id}/confirm-manual`,
        method: "POST",
        body: { notes },
      }),
      invalidatesTags: ["Orders", "Payments", "Enrollments", "Students"],
    }),
    updateOrderStatus: build.mutation({
      query: ({ baseUrl, id, status, notes }) => ({
        url: `${baseUrl}/api/admin/orders/${id}/status`,
        method: "POST",
        body: { status, notes },
      }),
      invalidatesTags: ["Orders", "Payments", "Enrollments", "Students"],
    }),
    deleteOrder: build.mutation({
      query: ({ baseUrl, id }) => ({
        url: `${baseUrl}/api/admin/orders/${id}`,
        method: "DELETE",
      }),
      invalidatesTags: ["Orders", "Payments", "Enrollments", "Students"],
    }),
    reconcileOrders: build.mutation({
      query: (baseUrl) => ({
        url: `${baseUrl}/api/admin/orders/reconcile`,
        method: "POST",
      }),
      invalidatesTags: ["Orders", "Payments", "Enrollments", "Students"],
    }),
    reconcileOrder: build.mutation({
      query: ({ baseUrl, id }) => ({
        url: `${baseUrl}/api/admin/orders/${id}/reconcile`,
        method: "POST",
      }),
      invalidatesTags: ["Orders", "Payments", "Enrollments", "Students"],
    }),

    // Dynamic Offerings & Product Pricing Catalog
    getOfferingsPricing: build.query({
      query: (baseUrl) => ({ url: `${baseUrl}/api/admin/pricing` }),
      providesTags: ["Pricing"],
    }),
    createOfferingPricing: build.mutation({
      query: ({ baseUrl, body }) => ({
        url: `${baseUrl}/api/admin/pricing`,
        method: "POST",
        body,
      }),
      invalidatesTags: ["Pricing"],
    }),
    updateOfferingPricing: build.mutation({
      query: ({ baseUrl, id, body }) => ({
        url: `${baseUrl}/api/admin/pricing/${id}`,
        method: "PUT",
        body,
      }),
      invalidatesTags: ["Pricing"],
    }),
    deleteOfferingPricing: build.mutation({
      query: ({ baseUrl, id }) => ({
        url: `${baseUrl}/api/admin/pricing/${id}`,
        method: "DELETE",
      }),
      invalidatesTags: ["Pricing"],
    }),
    syncCanonicalPricing: build.mutation({
      query: (baseUrl) => ({
        url: `${baseUrl}/api/admin/pricing/sync-canonical`,
        method: "POST",
      }),
      invalidatesTags: ["Pricing", "Courses", "Pathways", "Modules", "Lessons"],
    }),

    // Discount Coupons & Promo Codes
    getCoupons: build.query({
      query: (baseUrl) => ({ url: `${baseUrl}/api/admin/coupons` }),
      providesTags: ["Coupons"],
    }),
    createCoupon: build.mutation({
      query: ({ baseUrl, body }) => ({
        url: `${baseUrl}/api/admin/coupons`,
        method: "POST",
        body,
      }),
      invalidatesTags: ["Coupons"],
    }),
    updateCoupon: build.mutation({
      query: ({ baseUrl, id, body }) => ({
        url: `${baseUrl}/api/admin/coupons/${id}`,
        method: "PUT",
        body,
      }),
      invalidatesTags: ["Coupons"],
    }),
    deleteCoupon: build.mutation({
      query: ({ baseUrl, id }) => ({
        url: `${baseUrl}/api/admin/coupons/${id}`,
        method: "DELETE",
      }),
      invalidatesTags: ["Coupons"],
    }),

    // Presentations & Roadshows
    getPresentations: build.query({
      query: (arg) => {
        const baseUrl = typeof arg === "string" ? arg : arg.baseUrl;
        const collegeId = typeof arg === "object" ? arg.collegeId : undefined;
        return {
          url: `${baseUrl}/api/admin/presentations${
            collegeId ? `?collegeId=${collegeId}` : ""
          }`,
        };
      },
      providesTags: ["Presentations"],
    }),
    getPresentation: build.query({
      query: ({ baseUrl, id }) => ({
        url: `${baseUrl}/api/admin/presentations/${id}`,
      }),
      providesTags: ["Presentations"],
    }),
    createPresentation: build.mutation({
      query: ({ baseUrl, body }) => ({
        url: `${baseUrl}/api/admin/presentations`,
        method: "POST",
        body,
      }),
      invalidatesTags: ["Presentations"],
    }),
    updatePresentation: build.mutation({
      query: ({ baseUrl, id, body }) => ({
        url: `${baseUrl}/api/admin/presentations/${id}`,
        method: "PUT",
        body,
      }),
      invalidatesTags: ["Presentations"],
    }),
    deletePresentation: build.mutation({
      query: ({ baseUrl, id }) => ({
        url: `${baseUrl}/api/admin/presentations/${id}`,
        method: "DELETE",
      }),
      invalidatesTags: ["Presentations"],
    }),

    // Live Sessions
    getSessions: build.query({
      query: (arg) => {
        const baseUrl = typeof arg === "string" ? arg : arg?.baseUrl;
        const presentationId =
          typeof arg === "object" ? arg.presentationId || arg.id : undefined;
        return {
          url: `${baseUrl}/api/admin/presentations/sessions/all${
            presentationId ? `?presentationId=${presentationId}` : ""
          }`,
        };
      },
      providesTags: ["Sessions"],
    }),
    getSession: build.query({
      query: ({ baseUrl, id, sessionId }: any) => ({
        url: `${baseUrl}/api/admin/presentations/sessions/${id || sessionId}`,
      }),
      providesTags: ["Sessions"],
    }),
    launchSession: build.mutation({
      query: ({ baseUrl, presentationId, id, body }: any) => ({
        url: `${baseUrl}/api/admin/presentations/${presentationId || id}/launch`,
        method: "POST",
        body,
      }),
      invalidatesTags: ["Sessions"],
    }),
    updateSessionStatus: build.mutation({
      query: ({ baseUrl, id, sessionId, body }: any) => ({
        url: `${baseUrl}/api/admin/presentations/sessions/${id || sessionId}/status`,
        method: "PATCH",
        body,
      }),
      invalidatesTags: ["Sessions"],
    }),
    deleteSession: build.mutation({
      query: ({ baseUrl, id, sessionId }: any) => ({
        url: `${baseUrl}/api/admin/presentations/sessions/${id || sessionId}`,
        method: "DELETE",
      }),
      invalidatesTags: ["Sessions", "Leads", "Colleges", "Presentations"],
    }),
    getSessionLeads: build.query({
      query: ({ baseUrl, sessionId, id }: any) => ({
        url: `${baseUrl}/api/admin/presentations/sessions/${sessionId || id}/leads`,
      }),
      providesTags: ["Leads"],
    }),
    getSessionAnalytics: build.query({
      query: ({ baseUrl, sessionId, id }: any) => ({
        url: `${baseUrl}/api/admin/presentations/sessions/${sessionId || id}/analytics`,
      }),
      providesTags: ["Sessions", "Leads"],
    }),
    // ==================== CRM LEADS & CALL MANAGEMENT ====================
    getLeads: build.query({
      query: (arg) => {
        const baseUrl = typeof arg === "string" ? arg : arg?.baseUrl;
        const params: Record<string, string> = {};
        if (typeof arg === "object" && arg) {
          if (arg.search) params.search = arg.search;
          if (arg.collegeId) params.collegeId = arg.collegeId;
          if (arg.branch) params.branch = arg.branch;
          if (arg.assignedToUserId) params.assignedToUserId = arg.assignedToUserId;
          if (arg.quality) params.quality = arg.quality;
          if (arg.status) params.status = arg.status;
          if (arg.source) params.source = arg.source;
          if (arg.nextCallDue) params.nextCallDue = arg.nextCallDue;
          if (arg.subStatus) params.subStatus = arg.subStatus;
          if (arg.excludeNonLeads !== undefined) params.excludeNonLeads = String(arg.excludeNonLeads);
          if (arg.dateFrom) params.dateFrom = arg.dateFrom;
          if (arg.dateTo) params.dateTo = arg.dateTo;
        }
        return {
          url: `${baseUrl}/api/admin/leads`,
          params: Object.keys(params).length > 0 ? params : undefined,
        };
      },
      transformResponse: (response: any) => {
        if (Array.isArray(response)) return response;
        if (Array.isArray(response?.data)) return response.data;
        return [];
      },
      providesTags: ["Leads"],
    }),
    getLeadById: build.query({
      query: ({ baseUrl, id }) => ({
        url: `${baseUrl}/api/admin/leads/${id}`,
      }),
      transformResponse: (response: any) => response?.data || response,
      providesTags: (_res, _err, { id }) => [{ type: "Leads", id }],
    }),
    getLeadsAnalytics: build.query({
      query: (arg) => {
        const baseUrl = typeof arg === "string" ? arg : arg?.baseUrl;
        const params: Record<string, string> = {};
        if (typeof arg === "object" && arg) {
          if (arg.collegeId) params.collegeId = arg.collegeId;
          if (arg.branch) params.branch = arg.branch;
          if (arg.assignedToUserId) params.assignedToUserId = arg.assignedToUserId;
          if (arg.dateFrom) params.dateFrom = arg.dateFrom;
          if (arg.dateTo) params.dateTo = arg.dateTo;
        }
        return {
          url: `${baseUrl}/api/admin/leads/analytics`,
          params: Object.keys(params).length > 0 ? params : undefined,
        };
      },
      transformResponse: (response: any) => response?.data || response,
      providesTags: ["LeadAnalytics", "Leads"],
    }),
    getLeadsMeta: build.query({
      query: (arg: any) => {
        const bUrl = typeof arg === "string" ? arg : arg?.baseUrl || "";
        return {
          url: `${bUrl}/api/admin/leads/meta`,
        };
      },
      transformResponse: (response: any) => response?.data || response,
      providesTags: ["LeadMeta", "Leads", "Colleges", "TeamMembers"],
    }),
    createLead: build.mutation({
      query: ({ baseUrl, data }) => ({
        url: `${baseUrl}/api/admin/leads`,
        method: "POST",
        body: data,
      }),
      invalidatesTags: ["Leads", "LeadAnalytics", "LeadMeta"],
    }),
    updateLead: build.mutation({
      query: ({ baseUrl, id, body, data }) => ({
        url: `${baseUrl}/api/admin/leads/${id}`,
        method: "PATCH",
        body: body || data,
      }),
      invalidatesTags: (_res, _err, { id }) => [{ type: "Leads", id }, "Leads", "LeadAnalytics", "MyWork"],
    }),
    deleteLead: build.mutation({
      query: ({ baseUrl, id }) => ({
        url: `${baseUrl}/api/admin/leads/${id}`,
        method: "DELETE",
      }),
      invalidatesTags: ["Leads", "LeadAnalytics"],
    }),
    bulkAssignLeads: build.mutation({
      query: ({ baseUrl, leadIds, assignedToUserId }) => ({
        url: `${baseUrl}/api/admin/leads/bulk-assign`,
        method: "POST",
        body: { leadIds, assignedToUserId },
      }),
      invalidatesTags: ["Leads", "LeadAnalytics"],
    }),
    bulkUpdateLeadStatus: build.mutation({
      query: ({ baseUrl, leadIds, status, quality }) => ({
        url: `${baseUrl}/api/admin/leads/bulk-status`,
        method: "POST",
        body: { leadIds, status, quality },
      }),
      invalidatesTags: ["Leads", "LeadAnalytics"],
    }),
    bulkImportLeads: build.mutation({
      query: ({ baseUrl, leads }) => ({
        url: `${baseUrl}/api/admin/leads/import`,
        method: "POST",
        body: { leads },
      }),
      invalidatesTags: ["Leads", "LeadAnalytics", "LeadMeta"],
    }),
    syncUsersToLeads: build.mutation({
      query: ({ baseUrl }: any) => ({
        url: `${baseUrl}/api/admin/leads/sync-users`,
        method: "POST",
      }),
      invalidatesTags: ["Leads", "LeadAnalytics", "LeadMeta"],
    }),
    logLeadCall: build.mutation({
      query: ({ baseUrl, leadId, body }) => ({
        url: `${baseUrl}/api/admin/leads/${leadId}/calls`,
        method: "POST",
        body,
      }),
      invalidatesTags: (_res, _err, { leadId }) => [{ type: "Leads", id: leadId }, "Leads", "LeadAnalytics", "MyWork"],
    }),
    getLeadCallLogs: build.query({
      query: ({ baseUrl, leadId }) => ({
        url: `${baseUrl}/api/admin/leads/${leadId}/calls`,
      }),
      providesTags: (_res, _err, { leadId }) => [{ type: "Leads", id: leadId }],
    }),
    // ==================== WORKSOLE: PROJECTS & HIERARCHY ====================
    getProjects: build.query({
      query: (arg) => {
        const baseUrl = typeof arg === "string" ? arg : arg?.baseUrl;
        const params: Record<string, string> = {};
        if (typeof arg === "object" && arg) {
          if (arg.departmentId) params.departmentId = arg.departmentId;
          if (arg.leadId) params.leadId = arg.leadId;
          if (arg.memberId && arg.memberId !== "ALL") params.memberId = arg.memberId;
          if (arg.status && arg.status !== "ALL") params.status = arg.status;
          if (arg.priority) params.priority = arg.priority;
          if (arg.search) params.search = arg.search;
          if (arg.hasBlockers) params.hasBlockers = "true";
          if (arg.hasReview) params.hasReview = "true";
          if (arg.includeHidden) params.includeHidden = "true";
          if (arg.onlyHidden) params.onlyHidden = "true";
        }
        return {
          url: `${baseUrl}/api/admin/projects`,
          params: Object.keys(params).length > 0 ? params : undefined,
        };
      },
      providesTags: ["Projects"],
    }),
    getProjectById: build.query({
      query: ({ baseUrl, id }) => ({
        url: `${baseUrl}/api/admin/projects/${id}`,
      }),
      providesTags: ["Projects"],
    }),
    getProjectHierarchy: build.query({
      query: ({ baseUrl, id, memberId }: { baseUrl: string; id: string; memberId?: string }) => ({
        url: `${baseUrl}/api/admin/projects/${id}/hierarchy`,
        params: memberId && memberId !== "ALL" ? { memberId } : undefined,
      }),
      providesTags: ["Projects", "SubProjects", "Tasks"],
    }),
    createProject: build.mutation({
      query: ({ baseUrl, body }) => ({
        url: `${baseUrl}/api/admin/projects`,
        method: "POST",
        body,
      }),
      invalidatesTags: ["Projects", "Departments"],
    }),
    updateProject: build.mutation({
      query: ({ baseUrl, id, body }) => ({
        url: `${baseUrl}/api/admin/projects/${id}`,
        method: "PUT",
        body,
      }),
      invalidatesTags: ["Projects", "Departments"],
    }),
    deleteProject: build.mutation({
      query: ({ baseUrl, id }) => ({
        url: `${baseUrl}/api/admin/projects/${id}`,
        method: "DELETE",
      }),
      invalidatesTags: ["Projects", "SubProjects", "Tasks"],
    }),
    getSubProjects: build.query({
      query: ({ baseUrl, projectId }) => ({
        url: `${baseUrl}/api/admin/projects/${projectId}/sub-projects`,
      }),
      providesTags: ["SubProjects"],
    }),
    createSubProject: build.mutation({
      query: ({ baseUrl, projectId, body }) => ({
        url: `${baseUrl}/api/admin/projects/${projectId}/sub-projects`,
        method: "POST",
        body,
      }),
      invalidatesTags: ["SubProjects", "Projects"],
    }),
    updateSubProject: build.mutation({
      query: ({ baseUrl, id, body }) => ({
        url: `${baseUrl}/api/admin/sub-projects/${id}`,
        method: "PUT",
        body,
      }),
      invalidatesTags: ["SubProjects", "Projects"],
    }),
    deleteSubProject: build.mutation({
      query: ({ baseUrl, id }) => ({
        url: `${baseUrl}/api/admin/sub-projects/${id}`,
        method: "DELETE",
      }),
      invalidatesTags: ["SubProjects", "Projects", "Tasks"],
    }),

    // ==================== TEAM & TASK MANAGEMENT ====================
    getTasks: build.query({
      query: ({ baseUrl, params }) => ({
        url: `${baseUrl}/api/admin/tasks`,
        params,
      }),
      providesTags: ["Tasks"],
    }),
    getTaskById: build.query({
      query: ({ baseUrl, id }) => ({
        url: `${baseUrl}/api/admin/tasks/${id}`,
      }),
      providesTags: ["Tasks"],
    }),
    createTask: build.mutation({
      query: ({ baseUrl, body }) => ({
        url: `${baseUrl}/api/admin/tasks`,
        method: "POST",
        body,
      }),
      invalidatesTags: ["Tasks", "LeaderRadar", "TeamMembers", "Projects", "SubProjects"],
    }),
    updateTask: build.mutation({
      query: ({ baseUrl, id, body }) => ({
        url: `${baseUrl}/api/admin/tasks/${id}`,
        method: "PATCH",
        body,
      }),
      invalidatesTags: ["Tasks", "LeaderRadar", "TeamMembers", "Projects", "SubProjects"],
    }),
    deleteTask: build.mutation({
      query: ({ baseUrl, id }) => ({
        url: `${baseUrl}/api/admin/tasks/${id}`,
        method: "DELETE",
      }),
      invalidatesTags: ["Tasks", "LeaderRadar", "TeamMembers", "Projects", "SubProjects"],
    }),
    toggleSubtask: build.mutation({
      query: ({ baseUrl, taskId, subtaskId, isCompleted, title }) => ({
        url: `${baseUrl}/api/admin/tasks/${taskId}/subtasks/${subtaskId}`,
        method: "PATCH",
        body: { isCompleted, title },
      }),
      invalidatesTags: ["Tasks", "Projects", "SubProjects"],
    }),
    addSubtask: build.mutation({
      query: ({ baseUrl, taskId, title }) => ({
        url: `${baseUrl}/api/admin/tasks/${taskId}/subtasks`,
        method: "POST",
        body: { title },
      }),
      invalidatesTags: ["Tasks", "Projects", "SubProjects"],
    }),
    deleteSubtask: build.mutation({
      query: ({ baseUrl, taskId, subtaskId }) => ({
        url: `${baseUrl}/api/admin/tasks/${taskId}/subtasks/${subtaskId}`,
        method: "DELETE",
      }),
      invalidatesTags: ["Tasks", "Projects", "SubProjects"],
    }),

    // ==================== HIERARCHY LEVEL SHIFTS & RE-PARENTING ====================
    upgradeSubtask: build.mutation({
      query: ({ baseUrl, taskId, subtaskId }) => ({
        url: `${baseUrl}/api/admin/hierarchy/upgrade-subtask`,
        method: "POST",
        body: { taskId, subtaskId },
      }),
      invalidatesTags: ["Tasks", "Projects", "SubProjects"],
    }),
    downgradeTask: build.mutation({
      query: ({ baseUrl, taskId, targetTaskId }) => ({
        url: `${baseUrl}/api/admin/hierarchy/downgrade-task`,
        method: "POST",
        body: { taskId, targetTaskId },
      }),
      invalidatesTags: ["Tasks", "Projects", "SubProjects"],
    }),
    upgradeTask: build.mutation({
      query: ({ baseUrl, taskId, targetProjectId }) => ({
        url: `${baseUrl}/api/admin/hierarchy/upgrade-task`,
        method: "POST",
        body: { taskId, targetProjectId },
      }),
      invalidatesTags: ["Tasks", "Projects", "SubProjects"],
    }),
    downgradeSubProject: build.mutation({
      query: ({ baseUrl, subProjectId, targetProjectId, targetSubProjectId }) => ({
        url: `${baseUrl}/api/admin/hierarchy/downgrade-subproject`,
        method: "POST",
        body: { subProjectId, targetProjectId, targetSubProjectId },
      }),
      invalidatesTags: ["Tasks", "Projects", "SubProjects"],
    }),
    upgradeSubProject: build.mutation({
      query: ({ baseUrl, subProjectId, code }) => ({
        url: `${baseUrl}/api/admin/hierarchy/upgrade-subproject`,
        method: "POST",
        body: { subProjectId, code },
      }),
      invalidatesTags: ["Tasks", "Projects", "SubProjects"],
    }),
    downgradeProject: build.mutation({
      query: ({ baseUrl, projectId, targetProjectId }) => ({
        url: `${baseUrl}/api/admin/hierarchy/downgrade-project`,
        method: "POST",
        body: { projectId, targetProjectId },
      }),
      invalidatesTags: ["Tasks", "Projects", "SubProjects"],
    }),
    moveHierarchyItem: build.mutation({
      query: ({ baseUrl, body }) => ({
        url: `${baseUrl}/api/admin/hierarchy/move-item`,
        method: "POST",
        body,
      }),
      invalidatesTags: ["Tasks", "Projects", "SubProjects"],
    }),
    submitTaskProof: build.mutation({
      query: ({ baseUrl, taskId, body }) => ({
        url: `${baseUrl}/api/admin/tasks/${taskId}/submit`,
        method: "POST",
        body,
      }),
      invalidatesTags: ["Tasks", "LeaderRadar", "TeamMembers"],
    }),
    flagTaskBlocked: build.mutation({
      query: ({ baseUrl, taskId, body }) => ({
        url: `${baseUrl}/api/admin/tasks/${taskId}/block`,
        method: "POST",
        body,
      }),
      invalidatesTags: ["Tasks", "LeaderRadar", "TeamMembers"],
    }),
    reviewTask: build.mutation({
      query: ({ baseUrl, taskId, body }) => ({
        url: `${baseUrl}/api/admin/tasks/${taskId}/review`,
        method: "POST",
        body,
      }),
      invalidatesTags: ["Tasks", "LeaderRadar", "TeamMembers"],
    }),
    addTaskComment: build.mutation({
      query: ({ baseUrl, taskId, body }) => ({
        url: `${baseUrl}/api/admin/tasks/${taskId}/comments`,
        method: "POST",
        body,
      }),
      invalidatesTags: ["Tasks"],
    }),
    getLeaderRadar: build.query({
      query: (baseUrl) => ({
        url: `${baseUrl}/api/admin/tasks/radar`,
      }),
      providesTags: ["LeaderRadar"],
    }),
    getMyWorkSummary: build.query({
      query: (arg) => {
        const baseUrl = typeof arg === "string" ? arg : arg?.baseUrl;
        const userId = typeof arg === "object" ? arg?.userId : undefined;
        return {
          url: `${baseUrl}/api/admin/my-work/summary`,
          params: userId ? { userId } : undefined,
        };
      },
      providesTags: (result, error, arg) => [
        "MyWork",
        "Tasks",
        "Leads",
        "DailyLogs",
        {
          type: "MyWork",
          id: typeof arg === "object" ? `${arg?.authUserId || "me"}_${arg?.userId || "self"}` : "me",
        },
      ],
    }),
    getTeamMembers: build.query({
      query: (arg: any) => {
        const baseUrl = typeof arg === "string" ? arg : arg?.baseUrl;
        const search = typeof arg === "object" ? arg?.search : undefined;
        return {
          url: `${baseUrl}/api/admin/team/members`,
          params: search ? { search } : undefined,
        };
      },
      providesTags: ["TeamMembers"],
    }),
    createTeamMember: build.mutation({
      query: ({ baseUrl, body }) => ({
        url: `${baseUrl}/api/admin/team/members`,
        method: "POST",
        body,
      }),
      invalidatesTags: ["TeamMembers", "LeaderRadar", "Departments"],
    }),
    updateTeamMember: build.mutation({
      query: ({ baseUrl, id, body }) => ({
        url: `${baseUrl}/api/admin/team/members/${id}`,
        method: "PATCH",
        body,
      }),
      invalidatesTags: ["TeamMembers", "LeaderRadar", "Departments", "MyWork"],
    }),
    updateTeamMemberPermissions: build.mutation({
      query: ({ baseUrl, id, permissions }: { baseUrl?: string; id: string; permissions: string[] }) => ({
        url: `${baseUrl}/api/admin/team/members/${id}/permissions`,
        method: "PATCH",
        body: { permissions },
      }),
      invalidatesTags: ["TeamMembers", "LeaderRadar", "Departments", "MyWork"],
    }),
    deleteTeamMember: build.mutation({
      query: ({ baseUrl, id }) => ({
        url: `${baseUrl}/api/admin/team/members/${id}`,
        method: "DELETE",
      }),
      invalidatesTags: ["TeamMembers", "LeaderRadar", "Departments"],
    }),
    getDepartments: build.query({
      query: (baseUrl) => ({
        url: `${baseUrl}/api/admin/team/departments`,
      }),
      providesTags: ["Departments"],
    }),
    createDepartment: build.mutation({
      query: ({ baseUrl, body }) => ({
        url: `${baseUrl}/api/admin/team/departments`,
        method: "POST",
        body,
      }),
      invalidatesTags: ["Departments"],
    }),
    updateDepartment: build.mutation({
      query: ({ baseUrl, id, body }) => ({
        url: `${baseUrl}/api/admin/team/departments/${id}`,
        method: "PATCH",
        body,
      }),
      invalidatesTags: ["Departments", "TeamMembers"],
    }),
    deleteDepartment: build.mutation({
      query: ({ baseUrl, id }) => ({
        url: `${baseUrl}/api/admin/team/departments/${id}`,
        method: "DELETE",
      }),
      invalidatesTags: ["Departments"],
    }),
    getTemplates: build.query({
      query: (arg: any) => {
        const baseUrl = typeof arg === "string" ? arg : arg?.baseUrl;
        const departmentId = typeof arg === "object" ? arg?.departmentId : undefined;
        return {
          url: `${baseUrl}/api/admin/templates`,
          params: departmentId ? { departmentId } : undefined,
        };
      },
      providesTags: ["Templates"],
    }),
    createTemplate: build.mutation({
      query: ({ baseUrl, body }) => ({
        url: `${baseUrl}/api/admin/templates`,
        method: "POST",
        body,
      }),
      invalidatesTags: ["Templates"],
    }),
    updateTemplate: build.mutation({
      query: ({ baseUrl, id, body }) => ({
        url: `${baseUrl}/api/admin/templates/${id}`,
        method: "PATCH",
        body,
      }),
      invalidatesTags: ["Templates"],
    }),
    deleteTemplate: build.mutation({
      query: ({ baseUrl, id }) => ({
        url: `${baseUrl}/api/admin/templates/${id}`,
        method: "DELETE",
      }),
      invalidatesTags: ["Templates"],
    }),
    getDailyLogs: build.query({
      query: ({ baseUrl, date, userId }) => ({
        url: `${baseUrl}/api/admin/daily-logs`,
        params: { date, userId },
      }),
      providesTags: ["DailyLogs"],
    }),
    submitDailyLog: build.mutation({
      query: ({ baseUrl, body }) => ({
        url: `${baseUrl}/api/admin/daily-logs`,
        method: "POST",
        body,
      }),
      invalidatesTags: ["DailyLogs"],
    }),
    getCompanyProgress: build.query({
      query: (baseUrl) => ({
        url: `${baseUrl}/api/admin/team/company-progress`,
      }),
      providesTags: ["TeamMembers", "Tasks", "DailyLogs", "LeaderRadar"],
    }),
    getMemberPerformance: build.query({
      query: ({ baseUrl, id }) => ({
        url: `${baseUrl}/api/admin/team/members/${id}/performance`,
      }),
      providesTags: (_res, _err, { id }) => [{ type: "TeamMembers", id }, "Tasks", "DailyLogs"],
    }),
    getTeamLeaderboard: build.query({
      query: (baseUrl) => ({
        url: `${baseUrl}/api/admin/team/leaderboard`,
      }),
      providesTags: ["TeamMembers", "Tasks", "DailyLogs"],
    }),
    getStandupSummary: build.query({
      query: ({ baseUrl, date }) => ({
        url: `${baseUrl}/api/admin/team/standup-summary`,
        params: date ? { date } : undefined,
      }),
      providesTags: ["DailyLogs", "TeamMembers"],
    }),
    nudgeTeamMember: build.mutation({
      query: ({ baseUrl, id, body }) => ({
        url: `${baseUrl}/api/admin/team/members/${id}/nudge`,
        method: "POST",
        body,
      }),
    }),
    // Forms & Question Builder
    getSurveys: build.query({
      query: (baseUrl) => `${baseUrl}/api/admin/forms`,
      providesTags: ["Surveys"],
    }),
    createForm: build.mutation({
      query: ({ baseUrl, body }) => ({
        url: `${baseUrl}/api/admin/forms`,
        method: "POST",
        body,
      }),
      invalidatesTags: ["Surveys"],
    }),
    deleteForm: build.mutation({
      query: ({ baseUrl, slug }) => ({
        url: `${baseUrl}/api/admin/forms/${slug}`,
        method: "DELETE",
      }),
      invalidatesTags: ["Surveys"],
    }),
    getSurveyDetail: build.query({
      query: ({ baseUrl, slug }) => `${baseUrl}/api/admin/forms/${slug}`,
      providesTags: (_res, _err, { slug }) => [{ type: "Surveys" as const, id: slug }],
    }),
    getSurveyResponses: build.query({
      query: ({ baseUrl, slug, params }) => {
        const q = new URLSearchParams();
        if (params?.collegeName) q.set("collegeName", params.collegeName);
        if (params?.stream) q.set("stream", params.stream);
        if (params?.yearOfStudy) q.set("yearOfStudy", params.yearOfStudy);
        if (params?.search) q.set("search", params.search);
        if (params?.limit) q.set("limit", String(params.limit));
        if (params?.offset) q.set("offset", String(params.offset));
        return `${baseUrl}/api/admin/forms/${slug}/responses?${q.toString()}`;
      },
      providesTags: (_res, _err, { slug }) => [{ type: "Surveys" as const, id: `${slug}-responses` }],
    }),
    getSurveyStats: build.query({
      query: ({ baseUrl, slug }) => `${baseUrl}/api/admin/forms/${slug}/stats`,
      providesTags: (_res, _err, { slug }) => [{ type: "Surveys" as const, id: `${slug}-stats` }],
    }),
    updateSurvey: build.mutation({
      query: ({ baseUrl, slug, body }) => ({
        url: `${baseUrl}/api/admin/forms/${slug}`,
        method: "PUT",
        body,
      }),
      invalidatesTags: ["Surveys"],
    }),
  }),
});

export const {
  // Forms Management
  useGetSurveysQuery,
  useCreateFormMutation,
  useDeleteFormMutation,
  useGetSurveyDetailQuery,
  useGetSurveyResponsesQuery,
  useGetSurveyStatsQuery,
  useUpdateSurveyMutation,
  // Students & Mentorship
  useGetStudentsQuery,
  useGetStudentDetailsQuery,
  useCreateStudentMutation,
  useUpdateStudentMutation,
  useDeleteStudentMutation,
  useDeactivateStudentMutation,
  useImpersonateUserMutation,
  useGetAdminMentorsQuery,
  useAssignMentorMutation,
  useUnassignMentorMutation,
  // Colleges
  useGetCollegesQuery,
  useGetCollegeAnalyticsQuery,
  useCreateCollegeMutation,
  useUpdateCollegeMutation,
  useDeleteCollegeMutation,
  // Branches
  useGetBranchesQuery,
  useCreateBranchMutation,
  useUpdateBranchMutation,
  useDeleteBranchMutation,
  // Categories
  useGetCategoriesQuery,
  useCreateCategoryMutation,
  useUpdateCategoryMutation,
  // Pathways
  useGetPathwaysQuery,
  useGetPathwayQuery,
  useCreatePathwayMutation,
  useUpdatePathwayMutation,
  useGetPathwayCoursesQuery,
  useAttachPathwayCategoryMutation,
  useDetachPathwayCategoryMutation,
  useAttachPathwayCollegeMutation,
  useDetachPathwayCollegeMutation,
  useAttachPathwayCourseMutation,
  useDetachPathwayCourseMutation,
  // Courses
  useGetCoursesQuery,
  useCreateCourseMutation,
  useUpdateCourseMutation,
  useDeleteCourseMutation,
  useSyncCanonicalCurriculumMutation,
  useGetCourseModulesQuery,
  useAttachCourseModuleMutation,
  useDetachCourseModuleMutation,
  // Modules
  useGetModulesQuery,
  useCreateModuleMutation,
  useUpdateModuleMutation,
  useGetModuleLessonsQuery,
  useAttachModuleLessonMutation,
  useDetachModuleLessonMutation,
  // Lessons
  useGetLessonsQuery,
  useCreateLessonMutation,
  useUpdateLessonMutation,
  // Enrollments
  useGetEnrollmentsQuery,
  useCreateEnrollmentMutation,
  useUpdateEnrollmentMutation,
  useManualGrantEnrollmentMutation,
  useUpdateEnrollmentPayLaterMutation,
  useRevokeEnrollmentMutation,
  // Payments & Financial Orders Suite
  useGetPaymentsQuery,
  useGetOrdersQuery,
  useGetOrderByIdQuery,
  useConfirmManualOrderMutation,
  useUpdateOrderStatusMutation,
  useDeleteOrderMutation,
  useReconcileOrdersMutation,
  useReconcileOrderMutation,
  // Dynamic Catalog Pricing
  useGetOfferingsPricingQuery,
  useCreateOfferingPricingMutation,
  useUpdateOfferingPricingMutation,
  useDeleteOfferingPricingMutation,
  useSyncCanonicalPricingMutation,
  // Discount Coupons
  useGetCouponsQuery,
  useCreateCouponMutation,
  useUpdateCouponMutation,
  useDeleteCouponMutation,
  // Presentations & Sessions
  useGetPresentationsQuery,
  useGetPresentationQuery,
  useCreatePresentationMutation,
  useUpdatePresentationMutation,
  useDeletePresentationMutation,
  useGetSessionsQuery,
  useGetSessionQuery,
  useLaunchSessionMutation,
  useUpdateSessionStatusMutation,
  useDeleteSessionMutation,
  useGetSessionLeadsQuery,
  useGetSessionAnalyticsQuery,
  useGetLeadDiversificationQuery,
  // Lead Management CRM
  useGetLeadsQuery,
  useGetLeadByIdQuery,
  useGetLeadsAnalyticsQuery,
  useGetLeadsMetaQuery,
  useCreateLeadMutation,
  useUpdateLeadMutation,
  useDeleteLeadMutation,
  useBulkAssignLeadsMutation,
  useBulkUpdateLeadStatusMutation,
  useBulkImportLeadsMutation,
  useSyncUsersToLeadsMutation,
  useLogLeadCallMutation,
  useGetLeadCallLogsQuery,
  // WorkSole Projects & Hierarchy
  useGetProjectsQuery,
  useGetProjectByIdQuery,
  useGetProjectHierarchyQuery,
  useCreateProjectMutation,
  useUpdateProjectMutation,
  useDeleteProjectMutation,
  useGetSubProjectsQuery,
  useCreateSubProjectMutation,
  useUpdateSubProjectMutation,
  useDeleteSubProjectMutation,
  // Team & Tasks
  useGetTasksQuery,
  useGetTaskByIdQuery,
  useCreateTaskMutation,
  useUpdateTaskMutation,
  useDeleteTaskMutation,
  useToggleSubtaskMutation,
  useAddSubtaskMutation,
  useDeleteSubtaskMutation,
  // Hierarchy Shifts & Re-parenting
  useUpgradeSubtaskMutation,
  useDowngradeTaskMutation,
  useUpgradeTaskMutation,
  useDowngradeSubProjectMutation,
  useUpgradeSubProjectMutation,
  useDowngradeProjectMutation,
  useMoveHierarchyItemMutation,
  useSubmitTaskProofMutation,
  useFlagTaskBlockedMutation,
  useReviewTaskMutation,
  useAddTaskCommentMutation,
  useGetLeaderRadarQuery,
  useGetMyWorkSummaryQuery,
  useGetTeamMembersQuery,
  useCreateTeamMemberMutation,
  useUpdateTeamMemberMutation,
  useUpdateTeamMemberPermissionsMutation,
  useDeleteTeamMemberMutation,
  useGetDepartmentsQuery,
  useCreateDepartmentMutation,
  useUpdateDepartmentMutation,
  useDeleteDepartmentMutation,
  useGetTemplatesQuery,
  useCreateTemplateMutation,
  useUpdateTemplateMutation,
  useDeleteTemplateMutation,
  useGetDailyLogsQuery,
  useSubmitDailyLogMutation,
  // Super Admin Executive Analytics
  useGetCompanyProgressQuery,
  useGetMemberPerformanceQuery,
  useGetTeamLeaderboardQuery,
  useGetStandupSummaryQuery,
  useNudgeTeamMemberMutation,
} = adminApi;

export const store = configureStore({
  reducer: {
    auth: authReducer,
    settings: settingsSlice.reducer,
    [adminApi.reducerPath]: adminApi.reducer,
  },
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware().concat(adminApi.middleware),
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;



