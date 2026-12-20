"use client";

import React, { useMemo, useState } from "react";
import {
  UserPlus,
  Search,
  MoreHorizontal,
  Trash2,
  Eye,
  EyeOff,
  Copy,
  Check,
  MessageCircle,
  Users,
  ArrowUpDown,
} from "lucide-react";
import {
  AccountStatus,
  School,
  SchoolClass,
  StaffAttendanceRecord,
  TimetableSlot,
  User,
} from "@/lib/types";
import {
  addStaff,
  deleteStaffMember,
  getStaffMonthlyAttendanceSummary,
  updateStaffStatus,
} from "@/lib/store";
import { getCredentialsNoticeWhatsAppUrl } from "@/lib/whatsapp";
import { useLanguage } from "@/context/LanguageContext";
import PaginationControls from "@/components/PaginationControls";
import {
  ConfirmDialog,
  EmptyState,
  Eyebrow,
  ModalShell,
  Reveal,
  SectionCard,
  SlidingTabs,
  getInitials,
  humanizeStatus,
} from "./ui";

interface StaffTabProps {
  school: School | null;
  schoolId: string;
  staff: User[];
  classes: SchoolClass[];
  timetableSlots: TimetableSlot[];
  staffAttendanceToday: StaffAttendanceRecord[];
  onSelectStaff: (member: User) => void;
  onRefresh: () => void;
  onToast: (message: string, onUndo?: () => void) => void;
}

const PAGE_SIZE = 10;

