"use client";

import React, { useMemo, useState } from "react";
import {
  Download,
  UserCheck,
  Clock,
  Edit3,
  UserPlus,
  Calendar,
  Search,
  ArrowUpDown,
} from "lucide-react";
import {
  School,
  StaffAttendanceRecord,
  StaffAttendanceStatus,
  User,
} from "@/lib/types";
import {
  formatTime12h,
  getTodayDateStr,
  parseTimeTo24h,
  saveStaffAttendanceRecord,
  timeToMinutes,
} from "@/lib/store";
import { useLanguage } from "@/context/LanguageContext";
import PaginationControls from "@/components/PaginationControls";
import {
  CountUp,
  EmptyState,
  Eyebrow,
  ModalShell,
  Reveal,
  SectionCard,
  SlidingTabs,
  getInitials,
  getMonSatWeekDates,
  humanizeStatus,
} from "./ui";

interface StaffAttendanceTabProps {
  school: School | null;
  schoolId: string;
  staff: User[];
  selectedDate: string;
  onDateChange: (date: string) => void;
  recordsForDate: StaffAttendanceRecord[];
  allStaffAttendance: StaffAttendanceRecord[];
  onRefresh: () => void;
  onToast: (message: string, onUndo?: () => void) => void;
}

const PAGE_SIZE = 10;

