"use client";

import React, { useMemo, useState } from "react";
import {
  Clock,
  CalendarDays,
  BookOpen,
  CalendarCheck,
  Coffee,
  Sparkles,
} from "lucide-react";
import { DayOfWeek, SchoolClass, SchoolPeriod, TimetableSlot, User } from "@/lib/types";
import {
  DAYS_ORDER,
  formatTime12h,
  timeToMinutes,
} from "@/lib/store";
import { useLanguage } from "@/context/LanguageContext";
import { EmptyState, Eyebrow, Reveal, SectionCard } from "@/components/principal/ui";
import {
  getDayLabel,
  getJsWeekdayKey,
  getSlotTiming,
  getTeacherPeriodState,
} from "@/lib/teacherData";

interface ScheduleTabProps {
  user: User;
  classesList: SchoolClass[];
  teacherSchedule: TimetableSlot[];
  schoolPeriods: SchoolPeriod[];
  onOpenRollCall: (classId: string) => void;
}

export default function ScheduleTab({
  classesList,
  teacherSchedule,
  schoolPeriods,
  onOpenRollCall,
}: ScheduleTabProps) {
  const { isRtl } = useLanguage();
  const classMap = useMemo(
    () => new Map(classesList.map((c) => [c.id, c])),
    [classesList]
  );
  const todayKey = useMemo(() => getJsWeekdayKey(), []);
  const [selectedDay, setSelectedDay] = useState<DayOfWeek>(() => todayKey || "MON");

  const periodState = useMemo(
    () => getTeacherPeriodState(teacherSchedule, schoolPeriods),
    [teacherSchedule, schoolPeriods]
  );

  const dayCounts = useMemo(() => {
    const map: Record<DayOfWeek, number> = {
      MON: 0,
      TUE: 0,
      WED: 0,
      THU: 0,
      FRI: 0,
      SAT: 0,
    };
    teacherSchedule.forEach((s) => {
      if (map[s.day_of_week] !== undefined) map[s.day_of_week] += 1;
    });
    return map;
  }, [teacherSchedule]);

  // Build chronological timeline for selectedDay: combine school bell periods + teacher slots (marking Free periods calmly)
  const timelineRows = useMemo(() => {
    const daySlots = teacherSchedule
      .filter((s) => s.day_of_week === selectedDay)
      .sort((a, b) => {
        const pa = getSlotTiming(a, schoolPeriods);
        const pb = getSlotTiming(b, schoolPeriods);
        return timeToMinutes(pa.start_time) - timeToMinutes(pb.start_time);
      });

    if (daySlots.length === 0) return [];

    type Row =
      | {
          kind: "TEACHING";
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
        }
      | {
          kind: "FREE";
          id: string;
          label: string;
          start: string;
          end: string;
        };

    if (schoolPeriods.length === 0) {
      return daySlots.map((slot, idx) => {
        const p = getSlotTiming(slot, schoolPeriods);
        return {
          kind: "TEACHING" as const,
          id: slot.id,
          label: p.label || `Period ${idx + 1}`,
          start: p.start_time,
          end: p.end_time,
          slot,
        };
      });
    }

    const sortedPeriods = [...schoolPeriods].sort(
      (a, b) => timeToMinutes(a.start_time) - timeToMinutes(b.start_time)
    );

    const rows: Row[] = [];
    const usedSlotIds = new Set<string>();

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

      const matching = daySlots.find((s) => {
        if (usedSlotIds.has(s.id)) return false;
        const resolved = getSlotTiming(s, schoolPeriods);
        return s.period_id === p.id || resolved.start_time === p.start_time;
      });

      if (matching) {
        usedSlotIds.add(matching.id);
        rows.push({
          kind: "TEACHING",
          id: matching.id,
          label: isRtl && p.label_ur ? p.label_ur : p.label,
          start: p.start_time,
          end: p.end_time,
          slot: matching,
        });
      } else {
        rows.push({
          kind: "FREE",
          id: `free-${p.id}`,
          label: isRtl && p.label_ur ? p.label_ur : p.label,
          start: p.start_time,
          end: p.end_time,
        });
      }
    });

    // Append any extra unmapped slots chronologically
    daySlots
      .filter((s) => !usedSlotIds.has(s.id))
      .forEach((s) => {
        const p = getSlotTiming(s, schoolPeriods);
        rows.push({
          kind: "TEACHING",
          id: s.id,
          label: p.label || "Period",
          start: p.start_time,
          end: p.end_time,
          slot: s,
        });
      });

    return rows;
  }, [teacherSchedule, schoolPeriods, selectedDay, isRtl]);

  const selectedDayName = getDayLabel(selectedDay, isRtl);

  return (
    <div className="space-y-4 sm:space-y-5">
      {/* Header */}
      <Reveal index={0}>
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
          <div>
            <Eyebrow className="mb-1">
              {isRtl ? "ہفتہ وار ٹائم ٹیبل" : "WEEKLY TIMETABLE"}
            </Eyebrow>
            <h1 className="text-2xl font-extrabold text-[#052E2B]">
              {isRtl ? "میرا تدریسی شیڈول" : "My Schedule"}
            </h1>
          </div>
          <span className="text-xs font-semibold text-[#5B6B66]">
            {isRtl
              ? `ہفتے کے کل پیریڈز: ${teacherSchedule.length}`
              : `${teacherSchedule.length} total periods this week`}
          </span>
        </div>
      </Reveal>

      {/* Mon–Sat Week Strip */}
      <Reveal index={1}>
        <div className="grid grid-cols-6 gap-1.5 sm:gap-2">
          {DAYS_ORDER.map((day) => {
            const isSelected = selectedDay === day;
            const isToday = todayKey === day;
            const count = dayCounts[day];
            return (
              <button
                key={day}
                type="button"
                onClick={() => setSelectedDay(day)}
                className={`py-2.5 px-1 min-h-[56px] rounded-2xl border flex flex-col items-center justify-center gap-0.5 transition-all cursor-pointer ${
                  isSelected
                    ? "bg-[#059669] border-[#059669] text-white shadow-sm"
                    : "bg-white border-emerald-100 hover:border-emerald-300 text-[#052E2B]"
                }`}
              >
                <span className="text-xs font-extrabold">
                  {getDayLabel(day, isRtl, true)}
                </span>
                <span
                  className={`text-[11px] font-semibold tabular-nums ${
                    isSelected ? "text-emerald-100" : "text-[#5B6B66]"
                  }`}
                >
                  {count}
                </span>
                {isToday && (
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${
                      isSelected ? "bg-white" : "bg-[#10B981]"
                    }`}
                    title={isRtl ? "آج" : "Today"}
                  />
                )}
              </button>
            );
          })}
        </div>
      </Reveal>

      {/* Day Timeline or Empty State */}
      {teacherSchedule.length === 0 ? (
        <EmptyState
          icon={<CalendarDays className="w-6 h-6" />}
          title={isRtl ? "پورے ہفتے کا شیڈول خالی ہے" : "No weekly periods assigned yet"}
          description={
            isRtl
              ? "جب پرنسپل آپ کے مضامین ٹائم ٹیبل میں شامل کریں گے تو یہاں تمام پیریڈ نظر آئیں گے۔"
              : "Your timetable is currently empty. Assigned classes and periods will appear once published by the principal."
          }
        />
      ) : timelineRows.length === 0 ? (
        <EmptyState
          icon={<Sparkles className="w-6 h-6" />}
          title={
            isRtl
              ? `${selectedDayName} کے دن کوئی پیریڈ نہیں`
              : `No periods scheduled on ${selectedDayName}`
          }
          description={
            periodState.nextTeachingDay
              ? isRtl
                ? `اگلا تدریسی دن: ${getDayLabel(periodState.nextTeachingDay, isRtl)} — اوپر کسی اور دن پر ٹیپ کر کے پیریڈ دیکھیں۔`
                : `Next teaching day with classes: ${getDayLabel(
                    periodState.nextTeachingDay,
                    isRtl
                  )}. Tap another day above to preview.`
              : isRtl
              ? "اس دن آپ کا کوئی لیکچر طے نہیں ہے۔"
              : "You have no teaching sessions assigned on this day."
          }
          actionLabel={
            periodState.nextTeachingDay
              ? isRtl
                ? `${getDayLabel(periodState.nextTeachingDay, isRtl)} دیکھیں`
                : `Jump to ${getDayLabel(periodState.nextTeachingDay, isRtl, true)}`
              : undefined
          }
          onAction={
            periodState.nextTeachingDay
              ? () => setSelectedDay(periodState.nextTeachingDay!)
              : undefined
          }
        />
      ) : (
        <Reveal index={2}>
          <div className="space-y-3">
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

              if (row.kind === "FREE") {
                return (
                  <div
                    key={row.id}
                    className="px-4 py-3 rounded-2xl border border-dashed border-emerald-200 bg-white/70 flex items-center justify-between gap-2 text-xs text-[#5B6B66]"
                  >
                    <span className="font-semibold">
                      {row.label} • {isRtl ? "فری پیریڈ (تیاری کا وقت)" : "Free / Prep Period"}
                    </span>
                    <span dir="ltr" className="tabular-nums">
                      {formatTime12h(row.start)} – {formatTime12h(row.end)}
                    </span>
                  </div>
                );
              }

              const slot = row.slot;
              const matchedCls = classMap.get(slot.class_id);
              const className = slot.class_name || matchedCls?.name || "";
              const classSection = slot.section || matchedCls?.section || "";
              const isTodayView = selectedDay === todayKey;
              const isNow = isTodayView && periodState.nowSlot?.id === slot.id;
              const isNext = isTodayView && periodState.nextSlot?.id === slot.id;

              return (
                <SectionCard
                  key={row.id}
                  padding="p-4 sm:p-5"
                  className={
                    isNow
                      ? "border-[#059669] bg-[#ECFDF5]/50 ring-1 ring-[#059669]/30"
                      : isNext
                      ? "border-amber-200 bg-amber-50/30"
                      : ""
                  }
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="px-2.5 py-0.5 rounded-full bg-[#ECFDF5] border border-emerald-200 text-[#059669] text-xs font-bold">
                          {row.label}
                        </span>
                        <span dir="ltr" className="text-xs font-semibold text-[#5B6B66] tabular-nums flex items-center gap-1">
                          <Clock className="w-3.5 h-3.5 text-[#059669]" />
                          {formatTime12h(row.start)} – {formatTime12h(row.end)}
                        </span>
                        {isNow && (
                          <span className="px-2.5 py-0.5 rounded-full bg-[#059669] text-white text-xs font-bold">
                            {isRtl ? "جاری پیریڈ" : "Happening Now"}
                          </span>
                        )}
                        {isNext && (
                          <span className="px-2.5 py-0.5 rounded-full bg-amber-100 border border-amber-200 text-amber-900 text-xs font-bold">
                            {isRtl
                              ? `اگلا (${periodState.minutesUntilNext} منٹ)`
                              : `Next (in ${periodState.minutesUntilNext}m)`}
                          </span>
                        )}
                      </div>

                      <h3 className="text-lg font-extrabold text-[#052E2B]">
                        {slot.subject}
                      </h3>
                      {(className || classSection) && (
                        <p className="text-sm font-medium text-[#5B6B66] flex flex-wrap items-center gap-2">
                          <span className="inline-flex items-center gap-1">
                            <BookOpen className="w-4 h-4 text-[#059669]" />
                            {className}
                            {classSection ? ` (${classSection})` : ""}
                          </span>
                          {classSection && (
                            <>
                              <span>•</span>
                              <span>
                                {isRtl ? `کمرہ ${classSection}` : `Room ${classSection}`}
                              </span>
                            </>
                          )}
                        </p>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => onOpenRollCall(slot.class_id)}
                      className="w-full sm:w-auto px-4 py-2.5 min-h-[48px] rounded-full bg-white hover:bg-[#ECFDF5] border border-emerald-200 text-xs font-bold text-[#052E2B] inline-flex items-center justify-center gap-1.5 cursor-pointer flex-shrink-0"
                    >
                      <CalendarCheck className="w-4 h-4 text-[#059669]" />
                      <span>{isRtl ? "حاضری کھولیں" : "Open Roll-Call"}</span>
                    </button>
                  </div>

                  {isNow && (
                    <div className="mt-3 pt-3 border-t border-emerald-200/70 space-y-1">
                      <div className="flex justify-between text-xs font-semibold text-[#059669]">
                        <span>{isRtl ? "پیریڈ پیشرفت" : "Period progress"}</span>
                        <span className="tabular-nums">
                          {isRtl
                            ? `${periodState.nowRemainingMin} منٹ باقی`
                            : `${periodState.nowRemainingMin} min remaining`}
                        </span>
                      </div>
                      <div className="w-full h-2 rounded-full bg-white overflow-hidden">
                        <div
                          className="h-full rounded-full bg-[#059669]"
                          style={{ width: `${periodState.nowProgressPct}%` }}
                        />
                      </div>
                    </div>
                  )}
                </SectionCard>
              );
            })}
          </div>
        </Reveal>
      )}
    </div>
  );
}
