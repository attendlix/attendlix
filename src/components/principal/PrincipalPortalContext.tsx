"use client";

import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useReducedMotion } from "framer-motion";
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
import StudentProfileModal from "@/components/StudentProfileModal";
import StaffProfileModal from "@/components/StaffProfileModal";
import { useLanguage } from "@/context/LanguageContext";
import { usePortalScrollRestoration } from "@/components/shared/useSidebarNavigation";
import {
  PrincipalTabKey,
  SLUG_TO_TAB,
  SkeletonRows,
  TAB_TO_SLUG,
  ToastBanner,
  ToastState,
} from "@/components/principal/ui";

export interface PrincipalPortalContextValue {
  activeTab: PrincipalTabKey;
  currentUser: User;
  setCurrentUser: React.Dispatch<React.SetStateAction<User | null>>;
  isAccountant: boolean;
  school: School | null;
  schoolId: string;
  classesList: SchoolClass[];
  staffList: User[];
  studentsList: Student[];
  announcementsList: Announcement[];
  attendanceAll: AttendanceRecord[];
  timetableSlots: TimetableSlot[];
  schoolPeriods: SchoolPeriod[];
  schoolSubjects: SchoolSubject[];
  staffAttDate: string;
  setStaffAttDate: React.Dispatch<React.SetStateAction<string>>;
  staffAttToday: StaffAttendanceRecord[];
  staffAttSelectedDate: StaffAttendanceRecord[];
  setStaffAttSelectedDate: React.Dispatch<React.SetStateAction<StaffAttendanceRecord[]>>;
  staffAttHistoryAll: StaffAttendanceRecord[];
  feeMonth: string;
  setFeeMonth: React.Dispatch<React.SetStateAction<string>>;
  feeYear: number;
  setFeeYear: React.Dispatch<React.SetStateAction<number>>;
  currentMonthFees: FeeRecord[];
  feeInitialFilter: "ALL" | FeeStatus;
  initialClassDrawer: SchoolClass | null;
  setInitialClassDrawer: React.Dispatch<React.SetStateAction<SchoolClass | null>>;
  openAdmitSignal: boolean;
  setOpenAdmitSignal: React.Dispatch<React.SetStateAction<boolean>>;
  setSelectedStudentModal: React.Dispatch<React.SetStateAction<Student | null>>;
  setSelectedStaffModal: React.Dispatch<React.SetStateAction<User | null>>;
  activeCalendarMonth: string;
  refreshData: (schoolId: string, targetStaffDate: string) => void;
  handleTabChange: (nextTab: PrincipalTabKey, subAction?: string) => void;
  showToast: (message: string, onUndo?: () => void) => void;
}

const PrincipalPortalContext = createContext<PrincipalPortalContextValue | null>(null);

export function usePrincipalPortal() {
  const ctx = useContext(PrincipalPortalContext);
  if (!ctx) throw new Error("usePrincipalPortal must be used inside PrincipalPortalProvider");
  return ctx;
}

