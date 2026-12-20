"use client";

import React, { useEffect, useMemo, useState } from "react";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import {
  Plus,
  MoreHorizontal,
  Search,
  Layers,
  Trash2,
  Edit3,
  Eye,
  X,
  Users,
} from "lucide-react";
import {
  AttendanceRecord,
  FeeRecord,
  SchoolClass,
  Student,
  User,
} from "@/lib/types";
import {
  addClass,
  deleteClass,
  getTodayDateStr,
  updateClass,
} from "@/lib/store";
import { useLanguage } from "@/context/LanguageContext";
import PaginationControls from "@/components/PaginationControls";
import {
  ConfirmDialog,
  EMERALD_EASE,
  EmptyState,
  Eyebrow,
  ModalShell,
  Reveal,
  SectionCard,
  formatPKR,
  getGradeOrderScore,
  humanizeStatus,
} from "./ui";

interface ClassMeta {
  capacity?: number;
  room?: string;
}

function loadClassMetaMap(schoolId: string): Record<string, ClassMeta> {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem(`attendlix_class_meta_${schoolId}`);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function saveClassMetaMap(schoolId: string, map: Record<string, ClassMeta>) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(`attendlix_class_meta_${schoolId}`, JSON.stringify(map));
  } catch {
    // Ignore storage quota errors
  }
}

interface ClassesTabProps {
  schoolId: string;
  classes: SchoolClass[];
  students: Student[];
  staff: User[];
  attendanceAll: AttendanceRecord[];
  currentMonthFees: FeeRecord[];
  initialClassDrawer?: SchoolClass | null;
  onClearInitialDrawer?: () => void;
  onSelectStudent: (student: Student) => void;
  onRefresh: () => void;
  onToast: (message: string) => void;
}

const PAGE_SIZE = 10;

