"use client";

import React from "react";
import { BookOpen, MessageSquare, UserCheck } from "lucide-react";
import { useLanguage } from "@/context/LanguageContext";
import { ModalShell, getInitials } from "@/components/principal/ui";
import { translateSubject } from "@/lib/studentData";

export interface ParentTeacherModalProps {
  open: boolean;
  onClose: () => void;
  teacherName: string;
  subjectsTaught: string[];
  isClassTeacher: boolean;
  classLabel: string;
  onMessageTeacher: () => void;
}

/**
 * Privacy-safe Teacher Profile Modal for Parents.
 * Displays ONLY teacher name, subjects taught to this child's class,
 * class-teacher role, and an in-app Message CTA.
 * Personal mobile, WhatsApp, email, staff ID, teacher attendance,
 * and cross-school timetables are intentionally excluded.
 */
export default function ParentTeacherModal({
  open,
  onClose,
  teacherName,
  subjectsTaught,
  isClassTeacher,
  classLabel,
  onMessageTeacher,
}: ParentTeacherModalProps) {
  const { isRtl } = useLanguage();

  return (
    <ModalShell
      open={open}
      onClose={onClose}
      eyebrow={isRtl ? "استاد کا تعارف" : "CLASS FACULTY"}
      title={teacherName}
      maxWidth="max-w-md"
    >
      <div className="space-y-5">
        <div className="flex items-center gap-4 p-4 rounded-2xl bg-[#F6FAF8] border border-emerald-100">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[#059669] to-[#052E2B] text-white font-extrabold text-lg flex items-center justify-center flex-shrink-0 shadow-sm">
            {getInitials(teacherName)}
          </div>
          <div className="min-w-0 space-y-1">
            <h3 className="text-base font-extrabold text-[#052E2B] truncate">
              {teacherName}
            </h3>
            <div className="flex flex-wrap items-center gap-1.5">
              {isClassTeacher ? (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#ECFDF5] border border-emerald-200 text-[#059669] text-xs font-bold">
                  <UserCheck className="w-3.5 h-3.5" />
                  <span>
                    {isRtl
                      ? `کلاس ٹیچر • ${classLabel}`
                      : `Class Teacher • ${classLabel}`}
                  </span>
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-white border border-emerald-200 text-[#5B6B66] text-xs font-semibold">
                  <span>
                    {isRtl ? `مضمون استاد • ${classLabel}` : `Subject Teacher • ${classLabel}`}
                  </span>
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="space-y-2">
          <p className="text-xs font-bold uppercase tracking-wider text-[#059669]">
            {isRtl ? "پڑھائے جانے والے مضامین" : "SUBJECTS IN THIS CLASS"}
          </p>
          {subjectsTaught.length > 0 ? (
            <div className="flex flex-wrap gap-2">
              {subjectsTaught.map((subj) => (
                <span
                  key={subj}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#ECFDF5] border border-emerald-200 text-[#052E2B] text-xs font-bold"
                >
                  <BookOpen className="w-3.5 h-3.5 text-[#059669]" />
                  <span>{translateSubject(subj, isRtl)}</span>
                </span>
              ))}
            </div>
          ) : (
            <p className="text-sm text-[#5B6B66]">
              {isRtl ? "ہوم روم اور کلاس سرپرستی" : "Homeroom supervision & class instruction"}
            </p>
          )}
        </div>

        <p className="text-xs text-[#5B6B66] leading-relaxed">
          {isRtl
            ? "والدین اسکول کے اوقات کار میں ان ایپ پیغامات کے ذریعے رابطہ کر سکتے ہیں۔"
            : "Reach out anytime via in-app Messages; teachers respond during school hours."}
        </p>

        <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2.5 min-h-[48px] rounded-full border border-emerald-200 bg-white hover:bg-[#ECFDF5] text-sm font-bold text-[#052E2B] cursor-pointer"
          >
            {isRtl ? "بند کریں" : "Close"}
          </button>
          <button
            type="button"
            onClick={() => {
              onClose();
              onMessageTeacher();
            }}
            className="px-5 py-2.5 min-h-[48px] rounded-full bg-[#059669] hover:bg-[#047857] text-white text-sm font-bold inline-flex items-center gap-2 cursor-pointer"
          >
            <MessageSquare className="w-4 h-4" />
            <span>
              {isRtl ? `${teacherName} کو پیغام بھیجیں` : `Message ${teacherName}`}
            </span>
          </button>
        </div>
      </div>
    </ModalShell>
  );
}
