"use client";

import React, { useMemo, useState } from "react";
import {
  Clock,
  Coffee,
  Backpack,
  CalendarDays,
  BookOpen,
  Sparkles,
} from "lucide-react";
import {
  Announcement,
  DayOfWeek,
  School,
  SchoolPeriod,
  Student,
  TimetableSlot,
} from "@/lib/types";
import {
  DAYS_ORDER,
  formatTime12h,
  resolvePeriodForSlot,
  timeToMinutes,
} from "@/lib/store";
import { useLanguage } from "@/context/LanguageContext";
import { EmptyState, Eyebrow, Reveal, SectionCard, SlidingTabs } from "@/components/principal/ui";
import {
  getDayLabel,
  getJsWeekdayKey,
  getPackTonightBooks,
  translateSubject,
} from "@/lib/studentData";

interface TimetableTabProps {
  student: Student;
  classLabel: string;
  school: School | null;
  classTimetable: TimetableSlot[];
  schoolPeriods: SchoolPeriod[];
  announcements: Announcement[];
  onOpenTeacherModal: (teacherId?: string, teacherName?: string) => void;
}

export default function TimetableTab({
  classLabel,
  school,
  classTimetable,
  schoolPeriods,
  announcements,
  onOpenTeacherModal,
}: TimetableTabProps) {
  const { isRtl } = useLanguage();
  const todayKey = useMemo(() => getJsWeekdayKey(), []);
  const [viewMode, setViewMode] = useState<"daily" | "pack">("daily");
  const [selectedDay, setSelectedDay] = useState<DayOfWeek>(() => todayKey || "MON");

  const packInfo = useMemo(
    () => getPackTonightBooks(classTimetable, schoolPeriods),
    [classTimetable, schoolPeriods]
  );

  const examWeekNotice = useMemo(
    () =>
      announcements.find(
        (a) =>
          a.title.toLowerCase().includes("exam") ||
          a.title.toLowerCase().includes("datesheet") ||
          a.title.toLowerCase().includes("closure")
      ) || null,
    [announcements]
  );

  const nowMinutes = new Date().getHours() * 60 + new Date().getMinutes();

  const timelineRows = useMemo(() => {
    const daySlots = classTimetable
      .filter((s) => s.day_of_week === selectedDay)
      .sort((a, b) => {
        const pa = resolvePeriodForSlot(schoolPeriods, a);
        const pb = resolvePeriodForSlot(schoolPeriods, b);
        return (
          timeToMinutes(pa?.start_time || a.start_time) -
          timeToMinutes(pb?.start_time || b.start_time)
        );
      });

    if (daySlots.length === 0) return [];

    type Row =
      | {
          kind: "SLOT";
          id: string;
          label: string;
          start: string;
          end: string;
          slot: TimetableSlot;
        }
      | {
          kind: "BREAK";
          id: string;
          label: string;
          start: string;
          end: string;
        };

    if (schoolPeriods.length === 0) {
      return daySlots.map((slot, idx) => ({
        kind: "SLOT" as const,
        id: slot.id,
        label: slot.period_label || `Period ${idx + 1}`,
        start: slot.start_time,
        end: slot.end_time,
        slot,
      }));
    }

    const sortedPeriods = [...schoolPeriods].sort(
      (a, b) => timeToMinutes(a.start_time) - timeToMinutes(b.start_time)
    );
    const rows: Row[] = [];
    const usedIds = new Set<string>();
    let teachingCount = 0;

    sortedPeriods.forEach((p) => {
      if (p.type !== "TEACHING") {
        rows.push({
          kind: "BREAK",
          id: `brk-${p.id}`,
          label: isRtl && p.label_ur ? p.label_ur : p.label,
          start: p.start_time,
          end: p.end_time,
        });
        return;
      }
      teachingCount += 1;
      const match = daySlots.find((s) => {
        if (usedIds.has(s.id)) return false;
        const resolved = resolvePeriodForSlot(schoolPeriods, s);
        return s.period_id === p.id || resolved?.start_time === p.start_time;
      });
      if (match) {
        usedIds.add(match.id);
        rows.push({
          kind: "SLOT",
          id: match.id,
          label: isRtl && p.label_ur ? p.label_ur : p.label,
          start: p.start_time,
          end: p.end_time,
          slot: match,
        });
      }
    });

    daySlots
      .filter((s) => !usedIds.has(s.id))
      .forEach((s) => {
        teachingCount += 1;
        const fallbackLabel = s.period_label
          ? isRtl
            ? s.period_label.replace(/^Period/i, "پیریڈ")
            : s.period_label
          : isRtl
          ? `پیریڈ ${teachingCount}`
          : `Period ${teachingCount}`;
        rows.push({
          kind: "SLOT",
          id: s.id,
          label: fallbackLabel,
          start: s.start_time,
          end: s.end_time,
          slot: s,
        });
      });

    return rows;
  }, [classTimetable, schoolPeriods, selectedDay, isRtl]);

  return (
    <div className="space-y-4 sm:space-y-5">
      {/* Header + Mode Switch */}
      <Reveal index={0}>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <Eyebrow className="mb-1">
              {classLabel} • <span dir="ltr">{school?.start_time || "08:00 AM"} – {school?.end_time || "02:00 PM"}</span>
            </Eyebrow>
            <h1 className="text-2xl font-extrabold text-[#052E2B]">
              {isRtl ? "ہفتہ وار ٹائم ٹیبل" : "Timetable"}
            </h1>
          </div>

          <SlidingTabs
            layoutId="studentTimetableViewMode"
            value={viewMode}
            onChange={setViewMode}
            options={[
              { value: "daily", label: isRtl ? "روزانہ پیریڈز" : "Daily Schedule" },
              { value: "pack", label: isRtl ? "کل کا بیگ" : "Pack Tonight" },
            ]}
          />
        </div>
      </Reveal>

      {/* Active Notice if Exam Week / Holiday Alert */}
      {examWeekNotice && (
        <Reveal index={1}>
          <div className="px-4 py-3 rounded-2xl bg-amber-50/70 border border-amber-200 text-xs font-semibold text-amber-950 flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-amber-700 flex-shrink-0" />
            <span>
              <strong>{examWeekNotice.title}:</strong> {examWeekNotice.content}
            </span>
          </div>
        </Reveal>
      )}

      {viewMode === "pack" ? (
        <Reveal index={2}>
          <SectionCard>
            <div className="flex items-center gap-2.5 mb-3">
              <Backpack className="w-5 h-5 text-[#059669]" />
              <div>
                <Eyebrow>
                  {isRtl
                    ? `${getDayLabel(packInfo.targetDay, true)} کے لیے تیاری`
                    : `PACK FOR ${getDayLabel(packInfo.targetDay, false).toUpperCase()}`}
                </Eyebrow>
                <h2 className="text-lg font-extrabold text-[#052E2B]">
                  {isRtl
                    ? "آج رات بیگ میں رکھنے والی کتابیں اور کاپیاں"
                    : "Books & Notebooks to Pack Tonight"}
                </h2>
              </div>
            </div>

            {packInfo.subjects.length === 0 ? (
              <EmptyState
                icon={<Backpack className="w-6 h-6" />}
                title={isRtl ? "کل کے مضامین ابھی درج نہیں" : "No subjects listed for next school day"}
                description={
                  isRtl
                    ? "ٹائم ٹیبل اپ ڈیٹ ہونے پر یہاں مضامین کی فہرست ظاہر ہوگی۔"
                    : "Books will appear here once next day's periods are published."
                }
              />
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {packInfo.subjects.map((subj, idx) => (
                  <div
                    key={subj}
                    className="p-3.5 rounded-2xl bg-[#ECFDF5]/60 border border-emerald-200 flex items-center gap-3"
                  >
                    <span className="w-7 h-7 rounded-full bg-[#059669] text-white text-xs font-bold flex items-center justify-center flex-shrink-0 tabular-nums">
                      {idx + 1}
                    </span>
                    <span className="text-sm font-bold text-[#052E2B]">
                      {translateSubject(subj, isRtl)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </SectionCard>
        </Reveal>
      ) : (
        <>
          {/* Day Pills (Mon-Sat, one clear active state) */}
          <Reveal index={2}>
            <div className="grid grid-cols-6 gap-1.5 sm:gap-2">
              {DAYS_ORDER.map((day) => {
                const isSelected = selectedDay === day;
                const isToday = todayKey === day;
                return (
                  <button
                    key={day}
                    type="button"
                    onClick={() => setSelectedDay(day)}
                    className={`py-2.5 px-1 min-h-[48px] rounded-2xl border flex flex-col items-center justify-center gap-0.5 transition-colors cursor-pointer ${
                      isSelected
                        ? "bg-[#059669] border-[#059669] text-white shadow-sm"
                        : "bg-white border-emerald-100 hover:border-emerald-300 text-[#052E2B]"
                    }`}
                  >
                    <span className="text-xs font-extrabold">
                      {getDayLabel(day, isRtl, true)}
                    </span>
                    {isToday && (
                      <span
                        className={`text-[10px] font-bold ${
                          isSelected ? "text-emerald-100" : "text-[#059669]"
                        }`}
                      >
                        {isRtl ? "آج" : "Today"}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </Reveal>

          {todayKey === null && selectedDay === "MON" && (
            <div className="px-4 py-2.5 rounded-2xl bg-[#ECFDF5] border border-emerald-200 text-xs font-semibold text-[#052E2B]">
              {isRtl
                ? "آج اتوار کی چھٹی ہے — ذیل میں پیر کا ٹائم ٹیبل دکھایا جا رہا ہے۔"
                : "Today is Sunday (School Off) — previewing Monday's schedule below."}
            </div>
          )}

          {timelineRows.length === 0 ? (
            <EmptyState
              icon={<CalendarDays className="w-6 h-6" />}
              title={
                isRtl
                  ? `${getDayLabel(selectedDay, true)} کا کوئی پیریڈ نہیں`
                  : `No periods on ${getDayLabel(selectedDay, false)}`
              }
              description={
                isRtl
                  ? "کسی دوسرے دن کا شیڈول دیکھنے کے لیے اوپر دن منتخب کریں۔"
                  : "Tap another weekday above to view classes."
              }
            />
          ) : (
            <div className="space-y-2.5">
              {timelineRows.map((row) => {
                if (row.kind === "BREAK") {
                  return (
                    <div
                      key={row.id}
                      className="px-4 py-2.5 rounded-2xl bg-[#ECFDF5]/60 border border-emerald-100 flex items-center justify-between gap-2 text-xs font-semibold text-[#5B6B66]"
                    >
                      <span className="flex items-center gap-2 text-[#052E2B]">
                        <Coffee className="w-3.5 h-3.5 text-[#059669]" />
                        <span>{row.label}</span>
                      </span>
                      <span dir="ltr" className="tabular-nums">
                        {formatTime12h(row.start)} – {formatTime12h(row.end)}
                      </span>
                    </div>
                  );
                }

                const startMin = timeToMinutes(row.start);
                const endMin = timeToMinutes(row.end);
                const isToday = selectedDay === todayKey;
                const isNow = isToday && nowMinutes >= startMin && nowMinutes < endMin;

                return (
                  <SectionCard
                    key={row.id}
                    padding="p-4"
                    className={
                      isNow ? "border-[#059669] bg-[#ECFDF5]/50 ring-1 ring-[#059669]/30" : ""
                    }
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="px-2.5 py-0.5 rounded-full bg-[#ECFDF5] border border-emerald-200 text-[#059669] text-xs font-bold">
                            {row.label}
                          </span>
                          <span dir="ltr" className="text-xs font-semibold text-[#5B6B66] tabular-nums inline-flex items-center gap-1">
                            <Clock className="w-3.5 h-3.5 text-[#059669]" />
                            {formatTime12h(row.start)} – {formatTime12h(row.end)}
                          </span>
                          {isNow && (
                            <span className="px-2.5 py-0.5 rounded-full bg-[#059669] text-white text-xs font-bold">
                              {isRtl ? "ابھی جاری" : "Now"}
                            </span>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-base font-extrabold text-[#052E2B] flex items-center gap-1.5">
                            <BookOpen className="w-4 h-4 text-[#059669]" />
                            <span>{translateSubject(row.slot.subject, isRtl)}</span>
                          </h3>
                          {row.slot.section && (
                            <span className="text-xs text-[#5B6B66]">
                              • {isRtl ? `کمرہ ${row.slot.section}` : `Room ${row.slot.section}`}
                            </span>
                          )}
                        </div>
                      </div>

                      {row.slot.teacher_name && (
                        <button
                          type="button"
                          onClick={() =>
                            onOpenTeacherModal(row.slot.teacher_id, row.slot.teacher_name)
                          }
                          className="self-start sm:self-auto px-3.5 py-2 min-h-[44px] rounded-full bg-[#F6FAF8] hover:bg-[#ECFDF5] border border-emerald-200 text-xs font-bold text-[#059669] cursor-pointer flex-shrink-0"
                        >
                          {row.slot.teacher_name}
                        </button>
                      )}
                    </div>
                  </SectionCard>
                );
              })}
            </div>
          )}
        </>
      )}
    </div>
  );
}
