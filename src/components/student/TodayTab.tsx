"use client";

import React, { useMemo } from "react";
import {
  CheckCircle2,
  AlertTriangle,
  Clock,
  Backpack,
  Check,
  CalendarCheck,
  CreditCard,
  Megaphone,
  Star,
  Award,
  MessageSquare,
  ChevronRight,
  ArrowRight,
} from "lucide-react";
import {
  Announcement,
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
import {
  formatTime12h,
  getPastSchoolDayStr,
  getTodayDateStr,
  getTomorrowDateStr,
  resolvePeriodForSlot,
  timeToMinutes,
} from "@/lib/store";
import { useLanguage } from "@/context/LanguageContext";
import { CountUp, Eyebrow, Reveal, SectionCard } from "@/components/principal/ui";
import {
  StudentTabKey,
  classifyParentHomework,
  computeFeeDueDate,
  extractMarkedTime,
  formatFullWeekdayDate,
  formatPkDate,
  getChildFirstName,
  getDayLabel,
  getDaysUntilDue,
  getJsWeekdayKey,
  getPackTonightBooks,
  getParentFirstName,
  groupExamsByAssessment,
  humanizeFeeStatus,
  sortAndDedupeFees,
  translateMonthName,
  translateSubject,
} from "@/lib/studentData";

interface TodayTabProps {
  user: User;
  student: Student;
  studentClass: SchoolClass | undefined;
  school: School | null;
  attendanceRecords: AttendanceRecord[];
  homeworkList: Homework[];
  completedHwIds: string[];
  classTimetable: TimetableSlot[];
  schoolPeriods: SchoolPeriod[];
  feeRecords: FeeRecord[];
  announcements: Announcement[];
  readAnnouncementIds: string[];
  studentReports: StudentReport[];
  examMarksList: ExamMark[];
  classTeacherName: string;
  onToggleHomework: (hwId: string) => void;
  onOpenExplainAbsence: (dateStr: string) => void;
  onOpenPayModal: (record: FeeRecord) => void;
  onOpenReceipt: (record: FeeRecord) => void;
  onNavigateTab: (tab: StudentTabKey) => void;
}

export default function TodayTab({
  user,
  student,
  studentClass,
  school,
  attendanceRecords,
  homeworkList,
  completedHwIds,
  classTimetable,
  schoolPeriods,
  feeRecords,
  announcements,
  readAnnouncementIds,
  studentReports,
  examMarksList,
  classTeacherName,
  onToggleHomework,
  onOpenExplainAbsence,
  onOpenPayModal,
  onOpenReceipt,
  onNavigateTab,
}: TodayTabProps) {
  const { isRtl } = useLanguage();

  const todayStr = getTodayDateStr();
  const tomorrowStr = getTomorrowDateStr();
  const yesterdaySchoolStr = getPastSchoolDayStr(1);
  const currentMonthKey = todayStr.slice(0, 7);

  const parentFirst = getParentFirstName(user) || (isRtl ? "والد صاحب" : "Parent");
  const childFirst = getChildFirstName(student) || student.name;

  // 1. Today's Attendance Status
  const todayAtt = useMemo(
    () => attendanceRecords.find((r) => r.date.slice(0, 10) === todayStr) || null,
    [attendanceRecords, todayStr]
  );
  const yesterdayAtt = useMemo(
    () => attendanceRecords.find((r) => r.date.slice(0, 10) === yesterdaySchoolStr) || null,
    [attendanceRecords, yesterdaySchoolStr]
  );
  const markedTime = extractMarkedTime(todayAtt?.remarks);
  const isTodayAbsent = todayAtt?.status === "ABSENT";

  // 2. Fees & Urgent Alerts
  const sortedFees = useMemo(() => sortAndDedupeFees(feeRecords), [feeRecords]);
  const dueOrPendingFee = useMemo(
    () =>
      sortedFees.find((f) => f.status !== "PAID") || sortedFees[0] || null,
    [sortedFees]
  );

  const feeDueStr = dueOrPendingFee
    ? computeFeeDueDate(dueOrPendingFee.month, dueOrPendingFee.year)
    : "";
  const feeDaysLeft = dueOrPendingFee ? getDaysUntilDue(feeDueStr, todayStr) : 99;

  const urgentItems = useMemo(() => {
    const items: { id: string; text: string; cta: string; onClick: () => void }[] = [];
    const readSet = new Set(readAnnouncementIds);

    const urgentNotice = announcements.find(
      (a) => a.priority === "URGENT" && !readSet.has(a.id)
    );
    if (urgentNotice) {
      items.push({
        id: `urg-${urgentNotice.id}`,
        text: isRtl ? `فوری اطلاع: ${urgentNotice.title}` : `Urgent Notice: ${urgentNotice.title}`,
        cta: isRtl ? "پڑھیں" : "Read notice",
        onClick: () => onNavigateTab("announcements"),
      });
    }

    if (
      yesterdayAtt?.status === "ABSENT" &&
      !(yesterdayAtt.remarks || "").toLowerCase().includes("leave")
    ) {
      items.push({
        id: "urg-yest-abs",
        text: isRtl
          ? `${childFirst} کل (${formatPkDate(yesterdaySchoolStr, true)}) غیر حاضر تھے — وجہ بتائیں`
          : `${childFirst} was absent yesterday (${formatPkDate(yesterdaySchoolStr, false)})`,
        cta: isRtl ? "وجہ بتائیں" : "Explain absence",
        onClick: () => onOpenExplainAbsence(yesterdaySchoolStr),
      });
    }

    if (dueOrPendingFee?.status === "UNPAID" && feeDaysLeft <= 5) {
      items.push({
        id: "urg-fee",
        text: isRtl
          ? `${translateMonthName(dueOrPendingFee.month, true)} کی فیس (${dueOrPendingFee.amount.toLocaleString()} روپے) واجب الادا ہے`
          : `${dueOrPendingFee.month} fee (PKR ${dueOrPendingFee.amount.toLocaleString()}) ${
              feeDaysLeft < 0
                ? "is past due"
                : feeDaysLeft === 0
                ? "is due today"
                : `due in ${feeDaysLeft} day(s)`
            }`,
        cta: isRtl ? "ابھی ادا کریں" : "Submit fee",
        onClick: () => onOpenPayModal(dueOrPendingFee),
      });
    }

    return items;
  }, [
    announcements,
    readAnnouncementIds,
    yesterdayAtt,
    yesterdaySchoolStr,
    dueOrPendingFee,
    feeDaysLeft,
    childFirst,
    isRtl,
    onNavigateTab,
    onOpenExplainAbsence,
    onOpenPayModal,
  ]);

  // 3. Now / Next Period + Pack Tonight
  const periodInfo = useMemo(() => {
    const todayKey = getJsWeekdayKey();
    const nowMin = new Date().getHours() * 60 + new Date().getMinutes();
    const todaySlots = todayKey
      ? classTimetable
          .filter((s) => s.day_of_week === todayKey)
          .sort((a, b) => {
            const pa = resolvePeriodForSlot(schoolPeriods, a);
            const pb = resolvePeriodForSlot(schoolPeriods, b);
            return timeToMinutes(pa?.start_time || a.start_time) - timeToMinutes(pb?.start_time || b.start_time);
          })
      : [];

    let nowSlot: TimetableSlot | null = null;
    let nextSlot: TimetableSlot | null = null;
    for (const s of todaySlots) {
      const p = resolvePeriodForSlot(schoolPeriods, s);
      const start = timeToMinutes(p?.start_time || s.start_time);
      const end = timeToMinutes(p?.end_time || s.end_time);
      if (nowMin >= start && nowMin < end && !nowSlot) nowSlot = s;
      else if (nowMin < start && !nextSlot) nextSlot = s;
    }

    const pack = getPackTonightBooks(classTimetable, schoolPeriods);
    return { nowSlot, nextSlot, todaySlots, pack };
  }, [classTimetable, schoolPeriods]);

  const schoolEndLabel = school?.end_time || "02:00 PM";

  // 4. Tonight's Homework Checklist (strictly Due Today + Tomorrow, never all-time assignments)
  const tonightHomework = useMemo(() => {
    return homeworkList.filter((hw) => {
      const due = (hw.due_date || hw.assigned_date || hw.created_at.slice(0, 10)).slice(0, 10);
      return due >= todayStr && due <= tomorrowStr;
    });
  }, [homeworkList, todayStr, tomorrowStr]);

  const tonightDoneCount = useMemo(
    () => tonightHomework.filter((hw) => completedHwIds.includes(hw.id)).length,
    [tonightHomework, completedHwIds]
  );
  const tonightTotal = tonightHomework.length;
  const tonightProgressPct =
    tonightTotal > 0 ? Math.round((tonightDoneCount / tonightTotal) * 100) : 100;

  // 5. Attendance Month Summary
  const monthAtt = useMemo(() => {
    const scoped = attendanceRecords.filter((r) => r.date.startsWith(currentMonthKey));
    const list = scoped.length > 0 ? scoped : attendanceRecords;
    const present = list.filter((r) => r.status === "PRESENT" || r.status === "LATE").length;
    const absent = list.filter((r) => r.status === "ABSENT").length;
    const leave = list.filter((r) => r.status === "LEAVE").length;
    const total = list.length;
    const pct = total > 0 ? Math.round((present / total) * 100) : 0;
    return { present, absent, leave, total, pct };
  }, [attendanceRecords, currentMonthKey]);

  // 7. Latest Notice + Latest Remark (Praise highlighted mint)
  const latestNotice = useMemo(
    () =>
      [...announcements].sort(
        (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
      )[0] || null,
    [announcements]
  );

  const latestRemark = useMemo(
    () =>
      [...studentReports].sort((a, b) => {
        const aPraise = a.rating === "EXCELLENT" || a.rating === "GOOD" ? 1 : 0;
        const bPraise = b.rating === "EXCELLENT" || b.rating === "GOOD" ? 1 : 0;
        if (aPraise !== bPraise) return bPraise - aPraise;
        return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
      })[0] || null,
    [studentReports]
  );

  // 8. Latest Exam Results Snapshot (NEVER aggregated across exam types)
  const latestExamGroup = useMemo(
    () => groupExamsByAssessment(examMarksList)[0] || null,
    [examMarksList]
  );

  const greetingHeadline = !todayAtt
    ? isRtl
      ? `السلام علیکم، ${parentFirst} — ${childFirst} کی آج کی حاضری ابھی باقی ہے`
      : `Assalam-o-Alaikum, ${parentFirst} — ${childFirst}'s attendance is pending`
    : isTodayAbsent
    ? isRtl
      ? `السلام علیکم، ${parentFirst} — ${childFirst} آج غیر حاضر ہیں`
      : `Assalam-o-Alaikum, ${parentFirst} — ${childFirst} is marked Absent today`
    : todayAtt.status === "LEAVE"
    ? isRtl
      ? `السلام علیکم، ${parentFirst} — ${childFirst} آج رخصت پر ہیں`
      : `Assalam-o-Alaikum, ${parentFirst} — ${childFirst} is on Leave today`
    : todayAtt.status === "LATE"
    ? isRtl
      ? `السلام علیکم، ${parentFirst} — ${childFirst} آج تاخیر سے پہنچے`
      : `Assalam-o-Alaikum, ${parentFirst} — ${childFirst} arrived Late today`
    : isRtl
    ? `السلام علیکم، ${parentFirst} — ${childFirst} آج حاضر ہیں ✓`
    : `Assalam-o-Alaikum, ${parentFirst} — ${childFirst} is Present today ✓`;

  const ringRadius = 18;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset = ringCircumference * (1 - tonightProgressPct / 100);

  return (
    <div className="space-y-4 sm:space-y-5">
      {/* 1. Greeting + Today's Attendance Status */}
      <Reveal index={0}>
        <SectionCard
          className={
            isTodayAbsent
              ? "bg-rose-50/70 border-rose-200"
              : "bg-gradient-to-br from-[#052E2B] via-[#064E3B] to-[#047857] text-white border-emerald-800/40"
          }
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-1.5 min-w-0">
              <p
                className={`text-xs font-bold uppercase tracking-[0.08em] ${
                  isTodayAbsent ? "text-rose-700" : "text-emerald-200"
                }`}
              >
                {formatFullWeekdayDate(todayStr, isRtl)}
              </p>
              <h1
                className={`text-xl sm:text-2xl font-extrabold leading-snug ${
                  isTodayAbsent ? "text-[#052E2B]" : "text-white"
                }`}
              >
                {greetingHeadline}
              </h1>
              <p
                className={`text-sm ${
                  isTodayAbsent ? "text-rose-800" : "text-emerald-100/90"
                }`}
              >
                {todayAtt
                  ? markedTime
                    ? isRtl
                      ? `${markedTime} پر حاضری درج ہوئی • ${studentClass?.name || student.class_name} (${student.section})`
                      : `Marked at ${markedTime} • ${studentClass?.name || student.class_name} (${student.section})`
                    : `${studentClass?.name || student.class_name} (${student.section})`
                  : isRtl
                  ? "کلاس ٹیچر کی حاضری لگنے پر یہاں وقت نظر آئے گا۔"
                  : "Attendance status will update as soon as roll-call is saved."}
              </p>
            </div>

            {isTodayAbsent && (
              <button
                type="button"
                onClick={() => onOpenExplainAbsence(todayStr)}
                className="w-full sm:w-auto px-5 py-3 min-h-[48px] rounded-full bg-rose-600 hover:bg-rose-700 text-white text-sm font-bold flex items-center justify-center gap-2 cursor-pointer flex-shrink-0"
              >
                <AlertTriangle className="w-4 h-4" />
                <span>{isRtl ? "غیر حاضری کی وجہ بتائیں" : "Explain absence"}</span>
              </button>
            )}
          </div>
        </SectionCard>
      </Reveal>

      {/* 2. Urgent Banner (Only when needed) */}
      {urgentItems.length > 0 && (
        <Reveal index={1}>
          <div className="rounded-3xl bg-amber-50 border border-amber-200 p-4 space-y-2.5">
            {urgentItems.map((u) => (
              <div
                key={u.id}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-2"
              >
                <div className="flex items-start gap-2.5 text-amber-950">
                  <AlertTriangle className="w-4 h-4 text-amber-700 mt-0.5 flex-shrink-0" />
                  <p className="text-sm font-bold">{u.text}</p>
                </div>
                <button
                  type="button"
                  onClick={u.onClick}
                  className="self-start sm:self-auto px-4 py-2 min-h-[44px] rounded-full bg-white border border-amber-300 text-xs font-bold text-amber-950 hover:bg-amber-100 cursor-pointer flex-shrink-0"
                >
                  {u.cta}
                </button>
              </div>
            ))}
          </div>
        </Reveal>
      )}

      {/* 3. Now / Next Period + Pack Tonight */}
      <Reveal index={2}>
        <SectionCard>
          <div className="flex items-center justify-between gap-2 mb-3">
            <Eyebrow>
              {periodInfo.nowSlot
                ? isRtl
                  ? "جاری پیریڈ"
                  : "IN CLASS NOW"
                : periodInfo.nextSlot
                ? isRtl
                  ? "اگلا پیریڈ"
                  : "NEXT PERIOD"
                : isRtl
                ? "آج کا اسکول ٹائم"
                : "SCHOOL TIMINGS & PACK TONIGHT"}
            </Eyebrow>
            <button
              type="button"
              onClick={() => onNavigateTab("timetable")}
              className="text-xs font-bold text-[#059669] inline-flex items-center gap-1 min-h-[44px] px-2 cursor-pointer"
            >
              <span>{isRtl ? "ٹائم ٹیبل" : "Timetable"}</span>
              <ChevronRight className="w-4 h-4 rtl:rotate-180" />
            </button>
          </div>

          <div className="space-y-3">
            {(() => {
              const slot = periodInfo.nowSlot || periodInfo.nextSlot;
              const p = slot ? resolvePeriodForSlot(schoolPeriods, slot) : null;
              if (slot && p) {
                return (
                  <div className="p-3.5 rounded-2xl bg-[#ECFDF5]/60 border border-emerald-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div>
                      <p className="text-base font-extrabold text-[#052E2B]">
                        {translateSubject(slot.subject, isRtl)}
                      </p>
                      <p className="text-xs text-[#5B6B66]">
                        {slot.teacher_name || classTeacherName} •{" "}
                        <span dir="ltr">
                          {formatTime12h(p.start_time)} – {formatTime12h(p.end_time)}
                        </span>
                      </p>
                    </div>
                    <span className="text-xs font-bold text-[#059669] inline-flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5" />
                      <span dir="ltr">
                        {isRtl ? `چھٹی: ${schoolEndLabel}` : `Dismissal ${schoolEndLabel}`}
                      </span>
                    </span>
                  </div>
                );
              }
              return (
                <div className="p-3.5 rounded-2xl bg-[#F6FAF8] border border-emerald-100 flex items-center justify-between gap-2 text-xs font-semibold text-[#5B6B66]">
                  <span>
                    {isRtl
                      ? "آج کے تدریسی پیریڈ مکمل ہو چکے ہیں"
                      : "School day sessions complete"}
                  </span>
                  <span dir="ltr" className="font-bold text-[#052E2B]">
                    {isRtl ? `اسکول وقت تا ${schoolEndLabel}` : `Ends ${schoolEndLabel}`}
                  </span>
                </div>
              );
            })()}

            {/* Pack Tonight */}
            {periodInfo.pack.subjects.length > 0 && (
              <div className="pt-1">
                <p className="text-xs font-bold text-[#052E2B] flex items-center gap-1.5 mb-2">
                  <Backpack className="w-4 h-4 text-[#059669]" />
                  <span>
                    {isRtl
                      ? `آج رات بیگ تیار کریں (${getDayLabel(periodInfo.pack.targetDay, true)} کی کتابیں):`
                      : `Pack tonight for ${getDayLabel(periodInfo.pack.targetDay, false)}:`}
                  </span>
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {periodInfo.pack.subjects.map((subj) => (
                    <span
                      key={subj}
                      className="px-3 py-1 rounded-full bg-[#ECFDF5] border border-emerald-200 text-xs font-semibold text-[#052E2B]"
                    >
                      {translateSubject(subj, isRtl)}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        </SectionCard>
      </Reveal>

      {/* 4. Homework Due Today / Tomorrow Checklist + Tonight Progress Ring */}
      <Reveal index={3}>
        <SectionCard>
          <div className="flex items-center justify-between gap-3 mb-3">
            <div>
              <Eyebrow className="mb-0.5">
                {isRtl ? "آج رات کا ہوم ورک" : "TONIGHT'S HOMEWORK"}
              </Eyebrow>
              <h2 className="text-base sm:text-lg font-extrabold text-[#052E2B]">
                {tonightTotal > 0
                  ? isRtl
                    ? `${tonightTotal} میں سے ${tonightDoneCount} مکمل`
                    : `${tonightDoneCount} of ${tonightTotal} for tonight`
                  : isRtl
                  ? "آج رات کوئی نیا ہوم ورک نہیں"
                  : "Nothing due tonight"}
              </h2>
            </div>

            <div className="flex items-center gap-2">
              {tonightTotal > 0 && (
                <div className="relative w-11 h-11 flex items-center justify-center">
                  <svg className="w-11 h-11 -rotate-90" viewBox="0 0 44 44">
                    <circle
                      cx="22"
                      cy="22"
                      r={ringRadius}
                      fill="none"
                      stroke="#D1FAE5"
                      strokeWidth="4"
                    />
                    <circle
                      cx="22"
                      cy="22"
                      r={ringRadius}
                      fill="none"
                      stroke="#059669"
                      strokeWidth="4"
                      strokeLinecap="round"
                      strokeDasharray={ringCircumference}
                      strokeDashoffset={ringOffset}
                    />
                  </svg>
                  <span className="absolute text-[11px] font-extrabold text-[#052E2B] tabular-nums">
                    {tonightProgressPct}%
                  </span>
                </div>
              )}

              <button
                type="button"
                onClick={() => onNavigateTab("homework")}
                className="text-xs font-bold text-[#059669] min-h-[44px] px-2 inline-flex items-center gap-1 cursor-pointer"
              >
                <span>{isRtl ? "سب دیکھیں" : "All"}</span>
                <ChevronRight className="w-4 h-4 rtl:rotate-180" />
              </button>
            </div>
          </div>

          {tonightHomework.length === 0 ? (
            <p className="text-sm text-[#5B6B66]">
              {isRtl
                ? "آج یا کل جمع کرانے والا کوئی ہوم ورک باقی نہیں۔"
                : "No assignments due today or tomorrow."}
            </p>
          ) : (
            <div className="space-y-2">
              {tonightHomework.map((hw) => {
                const done = completedHwIds.includes(hw.id);
                const due = (hw.due_date || hw.assigned_date || hw.created_at.slice(0, 10)).slice(
                  0,
                  10
                );
                const isDueToday = due <= todayStr;
                return (
                  <button
                    key={hw.id}
                    type="button"
                    onClick={() => onToggleHomework(hw.id)}
                    className={`w-full p-3.5 min-h-[56px] rounded-2xl border flex items-center gap-3 text-start transition-colors cursor-pointer ${
                      done
                        ? "bg-[#ECFDF5]/60 border-emerald-200"
                        : "bg-[#F6FAF8] border-emerald-100 hover:bg-[#ECFDF5]/40"
                    }`}
                  >
                    <span
                      className={`w-7 h-7 rounded-full border-2 flex items-center justify-center flex-shrink-0 transition-colors ${
                        done
                          ? "bg-[#059669] border-[#059669] text-white"
                          : "bg-white border-emerald-300"
                      }`}
                    >
                      {done && <Check className="w-4 h-4" />}
                    </span>

                    <div className="flex-1 min-w-0">
                      <p
                        className={`text-sm font-bold truncate ${
                          done ? "line-through text-[#5B6B66]" : "text-[#052E2B]"
                        }`}
                      >
                        {translateSubject(hw.subject, isRtl)} — {hw.title}
                      </p>
                      <p className="text-xs text-[#5B6B66]">
                        {isDueToday
                          ? isRtl
                            ? "آج آخری تاریخ"
                            : "Due today"
                          : isRtl
                          ? "کل آخری تاریخ"
                          : "Due tomorrow"}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </SectionCard>
      </Reveal>

      {/* 5 & 6. Attendance Mini-Card + Fee Card */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {/* 5. Attendance Mini-Card */}
        <Reveal index={4}>
          <SectionCard className="h-full flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between gap-2 mb-2">
                <Eyebrow>{isRtl ? "اس ماہ کی حاضری" : "ATTENDANCE THIS MONTH"}</Eyebrow>
                <CalendarCheck className="w-4 h-4 text-[#059669]" />
              </div>
              <div className="flex items-baseline gap-2 mb-3">
                <span className="text-3xl font-extrabold text-[#052E2B]">
                  <CountUp value={monthAtt.pct} suffix="%" />
                </span>
                <span className="text-xs text-[#5B6B66] tabular-nums">
                  ({monthAtt.present}/{monthAtt.total} {isRtl ? "دن" : "days"})
                </span>
              </div>
              <div className="flex flex-wrap gap-1.5 text-xs font-bold">
                <span className="px-2.5 py-1 rounded-full bg-[#ECFDF5] text-[#059669] tabular-nums">
                  {monthAtt.present} {isRtl ? "حاضر" : "Present"}
                </span>
                <span className="px-2.5 py-1 rounded-full bg-rose-50 text-rose-700 border border-rose-200 tabular-nums">
                  {monthAtt.absent} {isRtl ? "غیر حاضر" : "Absent"}
                </span>
                <span className="px-2.5 py-1 rounded-full bg-[#F6FAF8] border border-emerald-200 text-[#052E2B] tabular-nums">
                  {monthAtt.leave} {isRtl ? "رخصت" : "Leave"}
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => onNavigateTab("attendance")}
              className="mt-4 w-full py-2.5 min-h-[44px] rounded-full bg-[#F6FAF8] hover:bg-[#ECFDF5] border border-emerald-200 text-xs font-bold text-[#052E2B] inline-flex items-center justify-center gap-1 cursor-pointer"
            >
              <span>{isRtl ? "حاضری کیلنڈر دیکھیں" : "Open calendar"}</span>
              <ChevronRight className="w-3.5 h-3.5 rtl:rotate-180" />
            </button>
          </SectionCard>
        </Reveal>

        {/* 6. Fee Card */}
        <Reveal index={5}>
          <SectionCard className="h-full flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between gap-2 mb-2">
                <Eyebrow>{isRtl ? "فیس کی صورتحال" : "SCHOOL FEE"}</Eyebrow>
                <CreditCard className="w-4 h-4 text-[#059669]" />
              </div>

              {dueOrPendingFee ? (
                <>
                  <div className="flex flex-wrap items-center gap-2 mb-1">
                    <p className="text-2xl font-extrabold text-[#052E2B] tabular-nums" dir="ltr">
                      PKR {(dueOrPendingFee.amount || 0).toLocaleString()}
                    </p>
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-xs font-bold border ${
                        dueOrPendingFee.status === "PAID"
                          ? "bg-[#ECFDF5] border-emerald-200 text-[#059669]"
                          : dueOrPendingFee.status === "PENDING_VERIFICATION"
                          ? "bg-amber-50 border-amber-200 text-amber-900"
                          : "bg-rose-50 border-rose-200 text-rose-700"
                      }`}
                    >
                      {humanizeFeeStatus(dueOrPendingFee.status, isRtl)}
                    </span>
                  </div>
                  <p className="text-xs text-[#5B6B66]">
                    {translateMonthName(dueOrPendingFee.month, isRtl)} {dueOrPendingFee.year} •{" "}
                    {isRtl ? "آخری تاریخ:" : "Due"} {formatPkDate(feeDueStr, isRtl)}
                  </p>
                </>
              ) : (
                <p className="text-sm text-[#5B6B66]">
                  {isRtl ? "ابھی کوئی فیس واؤچر موجود نہیں" : "No fee invoice issued yet."}
                </p>
              )}
            </div>

            {dueOrPendingFee && (
              <div className="mt-4">
                {dueOrPendingFee.status === "UNPAID" || dueOrPendingFee.status === "REJECTED" ? (
                  <button
                    type="button"
                    onClick={() => onOpenPayModal(dueOrPendingFee)}
                    className="w-full py-2.5 min-h-[48px] rounded-full bg-[#059669] hover:bg-[#047857] text-white text-xs font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <span>
                      {isRtl ? "فیس ادا / جمع کروائیں" : "Pay / Submit payment"}
                    </span>
                    <ArrowRight className="w-3.5 h-3.5 rtl:rotate-180" />
                  </button>
                ) : dueOrPendingFee.status === "PAID" ? (
                  <button
                    type="button"
                    onClick={() => onOpenReceipt(dueOrPendingFee)}
                    className="w-full py-2.5 min-h-[44px] rounded-full bg-[#ECFDF5] hover:bg-emerald-100 border border-emerald-200 text-xs font-bold text-[#059669] cursor-pointer"
                  >
                    {isRtl ? "رسید دیکھیں" : "View receipt"}
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => onNavigateTab("fees")}
                    className="w-full py-2.5 min-h-[44px] rounded-full bg-amber-50 hover:bg-amber-100 border border-amber-200 text-xs font-bold text-amber-950 cursor-pointer"
                  >
                    {isRtl ? "تصدیق کا اسٹیٹس دیکھیں" : "Track verification"}
                  </button>
                )}
              </div>
            )}
          </SectionCard>
        </Reveal>
      </div>

      {/* 7. Latest Notice + Latest Teacher Remark (Praise first, mint highlight) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Reveal index={6}>
          <SectionCard className="h-full flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between gap-2 mb-2">
                <Eyebrow>{isRtl ? "تازہ ترین اطلاع" : "LATEST NOTICE"}</Eyebrow>
                <Megaphone className="w-4 h-4 text-[#059669]" />
              </div>
              {latestNotice ? (
                <>
                  <h3 className="text-sm font-extrabold text-[#052E2B] line-clamp-1">
                    {latestNotice.title}
                  </h3>
                  <p className="text-xs text-[#5B6B66] line-clamp-2 mt-1 leading-relaxed">
                    {latestNotice.content}
                  </p>
                </>
              ) : (
                <p className="text-xs text-[#5B6B66]">
                  {isRtl ? "ابھی کوئی اطلاع نہیں۔" : "No school notices posted."}
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={() => onNavigateTab("announcements")}
              className="mt-3 text-xs font-bold text-[#059669] inline-flex items-center gap-1 min-h-[40px] cursor-pointer self-start"
            >
              <span>{isRtl ? "تمام اطلاعات" : "View notices"}</span>
              <ChevronRight className="w-3.5 h-3.5 rtl:rotate-180" />
            </button>
          </SectionCard>
        </Reveal>

        <Reveal index={7}>
          <SectionCard
            className={`h-full flex flex-col justify-between ${
              latestRemark &&
              (latestRemark.rating === "EXCELLENT" || latestRemark.rating === "GOOD")
                ? "bg-[#ECFDF5]/60 border-emerald-200"
                : latestRemark
                ? "bg-amber-50/50 border-amber-200"
                : ""
            }`}
          >
            <div>
              <div className="flex items-center justify-between gap-2 mb-2">
                <Eyebrow>{isRtl ? "استاد کا مشاہدہ" : "TEACHER REMARK"}</Eyebrow>
                <Star className="w-4 h-4 text-[#059669]" />
              </div>
              {latestRemark ? (
                <>
                  <h3 className="text-sm font-extrabold text-[#052E2B]">
                    {latestRemark.teacher_name || classTeacherName}
                  </h3>
                  <p className="text-xs text-[#5B6B66] line-clamp-2 mt-1 leading-relaxed">
                    {latestRemark.remarks}
                  </p>
                </>
              ) : (
                <p className="text-xs text-[#5B6B66]">
                  {isRtl ? "ابھی کوئی مشاہدہ درج نہیں۔" : "No teacher remarks yet."}
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={() => onNavigateTab("reports")}
              className="mt-3 text-xs font-bold text-[#059669] inline-flex items-center gap-1 min-h-[40px] cursor-pointer self-start"
            >
              <span>{isRtl ? "تمام آراء" : "View remarks"}</span>
              <ChevronRight className="w-3.5 h-3.5 rtl:rotate-180" />
            </button>
          </SectionCard>
        </Reveal>
      </div>

      {/* 8. Results Snapshot (Latest Exam ONLY — never aggregated across exam types) */}
      <Reveal index={8}>
        <SectionCard>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-1">
              <Eyebrow>{isRtl ? "حالیہ امتحانی نتیجہ" : "LATEST RESULTS SNAPSHOT"}</Eyebrow>
              {latestExamGroup ? (
                <div className="flex flex-wrap items-baseline gap-2.5">
                  <span className="text-2xl font-extrabold text-[#052E2B] tabular-nums">
                    {latestExamGroup.pct}%
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full bg-[#ECFDF5] border border-emerald-200 text-[#059669] text-xs font-bold">
                    {isRtl ? `گریڈ ${latestExamGroup.grade}` : `Grade ${latestExamGroup.grade}`}
                  </span>
                  <span className="text-xs font-semibold text-[#5B6B66]">
                    {latestExamGroup.examName} ({latestExamGroup.totalObtained}/
                    {latestExamGroup.totalPossible})
                  </span>
                </div>
              ) : (
                <p className="text-sm text-[#5B6B66]">
                  {isRtl ? "ابھی کوئی امتحانی نتیجہ جاری نہیں ہوا۔" : "No exam results posted yet."}
                </p>
              )}
            </div>

            <button
              type="button"
              onClick={() => onNavigateTab("exams")}
              className="w-full sm:w-auto px-5 py-2.5 min-h-[48px] rounded-full bg-[#F6FAF8] hover:bg-[#ECFDF5] border border-emerald-200 text-xs font-bold text-[#052E2B] inline-flex items-center justify-center gap-1.5 cursor-pointer flex-shrink-0"
            >
              <Award className="w-4 h-4 text-[#059669]" />
              <span>{isRtl ? "رپورٹ کارڈ دیکھیں" : "View Report Card"}</span>
            </button>
          </div>
        </SectionCard>
      </Reveal>

      {/* 9. Message Class Teacher CTA */}
      <Reveal index={9}>
        <button
          type="button"
          onClick={() => onNavigateTab("chat")}
          className="w-full p-4 sm:p-5 min-h-[56px] rounded-3xl bg-[#059669] hover:bg-[#047857] text-white shadow-sm flex items-center justify-between gap-3 transition-colors cursor-pointer"
        >
          <span className="flex items-center gap-3 text-start">
            <span className="w-10 h-10 rounded-full bg-white/15 flex items-center justify-center flex-shrink-0">
              <MessageSquare className="w-5 h-5" />
            </span>
            <span>
              <span className="block text-sm sm:text-base font-extrabold">
                {isRtl ? `${classTeacherName} کو پیغام بھیجیں` : `Message ${classTeacherName}`}
              </span>
              <span className="block text-xs text-emerald-100">
                {isRtl
                  ? "اساتذہ اسکول کے اوقات کار میں جواب دیتے ہیں"
                  : "Teachers reply during school hours"}
              </span>
            </span>
          </span>
          <ArrowRight className="w-5 h-5 flex-shrink-0 rtl:rotate-180" />
        </button>
      </Reveal>
    </div>
  );
}