export default function ClassesTab({
  schoolId,
  classes,
  students,
  staff,
  attendanceAll,
  currentMonthFees,
  initialClassDrawer = null,
  onClearInitialDrawer,
  onSelectStudent,
  onRefresh,
  onToast,
}: ClassesTabProps) {
  const { isRtl } = useLanguage();
  const prefersReduced = useReducedMotion();

  const [searchQuery, setSearchQuery] = useState("");
  const [page, setPage] = useState(1);
  const [metaMap, setMetaMap] = useState<Record<string, ClassMeta>>(() =>
    loadClassMetaMap(schoolId)
  );
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const [drawerClass, setDrawerClass] = useState<SchoolClass | null>(initialClassDrawer);
  const [deleteConfirm, setDeleteConfirm] = useState<SchoolClass | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  useEffect(() => {
    if (initialClassDrawer) {
      setDrawerClass(initialClassDrawer);
      onClearInitialDrawer?.();
    }
  }, [initialClassDrawer, onClearInitialDrawer]);

  useEffect(() => {
    setMetaMap(loadClassMetaMap(schoolId));
  }, [schoolId]);

  const [classModal, setClassModal] = useState<{
    mode: "ADD" | "EDIT";
    id?: string;
    name: string;
    section: string;
    teacherName: string;
    capacity: string;
    room: string;
  } | null>(null);

  const activeTeachers = useMemo(
    () => staff.filter((s) => s.role === "TEACHER" && (s.status || "ACTIVE") === "ACTIVE"),
    [staff]
  );

  const todayStr = getTodayDateStr();

  const enrichedClasses = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return [...classes]
      .sort((a, b) => {
        const diff = getGradeOrderScore(a.name) - getGradeOrderScore(b.name);
        return diff !== 0 ? diff : a.section.localeCompare(b.section);
      })
      .filter((c) => {
        if (!q) return true;
        return (
          c.name.toLowerCase().includes(q) ||
          c.section.toLowerCase().includes(q) ||
          (c.class_teacher_name || "").toLowerCase().includes(q)
        );
      })
      .map((cls) => {
        const meta = metaMap[cls.id] || {};
        const capacity = meta.capacity && meta.capacity > 0 ? meta.capacity : 40;
        const enrolled = students.filter(
          (s) => s.class_id === cls.id && (s.status || "ACTIVE") === "ACTIVE"
        );
        const todayAtt = attendanceAll.filter(
          (a) => a.class_id === cls.id && a.date === todayStr
        );
        const attPresent = todayAtt.filter(
          (a) => a.status === "PRESENT" || a.status === "LATE"
        ).length;
        const attPct = todayAtt.length > 0 ? Math.round((attPresent / todayAtt.length) * 100) : null;

        const clsFees = currentMonthFees.filter((f) => f.class_id === cls.id);
        const paidFees = clsFees.filter((f) => f.status === "PAID").length;
        const feeHealthPct =
          clsFees.length > 0 ? Math.round((paidFees / clsFees.length) * 100) : null;

        return {
          cls,
          capacity,
          room: meta.room || "",
          enrolled,
          attPct,
          feeHealthPct,
          paidFees,
          totalFees: clsFees.length,
        };
      });
  }, [classes, metaMap, students, attendanceAll, currentMonthFees, todayStr, searchQuery]);

  // Only paginate when rows exceed 1 page (10)
  const needsPagination = enrichedClasses.length > PAGE_SIZE;
  const totalPages = Math.max(1, Math.ceil(enrichedClasses.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const visibleClasses = needsPagination
    ? enrichedClasses.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE)
    : enrichedClasses;

  const handleSaveClass = (e: React.FormEvent) => {
    e.preventDefault();
    if (!classModal) return;
    const capNum = Math.max(1, Number(classModal.capacity) || 40);
    const roomStr = classModal.room.trim();

    if (classModal.mode === "ADD") {
      const created = addClass(
        schoolId,
        classModal.name,
        classModal.section,
        classModal.teacherName || "Unassigned"
      );
      const nextMeta = { ...metaMap, [created.id]: { capacity: capNum, room: roomStr } };
      setMetaMap(nextMeta);
      saveClassMetaMap(schoolId, nextMeta);
      onToast(
        isRtl
          ? `${created.name} (${created.section}) شامل ہو گئی`
          : `Added ${created.name} (${created.section})`
      );
    } else if (classModal.id) {
      updateClass(schoolId, classModal.id, {
        name: classModal.name,
        section: classModal.section,
        class_teacher_name: classModal.teacherName || "Unassigned",
      });
      const nextMeta = {
        ...metaMap,
        [classModal.id]: { capacity: capNum, room: roomStr },
      };
      setMetaMap(nextMeta);
      saveClassMetaMap(schoolId, nextMeta);
      onToast(
        isRtl
          ? `${classModal.name} (${classModal.section}) اپڈیٹ ہو گئی`
          : `Updated ${classModal.name} (${classModal.section})`
      );
    }
    setClassModal(null);
    onRefresh();
  };

  const handleDeleteExecute = () => {
    if (!deleteConfirm) return;
    const res = deleteClass(schoolId, deleteConfirm.id);
    if (!res.success) {
      setDeleteError(res.error || "Unable to delete class.");
      setDeleteConfirm(null);
      return;
    }
    setDeleteConfirm(null);
    setDrawerClass(null);
    onRefresh();
    onToast(isRtl ? `${res.deletedName} حذف ہو گئی` : `Deleted ${res.deletedName}`);
  };

  // Roster metrics inside Drawer
  const drawerRoster = useMemo(() => {
    if (!drawerClass) return [];
    return students
      .filter((s) => s.class_id === drawerClass.id)
      .sort((a, b) => a.roll_no.localeCompare(b.roll_no, undefined, { numeric: true }))
      .map((st) => {
        const recs = attendanceAll.filter((a) => a.student_id === st.id);
        const present = recs.filter((a) => a.status === "PRESENT" || a.status === "LATE").length;
        const attPct = recs.length > 0 ? Math.round((present / recs.length) * 100) : null;
        const fee = currentMonthFees.find((f) => f.student_id === st.id);
        return { student: st, attPct, fee };
      });
  }, [drawerClass, students, attendanceAll, currentMonthFees]);

  return (
    <div className="space-y-6">
      <Reveal index={0}>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <Eyebrow>{isRtl ? "کلاسز و سیکشنز" : "CLASSES & SECTIONS"}</Eyebrow>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#052E2B] mt-1">
              {isRtl ? "کلاس ڈائریکٹری" : "Academic Classes"}
            </h1>
            <p className="text-sm text-[#5B6B66] mt-1 tabular-nums">
              {isRtl
                ? `${classes.length} کلاسز درجہ کے لحاظ سے ترتیب دی گئی ہیں`
                : `${classes.length} classes sorted from primary to matric`}
            </p>
          </div>

          <button
            type="button"
            onClick={() =>
              setClassModal({
                mode: "ADD",
                name: "",
                section: "A",
                teacherName: activeTeachers[0]?.name || "",
                capacity: "40",
                room: "",
              })
            }
            className="inline-flex items-center gap-2 px-5 py-2.5 min-h-[44px] rounded-full bg-[#059669] hover:bg-[#047857] text-white text-sm font-bold shadow-sm transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>{isRtl ? "نئی کلاس بنائیں" : "Add Class"}</span>
          </button>
        </div>
      </Reveal>

      {/* Search */}
      <Reveal index={1}>
        <div className="relative max-w-md">
          <Search className="w-4 h-4 text-[#059669] absolute start-4 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setPage(1);
            }}
            placeholder={isRtl ? "کلاس یا کلاس ٹیچر تلاش کریں…" : "Search class or teacher…"}
            className="w-full ps-11 pe-4 min-h-[44px] rounded-full bg-white border border-emerald-200 text-sm text-[#052E2B] focus:outline-none focus:border-[#059669] shadow-2xs"
          />
        </div>
      </Reveal>

      {deleteError && (
        <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-sm flex items-center justify-between gap-3">
          <span>{deleteError}</span>
          <button
            type="button"
            onClick={() => setDeleteError(null)}
            className="text-xs font-bold underline cursor-pointer"
          >
            {isRtl ? "بند کریں" : "Dismiss"}
          </button>
        </div>
      )}

      {/* Classes List */}
      <Reveal index={2}>
        <SectionCard padding="p-0 overflow-hidden">
          {enrichedClasses.length === 0 ? (
            <div className="p-6">
              <EmptyState
                icon={<Layers className="w-6 h-6" />}
                title={isRtl ? "کوئی کلاس نہیں ملی" : "No classes match your search"}
                description={
                  isRtl
                    ? "نئی کلاس شامل کریں یا تلاش کا لفظ تبدیل کریں۔"
                    : "Create your first class or clear the search input."
                }
                actionLabel={searchQuery ? (isRtl ? "تلاش صاف کریں" : "Clear search") : isRtl ? "کلاس بنائیں" : "Add Class"}
                onAction={() => {
                  if (searchQuery) setSearchQuery("");
                  else
                    setClassModal({
                      mode: "ADD",
                      name: "",
                      section: "A",
                      teacherName: activeTeachers[0]?.name || "",
                      capacity: "40",
                      room: "",
                    });
                }}
              />
            </div>
          ) : (
            <div className="divide-y divide-emerald-100">
              {visibleClasses.map(({ cls, capacity, room, enrolled, attPct, feeHealthPct }) => {
                const fillPct = Math.min(100, Math.round((enrolled.length / capacity) * 100));
                return (
                  <div
                    key={cls.id}
                    className="p-4 sm:px-6 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:bg-[#F6FAF8] transition-colors"
                  >
                    <button
                      type="button"
                      onClick={() => setDrawerClass(cls)}
                      className="text-start flex-1 min-w-0 cursor-pointer space-y-2"
                    >
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-base font-bold text-[#052E2B]">
                          {cls.name} ({cls.section})
                        </span>
                        {room && (
                          <span className="px-2.5 py-0.5 rounded-full bg-[#ECFDF5] text-[#059669] text-xs font-semibold">
                            {isRtl ? `کمرہ ${room}` : `Room ${room}`}
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-[#5B6B66]">
                        {isRtl ? "کلاس ٹیچر:" : "Class teacher:"}{" "}
                        <strong className="text-[#052E2B]">{cls.class_teacher_name}</strong>
                      </p>

                      {/* Capacity Bar */}
                      <div className="flex items-center gap-3 max-w-xs">
                        <div className="flex-1 h-2 rounded-full bg-emerald-100 overflow-hidden">
                          <div
                            className="h-full rounded-full bg-[#059669]"
                            style={{ width: `${fillPct}%` }}
                          />
                        </div>
                        <span className="text-xs font-semibold text-[#052E2B] tabular-nums">
                          {enrolled.length}/{capacity}
                        </span>
                      </div>
                    </button>

                    <div className="flex flex-wrap items-center justify-between md:justify-end gap-2.5 flex-shrink-0">
                      <span
                        className={`px-3 py-1 rounded-full text-xs font-bold tabular-nums ${
                          attPct !== null
                            ? "bg-[#ECFDF5] text-[#059669]"
                            : "bg-amber-50 text-amber-800"
                        }`}
                      >
                        {attPct !== null
                          ? `${attPct}% ${isRtl ? "حاضری آج" : "attendance"}`
                          : isRtl
                          ? "رول کال باقی"
                          : "Roll-call pending"}
                      </span>

                      <span className="px-3 py-1 rounded-full bg-[#F6FAF8] border border-emerald-200 text-xs font-bold text-[#052E2B] tabular-nums">
                        {feeHealthPct !== null
                          ? `${feeHealthPct}% ${isRtl ? "فیس ادا" : "fees paid"}`
                          : isRtl
                          ? "فیس باقی"
                          : "No invoices"}
                      </span>

                      {/* Overflow Menu (⋯) */}
                      <div className="relative">
                        <button
                          type="button"
                          onClick={() =>
                            setOpenMenuId(openMenuId === cls.id ? null : cls.id)
                          }
                          aria-label="Class actions"
                          className="min-h-[44px] min-w-[44px] rounded-full border border-emerald-200 bg-white hover:bg-[#ECFDF5] text-[#052E2B] flex items-center justify-center cursor-pointer"
                        >
                          <MoreHorizontal className="w-4 h-4" />
                        </button>

                        {openMenuId === cls.id && (
                          <div className="absolute end-0 mt-1.5 w-48 rounded-2xl bg-white border border-emerald-100 shadow-xl p-1.5 z-30">
                            <button
                              type="button"
                              onClick={() => {
                                setOpenMenuId(null);
                                setDrawerClass(cls);
                              }}
                              className="w-full flex items-center gap-2 px-3 py-2.5 min-h-[44px] rounded-xl text-xs font-semibold text-[#052E2B] hover:bg-[#ECFDF5] cursor-pointer"
                            >
                              <Eye className="w-4 h-4 text-[#059669]" />
                              <span>{isRtl ? "کلاس روسٹر دیکھیں" : "Open class drawer"}</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setOpenMenuId(null);
                                setClassModal({
                                  mode: "EDIT",
                                  id: cls.id,
                                  name: cls.name,
                                  section: cls.section,
                                  teacherName: cls.class_teacher_name || "",
                                  capacity: String(capacity),
                                  room,
                                });
                              }}
                              className="w-full flex items-center gap-2 px-3 py-2.5 min-h-[44px] rounded-xl text-xs font-semibold text-[#052E2B] hover:bg-[#ECFDF5] cursor-pointer"
                            >
                              <Edit3 className="w-4 h-4 text-[#059669]" />
                              <span>{isRtl ? "ترمیم کریں" : "Edit class"}</span>
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {needsPagination && (
            <div className="p-4 border-t border-emerald-100">
              <PaginationControls
                currentPage={safePage}
                totalItems={enrichedClasses.length}
                pageSize={PAGE_SIZE}
                onPageChange={setPage}
              />
            </div>
          )}
        </SectionCard>
      </Reveal>

      {/* Class Roster Drawer */}
      <AnimatePresence>
        {drawerClass && (
          <div className="fixed inset-0 z-50 flex justify-end bg-[#052E2B]/45 backdrop-blur-xs">
            <div
              className="flex-1"
              onClick={() => setDrawerClass(null)}
            />
            <motion.div
              initial={prefersReduced ? { opacity: 1 } : { x: isRtl ? -360 : 360 }}
              animate={{ x: 0 }}
              exit={prefersReduced ? { opacity: 0 } : { x: isRtl ? -360 : 360 }}
              transition={{ duration: 0.24, ease: EMERALD_EASE }}
              className="w-full max-w-lg bg-white h-full overflow-y-auto p-6 shadow-2xl flex flex-col justify-between gap-6"
            >
              <div className="space-y-5">
                <div className="flex items-start justify-between gap-3 pb-4 border-b border-emerald-100">
                  <div>
                    <Eyebrow>{isRtl ? "کلاس پروفائل" : "CLASS ROSTER"}</Eyebrow>
                    <h2 className="text-xl font-bold text-[#052E2B] mt-0.5">
                      {drawerClass.name} ({drawerClass.section})
                    </h2>
                    <p className="text-xs text-[#5B6B66] mt-0.5">
                      {isRtl ? "انچارج:" : "In-charge:"} {drawerClass.class_teacher_name}
                      {metaMap[drawerClass.id]?.room ? ` · Room ${metaMap[drawerClass.id].room}` : ""}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setDrawerClass(null)}
                    aria-label="Close drawer"
                    className="min-h-[44px] min-w-[44px] rounded-full bg-emerald-50 text-[#052E2B] flex items-center justify-center cursor-pointer"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                {drawerRoster.length === 0 ? (
                  <EmptyState
                    icon={<Users className="w-6 h-6" />}
                    title={isRtl ? "اس کلاس میں کوئی طالب علم نہیں" : "No enrolled students"}
                    description={
                      isRtl
                        ? "طلباء کے ٹیب سے اس کلاس میں طلباء شامل کریں۔"
                        : "Admit or transfer students into this section."
                    }
                  />
                ) : (
                  <div className="space-y-2.5">
                    {drawerRoster.map(({ student, attPct, fee }) => (
                      <button
                        key={student.id}
                        type="button"
                        onClick={() => onSelectStudent(student)}
                        className="w-full flex items-center justify-between gap-3 p-3.5 rounded-2xl bg-[#F6FAF8] hover:bg-[#ECFDF5] border border-emerald-100 transition-colors text-start cursor-pointer"
                      >
                        <div className="min-w-0">
                          <p className="text-sm font-bold text-[#052E2B] truncate">
                            {student.name}
                          </p>
                          <p className="text-xs text-[#5B6B66] tabular-nums">
                            Roll #{student.roll_no} · {formatPKR(student.monthly_fee ?? 0)}
                          </p>
                        </div>
                        <div className="flex items-center gap-1.5 flex-shrink-0">
                          <span className="px-2.5 py-0.5 rounded-full bg-white border border-emerald-200 text-xs font-bold text-[#052E2B] tabular-nums">
                            {attPct !== null ? `${attPct}%` : "—"}
                          </span>
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${
                              fee?.status === "PAID"
                                ? "bg-[#ECFDF5] text-[#059669]"
                                : fee?.status === "PENDING_VERIFICATION"
                                ? "bg-amber-50 text-amber-800"
                                : "bg-rose-50 text-rose-700"
                            }`}
                          >
                            {fee ? humanizeStatus(fee.status, isRtl) : isRtl ? "واؤچر نہیں" : "No invoice"}
                          </span>
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Delete strictly inside Drawer */}
              <div className="pt-4 border-t border-emerald-100 flex items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => {
                    const cls = drawerClass;
                    const meta = metaMap[cls.id] || {};
                    setDrawerClass(null);
                    setClassModal({
                      mode: "EDIT",
                      id: cls.id,
                      name: cls.name,
                      section: cls.section,
                      teacherName: cls.class_teacher_name || "",
                      capacity: String(meta.capacity || 40),
                      room: meta.room || "",
                    });
                  }}
                  className="px-4 py-2.5 min-h-[44px] rounded-full border border-emerald-200 text-xs font-bold text-[#052E2B] cursor-pointer"
                >
                  {isRtl ? "کلاس ترمیم کریں" : "Edit class"}
                </button>
                <button
                  type="button"
                  onClick={() => setDeleteConfirm(drawerClass)}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 min-h-[44px] rounded-full bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-700 text-xs font-bold cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                  <span>{isRtl ? "کلاس حذف کریں" : "Delete class"}</span>
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Add / Edit Class Modal (Teacher Picker + Capacity + Room) */}
      <ModalShell
        open={Boolean(classModal)}
        onClose={() => setClassModal(null)}
        eyebrow={isRtl ? "کلاس سیٹ اپ" : "CLASS SETUP"}
        title={
          classModal?.mode === "EDIT"
            ? isRtl
              ? "کلاس میں ترمیم"
              : "Edit class"
            : isRtl
            ? "نئی کلاس شامل کریں"
            : "Add new class"
        }
      >
        {classModal && (
          <form onSubmit={handleSaveClass} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold uppercase tracking-[0.06em] text-[#5B6B66] mb-1.5">
                  {isRtl ? "کلاس کا نام" : "Class name"}
                </label>
                <input
                  type="text"
                  required
                  value={classModal.name}
                  onChange={(e) => setClassModal({ ...classModal, name: e.target.value })}
                  placeholder="e.g. Grade 6"
                  className="w-full px-4 min-h-[44px] rounded-full bg-[#F6FAF8] border border-emerald-200 text-sm text-[#052E2B]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase tracking-[0.06em] text-[#5B6B66] mb-1.5">
                  {isRtl ? "سیکشن" : "Section"}
                </label>
                <input
                  type="text"
                  required
                  value={classModal.section}
                  onChange={(e) => setClassModal({ ...classModal, section: e.target.value })}
                  placeholder="A"
                  className="w-full px-4 min-h-[44px] rounded-full bg-[#F6FAF8] border border-emerald-200 text-sm text-[#052E2B]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-[0.06em] text-[#5B6B66] mb-1.5">
                {isRtl ? "کلاس ٹیچر منتخب کریں" : "Class teacher"}
              </label>
              <select
                value={classModal.teacherName}
                onChange={(e) =>
                  setClassModal({ ...classModal, teacherName: e.target.value })
                }
                className="w-full px-4 min-h-[44px] rounded-full bg-[#F6FAF8] border border-emerald-200 text-sm font-semibold text-[#052E2B]"
              >
                <option value="Unassigned">{isRtl ? "غیر تفویض شدہ" : "Unassigned"}</option>
                {activeTeachers.map((t) => (
                  <option key={t.id} value={t.name}>
                    {t.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold uppercase tracking-[0.06em] text-[#5B6B66] mb-1.5">
                  {isRtl ? "طلباء کی گنجائش" : "Seat capacity"}
                </label>
                <input
                  type="number"
                  min={1}
                  value={classModal.capacity}
                  onChange={(e) => setClassModal({ ...classModal, capacity: e.target.value })}
                  className="w-full px-4 min-h-[44px] rounded-full bg-[#F6FAF8] border border-emerald-200 text-sm text-[#052E2B] tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase tracking-[0.06em] text-[#5B6B66] mb-1.5">
                  {isRtl ? "کمرہ نمبر (اختیاری)" : "Room label (optional)"}
                </label>
                <input
                  type="text"
                  value={classModal.room}
                  onChange={(e) => setClassModal({ ...classModal, room: e.target.value })}
                  placeholder="e.g. G-04"
                  className="w-full px-4 min-h-[44px] rounded-full bg-[#F6FAF8] border border-emerald-200 text-sm text-[#052E2B]"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setClassModal(null)}
                className="px-5 py-2.5 min-h-[44px] rounded-full border border-emerald-200 text-sm font-semibold text-[#052E2B] cursor-pointer"
              >
                {isRtl ? "منسوخ" : "Cancel"}
              </button>
              <button
                type="submit"
                className="px-5 py-2.5 min-h-[44px] rounded-full bg-[#059669] hover:bg-[#047857] text-white text-sm font-bold cursor-pointer"
              >
                {isRtl ? "محفوظ کریں" : "Save class"}
              </button>
            </div>
          </form>
        )}
      </ModalShell>

      <ConfirmDialog
        open={Boolean(deleteConfirm)}
        title={isRtl ? "کلاس حذف کریں؟" : "Delete class?"}
        message={
          deleteConfirm
            ? isRtl
              ? `کیا آپ واقعی ${deleteConfirm.name} (${deleteConfirm.section}) کو حذف کرنا چاہتے ہیں؟`
              : `Delete ${deleteConfirm.name} (${deleteConfirm.section})? Empty timetable slots for this class will also be removed.`
            : ""
        }
        confirmLabel={isRtl ? "حذف کریں" : "Delete"}
        cancelLabel={isRtl ? "منسوخ" : "Cancel"}
        tone="danger"
        onConfirm={handleDeleteExecute}
        onCancel={() => setDeleteConfirm(null)}
      />
    </div>
  );
}
