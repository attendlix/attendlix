"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  CalendarCheck,
  ChevronLeft,
  ChevronRight,
  Clock,
  AlertTriangle,
  Lock,
  CheckCircle2,
  Send,
} from "lucide-react";
import { AttendanceRecord, AttendanceStatus, Student, User } from "@/lib/types";
import {
  addPrivateLeaveNote,
  getTodayDateStr,
} from "@/lib/store";
import { useLanguage } from "@/context/LanguageContext";
import { useNotifications } from "@/context/NotificationContext";
import {
  CountUp,
  EmptyState,
  Eyebrow,
  ModalShell,
  Reveal,
  SectionCard,
  SlidingTabs,
} from "@/components/principal/ui";
import {
  extractMarkedTime,
  formatPkDate,
  getPrivateLeaveNotes,
  translateMonthName,
} from "@/lib/studentData";

interface AttendanceTabProps {
  user: User;
  student: Student;
  attendanceRecords: AttendanceRecord[];
  initialExplainDate?: string | null;
  onConsumeExplainDate?: () => void;
  onLeaveSubmitted: () => void;
  onShowToast: (message: string) => void;
}

export default function AttendanceTab({
  user,
  student,
  attendanceRecords,
  initialExplainDate,
  onConsumeExplainDate,
  onLeaveSubmitted,
  onShowToast,
}: AttendanceTabProps) {
  const { isRtl } = useLanguage();
  const { notify } = useNotifications();

  const [monthKey, setMonthKey] = useState<string>(() => getTodayDateStr().slice(0, 7));
  const [statusFilter, setStatusFilter] = useState<"ALL" | AttendanceStatus>("ALL");
  const [selectedDate, setSelectedDate] = useState<string>(() => getTodayDateStr());
  const [leaveModalOpen, setLeaveModalOpen] = useState(false);
  const [leaveDate, setLeaveDate] = useState<string>(() => getTodayDateStr());
  const [leaveReason, setLeaveReason] = useState("Sick / Medical");
  const [leaveNote, setLeaveNote] = useState("");

  useEffect(() => {
    if (!initialExplainDate) return;
    setLeaveDate(initialExplainDate);
    setLeaveReason("Sick / Medical");
    setLeaveModalOpen(true);
    onConsumeExplainDate?.();
  }, [initialExplainDate, onConsumeExplainDate]);

  // Dedupe to one record per school day cleanly
  const dedupedRecords = useMemo(() => {
    const byDate = new Map<string, AttendanceRecord>();
    attendanceRecords.forEach((r) => {
      const d = r.date.slice(0, 10);
      if (!byDate.has(d)) byDate.set(d, r);
    });
    return Array.from(byDate.values()).sort((a, b) => b.date.localeCompare(a.date));
  }, [attendanceRecords]);

  const byDateMap = useMemo(() => {
    const map = new Map<string, AttendanceRecord>();
    dedupedRecords.forEach((r) => map.set(r.date.slice(0, 10), r));
    return map;
  }, [dedupedRecords]);

  const monthRecords = useMemo(
    () => dedupedRecords.filter((r) => r.date.startsWith(monthKey)),
    [dedupedRecords, monthKey]
  );

  const monthSummary = useMemo(() => {
    const list = monthRecords;
    const present = list.filter((r) => r.status === "PRESENT").length;
    const late = list.filter((r) => r.status === "LATE").length;
    const absent = list.filter((r) => r.status === "ABSENT").length;
    const leave = list.filter((r) => r.status === "LEAVE").length;
    const total = list.length;
    const pct = total > 0 ? Math.round(((present + late) / total) * 100) : 0;
    return { present, late, absent, leave, total, pct };
  }, [monthRecords]);

  const filteredRecords = useMemo(() => {
    const base = monthRecords.length > 0 ? monthRecords : dedupedRecords;
    if (statusFilter === "ALL") return base;
    return base.filter((r) => r.status === statusFilter);
  }, [monthRecords, dedupedRecords, statusFilter]);

  const privateLeaveNotes = useMemo(
    () => getPrivateLeaveNotes(user.school_id, student.id, dedupedRecords),
    [user.school_id, student.id, dedupedRecords]
  );

  const calendarCells = useMemo(() => {
    const [yr, mo] = monthKey.split("-").map(Number);
    if (!yr || !mo) return [];
    const first = new Date(yr, mo - 1, 1);
    const daysCount = new Date(yr, mo, 0).getDate();
    const startOffset = (first.getDay() + 6) % 7;

    const cells: { day: number | null; dateStr?: string; rec?: AttendanceRecord }[] = [];
    for (let i = 0; i < startOffset; i++) cells.push({ day: null });
    for (let d = 1; d <= daysCount; d++) {
      const dateStr = `${yr}-${String(mo).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
      cells.push({ day: d, dateStr, rec: byDateMap.get(dateStr) });
    }
    return cells;
  }, [monthKey, byDateMap]);

  const shiftMonth = (delta: number) => {
    const [yr, mo] = monthKey.split("-").map(Number);
    const next = new Date(yr, mo - 1 + delta, 1);
    setMonthKey(`${next.getFullYear()}-${String(next.getMonth() + 1).padStart(2, "0")}`);
  };

  const monthHeading = useMemo(() => {
    const [yr, mo] = monthKey.split("-").map(Number);
    const d = new Date(yr, mo - 1, 1);
    const enMonth = d.toLocaleDateString("en-US", { month: "long" });
    return `${translateMonthName(enMonth, isRtl)} ${yr}`;
  }, [monthKey, isRtl]);

  const handleSubmitLeave = (e: React.FormEvent) => {
    e.preventDefault();
    addPrivateLeaveNote({
      school_id: user.school_id,
      student_id: student.id,
      student_name: student.name,
      roll_no: student.roll_no,
      date: leaveDate,
      reason: leaveReason,
      details: leaveNote.trim(),
      submitted_by: user.name,
    });

    notify({
      title: "Leave Note Sent to Class Teacher",
      title_ur: "رخصت کا نوٹ کلاس ٹیچر کو بھیج دیا گیا",
      message: `Leave note for ${formatPkDate(leaveDate, false)} (${leaveReason}) sent to class teacher.`,
      message_ur: `${formatPkDate(leaveDate, true)} کی رخصت کا نوٹ کلاس ٹیچر کو بھیج دیا گیا۔`,
      type: "SUCCESS",
      category: "ATTENDANCE",
      target_role: "STUDENT_PARENT",
      target_user_id: user.id,
      initialRead: true,
      showToast: false,
    });

    setLeaveModalOpen(false);
    setLeaveNote("");
    onLeaveSubmitted();
    onShowToast(
      isRtl ? "رخصت کا نوٹ کلاس ٹیچر کو بھیج دیا گیا ✓" : "Leave note sent to class teacher ✓"
    );
  };

  const statusBadge = (status: AttendanceStatus) => {
    switch (status) {
      case "PRESENT":
        return {
          text: isRtl ? "حاضر" : "Present",
          cls: "bg-[#ECFDF5] border-emerald-200 text-[#059669]",
        };
      case "LATE":
        return {
          text: isRtl ? "تاخیر" : "Late",
          cls: "bg-amber-50 border-amber-200 text-amber-900",
        };
      case "ABSENT":
        return {
          text: isRtl ? "غیر حاضر" : "Absent",
          cls: "bg-rose-50 border-rose-200 text-rose-700",
        };
      case "LEAVE":
      default:
        return {
          text: isRtl ? "رخصت" : "Leave",
          cls: "bg-[#F6FAF8] border-emerald-200 text-[#052E2B]",
        };
    }
  };

  return (
    <div className="space-y-4 sm:space-y-5">
      {/* Header Summary Card */}
      <Reveal index={0}>
        <SectionCard>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1.5">
              <Eyebrow>{monthHeading}</Eyebrow>
              <div className="flex flex-wrap items-baseline gap-3">
                <h1 className="text-3xl font-extrabold text-[#052E2B]">
                  <CountUp value={monthSummary.pct} suffix="%" />
                </h1>
                <div className="flex flex-wrap gap-1.5 text-xs font-bold tabular-nums">
                  <span className="px-2.5 py-1 rounded-full bg-[#ECFDF5] text-[#059669]">
                    {monthSummary.present} {isRtl ? "حاضر" : "Present"}
                  </span>
                  <span className="px-2.5 py-1 rounded-full bg-amber-50 border border-amber-200 text-amber-900">
                    {monthSummary.late} {isRtl ? "تاخیر" : "Late"}
                  </span>
                  <span className="px-2.5 py-1 rounded-full bg-rose-50 border border-rose-200 text-rose-700">
                    {monthSummary.absent} {isRtl ? "غیر حاضر" : "Absent"}
                  </span>
                  <span className="px-2.5 py-1 rounded-full bg-[#F6FAF8] border border-emerald-200 text-[#052E2B]">
                    {monthSummary.leave} {isRtl ? "رخصت" : "Leave"}
                  </span>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                setLeaveDate(getTodayDateStr());
                setLeaveModalOpen(true);
              }}
              className="w-full sm:w-auto px-5 py-2.5 min-h-[48px] rounded-full bg-[#059669] hover:bg-[#047857] text-white text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <Send className="w-4 h-4" />
              <span>{isRtl ? "رخصت / عذر بھیجیں" : "Submit Leave Note"}</span>
            </button>
          </div>
        </SectionCard>
      </Reveal>

      {/* Month Calendar Heatmap */}
      <Reveal index={1}>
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
              {monthHeading}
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
            {calendarCells.map((cell, i) => {
              if (!cell.day || !cell.dateStr) {
                return <div key={`empty-${i}`} className="h-11 rounded-2xl" />;
              }
              const status = cell.rec?.status;
              const isSelected = cell.dateStr === selectedDate;
              const cls =
                status === "PRESENT"
                  ? "bg-[#ECFDF5] border-emerald-300 text-[#052E2B]"
                  : status === "LATE"
                  ? "bg-amber-50 border-amber-300 text-amber-950"
                  : status === "ABSENT"
                  ? "bg-rose-50 border-rose-300 text-rose-800"
                  : status === "LEAVE"
                  ? "bg-emerald-50 border-emerald-200 text-[#059669]"
                  : "bg-[#F6FAF8] border-emerald-100/70 text-[#5B6B66]";

              return (
                <button
                  key={cell.dateStr}
                  type="button"
                  onClick={() => setSelectedDate(cell.dateStr!)}
                  className={`h-11 rounded-2xl border flex flex-col items-center justify-center text-xs font-bold tabular-nums cursor-pointer ${cls} ${
                    isSelected ? "ring-2 ring-[#059669] ring-offset-1" : ""
                  }`}
                >
                  <span>{cell.day}</span>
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
        </SectionCard>
      </Reveal>

      {/* Sliding Filter Pills */}
      <Reveal index={2}>
        <div className="overflow-x-auto scrollbar-none pb-1">
          <SlidingTabs
            layoutId="studentAttendanceFilterTabs"
            value={statusFilter}
            onChange={setStatusFilter}
            options={[
              { value: "ALL", label: isRtl ? "تمام دن" : "All Days", count: monthRecords.length || dedupedRecords.length },
              { value: "PRESENT", label: isRtl ? "حاضر" : "Present", count: monthSummary.present },
              { value: "ABSENT", label: isRtl ? "غیر حاضر" : "Absent", count: monthSummary.absent },
              { value: "LATE", label: isRtl ? "تاخیر" : "Late", count: monthSummary.late },
              { value: "LEAVE", label: isRtl ? "رخصت" : "Leave", count: monthSummary.leave },
            ]}
          />
        </div>
      </Reveal>

      {/* Daily Attendance List with Provenance & Explain Absence */}
      <div className="space-y-2.5">
        {filteredRecords.length === 0 ? (
          <EmptyState
            icon={<CalendarCheck className="w-6 h-6" />}
            title={isRtl ? "کوئی حاضری ریکارڈ نہیں" : "No attendance entries"}
            description={
              isRtl
                ? "منتخب کردہ مہینے یا فلٹر میں کوئی اندراج موجود نہیں۔"
                : "No records match the selected month or filter."
            }
          />
        ) : (
          filteredRecords.map((rec) => {
            const badge = statusBadge(rec.status);
            const markedTime = extractMarkedTime(rec.remarks);
            const markedBy = rec.marked_by || (isRtl ? "کلاس ٹیچر" : "Class Teacher");

            return (
              <SectionCard key={rec.id} padding="p-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-extrabold text-[#052E2B]">
                        {formatPkDate(rec.date, isRtl)}
                      </span>
                      <span className={`px-2.5 py-0.5 rounded-full border text-xs font-bold ${badge.cls}`}>
                        {badge.text}
                      </span>
                    </div>
                    <p className="text-xs text-[#5B6B66] flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5 text-[#059669] flex-shrink-0" />
                      <span>
                        {markedTime
                          ? isRtl
                            ? `${markedTime} پر ${markedBy} نے درج کی`
                            : `Marked ${markedTime} by ${markedBy}`
                          : isRtl
                          ? `${markedBy} نے درج کی`
                          : `Marked by ${markedBy}`}
                      </span>
                    </p>
                  </div>

                  {rec.status === "ABSENT" && (
                    <button
                      type="button"
                      onClick={() => {
                        setLeaveDate(rec.date.slice(0, 10));
                        setLeaveReason("Sick / Medical");
                        setLeaveModalOpen(true);
                      }}
                      className="self-start sm:self-auto px-4 py-2 min-h-[44px] rounded-full bg-rose-50 hover:bg-rose-100 border border-rose-200 text-xs font-bold text-rose-700 inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <AlertTriangle className="w-3.5 h-3.5" />
                      <span>{isRtl ? "غیر حاضری کی وجہ بتائیں" : "Explain absence"}</span>
                    </button>
                  )}
                </div>
              </SectionCard>
            );
          })
        )}
      </div>

      {/* Private Leave Requests List (Never shown in Messages chat thread) */}
      <Reveal index={3}>
        <SectionCard>
          <div className="flex items-center justify-between gap-2 mb-3">
            <div className="flex items-center gap-2">
              <Lock className="w-4 h-4 text-[#059669]" />
              <Eyebrow>{isRtl ? "نجی رخصت کی فہرست" : "PRIVATE LEAVE NOTES"}</Eyebrow>
            </div>
            <span className="text-xs text-[#5B6B66]">
              {isRtl ? "صرف کلاس ٹیچر کے ساتھ" : "Private with teacher"}
            </span>
          </div>

          {privateLeaveNotes.length === 0 ? (
            <p className="text-xs text-[#5B6B66]">
              {isRtl
                ? "آپ نے ابھی تک کوئی رخصت یا غیر حاضری کا نوٹ نہیں بھیجا۔"
                : "No private leave notes submitted yet."}
            </p>
          ) : (
            <div className="space-y-2.5">
              {privateLeaveNotes.map((item) => (
                <div
                  key={item.id}
                  className="p-3.5 rounded-2xl bg-[#F6FAF8] border border-emerald-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                >
                  <div className="min-w-0 space-y-0.5">
                    <p className="text-sm font-bold text-[#052E2B]">
                      {formatPkDate(item.date, isRtl)} • {item.reason}
                    </p>
                    {item.details && (
                      <p className="text-xs text-[#5B6B66] line-clamp-2">{item.details}</p>
                    )}
                  </div>

                  <span
                    className={`self-start sm:self-auto px-3 py-1 rounded-full text-xs font-bold border flex-shrink-0 inline-flex items-center gap-1 ${
                      item.status === "MARKED_LEAVE"
                        ? "bg-[#ECFDF5] border-emerald-200 text-[#059669]"
                        : "bg-white border-emerald-200 text-[#052E2B]"
                    }`}
                  >
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#059669]" />
                    <span>
                      {item.status === "MARKED_LEAVE"
                        ? isRtl
                          ? "رجسٹر میں رخصت درج ہو گئی"
                          : "Marked Leave in register"
                        : isRtl
                        ? "کلاس ٹیچر کو بھیج دیا گیا"
                        : "Sent to class teacher"}
                    </span>
                  </span>
                </div>
              ))}
            </div>
          )}
        </SectionCard>
      </Reveal>

      {/* Private Leave / Explain Absence Modal */}
      <ModalShell
        open={leaveModalOpen}
        onClose={() => setLeaveModalOpen(false)}
        eyebrow={isRtl ? "نجی اطلاع برائے کلاس ٹیچر" : "PRIVATE LEAVE NOTE"}
        title={isRtl ? "رخصت یا غیر حاضری کی وجہ" : "Explain Absence / Leave Note"}
        maxWidth="max-w-md"
      >
        <form onSubmit={handleSubmitLeave} className="space-y-4">
          <div className="p-3 rounded-2xl bg-[#ECFDF5] border border-emerald-200 text-xs text-[#052E2B] flex items-center gap-2">
            <Lock className="w-4 h-4 text-[#059669] flex-shrink-0" />
            <span>
              {isRtl
                ? "یہ تفصیلات نجی رہتی ہیں اور صرف کلاس ٹیچر کو حاضری رجسٹر کے لیے بھیجی جاتی ہیں۔"
                : "Medical/personal details stay private inside your Leave Notes record and are shared with the class teacher only."}
            </span>
          </div>

          <div>
            <label className="block text-xs font-bold text-[#052E2B] mb-1">
              {isRtl ? "تاریخ" : "Date"}
            </label>
            <input
              type="date"
              required
              value={leaveDate}
              onChange={(e) => setLeaveDate(e.target.value)}
              className="w-full px-4 py-2.5 min-h-[48px] rounded-2xl bg-[#F6FAF8] border border-emerald-200 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-[#052E2B] mb-1">
              {isRtl ? "وجہ" : "Reason"}
            </label>
            <select
              value={leaveReason}
              onChange={(e) => setLeaveReason(e.target.value)}
              className="w-full px-4 py-2.5 min-h-[48px] rounded-2xl bg-[#F6FAF8] border border-emerald-200 text-sm font-semibold"
            >
              <option value="Sick / Medical">{isRtl ? "بیماری / طبی عذر" : "Sick / Medical"}</option>
              <option value="Family Event">{isRtl ? "خاندانی تقریب" : "Family Event"}</option>
              <option value="Urgent Home Matter">{isRtl ? "گھریلو ضروری کام" : "Urgent Home Matter"}</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-[#052E2B] mb-1">
              {isRtl ? "مختصر تفصیل (اختیاری)" : "Brief Details (Optional)"}
            </label>
            <textarea
              rows={3}
              value={leaveNote}
              onChange={(e) => setLeaveNote(e.target.value)}
              placeholder={
                isRtl
                  ? "مثال: ڈاکٹر نے ایک دن آرام کا مشورہ دیا ہے"
                  : "e.g., Seasonal viral fever, returning tomorrow"
              }
              className="w-full px-4 py-3 rounded-2xl bg-[#F6FAF8] border border-emerald-200 text-sm"
            />
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setLeaveModalOpen(false)}
              className="px-5 py-2.5 min-h-[48px] rounded-full border border-emerald-200 text-sm font-bold text-[#052E2B] cursor-pointer"
            >
              {isRtl ? "منسوخ" : "Cancel"}
            </button>
            <button
              type="submit"
              className="px-6 py-2.5 min-h-[48px] rounded-full bg-[#059669] hover:bg-[#047857] text-white text-sm font-extrabold cursor-pointer"
            >
              {isRtl ? "کلاس ٹیچر کو بھیجیں" : "Send Leave Note"}
            </button>
          </div>
        </form>
      </ModalShell>
    </div>
  );
}