export default function StaffTab({
  school,
  schoolId,
  staff,
  classes,
  timetableSlots,
  staffAttendanceToday,
  onSelectStaff,
  onRefresh,
  onToast,
}: StaffTabProps) {
  const { isRtl } = useLanguage();

  const [statusFilter, setStatusFilter] = useState<"ALL" | AccountStatus>("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [sortAsc, setSortAsc] = useState(true);
  const [page, setPage] = useState(1);
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);

  const [addModal, setAddModal] = useState(false);
  const [newName, setNewName] = useState("");
  const [newPhone, setNewPhone] = useState("");
  const [newEmail, setNewEmail] = useState("");
  const [newRole, setNewRole] = useState<"TEACHER" | "ACCOUNTANT">("TEACHER");
  const [createdCredentials, setCreatedCredentials] = useState<{
    staff: User;
    rawPassword: string;
  } | null>(null);
  const [showCreatedPassword, setShowCreatedPassword] = useState(false);
  const [copiedPass, setCopiedPass] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<User | null>(null);

  const now = new Date();
  const activeMonth = now.getMonth();
  const activeYear = now.getFullYear();

  const todayMap = useMemo(() => {
    const map = new Map<string, StaffAttendanceRecord>();
    staffAttendanceToday.forEach((r) => map.set(r.user_id, r));
    return map;
  }, [staffAttendanceToday]);

  const filteredStaff = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return [...staff]
      .filter((m) => {
        const st = m.status || "ACTIVE";
        if (statusFilter !== "ALL" && st !== statusFilter) return false;
        if (q) {
          return (
            m.name.toLowerCase().includes(q) ||
            (m.phone || "").toLowerCase().includes(q) ||
            m.identifier.toLowerCase().includes(q)
          );
        }
        return true;
      })
      .sort((a, b) => {
        const cmp = a.name.localeCompare(b.name);
        return sortAsc ? cmp : -cmp;
      });
  }, [staff, statusFilter, searchQuery, sortAsc]);

  const totalPages = Math.max(1, Math.ceil(filteredStaff.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const visibleStaff = filteredStaff.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const handleAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim() || !newPhone.trim()) return;
    const res = addStaff(schoolId, {
      name: newName,
      phone: newPhone,
      email: newEmail,
      role: newRole,
    });
    setCreatedCredentials(res);
    setNewName("");
    setNewPhone("");
    setNewEmail("");
    onRefresh();
    onToast(isRtl ? `${res.staff.name} شامل ہو گئے` : `Added ${res.staff.name}`);
  };

  const handleStatusChange = (member: User, nextStatus: AccountStatus) => {
    const prevStatus = member.status || "ACTIVE";
    updateStaffStatus(schoolId, member.id, nextStatus);
    onRefresh();
    onToast(
      isRtl
        ? `${member.name} کا اسٹیٹس اپڈیٹ ہو گیا`
        : `${member.name} marked ${humanizeStatus(nextStatus, false)}`,
      () => {
        updateStaffStatus(schoolId, member.id, prevStatus);
        onRefresh();
      }
    );
  };

  const handleDeleteExecute = () => {
    if (!deleteTarget) return;
    const res = deleteStaffMember(schoolId, deleteTarget.id);
    setDeleteTarget(null);
    onRefresh();
    if (res.success) {
      onToast(isRtl ? `${res.deletedName} حذف ہو گئے` : `Removed ${res.deletedName}`);
    }
  };

  const getCheckInDot = (userId: string) => {
    const rec = todayMap.get(userId);
    if (!rec) return { cls: "bg-slate-300", label: isRtl ? "غیر نشان زدہ" : "Not marked today" };
    if (rec.status === "PRESENT") return { cls: "bg-[#10B981]", label: isRtl ? "آج حاضر" : "In school today" };
    if (rec.status === "LATE") return { cls: "bg-amber-500", label: isRtl ? "آج تاخیر" : "Late today" };
    return { cls: "bg-rose-500", label: humanizeStatus(rec.status, isRtl) };
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <Reveal index={0}>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <Eyebrow>{isRtl ? "اسٹاف مینجمنٹ" : "STAFF MANAGEMENT"}</Eyebrow>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#052E2B] mt-1">
              {isRtl ? "اساتذہ اور اکاؤنٹنٹس" : "Faculty & Staff"}
            </h1>
            <p className="text-sm text-[#5B6B66] mt-1">
              {isRtl
                ? "ماہانہ حاضری لیجنڈ: حاضر · تاخیر · رخصت · غیر حاضر"
                : "Monthly attendance summary spelled out below: Present · Late · Leave · Absent"}
            </p>
          </div>

          <button
            type="button"
            onClick={() => {
              setCreatedCredentials(null);
              setAddModal(true);
            }}
            className="inline-flex items-center gap-2 px-5 py-2.5 min-h-[44px] rounded-full bg-[#059669] hover:bg-[#047857] text-white text-sm font-bold shadow-sm transition-colors cursor-pointer"
          >
            <UserPlus className="w-4 h-4" />
            <span>{isRtl ? "نیا اسٹاف شامل کریں" : "Add Staff Member"}</span>
          </button>
        </div>
      </Reveal>

      {/* Filters */}
      <Reveal index={1}>
        <SectionCard padding="p-4">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <SlidingTabs
              layoutId="staffMgmtStatusTabs"
              value={statusFilter}
              onChange={(val) => {
                setStatusFilter(val);
                setPage(1);
              }}
              options={[
                { value: "ALL", label: isRtl ? "سب" : "All", count: staff.length },
                {
                  value: "ACTIVE",
                  label: isRtl ? "فعال" : "Active",
                  count: staff.filter((s) => (s.status || "ACTIVE") === "ACTIVE").length,
                },
                {
                  value: "INACTIVE",
                  label: isRtl ? "غیر فعال" : "Inactive",
                  count: staff.filter((s) => s.status === "INACTIVE").length,
                },
                {
                  value: "SUSPENDED",
                  label: isRtl ? "معطل" : "Suspended",
                  count: staff.filter((s) => s.status === "SUSPENDED").length,
                },
              ]}
            />

            <div className="relative w-full md:w-64">
              <Search className="w-4 h-4 text-[#059669] absolute start-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setPage(1);
                }}
                placeholder={isRtl ? "نام یا آئی ڈی تلاش کریں…" : "Search staff…"}
                className="w-full ps-10 pe-4 min-h-[44px] rounded-full bg-[#F6FAF8] border border-emerald-200 text-sm text-[#052E2B] focus:outline-none focus:border-[#059669]"
              />
            </div>
          </div>
        </SectionCard>
      </Reveal>

      {/* Staff Table */}
      <Reveal index={2}>
        <SectionCard padding="p-0 overflow-hidden">
          {filteredStaff.length === 0 ? (
            <div className="p-6">
              <EmptyState
                icon={<Users className="w-6 h-6" />}
                title={isRtl ? "کوئی اسٹاف ممبر نہیں ملا" : "No matching staff members"}
                description={
                  isRtl
                    ? "تلاش یا فلٹر تبدیل کر کے دیکھیں۔"
                    : "Adjust your search or status filter, or add a new staff account."
                }
                actionLabel={isRtl ? "فلٹر صاف کریں" : "Reset filters"}
                onAction={() => {
                  setStatusFilter("ALL");
                  setSearchQuery("");
                  setPage(1);
                }}
              />
            </div>
          ) : (
            <>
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
                          <span>{isRtl ? "نام و شناخت" : "Staff member"}</span>
                          <ArrowUpDown className="w-3.5 h-3.5" />
                        </button>
                      </th>
                      <th className="py-3.5 px-4 font-bold text-start">
                        {isRtl ? "عہدہ و مضامین" : "Role & classes"}
                      </th>
                      <th className="py-3.5 px-4 font-bold text-start">
                        {isRtl ? "اس ماہ کی حاضری" : "This month"}
                      </th>
                      <th className="py-3.5 px-4 font-bold text-start">
                        {isRtl ? "اکاؤنٹ اسٹیٹس" : "Account"}
                      </th>
                      <th className="py-3.5 px-5 font-bold text-end">
                        {isRtl ? "اقدامات" : "Actions"}
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-emerald-100/70">
                    {visibleStaff.map((member) => {
                      const dot = getCheckInDot(member.id);
                      const monthly = getStaffMonthlyAttendanceSummary(
                        schoolId,
                        member.id,
                        activeYear,
                        activeMonth
                      );
                      const taughtSubjects = Array.from(
                        new Set(
                          timetableSlots
                            .filter((s) => s.teacher_id === member.id)
                            .map((s) => s.subject)
                        )
                      );
                      const ownedClasses = classes.filter(
                        (c) => (c.class_teacher_name || "").toLowerCase() === member.name.toLowerCase()
                      );

                      return (
                        <tr key={member.id} className="group hover:bg-[#F6FAF8] transition-colors">
                          <td className="py-3.5 px-5">
                            <button
                              type="button"
                              onClick={() => onSelectStaff(member)}
                              className="flex items-center gap-3 text-start cursor-pointer"
                            >
                              <div className="relative w-10 h-10 rounded-full bg-[#ECFDF5] border border-emerald-200 text-[#052E2B] font-bold text-xs flex items-center justify-center flex-shrink-0">
                                {getInitials(member.name)}
                                <span
                                  title={dot.label}
                                  className={`absolute -bottom-0.5 -end-0.5 w-3 h-3 rounded-full border-2 border-white ${dot.cls}`}
                                />
                              </div>
                              <div className="min-w-0">
                                <p className="text-sm font-semibold text-[#052E2B] hover:text-[#059669] truncate">
                                  {member.name}
                                </p>
                                <p className="text-xs text-[#5B6B66] tabular-nums">
                                  {member.identifier} · {member.phone}
                                </p>
                              </div>
                            </button>
                          </td>

                          <td className="py-3.5 px-4">
                            <div className="flex flex-wrap gap-1.5">
                              <span
                                className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${
                                  member.role === "ACCOUNTANT"
                                    ? "bg-[#052E2B] text-white"
                                    : "bg-[#ECFDF5] text-[#059669]"
                                }`}
                              >
                                {member.role === "ACCOUNTANT"
                                  ? isRtl
                                    ? "اکاؤنٹنٹ"
                                    : "Accountant"
                                  : isRtl
                                  ? "استاد"
                                  : "Teacher"}
                              </span>
                              {ownedClasses.map((c) => (
                                <span
                                  key={c.id}
                                  className="px-2.5 py-0.5 rounded-full bg-emerald-100/70 text-[#052E2B] text-xs font-medium"
                                >
                                  {c.name} ({c.section})
                                </span>
                              ))}
                              {taughtSubjects.slice(0, 2).map((sub) => (
                                <span
                                  key={sub}
                                  className="px-2.5 py-0.5 rounded-full bg-[#F6FAF8] border border-emerald-200 text-[#5B6B66] text-xs font-medium"
                                >
                                  {sub}
                                </span>
                              ))}
                            </div>
                          </td>

                          <td className="py-3.5 px-4 text-xs text-[#052E2B] tabular-nums">
                            {isRtl
                              ? `${monthly.present} حاضر · ${monthly.late} تاخیر · ${monthly.onLeave} رخصت · ${monthly.absent} غیر حاضر`
                              : `${monthly.present} Present · ${monthly.late} Late · ${monthly.onLeave} Leave · ${monthly.absent} Absent`}
                          </td>

                          <td className="py-3.5 px-4">
                            {/* Single Status Pill-Menu (no duplicate pill + select) */}
                            <select
                              value={member.status || "ACTIVE"}
                              onChange={(e) =>
                                handleStatusChange(member, e.target.value as AccountStatus)
                              }
                              aria-label={`Status for ${member.name}`}
                              className={`px-3 min-h-[38px] rounded-full text-xs font-bold border cursor-pointer focus:outline-none ${
                                (member.status || "ACTIVE") === "ACTIVE"
                                  ? "bg-[#ECFDF5] border-emerald-200 text-[#059669]"
                                  : member.status === "INACTIVE"
                                  ? "bg-amber-50 border-amber-200 text-amber-800"
                                  : "bg-rose-50 border-rose-200 text-rose-700"
                              }`}
                            >
                              <option value="ACTIVE">{humanizeStatus("ACTIVE", isRtl)}</option>
                              <option value="INACTIVE">{humanizeStatus("INACTIVE", isRtl)}</option>
                              <option value="SUSPENDED">{humanizeStatus("SUSPENDED", isRtl)}</option>
                            </select>
                          </td>

                          <td className="py-3.5 px-5 text-end">
                            <div className="relative inline-block">
                              <button
                                type="button"
                                onClick={() =>
                                  setOpenMenuId(openMenuId === member.id ? null : member.id)
                                }
                                aria-label="Staff actions"
                                className="min-h-[44px] min-w-[44px] rounded-full border border-emerald-200 bg-white hover:bg-[#ECFDF5] text-[#052E2B] inline-flex items-center justify-center cursor-pointer"
                              >
                                <MoreHorizontal className="w-4 h-4" />
                              </button>

                              {openMenuId === member.id && (
                                <div className="absolute end-0 mt-1.5 w-52 rounded-2xl bg-white border border-emerald-100 shadow-xl p-1.5 z-30 text-start">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setOpenMenuId(null);
                                      onSelectStaff(member);
                                    }}
                                    className="w-full flex items-center gap-2 px-3 py-2.5 min-h-[44px] rounded-xl text-xs font-semibold text-[#052E2B] hover:bg-[#ECFDF5] cursor-pointer"
                                  >
                                    <Eye className="w-4 h-4 text-[#059669]" />
                                    <span>{isRtl ? "پروفائل دیکھیں" : "View profile & timetable"}</span>
                                  </button>
                                  {member.tempPassword && member.phone && (
                                    <a
                                      href={getCredentialsNoticeWhatsAppUrl({
                                        phone: member.phone,
                                        name: member.name,
                                        identifier: member.identifier,
                                        password: member.tempPassword,
                                        role: member.role,
                                        schoolName: school?.name || "Attendlix",
                                      })}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      onClick={() => setOpenMenuId(null)}
                                      className="w-full flex items-center gap-2 px-3 py-2.5 min-h-[44px] rounded-xl text-xs font-semibold text-[#059669] hover:bg-[#ECFDF5]"
                                    >
                                      <MessageCircle className="w-4 h-4" />
                                      <span>{isRtl ? "لاگ ان تفصیل بھیجیں" : "Send login via WhatsApp"}</span>
                                    </a>
                                  )}
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setOpenMenuId(null);
                                      setDeleteTarget(member);
                                    }}
                                    className="w-full flex items-center gap-2 px-3 py-2.5 min-h-[44px] rounded-xl text-xs font-semibold text-rose-700 hover:bg-rose-50 cursor-pointer"
                                  >
                                    <Trash2 className="w-4 h-4" />
                                    <span>{isRtl ? "حذف کریں" : "Remove staff member"}</span>
                                  </button>
                                </div>
                              )}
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
                {visibleStaff.map((member) => {
                  const dot = getCheckInDot(member.id);
                  const monthly = getStaffMonthlyAttendanceSummary(
                    schoolId,
                    member.id,
                    activeYear,
                    activeMonth
                  );
                  return (
                    <div key={member.id} className="p-4 space-y-3 bg-white">
                      <div className="flex items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => onSelectStaff(member)}
                          className="flex items-center gap-3 text-start min-w-0 cursor-pointer"
                        >
                          <div className="relative w-10 h-10 rounded-full bg-[#ECFDF5] text-[#052E2B] font-bold text-xs flex items-center justify-center flex-shrink-0">
                            {getInitials(member.name)}
                            <span
                              className={`absolute -bottom-0.5 -end-0.5 w-3 h-3 rounded-full border-2 border-white ${dot.cls}`}
                            />
                          </div>
                          <div className="min-w-0">
                            <p className="text-sm font-bold text-[#052E2B] truncate">
                              {member.name}
                            </p>
                            <p className="text-xs text-[#5B6B66] tabular-nums">
                              {member.identifier} · {member.phone}
                            </p>
                          </div>
                        </button>

                        <select
                          value={member.status || "ACTIVE"}
                          onChange={(e) =>
                            handleStatusChange(member, e.target.value as AccountStatus)
                          }
                          aria-label={`Status for ${member.name}`}
                          className="px-2.5 min-h-[38px] rounded-full bg-[#ECFDF5] border border-emerald-200 text-xs font-bold text-[#059669]"
                        >
                          <option value="ACTIVE">{humanizeStatus("ACTIVE", isRtl)}</option>
                          <option value="INACTIVE">{humanizeStatus("INACTIVE", isRtl)}</option>
                          <option value="SUSPENDED">{humanizeStatus("SUSPENDED", isRtl)}</option>
                        </select>
                      </div>

                      <p className="text-xs text-[#5B6B66] tabular-nums">
                        {isRtl
                          ? `${monthly.present} حاضر · ${monthly.late} تاخیر · ${monthly.onLeave} رخصت · ${monthly.absent} غیر حاضر`
                          : `${monthly.present} Present · ${monthly.late} Late · ${monthly.onLeave} Leave · ${monthly.absent} Absent`}
                      </p>

                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => onSelectStaff(member)}
                          className="flex-1 min-h-[44px] rounded-full border border-emerald-200 text-xs font-bold text-[#052E2B] cursor-pointer"
                        >
                          {isRtl ? "پروفائل" : "View profile"}
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(member)}
                          className="min-h-[44px] px-4 rounded-full bg-rose-50 text-rose-700 text-xs font-bold cursor-pointer"
                        >
                          {isRtl ? "حذف" : "Remove"}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              {filteredStaff.length > PAGE_SIZE && (
                <div className="p-4 border-t border-emerald-100">
                  <PaginationControls
                    currentPage={safePage}
                    totalItems={filteredStaff.length}
                    pageSize={PAGE_SIZE}
                    onPageChange={setPage}
                  />
                </div>
              )}
            </>
          )}
        </SectionCard>
      </Reveal>

      {/* Add Staff Modal */}
      <ModalShell
        open={addModal}
        onClose={() => setAddModal(false)}
        eyebrow={isRtl ? "نیا اسٹاف اکاؤنٹ" : "ADD STAFF"}
        title={isRtl ? "نیا استاد یا اکاؤنٹنٹ" : "Create faculty or accountant account"}
      >
        {createdCredentials ? (
          <div className="space-y-4">
            <div className="p-4 rounded-2xl bg-[#ECFDF5] border border-emerald-200 space-y-2 text-sm text-[#052E2B]">
              <p className="font-bold">{createdCredentials.staff.name}</p>
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs tabular-nums">
                <span>
                  ID: <strong>{createdCredentials.staff.identifier}</strong> · Password:{" "}
                  <strong dir="ltr">
                    {showCreatedPassword ? createdCredentials.rawPassword : "••••••••••••"}
                  </strong>
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setShowCreatedPassword((prev) => !prev)}
                    aria-label={showCreatedPassword ? "Hide password" : "Show password"}
                    className="min-h-[36px] min-w-[36px] px-2 rounded-lg border border-emerald-200 bg-white text-[#052E2B] flex items-center justify-center cursor-pointer"
                  >
                    {showCreatedPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard?.writeText(createdCredentials.rawPassword).catch(() => {});
                      setCopiedPass(true);
                      setTimeout(() => setCopiedPass(false), 1800);
                    }}
                    className="min-h-[36px] px-2.5 rounded-lg border border-emerald-200 bg-white text-xs font-semibold text-[#052E2B] inline-flex items-center gap-1 cursor-pointer"
                  >
                    {copiedPass ? <Check className="w-3.5 h-3.5 text-[#059669]" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedPass ? (isRtl ? "کاپی" : "Copied") : (isRtl ? "کاپی" : "Copy")}</span>
                  </button>
                </div>
              </div>
            </div>
            <div className="flex flex-wrap justify-end gap-2.5">
              {createdCredentials.staff.phone && (
                <a
                  href={getCredentialsNoticeWhatsAppUrl({
                    phone: createdCredentials.staff.phone,
                    name: createdCredentials.staff.name,
                    identifier: createdCredentials.staff.identifier,
                    password: createdCredentials.rawPassword,
                    role: createdCredentials.staff.role,
                    schoolName: school?.name || "Attendlix",
                  })}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-5 py-2.5 min-h-[44px] rounded-full bg-[#059669] hover:bg-[#047857] text-white text-sm font-bold"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>{isRtl ? "واٹس ایپ پر بھیجیں" : "Share on WhatsApp"}</span>
                </a>
              )}
              <button
                type="button"
                onClick={() => setAddModal(false)}
                className="px-5 py-2.5 min-h-[44px] rounded-full border border-emerald-200 text-sm font-semibold text-[#052E2B] cursor-pointer"
              >
                {isRtl ? "مکمل" : "Done"}
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleAddSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-bold uppercase tracking-[0.06em] text-[#5B6B66] mb-1.5">
                {isRtl ? "پورا نام" : "Full name"}
              </label>
              <input
                type="text"
                required
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="e.g. Ms. Sana Tariq"
                className="w-full px-4 min-h-[44px] rounded-full bg-[#F6FAF8] border border-emerald-200 text-sm text-[#052E2B]"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold uppercase tracking-[0.06em] text-[#5B6B66] mb-1.5">
                  {isRtl ? "عہدہ" : "Role"}
                </label>
                <select
                  value={newRole}
                  onChange={(e) => setNewRole(e.target.value as "TEACHER" | "ACCOUNTANT")}
                  className="w-full px-4 min-h-[44px] rounded-full bg-[#F6FAF8] border border-emerald-200 text-sm font-semibold text-[#052E2B]"
                >
                  <option value="TEACHER">{isRtl ? "استاد" : "Teacher"}</option>
                  <option value="ACCOUNTANT">{isRtl ? "اکاؤنٹنٹ" : "Accountant"}</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold uppercase tracking-[0.06em] text-[#5B6B66] mb-1.5">
                  {isRtl ? "موبائل نمبر" : "Phone number"}
                </label>
                <input
                  type="text"
                  required
                  value={newPhone}
                  onChange={(e) => setNewPhone(e.target.value)}
                  placeholder="0300-1234567"
                  className="w-full px-4 min-h-[44px] rounded-full bg-[#F6FAF8] border border-emerald-200 text-sm text-[#052E2B] tabular-nums"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-[0.06em] text-[#5B6B66] mb-1.5">
                {isRtl ? "ای میل (اختیاری)" : "Email (optional)"}
              </label>
              <input
                type="email"
                value={newEmail}
                onChange={(e) => setNewEmail(e.target.value)}
                placeholder="teacher@school.edu.pk"
                className="w-full px-4 min-h-[44px] rounded-full bg-[#F6FAF8] border border-emerald-200 text-sm text-[#052E2B]"
              />
            </div>

            <div className="flex justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setAddModal(false)}
                className="px-5 py-2.5 min-h-[44px] rounded-full border border-emerald-200 text-sm font-semibold text-[#052E2B] cursor-pointer"
              >
                {isRtl ? "منسوخ" : "Cancel"}
              </button>
              <button
                type="submit"
                className="px-5 py-2.5 min-h-[44px] rounded-full bg-[#059669] hover:bg-[#047857] text-white text-sm font-bold cursor-pointer"
              >
                {isRtl ? "اکاؤنٹ بنائیں" : "Create account"}
              </button>
            </div>
          </form>
        )}
      </ModalShell>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title={isRtl ? "اسٹاف ممبر کو ہٹائیں؟" : "Remove staff member?"}
        message={
          deleteTarget
            ? isRtl
              ? `کیا آپ واقعی ${deleteTarget.name} کو اسکول ڈائریکٹری سے ہٹانا چاہتے ہیں؟`
              : `Remove ${deleteTarget.name} (${deleteTarget.identifier})? Their assigned timetable slots will be marked Unassigned.`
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
