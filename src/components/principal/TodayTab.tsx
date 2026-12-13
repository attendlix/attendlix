"use client";

import React, { useEffect, useMemo, useState } from "react";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import {
  CheckCircle2,
  Clock,
  AlertTriangle,
  Users,
  Wallet,
  ClipboardCheck,
  UserPlus,
  Megaphone,
  MessageCircle,
  ChevronLeft,
  ChevronRight,
  CalendarDays,
  Check,
  X,
} from "lucide-react";
import {
  Announcement,
  AttendanceRecord,
  DayOfWeek,
  FeeRecord,
  School,
  SchoolClass,
  SchoolPeriod,
  StaffAttendanceRecord,
  TimetableSlot,
  User,
} from "@/lib/types";
import {
  getPastDateStr,
  getTodayDateStr,
  timeToMinutes,
  formatTime12h,
} from "@/lib/store";
import { getFeeReminderWhatsAppUrl } from "@/lib/whatsapp";
import { useLanguage } from "@/context/LanguageContext";
import {
  CountUp,
  EMERALD_EASE,
  EmptyState,
  Eyebrow,
  PrincipalTabKey,
  Reveal,
  SectionCard,
  SlidingTabs,
  formatPKR,
  formatPrincipalGreeting,
  getGradeOrderScore,
  getMonSatWeekDates,
  humanizeStatus,
} from "./ui";

interface TodayTabProps {
  user: User | null;
  school: School | null;
  studentsCount: number;
  classes: SchoolClass[];
  staff: User[];
  staffAttendanceToday: StaffAttendanceRecord[];
  studentAttendanceAll: AttendanceRecord[];
  currentMonthFees: FeeRecord[];
  activeMonthLabel: string;
  timetableSlots: TimetableSlot[];
  periods: SchoolPeriod[];
  announcements: Announcement[];
  onNavigateTab: (tab: PrincipalTabKey, subAction?: string) => void;
  onSelectClass: (cls: SchoolClass) => void;
  onShowToast: (msg: string) => void;
}

