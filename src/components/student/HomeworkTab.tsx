"use client";

import React, { useMemo, useState } from "react";
import {
  BookOpen,
  Check,
  Clock,
  Camera,
  Flame,
  Eye,
  MessageSquare,
  Info,
  Sparkles,
} from "lucide-react";
import { Homework, Student, TimetableSlot, User } from "@/lib/types";
import { PublicTeacherSummary } from "@/lib/studentData";
import { getTodayDateStr, getTomorrowDateStr } from "@/lib/store";
import { useLanguage } from "@/context/LanguageContext";
import { EmptyState, Eyebrow, Reveal, SectionCard, SlidingTabs } from "@/components/principal/ui";
import {
  ParentHomeworkBucket,
  classifyParentHomework,
  estimateHomeworkMinutes,
  formatPkDate,
  translateSubject,
} from "@/lib/studentData";

interface HomeworkTabProps {
  user: User;
  student: Student;
  homeworkList: Homework[];
  completedHwIds: string[];
  classTimetable: TimetableSlot[];
  staffList: PublicTeacherSummary[];
  classTeacherName: string;
  onToggleHomework: (hwId: string) => void;
  onOpenTeacherModal: (teacherId?: string, teacherName?: string) => void;
  onAskTeacherAboutHomework: (hw: Homework) => void;
}

const PARENT_SEEN_KEY_PREFIX = "attendlix_parent_hw_seen_";

