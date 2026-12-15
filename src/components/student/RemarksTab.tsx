"use client";

import React, { useMemo } from "react";
import {
  FileText,
  Star,
  AlertCircle,
  MessageSquare,
  Check,
  CheckCheck,
} from "lucide-react";
import { Student, StudentReport, User } from "@/lib/types";
import { markAllItemsAsRead, markItemAsRead } from "@/lib/store";
import { useLanguage } from "@/context/LanguageContext";
import { EmptyState, Eyebrow, Reveal, SectionCard } from "@/components/principal/ui";
import { formatPkDate } from "@/lib/studentData";

interface RemarksTabProps {
  user: User;
  student: Student;
  studentReports: StudentReport[];
  readRemarkIds: string[];
  classTeacherName: string;
  onReadStateChanged: (nextReadIds: string[]) => void;
  onOpenTeacherModal: (teacherId?: string, teacherName?: string) => void;
  onReplyToRemark: (rep: StudentReport) => void;
  onShowToast: (message: string) => void;
}

export default function RemarksTab({
  user,
  student,
  studentReports,
  readRemarkIds,
  classTeacherName,
  onReadStateChanged,
  onOpenTeacherModal,
  onReplyToRemark,
  onShowToast,
}: RemarksTabProps) {
  const { isRtl } = useLanguage();
  const readerId = student.id || user.id;
  const readSet = useMemo(() => new Set(readRemarkIds), [readRemarkIds]);
  const unreadIds = useMemo(
    () => studentReports.filter((r) => !readSet.has(r.id)).map((r) => r.id),
    [studentReports, readSet]
  );

  // Group remarks cleanly by teacher
  const groupedByTeacher = useMemo(() => {
    const groups = new Map<
      string,
      { teacherId?: string; teacherName: string; items: StudentReport[] }
    >();

    [...studentReports]
      .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
      .forEach((rep) => {
        const name = (rep.teacher_name || classTeacherName).trim();
        const key = rep.teacher_id || name.toLowerCase();
        const existing = groups.get(key) || {
          teacherId: rep.teacher_id,
          teacherName: name,
          items: [],
        };
        existing.items.push(rep);
        groups.set(key, existing);
      });

    return Array.from(groups.values());
  }, [studentReports, classTeacherName]);

  const handleMarkRead = (id: string) => {
    if (readSet.has(id)) return;
    const next = markItemAsRead(user.school_id, readerId, "REMARK", id);
    onReadStateChanged(next);
  };

  const handleMarkAllRead = () => {
    if (unreadIds.length === 0) return;
    const next = markAllItemsAsRead(user.school_id, readerId, "REMARK", unreadIds);
    onReadStateChanged(next);
    onShowToast(isRtl ? "تمام آراء پڑھی گئیں ✓" : "All remarks marked read ✓");
  };

  const ratingLabel = (rating: StudentReport["rating"]) => {
    if (rating === "EXCELLENT") return isRtl ? "شاندار تعریف" : "Praise • Excellent";
    if (rating === "GOOD") return isRtl ? "مثبت کارکردگی" : "Praise • Good";
    return isRtl ? "توجہ درکار" : "Needs Attention";
  };

  const categoryLabel = (cat: StudentReport["category"]) => {
    if (cat === "ACADEMIC") return isRtl ? "تعلیمی کارکردگی" : "Academic";
    if (cat === "PARTICIPATION") return isRtl ? "کلاس میں شرکت" : "Participation";
    if (cat === "BEHAVIOUR") return isRtl ? "رویہ و نظم و ضبط" : "Conduct";
    return isRtl ? "عمومی نوٹ" : "General";
  };

  return (
    <div className="space-y-4 sm:space-y-5">
      {/* Header */}
      <Reveal index={0}>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <Eyebrow className="mb-1">
              {isRtl ? "اساتذہ کے مشاہدات" : "CLASSROOM OBSERVATIONS"}
            </Eyebrow>
            <h1 className="text-2xl font-extrabold text-[#052E2B]">
              {isRtl ? "اساتذہ کی آراء" : "Teacher Remarks"}
            </h1>
          </div>

          {unreadIds.length > 0 && (
            <button
              type="button"
              onClick={handleMarkAllRead}
              className="self-start sm:self-auto px-4 py-2 min-h-[44px] rounded-full bg-[#ECFDF5] hover:bg-emerald-100 border border-emerald-200 text-xs font-bold text-[#059669] inline-flex items-center gap-1.5 cursor-pointer"
            >
              <CheckCheck className="w-4 h-4" />
              <span>
                {isRtl
                  ? `سب پڑھ لی گئیں (${unreadIds.length})`
                  : `Mark all read (${unreadIds.length})`}
              </span>
            </button>
          )}
        </div>
      </Reveal>

      {groupedByTeacher.length === 0 ? (
        <EmptyState
          icon={<FileText className="w-6 h-6" />}
          title={isRtl ? "ابھی کوئی مشاہدہ درج نہیں" : "No teacher remarks yet"}
          description={
            isRtl
              ? "جب اساتذہ طالب علم کی تعلیمی یا کلاس کارکردگی پر رائے لکھیں گے تو یہاں نظر آئے گی۔"
              : "Praise and classroom progress notes from teachers will appear here."
          }
        />
      ) : (
        <div className="space-y-5">
          {groupedByTeacher.map((group, gIdx) => (
            <Reveal key={group.teacherName} index={gIdx + 1}>
              <div className="space-y-2.5">
                <div className="flex items-center justify-between px-1">
                  <button
                    type="button"
                    onClick={() => onOpenTeacherModal(group.teacherId, group.teacherName)}
                    className="text-sm font-extrabold text-[#059669] hover:underline cursor-pointer"
                  >
                    {group.teacherName}
                  </button>
                  <span className="text-xs text-[#5B6B66] tabular-nums">
                    {group.items.length} {isRtl ? "نوٹس" : group.items.length === 1 ? "note" : "notes"}
                  </span>
                </div>

                <div className="space-y-3">
                  {group.items.map((rep) => {
                    const isPraise = rep.rating === "EXCELLENT" || rep.rating === "GOOD";
                    const isUnread = !readSet.has(rep.id);

                    return (
                      <SectionCard
                        key={rep.id}
                        padding="p-4 sm:p-5"
                        className={
                          isPraise
                            ? "bg-[#ECFDF5]/60 border-emerald-200"
                            : "bg-amber-50/60 border-amber-200"
                        }
                      >
                        <div className="space-y-2.5">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex flex-wrap items-center gap-2">
                              {isUnread && (
                                <span
                                  className="w-2.5 h-2.5 rounded-full bg-[#059669]"
                                  title={isRtl ? "نیا" : "Unread"}
                                />
                              )}
                              <span
                                className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full border text-xs font-bold ${
                                  isPraise
                                    ? "bg-white border-emerald-200 text-[#059669]"
                                    : "bg-amber-100 border-amber-300 text-amber-950"
                                }`}
                              >
                                {isPraise ? (
                                  <Star className="w-3.5 h-3.5" />
                                ) : (
                                  <AlertCircle className="w-3.5 h-3.5" />
                                )}
                                <span>{ratingLabel(rep.rating)}</span>
                              </span>
                              <span className="px-2.5 py-0.5 rounded-full bg-white/80 border border-emerald-100 text-[#5B6B66] text-xs font-semibold">
                                {categoryLabel(rep.category)}
                              </span>
                            </div>

                            <span className="text-xs text-[#5B6B66]">
                              {formatPkDate(rep.created_at, isRtl)}
                            </span>
                          </div>

                          <p className="text-sm text-[#052E2B] leading-relaxed">
                            {rep.remarks}
                          </p>

                          <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
                            {isUnread && (
                              <button
                                type="button"
                                onClick={() => handleMarkRead(rep.id)}
                                className="px-3.5 py-2 min-h-[44px] rounded-full bg-white hover:bg-[#ECFDF5] border border-emerald-200 text-xs font-bold text-[#059669] inline-flex items-center gap-1.5 cursor-pointer"
                              >
                                <Check className="w-3.5 h-3.5" />
                                <span>{isRtl ? "پڑھ لیا" : "Acknowledge"}</span>
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => {
                                handleMarkRead(rep.id);
                                onReplyToRemark(rep);
                              }}
                              className="px-4 py-2 min-h-[44px] rounded-full bg-[#059669] hover:bg-[#047857] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                            >
                              <MessageSquare className="w-3.5 h-3.5" />
                              <span>{isRtl ? "جواب بھیجیں" : "Reply to Teacher"}</span>
                            </button>
                          </div>
                        </div>
                      </SectionCard>
                    );
                  })}
                </div>
              </div>
            </Reveal>
          ))}
        </div>
      )}
    </div>
  );
}
