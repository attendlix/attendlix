"use client";

import React, { useState, useEffect, useMemo, useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  GraduationCap,
  Building2,
  Users,
  BookOpen,
  CreditCard,
  Plus,
  Send,
  MessageSquare,
  Copy,
  Check,
  Share2,
  ExternalLink,
  LogOut,
  Bell,
  Search,
  Filter,
  CheckCircle2,
  UserPlus,
  Sparkles,
  Shield,
  Layers,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  TrendingUp,
  Receipt,
  Phone,
  CheckCircle,
  Clock,
  ArrowRight,
  DollarSign,
  AlertTriangle,
  Trash2,
  Edit3,
  Calendar,
  CalendarCheck,
  UserCheck,
  UserX,
  Menu,
  X,
  Landmark,
  Wallet,
  Percent,
  MapPin,
  Sliders,
  Settings,
  AlertCircle,
  Save,
  ShieldCheck,
  Mail,
  FileText,
  Eye,
  Activity,
  ArrowUpRight,
  CheckSquare,
  Square,
  Printer,
  ArrowUp,
  ArrowDown,
  Coffee,
  ListOrdered,
  ArrowRightLeft,
  BarChart3,
} from "lucide-react";
import {
  getCurrentUser,
  getSchool,
  updateSchoolProfile,
  getOverviewStats,
  getClasses,
  addClass,
  updateClass,
  deleteClass,
  getStaff,
  addStaff,
  getStudents,
  addStudent,
  updateStudentDetails,
  transferStudentToClass,
  getAnnouncements,
  addAnnouncement,
  getFeeRecords,
  getPendingFeeVerifications,
  approveFeeVerification,
  rejectFeeVerification,
  updateFeeStatus,
  adjustFeeRecordAmount,
  updateFeeRecordAmount,
  getFeeSummary,
  getClassTimetable,
  getTimetables,
  getSchoolPeriods,
  saveSchoolPeriods,
  autoGenerateSchoolPeriods,
  getSchoolSubjects,
  addSchoolSubject,
  updateSchoolSubject,
  deleteSchoolSubject,
  getSubjectUsageCount,
  COMMON_SUBJECT_PRESETS,
  resolvePeriodForSlot,
  checkClassPeriodClash,
  checkTeacherClash,
  saveTimetableSlot,
  deleteTimetableSlot,
  formatTime12h,
  parseTimeTo24h,
  timeToMinutes,
  getStaffAttendance,
  getStaffAttendanceStats,
  getSchoolStaffAttendanceRecords,
  saveStaffAttendanceRecord,
  getStaffMonthlyAttendanceSummary,
  updateStaffStatus,
  deleteStaffMember,
  updateStudentStatus,
  bulkUpdateStudentStatus,
  deleteStudent,
  deleteAnnouncement,
  getDailyAttendance,
  getSchoolAttendanceRecords,
  bulkPromoteStudents,
  generateMonthlyFeeVouchers,
  hydrateSchoolFromSupabase,
  getTodayDateStr,
  formatCurrentTime,
  DAYS_ORDER,
  logout,
} from "@/lib/store";
import {
  User,
  AccountStatus,
  School,
  SchoolClass,
  Student,
  Announcement,
  AnnouncementAudience,
  AnnouncementPriority,
  FeeRecord,
  FeeStatus,
  PaymentMethod,
  TimetableSlot,
  DayOfWeek,
  SchoolPeriod,
  SchoolPeriodType,
  SchoolSubject,
  StaffAttendanceRecord,
  StaffAttendanceStatus,
  AttendanceRecord,
} from "@/lib/types";
import { LanguageToggle, useLanguage } from "@/context/LanguageContext";
import { useNotifications } from "@/context/NotificationContext";
import DashboardShell from "@/components/DashboardShell";
import UserSettingsTab from "@/components/UserSettingsTab";
import StudentProfileModal from "@/components/StudentProfileModal";
import StaffProfileModal from "@/components/StaffProfileModal";
import FeeReceiptModal from "@/components/FeeReceiptModal";
import PaginationControls from "@/components/PaginationControls";
import ConfirmActionModal from "@/components/ConfirmActionModal";
import {
  getFeeReminderWhatsAppUrl,
  getAnnouncementWhatsAppUrl,
  getCredentialsNoticeWhatsAppUrl,
  normalizePakistaniPhone,
} from "@/lib/whatsapp";

export default function PrincipalDashboard() {
  const router = useRouter();
  const { t, isRtl } = useLanguage();
  const { notify } = useNotifications();

  // Active Tab state
  const [activeTab, setActiveTab] = useState<
    "overview" | "classes" | "staff" | "students" | "fees" | "announcements" | "timetable" | "staff-attendance" | "profile" | "settings"
  >("overview");

  // Staff Attendance Module State
  const [staffAttendanceDate, setStaffAttendanceDate] = useState<string>(() => getTodayDateStr());
  const [staffAttendanceList, setStaffAttendanceList] = useState<StaffAttendanceRecord[]>([]);
  const [staffAttendanceStats, setStaffAttendanceStats] = useState<{
    totalStaff: number;
    present: number;
    late: number;
    absent: number;
    onLeave: number;
  }>({ totalStaff: 0, present: 0, late: 0, absent: 0, onLeave: 0 });
  const [staffStatusFilter, setStaffStatusFilter] = useState<"ALL" | "PRESENT" | "LATE" | "ABSENT" | "ON_LEAVE">("ALL");
  const [staffSearchQuery, setStaffSearchQuery] = useState<string>("");
  const [staffRoleFilter, setStaffRoleFilter] = useState<"ALL" | "TEACHER" | "ACCOUNTANT">("ALL");
  const [editingStaffRecord, setEditingStaffRecord] = useState<StaffAttendanceRecord | null>(null);
  const [showStaffAttendanceModal, setShowStaffAttendanceModal] = useState<boolean>(false);
  const [staffAttendanceNotice, setStaffAttendanceNotice] = useState<string | null>(null);

  // User and Core Data state
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [schoolData, setSchoolData] = useState<any>(null);
  const [stats, setStats] = useState<any>(null);
  const [classesList, setClassesList] = useState<SchoolClass[]>([]);
  const [staffList, setStaffList] = useState<User[]>([]);
  const [selectedStaffForProfile, setSelectedStaffForProfile] = useState<User | null>(null);
  const [studentsList, setStudentsList] = useState<Student[]>([]);
  const [selectedStudentForProfile, setSelectedStudentForProfile] = useState<Student | null>(null);
  const [announcementsList, setAnnouncementsList] = useState<Announcement[]>([]);

  // Timetable & School Periods State
  const [schoolPeriods, setSchoolPeriods] = useState<SchoolPeriod[]>([]);
  const [draftPeriods, setDraftPeriods] = useState<SchoolPeriod[]>([]);
  const [periodsDirty, setPeriodsDirty] = useState<boolean>(false);

  // School Subjects Directory State
  const [schoolSubjects, setSchoolSubjects] = useState<SchoolSubject[]>([]);
  const [subjectFormData, setSubjectFormData] = useState<{
    id?: string;
    name: string;
    code: string;
    grade_scope: string;
  }>({ name: "", code: "", grade_scope: "" });
  const [subjectFormError, setSubjectFormError] = useState<string | null>(null);
  const [showAutoGenPanel, setShowAutoGenPanel] = useState<boolean>(false);
  const [autoGenConfig, setAutoGenConfig] = useState({
    startTime: "07:45",
    periodCount: 6,
    lectureMinutes: 45,
    includeAssembly: true,
    assemblyMinutes: 15,
    breakAfterPeriod: 3,
    breakMinutes: 30,
  });
  const [newPeriodSlot, setNewPeriodSlot] = useState<{
    label: string;
    type: SchoolPeriodType;
    start_time: string;
    end_time: string;
  }>({
    label: "",
    type: "TEACHING",
    start_time: "13:00",
    end_time: "13:45",
  });

  const [selectedTimetableClass, setSelectedTimetableClass] = useState<string>("");
  const [timetableSlots, setTimetableSlots] = useState<TimetableSlot[]>([]);
  const [showPeriodModal, setShowPeriodModal] = useState<boolean>(false);
  const [editingPeriod, setEditingPeriod] = useState<TimetableSlot | null>(null);
  const [principalTimetableDay, setPrincipalTimetableDay] = useState<DayOfWeek>("MON");
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [periodFormData, setPeriodFormData] = useState<{
    day_of_week: DayOfWeek;
    period_id: string;
    period_label: string;
    start_time: string;
    end_time: string;
    subject: string;
    teacher_id: string;
  }>({
    day_of_week: "MON",
    period_id: "",
    period_label: "",
    start_time: "08:00",
    end_time: "08:45",
    subject: "Mathematics",
    teacher_id: "",
  });
  const [clashWarning, setClashWarning] = useState<string | null>(null);

  // Fee Tab State (defaults dynamically to current calendar month & year)
  const [feeMonth, setFeeMonth] = useState<string>(() =>
    new Date().toLocaleDateString("en-US", { month: "long" })
  );
  const [feeYear, setFeeYear] = useState<number>(() => new Date().getFullYear());
  const [feeClassFilter, setFeeClassFilter] = useState<string>("ALL");
  const [feeStatusFilter, setFeeStatusFilter] = useState<"ALL" | "PAID" | "UNPAID" | "PENDING_VERIFICATION" | "REJECTED">("ALL");
  const [feeSearchQuery, setFeeSearchQuery] = useState<string>("");
  const [feeRecordsList, setFeeRecordsList] = useState<FeeRecord[]>([]);
  const [overviewMonthFees, setOverviewMonthFees] = useState<FeeRecord[]>([]);
  const [pendingVerificationsList, setPendingVerificationsList] = useState<FeeRecord[]>([]);
  const [rejectFeeModal, setRejectFeeModal] = useState<{ record: FeeRecord; reason: string } | null>(null);
  const [feeSummary, setFeeSummary] = useState<any>(null);

  // Interactive Overview Dashboard State
  const [schoolAttendanceRecords, setSchoolAttendanceRecords] = useState<AttendanceRecord[]>([]);
  const [schoolStaffAttHistory, setSchoolStaffAttHistory] = useState<StaffAttendanceRecord[]>([]);
  const [schoolTimetableSlots, setSchoolTimetableSlots] = useState<TimetableSlot[]>([]);
  const [chartTimeframe, setChartTimeframe] = useState<"WEEKLY" | "MONTHLY">("WEEKLY");
  const [chartClassFilter, setChartClassFilter] = useState<string>("ALL");
  const [hoveredChartIdx, setHoveredChartIdx] = useState<number | null>(null);
  const [selectedOverviewDate, setSelectedOverviewDate] = useState<string>(() => getTodayDateStr());
  const [calendarWeekOffset, setCalendarWeekOffset] = useState<number>(0);
  const [noticeFilter, setNoticeFilter] = useState<"ALL" | "URGENT">("ALL");

  // Directory Search, Filter & Monthly Summary States
  const PAGE_SIZE = 10;
  const nowDate = new Date();
  const [classSearchQuery, setClassSearchQuery] = useState("");
  const [classesPage, setClassesPage] = useState(1);

  const [staffMgmtSearchQuery, setStaffMgmtSearchQuery] = useState("");
  const [staffMgmtStatusFilter, setStaffMgmtStatusFilter] = useState<"ALL" | AccountStatus>("ALL");
  const [staffSummaryMonth, setStaffSummaryMonth] = useState<number>(nowDate.getMonth());
  const [staffSummaryYear, setStaffSummaryYear] = useState<number>(nowDate.getFullYear());
  const [staffMgmtPage, setStaffMgmtPage] = useState(1);

  const [staffAttPage, setStaffAttPage] = useState(1);

  const [studentSearchQuery, setStudentSearchQuery] = useState("");
  const [studentClassFilter, setStudentClassFilter] = useState<string>("ALL");
  const [studentStatusFilter, setStudentStatusFilter] = useState<"ALL" | AccountStatus>("ALL");
  const [studentsPage, setStudentsPage] = useState(1);

  const [feesPage, setFeesPage] = useState(1);
  const [announcementsPage, setAnnouncementsPage] = useState(1);

  const [confirmDeleteModal, setConfirmDeleteModal] = useState<{
    type: "STAFF" | "STUDENT" | "ANNOUNCEMENT" | "SUBJECT" | "CLASS";
    id: string;
    title: string;
    description: string;
  } | null>(null);
  const [directoryActionNotice, setDirectoryActionNotice] = useState<string | null>(null);
  const [classActionNotice, setClassActionNotice] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  // Modals & Action States
  const [markPaidModal, setMarkPaidModal] = useState<{ record: FeeRecord; method: PaymentMethod; txnId: string } | null>(null);
  const [receiptModalRecord, setReceiptModalRecord] = useState<FeeRecord | null>(null);
  const [feeActionNotice, setFeeActionNotice] = useState<string | null>(null);
  const [timetableActionNotice, setTimetableActionNotice] = useState<string | null>(null);
  const [promoteError, setPromoteError] = useState<string | null>(null);
  const [staffFormError, setStaffFormError] = useState<string | null>(null);
  const [studentFormError, setStudentFormError] = useState<string | null>(null);

  const [showClassModal, setShowClassModal] = useState(false);
  const [addClassError, setAddClassError] = useState<string | null>(null);
  const [newClassName, setNewClassName] = useState("");
  const [newClassSection, setNewClassSection] = useState("A");
  const [newClassTeacher, setNewClassTeacher] = useState("");

  // Class Profile, Edit Class, Delete Guard & Student Roster Management States
  const [selectedClassProfileId, setSelectedClassProfileId] = useState<string | null>(null);
  const [classRosterSearchQuery, setClassRosterSearchQuery] = useState("");
  const [classRosterStatusFilter, setClassRosterStatusFilter] = useState<"ALL" | AccountStatus>("ALL");
  const [classRosterPage, setClassRosterPage] = useState(1);
  const [selectedRosterIds, setSelectedRosterIds] = useState<string[]>([]);
  const [rosterBulkTargetClassId, setRosterBulkTargetClassId] = useState("");
  const [rosterBulkStatusTarget, setRosterBulkStatusTarget] = useState<AccountStatus>("ACTIVE");
  const [editingClassModal, setEditingClassModal] = useState<{
    id: string;
    name: string;
    section: string;
    class_teacher_name: string;
  } | null>(null);
  const [editClassError, setEditClassError] = useState<string | null>(null);
  const [blockedDeleteClassModal, setBlockedDeleteClassModal] = useState<{
    classItem: SchoolClass;
    enrolledCount: number;
  } | null>(null);
  const [editingStudentModal, setEditingStudentModal] = useState<{
    id: string;
    name: string;
    roll_no: string;
    parent_whatsapp: string;
    monthly_fee: number;
    status: AccountStatus;
    status_note: string;
  } | null>(null);
  const [editStudentError, setEditStudentError] = useState<string | null>(null);
  const [transferStudentModal, setTransferStudentModal] = useState<{
    student: Student;
    targetClassId: string;
    newRollNo: string;
  } | null>(null);
  const [transferStudentError, setTransferStudentError] = useState<string | null>(null);

  const [showStaffModal, setShowStaffModal] = useState(false);
  const [staffFormData, setStaffFormData] = useState({
    name: "",
    phone: "",
    role: "TEACHER" as "TEACHER" | "ACCOUNTANT",
    email: "",
  });
  const [createdStaffCreds, setCreatedStaffCreds] = useState<{ staff: User; rawPassword: string } | null>(null);

  const [showStudentModal, setShowStudentModal] = useState(false);
  const [studentFormData, setStudentFormData] = useState({
    name: "",
    roll_no: "",
    class_id: "",
    parent_whatsapp: "",
    monthly_fee: 4500,
  });
  const [createdStudentCreds, setCreatedStudentCreds] = useState<{ student: Student; rawPassword: string } | null>(null);

  // Daily School Pulse State
  const [showUnmarkedStaffDrawer, setShowUnmarkedStaffDrawer] = useState(false);

  // Bulk Student Promotion State
  const [showPromoteModal, setShowPromoteModal] = useState(false);
  const [promoteSourceClassId, setPromoteSourceClassId] = useState("");
  const [promoteTargetClassId, setPromoteTargetClassId] = useState("");
  const [selectedStudentIdsForPromotion, setSelectedStudentIdsForPromotion] = useState<string[]>([]);
  const [updateRollNumbers, setUpdateRollNumbers] = useState(false);
  const [newRollNumbersMap, setNewRollNumbersMap] = useState<Record<string, string>>({});
  const [isPromoting, setIsPromoting] = useState(false);
  const [promotionNotice, setPromotionNotice] = useState<string | null>(null);

  // Fee Adjustment Modal State
  const [adjustFeeModal, setAdjustFeeModal] = useState<{
    record: FeeRecord;
    amount: number;
    reason?: string;
  } | null>(null);

  const [announcementForm, setAnnouncementForm] = useState<{
    title: string;
    content: string;
    audience: "ALL" | "PARENTS" | "STAFF";
    priority: "NORMAL" | "IMPORTANT" | "URGENT";
    class_name: string;
  }>({
    title: "",
    content: "",
    audience: "ALL",
    priority: "NORMAL",
    class_name: "",
  });
  const [announcementSentNotice, setAnnouncementSentNotice] = useState<string | null>(null);

  // School Profile & Settings State
  const [profileSubTab, setProfileSubTab] = useState<
    "school-info" | "timings" | "periods" | "subjects" | "policies"
  >("school-info");
  const [profileNotice, setProfileNotice] = useState<string | null>(null);
  const [profileForm, setProfileForm] = useState({
    name: "Beacon Grammar School",
    principal_name: "Dr. Muhammad Tariq",
    city: "Lahore",
    phone: "042-35889900",
    email: "principal@beacongrammar.edu.pk",
    address: "Main Boulevard, Gulberg III, Lahore, Punjab, Pakistan",
    start_time: "08:00 AM",
    end_time: "02:00 PM",
    late_cutoff: "08:15 AM",
    bank_name: "Meezan Bank",
    bank_account_title: "Beacon Grammar School Fee A/C",
    bank_account_number: "PK36MEZN0001234567890123",
    easypaisa_title: "Beacon Grammar Official",
    easypaisa_number: "0300-1234567",
    jazzcash_title: "Beacon Grammar School",
    jazzcash_number: "0321-9876543",
    late_fee_amount: 200,
    quiet_hours_start: "08:00 PM",
    quiet_hours_end: "07:00 AM",
    rules_and_policies: "1. All students must wear proper school uniform with ID badge.\n2. Gates close strictly at 08:15 AM. Late entries must be approved by Principal office.\n3. Mobile phones and electronic gadgets are strictly prohibited for students.\n4. Sick leave exceeding 2 days requires a registered medical certificate.\n5. Fee dues must be settled by the 10th of every calendar month.",
  });

  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // Load and refresh all data
  const refreshAll = () => {
    const user = getCurrentUser();
    if (!user) {
      router.push("/login");
      return;
    }
    // Enforce strict role validation on principal dashboard
    const userRole = (user.role as string)?.toUpperCase();
    if (
      userRole === "SUPER_ADMIN" ||
      userRole === "SUPERADMIN" ||
      user.identifier?.toLowerCase() === "superadmin@attendlix.com" ||
      user.email?.toLowerCase() === "superadmin@attendlix.com"
    ) {
      router.push("/dashboard/super-admin");
      return;
    }

    if (userRole === "TEACHER") {
      router.push("/dashboard/teacher");
      return;
    }

    if (
      userRole === "STUDENT_PARENT" ||
      userRole === "STUDENT" ||
      userRole === "PARENT"
    ) {
      router.push("/dashboard/student");
      return;
    }

    if (userRole !== "PRINCIPAL" && userRole !== "ACCOUNTANT") {
      router.push("/login");
      return;
    }

    setCurrentUser(user);
    const sch = getSchool(user.school_id);
    setSchoolData(sch);
    if (sch) {
      setProfileForm({
        name: sch.name || "",
        principal_name: sch.principal_name || "",
        city: sch.city || "",
        phone: sch.phone || "",
        email: sch.email || "",
        address: sch.address || "",
        start_time: sch.start_time || "08:00 AM",
        end_time: sch.end_time || "02:00 PM",
        late_cutoff: sch.late_cutoff || "08:15 AM",
        bank_name: sch.bank_name || "",
        bank_account_title: sch.bank_account_title || "",
        bank_account_number: sch.bank_account_number || "",
        easypaisa_title: sch.easypaisa_title || "",
        easypaisa_number: sch.easypaisa_number || "",
        jazzcash_title: sch.jazzcash_title || "",
        jazzcash_number: sch.jazzcash_number || "",
        late_fee_amount: sch.late_fee_amount ?? 200,
        quiet_hours_start: sch.quiet_hours_start || "08:00 PM",
        quiet_hours_end: sch.quiet_hours_end || "07:00 AM",
        rules_and_policies: sch.rules_and_policies || "",
      });
    }

    // If logged in user is ACCOUNTANT, strictly default to "fees" tab
    if (user.role === "ACCOUNTANT") {
      setActiveTab("fees");
    }

    const currentStats = getOverviewStats(user.school_id);
    setStats(currentStats);

    const cls = getClasses(user.school_id);
    setClassesList(cls);
    setStudentFormData((prev) => {
      if (cls.length === 0) return { ...prev, class_id: "" };
      if (!prev.class_id || !cls.some((c) => c.id === prev.class_id)) {
        return { ...prev, class_id: cls[0].id };
      }
      return prev;
    });

    setStaffList(getStaff(user.school_id));
    setStudentsList(getStudents(user.school_id));
    setAnnouncementsList(getAnnouncements(user.school_id));

    // Timetable & School Periods & Subjects initialization
    const loadedPeriods = getSchoolPeriods(user.school_id);
    setSchoolPeriods(loadedPeriods);
    setDraftPeriods(loadedPeriods);
    setPeriodsDirty(false);
    setSchoolSubjects(getSchoolSubjects(user.school_id));
    if (sch?.start_time) {
      setAutoGenConfig((prev) => ({ ...prev, startTime: parseTimeTo24h(sch.start_time) }));
    }

    const activeTimetableClassId =
      selectedTimetableClass && cls.some((c) => c.id === selectedTimetableClass)
        ? selectedTimetableClass
        : cls[0]?.id || "";
    if (activeTimetableClassId !== selectedTimetableClass) {
      setSelectedTimetableClass(activeTimetableClassId);
    }
    setTimetableSlots(
      activeTimetableClassId ? getClassTimetable(user.school_id, activeTimetableClassId) : []
    );

    // Fee records
    refreshFees(user.school_id, feeMonth, feeYear, feeClassFilter, feeStatusFilter);

    // Staff Attendance
    const staffAtt = getStaffAttendance(user.school_id, staffAttendanceDate);
    setStaffAttendanceList(staffAtt);
    const sStats = getStaffAttendanceStats(user.school_id, staffAttendanceDate);
    setStaffAttendanceStats(sStats);

    // Overview Interactive Data (Attendance records, Staff history & Weekly timetable)
    setSchoolAttendanceRecords(getSchoolAttendanceRecords(user.school_id));
    setSchoolStaffAttHistory(getSchoolStaffAttendanceRecords(user.school_id));
    setSchoolTimetableSlots(getTimetables(user.school_id));
  };

  // Re-fetch staff attendance when date changes
  useEffect(() => {
    if (currentUser) {
      const staffAtt = getStaffAttendance(currentUser.school_id, staffAttendanceDate);
      setStaffAttendanceList(staffAtt);
      const sStats = getStaffAttendanceStats(currentUser.school_id, staffAttendanceDate);
      setStaffAttendanceStats(sStats);
    }
  }, [staffAttendanceDate, currentUser]);

  // Principal 1-Click Manual Override for Staff Attendance
  const handleQuickStaffStatus = (staffId: string, newStatus: StaffAttendanceStatus) => {
    if (!currentUser) return;
    const existing = staffAttendanceList.find((s) => s.user_id === staffId);
    let checkInTime = existing?.check_in_time;
    if (!checkInTime && (newStatus === "PRESENT" || newStatus === "LATE")) {
      checkInTime = formatCurrentTime(new Date());
    } else if (newStatus === "ABSENT" || newStatus === "ON_LEAVE") {
      checkInTime = null;
    }

    const updated = saveStaffAttendanceRecord(currentUser.school_id, {
      user_id: staffId,
      date: staffAttendanceDate,
      status: newStatus,
      check_in_time: checkInTime,
      notes: `Updated by Principal (${currentUser.name})`,
    });

    const staffAtt = getStaffAttendance(currentUser.school_id, staffAttendanceDate);
    setStaffAttendanceList(staffAtt);
    const sStats = getStaffAttendanceStats(currentUser.school_id, staffAttendanceDate);
    setStaffAttendanceStats(sStats);
    setSchoolStaffAttHistory(getSchoolStaffAttendanceRecords(currentUser.school_id));

    setStaffAttendanceNotice(`✓ Updated ${updated.user_name || "staff"} status to ${newStatus}`);
    setTimeout(() => setStaffAttendanceNotice(null), 4000);
  };

  const handleOpenEditStaffModal = (rec: StaffAttendanceRecord) => {
    setEditingStaffRecord({ ...rec });
    setShowStaffAttendanceModal(true);
  };

  const handleSaveStaffTimeModal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser || !editingStaffRecord) return;

    saveStaffAttendanceRecord(currentUser.school_id, {
      user_id: editingStaffRecord.user_id,
      date: editingStaffRecord.date,
      status: editingStaffRecord.status,
      check_in_time: editingStaffRecord.check_in_time || null,
      check_out_time: editingStaffRecord.check_out_time || null,
      notes: editingStaffRecord.notes,
    });

    notify({
      title: "Staff Attendance Recorded",
      title_ur: "اسٹاف حاضری اپ ڈیٹ",
      message: `Attendance updated for ${editingStaffRecord.user_name || "Staff Member"}: ${editingStaffRecord.status}.`,
      message_ur: `اسٹاف کی حاضری کامیابی سے درج کر دی گئی۔`,
      type: "SUCCESS",
      category: "ATTENDANCE",
      target_role: "PRINCIPAL",
    });

    setShowStaffAttendanceModal(false);
    setEditingStaffRecord(null);

    const staffAtt = getStaffAttendance(currentUser.school_id, staffAttendanceDate);
    setStaffAttendanceList(staffAtt);
    const sStats = getStaffAttendanceStats(currentUser.school_id, staffAttendanceDate);
    setStaffAttendanceStats(sStats);
    setSchoolStaffAttHistory(getSchoolStaffAttendanceRecords(currentUser.school_id));

    setStaffAttendanceNotice(`✓ Attendance updated for ${editingStaffRecord.user_name}`);
    setTimeout(() => setStaffAttendanceNotice(null), 4000);
  };

  // Daily School Pulse Analytics
  const unmarkedStaff = useMemo(() => {
    return staffList.filter((staff) => {
      if ((staff.status || "ACTIVE") !== "ACTIVE") return false;
      const rec = staffAttendanceList.find((r) => r.user_id === staff.id);
      return !rec || rec.status === "ABSENT";
    });
  }, [staffList, staffAttendanceList]);

  // Helper to open Staff Profile Modal by ID or Name
  const openStaffProfile = (staffId?: string, staffName?: string) => {
    if (!staffId && !staffName) return;
    const cleanName = (staffName || "").trim().toLowerCase();
    if (cleanName === "unassigned") return;

    const matched =
      staffList.find((u) => (staffId && u.id === staffId) || (cleanName && u.name.trim().toLowerCase() === cleanName)) ||
      null;
    if (matched) {
      setSelectedStaffForProfile(matched);
    } else if (staffName && currentUser) {
      // Fallback profile view for named teacher not yet in staffList
      setSelectedStaffForProfile({
        id: staffId || `tch-ref-${cleanName.replace(/\s+/g, "-")}`,
        school_id: currentUser.school_id,
        name: staffName.trim(),
        identifier: "STAFF",
        role: "TEACHER",
        status: "ACTIVE",
        created_at: new Date().toISOString(),
      });
    }
  };

  // Filtered & Paginated Data Memos (10 entries per page)
  const filteredClasses = useMemo(() => {
    const q = classSearchQuery.trim().toLowerCase();
    if (!q) return classesList;
    return classesList.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.section.toLowerCase().includes(q) ||
        (c.class_teacher_name || "").toLowerCase().includes(q)
    );
  }, [classesList, classSearchQuery]);

  const paginatedClasses = useMemo(() => {
    const totalPages = Math.max(1, Math.ceil(filteredClasses.length / PAGE_SIZE));
    const safePage = Math.min(Math.max(1, classesPage), totalPages);
    const start = (safePage - 1) * PAGE_SIZE;
    return filteredClasses.slice(start, start + PAGE_SIZE);
  }, [filteredClasses, classesPage]);

  const filteredStaffMgmt = useMemo(() => {
    const q = staffMgmtSearchQuery.trim().toLowerCase();
    return staffList.filter((st) => {
      const stStatus: AccountStatus = (st.status as AccountStatus) || "ACTIVE";
      const matchesStatus = staffMgmtStatusFilter === "ALL" || stStatus === staffMgmtStatusFilter;
      const matchesQuery =
        !q ||
        st.name.toLowerCase().includes(q) ||
        (st.identifier || "").toLowerCase().includes(q) ||
        st.role.toLowerCase().includes(q) ||
        (st.phone || "").toLowerCase().includes(q) ||
        (st.email || "").toLowerCase().includes(q);
      return matchesStatus && matchesQuery;
    });
  }, [staffList, staffMgmtSearchQuery, staffMgmtStatusFilter]);

  const paginatedStaffMgmt = useMemo(() => {
    const totalPages = Math.max(1, Math.ceil(filteredStaffMgmt.length / PAGE_SIZE));
    const safePage = Math.min(Math.max(1, staffMgmtPage), totalPages);
    const start = (safePage - 1) * PAGE_SIZE;
    return filteredStaffMgmt.slice(start, start + PAGE_SIZE);
  }, [filteredStaffMgmt, staffMgmtPage]);

  const filteredStaffAttendance = useMemo(() => {
    const q = staffSearchQuery.toLowerCase().trim();
    return staffAttendanceList.filter((rec) => {
      const matchesStatus = staffStatusFilter === "ALL" || rec.status === staffStatusFilter;
      const matchesRole = staffRoleFilter === "ALL" || rec.user_role === staffRoleFilter;
      const matchesSearch =
        !q ||
        (rec.user_name || "").toLowerCase().includes(q) ||
        (rec.user_identifier || "").toLowerCase().includes(q) ||
        (rec.user_phone || "").toLowerCase().includes(q);
      return matchesStatus && matchesRole && matchesSearch;
    });
  }, [staffAttendanceList, staffStatusFilter, staffRoleFilter, staffSearchQuery]);

  const paginatedStaffAttendance = useMemo(() => {
    const totalPages = Math.max(1, Math.ceil(filteredStaffAttendance.length / PAGE_SIZE));
    const safePage = Math.min(Math.max(1, staffAttPage), totalPages);
    const start = (safePage - 1) * PAGE_SIZE;
    return filteredStaffAttendance.slice(start, start + PAGE_SIZE);
  }, [filteredStaffAttendance, staffAttPage]);

  const filteredStudents = useMemo(() => {
    const q = studentSearchQuery.trim().toLowerCase();
    return studentsList.filter((std) => {
      const stStatus: AccountStatus = (std.status as AccountStatus) || "ACTIVE";
      const matchesClass = studentClassFilter === "ALL" || std.class_id === studentClassFilter;
      const matchesStatus = studentStatusFilter === "ALL" || stStatus === studentStatusFilter;
      const matchesQuery =
        !q ||
        std.name.toLowerCase().includes(q) ||
        (std.roll_no || "").toLowerCase().includes(q) ||
        (std.student_id || "").toLowerCase().includes(q) ||
        (std.parent_whatsapp || "").toLowerCase().includes(q);
      return matchesClass && matchesStatus && matchesQuery;
    });
  }, [studentsList, studentClassFilter, studentStatusFilter, studentSearchQuery]);

  const paginatedStudents = useMemo(() => {
    const totalPages = Math.max(1, Math.ceil(filteredStudents.length / PAGE_SIZE));
    const safePage = Math.min(Math.max(1, studentsPage), totalPages);
    const start = (safePage - 1) * PAGE_SIZE;
    return filteredStudents.slice(start, start + PAGE_SIZE);
  }, [filteredStudents, studentsPage]);

  const studentDirectoryStats = useMemo(() => {
    const byClass: Record<string, number> = {};
    let active = 0;
    let suspended = 0;
    let inactive = 0;
    for (const s of studentsList) {
      byClass[s.class_id] = (byClass[s.class_id] || 0) + 1;
      const st = (s.status as AccountStatus) || "ACTIVE";
      if (st === "SUSPENDED") suspended += 1;
      else if (st === "INACTIVE") inactive += 1;
      else active += 1;
    }
    return {
      total: studentsList.length,
      active,
      suspended,
      inactive,
      byClass,
    };
  }, [studentsList]);

  const filteredFeeRecords = useMemo(() => {
    const q = feeSearchQuery.trim().toLowerCase();
    if (!q) return feeRecordsList;
    return feeRecordsList.filter((rec) => {
      return (
        (rec.student_name || "").toLowerCase().includes(q) ||
        (rec.roll_no || "").toLowerCase().includes(q) ||
        (rec.transaction_id || "").toLowerCase().includes(q) ||
        (rec.submitted_reference || "").toLowerCase().includes(q)
      );
    });
  }, [feeRecordsList, feeSearchQuery]);

  const paginatedFeeRecords = useMemo(() => {
    const totalPages = Math.max(1, Math.ceil(filteredFeeRecords.length / PAGE_SIZE));
    const safePage = Math.min(Math.max(1, feesPage), totalPages);
    const start = (safePage - 1) * PAGE_SIZE;
    return filteredFeeRecords.slice(start, start + PAGE_SIZE);
  }, [filteredFeeRecords, feesPage]);

  const paginatedAnnouncements = useMemo(() => {
    const totalPages = Math.max(1, Math.ceil(announcementsList.length / PAGE_SIZE));
    const safePage = Math.min(Math.max(1, announcementsPage), totalPages);
    const start = (safePage - 1) * PAGE_SIZE;
    return announcementsList.slice(start, start + PAGE_SIZE);
  }, [announcementsList, announcementsPage]);

  // Reset pagination to page 1 when search or filters change
  useEffect(() => {
    setClassesPage(1);
  }, [classSearchQuery]);

  // Derived live Class Profile & paginated Roster (10 students per page)
  const selectedClassProfile = useMemo(
    () => classesList.find((c) => c.id === selectedClassProfileId) || null,
    [classesList, selectedClassProfileId]
  );

  const classProfileAllStudents = useMemo(() => {
    if (!selectedClassProfileId) return [];
    return studentsList
      .filter((s) => s.class_id === selectedClassProfileId)
      .sort((a, b) => (a.roll_no || "").localeCompare(b.roll_no || "", undefined, { numeric: true }));
  }, [studentsList, selectedClassProfileId]);

  const filteredClassRoster = useMemo(() => {
    const q = classRosterSearchQuery.trim().toLowerCase();
    return classProfileAllStudents.filter((s) => {
      const effectiveStatus: AccountStatus = (s.status as AccountStatus) || "ACTIVE";
      const matchesStatus =
        classRosterStatusFilter === "ALL" || effectiveStatus === classRosterStatusFilter;
      const matchesQuery =
        !q ||
        s.name.toLowerCase().includes(q) ||
        (s.roll_no || "").toLowerCase().includes(q) ||
        (s.student_id || "").toLowerCase().includes(q) ||
        (s.parent_whatsapp || "").toLowerCase().includes(q);
      return matchesStatus && matchesQuery;
    });
  }, [classProfileAllStudents, classRosterSearchQuery, classRosterStatusFilter]);

  const paginatedClassRoster = useMemo(() => {
    const totalPages = Math.max(1, Math.ceil(filteredClassRoster.length / PAGE_SIZE));
    const safePage = Math.min(Math.max(1, classRosterPage), totalPages);
    const start = (safePage - 1) * PAGE_SIZE;
    return filteredClassRoster.slice(start, start + PAGE_SIZE);
  }, [filteredClassRoster, classRosterPage]);

  useEffect(() => {
    setClassRosterPage(1);
  }, [classRosterSearchQuery, classRosterStatusFilter, selectedClassProfileId]);

  useEffect(() => {
    setStaffMgmtPage(1);
  }, [staffMgmtSearchQuery, staffMgmtStatusFilter]);

  useEffect(() => {
    setStaffAttPage(1);
  }, [staffSearchQuery, staffRoleFilter, staffStatusFilter, staffAttendanceDate]);

  useEffect(() => {
    setStudentsPage(1);
  }, [studentSearchQuery, studentClassFilter, studentStatusFilter]);

  useEffect(() => {
    setFeesPage(1);
  }, [feeMonth, feeYear, feeClassFilter, feeStatusFilter, feeSearchQuery]);

  // Account Status & Permanent Delete Handlers
  const handleChangeStaffStatus = (staff: User, newStatus: AccountStatus) => {
    if (!currentUser) return;
    const res = updateStaffStatus(currentUser.school_id, staff.id, newStatus);
    if (res.success && res.staff) {
      if (selectedStaffForProfile?.id === staff.id) {
        setSelectedStaffForProfile(res.staff);
      }
      notify({
        title: "Staff Status Updated",
        title_ur: "اسٹاف اسٹیٹس تبدیل",
        message: `${staff.name} account status set to ${newStatus}.`,
        message_ur: `${staff.name} کا اسٹیٹس ${newStatus} کر دیا گیا۔`,
        type: newStatus === "ACTIVE" ? "SUCCESS" : "WARNING",
        category: "STAFF",
        target_role: "PRINCIPAL",
      });
      setDirectoryActionNotice(`✓ ${staff.name} is now ${newStatus}.`);
      setTimeout(() => setDirectoryActionNotice(null), 4000);
      refreshAll();
    }
  };

  const handleChangeStudentStatus = (student: Student, newStatus: AccountStatus) => {
    if (!currentUser) return;
    const res = updateStudentStatus(currentUser.school_id, student.id, newStatus);
    if (res.success && res.student) {
      if (selectedStudentForProfile?.id === student.id) {
        setSelectedStudentForProfile(res.student);
      }
      notify({
        title: "Student Status Updated",
        title_ur: "طالب علم اسٹیٹس تبدیل",
        message: `${student.name} account status set to ${newStatus}.`,
        message_ur: `${student.name} کا اسٹیٹس ${newStatus} کر دیا گیا۔`,
        type: newStatus === "ACTIVE" ? "SUCCESS" : "WARNING",
        category: "ADMISSION",
        target_role: "PRINCIPAL",
      });
      setDirectoryActionNotice(`✓ ${student.name} is now ${newStatus}.`);
      setTimeout(() => setDirectoryActionNotice(null), 4000);
      refreshAll();
    }
  };

  const handleExecuteConfirmedDelete = () => {
    if (!currentUser || !confirmDeleteModal) return;

    if (confirmDeleteModal.type === "STAFF") {
      const res = deleteStaffMember(currentUser.school_id, confirmDeleteModal.id);
      if (res.success) {
        if (selectedStaffForProfile?.id === confirmDeleteModal.id) {
          setSelectedStaffForProfile(null);
        }
        notify({
          title: "Staff Member Deleted",
          title_ur: "اسٹاف ممبر حذف کر دیا گیا",
          message: `${res.deletedName || "Staff member"} permanently removed from directory and login access revoked.`,
          message_ur: `اسٹاف ممبر کو مستقل طور پر حذف کر دیا گیا۔`,
          type: "WARNING",
          category: "STAFF",
          target_role: "PRINCIPAL",
        });
        setDirectoryActionNotice(`✓ ${res.deletedName || "Staff member"} deleted permanently.`);
        setTimeout(() => setDirectoryActionNotice(null), 4000);
      }
    } else if (confirmDeleteModal.type === "STUDENT") {
      const res = deleteStudent(currentUser.school_id, confirmDeleteModal.id);
      if (res.success) {
        setSelectedRosterIds((prev) => prev.filter((id) => id !== confirmDeleteModal.id));
        if (selectedStudentForProfile?.id === confirmDeleteModal.id) {
          setSelectedStudentForProfile(null);
        }
        notify({
          title: "Student Record Deleted",
          title_ur: "طالب علم کا ریکارڈ حذف",
          message: `${res.deletedName || "Student"} permanently removed along with pending portal access.`,
          message_ur: `طالب علم کا ریکارڈ کامیابی سے حذف کر دیا گیا۔`,
          type: "WARNING",
          category: "ADMISSION",
          target_role: "PRINCIPAL",
        });
        setDirectoryActionNotice(`✓ ${res.deletedName || "Student"} deleted permanently.`);
        setTimeout(() => setDirectoryActionNotice(null), 4000);
        if (selectedClassProfileId) {
          setClassActionNotice({
            type: "success",
            message: `✓ ${res.deletedName || "Student"} removed from class roster.`,
          });
          setTimeout(() => setClassActionNotice(null), 4000);
        }
      }
    } else if (confirmDeleteModal.type === "ANNOUNCEMENT") {
      const res = deleteAnnouncement(currentUser.school_id, confirmDeleteModal.id);
      if (res.success) {
        notify({
          title: "Announcement Deleted",
          title_ur: "اعلان حذف کر دیا گیا",
          message: "Circular removed from Principal, Teacher, and Parent portals.",
          message_ur: "اعلان تمام پورٹلز سے کامیابی سے حذف کر دیا گیا۔",
          type: "INFO",
          category: "ANNOUNCEMENT",
          target_role: "PRINCIPAL",
        });
        setAnnouncementSentNotice("✓ Announcement permanently deleted from all feeds.");
        setTimeout(() => setAnnouncementSentNotice(null), 4000);
      }
    } else if (confirmDeleteModal.type === "SUBJECT") {
      const updatedSubjects = deleteSchoolSubject(currentUser.school_id, confirmDeleteModal.id);
      setSchoolSubjects(updatedSubjects);
      if (subjectFormData.id === confirmDeleteModal.id) {
        setSubjectFormData({ name: "", code: "", grade_scope: "" });
        setSubjectFormError(null);
      }
      notify({
        title: "Subject Removed",
        title_ur: "مضمون حذف کر دیا گیا",
        message: "Subject removed from configured dropdowns. Historical timetable/exam logs stay safe.",
        message_ur: "مضمون اسکول کی فہرست سے ہٹا دیا گیا، پرانا ریکارڈ محفوظ رہے گا۔",
        type: "INFO",
        category: "TIMETABLE",
        target_role: "PRINCIPAL",
      });
      setProfileNotice(
        isRtl
          ? "✓ مضمون اسکول کی فہرست سے حذف کر دیا گیا۔"
          : "✓ Subject deleted from School Directory and all active dropdowns."
      );
      setTimeout(() => setProfileNotice(null), 4500);
    } else if (confirmDeleteModal.type === "CLASS") {
      const res = deleteClass(currentUser.school_id, confirmDeleteModal.id);
      if (res.success) {
        if (selectedClassProfileId === confirmDeleteModal.id) {
          setSelectedClassProfileId(null);
        }
        if (selectedTimetableClass === confirmDeleteModal.id) {
          setSelectedTimetableClass("");
        }
        if (studentFormData.class_id === confirmDeleteModal.id) {
          setStudentFormData((prev) => ({ ...prev, class_id: "" }));
        }
        notify({
          title: "Class Deleted",
          title_ur: "کلاس حذف کر دی گئی",
          message: `${res.deletedName || "Class"} removed from school classes.`,
          message_ur: `کلاس اسکول کی فہرست سے حذف کر دی گئی۔`,
          type: "INFO",
          category: "SYSTEM",
          target_role: "PRINCIPAL",
        });
        setClassActionNotice({
          type: "success",
          message: isRtl
            ? `✓ ${res.deletedName || "کلاس"} کامیابی سے حذف کر دی گئی۔`
            : `✓ ${res.deletedName || "Class"} permanently removed.`,
        });
        setTimeout(() => setClassActionNotice(null), 4500);
      } else {
        setClassActionNotice({
          type: "error",
          message: res.error || "Unable to delete class.",
        });
        setTimeout(() => setClassActionNotice(null), 5000);
      }
    }

    setConfirmDeleteModal(null);
    refreshAll();
  };

  const renderStatusBadge = (status?: AccountStatus) => {
    const val: AccountStatus = (status as AccountStatus) || "ACTIVE";
    if (val === "SUSPENDED") {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase bg-rose-50 text-rose-700 border border-rose-200">
          <span className="w-1.5 h-1.5 rounded-full bg-rose-500" />
          Suspended
        </span>
      );
    }
    if (val === "INACTIVE") {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase bg-amber-50 text-amber-800 border border-amber-200">
          <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
          Inactive
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase bg-emerald-50 text-emerald-700 border border-emerald-200">
        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
        Active
      </span>
    );
  };

  const lateStaff = useMemo(() => {
    return staffAttendanceList.filter((r) => r.status === "LATE");
  }, [staffAttendanceList]);

  const pendingRollCallClasses = useMemo(() => {
    if (!currentUser) return [];
    const today = getTodayDateStr();
    return classesList.filter((c) => {
      const attMap = getDailyAttendance(currentUser.school_id, c.id, today);
      return Object.keys(attMap).length === 0;
    });
  }, [currentUser, classesList]);

  const todayFeePulse = useMemo(() => {
    const pulseDate = selectedOverviewDate || getTodayDateStr();
    const sourceRecords = overviewMonthFees.length > 0 ? overviewMonthFees : feeRecordsList;
    const collectedTodayRecords = sourceRecords.filter(
      (r) => r.status === "PAID" && (r.paid_at?.startsWith(pulseDate) || r.created_at?.startsWith(pulseDate))
    );
    const todayCollectedPKR = collectedTodayRecords.reduce((acc, r) => acc + (Number(r.amount) || 0), 0);
    const pendingBalancePKR = feeSummary?.totalPendingPKR || 0;
    return {
      todayCollectedPKR,
      todayCount: collectedTodayRecords.length,
      pendingBalancePKR,
    };
  }, [overviewMonthFees, feeRecordsList, feeSummary, selectedOverviewDate]);

  const parseLocalDateStr = (dateStr: string): Date => {
    const parts = dateStr.split("-").map(Number);
    if (parts.length === 3 && !parts.some(isNaN)) {
      return new Date(parts[0], parts[1] - 1, parts[2]);
    }
    return new Date();
  };

  const formatLocalDateStr = (d: Date): string => {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
  };

  const attendanceChartData = useMemo(() => {
    const todayStr = getTodayDateStr();
    const filteredRecords =
      chartClassFilter === "ALL"
        ? schoolAttendanceRecords
        : schoolAttendanceRecords.filter((r) => r.class_id === chartClassFilter);

    const locale = isRtl ? "ur-PK" : "en-PK";

    if (chartTimeframe === "WEEKLY") {
      const anchorStr = selectedOverviewDate <= todayStr ? selectedOverviewDate : todayStr;
      const anchorDate = parseLocalDateStr(anchorStr);
      const bars = Array.from({ length: 7 }, (_, i) => {
        const d = new Date(anchorDate);
        d.setDate(anchorDate.getDate() - (6 - i));
        const dateStr = formatLocalDateStr(d);
        const dayRecords = filteredRecords.filter((r) => r.date === dateStr);
        const studentTotal = dayRecords.length;
        const studentPresent = dayRecords.filter(
          (r) => r.status === "PRESENT" || r.status === "LATE"
        ).length;
        const studentAbsent = dayRecords.filter(
          (r) => r.status === "ABSENT" || r.status === "LEAVE"
        ).length;
        const presentPct = studentTotal > 0 ? Math.round((studentPresent / studentTotal) * 100) : 0;
        const absentPct = studentTotal > 0 ? Math.max(0, 100 - presentPct) : 0;

        const staffDay = currentUser
          ? getStaffAttendanceStats(currentUser.school_id, dateStr)
          : { totalStaff: 0, present: 0, late: 0 };
        const staffPresent = staffDay.present + staffDay.late;
        const staffTotal = staffDay.totalStaff;

        const weekdayShort = d.toLocaleDateString(locale, { weekday: "short" });
        const dayNum = d.getDate();

        return {
          key: dateStr,
          dateStr,
          shortLabel: `${weekdayShort} ${dayNum}`,
          tooltipTitle: d.toLocaleDateString(locale, {
            weekday: "short",
            day: "numeric",
            month: "short",
            year: "numeric",
          }),
          studentPresent,
          studentAbsent,
          studentTotal,
          presentPct,
          absentPct,
          staffPresent,
          staffTotal,
        };
      });

      const totalPresent = bars.reduce((acc, b) => acc + b.studentPresent, 0);
      const totalAbsent = bars.reduce((acc, b) => acc + b.studentAbsent, 0);
      const totalRecords = bars.reduce((acc, b) => acc + b.studentTotal, 0);
      const overallPresentPct = totalRecords > 0 ? Math.round((totalPresent / totalRecords) * 100) : 0;

      return { bars, totalPresent, totalAbsent, totalRecords, overallPresentPct };
    }

    // MONTHLY: Last 6 months ending at selectedOverviewDate's month
    const anchorDate = parseLocalDateStr(selectedOverviewDate);
    const bars = Array.from({ length: 6 }, (_, i) => {
      const mDate = new Date(anchorDate.getFullYear(), anchorDate.getMonth() - (5 - i), 1);
      const ymPrefix = `${mDate.getFullYear()}-${String(mDate.getMonth() + 1).padStart(2, "0")}`;
      const monthRecords = filteredRecords.filter((r) => r.date.startsWith(ymPrefix));
      const studentTotal = monthRecords.length;
      const studentPresent = monthRecords.filter(
        (r) => r.status === "PRESENT" || r.status === "LATE"
      ).length;
      const studentAbsent = monthRecords.filter(
        (r) => r.status === "ABSENT" || r.status === "LEAVE"
      ).length;
      const presentPct = studentTotal > 0 ? Math.round((studentPresent / studentTotal) * 100) : 0;
      const absentPct = studentTotal > 0 ? Math.max(0, 100 - presentPct) : 0;

      const staffMonth = schoolStaffAttHistory.filter((r) => r.date.startsWith(ymPrefix));
      const staffPresent = staffMonth.filter(
        (r) => r.status === "PRESENT" || r.status === "LATE"
      ).length;
      const staffTotal = staffMonth.length;

      return {
        key: ymPrefix,
        dateStr: undefined,
        shortLabel: mDate.toLocaleDateString(locale, { month: "short" }),
        tooltipTitle: mDate.toLocaleDateString(locale, { month: "long", year: "numeric" }),
        studentPresent,
        studentAbsent,
        studentTotal,
        presentPct,
        absentPct,
        staffPresent,
        staffTotal,
      };
    });

    const totalPresent = bars.reduce((acc, b) => acc + b.studentPresent, 0);
    const totalAbsent = bars.reduce((acc, b) => acc + b.studentAbsent, 0);
    const totalRecords = bars.reduce((acc, b) => acc + b.studentTotal, 0);
    const overallPresentPct = totalRecords > 0 ? Math.round((totalPresent / totalRecords) * 100) : 0;

    return { bars, totalPresent, totalAbsent, totalRecords, overallPresentPct };
  }, [
    schoolAttendanceRecords,
    schoolStaffAttHistory,
    chartClassFilter,
    chartTimeframe,
    selectedOverviewDate,
    currentUser,
    isRtl,
  ]);

  const calendarStripData = useMemo(() => {
    const todayStr = getTodayDateStr();
    const todayDate = parseLocalDateStr(todayStr);
    const shifted = new Date(todayDate);
    shifted.setDate(todayDate.getDate() + calendarWeekOffset * 7);

    // Sun - Sat week starting from Sunday
    const sunday = new Date(shifted);
    sunday.setDate(shifted.getDate() - shifted.getDay());

    const locale = isRtl ? "ur-PK" : "en-PK";
    const days = Array.from({ length: 7 }, (_, i) => {
      const d = new Date(sunday);
      d.setDate(sunday.getDate() + i);
      const dateStr = formatLocalDateStr(d);
      const hasAttendance = schoolAttendanceRecords.some((r) => r.date === dateStr);
      const isSchoolDay = d.getDay() !== 0; // Mon - Sat
      return {
        dateStr,
        dayNum: d.getDate(),
        dayShort: d.toLocaleDateString(locale, { weekday: "short" }),
        isToday: dateStr === todayStr,
        hasActivity: hasAttendance || isSchoolDay,
      };
    });

    const selectedParsed = parseLocalDateStr(selectedOverviewDate);
    const headerMonthLabel = selectedParsed.toLocaleDateString(locale, {
      month: "long",
      year: "numeric",
    });

    return { days, headerMonthLabel };
  }, [calendarWeekOffset, selectedOverviewDate, schoolAttendanceRecords, isRtl]);

  const selectedDateOverview = useMemo(() => {
    const parsed = parseLocalDateStr(selectedOverviewDate);
    const weekdayMap: Record<number, DayOfWeek> = {
      1: "MON",
      2: "TUE",
      3: "WED",
      4: "THU",
      5: "FRI",
      6: "SAT",
    };
    const weekdayKey = weekdayMap[parsed.getDay()] || null;
    const formattedDate = parsed.toLocaleDateString(isRtl ? "ur-PK" : "en-PK", {
      weekday: "short",
      day: "numeric",
      month: "short",
    });

    const staffStatsForDate = currentUser
      ? getStaffAttendanceStats(currentUser.school_id, selectedOverviewDate)
      : { totalStaff: 0, present: 0, late: 0, onLeave: 0, absent: 0 };

    const staffRecsForDate = currentUser
      ? getStaffAttendance(currentUser.school_id, selectedOverviewDate)
      : [];

    const unmarkedStaffForDate = staffList.filter((s) => {
      if ((s.status || "ACTIVE") !== "ACTIVE") return false;
      const rec = staffRecsForDate.find((r) => r.user_id === s.id);
      return !rec || rec.status === "ABSENT";
    });

    const markedClassesCount = currentUser
      ? classesList.filter(
          (c) => Object.keys(getDailyAttendance(currentUser.school_id, c.id, selectedOverviewDate)).length > 0
        ).length
      : 0;

    // Scheduled slots for that weekday (capped at 10 entries)
    const dayTimetableSlots = weekdayKey
      ? schoolTimetableSlots.filter((s) => s.day_of_week === weekdayKey)
      : [];

    const periodItems = weekdayKey
      ? schoolPeriods.slice(0, 10).map((period) => {
          if (period.type !== "TEACHING") {
            return {
              id: period.id,
              label: isRtl && period.label_ur ? period.label_ur : period.label,
              type: period.type,
              start_time: period.start_time,
              end_time: period.end_time,
              classesCount: 0,
              sampleSubjects: "",
            };
          }
          const matchingSlots = dayTimetableSlots.filter((slot) => {
            const resolved = resolvePeriodForSlot(schoolPeriods, slot);
            return resolved?.id === period.id || slot.start_time === period.start_time;
          });
          const subjectsList = Array.from(new Set(matchingSlots.map((m) => m.subject))).slice(0, 2);
          return {
            id: period.id,
            label: isRtl && period.label_ur ? period.label_ur : period.label,
            type: period.type,
            start_time: period.start_time,
            end_time: period.end_time,
            classesCount: matchingSlots.length,
            sampleSubjects: subjectsList.join(", "),
          };
        })
      : [];

    return {
      formattedDate,
      weekdayKey,
      staffStatsForDate,
      unmarkedStaffForDate,
      markedClassesCount,
      periodItems,
      totalScheduledSlots: dayTimetableSlots.length,
    };
  }, [
    selectedOverviewDate,
    currentUser,
    staffList,
    classesList,
    schoolPeriods,
    schoolTimetableSlots,
    isRtl,
  ]);

  const filteredOverviewNotices = useMemo(() => {
    const list =
      noticeFilter === "URGENT"
        ? announcementsList.filter((a) => a.priority === "URGENT")
        : announcementsList;
    return list.slice(0, 10);
  }, [announcementsList, noticeFilter]);

  // Bulk Student Promotion Handlers
  const handleOpenPromoteModal = () => {
    if (classesList.length >= 2) {
      const srcId = classesList[0].id;
      const tgtId = classesList[1].id;
      setPromoteSourceClassId(srcId);
      setPromoteTargetClassId(tgtId);
      const srcStudents = studentsList.filter((s) => s.class_id === srcId && (s.status || "ACTIVE") === "ACTIVE");
      setSelectedStudentIdsForPromotion(srcStudents.map((s) => s.id));
      const initialRolls: Record<string, string> = {};
      srcStudents.forEach((s) => {
        initialRolls[s.id] = s.roll_no;
      });
      setNewRollNumbersMap(initialRolls);
    } else if (classesList.length === 1) {
      setPromoteSourceClassId(classesList[0].id);
      setPromoteTargetClassId("");
      const srcStudents = studentsList.filter(
        (s) => s.class_id === classesList[0].id && (s.status || "ACTIVE") === "ACTIVE"
      );
      setSelectedStudentIdsForPromotion(srcStudents.map((s) => s.id));
      const initialRolls: Record<string, string> = {};
      srcStudents.forEach((s) => {
        initialRolls[s.id] = s.roll_no;
      });
      setNewRollNumbersMap(initialRolls);
    }
    setPromoteError(null);
    setUpdateRollNumbers(false);
    setShowPromoteModal(true);
  };

  const handleSourceClassChange = (newSrcId: string) => {
    setPromoteSourceClassId(newSrcId);
    const srcStudents = studentsList.filter(
      (s) => s.class_id === newSrcId && (s.status || "ACTIVE") === "ACTIVE"
    );
    setSelectedStudentIdsForPromotion(srcStudents.map((s) => s.id));
    const initialRolls: Record<string, string> = {};
    srcStudents.forEach((s) => {
      initialRolls[s.id] = s.roll_no;
    });
    setNewRollNumbersMap(initialRolls);
    if (promoteTargetClassId === newSrcId) {
      const altTarget = classesList.find((c) => c.id !== newSrcId);
      if (altTarget) setPromoteTargetClassId(altTarget.id);
    }
  };

  const handleToggleSelectStudent = (studentId: string) => {
    setSelectedStudentIdsForPromotion((prev) =>
      prev.includes(studentId) ? prev.filter((id) => id !== studentId) : [...prev, studentId]
    );
  };

  const handleSelectAllStudents = (allIds: string[]) => {
    setSelectedStudentIdsForPromotion(allIds);
  };

  const handleDeselectAllStudents = () => {
    setSelectedStudentIdsForPromotion([]);
  };

  const handleExecutePromotion = () => {
    if (!currentUser || !promoteSourceClassId || !promoteTargetClassId) return;
    setPromoteError(null);
    if (promoteSourceClassId === promoteTargetClassId) {
      setPromoteError(
        isRtl ? "شروع کی کلاس اور اگلی کلاس ایک جیسی نہیں ہو سکتیں" : "Source and Target class cannot be the same."
      );
      return;
    }
    if (selectedStudentIdsForPromotion.length === 0) {
      setPromoteError(
        isRtl ? "براہ کرم پروموٹ کرنے کے لیے کم از کم ایک طالب علم منتخب کریں" : "Please select at least one student to promote."
      );
      return;
    }

    setIsPromoting(true);

    const res = bulkPromoteStudents(
      currentUser.school_id,
      selectedStudentIdsForPromotion,
      promoteTargetClassId,
      updateRollNumbers ? newRollNumbersMap : undefined
    );

    if (res.success) {
      const updatedStudents = getStudents(currentUser.school_id);
      const updatedClasses = getClasses(currentUser.school_id);
      setStudentsList(updatedStudents);
      setClassesList(updatedClasses);

      const sourceClass = classesList.find((c) => c.id === promoteSourceClassId);
      const targetClass = classesList.find((c) => c.id === promoteTargetClassId);

      const sourceName = sourceClass ? `${sourceClass.name} - Section ${sourceClass.section}` : "Source Class";
      const targetName = targetClass ? `${targetClass.name} - Section ${targetClass.section}` : res.targetClassName;

      notify({
        title: "Class Promoted Successfully",
        title_ur: "کلاس کی اگلی جماعت میں ترقی مکمل",
        message: `${res.promotedCount} students promoted from ${sourceName} to ${targetName}. Historical records preserved.`,
        message_ur: `${res.promotedCount} طلبہ کو کامیابی سے ${targetName} میں پروموٹ کر دیا گیا ہے۔ پچھلا ریکارڈ مکمل محفوظ ہے۔`,
        type: "SUCCESS",
        category: "ADMISSION",
        target_role: "PRINCIPAL",
      });

      setPromotionNotice(
        `✓ Successfully promoted ${res.promotedCount} students to ${targetName}! Historical attendance, marks, and fees are preserved.`
      );
      setTimeout(() => setPromotionNotice(null), 6000);

      setShowPromoteModal(false);
    }
    setIsPromoting(false);
  };

  const teachingPeriods = useMemo(
    () => schoolPeriods.filter((p) => p.type === "TEACHING"),
    [schoolPeriods]
  );

  const refreshTimetable = (classId?: string) => {
    if (!currentUser) return;
    const targetClassId = classId || selectedTimetableClass || (classesList.length > 0 ? classesList[0].id : "");
    if (!targetClassId) return;
    setTimetableSlots(getClassTimetable(currentUser.school_id, targetClassId));
  };

  const checkLiveClash = (
    teacherId: string,
    day: DayOfWeek,
    start: string,
    end: string,
    periodId?: string,
    excludeId?: string
  ) => {
    if (!currentUser || !day || !start || !end) {
      setClashWarning(null);
      return;
    }
    if (selectedTimetableClass) {
      const classClash = checkClassPeriodClash(
        currentUser.school_id,
        selectedTimetableClass,
        day,
        start,
        end,
        periodId,
        excludeId
      );
      if (classClash.hasClash) {
        setClashWarning(classClash.message || "This class period is already assigned!");
        return;
      }
    }
    if (teacherId) {
      const clash = checkTeacherClash(currentUser.school_id, teacherId, day, start, end, excludeId);
      if (clash.hasClash) {
        setClashWarning(clash.message || "Teacher clash detected!");
        return;
      }
    }
    setClashWarning(null);
  };

  const openCreatePeriod = (day?: DayOfWeek) => {
    const teachers = staffList.filter((s) => s.role === "TEACHER" && (s.status || "ACTIVE") === "ACTIVE");
    const defaultTeacherId = teachers.length > 0 ? teachers[0].id : "";
    const targetDay = day || "MON";

    const activeTeachingPeriods = schoolPeriods.filter((p) => p.type === "TEACHING");
    const daySlots = timetableSlots.filter((s) => s.day_of_week === targetDay);
    const firstAvailablePeriod =
      activeTeachingPeriods.find(
        (p) =>
          !daySlots.some(
            (s) =>
              s.period_id === p.id ||
              (parseTimeTo24h(s.start_time) === parseTimeTo24h(p.start_time) &&
                parseTimeTo24h(s.end_time) === parseTimeTo24h(p.end_time))
          )
      ) || activeTeachingPeriods[0];

    const startVal = firstAvailablePeriod?.start_time || "08:00";
    const endVal = firstAvailablePeriod?.end_time || "08:45";
    const periodIdVal = firstAvailablePeriod?.id || "";
    const periodLabelVal = firstAvailablePeriod?.label || "";

    const activeClassObj = classesList.find((c) => c.id === selectedTimetableClass);
    const matchingSubjects = schoolSubjects.filter(
      (s) =>
        !s.grade_scope ||
        s.grade_scope === selectedTimetableClass ||
        (activeClassObj && s.grade_scope.toLowerCase() === activeClassObj.name.toLowerCase())
    );
    const defaultSubject = matchingSubjects[0]?.name || schoolSubjects[0]?.name || "";

    setEditingPeriod(null);
    setPeriodFormData({
      day_of_week: targetDay,
      period_id: periodIdVal,
      period_label: periodLabelVal,
      start_time: startVal,
      end_time: endVal,
      subject: defaultSubject,
      teacher_id: defaultTeacherId,
    });
    setClashWarning(null);
    setShowPeriodModal(true);
    checkLiveClash(defaultTeacherId, targetDay, startVal, endVal, periodIdVal);
  };

  const openEditPeriod = (slot: TimetableSlot) => {
    const matched = resolvePeriodForSlot(schoolPeriods, slot);
    const periodIdVal = slot.period_id || matched?.id || "";
    const periodLabelVal = slot.period_label || matched?.label || "";
    const startVal = matched?.start_time || slot.start_time;
    const endVal = matched?.end_time || slot.end_time;

    setEditingPeriod(slot);
    setPeriodFormData({
      day_of_week: slot.day_of_week,
      period_id: periodIdVal,
      period_label: periodLabelVal,
      start_time: startVal,
      end_time: endVal,
      subject: slot.subject,
      teacher_id: slot.teacher_id,
    });
    setClashWarning(null);
    setShowPeriodModal(true);
    checkLiveClash(slot.teacher_id, slot.day_of_week, startVal, endVal, periodIdVal, slot.id);
  };

  const handleSavePeriod = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser || !selectedTimetableClass) return;

    if (!periodFormData.subject.trim()) {
      setClashWarning(
        isRtl
          ? "براہ کرم اسکول کے مضامین کی فہرست میں سے کوئی مضمون منتخب کریں۔"
          : "Please select a configured Subject from the dropdown before saving."
      );
      return;
    }

    if (!periodFormData.period_id && teachingPeriods.length > 0) {
      setClashWarning(
        isRtl
          ? "براہ کرم اسکول کے طے شدہ تدریسی پیریڈز میں سے کوئی ایک منتخب کریں۔"
          : "Please select a configured Teaching Period from the dropdown."
      );
      return;
    }

    let teacherIdToUse = periodFormData.teacher_id;
    if (!teacherIdToUse) {
      const teachers = staffList.filter((s) => s.role === "TEACHER" && (s.status || "ACTIVE") === "ACTIVE");
      if (teachers.length > 0) {
        teacherIdToUse = teachers[0].id;
      }
    }
    if (!teacherIdToUse) {
      setClashWarning(
        isRtl
          ? "کوئی فعال استاد دستیاب نہیں ہے۔ براہ کرم پہلے اسٹاف ٹیب سے استاد شامل کریں۔"
          : "No active teacher found. Please add or activate a teacher in the Staff tab first."
      );
      return;
    }

    const res = saveTimetableSlot(currentUser.school_id, {
      id: editingPeriod?.id,
      class_id: selectedTimetableClass,
      teacher_id: teacherIdToUse,
      day_of_week: periodFormData.day_of_week,
      period_id: periodFormData.period_id || undefined,
      period_label: periodFormData.period_label || undefined,
      start_time: periodFormData.start_time,
      end_time: periodFormData.end_time,
      subject: periodFormData.subject,
    });

    if (!res.success) {
      setClashWarning(res.error || "Timetable conflict detected for this period.");
      return;
    }

    setShowPeriodModal(false);
    setEditingPeriod(null);
    setClashWarning(null);
    notify({
      title: "Timetable Slot Saved",
      title_ur: "ٹائم ٹیبل پیریڈ محفوظ",
      message: `${periodFormData.period_label ? `${periodFormData.period_label} — ` : ""}${periodFormData.subject} for ${periodFormData.day_of_week} (${formatTime12h(periodFormData.start_time)} – ${formatTime12h(periodFormData.end_time)}) saved.`,
      message_ur: `ٹائم ٹیبل کا پیریڈ کامیابی سے محفوظ ہو گیا۔`,
      type: "SUCCESS",
      category: "TIMETABLE",
      target_role: "PRINCIPAL",
    });
    setTimetableActionNotice("✓ Period scheduled successfully in weekly timetable.");
    setTimeout(() => setTimetableActionNotice(null), 4000);
    refreshTimetable(selectedTimetableClass);
  };

  const handleDeletePeriod = (slotId: string) => {
    if (!currentUser) return;
    deleteTimetableSlot(slotId, currentUser.school_id);
    setTimetableActionNotice("✓ Period removed from timetable.");
    setTimeout(() => setTimetableActionNotice(null), 3000);
    refreshTimetable(selectedTimetableClass);
  };

  // School Profile -> Periods Configuration Handlers
  const handleAddDraftPeriod = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser || !newPeriodSlot.label.trim()) return;
    if (timeToMinutes(newPeriodSlot.end_time) <= timeToMinutes(newPeriodSlot.start_time)) {
      setProfileNotice(
        isRtl ? "اختتام کا وقت آغاز کے وقت سے بعد ہونا چاہیے۔" : "End time must be after start time."
      );
      setTimeout(() => setProfileNotice(null), 4000);
      return;
    }
    const created: SchoolPeriod = {
      id: `prd-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
      school_id: currentUser.school_id,
      label: newPeriodSlot.label.trim(),
      type: newPeriodSlot.type,
      start_time: newPeriodSlot.start_time,
      end_time: newPeriodSlot.end_time,
      order: draftPeriods.length + 1,
    };
    setDraftPeriods((prev) => [...prev, created]);
    setPeriodsDirty(true);
    setNewPeriodSlot((prev) => {
      const nextStartMins = timeToMinutes(prev.end_time);
      const nextEndMins = Math.min(23 * 60 + 55, nextStartMins + 40);
      const fmt24 = (m: number) =>
        `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
      return {
        ...prev,
        label: "",
        start_time: prev.end_time,
        end_time: fmt24(nextEndMins),
      };
    });
  };

  const handleUpdateDraftPeriod = (
    id: string,
    patch: Partial<Pick<SchoolPeriod, "label" | "type" | "start_time" | "end_time">>
  ) => {
    setDraftPeriods((prev) => prev.map((p) => (p.id === id ? { ...p, ...patch } : p)));
    setPeriodsDirty(true);
  };

  const handleMoveDraftPeriod = (index: number, direction: -1 | 1) => {
    const targetIdx = index + direction;
    if (targetIdx < 0 || targetIdx >= draftPeriods.length) return;
    setDraftPeriods((prev) => {
      const copy = [...prev];
      const [moved] = copy.splice(index, 1);
      copy.splice(targetIdx, 0, moved);
      return copy.map((p, idx) => ({ ...p, order: idx + 1 }));
    });
    setPeriodsDirty(true);
  };

  const handleDeleteDraftPeriod = (id: string) => {
    setDraftPeriods((prev) =>
      prev.filter((p) => p.id !== id).map((p, idx) => ({ ...p, order: idx + 1 }))
    );
    setPeriodsDirty(true);
  };

  const handleAutoGeneratePeriods = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) return;
    const generated = autoGenerateSchoolPeriods(currentUser.school_id, autoGenConfig);
    setDraftPeriods(generated);
    setPeriodsDirty(true);
    setShowAutoGenPanel(false);
    setProfileNotice(
      isRtl
        ? "✓ پیریڈز خودکار طور پر تیار ہو گئے۔ محفوظ کرنے کے لیے Save Periods پر کلک کریں۔"
        : `✓ Generated ${generated.length} schedule slots. Review below and click Save Periods to apply.`
    );
    setTimeout(() => setProfileNotice(null), 5000);
  };

  const handleSavePeriodsConfig = () => {
    if (!currentUser) return;
    const invalid = draftPeriods.find(
      (p) => !p.label.trim() || timeToMinutes(p.end_time) <= timeToMinutes(p.start_time)
    );
    if (invalid) {
      setProfileNotice(
        isRtl
          ? `براہ کرم "${invalid.label || "Slot"}" کا درست نام اور وقت درج کریں۔`
          : `Please ensure "${invalid.label || "Period"}" has a label and End Time after Start Time.`
      );
      setTimeout(() => setProfileNotice(null), 5000);
      return;
    }

    const saved = saveSchoolPeriods(currentUser.school_id, draftPeriods);
    setSchoolPeriods(saved);
    setDraftPeriods(saved);
    setPeriodsDirty(false);
    refreshTimetable(selectedTimetableClass);

    notify({
      title: "School Periods Updated",
      title_ur: "اسکول پیریڈز محفوظ ہو گئے",
      message: `${saved.filter((p) => p.type === "TEACHING").length} teaching periods & ${
        saved.filter((p) => p.type !== "TEACHING").length
      } break/assembly slots saved.`,
      message_ur: "اسکول کے تمام پیریڈز اور وقفہ کے اوقات کامیابی سے محفوظ ہو گئے۔",
      type: "SUCCESS",
      category: "TIMETABLE",
      target_role: "PRINCIPAL",
    });
    setProfileNotice(
      isRtl
        ? "✓ اسکول کے پیریڈز اور اوقات کامیابی سے محفوظ ہو گئے!"
        : "✓ School periods & break schedule saved and synced!"
    );
    setTimeout(() => setProfileNotice(null), 4000);
  };

  // School Profile -> Subjects Directory Handlers
  const handleSaveSubject = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) return;
    setSubjectFormError(null);

    const res = subjectFormData.id
      ? updateSchoolSubject(currentUser.school_id, subjectFormData.id, {
          name: subjectFormData.name,
          code: subjectFormData.code,
          grade_scope: subjectFormData.grade_scope,
        })
      : addSchoolSubject(currentUser.school_id, {
          name: subjectFormData.name,
          code: subjectFormData.code,
          grade_scope: subjectFormData.grade_scope,
        });

    if (!res.success || !res.subjects) {
      setSubjectFormError(res.error || "Unable to save subject.");
      return;
    }

    const wasEdit = !!subjectFormData.id;
    setSchoolSubjects(res.subjects);
    setSubjectFormData({ name: "", code: "", grade_scope: "" });
    setProfileNotice(
      isRtl
        ? wasEdit
          ? `✓ "${res.subject?.name}" مضمون اپ ڈیٹ ہو گیا۔`
          : `✓ "${res.subject?.name}" مضمون اسکول کی فہرست میں شامل کر دیا گیا۔`
        : wasEdit
        ? `✓ Updated subject "${res.subject?.name}" and synced across dropdowns.`
        : `✓ Added subject "${res.subject?.name}" to your school directory.`
    );
    setTimeout(() => setProfileNotice(null), 4000);
  };

  const handleEditSubject = (subj: SchoolSubject) => {
    setSubjectFormError(null);
    setSubjectFormData({
      id: subj.id,
      name: subj.name,
      code: subj.code || "",
      grade_scope: subj.grade_scope || "",
    });
  };

  const handleCancelEditSubject = () => {
    setSubjectFormError(null);
    setSubjectFormData({ name: "", code: "", grade_scope: "" });
  };

  const handleQuickAddCommonSubjects = () => {
    if (!currentUser) return;
    setSubjectFormError(null);
    const existingNames = new Set(schoolSubjects.map((s) => s.name.trim().toLowerCase()));
    const toAdd = COMMON_SUBJECT_PRESETS.filter((p) => !existingNames.has(p.name.toLowerCase()));

    if (toAdd.length === 0) {
      setProfileNotice(
        isRtl
          ? "تمام عام مضامین پہلے سے آپ کے اسکول کی فہرست میں موجود ہیں۔"
          : "All common school subjects are already added to your directory."
      );
      setTimeout(() => setProfileNotice(null), 4000);
      return;
    }

    let updated = [...schoolSubjects];
    for (const preset of toAdd) {
      const res = addSchoolSubject(currentUser.school_id, {
        name: preset.name,
        code: preset.code,
        grade_scope: "",
      });
      if (res.success && res.subjects) {
        updated = res.subjects;
      }
    }
    setSchoolSubjects(updated);
    setProfileNotice(
      isRtl
        ? `✓ ${toAdd.length} عام مضامین فوری طور پر شامل کر دیے گئے۔`
        : `✓ Quick-added ${toAdd.length} common school subjects to your directory.`
    );
    setTimeout(() => setProfileNotice(null), 4500);
  };

  const handleRequestDeleteSubject = (subj: SchoolSubject) => {
    if (!currentUser) return;
    const usage = getSubjectUsageCount(currentUser.school_id, subj.name);
    const usageWarning =
      usage.totalCount > 0
        ? isRtl
          ? `انتباہ: "${subj.name}" اس وقت ${usage.timetableCount} ٹائم ٹیبل پیریڈز اور ${usage.examMarksCount} امتحانی نمبرات کے ریکارڈ میں استعمال ہو رہا ہے۔ حذف کرنے سے یہ فعال ڈراپ ڈاؤن سے ہٹ جائے گا، جبکہ پرانا ریکارڈ محفوظ رہے گا۔`
          : `Warning: "${subj.name}" is currently referenced in ${usage.timetableCount} timetable period(s) and ${usage.examMarksCount} exam mark record(s). Deleting it removes it from all dropdowns while safely keeping existing historical records intact.`
        : isRtl
        ? `کیا آپ واقعی "${subj.name}" کو اسکول کے مضامین کی فہرست سے حذف کرنا چاہتے ہیں؟`
        : `Remove "${subj.name}" from the School Subjects directory and all subject dropdowns?`;

    setConfirmDeleteModal({
      type: "SUBJECT",
      id: subj.id,
      title: isRtl ? `"${subj.name}" حذف کریں؟` : `Delete Subject "${subj.name}"?`,
      description: usageWarning,
    });
  };

  const refreshFees = (
    school_id: string,
    month: string,
    year: number,
    classFilter: string,
    statusFilter: "ALL" | "PAID" | "UNPAID" | "PENDING_VERIFICATION" | "REJECTED"
  ) => {
    const records = getFeeRecords(school_id, {
      month,
      year,
      class_id: classFilter !== "ALL" ? classFilter : undefined,
      status: statusFilter !== "ALL" ? statusFilter : undefined,
    });
    setFeeRecordsList(records);
    setOverviewMonthFees(getFeeRecords(school_id, { month, year }));
    setPendingVerificationsList(getPendingFeeVerifications(school_id));
    const summary = getFeeSummary(school_id, month, year);
    setFeeSummary(summary);
  };

  const liveFilterRef = useRef({
    feeMonth,
    feeYear,
    feeClassFilter,
    feeStatusFilter,
    staffAttendanceDate,
    selectedTimetableClass,
  });
  liveFilterRef.current = {
    feeMonth,
    feeYear,
    feeClassFilter,
    feeStatusFilter,
    staffAttendanceDate,
    selectedTimetableClass,
  };

  useEffect(() => {
    refreshAll();
    const handleLiveSync = () => {
      const user = getCurrentUser();
      if (!user) return;
      const f = liveFilterRef.current;
      const sch = getSchool(user.school_id);
      if (sch) setSchoolData(sch);
      setStats(getOverviewStats(user.school_id));
      setClassesList(getClasses(user.school_id));
      setStaffList(getStaff(user.school_id));
      setStudentsList(getStudents(user.school_id));
      setAnnouncementsList(getAnnouncements(user.school_id));
      refreshFees(user.school_id, f.feeMonth, f.feeYear, f.feeClassFilter, f.feeStatusFilter);
      setStaffAttendanceList(getStaffAttendance(user.school_id, f.staffAttendanceDate));
      setStaffAttendanceStats(getStaffAttendanceStats(user.school_id, f.staffAttendanceDate));
      setSchoolPeriods(getSchoolPeriods(user.school_id));
      setSchoolSubjects(getSchoolSubjects(user.school_id));
      if (f.selectedTimetableClass) {
        setTimetableSlots(getClassTimetable(user.school_id, f.selectedTimetableClass));
      }
      setSchoolAttendanceRecords(getSchoolAttendanceRecords(user.school_id));
      setSchoolStaffAttHistory(getSchoolStaffAttendanceRecords(user.school_id));
      setSchoolTimetableSlots(getTimetables(user.school_id));
    };

    const runHydrate = () => {
      const user = getCurrentUser();
      if (user?.school_id) {
        hydrateSchoolFromSupabase(user.school_id).then((changed) => {
          if (changed) handleLiveSync();
        });
      }
    };
    runHydrate();

    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") runHydrate();
    };

    window.addEventListener("attendlix:fees-updated", handleLiveSync);
    window.addEventListener("attendlix:attendance-updated", handleLiveSync);
    window.addEventListener("attendlix:periods-updated", handleLiveSync);
    window.addEventListener("attendlix:subjects-updated", handleLiveSync);
    window.addEventListener("attendlix:announcements-updated", handleLiveSync);
    window.addEventListener("attendlix:students-updated", handleLiveSync);
    window.addEventListener("attendlix:classes-updated", handleLiveSync);
    window.addEventListener("attendlix:staff-updated", handleLiveSync);
    window.addEventListener("attendlix:timetable-updated", handleLiveSync);
    window.addEventListener("attendlix:staff-attendance-updated", handleLiveSync);
    window.addEventListener("attendlix:school-updated", handleLiveSync);
    window.addEventListener("attendlix:hydrated", handleLiveSync);
    window.addEventListener("focus", runHydrate);
    document.addEventListener("visibilitychange", handleVisibilityChange);
    window.addEventListener("storage", handleLiveSync);
    return () => {
      window.removeEventListener("attendlix:fees-updated", handleLiveSync);
      window.removeEventListener("attendlix:attendance-updated", handleLiveSync);
      window.removeEventListener("attendlix:periods-updated", handleLiveSync);
      window.removeEventListener("attendlix:subjects-updated", handleLiveSync);
      window.removeEventListener("attendlix:announcements-updated", handleLiveSync);
      window.removeEventListener("attendlix:students-updated", handleLiveSync);
      window.removeEventListener("attendlix:classes-updated", handleLiveSync);
      window.removeEventListener("attendlix:staff-updated", handleLiveSync);
      window.removeEventListener("attendlix:timetable-updated", handleLiveSync);
      window.removeEventListener("attendlix:staff-attendance-updated", handleLiveSync);
      window.removeEventListener("attendlix:school-updated", handleLiveSync);
      window.removeEventListener("attendlix:hydrated", handleLiveSync);
      window.removeEventListener("focus", runHydrate);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      window.removeEventListener("storage", handleLiveSync);
    };
  }, []);

  // Handle Fee Filter changes
  useEffect(() => {
    if (currentUser) {
      refreshFees(currentUser.school_id, feeMonth, feeYear, feeClassFilter, feeStatusFilter);
    }
  }, [feeMonth, feeYear, feeClassFilter, feeStatusFilter]);

  const handleLogout = () => {
    logout();
    router.push("/login");
  };

  const copyToClipboard = (text: string, key: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2500);
  };

  const formatWhatsAppUrl = (phone: string, message: string) => {
    const clean = normalizePakistaniPhone(phone);
    return `https://wa.me/${clean}?text=${encodeURIComponent(message)}`;
  };

  // 1-Click Fee Actions
  const handleConfirmPayment = () => {
    if (!markPaidModal || !currentUser) return;
    updateFeeStatus(markPaidModal.record.id, "PAID", markPaidModal.method, markPaidModal.txnId, currentUser.school_id);
    notify({
      title: "Fee Payment Recorded",
      title_ur: "فیس ادائیگی درج",
      message: `PKR ${markPaidModal.record.amount} marked as PAID for ${markPaidModal.record.student_name} via ${markPaidModal.method}.`,
      message_ur: `${markPaidModal.record.student_name} کی فیس وصولی ریکارڈ ہو گئی۔`,
      type: "SUCCESS",
      category: "FEE",
      target_role: "PRINCIPAL",
    });
    setFeeActionNotice(`✓ Fee marked as PAID via ${markPaidModal.method} for ${markPaidModal.record.student_name}!`);
    setMarkPaidModal(null);
    if (currentUser) {
      refreshFees(currentUser.school_id, feeMonth, feeYear, feeClassFilter, feeStatusFilter);
    }
    setTimeout(() => setFeeActionNotice(null), 5000);
  };

  const handleApproveVerification = (rec: FeeRecord) => {
    if (!currentUser) return;
    const approved = approveFeeVerification(currentUser.school_id, rec.id, currentUser.name);
    if (!approved) return;

    notify({
      title: "Fee Payment Approved",
      title_ur: "فیس ادائیگی منظور کر لی گئی",
      message: `Approved PKR ${(rec.amount || 0).toLocaleString()} for ${rec.student_name} (${rec.month} ${rec.year}). Marked as PAID.`,
      message_ur: `${rec.student_name} کی ${rec.month} کی فیس منظور اور ادا شدہ قرار دے دی گئی۔`,
      type: "SUCCESS",
      category: "FEE",
      target_role: "PRINCIPAL",
    });
    notify({
      title: "Fee Payment Approved! 🎉",
      title_ur: "فیس ادائیگی کی تصدیق ہو گئی! 🎉",
      message: `Your payment of PKR ${(rec.amount || 0).toLocaleString()} for ${rec.month} ${rec.year} has been verified & approved. Receipt is now ready.`,
      message_ur: `آپ کی ${rec.month} ${rec.year} کی فیس منظور ہو گئی ہے۔ رسید ڈاؤن لوڈ کے لیے تیار ہے۔`,
      type: "SUCCESS",
      category: "FEE",
      target_role: "STUDENT_PARENT",
    });

    setFeeActionNotice(
      `✓ Approved payment for ${rec.student_name} (${rec.month} ${rec.year}) — marked as PAID.`
    );
    refreshFees(currentUser.school_id, feeMonth, feeYear, feeClassFilter, feeStatusFilter);
    setTimeout(() => setFeeActionNotice(null), 5000);
  };

  const handleConfirmRejectVerification = () => {
    if (!currentUser || !rejectFeeModal) return;
    const rec = rejectFeeModal.record;
    const rejected = rejectFeeVerification(
      currentUser.school_id,
      rec.id,
      rejectFeeModal.reason,
      currentUser.name
    );
    if (!rejected) return;

    notify({
      title: "Fee Submission Rejected",
      title_ur: "فیس درخواست مسترد",
      message: `Rejected fee submission for ${rec.student_name} (${rec.month} ${rec.year}). Student can re-submit.`,
      message_ur: `${rec.student_name} کی فیس تصدیق کی درخواست مسترد کر دی گئی۔`,
      type: "WARNING",
      category: "FEE",
      target_role: "PRINCIPAL",
    });
    notify({
      title: "Fee Verification Not Approved",
      title_ur: "فیس کی تصدیق مسترد",
      message: `Your fee submission for ${rec.month} ${rec.year} was not approved.${
        rejectFeeModal.reason ? ` Reason: ${rejectFeeModal.reason}` : ""
      } Please check details and re-submit.`,
      message_ur: `${rec.month} ${rec.year} کی فیس تصدیق نہ ہو سکی۔ براہ کرم تفصیلات چیک کر کے دوبارہ جمع کروائیں۔`,
      type: "WARNING",
      category: "FEE",
      target_role: "STUDENT_PARENT",
    });

    setFeeActionNotice(
      `Fee submission for ${rec.student_name} (${rec.month} ${rec.year}) rejected — student notified to re-submit.`
    );
    setRejectFeeModal(null);
    refreshFees(currentUser.school_id, feeMonth, feeYear, feeClassFilter, feeStatusFilter);
    setTimeout(() => setFeeActionNotice(null), 5000);
  };

  const handleRevertFeeToUnpaid = (recordId: string) => {
    if (!currentUser) return;
    updateFeeStatus(recordId, "UNPAID", undefined, undefined, currentUser.school_id);
    setFeeActionNotice("Fee status reverted to UNPAID.");
    refreshFees(currentUser.school_id, feeMonth, feeYear, feeClassFilter, feeStatusFilter);
    setTimeout(() => setFeeActionNotice(null), 4000);
  };

  const handleGenerateMonthVouchers = () => {
    if (!currentUser) return;
    const res = generateMonthlyFeeVouchers(
      currentUser.school_id,
      feeMonth,
      feeYear,
      feeClassFilter !== "ALL" ? feeClassFilter : undefined
    );
    refreshFees(currentUser.school_id, feeMonth, feeYear, feeClassFilter, feeStatusFilter);
    if (res.createdCount > 0) {
      notify({
        title: "Monthly Fee Vouchers Issued",
        title_ur: "ماہانہ فیس واؤچر جاری کر دیے گئے",
        message: `Generated ${res.createdCount} new fee voucher(s) for ${feeMonth} ${feeYear}.`,
        message_ur: `${feeMonth} ${feeYear} کے لیے ${res.createdCount} نئے فیس واؤچر جاری کر دیے گئے۔`,
        type: "SUCCESS",
        category: "FEE",
        target_role: "PRINCIPAL",
      });
      setFeeActionNotice(
        isRtl
          ? `✓ ${feeMonth} ${feeYear} کے لیے ${res.createdCount} نئے فیس واؤچر جاری ہو گئے۔`
          : `✓ Generated ${res.createdCount} new fee voucher(s) for ${feeMonth} ${feeYear}.`
      );
    } else {
      setFeeActionNotice(
        isRtl
          ? `تمام فعال طلباء کے ${feeMonth} ${feeYear} کے واؤچر پہلے سے موجود ہیں۔`
          : `All active students already have vouchers for ${feeMonth} ${feeYear}.`
      );
    }
    setTimeout(() => setFeeActionNotice(null), 5000);
  };

  const handleSendWhatsAppReminder = (rec: FeeRecord) => {
    const rawPhone = rec.parent_whatsapp || "";
    const cleanPhone = normalizePakistaniPhone(rawPhone);

    if (!cleanPhone || cleanPhone.length < 10) {
      notify({
        title: "Missing WhatsApp Number",
        title_ur: "واٹس ایپ نمبر درج نہیں",
        message: `No valid parent WhatsApp number found for ${rec.student_name}. Please update contact in Student Admissions.`,
        message_ur: `${rec.student_name} کے والدین کا درست واٹس ایپ نمبر محفوظ نہیں ہے۔ براہ کرم داخلہ ریکارڈ میں فون درج کریں۔`,
        type: "WARNING",
        category: "FEE",
        target_role: "PRINCIPAL",
      });
      return;
    }

    const url = getFeeReminderWhatsAppUrl({
      studentName: rec.student_name || "Student",
      parentPhone: cleanPhone,
      schoolName: schoolData?.name || "School",
      month: rec.month,
      year: rec.year,
      amount: rec.amount || 0,
      className: rec.class_name ? `${rec.class_name} (${rec.section || "A"})` : undefined,
      rollNo: rec.roll_no,
      paymentPhone: schoolData?.jazzcash_number || schoolData?.easypaisa_number || schoolData?.phone,
      bankInfo: schoolData?.bank_account_number
        ? `${schoolData?.bank_name || "Bank"}: ${schoolData.bank_account_number}`
        : undefined,
    });

    window.open(url, "_blank", "noopener,noreferrer");

    notify({
      title: "Fee Reminder Sent",
      title_ur: "فیس یاد دہانی بھیجی گئی",
      message: `WhatsApp fee reminder link opened for ${rec.student_name}'s parents.`,
      message_ur: `${rec.student_name} کے والدین کو فیس کا پیغام تیار کر دیا گیا۔`,
      type: "SUCCESS",
      category: "FEE",
      target_role: "PRINCIPAL",
    });
  };

  // Form Handlers
  const handleAddClass = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) return;
    setAddClassError(null);

    const cleanName = newClassName.trim();
    const cleanSection = newClassSection.trim().toUpperCase();
    if (!cleanName || !cleanSection) {
      setAddClassError(
        isRtl
          ? "براہ کرم کلاس کا نام اور سیکشن درج کریں۔"
          : "Please enter a valid Class Name and Section."
      );
      return;
    }
    const duplicate = classesList.find(
      (c) =>
        c.name.trim().toLowerCase() === cleanName.toLowerCase() &&
        c.section.trim().toUpperCase() === cleanSection
    );
    if (duplicate) {
      setAddClassError(
        isRtl
          ? `${duplicate.name} (Section ${duplicate.section}) پہلے سے موجود ہے۔`
          : `${duplicate.name} (Section ${duplicate.section}) already exists in this school.`
      );
      return;
    }

    addClass(currentUser.school_id, cleanName, cleanSection, newClassTeacher);
    notify({
      title: "Class Created",
      title_ur: "نئی کلاس شامل کی گئی",
      message: `${cleanName} (${cleanSection}) added to school classes.`,
      message_ur: `${cleanName} کلاس کامیابی سے شامل کر دی گئی۔`,
      type: "SUCCESS",
      category: "SYSTEM",
      target_role: "PRINCIPAL",
    });
    setClassActionNotice({
      type: "success",
      message: isRtl
        ? `✓ ${cleanName} (سیکشن ${cleanSection}) شامل کر دی گئی۔`
        : `✓ Added ${cleanName} (Section ${cleanSection}) to Classes & Sections.`,
    });
    setTimeout(() => setClassActionNotice(null), 4000);
    setNewClassName("");
    setNewClassSection("A");
    setNewClassTeacher("");
    setAddClassError(null);
    setShowClassModal(false);
    refreshAll();
  };

  const openClassProfile = (cls: SchoolClass) => {
    setSelectedClassProfileId(cls.id);
    setClassRosterSearchQuery("");
    setClassRosterStatusFilter("ALL");
    setClassRosterPage(1);
    setSelectedRosterIds([]);
    setRosterBulkStatusTarget("ACTIVE");
    const otherClasses = classesList.filter((c) => c.id !== cls.id);
    setRosterBulkTargetClassId(otherClasses[0]?.id || "");
  };

  const openEditClassModal = (cls: SchoolClass) => {
    setEditClassError(null);
    setEditingClassModal({
      id: cls.id,
      name: cls.name,
      section: cls.section,
      class_teacher_name:
        cls.class_teacher_name && cls.class_teacher_name !== "Unassigned"
          ? cls.class_teacher_name
          : "",
    });
  };

  const handleSaveEditClass = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser || !editingClassModal) return;
    setEditClassError(null);

    const res = updateClass(currentUser.school_id, editingClassModal.id, {
      name: editingClassModal.name,
      section: editingClassModal.section,
      class_teacher_name: editingClassModal.class_teacher_name,
    });
    if (!res.success || !res.classItem) {
      setEditClassError(res.error || "Unable to update class.");
      return;
    }

    notify({
      title: "Class Updated",
      title_ur: "کلاس کی تفصیلات اپ ڈیٹ ہو گئیں",
      message: `${res.classItem.name} (Section ${res.classItem.section}) updated successfully.`,
      message_ur: `${res.classItem.name} کی معلومات اپ ڈیٹ کر دی گئیں۔`,
      type: "SUCCESS",
      category: "SYSTEM",
      target_role: "PRINCIPAL",
    });
    setClassActionNotice({
      type: "success",
      message: isRtl
        ? `✓ ${res.classItem.name} (سیکشن ${res.classItem.section}) اپ ڈیٹ ہو گئی۔`
        : `✓ Updated ${res.classItem.name} (Section ${res.classItem.section}).`,
    });
    setTimeout(() => setClassActionNotice(null), 4000);
    setEditingClassModal(null);
    refreshAll();
  };

  const handleRequestDeleteClass = (cls: SchoolClass) => {
    if (!currentUser) return;
    const enrolledCount = studentsList.filter((s) => s.class_id === cls.id).length;
    if (enrolledCount > 0) {
      setBlockedDeleteClassModal({ classItem: cls, enrolledCount });
      return;
    }

    setConfirmDeleteModal({
      type: "CLASS",
      id: cls.id,
      title: isRtl
        ? `کیا ${cls.name} (سیکشن ${cls.section}) حذف کریں؟`
        : `Delete ${cls.name} (Section ${cls.section})?`,
      description: isRtl
        ? `یہ خالی کلاس اور اس کا ٹائم ٹیبل ہمیشہ کے لیے حذف ہو جائے گا۔`
        : `This empty class has 0 enrolled students. Confirm to permanently remove ${cls.name} (Section ${cls.section}) from your school.`,
    });
  };

  const openEditStudentModal = (st: Student) => {
    setEditStudentError(null);
    setEditingStudentModal({
      id: st.id,
      name: st.name,
      roll_no: st.roll_no,
      parent_whatsapp: st.parent_whatsapp || "",
      monthly_fee: typeof st.monthly_fee === "number" ? st.monthly_fee : 4500,
      status: (st.status as AccountStatus) || "ACTIVE",
      status_note: st.status_note || "",
    });
  };

  const handleSaveEditStudent = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser || !editingStudentModal) return;
    setEditStudentError(null);

    const res = updateStudentDetails(currentUser.school_id, editingStudentModal.id, {
      name: editingStudentModal.name,
      roll_no: editingStudentModal.roll_no,
      parent_whatsapp: editingStudentModal.parent_whatsapp,
      monthly_fee: Number(editingStudentModal.monthly_fee) || 0,
      status: editingStudentModal.status,
      status_note: editingStudentModal.status_note,
    });
    if (!res.success || !res.student) {
      setEditStudentError(res.error || "Unable to update student record.");
      return;
    }

    if (selectedStudentForProfile?.id === res.student.id) {
      setSelectedStudentForProfile(res.student);
    }
    notify({
      title: "Student Profile Updated",
      title_ur: "طالب علم کا پروفائل اپ ڈیٹ ہو گیا",
      message: `${res.student.name} (Roll #${res.student.roll_no}) updated — Status: ${res.student.status || "ACTIVE"}.`,
      message_ur: `${res.student.name} کی معلومات اور اسٹیٹس محفوظ کر دیا گیا۔`,
      type: "SUCCESS",
      category: "ADMISSION",
      target_role: "PRINCIPAL",
    });
    setClassActionNotice({
      type: "success",
      message: isRtl
        ? `✓ ${res.student.name} کی معلومات اور اسٹیٹس اپ ڈیٹ ہو گئیں۔`
        : `✓ Updated ${res.student.name} (Roll #${res.student.roll_no}) — Status: ${res.student.status || "ACTIVE"}.`,
    });
    setTimeout(() => setClassActionNotice(null), 4000);
    setEditingStudentModal(null);
    refreshAll();
  };

  const openTransferStudentModal = (st: Student) => {
    setTransferStudentError(null);
    const otherClass = classesList.find((c) => c.id !== st.class_id);
    setTransferStudentModal({
      student: st,
      targetClassId: otherClass?.id || "",
      newRollNo: st.roll_no,
    });
  };

  const handleConfirmSingleStudentTransfer = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser || !transferStudentModal) return;
    setTransferStudentError(null);

    if (!transferStudentModal.targetClassId) {
      setTransferStudentError(
        isRtl
          ? "براہ کرم منتقلی کے لیے کوئی دوسری کلاس منتخب کریں۔"
          : "Please select a destination class/section."
      );
      return;
    }

    const res = transferStudentToClass(
      currentUser.school_id,
      transferStudentModal.student.id,
      transferStudentModal.targetClassId,
      transferStudentModal.newRollNo
    );
    if (!res.success || !res.student) {
      setTransferStudentError(res.error || "Unable to transfer student.");
      return;
    }

    setSelectedRosterIds((prev) => prev.filter((id) => id !== transferStudentModal.student.id));
    notify({
      title: "Student Transferred",
      title_ur: "طالب علم منتقل ہو گیا",
      message: `${res.student.name} moved to ${res.targetClassName}.`,
      message_ur: `${res.student.name} کو نئی کلاس میں منتقل کر دیا گیا۔`,
      type: "SUCCESS",
      category: "ADMISSION",
      target_role: "PRINCIPAL",
    });
    setClassActionNotice({
      type: "success",
      message: isRtl
        ? `✓ ${res.student.name} کو ${res.targetClassName} میں منتقل کر دیا گیا۔`
        : `✓ Transferred ${res.student.name} to ${res.targetClassName}.`,
    });
    setTimeout(() => setClassActionNotice(null), 4500);
    setTransferStudentModal(null);
    refreshAll();
  };

  const handleRosterBulkTransfer = () => {
    if (!currentUser || selectedRosterIds.length === 0 || !rosterBulkTargetClassId) return;
    const res = bulkPromoteStudents(
      currentUser.school_id,
      selectedRosterIds,
      rosterBulkTargetClassId
    );
    if (res.success) {
      notify({
        title: "Students Transferred",
        title_ur: "طلباء منتقل ہو گئے",
        message: `${res.promotedCount} student(s) transferred to ${res.targetClassName}.`,
        message_ur: `${res.promotedCount} طلباء کو کامیابی سے منتقل کر دیا گیا۔`,
        type: "SUCCESS",
        category: "ADMISSION",
        target_role: "PRINCIPAL",
      });
      setClassActionNotice({
        type: "success",
        message: isRtl
          ? `✓ ${res.promotedCount} طلباء کو ${res.targetClassName} میں منتقل کر دیا گیا۔`
          : `✓ Transferred ${res.promotedCount} student(s) to ${res.targetClassName}.`,
      });
      setTimeout(() => setClassActionNotice(null), 5000);
      setSelectedRosterIds([]);
      refreshAll();
    }
  };

  const handleRosterBulkStatusUpdate = (nextStatus: AccountStatus) => {
    if (!currentUser || selectedRosterIds.length === 0) return;
    const res = bulkUpdateStudentStatus(currentUser.school_id, selectedRosterIds, nextStatus);
    if (res.success) {
      const statusLabel =
        nextStatus === "ACTIVE"
          ? isRtl
            ? "فعال"
            : "Active"
          : nextStatus === "SUSPENDED"
          ? isRtl
            ? "معطل"
            : "Suspended"
          : isRtl
          ? "غیر فعال"
          : "Inactive";
      notify({
        title: "Student Statuses Updated",
        title_ur: "طلباء کا اسٹیٹس اپ ڈیٹ ہو گیا",
        message: `${res.updatedCount} student(s) set to ${nextStatus}.`,
        message_ur: `${res.updatedCount} طلباء کا اسٹیٹس ${statusLabel} کر دیا گیا۔`,
        type: nextStatus === "ACTIVE" ? "SUCCESS" : "WARNING",
        category: "ADMISSION",
        target_role: "PRINCIPAL",
      });
      setClassActionNotice({
        type: "success",
        message: isRtl
          ? `✓ ${res.updatedCount} طلباء کا اسٹیٹس "${statusLabel}" پر سیٹ کر دیا گیا۔`
          : `✓ Updated ${res.updatedCount} student(s) to ${statusLabel}.`,
      });
      setTimeout(() => setClassActionNotice(null), 5000);
      setSelectedRosterIds([]);
      refreshAll();
    }
  };

  const renderRosterStudentStatusBadge = (status?: AccountStatus) => {
    const val: AccountStatus = (status as AccountStatus) || "ACTIVE";
    if (val === "SUSPENDED") {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-50 text-rose-700 border border-rose-200 whitespace-nowrap">
          <span className="w-1.5 h-1.5 rounded-full bg-rose-500 flex-shrink-0" />
          <span>{isRtl ? "معطل" : "Suspended"}</span>
        </span>
      );
    }
    if (val === "INACTIVE") {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-800 border border-amber-200 whitespace-nowrap">
          <span className="w-1.5 h-1.5 rounded-full bg-amber-500 flex-shrink-0" />
          <span>{isRtl ? "غیر فعال" : "Inactive"}</span>
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 whitespace-nowrap">
        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 flex-shrink-0" />
        <span>{isRtl ? "فعال" : "Active"}</span>
      </span>
    );
  };

  const handleAddStaff = (e: React.FormEvent): boolean => {
    e.preventDefault();
    if (!currentUser) return false;
    setStaffFormError(null);
    const cleanName = staffFormData.name.trim();
    if (!cleanName) {
      setStaffFormError(isRtl ? "براہ کرم پورا نام درج کریں۔" : "Please enter staff member full name.");
      return false;
    }
    const creds = addStaff(currentUser.school_id, {
      ...staffFormData,
      name: cleanName,
      phone: staffFormData.phone.trim(),
      email: staffFormData.email.trim(),
    });
    notify({
      title: "Staff Member Added",
      title_ur: "نیا اسٹاف ممبر شامل کیا گیا",
      message: `${cleanName} (${staffFormData.role}) onboarded with ID ${creds.staff.identifier}.`,
      message_ur: `${cleanName} کا اکاؤنٹ بن گیا۔`,
      type: "SUCCESS",
      category: "STAFF",
      target_role: "PRINCIPAL",
    });
    setCreatedStaffCreds(creds);
    setStaffFormData({ name: "", phone: "", role: "TEACHER", email: "" });
    refreshAll();
    return true;
  };

  const handleAddStudent = (e: React.FormEvent): boolean => {
    e.preventDefault();
    if (!currentUser) return false;
    setStudentFormError(null);
    const cleanName = studentFormData.name.trim();
    const cleanRoll = studentFormData.roll_no.trim();
    const cleanPhone = studentFormData.parent_whatsapp.trim();
    if (!cleanName || !cleanRoll || !cleanPhone || !studentFormData.class_id) {
      setStudentFormError(
        isRtl
          ? "براہ کرم طالب علم کا نام، رول نمبر، کلاس اور والدین کا واٹس ایپ نمبر درج کریں۔"
          : "Please complete student name, roll number, class selection, and parent WhatsApp."
      );
      return false;
    }
    const creds = addStudent(currentUser.school_id, {
      ...studentFormData,
      name: cleanName,
      roll_no: cleanRoll,
      parent_whatsapp: cleanPhone,
      monthly_fee: Number(studentFormData.monthly_fee) || 4500,
    });
    notify({
      title: "Student Admitted",
      title_ur: "نیا طالب علم داخل ہو گیا",
      message: `${cleanName} enrolled in ${classesList.find((c) => c.id === studentFormData.class_id)?.name || "Class"} (Roll #${cleanRoll}, ID: ${creds.student.student_id}).`,
      message_ur: `${cleanName} کا داخلہ کامیابی سے مکمل ہو گیا۔`,
      type: "SUCCESS",
      category: "ADMISSION",
      target_role: "PRINCIPAL",
    });
    setCreatedStudentCreds(creds);
    setStudentFormData((prev) => ({
      ...prev,
      name: "",
      roll_no: "",
      parent_whatsapp: "",
      monthly_fee: 4500,
    }));
    refreshAll();
    return true;
  };

  const handleQuickAdjustFee = (recordId: string, delta: number) => {
    if (!currentUser) return;
    adjustFeeRecordAmount(recordId, delta, currentUser.school_id);
    refreshFees(currentUser.school_id, feeMonth, feeYear, feeClassFilter, feeStatusFilter);
    setFeeActionNotice(
      delta >= 0
        ? `✓ Added PKR ${delta.toLocaleString()} late fine to voucher.`
        : `✓ Applied PKR ${Math.abs(delta).toLocaleString()} concession discount.`
    );
    setTimeout(() => setFeeActionNotice(null), 4000);
  };

  const handleCustomFeeSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!adjustFeeModal || !currentUser) return;
    updateFeeRecordAmount(adjustFeeModal.record.id, adjustFeeModal.amount, currentUser.school_id);
    setFeeActionNotice(
      `✓ Updated fee amount to PKR ${Number(adjustFeeModal.amount || 0).toLocaleString()} for ${adjustFeeModal.record.student_name}.`
    );
    setAdjustFeeModal(null);
    refreshFees(currentUser.school_id, feeMonth, feeYear, feeClassFilter, feeStatusFilter);
    setTimeout(() => setFeeActionNotice(null), 4000);
  };

  const handleSendAnnouncement = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser || !announcementForm.title || !announcementForm.content) return;
    const newAnn = addAnnouncement(currentUser.school_id, announcementForm);
    notify({
      title: "Announcement Broadcast",
      title_ur: "نیا اعلان جاری کیا گیا",
      message: `"${newAnn.title}" broadcasted to ${newAnn.audience} with WhatsApp fallback.`,
      message_ur: `اعلان کامیابی سے تمام متعلقہ افراد تک پہنچا دیا گیا۔`,
      type: "INFO",
      category: "ANNOUNCEMENT",
      target_role: "PRINCIPAL",
    });
    setAnnouncementSentNotice(
      `✓ Announcement broadcasted (${newAnn.priority} priority)! Triggered automatic WhatsApp fallback to ${newAnn.recipients_count} recipients.`
    );
    setAnnouncementForm({
      title: "",
      content: "",
      audience: "ALL",
      priority: "NORMAL",
      class_name: "",
    });
    refreshAll();
    setTimeout(() => setAnnouncementSentNotice(null), 6000);
  };

  const handleSaveProfile = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!currentUser) return;
    const updated = updateSchoolProfile(currentUser.school_id, {
      ...profileForm,
      late_fee_amount: Number(profileForm.late_fee_amount) || 0,
    });
    if (updated) {
      setSchoolData(updated);
      notify({
        title: "School Profile Saved",
        title_ur: "اسکول پروفائل محفوظ",
        message: "School timings, contact info, and payment settings updated successfully.",
        message_ur: "اسکول کے اوقات اور معلومات کامیابی سے محفوظ ہو گئیں۔",
        type: "SUCCESS",
        category: "SYSTEM",
        target_role: "PRINCIPAL",
      });
      setProfileNotice(t.profileUpdatedSuccess || "✓ School profile & settings updated successfully!");
      setTimeout(() => setProfileNotice(null), 4000);
    }
  };

  const isAccountant = currentUser?.role === "ACCOUNTANT";

  // Tab definitions based on role
  const availableTabs = isAccountant
    ? [
        { id: "fees", label: "Fee Management & Payments", icon: CreditCard },
        { id: "settings", label: t.tabSettings || "Settings", icon: Settings },
      ]
    : [
        { id: "overview", label: t.tabOverview || "Overview", icon: TrendingUp },
        { id: "classes", label: t.tabClasses || "Classes & Sections", icon: BookOpen },
        { id: "timetable", label: t.tabTimetable || "Timetable", icon: Clock },
        { id: "staff", label: t.tabStaff || "Staff Management", icon: Users },
        { id: "staff-attendance", label: t.tabStaffAttendance || "Staff Attendance", icon: CalendarCheck },
        { id: "students", label: t.tabStudents || "Student Admissions", icon: UserPlus },
        { id: "fees", label: t.tabFees || "Fee Management", icon: CreditCard },
        { id: "announcements", label: t.tabAnnouncements || "Announcements & WhatsApp", icon: MessageSquare },
        { id: "profile", label: t.tabSchoolProfile || "School Profile", icon: Building2 },
        { id: "settings", label: t.tabSettings || "Settings", icon: Settings },
      ];

  return (
    <DashboardShell
      currentUser={currentUser}
      schoolName={schoolData?.name || "Beacon Grammar School"}
      schoolCity={schoolData?.city || "Lahore"}
      tenantId={currentUser?.school_id}
      navItems={availableTabs}
      activeTab={activeTab}
      onTabChange={(tabId) => setActiveTab(tabId as any)}
      onLogout={handleLogout}
    >
      {/* ========================================================================= */}
      {/* TAB 1: OVERVIEW (PRINCIPAL ONLY — SHOWSTOPPING EMERALD EXECUTIVE VIEW) */}
      {/* ========================================================================= */}
        {activeTab === "overview" && !isAccountant && (() => {
          const firstName = currentUser?.name?.split(" ")[0] || (isRtl ? "پرنسپل" : "Dr.");
          const todayStr = getTodayDateStr();
          const liveDateLabel = new Date().toLocaleDateString(isRtl ? "ur-PK" : "en-PK", {
            weekday: "short",
            day: "numeric",
            month: "short",
            year: "numeric",
          });

          const activeStudentsCount = studentsList.filter(
            (s) => (s.status || "ACTIVE") === "ACTIVE"
          ).length;
          const totalStudentsCount = stats?.totalStudents || studentsList.length || 0;
          const teachersOnly = staffList.filter((s) => s.role === "TEACHER");
          const teachersCount = teachersOnly.length || stats?.totalTeachers || 0;
          const teacherCheckedInToday = staffAttendanceList.filter(
            (r) => r.user_role === "TEACHER" && (r.status === "PRESENT" || r.status === "LATE")
          ).length;
          const totalEnrolledCount = classesList.reduce(
            (acc, c) => acc + (c.student_count || 0),
            0
          );
          const feeCollectedPKR = feeSummary?.totalCollectedPKR || 0;
          const feePendingPKR = feeSummary?.totalPendingPKR || 0;
          const feeExpectedPKR = feeCollectedPKR + feePendingPKR;
          const feeRecoveryPct =
            feeExpectedPKR > 0 ? Math.round((feeCollectedPKR / feeExpectedPKR) * 100) : 0;

          const activeBar =
            hoveredChartIdx !== null && attendanceChartData.bars[hoveredChartIdx]
              ? attendanceChartData.bars[hoveredChartIdx]
              : null;

          return (
            <div className="space-y-5 sm:space-y-6">
              {/* 1. Executive Header + Tactile Primary Actions */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3.5">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h1 className="text-2xl sm:text-[26px] font-extrabold text-slate-900 tracking-tight">
                      {isRtl ? `السلام علیکم، ${firstName}!` : `Assalam-o-Alaikum, ${firstName}!`}
                    </h1>
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-50 border border-emerald-200/80 text-[#064E3B] text-[11px] font-bold">
                      <span className="w-1.5 h-1.5 rounded-full bg-[#10B981]" aria-hidden="true" />
                      <span>{isRtl ? "لائیو کیمپس" : "Live Campus"}</span>
                    </span>
                  </div>
                  <p className="text-xs sm:text-sm text-slate-500 mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5">
                    <span className="font-medium text-slate-700">
                      {schoolData?.name || "Beacon Grammar School"}
                    </span>
                    <span className="text-slate-300" aria-hidden="true">•</span>
                    <span>{schoolData?.city || "Lahore"}</span>
                    <span className="text-slate-300" aria-hidden="true">•</span>
                    <span className="font-semibold text-[#047857]">{liveDateLabel}</span>
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2.5 flex-shrink-0">
                  <button
                    type="button"
                    onClick={() => setShowStudentModal(true)}
                    className="bg-white hover:bg-emerald-50/70 text-slate-800 border border-slate-200 hover:border-[#047857]/40 rounded-xl px-4 py-2.5 min-h-[44px] text-xs sm:text-sm font-semibold shadow-2xs inline-flex items-center gap-2 transition-all active:scale-[0.98] cursor-pointer"
                  >
                    <UserPlus className="w-4 h-4 text-[#047857] flex-shrink-0" />
                    <span>{isRtl ? "داخلہ طالب علم" : "+ Admit Student"}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab("fees")}
                    className="bg-gradient-to-r from-[#064E3B] to-[#047857] hover:from-[#053E2F] hover:to-[#064E3B] text-white rounded-xl px-4 py-2.5 min-h-[44px] text-xs sm:text-sm font-semibold shadow-sm inline-flex items-center gap-2 transition-all active:scale-[0.98] cursor-pointer"
                  >
                    <CreditCard className="w-4 h-4 text-emerald-200 flex-shrink-0" />
                    <span>{isRtl ? "فیس رجسٹر" : "Fee Register"}</span>
                  </button>
                </div>
              </div>

              {/* 2. High-Impact KPI Strip (Hero Emerald Students Card + 3 Mint-Accented Cards, Zero Sparklines) */}
              <div className="grid grid-cols-2 xl:grid-cols-4 gap-3.5 sm:gap-4">
                {/* KPI 1 (HERO): Students */}
                <button
                  type="button"
                  onClick={() => setActiveTab("students")}
                  className="relative overflow-hidden bg-gradient-to-br from-[#064E3B] via-[#055841] to-[#047857] text-white border border-emerald-400/25 rounded-2xl p-4 sm:p-5 text-start shadow-sm hover:shadow-md transition-all active:scale-[0.99] flex flex-col justify-between gap-3 cursor-pointer min-h-[132px] group"
                >
                  <div className="flex items-center justify-between gap-2 w-full">
                    <span className="text-[11px] sm:text-xs font-semibold uppercase tracking-wider text-emerald-100/90">
                      {isRtl ? "کل طلبہ" : "Total Students"}
                    </span>
                    <span className="w-9 h-9 rounded-xl bg-white/15 border border-white/15 text-emerald-100 flex items-center justify-center flex-shrink-0">
                      <GraduationCap className="w-4 h-4" />
                    </span>
                  </div>
                  <div className="text-3xl sm:text-4xl font-black text-white tabular-nums tracking-tight leading-none">
                    {totalStudentsCount}
                  </div>
                  <div className="flex items-center justify-between gap-1.5 w-full text-[11px] sm:text-xs pt-1">
                    <span className="px-2.5 py-0.5 rounded-full bg-white/15 border border-white/15 text-emerald-50 font-semibold tabular-nums truncate">
                      {activeStudentsCount} {isRtl ? "فعال طلبہ" : "Active"}
                    </span>
                    <span className="font-semibold text-emerald-100 inline-flex items-center gap-0.5 flex-shrink-0 group-hover:translate-x-0.5 rtl:group-hover:-translate-x-0.5 transition-transform">
                      <span className="hidden sm:inline">{isRtl ? "داخلے" : "Students"}</span>
                      <ChevronRight className="w-3.5 h-3.5 rtl:rotate-180" />
                    </span>
                  </div>
                </button>

                {/* KPI 2: Teachers */}
                <button
                  type="button"
                  onClick={() => setActiveTab("staff")}
                  className="bg-white hover:bg-emerald-50/35 border border-slate-200/80 hover:border-[#10B981]/60 rounded-2xl p-4 sm:p-5 text-start shadow-2xs transition-all active:scale-[0.99] flex flex-col justify-between gap-3 cursor-pointer min-h-[132px] group"
                >
                  <div className="flex items-center justify-between gap-2 w-full">
                    <span className="text-[11px] sm:text-xs font-semibold uppercase tracking-wider text-slate-500">
                      {isRtl ? "اساتذہ" : "Teachers"}
                    </span>
                    <span className="w-9 h-9 rounded-xl bg-emerald-50 border border-emerald-100 text-[#047857] flex items-center justify-center flex-shrink-0">
                      <UserCheck className="w-4 h-4" />
                    </span>
                  </div>
                  <div className="text-2xl sm:text-3xl font-extrabold text-slate-900 tabular-nums tracking-tight leading-none">
                    {teachersCount}
                  </div>
                  <div className="flex items-center justify-between gap-1.5 w-full text-[11px] sm:text-xs pt-1 border-t border-slate-100">
                    <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-[#064E3B] font-semibold tabular-nums truncate">
                      {teacherCheckedInToday}/{teachersCount} {isRtl ? "چیک ان" : "checked in"}
                    </span>
                    <span className="font-semibold text-[#047857] inline-flex items-center gap-0.5 flex-shrink-0 group-hover:underline">
                      <span className="hidden sm:inline">{isRtl ? "اسٹاف" : "Faculty"}</span>
                      <ChevronRight className="w-3.5 h-3.5 rtl:rotate-180" />
                    </span>
                  </div>
                </button>

                {/* KPI 3: Classes & Sections */}
                <button
                  type="button"
                  onClick={() => setActiveTab("classes")}
                  className="bg-white hover:bg-emerald-50/35 border border-slate-200/80 hover:border-[#10B981]/60 rounded-2xl p-4 sm:p-5 text-start shadow-2xs transition-all active:scale-[0.99] flex flex-col justify-between gap-3 cursor-pointer min-h-[132px] group"
                >
                  <div className="flex items-center justify-between gap-2 w-full">
                    <span className="text-[11px] sm:text-xs font-semibold uppercase tracking-wider text-slate-500">
                      {isRtl ? "کلاسز اور سیکشنز" : "Classes & Sections"}
                    </span>
                    <span className="w-9 h-9 rounded-xl bg-emerald-50 border border-emerald-100 text-[#047857] flex items-center justify-center flex-shrink-0">
                      <BookOpen className="w-4 h-4" />
                    </span>
                  </div>
                  <div className="text-2xl sm:text-3xl font-extrabold text-slate-900 tabular-nums tracking-tight leading-none">
                    {classesList.length || 0}
                  </div>
                  <div className="flex items-center justify-between gap-1.5 w-full text-[11px] sm:text-xs pt-1 border-t border-slate-100">
                    <span className="text-slate-600 font-semibold tabular-nums truncate">
                      {totalEnrolledCount} {isRtl ? "طلباء درج" : "enrolled"}
                    </span>
                    <span className="font-semibold text-[#047857] inline-flex items-center gap-0.5 flex-shrink-0 group-hover:underline">
                      <span className="hidden sm:inline">{isRtl ? "انتظام" : "Classes"}</span>
                      <ChevronRight className="w-3.5 h-3.5 rtl:rotate-180" />
                    </span>
                  </div>
                </button>

                {/* KPI 4: Monthly Fee Collection */}
                <button
                  type="button"
                  onClick={() => setActiveTab("fees")}
                  className="bg-white hover:bg-emerald-50/35 border border-slate-200/80 hover:border-[#10B981]/60 rounded-2xl p-4 sm:p-5 text-start shadow-2xs transition-all active:scale-[0.99] flex flex-col justify-between gap-3 cursor-pointer min-h-[132px] group"
                >
                  <div className="flex items-center justify-between gap-2 w-full">
                    <span className="text-[11px] sm:text-xs font-semibold uppercase tracking-wider text-slate-500 truncate">
                      {isRtl ? `${feeMonth} فیس` : `${feeMonth} Fees`}
                    </span>
                    <span className="w-9 h-9 rounded-xl bg-emerald-50 border border-emerald-100 text-[#064E3B] flex items-center justify-center flex-shrink-0">
                      <CreditCard className="w-4 h-4" />
                    </span>
                  </div>
                  <div
                    dir="ltr"
                    className="text-xl sm:text-2xl font-extrabold text-[#064E3B] tabular-nums tracking-tight leading-none"
                  >
                    PKR {feeCollectedPKR.toLocaleString()}
                  </div>
                  <div className="flex items-center justify-between gap-1.5 w-full text-[11px] sm:text-xs pt-1 border-t border-slate-100">
                    <span className="text-slate-600 font-semibold tabular-nums truncate">
                      <strong className="text-[#047857]">{feeRecoveryPct}%</strong> •{" "}
                      <span dir="ltr">PKR {feePendingPKR.toLocaleString()}</span> {isRtl ? "باقی" : "due"}
                    </span>
                    <span className="font-semibold text-[#047857] inline-flex items-center gap-0.5 flex-shrink-0 group-hover:underline">
                      <span className="hidden sm:inline">{isRtl ? "رجسٹر" : "Register"}</span>
                      <ChevronRight className="w-3.5 h-3.5 rtl:rotate-180" />
                    </span>
                  </div>
                </button>
              </div>

              {/* 3. Main Two-Column Executive Workspace */}
              <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
                {/* LEFT / PRIMARY COLUMN: Centerpiece Interactive Chart + Classroom Distribution */}
                <div className="xl:col-span-8 space-y-5">
                  {/* Centerpiece Interactive Attendance Analytics Card */}
                  <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs p-4 sm:p-6 space-y-4">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="flex items-start gap-3 min-w-0">
                        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#064E3B] to-[#047857] text-white flex items-center justify-center shadow-2xs flex-shrink-0">
                          <BarChart3 className="w-5 h-5" />
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <h2 className="font-extrabold text-slate-900 text-base sm:text-lg tracking-tight">
                              {isRtl ? "حاضری کا تفصیلی جائزہ" : "Attendance Analytics"}
                            </h2>
                            {attendanceChartData.totalRecords > 0 && (
                              <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-[#064E3B] border border-emerald-200 text-[11px] font-bold tabular-nums">
                                {attendanceChartData.overallPresentPct}% {isRtl ? "حاضری" : "Present"}
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                            {attendanceChartData.totalRecords > 0 ? (
                              isRtl ? (
                                <>
                                  {attendanceChartData.totalPresent} حاضر • {attendanceChartData.totalAbsent} غیر حاضر (
                                  {attendanceChartData.totalRecords} کل ریکارڈز)
                                </>
                              ) : (
                                <>
                                  {attendanceChartData.totalPresent} present • {attendanceChartData.totalAbsent} absent
                                  across {attendanceChartData.totalRecords} records
                                </>
                              )
                            ) : isRtl ? (
                              "اس دورانیے کے لیے کوئی حاضری ریکارڈ نہیں ملا۔"
                            ) : (
                              "No attendance records logged in this window."
                            )}
                          </p>
                        </div>
                      </div>

                      {/* Interactive Dropdown Filters: Timeframe + Class */}
                      <div className="flex items-center gap-2 flex-wrap sm:flex-nowrap flex-shrink-0">
                        <div className="relative">
                          <select
                            value={chartTimeframe}
                            onChange={(e) => {
                              setChartTimeframe(e.target.value as "WEEKLY" | "MONTHLY");
                              setHoveredChartIdx(null);
                            }}
                            aria-label={isRtl ? "مدت منتخب کریں" : "Select timeframe"}
                            className="appearance-none ps-3.5 pe-9 py-2 min-h-[44px] text-xs font-bold bg-[#F8FAFC] hover:bg-emerald-50/50 text-slate-800 rounded-xl border border-slate-200 hover:border-[#047857]/40 focus:outline-none focus:ring-2 focus:ring-[#10B981]/25 transition-colors cursor-pointer"
                          >
                            <option value="WEEKLY">{isRtl ? "ہفتہ وار" : "Weekly"}</option>
                            <option value="MONTHLY">{isRtl ? "ماہانہ" : "Monthly"}</option>
                          </select>
                          <ChevronDown className="w-3.5 h-3.5 text-[#047857] absolute right-2.5 rtl:right-auto rtl:left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                        </div>

                        <div className="relative">
                          <select
                            value={chartClassFilter}
                            onChange={(e) => {
                              setChartClassFilter(e.target.value);
                              setHoveredChartIdx(null);
                            }}
                            aria-label={isRtl ? "کلاس منتخب کریں" : "Select class"}
                            className="appearance-none ps-3.5 pe-9 py-2 min-h-[44px] max-w-[190px] text-xs font-bold bg-[#F8FAFC] hover:bg-emerald-50/50 text-slate-800 rounded-xl border border-slate-200 hover:border-[#047857]/40 focus:outline-none focus:ring-2 focus:ring-[#10B981]/25 transition-colors cursor-pointer truncate"
                          >
                            <option value="ALL">{isRtl ? "تمام کلاسز" : "All Classes"}</option>
                            {classesList.map((cls) => (
                              <option key={cls.id} value={cls.id}>
                                {cls.name} ({cls.section})
                              </option>
                            ))}
                          </select>
                          <ChevronDown className="w-3.5 h-3.5 text-[#047857] absolute right-2.5 rtl:right-auto rtl:left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                        </div>
                      </div>
                    </div>

                    {/* Framed Chart Plot Area */}
                    <div className="rounded-2xl bg-[#F8FAFC]/85 border border-slate-200/70 p-3 sm:p-4">
                      <div className="flex items-stretch gap-2.5">
                        {/* Y-Axis Percentage Scale */}
                        <div className="hidden sm:flex flex-col justify-between text-[10px] font-mono font-semibold text-slate-400 tabular-nums pb-8 pt-7 select-none">
                          <span>100%</span>
                          <span>75%</span>
                          <span>50%</span>
                          <span>25%</span>
                          <span>0%</span>
                        </div>

                        <div className="relative flex-1 overflow-visible">
                          <div className="relative h-56 sm:h-60 flex items-end gap-2 sm:gap-3.5 pt-7 pb-8 px-1">
                            {/* Crisp Dashed Percentage Gridlines */}
                            <div
                              className="pointer-events-none absolute inset-x-0 top-7 bottom-8 flex flex-col justify-between"
                              aria-hidden="true"
                            >
                              <div className="border-t border-dashed border-slate-200/90 w-full" />
                              <div className="border-t border-dashed border-slate-200/70 w-full" />
                              <div className="border-t border-dashed border-slate-200/90 w-full" />
                              <div className="border-t border-dashed border-slate-200/70 w-full" />
                              <div className="border-t border-slate-300/90 w-full" />
                            </div>

                            {attendanceChartData.bars.map((bar, idx) => {
                              const isSelected = hoveredChartIdx === idx;
                              const hasData = bar.studentTotal > 0;
                              const totalBars = attendanceChartData.bars.length;
                              const tooltipPosClass =
                                idx <= 1
                                  ? "start-0"
                                  : idx >= totalBars - 2
                                  ? "end-0"
                                  : "left-1/2 -translate-x-1/2";

                              return (
                                <div
                                  key={bar.key}
                                  className="relative flex-1 min-w-0 h-full flex flex-col justify-end items-center"
                                  onMouseEnter={() => setHoveredChartIdx(idx)}
                                  onMouseLeave={() => setHoveredChartIdx((prev) => (prev === idx ? null : prev))}
                                >
                                  {/* Floating Rich Emerald Tooltip on Hover / Tap */}
                                  {isSelected && (
                                    <div
                                      className={`absolute bottom-full mb-1.5 z-30 w-44 sm:w-60 max-w-[calc(100vw-3rem)] p-3 rounded-xl bg-[#064E3B] text-white shadow-lg border border-emerald-400/25 text-xs text-start pointer-events-auto ${tooltipPosClass}`}
                                    >
                                      <div className="font-bold text-white flex items-center justify-between gap-2 pb-1.5 border-b border-emerald-400/20">
                                        <span className="truncate">{bar.tooltipTitle}</span>
                                        <button
                                          type="button"
                                          onClick={(e) => {
                                            e.stopPropagation();
                                            setHoveredChartIdx(null);
                                          }}
                                          className="text-emerald-200 hover:text-white text-xs min-w-[32px] min-h-[32px] flex items-center justify-center cursor-pointer sm:hidden"
                                          aria-label="Close tooltip"
                                        >
                                          ✕
                                        </button>
                                      </div>

                                      <div className="grid grid-cols-2 gap-2 py-2 tabular-nums">
                                        <div>
                                          <span className="text-emerald-200/80 text-[10px] block">
                                            {isRtl ? "حاضر %" : "Present %"}
                                          </span>
                                          <span className="font-extrabold text-[#10B981] text-sm">
                                            {hasData ? `${bar.presentPct}%` : "—"}
                                          </span>
                                        </div>
                                        <div>
                                          <span className="text-emerald-200/80 text-[10px] block">
                                            {isRtl ? "غیر حاضر %" : "Absent %"}
                                          </span>
                                          <span className="font-extrabold text-rose-300 text-sm">
                                            {hasData ? `${bar.absentPct}%` : "—"}
                                          </span>
                                        </div>
                                        <div>
                                          <span className="text-emerald-200/80 text-[10px] block">
                                            {isRtl ? "طلبہ" : "Students"}
                                          </span>
                                          <span className="font-bold text-white">
                                            {bar.studentPresent} / {bar.studentTotal}
                                          </span>
                                        </div>
                                        <div>
                                          <span className="text-emerald-200/80 text-[10px] block">
                                            {isRtl ? "اسٹاف" : "Staff"}
                                          </span>
                                          <span className="font-bold text-white">
                                            {bar.staffPresent} / {bar.staffTotal}
                                          </span>
                                        </div>
                                      </div>

                                      <button
                                        type="button"
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          if (bar.dateStr) {
                                            setSelectedOverviewDate(bar.dateStr);
                                          }
                                          setActiveTab("classes");
                                        }}
                                        className="w-full mt-0.5 pt-1.5 border-t border-emerald-400/20 text-[11px] font-bold text-emerald-200 hover:text-white inline-flex items-center justify-between cursor-pointer"
                                      >
                                        <span>{isRtl ? "کلاس رول کال کھولیں" : "Open Class Roll-Calls"}</span>
                                        <ChevronRight className="w-3.5 h-3.5 rtl:rotate-180" />
                                      </button>
                                    </div>
                                  )}

                                  {/* Interactive Bar Column */}
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setHoveredChartIdx((prev) => (prev === idx ? null : idx));
                                      if (bar.dateStr) {
                                        setSelectedOverviewDate(bar.dateStr);
                                      }
                                    }}
                                    onFocus={() => setHoveredChartIdx(idx)}
                                    className="relative z-10 w-full h-full flex flex-col justify-end items-center gap-1 cursor-pointer focus:outline-none group"
                                    aria-label={`${bar.tooltipTitle}: ${
                                      hasData ? `${bar.presentPct}% present, ${bar.absentPct}% absent` : "No records"
                                    }`}
                                  >
                                    <span
                                      dir="ltr"
                                      className={`text-[10px] sm:text-[11px] font-mono font-bold tabular-nums transition-colors ${
                                        isSelected ? "text-[#064E3B]" : "text-slate-600"
                                      }`}
                                    >
                                      {hasData ? `${bar.presentPct}%` : "—"}
                                    </span>

                                    {/* Thick Rounded Emerald + Contrast Absent Bars */}
                                    <div
                                      className={`w-full max-w-[54px] flex-1 rounded-t-xl px-1 flex items-end justify-center gap-1 transition-all border ${
                                        isSelected
                                          ? "bg-emerald-100/70 border-[#10B981]/60 ring-2 ring-[#10B981]/20"
                                          : "bg-white/75 border-transparent group-hover:bg-emerald-50/70"
                                      }`}
                                    >
                                      {/* Present Bar (Signature Emerald Gradient) */}
                                      <div
                                        className={`w-3.5 sm:w-5 rounded-t-lg transition-all duration-200 ${
                                          hasData
                                            ? isSelected
                                              ? "bg-gradient-to-t from-[#047857] to-[#10B981]"
                                              : "bg-gradient-to-t from-[#064E3B] via-[#047857] to-[#10B981]"
                                            : "bg-slate-200"
                                        }`}
                                        style={{
                                          height: hasData
                                            ? `${Math.max(bar.presentPct, bar.presentPct > 0 ? 10 : 4)}%`
                                            : "5px",
                                        }}
                                      />
                                      {/* Absent Contrast Bar */}
                                      <div
                                        className={`w-2 sm:w-3 rounded-t-md transition-all duration-200 ${
                                          hasData && bar.absentPct > 0
                                            ? "bg-gradient-to-t from-rose-500 to-rose-400"
                                            : "bg-slate-200/70"
                                        }`}
                                        style={{
                                          height:
                                            hasData && bar.absentPct > 0
                                              ? `${Math.max(bar.absentPct, 8)}%`
                                              : "5px",
                                        }}
                                      />
                                    </div>

                                    <span
                                      className={`absolute bottom-0 inset-x-0 text-center text-[10px] sm:text-[11px] font-semibold truncate px-1 py-0.5 rounded-md transition-colors ${
                                        isSelected
                                          ? "bg-[#064E3B] text-white font-bold"
                                          : "text-slate-600"
                                      }`}
                                    >
                                      {bar.shortLabel}
                                    </span>
                                  </button>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Pinned Inspection Strip + Legend & Quick Drill-down Links */}
                    <div className="pt-1 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-xs">
                      <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-600 font-medium">
                        <span className="inline-flex items-center gap-1.5">
                          <span className="w-2.5 h-2.5 rounded-xs bg-gradient-to-t from-[#064E3B] to-[#10B981]" />
                          <span>{isRtl ? "حاضری %" : "Present %"}</span>
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <span className="w-2.5 h-2.5 rounded-xs bg-rose-500" />
                          <span>{isRtl ? "غیر حاضری %" : "Absent %"}</span>
                        </span>
                        {activeBar ? (
                          <span className="px-2.5 py-1 rounded-lg bg-emerald-50 text-[#064E3B] border border-emerald-200/80 font-semibold tabular-nums">
                            {activeBar.tooltipTitle}: {activeBar.presentPct}% ({activeBar.studentPresent}/
                            {activeBar.studentTotal} {isRtl ? "طلبہ" : "students"} • {activeBar.staffPresent}/
                            {activeBar.staffTotal} {isRtl ? "اسٹاف" : "staff"})
                          </span>
                        ) : (
                          <span className="text-slate-400">
                            {isRtl ? "تفصیل کے لیے بار پر ٹیپ یا ہوور کریں" : "Hover or tap a bar to inspect"}
                          </span>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-2 flex-shrink-0">
                        <button
                          type="button"
                          onClick={() => setActiveTab("classes")}
                          className="min-h-[44px] px-2.5 text-xs font-bold text-[#064E3B] hover:text-[#047857] hover:underline inline-flex items-center gap-1 cursor-pointer"
                        >
                          <span>{isRtl ? "کلاس رول کال" : "Class Roll-Calls"}</span>
                          <ChevronRight className="w-3.5 h-3.5 rtl:rotate-180" />
                        </button>
                        <span className="text-slate-300">•</span>
                        <button
                          type="button"
                          onClick={() => setActiveTab("staff-attendance")}
                          className="min-h-[44px] px-2.5 text-xs font-bold text-slate-600 hover:text-[#064E3B] hover:underline inline-flex items-center gap-1 cursor-pointer"
                        >
                          <span>{isRtl ? "اسٹاف لاگ" : "Staff Log"}</span>
                          <ChevronRight className="w-3.5 h-3.5 rtl:rotate-180" />
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Classroom Distribution Card (Capped at 10 entries) */}
                  <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs p-4 sm:p-5 space-y-3.5">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <h3 className="font-bold text-slate-900 text-sm sm:text-base">
                          {isRtl ? "کلاس روم کی تقسیم" : "Classroom Distribution"}
                        </h3>
                        <p className="text-xs text-slate-500">
                          {isRtl
                            ? "فعال کلاس سیکشنز، مقررہ اساتذہ اور آج کی رول کال صورتحال"
                            : "Active class sections, in-charge teachers, and today's roll-call status."}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setActiveTab("classes")}
                        className="min-h-[44px] px-2.5 text-xs font-bold text-[#064E3B] hover:text-[#047857] hover:underline inline-flex items-center gap-1 cursor-pointer flex-shrink-0"
                      >
                        <span>{isRtl ? "کلاسز کا انتظام" : "Manage Classes"}</span>
                        <ChevronRight className="w-3.5 h-3.5 rtl:rotate-180" />
                      </button>
                    </div>

                    {classesList.length === 0 ? (
                      <div className="p-8 text-center text-xs text-slate-400 bg-[#F8FAFC] rounded-xl border border-slate-200/80">
                        {isRtl
                          ? "ابھی کوئی کلاس نہیں بنائی گئی۔ کلاسز شامل کرنے کے لیے 'کلاسز کا انتظام' پر کلک کریں۔"
                          : "No classes created yet. Click 'Manage Classes' to configure your grades."}
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                        {classesList.slice(0, 10).map((c) => {
                          const rawTeacher = (c.class_teacher_name || "").replace(/\s*\(.*?\)\s*/g, "").trim();
                          const hasTeacher = !!rawTeacher && rawTeacher.toLowerCase() !== "unassigned";
                          const isPendingToday = pendingRollCallClasses.some((p) => p.id === c.id);

                          return (
                            <div
                              key={c.id}
                              className="p-3.5 rounded-xl border border-slate-200/80 bg-[#F8FAFC]/70 hover:bg-white hover:border-[#10B981]/50 transition-colors flex items-center justify-between gap-2.5"
                            >
                              <div className="min-w-0">
                                <div className="flex items-center gap-1.5">
                                  <span
                                    className={`w-2 h-2 rounded-full flex-shrink-0 ${
                                      isPendingToday ? "bg-amber-400" : "bg-[#10B981]"
                                    }`}
                                    title={
                                      isPendingToday
                                        ? isRtl
                                          ? "آج کی حاضری باقی"
                                          : "Roll-call pending today"
                                        : isRtl
                                        ? "آج کی حاضری مکمل"
                                        : "Roll-call marked today"
                                    }
                                  />
                                  <span className="font-bold text-slate-900 text-xs sm:text-sm truncate">
                                    {c.name} • {c.section}
                                  </span>
                                </div>
                                <div className="text-xs text-slate-500 mt-0.5 truncate">
                                  {isRtl ? "انچارج:" : "In-Charge:"}{" "}
                                  {hasTeacher ? (
                                    <button
                                      type="button"
                                      onClick={() => openStaffProfile(undefined, rawTeacher)}
                                      className="font-semibold text-[#064E3B] hover:text-[#047857] hover:underline underline-offset-2 cursor-pointer transition-colors"
                                    >
                                      {rawTeacher}
                                    </button>
                                  ) : (
                                    <span className="text-slate-400">{isRtl ? "غیر مقرر" : "Unassigned"}</span>
                                  )}
                                </div>
                              </div>

                              <span className="px-2.5 py-1 rounded-full bg-emerald-50 border border-emerald-200/80 text-[11px] font-bold text-[#064E3B] whitespace-nowrap flex-shrink-0 tabular-nums">
                                {c.student_count || 0} {isRtl ? "طلباء" : "Students"}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>

                {/* RIGHT / SECONDARY COLUMN: Interactive Mini Calendar Strip + Daily Operations/Schedule + Notice Board */}
                <div className="xl:col-span-4 space-y-5">
                  {/* 1. Interactive Mini Calendar Strip + Daily Schedule & Operations */}
                  <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs p-4 sm:p-5 space-y-4">
                    {/* Week / Month Navigation Header */}
                    <div className="flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2">
                          <span className="w-7 h-7 rounded-lg bg-emerald-50 text-[#064E3B] flex items-center justify-center flex-shrink-0">
                            <Calendar className="w-3.5 h-3.5" />
                          </span>
                          <span className="truncate">{calendarStripData.headerMonthLabel}</span>
                        </h3>
                      </div>

                      <div className="flex items-center gap-1 flex-shrink-0">
                        {selectedOverviewDate !== todayStr && (
                          <button
                            type="button"
                            onClick={() => {
                              setCalendarWeekOffset(0);
                              setSelectedOverviewDate(todayStr);
                            }}
                            className="px-2.5 py-1.5 min-h-[36px] rounded-lg bg-emerald-50 text-[#064E3B] hover:bg-emerald-100 border border-emerald-200/70 text-[11px] font-bold cursor-pointer"
                          >
                            {isRtl ? "آج" : "Today"}
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => setCalendarWeekOffset((w) => w - 1)}
                          className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl border border-slate-200 bg-white hover:bg-emerald-50/60 hover:border-[#047857]/40 text-slate-700 cursor-pointer transition-colors"
                          aria-label={isRtl ? "پچھلا ہفتہ" : "Previous week"}
                        >
                          <ChevronLeft className="w-4 h-4 rtl:rotate-180" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setCalendarWeekOffset((w) => w + 1)}
                          className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl border border-slate-200 bg-white hover:bg-emerald-50/60 hover:border-[#047857]/40 text-slate-700 cursor-pointer transition-colors"
                          aria-label={isRtl ? "اگلا ہفتہ" : "Next week"}
                        >
                          <ChevronRight className="w-4 h-4 rtl:rotate-180" />
                        </button>
                      </div>
                    </div>

                    {/* Clickable Sun–Sat Day Pills (Bold Emerald Selected State) */}
                    <div className="grid grid-cols-7 gap-1">
                      {calendarStripData.days.map((day) => {
                        const isSelected = selectedOverviewDate === day.dateStr;
                        return (
                          <button
                            key={day.dateStr}
                            type="button"
                            onClick={() => {
                              setSelectedOverviewDate(day.dateStr);
                              setHoveredChartIdx(null);
                            }}
                            className={`min-h-[56px] py-1.5 px-1 rounded-xl flex flex-col items-center justify-center gap-0.5 transition-all active:scale-95 cursor-pointer border ${
                              isSelected
                                ? "bg-gradient-to-b from-[#064E3B] to-[#047857] text-white border-[#064E3B] shadow-xs"
                                : day.isToday
                                ? "bg-emerald-50 text-[#064E3B] border-[#10B981]/60 font-bold"
                                : "bg-[#F8FAFC] text-slate-700 border-transparent hover:bg-emerald-50/50 hover:border-emerald-200/70"
                            }`}
                            aria-current={day.isToday ? "date" : undefined}
                          >
                            <span
                              className={`text-[10px] font-semibold truncate max-w-full ${
                                isSelected ? "text-emerald-100" : "text-slate-400"
                              }`}
                            >
                              {day.dayShort}
                            </span>
                            <span className="text-xs font-extrabold tabular-nums">{day.dayNum}</span>
                            <span
                              className={`w-1.5 h-1.5 rounded-full ${
                                day.hasActivity
                                  ? isSelected
                                    ? "bg-[#10B981]"
                                    : "bg-[#047857]"
                                  : "bg-transparent"
                              }`}
                              aria-hidden="true"
                            />
                          </button>
                        );
                      })}
                    </div>

                    {/* Operational Status for Selected Date */}
                    <div className="p-3.5 rounded-xl bg-[#F8FAFC] border border-slate-200/80 space-y-2.5">
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="font-bold text-slate-900">
                          {selectedDateOverview.formattedDate}
                        </span>
                        <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-[#064E3B] text-[10px] font-bold">
                          {isRtl ? "یومیہ آپریشنز" : "Daily Operations"}
                        </span>
                      </div>

                      <div className="space-y-1.5 text-xs">
                        {/* Staff Check-ins */}
                        <div className="flex items-center justify-between gap-2 py-1 border-b border-slate-200/60">
                          <span className="text-slate-600">
                            {isRtl ? "اسٹاف چیک ان:" : "Staff Check-Ins:"}
                          </span>
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-slate-900 tabular-nums">
                              {selectedDateOverview.staffStatsForDate.present +
                                selectedDateOverview.staffStatsForDate.late}
                              /{selectedDateOverview.staffStatsForDate.totalStaff}
                            </span>
                            <button
                              type="button"
                              onClick={() => setActiveTab("staff-attendance")}
                              className="text-[11px] font-bold text-[#064E3B] hover:underline cursor-pointer"
                            >
                              {isRtl ? "لاگ ›" : "Log ›"}
                            </button>
                          </div>
                        </div>

                        {/* Class Roll-Calls */}
                        <div className="flex items-center justify-between gap-2 py-1 border-b border-slate-200/60">
                          <span className="text-slate-600">
                            {isRtl ? "کلاس رول کال:" : "Class Roll-Calls:"}
                          </span>
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-slate-900 tabular-nums">
                              {selectedDateOverview.markedClassesCount}/{classesList.length}
                            </span>
                            <button
                              type="button"
                              onClick={() => setActiveTab("classes")}
                              className="text-[11px] font-bold text-[#064E3B] hover:underline cursor-pointer"
                            >
                              {isRtl ? "کلاسز ›" : "Classes ›"}
                            </button>
                          </div>
                        </div>

                        {/* Today's Fee Snapshot */}
                        <div className="flex items-center justify-between gap-2 py-1">
                          <span className="text-slate-600">
                            {isRtl ? "آج فیس وصولی:" : "Fee Cleared Today:"}
                          </span>
                          <div className="flex items-center gap-2">
                            <span dir="ltr" className="font-bold text-[#064E3B] tabular-nums">
                              PKR {todayFeePulse.todayCollectedPKR.toLocaleString()}
                            </span>
                            <button
                              type="button"
                              onClick={() => setActiveTab("fees")}
                              className="text-[11px] font-bold text-[#064E3B] hover:underline cursor-pointer"
                            >
                              {isRtl ? "فیس ›" : "Fees ›"}
                            </button>
                          </div>
                        </div>

                        {/* Unmarked Staff Quick Trigger (when viewing today) */}
                        {selectedOverviewDate === todayStr && unmarkedStaff.length > 0 && (
                          <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-slate-200/60">
                            <span className="text-amber-800 font-semibold text-[11px] tabular-nums">
                              {unmarkedStaff.length} {isRtl ? "اسٹاف غیر نشان زد" : "staff unmarked today"}
                            </span>
                            <button
                              type="button"
                              onClick={() => setShowUnmarkedStaffDrawer(!showUnmarkedStaffDrawer)}
                              className="text-[11px] font-bold text-amber-800 hover:underline cursor-pointer"
                            >
                              {showUnmarkedStaffDrawer
                                ? isRtl
                                  ? "چھپائیں"
                                  : "Hide"
                                : isRtl
                                ? "فوری حاضری"
                                : "Quick Mark"}
                            </button>
                          </div>
                        )}
                      </div>

                      {/* Expandable Unmarked Staff Quick Action */}
                      {showUnmarkedStaffDrawer && unmarkedStaff.length > 0 && (
                        <div className="pt-2 border-t border-slate-200/70 space-y-1.5">
                          {unmarkedStaff.slice(0, 10).map((staff) => (
                            <div
                              key={staff.id}
                              className="bg-white px-2.5 py-1.5 rounded-lg border border-slate-200/80 flex items-center justify-between gap-2"
                            >
                              <button
                                type="button"
                                onClick={() => openStaffProfile(staff.id, staff.name)}
                                className="font-semibold text-slate-900 text-xs truncate hover:text-[#064E3B] hover:underline cursor-pointer text-start"
                              >
                                {staff.name}
                              </button>
                              <button
                                type="button"
                                onClick={() => handleQuickStaffStatus(staff.id, "PRESENT")}
                                className="px-2.5 py-1 rounded bg-emerald-50 text-[#064E3B] hover:bg-emerald-100 text-[10px] font-bold border border-emerald-200 cursor-pointer flex-shrink-0"
                              >
                                {isRtl ? "حاضر" : "Mark Present"}
                              </button>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Daily Schedule / Periods Preview for Selected Weekday */}
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-slate-800">
                          {isRtl ? "اس دن کا شیڈول" : "Day Schedule & Periods"}
                        </span>
                        <button
                          type="button"
                          onClick={() => setActiveTab("timetable")}
                          className="text-xs font-bold text-[#064E3B] hover:text-[#047857] hover:underline inline-flex items-center gap-0.5 cursor-pointer min-h-[36px]"
                        >
                          <span>{isRtl ? "ٹائم ٹیبل" : "Timetable"}</span>
                          <ChevronRight className="w-3.5 h-3.5 rtl:rotate-180" />
                        </button>
                      </div>

                      {!selectedDateOverview.weekdayKey ? (
                        <div className="p-3 rounded-xl bg-[#F8FAFC] border border-slate-200/70 text-xs text-slate-500 text-center">
                          {isRtl
                            ? "اتوار — باقاعدہ کلاسز مقرر نہیں ہیں۔"
                            : "Sunday — No regular teaching periods scheduled."}
                        </div>
                      ) : selectedDateOverview.periodItems.length === 0 ? (
                        <div className="p-3 rounded-xl bg-[#F8FAFC] border border-slate-200/70 text-xs text-slate-500 text-center">
                          {isRtl ? "کوئی پیریڈ مقرر نہیں ہے۔" : "No periods configured yet."}
                        </div>
                      ) : (
                        <div className="divide-y divide-slate-100 border border-slate-200/80 rounded-xl overflow-hidden">
                          {selectedDateOverview.periodItems.map((slot) => (
                            <div
                              key={slot.id}
                              className={`px-3 py-2 flex items-center justify-between gap-2 text-xs ${
                                slot.type === "BREAK"
                                  ? "bg-amber-50/55 text-amber-900"
                                  : slot.type === "ASSEMBLY"
                                  ? "bg-emerald-50/45 text-[#064E3B]"
                                  : "bg-white text-slate-800"
                              }`}
                            >
                              <div className="min-w-0 flex items-center gap-2">
                                <span
                                  className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${
                                    slot.type === "BREAK"
                                      ? "bg-amber-500"
                                      : slot.type === "ASSEMBLY"
                                      ? "bg-[#10B981]"
                                      : "bg-[#064E3B]"
                                  }`}
                                />
                                <span className="font-semibold truncate">{slot.label}</span>
                                {slot.type === "TEACHING" && slot.classesCount > 0 && (
                                  <span className="text-[10px] text-slate-400 truncate hidden sm:inline">
                                    ({slot.classesCount} {isRtl ? "کلاسز" : "cls"})
                                  </span>
                                )}
                              </div>
                              <span
                                dir="ltr"
                                className="font-mono text-[11px] font-semibold text-slate-600 whitespace-nowrap flex-shrink-0 tabular-nums"
                              >
                                {formatTime12h(slot.start_time)}
                              </span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* 2. Live Notice Board Card */}
                  <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs p-4 sm:p-5 space-y-3.5">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2">
                        <span className="w-7 h-7 rounded-lg bg-emerald-50 text-[#064E3B] flex items-center justify-center flex-shrink-0">
                          <Bell className="w-3.5 h-3.5" />
                        </span>
                        <span>{isRtl ? "نوٹس بورڈ" : "Notice Board"}</span>
                      </h3>

                      {/* Filter Toggle: All / Urgent */}
                      <div className="inline-flex p-0.5 rounded-xl bg-slate-100 border border-slate-200/70">
                        <button
                          type="button"
                          onClick={() => setNoticeFilter("ALL")}
                          className={`px-3 py-1.5 min-h-[36px] rounded-lg text-[11px] transition-colors cursor-pointer ${
                            noticeFilter === "ALL"
                              ? "bg-[#064E3B] text-white font-bold shadow-2xs"
                              : "text-slate-600 hover:text-slate-900 font-semibold"
                          }`}
                        >
                          {isRtl ? "تمام" : "All"}
                        </button>
                        <button
                          type="button"
                          onClick={() => setNoticeFilter("URGENT")}
                          className={`px-3 py-1.5 min-h-[36px] rounded-lg text-[11px] transition-colors cursor-pointer ${
                            noticeFilter === "URGENT"
                              ? "bg-[#064E3B] text-white font-bold shadow-2xs"
                              : "text-slate-600 hover:text-slate-900 font-semibold"
                          }`}
                        >
                          {isRtl ? "فوری" : "Urgent"}
                        </button>
                      </div>
                    </div>

                    {filteredOverviewNotices.length === 0 ? (
                      <div className="p-6 text-center rounded-xl bg-[#F8FAFC] border border-slate-200/70 text-xs text-slate-500 space-y-2">
                        <p>
                          {noticeFilter === "URGENT"
                            ? isRtl
                              ? "ابھی کوئی فوری نوٹس موجود نہیں ہے۔"
                              : "No urgent notices at the moment."
                            : isRtl
                            ? "کوئی اعلان موجود نہیں ہے۔"
                            : "No announcements posted yet."}
                        </p>
                        {noticeFilter === "URGENT" && (
                          <button
                            type="button"
                            onClick={() => setNoticeFilter("ALL")}
                            className="text-xs font-bold text-[#064E3B] hover:underline cursor-pointer"
                          >
                            {isRtl ? "تمام نوٹس دیکھیں" : "View All Notices"}
                          </button>
                        )}
                      </div>
                    ) : (
                      <div className="space-y-2 max-h-80 overflow-y-auto pe-0.5">
                        {filteredOverviewNotices.map((ann) => {
                          const isUrgent = ann.priority === "URGENT";
                          const isImportant = ann.priority === "IMPORTANT";
                          return (
                            <div
                              key={ann.id}
                              className="p-3 rounded-xl border border-slate-200/75 bg-[#F8FAFC]/80 hover:bg-white hover:border-[#10B981]/40 transition-colors space-y-1"
                            >
                              <div className="flex items-center justify-between gap-2">
                                <span
                                  className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                                    isUrgent
                                      ? "bg-rose-50 text-rose-700 border-rose-200"
                                      : isImportant
                                      ? "bg-amber-50 text-amber-800 border-amber-200"
                                      : "bg-emerald-50 text-[#064E3B] border-emerald-200"
                                  }`}
                                >
                                  {ann.priority}
                                </span>
                                <span className="text-[10px] text-slate-400 font-medium tabular-nums">
                                  {new Date(ann.created_at).toLocaleDateString(isRtl ? "ur-PK" : "en-PK", {
                                    day: "numeric",
                                    month: "short",
                                  })}
                                </span>
                              </div>
                              <div className="font-bold text-slate-900 text-xs leading-snug">
                                {ann.title}
                              </div>
                              <p className="text-[11px] text-slate-500 line-clamp-2 leading-relaxed">
                                {ann.content}
                              </p>
                            </div>
                          );
                        })}
                      </div>
                    )}

                    {/* Direct Links to Announcements & Fee Management */}
                    <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-2 text-xs">
                      <button
                        type="button"
                        onClick={() => setActiveTab("announcements")}
                        className="min-h-[44px] px-1 text-xs font-bold text-[#064E3B] hover:text-[#047857] hover:underline inline-flex items-center gap-1 cursor-pointer"
                      >
                        <span>{isRtl ? "اعلانات و واٹس ایپ" : "Announcements"}</span>
                        <ChevronRight className="w-3.5 h-3.5 rtl:rotate-180" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setActiveTab("fees")}
                        className="min-h-[44px] px-1 text-xs font-bold text-slate-600 hover:text-[#064E3B] hover:underline inline-flex items-center gap-1 cursor-pointer"
                      >
                        <span>{isRtl ? "فیس مینجمنٹ" : "Fee Management"}</span>
                        <ChevronRight className="w-3.5 h-3.5 rtl:rotate-180" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          );
        })()}

        {/* ========================================================================= */}
        {/* TAB 2: FEES & PAYMENTS MANAGEMENT (FOR BOTH PRINCIPALS & ACCOUNTANTS) */}
        {/* ========================================================================= */}
        {activeTab === "fees" && (
          <div className="space-y-5">
            {/* Fee Action Banner */}
            {feeActionNotice && (
              <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs font-semibold flex items-center justify-between gap-2 shadow-2xs">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[#064E3B] flex-shrink-0" />
                  <span>{feeActionNotice}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setFeeActionNotice(null)}
                  className="text-emerald-800 hover:text-emerald-950 text-xs font-bold cursor-pointer px-2 py-1"
                >
                  ✕
                </button>
              </div>
            )}

            {/* 1. Clean Top Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 flex items-center gap-2">
                  <CreditCard className="w-5 h-5 text-[#064E3B] flex-shrink-0" />
                  <span>{isRtl ? "ماہانہ فیس اور ریکوری" : "Monthly Fee Management & Recovery"}</span>
                </h2>
                <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                  {isRtl
                    ? "طلباء کی فیس، تصدیق کی درخواستیں، اور واٹس ایپ یاددہانی ایک ہی جگہ منظم کریں۔"
                    : "Track monthly dues, verify student payment claims, print vouchers, and send WhatsApp reminders."}
                </p>
              </div>
              <button
                type="button"
                onClick={handleGenerateMonthVouchers}
                className="self-start sm:self-auto px-4 py-2.5 min-h-[44px] rounded-xl bg-[#064E3B] hover:bg-[#053D2E] text-white font-semibold text-xs shadow-2xs inline-flex items-center gap-1.5 transition-all cursor-pointer whitespace-nowrap"
              >
                <Plus className="w-4 h-4 text-emerald-300 flex-shrink-0" />
                <span>
                  {isRtl
                    ? `${feeMonth} ${feeYear} کے واؤچر جاری کریں`
                    : `Issue ${feeMonth} ${feeYear} Vouchers`}
                </span>
              </button>
            </div>

            {/* Light Receiving Accounts Strip */}
            <div className="p-4 sm:p-5 rounded-2xl bg-white border border-slate-200/80 border-s-4 border-s-[#064E3B] shadow-2xs space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2.5 border-b border-slate-100">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-xl bg-emerald-50 text-[#064E3B] border border-emerald-100 flex items-center justify-center flex-shrink-0">
                    <Landmark className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="font-bold text-sm text-slate-900">
                      {t.paymentAccountsTitle || (isRtl ? "اسکول کے وصولی بینک اور والٹ اکاؤنٹس" : "School Receiving Payment Accounts")}
                    </h3>
                    <p className="text-[11px] text-slate-500">
                      {isRtl
                        ? "والدین ان سرکاری اکاؤنٹس میں فیس منتقل کرتے ہیں۔"
                        : "Official bank and mobile wallet channels shown on student fee slips."}
                    </p>
                  </div>
                </div>
                {!isAccountant ? (
                  <button
                    type="button"
                    onClick={() => {
                      setActiveTab("profile");
                      setProfileSubTab("school-info");
                    }}
                    className="self-start sm:self-auto text-[11px] font-semibold px-3 py-1.5 min-h-[36px] rounded-full bg-emerald-50 hover:bg-emerald-100 text-[#064E3B] border border-emerald-200 cursor-pointer transition-colors"
                  >
                    {isRtl ? "اسکول پروفائل میں ترمیم کریں" : "Edit in School Profile"}
                  </button>
                ) : (
                  <span className="self-start sm:self-auto text-[11px] font-semibold px-2.5 py-1 rounded-full bg-emerald-50 text-[#064E3B] border border-emerald-200">
                    {isRtl ? "اسکول پروفائل سے منظم" : "Managed in School Profile"}
                  </span>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
                {/* Bank */}
                <div className="p-3 rounded-xl bg-[#F8FAFC] border border-slate-200/80 space-y-1">
                  <div className="flex items-center gap-1.5 text-sky-700 font-bold text-[11px]">
                    <Landmark className="w-3.5 h-3.5 flex-shrink-0" />
                    <span className="truncate">{schoolData?.bank_name || "Designated Bank"}</span>
                  </div>
                  <div className="font-semibold text-slate-900 text-xs truncate">
                    {schoolData?.bank_account_title || schoolData?.name || "School Account"}
                  </div>
                  <div className="font-mono text-[11px] text-slate-600 tabular-nums truncate">
                    {schoolData?.bank_account_number || (isRtl ? "ابھی درج نہیں" : "Not configured yet")}
                  </div>
                </div>

                {/* Easypaisa */}
                <div className="p-3 rounded-xl bg-[#F8FAFC] border border-slate-200/80 space-y-1">
                  <div className="flex items-center gap-1.5 text-[#064E3B] font-bold text-[11px]">
                    <Wallet className="w-3.5 h-3.5 flex-shrink-0" />
                    <span>Easypaisa</span>
                  </div>
                  <div className="font-semibold text-slate-900 text-xs truncate">
                    {schoolData?.easypaisa_title || schoolData?.name || "School Easypaisa"}
                  </div>
                  <div className="font-mono text-[11px] text-slate-600 tabular-nums">
                    {schoolData?.easypaisa_number || schoolData?.phone || (isRtl ? "ابھی درج نہیں" : "Not configured yet")}
                  </div>
                </div>

                {/* JazzCash */}
                <div className="p-3 rounded-xl bg-[#F8FAFC] border border-slate-200/80 space-y-1">
                  <div className="flex items-center gap-1.5 text-rose-700 font-bold text-[11px]">
                    <Wallet className="w-3.5 h-3.5 flex-shrink-0" />
                    <span>JazzCash</span>
                  </div>
                  <div className="font-semibold text-slate-900 text-xs truncate">
                    {schoolData?.jazzcash_title || schoolData?.name || "School JazzCash"}
                  </div>
                  <div className="font-mono text-[11px] text-slate-600 tabular-nums">
                    {schoolData?.jazzcash_number || schoolData?.phone || (isRtl ? "ابھی درج نہیں" : "Not configured yet")}
                  </div>
                </div>
              </div>
            </div>

            {/* 2. Balanced Equal-Height 4-Column KPI Row */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
              <div className="h-full p-4 sm:p-5 rounded-2xl bg-white border border-slate-200/80 shadow-2xs flex flex-col justify-between gap-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  {isRtl ? "کل طلبہ" : "Total Students"}
                </span>
                <div className="text-2xl sm:text-3xl font-extrabold text-slate-900 tabular-nums tracking-tight">
                  {feeSummary?.totalStudents || 0}
                </div>
                <div className="text-xs text-slate-500">
                  {isRtl ? "اسکول میں داخل" : "Enrolled in school"}
                </div>
              </div>

              <div className="h-full p-4 sm:p-5 rounded-2xl bg-white border border-slate-200/80 shadow-2xs flex flex-col justify-between gap-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#064E3B]">
                  {isRtl ? "اس ماہ وصول شدہ" : "Paid This Month"}
                </span>
                <div className="text-2xl sm:text-3xl font-extrabold text-[#064E3B] tabular-nums tracking-tight">
                  {feeSummary?.paidCount || 0}
                </div>
                <div className="text-xs text-emerald-700 font-medium tabular-nums">
                  {feeSummary?.totalStudents
                    ? Math.round((feeSummary.paidCount / feeSummary.totalStudents) * 100)
                    : 0}
                  % {isRtl ? "وصولی کی شرح" : "recovery rate"}
                </div>
              </div>

              <button
                type="button"
                onClick={() =>
                  setFeeStatusFilter(pendingVerificationsList.length > 0 ? "PENDING_VERIFICATION" : "UNPAID")
                }
                className="h-full p-4 sm:p-5 rounded-2xl bg-white border border-slate-200/80 hover:border-amber-300 shadow-2xs flex flex-col justify-between gap-2 text-start transition-colors cursor-pointer"
                title={isRtl ? "زیر التواء فیس فلٹر کریں" : "Filter table to pending items"}
              >
                <span className="text-[11px] font-bold uppercase tracking-wider text-amber-700 flex items-center justify-between gap-1.5 w-full">
                  <span>{isRtl ? "تصدیق زیر التواء" : "Pending Approvals"}</span>
                  {pendingVerificationsList.length > 0 && (
                    <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[10px] font-extrabold tabular-nums">
                      {pendingVerificationsList.length} {isRtl ? "نئی" : "New"}
                    </span>
                  )}
                </span>
                <div className="text-2xl sm:text-3xl font-extrabold text-amber-600 tabular-nums tracking-tight">
                  {pendingVerificationsList.length}
                </div>
                <div className="text-xs text-slate-500 font-medium tabular-nums">
                  {feeSummary?.unpaidCount || 0} {isRtl ? "کل واجب الادا" : `unpaid in ${feeMonth}`}
                </div>
              </button>

              <div className="h-full p-4 sm:p-5 rounded-2xl bg-white border border-slate-200/80 shadow-2xs flex flex-col justify-between gap-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  {isRtl ? "کل وصولی" : "Total Collected"}
                </span>
                <div className="text-xl sm:text-2xl font-extrabold text-slate-900 tabular-nums tracking-tight">
                  PKR {(feeSummary?.totalCollectedPKR || 0).toLocaleString()}
                </div>
                <div className="text-xs text-slate-500 tabular-nums">
                  PKR {(feeSummary?.totalPendingPKR || 0).toLocaleString()} {isRtl ? "بقایا" : "pending"}
                </div>
              </div>
            </div>

            {/* Conditional Pending Fee Verifications */}
            {pendingVerificationsList.length === 0 ? (
              <div className="px-4 py-2.5 rounded-xl bg-white border border-slate-200/80 text-xs text-slate-600 flex items-center justify-between gap-2 shadow-2xs">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[#064E3B] flex-shrink-0" />
                  <span>
                    <strong className="text-slate-900">
                      {isRtl ? "زیر التواء فیس تصدیقات:" : "Pending Fee Verifications:"}
                    </strong>{" "}
                    {isRtl
                      ? "فی الحال کوئی طلبہ کی ادائیگی تصدیق کے لیے موجود نہیں۔"
                      : "All caught up — 0 student payment claims awaiting review."}
                  </span>
                </div>
              </div>
            ) : (
              <div className="rounded-2xl bg-white border border-amber-200/90 shadow-2xs overflow-hidden">
                <div className="px-4 sm:px-5 py-3.5 bg-amber-50/70 border-b border-amber-200/80 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-xl bg-amber-100 text-amber-800 flex items-center justify-center flex-shrink-0">
                      <Clock className="w-4 h-4" />
                    </div>
                    <div>
                      <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2">
                        <span>{isRtl ? "فیس تصدیق کی درخواستیں" : "Pending Fee Verifications"}</span>
                        <span className="px-2 py-0.5 rounded-full text-[11px] font-extrabold bg-amber-600 text-white tabular-nums">
                          {pendingVerificationsList.length}
                        </span>
                      </h3>
                      <p className="text-[11px] text-slate-600">
                        {isRtl
                          ? "وصولی کی تصدیق کے بعد منظور یا مسترد کریں۔"
                          : "Verify payment details below before marking student vouchers as PAID."}
                      </p>
                    </div>
                  </div>
                  {feeStatusFilter !== "PENDING_VERIFICATION" && (
                    <button
                      type="button"
                      onClick={() => setFeeStatusFilter("PENDING_VERIFICATION")}
                      className="px-3.5 py-2 min-h-[44px] rounded-xl bg-white hover:bg-amber-50 text-amber-900 border border-amber-200 text-xs font-bold shadow-2xs cursor-pointer"
                    >
                      {isRtl ? "ٹیبل میں فلٹر کریں" : "Filter Table to Pending"}
                    </button>
                  )}
                </div>

                <div className="divide-y divide-slate-100">
                  {pendingVerificationsList.map((pv) => (
                    <div
                      key={pv.id}
                      className="p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3 hover:bg-amber-50/20 transition-colors"
                    >
                      <div className="space-y-1 min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-extrabold text-slate-900 text-sm">{pv.student_name}</span>
                          <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 text-[11px] font-semibold tabular-nums">
                            Roll #{pv.roll_no} • {pv.class_name} ({pv.section})
                          </span>
                          <span className="px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 border border-indigo-200 text-[11px] font-bold">
                            {pv.month} {pv.year}
                          </span>
                          <span className="font-extrabold text-[#064E3B] text-xs tabular-nums">
                            PKR {(pv.amount || 0).toLocaleString()}
                          </span>
                        </div>

                        <div className="text-xs text-slate-600 flex flex-wrap items-center gap-x-3 gap-y-1">
                          <span>
                            Method: <strong className="text-slate-900">{pv.submitted_method || "Transfer"}</strong>
                          </span>
                          {pv.submitted_reference && (
                            <span className="font-mono text-slate-800 bg-slate-100 px-1.5 py-0.5 rounded text-[11px]">
                              Ref: {pv.submitted_reference}
                            </span>
                          )}
                          {pv.submitted_at && (
                            <span className="text-slate-400">
                              Submitted{" "}
                              {new Date(pv.submitted_at).toLocaleString("en-PK", {
                                day: "numeric",
                                month: "short",
                                hour: "2-digit",
                                minute: "2-digit",
                              })}
                            </span>
                          )}
                        </div>

                        {pv.submitted_note && (
                          <div className="text-[11px] text-slate-600 italic">
                            Note: &ldquo;{pv.submitted_note}&rdquo;
                          </div>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleApproveVerification(pv)}
                          className="px-4 py-2 min-h-[44px] rounded-xl bg-[#064E3B] hover:bg-[#053D2E] text-white font-bold text-xs shadow-2xs flex items-center gap-1.5 cursor-pointer"
                        >
                          <CheckCircle2 className="w-4 h-4" />
                          <span>{isRtl ? "منظور (ادا شدہ)" : "Approve (Mark Paid)"}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setRejectFeeModal({ record: pv, reason: "" })}
                          className="px-3.5 py-2 min-h-[44px] rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 font-bold text-xs flex items-center gap-1.5 cursor-pointer"
                        >
                          <X className="w-4 h-4" />
                          <span>{isRtl ? "مسترد" : "Reject"}</span>
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* 3. Single Clean Filter & Search Toolbar */}
            <div className="bg-white p-3.5 sm:p-4 rounded-2xl border border-slate-200/80 shadow-2xs space-y-3">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2.5">
                {/* Search Input */}
                <div className="relative flex-1 lg:max-w-sm">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 rtl:left-auto rtl:right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={feeSearchQuery}
                    onChange={(e) => setFeeSearchQuery(e.target.value)}
                    placeholder={isRtl ? "طالب علم کا نام یا رول نمبر تلاش کریں..." : "Search student name or roll #..."}
                    className="w-full ps-9 pe-9 py-2 min-h-[44px] rounded-xl border border-slate-200 bg-[#F8FAFC] focus:bg-white text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#064E3B]/20"
                  />
                  {feeSearchQuery && (
                    <button
                      type="button"
                      onClick={() => setFeeSearchQuery("")}
                      className="absolute right-2 rtl:right-auto rtl:left-2 top-1/2 -translate-y-1/2 w-8 h-8 flex items-center justify-center text-xs text-slate-400 hover:text-slate-700 font-bold cursor-pointer"
                      aria-label="Clear search"
                    >
                      ✕
                    </button>
                  )}
                </div>

                {/* Month, Year & Class Selectors */}
                <div className="flex flex-wrap sm:flex-nowrap items-center gap-2">
                  <select
                    value={feeMonth}
                    onChange={(e) => setFeeMonth(e.target.value)}
                    aria-label={isRtl ? "مہینہ منتخب کریں" : "Select billing month"}
                    className="flex-1 sm:flex-initial min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-200 bg-[#F8FAFC] hover:bg-slate-100 text-xs font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#064E3B]/20 cursor-pointer"
                  >
                    {[
                      "December",
                      "November",
                      "October",
                      "September",
                      "August",
                      "July",
                      "June",
                      "May",
                      "April",
                      "March",
                      "February",
                      "January",
                    ].map((m) => (
                      <option key={m} value={m}>
                        {m}
                      </option>
                    ))}
                  </select>

                  <select
                    value={feeYear}
                    onChange={(e) => setFeeYear(Number(e.target.value))}
                    aria-label={isRtl ? "سال منتخب کریں" : "Select billing year"}
                    className="min-h-[44px] px-3 py-2 rounded-xl border border-slate-200 bg-[#F8FAFC] hover:bg-slate-100 text-xs font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#064E3B]/20 cursor-pointer tabular-nums"
                  >
                    {[new Date().getFullYear() - 1, new Date().getFullYear(), new Date().getFullYear() + 1].map(
                      (yr) => (
                        <option key={yr} value={yr}>
                          {yr}
                        </option>
                      )
                    )}
                  </select>

                  <select
                    value={feeClassFilter}
                    onChange={(e) => setFeeClassFilter(e.target.value)}
                    aria-label={isRtl ? "کلاس فلٹر" : "Select class or section"}
                    className="flex-1 sm:flex-initial min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-200 bg-[#F8FAFC] hover:bg-slate-100 text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#064E3B]/20 cursor-pointer"
                  >
                    <option value="ALL">{isRtl ? "تمام کلاسز" : "All Classes"}</option>
                    {classesList.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name} ({c.section})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Status Filter Pills + Record Count */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pt-2.5 border-t border-slate-100">
                <div className="flex items-center gap-1.5 overflow-x-auto whitespace-nowrap scrollbar-none">
                  {(
                    [
                      { id: "ALL", label: isRtl ? "تمام" : "All" },
                      {
                        id: "PENDING_VERIFICATION",
                        label: `${isRtl ? "تصدیق زیر التواء" : "Pending Approval"}${
                          pendingVerificationsList.length > 0 ? ` (${pendingVerificationsList.length})` : ""
                        }`,
                      },
                      { id: "PAID", label: isRtl ? "ادا شدہ" : "Paid" },
                      { id: "UNPAID", label: isRtl ? "واجب الادا" : "Unpaid" },
                      { id: "REJECTED", label: isRtl ? "مسترد" : "Rejected" },
                    ] as const
                  ).map((st) => (
                    <button
                      key={st.id}
                      type="button"
                      onClick={() => setFeeStatusFilter(st.id)}
                      className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition-all whitespace-nowrap min-h-[44px] cursor-pointer ${
                        feeStatusFilter === st.id
                          ? "bg-[#064E3B] text-white shadow-2xs"
                          : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                      }`}
                    >
                      {st.label}
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-2 text-xs text-slate-500 font-medium whitespace-nowrap self-end sm:self-center">
                  <span className="tabular-nums">
                    {filteredFeeRecords.length}{" "}
                    {isRtl
                      ? filteredFeeRecords.length === 1
                        ? "ریکارڈ"
                        : "ریکارڈز"
                      : filteredFeeRecords.length === 1
                      ? "record"
                      : "records"}
                  </span>
                  {(feeSearchQuery || feeClassFilter !== "ALL" || feeStatusFilter !== "ALL") && (
                    <button
                      type="button"
                      onClick={() => {
                        setFeeSearchQuery("");
                        setFeeClassFilter("ALL");
                        setFeeStatusFilter("ALL");
                      }}
                      className="text-xs font-semibold text-[#064E3B] hover:underline cursor-pointer px-1.5 py-1"
                    >
                      {isRtl ? "صاف کریں" : "Reset"}
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* 4. Crisp Fee Records (Mobile Cards < 768px, Desktop Table >= 768px, 10 per page) */}
            {/* Mobile Cards View */}
            <div className="space-y-3 block md:hidden">
              {paginatedFeeRecords.length === 0 ? (
                <div className="p-8 text-center text-xs text-slate-500 bg-white rounded-2xl border border-slate-200/80 shadow-2xs">
                  {isRtl ? "منتخب فلٹرز کے لیے کوئی فیس ریکارڈ نہیں ملا۔" : "No fee records found for the selected filters."}
                </div>
              ) : (
                paginatedFeeRecords.map((rec) => {
                  const isPaid = rec.status === "PAID";
                  const isPendingVerify = rec.status === "PENDING_VERIFICATION";
                  const isRejected = rec.status === "REJECTED";
                  return (
                    <div
                      key={rec.id}
                      className="p-4 rounded-2xl bg-white border border-slate-200/80 shadow-2xs space-y-3"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="font-bold text-slate-900 text-sm truncate">{rec.student_name}</div>
                          <div className="text-xs text-slate-500 tabular-nums">
                            Roll #{rec.roll_no} • {rec.class_name} ({rec.section})
                          </div>
                        </div>
                        {isPaid ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-50 text-[#064E3B] font-bold text-[11px] border border-emerald-200 shrink-0">
                            <Check className="w-3 h-3" />
                            <span>{isRtl ? "ادا شدہ" : "Paid"}</span>
                          </span>
                        ) : isPendingVerify ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-50 text-amber-800 font-bold text-[11px] border border-amber-200 shrink-0">
                            <Clock className="w-3 h-3" />
                            <span>{isRtl ? "تصدیق زیر التواء" : "Pending Approval"}</span>
                          </span>
                        ) : isRejected ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-rose-50 text-rose-700 font-bold text-[11px] border border-rose-200 shrink-0">
                            <AlertTriangle className="w-3 h-3" />
                            <span>{isRtl ? "مسترد" : "Rejected"}</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-rose-50 text-rose-700 font-bold text-[11px] border border-rose-200 shrink-0">
                            <AlertTriangle className="w-3 h-3" />
                            <span>{isRtl ? "واجب الادا" : "Unpaid"}</span>
                          </span>
                        )}
                      </div>

                      {isPendingVerify && (
                        <div className="p-2.5 rounded-xl bg-amber-50/70 border border-amber-200 text-[11px] text-amber-900 space-y-0.5">
                          <div>
                            <strong>Claimed:</strong> {rec.submitted_method || "Transfer"}
                            {rec.submitted_reference ? ` • Ref: ${rec.submitted_reference}` : ""}
                          </div>
                          {rec.submitted_note && <div className="italic">&ldquo;{rec.submitted_note}&rdquo;</div>}
                        </div>
                      )}

                      <div className="flex flex-col gap-2 pt-2 border-t border-slate-100">
                        <div className="flex items-center justify-between text-xs">
                          <span className="text-slate-500 font-medium">{isRtl ? "ماہانہ فیس:" : "Fee Amount:"}</span>
                          <span className="font-extrabold text-slate-900 text-sm tabular-nums">
                            PKR {(rec.amount || 0).toLocaleString()}
                          </span>
                        </div>

                        {!isPaid && (
                          <div className="flex items-center justify-between gap-2 text-[11px]">
                            <span className="text-[10px] uppercase font-bold text-slate-400">
                              {isRtl ? "ترمیم:" : "Adjust:"}
                            </span>
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => handleQuickAdjustFee(rec.id, -500)}
                                className="px-2.5 min-h-[38px] rounded-lg border border-slate-200 bg-[#F8FAFC] hover:bg-rose-50 hover:text-rose-700 text-slate-700 font-bold transition-colors text-xs cursor-pointer"
                                title="Subtract Rs. 500"
                              >
                                -500
                              </button>
                              <button
                                type="button"
                                onClick={() => handleQuickAdjustFee(rec.id, 500)}
                                className="px-2.5 min-h-[38px] rounded-lg border border-slate-200 bg-[#F8FAFC] hover:bg-emerald-50 hover:text-[#064E3B] text-slate-700 font-bold transition-colors text-xs cursor-pointer"
                                title="Add Rs. 500"
                              >
                                +500
                              </button>
                              <button
                                type="button"
                                onClick={() => setAdjustFeeModal({ record: rec, amount: rec.amount || 4500 })}
                                className="px-2.5 min-h-[38px] rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-slate-600 font-semibold transition-colors text-xs flex items-center gap-1 cursor-pointer"
                                title="Edit Custom Fee"
                              >
                                <Edit3 className="w-3 h-3" />
                                <span>{isRtl ? "ترمیم" : "Edit"}</span>
                              </button>
                            </div>
                          </div>
                        )}
                      </div>

                      {isPaid && rec.payment_method && (
                        <div className="flex items-center justify-between text-xs text-slate-600 bg-[#F8FAFC] px-3 py-2 rounded-xl border border-slate-100">
                          <span>Method:</span>
                          <span className="font-semibold text-slate-800 font-mono">
                            {rec.payment_method} {rec.transaction_id ? `• ${rec.transaction_id}` : ""}
                          </span>
                        </div>
                      )}

                      <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100">
                        <button
                          type="button"
                          onClick={() => setReceiptModalRecord(rec)}
                          className="py-2 px-3 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-semibold text-xs transition-all flex items-center justify-center gap-1.5 min-h-[44px] cursor-pointer"
                        >
                          <Printer className="w-4 h-4 text-slate-500" />
                          <span>{isPaid ? (isRtl ? "رسید" : "Receipt") : isRtl ? "سلپ پرنٹ" : "Print Slip"}</span>
                        </button>

                        {isPendingVerify ? (
                          <>
                            <button
                              type="button"
                              onClick={() => handleApproveVerification(rec)}
                              className="flex-1 py-2 px-3 rounded-xl bg-[#064E3B] hover:bg-[#053D2E] text-white font-bold text-xs shadow-2xs transition-all flex items-center justify-center gap-1.5 min-h-[44px] cursor-pointer"
                            >
                              <CheckCircle2 className="w-4 h-4" />
                              <span>{isRtl ? "منظور" : "Approve"}</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => setRejectFeeModal({ record: rec, reason: "" })}
                              className="py-2 px-3 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 font-bold text-xs transition-all flex items-center justify-center gap-1.5 min-h-[44px] cursor-pointer"
                            >
                              <X className="w-4 h-4" />
                              <span>{isRtl ? "مسترد" : "Reject"}</span>
                            </button>
                          </>
                        ) : !isPaid ? (
                          <>
                            <button
                              type="button"
                              onClick={() => setMarkPaidModal({ record: rec, method: "CASH", txnId: "" })}
                              className="flex-1 py-2 px-3 rounded-xl bg-[#064E3B] hover:bg-[#053D2E] text-white font-bold text-xs shadow-2xs transition-all flex items-center justify-center gap-1.5 min-h-[44px] cursor-pointer"
                            >
                              <CheckCircle2 className="w-4 h-4" />
                              <span>{isRtl ? "ادا شدہ" : "Mark Paid"}</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => handleSendWhatsAppReminder(rec)}
                              className="py-2 px-3 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-[#064E3B] border border-emerald-200 font-bold text-xs transition-all flex items-center justify-center gap-1.5 min-h-[44px] cursor-pointer"
                            >
                              <MessageSquare className="w-4 h-4" />
                              <span>WhatsApp</span>
                            </button>
                          </>
                        ) : (
                          <div className="flex-1 flex items-center justify-end">
                            <button
                              type="button"
                              onClick={() => handleRevertFeeToUnpaid(rec.id)}
                              className="px-3 py-2 min-h-[44px] rounded-xl text-xs font-semibold text-slate-500 hover:text-rose-700 hover:bg-rose-50 transition-colors cursor-pointer"
                            >
                              {isRtl ? "واپس غیر ادا شدہ" : "Revert"}
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {/* Desktop Table View (>= 768px) */}
            <div className="hidden md:block bg-white rounded-2xl border border-slate-200/80 overflow-x-auto shadow-2xs">
              <table className="w-full text-start text-xs sm:text-sm">
                <thead className="bg-[#F8FAFC] border-b border-slate-200/80 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="py-3.5 px-4 sm:px-5 text-start">{isRtl ? "طالب علم اور رول نمبر" : "Student & Roll #"}</th>
                    <th className="py-3.5 px-4 text-start">{isRtl ? "کلاس" : "Class"}</th>
                    <th className="py-3.5 px-4 text-start">{isRtl ? "فیس رقم" : "Fee Amount"}</th>
                    <th className="py-3.5 px-4 text-start">{isRtl ? "اسٹیٹس" : "Status"}</th>
                    <th className="py-3.5 px-4 text-start">{isRtl ? "ادائیگی / ٹرانزیکشن" : "Payment / Trx Info"}</th>
                    <th className="py-3.5 px-4 sm:px-5 text-end">{isRtl ? "اعمال" : "Actions"}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {paginatedFeeRecords.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-10 text-center text-xs text-slate-500">
                        {isRtl ? "منتخب فلٹرز کے لیے کوئی فیس ریکارڈ نہیں ملا۔" : "No fee records found for the selected filters."}
                      </td>
                    </tr>
                  ) : (
                    paginatedFeeRecords.map((rec) => {
                      const isPaid = rec.status === "PAID";
                      const isPendingVerify = rec.status === "PENDING_VERIFICATION";
                      const isRejected = rec.status === "REJECTED";
                      return (
                        <tr key={rec.id} className="hover:bg-[#F8FAFC]/80 transition-colors">
                          <td className="py-3.5 px-4 sm:px-5">
                            <div className="font-bold text-slate-900">{rec.student_name}</div>
                            <div className="text-[11px] text-slate-500 tabular-nums">Roll #{rec.roll_no}</div>
                          </td>
                          <td className="py-3.5 px-4 whitespace-nowrap">
                            <span className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 text-xs font-semibold">
                              {rec.class_name} - {rec.section}
                            </span>
                          </td>
                          <td className="py-3.5 px-4 whitespace-nowrap">
                            <div className="flex items-center gap-2">
                              <span className="font-bold text-slate-900 tabular-nums">
                                PKR {(rec.amount || 0).toLocaleString()}
                              </span>
                              {!isPaid && (
                                <div className="inline-flex items-center gap-1">
                                  <button
                                    type="button"
                                    onClick={() => handleQuickAdjustFee(rec.id, -500)}
                                    className="px-2 py-1 rounded-md text-[10px] font-bold border border-slate-200 bg-[#F8FAFC] hover:bg-rose-50 hover:text-rose-700 text-slate-600 transition-colors cursor-pointer"
                                    title="Quick - Rs. 500 Discount"
                                  >
                                    -500
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleQuickAdjustFee(rec.id, 500)}
                                    className="px-2 py-1 rounded-md text-[10px] font-bold border border-slate-200 bg-[#F8FAFC] hover:bg-emerald-50 hover:text-[#064E3B] text-slate-600 transition-colors cursor-pointer"
                                    title="Quick + Rs. 500"
                                  >
                                    +500
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setAdjustFeeModal({ record: rec, amount: rec.amount || 4500 })}
                                    className="p-1.5 rounded-md text-slate-400 hover:text-slate-800 hover:bg-slate-100 transition-colors cursor-pointer"
                                    title="Edit Custom Fee / Scholarship"
                                  >
                                    <Edit3 className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              )}
                            </div>
                          </td>
                          <td className="py-3.5 px-4 whitespace-nowrap">
                            {isPaid ? (
                              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-50 text-[#064E3B] font-bold text-[11px] border border-emerald-200">
                                <Check className="w-3 h-3" />
                                <span>{isRtl ? "ادا شدہ" : "Paid"}</span>
                              </span>
                            ) : isPendingVerify ? (
                              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-50 text-amber-800 font-bold text-[11px] border border-amber-200">
                                <Clock className="w-3 h-3" />
                                <span>{isRtl ? "تصدیق زیر التواء" : "Pending Approval"}</span>
                              </span>
                            ) : isRejected ? (
                              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-rose-50 text-rose-700 font-bold text-[11px] border border-rose-200">
                                <AlertTriangle className="w-3 h-3" />
                                <span>{isRtl ? "مسترد" : "Rejected"}</span>
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-rose-50 text-rose-700 font-bold text-[11px] border border-rose-200">
                                <AlertTriangle className="w-3 h-3" />
                                <span>{isRtl ? "واجب الادا" : "Unpaid"}</span>
                              </span>
                            )}
                          </td>
                          <td className="py-3.5 px-4 text-xs text-slate-600">
                            {isPaid ? (
                              <div>
                                <span className="font-semibold text-slate-800">{rec.payment_method || "CASH"}</span>
                                {rec.transaction_id && (
                                  <span className="block text-[11px] font-mono text-slate-400">
                                    TID: {rec.transaction_id}
                                  </span>
                                )}
                              </div>
                            ) : isPendingVerify ? (
                              <div>
                                <span className="font-semibold text-amber-800">
                                  {rec.submitted_method || "Transfer"} (Claim)
                                </span>
                                {rec.submitted_reference && (
                                  <span className="block text-[11px] font-mono text-slate-500">
                                    Ref: {rec.submitted_reference}
                                  </span>
                                )}
                              </div>
                            ) : (
                              <span className="text-slate-400">—</span>
                            )}
                          </td>
                          <td className="py-3.5 px-4 sm:px-5">
                            <div className="flex flex-wrap items-center justify-end gap-2">
                              <button
                                type="button"
                                onClick={() => setReceiptModalRecord(rec)}
                                className="px-3 py-2 min-h-[44px] rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-semibold text-xs flex items-center gap-1.5 shadow-2xs transition-colors cursor-pointer whitespace-nowrap"
                                title={isPaid ? "Print Fee Receipt" : "Print Fee Slip / Challan"}
                              >
                                <Printer className="w-3.5 h-3.5 text-slate-500" />
                                <span>{isPaid ? (isRtl ? "رسید" : "Receipt") : isRtl ? "سلپ" : "Print Slip"}</span>
                              </button>

                              {isPendingVerify ? (
                                <>
                                  <button
                                    type="button"
                                    onClick={() => handleApproveVerification(rec)}
                                    className="px-3.5 py-2 min-h-[44px] rounded-xl bg-[#064E3B] hover:bg-[#053D2E] text-white font-bold text-xs shadow-2xs transition-colors cursor-pointer whitespace-nowrap"
                                  >
                                    {isRtl ? "منظور" : "Approve"}
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setRejectFeeModal({ record: rec, reason: "" })}
                                    className="px-3 py-2 min-h-[44px] rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 font-bold text-xs transition-colors cursor-pointer whitespace-nowrap"
                                  >
                                    {isRtl ? "مسترد" : "Reject"}
                                  </button>
                                </>
                              ) : !isPaid ? (
                                <>
                                  <button
                                    type="button"
                                    onClick={() => setMarkPaidModal({ record: rec, method: "CASH", txnId: "" })}
                                    className="px-3.5 py-2 min-h-[44px] rounded-xl bg-[#064E3B] hover:bg-[#053D2E] text-white font-bold text-xs shadow-2xs transition-colors cursor-pointer whitespace-nowrap"
                                  >
                                    {isRtl ? "ادا شدہ" : "Mark Paid"}
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleSendWhatsAppReminder(rec)}
                                    className="px-3 py-2 min-h-[44px] rounded-xl bg-emerald-50 hover:bg-emerald-100 text-[#064E3B] border border-emerald-200 font-semibold text-xs flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                                    title="Send 1-Tap WhatsApp Fee Reminder to Parent"
                                  >
                                    <MessageSquare className="w-3.5 h-3.5" />
                                    <span>WhatsApp</span>
                                  </button>
                                </>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => handleRevertFeeToUnpaid(rec.id)}
                                  className="px-3 py-2 min-h-[44px] rounded-xl text-xs font-semibold text-slate-500 hover:text-rose-700 hover:bg-rose-50 transition-colors cursor-pointer whitespace-nowrap"
                                >
                                  {isRtl ? "واپس کریں" : "Revert"}
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>

            <PaginationControls
              currentPage={feesPage}
              totalItems={filteredFeeRecords.length}
              pageSize={PAGE_SIZE}
              onPageChange={setFeesPage}
              isRtl={isRtl}
            />
          </div>
        )}

        {/* ========================================================================= */}
        {/* TAB 3: CLASSES & SECTIONS MANAGEMENT (PRINCIPAL ONLY) */}
        {/* ========================================================================= */}
        {activeTab === "classes" && !isAccountant && (
          <div className="space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2 className="text-2xl font-extrabold text-slate-900 tracking-tight">
                  {isRtl ? "کلاسز اور سیکشنز" : "Classes & Sections"}
                </h2>
                <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                  {isRtl
                    ? "کلاسز، سیکشنز، کلاس ٹیچرز اور طلباء کے روسٹر کا نظم کریں۔"
                    : "Manage grades, sections, class teachers, and enrolled student rosters."}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setAddClassError(null);
                  setShowClassModal(true);
                }}
                className="px-4 py-2.5 rounded-xl bg-[#064E3B] hover:bg-[#053D2E] text-white font-bold text-xs shadow-2xs flex items-center justify-center gap-1.5 min-h-[44px] transition-all cursor-pointer self-start sm:self-auto"
              >
                <Plus className="w-4 h-4 text-emerald-300" />
                <span>{isRtl ? "نئی کلاس / سیکشن شامل کریں" : "Add New Class / Section"}</span>
              </button>
            </div>

            {classActionNotice && (
              <div
                className={`p-3.5 rounded-xl border text-xs font-semibold flex items-center justify-between gap-2 shadow-2xs ${
                  classActionNotice.type === "error"
                    ? "bg-rose-50 border-rose-300 text-rose-800"
                    : "bg-emerald-50 border-emerald-300 text-emerald-900"
                }`}
              >
                <div className="flex items-center gap-2">
                  {classActionNotice.type === "error" ? (
                    <AlertTriangle className="w-4 h-4 text-rose-600 flex-shrink-0" />
                  ) : (
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                  )}
                  <span>{classActionNotice.message}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setClassActionNotice(null)}
                  className="px-2 py-1 text-xs font-bold opacity-70 hover:opacity-100 cursor-pointer"
                >
                  ✕
                </button>
              </div>
            )}

            {/* Classes Instant Search Bar */}
            {classesList.length > 0 && (
              <div className="bg-white p-3.5 rounded-2xl border border-slate-200/80 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="relative flex-1 max-w-md">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 rtl:left-auto rtl:right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={classSearchQuery}
                    onChange={(e) => setClassSearchQuery(e.target.value)}
                    placeholder={
                      isRtl
                        ? "کلاس، سیکشن یا کلاس ٹیچر تلاش کریں..."
                        : "Search by class name, section, or assigned teacher..."
                    }
                    className="w-full ps-9 pe-9 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-[#064E3B]/20 min-h-[44px]"
                  />
                  {classSearchQuery && (
                    <button
                      type="button"
                      onClick={() => setClassSearchQuery("")}
                      className="absolute right-2 rtl:right-auto rtl:left-2 top-1/2 -translate-y-1/2 w-8 h-8 flex items-center justify-center text-xs text-slate-400 hover:text-slate-700 font-bold cursor-pointer"
                      aria-label="Clear search"
                    >
                      ✕
                    </button>
                  )}
                </div>
                <div className="text-xs font-semibold text-slate-500">
                  {filteredClasses.length} {isRtl ? "از" : "of"} {classesList.length} {isRtl ? "کلاسز" : "classes"}
                </div>
              </div>
            )}

            {/* Classes (Empty State or Mobile Cards / Desktop Table) */}
            {classesList.length === 0 ? (
              <div className="p-8 sm:p-12 rounded-2xl bg-white border border-slate-200 text-center space-y-4 shadow-2xs">
                <div className="w-14 h-14 mx-auto rounded-2xl bg-emerald-50 text-emerald-700 flex items-center justify-center">
                  <BookOpen className="w-7 h-7" />
                </div>
                <div className="max-w-md mx-auto space-y-1">
                  <h3 className="font-bold text-slate-900 text-base">
                    {isRtl ? "ابھی تک کوئی کلاس رجسٹر نہیں ہوئی" : "No Classes Registered Yet"}
                  </h3>
                  <p className="text-xs text-slate-500">
                    {isRtl
                      ? "طلباء کے داخلے اور حاضری شروع کرنے کے لیے اپنی پہلی کلاس اور سیکشن بنائیں۔"
                      : "Create your first class and section to begin enrolling students, recording daily roll-calls, and assigning teachers."}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setAddClassError(null);
                    setShowClassModal(true);
                  }}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#064E3B] hover:bg-[#053D2E] text-white font-bold text-xs min-h-[44px] shadow-sm transition-all cursor-pointer"
                >
                  <Plus className="w-4 h-4 text-emerald-300" />
                  <span>{isRtl ? "+ پہلی کلاس بنائیں" : "+ Add First Class"}</span>
                </button>
              </div>
            ) : filteredClasses.length === 0 ? (
              <div className="p-10 rounded-2xl bg-white border border-slate-200 text-center space-y-2.5 shadow-2xs">
                <Search className="w-8 h-8 text-slate-300 mx-auto" />
                <p className="text-sm font-semibold text-slate-600">
                  {isRtl
                    ? `"${classSearchQuery}" سے کوئی کلاس یا سیکشن نہیں ملا۔`
                    : `No classes or sections match "${classSearchQuery}".`}
                </p>
                <button
                  type="button"
                  onClick={() => setClassSearchQuery("")}
                  className="px-4 py-2 min-h-[44px] rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-bold text-slate-700 cursor-pointer"
                >
                  {isRtl ? "تلاش صاف کریں" : "Clear search"}
                </button>
              </div>
            ) : (
              <>
                {/* 1. Mobile Cards (< 768px) */}
                <div className="space-y-3 block md:hidden">
                  {paginatedClasses.map((cls) => (
                    <div
                      key={cls.id}
                      className="p-4 rounded-2xl bg-white border border-slate-200 shadow-2xs space-y-3"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => openClassProfile(cls)}
                          className="flex items-center gap-2.5 min-w-0 text-start cursor-pointer group"
                        >
                          <div className="w-9 h-9 rounded-xl bg-emerald-50 border border-emerald-200/70 text-[#064E3B] font-extrabold text-xs flex items-center justify-center flex-shrink-0">
                            {cls.name.charAt(0)}
                          </div>
                          <span className="font-extrabold text-slate-900 group-hover:text-[#064E3B] group-hover:underline text-sm truncate">
                            {cls.name}
                          </span>
                        </button>
                        <span className="px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-800 text-xs font-bold border border-slate-200 flex-shrink-0">
                          {isRtl ? `سیکشن ${cls.section}` : `Section ${cls.section}`}
                        </span>
                      </div>

                      <div className="flex items-center justify-between text-xs text-slate-600 pt-2 border-t border-slate-100">
                        <span>{isRtl ? "کلاس ٹیچر:" : "In-Charge Teacher:"}</span>
                        {cls.class_teacher_name && cls.class_teacher_name !== "Unassigned" ? (
                          <button
                            type="button"
                            onClick={() => openStaffProfile(undefined, cls.class_teacher_name)}
                            className="font-bold text-[#064E3B] cursor-pointer hover:underline transition-colors"
                            title={isRtl ? "استاد کا پروفائل دیکھیں" : "View Teacher Profile"}
                          >
                            {cls.class_teacher_name}
                          </button>
                        ) : (
                          <span className="font-semibold text-slate-400">
                            {isRtl ? "غیر مختص" : "Unassigned"}
                          </span>
                        )}
                      </div>

                      <div className="flex items-center justify-between text-xs text-slate-600">
                        <span>{isRtl ? "رجسٹرڈ طلبہ:" : "Enrolled Students:"}</span>
                        <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-[#064E3B] font-extrabold">
                          {cls.student_count || 0}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => openClassProfile(cls)}
                          className="min-h-[44px] min-w-[44px] px-3 rounded-xl border border-slate-200 bg-slate-50 hover:bg-emerald-50 hover:border-emerald-300 text-slate-700 hover:text-[#064E3B] flex items-center justify-center gap-1.5 text-xs font-bold cursor-pointer transition-colors"
                          title={isRtl ? "کلاس پروفائل دیکھیں" : "View Class Profile"}
                        >
                          <Eye className="w-4 h-4" />
                          <span>{isRtl ? "پروفائل" : "View"}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => openEditClassModal(cls)}
                          className="min-h-[44px] min-w-[44px] rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 flex items-center justify-center cursor-pointer transition-colors"
                          title={isRtl ? "کلاس میں ترمیم کریں" : "Edit Class"}
                          aria-label="Edit Class"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleRequestDeleteClass(cls)}
                          className="min-h-[44px] min-w-[44px] rounded-xl border border-rose-200 bg-white hover:bg-rose-50 text-rose-600 flex items-center justify-center cursor-pointer transition-colors"
                          title={isRtl ? "کلاس حذف کریں" : "Delete Class"}
                          aria-label="Delete Class"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setStudentFormData((prev) => ({ ...prev, class_id: cls.id }));
                            setShowStudentModal(true);
                          }}
                          className="flex-1 py-2.5 px-3 rounded-xl bg-[#064E3B] hover:bg-[#053D2E] text-white font-bold text-xs flex items-center justify-center gap-1.5 min-h-[44px] transition-all cursor-pointer"
                        >
                          <UserPlus className="w-4 h-4 text-emerald-300 flex-shrink-0" />
                          <span>{isRtl ? "+ داخلہ" : "+ Admit to Class"}</span>
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                {/* 2. Desktop Table (>= 768px) */}
                <div className="hidden md:block bg-white rounded-2xl border border-slate-200 overflow-x-auto shadow-2xs">
                  <table className="w-full text-start text-xs sm:text-sm">
                    <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold text-xs uppercase tracking-wider">
                      <tr>
                        <th className="py-3.5 px-5 text-start">{isRtl ? "کلاس کا نام" : "Class Name"}</th>
                        <th className="py-3.5 px-4 text-start">{isRtl ? "سیکشن" : "Section"}</th>
                        <th className="py-3.5 px-4 text-start">{isRtl ? "کلاس ٹیچر" : "In-Charge Teacher"}</th>
                        <th className="py-3.5 px-4 text-center">{isRtl ? "کل طلبہ" : "Enrolled Students"}</th>
                        <th className="py-3.5 px-5 text-end">{isRtl ? "اقدامات" : "Actions"}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {paginatedClasses.map((cls) => (
                        <tr key={cls.id} className="hover:bg-slate-50/70 transition-colors">
                          <td className="py-3.5 px-5">
                            <button
                              type="button"
                              onClick={() => openClassProfile(cls)}
                              className="font-bold text-slate-900 hover:text-[#064E3B] hover:underline flex items-center gap-2.5 text-start cursor-pointer group"
                              title={isRtl ? "کلاس پروفائل اور طلبہ کی فہرست کھولیں" : "Open Class Profile & Roster"}
                            >
                              <div className="w-8 h-8 rounded-xl bg-emerald-50 border border-emerald-200/70 text-[#064E3B] flex items-center justify-center font-bold text-xs flex-shrink-0 group-hover:bg-emerald-100 transition-colors">
                                {cls.name.charAt(0)}
                              </div>
                              <span>{cls.name}</span>
                            </button>
                          </td>
                          <td className="py-3.5 px-4">
                            <span className="px-2.5 py-1 rounded-full bg-slate-100 text-slate-800 font-bold text-xs border border-slate-200/80">
                              {isRtl ? `سیکشن ${cls.section}` : `Section ${cls.section}`}
                            </span>
                          </td>
                          <td className="py-3.5 px-4 text-slate-600">
                            {cls.class_teacher_name && cls.class_teacher_name !== "Unassigned" ? (
                              <button
                                type="button"
                                onClick={() => openStaffProfile(undefined, cls.class_teacher_name)}
                                className="font-bold text-slate-800 cursor-pointer hover:text-[#064E3B] hover:underline transition-colors text-start"
                                title={isRtl ? "استاد کا پروفائل دیکھیں" : "View Teacher Profile"}
                              >
                                {cls.class_teacher_name}
                              </button>
                            ) : (
                              <span className="text-slate-400">{isRtl ? "غیر مختص" : "Unassigned"}</span>
                            )}
                          </td>
                          <td className="py-3.5 px-4 text-center">
                            <button
                              type="button"
                              onClick={() => openClassProfile(cls)}
                              className="inline-flex items-center justify-center px-3 py-1 rounded-full bg-emerald-50 hover:bg-emerald-100 text-[#064E3B] font-extrabold text-xs cursor-pointer transition-colors"
                              title={isRtl ? "طلبہ کی فہرست دیکھیں" : "View enrolled roster"}
                            >
                              {cls.student_count || 0}
                            </button>
                          </td>
                          <td className="py-3 px-5">
                            <div className="flex items-center justify-end gap-1.5">
                              <button
                                type="button"
                                onClick={() => openClassProfile(cls)}
                                className="min-h-[44px] min-w-[44px] rounded-xl border border-slate-200 bg-white hover:bg-emerald-50 hover:border-emerald-300 text-slate-600 hover:text-[#064E3B] flex items-center justify-center cursor-pointer transition-colors"
                                title={isRtl ? "کلاس پروفائل دیکھیں" : "View Class Profile"}
                                aria-label="View Class Profile"
                              >
                                <Eye className="w-4 h-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => openEditClassModal(cls)}
                                className="min-h-[44px] min-w-[44px] rounded-xl border border-slate-200 bg-white hover:bg-slate-100 text-slate-600 hover:text-slate-900 flex items-center justify-center cursor-pointer transition-colors"
                                title={isRtl ? "کلاس میں ترمیم کریں" : "Edit Class"}
                                aria-label="Edit Class"
                              >
                                <Edit3 className="w-4 h-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleRequestDeleteClass(cls)}
                                className="min-h-[44px] min-w-[44px] rounded-xl border border-rose-200 bg-white hover:bg-rose-50 text-rose-600 flex items-center justify-center cursor-pointer transition-colors"
                                title={isRtl ? "کلاس حذف کریں" : "Delete Class"}
                                aria-label="Delete Class"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setStudentFormData((prev) => ({ ...prev, class_id: cls.id }));
                                  setShowStudentModal(true);
                                }}
                                className="px-3.5 py-2 min-h-[44px] rounded-xl bg-emerald-50 hover:bg-[#064E3B] text-[#064E3B] hover:text-white border border-emerald-200 text-xs font-bold flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors"
                              >
                                <UserPlus className="w-3.5 h-3.5 flex-shrink-0" />
                                <span>{isRtl ? "+ داخلہ" : "+ Admit to Class"}</span>
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <PaginationControls
                  currentPage={classesPage}
                  totalItems={filteredClasses.length}
                  pageSize={PAGE_SIZE}
                  onPageChange={setClassesPage}
                  isRtl={isRtl}
                />
              </>
            )}
          </div>
        )}

        {/* ========================================================================= */}
        {/* TAB 4: STAFF MANAGEMENT (PRINCIPAL ONLY) */}
        {/* ========================================================================= */}
        {activeTab === "staff" && !isAccountant && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2 className="text-2xl font-extrabold text-slate-900 tracking-tight">Staff Management</h2>
                <p className="text-xs sm:text-sm text-slate-500">
                  Add teachers and accountants. The system auto-generates temporary IDs and login passwords.
                </p>
              </div>
              <button
                onClick={() => {
                  setCreatedStaffCreds(null);
                  setShowStaffModal(true);
                }}
                className="px-4 py-2.5 rounded-xl bg-[#0B3B2E] hover:bg-[#082C22] text-white font-semibold text-xs shadow-2xs flex items-center gap-1.5 min-h-[44px] transition-all cursor-pointer"
              >
                <UserPlus className="w-4 h-4 text-emerald-300" />
                <span>Add Teacher or Accountant</span>
              </button>
            </div>

            {createdStaffCreds && (
              <div className="p-5 rounded-2xl bg-emerald-50 border-2 border-emerald-500/50 shadow-sm space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                    <span className="font-bold text-emerald-950 text-sm">
                      Staff Member Successfully Registered!
                    </span>
                  </div>
                  <button
                    onClick={() => setCreatedStaffCreds(null)}
                    className="text-xs text-slate-500 hover:text-slate-800"
                  >
                    Dismiss
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 bg-white p-4 rounded-xl border border-emerald-200 text-xs">
                  <div>
                    <span className="text-slate-400 block text-[10px] uppercase font-bold">Staff Name</span>
                    <span className="font-bold text-slate-900">{createdStaffCreds.staff.name}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[10px] uppercase font-bold">Role</span>
                    <span className="font-bold text-emerald-700">{createdStaffCreds.staff.role}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[10px] uppercase font-bold">Login Identifier</span>
                    <span className="font-mono font-bold text-slate-900">{createdStaffCreds.staff.identifier}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[10px] uppercase font-bold">Temporary Password</span>
                    <span className="font-mono font-bold text-emerald-600">{createdStaffCreds.rawPassword}</span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <a
                    href={formatWhatsAppUrl(
                      createdStaffCreds.staff.phone || "",
                      `Assalam-o-Alaikum ${createdStaffCreds.staff.name},\nAapka Attendlix portal account ban chuka hai.\n\nLogin URL: https://attendlix.vercel.app/login\nIdentifier: ${createdStaffCreds.staff.identifier}\nPassword: ${createdStaffCreds.rawPassword}\n\nShukriya.`
                    )}
                    target="_blank"
                    rel="noreferrer"
                    className="px-4 py-2 rounded-lg bg-green-600 hover:bg-green-700 text-white font-semibold text-xs flex items-center gap-2 shadow-2xs"
                  >
                    <MessageSquare className="w-3.5 h-3.5" />
                    <span>Send Credentials via WhatsApp</span>
                  </a>

                  <button
                    onClick={() =>
                      copyToClipboard(
                        `Attendlix Login:\nURL: https://attendlix.vercel.app/login\nID: ${createdStaffCreds.staff.identifier}\nPassword: ${createdStaffCreds.rawPassword}`,
                        "staff-copy"
                      )
                    }
                    className="px-3.5 py-2 rounded-lg bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 font-semibold text-xs flex items-center gap-1.5"
                  >
                    {copiedKey === "staff-copy" ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-600" />
                        <span>Copied!</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>Copy Credentials</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            )}

            {directoryActionNotice && (
              <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs font-semibold flex items-center justify-between gap-2 shadow-2xs">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                  <span>{directoryActionNotice}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setDirectoryActionNotice(null)}
                  className="text-emerald-700 hover:text-emerald-900 text-xs font-bold cursor-pointer"
                >
                  ✕
                </button>
              </div>
            )}

            {/* Staff Search, Status Filters & Monthly Attendance Month/Year Selector */}
            {staffList.length > 0 && (
              <div className="bg-white p-3.5 sm:p-4 rounded-2xl border border-slate-200/80 shadow-2xs space-y-3">
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                  {/* Search Input */}
                  <div className="relative flex-1 max-w-md">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3 rtl:left-auto rtl:right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      value={staffMgmtSearchQuery}
                      onChange={(e) => setStaffMgmtSearchQuery(e.target.value)}
                      placeholder={
                        isRtl
                          ? "نام، آئی ڈی، عہدہ یا فون نمبر سے عملہ تلاش کریں..."
                          : "Search staff by name, ID, role, or phone number..."
                      }
                      className="w-full pl-9 pr-9 rtl:pl-9 rtl:pr-9 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500 min-h-[44px]"
                    />
                    {staffMgmtSearchQuery && (
                      <button
                        type="button"
                        onClick={() => setStaffMgmtSearchQuery("")}
                        className="absolute right-3 rtl:right-auto rtl:left-3 top-1/2 -translate-y-1/2 text-xs text-slate-400 hover:text-slate-700 font-bold cursor-pointer"
                      >
                        ✕
                      </button>
                    )}
                  </div>

                  {/* Monthly Attendance Summary Month / Year Selector */}
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5 text-emerald-600" />
                      <span>{isRtl ? "ماہانہ حاضری:" : "Monthly Attendance:"}</span>
                    </span>
                    <select
                      value={staffSummaryMonth}
                      onChange={(e) => setStaffSummaryMonth(Number(e.target.value))}
                      className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500 min-h-[40px]"
                    >
                      {[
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
                      ].map((mName, idx) => (
                        <option key={mName} value={idx}>
                          {mName}
                        </option>
                      ))}
                    </select>
                    <select
                      value={staffSummaryYear}
                      onChange={(e) => setStaffSummaryYear(Number(e.target.value))}
                      className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500 min-h-[40px]"
                    >
                      {[2025, 2026, 2027].map((yr) => (
                        <option key={yr} value={yr}>
                          {yr}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Status Filter Pills + Counter */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-2.5 border-t border-slate-100">
                  <div className="flex items-center gap-1.5 overflow-x-auto whitespace-nowrap scrollbar-none py-0.5">
                    <span className="text-[11px] font-bold uppercase text-slate-400 me-1 flex-shrink-0">Status:</span>
                    {(
                      [
                        { id: "ALL", label: `All (${staffList.length})` },
                        {
                          id: "ACTIVE",
                          label: `Active (${staffList.filter((s) => (s.status || "ACTIVE") === "ACTIVE").length})`,
                        },
                        {
                          id: "SUSPENDED",
                          label: `Suspended (${staffList.filter((s) => s.status === "SUSPENDED").length})`,
                        },
                        {
                          id: "INACTIVE",
                          label: `Inactive (${staffList.filter((s) => s.status === "INACTIVE").length})`,
                        },
                      ] as const
                    ).map((stFilter) => {
                      const active = staffMgmtStatusFilter === stFilter.id;
                      return (
                        <button
                          key={stFilter.id}
                          type="button"
                          onClick={() => setStaffMgmtStatusFilter(stFilter.id)}
                          className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap flex-shrink-0 min-h-[44px] cursor-pointer ${
                            active
                              ? "bg-[#0B3B2E] text-white shadow-2xs"
                              : "bg-slate-100 text-slate-600 hover:bg-slate-200/80"
                          }`}
                        >
                          {stFilter.label}
                        </button>
                      );
                    })}
                  </div>

                  <span className="text-xs font-semibold text-slate-500">
                    Showing {filteredStaffMgmt.length} of {staffList.length} staff
                  </span>
                </div>
              </div>
            )}

            {/* Staff (Empty State or Mobile Cards / Desktop Table) */}
            {staffList.length === 0 ? (
              <div className="p-8 sm:p-12 rounded-2xl bg-white border border-slate-200 text-center space-y-4 shadow-2xs">
                <div className="w-14 h-14 mx-auto rounded-2xl bg-emerald-50 text-emerald-700 flex items-center justify-center">
                  <Users className="w-7 h-7" />
                </div>
                <div className="max-w-md mx-auto space-y-1">
                  <h3 className="font-bold text-slate-900 text-base">
                    {isRtl ? "کوئی عملہ / استاد موجود نہیں" : "No Staff Members Found"}
                  </h3>
                  <p className="text-xs text-slate-500">
                    {isRtl
                      ? "اسکول فیکلٹی میں اساتذہ یا اکاؤنٹنٹس شامل کریں تاکہ وہ پورٹل لاگ ان کر سکیں۔"
                      : "Add teachers, accountants, or administrators to your school faculty to generate login IDs and assign classes."}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setCreatedStaffCreds(null);
                    setShowStaffModal(true);
                  }}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0B3B2E] hover:bg-[#082C22] text-white font-bold text-xs min-h-[44px] shadow-sm transition-all cursor-pointer"
                >
                  <UserPlus className="w-4 h-4 text-emerald-300" />
                  <span>{isRtl ? "+ عملہ شامل کریں" : "+ Add Staff Member"}</span>
                </button>
              </div>
            ) : filteredStaffMgmt.length === 0 ? (
              <div className="p-10 rounded-2xl bg-white border border-slate-200 text-center space-y-2 shadow-2xs">
                <Search className="w-8 h-8 text-slate-300 mx-auto" />
                <p className="text-sm font-semibold text-slate-600">
                  No staff members match your search or status filter.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setStaffMgmtSearchQuery("");
                    setStaffMgmtStatusFilter("ALL");
                  }}
                  className="text-xs font-bold text-emerald-700 hover:underline cursor-pointer"
                >
                  Clear filters
                </button>
              </div>
            ) : (
              <>
                {/* 1. Mobile Cards (< 768px) */}
                <div className="space-y-3 block md:hidden">
                  {paginatedStaffMgmt.map((st) => {
                    const mSum = currentUser
                      ? getStaffMonthlyAttendanceSummary(
                          currentUser.school_id,
                          st.id,
                          staffSummaryYear,
                          staffSummaryMonth
                        )
                      : { present: 0, late: 0, absent: 0, onLeave: 0 };
                    const curStatus: AccountStatus = (st.status as AccountStatus) || "ACTIVE";

                    return (
                      <div
                        key={st.id}
                        className="p-4 rounded-2xl bg-white border border-slate-200 shadow-2xs space-y-3"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-center gap-2.5">
                            <button
                              type="button"
                              onClick={() =>
                                setSelectedStaffForProfile({
                                  ...st,
                                })
                              }
                              className="flex-shrink-0 cursor-pointer hover:opacity-85 transition-opacity"
                              title="View Staff Profile"
                            >
                              {st.avatar_url ? (
                                <img
                                  src={st.avatar_url}
                                  alt={st.name}
                                  className="w-9 h-9 rounded-full object-cover border border-slate-200"
                                />
                              ) : (
                                <div className="w-9 h-9 rounded-full bg-emerald-50 text-emerald-700 font-bold text-xs flex items-center justify-center border border-emerald-200">
                                  {st.name.substring(0, 2).toUpperCase()}
                                </div>
                              )}
                            </button>
                            <div>
                              <button
                                type="button"
                                onClick={() => setSelectedStaffForProfile(st)}
                                className="font-extrabold text-slate-900 text-sm text-left cursor-pointer hover:text-emerald-700 hover:underline transition-colors block"
                                title="View Staff Profile"
                              >
                                {st.name}
                              </button>
                              <div className="text-xs text-slate-500 font-mono mt-0.5">
                                {st.identifier} • {st.phone || "—"}
                              </div>
                            </div>
                          </div>
                          <div className="flex flex-col items-end gap-1">
                            <span
                              className={`px-2 py-0.5 rounded-full font-bold text-[10px] ${
                                st.role === "TEACHER"
                                  ? "bg-blue-50 text-blue-700 border border-blue-200"
                                  : "bg-amber-50 text-amber-700 border border-amber-200"
                              }`}
                            >
                              {st.role}
                            </span>
                            {renderStatusBadge(curStatus)}
                          </div>
                        </div>

                        {/* Monthly Attendance Record Summary */}
                        <div className="grid grid-cols-4 gap-1.5 text-center bg-slate-50 p-2 rounded-xl border border-slate-100 text-[10px]">
                          <div>
                            <span className="text-slate-400 font-bold block">Present</span>
                            <span className="font-extrabold text-emerald-700 text-xs">{mSum.present}</span>
                          </div>
                          <div>
                            <span className="text-slate-400 font-bold block">Late</span>
                            <span className="font-extrabold text-amber-700 text-xs">{mSum.late}</span>
                          </div>
                          <div>
                            <span className="text-slate-400 font-bold block">Leave</span>
                            <span className="font-extrabold text-indigo-700 text-xs">{mSum.onLeave}</span>
                          </div>
                          <div>
                            <span className="text-slate-400 font-bold block">Absent</span>
                            <span className="font-extrabold text-rose-700 text-xs">{mSum.absent}</span>
                          </div>
                        </div>

                        {/* Status Selector & Delete */}
                        <div className="flex items-center justify-between gap-2 pt-1 border-t border-slate-100">
                          <select
                            value={curStatus}
                            onChange={(e) => handleChangeStaffStatus(st, e.target.value as AccountStatus)}
                            className="flex-1 px-2.5 py-2 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-700 min-h-[40px]"
                            aria-label="Account Status"
                          >
                            <option value="ACTIVE">Status: Active</option>
                            <option value="SUSPENDED">Status: Suspended</option>
                            <option value="INACTIVE">Status: Inactive</option>
                          </select>
                          <button
                            type="button"
                            onClick={() =>
                              setConfirmDeleteModal({
                                type: "STAFF",
                                id: st.id,
                                title: `Delete ${st.name}?`,
                                description: `Permanently delete ${st.name} (${st.identifier})? Their login access will be revoked and assigned classes will become Unassigned.`,
                              })
                            }
                            className="px-3 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 font-bold text-xs flex items-center gap-1 min-h-[40px] cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>Delete</span>
                          </button>
                        </div>

                        <div className="grid grid-cols-2 gap-2">
                          <button
                            type="button"
                            onClick={() => setSelectedStaffForProfile(st)}
                            className="w-full py-2 px-3 rounded-xl bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 font-semibold text-xs flex items-center justify-center gap-1.5 min-h-[44px] transition-all shadow-2xs cursor-pointer"
                          >
                            <Eye className="w-3.5 h-3.5 text-slate-500" />
                            <span>Profile</span>
                          </button>
                          {st.phone ? (
                            <a
                              href={formatWhatsAppUrl(st.phone, `Assalam-o-Alaikum ${st.name}, from ${schoolData?.name}.`)}
                              target="_blank"
                              rel="noreferrer"
                              className="w-full py-2 px-3 rounded-xl bg-green-50 hover:bg-green-100 text-green-800 border border-green-200 font-bold text-xs flex items-center justify-center gap-1.5 min-h-[44px] transition-all"
                            >
                              <MessageSquare className="w-4 h-4 text-green-600" />
                              <span>WhatsApp</span>
                            </a>
                          ) : (
                            <div className="flex items-center justify-center text-xs text-slate-400">No Phone</div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* 2. Desktop Table (>= 768px) */}
                <div className="hidden md:block bg-white rounded-2xl border border-slate-200 overflow-x-auto shadow-2xs">
                  <table className="w-full text-start text-xs sm:text-sm">
                    <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold">
                      <tr>
                        <th className="py-3 px-4 sm:px-5 text-start">Staff Member</th>
                        <th className="py-3 px-3 text-start">Role & ID</th>
                        <th className="py-3 px-3 text-start">Phone</th>
                        <th className="py-3 px-3 text-start">Monthly Attendance</th>
                        <th className="py-3 px-3 text-start">Account Status</th>
                        <th className="py-3 px-4 text-end">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {paginatedStaffMgmt.map((st) => {
                        const mSum = currentUser
                          ? getStaffMonthlyAttendanceSummary(
                              currentUser.school_id,
                              st.id,
                              staffSummaryYear,
                              staffSummaryMonth
                            )
                          : { present: 0, late: 0, absent: 0, onLeave: 0 };
                        const curStatus: AccountStatus = (st.status as AccountStatus) || "ACTIVE";

                        return (
                          <tr key={st.id} className="hover:bg-slate-50/60 transition-colors">
                            <td className="py-3.5 px-4 sm:px-5 font-bold text-slate-900">
                              <div className="flex items-center gap-2.5">
                                <button
                                  type="button"
                                  onClick={() => setSelectedStaffForProfile(st)}
                                  className="flex-shrink-0 cursor-pointer hover:opacity-85 transition-opacity"
                                  title="View Staff Profile"
                                >
                                  {st.avatar_url ? (
                                    <img
                                      src={st.avatar_url}
                                      alt={st.name}
                                      className="w-8 h-8 rounded-full object-cover border border-slate-200"
                                    />
                                  ) : (
                                    <div className="w-8 h-8 rounded-full bg-emerald-50 text-emerald-700 font-bold text-xs flex items-center justify-center border border-emerald-200">
                                      {st.name.substring(0, 2).toUpperCase()}
                                    </div>
                                  )}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setSelectedStaffForProfile(st)}
                                  className="font-bold text-slate-900 text-start cursor-pointer hover:text-emerald-700 hover:underline transition-colors"
                                  title="View Staff Profile"
                                >
                                  {st.name}
                                </button>
                              </div>
                            </td>
                            <td className="py-3.5 px-3">
                              <span
                                className={`px-2 py-0.5 rounded font-bold text-[10px] ${
                                  st.role === "TEACHER"
                                    ? "bg-blue-50 text-blue-700 border border-blue-200"
                                    : "bg-amber-50 text-amber-700 border border-amber-200"
                                }`}
                              >
                                {st.role}
                              </span>
                              <div className="font-mono text-[11px] text-slate-500 mt-0.5">{st.identifier}</div>
                            </td>
                            <td className="py-3.5 px-3 text-xs font-mono text-slate-600">{st.phone || "—"}</td>
                            <td className="py-3.5 px-3">
                              <div className="flex flex-wrap items-center gap-1 text-[10px] font-bold">
                                <span className="px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200">
                                  P:{mSum.present}
                                </span>
                                <span className="px-1.5 py-0.5 rounded bg-amber-50 text-amber-700 border border-amber-200">
                                  L:{mSum.late}
                                </span>
                                <span className="px-1.5 py-0.5 rounded bg-indigo-50 text-indigo-700 border border-indigo-200">
                                  Lv:{mSum.onLeave}
                                </span>
                                <span className="px-1.5 py-0.5 rounded bg-rose-50 text-rose-700 border border-rose-200">
                                  A:{mSum.absent}
                                </span>
                              </div>
                            </td>
                            <td className="py-3.5 px-3">
                              <div className="flex items-center gap-1.5">
                                {renderStatusBadge(curStatus)}
                                <select
                                  value={curStatus}
                                  onChange={(e) => handleChangeStaffStatus(st, e.target.value as AccountStatus)}
                                  className="px-2 py-1 rounded-lg border border-slate-200 bg-white text-[11px] font-semibold text-slate-700 cursor-pointer"
                                  aria-label={`Change status for ${st.name}`}
                                >
                                  <option value="ACTIVE">Active</option>
                                  <option value="SUSPENDED">Suspended</option>
                                  <option value="INACTIVE">Inactive</option>
                                </select>
                              </div>
                            </td>
                            <td className="py-3.5 px-4 text-end">
                              <div className="flex items-center justify-end gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => setSelectedStaffForProfile(st)}
                                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 hover:border-emerald-500 hover:bg-emerald-50 text-slate-700 hover:text-emerald-700 text-xs font-semibold transition-all shadow-2xs cursor-pointer"
                                  title="View Profile & Monthly Attendance"
                                >
                                  <Eye className="w-3.5 h-3.5" />
                                  <span>Profile</span>
                                </button>
                                {st.phone && (
                                  <a
                                    href={formatWhatsAppUrl(
                                      st.phone,
                                      `Assalam-o-Alaikum ${st.name}, from ${schoolData?.name}.`
                                    )}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-green-50 hover:bg-green-100 text-green-700 border border-green-200 font-semibold text-xs transition-colors"
                                    title="WhatsApp"
                                  >
                                    <MessageSquare className="w-3.5 h-3.5 text-green-600" />
                                  </a>
                                )}
                                <button
                                  type="button"
                                  onClick={() =>
                                    setConfirmDeleteModal({
                                      type: "STAFF",
                                      id: st.id,
                                      title: `Delete ${st.name}?`,
                                      description: `Permanently delete ${st.name} (${st.identifier})? Their login access will be revoked and assigned classes will become Unassigned.`,
                                    })
                                  }
                                  className="p-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200 transition-colors cursor-pointer"
                                  title="Delete Staff Permanently"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                <PaginationControls
                  currentPage={staffMgmtPage}
                  totalItems={filteredStaffMgmt.length}
                  pageSize={PAGE_SIZE}
                  onPageChange={setStaffMgmtPage}
                  isRtl={isRtl}
                />
              </>
            )}
      </div>
        )}

        {/* ========================================================================= */}
        {/* TAB 5: STUDENT ADMISSIONS (PRINCIPAL ONLY — CALM ROSTER & CLASS DROPDOWN) */}
        {/* ========================================================================= */}
        {activeTab === "students" && !isAccountant && (() => {
          const hasActiveStudentFilter =
            studentClassFilter !== "ALL" ||
            studentStatusFilter !== "ALL" ||
            studentSearchQuery.trim() !== "";

          const getStatusSelectStyles = (st: AccountStatus) => {
            if (st === "SUSPENDED") {
              return "bg-rose-50 text-rose-700 border-rose-200 focus:ring-rose-500/20";
            }
            if (st === "INACTIVE") {
              return "bg-amber-50 text-amber-800 border-amber-200 focus:ring-amber-500/20";
            }
            return "bg-emerald-50 text-[#064E3B] border-emerald-200 focus:ring-[#10B981]/25";
          };

          const getInitials = (name: string) => {
            const parts = (name || "").trim().split(/\s+/).filter(Boolean);
            if (parts.length >= 2) {
              return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
            }
            return (name || "ST").substring(0, 2).toUpperCase();
          };

          return (
            <div className="space-y-5">
              {/* 1. Clean Top Header */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3.5">
                <div className="min-w-0">
                  <div className="flex items-center gap-2.5 flex-wrap">
                    <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight flex items-center gap-2">
                      <GraduationCap className="w-5 h-5 sm:w-6 sm:h-6 text-[#064E3B] flex-shrink-0" />
                      <span>{isRtl ? "داخلہ طلبہ" : "Student Admissions"}</span>
                    </h2>
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-50 border border-emerald-200/80 text-[#064E3B] text-xs font-bold tabular-nums">
                      {hasActiveStudentFilter
                        ? isRtl
                          ? `${filteredStudents.length} / ${studentDirectoryStats.total} طلبہ`
                          : `${filteredStudents.length} / ${studentDirectoryStats.total} Shown`
                        : isRtl
                        ? `${studentDirectoryStats.total} کل طلبہ`
                        : `${studentDirectoryStats.total} Students`}
                    </span>
                  </div>
                  <p className="text-xs sm:text-sm text-slate-500 mt-1">
                    {isRtl
                      ? "نئے طلبہ داخل کریں، کلاس لسٹ سنبھالیں اور حاضری و فیس کے لیے والدین کا واٹس ایپ لنک کریں۔"
                      : "Register new students, manage class rosters, and link parents via WhatsApp for attendance & fee notices."}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 flex-shrink-0">
                  <button
                    type="button"
                    onClick={handleOpenPromoteModal}
                    className="px-4 py-2.5 min-h-[44px] rounded-xl bg-white hover:bg-slate-50 text-slate-800 border border-slate-200 hover:border-[#047857]/40 font-semibold text-xs sm:text-sm shadow-2xs inline-flex items-center gap-1.5 transition-all active:scale-[0.98] cursor-pointer"
                    title={isRtl ? "طلباء کو اگلی کلاس میں پروموٹ کریں" : "Bulk promote students from one class to next grade"}
                  >
                    <TrendingUp className="w-4 h-4 text-[#047857]" />
                    <span>{isRtl ? "کلاس پروموٹ کریں" : "Promote Class"}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setCreatedStudentCreds(null);
                      setShowStudentModal(true);
                    }}
                    className="px-4 py-2.5 min-h-[44px] rounded-xl bg-[#064E3B] hover:bg-[#053E2F] text-white font-semibold text-xs sm:text-sm shadow-2xs inline-flex items-center gap-1.5 transition-all active:scale-[0.98] cursor-pointer"
                  >
                    <UserPlus className="w-4 h-4 text-emerald-300" />
                    <span>{isRtl ? "+ نیا طالب علم داخل کریں" : "+ Admit New Student"}</span>
                  </button>
                </div>
              </div>

              {promotionNotice && (
                <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-950 text-xs font-semibold flex items-center justify-between gap-2 shadow-2xs">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-[#064E3B] flex-shrink-0" />
                    <span>{promotionNotice}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setPromotionNotice(null)}
                    className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-lg text-[#064E3B] hover:bg-emerald-100 text-xs font-bold cursor-pointer"
                  >
                    ✕
                  </button>
                </div>
              )}

              {createdStudentCreds && (
                <div className="p-5 rounded-2xl bg-emerald-50 border border-emerald-200 shadow-2xs space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <CheckCircle2 className="w-5 h-5 text-[#064E3B]" />
                      <span className="font-bold text-emerald-950 text-sm">
                        {isRtl ? "طالب علم کا داخلہ مکمل! والدین کا واٹس ایپ لنک ہو گیا۔" : "Student Admitted! Parent WhatsApp Linked."}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setCreatedStudentCreds(null)}
                      className="text-xs font-semibold text-slate-600 hover:text-slate-900 min-h-[36px] px-2 cursor-pointer"
                    >
                      {isRtl ? "بند کریں" : "Dismiss"}
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 bg-white p-4 rounded-xl border border-emerald-200/80 text-xs">
                    <div>
                      <span className="text-slate-400 block text-[10px] uppercase font-bold">
                        {isRtl ? "طالب علم کا نام" : "Student Name"}
                      </span>
                      <span className="font-bold text-slate-900">
                        {createdStudentCreds.student.name} (Roll #{createdStudentCreds.student.roll_no})
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-400 block text-[10px] uppercase font-bold">
                        {isRtl ? "کلاس اور سیکشن" : "Class & Section"}
                      </span>
                      <span className="font-bold text-slate-800">
                        {createdStudentCreds.student.class_name} - {createdStudentCreds.student.section}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-400 block text-[10px] uppercase font-bold">
                        {isRtl ? "لاگ ان آئی ڈی" : "Student Login ID"}
                      </span>
                      <span dir="ltr" className="font-mono font-bold text-slate-900">
                        {createdStudentCreds.student.student_id}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-400 block text-[10px] uppercase font-bold">
                        {isRtl ? "پاس ورڈ" : "Password"}
                      </span>
                      <span dir="ltr" className="font-mono font-bold text-[#047857]">
                        {createdStudentCreds.rawPassword}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5">
                    <a
                      href={formatWhatsAppUrl(
                        createdStudentCreds.student.parent_whatsapp,
                        `Mohtaram Parent,\n${createdStudentCreds.student.name} ki admission ${schoolData?.name} mein confirm ho chuki hai.\n\nStudent Portal:\nURL: https://attendlix.vercel.app/login\nStudent ID: ${createdStudentCreds.student.student_id}\nPassword: ${createdStudentCreds.rawPassword}\n\nHazri aur fees ke updates is WhatsApp par mosool honge.`
                      )}
                      target="_blank"
                      rel="noreferrer"
                      className="px-4 py-2 min-h-[44px] rounded-xl bg-[#064E3B] hover:bg-[#053E2F] text-white font-semibold text-xs inline-flex items-center gap-2 shadow-2xs"
                    >
                      <MessageSquare className="w-3.5 h-3.5 text-emerald-300" />
                      <span>{isRtl ? "واٹس ایپ پر خوش آمدید نوٹس بھیجیں" : "Send Welcome Notice on WhatsApp"}</span>
                    </a>

                    <button
                      type="button"
                      onClick={() =>
                        copyToClipboard(
                          `Attendlix Student Credentials:\nStudent: ${createdStudentCreds.student.name}\nID: ${createdStudentCreds.student.student_id}\nPassword: ${createdStudentCreds.rawPassword}`,
                          "student-copy"
                        )
                      }
                      className="px-3.5 py-2 min-h-[44px] rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 font-semibold text-xs inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      {copiedKey === "student-copy" ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-[#047857]" />
                          <span>{isRtl ? "کاپی ہو گیا!" : "Copied!"}</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          <span>{isRtl ? "لاگ ان تفصیلات کاپی کریں" : "Copy Credentials"}</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              )}

              {directoryActionNotice && (
                <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-950 text-xs font-semibold flex items-center justify-between gap-2 shadow-2xs">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-[#064E3B] flex-shrink-0" />
                    <span>{directoryActionNotice}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setDirectoryActionNotice(null)}
                    className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-lg text-[#064E3B] hover:bg-emerald-100 text-xs font-bold cursor-pointer"
                  >
                    ✕
                  </button>
                </div>
              )}

              {/* 2. Single Unified Filter Toolbar (Search + Class Dropdown + Status Pills) */}
              {studentsList.length > 0 && (
                <div className="bg-white p-3.5 sm:p-4 rounded-2xl border border-slate-200/80 shadow-2xs">
                  <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3">
                    {/* Left: Search Input + Class Dropdown */}
                    <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 flex-1 min-w-0">
                      <div className="relative flex-1 min-w-0">
                        <Search className="w-4 h-4 text-slate-400 absolute left-3.5 rtl:left-auto rtl:right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <input
                          type="text"
                          value={studentSearchQuery}
                          onChange={(e) => setStudentSearchQuery(e.target.value)}
                          placeholder={
                            isRtl
                              ? "نام، رول نمبر، طالب علم آئی ڈی یا واٹس ایپ تلاش کریں..."
                              : "Search by name, roll #, student ID, or WhatsApp..."
                          }
                          aria-label={isRtl ? "طلباء تلاش کریں" : "Search students"}
                          className="w-full ps-10 pe-10 py-2 bg-[#F8FAFC] border border-slate-200 rounded-xl text-xs font-medium text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#10B981]/25 focus:border-[#064E3B] min-h-[44px] transition-colors"
                        />
                        {studentSearchQuery && (
                          <button
                            type="button"
                            onClick={() => setStudentSearchQuery("")}
                            className="absolute right-2 rtl:right-auto rtl:left-2 top-1/2 -translate-y-1/2 min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-lg text-xs text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 font-bold cursor-pointer"
                            aria-label={isRtl ? "تلاش صاف کریں" : "Clear search"}
                          >
                            ✕
                          </button>
                        )}
                      </div>

                      {/* Accessible Class Dropdown */}
                      <div className="relative sm:w-56 flex-shrink-0">
                        <select
                          value={studentClassFilter}
                          onChange={(e) => setStudentClassFilter(e.target.value)}
                          aria-label={isRtl ? "کلاس کے لحاظ سے فلٹر کریں" : "Filter by class"}
                          className="w-full appearance-none ps-3.5 pe-9 py-2 min-h-[44px] text-xs font-semibold bg-[#F8FAFC] hover:bg-emerald-50/40 text-slate-800 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#10B981]/25 focus:border-[#064E3B] transition-colors cursor-pointer"
                        >
                          <option value="ALL">
                            {isRtl
                              ? `تمام کلاسز (${studentDirectoryStats.total})`
                              : `All Classes (${studentDirectoryStats.total})`}
                          </option>
                          {classesList.map((cls) => {
                            const countInCls = studentDirectoryStats.byClass[cls.id] || 0;
                            return (
                              <option key={cls.id} value={cls.id}>
                                {cls.name} — {cls.section} ({countInCls})
                              </option>
                            );
                          })}
                        </select>
                        <ChevronDown className="w-3.5 h-3.5 text-[#064E3B] absolute right-3 rtl:right-auto rtl:left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                      </div>
                    </div>

                    {/* Right: Status Filter Pills + Optional Reset */}
                    <div className="flex items-center justify-between xl:justify-end gap-2 flex-wrap">
                      <div className="flex items-center gap-1.5 overflow-x-auto whitespace-nowrap scrollbar-none py-0.5">
                        {(
                          [
                            {
                              id: "ALL",
                              label: isRtl
                                ? `تمام (${studentDirectoryStats.total})`
                                : `All (${studentDirectoryStats.total})`,
                            },
                            {
                              id: "ACTIVE",
                              label: isRtl
                                ? `فعال (${studentDirectoryStats.active})`
                                : `Active (${studentDirectoryStats.active})`,
                            },
                            {
                              id: "SUSPENDED",
                              label: isRtl
                                ? `معطل (${studentDirectoryStats.suspended})`
                                : `Suspended (${studentDirectoryStats.suspended})`,
                            },
                            {
                              id: "INACTIVE",
                              label: isRtl
                                ? `غیر فعال (${studentDirectoryStats.inactive})`
                                : `Inactive (${studentDirectoryStats.inactive})`,
                            },
                          ] as const
                        ).map((stFilter) => {
                          const active = studentStatusFilter === stFilter.id;
                          return (
                            <button
                              key={stFilter.id}
                              type="button"
                              onClick={() => setStudentStatusFilter(stFilter.id)}
                              className={`px-3 py-2 min-h-[44px] rounded-xl text-xs whitespace-nowrap transition-colors flex-shrink-0 cursor-pointer ${
                                active
                                  ? "bg-[#064E3B] text-white font-bold shadow-2xs"
                                  : "bg-slate-100 text-slate-600 hover:bg-slate-200/80 font-semibold"
                              }`}
                            >
                              {stFilter.label}
                            </button>
                          );
                        })}
                      </div>

                      {hasActiveStudentFilter && (
                        <button
                          type="button"
                          onClick={() => {
                            setStudentSearchQuery("");
                            setStudentClassFilter("ALL");
                            setStudentStatusFilter("ALL");
                          }}
                          className="min-h-[44px] px-2.5 text-xs font-bold text-[#064E3B] hover:underline cursor-pointer flex-shrink-0"
                        >
                          {isRtl ? "صاف کریں" : "Reset"}
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* 3. Students List (Empty State or Mobile Cards / Desktop Table, 10 Entries per Page) */}
              {studentsList.length === 0 ? (
                <div className="p-8 sm:p-12 rounded-2xl bg-white border border-slate-200/80 text-center space-y-4 shadow-2xs">
                  <div className="w-14 h-14 mx-auto rounded-2xl bg-emerald-50 border border-emerald-100 text-[#064E3B] flex items-center justify-center">
                    <GraduationCap className="w-7 h-7" />
                  </div>
                  <div className="max-w-md mx-auto space-y-1">
                    <h3 className="font-bold text-slate-900 text-base">
                      {isRtl ? "ابھی تک کوئی طالب علم داخل نہیں ہوا" : "No Students Enrolled Yet"}
                    </h3>
                    <p className="text-xs text-slate-500 leading-relaxed">
                      {isRtl
                        ? "نئے طالب علم کو داخل کریں تاکہ ان کا لاگ ان آئی ڈی بنے اور والدین کے واٹس ایپ پر نوٹس بھیجے جا سکیں۔"
                        : "Admit your first student to automatically generate credentials, link parent WhatsApp numbers, and track academic records."}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setCreatedStudentCreds(null);
                      setShowStudentModal(true);
                    }}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#064E3B] hover:bg-[#053E2F] text-white font-bold text-xs min-h-[44px] shadow-2xs transition-colors cursor-pointer"
                  >
                    <UserPlus className="w-4 h-4 text-emerald-300" />
                    <span>{isRtl ? "+ پہلا طالب علم داخل کریں" : "+ Admit First Student"}</span>
                  </button>
                </div>
              ) : filteredStudents.length === 0 ? (
                <div className="p-10 rounded-2xl bg-white border border-slate-200/80 text-center space-y-3 shadow-2xs">
                  <div className="w-11 h-11 rounded-2xl bg-slate-100 text-slate-400 mx-auto flex items-center justify-center">
                    <Search className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-slate-800">
                      {isRtl ? "کوئی طالب علم نہیں ملا" : "No Matching Students"}
                    </p>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {isRtl
                        ? "منتخب کردہ کلاس، اسٹیٹس یا تلاش کے مطابق کوئی طالب علم موجود نہیں ہے۔"
                        : "No students match your current search, class, or status filter."}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setStudentSearchQuery("");
                      setStudentClassFilter("ALL");
                      setStudentStatusFilter("ALL");
                    }}
                    className="inline-flex items-center justify-center px-4 py-2 min-h-[44px] rounded-xl bg-[#064E3B] hover:bg-[#053E2F] text-white text-xs font-semibold cursor-pointer"
                  >
                    {isRtl ? "تمام فلٹرز صاف کریں" : "Clear All Filters"}
                  </button>
                </div>
              ) : (
                <>
                  {/* Mobile Cards (< 768px) */}
                  <div className="space-y-3 block md:hidden">
                    {paginatedStudents.map((std) => {
                      const curStatus: AccountStatus = (std.status as AccountStatus) || "ACTIVE";
                      return (
                        <div
                          key={std.id}
                          className="p-4 rounded-2xl bg-white border border-slate-200/80 shadow-2xs space-y-3"
                        >
                          <div className="flex items-start justify-between gap-2.5">
                            <div className="flex items-center gap-2.5 min-w-0">
                              <button
                                type="button"
                                onClick={() => setSelectedStudentForProfile(std)}
                                className="flex-shrink-0 cursor-pointer hover:opacity-85 transition-opacity"
                                title={isRtl ? "پروفائل دیکھیں" : "View Student Profile"}
                              >
                                {std.avatar_url ? (
                                  <img
                                    src={std.avatar_url}
                                    alt={std.name}
                                    className="w-10 h-10 rounded-full object-cover border border-slate-200"
                                  />
                                ) : (
                                  <div className="w-10 h-10 rounded-full bg-emerald-50 text-[#064E3B] font-bold text-xs flex items-center justify-center border border-emerald-200/80">
                                    {getInitials(std.name)}
                                  </div>
                                )}
                              </button>
                              <div className="min-w-0">
                                <button
                                  type="button"
                                  onClick={() => setSelectedStudentForProfile(std)}
                                  className="font-bold text-slate-900 text-sm text-start cursor-pointer hover:text-[#064E3B] hover:underline transition-colors block truncate max-w-full"
                                >
                                  {std.name}
                                </button>
                                <div dir="ltr" className="text-xs text-slate-500 font-mono tabular-nums">
                                  Roll #{std.roll_no} • {std.student_id}
                                </div>
                              </div>
                            </div>

                            <span className="px-2.5 py-1 rounded-full bg-slate-100 text-slate-700 text-[11px] font-semibold whitespace-nowrap flex-shrink-0">
                              {std.class_name} • {std.section}
                            </span>
                          </div>

                          <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100 text-xs">
                            <span className="text-slate-500">{isRtl ? "واٹس ایپ:" : "WhatsApp:"}</span>
                            <span dir="ltr" className="font-mono font-semibold text-slate-800">
                              {std.parent_whatsapp || "—"}
                            </span>
                          </div>

                          {/* Single Clean Status Selector (Zero Redundant Badge) + Actions */}
                          <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100">
                            <div className="relative flex-1">
                              <select
                                value={curStatus}
                                onChange={(e) => handleChangeStudentStatus(std, e.target.value as AccountStatus)}
                                aria-label={isRtl ? `${std.name} کا اسٹیٹس تبدیل کریں` : `Change status for ${std.name}`}
                                className={`w-full appearance-none ps-3 pe-8 py-2 min-h-[44px] rounded-xl border text-xs font-bold focus:outline-none focus:ring-2 transition-colors cursor-pointer ${getStatusSelectStyles(
                                  curStatus
                                )}`}
                              >
                                <option value="ACTIVE">{isRtl ? "فعال" : "Active"}</option>
                                <option value="SUSPENDED">{isRtl ? "معطل" : "Suspended"}</option>
                                <option value="INACTIVE">{isRtl ? "غیر فعال" : "Inactive"}</option>
                              </select>
                              <ChevronDown className="w-3.5 h-3.5 opacity-60 absolute right-2.5 rtl:right-auto rtl:left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                            </div>

                            <button
                              type="button"
                              onClick={() => setSelectedStudentForProfile(std)}
                              className="px-3 py-2 min-h-[44px] rounded-xl bg-white hover:bg-emerald-50 text-slate-700 hover:text-[#064E3B] border border-slate-200 font-semibold text-xs inline-flex items-center gap-1 cursor-pointer"
                              title={isRtl ? "پروفائل" : "Profile"}
                            >
                              <Eye className="w-3.5 h-3.5" />
                              <span>{isRtl ? "پروفائل" : "Profile"}</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => openEditStudentModal(std)}
                              className="px-3 py-2 min-h-[44px] rounded-xl bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 font-semibold text-xs inline-flex items-center gap-1 cursor-pointer"
                              title={isRtl ? "ترمیم" : "Edit"}
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                              <span>{isRtl ? "ترمیم" : "Edit"}</span>
                            </button>

                            <button
                              type="button"
                              onClick={() =>
                                setConfirmDeleteModal({
                                  type: "STUDENT",
                                  id: std.id,
                                  title: isRtl ? `${std.name} کو حذف کریں؟` : `Delete ${std.name}?`,
                                  description: isRtl
                                    ? `کیا آپ ${std.name} (${std.student_id}) کو مستقل طور پر حذف کرنا چاہتے ہیں؟`
                                    : `Permanently delete ${std.name} (${std.student_id}) from ${std.class_name} - ${std.section}? Pending portal access and unpaid fee vouchers will be removed.`,
                                })
                              }
                              className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 cursor-pointer"
                              title={isRtl ? "حذف کریں" : "Delete"}
                              aria-label={isRtl ? `${std.name} حذف کریں` : `Delete ${std.name}`}
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Desktop Table (>= 768px) */}
                  <div className="hidden md:block bg-white rounded-2xl border border-slate-200/80 overflow-x-auto shadow-2xs">
                    <table className="w-full text-start text-xs sm:text-sm">
                      <thead className="bg-[#F8FAFC] border-b border-slate-200/80 text-slate-500 text-xs font-bold uppercase tracking-wider">
                        <tr>
                          <th className="py-3.5 px-4 sm:px-5 text-start">{isRtl ? "رول" : "Roll"}</th>
                          <th className="py-3.5 px-3 text-start">{isRtl ? "طالب علم" : "Student Name"}</th>
                          <th className="py-3.5 px-3 text-start">{isRtl ? "کلاس" : "Class"}</th>
                          <th className="py-3.5 px-3 text-start">{isRtl ? "آئی ڈی و واٹس ایپ" : "ID & WhatsApp"}</th>
                          <th className="py-3.5 px-3 text-start">{isRtl ? "اسٹیٹس" : "Status"}</th>
                          <th className="py-3.5 px-4 sm:px-5 text-end">{isRtl ? "اعمال" : "Actions"}</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {paginatedStudents.map((std) => {
                          const curStatus: AccountStatus = (std.status as AccountStatus) || "ACTIVE";
                          return (
                            <tr key={std.id} className="hover:bg-[#F8FAFC]/80 transition-colors">
                              <td className="py-3.5 px-4 sm:px-5 font-mono font-bold text-slate-600 tabular-nums">
                                {std.roll_no}
                              </td>
                              <td className="py-3.5 px-3">
                                <div className="flex items-center gap-2.5">
                                  <button
                                    type="button"
                                    onClick={() => setSelectedStudentForProfile(std)}
                                    className="flex-shrink-0 cursor-pointer hover:opacity-85 transition-opacity"
                                    title={isRtl ? "پروفائل دیکھیں" : "View Student Profile"}
                                  >
                                    {std.avatar_url ? (
                                      <img
                                        src={std.avatar_url}
                                        alt={std.name}
                                        className="w-8 h-8 rounded-full object-cover border border-slate-200"
                                      />
                                    ) : (
                                      <div className="w-8 h-8 rounded-full bg-emerald-50 text-[#064E3B] font-bold text-[11px] flex items-center justify-center border border-emerald-200/80">
                                        {getInitials(std.name)}
                                      </div>
                                    )}
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setSelectedStudentForProfile(std)}
                                    className="font-bold text-slate-900 text-start cursor-pointer hover:text-[#064E3B] hover:underline transition-colors"
                                    title={isRtl ? "پروفائل دیکھیں" : "View Student Profile"}
                                  >
                                    {std.name}
                                  </button>
                                </div>
                              </td>
                              <td className="py-3.5 px-3">
                                <span className="px-2.5 py-1 rounded-full bg-slate-100 text-slate-700 font-semibold text-xs whitespace-nowrap">
                                  {std.class_name} • {std.section}
                                </span>
                              </td>
                              <td className="py-3.5 px-3">
                                <div dir="ltr" className="font-mono font-semibold text-slate-700 text-xs">
                                  {std.student_id}
                                </div>
                                <div dir="ltr" className="text-[11px] font-mono text-slate-500">
                                  {std.parent_whatsapp || "—"}
                                </div>
                              </td>
                              <td className="py-3.5 px-3">
                                <div className="relative inline-block">
                                  <select
                                    value={curStatus}
                                    onChange={(e) => handleChangeStudentStatus(std, e.target.value as AccountStatus)}
                                    aria-label={
                                      isRtl ? `${std.name} کا اسٹیٹس تبدیل کریں` : `Change status for ${std.name}`
                                    }
                                    className={`appearance-none ps-3 pe-7 py-1.5 min-h-[36px] rounded-full border text-xs font-bold focus:outline-none focus:ring-2 transition-colors cursor-pointer ${getStatusSelectStyles(
                                      curStatus
                                    )}`}
                                  >
                                    <option value="ACTIVE">{isRtl ? "فعال" : "Active"}</option>
                                    <option value="SUSPENDED">{isRtl ? "معطل" : "Suspended"}</option>
                                    <option value="INACTIVE">{isRtl ? "غیر فعال" : "Inactive"}</option>
                                  </select>
                                  <ChevronDown className="w-3.5 h-3.5 opacity-60 absolute right-2.5 rtl:right-auto rtl:left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                                </div>
                              </td>
                              <td className="py-3.5 px-4 sm:px-5 text-end">
                                <div className="inline-flex items-center justify-end gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() => setSelectedStudentForProfile(std)}
                                    className="inline-flex items-center gap-1 px-2.5 py-1.5 min-h-[36px] rounded-xl border border-slate-200 hover:border-[#064E3B]/40 hover:bg-emerald-50/70 text-slate-700 hover:text-[#064E3B] text-xs font-semibold transition-colors cursor-pointer"
                                    title={isRtl ? "طالب علم کا پروفائل" : "View Student Profile"}
                                  >
                                    <Eye className="w-3.5 h-3.5" />
                                    <span>{isRtl ? "پروفائل" : "Profile"}</span>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => openEditStudentModal(std)}
                                    className="inline-flex items-center gap-1 px-2.5 py-1.5 min-h-[36px] rounded-xl border border-slate-200 hover:border-slate-300 hover:bg-slate-50 text-slate-700 text-xs font-semibold transition-colors cursor-pointer"
                                    title={isRtl ? "طالب علم میں ترمیم" : "Edit Student Details"}
                                  >
                                    <Edit3 className="w-3.5 h-3.5" />
                                    <span>{isRtl ? "ترمیم" : "Edit"}</span>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setConfirmDeleteModal({
                                        type: "STUDENT",
                                        id: std.id,
                                        title: isRtl ? `${std.name} کو حذف کریں؟` : `Delete ${std.name}?`,
                                        description: isRtl
                                          ? `کیا آپ ${std.name} (${std.student_id}) کو مستقل طور پر حذف کرنا چاہتے ہیں؟`
                                          : `Permanently delete ${std.name} (${std.student_id}) from ${std.class_name} - ${std.section}? Pending portal access and unpaid fee vouchers will be removed.`,
                                      })
                                    }
                                    className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200 transition-colors cursor-pointer"
                                    title={isRtl ? "طالب علم حذف کریں" : "Delete Student Permanently"}
                                    aria-label={isRtl ? `${std.name} حذف کریں` : `Delete ${std.name}`}
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>

                  <PaginationControls
                    currentPage={studentsPage}
                    totalItems={filteredStudents.length}
                    pageSize={PAGE_SIZE}
                    onPageChange={setStudentsPage}
                    isRtl={isRtl}
                  />
                </>
              )}
            </div>
          );
        })()}

        {/* ========================================================================= */}
        {/* TAB 6: ANNOUNCEMENTS & WHATSAPP BROADCAST (PRINCIPAL ONLY) */}
        {/* ========================================================================= */}
        {activeTab === "announcements" && !isAccountant && (
          <div className="space-y-6">
            <div>
              <h2 className="text-2xl font-extrabold text-slate-900 tracking-tight">
                School Announcements & WhatsApp Fallback
              </h2>
              <p className="text-xs sm:text-sm text-slate-500">
                Official circulars published here are broadcasted to parent WhatsApp numbers without requiring any mobile app.
              </p>
            </div>

            {announcementSentNotice && (
              <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-300 text-emerald-800 text-xs font-semibold flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                <span>{announcementSentNotice}</span>
              </div>
            )}

            <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-2xs space-y-4">
              <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2">
                <Send className="w-4 h-4 text-emerald-600" />
                <span>Create New Announcement</span>
              </h3>

              <form onSubmit={handleSendAnnouncement} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  <div className="sm:col-span-2 lg:col-span-1">
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      {t.announcementTitle || "Announcement Title"} *
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Winter Vacation Notification / Exam Schedule"
                      value={announcementForm.title}
                      onChange={(e) => setAnnouncementForm({ ...announcementForm, title: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      {t.targetAudience || "Target Audience"} *
                    </label>
                    <select
                      value={announcementForm.audience}
                      onChange={(e) => setAnnouncementForm({ ...announcementForm, audience: e.target.value as any })}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 bg-white font-medium"
                    >
                      <option value="ALL">{t.audienceAll || "ALL — All School (Parents + Staff)"}</option>
                      <option value="PARENTS">{t.audienceParents || "PARENTS — Parents & Students Only"}</option>
                      <option value="STAFF">{t.audienceStaff || "STAFF — Teachers & Staff Only"}</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      {t.urgencyPriority || "Urgency / Priority Level"} *
                    </label>
                    <select
                      value={announcementForm.priority}
                      onChange={(e) => setAnnouncementForm({ ...announcementForm, priority: e.target.value as any })}
                      className={`w-full px-3.5 py-2.5 rounded-xl border text-sm font-bold focus:outline-none focus:ring-2 bg-white ${
                        announcementForm.priority === "URGENT"
                          ? "border-rose-400 text-rose-700 focus:ring-rose-500"
                          : announcementForm.priority === "IMPORTANT"
                          ? "border-amber-400 text-amber-700 focus:ring-amber-500"
                          : "border-slate-300 text-slate-700 focus:ring-emerald-500"
                      }`}
                    >
                      <option value="NORMAL">🟢 {t.priorityNormal || "NORMAL (General Notice)"}</option>
                      <option value="IMPORTANT">🟡 {t.priorityImportant || "IMPORTANT (Important Update)"}</option>
                      <option value="URGENT">🔴 {t.priorityUrgent || "URGENT (Alert / Emergency Holiday)"}</option>
                    </select>
                  </div>
                </div>

                {/* Quick Priority Select Pills */}
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <span className="text-[11px] font-semibold text-slate-500">Quick Priority:</span>
                  {(["NORMAL", "IMPORTANT", "URGENT"] as const).map((p) => {
                    const active = announcementForm.priority === p;
                    return (
                      <button
                        key={p}
                        type="button"
                        onClick={() => setAnnouncementForm({ ...announcementForm, priority: p })}
                        className={`px-3 py-1 rounded-full text-[11px] font-bold border transition-all flex items-center gap-1.5 min-h-[32px] ${
                          active
                            ? p === "URGENT"
                              ? "bg-rose-600 text-white border-rose-600 shadow-xs"
                              : p === "IMPORTANT"
                              ? "bg-amber-500 text-white border-amber-500 shadow-xs"
                              : "bg-slate-800 text-white border-slate-800 shadow-xs"
                            : p === "URGENT"
                            ? "bg-rose-50 text-rose-700 border-rose-200 hover:bg-rose-100"
                            : p === "IMPORTANT"
                            ? "bg-amber-50 text-amber-700 border-amber-200 hover:bg-amber-100"
                            : "bg-slate-100 text-slate-700 border-slate-200 hover:bg-slate-200"
                        }`}
                      >
                        {p === "URGENT" && (
                          <span className="w-2 h-2 rounded-full bg-white animate-pulse" />
                        )}
                        {p === "URGENT"
                          ? `🚨 ${t.priorityUrgent || "URGENT"}`
                          : p === "IMPORTANT"
                          ? `⚡ ${t.priorityImportant || "IMPORTANT"}`
                          : `📢 ${t.priorityNormal || "NORMAL"}`}
                      </button>
                    );
                  })}
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Announcement Message *</label>
                  <textarea
                    rows={4}
                    required
                    placeholder="Type official notification message here (English or Urdu)..."
                    value={announcementForm.content}
                    onChange={(e) => setAnnouncementForm({ ...announcementForm, content: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 font-sans"
                  />
                </div>

                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2">
                  <div className="flex items-center gap-2 text-xs text-slate-500">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                    <span>Auto-triggers WhatsApp template dispatch (Prefixes 🚨 *URGENT NOTICE:* for urgent alerts)</span>
                  </div>

                  <button
                    type="submit"
                    className={`px-6 py-2.5 rounded-xl text-white font-semibold text-xs shadow-md transition-all flex items-center justify-center gap-2 min-h-[44px] ${
                      announcementForm.priority === "URGENT"
                        ? "bg-rose-600 hover:bg-rose-700 shadow-rose-200"
                        : "bg-slate-900 hover:bg-slate-800"
                    }`}
                  >
                    <Send className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Publish & Broadcast</span>
                  </button>
                </div>
              </form>
            </div>

            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="font-bold text-slate-900 text-sm">
                  Previous Announcements ({announcementsList.length})
                </h3>
              </div>
              {announcementsList.length === 0 ? (
                <div className="p-8 rounded-2xl bg-white border border-slate-200 text-center text-xs text-slate-500 shadow-2xs">
                  No announcements published yet. Create your first notice above.
                </div>
              ) : (
                <div className="space-y-3">
                  {paginatedAnnouncements.map((ann) => {
                  const whatsappUrl = getAnnouncementWhatsAppUrl({
                    schoolName: schoolData?.name || "Beacon Grammar School",
                    title: ann.title,
                    content: ann.content,
                    audience: ann.audience,
                    priority: ann.priority,
                  });

                  return (
                    <div
                      key={ann.id}
                      className={`p-5 rounded-2xl bg-white border shadow-2xs space-y-3 transition-all ${
                        ann.priority === "URGENT"
                          ? "border-rose-300 ring-1 ring-rose-100 bg-rose-50/20"
                          : "border-slate-200/80"
                      }`}
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-bold text-slate-900 text-sm sm:text-base">{ann.title}</span>

                          {/* Audience Badge */}
                          <span
                            className={`px-2.5 py-0.5 rounded-md text-[10px] font-bold border ${
                              ann.audience === "STAFF" || (ann.audience as any) === "TEACHERS"
                                ? "bg-purple-50 text-purple-700 border-purple-200"
                                : ann.audience === "PARENTS"
                                ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                                : "bg-blue-50 text-blue-700 border-blue-200"
                            }`}
                          >
                            {ann.audience === "STAFF" || (ann.audience as any) === "TEACHERS"
                              ? "Teachers & Staff"
                              : ann.audience === "PARENTS"
                              ? "Parents Only"
                              : "All School"}
                          </span>

                          {/* Priority Badge */}
                          <span
                            className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-[10px] font-extrabold border ${
                              ann.priority === "URGENT"
                                ? "bg-rose-100 text-rose-800 border-rose-300 animate-pulse"
                                : ann.priority === "IMPORTANT"
                                ? "bg-amber-100 text-amber-800 border-amber-300"
                                : "bg-slate-100 text-slate-700 border-slate-200"
                            }`}
                          >
                            {ann.priority === "URGENT" && <AlertCircle className="w-3 h-3 text-rose-600 flex-shrink-0" />}
                            {ann.priority || "NORMAL"}
                          </span>
                        </div>

                        <span className="text-[11px] text-slate-400 flex-shrink-0">
                          {new Date(ann.created_at).toLocaleDateString("en-PK", {
                            day: "numeric",
                            month: "short",
                            year: "numeric",
                          })}
                        </span>
                      </div>

                      <p className="text-xs sm:text-sm text-slate-700 leading-relaxed font-sans">{ann.content}</p>

                      <div className="pt-2 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                        <div className="flex items-center gap-2 text-[11px] text-emerald-700">
                          <Check className="w-3.5 h-3.5 text-emerald-600 flex-shrink-0" />
                          <span className="font-semibold">
                            Delivered to {ann.recipients_count || 148} WhatsApp contacts & portal feeds
                          </span>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          <a
                            href={whatsappUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="px-3 py-2 rounded-xl bg-green-50 hover:bg-green-100 text-green-800 border border-green-200 font-bold text-xs flex items-center gap-1.5 transition-colors min-h-[44px]"
                            title="Open WhatsApp broadcast template"
                          >
                            <MessageSquare className="w-3.5 h-3.5 text-green-600" />
                            <span>WhatsApp Broadcast</span>
                          </a>

                          <button
                            type="button"
                            onClick={() => {
                              navigator.clipboard.writeText(
                                `${ann.priority === "URGENT" ? "🚨 *URGENT NOTICE:*\n" : ""}${ann.title}\n\n${ann.content}`
                              );
                              setCopiedKey(ann.id);
                              setTimeout(() => setCopiedKey(null), 2500);
                            }}
                            className="px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold flex items-center gap-1 min-h-[44px] transition-colors cursor-pointer"
                          >
                            {copiedKey === ann.id ? (
                              <>
                                <Check className="w-3.5 h-3.5 text-emerald-600" />
                                <span>Copied!</span>
                              </>
                            ) : (
                              <>
                                <Copy className="w-3.5 h-3.5 text-slate-500" />
                                <span>Copy</span>
                              </>
                            )}
                          </button>

                          <button
                            type="button"
                            onClick={() =>
                              setConfirmDeleteModal({
                                type: "ANNOUNCEMENT",
                                id: ann.id,
                                title: "Delete Announcement?",
                                description: `Permanently delete "${ann.title}"? It will be removed immediately from Principal, Teacher, and Student/Parent portals.`,
                              })
                            }
                            className="px-3 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-bold flex items-center gap-1 min-h-[44px] transition-colors cursor-pointer"
                            title="Delete Announcement"
                          >
                            <Trash2 className="w-3.5 h-3.5 text-rose-600" />
                            <span>Delete</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
                </div>
              )}

              <PaginationControls
                currentPage={announcementsPage}
                totalItems={announcementsList.length}
                pageSize={PAGE_SIZE}
                onPageChange={setAnnouncementsPage}
                isRtl={isRtl}
              />
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* TAB 7: WEEKLY TIMETABLE BUILDER (PRINCIPAL ONLY) */}
        {/* ========================================================================= */}
        {activeTab === "timetable" && !isAccountant && (
          <div className="space-y-6">
            {timetableActionNotice && (
              <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs font-semibold flex items-center justify-between gap-2 shadow-2xs">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[#064E3B] flex-shrink-0" />
                  <span>{timetableActionNotice}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setTimetableActionNotice(null)}
                  className="text-emerald-800 hover:text-emerald-950 text-xs font-bold cursor-pointer min-w-[36px] min-h-[36px] flex items-center justify-center"
                >
                  ✕
                </button>
              </div>
            )}

            {/* Top Bar with Class Selector & Assign Button */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
                  <Clock className="w-5 h-5 text-emerald-600" />
                  <span>{t.weeklyTimetable || "Weekly Timetable & Schedule"}</span>
                </h2>
                <p className="text-xs sm:text-sm text-slate-500">
                  {isRtl
                    ? "تمام کلاسز کا ہفتہ وار ٹائم ٹیبل بنائیں اور اساتذہ کے تصادم سے بچیں۔"
                    : "Plan class periods from Monday to Saturday with real-time teacher clash prevention."}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <div className="flex items-center gap-2 bg-white px-3 py-2 min-h-[44px] rounded-xl border border-slate-200 shadow-2xs">
                  <span className="text-xs font-bold text-slate-500">{t.selectClass || "Class"}:</span>
                  <select
                    value={selectedTimetableClass}
                    onChange={(e) => {
                      setSelectedTimetableClass(e.target.value);
                      refreshTimetable(e.target.value);
                    }}
                    className="text-xs font-bold text-slate-900 bg-transparent focus:outline-none cursor-pointer"
                  >
                    {classesList.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name} ({c.section})
                      </option>
                    ))}
                  </select>
                </div>

                <button
                  type="button"
                  onClick={() => openCreatePeriod()}
                  className="px-4 py-2.5 min-h-[44px] rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-2xs flex items-center gap-1.5 transition-all cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>{t.assignPeriod || "Assign Period"}</span>
                </button>
              </div>
            </div>

            {/* Smart Clash Engine Banner */}
            <div className="p-3.5 rounded-xl bg-emerald-50/70 border border-emerald-200/80 text-emerald-900 text-xs flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Shield className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                <span>
                  <strong>Smart Clash Engine Active:</strong> Teacher double-booking is automatically blocked across all classes for identical time slots.
                </span>
              </div>
              <span className="hidden md:inline-block text-[11px] font-semibold text-emerald-700 bg-emerald-100/70 px-2 py-0.5 rounded-md">
                Monday – Saturday (6 Days)
              </span>
            </div>

            {/* Responsive Timetable: Mobile Day Selector (< 1280px) & Desktop Grid (>= 1280px) */}
            
            {/* 1. Mobile Day Selector View (< 1280px) */}
            <div className="space-y-4 block xl:hidden">
              {/* Day Selector Pills */}
              <div className="bg-white p-2.5 rounded-2xl border border-slate-200 shadow-2xs">
                <div className="flex items-center gap-2 overflow-x-auto whitespace-nowrap scrollbar-none py-1 px-1">
                  {(["MON", "TUE", "WED", "THU", "FRI", "SAT"] as DayOfWeek[]).map((d) => {
                    const active = principalTimetableDay === d;
                    const labels: Record<DayOfWeek, { en: string; ur: string }> = {
                      MON: { en: "Monday", ur: "پیر" },
                      TUE: { en: "Tuesday", ur: "منگل" },
                      WED: { en: "Wednesday", ur: "بدھ" },
                      THU: { en: "Thursday", ur: "جمعرات" },
                      FRI: { en: "Friday", ur: "جمعہ" },
                      SAT: { en: "Saturday", ur: "ہفتہ" },
                    };
                    const count = timetableSlots.filter((s) => s.day_of_week === d).length;
                    return (
                      <button
                        key={d}
                        type="button"
                        onClick={() => setPrincipalTimetableDay(d)}
                        className={`flex-shrink-0 min-w-[85px] sm:min-w-[100px] py-2 px-3.5 rounded-xl text-center transition-all min-h-[44px] flex flex-col items-center justify-center whitespace-nowrap ${
                          active
                            ? "bg-slate-900 text-white shadow-2xs font-bold"
                            : "bg-slate-50 text-slate-700 hover:bg-slate-100 border border-slate-200/60"
                        }`}
                      >
                        <span className="text-xs font-bold leading-tight whitespace-nowrap">
                          {isRtl ? labels[d].ur : labels[d].en}
                        </span>
                        <span
                          className={`text-[10px] mt-0.5 whitespace-nowrap ${
                            active ? "text-emerald-400 font-bold" : "text-slate-400"
                          }`}
                        >
                          {count} {count === 1 ? "Period" : "Periods"}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Selected Day Periods List */}
              {(() => {
                const dayLabels: Record<DayOfWeek, { en: string; ur: string }> = {
                  MON: { en: "Monday", ur: "پیر" },
                  TUE: { en: "Tuesday", ur: "منگل" },
                  WED: { en: "Wednesday", ur: "بدھ" },
                  THU: { en: "Thursday", ur: "جمعرات" },
                  FRI: { en: "Friday", ur: "جمعہ" },
                  SAT: { en: "Saturday", ur: "ہفتہ" },
                };
                const activeSlots = timetableSlots.filter((s) => s.day_of_week === principalTimetableDay);

                return (
                  <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden">
                    <div className="p-4 bg-slate-50/80 border-b border-slate-100 flex items-center justify-between">
                      <div>
                        <span className="font-extrabold text-slate-900 text-sm block">
                          {isRtl ? dayLabels[principalTimetableDay].ur : dayLabels[principalTimetableDay].en} Schedule
                        </span>
                        <span className="text-xs text-slate-500">
                          {classesList.find((c) => c.id === selectedTimetableClass)?.name} (
                          {classesList.find((c) => c.id === selectedTimetableClass)?.section}) • {activeSlots.length} periods
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => openCreatePeriod(principalTimetableDay)}
                        className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-2xs flex items-center gap-1 min-h-[36px]"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Add Period</span>
                      </button>
                    </div>

                    <div className="p-3 sm:p-4 space-y-3">
                      {activeSlots.length === 0 ? (
                        <div className="py-10 text-center text-slate-400 space-y-2">
                          <Clock className="w-8 h-8 mx-auto opacity-30" />
                          <p className="text-xs font-medium">
                            No periods scheduled for {isRtl ? dayLabels[principalTimetableDay].ur : dayLabels[principalTimetableDay].en}.
                          </p>
                          <button
                            type="button"
                            onClick={() => openCreatePeriod(principalTimetableDay)}
                            className="mt-2 px-4 py-2 rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-bold hover:bg-emerald-100 min-h-[40px]"
                          >
                            + Assign Period Now
                          </button>
                        </div>
                      ) : (
                        activeSlots.map((slot) => {
                          const matchedPeriod = resolvePeriodForSlot(schoolPeriods, slot);
                          const periodTitle = slot.period_label || matchedPeriod?.label;
                          return (
                            <div
                              key={slot.id}
                              className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 hover:border-emerald-300 transition-all space-y-2 shadow-2xs"
                            >
                              <div className="flex items-center justify-between gap-2">
                                <div className="flex flex-wrap items-center gap-1.5">
                                  {periodTitle && (
                                    <span className="px-2 py-0.5 rounded-md bg-slate-900 text-white text-[10px] font-bold">
                                      {periodTitle}
                                    </span>
                                  )}
                                  <span className="px-2.5 py-1 rounded-lg bg-emerald-100 text-emerald-800 font-mono text-xs font-bold">
                                    {formatTime12h(slot.start_time)} – {formatTime12h(slot.end_time)}
                                  </span>
                                </div>
                                <div className="flex items-center gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() => openEditPeriod(slot)}
                                    className="p-2 rounded-lg text-slate-500 hover:text-slate-800 hover:bg-slate-200 min-h-[36px] min-w-[36px] flex items-center justify-center"
                                    title="Edit Period"
                                  >
                                    <Edit3 className="w-3.5 h-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleDeletePeriod(slot.id)}
                                    className="p-2 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-rose-50 min-h-[36px] min-w-[36px] flex items-center justify-center"
                                    title="Delete Period"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              </div>

                              <div className="font-extrabold text-slate-900 text-sm">{slot.subject}</div>

                              <div className="text-xs text-slate-600 flex items-center gap-1.5 pt-1 border-t border-slate-200/60">
                                <Users className="w-3.5 h-3.5 text-slate-400" />
                                <span>
                                  Teacher:{" "}
                                  <button
                                    type="button"
                                    onClick={() => openStaffProfile(slot.teacher_id, slot.teacher_name)}
                                    className="font-bold text-slate-800 cursor-pointer hover:text-emerald-700 hover:underline transition-colors"
                                  >
                                    {slot.teacher_name || "Assigned Teacher"}
                                  </button>
                                </span>
                              </div>
                            </div>
                          );
                        })
                      )}
                    </div>
                  </div>
                );
              })()}
            </div>

            {/* 2. Desktop Grid (>= 1280px) */}
            <div className="hidden xl:grid grid-cols-6 gap-3.5">
              {(["MON", "TUE", "WED", "THU", "FRI", "SAT"] as DayOfWeek[]).map((day) => {
                const dayLabels = {
                  MON: { en: "Monday", ur: "پیر" },
                  TUE: { en: "Tuesday", ur: "منگل" },
                  WED: { en: "Wednesday", ur: "بدھ" },
                  THU: { en: "Thursday", ur: "جمعرات" },
                  FRI: { en: "Friday", ur: "جمعہ" },
                  SAT: { en: "Saturday", ur: "ہفتہ" },
                };
                const daySlots = timetableSlots.filter((s) => s.day_of_week === day);

                return (
                  <div
                    key={day}
                    className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs flex flex-col min-h-[340px]"
                  >
                    {/* Day Header */}
                    <div className="p-3 border-b border-slate-100 bg-slate-50/60 rounded-t-2xl flex items-center justify-between">
                      <div>
                        <span className="font-extrabold text-slate-900 text-xs block">
                          {isRtl ? dayLabels[day].ur : dayLabels[day].en}
                        </span>
                        <span className="text-[10px] text-slate-400 font-medium">
                          {daySlots.length} {daySlots.length === 1 ? "Period" : "Periods"}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => openCreatePeriod(day)}
                        className="w-6 h-6 rounded-lg bg-emerald-100 hover:bg-emerald-200 text-emerald-800 flex items-center justify-center transition-colors text-xs font-bold"
                        title={`Add period for ${dayLabels[day].en}`}
                      >
                        +
                      </button>
                    </div>

                    {/* Periods List */}
                    <div className="p-2.5 flex-1 space-y-2.5 overflow-y-auto max-h-[480px]">
                      {daySlots.length === 0 ? (
                        <div className="h-full flex flex-col items-center justify-center text-center p-4 text-slate-400">
                          <Clock className="w-5 h-5 mb-1.5 opacity-40" />
                          <span className="text-[11px] leading-tight font-medium">
                            {t.noClassesForClass || "No periods scheduled"}
                          </span>
                          <button
                            type="button"
                            onClick={() => openCreatePeriod(day)}
                            className="mt-2 text-[10px] text-emerald-600 font-bold hover:underline"
                          >
                            + Add Period
                          </button>
                        </div>
                      ) : (
                        daySlots.map((slot) => {
                          const matchedPeriod = resolvePeriodForSlot(schoolPeriods, slot);
                          const periodTitle = slot.period_label || matchedPeriod?.label;
                          return (
                            <div
                              key={slot.id}
                              className="p-2.5 rounded-xl bg-slate-50 border border-slate-200/90 hover:border-emerald-300 transition-all group space-y-1.5 relative shadow-2xs"
                            >
                              <div className="flex items-center justify-between gap-1">
                                <div className="flex flex-wrap items-center gap-1 min-w-0">
                                  {periodTitle && (
                                    <span className="px-1.5 py-0.5 rounded bg-slate-900 text-white text-[9px] font-bold">
                                      {periodTitle}
                                    </span>
                                  )}
                                  <span className="px-1.5 py-0.5 rounded bg-emerald-100/70 text-emerald-800 font-mono text-[10px] font-bold">
                                    {formatTime12h(slot.start_time)} – {formatTime12h(slot.end_time)}
                                  </span>
                                </div>
                                <div className="flex items-center gap-1 opacity-80 group-hover:opacity-100 transition-opacity flex-shrink-0">
                                  <button
                                    type="button"
                                    onClick={() => openEditPeriod(slot)}
                                    className="p-1 rounded text-slate-400 hover:text-slate-700 hover:bg-slate-200/60"
                                    title="Edit Period"
                                  >
                                    <Edit3 className="w-3 h-3" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleDeletePeriod(slot.id)}
                                    className="p-1 rounded text-slate-400 hover:text-rose-600 hover:bg-rose-50"
                                    title="Delete Period"
                                  >
                                    <Trash2 className="w-3 h-3" />
                                  </button>
                                </div>
                              </div>

                              <div className="font-bold text-slate-900 text-xs truncate" title={slot.subject}>
                                {slot.subject}
                              </div>

                              <div className="text-[11px] text-slate-500 flex items-center gap-1 truncate">
                                <Users className="w-3 h-3 text-slate-400 flex-shrink-0" />
                                <button
                                  type="button"
                                  onClick={() => openStaffProfile(slot.teacher_id, slot.teacher_name)}
                                  className="truncate font-semibold text-slate-700 cursor-pointer hover:text-emerald-700 hover:underline text-start"
                                  title="View Teacher Profile"
                                >
                                  {slot.teacher_name || "Assigned Teacher"}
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
          </div>
        )}

        {/* ========================================================================= */}
        {/* TAB 8: TEACHER & STAFF DAILY ATTENDANCE (CHECK-IN / CHECK-OUT) */}
        {/* ========================================================================= */}
        {activeTab === "staff-attendance" && !isAccountant && (
          <div className="space-y-6">
            {/* Top Staff Attendance Action Notice */}
            {staffAttendanceNotice && (
              <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-300 text-emerald-800 text-xs font-semibold flex items-center justify-between shadow-2xs">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                  <span>{staffAttendanceNotice}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setStaffAttendanceNotice(null)}
                  className="text-emerald-700 hover:text-emerald-900 font-bold text-xs"
                >
                  ✕
                </button>
              </div>
            )}

            {/* Header & Date Selector */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight flex items-center gap-2">
                  <CalendarCheck className="w-6 h-6 text-emerald-600" />
                  <span>{t.staffAttendanceTitle || "Teacher & Staff Daily Attendance"}</span>
                </h1>
                <p className="text-xs sm:text-sm text-slate-500">
                  {t.staffAttendanceSubtitle || "Real-time check-in, check-out tracking & principal override"}
                </p>
              </div>

              <div className="flex items-center gap-2 flex-wrap">
                <div className="flex items-center gap-2 bg-white border border-slate-200 rounded-xl px-3.5 py-2 shadow-2xs">
                  <Calendar className="w-4 h-4 text-slate-400 flex-shrink-0" />
                  <input
                    type="date"
                    value={staffAttendanceDate}
                    onChange={(e) => setStaffAttendanceDate(e.target.value)}
                    className="text-xs font-bold text-slate-800 bg-transparent focus:outline-none"
                  />
                </div>
                {staffAttendanceDate !== getTodayDateStr() && (
                  <button
                    type="button"
                    onClick={() => setStaffAttendanceDate(getTodayDateStr())}
                    className="px-3.5 py-2 rounded-xl text-xs font-bold bg-slate-100 hover:bg-slate-200 text-slate-700 transition-colors min-h-[38px]"
                  >
                    Today
                  </button>
                )}
              </div>
            </div>

            {/* 4 Daily Overview Stats Cards */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
              <div className="p-4 sm:p-5 rounded-2xl bg-white border border-slate-200/80 shadow-2xs space-y-1">
                <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400 flex items-center justify-between">
                  <span>{t.totalStaff || "Total Staff"}</span>
                  <Users className="w-4 h-4 text-slate-400" />
                </div>
                <div className="text-2xl sm:text-3xl font-extrabold text-slate-900">
                  {staffAttendanceStats.totalStaff}
                </div>
                <div className="text-[11px] text-slate-500">Registered employees</div>
              </div>

              <div className="p-4 sm:p-5 rounded-2xl bg-white border border-emerald-200/80 shadow-2xs space-y-1 bg-gradient-to-b from-white to-emerald-50/20">
                <div className="text-[11px] font-bold uppercase tracking-wider text-emerald-700 flex items-center justify-between">
                  <span>{t.presentToday || "Present Today"}</span>
                  <UserCheck className="w-4 h-4 text-emerald-600" />
                </div>
                <div className="text-2xl sm:text-3xl font-extrabold text-emerald-700">
                  {staffAttendanceStats.present}
                </div>
                <div className="text-[11px] text-emerald-600 font-semibold">On-time check-ins</div>
              </div>

              <div className="p-4 sm:p-5 rounded-2xl bg-white border border-amber-200/80 shadow-2xs space-y-1 bg-gradient-to-b from-white to-amber-50/20">
                <div className="text-[11px] font-bold uppercase tracking-wider text-amber-700 flex items-center justify-between">
                  <span>{t.lateArrivals || "Late Arrivals"}</span>
                  <Clock className="w-4 h-4 text-amber-600" />
                </div>
                <div className="text-2xl sm:text-3xl font-extrabold text-amber-700">
                  {staffAttendanceStats.late}
                </div>
                <div className="text-[11px] text-amber-600 font-semibold">
                  {isRtl
                    ? `${schoolData?.late_cutoff || "08:15 AM"} کے بعد`
                    : `After ${schoolData?.late_cutoff || "08:15 AM"}`}
                </div>
              </div>

              <div className="p-4 sm:p-5 rounded-2xl bg-white border border-rose-200/80 shadow-2xs space-y-1 bg-gradient-to-b from-white to-rose-50/20">
                <div className="text-[11px] font-bold uppercase tracking-wider text-rose-700 flex items-center justify-between">
                  <span>{t.absentToday || "Absent"}</span>
                  <UserX className="w-4 h-4 text-rose-600" />
                </div>
                <div className="text-2xl sm:text-3xl font-extrabold text-rose-700">
                  {staffAttendanceStats.absent}
                </div>
                <div className="text-[11px] text-slate-500">
                  {staffAttendanceStats.onLeave > 0
                    ? `${staffAttendanceStats.onLeave} on approved leave`
                    : "No check-in recorded"}
                </div>
              </div>
            </div>

            {/* Filters & Search Toolbar */}
            <div className="bg-white p-3.5 sm:p-4 rounded-2xl border border-slate-200/80 shadow-2xs space-y-3">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                {/* Search Input */}
                <div className="relative flex-1 max-w-md">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 rtl:left-auto rtl:right-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={staffSearchQuery}
                    onChange={(e) => setStaffSearchQuery(e.target.value)}
                    placeholder="Search staff by name, identifier, or phone..."
                    className="w-full pl-9 pr-4 rtl:pl-4 rtl:pr-9 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500 min-h-[44px]"
                  />
                  {staffSearchQuery && (
                    <button
                      type="button"
                      onClick={() => setStaffSearchQuery("")}
                      className="absolute right-3 rtl:right-auto rtl:left-3 top-1/2 -translate-y-1/2 text-xs text-slate-400 hover:text-slate-600 font-bold"
                    >
                      ✕
                    </button>
                  )}
                </div>

                {/* Role Filter */}
                <div className="flex items-center gap-2 flex-wrap">
                  <select
                    value={staffRoleFilter}
                    onChange={(e) => setStaffRoleFilter(e.target.value as any)}
                    className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 focus:outline-none focus:ring-2 focus:ring-emerald-500 min-h-[44px]"
                  >
                    <option value="ALL">All Roles</option>
                    <option value="TEACHER">Teachers Only</option>
                    <option value="ACCOUNTANT">Accountants Only</option>
                  </select>
                </div>
              </div>

              {/* Status Filter Horizontal Scrollable Pills */}
              <div className="flex items-center gap-2 overflow-x-auto whitespace-nowrap scrollbar-none py-1 border-t border-slate-100 pt-3">
                <span className="text-[11px] font-bold uppercase text-slate-400 me-1 flex-shrink-0">Status:</span>
                {[
                  { id: "ALL", label: `All (${staffAttendanceList.length})` },
                  { id: "PRESENT", label: `Present (${staffAttendanceStats.present})` },
                  { id: "LATE", label: `Late (${staffAttendanceStats.late})` },
                  { id: "ABSENT", label: `Absent (${staffAttendanceStats.absent})` },
                  { id: "ON_LEAVE", label: `On Leave (${staffAttendanceStats.onLeave})` },
                ].map((st) => {
                  const active = staffStatusFilter === st.id;
                  return (
                    <button
                      key={st.id}
                      type="button"
                      onClick={() => setStaffStatusFilter(st.id as any)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap flex-shrink-0 min-h-[44px] cursor-pointer ${
                        active
                          ? "bg-slate-900 text-white shadow-2xs"
                          : "bg-slate-100 text-slate-600 hover:bg-slate-200/80"
                      }`}
                    >
                      {st.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Staff Attendance List */}
            {filteredStaffAttendance.length === 0 ? (
              <div className="p-12 text-center bg-white rounded-2xl border border-slate-200 text-slate-400 space-y-2">
                <Users className="w-10 h-10 mx-auto text-slate-300" />
                <p className="text-sm font-semibold">No staff records found matching your filters.</p>
                <button
                  type="button"
                  onClick={() => {
                    setStaffStatusFilter("ALL");
                    setStaffRoleFilter("ALL");
                    setStaffSearchQuery("");
                  }}
                  className="text-xs font-bold text-emerald-600 hover:underline cursor-pointer"
                >
                  Clear all filters
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                {/* Desktop View Table (>= 768px) */}
                <div className="hidden md:block bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-x-auto">
                  <table className="w-full text-start border-collapse">
                    <thead>
                      <tr className="bg-slate-50/80 border-b border-slate-200 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                        <th className="py-3.5 px-4 text-start">Staff Member</th>
                        <th className="py-3.5 px-4 text-start">Role</th>
                        <th className="py-3.5 px-4 text-start">Check-In</th>
                        <th className="py-3.5 px-4 text-start">Check-Out</th>
                        <th className="py-3.5 px-4 text-start">Status</th>
                        <th className="py-3.5 px-4 text-start">Notes / Remarks</th>
                        <th className="py-3.5 px-4 text-end">Principal Override</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-xs">
                      {paginatedStaffAttendance.map((rec) => {
                        return (
                          <tr key={rec.id} className="hover:bg-slate-50/60 transition-colors">
                            <td className="py-3.5 px-4">
                              <div className="flex items-center gap-3">
                                <button
                                  type="button"
                                  onClick={() => openStaffProfile(rec.user_id, rec.user_name)}
                                  className="w-8 h-8 rounded-full bg-slate-100 border border-slate-200 flex items-center justify-center font-bold text-slate-700 text-xs flex-shrink-0 cursor-pointer hover:border-emerald-400 hover:bg-emerald-50 hover:text-emerald-700 transition-colors"
                                  title="View Staff Profile"
                                >
                                  {(rec.user_name || "S").substring(0, 2).toUpperCase()}
                                </button>
                                <div className="min-w-0">
                                  <button
                                    type="button"
                                    onClick={() => openStaffProfile(rec.user_id, rec.user_name)}
                                    className="font-bold text-slate-900 truncate cursor-pointer hover:text-emerald-700 hover:underline text-start block max-w-full"
                                    title="View Staff Profile"
                                  >
                                    {rec.user_name}
                                  </button>
                                  <div className="text-[11px] text-slate-400 font-mono">
                                    {rec.user_identifier || "ID-N/A"} • {rec.user_phone || "—"}
                                  </div>
                                </div>
                              </div>
                            </td>

                              <td className="py-3.5 px-4">
                                <span
                                  className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider border ${
                                    rec.user_role === "TEACHER"
                                      ? "bg-blue-50 text-blue-700 border-blue-200"
                                      : "bg-amber-50 text-amber-700 border-amber-200"
                                  }`}
                                >
                                  {rec.user_role === "TEACHER" ? "Teacher" : "Accountant"}
                                </span>
                              </td>

                              <td className="py-3.5 px-4">
                                {rec.check_in_time ? (
                                  <div className="flex items-center gap-1.5 font-bold text-slate-800">
                                    <Clock className="w-3.5 h-3.5 text-emerald-600 flex-shrink-0" />
                                    <span>{rec.check_in_time}</span>
                                  </div>
                                ) : (
                                  <span className="text-slate-400 font-mono">—</span>
                                )}
                              </td>

                              <td className="py-3.5 px-4">
                                {rec.check_out_time ? (
                                  <div className="flex items-center gap-1.5 font-bold text-slate-800">
                                    <Clock className="w-3.5 h-3.5 text-blue-600 flex-shrink-0" />
                                    <span>{rec.check_out_time}</span>
                                  </div>
                                ) : (
                                  <span className="text-slate-400 font-mono">—</span>
                                )}
                              </td>

                              <td className="py-3.5 px-4">
                                <span
                                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold border ${
                                    rec.status === "PRESENT"
                                      ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                                      : rec.status === "LATE"
                                      ? "bg-amber-50 text-amber-800 border-amber-200"
                                      : rec.status === "ON_LEAVE"
                                      ? "bg-purple-50 text-purple-700 border-purple-200"
                                      : "bg-rose-50 text-rose-700 border-rose-200"
                                  }`}
                                >
                                  <span
                                    className={`w-1.5 h-1.5 rounded-full ${
                                      rec.status === "PRESENT"
                                        ? "bg-emerald-500"
                                        : rec.status === "LATE"
                                        ? "bg-amber-500"
                                        : rec.status === "ON_LEAVE"
                                        ? "bg-purple-500"
                                        : "bg-rose-500"
                                    }`}
                                  />
                                  {rec.status === "PRESENT"
                                    ? t.present || "Present"
                                    : rec.status === "LATE"
                                    ? t.late || "Late"
                                    : rec.status === "ON_LEAVE"
                                    ? t.onLeave || "On Leave"
                                    : t.absent || "Absent"}
                                </span>
                              </td>

                              <td className="py-3.5 px-4">
                                <span className="text-[11px] text-slate-500 truncate max-w-[180px] block" title={rec.notes}>
                                  {rec.notes || "—"}
                                </span>
                              </td>

                              <td className="py-3.5 px-4 text-end">
                                <div className="flex items-center justify-end gap-1.5">
                                  {/* Quick 1-click status override pills */}
                                  <button
                                    type="button"
                                    onClick={() => handleQuickStaffStatus(rec.user_id, "PRESENT")}
                                    className={`px-2 py-1 rounded-lg text-[10px] font-bold transition-all min-h-[30px] ${
                                      rec.status === "PRESENT"
                                        ? "bg-emerald-600 text-white"
                                        : "bg-slate-100 text-slate-600 hover:bg-emerald-50 hover:text-emerald-700 border border-slate-200"
                                    }`}
                                    title="Mark Present"
                                  >
                                    P
                                  </button>

                                  <button
                                    type="button"
                                    onClick={() => handleQuickStaffStatus(rec.user_id, "LATE")}
                                    className={`px-2 py-1 rounded-lg text-[10px] font-bold transition-all min-h-[30px] ${
                                      rec.status === "LATE"
                                        ? "bg-amber-500 text-white"
                                        : "bg-slate-100 text-slate-600 hover:bg-amber-50 hover:text-amber-700 border border-slate-200"
                                    }`}
                                    title="Mark Late"
                                  >
                                    L
                                  </button>

                                  <button
                                    type="button"
                                    onClick={() => handleQuickStaffStatus(rec.user_id, "ABSENT")}
                                    className={`px-2 py-1 rounded-lg text-[10px] font-bold transition-all min-h-[30px] ${
                                      rec.status === "ABSENT"
                                        ? "bg-rose-600 text-white"
                                        : "bg-slate-100 text-slate-600 hover:bg-rose-50 hover:text-rose-700 border border-slate-200"
                                    }`}
                                    title="Mark Absent"
                                  >
                                    A
                                  </button>

                                  <button
                                    type="button"
                                    onClick={() => handleQuickStaffStatus(rec.user_id, "ON_LEAVE")}
                                    className={`px-2 py-1 rounded-lg text-[10px] font-bold transition-all min-h-[30px] ${
                                      rec.status === "ON_LEAVE"
                                        ? "bg-purple-600 text-white"
                                        : "bg-slate-100 text-slate-600 hover:bg-purple-50 hover:text-purple-700 border border-slate-200"
                                    }`}
                                    title="Mark On Leave"
                                  >
                                    Leave
                                  </button>

                                  <button
                                    type="button"
                                    onClick={() => handleOpenEditStaffModal(rec)}
                                    className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 border border-slate-200 transition-colors ml-1 min-h-[30px] min-w-[30px] flex items-center justify-center"
                                    title="Edit Times & Notes"
                                  >
                                    <Edit3 className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                    </tbody>
                  </table>
                </div>

                {/* Mobile View Stacked Cards (< 768px) */}
                <div className="md:hidden space-y-3">
                  {paginatedStaffAttendance.map((rec) => {
                    return (
                      <div
                        key={rec.id}
                        className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs space-y-3"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <button
                              type="button"
                              onClick={() => openStaffProfile(rec.user_id, rec.user_name)}
                              className="w-9 h-9 rounded-xl bg-slate-100 border border-slate-200 flex items-center justify-center font-bold text-slate-700 text-xs flex-shrink-0 cursor-pointer hover:border-emerald-400 hover:bg-emerald-50 hover:text-emerald-700 transition-colors"
                              title="View Staff Profile"
                            >
                              {(rec.user_name || "S").substring(0, 2).toUpperCase()}
                            </button>
                            <div className="min-w-0">
                              <button
                                type="button"
                                onClick={() => openStaffProfile(rec.user_id, rec.user_name)}
                                className="font-bold text-slate-900 text-sm truncate cursor-pointer hover:text-emerald-700 hover:underline text-start block max-w-full"
                                title="View Staff Profile"
                              >
                                {rec.user_name}
                              </button>
                              <div className="text-[11px] text-slate-400 font-mono">
                                {rec.user_identifier} • {rec.user_phone || "—"}
                              </div>
                            </div>
                          </div>

                            <span
                              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold border flex-shrink-0 ${
                                rec.status === "PRESENT"
                                  ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                                  : rec.status === "LATE"
                                  ? "bg-amber-50 text-amber-800 border-amber-200"
                                  : rec.status === "ON_LEAVE"
                                  ? "bg-purple-50 text-purple-700 border-purple-200"
                                  : "bg-rose-50 text-rose-700 border-rose-200"
                              }`}
                            >
                              {rec.status === "PRESENT"
                                ? t.present || "Present"
                                : rec.status === "LATE"
                                ? t.late || "Late"
                                : rec.status === "ON_LEAVE"
                                ? t.onLeave || "On Leave"
                                : t.absent || "Absent"}
                            </span>
                          </div>

                          {/* Times Info Grid */}
                          <div className="grid grid-cols-2 gap-2 bg-slate-50 p-2.5 rounded-xl border border-slate-100 text-xs">
                            <div>
                              <span className="text-[10px] font-bold text-slate-400 block uppercase">Check-In</span>
                              <span className="font-bold text-slate-800">{rec.check_in_time || "Not Recorded"}</span>
                            </div>
                            <div>
                              <span className="text-[10px] font-bold text-slate-400 block uppercase">Check-Out</span>
                              <span className="font-bold text-slate-800">{rec.check_out_time || "Not Recorded"}</span>
                            </div>
                            {rec.notes && (
                              <div className="col-span-2 pt-1 text-[11px] text-slate-500 border-t border-slate-200/60">
                                <strong className="text-slate-700">Note:</strong> {rec.notes}
                              </div>
                            )}
                          </div>

                          {/* Mobile Override Buttons Bar */}
                          <div className="pt-1 flex items-center justify-between gap-1.5 border-t border-slate-100 flex-wrap">
                            <span className="text-[10px] font-bold text-slate-400 uppercase">Override:</span>
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <button
                                type="button"
                                onClick={() => handleQuickStaffStatus(rec.user_id, "PRESENT")}
                                className={`px-2.5 py-2 rounded-lg text-xs font-bold transition-all min-h-[44px] cursor-pointer ${
                                  rec.status === "PRESENT"
                                    ? "bg-emerald-600 text-white shadow-2xs"
                                    : "bg-slate-100 text-slate-700 hover:bg-emerald-50 border border-slate-200"
                                }`}
                              >
                                Present
                              </button>
                              <button
                                type="button"
                                onClick={() => handleQuickStaffStatus(rec.user_id, "LATE")}
                                className={`px-2.5 py-2 rounded-lg text-xs font-bold transition-all min-h-[44px] cursor-pointer ${
                                  rec.status === "LATE"
                                    ? "bg-amber-500 text-white shadow-2xs"
                                    : "bg-slate-100 text-slate-700 hover:bg-amber-50 border border-slate-200"
                                }`}
                              >
                                Late
                              </button>
                              <button
                                type="button"
                                onClick={() => handleQuickStaffStatus(rec.user_id, "ON_LEAVE")}
                                className={`px-2.5 py-2 rounded-lg text-xs font-bold transition-all min-h-[44px] cursor-pointer ${
                                  rec.status === "ON_LEAVE"
                                    ? "bg-purple-600 text-white shadow-2xs"
                                    : "bg-slate-100 text-slate-700 hover:bg-purple-50 border border-slate-200"
                                }`}
                              >
                                Leave
                              </button>
                              <button
                                type="button"
                                onClick={() => handleQuickStaffStatus(rec.user_id, "ABSENT")}
                                className={`px-2.5 py-2 rounded-lg text-xs font-bold transition-all min-h-[44px] cursor-pointer ${
                                  rec.status === "ABSENT"
                                    ? "bg-rose-600 text-white shadow-2xs"
                                    : "bg-slate-100 text-slate-700 hover:bg-rose-50 border border-slate-200"
                                }`}
                              >
                                Absent
                              </button>
                              <button
                                type="button"
                                onClick={() => handleOpenEditStaffModal(rec)}
                                className="p-2 rounded-lg text-slate-500 bg-slate-100 hover:bg-slate-200 border border-slate-200 min-h-[44px] min-w-[44px] flex items-center justify-center cursor-pointer"
                                title="Edit Details"
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                </div>

                <PaginationControls
                  currentPage={staffAttPage}
                  totalItems={filteredStaffAttendance.length}
                  pageSize={PAGE_SIZE}
                  onPageChange={setStaffAttPage}
                  isRtl={isRtl}
                />
              </div>
            )}
          </div>
        )}

        {/* ========================================================================= */}
        {/* TAB 9: SCHOOL PROFILE & INSTITUTIONAL SETTINGS (PRINCIPAL ONLY) */}
        {/* ========================================================================= */}
        {activeTab === "profile" && !isAccountant && (
          <div className="space-y-6">
            {/* Header */}
            <div>
              <h2 className="text-2xl font-extrabold text-slate-900 tracking-tight flex items-center gap-2">
                <Building2 className="w-7 h-7 text-emerald-600 flex-shrink-0" />
                <span>{t.tabSchoolProfile || "School Profile & Settings"}</span>
              </h2>
              <p className="text-xs sm:text-sm text-slate-500">
                Configure official institution details, campus timings, bank & mobile accounts, and school policies.
              </p>
            </div>

            {/* Profile Action Notice */}
            {profileNotice && (
              <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-300 text-emerald-800 text-xs font-semibold flex items-center justify-between shadow-2xs">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                  <span>{profileNotice}</span>
                </div>
                <button
                  onClick={() => setProfileNotice(null)}
                  className="text-emerald-700 hover:text-emerald-900 text-xs font-bold"
                >
                  ✕
                </button>
              </div>
            )}

            {/* 4 Sub-tab Navigation Bar (Horizontal Scrollable) */}
            <div className="bg-white p-2 rounded-2xl border border-slate-200/80 shadow-2xs">
              <div className="flex items-center gap-2 overflow-x-auto whitespace-nowrap scrollbar-none py-1">
                {[
                  { id: "school-info", label: t.schoolInfo || (isRtl ? "اسکول کی معلومات" : "School Info"), icon: Building2 },
                  { id: "timings", label: t.timingsAndCalendar || (isRtl ? "اوقات و کیلنڈر" : "Timings & Calendar"), icon: Clock },
                  { id: "periods", label: isRtl ? "پیریڈز اور وقفہ" : "Periods", icon: ListOrdered },
                  { id: "subjects", label: isRtl ? "مضامین" : "Subjects", icon: BookOpen },
                  { id: "policies", label: t.policiesAndQuietHours || (isRtl ? "قواعد اور پالیسیاں" : "Policies & Quiet Hours"), icon: ShieldCheck },
                ].map((sub) => {
                  const SubIcon = sub.icon;
                  const active = profileSubTab === sub.id;
                  return (
                    <button
                      key={sub.id}
                      type="button"
                      onClick={() => setProfileSubTab(sub.id as any)}
                      className={`px-4 py-2.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all flex items-center gap-2 min-h-[42px] flex-shrink-0 ${
                        active
                          ? "bg-emerald-600 text-white shadow-2xs"
                          : "bg-slate-50 text-slate-700 hover:bg-slate-100 border border-slate-200"
                      }`}
                    >
                      <SubIcon className={`w-4 h-4 ${active ? "text-white" : "text-slate-500"}`} />
                      <span>{sub.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Sub-tab 1: School Info */}
            {profileSubTab === "school-info" && (
              <form onSubmit={handleSaveProfile} className="space-y-6">
                <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-2xs space-y-5">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                    <div>
                      <h3 className="font-bold text-slate-900 text-base flex items-center gap-2">
                        <Building2 className="w-5 h-5 text-emerald-600" />
                        <span>Basic Institutional Information</span>
                      </h3>
                      <p className="text-xs text-slate-500">Official identity and contact information for this campus</p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        School Official Name *
                      </label>
                      <input
                        type="text"
                        required
                        value={profileForm.name}
                        onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 font-semibold text-slate-800"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Principal Full Name *
                      </label>
                      <input
                        type="text"
                        required
                        value={profileForm.principal_name}
                        onChange={(e) => setProfileForm({ ...profileForm, principal_name: e.target.value })}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 font-medium text-slate-800"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        City / District *
                      </label>
                      <div className="relative">
                        <MapPin className="w-4 h-4 text-slate-400 absolute start-3 top-3.5" />
                        <input
                          type="text"
                          required
                          value={profileForm.city}
                          onChange={(e) => setProfileForm({ ...profileForm, city: e.target.value })}
                          className="w-full ps-9 pe-3.5 py-2.5 min-h-[44px] rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Official Phone Number *
                      </label>
                      <div className="relative">
                        <Phone className="w-4 h-4 text-slate-400 absolute start-3 top-3.5" />
                        <input
                          type="text"
                          required
                          value={profileForm.phone}
                          onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })}
                          className="w-full ps-9 pe-3.5 py-2.5 min-h-[44px] rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                        />
                      </div>
                    </div>

                    <div className="sm:col-span-2">
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Official Email Address
                      </label>
                      <div className="relative">
                        <Mail className="w-4 h-4 text-slate-400 absolute start-3 top-3.5" />
                        <input
                          type="email"
                          value={profileForm.email}
                          onChange={(e) => setProfileForm({ ...profileForm, email: e.target.value })}
                          className="w-full ps-9 pe-3.5 py-2.5 min-h-[44px] rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                        />
                      </div>
                    </div>

                    <div className="sm:col-span-2">
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Physical Campus Address *
                      </label>
                      <textarea
                        rows={2}
                        required
                        value={profileForm.address}
                        onChange={(e) => setProfileForm({ ...profileForm, address: e.target.value })}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                      />
                    </div>
                  </div>

                  {/* School Receiving Payment Accounts (Shown on Fee Slips & Student Portal) */}
                  <div className="pt-4 border-t border-slate-100 space-y-4">
                    <div>
                      <h4 className="font-bold text-slate-900 text-sm flex items-center gap-2">
                        <Landmark className="w-4 h-4 text-emerald-600" />
                        <span>{isRtl ? "اسکول کے وصولی بینک اور والٹ اکاؤنٹس" : "School Receiving Payment Accounts"}</span>
                      </h4>
                      <p className="text-[11px] text-slate-500">
                        {isRtl
                          ? "یہ تفصیلات طلباء کے فیس واؤچرز اور آن لائن ادائیگی ونڈو پر دکھائی جاتی ہیں۔"
                          : "Displayed on student fee slips, challans, and parent online payment modal."}
                      </p>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">Bank Name</label>
                        <input
                          type="text"
                          placeholder="e.g. Meezan Bank"
                          value={profileForm.bank_name}
                          onChange={(e) => setProfileForm({ ...profileForm, bank_name: e.target.value })}
                          className="w-full px-3.5 py-2.5 min-h-[44px] rounded-xl border border-slate-300 text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">Bank Account Title</label>
                        <input
                          type="text"
                          placeholder="School Official A/C"
                          value={profileForm.bank_account_title}
                          onChange={(e) => setProfileForm({ ...profileForm, bank_account_title: e.target.value })}
                          className="w-full px-3.5 py-2.5 min-h-[44px] rounded-xl border border-slate-300 text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">Account / IBAN Number</label>
                        <input
                          type="text"
                          placeholder="PK36MEZN..."
                          value={profileForm.bank_account_number}
                          onChange={(e) => setProfileForm({ ...profileForm, bank_account_number: e.target.value })}
                          className="w-full px-3.5 py-2.5 min-h-[44px] rounded-xl border border-slate-300 text-xs font-mono focus:outline-none focus:ring-2 focus:ring-emerald-500"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">Easypaisa Account Title</label>
                        <input
                          type="text"
                          placeholder="School Official"
                          value={profileForm.easypaisa_title}
                          onChange={(e) => setProfileForm({ ...profileForm, easypaisa_title: e.target.value })}
                          className="w-full px-3.5 py-2.5 min-h-[44px] rounded-xl border border-slate-300 text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">Easypaisa Mobile Number</label>
                        <input
                          type="text"
                          placeholder="03xx-xxxxxxx"
                          value={profileForm.easypaisa_number}
                          onChange={(e) => setProfileForm({ ...profileForm, easypaisa_number: e.target.value })}
                          className="w-full px-3.5 py-2.5 min-h-[44px] rounded-xl border border-slate-300 text-xs font-mono focus:outline-none focus:ring-2 focus:ring-emerald-500"
                        />
                      </div>
                      <div className="hidden sm:block" />

                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">JazzCash Account Title</label>
                        <input
                          type="text"
                          placeholder="School Official"
                          value={profileForm.jazzcash_title}
                          onChange={(e) => setProfileForm({ ...profileForm, jazzcash_title: e.target.value })}
                          className="w-full px-3.5 py-2.5 min-h-[44px] rounded-xl border border-slate-300 text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">JazzCash Mobile Number</label>
                        <input
                          type="text"
                          placeholder="03xx-xxxxxxx"
                          value={profileForm.jazzcash_number}
                          onChange={(e) => setProfileForm({ ...profileForm, jazzcash_number: e.target.value })}
                          className="w-full px-3.5 py-2.5 min-h-[44px] rounded-xl border border-slate-300 text-xs font-mono focus:outline-none focus:ring-2 focus:ring-emerald-500"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="flex justify-end pt-3 border-t border-slate-100">
                    <button
                      type="submit"
                      className="px-6 py-2.5 min-h-[44px] rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs shadow-md transition-all flex items-center gap-2 cursor-pointer"
                    >
                      <Save className="w-4 h-4 text-white" />
                      <span>{t.saveChanges || "Save Changes"}</span>
                    </button>
                  </div>
                </div>
              </form>
            )}

            {/* Sub-tab 2: Timings & Calendar */}
            {profileSubTab === "timings" && (
              <form onSubmit={handleSaveProfile} className="space-y-6">
                <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-2xs space-y-5">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                    <div>
                      <h3 className="font-bold text-slate-900 text-base flex items-center gap-2">
                        <Clock className="w-5 h-5 text-emerald-600" />
                        <span>{t.timingsAndCalendar || "School Timings & Academic Hours"}</span>
                      </h3>
                      <p className="text-xs text-slate-500">
                        Official daily gate opening, assembly, off time, and staff late-arrival cutoff
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        {t.schoolStartTime || "Official Start Time"} *
                      </label>
                      <div className="relative">
                        <Clock className="w-4 h-4 text-slate-400 absolute start-3 top-3.5" />
                        <input
                          type="text"
                          required
                          placeholder="e.g. 08:00 AM"
                          value={profileForm.start_time}
                          onChange={(e) => setProfileForm({ ...profileForm, start_time: e.target.value })}
                          className="w-full ps-9 pe-3.5 py-2.5 min-h-[44px] rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 font-mono font-bold"
                        />
                      </div>
                      <span className="text-[10px] text-slate-400 mt-1 block">Assembly & Morning Gate Opening</span>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        {t.schoolOffTime || "Official Off Time"} *
                      </label>
                      <div className="relative">
                        <Clock className="w-4 h-4 text-slate-400 absolute start-3 top-3.5" />
                        <input
                          type="text"
                          required
                          placeholder="e.g. 02:00 PM"
                          value={profileForm.end_time}
                          onChange={(e) => setProfileForm({ ...profileForm, end_time: e.target.value })}
                          className="w-full ps-9 pe-3.5 py-2.5 min-h-[44px] rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 font-mono font-bold"
                        />
                      </div>
                      <span className="text-[10px] text-slate-400 mt-1 block">School bell dismissal time</span>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        {t.lateArrivalCutoff || "Late-Arrival Cutoff"} *
                      </label>
                      <div className="relative">
                        <Clock className="w-4 h-4 text-rose-500 absolute start-3 top-3.5" />
                        <input
                          type="text"
                          required
                          placeholder="e.g. 08:15 AM"
                          value={profileForm.late_cutoff}
                          onChange={(e) => setProfileForm({ ...profileForm, late_cutoff: e.target.value })}
                          className="w-full ps-9 pe-3.5 py-2.5 min-h-[44px] rounded-xl border border-rose-300 bg-rose-50/20 text-rose-800 text-sm focus:outline-none focus:ring-2 focus:ring-rose-500 font-mono font-bold"
                        />
                      </div>
                      <span className="text-[10px] text-rose-600 mt-1 block">Flags check-in as LATE automatically</span>
                    </div>
                  </div>

                  {/* Working Days Card */}
                  <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-slate-800">Academic Working Schedule</span>
                      <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-300">
                        6 Days / Week (Monday – Saturday)
                      </span>
                    </div>
                    <div className="grid grid-cols-3 sm:grid-cols-7 gap-2 pt-1 text-center text-xs">
                      {["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"].map((day) => (
                        <div key={day} className="p-2 rounded-lg bg-white border border-slate-200 font-semibold text-slate-700">
                          {day}
                          <span className="block text-[10px] text-emerald-600 font-bold">Open</span>
                        </div>
                      ))}
                      <div className="p-2 rounded-lg bg-rose-50 border border-rose-200 font-semibold text-rose-700">
                        Sunday
                        <span className="block text-[10px] text-rose-600 font-bold">Holiday</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex justify-end pt-3 border-t border-slate-100">
                    <button
                      type="submit"
                      className="px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs shadow-md transition-all flex items-center gap-2 min-h-[42px]"
                    >
                      <Save className="w-4 h-4 text-white" />
                      <span>{t.saveChanges || "Save Changes"}</span>
                    </button>
                  </div>
                </div>
              </form>
            )}

            {/* Sub-tab 3: School Periods & Break Schedule */}
            {profileSubTab === "periods" && (
              <div className="space-y-5">
                <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-2xs space-y-5">
                  {/* Header + Auto-Generate Toggle */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
                    <div>
                      <h3 className="font-bold text-slate-900 text-base flex items-center gap-2">
                        <ListOrdered className="w-5 h-5 text-emerald-600 flex-shrink-0" />
                        <span>{isRtl ? "اسکول پیریڈز اور وقفہ کا شیڈول" : "Daily School Periods & Break Slots"}</span>
                      </h3>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {isRtl
                          ? "تدریسی پیریڈز، اسمبلی اور وقفہ کے اوقات ترتیب دیں۔ ٹائم ٹیبل بناتے وقت صرف تدریسی پیریڈز منتخب ہوں گے۔"
                          : "Configure teaching periods, morning assembly, and break/recess times. Only Teaching Periods are assignable in Timetable."}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-800 border border-emerald-200">
                        {draftPeriods.filter((p) => p.type === "TEACHING").length}{" "}
                        {isRtl ? "تدریسی پیریڈز" : "Teaching"}
                      </span>
                      <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-amber-50 text-amber-800 border border-amber-200">
                        {draftPeriods.filter((p) => p.type !== "TEACHING").length}{" "}
                        {isRtl ? "وقفہ / اسمبلی" : "Break / Assembly"}
                      </span>
                      <button
                        type="button"
                        onClick={() => setShowAutoGenPanel((prev) => !prev)}
                        className="px-3.5 py-2 min-h-[44px] rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold flex items-center gap-1.5 shadow-2xs cursor-pointer transition-colors"
                      >
                        <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
                        <span>{isRtl ? "خودکار پیریڈز بنائیں" : "Auto-Generate Periods"}</span>
                      </button>
                    </div>
                  </div>

                  {/* Auto-Generate Helper Panel */}
                  {showAutoGenPanel && (
                    <form
                      onSubmit={handleAutoGeneratePeriods}
                      className="p-4 sm:p-5 rounded-2xl bg-emerald-50/60 border border-emerald-200 space-y-4"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div>
                          <h4 className="font-extrabold text-slate-900 text-xs sm:text-sm flex items-center gap-1.5">
                            <Sparkles className="w-4 h-4 text-emerald-600" />
                            <span>{isRtl ? "خودکار شیڈول جنریٹر" : "Auto-Generate Daily Periods"}</span>
                          </h4>
                          <p className="text-[11px] text-slate-600">
                            {isRtl
                              ? "آغاز کا وقت، پیریڈز کی تعداد، دورانیہ اور وقفہ درج کر کے فوری شیڈول بنائیں۔"
                              : "Quickly build all periods and breaks from school start time, lecture duration, and break settings."}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => setShowAutoGenPanel(false)}
                          className="text-xs font-bold text-slate-500 hover:text-slate-800 px-2 py-1"
                        >
                          ✕
                        </button>
                      </div>

                      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 text-xs">
                        <div>
                          <label className="block font-semibold text-slate-700 mb-1">
                            {isRtl ? "آغاز کا وقت" : "Start Time"}
                          </label>
                          <input
                            type="time"
                            required
                            value={autoGenConfig.startTime}
                            onChange={(e) => setAutoGenConfig({ ...autoGenConfig, startTime: e.target.value })}
                            className="w-full px-3 py-2 min-h-[44px] rounded-xl border border-slate-300 bg-white font-mono font-bold text-xs"
                          />
                        </div>

                        <div>
                          <label className="block font-semibold text-slate-700 mb-1">
                            {isRtl ? "پیریڈز کی تعداد" : "Period Count"}
                          </label>
                          <input
                            type="number"
                            min={1}
                            max={12}
                            required
                            value={autoGenConfig.periodCount}
                            onChange={(e) =>
                              setAutoGenConfig({ ...autoGenConfig, periodCount: Number(e.target.value) || 6 })
                            }
                            className="w-full px-3 py-2 min-h-[44px] rounded-xl border border-slate-300 bg-white font-bold text-xs"
                          />
                        </div>

                        <div>
                          <label className="block font-semibold text-slate-700 mb-1">
                            {isRtl ? "لیکچر دورانیہ (منٹ)" : "Lecture (mins)"}
                          </label>
                          <input
                            type="number"
                            min={15}
                            max={120}
                            required
                            value={autoGenConfig.lectureMinutes}
                            onChange={(e) =>
                              setAutoGenConfig({ ...autoGenConfig, lectureMinutes: Number(e.target.value) || 45 })
                            }
                            className="w-full px-3 py-2 min-h-[44px] rounded-xl border border-slate-300 bg-white font-bold text-xs"
                          />
                        </div>

                        <div>
                          <label className="block font-semibold text-slate-700 mb-1">
                            {isRtl ? "کس پیریڈ کے بعد وقفہ" : "Break After Period #"}
                          </label>
                          <input
                            type="number"
                            min={0}
                            max={Math.max(0, autoGenConfig.periodCount - 1)}
                            value={autoGenConfig.breakAfterPeriod}
                            onChange={(e) =>
                              setAutoGenConfig({ ...autoGenConfig, breakAfterPeriod: Number(e.target.value) || 0 })
                            }
                            className="w-full px-3 py-2 min-h-[44px] rounded-xl border border-slate-300 bg-white font-bold text-xs"
                          />
                        </div>

                        <div>
                          <label className="block font-semibold text-slate-700 mb-1">
                            {isRtl ? "وقفہ دورانیہ (منٹ)" : "Break (mins)"}
                          </label>
                          <input
                            type="number"
                            min={5}
                            max={90}
                            value={autoGenConfig.breakMinutes}
                            onChange={(e) =>
                              setAutoGenConfig({ ...autoGenConfig, breakMinutes: Number(e.target.value) || 30 })
                            }
                            className="w-full px-3 py-2 min-h-[44px] rounded-xl border border-slate-300 bg-white font-bold text-xs"
                          />
                        </div>

                        <div>
                          <label className="block font-semibold text-slate-700 mb-1">
                            {isRtl ? "اسمبلی (منٹ)" : "Assembly (mins)"}
                          </label>
                          <div className="flex items-center gap-2 min-h-[44px]">
                            <input
                              type="checkbox"
                              checked={autoGenConfig.includeAssembly}
                              onChange={(e) =>
                                setAutoGenConfig({ ...autoGenConfig, includeAssembly: e.target.checked })
                              }
                              className="w-4 h-4 accent-emerald-600 cursor-pointer"
                              title={isRtl ? "اسمبلی شامل کریں" : "Include Assembly"}
                            />
                            <input
                              type="number"
                              min={5}
                              max={60}
                              disabled={!autoGenConfig.includeAssembly}
                              value={autoGenConfig.assemblyMinutes}
                              onChange={(e) =>
                                setAutoGenConfig({ ...autoGenConfig, assemblyMinutes: Number(e.target.value) || 15 })
                              }
                              className="w-full px-2.5 py-2 min-h-[44px] rounded-xl border border-slate-300 bg-white font-bold text-xs disabled:opacity-50"
                            />
                          </div>
                        </div>
                      </div>

                      <div className="flex justify-end gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => setShowAutoGenPanel(false)}
                          className="px-4 py-2 min-h-[44px] rounded-xl bg-white border border-slate-200 text-slate-600 text-xs font-semibold hover:bg-slate-50 cursor-pointer"
                        >
                          {isRtl ? "منسوخ کریں" : "Cancel"}
                        </button>
                        <button
                          type="submit"
                          className="px-5 py-2 min-h-[44px] rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-2xs flex items-center gap-1.5 cursor-pointer"
                        >
                          <Sparkles className="w-3.5 h-3.5" />
                          <span>{isRtl ? "شیڈول تیار کریں" : "Generate Schedule"}</span>
                        </button>
                      </div>
                    </form>
                  )}

                  {/* Configured Periods List */}
                  <div className="space-y-2.5">
                    {draftPeriods.length === 0 ? (
                      <div className="p-8 rounded-2xl bg-slate-50 border border-dashed border-slate-300 text-center text-xs text-slate-500">
                        {isRtl
                          ? "ابھی کوئی پیریڈ شامل نہیں ہے۔ نیچے فارم سے پیریڈ شامل کریں یا Auto-Generate استعمال کریں۔"
                          : "No periods configured yet. Use Auto-Generate above or add a slot below."}
                      </div>
                    ) : (
                      draftPeriods.map((period, idx) => {
                        const isBreakOrAsm = period.type !== "TEACHING";
                        return (
                          <div
                            key={period.id}
                            className={`p-3 sm:p-3.5 rounded-xl border transition-all grid grid-cols-1 lg:grid-cols-12 gap-2.5 items-center ${
                              period.type === "BREAK"
                                ? "bg-amber-50/60 border-amber-200"
                                : period.type === "ASSEMBLY"
                                ? "bg-indigo-50/50 border-indigo-200"
                                : "bg-slate-50/70 border-slate-200"
                            }`}
                          >
                            {/* Order + Reorder Controls */}
                            <div className="lg:col-span-2 flex items-center gap-1.5">
                              <span className="w-7 h-7 rounded-lg bg-white border border-slate-200 text-slate-700 font-bold text-xs flex items-center justify-center flex-shrink-0">
                                {idx + 1}
                              </span>
                              <button
                                type="button"
                                onClick={() => handleMoveDraftPeriod(idx, -1)}
                                disabled={idx === 0}
                                className="p-2 min-h-[44px] min-w-[44px] rounded-lg bg-white border border-slate-200 text-slate-600 hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center cursor-pointer"
                                title={isRtl ? "اوپر لے جائیں" : "Move Up"}
                              >
                                <ArrowUp className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleMoveDraftPeriod(idx, 1)}
                                disabled={idx === draftPeriods.length - 1}
                                className="p-2 min-h-[44px] min-w-[44px] rounded-lg bg-white border border-slate-200 text-slate-600 hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center cursor-pointer"
                                title={isRtl ? "نیچے لے جائیں" : "Move Down"}
                              >
                                <ArrowDown className="w-3.5 h-3.5" />
                              </button>
                            </div>

                            {/* Period / Slot Label */}
                            <div className="lg:col-span-3">
                              <label className="block lg:hidden text-[10px] font-bold uppercase text-slate-400 mb-1">
                                {isRtl ? "نام / لیبل" : "Slot Label"}
                              </label>
                              <input
                                type="text"
                                value={period.label}
                                onChange={(e) => handleUpdateDraftPeriod(period.id, { label: e.target.value })}
                                placeholder="e.g. Period 1, Break, Assembly"
                                className="w-full px-3 py-2 min-h-[44px] rounded-xl border border-slate-300 bg-white text-xs font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                              />
                            </div>

                            {/* Slot Type */}
                            <div className="lg:col-span-2">
                              <label className="block lg:hidden text-[10px] font-bold uppercase text-slate-400 mb-1">
                                {isRtl ? "قسم" : "Slot Type"}
                              </label>
                              <select
                                value={period.type}
                                onChange={(e) =>
                                  handleUpdateDraftPeriod(period.id, { type: e.target.value as SchoolPeriodType })
                                }
                                className="w-full px-2.5 py-2 min-h-[44px] rounded-xl border border-slate-300 bg-white text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500 cursor-pointer"
                              >
                                <option value="TEACHING">{isRtl ? "تدریسی پیریڈ" : "Teaching Period"}</option>
                                <option value="BREAK">{isRtl ? "وقفہ / ریسس" : "Break / Recess"}</option>
                                <option value="ASSEMBLY">{isRtl ? "اسمبلی" : "Assembly"}</option>
                              </select>
                            </div>

                            {/* Start & End Time */}
                            <div className="lg:col-span-4 grid grid-cols-2 gap-2">
                              <div>
                                <label className="block lg:hidden text-[10px] font-bold uppercase text-slate-400 mb-1">
                                  {isRtl ? "آغاز" : "Start"}
                                </label>
                                <input
                                  type="time"
                                  value={period.start_time}
                                  onChange={(e) =>
                                    handleUpdateDraftPeriod(period.id, { start_time: e.target.value })
                                  }
                                  className="w-full px-2.5 py-2 min-h-[44px] rounded-xl border border-slate-300 bg-white text-xs font-mono font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                                />
                              </div>
                              <div>
                                <label className="block lg:hidden text-[10px] font-bold uppercase text-slate-400 mb-1">
                                  {isRtl ? "اختتام" : "End"}
                                </label>
                                <input
                                  type="time"
                                  value={period.end_time}
                                  onChange={(e) =>
                                    handleUpdateDraftPeriod(period.id, { end_time: e.target.value })
                                  }
                                  className="w-full px-2.5 py-2 min-h-[44px] rounded-xl border border-slate-300 bg-white text-xs font-mono font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                                />
                              </div>
                              <div className="col-span-2 flex items-center justify-between text-[10px] px-1">
                                <span className="font-mono font-semibold text-slate-500">
                                  {formatTime12h(period.start_time)} – {formatTime12h(period.end_time)}
                                </span>
                                {isBreakOrAsm && (
                                  <span className="font-bold text-amber-700">
                                    {isRtl ? "غیر تدریسی" : "Non-teaching"}
                                  </span>
                                )}
                              </div>
                            </div>

                            {/* Delete Action */}
                            <div className="lg:col-span-1 flex justify-end">
                              <button
                                type="button"
                                onClick={() => handleDeleteDraftPeriod(period.id)}
                                className="p-2 min-h-[44px] min-w-[44px] rounded-xl bg-white border border-rose-200 text-rose-600 hover:bg-rose-50 flex items-center justify-center cursor-pointer transition-colors"
                                title={isRtl ? "حذف کریں" : "Delete Slot"}
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>

                  {/* Add New Period / Break Row */}
                  <form
                    onSubmit={handleAddDraftPeriod}
                    className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3"
                  >
                    <div className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                      <Plus className="w-4 h-4 text-emerald-600" />
                      <span>{isRtl ? "نیا پیریڈ یا وقفہ شامل کریں" : "Add New Period / Break Slot"}</span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5 text-xs">
                      <input
                        type="text"
                        required
                        value={newPeriodSlot.label}
                        onChange={(e) => setNewPeriodSlot({ ...newPeriodSlot, label: e.target.value })}
                        placeholder={isRtl ? "نام (مثلاً Period 7 یا Break)" : "Label (e.g. Period 7, Break)"}
                        className="px-3 py-2 min-h-[44px] rounded-xl border border-slate-300 bg-white font-semibold"
                      />
                      <select
                        value={newPeriodSlot.type}
                        onChange={(e) =>
                          setNewPeriodSlot({ ...newPeriodSlot, type: e.target.value as SchoolPeriodType })
                        }
                        className="px-3 py-2 min-h-[44px] rounded-xl border border-slate-300 bg-white font-semibold cursor-pointer"
                      >
                        <option value="TEACHING">{isRtl ? "تدریسی پیریڈ" : "Teaching Period"}</option>
                        <option value="BREAK">{isRtl ? "وقفہ / ریسس" : "Break / Recess"}</option>
                        <option value="ASSEMBLY">{isRtl ? "اسمبلی" : "Assembly"}</option>
                      </select>
                      <input
                        type="time"
                        required
                        value={newPeriodSlot.start_time}
                        onChange={(e) => setNewPeriodSlot({ ...newPeriodSlot, start_time: e.target.value })}
                        className="px-3 py-2 min-h-[44px] rounded-xl border border-slate-300 bg-white font-mono font-bold"
                      />
                      <input
                        type="time"
                        required
                        value={newPeriodSlot.end_time}
                        onChange={(e) => setNewPeriodSlot({ ...newPeriodSlot, end_time: e.target.value })}
                        className="px-3 py-2 min-h-[44px] rounded-xl border border-slate-300 bg-white font-mono font-bold"
                      />
                      <button
                        type="submit"
                        className="px-4 py-2 min-h-[44px] rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <Plus className="w-4 h-4 text-emerald-400" />
                        <span>{isRtl ? "شامل کریں" : "Add Slot"}</span>
                      </button>
                    </div>
                  </form>

                  {/* Save Periods Footer */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-3 border-t border-slate-100">
                    <span className="text-xs text-slate-500">
                      {periodsDirty
                        ? isRtl
                          ? "⚠️ غیر محفوظ شدہ تبدیلیاں موجود ہیں۔ براہ کرم محفوظ کریں۔"
                          : "You have unsaved period changes."
                        : isRtl
                        ? "تمام پیریڈز اسکول پروفائل کے ساتھ محفوظ ہیں۔"
                        : "All periods are synced with your Timetable & Dashboards."}
                    </span>
                    <button
                      type="button"
                      onClick={handleSavePeriodsConfig}
                      className="px-6 py-2.5 min-h-[44px] rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <Save className="w-4 h-4 text-white" />
                      <span>{isRtl ? "پیریڈز محفوظ کریں" : "Save Periods"}</span>
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Sub-tab 4: Centralized School Subjects Directory */}
            {profileSubTab === "subjects" && (
              <div className="space-y-5">
                <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-2xs space-y-5">
                  {/* Header + Quick-Add Presets */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
                    <div>
                      <h3 className="font-bold text-slate-900 text-base flex items-center gap-2">
                        <BookOpen className="w-5 h-5 text-emerald-600 flex-shrink-0" />
                        <span>{isRtl ? "اسکول کے مضامین کی فہرست" : "School Subjects Directory"}</span>
                      </h3>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {isRtl
                          ? "یہاں شامل کیے گئے مضامین ٹائم ٹیبل، اساتذہ کے امتحانی نمبرات اور والدین کے پورٹل میں دستیاب ہوں گے۔"
                          : "Manage official school subjects. Configured subjects automatically populate Timetable assignment and Exam Marks dropdowns."}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-800 border border-emerald-200">
                        {schoolSubjects.length} {isRtl ? "مضامین" : schoolSubjects.length === 1 ? "Subject" : "Subjects"}
                      </span>
                      <button
                        type="button"
                        onClick={handleQuickAddCommonSubjects}
                        className="px-3.5 py-2 min-h-[44px] rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold flex items-center gap-1.5 shadow-2xs cursor-pointer transition-colors"
                      >
                        <Sparkles className="w-3.5 h-3.5 text-emerald-400 flex-shrink-0" />
                        <span>{isRtl ? "عام مضامین فوری شامل کریں" : "Quick-Add Common Subjects"}</span>
                      </button>
                    </div>
                  </div>

                  {/* Add / Edit Subject Form */}
                  <form
                    onSubmit={handleSaveSubject}
                    className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                        {subjectFormData.id ? (
                          <>
                            <Edit3 className="w-4 h-4 text-emerald-600" />
                            <span>{isRtl ? "مضمون میں ترمیم کریں" : "Edit Subject"}</span>
                          </>
                        ) : (
                          <>
                            <Plus className="w-4 h-4 text-emerald-600" />
                            <span>{isRtl ? "نیا مضمون شامل کریں" : "Add New Subject"}</span>
                          </>
                        )}
                      </div>
                      {subjectFormData.id && (
                        <button
                          type="button"
                          onClick={handleCancelEditSubject}
                          className="text-xs font-semibold text-slate-500 hover:text-slate-800 px-2 py-1 cursor-pointer"
                        >
                          {isRtl ? "منسوخ کریں" : "Cancel Edit"}
                        </button>
                      )}
                    </div>

                    {subjectFormError && (
                      <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold flex items-center gap-2">
                        <AlertTriangle className="w-4 h-4 text-rose-600 flex-shrink-0" />
                        <span>{subjectFormError}</span>
                      </div>
                    )}

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 text-xs">
                      <div className="lg:col-span-1">
                        <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                          {isRtl ? "مضمون کا نام *" : "Subject Name *"}
                        </label>
                        <input
                          type="text"
                          required
                          value={subjectFormData.name}
                          onChange={(e) => {
                            setSubjectFormData({ ...subjectFormData, name: e.target.value });
                            if (subjectFormError) setSubjectFormError(null);
                          }}
                          placeholder={isRtl ? "مثلاً ریاضی، انگریزی، فزکس" : "e.g. Mathematics, Physics"}
                          className="w-full px-3.5 py-2 min-h-[44px] rounded-xl border border-slate-300 bg-white font-semibold focus:outline-none focus:ring-2 focus:ring-emerald-500"
                        />
                      </div>

                      <div>
                        <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                          {isRtl ? "مضمون کوڈ (اختیاری)" : "Subject Code (Optional)"}
                        </label>
                        <input
                          type="text"
                          value={subjectFormData.code}
                          onChange={(e) => setSubjectFormData({ ...subjectFormData, code: e.target.value })}
                          placeholder={isRtl ? "مثلاً MATH" : "e.g. MATH"}
                          className="w-full px-3.5 py-2 min-h-[44px] rounded-xl border border-slate-300 bg-white font-mono font-semibold uppercase focus:outline-none focus:ring-2 focus:ring-emerald-500"
                        />
                      </div>

                      <div>
                        <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                          {isRtl ? "کلاس / گریڈ دائرہ کار" : "Class / Grade Scope"}
                        </label>
                        <select
                          value={subjectFormData.grade_scope}
                          onChange={(e) => setSubjectFormData({ ...subjectFormData, grade_scope: e.target.value })}
                          className="w-full px-3 py-2 min-h-[44px] rounded-xl border border-slate-300 bg-white font-semibold focus:outline-none focus:ring-2 focus:ring-emerald-500 cursor-pointer"
                        >
                          <option value="">{isRtl ? "تمام کلاسز" : "All Classes"}</option>
                          {classesList.map((cls) => (
                            <option key={cls.id} value={cls.id}>
                              {cls.name} ({cls.section})
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="flex items-end">
                        <button
                          type="submit"
                          className="w-full px-4 py-2 min-h-[44px] rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold flex items-center justify-center gap-1.5 shadow-2xs cursor-pointer transition-colors"
                        >
                          {subjectFormData.id ? (
                            <>
                              <Save className="w-4 h-4" />
                              <span>{isRtl ? "مضمون اپ ڈیٹ کریں" : "Update Subject"}</span>
                            </>
                          ) : (
                            <>
                              <Plus className="w-4 h-4" />
                              <span>{isRtl ? "مضمون شامل کریں" : "Add Subject"}</span>
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  </form>

                  {/* Configured Subjects List */}
                  <div className="space-y-2.5">
                    {schoolSubjects.length === 0 ? (
                      <div className="p-8 rounded-2xl border border-dashed border-slate-300 bg-slate-50/50 text-center space-y-2.5">
                        <BookOpen className="w-8 h-8 text-slate-300 mx-auto" />
                        <div className="text-xs font-bold text-slate-700">
                          {isRtl
                            ? "ابھی تک کوئی مضمون شامل نہیں کیا گیا۔"
                            : "No school subjects configured yet."}
                        </div>
                        <p className="text-[11px] text-slate-500 max-w-md mx-auto">
                          {isRtl
                            ? "اوپر موجود فارم سے نیا مضمون شامل کریں یا عام مضامین فوری شامل کریں بٹن دبائیں۔"
                            : "Add subjects above or click Quick-Add Common Subjects to populate your school's subject dropdowns."}
                        </p>
                      </div>
                    ) : (
                      <div className="divide-y divide-slate-100 rounded-2xl border border-slate-200 overflow-hidden bg-white">
                        {schoolSubjects.map((subj) => {
                          const scopedClass = subj.grade_scope
                            ? classesList.find((c) => c.id === subj.grade_scope)
                            : null;
                          const scopeLabel = scopedClass
                            ? `${scopedClass.name} (${scopedClass.section})`
                            : subj.grade_scope
                            ? subj.grade_scope
                            : isRtl
                            ? "تمام کلاسز"
                            : "All Classes";
                          const usage = currentUser
                            ? getSubjectUsageCount(currentUser.school_id, subj.name)
                            : { timetableCount: 0, examMarksCount: 0, totalCount: 0 };

                          return (
                            <div
                              key={subj.id}
                              className="p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50/60 transition-colors"
                            >
                              <div className="min-w-0 flex-1 space-y-1">
                                <div className="flex flex-wrap items-center gap-2">
                                  <span className="font-bold text-slate-900 text-sm">{subj.name}</span>
                                  {subj.code && (
                                    <span className="px-2 py-0.5 rounded-md bg-slate-100 border border-slate-200 text-slate-700 font-mono text-[10px] font-bold">
                                      {subj.code}
                                    </span>
                                  )}
                                  <span className="px-2 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-[10px] font-bold">
                                    {scopeLabel}
                                  </span>
                                </div>
                                {usage.totalCount > 0 && (
                                  <div className="text-[11px] text-slate-500">
                                    {isRtl
                                      ? `${usage.timetableCount} ٹائم ٹیبل پیریڈز • ${usage.examMarksCount} امتحانی ریکارڈ`
                                      : `Used in ${usage.timetableCount} timetable period(s) • ${usage.examMarksCount} exam record(s)`}
                                  </div>
                                )}
                              </div>

                              <div className="flex flex-wrap items-center gap-2 flex-shrink-0">
                                <button
                                  type="button"
                                  onClick={() => handleEditSubject(subj)}
                                  className="px-3 py-2 min-h-[44px] rounded-xl border border-slate-200 bg-white hover:bg-emerald-50 hover:border-emerald-300 text-slate-700 hover:text-emerald-800 text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-colors"
                                >
                                  <Edit3 className="w-3.5 h-3.5" />
                                  <span>{isRtl ? "ترمیم" : "Edit"}</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleRequestDeleteSubject(subj)}
                                  className="px-3 py-2 min-h-[44px] rounded-xl border border-rose-200 bg-white hover:bg-rose-50 text-rose-600 text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-colors"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                  <span>{isRtl ? "حذف" : "Delete"}</span>
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* Sub-tab 5: Policies & Quiet Hours */}
            {profileSubTab === "policies" && (
              <form onSubmit={handleSaveProfile} className="space-y-6">
                <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-2xs space-y-5">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                    <div>
                      <h3 className="font-bold text-slate-900 text-base flex items-center gap-2">
                        <ShieldCheck className="w-5 h-5 text-emerald-600" />
                        <span>{t.policiesAndQuietHours || "Policies & Quiet Hours"}</span>
                      </h3>
                      <p className="text-xs text-slate-500">
                        Configure WhatsApp chat quiet hours to protect teacher rest and institutional code of conduct
                      </p>
                    </div>
                  </div>

                  {/* Quiet Hours */}
                  <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
                    <div className="flex items-center gap-2">
                      <Clock className="w-4 h-4 text-indigo-600" />
                      <h4 className="font-bold text-slate-800 text-xs sm:text-sm">
                        Parent-Teacher Chat Quiet Hours (No Disturb Period)
                      </h4>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                          {t.quietHoursStart || "Quiet Hours Start"}
                        </label>
                        <input
                          type="text"
                          placeholder="e.g. 08:00 PM"
                          value={profileForm.quiet_hours_start}
                          onChange={(e) => setProfileForm({ ...profileForm, quiet_hours_start: e.target.value })}
                          className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs font-mono font-bold bg-white focus:ring-2 focus:ring-emerald-500"
                        />
                      </div>

                      <div>
                        <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                          {t.quietHoursEnd || "Quiet Hours End"}
                        </label>
                        <input
                          type="text"
                          placeholder="e.g. 07:00 AM"
                          value={profileForm.quiet_hours_end}
                          onChange={(e) => setProfileForm({ ...profileForm, quiet_hours_end: e.target.value })}
                          className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs font-mono font-bold bg-white focus:ring-2 focus:ring-emerald-500"
                        />
                      </div>
                    </div>

                    <p className="text-[11px] text-slate-500 leading-relaxed">
                      💡 During quiet hours, when a parent attempts to send a chat message to a teacher, a polite
                      notification informs them that the school is outside working hours and the teacher will respond the
                      following morning.
                    </p>
                  </div>

                  {/* Rules and Code of Conduct */}
                  <div className="space-y-2">
                    <label className="block text-xs font-semibold text-slate-700">
                      {t.schoolRules || "Institutional Rules & Code of Conduct"}
                    </label>
                    <textarea
                      rows={6}
                      value={profileForm.rules_and_policies}
                      onChange={(e) => setProfileForm({ ...profileForm, rules_and_policies: e.target.value })}
                      placeholder="List campus rules, uniform regulations, mobile phone restrictions, leave policies..."
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs sm:text-sm font-sans focus:ring-2 focus:ring-emerald-500 leading-relaxed"
                    />
                    <span className="text-[11px] text-slate-400 block">
                      Displayed on student and parent dashboards for institutional compliance.
                    </span>
                  </div>

                  <div className="flex justify-end pt-3 border-t border-slate-100">
                    <button
                      type="submit"
                      className="px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs shadow-md transition-all flex items-center gap-2 min-h-[42px]"
                    >
                      <Save className="w-4 h-4 text-white" />
                      <span>{t.saveChanges || "Save Changes"}</span>
                    </button>
                  </div>
                </div>
              </form>
            )}
          </div>
        )}

        {/* ========================================================================= */}
        {/* TAB 10: PERSONAL SETTINGS & ACCOUNT SECURITY */}
        {/* ========================================================================= */}
        {activeTab === "settings" && (
          <UserSettingsTab
            currentUser={currentUser}
            onUserUpdate={(updated) => setCurrentUser(updated)}
          />
        )}

      {/* ========================================================================= */}
      {/* MODAL: 1-CLICK MARK AS PAID */}
      {/* ========================================================================= */}
      {markPaidModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4 overscroll-contain">
          <div className="w-full max-w-md max-h-[90vh] overflow-y-auto overscroll-contain m-2 p-5 sm:p-6 bg-white rounded-2xl border border-slate-200 shadow-xl space-y-4 animate-scaleUp">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="font-bold text-slate-900 text-base">Record Fee Payment</h3>
              <button
                onClick={() => setMarkPaidModal(null)}
                className="w-8 h-8 flex items-center justify-center rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 text-base font-semibold"
              >
                ✕
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                <div className="font-bold text-slate-900 text-sm">{markPaidModal.record.student_name}</div>
                <div className="text-slate-500">
                  {markPaidModal.record.class_name} ({markPaidModal.record.section}) • Roll #{markPaidModal.record.roll_no}
                </div>
                <div className="text-emerald-700 font-extrabold text-sm pt-1">
                  Amount: PKR {(markPaidModal.record.amount || 4500).toLocaleString()}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">Payment Method *</label>
                <div className="grid grid-cols-3 gap-2">
                  {(["CASH", "JAZZCASH", "EASYPAISA"] as const).map((method) => (
                    <button
                      key={method}
                      type="button"
                      onClick={() => setMarkPaidModal({ ...markPaidModal, method })}
                      className={`p-2.5 min-h-[44px] rounded-xl border text-center font-bold text-xs transition-all flex items-center justify-center ${
                        markPaidModal.method === method
                          ? "bg-emerald-600 text-white border-emerald-600 shadow-2xs"
                          : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50"
                      }`}
                    >
                      {method}
                    </button>
                  ))}
                </div>
              </div>

              {markPaidModal.method !== "CASH" && (
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Transaction ID / Reference (Optional)
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. JC-893021 or EP-4421"
                    value={markPaidModal.txnId}
                    onChange={(e) => setMarkPaidModal({ ...markPaidModal, txnId: e.target.value })}
                    className="w-full px-3.5 py-2.5 min-h-[44px] text-xs rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
              )}
            </div>

            <div className="sticky bottom-0 bg-white flex items-center justify-end gap-2 pt-3 border-t border-slate-100 z-10">
              <button
                type="button"
                onClick={() => setMarkPaidModal(null)}
                className="px-4 py-2.5 min-h-[44px] rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold shadow-2xs cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmPayment}
                className="px-5 py-2.5 min-h-[44px] rounded-xl bg-[#0B3B2E] hover:bg-[#082C22] text-white text-xs font-bold shadow-2xs cursor-pointer"
              >
                Confirm Paid
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL: REJECT STUDENT FEE VERIFICATION */}
      {/* ========================================================================= */}
      {rejectFeeModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4 overscroll-contain">
          <div className="w-full max-w-md max-h-[90vh] overflow-y-auto overscroll-contain m-2 p-5 sm:p-6 bg-white rounded-2xl border border-slate-200 shadow-xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="font-bold text-slate-900 text-base">Reject Fee Verification</h3>
              <button
                type="button"
                onClick={() => setRejectFeeModal(null)}
                className="w-8 h-8 flex items-center justify-center rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 text-base font-semibold cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-xs space-y-1">
              <div className="font-bold text-slate-900">{rejectFeeModal.record.student_name}</div>
              <div className="text-slate-600">
                {rejectFeeModal.record.month} {rejectFeeModal.record.year} • PKR{" "}
                {(rejectFeeModal.record.amount || 0).toLocaleString()}
              </div>
              {rejectFeeModal.record.submitted_reference && (
                <div className="font-mono text-[11px] text-slate-700">
                  Submitted Ref: {rejectFeeModal.record.submitted_reference}
                </div>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Reason / Note for Parent (Optional)
              </label>
              <textarea
                rows={3}
                placeholder="e.g. Transaction ID not found in school JazzCash statement. Please verify and re-submit."
                value={rejectFeeModal.reason}
                onChange={(e) => setRejectFeeModal({ ...rejectFeeModal, reason: e.target.value })}
                className="w-full px-3.5 py-2 text-xs rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-rose-500 resize-none"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setRejectFeeModal(null)}
                className="px-4 py-2.5 min-h-[44px] rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmRejectVerification}
                className="px-5 py-2.5 min-h-[44px] rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold shadow-2xs cursor-pointer"
              >
                Confirm Rejection
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL: PRINTABLE FEE RECEIPT / CHALLAN */}
      {/* ========================================================================= */}
      {receiptModalRecord && (
        <FeeReceiptModal
          record={receiptModalRecord}
          school={schoolData}
          onClose={() => setReceiptModalRecord(null)}
          isRtl={isRtl}
        />
      )}

      {/* MODAL: ADD CLASS */}
      {showClassModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4 overscroll-contain">
          <div className="w-full max-w-md max-h-[90vh] overflow-y-auto overscroll-contain m-2 p-5 sm:p-6 bg-white rounded-2xl border border-slate-200 shadow-xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="font-bold text-slate-900 text-base">
                {isRtl ? "نئی کلاس / سیکشن شامل کریں" : "Add New Class / Section"}
              </h3>
              <button
                type="button"
                onClick={() => {
                  setAddClassError(null);
                  setShowClassModal(false);
                }}
                className="w-9 h-9 flex items-center justify-center rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 text-base font-semibold cursor-pointer"
              >
                ✕
              </button>
            </div>
            {addClassError && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-rose-600 flex-shrink-0" />
                <span>{addClassError}</span>
              </div>
            )}
            <form onSubmit={handleAddClass} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {isRtl ? "کلاس / گریڈ کا نام *" : "Class / Grade Name *"}
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Grade 9 (Computer Science)"
                  value={newClassName}
                  onChange={(e) => {
                    setNewClassName(e.target.value);
                    if (addClassError) setAddClassError(null);
                  }}
                  className="w-full px-3.5 py-2.5 min-h-[44px] rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#064E3B]/20"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {isRtl ? "سیکشن *" : "Section *"}
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. A, B, Green"
                  value={newClassSection}
                  onChange={(e) => {
                    setNewClassSection(e.target.value);
                    if (addClassError) setAddClassError(null);
                  }}
                  className="w-full px-3.5 py-2.5 min-h-[44px] rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#064E3B]/20"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {isRtl ? "کلاس ٹیچر" : "In-Charge Teacher"}
                </label>
                <input
                  type="text"
                  list="active-teachers-list"
                  placeholder="e.g. Sir Kamran"
                  value={newClassTeacher}
                  onChange={(e) => setNewClassTeacher(e.target.value)}
                  className="w-full px-3.5 py-2.5 min-h-[44px] rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#064E3B]/20"
                />
                <datalist id="active-teachers-list">
                  {staffList
                    .filter((s) => s.role === "TEACHER" && (s.status || "ACTIVE") === "ACTIVE")
                    .map((tItem) => (
                      <option key={tItem.id} value={tItem.name} />
                    ))}
                </datalist>
              </div>
              <div className="sticky bottom-0 bg-white flex justify-end gap-2 pt-2 border-t border-slate-100 z-10">
                <button
                  type="button"
                  onClick={() => {
                    setAddClassError(null);
                    setShowClassModal(false);
                  }}
                  className="px-4 py-2.5 min-h-[44px] rounded-xl border border-slate-200 bg-white text-slate-700 text-xs font-semibold hover:bg-slate-50 shadow-2xs cursor-pointer"
                >
                  {isRtl ? "منسوخ" : "Cancel"}
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 min-h-[44px] rounded-xl bg-[#064E3B] hover:bg-[#053D2E] text-white text-xs font-bold shadow-2xs cursor-pointer"
                >
                  {isRtl ? "کلاس محفوظ کریں" : "Save Class"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: COMPLETE CLASS PROFILE & ROSTER MANAGEMENT */}
      {selectedClassProfile && (() => {
        const otherTargetClasses = classesList.filter((c) => c.id !== selectedClassProfile.id);
        const allPageIdsSelected =
          paginatedClassRoster.length > 0 &&
          paginatedClassRoster.every((st) => selectedRosterIds.includes(st.id));

        return (
          <div className="fixed inset-0 z-50 bg-slate-900/55 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4 overscroll-contain">
            <div className="w-full max-w-4xl max-h-[92vh] flex flex-col bg-[#F8FAFC] rounded-2xl border border-slate-200 shadow-2xl overflow-hidden animate-scaleUp">
              {/* Header Summary */}
              <div className="bg-white border-b border-slate-200 p-4 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="flex items-start gap-3.5 min-w-0">
                  <div className="w-12 h-12 rounded-2xl bg-[#064E3B] text-white font-extrabold text-base flex items-center justify-center flex-shrink-0 shadow-xs">
                    {selectedClassProfile.name.charAt(0)}
                  </div>
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-extrabold text-slate-900 text-lg sm:text-xl truncate">
                        {selectedClassProfile.name}
                      </h3>
                      <span className="px-2.5 py-0.5 rounded-full bg-slate-100 border border-slate-200 text-slate-800 text-xs font-bold">
                        {isRtl ? `سیکشن ${selectedClassProfile.section}` : `Section ${selectedClassProfile.section}`}
                      </span>
                      <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-[#064E3B] text-xs font-bold">
                        {classProfileAllStudents.length} {isRtl ? "طلبہ" : classProfileAllStudents.length === 1 ? "Student" : "Students"}
                      </span>
                    </div>

                    <div className="text-xs text-slate-500 flex flex-wrap items-center gap-1.5">
                      <span>{isRtl ? "کلاس ٹیچر:" : "In-Charge Teacher:"}</span>
                      {selectedClassProfile.class_teacher_name &&
                      selectedClassProfile.class_teacher_name !== "Unassigned" ? (
                        <button
                          type="button"
                          onClick={() => openStaffProfile(undefined, selectedClassProfile.class_teacher_name)}
                          className="font-bold text-[#064E3B] hover:underline cursor-pointer"
                        >
                          {selectedClassProfile.class_teacher_name}
                        </button>
                      ) : (
                        <span className="font-semibold text-slate-400">
                          {isRtl ? "غیر مختص" : "Unassigned"}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Header Quick Actions */}
                <div className="flex flex-wrap items-center gap-2 flex-shrink-0">
                  <button
                    type="button"
                    onClick={() => openEditClassModal(selectedClassProfile)}
                    className="px-3.5 py-2 min-h-[44px] rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>{isRtl ? "ترمیم" : "Edit Class"}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setStudentFormData((prev) => ({ ...prev, class_id: selectedClassProfile.id }));
                      setShowStudentModal(true);
                    }}
                    className="px-3.5 py-2 min-h-[44px] rounded-xl bg-[#064E3B] hover:bg-[#053D2E] text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-2xs"
                  >
                    <UserPlus className="w-3.5 h-3.5 text-emerald-300" />
                    <span>{isRtl ? "+ نیا طالب علم" : "+ Admit Student"}</span>
                  </button>
                  {classProfileAllStudents.length > 0 && otherTargetClasses.length > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedRosterIds((prev) =>
                          prev.length === classProfileAllStudents.length
                            ? []
                            : classProfileAllStudents.map((s) => s.id)
                        );
                      }}
                      className="px-3.5 py-2 min-h-[44px] rounded-xl border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-[#064E3B] text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                    >
                      <ArrowRightLeft className="w-3.5 h-3.5" />
                      <span>
                        {selectedRosterIds.length === classProfileAllStudents.length
                          ? isRtl
                            ? "انتخاب ختم کریں"
                            : "Deselect All"
                          : isRtl
                          ? "تمام منتخب / منتقل کریں"
                          : "Bulk Transfer"}
                      </span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setSelectedClassProfileId(null)}
                    className="w-11 h-11 min-h-[44px] min-w-[44px] rounded-xl border border-slate-200 bg-white hover:bg-slate-100 text-slate-500 flex items-center justify-center text-base font-bold cursor-pointer"
                    aria-label="Close Class Profile"
                  >
                    ✕
                  </button>
                </div>
              </div>

              {/* Scrollable Body */}
              <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4">
                {/* Roster Search & Status Filter Bar */}
                <div className="bg-white p-3 sm:p-3.5 rounded-2xl border border-slate-200/80 shadow-2xs flex flex-col lg:flex-row lg:items-center justify-between gap-2.5">
                  <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 flex-1">
                    <div className="relative flex-1 max-w-md">
                      <Search className="w-4 h-4 text-slate-400 absolute left-3 rtl:left-auto rtl:right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        type="text"
                        value={classRosterSearchQuery}
                        onChange={(e) => setClassRosterSearchQuery(e.target.value)}
                        placeholder={
                          isRtl
                            ? "نام، رول نمبر، آئی ڈی یا والدین کا نمبر تلاش کریں..."
                            : "Search roster by name, roll #, ID, or parent phone..."
                        }
                        className="w-full ps-9 pe-9 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-[#064E3B]/20 min-h-[44px]"
                      />
                      {classRosterSearchQuery && (
                        <button
                          type="button"
                          onClick={() => setClassRosterSearchQuery("")}
                          className="absolute right-2 rtl:right-auto rtl:left-2 top-1/2 -translate-y-1/2 w-8 h-8 flex items-center justify-center text-xs text-slate-400 hover:text-slate-700 font-bold cursor-pointer"
                        >
                          ✕
                        </button>
                      )}
                    </div>

                    {/* Compact Status Filter */}
                    <select
                      value={classRosterStatusFilter}
                      onChange={(e) => setClassRosterStatusFilter(e.target.value as "ALL" | AccountStatus)}
                      aria-label={isRtl ? "طالب علم اسٹیٹس فلٹر" : "Filter roster by student status"}
                      className="px-3.5 py-2 min-h-[44px] rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#064E3B]/20 cursor-pointer sm:w-44"
                    >
                      <option value="ALL">
                        {isRtl ? `تمام اسٹیٹس (${classProfileAllStudents.length})` : `All Statuses (${classProfileAllStudents.length})`}
                      </option>
                      <option value="ACTIVE">
                        {isRtl ? "فعال (Active)" : "Active"}
                      </option>
                      <option value="INACTIVE">
                        {isRtl ? "غیر فعال (Inactive)" : "Inactive"}
                      </option>
                      <option value="SUSPENDED">
                        {isRtl ? "معطل (Suspended)" : "Suspended"}
                      </option>
                    </select>
                  </div>

                  <div className="flex items-center justify-between sm:justify-end gap-3 text-xs font-semibold text-slate-500">
                    {paginatedClassRoster.length > 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          if (allPageIdsSelected) {
                            const pageIds = new Set(paginatedClassRoster.map((s) => s.id));
                            setSelectedRosterIds((prev) => prev.filter((id) => !pageIds.has(id)));
                          } else {
                            setSelectedRosterIds((prev) =>
                              Array.from(new Set([...prev, ...paginatedClassRoster.map((s) => s.id)]))
                            );
                          }
                        }}
                        className="px-3 py-2 min-h-[44px] rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                      >
                        {allPageIdsSelected ? (
                          <CheckSquare className="w-4 h-4 text-[#064E3B]" />
                        ) : (
                          <Square className="w-4 h-4 text-slate-400" />
                        )}
                        <span>{isRtl ? "اس صفحہ کو منتخب کریں" : "Select Page"}</span>
                      </button>
                    )}
                    <span>
                      {filteredClassRoster.length} {isRtl ? "از" : "of"} {classProfileAllStudents.length}
                    </span>
                  </div>
                </div>

                {/* Bulk Action Bar: Transfer Selected + Set Status */}
                {selectedRosterIds.length > 0 && (
                  <div className="p-3.5 sm:p-4 rounded-2xl bg-emerald-50 border border-emerald-200 flex flex-col xl:flex-row xl:items-center justify-between gap-3">
                    <div className="text-xs font-bold text-[#064E3B] flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-[#064E3B] flex-shrink-0" />
                      <span>
                        {isRtl
                          ? `${selectedRosterIds.length} طلبہ منتخب`
                          : `${selectedRosterIds.length} student(s) selected`}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {/* Bulk Set Status Control */}
                      <div className="flex items-center gap-1.5 bg-white/80 p-1 rounded-xl border border-emerald-200">
                        <select
                          value={rosterBulkStatusTarget}
                          onChange={(e) => setRosterBulkStatusTarget(e.target.value as AccountStatus)}
                          aria-label={isRtl ? "اجتماعی اسٹیٹس منتخب کریں" : "Select status for selected students"}
                          className="px-2.5 py-2 min-h-[44px] rounded-lg border border-slate-200 bg-white text-xs font-bold text-slate-800 cursor-pointer"
                        >
                          <option value="ACTIVE">{isRtl ? "فعال (Active)" : "Active"}</option>
                          <option value="INACTIVE">{isRtl ? "غیر فعال (Inactive)" : "Inactive"}</option>
                          <option value="SUSPENDED">{isRtl ? "معطل (Suspended)" : "Suspended"}</option>
                        </select>
                        <button
                          type="button"
                          onClick={() => handleRosterBulkStatusUpdate(rosterBulkStatusTarget)}
                          className="px-3.5 py-2 min-h-[44px] rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold cursor-pointer whitespace-nowrap"
                        >
                          {isRtl ? "اسٹیٹس سیٹ کریں" : "Set Status"}
                        </button>
                      </div>

                      {/* Bulk Transfer Selected Control */}
                      {otherTargetClasses.length > 0 && (
                        <div className="flex items-center gap-1.5 bg-white/80 p-1 rounded-xl border border-emerald-200">
                          <select
                            value={rosterBulkTargetClassId}
                            onChange={(e) => setRosterBulkTargetClassId(e.target.value)}
                            aria-label={isRtl ? "منتقلی کی کلاس منتخب کریں" : "Destination class for transfer"}
                            className="px-2.5 py-2 min-h-[44px] rounded-lg border border-slate-200 bg-white text-xs font-bold text-slate-800 cursor-pointer"
                          >
                            {otherTargetClasses.map((cls) => (
                              <option key={cls.id} value={cls.id}>
                                {cls.name} ({cls.section})
                              </option>
                            ))}
                          </select>
                          <button
                            type="button"
                            onClick={handleRosterBulkTransfer}
                            disabled={!rosterBulkTargetClassId}
                            className="px-3.5 py-2 min-h-[44px] rounded-lg bg-[#064E3B] hover:bg-[#053D2E] text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                          >
                            <ArrowRightLeft className="w-3.5 h-3.5" />
                            <span>{isRtl ? "منتقل کریں" : "Transfer Selected"}</span>
                          </button>
                        </div>
                      )}

                      <button
                        type="button"
                        onClick={() => setSelectedRosterIds([])}
                        className="px-3 py-2 min-h-[44px] rounded-xl bg-white border border-slate-200 text-slate-600 text-xs font-semibold hover:bg-slate-50 cursor-pointer"
                      >
                        {isRtl ? "صاف کریں" : "Clear"}
                      </button>
                    </div>
                  </div>
                )}

                {/* Enrolled Students Roster List (10 per page) */}
                {classProfileAllStudents.length === 0 ? (
                  <div className="p-10 rounded-2xl bg-white border border-slate-200 text-center space-y-3">
                    <Users className="w-9 h-9 text-slate-300 mx-auto" />
                    <div className="text-sm font-bold text-slate-700">
                      {isRtl ? "اس کلاس میں ابھی کوئی طالب علم نہیں" : "No Enrolled Students in This Class"}
                    </div>
                    <p className="text-xs text-slate-500 max-w-sm mx-auto">
                      {isRtl
                        ? "طالب علم داخل کرنے کے لیے اوپر داخلہ بٹن دبائیں، یا اس خالی کلاس کو حذف کریں۔"
                        : "Admit a new student to this class or transfer students here from another section."}
                    </p>
                  </div>
                ) : filteredClassRoster.length === 0 ? (
                  <div className="p-8 rounded-2xl bg-white border border-slate-200 text-center space-y-2.5">
                    <div className="text-xs font-bold text-slate-700">
                      {isRtl ? "تلاش یا اسٹیٹس فلٹر سے کوئی طالب علم نہیں ملا" : "No students match your search or status filter"}
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setClassRosterSearchQuery("");
                        setClassRosterStatusFilter("ALL");
                      }}
                      className="px-4 py-2 min-h-[44px] rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-semibold text-slate-700 cursor-pointer"
                    >
                      {isRtl ? "فلٹرز صاف کریں" : "Reset Filters"}
                    </button>
                  </div>
                ) : (
                  <div className="bg-white rounded-2xl border border-slate-200 divide-y divide-slate-100 overflow-hidden shadow-2xs">
                    {paginatedClassRoster.map((st) => {
                      const isChecked = selectedRosterIds.includes(st.id);
                      const studentStatus: AccountStatus = (st.status as AccountStatus) || "ACTIVE";
                      return (
                        <div
                          key={st.id}
                          className={`p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-colors ${
                            isChecked ? "bg-emerald-50/50" : "hover:bg-slate-50/60"
                          }`}
                        >
                          {/* Selection + Roll # + Name + Status Badge + Parent Contact */}
                          <div className="flex items-center gap-3 min-w-0 flex-1">
                            <button
                              type="button"
                              onClick={() =>
                                setSelectedRosterIds((prev) =>
                                  prev.includes(st.id)
                                    ? prev.filter((id) => id !== st.id)
                                    : [...prev, st.id]
                                )
                              }
                              className="w-10 h-11 min-h-[44px] flex items-center justify-center text-slate-500 hover:text-[#064E3B] cursor-pointer flex-shrink-0"
                              aria-label={`Select ${st.name}`}
                            >
                              {isChecked ? (
                                <CheckSquare className="w-4 h-4 text-[#064E3B]" />
                              ) : (
                                <Square className="w-4 h-4 text-slate-400" />
                              )}
                            </button>

                            <div className="w-9 h-9 rounded-xl bg-slate-100 border border-slate-200 flex items-center justify-center font-extrabold text-xs text-slate-700 flex-shrink-0">
                              #{st.roll_no}
                            </div>

                            <div className="min-w-0 flex-1 space-y-0.5">
                              <div className="flex flex-wrap items-center gap-2">
                                <button
                                  type="button"
                                  onClick={() => setSelectedStudentForProfile(st)}
                                  className="font-bold text-slate-900 hover:text-[#064E3B] hover:underline text-sm truncate text-start cursor-pointer"
                                >
                                  {st.name}
                                </button>
                                {renderRosterStudentStatusBadge(studentStatus)}
                              </div>
                              <div className="text-[11px] text-slate-500 flex flex-wrap items-center gap-x-2 gap-y-0.5">
                                <span className="font-mono">{st.student_id}</span>
                                <span>•</span>
                                <span>
                                  {st.parent_whatsapp ? `Parent: ${st.parent_whatsapp}` : "No parent contact"}
                                </span>
                                {studentStatus !== "ACTIVE" && st.status_note && (
                                  <>
                                    <span>•</span>
                                    <span className="text-slate-600 italic truncate max-w-xs">
                                      {st.status_note}
                                    </span>
                                  </>
                                )}
                              </div>
                            </div>
                          </div>

                          {/* Per-Student Actions: Edit, Transfer Class, Delete */}
                          <div className="flex items-center justify-end gap-1.5 flex-shrink-0">
                            <button
                              type="button"
                              onClick={() => openEditStudentModal(st)}
                              className="px-3 py-2 min-h-[44px] rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                              title={isRtl ? "طالب علم میں ترمیم کریں" : "Edit Student"}
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                              <span>{isRtl ? "ترمیم" : "Edit"}</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => openTransferStudentModal(st)}
                              disabled={otherTargetClasses.length === 0}
                              className={`px-3 py-2 min-h-[44px] rounded-xl border text-xs font-semibold flex items-center gap-1.5 transition-colors ${
                                otherTargetClasses.length === 0
                                  ? "border-slate-200 bg-slate-50 text-slate-400 cursor-not-allowed"
                                  : "border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-[#064E3B] cursor-pointer"
                              }`}
                              title={isRtl ? "دوسری کلاس میں منتقل کریں" : "Transfer Class / Section"}
                            >
                              <ArrowRightLeft className="w-3.5 h-3.5" />
                              <span>{isRtl ? "منتقل" : "Transfer"}</span>
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setConfirmDeleteModal({
                                  type: "STUDENT",
                                  id: st.id,
                                  title: isRtl
                                    ? `کیا ${st.name} کو حذف کریں؟`
                                    : `Delete Student "${st.name}"?`,
                                  description: isRtl
                                    ? `یہ ریکارڈ اور اس کا پورٹل لاگ ان مستقل طور پر حذف ہو جائے گا۔`
                                    : `This permanently removes ${st.name} (Roll #${st.roll_no}) from ${selectedClassProfile.name} (${selectedClassProfile.section}) and revokes parent portal access.`,
                                })
                              }
                              className="min-h-[44px] min-w-[44px] rounded-xl border border-rose-200 bg-white hover:bg-rose-50 text-rose-600 flex items-center justify-center cursor-pointer"
                              title={isRtl ? "طالب علم حذف کریں" : "Delete Student"}
                              aria-label={`Delete ${st.name}`}
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                <PaginationControls
                  currentPage={classRosterPage}
                  totalItems={filteredClassRoster.length}
                  pageSize={PAGE_SIZE}
                  onPageChange={setClassRosterPage}
                  isRtl={isRtl}
                />
              </div>
            </div>
          </div>
        );
      })()}

      {/* MODAL: EDIT CLASS */}
      {editingClassModal && (
        <div className="fixed inset-0 z-[60] bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4 overscroll-contain">
          <div className="w-full max-w-md max-h-[90vh] overflow-y-auto overscroll-contain m-2 p-5 sm:p-6 bg-white rounded-2xl border border-slate-200 shadow-xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="font-bold text-slate-900 text-base">
                {isRtl ? "کلاس کی تفصیلات میں ترمیم کریں" : "Edit Class / Section"}
              </h3>
              <button
                type="button"
                onClick={() => {
                  setEditClassError(null);
                  setEditingClassModal(null);
                }}
                className="w-9 h-9 flex items-center justify-center rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 text-base font-semibold cursor-pointer"
              >
                ✕
              </button>
            </div>
            {editClassError && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-rose-600 flex-shrink-0" />
                <span>{editClassError}</span>
              </div>
            )}
            <form onSubmit={handleSaveEditClass} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {isRtl ? "کلاس کا نام *" : "Class / Grade Name *"}
                </label>
                <input
                  type="text"
                  required
                  value={editingClassModal.name}
                  onChange={(e) => {
                    setEditingClassModal({ ...editingClassModal, name: e.target.value });
                    if (editClassError) setEditClassError(null);
                  }}
                  className="w-full px-3.5 py-2.5 min-h-[44px] rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#064E3B]/20"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {isRtl ? "سیکشن *" : "Section *"}
                </label>
                <input
                  type="text"
                  required
                  value={editingClassModal.section}
                  onChange={(e) => {
                    setEditingClassModal({ ...editingClassModal, section: e.target.value });
                    if (editClassError) setEditClassError(null);
                  }}
                  className="w-full px-3.5 py-2.5 min-h-[44px] rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#064E3B]/20"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {isRtl ? "کلاس ٹیچر" : "In-Charge Teacher"}
                </label>
                <input
                  type="text"
                  list="active-teachers-edit-list"
                  placeholder={isRtl ? "مثلاً سر کامران" : "e.g. Sir Kamran (or leave blank for Unassigned)"}
                  value={editingClassModal.class_teacher_name}
                  onChange={(e) =>
                    setEditingClassModal({ ...editingClassModal, class_teacher_name: e.target.value })
                  }
                  className="w-full px-3.5 py-2.5 min-h-[44px] rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#064E3B]/20"
                />
                <datalist id="active-teachers-edit-list">
                  {staffList
                    .filter((s) => s.role === "TEACHER" && (s.status || "ACTIVE") === "ACTIVE")
                    .map((tItem) => (
                      <option key={tItem.id} value={tItem.name} />
                    ))}
                </datalist>
              </div>
              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => {
                    setEditClassError(null);
                    setEditingClassModal(null);
                  }}
                  className="px-4 py-2.5 min-h-[44px] rounded-xl border border-slate-200 bg-white text-slate-700 text-xs font-semibold hover:bg-slate-50 cursor-pointer"
                >
                  {isRtl ? "منسوخ" : "Cancel"}
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 min-h-[44px] rounded-xl bg-[#064E3B] hover:bg-[#053D2E] text-white text-xs font-bold shadow-2xs cursor-pointer"
                >
                  {isRtl ? "تبدیلیاں محفوظ کریں" : "Save Changes"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: BLOCKED DELETE GUARD FOR NON-EMPTY CLASS */}
      {blockedDeleteClassModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/55 backdrop-blur-xs flex items-center justify-center p-4 overscroll-contain">
          <div className="w-full max-w-md max-h-[90vh] overflow-y-auto overscroll-contain p-6 bg-white rounded-2xl border border-slate-200 shadow-2xl space-y-4">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-amber-50 border border-amber-200 text-amber-600 flex items-center justify-center flex-shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div className="space-y-1">
                <h3 className="font-bold text-slate-900 text-base">
                  {isRtl
                    ? "طلبہ کی موجودگی میں کلاس حذف نہیں ہو سکتی"
                    : "Cannot Delete Class with Enrolled Students"}
                </h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  {isRtl
                    ? `${blockedDeleteClassModal.classItem.name} (سیکشن ${blockedDeleteClassModal.classItem.section}) میں اس وقت ${blockedDeleteClassModal.enrolledCount} طلبہ رجسٹرڈ ہیں۔ کلاس حذف کرنے سے پہلے ان طلبہ کو دوسری کلاس میں منتقل کریں یا حذف کریں۔`
                    : `${blockedDeleteClassModal.classItem.name} (Section ${blockedDeleteClassModal.classItem.section}) still has ${blockedDeleteClassModal.enrolledCount} enrolled student(s). Transfer or remove all enrolled students first so no student records are orphaned.`}
                </p>
              </div>
            </div>
            <div className="flex flex-wrap justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setBlockedDeleteClassModal(null)}
                className="px-4 py-2.5 min-h-[44px] rounded-xl border border-slate-200 bg-white text-slate-700 text-xs font-semibold hover:bg-slate-50 cursor-pointer"
              >
                {isRtl ? "بند کریں" : "Close"}
              </button>
              <button
                type="button"
                onClick={() => {
                  const target = blockedDeleteClassModal.classItem;
                  setBlockedDeleteClassModal(null);
                  openClassProfile(target);
                }}
                className="px-4 py-2.5 min-h-[44px] rounded-xl bg-[#064E3B] hover:bg-[#053D2E] text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <ArrowRightLeft className="w-3.5 h-3.5" />
                <span>{isRtl ? "روسٹر کھولیں اور طلبہ منتقل کریں" : "Open Roster & Transfer Students"}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: EDIT STUDENT DETAILS */}
      {editingStudentModal && (
        <div className="fixed inset-0 z-[60] bg-slate-900/55 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4 overscroll-contain">
          <div className="w-full max-w-md max-h-[90vh] overflow-y-auto overscroll-contain p-5 sm:p-6 bg-white rounded-2xl border border-slate-200 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="font-bold text-slate-900 text-base">
                {isRtl ? "طالب علم کی معلومات میں ترمیم کریں" : "Edit Student Details"}
              </h3>
              <button
                type="button"
                onClick={() => setEditingStudentModal(null)}
                className="w-11 h-11 min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl text-slate-400 hover:text-slate-600 hover:bg-slate-100 text-base font-semibold cursor-pointer"
                aria-label="Close"
              >
                ✕
              </button>
            </div>
            {editStudentError && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold">
                {editStudentError}
              </div>
            )}
            <form onSubmit={handleSaveEditStudent} className="space-y-3.5 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  {isRtl ? "طالب علم کا نام *" : "Student Full Name *"}
                </label>
                <input
                  type="text"
                  required
                  value={editingStudentModal.name}
                  onChange={(e) =>
                    setEditingStudentModal({ ...editingStudentModal, name: e.target.value })
                  }
                  className="w-full px-3.5 py-2.5 min-h-[44px] rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#064E3B]/20"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    {isRtl ? "رول نمبر *" : "Roll Number *"}
                  </label>
                  <input
                    type="text"
                    required
                    value={editingStudentModal.roll_no}
                    onChange={(e) =>
                      setEditingStudentModal({ ...editingStudentModal, roll_no: e.target.value })
                    }
                    className="w-full px-3.5 py-2.5 min-h-[44px] rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#064E3B]/20"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    {isRtl ? "ماہانہ فیس (PKR)" : "Monthly Fee (PKR)"}
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={editingStudentModal.monthly_fee}
                    onChange={(e) =>
                      setEditingStudentModal({
                        ...editingStudentModal,
                        monthly_fee: Number(e.target.value),
                      })
                    }
                    className="w-full px-3.5 py-2.5 min-h-[44px] rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#064E3B]/20"
                  />
                </div>
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  {isRtl ? "والدین کا واٹس ایپ نمبر" : "Parent WhatsApp / Phone"}
                </label>
                <input
                  type="text"
                  value={editingStudentModal.parent_whatsapp}
                  onChange={(e) =>
                    setEditingStudentModal({
                      ...editingStudentModal,
                      parent_whatsapp: e.target.value,
                    })
                  }
                  placeholder="e.g. 0300-1234567"
                  className="w-full px-3.5 py-2.5 min-h-[44px] rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#064E3B]/20"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  {isRtl ? "طالب علم کی حیثیت *" : "Student Status *"}
                </label>
                <select
                  value={editingStudentModal.status}
                  onChange={(e) =>
                    setEditingStudentModal({
                      ...editingStudentModal,
                      status: e.target.value as AccountStatus,
                    })
                  }
                  className="w-full px-3.5 py-2.5 min-h-[44px] rounded-xl border border-slate-300 bg-white font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#064E3B]/20 cursor-pointer"
                >
                  <option value="ACTIVE">{isRtl ? "فعال (Active)" : "Active"}</option>
                  <option value="INACTIVE">{isRtl ? "غیر فعال (Inactive)" : "Inactive"}</option>
                  <option value="SUSPENDED">{isRtl ? "معطل (Suspended)" : "Suspended"}</option>
                </select>
              </div>

              {(editingStudentModal.status === "INACTIVE" ||
                editingStudentModal.status === "SUSPENDED") && (
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    {isRtl ? "وجہ / نوٹ (اختیاری)" : "Status Reason / Note (Optional)"}
                  </label>
                  <input
                    type="text"
                    value={editingStudentModal.status_note}
                    onChange={(e) =>
                      setEditingStudentModal({
                        ...editingStudentModal,
                        status_note: e.target.value,
                      })
                    }
                    placeholder={
                      isRtl
                        ? "مثلاً فیس التوا، والدین کی درخواست، یا ضابطہ کی کارروائی..."
                        : "e.g. Fee overdue, parent leave notice, or disciplinary review..."
                    }
                    className="w-full px-3.5 py-2.5 min-h-[44px] rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#064E3B]/20"
                  />
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setEditingStudentModal(null)}
                  className="px-4 py-2.5 min-h-[44px] rounded-xl border border-slate-200 bg-white text-slate-700 text-xs font-semibold hover:bg-slate-50 cursor-pointer"
                >
                  {isRtl ? "منسوخ" : "Cancel"}
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 min-h-[44px] rounded-xl bg-[#064E3B] hover:bg-[#053D2E] text-white text-xs font-bold cursor-pointer"
                >
                  {isRtl ? "محفوظ کریں" : "Save Student"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: TRANSFER SINGLE STUDENT TO ANOTHER CLASS / SECTION */}
      {transferStudentModal && (
        <div className="fixed inset-0 z-[60] bg-slate-900/55 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4 overscroll-contain">
          <div className="w-full max-w-md max-h-[90vh] overflow-y-auto overscroll-contain p-5 sm:p-6 bg-white rounded-2xl border border-slate-200 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="font-bold text-slate-900 text-base">
                  {isRtl ? "طالب علم کو دوسری کلاس میں منتقل کریں" : "Transfer Class / Section"}
                </h3>
                <p className="text-xs text-slate-500">
                  {transferStudentModal.student.name} ({transferStudentModal.student.class_name} • Section{" "}
                  {transferStudentModal.student.section})
                </p>
              </div>
              <button
                type="button"
                onClick={() => setTransferStudentModal(null)}
                className="w-11 h-11 min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl text-slate-400 hover:text-slate-600 hover:bg-slate-100 text-base font-semibold cursor-pointer"
                aria-label="Close"
              >
                ✕
              </button>
            </div>
            {transferStudentError && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold">
                {transferStudentError}
              </div>
            )}
            <form onSubmit={handleConfirmSingleStudentTransfer} className="space-y-4 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  {isRtl ? "نئی کلاس / سیکشن منتخب کریں *" : "Destination Class / Section *"}
                </label>
                <select
                  required
                  value={transferStudentModal.targetClassId}
                  onChange={(e) =>
                    setTransferStudentModal({ ...transferStudentModal, targetClassId: e.target.value })
                  }
                  className="w-full px-3.5 py-2.5 min-h-[44px] rounded-xl border border-slate-300 bg-white font-semibold text-slate-900 cursor-pointer"
                >
                  {classesList
                    .filter((c) => c.id !== transferStudentModal.student.class_id)
                    .map((cls) => (
                      <option key={cls.id} value={cls.id}>
                        {cls.name} (Section {cls.section})
                      </option>
                    ))}
                </select>
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  {isRtl ? "نیا رول نمبر (اختیاری)" : "Roll Number in New Class"}
                </label>
                <input
                  type="text"
                  value={transferStudentModal.newRollNo}
                  onChange={(e) =>
                    setTransferStudentModal({ ...transferStudentModal, newRollNo: e.target.value })
                  }
                  className="w-full px-3.5 py-2.5 min-h-[44px] rounded-xl border border-slate-300 text-sm"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setTransferStudentModal(null)}
                  className="px-4 py-2.5 min-h-[44px] rounded-xl border border-slate-200 bg-white text-slate-700 text-xs font-semibold hover:bg-slate-50 cursor-pointer"
                >
                  {isRtl ? "منسوخ" : "Cancel"}
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 min-h-[44px] rounded-xl bg-[#064E3B] hover:bg-[#053D2E] text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  <ArrowRightLeft className="w-3.5 h-3.5" />
                  <span>{isRtl ? "منتقل کریں" : "Confirm Transfer"}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: ADD STAFF */}
      {showStaffModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4 overscroll-contain">
          <div className="w-full max-w-md max-h-[90vh] overflow-y-auto overscroll-contain m-2 p-5 sm:p-6 bg-white rounded-2xl border border-slate-200 shadow-xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="font-bold text-slate-900 text-base">Add Teacher / Accountant</h3>
              <button
                type="button"
                onClick={() => {
                  setStaffFormError(null);
                  setShowStaffModal(false);
                }}
                className="w-11 h-11 min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl text-slate-400 hover:text-slate-600 hover:bg-slate-100 text-base font-semibold cursor-pointer"
                aria-label="Close"
              >
                ✕
              </button>
            </div>
            {staffFormError && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold">
                {staffFormError}
              </div>
            )}
            <form
              onSubmit={(e) => {
                if (handleAddStaff(e)) {
                  setShowStaffModal(false);
                }
              }}
              className="space-y-4"
            >
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Full Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Sir Bilal"
                  value={staffFormData.name}
                  onChange={(e) => setStaffFormData({ ...staffFormData, name: e.target.value })}
                  className="w-full px-3.5 py-2.5 min-h-[44px] rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Role *</label>
                <select
                  value={staffFormData.role}
                  onChange={(e) => setStaffFormData({ ...staffFormData, role: e.target.value as any })}
                  className="w-full px-3.5 py-2.5 min-h-[44px] rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 bg-white"
                >
                  <option value="TEACHER">Teacher (Attendance & Homework)</option>
                  <option value="ACCOUNTANT">Accountant (Strict Fee Management)</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Phone / WhatsApp *</label>
                <input
                  type="tel"
                  required
                  placeholder="0300-1234567"
                  value={staffFormData.phone}
                  onChange={(e) => setStaffFormData({ ...staffFormData, phone: e.target.value })}
                  className="w-full px-3.5 py-2.5 min-h-[44px] rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>
              <div className="sticky bottom-0 bg-white flex justify-end gap-2 pt-2 border-t border-slate-100 z-10">
                <button
                  type="button"
                  onClick={() => setShowStaffModal(false)}
                  className="px-4 py-2.5 min-h-[44px] rounded-xl border border-slate-200 bg-white text-slate-700 text-xs font-semibold hover:bg-slate-50 shadow-2xs"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 min-h-[44px] rounded-xl bg-[#0B3B2E] hover:bg-[#082C22] text-white text-xs font-bold shadow-2xs cursor-pointer"
                >
                  Generate Credentials
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: BULK STUDENT CLASS PROMOTION */}
      {showPromoteModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overscroll-contain">
          <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto overscroll-contain p-4 sm:p-6 bg-white rounded-2xl border border-slate-200 shadow-2xl space-y-5">
            {/* Header */}
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-indigo-50 border border-indigo-200 text-indigo-700 flex items-center justify-center shadow-2xs flex-shrink-0">
                  <TrendingUp className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-extrabold text-slate-900 text-base">
                    {isRtl ? "طلبہ کی اگلی کلاس میں اجتماعی ترقی (پروموشن)" : "Bulk Student Class Promotion"}
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    {isRtl
                      ? "نئے تعلیمی سیشن کے لیے طلبہ کو اگلی جماعت میں پروموٹ کریں — سابقہ حاضری اور فیس کا ریکارڈ محفوظ رہے گا۔"
                      : "Promote students to next grade for the new academic session. Past attendance & fees remain intact."}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowPromoteModal(false)}
                className="w-11 h-11 min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl text-slate-400 hover:text-slate-600 hover:bg-slate-100 text-base font-semibold cursor-pointer"
                aria-label="Close"
              >
                ✕
              </button>
            </div>

            {promoteError && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold">
                {promoteError}
              </div>
            )}

            {/* Step 1: Select Source & Target Class */}
            <div className="bg-slate-50/70 border border-slate-200 rounded-xl p-3.5 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-600">
                  {isRtl ? "مرحلہ ۱: موجودہ اور اگلی کلاس کا انتخاب" : "Step 1 — Select Source & Target Class"}
                </span>
                {promoteSourceClassId === promoteTargetClassId && promoteSourceClassId && (
                  <span className="text-[10px] font-bold text-rose-600 bg-rose-50 px-2 py-0.5 rounded border border-rose-200">
                    {isRtl ? "دونوں کلاسز مختلف ہونی چاہئیں" : "Source and target must be different"}
                  </span>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-center">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    {isRtl ? "موجودہ کلاس (Source Class) *" : "Current Class (Source) *"}
                  </label>
                  <select
                    value={promoteSourceClassId}
                    onChange={(e) => handleSourceClassChange(e.target.value)}
                    className="w-full px-3 py-2.5 min-h-[44px] text-xs rounded-xl border border-slate-300 bg-white font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  >
                    {classesList.map((c) => {
                      const count = studentsList.filter((s) => s.class_id === c.id).length;
                      return (
                        <option key={c.id} value={c.id}>
                          {c.name} - Section {c.section} ({count} {isRtl ? "طلبہ" : "students"})
                        </option>
                      );
                    })}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    {isRtl ? "اگلی کلاس (Target Class) *" : "Destination Class (Target) *"}
                  </label>
                  <select
                    value={promoteTargetClassId}
                    onChange={(e) => setPromoteTargetClassId(e.target.value)}
                    className="w-full px-3 py-2.5 min-h-[44px] text-xs rounded-xl border border-slate-300 bg-white font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  >
                    <option value="" disabled>
                      {isRtl ? "-- اگلی کلاس منتخب کریں --" : "-- Select Destination Class --"}
                    </option>
                    {classesList.map((c) => (
                      <option key={c.id} value={c.id} disabled={c.id === promoteSourceClassId}>
                        {c.name} - Section {c.section} {c.id === promoteSourceClassId ? "(Current)" : ""}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            {/* Step 2: Student Checklist */}
            {(() => {
              const sourceStudents = studentsList.filter(
                (s) => s.class_id === promoteSourceClassId && (s.status || "ACTIVE") === "ACTIVE"
              );
              const allSelected =
                sourceStudents.length > 0 &&
                selectedStudentIdsForPromotion.length === sourceStudents.length;

              return (
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <span className="text-[11px] font-bold uppercase tracking-wider text-slate-600">
                        {isRtl ? "مرحلہ ۲: پروموٹ ہونے والے طلبہ کی تصدیق" : "Step 2 — Student Checklist"}
                      </span>
                      <div className="text-xs text-slate-500">
                        {selectedStudentIdsForPromotion.length} of {sourceStudents.length} {isRtl ? "طلبہ منتخب شدہ" : "students selected"}
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          allSelected
                            ? handleDeselectAllStudents()
                            : handleSelectAllStudents(sourceStudents.map((s) => s.id))
                        }
                        className="px-2.5 py-1 text-xs font-semibold rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 cursor-pointer shadow-2xs"
                      >
                        {allSelected ? (isRtl ? "تمام غیر منتخب کریں" : "Deselect All") : (isRtl ? "تمام منتخب کریں" : "Select All")}
                      </button>

                      <label className="flex items-center gap-1.5 text-xs text-slate-700 font-semibold cursor-pointer pl-1">
                        <input
                          type="checkbox"
                          checked={updateRollNumbers}
                          onChange={(e) => setUpdateRollNumbers(e.target.checked)}
                          className="rounded text-indigo-600 focus:ring-indigo-500 w-3.5 h-3.5"
                        />
                        <span>{isRtl ? "رول نمبر تبدیل کریں" : "Update Roll Numbers"}</span>
                      </label>
                    </div>
                  </div>

                  {sourceStudents.length === 0 ? (
                    <div className="p-6 text-center text-xs text-slate-400 bg-slate-50 rounded-xl border border-slate-200">
                      {isRtl ? "اس کلاس میں کوئی طالب علم داخل نہیں ہے۔" : "No enrolled students found in this source class."}
                    </div>
                  ) : (
                    <div className="max-h-56 overflow-y-auto space-y-1.5 p-1 border border-slate-200 rounded-xl bg-slate-50/50">
                      {sourceStudents.map((st) => {
                        const isChecked = selectedStudentIdsForPromotion.includes(st.id);
                        return (
                          <div
                            key={st.id}
                            className={`p-2.5 rounded-lg border transition-all flex items-center justify-between gap-3 ${
                              isChecked
                                ? "bg-white border-indigo-200 shadow-2xs"
                                : "bg-slate-100/70 border-slate-200 opacity-60"
                            }`}
                          >
                            <label className="flex items-center gap-2.5 min-w-0 flex-1 cursor-pointer">
                              <input
                                type="checkbox"
                                checked={isChecked}
                                onChange={() => handleToggleSelectStudent(st.id)}
                                className="w-4 h-4 rounded text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                              />
                              <span className="text-[10px] font-bold text-slate-500 bg-slate-100 px-1.5 py-0.5 rounded border border-slate-200 flex-shrink-0">
                                #{st.roll_no}
                              </span>
                              <div className="min-w-0 flex-1">
                                <span className="font-bold text-xs text-slate-900 truncate block">
                                  {st.name}
                                </span>
                                <span className="text-[10px] text-slate-400 truncate block">
                                  ID: {st.student_id} • WhatsApp: {st.parent_whatsapp}
                                </span>
                              </div>
                            </label>

                            {updateRollNumbers && isChecked && (
                              <div className="flex items-center gap-1 flex-shrink-0">
                                <span className="text-[10px] text-slate-400 font-medium">New Roll:</span>
                                <input
                                  type="text"
                                  value={newRollNumbersMap[st.id] ?? st.roll_no}
                                  onChange={(e) =>
                                    setNewRollNumbersMap({
                                      ...newRollNumbersMap,
                                      [st.id]: e.target.value,
                                    })
                                  }
                                  placeholder={st.roll_no}
                                  className="w-16 px-2 py-1 text-xs font-bold text-slate-800 bg-white border border-slate-300 rounded-md focus:outline-none focus:ring-1 focus:ring-indigo-500"
                                />
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })()}

            {/* Step 3: Confirmation Summary Box */}
            <div className="bg-emerald-50/70 border border-emerald-200 rounded-xl p-3 text-xs space-y-1">
              <div className="font-bold text-emerald-950 flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                <span>
                  {isRtl
                    ? `تصدیق: ${selectedStudentIdsForPromotion.length} طلبہ اگلی جماعت میں منتقل ہوں گے`
                    : `Promoting ${selectedStudentIdsForPromotion.length} selected students to target class`}
                </span>
              </div>
              <p className="text-[11px] text-emerald-800 leading-relaxed">
                {isRtl
                  ? "✓ تمام سابقہ حاضری کے ریکارڈ، امتحانی نمبرات اور فیس ادائیگیوں کی رسیدیں مکمل طور پر محفوظ رہیں گی۔"
                  : "✓ All historical attendance logs, past exam marks, and paid/unpaid fee vouchers remain 100% intact and linked to student profiles."}
              </p>
            </div>

            {/* Actions */}
            <div className="sticky bottom-0 bg-white flex items-center justify-end gap-2 pt-2 border-t border-slate-100 z-10">
              <button
                type="button"
                onClick={() => setShowPromoteModal(false)}
                className="px-4 py-2.5 min-h-[44px] rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-semibold text-xs transition-all cursor-pointer shadow-2xs"
              >
                {isRtl ? "منسوخ کریں" : "Cancel"}
              </button>
              <button
                type="button"
                onClick={handleExecutePromotion}
                disabled={
                  isPromoting ||
                  selectedStudentIdsForPromotion.length === 0 ||
                  !promoteTargetClassId ||
                  promoteSourceClassId === promoteTargetClassId
                }
                className="px-5 py-2.5 min-h-[44px] rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed text-white font-bold text-xs shadow-sm flex items-center gap-2 transition-all cursor-pointer"
              >
                <TrendingUp className="w-3.5 h-3.5 text-white" />
                <span>
                  {isPromoting
                    ? (isRtl ? "پروموٹ ہو رہے ہیں..." : "Promoting...")
                    : (isRtl
                      ? `${selectedStudentIdsForPromotion.length} طلبہ کو پروموٹ کریں`
                      : `Promote ${selectedStudentIdsForPromotion.length} Students`)}
                </span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: ADMIT STUDENT */}
      {showStudentModal && (
        <div className="fixed inset-0 z-[60] bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4 overscroll-contain">
          <div className="w-full max-w-md max-h-[90vh] overflow-y-auto overscroll-contain m-2 p-5 sm:p-6 bg-white rounded-2xl border border-slate-200 shadow-xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="font-bold text-slate-900 text-base">Admit Student & Link Parent</h3>
              <button
                type="button"
                onClick={() => {
                  setStudentFormError(null);
                  setShowStudentModal(false);
                }}
                className="w-11 h-11 min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl text-slate-400 hover:text-slate-600 hover:bg-slate-100 text-base font-semibold cursor-pointer"
                aria-label="Close"
              >
                ✕
              </button>
            </div>
            {studentFormError && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold">
                {studentFormError}
              </div>
            )}
            <form
              onSubmit={(e) => {
                if (handleAddStudent(e)) {
                  setShowStudentModal(false);
                }
              }}
              className="space-y-4"
            >
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Student Full Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Ali Ahmed"
                  value={studentFormData.name}
                  onChange={(e) => setStudentFormData({ ...studentFormData, name: e.target.value })}
                  className="w-full px-3.5 py-2.5 min-h-[44px] rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Roll Number *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. 15"
                    value={studentFormData.roll_no}
                    onChange={(e) => setStudentFormData({ ...studentFormData, roll_no: e.target.value })}
                    className="w-full px-3.5 py-2.5 min-h-[44px] rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Select Class *</label>
                  <select
                    value={studentFormData.class_id}
                    onChange={(e) => setStudentFormData({ ...studentFormData, class_id: e.target.value })}
                    className="w-full px-3.5 py-2.5 min-h-[44px] rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 bg-white"
                  >
                    {classesList.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name} ({c.section})
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Parent WhatsApp Number *</label>
                <input
                  type="tel"
                  required
                  placeholder="0300-1234567"
                  value={studentFormData.parent_whatsapp}
                  onChange={(e) => setStudentFormData({ ...studentFormData, parent_whatsapp: e.target.value })}
                  className="w-full px-3.5 py-2.5 min-h-[44px] rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 font-mono"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {t.monthlyFee || "Monthly Tuition Fee (PKR)"} *
                </label>
                <div className="relative">
                  <span className="absolute start-3.5 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400">PKR</span>
                  <input
                    type="number"
                    required
                    min={0}
                    step={100}
                    placeholder="4500"
                    value={studentFormData.monthly_fee}
                    onChange={(e) => setStudentFormData({ ...studentFormData, monthly_fee: Number(e.target.value) || 0 })}
                    className="w-full ps-12 pe-3.5 py-2.5 min-h-[44px] rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 font-bold"
                  />
                </div>
                <p className="text-[11px] text-slate-400 mt-1">
                  Tailored monthly fee. Sibling discounts or scholarships can also be adjusted later in the Fees tab.
                </p>
              </div>
              <div className="sticky bottom-0 bg-white flex justify-end gap-2 pt-2 border-t border-slate-100 z-10">
                <button
                  type="button"
                  onClick={() => setShowStudentModal(false)}
                  className="px-4 py-2.5 min-h-[44px] rounded-xl border border-slate-200 bg-white text-slate-700 text-xs font-semibold hover:bg-slate-50 shadow-2xs"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 min-h-[44px] rounded-xl bg-[#0B3B2E] hover:bg-[#082C22] text-white text-xs font-bold shadow-2xs cursor-pointer"
                >
                  Admit & Generate Pass
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: ASSIGN / EDIT TIMETABLE PERIOD */}
      {showPeriodModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4">
          <div className="w-full max-w-md max-h-[85vh] overflow-y-auto m-2 p-5 sm:p-6 bg-white rounded-2xl border border-slate-200 shadow-xl space-y-4 animate-scaleUp">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="font-bold text-slate-900 text-base">
                  {editingPeriod ? "Edit Timetable Period" : "Assign New Period"}
                </h3>
                <p className="text-xs text-slate-500">
                  {classesList.find((c) => c.id === selectedTimetableClass)?.name} (
                  {classesList.find((c) => c.id === selectedTimetableClass)?.section})
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setShowPeriodModal(false);
                  setEditingPeriod(null);
                  setClashWarning(null);
                }}
                className="w-8 h-8 flex items-center justify-center rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 text-base font-semibold"
              >
                ✕
              </button>
            </div>

            {/* Live Clash Alert Box */}
            {clashWarning && (
              <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-300 text-rose-800 text-xs space-y-1 animate-pulse">
                <div className="flex items-center gap-1.5 font-bold text-rose-900">
                  <AlertTriangle className="w-4 h-4 text-rose-600 flex-shrink-0" />
                  <span>{isRtl ? "ٹائم ٹیبل تصادم / ڈپلیکیٹ پیریڈ" : "Timetable Conflict Detected!"}</span>
                </div>
                <p className="text-[11px] leading-relaxed">{clashWarning}</p>
              </div>
            )}

            <form onSubmit={handleSavePeriod} className="space-y-4 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  {t.dayOfWeek || "Day of Week"} *
                </label>
                <select
                  value={periodFormData.day_of_week}
                  onChange={(e) => {
                    const newDay = e.target.value as DayOfWeek;
                    setPeriodFormData((prev) => ({ ...prev, day_of_week: newDay }));
                    checkLiveClash(
                      periodFormData.teacher_id,
                      newDay,
                      periodFormData.start_time,
                      periodFormData.end_time,
                      periodFormData.period_id,
                      editingPeriod?.id
                    );
                  }}
                  className="w-full px-3.5 py-2.5 min-h-[44px] rounded-xl border border-slate-300 text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500 bg-white"
                >
                  <option value="MON">Monday (پیر)</option>
                  <option value="TUE">Tuesday (منگل)</option>
                  <option value="WED">Wednesday (بدھ)</option>
                  <option value="THU">Thursday (جمعرات)</option>
                  <option value="FRI">Friday (جمعہ)</option>
                  <option value="SAT">Saturday (ہفتہ)</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <label className="block font-semibold text-slate-700">
                    {t.subject || (isRtl ? "مضمون" : "Subject")} *
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setShowPeriodModal(false);
                      setActiveTab("profile");
                      setProfileSubTab("subjects");
                    }}
                    className="text-[11px] font-bold text-emerald-700 hover:underline cursor-pointer"
                  >
                    {isRtl ? "مضامین ترتیب دیں ←" : "Manage Subjects →"}
                  </button>
                </div>

                {(() => {
                  const activeCls = classesList.find((c) => c.id === selectedTimetableClass);
                  const scopedSubjects = schoolSubjects.filter(
                    (s) =>
                      !s.grade_scope ||
                      s.grade_scope === selectedTimetableClass ||
                      (activeCls && s.grade_scope.toLowerCase() === activeCls.name.toLowerCase())
                  );
                  const dropdownSubjects = scopedSubjects.length > 0 ? scopedSubjects : schoolSubjects;
                  const hasConfiguredSubjects = dropdownSubjects.length > 0;
                  const isLegacyEditedSubject =
                    !!editingPeriod &&
                    !!periodFormData.subject &&
                    !dropdownSubjects.some(
                      (s) => s.name.trim().toLowerCase() === periodFormData.subject.trim().toLowerCase()
                    );

                  if (!hasConfiguredSubjects) {
                    return (
                      <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs">
                        {isRtl
                          ? "ابھی تک کوئی مضمون شامل نہیں کیا گیا۔ ٹائم ٹیبل میں پیریڈ تفویض کرنے کے لیے پہلے اسکول پروفائل → مضامین میں مضامین شامل کریں۔"
                          : "No subjects configured yet. Open School Profile → Subjects to add subjects before assigning timetable periods."}
                      </div>
                    );
                  }

                  return (
                    <select
                      required
                      value={periodFormData.subject}
                      onChange={(e) => setPeriodFormData((prev) => ({ ...prev, subject: e.target.value }))}
                      className="w-full px-3.5 py-2.5 min-h-[44px] rounded-xl border border-slate-300 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-emerald-500 bg-white cursor-pointer"
                    >
                      <option value="" disabled>
                        {isRtl ? "مضمون منتخب کریں..." : "Select a subject..."}
                      </option>
                      {isLegacyEditedSubject && (
                        <option value={periodFormData.subject}>
                          {periodFormData.subject} ({isRtl ? "سابقہ ریکارڈ" : "Previous"})
                        </option>
                      )}
                      {dropdownSubjects.map((subj) => (
                        <option key={subj.id} value={subj.name}>
                          {subj.name}
                          {subj.code ? ` (${subj.code})` : ""}
                        </option>
                      ))}
                    </select>
                  );
                })()}
              </div>

              {/* Configured School Teaching Period Selector (replaces manual Start/End time inputs) */}
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <label className="block font-semibold text-slate-700">
                    {isRtl ? "اسکول پیریڈ منتخب کریں *" : "Select Teaching Period *"}
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setShowPeriodModal(false);
                      setActiveTab("profile");
                      setProfileSubTab("periods");
                    }}
                    className="text-[11px] font-bold text-emerald-700 hover:underline cursor-pointer"
                  >
                    {isRtl ? "پیریڈز ترتیب دیں ←" : "Configure Periods →"}
                  </button>
                </div>

                {teachingPeriods.length === 0 ? (
                  <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs">
                    {isRtl
                      ? "کوئی تدریسی پیریڈ ترتیب نہیں دیا گیا۔ پہلے اسکول پروفائل میں پیریڈز شامل کریں۔"
                      : "No teaching periods configured. Open School Profile → Periods to set up your daily periods."}
                  </div>
                ) : (
                  <>
                    <select
                      required
                      value={periodFormData.period_id}
                      onChange={(e) => {
                        const selected = teachingPeriods.find((p) => p.id === e.target.value);
                        if (!selected) return;
                        setPeriodFormData((prev) => ({
                          ...prev,
                          period_id: selected.id,
                          period_label: selected.label,
                          start_time: selected.start_time,
                          end_time: selected.end_time,
                        }));
                        checkLiveClash(
                          periodFormData.teacher_id,
                          periodFormData.day_of_week,
                          selected.start_time,
                          selected.end_time,
                          selected.id,
                          editingPeriod?.id
                        );
                      }}
                      className="w-full px-3.5 py-2.5 min-h-[44px] rounded-xl border border-slate-300 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-emerald-500 bg-white cursor-pointer"
                    >
                      {teachingPeriods.map((p) => {
                        const taken = timetableSlots.find(
                          (s) =>
                            s.id !== editingPeriod?.id &&
                            s.day_of_week === periodFormData.day_of_week &&
                            (s.period_id === p.id ||
                              (parseTimeTo24h(s.start_time) === parseTimeTo24h(p.start_time) &&
                                parseTimeTo24h(s.end_time) === parseTimeTo24h(p.end_time)))
                        );
                        return (
                          <option key={p.id} value={p.id}>
                            {p.label} ({formatTime12h(p.start_time)} – {formatTime12h(p.end_time)})
                            {taken ? ` — ${isRtl ? "پہلے سے مختص" : "Taken"}: ${taken.subject}` : ""}
                          </option>
                        );
                      })}
                    </select>

                    <div className="px-3 py-2 rounded-xl bg-emerald-50/70 border border-emerald-200/80 flex items-center justify-between text-[11px]">
                      <span className="font-semibold text-emerald-900">
                        {isRtl ? "مقررہ وقت:" : "Bound Period Timing:"}
                      </span>
                      <span className="font-mono font-bold text-emerald-800">
                        {formatTime12h(periodFormData.start_time)} – {formatTime12h(periodFormData.end_time)}
                      </span>
                    </div>
                  </>
                )}
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  {t.assignTeacher || "Assign Teacher"} *
                </label>
                {(() => {
                  const activeTeachers = staffList.filter(
                    (s) => s.role === "TEACHER" && (s.status || "ACTIVE") === "ACTIVE"
                  );
                  if (activeTeachers.length === 0) {
                    return (
                      <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs font-medium">
                        {isRtl
                          ? "کوئی فعال استاد موجود نہیں۔ براہ کرم پہلے اسٹاف ٹیب سے استاد شامل کریں۔"
                          : "No active teachers found. Please add or activate a teacher in the Staff tab first."}
                      </div>
                    );
                  }
                  return (
                    <select
                      value={periodFormData.teacher_id}
                      onChange={(e) => {
                        const newTeacher = e.target.value;
                        setPeriodFormData((prev) => ({ ...prev, teacher_id: newTeacher }));
                        checkLiveClash(
                          newTeacher,
                          periodFormData.day_of_week,
                          periodFormData.start_time,
                          periodFormData.end_time,
                          periodFormData.period_id,
                          editingPeriod?.id
                        );
                      }}
                      className="w-full px-3.5 py-2.5 min-h-[44px] rounded-xl border border-slate-300 text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500 bg-white"
                    >
                      {activeTeachers.map((tch) => (
                        <option key={tch.id} value={tch.id}>
                          {tch.name} ({tch.identifier})
                        </option>
                      ))}
                    </select>
                  );
                })()}
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => {
                    setShowPeriodModal(false);
                    setEditingPeriod(null);
                    setClashWarning(null);
                  }}
                  className="px-4 py-2.5 min-h-[44px] rounded-xl border border-slate-200 text-slate-600 text-xs font-semibold hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={
                    !!clashWarning ||
                    teachingPeriods.length === 0 ||
                    schoolSubjects.length === 0 ||
                    !periodFormData.subject.trim() ||
                    staffList.filter((s) => s.role === "TEACHER" && (s.status || "ACTIVE") === "ACTIVE").length === 0
                  }
                  className={`px-5 py-2.5 min-h-[44px] rounded-xl text-white text-xs font-bold transition-all ${
                    clashWarning ||
                    teachingPeriods.length === 0 ||
                    schoolSubjects.length === 0 ||
                    !periodFormData.subject.trim() ||
                    staffList.filter((s) => s.role === "TEACHER" && (s.status || "ACTIVE") === "ACTIVE").length === 0
                      ? "bg-slate-300 cursor-not-allowed opacity-60"
                      : "bg-emerald-600 hover:bg-emerald-700 shadow-2xs cursor-pointer"
                  }`}
                >
                  {editingPeriod ? "Update Period" : "Save Period"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL: EDIT STAFF ATTENDANCE TIMES & NOTES */}
      {/* ========================================================================= */}
      {showStaffAttendanceModal && editingStaffRecord && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4 overscroll-contain">
          <div className="w-full max-w-md max-h-[90vh] overflow-y-auto overscroll-contain m-2 p-5 sm:p-6 bg-white rounded-2xl border border-slate-200 shadow-xl space-y-4 animate-scaleUp">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="font-bold text-slate-900 text-base">{t.editTimes || "Edit Staff Attendance"}</h3>
                <p className="text-xs text-slate-500">{editingStaffRecord.user_name} • {editingStaffRecord.date}</p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setShowStaffAttendanceModal(false);
                  setEditingStaffRecord(null);
                }}
                className="w-8 h-8 flex items-center justify-center rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 text-base font-semibold"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveStaffTimeModal} className="space-y-4">
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700">Attendance Status</label>
                <select
                  value={editingStaffRecord.status}
                  onChange={(e) =>
                    setEditingStaffRecord({
                      ...editingStaffRecord,
                      status: e.target.value as StaffAttendanceStatus,
                    })
                  }
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-emerald-500 min-h-[42px]"
                >
                  <option value="PRESENT">PRESENT (حاضر)</option>
                  <option value="LATE">LATE (تاخیر)</option>
                  <option value="ABSENT">ABSENT (غیر حاضر)</option>
                  <option value="ON_LEAVE">ON_LEAVE (رخصت)</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700">Check-In Time</label>
                  <input
                    type="text"
                    value={editingStaffRecord.check_in_time || ""}
                    onChange={(e) =>
                      setEditingStaffRecord({
                        ...editingStaffRecord,
                        check_in_time: e.target.value,
                      })
                    }
                    placeholder="e.g. 07:55 AM"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium focus:outline-none focus:ring-2 focus:ring-emerald-500 min-h-[42px]"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700">Check-Out Time</label>
                  <input
                    type="text"
                    value={editingStaffRecord.check_out_time || ""}
                    onChange={(e) =>
                      setEditingStaffRecord({
                        ...editingStaffRecord,
                        check_out_time: e.target.value,
                      })
                    }
                    placeholder="e.g. 02:15 PM"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium focus:outline-none focus:ring-2 focus:ring-emerald-500 min-h-[42px]"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700">Notes / Remarks</label>
                <textarea
                  rows={2}
                  value={editingStaffRecord.notes || ""}
                  onChange={(e) =>
                    setEditingStaffRecord({
                      ...editingStaffRecord,
                      notes: e.target.value,
                    })
                  }
                  placeholder="e.g. Approved leave, traffic delay..."
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500 resize-none"
                />
              </div>

              <div className="sticky bottom-0 bg-white flex items-center justify-end gap-2 pt-2 border-t border-slate-100 z-10">
                <button
                  type="button"
                  onClick={() => {
                    setShowStaffAttendanceModal(false);
                    setEditingStaffRecord(null);
                  }}
                  className="px-4 py-2.5 rounded-xl text-xs font-semibold text-slate-700 bg-white hover:bg-slate-50 border border-slate-200 min-h-[44px] shadow-2xs"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl text-xs font-bold bg-[#0B3B2E] hover:bg-[#082C22] text-white shadow-2xs min-h-[44px] cursor-pointer"
                >
                  Save Attendance
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL: CUSTOM FEE ADJUSTMENT (Scholarship / Sibling Discount) */}
      {/* ========================================================================= */}
      {adjustFeeModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4 overscroll-contain">
          <div className="w-full max-w-sm max-h-[90vh] overflow-y-auto overscroll-contain m-2 p-5 bg-white rounded-2xl border border-slate-200 shadow-xl space-y-4 animate-scaleUp">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="font-bold text-slate-900 text-sm flex items-center gap-1.5">
                  <Receipt className="w-4 h-4 text-emerald-600" />
                  <span>Adjust Monthly Fee</span>
                </h3>
                <p className="text-[11px] text-slate-500">
                  {adjustFeeModal.record.student_name} ({adjustFeeModal.record.month})
                </p>
              </div>
              <button
                onClick={() => setAdjustFeeModal(null)}
                className="w-7 h-7 flex items-center justify-center rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleCustomFeeSubmit} className="space-y-3 text-xs">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Fee Amount (PKR)</label>
                <input
                  type="number"
                  required
                  min={0}
                  step={50}
                  value={adjustFeeModal.amount}
                  onChange={(e) =>
                    setAdjustFeeModal({ ...adjustFeeModal, amount: Number(e.target.value) || 0 })
                  }
                  className="w-full px-3 py-2 min-h-[40px] rounded-xl border border-slate-300 font-bold text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              {/* Quick Preset Discount Pills */}
              <div>
                <label className="block text-[10px] font-bold uppercase text-slate-400 mb-1">Quick Presets</label>
                <div className="grid grid-cols-3 gap-1.5">
                  <button
                    type="button"
                    onClick={() =>
                      setAdjustFeeModal({
                        ...adjustFeeModal,
                        amount: Math.max(0, (adjustFeeModal.record.amount || 4500) - 500),
                      })
                    }
                    className="p-1.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-[11px] font-semibold text-slate-700 text-center"
                  >
                    - Rs. 500
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setAdjustFeeModal({
                        ...adjustFeeModal,
                        amount: Math.max(0, (adjustFeeModal.record.amount || 4500) - 1000),
                      })
                    }
                    className="p-1.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-[11px] font-semibold text-slate-700 text-center"
                  >
                    - Rs. 1000
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setAdjustFeeModal({
                        ...adjustFeeModal,
                        amount: Math.round((adjustFeeModal.record.amount || 4500) * 0.5),
                      })
                    }
                    className="p-1.5 rounded-lg border border-slate-200 bg-emerald-50 hover:bg-emerald-100 text-[11px] font-semibold text-emerald-800 text-center"
                  >
                    50% Off
                  </button>
                </div>
              </div>

              <div className="sticky bottom-0 bg-white flex justify-end gap-2 pt-2 border-t border-slate-100 z-10">
                <button
                  type="button"
                  onClick={() => setAdjustFeeModal(null)}
                  className="px-4 py-2.5 min-h-[44px] rounded-xl border border-slate-200 bg-white text-slate-700 font-semibold hover:bg-slate-50 shadow-2xs"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 min-h-[44px] rounded-xl bg-[#0B3B2E] hover:bg-[#082C22] text-white font-bold shadow-2xs cursor-pointer"
                >
                  Save Fee
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* REUSABLE STAFF PROFILE MODAL (TEACHER / ACCOUNTANT) */}
      {/* ========================================================================= */}
      <StaffProfileModal
        staff={selectedStaffForProfile}
        onClose={() => setSelectedStaffForProfile(null)}
        schoolData={schoolData}
        classesList={classesList}
        staffAttendanceList={staffAttendanceList}
        initialMonth={staffSummaryMonth}
        initialYear={staffSummaryYear}
        isRtl={isRtl}
        canManageStatus={true}
        onChangeStatus={handleChangeStaffStatus}
        onOpenStaffAttendance={() => setActiveTab("staff-attendance")}
      />

      {/* ========================================================================= */}
      {/* REUSABLE STUDENT PROFILE MODAL */}
      {/* ========================================================================= */}
      <StudentProfileModal
        student={selectedStudentForProfile}
        onClose={() => setSelectedStudentForProfile(null)}
        schoolName={schoolData?.name || "Beacon Grammar School"}
        showFeeInfo={true}
        teacherName={currentUser?.name}
        teacherId={currentUser?.id}
        canAddReport={true}
        canManageStatus={true}
        onChangeStatus={handleChangeStudentStatus}
      />

      {/* ========================================================================= */}
      {/* CONFIRMATION DIALOG (PERMANENT DELETE ACTIONS) */}
      {/* ========================================================================= */}
      <ConfirmActionModal
        open={!!confirmDeleteModal}
        title={confirmDeleteModal?.title || "Confirm Delete"}
        description={confirmDeleteModal?.description || ""}
        confirmLabel={isRtl ? "مستقل طور پر حذف کریں" : "Delete Permanently"}
        cancelLabel={isRtl ? "منسوخ کریں" : "Cancel"}
        onConfirm={handleExecuteConfirmedDelete}
        onCancel={() => setConfirmDeleteModal(null)}
      />
    </DashboardShell>
  );
}
