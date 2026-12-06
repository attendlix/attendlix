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
} from "lucide-react";
import {
  getCurrentUser,
  getSchool,
  getClasses,
  getStudents,
  getDailyAttendance,
  getDailyAttendanceDetails,
  saveClassAttendance,
  getOfflineAttendanceQueue,
  syncOfflineAttendanceQueue,
  getHomeworkList,
  addHomework,
  getExamMarks,
  saveExamMarksBatch,
  getStudentMessages,
  getAllTeacherMessages,
  sendTeacherMessage,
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
  getTodayDateStr,
  getPastDateStr,
  DAYS_ORDER,
  logout,
} from "@/lib/store";
import { User, SchoolClass, Student, AttendanceStatus, Homework, ExamMark, ChatMessage, TimetableSlot, DayOfWeek, SchoolPeriod, SchoolSubject, StaffAttendanceRecord, StaffAttendanceStatus, Announcement } from "@/lib/types";
import { LanguageToggle, useLanguage } from "@/context/LanguageContext";
import { useNotifications } from "@/context/NotificationContext";
import DashboardShell from "@/components/DashboardShell";
import UserSettingsTab from "@/components/UserSettingsTab";
import StudentProfileModal from "@/components/StudentProfileModal";
import PaginationControls from "@/components/PaginationControls";
import { SparklineGreenWave, SparklineBluePulse, MiniBarChart, SparklineAmberWave } from "@/components/MiniCharts";
import { getAbsentAlertWhatsAppUrl, dispatchWhatsAppWebhook, normalizePakistaniPhone } from "@/lib/whatsapp";

