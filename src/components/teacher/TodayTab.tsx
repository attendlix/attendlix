"use client";

import React, { useMemo, useState } from "react";
import {
  LogIn,
  LogOut,
  CheckCircle2,
  Clock,
  ArrowRight,
  ChevronDown,
  ChevronRight,
  Megaphone,
  MessageSquare,
  BookOpen,
  Plus,
  Award,
  CalendarDays,
  CalendarCheck,
  BarChart3,
  AlertTriangle,
  Wifi,
  WifiOff,
} from "lucide-react";
import {
  Announcement,
  Homework,
  SchoolClass,
  SchoolPeriod,
  SchoolSubject,
  StaffAttendanceRecord,
  Student,
  TimetableSlot,
  User,
} from "@/lib/types";
import {
  calculateStaffDuration,
  formatTime12h,
  getDailyAttendance,
  getPastDateStr,
  getSchoolAttendanceRecords,
  getTodayDateStr,
} from "@/lib/store";
import { useLanguage } from "@/context/LanguageContext";
import { CountUp, Eyebrow, Reveal, SectionCard } from "@/components/principal/ui";
import {
  ClassRollCallItem,
  PendingExamEntry,
  TeacherTabKey,
  UnreadChatThread,
  classifyHomeworkBucket,
  formatDisplayDate,
  formatTeacherGreeting,
  getDayLabel,
  getSlotTiming,
  getTeacherMonthSummary,
  getTeacherPeriodState,
  getTomorrowDateStr,
} from "@/lib/teacherData";

interface TodayTabProps {
  user: User;
  schoolId: string;
  classesList: SchoolClass[];
  assignedClasses: SchoolClass[];
  activeStudents: Student[];
  rollCallQueue: ClassRollCallItem[];
  pendingMarksQueue: PendingExamEntry[];
  unreadChatThreads: UnreadChatThread[];
  unreadAnnouncements: Announcement[];
  allAnnouncements: Announcement[];
  overdueHomework: Homework[];
  dueSoonHomework: Homework[];
  teacherSchedule: TimetableSlot[];
  schoolPeriods: SchoolPeriod[];
  schoolSubjects: SchoolSubject[];
  todayStaffRecord: StaffAttendanceRecord | null;
  teacherStaffHistory: StaffAttendanceRecord[];
  isOnline: boolean;
  offlineRecordCount: number;
  onCheckIn: () => void;
  onCheckOut: () => void;
  onOpenRollCall: (classId: string) => void;
  onOpenSchedule: () => void;
  onOpenHomework: (openForm?: boolean) => void;
  onOpenExamEntry: (entry: PendingExamEntry) => void;
  onOpenChatThread: (studentId: string, classId: string) => void;
  onOpenAnnouncements: () => void;
  onOpenMyAttendance: (openLeaveInfo?: boolean) => void;
  onNavigateTab: (tab: TeacherTabKey) => void;
}

