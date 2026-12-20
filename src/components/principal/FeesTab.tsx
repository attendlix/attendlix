"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  Wallet,
  CheckCircle2,
  XCircle,
  MessageCircle,
  Printer,
  RotateCcw,
  Search,
  Settings,
  Plus,
  AlertCircle,
  ArrowUpDown,
} from "lucide-react";
import {
  FeeRecord,
  FeeStatus,
  PaymentMethod,
  School,
  SchoolClass,
  Student,
  User,
} from "@/lib/types";
import {
  approveFeeVerification,
  generateMonthlyFeeVouchers,
  getFeeRecords,
  rejectFeeVerification,
  updateFeeRecordAmount,
  updateFeeStatus,
} from "@/lib/store";
import { getFeeReminderWhatsAppUrl } from "@/lib/whatsapp";
import { useLanguage } from "@/context/LanguageContext";
import PaginationControls from "@/components/PaginationControls";
import { FeeReceiptModal } from "@/components/FeeReceiptModal";
import {
  ConfirmDialog,
  CountUp,
  EmptyState,
  Eyebrow,
  ModalShell,
  Reveal,
  SectionCard,
  SlidingTabs,
  formatPKR,
  getFeeAgingBucket,
  getGradeOrderScore,
  humanizeMethod,
  humanizeStatus,
} from "./ui";

interface FeesTabProps {
  school: School | null;
  schoolId: string;
  currentUser: User | null;
  classes: SchoolClass[];
  students: Student[];
  feeMonth: string;
  feeYear: number;
  onMonthYearChange: (month: string, year: number) => void;
  initialStatusFilter?: "ALL" | FeeStatus;
  onOpenSettings: () => void;
  onRefresh: () => void;
  onToast: (message: string, onUndo?: () => void) => void;
}

const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

const PAGE_SIZE = 10;

