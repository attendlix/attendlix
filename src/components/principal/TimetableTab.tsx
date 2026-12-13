"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  Printer,
  Plus,
  Edit3,
  Trash2,
  ShieldCheck,
  X,
  Clock,
  CalendarClock,
} from "lucide-react";
import {
  DayOfWeek,
  SchoolClass,
  SchoolPeriod,
  SchoolSubject,
  TimetableSlot,
  User,
} from "@/lib/types";
import {
  DAYS_ORDER,
  deleteTimetableSlot,
  formatTime12h,
  saveTimetableSlot,
  timeToMinutes,
} from "@/lib/store";
import { useLanguage } from "@/context/LanguageContext";
import {
  ConfirmDialog,
  EmptyState,
  Eyebrow,
  ModalShell,
  Reveal,
  SectionCard,
  SlidingTabs,
  getGradeOrderScore,
} from "./ui";

interface TimetableTabProps {
  schoolId: string;
  classes: SchoolClass[];
  staff: User[];
  periods: SchoolPeriod[];
  subjects: SchoolSubject[];
  slots: TimetableSlot[];
  onOpenSettingsPeriods: () => void;
  onRefresh: () => void;
  onToast: (message: string) => void;
}

const DAY_LABELS: Record<DayOfWeek, { en: string; ur: string }> = {
  MON: { en: "Monday", ur: "پیر" },
  TUE: { en: "Tuesday", ur: "منگل" },
  WED: { en: "Wednesday", ur: "بدھ" },
  THU: { en: "Thursday", ur: "جمعرات" },
  FRI: { en: "Friday", ur: "جمعہ" },
  SAT: { en: "Saturday", ur: "ہفتہ" },
};

