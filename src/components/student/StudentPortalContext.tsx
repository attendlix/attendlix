"use client";

import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useReducedMotion } from "framer-motion";
import {
  getAnnouncementsForAudience,
  getClassTimetable,
  getClasses,
  getCurrentUser,
  getHomeworkList,
  getReadItemIds,
  getSchool,
  getSchoolPeriods,
  getStudentAttendanceRecords,
  getStudentExamMarks,
  getStudentFeeRecords,
  getStudentReports,
  getStudents,
  getTodayDateStr,
  getTomorrowDateStr,
  hydrateSchoolFromSupabase,
  logout,
  markNotificationCategoryAsRead,
  syncReadItemIdsFromSupabase,
} from "@/lib/store";
import {
  Announcement,
  AppNotification,
  AttendanceRecord,
  ExamMark,
  FeeRecord,
  Homework,
  School,
  SchoolClass,
  SchoolPeriod,
  Student,
  StudentReport,
  TimetableSlot,
  User,
} from "@/lib/types";
import { useLanguage } from "@/context/LanguageContext";
import { useNotifications } from "@/context/NotificationContext";
import FeeReceiptModal from "@/components/FeeReceiptModal";
import { SkeletonRows, ToastBanner, ToastState } from "@/components/principal/ui";
import StudentShell from "@/components/student/StudentShell";
import ParentTeacherModal from "@/components/student/ParentTeacherModal";
import { usePortalScrollRestoration } from "@/components/shared/useSidebarNavigation";
import {
  ParentTextSize,
  PublicTeacherSummary,
  STUDENT_SLUG_TO_TAB,
  STUDENT_TAB_TO_SLUG,
  StudentTabKey,
  classifyParentHomework,
  getParentChatLastReadIso,
  getParentTextSizePref,
  getPublicTeachers,
  getUnreadTeacherReplyCount,
  markParentChatRead,
  resolveTeacherSummary,
  sortAndDedupeFees,
} from "@/lib/studentData";

function formatClockTime(): string {
  try {
    return new Date().toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
  } catch {
    return "Just now";
  }
}

export interface StudentPortalContextValue {
  activeTab: StudentTabKey;
  currentUser: User;
  currentStudent: Student;
  studentClass: SchoolClass | undefined;
  classLabel: string;
  school: School | null;
  staffList: PublicTeacherSummary[];
  attendanceRecords: AttendanceRecord[];
  homeworkList: Homework[];
  completedHwIds: string[];
  classTimetable: TimetableSlot[];
  schoolPeriods: SchoolPeriod[];
  feeRecords: FeeRecord[];
  announcements: Announcement[];
  readAnnouncementIds: string[];
  setReadAnnouncementIds: React.Dispatch<React.SetStateAction<string[]>>;
  studentReports: StudentReport[];
  readRemarkIds: string[];
  setReadRemarkIds: React.Dispatch<React.SetStateAction<string[]>>;
  examMarksList: ExamMark[];
  lastChatReadIso: string;
  setLastChatReadIso: React.Dispatch<React.SetStateAction<string>>;
  textSize: ParentTextSize;
  setTextSize: React.Dispatch<React.SetStateAction<ParentTextSize>>;
  classTeacherResolution: ReturnType<typeof resolveTeacherSummary>;
  feePaySignal: FeeRecord | null;
  setFeePaySignal: React.Dispatch<React.SetStateAction<FeeRecord | null>>;
  explainAbsenceDate: string | null;
  setExplainAbsenceDate: React.Dispatch<React.SetStateAction<string | null>>;
  chatPrefill: { text: string; contextLabel?: string } | null;
  setChatPrefill: React.Dispatch<React.SetStateAction<{ text: string; contextLabel?: string } | null>>;
  setTeacherModalTarget: React.Dispatch<
    React.SetStateAction<{ teacherId?: string; teacherName?: string } | null>
  >;
  setReceiptModalRecord: React.Dispatch<React.SetStateAction<FeeRecord | null>>;
  setCurrentUser: React.Dispatch<React.SetStateAction<User | null>>;
  refreshData: (user: User) => void;
  navigateToTab: (tab: StudentTabKey) => void;
  handleToggleHomework: (hwId: string) => void;
  handleLogout: () => void;
  showToast: (message: string) => void;
}

