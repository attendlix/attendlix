"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  MessageSquare,
  Send,
  ChevronLeft,
  ChevronRight,
  Clock,
  Paperclip,
  Search,
  Info,
  CheckCircle2,
} from "lucide-react";
import { ChatMessage, SchoolClass, Student, User } from "@/lib/types";
import {
  getAllTeacherMessages,
  getStudentMessages,
  isQuietHoursActive,
  sendTeacherMessage,
} from "@/lib/store";
import { useLanguage } from "@/context/LanguageContext";
import { useNotifications } from "@/context/NotificationContext";
import {
  EmptyState,
  Eyebrow,
  Reveal,
  SectionCard,
  getInitials,
} from "@/components/principal/ui";
import { UnreadChatThread } from "@/lib/teacherData";

interface ChatTabProps {
  user: User;
  assignedClasses: SchoolClass[];
  selectedClassId: string;
  onSelectClass: (classId: string) => void;
  activeStudents: Student[];
  unreadChatThreads: UnreadChatThread[];
  studentLeaveMap: Record<string, { date: string; noteText: string }>;
  initialStudentSignal?: { studentId: string; classId: string } | null;
  onConsumeStudentSignal?: () => void;
  onMarkThreadRead: (studentId: string) => void;
  onMessageSent: () => void;
  onShowToast: (message: string) => void;
}

