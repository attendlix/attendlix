"use client";

import React, { useMemo, useState } from "react";
import {
  Award,
  TrendingUp,
  TrendingDown,
  Printer,
  BookOpen,
  Users,
  BarChart3,
} from "lucide-react";
import { ExamMark, Student } from "@/lib/types";
import { getExamMarks } from "@/lib/store";
import { useLanguage } from "@/context/LanguageContext";
import {
  CountUp,
  EmptyState,
  Eyebrow,
  Reveal,
  SectionCard,
  SlidingTabs,
} from "@/components/principal/ui";
import {
  computeLetterGrade,
  groupExamsByAssessment,
  translateSubject,
} from "@/lib/studentData";

interface ResultsTabProps {
  schoolId: string;
  student: Student;
  classLabel: string;
  examMarksList: ExamMark[];
  onOpenHomeworkTab: () => void;
}

export default function ResultsTab({
  schoolId,
  student,
  classLabel,
  examMarksList,
  onOpenHomeworkTab,
}: ResultsTabProps) {
  const { isRtl } = useLanguage();

  // Never aggregate totals across different exam types
  const examGroups = useMemo(
    () => groupExamsByAssessment(examMarksList),
    [examMarksList]
  );

  const [selectedExamName, setSelectedExamName] = useState<string>("");
  const [showChart, setShowChart] = useState(true);

  const activeGroup = useMemo(() => {
    if (examGroups.length === 0) return null;
    return (
      examGroups.find((g) => g.examName === selectedExamName) || examGroups[0]
    );
  }, [examGroups, selectedExamName]);

  // Previous exam lookup for subject-level trend comparison
  const previousExamMap = useMemo(() => {
    const map = new Map<string, number>();
    if (!activeGroup) return map;
    const activeIdx = examGroups.findIndex((g) => g.examName === activeGroup.examName);
    const earlierGroups = examGroups.slice(activeIdx + 1);
    earlierGroups.forEach((grp) => {
      grp.subjects.forEach((m) => {
        const key = m.subject.trim().toLowerCase();
        if (!map.has(key) && m.total_marks > 0) {
          map.set(key, Math.round((m.obtained_marks / m.total_marks) * 100));
        }
      });
    });
    return map;
  }, [examGroups, activeGroup]);

  // Compute class average & rank ONLY where real class peers exist for an assessment
  const peerComparison = useMemo(() => {
    if (!activeGroup) return null;
    const subjectPeers = new Map<string, { classAvgPct: number; rank: number; totalPeers: number }>();

    activeGroup.subjects.forEach((m) => {
      const peers = getExamMarks(schoolId, student.class_id, activeGroup.examName, m.subject);
      if (peers.length >= 2) {
        const pcts = peers
          .map((p) => ({
            studentId: p.student_id,
            pct: p.total_marks > 0 ? Math.round((p.obtained_marks / p.total_marks) * 100) : 0,
          }))
          .sort((a, b) => b.pct - a.pct);

        const avg = Math.round(pcts.reduce((s, p) => s + p.pct, 0) / pcts.length);
        const rankIdx = pcts.findIndex((p) => p.studentId === student.id);
        subjectPeers.set(m.subject, {
          classAvgPct: avg,
          rank: rankIdx >= 0 ? rankIdx + 1 : 0,
          totalPeers: pcts.length,
        });
      }
    });

    return subjectPeers.size > 0 ? subjectPeers : null;
  }, [activeGroup, schoolId, student.class_id, student.id]);

  return (
    <div className="space-y-4 sm:space-y-5">
      {/* Header + Print Report Card */}
      <Reveal index={0}>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <Eyebrow className="mb-1">
              {student.name} • {classLabel} • #{student.roll_no}
            </Eyebrow>
            <h1 className="text-2xl font-extrabold text-[#052E2B]">
              {isRtl ? "امتحانی نتائج و رپورٹ کارڈ" : "Exam Results"}
            </h1>
          </div>

          {activeGroup && (
            <button
              type="button"
              onClick={() => window.print()}
              className="w-full sm:w-auto px-5 py-2.5 min-h-[48px] rounded-full bg-white hover:bg-[#ECFDF5] border border-emerald-200 text-xs font-bold text-[#052E2B] inline-flex items-center justify-center gap-2 cursor-pointer print:hidden"
            >
              <Printer className="w-4 h-4 text-[#059669]" />
              <span>{isRtl ? "رپورٹ کارڈ پرنٹ / پی ڈی ایف" : "Print / Save Report Card"}</span>
            </button>
          )}
        </div>
      </Reveal>

      {examGroups.length === 0 ? (
        <EmptyState
          icon={<Award className="w-6 h-6" />}
          title={isRtl ? "ابھی کوئی امتحانی نتیجہ موجود نہیں" : "No exam results posted yet"}
          description={
            isRtl
              ? "جب اساتذہ امتحانی نمبرات درج کریں گے تو یہاں ہر امتحان کا الگ رپورٹ کارڈ نظر آئے گا۔"
              : "Per-exam report cards will appear here once teachers record assessment marks."
          }
        />
      ) : (
        <>
          {/* Exam Switcher (Strictly separate exams, never merged totals) */}
          <Reveal index={1}>
            <div className="overflow-x-auto scrollbar-none pb-1 print:hidden">
              <SlidingTabs
                layoutId="studentResultsExamTabs"
                value={activeGroup?.examName || ""}
                onChange={setSelectedExamName}
                options={examGroups.map((g) => ({
                  value: g.examName,
                  label: g.examName,
                  count: g.subjects.length,
                }))}
              />
            </div>
          </Reveal>

          {activeGroup && (
            <>
              {/* Report Card Summary Banner */}
              <Reveal index={2}>
                <SectionCard className="bg-gradient-to-br from-[#052E2B] to-[#064E3B] text-white border-emerald-800/40">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="space-y-1">
                      <p className="text-xs font-bold uppercase tracking-[0.08em] text-emerald-200">
                        {activeGroup.examName}
                      </p>
                      <div className="flex flex-wrap items-baseline gap-3">
                        <span className="text-3xl sm:text-4xl font-extrabold text-white">
                          <CountUp value={activeGroup.pct} decimals={1} suffix="%" />
                        </span>
                        <span className="px-3 py-1 rounded-full bg-[#10B981] text-[#052E2B] text-xs font-extrabold">
                          {isRtl ? `گریڈ ${activeGroup.grade}` : `Grade ${activeGroup.grade}`}
                        </span>
                      </div>
                      <p className="text-sm text-emerald-100/90 tabular-nums">
                        {isRtl
                          ? `کل نمبرات: ${activeGroup.totalObtained} / ${activeGroup.totalPossible} • ${activeGroup.subjects.length} مضامین`
                          : `Total Score: ${activeGroup.totalObtained} / ${activeGroup.totalPossible} across ${activeGroup.subjects.length} subject(s)`}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => setShowChart((p) => !p)}
                      className="self-start sm:self-auto px-4 py-2 min-h-[44px] rounded-full bg-white/15 hover:bg-white/25 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer print:hidden"
                    >
                      <BarChart3 className="w-4 h-4" />
                      <span>
                        {showChart
                          ? isRtl
                            ? "گراف چھپائیں"
                            : "Hide Chart"
                          : isRtl
                          ? "گراف دیکھیں"
                          : "Show Chart"}
                      </span>
                    </button>
                  </div>
                </SectionCard>
              </Reveal>

              {/* Subject Bar Chart (Moved into Results Tab, Lazy-Shown) */}
              {showChart && activeGroup.subjects.length > 0 && (
                <Reveal index={3}>
                  <SectionCard>
                    <Eyebrow className="mb-3">
                      {isRtl ? "مضمون وار کارکردگی" : "SUBJECT PERFORMANCE"}
                    </Eyebrow>
                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
                      {activeGroup.subjects.map((m) => {
                        const pct =
                          m.total_marks > 0
                            ? Math.round((m.obtained_marks / m.total_marks) * 100)
                            : 0;
                        return (
                          <div
                            key={m.id}
                            className="p-3 rounded-2xl bg-[#F6FAF8] border border-emerald-100 space-y-2"
                          >
                            <div className="flex items-center justify-between gap-1 text-xs font-bold text-[#052E2B]">
                              <span className="truncate">{translateSubject(m.subject, isRtl)}</span>
                              <span className="tabular-nums text-[#059669]">{pct}%</span>
                            </div>
                            <div className="w-full h-2.5 rounded-full bg-white overflow-hidden">
                              <div
                                className={`h-full rounded-full ${
                                  pct >= 75
                                    ? "bg-[#059669]"
                                    : pct >= 50
                                    ? "bg-amber-400"
                                    : "bg-rose-500"
                                }`}
                                style={{ width: `${pct}%` }}
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </SectionCard>
                </Reveal>
              )}

              {/* All Subjects in This Exam (No Pagination Hiding Subjects) */}
              <div className="space-y-3">
                {activeGroup.subjects.map((m) => {
                  const pct =
                    m.total_marks > 0
                      ? Math.round((m.obtained_marks / m.total_marks) * 100)
                      : 0;
                  const grade = computeLetterGrade(pct);
                  const prevPct = previousExamMap.get(m.subject.trim().toLowerCase());
                  const diff = prevPct !== undefined ? pct - prevPct : null;
                  const peer = peerComparison?.get(m.subject);
                  const isWeak = pct < 65;

                  return (
                    <SectionCard key={m.id} padding="p-4 sm:p-5">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div className="min-w-0 flex-1 space-y-1.5">
                          <div className="flex flex-wrap items-center gap-2">
                            <h2 className="text-base font-extrabold text-[#052E2B]">
                              {translateSubject(m.subject, isRtl)}
                            </h2>
                            <span
                              className={`px-2.5 py-0.5 rounded-full border text-xs font-bold ${
                                pct >= 75
                                  ? "bg-[#ECFDF5] border-emerald-200 text-[#059669]"
                                  : pct >= 50
                                  ? "bg-amber-50 border-amber-200 text-amber-900"
                                  : "bg-rose-50 border-rose-200 text-rose-700"
                              }`}
                            >
                              {pct}% • {grade}
                            </span>

                            {diff !== null && diff !== 0 && (
                              <span
                                className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold tabular-nums ${
                                  diff > 0
                                    ? "bg-[#ECFDF5] text-[#059669]"
                                    : "bg-amber-50 text-amber-800"
                                }`}
                              >
                                {diff > 0 ? (
                                  <TrendingUp className="w-3.5 h-3.5" />
                                ) : (
                                  <TrendingDown className="w-3.5 h-3.5" />
                                )}
                                <span>
                                  {prevPct}% → {pct}%
                                </span>
                              </span>
                            )}
                          </div>

                          {peer && (
                            <p className="text-xs text-[#5B6B66] flex items-center gap-2 tabular-nums">
                              <Users className="w-3.5 h-3.5 text-[#059669]" />
                              <span>
                                {isRtl
                                  ? `کلاس اوسط: ${peer.classAvgPct}% • کلاس پوزیشن: #${peer.rank}/${peer.totalPeers}`
                                  : `Class Avg: ${peer.classAvgPct}% • Position: #${peer.rank} of ${peer.totalPeers}`}
                              </span>
                            </p>
                          )}

                          {m.remarks && (
                            <p className="text-xs text-[#5B6B66] leading-relaxed">
                              {m.remarks}
                            </p>
                          )}

                          {isWeak && (
                            <div className="pt-1 flex flex-wrap items-center gap-2">
                              <span className="text-xs font-semibold text-amber-800">
                                {isRtl
                                  ? "مزید مشق سے یہ مضمون بہتر ہو سکتا ہے:"
                                  : "Extra practice will help strengthen this subject:"}
                              </span>
                              <button
                                type="button"
                                onClick={onOpenHomeworkTab}
                                className="px-3 py-1.5 min-h-[38px] rounded-full bg-amber-50 hover:bg-amber-100 border border-amber-200 text-xs font-bold text-amber-950 inline-flex items-center gap-1 cursor-pointer"
                              >
                                <BookOpen className="w-3.5 h-3.5" />
                                <span>{isRtl ? "ہوم ورک دیکھیں" : "Practice Homework"}</span>
                              </button>
                            </div>
                          )}
                        </div>

                        <div className="sm:text-end flex-shrink-0">
                          <p className="text-xl font-extrabold text-[#052E2B] tabular-nums" dir="ltr">
                            {m.obtained_marks} / {m.total_marks}
                          </p>
                          <div className="w-32 h-2 rounded-full bg-[#F6FAF8] border border-emerald-100 overflow-hidden mt-1.5 sm:ms-auto">
                            <div
                              className={`h-full rounded-full ${
                                pct >= 75
                                  ? "bg-[#059669]"
                                  : pct >= 50
                                  ? "bg-amber-400"
                                  : "bg-rose-500"
                              }`}
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>
                      </div>
                    </SectionCard>
                  );
                })}
              </div>
            </>
          )}
        </>
      )}
    </div>
  );
}
