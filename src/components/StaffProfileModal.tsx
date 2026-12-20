"use client";

import React, { useState, useMemo } from "react";
import {
  X,
  Copy,
  Check,
  Building2,
  Phone,
  Mail,
  MessageSquare,
  BookOpen,
  GraduationCap,
  Clock,
  CreditCard,
  CheckCircle2,
  CalendarCheck,
  ChevronRight,
  Calendar,
} from "lucide-react";
import {
  User,
  School,
  SchoolClass,
  StaffAttendanceRecord,
  AccountStatus,
} from "@/lib/types";
import {
  getTimetables,
  getSchoolPeriods,
  resolvePeriodForSlot,
  formatTime12h,
  timeToMinutes,
  DAYS_ORDER,
  getStaffTodayRecord,
  getStaffMonthlyAttendanceSummary,
  getTodayDateStr,
  getCurrentUser,
} from "@/lib/store";
import { normalizePakistaniPhone } from "@/lib/whatsapp";
import { getInitials } from "@/components/principal/ui";

const MONTH_NAMES = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

export interface StaffProfileModalProps {
  staff: User | null;
  onClose: () => void;
  schoolData?: School | null;
  classesList?: SchoolClass[];
  staffAttendanceList?: StaffAttendanceRecord[];
  initialMonth?: number; // 0-11
  initialYear?: number;
  isRtl?: boolean;
  canManageStatus?: boolean;
  onChangeStatus?: (staff: User, status: AccountStatus) => void;
  onOpenStaffAttendance?: () => void;
}

