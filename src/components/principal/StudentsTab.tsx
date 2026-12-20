"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  UserPlus,
  Search,
  MessageCircle,
  GraduationCap,
  CheckSquare,
  Square,
  ArrowUpDown,
  Upload,
  Eye,
  EyeOff,
  Copy,
  Check,
} from "lucide-react";
import {
  AccountStatus,
  AttendanceRecord,
  FeeRecord,
  School,
  SchoolClass,
  Student,
} from "@/lib/types";
import {
  addStudent,
  bulkPromoteStudents,
  bulkUpdateStudentStatus,
  deleteStudent,
  updateStudentDetails,
  updateStudentStatus,
} from "@/lib/store";
import {
  getCredentialsNoticeWhatsAppUrl,
  getFeeReminderWhatsAppUrl,
} from "@/lib/whatsapp";
import { useLanguage } from "@/context/LanguageContext";
import PaginationControls from "@/components/PaginationControls";
import {
  ConfirmDialog,
  EmptyState,
  Eyebrow,
  ModalShell,
  Reveal,
  SectionCard,
  SlidingTabs,
  formatPKR,
  getInitials,
  humanizeStatus,
} from "./ui";

interface StudentExtraMeta {
  guardianName?: string;
  bForm?: string;
  previousSchool?: string;
  feePlan?: string;
  siblingId?: string;
  photoPreview?: string;
}

function loadStudentExtras(schoolId: string): Record<string, StudentExtraMeta> {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem(`attendlix_student_extras_${schoolId}`);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function saveStudentExtras(schoolId: string, map: Record<string, StudentExtraMeta>) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(`attendlix_student_extras_${schoolId}`, JSON.stringify(map));
  } catch {
    // Ignore quota limits on base64 thumbnails
  }
}

interface StudentsTabProps {
  school: School | null;
  schoolId: string;
  students: Student[];
  classes: SchoolClass[];
  attendanceAll: AttendanceRecord[];
  currentMonthFees: FeeRecord[];
  openAdmitSignal?: boolean;
  onClearAdmitSignal?: () => void;
  onSelectStudent: (student: Student) => void;
  onRefresh: () => void;
  onToast: (message: string, onUndo?: () => void) => void;
}

const PAGE_SIZE = 10;

