"use client";

import React, { useMemo, useState } from "react";
import {
  Megaphone,
  Search,
  CheckCheck,
  CheckCircle2,
  AlertTriangle,
  ChevronDown,
} from "lucide-react";
import { Announcement, User } from "@/lib/types";
import { markAllItemsAsRead, markItemAsRead } from "@/lib/store";
import { useLanguage } from "@/context/LanguageContext";
import {
  EmptyState,
  Eyebrow,
  Reveal,
  SectionCard,
  SlidingTabs,
} from "@/components/principal/ui";

interface AnnouncementsTabProps {
  user: User;
  announcements: Announcement[];
  readAnnouncementIds: string[];
  onReadStateChanged: (nextReadIds: string[]) => void;
  onShowToast: (message: string) => void;
}

function normalizeAudienceLabel(aud: Announcement["audience"], isRtl: boolean, className?: string) {
  if (aud === "ALL") return isRtl ? "پورا اسکول" : "All Campus";
  if (aud === "STAFF" || aud === "TEACHERS") return isRtl ? "اساتذہ و عملہ" : "Teachers & Staff";
  if (aud === "PARENTS") return isRtl ? "والدین" : "Parents";
  if (aud === "CLASS") return className ? `${className}` : isRtl ? "منتخب کلاس" : "Specific Class";
  return aud;
}