export default function TimetableTab({
  schoolId,
  classes,
  staff,
  periods,
  subjects,
  slots,
  onOpenSettingsPeriods,
  onRefresh,
  onToast,
}: TimetableTabProps) {
  const { isRtl } = useLanguage();

  const sortedClasses = useMemo(
    () =>
      [...classes].sort((a, b) => {
        const diff = getGradeOrderScore(a.name) - getGradeOrderScore(b.name);
        return diff !== 0 ? diff : a.section.localeCompare(b.section);
      }),
    [classes]
  );

  const activeTeachers = useMemo(
    () => staff.filter((s) => s.role === "TEACHER" && (s.status || "ACTIVE") === "ACTIVE"),
    [staff]
  );

  const [viewMode, setViewMode] = useState<"CLASS" | "TEACHER">("CLASS");
  const [selectedClassId, setSelectedClassId] = useState(sortedClasses[0]?.id || "");
  const [selectedTeacherId, setSelectedTeacherId] = useState(activeTeachers[0]?.id || "");
  const [bannerDismissed, setBannerDismissed] = useState(true);

  const jsDay = new Date().getDay();
  const todayDayKey: DayOfWeek | null =
    jsDay >= 1 && jsDay <= 6 ? (DAYS_ORDER[jsDay - 1] as DayOfWeek) : null;

  const [mobileDay, setMobileDay] = useState<DayOfWeek>(todayDayKey || "MON");

  useEffect(() => {
    if (typeof window !== "undefined") {
      const seen = window.localStorage.getItem("attendlix_tt_banner_dismissed");
      setBannerDismissed(seen === "1");
    }
  }, []);

  useEffect(() => {
    if (!selectedClassId && sortedClasses[0]?.id) {
      setSelectedClassId(sortedClasses[0].id);
    }
    if (!selectedTeacherId && activeTeachers[0]?.id) {
      setSelectedTeacherId(activeTeachers[0].id);
    }
  }, [sortedClasses, activeTeachers, selectedClassId, selectedTeacherId]);

  const sortedPeriods = useMemo(
    () => [...periods].sort((a, b) => a.order - b.order),
    [periods]
  );

  const nowMins = new Date().getHours() * 60 + new Date().getMinutes();

  const [slotModal, setSlotModal] = useState<{
    id?: string;
    class_id: string;
    day_of_week: DayOfWeek;
    period_id: string;
    period_label: string;
    start_time: string;
    end_time: string;
    subject: string;
    teacher_id: string;
  } | null>(null);
  const [clashError, setClashError] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<TimetableSlot | null>(null);

  const openAssignModal = (
    day: DayOfWeek,
    period: SchoolPeriod,
    existing?: TimetableSlot
  ) => {
    setClashError(null);
    if (existing) {
      setSlotModal({
        id: existing.id,
        class_id: existing.class_id,
        day_of_week: existing.day_of_week,
        period_id: existing.period_id || period.id,
        period_label: existing.period_label || period.label,
        start_time: existing.start_time,
        end_time: existing.end_time,
        subject: existing.subject,
        teacher_id: existing.teacher_id,
      });
    } else {
      // No pre-filled defaults when assigning an empty slot
      setSlotModal({
        class_id:
          viewMode === "CLASS" ? selectedClassId : sortedClasses[0]?.id || "",
        day_of_week: day,
        period_id: period.id,
        period_label: period.label,
        start_time: period.start_time,
        end_time: period.end_time,
        subject: "",
        teacher_id: viewMode === "TEACHER" ? selectedTeacherId : "",
      });
    }
  };

  const handleSaveSlot = (e: React.FormEvent) => {
    e.preventDefault();
    if (!slotModal) return;
    if (!slotModal.subject.trim() || !slotModal.teacher_id || !slotModal.class_id) {
      setClashError(
        isRtl
          ? "براہ کرم کلاس، مضمون اور استاد منتخب کریں۔"
          : "Please select class, subject, and teacher."
      );
      return;
    }

    const res = saveTimetableSlot(schoolId, slotModal);
    if (!res.success) {
      setClashError(res.error || "Timetable clash detected.");
      return;
    }
    setSlotModal(null);
    onRefresh();
    onToast(isRtl ? "ٹائم ٹیبل سلاٹ محفوظ ہو گیا" : "Timetable slot saved");
  };

  const handleDeleteExecute = () => {
    if (!deleteTarget) return;
    deleteTimetableSlot(deleteTarget.id, schoolId);
    setDeleteTarget(null);
    onRefresh();
    onToast(isRtl ? "پیریڈ ہٹا دیا گیا" : "Removed slot from timetable");
  };

  const findSlotForCell = (day: DayOfWeek, period: SchoolPeriod): TimetableSlot | undefined => {
    return slots.find((s) => {
      const matchesEntity =
        viewMode === "CLASS"
          ? s.class_id === selectedClassId
          : s.teacher_id === selectedTeacherId;
      if (!matchesEntity || s.day_of_week !== day) return false;
      if (s.period_id && s.period_id === period.id) return true;
      return s.start_time === period.start_time;
    });
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <Reveal index={0}>
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <Eyebrow>{isRtl ? "ہفتہ وار شیڈول" : "TIMETABLE"}</Eyebrow>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#052E2B] mt-1">
              {isRtl ? "کلاس اور اساتذہ کا ٹائم ٹیبل" : "Weekly Bell Timetable"}
            </h1>
            <p className="text-sm text-[#5B6B66] mt-1">
              {isRtl
                ? "پیر تا ہفتہ کے پیریڈز، وقفے اور اساتذہ کی تفویض"
                : "Monday–Saturday periods with live current-period indicator and automatic clash check"}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 print:hidden">
            <button
              type="button"
              onClick={onOpenSettingsPeriods}
              className="px-4 py-2.5 min-h-[44px] rounded-full bg-white hover:bg-[#ECFDF5] border border-emerald-200 text-sm font-semibold text-[#052E2B] cursor-pointer"
            >
              {isRtl ? "پیریڈ اوقات" : "Edit bell timings"}
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[44px] rounded-full bg-[#059669] hover:bg-[#047857] text-white text-sm font-bold cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              <span>{isRtl ? "پرنٹ کریں" : "Print"}</span>
            </button>
          </div>
        </div>
      </Reveal>

      {/* One-time dismissible Clash-Prevention Banner */}
      {!bannerDismissed && (
        <Reveal index={1}>
          <div className="flex items-center justify-between gap-3 p-4 rounded-3xl bg-[#ECFDF5] border border-emerald-200 text-[#052E2B]">
            <div className="flex items-center gap-3 text-sm">
              <ShieldCheck className="w-5 h-5 text-[#059669] flex-shrink-0" />
              <span>
                {isRtl
                  ? "خودکار کلیش چیک فعال ہے: ایک استاد ایک وقت میں دو کلاسز میں نہیں لگ سکتا۔"
                  : "Clash prevention is active — Attendlix automatically blocks overlapping teacher or class assignments."}
              </span>
            </div>
            <button
              type="button"
              onClick={() => {
                setBannerDismissed(true);
                if (typeof window !== "undefined") {
                  window.localStorage.setItem("attendlix_tt_banner_dismissed", "1");
                }
              }}
              aria-label="Dismiss banner"
              className="min-h-[36px] min-w-[36px] rounded-full hover:bg-emerald-100 flex items-center justify-center cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </Reveal>
      )}

      {/* Controls: View Toggle + Entity Picker */}
      <Reveal index={2}>
        <SectionCard padding="p-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <SlidingTabs
              layoutId="timetableViewMode"
              value={viewMode}
              onChange={(val) => setViewMode(val)}
              options={[
                { value: "CLASS", label: isRtl ? "کلاس کے لحاظ سے" : "By Class" },
                { value: "TEACHER", label: isRtl ? "استاد کے لحاظ سے" : "By Teacher" },
              ]}
            />

            {viewMode === "CLASS" ? (
              <select
                value={selectedClassId}
                onChange={(e) => setSelectedClassId(e.target.value)}
                aria-label="Select class timetable"
                className="px-4 min-h-[44px] rounded-full bg-[#F6FAF8] border border-emerald-200 text-sm font-semibold text-[#052E2B]"
              >
                {sortedClasses.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({c.section})
                  </option>
                ))}
              </select>
            ) : (
              <select
                value={selectedTeacherId}
                onChange={(e) => setSelectedTeacherId(e.target.value)}
                aria-label="Select teacher timetable"
                className="px-4 min-h-[44px] rounded-full bg-[#F6FAF8] border border-emerald-200 text-sm font-semibold text-[#052E2B]"
              >
                {activeTeachers.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </select>
            )}
          </div>
        </SectionCard>
      </Reveal>

      {sortedPeriods.length === 0 ? (
        <SectionCard>
          <EmptyState
            icon={<CalendarClock className="w-6 h-6" />}
            title={isRtl ? "کوئی پیریڈ ترتیب نہیں دیا گیا" : "No school periods configured"}
            description={
              isRtl
                ? "ٹائم ٹیبل بنانے کے لیے اسکول سیٹنگز میں پیریڈ اوقات شامل کریں۔"
                : "Set up your daily bell timings in School Settings first."
            }
            actionLabel={isRtl ? "سیٹنگز کھولیں" : "Configure periods"}
            onAction={onOpenSettingsPeriods}
          />
        </SectionCard>
      ) : (
        <>
          {/* Desktop Mon-Sat Grid */}
          <Reveal index={3} className="hidden md:block">
            <SectionCard padding="p-0 overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-start">
                  <thead className="sticky top-0 z-10 bg-[#F6FAF8] border-b border-emerald-100">
                    <tr>
                      <th className="py-3.5 px-4 text-xs font-bold uppercase tracking-[0.06em] text-[#5B6B66] w-44 text-start">
                        {isRtl ? "پیریڈ" : "Period"}
                      </th>
                      {DAYS_ORDER.map((day) => {
                        const isToday = day === todayDayKey;
                        return (
                          <th
                            key={day}
                            className={`py-3.5 px-3 text-xs font-bold uppercase tracking-[0.06em] text-start ${
                              isToday
                                ? "bg-[#ECFDF5] text-[#059669]"
                                : "text-[#5B6B66]"
                            }`}
                          >
                            <div className="flex items-center gap-1.5">
                              <span>{isRtl ? DAY_LABELS[day].ur : DAY_LABELS[day].en}</span>
                              {isToday && (
                                <span className="px-2 py-0.5 rounded-full bg-[#059669] text-white text-xs font-bold">
                                  {isRtl ? "آج" : "Today"}
                                </span>
                              )}
                            </div>
                          </th>
                        );
                      })}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-emerald-100/80">
                    {sortedPeriods.map((period) => {
                      const isBreakOrAsm = period.type !== "TEACHING";
                      const isNowPeriod =
                        nowMins >= timeToMinutes(period.start_time) &&
                        nowMins < timeToMinutes(period.end_time);

                      if (isBreakOrAsm) {
                        return (
                          <tr
                            key={period.id}
                            className="bg-[#ECFDF5]/60 border-y border-emerald-200/70"
                          >
                            <td className="py-2.5 px-4">
                              <p className="text-xs font-bold text-[#059669]">{period.label}</p>
                              <p className="text-xs text-[#5B6B66] tabular-nums">
                                {formatTime12h(period.start_time)} – {formatTime12h(period.end_time)}
                              </p>
                            </td>
                            <td
                              colSpan={6}
                              className="py-2.5 px-4 text-center text-xs font-semibold text-[#059669] tracking-wide uppercase"
                            >
                              {period.type === "ASSEMBLY"
                                ? isRtl
                                  ? "مارننگ اسمبلی"
                                  : "Morning Assembly Band"
                                : isRtl
                                ? "تفریح / بریک"
                                : "School Break"}
                            </td>
                          </tr>
                        );
                      }

                      return (
                        <tr
                          key={period.id}
                          className={isNowPeriod ? "bg-[#ECFDF5]/25" : "bg-white"}
                        >
                          <td className="py-3 px-4 align-top border-e border-emerald-100/70">
                            <div className="flex items-center gap-2">
                              {isNowPeriod && (
                                <span className="w-2 h-2 rounded-full bg-[#10B981] animate-pulse" />
                              )}
                              <span className="text-sm font-bold text-[#052E2B]">
                                {period.label}
                              </span>
                            </div>
                            <p className="text-xs text-[#5B6B66] tabular-nums mt-0.5">
                              {formatTime12h(period.start_time)} – {formatTime12h(period.end_time)}
                            </p>
                            {isNowPeriod && (
                              <span className="inline-flex items-center gap-1 mt-1 px-2 py-0.5 rounded-full bg-[#059669] text-white text-xs font-bold">
                                <Clock className="w-3 h-3" />
                                {isRtl ? "جاری" : "Now"}
                              </span>
                            )}
                          </td>

                          {DAYS_ORDER.map((day) => {
                            const slot = findSlotForCell(day, period);
                            const isToday = day === todayDayKey;
                            return (
                              <td
                                key={day}
                                className={`p-2.5 align-top min-w-[155px] ${
                                  isToday ? "bg-[#ECFDF5]/40" : ""
                                }`}
                              >
                                {slot ? (
                                  <div className="group relative p-3 rounded-2xl bg-white border border-emerald-200/80 shadow-2xs hover:border-[#059669] transition-colors space-y-1">
                                    <p className="text-sm font-bold text-[#052E2B] pe-12 truncate">
                                      {slot.subject}
                                    </p>
                                    <p className="text-xs text-[#5B6B66] truncate">
                                      {viewMode === "CLASS"
                                        ? slot.teacher_name || "Unassigned"
                                        : `${slot.class_name} (${slot.section})`}
                                    </p>

                                    {/* Edit / Delete appear on hover */}
                                    <div className="absolute top-2 end-2 flex items-center gap-1 opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity print:hidden">
                                      <button
                                        type="button"
                                        onClick={() => openAssignModal(day, period, slot)}
                                        aria-label="Edit slot"
                                        className="w-7 h-7 rounded-full bg-[#ECFDF5] text-[#059669] hover:bg-[#059669] hover:text-white flex items-center justify-center cursor-pointer"
                                      >
                                        <Edit3 className="w-3.5 h-3.5" />
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => setDeleteTarget(slot)}
                                        aria-label="Delete slot"
                                        className="w-7 h-7 rounded-full bg-rose-50 text-rose-700 hover:bg-rose-600 hover:text-white flex items-center justify-center cursor-pointer"
                                      >
                                        <Trash2 className="w-3.5 h-3.5" />
                                      </button>
                                    </div>
                                  </div>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => openAssignModal(day, period)}
                                    className="w-full min-h-[64px] rounded-2xl border border-dashed border-emerald-200 hover:border-[#059669] hover:bg-[#ECFDF5]/60 text-xs font-semibold text-[#5B6B66] hover:text-[#059669] flex items-center justify-center gap-1 transition-colors cursor-pointer print:hidden"
                                  >
                                    <Plus className="w-3.5 h-3.5" />
                                    <span>{isRtl ? "تفویض" : "Assign"}</span>
                                  </button>
                                )}
                              </td>
                            );
                          })}
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </SectionCard>
          </Reveal>

          {/* Mobile Single-Day Switcher + List */}
          <div className="md:hidden space-y-4">
            <div
              className="grid grid-cols-6 gap-1 p-1 rounded-full bg-[#ECFDF5] border border-emerald-100"
              role="tablist"
            >
              {DAYS_ORDER.map((d) => {
                const active = mobileDay === d;
                return (
                  <button
                    key={d}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setMobileDay(d)}
                    className={`min-h-[44px] rounded-full text-xs font-bold transition-colors cursor-pointer ${
                      active
                        ? "bg-[#059669] text-white shadow-xs"
                        : "text-[#052E2B]/80"
                    }`}
                  >
                    {isRtl ? DAY_LABELS[d].ur : d}
                  </button>
                );
              })}
            </div>

            <div className="space-y-2.5">
              {sortedPeriods.map((period) => {
                if (period.type !== "TEACHING") {
                  return (
                    <div
                      key={period.id}
                      className="px-4 py-3 rounded-2xl bg-[#ECFDF5] border border-emerald-200 flex items-center justify-between text-xs font-bold text-[#059669]"
                    >
                      <span>{period.label}</span>
                      <span className="tabular-nums">
                        {formatTime12h(period.start_time)} – {formatTime12h(period.end_time)}
                      </span>
                    </div>
                  );
                }

                const slot = findSlotForCell(mobileDay, period);
                return (
                  <SectionCard key={period.id} padding="p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="text-xs font-bold uppercase text-[#059669]">
                          {period.label} ·{" "}
                          <span className="tabular-nums">
                            {formatTime12h(period.start_time)} – {formatTime12h(period.end_time)}
                          </span>
                        </p>
                        {slot ? (
                          <>
                            <p className="text-base font-bold text-[#052E2B] mt-1">
                              {slot.subject}
                            </p>
                            <p className="text-xs text-[#5B6B66]">
                              {viewMode === "CLASS"
                                ? slot.teacher_name
                                : `${slot.class_name} (${slot.section})`}
                            </p>
                          </>
                        ) : (
                          <p className="text-sm text-[#5B6B66] mt-1">
                            {isRtl ? "کوئی پیریڈ تفویض نہیں" : "Open slot"}
                          </p>
                        )}
                      </div>

                      {slot ? (
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => openAssignModal(mobileDay, period, slot)}
                            className="min-h-[44px] min-w-[44px] rounded-full border border-emerald-200 flex items-center justify-center text-[#059669]"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(slot)}
                            className="min-h-[44px] min-w-[44px] rounded-full bg-rose-50 flex items-center justify-center text-rose-700"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => openAssignModal(mobileDay, period)}
                          className="px-4 min-h-[44px] rounded-full border border-dashed border-emerald-300 text-xs font-bold text-[#059669]"
                        >
                          + {isRtl ? "تفویض" : "Assign"}
                        </button>
                      )}
                    </div>
                  </SectionCard>
                );
              })}
            </div>
          </div>
        </>
      )}

      {/* Assign / Edit Modal (Plain labels, zero prefilled subject/teacher defaults) */}
      <ModalShell
        open={Boolean(slotModal)}
        onClose={() => setSlotModal(null)}
        eyebrow={isRtl ? "پیریڈ شیڈولنگ" : "TIMETABLE SLOT"}
        title={
          slotModal?.id
            ? isRtl
              ? "پیریڈ میں ترمیم"
              : "Edit class period"
            : isRtl
            ? "نیا پیریڈ تفویض کریں"
            : "Assign class period"
        }
      >
        {slotModal && (
          <form onSubmit={handleSaveSlot} className="space-y-4">
            <div className="p-3.5 rounded-2xl bg-[#F6FAF8] border border-emerald-100 text-xs text-[#052E2B] flex items-center justify-between">
              <span className="font-bold">
                {isRtl ? "پیریڈ کا وقت:" : "Period timing:"}{" "}
                {slotModal.period_label}
              </span>
              <span className="tabular-nums text-[#5B6B66]">
                {isRtl ? DAY_LABELS[slotModal.day_of_week].ur : DAY_LABELS[slotModal.day_of_week].en} ·{" "}
                {formatTime12h(slotModal.start_time)} – {formatTime12h(slotModal.end_time)}
              </span>
            </div>

            {viewMode === "TEACHER" && (
              <div>
                <label className="block text-xs font-bold uppercase tracking-[0.06em] text-[#5B6B66] mb-1.5">
                  {isRtl ? "کلاس" : "Class & Section"}
                </label>
                <select
                  required
                  value={slotModal.class_id}
                  onChange={(e) => setSlotModal({ ...slotModal, class_id: e.target.value })}
                  className="w-full px-4 min-h-[44px] rounded-full bg-[#F6FAF8] border border-emerald-200 text-sm font-semibold text-[#052E2B]"
                >
                  <option value="">{isRtl ? "کلاس منتخب کریں…" : "Select class…"}</option>
                  {sortedClasses.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} ({c.section})
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div>
              <label className="block text-xs font-bold uppercase tracking-[0.06em] text-[#5B6B66] mb-1.5">
                {isRtl ? "مضمون" : "Subject"}
              </label>
              <select
                required
                value={slotModal.subject}
                onChange={(e) => setSlotModal({ ...slotModal, subject: e.target.value })}
                className="w-full px-4 min-h-[44px] rounded-full bg-[#F6FAF8] border border-emerald-200 text-sm font-semibold text-[#052E2B]"
              >
                <option value="">{isRtl ? "مضمون منتخب کریں…" : "Choose subject…"}</option>
                {subjects.map((sub) => (
                  <option key={sub.id} value={sub.name}>
                    {sub.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-[0.06em] text-[#5B6B66] mb-1.5">
                {isRtl ? "استاد" : "Teacher"}
              </label>
              <select
                required
                value={slotModal.teacher_id}
                onChange={(e) => setSlotModal({ ...slotModal, teacher_id: e.target.value })}
                className="w-full px-4 min-h-[44px] rounded-full bg-[#F6FAF8] border border-emerald-200 text-sm font-semibold text-[#052E2B]"
              >
                <option value="">{isRtl ? "استاد منتخب کریں…" : "Select teacher…"}</option>
                {activeTeachers.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </select>
            </div>

            {clashError && (
              <p className="text-xs font-semibold text-rose-700 bg-rose-50 px-4 py-2.5 rounded-2xl border border-rose-200">
                {clashError}
              </p>
            )}

            <div className="flex justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setSlotModal(null)}
                className="px-5 py-2.5 min-h-[44px] rounded-full border border-emerald-200 text-sm font-semibold text-[#052E2B] cursor-pointer"
              >
                {isRtl ? "منسوخ" : "Cancel"}
              </button>
              <button
                type="submit"
                className="px-5 py-2.5 min-h-[44px] rounded-full bg-[#059669] hover:bg-[#047857] text-white text-sm font-bold cursor-pointer"
              >
                {isRtl ? "محفوظ کریں" : "Save period"}
              </button>
            </div>
          </form>
        )}
      </ModalShell>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title={isRtl ? "پیریڈ ہٹائیں؟" : "Remove scheduled period?"}
        message={
          deleteTarget
            ? isRtl
              ? `کیا آپ واقعی ${deleteTarget.subject} (${deleteTarget.period_label || deleteTarget.start_time}) ہٹانا چاہتے ہیں؟`
              : `Remove ${deleteTarget.subject} (${deleteTarget.teacher_name}) from ${DAY_LABELS[deleteTarget.day_of_week].en}?`
            : ""
        }
        confirmLabel={isRtl ? "ہٹائیں" : "Remove"}
        cancelLabel={isRtl ? "منسوخ" : "Cancel"}
        tone="danger"
        onConfirm={handleDeleteExecute}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
