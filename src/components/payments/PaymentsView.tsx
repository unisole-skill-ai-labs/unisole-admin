import React, { useState } from "react";

function renderTimestampCell(paidAt?: string | null, createdAt?: string | null, isPaid = false) {
  const showPaid = Boolean(isPaid && paidAt);
  const raw = showPaid ? paidAt : createdAt || paidAt;
  if (!raw) return <span className="text-zinc-400 font-mono text-[11px]">—</span>;

  const dt = new Date(raw);
  if (Number.isNaN(dt.getTime())) return <span className="text-zinc-400 font-mono text-[11px]">—</span>;

  const dateStr = dt.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
  const timeStr = dt.toLocaleTimeString("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });

  const tooltipParts: string[] = [];
  if (createdAt) tooltipParts.push(`Created: ${new Date(createdAt).toLocaleString("en-IN")}`);
  if (paidAt) tooltipParts.push(`Paid: ${new Date(paidAt).toLocaleString("en-IN")}`);

  return (
    <div className="font-mono leading-tight whitespace-nowrap" title={tooltipParts.join("\n")}>
      <div className="flex items-center gap-1.5">
        <span className="text-[11px] font-semibold text-zinc-700 dark:text-zinc-200">{dateStr}</span>
        <span
          className={`text-[9px] font-bold uppercase px-1.5 py-0.5 rounded ${
            showPaid
              ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
              : "bg-zinc-100 dark:bg-zinc-800 text-zinc-500 dark:text-zinc-400"
          }`}
        >
          {showPaid ? "Paid" : "Created"}
        </span>
      </div>
      <div className="text-[10px] text-zinc-400 mt-0.5">{timeStr}</div>
    </div>
  );
}
import {
  useGetPaymentsQuery,
  useGetOrdersQuery,
  useGetOfferingsPricingQuery,
  useCreateOfferingPricingMutation,
  useUpdateOfferingPricingMutation,
  useDeleteOfferingPricingMutation,
  useSyncCanonicalPricingMutation,
  useGetCouponsQuery,
  useCreateCouponMutation,
  useUpdateCouponMutation,
  useDeleteCouponMutation,
  useConfirmManualOrderMutation,
  useUpdateOrderStatusMutation,
  useDeleteOrderMutation,
  useReconcileOrdersMutation,
  useReconcileOrderMutation,
  useManualGrantEnrollmentMutation,
  useGetStudentsQuery,
  useGetPathwaysQuery,
  useGetCoursesQuery,
} from "../../store";
import {
  CreditCard,
  Search,
  CheckCircle,
  Clock,
  AlertTriangle,
  RotateCcw,
  RefreshCw,
  TrendingUp,
  Tag,
  Percent,
  Plus,
  Edit2,
  Trash2,
  UserCheck,
  Eye,
  DollarSign,
  ShieldCheck,
  ShoppingBag,
  Gift,
  Calendar,
  X,
  Sparkles,
  BookOpen,
  Layers,
  Filter,
  BarChart3,
  ArrowUpRight,
  GraduationCap,
} from "lucide-react";
import Badge from "../ui/Badge";
import Button from "../ui/Button";
import CollegePricingTab from "./CollegePricingTab";
import Modal from "../ui/Modal";
import { CarbonSparkline } from "../ui/CarbonSparkline";
import PaymentsAnalyticsTab, { PaymentsAnalyticsData } from "./PaymentsAnalyticsTab";
import { formatPhone } from "../../utils/formatters";
import { CANONICAL_CATALOG as COURSES_CATALOG } from "../../constants/offerings";

interface PaymentsViewProps {
  baseUrl: string;
}

export default function PaymentsView({ baseUrl }: PaymentsViewProps) {
  const [activeTab, setActiveTab] = useState<"analytics" | "orders" | "pricing" | "college-pricing" | "coupons" | "gateway">("orders");
  const [analyticsSummary, setAnalyticsSummary] = useState<PaymentsAnalyticsData["summary"] | null>(null);
  const [activeProgramCount, setActiveProgramCount] = useState<number>(0);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("PAID");
  const [categoryFilter, setCategoryFilter] = useState<"ALL" | "INTERNSHIP" | "FULL_COURSE">("ALL");
  const [pricingSearch, setPricingSearch] = useState("");
  const [pricingTypeFilter, setPricingTypeFilter] = useState("ALL");

  // Queries
  const { data: ordersData, isLoading: isOrdersLoading, refetch: refetchOrders } = useGetOrdersQuery({
    baseUrl,
    search: search || undefined,
    limit: 200,
  });
  const { data: pricingData, isLoading: isPricingLoading, refetch: refetchPricing } = useGetOfferingsPricingQuery(baseUrl);
  const { data: couponsData, isLoading: isCouponsLoading, refetch: refetchCoupons } = useGetCouponsQuery(baseUrl);
  const { data: payments = [], isLoading: isPaymentsLoading, refetch: refetchPayments } = useGetPaymentsQuery(baseUrl);
  const { data: students = [] } = useGetStudentsQuery(baseUrl);
  const { data: pathways = [] } = useGetPathwaysQuery(baseUrl);
  const { data: courses = [] } = useGetCoursesQuery(baseUrl);

  // Mutations
  const [createPricing, { isLoading: isCreatingPricing }] = useCreateOfferingPricingMutation();
  const [updatePricing, { isLoading: isUpdatingPricing }] = useUpdateOfferingPricingMutation();
  const [deletePricing] = useDeleteOfferingPricingMutation();
  const [syncCanonicalPricing, { isLoading: isSyncingCanonical }] = useSyncCanonicalPricingMutation();

  const [createCoupon, { isLoading: isCreatingCoupon }] = useCreateCouponMutation();
  const [updateCoupon, { isLoading: isUpdatingCoupon }] = useUpdateCouponMutation();
  const [deleteCoupon] = useDeleteCouponMutation();

  const [confirmManualOrder, { isLoading: isConfirmingManual }] = useConfirmManualOrderMutation();
  const [updateOrderStatus, { isLoading: isUpdatingOrderStatus }] = useUpdateOrderStatusMutation();
  const [deleteOrder, { isLoading: isDeletingOrder }] = useDeleteOrderMutation();
  const [reconcileOrders, { isLoading: isReconciling }] = useReconcileOrdersMutation();
  const [reconcileOrder, { isLoading: isReconcilingOrder }] = useReconcileOrderMutation();
  const [manualGrantEnrollment, { isLoading: isGrantingEnrollment }] = useManualGrantEnrollmentMutation();

  // Modals state
  const [selectedOrder, setSelectedOrder] = useState<any>(null);
  const [isPricingModalOpen, setIsPricingModalOpen] = useState(false);
  const [editingPricing, setEditingPricing] = useState<any>(null);
  const [isCouponModalOpen, setIsCouponModalOpen] = useState(false);
  const [editingCoupon, setEditingCoupon] = useState<any>(null);
  const [isManualEnrollModalOpen, setIsManualEnrollModalOpen] = useState(false);

  // Form states for dynamic pricing
  const [pricingForm, setPricingForm] = useState({
    itemType: "WORKSHOP",
    itemId: "",
    title: "",
    description: "",
    priceRupees: "39",
    mrpRupees: "999",
    isActive: true,
    isPublic: true,
  });

  // Form states for coupons
  const [couponForm, setCouponForm] = useState({
    code: "",
    description: "",
    discountType: "PERCENTAGE",
    discountValue: "20",
    minOrderRupees: "0",
    maxDiscountRupees: "",
    maxUses: "",
    applicableScope: "ALL" as "ALL" | "SELECTED",
    applicableItemIds: [] as string[],
    validUntil: "",
    isActive: true,
  });

  // Form states for manual enrollment grant
  const [enrollForm, setEnrollForm] = useState({
    userId: "",
    itemType: "WORKSHOP",
    itemId: "AI_MASTERCLASS_2026",
    source: "ADMIN_MANUAL",
    reason: "",
  });

  const allOrders = ordersData?.items || [];
  const orders =
    statusFilter === "ALL"
      ? allOrders
      : allOrders.filter((o: any) => o.status === statusFilter);
  const pricingItems = pricingData?.items || [];
  const coupons = couponsData?.items || [];

  // Metrics calculation: Prioritize server-side DB aggregation & reconcile with gateway captured sums
  const serverMetrics = ordersData?.metrics;
  const rawOrdersRevenuePaise = allOrders
    .filter((o: any) => o.status === "PAID")
    .reduce((sum: number, o: any) => sum + (Number(o.totalPaise) || 0), 0);

  const totalGatewayRevenuePaise = payments
    .filter((p: any) => p.status === "SUCCESS")
    .reduce((sum: number, p: any) => sum + (Number(p.amountPaise) || 0), 0);
  const successfulPaymentsCount = payments.filter((p: any) => p.status === "SUCCESS").length;

  const totalRevenuePaise =
    serverMetrics?.totalRevenuePaise !== undefined
      ? Math.max(Number(serverMetrics.totalRevenuePaise), totalGatewayRevenuePaise)
      : Math.max(rawOrdersRevenuePaise, totalGatewayRevenuePaise);

  const paidOrdersCount =
    serverMetrics?.paidOrdersCount !== undefined
      ? Math.max(Number(serverMetrics.paidOrdersCount), successfulPaymentsCount)
      : Math.max(allOrders.filter((o: any) => o.status === "PAID").length, successfulPaymentsCount);

  const pendingOrdersCount =
    serverMetrics?.pendingOrdersCount !== undefined
      ? Number(serverMetrics.pendingOrdersCount)
      : allOrders.filter((o: any) => o.status === "PENDING").length;

  const handleSavePricing = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const pricePaise = Math.round(parseFloat(pricingForm.priceRupees || "0") * 100);
      const mrpPaise = Math.round(parseFloat(pricingForm.mrpRupees || "0") * 100);

      if (editingPricing) {
        await updatePricing({
          baseUrl,
          id: editingPricing.id,
          body: {
            title: pricingForm.title,
            description: pricingForm.description,
            pricePaise,
            mrpPaise,
            isActive: pricingForm.isActive,
            isPublic: pricingForm.isPublic,
          },
        }).unwrap();
      } else {
        await createPricing({
          baseUrl,
          body: {
            itemType: pricingForm.itemType,
            itemId: pricingForm.itemId.trim(),
            title: pricingForm.title.trim(),
            description: pricingForm.description,
            pricePaise,
            mrpPaise,
            isActive: pricingForm.isActive,
            isPublic: pricingForm.isPublic,
          },
        }).unwrap();
      }
      setIsPricingModalOpen(false);
      setEditingPricing(null);
      refetchPricing();
    } catch (err: any) {
      alert(err?.data?.message || err?.message || "Failed to save pricing item");
    }
  };

  const handleSyncCanonicalOfferings = async () => {
    try {
      const res = await syncCanonicalPricing(baseUrl).unwrap();
      refetchPricing();
      alert(res?.message || "Successfully synchronized all canonical SEO course offerings!");
    } catch (err: any) {
      alert(err?.data?.message || err?.message || "Failed to sync SEO courses");
    }
  };

  const handleOpenCreateCoupon = () => {
    setEditingCoupon(null);
    setCouponForm({
      code: "",
      description: "",
      discountType: "PERCENTAGE",
      discountValue: "20",
      minOrderRupees: "0",
      maxDiscountRupees: "",
      maxUses: "",
      applicableScope: "ALL",
      applicableItemIds: [],
      validUntil: "",
      isActive: true,
    });
    setIsCouponModalOpen(true);
  };

  const handleOpenEditCoupon = (c: any) => {
    const isFlat = c.discountType === "FLAT";
    const discountVal = isFlat ? String((Number(c.discountValue) || 0) / 100) : String(c.discountValue || "0");
    const minOrderRupees = String((Number(c.minOrderPaise) || 0) / 100);
    const maxDiscountRupees = c.maxDiscountPaise ? String(Number(c.maxDiscountPaise) / 100) : "";
    const appIds = Array.isArray(c.applicableItemIds) ? c.applicableItemIds : [];

    setEditingCoupon(c);
    setCouponForm({
      code: c.code || "",
      description: c.description || "",
      discountType: c.discountType || "PERCENTAGE",
      discountValue: discountVal,
      minOrderRupees,
      maxDiscountRupees,
      maxUses: c.maxUses !== null && c.maxUses !== undefined ? String(c.maxUses) : "",
      applicableScope: appIds.length > 0 ? "SELECTED" : "ALL",
      applicableItemIds: appIds,
      validUntil: c.validUntil ? c.validUntil.slice(0, 10) : "",
      isActive: c.isActive !== false,
    });
    setIsCouponModalOpen(true);
  };

  const handleSaveCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const discountVal = parseFloat(couponForm.discountValue || "0");
      const discountValue = couponForm.discountType === "FLAT" ? Math.round(discountVal * 100) : Math.round(discountVal);
      const minOrderPaise = Math.round(parseFloat(couponForm.minOrderRupees || "0") * 100);
      const maxDiscountPaise = couponForm.maxDiscountRupees ? Math.round(parseFloat(couponForm.maxDiscountRupees) * 100) : null;
      const maxUses = couponForm.maxUses ? parseInt(couponForm.maxUses, 10) : null;
      const applicableItemIds = couponForm.applicableScope === "SELECTED" ? couponForm.applicableItemIds : [];

      const body = {
        code: couponForm.code.trim().toUpperCase(),
        description: couponForm.description,
        discountType: couponForm.discountType,
        discountValue,
        minOrderPaise,
        maxDiscountPaise,
        maxUses,
        applicableItemIds,
        validUntil: couponForm.validUntil ? new Date(couponForm.validUntil).toISOString() : undefined,
        isActive: couponForm.isActive,
      };

      if (editingCoupon) {
        await updateCoupon({
          baseUrl,
          id: editingCoupon.id,
          body,
        }).unwrap();
      } else {
        await createCoupon({
          baseUrl,
          body,
        }).unwrap();
      }

      setIsCouponModalOpen(false);
      setEditingCoupon(null);
      refetchCoupons();
    } catch (err: any) {
      alert(err?.data?.message || err?.message || "Failed to save coupon");
    }
  };

  const handleReconcileOrder = async (order: any) => {
    try {
      const res: any = await reconcileOrder({ baseUrl, id: order.id }).unwrap();
      if (res?.reconciled) {
        alert(`Payment captured on Razorpay! Order ${order.orderNumber || order.id} is now PAID and enrollment granted.`);
        refetchOrders();
      } else if (res?.alreadyPaid) {
        alert(`Order ${order.orderNumber || order.id} is already marked PAID.`);
        refetchOrders();
      } else {
        alert(`No captured Razorpay payment found yet for ${order.orderNumber || order.id}.`);
      }
    } catch (err: any) {
      alert(err?.data?.message || err?.message || "Failed to check Razorpay status.");
    }
  };

  const handleToggleOrderStatus = async (order: any, targetStatus: "PAID" | "PENDING") => {
    if (targetStatus === "PAID") {
      const reason = prompt(
        `Enter confirmation note for marking order ${order.orderNumber || order.id} as PAID (e.g. Received via Cash / Direct UPI):`,
        "Offline payment confirmed by Admin"
      );
      if (reason === null) return;

      try {
        await updateOrderStatus({ baseUrl, id: order.id, status: "PAID", notes: reason }).unwrap();
        alert("Order marked as PAID and student access granted successfully!");
        if (selectedOrder && selectedOrder.id === order.id) {
          setSelectedOrder((prev: any) => (prev ? { ...prev, status: "PAID" } : null));
        }
        refetchOrders();
      } catch (err: any) {
        alert(err?.data?.message || err?.message || "Failed to mark order as PAID");
      }
    } else {
      const confirmRevoke = window.confirm(
        `Are you sure you want to revert order ${order.orderNumber || order.id} to PENDING?\n\n` +
        `⚠️ WARNING: This will immediately REVOKE student access and remove the confirmed payment mark from their profile.`
      );
      if (!confirmRevoke) return;

      const reason = prompt(
        "Enter reason for reverting to PENDING (optional):",
        "Admin manual status revert"
      );
      if (reason === null) return;

      try {
        await updateOrderStatus({ baseUrl, id: order.id, status: "PENDING", notes: reason }).unwrap();
        alert("Order reverted to PENDING and student access revoked successfully!");
        if (selectedOrder && selectedOrder.id === order.id) {
          setSelectedOrder((prev: any) => (prev ? { ...prev, status: "PENDING" } : null));
        }
        refetchOrders();
      } catch (err: any) {
        alert(err?.data?.message || err?.message || "Failed to revert order to PENDING");
      }
    }
  };

  const handleDeleteOrder = async (order: any) => {
    const amountRupees = ((Number(order.totalPaise) || 0) / 100).toLocaleString("en-IN");
    const confirmDelete = window.confirm(
      `Are you sure you want to permanently DELETE order ${order.orderNumber || order.id}?\n\n` +
      `⚠️ This will permanently remove the order, revoke related enrollments, and subtract ₹${amountRupees} from total revenue.\n\n` +
      `This action CANNOT be undone.`
    );
    if (!confirmDelete) return;

    try {
      await deleteOrder({ baseUrl, id: order.id }).unwrap();
      alert(`Order ${order.orderNumber || order.id} has been permanently deleted.`);
      if (selectedOrder && selectedOrder.id === order.id) {
        setSelectedOrder(null);
      }
      refetchOrders();
    } catch (err: any) {
      alert(err?.data?.message || err?.message || "Failed to delete order");
    }
  };

  const handleManualConfirmOrder = async (orderId: string) => {
    const targetOrder = orders.find((o: any) => o.id === orderId) || { id: orderId };
    await handleToggleOrderStatus(targetOrder, "PAID");
  };

  const handleManualGrantEnrollment = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await manualGrantEnrollment({
        baseUrl,
        body: {
          userId: enrollForm.userId,
          itemType: enrollForm.itemType,
          itemId: enrollForm.itemId,
          source: enrollForm.source,
          notes: enrollForm.reason,
        },
      }).unwrap();

      alert("Enrollment granted successfully to student!");
      setIsManualEnrollModalOpen(false);
    } catch (err: any) {
      alert(err?.data?.message || err?.message || "Failed to grant enrollment");
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black text-zinc-900 dark:text-zinc-100 tracking-tight flex items-center gap-2.5">
            <ShoppingBag className="w-7 h-7 text-indigo-600 dark:text-indigo-400" />
            Centralized Commercial & Pricing Suite
          </h1>
          <p className="text-xs text-zinc-500 dark:text-zinc-400 font-medium mt-1">
            Dynamic catalog pricing, discount promo codes, multi-item commercial orders, and manual student enrollments
          </p>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          <Button
            variant="secondary"
            size="sm"
            onClick={() => setIsManualEnrollModalOpen(true)}
            icon={UserCheck}
          >
            Grant Enrollment
          </Button>

          {activeTab === "pricing" && (
            <>
              <Button
                variant="secondary"
                size="sm"
                onClick={handleSyncCanonicalOfferings}
                disabled={isSyncingCanonical}
                icon={Sparkles}
              >
                {isSyncingCanonical ? "Syncing Catalog..." : "Sync SEO Course Catalog"}
              </Button>

              <Button
                variant="primary"
                size="sm"
                onClick={() => {
                  setEditingPricing(null);
                  setPricingForm({
                    itemType: "PATHWAY",
                    itemId: "",
                    title: "",
                    description: "",
                    priceRupees: "2999",
                    mrpRupees: "9999",
                    isActive: true,
                    isPublic: true,
                  });
                  setIsPricingModalOpen(true);
                }}
                icon={Plus}
              >
                Add Price Offering
              </Button>
            </>
          )}

          {activeTab === "coupons" && (
            <Button
              variant="primary"
              size="sm"
              onClick={() => setIsCouponModalOpen(true)}
              icon={Plus}
            >
              Create Coupon
            </Button>
          )}

          <Button
            variant="secondary"
            size="sm"
            disabled={isReconciling}
            onClick={async () => {
              try {
                await reconcileOrders(baseUrl).unwrap();
              } catch (_) {}
              refetchOrders();
              refetchPricing();
              refetchCoupons();
              refetchPayments();
            }}
            icon={RefreshCw}
          >
            {isReconciling ? "Reconciling..." : "Refresh & Reconcile"}
          </Button>
        </div>
      </div>

      {/* Monochrome Carbon Bento KPI Row (matching Operations Overview) */}
      <div className="grid grid-cols-1 lg:grid-cols-6 gap-4">
        {/* Solid Obsidian Carbon Revenue Hero */}
        <div className="lg:col-span-2 group relative overflow-hidden rounded-2xl bg-[#09090B] text-white border border-zinc-800 p-6 flex flex-col justify-between min-h-[164px]">
          <div
            className="pointer-events-none absolute -right-12 -top-12 h-40 w-40 rounded-full opacity-[0.12] blur-2xl"
            style={{ background: "radial-gradient(circle, #ffffff 0%, transparent 70%)" }}
          />
          <div className="relative z-10 flex items-center justify-between">
            <span className="inline-flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-zinc-400">
              <CreditCard className="w-3.5 h-3.5" />
              Revenue Ledger
            </span>
            <ArrowUpRight className="w-4 h-4 text-zinc-500" />
          </div>
          <div className="relative z-10 flex items-end justify-between gap-4 pt-6">
            <div>
              <div className="text-3xl sm:text-4xl font-bold tracking-tight tabular-nums">
                ₹{(totalRevenuePaise / 100).toLocaleString("en-IN")}
              </div>
              <div className="text-xs text-zinc-400 mt-1 tabular-nums">
                {paidOrdersCount} settled transactions
                {totalGatewayRevenuePaise > 0
                  ? ` · ₹${(totalGatewayRevenuePaise / 100).toLocaleString("en-IN")} gateway`
                  : ""}
              </div>
            </div>
            <div className="w-24 h-10 shrink-0">
              <CarbonSparkline data={[14, 22, 20, 29, 36, 42, 48, Math.max(48, paidOrdersCount)]} stroke="#ffffff" />
            </div>
          </div>
        </div>

        {/* 2x2 Carbon KPI Cards */}
        <div className="lg:col-span-4 grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div
            onClick={() => setActiveTab("analytics")}
            className="rounded-2xl bg-white dark:bg-[#111113] border border-zinc-200 dark:border-zinc-800 hover:border-zinc-400 dark:hover:border-zinc-600 p-5 flex flex-col justify-between cursor-pointer transition-colors"
          >
            <span className="inline-flex items-center gap-2 text-xs font-medium text-zinc-500 dark:text-zinc-400">
              <CheckCircle className="w-3.5 h-3.5" /> Paid Orders
            </span>
            <div className="flex items-end justify-between gap-3 pt-4">
              <span className="text-2xl sm:text-3xl font-bold text-zinc-950 dark:text-zinc-50 tracking-tight tabular-nums">
                {paidOrdersCount.toLocaleString("en-IN")}
              </span>
              <div className="w-20 h-8 shrink-0">
                <CarbonSparkline data={[8, 12, 16, 20, 25, 31, 38, Math.max(38, paidOrdersCount)]} />
              </div>
            </div>
          </div>

          <div
            onClick={() => setActiveTab("analytics")}
            className="rounded-2xl bg-white dark:bg-[#111113] border border-zinc-200 dark:border-zinc-800 hover:border-zinc-400 dark:hover:border-zinc-600 p-5 flex flex-col justify-between cursor-pointer transition-colors"
          >
            <span className="inline-flex items-center gap-2 text-xs font-medium text-zinc-500 dark:text-zinc-400">
              <Clock className="w-3.5 h-3.5" /> Unpaid / Pending
            </span>
            <div className="flex items-end justify-between gap-3 pt-4">
              <span className="text-2xl sm:text-3xl font-bold text-zinc-950 dark:text-zinc-50 tracking-tight tabular-nums">
                {analyticsSummary
                  ? analyticsSummary.unpaidStudentsCount.toLocaleString("en-IN")
                  : orders.filter((o: any) => o.status === "PENDING").length.toLocaleString("en-IN")}
              </span>
              <div className="w-20 h-8 shrink-0">
                <CarbonSparkline data={[22, 20, 19, 18, 16, 15, 14, 12]} />
              </div>
            </div>
          </div>

          <div
            onClick={() => setActiveTab("analytics")}
            className="rounded-2xl bg-white dark:bg-[#111113] border border-zinc-200 dark:border-zinc-800 hover:border-zinc-400 dark:hover:border-zinc-600 p-5 flex flex-col justify-between cursor-pointer transition-colors"
          >
            <span className="inline-flex items-center gap-2 text-xs font-medium text-zinc-500 dark:text-zinc-400">
              <GraduationCap className="w-3.5 h-3.5" /> Active Programs
            </span>
            <div className="flex items-end justify-between gap-3 pt-4">
              <span className="text-2xl sm:text-3xl font-bold text-zinc-950 dark:text-zinc-50 tracking-tight tabular-nums">
                {activeProgramCount || pricingItems.length}
                <span className="text-sm font-normal text-zinc-500 ml-1">
                  {activeProgramCount ? "programs" : "items"}
                </span>
              </span>
              <div className="w-20 h-8 shrink-0">
                <CarbonSparkline data={[4, 5, 6, 7, 8, 9, 10, Math.max(10, activeProgramCount || 10)]} />
              </div>
            </div>
          </div>

          <div
            onClick={() => setActiveTab("coupons")}
            className="rounded-2xl bg-white dark:bg-[#111113] border border-zinc-200 dark:border-zinc-800 hover:border-zinc-400 dark:hover:border-zinc-600 p-5 flex flex-col justify-between cursor-pointer transition-colors"
          >
            <span className="inline-flex items-center gap-2 text-xs font-medium text-zinc-500 dark:text-zinc-400">
              <Percent className="w-3.5 h-3.5" /> Active Promo Coupons
            </span>
            <div className="flex items-end justify-between gap-3 pt-4">
              <span className="text-2xl sm:text-3xl font-bold text-zinc-950 dark:text-zinc-50 tracking-tight tabular-nums">
                {coupons.filter((c: any) => c.isActive).length}
                <span className="text-sm font-normal text-zinc-500 ml-1">
                  / {coupons.length}
                </span>
              </span>
              <div className="w-20 h-8 shrink-0">
                <CarbonSparkline data={[2, 3, 3, 4, 4, 5, 5, Math.max(5, coupons.filter((c: any) => c.isActive).length)]} />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex items-center gap-1.5 border-b border-zinc-200 dark:border-zinc-800 pb-2.5 overflow-x-auto">
        <button
          onClick={() => setActiveTab("orders")}
          className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors flex items-center gap-2 cursor-pointer whitespace-nowrap ${
            activeTab === "orders"
              ? "bg-zinc-950 text-white dark:bg-zinc-100 dark:text-zinc-950"
              : "text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800/70"
          }`}
        >
          <ShoppingBag className="w-3.5 h-3.5" />
          Commercial Orders ({orders.length})
        </button>

        <button
          onClick={() => setActiveTab("analytics")}
          className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors flex items-center gap-2 cursor-pointer whitespace-nowrap ${
            activeTab === "analytics"
              ? "bg-zinc-950 text-white dark:bg-zinc-100 dark:text-zinc-950"
              : "text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800/70"
          }`}
        >
          <BarChart3 className="w-3.5 h-3.5" />
          Analytics (Paid vs Unpaid)
        </button>

        <button
          onClick={() => setActiveTab("pricing")}
          className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors flex items-center gap-2 cursor-pointer whitespace-nowrap ${
            activeTab === "pricing"
              ? "bg-zinc-950 text-white dark:bg-zinc-100 dark:text-zinc-950"
              : "text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800/70"
          }`}
        >
          <DollarSign className="w-3.5 h-3.5" />
          Catalog Pricing ({pricingItems.length})
        </button>

        <button
          onClick={() => setActiveTab("coupons")}
          className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors flex items-center gap-2 cursor-pointer whitespace-nowrap ${
            activeTab === "coupons"
              ? "bg-zinc-950 text-white dark:bg-zinc-100 dark:text-zinc-950"
              : "text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800/70"
          }`}
        >
          <Percent className="w-3.5 h-3.5" />
          Coupons ({coupons.length})
        </button>

        <button
          onClick={() => setActiveTab("college-pricing")}
          className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors flex items-center gap-2 cursor-pointer whitespace-nowrap ${
            activeTab === "college-pricing"
              ? "bg-zinc-950 text-white dark:bg-zinc-100 dark:text-zinc-950"
              : "text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800/70"
          }`}
        >
          <GraduationCap className="w-3.5 h-3.5" />
          College Pricing
        </button>

        <button
          onClick={() => setActiveTab("gateway")}
          className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors flex items-center gap-2 cursor-pointer whitespace-nowrap ${
            activeTab === "gateway"
              ? "bg-zinc-950 text-white dark:bg-zinc-100 dark:text-zinc-950"
              : "text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800/70"
          }`}
        >
          <CreditCard className="w-3.5 h-3.5" />
          Gateway Logs ({payments.length})
        </button>
      </div>

      {activeTab === "college-pricing" && (
        <CollegePricingTab baseUrl={baseUrl} pricingItems={pricingItems} />
      )}

      {/* ============================================================ */}
      {/* TAB 0: CENTRALIZED ANALYTICS (PAID VS UNPAID) */}
      {/* ============================================================ */}
      {activeTab === "analytics" && (
        <PaymentsAnalyticsTab
          baseUrl={baseUrl}
          onSummaryLoaded={(summary, progCount) => {
            setAnalyticsSummary(summary);
            setActiveProgramCount(progCount);
          }}
        />
      )}

      {/* ============================================================ */}
      {/* TAB 1: COMMERCIAL ORDERS */}
      {/* ============================================================ */}
      {activeTab === "orders" && (
        <div className="space-y-4">
          {/* Toolbar */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 p-3 bg-white dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-800 rounded-2xl shadow-xs">
            <div className="relative w-full sm:max-w-md">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-400" />
              <input
                type="text"
                placeholder="Search by Order #, Customer Name, Email, Phone..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-10 pr-4 py-2 bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl text-xs sm:text-sm text-zinc-900 dark:text-zinc-100 placeholder-zinc-400 focus:outline-hidden"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
              <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-zinc-100 dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-800">
                {([
                  { id: "ALL", label: "All" },
                  { id: "INTERNSHIP", label: "Internships" },
                  { id: "FULL_COURSE", label: "Full Courses" },
                ] as const).map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setCategoryFilter(cat.id)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer ${
                      categoryFilter === cat.id
                        ? "bg-zinc-950 text-white dark:bg-zinc-100 dark:text-zinc-950"
                        : "text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-zinc-100"
                    }`}
                  >
                    {cat.label}
                  </button>
                ))}
              </div>

              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="w-full sm:w-auto px-3.5 py-2 bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl text-xs font-semibold text-zinc-700 dark:text-zinc-300 focus:outline-hidden"
              >
                <option value="ALL">All Order Statuses</option>
                <option value="PAID">PAID</option>
                <option value="PENDING">PENDING</option>
                <option value="FAILED">FAILED</option>
                <option value="CANCELLED">CANCELLED</option>
                <option value="REFUNDED">REFUNDED</option>
              </select>
            </div>
          </div>

          {/* Orders Table */}
          <div className="bg-white dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-800 rounded-3xl overflow-hidden shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-zinc-100 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-950/50 text-zinc-400 font-mono">
                    <th className="py-3 px-4 font-semibold">Order Number</th>
                    <th className="py-3 px-4 font-semibold">Customer / Learner</th>
                    <th className="py-3 px-4 font-semibold">Purchased Items</th>
                    <th className="py-3 px-4 font-semibold">Total / Discount</th>
                    <th className="py-3 px-4 font-semibold">Status</th>
                    <th className="py-3 px-4 font-semibold">Date & Time</th>
                    <th className="py-3 px-4 font-semibold text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800/60">
                  {isOrdersLoading ? (
                    <tr><td colSpan={7} className="py-8 text-center text-zinc-400">Loading orders...</td></tr>
                  ) : orders.length === 0 ? (
                    <tr><td colSpan={7} className="py-8 text-center text-zinc-400">No commercial orders found.</td></tr>
                  ) : (
                    orders
                      .filter((o: any) => {
                        if (categoryFilter === "ALL") return true;
                        const hasInt = (o.items || []).some((it: any) => String(it.itemId || "").startsWith("pwy_int_"));
                        return categoryFilter === "INTERNSHIP" ? hasInt : !hasInt;
                      })
                      .map((o: any) => {
                      const amountRupees = (Number(o.totalPaise) || 0) / 100;
                      const discountRupees = (Number(o.discountPaise) || 0) / 100;
                      return (
                        <tr key={o.id} className="hover:bg-zinc-50/50 dark:hover:bg-zinc-800/40">
                          <td className="py-3.5 px-4 font-mono font-bold text-xs text-zinc-900 dark:text-zinc-100">
                            {o.orderNumber || o.id}
                            {o.razorpayOrderId && (
                              <div className="text-zinc-400 font-normal text-[10px]">Rzp: {o.razorpayOrderId}</div>
                            )}
                          </td>
                          <td className="py-3.5 px-4">
                            <div className="font-extrabold text-sm text-zinc-900 dark:text-zinc-100">
                              {o.customerName || "Learner"}
                            </div>
                            <div className="text-zinc-400 font-mono text-[11px]">
                              {o.customerPhone ? formatPhone(o.customerPhone) : o.customerEmail || o.userId}
                            </div>
                          </td>
                          <td className="py-3.5 px-4">
                            {o.items && o.items.length > 0 ? (
                              <div className="space-y-1">
                                {o.items.map((it: any) => {
                                  const isInternship = String(it.itemId || "").startsWith("pwy_int_");
                                  return (
                                    <div key={it.id} className="font-medium text-zinc-800 dark:text-zinc-200 leading-snug flex items-center gap-1.5 flex-wrap">
                                      <span>{it.itemTitle || it.itemId}</span>
                                      <span className="text-[9px] font-mono uppercase tracking-wider px-1.5 py-0.5 rounded bg-zinc-100 dark:bg-zinc-800 text-zinc-500 dark:text-zinc-400">
                                        {isInternship ? "Internship" : "Full Course"}
                                      </span>
                                    </div>
                                  );
                                })}
                              </div>
                            ) : (
                              <span className="text-zinc-400 italic">No line items</span>
                            )}
                          </td>
                          <td className="py-3.5 px-4">
                            <div className="font-black text-sm text-zinc-900 dark:text-zinc-100 font-mono">
                              ₹{amountRupees.toLocaleString("en-IN")}
                            </div>
                            {discountRupees > 0 && (
                              <div className="text-emerald-600 dark:text-emerald-400 font-mono text-[11px]">
                                Saved ₹{discountRupees} ({o.couponCode || "Coupon"})
                              </div>
                            )}
                          </td>
                          <td className="py-3.5 px-4">
                            <Badge
                              variant={
                                o.status === "PAID"
                                  ? "emerald"
                                  : o.status === "FAILED" || o.status === "CANCELLED"
                                  ? "rose"
                                  : "amber"
                              }
                              size="sm"
                            >
                              {o.status}
                            </Badge>
                          </td>
                          <td className="py-3.5 px-4">
                            {renderTimestampCell(o.paidAt, o.createdAt, o.status === "PAID")}
                          </td>
                          <td className="py-3.5 px-4 text-right">
                            <div className="flex items-center justify-end gap-1.5">
                              <button
                                onClick={() => setSelectedOrder(o)}
                                className="p-1.5 text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-lg transition-colors"
                                title="View Details"
                              >
                                <Eye className="w-4 h-4" />
                              </button>
                              {o.status !== "PAID" && (
                                <>
                                  {o.razorpayOrderId && (
                                    <button
                                      onClick={() => handleReconcileOrder(o)}
                                      disabled={isReconcilingOrder}
                                      className="inline-flex items-center gap-1 px-2.5 py-1 bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400 border border-indigo-200 dark:border-indigo-800/60 rounded-lg text-xs font-bold hover:bg-indigo-100 dark:hover:bg-indigo-900/40 transition-colors"
                                      title="Verify payment status directly from Razorpay"
                                    >
                                      <RefreshCw className={`w-3 h-3 ${isReconcilingOrder ? "animate-spin" : ""}`} />
                                      Check Razorpay
                                    </button>
                                  )}
                                  <button
                                    onClick={() => handleToggleOrderStatus(o, "PAID")}
                                    disabled={isUpdatingOrderStatus}
                                    className="inline-flex items-center gap-1 px-2.5 py-1 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800/60 rounded-lg text-xs font-bold hover:bg-emerald-100 dark:hover:bg-emerald-900/40 transition-colors"
                                    title="Approve / Mark Paid (Grant Student Access)"
                                  >
                                    <CheckCircle className="w-3 h-3" />
                                    Mark Paid
                                  </button>
                                </>
                              )}
                              <button
                                onClick={() => handleDeleteOrder(o)}
                                disabled={isDeletingOrder}
                                className="p-1.5 text-zinc-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/50 rounded-lg transition-colors"
                                title="Delete order permanently (recalculates revenue)"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ============================================================ */}
      {/* TAB 2: DYNAMIC PRICING CATALOG */}
      {/* ============================================================ */}
      {activeTab === "pricing" && (() => {
        const filteredPricingItems = pricingItems.filter((p: any) => {
          const matchesSearch =
            !pricingSearch ||
            p.title?.toLowerCase().includes(pricingSearch.toLowerCase()) ||
            p.itemId?.toLowerCase().includes(pricingSearch.toLowerCase()) ||
            p.description?.toLowerCase().includes(pricingSearch.toLowerCase());
          const matchesType = pricingTypeFilter === "ALL" || p.itemType === pricingTypeFilter;
          return matchesSearch && matchesType;
        });

        return (
          <div className="space-y-4">
            {/* Toolbar / Search & Filter */}
            <div className="flex flex-col sm:flex-row items-center justify-between gap-3 p-3 bg-white dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-800 rounded-2xl shadow-xs">
              <div className="relative w-full sm:max-w-md">
                <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-400" />
                <input
                  type="text"
                  placeholder="Search offerings by Course Title, ID, or Keywords..."
                  value={pricingSearch}
                  onChange={(e) => setPricingSearch(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl text-xs sm:text-sm text-zinc-900 dark:text-zinc-100 placeholder-zinc-400 focus:outline-hidden"
                />
              </div>

              <div className="flex items-center gap-1.5 overflow-x-auto w-full sm:w-auto pb-1 sm:pb-0">
                {["ALL", "PATHWAY", "WORKSHOP", "COURSE", "PROGRAM"].map((type) => (
                  <button
                    key={type}
                    onClick={() => setPricingTypeFilter(type)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap ${
                      pricingTypeFilter === type
                        ? "bg-indigo-600 text-white shadow-xs"
                        : "bg-zinc-100 dark:bg-zinc-800/80 text-zinc-600 dark:text-zinc-400 hover:bg-zinc-200 dark:hover:bg-zinc-700"
                    }`}
                  >
                    {type === "ALL" ? `All Types (${pricingItems.length})` : type}
                  </button>
                ))}
              </div>
            </div>

            <div className="bg-white dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-800 rounded-3xl overflow-hidden shadow-xs">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-zinc-100 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-950/50 text-zinc-400 font-mono">
                      <th className="py-3 px-4 font-semibold">Offering Type</th>
                      <th className="py-3 px-4 font-semibold">Item ID / Code</th>
                      <th className="py-3 px-4 font-semibold">Offering & Course Name</th>
                      <th className="py-3 px-4 font-semibold">Live Price (INR)</th>
                      <th className="py-3 px-4 font-semibold">MRP (INR)</th>
                      <th className="py-3 px-4 font-semibold">Status</th>
                      <th className="py-3 px-4 font-semibold text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800/60">
                    {isPricingLoading ? (
                      <tr><td colSpan={7} className="py-8 text-center text-zinc-400">Loading catalog offerings...</td></tr>
                    ) : filteredPricingItems.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="py-10 text-center text-zinc-400">
                          <p className="font-semibold text-sm">No course offerings found matching your filter.</p>
                          <p className="text-xs text-zinc-500 mt-1">Click "Sync SEO Course Catalog" in header to auto-populate all SEO tracks!</p>
                        </td>
                      </tr>
                    ) : (
                      filteredPricingItems.map((p: any) => {
                        const priceRupees = (Number(p.pricePaise) || 0) / 100;
                        const mrpRupees = (Number(p.mrpPaise) || 0) / 100;
                        const discountPct = mrpRupees > 0 ? Math.round(((mrpRupees - priceRupees) / mrpRupees) * 100) : 0;

                        return (
                          <tr key={p.id} className="hover:bg-zinc-50/50 dark:hover:bg-zinc-800/40 transition-colors">
                            <td className="py-3.5 px-4 font-mono font-bold">
                              <span className={`px-2 py-0.5 rounded-md text-[10px] font-mono font-black tracking-wider ${
                                p.itemType === "PATHWAY"
                                  ? "bg-indigo-100 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-400"
                                  : p.itemType === "WORKSHOP"
                                  ? "bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-400"
                                  : "bg-purple-100 text-purple-700 dark:bg-purple-950/60 dark:text-purple-400"
                              }`}>
                                {p.itemType}
                              </span>
                            </td>
                            <td className="py-3.5 px-4 font-mono font-bold text-xs text-zinc-900 dark:text-zinc-100">
                              <span className="bg-zinc-100 dark:bg-zinc-800 px-2 py-0.5 rounded-md text-[11px]">
                                {p.itemId}
                              </span>
                            </td>
                            <td className="py-3.5 px-4">
                              <div className="font-extrabold text-sm text-zinc-900 dark:text-zinc-100">
                                {p.title}
                              </div>
                              {p.description && (
                                <div className="text-zinc-400 font-normal text-xs line-clamp-1 mt-0.5">
                                  {p.description}
                                </div>
                              )}
                              {p.metadata?.groupTitle && (
                                <div className="text-[10px] font-mono text-indigo-500 font-semibold mt-0.5">
                                  {p.metadata.groupTitle} {p.metadata.duration ? `• ${p.metadata.duration}` : ""}
                                </div>
                              )}
                            </td>
                            <td className="py-3.5 px-4 font-black text-sm text-emerald-600 dark:text-emerald-400 font-mono">
                              ₹{priceRupees.toLocaleString("en-IN")}
                            </td>
                            <td className="py-3.5 px-4 font-mono text-zinc-400 text-xs">
                              <span className="line-through">₹{mrpRupees.toLocaleString("en-IN")}</span>
                              {discountPct > 0 && (
                                <span className="ml-1.5 text-[10px] font-bold text-emerald-500">
                                  ({discountPct}% OFF)
                                </span>
                              )}
                            </td>
                            <td className="py-3.5 px-4">
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <Badge variant={p.isActive ? "emerald" : "default"} size="sm">
                                  {p.isActive ? "ACTIVE" : "INACTIVE"}
                                </Badge>
                                {p.isPublic && (
                                  <span className="text-[10px] font-mono font-bold text-zinc-400">
                                    PUBLIC
                                  </span>
                                )}
                              </div>
                            </td>
                            <td className="py-3.5 px-4 text-right">
                              <div className="flex items-center justify-end gap-1.5">
                                <button
                                  onClick={() => {
                                    setEditingPricing(p);
                                    setPricingForm({
                                      itemType: p.itemType,
                                      itemId: p.itemId,
                                      title: p.title,
                                      description: p.description || "",
                                      priceRupees: String((Number(p.pricePaise) || 0) / 100),
                                      mrpRupees: String((Number(p.mrpPaise) || 0) / 100),
                                      isActive: p.isActive,
                                      isPublic: p.isPublic,
                                    });
                                    setIsPricingModalOpen(true);
                                  }}
                                  className="p-1.5 text-zinc-400 hover:text-indigo-600 hover:bg-indigo-50 dark:hover:bg-indigo-950/40 rounded-lg transition-colors"
                                  title="Edit Price & Offering Details"
                                >
                                  <Edit2 className="w-4 h-4" />
                                </button>
                                <button
                                  onClick={async () => {
                                    if (confirm(`Are you sure you want to permanently delete offering "${p.title}" (${p.itemId})? It will be removed from checkout and SEO pages.`)) {
                                      await deletePricing({ baseUrl, id: p.id });
                                      refetchPricing();
                                    }
                                  }}
                                  className="p-1.5 text-zinc-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-lg transition-colors"
                                  title="Delete Course Offering"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        );
      })()}

      {/* ============================================================ */}
      {/* TAB 3: PROMO CODES & COUPONS */}
      {/* ============================================================ */}
      {activeTab === "coupons" && (
        <div className="space-y-4">
          <div className="bg-white dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-800 rounded-3xl overflow-hidden shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-zinc-100 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-950/50 text-zinc-400 font-mono">
                    <th className="py-3 px-4 font-semibold">Coupon Code</th>
                    <th className="py-3 px-4 font-semibold">Discount Type & Value</th>
                    <th className="py-3 px-4 font-semibold">Applicable Courses</th>
                    <th className="py-3 px-4 font-semibold">Min Order</th>
                    <th className="py-3 px-4 font-semibold">Usage Limit</th>
                    <th className="py-3 px-4 font-semibold">Valid Until</th>
                    <th className="py-3 px-4 font-semibold">Status</th>
                    <th className="py-3 px-4 font-semibold text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800/60">
                  {isCouponsLoading ? (
                    <tr><td colSpan={8} className="py-8 text-center text-zinc-400">Loading discount coupons...</td></tr>
                  ) : coupons.length === 0 ? (
                    <tr><td colSpan={8} className="py-8 text-center text-zinc-400">No coupons found. Click 'Create Coupon' to generate promo codes!</td></tr>
                  ) : (
                    coupons.map((c: any) => {
                      const isFlat = c.discountType === "FLAT";
                      const discountText = isFlat ? `₹${(c.discountValue / 100).toFixed(0)} FLAT` : `${c.discountValue}% OFF`;
                      const minOrderRupees = (Number(c.minOrderPaise) || 0) / 100;
                      const maxDiscountRupees = c.maxDiscountPaise ? (Number(c.maxDiscountPaise) / 100) : null;
                      const appIds: string[] = Array.isArray(c.applicableItemIds) ? c.applicableItemIds : [];

                      return (
                        <tr key={c.id} className="hover:bg-zinc-50/50 dark:hover:bg-zinc-800/40">
                          <td className="py-3.5 px-4 font-mono font-black text-sm text-purple-600 dark:text-purple-400">
                            <div className="flex items-center gap-1.5">
                              <Tag className="w-3.5 h-3.5" />
                              <span>{c.code}</span>
                            </div>
                            {c.description && (
                              <div className="text-[11px] text-zinc-400 font-normal font-sans line-clamp-1 mt-0.5">
                                {c.description}
                              </div>
                            )}
                          </td>
                          <td className="py-3.5 px-4">
                            <div className="flex items-center gap-1.5">
                              <span className={`px-2 py-0.5 rounded-md text-xs font-black font-mono ${
                                isFlat
                                  ? "bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800"
                                  : "bg-purple-100 dark:bg-purple-950/60 text-purple-700 dark:text-purple-300 border border-purple-200 dark:border-purple-800"
                              }`}>
                                {discountText}
                              </span>
                            </div>
                            {maxDiscountRupees && (
                              <div className="text-[10px] text-zinc-400 font-mono mt-0.5">
                                Max Cap: ₹{maxDiscountRupees}
                              </div>
                            )}
                          </td>
                          <td className="py-3.5 px-4 max-w-xs">
                            {appIds.length === 0 ? (
                              <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300">
                                All 12 Courses & Offerings
                              </span>
                            ) : (
                              <div className="flex flex-wrap gap-1">
                                {appIds.map((id) => {
                                  const courseObj = COURSES_CATALOG.find((co) => co.id === id);
                                  return (
                                    <span
                                      key={id}
                                      className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 border border-indigo-200/60 dark:border-indigo-800/60"
                                      title={courseObj?.title || id}
                                    >
                                      {courseObj ? courseObj.title.slice(0, 18) + (courseObj.title.length > 18 ? "…" : "") : id}
                                    </span>
                                  );
                                })}
                              </div>
                            )}
                          </td>
                          <td className="py-3.5 px-4 font-mono text-zinc-600 dark:text-zinc-400">
                            ₹{minOrderRupees}
                          </td>
                          <td className="py-3.5 px-4 font-mono text-zinc-600 dark:text-zinc-400">
                            {c.usedCount} / {c.maxUses || "∞"} used
                          </td>
                          <td className="py-3.5 px-4 font-mono text-zinc-400 text-[11px]">
                            {c.validUntil ? new Date(c.validUntil).toLocaleDateString("en-IN") : "Never"}
                          </td>
                          <td className="py-3.5 px-4">
                            <Badge variant={c.isActive ? "emerald" : "default"} size="sm">
                              {c.isActive ? "ACTIVE" : "DISABLED"}
                            </Badge>
                          </td>
                          <td className="py-3.5 px-4 text-right">
                            <div className="flex items-center justify-end gap-1">
                              <button
                                onClick={() => handleOpenEditCoupon(c)}
                                className="p-1.5 text-zinc-400 hover:text-purple-600 hover:bg-purple-50 dark:hover:bg-purple-950/40 rounded-lg transition-colors"
                                title="Edit Coupon & Course Scope"
                              >
                                <Edit2 className="w-4 h-4" />
                              </button>
                              <button
                                onClick={async () => {
                                  await updateCoupon({
                                    baseUrl,
                                    id: c.id,
                                    body: { isActive: !c.isActive },
                                  });
                                  refetchCoupons();
                                }}
                                className={`p-1.5 rounded-lg transition-colors ${
                                  c.isActive
                                    ? "text-zinc-400 hover:text-amber-600 hover:bg-amber-50"
                                    : "text-zinc-400 hover:text-emerald-600 hover:bg-emerald-50"
                                }`}
                                title={c.isActive ? "Disable Coupon" : "Enable Coupon"}
                              >
                                <CheckCircle className="w-4 h-4" />
                              </button>
                              <button
                                onClick={async () => {
                                  if (confirm(`Are you sure you want to permanently delete coupon "${c.code}"?`)) {
                                    await deleteCoupon({ baseUrl, id: c.id });
                                    refetchCoupons();
                                  }
                                }}
                                className="p-1.5 text-zinc-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-lg transition-colors"
                                title="Delete Coupon"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ============================================================ */}
      {/* TAB 4: RAW GATEWAY TRANSACTIONS */}
      {/* ============================================================ */}
      {activeTab === "gateway" && (
        <div className="space-y-4">
          <div className="bg-white dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-800 rounded-3xl overflow-hidden shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-zinc-100 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-950/50 text-zinc-400 font-mono">
                    <th className="py-3 px-4 font-semibold">Payment ID</th>
                    <th className="py-3 px-4 font-semibold">Customer / Student</th>
                    <th className="py-3 px-4 font-semibold">Amount</th>
                    <th className="py-3 px-4 font-semibold">Provider References</th>
                    <th className="py-3 px-4 font-semibold">Status</th>
                    <th className="py-3 px-4 font-semibold">Date & Time</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800/60">
                  {isPaymentsLoading ? (
                    <tr><td colSpan={6} className="py-8 text-center text-zinc-400">Loading gateway records...</td></tr>
                  ) : payments.length === 0 ? (
                    <tr><td colSpan={6} className="py-8 text-center text-zinc-400">No gateway transactions found.</td></tr>
                  ) : (
                    payments.map((p: any) => {
                      const amountRupees = (Number(p.amountPaise) || 0) / 100;
                      return (
                        <tr key={p.id} className="hover:bg-zinc-50/50 dark:hover:bg-zinc-800/40">
                          <td className="py-3.5 px-4 font-mono font-bold text-zinc-900 dark:text-zinc-100">
                            {p.id}
                            {p.orderId && <div className="text-zinc-400 text-[10px]">Ord: {p.orderId}</div>}
                          </td>
                          <td className="py-3.5 px-4">
                            <div className="font-extrabold text-sm text-zinc-900 dark:text-zinc-100">
                              {p.userName || "Student / User"}
                            </div>
                            <div className="text-zinc-400 font-mono text-[11px]">
                              {p.userPhone ? formatPhone(p.userPhone) : p.userId}
                            </div>
                          </td>
                          <td className="py-3.5 px-4 font-black font-mono text-zinc-900 dark:text-zinc-100">
                            ₹{amountRupees.toLocaleString("en-IN")}
                          </td>
                          <td className="py-3.5 px-4 font-mono text-[11px]">
                            <div>Order: {p.providerOrderId || "—"}</div>
                            <div className="text-indigo-600 dark:text-indigo-400">Pay: {p.providerPaymentId || "—"}</div>
                          </td>
                          <td className="py-3.5 px-4">
                            <Badge variant={p.status === "SUCCESS" ? "emerald" : "amber"} size="sm">
                              {p.status}
                            </Badge>
                          </td>
                          <td className="py-3.5 px-4">
                            {renderTimestampCell(p.paidAt, p.createdAt, p.status === "SUCCESS")}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ============================================================ */}
      {/* MODAL: ORDER DETAILS & CONFIRMATION */}
      {/* ============================================================ */}
      {selectedOrder && (() => {
        const linkedPayment = (payments || []).find(
          (p: any) =>
            p.orderId === selectedOrder.id ||
            (selectedOrder.razorpayOrderId && p.providerOrderId === selectedOrder.razorpayOrderId)
        );
        const subtotalRupees = (Number(selectedOrder.subtotalPaise) || 0) / 100;
        const discountRupees = (Number(selectedOrder.discountPaise) || 0) / 100;
        const totalRupees = (Number(selectedOrder.totalPaise) || 0) / 100;
        const currencySymbol = selectedOrder.currency === "USD" ? "$" : "₹";
        const formatFullDateTime = (val?: string | null) => {
          if (!val) return "—";
          const dt = new Date(val);
          if (Number.isNaN(dt.getTime())) return "—";
          return `${dt.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })} · ${dt.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: true })}`;
        };
        const metaObj =
          selectedOrder.metadata && typeof selectedOrder.metadata === "object"
            ? (selectedOrder.metadata as Record<string, any>)
            : null;
        const metaEntries = metaObj
          ? Object.entries(metaObj).filter(([, v]) => v !== null && v !== undefined && v !== "")
          : [];
        const rzpOrderId = selectedOrder.razorpayOrderId || linkedPayment?.providerOrderId || null;
        const rzpPaymentId = linkedPayment?.providerPaymentId || null;

        return (
          <Modal
            isOpen={!!selectedOrder}
            onClose={() => setSelectedOrder(null)}
            title={`Order Details — ${selectedOrder.orderNumber || selectedOrder.id}`}
            size="xl"
          >
            <div className="space-y-4 text-sm">
              {/* Top Summary Strip */}
              <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 bg-zinc-50 dark:bg-zinc-950 rounded-2xl border border-zinc-200/80 dark:border-zinc-800">
                <div className="flex flex-wrap items-center gap-2.5 text-xs">
                  <Badge
                    variant={
                      selectedOrder.status === "PAID"
                        ? "emerald"
                        : selectedOrder.status === "FAILED" || selectedOrder.status === "CANCELLED"
                        ? "rose"
                        : "amber"
                    }
                  >
                    {selectedOrder.status}
                  </Badge>
                  {selectedOrder.isPayLater && (
                    <Badge variant={selectedOrder.status === "PAID" ? "brand" : "amber"} size="sm">
                      Pay Later
                      {selectedOrder.dueDate
                        ? ` · Due ${new Date(selectedOrder.dueDate).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })}`
                        : ""}
                    </Badge>
                  )}
                  <span className="font-mono text-zinc-400">
                    {selectedOrder.currency || "INR"} · Order ID: <strong className="text-zinc-700 dark:text-zinc-200">{selectedOrder.id || "—"}</strong>
                  </span>
                </div>
                <div className="flex items-baseline gap-2">
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
                    Net Total
                  </span>
                  <span className="font-mono font-black text-xl text-emerald-600 dark:text-emerald-400">
                    {currencySymbol}{totalRupees.toLocaleString("en-IN")}
                  </span>
                </div>
              </div>

              {/* 2-Column Single-Screen Grid */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {/* Left Column */}
                <div className="space-y-4">
                  {/* Customer & Account */}
                  <div className="p-4 bg-zinc-50/70 dark:bg-zinc-950/70 rounded-2xl border border-zinc-200/80 dark:border-zinc-800 space-y-2.5">
                    <h4 className="text-[11px] font-bold uppercase text-zinc-400 tracking-wider">
                      Customer & Account
                    </h4>
                    <div className="grid grid-cols-2 gap-x-4 gap-y-2.5 text-xs">
                      <div>
                        <span className="text-zinc-400 block">Full Name</span>
                        <span className="font-bold text-zinc-900 dark:text-zinc-100">
                          {selectedOrder.customerName || "—"}
                        </span>
                      </div>
                      <div>
                        <span className="text-zinc-400 block">User ID</span>
                        <span className="font-mono text-zinc-700 dark:text-zinc-300 break-all">
                          {selectedOrder.userId || "—"}
                        </span>
                      </div>
                      <div>
                        <span className="text-zinc-400 block">Phone Number</span>
                        <span className="font-mono font-semibold text-zinc-900 dark:text-zinc-100">
                          {selectedOrder.customerPhone ? formatPhone(selectedOrder.customerPhone) : "—"}
                        </span>
                      </div>
                      <div>
                        <span className="text-zinc-400 block">Email Address</span>
                        <span className="font-mono text-zinc-900 dark:text-zinc-100 break-all">
                          {selectedOrder.customerEmail || "—"}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Order & Timeline */}
                  <div className="p-4 bg-zinc-50/70 dark:bg-zinc-950/70 rounded-2xl border border-zinc-200/80 dark:border-zinc-800 space-y-2.5">
                    <h4 className="text-[11px] font-bold uppercase text-zinc-400 tracking-wider">
                      Order & Timeline
                    </h4>
                    <div className="grid grid-cols-2 gap-x-4 gap-y-2.5 text-xs">
                      <div className="col-span-2">
                        <span className="text-zinc-400 block">Order Number</span>
                        <span className="font-mono font-semibold text-zinc-900 dark:text-zinc-100 break-all">
                          {selectedOrder.orderNumber || "—"}
                        </span>
                      </div>
                      <div>
                        <span className="text-zinc-400 block">Created At</span>
                        <span className="font-mono text-zinc-900 dark:text-zinc-100">
                          {formatFullDateTime(selectedOrder.createdAt)}
                        </span>
                      </div>
                      <div>
                        <span className="text-zinc-400 block">Paid At</span>
                        <span className="font-mono font-semibold text-emerald-600 dark:text-emerald-400">
                          {formatFullDateTime(selectedOrder.paidAt || linkedPayment?.paidAt)}
                        </span>
                      </div>
                      <div className="col-span-2">
                        <span className="text-zinc-400 block">Last Updated</span>
                        <span className="font-mono text-zinc-700 dark:text-zinc-300">
                          {formatFullDateTime(selectedOrder.updatedAt)}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Right Column */}
                <div className="space-y-4">
                  {/* Payment & Gateway Details */}
                  <div className="p-4 bg-zinc-50/70 dark:bg-zinc-950/70 rounded-2xl border border-zinc-200/80 dark:border-zinc-800 space-y-2.5">
                    <h4 className="text-[11px] font-bold uppercase text-zinc-400 tracking-wider">
                      Payment & Gateway Details
                    </h4>
                    <div className="grid grid-cols-2 gap-x-4 gap-y-2.5 text-xs">
                      <div>
                        <span className="text-zinc-400 block">Provider</span>
                        <span className="font-mono font-semibold text-zinc-900 dark:text-zinc-100">
                          {linkedPayment?.provider || (rzpOrderId ? "RAZORPAY" : "MANUAL / DIRECT")}
                        </span>
                      </div>
                      <div>
                        <span className="text-zinc-400 block">Gateway Status</span>
                        <span className="font-mono font-semibold text-zinc-900 dark:text-zinc-100">
                          {linkedPayment?.status || "—"}
                        </span>
                      </div>
                      <div>
                        <span className="text-zinc-400 block">Razorpay Order ID</span>
                        <span className="font-mono text-zinc-700 dark:text-zinc-300 break-all">
                          {rzpOrderId || "—"}
                        </span>
                      </div>
                      <div>
                        <span className="text-zinc-400 block">Razorpay Payment ID</span>
                        <span className="font-mono text-indigo-600 dark:text-indigo-400 break-all">
                          {rzpPaymentId || "—"}
                        </span>
                      </div>
                      {linkedPayment?.id && (
                        <div className="col-span-2">
                          <span className="text-zinc-400 block">Internal Payment ID</span>
                          <span className="font-mono text-zinc-700 dark:text-zinc-300 break-all">
                            {linkedPayment.id}
                          </span>
                        </div>
                      )}
                      {linkedPayment?.failureReason && (
                        <div className="col-span-2 p-2 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-600 dark:text-rose-400">
                          <span className="font-bold">Failure Reason: </span>
                          {linkedPayment.failureReason}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Purchased Items + Price Breakdown */}
                  <div className="p-4 bg-zinc-50/70 dark:bg-zinc-950/70 rounded-2xl border border-zinc-200/80 dark:border-zinc-800 space-y-3">
                    <h4 className="text-[11px] font-bold uppercase text-zinc-400 tracking-wider">
                      Items & Price Breakdown ({(selectedOrder.items || []).length})
                    </h4>
                    <div className="divide-y divide-zinc-200/70 dark:divide-zinc-800 rounded-xl border border-zinc-200/70 dark:border-zinc-800 overflow-hidden bg-white dark:bg-zinc-900">
                      {(selectedOrder.items || []).length === 0 ? (
                        <div className="p-2.5 text-xs text-zinc-400">No line items recorded.</div>
                      ) : (
                        (selectedOrder.items || []).map((it: any) => {
                          const unitRupees = (Number(it.unitPricePaise) || 0) / 100;
                          const lineRupees = (Number(it.totalPricePaise) || 0) / 100;
                          return (
                            <div key={it.id} className="px-3 py-2 flex items-start justify-between gap-3 text-xs">
                              <div className="min-w-0">
                                <div className="flex flex-wrap items-center gap-1.5">
                                  <span className="font-mono text-[9px] px-1.5 py-0.5 bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400 rounded font-bold">
                                    {it.itemType}
                                  </span>
                                  <span className="font-bold text-zinc-900 dark:text-zinc-100">
                                    {it.itemTitle}
                                  </span>
                                </div>
                                <div className="text-[10px] font-mono text-zinc-400 mt-0.5 break-all">
                                  ID: {it.itemId || "—"} · Qty: {it.quantity}
                                  {unitRupees > 0 ? ` × ${currencySymbol}${unitRupees.toLocaleString("en-IN")}` : ""}
                                </div>
                              </div>
                              <div className="font-mono font-bold text-zinc-900 dark:text-zinc-100 shrink-0">
                                {currencySymbol}{lineRupees.toLocaleString("en-IN")}
                              </div>
                            </div>
                          );
                        })
                      )}
                    </div>
                    <div className="space-y-1 text-xs pt-1">
                      <div className="flex items-center justify-between text-zinc-500 dark:text-zinc-400">
                        <span>Subtotal</span>
                        <span className="font-mono">{currencySymbol}{subtotalRupees.toLocaleString("en-IN")}</span>
                      </div>
                      <div className="flex items-center justify-between text-zinc-500 dark:text-zinc-400">
                        <span className="flex items-center gap-1.5">
                          Discount
                          {selectedOrder.couponCode && (
                            <span className="px-1.5 py-0.5 rounded bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 font-mono text-[10px] font-bold">
                              {selectedOrder.couponCode}
                            </span>
                          )}
                        </span>
                        <span className={`font-mono ${discountRupees > 0 ? "text-emerald-600 dark:text-emerald-400" : ""}`}>
                          {discountRupees > 0 ? `-${currencySymbol}${discountRupees.toLocaleString("en-IN")}` : `${currencySymbol}0`}
                        </span>
                      </div>
                      <div className="flex items-center justify-between pt-1.5 border-t border-zinc-200 dark:border-zinc-800 font-bold text-zinc-900 dark:text-zinc-100 text-sm">
                        <span>Total ({selectedOrder.currency || "INR"})</span>
                        <span className="font-mono text-emerald-600 dark:text-emerald-400">
                          {currencySymbol}{totalRupees.toLocaleString("en-IN")}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Notes & Metadata (compact footer strip when present) */}
              {(selectedOrder.notes || metaEntries.length > 0) && (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 text-xs">
                  {selectedOrder.notes && (
                    <div className="p-3 bg-zinc-100 dark:bg-zinc-800/60 rounded-xl text-zinc-700 dark:text-zinc-300">
                      <span className="font-bold text-zinc-900 dark:text-zinc-100">Notes: </span>
                      {selectedOrder.notes}
                    </div>
                  )}
                  {metaEntries.length > 0 && (
                    <div className="p-3 bg-zinc-50/70 dark:bg-zinc-950/70 rounded-xl border border-zinc-200/80 dark:border-zinc-800 flex flex-wrap gap-x-5 gap-y-1.5">
                      {metaEntries.map(([key, value]) => (
                        <div key={key} className="min-w-0">
                          <span className="text-zinc-400 font-mono text-[10px] mr-1">{key}:</span>
                          <span className="font-mono text-zinc-800 dark:text-zinc-200 break-all">
                            {typeof value === "object" ? JSON.stringify(value) : String(value)}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Footer Actions */}
              <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-zinc-100 dark:border-zinc-800">
                <Button
                  variant="danger"
                  size="sm"
                  onClick={() => handleDeleteOrder(selectedOrder)}
                  disabled={isDeletingOrder}
                  icon={Trash2}
                >
                  Delete Order
                </Button>
                <div className="flex items-center gap-2">
                  <Button variant="secondary" size="sm" onClick={() => setSelectedOrder(null)}>
                    Close
                  </Button>
                  {selectedOrder.status !== "PAID" ? (
                    <Button
                      variant="primary"
                      size="sm"
                      onClick={() => handleToggleOrderStatus(selectedOrder, "PAID")}
                      disabled={isUpdatingOrderStatus}
                      icon={CheckCircle}
                    >
                      Confirm Manual Payment & Grant Access
                    </Button>
                  ) : (
                    <Button
                      variant="outline"
                      size="sm"
                      className="border-amber-400 text-amber-600 hover:bg-amber-50 dark:border-amber-700 dark:text-amber-400 dark:hover:bg-amber-950/50"
                      onClick={() => handleToggleOrderStatus(selectedOrder, "PENDING")}
                      disabled={isUpdatingOrderStatus}
                      icon={RotateCcw}
                    >
                      Revert to PENDING & Revoke Access
                    </Button>
                  )}
                </div>
              </div>
            </div>
          </Modal>
        );
      })()}

      {/* ============================================================ */}
      {/* MODAL: ADD / EDIT PRICING */}
      {/* ============================================================ */}
      {isPricingModalOpen && (
        <Modal
          isOpen={isPricingModalOpen}
          onClose={() => setIsPricingModalOpen(false)}
          title={editingPricing ? `Edit Pricing — ${editingPricing.title}` : "Add New Dynamic Offering Price"}
        >
          <form onSubmit={handleSavePricing} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300 mb-1">Item Type</label>
              <select
                disabled={!!editingPricing}
                value={pricingForm.itemType}
                onChange={(e) => setPricingForm({ ...pricingForm, itemType: e.target.value })}
                className="w-full px-3.5 py-2.5 bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl text-xs font-semibold focus:outline-hidden"
              >
                <option value="WORKSHOP">WORKSHOP (e.g. Masterclasses, Bootcamps)</option>
                <option value="COURSE">COURSE (Single Subject / Skill)</option>
                <option value="PATHWAY">PATHWAY (Full Learning Track)</option>
                <option value="PROGRAM">PROGRAM (Degree / Placement Cohort)</option>
                <option value="EVENT">EVENT (Conference / Hackathon)</option>
                <option value="BUNDLE">BUNDLE (All-Access Pass)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300 mb-1">Item ID / Code</label>
              <input
                type="text"
                disabled={!!editingPricing}
                placeholder="e.g. AI_MASTERCLASS_2026 or pw_123"
                value={pricingForm.itemId}
                onChange={(e) => setPricingForm({ ...pricingForm, itemId: e.target.value })}
                required
                className="w-full px-3.5 py-2.5 bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl text-xs font-mono font-bold focus:outline-hidden"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300 mb-1">Offering Title</label>
              <input
                type="text"
                placeholder="e.g. AI Revolution & Agentic Engineering Masterclass"
                value={pricingForm.title}
                onChange={(e) => setPricingForm({ ...pricingForm, title: e.target.value })}
                required
                className="w-full px-3.5 py-2.5 bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl text-xs font-bold focus:outline-hidden"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300 mb-1">Description / Subtitle</label>
              <textarea
                placeholder="Short tagline or summary for the checkout page..."
                value={pricingForm.description}
                onChange={(e) => setPricingForm({ ...pricingForm, description: e.target.value })}
                rows={2}
                className="w-full px-3.5 py-2.5 bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl text-xs focus:outline-hidden"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300 mb-1">Live Selling Price (₹)</label>
                <input
                  type="number"
                  step="1"
                  min="0"
                  placeholder="39"
                  value={pricingForm.priceRupees}
                  onChange={(e) => setPricingForm({ ...pricingForm, priceRupees: e.target.value })}
                  required
                  className="w-full px-3.5 py-2.5 bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl text-sm font-mono font-bold text-emerald-600 dark:text-emerald-400 focus:outline-hidden"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300 mb-1">Original MRP (₹)</label>
                <input
                  type="number"
                  step="1"
                  min="0"
                  placeholder="999"
                  value={pricingForm.mrpRupees}
                  onChange={(e) => setPricingForm({ ...pricingForm, mrpRupees: e.target.value })}
                  required
                  className="w-full px-3.5 py-2.5 bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl text-sm font-mono font-bold text-zinc-500 focus:outline-hidden"
                />
              </div>
            </div>

            <div className="flex items-center gap-6 pt-2">
              <label className="flex items-center gap-2 text-xs font-semibold text-zinc-700 dark:text-zinc-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={pricingForm.isActive}
                  onChange={(e) => setPricingForm({ ...pricingForm, isActive: e.target.checked })}
                  className="rounded text-indigo-600 focus:ring-0"
                />
                Is Active for Purchase
              </label>

              <label className="flex items-center gap-2 text-xs font-semibold text-zinc-700 dark:text-zinc-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={pricingForm.isPublic}
                  onChange={(e) => setPricingForm({ ...pricingForm, isPublic: e.target.checked })}
                  className="rounded text-indigo-600 focus:ring-0"
                />
                Public in Pricing API
              </label>
            </div>

            <div className="flex justify-end gap-2 pt-4 border-t border-zinc-100 dark:border-zinc-800">
              <Button variant="secondary" onClick={() => setIsPricingModalOpen(false)}>
                Cancel
              </Button>
              <Button variant="primary" type="submit" disabled={isCreatingPricing || isUpdatingPricing}>
                {editingPricing ? "Save Price Changes" : "Create Pricing Entry"}
              </Button>
            </div>
          </form>
        </Modal>
      )}

      {/* ============================================================ */}
      {/* MODAL: CREATE / EDIT DISCOUNT COUPON */}
      {/* ============================================================ */}
      {isCouponModalOpen && (
        <Modal
          isOpen={isCouponModalOpen}
          onClose={() => {
            setIsCouponModalOpen(false);
            setEditingCoupon(null);
          }}
          title={editingCoupon ? `Edit Coupon — ${editingCoupon.code}` : "Create New Discount Promo Code"}
        >
          <form onSubmit={handleSaveCoupon} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300 mb-1">Coupon Code</label>
              <input
                type="text"
                placeholder="e.g. UNISOLE50, SPECIAL39, EARLYBIRD"
                value={couponForm.code}
                onChange={(e) => setCouponForm({ ...couponForm, code: e.target.value.toUpperCase() })}
                required
                className="w-full px-3.5 py-2.5 bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl text-sm font-mono font-black text-purple-600 dark:text-purple-400 focus:outline-hidden"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300 mb-1">Description / Campaign Label</label>
              <input
                type="text"
                placeholder="e.g. Himachal Campus Launch Special 20% Off"
                value={couponForm.description}
                onChange={(e) => setCouponForm({ ...couponForm, description: e.target.value })}
                className="w-full px-3.5 py-2.5 bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl text-xs focus:outline-hidden"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300 mb-1">Discount Type</label>
                <select
                  value={couponForm.discountType}
                  onChange={(e) => setCouponForm({ ...couponForm, discountType: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl text-xs font-semibold focus:outline-hidden"
                >
                  <option value="PERCENTAGE">Percentage (%) Off</option>
                  <option value="FLAT">Flat Rupee Amount (₹) Off</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300 mb-1">
                  {couponForm.discountType === "PERCENTAGE" ? "Percentage Value (%)" : "Flat Amount (₹)"}
                </label>
                <input
                  type="number"
                  step="1"
                  min="1"
                  placeholder={couponForm.discountType === "PERCENTAGE" ? "20" : "500"}
                  value={couponForm.discountValue}
                  onChange={(e) => setCouponForm({ ...couponForm, discountValue: e.target.value })}
                  required
                  className="w-full px-3.5 py-2.5 bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl text-sm font-mono font-bold focus:outline-hidden"
                />
              </div>
            </div>

            {/* Applicable Course Scope */}
            <div className="p-3.5 bg-zinc-50 dark:bg-zinc-950/70 border border-zinc-200 dark:border-zinc-800 rounded-2xl space-y-2.5">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold text-zinc-900 dark:text-zinc-100 flex items-center gap-1.5">
                  <ShoppingBag className="w-3.5 h-3.5 text-indigo-500" /> Course & Offering Scope
                </label>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setCouponForm({ ...couponForm, applicableScope: "ALL", applicableItemIds: [] })}
                    className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all ${
                      couponForm.applicableScope === "ALL"
                        ? "bg-indigo-600 text-white shadow-xs"
                        : "bg-zinc-200/80 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400"
                    }`}
                  >
                    All Courses
                  </button>
                  <button
                    type="button"
                    onClick={() => setCouponForm({ ...couponForm, applicableScope: "SELECTED" })}
                    className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all ${
                      couponForm.applicableScope === "SELECTED"
                        ? "bg-indigo-600 text-white shadow-xs"
                        : "bg-zinc-200/80 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400"
                    }`}
                  >
                    Selected Only ({couponForm.applicableItemIds.length})
                  </button>
                </div>
              </div>

              {couponForm.applicableScope === "SELECTED" && (
                <div className="pt-2 border-t border-zinc-200/60 dark:border-zinc-800/60 space-y-2">
                  <div className="flex items-center justify-between text-[11px] text-zinc-500">
                    <span>Select which courses this coupon applies to:</span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          setCouponForm({
                            ...couponForm,
                            applicableItemIds: COURSES_CATALOG.map((c) => c.id),
                          })
                        }
                        className="text-indigo-600 dark:text-indigo-400 hover:underline font-semibold"
                      >
                        Select All
                      </button>
                      <span>•</span>
                      <button
                        type="button"
                        onClick={() => setCouponForm({ ...couponForm, applicableItemIds: [] })}
                        className="text-zinc-400 hover:underline"
                      >
                        Clear
                      </button>
                    </div>
                  </div>

                  <div className="max-h-48 overflow-y-auto space-y-1 pr-1">
                    {COURSES_CATALOG.map((course) => {
                      const isSelected = couponForm.applicableItemIds.includes(course.id);
                      return (
                        <label
                          key={course.id}
                          className={`flex items-center justify-between p-2 rounded-xl text-xs cursor-pointer border transition-all ${
                            isSelected
                              ? "bg-indigo-50/80 dark:bg-indigo-950/40 border-indigo-200 dark:border-indigo-800 text-indigo-950 dark:text-indigo-100"
                              : "bg-white dark:bg-zinc-900 border-zinc-200/80 dark:border-zinc-800/80 text-zinc-700 dark:text-zinc-300"
                          }`}
                        >
                          <div className="flex items-center gap-2">
                            <input
                              type="checkbox"
                              checked={isSelected}
                              onChange={(e) => {
                                if (e.target.checked) {
                                  setCouponForm({
                                    ...couponForm,
                                    applicableItemIds: [...couponForm.applicableItemIds, course.id],
                                  });
                                } else {
                                  setCouponForm({
                                    ...couponForm,
                                    applicableItemIds: couponForm.applicableItemIds.filter((id) => id !== course.id),
                                  });
                                }
                              }}
                              className="rounded text-indigo-600 focus:ring-0"
                            />
                            <div>
                              <span className="font-bold">{course.title}</span>
                              <span className="text-[10px] text-zinc-400 ml-1.5 font-mono">({course.id})</span>
                            </div>
                          </div>
                          <span className="text-[10px] font-mono font-bold text-zinc-400">
                            {course.group}
                          </span>
                        </label>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300 mb-1">Min Order Value (₹)</label>
                <input
                  type="number"
                  step="1"
                  min="0"
                  placeholder="0"
                  value={couponForm.minOrderRupees}
                  onChange={(e) => setCouponForm({ ...couponForm, minOrderRupees: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl text-xs font-mono focus:outline-hidden"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300 mb-1">
                  {couponForm.discountType === "PERCENTAGE" ? "Max Discount Cap (₹)" : "Usage Limit (Max Uses)"}
                </label>
                {couponForm.discountType === "PERCENTAGE" ? (
                  <input
                    type="number"
                    step="1"
                    min="0"
                    placeholder="No cap if blank"
                    value={couponForm.maxDiscountRupees}
                    onChange={(e) => setCouponForm({ ...couponForm, maxDiscountRupees: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl text-xs font-mono focus:outline-hidden"
                  />
                ) : (
                  <input
                    type="number"
                    min="1"
                    placeholder="Unlimited if blank"
                    value={couponForm.maxUses}
                    onChange={(e) => setCouponForm({ ...couponForm, maxUses: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl text-xs font-mono focus:outline-hidden"
                  />
                )}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              {couponForm.discountType === "PERCENTAGE" && (
                <div>
                  <label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300 mb-1">Usage Limit (Max Uses)</label>
                  <input
                    type="number"
                    min="1"
                    placeholder="Unlimited if blank"
                    value={couponForm.maxUses}
                    onChange={(e) => setCouponForm({ ...couponForm, maxUses: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl text-xs font-mono focus:outline-hidden"
                  />
                </div>
              )}

              <div>
                <label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300 mb-1">Expiry Date (Optional)</label>
                <input
                  type="date"
                  value={couponForm.validUntil}
                  onChange={(e) => setCouponForm({ ...couponForm, validUntil: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl text-xs focus:outline-hidden"
                />
              </div>
            </div>

            <div className="flex items-center gap-2 pt-1">
              <label className="flex items-center gap-2 text-xs font-semibold text-zinc-700 dark:text-zinc-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={couponForm.isActive}
                  onChange={(e) => setCouponForm({ ...couponForm, isActive: e.target.checked })}
                  className="rounded text-purple-600 focus:ring-0"
                />
                Active (Can be applied by learners)
              </label>
            </div>

            <div className="flex justify-end gap-2 pt-4 border-t border-zinc-100 dark:border-zinc-800">
              <Button
                variant="secondary"
                onClick={() => {
                  setIsCouponModalOpen(false);
                  setEditingCoupon(null);
                }}
              >
                Cancel
              </Button>
              <Button variant="primary" type="submit" disabled={isCreatingCoupon || isUpdatingCoupon}>
                {editingCoupon ? "Save Coupon Changes" : "Create Coupon"}
              </Button>
            </div>
          </form>
        </Modal>
      )}

      {/* ============================================================ */}
      {/* MODAL: MANUAL STUDENT ENROLLMENT GRANT */}
      {/* ============================================================ */}
      {isManualEnrollModalOpen && (
        <Modal
          isOpen={isManualEnrollModalOpen}
          onClose={() => setIsManualEnrollModalOpen(false)}
          title="Grant Manual Student Enrollment"
        >
          <form onSubmit={handleManualGrantEnrollment} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300 mb-1">Select Learner / Student</label>
              <select
                value={enrollForm.userId}
                onChange={(e) => setEnrollForm({ ...enrollForm, userId: e.target.value })}
                required
                className="w-full px-3.5 py-2.5 bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl text-xs font-semibold focus:outline-hidden"
              >
                <option value="">-- Choose Student --</option>
                {students.map((s: any) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.phone ? formatPhone(s.phone) : s.email || s.id})
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300 mb-1">Offering Type</label>
                <select
                  value={enrollForm.itemType}
                  onChange={(e) => setEnrollForm({ ...enrollForm, itemType: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl text-xs font-semibold focus:outline-hidden"
                >
                  <option value="WORKSHOP">WORKSHOP</option>
                  <option value="PATHWAY">PATHWAY</option>
                  <option value="COURSE">COURSE</option>
                  <option value="PROGRAM">PROGRAM</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300 mb-1">Offering Code / ID</label>
                <input
                  type="text"
                  value={enrollForm.itemId}
                  onChange={(e) => setEnrollForm({ ...enrollForm, itemId: e.target.value })}
                  placeholder="e.g. AI_MASTERCLASS_2026"
                  required
                  className="w-full px-3.5 py-2.5 bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl text-xs font-mono font-bold focus:outline-hidden"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300 mb-1">Grant Reason / Source</label>
              <select
                value={enrollForm.source}
                onChange={(e) => setEnrollForm({ ...enrollForm, source: e.target.value })}
                className="w-full px-3.5 py-2.5 bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl text-xs font-semibold focus:outline-hidden"
              >
                <option value="ADMIN_MANUAL">ADMIN_MANUAL (Direct Staff Approval / Offline Cash)</option>
                <option value="FREE">FREE (Complimentary Seat)</option>
                <option value="CAMPUS_SPONSORED">CAMPUS_SPONSORED (College / Faculty Drive)</option>
                <option value="INVITE">INVITE (VIP / Special Speaker Guest)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300 mb-1">Internal Note (Optional)</label>
              <input
                type="text"
                placeholder="Reason for granting access..."
                value={enrollForm.reason}
                onChange={(e) => setEnrollForm({ ...enrollForm, reason: e.target.value })}
                className="w-full px-3.5 py-2.5 bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl text-xs focus:outline-hidden"
              />
            </div>

            <div className="flex justify-end gap-2 pt-4 border-t border-zinc-100 dark:border-zinc-800">
              <Button variant="secondary" onClick={() => setIsManualEnrollModalOpen(false)}>
                Cancel
              </Button>
              <Button variant="primary" type="submit" disabled={isGrantingEnrollment} icon={CheckCircle}>
                Grant Access Now
              </Button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