export default function AnnouncementsTab({
  user,
  announcements,
  readAnnouncementIds,
  onReadStateChanged,
  onShowToast,
}: AnnouncementsTabProps) {
  const { isRtl } = useLanguage();
  const [filter, setFilter] = useState<"ALL" | "URGENT" | "UNREAD">("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});

  const readSet = useMemo(() => new Set(readAnnouncementIds), [readAnnouncementIds]);
  const unreadIds = useMemo(
    () => announcements.filter((a) => !readSet.has(a.id)).map((a) => a.id),
    [announcements, readSet]
  );

  // Pin URGENT announcements first, then sort newest first
  const filteredAnnouncements = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return [...announcements]
      .filter((a) => {
        if (filter === "URGENT" && a.priority !== "URGENT") return false;
        if (filter === "UNREAD" && readSet.has(a.id)) return false;
        if (!q) return true;
        return (
          a.title.toLowerCase().includes(q) ||
          a.content.toLowerCase().includes(q)
        );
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
    const next = markItemAsRead(user.school_id, user.id, "ANNOUNCEMENT", id);
    onReadStateChanged(next);
  };

  const handleMarkAllRead = () => {
    if (unreadIds.length === 0) return;
    const next = markAllItemsAsRead(user.school_id, user.id, "ANNOUNCEMENT", unreadIds);
    onReadStateChanged(next);
    onShowToast(
      isRtl ? "تمام اعلانات پڑھے ہوئے نشان زد کر دیے گئے ✓" : "All announcements marked read ✓"
    );
  };

  return (
    <div className="space-y-4 sm:space-y-5">
      {/* Header */}
      <Reveal index={0}>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <Eyebrow className="mb-1">
              {isRtl ? "پرنسپل سرکلرز (صرف مطالعہ)" : "SCHOOL NOTICES (READ ONLY)"}
            </Eyebrow>
            <h1 className="text-2xl font-extrabold text-[#052E2B]">
              {isRtl ? "اسکول اعلانات" : "Announcements"}
            </h1>
          </div>

          {unreadIds.length > 0 && (
            <button
              type="button"
              onClick={handleMarkAllRead}
              className="w-full sm:w-auto px-4 py-2.5 min-h-[48px] rounded-full bg-[#ECFDF5] hover:bg-emerald-100 border border-emerald-200 text-xs font-bold text-[#059669] inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <CheckCheck className="w-4 h-4" />
              <span>
                {isRtl
                  ? `سب پڑھے ہوئے نشان زد کریں (${unreadIds.length})`
                  : `Mark all read (${unreadIds.length})`}
              </span>
            </button>
          )}
        </div>
      </Reveal>

      {/* Search + Sliding Filter */}
      <Reveal index={1}>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <SlidingTabs
            layoutId="teacherAnnouncementTabs"
            value={filter}
            onChange={setFilter}
            options={[
              { value: "ALL", label: isRtl ? "تمام" : "All", count: announcements.length },
              {
                value: "URGENT",
                label: isRtl ? "فوری" : "Urgent",
                count: announcements.filter((a) => a.priority === "URGENT").length,
              },
              { value: "UNREAD", label: isRtl ? "نئے" : "Unread", count: unreadIds.length },
            ]}
          />

          <div className="relative flex-1 sm:max-w-xs">
            <Search className="w-4 h-4 text-[#5B6B66] absolute start-4 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={isRtl ? "اعلانات تلاش کریں…" : "Search notices…"}
              className="w-full ps-11 pe-4 py-2.5 min-h-[48px] rounded-full bg-white border border-emerald-100 focus:border-[#059669] focus:outline-none text-sm text-[#052E2B]"
            />
          </div>
        </div>
      </Reveal>

      {/* Announcements List */}
      {filteredAnnouncements.length === 0 ? (
        <EmptyState
          icon={<Megaphone className="w-6 h-6" />}
          title={isRtl ? "کوئی اعلان نہیں ملا" : "No announcements match"}
          description={
            filter === "UNREAD"
              ? isRtl
                ? "آپ تمام اسکول اعلانات پڑھ چکے ہیں۔"
                : "You have read every school notice."
              : isRtl
              ? "تلاش کا لفظ یا فلٹر تبدیل کر کے دیکھیں۔"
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
          {filteredAnnouncements.map((ann) => {
            const isUrgent = ann.priority === "URGENT";
            const isUnread = !readSet.has(ann.id);
            const isLong = ann.content.length > 150;
            const isExpanded = Boolean(expandedIds[ann.id]);

            return (
              <SectionCard
                key={ann.id}
                padding="p-4 sm:p-5"
                className={`${isUrgent ? "border-s-4 border-s-amber-500 bg-amber-50/35" : ""} ${
                  isUnread ? "ring-1 ring-[#059669]/20" : ""
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      {isUnread && (
                        <span
                          className="w-2.5 h-2.5 rounded-full bg-[#059669] flex-shrink-0"
                          title={isRtl ? "نیا اعلان" : "Unread"}
                        />
                      )}
                      {isUrgent && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-100 border border-amber-300 text-amber-950 text-[11px] font-extrabold">
                          <AlertTriangle className="w-3 h-3" />
                          <span>{isRtl ? "فوری • پن شدہ" : "URGENT • Pinned"}</span>
                        </span>
                      )}
                      {ann.priority === "IMPORTANT" && (
                        <span className="px-2.5 py-0.5 rounded-full bg-[#ECFDF5] border border-emerald-200 text-[#059669] text-[11px] font-bold">
                          {isRtl ? "اہم" : "Important"}
                        </span>
                      )}
                      <span className="px-2.5 py-0.5 rounded-full bg-[#F6FAF8] border border-emerald-100 text-[#5B6B66] text-[11px] font-semibold">
                        {normalizeAudienceLabel(ann.audience, isRtl, ann.class_name)}
                      </span>
                    </div>

                    <h2 className="text-base sm:text-lg font-extrabold text-[#052E2B]">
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
                      <span className="text-xs text-[#5B6B66]">
                        {new Date(ann.created_at).toLocaleDateString(
                          isRtl ? "ur-PK" : "en-PK",
                          { day: "numeric", month: "short", year: "numeric" }
                        )}
                      </span>

                      <div className="flex items-center gap-2">
                        {isLong && (
                          <button
                            type="button"
                            onClick={() =>
                              setExpandedIds((prev) => ({
                                ...prev,
                                [ann.id]: !prev[ann.id],
                              }))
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

                        {isUnread ? (
                          <button
                            type="button"
                            onClick={() => handleMarkRead(ann.id)}
                            className="px-3.5 py-1.5 min-h-[40px] rounded-full bg-[#059669] hover:bg-[#047857] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>{isRtl ? "پڑھ لیا ✓" : "Mark read"}</span>
                          </button>
                        ) : (
                          <span className="text-xs font-semibold text-[#059669] inline-flex items-center gap-1 px-2">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>{isRtl ? "پڑھا ہوا" : "Read"}</span>
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </SectionCard>
            );
          })}
        </div>
      )}
    </div>
  );
}
