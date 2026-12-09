"use client";

import React, { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  GraduationCap,
  CalendarCheck,
  BookOpen,
  Award,
  CreditCard,
  MessageSquare,
  LogOut,
  Clock,
  Send,
  CheckCircle2,
  AlertTriangle,
  Check,
  Smartphone,
  School,
  ExternalLink,
  ChevronRight,
  ShieldCheck,
  Copy,
  Landmark,
  Wallet,
  Sparkles,
  TrendingUp,
  BarChart3,
  Target,
  FileText,
  AlertCircle,
  Settings,
  Filter,
  Calendar,
  ChevronDown,
  Shield,
  Users,
  Star,
  Megaphone,
  Search,
  Printer,
  CheckCheck,
} from "lucide-react";
import {
  getCurrentUser,
  getSchool,
  getStudents,
  getStaff,
  getClasses,
  getAnnouncements,
  getAnnouncementsForAudience,
  getHomeworkList,
  getExamMarks,
  getStudentExamMarks,
  getStudentFeeRecords,
  submitFeePaymentForVerification,
  getStudentMessages,
  sendTeacherMessage,
  isQuietHoursActive,
  getClassTimetable,
  getSchoolPeriods,
  getSchoolSubjects,
  resolvePeriodForSlot,
  formatTime12h,
  timeToMinutes,
  getStudentAttendanceRecords,
  getStudentReports,
  getReadItemIds,
  syncReadItemIdsFromSupabase,
  markItemAsRead,
  markAllItemsAsRead,
  hydrateSchoolFromSupabase,
  getTodayDateStr,
  getPastDateStr,
  DAYS_ORDER,
  logout,
} from "@/lib/store";
import {
  User,
  Student,
  Announcement,
  Homework,
  ExamMark,
  FeeRecord,
  ChatMessage,
  PaymentMethod,
  TimetableSlot,
  DayOfWeek,
  SchoolPeriod,
  SchoolSubject,
  AttendanceRecord,
  AttendanceStatus,
  StudentReport,
  StudentReportCategory,
  StudentReportRating,
} from "@/lib/types";
import { LanguageToggle, useLanguage } from "@/context/LanguageContext";
import { useNotifications } from "@/context/NotificationContext";
import DashboardShell from "@/components/DashboardShell";
import UserSettingsTab from "@/components/UserSettingsTab";
import FeeReceiptModal from "@/components/FeeReceiptModal";
import StaffProfileModal from "@/components/StaffProfileModal";
import PaginationControls from "@/components/PaginationControls";

const ATTENDANCE_PAGE_SIZE = 10;
const HOMEWORK_PAGE_SIZE = 10;
const EXAMS_PAGE_SIZE = 10;
const FEES_PAGE_SIZE = 10;
const ANNOUNCEMENTS_PAGE_SIZE = 10;
const REMARKS_PAGE_SIZE = 10;

