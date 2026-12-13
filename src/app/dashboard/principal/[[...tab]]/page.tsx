"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import {
  getAnnouncements,
  getClasses,
  getCurrentUser,
  getFeeRecords,
  getSchool,
  getSchoolAttendanceRecords,
  getSchoolPeriods,
  getSchoolStaffAttendanceRecords,
  getSchoolSubjects,
  getStaff,
  getStaffAttendance,
  getStudents,
  getTimetables,
  getTodayDateStr,
  hydrateSchoolFromSupabase,
  logout,
} from "@/lib/store";
import {
  Announcement,
  AttendanceRecord,
  FeeRecord,
  FeeStatus,
  School,
  SchoolClass,
  SchoolPeriod,
  SchoolSubject,
  StaffAttendanceRecord,
  Student,
  TimetableSlot,
  User,
} from "@/lib/types";
import { useNotifications } from "@/context/NotificationContext";
import PrincipalShell from "@/components/principal/PrincipalShell";
import TodayTab from "@/components/principal/TodayTab";
import StaffAttendanceTab from "@/components/principal/StaffAttendanceTab";
import FeesTab from "@/components/principal/FeesTab";
import ClassesTab from "@/components/principal/ClassesTab";
import StaffTab from "@/components/principal/StaffTab";
import StudentsTab from "@/components/principal/StudentsTab";
import TimetableTab from "@/components/principal/TimetableTab";
import AnnouncementsTab from "@/components/principal/AnnouncementsTab";
import SchoolSettingsTab from "@/components/principal/SchoolSettingsTab";
import UserSettingsTab from "@/components/UserSettingsTab";
import StudentProfileModal from "@/components/StudentProfileModal";
import StaffProfileModal from "@/components/StaffProfileModal";
import { useLanguage } from "@/context/LanguageContext";
import {
  PrincipalTabKey,
  SLUG_TO_TAB,
  SkeletonRows,
  TAB_TO_SLUG,
  ToastBanner,
  ToastState,
} from "@/components/principal/ui";

