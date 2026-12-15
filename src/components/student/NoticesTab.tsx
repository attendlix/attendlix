"use client";

import React, { useMemo, useState } from "react";
import {
  Megaphone,
  Search,
  CheckCheck,
  Check,
  AlertTriangle,
  ChevronDown,
  Paperclip,
  Info,
} from "lucide-react";
import { Announcement, Student, User } from "@/lib/types";
import { markAllItemsAsRead, markItemAsRead } from "@/lib/store";
import { useLanguage } from "@/context/LanguageContext";
import {
  EmptyState,
  Eyebrow,
  Reveal,
  SectionCard,
  SlidingTabs,
} from "@/components/principal/ui";
import { formatPkDate } from "@/lib/studentData";

interface NoticesTabProps {
  user: User;
  student: Student;
  announcements: Announcement[];
  readAnnouncementIds: string[];
  onReadStateChanged: (nextReadIds: string[]) => void;
  onShowToast: (message: string) => void;
}

const ACK_KEY_PREFIX = "attendlix_parent_notice_ack_";

export default function NoticesTab({
  user,
  student,
  announcements,
  readAnnouncementIds,
  onReadStateChanged,
  onShowToast,
}: NoticesTabProps) {
  const { isRtl } = useLanguage();
  const [filter, setFilter] = useState<"ALL" | "URGENT" | "UNREAD">("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});
  const [attachNoticeId, setAttachNoticeId] = useState<string | null>(null);
  const [ackIds, setAckIds] = useState<string[]>(() => {
    if (typeof window === "undefined") return [];
    try {
      const raw = window.localStorage.getItem(`${ACK_KEY_PREFIX}${user.school_id}_${student.id}`);
      return raw ? (JSON.parse(raw) as string[]) : [];
    } catch {
      return [];
    }
  });

  const readerId = student.id || user.id;
  const readSet = useMemo(() => new Set(readAnnouncementIds), [readAnnouncementIds]);
  const unreadIds = useMemo(
    () => announcements.filter((a) => !readSet.has(a.id)).map((a) => a.id),
    [announcements, readSet]
  );

  // URGENT pinned first, then newest first
  const filteredNotices = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return [...announcements]
      .filter((a) => {
        if (filter === "URGENT" && a.priority !== "URGENT") return false;
        if (filter === "UNREAD" && readSet.has(a.id)) return false;
        if (!q) return true;
        return a.title.toLowerCase().includes(q) || a.content.toLowerCase().includes(q);
      })
      .sort((a, b) => {
        const aUrg = a.priority === "URGENT" ? 1 : 0;
        const bUrg = b.priority === "URGENT" ? 1 : 0;
        if (aUrg !== bUrg) return bUrg - aUrg;
        return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
      });
  }, [announcements, filter, readSet, searchQuery]);

  const handleMarkRead = (id: string) => {
    if (readSet.has(id)) return;
    const next = markItemAsRead(user.school_id, readerId, "ANNOUNCEMENT", id);
    onReadStateChanged(next);
  };

  const handleMarkAllRead = () => {
    if (unreadIds.length === 0) return;
    const next = markAllItemsAsRead(user.school_id, readerId, "ANNOUNCEMENT", unreadIds);
    onReadStateChanged(next);
    onShowToast(isRtl ? "تمام اطلاعات پڑھی گئیں ✓" : "All notices marked read ✓");
  };

  const handleAcknowledge = (id: string) => {
    const next = ackIds.includes(id) ? ackIds : [...ackIds, id];
    setAckIds(next);
    if (typeof window !== "undefined") {
      try {
        window.localStorage.setItem(
          `${ACK_KEY_PREFIX}${user.school_id}_${student.id}`,
          JSON.stringify(next)
        );
      } catch {
        // Ignore
      }
    }
    handleMarkRead(id);
    onShowToast(isRtl ? "اطلاع کی تصدیق ہو گئی ✓" : "Notice acknowledged ✓");
  };

  const audienceChip = (aud: Announcement["audience"], className?: string) => {
    if (aud === "ALL") return isRtl ? "پورا اسکول" : "All School";
    if (aud === "PARENTS") return isRtl ? "والدین" : "Parents";
    if (aud === "CLASS") return className || (isRtl ? "کلاس" : "Class");
    return isRtl ? "اسکول" : "Campus";
  };

  return (
    <div className="space-y-4 sm:space-y-5">
      {/* Header */}
      <Reveal index={0}>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <Eyebrow className="mb-1">
              {isRtl ? "اسکول سرکلرز اور اعلانات" : "SCHOOL CIRCULARS"}
            </Eyebrow>
            <h1 className="text-2xl font-extrabold text-[#052E2B]">
              {isRtl ? "اسکول اطلاعات" : "Notices"}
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

      {/* Filter Tabs + Search */}
      <Reveal index={1}>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <SlidingTabs
            layoutId="studentNoticesFilterTabs"
            value={filter}
            onChange={setFilter}
            options={[
              { value: "ALL", label: isRtl ? "تمام" : "All", count: announcements.length },
              {
                value: "URGENT",
                label: isRtl ? "فوری" : "Urgent",
                count: announcements.filter((a) => a.priority === "URGENT").length,
              },
              { value: "UNREAD", label: isRtl ? "نئی" : "Unread", count: unreadIds.length },
            ]}
          />

          <div className="relative flex-1 sm:max-w-xs">
            <Search className="w-4 h-4 text-[#5B6B66] absolute start-4 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={isRtl ? "اطلاعات تلاش کریں…" : "Search notices…"}
              className="w-full ps-11 pe-4 py-2.5 min-h-[48px] rounded-full bg-white border border-emerald-100 focus:border-[#059669] focus:outline-none text-sm"
            />
          </div>
        </div>
      </Reveal>

      {/* Notices List */}
      {filteredNotices.length === 0 ? (
        <EmptyState
          icon={<Megaphone className="w-6 h-6" />}
          title={isRtl ? "کوئی اطلاع نہیں ملی" : "No notices found"}
          description={
            filter === "UNREAD"
              ? isRtl
                ? "آپ اسکول کی تمام اطلاعات پڑھ چکے ہیں۔"
                : "You have read every school notice."
              : isRtl
              ? "تلاش یا فلٹر تبدیل کر کے دوبارہ کوشش کریں۔"
              : "Try clearing your search or switching filters."
          }
          actionLabel={filter !== "ALL" || searchQuery ? (isRtl ? "سب دکھائیں" : "Show All") : undefined}
          onAction={() => {
            setFilter("ALL");
            setSearchQuery("");
          }}
        />
      ) : (
        <div className="space-y-3">
          {filteredNotices.map((ann) => {
            const isUrgent = ann.priority === "URGENT";
            const isUnread = !readSet.has(ann.id);
            const isAck = ackIds.includes(ann.id);
            const isLong = ann.content.length > 150;
            const isExpanded = Boolean(expandedIds[ann.id]);
            const needsAck =
              isUrgent ||
              ann.priority === "IMPORTANT" ||
              ann.title.toLowerCase().includes("ptm") ||
              ann.title.toLowerCase().includes("meeting");

            return (
              <SectionCard
                key={ann.id}
                padding="p-4 sm:p-5"
                className={`${
                  isUrgent
                    ? "border-s-4 border-s-rose-500 bg-rose-50/25"
                    : isUnread
                    ? "bg-[#ECFDF5]/45 border-emerald-200"
                    : "bg-white border-emerald-100/80"
                }`}
              >
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      {isUnread && (
                        <span
                          className="w-2.5 h-2.5 rounded-full bg-[#059669]"
                          title={isRtl ? "نیا" : "Unread"}
                        />
                      )}
                      {isUrgent && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-rose-100 border border-rose-200 text-rose-800 text-[11px] font-extrabold">
                          <AlertTriangle className="w-3 h-3" />
                          <span>{isRtl ? "فوری • پن شدہ" : "Urgent • Pinned"}</span>
                        </span>
                      )}
                      <span className="px-2.5 py-0.5 rounded-full bg-[#ECFDF5] border border-emerald-200 text-[#059669] text-[11px] font-bold">
                        {audienceChip(ann.audience, ann.class_name)}
                      </span>
                    </div>

                    <span className="text-xs text-[#5B6B66]">
                      {formatPkDate(ann.created_at, isRtl)}
                    </span>
                  </div>

                  <h2
                    className={`text-base sm:text-lg ${
                      isUnread ? "font-extrabold text-[#052E2B]" : "font-bold text-[#052E2B]/80"
                    }`}
                  >
                    {ann.title}
                  </h2>

                  <p
                    className={`text-sm text-[#5B6B66] leading-relaxed ${
                      isLong && !isExpanded ? "line-clamp-2" : ""
                    }`}
                  >
                    {ann.content}
                  </p>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                    <div className="flex flex-wrap items-center gap-2">
                      {isLong && (
                        <button
                          type="button"
                          onClick={() =>
                            setExpandedIds((p) => ({ ...p, [ann.id]: !p[ann.id] }))
                          }
                          className="px-3 py-1.5 min-h-[40px] rounded-full bg-[#F6FAF8] hover:bg-[#ECFDF5] text-xs font-bold text-[#052E2B] inline-flex items-center gap-1 cursor-pointer"
                        >
                          <span>
                            {isExpanded
                              ? isRtl
                                ? "کم دکھائیں"
                                : "Show less"
                              : isRtl
                              ? "مزید پڑھیں"
                              : "Read more"}
                          </span>
                          <ChevronDown
                            className={`w-3.5 h-3.5 transition-transform ${
                              isExpanded ? "rotate-180" : ""
                            }`}
                          />
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() =>
                          setAttachNoticeId((p) => (p === ann.id ? null : ann.id))
                        }
                        className="px-3 py-1.5 min-h-[40px] rounded-full text-xs font-semibold text-[#5B6B66] hover:text-[#052E2B] inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Paperclip className="w-3.5 h-3.5" />
                        <span>{isRtl ? "منسلک فائل" : "Attachment"}</span>
                      </button>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {needsAck && (
                        <button
                          type="button"
                          onClick={() => handleAcknowledge(ann.id)}
                          disabled={isAck}
                          className={`px-3.5 py-2 min-h-[44px] rounded-full border text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer ${
                            isAck
                              ? "bg-[#ECFDF5] border-emerald-200 text-[#059669]"
                              : "bg-[#059669] hover:bg-[#047857] border-[#059669] text-white"
                          }`}
                        >
                          <Check className="w-3.5 h-3.5" />
                          <span>
                            {isAck
                              ? isRtl
                                ? "تصدیق شدہ ✓"
                                : "Acknowledged ✓"
                              : isRtl
                              ? "پڑھ کر تصدیق کریں"
                              : "Acknowledge"}
                          </span>
                        </button>
                      )}

                      {/* Quiet text-button for Mark read (NO red button) */}
                      {isUnread && (
                        <button
                          type="button"
                          onClick={() => handleMarkRead(ann.id)}
                          className="px-3 py-2 min-h-[44px] rounded-full text-xs font-bold text-[#059669] hover:bg-[#ECFDF5] transition-colors cursor-pointer"
                        >
                          {isRtl ? "پڑھ لیا" : "Mark read"}
                        </button>
                      )}
                    </div>
                  </div>

                  {attachNoticeId === ann.id && (
                    <div className="p-2.5 rounded-2xl bg-amber-50 border border-amber-200 text-xs text-amber-950 flex items-center gap-2">
                      <Info className="w-4 h-4 text-amber-700 flex-shrink-0" />
                      <span>
                        {isRtl
                          ? "اس اطلاع کے ساتھ کوئی منسلک فائل نہیں (فائل اٹیچمنٹ جلد دستیاب ہوگی)۔"
                          : "No files attached — circular attachments are coming soon."}
                      </span>
                    </div>
                  )}
                </div>
              </SectionCard>
            );
          })}
        </div>
      )}
    </div>
  );
}