export default function StaffProfileModal({
  staff,
  onClose,
  schoolData,
  classesList = [],
  staffAttendanceList = [],
  initialMonth,
  initialYear,
  isRtl = false,
  canManageStatus = false,
  onChangeStatus,
  onOpenStaffAttendance,
}: StaffProfileModalProps) {
  const now = new Date();
  const [selectedMonth, setSelectedMonth] = useState<number>(
    initialMonth !== undefined ? initialMonth : now.getMonth()
  );
  const [selectedYear, setSelectedYear] = useState<number>(
    initialYear !== undefined ? initialYear : now.getFullYear()
  );
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const copyToClipboard = (text: string, key: string) => {
    navigator.clipboard?.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2500);
  };

  const formatWhatsAppUrl = (phone: string, text: string) => {
    const clean = normalizePakistaniPhone(phone);
    return `https://wa.me/${clean}?text=${encodeURIComponent(text)}`;
  };

  const assignedClasses = useMemo(() => {
    if (!staff) return [];
    return classesList.filter(
      (c) => c.class_teacher_name?.trim().toLowerCase() === staff.name.trim().toLowerCase()
    );
  }, [staff, classesList]);

  const schoolPeriods = useMemo(() => {
    if (!staff) return [];
    return getSchoolPeriods(staff.school_id);
  }, [staff]);

  const teacherSlots = useMemo(() => {
    if (!staff) return [];
    const allTimetables = getTimetables(staff.school_id);
    return allTimetables
      .filter(
        (s) =>
          s.teacher_id === staff.id ||
          s.teacher_name?.trim().toLowerCase() === staff.name.trim().toLowerCase()
      )
      .sort((a, b) => {
        const dayDiff = DAYS_ORDER.indexOf(a.day_of_week) - DAYS_ORDER.indexOf(b.day_of_week);
        if (dayDiff !== 0) return dayDiff;
        return timeToMinutes(a.start_time) - timeToMinutes(b.start_time);
      });
  }, [staff]);

  const distinctSubjects = useMemo(() => {
    return Array.from(new Set(teacherSlots.map((s) => s.subject).filter(Boolean)));
  }, [teacherSlots]);

  const todayAtt = useMemo(() => {
    if (!staff || getCurrentUser()?.role === "STUDENT_PARENT") return null;
    return (
      getStaffTodayRecord(staff.school_id, staff.id, getTodayDateStr()) ||
      staffAttendanceList.find((r) => r.user_id === staff.id) ||
      null
    );
  }, [staff, staffAttendanceList]);

  const monthlySummary = useMemo(() => {
    if (!staff) {
      return { present: 0, late: 0, absent: 0, onLeave: 0, totalDays: 0, records: [] };
    }
    return getStaffMonthlyAttendanceSummary(staff.school_id, staff.id, selectedYear, selectedMonth);
  }, [staff, selectedYear, selectedMonth]);

  if (!staff || getCurrentUser()?.role === "STUDENT_PARENT") return null;

  const statusVal: AccountStatus = (staff.status as AccountStatus) || "ACTIVE";
  const statusBadgeClass =
    statusVal === "ACTIVE"
      ? "bg-emerald-500/20 text-emerald-200 border-emerald-400/40"
      : statusVal === "SUSPENDED"
      ? "bg-rose-500/25 text-rose-200 border-rose-400/50"
      : "bg-amber-500/20 text-amber-200 border-amber-400/40";

  const statusDotClass =
    statusVal === "ACTIVE"
      ? "bg-emerald-400"
      : statusVal === "SUSPENDED"
      ? "bg-rose-400"
      : "bg-amber-400";

  return (
    <div className="fixed inset-0 z-[55] bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overscroll-contain">
      <div className="w-full max-w-2xl max-h-[90vh] overflow-hidden bg-white rounded-3xl border border-emerald-100 shadow-2xl flex flex-col animate-scaleUp">
        {/* Modal Top Header with Deep Emerald Gradient Banner */}
        <div className="relative bg-gradient-to-r from-[#052E2B] via-[#063A35] to-[#084C43] p-5 sm:p-6 text-white flex-shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="absolute top-3 end-3 min-h-[44px] min-w-[44px] rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white/80 hover:text-white transition-colors cursor-pointer"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>

          <div className="flex flex-col sm:flex-row sm:items-center gap-4">
            {/* Avatar */}
            <div className="relative flex-shrink-0 w-fit">
              {staff.avatar_url ? (
                <img
                  src={staff.avatar_url}
                  alt={staff.name}
                  className="w-16 h-16 rounded-2xl object-cover border-2 border-white/20 shadow-md"
                />
              ) : (
                <div className="w-16 h-16 rounded-2xl bg-white/10 backdrop-blur-md border border-white/20 flex items-center justify-center text-2xl font-extrabold text-emerald-300 shadow-md">
                  {getInitials(staff.name)}
                </div>
              )}
              <span
                className={`absolute -bottom-1 -end-1 w-4 h-4 rounded-full border-2 border-[#0B3B2E] ${statusDotClass}`}
                title={statusVal}
              />
            </div>

            {/* Identity */}
            <div className="flex-1 min-w-0">
              <div className="flex flex-wrap items-center gap-2 mb-1 pe-10">
                <h3 className="text-lg sm:text-xl font-extrabold text-white truncate">{staff.name}</h3>
                <span
                  className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold tracking-wide uppercase ${
                    staff.role === "TEACHER"
                      ? "bg-emerald-400/20 text-emerald-100 border border-emerald-400/30"
                      : "bg-amber-400/20 text-amber-200 border border-amber-400/30"
                  }`}
                >
                  {staff.role}
                </span>
                <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase border ${statusBadgeClass}`}>
                  {statusVal}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-3 text-xs text-emerald-100/80">
                <div className="flex items-center gap-1.5 font-mono bg-black/20 px-2.5 py-1 rounded-lg border border-white/10">
                  <span className="text-emerald-300/70 text-[10px] uppercase font-bold">ID:</span>
                  <span className="font-bold text-white">{staff.identifier}</span>
                  <button
                    type="button"
                    onClick={() => copyToClipboard(staff.identifier, `id-${staff.id}`)}
                    className="ms-1 p-1.5 -my-1 text-emerald-300 hover:text-white transition-colors cursor-pointer"
                    title="Copy Staff ID"
                  >
                    {copiedKey === `id-${staff.id}` ? (
                      <Check className="w-3.5 h-3.5 text-emerald-300" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                  </button>
                </div>

                <div className="flex items-center gap-1">
                  <Building2 className="w-3.5 h-3.5 text-emerald-300/80" />
                  <span>{schoolData?.name || "Beacon Grammar School"}</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Modal Body */}
        <div className="flex-1 overflow-y-auto overscroll-contain p-5 sm:p-6 space-y-5 text-slate-800">
          {/* 1. Contact & Quick Connect */}
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-0.5">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                {isRtl ? "براہ راست رابطہ اور واٹس ایپ" : "Direct Contact & WhatsApp"}
              </span>
              <div className="flex items-center gap-2">
                <Phone className="w-4 h-4 text-emerald-600" />
                <span className="font-bold text-slate-900 text-sm font-mono">{staff.phone || "No phone registered"}</span>
              </div>
              {staff.email && (
                <div className="flex items-center gap-1.5 text-xs text-slate-500">
                  <Mail className="w-3.5 h-3.5 text-slate-400" />
                  <span>{staff.email}</span>
                </div>
              )}
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              {staff.phone && (
                <a
                  href={formatWhatsAppUrl(
                    staff.phone,
                    `Assalam-o-Alaikum ${staff.name}, from ${schoolData?.name || "School"}.`
                  )}
                  target="_blank"
                  rel="noreferrer"
                  className="px-3.5 py-2 min-h-[44px] rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs flex items-center gap-1.5 shadow-2xs transition-all"
                >
                  <MessageSquare className="w-3.5 h-3.5" />
                  <span>WhatsApp</span>
                </a>
              )}
              <button
                type="button"
                onClick={() =>
                  copyToClipboard(
                    `Staff Member: ${staff.name}\nRole: ${staff.role}\nStatus: ${statusVal}\nLogin ID: ${staff.identifier}\nPhone: ${staff.phone || "N/A"}`,
                    `card-${staff.id}`
                  )
                }
                className="px-3 py-2 min-h-[44px] rounded-xl bg-white border border-slate-300 hover:bg-slate-100 text-slate-700 font-medium text-xs flex items-center gap-1.5 transition-colors shadow-2xs cursor-pointer"
              >
                {copiedKey === `card-${staff.id}` ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5 text-slate-400" />
                    <span>Copy Info</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Admin Quick Status Switcher (Principal Only) */}
          {canManageStatus && onChangeStatus && (
            <div className="p-3.5 rounded-xl bg-white border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                  {isRtl ? "اکاؤنٹ اسٹیٹس کنٹرول" : "Account Access Status"}
                </span>
                <span className="text-xs text-slate-600">
                  {statusVal === "ACTIVE"
                    ? "Portal login & active attendance enabled"
                    : statusVal === "SUSPENDED"
                    ? "Account suspended — login blocked"
                    : "Account inactive — hidden from active rosters"}
                </span>
              </div>
              <div className="flex items-center gap-1.5">
                {(["ACTIVE", "SUSPENDED", "INACTIVE"] as AccountStatus[]).map((stOpt) => {
                  const isCurrent = statusVal === stOpt;
                  return (
                    <button
                      key={stOpt}
                      type="button"
                      onClick={() => onChangeStatus(staff, stOpt)}
                      className={`px-3 py-2 rounded-lg text-[11px] font-bold border transition-all min-h-[44px] cursor-pointer ${
                        isCurrent
                          ? stOpt === "ACTIVE"
                            ? "bg-emerald-600 text-white border-emerald-600 shadow-2xs"
                            : stOpt === "SUSPENDED"
                            ? "bg-rose-600 text-white border-rose-600 shadow-2xs"
                            : "bg-amber-500 text-white border-amber-500 shadow-2xs"
                          : "bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100"
                      }`}
                    >
                      {stOpt === "ACTIVE" ? "Active" : stOpt === "SUSPENDED" ? "Suspended" : "Inactive"}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* 2. Assigned Classes & Subjects (TEACHER) OR Finance Scope (ACCOUNTANT) */}
          {staff.role === "TEACHER" ? (
            <div className="space-y-3">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <div className="flex items-center gap-2">
                  <BookOpen className="w-4 h-4 text-emerald-600" />
                  <h4 className="font-extrabold text-sm text-slate-900 tracking-tight">
                    {isRtl ? "تفویض کردہ کلاسز اور مضامین" : "Assigned Classes & Subjects"}
                  </h4>
                </div>
                <span className="text-xs font-semibold text-slate-500">
                  {assignedClasses.length} In-Charge • {teacherSlots.length} Weekly Periods
                </span>
              </div>

              {distinctSubjects.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[11px] font-bold text-slate-400 uppercase mr-1">Subjects:</span>
                  {distinctSubjects.map((subj) => (
                    <span
                      key={subj}
                      className="px-2.5 py-0.5 rounded-full bg-[#ECFDF5] text-[#059669] border border-emerald-200 text-xs font-bold"
                    >
                      {subj}
                    </span>
                  ))}
                </div>
              )}

              {assignedClasses.length > 0 && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {assignedClasses.map((cls) => (
                    <div
                      key={cls.id}
                      className="p-3 rounded-xl bg-emerald-50/70 border border-emerald-200/80 flex items-center justify-between"
                    >
                      <div className="flex items-center gap-2.5">
                        <div className="p-2 rounded-lg bg-emerald-600 text-white">
                          <GraduationCap className="w-4 h-4" />
                        </div>
                        <div>
                          <div className="font-bold text-slate-900 text-xs">
                            {cls.name} - Section {cls.section}
                          </div>
                          <div className="text-[10px] text-emerald-700 font-semibold">Class Teacher in Charge</div>
                        </div>
                      </div>
                      <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-white border border-emerald-200 text-emerald-800">
                        {cls.student_count || 0} Students
                      </span>
                    </div>
                  ))}
                </div>
              )}

              {teacherSlots.length > 0 ? (
                <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-2xs">
                  <div className="px-3.5 py-2 bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-500 uppercase tracking-wider flex items-center justify-between">
                    <span>Weekly Timetable Periods</span>
                    <span>{teacherSlots.length} Total</span>
                  </div>
                  <div className="divide-y divide-slate-100 max-h-52 overflow-y-auto">
                    {teacherSlots.map((slot) => {
                      const matchedPeriod = resolvePeriodForSlot(schoolPeriods, slot);
                      const periodLabel = slot.period_label || matchedPeriod?.label;
                      return (
                        <div
                          key={slot.id}
                          className="p-2.5 px-3.5 flex flex-wrap items-center justify-between gap-2 hover:bg-slate-50/80 transition-colors text-xs"
                        >
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-bold px-2 py-0.5 rounded bg-slate-100 text-slate-700 text-[10px]">
                              {slot.day_of_week}
                            </span>
                            {periodLabel && (
                              <span className="font-bold px-2 py-0.5 rounded bg-slate-900 text-white text-[10px]">
                                {periodLabel}
                              </span>
                            )}
                            <div>
                              <span className="font-bold text-slate-900">{slot.subject}</span>
                              <span className="text-slate-400 mx-1.5">•</span>
                              <span className="text-slate-600">
                                {slot.class_name} - {slot.section}
                              </span>
                            </div>
                          </div>
                          <div className="flex items-center gap-1 font-mono text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                            <Clock className="w-3 h-3 text-emerald-600" />
                            <span>
                              {formatTime12h(slot.start_time)} – {formatTime12h(slot.end_time)}
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ) : (
                assignedClasses.length === 0 && (
                  <div className="p-5 rounded-xl bg-slate-50 border border-dashed border-slate-300 text-center space-y-1">
                    <BookOpen className="w-7 h-7 text-slate-400 mx-auto" />
                    <div className="font-bold text-slate-700 text-xs">No Classes or Timetable Periods Assigned Yet</div>
                  </div>
                )
              )}
            </div>
          ) : (
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <CreditCard className="w-4 h-4 text-emerald-600" />
                <h4 className="font-extrabold text-sm text-slate-900 tracking-tight">
                  Financial & Administrative Scope
                </h4>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 mt-0.5 flex-shrink-0" />
                  <div>
                    <div className="font-bold text-slate-900">Student Fee Registers</div>
                    <div className="text-[11px] text-slate-500">Record cash, bank, JazzCash & Easypaisa dues</div>
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 mt-0.5 flex-shrink-0" />
                  <div>
                    <div className="font-bold text-slate-900">Fee Receipts & Reminders</div>
                    <div className="text-[11px] text-slate-500">Print vouchers & send 1-tap WhatsApp nudges</div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* 3. Monthly Attendance Summary + Today Snapshot */}
          <div className="space-y-3 pt-3 border-t border-slate-100">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <CalendarCheck className="w-4 h-4 text-emerald-600" />
                <h4 className="font-extrabold text-sm text-slate-900 tracking-tight">
                  {isRtl ? "ماہانہ حاضری کا خلاصہ" : "Monthly Attendance Summary"}
                </h4>
              </div>

              {/* Month / Year Selector */}
              <div className="flex flex-wrap items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-slate-400" />
                <select
                  value={selectedMonth}
                  onChange={(e) => setSelectedMonth(Number(e.target.value))}
                  className="px-2.5 py-2 min-h-[44px] rounded-lg border border-slate-200 bg-white text-xs font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                >
                  {MONTH_NAMES.map((m, idx) => (
                    <option key={m} value={idx}>
                      {m}
                    </option>
                  ))}
                </select>
                <select
                  value={selectedYear}
                  onChange={(e) => setSelectedYear(Number(e.target.value))}
                  className="px-2.5 py-2 min-h-[44px] rounded-lg border border-slate-200 bg-white text-xs font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                >
                  {[2025, 2026, 2027].map((yr) => (
                    <option key={yr} value={yr}>
                      {yr}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Monthly Counts Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center">
              <div className="p-2.5 rounded-xl bg-emerald-50/70 border border-emerald-200/80">
                <div className="text-[10px] font-bold uppercase text-emerald-700">Present</div>
                <div className="text-lg font-extrabold text-emerald-800">{monthlySummary.present}</div>
              </div>
              <div className="p-2.5 rounded-xl bg-amber-50/70 border border-amber-200/80">
                <div className="text-[10px] font-bold uppercase text-amber-700">Late</div>
                <div className="text-lg font-extrabold text-amber-800">{monthlySummary.late}</div>
              </div>
              <div className="p-2.5 rounded-xl bg-indigo-50/70 border border-indigo-200/80">
                <div className="text-[10px] font-bold uppercase text-indigo-700">Leave</div>
                <div className="text-lg font-extrabold text-indigo-800">{monthlySummary.onLeave}</div>
              </div>
              <div className="p-2.5 rounded-xl bg-rose-50/70 border border-rose-200/80">
                <div className="text-[10px] font-bold uppercase text-rose-700">Absent</div>
                <div className="text-lg font-extrabold text-rose-800">{monthlySummary.absent}</div>
              </div>
            </div>

            {/* Today's Check-In / Check-Out Snapshot */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 space-y-0.5">
                <span className="text-[10px] font-bold uppercase text-slate-400">Today Check-In</span>
                <div className="text-sm font-extrabold text-slate-900 font-mono">
                  {todayAtt?.check_in_time || "—"}
                </div>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 space-y-0.5">
                <span className="text-[10px] font-bold uppercase text-slate-400">Today Check-Out</span>
                <div className="text-sm font-extrabold text-slate-900 font-mono">
                  {todayAtt?.check_out_time || "—"}
                </div>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 space-y-0.5 flex flex-col justify-between">
                <span className="text-[10px] font-bold uppercase text-slate-400">Today Status</span>
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                      todayAtt?.status === "PRESENT"
                        ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                        : todayAtt?.status === "LATE"
                        ? "bg-amber-50 text-amber-700 border border-amber-200"
                        : todayAtt?.status === "ON_LEAVE"
                        ? "bg-indigo-50 text-indigo-700 border border-indigo-200"
                        : "bg-rose-50 text-rose-700 border border-rose-200"
                    }`}
                  >
                    {todayAtt?.status || "UNMARKED"}
                  </span>
                  {onOpenStaffAttendance && (
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onOpenStaffAttendance();
                      }}
                      className="text-[11px] font-bold text-[#0B3B2E] hover:underline flex items-center gap-0.5 cursor-pointer"
                    >
                      <span>Register</span>
                      <ChevronRight className="w-3 h-3 rtl:rotate-180" />
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="sticky bottom-0 bg-slate-50 border-t border-slate-100 p-3 sm:p-4 flex items-center justify-between flex-shrink-0 z-10">
          <div className="text-[11px] text-slate-500">
            Role: <strong className="text-slate-700">{staff.role}</strong> • Status:{" "}
            <strong className="text-slate-700">{statusVal}</strong>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2.5 min-h-[44px] rounded-xl bg-[#0B3B2E] hover:bg-[#082C22] text-white font-semibold text-xs shadow-2xs transition-colors cursor-pointer"
          >
            {isRtl ? "بند کریں" : "Close Profile"}
          </button>
        </div>
      </div>
    </div>
  );
}
