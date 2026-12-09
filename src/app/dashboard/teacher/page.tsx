"use client";

import React, { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  GraduationCap,
  CalendarCheck,
  BookOpen,
  FileCheck2,
  MessageSquare,
  Wifi,
  WifiOff,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
  Clock,
  Send,
  Plus,
  Share2,
  ChevronDown,
  ChevronRight,
  LogOut,
  Users,
  Check,
  HelpCircle,
  Award,
  LogIn,
  UserCheck,
  Settings,
  Eye,
  Calendar,
  Filter,
  FileText,
  Megaphone,
  Search,
  ArrowRight,
  School,
  Copy,
  Phone,
  CheckCheck,
  BarChart3,
  TrendingUp,
  Sparkles,
} from "lucide-react";
import {
  getCurrentUser,
  getSchool,
  getClasses,
  getStudents,
  getDailyAttendance,
  getDailyAttendanceDetails,
  getSchoolAttendanceRecords,
  saveClassAttendance,
  getOfflineAttendanceQueue,
  syncOfflineAttendanceQueue,
  getHomeworkList,
  getSchoolHomeworkList,
  addHomework,
  getExamMarks,
  getSchoolExamMarks,
  saveExamMarksBatch,
  getStudentMessages,
  getAllTeacherMessages,
  sendTeacherMessage,
  getStudentReports,
  isQuietHoursActive,
  getTeacherTimetable,
  getClassTimetable,
  getSchoolPeriods,
  getSchoolSubjects,
  resolvePeriodForSlot,
  formatTime12h,
  timeToMinutes,
  getStaffTodayRecord,
  getStaffAttendanceHistory,
  calculateStaffDuration,
  teacherCheckIn,
  teacherCheckOut,
  getAnnouncementsForAudience,
  getReadItemIds,
  syncReadItemIdsFromSupabase,
  markItemAsRead,
  markAllItemsAsRead,
  getTodayDateStr,
  getPastDateStr,
  hydrateSchoolFromSupabase,
  DAYS_ORDER,
  logout,
} from "@/lib/store";
import { User, SchoolClass, Student, AttendanceStatus, Homework, ExamMark, ChatMessage, StudentReport, TimetableSlot, DayOfWeek, SchoolPeriod, SchoolSubject, StaffAttendanceRecord, StaffAttendanceStatus, Announcement } from "@/lib/types";
import { LanguageToggle, useLanguage } from "@/context/LanguageContext";
import { useNotifications } from "@/context/NotificationContext";
import DashboardShell from "@/components/DashboardShell";
import UserSettingsTab from "@/components/UserSettingsTab";
import StudentProfileModal from "@/components/StudentProfileModal";
import PaginationControls from "@/components/PaginationControls";
import { getAbsentAlertWhatsAppUrl, dispatchWhatsAppWebhook, normalizePakistaniPhone } from "@/lib/whatsapp";

const ATTENDANCE_PAGE_SIZE = 10;
const ANNOUNCEMENTS_PAGE_SIZE = 10;