export default function TodayTab({
  user,
  school,
  studentsCount,
  classes,
  staff,
  staffAttendanceToday,
  studentAttendanceAll,
  currentMonthFees,
  activeMonthLabel,
  timetableSlots,
  periods,
  announcements,
  onNavigateTab,
  onSelectClass,
  onShowToast,
}: TodayTabProps) {
  const { isRtl } = useLanguage();
  const prefersReduced = useReducedMotion();

  const [nowClock, setNowClock] = useState(() => new Date());
  const [dismissedAttentionIds, setDismissedAttentionIds] = useState<string[]>([]);
  const [showAbsentStaffList, setShowAbsentStaffList] = useState(false);
  const [weekOffset, setWeekOffset] = useState(0);
  const [trendClassFilter, setTrendClassFilter] = useState<string>("ALL");
  const [selectedTrendDate, setSelectedTrendDate] = useState<string | null>(null);

  useEffect(() => {
    const id = setInterval(() => setNowClock(new Date()), 30000);
    return () => clearInterval(id);
  }, []);

  const todayStr = getTodayDateStr();
  const yesterdayStr = getPastDateStr(1);

  const sortedClasses = useMemo(
    () =>
      [...classes].sort((a, b) => {
        const diff = getGradeOrderScore(a.name) - getGradeOrderScore(b.name);
        return diff !== 0 ? diff : a.section.localeCompare(b.section);
      }),
    [classes]
  );

  // Staff calculations (active staff only)
  const activeStaff = useMemo(
    () => staff.filter((m) => (m.status || "ACTIVE") === "ACTIVE"),
    [staff]
  );

  const staffAttendanceMap = useMemo(() => {
    const map = new Map<string, StaffAttendanceRecord>();
    staffAttendanceToday.forEach((rec) => map.set(rec.user_id, rec));
    return map;
  }, [staffAttendanceToday]);

  const staffMetrics = useMemo(() => {
    let inSchool = 0;
    let onTime = 0;
    let late = 0;
    const missingOrAbsent: { member: User; state: "UNMARKED" | "ABSENT" | "ON_LEAVE" }[] = [];

    activeStaff.forEach((m) => {
      const rec = staffAttendanceMap.get(m.id);
      if (!rec) {
        missingOrAbsent.push({ member: m, state: "UNMARKED" });
      } else if (rec.status === "PRESENT") {
        inSchool += 1;
        onTime += 1;
      } else if (rec.status === "LATE") {
        inSchool += 1;
        late += 1;
      } else {
        missingOrAbsent.push({
          member: m,
          state: rec.status === "ON_LEAVE" ? "ON_LEAVE" : "ABSENT",
        });
      }
    });

    const unmarkedCount = missingOrAbsent.filter((x) => x.state === "UNMARKED").length;
    return {
      totalActive: activeStaff.length,
      inSchool,
      onTime,
      late,
      unmarkedCount,
      missingOrAbsent,
    };
  }, [activeStaff, staffAttendanceMap]);

  // Student Attendance & Class Roll-Call Metrics
  const todayAttRecords = useMemo(
    () => studentAttendanceAll.filter((r) => r.date === todayStr),
    [studentAttendanceAll, todayStr]
  );

  const yesterdayAttRecords = useMemo(
    () => studentAttendanceAll.filter((r) => r.date === yesterdayStr),
    [studentAttendanceAll, yesterdayStr]
  );

  const studentAttMetrics = useMemo(() => {
    const totalMarked = todayAttRecords.length;
    const presentLike = todayAttRecords.filter(
      (r) => r.status === "PRESENT" || r.status === "LATE"
    ).length;
    const absentCount = todayAttRecords.filter((r) => r.status === "ABSENT").length;
    const leaveCount = todayAttRecords.filter((r) => r.status === "LEAVE").length;
    const pct = totalMarked > 0 ? Math.round((presentLike / totalMarked) * 100) : 0;

    let deltaVsYesterday: number | null = null;
    if (totalMarked > 0 && yesterdayAttRecords.length > 0) {
      const yPresent = yesterdayAttRecords.filter(
        (r) => r.status === "PRESENT" || r.status === "LATE"
      ).length;
      const yPct = Math.round((yPresent / yesterdayAttRecords.length) * 100);
      deltaVsYesterday = pct - yPct;
    }

    const markedClassIds = new Set(todayAttRecords.map((r) => r.class_id));
    const pendingClasses = sortedClasses.filter((c) => !markedClassIds.has(c.id));

    return {
      pct,
      presentLike,
      absentCount,
      leaveCount,
      totalMarked,
      deltaVsYesterday,
      rollCallsDone: sortedClasses.length - pendingClasses.length,
      totalClasses: sortedClasses.length,
      pendingClasses,
      markedClassIds,
    };
  }, [todayAttRecords, yesterdayAttRecords, sortedClasses]);

  // Fee Recovery Metrics (strictly reconciled against currentMonthFees)
  const feeMetrics = useMemo(() => {
    const totalRecords = currentMonthFees.length;
    const paid = currentMonthFees.filter((f) => f.status === "PAID");
    const pendingVerify = currentMonthFees.filter((f) => f.status === "PENDING_VERIFICATION");
    const unpaid = currentMonthFees.filter(
      (f) => f.status === "UNPAID" || f.status === "REJECTED"
    );

    const totalDuePKR = currentMonthFees.reduce((s, f) => s + (Number(f.amount) || 0), 0);
    const collectedPKR = paid.reduce((s, f) => s + (Number(f.amount) || 0), 0);
    const recoveryPct = totalDuePKR > 0 ? Math.round((collectedPKR / totalDuePKR) * 100) : 0;

    const collectedTodayPKR = paid
      .filter((f) => (f.paid_at || "").slice(0, 10) === todayStr)
      .reduce((s, f) => s + (Number(f.amount) || 0), 0);

    const daysInMonth = new Date(nowClock.getFullYear(), nowClock.getMonth() + 1, 0).getDate();
    const daysLeft = Math.max(0, daysInMonth - nowClock.getDate());

    const topDefaulters = [...unpaid]
      .sort((a, b) => (Number(b.amount) || 0) - (Number(a.amount) || 0))
      .slice(0, 3);

    return {
      totalRecords,
      paidCount: paid.length,
      pendingVerifyCount: pendingVerify.length,
      unpaidCount: unpaid.length,
      totalDuePKR,
      collectedPKR,
      collectedTodayPKR,
      recoveryPct,
      daysLeft,
      topDefaulters,
    };
  }, [currentMonthFees, nowClock, todayStr]);

  // Ranked "Needs your attention" queue
  const attentionQueue = useMemo(() => {
    const items: {
      id: string;
      severity: "urgent" | "pending" | "info";
      title: string;
      subtitle: string;
      ctaLabel: string;
      tab: PrincipalTabKey;
      subAction?: string;
    }[] = [];

    if (feeMetrics.pendingVerifyCount > 0) {
      items.push({
        id: "att-fee-verify",
        severity: "urgent",
        title: isRtl
          ? `${feeMetrics.pendingVerifyCount} فیس ادائیگیوں کی تصدیق باقی ہے`
          : `${feeMetrics.pendingVerifyCount} fee payment${feeMetrics.pendingVerifyCount > 1 ? "s" : ""} awaiting verification`,
        subtitle: isRtl
          ? "والدین کی اپلوڈ کردہ رسیدیں منظور یا مسترد کریں"
          : "Parent-submitted JazzCash / EasyPaisa slips ready to review",
        ctaLabel: isRtl ? "جائزہ لیں" : "Review",
        tab: "fees",
        subAction: "PENDING_VERIFICATION",
      });
    }

    if (staffMetrics.unmarkedCount > 0) {
      items.push({
        id: "att-staff-unmarked",
        severity: "pending",
        title: isRtl
          ? `${staffMetrics.unmarkedCount} اسٹاف ممبران کی حاضری غیر نشان زدہ`
          : `${staffMetrics.unmarkedCount} staff member${staffMetrics.unmarkedCount > 1 ? "s" : ""} unmarked today`,
        subtitle: staffMetrics.missingOrAbsent
          .filter((x) => x.state === "UNMARKED")
          .slice(0, 3)
          .map((x) => x.member.name)
          .join(", "),
        ctaLabel: isRtl ? "حاضری لگائیں" : "Mark",
        tab: "staff-attendance",
      });
    }

    if (studentAttMetrics.pendingClasses.length > 0) {
      items.push({
        id: "att-rollcall-pending",
        severity: "pending",
        title: isRtl
          ? `${studentAttMetrics.pendingClasses.length} کلاسز کا رول کال باقی ہے`
          : `${studentAttMetrics.pendingClasses.length} class roll-call${studentAttMetrics.pendingClasses.length > 1 ? "s" : ""} pending`,
        subtitle: studentAttMetrics.pendingClasses
          .map((c) => `${c.name} (${c.section})`)
          .join(" · "),
        ctaLabel: isRtl ? "کلاسز دیکھیں" : "View",
        tab: "classes",
      });
    }

    if (feeMetrics.unpaidCount > 0) {
      items.push({
        id: "att-unpaid-invoices",
        severity: "info",
        title: isRtl
          ? `${feeMetrics.unpaidCount} غیر ادا شدہ فیس واؤچرز (${activeMonthLabel})`
          : `${feeMetrics.unpaidCount} unpaid invoices for ${activeMonthLabel}`,
        subtitle: isRtl
          ? "واٹس ایپ پر فیس یاددہانی بھیجیں"
          : "Send parent WhatsApp fee reminders in one click",
        ctaLabel: isRtl ? "یاددہانی" : "Send reminders",
        tab: "fees",
        subAction: "UNPAID",
      });
    }

    const urgentNotice = announcements.find((a) => a.priority === "URGENT");
    if (urgentNotice) {
      items.push({
        id: `att-notice-${urgentNotice.id}`,
        severity: "urgent",
        title: urgentNotice.title,
        subtitle: isRtl ? "فوری اسکول اعلان" : "Urgent notice currently pinned",
        ctaLabel: isRtl ? "دیکھیں" : "View",
        tab: "announcements",
      });
    }

    return items.filter((item) => !dismissedAttentionIds.includes(item.id));
  }, [
    feeMetrics,
    staffMetrics,
    studentAttMetrics.pendingClasses,
    announcements,
    activeMonthLabel,
    dismissedAttentionIds,
    isRtl,
  ]);

  // Mon-Sat Attendance Trend Bar Series
  const weekDays = useMemo(() => getMonSatWeekDates(weekOffset), [weekOffset]);

  const trendSeries = useMemo(() => {
    return weekDays.map((day) => {
      const dayRecords = studentAttendanceAll.filter(
        (r) =>
          r.date === day.dateStr &&
          (trendClassFilter === "ALL" || r.class_id === trendClassFilter)
      );
      const total = dayRecords.length;
      const present = dayRecords.filter(
        (r) => r.status === "PRESENT" || r.status === "LATE"
      ).length;
      const absent = dayRecords.filter((r) => r.status === "ABSENT").length;
      const leave = dayRecords.filter((r) => r.status === "LEAVE").length;
      const presentPct = total > 0 ? Math.round((present / total) * 100) : 0;
      const absentPct = total > 0 ? Math.round((absent / total) * 100) : 0;

      return {
        ...day,
        total,
        present,
        absent,
        leave,
        presentPct,
        absentPct,
        hasRecord: total > 0,
      };
    });
  }, [weekDays, studentAttendanceAll, trendClassFilter]);

  const selectedDayBreakdown = useMemo(() => {
    if (!selectedTrendDate) return [];
    const recs = studentAttendanceAll.filter((r) => r.date === selectedTrendDate);
    return sortedClasses
      .map((cls) => {
        const clsRecs = recs.filter((r) => r.class_id === cls.id);
        const present = clsRecs.filter((r) => r.status === "PRESENT" || r.status === "LATE").length;
        return {
          cls,
          total: clsRecs.length,
          present,
          absent: clsRecs.filter((r) => r.status === "ABSENT").length,
          pct: clsRecs.length > 0 ? Math.round((present / clsRecs.length) * 100) : null,
        };
      })
      .filter((row) => trendClassFilter === "ALL" || row.cls.id === trendClassFilter);
  }, [selectedTrendDate, studentAttendanceAll, sortedClasses, trendClassFilter]);

  // Now / Next Schedule for Today
  const scheduleSnapshot = useMemo(() => {
    const dayMap: DayOfWeek[] = ["MON", "MON", "TUE", "WED", "THU", "FRI", "SAT"];
    const todayKey = dayMap[nowClock.getDay()] || "MON";
    const curMins = nowClock.getHours() * 60 + nowClock.getMinutes();

    const sortedPeriods = [...periods].sort(
      (a, b) => timeToMinutes(a.start_time) - timeToMinutes(b.start_time)
    );
    const activePeriod = sortedPeriods.find(
      (p) => curMins >= timeToMinutes(p.start_time) && curMins < timeToMinutes(p.end_time)
    );
    const nextPeriod =
      sortedPeriods.find((p) => timeToMinutes(p.start_time) > curMins) || null;

    let progressPct = 0;
    if (activePeriod) {
      const start = timeToMinutes(activePeriod.start_time);
      const end = timeToMinutes(activePeriod.end_time);
      progressPct =
        end > start
          ? Math.min(100, Math.max(0, Math.round(((curMins - start) / (end - start)) * 100)))
          : 0;
    }

    const todaySlots = timetableSlots.filter((s) => s.day_of_week === todayKey);
    const teacherLessCount = todaySlots.filter(
      (s) => !s.teacher_name || s.teacher_name === "Unassigned"
    ).length;

    return {
      isSunday: nowClock.getDay() === 0,
      activePeriod,
      nextPeriod,
      progressPct,
      todaySlotsCount: todaySlots.length,
      teacherLessCount,
    };
  }, [nowClock, periods, timetableSlots]);

  // Sorted Notice Board (Urgent pinned first, max 3)
  const topNotices = useMemo(() => {
    return [...announcements]
      .sort((a, b) => {
        if (a.priority === "URGENT" && b.priority !== "URGENT") return -1;
        if (b.priority === "URGENT" && a.priority !== "URGENT") return 1;
        return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
      })
      .slice(0, 3);
  }, [announcements]);

  const formattedHeroDate = nowClock
    .toLocaleDateString(isRtl ? "ur-PK" : "en-US", {
      weekday: "long",
      day: "numeric",
      month: "long",
    })
    .toUpperCase();

  const formattedTime = nowClock.toLocaleTimeString(isRtl ? "ur-PK" : "en-US", {
    hour: "2-digit",
    minute: "2-digit",
  });

  // Donut SVG Stroke Calculations
  const donutMetrics = useMemo(() => {
    const total = Math.max(1, feeMetrics.totalRecords);
    const r = 42;
    const c = 2 * Math.PI * r;
    const paidPct = feeMetrics.paidCount / total;
    const pendingPct = feeMetrics.pendingVerifyCount / total;
    const unpaidPct = Math.max(0, 1 - paidPct - pendingPct);
    return {
      r,
      c,
      paidLen: paidPct * c,
      pendingLen: pendingPct * c,
      unpaidLen: unpaidPct * c,
    };
  }, [feeMetrics]);

  return (
    <div className="space-y-6">
      {/* 1. HERO MORNING BRIEFING STRIP */}
      <Reveal index={0}>
        <div className="rounded-3xl bg-gradient-to-br from-[#052E2B] via-[#063A35] to-[#084C43] text-white p-6 sm:p-8 shadow-[0_20px_50px_-15px_rgba(5,46,43,0.35)] border border-emerald-700/40 relative overflow-hidden">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 relative z-10">
            <div className="space-y-2.5 max-w-2xl">
              <p className="text-xs font-bold uppercase tracking-[0.12em] text-[#10B981]">
                {formattedHeroDate}
                {school?.city ? ` · ${school.city.toUpperCase()}` : ""}
              </p>
              <h1 className="text-2xl sm:text-3xl lg:text-[2.15rem] font-bold tracking-tight leading-tight text-white">
                {formatPrincipalGreeting(user?.name, isRtl)}
              </h1>
              <p className="text-sm sm:text-base text-emerald-100/90 leading-relaxed tabular-nums">
                {isRtl
                  ? `${staffMetrics.inSchool} میں سے ${staffMetrics.totalActive} اسٹاف حاضر · ${studentAttMetrics.rollCallsDone} از ${studentAttMetrics.totalClasses} کلاس رول کال مکمل · ${feeMetrics.pendingVerifyCount} فیس تصدیق باقی`
                  : `${staffMetrics.inSchool} of ${staffMetrics.totalActive} staff in · ${studentAttMetrics.rollCallsDone} of ${studentAttMetrics.totalClasses} roll-calls done · ${feeMetrics.pendingVerifyCount} payment${feeMetrics.pendingVerifyCount === 1 ? "" : "s"} to verify`}
              </p>
            </div>

            <div className="flex sm:flex-row lg:flex-col items-start sm:items-center lg:items-end justify-between gap-2 bg-white/8 border border-emerald-500/25 rounded-2xl px-5 py-3.5 backdrop-blur-xs flex-shrink-0">
              <span className="text-2xl sm:text-3xl font-bold tracking-tight text-white tabular-nums">
                {formattedTime}
              </span>
              <span className="text-xs text-emerald-200/85 tabular-nums">
                {isRtl ? `آخری اپڈیٹ ${formattedTime}` : `as of ${formattedTime}`}
              </span>
            </div>
          </div>
        </div>
      </Reveal>

      {/* 2. NEEDS YOUR ATTENTION QUEUE */}
      <Reveal index={1}>
        <SectionCard>
          <div className="flex items-center justify-between gap-3 mb-4">
            <div>
              <Eyebrow>{isRtl ? "توجہ درکار" : "NEEDS YOUR ATTENTION"}</Eyebrow>
              <h2 className="text-lg font-bold text-[#052E2B] mt-0.5">
                {isRtl ? "فوری اقدامات" : "Morning action queue"}
              </h2>
            </div>
            {attentionQueue.length > 0 && (
              <span className="px-3 py-1 rounded-full bg-[#ECFDF5] border border-emerald-200 text-[#059669] text-xs font-bold tabular-nums">
                {attentionQueue.length} {isRtl ? "باقی" : "open"}
              </span>
            )}
          </div>

          {attentionQueue.length === 0 ? (
            <div className="flex items-center gap-3 p-4 rounded-2xl bg-[#ECFDF5]/80 border border-emerald-200/80 text-[#052E2B]">
              <CheckCircle2 className="w-5 h-5 text-[#059669] flex-shrink-0" />
              <p className="text-sm font-medium">
                {isRtl
                  ? "سب مکمل ہے — اس وقت کسی فوری کارروائی کی ضرورت نہیں۔"
                  : "All clear — nothing needs you right now."}
              </p>
            </div>
          ) : (
            <div className="space-y-2.5">
              <AnimatePresence initial={false}>
                {attentionQueue.map((item) => (
                  <motion.div
                    key={item.id}
                    layout
                    initial={prefersReduced ? false : { opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={prefersReduced ? { opacity: 0 } : { opacity: 0, x: isRtl ? 20 : -20 }}
                    transition={{ duration: 0.22, ease: EMERALD_EASE }}
                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 sm:px-4 rounded-2xl bg-[#F6FAF8] border border-emerald-100 hover:border-emerald-200 transition-colors"
                  >
                    <div className="flex items-start gap-3 min-w-0">
                      <span
                        className={`mt-1 w-2.5 h-2.5 rounded-full flex-shrink-0 ${
                          item.severity === "urgent"
                            ? "bg-rose-500"
                            : item.severity === "pending"
                            ? "bg-amber-500"
                            : "bg-[#10B981]"
                        }`}
                      />
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-[#052E2B] truncate">
                          {item.title}
                        </p>
                        <p className="text-xs text-[#5B6B66] truncate">{item.subtitle}</p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 flex-shrink-0 self-end sm:self-center">
                      <button
                        type="button"
                        onClick={() => onNavigateTab(item.tab, item.subAction)}
                        className="px-4 py-2 min-h-[44px] rounded-full bg-[#059669] hover:bg-[#047857] text-white text-xs font-bold transition-colors cursor-pointer"
                      >
                        {item.ctaLabel}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setDismissedAttentionIds((prev) => [...prev, item.id]);
                          onShowToast(
                            isRtl ? "آئٹم مکمل قرار دے دیا گیا" : "Marked resolved for now"
                          );
                        }}
                        aria-label="Resolve item"
                        title={isRtl ? "ہٹائیں" : "Mark resolved"}
                        className="min-h-[44px] min-w-[44px] rounded-full border border-emerald-200 bg-white hover:bg-[#ECFDF5] text-[#059669] flex items-center justify-center transition-colors cursor-pointer"
                      >
                        <Check className="w-4 h-4" />
                      </button>
                    </div>
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>
          )}
        </SectionCard>
      </Reveal>

      {/* 3. FOUR MORNING KPIS */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {/* KPI 1: Student Attendance Today */}
        <Reveal index={2}>
          <SectionCard className="h-full flex flex-col justify-between gap-3">
            <div className="flex items-start justify-between gap-2">
              <Eyebrow>{isRtl ? "طلباء حاضری آج" : "STUDENT ATTENDANCE"}</Eyebrow>
              {studentAttMetrics.deltaVsYesterday !== null && (
                <span
                  className={`px-2.5 py-0.5 rounded-full text-xs font-bold tabular-nums ${
                    studentAttMetrics.deltaVsYesterday >= 0
                      ? "bg-[#ECFDF5] text-[#059669]"
                      : "bg-rose-50 text-rose-700"
                  }`}
                >
                  {studentAttMetrics.deltaVsYesterday >= 0 ? "+" : ""}
                  {studentAttMetrics.deltaVsYesterday}% {isRtl ? "کل سے" : "vs yest"}
                </span>
              )}
            </div>
            <div>
              <p className="text-3xl font-bold text-[#052E2B] tabular-nums">
                <CountUp value={studentAttMetrics.pct} suffix="%" />
              </p>
              <p className="text-xs text-[#5B6B66] mt-1 tabular-nums">
                {studentAttMetrics.totalMarked > 0
                  ? isRtl
                    ? `${studentAttMetrics.presentLike} حاضر · ${studentAttMetrics.absentCount} غیر حاضر`
                    : `${studentAttMetrics.presentLike} present · ${studentAttMetrics.absentCount} absent`
                  : isRtl
                  ? "آج کوئی حاضری درج نہیں ہوئی"
                  : "No student attendance recorded yet"}
              </p>
            </div>
            <svg viewBox="0 0 120 28" className="w-full h-7 text-[#10B981]" aria-hidden="true">
              <polyline
                fill="none"
                stroke="currentColor"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                points={trendSeries
                  .map((d, i) => `${i * 22 + 5},${24 - ((d.hasRecord ? d.presentPct : 75) / 100) * 20}`)
                  .join(" ")}
              />
            </svg>
          </SectionCard>
        </Reveal>

        {/* KPI 2: Staff Present (interactive tap reveals absent/unmarked names) */}
        <Reveal index={3}>
          <SectionCard className="h-full flex flex-col justify-between gap-3">
            <div className="flex items-start justify-between gap-2">
              <Eyebrow>{isRtl ? "اسٹاف کی حاضری" : "STAFF PRESENT"}</Eyebrow>
              <button
                type="button"
                onClick={() => setShowAbsentStaffList((p) => !p)}
                className="text-xs font-semibold text-[#059669] hover:underline cursor-pointer"
              >
                {showAbsentStaffList
                  ? isRtl
                    ? "بند کریں"
                    : "Hide list"
                  : isRtl
                  ? "تفصیل"
                  : "Who's missing"}
              </button>
            </div>
            <div>
              <p className="text-3xl font-bold text-[#052E2B] tabular-nums">
                <CountUp value={staffMetrics.inSchool} />
                <span className="text-lg font-medium text-[#5B6B66]">
                  {" "}
                  / {staffMetrics.totalActive}
                </span>
              </p>
              <p className="text-xs text-[#5B6B66] mt-1 tabular-nums">
                {isRtl
                  ? `${staffMetrics.onTime} وقت پر · ${staffMetrics.late} تاخیر`
                  : `${staffMetrics.onTime} on time · ${staffMetrics.late} late`}
              </p>
            </div>

            {showAbsentStaffList ? (
              <div className="pt-2 border-t border-emerald-100 space-y-1.5">
                {staffMetrics.missingOrAbsent.length === 0 ? (
                  <p className="text-xs text-[#059669] font-medium">
                    {isRtl ? "تمام اسٹاف حاضر ہے" : "Everyone checked in"}
                  </p>
                ) : (
                  staffMetrics.missingOrAbsent.map(({ member, state }) => (
                    <div
                      key={member.id}
                      className="flex items-center justify-between text-xs gap-2"
                    >
                      <span className="text-[#052E2B] font-medium truncate">{member.name}</span>
                      <span
                        className={`px-2 py-0.5 rounded-full font-semibold flex-shrink-0 ${
                          state === "UNMARKED"
                            ? "bg-amber-50 text-amber-800"
                            : "bg-rose-50 text-rose-700"
                        }`}
                      >
                        {humanizeStatus(state, isRtl)}
                      </span>
                    </div>
                  ))
                )}
              </div>
            ) : (
              <div className="h-2 rounded-full bg-emerald-100 overflow-hidden">
                <div
                  className="h-full rounded-full bg-[#059669] transition-all duration-300"
                  style={{
                    width: `${
                      staffMetrics.totalActive > 0
                        ? Math.round((staffMetrics.inSchool / staffMetrics.totalActive) * 100)
                        : 0
                    }%`,
                  }}
                />
              </div>
            )}
          </SectionCard>
        </Reveal>

        {/* KPI 3: Fee Recovery This Month */}
        <Reveal index={4}>
          <SectionCard className="h-full flex flex-col justify-between gap-3">
            <div className="flex items-start justify-between gap-2">
              <Eyebrow>{isRtl ? `وصولی (${activeMonthLabel})` : "FEE RECOVERY"}</Eyebrow>
              <span className="px-2.5 py-0.5 rounded-full bg-[#ECFDF5] text-[#052E2B] text-xs font-semibold tabular-nums">
                {feeMetrics.daysLeft}d {isRtl ? "باقی" : "left"}
              </span>
            </div>
            <div>
              <p className="text-3xl font-bold text-[#052E2B] tabular-nums">
                <CountUp value={feeMetrics.recoveryPct} suffix="%" />
              </p>
              <p className="text-xs text-[#5B6B66] mt-1 tabular-nums">
                {formatPKR(feeMetrics.collectedPKR)} / {formatPKR(feeMetrics.totalDuePKR)}
              </p>
            </div>
            <div className="h-2 rounded-full bg-emerald-100 overflow-hidden">
              <div
                className="h-full rounded-full bg-[#10B981] transition-all duration-300"
                style={{ width: `${feeMetrics.recoveryPct}%` }}
              />
            </div>
          </SectionCard>
        </Reveal>

        {/* KPI 4: Roll-Calls Completed */}
        <Reveal index={5}>
          <SectionCard className="h-full flex flex-col justify-between gap-3">
            <div className="flex items-start justify-between gap-2">
              <Eyebrow>{isRtl ? "کلاس رول کال" : "ROLL-CALLS DONE"}</Eyebrow>
              <ClipboardCheck className="w-4 h-4 text-[#059669]" />
            </div>
            <div>
              <p className="text-3xl font-bold text-[#052E2B] tabular-nums">
                <CountUp value={studentAttMetrics.rollCallsDone} />
                <span className="text-lg font-medium text-[#5B6B66]">
                  {" "}
                  / {studentAttMetrics.totalClasses}
                </span>
              </p>
              <p className="text-xs text-[#5B6B66] mt-1 truncate">
                {studentAttMetrics.pendingClasses.length > 0
                  ? `${isRtl ? "باقی:" : "Pending:"} ${studentAttMetrics.pendingClasses
                      .map((c) => `${c.name} (${c.section})`)
                      .join(", ")}`
                  : isRtl
                  ? "تمام کلاسز مکمل ہیں"
                  : "All classes submitted today"}
              </p>
            </div>
            <div className="h-2 rounded-full bg-emerald-100 overflow-hidden">
              <div
                className="h-full rounded-full bg-[#059669] transition-all duration-300"
                style={{
                  width: `${
                    studentAttMetrics.totalClasses > 0
                      ? Math.round(
                          (studentAttMetrics.rollCallsDone / studentAttMetrics.totalClasses) * 100
                        )
                      : 0
                  }%`,
                }}
              />
            </div>
          </SectionCard>
        </Reveal>
      </div>

      {/* 4. MAIN GRID: LEFT (TREND + CLASSES + MONEY) & RIGHT RAIL (NOW/NEXT + NOTICES) */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <div className="xl:col-span-8 space-y-6">
          {/* Attendance Trend Card (Mon-Sat only, dotted outline on empty days, sliding class filter) */}
          <Reveal index={6}>
            <SectionCard>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
                <div>
                  <Eyebrow>{isRtl ? "اسکول ایام (پیر تا ہفتہ)" : "SCHOOL DAYS (MON–SAT)"}</Eyebrow>
                  <h2 className="text-lg font-bold text-[#052E2B] mt-0.5">
                    {isRtl ? "ہفتہ وار حاضری کا رجحان" : "Attendance trend"}
                  </h2>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setWeekOffset((w) => w - 1);
                      setSelectedTrendDate(null);
                    }}
                    aria-label="Previous week"
                    className="min-h-[44px] min-w-[44px] rounded-full border border-emerald-200 bg-white hover:bg-[#ECFDF5] text-[#052E2B] flex items-center justify-center cursor-pointer"
                  >
                    <ChevronLeft className="w-4 h-4 rtl:rotate-180" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setWeekOffset(0);
                      setSelectedTrendDate(null);
                    }}
                    className="px-3.5 min-h-[44px] rounded-full border border-emerald-200 bg-[#ECFDF5] text-[#052E2B] text-xs font-semibold cursor-pointer"
                  >
                    {weekOffset === 0
                      ? isRtl
                        ? "موجودہ ہفتہ"
                        : "This week"
                      : `${weekOffset > 0 ? "+" : ""}${weekOffset}w`}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setWeekOffset((w) => Math.min(0, w + 1));
                      setSelectedTrendDate(null);
                    }}
                    disabled={weekOffset >= 0}
                    aria-label="Next week"
                    className="min-h-[44px] min-w-[44px] rounded-full border border-emerald-200 bg-white hover:bg-[#ECFDF5] disabled:opacity-40 text-[#052E2B] flex items-center justify-center cursor-pointer"
                  >
                    <ChevronRight className="w-4 h-4 rtl:rotate-180" />
                  </button>
                </div>
              </div>

              {/* Sliding pill class selector */}
              <div className="mb-5 overflow-x-auto pb-1 scrollbar-none">
                <SlidingTabs
                  layoutId="todayTrendClassFilter"
                  value={trendClassFilter}
                  onChange={(val) => {
                    setTrendClassFilter(val);
                    setSelectedTrendDate(null);
                  }}
                  options={[
                    { value: "ALL", label: isRtl ? "تمام کلاسز" : "All classes" },
                    ...sortedClasses.map((c) => ({
                      value: c.id,
                      label: `${c.name} (${c.section})`,
                    })),
                  ]}
                />
              </div>

              {/* Mon-Sat Bars with 90% dashed target line */}
              <div className="relative pt-7 pb-2 px-2 sm:px-4 rounded-2xl bg-[#F6FAF8] border border-emerald-100">
                <div
                  className="pointer-events-none absolute inset-x-4 border-t border-dashed border-[#059669]/45 z-10 flex justify-end"
                  style={{ top: "calc(1.75rem + 18px)" }}
                >
                  <span className="-mt-5 px-2 py-0.5 rounded-full bg-white text-[#059669] border border-emerald-200 text-xs font-semibold tabular-nums">
                    90% {isRtl ? "ہدف" : "target"}
                  </span>
                </div>

                <div className="grid grid-cols-6 gap-2 sm:gap-4 items-end h-44">
                  {trendSeries.map((day) => {
                    const isSelected = selectedTrendDate === day.dateStr;
                    return (
                      <button
                        key={day.dateStr}
                        type="button"
                        onClick={() =>
                          setSelectedTrendDate(isSelected ? null : day.dateStr)
                        }
                        className="flex flex-col items-center justify-end h-full gap-1.5 group cursor-pointer focus:outline-none"
                      >
                        <div className="w-full max-w-[44px] h-32 flex flex-col justify-end items-center relative">
                          {day.hasRecord ? (
                            <>
                              <span className="text-xs font-bold text-[#052E2B] mb-1 tabular-nums">
                                {day.presentPct}%
                              </span>
                              <div
                                className={`w-full rounded-t-2xl overflow-hidden flex flex-col justify-end transition-transform ${
                                  isSelected ? "ring-2 ring-[#059669] ring-offset-2" : ""
                                }`}
                                style={{ height: `${Math.max(14, day.presentPct + day.absentPct)}%` }}
                              >
                                {day.absentPct > 0 && (
                                  <div
                                    className="w-full bg-rose-400"
                                    style={{ height: `${Math.max(6, (day.absentPct / Math.max(1, day.presentPct + day.absentPct)) * 100)}%` }}
                                    title={`${day.absent} absent`}
                                  />
                                )}
                                <div
                                  className="w-full bg-gradient-to-t from-[#059669] to-[#10B981] flex-1"
                                  title={`${day.present} present`}
                                />
                              </div>
                            </>
                          ) : (
                            <div className="w-full h-24 rounded-t-2xl border-2 border-dashed border-emerald-200/90 flex items-center justify-center p-1">
                              <span className="text-xs text-[#5B6B66] font-medium text-center leading-tight">
                                {isRtl ? "ریکارڈ نہیں" : "No record"}
                              </span>
                            </div>
                          )}
                        </div>
                        <span
                          className={`text-xs font-semibold tabular-nums ${
                            day.dateStr === todayStr
                              ? "text-[#059669] font-bold"
                              : "text-[#5B6B66]"
                          }`}
                        >
                          {isRtl ? day.dayShortUr : day.dayShort} {day.dayNum}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Tap-a-bar class breakdown */}
              {selectedTrendDate && (
                <div className="mt-4 p-4 rounded-2xl bg-[#ECFDF5]/60 border border-emerald-200">
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <p className="text-xs font-bold text-[#052E2B] tabular-nums">
                      {isRtl
                        ? `${selectedTrendDate} کی کلاس وار تفصیل`
                        : `Class breakdown · ${selectedTrendDate}`}
                    </p>
                    <button
                      type="button"
                      onClick={() => setSelectedTrendDate(null)}
                      className="text-xs font-semibold text-[#059669] cursor-pointer"
                    >
                      {isRtl ? "بند کریں" : "Close"}
                    </button>
                  </div>
                  {selectedDayBreakdown.every((b) => b.total === 0) ? (
                    <p className="text-xs text-[#5B6B66]">
                      {isRtl
                        ? "اس دن کوئی حاضری ریکارڈ نہیں ملی۔"
                        : "No attendance records logged on this date."}
                    </p>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {selectedDayBreakdown.map((row) => (
                        <div
                          key={row.cls.id}
                          className="flex items-center justify-between px-3 py-2 rounded-xl bg-white border border-emerald-100 text-xs"
                        >
                          <span className="font-semibold text-[#052E2B] truncate">
                            {row.cls.name} ({row.cls.section})
                          </span>
                          {row.pct !== null ? (
                            <span className="font-bold text-[#059669] tabular-nums">
                              {row.pct}% ({row.present}/{row.total})
                            </span>
                          ) : (
                            <span className="text-[#5B6B66]">
                              {isRtl ? "ریکارڈ نہیں" : "No record"}
                            </span>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </SectionCard>
          </Reveal>

          {/* Two Columns: Classes Today + Money Snapshot */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Classes Today */}
            <Reveal index={7}>
              <SectionCard className="h-full">
                <div className="flex items-center justify-between gap-2 mb-4">
                  <div>
                    <Eyebrow>{isRtl ? "کلاسز کا جائزہ" : "CLASSES TODAY"}</Eyebrow>
                    <h3 className="text-base font-bold text-[#052E2B] mt-0.5">
                      {isRtl ? "روزانہ کلاس اسٹیٹس" : "Daily roll-call health"}
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => onNavigateTab("classes")}
                    className="text-xs font-semibold text-[#059669] hover:underline cursor-pointer"
                  >
                    {isRtl ? "تمام کلاسز" : "All classes"}
                  </button>
                </div>

                {sortedClasses.length === 0 ? (
                  <EmptyState
                    title={isRtl ? "کوئی کلاس نہیں" : "No classes yet"}
                    description={
                      isRtl
                        ? "شروع کرنے کے لیے اپنی پہلی کلاس شامل کریں۔"
                        : "Add your first class to track daily roll-calls."
                    }
                    actionLabel={isRtl ? "کلاس شامل کریں" : "Add class"}
                    onAction={() => onNavigateTab("classes")}
                  />
                ) : (
                  <div className="space-y-2.5">
                    {sortedClasses.map((cls) => {
                      const clsTodayRecs = todayAttRecords.filter((r) => r.class_id === cls.id);
                      const isDone = clsTodayRecs.length > 0;
                      const presentCnt = clsTodayRecs.filter(
                        (r) => r.status === "PRESENT" || r.status === "LATE"
                      ).length;
                      const pct = isDone ? Math.round((presentCnt / clsTodayRecs.length) * 100) : null;

                      const teacherUser = activeStaff.find(
                        (s) => s.name.toLowerCase() === (cls.class_teacher_name || "").toLowerCase()
                      );
                      const teacherRec = teacherUser ? staffAttendanceMap.get(teacherUser.id) : null;
                      const teacherDot =
                        teacherRec?.status === "PRESENT"
                          ? "bg-[#10B981]"
                          : teacherRec?.status === "LATE"
                          ? "bg-amber-500"
                          : teacherRec?.status === "ABSENT" || teacherRec?.status === "ON_LEAVE"
                          ? "bg-rose-500"
                          : "bg-slate-300";

                      return (
                        <button
                          key={cls.id}
                          type="button"
                          onClick={() => onSelectClass(cls)}
                          className="w-full flex items-center justify-between gap-3 p-3 min-h-[52px] rounded-2xl bg-[#F6FAF8] hover:bg-[#ECFDF5] border border-emerald-100 transition-colors cursor-pointer text-start"
                        >
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <span
                                className={`w-2.5 h-2.5 rounded-full flex-shrink-0 ${teacherDot}`}
                                title={cls.class_teacher_name}
                              />
                              <p className="text-sm font-semibold text-[#052E2B] truncate">
                                {cls.name} ({cls.section})
                              </p>
                            </div>
                            <p className="text-xs text-[#5B6B66] ps-4 truncate">
                              {cls.class_teacher_name}
                            </p>
                          </div>

                          <div className="flex items-center gap-2 flex-shrink-0">
                            {pct !== null && (
                              <span className="text-xs font-bold text-[#052E2B] tabular-nums">
                                {pct}%
                              </span>
                            )}
                            <span
                              className={`px-2.5 py-1 rounded-full text-xs font-bold ${
                                isDone
                                  ? "bg-[#ECFDF5] text-[#059669]"
                                  : "bg-amber-50 text-amber-800"
                              }`}
                            >
                              {isDone
                                ? isRtl
                                  ? "مکمل"
                                  : "Done"
                                : isRtl
                                ? "باقی"
                                : "Pending"}
                            </span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </SectionCard>
            </Reveal>

            {/* Money Snapshot */}
            <Reveal index={8}>
              <SectionCard className="h-full space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <Eyebrow>{isRtl ? "مالیاتی خلاصہ" : "MONEY SNAPSHOT"}</Eyebrow>
                    <h3 className="text-base font-bold text-[#052E2B] mt-0.5">
                      {isRtl ? "آج اور اس ماہ کی وصولی" : "Collection & top dues"}
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => onNavigateTab("fees")}
                    className="text-xs font-semibold text-[#059669] hover:underline cursor-pointer"
                  >
                    {isRtl ? "رجسٹر کھولیں" : "Open fees"}
                  </button>
                </div>

                {/* Single Consistent Denominator Donut */}
                <div className="flex items-center gap-4 p-3.5 rounded-2xl bg-[#F6FAF8] border border-emerald-100">
                  <svg viewBox="0 0 110 110" className="w-24 h-24 flex-shrink-0 -rotate-90">
                    <circle
                      cx="55"
                      cy="55"
                      r={donutMetrics.r}
                      fill="none"
                      stroke="#FFE4E6"
                      strokeWidth="12"
                    />
                    <circle
                      cx="55"
                      cy="55"
                      r={donutMetrics.r}
                      fill="none"
                      stroke="#059669"
                      strokeWidth="12"
                      strokeDasharray={`${donutMetrics.paidLen} ${donutMetrics.c}`}
                      strokeLinecap="round"
                    />
                    {donutMetrics.pendingLen > 0 && (
                      <circle
                        cx="55"
                        cy="55"
                        r={donutMetrics.r}
                        fill="none"
                        stroke="#F59E0B"
                        strokeWidth="12"
                        strokeDasharray={`${donutMetrics.pendingLen} ${donutMetrics.c}`}
                        strokeDashoffset={-donutMetrics.paidLen}
                      />
                    )}
                  </svg>
                  <div className="space-y-1.5 min-w-0 flex-1 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="text-[#5B6B66]">{isRtl ? "آج وصول:" : "Collected today:"}</span>
                      <span className="font-bold text-[#052E2B] tabular-nums">
                        {formatPKR(feeMetrics.collectedTodayPKR)}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="inline-flex items-center gap-1.5 text-[#052E2B]">
                        <span className="w-2 h-2 rounded-full bg-[#059669]" />
                        {isRtl ? "ادا شدہ:" : "Paid:"}
                      </span>
                      <span className="font-bold tabular-nums">{feeMetrics.paidCount}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="inline-flex items-center gap-1.5 text-[#052E2B]">
                        <span className="w-2 h-2 rounded-full bg-amber-500" />
                        {isRtl ? "منظوری باقی:" : "Pending:"}
                      </span>
                      <span className="font-bold tabular-nums">{feeMetrics.pendingVerifyCount}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="inline-flex items-center gap-1.5 text-[#052E2B]">
                        <span className="w-2 h-2 rounded-full bg-rose-400" />
                        {isRtl ? "واجب الادا:" : "Unpaid:"}
                      </span>
                      <span className="font-bold tabular-nums">{feeMetrics.unpaidCount}</span>
                    </div>
                  </div>
                </div>

                {/* Top 3 Unpaid with Remind Buttons */}
                <div>
                  <p className="text-xs font-bold uppercase tracking-[0.08em] text-[#5B6B66] mb-2">
                    {isRtl ? "نمایاں نادہندگان" : "Top pending dues"}
                  </p>
                  {feeMetrics.topDefaulters.length === 0 ? (
                    <p className="text-xs text-[#059669] font-medium p-3 rounded-2xl bg-[#ECFDF5]/60">
                      {isRtl ? "اس ماہ کوئی فیس باقی نہیں ہے۔" : "All current-month invoices are settled."}
                    </p>
                  ) : (
                    <div className="space-y-2">
                      {feeMetrics.topDefaulters.map((rec) => {
                        const waUrl = getFeeReminderWhatsAppUrl({
                          parentPhone: rec.parent_whatsapp || "",
                          studentName: rec.student_name || "Student",
                          amount: rec.amount,
                          month: rec.month,
                          year: rec.year,
                          className: rec.class_name,
                          rollNo: rec.roll_no,
                          schoolName: school?.name || "School",
                          paymentPhone: school?.jazzcash_number || school?.easypaisa_number,
                          bankInfo: school?.bank_name && school?.bank_account_number ? `${school.bank_name} ${school.bank_account_number}` : undefined,
                        });
                        return (
                          <div
                            key={rec.id}
                            className="flex items-center justify-between gap-2 p-2.5 rounded-2xl border border-emerald-100 bg-white"
                          >
                            <div className="min-w-0">
                              <p className="text-xs font-bold text-[#052E2B] truncate">
                                {rec.student_name}
                              </p>
                              <p className="text-xs text-[#5B6B66] tabular-nums">
                                {rec.class_name} · {formatPKR(rec.amount)}
                              </p>
                            </div>
                            <a
                              href={waUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 px-3 py-1.5 min-h-[38px] rounded-full bg-[#ECFDF5] hover:bg-[#059669] text-[#059669] hover:text-white text-xs font-bold transition-colors flex-shrink-0"
                            >
                              <MessageCircle className="w-3.5 h-3.5" />
                              <span>{isRtl ? "یاددہانی" : "Remind"}</span>
                            </a>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </SectionCard>
            </Reveal>
          </div>
        </div>

        {/* SLIM RIGHT RAIL: NOW / NEXT + NOTICE BOARD */}
        <div className="xl:col-span-4 space-y-6">
          <Reveal index={9}>
            <SectionCard className="space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <Eyebrow>{isRtl ? "اب / اگلا پیریڈ" : "NOW / NEXT"}</Eyebrow>
                  <h3 className="text-base font-bold text-[#052E2B] mt-0.5">
                    {isRtl ? "لائیو شیڈول" : "Live bell schedule"}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigateTab("timetable")}
                  className="text-xs font-semibold text-[#059669] hover:underline cursor-pointer"
                >
                  {isRtl ? "ٹائم ٹیبل" : "Timetable"}
                </button>
              </div>

              {scheduleSnapshot.isSunday ? (
                <div className="p-4 rounded-2xl bg-[#ECFDF5]/60 border border-emerald-100 text-xs text-[#052E2B] flex items-center gap-3">
                  <CalendarDays className="w-5 h-5 text-[#059669] flex-shrink-0" />
                  <span>
                    {isRtl
                      ? "آج اتوار ہے — کوئی ریگولر پیریڈ شیڈول نہیں ہے۔"
                      : "Sunday — no regular classes scheduled today."}
                  </span>
                </div>
              ) : scheduleSnapshot.activePeriod ? (
                <div className="p-4 rounded-2xl bg-[#ECFDF5] border border-emerald-200 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <span className="text-xs font-bold uppercase text-[#059669]">
                      {isRtl ? "جاری پیریڈ" : "In progress"}
                    </span>
                    <p className="text-base font-bold text-[#052E2B] truncate mt-0.5">
                      {scheduleSnapshot.activePeriod.label}
                    </p>
                    <p className="text-xs text-[#5B6B66] tabular-nums">
                      {formatTime12h(scheduleSnapshot.activePeriod.start_time)} –{" "}
                      {formatTime12h(scheduleSnapshot.activePeriod.end_time)}
                    </p>
                  </div>
                  <div className="relative w-12 h-12 flex items-center justify-center flex-shrink-0">
                    <svg viewBox="0 0 44 44" className="w-12 h-12 -rotate-90">
                      <circle
                        cx="22"
                        cy="22"
                        r="18"
                        fill="none"
                        stroke="#D1FAE5"
                        strokeWidth="4"
                      />
                      <circle
                        cx="22"
                        cy="22"
                        r="18"
                        fill="none"
                        stroke="#059669"
                        strokeWidth="4"
                        strokeDasharray={`${(scheduleSnapshot.progressPct / 100) * 113} 113`}
                        strokeLinecap="round"
                      />
                    </svg>
                    <span className="absolute text-xs font-bold text-[#052E2B] tabular-nums">
                      {scheduleSnapshot.progressPct}%
                    </span>
                  </div>
                </div>
              ) : (
                <div className="p-4 rounded-2xl bg-[#F6FAF8] border border-emerald-100 flex items-center gap-3 text-xs text-[#5B6B66]">
                  <Clock className="w-4 h-4 text-[#059669] flex-shrink-0" />
                  <span>
                    {isRtl ? "اس وقت کوئی فعال پیریڈ نہیں ہے۔" : "No period currently in session."}
                  </span>
                </div>
              )}

              {scheduleSnapshot.nextPeriod && (
                <div className="px-4 py-3 rounded-2xl bg-[#F6FAF8] border border-emerald-100 flex items-center justify-between text-xs">
                  <span className="text-[#5B6B66] font-medium">
                    {isRtl ? "اگلا:" : "Next:"} <strong className="text-[#052E2B]">{scheduleSnapshot.nextPeriod.label}</strong>
                  </span>
                  <span className="font-semibold text-[#059669] tabular-nums">
                    {formatTime12h(scheduleSnapshot.nextPeriod.start_time)}
                  </span>
                </div>
              )}

              {scheduleSnapshot.teacherLessCount > 0 && (
                <button
                  type="button"
                  onClick={() => onNavigateTab("timetable")}
                  className="w-full flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 text-xs font-semibold cursor-pointer"
                >
                  <span className="flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 text-amber-600 flex-shrink-0" />
                    {isRtl
                      ? `${scheduleSnapshot.teacherLessCount} پیریڈز بغیر استاد کے ہیں`
                      : `${scheduleSnapshot.teacherLessCount} slot(s) without assigned teacher`}
                  </span>
                  <span>{isRtl ? "تفویض" : "Fix"}</span>
                </button>
              )}
            </SectionCard>
          </Reveal>

          <Reveal index={10}>
            <SectionCard className="space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <Eyebrow>{isRtl ? "نوٹس بورڈ" : "NOTICE BOARD"}</Eyebrow>
                  <h3 className="text-base font-bold text-[#052E2B] mt-0.5">
                    {isRtl ? "تازہ ترین اعلانات" : "Pinned & recent notices"}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigateTab("announcements")}
                  className="text-xs font-semibold text-[#059669] hover:underline cursor-pointer"
                >
                  {isRtl ? "سب دیکھیں" : "View all"}
                </button>
              </div>

              {topNotices.length === 0 ? (
                <EmptyState
                  title={isRtl ? "کوئی اعلان نہیں" : "No announcements yet"}
                  description={
                    isRtl
                      ? "والدین اور اسٹاف کو اطلاع بھیجنے کے لیے اعلان بنائیں۔"
                      : "Post a notice for parents or staff."
                  }
                  actionLabel={isRtl ? "اعلان بھیجیں" : "New notice"}
                  onAction={() => onNavigateTab("announcements")}
                />
              ) : (
                <div className="space-y-2.5">
                  {topNotices.map((notice) => (
                    <div
                      key={notice.id}
                      className="p-3.5 rounded-2xl bg-[#F6FAF8] border border-emerald-100 space-y-1.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${
                            notice.priority === "URGENT"
                              ? "bg-rose-100 text-rose-800"
                              : notice.priority === "IMPORTANT"
                              ? "bg-amber-100 text-amber-800"
                              : "bg-[#ECFDF5] text-[#059669]"
                          }`}
                        >
                          {humanizeStatus(notice.priority || "NORMAL", isRtl)}
                        </span>
                        <span className="text-xs text-[#5B6B66] tabular-nums">
                          {new Date(notice.created_at).toLocaleDateString(
                            isRtl ? "ur-PK" : "en-US",
                            { month: "short", day: "numeric" }
                          )}
                        </span>
                      </div>
                      <p className="text-sm font-bold text-[#052E2B] line-clamp-1">
                        {notice.title}
                      </p>
                      <p className="text-xs text-[#5B6B66] line-clamp-2">{notice.content}</p>
                    </div>
                  ))}
                </div>
              )}
            </SectionCard>
          </Reveal>
        </div>
      </div>

      {/* 5. QUICK ACTIONS PILL ROW */}
      <Reveal index={11}>
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => onNavigateTab("staff-attendance")}
            className="inline-flex items-center gap-2 px-5 py-2.5 min-h-[44px] rounded-full bg-[#059669] hover:bg-[#047857] text-white text-sm font-semibold shadow-sm transition-colors cursor-pointer"
          >
            <ClipboardCheck className="w-4 h-4" />
            <span>{isRtl ? "حاضری لگائیں" : "Mark Attendance"}</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigateTab("fees")}
            className="inline-flex items-center gap-2 px-5 py-2.5 min-h-[44px] rounded-full bg-white hover:bg-[#ECFDF5] border border-emerald-200 text-[#052E2B] text-sm font-semibold transition-colors cursor-pointer"
          >
            <Wallet className="w-4 h-4 text-[#059669]" />
            <span>{isRtl ? "فیس وصول کریں" : "Collect Fee"}</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigateTab("announcements")}
            className="inline-flex items-center gap-2 px-5 py-2.5 min-h-[44px] rounded-full bg-white hover:bg-[#ECFDF5] border border-emerald-200 text-[#052E2B] text-sm font-semibold transition-colors cursor-pointer"
          >
            <Megaphone className="w-4 h-4 text-[#059669]" />
            <span>{isRtl ? "اعلان بھیجیں" : "Send Announcement"}</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigateTab("students", "ADMIT")}
            className="inline-flex items-center gap-2 px-5 py-2.5 min-h-[44px] rounded-full bg-white hover:bg-[#ECFDF5] border border-emerald-200 text-[#052E2B] text-sm font-semibold transition-colors cursor-pointer"
          >
            <UserPlus className="w-4 h-4 text-[#059669]" />
            <span>{isRtl ? "طالب علم داخلہ" : "Admit Student"}</span>
          </button>
        </div>
      </Reveal>

      {/* Quiet Demoted Census Footer Strip (no duplicated morning KPIs) */}
      <div className="pt-2 border-t border-emerald-100/80 flex flex-wrap items-center justify-between gap-2 text-xs text-[#5B6B66] tabular-nums">
        <span>
          {isRtl
            ? `اسکول ڈائریکٹری: ${studentsCount} فعال طلباء · ${activeStaff.length} فعال اسٹاف · ${classes.length} کلاسز`
            : `Campus directory: ${studentsCount} active students · ${activeStaff.length} active staff · ${classes.length} classes`}
        </span>
        <span>{school?.name}</span>
      </div>
    </div>
  );
}
