"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import {
  getAnnouncementsForAudience,
  getClasses,
  getCurrentUser,
  getOfflineAttendanceQueue,
  getPrivateLeaveNotes,
  getReadItemIds,
  getSchool,
  getSchoolPeriods,
  getSchoolSubjects,
  getStaffAttendanceHistory,
  getStaffTodayRecord,
  getStudents,
  getTeacherTimetable,
  hydrateSchoolFromSupabase,
  logout,
  markNotificationCategoryAsRead,
  syncOfflineAttendanceQueue,
  syncReadItemIdsFromSupabase,
  teacherCheckIn,
  teacherCheckOut,
} from "@/lib/store";
import {
  Announcement,
  AppNotification,
  School,
  SchoolClass,
  SchoolPeriod,
  SchoolSubject,
  StaffAttendanceRecord,
  Student,
  TimetableSlot,
  User,
} from "@/lib/types";
import { useLanguage } from "@/context/LanguageContext";
import { useNotifications } from "@/context/NotificationContext";
import StudentProfileModal from "@/components/StudentProfileModal";
import {
  SkeletonRows,
  ToastBanner,
  ToastState,
} from "@/components/principal/ui";
import TeacherShell from "@/components/teacher/TeacherShell";
import TodayTab from "@/components/teacher/TodayTab";
import AttendanceTab from "@/components/teacher/AttendanceTab";
import HomeworkTab from "@/components/teacher/HomeworkTab";
import ScheduleTab from "@/components/teacher/ScheduleTab";
import ExamMarksTab from "@/components/teacher/ExamMarksTab";
import ChatTab from "@/components/teacher/ChatTab";
import AnnouncementsTab from "@/components/teacher/AnnouncementsTab";
import TeacherSettingsTab from "@/components/teacher/TeacherSettingsTab";
import {
  PendingExamEntry,
  TEACHER_SLUG_TO_TAB,
  TEACHER_TAB_TO_SLUG,
  TeacherTabKey,
  TeacherTextSize,
  getTeacherChatLastReadMap,
  getTeacherSummaryBundle,
  getTeacherTextSizePref,
  isDemoTeacherAccount,
  markTeacherChatThreadRead,
  setTeacherTextSizePref,
} from "@/lib/teacherData";