const StudentPortalContext = createContext<StudentPortalContextValue | null>(null);

export function useStudentPortal() {
  const ctx = useContext(StudentPortalContext);
  if (!ctx) throw new Error("useStudentPortal must be used inside StudentPortalProvider");
  return ctx;
}

export default function StudentPortalProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const prefersReduced = Boolean(useReducedMotion());
  const { pathname, navigateWithScroll } = usePortalScrollRestoration(prefersReduced);
  const { isRtl } = useLanguage();
  const { notify } = useNotifications();

  const restPath = pathname.replace(/^\/dashboard\/student\/?/, "");
  const tabSegments = restPath ? restPath.split("/").filter(Boolean) : [];
  const rawSlug = tabSegments[0] || "";
  const isRootRoute = tabSegments.length === 0;
  const isInvalidSlug =
    tabSegments.length > 1 || (rawSlug !== "" && !STUDENT_SLUG_TO_TAB[rawSlug]);
  const activeTab: StudentTabKey =
    (rawSlug && STUDENT_SLUG_TO_TAB[rawSlug]) || "overview";

  const [isHydrating, setIsHydrating] = useState(true);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [currentStudent, setCurrentStudent] = useState<Student | null>(null);
  const [school, setSchool] = useState<School | null>(null);
  const [classesList, setClassesList] = useState<SchoolClass[]>([]);
  const [staffList, setStaffList] = useState<PublicTeacherSummary[]>([]);
  const [attendanceRecords, setAttendanceRecords] = useState<AttendanceRecord[]>([]);
  const [homeworkList, setHomeworkList] = useState<Homework[]>([]);
  const [completedHwIds, setCompletedHwIds] = useState<string[]>([]);
  const [classTimetable, setClassTimetable] = useState<TimetableSlot[]>([]);
  const [schoolPeriods, setSchoolPeriods] = useState<SchoolPeriod[]>([]);
  const [feeRecords, setFeeRecords] = useState<FeeRecord[]>([]);
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [readAnnouncementIds, setReadAnnouncementIds] = useState<string[]>([]);
  const [studentReports, setStudentReports] = useState<StudentReport[]>([]);
  const [readRemarkIds, setReadRemarkIds] = useState<string[]>([]);
  const [examMarksList, setExamMarksList] = useState<ExamMark[]>([]);
  const [lastChatReadIso, setLastChatReadIso] = useState<string>("");

  const [isOnline, setIsOnline] = useState(true);
  const [lastSyncedLabel, setLastSyncedLabel] = useState<string>("—");
  const [textSize, setTextSize] = useState<ParentTextSize>("comfortable");
  const [toast, setToast] = useState<ToastState | null>(null);
  const [dataVersion, setDataVersion] = useState(0);

  // Cross-tab modals & deep-link signals
  const [teacherModalTarget, setTeacherModalTarget] = useState<{
    teacherId?: string;
    teacherName?: string;
  } | null>(null);
  const [receiptModalRecord, setReceiptModalRecord] = useState<FeeRecord | null>(null);
  const [feePaySignal, setFeePaySignal] = useState<FeeRecord | null>(null);
  const [explainAbsenceDate, setExplainAbsenceDate] = useState<string | null>(null);
  const [chatPrefill, setChatPrefill] = useState<{
    text: string;
    contextLabel?: string;
  } | null>(null);

  const showToast = useCallback((message: string) => {
    setToast({
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      message,
    });
  }, []);

  const resolveStudentForUser = useCallback((user: User): Student | null => {
    const allStudents = getStudents(user.school_id, true);
    if (allStudents.length === 0) return null;
    const match = allStudents.find(
      (s) =>
        s.student_id === user.identifier ||
        s.id === user.id ||
        (user.phone && s.parent_whatsapp === user.phone)
    );
    return match || allStudents[0] || null;
  }, []);

  const refreshData = useCallback(
    (user: User) => {
      const sid = user.school_id;
      const student = resolveStudentForUser(user);
      setCurrentStudent(student);
      setSchool(getSchool(sid));
      setClassesList(getClasses(sid));
      setStaffList(getPublicTeachers(sid));
      setSchoolPeriods(getSchoolPeriods(sid));
      setAnnouncements(getAnnouncementsForAudience(sid, "STUDENT_PARENT"));

      if (student) {
        const readerId = student.id || user.id;
        setAttendanceRecords(getStudentAttendanceRecords(sid, student.id));
        setHomeworkList(getHomeworkList(sid, student.class_id));
        setClassTimetable(getClassTimetable(sid, student.class_id));
        setFeeRecords(getStudentFeeRecords(sid, student.id));
        setStudentReports(getStudentReports(sid, student.id));
        setExamMarksList(getStudentExamMarks(sid, student.id));
        setReadAnnouncementIds(getReadItemIds(sid, readerId, "ANNOUNCEMENT"));
        setReadRemarkIds(getReadItemIds(sid, readerId, "REMARK"));
        setLastChatReadIso(getParentChatLastReadIso(sid, student.id));

        if (typeof window !== "undefined") {
          try {
            const rawDone = window.localStorage.getItem(
              `attendlix_student_hw_done_${sid}_${student.id}`
            );
            setCompletedHwIds(rawDone ? (JSON.parse(rawDone) as string[]) : []);
          } catch {
            setCompletedHwIds([]);
          }
        }
      }
      setDataVersion((v) => v + 1);
    },
    [resolveStudentForUser]
  );

  // Redirect /dashboard/student -> /dashboard/student/today and fallback invalid slugs
  useEffect(() => {
    if (isRootRoute || isInvalidSlug) {
      const user = getCurrentUser();
      if (!user) {
        router.replace("/login");
        return;
      }
      if (user.role !== "STUDENT_PARENT") {
        if (user.role === "SUPER_ADMIN") router.replace("/dashboard/super-admin");
        else if (user.role === "TEACHER") router.replace("/dashboard/teacher/today");
        else router.replace("/dashboard/principal");
        return;
      }
      router.replace("/dashboard/student/today");
    }
  }, [isRootRoute, isInvalidSlug, router]);

  const lastHydrateTsRef = useRef(0);
  const hydrateInFlightRef = useRef(false);
  const refreshDataRef = useRef(refreshData);
  const currentUserRef = useRef<User | null>(null);
  const currentStudentRef = useRef<Student | null>(null);
  const homeworkListRef = useRef<Homework[]>([]);

  useEffect(() => {
    refreshDataRef.current = refreshData;
  }, [refreshData]);

  useEffect(() => {
    currentUserRef.current = currentUser;
  }, [currentUser]);

  useEffect(() => {
    currentStudentRef.current = currentStudent;
  }, [currentStudent]);

  useEffect(() => {
    homeworkListRef.current = homeworkList;
  }, [homeworkList]);

  // Persistent Auth Guard + Initial Hydration + Live Listeners (mounted once in Layout!)
  useEffect(() => {
    const user = getCurrentUser();
    if (!user) {
      setCurrentUser(null);
      router.replace("/login");
      return;
    }
    if (user.role !== "STUDENT_PARENT") {
      setCurrentUser(null);
      if (user.role === "SUPER_ADMIN") router.replace("/dashboard/super-admin");
      else if (user.role === "TEACHER") router.replace("/dashboard/teacher/today");
      else router.replace("/dashboard/principal");
      return;
    }

    setCurrentUser(user);
    setTextSize(getParentTextSizePref(user.id));
    refreshDataRef.current(user);
    setLastSyncedLabel(formatClockTime());
    setIsHydrating(false);

    // Ensure signed HTTP-only session cookie is present for API-backed settings
    if (typeof window !== "undefined" && navigator.onLine && user.tempPassword) {
      fetch("/api/auth/session")
        .then((r) => (r.ok ? r.json() : null))
        .then((data) => {
          if (!data?.authenticated) {
            return fetch("/api/auth/session", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ identifier: user.identifier, password: user.tempPassword }),
            });
          }
        })
        .catch(() => {});
    }

    const student = resolveStudentForUser(user);
    const readerId = student?.id || user.id;

    syncReadItemIdsFromSupabase(user.school_id, readerId, "ANNOUNCEMENT").then((merged) => {
      setReadAnnouncementIds(merged);
      const readSet = new Set(merged);
      const curNotices = getAnnouncementsForAudience(user.school_id, "STUDENT_PARENT");
      if (curNotices.length > 0 && curNotices.every((a) => readSet.has(a.id))) {
        markNotificationCategoryAsRead(user.school_id, user.role, user.id, "ANNOUNCEMENT");
      }
    });
    syncReadItemIdsFromSupabase(user.school_id, readerId, "REMARK").then((merged) => {
      setReadRemarkIds(merged);
      const readSet = new Set(merged);
      if (student) {
        const curRemarks = getStudentReports(user.school_id, student.id);
        if (curRemarks.length > 0 && curRemarks.every((r) => readSet.has(r.id))) {
          markNotificationCategoryAsRead(user.school_id, user.role, user.id, "REPORT");
        }
      }
    });

    const safeHydrate = () => {
      if (hydrateInFlightRef.current) return;
      if (typeof navigator !== "undefined" && !navigator.onLine) return;
      const now = Date.now();
      if (now - lastHydrateTsRef.current < 15000) return;
      hydrateInFlightRef.current = true;
      lastHydrateTsRef.current = now;
      hydrateSchoolFromSupabase(user.school_id)
        .then((changed) => {
          setLastSyncedLabel(formatClockTime());
          if (changed) {
            refreshDataRef.current(getCurrentUser() || user);
          }
        })
        .finally(() => {
          hydrateInFlightRef.current = false;
        });
    };

    if (typeof window !== "undefined") {
      setIsOnline(navigator.onLine);
      safeHydrate();

      const onOnline = () => {
        setIsOnline(true);
        safeHydrate();
      };
      const onOffline = () => setIsOnline(false);
      const onRefresh = () => {
        const latest = getCurrentUser();
        if (!latest) {
          setCurrentUser(null);
          router.replace("/login");
          return;
        }
        setCurrentUser(latest);
        refreshDataRef.current(latest);
      };
      const onPrefUpdate = () => setTextSize(getParentTextSizePref(user.id));
      const onChatReadUpdate = () => {
        const latestStudent = currentStudentRef.current;
        if (latestStudent) {
          setLastChatReadIso(getParentChatLastReadIso(user.school_id, latestStudent.id));
        }
      };
      const onPageShow = () => {
        if (!getCurrentUser()) {
          setCurrentUser(null);
          router.replace("/login");
        }
      };
      const onFocus = () => {
        if (!getCurrentUser()) {
          setCurrentUser(null);
          router.replace("/login");
          return;
        }
        safeHydrate();
      };
      const onVisibility = () => {
        if (document.visibilityState === "visible") safeHydrate();
      };

      const storeEvents = [
        "attendlix:announcements-updated",
        "attendlix:read-receipts-updated",
        "attendlix:periods-updated",
        "attendlix:subjects-updated",
        "attendlix:timetable-updated",
        "attendlix:classes-updated",
        "attendlix:students-updated",
        "attendlix:school-updated",
        "attendlix:attendance-updated",
        "attendlix:homework-updated",
        "attendlix:messages-updated",
        "attendlix:exam-marks-updated",
        "attendlix:fee-updated",
        "attendlix:report-added",
        "attendlix:hydrated",
        "storage",
      ];

      window.addEventListener("online", onOnline);
      window.addEventListener("offline", onOffline);
      window.addEventListener("focus", onFocus);
      window.addEventListener("pageshow", onPageShow);
      document.addEventListener("visibilitychange", onVisibility);
      window.addEventListener("attendlix:parent-pref-updated", onPrefUpdate);
      window.addEventListener("attendlix:parent-chat-read-updated", onChatReadUpdate);
      storeEvents.forEach((ev) => window.addEventListener(ev, onRefresh));

      return () => {
        window.removeEventListener("online", onOnline);
        window.removeEventListener("offline", onOffline);
        window.removeEventListener("focus", onFocus);
        window.removeEventListener("pageshow", onPageShow);
        document.removeEventListener("visibilitychange", onVisibility);
        window.removeEventListener("attendlix:parent-pref-updated", onPrefUpdate);
        window.removeEventListener("attendlix:parent-chat-read-updated", onChatReadUpdate);
        storeEvents.forEach((ev) => window.removeEventListener(ev, onRefresh));
      };
    }
  }, [router, resolveStudentForUser]);

  const studentClass = useMemo(() => {
    if (!currentStudent) return undefined;
    return classesList.find((c) => c.id === currentStudent.class_id);
  }, [classesList, currentStudent]);

  const classLabel = useMemo(() => {
    const clsName = studentClass?.name || currentStudent?.class_name || "Grade 8";
    const sec = studentClass?.section || currentStudent?.section || "";
    return sec ? `${clsName} (${sec})` : clsName;
  }, [studentClass, currentStudent]);

  const classTeacherResolution = useMemo(
    () =>
      resolveTeacherSummary(
        undefined,
        studentClass?.class_teacher_name,
        staffList,
        classTimetable,
        studentClass
      ),
    [studentClass, staffList, classTimetable]
  );

  const modalTeacherResolution = useMemo(() => {
    if (!teacherModalTarget) return null;
    return resolveTeacherSummary(
      teacherModalTarget.teacherId,
      teacherModalTarget.teacherName || classTeacherResolution.teacherName,
      staffList,
      classTimetable,
      studentClass
    );
  }, [teacherModalTarget, classTeacherResolution.teacherName, staffList, classTimetable, studentClass]);

  const navCounts = useMemo(() => {
    const todayStr = getTodayDateStr();
    const tomorrowStr = getTomorrowDateStr();
    const homeworkDueToday = homeworkList.filter((hw) => {
      const bucket = classifyParentHomework(hw, completedHwIds, todayStr, tomorrowStr);
      return bucket === "DUE_TODAY" || bucket === "OVERDUE";
    }).length;

    const dedupedFees = sortAndDedupeFees(feeRecords);
    const feeDueCount = dedupedFees.filter(
      (f) => f.status === "UNPAID" || f.status === "REJECTED"
    ).length;

    const readNoticeSet = new Set(readAnnouncementIds);
    const unreadNotices = announcements.filter((a) => !readNoticeSet.has(a.id)).length;

    const readRemarkSet = new Set(readRemarkIds);
    const unreadRemarks = studentReports.filter((r) => !readRemarkSet.has(r.id)).length;

    const unreadMessages =
      currentUser && currentStudent
        ? getUnreadTeacherReplyCount(currentUser.school_id, currentStudent.id, lastChatReadIso)
        : 0;

    return {
      homeworkDueToday,
      feeDueCount,
      unreadNotices,
      unreadRemarks,
      unreadMessages,
    };
  }, [
    homeworkList,
    completedHwIds,
    feeRecords,
    readAnnouncementIds,
    announcements,
    readRemarkIds,
    studentReports,
    currentUser,
    currentStudent,
    lastChatReadIso,
    dataVersion,
  ]);

  const navigateToTab = useCallback(
    (tab: StudentTabKey) => {
      const slug = STUDENT_TAB_TO_SLUG[tab] || "today";
      navigateWithScroll(router, `/dashboard/student/${slug}`);
    },
    [router, navigateWithScroll]
  );

  const handleToggleHomework = useCallback(
    (hwId: string) => {
      const u = currentUserRef.current;
      const s = currentStudentRef.current;
      const hw = homeworkListRef.current.find((h) => h.id === hwId);
      setCompletedHwIds((prev) => {
        const isAlreadyDone = prev.includes(hwId);
        const updated = isAlreadyDone ? prev.filter((id) => id !== hwId) : [...prev, hwId];
        if (typeof window !== "undefined" && u && s) {
          try {
            window.localStorage.setItem(
              `attendlix_student_hw_done_${u.school_id}_${s.id}`,
              JSON.stringify(updated)
            );
          } catch {
            // Ignore
          }
        }
        if (hw) {
          notify({
            title: isAlreadyDone ? "Task Marked as Pending" : "Homework Completed!",
            title_ur: isAlreadyDone ? "ہوم ورک زیر التواء کر دیا گیا" : "ہوم ورک مکمل ہو گیا!",
            message: `${hw.title} is marked as ${isAlreadyDone ? "pending" : "done"}.`,
            message_ur: isAlreadyDone
              ? "ہوم ورک زیر التواء کر دیا گیا ہے۔"
              : "ہوم ورک مکمل ہو گیا۔",
            type: isAlreadyDone ? "INFO" : "SUCCESS",
            category: "HOMEWORK",
            target_role: "STUDENT_PARENT",
            target_user_id: u?.id,
            initialRead: true,
            showToast: false,
          });
        }
        showToast(
          isRtl
            ? isAlreadyDone
              ? "ہوم ورک زیر التواء کر دیا گیا"
              : "ہوم ورک مکمل ✓"
            : isAlreadyDone
            ? "Marked as pending"
            : "Homework completed ✓"
        );
        return updated;
      });
    },
    [isRtl, notify, showToast]
  );

  const handleNotificationNavigate = useCallback(
    (notif: AppNotification) => {
      switch (notif.category) {
        case "HOMEWORK":
          navigateToTab("homework");
          break;
        case "TIMETABLE":
          navigateToTab("timetable");
          break;
        case "ATTENDANCE":
          navigateToTab("attendance");
          break;
        case "ANNOUNCEMENT":
          navigateToTab("announcements");
          break;
        case "REPORT":
          navigateToTab("reports");
          break;
        case "EXAM":
          navigateToTab("exams");
          break;
        case "FEE":
          navigateToTab("fees");
          break;
        case "CHAT":
          navigateToTab("chat");
          break;
        case "ACCOUNT":
          navigateToTab("settings");
          break;
        default:
          navigateToTab("overview");
      }
    },
    [navigateToTab]
  );

  const handleLogout = useCallback(() => {
    logout();
    setCurrentUser(null);
    setCurrentStudent(null);
    router.replace("/login");
  }, [router]);

  // Skeleton ONLY on true first load / invalid redirect before auth resolves (never on valid tab switches)
  if (isHydrating || !currentUser || !currentStudent || isRootRoute || isInvalidSlug) {
    return (
      <div className="min-h-screen bg-[#F6FAF8] p-4 sm:p-8 max-w-4xl mx-auto space-y-5">
        <div className="h-28 rounded-3xl bg-white border border-emerald-100 animate-pulse" />
        <SkeletonRows count={4} />
      </div>
    );
  }

  const value: StudentPortalContextValue = {
    activeTab,
    currentUser,
    currentStudent,
    studentClass,
    classLabel,
    school,
    staffList,
    attendanceRecords,
    homeworkList,
    completedHwIds,
    classTimetable,
    schoolPeriods,
    feeRecords,
    announcements,
    readAnnouncementIds,
    setReadAnnouncementIds,
    studentReports,
    readRemarkIds,
    setReadRemarkIds,
    examMarksList,
    lastChatReadIso,
    setLastChatReadIso,
    textSize,
    setTextSize,
    classTeacherResolution,
    feePaySignal,
    setFeePaySignal,
    explainAbsenceDate,
    setExplainAbsenceDate,
    chatPrefill,
    setChatPrefill,
    setTeacherModalTarget,
    setReceiptModalRecord,
    setCurrentUser,
    refreshData,
    navigateToTab,
    handleToggleHomework,
    handleLogout,
    showToast,
  };

  return (
    <StudentPortalContext.Provider value={value}>
      <StudentShell
        activeTab={activeTab}
        onTabChange={navigateToTab}
        user={currentUser}
        student={currentStudent}
        classLabel={classLabel}
        school={school}
        navCounts={navCounts}
        isOnline={isOnline}
        lastSyncedLabel={lastSyncedLabel}
        textSize={textSize}
        onSelectNotification={handleNotificationNavigate}
        onLogout={handleLogout}
      >
        <div key={activeTab} className="animate-fadeIn">
          {children}
        </div>
      </StudentShell>

      {modalTeacherResolution && (
        <ParentTeacherModal
          open={Boolean(teacherModalTarget)}
          onClose={() => setTeacherModalTarget(null)}
          teacherName={modalTeacherResolution.teacherName}
          subjectsTaught={modalTeacherResolution.subjectsTaught}
          isClassTeacher={modalTeacherResolution.isClassTeacher}
          classLabel={classLabel}
          onMessageTeacher={() => {
            setTeacherModalTarget(null);
            navigateToTab("chat");
          }}
        />
      )}

      <FeeReceiptModal
        record={receiptModalRecord}
        school={school}
        onClose={() => setReceiptModalRecord(null)}
        isRtl={isRtl}
      />

      {toast && <ToastBanner toast={toast} onDismiss={() => setToast(null)} />}
    </StudentPortalContext.Provider>
  );
}