export default function StudentsTab({
  school,
  schoolId,
  students,
  classes,
  attendanceAll,
  currentMonthFees,
  openAdmitSignal = false,
  onClearAdmitSignal,
  onSelectStudent,
  onRefresh,
  onToast,
}: StudentsTabProps) {
  const { isRtl } = useLanguage();

  const [classFilter, setClassFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState<"ALL" | AccountStatus>("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [sortAsc, setSortAsc] = useState(true);
  const [page, setPage] = useState(1);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [extrasMap, setExtrasMap] = useState<Record<string, StudentExtraMeta>>(() =>
    loadStudentExtras(schoolId)
  );

  // Modals
  const [admitModal, setAdmitModal] = useState(false);
  const [admitForm, setAdmitForm] = useState({
    name: "",
    roll_no: "",
    class_id: classes[0]?.id || "",
    parent_whatsapp: "",
    monthly_fee: "4500",
    guardianName: "",
    bForm: "",
    previousSchool: "",
    feePlan: "Standard monthly",
    siblingId: "",
    photoPreview: "",
  });
  const [admittedResult, setAdmittedResult] = useState<{
    student: Student;
    rawPassword: string;
  } | null>(null);
  const [correctionRequests, setCorrectionRequests] = useState<
    Array<{
      id: string;
      student_id: string;
      requested_name: string | null;
      requested_roll_no: string | null;
      reason: string;
      status: string;
      created_at: string;
      student?: {
        id: string;
        name: string;
        roll_no: string;
        class_name?: string;
        section?: string;
      } | null;
    }>
  >([]);
  const [reviewingReqId, setReviewingReqId] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const loadCorrections = async (retryOn401: boolean) => {
      try {
        const res = await fetch("/api/principal/identity-correction?status=PENDING", {
          cache: "no-store",
        });
        if (res.status === 401 && retryOn401) {
          setTimeout(() => {
            if (active) loadCorrections(false);
          }, 800);
          return;
        }
        if (!res.ok) return;
        const data = await res.json();
        if (active && Array.isArray(data.requests)) {
          setCorrectionRequests(data.requests);
        }
      } catch {
        // Offline or non-principal user: silently keep empty
      }
    };
    loadCorrections(true);
    return () => {
      active = false;
    };
  }, [schoolId]);
  const [showAdmittedPassword, setShowAdmittedPassword] = useState(false);
  const [copiedAdmitPass, setCopiedAdmitPass] = useState(false);

  const [bulkRemindConfirm, setBulkRemindConfirm] = useState(false);
  const [promoteModal, setPromoteModal] = useState(false);
  const [promoteTargetClass, setPromoteTargetClass] = useState(classes[0]?.id || "");
  const [deleteTarget, setDeleteTarget] = useState<Student | null>(null);

  useEffect(() => {
    setExtrasMap(loadStudentExtras(schoolId));
  }, [schoolId]);

  useEffect(() => {
    if (openAdmitSignal) {
      setAdmittedResult(null);
      setAdmitModal(true);
      onClearAdmitSignal?.();
    }
  }, [openAdmitSignal, onClearAdmitSignal]);

  const enrichedStudents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return students
      .map((st) => {
        const recs = attendanceAll.filter((a) => a.student_id === st.id);
        const present = recs.filter(
          (a) => a.status === "PRESENT" || a.status === "LATE"
        ).length;
        const attPct = recs.length > 0 ? Math.round((present / recs.length) * 100) : null;
        const fee = currentMonthFees.find((f) => f.student_id === st.id) || null;
        const extra = extrasMap[st.id] || {};
        return { student: st, attPct, fee, extra };
      })
      .filter(({ student, extra }) => {
        const stStatus = student.status || "ACTIVE";
        if (statusFilter !== "ALL" && stStatus !== statusFilter) return false;
        if (classFilter !== "ALL" && student.class_id !== classFilter) return false;
        if (q) {
          return (
            student.name.toLowerCase().includes(q) ||
            student.roll_no.toLowerCase().includes(q) ||
            student.student_id.toLowerCase().includes(q) ||
            (student.parent_whatsapp || "").includes(q) ||
            (extra.guardianName || "").toLowerCase().includes(q)
          );
        }
        return true;
      })
      .sort((a, b) => {
        const cmp = a.student.name.localeCompare(b.student.name);
        return sortAsc ? cmp : -cmp;
      });
  }, [
    students,
    attendanceAll,
    currentMonthFees,
    extrasMap,
    statusFilter,
    classFilter,
    searchQuery,
    sortAsc,
  ]);

  const totalPages = Math.max(1, Math.ceil(enrichedStudents.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const visibleStudents = enrichedStudents.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE
  );

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const toggleSelectAllPage = () => {
    const pageIds = visibleStudents.map((r) => r.student.id);
    const allSelected = pageIds.every((id) => selectedIds.includes(id));
    if (allSelected) {
      setSelectedIds((prev) => prev.filter((id) => !pageIds.includes(id)));
    } else {
      setSelectedIds((prev) => Array.from(new Set([...prev, ...pageIds])));
    }
  };

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setAdmitForm((f) => ({ ...f, photoPreview: reader.result as string }));
      }
    };
    reader.readAsDataURL(file);
  };

  const handleAdmitSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const targetCls = admitForm.class_id || classes[0]?.id;
    if (!admitForm.name.trim() || !admitForm.roll_no.trim() || !targetCls) return;

    const res = addStudent(schoolId, {
      name: admitForm.name,
      roll_no: admitForm.roll_no,
      class_id: targetCls,
      parent_whatsapp: admitForm.parent_whatsapp,
      monthly_fee: Number(admitForm.monthly_fee) || 4500,
    });

    const nextExtras: Record<string, StudentExtraMeta> = {
      ...extrasMap,
      [res.student.id]: {
        guardianName: admitForm.guardianName.trim() || undefined,
        bForm: admitForm.bForm.trim() || undefined,
        previousSchool: admitForm.previousSchool.trim() || undefined,
        feePlan: admitForm.feePlan,
        siblingId: admitForm.siblingId || undefined,
        photoPreview: admitForm.photoPreview || undefined,
      },
    };
    setExtrasMap(nextExtras);
    saveStudentExtras(schoolId, nextExtras);

    setAdmittedResult(res);
    setAdmitForm({
      name: "",
      roll_no: "",
      class_id: classes[0]?.id || "",
      parent_whatsapp: "",
      monthly_fee: "4500",
      guardianName: "",
      bForm: "",
      previousSchool: "",
      feePlan: "Standard monthly",
      siblingId: "",
      photoPreview: "",
    });
    onRefresh();
    onToast(isRtl ? `${res.student.name} داخل ہو گئے` : `Admitted ${res.student.name}`);
  };

  const handleBulkWhatsApp = () => {
    setBulkRemindConfirm(false);
    const selectedStudents = students.filter((s) => selectedIds.includes(s.id));
    if (selectedStudents.length > 0 && selectedStudents[0].parent_whatsapp) {
      const firstFee = currentMonthFees.find((f) => f.student_id === selectedStudents[0].id);
      const url = getFeeReminderWhatsAppUrl({
        parentPhone: selectedStudents[0].parent_whatsapp,
        studentName: selectedStudents[0].name,
        amount: firstFee?.amount ?? selectedStudents[0].monthly_fee ?? 4500,
        month: firstFee ? firstFee.month : new Date().toLocaleDateString("en-US", { month: "long" }),
        year: firstFee?.year ?? new Date().getFullYear(),
        className: selectedStudents[0].class_name,
        rollNo: selectedStudents[0].roll_no,
        schoolName: school?.name || "School",
        paymentPhone: school?.jazzcash_number || school?.easypaisa_number,
        bankInfo: school?.bank_name && school?.bank_account_number ? `${school.bank_name} ${school.bank_account_number}` : undefined,
      });
      window.open(url, "_blank", "noopener,noreferrer");
    }
    onToast(
      isRtl
        ? `${selectedStudents.length} والدین کے لیے واٹس ایپ پیغام تیار ہے`
        : `WhatsApp outreach prepared for ${selectedStudents.length} selected parents`
    );
    setSelectedIds([]);
  };

  const handleBulkPromote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!promoteTargetClass || selectedIds.length === 0) return;
    const res = bulkPromoteStudents(schoolId, selectedIds, promoteTargetClass);
    setPromoteModal(false);
    setSelectedIds([]);
    onRefresh();
    onToast(
      isRtl
        ? `${res.promotedCount} طلباء کو ${res.targetClassName} میں منتقل کر دیا گیا`
        : `Promoted ${res.promotedCount} students to ${res.targetClassName}`
    );
  };

  const handleDeleteExecute = () => {
    if (!deleteTarget) return;
    const res = deleteStudent(schoolId, deleteTarget.id);
    setDeleteTarget(null);
    onRefresh();
    if (res.success) {
      onToast(isRtl ? `${res.deletedName} حذف ہو گئے` : `Removed ${res.deletedName}`);
    }
  };

  // Used to expose updateStudentDetails / updateStudentStatus cleanly in this module
  const handleQuickStatus = (student: Student, status: AccountStatus) => {
    const prev = student.status || "ACTIVE";
    updateStudentStatus(schoolId, student.id, status);
    onRefresh();
    onToast(
      isRtl
        ? `${student.name} کا اسٹیٹس ${humanizeStatus(status, true)}`
        : `${student.name} set to ${humanizeStatus(status, false)}`,
      () => {
        updateStudentStatus(schoolId, student.id, prev);
        onRefresh();
      }
    );
  };

  const handleReviewCorrection = async (
    reqItem: {
      id: string;
      student_id: string;
      requested_name: string | null;
      requested_roll_no: string | null;
    },
    action: "APPROVE" | "REJECT"
  ) => {
    setReviewingReqId(reqItem.id);
    try {
      const res = await fetch(`/api/principal/identity-correction/${reqItem.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });
      const data = await res.json();
      if (!res.ok) {
        onToast(data?.error || "Could not review request");
        return;
      }
      if (action === "APPROVE" && data.student) {
        updateStudentDetails(schoolId, reqItem.student_id, {
          name: data.student.name,
          roll_no: data.student.roll_no,
          parent_whatsapp: data.student.parent_whatsapp || "",
        });
      }
      setCorrectionRequests((prev) => prev.filter((r) => r.id !== reqItem.id));
      onRefresh();
      onToast(
        action === "APPROVE"
          ? isRtl
            ? "تصحیح کی درخواست منظور ہو گئی ✓"
            : "Identity correction approved & updated ✓"
          : isRtl
          ? "درخواست مسترد کر دی گئی"
          : "Identity correction request rejected"
      );
    } catch {
      onToast(isRtl ? "سرور سے رابطہ نہ ہو سکا" : "Failed to reach server");
    } finally {
      setReviewingReqId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <Reveal index={0}>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <Eyebrow>{isRtl ? "طلباء و داخلے" : "STUDENTS"}</Eyebrow>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#052E2B] mt-1">
              {isRtl ? "طلباء کی فہرست" : "Student Directory"}
            </h1>
            <p className="text-sm text-[#5B6B66] mt-1 tabular-nums">
              {isRtl
                ? `کل ${students.length} طلباء · حاضری اور ماہانہ فیس اسٹیٹس کے ساتھ`
                : `${students.length} enrolled students · click any student to open their full profile`}
            </p>
          </div>

          <button
            type="button"
            onClick={() => {
              setAdmittedResult(null);
              setAdmitForm((f) => ({ ...f, class_id: classes[0]?.id || "" }));
              setAdmitModal(true);
            }}
            className="inline-flex items-center gap-2 px-5 py-2.5 min-h-[44px] rounded-full bg-[#059669] hover:bg-[#047857] text-white text-sm font-bold shadow-sm transition-colors cursor-pointer"
          >
            <UserPlus className="w-4 h-4" />
            <span>{isRtl ? "نیا داخلہ" : "Admit Student"}</span>
          </button>
        </div>
      </Reveal>

      {/* Pending Identity Correction Requests (Principal-only) */}
      {correctionRequests.length > 0 && (
        <Reveal index={1}>
          <SectionCard padding="p-4 space-y-3 border border-amber-200 bg-amber-50/40">
            <div className="flex items-center justify-between gap-2">
              <div>
                <Eyebrow>{isRtl ? "شناختی تصحیح" : "IDENTITY CORRECTIONS"}</Eyebrow>
                <h2 className="text-sm font-extrabold text-[#052E2B] mt-0.5">
                  {isRtl
                    ? `زیر التواء درخواستیں (${correctionRequests.length})`
                    : `Pending Correction Requests (${correctionRequests.length})`}
                </h2>
              </div>
            </div>
            <div className="space-y-2">
              {correctionRequests.map((reqItem) => {
                const st = reqItem.student;
                const busy = reviewingReqId === reqItem.id;
                return (
                  <div
                    key={reqItem.id}
                    className="p-3 rounded-2xl bg-white border border-emerald-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-[#052E2B]">
                        {st ? `${st.name} (Roll #${st.roll_no})` : reqItem.student_id}
                        {st?.class_name ? ` • ${st.class_name} ${st.section || ""}` : ""}
                      </p>
                      <p className="text-xs text-[#059669] font-semibold mt-0.5">
                        {isRtl ? "درخواست:" : "Requested:"}{" "}
                        {[
                          reqItem.requested_name ? `Name → "${reqItem.requested_name}"` : null,
                          reqItem.requested_roll_no ? `Roll → #${reqItem.requested_roll_no}` : null,
                        ]
                          .filter(Boolean)
                          .join(" · ")}
                      </p>
                      <p className="text-xs text-[#5B6B66] mt-0.5">{reqItem.reason}</p>
                    </div>
                    <div className="flex items-center gap-2 flex-shrink-0">
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => handleReviewCorrection(reqItem, "APPROVE")}
                        className="px-4 py-2 min-h-[44px] rounded-full bg-[#059669] hover:bg-[#047857] disabled:opacity-60 text-white text-xs font-bold cursor-pointer"
                      >
                        {isRtl ? "منظور کریں" : "Approve"}
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => handleReviewCorrection(reqItem, "REJECT")}
                        className="px-4 py-2 min-h-[44px] rounded-full bg-rose-50 hover:bg-rose-100 border border-rose-200 disabled:opacity-60 text-rose-700 text-xs font-bold cursor-pointer"
                      >
                        {isRtl ? "مسترد" : "Reject"}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </SectionCard>
        </Reveal>
      )}

      {/* Filters & Bulk Actions Bar */}
      <Reveal index={1}>
        <SectionCard padding="p-4 space-y-3">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <SlidingTabs
              layoutId="studentsStatusSlidingTabs"
              value={statusFilter}
              onChange={(val) => {
                setStatusFilter(val);
                setPage(1);
              }}
              options={[
                { value: "ALL", label: isRtl ? "سب" : "All", count: students.length },
                {
                  value: "ACTIVE",
                  label: isRtl ? "فعال" : "Active",
                  count: students.filter((s) => (s.status || "ACTIVE") === "ACTIVE").length,
                },
                {
                  value: "INACTIVE",
                  label: isRtl ? "غیر فعال" : "Inactive",
                  count: students.filter((s) => s.status === "INACTIVE").length,
                },
                {
                  value: "SUSPENDED",
                  label: isRtl ? "معطل" : "Suspended",
                  count: students.filter((s) => s.status === "SUSPENDED").length,
                },
              ]}
            />

            <div className="flex flex-wrap items-center gap-2">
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

              <div className="relative flex-1 sm:w-60">
                <Search className="w-4 h-4 text-[#059669] absolute start-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setPage(1);
                  }}
                  placeholder={isRtl ? "نام، سرپرست یا رول نمبر…" : "Search student, guardian, roll…"}
                  className="w-full ps-10 pe-4 min-h-[44px] rounded-full bg-[#F6FAF8] border border-emerald-200 text-sm text-[#052E2B] focus:outline-none focus:border-[#059669]"
                />
              </div>
            </div>
          </div>

          {selectedIds.length > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-3 p-3 rounded-2xl bg-[#ECFDF5] border border-emerald-200">
              <span className="text-xs font-bold text-[#052E2B] tabular-nums">
                {selectedIds.length} {isRtl ? "طلباء منتخب" : "selected"}
              </span>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setBulkRemindConfirm(true)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 min-h-[40px] rounded-full bg-[#059669] text-white text-xs font-bold cursor-pointer"
                >
                  <MessageCircle className="w-3.5 h-3.5" />
                  <span>{isRtl ? "واٹس ایپ یاددہانی" : "Bulk WhatsApp"}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setPromoteTargetClass(classes[0]?.id || "");
                    setPromoteModal(true);
                  }}
                  className="px-4 py-2 min-h-[40px] rounded-full bg-white border border-emerald-200 text-xs font-bold text-[#052E2B] cursor-pointer"
                >
                  {isRtl ? "کلاس تبدیل / پروموٹ" : "Promote class"}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    bulkUpdateStudentStatus(schoolId, selectedIds, "ACTIVE");
                    setSelectedIds([]);
                    onRefresh();
                    onToast(isRtl ? "منتخب طلباء فعال ہو گئے" : "Set selected students Active");
                  }}
                  className="px-4 py-2 min-h-[40px] rounded-full bg-white border border-emerald-200 text-xs font-bold text-[#059669] cursor-pointer"
                >
                  {isRtl ? "فعال کریں" : "Mark active"}
                </button>
              </div>
            </div>
          )}
        </SectionCard>
      </Reveal>

      {/* Directory Table */}
      <Reveal index={2}>
        <SectionCard padding="p-0 overflow-hidden">
          {enrichedStudents.length === 0 ? (
            <div className="p-6">
              <EmptyState
                icon={<GraduationCap className="w-6 h-6" />}
                title={isRtl ? "کوئی طالب علم نہیں ملا" : "No students match this filter"}
                description={
                  isRtl
                    ? "تلاش یا کلاس فلٹر تبدیل کریں یا نیا داخلہ شامل کریں۔"
                    : "Adjust your filters or admit a new student."
                }
                actionLabel={isRtl ? "فلٹر صاف کریں" : "Reset filters"}
                onAction={() => {
                  setClassFilter("ALL");
                  setStatusFilter("ALL");
                  setSearchQuery("");
                  setPage(1);
                }}
              />
            </div>
          ) : (
            <>
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-start border-collapse">
                  <thead className="sticky top-0 z-10 bg-[#F6FAF8] border-b border-emerald-100 text-xs uppercase tracking-[0.06em] text-[#5B6B66]">
                    <tr>
                      <th className="py-3.5 ps-5 pe-2 w-10">
                        <button
                          type="button"
                          onClick={toggleSelectAllPage}
                          aria-label="Select all on page"
                          className="min-h-[36px] min-w-[36px] flex items-center justify-center text-[#059669] cursor-pointer"
                        >
                          {visibleStudents.length > 0 &&
                          visibleStudents.every((r) => selectedIds.includes(r.student.id)) ? (
                            <CheckSquare className="w-4 h-4" />
                          ) : (
                            <Square className="w-4 h-4 text-[#5B6B66]" />
                          )}
                        </button>
                      </th>
                      <th className="py-3.5 px-3 font-bold text-start">
                        <button
                          type="button"
                          onClick={() => setSortAsc((s) => !s)}
                          className="inline-flex items-center gap-1.5 hover:text-[#052E2B] cursor-pointer"
                        >
                          <span>{isRtl ? "طالب علم" : "Student"}</span>
                          <ArrowUpDown className="w-3.5 h-3.5" />
                        </button>
                      </th>
                      <th className="py-3.5 px-4 font-bold text-start">
                        {isRtl ? "والد / سرپرست" : "Guardian"}
                      </th>
                      <th className="py-3.5 px-4 font-bold text-start">
                        {isRtl ? "کلاس" : "Class"}
                      </th>
                      <th className="py-3.5 px-4 font-bold text-start">
                        {isRtl ? "حاضری و فیس" : "Attendance & fee"}
                      </th>
                      <th className="py-3.5 px-5 font-bold text-end">
                        {isRtl ? "اقدامات" : "Actions"}
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-emerald-100/70">
                    {visibleStudents.map(({ student, attPct, fee, extra }) => {
                      const isChecked = selectedIds.includes(student.id);
                      const guardianLabel =
                        extra.guardianName ||
                        (isRtl
                          ? `${student.name} کے سرپرست`
                          : `Guardian of ${student.name.split(" ")[0]}`);

                      return (
                        <tr
                          key={student.id}
                          className={`group transition-colors ${
                            isChecked ? "bg-[#ECFDF5]/60" : "hover:bg-[#F6FAF8]"
                          }`}
                        >
                          <td className="py-3.5 ps-5 pe-2">
                            <button
                              type="button"
                              onClick={() => toggleSelect(student.id)}
                              aria-label={`Select ${student.name}`}
                              className="min-h-[36px] min-w-[36px] flex items-center justify-center text-[#059669] cursor-pointer"
                            >
                              {isChecked ? (
                                <CheckSquare className="w-4 h-4" />
                              ) : (
                                <Square className="w-4 h-4 text-slate-300 group-hover:text-[#059669]" />
                              )}
                            </button>
                          </td>

                          <td className="py-3.5 px-3">
                            <button
                              type="button"
                              onClick={() => onSelectStudent(student)}
                              className="flex items-center gap-3 text-start cursor-pointer"
                            >
                              {extra.photoPreview ? (
                                <img
                                  src={extra.photoPreview}
                                  alt={student.name}
                                  className="w-10 h-10 rounded-full object-cover border border-emerald-200 flex-shrink-0"
                                />
                              ) : (
                                <div className="w-10 h-10 rounded-full bg-[#ECFDF5] border border-emerald-200 text-[#052E2B] font-bold text-xs flex items-center justify-center flex-shrink-0">
                                  {getInitials(student.name)}
                                </div>
                              )}
                              <div>
                                <p className="text-sm font-semibold text-[#052E2B] hover:text-[#059669]">
                                  {student.name}
                                </p>
                                <p className="text-xs text-[#5B6B66] tabular-nums">
                                  Roll #{student.roll_no} · {student.student_id}
                                </p>
                              </div>
                            </button>
                          </td>

                          <td className="py-3.5 px-4">
                            <p className="text-sm font-medium text-[#052E2B]">{guardianLabel}</p>
                            <p className="text-xs text-[#5B6B66] tabular-nums">
                              {student.parent_whatsapp}
                            </p>
                          </td>

                          <td className="py-3.5 px-4 text-xs font-semibold text-[#052E2B]">
                            {student.class_name} ({student.section})
                          </td>

                          <td className="py-3.5 px-4">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="px-2.5 py-0.5 rounded-full bg-[#F6FAF8] border border-emerald-200 text-xs font-bold text-[#052E2B] tabular-nums">
                                {attPct !== null ? `${attPct}%` : isRtl ? "ریکارڈ نہیں" : "No att."}
                              </span>
                              <span
                                className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${
                                  fee?.status === "PAID"
                                    ? "bg-[#ECFDF5] text-[#059669]"
                                    : fee?.status === "PENDING_VERIFICATION"
                                    ? "bg-amber-50 text-amber-800"
                                    : "bg-rose-50 text-rose-700"
                                }`}
                              >
                                {fee
                                  ? humanizeStatus(fee.status, isRtl)
                                  : formatPKR(student.monthly_fee ?? 0)}
                              </span>
                            </div>
                          </td>

                          <td className="py-3.5 px-5 text-end">
                            <div className="inline-flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => onSelectStudent(student)}
                                className="px-4 py-2 min-h-[40px] rounded-full bg-[#ECFDF5] hover:bg-[#059669] text-[#059669] hover:text-white text-xs font-bold transition-colors cursor-pointer"
                              >
                                {isRtl ? "پروفائل" : "Profile"}
                              </button>
                              <select
                                value={student.status || "ACTIVE"}
                                onChange={(e) =>
                                  handleQuickStatus(student, e.target.value as AccountStatus)
                                }
                                aria-label={`Account status for ${student.name}`}
                                className="px-3 min-h-[40px] rounded-full border border-emerald-200 bg-white text-xs font-semibold text-[#052E2B] cursor-pointer"
                              >
                                <option value="ACTIVE">{humanizeStatus("ACTIVE", isRtl)}</option>
                                <option value="INACTIVE">{humanizeStatus("INACTIVE", isRtl)}</option>
                                <option value="SUSPENDED">{humanizeStatus("SUSPENDED", isRtl)}</option>
                              </select>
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
                {visibleStudents.map(({ student, attPct, fee, extra }) => {
                  const isChecked = selectedIds.includes(student.id);
                  const guardianLabel =
                    extra.guardianName ||
                    (isRtl
                      ? `${student.name} کے سرپرست`
                      : `Guardian of ${student.name.split(" ")[0]}`);
                  return (
                    <div key={student.id} className="p-4 space-y-2.5 bg-white">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-3 min-w-0">
                          <button
                            type="button"
                            onClick={() => toggleSelect(student.id)}
                            className="min-h-[36px] min-w-[36px] flex items-center justify-center text-[#059669]"
                          >
                            {isChecked ? <CheckSquare className="w-4 h-4" /> : <Square className="w-4 h-4 text-slate-300" />}
                          </button>
                          <div className="min-w-0">
                            <p className="text-sm font-bold text-[#052E2B] truncate">{student.name}</p>
                            <p className="text-xs text-[#5B6B66] tabular-nums">
                              {student.class_name} ({student.section}) · Roll #{student.roll_no}
                            </p>
                          </div>
                        </div>
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${
                            fee?.status === "PAID"
                              ? "bg-[#ECFDF5] text-[#059669]"
                              : "bg-rose-50 text-rose-700"
                          }`}
                        >
                          {fee ? humanizeStatus(fee.status, isRtl) : formatPKR(student.monthly_fee ?? 0)}
                        </span>
                      </div>

                      <div className="flex items-center justify-between text-xs text-[#5B6B66] ps-11">
                        <span>
                          {guardianLabel} · <span className="tabular-nums">{student.parent_whatsapp}</span>
                        </span>
                        <span className="font-bold text-[#052E2B] tabular-nums">
                          {attPct !== null ? `${attPct}%` : "—"}
                        </span>
                      </div>

                      <div className="flex gap-2 ps-11">
                        <button
                          type="button"
                          onClick={() => onSelectStudent(student)}
                          className="flex-1 min-h-[44px] rounded-full bg-[#059669] text-white text-xs font-bold cursor-pointer"
                        >
                          {isRtl ? "پروفائل کھولیں" : "Open profile"}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              {enrichedStudents.length > PAGE_SIZE && (
                <div className="p-4 border-t border-emerald-100">
                  <PaginationControls
                    currentPage={safePage}
                    totalItems={enrichedStudents.length}
                    pageSize={PAGE_SIZE}
                    onPageChange={setPage}
                  />
                </div>
              )}
            </>
          )}
        </SectionCard>
      </Reveal>

      {/* Two-Column Admit Student Modal */}
      <ModalShell
        open={admitModal}
        onClose={() => setAdmitModal(false)}
        eyebrow={isRtl ? "نیا داخلہ فارم" : "NEW ADMISSION"}
        title={isRtl ? "طالب علم کا اندراج" : "Admit new student"}
        maxWidth="max-w-2xl"
      >
        {admittedResult ? (
          <div className="space-y-4">
            <div className="p-4 rounded-2xl bg-[#ECFDF5] border border-emerald-200 space-y-1.5 text-sm text-[#052E2B]">
              <p className="font-bold">{admittedResult.student.name}</p>
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs tabular-nums">
                <span>
                  Portal ID: <strong>{admittedResult.student.student_id}</strong> · Password:{" "}
                  <strong dir="ltr">
                    {showAdmittedPassword ? admittedResult.rawPassword : "••••••••••••"}
                  </strong>
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setShowAdmittedPassword((prev) => !prev)}
                    aria-label={showAdmittedPassword ? "Hide password" : "Show password"}
                    className="min-h-[36px] min-w-[36px] px-2 rounded-lg border border-emerald-200 bg-white text-[#052E2B] flex items-center justify-center cursor-pointer"
                  >
                    {showAdmittedPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard?.writeText(admittedResult.rawPassword).catch(() => {});
                      setCopiedAdmitPass(true);
                      setTimeout(() => setCopiedAdmitPass(false), 1800);
                    }}
                    className="min-h-[36px] px-2.5 rounded-lg border border-emerald-200 bg-white text-xs font-semibold text-[#052E2B] inline-flex items-center gap-1 cursor-pointer"
                  >
                    {copiedAdmitPass ? <Check className="w-3.5 h-3.5 text-[#059669]" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedAdmitPass ? (isRtl ? "کاپی" : "Copied") : (isRtl ? "کاپی" : "Copy")}</span>
                  </button>
                </div>
              </div>
            </div>
            <div className="flex flex-wrap justify-end gap-2.5">
              {admittedResult.student.parent_whatsapp && (
                <a
                  href={getCredentialsNoticeWhatsAppUrl({
                    phone: admittedResult.student.parent_whatsapp,
                    name: admittedResult.student.name,
                    identifier: admittedResult.student.student_id,
                    password: admittedResult.rawPassword,
                    role: "STUDENT_PARENT",
                    schoolName: school?.name || "Attendlix",
                  })}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-5 py-2.5 min-h-[44px] rounded-full bg-[#059669] text-white text-sm font-bold"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>{isRtl ? "والدین کو واٹس ایپ کریں" : "Share on WhatsApp"}</span>
                </a>
              )}
              <button
                type="button"
                onClick={() => setAdmitModal(false)}
                className="px-5 py-2.5 min-h-[44px] rounded-full border border-emerald-200 text-sm font-semibold text-[#052E2B] cursor-pointer"
              >
                {isRtl ? "مکمل" : "Done"}
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleAdmitSubmit} className="space-y-4">
            {/* Optional Photo Upload */}
            <div className="flex items-center gap-4 p-3 rounded-2xl bg-[#F6FAF8] border border-emerald-100">
              {admitForm.photoPreview ? (
                <img
                  src={admitForm.photoPreview}
                  alt="Preview"
                  className="w-14 h-14 rounded-2xl object-cover border border-emerald-200"
                />
              ) : (
                <div className="w-14 h-14 rounded-2xl bg-[#ECFDF5] text-[#059669] flex items-center justify-center font-bold text-sm">
                  {getInitials(admitForm.name || "ST")}
                </div>
              )}
              <div>
                <label className="inline-flex items-center gap-2 px-4 py-2 min-h-[40px] rounded-full bg-white border border-emerald-200 text-xs font-bold text-[#052E2B] hover:bg-[#ECFDF5] cursor-pointer">
                  <Upload className="w-3.5 h-3.5 text-[#059669]" />
                  <span>{isRtl ? "تصویر اپلوڈ کریں (اختیاری)" : "Upload student photo"}</span>
                  <input type="file" accept="image/*" onChange={handlePhotoUpload} className="hidden" />
                </label>
                <p className="text-xs text-[#5B6B66] mt-1">
                  {isRtl ? "مقامی پروفائل پیش نظارہ" : "Stored locally on device"}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs font-bold uppercase tracking-[0.06em] text-[#5B6B66] mb-1.5">
                  {isRtl ? "طالب علم کا نام *" : "Student full name *"}
                </label>
                <input
                  type="text"
                  required
                  value={admitForm.name}
                  onChange={(e) => setAdmitForm({ ...admitForm, name: e.target.value })}
                  placeholder="e.g. Amina Zafar"
                  className="w-full px-4 min-h-[44px] rounded-full bg-[#F6FAF8] border border-emerald-200 text-sm text-[#052E2B]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-[0.06em] text-[#5B6B66] mb-1.5">
                  {isRtl ? "سرپرست / والد کا نام" : "Guardian name"}
                </label>
                <input
                  type="text"
                  value={admitForm.guardianName}
                  onChange={(e) => setAdmitForm({ ...admitForm, guardianName: e.target.value })}
                  placeholder="e.g. Muhammad Zafar"
                  className="w-full px-4 min-h-[44px] rounded-full bg-[#F6FAF8] border border-emerald-200 text-sm text-[#052E2B]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-[0.06em] text-[#5B6B66] mb-1.5">
                  {isRtl ? "کلاس *" : "Class & Section *"}
                </label>
                <select
                  required
                  value={admitForm.class_id}
                  onChange={(e) => setAdmitForm({ ...admitForm, class_id: e.target.value })}
                  className="w-full px-4 min-h-[44px] rounded-full bg-[#F6FAF8] border border-emerald-200 text-sm font-semibold text-[#052E2B]"
                >
                  {classes.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} ({c.section})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-[0.06em] text-[#5B6B66] mb-1.5">
                  {isRtl ? "رول نمبر *" : "Roll number *"}
                </label>
                <input
                  type="text"
                  required
                  value={admitForm.roll_no}
                  onChange={(e) => setAdmitForm({ ...admitForm, roll_no: e.target.value })}
                  placeholder="e.g. 07"
                  className="w-full px-4 min-h-[44px] rounded-full bg-[#F6FAF8] border border-emerald-200 text-sm text-[#052E2B] tabular-nums"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-[0.06em] text-[#5B6B66] mb-1.5">
                  {isRtl ? "والد کا واٹس ایپ *" : "Parent WhatsApp *"}
                </label>
                <input
                  type="text"
                  required
                  value={admitForm.parent_whatsapp}
                  onChange={(e) => setAdmitForm({ ...admitForm, parent_whatsapp: e.target.value })}
                  placeholder="0300-1234567"
                  className="w-full px-4 min-h-[44px] rounded-full bg-[#F6FAF8] border border-emerald-200 text-sm text-[#052E2B] tabular-nums"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-[0.06em] text-[#5B6B66] mb-1.5">
                  {isRtl ? "ب فارم / شناختی کارڈ" : "B-Form / Guardian CNIC"}
                </label>
                <input
                  type="text"
                  value={admitForm.bForm}
                  onChange={(e) => setAdmitForm({ ...admitForm, bForm: e.target.value })}
                  placeholder="35202-1234567-1"
                  className="w-full px-4 min-h-[44px] rounded-full bg-[#F6FAF8] border border-emerald-200 text-sm text-[#052E2B] tabular-nums"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-[0.06em] text-[#5B6B66] mb-1.5">
                  {isRtl ? "ماہانہ فیس (PKR)" : "Monthly tuition (PKR)"}
                </label>
                <input
                  type="number"
                  min={0}
                  value={admitForm.monthly_fee}
                  onChange={(e) => setAdmitForm({ ...admitForm, monthly_fee: e.target.value })}
                  className="w-full px-4 min-h-[44px] rounded-full bg-[#F6FAF8] border border-emerald-200 text-sm font-bold text-[#052E2B] tabular-nums"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-[0.06em] text-[#5B6B66] mb-1.5">
                  {isRtl ? "فیس پلان" : "Fee plan"}
                </label>
                <select
                  value={admitForm.feePlan}
                  onChange={(e) => setAdmitForm({ ...admitForm, feePlan: e.target.value })}
                  className="w-full px-4 min-h-[44px] rounded-full bg-[#F6FAF8] border border-emerald-200 text-sm font-semibold text-[#052E2B]"
                >
                  <option value="Standard monthly">{isRtl ? "اسٹینڈرڈ ماہانہ" : "Standard monthly"}</option>
                  <option value="Sibling concession">{isRtl ? "بھائی بہن رعایت" : "Sibling concession"}</option>
                  <option value="Merit scholarship">{isRtl ? "میرٹ اسکالرشپ" : "Merit scholarship"}</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-[0.06em] text-[#5B6B66] mb-1.5">
                  {isRtl ? "پچھلا اسکول" : "Previous school"}
                </label>
                <input
                  type="text"
                  value={admitForm.previousSchool}
                  onChange={(e) => setAdmitForm({ ...admitForm, previousSchool: e.target.value })}
                  placeholder="Optional"
                  className="w-full px-4 min-h-[44px] rounded-full bg-[#F6FAF8] border border-emerald-200 text-sm text-[#052E2B]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-[0.06em] text-[#5B6B66] mb-1.5">
                  {isRtl ? "بھائی / بہن لنک" : "Link sibling"}
                </label>
                <select
                  value={admitForm.siblingId}
                  onChange={(e) => setAdmitForm({ ...admitForm, siblingId: e.target.value })}
                  className="w-full px-4 min-h-[44px] rounded-full bg-[#F6FAF8] border border-emerald-200 text-sm font-semibold text-[#052E2B]"
                >
                  <option value="">{isRtl ? "کوئی نہیں" : "None"}</option>
                  {students.map((st) => (
                    <option key={st.id} value={st.id}>
                      {st.name} ({st.class_name})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setAdmitModal(false)}
                className="px-5 py-2.5 min-h-[44px] rounded-full border border-emerald-200 text-sm font-semibold text-[#052E2B] cursor-pointer"
              >
                {isRtl ? "منسوخ" : "Cancel"}
              </button>
              <button
                type="submit"
                className="px-5 py-2.5 min-h-[44px] rounded-full bg-[#059669] hover:bg-[#047857] text-white text-sm font-bold cursor-pointer"
              >
                {isRtl ? "داخلہ مکمل کریں" : "Confirm admission"}
              </button>
            </div>
          </form>
        )}
      </ModalShell>

      {/* Bulk Promote Modal */}
      <ModalShell
        open={promoteModal}
        onClose={() => setPromoteModal(false)}
        eyebrow={isRtl ? "اجتماعی منتقلی" : "BULK PROMOTION"}
        title={isRtl ? `${selectedIds.length} طلباء کی کلاس تبدیل کریں` : `Move ${selectedIds.length} students`}
      >
        <form onSubmit={handleBulkPromote} className="space-y-4">
          <div>
            <label className="block text-xs font-bold uppercase tracking-[0.06em] text-[#5B6B66] mb-1.5">
              {isRtl ? "نئی کلاس منتخب کریں" : "Destination class"}
            </label>
            <select
              value={promoteTargetClass}
              onChange={(e) => setPromoteTargetClass(e.target.value)}
              className="w-full px-4 min-h-[44px] rounded-full bg-[#F6FAF8] border border-emerald-200 text-sm font-semibold text-[#052E2B]"
            >
              {classes.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} ({c.section})
                </option>
              ))}
            </select>
          </div>
          <div className="flex justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => setPromoteModal(false)}
              className="px-5 py-2.5 min-h-[44px] rounded-full border border-emerald-200 text-sm font-semibold text-[#052E2B] cursor-pointer"
            >
              {isRtl ? "منسوخ" : "Cancel"}
            </button>
            <button
              type="submit"
              className="px-5 py-2.5 min-h-[44px] rounded-full bg-[#059669] text-white text-sm font-bold cursor-pointer"
            >
              {isRtl ? "منتقل کریں" : "Promote"}
            </button>
          </div>
        </form>
      </ModalShell>

      <ConfirmDialog
        open={bulkRemindConfirm}
        title={isRtl ? "اجتماعی واٹس ایپ پیغام؟" : "Send WhatsApp reminders?"}
        message={
          isRtl
            ? `یہ عمل منتخب ${selectedIds.length} طلباء کے والدین کو واٹس ایپ یاددہانی بھیجے گا۔`
            : `Prepare WhatsApp fee reminders for ${selectedIds.length} selected student account${selectedIds.length === 1 ? "" : "s"}?`
        }
        confirmLabel={isRtl ? "آگے بڑھیں" : "Send reminders"}
        cancelLabel={isRtl ? "منسوخ" : "Cancel"}
        onConfirm={handleBulkWhatsApp}
        onCancel={() => setBulkRemindConfirm(false)}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title={isRtl ? "طالب علم کو ہٹائیں؟" : "Remove student?"}
        message={
          deleteTarget
            ? isRtl
              ? `کیا آپ واقعی ${deleteTarget.name} کو اسکول ریکارڈ سے ہٹانا چاہتے ہیں؟`
              : `Remove ${deleteTarget.name} (${deleteTarget.student_id}) from campus directory?`
            : ""
        }
        confirmLabel={isRtl ? "حذف کریں" : "Remove"}
        cancelLabel={isRtl ? "منسوخ" : "Cancel"}
        tone="danger"
        onConfirm={handleDeleteExecute}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