export default function TeacherDashboardRoute() {
  const router = useRouter();
  const params = useParams<{ tab?: string[] }>();
  const { isRtl } = useLanguage();
  const { notify } = useNotifications();

  const tabSegments = Array.isArray(params?.tab) ? params.tab : [];
  const rawSlug = tabSegments[0] || "";
  const isRootRoute = tabSegments.length === 0;
  const isInvalidSlug =
    tabSegments.length > 1 || (rawSlug !== "" && !TEACHER_SLUG_TO_TAB[rawSlug]);
  const activeTab: TeacherTabKey =
    (rawSlug && TEACHER_SLUG_TO_TAB[rawSlug]) || "overview";

  const [isHydrating, setIsHydrating] = useState(true);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [school, setSchool] = useState<School | null>(null);
  const [classesList, setClassesList] = useState<SchoolClass[]>([]);
  const [activeStudents, setActiveStudents] = useState<Student[]>([]);
  const [teacherSchedule, setTeacherSchedule] = useState<TimetableSlot[]>([]);
  const [schoolPeriods, setSchoolPeriods] = useState<SchoolPeriod[]>([]);
  const [schoolSubjects, setSchoolSubjects] = useState<SchoolSubject[]>([]);
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [readAnnouncementIds, setReadAnnouncementIds] = useState<string[]>([]);
  const [todayStaffRecord, setTodayStaffRecord] = useState<StaffAttendanceRecord | null>(null);
  const [teacherStaffHistory, setTeacherStaffHistory] = useState<StaffAttendanceRecord[]>([]);
  const [lastReadChatMap, setLastReadChatMap] = useState<Record<string, string>>({});

  const [selectedClassId, setSelectedClassId] = useState<string>("");
  const [selectedStudentModal, setSelectedStudentModal] = useState<Student | null>(null);

  // Sync / Offline state
  const [isOnline, setIsOnline] = useState(true);
  const [offlineBatchCount, setOfflineBatchCount] = useState(0);
  const [offlineRecordCount, setOfflineRecordCount] = useState(0);
  const [isSyncing, setIsSyncing] = useState(false);
  const [lastSyncedAtLabel, setLastSyncedAtLabel] = useState<string | null>(null);
  const [textSize, setTextSize] = useState<TeacherTextSize>("comfortable");
  const [toast, setToast] = useState<ToastState | null>(null);
  const [dataVersion, setDataVersion] = useState(0);

  // Cross-tab deep-link signals
  const [attInitialSubTab, setAttInitialSubTab] = useState<"class" | "personal">("class");
  const [attOpenLeaveSignal, setAttOpenLeaveSignal] = useState(false);
  const [hwOpenFormSignal, setHwOpenFormSignal] = useState(false);
  const [examEntrySignal, setExamEntrySignal] = useState<PendingExamEntry | null>(null);
  const [chatStudentSignal, setChatStudentSignal] = useState<{
    studentId: string;
    classId: string;
  } | null>(null);

  const showToast = useCallback((message: string) => {
    setToast({
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      message,
    });
  }, []);

  const refreshOfflineStats = useCallback((schoolId: string) => {
    const queue = getOfflineAttendanceQueue(schoolId);
    setOfflineBatchCount(queue.length);
    const totalRecs = queue.reduce(
      (sum, batch) => sum + (Array.isArray(batch?.records) ? batch.records.length : 0),
      0
    );
    setOfflineRecordCount(totalRecs);
  }, []);

  const refreshData = useCallback(
    (user: User) => {
      const sid = user.school_id;
      setSchool(getSchool(sid));
      const nextClasses = getClasses(sid);
      setClassesList(nextClasses);
      setActiveStudents(getStudents(sid, true));
      setTeacherSchedule(getTeacherTimetable(sid, user.id));
      setSchoolPeriods(getSchoolPeriods(sid));
      setSchoolSubjects(getSchoolSubjects(sid));
      setAnnouncements(getAnnouncementsForAudience(sid, "TEACHER"));
      setReadAnnouncementIds(getReadItemIds(sid, user.id, "ANNOUNCEMENT"));
      setTodayStaffRecord(getStaffTodayRecord(sid, user.id));
      setTeacherStaffHistory(getStaffAttendanceHistory(sid, user.id));
      setLastReadChatMap(getTeacherChatLastReadMap(sid, user.id));
      refreshOfflineStats(sid);
      setSelectedClassId((prev) =>
        prev && nextClasses.some((c) => c.id === prev) ? prev : nextClasses[0]?.id || ""
      );
      setDataVersion((v) => v + 1);
    },
    [refreshOfflineStats]
  );

  // Redirect /dashboard/teacher -> /dashboard/teacher/today and fallback invalid slugs
  useEffect(() => {
    if (isRootRoute || isInvalidSlug) {
      const user = getCurrentUser();
      router.replace(user ? "/dashboard/teacher/today" : "/login");
    }
  }, [isRootRoute, isInvalidSlug, router]);

  const demoOfflineRef = useRef(false);
  const lastHydrateTsRef = useRef(0);
  const hydrateInFlightRef = useRef(false);

  const handleSyncNow = useCallback(
    async (userOverride?: User, silentIfEmpty = false) => {
      const u = userOverride || getCurrentUser();
      if (!u) return;
      const queueBefore = getOfflineAttendanceQueue(u.school_id);
      if (queueBefore.length === 0) {
        if (!silentIfEmpty) {
          showToast(isRtl ? "تمام ڈیٹا پہلے ہی سنک ہے ✓" : "All data already synced ✓");
        }
        return;
      }

      setIsSyncing(true);
      try {
        const res = await syncOfflineAttendanceQueue(u.school_id);
        refreshOfflineStats(u.school_id);
        setDataVersion((v) => v + 1);
        if (res.syncedBatches > 0) {
          setLastSyncedAtLabel(
            new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
          );
          showToast(
            isRtl
              ? `فون سے ${res.totalRecords} حاضری ریکارڈز سنک ہو گئے ✓`
              : `Synced ${res.totalRecords} offline record(s) to cloud ✓`
          );
        }
      } finally {
        setIsSyncing(false);
      }
    },
    [isRtl, refreshOfflineStats, showToast]
  );

  const refreshDataRef = useRef(refreshData);
  const handleSyncNowRef = useRef(handleSyncNow);
  useEffect(() => {
    refreshDataRef.current = refreshData;
  }, [refreshData]);
  useEffect(() => {
    handleSyncNowRef.current = handleSyncNow;
  }, [handleSyncNow]);

  // Auth Guard + Single-Run Initial Load + Live Listeners
  useEffect(() => {
    if (isRootRoute || isInvalidSlug) return;
    const user = getCurrentUser();
    if (!user) {
      router.replace("/login");
      return;
    }

    setCurrentUser(user);
    setTextSize(getTeacherTextSizePref(user.id));
    refreshDataRef.current(user);
    setIsHydrating(false);

    const safeHydrate = () => {
      if (demoOfflineRef.current || hydrateInFlightRef.current) return;
      const now = Date.now();
      if (now - lastHydrateTsRef.current < 15000) return;
      hydrateInFlightRef.current = true;
      lastHydrateTsRef.current = now;
      hydrateSchoolFromSupabase(user.school_id)
        .then((changed) => {
          if (changed) refreshDataRef.current(getCurrentUser() || user);
        })
        .finally(() => {
          hydrateInFlightRef.current = false;
        });
    };

    syncReadItemIdsFromSupabase(user.school_id, user.id, "ANNOUNCEMENT").then((merged) => {
      setReadAnnouncementIds(merged);
    });

    if (typeof window !== "undefined") {
      const onlineNow = navigator.onLine && !demoOfflineRef.current;
      setIsOnline(onlineNow);
      if (onlineNow && getOfflineAttendanceQueue(user.school_id).length > 0) {
        handleSyncNowRef.current(user, true);
      }

      safeHydrate();

      const onOnline = () => {
        if (demoOfflineRef.current) return;
        setIsOnline(true);
        handleSyncNowRef.current(user, true);
        safeHydrate();
      };
      const onOffline = () => setIsOnline(false);
      const onRefresh = () => {
        const latest = getCurrentUser() || user;
        setCurrentUser(latest);
        refreshDataRef.current(latest);
      };
      const onPrefUpdate = () => setTextSize(getTeacherTextSizePref(user.id));
      const onFocus = () => safeHydrate();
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
        "attendlix:staff-attendance-updated",
        "attendlix:attendance-updated",
        "attendlix:homework-updated",
        "attendlix:messages-updated",
        "attendlix:exam-marks-updated",
        "attendlix:report-added",
        "attendlix:teacher-chat-read-updated",
        "attendlix:hydrated",
        "storage",
      ];

      window.addEventListener("online", onOnline);
      window.addEventListener("offline", onOffline);
      window.addEventListener("focus", onFocus);
      document.addEventListener("visibilitychange", onVisibility);
      window.addEventListener("attendlix:teacher-pref-updated", onPrefUpdate);
      storeEvents.forEach((ev) => window.addEventListener(ev, onRefresh));

      return () => {
        window.removeEventListener("online", onOnline);
        window.removeEventListener("offline", onOffline);
        window.removeEventListener("focus", onFocus);
        document.removeEventListener("visibilitychange", onVisibility);
        window.removeEventListener("attendlix:teacher-pref-updated", onPrefUpdate);
        storeEvents.forEach((ev) => window.removeEventListener(ev, onRefresh));
      };
    }
  }, [router, isRootRoute, isInvalidSlug]);

  // Single-source summary bundle for all tabs & badges
  const summary = useMemo(() => {
    if (!currentUser) return null;
    return getTeacherSummaryBundle(
      currentUser.school_id,
      currentUser,
      classesList,
      activeStudents,
      teacherSchedule,
      schoolSubjects,
      announcements,
      readAnnouncementIds,
      lastReadChatMap
    );
    // dataVersion ensures recalculation when underlying store records mutate
  }, [
    currentUser,
    classesList,
    activeStudents,
    teacherSchedule,
    schoolSubjects,
    announcements,
    readAnnouncementIds,
    lastReadChatMap,
    dataVersion,
  ]);

  // Ensure selectedClassId stays in teacher's assigned classes
  useEffect(() => {
    if (!summary || summary.assignedClasses.length === 0) return;
    if (!selectedClassId || !summary.assignedClasses.some((c) => c.id === selectedClassId)) {
      setSelectedClassId(summary.assignedClasses[0].id);
    }
  }, [summary, selectedClassId]);

  // Leave Request Map for Attendance badge (reads ONLY private leave notes, never chat)
  const studentLeaveMap = useMemo(() => {
    if (!currentUser) return {};
    const notes = getPrivateLeaveNotes(currentUser.school_id).sort(
      (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
    );
    const map: Record<string, { date: string; noteText: string }> = {};
    notes.forEach((n) => {
      if (!map[n.student_id]) {
        map[n.student_id] = {
          date: n.date,
          noteText: n.details ? `${n.reason} — ${n.details}` : n.reason,
        };
      }
    });
    return map;
  }, [currentUser, dataVersion]);

  const navigateToTab = useCallback(
    (nextTab: TeacherTabKey) => {
      const targetSlug = TEACHER_TAB_TO_SLUG[nextTab] || "today";
      router.push(`/dashboard/teacher/${targetSlug}`);
      if (typeof window !== "undefined") {
        window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
      }
    },
    [router]
  );

  const handleCheckIn = () => {
    if (!currentUser) return;
    const res = teacherCheckIn(currentUser.school_id, currentUser.id);
    if (res.success) {
      setTodayStaffRecord(res.record);
      setTeacherStaffHistory(getStaffAttendanceHistory(currentUser.school_id, currentUser.id));
      notify({
        title: "Staff Check-In Recorded",
        title_ur: "اسٹاف آمد درج ہو گئی",
        message: `Checked in at ${res.record.check_in_time}.`,
        message_ur: `آپ کی آمد ${res.record.check_in_time} پر درج ہو گئی۔`,
        type: "SUCCESS",
        category: "ATTENDANCE",
        target_role: "TEACHER",
        target_user_id: currentUser.id,
        initialRead: true,
        showToast: false,
      });
      showToast(
        isRtl
          ? `چیک ان درج ہو گیا ✓ (${res.record.check_in_time})`
          : `Checked in ✓ (${res.record.check_in_time})`
      );
    }
  };

  const handleCheckOut = () => {
    if (!currentUser) return;
    const res = teacherCheckOut(currentUser.school_id, currentUser.id);
    if (res.success) {
      setTodayStaffRecord(res.record);
      setTeacherStaffHistory(getStaffAttendanceHistory(currentUser.school_id, currentUser.id));
      notify({
        title: "Staff Check-Out Recorded",
        title_ur: "اسٹاف روانگی درج ہو گئی",
        message: `Checked out at ${res.record.check_out_time}.`,
        message_ur: `آپ کی روانگی ${res.record.check_out_time} پر درج ہو گئی۔`,
        type: "SUCCESS",
        category: "ATTENDANCE",
        target_role: "TEACHER",
        target_user_id: currentUser.id,
        initialRead: true,
        showToast: false,
      });
      showToast(
        isRtl
          ? `چیک آؤٹ درج ہو گیا ✓ (${res.record.check_out_time})`
          : `Checked out ✓ (${res.record.check_out_time})`
      );
    }
  };

  const handleNotificationNavigate = (notif: AppNotification) => {
    switch (notif.category) {
      case "ATTENDANCE":
      case "STAFF":
        setAttInitialSubTab("class");
        navigateToTab("attendance");
        break;
      case "HOMEWORK":
        navigateToTab("homework");
        break;
      case "EXAM":
        navigateToTab("exams");
        break;
      case "CHAT":
        navigateToTab("messages");
        break;
      case "ANNOUNCEMENT":
        navigateToTab("announcements");
        break;
      case "TIMETABLE":
        navigateToTab("timetable");
        break;
      default:
        navigateToTab("overview");
    }
  };

  const handleToggleDemoOffline = () => {
    if (!currentUser || !isDemoTeacherAccount(currentUser)) return;
    const nextOnline = !isOnline;
    demoOfflineRef.current = !nextOnline;
    setIsOnline(nextOnline);
    if (nextOnline) {
      showToast(isRtl ? "ڈیمو آن لائن بحال ✓" : "Back online (Demo) ✓");
      if (getOfflineAttendanceQueue(currentUser.school_id).length > 0) {
        handleSyncNow(currentUser, true);
      }
    } else {
      showToast(isRtl ? "ڈیمو آف لائن موڈ فعال" : "Offline simulation active (Demo)");
    }
  };

  const handleLogout = () => {
    logout();
    router.push("/login");
  };

  if (isHydrating || !currentUser || !summary || isRootRoute || isInvalidSlug) {
    return (
      <div className="min-h-screen bg-[#F6FAF8] p-4 sm:p-8 max-w-4xl mx-auto space-y-5">
        <div className="h-28 rounded-3xl bg-white border border-emerald-100 animate-pulse" />
        <SkeletonRows count={4} />
      </div>
    );
  }

  return (
    <>
      <TeacherShell
        activeTab={activeTab}
        onTabChange={navigateToTab}
        user={currentUser}
        school={school}
        navCounts={{
          pendingRollCalls: summary.pendingRollCalls.length,
          pendingMarks: summary.pendingMarksQueue.length,
          unreadChat: summary.unreadChatCount,
          unreadAnnouncements: summary.unreadAnnouncementsCount,
        }}
        isOnline={isOnline}
        onToggleDemoOffline={
          isDemoTeacherAccount(currentUser) ? handleToggleDemoOffline : undefined
        }
        offlineBatchCount={offlineBatchCount}
        offlineRecordCount={offlineRecordCount}
        lastSyncedAtLabel={lastSyncedAtLabel}
        onSyncNow={() => handleSyncNow(currentUser, false)}
        isSyncing={isSyncing}
        textSize={textSize}
        onSelectNotification={handleNotificationNavigate}
        onLogout={handleLogout}
      >
        {activeTab === "overview" && (
          <TodayTab
            user={currentUser}
            schoolId={currentUser.school_id}
            classesList={classesList}
            assignedClasses={summary.assignedClasses}
            activeStudents={activeStudents}
            rollCallQueue={summary.rollCallQueue}
            pendingMarksQueue={summary.pendingMarksQueue}
            unreadChatThreads={summary.unreadChatThreads}
            unreadAnnouncements={summary.unreadAnnouncements}
            allAnnouncements={announcements}
            overdueHomework={summary.overdueHomework}
            dueSoonHomework={summary.dueSoonHomework}
            teacherSchedule={teacherSchedule}
            schoolPeriods={schoolPeriods}
            schoolSubjects={schoolSubjects}
            todayStaffRecord={todayStaffRecord}
            teacherStaffHistory={teacherStaffHistory}
            isOnline={isOnline}
            offlineRecordCount={offlineRecordCount}
            onCheckIn={handleCheckIn}
            onCheckOut={handleCheckOut}
            onOpenRollCall={(classId) => {
              setSelectedClassId(classId);
              setAttInitialSubTab("class");
              navigateToTab("attendance");
            }}
            onOpenSchedule={() => navigateToTab("timetable")}
            onOpenHomework={(openForm) => {
              if (openForm) setHwOpenFormSignal(true);
              navigateToTab("homework");
            }}
            onOpenExamEntry={(entry) => {
              setExamEntrySignal(entry);
              navigateToTab("exams");
            }}
            onOpenChatThread={(studentId, classId) => {
              setSelectedClassId(classId);
              setChatStudentSignal({ studentId, classId });
              navigateToTab("messages");
            }}
            onOpenAnnouncements={() => navigateToTab("announcements")}
            onOpenMyAttendance={(openLeave) => {
              setAttInitialSubTab("personal");
              if (openLeave) setAttOpenLeaveSignal(true);
              navigateToTab("attendance");
            }}
            onNavigateTab={navigateToTab}
          />
        )}

        {activeTab === "attendance" && (
          <AttendanceTab
            user={currentUser}
            schoolName={school?.name || "Beacon Grammar School"}
            rollCallQueue={summary.rollCallQueue}
            selectedClassId={selectedClassId}
            onSelectClass={setSelectedClassId}
            activeStudents={activeStudents}
            studentLeaveMap={studentLeaveMap}
            isOnline={isOnline}
            initialSubTab={attInitialSubTab}
            initialOpenLeaveModal={attOpenLeaveSignal}
            onConsumeLeaveSignal={() => setAttOpenLeaveSignal(false)}
            onOpenStudentProfile={(st) => setSelectedStudentModal(st)}
            onAttendanceChanged={() => refreshData(currentUser)}
            onShowToast={showToast}
          />
        )}

        {activeTab === "homework" && (
          <HomeworkTab
            user={currentUser}
            assignedClasses={summary.assignedClasses}
            selectedClassId={selectedClassId}
            onSelectClass={setSelectedClassId}
            activeStudents={activeStudents}
            teacherSchedule={teacherSchedule}
            schoolSubjects={schoolSubjects}
            initialOpenForm={hwOpenFormSignal}
            onConsumeOpenFormSignal={() => setHwOpenFormSignal(false)}
            onHomeworkPosted={() => refreshData(currentUser)}
            onShowToast={showToast}
          />
        )}

        {activeTab === "timetable" && (
          <ScheduleTab
            user={currentUser}
            classesList={classesList}
            teacherSchedule={teacherSchedule}
            schoolPeriods={schoolPeriods}
            onOpenRollCall={(classId) => {
              setSelectedClassId(classId);
              setAttInitialSubTab("class");
              navigateToTab("attendance");
            }}
          />
        )}

        {activeTab === "exams" && (
          <ExamMarksTab
            user={currentUser}
            assignedClasses={summary.assignedClasses}
            selectedClassId={selectedClassId}
            onSelectClass={setSelectedClassId}
            activeStudents={activeStudents}
            pendingMarksQueue={summary.pendingMarksQueue}
            teacherSchedule={teacherSchedule}
            schoolSubjects={schoolSubjects}
            initialEntrySignal={examEntrySignal}
            onConsumeEntrySignal={() => setExamEntrySignal(null)}
            onOpenStudentProfile={(st) => setSelectedStudentModal(st)}
            onMarksSaved={() => refreshData(currentUser)}
            onShowToast={showToast}
            isOnline={isOnline}
          />
        )}

        {activeTab === "messages" && (
          <ChatTab
            user={currentUser}
            assignedClasses={summary.assignedClasses}
            selectedClassId={selectedClassId}
            onSelectClass={setSelectedClassId}
            activeStudents={activeStudents}
            unreadChatThreads={summary.unreadChatThreads}
            studentLeaveMap={studentLeaveMap}
            initialStudentSignal={chatStudentSignal}
            onConsumeStudentSignal={() => setChatStudentSignal(null)}
            onMarkThreadRead={(studentId) => {
              const nextMap = markTeacherChatThreadRead(
                currentUser.school_id,
                currentUser.id,
                studentId
              );
              setLastReadChatMap(nextMap);
            }}
            onMessageSent={() => refreshData(currentUser)}
            onShowToast={showToast}
          />
        )}

        {activeTab === "announcements" && (
          <AnnouncementsTab
            user={currentUser}
            announcements={announcements}
            readAnnouncementIds={readAnnouncementIds}
            onReadStateChanged={(nextIds) => {
              setReadAnnouncementIds(nextIds);
              const readSet = new Set(nextIds);
              if (announcements.every((a) => readSet.has(a.id))) {
                markNotificationCategoryAsRead(
                  currentUser.school_id,
                  currentUser.role,
                  currentUser.id,
                  "ANNOUNCEMENT"
                );
              }
              setDataVersion((v) => v + 1);
            }}
            onShowToast={showToast}
          />
        )}

        {activeTab === "settings" && (
          <TeacherSettingsTab
            user={currentUser}
            assignedClasses={summary.assignedClasses}
            teacherSchedule={teacherSchedule}
            teacherStaffHistory={teacherStaffHistory}
            isOnline={isOnline}
            offlineBatchCount={offlineBatchCount}
            offlineRecordCount={offlineRecordCount}
            isSyncing={isSyncing}
            textSize={textSize}
            onChangeTextSize={(size) => {
              setTextSize(size);
              setTeacherTextSizePref(currentUser.id, size);
              showToast(isRtl ? "تحریر کا سائز محفوظ ہو گیا ✓" : "Text size updated ✓");
            }}
            onSyncNow={() => handleSyncNow(currentUser, false)}
            onUserUpdated={(updated) => {
              setCurrentUser(updated);
              refreshData(updated);
            }}
            onLogout={handleLogout}
            onShowToast={showToast}
          />
        )}
      </TeacherShell>

      {/* Reusable Student Profile Modal */}
      <StudentProfileModal
        student={selectedStudentModal}
        onClose={() => setSelectedStudentModal(null)}
        schoolName={school?.name || "Beacon Grammar School"}
        showFeeInfo={false}
        initialTab="overview"
        teacherName={currentUser.name}
        teacherId={currentUser.id}
        canAddReport={true}
      />

      <ToastBanner toast={toast} onDismiss={() => setToast(null)} />
    </>
  );
}