export default function PrincipalPortalProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const prefersReduced = Boolean(useReducedMotion());
  const { pathname, navigateWithScroll } = usePortalScrollRestoration(prefersReduced);
  const { isRtl } = useLanguage();
  const { unreadCount } = useNotifications();

  const restPath = pathname.replace(/^\/dashboard\/principal\/?/, "");
  const tabSegments = restPath ? restPath.split("/").filter(Boolean) : [];
  const rawSlug = tabSegments[0] || "";
  const isInvalidSlug =
    tabSegments.length > 1 || (rawSlug !== "" && !SLUG_TO_TAB[rawSlug]);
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

  // Fallback invalid slug redirect safely
  useEffect(() => {
    if (isInvalidSlug) {
      const user = getCurrentUser();
      if (!user) {
        router.replace("/login");
        return;
      }
      if (user.role !== "PRINCIPAL" && user.role !== "ACCOUNTANT") {
        if (user.role === "SUPER_ADMIN") router.replace("/dashboard/super-admin");
        else if (user.role === "TEACHER") router.replace("/dashboard/teacher/today");
        else router.replace("/dashboard/student/today");
        return;
      }
      router.replace("/dashboard/principal/today");
    }
  }, [isInvalidSlug, router]);

  const staffAttDateRef = useRef(staffAttDate);
  useEffect(() => {
    staffAttDateRef.current = staffAttDate;
  }, [staffAttDate]);

  // Persistent Auth + Role Isolation + Supabase Hydration (mounted once in Layout!)
  useEffect(() => {
    const user = getCurrentUser();
    if (!user) {
      setCurrentUser(null);
      router.replace("/login");
      return;
    }
    if (user.role !== "PRINCIPAL" && user.role !== "ACCOUNTANT") {
      setCurrentUser(null);
      if (user.role === "SUPER_ADMIN") router.replace("/dashboard/super-admin");
      else if (user.role === "TEACHER") router.replace("/dashboard/teacher/today");
      else router.replace("/dashboard/student/today");
      return;
    }

    setCurrentUser(user);
    refreshData(user.school_id, staffAttDateRef.current);
    setIsHydrating(false);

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

    hydrateSchoolFromSupabase(user.school_id).then(() => {
      refreshData(user.school_id, staffAttDateRef.current);
    });

    if (typeof window !== "undefined") {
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
        }
      };
      window.addEventListener("pageshow", onPageShow);
      window.addEventListener("focus", onFocus);
      return () => {
        window.removeEventListener("pageshow", onPageShow);
        window.removeEventListener("focus", onFocus);
      };
    }
  }, [router, refreshData]);

  // Listen to cross-tab / cross-portal store broadcasts
  useEffect(() => {
    if (!currentUser?.school_id) return;
    const sid = currentUser.school_id;
    const onUpdate = () => {
      const latest = getCurrentUser();
      if (!latest) {
        setCurrentUser(null);
        router.replace("/login");
        return;
      }
      refreshData(sid, staffAttDateRef.current);
    };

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
      "storage",
    ];
    events.forEach((ev) => window.addEventListener(ev, onUpdate));
    return () => events.forEach((ev) => window.removeEventListener(ev, onUpdate));
  }, [currentUser?.school_id, refreshData, router]);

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
      navigateWithScroll(router, `/dashboard/principal/${targetSlug}`);
    },
    [isAccountant, router, navigateWithScroll]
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

  const handleLogout = useCallback(() => {
    logout();
    setCurrentUser(null);
    router.replace("/login");
  }, [router]);

  // Skeleton ONLY on true first load / invalid redirect before auth resolves (never on tab switches)
  if (isHydrating || !currentUser || isInvalidSlug) {
    return (
      <div className="min-h-screen bg-[#F6FAF8] p-6 sm:p-10 max-w-5xl mx-auto space-y-6">
        <div className="h-32 rounded-3xl bg-white border border-emerald-100 animate-pulse" />
        <SkeletonRows count={4} />
      </div>
    );
  }

  const value: PrincipalPortalContextValue = {
    activeTab,
    currentUser,
    setCurrentUser,
    isAccountant,
    school,
    schoolId,
    classesList,
    staffList,
    studentsList,
    announcementsList,
    attendanceAll,
    timetableSlots,
    schoolPeriods,
    schoolSubjects,
    staffAttDate,
    setStaffAttDate,
    staffAttToday,
    staffAttSelectedDate,
    setStaffAttSelectedDate,
    staffAttHistoryAll,
    feeMonth,
    setFeeMonth,
    feeYear,
    setFeeYear,
    currentMonthFees,
    feeInitialFilter,
    initialClassDrawer,
    setInitialClassDrawer,
    openAdmitSignal,
    setOpenAdmitSignal,
    setSelectedStudentModal,
    setSelectedStaffModal,
    activeCalendarMonth,
    refreshData,
    handleTabChange,
    showToast,
  };

  return (
    <PrincipalPortalContext.Provider value={value}>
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
        <div key={activeTab} className="animate-fadeIn">
          {children}
        </div>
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
    </PrincipalPortalContext.Provider>
  );
}