export default function ChatTab({
  user,
  assignedClasses,
  selectedClassId,
  onSelectClass,
  activeStudents,
  unreadChatThreads,
  studentLeaveMap,
  initialStudentSignal,
  onConsumeStudentSignal,
  onMarkThreadRead,
  onMessageSent,
  onShowToast,
}: ChatTabProps) {
  const { isRtl } = useLanguage();
  const { notify } = useNotifications();

  const [selectedStudent, setSelectedStudent] = useState<Student | null>(null);
  const [mobileView, setMobileView] = useState<"list" | "thread">("list");
  const [searchQuery, setSearchQuery] = useState("");
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [draftText, setDraftText] = useState("");
  const [attachmentNotice, setAttachmentNotice] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const quietInfo = useMemo(() => isQuietHoursActive(user.school_id), [user.school_id]);

  // Handle deep-link from Today or Notifications
  useEffect(() => {
    if (!initialStudentSignal) return;
    const found = activeStudents.find((s) => s.id === initialStudentSignal.studentId);
    if (found) {
      onSelectClass(found.class_id);
      setSelectedStudent(found);
      setMobileView("thread");
      onMarkThreadRead(found.id);
    }
    onConsumeStudentSignal?.();
  }, [initialStudentSignal, activeStudents, onSelectClass, onMarkThreadRead, onConsumeStudentSignal]);

  const classStudents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return activeStudents
      .filter((s) => !selectedClassId || s.class_id === selectedClassId)
      .filter((s) =>
        !q
          ? true
          : s.name.toLowerCase().includes(q) ||
            (s.roll_no || "").toLowerCase().includes(q) ||
            (s.parent_whatsapp || "").toLowerCase().includes(q)
      )
      .sort((a, b) => (a.roll_no || "").localeCompare(b.roll_no || "", undefined, { numeric: true }));
  }, [activeStudents, selectedClassId, searchQuery]);

  // Ensure desktop always has a selected conversation when class has students
  useEffect(() => {
    if (classStudents.length === 0) {
      setSelectedStudent(null);
      return;
    }
    setSelectedStudent((prev) => {
      if (prev && classStudents.some((s) => s.id === prev.id)) return prev;
      return classStudents[0];
    });
  }, [classStudents]);

  // Load thread messages (excluding private [LEAVE / ABSENCE NOTE] records from chat feed)
  useEffect(() => {
    if (!selectedStudent) {
      setMessages([]);
      return;
    }
    setMessages(
      getStudentMessages(user.school_id, selectedStudent.id).filter(
        (m) => !m.content.includes("[LEAVE / ABSENCE NOTE]")
      )
    );
  }, [selectedStudent, user.school_id]);

  // Latest preview per student (excluding private [LEAVE / ABSENCE NOTE] records)
  const latestMsgByStudent = useMemo(() => {
    const all = getAllTeacherMessages(user.school_id).filter(
      (m) => !m.content.includes("[LEAVE / ABSENCE NOTE]")
    );
    const map = new Map<string, ChatMessage>();
    all.forEach((m) => {
      const existing = map.get(m.student_id);
      if (
        !existing ||
        new Date(m.created_at).getTime() > new Date(existing.created_at).getTime()
      ) {
        map.set(m.student_id, m);
      }
    });
    return map;
  }, [user.school_id, messages]);

  const unreadCountMap = useMemo(() => {
    const map = new Map<string, number>();
    unreadChatThreads.forEach((t) => map.set(t.studentId, t.unreadCount));
    return map;
  }, [unreadChatThreads]);

  const classMap = useMemo(
    () => new Map(assignedClasses.map((c) => [c.id, c])),
    [assignedClasses]
  );

  const handleOpenThread = (st: Student) => {
    setSelectedStudent(st);
    setMobileView("thread");
    onMarkThreadRead(st.id);
  };

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedStudent || !draftText.trim()) return;

    sendTeacherMessage(
      user.school_id,
      selectedStudent.id,
      selectedStudent.name,
      draftText.trim(),
      "TEACHER",
      user.id
    );

    notify({
      title: "Message Sent",
      title_ur: "پیغام بھیج دیا گیا",
      message: `Sent message to parent of ${selectedStudent.name}.`,
      message_ur: `${selectedStudent.name} کے والدین کو پیغام بھیج دیا گیا۔`,
      type: "INFO",
      category: "CHAT",
      target_role: "TEACHER",
    });

    setDraftText("");
    setMessages(
      getStudentMessages(user.school_id, selectedStudent.id).filter(
        (m) => !m.content.includes("[LEAVE / ABSENCE NOTE]")
      )
    );
    onMarkThreadRead(selectedStudent.id);
    onMessageSent();
    onShowToast(isRtl ? "پیغام بھیج دیا گیا ✓" : "Message sent ✓");
    setTimeout(() => {
      messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }, 60);
  };

  const quickReplies = isRtl
    ? [
        {
          label: "رخصت موصول ✓",
          text: "وعلیکم السلام۔ رخصت کا نوٹ موصول ہو گیا ہے، حاضری رجسٹر میں درج کر دیا گیا ہے۔",
        },
        {
          label: "اسکول تشریف لائیں",
          text: "السلام علیکم۔ تعلیمی پیش رفت پر گفتگو کے لیے براہ کرم اسکول کے دفتری اوقات (10 تا 12 بجے) میں تشریف لائیں۔",
        },
        {
          label: "ہوم ورک یاد دہانی",
          text: "براہ کرم یقینی بنائیں کہ طالب علم کل تک آج کا ہوم ورک مکمل کر کے لائے۔",
        },
      ]
    : [
        {
          label: "Leave noted ✓",
          text: "Walaikum Assalam. Absence / leave note received and updated in the class register.",
        },
        {
          label: "Please visit school",
          text: "Assalam-o-Alaikum. Please visit school during office hours (10:00 AM – 12:00 PM) to discuss academic progress.",
        },
        {
          label: "Homework reminder",
          text: "Assalam-o-Alaikum. Kindly ensure today's homework diary assignment is completed by tomorrow.",
        },
      ];

  const selectedCls = selectedStudent ? classMap.get(selectedStudent.class_id) : undefined;

  return (
    <div className="space-y-4">
      {/* Header + Class & Quiet Hours Bar */}
      <Reveal index={0}>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <Eyebrow className="mb-1">
              {isRtl ? "والدین سے رابطہ" : "PARENT COMMUNICATION"}
            </Eyebrow>
            <h1 className="text-2xl font-extrabold text-[#052E2B]">
              {isRtl ? "والدین سے چیٹ" : "Teacher Chat"}
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={selectedClassId}
              onChange={(e) => {
                onSelectClass(e.target.value);
                setMobileView("list");
              }}
              aria-label={isRtl ? "کلاس منتخب کریں" : "Select class"}
              className="px-4 py-2 min-h-[44px] rounded-full bg-white border border-emerald-200 text-xs font-bold text-[#052E2B] focus:outline-none focus:border-[#059669]"
            >
              {assignedClasses.map((cls) => (
                <option key={cls.id} value={cls.id}>
                  {cls.name} ({cls.section})
                </option>
              ))}
            </select>

            <span
              className={`px-3 py-2 min-h-[44px] rounded-full border text-xs font-bold inline-flex items-center gap-1.5 ${
                quietInfo.isActive
                  ? "bg-amber-50 border-amber-200 text-amber-900"
                  : "bg-[#ECFDF5] border-emerald-200 text-[#059669]"
              }`}
            >
              <Clock className="w-3.5 h-3.5" />
              <span>
                {quietInfo.isActive
                  ? isRtl
                    ? `خاموش اوقات (${quietInfo.hoursText})`
                    : `Quiet Hours (${quietInfo.hoursText})`
                  : isRtl
                  ? "لائیو چیٹ فعال"
                  : "Live Delivery"}
              </span>
            </span>
          </div>
        </div>
      </Reveal>

      {/* Main Chat Shell: Mobile list -> thread; Desktop 2-pane */}
      <Reveal index={1}>
        <SectionCard padding="p-0" className="overflow-hidden">
          <div className="grid grid-cols-1 md:grid-cols-12 min-h-[520px]">
            {/* Conversation List (Mobile: visible when mobileView === 'list'; Desktop: always visible col-span-4) */}
            <div
              className={`${
                mobileView === "thread" ? "hidden md:flex" : "flex"
              } md:col-span-4 flex-col border-e border-emerald-100 bg-[#F6FAF8]/60`}
            >
              <div className="p-3 border-b border-emerald-100">
                <div className="relative">
                  <Search className="w-4 h-4 text-[#5B6B66] absolute start-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder={isRtl ? "طالب علم تلاش کریں…" : "Search student…"}
                    className="w-full ps-10 pe-3 py-2.5 min-h-[44px] rounded-full bg-white border border-emerald-100 focus:border-[#059669] focus:outline-none text-xs text-[#052E2B]"
                  />
                </div>
              </div>

              <div className="flex-1 overflow-y-auto divide-y divide-emerald-100/70 max-h-[460px]">
                {classStudents.length === 0 ? (
                  <div className="p-6 text-center text-xs text-[#5B6B66]">
                    {isRtl ? "اس کلاس میں کوئی طالب علم نہیں۔" : "No students found in this class."}
                  </div>
                ) : (
                  classStudents.map((st) => {
                    const isActive = selectedStudent?.id === st.id;
                    const unread = unreadCountMap.get(st.id) || 0;
                    const latest = latestMsgByStudent.get(st.id);

                    return (
                      <button
                        key={st.id}
                        type="button"
                        onClick={() => handleOpenThread(st)}
                        className={`w-full p-3.5 min-h-[68px] flex items-center gap-3 text-start transition-colors cursor-pointer ${
                          isActive
                            ? "bg-white border-s-4 border-s-[#059669]"
                            : "hover:bg-white/80"
                        }`}
                      >
                        {/* Emerald Monogram Avatar (Zero blue/purple gradients) */}
                        <div className="w-10 h-10 rounded-full bg-gradient-to-br from-[#059669] to-[#052E2B] text-white text-xs font-bold flex items-center justify-center flex-shrink-0">
                          {getInitials(st.name)}
                        </div>

                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between gap-2">
                            <p className="text-sm font-bold text-[#052E2B] truncate">
                              {st.name}
                            </p>
                            {unread > 0 && (
                              <span className="px-2 py-0.5 rounded-full bg-[#059669] text-white text-[11px] font-bold tabular-nums flex-shrink-0">
                                {unread}
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-[#5B6B66] truncate mt-0.5">
                            {latest
                              ? latest.content.replace("[LEAVE / ABSENCE NOTE]", "").trim()
                              : `Roll #${st.roll_no} • ${st.parent_whatsapp}`}
                          </p>
                        </div>

                        <ChevronRight className="w-4 h-4 text-[#5B6B66] md:hidden flex-shrink-0 rtl:rotate-180" />
                      </button>
                    );
                  })
                )}
              </div>
            </div>

            {/* Thread View (Mobile: visible when mobileView === 'thread'; Desktop: always col-span-8) */}
            <div
              className={`${
                mobileView === "list" ? "hidden md:flex" : "flex"
              } md:col-span-8 flex-col justify-between bg-white`}
            >
              {!selectedStudent ? (
                <div className="p-8 my-auto">
                  <EmptyState
                    icon={<MessageSquare className="w-6 h-6" />}
                    title={isRtl ? "کوئی گفتگو منتخب نہیں" : "Select a conversation"}
                    description={
                      isRtl
                        ? "والدین سے بات چیت دیکھنے کے لیے بائیں جانب سے کسی طالب علم کا نام منتخب کریں۔"
                        : "Choose a student from the list to view or send parent messages."
                    }
                  />
                </div>
              ) : (
                <>
                  {/* Thread Header: Parent Name + Student Name + Class & Roll # */}
                  <div className="p-3.5 sm:p-4 border-b border-emerald-100 flex items-center justify-between gap-3 bg-white">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <button
                        type="button"
                        onClick={() => setMobileView("list")}
                        aria-label={isRtl ? "واپس" : "Back to list"}
                        className="md:hidden w-11 h-11 rounded-full bg-[#F6FAF8] border border-emerald-100 flex items-center justify-center text-[#052E2B] flex-shrink-0 cursor-pointer"
                      >
                        <ChevronLeft className="w-5 h-5 rtl:rotate-180" />
                      </button>

                      <div className="w-10 h-10 rounded-full bg-gradient-to-br from-[#059669] to-[#052E2B] text-white text-xs font-bold flex items-center justify-center flex-shrink-0">
                        {getInitials(selectedStudent.name)}
                      </div>

                      <div className="min-w-0">
                        <p className="text-sm font-extrabold text-[#052E2B] truncate">
                          {selectedStudent.name}{" "}
                          <span className="font-semibold text-[#5B6B66]">
                            • {selectedCls ? `${selectedCls.name} (${selectedCls.section})` : ""}{" "}
                            #{selectedStudent.roll_no}
                          </span>
                        </p>
                        <p className="text-xs text-[#5B6B66] truncate" dir="ltr">
                          {isRtl ? "والدین واٹس ایپ:" : "Parent:"} {selectedStudent.parent_whatsapp}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Messages Feed */}
                  <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-[#F6FAF8]/50 max-h-[360px]">
                    {messages.length === 0 ? (
                      <div className="py-10 text-center text-xs text-[#5B6B66]">
                        {isRtl
                          ? "ابھی تک کوئی پیغام نہیں۔ نیچے فوری جواب یا پیغام لکھ کر بات چیت شروع کریں۔"
                          : "No messages yet. Start the conversation below or tap a quick reply."}
                      </div>
                    ) : (
                      messages.map((m) => {
                        const isTeacher = m.sender_role === "TEACHER";
                        const isLeave = m.content.includes("[LEAVE / ABSENCE NOTE]");
                        return (
                          <div
                            key={m.id}
                            className={`flex ${isTeacher ? "justify-end" : "justify-start"}`}
                          >
                            <div
                              className={`max-w-[85%] sm:max-w-[75%] rounded-2xl px-4 py-3 text-sm leading-relaxed shadow-2xs ${
                                isTeacher
                                  ? "bg-[#059669] text-white rounded-ee-xs"
                                  : isLeave
                                  ? "bg-amber-50 border border-amber-200 text-amber-950 rounded-es-xs"
                                  : "bg-white border border-emerald-100 text-[#052E2B] rounded-es-xs"
                              }`}
                            >
                              {isLeave && (
                                <p className="text-[11px] font-extrabold uppercase tracking-wider text-amber-800 mb-1">
                                  {isRtl ? "والدین کی طرف سے رخصت نوٹ" : "Parent Leave Note"}
                                </p>
                              )}
                              <p className="whitespace-pre-line break-words">
                                {m.content.replace("[LEAVE / ABSENCE NOTE]", "").trim()}
                              </p>
                              <p
                                className={`text-[11px] mt-1 ${
                                  isTeacher ? "text-emerald-100" : "text-[#5B6B66]"
                                }`}
                              >
                                {new Date(m.created_at).toLocaleTimeString([], {
                                  hour: "2-digit",
                                  minute: "2-digit",
                                })}
                              </p>
                            </div>
                          </div>
                        );
                      })
                    )}
                    <div ref={messagesEndRef} />
                  </div>

                  {/* Quick-Reply Chips + Composer */}
                  <div className="p-3 sm:p-4 border-t border-emerald-100 bg-white space-y-2.5">
                    <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none pb-0.5">
                      {quickReplies.map((qr) => (
                        <button
                          key={qr.label}
                          type="button"
                          onClick={() => setDraftText(qr.text)}
                          className="flex-shrink-0 px-3 py-1.5 min-h-[40px] rounded-full bg-[#ECFDF5] hover:bg-emerald-100 border border-emerald-200 text-xs font-bold text-[#059669] transition-colors cursor-pointer"
                        >
                          {qr.label}
                        </button>
                      ))}
                    </div>

                    {attachmentNotice && (
                      <div className="p-2.5 rounded-2xl bg-amber-50 border border-amber-200 text-xs text-amber-950 flex items-center gap-2">
                        <Info className="w-4 h-4 text-amber-700 flex-shrink-0" />
                        <span>
                          {isRtl
                            ? "فائل/تصویر اٹیچمنٹ فیچر جلد آرہا ہے — ابھی صرف ٹیکسٹ پیغام بھیجے جا سکتے ہیں۔"
                            : "Chat attachments are coming soon. Only text messages are sent right now."}
                        </span>
                      </div>
                    )}

                    <form onSubmit={handleSend} className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setAttachmentNotice((prev) => !prev)}
                        aria-label={isRtl ? "فائل منسلک کریں" : "Attachments coming soon"}
                        title={isRtl ? "اٹیچمنٹ جلد آرہا ہے" : "Attachments coming soon"}
                        className="w-12 h-12 rounded-full bg-[#F6FAF8] hover:bg-[#ECFDF5] border border-emerald-100 text-[#5B6B66] flex items-center justify-center flex-shrink-0 cursor-pointer"
                      >
                        <Paperclip className="w-4 h-4" />
                      </button>

                      <input
                        type="text"
                        value={draftText}
                        onChange={(e) => setDraftText(e.target.value)}
                        placeholder={
                          isRtl ? "والدین کو پیغام لکھیں…" : "Type message to parent…"
                        }
                        className="flex-1 px-4 py-2.5 min-h-[48px] rounded-full bg-[#F6FAF8] border border-emerald-200 focus:border-[#059669] focus:outline-none text-sm text-[#052E2B]"
                      />

                      <button
                        type="submit"
                        disabled={!draftText.trim()}
                        aria-label={isRtl ? "بھیجیں" : "Send message"}
                        className="px-5 min-h-[48px] rounded-full bg-[#059669] hover:bg-[#047857] disabled:opacity-50 text-white text-sm font-bold inline-flex items-center justify-center gap-1.5 flex-shrink-0 cursor-pointer"
                      >
                        <Send className="w-4 h-4" />
                        <span className="hidden sm:inline">
                          {isRtl ? "بھیجیں" : "Send"}
                        </span>
                      </button>
                    </form>
                  </div>
                </>
              )}
            </div>
          </div>
        </SectionCard>
      </Reveal>
    </div>
  );
}