export default function TodayTab({
  user,
  schoolId,
  assignedClasses,
  activeStudents,
  rollCallQueue,
  pendingMarksQueue,
  unreadChatThreads,
  unreadAnnouncements,
  allAnnouncements,
  overdueHomework,
  dueSoonHomework,
  teacherSchedule,
  schoolPeriods,
  todayStaffRecord,
  isOnline,
  offlineRecordCount,
  onCheckIn,
  onCheckOut,
  onOpenRollCall,
  onOpenSchedule,
  onOpenHomework,
  onOpenExamEntry,
  onOpenChatThread,
  onOpenAnnouncements,
  onOpenMyAttendance,
}: TodayTabProps) {
  const { isRtl } = useLanguage();
  const [showCompletedClasses, setShowCompletedClasses] = useState(false);
  const [showAnalytics, setShowAnalytics] = useState(false);

  const todayStr = getTodayDateStr();
  const tomorrowStr = getTomorrowDateStr();
  const currentMonthStr = todayStr.slice(0, 7);

  const periodState = useMemo(
    () => getTeacherPeriodState(teacherSchedule, schoolPeriods),
    [teacherSchedule, schoolPeriods]
  );

  const pendingRollCalls = useMemo(
    () => rollCallQueue.filter((r) => r.status !== "done"),
    [rollCallQueue]
  );
  const completedRollCalls = useMemo(
    () => rollCallQueue.filter((r) => r.status === "done"),
    [rollCallQueue]
  );

  // Separated, typed "Needs Attention" items (max 3 total): urgent/unread announcements + unread parent chats
  const attentionItems = useMemo(() => {
    type AttentionItem =
      | {
          id: string;
          kind: "URGENT_NOTICE";
          title: string;
          subtitle: string;
          badge: string;
          createdAt: string;
          onClick: () => void;
        }
      | {
          id: string;
          kind: "UNREAD_CHAT";
          title: string;
          subtitle: string;
          badge: string;
          createdAt: string;
          onClick: () => void;
        };

    const items: AttentionItem[] = [];

    // 1. Prioritize urgent or unread announcements
    const urgentOrUnreadAnns = [
      ...allAnnouncements.filter((a) => a.priority === "URGENT"),
      ...unreadAnnouncements.filter((a) => a.priority !== "URGENT"),
    ];
    const seenAnn = new Set<string>();
    urgentOrUnreadAnns.forEach((ann) => {
      if (seenAnn.has(ann.id)) return;
      seenAnn.add(ann.id);
      items.push({
        id: `att-ann-${ann.id}`,
        kind: "URGENT_NOTICE",
        title: ann.title,
        subtitle: ann.content,
        badge:
          ann.priority === "URGENT"
            ? isRtl
              ? "فوری"
              : "Urgent"
            : isRtl
            ? "نیا اعلان"
            : "Unread Notice",
        createdAt: ann.created_at,
        onClick: onOpenAnnouncements,
      });
    });

    // 2. Unread parent messages
    unreadChatThreads.forEach((thread) => {
      items.push({
        id: `att-chat-${thread.studentId}`,
        kind: "UNREAD_CHAT",
        title: `${thread.studentName} • ${thread.classLabel}`,
        subtitle: thread.latestMessage.content.replace("[LEAVE / ABSENCE NOTE]", "").trim(),
        badge: isRtl
          ? `${thread.unreadCount} نیا پیغام`
          : `${thread.unreadCount} unread`,
        createdAt: thread.latestMessage.created_at,
        onClick: () => onOpenChatThread(thread.studentId, thread.classId),
      });
    });

    return items.slice(0, 3);
  }, [allAnnouncements, unreadAnnouncements, unreadChatThreads, isRtl, onOpenAnnouncements, onOpenChatThread]);

  // Homework highlighted for Today: Due today/tomorrow + Overdue (capped cleanly at 4)
  const urgentHomeworkItems = useMemo(() => {
    const combined = [...dueSoonHomework, ...overdueHomework];
    return combined.slice(0, 4);
  }, [overdueHomework, dueSoonHomework]);

  // Monthly self attendance summary
  const monthSummary = useMemo(
    () => getTeacherMonthSummary(schoolId, user.id, currentMonthStr),
    [schoolId, user.id, currentMonthStr]
  );

  // Lazy-computed 6-day attendance chart (only when expanded below the fold)
  const weeklyChartBars = useMemo(() => {
    if (!showAnalytics) return [];
    const allAtt = getSchoolAttendanceRecords(schoolId);
    const assignedIds = new Set(assignedClasses.map((c) => c.id));
    const days: { date: string; label: string; pct: number; present: number; total: number }[] = [];

    for (let i = 5; i >= 0; i--) {
      const dStr = getPastDateStr(i);
      const dayRecs = allAtt.filter((r) => r.date === dStr && assignedIds.has(r.class_id));
      const total = dayRecs.length;
      const present = dayRecs.filter(
        (r) => r.status === "PRESENT" || r.status === "LATE"
      ).length;
      const pct = total > 0 ? Math.round((present / total) * 100) : 0;
      const dParts = dStr.split("-").map(Number);
      const dObj = new Date(dParts[0], dParts[1] - 1, dParts[2]);
      const label = dObj.toLocaleDateString(isRtl ? "ur-PK" : "en-US", {
        weekday: "short",
      });
      days.push({ date: dStr, label, pct, present, total });
    }
    return days;
  }, [showAnalytics, schoolId, assignedClasses, isRtl]);

  const classMap = useMemo(() => {
    return new Map(assignedClasses.map((c) => [c.id, c]));
  }, [assignedClasses]);

  const isCheckedIn = Boolean(todayStaffRecord?.check_in_time);
  const isCheckedOut = Boolean(todayStaffRecord?.check_out_time);
  const staffDuration = calculateStaffDuration(
    todayStaffRecord?.check_in_time,
    todayStaffRecord?.check_out_time
  );

  const checkInStatusLabel = !isCheckedIn
    ? isRtl
      ? "ابھی چیک ان نہیں ہوا"
      : "Not checked in yet"
    : isCheckedOut
    ? isRtl
      ? `چیک آؤٹ مکمل (${todayStaffRecord?.check_out_time})`
      : `Checked out at ${todayStaffRecord?.check_out_time}`
    : isRtl
    ? `چیک ان ہو چکا • ${todayStaffRecord?.check_in_time}`
    : `Checked in ${todayStaffRecord?.check_in_time}`;

  const activePeriod = periodState.nowSlot || periodState.nextSlot;
  const activePeriodResolved = activePeriod
    ? getSlotTiming(activePeriod, schoolPeriods)
    : null;
  const activePeriodClass = activePeriod ? classMap.get(activePeriod.class_id) : undefined;
  const activePeriodClassName =
    activePeriod?.class_name || activePeriodClass?.name || "";
  const activePeriodSection =
    activePeriod?.section || activePeriodClass?.section || "";
  const isClassTeacherForPeriod = Boolean(
    activePeriodClass &&
      (activePeriodClass.class_teacher_name || "").trim().toLowerCase() ===
        user.name.trim().toLowerCase()
  );
  const periodRollDone = useMemo(() => {
    if (!activePeriod) return true;
    const roster = activeStudents.filter((s) => s.class_id === activePeriod.class_id);
    if (roster.length === 0) return true;
    const daily = getDailyAttendance(schoolId, activePeriod.class_id, todayStr);
    return Object.keys(daily).length >= roster.length;
  }, [activePeriod, activeStudents, schoolId, todayStr]);

  return (
    <div className="space-y-4 sm:space-y-5">
      {/* 1. Morning Greeting Header */}
      <Reveal index={0}>
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div className="min-w-0">
            <Eyebrow className="mb-1">
              {formatDisplayDate(todayStr, isRtl)}
            </Eyebrow>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-[#052E2B] tracking-tight break-words">
              {formatTeacherGreeting(user.name, isRtl)}
            </h1>
          </div>

          <div className="inline-flex items-center gap-2 self-start sm:self-auto px-3.5 py-2 rounded-full border text-xs font-semibold bg-white border-emerald-100 text-[#052E2B] shadow-2xs">
            {!isOnline || offlineRecordCount > 0 ? (
              <>
                <WifiOff className="w-3.5 h-3.5 text-amber-600 flex-shrink-0" />
                <span className="text-amber-800">
                  {offlineRecordCount > 0
                    ? isRtl
                      ? `${offlineRecordCount} ریکارڈ فون میں محفوظ`
                      : `${offlineRecordCount} saved on phone`
                    : isRtl
                    ? "آف لائن موڈ"
                    : "Offline ready"}
                </span>
              </>
            ) : (
              <>
                <Wifi className="w-3.5 h-3.5 text-[#059669] flex-shrink-0" />
                <span className="text-[#059669]">
                  {isRtl ? "آن لائن • سب محفوظ" : "Online • All saved"}
                </span>
              </>
            )}
          </div>
        </div>
      </Reveal>

      {/* 2. Gate Check-In / Check-Out Card — ONE primary button */}
      <Reveal index={1}>
        <SectionCard className="bg-gradient-to-br from-[#052E2B] via-[#064E3B] to-[#047857] text-white border-emerald-800/40 shadow-[0_14px_34px_-12px_rgba(5,46,43,0.35)]">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1.5">
              <p className="text-xs font-bold uppercase tracking-[0.08em] text-emerald-200">
                {isRtl ? "آج کی حاضری (اسکول گیٹ)" : "TODAY'S CHECK-IN"}
              </p>
              <h2 className="text-xl sm:text-2xl font-extrabold text-white">
                {checkInStatusLabel}
              </h2>
              <p className="text-sm text-emerald-100/90">
                {!isCheckedIn
                  ? isRtl
                    ? "اسکول پہنچنے پر ایک ٹیپ سے حاضری درج کریں۔"
                    : "Tap below as soon as you reach campus."
                  : isCheckedOut
                  ? isRtl
                    ? `آج کی کل حاضری کا دورانیہ: ${staffDuration}`
                    : `Shift duration logged: ${staffDuration}`
                  : isRtl
                  ? `اب تک اسکول میں وقت: ${staffDuration}`
                  : `On duty • Elapsed: ${staffDuration}`}
              </p>
            </div>

            {!isCheckedIn ? (
              <button
                type="button"
                onClick={onCheckIn}
                className="w-full sm:w-auto px-7 py-3.5 min-h-[52px] rounded-full bg-[#10B981] hover:bg-emerald-400 text-[#052E2B] font-extrabold text-base shadow-lg flex items-center justify-center gap-2.5 transition-colors cursor-pointer flex-shrink-0"
              >
                <LogIn className="w-5 h-5" />
                <span>{isRtl ? "چیک ان کریں" : "Check In Now"}</span>
              </button>
            ) : !isCheckedOut ? (
              <button
                type="button"
                onClick={onCheckOut}
                className="w-full sm:w-auto px-7 py-3.5 min-h-[52px] rounded-full bg-white text-[#052E2B] hover:bg-[#ECFDF5] font-extrabold text-base shadow-lg flex items-center justify-center gap-2.5 transition-colors cursor-pointer flex-shrink-0"
              >
                <LogOut className="w-5 h-5 text-[#059669]" />
                <span>{isRtl ? "چیک آؤٹ کریں" : "Check Out"}</span>
              </button>
            ) : (
              <span className="inline-flex items-center justify-center gap-2 px-5 py-3 min-h-[48px] rounded-full bg-white/15 border border-white/25 text-white text-sm font-bold flex-shrink-0">
                <CheckCircle2 className="w-4 h-4 text-[#10B981]" />
                <span>{isRtl ? "آج کا دن مکمل" : "Day Complete"}</span>
              </span>
            )}
          </div>
        </SectionCard>
      </Reveal>

      {/* 3. Now / Next Period Card */}
      <Reveal index={2}>
        <SectionCard>
          <div className="flex items-center justify-between gap-2 mb-3">
            <Eyebrow>
              {periodState.nowSlot
                ? isRtl
                  ? "جاری پیریڈ"
                  : "HAPPENING NOW"
                : periodState.nextSlot
                ? isRtl
                  ? "اگلا پیریڈ"
                  : "NEXT PERIOD"
                : isRtl
                ? "آج کا شیڈول"
                : "TODAY'S SCHEDULE"}
            </Eyebrow>
            <button
              type="button"
              onClick={onOpenSchedule}
              className="text-xs font-bold text-[#059669] hover:text-[#047857] inline-flex items-center gap-1 min-h-[44px] px-2 cursor-pointer"
            >
              <span>{isRtl ? "پورا شیڈول" : "Full schedule"}</span>
              <ChevronRight className="w-4 h-4 rtl:rotate-180" />
            </button>
          </div>

          {activePeriod && activePeriodResolved ? (
            <div className="space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-lg sm:text-xl font-extrabold text-[#052E2B]">
                      {activePeriod.subject}
                    </h3>
                    {(activePeriodClassName || activePeriodSection) && (
                      <span className="px-2.5 py-0.5 rounded-full bg-[#ECFDF5] border border-emerald-200 text-[#059669] text-xs font-bold">
                        {activePeriodClassName}
                        {activePeriodSection ? ` (${activePeriodSection})` : ""}
                      </span>
                    )}
                    {activePeriodSection && (
                      <span className="px-2.5 py-0.5 rounded-full bg-[#F6FAF8] border border-emerald-100 text-[#5B6B66] text-xs font-semibold">
                        {isRtl
                          ? `کمرہ ${activePeriodSection}`
                          : `Room ${activePeriodSection}`}
                      </span>
                    )}
                  </div>
                  <p className="text-sm text-[#5B6B66] flex items-center gap-1.5">
                    <Clock className="w-4 h-4 text-[#059669] flex-shrink-0" />
                    <span dir="ltr">
                      {formatTime12h(activePeriodResolved.start_time)} –{" "}
                      {formatTime12h(activePeriodResolved.end_time)}
                    </span>
                    <span>•</span>
                    <span className="font-semibold text-[#052E2B]">
                      {periodState.nowSlot
                        ? isRtl
                          ? `${periodState.nowRemainingMin} منٹ باقی`
                          : `${periodState.nowRemainingMin} min left`
                        : isRtl
                        ? `${periodState.minutesUntilNext} منٹ میں شروع`
                        : `Starts in ${periodState.minutesUntilNext} min`}
                    </span>
                  </p>
                </div>

                {isClassTeacherForPeriod && !periodRollDone && (
                  <button
                    type="button"
                    onClick={() => onOpenRollCall(activePeriod.class_id)}
                    className="w-full sm:w-auto px-5 py-2.5 min-h-[48px] rounded-full bg-[#059669] hover:bg-[#047857] text-white text-sm font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer flex-shrink-0"
                  >
                    <CalendarCheck className="w-4 h-4" />
                    <span>{isRtl ? "حاضری لیں" : "Take roll-call"}</span>
                  </button>
                )}
              </div>

              {periodState.nowSlot && (
                <div className="w-full h-2 rounded-full bg-[#ECFDF5] overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[#059669] transition-all"
                    style={{ width: `${periodState.nowProgressPct}%` }}
                  />
                </div>
              )}
            </div>
          ) : (
            <div className="p-4 rounded-2xl bg-[#F6FAF8] border border-emerald-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-0.5">
                <p className="text-sm font-bold text-[#052E2B]">
                  {periodState.todayKey === null
                    ? isRtl
                      ? "آج اتوار کی چھٹی ہے — کوئی پیریڈ نہیں"
                      : "No periods today (Sunday off)"
                    : periodState.todaySlots.length === 0
                    ? isRtl
                      ? "آج آپ کا کوئی تدریسی پیریڈ طے نہیں ہے"
                      : "No periods scheduled for you today"
                    : isRtl
                    ? "آج کے تمام پیریڈ مکمل ہو چکے ہیں"
                    : "All periods for today have finished"}
                </p>
                <p className="text-xs text-[#5B6B66]">
                  {periodState.nextTeachingDay && periodState.nextTeachingDaySlots.length > 0
                    ? (() => {
                        const first = periodState.nextTeachingDaySlots[0];
                        const p = getSlotTiming(first, schoolPeriods);
                        const dayName = getDayLabel(periodState.nextTeachingDay, isRtl);
                        return isRtl
                          ? `اگلا تدریسی دن: ${dayName} (${formatTime12h(p.start_time)} • ${first.subject})`
                          : `Next teaching day: ${dayName} at ${formatTime12h(p.start_time)} (${first.subject} • ${first.class_name} ${first.section})`;
                      })()
                    : isRtl
                    ? "ابھی ٹائم ٹیبل میں کوئی پیریڈ شامل نہیں"
                    : "No upcoming periods assigned in timetable yet."}
                </p>
              </div>
              <button
                type="button"
                onClick={onOpenSchedule}
                className="px-4 py-2 min-h-[44px] rounded-full bg-white border border-emerald-200 hover:bg-[#ECFDF5] text-xs font-bold text-[#052E2B] cursor-pointer self-start sm:self-auto flex-shrink-0"
              >
                {isRtl ? "ہفتہ وار ٹائم ٹیبل دیکھیں" : "View weekly schedule"}
              </button>
            </div>
          )}
        </SectionCard>
      </Reveal>

      {/* 4. Roll-Call Queue */}
      <Reveal index={3}>
        <SectionCard>
          <div className="flex items-center justify-between gap-2 mb-3">
            <div>
              <Eyebrow className="mb-0.5">
                {isRtl ? "حاضری کی قطار" : "ROLL-CALL QUEUE"}
              </Eyebrow>
              <h2 className="text-base sm:text-lg font-extrabold text-[#052E2B]">
                {pendingRollCalls.length > 0
                  ? isRtl
                    ? `${pendingRollCalls.length} کلاسز کی حاضری باقی ہے`
                    : `${pendingRollCalls.length} class${pendingRollCalls.length > 1 ? "es" : ""} need roll-call`
                  : isRtl
                  ? "آج کی تمام کلاسز کی حاضری مکمل ✓"
                  : "All assigned classes marked today ✓"}
              </h2>
            </div>
          </div>

          {rollCallQueue.length === 0 ? (
            <div className="p-4 rounded-2xl bg-[#F6FAF8] border border-emerald-100 text-sm text-[#5B6B66]">
              {isRtl ? "آپ کو ابھی کوئی کلاس تفویض نہیں کی گئی۔" : "No classes assigned yet."}
            </div>
          ) : (
            <div className="space-y-2.5">
              {/* Pending & Partial Classes — Always named explicitly */}
              {pendingRollCalls.map((item) => (
                <button
                  key={item.cls.id}
                  type="button"
                  onClick={() => onOpenRollCall(item.cls.id)}
                  className="w-full p-4 min-h-[56px] rounded-2xl bg-[#F6FAF8] hover:bg-[#ECFDF5] border border-emerald-200 flex items-center justify-between gap-3 text-start transition-colors cursor-pointer group"
                >
                  <div className="min-w-0 space-y-0.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm sm:text-base font-bold text-[#052E2B]">
                        {item.cls.name} ({item.cls.section})
                      </span>
                      {item.isClassTeacher && (
                        <span className="px-2 py-0.5 rounded-full bg-[#ECFDF5] border border-emerald-200 text-[#059669] text-[11px] font-bold">
                          {isRtl ? "کلاس ٹیچر" : "Class Teacher"}
                        </span>
                      )}
                      {item.status === "partial" && (
                        <span className="px-2 py-0.5 rounded-full bg-amber-100 border border-amber-200 text-amber-900 text-[11px] font-bold tabular-nums">
                          {isRtl
                            ? `${item.markedCount}/${item.totalStudents} درج`
                            : `${item.markedCount}/${item.totalStudents} marked`}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-[#5B6B66] tabular-nums">
                      {item.totalStudents} {isRtl ? "طلبہ" : "students"} •{" "}
                      {item.status === "partial"
                        ? isRtl
                          ? `${item.unmarkedCount} طلبہ باقی`
                          : `${item.unmarkedCount} unmarked remaining`
                        : isRtl
                        ? "حاضری لگانا باقی"
                        : "Pending roll-call"}
                    </p>
                  </div>

                  <span className="inline-flex items-center gap-1.5 px-4 py-2 min-h-[44px] rounded-full bg-[#059669] group-hover:bg-[#047857] text-white text-xs font-bold flex-shrink-0 transition-colors">
                    <span>{isRtl ? "حاضری لگائیں" : "Mark"}</span>
                    <ArrowRight className="w-3.5 h-3.5 rtl:rotate-180" />
                  </span>
                </button>
              ))}

              {/* Completed Classes — Collapsed clean summary with green check & % */}
              {completedRollCalls.length > 0 && (
                <div className="pt-1">
                  <button
                    type="button"
                    onClick={() => setShowCompletedClasses((prev) => !prev)}
                    className="w-full px-4 py-3 min-h-[48px] rounded-2xl bg-[#ECFDF5]/70 border border-emerald-100 flex items-center justify-between gap-2 text-xs font-bold text-[#059669] cursor-pointer"
                  >
                    <span className="flex items-center gap-2 min-w-0 truncate">
                      <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
                      <span className="truncate">
                        {isRtl
                          ? `مکمل شدہ کلاسز (${completedRollCalls.length}): ${completedRollCalls
                              .map((c) => `${c.cls.name} (${c.cls.section}) ${c.pct}%`)
                              .join(" • ")}`
                          : `Done (${completedRollCalls.length}): ${completedRollCalls
                              .map((c) => `${c.cls.name} (${c.cls.section}) ${c.pct}%`)
                              .join(" • ")}`}
                      </span>
                    </span>
                    <ChevronDown
                      className={`w-4 h-4 flex-shrink-0 transition-transform ${
                        showCompletedClasses ? "rotate-180" : ""
                      }`}
                    />
                  </button>

                  {showCompletedClasses && (
                    <div className="mt-2 space-y-2">
                      {completedRollCalls.map((item) => (
                        <button
                          key={item.cls.id}
                          type="button"
                          onClick={() => onOpenRollCall(item.cls.id)}
                          className="w-full px-4 py-3 min-h-[48px] rounded-2xl bg-white border border-emerald-100 hover:bg-[#F6FAF8] flex items-center justify-between gap-2 text-start cursor-pointer"
                        >
                          <div className="min-w-0">
                            <p className="text-sm font-bold text-[#052E2B]">
                              {item.cls.name} ({item.cls.section})
                            </p>
                            <p className="text-xs text-[#5B6B66] tabular-nums">
                              {item.presentCount}P • {item.absentCount}A • {item.lateCount}L
                              {item.isOfflinePending &&
                                (isRtl ? " • فون میں محفوظ" : " • Saved on phone")}
                            </p>
                          </div>
                          <span className="px-3 py-1 rounded-full bg-[#ECFDF5] text-[#059669] text-xs font-bold tabular-nums">
                            {item.pct}%
                          </span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </SectionCard>
      </Reveal>

      {/* 5. Needs Attention (Max 3, separated with typed icons) */}
      <Reveal index={4}>
        <SectionCard>
          <div className="flex items-center justify-between gap-2 mb-3">
            <Eyebrow>{isRtl ? "فوری توجہ" : "NEEDS ATTENTION"}</Eyebrow>
            <span className="text-xs font-semibold text-[#5B6B66] tabular-nums">
              {attentionItems.length > 0
                ? isRtl
                  ? `${attentionItems.length} آئٹمز`
                  : `${attentionItems.length} item${attentionItems.length > 1 ? "s" : ""}`
                : isRtl
                ? "سب کلیئر"
                : "All caught up"}
            </span>
          </div>

          {attentionItems.length === 0 ? (
            <div className="p-4 rounded-2xl bg-[#F6FAF8] border border-emerald-100 flex items-center gap-3 text-sm text-[#5B6B66]">
              <CheckCircle2 className="w-5 h-5 text-[#059669] flex-shrink-0" />
              <span>
                {isRtl
                  ? "کوئی فوری اعلان یا والدین کا غیر پڑھا ہوا پیغام باقی نہیں۔"
                  : "No urgent announcements or unread parent messages right now."}
              </span>
            </div>
          ) : (
            <div className="space-y-2.5">
              {attentionItems.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={item.onClick}
                  className={`w-full p-3.5 min-h-[56px] rounded-2xl border flex items-start gap-3 text-start transition-colors cursor-pointer ${
                    item.kind === "URGENT_NOTICE"
                      ? "bg-amber-50/70 border-amber-200 hover:bg-amber-50"
                      : "bg-[#F6FAF8] border-emerald-100 hover:bg-[#ECFDF5]"
                  }`}
                >
                  <div
                    className={`w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 mt-0.5 ${
                      item.kind === "URGENT_NOTICE"
                        ? "bg-amber-100 text-amber-800"
                        : "bg-[#ECFDF5] text-[#059669] border border-emerald-200"
                    }`}
                  >
                    {item.kind === "URGENT_NOTICE" ? (
                      <Megaphone className="w-4 h-4" />
                    ) : (
                      <MessageSquare className="w-4 h-4" />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-bold text-[#052E2B] truncate">
                        {item.title}
                      </p>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[11px] font-bold flex-shrink-0 ${
                          item.kind === "URGENT_NOTICE"
                            ? "bg-amber-200 text-amber-950"
                            : "bg-[#ECFDF5] text-[#059669] border border-emerald-200"
                        }`}
                      >
                        {item.badge}
                      </span>
                    </div>
                    <p className="text-xs text-[#5B6B66] line-clamp-2 mt-0.5">
                      {item.subtitle}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          )}
        </SectionCard>
      </Reveal>

      {/* 6. Homework Due Today / Tomorrow + Post Homework CTA */}
      <Reveal index={5}>
        <SectionCard>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-3">
            <div>
              <Eyebrow className="mb-0.5">
                {isRtl ? "ہوم ورک ڈائری" : "HOMEWORK DUE SOON"}
              </Eyebrow>
              <h2 className="text-base sm:text-lg font-extrabold text-[#052E2B]">
                {isRtl ? "آج اور کل کا ہوم ورک" : "Today, Tomorrow & Overdue"}
              </h2>
            </div>

            <button
              type="button"
              onClick={() => onOpenHomework(true)}
              className="w-full sm:w-auto px-5 py-2.5 min-h-[48px] rounded-full bg-[#059669] hover:bg-[#047857] text-white text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>{isRtl ? "ہوم ورک بھیجیں" : "Post Homework"}</span>
            </button>
          </div>

          {urgentHomeworkItems.length === 0 ? (
            <div className="p-4 rounded-2xl bg-[#F6FAF8] border border-emerald-100 text-sm text-[#5B6B66]">
              {isRtl
                ? "آج یا کل جمع کرانے والا کوئی ہوم ورک نہیں۔ نیا کام دینے کے لیے اوپر بٹن دبائیں۔"
                : "No homework due today or tomorrow. Tap Post Homework to assign work."}
            </div>
          ) : (
            <div className="space-y-2">
              {urgentHomeworkItems.map((hw) => {
                const bucket = classifyHomeworkBucket(hw, todayStr, tomorrowStr);
                const cls = classMap.get(hw.class_id);
                const isOverdue = bucket === "OVERDUE";
                return (
                  <button
                    key={hw.id}
                    type="button"
                    onClick={() => onOpenHomework(false)}
                    className="w-full p-3.5 min-h-[48px] rounded-2xl bg-[#F6FAF8] hover:bg-[#ECFDF5] border border-emerald-100 flex items-center justify-between gap-3 text-start transition-colors cursor-pointer"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <BookOpen
                        className={`w-4 h-4 flex-shrink-0 ${
                          isOverdue ? "text-amber-700" : "text-[#059669]"
                        }`}
                      />
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-[#052E2B] truncate">
                          {hw.subject} — {hw.title}
                        </p>
                        <p className="text-xs text-[#5B6B66] truncate">
                          {cls ? `${cls.name} (${cls.section})` : ""}
                        </p>
                      </div>
                    </div>

                    <span
                      className={`px-2.5 py-1 rounded-full text-[11px] font-bold flex-shrink-0 ${
                        isOverdue
                          ? "bg-rose-50 border border-rose-200 text-rose-700"
                          : bucket === "DUE_TODAY"
                          ? "bg-amber-50 border border-amber-200 text-amber-800"
                          : "bg-[#ECFDF5] border border-emerald-200 text-[#059669]"
                      }`}
                    >
                      {isOverdue
                        ? isRtl
                          ? "تاخیر"
                          : "Overdue"
                        : bucket === "DUE_TODAY"
                        ? isRtl
                          ? "آج آخری تاریخ"
                          : "Due Today"
                        : isRtl
                        ? "کل آخری تاریخ"
                        : "Tomorrow"}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </SectionCard>
      </Reveal>

      {/* 7. Marks Pending — Rendered ONLY when > 0, naming Class + Subject */}
      {pendingMarksQueue.length > 0 && (
        <Reveal index={6}>
          <SectionCard>
            <div className="flex items-center justify-between gap-2 mb-3">
              <div>
                <Eyebrow className="mb-0.5">
                  {isRtl ? "باقی امتحانی نمبرات" : "MARKS PENDING"}
                </Eyebrow>
                <h2 className="text-base sm:text-lg font-extrabold text-[#052E2B]">
                  {isRtl
                    ? `${pendingMarksQueue.length} مضامین کے نمبرات درج کرنا باقی ہیں`
                    : `${pendingMarksQueue.length} subject mark sheet${
                        pendingMarksQueue.length > 1 ? "s" : ""
                      } incomplete`}
                </h2>
              </div>
              <span className="px-2.5 py-1 rounded-full bg-amber-100 text-amber-900 text-xs font-bold tabular-nums">
                {pendingMarksQueue.length}
              </span>
            </div>

            <div className="space-y-2">
              {pendingMarksQueue.slice(0, 4).map((entry) => (
                <button
                  key={entry.id}
                  type="button"
                  onClick={() => onOpenExamEntry(entry)}
                  className="w-full p-3.5 min-h-[52px] rounded-2xl bg-amber-50/60 hover:bg-amber-50 border border-amber-200 flex items-center justify-between gap-3 text-start transition-colors cursor-pointer"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <Award className="w-4 h-4 text-amber-700 flex-shrink-0" />
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-[#052E2B] truncate">
                        {entry.className} ({entry.section}) • {entry.subject}
                      </p>
                      <p className="text-xs text-[#5B6B66] truncate">
                        {entry.examName} •{" "}
                        {isRtl
                          ? `${entry.enteredCount}/${entry.totalStudents} درج`
                          : `${entry.enteredCount}/${entry.totalStudents} entered`}
                      </p>
                    </div>
                  </div>
                  <span className="px-3 py-1.5 rounded-full bg-white border border-amber-300 text-amber-900 text-xs font-bold flex-shrink-0">
                    {isRtl ? "نمبر لگائیں" : "Enter Marks"}
                  </span>
                </button>
              ))}
            </div>
          </SectionCard>
        </Reveal>
      )}

      {/* 8. My Attendance Mini-Strip + Apply Leave Entry */}
      <Reveal index={7}>
        <SectionCard>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1.5">
              <Eyebrow>{isRtl ? "میری ماہانہ حاضری" : "MY ATTENDANCE THIS MONTH"}</Eyebrow>
              <div className="flex flex-wrap items-baseline gap-3">
                <span className="text-3xl font-extrabold text-[#052E2B]">
                  <CountUp value={monthSummary.attendancePct} suffix="%" />
                </span>
                <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
                  <span className="px-2.5 py-1 rounded-full bg-[#ECFDF5] text-[#059669] tabular-nums">
                    {monthSummary.present} {isRtl ? "حاضر" : "Present"}
                  </span>
                  <span className="px-2.5 py-1 rounded-full bg-amber-50 text-amber-800 border border-amber-200 tabular-nums">
                    {monthSummary.late} {isRtl ? "تاخیر" : "Late"}
                  </span>
                  <span className="px-2.5 py-1 rounded-full bg-rose-50 text-rose-700 border border-rose-200 tabular-nums">
                    {monthSummary.absent} {isRtl ? "غیر حاضر" : "Absent"}
                  </span>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => onOpenMyAttendance(false)}
                className="px-4 py-2.5 min-h-[48px] rounded-full bg-[#F6FAF8] hover:bg-[#ECFDF5] border border-emerald-200 text-xs font-bold text-[#052E2B] inline-flex items-center gap-1.5 cursor-pointer"
              >
                <CalendarDays className="w-4 h-4 text-[#059669]" />
                <span>{isRtl ? "میری حاضری" : "View Calendar"}</span>
              </button>
              <button
                type="button"
                onClick={() => onOpenMyAttendance(true)}
                className="px-4 py-2.5 min-h-[48px] rounded-full bg-[#ECFDF5] hover:bg-emerald-100 border border-emerald-200 text-xs font-bold text-[#059669] inline-flex items-center gap-1.5 cursor-pointer"
              >
                <AlertTriangle className="w-4 h-4" />
                <span>{isRtl ? "رخصت کی درخواست" : "Apply Leave"}</span>
              </button>
            </div>
          </div>
        </SectionCard>
      </Reveal>

      {/* Secondary / Below-the-Fold Collapsed Analytics */}
      <Reveal index={8}>
        <SectionCard padding="p-4 sm:p-5">
          <button
            type="button"
            aria-expanded={showAnalytics}
            onClick={() => setShowAnalytics((prev) => !prev)}
            className="w-full flex items-center justify-between gap-2 min-h-[44px] cursor-pointer text-start"
          >
            <span className="flex items-center gap-2.5">
              <BarChart3 className="w-4 h-4 text-[#059669]" />
              <span className="text-sm font-bold text-[#052E2B]">
                {isRtl ? "کلاس حاضری تجزیہ (حالیہ ۶ دن)" : "Class Attendance Trend (Last 6 Days)"}
              </span>
            </span>
            <ChevronDown
              className={`w-4 h-4 text-[#5B6B66] transition-transform ${
                showAnalytics ? "rotate-180" : ""
              }`}
            />
          </button>

          {showAnalytics && (
            <div className="pt-4 mt-3 border-t border-emerald-100">
              {weeklyChartBars.every((b) => b.total === 0) ? (
                <p className="text-xs text-[#5B6B66]">
                  {isRtl
                    ? "تجزیہ دکھانے کے لیے حالیہ دنوں کی حاضری موجود نہیں۔"
                    : "No recent roll-call records available to chart yet."}
                </p>
              ) : (
                <div className="grid grid-cols-6 gap-2 sm:gap-3 items-end h-36 pt-4">
                  {weeklyChartBars.map((bar) => (
                    <div
                      key={bar.date}
                      className="flex flex-col items-center justify-end h-full gap-1.5"
                    >
                      <span className="text-[11px] font-bold text-[#052E2B] tabular-nums">
                        {bar.total > 0 ? `${bar.pct}%` : "—"}
                      </span>
                      <div className="w-full max-w-[34px] flex-1 flex items-end rounded-xl bg-[#F6FAF8] border border-emerald-100 overflow-hidden">
                        <div
                          className={`w-full rounded-t-xl transition-all ${
                            bar.total === 0
                              ? "bg-emerald-100/60"
                              : bar.pct < 75
                              ? "bg-amber-400"
                              : "bg-[#059669]"
                          }`}
                          style={{
                            height: `${bar.total > 0 ? Math.max(10, bar.pct) : 6}%`,
                          }}
                        />
                      </div>
                      <span className="text-[11px] font-medium text-[#5B6B66]">
                        {bar.label}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </SectionCard>
      </Reveal>
    </div>
  );
}