const ATTENDANCE_PAGE_SIZE = 10;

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

  // Timetable State
  const [teacherSchedule, setTeacherSchedule] = useState<TimetableSlot[]>([]);
  const [schoolPeriods, setSchoolPeriods] = useState<SchoolPeriod[]>([]);
  const [schoolSubjects, setSchoolSubjects] = useState<SchoolSubject[]>([]);
  const [selectedScheduleDay, setSelectedScheduleDay] = useState<DayOfWeek | "ALL">("ALL");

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
  const [teacherAttMonthFilter, setTeacherAttMonthFilter] = useState<string>("ALL");
  const [teacherAttStatusFilter, setTeacherAttStatusFilter] = useState<"ALL" | "PRESENT" | "LATE" | "ABSENT" | "ON_LEAVE">("ALL");
  const [teacherAttDateMode, setTeacherAttDateMode] = useState<"ALL" | "TODAY" | "YESTERDAY" | "CUSTOM">("ALL");
  const [teacherAttCalendarDate, setTeacherAttCalendarDate] = useState<string>("");
  const [myAttPage, setMyAttPage] = useState<number>(1);

  // Tab 2: Homework State
  const [homeworkList, setHomeworkList] = useState<Homework[]>([]);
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

  // Tab 4: Messages State
  const [selectedStudentForChat, setSelectedStudentForChat] = useState<Student | null>(null);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [newMessageText, setNewMessageText] = useState("");
  const [quietHoursInfo, setQuietHoursInfo] = useState({ isActive: false, hoursText: "8:00 PM – 7:00 AM" });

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

    // Check online status
    if (typeof window !== "undefined") {
      setIsOnline(navigator.onLine);
      const handleOnline = () => {
        setIsOnline(true);
        handleAutoSync();
      };
      const handleOffline = () => setIsOnline(false);

      window.addEventListener("online", handleOnline);
      window.addEventListener("offline", handleOffline);
      const handleAnnUpdate = () => {
        setAnnouncements(getAnnouncementsForAudience(user.school_id, "TEACHER"));
      };
      const handlePeriodsUpdate = () => {
        setSchoolPeriods(getSchoolPeriods(user.school_id));
        setTeacherSchedule(getTeacherTimetable(user.school_id, user.id));
      };
      const handleSubjectsUpdate = () => {
        setSchoolSubjects(getSchoolSubjects(user.school_id));
        setTeacherSchedule(getTeacherTimetable(user.school_id, user.id));
      };
      const handleStorageSync = () => {
        handleAnnUpdate();
        handleSubjectsUpdate();
      };
      window.addEventListener("attendlix:announcements-updated", handleAnnUpdate);
      window.addEventListener("attendlix:periods-updated", handlePeriodsUpdate);
      window.addEventListener("attendlix:subjects-updated", handleSubjectsUpdate);
      window.addEventListener("storage", handleStorageSync);

      setQuietHoursInfo(isQuietHoursActive());
      updateQueueCount();

      return () => {
        window.removeEventListener("online", handleOnline);
        window.removeEventListener("offline", handleOffline);
        window.removeEventListener("attendlix:announcements-updated", handleAnnUpdate);
        window.removeEventListener("attendlix:periods-updated", handlePeriodsUpdate);
        window.removeEventListener("attendlix:subjects-updated", handleSubjectsUpdate);
        window.removeEventListener("storage", handleStorageSync);
      };
    }
  }, []);

  // Update students when selected class changes
  useEffect(() => {
    if (!selectedClassId || !currentUser) return;
    const allStudents = getStudents(currentUser.school_id, true);
    const filtered = allStudents.filter((s) => s.class_id === selectedClassId);
    setClassStudents(filtered);

    // Initialize Attendance & Remarks maps with existing or default all to PRESENT
    const existingDetails = getDailyAttendanceDetails(currentUser.school_id, selectedClassId, selectedDate);
    const map: Record<string, AttendanceStatus> = {};
    const rMap: Record<string, string> = {};
    filtered.forEach((st) => {
      map[st.id] = existingDetails[st.id]?.status || "PRESENT";
      rMap[st.id] = existingDetails[st.id]?.remarks || "";
    });
    setAttendanceMap(map);
    setRemarksMap(rMap);

    // Load Homework
    const hw = getHomeworkList(currentUser.school_id, selectedClassId);
    setHomeworkList(hw);

    // Load Exam marks
    const existingMarks = getExamMarks(currentUser.school_id, selectedClassId, examName, examSubject);
    const marksMap: Record<string, number> = {};
    filtered.forEach((st) => {
      const found = existingMarks.find((m) => m.student_id === st.id);
      marksMap[st.id] = found ? found.obtained_marks : 40; // Default sensible score
    });
    setMarksInputMap(marksMap);

    // Set default chat student
    if (filtered.length > 0) {
      setSelectedStudentForChat(filtered[0]);
    }
  }, [selectedClassId, selectedDate, currentUser]);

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

  // Refresh marks input map whenever class, exam name, or subject changes
  useEffect(() => {
    if (!selectedClassId || !currentUser || !examSubject) return;
    const existingMarks = getExamMarks(currentUser.school_id, selectedClassId, examName, examSubject);
    const marksMap: Record<string, number> = {};
    classStudents.forEach((st) => {
      const found = existingMarks.find((m) => m.student_id === st.id);
      marksMap[st.id] = found ? found.obtained_marks : 40;
    });
    setMarksInputMap(marksMap);
  }, [selectedClassId, examName, examSubject, currentUser, classStudents]);

  // Load chat messages when selected chat student changes
  useEffect(() => {
    if (!currentUser || !selectedStudentForChat) return;
    const msgs = getStudentMessages(currentUser.school_id, selectedStudentForChat.id);
    setChatMessages(msgs);
  }, [selectedStudentForChat, currentUser]);

  const updateQueueCount = () => {
    const queue = getOfflineAttendanceQueue();
    setOfflineQueueCount(queue.length);
  };

  const handleAutoSync = async () => {
    const result = await syncOfflineAttendanceQueue();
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
        `✓ Attendance Saved! ${result.savedCount - result.absentCount} Present, ${result.absentCount} Absent. Automated WhatsApp alert triggered for absent parents.`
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

    sendTeacherMessage(currentUser.school_id, st.id, st.name, message, "TEACHER");
    setNotifiedAbsentIds((prev) => [...prev, st.id]);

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
        sendTeacherMessage(currentUser.school_id, st.id, st.name, message, "TEACHER");
        count++;
      }
    });

    setNotifiedAbsentIds((prev) => [...prev, ...absentStudents.map((s) => s.id)]);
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

    const todayStr = new Date().toISOString().split("T")[0];
    addHomework(currentUser.school_id, selectedClassId, {
      ...hwFormData,
      assigned_date: todayStr,
      due_date: todayStr,
      teacher_id: currentUser.id,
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
    setShowHwForm(false);
    setHwFormData({
      subject: "Mathematics",
      title: "",
      description: "",
    });
    setHwSuccessNotice("✓ Homework posted successfully! Parents notified via portal.");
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
    let totalMarksObtained = 0;
    let highest = 0;
    let lowCount = 0;

    classStudents.forEach((st) => {
      const val = marksInputMap[st.id] ?? 40;
      totalMarksObtained += val;
      if (val > highest) highest = val;
      const pct = (val / examTotalMarks) * 100;
      if (pct < 40) lowCount++;
    });

    const avgPct = Math.round((totalMarksObtained / (classStudents.length * examTotalMarks)) * 100);
    return { avgPct, highestScore: highest, lowScoringCount: lowCount };
  }, [classStudents, marksInputMap, examTotalMarks]);

  const displayedExamStudents = useMemo(() => {
    if (!filterLowScoringOnly) return classStudents;
    return classStudents.filter((st) => {
      const val = marksInputMap[st.id] ?? 40;
      const pct = examTotalMarks > 0 ? (val / examTotalMarks) * 100 : 0;
      return pct < 40;
    });
  }, [classStudents, filterLowScoringOnly, marksInputMap, examTotalMarks]);

  // Leave Request Detection for all students in class
  const studentLeaveMap = useMemo(() => {
    if (!currentUser) return {};
    const allMsgs = getAllTeacherMessages(currentUser.school_id);
    const map: Record<string, { date: string; noteText: string }> = {};

    allMsgs.forEach((m) => {
      if (m.sender_role === "PARENT" && m.content.includes("[LEAVE / ABSENCE NOTE]")) {
        const dateMatch = m.content.match(/Date:\s*([^\n\r]+)/i);
        const leaveDate = dateMatch ? dateMatch[1].trim() : "Recent";
        map[m.student_id] = {
          date: leaveDate,
          noteText: m.content,
        };
      }
    });

    return map;
  }, [currentUser, chatMessages]);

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

  const availableTeacherMonths = useMemo(() => {
    const set = new Set<string>();
    teacherStaffHistory.forEach((r) => {
      if (r.date && r.date.length >= 7) {
        set.add(r.date.slice(0, 7));
      }
    });
    return Array.from(set).sort((a, b) => b.localeCompare(a));
  }, [teacherStaffHistory]);

  const formatTeacherMonthName = (yearMonth: string) => {
    if (yearMonth === "ALL") return isRtl ? "تمام مہینے (All Months)" : "All Recorded Months";
    try {
      const [y, m] = yearMonth.split("-").map(Number);
      const d = new Date(y, m - 1, 1);
      return d.toLocaleDateString(isRtl ? "ur-PK" : "en-PK", { month: "long", year: "numeric" });
    } catch {
      return yearMonth;
    }
  };

  const teacherTodayDateStr = getTodayDateStr();
  const teacherYesterdayDateStr = getPastDateStr(1);

  const selectedTeacherAttDateStr = useMemo(() => {
    if (teacherAttDateMode === "TODAY") return teacherTodayDateStr;
    if (teacherAttDateMode === "YESTERDAY") return teacherYesterdayDateStr;
    if (teacherAttDateMode === "CUSTOM" && teacherAttCalendarDate) return teacherAttCalendarDate;
    return "";
  }, [teacherAttDateMode, teacherAttCalendarDate, teacherTodayDateStr, teacherYesterdayDateStr]);

  const filteredTeacherStaffHistory = useMemo(() => {
    return teacherStaffHistory.filter((r) => {
      if (selectedTeacherAttDateStr) {
        if (r.date !== selectedTeacherAttDateStr) return false;
      } else if (teacherAttMonthFilter !== "ALL" && !r.date.startsWith(teacherAttMonthFilter)) {
        return false;
      }
      if (teacherAttStatusFilter !== "ALL" && r.status !== teacherAttStatusFilter) {
        return false;
      }
      return true;
    });
  }, [teacherStaffHistory, teacherAttMonthFilter, teacherAttStatusFilter, selectedTeacherAttDateStr]);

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

  const selectedDateTeacherRecord = useMemo(() => {
    if (!selectedTeacherAttDateStr) return null;
    return teacherStaffHistory.find((r) => r.date === selectedTeacherAttDateStr) || null;
  }, [teacherStaffHistory, selectedTeacherAttDateStr]);

  const assignedClassesRollCallToday = useMemo(() => {
    if (!currentUser || classesList.length === 0) return [];
    const mine = classesList.filter(
      (c) =>
        c.class_teacher_name &&
        currentUser.name &&
        c.class_teacher_name.trim().toLowerCase() === currentUser.name.trim().toLowerCase()
    );
    const targetClasses = mine.length > 0 ? mine : classesList;
    return targetClasses.map((cls) => {
      const records = getDailyAttendance(currentUser.school_id, cls.id, teacherTodayDateStr);
      const statuses = Object.values(records);
      const presentCnt = statuses.filter((st) => st === "PRESENT" || st === "LATE").length;
      return {
        cls,
        isSubmitted: statuses.length > 0,
        markedCount: statuses.length,
        presentCount: presentCnt,
      };
    });
  }, [currentUser, classesList, teacherTodayDateStr, attendanceSavedNotice, activeTab]);

  const recordsInMonthForTeacher = useMemo(() => {
    return teacherStaffHistory.filter((r) =>
      teacherAttMonthFilter === "ALL" ? true : r.date.startsWith(teacherAttMonthFilter)
    );
  }, [teacherStaffHistory, teacherAttMonthFilter]);

  const presentCountInMonth = recordsInMonthForTeacher.filter((r) => r.status === "PRESENT").length;
  const lateCountInMonth = recordsInMonthForTeacher.filter((r) => r.status === "LATE").length;
  const absentCountInMonth = recordsInMonthForTeacher.filter((r) => r.status === "ABSENT").length;
  const leaveCountInMonth = recordsInMonthForTeacher.filter((r) => r.status === "ON_LEAVE").length;

  const totalTeacherDays = teacherStaffHistory.length;
  const totalTeacherPresent = teacherStaffHistory.filter((r) => r.status === "PRESENT").length;
  const totalTeacherLate = teacherStaffHistory.filter((r) => r.status === "LATE").length;
  const totalTeacherAbsent = teacherStaffHistory.filter((r) => r.status === "ABSENT").length;
  const totalTeacherLeave = teacherStaffHistory.filter((r) => r.status === "ON_LEAVE").length;
  const teacherAttPercent =
    totalTeacherDays > 0
      ? Math.round(((totalTeacherPresent + totalTeacherLate) / totalTeacherDays) * 100)
      : 96;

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

  // Filtered school announcements for dedicated tab
  const filteredAnnouncements = useMemo(() => {
    return announcements.filter((ann) => {
      const matchesPriority = announcementFilter === "ALL" || ann.priority === announcementFilter;
      const q = announcementSearch.toLowerCase().trim();
      const matchesQuery = !q || ann.title.toLowerCase().includes(q) || ann.content.toLowerCase().includes(q);
      return matchesPriority && matchesQuery;
    });
  }, [announcements, announcementFilter, announcementSearch]);

  const teacherNavItems = [
    { id: "overview", label: t.tabOverview || (isRtl ? "اوور ویو اور سمری" : "Overview"), icon: School },
    { id: "attendance", label: isRtl ? "حاضری" : "Attendance", icon: CalendarCheck },
    { id: "homework", label: t.tabHomework || "Homework Diary", icon: BookOpen },
    { id: "timetable", label: t.mySchedule || "My Schedule", icon: Clock },
    { id: "exams", label: t.tabExams || "Exam Marks", icon: Award },
    { id: "messages", label: t.tabChat || "Parent Messages", icon: MessageSquare },
    { id: "announcements", label: isRtl ? "اسکول اعلانات" : "Announcements", icon: Megaphone, badge: announcements.length > 0 ? announcements.length : undefined },
    { id: "settings", label: t.tabSettings || "Settings", icon: Settings },
  ];

  const headerExtra = (
    <div className="flex items-center gap-1.5 sm:gap-2">
      {/* Offline / Online Network Indicator */}
      <button
        type="button"
        onClick={() => setIsOnline(!isOnline)}
        title="Click to toggle simulated offline mode"
        className={`px-2.5 sm:px-3 py-1.5 rounded-full text-xs font-semibold flex items-center gap-1.5 border transition-all min-h-[36px] ${
          isOnline
            ? "bg-emerald-50 text-emerald-700 border-emerald-200"
            : "bg-amber-100 text-amber-800 border-amber-300 animate-pulse"
        }`}
      >
        {isOnline ? (
          <>
            <Wifi className="w-3.5 h-3.5 text-emerald-600 flex-shrink-0" />
            <span className="hidden xs:inline">Online</span>
          </>
        ) : (
          <>
            <WifiOff className="w-3.5 h-3.5 text-amber-700 flex-shrink-0" />
            <span>Offline</span>
          </>
        )}
      </button>

      {/* Offline Sync Button if items queued */}
      {offlineQueueCount > 0 && (
        <button
          type="button"
          onClick={handleAutoSync}
          className="px-2.5 sm:px-3 py-1.5 rounded-full bg-slate-900 text-white text-xs font-semibold flex items-center gap-1.5 shadow-2xs hover:bg-slate-800 transition-all flex-shrink-0 min-h-[36px]"
          title="Sync offline attendance records to cloud"
        >
          <RefreshCw className="w-3.5 h-3.5 text-emerald-400" />
          <span>Sync ({offlineQueueCount})</span>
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
        {/* TAB 0: TEACHER OVERVIEW & DAILY SUMMARY */}
        {/* ========================================================================= */}
        {activeTab === "overview" && (
          <div className="space-y-6">
            {/* Header / Welcome Strip */}
            <div className="p-5 rounded-2xl bg-white border border-slate-200/90 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-3.5">
                {currentUser?.avatar_url ? (
                  <img
                    src={currentUser.avatar_url}
                    alt={currentUser?.name || "Teacher"}
                    className="w-13 h-13 rounded-2xl object-cover border-2 border-emerald-300 shadow-2xs flex-shrink-0"
                  />
                ) : (
                  <div className="w-13 h-13 rounded-2xl bg-[#0B3B2E] text-emerald-300 flex items-center justify-center font-extrabold text-lg shadow-2xs flex-shrink-0">
                    {currentUser?.name?.charAt(0) || "T"}
                  </div>
                )}
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight">
                      {currentUser?.name || "Teacher"}
                    </h1>
                    <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-emerald-100 text-emerald-800 border border-emerald-300">
                      FACULTY / TEACHER
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {schoolData?.name || "Beacon Grammar School"} ({schoolData?.city || "Lahore"}) • {classesList.length} Assigned {classesList.length === 1 ? "Class" : "Classes"}
                  </p>
                </div>
              </div>

              {/* Quick Jump Shortcuts */}
              <div className="flex items-center gap-2 flex-wrap self-start sm:self-auto">
                <button
                  type="button"
                  onClick={() => {
                    setAttendanceViewMode("class");
                    setActiveTab("attendance");
                  }}
                  className="px-3.5 py-2 min-h-[44px] rounded-xl text-xs font-bold bg-[#064E3B] hover:bg-[#053E2F] text-white shadow-2xs transition-all flex items-center gap-1.5 cursor-pointer"
                >
                  <CalendarCheck className="w-3.5 h-3.5 text-emerald-300" />
                  <span>{isRtl ? "کلاس رول کال" : "Roll-Call"}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab("homework")}
                  className="px-3.5 py-2 min-h-[44px] rounded-xl text-xs font-bold bg-slate-50 hover:bg-slate-100 text-slate-700 border border-slate-200 shadow-2xs transition-all flex items-center gap-1.5 cursor-pointer"
                >
                  <BookOpen className="w-3.5 h-3.5 text-slate-500" />
                  <span>{isRtl ? "ڈائری" : "Homework"}</span>
                </button>
              </div>
            </div>

            {/* Teacher Check-in Notice Alert if active */}
            {checkInNotice && (
              <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-300 text-emerald-800 text-xs font-semibold flex items-center justify-between gap-2 shadow-2xs">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                  <span>{checkInNotice}</span>
                </div>
                <button onClick={() => setCheckInNotice(null)} className="text-emerald-700 hover:text-emerald-900 text-xs font-bold cursor-pointer">✕</button>
              </div>
            )}

            {/* Teacher Daily Check-In / Check-Out Self-Service Bar */}
            <div className="bg-white p-3.5 sm:p-4 rounded-2xl border border-slate-200 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-start sm:items-center gap-3">
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 shadow-2xs ${
                  todayStaffRecord?.check_out_time
                    ? "bg-emerald-100 text-emerald-700"
                    : todayStaffRecord?.check_in_time
                    ? "bg-blue-100 text-blue-700"
                    : "bg-slate-100 text-slate-700"
                }`}>
                  <UserCheck className="w-5 h-5" />
                </div>

                <div className="space-y-0.5 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-bold text-slate-900 text-sm">{t.staffAttendanceTitle || "Daily Staff Attendance"}</span>
                    {todayStaffRecord?.status === "PRESENT" && (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-300">
                        {t.present || "Present"}
                      </span>
                    )}
                    {todayStaffRecord?.status === "LATE" && (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800 border border-amber-300">
                        {t.late || "Late"}
                      </span>
                    )}
                    {todayStaffRecord?.status === "ON_LEAVE" && (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-sky-100 text-sky-800 border border-sky-300">
                        {t.onLeave || "On Leave"}
                      </span>
                    )}
                    {!todayStaffRecord?.check_in_time && (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-600 border border-slate-200">
                        {t.notCheckedInYet || "Not Checked In"}
                      </span>
                    )}
                  </div>

                  <div className="text-xs text-slate-500 flex items-center gap-1.5 flex-wrap">
                    {todayStaffRecord?.check_in_time ? (
                      <span>
                        <strong className="text-slate-800">{t.checkIn || "Check-In"}:</strong> {todayStaffRecord.check_in_time}
                        {todayStaffRecord.check_out_time && (
                          <> • <strong className="text-slate-800">{t.checkOut || "Check-Out"}:</strong> {todayStaffRecord.check_out_time}</>
                        )}
                      </span>
                    ) : (
                      <span>{t.schoolHoursNotice || "Morning check-in opens at 7:30 AM (Late after 8:15 AM)"}</span>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2 flex-shrink-0 self-end sm:self-center w-full sm:w-auto">
                <button
                  type="button"
                  onClick={() => {
                    setAttendanceViewMode("personal");
                    setActiveTab("attendance");
                  }}
                  className="px-3 py-2 rounded-xl text-xs font-semibold bg-slate-50 hover:bg-slate-100 text-slate-700 border border-slate-200 transition-all flex items-center gap-1.5 min-h-[44px] shadow-2xs cursor-pointer"
                >
                  <Clock className="w-3.5 h-3.5" />
                  <span>{isRtl ? "مکمل لاگ" : "View Log"}</span>
                </button>

                {!todayStaffRecord?.check_in_time ? (
                  <button
                    type="button"
                    onClick={handleTeacherCheckIn}
                    className="w-full sm:w-auto px-4 py-2.5 rounded-xl bg-[#0B3B2E] hover:bg-[#082C22] text-white text-xs font-bold shadow-sm transition-all flex items-center justify-center gap-2 min-h-[44px] cursor-pointer"
                  >
                    <LogIn className="w-4 h-4" />
                    <span>{t.checkInNow || "Check-In Now"}</span>
                  </button>
                ) : !todayStaffRecord?.check_out_time ? (
                  <button
                    type="button"
                    onClick={handleTeacherCheckOut}
                    className="w-full sm:w-auto px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold shadow-2xs hover:shadow-md transition-all flex items-center justify-center gap-2 min-h-[44px] cursor-pointer"
                  >
                    <LogOut className="w-4 h-4 text-emerald-400" />
                    <span>{t.checkOutNow || "Check-Out Now"}</span>
                  </button>
                ) : (
                  <div className="w-full sm:w-auto flex items-center justify-center gap-1.5 text-xs font-bold text-emerald-700 bg-emerald-50 px-3 py-2.5 rounded-xl border border-emerald-200 min-h-[44px]">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    <span>Shift Completed</span>
                  </div>
                )}
              </div>
            </div>

            {/* 4 Summary Metric Cards (Clickable shortcuts to My Attendance) */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
              <div
                onClick={() => {
                  setTeacherAttStatusFilter("ALL");
                  setAttendanceViewMode("personal");
                  setActiveTab("attendance");
                }}
                className="p-4 rounded-2xl bg-white border border-slate-100 shadow-[0_8px_30px_rgb(0,0,0,0.04)] hover:shadow-md hover:-translate-y-0.5 hover:border-emerald-300 transition-all cursor-pointer relative overflow-hidden group"
              >
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    {isRtl ? "حاضری کی شرح" : "Attendance Rate"}
                  </span>
                  <div className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center group-hover:bg-emerald-100 transition-colors">
                    <CheckCircle2 className="w-4 h-4" />
                  </div>
                </div>
                <div className="mt-2 flex items-baseline gap-2">
                  <span className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
                    {teacherAttPercent}%
                  </span>
                  <span className="text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded">
                    {teacherAttPercent >= 90 ? "Excellent" : "Standard"}
                  </span>
                </div>
                <div className="mt-2 flex items-center justify-between">
                  <span className="text-[11px] text-slate-500">
                    {totalTeacherDays} {isRtl ? "کل کام کے دن" : "working days"}
                  </span>
                  <SparklineGreenWave />
                </div>
              </div>

              <div
                onClick={() => {
                  setTeacherAttStatusFilter("PRESENT");
                  setAttendanceViewMode("personal");
                  setActiveTab("attendance");
                }}
                className="p-4 rounded-2xl bg-white border border-slate-100 shadow-[0_8px_30px_rgb(0,0,0,0.04)] hover:shadow-md hover:-translate-y-0.5 hover:border-blue-300 transition-all cursor-pointer relative overflow-hidden group"
              >
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    {isRtl ? "کل حاضر دن" : "Total Present"}
                  </span>
                  <div className="w-8 h-8 rounded-xl bg-blue-50 text-blue-700 flex items-center justify-center group-hover:bg-blue-100 transition-colors">
                    <Check className="w-4 h-4" />
                  </div>
                </div>
                <div className="mt-2 flex items-baseline gap-2">
                  <span className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
                    {totalTeacherPresent}
                  </span>
                  <span className="text-xs font-semibold text-slate-500">days</span>
                </div>
                <div className="mt-2 flex items-center justify-between">
                  <span className="text-[11px] text-slate-500">
                    {isRtl ? "وقت پر اسکول آمد" : "On-time arrival"}
                  </span>
                  <SparklineBluePulse />
                </div>
              </div>

              <div
                onClick={() => {
                  setTeacherAttStatusFilter("LATE");
                  setAttendanceViewMode("personal");
                  setActiveTab("attendance");
                }}
                className="p-4 rounded-2xl bg-white border border-slate-100 shadow-[0_8px_30px_rgb(0,0,0,0.04)] hover:shadow-md hover:-translate-y-0.5 hover:border-amber-300 transition-all cursor-pointer relative overflow-hidden group"
              >
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    {isRtl ? "تاخیر سے آمد" : "Late Arrivals"}
                  </span>
                  <div className="w-8 h-8 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center group-hover:bg-amber-100 transition-colors">
                    <Clock className="w-4 h-4" />
                  </div>
                </div>
                <div className="mt-2 flex items-baseline gap-2">
                  <span className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
                    {totalTeacherLate}
                  </span>
                  <span className="text-xs font-semibold text-slate-500">days</span>
                </div>
                <div className="mt-2 flex items-center justify-between">
                  <span className="text-[11px] text-amber-600 font-medium">
                    {isRtl ? "گیٹ پر 8:15 کے بعد" : "After 08:15 AM"}
                  </span>
                  <SparklineAmberWave />
                </div>
              </div>

              <div
                onClick={() => {
                  setTeacherAttStatusFilter("ABSENT");
                  setAttendanceViewMode("personal");
                  setActiveTab("attendance");
                }}
                className="p-4 rounded-2xl bg-white border border-slate-100 shadow-[0_8px_30px_rgb(0,0,0,0.04)] hover:shadow-md hover:-translate-y-0.5 hover:border-rose-300 transition-all cursor-pointer relative overflow-hidden group"
              >
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    {isRtl ? "غیر حاضر دن" : "Absent Days"}
                  </span>
                  <div className="w-8 h-8 rounded-xl bg-rose-50 text-rose-700 flex items-center justify-center group-hover:bg-rose-100 transition-colors">
                    <AlertCircle className="w-4 h-4" />
                  </div>
                </div>
                <div className="mt-2 flex items-baseline gap-2">
                  <span className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
                    {totalTeacherAbsent}
                  </span>
                  <span className="text-xs font-semibold text-slate-500">
                    {totalTeacherLeave > 0 ? `+ ${totalTeacherLeave} Leave` : "days"}
                  </span>
                </div>
                <div className="mt-2 flex items-center justify-between">
                  <span className="text-[11px] text-rose-600 font-medium">
                    {isRtl ? "ایمرجنسی غیر حاضری" : "Emergency absence"}
                  </span>
                  <MiniBarChart />
                </div>
              </div>
            </div>

            {/* Compact Latest Announcement Preview Strip (Overview Only) */}
            {announcements.length > 0 && (
              <div className="p-4 rounded-2xl bg-gradient-to-r from-emerald-50/90 via-teal-50/60 to-white border border-emerald-200/90 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-start sm:items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-emerald-600 text-white flex items-center justify-center flex-shrink-0 shadow-2xs">
                    <Megaphone className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-[10px] font-extrabold uppercase tracking-wider text-emerald-800">
                        {isRtl ? "تازہ ترین اعلان" : "Latest Circular"}
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-bold border ${
                          announcements[0].priority === "URGENT"
                            ? "bg-rose-100 text-rose-800 border-rose-300"
                            : announcements[0].priority === "IMPORTANT"
                            ? "bg-amber-100 text-amber-800 border-amber-300"
                            : "bg-emerald-100 text-emerald-800 border-emerald-300"
                        }`}
                      >
                        {announcements[0].priority === "URGENT"
                          ? `🚨 ${t.priorityUrgent || "URGENT"}`
                          : announcements[0].priority === "IMPORTANT"
                          ? `⚡ ${t.priorityImportant || "IMPORTANT"}`
                          : `📢 ${t.priorityNormal || "NORMAL"}`}
                      </span>
                      <span className="text-[10px] text-slate-400">
                        {new Date(announcements[0].created_at).toLocaleDateString("en-PK", { day: "numeric", month: "short" })}
                      </span>
                    </div>
                    <p className="text-xs font-bold text-slate-800 truncate mt-0.5 max-w-xl">
                      {announcements[0].title} — <span className="font-normal text-slate-600">{announcements[0].content}</span>
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setActiveTab("announcements")}
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700 hover:text-emerald-800 bg-white hover:bg-emerald-50 px-3.5 py-2 rounded-xl border border-emerald-200 shadow-2xs transition-all flex-shrink-0 self-start sm:self-auto cursor-pointer"
                >
                  <span>{isRtl ? "تمام اعلانات دیکھیں ←" : "View All Announcements →"}</span>
                </button>
              </div>
            )}
          </div>
        )}

        {/* ========================================================================= */}
        {/* TAB 1: UNIFIED ATTENDANCE (CLASS ROLL-CALL & MY ATTENDANCE)               */}
        {/* ========================================================================= */}
        {activeTab === "attendance" && (() => {
          const activeRollClass = classesList.find((c) => c.id === selectedClassId);
          const rollAttendanceRate = classStudents.length
            ? Math.round(((presentCount + lateCount) / classStudents.length) * 100)
            : 0;
          const statusBtnBase =
            "w-11 h-11 rounded-xl text-xs font-extrabold flex items-center justify-center transition-all min-h-[44px] min-w-[44px] cursor-pointer border";

          return (
            <div className="space-y-5">
              {/* Top Header & Prominent Mode Switcher (Class Roll-Call vs. My Attendance) */}
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                <div>
                  <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900">
                    {isRtl ? "حاضری کا نظام" : "Attendance"}
                  </h2>
                  <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                    {attendanceViewMode === "class"
                      ? isRtl
                        ? "کلاس رول کال لیں، حاضری کی تاریخ دیکھیں اور ریمارکس محفوظ کریں"
                        : "Mark daily class roll-call, inspect past dates, and sync remarks"
                      : isRtl
                      ? "آپ کی ذاتی حاضری، آمد و روانگی کے اوقات اور مکمل ریکارڈ"
                      : "Your daily check-in status, duty duration, and personal attendance log"}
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
              {/* VIEW A: CLASS ROLL-CALL & CLASS HISTORY                           */}
              {/* ================================================================= */}
              {attendanceViewMode === "class" && (
                <div className="space-y-4">
                  {/* Top Control Strip: Class/Section Dropdown + Date Picker (Today / Yesterday) */}
                  <div className="bg-white p-3.5 sm:p-4 rounded-2xl border border-slate-200/80 shadow-[0_8px_30px_rgb(0,0,0,0.03)] flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                    <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 flex-1">
                      <label className="text-xs font-bold text-slate-600 flex items-center gap-1.5 flex-shrink-0">
                        <Users className="w-4 h-4 text-[#064E3B]" />
                        <span>{isRtl ? "کلاس / سیکشن:" : "Class / Section:"}</span>
                      </label>
                      <div className="relative flex-1 sm:max-w-xs">
                        <select
                          value={selectedClassId}
                          onChange={(e) => {
                            setSelectedClassId(e.target.value);
                            setClassRollPage(1);
                          }}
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
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setSelectedDate(teacherTodayDateStr)}
                        className={`px-3.5 py-2 min-h-[44px] rounded-xl text-xs font-semibold border transition-all cursor-pointer ${
                          selectedDate === teacherTodayDateStr
                            ? "bg-[#064E3B] text-white border-[#064E3B] shadow-2xs"
                            : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100"
                        }`}
                      >
                        {isRtl ? "آج" : "Today"}
                      </button>
                      <button
                        type="button"
                        onClick={() => setSelectedDate(teacherYesterdayDateStr)}
                        className={`px-3.5 py-2 min-h-[44px] rounded-xl text-xs font-semibold border transition-all cursor-pointer ${
                          selectedDate === teacherYesterdayDateStr
                            ? "bg-[#064E3B] text-white border-[#064E3B] shadow-2xs"
                            : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100"
                        }`}
                      >
                        {isRtl ? "گزشتہ کل" : "Yesterday"}
                      </button>
                      <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-200 rounded-xl px-2.5 min-h-[44px]">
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
                  </div>

                  {/* 4 Clean Matching KPI Cards (No Sparklines) */}
                  <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
                    <div className="p-4 rounded-2xl bg-white border border-slate-200/80 shadow-[0_8px_30px_rgb(0,0,0,0.03)] flex flex-col justify-between">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                          {isRtl ? "کل طلبہ" : "Total Students"}
                        </span>
                        <div className="w-8 h-8 rounded-xl bg-slate-100 text-slate-700 flex items-center justify-center flex-shrink-0">
                          <Users className="w-4 h-4" />
                        </div>
                      </div>
                      <div className="mt-2.5 flex items-baseline gap-2">
                        <span className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
                          {classStudents.length}
                        </span>
                        <span className="text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full">
                          {rollAttendanceRate}%
                        </span>
                      </div>
                      <p className="mt-1.5 text-[11px] text-slate-500 truncate">
                        {activeRollClass ? `${activeRollClass.name} (${activeRollClass.section})` : "Enrolled"}
                      </p>
                    </div>

                    <div className="p-4 rounded-2xl bg-white border border-slate-200/80 shadow-[0_8px_30px_rgb(0,0,0,0.03)] flex flex-col justify-between">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                          {isRtl ? "حاضر" : "Present"}
                        </span>
                        <div className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center flex-shrink-0">
                          <CheckCircle2 className="w-4 h-4" />
                        </div>
                      </div>
                      <div className="mt-2.5 flex items-baseline gap-1.5">
                        <span className="text-2xl sm:text-3xl font-extrabold text-emerald-700 tracking-tight">
                          {presentCount}
                        </span>
                        <span className="text-xs font-medium text-slate-400">{isRtl ? "طلبہ" : "students"}</span>
                      </div>
                      <p className="mt-1.5 text-[11px] text-slate-500">
                        {isRtl ? "حاضر قرار دیے گئے" : "Marked on time"}
                      </p>
                    </div>

                    <div className="p-4 rounded-2xl bg-white border border-slate-200/80 shadow-[0_8px_30px_rgb(0,0,0,0.03)] flex flex-col justify-between">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                          {isRtl ? "غیر حاضر" : "Absent"}
                        </span>
                        <div className="w-8 h-8 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center flex-shrink-0">
                          <AlertCircle className="w-4 h-4" />
                        </div>
                      </div>
                      <div className="mt-2.5 flex items-baseline gap-1.5">
                        <span className="text-2xl sm:text-3xl font-extrabold text-rose-600 tracking-tight">
                          {absentCount}
                        </span>
                        <span className="text-xs font-medium text-slate-400">{isRtl ? "طلبہ" : "students"}</span>
                      </div>
                      <p className="mt-1.5 text-[11px] text-slate-500">
                        {absentCount === 0
                          ? isRtl
                            ? "کوئی غیر حاضری نہیں"
                            : "Zero absences"
                          : isRtl
                          ? "والدین کو فالو اپ"
                          : "Parent follow-up"}
                      </p>
                    </div>

                    <div className="p-4 rounded-2xl bg-white border border-slate-200/80 shadow-[0_8px_30px_rgb(0,0,0,0.03)] flex flex-col justify-between">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                          {isRtl ? "تاخیر / رخصت" : "Late / Leave"}
                        </span>
                        <div className="w-8 h-8 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center flex-shrink-0">
                          <Clock className="w-4 h-4" />
                        </div>
                      </div>
                      <div className="mt-2.5 flex items-baseline gap-1.5">
                        <span className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
                          {lateCount + leaveCount}
                        </span>
                        <span className="text-xs font-medium text-slate-400">{isRtl ? "اندراج" : "records"}</span>
                      </div>
                      <p className="mt-1.5 text-[11px] font-medium text-slate-600">
                        <span className="text-amber-700 font-semibold">{lateCount} {isRtl ? "تاخیر" : "Late"}</span>
                        {" • "}
                        <span className="text-sky-700 font-semibold">{leaveCount} {isRtl ? "رخصت" : "Leave"}</span>
                      </p>
                    </div>
                  </div>

                  {/* Notification Banner when saved */}
                  {attendanceSavedNotice && (
                    <div
                      className={`p-3.5 rounded-xl border text-xs font-semibold flex items-center gap-2 ${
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
                    <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs flex items-center justify-between gap-2">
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

                  {/* Search Bar + Legend Strip */}
                  {classStudents.length > 0 && (
                    <div className="bg-white p-3 sm:p-3.5 rounded-2xl border border-slate-200/80 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                      <div className="relative flex-1 max-w-md">
                        <Search className="w-4 h-4 text-slate-400 absolute left-3 rtl:left-auto rtl:right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <input
                          type="text"
                          value={classRollSearchQuery}
                          onChange={(e) => setClassRollSearchQuery(e.target.value)}
                          placeholder={isRtl ? "طالب علم کا نام، رول نمبر یا آئی ڈی تلاش کریں..." : "Search student by name, roll #, or ID..."}
                          className="w-full ps-9 pe-9 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-[#064E3B]/20 min-h-[44px]"
                        />
                        {classRollSearchQuery && (
                          <button
                            type="button"
                            onClick={() => setClassRollSearchQuery("")}
                            className="absolute right-2 rtl:right-auto rtl:left-2 top-1/2 -translate-y-1/2 w-8 h-8 flex items-center justify-center text-xs text-slate-400 hover:text-slate-600 font-bold cursor-pointer"
                            aria-label="Clear search"
                          >
                            ✕
                          </button>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold text-slate-500">
                        <span className="px-2 py-1 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200">
                          P = {isRtl ? "حاضر" : "Present"}
                        </span>
                        <span className="px-2 py-1 rounded-lg bg-rose-50 text-rose-700 border border-rose-200">
                          A = {isRtl ? "غیر حاضر" : "Absent"}
                        </span>
                        <span className="px-2 py-1 rounded-lg bg-amber-50 text-amber-700 border border-amber-200">
                          L = {isRtl ? "تاخیر" : "Late"}
                        </span>
                        <span className="px-2 py-1 rounded-lg bg-sky-50 text-sky-700 border border-sky-200">
                          Lv = {isRtl ? "رخصت" : "Leave"}
                        </span>
                        <span className="ps-1 text-slate-500">
                          {isRtl
                            ? `${filteredClassStudents.length} / ${classStudents.length}`
                            : `${filteredClassStudents.length} of ${classStudents.length}`}
                        </span>
                      </div>
                    </div>
                  )}

                  {/* Paginated Student Roll-Call Rows (10 per page) */}
                  <div
                    id="class-rollcall-table"
                    className="bg-white rounded-2xl border border-slate-200/80 divide-y divide-slate-100 overflow-hidden shadow-[0_8px_30px_rgb(0,0,0,0.03)] scroll-mt-6"
                  >
                    {classStudents.length === 0 ? (
                      <div className="p-8 text-center text-xs text-slate-500">
                        {isRtl
                          ? "اس کلاس میں ابھی کوئی طالب علم داخل نہیں ہے۔"
                          : "No students admitted to this class yet."}
                      </div>
                    ) : filteredClassStudents.length === 0 ? (
                      <div className="p-8 text-center space-y-2.5">
                        <div className="text-xs font-bold text-slate-700">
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
                      paginatedClassStudents.map((st) => {
                        const status = attendanceMap[st.id] || "PRESENT";
                        return (
                          <div
                            key={st.id}
                            className="p-3.5 sm:p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3 hover:bg-slate-50/60 transition-colors"
                          >
                            {/* Student Identity & Quick Actions */}
                            <div className="flex items-center justify-between gap-2.5 min-w-0 flex-1">
                              <div className="flex items-center gap-3 min-w-0 flex-1">
                                {st.avatar_url ? (
                                  <img
                                    src={st.avatar_url}
                                    alt={st.name}
                                    className="w-10 h-10 rounded-xl object-cover border border-slate-200 flex-shrink-0"
                                  />
                                ) : (
                                  <div className="w-10 h-10 rounded-xl bg-slate-100 border border-slate-200 flex items-center justify-center font-extrabold text-xs text-slate-700 flex-shrink-0">
                                    #{st.roll_no}
                                  </div>
                                )}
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
                                  <div className="text-[11px] text-slate-500 truncate">
                                    Roll #{st.roll_no} • {st.student_id}
                                  </div>
                                </div>
                              </div>

                              <div className="flex items-center gap-1.5 flex-shrink-0">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setProfileModalInitialTab("overview");
                                    setSelectedStudentForProfile(st);
                                  }}
                                  className="px-2.5 py-2 min-h-[44px] rounded-xl border border-slate-200 hover:border-[#064E3B]/40 hover:bg-emerald-50 text-slate-600 hover:text-[#064E3B] text-xs font-semibold flex items-center gap-1 transition-all cursor-pointer"
                                  title="View Student Profile"
                                >
                                  <Eye className="w-3.5 h-3.5" />
                                  <span className="hidden sm:inline">{isRtl ? "پروفائل" : "Profile"}</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setProfileModalInitialTab("reports");
                                    setSelectedStudentForProfile(st);
                                  }}
                                  className="px-2.5 py-2 min-h-[44px] rounded-xl border border-sky-200 bg-sky-50/70 hover:bg-sky-100 text-sky-700 text-xs font-semibold flex items-center gap-1 transition-all cursor-pointer"
                                  title="Teacher Remarks & Report"
                                >
                                  <FileText className="w-3.5 h-3.5" />
                                  <span className="hidden sm:inline">{isRtl ? "رپورٹ" : "Report"}</span>
                                </button>
                              </div>
                            </div>

                            {/* Quick Optional Remark + 1-Tap P / A / L / Lv Controls */}
                            <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 lg:flex-shrink-0">
                              <input
                                type="text"
                                value={remarksMap[st.id] || ""}
                                onChange={(e) => setStudentRemark(st.id, e.target.value)}
                                placeholder={isRtl ? "مختصر ریمارک (اختیاری)..." : "Optional remark..."}
                                className="w-full sm:w-44 px-3 py-2 min-h-[44px] rounded-xl border border-slate-200 bg-slate-50 text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:bg-white focus:ring-2 focus:ring-[#064E3B]/20"
                              />

                              <div className="flex items-center gap-1.5 justify-end flex-shrink-0">
                                <button
                                  type="button"
                                  onClick={() => setStudentStatus(st.id, "PRESENT")}
                                  className={`${statusBtnBase} ${
                                    status === "PRESENT"
                                      ? "bg-emerald-600 border-emerald-600 text-white shadow-xs"
                                      : "bg-slate-50 border-slate-200 text-slate-500 hover:bg-emerald-50 hover:text-emerald-700"
                                  }`}
                                  title={isRtl ? "حاضر" : "Present"}
                                >
                                  P
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setStudentStatus(st.id, "ABSENT")}
                                  className={`${statusBtnBase} ${
                                    status === "ABSENT"
                                      ? "bg-rose-600 border-rose-600 text-white shadow-xs"
                                      : "bg-slate-50 border-slate-200 text-slate-500 hover:bg-rose-50 hover:text-rose-700"
                                  }`}
                                  title={isRtl ? "غیر حاضر" : "Absent"}
                                >
                                  A
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setStudentStatus(st.id, "LATE")}
                                  className={`${statusBtnBase} ${
                                    status === "LATE"
                                      ? "bg-amber-500 border-amber-500 text-white shadow-xs"
                                      : "bg-slate-50 border-slate-200 text-slate-500 hover:bg-amber-50 hover:text-amber-700"
                                  }`}
                                  title={isRtl ? "تاخیر" : "Late"}
                                >
                                  L
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setStudentStatus(st.id, "LEAVE")}
                                  className={`${statusBtnBase} ${
                                    status === "LEAVE"
                                      ? "bg-sky-600 border-sky-600 text-white shadow-xs"
                                      : "bg-slate-50 border-slate-200 text-slate-500 hover:bg-sky-50 hover:text-sky-700"
                                  }`}
                                  title={isRtl ? "رخصت" : "Leave"}
                                >
                                  Lv
                                </button>
                              </div>
                            </div>
                          </div>
                        );
                      })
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
                      onClick={handleSaveAttendance}
                      className="w-full py-3.5 min-h-[48px] rounded-xl bg-[#064E3B] hover:bg-[#053D2E] text-white font-bold text-sm shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer"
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
              {/* VIEW B: MY ATTENDANCE (UNIFIED WITH STUDENT ATTENDANCE UI)        */}
              {/* ================================================================= */}
              {attendanceViewMode === "personal" && (
                <div className="space-y-4">
                  {/* Check-in Notice Alert if active */}
                  {checkInNotice && (
                    <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-300 text-emerald-900 text-xs font-semibold flex items-center justify-between gap-2 shadow-2xs">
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

                  {/* Hero "Today's Attendance" Spotlight Card */}
                  <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200/80 shadow-[0_8px_30px_rgb(0,0,0,0.03)] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="flex items-start sm:items-center gap-3.5 min-w-0">
                      <div
                        className={`w-11 h-11 rounded-2xl flex items-center justify-center flex-shrink-0 ${
                          todayStaffRecord?.status === "LATE"
                            ? "bg-amber-50 text-amber-600 border border-amber-200"
                            : todayStaffRecord?.status === "ON_LEAVE"
                            ? "bg-sky-50 text-sky-600 border border-sky-200"
                            : todayStaffRecord?.check_in_time
                            ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                            : "bg-slate-100 text-slate-600 border border-slate-200"
                        }`}
                      >
                        <UserCheck className="w-5 h-5" />
                      </div>

                      <div className="min-w-0 space-y-1">
                        <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                          {isRtl ? "آج کی ذاتی حاضری" : "Today's Attendance"} • {formatTeacherAttDate(teacherTodayDateStr)}
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                          {todayStaffRecord?.status ? (
                            renderTeacherStatusBadge(todayStaffRecord.status)
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-slate-100 text-slate-600 border border-slate-200">
                              <Clock className="w-3 h-3" />
                              {t.notCheckedInYet || (isRtl ? "چیک ان نہیں ہوا" : "Not Checked In Yet")}
                            </span>
                          )}
                          <span className="text-xs font-medium text-slate-600">
                            {todayStaffRecord?.check_in_time ? (
                              <>
                                <strong className="text-slate-900">{t.checkIn || "Check-In"}:</strong> {todayStaffRecord.check_in_time}
                                {todayStaffRecord.check_out_time && (
                                  <> • <strong className="text-slate-900">{t.checkOut || "Check-Out"}:</strong> {todayStaffRecord.check_out_time}</>
                                )}
                              </>
                            ) : (
                              t.schoolHoursNotice || "Morning check-in opens at 07:30 AM (Late after 08:15 AM)"
                            )}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 flex-shrink-0 w-full sm:w-auto">
                      {!todayStaffRecord?.check_in_time ? (
                        <button
                          type="button"
                          onClick={handleTeacherCheckIn}
                          className="w-full sm:w-auto px-4 py-2.5 rounded-xl bg-[#064E3B] hover:bg-[#053D2E] text-white text-xs font-bold shadow-xs transition-all flex items-center justify-center gap-2 min-h-[44px] cursor-pointer"
                        >
                          <LogIn className="w-4 h-4" />
                          <span>{t.checkInNow || (isRtl ? "ابھی چیک ان کریں" : "Check-In Now")}</span>
                        </button>
                      ) : !todayStaffRecord?.check_out_time ? (
                        <button
                          type="button"
                          onClick={handleTeacherCheckOut}
                          className="w-full sm:w-auto px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold shadow-xs transition-all flex items-center justify-center gap-2 min-h-[44px] cursor-pointer"
                        >
                          <LogOut className="w-4 h-4 text-emerald-400" />
                          <span>{t.checkOutNow || (isRtl ? "چیک آؤٹ کریں" : "Check-Out Now")}</span>
                        </button>
                      ) : (
                        <div className="w-full sm:w-auto flex items-center justify-center gap-1.5 text-xs font-bold text-emerald-700 bg-emerald-50 px-3.5 py-2.5 rounded-xl border border-emerald-200 min-h-[44px]">
                          <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                          <span>{isRtl ? "شفٹ مکمل" : "Shift Completed"}</span>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* 4 Clean Matching KPI Summary Cards (No Sparklines) */}
                  <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
                    <button
                      type="button"
                      onClick={() => setTeacherAttStatusFilter("ALL")}
                      className="p-4 rounded-2xl bg-white border border-slate-200/80 shadow-[0_8px_30px_rgb(0,0,0,0.03)] hover:border-emerald-300 transition-all text-start cursor-pointer"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                          {isRtl ? "حاضری کی شرح" : "Attendance Rate"}
                        </span>
                        <div className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center flex-shrink-0">
                          <CheckCircle2 className="w-4 h-4" />
                        </div>
                      </div>
                      <div className="mt-2.5 flex items-baseline gap-2">
                        <span className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
                          {teacherAttPercent}%
                        </span>
                        <span className="text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full">
                          {teacherAttPercent >= 90 ? "Excellent" : "Standard"}
                        </span>
                      </div>
                      <p className="mt-1.5 text-[11px] text-slate-500">
                        {totalTeacherDays} {isRtl ? "کل کام کے دن" : "working days"}
                      </p>
                    </button>

                    <button
                      type="button"
                      onClick={() => setTeacherAttStatusFilter("PRESENT")}
                      className="p-4 rounded-2xl bg-white border border-slate-200/80 shadow-[0_8px_30px_rgb(0,0,0,0.03)] hover:border-emerald-300 transition-all text-start cursor-pointer"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                          {isRtl ? "حاضر دن" : "Present Days"}
                        </span>
                        <div className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center flex-shrink-0">
                          <Check className="w-4 h-4" />
                        </div>
                      </div>
                      <div className="mt-2.5 flex items-baseline gap-1.5">
                        <span className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
                          {totalTeacherPresent}
                        </span>
                        <span className="text-xs font-medium text-slate-400">{isRtl ? "دن" : "days"}</span>
                      </div>
                      <p className="mt-1.5 text-[11px] text-slate-500">
                        {isRtl ? "وقت پر چیک ان" : "On-time check-ins"}
                      </p>
                    </button>

                    <button
                      type="button"
                      onClick={() => setTeacherAttStatusFilter("ABSENT")}
                      className="p-4 rounded-2xl bg-white border border-slate-200/80 shadow-[0_8px_30px_rgb(0,0,0,0.03)] hover:border-rose-300 transition-all text-start cursor-pointer"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                          {isRtl ? "غیر حاضر دن" : "Absent Days"}
                        </span>
                        <div className="w-8 h-8 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center flex-shrink-0">
                          <AlertCircle className="w-4 h-4" />
                        </div>
                      </div>
                      <div className="mt-2.5 flex items-baseline gap-1.5">
                        <span className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
                          {totalTeacherAbsent}
                        </span>
                        <span className="text-xs font-medium text-slate-400">{isRtl ? "دن" : "days"}</span>
                      </div>
                      <p className="mt-1.5 text-[11px] text-slate-500">
                        {totalTeacherAbsent === 0
                          ? isRtl
                            ? "کوئی غیر حاضری نہیں"
                            : "Zero absences"
                          : isRtl
                          ? "بغیر اطلاع / کل"
                          : "Unexcused / Total"}
                      </p>
                    </button>

                    <button
                      type="button"
                      onClick={() => setTeacherAttStatusFilter("LATE")}
                      className="p-4 rounded-2xl bg-white border border-slate-200/80 shadow-[0_8px_30px_rgb(0,0,0,0.03)] hover:border-amber-300 transition-all text-start cursor-pointer"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                          {isRtl ? "تاخیر اور رخصت" : "Late & Leaves"}
                        </span>
                        <div className="w-8 h-8 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center flex-shrink-0">
                          <Clock className="w-4 h-4" />
                        </div>
                      </div>
                      <div className="mt-2.5 flex items-baseline gap-1.5">
                        <span className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
                          {totalTeacherLate + totalTeacherLeave}
                        </span>
                        <span className="text-xs font-medium text-slate-400">{isRtl ? "کل" : "total"}</span>
                      </div>
                      <p className="mt-1.5 text-[11px] font-medium text-slate-600">
                        <span className="text-amber-700 font-semibold">{totalTeacherLate} {isRtl ? "تاخیر" : "Late"}</span>
                        {" • "}
                        <span className="text-sky-700 font-semibold">{totalTeacherLeave} {isRtl ? "رخصت" : "Leave"}</span>
                      </p>
                    </button>
                  </div>

                  {/* Single-Row Unified Filter Toolbar */}
                  <div className="p-3.5 sm:p-4 rounded-2xl bg-white border border-slate-200/80 shadow-[0_8px_30px_rgb(0,0,0,0.03)] flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                    {/* Date Quick Chips + Calendar Input */}
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setTeacherAttDateMode("ALL");
                          setTeacherAttCalendarDate("");
                        }}
                        className={`px-3.5 py-2 min-h-[44px] rounded-xl text-xs font-semibold border transition-all cursor-pointer ${
                          teacherAttDateMode === "ALL"
                            ? "bg-[#064E3B] text-white border-[#064E3B] shadow-2xs"
                            : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100"
                        }`}
                      >
                        {isRtl ? "تمام دن" : "All Dates"}
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setTeacherAttDateMode("TODAY");
                          setTeacherAttCalendarDate(teacherTodayDateStr);
                          setTeacherAttMonthFilter("ALL");
                        }}
                        className={`px-3.5 py-2 min-h-[44px] rounded-xl text-xs font-semibold border transition-all cursor-pointer ${
                          teacherAttDateMode === "TODAY"
                            ? "bg-[#064E3B] text-white border-[#064E3B] shadow-2xs"
                            : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100"
                        }`}
                      >
                        {isRtl ? "آج" : "Today"}
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setTeacherAttDateMode("YESTERDAY");
                          setTeacherAttCalendarDate(teacherYesterdayDateStr);
                          setTeacherAttMonthFilter("ALL");
                        }}
                        className={`px-3.5 py-2 min-h-[44px] rounded-xl text-xs font-semibold border transition-all cursor-pointer ${
                          teacherAttDateMode === "YESTERDAY"
                            ? "bg-[#064E3B] text-white border-[#064E3B] shadow-2xs"
                            : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100"
                        }`}
                      >
                        {isRtl ? "گزشتہ کل" : "Yesterday"}
                      </button>

                      <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-200 rounded-xl px-2.5 min-h-[44px]">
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
                              setTeacherAttMonthFilter("ALL");
                            } else {
                              setTeacherAttDateMode("ALL");
                            }
                          }}
                          className="text-xs bg-transparent text-slate-800 font-semibold focus:outline-none cursor-pointer min-h-[40px]"
                          aria-label={isRtl ? "کیلنڈر سے تاریخ منتخب کریں" : "Filter by specific date"}
                        />
                      </div>
                    </div>

                    {/* Month Dropdown + Status Dropdown */}
                    <div className="flex flex-wrap sm:flex-nowrap items-center gap-2.5">
                      <div className="relative flex-1 sm:flex-initial">
                        <select
                          value={teacherAttMonthFilter}
                          onChange={(e) => {
                            setTeacherAttMonthFilter(e.target.value);
                            setTeacherAttDateMode("ALL");
                            setTeacherAttCalendarDate("");
                          }}
                          aria-label={isRtl ? "مہینہ منتخب کریں" : "Filter by month"}
                          className="w-full appearance-none ps-3.5 pe-8 py-2 min-h-[44px] text-xs font-semibold bg-slate-50 hover:bg-slate-100 text-slate-800 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#064E3B]/20 transition-all cursor-pointer"
                        >
                          <option value="ALL">{formatTeacherMonthName("ALL")}</option>
                          {availableTeacherMonths.map((ym) => (
                            <option key={ym} value={ym}>
                              {formatTeacherMonthName(ym)}
                            </option>
                          ))}
                        </select>
                        <ChevronDown className="w-3.5 h-3.5 text-slate-400 absolute right-2.5 rtl:right-auto rtl:left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      </div>

                      <div className="relative flex-1 sm:flex-initial">
                        <select
                          value={teacherAttStatusFilter}
                          onChange={(e) => setTeacherAttStatusFilter(e.target.value as any)}
                          aria-label={isRtl ? "حاضری کی حیثیت" : "Filter by status"}
                          className="w-full appearance-none ps-3.5 pe-8 py-2 min-h-[44px] text-xs font-semibold bg-slate-50 hover:bg-slate-100 text-slate-800 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#064E3B]/20 transition-all cursor-pointer"
                        >
                          <option value="ALL">
                            {isRtl ? `تمام (${recordsInMonthForTeacher.length})` : `All Statuses (${recordsInMonthForTeacher.length})`}
                          </option>
                          <option value="PRESENT">
                            {isRtl ? `حاضر (${presentCountInMonth})` : `Present (${presentCountInMonth})`}
                          </option>
                          <option value="LATE">
                            {isRtl ? `تاخیر (${lateCountInMonth})` : `Late (${lateCountInMonth})`}
                          </option>
                          <option value="ABSENT">
                            {isRtl ? `غیر حاضر (${absentCountInMonth})` : `Absent (${absentCountInMonth})`}
                          </option>
                          <option value="ON_LEAVE">
                            {isRtl ? `رخصت (${leaveCountInMonth})` : `On Leave (${leaveCountInMonth})`}
                          </option>
                        </select>
                        <ChevronDown className="w-3.5 h-3.5 text-slate-400 absolute right-2.5 rtl:right-auto rtl:left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      </div>
                    </div>
                  </div>

                  {/* Selected Date Inspection Card */}
                  {selectedTeacherAttDateStr && (
                    <div className="p-4 rounded-2xl bg-sky-50/70 border border-sky-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-xs font-bold text-slate-900">
                            {formatTeacherAttDate(selectedTeacherAttDateStr)}
                          </span>
                          {selectedDateTeacherRecord ? (
                            renderTeacherStatusBadge(selectedDateTeacherRecord.status)
                          ) : (
                            <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-white text-slate-700 border border-slate-200">
                              {isRtl ? "کوئی ریکارڈ موجود نہیں" : "No Record Found"}
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-slate-600">
                          {selectedDateTeacherRecord
                            ? `Check-In: ${selectedDateTeacherRecord.check_in_time || "—"} • Check-Out: ${
                                selectedDateTeacherRecord.check_out_time || "—"
                              }${selectedDateTeacherRecord.notes ? ` • ${selectedDateTeacherRecord.notes}` : ""}`
                            : isRtl
                            ? "اس تاریخ کے لیے حاضری کا کوئی ریکارڈ موجود نہیں ہے۔"
                            : "No check-in/out record was logged for this date."}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setTeacherAttDateMode("ALL");
                          setTeacherAttCalendarDate("");
                        }}
                        className="px-3.5 py-2 min-h-[44px] rounded-xl bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 text-xs font-semibold self-start sm:self-center cursor-pointer"
                      >
                        {isRtl ? "تمام تاریخیں دیکھیں" : "Show All Dates"}
                      </button>
                    </div>
                  )}

                  {/* Personal Attendance History Table */}
                  <div className="rounded-2xl bg-white border border-slate-200/80 shadow-[0_8px_30px_rgb(0,0,0,0.03)] overflow-hidden">
                    <div className="px-4 py-3.5 border-b border-slate-100 flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <h3 className="font-bold text-slate-900 text-sm">
                          {selectedTeacherAttDateStr
                            ? formatTeacherAttDate(selectedTeacherAttDateStr)
                            : teacherAttMonthFilter === "ALL"
                            ? isRtl
                              ? "تمام ریکارڈ شدہ دن"
                              : "All Recorded Work Days"
                            : `${formatTeacherMonthName(teacherAttMonthFilter)} Log`}
                        </h3>
                        <span className="text-xs text-slate-400 font-medium">
                          ({filteredTeacherStaffHistory.length})
                        </span>
                      </div>

                      {(teacherAttStatusFilter !== "ALL" || teacherAttMonthFilter !== "ALL" || !!selectedTeacherAttDateStr) && (
                        <button
                          type="button"
                          onClick={() => {
                            setTeacherAttStatusFilter("ALL");
                            setTeacherAttMonthFilter("ALL");
                            setTeacherAttDateMode("ALL");
                            setTeacherAttCalendarDate("");
                          }}
                          className="text-xs font-semibold text-[#064E3B] hover:underline cursor-pointer"
                        >
                          {isRtl ? "فلٹرز ختم کریں" : "Reset Filters"}
                        </button>
                      )}
                    </div>

                    {filteredTeacherStaffHistory.length === 0 ? (
                      <div className="p-10 text-center space-y-3">
                        <div className="w-11 h-11 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto">
                          <Filter className="w-5 h-5" />
                        </div>
                        <div>
                          <h4 className="font-bold text-slate-800 text-sm">
                            {isRtl ? "کوئی ریکارڈ نہیں ملا" : "No Attendance Records Found"}
                          </h4>
                          <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
                            {selectedTeacherAttDateStr
                              ? isRtl
                                ? `${formatTeacherAttDate(selectedTeacherAttDateStr)} کے لیے کوئی ریکارڈ نہیں ہے۔`
                                : `No attendance record was logged on ${formatTeacherAttDate(selectedTeacherAttDateStr)}.`
                              : isRtl
                              ? "منتخب فلٹرز کے مطابق کوئی ریکارڈ دستیاب نہیں ہے۔"
                              : "No attendance records match the selected filters."}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setTeacherAttStatusFilter("ALL");
                            setTeacherAttMonthFilter("ALL");
                            setTeacherAttDateMode("ALL");
                            setTeacherAttCalendarDate("");
                          }}
                          className="inline-flex items-center gap-1.5 px-4 py-2 min-h-[44px] rounded-xl bg-[#064E3B] hover:bg-[#053D2E] text-white text-xs font-semibold cursor-pointer"
                        >
                          <span>{isRtl ? "تمام ریکارڈز دکھائیں" : "Show All Records"}</span>
                        </button>
                      </div>
                    ) : (
                      <>
                        {/* Desktop Table View */}
                        <div className="hidden md:block overflow-x-auto">
                          <table className="w-full text-start text-xs">
                            <thead className="bg-slate-50/80 border-b border-slate-100 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                              <tr>
                                <th className="py-3 px-4 text-start">{isRtl ? "تاریخ اور دن" : "Date & Day"}</th>
                                <th className="py-3 px-4 text-start">{isRtl ? "حیثیت" : "Status"}</th>
                                <th className="py-3 px-4 text-start">{isRtl ? "چیک ان / چیک آؤٹ" : "Check-In / Out"}</th>
                                <th className="py-3 px-4 text-start">{isRtl ? "دورانیہ" : "Duration"}</th>
                                <th className="py-3 px-4 text-start">{isRtl ? "ریمارکس" : "Remarks"}</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 font-sans">
                              {paginatedTeacherStaffHistory.map((rec) => {
                                const durationStr = calculateStaffDuration(rec.check_in_time, rec.check_out_time);
                                return (
                                  <tr key={rec.id} className="hover:bg-slate-50/60 transition-colors">
                                    <td className="py-3.5 px-4 font-semibold text-slate-900 whitespace-nowrap">
                                      {formatTeacherAttDate(rec.date)}
                                    </td>
                                    <td className="py-3.5 px-4">{renderTeacherStatusBadge(rec.status)}</td>
                                    <td className="py-3.5 px-4 font-mono text-slate-700 whitespace-nowrap">
                                      {rec.check_in_time ? (
                                        <span>
                                          {rec.check_in_time}
                                          {rec.check_out_time ? ` – ${rec.check_out_time}` : " – Active"}
                                        </span>
                                      ) : (
                                        <span className="text-slate-400">—</span>
                                      )}
                                    </td>
                                    <td className="py-3.5 px-4 font-mono">
                                      <span
                                        className={`px-2 py-0.5 rounded-lg text-[11px] font-semibold ${
                                          durationStr === "In Progress"
                                            ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                                            : durationStr === "—"
                                            ? "text-slate-400"
                                            : "bg-slate-100 text-slate-700"
                                        }`}
                                      >
                                        {durationStr}
                                      </span>
                                    </td>
                                    <td className="py-3.5 px-4 text-slate-600">
                                      {rec.notes?.trim() ? rec.notes : <span className="text-slate-400">—</span>}
                                    </td>
                                  </tr>
                                );
                              })}
                            </tbody>
                          </table>
                        </div>

                        {/* Mobile Card List View */}
                        <div className="block md:hidden divide-y divide-slate-100">
                          {paginatedTeacherStaffHistory.map((rec) => {
                            const durationStr = calculateStaffDuration(rec.check_in_time, rec.check_out_time);
                            return (
                              <div key={rec.id} className="p-4 space-y-2.5">
                                <div className="flex items-center justify-between gap-2">
                                  <span className="font-bold text-slate-900 text-xs">
                                    {formatTeacherAttDate(rec.date)}
                                  </span>
                                  {renderTeacherStatusBadge(rec.status)}
                                </div>

                                <div className="grid grid-cols-2 gap-2 text-[11px]">
                                  <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100">
                                    <span className="text-[10px] font-bold uppercase text-slate-400 block">
                                      {isRtl ? "آمد / روانگی" : "Check-In / Out"}
                                    </span>
                                    <span className="font-mono font-semibold text-slate-800 block mt-0.5">
                                      {rec.check_in_time
                                        ? `${rec.check_in_time}${rec.check_out_time ? ` – ${rec.check_out_time}` : " – Active"}`
                                        : "—"}
                                    </span>
                                  </div>
                                  <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100">
                                    <span className="text-[10px] font-bold uppercase text-slate-400 block">
                                      {isRtl ? "دورانیہ" : "Duration"}
                                    </span>
                                    <span className="font-mono font-semibold text-slate-800 block mt-0.5">
                                      {durationStr}
                                    </span>
                                  </div>
                                </div>

                                <div className="text-xs text-slate-600">
                                  {rec.notes?.trim() ? rec.notes : <span className="text-slate-400">—</span>}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </>
                    )}
                  </div>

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
        {/* TAB: SCHOOL CIRCULARS & ANNOUNCEMENTS */}
        {/* ========================================================================= */}
        {activeTab === "announcements" && (
          <div className="space-y-6">
            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 flex items-center gap-2">
                  <Megaphone className="w-5 h-5 text-emerald-600" />
                  <span>{isRtl ? "اسکول اعلانات اور سرکاری نوٹسز" : "School Announcements & Circulars"}</span>
                </h2>
                <p className="text-xs sm:text-sm text-slate-500 mt-1">
                  {isRtl
                    ? "انتظامیہ کی طرف سے اساتذہ اور اسٹاف کے لیے جاری کردہ سرکاری نوٹسز اور واٹس ایپ پیغامات۔"
                    : "Official circulars, staff policy notices, and school-wide alerts broadcasted by school leadership."}
                </p>
              </div>

              <div className="flex items-center gap-2 self-start sm:self-auto">
                <span className="px-3 py-1.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold flex items-center gap-1.5 shadow-2xs">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                  <span>{announcements.length} {isRtl ? "کل اعلانات" : "Total Notices"}</span>
                </span>
              </div>
            </div>

            {/* Filter and Search Bar */}
            <div className="bg-white p-3.5 sm:p-4 rounded-2xl border border-slate-200/90 shadow-2xs space-y-3">
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
                {/* Search Input */}
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3.5 rtl:left-auto rtl:right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={announcementSearch}
                    onChange={(e) => setAnnouncementSearch(e.target.value)}
                    placeholder={isRtl ? "عنوان یا مواد سے تلاش کریں..." : "Search circulars by title or keyword..."}
                    className="w-full pl-10 pr-4 rtl:pl-4 rtl:pr-10 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600 transition-all"
                  />
                  {announcementSearch && (
                    <button
                      type="button"
                      onClick={() => setAnnouncementSearch("")}
                      className="absolute right-3 rtl:right-auto rtl:left-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 text-xs font-bold"
                    >
                      ✕
                    </button>
                  )}
                </div>

                {/* Priority Filter Pills */}
                <div className="flex items-center gap-1.5 overflow-x-auto whitespace-nowrap pb-1 sm:pb-0 scrollbar-none">
                  {(["ALL", "URGENT", "IMPORTANT", "NORMAL"] as const).map((p) => {
                    const active = announcementFilter === p;
                    const count = p === "ALL" ? announcements.length : announcements.filter((a) => a.priority === p).length;
                    return (
                      <button
                        key={p}
                        type="button"
                        onClick={() => setAnnouncementFilter(p)}
                        className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 flex-shrink-0 cursor-pointer ${
                          active
                            ? "bg-[#0B3B2E] text-white shadow-xs"
                            : "bg-slate-50 hover:bg-slate-100 text-slate-600 border border-slate-200"
                        }`}
                      >
                        <span>
                          {p === "ALL"
                            ? isRtl ? "تمام" : "All"
                            : p === "URGENT"
                            ? `🚨 ${t.priorityUrgent || "Urgent"}`
                            : p === "IMPORTANT"
                            ? `⚡ ${t.priorityImportant || "Important"}`
                            : `📢 ${t.priorityNormal || "Normal"}`}
                        </span>
                        <span className={`text-[10px] px-1.5 py-0.2 rounded-full ${active ? "bg-white/20 text-white" : "bg-slate-200/80 text-slate-700"}`}>
                          {count}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Announcements List Feed */}
            {filteredAnnouncements.length === 0 ? (
              <div className="p-10 rounded-2xl bg-white border border-slate-200 text-center space-y-2">
                <div className="w-12 h-12 rounded-full bg-slate-100 text-slate-400 mx-auto flex items-center justify-center">
                  <Megaphone className="w-6 h-6" />
                </div>
                <h4 className="text-sm font-bold text-slate-800">
                  {isRtl ? "کوئی اعلان نہیں ملا" : "No Announcements Found"}
                </h4>
                <p className="text-xs text-slate-500 max-w-sm mx-auto">
                  {isRtl
                    ? "آپ کے منتخب کردہ فلٹر یا تلاش کے مطابق کوئی اعلان موجود نہیں۔"
                    : "No notices match your active priority filter or search keyword."}
                </p>
                {(announcementSearch || announcementFilter !== "ALL") && (
                  <button
                    type="button"
                    onClick={() => {
                      setAnnouncementSearch("");
                      setAnnouncementFilter("ALL");
                    }}
                    className="text-xs font-bold text-emerald-700 hover:text-emerald-800 underline mt-2"
                  >
                    {isRtl ? "فلٹرز صاف کریں" : "Clear filters"}
                  </button>
                )}
              </div>
            ) : (
              <div className="space-y-3.5">
                {filteredAnnouncements.map((ann) => (
                  <div
                    key={ann.id}
                    className={`p-4 sm:p-5 rounded-2xl bg-white border shadow-2xs space-y-3 transition-all hover:shadow-xs ${
                      ann.priority === "URGENT"
                        ? "border-rose-300 ring-1 ring-rose-200 bg-rose-50/15"
                        : ann.priority === "IMPORTANT"
                        ? "border-amber-300 ring-1 ring-amber-100 bg-amber-50/15"
                        : "border-slate-200/90"
                    }`}
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-extrabold text-slate-900 text-sm sm:text-base">
                          {ann.title}
                        </span>

                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold border ${
                            ann.priority === "URGENT"
                              ? "bg-rose-100 text-rose-800 border-rose-300 animate-pulse"
                              : ann.priority === "IMPORTANT"
                              ? "bg-amber-100 text-amber-800 border-amber-300"
                              : "bg-slate-100 text-slate-700 border-slate-200"
                          }`}
                        >
                          {ann.priority === "URGENT" && (
                            <AlertCircle className="w-3 h-3 text-rose-600 flex-shrink-0" />
                          )}
                          {ann.priority === "URGENT"
                            ? `🚨 ${t.priorityUrgent || "URGENT"}`
                            : ann.priority === "IMPORTANT"
                            ? `⚡ ${t.priorityImportant || "IMPORTANT"}`
                            : `📢 ${t.priorityNormal || "NORMAL"}`}
                        </span>

                        <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-purple-50 text-purple-700 border border-purple-200">
                          {ann.audience === "STAFF" || (ann.audience as any) === "TEACHERS"
                            ? "Staff & Teachers Only"
                            : "All School"}
                        </span>
                      </div>

                      <span className="text-[11px] text-slate-400 font-medium">
                        {new Date(ann.created_at).toLocaleDateString("en-PK", {
                          day: "numeric",
                          month: "short",
                          year: "numeric",
                        })}
                      </span>
                    </div>

                    <p className="text-xs sm:text-sm text-slate-700 leading-relaxed font-sans whitespace-pre-line">
                      {ann.content}
                    </p>

                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-2 border-t border-slate-100 text-[11px] text-slate-500">
                      <div className="inline-flex items-center gap-1.5 text-emerald-700 font-semibold">
                        <Check className="w-3.5 h-3.5 text-emerald-600 flex-shrink-0" />
                        <span>Broadcasted via WhatsApp & Attendlix Portal</span>
                      </div>
                      <span className="text-[10px] text-slate-400 uppercase tracking-wider font-mono">
                        Ref #{ann.id.slice(0, 8)}
                      </span>
                    </div>
                  </div>
                ))}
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

            {/* List of Recent Homework */}
            <div className="space-y-3">
              {homeworkList.map((hw) => (
                <div key={hw.id} className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-2xs space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="px-2 py-0.5 rounded font-bold text-[10px] bg-emerald-50 text-emerald-700 border border-emerald-200 flex-shrink-0">
                        {hw.subject}
                      </span>
                      <h4 className="font-bold text-slate-900 text-sm truncate">{hw.title}</h4>
                    </div>
                    <span className="text-[11px] font-semibold text-emerald-800 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded flex items-center gap-1 flex-shrink-0">
                      <Calendar className="w-3 h-3 text-emerald-600" />
                      Assigned: {hw.assigned_date || hw.created_at?.split("T")[0] || "Today"}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 leading-relaxed">{hw.description}</p>
                </div>
              ))}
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
                    <option value="Mid-Term Examination">Mid-Term Examination</option>
                    <option value="Final Examination">Final Examination</option>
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

            {/* Students Marks Input Table */}
            <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-2xs divide-y divide-slate-100">
              {displayedExamStudents.length === 0 ? (
                <div className="p-8 text-center text-xs text-slate-500">
                  {filterLowScoringOnly
                    ? (isRtl ? "کوئی طالب علم 40 فیصد سے کم نہیں ہے۔ بہترین کارکردگی!" : "No students scored below 40%. Great job! Click 'Reset Filter' to view full class.")
                    : "No students in this class."}
                </div>
              ) : (
                displayedExamStudents.map((st) => {
                const val = marksInputMap[st.id] ?? 40;
                const pct = examTotalMarks > 0 ? Math.round((val / examTotalMarks) * 100) : 0;
                return (
                  <div key={st.id} className="p-3 sm:p-4 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5 sm:gap-3 min-w-0 flex-1">
                      {st.avatar_url ? (
                        <img
                          src={st.avatar_url}
                          alt={st.name}
                          className="w-7 h-7 rounded-full object-cover border border-slate-200 flex-shrink-0"
                        />
                      ) : (
                        <div className="w-7 h-7 rounded-lg bg-slate-100 flex items-center justify-center font-bold text-xs text-slate-600 flex-shrink-0">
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
                          className="font-bold text-slate-900 text-xs sm:text-sm truncate text-left cursor-pointer hover:text-emerald-700 hover:underline transition-colors block"
                          title="View Student Profile"
                        >
                          {st.name}
                        </button>
                        <div className="text-[10px] text-slate-400 truncate">ID: {st.student_id}</div>
                      </div>
                      <div className="flex items-center gap-1.5 flex-shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            setProfileModalInitialTab("overview");
                            setSelectedStudentForProfile(st);
                          }}
                          className="px-2 py-1 rounded-lg border border-slate-200 hover:border-emerald-500 hover:bg-emerald-50 text-slate-600 hover:text-emerald-700 text-[11px] font-semibold flex items-center gap-1 transition-all flex-shrink-0 shadow-2xs"
                          title="View Student Profile"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span className="hidden sm:inline">Profile</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setProfileModalInitialTab("reports");
                            setSelectedStudentForProfile(st);
                          }}
                          className="px-2 py-1 rounded-lg border border-indigo-200 bg-indigo-50/70 hover:bg-indigo-100 text-indigo-700 text-[11px] font-semibold flex items-center gap-1 transition-all flex-shrink-0 shadow-2xs"
                          title="Add / View Teacher Remarks & Report"
                        >
                          <FileText className="w-3.5 h-3.5 text-indigo-600" />
                          <span className="hidden sm:inline">Report</span>
                        </button>
                        {pct < 40 && (
                          <button
                            type="button"
                            onClick={() => {
                              setProfileModalInitialTab("reports");
                              setSelectedStudentForProfile(st);
                            }}
                            className="px-2 py-1 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-[11px] font-semibold flex items-center gap-1 transition-all flex-shrink-0 shadow-2xs"
                            title="Needs practice: add teacher remarks"
                          >
                            <AlertCircle className="w-3.5 h-3.5 text-rose-600" />
                            <span className="hidden sm:inline">{isRtl ? "توجہ طلب" : "Needs Practice"}</span>
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 flex-shrink-0">
                      <div className="flex items-center gap-1">
                        <input
                          type="number"
                          min="0"
                          max={examTotalMarks}
                          value={val}
                          onChange={(e) =>
                            setMarksInputMap({ ...marksInputMap, [st.id]: Number(e.target.value) })
                          }
                          className="w-16 px-2.5 py-2 min-h-[40px] rounded-xl border border-slate-300 text-sm font-bold text-right focus:outline-none focus:ring-2 focus:ring-emerald-500"
                        />
                        <span className="text-xs text-slate-400">/ {examTotalMarks}</span>
                      </div>

                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-bold ${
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
                );
              }))}
            </div>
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
                <Clock className="w-4 h-4 text-purple-600 flex-shrink-0" />
                <span>
                  <strong>Quiet Hours Active ({quietHoursInfo.hoursText}):</strong> Parents are informed that
                  after-hours replies will be delivered at 8:00 AM next morning.
                </span>
              </div>
              <span className="px-2 py-0.5 rounded bg-purple-200 text-purple-800 text-[10px] font-bold uppercase whitespace-nowrap self-start sm:self-auto">
                Protected Hours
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

              {/* Desktop Student Thread Selector (>= 768px) */}
              <div className="hidden md:block border-r border-slate-100 p-3 space-y-2 bg-slate-50/50">
                <div className="text-[11px] font-bold uppercase text-slate-400 px-2">
                  {isRtl ? "طلبہ کے ساتھ پیغامات" : "Student Conversations"}
                </div>
                <div className="space-y-1">
                  {classStudents.map((st) => {
                    const active = selectedStudentForChat?.id === st.id;
                    const leave = studentLeaveMap[st.id];
                    return (
                      <button
                        key={st.id}
                        onClick={() => setSelectedStudentForChat(st)}
                        className={`w-full p-2.5 rounded-xl text-left text-xs transition-all flex items-center justify-between ${
                          active
                            ? "bg-white border border-slate-200 font-bold text-slate-900 shadow-2xs"
                            : "hover:bg-slate-100 text-slate-600"
                        }`}
                      >
                        <div className="min-w-0 flex-1 pr-2">
                          <div className="flex items-center gap-1.5 truncate">
                            <span className="truncate">{st.name}</span>
                            {leave && (
                              <span className="px-1.5 py-0.5 rounded-full bg-amber-100 border border-amber-300 text-amber-900 font-bold text-[9px] flex items-center gap-0.5 flex-shrink-0">
                                📋 {leave.date}
                              </span>
                            )}
                          </div>
                          <div className="text-[10px] text-slate-400 font-normal truncate">
                            Parent: {st.parent_whatsapp}
                          </div>
                        </div>
                        <ChevronRight className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Chat Thread View */}
              <div className="md:col-span-2 flex flex-col justify-between p-3 sm:p-4 bg-white min-h-[360px]">
                {/* Active Header */}
                <div className="border-b border-slate-100 pb-3 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <h3 className="font-bold text-slate-900 text-sm truncate">
                        {selectedStudentForChat ? selectedStudentForChat.name : "Select Student"} (Parent Thread)
                      </h3>
                      {selectedStudentForChat && studentLeaveMap[selectedStudentForChat.id] && (
                        <span className="px-2 py-0.5 rounded-full bg-amber-100 border border-amber-200 text-amber-900 font-bold text-[10px] flex items-center gap-1 flex-shrink-0">
                          📋 Leave: {studentLeaveMap[selectedStudentForChat.id].date}
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-slate-400 truncate">
                      WhatsApp: {selectedStudentForChat?.parent_whatsapp} • 1-on-1 thread
                    </p>
                  </div>
                </div>

                {/* Messages Body */}
                <div className="flex-1 py-4 space-y-3 overflow-y-auto max-h-[300px]">
                  {chatMessages.length === 0 ? (
                    <div className="text-center text-xs text-slate-400 py-8">
                      No previous messages in this student thread. Type below to send a message to the parent.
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
                                ? "bg-slate-900 text-white rounded-br-none"
                                : msg.content.includes("[LEAVE / ABSENCE NOTE]")
                                ? "bg-amber-50 border border-amber-200 text-amber-950 rounded-bl-none shadow-2xs"
                                : "bg-slate-100 text-slate-900 rounded-bl-none"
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