export default function PrincipalDashboardRoute() {
  const router = useRouter();
  const params = useParams<{ tab?: string[] }>();
  const { isRtl } = useLanguage();
  const { unreadCount } = useNotifications();

  const rawSlug = Array.isArray(params?.tab) ? params.tab[0] || "" : "";
  const resolvedTabFromUrl: PrincipalTabKey = SLUG_TO_TAB[rawSlug] || "overview";

  const [isHydrating, setIsHydrating] = useState(true);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [school, setSchool] = useState<School | null>(null);
  const [classesList, setClassesList] = useState<SchoolClass[]>([]);
  const [staffList, setStaffList] = useState<User[]>([]);
  const [studentsList, setStudentsList] = useState<Student[]>([]);
  const [announcementsList, setAnnouncementsList] = useState<Announcement[]>([]);
  const [attendanceAll, setAttendanceAll] = useState<AttendanceRecord[]>([]);
  const [timetableSlots, setTimetableSlots] = useState<TimetableSlot[]>([]);
  const [schoolPeriods, setSchoolPeriods] = useState<SchoolPeriod[]>([]);
  const [schoolSubjects, setSchoolSubjects] = useState<SchoolSubject[]>([]);

  const [staffAttDate, setStaffAttDate] = useState<string>(() => getTodayDateStr());
  const [staffAttToday, setStaffAttToday] = useState<StaffAttendanceRecord[]>([]);
  const [staffAttSelectedDate, setStaffAttSelectedDate] = useState<StaffAttendanceRecord[]>([]);
  const [staffAttHistoryAll, setStaffAttHistoryAll] = useState<StaffAttendanceRecord[]>([]);

  const [feeMonth, setFeeMonth] = useState<string>(() =>
    new Date().toLocaleDateString("en-US", { month: "long" })
  );
  const [feeYear, setFeeYear] = useState<number>(() => new Date().getFullYear());
  const [currentMonthFees, setCurrentMonthFees] = useState<FeeRecord[]>([]);
  const [feeInitialFilter, setFeeInitialFilter] = useState<"ALL" | FeeStatus>("ALL");

  // Cross-tab drawers / modals / toast
  const [selectedStudentModal, setSelectedStudentModal] = useState<Student | null>(null);
  const [selectedStaffModal, setSelectedStaffModal] = useState<User | null>(null);
  const [initialClassDrawer, setInitialClassDrawer] = useState<SchoolClass | null>(null);
  const [openAdmitSignal, setOpenAdmitSignal] = useState(false);
  const [toast, setToast] = useState<ToastState | null>(null);

  const isAccountant = currentUser?.role === "ACCOUNTANT";
  const activeTab: PrincipalTabKey = useMemo(() => {
    if (isAccountant) {
      return resolvedTabFromUrl === "profile" ? "profile" : "fees";
    }
    return resolvedTabFromUrl;
  }, [isAccountant, resolvedTabFromUrl]);

  const showToast = useCallback((message: string, onUndo?: () => void) => {
    setToast({
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      message,
      undoLabel: "Undo",
      onUndo,
    });
  }, []);

  const refreshData = useCallback(
    (schoolId: string, targetStaffDate: string) => {
      const now = new Date();
      const activeCalMonth = now.toLocaleDateString("en-US", { month: "long" });
      const activeCalYear = now.getFullYear();

      setSchool(getSchool(schoolId));
      setClassesList(getClasses(schoolId));
      setStaffList(getStaff(schoolId));
      setStudentsList(getStudents(schoolId));
      setAnnouncementsList(getAnnouncements(schoolId));
      setAttendanceAll(getSchoolAttendanceRecords(schoolId));
      setTimetableSlots(getTimetables(schoolId));
      setSchoolPeriods(getSchoolPeriods(schoolId));
      setSchoolSubjects(getSchoolSubjects(schoolId));
      setStaffAttToday(getStaffAttendance(schoolId, getTodayDateStr()));
      setStaffAttSelectedDate(getStaffAttendance(schoolId, targetStaffDate));
      setStaffAttHistoryAll(getSchoolStaffAttendanceRecords(schoolId));
      setCurrentMonthFees(
        getFeeRecords(schoolId, { month: activeCalMonth, year: activeCalYear })
      );
    },
    []
  );

  // Auth + Supabase Hydration
  useEffect(() => {
    const user = getCurrentUser();
    if (!user) {
      router.replace("/login");
      return;
    }
    if (user.role !== "PRINCIPAL" && user.role !== "ACCOUNTANT") {
      if (user.role === "SUPER_ADMIN") router.replace("/dashboard/super-admin");
      else if (user.role === "TEACHER") router.replace("/dashboard/teacher");
      else router.replace("/dashboard/student");
      return;
    }

    setCurrentUser(user);
    refreshData(user.school_id, staffAttDate);
    setIsHydrating(false);

    hydrateSchoolFromSupabase(user.school_id).then(() => {
      refreshData(user.school_id, staffAttDate);
    });
  }, [router, refreshData, staffAttDate]);

  // Listen to cross-tab / cross-portal store broadcasts
  useEffect(() => {
    if (!currentUser?.school_id) return;
    const sid = currentUser.school_id;
    const onUpdate = () => refreshData(sid, staffAttDate);

    const events = [
      "attendlix:school-updated",
      "attendlix:classes-updated",
      "attendlix:staff-updated",
      "attendlix:students-updated",
      "attendlix:fees-updated",
      "attendlix:announcements-updated",
      "attendlix:timetable-updated",
      "attendlix:staff-attendance-updated",
      "attendlix:attendance-updated",
    ];
    events.forEach((ev) => window.addEventListener(ev, onUpdate));
    return () => events.forEach((ev) => window.removeEventListener(ev, onUpdate));
  }, [currentUser?.school_id, staffAttDate, refreshData]);

  // Tab switch with deep-link URL sync + instant scroll reset
  const handleTabChange = useCallback(
    (nextTab: PrincipalTabKey, subAction?: string) => {
      const clampedTab =
        isAccountant && nextTab !== "profile" ? "fees" : nextTab;

      if (clampedTab === "fees" && (subAction === "PENDING_VERIFICATION" || subAction === "UNPAID")) {
        setFeeInitialFilter(subAction);
      } else if (clampedTab === "fees") {
        setFeeInitialFilter("ALL");
      }

      if (clampedTab === "students" && subAction === "ADMIT") {
        setOpenAdmitSignal(true);
      }

      const targetSlug = TAB_TO_SLUG[clampedTab];
      router.push(`/dashboard/principal/${targetSlug}`);
      if (typeof window !== "undefined") {
        window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
      }
    },
    [isAccountant, router]
  );

  const navCounts = useMemo(() => {
    const activeStaff = staffList.filter((s) => (s.status || "ACTIVE") === "ACTIVE");
    const markedStaffIds = new Set(staffAttToday.map((r) => r.user_id));
    const unmarkedStaff = activeStaff.filter((s) => !markedStaffIds.has(s.id)).length;

    const pendingFees = currentMonthFees.filter(
      (f) => f.status === "PENDING_VERIFICATION"
    ).length;
    const unpaidInvoices = currentMonthFees.filter(
      (f) => f.status === "UNPAID" || f.status === "REJECTED"
    ).length;

    return {
      unmarkedStaff,
      pendingFees,
      unpaidInvoices,
      unreadNotices: unreadCount,
    };
  }, [staffList, staffAttToday, currentMonthFees, unreadCount]);

  const activeCalendarMonth = new Date().toLocaleDateString("en-US", { month: "long" });
  const schoolId = currentUser?.school_id || "";

  const handleLogout = () => {
    logout();
    router.push("/login");
  };

  if (isHydrating || !currentUser) {
    return (
      <div className="min-h-screen bg-[#F6FAF8] p-6 sm:p-10 max-w-5xl mx-auto space-y-6">
        <div className="h-32 rounded-3xl bg-white border border-emerald-100 animate-pulse" />
        <SkeletonRows count={4} />
      </div>
    );
  }

  return (
    <>
      <PrincipalShell
        activeTab={activeTab}
        onTabChange={(t) => handleTabChange(t)}
        user={currentUser}
        school={school}
        isAccountant={isAccountant}
        navCounts={navCounts}
        students={studentsList}
        staff={staffList}
        classes={classesList}
        periods={schoolPeriods}
        onOpenStudent={(st) => setSelectedStudentModal(st)}
        onOpenStaff={(member) => setSelectedStaffModal(member)}
        onOpenClass={(cls) => {
          setInitialClassDrawer(cls);
          handleTabChange("classes");
        }}
        onLogout={handleLogout}
      >
        {activeTab === "overview" && !isAccountant && (
          <TodayTab
            user={currentUser}
            school={school}
            studentsCount={studentsList.filter((s) => (s.status || "ACTIVE") === "ACTIVE").length}
            classes={classesList}
            staff={staffList}
            staffAttendanceToday={staffAttToday}
            studentAttendanceAll={attendanceAll}
            currentMonthFees={currentMonthFees}
            activeMonthLabel={activeCalendarMonth}
            timetableSlots={timetableSlots}
            periods={schoolPeriods}
            announcements={announcementsList}
            onNavigateTab={handleTabChange}
            onSelectClass={(cls) => {
              setInitialClassDrawer(cls);
              handleTabChange("classes");
            }}
            onShowToast={(msg) => showToast(msg)}
          />
        )}

        {activeTab === "staff-attendance" && !isAccountant && (
          <StaffAttendanceTab
            school={school}
            schoolId={schoolId}
            staff={staffList}
            selectedDate={staffAttDate}
            onDateChange={(d) => {
              setStaffAttDate(d);
              setStaffAttSelectedDate(getStaffAttendance(schoolId, d));
            }}
            recordsForDate={staffAttSelectedDate}
            allStaffAttendance={staffAttHistoryAll}
            onRefresh={() => refreshData(schoolId, staffAttDate)}
            onToast={showToast}
          />
        )}

        {activeTab === "fees" && (
          <FeesTab
            key={feeInitialFilter}
            school={school}
            schoolId={schoolId}
            currentUser={currentUser}
            classes={classesList}
            students={studentsList}
            feeMonth={feeMonth}
            feeYear={feeYear}
            onMonthYearChange={(m, y) => {
              setFeeMonth(m);
              setFeeYear(y);
            }}
            initialStatusFilter={feeInitialFilter}
            onOpenSettings={() => handleTabChange("settings")}
            onRefresh={() => refreshData(schoolId, staffAttDate)}
            onToast={showToast}
          />
        )}

        {activeTab === "classes" && !isAccountant && (
          <ClassesTab
            schoolId={schoolId}
            classes={classesList}
            students={studentsList}
            staff={staffList}
            attendanceAll={attendanceAll}
            currentMonthFees={currentMonthFees}
            initialClassDrawer={initialClassDrawer}
            onClearInitialDrawer={() => setInitialClassDrawer(null)}
            onSelectStudent={(st) => setSelectedStudentModal(st)}
            onRefresh={() => refreshData(schoolId, staffAttDate)}
            onToast={(msg) => showToast(msg)}
          />
        )}

        {activeTab === "staff" && !isAccountant && (
          <StaffTab
            school={school}
            schoolId={schoolId}
            staff={staffList}
            classes={classesList}
            timetableSlots={timetableSlots}
            staffAttendanceToday={staffAttToday}
            onSelectStaff={(member) => setSelectedStaffModal(member)}
            onRefresh={() => refreshData(schoolId, staffAttDate)}
            onToast={showToast}
          />
        )}

        {activeTab === "students" && !isAccountant && (
          <StudentsTab
            school={school}
            schoolId={schoolId}
            students={studentsList}
            classes={classesList}
            attendanceAll={attendanceAll}
            currentMonthFees={currentMonthFees}
            openAdmitSignal={openAdmitSignal}
            onClearAdmitSignal={() => setOpenAdmitSignal(false)}
            onSelectStudent={(st) => setSelectedStudentModal(st)}
            onRefresh={() => refreshData(schoolId, staffAttDate)}
            onToast={showToast}
          />
        )}

        {activeTab === "timetable" && !isAccountant && (
          <TimetableTab
            schoolId={schoolId}
            classes={classesList}
            staff={staffList}
            periods={schoolPeriods}
            subjects={schoolSubjects}
            slots={timetableSlots}
            onOpenSettingsPeriods={() => handleTabChange("settings")}
            onRefresh={() => refreshData(schoolId, staffAttDate)}
            onToast={(msg) => showToast(msg)}
          />
        )}

        {activeTab === "announcements" && !isAccountant && (
          <AnnouncementsTab
            school={school}
            schoolId={schoolId}
            announcements={announcementsList}
            students={studentsList}
            staff={staffList}
            classes={classesList}
            onRefresh={() => refreshData(schoolId, staffAttDate)}
            onToast={(msg) => showToast(msg)}
          />
        )}

        {activeTab === "settings" && !isAccountant && (
          <SchoolSettingsTab
            school={school}
            schoolId={schoolId}
            classes={classesList}
            periods={schoolPeriods}
            subjects={schoolSubjects}
            onRefresh={() => refreshData(schoolId, staffAttDate)}
            onToast={(msg) => showToast(msg)}
          />
        )}

        {activeTab === "profile" && (
          <UserSettingsTab
            currentUser={currentUser}
            onUserUpdate={(updated) => {
              setCurrentUser(updated);
              refreshData(schoolId, staffAttDate);
            }}
          />
        )}
      </PrincipalShell>

      {selectedStudentModal && (
        <StudentProfileModal
          student={selectedStudentModal}
          schoolName={school?.name}
          showFeeInfo
          canManageStatus={!isAccountant}
          onClose={() => setSelectedStudentModal(null)}
        />
      )}

      {selectedStaffModal && (
        <StaffProfileModal
          staff={selectedStaffModal}
          schoolData={school}
          classesList={classesList}
          staffAttendanceList={staffAttHistoryAll}
          isRtl={isRtl}
          canManageStatus={!isAccountant}
          onClose={() => setSelectedStaffModal(null)}
          onOpenStaffAttendance={() => {
            setSelectedStaffModal(null);
            handleTabChange("staff-attendance");
          }}
        />
      )}

      <ToastBanner toast={toast} onDismiss={() => setToast(null)} />
    </>
  );
}
