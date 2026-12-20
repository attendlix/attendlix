"use client";

import React, { useMemo, useState } from "react";
import {
  Megaphone,
  Send,
  Search,
  Trash2,
  MessageCircle,
  CalendarClock,
} from "lucide-react";
import {
  Announcement,
  AnnouncementAudience,
  AnnouncementPriority,
  School,
  SchoolClass,
  Student,
  User,
} from "@/lib/types";
import { addAnnouncement, deleteAnnouncement } from "@/lib/store";
import { getAnnouncementWhatsAppUrl } from "@/lib/whatsapp";
import { useLanguage } from "@/context/LanguageContext";
import PaginationControls from "@/components/PaginationControls";
import {
  ConfirmDialog,
  EmptyState,
  Eyebrow,
  Reveal,
  SectionCard,
  SlidingTabs,
  humanizeStatus,
} from "./ui";

interface AnnouncementsTabProps {
  school: School | null;
  schoolId: string;
  announcements: Announcement[];
  students: Student[];
  staff: User[];
  classes: SchoolClass[];
  onRefresh: () => void;
  onToast: (message: string) => void;
}

const TEMPLATES = [
  {
    id: "winter",
    label: "Winter timings",
    labelUr: "سردیوں کے اوقات",
    title: "Updated Winter School Timings",
    content:
      "Assalam-o-Alaikum. Please note that effective Monday, campus gates will open at 08:15 AM and dismissal will be at 01:45 PM.",
    priority: "IMPORTANT" as AnnouncementPriority,
  },
  {
    id: "fee",
    label: "Fee due reminder",
    labelUr: "فیس یاددہانی",
    title: "Monthly Fee Submission Reminder",
    content:
      "Dear Parents, please clear this month's school tuition before the 10th via Cash, JazzCash, EasyPaisa, or Bank transfer and upload your slip on the Parent Portal.",
    priority: "NORMAL" as AnnouncementPriority,
  },
  {
    id: "ptm",
    label: "PTM invitation",
    labelUr: "پیرنٹ ٹیچر میٹنگ",
    title: "Parent-Teacher Meeting (PTM) This Saturday",
    content:
      "We cordially invite parents to attend our PTM this Saturday from 09:00 AM to 01:00 PM to review academic progress and attendance.",
    priority: "IMPORTANT" as AnnouncementPriority,
  },
  {
    id: "holiday",
    label: "Campus closed",
    labelUr: "چھٹی کا اعلان",
    title: "Urgent Notice: School Closed Tomorrow",
    content:
      "Important Update: Campus will remain closed tomorrow. All regular classes and tests are postponed until the next working day.",
    priority: "URGENT" as AnnouncementPriority,
  },
];

const PAGE_SIZE = 10;

