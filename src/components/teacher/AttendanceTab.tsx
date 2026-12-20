"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  CalendarCheck,
  CheckCircle2,
  Search,
  MessageSquare,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  AlertTriangle,
  WifiOff,
  Check,
  Send,
  Info,
} from "lucide-react";
import {
  AttendanceStatus,
  SchoolClass,
  StaffAttendanceRecord,
  Student,
  User,
} from "@/lib/types";
import {
  calculateStaffDuration,
  getDailyAttendanceDetails,
  getStaffAttendanceHistory,
  getTodayDateStr,
  saveClassAttendance,
  sendTeacherMessage,
} from "@/lib/store";
import { useLanguage } from "@/context/LanguageContext";
import { useNotifications } from "@/context/NotificationContext";
import {
  ConfirmDialog,
  EmptyState,
  Eyebrow,
  ModalShell,
  Reveal,
  SectionCard,
  SlidingTabs,
  SuccessCheck,
} from "@/components/principal/ui";
import { ClassRollCallItem, getTeacherMonthSummary } from "@/lib/teacherData";

type AbsentReason = "Sick" | "Leave" | "Unknown";

interface AttendanceTabProps {
  user: User;
  schoolName: string;
  rollCallQueue: ClassRollCallItem[];
  selectedClassId: string;
  onSelectClass: (classId: string) => void;
  activeStudents: Student[];
  studentLeaveMap: Record<string, { date: string; noteText: string }>;
  isOnline: boolean;
  initialSubTab?: "class" | "personal";
  initialOpenLeaveModal?: boolean;
  onConsumeLeaveSignal?: () => void;
  onOpenStudentProfile: (student: Student) => void;
  onAttendanceChanged: () => void;
  onShowToast: (message: string) => void;
}