export default function FeesTab({
  school,
  schoolId,
  currentUser,
  classes,
  students,
  feeMonth,
  feeYear,
  onMonthYearChange,
  initialStatusFilter = "ALL",
  onOpenSettings,
  onRefresh,
  onToast,
}: FeesTabProps) {
  const { isRtl } = useLanguage();

  const [statusFilter, setStatusFilter] = useState<"ALL" | FeeStatus>(initialStatusFilter);
  useEffect(() => {
    setStatusFilter(initialStatusFilter);
    setPage(1);
  }, [initialStatusFilter]);
  const [classFilter, setClassFilter] = useState<string>("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [sortBy, setSortBy] = useState<"name" | "amount" | "status">("name");
  const [sortAsc, setSortAsc] = useState(true);
  const [page, setPage] = useState(1);

  // Modals
  const [collectModal, setCollectModal] = useState<{
    record: FeeRecord;
    amountStr: string;
    method: PaymentMethod;
    txnId: string;
  } | null>(null);
  const [rejectModal, setRejectModal] = useState<{ record: FeeRecord; reason: string } | null>(null);
  const [receiptRecord, setReceiptRecord] = useState<FeeRecord | null>(null);
  const [bulkRemindConfirm, setBulkRemindConfirm] = useState(false);

  const activeStudents = useMemo(
    () => students.filter((s) => (s.status || "ACTIVE") === "ACTIVE"),
    [students]
  );

  // Records for selected month + year
  const monthRecords = useMemo(
    () => getFeeRecords(schoolId, { month: feeMonth, year: feeYear }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [schoolId, feeMonth, feeYear, students]
  );

  // All school fee records for aging buckets
  const allSchoolFees = useMemo(
    () => getFeeRecords(schoolId),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [schoolId, feeMonth, feeYear, students]
  );

  const missingVoucherStudents = useMemo(() => {
    const voucherStudentIds = new Set(monthRecords.map((r) => r.student_id));
    return activeStudents.filter((s) => !voucherStudentIds.has(s.id));
  }, [activeStudents, monthRecords]);

  // Single-Denominator Reconciled Summary
  const summary = useMemo(() => {
    const paid = monthRecords.filter((r) => r.status === "PAID");
    const pending = monthRecords.filter((r) => r.status === "PENDING_VERIFICATION");
    const unpaid = monthRecords.filter(
      (r) => r.status === "UNPAID" || r.status === "REJECTED"
    );

    const totalDuePKR = monthRecords.reduce((s, r) => s + (Number(r.amount) || 0), 0);
    const collectedPKR = paid.reduce((s, r) => s + (Number(r.amount) || 0), 0);
    const pendingPKR = pending.reduce((s, r) => s + (Number(r.amount) || 0), 0);
    const unpaidPKR = unpaid.reduce((s, r) => s + (Number(r.amount) || 0), 0);
    const recoveryPct = totalDuePKR > 0 ? Math.round((collectedPKR / totalDuePKR) * 100) : 0;

    return {
      totalInvoices: monthRecords.length,
      paidCount: paid.length,
      pendingCount: pending.length,
      unpaidCount: unpaid.length,
      totalDuePKR,
      collectedPKR,
      pendingPKR,
      unpaidPKR,
      recoveryPct,
      pendingList: pending,
      unpaidList: unpaid,
    };
  }, [monthRecords]);

  // Aging Buckets across all unpaid/rejected invoices
  const agingBuckets = useMemo(() => {
    let cur = { count: 0, amount: 0 };
    let d30 = { count: 0, amount: 0 };
    let d60 = { count: 0, amount: 0 };

    allSchoolFees
      .filter((r) => r.status === "UNPAID" || r.status === "REJECTED")
      .forEach((r) => {
        const bucket = getFeeAgingBucket(r.month, r.year);
        const amt = Number(r.amount) || 0;
        if (bucket === "CURRENT") cur = { count: cur.count + 1, amount: cur.amount + amt };
        else if (bucket === "DAYS_30") d30 = { count: d30.count + 1, amount: d30.amount + amt };
        else d60 = { count: d60.count + 1, amount: d60.amount + amt };
      });

    return { cur, d30, d60 };
  }, [allSchoolFees]);

  // Class-wise collection progress bars
  const classCollectionBars = useMemo(() => {
    return [...classes]
      .sort((a, b) => {
        const diff = getGradeOrderScore(a.name) - getGradeOrderScore(b.name);
        return diff !== 0 ? diff : a.section.localeCompare(b.section);
      })
      .map((cls) => {
        const recs = monthRecords.filter((r) => r.class_id === cls.id);
        const total = recs.reduce((s, r) => s + (Number(r.amount) || 0), 0);
        const paid = recs
          .filter((r) => r.status === "PAID")
          .reduce((s, r) => s + (Number(r.amount) || 0), 0);
        const pct = total > 0 ? Math.round((paid / total) * 100) : 0;
        return { cls, count: recs.length, total, paid, pct };
      });
  }, [classes, monthRecords]);

  // Filtered & sorted ledger rows
  const filteredRows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = monthRecords.filter((r) => {
      if (classFilter !== "ALL" && r.class_id !== classFilter) return false;
      if (statusFilter !== "ALL") {
        if (statusFilter === "UNPAID") {
          if (r.status !== "UNPAID" && r.status !== "REJECTED") return false;
        } else if (r.status !== statusFilter) {
          return false;
        }
      }
      if (q) {
        return (
          (r.student_name || "").toLowerCase().includes(q) ||
          (r.roll_no || "").toLowerCase().includes(q) ||
          (r.parent_whatsapp || "").includes(q) ||
          (r.transaction_id || r.submitted_reference || "").toLowerCase().includes(q)
        );
      }
      return true;
    });

    return [...list].sort((a, b) => {
      let cmp = 0;
      if (sortBy === "amount") cmp = (a.amount || 0) - (b.amount || 0);
      else if (sortBy === "status") cmp = a.status.localeCompare(b.status);
      else cmp = (a.student_name || "").localeCompare(b.student_name || "");
      return sortAsc ? cmp : -cmp;
    });
  }, [monthRecords, classFilter, statusFilter, searchQuery, sortBy, sortAsc]);

  const totalPages = Math.max(1, Math.ceil(filteredRows.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginatedRows = filteredRows.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const handleSort = (key: "name" | "amount" | "status") => {
    if (sortBy === key) setSortAsc((p) => !p);
    else {
      setSortBy(key);
      setSortAsc(true);
    }
  };

  const handleApprove = (rec: FeeRecord) => {
    const prev = { ...rec };
    approveFeeVerification(
      schoolId,
      rec.id,
      currentUser?.name || "Principal",
      rec.submitted_method || "EASYPAISA",
      rec.submitted_reference
    );
    onRefresh();
    onToast(
      isRtl ? `${rec.student_name} کی فیس منظور ہو گئی` : `Approved payment for ${rec.student_name}`,
      () => {
        updateFeeStatus(rec.id, prev.status, prev.payment_method, prev.transaction_id, schoolId);
        onRefresh();
      }
    );
  };

  const handleRejectConfirm = (e: React.FormEvent) => {
    e.preventDefault();
    if (!rejectModal) return;
    rejectFeeVerification(
      schoolId,
      rejectModal.record.id,
      rejectModal.reason,
      currentUser?.name || "Principal"
    );
    const studentName = rejectModal.record.student_name;
    setRejectModal(null);
    onRefresh();
    onToast(isRtl ? `${studentName} کی رسید مسترد کر دی گئی` : `Rejected submission for ${studentName}`);
  };

  const handleCollectSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!collectModal) return;
    const { record, amountStr, method, txnId } = collectModal;
    const prev = { ...record };
    const parsedAmt = Math.max(0, Number(amountStr) || record.amount);

    if (parsedAmt !== record.amount) {
      updateFeeRecordAmount(record.id, parsedAmt, schoolId);
    }
    updateFeeStatus(record.id, "PAID", method, txnId.trim() || undefined, schoolId);
    setCollectModal(null);
    onRefresh();
    onToast(
      isRtl
        ? `${record.student_name} سے ${formatPKR(parsedAmt)} وصول ہو گئے`
        : `Collected ${formatPKR(parsedAmt)} from ${record.student_name}`,
      () => {
        updateFeeRecordAmount(record.id, prev.amount, schoolId);
        updateFeeStatus(record.id, prev.status, prev.payment_method, prev.transaction_id, schoolId);
        onRefresh();
      }
    );
  };

  const handleRevertPaid = (rec: FeeRecord) => {
    const prev = { ...rec };
    updateFeeStatus(rec.id, "UNPAID", undefined, undefined, schoolId);
    onRefresh();
    onToast(
      isRtl ? `${rec.student_name} کی فیس غیر ادا شدہ کر دی گئی` : `Reverted ${rec.student_name} to Unpaid`,
      () => {
        updateFeeStatus(rec.id, "PAID", prev.payment_method || "CASH", prev.transaction_id, schoolId);
        onRefresh();
      }
    );
  };

  const handleGenerateMissing = () => {
    const res = generateMonthlyFeeVouchers(schoolId, feeMonth, feeYear);
    onRefresh();
    onToast(
      isRtl
        ? `${res.createdCount} نئے فیس واؤچر بنائے گئے`
        : `Generated ${res.createdCount} voucher${res.createdCount === 1 ? "" : "s"} for ${feeMonth}`
    );
  };

  const handleBulkRemindExecute = () => {
    setBulkRemindConfirm(false);
    const unpaidWithPhone = summary.unpaidList.filter((r) => Boolean(r.parent_whatsapp));
    if (unpaidWithPhone.length > 0) {
      const firstUrl = getFeeReminderWhatsAppUrl({
        parentPhone: unpaidWithPhone[0].parent_whatsapp || "",
        studentName: unpaidWithPhone[0].student_name || "Student",
        amount: unpaidWithPhone[0].amount,
        month: unpaidWithPhone[0].month,
        year: unpaidWithPhone[0].year,
        className: unpaidWithPhone[0].class_name,
        rollNo: unpaidWithPhone[0].roll_no,
        schoolName: school?.name || "School",
        paymentPhone: school?.jazzcash_number || school?.easypaisa_number,
        bankInfo: school?.bank_name && school?.bank_account_number ? `${school.bank_name} ${school.bank_account_number}` : undefined,
      });
      window.open(firstUrl, "_blank", "noopener,noreferrer");
    }
    onToast(
      isRtl
        ? `${unpaidWithPhone.length} والدین کے لیے واٹس ایپ یاددہانی تیار ہے`
        : `Opened WhatsApp reminder queue (${unpaidWithPhone.length} parent contacts)`
    );
  };

  const getBadgeStyle = (st: FeeStatus) => {
    switch (st) {
      case "PAID":
        return "bg-[#ECFDF5] text-[#059669] border-emerald-200";
      case "PENDING_VERIFICATION":
        return "bg-amber-50 text-amber-800 border-amber-200";
      default:
        return "bg-rose-50 text-rose-700 border-rose-200";
    }
  };

  return (
    <div className="space-y-6">
      {/* Header + Settings Link */}
      <Reveal index={0}>
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <Eyebrow>{isRtl ? "فیس مینجمنٹ و وصولی" : "FEE MANAGEMENT"}</Eyebrow>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#052E2B] mt-1">
              {isRtl ? `${feeMonth} ${feeYear} کی فیسیں` : `${feeMonth} ${feeYear} Fee Register`}
            </h1>
            <p className="text-sm text-[#5B6B66] mt-1 tabular-nums">
              {isRtl
                ? `${summary.totalInvoices} واؤچرز · ${summary.recoveryPct}% وصولی مکمل`
                : `${summary.totalInvoices} issued invoices · ${summary.recoveryPct}% collected of ${formatPKR(summary.totalDuePKR)}`}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {summary.unpaidList.length > 0 && (
              <button
                type="button"
                onClick={() => setBulkRemindConfirm(true)}
                className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[44px] rounded-full bg-white hover:bg-[#ECFDF5] border border-emerald-200 text-sm font-semibold text-[#052E2B] transition-colors cursor-pointer"
              >
                <MessageCircle className="w-4 h-4 text-[#059669]" />
                <span>
                  {isRtl
                    ? `سب کو یاددہانی (${summary.unpaidList.length})`
                    : `Remind all unpaid (${summary.unpaidList.length})`}
                </span>
              </button>
            )}

            <button
              type="button"
              onClick={onOpenSettings}
              className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[44px] rounded-full bg-white hover:bg-[#ECFDF5] border border-emerald-200 text-sm font-semibold text-[#052E2B] transition-colors cursor-pointer"
            >
              <Settings className="w-4 h-4 text-[#059669]" />
              <span>{isRtl ? "ادائیگی اکاؤنٹس و اسٹرکچر" : "Accounts & fee rules"}</span>
            </button>
          </div>
        </div>
      </Reveal>

      {/* Flag Missing Invoices Notice (Zero silent mismatch) */}
      {missingVoucherStudents.length > 0 && (
        <Reveal index={1}>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-3xl bg-[#ECFDF5] border border-emerald-200 text-[#052E2B]">
            <div className="flex items-start gap-3">
              <AlertCircle className="w-5 h-5 text-[#059669] flex-shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-bold">
                  {isRtl
                    ? `${missingVoucherStudents.length} فعال طلباء کے اس ماہ کے واؤچر نہیں بنے`
                    : `${missingVoucherStudents.length} active student${missingVoucherStudents.length > 1 ? "s have" : " has"} no invoice for ${feeMonth}`}
                </p>
                <p className="text-xs text-[#5B6B66]">
                  {isRtl
                    ? "تمام فعال طلباء کو اس ماہ کی فہرست میں شامل کرنے کے لیے واؤچر بنائیں۔"
                    : "Generate missing monthly invoices so recovery KPIs reflect 100% of enrolled students."}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleGenerateMissing}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 min-h-[44px] rounded-full bg-[#059669] hover:bg-[#047857] text-white text-xs font-bold flex-shrink-0 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>{isRtl ? "واؤچرز بنائیں" : "Generate missing vouchers"}</span>
            </button>
          </div>
        </Reveal>
      )}

      {/* 4 Single-Denominator KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <Reveal index={2}>
          <SectionCard>
            <Eyebrow>{isRtl ? "کل واجب الادا" : "TOTAL INVOICED"}</Eyebrow>
            <p className="text-2xl font-bold text-[#052E2B] mt-2 tabular-nums">
              {formatPKR(summary.totalDuePKR)}
            </p>
            <p className="text-xs text-[#5B6B66] mt-1 tabular-nums">
              <CountUp value={summary.totalInvoices} /> {isRtl ? "واؤچرز" : "student vouchers"}
            </p>
          </SectionCard>
        </Reveal>

        <Reveal index={3}>
          <SectionCard>
            <Eyebrow>{isRtl ? "وصول شدہ" : "COLLECTED"}</Eyebrow>
            <p className="text-2xl font-bold text-[#059669] mt-2 tabular-nums">
              {formatPKR(summary.collectedPKR)}
            </p>
            <p className="text-xs text-[#5B6B66] mt-1 tabular-nums">
              <CountUp value={summary.paidCount} /> {isRtl ? "ادا شدہ" : "paid"} ({summary.recoveryPct}%)
            </p>
          </SectionCard>
        </Reveal>

        <Reveal index={4}>
          <SectionCard>
            <Eyebrow>{isRtl ? "تصدیق باقی" : "PENDING APPROVAL"}</Eyebrow>
            <p className="text-2xl font-bold text-amber-700 mt-2 tabular-nums">
              {formatPKR(summary.pendingPKR)}
            </p>
            <p className="text-xs text-[#5B6B66] mt-1 tabular-nums">
              <CountUp value={summary.pendingCount} /> {isRtl ? "رسیدیں زیرِ جائزہ" : "slips to review"}
            </p>
          </SectionCard>
        </Reveal>

        <Reveal index={5}>
          <SectionCard>
            <Eyebrow>{isRtl ? "باقی رقم" : "UNPAID BALANCE"}</Eyebrow>
            <p className="text-2xl font-bold text-rose-700 mt-2 tabular-nums">
              {formatPKR(summary.unpaidPKR)}
            </p>
            <p className="text-xs text-[#5B6B66] mt-1 tabular-nums">
              <CountUp value={summary.unpaidCount} /> {isRtl ? "بقایا واؤچرز" : "unpaid / rejected"}
            </p>
          </SectionCard>
        </Reveal>
      </div>

      {/* Aging Buckets + Class Collection Bars */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <Reveal index={6} className="lg:col-span-5">
          <SectionCard className="h-full space-y-4">
            <div>
              <Eyebrow>{isRtl ? "بقایا مدت" : "AGING BUCKETS"}</Eyebrow>
              <h2 className="text-base font-bold text-[#052E2B] mt-0.5">
                {isRtl ? "تاخیر کے حساب سے بقایا" : "Overdue breakdown"}
              </h2>
            </div>
            <div className="space-y-3">
              {[
                {
                  label: isRtl ? "موجودہ ماہ" : "Current month",
                  data: agingBuckets.cur,
                  pill: "bg-[#ECFDF5] text-[#059669]",
                },
                {
                  label: isRtl ? "30 دن پرانے" : "30 days overdue",
                  data: agingBuckets.d30,
                  pill: "bg-amber-50 text-amber-800",
                },
                {
                  label: isRtl ? "60+ دن پرانے" : "60+ days overdue",
                  data: agingBuckets.d60,
                  pill: "bg-rose-50 text-rose-700",
                },
              ].map((b) => (
                <div
                  key={b.label}
                  className="flex items-center justify-between gap-3 p-3 rounded-2xl bg-[#F6FAF8] border border-emerald-100"
                >
                  <div>
                    <p className="text-sm font-semibold text-[#052E2B]">{b.label}</p>
                    <p className="text-xs text-[#5B6B66] tabular-nums">
                      {b.data.count} {isRtl ? "واؤچرز" : "invoices"}
                    </p>
                  </div>
                  <span className={`px-3 py-1 rounded-full text-xs font-bold tabular-nums ${b.pill}`}>
                    {formatPKR(b.data.amount)}
                  </span>
                </div>
              ))}
            </div>
          </SectionCard>
        </Reveal>

        <Reveal index={7} className="lg:col-span-7">
          <SectionCard className="h-full space-y-4">
            <div>
              <Eyebrow>{isRtl ? "کلاس وار وصولی" : "BY CLASS"}</Eyebrow>
              <h2 className="text-base font-bold text-[#052E2B] mt-0.5">
                {isRtl ? `${feeMonth} کلاس ریکوری` : `${feeMonth} class recovery`}
              </h2>
            </div>
            {classCollectionBars.length === 0 ? (
              <EmptyState
                title={isRtl ? "کوئی کلاس ڈیٹا نہیں" : "No classes found"}
                description={isRtl ? "پہلے کلاسز شامل کریں۔" : "Add classes to view collection breakdown."}
              />
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {classCollectionBars.map(({ cls, total, paid, pct }) => (
                  <div
                    key={cls.id}
                    className="p-3 rounded-2xl bg-[#F6FAF8] border border-emerald-100 space-y-2"
                  >
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-[#052E2B]">
                        {cls.name} ({cls.section})
                      </span>
                      <span className="font-bold text-[#059669] tabular-nums">{pct}%</span>
                    </div>
                    <div className="h-2 rounded-full bg-emerald-100 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[#059669]"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <p className="text-xs text-[#5B6B66] tabular-nums">
                      {formatPKR(paid)} / {formatPKR(total)}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </SectionCard>
        </Reveal>
      </div>

      {/* Consolidated Pending Verifications Queue (Only 1 place — no duplicate banner + row!) */}
      {summary.pendingList.length > 0 && (
        <Reveal index={8}>
          <SectionCard className="border-amber-200 bg-amber-50/30">
            <div className="flex items-center justify-between gap-3 mb-4">
              <div>
                <Eyebrow>{isRtl ? "فوری تصدیق درکار" : "PENDING VERIFICATION QUEUE"}</Eyebrow>
                <h2 className="text-lg font-bold text-[#052E2B] mt-0.5">
                  {isRtl
                    ? `${summary.pendingList.length} والدین کی بھیجی گئی ادائیگیاں`
                    : `${summary.pendingList.length} parent submission${summary.pendingList.length > 1 ? "s" : ""} waiting review`}
                </h2>
              </div>
            </div>

            <div className="space-y-2.5">
              {summary.pendingList.map((rec) => (
                <div
                  key={rec.id}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-2xl bg-white border border-amber-200/80"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm font-bold text-[#052E2B]">{rec.student_name}</p>
                      <span className="px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-800 text-xs font-semibold">
                        {rec.class_name} ({rec.section})
                      </span>
                      <span className="text-sm font-bold text-[#059669] tabular-nums">
                        {formatPKR(rec.amount)}
                      </span>
                    </div>
                    <p className="text-xs text-[#5B6B66] tabular-nums">
                      {humanizeMethod(rec.submitted_method, isRtl)} ·{" "}
                      {isRtl ? "حوالہ نمبر:" : "Ref:"}{" "}
                      <strong className="text-[#052E2B]">
                        {rec.submitted_reference || "—"}
                      </strong>
                      {rec.submitted_note ? ` · ${rec.submitted_note}` : ""}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 flex-shrink-0">
                    <button
                      type="button"
                      onClick={() => handleApprove(rec)}
                      className="inline-flex items-center gap-1.5 px-4 py-2 min-h-[44px] rounded-full bg-[#059669] hover:bg-[#047857] text-white text-xs font-bold cursor-pointer"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      <span>{isRtl ? "منظور کریں" : "Approve"}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setRejectModal({ record: rec, reason: "" })}
                      className="inline-flex items-center gap-1.5 px-4 py-2 min-h-[44px] rounded-full bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-bold cursor-pointer"
                    >
                      <XCircle className="w-4 h-4" />
                      <span>{isRtl ? "مسترد" : "Reject"}</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </SectionCard>
        </Reveal>
      )}

      {/* Filter & Search Toolbar */}
      <Reveal index={9}>
        <SectionCard padding="p-4">
          <div className="flex flex-col gap-3">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
              <div className="overflow-x-auto scrollbar-none pb-1 lg:pb-0">
                <SlidingTabs
                  layoutId="feesStatusSlidingTabs"
                  value={statusFilter}
                  onChange={(val) => {
                    setStatusFilter(val);
                    setPage(1);
                  }}
                  options={[
                    { value: "ALL", label: isRtl ? "سب" : "All", count: summary.totalInvoices },
                    { value: "UNPAID", label: isRtl ? "واجب الادا" : "Unpaid", count: summary.unpaidCount },
                    { value: "PENDING_VERIFICATION", label: isRtl ? "منظوری باقی" : "Pending approval", count: summary.pendingCount },
                    { value: "PAID", label: isRtl ? "ادا شدہ" : "Paid", count: summary.paidCount },
                  ]}
                />
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={feeMonth}
                  onChange={(e) => {
                    onMonthYearChange(e.target.value, feeYear);
                    setPage(1);
                  }}
                  aria-label="Fee month"
                  className="px-4 min-h-[44px] rounded-full bg-[#F6FAF8] border border-emerald-200 text-sm font-semibold text-[#052E2B]"
                >
                  {MONTHS.map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </select>

                <select
                  value={feeYear}
                  onChange={(e) => {
                    onMonthYearChange(feeMonth, Number(e.target.value));
                    setPage(1);
                  }}
                  aria-label="Fee year"
                  className="px-4 min-h-[44px] rounded-full bg-[#F6FAF8] border border-emerald-200 text-sm font-semibold text-[#052E2B] tabular-nums"
                >
                  {[feeYear - 1, feeYear, feeYear + 1].map((y) => (
                    <option key={y} value={y}>
                      {y}
                    </option>
                  ))}
                </select>

                <select
                  value={classFilter}
                  onChange={(e) => {
                    setClassFilter(e.target.value);
                    setPage(1);
                  }}
                  aria-label="Filter by class"
                  className="px-4 min-h-[44px] rounded-full bg-[#F6FAF8] border border-emerald-200 text-sm font-semibold text-[#052E2B]"
                >
                  <option value="ALL">{isRtl ? "تمام کلاسز" : "All classes"}</option>
                  {classes.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} ({c.section})
                    </option>
                  ))}
                </select>

                <div className="relative flex-1 sm:w-56">
                  <Search className="w-4 h-4 text-[#059669] absolute start-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => {
                      setSearchQuery(e.target.value);
                      setPage(1);
                    }}
                    placeholder={isRtl ? "نام، رول نمبر یا ٹرانزیکشن…" : "Search student, roll, ref…"}
                    className="w-full ps-10 pe-4 min-h-[44px] rounded-full bg-[#F6FAF8] border border-emerald-200 text-sm text-[#052E2B] focus:outline-none focus:border-[#059669]"
                  />
                </div>
              </div>
            </div>
          </div>
        </SectionCard>
      </Reveal>

      {/* Main Fee Ledger Table */}
      <Reveal index={10}>
        <SectionCard padding="p-0 overflow-hidden">
          {filteredRows.length === 0 ? (
            <div className="p-6">
              <EmptyState
                icon={<Wallet className="w-6 h-6" />}
                title={isRtl ? "اس فلٹر میں کوئی فیس واؤچر نہیں" : "No invoices match this view"}
                description={
                  monthRecords.length === 0
                    ? isRtl
                      ? `${feeMonth} ${feeYear} کے لیے ابھی واؤچرز جاری نہیں ہوئے۔`
                      : `No invoices generated for ${feeMonth} ${feeYear} yet.`
                    : isRtl
                    ? "تلاش یا اسٹیٹس فلٹر تبدیل کریں۔"
                    : "Try switching your class, status, or search term."
                }
                actionLabel={
                  monthRecords.length === 0
                    ? isRtl
                      ? "واؤچرز بنائیں"
                      : `Generate ${feeMonth} vouchers`
                    : isRtl
                    ? "فلٹر صاف کریں"
                    : "Reset filters"
                }
                onAction={() => {
                  if (monthRecords.length === 0) {
                    handleGenerateMissing();
                  } else {
                    setStatusFilter("ALL");
                    setClassFilter("ALL");
                    setSearchQuery("");
                    setPage(1);
                  }
                }}
              />
            </div>
          ) : (
            <>
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-start border-collapse">
                  <thead className="sticky top-0 z-10 bg-[#F6FAF8] border-b border-emerald-100 text-xs uppercase tracking-[0.06em] text-[#5B6B66]">
                    <tr>
                      <th className="py-3.5 px-5 font-bold text-start">
                        <button
                          type="button"
                          onClick={() => handleSort("name")}
                          className="inline-flex items-center gap-1.5 hover:text-[#052E2B] cursor-pointer"
                        >
                          <span>{isRtl ? "طالب علم" : "Student"}</span>
                          <ArrowUpDown className="w-3.5 h-3.5" />
                        </button>
                      </th>
                      <th className="py-3.5 px-4 font-bold text-start">
                        {isRtl ? "کلاس" : "Class"}
                      </th>
                      <th className="py-3.5 px-4 font-bold text-start">
                        <button
                          type="button"
                          onClick={() => handleSort("amount")}
                          className="inline-flex items-center gap-1.5 hover:text-[#052E2B] cursor-pointer"
                        >
                          <span>{isRtl ? "رقم" : "Fee amount"}</span>
                          <ArrowUpDown className="w-3.5 h-3.5" />
                        </button>
                      </th>
                      <th className="py-3.5 px-4 font-bold text-start">
                        <button
                          type="button"
                          onClick={() => handleSort("status")}
                          className="inline-flex items-center gap-1.5 hover:text-[#052E2B] cursor-pointer"
                        >
                          <span>{isRtl ? "اسٹیٹس" : "Status"}</span>
                          <ArrowUpDown className="w-3.5 h-3.5" />
                        </button>
                      </th>
                      <th className="py-3.5 px-4 font-bold text-start">
                        {isRtl ? "ادائیگی تفصیل" : "Payment details"}
                      </th>
                      <th className="py-3.5 px-5 font-bold text-end">
                        {isRtl ? "اقدامات" : "Actions"}
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-emerald-100/70">
                    {paginatedRows.map((rec) => {
                      const waUrl = getFeeReminderWhatsAppUrl({
                        parentPhone: rec.parent_whatsapp || "",
                        studentName: rec.student_name || "Student",
                        amount: rec.amount,
                        month: rec.month,
                        year: rec.year,
                        className: rec.class_name,
                        rollNo: rec.roll_no,
                        schoolName: school?.name || "School",
                        paymentPhone: school?.jazzcash_number || school?.easypaisa_number,
                        bankInfo: school?.bank_name && school?.bank_account_number ? `${school.bank_name} ${school.bank_account_number}` : undefined,
                      });
                      return (
                        <tr key={rec.id} className="group hover:bg-[#F6FAF8] transition-colors">
                          <td className="py-3.5 px-5">
                            <p className="text-sm font-semibold text-[#052E2B]">{rec.student_name}</p>
                            <p className="text-xs text-[#5B6B66] tabular-nums">
                              Roll #{rec.roll_no} · {rec.parent_whatsapp}
                            </p>
                          </td>
                          <td className="py-3.5 px-4 text-xs font-medium text-[#052E2B]">
                            {rec.class_name} ({rec.section})
                          </td>
                          <td className="py-3.5 px-4 text-sm font-bold text-[#052E2B] tabular-nums">
                            {formatPKR(rec.amount)}
                          </td>
                          <td className="py-3.5 px-4">
                            <span
                              className={`inline-flex px-3 py-1 rounded-full border text-xs font-bold ${getBadgeStyle(
                                rec.status
                              )}`}
                            >
                              {humanizeStatus(rec.status, isRtl)}
                            </span>
                          </td>
                          <td className="py-3.5 px-4 text-xs text-[#5B6B66] tabular-nums">
                            {rec.status === "PAID" ? (
                              <span>
                                {humanizeMethod(rec.payment_method, isRtl)}
                                {rec.transaction_id ? ` · ${rec.transaction_id}` : ""}
                              </span>
                            ) : rec.status === "PENDING_VERIFICATION" ? (
                              <span>
                                {humanizeMethod(rec.submitted_method, isRtl)} ·{" "}
                                {rec.submitted_reference || "Submitted"}
                              </span>
                            ) : rec.rejection_reason ? (
                              <span className="text-rose-700">{rec.rejection_reason}</span>
                            ) : (
                              <span>—</span>
                            )}
                          </td>
                          <td className="py-3.5 px-5 text-end">
                            <div className="inline-flex items-center justify-end gap-1.5">
                              {rec.status === "PAID" ? (
                                <button
                                  type="button"
                                  onClick={() => handleRevertPaid(rec)}
                                  title={isRtl ? "واپس غیر ادا شدہ کریں" : "Revert to unpaid"}
                                  className="inline-flex items-center gap-1 px-3 py-2 min-h-[44px] rounded-full border border-emerald-200 bg-white hover:bg-rose-50 hover:text-rose-700 text-xs font-semibold text-[#5B6B66] transition-colors cursor-pointer"
                                >
                                  <RotateCcw className="w-3.5 h-3.5" />
                                  <span>{isRtl ? "واپس" : "Revert"}</span>
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() =>
                                    setCollectModal({
                                      record: rec,
                                      amountStr: String(rec.amount),
                                      method: rec.submitted_method || "CASH",
                                      txnId: rec.submitted_reference || "",
                                    })
                                  }
                                  className="inline-flex items-center gap-1.5 px-4 py-2 min-h-[44px] rounded-full bg-[#059669] hover:bg-[#047857] text-white text-xs font-bold transition-colors cursor-pointer"
                                >
                                  <Wallet className="w-3.5 h-3.5" />
                                  <span>{isRtl ? "فیس وصول کریں" : "Collect"}</span>
                                </button>
                              )}

                              <button
                                type="button"
                                onClick={() => setReceiptRecord(rec)}
                                title={isRtl ? "پرنٹ سلپ" : "Print slip"}
                                className="min-h-[44px] min-w-[44px] rounded-full border border-emerald-200 bg-white hover:bg-[#ECFDF5] text-[#052E2B] inline-flex items-center justify-center transition-colors cursor-pointer"
                              >
                                <Printer className="w-4 h-4 text-[#059669]" />
                              </button>

                              {rec.status !== "PAID" && (
                                <a
                                  href={waUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  title={isRtl ? "واٹس ایپ یاددہانی" : "WhatsApp reminder"}
                                  className="min-h-[44px] min-w-[44px] rounded-full border border-emerald-200 bg-[#ECFDF5] hover:bg-[#059669] text-[#059669] hover:text-white inline-flex items-center justify-center transition-colors"
                                >
                                  <MessageCircle className="w-4 h-4" />
                                </a>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Mobile Card List */}
              <div className="md:hidden divide-y divide-emerald-100">
                {paginatedRows.map((rec) => {
                  const waUrl = getFeeReminderWhatsAppUrl({
                    parentPhone: rec.parent_whatsapp || "",
                    studentName: rec.student_name || "Student",
                    amount: rec.amount,
                    month: rec.month,
                    year: rec.year,
                    className: rec.class_name,
                    rollNo: rec.roll_no,
                    schoolName: school?.name || "School",
                    paymentPhone: school?.jazzcash_number || school?.easypaisa_number,
                    bankInfo: school?.bank_name && school?.bank_account_number ? `${school.bank_name} ${school.bank_account_number}` : undefined,
                  });
                  return (
                    <div key={rec.id} className="p-4 space-y-3 bg-white">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="text-sm font-bold text-[#052E2B]">{rec.student_name}</p>
                          <p className="text-xs text-[#5B6B66] tabular-nums">
                            {rec.class_name} ({rec.section}) · Roll #{rec.roll_no}
                          </p>
                        </div>
                        <span
                          className={`px-2.5 py-1 rounded-full border text-xs font-bold ${getBadgeStyle(
                            rec.status
                          )}`}
                        >
                          {humanizeStatus(rec.status, isRtl)}
                        </span>
                      </div>
                      <div className="flex items-center justify-between text-sm">
                        <span className="font-bold text-[#052E2B] tabular-nums">
                          {formatPKR(rec.amount)}
                        </span>
                        <span className="text-xs text-[#5B6B66] tabular-nums">
                          {rec.status === "PAID"
                            ? humanizeMethod(rec.payment_method, isRtl)
                            : rec.parent_whatsapp}
                        </span>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {rec.status === "PAID" ? (
                          <button
                            type="button"
                            onClick={() => handleRevertPaid(rec)}
                            className="flex-1 min-h-[44px] rounded-full border border-emerald-200 text-xs font-semibold text-[#5B6B66] cursor-pointer"
                          >
                            {isRtl ? "واپس غیر ادا شدہ" : "Revert unpaid"}
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() =>
                              setCollectModal({
                                record: rec,
                                amountStr: String(rec.amount),
                                method: rec.submitted_method || "CASH",
                                txnId: rec.submitted_reference || "",
                              })
                            }
                            className="flex-1 min-h-[44px] rounded-full bg-[#059669] text-white text-xs font-bold cursor-pointer"
                          >
                            {isRtl ? "فیس وصول کریں" : "Collect"}
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => setReceiptRecord(rec)}
                          className="min-h-[44px] min-w-[44px] rounded-full border border-emerald-200 flex items-center justify-center text-[#059669] cursor-pointer"
                        >
                          <Printer className="w-4 h-4" />
                        </button>
                        {rec.status !== "PAID" && (
                          <a
                            href={waUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="min-h-[44px] min-w-[44px] rounded-full bg-[#ECFDF5] flex items-center justify-center text-[#059669]"
                          >
                            <MessageCircle className="w-4 h-4" />
                          </a>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              {filteredRows.length > PAGE_SIZE && (
                <div className="p-4 border-t border-emerald-100">
                  <PaginationControls
                    currentPage={safePage}
                    totalItems={filteredRows.length}
                    pageSize={PAGE_SIZE}
                    onPageChange={setPage}
                  />
                </div>
              )}
            </>
          )}
        </SectionCard>
      </Reveal>

      {/* Collect Payment Modal (replaces -500/+500 quick adjust buttons) */}
      <ModalShell
        open={Boolean(collectModal)}
        onClose={() => setCollectModal(null)}
        eyebrow={isRtl ? "فیس وصولی" : "COLLECT PAYMENT"}
        title={
          collectModal
            ? `${collectModal.record.student_name} · ${collectModal.record.month}`
            : ""
        }
      >
        {collectModal && (
          <form onSubmit={handleCollectSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-bold uppercase tracking-[0.06em] text-[#5B6B66] mb-1.5">
                {isRtl ? "رقم (PKR)" : "Amount (PKR)"}
              </label>
              <input
                type="number"
                min={0}
                required
                value={collectModal.amountStr}
                onChange={(e) =>
                  setCollectModal({ ...collectModal, amountStr: e.target.value })
                }
                className="w-full px-4 min-h-[44px] rounded-full bg-[#F6FAF8] border border-emerald-200 text-sm font-bold text-[#052E2B] tabular-nums focus:outline-none focus:border-[#059669]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-[0.06em] text-[#5B6B66] mb-1.5">
                {isRtl ? "ادائیگی کا طریقہ" : "Payment method"}
              </label>
              <div className="grid grid-cols-2 gap-2">
                {(["CASH", "EASYPAISA", "JAZZCASH", "BANK_TRANSFER"] as PaymentMethod[]).map(
                  (method) => (
                    <button
                      key={method}
                      type="button"
                      onClick={() => setCollectModal({ ...collectModal, method })}
                      className={`px-3 py-2.5 min-h-[44px] rounded-full text-xs font-bold border transition-colors cursor-pointer ${
                        collectModal.method === method
                          ? "bg-[#059669] text-white border-[#059669]"
                          : "bg-white text-[#052E2B] border-emerald-200 hover:bg-[#ECFDF5]"
                      }`}
                    >
                      {humanizeMethod(method, isRtl)}
                    </button>
                  )
                )}
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-[0.06em] text-[#5B6B66] mb-1.5">
                {isRtl ? "ٹرانزیکشن / رسید نمبر (اختیاری)" : "Transaction reference (optional)"}
              </label>
              <input
                type="text"
                value={collectModal.txnId}
                onChange={(e) =>
                  setCollectModal({ ...collectModal, txnId: e.target.value })
                }
                placeholder={isRtl ? "مثال: JC-882419" : "e.g. JC-882419"}
                className="w-full px-4 min-h-[44px] rounded-full bg-[#F6FAF8] border border-emerald-200 text-sm text-[#052E2B] focus:outline-none focus:border-[#059669]"
              />
            </div>

            <div className="flex justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setCollectModal(null)}
                className="px-5 py-2.5 min-h-[44px] rounded-full border border-emerald-200 text-sm font-semibold text-[#052E2B] cursor-pointer"
              >
                {isRtl ? "منسوخ" : "Cancel"}
              </button>
              <button
                type="submit"
                className="px-5 py-2.5 min-h-[44px] rounded-full bg-[#059669] hover:bg-[#047857] text-white text-sm font-bold cursor-pointer"
              >
                {isRtl ? "وصولی محفوظ کریں" : "Confirm collection"}
              </button>
            </div>
          </form>
        )}
      </ModalShell>

      {/* Reject Submission Modal */}
      <ModalShell
        open={Boolean(rejectModal)}
        onClose={() => setRejectModal(null)}
        eyebrow={isRtl ? "ادائیگی مسترد کریں" : "REJECT SUBMISSION"}
        title={rejectModal ? rejectModal.record.student_name || "Student" : ""}
      >
        {rejectModal && (
          <form onSubmit={handleRejectConfirm} className="space-y-4">
            <div>
              <label className="block text-xs font-bold uppercase tracking-[0.06em] text-[#5B6B66] mb-1.5">
                {isRtl ? "وجہ تحریر کریں" : "Reason for parent"}
              </label>
              <input
                type="text"
                required
                value={rejectModal.reason}
                onChange={(e) =>
                  setRejectModal({ ...rejectModal, reason: e.target.value })
                }
                placeholder={
                  isRtl
                    ? "مثال: ٹرانزیکشن آئی ڈی غلط یا نامکمل ہے"
                    : "e.g. Transaction reference did not match bank statement"
                }
                className="w-full px-4 min-h-[44px] rounded-full bg-[#F6FAF8] border border-emerald-200 text-sm text-[#052E2B] focus:outline-none focus:border-[#059669]"
              />
            </div>
            <div className="flex justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setRejectModal(null)}
                className="px-5 py-2.5 min-h-[44px] rounded-full border border-emerald-200 text-sm font-semibold text-[#052E2B] cursor-pointer"
              >
                {isRtl ? "منسوخ" : "Cancel"}
              </button>
              <button
                type="submit"
                className="px-5 py-2.5 min-h-[44px] rounded-full bg-rose-600 hover:bg-rose-700 text-white text-sm font-bold cursor-pointer"
              >
                {isRtl ? "مسترد کریں" : "Reject submission"}
              </button>
            </div>
          </form>
        )}
      </ModalShell>

      {/* Bulk Remind Confirmation */}
      <ConfirmDialog
        open={bulkRemindConfirm}
        title={isRtl ? "واٹس ایپ فیس یاددہانی" : "Send bulk fee reminders?"}
        message={
          isRtl
            ? `یہ عمل ${feeMonth} ${feeYear} کے ${summary.unpaidList.length} غیر ادا شدہ والدین کے لیے واٹس ایپ یاددہانی شروع کرے گا۔`
            : `This will prepare WhatsApp fee reminders for ${summary.unpaidList.length} unpaid student account${summary.unpaidList.length === 1 ? "" : "s"} in ${feeMonth} ${feeYear}.`
        }
        confirmLabel={isRtl ? "یاددہانی بھیجیں" : "Proceed"}
        cancelLabel={isRtl ? "منسوخ" : "Cancel"}
        onConfirm={handleBulkRemindExecute}
        onCancel={() => setBulkRemindConfirm(false)}
      />

      {/* Receipt Print Modal */}
      {receiptRecord && (
        <FeeReceiptModal
          record={receiptRecord}
          school={school}
          isRtl={isRtl}
          onClose={() => setReceiptRecord(null)}
        />
      )}
    </div>
  );
}