export default function AnnouncementsTab({
  school,
  schoolId,
  announcements,
  students,
  staff,
  classes,
  onRefresh,
  onToast,
}: AnnouncementsTabProps) {
  const { isRtl } = useLanguage();

  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [audience, setAudience] = useState<AnnouncementAudience>("ALL");
  const [targetClassName, setTargetClassName] = useState(classes[0]?.name || "");
  const [priority, setPriority] = useState<AnnouncementPriority>("NORMAL");
  const [scheduleEnabled, setScheduleEnabled] = useState(false);
  const [scheduleDateTime, setScheduleDateTime] = useState("");
  const [confirmBroadcastOpen, setConfirmBroadcastOpen] = useState(false);

  // History controls
  const [historyFilter, setHistoryFilter] = useState<"ALL" | AnnouncementPriority>("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [page, setPage] = useState(1);
  const [deleteTarget, setDeleteTarget] = useState<Announcement | null>(null);

  const activeStudents = useMemo(
    () => students.filter((s) => (s.status || "ACTIVE") === "ACTIVE"),
    [students]
  );
  const activeStaff = useMemo(
    () => staff.filter((s) => (s.status || "ACTIVE") === "ACTIVE"),
    [staff]
  );

  // Live recipient count
  const liveRecipientCount = useMemo(() => {
    if (audience === "ALL") return activeStudents.length + activeStaff.length;
    if (audience === "PARENTS") return activeStudents.length;
    if (audience === "TEACHERS") return activeStaff.length;
    return activeStudents.filter((s) => s.class_name === targetClassName).length;
  }, [audience, targetClassName, activeStudents, activeStaff]);

  const sortedHistory = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return [...announcements]
      .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
      .filter((a) => {
        if (historyFilter !== "ALL" && a.priority !== historyFilter) return false;
        if (q) {
          return (
            a.title.toLowerCase().includes(q) ||
            a.content.toLowerCase().includes(q)
          );
        }
        return true;
      });
  }, [announcements, historyFilter, searchQuery]);

  const totalPages = Math.max(1, Math.ceil(sortedHistory.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const visibleHistory = sortedHistory.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const mapPriorityForStore = (p: AnnouncementPriority): "NORMAL" | "IMPORTANT" | "URGENT" => {
    if (p === "URGENT") return "URGENT";
    if (p === "IMPORTANT") return "IMPORTANT";
    return "NORMAL";
  };

  const handleConfirmSend = () => {
    setConfirmBroadcastOpen(false);
    if (!title.trim() || !content.trim()) return;

    const storeAudience = audience === "TEACHERS" ? "STAFF" : audience;
    const created = addAnnouncement(schoolId, {
      title,
      content,
      audience: storeAudience,
      priority: mapPriorityForStore(priority),
      class_name: audience === "CLASS" ? targetClassName : undefined,
    });

    setTitle("");
    setContent("");
    setScheduleEnabled(false);
    setScheduleDateTime("");
    onRefresh();
    onToast(
      isRtl
        ? `اعلان ${created.recipients_count || liveRecipientCount} افراد کو بھیج دیا گیا`
        : `Broadcasted to ${liveRecipientCount} recipients`
    );
  };

  const handleDeleteExecute = () => {
    if (!deleteTarget) return;
    deleteAnnouncement(schoolId, deleteTarget.id);
    setDeleteTarget(null);
    onRefresh();
    onToast(isRtl ? "اعلان حذف ہو گیا" : "Announcement deleted");
  };

  const sampleWhatsAppHref = useMemo(() => {
    const samplePhone = activeStudents[0]?.parent_whatsapp || school?.phone || "0300-0000000";
    return getAnnouncementWhatsAppUrl({
      recipientPhone: samplePhone,
      title: title || "School Notice",
      content: content || "Update from campus office.",
      schoolName: school?.name || "Attendlix",
      priority,
    });
  }, [activeStudents, school, title, content, priority]);

  return (
    <div className="space-y-6">
      <Reveal index={0}>
        <div>
          <Eyebrow>{isRtl ? "اعلانات اور واٹس ایپ" : "ANNOUNCEMENTS & WHATSAPP"}</Eyebrow>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#052E2B] mt-1">
            {isRtl ? "اسکول براڈکاسٹ سینٹر" : "Campus Broadcasts"}
          </h1>
          <p className="text-sm text-[#5B6B66] mt-1">
            {isRtl
              ? "والدین اور اساتذہ کو فوری نوٹس اور واٹس ایپ پیغامات بھیجیں"
              : "Compose notices, preview the exact WhatsApp bubble, and confirm before sending"}
          </p>
        </div>
      </Reveal>

      {/* Composer + Live WhatsApp Phone-Bubble Preview */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <Reveal index={1} className="lg:col-span-7">
          <SectionCard className="space-y-5">
            <div>
              <Eyebrow>{isRtl ? "نیا اعلان لکھیں" : "COMPOSE NOTICE"}</Eyebrow>
              <div className="flex flex-wrap gap-2 mt-3">
                {TEMPLATES.map((tpl) => (
                  <button
                    key={tpl.id}
                    type="button"
                    onClick={() => {
                      setTitle(tpl.title);
                      setContent(tpl.content);
                      setPriority(tpl.priority);
                    }}
                    className="px-3.5 py-2 min-h-[38px] rounded-full bg-[#ECFDF5] hover:bg-[#059669] text-[#052E2B] hover:text-white text-xs font-semibold border border-emerald-200 transition-colors cursor-pointer"
                  >
                    {isRtl ? tpl.labelUr : tpl.label}
                  </button>
                ))}
              </div>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!title.trim() || !content.trim()) return;
                setConfirmBroadcastOpen(true);
              }}
              className="space-y-4"
            >
              {/* Audience Picker with Live Recipient Count */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold uppercase tracking-[0.06em] text-[#5B6B66]">
                    {isRtl ? "وصول کنندگان" : "Audience"}
                  </label>
                  <span className="px-3 py-0.5 rounded-full bg-[#ECFDF5] text-[#059669] text-xs font-bold tabular-nums">
                    {liveRecipientCount} {isRtl ? "افراد" : "recipients"}
                  </span>
                </div>
                <SlidingTabs
                  layoutId="announcementAudience"
                  value={audience}
                  onChange={(val) => setAudience(val)}
                  options={[
                    { value: "ALL", label: isRtl ? "سب" : "All" },
                    { value: "PARENTS", label: isRtl ? "والدین" : "Parents" },
                    { value: "TEACHERS", label: isRtl ? "اسٹاف" : "Staff" },
                    { value: "CLASS", label: isRtl ? "مخصوص کلاس" : "Class" },
                  ]}
                />

                {audience === "CLASS" && (
                  <select
                    value={targetClassName}
                    onChange={(e) => setTargetClassName(e.target.value)}
                    className="w-full px-4 min-h-[44px] rounded-full bg-[#F6FAF8] border border-emerald-200 text-sm font-semibold text-[#052E2B]"
                  >
                    {classes.map((c) => (
                      <option key={c.id} value={c.name}>
                        {c.name} ({c.section})
                      </option>
                    ))}
                  </select>
                )}
              </div>

              {/* Single Priority Segmented Control */}
              <div className="space-y-2">
                <label className="block text-xs font-bold uppercase tracking-[0.06em] text-[#5B6B66]">
                  {isRtl ? "اہمیت" : "Priority"}
                </label>
                <SlidingTabs
                  layoutId="announcementPriority"
                  value={priority}
                  onChange={(val) => setPriority(val)}
                  options={[
                    { value: "NORMAL", label: isRtl ? "عام" : "Notice" },
                    { value: "IMPORTANT", label: isRtl ? "اہم" : "Important" },
                    { value: "URGENT", label: isRtl ? "فوری" : "Urgent" },
                  ]}
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-[0.06em] text-[#5B6B66] mb-1.5">
                  {isRtl ? "عنوان" : "Headline"}
                </label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder={isRtl ? "اعلان کا عنوان لکھیں…" : "Enter announcement headline…"}
                  className="w-full px-4 min-h-[44px] rounded-full bg-[#F6FAF8] border border-emerald-200 text-sm text-[#052E2B] focus:outline-none focus:border-[#059669]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-[0.06em] text-[#5B6B66] mb-1.5">
                  {isRtl ? "پیغام" : "Message"}
                </label>
                <textarea
                  required
                  rows={4}
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  placeholder={isRtl ? "مکمل پیغام یہاں تحریر کریں…" : "Write the clear notice message for families or staff…"}
                  className="w-full p-4 rounded-2xl bg-[#F6FAF8] border border-emerald-200 text-sm text-[#052E2B] focus:outline-none focus:border-[#059669]"
                />
              </div>

              {/* Schedule option (honestly discloses client-only status vs immediate send) */}
              <div className="p-3.5 rounded-2xl bg-[#F6FAF8] border border-emerald-100 space-y-2">
                <label className="flex items-center justify-between gap-2 cursor-pointer text-xs font-semibold text-[#052E2B]">
                  <span className="flex items-center gap-2">
                    <CalendarClock className="w-4 h-4 text-[#059669]" />
                    <span>{isRtl ? "بعد کے وقت کے لیے شیڈول کریں" : "Schedule send time (preview)"}</span>
                  </span>
                  <input
                    type="checkbox"
                    checked={scheduleEnabled}
                    onChange={(e) => setScheduleEnabled(e.target.checked)}
                    className="w-4 h-4 accent-[#059669]"
                  />
                </label>
                {scheduleEnabled && (
                  <div className="space-y-1.5">
                    <input
                      type="datetime-local"
                      value={scheduleDateTime}
                      onChange={(e) => setScheduleDateTime(e.target.value)}
                      className="w-full px-4 min-h-[44px] rounded-full bg-white border border-emerald-200 text-xs text-[#052E2B] tabular-nums"
                    />
                    <p className="text-xs text-amber-800">
                      {isRtl
                        ? "نوٹ: خودکار بیک گراؤنڈ شیڈولر دستیاب نہ ہونے کی وجہ سے تصدیق پر اعلان فوری بھیجا جائے گا۔"
                        : "Note: Server cron scheduler is not connected yet — confirming will broadcast immediately."}
                    </p>
                  </div>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <a
                  href={sampleWhatsAppHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[44px] rounded-full border border-emerald-200 text-xs font-bold text-[#059669] hover:bg-[#ECFDF5]"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>{isRtl ? "واٹس ایپ میں ٹیسٹ کریں" : "Test in WhatsApp"}</span>
                </a>

                <button
                  type="submit"
                  className="inline-flex items-center gap-2 px-6 py-2.5 min-h-[44px] rounded-full bg-[#059669] hover:bg-[#047857] text-white text-sm font-bold shadow-sm cursor-pointer"
                >
                  <Send className="w-4 h-4" />
                  <span>{isRtl ? "جائزہ لیں اور بھیجیں" : "Review & Broadcast"}</span>
                </button>
              </div>
            </form>
          </SectionCard>
        </Reveal>

        {/* Live WhatsApp Phone Bubble Preview */}
        <Reveal index={2} className="lg:col-span-5">
          <SectionCard className="bg-gradient-to-br from-[#052E2B] to-[#063A35] text-white border-emerald-800">
            <p className="text-xs font-bold uppercase tracking-[0.1em] text-[#10B981]">
              {isRtl ? "واٹس ایپ پیش نظارہ" : "WHATSAPP PREVIEW"}
            </p>
            <h3 className="text-base font-bold mt-1 mb-4">
              {isRtl ? "والدین کو پیغام اس طرح نظر آئے گا" : "How parents receive this alert"}
            </h3>

            <div className="rounded-3xl bg-[#EFEAE2] text-[#052E2B] p-4 shadow-inner space-y-3">
              <div className="flex items-center gap-2 pb-2 border-b border-black/10">
                <div className="w-8 h-8 rounded-full bg-[#052E2B] text-white text-xs font-bold flex items-center justify-center">
                  {(school?.name || "A").slice(0, 2).toUpperCase()}
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-bold truncate">{school?.name || "Attendlix School"}</p>
                  <p className="text-xs text-[#5B6B66]">
                    {humanizeStatus(priority, isRtl)} · {humanizeStatus(audience, isRtl)}
                  </p>
                </div>
              </div>

              <div className="rounded-2xl rounded-ts-none bg-white p-3.5 shadow-2xs space-y-1.5 text-xs leading-relaxed">
                <p className="font-bold text-[#052E2B]">
                  {title.trim() || (isRtl ? "اعلان کا عنوان" : "Announcement headline")}
                </p>
                <p className="text-[#052E2B]/85 whitespace-pre-line">
                  {content.trim() ||
                    (isRtl
                      ? "آپ کا تحریر کردہ پیغام یہاں واٹس ایپ ببل کی صورت میں نظر آئے گا۔"
                      : "Your notice text will appear inside this parent WhatsApp bubble as you type.")}
                </p>
                <div className="flex items-center justify-end gap-1.5 text-xs text-[#5B6B66] pt-1">
                  <span className="tabular-nums">
                    {new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                  </span>
                  <span>· {isRtl ? "پیش نظارہ" : "Preview"}</span>
                </div>
              </div>
            </div>
          </SectionCard>
        </Reveal>
      </div>

      {/* History Sorted Newest-First */}
      <Reveal index={3}>
        <SectionCard className="space-y-4">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div>
              <Eyebrow>{isRtl ? "سابقہ اعلانات" : "SENT HISTORY"}</Eyebrow>
              <h2 className="text-lg font-bold text-[#052E2B] mt-0.5">
                {isRtl ? "حالیہ براڈکاسٹس" : "Recent broadcasts"}
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <SlidingTabs
                layoutId="announcementHistoryFilter"
                value={historyFilter}
                onChange={(val) => {
                  setHistoryFilter(val);
                  setPage(1);
                }}
                options={[
                  { value: "ALL", label: isRtl ? "سب" : "All" },
                  { value: "URGENT", label: isRtl ? "فوری" : "Urgent" },
                  { value: "IMPORTANT", label: isRtl ? "اہم" : "Important" },
                  { value: "NORMAL", label: isRtl ? "عام" : "Notice" },
                ]}
              />

              <div className="relative w-full sm:w-56">
                <Search className="w-4 h-4 text-[#059669] absolute start-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setPage(1);
                  }}
                  placeholder={isRtl ? "تلاش کریں…" : "Search history…"}
                  className="w-full ps-10 pe-4 min-h-[44px] rounded-full bg-[#F6FAF8] border border-emerald-200 text-sm text-[#052E2B]"
                />
              </div>
            </div>
          </div>

          {sortedHistory.length === 0 ? (
            <EmptyState
              icon={<Megaphone className="w-6 h-6" />}
              title={isRtl ? "کوئی اعلان نہیں ملا" : "No announcements in history"}
              description={
                isRtl
                  ? "اوپر دیے گئے فارم سے اپنا پہلا اعلان بھیجیں۔"
                  : "Compose a notice above or clear your search filter."
              }
            />
          ) : (
            <div className="space-y-3">
              {visibleHistory.map((item) => (
                <div
                  key={item.id}
                  className="p-4 rounded-2xl bg-[#F6FAF8] border border-emerald-100 flex flex-col sm:flex-row sm:items-start justify-between gap-3"
                >
                  <div className="space-y-1.5 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${
                          item.priority === "URGENT"
                            ? "bg-rose-100 text-rose-800"
                            : item.priority === "IMPORTANT"
                            ? "bg-amber-100 text-amber-800"
                            : "bg-[#ECFDF5] text-[#059669]"
                        }`}
                      >
                        {humanizeStatus(item.priority || "NORMAL", isRtl)}
                      </span>
                      <span className="px-2.5 py-0.5 rounded-full bg-white border border-emerald-200 text-xs font-semibold text-[#052E2B]">
                        {humanizeStatus(item.audience, isRtl)}
                        {item.class_name ? ` · ${item.class_name}` : ""}
                      </span>
                      <span className="text-xs text-[#5B6B66] tabular-nums">
                        {new Date(item.created_at).toLocaleDateString(
                          isRtl ? "ur-PK" : "en-US",
                          { month: "short", day: "numeric", year: "numeric" }
                        )}
                      </span>
                    </div>
                    <p className="text-sm font-bold text-[#052E2B]">{item.title}</p>
                    <p className="text-xs text-[#5B6B66] leading-relaxed">{item.content}</p>
                    <p className="text-xs font-medium text-[#059669] tabular-nums">
                      {isRtl
                        ? `وصول کنندگان: ${item.recipients_count || 0}`
                        : `Sent to ${item.recipients_count || 0} recipients`}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => setDeleteTarget(item)}
                    aria-label="Delete announcement"
                    className="min-h-[44px] min-w-[44px] rounded-full bg-white hover:bg-rose-50 border border-emerald-100 text-[#5B6B66] hover:text-rose-700 flex items-center justify-center flex-shrink-0 cursor-pointer self-end sm:self-start"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}

              {sortedHistory.length > PAGE_SIZE && (
                <PaginationControls
                  currentPage={safePage}
                  totalItems={sortedHistory.length}
                  pageSize={PAGE_SIZE}
                  onPageChange={setPage}
                />
              )}
            </div>
          )}
        </SectionCard>
      </Reveal>

      <ConfirmDialog
        open={confirmBroadcastOpen}
        title={isRtl ? "اعلان کی تصدیق کریں" : "Confirm broadcast"}
        message={
          isRtl
            ? `کیا آپ "${title}" کو ${liveRecipientCount} افراد (${humanizeStatus(audience, true)}) تک بھیجنا چاہتے ہیں؟`
            : `Send "${title}" (${humanizeStatus(priority, false)}) to ${liveRecipientCount} ${humanizeStatus(audience, false).toLowerCase()} recipients?`
        }
        confirmLabel={isRtl ? "ابھی بھیجیں" : "Broadcast now"}
        cancelLabel={isRtl ? "واپس ترمیم" : "Back to edit"}
        onConfirm={handleConfirmSend}
        onCancel={() => setConfirmBroadcastOpen(false)}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title={isRtl ? "اعلان حذف کریں؟" : "Delete announcement?"}
        message={
          deleteTarget
            ? isRtl
              ? `کیا آپ واقعی "${deleteTarget.title}" کو حذف کرنا چاہتے ہیں؟`
              : `Delete "${deleteTarget.title}" from campus notice board?`
            : ""
        }
        confirmLabel={isRtl ? "حذف کریں" : "Delete"}
        cancelLabel={isRtl ? "منسوخ" : "Cancel"}
        tone="danger"
        onConfirm={handleDeleteExecute}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
