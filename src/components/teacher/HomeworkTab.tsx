"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  BookOpen,
  Plus,
  Copy,
  MoreHorizontal,
  Trash2,
  Camera,
  Calendar,
  Bell,
  CheckCircle2,
  Clock,
  Users,
  Info,
  X,
} from "lucide-react";
import {
  Homework,
  SchoolClass,
  SchoolSubject,
  Student,
  TimetableSlot,
  User,
} from "@/lib/types";
import {
  addHomework,
  getClassTimetable,
  getSchoolHomeworkList,
  getTodayDateStr,
} from "@/lib/store";
import { useLanguage } from "@/context/LanguageContext";
import { useNotifications } from "@/context/NotificationContext";
import {
  EmptyState,
  Eyebrow,
  ModalShell,
  Reveal,
  SectionCard,
  SlidingTabs,
} from "@/components/principal/ui";
import {
  HomeworkBucket,
  classifyHomeworkBucket,
  formatDisplayDate,
  getTomorrowDateStr,
} from "@/lib/teacherData";

interface HomeworkTabProps {
  user: User;
  assignedClasses: SchoolClass[];
  selectedClassId: string;
  onSelectClass: (classId: string) => void;
  activeStudents: Student[];
  teacherSchedule: TimetableSlot[];
  schoolSubjects: SchoolSubject[];
  initialOpenForm?: boolean;
  onConsumeOpenFormSignal?: () => void;
  onHomeworkPosted: () => void;
  onShowToast: (message: string) => void;
}

const DRAFT_KEY_PREFIX = "attendlix_hw_draft_";

interface HwDraft {
  classId: string;
  subject: string;
  title: string;
  titleUr: string;
  description: string;
  dueDate: string;
  notifyParents: boolean;
  updatedAt: string;
}