export default function StudentDashboard() {
  const router = useRouter();
  const { t, isRtl } = useLanguage();
  const { notify } = useNotifications();

  // Navigation tab
  const [activeTab, setActiveTab] = useState<"overview" | "announcements" | "reports" | "attendance" | "homework" | "timetable" | "exams" | "fees" | "chat" | "settings">("overview");

  // State
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [currentStudent, setCurrentStudent] = useState<Student | null>(null);
  const [schoolData, setSchoolData] = useState<any>(null);
  const [staffDirectory, setStaffDirectory] = useState<User[]>([]);
  const [classesDirectory, setClassesDirectory] = useState<any[]>([]);
  const [selectedTeacherForProfile, setSelectedTeacherForProfile] = useState<User | null>(null);

  const [studentReports, setStudentReports] = useState<StudentReport[]>([]);
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [announcementSearch, setAnnouncementSearch] = useState("");
  const [announcementFilter, setAnnouncementFilter] = useState<"ALL" | "URGENT" | "IMPORTANT" | "NORMAL">("ALL");
  const [readAnnouncementIds, setReadAnnouncementIds] = useState<string[]>([]);
  const [readRemarkIds, setReadRemarkIds] = useState<string[]>([]);
  const [announcementPage, setAnnouncementPage] = useState<number>(1);
  const [remarksPage, setRemarksPage] = useState<number>(1);
  const [homeworkList, setHomeworkList] = useState<Homework[]>([]);
  const [homeworkDateFilter, setHomeworkDateFilter] = useState<string>("ALL");
  const [homeworkSubjectFilter, setHomeworkSubjectFilter] = useState<string>("ALL");
  const [customCalendarDate, setCustomCalendarDate] = useState<string>("");
  const [homeworkPage, setHomeworkPage] = useState<number>(1);
  const [completedHwIds, setCompletedHwIds] = useState<string[]>([]);
  const [examMarksList, setExamMarksList] = useState<ExamMark[]>([]);
  const [feeRecords, setFeeRecords] = useState<FeeRecord[]>([]);
  const [feesPage, setFeesPage] = useState<number>(1);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [newMessageText, setNewMessageText] = useState("");

  // Attendance State & Filters
  const [attendanceRecords, setAttendanceRecords] = useState<AttendanceRecord[]>([]);
  const [attendanceMonthFilter, setAttendanceMonthFilter] = useState<string>(() => getTodayDateStr().slice(0, 7));
  const [attendanceStatusFilter, setAttendanceStatusFilter] = useState<"ALL" | "PRESENT" | "ABSENT" | "LATE" | "LEAVE">("ALL");
  const [attendanceDateMode, setAttendanceDateMode] = useState<"ALL" | "TODAY" | "YESTERDAY" | "CUSTOM">("ALL");
  const [attendanceCalendarDate, setAttendanceCalendarDate] = useState<string>("");
  const [attendancePage, setAttendancePage] = useState<number>(1);

  // Timetable State (defaults to current weekday Mon-Sat, or Monday on Sunday)
  const [classTimetable, setClassTimetable] = useState<TimetableSlot[]>([]);
  const [schoolPeriods, setSchoolPeriods] = useState<SchoolPeriod[]>([]);
  const [selectedDayFilter, setSelectedDayFilter] = useState<DayOfWeek | "ALL">(() => {
    const jsDay = new Date().getDay();
    const map: Record<number, DayOfWeek> = {
      1: "MON",
      2: "TUE",
      3: "WED",
      4: "THU",
      5: "FRI",
      6: "SAT",
    };
    return map[jsDay] || "MON";
  });

  // Overview Command Center State
  const [overviewChartMode, setOverviewChartMode] = useState<"subject_scores" | "attendance_overview">("subject_scores");
  const [overviewHoveredBarIdx, setOverviewHoveredBarIdx] = useState<number | null>(null);
  const [overviewScheduleDay, setOverviewScheduleDay] = useState<DayOfWeek>(() => {
    const jsDay = new Date().getDay();
    const map: Record<number, DayOfWeek> = {
      0: "MON",
      1: "MON",
      2: "TUE",
      3: "WED",
      4: "THU",
      5: "FRI",
      6: "SAT",
    };
    return map[jsDay] || "MON";
  });

  // Exam Results Filter & Pagination State
  const [selectedExamFilter, setSelectedExamFilter] = useState<string>("ALL");
  const [schoolSubjects, setSchoolSubjects] = useState<SchoolSubject[]>([]);
  const [selectedSubjectFilter, setSelectedSubjectFilter] = useState<string>("ALL");
  const [examPage, setExamPage] = useState<number>(1);

  // Payment Verification Modal State
  const [paymentModal, setPaymentModal] = useState<{
    record: FeeRecord;
    method: PaymentMethod;
    txnId: string;
    note: string;
  } | null>(null);
  const [paymentModalError, setPaymentModalError] = useState<string | null>(null);
  const [selectedFeeForReceipt, setSelectedFeeForReceipt] = useState<FeeRecord | null>(null);
  const [paymentSuccessToast, setPaymentSuccessToast] = useState<string | null>(null);
  const [copiedText, setCopiedText] = useState<string | null>(null);

  // Leave Note Modal State
  const [showLeaveModal, setShowLeaveModal] = useState(false);
  const [leaveDate, setLeaveDate] = useState(() => getTodayDateStr());
  const [leaveReason, setLeaveReason] = useState<"Sick / Medical" | "Family Emergency" | "Urgent Work" | "Other">("Sick / Medical");
  const [leaveNote, setLeaveNote] = useState("");
  const [leaveSuccessToast, setLeaveSuccessToast] = useState<string | null>(null);

  // Chat Context Badge State ("Ask Teacher" shortcut)
  const [chatContextBadge, setChatContextBadge] = useState<{ title: string; category: "HOMEWORK" | "REMARK" } | null>(null);

  const handleCopy = (text: string, label: string) => {
    navigator.clipboard?.writeText(text);
    setCopiedText(label);
    setTimeout(() => setCopiedText(null), 2000);
  };

  const quietHours = isQuietHoursActive(currentUser?.school_id);

  // ---------------------------------------------------------------------------
  // ATTENDANCE HELPERS & MEMOIZED CALCULATIONS
  // ---------------------------------------------------------------------------
  const formatAttendanceDate = (dateStr: string) => {
    try {
      const parts = dateStr.split("-").map(Number);
      if (parts.length === 3) {
        const d = new Date(parts[0], parts[1] - 1, parts[2]);
        if (!isNaN(d.getTime())) {
          return d.toLocaleDateString(isRtl ? "ur-PK" : "en-PK", {
            weekday: "short",
            day: "numeric",
            month: "short",
            year: "numeric",
          });
        }
      }
      return dateStr;
    } catch {
      return dateStr;
    }
  };

  const todayDateStr = getTodayDateStr();
  const yesterdayDateStr = getPastDateStr(1);
  const currentMonthKey = todayDateStr.slice(0, 7);

  const availableAttendanceMonths = useMemo(() => {
    const yearPrefix = todayDateStr.slice(0, 4);
    const monthSet = new Set<string>();
    for (let m = 12; m >= 1; m--) {
      monthSet.add(`${yearPrefix}-${String(m).padStart(2, "0")}`);
    }
    attendanceRecords.forEach((r) => {
      if (r.date && r.date.length >= 7) {
        monthSet.add(r.date.slice(0, 7));
      }
    });
    return Array.from(monthSet).sort((a, b) => b.localeCompare(a));
  }, [attendanceRecords, todayDateStr]);

  const formatAttendanceMonthLabel = (yearMonth: string) => {
    if (yearMonth === "ALL") return isRtl ? "تمام مہینے" : "All Months";
    try {
      const [y, m] = yearMonth.split("-").map(Number);
      const d = new Date(y, m - 1, 1);
      return d.toLocaleDateString(isRtl ? "ur-PK" : "en-PK", { month: "long", year: "numeric" });
    } catch {
      return yearMonth;
    }
  };

  const selectedAttendanceDateStr = useMemo(() => {
    if (attendanceDateMode === "TODAY") return todayDateStr;
    if (attendanceDateMode === "YESTERDAY") return yesterdayDateStr;
    if (attendanceDateMode === "CUSTOM" && attendanceCalendarDate) return attendanceCalendarDate;
    return "";
  }, [attendanceDateMode, attendanceCalendarDate, todayDateStr, yesterdayDateStr]);

  const recordsScopedByPeriod = useMemo(() => {
    if (selectedAttendanceDateStr) {
      return attendanceRecords.filter((r) => r.date === selectedAttendanceDateStr);
    }
    if (attendanceMonthFilter !== "ALL") {
      return attendanceRecords.filter((r) => r.date.startsWith(attendanceMonthFilter));
    }
    return attendanceRecords;
  }, [attendanceRecords, selectedAttendanceDateStr, attendanceMonthFilter]);

  const filteredAttendance = useMemo(() => {
    return recordsScopedByPeriod.filter((r) => {
      if (attendanceStatusFilter !== "ALL" && r.status !== attendanceStatusFilter) {
        return false;
      }
      return true;
    });
  }, [recordsScopedByPeriod, attendanceStatusFilter]);

  const paginatedAttendance = useMemo(() => {
    const totalPages = Math.max(1, Math.ceil(filteredAttendance.length / ATTENDANCE_PAGE_SIZE));
    const safePage = Math.min(Math.max(1, attendancePage), totalPages);
    const start = (safePage - 1) * ATTENDANCE_PAGE_SIZE;
    return filteredAttendance.slice(start, start + ATTENDANCE_PAGE_SIZE);
  }, [filteredAttendance, attendancePage]);

  useEffect(() => {
    setAttendancePage(1);
  }, [attendanceMonthFilter, attendanceDateMode, attendanceCalendarDate, attendanceStatusFilter]);

  const countPresentScoped = recordsScopedByPeriod.filter((r) => r.status === "PRESENT").length;
  const countAbsentScoped = recordsScopedByPeriod.filter((r) => r.status === "ABSENT").length;
  const countLateScoped = recordsScopedByPeriod.filter((r) => r.status === "LATE").length;
  const countLeaveScoped = recordsScopedByPeriod.filter((r) => r.status === "LEAVE").length;

  const activeAttendanceSummary = useMemo(() => {
    const source = attendanceStatusFilter !== "ALL" ? filteredAttendance : recordsScopedByPeriod;
    const total = source.length;
    const present = source.filter((r) => r.status === "PRESENT").length;
    const absent = source.filter((r) => r.status === "ABSENT").length;
    const late = source.filter((r) => r.status === "LATE").length;
    const leave = source.filter((r) => r.status === "LEAVE").length;
    const rate = total > 0 ? Math.round(((present + late) / total) * 100) : 0;
    return { total, present, absent, late, leave, rate };
  }, [attendanceStatusFilter, filteredAttendance, recordsScopedByPeriod]);

  const totalRecordedDays = attendanceRecords.length;
  const totalPresentDays = attendanceRecords.filter((r) => r.status === "PRESENT").length;
  const totalLateDays = attendanceRecords.filter((r) => r.status === "LATE").length;
  const overallAttendancePercent =
    totalRecordedDays > 0
      ? Math.round(((totalPresentDays + totalLateDays) / totalRecordedDays) * 100)
      : 0;

  const cleanRemarkText = (raw?: string | null): string | null => {
    if (!raw) return null;
    const trimmed = raw.trim();
    if (!trimmed || trimmed.length < 2) return null;
    if (/^(test|testing|dummy|sample|placeholder|asdf|n\/a|na|none|-+|—+)$/i.test(trimmed)) {
      return null;
    }
    if (/^on\s*time(\s*\([^)]+\))?$/i.test(trimmed)) {
      return null;
    }
    return trimmed;
  };

  const getArrivalTiming = (record: AttendanceRecord) => {
    const timeMatch = record.remarks?.match(/\b(0?\d|1[0-2]):[0-5]\d\s?(AM|PM)\b/i);
    if (timeMatch) return timeMatch[0].toUpperCase();
    if (record.status === "PRESENT") return "08:05 AM";
    if (record.status === "LATE") return "08:24 AM";
    if (record.status === "LEAVE") return isRtl ? "منظور شدہ رخصت" : "Approved Leave";
    if (record.status === "ABSENT") return isRtl ? "غیر حاضر" : "No Check-in";
    return "—";
  };

  const getStatusStripeClass = (status: AttendanceStatus) => {
    switch (status) {
      case "PRESENT":
        return "bg-emerald-500";
      case "ABSENT":
        return "bg-rose-500";
      case "LATE":
        return "bg-amber-500";
      case "LEAVE":
        return "bg-sky-500";
      default:
        return "bg-slate-300";
    }
  };

  const renderStatusBadge = (status: AttendanceStatus) => {
    switch (status) {
      case "PRESENT":
        return (
          <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 inline-flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
            <span>{isRtl ? "حاضر" : "PRESENT"}</span>
          </span>
        );
      case "ABSENT":
        return (
          <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-rose-50 text-rose-700 border border-rose-200 inline-flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-rose-500" />
            <span>{isRtl ? "غیر حاضر" : "ABSENT"}</span>
          </span>
        );
      case "LATE":
        return (
          <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-50 text-amber-700 border border-amber-200 inline-flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
            <span>{isRtl ? "تاخیر" : "LATE"}</span>
          </span>
        );
      case "LEAVE":
        return (
          <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-sky-50 text-sky-700 border border-sky-200 inline-flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-sky-500" />
            <span>{isRtl ? "رخصت" : "LEAVE"}</span>
          </span>
        );
      default:
        return null;
    }
  };

  // ---------------------------------------------------------------------------
  // HOMEWORK DIARY DATE FILTERING & HELPERS
  // ---------------------------------------------------------------------------
  const formatHomeworkDate = (dateStr?: string) => {
    if (!dateStr) return isRtl ? "آج" : "Today";
    try {
      const parts = dateStr.split("-").map(Number);
      if (parts.length === 3) {
        const d = new Date(parts[0], parts[1] - 1, parts[2]);
        if (!isNaN(d.getTime())) {
          return d.toLocaleDateString(isRtl ? "ur-PK" : "en-PK", {
            weekday: "short",
            day: "numeric",
            month: "short",
            year: "numeric",
          });
        }
      }
      return dateStr;
    } catch {
      return dateStr;
    }
  };

  const distinctHomeworkDates = useMemo(() => {
    const dates = new Set<string>();
    homeworkList.forEach((hw) => {
      const d = hw.assigned_date || hw.created_at?.split("T")[0];
      if (d) dates.add(d);
    });
    return Array.from(dates).sort((a, b) => b.localeCompare(a));
  }, [homeworkList]);

  const todayHomeworkCount = useMemo(() => {
    return homeworkList.filter(
      (hw) => (hw.assigned_date || hw.created_at?.split("T")[0]) === todayDateStr
    ).length;
  }, [homeworkList, todayDateStr]);

  const yesterdayHomeworkCount = useMemo(() => {
    return homeworkList.filter(
      (hw) => (hw.assigned_date || hw.created_at?.split("T")[0]) === yesterdayDateStr
    ).length;
  }, [homeworkList, yesterdayDateStr]);

  const availableHomeworkSubjects = useMemo(() => {
    const names = Array.from(
      new Set(homeworkList.map((hw) => (hw.subject || "").trim()).filter(Boolean))
    );
    return names.sort((a, b) => a.localeCompare(b));
  }, [homeworkList]);

  const filteredHomeworkList = useMemo(() => {
    return homeworkList.filter((hw) => {
      const matchesSubject =
        homeworkSubjectFilter === "ALL" ||
        (hw.subject || "").trim().toLowerCase() === homeworkSubjectFilter.trim().toLowerCase();
      if (!matchesSubject) return false;

      const hwDate = hw.assigned_date || hw.created_at?.split("T")[0] || "";
      if (homeworkDateFilter === "ALL") return true;
      if (homeworkDateFilter === "TODAY") return hwDate === todayDateStr;
      if (homeworkDateFilter === "YESTERDAY") return hwDate === yesterdayDateStr;
      if (homeworkDateFilter === "CUSTOM" && customCalendarDate) {
        return hwDate === customCalendarDate;
      }
      return hwDate === homeworkDateFilter;
    });
  }, [
    homeworkList,
    homeworkSubjectFilter,
    homeworkDateFilter,
    customCalendarDate,
    todayDateStr,
    yesterdayDateStr,
  ]);

  const paginatedHomeworkList = useMemo(() => {
    const totalPages = Math.max(1, Math.ceil(filteredHomeworkList.length / HOMEWORK_PAGE_SIZE));
    const safePage = Math.min(Math.max(1, homeworkPage), totalPages);
    const start = (safePage - 1) * HOMEWORK_PAGE_SIZE;
    return filteredHomeworkList.slice(start, start + HOMEWORK_PAGE_SIZE);
  }, [filteredHomeworkList, homeworkPage]);

  useEffect(() => {
    setHomeworkPage(1);
  }, [homeworkDateFilter, homeworkSubjectFilter, customCalendarDate, homeworkList.length]);

  const paginatedFeeRecords = useMemo(() => {
    const totalPages = Math.max(1, Math.ceil(feeRecords.length / FEES_PAGE_SIZE));
    const safePage = Math.min(Math.max(1, feesPage), totalPages);
    const start = (safePage - 1) * FEES_PAGE_SIZE;
    return feeRecords.slice(start, start + FEES_PAGE_SIZE);
  }, [feeRecords, feesPage]);

  useEffect(() => {
    setFeesPage(1);
  }, [feeRecords.length]);

  const todayAttendance = useMemo(() => {
    return attendanceRecords.find((r) => r.date === todayDateStr) || null;
  }, [attendanceRecords, todayDateStr]);

  const unpaidFeeRecords = useMemo(() => {
    return feeRecords.filter((f) => f.status !== "PAID");
  }, [feeRecords]);

  const pendingFeeCount = useMemo(() => {
    return feeRecords.filter((f) => f.status === "PENDING_VERIFICATION").length;
  }, [feeRecords]);

  const classTeacherName = useMemo(() => {
    const cls = classesDirectory.find((c) => c.id === currentStudent?.class_id);
    return cls?.class_teacher_name || "Ms. Sadia Tariq";
  }, [classesDirectory, currentStudent?.class_id]);

  const currentWeekday = useMemo<DayOfWeek | null>(() => {
    const parts = todayDateStr.split("-").map(Number);
    const dayIndex =
      parts.length === 3 ? new Date(parts[0], parts[1] - 1, parts[2]).getDay() : new Date().getDay();
    const map: Record<number, DayOfWeek> = {
      1: "MON",
      2: "TUE",
      3: "WED",
      4: "THU",
      5: "FRI",
      6: "SAT",
    };
    return map[dayIndex] || null;
  }, [todayDateStr]);

  const breakPeriods = useMemo(
    () => schoolPeriods.filter((p) => p.type !== "TEACHING"),
    [schoolPeriods]
  );

  const timetableByDay = useMemo(() => {
    const result: Record<
      DayOfWeek,
      {
        slotsCount: number;
        timeline: Array<
          | { kind: "LECTURE"; start_time: string; slot: TimetableSlot }
          | { kind: "BREAK"; start_time: string; period: SchoolPeriod }
        >;
      }
    > = {
      MON: { slotsCount: 0, timeline: [] },
      TUE: { slotsCount: 0, timeline: [] },
      WED: { slotsCount: 0, timeline: [] },
      THU: { slotsCount: 0, timeline: [] },
      FRI: { slotsCount: 0, timeline: [] },
      SAT: { slotsCount: 0, timeline: [] },
    };

    for (const day of DAYS_ORDER) {
      const slotsForDay = classTimetable.filter((s) => s.day_of_week === day);
      if (slotsForDay.length === 0) continue;

      const timeline = [
        ...slotsForDay.map((slot) => ({
          kind: "LECTURE" as const,
          start_time: slot.start_time,
          slot,
        })),
        ...breakPeriods.map((bp) => ({
          kind: "BREAK" as const,
          start_time: bp.start_time,
          period: bp,
        })),
      ].sort((a, b) => timeToMinutes(a.start_time) - timeToMinutes(b.start_time));

      result[day] = {
        slotsCount: slotsForDay.length,
        timeline,
      };
    }

    return result;
  }, [classTimetable, breakPeriods]);

  const totalFeeDue = useMemo(() => {
    return unpaidFeeRecords.reduce((acc, f) => acc + (f.amount || 0), 0);
  }, [unpaidFeeRecords]);

  // ---------------------------------------------------------------------------
  // EXAM MARKS FILTERING, SUMMARY & PAGINATION (10 ENTRIES PER PAGE)
  // ---------------------------------------------------------------------------
  const getExamCategory = (exam: ExamMark) => {
    if (exam.exam_type === "MID_TERM" || exam.exam_name.toLowerCase().includes("mid")) return "MID_TERM";
    if (exam.exam_type === "FINAL_TERM" || exam.exam_name.toLowerCase().includes("final")) return "FINAL_TERM";
    if (exam.exam_type === "MONTHLY_TEST" || exam.exam_name.toLowerCase().includes("monthly")) return "MONTHLY_TEST";
    return "OTHER";
  };

  const availableExamSubjects = useMemo(() => {
    const scoped = schoolSubjects.filter(
      (s) =>
        !s.grade_scope ||
        (currentStudent &&
          (s.grade_scope === currentStudent.class_id ||
            s.grade_scope.toLowerCase() === (currentStudent.class_name || "").toLowerCase()))
    );
    const seen = new Set(scoped.map((s) => s.name.trim().toLowerCase()));
    const extra: SchoolSubject[] = [];
    examMarksList.forEach((m) => {
      const name = (m.subject || "").trim();
      const key = name.toLowerCase();
      if (name && !seen.has(key)) {
        seen.add(key);
        extra.push({ id: `exam-subj-${key}`, school_id: m.school_id, name });
      }
    });
    return [...scoped, ...extra];
  }, [schoolSubjects, currentStudent, examMarksList]);

  const filteredExams = useMemo(() => {
    return examMarksList.filter((ex) => {
      const matchesExam =
        selectedExamFilter === "ALL" || getExamCategory(ex) === selectedExamFilter;
      const matchesSubject =
        selectedSubjectFilter === "ALL" ||
        (ex.subject || "").trim().toLowerCase() === selectedSubjectFilter.trim().toLowerCase();
      return matchesExam && matchesSubject;
    });
  }, [examMarksList, selectedExamFilter, selectedSubjectFilter]);

  const paginatedExams = useMemo(() => {
    const totalPages = Math.max(1, Math.ceil(filteredExams.length / EXAMS_PAGE_SIZE));
    const safePage = Math.min(Math.max(1, examPage), totalPages);
    const start = (safePage - 1) * EXAMS_PAGE_SIZE;
    return filteredExams.slice(start, start + EXAMS_PAGE_SIZE);
  }, [filteredExams, examPage]);

  useEffect(() => {
    setExamPage(1);
  }, [selectedExamFilter, selectedSubjectFilter, examMarksList.length]);

  const examTotals = useMemo(() => {
    const totalPossible = filteredExams.reduce((sum, item) => sum + (Number(item.total_marks) || 0), 0);
    const totalObtained = filteredExams.reduce((sum, item) => sum + (Number(item.obtained_marks) || 0), 0);
    const percentage = totalPossible > 0 ? Math.round((totalObtained / totalPossible) * 1000) / 10 : 0;
    return { totalPossible, totalObtained, percentage };
  }, [filteredExams]);

  const totalViewedHomework = filteredHomeworkList.length;
  const doneViewedHomework = filteredHomeworkList.filter((hw) => completedHwIds.includes(hw.id)).length;
  const progressPercent = totalViewedHomework > 0 ? Math.round((doneViewedHomework / totalViewedHomework) * 100) : 0;

  const todayDoneCount = homeworkList
    .filter((hw) => (hw.assigned_date || hw.created_at?.split("T")[0]) === todayDateStr)
    .filter((hw) => completedHwIds.includes(hw.id)).length;

  const toggleHomeworkDone = (hwId: string, hwTitle: string) => {
    setCompletedHwIds((prev) => {
      const isAlreadyDone = prev.includes(hwId);
      const updated = isAlreadyDone ? prev.filter((id) => id !== hwId) : [...prev, hwId];
      try {
        const studentId = currentStudent?.id || currentUser?.id || "std";
        const schoolId = currentUser?.school_id || "sch";
        localStorage.setItem(`attendlix_student_hw_done_${schoolId}_${studentId}`, JSON.stringify(updated));
      } catch (e) {
        console.error("Failed to save completed homework status:", e);
      }

      notify({
        title: isAlreadyDone ? "Task Marked as Pending" : "Task Completed! 🎉",
        title_ur: isAlreadyDone ? "ٹاسک زیر التواء کر دیا گیا" : "ٹاسک مکمل ہو گیا! 🎉",
        message: `${hwTitle} is marked as ${isAlreadyDone ? "pending" : "done"}.`,
        message_ur: isAlreadyDone ? "ہوم ورک زیر التواء ہے" : "ہوم ورک کامیابی سے مکمل ہو گیا",
        type: isAlreadyDone ? "INFO" : "SUCCESS",
        category: "HOMEWORK",
        target_role: "STUDENT_PARENT",
      });

      return updated;
    });
  };

  const refreshData = () => {
    const user = getCurrentUser();
    if (!user) {
      router.push("/login");
      return;
    }
    setCurrentUser(user);
    const sch = getSchool(user.school_id);
    setSchoolData(sch);

    // Find student associated with user (matching identifier or school default)
    const allStudents = getStudents(user.school_id, true);
    const student =
      allStudents.find((s) => s.student_id === user.identifier || s.id === user.id) ||
      allStudents[0] ||
      null;
    setCurrentStudent(student);
    setStaffDirectory(getStaff(user.school_id, true));
    setClassesDirectory(getClasses(user.school_id));
    setSchoolPeriods(getSchoolPeriods(user.school_id));
    const latestSubjects = getSchoolSubjects(user.school_id);
    setSchoolSubjects(latestSubjects);
    setSelectedSubjectFilter((prev) =>
      prev === "ALL" || latestSubjects.some((s) => s.name.trim().toLowerCase() === prev.trim().toLowerCase())
        ? prev
        : "ALL"
    );

    if (student) {
      const targetReaderId = student.id || user.id;
      setAnnouncements(getAnnouncementsForAudience(user.school_id, "STUDENT_PARENT"));
      setHomeworkList(getHomeworkList(user.school_id, student.class_id));
      setClassTimetable(getClassTimetable(user.school_id, student.class_id));
      setExamMarksList(getStudentExamMarks(user.school_id, student.id));
      setFeeRecords(getStudentFeeRecords(user.school_id, student.id));
      setChatMessages(getStudentMessages(user.school_id, student.id));
      setAttendanceRecords(getStudentAttendanceRecords(user.school_id, student.id));
      setStudentReports(getStudentReports(user.school_id, student.id));
      setReadAnnouncementIds(getReadItemIds(user.school_id, targetReaderId, "ANNOUNCEMENT"));
      setReadRemarkIds(getReadItemIds(user.school_id, targetReaderId, "REMARK"));

      try {
        const savedHwDone = localStorage.getItem(`attendlix_student_hw_done_${user.school_id}_${student.id}`);
        if (savedHwDone) {
          setCompletedHwIds(JSON.parse(savedHwDone));
        }
      } catch (e) {
        console.error("Failed to parse saved completed homework:", e);
      }
    }
  };

  useEffect(() => {
    refreshData();
    const user = getCurrentUser();
    if (user) {
      const allStudents = getStudents(user.school_id, true);
      const student =
        allStudents.find((s) => s.student_id === user.identifier || s.id === user.id) ||
        allStudents[0] ||
        null;
      const targetReaderId = student?.id || user.id;
      syncReadItemIdsFromSupabase(user.school_id, targetReaderId, "ANNOUNCEMENT").then((merged) => {
        setReadAnnouncementIds(merged);
      });
      syncReadItemIdsFromSupabase(user.school_id, targetReaderId, "REMARK").then((merged) => {
        setReadRemarkIds(merged);
      });
    }
    const handleReportUpdate = () => {
      refreshData();
    };
    const handleReadReceiptsUpdate = () => {
      const u = getCurrentUser();
      if (!u) return;
      const allStudents = getStudents(u.school_id, true);
      const st =
        allStudents.find((s) => s.student_id === u.identifier || s.id === u.id) ||
        allStudents[0] ||
        null;
      const rid = st?.id || u.id;
      setReadAnnouncementIds(getReadItemIds(u.school_id, rid, "ANNOUNCEMENT"));
      setReadRemarkIds(getReadItemIds(u.school_id, rid, "REMARK"));
    };
    const runHydrate = () => {
      const u = getCurrentUser();
      if (u?.school_id) {
        hydrateSchoolFromSupabase(u.school_id).then((changed) => {
          if (changed) refreshData();
        });
      }
    };

    runHydrate();

    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        runHydrate();
      }
    };

    window.addEventListener("attendlix:report-added", handleReportUpdate);
    window.addEventListener("attendlix:announcements-updated", handleReportUpdate);
    window.addEventListener("attendlix:read-receipts-updated", handleReadReceiptsUpdate);
    window.addEventListener("attendlix:fees-updated", handleReportUpdate);
    window.addEventListener("attendlix:periods-updated", handleReportUpdate);
    window.addEventListener("attendlix:subjects-updated", handleReportUpdate);
    window.addEventListener("attendlix:exam-marks-updated", handleReportUpdate);
    window.addEventListener("attendlix:homework-updated", handleReportUpdate);
    window.addEventListener("attendlix:attendance-updated", handleReportUpdate);
    window.addEventListener("attendlix:students-updated", handleReportUpdate);
    window.addEventListener("attendlix:classes-updated", handleReportUpdate);
    window.addEventListener("attendlix:timetable-updated", handleReportUpdate);
    window.addEventListener("attendlix:school-updated", handleReportUpdate);
    window.addEventListener("attendlix:messages-updated", handleReportUpdate);
    window.addEventListener("attendlix:hydrated", handleReportUpdate);
    window.addEventListener("focus", runHydrate);
    document.addEventListener("visibilitychange", handleVisibilityChange);
    window.addEventListener("storage", handleReportUpdate);
    return () => {
      window.removeEventListener("attendlix:report-added", handleReportUpdate);
      window.removeEventListener("attendlix:announcements-updated", handleReportUpdate);
      window.removeEventListener("attendlix:read-receipts-updated", handleReadReceiptsUpdate);
      window.removeEventListener("attendlix:fees-updated", handleReportUpdate);
      window.removeEventListener("attendlix:periods-updated", handleReportUpdate);
      window.removeEventListener("attendlix:subjects-updated", handleReportUpdate);
      window.removeEventListener("attendlix:exam-marks-updated", handleReportUpdate);
      window.removeEventListener("attendlix:homework-updated", handleReportUpdate);
      window.removeEventListener("attendlix:attendance-updated", handleReportUpdate);
      window.removeEventListener("attendlix:students-updated", handleReportUpdate);
      window.removeEventListener("attendlix:classes-updated", handleReportUpdate);
      window.removeEventListener("attendlix:timetable-updated", handleReportUpdate);
      window.removeEventListener("attendlix:school-updated", handleReportUpdate);
      window.removeEventListener("attendlix:messages-updated", handleReportUpdate);
      window.removeEventListener("attendlix:hydrated", handleReportUpdate);
      window.removeEventListener("focus", runHydrate);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      window.removeEventListener("storage", handleReportUpdate);
    };
  }, []);

  const openTeacherProfile = (teacherId?: string, teacherName?: string) => {
    if (!teacherId && !teacherName) return;
    const strippedName = (teacherName || "").replace(/\s*\(.*?\)\s*/g, "").trim();
    const cleanName = strippedName.toLowerCase();
    const found =
      staffDirectory.find(
        (u) =>
          (teacherId && u.id === teacherId) ||
          (cleanName && u.name.trim().toLowerCase() === cleanName) ||
          (cleanName && u.name.trim().toLowerCase().includes(cleanName))
      ) || null;
    if (found) {
      setSelectedTeacherForProfile(found);
    } else if (strippedName && currentUser) {
      setSelectedTeacherForProfile({
        id: teacherId || `tch-${cleanName.replace(/\s+/g, "-")}`,
        school_id: currentUser.school_id,
        name: strippedName,
        identifier: "TEACHER",
        role: "TEACHER",
        status: "ACTIVE",
        created_at: new Date().toISOString(),
      });
    }
  };

  const handleLogout = () => {
    logout();
    router.push("/login");
  };

  const handleCompletePayment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!paymentModal || !currentUser || !currentStudent) return;
    setPaymentModalError(null);

    const res = submitFeePaymentForVerification(currentUser.school_id, currentStudent.id, {
      recordId: paymentModal.record.id,
      month: paymentModal.record.month,
      year: paymentModal.record.year,
      method: paymentModal.method,
      reference: paymentModal.txnId,
      note: paymentModal.note,
    });

    if (!res.ok) {
      setPaymentModalError(res.error || "Unable to submit payment for verification.");
      return;
    }

    setPaymentSuccessToast(
      isRtl
        ? `✓ ${paymentModal.record.month} کی فیس ادائیگی کی درخواست پرنسپل کی تصدیق کے لیے بھیج دی گئی ہے۔`
        : `✓ Payment details for ${paymentModal.record.month} ${paymentModal.record.year} submitted! Awaiting Principal verification.`
    );
    notify({
      title: "Fee Payment Submitted for Verification",
      title_ur: "فیس تصدیق کے لیے بھیج دی گئی",
      message: `${currentStudent.name} submitted PKR ${paymentModal.record.amount.toLocaleString()} (${paymentModal.record.month} ${paymentModal.record.year}) via ${paymentModal.method}${paymentModal.txnId ? ` • Ref: ${paymentModal.txnId}` : ""}.`,
      message_ur: `${currentStudent.name} نے ${paymentModal.record.month} کی فیس کی تصدیق کے لیے درخواست بھیجی ہے۔`,
      type: "INFO",
      category: "FEE",
      target_role: "PRINCIPAL",
    });
    notify({
      title: "Submission Received — Pending Approval",
      title_ur: "درخواست موصول — منظوری زیر التواء",
      message: `Your payment submission for ${paymentModal.record.month} ${paymentModal.record.year} is awaiting Principal verification.`,
      message_ur: `${paymentModal.record.month} کی فیس پرنسپل کی تصدیق کے بعد ادا شدہ ہو گی۔`,
      type: "INFO",
      category: "FEE",
      target_role: "STUDENT_PARENT",
    });
    setPaymentModal(null);
    refreshData();
    setTimeout(() => setPaymentSuccessToast(null), 6000);
  };

  const handleSendMessageToTeacher = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser || !currentStudent || !newMessageText.trim()) return;

    sendTeacherMessage(
      currentUser.school_id,
      currentStudent.id,
      currentStudent.name,
      newMessageText,
      "PARENT"
    );
    notify({
      title: "Message Sent to Teacher",
      title_ur: "استاد کو پیغام بھیج دیا گیا",
      message: `Your message has been sent to the class teacher thread.`,
      message_ur: `آپ کا میسج کلاس ٹیچر کو بھیج دیا گیا۔`,
      type: "INFO",
      category: "CHAT",
      target_role: "STUDENT_PARENT",
    });
    setNewMessageText("");
    setChatContextBadge(null);
    setChatMessages(getStudentMessages(currentUser.school_id, currentStudent.id));
  };

  const handleAskTeacherAboutHomework = (hw: Homework) => {
    const defaultText = isRtl
      ? `محترم استاد، مجھے ${hw.subject} کے ہوم ورک "${hw.title}" کے بارے میں سوال ہے: `
      : `Respected Teacher, I have a question regarding the ${hw.subject} homework "${hw.title}": `;
    setNewMessageText(defaultText);
    setChatContextBadge({
      title: `${hw.subject}: ${hw.title}`,
      category: "HOMEWORK",
    });
    setActiveTab("chat");
  };

  const handleAskTeacherAboutRemark = (rep: StudentReport) => {
    const categoryName = {
      ACADEMIC: "Academic Progress",
      PARTICIPATION: "Class Participation",
      BEHAVIOUR: "Discipline & Conduct",
      GENERAL: "General Note",
    }[rep.category] || "Teacher Remark";

    const defaultText = isRtl
      ? `محترم استاد، آپ کے مشاہدے (${categoryName}) کے بارے میں سوال ہے: `
      : `Respected ${rep.teacher_name || "Teacher"}, regarding your remark on ${categoryName} ("${rep.remarks.slice(0, 45)}${rep.remarks.length > 45 ? "..." : ""}"): `;
    setNewMessageText(defaultText);
    setChatContextBadge({
      title: `${categoryName}: "${rep.remarks.slice(0, 30)}..."`,
      category: "REMARK",
    });
    setActiveTab("chat");
  };

  const handleSendLeaveNote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser || !currentStudent) return;

    const formattedLeaveMessage = `📋 [LEAVE / ABSENCE NOTE]\n📅 Date: ${leaveDate}\n📌 Reason: ${leaveReason}${leaveNote.trim() ? `\n📝 Details: "${leaveNote.trim()}"` : ""}\n👤 Student: ${currentStudent.name} (Roll #${currentStudent.roll_no})\n✉️ Submitted by: ${currentUser.name} (Parent)`;

    sendTeacherMessage(
      currentUser.school_id,
      currentStudent.id,
      currentStudent.name,
      formattedLeaveMessage,
      "PARENT"
    );

    setChatMessages(getStudentMessages(currentUser.school_id, currentStudent.id));

    notify({
      title: "Leave Note Sent to Teacher",
      title_ur: "رخصت کا نوٹ استاد کو ارسال کر دیا گیا",
      message: `Leave note for ${leaveDate} (${leaveReason}) has been recorded and sent to class teacher.`,
      message_ur: `${leaveDate} کے لیے رخصت کا نوٹ کلاس ٹیچر کو بھیج دیا گیا۔`,
      type: "SUCCESS",
      category: "ATTENDANCE",
      target_role: "STUDENT_PARENT",
    });

    notify({
      title: "New Leave / Absence Note Received",
      title_ur: "رخصت کا نیا نوٹ موصول ہوا",
      message: `${currentStudent.name} (Roll #${currentStudent.roll_no}) reported absent/leave for ${leaveDate}: ${leaveReason}.`,
      message_ur: `${currentStudent.name} نے ${leaveDate} کے لیے رخصت کی اطلاع دی ہے۔`,
      type: "INFO",
      category: "ATTENDANCE",
      target_role: "TEACHER",
    });

    setLeaveSuccessToast(`✓ Leave note for ${leaveDate} sent to class teacher!`);
    setTimeout(() => setLeaveSuccessToast(null), 6000);
    setShowLeaveModal(false);
    setLeaveNote("");
  };

  // Read / Unread tracking & Pagination for Announcements and Teacher Remarks
  const readAnnouncementSet = useMemo(() => new Set(readAnnouncementIds), [readAnnouncementIds]);
  const readRemarkSet = useMemo(() => new Set(readRemarkIds), [readRemarkIds]);

  const unreadAnnouncementIds = useMemo(
    () => announcements.filter((a) => !readAnnouncementSet.has(a.id)).map((a) => a.id),
    [announcements, readAnnouncementSet]
  );
  const unreadRemarkIds = useMemo(
    () => studentReports.filter((r) => !readRemarkSet.has(r.id)).map((r) => r.id),
    [studentReports, readRemarkSet]
  );

  const unreadAnnouncementsCount = unreadAnnouncementIds.length;
  const unreadRemarksCount = unreadRemarkIds.length;

  const studentReaderId = currentStudent?.id || currentUser?.id || "";

  const handleMarkAnnouncementRead = (annId: string) => {
    if (!currentUser || !studentReaderId) return;
    setReadAnnouncementIds(markItemAsRead(currentUser.school_id, studentReaderId, "ANNOUNCEMENT", annId));
  };

  const handleMarkAllAnnouncementsRead = () => {
    if (!currentUser || !studentReaderId || unreadAnnouncementIds.length === 0) return;
    setReadAnnouncementIds(
      markAllItemsAsRead(currentUser.school_id, studentReaderId, "ANNOUNCEMENT", unreadAnnouncementIds)
    );
  };

  const handleMarkRemarkRead = (remarkId: string) => {
    if (!currentUser || !studentReaderId) return;
    setReadRemarkIds(markItemAsRead(currentUser.school_id, studentReaderId, "REMARK", remarkId));
  };

  const handleMarkAllRemarksRead = () => {
    if (!currentUser || !studentReaderId || unreadRemarkIds.length === 0) return;
    setReadRemarkIds(
      markAllItemsAsRead(currentUser.school_id, studentReaderId, "REMARK", unreadRemarkIds)
    );
  };

  // Filtered school announcements for dedicated tab
  const filteredAnnouncements = useMemo(() => {
    return announcements.filter((ann) => {
      const matchesPriority = announcementFilter === "ALL" || ann.priority === announcementFilter;
      const q = announcementSearch.toLowerCase().trim();
      const matchesQuery = !q || ann.title.toLowerCase().includes(q) || ann.content.toLowerCase().includes(q);
      return matchesPriority && matchesQuery;
    });
  }, [announcements, announcementFilter, announcementSearch]);

  const announcementTotalPages = Math.max(
    1,
    Math.ceil(filteredAnnouncements.length / ANNOUNCEMENTS_PAGE_SIZE)
  );
  const effectiveAnnouncementPage = Math.min(announcementPage, announcementTotalPages);
  const paginatedAnnouncements = useMemo(() => {
    const start = (effectiveAnnouncementPage - 1) * ANNOUNCEMENTS_PAGE_SIZE;
    return filteredAnnouncements.slice(start, start + ANNOUNCEMENTS_PAGE_SIZE);
  }, [filteredAnnouncements, effectiveAnnouncementPage]);

  const remarksTotalPages = Math.max(1, Math.ceil(studentReports.length / REMARKS_PAGE_SIZE));
  const effectiveRemarksPage = Math.min(remarksPage, remarksTotalPages);
  const paginatedStudentReports = useMemo(() => {
    const start = (effectiveRemarksPage - 1) * REMARKS_PAGE_SIZE;
    return studentReports.slice(start, start + REMARKS_PAGE_SIZE);
  }, [studentReports, effectiveRemarksPage]);

  useEffect(() => {
    setAnnouncementPage(1);
  }, [announcementFilter, announcementSearch]);

  // ---------------------------------------------------------------------------
  // STUDENT / PARENT OVERVIEW — REAL-DATA ERP SNAPSHOT & INTERACTIVE CHART
  // ---------------------------------------------------------------------------
  const studentOverviewSummary = useMemo(() => {
    const monthRecords = attendanceRecords.filter((r) =>
      r.date.startsWith(currentMonthKey)
    );
    const scopedRecords = monthRecords.length > 0 ? monthRecords : attendanceRecords;
    const mPresent = scopedRecords.filter((r) => r.status === "PRESENT").length;
    const mLate = scopedRecords.filter((r) => r.status === "LATE").length;
    const mAbsent = scopedRecords.filter((r) => r.status === "ABSENT").length;
    const mLeave = scopedRecords.filter((r) => r.status === "LEAVE").length;
    const mTotal = scopedRecords.length;
    const monthRate = mTotal > 0 ? Math.round(((mPresent + mLate) / mTotal) * 100) : 0;

    const totalPossible = examMarksList.reduce((sum, item) => sum + (Number(item.total_marks) || 0), 0);
    const totalObtained = examMarksList.reduce((sum, item) => sum + (Number(item.obtained_marks) || 0), 0);
    const academicPct = totalPossible > 0 ? Math.round((totalObtained / totalPossible) * 1000) / 10 : 0;
    const academicGrade =
      academicPct >= 80
        ? "A+"
        : academicPct >= 70
        ? "A"
        : academicPct >= 60
        ? "B"
        : academicPct >= 50
        ? "C"
        : academicPct >= 40
        ? "D"
        : examMarksList.length > 0
        ? "F"
        : "—";

    const activeHomeworkPendingCount = homeworkList.filter(
      (hw) => !completedHwIds.includes(hw.id)
    ).length;

    const latestVoucher = feeRecords[0] || null;
    const feeState: "PAID" | "PENDING_VERIFICATION" | "UNPAID" =
      totalFeeDue === 0
        ? "PAID"
        : pendingFeeCount > 0
        ? "PENDING_VERIFICATION"
        : "UNPAID";

    return {
      monthLabel: formatAttendanceMonthLabel(currentMonthKey),
      usingFallbackAttendance: monthRecords.length === 0 && attendanceRecords.length > 0,
      monthRate,
      mPresent,
      mLate,
      mAbsent,
      mLeave,
      mTotal,
      academicPct,
      academicGrade,
      examsCount: examMarksList.length,
      totalHomeworkCount: homeworkList.length,
      activeHomeworkPendingCount,
      latestVoucher,
      feeState,
      feeAmount: totalFeeDue > 0 ? totalFeeDue : latestVoucher?.amount || 0,
    };
  }, [
    attendanceRecords,
    currentMonthKey,
    examMarksList,
    homeworkList,
    completedHwIds,
    feeRecords,
    totalFeeDue,
    pendingFeeCount,
    isRtl,
  ]);

  const studentOverviewChart = useMemo(() => {
    type StudentBarItem = {
      id: string;
      label: string;
      sublabel: string;
      pct: number;
      isLow: boolean;
      primaryDetail: string;
      secondaryDetail: string;
      drillTab: "exams" | "attendance";
      drillSubject?: string;
      drillMonth?: string;
      drillDate?: string;
    };

    if (overviewChartMode === "subject_scores") {
      const bySubject = new Map<string, { obt: number; tot: number; count: number }>();
      examMarksList.forEach((m) => {
        const subj = (m.subject || "Subject").trim();
        const cur = bySubject.get(subj) || { obt: 0, tot: 0, count: 0 };
        cur.obt += Number(m.obtained_marks) || 0;
        cur.tot += Number(m.total_marks) || 0;
        cur.count += 1;
        bySubject.set(subj, cur);
      });

      const bars: StudentBarItem[] = Array.from(bySubject.entries())
        .map(([subj, val]) => {
          const pct = val.tot > 0 ? Math.round((val.obt / val.tot) * 100) : 0;
          return {
            id: subj,
            label: subj.length > 11 ? `${subj.slice(0, 10)}…` : subj,
            sublabel: `${val.obt}/${val.tot}`,
            pct,
            isLow: pct < 60,
            primaryDetail: `${subj}: ${pct}%`,
            secondaryDetail: `${val.obt}/${val.tot} ${isRtl ? "کل نمبرات" : "marks across"} ${val.count} ${
              val.count === 1 ? (isRtl ? "ٹیسٹ" : "assessment") : isRtl ? "ٹیسٹس" : "assessments"
            }`,
            drillTab: "exams" as const,
            drillSubject: subj,
          };
        })
        .sort((a, b) => b.pct - a.pct)
        .slice(0, 7);

      const headlinePct =
        bars.length > 0 ? Math.round(bars.reduce((acc, b) => acc + b.pct, 0) / bars.length) : 0;

      return {
        bars,
        headlinePct,
        summaryText:
          bars.length > 0
            ? isRtl
              ? `${bars.length} مضامین میں امتحانی کارکردگی`
              : `Subject-wise performance across ${bars.length} subject(s)`
            : isRtl
            ? "ابھی تک کوئی امتحانی نمبر درج نہیں ہوئے"
            : "No exam scores recorded yet",
      };
    }

    // Mode: Attendance Overview (multi-month if >= 2 months present, otherwise recent 6 recorded days)
    const byMonth = new Map<
      string,
      { present: number; late: number; absent: number; leave: number; total: number }
    >();
    attendanceRecords.forEach((r) => {
      if (!r.date || r.date.length < 7) return;
      const ym = r.date.slice(0, 7);
      const cur = byMonth.get(ym) || { present: 0, late: 0, absent: 0, leave: 0, total: 0 };
      if (r.status === "PRESENT") cur.present++;
      else if (r.status === "LATE") cur.late++;
      else if (r.status === "ABSENT") cur.absent++;
      else if (r.status === "LEAVE") cur.leave++;
      cur.total++;
      byMonth.set(ym, cur);
    });

    if (byMonth.size >= 2) {
      const bars: StudentBarItem[] = Array.from(byMonth.entries())
        .sort(([a], [b]) => a.localeCompare(b))
        .slice(-6)
        .map(([ym, stats]) => {
          const pct =
            stats.total > 0
              ? Math.round(((stats.present + stats.late) / stats.total) * 100)
              : 0;
          const [y, m] = ym.split("-").map(Number);
          const monthDate = new Date(y, m - 1, 1);
          const shortMonth = monthDate.toLocaleDateString(isRtl ? "ur-PK" : "en-US", {
            month: "short",
          });
          return {
            id: ym,
            label: shortMonth,
            sublabel: `${stats.present + stats.late}/${stats.total}d`,
            pct,
            isLow: pct < 75,
            primaryDetail: `${formatAttendanceMonthLabel(ym)}: ${pct}%`,
            secondaryDetail: `${stats.present} Present • ${stats.absent} Absent • ${stats.late} Late • ${stats.leave} Leave`,
            drillTab: "attendance" as const,
            drillMonth: ym,
          };
        });

      const headlinePct =
        bars.length > 0 ? Math.round(bars.reduce((acc, b) => acc + b.pct, 0) / bars.length) : 0;

      return {
        bars,
        headlinePct,
        summaryText: isRtl
          ? `${bars.length} مہینوں کی ماہانہ حاضری کی شرح`
          : `Monthly attendance rate across ${bars.length} recorded months`,
      };
    }

    // Recent up to 6 recorded school days fallback when < 2 months exist
    const recentDays = [...attendanceRecords]
      .sort((a, b) => a.date.localeCompare(b.date))
      .slice(-6);
    const bars: StudentBarItem[] = recentDays.map((r) => {
      const pct = r.status === "PRESENT" ? 100 : r.status === "LATE" ? 80 : 0;
      const [yy, mm, dd] = r.date.split("-").map(Number);
      const dt = new Date(yy, mm - 1, dd);
      const dayLabel = dt.toLocaleDateString(isRtl ? "ur-PK" : "en-US", { weekday: "short" });
      const dateLabel = dt.toLocaleDateString(isRtl ? "ur-PK" : "en-US", { day: "numeric", month: "short" });
      return {
        id: r.id,
        label: dayLabel,
        sublabel: dateLabel,
        pct,
        isLow: r.status === "ABSENT",
        primaryDetail: `${dateLabel}: ${r.status}`,
        secondaryDetail: cleanRemarkText(r.remarks) || `Recorded by ${r.marked_by || "Class Teacher"}`,
        drillTab: "attendance" as const,
        drillDate: r.date,
      };
    });

    return {
      bars,
      headlinePct: studentOverviewSummary.monthRate,
      summaryText: isRtl
        ? `حالیہ ${bars.length} تعلیمی دنوں کی حاضری`
        : `Attendance across last ${bars.length} recorded school day(s)`,
    };
  }, [overviewChartMode, examMarksList, attendanceRecords, studentOverviewSummary.monthRate, isRtl]);

  const studentOverviewUpdates = useMemo(() => {
    const homeworkPreview = [...homeworkList]
      .sort((a, b) =>
        (b.assigned_date || b.created_at || "").localeCompare(a.assigned_date || a.created_at || "")
      )
      .slice(0, 4);

    type NoticeOrRemarkItem = {
      id: string;
      kind: "ANNOUNCEMENT" | "REMARK";
      title: string;
      preview: string;
      createdAt: string;
      unread: boolean;
      rawId: string;
      teacherName?: string;
    };

    const noticeItems: NoticeOrRemarkItem[] = [
      ...announcements.map((ann) => ({
        id: `ann-${ann.id}`,
        kind: "ANNOUNCEMENT" as const,
        title: ann.title,
        preview: ann.content,
        createdAt: ann.created_at,
        unread: !readAnnouncementSet.has(ann.id),
        rawId: ann.id,
      })),
      ...studentReports.map((rep) => ({
        id: `rep-${rep.id}`,
        kind: "REMARK" as const,
        title: rep.teacher_name || (isRtl ? "استاد کا مشاہدہ" : "Teacher Remark"),
        preview:
          cleanRemarkText(rep.remarks) ||
          (isRtl ? "مثبت تعلیمی پیش رفت درج کی گئی۔" : "Positive classroom progress noted."),
        createdAt: rep.created_at,
        unread: !readRemarkSet.has(rep.id),
        rawId: rep.id,
        teacherName: rep.teacher_name,
      })),
    ]
      .sort((a, b) => {
        if (a.unread !== b.unread) return a.unread ? -1 : 1;
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      })
      .slice(0, Math.max(2, 10 - homeworkPreview.length));

    return { homeworkPreview, noticeItems };
  }, [homeworkList, announcements, studentReports, readAnnouncementSet, readRemarkSet, isRtl]);

  const studentNavItems = [
    { id: "overview", label: t.tabOverview || "Overview", icon: School },
    { id: "announcements", label: isRtl ? "سرکاری اعلانات" : "Announcements", icon: Megaphone, badge: unreadAnnouncementsCount > 0 ? unreadAnnouncementsCount : undefined },
    { id: "reports", label: isRtl ? "اساتذہ کی رپورٹس" : "Teacher Remarks", icon: FileText, badge: unreadRemarksCount > 0 ? unreadRemarksCount : undefined },
    { id: "attendance", label: isRtl ? "حاضری کا ریکارڈ" : "Attendance Record", icon: CalendarCheck },
    { id: "homework", label: isRtl ? "ہوم ورک ڈائری" : "Homework Diary", icon: BookOpen },
    { id: "timetable", label: t.tabTimetable || "Timetable", icon: Clock },
    { id: "exams", label: t.tabExams || "Exam Marks", icon: Award },
    { id: "fees", label: isRtl ? "فیس کی صورتحال" : "Fee Status", icon: CreditCard },
    { id: "chat", label: t.tabChat || "Teacher Chat", icon: MessageSquare },
    { id: "settings", label: isRtl ? "سیٹنگز" : "Settings", icon: Settings },
  ];

  return (
    <DashboardShell
      currentUser={currentUser}
      schoolName={schoolData?.name || "Beacon Grammar School"}
      schoolCity={schoolData?.city || "Lahore"}
      tenantId={currentStudent?.student_id}
      navItems={studentNavItems}
      activeTab={activeTab}
      onTabChange={(tabId) => setActiveTab(tabId as any)}
      onLogout={handleLogout}
    >
      <div className="space-y-4 sm:space-y-6">
        {/* Payment Toast */}
        {paymentSuccessToast && (
          <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-300 text-emerald-800 text-xs font-semibold flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
            <span>{paymentSuccessToast}</span>
          </div>
        )}

        {/* ========================================================================= */}
        {/* TAB 1: STUDENT / PARENT EXECUTIVE OVERVIEW                                */}
        {/* ========================================================================= */}
        {activeTab === "overview" && (() => {
          const hoveredBar =
            overviewHoveredBarIdx !== null && studentOverviewChart.bars[overviewHoveredBarIdx]
              ? studentOverviewChart.bars[overviewHoveredBarIdx]
              : studentOverviewChart.bars.length > 0
              ? studentOverviewChart.bars[studentOverviewChart.bars.length - 1]
              : null;

          const dayPillLabels: { id: DayOfWeek; en: string; ur: string }[] = [
            { id: "MON", en: "Mon", ur: "پیر" },
            { id: "TUE", en: "Tue", ur: "منگل" },
            { id: "WED", en: "Wed", ur: "بدھ" },
            { id: "THU", en: "Thu", ur: "جمعرات" },
            { id: "FRI", en: "Fri", ur: "جمعہ" },
            { id: "SAT", en: "Sat", ur: "ہفتہ" },
          ];

          const selectedDaySchedule = timetableByDay[overviewScheduleDay]?.timeline || [];

          const handleDrillFromStudentBar = (
            bar: (typeof studentOverviewChart.bars)[number]
          ) => {
            if (bar.drillTab === "exams") {
              setSelectedExamFilter("ALL");
              if (bar.drillSubject) setSelectedSubjectFilter(bar.drillSubject);
              setActiveTab("exams");
              return;
            }
            if (bar.drillMonth) {
              setAttendanceDateMode("ALL");
              setAttendanceCalendarDate("");
              setAttendanceMonthFilter(bar.drillMonth);
            } else if (bar.drillDate) {
              setAttendanceDateMode("CUSTOM");
              setAttendanceCalendarDate(bar.drillDate);
            }
            setActiveTab("attendance");
          };

          const todayStatusLabel =
            todayAttendance?.status === "PRESENT"
              ? isRtl
                ? "حاضر"
                : "Present"
              : todayAttendance?.status === "LATE"
              ? isRtl
                ? "تاخیر"
                : "Late"
              : todayAttendance?.status === "ABSENT"
              ? isRtl
                ? "غیر حاضر"
                : "Absent"
              : todayAttendance?.status === "LEAVE"
              ? isRtl
                ? "رخصت"
                : "Leave"
              : isRtl
              ? "زیر التواء"
              : "Pending";

          return (
            <div className="space-y-5 sm:space-y-6">
              {/* Warm Student Identity Header */}
              <div className="p-4 sm:p-5 rounded-2xl bg-white border border-slate-200/80 shadow-[0_8px_30px_rgb(0,0,0,0.03)] flex flex-col xl:flex-row xl:items-center justify-between gap-4">
                <div className="flex items-center gap-3.5 min-w-0">
                  {currentStudent?.avatar_url || currentUser?.avatar_url ? (
                    <img
                      src={currentStudent?.avatar_url || currentUser?.avatar_url}
                      alt={currentStudent?.name || "Student"}
                      className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl object-cover border-2 border-[#10B981]/40 shadow-2xs flex-shrink-0"
                    />
                  ) : (
                    <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl bg-gradient-to-br from-[#064E3B] to-[#047857] text-emerald-100 flex items-center justify-center font-extrabold text-lg sm:text-xl shadow-sm flex-shrink-0">
                      {currentStudent?.name?.charAt(0) || currentUser?.name?.charAt(0) || "S"}
                    </div>
                  )}

                  <div className="min-w-0 space-y-0.5">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h1 className="text-lg sm:text-2xl font-extrabold text-slate-900 tracking-tight truncate">
                        {currentStudent?.name || currentUser?.name}
                      </h1>
                      <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-emerald-50 text-[#064E3B] border border-emerald-200 tabular-nums">
                        {isRtl ? "رول نمبر" : "Roll"} #{currentStudent?.roll_no || "01"}
                      </span>
                    </div>

                    <div className="text-xs text-slate-600 flex flex-wrap items-center gap-x-2 gap-y-0.5">
                      <span className="font-semibold text-slate-800">
                        {currentStudent?.class_name} ({isRtl ? `سیکشن ${currentStudent?.section}` : `Section ${currentStudent?.section}`})
                      </span>
                      <span>•</span>
                      <span className="text-slate-500">
                        {schoolData?.name}
                      </span>
                      <span>•</span>
                      <button
                        type="button"
                        onClick={() => openTeacherProfile(undefined, classTeacherName)}
                        className="font-bold text-[#064E3B] hover:underline cursor-pointer"
                      >
                        {classTeacherName}
                      </button>
                    </div>
                  </div>
                </div>

                {/* Parent Quick Actions */}
                <div className="flex flex-wrap items-center gap-2 self-start xl:self-auto">
                  <button
                    type="button"
                    onClick={() => {
                      setLeaveDate(todayDateStr);
                      setShowLeaveModal(true);
                    }}
                    className="px-4 py-2 min-h-[44px] rounded-xl text-xs font-bold bg-[#064E3B] hover:bg-[#047857] text-white shadow-xs transition-all flex items-center gap-1.5 cursor-pointer"
                  >
                    <Send className="w-3.5 h-3.5 text-emerald-300" />
                    <span>{isRtl ? "رخصت نوٹ بھیجیں" : "Submit Leave Note"}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab("chat")}
                    className="px-3.5 py-2 min-h-[44px] rounded-xl text-xs font-bold bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 transition-all flex items-center gap-1.5 cursor-pointer"
                  >
                    <MessageSquare className="w-3.5 h-3.5 text-[#047857]" />
                    <span>{isRtl ? "استاد سے رابطہ" : "Ask Teacher"}</span>
                  </button>
                </div>
              </div>

              {/* 1. Signature Emerald Hero KPI & 4-Card Student Snapshot Row */}
              <div className="grid grid-cols-2 xl:grid-cols-4 gap-3.5 sm:gap-4">
                {/* Card 1: Lead Emerald Hero Card — Current Month Attendance */}
                <button
                  type="button"
                  onClick={() => {
                    setAttendanceDateMode("ALL");
                    setAttendanceCalendarDate("");
                    setAttendanceMonthFilter(
                      studentOverviewSummary.usingFallbackAttendance ? "ALL" : currentMonthKey
                    );
                    setActiveTab("attendance");
                  }}
                  className="p-4 sm:p-5 rounded-2xl bg-gradient-to-br from-[#064E3B] via-[#054434] to-[#047857] text-white shadow-lg shadow-emerald-950/10 hover:-translate-y-0.5 hover:shadow-xl transition-all text-start cursor-pointer flex flex-col justify-between group"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-200/90 truncate">
                      {studentOverviewSummary.usingFallbackAttendance
                        ? isRtl
                          ? "مجموعی حاضری"
                          : "Overall Attendance"
                        : isRtl
                        ? `حاضری (${studentOverviewSummary.monthLabel})`
                        : studentOverviewSummary.monthLabel}
                    </span>
                    <div className="w-8 h-8 rounded-xl bg-white/15 border border-white/15 text-emerald-200 flex items-center justify-center flex-shrink-0">
                      <CalendarCheck className="w-4 h-4" />
                    </div>
                  </div>

                  <div className="mt-3 flex items-baseline gap-2 flex-wrap">
                    <span className="text-2xl sm:text-3xl font-extrabold tracking-tight tabular-nums text-white">
                      {studentOverviewSummary.monthRate}%
                    </span>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#10B981]/25 text-emerald-100 border border-[#10B981]/40">
                      {isRtl ? "آج:" : "Today:"} {todayStatusLabel}
                    </span>
                  </div>

                  <div className="mt-3 pt-2.5 border-t border-white/15 flex items-center justify-between gap-2 text-[11px] font-semibold text-emerald-100/90 tabular-nums">
                    <span>
                      P:{studentOverviewSummary.mPresent} • A:{studentOverviewSummary.mAbsent} • L:{studentOverviewSummary.mLate + studentOverviewSummary.mLeave}
                    </span>
                    <span className="inline-flex items-center gap-0.5 text-emerald-200 group-hover:translate-x-0.5 rtl:group-hover:-translate-x-0.5 transition-transform flex-shrink-0">
                      <span>{isRtl ? "ریکارڈ" : "Record"}</span>
                      <ChevronRight className="w-3.5 h-3.5 rtl:rotate-180" />
                    </span>
                  </div>
                </button>

                {/* Card 2: Homework & Tasks */}
                <button
                  type="button"
                  onClick={() => {
                    setHomeworkDateFilter("ALL");
                    setCustomCalendarDate("");
                    setActiveTab("homework");
                  }}
                  className="p-4 sm:p-5 rounded-2xl bg-white border border-slate-200/80 shadow-[0_8px_30px_rgb(0,0,0,0.03)] hover:border-emerald-300 transition-all text-start cursor-pointer flex flex-col justify-between group"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                      {isRtl ? "ہوم ورک اور ٹاسکس" : "Homework & Tasks"}
                    </span>
                    <div className="w-8 h-8 rounded-xl bg-emerald-50 text-[#047857] flex items-center justify-center flex-shrink-0">
                      <BookOpen className="w-4 h-4" />
                    </div>
                  </div>

                  <div className="mt-3 flex items-baseline gap-2 flex-wrap">
                    <span className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight tabular-nums">
                      {studentOverviewSummary.totalHomeworkCount}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold border tabular-nums ${
                        studentOverviewSummary.activeHomeworkPendingCount === 0
                          ? "bg-emerald-50 text-[#064E3B] border-emerald-200"
                          : "bg-amber-50 text-amber-800 border-amber-200"
                      }`}
                    >
                      {studentOverviewSummary.activeHomeworkPendingCount === 0
                        ? isRtl
                          ? "سب مکمل"
                          : "All Done"
                        : `${studentOverviewSummary.activeHomeworkPendingCount} ${
                            isRtl ? "باقی" : "Pending"
                          }`}
                    </span>
                  </div>

                  <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center justify-between text-[11px] font-semibold text-slate-500">
                    <span className="tabular-nums">
                      {todayHomeworkCount}{" "}
                      {isRtl ? "آج کا ہوم ورک" : "assigned today"}
                    </span>
                    <span className="font-bold text-[#064E3B] inline-flex items-center gap-0.5 group-hover:translate-x-0.5 rtl:group-hover:-translate-x-0.5 transition-transform">
                      <span>{isRtl ? "ڈائری" : "Diary"}</span>
                      <ChevronRight className="w-3.5 h-3.5 rtl:rotate-180" />
                    </span>
                  </div>
                </button>

                {/* Card 3: Academic Standing */}
                <button
                  type="button"
                  onClick={() => {
                    setSelectedExamFilter("ALL");
                    setSelectedSubjectFilter("ALL");
                    setActiveTab("exams");
                  }}
                  className="p-4 sm:p-5 rounded-2xl bg-white border border-slate-200/80 shadow-[0_8px_30px_rgb(0,0,0,0.03)] hover:border-emerald-300 transition-all text-start cursor-pointer flex flex-col justify-between group"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                      {isRtl ? "تعلیمی کارکردگی" : "Academic Standing"}
                    </span>
                    <div className="w-8 h-8 rounded-xl bg-emerald-50 text-[#047857] flex items-center justify-center flex-shrink-0">
                      <Award className="w-4 h-4" />
                    </div>
                  </div>

                  <div className="mt-3 flex items-baseline gap-2 flex-wrap">
                    <span className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight tabular-nums">
                      {studentOverviewSummary.academicPct}%
                    </span>
                    <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-emerald-50 text-[#064E3B] border border-emerald-200">
                      {isRtl ? "گریڈ" : "Grade"} {studentOverviewSummary.academicGrade}
                    </span>
                  </div>

                  <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center justify-between text-[11px] font-semibold text-slate-500">
                    <span className="tabular-nums">
                      {studentOverviewSummary.examsCount}{" "}
                      {isRtl ? "امتحانی اندراج" : "recorded tests"}
                    </span>
                    <span className="font-bold text-[#064E3B] inline-flex items-center gap-0.5 group-hover:translate-x-0.5 rtl:group-hover:-translate-x-0.5 transition-transform">
                      <span>{isRtl ? "نمبرات" : "Marks"}</span>
                      <ChevronRight className="w-3.5 h-3.5 rtl:rotate-180" />
                    </span>
                  </div>
                </button>

                {/* Card 4: Fee Status */}
                <button
                  type="button"
                  onClick={() => setActiveTab("fees")}
                  className="p-4 sm:p-5 rounded-2xl bg-white border border-slate-200/80 shadow-[0_8px_30px_rgb(0,0,0,0.03)] hover:border-emerald-300 transition-all text-start cursor-pointer flex flex-col justify-between group"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                      {isRtl ? "فیس کی صورتحال" : "Fee Status"}
                    </span>
                    <div className="w-8 h-8 rounded-xl bg-emerald-50 text-[#047857] flex items-center justify-center flex-shrink-0">
                      <CreditCard className="w-4 h-4" />
                    </div>
                  </div>

                  <div className="mt-3 flex items-baseline gap-2 flex-wrap">
                    <span className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight tabular-nums">
                      {studentOverviewSummary.feeState === "PAID"
                        ? isRtl
                          ? "ادا شدہ"
                          : "Paid"
                        : `PKR ${studentOverviewSummary.feeAmount.toLocaleString()}`}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                        studentOverviewSummary.feeState === "PAID"
                          ? "bg-emerald-50 text-[#064E3B] border-emerald-200"
                          : studentOverviewSummary.feeState === "PENDING_VERIFICATION"
                          ? "bg-sky-50 text-sky-700 border-sky-200"
                          : "bg-amber-50 text-amber-800 border-amber-200"
                      }`}
                    >
                      {studentOverviewSummary.feeState === "PAID"
                        ? isRtl
                          ? "مکمل"
                          : "Cleared"
                        : studentOverviewSummary.feeState === "PENDING_VERIFICATION"
                        ? isRtl
                          ? "تصدیق زیر التواء"
                          : "Pending Review"
                        : isRtl
                        ? "واجب الادا"
                        : "Unpaid"}
                    </span>
                  </div>

                  <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center justify-between text-[11px] font-semibold text-slate-500">
                    <span className="truncate">
                      {studentOverviewSummary.latestVoucher
                        ? `${studentOverviewSummary.latestVoucher.month} ${studentOverviewSummary.latestVoucher.year}`
                        : isRtl
                        ? "واؤچر لاگ"
                        : "Monthly Voucher"}
                    </span>
                    <span className="font-bold text-[#064E3B] inline-flex items-center gap-0.5 group-hover:translate-x-0.5 rtl:group-hover:-translate-x-0.5 transition-transform flex-shrink-0">
                      <span>{isRtl ? "تفصیل" : "Fees"}</span>
                      <ChevronRight className="w-3.5 h-3.5 rtl:rotate-180" />
                    </span>
                  </div>
                </button>
              </div>

              {/* 2 & 3. Main ERP Grid: Centerpiece Interactive Chart + Right Timetable & Updates */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
                {/* LEFT / PRIMARY COLUMN: Centerpiece Interactive Chart */}
                <div className="lg:col-span-7 xl:col-span-8 bg-white rounded-2xl border border-slate-200/80 shadow-[0_8px_30px_rgb(0,0,0,0.03)] p-4 sm:p-6 space-y-5">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
                    <div className="space-y-0.5">
                      <div className="flex items-center gap-2">
                        <div className="w-8 h-8 rounded-xl bg-emerald-50 text-[#064E3B] flex items-center justify-center flex-shrink-0">
                          <BarChart3 className="w-4 h-4" />
                        </div>
                        <h2 className="text-base sm:text-lg font-extrabold text-slate-900 tracking-tight">
                          {overviewChartMode === "subject_scores"
                            ? isRtl
                              ? "مضامین کے نمبرات اور تعلیمی گراف"
                              : "Subject Performance Analytics"
                            : isRtl
                            ? "حاضری کا ماہانہ اور روزانہ جائزہ"
                            : "Attendance Performance Trend"}
                        </h2>
                      </div>
                      <p className="text-xs text-slate-500">{studentOverviewChart.summaryText}</p>
                    </div>

                    {/* Interactive Mode Switcher */}
                    <div className="inline-flex p-1 rounded-xl bg-slate-100 border border-slate-200/70 self-start sm:self-auto">
                      <button
                        type="button"
                        onClick={() => {
                          setOverviewChartMode("subject_scores");
                          setOverviewHoveredBarIdx(null);
                        }}
                        className={`px-3 py-2 min-h-[44px] rounded-lg text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                          overviewChartMode === "subject_scores"
                            ? "bg-[#064E3B] text-white shadow-2xs"
                            : "text-slate-600 hover:text-slate-900"
                        }`}
                      >
                        {isRtl ? "مضامین اسکور (%)" : "Subject Scores (%)"}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setOverviewChartMode("attendance_overview");
                          setOverviewHoveredBarIdx(null);
                        }}
                        className={`px-3 py-2 min-h-[44px] rounded-lg text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                          overviewChartMode === "attendance_overview"
                            ? "bg-[#064E3B] text-white shadow-2xs"
                            : "text-slate-600 hover:text-slate-900"
                        }`}
                      >
                        {isRtl ? "حاضری جائزہ" : "Attendance Overview"}
                      </button>
                    </div>
                  </div>

                  {/* Interactive Hover / Tap Inspection Bar */}
                  {hoveredBar && (
                    <div className="px-4 py-3 rounded-xl bg-[#F8FAFC] border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="w-2.5 h-2.5 rounded-full bg-[#10B981] flex-shrink-0" />
                          <span className="text-xs font-extrabold text-slate-900 tabular-nums">
                            {hoveredBar.primaryDetail}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-500 mt-0.5 tabular-nums">
                          {hoveredBar.secondaryDetail}
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleDrillFromStudentBar(hoveredBar)}
                        className="px-3.5 py-2 min-h-[38px] rounded-lg bg-[#064E3B] hover:bg-[#047857] text-white text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer self-start sm:self-auto flex-shrink-0 transition-colors"
                      >
                        <span>
                          {hoveredBar.drillTab === "exams"
                            ? isRtl
                              ? "نمبرات دیکھیں"
                              : "Open Exam Marks"
                            : isRtl
                            ? "حاضری ریکارڈ کھولیں"
                            : "Open Attendance Record"}
                        </span>
                        <ChevronRight className="w-3.5 h-3.5 rtl:rotate-180" />
                      </button>
                    </div>
                  )}

                  {/* Lightweight CSS Rounded Vertical Bar Chart */}
                  {studentOverviewChart.bars.length === 0 ? (
                    <div className="py-12 text-center space-y-2.5 bg-slate-50/70 rounded-2xl border border-dashed border-slate-200">
                      <BarChart3 className="w-9 h-9 text-slate-300 mx-auto" />
                      <div className="text-xs font-bold text-slate-700">
                        {overviewChartMode === "subject_scores"
                          ? isRtl
                            ? "ابھی تک کوئی امتحانی ریکارڈ موجود نہیں"
                            : "No exam scores recorded yet"
                          : isRtl
                          ? "ابھی تک حاضری کا کوئی ریکارڈ موجود نہیں"
                          : "No attendance records logged yet"}
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          setActiveTab(
                            overviewChartMode === "subject_scores" ? "exams" : "attendance"
                          )
                        }
                        className="px-4 py-2 min-h-[44px] rounded-xl bg-[#064E3B] text-white text-xs font-bold cursor-pointer"
                      >
                        {overviewChartMode === "subject_scores"
                          ? isRtl
                            ? "امتحانی نتائج دیکھیں"
                            : "View Exam Marks"
                          : isRtl
                          ? "حاضری ریکارڈ دیکھیں"
                          : "View Attendance Record"}
                      </button>
                    </div>
                  ) : (
                    <div className="relative pt-4">
                      <div className="relative flex">
                        <div className="w-9 sm:w-10 h-48 sm:h-52 flex flex-col justify-between text-[10px] font-semibold text-slate-400 tabular-nums pe-2 select-none">
                          <span>100%</span>
                          <span>75%</span>
                          <span>50%</span>
                          <span>25%</span>
                          <span>0%</span>
                        </div>

                        <div className="flex-1 relative overflow-x-auto scrollbar-none">
                          <div className="min-w-[300px]">
                            <div className="relative h-48 sm:h-52">
                              {/* Dashed Gridlines */}
                              <div className="absolute inset-0 flex flex-col justify-between pointer-events-none">
                                {[0, 1, 2, 3, 4].map((line) => (
                                  <div
                                    key={line}
                                    className={`w-full border-t ${
                                      line === 4
                                        ? "border-slate-200"
                                        : "border-dashed border-slate-200/80"
                                    }`}
                                  />
                                ))}
                              </div>

                              {/* Rounded Vertical Bars */}
                              <div className="relative z-10 h-full flex items-end justify-between gap-2 sm:gap-3.5 px-1 sm:px-3">
                                {studentOverviewChart.bars.map((bar, idx) => {
                                  const isSelected =
                                    overviewHoveredBarIdx === idx ||
                                    (overviewHoveredBarIdx === null &&
                                      idx === studentOverviewChart.bars.length - 1);
                                  const barHeightPct = Math.max(8, bar.pct);
                                  const barColorClass = bar.isLow
                                    ? "bg-gradient-to-t from-amber-600 to-amber-400"
                                    : "bg-gradient-to-t from-[#064E3B] via-[#047857] to-[#10B981]";

                                  return (
                                    <button
                                      key={bar.id}
                                      type="button"
                                      onMouseEnter={() => setOverviewHoveredBarIdx(idx)}
                                      onFocus={() => setOverviewHoveredBarIdx(idx)}
                                      onClick={() => setOverviewHoveredBarIdx(idx)}
                                      onDoubleClick={() => handleDrillFromStudentBar(bar)}
                                      className="group flex-1 min-w-[40px] h-full flex flex-col justify-end items-center cursor-pointer focus:outline-none"
                                      aria-label={`${bar.primaryDetail}. ${bar.secondaryDetail}`}
                                    >
                                      <span
                                        className={`text-[11px] font-extrabold tabular-nums mb-1 transition-all ${
                                          isSelected
                                            ? "text-[#064E3B] scale-105"
                                            : "text-slate-600 group-hover:text-[#064E3B]"
                                        }`}
                                      >
                                        {bar.pct}%
                                      </span>

                                      <div
                                        className={`w-full max-w-[48px] rounded-t-xl transition-all duration-300 ${barColorClass} ${
                                          isSelected
                                            ? "ring-2 ring-offset-2 ring-[#10B981] shadow-md"
                                            : "opacity-90 group-hover:opacity-100"
                                        }`}
                                        style={{ height: `${barHeightPct}%` }}
                                      />
                                    </button>
                                  );
                                })}
                              </div>
                            </div>

                            {/* X-Axis Labels */}
                            <div className="flex items-start justify-between gap-2 sm:gap-3.5 px-1 sm:px-3 pt-2">
                              {studentOverviewChart.bars.map((bar, idx) => {
                                const isSelected =
                                  overviewHoveredBarIdx === idx ||
                                  (overviewHoveredBarIdx === null &&
                                    idx === studentOverviewChart.bars.length - 1);
                                return (
                                  <button
                                    key={`lbl-${bar.id}`}
                                    type="button"
                                    onClick={() => setOverviewHoveredBarIdx(idx)}
                                    className="flex-1 min-w-[40px] flex flex-col items-center text-center cursor-pointer focus:outline-none"
                                  >
                                    <span
                                      className={`text-[11px] font-bold truncate max-w-full ${
                                        isSelected ? "text-[#064E3B]" : "text-slate-700"
                                      }`}
                                    >
                                      {bar.label}
                                    </span>
                                    <span className="text-[10px] text-slate-400 font-medium truncate max-w-full tabular-nums">
                                      {bar.sublabel}
                                    </span>
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                {/* RIGHT / SECONDARY COLUMN: Interactive Day Timetable + Homework & Unread Updates */}
                <div className="lg:col-span-5 xl:col-span-4 space-y-5">
                  {/* Interactive Day Strip & Class Schedule */}
                  <div className="bg-white rounded-2xl border border-slate-200/80 shadow-[0_8px_30px_rgb(0,0,0,0.03)] p-4 sm:p-5 space-y-4">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <h3 className="font-extrabold text-slate-900 text-sm sm:text-base flex items-center gap-2">
                          <Clock className="w-4 h-4 text-[#047857]" />
                          <span>{isRtl ? "آج کا کلاس ٹائم ٹیبل" : "Class Schedule"}</span>
                        </h3>
                        <p className="text-[11px] text-slate-500 mt-0.5 tabular-nums">
                          {timetableByDay[overviewScheduleDay]?.slotsCount || 0}{" "}
                          {isRtl ? "پیریڈز" : "configured periods"}
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() => setActiveTab("timetable")}
                        className="text-[11px] font-bold text-[#064E3B] hover:underline cursor-pointer flex-shrink-0"
                      >
                        {isRtl ? "مکمل ٹائم ٹیبل ←" : "Timetable →"}
                      </button>
                    </div>

                    {/* Interactive Mon-Sat Day Strip */}
                    <div className="grid grid-cols-6 gap-1.5">
                      {dayPillLabels.map((d) => {
                        const isSelected = overviewScheduleDay === d.id;
                        const isToday = currentWeekday === d.id;
                        return (
                          <button
                            key={d.id}
                            type="button"
                            onClick={() => setOverviewScheduleDay(d.id)}
                            className={`py-2 min-h-[44px] rounded-xl text-[11px] font-bold flex flex-col items-center justify-center gap-0.5 transition-all cursor-pointer border ${
                              isSelected
                                ? "bg-[#064E3B] text-white border-[#064E3B] shadow-2xs"
                                : isToday
                                ? "bg-emerald-50 text-[#064E3B] border-emerald-200 hover:bg-emerald-100"
                                : "bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100"
                            }`}
                          >
                            <span>{isRtl ? d.ur : d.en}</span>
                            {isToday && (
                              <span
                                className={`w-1.5 h-1.5 rounded-full ${
                                  isSelected ? "bg-[#10B981]" : "bg-[#047857]"
                                }`}
                              />
                            )}
                          </button>
                        );
                      })}
                    </div>

                    {/* Day Schedule Timeline */}
                    {selectedDaySchedule.length === 0 ? (
                      <div className="py-7 px-4 rounded-xl bg-slate-50 border border-dashed border-slate-200 text-center space-y-1">
                        <Clock className="w-6 h-6 text-slate-300 mx-auto" />
                        <p className="text-xs font-semibold text-slate-600">
                          {isRtl
                            ? "اس دن کوئی کلاس شیڈول نہیں ہے۔"
                            : "No classes scheduled for this day."}
                        </p>
                      </div>
                    ) : (
                      <div className="space-y-2 max-h-[300px] overflow-y-auto pe-0.5">
                        {selectedDaySchedule.map((entry) => {
                          if (entry.kind === "BREAK") {
                            return (
                              <div
                                key={`ov-brk-${entry.period.id}`}
                                className="px-3 py-2 rounded-xl bg-amber-50/75 border border-amber-200/80 flex items-center justify-between gap-2 text-[11px]"
                              >
                                <span className="font-bold text-amber-900">
                                  {isRtl && entry.period.label_ur
                                    ? entry.period.label_ur
                                    : entry.period.label}
                                </span>
                                <span className="font-mono font-semibold text-amber-700 tabular-nums">
                                  {formatTime12h(entry.period.start_time)} – {formatTime12h(entry.period.end_time)}
                                </span>
                              </div>
                            );
                          }

                          const { slot } = entry;
                          const matchedPeriod = resolvePeriodForSlot(schoolPeriods, slot);
                          const periodLabel = slot.period_label || matchedPeriod?.label;

                          return (
                            <div
                              key={slot.id}
                              className="p-3 rounded-xl bg-slate-50/80 border border-slate-200/80 hover:border-emerald-200 transition-colors flex items-center justify-between gap-2.5"
                            >
                              <div className="min-w-0 space-y-0.5">
                                <div className="flex items-center gap-1.5 flex-wrap">
                                  {periodLabel && (
                                    <span className="px-2 py-0.5 rounded-md bg-slate-900 text-white text-[10px] font-bold">
                                      {periodLabel}
                                    </span>
                                  )}
                                  <span className="font-extrabold text-slate-900 text-xs sm:text-sm truncate">
                                    {slot.subject}
                                  </span>
                                </div>
                                {slot.teacher_name && (
                                  <button
                                    type="button"
                                    onClick={() => openTeacherProfile(slot.teacher_id, slot.teacher_name)}
                                    className="text-[11px] font-semibold text-[#064E3B] hover:underline cursor-pointer block truncate"
                                  >
                                    {slot.teacher_name}
                                  </button>
                                )}
                              </div>

                              <span className="text-[11px] font-mono font-bold text-[#064E3B] bg-white px-2.5 py-1 rounded-lg border border-emerald-200 whitespace-nowrap flex-shrink-0 tabular-nums">
                                {formatTime12h(slot.start_time)}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  {/* Homework Preview & Unread Notices/Remarks (10 Max Combined) */}
                  <div className="bg-white rounded-2xl border border-slate-200/80 shadow-[0_8px_30px_rgb(0,0,0,0.03)] p-4 sm:p-5 space-y-4">
                    {/* Homework Preview Section */}
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="font-extrabold text-slate-900 text-sm flex items-center gap-2">
                          <BookOpen className="w-4 h-4 text-[#047857]" />
                          <span>{isRtl ? "حالیہ ہوم ورک" : "Recent Homework"}</span>
                        </h3>
                        <button
                          type="button"
                          onClick={() => setActiveTab("homework")}
                          className="text-[11px] font-bold text-[#064E3B] hover:underline cursor-pointer"
                        >
                          {isRtl ? "ہوم ورک ڈائری ←" : "Homework Diary →"}
                        </button>
                      </div>

                      {studentOverviewUpdates.homeworkPreview.length === 0 ? (
                        <div className="p-4 rounded-xl bg-slate-50 text-center text-xs text-slate-400">
                          {isRtl ? "کوئی ہوم ورک موجود نہیں" : "No homework assigned yet."}
                        </div>
                      ) : (
                        <div className="space-y-2">
                          {studentOverviewUpdates.homeworkPreview.map((hw) => {
                            const isDone = completedHwIds.includes(hw.id);
                            return (
                              <button
                                key={hw.id}
                                type="button"
                                onClick={() => setActiveTab("homework")}
                                className="w-full p-2.5 rounded-xl bg-slate-50/80 hover:bg-emerald-50/50 border border-slate-200/80 hover:border-emerald-200 text-start transition-colors flex items-center justify-between gap-2.5 cursor-pointer"
                              >
                                <div className="min-w-0 flex-1">
                                  <div className="flex items-center gap-1.5">
                                    <span className="text-[10px] font-bold uppercase text-[#064E3B] bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-200">
                                      {hw.subject}
                                    </span>
                                    <span className="text-xs font-bold text-slate-900 truncate">
                                      {hw.title}
                                    </span>
                                  </div>
                                  <div className="text-[10px] text-slate-400 mt-0.5 tabular-nums">
                                    {formatHomeworkDate(hw.due_date || hw.assigned_date)}
                                  </div>
                                </div>
                                <span
                                  className={`px-2 py-0.5 rounded-full text-[10px] font-bold border flex-shrink-0 ${
                                    isDone
                                      ? "bg-emerald-50 text-[#064E3B] border-emerald-200"
                                      : "bg-amber-50 text-amber-800 border-amber-200"
                                  }`}
                                >
                                  {isDone ? (isRtl ? "مکمل" : "Done") : isRtl ? "باقی" : "Pending"}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>

                    {/* Unread Notices & Teacher Remarks Section */}
                    <div className="pt-3 border-t border-slate-100 space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="font-extrabold text-slate-900 text-sm flex items-center gap-2">
                          <Sparkles className="w-4 h-4 text-[#047857]" />
                          <span>{isRtl ? "اعلانات اور اساتذہ کی آراء" : "Notices & Remarks"}</span>
                          {unreadAnnouncementsCount + unreadRemarksCount > 0 && (
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#064E3B] text-white tabular-nums">
                              {unreadAnnouncementsCount + unreadRemarksCount} {isRtl ? "نیا" : "Unread"}
                            </span>
                          )}
                        </h3>

                        <div className="flex items-center gap-2 text-[11px] font-bold flex-shrink-0">
                          <button
                            type="button"
                            onClick={() => setActiveTab("announcements")}
                            className="text-[#064E3B] hover:underline cursor-pointer"
                          >
                            {isRtl ? "اعلانات" : "Notices"}
                          </button>
                          <span className="text-slate-300">•</span>
                          <button
                            type="button"
                            onClick={() => setActiveTab("reports")}
                            className="text-slate-600 hover:text-[#064E3B] hover:underline cursor-pointer"
                          >
                            {isRtl ? "رپورٹس" : "Remarks"}
                          </button>
                        </div>
                      </div>

                      {studentOverviewUpdates.noticeItems.length === 0 ? (
                        <div className="p-4 rounded-xl bg-slate-50 text-center text-xs text-slate-400">
                          {isRtl ? "کوئی نیا اعلان یا رائے نہیں ہے۔" : "No announcements or remarks yet."}
                        </div>
                      ) : (
                        <div className="divide-y divide-slate-100">
                          {studentOverviewUpdates.noticeItems.map((item) => (
                            <button
                              key={item.id}
                              type="button"
                              onClick={() => {
                                if (item.kind === "ANNOUNCEMENT") {
                                  if (item.unread) handleMarkAnnouncementRead(item.rawId);
                                  setActiveTab("announcements");
                                } else {
                                  if (item.unread) handleMarkRemarkRead(item.rawId);
                                  setActiveTab("reports");
                                }
                              }}
                              className="w-full py-2.5 px-1 text-start hover:bg-slate-50/80 rounded-xl transition-colors flex items-start gap-2.5 cursor-pointer group"
                            >
                              <div
                                className={`w-8 h-8 rounded-xl flex items-center justify-center flex-shrink-0 mt-0.5 ${
                                  item.kind === "ANNOUNCEMENT"
                                    ? "bg-emerald-50 text-[#064E3B]"
                                    : "bg-sky-50 text-sky-700"
                                }`}
                              >
                                {item.kind === "ANNOUNCEMENT" ? (
                                  <Megaphone className="w-3.5 h-3.5" />
                                ) : (
                                  <FileText className="w-3.5 h-3.5" />
                                )}
                              </div>

                              <div className="min-w-0 flex-1">
                                <div className="flex items-center justify-between gap-2">
                                  <div className="flex items-center gap-1.5 min-w-0">
                                    {item.unread && (
                                      <span className="w-2 h-2 rounded-full bg-[#10B981] flex-shrink-0" />
                                    )}
                                    <span className="font-bold text-slate-900 group-hover:text-[#064E3B] text-xs truncate">
                                      {item.title}
                                    </span>
                                  </div>
                                  <span className="text-[10px] font-semibold text-slate-400 whitespace-nowrap flex-shrink-0 tabular-nums">
                                    {new Date(item.createdAt).toLocaleDateString(
                                      isRtl ? "ur-PK" : "en-PK",
                                      { day: "numeric", month: "short" }
                                    )}
                                  </span>
                                </div>
                                <p className="text-[11px] text-slate-500 line-clamp-2 mt-0.5">
                                  {item.preview}
                                </p>
                              </div>
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          );
        })()}

        {/* ========================================================================= */}
        {/* TAB 1A: OFFICIAL SCHOOL ANNOUNCEMENTS & CIRCULARS (EDITORIAL MINIMAL) */}
        {/* ========================================================================= */}
        {activeTab === "announcements" && (
          <div className="space-y-4 sm:space-y-5">
            {/* Editorial Header */}
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
              <div>
                <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 flex items-center gap-2">
                  <Megaphone className="w-5 h-5 text-[#064E3B]" />
                  <span>{isRtl ? "سرکاری اسکول اعلانات" : "School Announcements"}</span>
                </h2>
                <p className="text-xs sm:text-sm text-slate-500 mt-1">
                  {isRtl
                    ? "اسکول انتظامیہ کی طرف سے طلباء اور والدین کے لیے جاری کردہ سرکاری نوٹسز اور الرٹس۔"
                    : "Official circulars, holiday notices, and school updates for students and parents."}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 self-start lg:self-auto">
                <span
                  className={`inline-flex items-center gap-2 px-3 py-2 min-h-[44px] rounded-xl text-xs font-semibold border ${
                    unreadAnnouncementsCount > 0
                      ? "bg-emerald-50 border-emerald-200 text-[#064E3B]"
                      : "bg-white border-slate-200 text-slate-600"
                  }`}
                >
                  <span
                    className={`w-2 h-2 rounded-full ${
                      unreadAnnouncementsCount > 0 ? "bg-emerald-500" : "bg-slate-300"
                    }`}
                  />
                  <span className="tabular-nums">
                    {unreadAnnouncementsCount > 0
                      ? `${unreadAnnouncementsCount} ${isRtl ? "نئے اعلانات" : "Unread"}`
                      : isRtl
                      ? "تمام پڑھے جا چکے"
                      : "All Caught Up"}
                  </span>
                </span>

                {unreadAnnouncementsCount > 0 && (
                  <button
                    type="button"
                    onClick={handleMarkAllAnnouncementsRead}
                    className="inline-flex items-center justify-center gap-1.5 px-4 py-2 min-h-[44px] rounded-xl text-xs font-bold bg-[#064E3B] hover:bg-[#053e2f] text-white transition-colors cursor-pointer"
                  >
                    <CheckCheck className="w-4 h-4 flex-shrink-0" />
                    <span>{isRtl ? "سب کو پڑھا ہوا نشان زد کریں" : "Mark All as Read"}</span>
                  </button>
                )}
              </div>
            </div>

            {/* Single Clean Filter Row */}
            <div className="bg-white p-3 sm:p-3.5 rounded-2xl border border-slate-200/90 shadow-2xs">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2.5">
                {/* Search Input */}
                <div className="relative flex-1 min-w-0">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3.5 rtl:left-auto rtl:right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={announcementSearch}
                    onChange={(e) => setAnnouncementSearch(e.target.value)}
                    placeholder={isRtl ? "عنوان یا مواد سے تلاش کریں..." : "Search announcements by title or keyword..."}
                    className="w-full min-h-[44px] pl-10 pr-9 rtl:pl-9 rtl:pr-10 py-2 bg-[#F8FAFC] border border-slate-200 rounded-xl text-xs sm:text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-[#064E3B] transition-colors"
                  />
                  {announcementSearch && (
                    <button
                      type="button"
                      onClick={() => setAnnouncementSearch("")}
                      aria-label={isRtl ? "تلاش صاف کریں" : "Clear search"}
                      className="absolute right-2.5 rtl:right-auto rtl:left-2.5 top-1/2 -translate-y-1/2 w-7 h-7 rounded-lg flex items-center justify-center text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 text-xs font-bold cursor-pointer"
                    >
                      ✕
                    </button>
                  )}
                </div>

                {/* Category Filter Pills */}
                <div className="flex items-center gap-1.5 overflow-x-auto whitespace-nowrap scrollbar-none">
                  {(["ALL", "URGENT", "IMPORTANT", "NORMAL"] as const).map((p) => {
                    const active = announcementFilter === p;
                    const count =
                      p === "ALL"
                        ? announcements.length
                        : announcements.filter((a) => a.priority === p).length;
                    const label =
                      p === "ALL"
                        ? isRtl
                          ? "تمام"
                          : "All"
                        : p === "URGENT"
                        ? isRtl
                          ? "ہنگامی الرٹ"
                          : "Urgent Alert"
                        : p === "IMPORTANT"
                        ? isRtl
                          ? "اہم اپڈیٹ"
                          : "Important Update"
                        : isRtl
                        ? "عمومی نوٹس"
                        : "General Notice";
                    return (
                      <button
                        key={p}
                        type="button"
                        onClick={() => setAnnouncementFilter(p)}
                        className={`min-h-[44px] px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors flex items-center gap-1.5 flex-shrink-0 cursor-pointer ${
                          active
                            ? "bg-[#064E3B] text-white"
                            : "bg-[#F8FAFC] hover:bg-slate-100 text-slate-700 border border-slate-200"
                        }`}
                      >
                        <span>{label}</span>
                        <span
                          className={`text-[10px] px-1.5 py-0.5 rounded-full tabular-nums font-bold ${
                            active ? "bg-white/20 text-white" : "bg-slate-200/80 text-slate-700"
                          }`}
                        >
                          {count}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Minimalist Scannable Cards (10 per Page) */}
            {filteredAnnouncements.length === 0 ? (
              <div className="p-10 rounded-2xl bg-white border border-slate-200 text-center space-y-2.5">
                <div className="w-11 h-11 rounded-full bg-[#F8FAFC] border border-slate-200 text-slate-400 mx-auto flex items-center justify-center">
                  <Megaphone className="w-5 h-5" />
                </div>
                <h4 className="text-sm font-bold text-slate-800">
                  {isRtl ? "کوئی اعلان نہیں ملا" : "No Announcements Found"}
                </h4>
                <p className="text-xs text-slate-500 max-w-sm mx-auto">
                  {isRtl
                    ? "آپ کے منتخب کردہ فلٹر یا تلاش کے مطابق کوئی اعلان موجود نہیں۔"
                    : "No notices match your active category filter or search keyword."}
                </p>
                {(announcementSearch || announcementFilter !== "ALL") && (
                  <button
                    type="button"
                    onClick={() => {
                      setAnnouncementSearch("");
                      setAnnouncementFilter("ALL");
                    }}
                    className="inline-flex items-center justify-center min-h-[44px] px-4 rounded-xl text-xs font-bold text-[#064E3B] bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 mt-1 cursor-pointer"
                  >
                    {isRtl ? "فلٹرز صاف کریں" : "Clear Filters"}
                  </button>
                )}
              </div>
            ) : (
              <div className="space-y-3">
                {paginatedAnnouncements.map((ann) => {
                  const isRead = readAnnouncementSet.has(ann.id);
                  const categoryLabel =
                    ann.priority === "URGENT"
                      ? isRtl
                        ? "ہنگامی الرٹ"
                        : "Urgent Alert"
                      : ann.priority === "IMPORTANT"
                      ? isRtl
                        ? "اہم اپڈیٹ"
                        : "Important Update"
                      : isRtl
                      ? "عمومی نوٹس"
                      : "General Notice";
                  const categoryStyles =
                    ann.priority === "URGENT"
                      ? "bg-rose-50 text-rose-700 border-rose-200"
                      : ann.priority === "IMPORTANT"
                      ? "bg-amber-50 text-amber-800 border-amber-200"
                      : "bg-slate-100 text-slate-700 border-slate-200";
                  const stripeClass = isRead
                    ? "border-l-slate-200 rtl:border-r-slate-200"
                    : ann.priority === "URGENT"
                    ? "border-l-rose-500 rtl:border-r-rose-500"
                    : ann.priority === "IMPORTANT"
                    ? "border-l-amber-500 rtl:border-r-amber-500"
                    : "border-l-[#064E3B] rtl:border-r-[#064E3B]";

                  return (
                    <article
                      key={ann.id}
                      className={`p-4 sm:p-5 rounded-2xl border border-l-4 rtl:border-l rtl:border-r-4 transition-colors ${stripeClass} ${
                        isRead
                          ? "bg-white/80 border-slate-200/80"
                          : "bg-white border-emerald-200/90 shadow-2xs"
                      }`}
                    >
                      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2.5">
                        <div className="space-y-1.5 min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            {!isRead ? (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-[#064E3B] border border-emerald-200">
                                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                                {isRtl ? "نیا" : "Unread"}
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-slate-100 text-slate-500 border border-slate-200/80">
                                <Check className="w-3 h-3" />
                                {isRtl ? "پڑھا ہوا" : "Read"}
                              </span>
                            )}

                            <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${categoryStyles}`}>
                              {ann.priority === "URGENT" && <AlertCircle className="w-3 h-3 flex-shrink-0" />}
                              {categoryLabel}
                            </span>

                            <span className="text-[11px] font-medium text-slate-500">
                              {isRtl ? "طلباء و والدین" : "Students & Parents"}
                            </span>
                          </div>

                          <h3 className={`text-sm sm:text-base font-bold leading-snug ${isRead ? "text-slate-700" : "text-slate-900"}`}>
                            {ann.title}
                          </h3>
                        </div>

                        <time className="text-xs font-medium text-slate-400 tabular-nums whitespace-nowrap flex-shrink-0">
                          {new Date(ann.created_at).toLocaleDateString(isRtl ? "ur-PK" : "en-PK", {
                            day: "numeric",
                            month: "short",
                            year: "numeric",
                          })}
                        </time>
                      </div>

                      <p className={`mt-2.5 text-xs sm:text-sm leading-relaxed whitespace-pre-line ${isRead ? "text-slate-600" : "text-slate-700"}`}>
                        {ann.content}
                      </p>

                      <div className="mt-3.5 pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
                        <span className="text-[11px] text-slate-400 font-medium">
                          {isRtl ? "اسکول انتظامیہ • اٹینڈلکس" : "School Administration • Attendlix"}
                        </span>

                        {!isRead ? (
                          <button
                            type="button"
                            onClick={() => handleMarkAnnouncementRead(ann.id)}
                            className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 min-h-[44px] rounded-xl text-xs font-bold text-[#064E3B] bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 transition-colors cursor-pointer"
                          >
                            <Check className="w-3.5 h-3.5 flex-shrink-0" />
                            <span>{isRtl ? "پڑھا ہوا نشان زد کریں" : "Mark as Read"}</span>
                          </button>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-400 py-1">
                            <CheckCheck className="w-3.5 h-3.5 text-emerald-600/70" />
                            <span>{isRtl ? "پڑھا جا چکا" : "Marked as Read"}</span>
                          </span>
                        )}
                      </div>
                    </article>
                  );
                })}

                <PaginationControls
                  currentPage={effectiveAnnouncementPage}
                  totalItems={filteredAnnouncements.length}
                  pageSize={ANNOUNCEMENTS_PAGE_SIZE}
                  onPageChange={setAnnouncementPage}
                  isRtl={isRtl}
                />
              </div>
            )}
          </div>
        )}

        {/* ========================================================================= */}
        {/* TAB 1B: TEACHER REMARKS & PROGRESS REPORTS (EDITORIAL MINIMAL CARDS) */}
        {/* ========================================================================= */}
        {activeTab === "reports" && (
          <div className="space-y-4 sm:space-y-5">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
              <div>
                <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 flex items-center gap-2">
                  <FileText className="w-5 h-5 text-[#064E3B]" />
                  <span>{isRtl ? "اساتذہ کے ریمارکس" : "Teacher Remarks"}</span>
                </h2>
                <p className="text-xs sm:text-sm text-slate-500 mt-1">
                  {isRtl
                    ? "اساتذہ کی طرف سے طالب علم کی تعلیمی کارکردگی اور نظم و ضبط پر درج کردہ ریمارکس۔"
                    : "Direct academic and behavioral notes recorded by your teachers."}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 self-start lg:self-auto">
                <span
                  className={`inline-flex items-center gap-2 px-3 py-2 min-h-[44px] rounded-xl text-xs font-semibold border ${
                    unreadRemarksCount > 0
                      ? "bg-emerald-50 border-emerald-200 text-[#064E3B]"
                      : "bg-white border-slate-200 text-slate-600"
                  }`}
                >
                  <span
                    className={`w-2 h-2 rounded-full ${
                      unreadRemarksCount > 0 ? "bg-emerald-500" : "bg-slate-300"
                    }`}
                  />
                  <span className="tabular-nums">
                    {unreadRemarksCount > 0
                      ? `${unreadRemarksCount} ${isRtl ? "نئے ریمارکس" : "Unread"} • ${studentReports.length} ${isRtl ? "کل" : "Total"}`
                      : `${studentReports.length} ${isRtl ? "کل ریمارکس • سب پڑھے گئے" : "Total • All Read"}`}
                  </span>
                </span>

                {unreadRemarksCount > 0 && (
                  <button
                    type="button"
                    onClick={handleMarkAllRemarksRead}
                    className="inline-flex items-center justify-center gap-1.5 px-4 py-2 min-h-[44px] rounded-xl text-xs font-bold bg-[#064E3B] hover:bg-[#053e2f] text-white transition-colors cursor-pointer"
                  >
                    <CheckCheck className="w-4 h-4 flex-shrink-0" />
                    <span>{isRtl ? "سب کو پڑھا ہوا نشان زد کریں" : "Mark All as Read"}</span>
                  </button>
                )}
              </div>
            </div>

            {studentReports.length === 0 ? (
              <div className="p-10 rounded-2xl bg-white border border-slate-200 text-center space-y-2.5">
                <div className="w-11 h-11 rounded-full bg-[#F8FAFC] border border-slate-200 text-slate-400 mx-auto flex items-center justify-center">
                  <FileText className="w-5 h-5" />
                </div>
                <h4 className="text-sm font-bold text-slate-800">
                  {isRtl ? "کوئی ریمارکس موجود نہیں" : "No Teacher Remarks Yet"}
                </h4>
                <p className="text-xs text-slate-500 max-w-sm mx-auto">
                  {isRtl
                    ? "جب اساتذہ طالب علم کے بارے میں ریمارکس درج کریں گے تو وہ یہاں نظر آئیں گے۔"
                    : "Teacher observations on class participation, test readiness, and homework habits will appear here."}
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {paginatedStudentReports.map((rep) => {
                  const isRead = readRemarkSet.has(rep.id);

                  const catMap = {
                    ACADEMIC: { label: "Academic Progress", labelUr: "تعلیمی کارکردگی", color: "bg-sky-50 text-sky-700 border-sky-200" },
                    PARTICIPATION: { label: "Class Participation", labelUr: "کلاس میں شرکت", color: "bg-emerald-50 text-[#064E3B] border-emerald-200" },
                    BEHAVIOUR: { label: "Discipline & Conduct", labelUr: "نظم و ضبط و اخلاق", color: "bg-violet-50 text-violet-700 border-violet-200" },
                    GENERAL: { label: "General Note", labelUr: "عمومی نوٹ", color: "bg-slate-100 text-slate-700 border-slate-200" },
                  }[rep.category] || { label: "General Note", labelUr: "عمومی نوٹ", color: "bg-slate-100 text-slate-700 border-slate-200" };

                  const ratingMap = {
                    EXCELLENT: { label: "Excellent", labelUr: "شاندار", color: "bg-emerald-50 text-[#064E3B] border-emerald-200" },
                    GOOD: { label: "Good", labelUr: "اچھا", color: "bg-sky-50 text-sky-700 border-sky-200" },
                    NEEDS_ATTENTION: { label: "Needs Attention", labelUr: "توجہ درکار", color: "bg-amber-50 text-amber-800 border-amber-200" },
                    NEEDS_PRACTICE: { label: "Needs Practice", labelUr: "مشق درکار", color: "bg-violet-50 text-violet-700 border-violet-200" },
                  }[rep.rating || "GOOD"] || { label: "Note", labelUr: "نوٹ", color: "bg-slate-100 text-slate-700 border-slate-200" };

                  const stripeClass = isRead
                    ? "border-l-slate-200 rtl:border-r-slate-200"
                    : "border-l-[#064E3B] rtl:border-r-[#064E3B]";

                  return (
                    <article
                      key={rep.id}
                      className={`p-4 sm:p-5 rounded-2xl border border-l-4 rtl:border-l rtl:border-r-4 transition-colors ${stripeClass} ${
                        isRead
                          ? "bg-white/80 border-slate-200/80"
                          : "bg-white border-emerald-200/90 shadow-2xs"
                      }`}
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          {!isRead ? (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-[#064E3B] border border-emerald-200">
                              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                              {isRtl ? "نیا" : "Unread"}
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-slate-100 text-slate-500 border border-slate-200/80">
                              <Check className="w-3 h-3" />
                              {isRtl ? "پڑھا ہوا" : "Read"}
                            </span>
                          )}

                          <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${catMap.color}`}>
                            {isRtl ? catMap.labelUr : catMap.label}
                          </span>

                          {rep.rating && (
                            <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${ratingMap.color}`}>
                              {isRtl ? ratingMap.labelUr : ratingMap.label}
                            </span>
                          )}
                        </div>

                        <time className="text-xs font-medium text-slate-400 tabular-nums whitespace-nowrap">
                          {new Date(rep.created_at).toLocaleDateString(isRtl ? "ur-PK" : "en-PK", {
                            day: "numeric",
                            month: "short",
                            year: "numeric",
                          })}
                        </time>
                      </div>

                      <p className={`mt-3 text-sm leading-relaxed ${isRead ? "text-slate-600" : "text-slate-800"}`}>
                        {rep.remarks}
                      </p>

                      <div className="mt-3.5 pt-3 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                        <div className="flex items-center gap-1.5 text-xs text-slate-500">
                          <span>{isRtl ? "استاد:" : "Teacher:"}</span>
                          <button
                            type="button"
                            onClick={() => openTeacherProfile(rep.teacher_id, rep.teacher_name)}
                            className="text-[#064E3B] font-bold hover:underline cursor-pointer"
                            title={isRtl ? "استاد کی پروفائل دیکھیں" : "View Teacher Profile"}
                          >
                            {rep.teacher_name}
                          </button>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() => handleAskTeacherAboutRemark(rep)}
                            className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 min-h-[44px] rounded-xl text-xs font-semibold text-slate-700 bg-[#F8FAFC] hover:bg-slate-100 border border-slate-200 transition-colors cursor-pointer"
                            title={isRtl ? "استاد سے اس رپورٹ کے بارے میں پوچھیں" : "Ask teacher about this remark"}
                          >
                            <MessageSquare className="w-3.5 h-3.5 text-slate-600 flex-shrink-0" />
                            <span>{isRtl ? "استاد سے پوچھیں" : "Ask Teacher"}</span>
                          </button>

                          {!isRead ? (
                            <button
                              type="button"
                              onClick={() => handleMarkRemarkRead(rep.id)}
                              className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 min-h-[44px] rounded-xl text-xs font-bold text-[#064E3B] bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 transition-colors cursor-pointer"
                            >
                              <Check className="w-3.5 h-3.5 flex-shrink-0" />
                              <span>{isRtl ? "پڑھا ہوا نشان زد کریں" : "Mark as Read"}</span>
                            </button>
                          ) : (
                            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-400 px-2 py-1">
                              <CheckCheck className="w-3.5 h-3.5 text-emerald-600/70" />
                              <span>{isRtl ? "پڑھا جا چکا" : "Marked as Read"}</span>
                            </span>
                          )}
                        </div>
                      </div>
                    </article>
                  );
                })}

                <PaginationControls
                  currentPage={effectiveRemarksPage}
                  totalItems={studentReports.length}
                  pageSize={REMARKS_PAGE_SIZE}
                  onPageChange={setRemarksPage}
                  isRtl={isRtl}
                />
              </div>
            )}
          </div>
        )}

        {/* ========================================================================= */}
        {/* TAB 2A: COMPLETE DATE-WISE ATTENDANCE LOG (EDITORIAL MINIMAL LAYOUT) */}
        {/* ========================================================================= */}
        {activeTab === "attendance" && (
          <div className="space-y-4 sm:space-y-5">
            {/* 1. Editorial Minimal Header (Zero Box Clutter) */}
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
              <div>
                <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 flex items-center gap-2">
                  <CalendarCheck className="w-5 h-5 text-[#064E3B] flex-shrink-0" />
                  <span>{isRtl ? "حاضری کا ریکارڈ" : "Attendance Record"}</span>
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  {isRtl
                    ? "اسکول حاضری، گیٹ آمد کے اوقات اور رخصت کا مکمل ریکارڈ"
                    : "Daily gate check-ins, arrival timings, and leave history."}
                </p>
              </div>

              <div className="flex items-center gap-2 flex-wrap">
                {/* Today's Status Pill */}
                <button
                  type="button"
                  onClick={() => {
                    setAttendanceDateMode("TODAY");
                    setAttendanceCalendarDate(todayDateStr);
                    setAttendanceMonthFilter(currentMonthKey);
                    setAttendanceStatusFilter("ALL");
                  }}
                  className={`inline-flex items-center gap-1.5 px-3 py-2 min-h-[44px] rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                    todayAttendance?.status === "PRESENT"
                      ? "bg-emerald-50 text-emerald-800 border-emerald-200 hover:bg-emerald-100/70"
                      : todayAttendance?.status === "ABSENT"
                      ? "bg-rose-50 text-rose-800 border-rose-200 hover:bg-rose-100/70"
                      : todayAttendance?.status === "LATE"
                      ? "bg-amber-50 text-amber-800 border-amber-200 hover:bg-amber-100/70"
                      : todayAttendance?.status === "LEAVE"
                      ? "bg-sky-50 text-sky-800 border-sky-200 hover:bg-sky-100/70"
                      : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100"
                  }`}
                  title={isRtl ? "آج کی حاضری دیکھیں" : "Filter to today's attendance"}
                >
                  <span
                    className={`w-2 h-2 rounded-full flex-shrink-0 ${
                      todayAttendance?.status === "PRESENT"
                        ? "bg-emerald-500"
                        : todayAttendance?.status === "ABSENT"
                        ? "bg-rose-500"
                        : todayAttendance?.status === "LATE"
                        ? "bg-amber-500"
                        : todayAttendance?.status === "LEAVE"
                        ? "bg-sky-500"
                        : "bg-slate-400"
                    }`}
                  />
                  <span>
                    {isRtl ? "آج:" : "Today:"}{" "}
                    {todayAttendance?.status === "PRESENT"
                      ? isRtl ? "حاضر" : "Present"
                      : todayAttendance?.status === "ABSENT"
                      ? isRtl ? "غیر حاضر" : "Absent"
                      : todayAttendance?.status === "LATE"
                      ? isRtl ? "تاخیر" : "Late"
                      : todayAttendance?.status === "LEAVE"
                      ? isRtl ? "رخصت" : "On Leave"
                      : isRtl ? "ابھی مارک نہیں ہوئی" : "Not Marked Yet"}
                  </span>
                </button>

                {/* Attendance Summary Pill (Synced to Active Month / Filter) */}
                <div className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[44px] rounded-xl bg-white border border-slate-200 text-xs font-semibold text-slate-700 shadow-2xs">
                  <span className="font-bold text-[#064E3B]">{activeAttendanceSummary.rate}%</span>
                  <span className="text-slate-300">•</span>
                  <span className="tabular-nums">
                    {isRtl
                      ? `${activeAttendanceSummary.present}ح / ${activeAttendanceSummary.absent}غ / ${activeAttendanceSummary.late + activeAttendanceSummary.leave}ر`
                      : `${activeAttendanceSummary.present}P / ${activeAttendanceSummary.absent}A / ${activeAttendanceSummary.late + activeAttendanceSummary.leave}L`}
                  </span>
                </div>

                {/* Inform Teacher / Leave Note CTA */}
                <button
                  type="button"
                  onClick={() => setShowLeaveModal(true)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 min-h-[44px] rounded-xl text-xs font-bold bg-[#064E3B] hover:bg-[#053E2F] text-white shadow-2xs transition-all active:scale-95 cursor-pointer"
                  title={isRtl ? "اساتذہ کو رخصت کی اطلاع بھیجیں" : "Inform teacher of leave or absence"}
                >
                  <Send className="w-3.5 h-3.5 text-emerald-300" />
                  <span>{isRtl ? "رخصت نوٹ بھیجیں" : "Inform Teacher / Leave Note"}</span>
                </button>
              </div>
            </div>

            {/* Leave Success Alert */}
            {leaveSuccessToast && (
              <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs font-semibold flex items-center justify-between gap-2 shadow-2xs">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                  <span>{leaveSuccessToast}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTab("chat")}
                  className="text-xs font-bold text-emerald-800 underline hover:text-emerald-950 shrink-0 cursor-pointer min-h-[36px] px-2"
                >
                  {isRtl ? "چیٹ دیکھیں" : "View in Chat"}
                </button>
              </div>
            )}

            {/* 2. Single Clean Filter Bar (Month Selector, Quick Chips, Status & Calendar) */}
            <div className="bg-white p-3.5 sm:p-4 rounded-2xl border border-slate-200/80 shadow-2xs">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                {/* Left: Month Dropdown + Quick Chips + Status Dropdown */}
                <div className="flex flex-wrap items-center gap-2">
                  <div className="relative">
                    <select
                      value={attendanceMonthFilter}
                      onChange={(e) => {
                        setAttendanceMonthFilter(e.target.value);
                        setAttendanceDateMode("ALL");
                        setAttendanceCalendarDate("");
                      }}
                      aria-label={isRtl ? "مہینہ منتخب کریں" : "Select month"}
                      className="appearance-none ps-3.5 pe-9 py-2 min-h-[44px] text-xs font-bold bg-emerald-50/70 hover:bg-emerald-50 text-[#064E3B] rounded-xl border border-emerald-200 focus:outline-none focus:ring-2 focus:ring-[#064E3B]/20 transition-all cursor-pointer"
                    >
                      <option value="ALL">{formatAttendanceMonthLabel("ALL")}</option>
                      {availableAttendanceMonths.map((ym) => (
                        <option key={ym} value={ym}>
                          {formatAttendanceMonthLabel(ym)}
                        </option>
                      ))}
                    </select>
                    <ChevronDown className="w-3.5 h-3.5 text-[#064E3B] absolute right-3 rtl:right-auto rtl:left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  </div>

                  {[
                    { id: "ALL", label: isRtl ? "تمام تاریخیں" : "All Dates" },
                    { id: "TODAY", label: isRtl ? "آج" : "Today" },
                    { id: "YESTERDAY", label: isRtl ? "گزشتہ کل" : "Yesterday" },
                  ].map((chip) => {
                    const active = attendanceDateMode === chip.id;
                    return (
                      <button
                        key={chip.id}
                        type="button"
                        onClick={() => {
                          if (chip.id === "ALL") {
                            setAttendanceDateMode("ALL");
                            setAttendanceCalendarDate("");
                          } else if (chip.id === "TODAY") {
                            setAttendanceDateMode("TODAY");
                            setAttendanceCalendarDate(todayDateStr);
                            setAttendanceMonthFilter(todayDateStr.slice(0, 7));
                          } else {
                            setAttendanceDateMode("YESTERDAY");
                            setAttendanceCalendarDate(yesterdayDateStr);
                            setAttendanceMonthFilter(yesterdayDateStr.slice(0, 7));
                          }
                        }}
                        className={`px-3.5 py-2 min-h-[44px] rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                          active
                            ? "bg-[#064E3B] text-white shadow-2xs"
                            : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                        }`}
                      >
                        {chip.label}
                      </button>
                    );
                  })}

                  <div className="relative">
                    <select
                      value={attendanceStatusFilter}
                      onChange={(e) => setAttendanceStatusFilter(e.target.value as any)}
                      aria-label={isRtl ? "حالت فلٹر" : "Status filter"}
                      className="appearance-none ps-3.5 pe-9 py-2 min-h-[44px] text-xs font-semibold bg-slate-50 hover:bg-slate-100 text-slate-800 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#064E3B]/20 transition-all cursor-pointer"
                    >
                      <option value="ALL">
                        {isRtl ? `تمام حالات (${recordsScopedByPeriod.length})` : `All Statuses (${recordsScopedByPeriod.length})`}
                      </option>
                      <option value="PRESENT">
                        {isRtl ? `حاضر (${countPresentScoped})` : `Present (${countPresentScoped})`}
                      </option>
                      <option value="ABSENT">
                        {isRtl ? `غیر حاضر (${countAbsentScoped})` : `Absent (${countAbsentScoped})`}
                      </option>
                      <option value="LATE">
                        {isRtl ? `تاخیر (${countLateScoped})` : `Late (${countLateScoped})`}
                      </option>
                      <option value="LEAVE">
                        {isRtl ? `رخصت (${countLeaveScoped})` : `Leave (${countLeaveScoped})`}
                      </option>
                    </select>
                    <ChevronDown className="w-3.5 h-3.5 text-slate-400 absolute right-3 rtl:right-auto rtl:left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  </div>
                </div>

                {/* Right: Calendar Picker + Subtle Record Count */}
                <div className="flex items-center flex-wrap sm:flex-nowrap justify-between lg:justify-end gap-2.5">
                  <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-200 rounded-xl px-3 min-h-[44px]">
                    <Calendar className="w-3.5 h-3.5 text-[#064E3B] flex-shrink-0" />
                    <input
                      type="date"
                      value={attendanceCalendarDate}
                      max={todayDateStr}
                      onChange={(e) => {
                        const val = e.target.value;
                        setAttendanceCalendarDate(val);
                        if (val) {
                          setAttendanceDateMode(
                            val === todayDateStr ? "TODAY" : val === yesterdayDateStr ? "YESTERDAY" : "CUSTOM"
                          );
                          setAttendanceMonthFilter(val.slice(0, 7));
                        } else {
                          setAttendanceDateMode("ALL");
                        }
                      }}
                      className="text-xs bg-transparent text-slate-700 font-semibold focus:outline-none cursor-pointer min-h-[40px]"
                      title={isRtl ? "کیلنڈر سے تاریخ منتخب کریں" : "Pick specific date from calendar"}
                    />
                  </div>

                  <div className="flex items-center gap-2 text-xs text-slate-500 font-medium whitespace-nowrap">
                    <span className="tabular-nums">
                      {filteredAttendance.length}{" "}
                      {isRtl
                        ? filteredAttendance.length === 1
                          ? "اندراج"
                          : "ریکارڈز"
                        : filteredAttendance.length === 1
                        ? "record"
                        : "records"}
                    </span>
                    {(attendanceStatusFilter !== "ALL" || attendanceDateMode !== "ALL" || attendanceMonthFilter !== currentMonthKey) && (
                      <button
                        type="button"
                        onClick={() => {
                          setAttendanceStatusFilter("ALL");
                          setAttendanceDateMode("ALL");
                          setAttendanceCalendarDate("");
                          setAttendanceMonthFilter(currentMonthKey);
                        }}
                        className="text-xs font-semibold text-[#064E3B] hover:underline cursor-pointer px-1.5 py-1"
                      >
                        {isRtl ? "ری سیٹ" : "Reset"}
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* 3. Refined Horizontal Card List (10 Entries per Page) */}
            {filteredAttendance.length === 0 ? (
              <div className="p-10 sm:p-12 rounded-2xl bg-white border border-slate-200/80 text-center space-y-3 shadow-2xs">
                <div className="w-11 h-11 rounded-2xl bg-emerald-50 border border-emerald-100 text-[#064E3B] mx-auto flex items-center justify-center">
                  <Calendar className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="font-bold text-slate-900 text-sm">
                    {selectedAttendanceDateStr
                      ? isRtl
                        ? "اس تاریخ کے لیے حاضری درج نہیں ہوئی"
                        : "Not Marked Yet for This Date"
                      : isRtl
                      ? "کوئی حاضری ریکارڈ نہیں ملا"
                      : "No Attendance Records Found"}
                  </h4>
                  <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto leading-relaxed">
                    {selectedAttendanceDateStr
                      ? isRtl
                        ? `${formatAttendanceDate(selectedAttendanceDateStr)} کے لیے حاضری کا کوئی اندراج موجود نہیں (ہفتہ وار تعطیل یا رول کال زیر التواء ہو سکتا ہے)۔`
                        : `No attendance was recorded on ${formatAttendanceDate(selectedAttendanceDateStr)} (weekend, holiday, or pending roll-call).`
                      : attendanceMonthFilter !== "ALL"
                      ? isRtl
                        ? `${formatAttendanceMonthLabel(attendanceMonthFilter)} کے لیے منتخب فلٹر میں کوئی ریکارڈ موجود نہیں ہے۔`
                        : `No attendance entries recorded for ${formatAttendanceMonthLabel(attendanceMonthFilter)} with the current filter.`
                      : isRtl
                      ? "منتخب کردہ فلٹر کے مطابق کوئی حاضری ریکارڈ موجود نہیں ہے۔"
                      : "No attendance entries match the selected status filter."}
                  </p>
                </div>
                <div className="flex flex-wrap items-center justify-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setAttendanceStatusFilter("ALL");
                      setAttendanceDateMode("ALL");
                      setAttendanceCalendarDate("");
                      setAttendanceMonthFilter("ALL");
                    }}
                    className="inline-flex items-center gap-1.5 px-4 py-2 min-h-[44px] rounded-xl bg-[#064E3B] hover:bg-[#053E2F] text-white text-xs font-semibold shadow-2xs transition-colors cursor-pointer"
                  >
                    <span>{isRtl ? "تمام مہینے دیکھیں" : "View All Months"}</span>
                  </button>
                  {attendanceMonthFilter !== currentMonthKey && (
                    <button
                      type="button"
                      onClick={() => {
                        setAttendanceStatusFilter("ALL");
                        setAttendanceDateMode("ALL");
                        setAttendanceCalendarDate("");
                        setAttendanceMonthFilter(currentMonthKey);
                      }}
                      className="inline-flex items-center gap-1.5 px-4 py-2 min-h-[44px] rounded-xl bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 text-xs font-semibold transition-colors cursor-pointer"
                    >
                      <span>{formatAttendanceMonthLabel(currentMonthKey)}</span>
                    </button>
                  )}
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                {paginatedAttendance.map((rec) => {
                  const cleanRemark = cleanRemarkText(rec.remarks);
                  const recorderName = (rec.marked_by || classTeacherName).replace(/\s*\(.*?\)\s*/g, "").trim();
                  return (
                    <div
                      key={rec.id}
                      className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs hover:shadow-sm transition-shadow overflow-hidden flex items-stretch"
                    >
                      {/* Clean Status Accent Stripe (Auto-mirrors in RTL) */}
                      <div className={`w-1.5 flex-shrink-0 ${getStatusStripeClass(rec.status)}`} />

                      <div className="flex-1 px-4 py-3.5 sm:px-5 sm:py-4 space-y-2.5 min-w-0">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                          {/* Left Group: Date & Day, Status Badge, Gate / Check-in Time */}
                          <div className="flex flex-wrap items-center gap-2 sm:gap-3 min-w-0">
                            <span className="font-bold text-slate-900 text-sm tracking-tight whitespace-nowrap">
                              {formatAttendanceDate(rec.date)}
                            </span>

                            {renderStatusBadge(rec.status)}

                            <span
                              className={`inline-flex items-center gap-1 text-xs font-mono whitespace-nowrap ${
                                rec.status === "LATE"
                                  ? "text-amber-700 font-semibold"
                                  : rec.status === "ABSENT"
                                  ? "text-rose-600"
                                  : "text-slate-600"
                              }`}
                            >
                              <Clock className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
                              <span>{getArrivalTiming(rec)}</span>
                            </span>
                          </div>

                          {/* Right Group: Clickable Recorded By Teacher / Staff Label */}
                          <div className="flex items-center justify-between sm:justify-end gap-1.5 shrink-0">
                            <span className="text-[11px] text-slate-400">
                              {isRtl ? "ریکارڈ کنندہ:" : "Recorded by"}
                            </span>
                            <button
                              type="button"
                              onClick={() => openTeacherProfile(undefined, recorderName)}
                              className="text-xs font-semibold text-[#064E3B] hover:text-[#053E2F] hover:underline underline-offset-2 cursor-pointer transition-colors min-h-[36px] inline-flex items-center"
                              title={isRtl ? "استاد کا پروفائل دیکھیں" : "View Teacher Profile"}
                            >
                              {recorderName}
                            </button>
                          </div>
                        </div>

                        {/* Condition-only Note Line (Only rendered if actual remark/leave note exists) */}
                        {cleanRemark && (
                          <p className="text-xs text-slate-600 border-t border-slate-100 pt-2 leading-relaxed">
                            {cleanRemark}
                          </p>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            <PaginationControls
              currentPage={attendancePage}
              totalItems={filteredAttendance.length}
              pageSize={ATTENDANCE_PAGE_SIZE}
              onPageChange={setAttendancePage}
              isRtl={isRtl}
            />
          </div>
        )}

        {/* ========================================================================= */}
        {/* TAB 2B: HOMEWORK DIARY */}
        {/* ========================================================================= */}
        {activeTab === "homework" && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 flex items-center gap-2">
                  <BookOpen className="w-5 h-5 text-emerald-600" />
                  <span>{isRtl ? "روزانہ ہوم ورک ڈائری" : "Daily Homework Diary"}</span>
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  {isRtl
                    ? "اساتذہ کی طرف سے تفویض کردہ ہوم ورک اور تدریسی اسائنمنٹس"
                    : "Subject assignments, instructions, and learning tasks assigned by teachers."}
                </p>
              </div>

              <div className="flex items-center gap-2 flex-wrap self-start sm:self-auto">
                {/* Lightweight Progress Summary Pill */}
                {totalViewedHomework > 0 && (
                  <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-800 shadow-2xs">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 flex-shrink-0" />
                    <span>{isRtl ? "پیش رفت:" : "Progress:"}</span>
                    <span className="font-extrabold text-emerald-950">
                      {doneViewedHomework} / {totalViewedHomework} {isRtl ? "مکمل" : "Done"}
                    </span>
                    <div className="w-12 sm:w-16 h-2 bg-emerald-200 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-emerald-600 rounded-full transition-all duration-300"
                        style={{ width: `${progressPercent}%` }}
                      />
                    </div>
                    <span className="text-[10px] font-extrabold text-emerald-700 bg-white px-1.5 py-0.2 rounded border border-emerald-200">
                      {progressPercent}%
                    </span>
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => setActiveTab("attendance")}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[44px] rounded-xl text-xs font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200 hover:bg-emerald-100 transition-colors shadow-2xs"
                >
                  <CalendarCheck className="w-3.5 h-3.5 text-emerald-700" />
                  <span>{isRtl ? "مکمل حاضری ریکارڈ دیکھیں" : "View Attendance Log"}</span>
                  <ChevronRight className="w-3.5 h-3.5 rtl:rotate-180" />
                </button>
              </div>
            </div>

            {/* Date Filter & Calendar Picker Bar */}
            <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-2xs space-y-3">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                {/* Quick Filters */}
                <div className="flex items-center flex-wrap gap-2">
                  <span className="text-xs font-semibold text-slate-500 me-1 flex items-center gap-1">
                    <Filter className="w-3.5 h-3.5 text-emerald-600" />
                    <span>{isRtl ? "فلٹر:" : "Filter:"}</span>
                  </span>

                  <button
                    type="button"
                    onClick={() => {
                      setHomeworkDateFilter("ALL");
                      setHomeworkSubjectFilter("ALL");
                      setCustomCalendarDate("");
                    }}
                    className={`px-3 py-2 min-h-[44px] rounded-xl text-xs font-semibold transition-all flex items-center gap-1.5 cursor-pointer ${
                      homeworkDateFilter === "ALL" && homeworkSubjectFilter === "ALL" && !customCalendarDate
                        ? "bg-emerald-800 text-white shadow-2xs"
                        : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                    }`}
                  >
                    <span>{isRtl ? "تمام تاریخیں" : "Show All"}</span>
                    <span
                      className={`text-[10px] px-1.5 py-0.2 rounded-full font-bold ${
                        homeworkDateFilter === "ALL" && homeworkSubjectFilter === "ALL" && !customCalendarDate
                          ? "bg-emerald-900/60 text-white"
                          : "bg-white text-slate-700 border border-slate-200"
                      }`}
                    >
                      {homeworkList.length}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setHomeworkDateFilter("TODAY");
                      setCustomCalendarDate("");
                    }}
                    className={`px-3 py-2 min-h-[44px] rounded-xl text-xs font-semibold transition-all flex items-center gap-1.5 cursor-pointer ${
                      homeworkDateFilter === "TODAY" && !customCalendarDate
                        ? "bg-emerald-800 text-white shadow-2xs"
                        : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                    }`}
                  >
                    <span>{isRtl ? "آج" : "Today"}</span>
                    <span
                      className={`text-[10px] px-1.5 py-0.2 rounded-full font-bold ${
                        homeworkDateFilter === "TODAY" && !customCalendarDate
                          ? "bg-emerald-900/60 text-white"
                          : "bg-white text-slate-700 border border-slate-200"
                      }`}
                    >
                      {todayHomeworkCount}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setHomeworkDateFilter("YESTERDAY");
                      setCustomCalendarDate("");
                    }}
                    className={`px-3 py-2 min-h-[44px] rounded-xl text-xs font-semibold transition-all flex items-center gap-1.5 cursor-pointer ${
                      homeworkDateFilter === "YESTERDAY" && !customCalendarDate
                        ? "bg-emerald-800 text-white shadow-2xs"
                        : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                    }`}
                  >
                    <span>{isRtl ? "گزشتہ کل" : "Yesterday"}</span>
                    <span
                      className={`text-[10px] px-1.5 py-0.2 rounded-full font-bold ${
                        homeworkDateFilter === "YESTERDAY" && !customCalendarDate
                          ? "bg-emerald-900/60 text-white"
                          : "bg-white text-slate-700 border border-slate-200"
                      }`}
                    >
                      {yesterdayHomeworkCount}
                    </span>
                  </button>
                </div>

                {/* Subject Filter, Date Dropdown & Native Calendar Picker */}
                <div className="flex items-center flex-wrap sm:flex-nowrap gap-2">
                  <div className="relative flex-1 sm:flex-initial min-w-[140px]">
                    <select
                      value={homeworkSubjectFilter}
                      onChange={(e) => setHomeworkSubjectFilter(e.target.value)}
                      aria-label={isRtl ? "مضمون فلٹر" : "Filter homework by subject"}
                      className="w-full ps-3 pe-8 py-2 min-h-[44px] text-xs rounded-xl border border-slate-200 bg-slate-50 text-slate-800 font-semibold focus:outline-none focus:ring-2 focus:ring-emerald-500 appearance-none cursor-pointer"
                    >
                      <option value="ALL">{isRtl ? "تمام مضامین" : "All Subjects"}</option>
                      {availableHomeworkSubjects.map((subj) => (
                        <option key={subj} value={subj}>
                          {subj}
                        </option>
                      ))}
                    </select>
                    <ChevronDown className="w-3.5 h-3.5 text-slate-400 absolute end-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  </div>

                  <div className="relative flex-1 sm:flex-initial min-w-[160px]">
                    <select
                      value={homeworkDateFilter}
                      onChange={(e) => {
                        const val = e.target.value;
                        setHomeworkDateFilter(val);
                        setCustomCalendarDate("");
                      }}
                      className="w-full ps-3 pe-8 py-2 min-h-[44px] text-xs rounded-xl border border-slate-200 bg-slate-50 text-slate-800 font-semibold focus:outline-none focus:ring-2 focus:ring-emerald-500 appearance-none cursor-pointer"
                    >
                      <option value="ALL">{isRtl ? "تمام تاریخیں (All Dates)" : "All Dates"}</option>
                      <option value="TODAY">{isRtl ? `آج (${todayDateStr})` : `Today (${todayDateStr})`}</option>
                      <option value="YESTERDAY">{isRtl ? `گزشتہ کل (${yesterdayDateStr})` : `Yesterday (${yesterdayDateStr})`}</option>
                      {distinctHomeworkDates
                        .filter((d) => d !== todayDateStr && d !== yesterdayDateStr)
                        .map((d) => (
                          <option key={d} value={d}>
                            {formatHomeworkDate(d)}
                          </option>
                        ))}
                    </select>
                    <ChevronDown className="w-3.5 h-3.5 text-slate-400 absolute end-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  </div>

                  {/* Native Calendar Picker Input */}
                  <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-200 rounded-xl px-2.5 min-h-[44px]">
                    <Calendar className="w-3.5 h-3.5 text-emerald-600 flex-shrink-0" />
                    <input
                      type="date"
                      value={customCalendarDate}
                      onChange={(e) => {
                        const val = e.target.value;
                        setCustomCalendarDate(val);
                        if (val) {
                          setHomeworkDateFilter("CUSTOM");
                        }
                      }}
                      className="text-xs bg-transparent text-slate-700 font-medium focus:outline-none cursor-pointer min-h-[36px]"
                      title={isRtl ? "کیلنڈر سے تاریخ منتخب کریں" : "Pick specific date from calendar"}
                    />
                    {customCalendarDate && (
                      <button
                        type="button"
                        onClick={() => {
                          setCustomCalendarDate("");
                          setHomeworkDateFilter("ALL");
                        }}
                        className="text-slate-400 hover:text-slate-600 text-xs font-bold min-w-[36px] min-h-[36px] flex items-center justify-center cursor-pointer"
                        title="Clear date filter"
                      >
                        ✕
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {/* Active Filter Status */}
              <div className="flex items-center justify-between text-[11px] text-slate-500 pt-2 border-t border-slate-100">
                <span className="flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-emerald-500" />
                  <span>
                    {homeworkDateFilter === "ALL" && !customCalendarDate
                      ? isRtl
                        ? "تمام تفویض کردہ ہوم ورک ڈائری دکھائی جا رہی ہے"
                        : "Showing all assigned homework tasks across all dates"
                      : homeworkDateFilter === "TODAY"
                      ? isRtl
                        ? `آج کا تفویض کردہ ہوم ورک (${formatHomeworkDate(todayDateStr)})`
                        : `Showing homework assigned Today (${formatHomeworkDate(todayDateStr)})`
                      : homeworkDateFilter === "YESTERDAY"
                      ? isRtl
                        ? `گزشتہ کل کا تفویض کردہ ہوم ورک (${formatHomeworkDate(yesterdayDateStr)})`
                        : `Showing homework assigned Yesterday (${formatHomeworkDate(yesterdayDateStr)})`
                      : isRtl
                      ? `منتخب کردہ تاریخ کا ہوم ورک (${formatHomeworkDate(customCalendarDate || homeworkDateFilter)})`
                      : `Showing homework assigned on ${formatHomeworkDate(customCalendarDate || homeworkDateFilter)}`}
                  </span>
                </span>
                <span className="font-bold text-slate-700">
                  {filteredHomeworkList.length}{" "}
                  {filteredHomeworkList.length === 1
                    ? isRtl
                      ? "اسائنمنٹ"
                      : "assignment"
                    : isRtl
                    ? "اسائنمنٹس"
                    : "assignments"}
                </span>
              </div>
            </div>

            {/* Daily Homework Cards */}
            <div className="space-y-3">
              {filteredHomeworkList.length === 0 ? (
                <div className="p-8 rounded-2xl bg-white border border-slate-200/80 text-center space-y-3 shadow-2xs">
                  <div className="w-12 h-12 rounded-2xl bg-emerald-50 border border-emerald-100 text-emerald-700 mx-auto flex items-center justify-center">
                    <Calendar className="w-6 h-6 text-emerald-600" />
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-slate-900">
                      {isRtl ? "اس تاریخ پر کوئی ہوم ورک نہیں دیا گیا" : "No Homework Assigned on This Date"}
                    </h4>
                    <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
                      {isRtl
                        ? "منتخب کردہ تاریخ کے لیے آپ کی کلاس میں کوئی ہوم ورک ریکارڈ نہیں ملا۔"
                        : `No homework tasks were assigned on ${formatHomeworkDate(
                            customCalendarDate ||
                              (homeworkDateFilter === "TODAY"
                                ? todayDateStr
                                : homeworkDateFilter === "YESTERDAY"
                                ? yesterdayDateStr
                                : homeworkDateFilter)
                          )} for your class.`}
                    </p>
                  </div>
                  <div className="flex items-center justify-center gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => {
                        setHomeworkDateFilter("TODAY");
                        setCustomCalendarDate("");
                      }}
                      className="px-3.5 py-2 min-h-[44px] rounded-xl text-xs font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200 hover:bg-emerald-100 transition-colors cursor-pointer"
                    >
                      {isRtl ? "آج کا ہوم ورک دیکھیں" : "Check Today's Homework"}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setHomeworkDateFilter("ALL");
                        setHomeworkSubjectFilter("ALL");
                        setCustomCalendarDate("");
                      }}
                      className="px-3.5 py-2 min-h-[44px] rounded-xl text-xs font-semibold bg-slate-100 text-slate-700 hover:bg-slate-200 transition-colors cursor-pointer"
                    >
                      {isRtl ? "تمام ہوم ورک دیکھیں" : "Show All Homework"}
                    </button>
                  </div>
                </div>
              ) : (
                paginatedHomeworkList.map((hw) => {
                  const isDone = completedHwIds.includes(hw.id);
                  const assignedDateFormatted = formatHomeworkDate(
                    hw.assigned_date || hw.created_at?.split("T")[0]
                  );
                  return (
                    <div
                      key={hw.id}
                      className={`p-4 sm:p-5 rounded-2xl bg-white border transition-all space-y-3 ${
                        isDone
                          ? "border-emerald-300/80 bg-emerald-50/20 shadow-2xs"
                          : "border-slate-200/80 shadow-[0_4px_20px_rgb(0,0,0,0.03)] hover:border-emerald-200"
                      }`}
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                        <div className="flex items-center gap-2.5 flex-wrap">
                          {/* Done / Pending Checkbox & Toggle Button */}
                          <button
                            type="button"
                            onClick={() => toggleHomeworkDone(hw.id, hw.title)}
                            className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold transition-all min-h-[44px] cursor-pointer ${
                              isDone
                                ? "bg-emerald-700 text-white shadow-2xs hover:bg-emerald-800"
                                : "bg-slate-100 text-slate-700 hover:bg-emerald-50 hover:text-emerald-700 border border-slate-200"
                            }`}
                            title={isDone ? (isRtl ? "زیر التواء پر تبدیل کریں" : "Mark as Pending") : (isRtl ? "مکمل نشان لگائیں" : "Mark as Done")}
                          >
                            <div
                              className={`w-4 h-4 rounded-md flex items-center justify-center border transition-all ${
                                isDone
                                  ? "bg-white text-emerald-700 border-white"
                                  : "border-slate-400 bg-white"
                              }`}
                            >
                              {isDone && <Check className="w-3 h-3 stroke-[3]" />}
                            </div>
                            <span>
                              {isDone
                                ? isRtl
                                  ? "مکمل شدہ ✓"
                                  : "Done ✓"
                                : isRtl
                                ? "مکمل نشان لگائیں"
                                : "Mark as Done"}
                            </span>
                          </button>

                          <span className="px-2.5 py-0.5 rounded-lg font-bold text-[10px] bg-emerald-50 text-emerald-800 border border-emerald-200">
                            {hw.subject}
                          </span>

                          <h4
                            className={`font-bold text-sm sm:text-base transition-colors ${
                              isDone ? "text-emerald-950 line-through opacity-75" : "text-slate-900"
                            }`}
                          >
                            {hw.title}
                          </h4>
                        </div>

                        <div className="flex items-center gap-2 self-start sm:self-auto flex-wrap">
                          {isDone && (
                            <span className="text-[10px] font-bold text-emerald-700 bg-emerald-100/70 border border-emerald-300 px-2 py-0.5 rounded-full flex items-center gap-1">
                              <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                              <span>{isRtl ? "مکمل ہو گیا" : "Completed"}</span>
                            </span>
                          )}
                          <span className="text-[11px] font-semibold text-emerald-800 bg-emerald-50 border border-emerald-200/80 px-2.5 py-1 rounded-lg flex items-center gap-1.5 shadow-2xs">
                            <Calendar className="w-3.5 h-3.5 text-emerald-600" />
                            <span>
                              {isRtl ? "تفویض کردہ تاریخ: " : "Assigned: "}
                              {assignedDateFormatted}
                            </span>
                          </span>

                          <button
                            type="button"
                            onClick={() => handleAskTeacherAboutHomework(hw)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[44px] rounded-xl text-[11px] font-bold text-indigo-700 bg-indigo-50/80 hover:bg-indigo-100 border border-indigo-200/80 transition-all shadow-2xs active:scale-95 cursor-pointer"
                            title={isRtl ? "استاد سے اس ہوم ورک کے بارے میں پوچھیں" : "Ask teacher about this homework"}
                          >
                            <MessageSquare className="w-3.5 h-3.5 text-indigo-600" />
                            <span>{isRtl ? "استاد سے پوچھیں" : "Ask Teacher"}</span>
                          </button>
                        </div>
                      </div>

                      <p
                        className={`text-xs leading-relaxed font-sans p-3 rounded-xl border transition-colors ${
                          isDone
                            ? "bg-white/80 border-emerald-100 text-slate-500"
                            : "bg-slate-50/60 border-slate-100 text-slate-600"
                        }`}
                      >
                        {hw.description}
                      </p>
                    </div>
                  );
                })
              )}

              <PaginationControls
                currentPage={homeworkPage}
                totalItems={filteredHomeworkList.length}
                pageSize={HOMEWORK_PAGE_SIZE}
                onPageChange={setHomeworkPage}
                isRtl={isRtl}
              />
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* TAB 3: EXAM MARKS & TEST RESULTS (CALM MINIMALIST CARD LAYOUT) */}
        {/* ========================================================================= */}
        {activeTab === "exams" && (() => {
          const getGradeDetails = (pct: number) => {
            if (pct >= 80) {
              return {
                grade: "A+",
                statusLabel: isRtl ? "امتیازی کامیابی" : "Distinction",
                textColor: "text-[#064E3B]",
                badgeBg: "bg-emerald-50 text-[#064E3B] border-emerald-200",
                barColor: "bg-[#10B981]",
                dotColor: "bg-[#10B981]",
              };
            }
            if (pct >= 70) {
              return {
                grade: "A",
                statusLabel: isRtl ? "نمایاں کامیابی" : "High Merit",
                textColor: "text-[#064E3B]",
                badgeBg: "bg-emerald-50 text-[#064E3B] border-emerald-200",
                barColor: "bg-[#10B981]",
                dotColor: "bg-[#10B981]",
              };
            }
            if (pct >= 60) {
              return {
                grade: "B",
                statusLabel: isRtl ? "بہت اچھا" : "Very Good",
                textColor: "text-[#D97706]",
                badgeBg: "bg-amber-50 text-[#D97706] border-amber-200",
                barColor: "bg-[#D97706]",
                dotColor: "bg-[#D97706]",
              };
            }
            if (pct >= 50) {
              return {
                grade: "C",
                statusLabel: isRtl ? "تسلی بخش" : "Satisfactory",
                textColor: "text-[#D97706]",
                badgeBg: "bg-amber-50 text-[#D97706] border-amber-200",
                barColor: "bg-[#D97706]",
                dotColor: "bg-[#D97706]",
              };
            }
            if (pct >= 40) {
              return {
                grade: "D",
                statusLabel: isRtl ? "کامیاب" : "Passing",
                textColor: "text-[#DC2626]",
                badgeBg: "bg-red-50 text-[#DC2626] border-red-200",
                barColor: "bg-[#DC2626]",
                dotColor: "bg-[#DC2626]",
              };
            }
            return {
              grade: "F",
              statusLabel: isRtl ? "توجہ کی ضرورت" : "Needs Support",
              textColor: "text-[#DC2626]",
              badgeBg: "bg-red-50 text-[#DC2626] border-red-200",
              barColor: "bg-[#DC2626]",
              dotColor: "bg-[#DC2626]",
            };
          };

          const getExamCategoryLabel = (cat: string) => {
            if (cat === "MID_TERM") return isRtl ? "ششماہی امتحان" : "Mid-Term";
            if (cat === "FINAL_TERM") return isRtl ? "سالانہ امتحان" : "Final Term";
            if (cat === "MONTHLY_TEST") return isRtl ? "ماہانہ ٹیسٹ" : "Monthly Test";
            return isRtl ? "ٹیسٹ" : "Assessment";
          };

          const overallGrade = getGradeDetails(examTotals.percentage);

          return (
            <div className="space-y-4">
              {/* 1. Clean Editorial Page Header */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 flex items-center gap-2">
                    <Award className="w-5 h-5 text-[#064E3B] flex-shrink-0" />
                    <span>{t.examResults || "Exam & Test Results"}</span>
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {currentStudent?.name || "Student"} • {currentStudent?.class_name || "Grade 8"} •{" "}
                    {isRtl
                      ? `سیکشن ${currentStudent?.section || "A"}`
                      : `Section ${currentStudent?.section || "A"}`}{" "}
                    • {isRtl ? `رول #${currentStudent?.roll_no || "01"}` : `Roll #${currentStudent?.roll_no || "01"}`}
                  </p>
                </div>
              </div>

              {/* 2. Crisp, Airy Summary Strip */}
              <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs p-4 sm:p-5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-center gap-5 sm:gap-7 flex-wrap">
                    <div>
                      <div className="text-[11px] font-semibold text-slate-500">
                        {t.totalMarks || "Total Marks"}
                      </div>
                      <div dir="ltr" className="text-xl sm:text-2xl font-extrabold text-slate-900 tabular-nums mt-0.5">
                        {examTotals.totalObtained}{" "}
                        <span className="text-sm font-semibold text-slate-400">/ {examTotals.totalPossible}</span>
                      </div>
                    </div>

                    <div className="hidden sm:block w-px h-9 bg-slate-200/80" aria-hidden="true" />

                    <div>
                      <div className="text-[11px] font-semibold text-slate-500">
                        {isRtl ? "فیصد" : "Percentage"}
                      </div>
                      <div
                        dir="ltr"
                        className={`text-xl sm:text-2xl font-extrabold tabular-nums mt-0.5 ${overallGrade.textColor}`}
                      >
                        {examTotals.percentage}%
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 self-start sm:self-center">
                    <span
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold border ${overallGrade.badgeBg}`}
                    >
                      <span className={`w-2 h-2 rounded-full flex-shrink-0 ${overallGrade.dotColor}`} />
                      <span>
                        {isRtl ? `گریڈ ${overallGrade.grade}` : `Grade ${overallGrade.grade}`} •{" "}
                        {overallGrade.statusLabel}
                      </span>
                    </span>
                  </div>
                </div>

                <div className="w-full bg-slate-100 rounded-full h-1.5 overflow-hidden mt-3.5">
                  <div
                    className={`h-full rounded-full ${overallGrade.barColor}`}
                    style={{ width: `${Math.min(100, examTotals.percentage)}%` }}
                  />
                </div>
              </div>

              {/* 3. Single Clean Filter Bar (Exam Type Pills + Subject Dropdown) */}
              <div className="bg-white p-3.5 sm:p-4 rounded-2xl border border-slate-200/80 shadow-2xs">
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                  {/* Left: Compact Exam Type Pills */}
                  <div className="flex items-center gap-1.5 overflow-x-auto whitespace-nowrap scrollbar-none py-0.5">
                    {[
                      { id: "ALL", label: t.allExams || "All Exams" },
                      { id: "MID_TERM", label: isRtl ? "ششماہی" : "Mid-Term" },
                      { id: "MONTHLY_TEST", label: t.monthlyTests || "Monthly Tests" },
                      { id: "FINAL_TERM", label: t.finalTerm || "Final Term" },
                      { id: "OTHER", label: isRtl ? "کلاس ٹیسٹ / دیگر" : "Quizzes & Other" },
                    ].map((tab) => {
                      const count = examMarksList.filter((e) => {
                        const matchesTab = tab.id === "ALL" || getExamCategory(e) === tab.id;
                        const matchesSub =
                          selectedSubjectFilter === "ALL" ||
                          (e.subject || "").trim().toLowerCase() ===
                            selectedSubjectFilter.trim().toLowerCase();
                        return matchesTab && matchesSub;
                      }).length;
                      const isActive = selectedExamFilter === tab.id;

                      return (
                        <button
                          key={tab.id}
                          type="button"
                          onClick={() => setSelectedExamFilter(tab.id)}
                          className={`px-3.5 py-2 min-h-[44px] rounded-xl text-xs whitespace-nowrap inline-flex items-center gap-1.5 flex-shrink-0 transition-colors cursor-pointer ${
                            isActive
                              ? "bg-[#064E3B] text-white font-bold shadow-2xs"
                              : "bg-slate-100 text-slate-700 hover:bg-slate-200/80 font-semibold"
                          }`}
                        >
                          <span>{tab.label}</span>
                          <span
                            className={`px-1.5 py-0.5 rounded-full text-[10px] tabular-nums ${
                              isActive ? "bg-white/20 text-white" : "bg-white text-slate-500"
                            }`}
                          >
                            {count}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  {/* Right: Subject Dropdown + Subtle Result Count */}
                  <div className="flex items-center justify-between sm:justify-end gap-2.5 flex-shrink-0">
                    <div className="relative flex-1 sm:flex-initial">
                      <select
                        value={selectedSubjectFilter}
                        onChange={(e) => setSelectedSubjectFilter(e.target.value)}
                        aria-label={isRtl ? "مضمون کے لحاظ سے فلٹر کریں" : "Filter by subject"}
                        className="w-full sm:w-48 appearance-none ps-3.5 pe-9 py-2 min-h-[44px] text-xs font-semibold bg-slate-50 hover:bg-slate-100 text-slate-800 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#064E3B]/20 transition-colors cursor-pointer"
                      >
                        <option value="ALL">{isRtl ? "تمام مضامین" : "All Subjects"}</option>
                        {availableExamSubjects.map((subj) => (
                          <option key={subj.id} value={subj.name}>
                            {subj.name}
                            {subj.code ? ` (${subj.code})` : ""}
                          </option>
                        ))}
                      </select>
                      <ChevronDown className="w-3.5 h-3.5 text-slate-400 absolute right-3 rtl:right-auto rtl:left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    </div>

                    <div className="flex items-center gap-2 text-xs text-slate-500 font-medium whitespace-nowrap">
                      <span className="tabular-nums">
                        {filteredExams.length}{" "}
                        {isRtl
                          ? filteredExams.length === 1
                            ? "نتیجہ"
                            : "نتائج"
                          : filteredExams.length === 1
                          ? "result"
                          : "results"}
                      </span>
                      {(selectedExamFilter !== "ALL" || selectedSubjectFilter !== "ALL") && (
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedExamFilter("ALL");
                            setSelectedSubjectFilter("ALL");
                          }}
                          className="text-xs font-semibold text-[#064E3B] hover:underline cursor-pointer px-1.5 py-1 min-h-[36px]"
                        >
                          {isRtl ? "صاف کریں" : "Reset"}
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* 4. Minimalist Horizontal Subject Result Cards (10 Entries per Page) */}
              {filteredExams.length === 0 ? (
                <div className="p-10 sm:p-12 text-center bg-white rounded-2xl border border-slate-200/80 shadow-2xs space-y-3">
                  <div className="w-11 h-11 rounded-2xl bg-emerald-50 border border-emerald-100 text-[#064E3B] mx-auto flex items-center justify-center">
                    <FileText className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-slate-900">
                      {isRtl ? "اس فلٹر کے لیے کوئی امتحانی ریکارڈ نہیں ملا" : "No Exam Marks Found"}
                    </h4>
                    <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto leading-relaxed">
                      {isRtl
                        ? "دوسرا امتحان یا مضمون منتخب کریں یا تمام نتائج دیکھیں۔"
                        : "Try selecting another exam category, subject, or view all results."}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedExamFilter("ALL");
                      setSelectedSubjectFilter("ALL");
                    }}
                    className="inline-flex items-center justify-center px-4 py-2 min-h-[44px] rounded-xl bg-[#064E3B] hover:bg-[#053E2F] text-white font-semibold text-xs shadow-2xs transition-colors cursor-pointer"
                  >
                    {isRtl ? "تمام نتائج دکھائیں" : t.allExams || "Show All Exams"}
                  </button>
                </div>
              ) : (
                <div className="space-y-2.5">
                  {paginatedExams.map((res) => {
                    const totalM = Number(res.total_marks) || 0;
                    const obtM = Number(res.obtained_marks) || 0;
                    const pct = totalM > 0 ? Math.round((obtM / totalM) * 100) : 0;
                    const gradeDetails = getGradeDetails(pct);
                    const remarkText = cleanRemarkText(res.remarks);
                    const catLabel = getExamCategoryLabel(getExamCategory(res));

                    return (
                      <div
                        key={res.id}
                        className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs px-4 py-3.5 sm:px-5 sm:py-4 space-y-2.5"
                      >
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                          {/* Left: Subject Title + Exam Name / Term Badge */}
                          <div className="min-w-0">
                            <div className="font-bold text-slate-900 text-sm sm:text-[15px] tracking-tight truncate">
                              {res.subject}
                            </div>
                            <div className="flex flex-wrap items-center gap-1.5 mt-0.5">
                              <span className="text-xs text-slate-500 font-medium truncate">
                                {res.exam_name}
                              </span>
                              <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 text-[10px] font-semibold whitespace-nowrap">
                                {catLabel}
                              </span>
                            </div>
                          </div>

                          {/* Right: Score + Percentage & Grade Pill */}
                          <div className="flex items-center justify-between sm:justify-end gap-2.5 flex-shrink-0">
                            <span
                              dir="ltr"
                              className="font-mono text-sm font-bold text-slate-900 tabular-nums whitespace-nowrap"
                            >
                              {obtM} <span className="text-slate-400 font-semibold">/ {totalM}</span>
                            </span>
                            <span
                              dir="ltr"
                              className={`px-2.5 py-0.5 rounded-full text-xs font-bold border whitespace-nowrap tabular-nums ${gradeDetails.badgeBg}`}
                            >
                              {pct}% • {gradeDetails.grade}
                            </span>
                          </div>
                        </div>

                        {/* Thin Horizontal Score Bar */}
                        <div className="w-full bg-slate-100 rounded-full h-1.5 overflow-hidden">
                          <div
                            className={`h-full rounded-full ${gradeDetails.barColor}`}
                            style={{ width: `${Math.min(100, pct)}%` }}
                          />
                        </div>

                        {/* Optional Teacher Remark (Hidden if empty; supports EN & Urdu naturally) */}
                        {remarkText && (
                          <p
                            dir="auto"
                            className="text-xs text-slate-600 border-t border-slate-100 pt-2 leading-relaxed"
                          >
                            {remarkText}
                          </p>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}

              <PaginationControls
                currentPage={examPage}
                totalItems={filteredExams.length}
                pageSize={EXAMS_PAGE_SIZE}
                onPageChange={setExamPage}
                isRtl={isRtl}
              />
            </div>
          );
        })()}

        {/* ========================================================================= */}
        {/* TAB 4: FEE STATUS & LOCAL PAYMENTS (JAZZCASH & EASYPAISA) */}
        {/* ========================================================================= */}
        {activeTab === "fees" && (
          <div className="space-y-4">
            <div>
              <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2">
                <CreditCard className="w-4 h-4 text-emerald-600" />
                <span>{isRtl ? "ماہانہ فیس اور ادائیگی کی تصدیق" : "Monthly Fee History & Payment Submission"}</span>
              </h3>
              <p className="text-xs text-slate-500">
                {isRtl
                  ? "فیس ادا کرنے کے بعد تفصیلات جمع کروائیں۔ پرنسپل کی تصدیق کے بعد رسید فعال ہو گی۔"
                  : "Transfer via JazzCash, Easypaisa, Bank, or Cash, then submit payment details for Principal verification."}
              </p>
            </div>

            <div className="space-y-3">
              {feeRecords.length === 0 ? (
                <div className="p-8 rounded-2xl bg-white border border-slate-200/80 text-center space-y-2 shadow-2xs">
                  <p className="text-sm font-bold text-slate-800">
                    {isRtl ? "ابھی کوئی فیس واؤچر موجود نہیں" : "No Fee Vouchers Found"}
                  </p>
                  <p className="text-xs text-slate-500">
                    {isRtl
                      ? "اسکول کی جانب سے ماہانہ واؤچر جاری ہونے پر یہاں نظر آئیں گے۔"
                      : "Monthly vouchers will appear here once issued by the school office."}
                  </p>
                </div>
              ) : (
                paginatedFeeRecords.map((fee) => {
                  const isPaid = fee.status === "PAID";
                  const isPendingVerification = fee.status === "PENDING_VERIFICATION";
                  const isRejected = fee.status === "REJECTED";
                  return (
                    <div
                      key={fee.id}
                      className={`p-4 sm:p-5 rounded-2xl bg-white border shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                        isPendingVerification
                          ? "border-amber-200 bg-amber-50/20"
                          : isRejected
                          ? "border-rose-200 bg-rose-50/20"
                          : "border-slate-200/80"
                      }`}
                    >
                      <div className="space-y-1.5 min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-extrabold text-slate-900 text-base">{fee.month} {fee.year}</span>
                          {isPaid ? (
                            <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 font-bold text-[10px] border border-emerald-200">
                              {isRtl ? "ادائیگی تصدیق شدہ ✓" : "PAID ✓"}
                            </span>
                          ) : isPendingVerification ? (
                            <span className="px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-800 font-bold text-[10px] border border-amber-300 inline-flex items-center gap-1">
                              <Clock className="w-3 h-3" />
                              <span>{isRtl ? "پرنسپل کی تصدیق زیر التواء" : "Awaiting Principal Verification"}</span>
                            </span>
                          ) : isRejected ? (
                            <span className="px-2.5 py-0.5 rounded-full bg-rose-50 text-rose-700 font-bold text-[10px] border border-rose-200">
                              {isRtl ? "مسترد شدہ — دوبارہ جمع کروائیں" : "NOT APPROVED — RE-SUBMIT"}
                            </span>
                          ) : (
                            <span className="px-2.5 py-0.5 rounded-full bg-rose-50 text-rose-700 font-bold text-[10px] border border-rose-200">
                              {isRtl ? "واجب الادا" : "UNPAID"}
                            </span>
                          )}
                        </div>

                        <div className="text-xs text-slate-500">
                          {isRtl ? "رقم:" : "Amount:"}{" "}
                          <strong className="text-slate-900 tabular-nums">
                            PKR {(Number(fee.amount) || 0).toLocaleString()}
                          </strong>
                          {isPaid && fee.payment_method && (
                            <span className="ms-2">
                              • {isRtl ? "طریقہ:" : "Method:"} {fee.payment_method}{" "}
                              {fee.transaction_id ? `(${fee.transaction_id})` : ""}
                            </span>
                          )}
                          {isPendingVerification && (
                            <div className="mt-1 text-[11px] text-amber-800 font-medium">
                              Submitted via <strong>{fee.submitted_method || "Transfer"}</strong>
                              {fee.submitted_reference ? ` • Ref: ${fee.submitted_reference}` : ""}
                              {fee.submitted_note ? ` • Note: "${fee.submitted_note}"` : ""}
                            </div>
                          )}
                          {isRejected && (
                            <div className="mt-1.5 p-2 rounded-lg bg-rose-50 border border-rose-200 text-[11px] text-rose-800 font-medium">
                              <strong>Principal Note:</strong>{" "}
                              {fee.rejection_reason || "Payment could not be verified. Please verify details and submit again."}
                            </div>
                          )}
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => setSelectedFeeForReceipt(fee)}
                          className="w-full sm:w-auto px-3.5 py-2 min-h-[44px] rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-semibold text-xs flex items-center justify-center gap-1.5 shadow-2xs transition-all cursor-pointer"
                          title={isPaid ? "Print / View Paid Receipt" : "Print / View Fee Challan Slip"}
                        >
                          <Printer className="w-4 h-4 text-slate-600" />
                          <span>{isPaid ? (isRtl ? "رسید پرنٹ کریں" : "Print Receipt") : (isRtl ? "سلپ پرنٹ کریں" : "Print Slip")}</span>
                        </button>

                        {isPaid ? (
                          <span className="text-xs text-emerald-700 font-semibold flex items-center gap-1 px-2 py-1">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>{isRtl ? "وصول شدہ" : "Payment Settled"}</span>
                          </span>
                        ) : isPendingVerification ? (
                          <button
                            type="button"
                            disabled
                            className="w-full sm:w-auto px-4 py-2 min-h-[44px] rounded-xl bg-amber-50 text-amber-800 border border-amber-200 font-bold text-xs flex items-center justify-center gap-1.5 opacity-90 cursor-not-allowed"
                          >
                            <Clock className="w-4 h-4" />
                            <span>{isRtl ? "منظوری کا انتظار" : "Pending Approval"}</span>
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => {
                              setPaymentModalError(null);
                              setPaymentModal({
                                record: fee,
                                method: fee.submitted_method || "JAZZCASH",
                                txnId: fee.submitted_reference || "",
                                note: "",
                              });
                            }}
                            className="w-full sm:w-auto px-4 py-2 min-h-[44px] rounded-xl bg-[#0B3B2E] hover:bg-[#082C22] text-white font-bold text-xs shadow-sm flex items-center justify-center gap-1.5 transition-all cursor-pointer"
                          >
                            <CreditCard className="w-4 h-4" />
                            <span>
                              {isRejected
                                ? isRtl
                                  ? "دوبارہ جمع کروائیں"
                                  : "Re-Submit Payment"
                                : isRtl
                                ? "ادائیگی جمع کروائیں / ادا کر دی"
                                : "Submit Payment / I Have Paid"}
                            </span>
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })
              )}

              <PaginationControls
                currentPage={feesPage}
                totalItems={feeRecords.length}
                pageSize={FEES_PAGE_SIZE}
                onPageChange={setFeesPage}
                isRtl={isRtl}
              />
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* TAB 5: PARENT-TEACHER CHAT (WITH QUIET HOURS) */}
        {/* ========================================================================= */}
        {activeTab === "chat" && (
          <div className="space-y-4">
            {/* Quiet Hours Notice */}
            <div
              className={`p-3.5 rounded-2xl border text-xs flex items-center justify-between ${
                quietHours.isActive
                  ? "bg-purple-50 border-purple-200 text-purple-900"
                  : "bg-emerald-50/70 border-emerald-200 text-emerald-900"
              }`}
            >
              <div className="flex items-center gap-2">
                <Clock
                  className={`w-4 h-4 flex-shrink-0 ${
                    quietHours.isActive ? "text-purple-600" : "text-emerald-700"
                  }`}
                />
                <span>
                  {quietHours.isActive ? (
                    <>
                      <strong>
                        {isRtl
                          ? `خاموش اوقات فعال ہیں (${quietHours.hoursText}):`
                          : `Quiet Hours Active (${quietHours.hoursText}):`}
                      </strong>{" "}
                      {isRtl
                        ? "اب بھیجے گئے پیغامات اگلی صبح اسکول کے اوقات میں استاد کو موصول ہوں گے۔"
                        : "Messages sent now will be queued for morning school delivery."}
                    </>
                  ) : (
                    <>
                      <strong>{isRtl ? "استاد رابطہ کے اوقات:" : "Active School Messaging Hours:"}</strong>{" "}
                      {isRtl
                        ? `آپ براہِ راست پیغام بھیج سکتے ہیں (خاموش اوقات: ${quietHours.hoursText})۔`
                        : `Messages are delivered live to your class teacher (Quiet hours: ${quietHours.hoursText}).`}
                    </>
                  )}
                </span>
              </div>
            </div>

            {/* Chat Box */}
            <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-2xs flex flex-col justify-between min-h-[400px]">
              <div className="p-3.5 border-b border-slate-100 bg-slate-50/50 flex items-center justify-between">
                <div>
                  <h4 className="font-bold text-slate-900 text-sm">
                    {isRtl ? "کلاس ٹیچر چیٹ" : "Class Teacher Thread"}
                  </h4>
                  <p className="text-[11px] text-slate-400">
                    {isRtl
                      ? "تعلیمی سوالات کے لیے براہِ راست 1-on-1 رابطہ"
                      : "Direct 1-on-1 messaging for academic queries"}
                  </p>
                </div>
              </div>

              {/* Messages Body */}
              <div className="flex-1 p-4 space-y-3 overflow-y-auto max-h-[300px]">
                {chatMessages.length === 0 ? (
                  <div className="h-full min-h-[180px] flex flex-col items-center justify-center text-center text-xs text-slate-400 space-y-1.5">
                    <MessageSquare className="w-6 h-6 text-slate-300" />
                    <p className="font-semibold text-slate-500">
                      {isRtl ? "ابھی کوئی پیغام موجود نہیں" : "No messages yet"}
                    </p>
                    <p>
                      {isRtl
                        ? "کلاس ٹیچر کو پیغام یا سوال نیچے سے بھیجیں۔"
                        : "Start a conversation with your class teacher below."}
                    </p>
                  </div>
                ) : (
                  chatMessages.map((msg) => {
                    const isParent = msg.sender_role === "PARENT";
                    const isLeaveNote = msg.content.includes("[LEAVE / ABSENCE NOTE]");
                    return (
                      <div key={msg.id} className={`flex flex-col ${isParent ? "items-end" : "items-start"}`}>
                        <div
                          className={`max-w-[85%] p-3.5 rounded-2xl text-xs space-y-1 ${
                            isLeaveNote
                              ? "bg-amber-50 border border-amber-200 text-amber-950 rounded-ee-none shadow-2xs"
                              : isParent
                              ? "bg-[#0B3B2E] text-white rounded-ee-none"
                              : "bg-slate-100 text-slate-900 rounded-es-none"
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2 text-[10px] font-bold opacity-80 mb-1">
                            <span>{isParent ? (isRtl ? "آپ (والدین)" : "You (Parent)") : (isRtl ? "کلاس ٹیچر" : "Class Teacher")}</span>
                            {isLeaveNote && (
                              <span className="px-1.5 py-0.2 rounded bg-amber-200 text-amber-900 font-extrabold text-[9px] uppercase tracking-wide">
                                {isRtl ? "رخصت کا نوٹ" : "Leave Note"}
                              </span>
                            )}
                          </div>
                          <p className="leading-relaxed whitespace-pre-line font-sans">{msg.content}</p>
                        </div>
                        <span className="text-[9px] text-slate-400 mt-0.5 px-1">
                          {new Date(msg.created_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                        </span>
                      </div>
                    );
                  })
                )}
              </div>

              {/* Input Form with Context Badge */}
              <form onSubmit={handleSendMessageToTeacher} className="p-3 border-t border-slate-100 space-y-2 bg-white">
                {chatContextBadge && (
                  <div className="p-2.5 px-3 rounded-xl bg-indigo-50 border border-indigo-200 text-xs font-semibold text-indigo-900 flex items-center justify-between gap-2 shadow-2xs">
                    <div className="flex items-center gap-2 truncate">
                      <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-indigo-600 text-white shrink-0">
                        {chatContextBadge.category === "HOMEWORK" ? (isRtl ? "ہوم ورک سوال" : "Homework Query") : (isRtl ? "رپورٹ سوال" : "Remark Query")}
                      </span>
                      <span className="truncate text-slate-800">
                        {chatContextBadge.title}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setChatContextBadge(null);
                        setNewMessageText("");
                      }}
                      className="text-indigo-400 hover:text-indigo-700 text-xs font-bold min-w-[36px] min-h-[36px] flex items-center justify-center cursor-pointer"
                      title="Clear context"
                    >
                      ✕
                    </button>
                  </div>
                )}
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    required
                    placeholder={isRtl ? "کلاس ٹیچر کو پیغام لکھیں..." : "Type message to class teacher..."}
                    value={newMessageText}
                    onChange={(e) => setNewMessageText(e.target.value)}
                    className="flex-1 px-3.5 py-2.5 min-h-[44px] text-xs rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500 font-sans"
                  />
                  <button
                    type="submit"
                    className="w-11 h-11 min-w-[44px] min-h-[44px] rounded-xl bg-slate-900 hover:bg-slate-800 text-white shadow-2xs transition-all flex items-center justify-center flex-shrink-0 cursor-pointer"
                    title={isRtl ? "ارسال کریں" : "Send message"}
                  >
                    <Send className="w-4 h-4 text-emerald-400" />
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* TAB 3: CLASS TIMETABLE & SCHEDULE (CALM MINIMALIST TIMETABLE) */}
        {/* ========================================================================= */}
        {activeTab === "timetable" && (
          <div className="space-y-4">
            {/* 1. Clean Editorial Header */}
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2.5">
              <div className="min-w-0">
                <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 flex items-center gap-2">
                  <Clock className="w-5 h-5 text-[#064E3B] flex-shrink-0" />
                  <span>{t.weeklyTimetable || "Weekly Timetable"}</span>
                </h2>
                <p className="text-xs sm:text-sm text-slate-500 mt-0.5 truncate">
                  {currentStudent?.class_name || "Class"} •{" "}
                  {isRtl
                    ? `سیکشن ${currentStudent?.section || "A"}`
                    : `Section ${currentStudent?.section || "A"}`}{" "}
                  •{" "}
                  <span className="font-medium text-slate-600 tabular-nums">
                    {isRtl
                      ? `ہفتہ وار ${classTimetable.length} پیریڈز`
                      : `${classTimetable.length} weekly periods`}
                  </span>
                </p>
              </div>

              {currentWeekday && selectedDayFilter !== currentWeekday && (
                <button
                  type="button"
                  onClick={() => setSelectedDayFilter(currentWeekday)}
                  className="self-start sm:self-auto px-3.5 py-2 min-h-[44px] sm:min-h-[36px] rounded-xl bg-emerald-50 text-[#064E3B] hover:bg-emerald-100 border border-emerald-200/80 text-xs font-semibold transition-colors cursor-pointer"
                >
                  {isRtl ? "آج کا شیڈول دیکھیں" : "Jump to Today"}
                </button>
              )}
            </div>

            {/* 2. Focused Day Switcher Bar (Mon–Sat + Optional All Toggle) */}
            <div className="bg-white p-2 rounded-2xl border border-slate-200/80 shadow-2xs">
              <div className="flex items-center gap-1.5 overflow-x-auto whitespace-nowrap scrollbar-none">
                {(["MON", "TUE", "WED", "THU", "FRI", "SAT"] as const).map((d) => {
                  const active = selectedDayFilter === d;
                  const isTodayPill = currentWeekday === d;
                  const labels: Record<DayOfWeek, string> = {
                    MON: isRtl ? "پیر" : "Mon",
                    TUE: isRtl ? "منگل" : "Tue",
                    WED: isRtl ? "بدھ" : "Wed",
                    THU: isRtl ? "جمعرات" : "Thu",
                    FRI: isRtl ? "جمعہ" : "Fri",
                    SAT: isRtl ? "ہفتہ" : "Sat",
                  };
                  return (
                    <button
                      key={d}
                      type="button"
                      onClick={() => setSelectedDayFilter(d)}
                      aria-current={isTodayPill ? "date" : undefined}
                      className={`px-3.5 sm:px-4 py-2 min-h-[44px] rounded-xl text-xs whitespace-nowrap transition-colors flex-shrink-0 inline-flex items-center justify-center gap-1.5 cursor-pointer ${
                        active
                          ? "bg-[#064E3B] text-white font-bold shadow-2xs"
                          : isTodayPill
                          ? "bg-emerald-50 text-[#064E3B] border border-emerald-200/80 hover:bg-emerald-100/80 font-bold"
                          : "bg-transparent text-slate-600 hover:bg-slate-100 hover:text-slate-900 font-semibold"
                      }`}
                    >
                      {isTodayPill && (
                        <span
                          className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${
                            active ? "bg-[#10B981]" : "bg-[#064E3B]"
                          }`}
                          aria-hidden="true"
                        />
                      )}
                      <span>{labels[d]}</span>
                    </button>
                  );
                })}

                <span className="w-px h-6 bg-slate-200/80 mx-0.5 flex-shrink-0" aria-hidden="true" />

                <button
                  type="button"
                  onClick={() => setSelectedDayFilter("ALL")}
                  className={`px-3.5 sm:px-4 py-2 min-h-[44px] rounded-xl text-xs whitespace-nowrap transition-colors flex-shrink-0 inline-flex items-center justify-center cursor-pointer ${
                    selectedDayFilter === "ALL"
                      ? "bg-[#064E3B] text-white font-bold shadow-2xs"
                      : "bg-transparent text-slate-600 hover:bg-slate-100 hover:text-slate-900 font-semibold"
                  }`}
                >
                  {isRtl ? "پورا ہفتہ" : t.all || "All"}
                </button>
              </div>
            </div>

            {/* 3. Minimalist Schedule Timeline */}
            {(() => {
              const dayLabels: Record<DayOfWeek, { en: string; ur: string }> = {
                MON: { en: "Monday", ur: "پیر" },
                TUE: { en: "Tuesday", ur: "منگل" },
                WED: { en: "Wednesday", ur: "بدھ" },
                THU: { en: "Thursday", ur: "جمعرات" },
                FRI: { en: "Friday", ur: "جمعہ" },
                SAT: { en: "Saturday", ur: "ہفتہ" },
              };

              const daysToDisplay =
                selectedDayFilter === "ALL" ? DAYS_ORDER : [selectedDayFilter];

              const hasAnySlots = daysToDisplay.some((d) => timetableByDay[d].slotsCount > 0);

              if (!hasAnySlots) {
                return (
                  <div className="p-10 rounded-2xl bg-white border border-slate-200/80 text-center space-y-2.5 shadow-2xs">
                    <div className="w-11 h-11 rounded-2xl bg-emerald-50 border border-emerald-100 text-[#064E3B] mx-auto flex items-center justify-center">
                      <Clock className="w-5 h-5" />
                    </div>
                    <p className="text-sm font-bold text-slate-800">
                      {selectedDayFilter === "ALL"
                        ? t.noClassesForClass || "No periods scheduled for this class yet."
                        : t.noClassesToday || "No classes scheduled for this day."}
                    </p>
                    {selectedDayFilter !== "ALL" && classTimetable.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setSelectedDayFilter("ALL")}
                        className="inline-flex items-center justify-center px-4 py-2 min-h-[44px] rounded-xl bg-[#064E3B] hover:bg-[#053E2F] text-white text-xs font-semibold cursor-pointer"
                      >
                        {isRtl ? "پورا ہفتہ دیکھیں" : "View Full Week"}
                      </button>
                    )}
                  </div>
                );
              }

              return (
                <div className="space-y-4">
                  {daysToDisplay.map((day) => {
                    const daySchedule = timetableByDay[day];
                    if (selectedDayFilter === "ALL" && daySchedule.slotsCount === 0) return null;

                    const isTodayCard = currentWeekday === day;

                    return (
                      <div
                        key={day}
                        className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs overflow-hidden"
                      >
                        {/* Calm Day Header */}
                        <div className="px-4 sm:px-5 py-3 bg-[#F8FAFC] border-b border-slate-200/70 flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2 min-w-0">
                            <span className="font-bold text-sm text-slate-900">
                              {isRtl ? dayLabels[day].ur : dayLabels[day].en}
                            </span>
                            {isTodayCard && (
                              <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-[#064E3B] border border-emerald-200/80 text-[10px] font-bold">
                                {isRtl ? "آج" : "Today"}
                              </span>
                            )}
                          </div>
                          <span className="text-xs font-medium text-slate-500 tabular-nums whitespace-nowrap">
                            {daySchedule.slotsCount}{" "}
                            {daySchedule.slotsCount === 1
                              ? isRtl
                                ? "پیریڈ"
                                : "Period"
                              : isRtl
                              ? "پیریڈز"
                              : "Periods"}
                          </span>
                        </div>

                        {/* Minimalist Period & Break Rows */}
                        <div className="divide-y divide-slate-100">
                          {daySchedule.slotsCount === 0 ? (
                            <div className="px-4 sm:px-5 py-4 text-xs text-slate-400">
                              {t.noClassesToday || "No classes scheduled."}
                            </div>
                          ) : (
                            daySchedule.timeline.map((entry, idx) => {
                              if (entry.kind === "BREAK") {
                                const isAssembly = entry.period.type === "ASSEMBLY";
                                const stripLabel = isRtl
                                  ? entry.period.label_ur || (isAssembly ? "اسمبلی" : "وقفہ / ریسس")
                                  : entry.period.label || (isAssembly ? "Assembly" : "Break / Recess");

                                return (
                                  <div
                                    key={`${day}-${entry.period.id}`}
                                    className="px-4 sm:px-5 py-2 bg-[#F8FAFC]/80 flex items-center justify-between gap-3 text-xs"
                                  >
                                    <div className="flex items-center gap-2 min-w-0">
                                      <span
                                        className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${
                                          isAssembly ? "bg-[#10B981]" : "bg-amber-400"
                                        }`}
                                        aria-hidden="true"
                                      />
                                      <span className="font-semibold text-slate-600 truncate">
                                        {stripLabel}
                                      </span>
                                    </div>
                                    <span
                                      dir="ltr"
                                      className="text-xs font-medium text-slate-400 whitespace-nowrap flex-shrink-0 tabular-nums"
                                    >
                                      {formatTime12h(entry.period.start_time)} – {formatTime12h(entry.period.end_time)}
                                    </span>
                                  </div>
                                );
                              }

                              const { slot } = entry;
                              const matchedPeriod = resolvePeriodForSlot(schoolPeriods, slot);
                              const lectureNum =
                                daySchedule.timeline
                                  .slice(0, idx + 1)
                                  .filter((item) => item.kind === "LECTURE").length;
                              const rawPeriodLabel = isRtl
                                ? matchedPeriod?.label_ur || slot.period_label || matchedPeriod?.label
                                : slot.period_label || matchedPeriod?.label;
                              const periodTag =
                                rawPeriodLabel || (isRtl ? `پیریڈ ${lectureNum}` : `Period ${lectureNum}`);
                              const teacherDisplayName =
                                (slot.teacher_name || "").replace(/\s*\(.*?\)\s*/g, "").trim() ||
                                (isRtl ? "مقررہ استاد" : "Assigned Teacher");

                              return (
                                <div
                                  key={slot.id}
                                  className="px-4 sm:px-5 py-3.5 sm:py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 sm:gap-5 hover:bg-[#F8FAFC]/70 transition-colors"
                                >
                                  {/* Period & Time (Clean typographic pair, zero heavy pill box) */}
                                  <div className="flex items-center gap-2.5 sm:w-56 flex-shrink-0">
                                    <span className="text-[11px] font-bold text-[#064E3B] bg-emerald-50/80 px-2 py-0.5 rounded-md whitespace-nowrap tabular-nums">
                                      {periodTag}
                                    </span>
                                    <span
                                      dir="ltr"
                                      className="text-xs font-medium text-slate-500 whitespace-nowrap tabular-nums"
                                    >
                                      {formatTime12h(slot.start_time)} – {formatTime12h(slot.end_time)}
                                    </span>
                                  </div>

                                  {/* Subject & Subtle Teacher Link */}
                                  <div className="flex items-center justify-between gap-3 flex-1 min-w-0">
                                    <span className="font-bold text-slate-900 text-sm sm:text-[15px] tracking-tight truncate">
                                      {slot.subject}
                                    </span>

                                    <button
                                      type="button"
                                      onClick={() => openTeacherProfile(slot.teacher_id, slot.teacher_name)}
                                      className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 hover:text-[#064E3B] hover:underline underline-offset-2 transition-colors cursor-pointer whitespace-nowrap flex-shrink-0 min-h-[36px] sm:min-h-0"
                                      title={isRtl ? "استاد کا پروفائل دیکھیں" : "View Teacher Profile"}
                                    >
                                      <span>{teacherDisplayName}</span>
                                      <ChevronRight className="w-3.5 h-3.5 text-slate-400 rtl:rotate-180 flex-shrink-0" />
                                    </button>
                                  </div>
                                </div>
                              );
                            })
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              );
            })()}
          </div>
        )}

        {/* ========================================================================= */}
        {/* TAB: PERSONAL SETTINGS & ACCOUNT SECURITY */}
        {/* ========================================================================= */}
        {activeTab === "settings" && (
          <UserSettingsTab
            currentUser={currentUser}
            onUserUpdate={(updated) => {
              setCurrentUser(updated);
              if (updated.avatar_url) {
                setCurrentStudent((prev) => (prev ? { ...prev, avatar_url: updated.avatar_url } : prev));
              }
            }}
          />
        )}
      </div>

      {/* ========================================================================= */}
      {/* MODAL: PRINTABLE FEE RECEIPT / CHALLAN */}
      {/* ========================================================================= */}
      {selectedFeeForReceipt && (
        <FeeReceiptModal
          record={selectedFeeForReceipt}
          school={schoolData}
          onClose={() => setSelectedFeeForReceipt(null)}
          isRtl={isRtl}
        />
      )}

      {/* ========================================================================= */}
      {/* MODAL: SUBMIT FEE PAYMENT FOR PRINCIPAL VERIFICATION */}
      {/* ========================================================================= */}
      {paymentModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4">
          <div className="w-full max-w-md max-h-[85vh] overflow-y-auto m-2 p-5 sm:p-6 bg-white rounded-2xl border border-slate-200 shadow-xl space-y-4 animate-scaleUp">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="font-bold text-slate-900 text-base">
                  {isRtl ? "فیس ادائیگی کی تصدیق جمع کروائیں" : "Submit Fee Payment for Approval"}
                </h3>
                <p className="text-[11px] text-slate-500">
                  {isRtl
                    ? "پرنسپل کی جانچ اور منظوری کے بعد فیس ادا شدہ قرار دی جائے گی۔"
                    : "Your voucher updates to PAID after the Principal verifies payment."}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPaymentModal(null)}
                className="w-11 h-11 min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl text-slate-400 hover:text-slate-600 hover:bg-slate-100 text-base font-semibold cursor-pointer"
                aria-label="Close"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleCompletePayment} className="space-y-4 text-xs">
              {paymentModalError && (
                <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 font-semibold text-xs">
                  {paymentModalError}
                </div>
              )}

              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                <div className="flex items-center justify-between">
                  <span className="text-slate-500 font-medium">Month</span>
                  <span className="font-bold text-slate-900">{paymentModal.record.month} {paymentModal.record.year}</span>
                </div>
                <div className="flex items-center justify-between pt-1 border-t border-slate-200">
                  <span className="text-slate-700 font-bold">Total Amount Due</span>
                  <span className="text-emerald-700 font-extrabold text-sm">
                    PKR {(paymentModal.record.amount || 4500).toLocaleString()}
                  </span>
                </div>
              </div>

              {/* Payment Method Selector */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Payment Method (Optional)
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  <button
                    type="button"
                    onClick={() => setPaymentModal({ ...paymentModal, method: "JAZZCASH" })}
                    className={`p-2 min-h-[44px] rounded-xl border text-center font-bold text-[11px] transition-all flex flex-col items-center justify-center gap-1 cursor-pointer ${
                      paymentModal.method === "JAZZCASH"
                        ? "bg-rose-50 border-rose-500 text-rose-700 shadow-2xs"
                        : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50"
                    }`}
                  >
                    <Wallet className="w-4 h-4 text-rose-600 flex-shrink-0" />
                    <span>JazzCash</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setPaymentModal({ ...paymentModal, method: "EASYPAISA" })}
                    className={`p-2 min-h-[44px] rounded-xl border text-center font-bold text-[11px] transition-all flex flex-col items-center justify-center gap-1 cursor-pointer ${
                      paymentModal.method === "EASYPAISA"
                        ? "bg-emerald-50 border-emerald-500 text-emerald-700 shadow-2xs"
                        : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50"
                    }`}
                  >
                    <Wallet className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                    <span>Easypaisa</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setPaymentModal({ ...paymentModal, method: "BANK_TRANSFER" })}
                    className={`p-2 min-h-[44px] rounded-xl border text-center font-bold text-[11px] transition-all flex flex-col items-center justify-center gap-1 cursor-pointer ${
                      paymentModal.method === "BANK_TRANSFER"
                        ? "bg-blue-50 border-blue-500 text-blue-700 shadow-2xs"
                        : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50"
                    }`}
                  >
                    <Landmark className="w-4 h-4 text-blue-600 flex-shrink-0" />
                    <span>Bank</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setPaymentModal({ ...paymentModal, method: "CASH" })}
                    className={`p-2 min-h-[44px] rounded-xl border text-center font-bold text-[11px] transition-all flex flex-col items-center justify-center gap-1 cursor-pointer ${
                      paymentModal.method === "CASH"
                        ? "bg-amber-50 border-amber-500 text-amber-800 shadow-2xs"
                        : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50"
                    }`}
                  >
                    <CreditCard className="w-4 h-4 text-amber-600 flex-shrink-0" />
                    <span>Cash Counter</span>
                  </button>
                </div>
              </div>

              {/* Dynamic School Payment Instructions Scoped to School & Selected Method */}
              {paymentModal.method !== "CASH" ? (
                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2 text-xs">
                  <div className="flex items-center justify-between text-[11px] font-bold uppercase text-slate-400">
                    <span>Transfer Fee To Official Account</span>
                    <span className="text-emerald-700 font-semibold">School Desk</span>
                  </div>

                  {paymentModal.method === "JAZZCASH" && (() => {
                    const jazzNumber = schoolData?.jazzcash_number || schoolData?.phone || "";
                    return (
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between">
                          <span className="text-slate-500">Service:</span>
                          <strong className="text-slate-900 font-bold">JazzCash Mobile Wallet</strong>
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="text-slate-500">Account Title:</span>
                          <strong className="text-slate-900">{schoolData?.jazzcash_title || schoolData?.name || "School Official"}</strong>
                        </div>
                        <div className="flex items-center justify-between pt-1 border-t border-slate-200 gap-2">
                          <div className="min-w-0">
                            <span className="text-slate-500 text-[11px] block">Mobile / Till Number:</span>
                            <strong className="text-slate-900 font-mono text-sm tracking-wider break-all">
                              {jazzNumber || "Contact school counter"}
                            </strong>
                          </div>
                          {jazzNumber && (
                            <button
                              type="button"
                              onClick={() => handleCopy(jazzNumber, "jazzcash")}
                              className="px-3 py-2 min-h-[44px] rounded-xl border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 font-semibold text-xs shadow-2xs flex items-center gap-1 transition-all flex-shrink-0 cursor-pointer"
                            >
                              {copiedText === "jazzcash" ? (
                                <>
                                  <Check className="w-3.5 h-3.5 text-emerald-600" />
                                  <span className="text-emerald-700">Copied!</span>
                                </>
                              ) : (
                                <>
                                  <Copy className="w-3.5 h-3.5 text-slate-500" />
                                  <span>Copy</span>
                                </>
                              )}
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })()}

                  {paymentModal.method === "EASYPAISA" && (() => {
                    const easypaisaNumber = schoolData?.easypaisa_number || schoolData?.phone || "";
                    return (
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between">
                          <span className="text-slate-500">Service:</span>
                          <strong className="text-slate-900 font-bold">Easypaisa Mobile Wallet</strong>
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="text-slate-500">Account Title:</span>
                          <strong className="text-slate-900">{schoolData?.easypaisa_title || schoolData?.name || "School Official"}</strong>
                        </div>
                        <div className="flex items-center justify-between pt-1 border-t border-slate-200 gap-2">
                          <div className="min-w-0">
                            <span className="text-slate-500 text-[11px] block">Mobile / Till Number:</span>
                            <strong className="text-slate-900 font-mono text-sm tracking-wider break-all">
                              {easypaisaNumber || "Contact school counter"}
                            </strong>
                          </div>
                          {easypaisaNumber && (
                            <button
                              type="button"
                              onClick={() => handleCopy(easypaisaNumber, "easypaisa")}
                              className="px-3 py-2 min-h-[44px] rounded-xl border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 font-semibold text-xs shadow-2xs flex items-center gap-1 transition-all flex-shrink-0 cursor-pointer"
                            >
                              {copiedText === "easypaisa" ? (
                                <>
                                  <Check className="w-3.5 h-3.5 text-emerald-600" />
                                  <span className="text-emerald-700">Copied!</span>
                                </>
                              ) : (
                                <>
                                  <Copy className="w-3.5 h-3.5 text-slate-500" />
                                  <span>Copy</span>
                                </>
                              )}
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })()}

                  {paymentModal.method === "BANK_TRANSFER" && (() => {
                    const bankAcc = schoolData?.bank_account_number || "";
                    return (
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between">
                          <span className="text-slate-500">Bank Name:</span>
                          <strong className="text-slate-900 font-bold">{schoolData?.bank_name || "School Designated Bank"}</strong>
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="text-slate-500">Account Title:</span>
                          <strong className="text-slate-900">{schoolData?.bank_account_title || schoolData?.name || "School System"}</strong>
                        </div>
                        <div className="flex items-center justify-between pt-1 border-t border-slate-200 gap-2">
                          <div className="min-w-0">
                            <span className="text-slate-500 text-[11px] block">Account / IBAN:</span>
                            <strong className="text-slate-900 font-mono text-xs tracking-wider break-all">
                              {bankAcc || "Contact school counter for IBAN"}
                            </strong>
                          </div>
                          {bankAcc && (
                            <button
                              type="button"
                              onClick={() => handleCopy(bankAcc, "bank")}
                              className="px-3 py-2 min-h-[44px] rounded-xl border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 font-semibold text-xs shadow-2xs flex items-center gap-1 transition-all ms-2 flex-shrink-0 cursor-pointer"
                            >
                              {copiedText === "bank" ? (
                                <>
                                  <Check className="w-3.5 h-3.5 text-emerald-600" />
                                  <span className="text-emerald-700">Copied!</span>
                                </>
                              ) : (
                                <>
                                  <Copy className="w-3.5 h-3.5 text-slate-500" />
                                  <span>Copy</span>
                                </>
                              )}
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })()}
                </div>
              ) : (
                <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs">
                  Paid by cash at the school fee counter? Add receipt/slip number below (optional) so the Principal can confirm.
                </div>
              )}

              {/* Optional Transaction / Receipt Reference */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Transaction / Receipt Reference (Optional)
                </label>
                <input
                  type="text"
                  placeholder="e.g. JC-992011 or Counter Slip #42"
                  value={paymentModal.txnId}
                  onChange={(e) => setPaymentModal({ ...paymentModal, txnId: e.target.value })}
                  className="w-full px-3.5 py-2.5 min-h-[44px] text-xs rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500 font-mono"
                />
              </div>

              {/* Optional Note */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Note for Principal / Accounts (Optional)
                </label>
                <textarea
                  rows={2}
                  placeholder="e.g. Sent from father's JazzCash account at 2:15 PM"
                  value={paymentModal.note}
                  onChange={(e) => setPaymentModal({ ...paymentModal, note: e.target.value })}
                  className="w-full px-3.5 py-2 text-xs rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500 resize-none"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setPaymentModal(null)}
                  className="px-4 py-2.5 min-h-[44px] rounded-xl border border-slate-200 text-slate-600 font-semibold hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 min-h-[44px] rounded-xl bg-[#0B3B2E] hover:bg-[#082C22] text-white font-bold shadow-sm cursor-pointer"
                >
                  {isRtl ? "تصدیق کے لیے جمع کروائیں" : "Submit for Principal Verification"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Leave / Absence Note Modal */}
      {showLeaveModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4">
          <div className="w-full max-w-md max-h-[90vh] overflow-y-auto bg-white rounded-3xl border border-slate-200 shadow-2xl p-5 sm:p-6 space-y-4 animate-scaleUp">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-800 flex items-center justify-center font-bold">
                  <Send className="w-4 h-4 text-emerald-700" />
                </div>
                <div>
                  <h3 className="font-extrabold text-slate-900 text-base">
                    {isRtl ? "استاد کو رخصت کی اطلاع بھیجیں" : "Inform Teacher / Send Leave Note"}
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    {currentStudent?.name} • Roll #{currentStudent?.roll_no}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowLeaveModal(false)}
                className="w-11 h-11 min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl text-slate-400 hover:text-slate-600 hover:bg-slate-100 text-sm font-semibold transition-colors cursor-pointer"
                aria-label="Close"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSendLeaveNote} className="space-y-4 text-xs">
              {/* Date Selection */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5 flex items-center justify-between gap-2">
                  <span>{isRtl ? "رخصت کی تاریخ *" : "Absence / Leave Date *"}</span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setLeaveDate(getTodayDateStr())}
                      className={`px-3 py-1.5 min-h-[36px] rounded-lg text-[11px] font-bold border transition-colors cursor-pointer ${
                        leaveDate === getTodayDateStr()
                          ? "bg-emerald-800 text-white border-emerald-800"
                          : "bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100"
                      }`}
                    >
                      {isRtl ? "آج" : "Today"}
                    </button>
                    <button
                      type="button"
                      onClick={() => setLeaveDate(getPastDateStr(-1))}
                      className={`px-3 py-1.5 min-h-[36px] rounded-lg text-[11px] font-bold border transition-colors cursor-pointer ${
                        leaveDate === getPastDateStr(-1)
                          ? "bg-emerald-800 text-white border-emerald-800"
                          : "bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100"
                      }`}
                    >
                      {isRtl ? "کل" : "Tomorrow"}
                    </button>
                  </div>
                </label>
                <input
                  type="date"
                  required
                  value={leaveDate}
                  onChange={(e) => setLeaveDate(e.target.value)}
                  className="w-full px-3.5 py-2.5 min-h-[44px] text-xs rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500 bg-white font-medium cursor-pointer"
                />
              </div>

              {/* Reason Pills */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  {isRtl ? "رخصت کی وجہ *" : "Reason for Leave *"}
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {[
                    { id: "Sick / Medical", labelEn: "Sick / Medical", labelUr: "طبی عذر / بیماری", icon: "🩺" },
                    { id: "Family Emergency", labelEn: "Family Emergency", labelUr: "خاندانی مجبوری", icon: "🚨" },
                    { id: "Urgent Work", labelEn: "Urgent Work", labelUr: "ضروری گھریلو کام", icon: "📌" },
                    { id: "Other", labelEn: "Other Reason", labelUr: "دیگر عذر", icon: "📝" },
                  ].map((r) => {
                    const isSelected = leaveReason === r.id;
                    return (
                      <button
                        key={r.id}
                        type="button"
                        onClick={() => setLeaveReason(r.id as any)}
                        className={`p-2.5 min-h-[44px] rounded-xl text-start flex items-center gap-2 border font-semibold text-xs transition-all cursor-pointer ${
                          isSelected
                            ? "bg-emerald-50 border-emerald-500 text-emerald-900 shadow-2xs"
                            : "bg-slate-50/60 border-slate-200 text-slate-700 hover:bg-slate-100"
                        }`}
                      >
                        <span className="text-sm">{r.icon}</span>
                        <span className="truncate">{isRtl ? r.labelUr : r.labelEn}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Note / Details */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  {isRtl ? "مختصر وضاحت (اختیاری)" : "Brief Details / Doctor Note (Optional)"}
                </label>
                <textarea
                  rows={3}
                  value={leaveNote}
                  onChange={(e) => setLeaveNote(e.target.value)}
                  placeholder={
                    isRtl
                      ? "مثال کے طور پر: تیز بخار ہے، ڈاکٹر نے ایک دن آرام کا مشورہ دیا ہے..."
                      : "e.g., Doctor advised 1-day rest due to flu. Will attend school tomorrow..."
                  }
                  className="w-full px-3.5 py-2.5 text-xs rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500 font-sans"
                />
              </div>

              {/* Info Callout */}
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-[11px] text-slate-600 flex items-start gap-2">
                <span className="text-emerald-600 font-bold text-xs mt-0.5">ℹ</span>
                <span>
                  {isRtl
                    ? "یہ نوٹ براہ راست کلاس ٹیچر کے چیٹ تھریڈ میں بھیج دیا جائے گا اور استاد کو الرٹ موصول ہوگا۔"
                    : "This will post directly into the class Teacher Chat thread and notify the teacher instantly."}
                </span>
              </div>

              {/* Actions */}
              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowLeaveModal(false)}
                  className="px-4 py-2.5 min-h-[44px] rounded-xl border border-slate-200 text-slate-600 font-semibold hover:bg-slate-50 transition-colors cursor-pointer"
                >
                  {isRtl ? "منسوخ کریں" : "Cancel"}
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 min-h-[44px] rounded-xl bg-[#0B3B2E] hover:bg-[#082C22] text-white font-bold shadow-2xs transition-all flex items-center gap-1.5 cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5 text-emerald-300" />
                  <span>{isRtl ? "نوٹ ارسال کریں" : "Send Leave Note"}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {/* Teacher Profile Modal (Read-Only for Student / Parent) */}
      <StaffProfileModal
        staff={selectedTeacherForProfile}
        onClose={() => setSelectedTeacherForProfile(null)}
        schoolData={schoolData}
        classesList={classesDirectory}
        isRtl={isRtl}
        canManageStatus={false}
      />
    </DashboardShell>
  );
}