export default function StaffAttendanceTab({
  school,
  schoolId,
  staff,
  selectedDate,
  onDateChange,
  recordsForDate,
  allStaffAttendance,
  onRefresh,
  onToast,
}: StaffAttendanceTabProps) {
  const { isRtl } = useLanguage();

  const [statusFilter, setStatusFilter] = useState<
    "ALL" | "PRESENT" | "LATE" | "ABSENT" | "ON_LEAVE" | "UNMARKED"
  >("ALL");
  const [roleFilter, setRoleFilter] = useState<"ALL" | "TEACHER" | "ACCOUNTANT">("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [sortAsc, setSortAsc] = useState(true);
  const [page, setPage] = useState(1);

  // Override / Mark Attendance Modal
  const [editModal, setEditModal] = useState<{
    member: User;
    existing: StaffAttendanceRecord | null;
    status: StaffAttendanceStatus;
    checkIn24: string;
    checkOut24: string;
    reason: string;
  } | null>(null);
  const [editError, setEditError] = useState<string | null>(null);

  // Assign Substitute Modal
  const [subModal, setSubModal] = useState<{
    member: User;
    existing: StaffAttendanceRecord | null;
    substituteId: string;
    note: string;
  } | null>(null);

  const activeStaff = useMemo(
    () => staff.filter((s) => (s.status || "ACTIVE") === "ACTIVE"),
    [staff]
  );

  const activeTeachers = useMemo(
    () => activeStaff.filter((s) => s.role === "TEACHER"),
    [activeStaff]
  );

  const recordMap = useMemo(() => {
    const map = new Map<string, StaffAttendanceRecord>();
    recordsForDate.forEach((r) => map.set(r.user_id, r));
    return map;
  }, [recordsForDate]);

  // Fixed Headline Math: "X in school (Y on time, Z late)"
  const headlineStats = useMemo(() => {
    let onTime = 0;
    let late = 0;
    let absent = 0;
    let onLeave = 0;
    let unmarked = 0;

    activeStaff.forEach((m) => {
      const rec = recordMap.get(m.id);
      if (!rec) unmarked += 1;
      else if (rec.status === "PRESENT") onTime += 1;
      else if (rec.status === "LATE") late += 1;
      else if (rec.status === "ON_LEAVE") onLeave += 1;
      else absent += 1;
    });

    return {
      total: activeStaff.length,
      inSchool: onTime + late,
      onTime,
      late,
      absent,
      onLeave,
      unmarked,
    };
  }, [activeStaff, recordMap]);

  const cutoffMinutes = useMemo(
    () => timeToMinutes(school?.late_cutoff || "08:15"),
    [school?.late_cutoff]
  );

  const computeLateMinutes = (checkInStr: string | null | undefined): number => {
    if (!checkInStr) return 0;
    const mins = timeToMinutes(parseTimeTo24h(checkInStr));
    return mins > cutoffMinutes ? mins - cutoffMinutes : 0;
  };

  // Pin absent / unmarked staff at the top cleanly
  const combinedRows = useMemo(() => {
    const rows = activeStaff.map((member) => {
      const rec = recordMap.get(member.id) || null;
      const effectiveStatus = rec?.status || "UNMARKED";
      const isUrgentTop = effectiveStatus === "UNMARKED" || effectiveStatus === "ABSENT";
      return { member, rec, effectiveStatus, isUrgentTop };
    });

    const filtered = rows.filter((row) => {
      if (roleFilter !== "ALL" && row.member.role !== roleFilter) return false;
      if (statusFilter !== "ALL" && row.effectiveStatus !== statusFilter) return false;
      const q = searchQuery.trim().toLowerCase();
      if (q) {
        return (
          row.member.name.toLowerCase().includes(q) ||
          (row.member.phone || "").toLowerCase().includes(q) ||
          row.member.identifier.toLowerCase().includes(q)
        );
      }
      return true;
    });

    return filtered.sort((a, b) => {
      if (a.isUrgentTop !== b.isUrgentTop) return a.isUrgentTop ? -1 : 1;
      const cmp = a.member.name.localeCompare(b.member.name);
      return sortAsc ? cmp : -cmp;
    });
  }, [activeStaff, recordMap, roleFilter, statusFilter, searchQuery, sortAsc]);

  const totalPages = Math.max(1, Math.ceil(combinedRows.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginatedRows = combinedRows.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  // Weekly Mon-Sat Trend Mini-Chart
  const weeklyTrend = useMemo(() => {
    const days = getMonSatWeekDates(0);
    return days.map((d) => {
      const recs = allStaffAttendance.filter((r) => r.date === d.dateStr);
      const present = recs.filter(
        (r) => r.status === "PRESENT" || r.status === "LATE"
      ).length;
      const pct =
        activeStaff.length > 0 && recs.length > 0
          ? Math.round((present / activeStaff.length) * 100)
          : 0;
      return { ...d, hasRecord: recs.length > 0, present, pct };
    });
  }, [allStaffAttendance, activeStaff.length]);

  const openMarkModal = (member: User, existing: StaffAttendanceRecord | null) => {
    setEditError(null);
    setEditModal({
      member,
      existing,
      status: existing?.status || "PRESENT",
      checkIn24: existing?.check_in_time ? parseTimeTo24h(existing.check_in_time) : "08:00",
      checkOut24: existing?.check_out_time ? parseTimeTo24h(existing.check_out_time) : "",
      reason: "",
    });
  };

  const handleSaveMark = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editModal) return;
    const { member, existing, status, checkIn24, checkOut24, reason } = editModal;

    const isChangingStatus = Boolean(existing && existing.status !== status);
    if (isChangingStatus && reason.trim().length < 3) {
      setEditError(
        isRtl
          ? "اسٹیٹس تبدیل کرنے کے لیے مختصر وجہ تحریر کرنا ضروری ہے۔"
          : "Please enter a brief audit reason when overriding attendance status."
      );
      return;
    }

    const previousSnapshot = existing ? { ...existing } : null;
    const formattedIn =
      status === "ABSENT" || status === "ON_LEAVE"
        ? null
        : checkIn24
        ? formatTime12h(checkIn24)
        : null;
    const formattedOut =
      status === "ABSENT" || status === "ON_LEAVE"
        ? null
        : checkOut24
        ? formatTime12h(checkOut24)
        : null;

    const auditNote = reason.trim()
      ? `${isChangingStatus ? `[Override: ${humanizeStatus(existing!.status, false)} → ${humanizeStatus(status, false)}] ` : ""}${reason.trim()}`
      : existing?.notes || `Marked by Principal on ${selectedDate}`;

    saveStaffAttendanceRecord(schoolId, {
      user_id: member.id,
      date: selectedDate,
      status,
      check_in_time: formattedIn,
      check_out_time: formattedOut,
      notes: auditNote,
    });

    setEditModal(null);
    onRefresh();

    onToast(
      isRtl
        ? `${member.name} کی حاضری محفوظ ہو گئی`
        : `Saved ${member.name} as ${humanizeStatus(status, false)}`,
      previousSnapshot
        ? () => {
            saveStaffAttendanceRecord(schoolId, {
              user_id: member.id,
              date: selectedDate,
              status: previousSnapshot.status,
              check_in_time: previousSnapshot.check_in_time,
              check_out_time: previousSnapshot.check_out_time,
              notes: previousSnapshot.notes,
            });
            onRefresh();
          }
        : undefined
    );
  };

  const handleAssignSubstitute = (e: React.FormEvent) => {
    e.preventDefault();
    if (!subModal || !subModal.substituteId) return;
    const subTeacher = activeTeachers.find((t) => t.id === subModal.substituteId);
    if (!subTeacher) return;

    const prevRecord = subModal.existing ? { ...subModal.existing } : null;
    const baseStatus: StaffAttendanceStatus = subModal.existing?.status || "ABSENT";
    const subAudit = `Substitute: ${subTeacher.name}${subModal.note.trim() ? ` (${subModal.note.trim()})` : ""}`;

    saveStaffAttendanceRecord(schoolId, {
      user_id: subModal.member.id,
      date: selectedDate,
      status: baseStatus,
      check_in_time: subModal.existing?.check_in_time || null,
      check_out_time: subModal.existing?.check_out_time || null,
      notes: subModal.existing?.notes ? `${subModal.existing.notes} · ${subAudit}` : subAudit,
    });

    setSubModal(null);
    onRefresh();
    onToast(
      isRtl
        ? `${subTeacher.name} کو متبادل استاد مقرر کیا گیا`
        : `Substitute ${subTeacher.name} logged for ${subModal.member.name}`,
      prevRecord
        ? () => {
            saveStaffAttendanceRecord(schoolId, {
              user_id: prevRecord.user_id,
              date: selectedDate,
              status: prevRecord.status,
              check_in_time: prevRecord.check_in_time,
              check_out_time: prevRecord.check_out_time,
              notes: prevRecord.notes,
            });
            onRefresh();
          }
        : undefined
    );
  };

  const handleExportCsv = () => {
    const headers = ["Date", "Staff Name", "Role", "Status", "Check In", "Check Out", "Late Mins", "Audit Note"];
    const rows = combinedRows.map(({ member, rec, effectiveStatus }) => [
      selectedDate,
      `"${member.name.replace(/"/g, '""')}"`,
      member.role,
      humanizeStatus(effectiveStatus, false),
      rec?.check_in_time || "-",
      rec?.check_out_time || "-",
      rec?.status === "LATE" ? String(computeLateMinutes(rec.check_in_time)) : "0",
      `"${(rec?.notes || "").replace(/"/g, '""')}"`,
    ]);
    const csv = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `staff-attendance-${selectedDate}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    onToast(isRtl ? "CSV رپورٹ ڈاؤن لوڈ ہو گئی" : `Exported CSV for ${selectedDate}`);
  };

  const getBadgeStyle = (status: string) => {
    switch (status) {
      case "PRESENT":
        return "bg-[#ECFDF5] text-[#059669] border-emerald-200";
      case "LATE":
        return "bg-amber-50 text-amber-800 border-amber-200";
      case "ABSENT":
        return "bg-rose-50 text-rose-700 border-rose-200";
      case "ON_LEAVE":
        return "bg-amber-50 text-amber-800 border-amber-200";
      default:
        return "bg-slate-100 text-[#5B6B66] border-slate-200";
    }
  };

  return (
    <div className="space-y-6">
      {/* Header + Fixed Headline Math */}
      <Reveal index={0}>
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <Eyebrow>{isRtl ? "روزانہ اسٹاف حاضری" : "STAFF ATTENDANCE"}</Eyebrow>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#052E2B] mt-1">
              {isRtl
                ? `${headlineStats.inSchool} اسکول میں (${headlineStats.onTime} وقت پر، ${headlineStats.late} تاخیر)`
                : `${headlineStats.inSchool} in school (${headlineStats.onTime} on time, ${headlineStats.late} late)`}
            </h1>
            <p className="text-sm text-[#5B6B66] mt-1 tabular-nums">
              {isRtl
                ? `کل ${headlineStats.total} فعال اسٹاف · ${headlineStats.absent} غیر حاضر · ${headlineStats.onLeave} رخصت · ${headlineStats.unmarked} غیر نشان زدہ`
                : `${headlineStats.total} active staff · ${headlineStats.absent} absent · ${headlineStats.onLeave} on leave · ${headlineStats.unmarked} unmarked`}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative">
              <Calendar className="w-4 h-4 text-[#059669] absolute start-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="date"
                value={selectedDate}
                max={getTodayDateStr()}
                onChange={(e) => {
                  onDateChange(e.target.value);
                  setPage(1);
                }}
                aria-label="Attendance date"
                className="ps-10 pe-4 min-h-[44px] rounded-full bg-white border border-emerald-200 text-sm font-semibold text-[#052E2B] focus:outline-none focus:border-[#059669] tabular-nums"
              />
            </div>

            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[44px] rounded-full bg-white hover:bg-[#ECFDF5] border border-emerald-200 text-sm font-semibold text-[#052E2B] transition-colors cursor-pointer"
            >
              <Download className="w-4 h-4 text-[#059669]" />
              <span>{isRtl ? "برآمد کریں" : "Export CSV"}</span>
            </button>
          </div>
        </div>
      </Reveal>

      {/* Weekly Mini-Trend + Summary Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <Reveal index={1} className="lg:col-span-7">
          <SectionCard className="h-full flex flex-col justify-between gap-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <Eyebrow>{isRtl ? "ہفتہ وار حاضری" : "WEEKLY TREND"}</Eyebrow>
                <p className="text-base font-bold text-[#052E2B] mt-0.5">
                  {isRtl ? "اس ہفتے اسٹاف کی حاضری" : "Faculty presence (Mon–Sat)"}
                </p>
              </div>
              <span className="text-xs font-semibold text-[#5B6B66] tabular-nums">
                {isRtl ? "لیٹ کٹ آف:" : "Late cutoff:"}{" "}
                <strong className="text-[#052E2B]">{formatTime12h(school?.late_cutoff || "08:15")}</strong>
              </span>
            </div>

            <div className="grid grid-cols-6 gap-2 sm:gap-3 items-end h-28 pt-2 px-2 rounded-2xl bg-[#F6FAF8] border border-emerald-100">
              {weeklyTrend.map((day) => (
                <button
                  key={day.dateStr}
                  type="button"
                  onClick={() => {
                    onDateChange(day.dateStr);
                    setPage(1);
                  }}
                  className="flex flex-col items-center justify-end h-full gap-1 cursor-pointer"
                >
                  <div className="w-full max-w-[34px] h-16 flex flex-col justify-end items-center">
                    {day.hasRecord ? (
                      <div
                        className={`w-full rounded-t-xl transition-all ${
                          day.dateStr === selectedDate
                            ? "bg-[#052E2B]"
                            : "bg-gradient-to-t from-[#059669] to-[#10B981]"
                        }`}
                        style={{ height: `${Math.max(18, day.pct)}%` }}
                        title={`${day.present}/${activeStaff.length} (${day.pct}%)`}
                      />
                    ) : (
                      <div className="w-full h-10 rounded-t-xl border border-dashed border-emerald-200" />
                    )}
                  </div>
                  <span
                    className={`text-xs tabular-nums ${
                      day.dateStr === selectedDate
                        ? "font-bold text-[#059669]"
                        : "text-[#5B6B66]"
                    }`}
                  >
                    {isRtl ? day.dayShortUr : day.dayShort}
                  </span>
                </button>
              ))}
            </div>
          </SectionCard>
        </Reveal>

        <Reveal index={2} className="lg:col-span-5">
          <SectionCard className="h-full grid grid-cols-2 gap-3">
            <div className="p-3.5 rounded-2xl bg-[#ECFDF5]/70 border border-emerald-100">
              <p className="text-xs font-semibold text-[#5B6B66]">
                {isRtl ? "وقت پر حاضر" : "On time"}
              </p>
              <p className="text-2xl font-bold text-[#059669] mt-1 tabular-nums">
                <CountUp value={headlineStats.onTime} />
              </p>
            </div>
            <div className="p-3.5 rounded-2xl bg-amber-50/70 border border-amber-100">
              <p className="text-xs font-semibold text-amber-900">
                {isRtl ? "تاخیر" : "Late arrivals"}
              </p>
              <p className="text-2xl font-bold text-amber-800 mt-1 tabular-nums">
                <CountUp value={headlineStats.late} />
              </p>
            </div>
            <div className="p-3.5 rounded-2xl bg-rose-50/70 border border-rose-100">
              <p className="text-xs font-semibold text-rose-800">
                {isRtl ? "غیر حاضر / رخصت" : "Absent / On leave"}
              </p>
              <p className="text-2xl font-bold text-rose-700 mt-1 tabular-nums">
                <CountUp value={headlineStats.absent + headlineStats.onLeave} />
              </p>
            </div>
            <div className="p-3.5 rounded-2xl bg-[#F6FAF8] border border-emerald-100">
              <p className="text-xs font-semibold text-[#5B6B66]">
                {isRtl ? "غیر نشان زدہ" : "Not marked"}
              </p>
              <p className="text-2xl font-bold text-[#052E2B] mt-1 tabular-nums">
                <CountUp value={headlineStats.unmarked} />
              </p>
            </div>
          </SectionCard>
        </Reveal>
      </div>

      {/* Filter Bar */}
      <Reveal index={3}>
        <SectionCard padding="p-4">
          <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3">
            <div className="overflow-x-auto scrollbar-none pb-1 xl:pb-0">
              <SlidingTabs
                layoutId="staffAttStatusTabs"
                value={statusFilter}
                onChange={(val) => {
                  setStatusFilter(val);
                  setPage(1);
                }}
                options={[
                  { value: "ALL", label: isRtl ? "سب" : "All", count: headlineStats.total },
                  { value: "UNMARKED", label: isRtl ? "غیر نشان زدہ" : "Not marked", count: headlineStats.unmarked },
                  { value: "ABSENT", label: isRtl ? "غیر حاضر" : "Absent", count: headlineStats.absent },
                  { value: "LATE", label: isRtl ? "تاخیر" : "Late", count: headlineStats.late },
                  { value: "ON_LEAVE", label: isRtl ? "رخصت پر" : "On leave", count: headlineStats.onLeave },
                  { value: "PRESENT", label: isRtl ? "حاضر" : "Present", count: headlineStats.onTime },
                ]}
              />
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <div className="relative flex-1 sm:w-56">
                <Search className="w-4 h-4 text-[#059669] absolute start-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setPage(1);
                  }}
                  placeholder={isRtl ? "نام یا فون تلاش کریں…" : "Search staff…"}
                  className="w-full ps-10 pe-4 min-h-[44px] rounded-full bg-[#F6FAF8] border border-emerald-200 text-sm text-[#052E2B] focus:outline-none focus:border-[#059669]"
                />
              </div>

              <select
                value={roleFilter}
                onChange={(e) => {
                  setRoleFilter(e.target.value as "ALL" | "TEACHER" | "ACCOUNTANT");
                  setPage(1);
                }}
                aria-label="Filter by role"
                className="px-4 min-h-[44px] rounded-full bg-[#F6FAF8] border border-emerald-200 text-sm font-semibold text-[#052E2B] focus:outline-none focus:border-[#059669]"
              >
                <option value="ALL">{isRtl ? "تمام عہدے" : "All roles"}</option>
                <option value="TEACHER">{isRtl ? "اساتذہ" : "Teachers"}</option>
                <option value="ACCOUNTANT">{isRtl ? "اکاؤنٹنٹ" : "Accountants"}</option>
              </select>
            </div>
          </div>
        </SectionCard>
      </Reveal>

      {/* Roster List / Table */}
      <Reveal index={4}>
        <SectionCard padding="p-0 overflow-hidden">
          {combinedRows.length === 0 ? (
            <div className="p-6">
              <EmptyState
                icon={<UserCheck className="w-6 h-6" />}
                title={isRtl ? "کوئی اسٹاف ریکارڈ نہیں ملا" : "No matching staff records"}
                description={
                  isRtl
                    ? "تلاش یا فلٹر تبدیل کر کے دوبارہ کوشش کریں۔"
                    : "Try clearing your search or status filter."
                }
                actionLabel={isRtl ? "فلٹر صاف کریں" : "Reset filters"}
                onAction={() => {
                  setStatusFilter("ALL");
                  setRoleFilter("ALL");
                  setSearchQuery("");
                  setPage(1);
                }}
              />
            </div>
          ) : (
            <>
              {/* Desktop Sticky Table */}
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-start border-collapse">
                  <thead className="sticky top-0 z-10 bg-[#F6FAF8] border-b border-emerald-100 text-xs uppercase tracking-[0.06em] text-[#5B6B66]">
                    <tr>
                      <th className="py-3.5 px-5 font-bold text-start">
                        <button
                          type="button"
                          onClick={() => setSortAsc((s) => !s)}
                          className="inline-flex items-center gap-1.5 hover:text-[#052E2B] cursor-pointer"
                        >
                          <span>{isRtl ? "اسٹاف ممبر" : "Staff member"}</span>
                          <ArrowUpDown className="w-3.5 h-3.5" />
                        </button>
                      </th>
                      <th className="py-3.5 px-4 font-bold text-start">
                        {isRtl ? "اسٹیٹس" : "Status"}
                      </th>
                      <th className="py-3.5 px-4 font-bold text-start">
                        {isRtl ? "آمد و رخصت" : "Check-in / out"}
                      </th>
                      <th className="py-3.5 px-4 font-bold text-start">
                        {isRtl ? "آڈٹ نوٹ" : "Note / Substitute"}
                      </th>
                      <th className="py-3.5 px-5 font-bold text-end">
                        {isRtl ? "اقدامات" : "Actions"}
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-emerald-100/70">
                    {paginatedRows.map(({ member, rec, effectiveStatus, isUrgentTop }) => {
                      const lateMins =
                        rec?.status === "LATE" ? computeLateMinutes(rec.check_in_time) : 0;
                      const needsSub =
                        effectiveStatus === "ABSENT" || effectiveStatus === "ON_LEAVE";

                      return (
                        <tr
                          key={member.id}
                          className={`group transition-colors ${
                            isUrgentTop
                              ? "bg-amber-50/35 hover:bg-amber-50/60"
                              : "hover:bg-[#F6FAF8]"
                          }`}
                        >
                          <td className="py-3.5 px-5">
                            <div className="flex items-center gap-3">
                              <div className="w-10 h-10 rounded-full bg-[#ECFDF5] border border-emerald-200 text-[#052E2B] font-bold text-xs flex items-center justify-center flex-shrink-0">
                                {getInitials(member.name)}
                              </div>
                              <div className="min-w-0">
                                <p className="text-sm font-semibold text-[#052E2B] truncate">
                                  {member.name}
                                </p>
                                <p className="text-xs text-[#5B6B66] tabular-nums">
                                  {member.role === "ACCOUNTANT"
                                    ? isRtl
                                      ? "اکاؤنٹنٹ"
                                      : "Accountant"
                                    : isRtl
                                    ? "استاد"
                                    : "Teacher"}{" "}
                                  · {member.phone}
                                </p>
                              </div>
                            </div>
                          </td>

                          <td className="py-3.5 px-4">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span
                                className={`inline-flex items-center px-3 py-1 rounded-full border text-xs font-bold ${getBadgeStyle(
                                  effectiveStatus
                                )}`}
                              >
                                {humanizeStatus(effectiveStatus, isRtl)}
                              </span>
                              {lateMins > 0 && (
                                <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 text-xs font-semibold tabular-nums">
                                  +{lateMins}m
                                </span>
                              )}
                            </div>
                          </td>

                          <td className="py-3.5 px-4 text-xs text-[#052E2B] tabular-nums">
                            {rec?.check_in_time ? (
                              <span className="inline-flex items-center gap-1.5">
                                <Clock className="w-3.5 h-3.5 text-[#059669]" />
                                {rec.check_in_time}
                                {rec.check_out_time ? ` → ${rec.check_out_time}` : ""}
                              </span>
                            ) : (
                              <span className="text-[#5B6B66]">—</span>
                            )}
                          </td>

                          <td className="py-3.5 px-4 text-xs text-[#5B6B66] max-w-[240px] truncate">
                            {rec?.notes || (isRtl ? "کوئی نوٹ نہیں" : "No note logged")}
                          </td>

                          <td className="py-3.5 px-5 text-end">
                            <div className="inline-flex items-center justify-end gap-2">
                              {needsSub && member.role === "TEACHER" && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    setSubModal({
                                      member,
                                      existing: rec,
                                      substituteId:
                                        activeTeachers.find((t) => t.id !== member.id)?.id || "",
                                      note: "",
                                    })
                                  }
                                  className="px-3.5 py-2 min-h-[44px] rounded-full border border-emerald-200 bg-white hover:bg-[#ECFDF5] text-[#059669] text-xs font-bold transition-colors cursor-pointer"
                                >
                                  <span className="inline-flex items-center gap-1.5">
                                    <UserPlus className="w-3.5 h-3.5" />
                                    {isRtl ? "متبادل مقرر کریں" : "Assign Substitute"}
                                  </span>
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => openMarkModal(member, rec)}
                                className={`px-4 py-2 min-h-[44px] rounded-full text-xs font-bold transition-all cursor-pointer ${
                                  isUrgentTop
                                    ? "bg-[#059669] hover:bg-[#047857] text-white"
                                    : "bg-[#ECFDF5] hover:bg-[#059669] text-[#059669] hover:text-white md:opacity-85 group-hover:opacity-100"
                                }`}
                              >
                                <span className="inline-flex items-center gap-1.5">
                                  <Edit3 className="w-3.5 h-3.5" />
                                  {rec
                                    ? isRtl
                                      ? "تبدیل کریں"
                                      : "Override"
                                    : isRtl
                                    ? "نشان زد کریں"
                                    : "Mark"}
                                </span>
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Mobile Card List */}
              <div className="md:hidden divide-y divide-emerald-100">
                {paginatedRows.map(({ member, rec, effectiveStatus, isUrgentTop }) => {
                  const lateMins =
                    rec?.status === "LATE" ? computeLateMinutes(rec.check_in_time) : 0;
                  const needsSub =
                    effectiveStatus === "ABSENT" || effectiveStatus === "ON_LEAVE";
                  return (
                    <div
                      key={member.id}
                      className={`p-4 space-y-3 ${isUrgentTop ? "bg-amber-50/35" : "bg-white"}`}
                    >
                      <div className="flex items-center justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-10 h-10 rounded-full bg-[#ECFDF5] text-[#052E2B] font-bold text-xs flex items-center justify-center flex-shrink-0">
                            {getInitials(member.name)}
                          </div>
                          <div className="min-w-0">
                            <p className="text-sm font-bold text-[#052E2B] truncate">
                              {member.name}
                            </p>
                            <p className="text-xs text-[#5B6B66] tabular-nums">{member.phone}</p>
                          </div>
                        </div>
                        <span
                          className={`px-2.5 py-1 rounded-full border text-xs font-bold flex-shrink-0 ${getBadgeStyle(
                            effectiveStatus
                          )}`}
                        >
                          {humanizeStatus(effectiveStatus, isRtl)}
                          {lateMins > 0 ? ` +${lateMins}m` : ""}
                        </span>
                      </div>

                      {rec?.check_in_time && (
                        <p className="text-xs text-[#5B6B66] tabular-nums">
                          {isRtl ? "چیک ان:" : "Check-in:"} {rec.check_in_time}
                          {rec.check_out_time ? ` → ${rec.check_out_time}` : ""}
                        </p>
                      )}
                      {rec?.notes && (
                        <p className="text-xs text-[#5B6B66]">{rec.notes}</p>
                      )}

                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => openMarkModal(member, rec)}
                          className="flex-1 px-4 py-2 min-h-[44px] rounded-full bg-[#059669] text-white text-xs font-bold cursor-pointer"
                        >
                          {rec ? (isRtl ? "تبدیل کریں" : "Override") : isRtl ? "حاضری لگائیں" : "Mark"}
                        </button>
                        {needsSub && member.role === "TEACHER" && (
                          <button
                            type="button"
                            onClick={() =>
                              setSubModal({
                                member,
                                existing: rec,
                                substituteId:
                                  activeTeachers.find((t) => t.id !== member.id)?.id || "",
                                note: "",
                              })
                            }
                            className="flex-1 px-4 py-2 min-h-[44px] rounded-full border border-emerald-200 text-[#059669] text-xs font-bold cursor-pointer"
                          >
                            {isRtl ? "متبادل استاد" : "Substitute"}
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              {combinedRows.length > PAGE_SIZE && (
                <div className="p-4 border-t border-emerald-100">
                  <PaginationControls
                    currentPage={safePage}
                    totalItems={combinedRows.length}
                    pageSize={PAGE_SIZE}
                    onPageChange={setPage}
                  />
                </div>
              )}
            </>
          )}
        </SectionCard>
      </Reveal>

      {/* Mark / Override Modal (requires reason when changing status; uses native time pickers) */}
      <ModalShell
        open={Boolean(editModal)}
        onClose={() => setEditModal(null)}
        eyebrow={isRtl ? "حاضری ریکارڈ" : "STAFF ATTENDANCE"}
        title={
          editModal
            ? `${editModal.member.name} · ${selectedDate}`
            : ""
        }
      >
        {editModal && (
          <form onSubmit={handleSaveMark} className="space-y-4">
            <div>
              <label className="block text-xs font-bold uppercase tracking-[0.06em] text-[#5B6B66] mb-2">
                {isRtl ? "حاضری اسٹیٹس" : "Attendance status"}
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {(["PRESENT", "LATE", "ABSENT", "ON_LEAVE"] as StaffAttendanceStatus[]).map(
                  (st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() =>
                        setEditModal({ ...editModal, status: st })
                      }
                      className={`px-3 py-2.5 min-h-[44px] rounded-full text-xs font-bold border transition-colors cursor-pointer ${
                        editModal.status === st
                          ? "bg-[#059669] text-white border-[#059669]"
                          : "bg-white text-[#052E2B] border-emerald-200 hover:bg-[#ECFDF5]"
                      }`}
                    >
                      {humanizeStatus(st, isRtl)}
                    </button>
                  )
                )}
              </div>
            </div>

            {(editModal.status === "PRESENT" || editModal.status === "LATE") && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-[0.06em] text-[#5B6B66] mb-1.5">
                    {isRtl ? "آمد کا وقت" : "Check-in time"}
                  </label>
                  <input
                    type="time"
                    value={editModal.checkIn24}
                    onChange={(e) =>
                      setEditModal({ ...editModal, checkIn24: e.target.value })
                    }
                    className="w-full px-4 min-h-[44px] rounded-full bg-[#F6FAF8] border border-emerald-200 text-sm text-[#052E2B] tabular-nums focus:outline-none focus:border-[#059669]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase tracking-[0.06em] text-[#5B6B66] mb-1.5">
                    {isRtl ? "رخصت کا وقت" : "Check-out time"}
                  </label>
                  <input
                    type="time"
                    value={editModal.checkOut24}
                    onChange={(e) =>
                      setEditModal({ ...editModal, checkOut24: e.target.value })
                    }
                    className="w-full px-4 min-h-[44px] rounded-full bg-[#F6FAF8] border border-emerald-200 text-sm text-[#052E2B] tabular-nums focus:outline-none focus:border-[#059669]"
                  />
                </div>
              </div>
            )}

            <div>
              <label className="block text-xs font-bold uppercase tracking-[0.06em] text-[#5B6B66] mb-1.5">
                {editModal.existing && editModal.existing.status !== editModal.status
                  ? isRtl
                    ? "تبدیلی کی وجہ (لازمی)"
                    : "Override reason (required)"
                  : isRtl
                  ? "نوٹ (اختیاری)"
                  : "Audit note (optional)"}
              </label>
              <input
                type="text"
                value={editModal.reason}
                onChange={(e) => {
                  setEditModal({ ...editModal, reason: e.target.value });
                  setEditError(null);
                }}
                placeholder={
                  isRtl
                    ? "مثال: پرنسپل کی اجازت سے تاخیر معاف"
                    : "e.g. Approved medical visit / morning duty adjustment"
                }
                className="w-full px-4 min-h-[44px] rounded-full bg-[#F6FAF8] border border-emerald-200 text-sm text-[#052E2B] focus:outline-none focus:border-[#059669]"
              />
            </div>

            {editError && (
              <p className="text-xs font-semibold text-rose-700 bg-rose-50 px-4 py-2.5 rounded-2xl border border-rose-200">
                {editError}
              </p>
            )}

            <div className="flex justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setEditModal(null)}
                className="px-5 py-2.5 min-h-[44px] rounded-full border border-emerald-200 text-sm font-semibold text-[#052E2B] cursor-pointer"
              >
                {isRtl ? "منسوخ" : "Cancel"}
              </button>
              <button
                type="submit"
                className="px-5 py-2.5 min-h-[44px] rounded-full bg-[#059669] hover:bg-[#047857] text-white text-sm font-bold cursor-pointer"
              >
                {isRtl ? "محفوظ کریں" : "Save attendance"}
              </button>
            </div>
          </form>
        )}
      </ModalShell>

      {/* Assign Substitute Modal */}
      <ModalShell
        open={Boolean(subModal)}
        onClose={() => setSubModal(null)}
        eyebrow={isRtl ? "متبادل استاد" : "COVER ARRANGEMENT"}
        title={
          subModal
            ? isRtl
              ? `${subModal.member.name} کے لیے متبادل`
              : `Assign substitute for ${subModal.member.name}`
            : ""
        }
      >
        {subModal && (
          <form onSubmit={handleAssignSubstitute} className="space-y-4">
            <div>
              <label className="block text-xs font-bold uppercase tracking-[0.06em] text-[#5B6B66] mb-1.5">
                {isRtl ? "متبادل استاد منتخب کریں" : "Covering teacher"}
              </label>
              <select
                value={subModal.substituteId}
                onChange={(e) =>
                  setSubModal({ ...subModal, substituteId: e.target.value })
                }
                required
                className="w-full px-4 min-h-[44px] rounded-full bg-[#F6FAF8] border border-emerald-200 text-sm font-semibold text-[#052E2B] focus:outline-none focus:border-[#059669]"
              >
                {activeTeachers
                  .filter((t) => t.id !== subModal.member.id)
                  .map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name}
                    </option>
                  ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold uppercase tracking-[0.06em] text-[#5B6B66] mb-1.5">
                {isRtl ? "پیریڈ / تفصیل" : "Periods / note (optional)"}
              </label>
              <input
                type="text"
                value={subModal.note}
                onChange={(e) => setSubModal({ ...subModal, note: e.target.value })}
                placeholder={isRtl ? "مثال: پیریڈ 2 اور 4" : "e.g. Covering Periods 2 & 4"}
                className="w-full px-4 min-h-[44px] rounded-full bg-[#F6FAF8] border border-emerald-200 text-sm text-[#052E2B] focus:outline-none focus:border-[#059669]"
              />
            </div>
            <div className="flex justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setSubModal(null)}
                className="px-5 py-2.5 min-h-[44px] rounded-full border border-emerald-200 text-sm font-semibold text-[#052E2B] cursor-pointer"
              >
                {isRtl ? "منسوخ" : "Cancel"}
              </button>
              <button
                type="submit"
                className="px-5 py-2.5 min-h-[44px] rounded-full bg-[#059669] hover:bg-[#047857] text-white text-sm font-bold cursor-pointer"
              >
                {isRtl ? "محفوظ کریں" : "Assign substitute"}
              </button>
            </div>
          </form>
        )}
      </ModalShell>
    </div>
  );
}
