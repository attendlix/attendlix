"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  MessageSquare,
  Send,
  Mic,
  Paperclip,
  Clock,
  Info,
  X,
} from "lucide-react";
import { ChatMessage, Student, User } from "@/lib/types";
import {
  isQuietHoursActive,
  sendTeacherMessage,
} from "@/lib/store";
import { useLanguage } from "@/context/LanguageContext";
import { useNotifications } from "@/context/NotificationContext";
import { Eyebrow, Reveal, SectionCard, getInitials } from "@/components/principal/ui";
import {
  formatPkDate,
  getParentChatMessages,
  translateSubject,
} from "@/lib/studentData";

interface MessagesTabProps {
  user: User;
  student: Student;
  classTeacherName: string;
  classTeacherSubjects: string[];
  prefillMessage?: { text: string; contextLabel?: string } | null;
  onConsumePrefill?: () => void;
  onOpenTeacherModal: () => void;
  onMessagesRead: () => void;
  onMessageSent: () => void;
  onShowToast: (message: string) => void;
}

export default function MessagesTab({
  user,
  student,
  classTeacherName,
  classTeacherSubjects,
  prefillMessage,
  onConsumePrefill,
  onOpenTeacherModal,
  onMessagesRead,
  onMessageSent,
  onShowToast,
}: MessagesTabProps) {
  const { isRtl } = useLanguage();
  const { notify } = useNotifications();

  const [messages, setMessages] = useState<ChatMessage[]>(() =>
    getParentChatMessages(user.school_id, student.id)
  );
  const [draft, setDraft] = useState("");
  const [contextBadge, setContextBadge] = useState<string | null>(null);
  const [mediaNotice, setMediaNotice] = useState<"voice" | "photo" | null>(null);
  const endRef = useRef<HTMLDivElement>(null);

  const quietInfo = useMemo(() => isQuietHoursActive(user.school_id), [user.school_id]);

  // Refresh & mark thread viewed
  useEffect(() => {
    setMessages(getParentChatMessages(user.school_id, student.id));
    onMessagesRead();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user.school_id, student.id]);

  useEffect(() => {
    if (!prefillMessage) return;
    setDraft(prefillMessage.text);
    setContextBadge(prefillMessage.contextLabel || null);
    onConsumePrefill?.();
  }, [prefillMessage, onConsumePrefill]);

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft.trim()) return;

    sendTeacherMessage(user.school_id, student.id, student.name, draft.trim(), "PARENT");

    notify({
      title: "Message Sent to Teacher",
      title_ur: "استاد کو پیغام بھیج دیا گیا",
      message: `Sent message to ${classTeacherName}.`,
      message_ur: `${classTeacherName} کو پیغام بھیج دیا گیا۔`,
      type: "INFO",
      category: "CHAT",
      target_role: "STUDENT_PARENT",
      target_user_id: user.id,
      initialRead: true,
      showToast: false,
    });

    setDraft("");
    setContextBadge(null);
    setMessages(getParentChatMessages(user.school_id, student.id));
    onMessageSent();
    onShowToast(isRtl ? "پیغام بھیج دیا گیا ✓" : "Message sent ✓");
    setTimeout(() => endRef.current?.scrollIntoView({ behavior: "smooth" }), 60);
  };

  // Group chronologically with Date Separators
  const groupedMessages = useMemo(() => {
    const sorted = [...messages].sort(
      (a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
    );
    const entries: { dateKey: string; items: ChatMessage[] }[] = [];
    sorted.forEach((m) => {
      const dKey = m.created_at.slice(0, 10);
      const last = entries[entries.length - 1];
      if (!last || last.dateKey !== dKey) {
        entries.push({ dateKey: dKey, items: [m] });
      } else {
        last.items.push(m);
      }
    });
    return entries;
  }, [messages]);

  const quickReplies = isRtl
    ? [
        {
          label: "آج طبیعت ناساز ہے",
          text: `السلام علیکم، ${student.name.split(" ")[0]} کی آج طبیعت ناساز ہے، براہ کرم آگاہ رہیں۔`,
        },
        {
          label: "ہوم ورک دریافت",
          text: `السلام علیکم ${classTeacherName}، آج کے ہوم ورک کی رہنمائی درکار ہے۔`,
        },
        {
          label: "ملاقات کا وقت",
          text: "السلام علیکم، والدین دفتری اوقات (10 تا 12 بجے) میں ملاقات کے لیے آسکتے ہیں؟",
        },
      ]
    : [
        {
          label: `${student.name.split(" ")[0]} is unwell today`,
          text: `Assalam-o-Alaikum, ${student.name.split(" ")[0]} is unwell today.`,
        },
        {
          label: "Homework help",
          text: `Assalam-o-Alaikum ${classTeacherName}, could you clarify today's homework instructions?`,
        },
        {
          label: "Request office visit",
          text: "Assalam-o-Alaikum, we would like to visit during school hours to discuss progress.",
        },
      ];

  const subjectLine = classTeacherSubjects
    .slice(0, 2)
    .map((s) => translateSubject(s, isRtl))
    .join(" • ");

  return (
    <div className="space-y-4">
      <Reveal index={0}>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <Eyebrow className="mb-1">
              {isRtl ? "کلاس ٹیچر سے رابطہ" : "TEACHER MESSAGES"}
            </Eyebrow>
            <h1 className="text-2xl font-extrabold text-[#052E2B]">
              {isRtl ? "پیغامات" : "Messages"}
            </h1>
          </div>

          <span
            className={`self-start sm:self-auto px-3.5 py-2 rounded-full border text-xs font-semibold inline-flex items-center gap-1.5 ${
              quietInfo.isActive
                ? "bg-amber-50 border-amber-200 text-amber-950"
                : "bg-[#ECFDF5] border-emerald-200 text-[#059669]"
            }`}
          >
            <Clock className="w-3.5 h-3.5" />
            <span>
              {isRtl
                ? "اساتذہ اسکول کے اوقات کار میں جواب دیتے ہیں"
                : "Teachers reply within school hours"}
            </span>
          </span>
        </div>
      </Reveal>

      <Reveal index={1}>
        <SectionCard padding="p-0" className="overflow-hidden flex flex-col">
          {/* Thread Header naming Teacher + Subjects */}
          <div className="p-4 border-b border-emerald-100 bg-white flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={onOpenTeacherModal}
              className="flex items-center gap-3 min-w-0 text-start cursor-pointer group"
            >
              <div className="w-11 h-11 rounded-full bg-gradient-to-br from-[#059669] to-[#052E2B] text-white text-sm font-extrabold flex items-center justify-center flex-shrink-0">
                {getInitials(classTeacherName)}
              </div>
              <div className="min-w-0">
                <p className="text-sm sm:text-base font-extrabold text-[#052E2B] group-hover:text-[#059669] truncate">
                  {classTeacherName}
                </p>
                <p className="text-xs text-[#5B6B66] truncate">
                  {subjectLine || (isRtl ? "کلاس ٹیچر" : "Class Teacher")}
                </p>
              </div>
            </button>
          </div>

          {/* Chat Feed (Excludes Private Leave Notes; Shows truthful "Sent" state, NO read ticks) */}
          <div className="p-4 space-y-4 bg-[#F6FAF8]/50 min-h-[300px] max-h-[420px] overflow-y-auto">
            {groupedMessages.length === 0 ? (
              <div className="py-12 text-center space-y-2">
                <MessageSquare className="w-8 h-8 text-[#059669] mx-auto" />
                <p className="text-sm font-bold text-[#052E2B]">
                  {isRtl ? "ابھی کوئی پیغام نہیں" : "No messages yet"}
                </p>
                <p className="text-xs text-[#5B6B66]">
                  {isRtl
                    ? "نیچے فوری جواب یا پیغام لکھ کر استاد سے رابطہ کریں۔"
                    : "Use a quick reply below or type your message to start."}
                </p>
              </div>
            ) : (
              groupedMessages.map((grp) => (
                <div key={grp.dateKey} className="space-y-3">
                  <div className="flex justify-center">
                    <span className="px-3 py-1 rounded-full bg-white border border-emerald-100 text-[11px] font-bold text-[#5B6B66]">
                      {formatPkDate(grp.dateKey, isRtl)}
                    </span>
                  </div>

                  {grp.items.map((m) => {
                    const isParent = m.sender_role === "PARENT";
                    return (
                      <div
                        key={m.id}
                        className={`flex ${isParent ? "justify-end" : "justify-start"}`}
                      >
                        <div
                          className={`max-w-[85%] sm:max-w-[75%] rounded-2xl px-4 py-3 text-sm leading-relaxed shadow-2xs ${
                            isParent
                              ? "bg-[#059669] text-white rounded-ee-xs"
                              : "bg-white border border-emerald-100 text-[#052E2B] rounded-es-xs"
                          }`}
                        >
                          <p className="whitespace-pre-line break-words">{m.content}</p>
                          <div
                            className={`text-[11px] mt-1 flex items-center gap-1.5 ${
                              isParent ? "text-emerald-100 justify-end" : "text-[#5B6B66]"
                            }`}
                          >
                            <span dir="ltr">
                              {new Date(m.created_at).toLocaleTimeString([], {
                                hour: "2-digit",
                                minute: "2-digit",
                              })}
                            </span>
                            {isParent && (
                              <span>• {isRtl ? "بھیج دیا گیا" : "Sent"}</span>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ))
            )}
            <div ref={endRef} />
          </div>

          {/* Sticky Composer Above Mobile Bottom Nav */}
          <div className="p-3 sm:p-4 border-t border-emerald-100 bg-white space-y-2.5">
            {contextBadge && (
              <div className="px-3 py-1.5 rounded-full bg-[#ECFDF5] border border-emerald-200 text-xs font-bold text-[#059669] flex items-center justify-between gap-2">
                <span className="truncate">{contextBadge}</span>
                <button
                  type="button"
                  onClick={() => setContextBadge(null)}
                  className="cursor-pointer"
                  aria-label="Clear context"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none pb-0.5">
              {quickReplies.map((qr) => (
                <button
                  key={qr.label}
                  type="button"
                  onClick={() => setDraft(qr.text)}
                  className="flex-shrink-0 px-3 py-1.5 min-h-[40px] rounded-full bg-[#ECFDF5] hover:bg-emerald-100 border border-emerald-200 text-xs font-bold text-[#059669] cursor-pointer"
                >
                  {qr.label}
                </button>
              ))}
            </div>

            {mediaNotice && (
              <div className="p-2.5 rounded-2xl bg-amber-50 border border-amber-200 text-xs text-amber-950 flex items-center gap-2">
                <Info className="w-4 h-4 text-amber-700 flex-shrink-0" />
                <span>
                  {mediaNotice === "voice"
                    ? isRtl
                      ? "وائس نوٹس فیچر جلد دستیاب ہوگا — ابھی صرف تحریری پیغام بھیجے جا سکتے ہیں۔"
                      : "Voice notes are coming soon — only text messages are sent right now."
                    : isRtl
                    ? "تصویر یا فائل اٹیچمنٹ جلد دستیاب ہوگی — ابھی صرف تحریری پیغام بھیجے جا سکتے ہیں۔"
                    : "Photo & file attachments are coming soon."}
                </span>
              </div>
            )}

            <form onSubmit={handleSend} className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setMediaNotice((p) => (p === "voice" ? null : "voice"))}
                aria-label={isRtl ? "وائس نوٹ (جلد)" : "Voice note coming soon"}
                className="w-11 h-11 rounded-full bg-[#F6FAF8] hover:bg-[#ECFDF5] border border-emerald-100 text-[#5B6B66] flex items-center justify-center flex-shrink-0 cursor-pointer"
              >
                <Mic className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() => setMediaNotice((p) => (p === "photo" ? null : "photo"))}
                aria-label={isRtl ? "تصویر منسلک کریں (جلد)" : "Attach photo coming soon"}
                className="w-11 h-11 rounded-full bg-[#F6FAF8] hover:bg-[#ECFDF5] border border-emerald-100 text-[#5B6B66] flex items-center justify-center flex-shrink-0 cursor-pointer"
              >
                <Paperclip className="w-4 h-4" />
              </button>

              <input
                type="text"
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                placeholder={
                  isRtl ? "استاد کو پیغام لکھیں…" : "Message teacher…"
                }
                className="flex-1 min-w-0 px-4 py-2.5 min-h-[48px] rounded-full bg-[#F6FAF8] border border-emerald-200 focus:border-[#059669] focus:outline-none text-sm"
              />

              <button
                type="submit"
                disabled={!draft.trim()}
                aria-label={isRtl ? "بھیجیں" : "Send"}
                className="px-4 sm:px-5 min-h-[48px] rounded-full bg-[#059669] hover:bg-[#047857] disabled:opacity-50 text-white text-sm font-bold inline-flex items-center justify-center gap-1.5 flex-shrink-0 cursor-pointer"
              >
                <Send className="w-4 h-4" />
                <span className="hidden sm:inline">{isRtl ? "بھیجیں" : "Send"}</span>
              </button>
            </form>
          </div>
        </SectionCard>
      </Reveal>
    </div>
  );
}