export default function AttendanceTab({
  user,
  schoolName,
  rollCallQueue,
  selectedClassId,
  onSelectClass,
  activeStudents,
  studentLeaveMap,
  isOnline,
  initialSubTab = "class",
  initialOpenLeaveModal = false,
  onConsumeLeaveSignal,
  onOpenStudentProfile,
  onAttendanceChanged,
  onShowToast,
}: AttendanceTabProps) {
  const { isRtl } = useLanguage();
  const { notify } = useNotifications();

  const [subTab, setSubTab] = useState<"class" | "personal">(initialSubTab);
  const [selectedDate, setSelectedDate] = useState<string>(() => getTodayDateStr());
  const [attendanceMap, setAttendanceMap] = useState<Record<string, AttendanceStatus | undefined>>({});
  const [absentReasonMap, setAbsentReasonMap] = useState<Record<string, AbsentReason | undefined>>({});
  const [remarksMap, setRemarksMap] = useState<Record<string, string>>({});
  const [expandedRemarkIds, setExpandedRemarkIds] = useState<Record<string, boolean>>({});
  const [searchQuery, setSearchQuery] = useState("");
  const [unmarkedOnly, setUnmarkedOnly] = useState(false);
  const [confirmUnmarkedOpen, setConfirmUnmarkedOpen] = useState(false);
  const [notifiedAbsentIds, setNotifiedAbsentIds] = useState<string[]>([]);
  const [saveBanner, setSaveBanner] = useState<{
    step: "phone" | "synced";
    text: string;
    progressText?: string;
  } | null>(null);

  // My Attendance state
  const [monthKey, setMonthKey] = useState<string>(() => getTodayDateStr().slice(0, 7));
  const [selectedCalDate, setSelectedCalDate] = useState<string>(() => getTodayDateStr());
  const [leaveModalOpen, setLeaveModalOpen] = useState(false);
  const [leaveType, setLeaveType] = useState("Casual Leave");
  const [leaveDateFrom, setLeaveDateFrom] = useState(() => getTodayDateStr());
  const [leaveReason, setLeaveReason] = useState("");

  useEffect(() => {
    setSubTab(initialSubTab);
  }, [initialSubTab]);

  useEffect(() => {
    if (initialOpenLeaveModal) {
      setSubTab("personal");
      setLeaveModalOpen(true);
      onConsumeLeaveSignal?.();
    }
  }, [initialOpenLeaveModal, onConsumeLeaveSignal]);

  const classRoster = useMemo(
    () =>
      activeStudents
        .filter((s) => s.class_id === selectedClassId)
        .sort((a, b) => (a.roll_no || "").localeCompare(b.roll_no || "", undefined, { numeric: true })),
    [activeStudents, selectedClassId]
  );

  const classRosterSignature = useMemo(
    () => classRoster.map((s) => s.id).join(","),
    [classRoster]
  );

  // Load saved records for selected class + date (leaving unsaved students UNMARKED by default)
  useEffect(() => {
    if (!selectedClassId) return;
    const details = getDailyAttendanceDetails(user.school_id, selectedClassId, selectedDate);
    const nextMap: Record<string, AttendanceStatus | undefined> = {};
    const nextRemarks: Record<string, string> = {};
    const nextReasons: Record<string, AbsentReason | undefined> = {};

    classRoster.forEach((st) => {
      const rec = details[st.id];
      if (!rec) return;
      nextMap[st.id] = rec.status;
      nextRemarks[st.id] = rec.remarks || "";
      if (rec.status === "LEAVE") {
        nextReasons[st.id] = "Leave";
      } else if (rec.status === "ABSENT") {
        const lower = (rec.remarks || "").toLowerCase();
        if (lower.includes("sick") || lower.includes("fever")) nextReasons[st.id] = "Sick";
        else if (lower.includes("leave")) nextReasons[st.id] = "Leave";
        else if (lower.includes("unknown")) nextReasons[st.id] = "Unknown";
      }
    });

    setAttendanceMap(nextMap);
    setRemarksMap(nextRemarks);
    setAbsentReasonMap(nextReasons);
    setExpandedRemarkIds({});
    setNotifiedAbsentIds([]);
    setSaveBanner(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedClassId, selectedDate, user.school_id, classRosterSignature]);

  const counts = useMemo(() => {
    let present = 0;
    let absent = 0;
    let late = 0;
    let leave = 0;
    let unmarked = 0;

    classRoster.forEach((st) => {
      const status = attendanceMap[st.id];
      if (!status) unmarked += 1;
      else if (status === "PRESENT") present += 1;
      else if (status === "ABSENT") absent += 1;
      else if (status === "LATE") late += 1;
      else if (status === "LEAVE") leave += 1;
    });

    return {
      present,
      absent: absent + leave,
      late,
      unmarked,
      total: classRoster.length,
    };
  }, [classRoster, attendanceMap]);

  const filteredRoster = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return classRoster.filter((st) => {
      if (unmarkedOnly && attendanceMap[st.id]) return false;
      if (!q) return true;
      return (
        st.name.toLowerCase().includes(q) ||
        (st.roll_no || "").toLowerCase().includes(q)
      );
    });
  }, [classRoster, searchQuery, unmarkedOnly, attendanceMap]);

  const handleSelectStatus = (studentId: string, status: "PRESENT" | "ABSENT" | "LATE") => {
    setAttendanceMap((prev) => ({ ...prev, [studentId]: status }));
    if (status !== "ABSENT") {
      setAbsentReasonMap((prev) => {
        const copy = { ...prev };
        delete copy[studentId];
        return copy;
      });
    }
  };

  const handleSelectAbsentReason = (studentId: string, reason: AbsentReason) => {
    setAbsentReasonMap((prev) => ({ ...prev, [studentId]: reason }));
    setAttendanceMap((prev) => ({
      ...prev,
      [studentId]: reason === "Leave" ? "LEAVE" : "ABSENT",
    }));
    setRemarksMap((prev) => ({
      ...prev,
      [studentId]:
        reason === "Sick"
          ? "Sick / Medical"
          : reason === "Leave"
          ? "Approved Leave"
          : "Unknown",
    }));
  };

  const handleMarkAllPresent = () => {
    const next: Record<string, AttendanceStatus> = {};
    classRoster.forEach((st) => {
      next[st.id] = "PRESENT";
    });
    setAttendanceMap(next);
    setAbsentReasonMap({});
  };

  const performSave = (defaultUnmarkedToPresent: boolean) => {
    if (!selectedClassId || classRoster.length === 0) return;

    const records = classRoster
      .map((st) => {
        const status = attendanceMap[st.id] || (defaultUnmarkedToPresent ? "PRESENT" : undefined);
        if (!status) return null;
        return {
          student_id: st.id,
          student_name: st.name,
          roll_no: st.roll_no,
          status,
          remarks: remarksMap[st.id] || undefined,
        };
      })
      .filter((r): r is NonNullable<typeof r> => r !== null);

    if (records.length === 0) return;

    const result = saveClassAttendance(
      user.school_id,
      selectedClassId,
      selectedDate,
      records,
      !isOnline,
      user.name
    );

    onAttendanceChanged();

    const activeClass = rollCallQueue.find((q) => q.cls.id === selectedClassId)?.cls;
    notify({
      title: "Class Attendance Saved",
      title_ur: "کلاس حاضری محفوظ ہو گئی",
      message: `${activeClass ? `${activeClass.name} (${activeClass.section})` : "Class"}: ${
        result.savedCount - result.absentCount
      } Present/Late, ${result.absentCount} Absent.`,
      message_ur: "کلاس حاضری کامیابی سے محفوظ ہو گئی۔",
      type: result.isOffline ? "WARNING" : "SUCCESS",
      category: "ATTENDANCE",
      target_role: "TEACHER",
      target_user_id: user.id,
      initialRead: true,
      showToast: false,
    });

    // Compute remaining pending classes AFTER this save
    const remainingPending = rollCallQueue.filter(
      (q) => q.cls.id !== selectedClassId && q.status !== "done"
    );
    const totalClasses = rollCallQueue.length;
    const doneAfterSave = Math.min(totalClasses, totalClasses - remainingPending.length);
    const progressText =
      totalClasses > 1
        ? isRtl
          ? `${totalClasses} میں سے ${doneAfterSave} کلاسز مکمل`
          : `Class ${doneAfterSave} of ${totalClasses} done`
        : undefined;

    if (result.isOffline) {
      const msg = isRtl
        ? `فون میں محفوظ ✓ (${result.savedCount}) • انٹرنیٹ آتے ہی سنک ہوگا`
        : `Saved on phone ✓ (${result.savedCount}) • Will sync when online`;
      setSaveBanner({ step: "phone", text: msg, progressText });
      onShowToast(isRtl ? "فون میں محفوظ ✓" : "Saved on phone ✓");
    } else {
      setSaveBanner({
        step: "phone",
        text: isRtl ? "فون میں محفوظ ✓" : "Saved on phone ✓",
        progressText,
      });
      onShowToast(isRtl ? "فون میں محفوظ ✓ • سنک ہو گیا ✓" : "Saved on phone ✓ → Synced ✓");
      setTimeout(() => {
        setSaveBanner((prev) =>
          prev
            ? {
                ...prev,
                step: "synced",
                text: isRtl ? "فون میں محفوظ ✓ • سنک ہو گیا ✓" : "Saved on phone ✓ • Synced ✓",
              }
            : null
        );
      }, 450);
    }

    // Auto-advance to the next pending class when marking today's roll-call
    if (selectedDate === getTodayDateStr() && remainingPending.length > 0) {
      const nextPendingClass = remainingPending[0].cls;
      setTimeout(() => {
        onSelectClass(nextPendingClass.id);
      }, 900);
    }
  };

  const handleSaveClick = () => {
    if (counts.unmarked > 0) {
      setConfirmUnmarkedOpen(true);
      return;
    }
    performSave(false);
  };

  const handleNotifyAbsentParent = (st: Student) => {
    const msg = isRtl
      ? `السلام علیکم، ${st.name} (رول #${st.roll_no}) آج (${selectedDate}) غیر حاضر ہیں۔ براہ کرم خیریت سے آگاہ کریں۔`
      : `Assalam-o-Alaikum, ${st.name} (Roll #${st.roll_no}) was marked absent on ${selectedDate} at ${schoolName}. Please confirm if everything is alright.`;
    sendTeacherMessage(user.school_id, st.id, st.name, msg, "TEACHER", user.id);
    setNotifiedAbsentIds((prev) => (prev.includes(st.id) ? prev : [...prev, st.id]));
    onAttendanceChanged();
    onShowToast(isRtl ? `${st.name} کے والدین کو پیغام بھیج دیا گیا` : `Parent of ${st.name} notified`);
  };

  // My Attendance calendar computations
  const staffHistory = useMemo(
    () => getStaffAttendanceHistory(user.school_id, user.id),
    [user.school_id, user.id]
  );

  const monthSummary = useMemo(
    () => getTeacherMonthSummary(user.school_id, user.id, monthKey),
    [user.school_id, user.id, monthKey]
  );

  const historyByDate = useMemo(() => {
    const map = new Map<string, StaffAttendanceRecord>();
    staffHistory.forEach((r) => {
      map.set(r.date, r);
    });
    return map;
  }, [staffHistory]);

  const calendarDays = useMemo(() => {
    const [yr, mo] = monthKey.split("-").map(Number);
    if (!yr || !mo) return [];
    const firstDay = new Date(yr, mo - 1, 1);
    const daysInMonth = new Date(yr, mo, 0).getDate();
    // Monday-first offset: Mon=0 .. Sun=6
    const startOffset = (firstDay.getDay() + 6) % 7;

    const cells: { dayNum: number | null; dateStr?: string; rec?: StaffAttendanceRecord }[] = [];
    for (let i = 0; i < startOffset; i++) {
      cells.push({ dayNum: null });
    }
    for (let d = 1; d <= daysInMonth; d++) {
      const dateStr = `${yr}-${String(mo).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
      cells.push({ dayNum: d, dateStr, rec: historyByDate.get(dateStr) });
    }
    return cells;
  }, [monthKey, historyByDate]);

  const shiftMonth = (delta: number) => {
    const [yr, mo] = monthKey.split("-").map(Number);
    const next = new Date(yr, mo - 1 + delta, 1);
    setMonthKey(`${next.getFullYear()}-${String(next.getMonth() + 1).padStart(2, "0")}`);
  };

  const monthTitle = useMemo(() => {
    const [yr, mo] = monthKey.split("-").map(Number);
    const d = new Date(yr, mo - 1, 1);
    return d.toLocaleDateString(isRtl ? "ur-PK" : "en-US", {
      month: "long",
      year: "numeric",
    });
  }, [monthKey, isRtl]);

  const selectedDayRecord = historyByDate.get(selectedCalDate);

  return (
    <div className="space-y-4 sm:space-y-5 pb-24">
      {/* Header + Sub-Tab Switcher */}
      <Reveal index={0}>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <Eyebrow className="mb-1">
              {isRtl ? "حاضری اور رجسٹر" : "ATTENDANCE REGISTER"}
            </Eyebrow>
            <h1 className="text-2xl font-extrabold text-[#052E2B]">
              {isRtl ? "حاضری مینجمنٹ" : "Attendance"}
            </h1>
          </div>

          <SlidingTabs
            layoutId="teacherAttendanceSubTabs"
            value={subTab}
            onChange={setSubTab}
            options={[
              { value: "class", label: isRtl ? "کلاس رول کال" : "Class Roll-Call" },
              { value: "personal", label: isRtl ? "میری حاضری" : "My Attendance" },
            ]}
          />
        </div>
      </Reveal>

      {subTab === "class" ? (
        <>
          {/* Class Queue Selector (Pending first, shows all assigned classes) */}
          <Reveal index={1}>
            <SectionCard padding="p-4 sm:p-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-3">
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-[#059669]">
                    {isRtl ? "تفویض کردہ کلاسز (باقی پہلے)" : "CLASS QUEUE (PENDING FIRST)"}
                  </p>
                  <p className="text-xs text-[#5B6B66]">
                    {isRtl
                      ? "کسی بھی کلاس پر ٹیپ کر کے حاضری لگائیں"
                      : "Tap any class to open its roll-call"}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <label htmlFor="att-date-input" className="text-xs font-semibold text-[#5B6B66]">
                    {isRtl ? "تاریخ:" : "Date:"}
                  </label>
                  <input
                    id="att-date-input"
                    type="date"
                    value={selectedDate}
                    max={getTodayDateStr()}
                    onChange={(e) => setSelectedDate(e.target.value)}
                    className="px-3 py-2 min-h-[44px] rounded-full bg-[#F6FAF8] border border-emerald-200 text-xs font-semibold text-[#052E2B] focus:outline-none focus:border-[#059669]"
                  />
                </div>
              </div>

              {rollCallQueue.length === 0 ? (
                <EmptyState
                  icon={<CalendarCheck className="w-6 h-6" />}
                  title={isRtl ? "کوئی کلاس نہیں ملی" : "No classes assigned"}
                  description={
                    isRtl
                      ? "جب اسکول ایڈمن آپ کو کلاس تفویض کریں گے تو یہاں ظاہر ہوگی۔"
                      : "Assigned classes will appear here once configured by the principal."
                  }
                />
              ) : (
                <div className="flex items-center gap-2 overflow-x-auto scrollbar-none pb-1">
                  {rollCallQueue.map((item) => {
                    const isActive = item.cls.id === selectedClassId;
                    return (
                      <button
                        key={item.cls.id}
                        type="button"
                        onClick={() => onSelectClass(item.cls.id)}
                        className={`flex-shrink-0 px-4 py-2.5 min-h-[48px] rounded-2xl border text-start transition-colors cursor-pointer flex items-center gap-2.5 ${
                          isActive
                            ? "bg-[#059669] border-[#059669] text-white shadow-sm"
                            : "bg-[#F6FAF8] border-emerald-100 hover:border-emerald-300 text-[#052E2B]"
                        }`}
                      >
                        <div>
                          <p className="text-xs font-bold whitespace-nowrap">
                            {item.cls.name} ({item.cls.section})
                          </p>
                          <p
                            className={`text-[11px] tabular-nums ${
                              isActive ? "text-emerald-100" : "text-[#5B6B66]"
                            }`}
                          >
                            {item.status === "done"
                              ? isRtl
                                ? `مکمل • ${item.pct}%`
                                : `Done • ${item.pct}%`
                              : item.status === "partial"
                              ? isRtl
                                ? `${item.markedCount}/${item.totalStudents} درج`
                                : `${item.markedCount}/${item.totalStudents} marked`
                              : isRtl
                              ? `${item.totalStudents} طلبہ • باقی`
                              : `${item.totalStudents} students • Pending`}
                          </p>
                        </div>
                        {item.status === "done" ? (
                          <CheckCircle2
                            className={`w-4 h-4 flex-shrink-0 ${
                              isActive ? "text-white" : "text-[#059669]"
                            }`}
                          />
                        ) : (
                          <span
                            className={`w-2.5 h-2.5 rounded-full flex-shrink-0 ${
                              isActive ? "bg-amber-300" : "bg-amber-500"
                            }`}
                          />
                        )}
                      </button>
                    );
                  })}
                </div>
              )}
            </SectionCard>
          </Reveal>

          {/* Save Status Banner */}
          {saveBanner && (
            <div
              className={`p-3.5 rounded-2xl border flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-sm font-semibold ${
                !isOnline
                  ? "bg-amber-50 border-amber-200 text-amber-950"
                  : "bg-[#ECFDF5] border-emerald-200 text-[#052E2B]"
              }`}
            >
              <div className="flex items-center gap-2">
                {!isOnline ? (
                  <WifiOff className="w-4 h-4 text-amber-700 flex-shrink-0" />
                ) : (
                  <SuccessCheck show={true} />
                )}
                <span>{saveBanner.text}</span>
              </div>
              {saveBanner.progressText && (
                <span className="px-3 py-1 rounded-full bg-white/80 border border-emerald-200 text-xs font-bold text-[#059669]">
                  {saveBanner.progressText}
                </span>
              )}
            </div>
          )}

          {/* Action Toolbar: Mark All Present + Search + Unmarked Only */}
          {classRoster.length > 0 && (
            <Reveal index={2}>
              <div className="flex flex-col sm:flex-row sm:items-center gap-2.5">
                <button
                  type="button"
                  onClick={handleMarkAllPresent}
                  className="px-5 py-2.5 min-h-[48px] rounded-full bg-[#059669] hover:bg-[#047857] text-white text-sm font-bold inline-flex items-center justify-center gap-2 shadow-sm transition-colors cursor-pointer flex-shrink-0"
                >
                  <Check className="w-4 h-4" />
                  <span>{isRtl ? "سب کو حاضر لگائیں" : "Mark All Present"}</span>
                </button>

                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-[#5B6B66] absolute start-4 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder={
                      isRtl ? "طالب علم کا نام یا رول نمبر…" : "Search student name or roll #…"
                    }
                    className="w-full ps-11 pe-4 py-2.5 min-h-[48px] rounded-full bg-white border border-emerald-100 focus:border-[#059669] focus:outline-none text-sm text-[#052E2B]"
                  />
                </div>

                <button
                  type="button"
                  onClick={() => setUnmarkedOnly((prev) => !prev)}
                  className={`px-4 py-2.5 min-h-[48px] rounded-full border text-xs font-bold transition-colors cursor-pointer flex-shrink-0 ${
                    unmarkedOnly
                      ? "bg-amber-100 border-amber-300 text-amber-950"
                      : "bg-white border-emerald-100 text-[#052E2B] hover:bg-[#ECFDF5]"
                  }`}
                >
                  {isRtl
                    ? `صرف غیر درج (${counts.unmarked})`
                    : `Unmarked only (${counts.unmarked})`}
                </button>
              </div>
            </Reveal>
          )}

          {/* Mobile-First Student Roll-Call Cards (No Horizontal Scroll) */}
          {classRoster.length === 0 ? (
            <EmptyState
              icon={<CalendarCheck className="w-6 h-6" />}
              title={isRtl ? "اس کلاس میں کوئی طالب علم نہیں" : "No students in this class"}
              description={
                isRtl
                  ? "منتخب کردہ کلاس میں فعال طلبہ موجود نہیں ہیں۔"
                  : "There are currently no active enrolled students in this class."
              }
            />
          ) : filteredRoster.length === 0 ? (
            <EmptyState
              icon={<CheckCircle2 className="w-6 h-6" />}
              title={
                unmarkedOnly
                  ? isRtl
                    ? "تمام طلبہ کی حاضری لگ چکی ہے!"
                    : "All students marked!"
                  : isRtl
                  ? "کوئی طالب علم نہیں ملا"
                  : "No matching students"
              }
              description={
                unmarkedOnly
                  ? isRtl
                    ? "اس کلاس میں کوئی طالب علم باقی نہیں۔ نیچے محفوظ بٹن دبائیں۔"
                    : "Zero unmarked students left in this class."
                  : isRtl
                  ? "تلاش کا لفظ تبدیل کر کے دوبارہ کوشش کریں۔"
                  : "Try clearing your search filter."
              }
              actionLabel={
                unmarkedOnly
                  ? isRtl
                    ? "سب طلبہ دکھائیں"
                    : "Show all students"
                  : undefined
              }
              onAction={unmarkedOnly ? () => setUnmarkedOnly(false) : undefined}
            />
          ) : (
            <div className="space-y-3">
              {filteredRoster.map((st) => {
                const status = attendanceMap[st.id];
                const isAbsentGroup = status === "ABSENT" || status === "LEAVE";
                const reason = absentReasonMap[st.id];
                const leaveNote = studentLeaveMap[st.id];
                const remarkOpen = Boolean(expandedRemarkIds[st.id]);
                const isNotified = notifiedAbsentIds.includes(st.id);

                return (
                  <SectionCard key={st.id} padding="p-4">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      {/* Student Name & Roll */}
                      <div className="flex items-start justify-between gap-2 min-w-0">
                        <button
                          type="button"
                          onClick={() => onOpenStudentProfile(st)}
                          className="text-start min-w-0 cursor-pointer group"
                        >
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="px-2.5 py-0.5 rounded-full bg-[#ECFDF5] border border-emerald-200 text-[#059669] text-xs font-bold tabular-nums">
                              #{st.roll_no}
                            </span>
                            <span className="text-base font-bold text-[#052E2B] group-hover:text-[#059669] transition-colors truncate">
                              {st.name}
                            </span>
                            {!status && (
                              <span className="px-2 py-0.5 rounded-full bg-amber-50 border border-amber-200 text-amber-800 text-[11px] font-semibold">
                                {isRtl ? "باقی" : "Unmarked"}
                              </span>
                            )}
                          </div>
                          {leaveNote && (
                            <p className="text-xs text-amber-800 mt-1 break-words">
                              {isRtl
                                ? `رخصت نوٹ (${leaveNote.date}): ${leaveNote.noteText}`
                                : `Parent Leave Note (${leaveNote.date}): ${leaveNote.noteText}`}
                            </p>
                          )}
                        </button>

                        <button
                          type="button"
                          onClick={() =>
                            setExpandedRemarkIds((prev) => ({
                              ...prev,
                              [st.id]: !prev[st.id],
                            }))
                          }
                          aria-label={isRtl ? "ریمارکس شامل کریں" : "Add remark"}
                          className={`sm:hidden w-11 h-11 rounded-full flex items-center justify-center border flex-shrink-0 cursor-pointer ${
                            remarkOpen || remarksMap[st.id]
                              ? "bg-[#ECFDF5] border-emerald-300 text-[#059669]"
                              : "bg-[#F6FAF8] border-emerald-100 text-[#5B6B66]"
                          }`}
                        >
                          <MessageSquare className="w-4 h-4" />
                        </button>
                      </div>

                      {/* BIG P / A / L Segmented Control (>=48px) + Remark Icon */}
                      <div className="flex items-center gap-2">
                        <div
                          className="grid grid-cols-3 gap-1.5 flex-1 sm:w-[240px] p-1 rounded-2xl bg-[#F6FAF8] border border-emerald-100"
                          role="group"
                          aria-label={`Attendance for ${st.name}`}
                        >
                          <button
                            type="button"
                            onClick={() => handleSelectStatus(st.id, "PRESENT")}
                            className={`min-h-[48px] rounded-xl text-sm font-extrabold transition-colors cursor-pointer ${
                              status === "PRESENT"
                                ? "bg-[#059669] text-white shadow-sm"
                                : "text-[#052E2B] hover:bg-white"
                            }`}
                          >
                            {isRtl ? "ح" : "P"}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleSelectStatus(st.id, "ABSENT")}
                            className={`min-h-[48px] rounded-xl text-sm font-extrabold transition-colors cursor-pointer ${
                              isAbsentGroup
                                ? "bg-rose-600 text-white shadow-sm"
                                : "text-[#052E2B] hover:bg-white"
                            }`}
                          >
                            {isRtl ? "غ" : "A"}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleSelectStatus(st.id, "LATE")}
                            className={`min-h-[48px] rounded-xl text-sm font-extrabold transition-colors cursor-pointer ${
                              status === "LATE"
                                ? "bg-amber-500 text-white shadow-sm"
                                : "text-[#052E2B] hover:bg-white"
                            }`}
                          >
                            {isRtl ? "ت" : "L"}
                          </button>
                        </div>

                        <button
                          type="button"
                          onClick={() =>
                            setExpandedRemarkIds((prev) => ({
                              ...prev,
                              [st.id]: !prev[st.id],
                            }))
                          }
                          title={isRtl ? "ریمارکس" : "Add remark"}
                          aria-label={isRtl ? "ریمارکس شامل کریں" : "Add remark"}
                          className={`hidden sm:flex w-12 h-12 rounded-2xl items-center justify-center border flex-shrink-0 cursor-pointer transition-colors ${
                            remarkOpen || remarksMap[st.id]
                              ? "bg-[#ECFDF5] border-emerald-300 text-[#059669]"
                              : "bg-[#F6FAF8] border-emerald-100 text-[#5B6B66] hover:text-[#052E2B]"
                          }`}
                        >
                          <MessageSquare className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    {/* Absent Reason Chips (Sick / Leave / Unknown) — Appear when A is tapped */}
                    {isAbsentGroup && (
                      <div className="mt-3 pt-3 border-t border-emerald-100 flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-xs font-semibold text-[#5B6B66] me-1">
                            {isRtl ? "وجہ:" : "Reason:"}
                          </span>
                          {(["Sick", "Leave", "Unknown"] as AbsentReason[]).map((chip) => {
                            const selected = reason === chip;
                            const label =
                              chip === "Sick"
                                ? isRtl
                                  ? "بیماری"
                                  : "Sick"
                                : chip === "Leave"
                                ? isRtl
                                  ? "رخصت"
                                  : "Leave"
                                : isRtl
                                ? "نامعلوم"
                                : "Unknown";
                            return (
                              <button
                                key={chip}
                                type="button"
                                onClick={() => handleSelectAbsentReason(st.id, chip)}
                                className={`px-3.5 py-2 min-h-[44px] rounded-full text-xs font-bold border transition-colors cursor-pointer ${
                                  selected
                                    ? "bg-rose-600 border-rose-600 text-white"
                                    : "bg-white border-emerald-200 text-[#052E2B] hover:bg-rose-50"
                                }`}
                              >
                                {label}
                              </button>
                            );
                          })}
                        </div>

                        <button
                          type="button"
                          onClick={() => handleNotifyAbsentParent(st)}
                          disabled={isNotified}
                          className={`px-3.5 py-2 min-h-[44px] rounded-full text-xs font-bold inline-flex items-center gap-1.5 border transition-colors cursor-pointer ${
                            isNotified
                              ? "bg-[#ECFDF5] border-emerald-200 text-[#059669]"
                              : "bg-amber-50 border-amber-200 text-amber-900 hover:bg-amber-100"
                          }`}
                        >
                          <Send className="w-3.5 h-3.5" />
                          <span>
                            {isNotified
                              ? isRtl
                                ? "اطلاع بھیجی گئی ✓"
                                : "Parent Notified ✓"
                              : isRtl
                              ? "والدین کو بتائیں"
                              : "Notify Parent"}
                          </span>
                        </button>
                      </div>
                    )}

                    {/* Expandable Remark Input */}
                    {remarkOpen && (
                      <div className="mt-3 pt-3 border-t border-emerald-100">
                        <input
                          type="text"
                          value={remarksMap[st.id] || ""}
                          onChange={(e) =>
                            setRemarksMap((prev) => ({
                              ...prev,
                              [st.id]: e.target.value,
                            }))
                          }
                          placeholder={
                            isRtl ? "اختیاری نوٹ یا وجہ لکھیں…" : "Optional remark or note…"
                          }
                          className="w-full px-4 py-2.5 min-h-[44px] rounded-2xl bg-[#F6FAF8] border border-emerald-200 focus:border-[#059669] focus:outline-none text-sm text-[#052E2B]"
                        />
                      </div>
                    )}
                  </SectionCard>
                );
              })}
            </div>
          )}

          {/* Single Sticky Bottom Save Bar */}
          {classRoster.length > 0 && (
            <div className="sticky bottom-20 md:bottom-4 z-20">
              <div className="rounded-3xl bg-[#052E2B] text-white p-3.5 sm:px-5 shadow-xl border border-emerald-800/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="text-xs sm:text-sm font-semibold text-emerald-100 tabular-nums flex flex-wrap items-center gap-x-2">
                  <span>
                    {isRtl
                      ? `حاضر ${counts.present} • غیر حاضر ${counts.absent} • تاخیر ${counts.late}`
                      : `Present ${counts.present} • Absent ${counts.absent}${
                          counts.late > 0 ? ` • Late ${counts.late}` : ""
                        }`}
                  </span>
                  <span>•</span>
                  <span
                    className={
                      counts.unmarked > 0 ? "text-amber-300 font-bold" : "text-[#10B981] font-bold"
                    }
                  >
                    {isRtl ? `باقی ${counts.unmarked}` : `Unmarked ${counts.unmarked}`}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={handleSaveClick}
                  className="w-full sm:w-auto px-6 py-3 min-h-[48px] rounded-full bg-[#10B981] hover:bg-emerald-400 text-[#052E2B] text-sm font-extrabold transition-colors cursor-pointer flex items-center justify-center gap-2 flex-shrink-0"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>{isRtl ? "حاضری محفوظ کریں" : "Save Attendance"}</span>
                </button>
              </div>
            </div>
          )}

          {/* Unmarked Confirmation Dialog */}
          <ConfirmDialog
            open={confirmUnmarkedOpen}
            title={
              isRtl
                ? `${counts.unmarked} طلبہ ابھی غیر درج ہیں`
                : `${counts.unmarked} unmarked student${counts.unmarked > 1 ? "s" : ""}`
            }
            message={
              isRtl
                ? `اس کلاس میں ${counts.unmarked} طلبہ کی حاضری ابھی منتخب نہیں کی گئی۔ کیا باقی طلبہ کو حاضر (Present) کر کے محفوظ کریں یا واپس جا کر چیک کریں؟`
                : `${counts.unmarked} student(s) have not been marked yet. Mark remaining students Present and save, or cancel to review them?`
            }
            confirmLabel={
              isRtl ? "باقی کو حاضر کر کے محفوظ کریں" : "Mark Remaining Present & Save"
            }
            cancelLabel={isRtl ? "واپس جا کر دیکھیں" : "Go Back & Review"}
            onConfirm={() => {
              setConfirmUnmarkedOpen(false);
              performSave(true);
            }}
            onCancel={() => setConfirmUnmarkedOpen(false)}
          />
        </>
      ) : (
        /* MY ATTENDANCE SUB-TAB */
        <div className="space-y-4 sm:space-y-5">
          {/* Summary Strip + Apply Leave Button */}
          <Reveal index={1}>
            <SectionCard>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1.5">
                  <Eyebrow>{isRtl ? "ماہانہ خلاصہ" : "MONTHLY SUMMARY"}</Eyebrow>
                  <div className="flex flex-wrap items-baseline gap-3">
                    <span className="text-3xl font-extrabold text-[#052E2B] tabular-nums">
                      {monthSummary.attendancePct}%
                    </span>
                    <div className="flex flex-wrap items-center gap-2 text-xs font-bold">
                      <span className="px-2.5 py-1 rounded-full bg-[#ECFDF5] text-[#059669] tabular-nums">
                        {monthSummary.present} {isRtl ? "حاضر" : "Present"}
                      </span>
                      <span className="px-2.5 py-1 rounded-full bg-amber-50 border border-amber-200 text-amber-800 tabular-nums">
                        {monthSummary.late} {isRtl ? "تاخیر" : "Late"}
                      </span>
                      <span className="px-2.5 py-1 rounded-full bg-rose-50 border border-rose-200 text-rose-700 tabular-nums">
                        {monthSummary.absent} {isRtl ? "غیر حاضر" : "Absent"}
                      </span>
                      <span className="px-2.5 py-1 rounded-full bg-[#F6FAF8] border border-emerald-200 text-[#052E2B] tabular-nums">
                        {monthSummary.onLeave} {isRtl ? "رخصت" : "Leave"}
                      </span>
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setLeaveModalOpen(true)}
                  className="px-5 py-2.5 min-h-[48px] rounded-full bg-[#059669] hover:bg-[#047857] text-white text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  <AlertTriangle className="w-4 h-4" />
                  <span>{isRtl ? "رخصت کی درخواست" : "Apply Leave"}</span>
                </button>
              </div>
            </SectionCard>
          </Reveal>

          {/* Month Calendar Grid */}
          <Reveal index={2}>
            <SectionCard>
              <div className="flex items-center justify-between gap-2 mb-4">
                <button
                  type="button"
                  onClick={() => shiftMonth(-1)}
                  aria-label="Previous month"
                  className="w-11 h-11 rounded-full bg-[#F6FAF8] hover:bg-[#ECFDF5] border border-emerald-100 flex items-center justify-center text-[#052E2B] cursor-pointer"
                >
                  <ChevronLeft className="w-5 h-5 rtl:rotate-180" />
                </button>
                <h2 className="text-base sm:text-lg font-extrabold text-[#052E2B]">
                  {monthTitle}
                </h2>
                <button
                  type="button"
                  onClick={() => shiftMonth(1)}
                  aria-label="Next month"
                  className="w-11 h-11 rounded-full bg-[#F6FAF8] hover:bg-[#ECFDF5] border border-emerald-100 flex items-center justify-center text-[#052E2B] cursor-pointer"
                >
                  <ChevronRight className="w-5 h-5 rtl:rotate-180" />
                </button>
              </div>

              <div className="grid grid-cols-7 gap-1.5 text-center text-xs font-bold text-[#5B6B66] mb-2">
                {(isRtl
                  ? ["پیر", "منگل", "بدھ", "جمعرات", "جمعہ", "ہفتہ", "اتوار"]
                  : ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]
                ).map((lbl) => (
                  <div key={lbl} className="py-1">
                    {lbl}
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-7 gap-1.5">
                {calendarDays.map((cell, idx) => {
                  if (!cell.dayNum || !cell.dateStr) {
                    return <div key={`empty-${idx}`} className="h-12 rounded-2xl" />;
                  }
                  const isSelected = cell.dateStr === selectedCalDate;
                  const status = cell.rec?.status;
                  const toneClass =
                    status === "PRESENT"
                      ? "bg-[#ECFDF5] border-emerald-300 text-[#052E2B]"
                      : status === "LATE"
                      ? "bg-amber-50 border-amber-300 text-amber-950"
                      : status === "ABSENT"
                      ? "bg-rose-50 border-rose-300 text-rose-900"
                      : status === "ON_LEAVE"
                      ? "bg-emerald-50 border-emerald-200 text-[#059669]"
                      : "bg-[#F6FAF8] border-emerald-100/70 text-[#5B6B66]";

                  return (
                    <button
                      key={cell.dateStr}
                      type="button"
                      onClick={() => setSelectedCalDate(cell.dateStr!)}
                      className={`h-12 rounded-2xl border flex flex-col items-center justify-center text-xs font-bold tabular-nums transition-all cursor-pointer ${toneClass} ${
                        isSelected ? "ring-2 ring-[#059669] ring-offset-1" : ""
                      }`}
                    >
                      <span>{cell.dayNum}</span>
                      {status && (
                        <span
                          className={`w-1.5 h-1.5 rounded-full mt-0.5 ${
                            status === "PRESENT"
                              ? "bg-[#059669]"
                              : status === "LATE"
                              ? "bg-amber-500"
                              : status === "ABSENT"
                              ? "bg-rose-500"
                              : "bg-emerald-400"
                          }`}
                        />
                      )}
                    </button>
                  );
                })}
              </div>

              {/* Selected Day Check-In / Out Detail Card */}
              <div className="mt-4 pt-4 border-t border-emerald-100">
                <div className="p-4 rounded-2xl bg-[#F6FAF8] border border-emerald-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-[#059669]">
                      {selectedCalDate}
                    </p>
                    {selectedDayRecord ? (
                      <p className="text-sm font-bold text-[#052E2B] mt-0.5">
                        {selectedDayRecord.status === "PRESENT"
                          ? isRtl
                            ? "حاضر"
                            : "Present"
                          : selectedDayRecord.status === "LATE"
                          ? isRtl
                            ? "تاخیر سے آمد"
                            : "Late"
                          : selectedDayRecord.status === "ABSENT"
                          ? isRtl
                            ? "غیر حاضر"
                            : "Absent"
                          : isRtl
                          ? "منظور شدہ رخصت"
                          : "On Leave"}{" "}
                        •{" "}
                        <span dir="ltr">
                          {selectedDayRecord.check_in_time || "—"} →{" "}
                          {selectedDayRecord.check_out_time || "—"}
                        </span>
                      </p>
                    ) : (
                      <p className="text-sm text-[#5B6B66] mt-0.5">
                        {isRtl
                          ? "اس دن کا حاضری ریکارڈ موجود نہیں۔"
                          : "No check-in record logged for this date."}
                      </p>
                    )}
                  </div>

                  {selectedDayRecord && (
                    <span className="px-3 py-1 rounded-full bg-white border border-emerald-200 text-xs font-semibold text-[#052E2B] flex items-center gap-1.5 self-start sm:self-auto">
                      <Clock className="w-3.5 h-3.5 text-[#059669]" />
                      <span>
                        {calculateStaffDuration(
                          selectedDayRecord.check_in_time,
                          selectedDayRecord.check_out_time
                        )}
                      </span>
                    </span>
                  )}
                </div>
              </div>
            </SectionCard>
          </Reveal>

          {/* Leave Status Notice Card */}
          <Reveal index={3}>
            <SectionCard>
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-2xl bg-[#ECFDF5] border border-emerald-200 text-[#059669] flex items-center justify-center flex-shrink-0">
                  <Info className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-[#052E2B]">
                    {isRtl ? "رخصت کی درخواستوں کی صورتحال" : "Leave Applications"}
                  </h3>
                  <p className="text-xs text-[#5B6B66] mt-1 leading-relaxed">
                    {isRtl
                      ? "آن لائن رخصت جمع کرانے کا نظام جلد آرہا ہے۔ فی الحال رخصت کے لیے پرنسپل آفس سے براہ راست رابطہ کریں۔"
                      : "Online staff leave submissions are coming soon. Recorded approved leave days synced by your principal appear automatically on the calendar above."}
                  </p>
                </div>
              </div>
            </SectionCard>
          </Reveal>
        </div>
      )}

      {/* Apply Leave Modal — Honest Backend-Gap State (Never Fakes Submission) */}
      <ModalShell
        open={leaveModalOpen}
        onClose={() => setLeaveModalOpen(false)}
        eyebrow={isRtl ? "جلد دستیاب" : "COMING SOON"}
        title={isRtl ? "رخصت کی درخواست" : "Apply for Staff Leave"}
        maxWidth="max-w-md"
      >
        <div className="space-y-4">
          <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-amber-950 text-xs leading-relaxed">
            <p className="font-bold mb-1">
              {isRtl
                ? "آن لائن رخصت جمع کرانا ابھی فعال نہیں ہے"
                : "Online Leave Submission Coming Soon"}
            </p>
            <p>
              {isRtl
                ? "رخصت کی درخواست کا سرور ابھی منسلک نہیں ہے — یہاں سے کوئی درخواست محفوظ یا جمع نہیں ہوگی۔ براہ کرم منظوری کے لیے پرنسپل آفس سے رابطہ کریں۔"
                : "Nothing is submitted or saved from this form yet because staff leave workflow backend sync is coming soon. Please submit leave requests directly to the Principal's office."}
            </p>
          </div>

          <div className="space-y-3 opacity-75">
            <div>
              <label className="block text-xs font-bold text-[#052E2B] mb-1">
                {isRtl ? "رخصت کی قسم" : "Leave Type"}
              </label>
              <select
                value={leaveType}
                onChange={(e) => setLeaveType(e.target.value)}
                disabled
                className="w-full px-4 py-2.5 min-h-[48px] rounded-2xl bg-[#F6FAF8] border border-emerald-200 text-sm text-[#052E2B]"
              >
                <option value="Casual Leave">{isRtl ? "اتفاقیہ رخصت" : "Casual Leave"}</option>
                <option value="Medical Leave">{isRtl ? "طبی رخصت" : "Medical Leave"}</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-[#052E2B] mb-1">
                {isRtl ? "تاریخ" : "Leave Date"}
              </label>
              <input
                type="date"
                value={leaveDateFrom}
                onChange={(e) => setLeaveDateFrom(e.target.value)}
                disabled
                className="w-full px-4 py-2.5 min-h-[48px] rounded-2xl bg-[#F6FAF8] border border-emerald-200 text-sm text-[#052E2B]"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#052E2B] mb-1">
                {isRtl ? "وجہ" : "Reason"}
              </label>
              <textarea
                rows={2}
                value={leaveReason}
                onChange={(e) => setLeaveReason(e.target.value)}
                disabled
                placeholder={isRtl ? "جلد فعال ہوگا…" : "Preview only — coming soon"}
                className="w-full px-4 py-2.5 rounded-2xl bg-[#F6FAF8] border border-emerald-200 text-sm text-[#052E2B]"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={() => setLeaveModalOpen(false)}
              className="px-5 py-2.5 min-h-[48px] rounded-full border border-emerald-200 bg-white hover:bg-[#ECFDF5] text-sm font-bold text-[#052E2B] cursor-pointer"
            >
              {isRtl ? "بند کریں" : "Close"}
            </button>
          </div>
        </div>
      </ModalShell>
    </div>
  );
}
