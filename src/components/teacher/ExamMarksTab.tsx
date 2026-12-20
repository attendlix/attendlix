"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  Award,
  CheckCircle2,
  ClipboardPaste,
  MessageSquare,
  AlertCircle,
  Users,
} from "lucide-react";
import {
  SchoolClass,
  SchoolSubject,
  Student,
  TimetableSlot,
  User,
} from "@/lib/types";
import {
  getClassTimetable,
  getExamMarks,
  saveExamMarksBatch,
} from "@/lib/store";
import { useLanguage } from "@/context/LanguageContext";
import { useNotifications } from "@/context/NotificationContext";
import {
  EmptyState,
  Eyebrow,
  ModalShell,
  Reveal,
  SectionCard,
} from "@/components/principal/ui";
import { PendingExamEntry } from "@/lib/teacherData";

interface ExamMarksTabProps {
  user: User;
  assignedClasses: SchoolClass[];
  selectedClassId: string;
  onSelectClass: (classId: string) => void;
  activeStudents: Student[];
  pendingMarksQueue: PendingExamEntry[];
  teacherSchedule: TimetableSlot[];
  schoolSubjects: SchoolSubject[];
  initialEntrySignal?: PendingExamEntry | null;
  onConsumeEntrySignal?: () => void;
  onOpenStudentProfile: (student: Student) => void;
  onMarksSaved: () => void;
  onShowToast: (message: string) => void;
  isOnline: boolean;
}

const EXAM_OPTIONS = [
  "Monthly Test (October)",
  "Mid-Term Examination 2026",
  "Final Term Mock Assessment",
  "Class Quiz",
];

function computeGrade(pct: number, isAbsent: boolean): { label: string; tone: string } {
  if (isAbsent) {
    return { label: "AB", tone: "bg-amber-50 border-amber-200 text-amber-800" };
  }
  if (pct >= 85) {
    return { label: "A+", tone: "bg-[#ECFDF5] border-emerald-200 text-[#059669]" };
  }
  if (pct >= 75) {
    return { label: "A", tone: "bg-[#ECFDF5] border-emerald-200 text-[#059669]" };
  }
  if (pct >= 60) {
    return { label: "B", tone: "bg-emerald-50 border-emerald-100 text-[#052E2B]" };
  }
  if (pct >= 40) {
    return { label: "C", tone: "bg-amber-50 border-amber-200 text-amber-800" };
  }
  return { label: "D", tone: "bg-rose-50 border-rose-200 text-rose-700" };
}