export default function HomeworkTab({
  user,
  student,
  homeworkList,
  completedHwIds,
  classTimetable,
  staffList,
  classTeacherName,
  onToggleHomework,
  onOpenTeacherModal,
  onAskTeacherAboutHomework,
}: HomeworkTabProps) {
  const { isRtl } = useLanguage();
  const [filter, setFilter] = useState<"ALL" | "TODO" | "OVERDUE" | "DONE">("ALL");
  const [attachmentNoticeId, setAttachmentNoticeId] = useState<string | null>(null);
  const [seenIds, setSeenIds] = useState<string[]>(() => {
    if (typeof window === "undefined") return [];
    try {
      const raw = window.localStorage.getItem(`${PARENT_SEEN_KEY_PREFIX}${user.school_id}_${student.id}`);
      return raw ? (JSON.parse(raw) as string[]) : [];
    } catch {
      return [];
    }
  });

  const todayStr = getTodayDateStr();
  const tomorrowStr = getTomorrowDateStr();

  const toggleSeen = (hwId: string) => {
    const next = seenIds.includes(hwId)
      ? seenIds.filter((id) => id !== hwId)
      : [...seenIds, hwId];
    setSeenIds(next);
    if (typeof window !== "undefined") {
      try {
        window.localStorage.setItem(
          `${PARENT_SEEN_KEY_PREFIX}${user.school_id}_${student.id}`,
          JSON.stringify(next)
        );
      } catch {
        // Ignore
      }
    }
  };

  // Resolve teacher per homework item (from teacher_id -> staff or class timetable subject match)
  const resolveHwTeacher = (hw: Homework) => {
    if (hw.teacher_id) {
      const st = staffList.find((u) => u.id === hw.teacher_id);
      if (st) return { id: st.id, name: st.name };
    }
    const slot = classTimetable.find(
      (s) => s.subject.trim().toLowerCase() === hw.subject.trim().toLowerCase()
    );
    if (slot) return { id: slot.teacher_id, name: slot.teacher_name || classTeacherName };
    return { id: undefined, name: classTeacherName };
  };

  // Tonight's progress ring (Due today + tomorrow)
  const tonightItems = useMemo(
    () =>
      homeworkList.filter((hw) => {
        const due = (hw.due_date || hw.assigned_date || hw.created_at.slice(0, 10)).slice(0, 10);
        return due >= todayStr && due <= tomorrowStr;
      }),
    [homeworkList, todayStr, tomorrowStr]
  );

  const tonightDone = tonightItems.filter((h) => completedHwIds.includes(h.id)).length;
  const tonightTotal = tonightItems.length;
  const tonightPct = tonightTotal > 0 ? Math.round((tonightDone / tonightTotal) * 100) : 100;

  // Streak computed honestly from completed homework items across distinct assigned dates
  const streakDays = useMemo(() => {
    const doneDates = new Set(
      homeworkList
        .filter((h) => completedHwIds.includes(h.id))
        .map((h) => (h.assigned_date || h.created_at.slice(0, 10)).slice(0, 10))
    );
    return doneDates.size;
  }, [homeworkList, completedHwIds]);

  const bucketed = useMemo(() => {
    const map: Record<ParentHomeworkBucket, Homework[]> = {
      DUE_TODAY: [],
      TOMORROW: [],
      OVERDUE: [],
      DONE: [],
    };
    homeworkList.forEach((hw) => {
      const b = classifyParentHomework(hw, completedHwIds, todayStr, tomorrowStr);
      map[b].push(hw);
    });
    return map;
  }, [homeworkList, completedHwIds, todayStr, tomorrowStr]);

  const visibleGroups = useMemo(() => {
    const order: {
      key: ParentHomeworkBucket;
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
        pillEn: "Due today",
        pillUr: "آج آخری تاریخ",
      },
      {
        key: "TOMORROW",
        titleEn: "Due Tomorrow",
        titleUr: "کل جمع کرانا ہے",
        pillClass: "bg-[#ECFDF5] border-emerald-200 text-[#059669]",
        pillEn: "Due tomorrow",
        pillUr: "کل آخری تاریخ",
      },
      {
        key: "OVERDUE",
        titleEn: "Overdue",
        titleUr: "گزشتہ تاریخ",
        pillClass: "bg-rose-50 border-rose-200 text-rose-700",
        pillEn: "Overdue",
        pillUr: "تاخیر",
      },
      {
        key: "DONE",
        titleEn: "Completed",
        titleUr: "مکمل شدہ",
        pillClass: "bg-[#ECFDF5] border-emerald-200 text-[#059669]",
        pillEn: "Done ✓",
        pillUr: "مکمل ✓",
      },
    ];

    return order.filter((g) => {
      if (filter === "TODO") return g.key === "DUE_TODAY" || g.key === "TOMORROW";
      if (filter === "OVERDUE") return g.key === "OVERDUE";
      if (filter === "DONE") return g.key === "DONE";
      return true;
    });
  }, [filter]);

  const ringR = 20;
  const ringC = 2 * Math.PI * ringR;
  const ringDash = ringC * (1 - tonightPct / 100);

  return (
    <div className="space-y-4 sm:space-y-5">
      {/* Header + Progress Ring + Streak */}
      <Reveal index={0}>
        <SectionCard className="bg-gradient-to-br from-[#052E2B] to-[#064E3B] text-white border-emerald-800/40">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <p className="text-xs font-bold uppercase tracking-[0.08em] text-emerald-200">
                {isRtl ? "ہوم ورک ڈائری" : "HOMEWORK DIARY"}
              </p>
              <h1 className="text-xl sm:text-2xl font-extrabold text-white">
                {tonightTotal > 0
                  ? isRtl
                    ? `آج رات ${tonightTotal} میں سے ${tonightDone} کام مکمل`
                    : `${tonightDone} of ${tonightTotal} for tonight`
                  : isRtl
                  ? "آج رات کا ہوم ورک مکمل ہے"
                  : "All caught up for tonight"}
              </h1>
              <div className="flex flex-wrap items-center gap-2 pt-1">
                {streakDays > 0 && (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 border border-white/20 text-xs font-bold text-white tabular-nums">
                    <Flame className="w-3.5 h-3.5 text-amber-300" />
                    <span>
                      {isRtl ? `${streakDays} دن کا تسلسل` : `${streakDays} day${streakDays > 1 ? "s" : ""} streak`}
                    </span>
                  </span>
                )}
                {tonightTotal > 0 && tonightDone === tonightTotal && (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#10B981] text-[#052E2B] text-xs font-extrabold">
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>
                      {isRtl
                        ? "شاباش! آج رات کا تمام کام مکمل ✓"
                        : "Shabash! All tonight's work done ✓"}
                    </span>
                  </span>
                )}
              </div>
            </div>

            {tonightTotal > 0 && (
              <div className="relative w-14 h-14 flex items-center justify-center flex-shrink-0">
                <svg className="w-14 h-14 -rotate-90" viewBox="0 0 48 48">
                  <circle cx="24" cy="24" r={ringR} fill="none" stroke="rgba(255,255,255,0.2)" strokeWidth="4.5" />
                  <circle
                    cx="24"
                    cy="24"
                    r={ringR}
                    fill="none"
                    stroke="#10B981"
                    strokeWidth="4.5"
                    strokeLinecap="round"
                    strokeDasharray={ringC}
                    strokeDashoffset={ringDash}
                  />
                </svg>
                <span className="absolute text-xs font-extrabold text-white tabular-nums">
                  {tonightPct}%
                </span>
              </div>
            )}
          </div>
        </SectionCard>
      </Reveal>

      {/* Single Filter Row */}
      <Reveal index={1}>
        <div className="overflow-x-auto scrollbar-none pb-1">
          <SlidingTabs
            layoutId="studentHomeworkFilterTabs"
            value={filter}
            onChange={setFilter}
            options={[
              { value: "ALL", label: isRtl ? "تمام" : "All", count: homeworkList.length },
              {
                value: "TODO",
                label: isRtl ? "آج / کل" : "Tonight",
                count: bucketed.DUE_TODAY.length + bucketed.TOMORROW.length,
              },
              {
                value: "OVERDUE",
                label: isRtl ? "تاخیر" : "Overdue",
                count: bucketed.OVERDUE.length,
              },
              {
                value: "DONE",
                label: isRtl ? "مکمل" : "Done",
                count: bucketed.DONE.length,
              },
            ]}
          />
        </div>
      </Reveal>

      {/* Homework Cards */}
      {homeworkList.length === 0 ? (
        <EmptyState
          icon={<BookOpen className="w-6 h-6" />}
          title={isRtl ? "ابھی کوئی ہوم ورک نہیں دیا گیا" : "No homework posted yet"}
          description={
            isRtl
              ? "جب استاد کلاس کا نیا کام پوسٹ کریں گے تو یہاں نظر آئے گا۔"
              : "New daily assignments will appear here once posted by class teachers."
          }
        />
      ) : visibleGroups.every((g) => bucketed[g.key].length === 0) ? (
        <EmptyState
          icon={<BookOpen className="w-6 h-6" />}
          title={isRtl ? "اس فلٹر میں کوئی کام نہیں" : "Nothing in this view"}
          description={
            isRtl
              ? "دیگر ہوم ورک دیکھنے کے لیے اوپر 'تمام' منتخب کریں۔"
              : "Switch back to All to see other assignments."
          }
          actionLabel={isRtl ? "تمام دکھائیں" : "Show All"}
          onAction={() => setFilter("ALL")}
        />
      ) : (
        <div className="space-y-5">
          {visibleGroups.map((group) => {
            const items = bucketed[group.key];
            if (items.length === 0) return null;

            return (
              <div key={group.key} className="space-y-2.5">
                <Eyebrow className="px-1">
                  {isRtl ? group.titleUr : group.titleEn} ({items.length})
                </Eyebrow>

                <div className="space-y-3">
                  {items.map((hw) => {
                    const done = completedHwIds.includes(hw.id);
                    const isSeen = seenIds.includes(hw.id);
                    const mins = estimateHomeworkMinutes(hw);
                    const teacher = resolveHwTeacher(hw);
                    const dueStr = (hw.due_date || hw.assigned_date || hw.created_at.slice(0, 10)).slice(
                      0,
                      10
                    );

                    return (
                      <SectionCard key={hw.id} padding="p-4 sm:p-5">
                        <div className="flex items-start gap-3">
                          {/* Big Satisfying Tick Button (>=48px) */}
                          <button
                            type="button"
                            onClick={() => onToggleHomework(hw.id)}
                            aria-label={
                              done
                                ? isRtl
                                  ? "مکمل شدہ نشان ہٹائیں"
                                  : "Mark incomplete"
                                : isRtl
                                ? "مکمل نشان زد کریں"
                                : "Mark done"
                            }
                            className={`w-12 h-12 rounded-2xl border-2 flex items-center justify-center flex-shrink-0 transition-colors cursor-pointer ${
                              done
                                ? "bg-[#059669] border-[#059669] text-white shadow-sm"
                                : "bg-[#F6FAF8] border-emerald-200 hover:border-[#059669] text-transparent"
                            }`}
                          >
                            <Check className="w-5 h-5" />
                          </button>

                          <div className="flex-1 min-w-0 space-y-2">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="px-2.5 py-0.5 rounded-full bg-[#ECFDF5] border border-emerald-200 text-[#059669] text-xs font-bold">
                                {translateSubject(hw.subject, isRtl)}
                              </span>
                              <span
                                className={`px-2.5 py-0.5 rounded-full border text-xs font-bold ${group.pillClass}`}
                              >
                                {isRtl ? group.pillUr : group.pillEn}
                              </span>
                              <span className="px-2.5 py-0.5 rounded-full bg-[#F6FAF8] border border-emerald-100 text-[#5B6B66] text-xs font-semibold inline-flex items-center gap-1 tabular-nums">
                                <Clock className="w-3 h-3 text-[#059669]" />
                                {isRtl ? `~${mins} منٹ` : `~${mins} min`}
                              </span>
                            </div>

                            <h3
                              className={`text-base font-extrabold break-words ${
                                done ? "line-through text-[#5B6B66]" : "text-[#052E2B]"
                              }`}
                            >
                              {hw.title}
                            </h3>

                            <p className="text-sm text-[#5B6B66] leading-relaxed break-words">
                              {hw.description}
                            </p>

                            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#5B6B66]">
                              <span>
                                {isRtl ? "آخری تاریخ:" : "Due:"} {formatPkDate(dueStr, isRtl)}
                              </span>
                              <span>•</span>
                              <button
                                type="button"
                                onClick={() => onOpenTeacherModal(teacher.id, teacher.name)}
                                className="font-bold text-[#059669] hover:underline cursor-pointer"
                              >
                                {teacher.name}
                              </button>
                            </div>

                            {/* Parent Seen + Attachment (Coming Soon) + Ask Teacher */}
                            <div className="flex flex-wrap items-center gap-2 pt-1">
                              <button
                                type="button"
                                onClick={() => toggleSeen(hw.id)}
                                className={`px-3.5 py-2 min-h-[44px] rounded-full border text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                                  isSeen
                                    ? "bg-[#ECFDF5] border-emerald-300 text-[#059669]"
                                    : "bg-white border-emerald-100 text-[#5B6B66] hover:bg-[#F6FAF8]"
                                }`}
                              >
                                <Eye className="w-3.5 h-3.5" />
                                <span>
                                  {isSeen
                                    ? isRtl
                                      ? "والدین نے دیکھ لیا ✓"
                                      : "Parent seen ✓"
                                    : isRtl
                                    ? "دیکھا گیا نشان لگائیں"
                                    : "Mark seen"}
                                </span>
                              </button>

                              <button
                                type="button"
                                onClick={() =>
                                  setAttachmentNoticeId((prev) => (prev === hw.id ? null : hw.id))
                                }
                                className="px-3.5 py-2 min-h-[44px] rounded-full bg-white border border-emerald-100 hover:bg-[#F6FAF8] text-xs font-semibold text-[#5B6B66] inline-flex items-center gap-1.5 cursor-pointer"
                              >
                                <Camera className="w-3.5 h-3.5 text-[#059669]" />
                                <span>{isRtl ? "تصویر (جلد)" : "Photo (Coming soon)"}</span>
                              </button>

                              <button
                                type="button"
                                onClick={() => onAskTeacherAboutHomework(hw)}
                                className="px-3.5 py-2 min-h-[44px] rounded-full bg-[#F6FAF8] hover:bg-[#ECFDF5] border border-emerald-200 text-xs font-bold text-[#052E2B] inline-flex items-center gap-1.5 cursor-pointer"
                              >
                                <MessageSquare className="w-3.5 h-3.5 text-[#059669]" />
                                <span>{isRtl ? "استاد سے پوچھیں" : "Ask teacher"}</span>
                              </button>
                            </div>

                            {attachmentNoticeId === hw.id && (
                              <div className="p-2.5 rounded-2xl bg-amber-50 border border-amber-200 text-xs text-amber-950 flex items-center gap-2">
                                <Info className="w-4 h-4 text-amber-700 flex-shrink-0" />
                                <span>
                                  {isRtl
                                    ? "ہوم ورک تصاویر کا فیچر جلد دستیاب ہوگا — ابھی صرف تحریری ہدایات شامل ہیں۔"
                                    : "Homework photo attachments are coming soon."}
                                </span>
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
    </div>
  );
}