export default function TeacherDashboard() {
  const router = useRouter();
  const { t, isRtl } = useLanguage();
  const { notify } = useNotifications();

  // Active navigation tab
  const [activeTab, setActiveTab] = useState<"overview" | "attendance" | "homework" | "timetable" | "exams" | "messages" | "announcements" | "settings">("overview");
  const [attendanceViewMode, setAttendanceViewMode] = useState<"class" | "personal">("class");

  // User and Class context
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [schoolData, setSchoolData] = useState<any>(null);
  const [classesList, setClassesList] = useState<SchoolClass[]>([]);
  const [selectedClassId, setSelectedClassId] = useState<string>("");
  const [classStudents, setClassStudents] = useState<Student[]>([]);
  const [selectedStudentForProfile, setSelectedStudentForProfile] = useState<Student | null>(null);
  const [profileModalInitialTab, setProfileModalInitialTab] = useState<"overview" | "reports">("overview");
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [announcementSearch, setAnnouncementSearch] = useState("");
  const [announcementFilter, setAnnouncementFilter] = useState<"ALL" | "URGENT" | "IMPORTANT" | "NORMAL">("ALL");
  const [readAnnouncementIds, setReadAnnouncementIds] = useState<string[]>([]);
  const [announcementPage, setAnnouncementPage] = useState<number>(1);

  // Timetable State
  const [teacherSchedule, setTeacherSchedule] = useState<TimetableSlot[]>([]);
  const [schoolPeriods, setSchoolPeriods] = useState<SchoolPeriod[]>([]);
  const [schoolSubjects, setSchoolSubjects] = useState<SchoolSubject[]>([]);
  const [selectedScheduleDay, setSelectedScheduleDay] = useState<DayOfWeek | "ALL">("ALL");

  // Overview Command Center State
  const [overviewChartMetric, setOverviewChartMetric] = useState<
    "attendance_weekly" | "attendance_monthly" | "exam_performance"
  >("attendance_weekly");
  const [overviewChartClassId, setOverviewChartClassId] = useState<string>("ALL");
  const [overviewHoveredBarIdx, setOverviewHoveredBarIdx] = useState<number | null>(null);
  const [overviewScheduleDay, setOverviewScheduleDay] = useState<DayOfWeek>(() => {
    const jsDay = new Date().getDay(); // 0=Sun..6=Sat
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
  const [overviewDataVersion, setOverviewDataVersion] = useState<number>(0);

  // Connectivity & Offline mode
  const [isOnline, setIsOnline] = useState<boolean>(true);
  const [offlineQueueCount, setOfflineQueueCount] = useState<number>(0);
  const [syncStatusMessage, setSyncStatusMessage] = useState<string | null>(null);

  // Tab 1: Attendance State (Students Roll-Call)
  const [selectedDate, setSelectedDate] = useState<string>(() => getTodayDateStr());
  const [attendanceMap, setAttendanceMap] = useState<Record<string, AttendanceStatus>>({});
  const [remarksMap, setRemarksMap] = useState<Record<string, string>>({});
  const [attendanceSavedNotice, setAttendanceSavedNotice] = useState<string | null>(null);
  const [notifiedAbsentIds, setNotifiedAbsentIds] = useState<string[]>([]);
  const [classRollSearchQuery, setClassRollSearchQuery] = useState<string>("");
  const [classRollPage, setClassRollPage] = useState<number>(1);

  // Teacher's Own Staff Attendance History State
  const [teacherStaffHistory, setTeacherStaffHistory] = useState<StaffAttendanceRecord[]>([]);
  const [teacherAttMonthFilter, setTeacherAttMonthFilter] = useState<string>(() => getTodayDateStr().slice(0, 7));
  const [teacherAttStatusFilter, setTeacherAttStatusFilter] = useState<"ALL" | "PRESENT" | "LATE" | "ABSENT" | "ON_LEAVE">("ALL");
  const [teacherAttDateMode, setTeacherAttDateMode] = useState<"ALL" | "TODAY" | "YESTERDAY" | "CUSTOM">("ALL");
  const [teacherAttCalendarDate, setTeacherAttCalendarDate] = useState<string>("");
  const [myAttPage, setMyAttPage] = useState<number>(1);

  // Tab 2: Homework State
  const [homeworkList, setHomeworkList] = useState<Homework[]>([]);
  const [homeworkPage, setHomeworkPage] = useState<number>(1);
  const [showHwForm, setShowHwForm] = useState(false);
  const [hwFormData, setHwFormData] = useState({
    subject: "Mathematics",
    title: "",
    description: "",
  });
  const [hwSuccessNotice, setHwSuccessNotice] = useState<string | null>(null);

  // Tab 3: Exams & Marks State
  const [examName, setExamName] = useState("Monthly Test (October)");
  const [examSubject, setExamSubject] = useState("Mathematics");
  const [examTotalMarks, setExamTotalMarks] = useState<number>(50);
  const [marksInputMap, setMarksInputMap] = useState<Record<string, number>>({});
  const [marksSavedNotice, setMarksSavedNotice] = useState<string | null>(null);
  const [filterLowScoringOnly, setFilterLowScoringOnly] = useState<boolean>(false);
  const [examsPage, setExamsPage] = useState<number>(1);

  // Tab 4: Messages State
  const [selectedStudentForChat, setSelectedStudentForChat] = useState<Student | null>(null);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [newMessageText, setNewMessageText] = useState("");
  const [quietHoursInfo, setQuietHoursInfo] = useState({ isActive: false, hoursText: "8:00 PM – 7:00 AM" });
  const [chatStudentsPage, setChatStudentsPage] = useState<number>(1);

  // Staff Check-In / Check-Out State
  const [todayStaffRecord, setTodayStaffRecord] = useState<StaffAttendanceRecord | null>(null);
  const [checkInNotice, setCheckInNotice] = useState<string | null>(null);

  // Initialize and load context
  useEffect(() => {
    const user = getCurrentUser();
    if (!user) {
      router.push("/login");
      return;
    }
    setCurrentUser(user);
    const sch = getSchool(user.school_id);
    setSchoolData(sch);

    // Load school circulars for staff & teachers
    setAnnouncements(getAnnouncementsForAudience(user.school_id, "TEACHER"));
    setReadAnnouncementIds(getReadItemIds(user.school_id, user.id, "ANNOUNCEMENT"));
    syncReadItemIdsFromSupabase(user.school_id, user.id, "ANNOUNCEMENT").then((merged) => {
      setReadAnnouncementIds(merged);
    });

    // Load teacher's timetable schedule, school periods & subjects
    setTeacherSchedule(getTeacherTimetable(user.school_id, user.id));
    setSchoolPeriods(getSchoolPeriods(user.school_id));
    setSchoolSubjects(getSchoolSubjects(user.school_id));

    // Load staff daily check-in / check-out record and history
    const staffRec = getStaffTodayRecord(user.school_id, user.id);
    setTodayStaffRecord(staffRec);
    setTeacherStaffHistory(getStaffAttendanceHistory(user.school_id, user.id));

    const classes = getClasses(user.school_id);
    setClassesList(classes);
    if (classes.length > 0) {
      setSelectedClassId(classes[0].id);
    }

    // Check online status & hydrate cross-portal data
    if (typeof window !== "undefined") {
      setIsOnline(navigator.onLine);
      if (navigator.onLine && getOfflineAttendanceQueue(user.school_id).length > 0) {
        syncOfflineAttendanceQueue(user.school_id).then((res) => {
          setOfflineQueueCount(getOfflineAttendanceQueue(user.school_id).length);
          if (res.syncedBatches > 0) {
            setSyncStatusMessage(`✓ Synced ${res.totalRecords} offline attendance records to cloud!`);
            setTimeout(() => setSyncStatusMessage(null), 5000);
          }
        });
      }

      const handleOnline = () => {
        setIsOnline(true);
        handleAutoSync();
        hydrateSchoolFromSupabase(user.school_id).then((changed) => {
          if (changed) handleFullPortalRefresh();
        });
      };
      const handleOffline = () => setIsOnline(false);

      window.addEventListener("online", handleOnline);
      window.addEventListener("offline", handleOffline);
      const handleOverviewBump = () => {
        setOverviewDataVersion((v) => v + 1);
      };
      const handleAnnUpdate = () => {
        setAnnouncements(getAnnouncementsForAudience(user.school_id, "TEACHER"));
        handleOverviewBump();
      };
      const handleReadReceiptsUpdate = () => {
        setReadAnnouncementIds(getReadItemIds(user.school_id, user.id, "ANNOUNCEMENT"));
      };
      const handlePeriodsUpdate = () => {
        setSchoolPeriods(getSchoolPeriods(user.school_id));
        setTeacherSchedule(getTeacherTimetable(user.school_id, user.id));
        handleOverviewBump();
      };
      const handleSubjectsUpdate = () => {
        setSchoolSubjects(getSchoolSubjects(user.school_id));
        setTeacherSchedule(getTeacherTimetable(user.school_id, user.id));
        handleOverviewBump();
      };
      const handleSchoolUpdate = () => {
        setSchoolData(getSchool(user.school_id));
        setQuietHoursInfo(isQuietHoursActive(user.school_id));
      };
      const handleStaffAttUpdate = () => {
        setTodayStaffRecord(getStaffTodayRecord(user.school_id, user.id));
        setTeacherStaffHistory(getStaffAttendanceHistory(user.school_id, user.id));
      };
      const handleStudentsUpdate = () => {
        const nextClasses = getClasses(user.school_id);
        setClassesList(nextClasses);
        setSelectedClassId((prev) =>
          prev && nextClasses.some((c) => c.id === prev) ? prev : nextClasses[0]?.id || ""
        );
        handleOverviewBump();
      };
      const handleFullPortalRefresh = () => {
        handleSchoolUpdate();
        handleAnnUpdate();
        handleReadReceiptsUpdate();
        handlePeriodsUpdate();
        handleSubjectsUpdate();
        handleStaffAttUpdate();
        handleStudentsUpdate();
        setSelectedClassId((clsId) => {
          if (clsId) {
            setHomeworkList(getHomeworkList(user.school_id, clsId));
          }
          return clsId;
        });
        setSelectedStudentForChat((st) => {
          if (st) {
            setChatMessages(getStudentMessages(user.school_id, st.id));
          }
          return st;
        });
      };

      const handleFocus = () => {
        hydrateSchoolFromSupabase(user.school_id).then((changed) => {
          if (changed) handleFullPortalRefresh();
        });
      };
      const handleVisibility = () => {
        if (document.visibilityState === "visible") {
          hydrateSchoolFromSupabase(user.school_id).then((changed) => {
            if (changed) handleFullPortalRefresh();
          });
        }
      };

      hydrateSchoolFromSupabase(user.school_id).then((changed) => {
        if (changed) handleFullPortalRefresh();
      });

      window.addEventListener("attendlix:announcements-updated", handleAnnUpdate);
      window.addEventListener("attendlix:read-receipts-updated", handleReadReceiptsUpdate);
      window.addEventListener("attendlix:periods-updated", handlePeriodsUpdate);
      window.addEventListener("attendlix:subjects-updated", handleSubjectsUpdate);
      window.addEventListener("attendlix:timetable-updated", handlePeriodsUpdate);
      window.addEventListener("attendlix:classes-updated", handleStudentsUpdate);
      window.addEventListener("attendlix:students-updated", handleStudentsUpdate);
      window.addEventListener("attendlix:school-updated", handleSchoolUpdate);
      window.addEventListener("attendlix:staff-attendance-updated", handleStaffAttUpdate);
      window.addEventListener("attendlix:attendance-updated", handleOverviewBump);
      window.addEventListener("attendlix:homework-updated", handleFullPortalRefresh);
      window.addEventListener("attendlix:messages-updated", handleFullPortalRefresh);
      window.addEventListener("attendlix:exam-marks-updated", handleOverviewBump);
      window.addEventListener("attendlix:report-added", handleOverviewBump);
      window.addEventListener("attendlix:hydrated", handleFullPortalRefresh);
      window.addEventListener("storage", handleFullPortalRefresh);
      window.addEventListener("focus", handleFocus);
      document.addEventListener("visibilitychange", handleVisibility);

      setQuietHoursInfo(isQuietHoursActive(user.school_id));
      updateQueueCount();

      return () => {
        window.removeEventListener("online", handleOnline);
        window.removeEventListener("offline", handleOffline);
        window.removeEventListener("attendlix:announcements-updated", handleAnnUpdate);
        window.removeEventListener("attendlix:read-receipts-updated", handleReadReceiptsUpdate);
        window.removeEventListener("attendlix:periods-updated", handlePeriodsUpdate);
        window.removeEventListener("attendlix:subjects-updated", handleSubjectsUpdate);
        window.removeEventListener("attendlix:timetable-updated", handlePeriodsUpdate);
        window.removeEventListener("attendlix:classes-updated", handleStudentsUpdate);
        window.removeEventListener("attendlix:students-updated", handleStudentsUpdate);
        window.removeEventListener("attendlix:school-updated", handleSchoolUpdate);
        window.removeEventListener("attendlix:staff-attendance-updated", handleStaffAttUpdate);
        window.removeEventListener("attendlix:attendance-updated", handleOverviewBump);
        window.removeEventListener("attendlix:homework-updated", handleFullPortalRefresh);
        window.removeEventListener("attendlix:messages-updated", handleFullPortalRefresh);
        window.removeEventListener("attendlix:exam-marks-updated", handleOverviewBump);
        window.removeEventListener("attendlix:report-added", handleOverviewBump);
        window.removeEventListener("attendlix:hydrated", handleFullPortalRefresh);
        window.removeEventListener("storage", handleFullPortalRefresh);
        window.removeEventListener("focus", handleFocus);
        document.removeEventListener("visibilitychange", handleVisibility);
      };
    }
  }, []);

  // Update students, homework, and default chat student when selected class changes
  useEffect(() => {
    if (!selectedClassId || !currentUser) return;
    const allStudents = getStudents(currentUser.school_id, true);
    const filtered = allStudents.filter((s) => s.class_id === selectedClassId);
    setClassStudents(filtered);
    setHomeworkPage(1);
    setExamsPage(1);
    setChatStudentsPage(1);

    const hw = getHomeworkList(currentUser.school_id, selectedClassId);
    setHomeworkList(hw);

    setSelectedStudentForChat((prev) => {
      if (prev && filtered.some((s) => s.id === prev.id)) return prev;
      return filtered[0] || null;
    });
  }, [selectedClassId, currentUser, classesList]);

  // Update Roll-Call attendance map when class or selectedDate changes
  useEffect(() => {
    if (!selectedClassId || !currentUser) return;
    setNotifiedAbsentIds([]);
    const existingDetails = getDailyAttendanceDetails(currentUser.school_id, selectedClassId, selectedDate);
    const map: Record<string, AttendanceStatus> = {};
    const rMap: Record<string, string> = {};
    classStudents.forEach((st) => {
      map[st.id] = existingDetails[st.id]?.status || "PRESENT";
      rMap[st.id] = existingDetails[st.id]?.remarks || "";
    });
    setAttendanceMap(map);
    setRemarksMap(rMap);
  }, [selectedClassId, selectedDate, currentUser, classStudents]);

  // Prioritize subjects assigned to the selected class / teacher, while keeping all configured subjects selectable
  const teacherSubjectOptions = useMemo(() => {
    if (!currentUser) {
      return { prioritized: [] as SchoolSubject[], remaining: [] as SchoolSubject[] };
    }
    const classSlots = selectedClassId
      ? getClassTimetable(currentUser.school_id, selectedClassId)
      : [];
    const relevantNames = new Set<string>();
    teacherSchedule.forEach((s) => {
      if (!selectedClassId || s.class_id === selectedClassId) {
        relevantNames.add((s.subject || "").trim().toLowerCase());
      }
    });
    classSlots.forEach((s) => {
      relevantNames.add((s.subject || "").trim().toLowerCase());
    });

    const activeCls = classesList.find((c) => c.id === selectedClassId);
    const prioritized: SchoolSubject[] = [];
    const remaining: SchoolSubject[] = [];

    schoolSubjects.forEach((subj) => {
      const nameLower = subj.name.trim().toLowerCase();
      const scopeMatches =
        subj.grade_scope &&
        (subj.grade_scope === selectedClassId ||
          (activeCls && subj.grade_scope.toLowerCase() === activeCls.name.toLowerCase()));
      if (relevantNames.has(nameLower) || scopeMatches) {
        prioritized.push(subj);
      } else {
        remaining.push(subj);
      }
    });

    return { prioritized, remaining };
  }, [currentUser, selectedClassId, teacherSchedule, schoolSubjects, classesList]);

  // Ensure selected examSubject & hwFormData.subject always stay valid against configured schoolSubjects
  useEffect(() => {
    const allOrdered = [...teacherSubjectOptions.prioritized, ...teacherSubjectOptions.remaining];
    if (allOrdered.length === 0) {
      if (examSubject !== "") setExamSubject("");
      return;
    }
    const isExamSubjectValid = allOrdered.some(
      (s) => s.name.trim().toLowerCase() === examSubject.trim().toLowerCase()
    );
    if (!isExamSubjectValid) {
      setExamSubject(allOrdered[0].name);
    }
    const isHwSubjectValid = allOrdered.some(
      (s) => s.name.trim().toLowerCase() === hwFormData.subject.trim().toLowerCase()
    );
    if (!isHwSubjectValid) {
      setHwFormData((prev) => ({ ...prev, subject: allOrdered[0].name }));
    }
  }, [teacherSubjectOptions]);

  // Refresh marks input map whenever class, exam name, subject, or total marks changes
  useEffect(() => {
    if (!selectedClassId || !currentUser || !examSubject) return;
    const existingMarks = getExamMarks(currentUser.school_id, selectedClassId, examName, examSubject);
    const defaultMark = Math.min(40, Math.max(0, examTotalMarks));
    const marksMap: Record<string, number> = {};
    classStudents.forEach((st) => {
      const found = existingMarks.find((m) => m.student_id === st.id);
      marksMap[st.id] = found ? Math.min(examTotalMarks, found.obtained_marks) : defaultMark;
    });
    setMarksInputMap(marksMap);
    setExamsPage(1);
  }, [selectedClassId, examName, examSubject, examTotalMarks, currentUser, classStudents]);

  // Load chat messages when selected chat student changes
  useEffect(() => {
    if (!currentUser || !selectedStudentForChat) return;
    const msgs = getStudentMessages(currentUser.school_id, selectedStudentForChat.id);
    setChatMessages(msgs);
  }, [selectedStudentForChat, currentUser]);

  const updateQueueCount = () => {
    const u = currentUser || getCurrentUser();
    const queue = getOfflineAttendanceQueue(u?.school_id);
    setOfflineQueueCount(queue.length);
  };

  const handleAutoSync = async () => {
    const u = currentUser || getCurrentUser();
    const result = await syncOfflineAttendanceQueue(u?.school_id);
    updateQueueCount();
    if (result.syncedBatches > 0) {
      setSyncStatusMessage(`✓ Synced ${result.totalRecords} attendance records to cloud!`);
      setTimeout(() => setSyncStatusMessage(null), 5000);
    }
  };

  // Toggle Attendance status for a student (PRESENT, ABSENT, LATE, LEAVE)
  const setStudentStatus = (studentId: string, status: AttendanceStatus) => {
    setAttendanceMap((prev) => ({
      ...prev,
      [studentId]: status,
    }));
  };

  const setStudentRemark = (studentId: string, remark: string) => {
    setRemarksMap((prev) => ({
      ...prev,
      [studentId]: remark,
    }));
  };

  const handleMarkAllPresent = () => {
    const next: Record<string, AttendanceStatus> = {};
    classStudents.forEach((st) => {
      next[st.id] = "PRESENT";
    });
    setAttendanceMap(next);
  };

  // Save Attendance
  const handleSaveAttendance = () => {
    if (!currentUser || !selectedClassId) return;

    const records = classStudents.map((st) => ({
      student_id: st.id,
      student_name: st.name,
      roll_no: st.roll_no,
      status: attendanceMap[st.id] || "PRESENT",
      remarks: remarksMap[st.id] || undefined,
    }));

    const result = saveClassAttendance(
      currentUser.school_id,
      selectedClassId,
      selectedDate,
      records,
      !isOnline,
      currentUser.name
    );
    updateQueueCount();

    notify({
      title: "Class Attendance Saved",
      title_ur: "کلاس کی حاضری محفوظ ہو گئی",
      message: `Attendance register saved for ${classesList.find((c) => c.id === selectedClassId)?.name || "Class"} (${result.savedCount - result.absentCount} Present, ${result.absentCount} Absent).`,
      message_ur: `کلاس حاضری رجسٹر کامیابی سے محفوظ ہو گیا۔`,
      type: "SUCCESS",
      category: "ATTENDANCE",
      target_role: "TEACHER",
    });

    if (result.isOffline) {
      setAttendanceSavedNotice(
        `⚡ Saved Offline! ${result.savedCount} records queued locally. Will auto-sync when network returns.`
      );
    } else {
      setAttendanceSavedNotice(
        `✓ Attendance Saved & Synced! ${result.savedCount - result.absentCount} Present, ${result.absentCount} Absent.${
          result.absentCount > 0 ? " Use Notify Absentees below to message parents." : ""
        }`
      );
    }
    setTimeout(() => setAttendanceSavedNotice(null), 6000);
  };

  // Absent Students List
  const absentStudents = useMemo(() => {
    return classStudents.filter((st) => (attendanceMap[st.id] || "PRESENT") === "ABSENT");
  }, [classStudents, attendanceMap]);

  // 1-Tap Notify Absent Parent via Chat
  const handleNotifyAbsentParent = (st: Student) => {
    if (!currentUser) return;
    const message = isRtl
      ? `السلام علیکم، ${st.name} (رول نمبر #${st.roll_no}) کو آج (${selectedDate}) اسکول میں غیر حاضر نشان زد کیا گیا ہے۔ اگر کوئی عذر یا بیماری ہے تو براہ کرم خیریت سے آگاہ فرمائیں یا رخصت کا نوٹ ارسال کریں۔`
      : `Assalam-o-Alaikum, ${st.name} (Roll #${st.roll_no}) was marked absent today (${selectedDate}) at ${schoolData?.name || "School"}. Please confirm if everything is alright or submit a leave note via portal.`;

    sendTeacherMessage(currentUser.school_id, st.id, st.name, message, "TEACHER", currentUser.id);
    setNotifiedAbsentIds((prev) => (prev.includes(st.id) ? prev : [...prev, st.id]));
    if (selectedStudentForChat?.id === st.id) {
      setChatMessages(getStudentMessages(currentUser.school_id, st.id));
    }

    notify({
      title: "Parent Notified via Chat",
      title_ur: "والدین کو پیغام ارسال کر دیا گیا",
      message: `Absence follow-up message delivered to parent of ${st.name}.`,
      message_ur: `${st.name} کے والدین کو غیر حاضری کا پیغام بھیج دیا گیا۔`,
      type: "SUCCESS",
      category: "ATTENDANCE",
      target_role: "TEACHER",
    });
  };

  const handleNotifyAllAbsentees = () => {
    if (!currentUser || absentStudents.length === 0) return;
    let count = 0;
    absentStudents.forEach((st) => {
      if (!notifiedAbsentIds.includes(st.id)) {
        const message = isRtl
          ? `السلام علیکم، ${st.name} (رول نمبر #${st.roll_no}) کو آج (${selectedDate}) اسکول میں غیر حاضر نشان زد کیا گیا ہے۔ براہ کرم خیریت سے آگاہ فرمائیں۔`
          : `Assalam-o-Alaikum, ${st.name} (Roll #${st.roll_no}) was marked absent today (${selectedDate}) at ${schoolData?.name || "School"}. Please confirm if everything is alright or submit a leave note.`;
        sendTeacherMessage(currentUser.school_id, st.id, st.name, message, "TEACHER", currentUser.id);
        count++;
      }
    });

    if (selectedStudentForChat) {
      setChatMessages(getStudentMessages(currentUser.school_id, selectedStudentForChat.id));
    }
    setNotifiedAbsentIds((prev) => Array.from(new Set([...prev, ...absentStudents.map((s) => s.id)])));
    notify({
      title: `Follow-Up Sent to ${count} Absent Parents`,
      title_ur: `تمام غیر حاضر والدین کو الرٹ ارسال کر دیا گیا`,
      message: `Direct absence follow-up messages delivered to ${count} student threads.`,
      message_ur: `${count} غیر حاضر طلبہ کے والدین کو چیٹ پر پیغامات ارسال کر دیے گئے۔`,
      type: "SUCCESS",
      category: "ATTENDANCE",
      target_role: "TEACHER",
    });
  };

  // Create Homework
  const handleAddHomework = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser || !selectedClassId) return;

    const todayStr = getTodayDateStr();
    addHomework(currentUser.school_id, selectedClassId, {
      ...hwFormData,
      assigned_date: todayStr,
      due_date: todayStr,
      teacher_id: currentUser.id,
      teacher_name: currentUser.name,
    });

    notify({
      title: "Homework Diary Assigned",
      title_ur: "ہوم ورک ڈائری جاری",
      message: `${hwFormData.subject}: "${hwFormData.title}" posted for ${classesList.find((c) => c.id === selectedClassId)?.name || "Class"}.`,
      message_ur: `نیا ہوم ورک کامیابی سے طلبہ و والدین کو بھیج دیا گیا۔`,
      type: "INFO",
      category: "HOMEWORK",
      target_role: "TEACHER",
    });

    const updated = getHomeworkList(currentUser.school_id, selectedClassId);
    setHomeworkList(updated);
    setHomeworkPage(1);
    setShowHwForm(false);
    const defaultSubject =
      teacherSubjectOptions.prioritized[0]?.name ||
      teacherSubjectOptions.remaining[0]?.name ||
      schoolSubjects[0]?.name ||
      "";
    setHwFormData({
      subject: defaultSubject,
      title: "",
      description: "",
    });
    setHwSuccessNotice(
      isRtl
        ? "✓ ہوم ورک کامیابی سے جاری ہو گیا! والدین کو اطلاع مل گئی ہے۔"
        : "✓ Homework posted successfully! Parents notified via portal."
    );
    setTimeout(() => setHwSuccessNotice(null), 5000);
  };

  // Copy Previous Homework
  const handleCopyPreviousHomework = () => {
    if (homeworkList.length === 0) return;
    const prev = homeworkList[0];
    setHwFormData({
      subject: prev.subject,
      title: prev.title,
      description: prev.description,
    });
    setHwSuccessNotice(`✓ Copied from previous assignment ("${prev.subject}: ${prev.title}"). Adjust details and publish.`);
    setTimeout(() => setHwSuccessNotice(null), 4000);
  };

  // Save Exam Marks
  const handleSaveMarks = () => {
    if (!currentUser || !selectedClassId || !examSubject.trim()) return;

    const list = classStudents.map((st) => ({
      student_id: st.id,
      student_name: st.name,
      roll_no: st.roll_no,
      obtained_marks: Number(marksInputMap[st.id] || 0),
    }));

    saveExamMarksBatch(currentUser.school_id, selectedClassId, examName, examSubject, examTotalMarks, list);
    notify({
      title: "Exam Marks Saved",
      title_ur: "امتحانی نمبرات محفوظ ہو گئے",
      message: `Marks recorded for ${classStudents.length} students in ${examName} (${examSubject}).`,
      message_ur: `امتحانی نمبرات کامیابی سے محفوظ ہو گئے۔`,
      type: "SUCCESS",
      category: "EXAM",
      target_role: "TEACHER",
    });
    setMarksSavedNotice(`✓ Marks saved for all ${classStudents.length} students in ${examName}!`);
    setTimeout(() => setMarksSavedNotice(null), 5000);
  };

  // Live Exam Score Stats
  const examStats = useMemo(() => {
    if (classStudents.length === 0 || examTotalMarks <= 0) {
      return { avgPct: 0, highestScore: 0, lowScoringCount: 0 };
    }
    const defaultMark = Math.min(40, Math.max(0, examTotalMarks));
    let totalMarksObtained = 0;
    let highest = 0;
    let lowCount = 0;

    classStudents.forEach((st) => {
      const val = Math.min(examTotalMarks, Math.max(0, marksInputMap[st.id] ?? defaultMark));
      totalMarksObtained += val;
      if (val > highest) highest = val;
      const pct = (val / examTotalMarks) * 100;
      if (pct < 40) lowCount++;
    });

    const avgPct = Math.round((totalMarksObtained / (classStudents.length * examTotalMarks)) * 100);
    return { avgPct, highestScore: highest, lowScoringCount: lowCount };
  }, [classStudents, marksInputMap, examTotalMarks]);

  const displayedExamStudents = useMemo(() => {
    const defaultMark = Math.min(40, Math.max(0, examTotalMarks));
    if (!filterLowScoringOnly) return classStudents;
    return classStudents.filter((st) => {
      const val = Math.min(examTotalMarks, Math.max(0, marksInputMap[st.id] ?? defaultMark));
      const pct = examTotalMarks > 0 ? (val / examTotalMarks) * 100 : 0;
      return pct < 40;
    });
  }, [classStudents, filterLowScoringOnly, marksInputMap, examTotalMarks]);

  const effectiveHomeworkPage = Math.min(
    homeworkPage,
    Math.max(1, Math.ceil(homeworkList.length / ATTENDANCE_PAGE_SIZE))
  );
  const paginatedHomeworkList = useMemo(() => {
    const start = (effectiveHomeworkPage - 1) * ATTENDANCE_PAGE_SIZE;
    return homeworkList.slice(start, start + ATTENDANCE_PAGE_SIZE);
  }, [homeworkList, effectiveHomeworkPage]);

  const effectiveExamsPage = Math.min(
    examsPage,
    Math.max(1, Math.ceil(displayedExamStudents.length / ATTENDANCE_PAGE_SIZE))
  );
  const paginatedExamStudents = useMemo(() => {
    const start = (effectiveExamsPage - 1) * ATTENDANCE_PAGE_SIZE;
    return displayedExamStudents.slice(start, start + ATTENDANCE_PAGE_SIZE);
  }, [displayedExamStudents, effectiveExamsPage]);

  const effectiveChatStudentsPage = Math.min(
    chatStudentsPage,
    Math.max(1, Math.ceil(classStudents.length / ATTENDANCE_PAGE_SIZE))
  );
  const paginatedChatStudents = useMemo(() => {
    const start = (effectiveChatStudentsPage - 1) * ATTENDANCE_PAGE_SIZE;
    return classStudents.slice(start, start + ATTENDANCE_PAGE_SIZE);
  }, [classStudents, effectiveChatStudentsPage]);

  // Leave Request Detection for all students in class (preserve newest first)
  const studentLeaveMap = useMemo(() => {
    if (!currentUser) return {};
    const allMsgs = getAllTeacherMessages(currentUser.school_id).sort(
      (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
    );
    const map: Record<string, { date: string; noteText: string }> = {};

    allMsgs.forEach((m) => {
      if (m.sender_role === "PARENT" && m.content.includes("[LEAVE / ABSENCE NOTE]") && !map[m.student_id]) {
        const dateMatch = m.content.match(/Date:\s*([^\n\r]+)/i);
        const leaveDate = dateMatch ? dateMatch[1].trim() : "Recent";
        map[m.student_id] = {
          date: leaveDate,
          noteText: m.content,
        };
      }
    });

    return map;
  }, [currentUser, chatMessages, selectedClassId, overviewDataVersion]);

  const handleQuickReply = (replyText: string) => {
    setNewMessageText(replyText);
  };

  // Send Chat Message
  const handleSendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser || !selectedStudentForChat || !newMessageText.trim()) return;

    sendTeacherMessage(currentUser.school_id, selectedStudentForChat.id, selectedStudentForChat.name, newMessageText, "TEACHER");
    notify({
      title: "Message Sent",
      title_ur: "پیغام بھیج دیا گیا",
      message: `Message sent to parent of ${selectedStudentForChat.name}.`,
      message_ur: `طالب علم کے والدین کو میسج بھیج دیا گیا۔`,
      type: "INFO",
      category: "CHAT",
      target_role: "TEACHER",
    });
    setNewMessageText("");
    const updated = getStudentMessages(currentUser.school_id, selectedStudentForChat.id);
    setChatMessages(updated);
  };

  // Staff Check-In & Check-Out Handlers
  const handleTeacherCheckIn = () => {
    if (!currentUser) return;
    const res = teacherCheckIn(currentUser.school_id, currentUser.id);
    if (res.success) {
      setTodayStaffRecord(res.record);
      setTeacherStaffHistory(getStaffAttendanceHistory(currentUser.school_id, currentUser.id));
      notify({
        title: "Staff Check-In Recorded",
        title_ur: "اسٹاف آمد درج ہو گئی",
        message: `Your check-in logged at ${res.record.check_in_time} (Status: ${res.record.status}).`,
        message_ur: `آپ کی آمد کی حاضری درج ہو چکی ہے۔`,
        type: "SUCCESS",
        category: "ATTENDANCE",
        target_role: "TEACHER",
      });
      setCheckInNotice(`✓ ${t.selfCheckInSuccess || "Checked in successfully!"} (${res.record.check_in_time})`);
      setTimeout(() => setCheckInNotice(null), 5000);
    }
  };

  const handleTeacherCheckOut = () => {
    if (!currentUser) return;
    const res = teacherCheckOut(currentUser.school_id, currentUser.id);
    if (res.success) {
      setTodayStaffRecord(res.record);
      setTeacherStaffHistory(getStaffAttendanceHistory(currentUser.school_id, currentUser.id));
      notify({
        title: "Staff Check-Out Recorded",
        title_ur: "اسٹاف روانگی درج ہو گئی",
        message: `Your check-out logged at ${res.record.check_out_time}.`,
        message_ur: `آپ کی روانگی کی حاضری درج ہو چکی ہے۔`,
        type: "SUCCESS",
        category: "ATTENDANCE",
        target_role: "TEACHER",
      });
      setCheckInNotice(`✓ ${t.selfCheckOutSuccess || "Checked out successfully!"} (${res.record.check_out_time})`);
      setTimeout(() => setCheckInNotice(null), 5000);
    }
  };

  const handleLogout = () => {
    logout();
    router.push("/login");
  };

  // ---------------------------------------------------------------------------
  // TEACHER ATTENDANCE HISTORY HELPERS & CALCULATIONS
  // ---------------------------------------------------------------------------
  const formatTeacherAttDate = (dateStr: string) => {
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

  const teacherTodayDateStr = getTodayDateStr();
  const teacherYesterdayDateStr = getPastDateStr(1);
  const teacherCurrentMonthKey = teacherTodayDateStr.slice(0, 7);

  const availableTeacherAttMonths = useMemo(() => {
    const yearPrefix = teacherTodayDateStr.slice(0, 4);
    const monthSet = new Set<string>();
    for (let m = 12; m >= 1; m--) {
      monthSet.add(`${yearPrefix}-${String(m).padStart(2, "0")}`);
    }
    teacherStaffHistory.forEach((r) => {
      if (r.date && r.date.length >= 7) {
        monthSet.add(r.date.slice(0, 7));
      }
    });
    return Array.from(monthSet).sort((a, b) => b.localeCompare(a));
  }, [teacherStaffHistory, teacherTodayDateStr]);

  const formatTeacherMonthLabel = (yearMonth: string) => {
    if (yearMonth === "ALL") return isRtl ? "تمام مہینے" : "All Months";
    try {
      const [y, m] = yearMonth.split("-").map(Number);
      const d = new Date(y, m - 1, 1);
      return d.toLocaleDateString(isRtl ? "ur-PK" : "en-PK", { month: "long", year: "numeric" });
    } catch {
      return yearMonth;
    }
  };

  const selectedTeacherAttDateStr = useMemo(() => {
    if (teacherAttDateMode === "TODAY") return teacherTodayDateStr;
    if (teacherAttDateMode === "YESTERDAY") return teacherYesterdayDateStr;
    if (teacherAttDateMode === "CUSTOM" && teacherAttCalendarDate) return teacherAttCalendarDate;
    return "";
  }, [teacherAttDateMode, teacherAttCalendarDate, teacherTodayDateStr, teacherYesterdayDateStr]);

  const recordsScopedByPeriodForTeacher = useMemo(() => {
    if (selectedTeacherAttDateStr) {
      return teacherStaffHistory.filter((r) => r.date === selectedTeacherAttDateStr);
    }
    if (teacherAttMonthFilter !== "ALL") {
      return teacherStaffHistory.filter((r) => r.date.startsWith(teacherAttMonthFilter));
    }
    return teacherStaffHistory;
  }, [teacherStaffHistory, selectedTeacherAttDateStr, teacherAttMonthFilter]);

  const filteredTeacherStaffHistory = useMemo(() => {
    return recordsScopedByPeriodForTeacher.filter((r) => {
      if (teacherAttStatusFilter !== "ALL" && r.status !== teacherAttStatusFilter) {
        return false;
      }
      return true;
    });
  }, [recordsScopedByPeriodForTeacher, teacherAttStatusFilter]);

  const paginatedTeacherStaffHistory = useMemo(() => {
    const totalPages = Math.max(1, Math.ceil(filteredTeacherStaffHistory.length / ATTENDANCE_PAGE_SIZE));
    const safePage = Math.min(Math.max(1, myAttPage), totalPages);
    const start = (safePage - 1) * ATTENDANCE_PAGE_SIZE;
    return filteredTeacherStaffHistory.slice(start, start + ATTENDANCE_PAGE_SIZE);
  }, [filteredTeacherStaffHistory, myAttPage]);

  useEffect(() => {
    setMyAttPage(1);
  }, [teacherAttMonthFilter, teacherAttStatusFilter, teacherAttDateMode, teacherAttCalendarDate]);

  const filteredClassStudents = useMemo(() => {
    const q = classRollSearchQuery.trim().toLowerCase();
    if (!q) return classStudents;
    return classStudents.filter(
      (st) =>
        st.name.toLowerCase().includes(q) ||
        (st.roll_no || "").toLowerCase().includes(q) ||
        (st.student_id || "").toLowerCase().includes(q)
    );
  }, [classStudents, classRollSearchQuery]);

  const paginatedClassStudents = useMemo(() => {
    const totalPages = Math.max(1, Math.ceil(filteredClassStudents.length / ATTENDANCE_PAGE_SIZE));
    const safePage = Math.min(Math.max(1, classRollPage), totalPages);
    const start = (safePage - 1) * ATTENDANCE_PAGE_SIZE;
    return filteredClassStudents.slice(start, start + ATTENDANCE_PAGE_SIZE);
  }, [filteredClassStudents, classRollPage]);

  useEffect(() => {
    setClassRollPage(1);
  }, [selectedClassId, selectedDate, classRollSearchQuery]);

  const presentCountScoped = recordsScopedByPeriodForTeacher.filter((r) => r.status === "PRESENT").length;
  const lateCountScoped = recordsScopedByPeriodForTeacher.filter((r) => r.status === "LATE").length;
  const absentCountScoped = recordsScopedByPeriodForTeacher.filter((r) => r.status === "ABSENT").length;
  const leaveCountScoped = recordsScopedByPeriodForTeacher.filter((r) => r.status === "ON_LEAVE").length;

  const activeTeacherAttSummary = useMemo(() => {
    const source = teacherAttStatusFilter !== "ALL" ? filteredTeacherStaffHistory : recordsScopedByPeriodForTeacher;
    const total = source.length;
    const present = source.filter((r) => r.status === "PRESENT").length;
    const absent = source.filter((r) => r.status === "ABSENT").length;
    const late = source.filter((r) => r.status === "LATE").length;
    const leave = source.filter((r) => r.status === "ON_LEAVE").length;
    const rate = total > 0 ? Math.round(((present + late) / total) * 100) : 0;
    return { total, present, absent, late, leave, rate };
  }, [teacherAttStatusFilter, filteredTeacherStaffHistory, recordsScopedByPeriodForTeacher]);

  const totalTeacherDays = teacherStaffHistory.length;
  const totalTeacherPresent = teacherStaffHistory.filter((r) => r.status === "PRESENT").length;
  const totalTeacherLate = teacherStaffHistory.filter((r) => r.status === "LATE").length;
  const totalTeacherAbsent = teacherStaffHistory.filter((r) => r.status === "ABSENT").length;
  const totalTeacherLeave = teacherStaffHistory.filter((r) => r.status === "ON_LEAVE").length;
  const teacherAttPercent =
    totalTeacherDays > 0
      ? Math.round(((totalTeacherPresent + totalTeacherLate) / totalTeacherDays) * 100)
      : 0;

  // ---------------------------------------------------------------------------
  // EXECUTIVE TEACHER OVERVIEW — REAL-DATA ERP ANALYTICS & TIMELINE
  // ---------------------------------------------------------------------------
  const teacherTodayWeekdayKey: DayOfWeek = useMemo(() => {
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
  }, []);

  const teacherAssignedClasses = useMemo(() => {
    if (!currentUser || classesList.length === 0) return classesList;
    const teacherNameLower = currentUser.name.trim().toLowerCase();
    const timetableClassIds = new Set(teacherSchedule.map((s) => s.class_id));
    const matched = classesList.filter(
      (cls) =>
        timetableClassIds.has(cls.id) ||
        (cls.class_teacher_name || "").trim().toLowerCase() === teacherNameLower
    );
    return matched.length > 0 ? matched : classesList;
  }, [currentUser, classesList, teacherSchedule]);

  const overviewErpSummary = useMemo(() => {
    if (!currentUser) {
      return {
        assignedClassesCount: 0,
        assignedStudentsCount: 0,
        markedClassesToday: 0,
        rollCallPct: 0,
        firstPendingClassId: "",
        weeklyHomeworkCount: 0,
        totalHomeworkCount: 0,
        examAvgPct: 0,
        examEntriesCount: 0,
        pendingExamClassesCount: 0,
        monthLabel: formatTeacherMonthLabel(teacherCurrentMonthKey),
        monthRate: 0,
        monthPresent: 0,
        monthAbsent: 0,
        monthLate: 0,
        monthTotal: 0,
      };
    }

    const assignedIds = new Set(teacherAssignedClasses.map((c) => c.id));
    const allActiveStudents = getStudents(currentUser.school_id, true);
    const assignedStudents = allActiveStudents.filter((s) => assignedIds.has(s.class_id));

    let markedToday = 0;
    let firstPending = "";
    teacherAssignedClasses.forEach((cls) => {
      const daily = getDailyAttendance(currentUser.school_id, cls.id, teacherTodayDateStr);
      if (Object.keys(daily).length > 0) {
        markedToday++;
      } else if (!firstPending) {
        firstPending = cls.id;
      }
    });

    const rollCallPct =
      teacherAssignedClasses.length > 0
        ? Math.round((markedToday / teacherAssignedClasses.length) * 100)
        : 0;

    const weekCutoff = getPastDateStr(7);
    const schoolHw = getSchoolHomeworkList(currentUser.school_id).filter(
      (h) => assignedIds.has(h.class_id) || h.teacher_id === currentUser.id
    );
    const weeklyHw = schoolHw.filter(
      (h) => (h.assigned_date || h.created_at.slice(0, 10)) >= weekCutoff
    );

    const schoolMarks = getSchoolExamMarks(currentUser.school_id).filter((m) =>
      assignedIds.has(m.class_id)
    );
    const sumObt = schoolMarks.reduce((acc, m) => acc + (Number(m.obtained_marks) || 0), 0);
    const sumTot = schoolMarks.reduce((acc, m) => acc + (Number(m.total_marks) || 0), 0);
    const examAvgPct = sumTot > 0 ? Math.round((sumObt / sumTot) * 100) : 0;
    const gradedClassIds = new Set(schoolMarks.map((m) => m.class_id));
    const pendingExamClassesCount = teacherAssignedClasses.filter(
      (c) => !gradedClassIds.has(c.id)
    ).length;

    const monthRecords = teacherStaffHistory.filter((r) =>
      r.date.startsWith(teacherCurrentMonthKey)
    );
    const scopedStaffRecs = monthRecords.length > 0 ? monthRecords : teacherStaffHistory;
    const mPresent = scopedStaffRecs.filter((r) => r.status === "PRESENT").length;
    const mLate = scopedStaffRecs.filter((r) => r.status === "LATE").length;
    const mAbsent = scopedStaffRecs.filter((r) => r.status === "ABSENT").length;
    const mTotal = scopedStaffRecs.length;
    const monthRate = mTotal > 0 ? Math.round(((mPresent + mLate) / mTotal) * 100) : 0;

    return {
      assignedClassesCount: teacherAssignedClasses.length,
      assignedStudentsCount: assignedStudents.length,
      markedClassesToday: markedToday,
      rollCallPct,
      firstPendingClassId: firstPending,
      weeklyHomeworkCount: weeklyHw.length,
      totalHomeworkCount: schoolHw.length,
      examAvgPct,
      examEntriesCount: schoolMarks.length,
      pendingExamClassesCount,
      monthLabel: formatTeacherMonthLabel(teacherCurrentMonthKey),
      monthRate,
      monthPresent: mPresent,
      monthAbsent: mAbsent,
      monthLate: mLate,
      monthTotal: mTotal,
    };
  }, [
    currentUser,
    teacherAssignedClasses,
    teacherTodayDateStr,
    teacherStaffHistory,
    teacherCurrentMonthKey,
    overviewDataVersion,
    isRtl,
  ]);

  const overviewErpChart = useMemo(() => {
    type BarItem = {
      id: string;
      label: string;
      sublabel: string;
      pct: number;
      hasData: boolean;
      isLow: boolean;
      primaryDetail: string;
      secondaryDetail: string;
      drillTab: "attendance" | "exams";
      drillDate?: string;
      drillSubject?: string;
    };

    if (!currentUser) {
      return { bars: [] as BarItem[], headlinePct: 0, summaryText: "" };
    }

    const scopeIds =
      overviewChartClassId === "ALL"
        ? new Set(teacherAssignedClasses.map((c) => c.id))
        : new Set([overviewChartClassId]);

    if (overviewChartMetric === "exam_performance") {
      const marks = getSchoolExamMarks(currentUser.school_id).filter((m) =>
        scopeIds.has(m.class_id)
      );
      const bySubject = new Map<
        string,
        { obt: number; tot: number; count: number }
      >();
      marks.forEach((m) => {
        const subj = (m.subject || "General").trim();
        const cur = bySubject.get(subj) || { obt: 0, tot: 0, count: 0 };
        cur.obt += Number(m.obtained_marks) || 0;
        cur.tot += Number(m.total_marks) || 0;
        cur.count += 1;
        bySubject.set(subj, cur);
      });

      const bars: BarItem[] = Array.from(bySubject.entries())
        .map(([subj, val]) => {
          const pct = val.tot > 0 ? Math.round((val.obt / val.tot) * 100) : 0;
          return {
            id: subj,
            label: subj.length > 11 ? `${subj.slice(0, 10)}…` : subj,
            sublabel: `${val.count} ${isRtl ? "اندراج" : "scores"}`,
            pct,
            hasData: true,
            isLow: pct < 60,
            primaryDetail: `${subj}: ${pct}% ${isRtl ? "اوسط" : "Average"}`,
            secondaryDetail: `${val.obt}/${val.tot} ${isRtl ? "کل نمبرات" : "total marks"} (${val.count} ${isRtl ? "طلبہ" : "entries"})`,
            drillTab: "exams" as const,
            drillSubject: subj,
          };
        })
        .sort((a, b) => b.pct - a.pct)
        .slice(0, 7);

      const overall =
        bars.length > 0
          ? Math.round(bars.reduce((s, b) => s + b.pct, 0) / bars.length)
          : 0;

      return {
        bars,
        headlinePct: overall,
        summaryText: isRtl
          ? `${bars.length} مضامین کا اوسط اسکور`
          : `Average across ${bars.length} evaluated subjects`,
      };
    }

    const allAttendance = getSchoolAttendanceRecords(currentUser.school_id).filter((r) =>
      scopeIds.has(r.class_id)
    );

    if (overviewChartMetric === "attendance_monthly") {
      const byMonth = new Map<
        string,
        { present: number; late: number; absent: number; leave: number; total: number }
      >();
      allAttendance.forEach((r) => {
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

      const bars: BarItem[] = Array.from(byMonth.entries())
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
            sublabel: String(y),
            pct,
            hasData: stats.total > 0,
            isLow: pct < 75,
            primaryDetail: `${formatTeacherMonthLabel(ym)}: ${pct}%`,
            secondaryDetail: `${stats.present} Present • ${stats.absent} Absent • ${stats.late} Late • ${stats.leave} Leave`,
            drillTab: "attendance" as const,
          };
        });

      const logged = bars.filter((b) => b.hasData);
      const headlinePct =
        logged.length > 0
          ? Math.round(logged.reduce((s, b) => s + b.pct, 0) / logged.length)
          : 0;

      return {
        bars,
        headlinePct,
        summaryText: isRtl
          ? `${logged.length} مہینوں کا حاضری رجحان`
          : `Monthly attendance rate across ${logged.length} month(s)`,
      };
    }

    // Default: Weekly Attendance (last 6 Mon-Sat school dates ending today)
    const schoolDays: string[] = [];
    let offset = 0;
    while (schoolDays.length < 6 && offset < 14) {
      const dateStr = offset === 0 ? teacherTodayDateStr : getPastDateStr(offset);
      const [yy, mm, dd] = dateStr.split("-").map(Number);
      const dt = new Date(yy, mm - 1, dd);
      if (dt.getDay() !== 0) {
        schoolDays.unshift(dateStr);
      }
      offset++;
    }

    const bars: BarItem[] = schoolDays.map((dateStr) => {
      const dayRecs = allAttendance.filter((r) => r.date === dateStr);
      const present = dayRecs.filter((r) => r.status === "PRESENT").length;
      const late = dayRecs.filter((r) => r.status === "LATE").length;
      const absent = dayRecs.filter((r) => r.status === "ABSENT").length;
      const leave = dayRecs.filter((r) => r.status === "LEAVE").length;
      const total = dayRecs.length;
      const pct = total > 0 ? Math.round(((present + late) / total) * 100) : 0;

      const [yy, mm, dd] = dateStr.split("-").map(Number);
      const dt = new Date(yy, mm - 1, dd);
      const dayShort = dt.toLocaleDateString(isRtl ? "ur-PK" : "en-US", { weekday: "short" });
      const dateNum = dt.toLocaleDateString(isRtl ? "ur-PK" : "en-US", { day: "numeric", month: "short" });

      return {
        id: dateStr,
        label: dateStr === teacherTodayDateStr ? (isRtl ? "آج" : "Today") : dayShort,
        sublabel: dateNum,
        pct,
        hasData: total > 0,
        isLow: total > 0 && pct < 75,
        primaryDetail:
          total > 0
            ? `${dateNum}: ${pct}% ${isRtl ? "حاضری" : "Attendance"}`
            : `${dateNum}: ${isRtl ? "رول کال باقی" : "Roll-Call Not Marked"}`,
        secondaryDetail:
          total > 0
            ? `${present} Present • ${absent} Absent • ${late} Late • ${leave} Leave`
            : isRtl
            ? "رول کال درج کرنے کے لیے کلک کریں"
            : "Click below to mark or inspect roll-call for this day",
        drillTab: "attendance" as const,
        drillDate: dateStr,
      };
    });

    const logged = bars.filter((b) => b.hasData);
    const headlinePct =
      logged.length > 0
        ? Math.round(logged.reduce((s, b) => s + b.pct, 0) / logged.length)
        : 0;

    return {
      bars,
      headlinePct,
      summaryText:
        logged.length > 0
          ? isRtl
            ? `گزشتہ ${logged.length} تعلیمی دنوں کی اوسط حاضری`
            : `Average across ${logged.length} logged school day(s) this week`
          : isRtl
          ? "اس ہفتے ابھی حاضری درج نہیں ہوئی"
          : "No roll-call records logged yet for selected scope",
    };
  }, [
    currentUser,
    overviewChartMetric,
    overviewChartClassId,
    teacherAssignedClasses,
    teacherTodayDateStr,
    overviewDataVersion,
    isRtl,
  ]);

  const overviewDaySchedule = useMemo(() => {
    const slots = teacherSchedule
      .filter((s) => s.day_of_week === overviewScheduleDay)
      .sort((a, b) => timeToMinutes(a.start_time) - timeToMinutes(b.start_time));

    const now = new Date();
    const nowMinutes = now.getHours() * 60 + now.getMinutes();
    const isTodaySelected = overviewScheduleDay === teacherTodayWeekdayKey;

    let activeSlotId: string | null = null;
    let nextSlotId: string | null = null;

    if (isTodaySelected) {
      for (const slot of slots) {
        const sMin = timeToMinutes(slot.start_time);
        const eMin = timeToMinutes(slot.end_time);
        if (nowMinutes >= sMin && nowMinutes < eMin) {
          activeSlotId = slot.id;
          break;
        }
        if (!nextSlotId && sMin > nowMinutes) {
          nextSlotId = slot.id;
        }
      }
    }

    return { slots, activeSlotId, nextSlotId, isTodaySelected };
  }, [teacherSchedule, overviewScheduleDay, teacherTodayWeekdayKey]);

  const overviewClassroomPulse = useMemo(() => {
    type PulseItem = {
      id: string;
      kind: "ANNOUNCEMENT" | "PARENT_MSG" | "REMARK";
      title: string;
      preview: string;
      meta: string;
      createdAt: string;
      unread: boolean;
      studentId?: string;
      announcementId?: string;
    };

    if (!currentUser) return [] as PulseItem[];

    const items: PulseItem[] = [];
    const localReadSet = new Set(readAnnouncementIds);
    const assignedIds = new Set(teacherAssignedClasses.map((c) => c.id));
    const allStudents = getStudents(currentUser.school_id, false);
    const assignedStudentMap = new Map(
      allStudents.filter((s) => assignedIds.has(s.class_id)).map((s) => [s.id, s])
    );

    announcements.slice(0, 5).forEach((ann) => {
      items.push({
        id: `ann-${ann.id}`,
        kind: "ANNOUNCEMENT",
        title: ann.title,
        preview: ann.content,
        meta: ann.priority || "NORMAL",
        createdAt: ann.created_at,
        unread: !localReadSet.has(ann.id),
        announcementId: ann.id,
      });
    });

    const parentMsgs = getAllTeacherMessages(currentUser.school_id).filter(
      (m) => m.sender_role === "PARENT" && (assignedStudentMap.has(m.student_id) || allStudents.some((s) => s.id === m.student_id))
    );
    parentMsgs.slice(0, 5).forEach((m) => {
      items.push({
        id: `msg-${m.id}`,
        kind: "PARENT_MSG",
        title: m.student_name || assignedStudentMap.get(m.student_id)?.name || "Parent Message",
        preview: m.content.replace("[LEAVE / ABSENCE NOTE]", "").trim(),
        meta: m.content.includes("[LEAVE / ABSENCE NOTE]")
          ? isRtl ? "رخصت نوٹ" : "Leave Note"
          : isRtl ? "والدین پیغام" : "Parent Chat",
        createdAt: m.created_at,
        unread: false,
        studentId: m.student_id,
      });
    });

    const reports = getStudentReports(currentUser.school_id).filter(
      (r) => r.teacher_id === currentUser.id || assignedStudentMap.has(r.student_id)
    );
    reports.slice(0, 4).forEach((rep) => {
      items.push({
        id: `rep-${rep.id}`,
        kind: "REMARK",
        title: rep.student_name || assignedStudentMap.get(rep.student_id)?.name || "Student Note",
        preview: rep.remarks,
        meta: rep.category,
        createdAt: rep.created_at,
        unread: false,
        studentId: rep.student_id,
      });
    });

    return items
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      .slice(0, 10);
  }, [currentUser, teacherAssignedClasses, announcements, readAnnouncementIds, overviewDataVersion, isRtl]);

  const getStudentRollStripeClass = (status: AttendanceStatus) => {
    switch (status) {
      case "PRESENT":
        return "bg-[#10B981]";
      case "ABSENT":
        return "bg-[#EF4444]";
      case "LATE":
        return "bg-[#F59E0B]";
      case "LEAVE":
        return "bg-[#0284C7]";
      default:
        return "bg-slate-300";
    }
  };

  const getTeacherStaffStripeClass = (status: StaffAttendanceStatus) => {
    switch (status) {
      case "PRESENT":
        return "bg-[#10B981]";
      case "ABSENT":
        return "bg-[#EF4444]";
      case "LATE":
        return "bg-[#F59E0B]";
      case "ON_LEAVE":
        return "bg-[#0284C7]";
      default:
        return "bg-slate-300";
    }
  };

  const renderTeacherStatusBadge = (status: StaffAttendanceStatus) => {
    switch (status) {
      case "PRESENT":
        return (
          <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 inline-flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
            <span>{isRtl ? "حاضر" : "PRESENT"}</span>
          </span>
        );
      case "LATE":
        return (
          <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-50 text-amber-700 border border-amber-200 inline-flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
            <span>{isRtl ? "تاخیر" : "LATE"}</span>
          </span>
        );
      case "ABSENT":
        return (
          <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-rose-50 text-rose-700 border border-rose-200 inline-flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-rose-500" />
            <span>{isRtl ? "غیر حاضر" : "ABSENT"}</span>
          </span>
        );
      case "ON_LEAVE":
        return (
          <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-sky-50 text-sky-700 border border-sky-200 inline-flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-sky-500" />
            <span>{isRtl ? "رخصت" : "ON LEAVE"}</span>
          </span>
        );
      default:
        return null;
    }
  };

  // Calculate quick attendance counts for Class Roll-Call
  const presentCount = Object.values(attendanceMap).filter((s) => s === "PRESENT").length;
  const absentCount = Object.values(attendanceMap).filter((s) => s === "ABSENT").length;
  const lateCount = Object.values(attendanceMap).filter((s) => s === "LATE").length;
  const leaveCount = Object.values(attendanceMap).filter((s) => s === "LEAVE").length;

  const readAnnouncementSet = useMemo(() => new Set(readAnnouncementIds), [readAnnouncementIds]);
  const unreadAnnouncementIds = useMemo(
    () => announcements.filter((a) => !readAnnouncementSet.has(a.id)).map((a) => a.id),
    [announcements, readAnnouncementSet]
  );
  const unreadAnnouncementsCount = unreadAnnouncementIds.length;

  const handleMarkAnnouncementRead = (annId: string) => {
    if (!currentUser) return;
    setReadAnnouncementIds(
      markItemAsRead(currentUser.school_id, currentUser.id, "ANNOUNCEMENT", annId)
    );
  };

  const handleMarkAllAnnouncementsRead = () => {
    if (!currentUser || unreadAnnouncementIds.length === 0) return;
    setReadAnnouncementIds(
      markAllItemsAsRead(currentUser.school_id, currentUser.id, "ANNOUNCEMENT", unreadAnnouncementIds)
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

  useEffect(() => {
    setAnnouncementPage(1);
  }, [announcementFilter, announcementSearch]);

  const teacherNavItems = [
    { id: "overview", label: t.tabOverview || (isRtl ? "اوور ویو اور سمری" : "Overview"), icon: School },
    { id: "attendance", label: isRtl ? "حاضری" : "Attendance", icon: CalendarCheck },
    { id: "homework", label: t.tabHomework || "Homework Diary", icon: BookOpen },
    { id: "timetable", label: t.mySchedule || "My Schedule", icon: Clock },
    { id: "exams", label: t.tabExams || "Exam Marks", icon: Award },
    { id: "messages", label: t.tabChat || "Parent Messages", icon: MessageSquare },
    { id: "announcements", label: isRtl ? "اسکول اعلانات" : "Announcements", icon: Megaphone, badge: unreadAnnouncementsCount > 0 ? unreadAnnouncementsCount : undefined },
    { id: "settings", label: t.tabSettings || "Settings", icon: Settings },
  ];

  const headerExtra = (
    <div className="flex items-center gap-1 sm:gap-2 min-w-0">
      {/* Offline / Online Network Indicator */}
      <button
        type="button"
        onClick={() => setIsOnline(!isOnline)}
        title="Click to toggle simulated offline mode"
        className={`px-2 sm:px-3 py-1.5 rounded-full text-[11px] sm:text-xs font-semibold flex items-center gap-1 border transition-all min-h-[44px] cursor-pointer flex-shrink-0 ${
          isOnline
            ? "bg-emerald-50 text-emerald-700 border-emerald-200"
            : "bg-amber-100 text-amber-800 border-amber-300 animate-pulse"
        }`}
      >
        {isOnline ? (
          <>
            <Wifi className="w-3.5 h-3.5 text-emerald-600 flex-shrink-0" />
            <span className="hidden sm:inline">{isRtl ? "آن لائن" : "Online"}</span>
          </>
        ) : (
          <>
            <WifiOff className="w-3.5 h-3.5 text-amber-700 flex-shrink-0" />
            <span className="hidden xs:inline">{isRtl ? "آف لائن" : "Offline"}</span>
          </>
        )}
      </button>

      {/* Offline Sync Button if items queued */}
      {offlineQueueCount > 0 && (
        <button
          type="button"
          onClick={handleAutoSync}
          className="px-2.5 sm:px-3 py-1.5 rounded-full bg-slate-900 text-white text-[11px] sm:text-xs font-semibold flex items-center gap-1 shadow-2xs hover:bg-slate-800 transition-all flex-shrink-0 min-h-[44px] cursor-pointer"
          title="Sync offline attendance records to cloud"
        >
          <RefreshCw className="w-3.5 h-3.5 text-emerald-400" />
          <span>{isRtl ? `سنک (${offlineQueueCount})` : `Sync (${offlineQueueCount})`}</span>
        </button>
      )}
    </div>
  );

  return (
    <DashboardShell
      currentUser={currentUser}
      schoolName={schoolData?.name || "Beacon Grammar School"}
      schoolCity={schoolData?.city || "Lahore"}
      tenantId={currentUser?.school_id}
      navItems={teacherNavItems}
      activeTab={activeTab}
      onTabChange={(tabId) => setActiveTab(tabId as any)}
      onLogout={handleLogout}
      headerExtra={headerExtra}
    >
      <div className="space-y-4 sm:space-y-6">
        {/* Active Class Selector Card - Render only on class-based non-attendance tabs */}
        {["homework", "exams", "messages"].includes(activeTab) && (
          <div className="bg-white p-3.5 sm:p-4 rounded-2xl border border-slate-200/90 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2 overflow-x-auto whitespace-nowrap scrollbar-none py-1 w-full sm:w-auto">
              <span className="text-[11px] font-bold uppercase text-slate-500 whitespace-nowrap flex-shrink-0 mr-1">
                Active Class:
              </span>
              {classesList.map((cls) => {
                const active = selectedClassId === cls.id;
                return (
                  <button
                    key={cls.id}
                    type="button"
                    onClick={() => setSelectedClassId(cls.id)}
                    className={`px-3.5 py-2 min-h-[38px] rounded-xl text-xs font-bold whitespace-nowrap transition-all flex items-center justify-center flex-shrink-0 ${
                      active
                        ? "bg-[#0B3B2E] text-white shadow-xs"
                        : "bg-white text-slate-700 border border-slate-200 hover:bg-slate-50"
                    }`}
                  >
                    {cls.name} ({cls.section})
                  </button>
                );
              })}
            </div>

            <Link
              href="/dashboard/principal"
              className="text-[11px] font-semibold text-slate-500 hover:text-emerald-700 underline whitespace-nowrap self-end sm:self-center flex-shrink-0"
            >
              Principal View →
            </Link>
          </div>
        )}

        {/* Global Sync Notification */}
        {syncStatusMessage && (
          <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-300 text-emerald-800 text-xs font-semibold flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
            <span>{syncStatusMessage}</span>
          </div>
        )}

        {/* ========================================================================= */}
        {/* TAB 0: EXECUTIVE TEACHER ERP COMMAND CENTER (OVERVIEW)                    */}
        {/* ========================================================================= */}
        {activeTab === "overview" && (() => {
          const hoveredBar =
            overviewHoveredBarIdx !== null && overviewErpChart.bars[overviewHoveredBarIdx]
              ? overviewErpChart.bars[overviewHoveredBarIdx]
              : overviewErpChart.bars.length > 0
              ? overviewErpChart.bars[overviewErpChart.bars.length - 1]
              : null;

          const dayPillLabels: { id: DayOfWeek; en: string; ur: string }[] = [
            { id: "MON", en: "Mon", ur: "پیر" },
            { id: "TUE", en: "Tue", ur: "منگل" },
            { id: "WED", en: "Wed", ur: "بدھ" },
            { id: "THU", en: "Thu", ur: "جمعرات" },
            { id: "FRI", en: "Fri", ur: "جمعہ" },
            { id: "SAT", en: "Sat", ur: "ہفتہ" },
          ];

          const handleDrillFromBar = (bar: (typeof overviewErpChart.bars)[number]) => {
            if (overviewChartClassId !== "ALL") {
              setSelectedClassId(overviewChartClassId);
            } else if (teacherAssignedClasses.length > 0 && !selectedClassId) {
              setSelectedClassId(teacherAssignedClasses[0].id);
            }
            if (bar.drillTab === "exams") {
              if (bar.drillSubject) setExamSubject(bar.drillSubject);
              setActiveTab("exams");
              return;
            }
            if (bar.drillDate) {
              setSelectedDate(bar.drillDate);
            }
            setAttendanceViewMode("class");
            setActiveTab("attendance");
          };

          const handleOpenPulseStudent = (studentId?: string, openChat?: boolean) => {
            if (!currentUser || !studentId) return;
            const st = getStudents(currentUser.school_id, false).find((s) => s.id === studentId);
            if (!st) return;
            if (openChat) {
              setSelectedClassId(st.class_id);
              setSelectedStudentForChat(st);
              setActiveTab("messages");
            } else {
              setProfileModalInitialTab("reports");
              setSelectedStudentForProfile(st);
            }
          };

          return (
            <div className="space-y-5 sm:space-y-6">
              {/* Executive Command Header + Integrated Self Check-In Bar */}
              <div className="p-4 sm:p-5 rounded-2xl bg-white border border-slate-200/80 shadow-[0_8px_30px_rgb(0,0,0,0.03)] flex flex-col xl:flex-row xl:items-center justify-between gap-4">
                <div className="flex items-center gap-3.5 min-w-0">
                  {currentUser?.avatar_url ? (
                    <img
                      src={currentUser.avatar_url}
                      alt={currentUser?.name || "Teacher"}
                      className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl object-cover border-2 border-[#10B981]/40 shadow-2xs flex-shrink-0"
                    />
                  ) : (
                    <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl bg-gradient-to-br from-[#064E3B] to-[#047857] text-emerald-100 flex items-center justify-center font-extrabold text-lg sm:text-xl shadow-sm flex-shrink-0">
                      {currentUser?.name?.charAt(0) || "T"}
                    </div>
                  )}

                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h1 className="text-lg sm:text-2xl font-extrabold text-slate-900 tracking-tight truncate">
                        {currentUser?.name || (isRtl ? "استاد" : "Teacher")}
                      </h1>
                      <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider bg-emerald-50 text-[#064E3B] border border-emerald-200">
                        {isRtl ? "فیکلٹی کمانڈ سینٹر" : "Faculty Command"}
                      </span>
                    </div>
                    <div className="text-xs text-slate-500 mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5">
                      <span className="font-medium text-slate-700">
                        {schoolData?.name || "Beacon Grammar School"}
                      </span>
                      <span>•</span>
                      <span>{formatTeacherAttDate(teacherTodayDateStr)}</span>
                      <span>•</span>
                      <span className="font-semibold text-[#047857]">
                        {todayStaffRecord?.check_in_time
                          ? `${isRtl ? "چیک ان:" : "Checked in"} ${todayStaffRecord.check_in_time}`
                          : isRtl
                          ? "چیک ان زیر التواء"
                          : "Gate Check-In Pending"}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Primary Command Actions + 1-Tap Staff Check-In/Out */}
                <div className="flex flex-wrap items-center gap-2">
                  {!todayStaffRecord?.check_in_time ? (
                    <button
                      type="button"
                      onClick={handleTeacherCheckIn}
                      className="px-3.5 py-2 min-h-[44px] rounded-xl text-xs font-bold bg-emerald-50 hover:bg-emerald-100 text-[#064E3B] border border-emerald-200 flex items-center gap-1.5 cursor-pointer transition-all"
                    >
                      <LogIn className="w-3.5 h-3.5 text-[#047857]" />
                      <span>{t.checkInNow || (isRtl ? "چیک ان کریں" : "Check-In")}</span>
                    </button>
                  ) : !todayStaffRecord?.check_out_time ? (
                    <button
                      type="button"
                      onClick={handleTeacherCheckOut}
                      className="px-3.5 py-2 min-h-[44px] rounded-xl text-xs font-bold bg-slate-900 hover:bg-slate-800 text-white flex items-center gap-1.5 cursor-pointer transition-all"
                    >
                      <LogOut className="w-3.5 h-3.5 text-[#10B981]" />
                      <span>{t.checkOutNow || (isRtl ? "چیک آؤٹ" : "Check-Out")}</span>
                    </button>
                  ) : (
                    <span className="px-3 py-2 min-h-[44px] rounded-xl text-xs font-bold bg-emerald-50 text-[#064E3B] border border-emerald-200 inline-flex items-center gap-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#10B981]" />
                      <span>{isRtl ? "شفٹ مکمل" : "Shift Done"}</span>
                    </span>
                  )}

                  <button
                    type="button"
                    onClick={() => {
                      if (overviewErpSummary.firstPendingClassId) {
                        setSelectedClassId(overviewErpSummary.firstPendingClassId);
                      }
                      setSelectedDate(teacherTodayDateStr);
                      setAttendanceViewMode("class");
                      setActiveTab("attendance");
                    }}
                    className="px-4 py-2 min-h-[44px] rounded-xl text-xs font-bold bg-[#064E3B] hover:bg-[#047857] text-white shadow-xs transition-all flex items-center gap-1.5 cursor-pointer"
                  >
                    <CalendarCheck className="w-3.5 h-3.5 text-emerald-300" />
                    <span>{isRtl ? "رول کال لیں" : "Take Roll-Call"}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setShowHwForm(true);
                      setActiveTab("homework");
                    }}
                    className="px-3.5 py-2 min-h-[44px] rounded-xl text-xs font-bold bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 transition-all flex items-center gap-1.5 cursor-pointer"
                  >
                    <BookOpen className="w-3.5 h-3.5 text-[#047857]" />
                    <span>{isRtl ? "ہوم ورک پوسٹ" : "Post Homework"}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setActiveTab("exams")}
                    className="px-3.5 py-2 min-h-[44px] rounded-xl text-xs font-bold bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 transition-all flex items-center gap-1.5 cursor-pointer"
                  >
                    <Award className="w-3.5 h-3.5 text-[#047857]" />
                    <span>{isRtl ? "نمبرات درج کریں" : "Enter Marks"}</span>
                  </button>
                </div>
              </div>

              {/* Teacher Check-in Notice Alert if active */}
              {checkInNotice && (
                <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-300 text-emerald-900 text-xs font-semibold flex items-center justify-between gap-2 shadow-2xs">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-[#047857] flex-shrink-0" />
                    <span>{checkInNotice}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setCheckInNotice(null)}
                    className="text-emerald-800 hover:text-emerald-950 text-xs font-bold cursor-pointer px-2 py-1"
                  >
                    ✕
                  </button>
                </div>
              )}

              {/* 1. Signature Emerald Hero KPI & 4-Card ERP Metrics Row */}
              <div className="grid grid-cols-2 xl:grid-cols-4 gap-3.5 sm:gap-4">
                {/* Card 1: Lead Emerald Hero Card — Assigned Classes & Students */}
                <button
                  type="button"
                  onClick={() => {
                    setAttendanceViewMode("class");
                    setActiveTab("attendance");
                  }}
                  className="p-4 sm:p-5 rounded-2xl bg-gradient-to-br from-[#064E3B] via-[#054434] to-[#047857] text-white shadow-lg shadow-emerald-950/10 hover:-translate-y-0.5 hover:shadow-xl transition-all text-start cursor-pointer flex flex-col justify-between group"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-200/90">
                      {isRtl ? "تفویض شدہ کلاسز" : "Assigned Classes"}
                    </span>
                    <div className="w-8 h-8 rounded-xl bg-white/15 border border-white/15 text-emerald-200 flex items-center justify-center flex-shrink-0">
                      <GraduationCap className="w-4 h-4" />
                    </div>
                  </div>

                  <div className="mt-3 flex items-baseline gap-2.5 flex-wrap">
                    <span className="text-2xl sm:text-3xl font-extrabold tracking-tight tabular-nums text-white">
                      {overviewErpSummary.assignedStudentsCount}
                    </span>
                    <span className="text-xs font-semibold text-emerald-100/90">
                      {isRtl ? "طلبہ" : "Students"}
                    </span>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#10B981]/25 text-emerald-100 border border-[#10B981]/40 tabular-nums">
                      {overviewErpSummary.assignedClassesCount}{" "}
                      {isRtl
                        ? "کلاسز"
                        : overviewErpSummary.assignedClassesCount === 1
                        ? "Class"
                        : "Classes"}
                    </span>
                  </div>

                  <div className="mt-3 pt-2.5 border-t border-white/15 flex items-center justify-between text-[11px] font-semibold text-emerald-100/90">
                    <span className="truncate">
                      {teacherAssignedClasses
                        .slice(0, 2)
                        .map((c) => `${c.name} (${c.section})`)
                        .join(", ")}
                    </span>
                    <span className="inline-flex items-center gap-0.5 text-emerald-200 group-hover:translate-x-0.5 rtl:group-hover:-translate-x-0.5 transition-transform flex-shrink-0">
                      <span>{isRtl ? "رول کال" : "Roll-Call"}</span>
                      <ChevronRight className="w-3.5 h-3.5 rtl:rotate-180" />
                    </span>
                  </div>
                </button>

                {/* Card 2: Today's Roll-Call Status */}
                <div className="p-4 sm:p-5 rounded-2xl bg-white border border-slate-200/80 shadow-[0_8px_30px_rgb(0,0,0,0.03)] hover:border-emerald-300 transition-all flex flex-col justify-between">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                      {isRtl ? "آج کی رول کال" : "Today's Roll-Call"}
                    </span>
                    <div className="w-8 h-8 rounded-xl bg-emerald-50 text-[#047857] flex items-center justify-center flex-shrink-0">
                      <CalendarCheck className="w-4 h-4" />
                    </div>
                  </div>

                  <div className="mt-3 flex items-baseline gap-2 flex-wrap">
                    <span className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight tabular-nums">
                      {overviewErpSummary.markedClassesToday}/{overviewErpSummary.assignedClassesCount}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[11px] font-bold border tabular-nums ${
                        overviewErpSummary.rollCallPct === 100
                          ? "bg-emerald-50 text-[#064E3B] border-emerald-200"
                          : "bg-amber-50 text-amber-800 border-amber-200"
                      }`}
                    >
                      {overviewErpSummary.rollCallPct}%
                    </span>
                  </div>

                  <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center justify-between gap-2">
                    <span className="text-[11px] text-slate-500 font-medium truncate">
                      {overviewErpSummary.firstPendingClassId
                        ? isRtl
                          ? "کلاس رول کال باقی ہے"
                          : `${
                              overviewErpSummary.assignedClassesCount -
                              overviewErpSummary.markedClassesToday
                            } pending today`
                        : isRtl
                        ? "تمام کلاسز مکمل"
                        : "All classes marked"}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        if (overviewErpSummary.firstPendingClassId) {
                          setSelectedClassId(overviewErpSummary.firstPendingClassId);
                        }
                        setSelectedDate(teacherTodayDateStr);
                        setAttendanceViewMode("class");
                        setActiveTab("attendance");
                      }}
                      className="px-2.5 py-1.5 min-h-[36px] rounded-lg bg-[#064E3B] hover:bg-[#047857] text-white text-[11px] font-bold flex items-center gap-1 cursor-pointer flex-shrink-0 transition-colors"
                    >
                      <span>
                        {overviewErpSummary.firstPendingClassId
                          ? isRtl
                            ? "ابھی لیں"
                            : "Mark Now"
                          : isRtl
                          ? "دیکھیں"
                          : "Inspect"}
                      </span>
                    </button>
                  </div>
                </div>

                {/* Card 3: Homework & Assessments */}
                <div className="p-4 sm:p-5 rounded-2xl bg-white border border-slate-200/80 shadow-[0_8px_30px_rgb(0,0,0,0.03)] hover:border-emerald-300 transition-all flex flex-col justify-between">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                      {isRtl ? "ہوم ورک اور امتحانات" : "Homework & Exams"}
                    </span>
                    <div className="w-8 h-8 rounded-xl bg-emerald-50 text-[#047857] flex items-center justify-center flex-shrink-0">
                      <BookOpen className="w-4 h-4" />
                    </div>
                  </div>

                  <div className="mt-3 flex items-baseline gap-2.5 flex-wrap">
                    <span className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight tabular-nums">
                      {overviewErpSummary.weeklyHomeworkCount}
                    </span>
                    <span className="text-xs font-medium text-slate-500">
                      {isRtl ? "اس ہفتے ڈائری" : "this week"}
                    </span>
                    <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-emerald-50 text-[#047857] border border-emerald-200 tabular-nums">
                      {isRtl ? `اوسط ${overviewErpSummary.examAvgPct}%` : `Exam ${overviewErpSummary.examAvgPct}%`}
                    </span>
                  </div>

                  <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center justify-between gap-2 text-[11px] font-bold">
                    <button
                      type="button"
                      onClick={() => setActiveTab("homework")}
                      className="text-[#064E3B] hover:underline cursor-pointer"
                    >
                      {isRtl ? "ہوم ورک ←" : "Diary →"}
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveTab("exams")}
                      className="text-slate-600 hover:text-[#064E3B] hover:underline cursor-pointer tabular-nums"
                    >
                      {overviewErpSummary.pendingExamClassesCount > 0
                        ? isRtl
                          ? `${overviewErpSummary.pendingExamClassesCount} کلاس نمبرات باقی`
                          : `${overviewErpSummary.pendingExamClassesCount} Marks Pending`
                        : isRtl
                        ? "نمبرات مکمل ←"
                        : `${overviewErpSummary.examEntriesCount} Marks →`}
                    </button>
                  </div>
                </div>

                {/* Card 4: My Attendance (Current Month) */}
                <button
                  type="button"
                  onClick={() => {
                    setTeacherAttMonthFilter(teacherCurrentMonthKey);
                    setTeacherAttStatusFilter("ALL");
                    setAttendanceViewMode("personal");
                    setActiveTab("attendance");
                  }}
                  className="p-4 sm:p-5 rounded-2xl bg-white border border-slate-200/80 shadow-[0_8px_30px_rgb(0,0,0,0.03)] hover:border-emerald-300 transition-all text-start cursor-pointer flex flex-col justify-between group"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 truncate">
                      {isRtl ? "میری حاضری" : `My Attendance (${overviewErpSummary.monthLabel.split(" ")[0]})`}
                    </span>
                    <div className="w-8 h-8 rounded-xl bg-emerald-50 text-[#047857] flex items-center justify-center flex-shrink-0">
                      <UserCheck className="w-4 h-4" />
                    </div>
                  </div>

                  <div className="mt-3 flex items-baseline gap-2 flex-wrap">
                    <span className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight tabular-nums">
                      {overviewErpSummary.monthRate}%
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                        todayStaffRecord?.status === "PRESENT"
                          ? "bg-emerald-50 text-[#064E3B] border-emerald-200"
                          : todayStaffRecord?.status === "LATE"
                          ? "bg-amber-50 text-amber-800 border-amber-200"
                          : "bg-slate-100 text-slate-600 border-slate-200"
                      }`}
                    >
                      {todayStaffRecord?.check_in_time
                        ? todayStaffRecord.check_in_time
                        : isRtl
                        ? "چیک ان باقی"
                        : "Not Checked In"}
                    </span>
                  </div>

                  <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center justify-between gap-2 text-[11px] tabular-nums">
                    <div className="flex items-center gap-1.5 font-semibold">
                      <span className="text-[#047857]">P:{overviewErpSummary.monthPresent}</span>
                      <span className="text-slate-300">•</span>
                      <span className="text-rose-600">A:{overviewErpSummary.monthAbsent}</span>
                      <span className="text-slate-300">•</span>
                      <span className="text-amber-600">L:{overviewErpSummary.monthLate}</span>
                    </div>
                    <span className="font-bold text-[#064E3B] inline-flex items-center gap-0.5 group-hover:translate-x-0.5 rtl:group-hover:-translate-x-0.5 transition-transform">
                      <span>{isRtl ? "لاگ" : "Log"}</span>
                      <ChevronRight className="w-3.5 h-3.5 rtl:rotate-180" />
                    </span>
                  </div>
                </button>
              </div>

              {/* 2 & 3. Main ERP Command Grid: Centerpiece Analytics Chart + Right Schedule & Pulse */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
                {/* LEFT / PRIMARY COLUMN: Interactive ERP Analytics Chart */}
                <div className="lg:col-span-7 xl:col-span-8 bg-white rounded-2xl border border-slate-200/80 shadow-[0_8px_30px_rgb(0,0,0,0.03)] p-4 sm:p-6 space-y-5">
                  {/* Chart Header & Filters */}
                  <div className="flex flex-col gap-3.5 border-b border-slate-100 pb-4">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="space-y-0.5">
                        <div className="flex items-center gap-2">
                          <div className="w-8 h-8 rounded-xl bg-emerald-50 text-[#064E3B] flex items-center justify-center flex-shrink-0">
                            <BarChart3 className="w-4 h-4" />
                          </div>
                          <h2 className="text-base sm:text-lg font-extrabold text-slate-900 tracking-tight">
                            {overviewChartMetric === "exam_performance"
                              ? isRtl
                                ? "مضامین کے امتحانی نتائج کا تجزیہ"
                                : "Subject Exam Performance"
                              : isRtl
                              ? "کلاس حاضری کا تجزیہ"
                              : "Class Attendance Intelligence"}
                          </h2>
                        </div>
                        <p className="text-xs text-slate-500">{overviewErpChart.summaryText}</p>
                      </div>

                      {/* Headline Live Metric Pill */}
                      <div className="flex items-center gap-2 self-start sm:self-auto">
                        <div className="px-3.5 py-2 rounded-xl bg-emerald-50 border border-emerald-200/80 flex items-center gap-2">
                          <TrendingUp className="w-4 h-4 text-[#047857]" />
                          <span className="text-xs font-bold text-[#064E3B] tabular-nums">
                            {overviewErpChart.headlinePct}%{" "}
                            {isRtl ? "اوسط" : "Average"}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Interactive Controls: Metric Switcher + Class Dropdown */}
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                      <div className="flex flex-wrap items-center gap-1.5 p-1 rounded-xl bg-slate-100 border border-slate-200/70">
                        {[
                          {
                            id: "attendance_weekly" as const,
                            label: isRtl ? "ہفتہ وار حاضری" : "Weekly Attendance",
                          },
                          {
                            id: "attendance_monthly" as const,
                            label: isRtl ? "ماہانہ حاضری" : "Monthly Trend",
                          },
                          {
                            id: "exam_performance" as const,
                            label: isRtl ? "امتحانی کارکردگی" : "Subject Exam Scores",
                          },
                        ].map((mode) => {
                          const active = overviewChartMetric === mode.id;
                          return (
                            <button
                              key={mode.id}
                              type="button"
                              onClick={() => {
                                setOverviewChartMetric(mode.id);
                                setOverviewHoveredBarIdx(null);
                              }}
                              className={`px-3 py-2 min-h-[44px] rounded-lg text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                                active
                                  ? "bg-[#064E3B] text-white shadow-2xs"
                                  : "text-slate-600 hover:text-slate-900"
                              }`}
                            >
                              {mode.label}
                            </button>
                          );
                        })}
                      </div>

                      <div className="relative flex-shrink-0">
                        <select
                          value={overviewChartClassId}
                          onChange={(e) => {
                            setOverviewChartClassId(e.target.value);
                            setOverviewHoveredBarIdx(null);
                          }}
                          aria-label={isRtl ? "کلاس فلٹر" : "Filter chart by class"}
                          className="w-full sm:w-52 appearance-none ps-3.5 pe-9 py-2 min-h-[44px] rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#064E3B]/20 cursor-pointer"
                        >
                          <option value="ALL">
                            {isRtl ? "تمام تفویض شدہ کلاسز" : "All My Classes"}
                          </option>
                          {teacherAssignedClasses.map((cls) => (
                            <option key={cls.id} value={cls.id}>
                              {cls.name} ({cls.section})
                            </option>
                          ))}
                        </select>
                        <ChevronDown className="w-4 h-4 text-slate-400 absolute right-3 rtl:right-auto rtl:left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                      </div>
                    </div>
                  </div>

                  {/* Interactive Hover / Tap Inspection Banner */}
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
                        onClick={() => handleDrillFromBar(hoveredBar)}
                        className="px-3 py-1.5 min-h-[38px] rounded-lg bg-[#064E3B] hover:bg-[#047857] text-white text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer self-start sm:self-auto flex-shrink-0 transition-colors"
                      >
                        <span>
                          {hoveredBar.drillTab === "exams"
                            ? isRtl
                              ? "نمبرات کھولیں"
                              : "Open Exam Marks"
                            : isRtl
                            ? "حاضری دیکھیں"
                            : "Inspect Attendance"}
                        </span>
                        <ArrowRight className="w-3 h-3 rtl:rotate-180" />
                      </button>
                    </div>
                  )}

                  {/* Lightweight Responsive CSS/Flex Rounded Vertical Bar Chart */}
                  {overviewErpChart.bars.length === 0 ? (
                    <div className="py-12 text-center space-y-2.5 bg-slate-50/70 rounded-2xl border border-dashed border-slate-200">
                      <BarChart3 className="w-9 h-9 text-slate-300 mx-auto" />
                      <div className="text-xs font-bold text-slate-700">
                        {isRtl
                          ? "منتخب فلٹر کے لیے ابھی تک کوئی ریکارڈ موجود نہیں"
                          : "No data recorded yet for the selected metric and class"}
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          setActiveTab(
                            overviewChartMetric === "exam_performance" ? "exams" : "attendance"
                          )
                        }
                        className="px-4 py-2 min-h-[44px] rounded-xl bg-[#064E3B] text-white text-xs font-bold cursor-pointer"
                      >
                        {overviewChartMetric === "exam_performance"
                          ? isRtl
                            ? "نمبرات درج کریں"
                            : "Record Exam Marks"
                          : isRtl
                          ? "رول کال شروع کریں"
                          : "Take Daily Roll-Call"}
                      </button>
                    </div>
                  ) : (
                    <div className="relative pt-5">
                      {/* Horizontal Dashed Percentage Gridlines + Y-axis labels */}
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
                            {/* Plot Area (Exact Fixed Height for 100% Gridline Alignment) */}
                            <div className="relative h-48 sm:h-52">
                              {/* Dashed gridlines */}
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

                              {/* Vertical Rounded Bars */}
                              <div className="relative z-10 h-full flex items-end justify-between gap-2 sm:gap-3.5 px-1 sm:px-3">
                                {overviewErpChart.bars.map((bar, idx) => {
                                  const isSelected =
                                    overviewHoveredBarIdx === idx ||
                                    (overviewHoveredBarIdx === null &&
                                      idx === overviewErpChart.bars.length - 1);
                                  const barHeightPct = bar.hasData ? Math.max(8, bar.pct) : 5;
                                  const barColorClass = !bar.hasData
                                    ? "bg-slate-200 border border-dashed border-slate-300"
                                    : bar.isLow
                                    ? "bg-gradient-to-t from-amber-600 to-amber-400"
                                    : "bg-gradient-to-t from-[#064E3B] via-[#047857] to-[#10B981]";

                                  return (
                                    <button
                                      key={bar.id}
                                      type="button"
                                      onMouseEnter={() => setOverviewHoveredBarIdx(idx)}
                                      onFocus={() => setOverviewHoveredBarIdx(idx)}
                                      onClick={() => setOverviewHoveredBarIdx(idx)}
                                      onDoubleClick={() => handleDrillFromBar(bar)}
                                      className="group flex-1 min-w-[40px] h-full flex flex-col justify-end items-center cursor-pointer focus:outline-none relative"
                                      aria-label={`${bar.primaryDetail}. ${bar.secondaryDetail}`}
                                    >
                                      {/* Value Badge directly above Bar */}
                                      <span
                                        className={`text-[11px] font-extrabold tabular-nums mb-1 transition-all ${
                                          isSelected
                                            ? "text-[#064E3B] scale-105"
                                            : "text-slate-600 group-hover:text-[#064E3B]"
                                        }`}
                                      >
                                        {bar.hasData ? `${bar.pct}%` : "—"}
                                      </span>

                                      {/* Rounded Bar */}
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

                            {/* X-Axis Labels Row */}
                            <div className="flex items-start justify-between gap-2 sm:gap-3.5 px-1 sm:px-3 pt-2">
                              {overviewErpChart.bars.map((bar, idx) => {
                                const isSelected =
                                  overviewHoveredBarIdx === idx ||
                                  (overviewHoveredBarIdx === null &&
                                    idx === overviewErpChart.bars.length - 1);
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

                {/* RIGHT / SECONDARY COLUMN: Teaching Schedule + Classroom Pulse */}
                <div className="lg:col-span-5 xl:col-span-4 space-y-5">
                  {/* Interactive Week Strip & Teaching Schedule */}
                  <div className="bg-white rounded-2xl border border-slate-200/80 shadow-[0_8px_30px_rgb(0,0,0,0.03)] p-4 sm:p-5 space-y-4">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <h3 className="font-extrabold text-slate-900 text-sm sm:text-base flex items-center gap-2">
                          <Clock className="w-4 h-4 text-[#047857]" />
                          <span>
                            {overviewScheduleDay === teacherTodayWeekdayKey
                              ? isRtl
                                ? "آج کا تدریسی شیڈول"
                                : "Today's Teaching Schedule"
                              : isRtl
                              ? "ہفتہ وار ٹائم ٹیبل"
                              : "Teaching Schedule"}
                          </span>
                        </h3>
                        <p className="text-[11px] text-slate-500 mt-0.5 tabular-nums">
                          {overviewDaySchedule.slots.length}{" "}
                          {isRtl
                            ? "تفویض شدہ پیریڈز"
                            : overviewDaySchedule.slots.length === 1
                            ? "period scheduled"
                            : "periods scheduled"}
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() => setActiveTab("timetable")}
                        className="text-[11px] font-bold text-[#064E3B] hover:underline cursor-pointer flex-shrink-0"
                      >
                        {isRtl ? "مکمل شیڈول ←" : "Full Timetable →"}
                      </button>
                    </div>

                    {/* Interactive Mon-Sat Week Strip */}
                    <div className="grid grid-cols-6 gap-1.5">
                      {dayPillLabels.map((d) => {
                        const isSelected = overviewScheduleDay === d.id;
                        const isToday = teacherTodayWeekdayKey === d.id;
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

                    {/* Period Timeline Rows */}
                    {overviewDaySchedule.slots.length === 0 ? (
                      <div className="py-7 px-4 rounded-xl bg-slate-50 border border-dashed border-slate-200 text-center space-y-1">
                        <Clock className="w-6 h-6 text-slate-300 mx-auto" />
                        <p className="text-xs font-semibold text-slate-600">
                          {isRtl
                            ? "اس دن کوئی پیریڈ تفویض نہیں ہے۔"
                            : "No teaching periods scheduled for this day."}
                        </p>
                      </div>
                    ) : (
                      <div className="space-y-2.5 max-h-[340px] overflow-y-auto pe-0.5">
                        {overviewDaySchedule.slots.map((slot) => {
                          const matchedPeriod = resolvePeriodForSlot(schoolPeriods, slot);
                          const periodLabel = slot.period_label || matchedPeriod?.label;
                          const isActiveNow = overviewDaySchedule.activeSlotId === slot.id;
                          const isNextUp = overviewDaySchedule.nextSlotId === slot.id;

                          return (
                            <div
                              key={slot.id}
                              className={`p-3 rounded-xl border transition-all space-y-2.5 ${
                                isActiveNow
                                  ? "bg-emerald-50/90 border-[#10B981] shadow-xs"
                                  : isNextUp
                                  ? "bg-[#F8FAFC] border-emerald-200"
                                  : "bg-slate-50/70 border-slate-200/80 hover:border-emerald-200"
                              }`}
                            >
                              <div className="flex items-start justify-between gap-2">
                                <div className="min-w-0 space-y-1">
                                  <div className="flex items-center gap-1.5 flex-wrap">
                                    {periodLabel && (
                                      <span className="px-2 py-0.5 rounded-md bg-slate-900 text-white text-[10px] font-bold">
                                        {periodLabel}
                                      </span>
                                    )}
                                    {isActiveNow && (
                                      <span className="px-2 py-0.5 rounded-full bg-[#10B981] text-white text-[10px] font-extrabold inline-flex items-center gap-1">
                                        <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
                                        <span>{isRtl ? "جاری" : "LIVE"}</span>
                                      </span>
                                    )}
                                    {!isActiveNow && isNextUp && (
                                      <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-[#064E3B] border border-emerald-300 text-[10px] font-bold">
                                        {isRtl ? "اگلا" : "NEXT"}
                                      </span>
                                    )}
                                  </div>
                                  <div className="font-extrabold text-slate-900 text-xs sm:text-sm truncate">
                                    {slot.subject}
                                  </div>
                                  <div className="text-[11px] text-slate-600">
                                    {slot.class_name} ({slot.section || "A"})
                                  </div>
                                </div>

                                <span className="text-[11px] font-mono font-bold text-[#064E3B] bg-white px-2 py-1 rounded-lg border border-emerald-200 whitespace-nowrap flex-shrink-0 tabular-nums">
                                  {formatTime12h(slot.start_time)}
                                </span>
                              </div>

                              {/* 1-Tap Period Shortcuts */}
                              <div className="flex items-center gap-1.5 pt-1 border-t border-slate-200/70">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setSelectedClassId(slot.class_id);
                                    setSelectedDate(teacherTodayDateStr);
                                    setAttendanceViewMode("class");
                                    setActiveTab("attendance");
                                  }}
                                  className="flex-1 px-2.5 py-1.5 min-h-[36px] rounded-lg bg-white hover:bg-[#064E3B] text-[#064E3B] hover:text-white border border-emerald-200 text-[11px] font-bold transition-colors cursor-pointer"
                                >
                                  {isRtl ? "رول کال" : "Roll-Call"}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setSelectedClassId(slot.class_id);
                                    setHwFormData((prev) => ({
                                      ...prev,
                                      subject: slot.subject,
                                    }));
                                    setShowHwForm(true);
                                    setActiveTab("homework");
                                  }}
                                  className="flex-1 px-2.5 py-1.5 min-h-[36px] rounded-lg bg-white hover:bg-slate-900 text-slate-700 hover:text-white border border-slate-200 text-[11px] font-bold transition-colors cursor-pointer"
                                >
                                  {isRtl ? "ہوم ورک" : "Homework"}
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  {/* Recent Notices & Classroom Pulse (Max 10 Items) */}
                  <div className="bg-white rounded-2xl border border-slate-200/80 shadow-[0_8px_30px_rgb(0,0,0,0.03)] p-4 sm:p-5 space-y-3.5">
                    <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-3">
                      <div>
                        <h3 className="font-extrabold text-slate-900 text-sm sm:text-base flex items-center gap-2">
                          <Sparkles className="w-4 h-4 text-[#047857]" />
                          <span>{isRtl ? "تازہ نوٹس اور کلاس اپ ڈیٹس" : "Notices & Classroom Pulse"}</span>
                        </h3>
                        <p className="text-[11px] text-slate-500 mt-0.5">
                          {unreadAnnouncementsCount > 0
                            ? isRtl
                              ? `${unreadAnnouncementsCount} غیر پڑھے گئے اعلانات`
                              : `${unreadAnnouncementsCount} unread announcement(s)`
                            : isRtl
                            ? "اسکول سرکلر اور والدین کے پیغامات"
                            : "Latest school circulars & parent updates"}
                        </p>
                      </div>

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
                          onClick={() => setActiveTab("messages")}
                          className="text-slate-600 hover:text-[#064E3B] hover:underline cursor-pointer"
                        >
                          {isRtl ? "چیٹ" : "Chat"}
                        </button>
                      </div>
                    </div>

                    {overviewClassroomPulse.length === 0 ? (
                      <div className="py-8 text-center text-xs text-slate-400">
                        {isRtl
                          ? "ابھی تک کوئی نیا اعلان یا پیغام نہیں ہے۔"
                          : "No recent notices or parent updates yet."}
                      </div>
                    ) : (
                      <div className="divide-y divide-slate-100 max-h-[380px] overflow-y-auto">
                        {overviewClassroomPulse.map((item) => (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => {
                              if (item.kind === "ANNOUNCEMENT") {
                                if (item.announcementId) {
                                  handleMarkAnnouncementRead(item.announcementId);
                                }
                                setActiveTab("announcements");
                              } else if (item.kind === "PARENT_MSG") {
                                handleOpenPulseStudent(item.studentId, true);
                              } else {
                                handleOpenPulseStudent(item.studentId, false);
                              }
                            }}
                            className="w-full py-2.5 px-1.5 text-start hover:bg-slate-50/90 rounded-xl transition-colors flex items-start gap-2.5 cursor-pointer group"
                          >
                            <div
                              className={`w-8 h-8 rounded-xl flex items-center justify-center flex-shrink-0 mt-0.5 ${
                                item.kind === "ANNOUNCEMENT"
                                  ? "bg-emerald-50 text-[#064E3B]"
                                  : item.kind === "PARENT_MSG"
                                  ? "bg-sky-50 text-sky-700"
                                  : "bg-amber-50 text-amber-700"
                              }`}
                            >
                              {item.kind === "ANNOUNCEMENT" ? (
                                <Megaphone className="w-3.5 h-3.5" />
                              ) : item.kind === "PARENT_MSG" ? (
                                <MessageSquare className="w-3.5 h-3.5" />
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
          );
        })()}

        {/* ========================================================================= */}
        {/* TAB 1: UNIFIED ATTENDANCE (CLASS ROLL-CALL & MY ATTENDANCE)               */}
        {/* ========================================================================= */}
        {activeTab === "attendance" && (() => {
          const toggleBtnBase =
            "px-2.5 sm:px-3 py-2 min-h-[44px] rounded-xl text-xs font-bold flex items-center justify-center gap-1 transition-all cursor-pointer border";

          return (
            <div className="space-y-4 sm:space-y-5">
              {/* 1. Clean Header + Two-Tab Mode Switcher (Class Roll-Call & My Attendance) */}
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                <div>
                  <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 flex items-center gap-2">
                    <CalendarCheck className="w-5 h-5 text-[#064E3B] flex-shrink-0" />
                    <span>{isRtl ? "حاضری" : "Attendance"}</span>
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {attendanceViewMode === "class"
                      ? isRtl
                        ? "کلاس رول کال لیں، گزشتہ تاریخیں دیکھیں اور ریمارکس محفوظ کریں۔"
                        : "Mark daily class roll-call, inspect past dates, and sync remarks."
                      : isRtl
                      ? "آپ کی ذاتی حاضری، آمد و روانگی کے اوقات اور مکمل ریکارڈ۔"
                      : "Your daily check-in status, duty timings, and personal attendance log."}
                  </p>
                </div>

                {/* Two-Tab Segmented Mode Switcher */}
                <div
                  role="tablist"
                  aria-label={isRtl ? "حاضری موڈ منتخب کریں" : "Attendance Mode"}
                  className="inline-flex p-1 rounded-xl bg-slate-200/75 border border-slate-200 self-start md:self-auto"
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={attendanceViewMode === "class"}
                    onClick={() => setAttendanceViewMode("class")}
                    className={`px-4 py-2 min-h-[44px] rounded-lg text-xs font-bold flex items-center gap-2 transition-all cursor-pointer ${
                      attendanceViewMode === "class"
                        ? "bg-[#064E3B] text-white shadow-xs"
                        : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    <CalendarCheck className="w-4 h-4 flex-shrink-0" />
                    <span>{isRtl ? "کلاس رول کال" : "Class Roll-Call"}</span>
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={attendanceViewMode === "personal"}
                    onClick={() => setAttendanceViewMode("personal")}
                    className={`px-4 py-2 min-h-[44px] rounded-lg text-xs font-bold flex items-center gap-2 transition-all cursor-pointer ${
                      attendanceViewMode === "personal"
                        ? "bg-[#064E3B] text-white shadow-xs"
                        : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    <UserCheck className="w-4 h-4 flex-shrink-0" />
                    <span>{isRtl ? "میری حاضری" : "My Attendance"}</span>
                  </button>
                </div>
              </div>

              {/* ================================================================= */}
              {/* VIEW A: CLASS ROLL-CALL — FAST, MINIMALIST CARD LAYOUT            */}
              {/* ================================================================= */}
              {attendanceViewMode === "class" && (
                <div className="space-y-4">
                  {/* Single Clean Control Bar */}
                  <div className="bg-white p-3.5 sm:p-4 rounded-2xl border border-slate-200/80 shadow-2xs space-y-3">
                    <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3">
                      {/* Left: Class Selector + Date Quick Chips & Picker */}
                      <div className="flex flex-wrap items-center gap-2">
                        <div className="relative min-w-[180px] flex-1 sm:flex-initial">
                          <select
                            value={selectedClassId}
                            onChange={(e) => {
                              setSelectedClassId(e.target.value);
                              setClassRollPage(1);
                            }}
                            aria-label={isRtl ? "کلاس منتخب کریں" : "Select class and section"}
                            className="w-full appearance-none ps-3.5 pe-9 py-2 min-h-[44px] rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#064E3B]/20 cursor-pointer transition-colors"
                          >
                            {classesList.map((cls) => (
                              <option key={cls.id} value={cls.id}>
                                {cls.name} ({cls.section})
                              </option>
                            ))}
                          </select>
                          <ChevronDown className="w-4 h-4 text-slate-400 absolute right-3 rtl:right-auto rtl:left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                        </div>

                        <button
                          type="button"
                          onClick={() => setSelectedDate(teacherTodayDateStr)}
                          className={`px-3.5 py-2 min-h-[44px] rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                            selectedDate === teacherTodayDateStr
                              ? "bg-[#064E3B] text-white shadow-2xs"
                              : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                          }`}
                        >
                          {isRtl ? "آج" : "Today"}
                        </button>

                        <button
                          type="button"
                          onClick={() => setSelectedDate(teacherYesterdayDateStr)}
                          className={`px-3.5 py-2 min-h-[44px] rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                            selectedDate === teacherYesterdayDateStr
                              ? "bg-[#064E3B] text-white shadow-2xs"
                              : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                          }`}
                        >
                          {isRtl ? "گزشتہ کل" : "Yesterday"}
                        </button>

                        <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-200 rounded-xl px-3 min-h-[44px]">
                          <Calendar className="w-3.5 h-3.5 text-[#064E3B] flex-shrink-0" />
                          <input
                            type="date"
                            value={selectedDate}
                            max={teacherTodayDateStr}
                            onChange={(e) => {
                              if (e.target.value) setSelectedDate(e.target.value);
                            }}
                            className="text-xs bg-transparent text-slate-800 font-semibold focus:outline-none cursor-pointer min-h-[40px]"
                            aria-label={isRtl ? "تاریخ منتخب کریں" : "Select roll-call date"}
                          />
                        </div>
                      </div>

                      {/* Right: Search + Mark All Present + Save & Sync */}
                      <div className="flex flex-wrap items-center gap-2">
                        <div className="relative flex-1 sm:w-52">
                          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 rtl:left-auto rtl:right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                          <input
                            type="text"
                            value={classRollSearchQuery}
                            onChange={(e) => setClassRollSearchQuery(e.target.value)}
                            placeholder={isRtl ? "نام یا رول نمبر..." : "Search name or roll #..."}
                            className="w-full ps-8 pe-8 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-[#064E3B]/20 min-h-[44px]"
                          />
                          {classRollSearchQuery && (
                            <button
                              type="button"
                              onClick={() => setClassRollSearchQuery("")}
                              className="absolute right-2 rtl:right-auto rtl:left-2 top-1/2 -translate-y-1/2 w-7 h-7 flex items-center justify-center text-xs text-slate-400 hover:text-slate-600 font-bold cursor-pointer"
                              aria-label="Clear search"
                            >
                              ✕
                            </button>
                          )}
                        </div>

                        <button
                          type="button"
                          onClick={handleMarkAllPresent}
                          disabled={classStudents.length === 0}
                          className="px-3.5 py-2 min-h-[44px] rounded-xl bg-white hover:bg-emerald-50 text-[#064E3B] border border-emerald-200 text-xs font-semibold flex items-center gap-1.5 shadow-2xs transition-colors cursor-pointer disabled:opacity-40"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5 text-[#10B981]" />
                          <span>{isRtl ? "سب کو حاضر کریں" : "Mark All Present"}</span>
                        </button>

                        <button
                          type="button"
                          onClick={handleSaveAttendance}
                          disabled={classStudents.length === 0}
                          className="px-4 py-2 min-h-[44px] rounded-xl bg-[#064E3B] hover:bg-[#053D2E] text-white text-xs font-bold flex items-center gap-1.5 shadow-2xs transition-all cursor-pointer disabled:opacity-40"
                        >
                          <Check className="w-4 h-4 text-emerald-300" />
                          <span>{isRtl ? "محفوظ کریں" : "Save & Sync"}</span>
                        </button>
                      </div>
                    </div>

                    {/* Subtle Compact Roll Summary Line */}
                    <div className="pt-2.5 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                      <span className="font-medium tabular-nums">
                        {isRtl
                          ? `${filteredClassStudents.length} از ${classStudents.length} طلبہ`
                          : `${filteredClassStudents.length} of ${classStudents.length} students`}
                      </span>
                      <div className="flex flex-wrap items-center gap-2 font-semibold tabular-nums">
                        <span className="text-emerald-700">{presentCount} {isRtl ? "حاضر" : "Present"}</span>
                        <span className="text-slate-300">•</span>
                        <span className="text-rose-600">{absentCount} {isRtl ? "غیر حاضر" : "Absent"}</span>
                        <span className="text-slate-300">•</span>
                        <span className="text-amber-700">{lateCount} {isRtl ? "تاخیر" : "Late"}</span>
                        <span className="text-slate-300">•</span>
                        <span className="text-sky-700">{leaveCount} {isRtl ? "رخصت" : "Leave"}</span>
                      </div>
                    </div>
                  </div>

                  {/* Notification Banner when saved */}
                  {attendanceSavedNotice && (
                    <div
                      className={`p-3.5 rounded-2xl border text-xs font-semibold flex items-center gap-2 ${
                        isOnline
                          ? "bg-emerald-50 border-emerald-300 text-emerald-900"
                          : "bg-amber-50 border-amber-300 text-amber-900"
                      }`}
                    >
                      <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
                      <span>{attendanceSavedNotice}</span>
                    </div>
                  )}

                  {/* Offline Guidance Alert */}
                  {!isOnline && (
                    <div className="p-3 rounded-2xl bg-amber-50 border border-amber-200 text-amber-800 text-xs flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <WifiOff className="w-4 h-4 text-amber-600 flex-shrink-0" />
                        <span>
                          <strong>Offline Mode:</strong> Zero internet required. Changes save locally and sync automatically.
                        </span>
                      </div>
                      <span className="text-[10px] font-bold uppercase bg-amber-200 px-2 py-0.5 rounded flex-shrink-0">
                        Local Queue
                      </span>
                    </div>
                  )}

                  {/* Absent Students Follow-Up Strip */}
                  {absentStudents.length > 0 && (
                    <div className="bg-amber-50/75 border border-amber-200/90 rounded-2xl p-4 shadow-2xs space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="w-2.5 h-2.5 rounded-full bg-rose-500 flex-shrink-0" />
                          <h4 className="font-bold text-slate-900 text-xs sm:text-sm">
                            {isRtl ? "غیر حاضر طلبہ فالو اپ" : "Absent Students Follow-Up"}
                          </h4>
                          <span className="bg-rose-100 text-rose-700 text-[11px] font-bold px-2 py-0.5 rounded-full">
                            {absentStudents.length} {isRtl ? "غیر حاضر" : "Absent"}
                          </span>
                        </div>
                        {absentStudents.length > 1 && (
                          <button
                            type="button"
                            onClick={handleNotifyAllAbsentees}
                            className="px-3.5 py-2 min-h-[44px] rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-semibold text-xs flex items-center gap-1.5 shadow-2xs transition-all cursor-pointer"
                          >
                            <Send className="w-3.5 h-3.5" />
                            <span>{isRtl ? "تمام غیر حاضرین کو مطلع کریں" : "Notify All Absentees"}</span>
                          </button>
                        )}
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                        {absentStudents.map((st) => {
                          const isNotified = notifiedAbsentIds.includes(st.id);
                          const waNumber = normalizePakistaniPhone(st.parent_whatsapp || "");
                          const waMessage = encodeURIComponent(
                            `Assalam-o-Alaikum, ${st.name} (Roll #${st.roll_no}) was marked absent (${selectedDate}) at ${schoolData?.name || "School"}. Please confirm if everything is alright or submit a leave note.`
                          );

                          return (
                            <div
                              key={st.id}
                              className="bg-white rounded-xl border border-amber-200 p-2.5 flex items-center justify-between gap-2 shadow-2xs"
                            >
                              <div className="min-w-0 flex-1">
                                <div className="flex items-center gap-1.5">
                                  <span className="text-[10px] font-bold text-slate-500 bg-slate-100 px-1.5 py-0.5 rounded">
                                    #{st.roll_no}
                                  </span>
                                  <span className="font-bold text-xs text-slate-900 truncate">{st.name}</span>
                                </div>
                                <div className="text-[10px] text-slate-400 truncate mt-0.5">
                                  {st.parent_whatsapp ? st.parent_whatsapp : isRtl ? "فون نمبر درج نہیں" : "No phone saved"}
                                </div>
                              </div>

                              <div className="flex items-center gap-1.5 flex-shrink-0">
                                <button
                                  type="button"
                                  onClick={() => handleNotifyAbsentParent(st)}
                                  disabled={isNotified}
                                  className={`px-3 py-2 min-h-[44px] rounded-xl text-xs font-semibold flex items-center gap-1 transition-all ${
                                    isNotified
                                      ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                                      : "bg-[#064E3B] hover:bg-[#053D2E] text-white shadow-2xs cursor-pointer"
                                  }`}
                                >
                                  <Send className="w-3 h-3" />
                                  <span>{isNotified ? (isRtl ? "مطلع شدہ" : "Notified") : isRtl ? "مطلع کریں" : "Notify"}</span>
                                </button>

                                {waNumber && (
                                  <a
                                    href={`https://wa.me/${waNumber}?text=${waMessage}`}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="w-11 h-11 min-h-[44px] min-w-[44px] rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 flex items-center justify-center transition-colors"
                                    title="WhatsApp Parent"
                                  >
                                    <Phone className="w-4 h-4" />
                                  </a>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Minimalist Student Cards (10 per page) */}
                  <div id="class-rollcall-table" className="scroll-mt-6">
                    {classStudents.length === 0 ? (
                      <div className="p-10 rounded-2xl bg-white border border-slate-200/80 text-center text-xs text-slate-500 shadow-2xs">
                        {isRtl
                          ? "اس کلاس میں ابھی کوئی طالب علم داخل نہیں ہے۔"
                          : "No students admitted to this class yet."}
                      </div>
                    ) : filteredClassStudents.length === 0 ? (
                      <div className="p-10 rounded-2xl bg-white border border-slate-200/80 text-center space-y-3 shadow-2xs">
                        <div className="text-xs font-bold text-slate-800">
                          {isRtl ? "کوئی طالب علم نہیں ملا" : "No students match your search"}
                        </div>
                        <button
                          type="button"
                          onClick={() => setClassRollSearchQuery("")}
                          className="px-4 py-2 min-h-[44px] rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold cursor-pointer"
                        >
                          {isRtl ? "تلاش صاف کریں" : "Clear Search"}
                        </button>
                      </div>
                    ) : (
                      <div className="space-y-3">
                        {paginatedClassStudents.map((st) => {
                          const status = attendanceMap[st.id] || "PRESENT";
                          return (
                            <div
                              key={st.id}
                              className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs hover:shadow-sm transition-shadow overflow-hidden flex items-stretch"
                            >
                              {/* Left Status Accent Stripe */}
                              <div className={`w-1.5 flex-shrink-0 ${getStudentRollStripeClass(status)}`} />

                              <div className="flex-1 px-4 py-3.5 sm:px-5 sm:py-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3 min-w-0">
                                {/* Left Group: Roll #, Student Name, Quick Profile/Report */}
                                <div className="flex items-center justify-between gap-2.5 min-w-0 flex-1">
                                  <div className="flex items-center gap-3 min-w-0 flex-1">
                                    <span className="px-2.5 py-1 rounded-xl bg-slate-100 border border-slate-200 text-xs font-extrabold text-slate-700 tabular-nums flex-shrink-0">
                                      #{st.roll_no}
                                    </span>
                                    <div className="min-w-0 flex-1">
                                      <button
                                        type="button"
                                        onClick={() => {
                                          setProfileModalInitialTab("overview");
                                          setSelectedStudentForProfile(st);
                                        }}
                                        className="font-bold text-slate-900 text-sm truncate text-start cursor-pointer hover:text-[#064E3B] hover:underline transition-colors block max-w-full"
                                      >
                                        {st.name}
                                      </button>
                                      <div className="text-[11px] text-slate-400 truncate">
                                        {st.student_id}
                                      </div>
                                    </div>
                                  </div>

                                  <div className="flex items-center gap-1 flex-shrink-0">
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setProfileModalInitialTab("overview");
                                        setSelectedStudentForProfile(st);
                                      }}
                                      className="p-2 min-h-[44px] min-w-[44px] rounded-xl text-slate-500 hover:text-[#064E3B] hover:bg-emerald-50 flex items-center justify-center transition-colors cursor-pointer"
                                      title={isRtl ? "پروفائل دیکھیں" : "View Student Profile"}
                                    >
                                      <Eye className="w-4 h-4" />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setProfileModalInitialTab("reports");
                                        setSelectedStudentForProfile(st);
                                      }}
                                      className="p-2 min-h-[44px] min-w-[44px] rounded-xl text-sky-700 hover:bg-sky-50 flex items-center justify-center transition-colors cursor-pointer"
                                      title={isRtl ? "استاد کی رپورٹ شامل کریں" : "Teacher Remarks & Report"}
                                    >
                                      <FileText className="w-4 h-4" />
                                    </button>
                                  </div>
                                </div>

                                {/* Right Group: Optional Short Remark + Large 1-Tap Status Toggles */}
                                <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 lg:flex-shrink-0">
                                  <input
                                    type="text"
                                    value={remarksMap[st.id] || ""}
                                    onChange={(e) => setStudentRemark(st.id, e.target.value)}
                                    placeholder={isRtl ? "مختصر ریمارک (اختیاری)..." : "Optional remark..."}
                                    className="w-full sm:w-44 px-3 py-2 min-h-[44px] rounded-xl border border-slate-200 bg-slate-50 text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:bg-white focus:ring-2 focus:ring-[#064E3B]/20"
                                  />

                                  <div className="grid grid-cols-4 sm:flex items-center gap-1.5 flex-shrink-0">
                                    <button
                                      type="button"
                                      onClick={() => setStudentStatus(st.id, "PRESENT")}
                                      className={`${toggleBtnBase} ${
                                        status === "PRESENT"
                                          ? "bg-[#10B981] border-[#10B981] text-white shadow-xs"
                                          : "bg-slate-50 border-slate-200 text-slate-600 hover:bg-emerald-50 hover:text-emerald-700 hover:border-emerald-200"
                                      }`}
                                    >
                                      {isRtl ? "حاضر" : "Present"}
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => setStudentStatus(st.id, "ABSENT")}
                                      className={`${toggleBtnBase} ${
                                        status === "ABSENT"
                                          ? "bg-[#EF4444] border-[#EF4444] text-white shadow-xs"
                                          : "bg-slate-50 border-slate-200 text-slate-600 hover:bg-rose-50 hover:text-rose-700 hover:border-rose-200"
                                      }`}
                                    >
                                      {isRtl ? "غیر" : "Absent"}
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => setStudentStatus(st.id, "LATE")}
                                      className={`${toggleBtnBase} ${
                                        status === "LATE"
                                          ? "bg-[#F59E0B] border-[#F59E0B] text-white shadow-xs"
                                          : "bg-slate-50 border-slate-200 text-slate-600 hover:bg-amber-50 hover:text-amber-800 hover:border-amber-200"
                                      }`}
                                    >
                                      {isRtl ? "تاخیر" : "Late"}
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => setStudentStatus(st.id, "LEAVE")}
                                      className={`${toggleBtnBase} ${
                                        status === "LEAVE"
                                          ? "bg-[#0284C7] border-[#0284C7] text-white shadow-xs"
                                          : "bg-slate-50 border-slate-200 text-slate-600 hover:bg-sky-50 hover:text-sky-700 hover:border-sky-200"
                                      }`}
                                    >
                                      {isRtl ? "رخصت" : "Leave"}
                                    </button>
                                  </div>
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  <PaginationControls
                    currentPage={classRollPage}
                    totalItems={filteredClassStudents.length}
                    pageSize={ATTENDANCE_PAGE_SIZE}
                    onPageChange={setClassRollPage}
                    isRtl={isRtl}
                  />

                  {/* Sticky Save & Sync CTA */}
                  <div className="sticky bottom-3 z-30 pt-1">
                    <button
                      type="button"
                      disabled={classStudents.length === 0}
                      onClick={handleSaveAttendance}
                      className="w-full py-3.5 min-h-[48px] rounded-xl bg-[#064E3B] hover:bg-[#053D2E] disabled:opacity-40 disabled:cursor-not-allowed text-white font-bold text-sm shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <Check className="w-4 h-4 text-emerald-300 flex-shrink-0" />
                      <span>
                        {isRtl
                          ? `حاضری محفوظ اور سنک کریں (${presentCount} حاضر • ${absentCount} غیر حاضر)`
                          : `Save & Sync Attendance (${presentCount} Present • ${absentCount} Absent${
                              lateCount ? ` • ${lateCount} Late` : ""
                            }${leaveCount ? ` • ${leaveCount} Leave` : ""})`}
                      </span>
                    </button>
                  </div>
                </div>
              )}

              {/* ================================================================= */}
              {/* VIEW B: MY ATTENDANCE — MINIMALIST CARD STYLE                     */}
              {/* ================================================================= */}
              {attendanceViewMode === "personal" && (
                <div className="space-y-4">
                  {/* Check-in Notice Alert if active */}
                  {checkInNotice && (
                    <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs font-semibold flex items-center justify-between gap-2 shadow-2xs">
                      <div className="flex items-center gap-2">
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                        <span>{checkInNotice}</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => setCheckInNotice(null)}
                        className="text-emerald-700 hover:text-emerald-900 text-xs font-bold cursor-pointer px-2 py-1"
                      >
                        ✕
                      </button>
                    </div>
                  )}

                  {/* Compact Header Pills + Check-In / Out Action (Zero Hero Box / 4 KPI Clutter) */}
                  <div className="flex flex-wrap items-center justify-between gap-2.5">
                    <div className="flex flex-wrap items-center gap-2">
                      {/* Today's Status Pill */}
                      <button
                        type="button"
                        onClick={() => {
                          setTeacherAttDateMode("TODAY");
                          setTeacherAttCalendarDate(teacherTodayDateStr);
                          setTeacherAttMonthFilter(teacherCurrentMonthKey);
                          setTeacherAttStatusFilter("ALL");
                        }}
                        className={`inline-flex items-center gap-1.5 px-3 py-2 min-h-[44px] rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                          todayStaffRecord?.status === "PRESENT"
                            ? "bg-emerald-50 text-emerald-800 border-emerald-200 hover:bg-emerald-100/70"
                            : todayStaffRecord?.status === "ABSENT"
                            ? "bg-rose-50 text-rose-800 border-rose-200 hover:bg-rose-100/70"
                            : todayStaffRecord?.status === "LATE"
                            ? "bg-amber-50 text-amber-800 border-amber-200 hover:bg-amber-100/70"
                            : todayStaffRecord?.status === "ON_LEAVE"
                            ? "bg-sky-50 text-sky-800 border-sky-200 hover:bg-sky-100/70"
                            : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100"
                        }`}
                      >
                        <span
                          className={`w-2 h-2 rounded-full flex-shrink-0 ${
                            todayStaffRecord?.status === "PRESENT"
                              ? "bg-[#10B981]"
                              : todayStaffRecord?.status === "ABSENT"
                              ? "bg-[#EF4444]"
                              : todayStaffRecord?.status === "LATE"
                              ? "bg-[#F59E0B]"
                              : todayStaffRecord?.status === "ON_LEAVE"
                              ? "bg-[#0284C7]"
                              : "bg-slate-400"
                          }`}
                        />
                        <span>
                          {isRtl ? "آج:" : "Today:"}{" "}
                          {todayStaffRecord?.status === "PRESENT"
                            ? isRtl ? "حاضر" : "Present"
                            : todayStaffRecord?.status === "LATE"
                            ? isRtl ? "تاخیر" : "Late"
                            : todayStaffRecord?.status === "ABSENT"
                            ? isRtl ? "غیر حاضر" : "Absent"
                            : todayStaffRecord?.status === "ON_LEAVE"
                            ? isRtl ? "رخصت" : "On Leave"
                            : isRtl ? "ابھی مارک نہیں ہوئی" : "Not Marked Yet"}
                          {todayStaffRecord?.check_in_time ? ` (${todayStaffRecord.check_in_time})` : ""}
                        </span>
                      </button>

                      {/* Summary Pill (Synced to Active Month / Filter) */}
                      <div className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[44px] rounded-xl bg-white border border-slate-200 text-xs font-semibold text-slate-700 shadow-2xs">
                        <span className="font-bold text-[#064E3B]">
                          {activeTeacherAttSummary.rate}% {isRtl ? "شرح" : "Rate"}
                        </span>
                        <span className="text-slate-300">•</span>
                        <span className="tabular-nums">
                          {isRtl
                            ? `${activeTeacherAttSummary.present}ح / ${activeTeacherAttSummary.absent}غ / ${activeTeacherAttSummary.late + activeTeacherAttSummary.leave}ر`
                            : `${activeTeacherAttSummary.present}P / ${activeTeacherAttSummary.absent}A / ${activeTeacherAttSummary.late + activeTeacherAttSummary.leave}L`}
                        </span>
                      </div>
                    </div>

                    {/* Self Check-In / Check-Out CTA */}
                    <div className="flex items-center gap-2">
                      {!todayStaffRecord?.check_in_time ? (
                        <button
                          type="button"
                          onClick={handleTeacherCheckIn}
                          className="px-4 py-2 min-h-[44px] rounded-xl bg-[#064E3B] hover:bg-[#053D2E] text-white text-xs font-bold shadow-2xs transition-all flex items-center gap-2 cursor-pointer"
                        >
                          <LogIn className="w-4 h-4" />
                          <span>{t.checkInNow || (isRtl ? "ابھی چیک ان کریں" : "Check-In Now")}</span>
                        </button>
                      ) : !todayStaffRecord?.check_out_time ? (
                        <button
                          type="button"
                          onClick={handleTeacherCheckOut}
                          className="px-4 py-2 min-h-[44px] rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold shadow-2xs transition-all flex items-center gap-2 cursor-pointer"
                        >
                          <LogOut className="w-4 h-4 text-emerald-400" />
                          <span>{t.checkOutNow || (isRtl ? "چیک آؤٹ کریں" : "Check-Out Now")}</span>
                        </button>
                      ) : (
                        <div className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700 bg-emerald-50 px-3.5 py-2 rounded-xl border border-emerald-200 min-h-[44px]">
                          <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                          <span>{isRtl ? "شفٹ مکمل" : "Shift Completed"}</span>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Single Clean Filter Bar (Month Selector, Quick Chips, Status & Calendar) */}
                  <div className="bg-white p-3.5 sm:p-4 rounded-2xl border border-slate-200/80 shadow-2xs">
                    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                      {/* Left: Month Dropdown + Quick Date Chips + Status Filter */}
                      <div className="flex flex-wrap items-center gap-2">
                        <div className="relative">
                          <select
                            value={teacherAttMonthFilter}
                            onChange={(e) => {
                              setTeacherAttMonthFilter(e.target.value);
                              setTeacherAttDateMode("ALL");
                              setTeacherAttCalendarDate("");
                            }}
                            aria-label={isRtl ? "مہینہ منتخب کریں" : "Select month"}
                            className="appearance-none ps-3.5 pe-9 py-2 min-h-[44px] text-xs font-bold bg-emerald-50/70 hover:bg-emerald-50 text-[#064E3B] rounded-xl border border-emerald-200 focus:outline-none focus:ring-2 focus:ring-[#064E3B]/20 transition-all cursor-pointer"
                          >
                            <option value="ALL">{formatTeacherMonthLabel("ALL")}</option>
                            {availableTeacherAttMonths.map((ym) => (
                              <option key={ym} value={ym}>
                                {formatTeacherMonthLabel(ym)}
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
                          const active = teacherAttDateMode === chip.id;
                          return (
                            <button
                              key={chip.id}
                              type="button"
                              onClick={() => {
                                if (chip.id === "ALL") {
                                  setTeacherAttDateMode("ALL");
                                  setTeacherAttCalendarDate("");
                                } else if (chip.id === "TODAY") {
                                  setTeacherAttDateMode("TODAY");
                                  setTeacherAttCalendarDate(teacherTodayDateStr);
                                  setTeacherAttMonthFilter(teacherTodayDateStr.slice(0, 7));
                                } else {
                                  setTeacherAttDateMode("YESTERDAY");
                                  setTeacherAttCalendarDate(teacherYesterdayDateStr);
                                  setTeacherAttMonthFilter(teacherYesterdayDateStr.slice(0, 7));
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
                            value={teacherAttStatusFilter}
                            onChange={(e) => setTeacherAttStatusFilter(e.target.value as any)}
                            aria-label={isRtl ? "حالت فلٹر" : "Status filter"}
                            className="appearance-none ps-3.5 pe-9 py-2 min-h-[44px] text-xs font-semibold bg-slate-50 hover:bg-slate-100 text-slate-800 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#064E3B]/20 transition-all cursor-pointer"
                          >
                            <option value="ALL">
                              {isRtl
                                ? `تمام حالات (${recordsScopedByPeriodForTeacher.length})`
                                : `All Statuses (${recordsScopedByPeriodForTeacher.length})`}
                            </option>
                            <option value="PRESENT">
                              {isRtl ? `حاضر (${presentCountScoped})` : `Present (${presentCountScoped})`}
                            </option>
                            <option value="LATE">
                              {isRtl ? `تاخیر (${lateCountScoped})` : `Late (${lateCountScoped})`}
                            </option>
                            <option value="ABSENT">
                              {isRtl ? `غیر حاضر (${absentCountScoped})` : `Absent (${absentCountScoped})`}
                            </option>
                            <option value="ON_LEAVE">
                              {isRtl ? `رخصت (${leaveCountScoped})` : `On Leave (${leaveCountScoped})`}
                            </option>
                          </select>
                          <ChevronDown className="w-3.5 h-3.5 text-slate-400 absolute right-3 rtl:right-auto rtl:left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                        </div>
                      </div>

                      {/* Right: Date / Calendar Picker + Subtle Record Count */}
                      <div className="flex items-center flex-wrap sm:flex-nowrap justify-between lg:justify-end gap-2.5">
                        <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-200 rounded-xl px-3 min-h-[44px]">
                          <Calendar className="w-3.5 h-3.5 text-[#064E3B] flex-shrink-0" />
                          <input
                            type="date"
                            value={teacherAttCalendarDate}
                            max={teacherTodayDateStr}
                            onChange={(e) => {
                              const val = e.target.value;
                              setTeacherAttCalendarDate(val);
                              if (val) {
                                setTeacherAttDateMode(
                                  val === teacherTodayDateStr
                                    ? "TODAY"
                                    : val === teacherYesterdayDateStr
                                    ? "YESTERDAY"
                                    : "CUSTOM"
                                );
                                setTeacherAttMonthFilter(val.slice(0, 7));
                              } else {
                                setTeacherAttDateMode("ALL");
                              }
                            }}
                            className="text-xs bg-transparent text-slate-700 font-semibold focus:outline-none cursor-pointer min-h-[40px]"
                            aria-label={isRtl ? "کیلنڈر سے تاریخ منتخب کریں" : "Pick date from calendar"}
                          />
                        </div>

                        <div className="flex items-center gap-2 text-xs text-slate-500 font-medium whitespace-nowrap">
                          <span className="tabular-nums">
                            {filteredTeacherStaffHistory.length}{" "}
                            {isRtl
                              ? filteredTeacherStaffHistory.length === 1
                                ? "اندراج"
                                : "ریکارڈز"
                              : filteredTeacherStaffHistory.length === 1
                              ? "record"
                              : "records"}
                          </span>
                          {(teacherAttStatusFilter !== "ALL" || teacherAttDateMode !== "ALL" || teacherAttMonthFilter !== teacherCurrentMonthKey) && (
                            <button
                              type="button"
                              onClick={() => {
                                setTeacherAttStatusFilter("ALL");
                                setTeacherAttDateMode("ALL");
                                setTeacherAttCalendarDate("");
                                setTeacherAttMonthFilter(teacherCurrentMonthKey);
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

                  {/* Card-Based History (10 per page) */}
                  {filteredTeacherStaffHistory.length === 0 ? (
                    <div className="p-10 sm:p-12 rounded-2xl bg-white border border-slate-200/80 text-center space-y-3 shadow-2xs">
                      <div className="w-11 h-11 rounded-2xl bg-emerald-50 border border-emerald-100 text-[#064E3B] mx-auto flex items-center justify-center">
                        <Calendar className="w-5 h-5" />
                      </div>
                      <div>
                        <h4 className="font-bold text-slate-900 text-sm">
                          {selectedTeacherAttDateStr
                            ? isRtl
                              ? "اس تاریخ کے لیے حاضری درج نہیں ہوئی"
                              : "Not Marked Yet for This Date"
                            : isRtl
                            ? "کوئی حاضری ریکارڈ نہیں ملا"
                            : "No Attendance Records Found"}
                        </h4>
                        <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto leading-relaxed">
                          {selectedTeacherAttDateStr
                            ? isRtl
                              ? `${formatTeacherAttDate(selectedTeacherAttDateStr)} کے لیے چیک ان یا حاضری کا کوئی اندراج نہیں ملا۔`
                              : `No check-in or attendance entry was logged on ${formatTeacherAttDate(selectedTeacherAttDateStr)}.`
                            : teacherAttMonthFilter !== "ALL"
                            ? isRtl
                              ? `${formatTeacherMonthLabel(teacherAttMonthFilter)} کے لیے منتخب فلٹر میں کوئی ریکارڈ نہیں ملا۔`
                              : `No attendance entries logged for ${formatTeacherMonthLabel(teacherAttMonthFilter)} with the current filter.`
                            : isRtl
                            ? "منتخب فلٹرز کے مطابق کوئی ریکارڈ دستیاب نہیں ہے۔"
                            : "No attendance records match the selected filter."}
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center justify-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setTeacherAttStatusFilter("ALL");
                            setTeacherAttDateMode("ALL");
                            setTeacherAttCalendarDate("");
                            setTeacherAttMonthFilter("ALL");
                          }}
                          className="inline-flex items-center gap-1.5 px-4 py-2 min-h-[44px] rounded-xl bg-[#064E3B] hover:bg-[#053D2E] text-white text-xs font-semibold shadow-2xs transition-colors cursor-pointer"
                        >
                          <span>{isRtl ? "تمام مہینے دیکھیں" : "View All Months"}</span>
                        </button>
                        {teacherAttMonthFilter !== teacherCurrentMonthKey && (
                          <button
                            type="button"
                            onClick={() => {
                              setTeacherAttStatusFilter("ALL");
                              setTeacherAttDateMode("ALL");
                              setTeacherAttCalendarDate("");
                              setTeacherAttMonthFilter(teacherCurrentMonthKey);
                            }}
                            className="inline-flex items-center gap-1.5 px-4 py-2 min-h-[44px] rounded-xl bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 text-xs font-semibold transition-colors cursor-pointer"
                          >
                            <span>{formatTeacherMonthLabel(teacherCurrentMonthKey)}</span>
                          </button>
                        )}
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {paginatedTeacherStaffHistory.map((rec) => {
                        const durationStr = calculateStaffDuration(rec.check_in_time, rec.check_out_time);
                        const remarkText = rec.notes?.trim() || null;
                        return (
                          <div
                            key={rec.id}
                            className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs hover:shadow-sm transition-shadow overflow-hidden flex items-stretch"
                          >
                            {/* Left Status Accent Stripe */}
                            <div className={`w-1.5 flex-shrink-0 ${getTeacherStaffStripeClass(rec.status)}`} />

                            <div className="flex-1 px-4 py-3.5 sm:px-5 sm:py-4 space-y-2.5 min-w-0">
                              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                                {/* Left Group: Date & Day, Status Badge, Check-In / Out Timing */}
                                <div className="flex flex-wrap items-center gap-2 sm:gap-3 min-w-0">
                                  <span className="font-bold text-slate-900 text-sm tracking-tight whitespace-nowrap">
                                    {formatTeacherAttDate(rec.date)}
                                  </span>

                                  {renderTeacherStatusBadge(rec.status)}

                                  {rec.check_in_time && (
                                    <span className="inline-flex items-center gap-1 text-xs font-mono text-slate-600 whitespace-nowrap">
                                      <Clock className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
                                      <span>
                                        {rec.check_in_time}
                                        {rec.check_out_time ? ` – ${rec.check_out_time}` : ""}
                                      </span>
                                    </span>
                                  )}
                                </div>

                                {/* Right Group: Duty Duration if available */}
                                {durationStr !== "—" && (
                                  <span
                                    className={`text-[11px] font-mono font-semibold px-2.5 py-1 rounded-lg self-start sm:self-center whitespace-nowrap ${
                                      durationStr === "In Progress"
                                        ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                                        : "bg-slate-100 text-slate-700"
                                    }`}
                                  >
                                    {durationStr}
                                  </span>
                                )}
                              </div>

                              {/* Optional Remark Line (Rendered only when remarks exist) */}
                              {remarkText && (
                                <p className="text-xs text-slate-600 border-t border-slate-100 pt-2 leading-relaxed">
                                  {remarkText}
                                </p>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  <PaginationControls
                    currentPage={myAttPage}
                    totalItems={filteredTeacherStaffHistory.length}
                    pageSize={ATTENDANCE_PAGE_SIZE}
                    onPageChange={setMyAttPage}
                    isRtl={isRtl}
                  />
                </div>
              )}
            </div>
          );
        })()}

        {/* ========================================================================= */}
        {/* TAB: SCHOOL CIRCULARS & ANNOUNCEMENTS (EDITORIAL MINIMAL CARDS) */}
        {/* ========================================================================= */}
        {activeTab === "announcements" && (
          <div className="space-y-4 sm:space-y-5">
            {/* Editorial Header */}
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
              <div>
                <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 flex items-center gap-2">
                  <Megaphone className="w-5 h-5 text-[#064E3B]" />
                  <span>{isRtl ? "اسکول اعلانات اور نوٹسز" : "School Announcements"}</span>
                </h2>
                <p className="text-xs sm:text-sm text-slate-500 mt-1">
                  {isRtl
                    ? "انتظامیہ کی طرف سے اساتذہ اور اسٹاف کے لیے جاری کردہ سرکاری نوٹسز اور الرٹس۔"
                    : "Official circulars, staff policy notices, and school-wide alerts from leadership."}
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

                  const isStaffOnly =
                    ann.audience === "STAFF" || (ann.audience as any) === "TEACHERS";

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
                              {isStaffOnly
                                ? isRtl
                                  ? "صرف اساتذہ و اسٹاف"
                                  : "Staff & Teachers"
                                : isRtl
                                ? "تمام اسکول"
                                : "All School"}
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
        {/* TAB 2: HOMEWORK POSTING */}
        {/* ========================================================================= */}
        {activeTab === "homework" && (
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-extrabold text-slate-900 flex items-center gap-2">
                  <BookOpen className="w-5 h-5 text-emerald-600 flex-shrink-0" />
                  <span>Class Homework Diary</span>
                </h2>
                <p className="text-xs text-slate-500">Post daily assignments visible to students and parents.</p>
              </div>

              <button
                onClick={() => setShowHwForm(!showHwForm)}
                className="px-3.5 py-2.5 min-h-[44px] rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs shadow-2xs flex items-center gap-1.5 transition-all flex-shrink-0"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{showHwForm ? "Cancel" : "Post Homework"}</span>
              </button>
            </div>

            {hwSuccessNotice && (
              <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-300 text-emerald-800 text-xs font-semibold flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                <span>{hwSuccessNotice}</span>
              </div>
            )}

            {/* Add Homework Form */}
            {showHwForm && (
              <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200 shadow-2xs space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-bold text-slate-900 text-sm">
                    {isRtl ? "نیا ہوم ورک بنائیں" : "Create New Assignment"}
                  </h3>
                  {homeworkList.length > 0 && (
                    <button
                      type="button"
                      onClick={handleCopyPreviousHomework}
                      className="px-2.5 py-1.5 rounded-lg border border-slate-200 hover:border-emerald-500 hover:bg-emerald-50 text-slate-700 hover:text-emerald-800 text-xs font-semibold flex items-center gap-1.5 transition-all shadow-2xs cursor-pointer"
                      title="Copy subject, title, and description from most recent homework"
                    >
                      <Copy className="w-3.5 h-3.5 text-emerald-600" />
                      <span>{isRtl ? "پچھلا ہوم ورک کاپی کریں" : "Copy Previous Homework"}</span>
                    </button>
                  )}
                </div>
                <form onSubmit={handleAddHomework} className="space-y-3">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        {isRtl ? "مضمون *" : "Subject *"}
                      </label>
                      <select
                        required
                        value={hwFormData.subject}
                        onChange={(e) => setHwFormData({ ...hwFormData, subject: e.target.value })}
                        className="w-full px-3.5 py-2.5 min-h-[44px] text-xs rounded-xl border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500 cursor-pointer"
                      >
                        {schoolSubjects.length === 0 ? (
                          <option value="">
                            {isRtl ? "کوئی مضمون ترتیب نہیں دیا گیا" : "No school subjects configured"}
                          </option>
                        ) : (
                          <>
                            {teacherSubjectOptions.prioritized.length > 0 && (
                              <optgroup label={isRtl ? "کلاس / استاد کے مضامین" : "Class & Assigned Subjects"}>
                                {teacherSubjectOptions.prioritized.map((subj) => (
                                  <option key={subj.id} value={subj.name}>
                                    {subj.name}{subj.code ? ` (${subj.code})` : ""}
                                  </option>
                                ))}
                              </optgroup>
                            )}
                            {teacherSubjectOptions.remaining.length > 0 && (
                              <optgroup label={isRtl ? "اسکول کے دیگر مضامین" : "Other School Subjects"}>
                                {teacherSubjectOptions.remaining.map((subj) => (
                                  <option key={subj.id} value={subj.name}>
                                    {subj.name}{subj.code ? ` (${subj.code})` : ""}
                                  </option>
                                ))}
                              </optgroup>
                            )}
                          </>
                        )}
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Assigned Date</label>
                      <div className="w-full px-3.5 py-2.5 min-h-[44px] text-xs rounded-xl border border-slate-200 bg-slate-50 text-slate-700 flex items-center justify-between font-medium">
                        <span className="flex items-center gap-1.5">
                          <Calendar className="w-3.5 h-3.5 text-emerald-600" />
                          Today ({new Date().toLocaleDateString("en-PK", { day: "numeric", month: "short", year: "numeric" })})
                        </span>
                        <span className="text-[10px] bg-emerald-100 text-emerald-800 font-bold px-1.5 py-0.5 rounded">Auto-Assigned</span>
                      </div>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Assignment Title *</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Chapter 3 Exercises 3.1 & 3.2"
                      value={hwFormData.title}
                      onChange={(e) => setHwFormData({ ...hwFormData, title: e.target.value })}
                      className="w-full px-3.5 py-2.5 min-h-[44px] text-xs rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Instructions / Description *
                    </label>
                    <textarea
                      rows={3}
                      required
                      placeholder="Describe what students need to solve or memorize..."
                      value={hwFormData.description}
                      onChange={(e) => setHwFormData({ ...hwFormData, description: e.target.value })}
                      className="w-full px-3.5 py-2.5 text-xs rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500 font-sans"
                    />
                  </div>

                  <div className="flex justify-end gap-2 pt-1 border-t border-slate-100">
                    <button
                      type="button"
                      onClick={() => setShowHwForm(false)}
                      className="px-4 py-2.5 min-h-[44px] text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="px-5 py-2.5 min-h-[44px] text-xs font-bold text-white bg-slate-900 hover:bg-slate-800 rounded-xl shadow-2xs"
                    >
                      Publish Homework
                    </button>
                  </div>
                </form>
              </div>
            )}

            {/* List of Recent Homework (10 per Page) */}
            <div className="space-y-3">
              {homeworkList.length === 0 ? (
                <div className="p-8 rounded-2xl bg-white border border-slate-200 text-center text-xs text-slate-500">
                  {isRtl ? "اس کلاس کے لیے ابھی تک کوئی ہوم ورک پوسٹ نہیں کیا گیا۔" : "No homework assignments posted for this class yet."}
                </div>
              ) : (
                paginatedHomeworkList.map((hw) => (
                  <div key={hw.id} className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-2xs space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="px-2 py-0.5 rounded font-bold text-[10px] bg-emerald-50 text-emerald-700 border border-emerald-200 flex-shrink-0">
                          {hw.subject}
                        </span>
                        <h4 className="font-bold text-slate-900 text-sm truncate">{hw.title}</h4>
                      </div>
                      <span className="text-[11px] font-semibold text-emerald-800 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded flex items-center gap-1 flex-shrink-0">
                        <Calendar className="w-3 h-3 text-emerald-600" />
                        {isRtl ? "تاریخ:" : "Assigned:"} {hw.assigned_date || hw.created_at?.split("T")[0] || "Today"}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 leading-relaxed">{hw.description}</p>
                  </div>
                ))
              )}
              <PaginationControls
                currentPage={effectiveHomeworkPage}
                totalItems={homeworkList.length}
                pageSize={ATTENDANCE_PAGE_SIZE}
                onPageChange={setHomeworkPage}
                isRtl={isRtl}
              />
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* TAB 3: EXAMS & MARKS ENTRY */}
        {/* ========================================================================= */}
        {activeTab === "exams" && (
          <div className="space-y-4">
            <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h2 className="text-lg font-extrabold text-slate-900 flex items-center gap-2">
                    <Award className="w-5 h-5 text-emerald-600 flex-shrink-0" />
                    <span>Exam & Test Marks Entry</span>
                  </h2>
                  <p className="text-xs text-slate-500">Quickly record marks for all students in one click.</p>
                </div>

                <button
                  type="button"
                  onClick={handleSaveMarks}
                  disabled={schoolSubjects.length === 0 || !examSubject.trim()}
                  className={`px-4 py-2.5 min-h-[44px] rounded-xl font-bold text-xs shadow-sm flex items-center gap-1.5 transition-all self-start sm:self-auto ${
                    schoolSubjects.length === 0 || !examSubject.trim()
                      ? "bg-slate-300 text-slate-500 cursor-not-allowed"
                      : "bg-[#0B3B2E] hover:bg-[#082C22] text-white cursor-pointer"
                  }`}
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>{isRtl ? "نمبرات محفوظ کریں" : "Save Marks"}</span>
                </button>
              </div>

              {/* Filters / Config */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-2 border-t border-slate-100 text-xs">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                    {isRtl ? "امتحان کی قسم" : "Exam Type"}
                  </label>
                  <select
                    value={examName}
                    onChange={(e) => setExamName(e.target.value)}
                    className="w-full px-3 py-2.5 min-h-[44px] rounded-xl border border-slate-300 bg-white cursor-pointer"
                  >
                    <option value="Monthly Test (October)">Monthly Test (October)</option>
                    <option value="Mid-Term Examination 2026">Mid-Term Examination 2026</option>
                    <option value="Final Term Mock Assessment">Final Term Mock Assessment</option>
                    <option value="Class Quiz">Class Quiz</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                    {isRtl ? "مضمون *" : "Subject *"}
                  </label>
                  {schoolSubjects.length === 0 ? (
                    <div className="px-3 py-2.5 min-h-[44px] rounded-xl border border-amber-200 bg-amber-50 text-amber-800 text-[11px] font-semibold flex items-center">
                      {isRtl
                        ? "پرنسپل نے ابھی تک مضامین شامل نہیں کیے۔"
                        : "No school subjects configured yet."}
                    </div>
                  ) : (
                    <select
                      value={examSubject}
                      onChange={(e) => setExamSubject(e.target.value)}
                      className="w-full px-3 py-2.5 min-h-[44px] rounded-xl border border-slate-300 bg-white font-semibold cursor-pointer focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    >
                      {teacherSubjectOptions.prioritized.length > 0 && (
                        <optgroup label={isRtl ? "کلاس / استاد کے مضامین" : "Class & Assigned Subjects"}>
                          {teacherSubjectOptions.prioritized.map((subj) => (
                            <option key={subj.id} value={subj.name}>
                              {subj.name}{subj.code ? ` (${subj.code})` : ""}
                            </option>
                          ))}
                        </optgroup>
                      )}
                      {teacherSubjectOptions.remaining.length > 0 && (
                        <optgroup label={isRtl ? "اسکول کے دیگر مضامین" : "Other School Subjects"}>
                          {teacherSubjectOptions.remaining.map((subj) => (
                            <option key={subj.id} value={subj.name}>
                              {subj.name}{subj.code ? ` (${subj.code})` : ""}
                            </option>
                          ))}
                        </optgroup>
                      )}
                    </select>
                  )}
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                    {isRtl ? "کل نمبرات" : "Total Marks"}
                  </label>
                  <input
                    type="number"
                    value={examTotalMarks}
                    onChange={(e) => setExamTotalMarks(Number(e.target.value))}
                    className="w-full px-3 py-2.5 min-h-[44px] rounded-xl border border-slate-300"
                  />
                </div>
              </div>
            </div>

            {marksSavedNotice && (
              <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-300 text-emerald-800 text-xs font-semibold flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                <span>{marksSavedNotice}</span>
              </div>
            )}

            {/* Live Exam Analytics & Quick Filter Pills */}
            <div className="grid grid-cols-3 gap-2 sm:gap-3">
              <div className="bg-white rounded-xl sm:rounded-2xl border border-slate-200 p-2.5 sm:p-3 shadow-2xs">
                <div className="text-[10px] sm:text-[11px] font-bold text-slate-400 uppercase">
                  {isRtl ? "کلاس کی اوسط" : "Class Average"}
                </div>
                <div className="text-base sm:text-lg font-black text-slate-900 mt-0.5">
                  {examStats.avgPct}%
                </div>
              </div>

              <div className="bg-white rounded-xl sm:rounded-2xl border border-slate-200 p-2.5 sm:p-3 shadow-2xs">
                <div className="text-[10px] sm:text-[11px] font-bold text-slate-400 uppercase">
                  {isRtl ? "سب سے زیادہ نمبر" : "Highest Score"}
                </div>
                <div className="text-base sm:text-lg font-black text-emerald-600 mt-0.5">
                  {examStats.highestScore} <span className="text-xs font-normal text-slate-400">/ {examTotalMarks}</span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setFilterLowScoringOnly(!filterLowScoringOnly)}
                className={`rounded-xl sm:rounded-2xl border p-2.5 sm:p-3 text-left transition-all shadow-2xs cursor-pointer ${
                  filterLowScoringOnly
                    ? "bg-rose-50 border-rose-300 ring-2 ring-rose-400"
                    : "bg-white border-slate-200 hover:border-rose-200"
                }`}
                title="Click to toggle filtering only students with score below 40%"
              >
                <div className="flex items-center justify-between">
                  <span className={`text-[10px] sm:text-[11px] font-bold uppercase ${filterLowScoringOnly ? "text-rose-700" : "text-slate-400"}`}>
                    {isRtl ? "توجہ طلب طلبہ" : "Needs Attention"}
                  </span>
                  <span className={`px-1.5 py-0.2 rounded text-[9px] font-extrabold ${filterLowScoringOnly ? "bg-rose-200 text-rose-800" : "bg-slate-100 text-slate-600"}`}>
                    &lt; 40%
                  </span>
                </div>
                <div className="text-base sm:text-lg font-black text-rose-600 mt-0.5 flex items-center justify-between">
                  <span>{examStats.lowScoringCount} {isRtl ? "طلبہ" : "Students"}</span>
                  <span className="text-[10px] font-semibold text-rose-500 underline hidden sm:inline">
                    {filterLowScoringOnly ? (isRtl ? "تمام دکھائیں" : "Show All") : (isRtl ? "فلٹر کریں" : "Filter")}
                  </span>
                </div>
              </button>
            </div>

            {filterLowScoringOnly && (
              <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-900 text-xs font-semibold flex items-center justify-between">
                <span>
                  {isRtl
                    ? `صرف وہ طلبہ دکھائے جا رہے ہیں جن کے نمبرات 40 فیصد سے کم ہیں (${displayedExamStudents.length})`
                    : `Filtered: Showing students with score < 40% (${displayedExamStudents.length} students).`}
                </span>
                <button
                  type="button"
                  onClick={() => setFilterLowScoringOnly(false)}
                  className="text-[11px] text-rose-700 underline font-bold hover:text-rose-900 cursor-pointer"
                >
                  {isRtl ? "فلٹر ختم کریں" : "Reset Filter"}
                </button>
              </div>
            )}

            {/* Students Marks Input Table (10 per Page) */}
            <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-2xs divide-y divide-slate-100">
              {displayedExamStudents.length === 0 ? (
                <div className="p-8 text-center text-xs text-slate-500">
                  {filterLowScoringOnly
                    ? (isRtl ? "کوئی طالب علم 40 فیصد سے کم نہیں ہے۔ بہترین کارکردگی!" : "No students scored below 40%. Great job! Click 'Reset Filter' to view full class.")
                    : (isRtl ? "اس کلاس میں کوئی طالب علم نہیں ہے۔" : "No students in this class.")}
                </div>
              ) : (
                paginatedExamStudents.map((st) => {
                const defaultMark = Math.min(40, Math.max(0, examTotalMarks));
                const val = Math.min(examTotalMarks, Math.max(0, marksInputMap[st.id] ?? defaultMark));
                const pct = examTotalMarks > 0 ? Math.round((val / examTotalMarks) * 100) : 0;
                return (
                  <div key={st.id} className="p-3 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-3">
                    <div className="flex items-center gap-2.5 sm:gap-3 min-w-0 flex-1">
                      {st.avatar_url ? (
                        <img
                          src={st.avatar_url}
                          alt={st.name}
                          className="w-8 h-8 rounded-full object-cover border border-slate-200 flex-shrink-0"
                        />
                      ) : (
                        <div className="w-8 h-8 rounded-lg bg-slate-100 flex items-center justify-center font-bold text-xs text-slate-600 flex-shrink-0">
                          {st.roll_no}
                        </div>
                      )}
                      <div className="min-w-0 flex-1">
                        <button
                          type="button"
                          onClick={() => {
                            setProfileModalInitialTab("overview");
                            setSelectedStudentForProfile(st);
                          }}
                          className="font-bold text-slate-900 text-xs sm:text-sm truncate text-start cursor-pointer hover:text-emerald-700 hover:underline transition-colors block max-w-full"
                          title="View Student Profile"
                        >
                          {st.name}
                        </button>
                        <div className="text-[10px] text-slate-400 truncate">ID: {st.student_id}</div>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between sm:justify-end gap-2 flex-shrink-0">
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            setProfileModalInitialTab("overview");
                            setSelectedStudentForProfile(st);
                          }}
                          className="px-2.5 py-1.5 min-h-[44px] sm:min-h-[36px] rounded-lg border border-slate-200 hover:border-emerald-500 hover:bg-emerald-50 text-slate-600 hover:text-emerald-700 text-[11px] font-semibold flex items-center gap-1 transition-all shadow-2xs cursor-pointer"
                          title="View Student Profile"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>{isRtl ? "پروفائل" : "Profile"}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setProfileModalInitialTab("reports");
                            setSelectedStudentForProfile(st);
                          }}
                          className="px-2.5 py-1.5 min-h-[44px] sm:min-h-[36px] rounded-lg border border-indigo-200 bg-indigo-50/70 hover:bg-indigo-100 text-indigo-700 text-[11px] font-semibold flex items-center gap-1 transition-all shadow-2xs cursor-pointer"
                          title="Add / View Teacher Remarks & Report"
                        >
                          <FileText className="w-3.5 h-3.5 text-indigo-600" />
                          <span>{isRtl ? "رپورٹ" : "Report"}</span>
                        </button>
                        {pct < 40 && (
                          <button
                            type="button"
                            onClick={() => {
                              setProfileModalInitialTab("reports");
                              setSelectedStudentForProfile(st);
                            }}
                            className="px-2 py-1.5 min-h-[44px] sm:min-h-[36px] rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-[11px] font-semibold flex items-center gap-1 transition-all shadow-2xs cursor-pointer"
                            title="Needs practice: add teacher remarks"
                          >
                            <AlertCircle className="w-3.5 h-3.5 text-rose-600" />
                            <span className="hidden sm:inline">{isRtl ? "توجہ طلب" : "Needs Practice"}</span>
                          </button>
                        )}
                      </div>

                      <div className="flex items-center gap-2">
                        <div className="flex items-center gap-1">
                          <input
                            type="number"
                            min={0}
                            max={examTotalMarks}
                            value={val}
                            onChange={(e) => {
                              const raw = Number(e.target.value);
                              const clamped = isNaN(raw) ? 0 : Math.min(examTotalMarks, Math.max(0, raw));
                              setMarksInputMap({ ...marksInputMap, [st.id]: clamped });
                            }}
                            className="w-16 px-2.5 py-2 min-h-[44px] rounded-xl border border-slate-300 text-sm font-bold text-end focus:outline-none focus:ring-2 focus:ring-emerald-500 tabular-nums"
                          />
                          <span className="text-xs text-slate-400 tabular-nums">/ {examTotalMarks}</span>
                        </div>

                        <span
                          className={`px-2 py-1 rounded text-[10px] font-bold tabular-nums ${
                            pct >= 80
                              ? "bg-emerald-50 text-emerald-700"
                              : pct >= 50
                              ? "bg-blue-50 text-blue-700"
                              : "bg-rose-50 text-rose-700"
                          }`}
                        >
                          {pct}%
                        </span>
                      </div>
                    </div>
                  </div>
                );
              }))}
            </div>

            <PaginationControls
              currentPage={effectiveExamsPage}
              totalItems={displayedExamStudents.length}
              pageSize={ATTENDANCE_PAGE_SIZE}
              onPageChange={setExamsPage}
              isRtl={isRtl}
            />
          </div>
        )}

        {/* ========================================================================= */}
        {/* TAB 4: PARENT-TEACHER MESSAGES (WITH QUIET HOURS) */}
        {/* ========================================================================= */}
        {activeTab === "messages" && (
          <div className="space-y-4">
            {/* Quiet Hours Banner */}
            <div
              className={`p-3.5 rounded-2xl border text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2 ${
                quietHoursInfo.isActive
                  ? "bg-purple-50 border-purple-200 text-purple-900"
                  : "bg-slate-50 border-slate-200 text-slate-700"
              }`}
            >
              <div className="flex items-center gap-2">
                <Clock className={`w-4 h-4 flex-shrink-0 ${quietHoursInfo.isActive ? "text-purple-600" : "text-slate-500"}`} />
                {quietHoursInfo.isActive ? (
                  <span>
                    <strong>
                      {isRtl ? `خاموش اوقات فعال ہیں (${quietHoursInfo.hoursText}):` : `Quiet Hours Active (${quietHoursInfo.hoursText}):`}
                    </strong>{" "}
                    {isRtl
                      ? "والدین کو اطلاع دی جاتی ہے کہ رات کے جوابات اگلی صبح موصول ہوں گے۔"
                      : "After-hours notifications are muted for parents until morning."}
                  </span>
                ) : (
                  <span>
                    <strong>{isRtl ? "معیاری اوقات کار:" : "Direct Messaging Active:"}</strong>{" "}
                    {isRtl
                      ? `والدین کے خاموش اوقات ${quietHoursInfo.hoursText} کے دوران لاگو ہوتے ہیں۔`
                      : `Quiet Hours schedule applies during ${quietHoursInfo.hoursText}.`}
                  </span>
                )}
              </div>
              <span
                className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase whitespace-nowrap self-start sm:self-auto ${
                  quietHoursInfo.isActive ? "bg-purple-200 text-purple-800" : "bg-emerald-50 text-emerald-700 border border-emerald-200"
                }`}
              >
                {quietHoursInfo.isActive ? (isRtl ? "محفوظ اوقات" : "Quiet Hours On") : (isRtl ? "لائیو چیٹ" : "Live Delivery")}
              </span>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-2xs grid grid-cols-1 md:grid-cols-3 min-h-[440px]">
              {/* Mobile Student Selector Dropdown (< 768px) */}
              <div className="p-3 border-b border-slate-100 bg-slate-50 md:hidden space-y-1">
                <label className="block text-[11px] font-bold uppercase text-slate-500">
                  {isRtl ? "طالب علم کی گفتگو منتخب کریں:" : "Select Student Conversation:"}
                </label>
                <select
                  value={selectedStudentForChat?.id || ""}
                  onChange={(e) => {
                    const st = classStudents.find((s) => s.id === e.target.value);
                    if (st) setSelectedStudentForChat(st);
                  }}
                  className="w-full px-3 py-2.5 min-h-[44px] rounded-xl border border-slate-300 bg-white font-bold text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                >
                  {classStudents.map((st) => {
                    const leave = studentLeaveMap[st.id];
                    return (
                      <option key={st.id} value={st.id}>
                        {leave ? `📋 [Leave: ${leave.date}] ` : ""}
                        {st.name} (Roll #{st.roll_no} • {st.parent_whatsapp})
                      </option>
                    );
                  })}
                </select>
              </div>

              {/* Desktop Student Thread Selector (>= 768px, 10 per Page) */}
              <div className="hidden md:flex md:flex-col justify-between border-e border-slate-100 p-3 space-y-2 bg-slate-50/50">
                <div className="space-y-2">
                  <div className="text-[11px] font-bold uppercase text-slate-400 px-2">
                    {isRtl ? "طلبہ کے ساتھ پیغامات" : "Student Conversations"}
                  </div>
                  <div className="space-y-1">
                    {paginatedChatStudents.map((st) => {
                      const active = selectedStudentForChat?.id === st.id;
                      const leave = studentLeaveMap[st.id];
                      return (
                        <button
                          key={st.id}
                          onClick={() => setSelectedStudentForChat(st)}
                          className={`w-full p-2.5 min-h-[44px] rounded-xl text-start text-xs transition-all flex items-center justify-between cursor-pointer ${
                            active
                              ? "bg-white border border-slate-200 font-bold text-slate-900 shadow-2xs"
                              : "hover:bg-slate-100 text-slate-600"
                          }`}
                        >
                          <div className="min-w-0 flex-1 pe-2">
                            <div className="flex items-center gap-1.5 truncate">
                              <span className="truncate">{st.name}</span>
                              {leave && (
                                <span className="px-1.5 py-0.5 rounded-full bg-amber-100 border border-amber-300 text-amber-900 font-bold text-[9px] flex items-center gap-0.5 flex-shrink-0">
                                  📋 {leave.date}
                                </span>
                              )}
                            </div>
                            <div className="text-[10px] text-slate-400 font-normal truncate" dir="ltr">
                              Parent: {st.parent_whatsapp}
                            </div>
                          </div>
                          <ChevronRight className="w-3.5 h-3.5 text-slate-400 flex-shrink-0 rtl:rotate-180" />
                        </button>
                      );
                    })}
                  </div>
                </div>
                {classStudents.length > ATTENDANCE_PAGE_SIZE && (
                  <PaginationControls
                    currentPage={effectiveChatStudentsPage}
                    totalItems={classStudents.length}
                    pageSize={ATTENDANCE_PAGE_SIZE}
                    onPageChange={setChatStudentsPage}
                    isRtl={isRtl}
                  />
                )}
              </div>

              {/* Chat Thread View */}
              <div className="md:col-span-2 flex flex-col justify-between p-3 sm:p-4 bg-white min-h-[360px]">
                {/* Active Header */}
                <div className="border-b border-slate-100 pb-3 flex flex-wrap items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <h3 className="font-bold text-slate-900 text-sm truncate">
                        {selectedStudentForChat ? selectedStudentForChat.name : "Select Student"} ({isRtl ? "والدین چیٹ" : "Parent Thread"})
                      </h3>
                      {selectedStudentForChat && studentLeaveMap[selectedStudentForChat.id] && (
                        <span className="px-2 py-0.5 rounded-full bg-amber-100 border border-amber-200 text-amber-900 font-bold text-[10px] flex items-center gap-1 flex-shrink-0">
                          📋 Leave: {studentLeaveMap[selectedStudentForChat.id].date}
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-slate-400 truncate" dir="ltr">
                      WhatsApp: {selectedStudentForChat?.parent_whatsapp} • 1-on-1 thread
                    </p>
                  </div>

                  {selectedStudentForChat && (
                    <button
                      type="button"
                      onClick={() => {
                        setProfileModalInitialTab("overview");
                        setSelectedStudentForProfile(selectedStudentForChat);
                      }}
                      className="px-3 py-1.5 min-h-[44px] sm:min-h-[36px] rounded-xl border border-slate-200 bg-slate-50 hover:bg-emerald-50 hover:border-emerald-300 text-slate-700 hover:text-emerald-800 text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>{isRtl ? "پروفائل" : "View Profile"}</span>
                    </button>
                  )}
                </div>

                {/* Messages Body */}
                <div className="flex-1 py-4 space-y-3 overflow-y-auto max-h-[300px]">
                  {chatMessages.length === 0 ? (
                    <div className="text-center text-xs text-slate-400 py-8">
                      {isRtl
                        ? "اس طالب علم کے ساتھ ابھی کوئی پیغام موجود نہیں۔ والدین کو پیغام بھیجنے کے لیے نیچے لکھیں۔"
                        : "No previous messages in this student thread. Type below to send a message to the parent."}
                    </div>
                  ) : (
                    chatMessages.map((msg) => {
                      const isTeacher = msg.sender_role === "TEACHER";
                      return (
                        <div
                          key={msg.id}
                          className={`flex flex-col ${isTeacher ? "items-end" : "items-start"}`}
                        >
                          <div
                            className={`max-w-[85%] p-3.5 rounded-2xl text-xs space-y-1 ${
                              isTeacher
                                ? "bg-slate-900 text-white rounded-br-none rtl:rounded-br-2xl rtl:rounded-bl-none"
                                : msg.content.includes("[LEAVE / ABSENCE NOTE]")
                                ? "bg-amber-50 border border-amber-200 text-amber-950 rounded-bl-none rtl:rounded-bl-2xl rtl:rounded-br-none shadow-2xs"
                                : "bg-slate-100 text-slate-900 rounded-bl-none rtl:rounded-bl-2xl rtl:rounded-br-none"
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2 text-[10px] font-bold opacity-70 mb-1">
                              <span>{isTeacher ? "You (Teacher)" : "Parent"}</span>
                              {msg.content.includes("[LEAVE / ABSENCE NOTE]") && (
                                <span className="px-1.5 py-0.2 rounded bg-amber-200 text-amber-900 font-extrabold text-[9px] uppercase tracking-wide">
                                  Leave Note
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

                {/* 1-Tap Quick Reply Chips */}
                <div className="pt-2 pb-1.5 flex items-center gap-1.5 overflow-x-auto no-scrollbar">
                  <span className="text-[10px] font-bold text-slate-400 uppercase flex-shrink-0">
                    {isRtl ? "فوری جواب:" : "Quick Replies:"}
                  </span>
                  {[
                    isRtl ? "نوٹ کر لیا، اپنا خیال رکھیں!" : "Noted, take care!",
                    isRtl ? "مطلع کرنے کا شکریہ۔" : "Thank you for informing.",
                    isRtl ? "براہ کرم کل کا کام مکمل کروا لیں۔" : "Please cover missed homework tomorrow.",
                    isRtl ? "اللہ تعالیٰ جلد صحت یاب فرمائے!" : "Get well soon!",
                  ].map((chip) => (
                    <button
                      key={chip}
                      type="button"
                      onClick={() => handleQuickReply(chip)}
                      className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-emerald-50 hover:text-emerald-700 hover:border-emerald-200 border border-transparent text-slate-600 text-[11px] font-medium whitespace-nowrap transition-all flex-shrink-0 cursor-pointer shadow-2xs"
                    >
                      {chip}
                    </button>
                  ))}
                </div>

                {/* Input form */}
                <form onSubmit={handleSendMessage} className="pt-2 border-t border-slate-100 flex items-center gap-2">
                  <input
                    type="text"
                    required
                    placeholder="Type message to parent..."
                    value={newMessageText}
                    onChange={(e) => setNewMessageText(e.target.value)}
                    className="flex-1 px-3.5 py-2.5 min-h-[44px] text-xs rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                  <button
                    type="submit"
                    className="w-11 h-11 min-w-[44px] min-h-[44px] rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white shadow-2xs transition-all flex items-center justify-center flex-shrink-0"
                    title="Send message"
                  >
                    <Send className="w-4 h-4" />
                  </button>
                </form>
              </div>
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* TAB 5: MY TIMETABLE & SCHEDULE */}
        {/* ========================================================================= */}
        {activeTab === "timetable" && (
          <div className="space-y-4">
            {/* Today's Schedule Highlight Banner */}
            {(() => {
              const jsDay = new Date().getDay();
              const dayCodeMap: Record<number, DayOfWeek | "SUN"> = {
                0: "SUN",
                1: "MON",
                2: "TUE",
                3: "WED",
                4: "THU",
                5: "FRI",
                6: "SAT",
              };
              const todayCode = dayCodeMap[jsDay];
              const dayLabels: Record<string, { en: string; ur: string }> = {
                MON: { en: "Monday", ur: "پیر" },
                TUE: { en: "Tuesday", ur: "منگل" },
                WED: { en: "Wednesday", ur: "بدھ" },
                THU: { en: "Thursday", ur: "جمعرات" },
                FRI: { en: "Friday", ur: "جمعہ" },
                SAT: { en: "Saturday", ur: "ہفتہ" },
                SUN: { en: "Sunday", ur: "اتوار" },
              };

              const todaysSlots =
                todayCode !== "SUN"
                  ? teacherSchedule.filter((s) => s.day_of_week === todayCode)
                  : [];

              const breakPeriods = schoolPeriods.filter((p) => p.type !== "TEACHING");
              const todaysTimeline =
                todayCode !== "SUN"
                  ? [
                      ...todaysSlots.map((slot) => ({
                        kind: "LECTURE" as const,
                        start_time: slot.start_time,
                        end_time: slot.end_time,
                        slot,
                      })),
                      ...(todaysSlots.length > 0
                        ? breakPeriods.map((bp) => ({
                            kind: "BREAK" as const,
                            start_time: bp.start_time,
                            end_time: bp.end_time,
                            period: bp,
                          }))
                        : []),
                    ].sort((a, b) => timeToMinutes(a.start_time) - timeToMinutes(b.start_time))
                  : [];

              return (
                <div className="p-4 rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-700 text-white shadow-sm space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className="p-1.5 rounded-lg bg-white/20 backdrop-blur-xs">
                        <Clock className="w-4 h-4 text-white" />
                      </div>
                      <div>
                        <span className="text-[10px] uppercase font-bold tracking-wider text-emerald-100 block">
                          {t.todaysSchedule || "Today's Schedule"}
                        </span>
                        <h2 className="font-extrabold text-sm sm:text-base">
                          {isRtl ? dayLabels[todayCode]?.ur : dayLabels[todayCode]?.en}
                          {todayCode !== "SUN" && ` (${todaysSlots.length} ${isRtl ? "کلاسز" : "Classes"})`}
                        </h2>
                      </div>
                    </div>

                    <span className="px-2.5 py-1 rounded-full bg-white/20 text-white font-semibold text-[11px] backdrop-blur-xs">
                      {todayCode === "SUN" ? (isRtl ? "ہفتہ وار تعطیل" : "Weekend") : `${todaysSlots.length} ${isRtl ? "شیڈول" : "Scheduled"}`}
                    </span>
                  </div>

                  {todayCode === "SUN" ? (
                    <div className="p-3 rounded-xl bg-white/10 text-xs text-emerald-50">
                      🌿 Sunday Weekend — School is closed today. Review your upcoming week below.
                    </div>
                  ) : todaysSlots.length === 0 ? (
                    <div className="p-3 rounded-xl bg-white/10 text-xs text-emerald-50">
                      No classes scheduled for you today.
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2 pt-1">
                      {todaysTimeline.map((item) => {
                        if (item.kind === "BREAK") {
                          return (
                            <div
                              key={item.period.id}
                              className="p-3 rounded-xl bg-amber-400/20 border border-amber-200/40 space-y-1 flex flex-col justify-center"
                            >
                              <div className="flex items-center justify-between text-[11px] font-mono text-amber-100 font-bold">
                                <span>
                                  {formatTime12h(item.period.start_time)} – {formatTime12h(item.period.end_time)}
                                </span>
                                <span className="text-[10px] px-1.5 py-0.5 rounded bg-amber-300/25 uppercase">
                                  {item.period.type === "ASSEMBLY"
                                    ? isRtl ? "اسمبلی" : "Assembly"
                                    : isRtl ? "وقفہ" : "Break"}
                                </span>
                              </div>
                              <div className="font-bold text-amber-50 text-xs sm:text-sm">
                                {isRtl && item.period.label_ur ? item.period.label_ur : item.period.label}
                              </div>
                            </div>
                          );
                        }

                        const { slot } = item;
                        const matchedPeriod = resolvePeriodForSlot(schoolPeriods, slot);
                        const periodLabel = slot.period_label || matchedPeriod?.label;
                        return (
                          <div
                            key={slot.id}
                            className="p-3 rounded-xl bg-white/15 backdrop-blur-xs border border-white/20 space-y-1 hover:bg-white/25 transition-all"
                          >
                            <div className="flex items-center justify-between gap-1 text-[11px] font-mono text-emerald-100 font-bold">
                              <span>
                                {formatTime12h(slot.start_time)} – {formatTime12h(slot.end_time)}
                              </span>
                              <span className="text-[10px] px-1.5 py-0.5 rounded bg-white/20 uppercase">
                                {slot.class_name} ({slot.section})
                              </span>
                            </div>
                            <div className="flex items-center justify-between gap-2">
                              <div className="font-extrabold text-white text-sm truncate">{slot.subject}</div>
                              {periodLabel && (
                                <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-slate-900/40 text-emerald-100 flex-shrink-0">
                                  {periodLabel}
                                </span>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })()}

            {/* Weekly Schedule Filter & List */}
            <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs p-4 sm:p-5 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3">
                <div>
                  <h3 className="font-bold text-slate-900 text-sm">
                    {t.mySchedule || "Full Weekly Timetable"}
                  </h3>
                  <p className="text-xs text-slate-500">
                    Showing all periods assigned to {currentUser?.name} across classes.
                  </p>
                </div>

                {/* Day Filter Pills */}
                <div className="flex items-center gap-1.5 overflow-x-auto whitespace-nowrap scrollbar-none py-1.5">
                  {(["ALL", "MON", "TUE", "WED", "THU", "FRI", "SAT"] as const).map((d) => {
                    const active = selectedScheduleDay === d;
                    const labels: Record<string, string> = {
                      ALL: "All",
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
                        onClick={() => setSelectedScheduleDay(d)}
                        className={`px-4 py-2 min-h-[40px] rounded-xl text-xs font-semibold whitespace-nowrap transition-all flex-shrink-0 ${
                          active
                            ? "bg-slate-900 text-white shadow-2xs font-bold"
                            : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                        }`}
                      >
                        {labels[d]}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Weekly Period Cards */}
              {(() => {
                const dayLabels: Record<DayOfWeek, { en: string; ur: string }> = {
                  MON: { en: "Monday", ur: "پیر" },
                  TUE: { en: "Tuesday", ur: "منگل" },
                  WED: { en: "Wednesday", ur: "بدھ" },
                  THU: { en: "Thursday", ur: "جمعرات" },
                  FRI: { en: "Friday", ur: "جمعہ" },
                  SAT: { en: "Saturday", ur: "ہفتہ" },
                };

                const filtered = teacherSchedule.filter((slot) => {
                  if (selectedScheduleDay === "ALL") return true;
                  return slot.day_of_week === selectedScheduleDay;
                });

                const breakSlots = schoolPeriods.filter((p) => p.type !== "TEACHING");

                if (filtered.length === 0) {
                  return (
                    <div className="text-center py-10 text-slate-400 space-y-2">
                      <Clock className="w-8 h-8 mx-auto opacity-30" />
                      <p className="text-xs font-medium">
                        {t.noClassesToday || "No classes scheduled for this period."}
                      </p>
                    </div>
                  );
                }

                // When filtering to a single day, interleave Break/Assembly slots chronologically
                if (selectedScheduleDay !== "ALL") {
                  const dayTimeline = [
                    ...filtered.map((slot) => ({
                      kind: "LECTURE" as const,
                      start_time: slot.start_time,
                      slot,
                    })),
                    ...breakSlots.map((bp) => ({
                      kind: "BREAK" as const,
                      start_time: bp.start_time,
                      period: bp,
                    })),
                  ].sort((a, b) => timeToMinutes(a.start_time) - timeToMinutes(b.start_time));

                  return (
                    <div className="space-y-2.5">
                      {dayTimeline.map((entry) => {
                        if (entry.kind === "BREAK") {
                          return (
                            <div
                              key={entry.period.id}
                              className="p-3 rounded-xl bg-amber-50/80 border border-amber-200 flex items-center justify-between gap-3 text-xs"
                            >
                              <div className="flex items-center gap-2">
                                <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 border border-amber-300 text-[10px] font-bold">
                                  {entry.period.type === "ASSEMBLY"
                                    ? isRtl ? "اسمبلی" : "Assembly"
                                    : isRtl ? "وقفہ / بریک" : "Break"}
                                </span>
                                <span className="font-bold text-amber-950">
                                  {isRtl && entry.period.label_ur ? entry.period.label_ur : entry.period.label}
                                </span>
                              </div>
                              <span className="text-[11px] font-mono font-bold text-amber-800 bg-white px-2.5 py-1 rounded-lg border border-amber-200">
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
                            className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 hover:border-emerald-300 transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
                          >
                            <div className="space-y-1">
                              <div className="flex items-center gap-2 flex-wrap">
                                {periodLabel && (
                                  <span className="px-2 py-0.5 rounded-md bg-slate-900 text-white text-[10px] font-bold">
                                    {periodLabel}
                                  </span>
                                )}
                                <span className="font-extrabold text-slate-900 text-sm">{slot.subject}</span>
                              </div>
                              <div className="text-xs text-slate-600 flex items-center gap-1">
                                <BookOpen className="w-3 h-3 text-slate-400" />
                                <span>
                                  {slot.class_name} (Section {slot.section})
                                </span>
                              </div>
                            </div>
                            <span className="text-[11px] font-mono font-bold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-lg border border-emerald-200 self-start sm:self-center">
                              {formatTime12h(slot.start_time)} – {formatTime12h(slot.end_time)}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  );
                }

                return (
                  <div className="space-y-3.5">
                    {breakSlots.length > 0 && (
                      <div className="p-3 rounded-xl bg-amber-50/70 border border-amber-200/90 flex flex-wrap items-center gap-2 text-xs">
                        <span className="font-bold text-amber-900">
                          {isRtl ? "روزانہ وقفہ و اسمبلی:" : "Daily Breaks & Assembly:"}
                        </span>
                        {breakSlots.map((bp) => (
                          <span
                            key={bp.id}
                            className="px-2.5 py-1 rounded-lg bg-white border border-amber-200 text-amber-900 font-semibold text-[11px] inline-flex items-center gap-1.5"
                          >
                            <span>{isRtl && bp.label_ur ? bp.label_ur : bp.label}:</span>
                            <span className="font-mono font-bold text-amber-700">
                              {formatTime12h(bp.start_time)} – {formatTime12h(bp.end_time)}
                            </span>
                          </span>
                        ))}
                      </div>
                    )}

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                      {filtered.map((slot) => {
                        const matchedPeriod = resolvePeriodForSlot(schoolPeriods, slot);
                        const periodLabel = slot.period_label || matchedPeriod?.label;
                        return (
                          <div
                            key={slot.id}
                            className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 hover:border-emerald-300 transition-all space-y-2"
                          >
                            <div className="flex items-center justify-between gap-1.5 flex-wrap">
                              <div className="flex items-center gap-1.5">
                                <span className="px-2 py-0.5 rounded-full bg-slate-200/80 text-slate-800 text-[10px] font-bold">
                                  {isRtl ? dayLabels[slot.day_of_week]?.ur : dayLabels[slot.day_of_week]?.en}
                                </span>
                                {periodLabel && (
                                  <span className="px-2 py-0.5 rounded-md bg-slate-900 text-white text-[10px] font-bold">
                                    {periodLabel}
                                  </span>
                                )}
                              </div>
                              <span className="text-[11px] font-mono font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                                {formatTime12h(slot.start_time)} – {formatTime12h(slot.end_time)}
                              </span>
                            </div>

                            <div>
                              <div className="font-extrabold text-slate-900 text-sm">{slot.subject}</div>
                              <div className="text-xs text-slate-600 flex items-center gap-1 mt-0.5">
                                <BookOpen className="w-3 h-3 text-slate-400" />
                                <span>
                                  {slot.class_name} (Section {slot.section})
                                </span>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })()}
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* TAB 6: PERSONAL SETTINGS & ACCOUNT SECURITY */}
        {/* ========================================================================= */}
        {activeTab === "settings" && (
          <UserSettingsTab
            currentUser={currentUser}
            onUserUpdate={(updated) => setCurrentUser(updated)}
          />
        )}
      </div>

      {/* ========================================================================= */}
      {/* REUSABLE STUDENT PROFILE MODAL */}
      {/* ========================================================================= */}
      <StudentProfileModal
        student={selectedStudentForProfile}
        onClose={() => setSelectedStudentForProfile(null)}
        schoolName={schoolData?.name || "Beacon Grammar School"}
        showFeeInfo={false}
        initialTab={profileModalInitialTab}
        teacherName={currentUser?.name}
        teacherId={currentUser?.id}
        canAddReport={true}
      />
    </DashboardShell>
  );
}