export default function HomeworkTab({
  user,
  assignedClasses,
  selectedClassId,
  onSelectClass,
  activeStudents,
  teacherSchedule,
  schoolSubjects,
  initialOpenForm = false,
  onConsumeOpenFormSignal,
  onHomeworkPosted,
  onShowToast,
}: HomeworkTabProps) {
  const { isRtl } = useLanguage();
  const { notify } = useNotifications();

  const [classFilter, setClassFilter] = useState<string>(selectedClassId || "ALL");
  const [showForm, setShowForm] = useState(initialOpenForm);
  const [formClassId, setFormClassId] = useState<string>(
    selectedClassId || assignedClasses[0]?.id || ""
  );
  const [subject, setSubject] = useState("");
  const [title, setTitle] = useState("");
  const [titleUr, setTitleUr] = useState("");
  const [description, setDescription] = useState("");
  const [dueDate, setDueDate] = useState<string>(() => getTomorrowDateStr());
  const [notifyParents, setNotifyParents] = useState(true);
  const [draftSavedLabel, setDraftSavedLabel] = useState<string | null>(null);
  const [openMenuHwId, setOpenMenuHwId] = useState<string | null>(null);
  const [deleteNoticeHw, setDeleteNoticeHw] = useState<Homework | null>(null);
  const [attachmentNoticeOpen, setAttachmentNoticeOpen] = useState(false);
  const [hwVersion, setHwVersion] = useState(0);

  const draftKey = `${DRAFT_KEY_PREFIX}${user.school_id}_${user.id}`;

  useEffect(() => {
    if (initialOpenForm) {
      setShowForm(true);
      onConsumeOpenFormSignal?.();
    }
  }, [initialOpenForm, onConsumeOpenFormSignal]);

  // Keep classFilter synced when parent updates selectedClassId
  useEffect(() => {
    if (selectedClassId && assignedClasses.some((c) => c.id === selectedClassId)) {
      setFormClassId(selectedClassId);
    }
  }, [selectedClassId, assignedClasses]);

  // Subject options prioritized for active class
  const subjectOptions = useMemo(() => {
    const classSlots = formClassId ? getClassTimetable(user.school_id, formClassId) : [];
    const relevant = new Set<string>();
    teacherSchedule.forEach((s) => {
      if (!formClassId || s.class_id === formClassId) {
        relevant.add((s.subject || "").trim().toLowerCase());
      }
    });
    classSlots.forEach((s) => relevant.add((s.subject || "").trim().toLowerCase()));

    const activeCls = assignedClasses.find((c) => c.id === formClassId);
    const prioritized: SchoolSubject[] = [];
    const remaining: SchoolSubject[] = [];
    schoolSubjects.forEach((subj) => {
      const lower = subj.name.trim().toLowerCase();
      const scopeMatch =
        subj.grade_scope &&
        (subj.grade_scope === formClassId ||
          (activeCls && subj.grade_scope.toLowerCase() === activeCls.name.toLowerCase()));
      if (relevant.has(lower) || scopeMatch) prioritized.push(subj);
      else remaining.push(subj);
    });
    return { prioritized, remaining };
  }, [formClassId, user.school_id, teacherSchedule, assignedClasses, schoolSubjects]);

  useEffect(() => {
    const all = [...subjectOptions.prioritized, ...subjectOptions.remaining];
    if (all.length === 0) return;
    if (!subject || !all.some((s) => s.name.toLowerCase() === subject.toLowerCase())) {
      setSubject(all[0].name);
    }
  }, [subjectOptions, subject]);

  // Restore saved offline draft on mount
  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      const raw = window.localStorage.getItem(draftKey);
      if (!raw) return;
      const parsed = JSON.parse(raw) as Partial<HwDraft>;
      if (parsed.title || parsed.description || parsed.titleUr) {
        if (parsed.classId && assignedClasses.some((c) => c.id === parsed.classId)) {
          setFormClassId(parsed.classId);
        }
        if (parsed.subject) setSubject(parsed.subject);
        if (parsed.title) setTitle(parsed.title);
        if (parsed.titleUr) setTitleUr(parsed.titleUr);
        if (parsed.description) setDescription(parsed.description);
        if (parsed.dueDate) setDueDate(parsed.dueDate);
        if (typeof parsed.notifyParents === "boolean") setNotifyParents(parsed.notifyParents);
        setDraftSavedLabel(isRtl ? "ڈرافٹ فون سے بحال ہوا" : "Draft restored from phone");
      }
    } catch {
      // Ignore draft parse error
    }
  }, [draftKey, assignedClasses, isRtl]);

  // Autosave draft whenever typing in Post Homework form
  useEffect(() => {
    if (typeof window === "undefined") return;
    if (!title.trim() && !description.trim() && !titleUr.trim()) return;
    const timer = setTimeout(() => {
      try {
        const draft: HwDraft = {
          classId: formClassId,
          subject,
          title,
          titleUr,
          description,
          dueDate,
          notifyParents,
          updatedAt: new Date().toISOString(),
        };
        window.localStorage.setItem(draftKey, JSON.stringify(draft));
        setDraftSavedLabel(isRtl ? "ڈرافٹ فون میں محفوظ ✓" : "Draft saved on phone ✓");
      } catch {
        // Ignore storage errors
      }
    }, 350);
    return () => clearTimeout(timer);
  }, [draftKey, formClassId, subject, title, titleUr, description, dueDate, notifyParents, isRtl]);

  const clearDraft = () => {
    if (typeof window !== "undefined") {
      try {
        window.localStorage.removeItem(draftKey);
      } catch {
        // Ignore
      }
    }
    setDraftSavedLabel(null);
  };

  // All homework scoped to teacher's assigned classes
  const allTeacherHw = useMemo(() => {
    const assignedIds = new Set(assignedClasses.map((c) => c.id));
    return getSchoolHomeworkList(user.school_id)
      .filter((h) => assignedIds.has(h.class_id) || h.teacher_id === user.id)
      .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
  }, [user.school_id, user.id, assignedClasses, hwVersion]);

  const filteredHw = useMemo(() => {
    if (classFilter === "ALL") return allTeacherHw;
    return allTeacherHw.filter((h) => h.class_id === classFilter);
  }, [allTeacherHw, classFilter]);

  const todayStr = getTodayDateStr();
  const tomorrowStr = getTomorrowDateStr();

  const groupedBuckets = useMemo(() => {
    const groups: Record<HomeworkBucket, Homework[]> = {
      DUE_TODAY: [],
      TOMORROW: [],
      OVERDUE: [],
      LATER: [],
    };
    filteredHw.forEach((hw) => {
      const bucket = classifyHomeworkBucket(hw, todayStr, tomorrowStr);
      groups[bucket].push(hw);
    });
    return groups;
  }, [filteredHw, todayStr, tomorrowStr]);

  const classMap = useMemo(
    () => new Map(assignedClasses.map((c) => [c.id, c])),
    [assignedClasses]
  );

  const studentCountByClass = useMemo(() => {
    const map = new Map<string, number>();
    activeStudents.forEach((st) => {
      map.set(st.class_id, (map.get(st.class_id) || 0) + 1);
    });
    return map;
  }, [activeStudents]);

  const handleCopyPrevious = () => {
    const source = filteredHw[0] || allTeacherHw[0];
    if (!source) return;
    setFormClassId(source.class_id);
    setSubject(source.subject);
    setTitle(source.title);
    setDescription(source.description);
    setShowForm(true);
    onShowToast(
      isRtl
        ? `پچھلا ہوم ورک کاپی ہو گیا (${source.subject})`
        : `Copied "${source.subject}: ${source.title}"`
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formClassId || !subject.trim() || !title.trim()) return;

    const combinedTitle = titleUr.trim()
      ? `${title.trim()} — ${titleUr.trim()}`
      : title.trim();

    addHomework(user.school_id, formClassId, {
      subject: subject.trim(),
      title: combinedTitle,
      description: description.trim(),
      assigned_date: todayStr,
      due_date: dueDate || todayStr,
      teacher_id: user.id,
      teacher_name: user.name,
    });

    if (notifyParents) {
      const cls = classMap.get(formClassId);
      notify({
        title: "Homework Diary Assigned",
        title_ur: "ہوم ورک ڈائری جاری",
        message: `${subject}: "${combinedTitle}" posted for ${
          cls ? `${cls.name} (${cls.section})` : "Class"
        }.`,
        message_ur: "نیا ہوم ورک کامیابی سے طلبہ و والدین کو بھیج دیا گیا۔",
        type: "INFO",
        category: "HOMEWORK",
        target_role: "TEACHER",
        target_user_id: user.id,
        initialRead: true,
        showToast: false,
      });
    }

    clearDraft();
    setTitle("");
    setTitleUr("");
    setDescription("");
    setDueDate(getTomorrowDateStr());
    setShowForm(false);
    setHwVersion((v) => v + 1);
    onHomeworkPosted();
    onShowToast(
      isRtl
        ? "ہوم ورک محفوظ ہو گیا ✓"
        : notifyParents
        ? "Homework posted & parents notified ✓"
        : "Homework posted ✓"
    );
  };

  const bucketMeta: {
    key: HomeworkBucket;
    titleEn: string;
    titleUr: string;
    pillClass: string;
    pillEn: string;
    pillUr: string;
  }[] = [
    {
      key: "DUE_TODAY",
      titleEn: "Due Today",
      titleUr: "آج جمع کرانا ہے",
      pillClass: "bg-amber-50 border-amber-200 text-amber-900",
      pillEn: "Due Today",
      pillUr: "آج آخری تاریخ",
    },
    {
      key: "TOMORROW",
      titleEn: "Tomorrow",
      titleUr: "کل جمع کرانا ہے",
      pillClass: "bg-[#ECFDF5] border-emerald-200 text-[#059669]",
      pillEn: "Tomorrow",
      pillUr: "کل",
    },
    {
      key: "OVERDUE",
      titleEn: "Overdue / Past Due",
      titleUr: "گزشتہ تاریخ (تاخیر)",
      pillClass: "bg-rose-50 border-rose-200 text-rose-700",
      pillEn: "Overdue",
      pillUr: "تاخیر",
    },
    {
      key: "LATER",
      titleEn: "Upcoming Later",
      titleUr: "آئندہ دنوں کا کام",
      pillClass: "bg-[#F6FAF8] border-emerald-200 text-[#5B6B66]",
      pillEn: "Upcoming",
      pillUr: "آئندہ",
    },
  ];

  const filterTabs = [
    { value: "ALL", label: isRtl ? "تمام کلاسز" : "All Classes", count: allTeacherHw.length },
    ...assignedClasses.map((cls) => ({
      value: cls.id,
      label: `${cls.name} (${cls.section})`,
      count: allTeacherHw.filter((h) => h.class_id === cls.id).length,
    })),
  ];

  return (
    <div className="space-y-4 sm:space-y-5">
      {/* Header */}
      <Reveal index={0}>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <Eyebrow className="mb-1">
              {isRtl ? "روزانہ ہوم ورک ڈائری" : "CLASSROOM DIARY"}
            </Eyebrow>
            <h1 className="text-2xl font-extrabold text-[#052E2B]">
              {isRtl ? "ہوم ورک ڈائری" : "Homework Diary"}
            </h1>
          </div>

          <button
            type="button"
            onClick={() => setShowForm((prev) => !prev)}
            className="w-full sm:w-auto px-5 py-2.5 min-h-[48px] rounded-full bg-[#059669] hover:bg-[#047857] text-white text-sm font-bold inline-flex items-center justify-center gap-2 shadow-sm transition-colors cursor-pointer"
          >
            {showForm ? <X className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
            <span>
              {showForm
                ? isRtl
                  ? "بند کریں"
                  : "Cancel"
                : isRtl
                ? "نیا ہوم ورک دیں"
                : "Post Homework"}
            </span>
          </button>
        </div>
      </Reveal>

      {/* Class Filter Pills (Sliding Indicator) */}
      <Reveal index={1}>
        <div className="overflow-x-auto scrollbar-none pb-1">
          <SlidingTabs
            layoutId="teacherHomeworkClassTabs"
            value={classFilter}
            onChange={(val) => {
              setClassFilter(val);
              if (val !== "ALL") onSelectClass(val);
            }}
            options={filterTabs}
          />
        </div>
      </Reveal>

      {/* Post Homework Form */}
      {showForm && (
        <Reveal index={1}>
          <SectionCard>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-4 pb-3 border-b border-emerald-100">
              <div>
                <h2 className="text-base sm:text-lg font-extrabold text-[#052E2B]">
                  {isRtl ? "نیا ہوم ورک تحریر کریں" : "New Homework Assignment"}
                </h2>
                {draftSavedLabel && (
                  <p className="text-xs font-semibold text-[#059669] mt-0.5">
                    {draftSavedLabel}
                  </p>
                )}
              </div>

              {allTeacherHw.length > 0 && (
                <button
                  type="button"
                  onClick={handleCopyPrevious}
                  className="px-4 py-2 min-h-[44px] rounded-full bg-[#F6FAF8] hover:bg-[#ECFDF5] border border-emerald-200 text-xs font-bold text-[#052E2B] inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Copy className="w-3.5 h-3.5 text-[#059669]" />
                  <span>{isRtl ? "پچھلا ہوم ورک کاپی کریں" : "Copy Previous"}</span>
                </button>
              )}
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-bold text-[#052E2B] mb-1.5">
                    {isRtl ? "کلاس *" : "Class *"}
                  </label>
                  <select
                    required
                    value={formClassId}
                    onChange={(e) => setFormClassId(e.target.value)}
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
                    {isRtl ? "مضمون *" : "Subject *"}
                  </label>
                  <select
                    required
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    className="w-full px-4 py-2.5 min-h-[48px] rounded-2xl bg-[#F6FAF8] border border-emerald-200 focus:border-[#059669] focus:outline-none text-sm font-semibold text-[#052E2B]"
                  >
                    {schoolSubjects.length === 0 ? (
                      <option value="">
                        {isRtl ? "کوئی مضمون موجود نہیں" : "No subjects configured"}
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
                    {isRtl ? "جمع کرانے کی تاریخ *" : "Due Date *"}
                  </label>
                  <input
                    type="date"
                    required
                    value={dueDate}
                    min={todayStr}
                    onChange={(e) => setDueDate(e.target.value)}
                    className="w-full px-4 py-2.5 min-h-[48px] rounded-2xl bg-[#F6FAF8] border border-emerald-200 focus:border-[#059669] focus:outline-none text-sm font-semibold text-[#052E2B]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-[#052E2B] mb-1.5">
                    {isRtl ? "ہوم ورک کا عنوان *" : "Assignment Title *"}
                  </label>
                  <input
                    type="text"
                    required
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder={
                      isRtl
                        ? "مثال: مشق 4.2 سوالات 1 تا 6"
                        : "e.g., Exercise 4.2 Questions 1–6"
                    }
                    className="w-full px-4 py-2.5 min-h-[48px] rounded-2xl bg-[#F6FAF8] border border-emerald-200 focus:border-[#059669] focus:outline-none text-sm text-[#052E2B]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#052E2B] mb-1.5">
                    {isRtl ? "اردو عنوان (اختیاری)" : "Urdu Title (Optional)"}
                  </label>
                  <input
                    type="text"
                    dir="rtl"
                    value={titleUr}
                    onChange={(e) => setTitleUr(e.target.value)}
                    placeholder="مثال: مشق ۴.۲ کے سوالات مکمل کریں"
                    className="w-full px-4 py-2.5 min-h-[48px] rounded-2xl bg-[#F6FAF8] border border-emerald-200 focus:border-[#059669] focus:outline-none text-sm text-[#052E2B] font-urdu"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#052E2B] mb-1.5">
                  {isRtl ? "ہدایات / تفصیل *" : "Instructions / Details *"}
                </label>
                <textarea
                  rows={3}
                  required
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder={
                    isRtl
                      ? "کاپی یا صفحہ نمبر کی واضح ہدایات لکھیں…"
                      : "Write clear page numbers or notebook instructions for students & parents…"
                  }
                  className="w-full px-4 py-3 rounded-2xl bg-[#F6FAF8] border border-emerald-200 focus:border-[#059669] focus:outline-none text-sm text-[#052E2B]"
                />
              </div>

              {/* Photo Attachment (Honest Coming-Soon State) + Notify Parents Toggle */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => setAttachmentNoticeOpen((prev) => !prev)}
                    className="px-4 py-2.5 min-h-[48px] rounded-full bg-[#F6FAF8] border border-emerald-200 text-xs font-bold text-[#5B6B66] inline-flex items-center gap-2 cursor-pointer"
                  >
                    <Camera className="w-4 h-4 text-[#059669]" />
                    <span>
                      {isRtl ? "تصویر منسلک کریں (جلد)" : "Photo Attachment (Coming soon)"}
                    </span>
                  </button>

                  <label className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[48px] rounded-full bg-[#ECFDF5] border border-emerald-200 text-xs font-bold text-[#052E2B] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={notifyParents}
                      onChange={(e) => setNotifyParents(e.target.checked)}
                      className="w-4 h-4 accent-[#059669]"
                    />
                    <Bell className="w-3.5 h-3.5 text-[#059669]" />
                    <span>{isRtl ? "والدین کو اطلاع دیں" : "Notify Parents"}</span>
                  </label>
                </div>

                <button
                  type="submit"
                  className="w-full sm:w-auto px-6 py-3 min-h-[48px] rounded-full bg-[#059669] hover:bg-[#047857] text-white text-sm font-extrabold inline-flex items-center justify-center gap-2 shadow-sm transition-colors cursor-pointer"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>{isRtl ? "ہوم ورک پوسٹ کریں" : "Publish Homework"}</span>
                </button>
              </div>

              {attachmentNoticeOpen && (
                <div className="p-3 rounded-2xl bg-amber-50 border border-amber-200 text-xs text-amber-950 flex items-center gap-2">
                  <Info className="w-4 h-4 text-amber-700 flex-shrink-0" />
                  <span>
                    {isRtl
                      ? "تصویر اپلوڈ فیچر جلد آرہا ہے — ابھی کوئی فائل منسلک یا اپلوڈ نہیں ہوگی۔"
                      : "Photo attachments are coming soon. No file is uploaded or attached yet."}
                  </span>
                </div>
              )}
            </form>
          </SectionCard>
        </Reveal>
      )}

      {/* Grouped Homework Lists */}
      {filteredHw.length === 0 ? (
        <EmptyState
          icon={<BookOpen className="w-6 h-6" />}
          title={isRtl ? "ابھی کوئی ہوم ورک موجود نہیں" : "No homework posted yet"}
          description={
            isRtl
              ? "اس کلاس کے لیے پہلا ہوم ورک شامل کرنے کے لیے نیچے بٹن دبائیں۔"
              : "Assign today's class homework so students and parents can see it immediately."
          }
          actionLabel={isRtl ? "ہوم ورک پوسٹ کریں" : "Post Homework"}
          onAction={() => setShowForm(true)}
        />
      ) : (
        <div className="space-y-5">
          {bucketMeta.map((bucket) => {
            const list = groupedBuckets[bucket.key];
            if (list.length === 0) return null;

            return (
              <div key={bucket.key} className="space-y-2.5">
                <div className="flex items-center justify-between px-1">
                  <h2 className="text-sm font-extrabold uppercase tracking-wider text-[#052E2B]">
                    {isRtl ? bucket.titleUr : bucket.titleEn} ({list.length})
                  </h2>
                </div>

                <div className="space-y-3">
                  {list.map((hw) => {
                    const cls = classMap.get(hw.class_id);
                    const totalStudents = studentCountByClass.get(hw.class_id) || 0;
                    const dueStr = (hw.due_date || hw.assigned_date || hw.created_at.slice(0, 10)).slice(
                      0,
                      10
                    );
                    const menuOpen = openMenuHwId === hw.id;

                    return (
                      <SectionCard key={hw.id} padding="p-4 sm:p-5">
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0 flex-1 space-y-1.5">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="px-2.5 py-0.5 rounded-full bg-[#ECFDF5] border border-emerald-200 text-[#059669] text-xs font-bold">
                                {hw.subject}
                              </span>
                              {cls && (
                                <span className="px-2.5 py-0.5 rounded-full bg-[#F6FAF8] border border-emerald-100 text-[#052E2B] text-xs font-semibold">
                                  {cls.name} ({cls.section})
                                </span>
                              )}
                              <span
                                className={`px-2.5 py-0.5 rounded-full border text-xs font-bold ${bucket.pillClass}`}
                              >
                                {isRtl ? bucket.pillUr : bucket.pillEn}
                              </span>
                            </div>

                            <h3 className="text-base font-extrabold text-[#052E2B] break-words">
                              {hw.title}
                            </h3>
                            <p className="text-sm text-[#5B6B66] leading-relaxed break-words">
                              {hw.description}
                            </p>

                            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 pt-1 text-xs text-[#5B6B66]">
                              <span className="inline-flex items-center gap-1">
                                <Calendar className="w-3.5 h-3.5 text-[#059669]" />
                                {isRtl ? "آخری تاریخ:" : "Due:"}{" "}
                                {formatDisplayDate(dueStr, isRtl)}
                              </span>
                              {totalStudents > 0 && (
                                <span className="inline-flex items-center gap-1 tabular-nums">
                                  <Users className="w-3.5 h-3.5 text-[#059669]" />
                                  {isRtl
                                    ? `${totalStudents} طلبہ کو تفویض`
                                    : `${totalStudents} students in class`}
                                </span>
                              )}
                            </div>
                          </div>

                          {/* Overflow Menu (⋯) — No always-visible red trash */}
                          <div className="relative flex-shrink-0">
                            <button
                              type="button"
                              aria-label={isRtl ? "مزید آپشنز" : "Homework actions"}
                              onClick={() =>
                                setOpenMenuHwId((prev) => (prev === hw.id ? null : hw.id))
                              }
                              className="w-11 h-11 rounded-full bg-[#F6FAF8] hover:bg-[#ECFDF5] border border-emerald-100 flex items-center justify-center text-[#052E2B] cursor-pointer"
                            >
                              <MoreHorizontal className="w-4 h-4" />
                            </button>

                            {menuOpen && (
                              <div className="absolute end-0 mt-1.5 w-48 rounded-2xl bg-white border border-emerald-100 shadow-lg p-1.5 z-20">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setOpenMenuHwId(null);
                                    setFormClassId(hw.class_id);
                                    setSubject(hw.subject);
                                    setTitle(hw.title);
                                    setDescription(hw.description);
                                    setShowForm(true);
                                  }}
                                  className="w-full flex items-center gap-2 px-3 py-2.5 min-h-[44px] rounded-xl text-xs font-semibold text-[#052E2B] hover:bg-[#ECFDF5] cursor-pointer"
                                >
                                  <Copy className="w-3.5 h-3.5 text-[#059669]" />
                                  <span>{isRtl ? "اسی جیسا نیا بنائیں" : "Duplicate to New"}</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setOpenMenuHwId(null);
                                    setDeleteNoticeHw(hw);
                                  }}
                                  className="w-full flex items-center gap-2 px-3 py-2.5 min-h-[44px] rounded-xl text-xs font-semibold text-amber-800 hover:bg-amber-50 cursor-pointer"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                  <span>{isRtl ? "حذف کریں (جلد)" : "Delete (Coming soon)"}</span>
                                </button>
                              </div>
                            )}
                          </div>
                        </div>
                      </SectionCard>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Honest Delete Coming-Soon Modal (Never fakes local-only deletion) */}
      <ModalShell
        open={Boolean(deleteNoticeHw)}
        onClose={() => setDeleteNoticeHw(null)}
        eyebrow={isRtl ? "جلد دستیاب" : "COMING SOON"}
        title={isRtl ? "ہوم ورک حذف کرنا ابھی دستیاب نہیں" : "Delete Homework Coming Soon"}
        maxWidth="max-w-md"
      >
        <div className="space-y-4">
          <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-xs text-amber-950 leading-relaxed">
            {isRtl
              ? `"${deleteNoticeHw?.title || ""}" حذف نہیں کیا گیا۔ اسکول سرور پر ہوم ورک حذف کرنے کا آپشن ابھی شامل کیا جا رہا ہے۔`
              : `Nothing was deleted. Removing posted homework ("${
                  deleteNoticeHw?.title || ""
                }") from school storage is not supported yet — you can post an updated correction instead.`}
          </div>
          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => setDeleteNoticeHw(null)}
              className="px-5 py-2.5 min-h-[48px] rounded-full bg-[#059669] text-white text-sm font-bold cursor-pointer"
            >
              {isRtl ? "سمجھ گیا" : "Got it"}
            </button>
          </div>
        </div>
      </ModalShell>
    </div>
  );
}