export default function ExamMarksTab({
  user,
  assignedClasses,
  selectedClassId,
  onSelectClass,
  activeStudents,
  pendingMarksQueue,
  teacherSchedule,
  schoolSubjects,
  initialEntrySignal,
  onConsumeEntrySignal,
  onOpenStudentProfile,
  onMarksSaved,
  onShowToast,
  isOnline,
}: ExamMarksTabProps) {
  const { isRtl } = useLanguage();
  const { notify } = useNotifications();

  const [examName, setExamName] = useState("Monthly Test (October)");
  const [examSubject, setExamSubject] = useState("Mathematics");
  const [totalMarks, setTotalMarks] = useState<number>(50);
  const [marksRawMap, setMarksRawMap] = useState<Record<string, string>>({});
  const [absentMap, setAbsentMap] = useState<Record<string, boolean>>({});
  const [remarksMap, setRemarksMap] = useState<Record<string, string>>({});
  const [expandedRemarkIds, setExpandedRemarkIds] = useState<Record<string, boolean>>({});
  const [filterLowOnly, setFilterLowOnly] = useState(false);
  const [pasteModalOpen, setPasteModalOpen] = useState(false);
  const [pasteText, setPasteText] = useState("");
  const [saveNotice, setSaveNotice] = useState<string | null>(null);

  useEffect(() => {
    if (!initialEntrySignal) return;
    onSelectClass(initialEntrySignal.classId);
    setExamName(initialEntrySignal.examName);
    setExamSubject(initialEntrySignal.subject);
    onConsumeEntrySignal?.();
  }, [initialEntrySignal, onSelectClass, onConsumeEntrySignal]);

  const classRoster = useMemo(
    () =>
      activeStudents
        .filter((s) => s.class_id === selectedClassId)
        .sort((a, b) => (a.roll_no || "").localeCompare(b.roll_no || "", undefined, { numeric: true })),
    [activeStudents, selectedClassId]
  );

  // Subject options prioritized for active class
  const subjectOptions = useMemo(() => {
    const classSlots = selectedClassId ? getClassTimetable(user.school_id, selectedClassId) : [];
    const relevant = new Set<string>();
    teacherSchedule.forEach((s) => {
      if (!selectedClassId || s.class_id === selectedClassId) {
        relevant.add((s.subject || "").trim().toLowerCase());
      }
    });
    classSlots.forEach((s) => relevant.add((s.subject || "").trim().toLowerCase()));

    const activeCls = assignedClasses.find((c) => c.id === selectedClassId);
    const prioritized: SchoolSubject[] = [];
    const remaining: SchoolSubject[] = [];
    schoolSubjects.forEach((subj) => {
      const lower = subj.name.trim().toLowerCase();
      const scopeMatch =
        subj.grade_scope &&
        (subj.grade_scope === selectedClassId ||
          (activeCls && subj.grade_scope.toLowerCase() === activeCls.name.toLowerCase()));
      if (relevant.has(lower) || scopeMatch) prioritized.push(subj);
      else remaining.push(subj);
    });
    return { prioritized, remaining };
  }, [selectedClassId, user.school_id, teacherSchedule, assignedClasses, schoolSubjects]);

  useEffect(() => {
    const all = [...subjectOptions.prioritized, ...subjectOptions.remaining];
    if (all.length === 0) return;
    if (!examSubject || !all.some((s) => s.name.toLowerCase() === examSubject.toLowerCase())) {
      setExamSubject(all[0].name);
    }
  }, [subjectOptions, examSubject]);

  const classRosterSignature = useMemo(
    () => classRoster.map((s) => s.id).join(","),
    [classRoster]
  );

  // Load saved marks for (class, examName, examSubject) — reconcile strictly with classRoster
  useEffect(() => {
    if (!selectedClassId || !examSubject) return;
    const saved = getExamMarks(user.school_id, selectedClassId, examName, examSubject);
    if (saved.length > 0 && saved[0].total_marks > 0) {
      setTotalMarks(saved[0].total_marks);
    }
    const nextRaw: Record<string, string> = {};
    const nextAb: Record<string, boolean> = {};
    const nextRem: Record<string, string> = {};

    classRoster.forEach((st) => {
      const found = saved.find((m) => m.student_id === st.id);
      if (found) {
        const isAb = (found.remarks || "").toUpperCase().includes("[AB]");
        nextAb[st.id] = isAb;
        nextRaw[st.id] = isAb ? "0" : String(found.obtained_marks);
        nextRem[st.id] = (found.remarks || "").replace("[AB]", "").trim();
      } else {
        nextAb[st.id] = false;
        nextRaw[st.id] = "";
        nextRem[st.id] = "";
      }
    });

    setMarksRawMap(nextRaw);
    setAbsentMap(nextAb);
    setRemarksMap(nextRem);
    setExpandedRemarkIds({});
    setSaveNotice(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedClassId, examName, examSubject, user.school_id, classRosterSignature]);

  // Validation & live metrics (reconciled strictly with classRoster)
  const validationErrors = useMemo(() => {
    const errs: Record<string, string> = {};
    classRoster.forEach((st) => {
      if (absentMap[st.id]) return;
      const raw = (marksRawMap[st.id] ?? "").trim();
      if (raw === "") return;
      const num = Number(raw);
      if (Number.isNaN(num)) {
        errs[st.id] = isRtl ? "درست نمبر لکھیں" : "Numbers only";
      } else if (num < 0) {
        errs[st.id] = isRtl ? "منفی نمبر جائز نہیں" : "No negatives";
      } else if (num > totalMarks) {
        errs[st.id] = isRtl ? `زیادہ سے زیادہ ${totalMarks}` : `Max ${totalMarks}`;
      }
    });
    return errs;
  }, [classRoster, marksRawMap, absentMap, totalMarks, isRtl]);

  const hasValidationError = Object.keys(validationErrors).length > 0 || totalMarks <= 0;

  const stats = useMemo(() => {
    let enteredCount = 0;
    let absentCount = 0;
    let sumMarks = 0;
    let highest = 0;
    let lowCount = 0;
    const dist = { strong: 0, mid: 0, low: 0 };

    classRoster.forEach((st) => {
      if (absentMap[st.id]) {
        enteredCount += 1;
        absentCount += 1;
        return;
      }
      const raw = (marksRawMap[st.id] ?? "").trim();
      if (raw === "") return;
      const num = Number(raw);
      if (Number.isNaN(num) || num < 0 || num > totalMarks) return;

      enteredCount += 1;
      sumMarks += num;
      if (num > highest) highest = num;
      const pct = totalMarks > 0 ? (num / totalMarks) * 100 : 0;
      if (pct >= 75) dist.strong += 1;
      else if (pct >= 40) dist.mid += 1;
      else {
        dist.low += 1;
        lowCount += 1;
      }
    });

    const gradedNonAbsent = enteredCount - absentCount;
    const avgPct =
      gradedNonAbsent > 0 && totalMarks > 0
        ? Math.round((sumMarks / (gradedNonAbsent * totalMarks)) * 100)
        : 0;

    return {
      totalStudents: classRoster.length,
      enteredCount,
      absentCount,
      avgPct,
      highest,
      lowCount,
      dist,
    };
  }, [classRoster, marksRawMap, absentMap, totalMarks]);

  const displayedStudents = useMemo(() => {
    if (!filterLowOnly) return classRoster;
    return classRoster.filter((st) => {
      if (absentMap[st.id]) return false;
      const raw = (marksRawMap[st.id] ?? "").trim();
      if (raw === "") return false;
      const num = Number(raw);
      if (Number.isNaN(num) || totalMarks <= 0) return false;
      return (num / totalMarks) * 100 < 40;
    });
  }, [classRoster, filterLowOnly, absentMap, marksRawMap, totalMarks]);

  const handleSaveMarks = () => {
    if (!selectedClassId || !examSubject.trim() || hasValidationError) return;

    const toSave = classRoster
      .map((st) => {
        const isAb = Boolean(absentMap[st.id]);
        const raw = (marksRawMap[st.id] ?? "").trim();
        if (!isAb && raw === "") return null;
        const val = isAb ? 0 : Math.min(totalMarks, Math.max(0, Number(raw)));
        const rem = (remarksMap[st.id] || "").trim();
        return {
          student_id: st.id,
          student_name: st.name,
          roll_no: st.roll_no,
          obtained_marks: val,
          remarks: isAb ? `[AB] ${rem}`.trim() : rem || undefined,
        };
      })
      .filter((x): x is NonNullable<typeof x> => x !== null);

    if (toSave.length === 0) {
      onShowToast(
        isRtl ? "محفوظ کرنے کے لیے کم از کم ایک نمبر درج کریں" : "Enter marks for at least 1 student first"
      );
      return;
    }

    saveExamMarksBatch(
      user.school_id,
      selectedClassId,
      examName,
      examSubject,
      totalMarks,
      toSave
    );

    notify({
      title: "Exam Marks Saved",
      title_ur: "امتحانی نمبرات محفوظ ہو گئے",
      message: `Saved ${toSave.length}/${classRoster.length} marks in ${examName} (${examSubject}).`,
      message_ur: "امتحانی نمبرات کامیابی سے محفوظ ہو گئے۔",
      type: "SUCCESS",
      category: "EXAM",
      target_role: "TEACHER",
      target_user_id: user.id,
      initialRead: true,
      showToast: false,
    });

    const msg = isOnline
      ? isRtl
        ? `فون میں محفوظ ✓ • سنک ہو گیا ✓ (${toSave.length}/${classRoster.length})`
        : `Saved on phone ✓ • Synced ✓ (${toSave.length}/${classRoster.length} students)`
      : isRtl
      ? `فون میں محفوظ ✓ (${toSave.length}/${classRoster.length})`
      : `Saved on phone ✓ (${toSave.length}/${classRoster.length} students)`;

    setSaveNotice(msg);
    onShowToast(msg);
    onMarksSaved();
  };

  const handleApplyBulkPaste = () => {
    const tokens = pasteText
      .split(/[\n,;]+/)
      .map((t) => t.trim())
      .filter(Boolean);

    if (tokens.length === 0) return;

    const nextRaw = { ...marksRawMap };
    const nextAb = { ...absentMap };
    let applied = 0;

    // Check if lines use "Roll: Mark" format or positional order matching classRoster
    const hasKeyPairs = tokens.some((tok) => tok.includes(":"));
    if (hasKeyPairs) {
      tokens.forEach((tok) => {
        const [k, v] = tok.split(":").map((p) => p.trim());
        const st = classRoster.find(
          (s) => s.roll_no === k || s.roll_no.replace(/^0+/, "") === k.replace(/^0+/, "")
        );
        if (!st || v === undefined) return;
        if (v.toUpperCase() === "AB") {
          nextAb[st.id] = true;
          nextRaw[st.id] = "0";
          applied++;
        } else if (!Number.isNaN(Number(v))) {
          nextAb[st.id] = false;
          nextRaw[st.id] = String(Number(v));
          applied++;
        }
      });
    } else {
      classRoster.forEach((st, idx) => {
        const tok = tokens[idx];
        if (!tok) return;
        if (tok.toUpperCase() === "AB") {
          nextAb[st.id] = true;
          nextRaw[st.id] = "0";
          applied++;
        } else if (!Number.isNaN(Number(tok))) {
          nextAb[st.id] = false;
          nextRaw[st.id] = String(Number(tok));
          applied++;
        }
      });
    }

    setMarksRawMap(nextRaw);
    setAbsentMap(nextAb);
    setPasteModalOpen(false);
    setPasteText("");
    onShowToast(
      isRtl ? `${applied} طلبہ کے نمبر درج ہو گئے` : `Applied marks for ${applied} student(s)`
    );
  };

  return (
    <div className="space-y-4 sm:space-y-5 pb-24">
      {/* Header */}
      <Reveal index={0}>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <Eyebrow className="mb-1">
              {isRtl ? "نمبرات و امتحانات" : "ASSESSMENTS & GRADING"}
            </Eyebrow>
            <h1 className="text-2xl font-extrabold text-[#052E2B]">
              {isRtl ? "امتحانی نمبرات" : "Exam Marks"}
            </h1>
          </div>

          <button
            type="button"
            onClick={() => setPasteModalOpen(true)}
            className="w-full sm:w-auto px-4 py-2.5 min-h-[48px] rounded-full bg-white hover:bg-[#ECFDF5] border border-emerald-200 text-xs font-bold text-[#052E2B] inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <ClipboardPaste className="w-4 h-4 text-[#059669]" />
            <span>{isRtl ? "اکٹھے نمبر پیسٹ کریں" : "Bulk Paste Marks"}</span>
          </button>
        </div>
      </Reveal>

      {/* Pending-Entry Queue */}
      {pendingMarksQueue.length > 0 && (
        <Reveal index={1}>
          <SectionCard padding="p-4 sm:p-5">
            <div className="flex items-center justify-between gap-2 mb-3">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-[#059669]">
                  {isRtl ? "باقی انٹری قطار" : "PENDING MARK SHEETS"}
                </p>
                <p className="text-xs text-[#5B6B66]">
                  {isRtl
                    ? `${pendingMarksQueue.length} مضامین کے نمبرات درج کرنا باقی ہیں`
                    : `${pendingMarksQueue.length} class + subject sheet(s) still need entries`}
                </p>
              </div>
              <span className="px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-900 text-xs font-bold tabular-nums">
                {pendingMarksQueue.length}
              </span>
            </div>

            <div className="flex items-center gap-2 overflow-x-auto scrollbar-none pb-1">
              {pendingMarksQueue.map((entry) => {
                const isSelected =
                  entry.classId === selectedClassId &&
                  entry.subject.toLowerCase() === examSubject.toLowerCase() &&
                  entry.examName === examName;
                return (
                  <button
                    key={entry.id}
                    type="button"
                    onClick={() => {
                      onSelectClass(entry.classId);
                      setExamName(entry.examName);
                      setExamSubject(entry.subject);
                    }}
                    className={`flex-shrink-0 px-4 py-2.5 min-h-[48px] rounded-2xl border text-start transition-colors cursor-pointer ${
                      isSelected
                        ? "bg-[#059669] border-[#059669] text-white"
                        : "bg-amber-50/70 border-amber-200 hover:bg-amber-50 text-[#052E2B]"
                    }`}
                  >
                    <p className="text-xs font-bold whitespace-nowrap">
                      {entry.className} ({entry.section}) • {entry.subject}
                    </p>
                    <p
                      className={`text-[11px] tabular-nums ${
                        isSelected ? "text-emerald-100" : "text-amber-800"
                      }`}
                    >
                      {entry.enteredCount}/{entry.totalStudents}{" "}
                      {isRtl ? "درج" : "entered"}
                    </p>
                  </button>
                );
              })}
            </div>
          </SectionCard>
        </Reveal>
      )}

      {/* Selectors Card */}
      <Reveal index={2}>
        <SectionCard padding="p-4 sm:p-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div>
              <label className="block text-xs font-bold text-[#052E2B] mb-1.5">
                {isRtl ? "کلاس" : "Class"}
              </label>
              <select
                value={selectedClassId}
                onChange={(e) => onSelectClass(e.target.value)}
                className="w-full px-4 py-2.5 min-h-[48px] rounded-2xl bg-[#F6FAF8] border border-emerald-200 focus:border-[#059669] focus:outline-none text-sm font-semibold text-[#052E2B]"
              >
                {assignedClasses.map((cls) => (
                  <option key={cls.id} value={cls.id}>
                    {cls.name} ({cls.section})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#052E2B] mb-1.5">
                {isRtl ? "امتحان" : "Exam / Term"}
              </label>
              <select
                value={examName}
                onChange={(e) => setExamName(e.target.value)}
                className="w-full px-4 py-2.5 min-h-[48px] rounded-2xl bg-[#F6FAF8] border border-emerald-200 focus:border-[#059669] focus:outline-none text-sm font-semibold text-[#052E2B]"
              >
                {EXAM_OPTIONS.map((ex) => (
                  <option key={ex} value={ex}>
                    {ex}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#052E2B] mb-1.5">
                {isRtl ? "مضمون" : "Subject"}
              </label>
              <select
                value={examSubject}
                onChange={(e) => setExamSubject(e.target.value)}
                className="w-full px-4 py-2.5 min-h-[48px] rounded-2xl bg-[#F6FAF8] border border-emerald-200 focus:border-[#059669] focus:outline-none text-sm font-semibold text-[#052E2B]"
              >
                {schoolSubjects.length === 0 ? (
                  <option value="">
                    {isRtl ? "کوئی مضمون نہیں" : "No subjects configured"}
                  </option>
                ) : (
                  <>
                    {subjectOptions.prioritized.map((s) => (
                      <option key={s.id} value={s.name}>
                        {s.name}
                      </option>
                    ))}
                    {subjectOptions.remaining.map((s) => (
                      <option key={s.id} value={s.name}>
                        {s.name}
                      </option>
                    ))}
                  </>
                )}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#052E2B] mb-1.5">
                {isRtl ? "کل نمبرات" : "Total Marks"}
              </label>
              <input
                type="number"
                min={1}
                max={1000}
                value={totalMarks}
                onChange={(e) => setTotalMarks(Math.max(1, Number(e.target.value) || 0))}
                className="w-full px-4 py-2.5 min-h-[48px] rounded-2xl bg-[#F6FAF8] border border-emerald-200 focus:border-[#059669] focus:outline-none text-sm font-bold text-[#052E2B] tabular-nums"
              />
            </div>
          </div>
        </SectionCard>
      </Reveal>

      {saveNotice && (
        <div className="p-3.5 rounded-2xl bg-[#ECFDF5] border border-emerald-200 text-sm font-semibold text-[#052E2B] flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-[#059669] flex-shrink-0" />
          <span>{saveNotice}</span>
        </div>
      )}

      {/* Reconciled Summary & Distribution Bar */}
      {classRoster.length > 0 && (
        <Reveal index={3}>
          <SectionCard padding="p-4 sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
              <div className="flex flex-wrap items-center gap-3">
                <span className="text-xs font-bold px-3 py-1 rounded-full bg-[#ECFDF5] text-[#059669] tabular-nums">
                  {isRtl
                    ? `درج شدہ: ${stats.enteredCount} / ${stats.totalStudents}`
                    : `Entered: ${stats.enteredCount} / ${stats.totalStudents}`}
                </span>
                <span className="text-xs font-bold text-[#052E2B] tabular-nums">
                  {isRtl ? `اوسط: ${stats.avgPct}%` : `Class Avg: ${stats.avgPct}%`}
                </span>
                <span className="text-xs font-semibold text-[#5B6B66] tabular-nums">
                  {isRtl
                    ? `زیادہ سے زیادہ: ${stats.highest}/${totalMarks}`
                    : `High: ${stats.highest}/${totalMarks}`}
                </span>
              </div>

              <button
                type="button"
                onClick={() => setFilterLowOnly((prev) => !prev)}
                className={`px-3.5 py-1.5 min-h-[40px] rounded-full border text-xs font-bold cursor-pointer ${
                  filterLowOnly
                    ? "bg-rose-600 border-rose-600 text-white"
                    : "bg-[#F6FAF8] border-emerald-200 text-[#052E2B]"
                }`}
              >
                {isRtl
                  ? `کمزور نمبرات (<40%): ${stats.lowCount}`
                  : `Below 40% (${stats.lowCount})`}
              </button>
            </div>

            {/* Restyled Distribution Bar */}
            {stats.enteredCount - stats.absentCount > 0 && (
              <div className="space-y-1.5">
                <div className="w-full h-2.5 rounded-full bg-[#F6FAF8] overflow-hidden flex">
                  <div
                    className="h-full bg-[#059669]"
                    style={{
                      width: `${
                        (stats.dist.strong / (stats.enteredCount - stats.absentCount)) * 100
                      }%`,
                    }}
                  />
                  <div
                    className="h-full bg-amber-400"
                    style={{
                      width: `${
                        (stats.dist.mid / (stats.enteredCount - stats.absentCount)) * 100
                      }%`,
                    }}
                  />
                  <div
                    className="h-full bg-rose-500"
                    style={{
                      width: `${
                        (stats.dist.low / (stats.enteredCount - stats.absentCount)) * 100
                      }%`,
                    }}
                  />
                </div>
                <div className="flex flex-wrap gap-3 text-[11px] font-semibold text-[#5B6B66] tabular-nums">
                  <span className="text-[#059669]">
                    {isRtl ? `ممتاز ≥75%: ${stats.dist.strong}` : `Strong ≥75%: ${stats.dist.strong}`}
                  </span>
                  <span className="text-amber-700">
                    {isRtl ? `درمیانہ 40-74%: ${stats.dist.mid}` : `Pass 40–74%: ${stats.dist.mid}`}
                  </span>
                  <span className="text-rose-700">
                    {isRtl ? `توجہ طلب <40%: ${stats.dist.low}` : `Needs Practice <40%: ${stats.dist.low}`}
                  </span>
                </div>
              </div>
            )}
          </SectionCard>
        </Reveal>
      )}

      {/* Student Marks Entry Rows (360px Phone-Friendly) */}
      {classRoster.length === 0 ? (
        <EmptyState
          icon={<Users className="w-6 h-6" />}
          title={isRtl ? "کلاس میں کوئی طالب علم نہیں" : "No students in this class"}
          description={
            isRtl
              ? "نمبرات درج کرنے کے لیے فعال طلبہ والی کلاس منتخب کریں۔"
              : "Select an assigned class with enrolled students to enter exam marks."
          }
        />
      ) : displayedStudents.length === 0 ? (
        <EmptyState
          icon={<Award className="w-6 h-6" />}
          title={isRtl ? "کوئی طالب علم 40% سے کم نہیں" : "No students scoring below 40%"}
          description={
            isRtl ? "فلٹر ہٹا کر تمام طلبہ دیکھیں۔" : "Clear the filter to see all students."
          }
          actionLabel={isRtl ? "سب دکھائیں" : "Show All Students"}
          onAction={() => setFilterLowOnly(false)}
        />
      ) : (
        <div className="space-y-3">
          {displayedStudents.map((st) => {
            const isAb = Boolean(absentMap[st.id]);
            const raw = marksRawMap[st.id] ?? "";
            const err = validationErrors[st.id];
            const num = raw.trim() !== "" && !Number.isNaN(Number(raw)) ? Number(raw) : null;
            const pct =
              !isAb && num !== null && totalMarks > 0
                ? Math.round((Math.min(totalMarks, Math.max(0, num)) / totalMarks) * 100)
                : 0;
            const grade =
              isAb || (num !== null && !err)
                ? computeGrade(pct, isAb)
                : { label: "—", tone: "bg-[#F6FAF8] border-emerald-100 text-[#5B6B66]" };
            const remarkOpen = Boolean(expandedRemarkIds[st.id]);

            return (
              <SectionCard key={st.id} padding="p-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  {/* Student Name + Secondary % */}
                  <div className="flex items-center justify-between gap-2 min-w-0">
                    <button
                      type="button"
                      onClick={() => onOpenStudentProfile(st)}
                      className="text-start min-w-0 cursor-pointer group"
                    >
                      <div className="flex items-center gap-2">
                        <span className="px-2.5 py-0.5 rounded-full bg-[#ECFDF5] border border-emerald-200 text-[#059669] text-xs font-bold tabular-nums">
                          #{st.roll_no}
                        </span>
                        <span className="text-base font-bold text-[#052E2B] group-hover:text-[#059669] truncate">
                          {st.name}
                        </span>
                      </div>
                      <p className="text-xs text-[#5B6B66] mt-0.5 tabular-nums">
                        {isAb
                          ? isRtl
                            ? "غیر حاضر / رخصت (AB)"
                            : "Marked Absent (AB)"
                          : num !== null && !err
                          ? `${pct}% • ${num}/${totalMarks}`
                          : isRtl
                          ? "ابھی نمبر درج نہیں"
                          : "Not entered yet"}
                      </p>
                    </button>

                    <span
                      className={`sm:hidden px-3 py-1 rounded-full border text-xs font-extrabold tabular-nums flex-shrink-0 ${grade.tone}`}
                    >
                      {grade.label}
                    </span>
                  </div>

                  {/* Marks Input + AB Toggle + Grade Pill + Remarks Icon */}
                  <div className="flex items-center gap-2">
                    <div className="flex-1 sm:w-28">
                      <input
                        type="text"
                        inputMode="decimal"
                        disabled={isAb}
                        value={isAb ? "AB" : raw}
                        onChange={(e) =>
                          setMarksRawMap((prev) => ({
                            ...prev,
                            [st.id]: e.target.value,
                          }))
                        }
                        placeholder={`0–${totalMarks}`}
                        aria-label={`Marks for ${st.name}`}
                        className={`w-full px-3.5 py-2.5 min-h-[48px] rounded-2xl border text-center text-base font-extrabold tabular-nums focus:outline-none ${
                          isAb
                            ? "bg-amber-50 border-amber-200 text-amber-800"
                            : err
                            ? "bg-rose-50 border-rose-400 text-rose-800"
                            : "bg-[#F6FAF8] border-emerald-200 focus:border-[#059669] text-[#052E2B]"
                        }`}
                      />
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        setAbsentMap((prev) => ({
                          ...prev,
                          [st.id]: !prev[st.id],
                        }))
                      }
                      className={`px-3.5 min-h-[48px] rounded-2xl border text-xs font-extrabold transition-colors cursor-pointer flex-shrink-0 ${
                        isAb
                          ? "bg-amber-500 border-amber-500 text-white"
                          : "bg-white border-emerald-200 text-[#052E2B] hover:bg-amber-50"
                      }`}
                    >
                      AB
                    </button>

                    <span
                      className={`hidden sm:inline-flex items-center justify-center min-w-[44px] h-12 px-3 rounded-2xl border text-xs font-extrabold tabular-nums flex-shrink-0 ${grade.tone}`}
                    >
                      {grade.label}
                    </span>

                    <button
                      type="button"
                      onClick={() =>
                        setExpandedRemarkIds((prev) => ({
                          ...prev,
                          [st.id]: !prev[st.id],
                        }))
                      }
                      aria-label={isRtl ? "ریمارکس" : "Student remarks"}
                      className={`w-12 h-12 rounded-2xl border flex items-center justify-center flex-shrink-0 cursor-pointer ${
                        remarkOpen || remarksMap[st.id]
                          ? "bg-[#ECFDF5] border-emerald-300 text-[#059669]"
                          : "bg-[#F6FAF8] border-emerald-100 text-[#5B6B66]"
                      }`}
                    >
                      <MessageSquare className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {err && (
                  <p className="mt-2 text-xs font-bold text-rose-700 flex items-center gap-1">
                    <AlertCircle className="w-3.5 h-3.5" />
                    <span>{err}</span>
                  </p>
                )}

                {remarkOpen && (
                  <div className="mt-3 pt-3 border-t border-emerald-100">
                    <input
                      type="text"
                      value={remarksMap[st.id] || ""}
                      onChange={(e) =>
                        setRemarksMap((prev) => ({
                          ...prev,
                          [st.id]: e.target.value,
                        }))
                      }
                      placeholder={
                        isRtl
                          ? "امتحانی ریمارکس (انگلش یا اردو)…"
                          : "Exam remarks (English or اردو)…"
                      }
                      className="w-full px-4 py-2.5 min-h-[44px] rounded-2xl bg-[#F6FAF8] border border-emerald-200 focus:border-[#059669] focus:outline-none text-sm text-[#052E2B]"
                    />
                  </div>
                )}
              </SectionCard>
            );
          })}
        </div>
      )}

      {/* Sticky Bottom Save Bar */}
      {classRoster.length > 0 && (
        <div className="sticky bottom-20 md:bottom-4 z-20">
          <div className="rounded-3xl bg-[#052E2B] text-white p-3.5 sm:px-5 shadow-xl border border-emerald-800/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="text-xs sm:text-sm font-semibold text-emerald-100 tabular-nums">
              {hasValidationError
                ? isRtl
                  ? "درست نمبرات درج کریں (منفی یا کل نمبرات سے زیادہ نہیں)"
                  : "Fix highlighted marks before saving"
                : isRtl
                ? `درج شدہ: ${stats.enteredCount}/${stats.totalStudents} • اوسط ${stats.avgPct}%`
                : `Entered ${stats.enteredCount}/${stats.totalStudents} • Class Avg ${stats.avgPct}%`}
            </div>

            <button
              type="button"
              disabled={hasValidationError}
              onClick={handleSaveMarks}
              className="w-full sm:w-auto px-6 py-3 min-h-[48px] rounded-full bg-[#10B981] hover:bg-emerald-400 disabled:opacity-50 text-[#052E2B] text-sm font-extrabold transition-colors cursor-pointer flex items-center justify-center gap-2 flex-shrink-0"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>{isRtl ? "نمبرات محفوظ کریں" : "Save Exam Marks"}</span>
            </button>
          </div>
        </div>
      )}

      {/* Bulk Paste Marks Modal */}
      <ModalShell
        open={pasteModalOpen}
        onClose={() => setPasteModalOpen(false)}
        eyebrow={isRtl ? "تیز رفتار انٹری" : "BULK ENTRY"}
        title={isRtl ? "نمبرات پیسٹ کریں" : "Bulk Paste Exam Marks"}
        maxWidth="max-w-md"
      >
        <div className="space-y-4">
          <p className="text-xs text-[#5B6B66] leading-relaxed">
            {isRtl
              ? "رول نمبر کے مطابق ترتیب وار نمبرات (مثلاً 45, 48, AB, 39) یا '01: 45' فارمیٹ میں پیسٹ کریں۔"
              : "Paste comma-separated or line-by-line marks in Roll # order (e.g. 45, 48, AB, 39) or '01: 45' pairs."}
          </p>
          <textarea
            rows={5}
            value={pasteText}
            onChange={(e) => setPasteText(e.target.value)}
            placeholder="45, 48, AB, 39, 41, 44"
            className="w-full px-4 py-3 rounded-2xl bg-[#F6FAF8] border border-emerald-200 focus:border-[#059669] focus:outline-none text-sm font-mono text-[#052E2B]"
          />
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setPasteModalOpen(false)}
              className="px-5 py-2.5 min-h-[48px] rounded-full border border-emerald-200 text-sm font-bold text-[#052E2B] cursor-pointer"
            >
              {isRtl ? "منسوخ" : "Cancel"}
            </button>
            <button
              type="button"
              onClick={handleApplyBulkPaste}
              className="px-5 py-2.5 min-h-[48px] rounded-full bg-[#059669] text-white text-sm font-bold cursor-pointer"
            >
              {isRtl ? "لاگو کریں" : "Apply Marks"}
            </button>
          </div>
        </div>
      </ModalShell>
    </div>
  );
}
