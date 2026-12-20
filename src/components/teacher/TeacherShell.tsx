"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import {
  Sun,
  CalendarCheck,
  Clock,
  BookOpen,
  Award,
  MessageSquare,
  Megaphone,
  UserCog,
  Bell,
  LogOut,
  ChevronDown,
  Globe,
  MoreHorizontal,
  Wifi,
  WifiOff,
  RefreshCw,
  CheckCircle2,
  X,
} from "lucide-react";
import { useLanguage } from "@/context/LanguageContext";
import { useNotifications } from "@/context/NotificationContext";
import NotificationDropdown from "@/components/NotificationDropdown";
import { AppNotification, School, User } from "@/lib/types";
import { EMERALD_EASE, ModalShell, getInitials } from "@/components/principal/ui";
import { useSidebarAutoScroll } from "@/components/shared/useSidebarNavigation";
import {
  TeacherTabKey,
  TeacherTextSize,
  isDemoTeacherAccount,
} from "@/lib/teacherData";

export interface TeacherNavCounts {
  pendingRollCalls: number;
  pendingMarks: number;
  unreadChat: number;
  unreadAnnouncements: number;
}

interface TeacherShellProps {
  activeTab: TeacherTabKey;
  onTabChange: (tab: TeacherTabKey) => void;
  user: User | null;
  school: School | null;
  navCounts: TeacherNavCounts;
  isOnline: boolean;
  onToggleDemoOffline?: () => void;
  offlineBatchCount: number;
  offlineRecordCount: number;
  lastSyncedAtLabel?: string | null;
  onSyncNow: () => void;
  isSyncing: boolean;
  textSize?: TeacherTextSize;
  onSelectNotification?: (notif: AppNotification) => void;
  onLogout: () => void;
  children: React.ReactNode;
}

interface NavGroup {
  groupLabel: string;
  groupLabelUr: string;
  items: {
    id: TeacherTabKey;
    label: string;
    labelUr: string;
    icon: React.ComponentType<{ className?: string }>;
    badge?: number;
    badgeTone?: "amber" | "rose" | "emerald";
  }[];
}

export default function TeacherShell({
  activeTab,
  onTabChange,
  user,
  school,
  navCounts,
  isOnline,
  onToggleDemoOffline,
  offlineBatchCount,
  offlineRecordCount,
  lastSyncedAtLabel,
  onSyncNow,
  isSyncing,
  textSize = "comfortable",
  onSelectNotification,
  onLogout,
  children,
}: TeacherShellProps) {
  const { lang, setLang, isRtl } = useLanguage();
  const { unreadCount, isBellOpen, setIsBellOpen, setUserContext } = useNotifications();
  const prefersReduced = useReducedMotion();

  const [moreSheetOpen, setMoreSheetOpen] = useState(false);
  const [avatarMenuOpen, setAvatarMenuOpen] = useState(false);
  const [syncModalOpen, setSyncModalOpen] = useState(false);

  const bellContainerRef = useRef<HTMLDivElement>(null);
  const avatarMenuRef = useRef<HTMLDivElement>(null);
  const desktopNavRef = useRef<HTMLElement>(null);

  useSidebarAutoScroll(desktopNavRef, "teacher-desktop", activeTab, true);

  const isDemoMode = isDemoTeacherAccount(user);

  // Keep NotificationContext synced with logged-in teacher
  useEffect(() => {
    if (user) setUserContext(user);
  }, [user, setUserContext]);

  // Outside click for avatar menu
  useEffect(() => {
    if (!avatarMenuOpen) return;
    const onDown = (e: MouseEvent) => {
      if (avatarMenuRef.current && !avatarMenuRef.current.contains(e.target as Node)) {
        setAvatarMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [avatarMenuOpen]);

  // Outside click for bell
  useEffect(() => {
    if (!isBellOpen) return;
    const onDown = (e: MouseEvent) => {
      if (bellContainerRef.current && !bellContainerRef.current.contains(e.target as Node)) {
        setIsBellOpen(false);
      }
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [isBellOpen, setIsBellOpen]);

  const navGroups: NavGroup[] = [
    {
      groupLabel: "TODAY",
      groupLabelUr: "آج",
      items: [
        { id: "overview", label: "Today", labelUr: "آج", icon: Sun },
        {
          id: "attendance",
          label: "Attendance",
          labelUr: "حاضری",
          icon: CalendarCheck,
          badge: navCounts.pendingRollCalls,
          badgeTone: "amber",
        },
        { id: "timetable", label: "My Schedule", labelUr: "میرا ٹائم ٹیبل", icon: Clock },
      ],
    },
    {
      groupLabel: "CLASSROOM",
      groupLabelUr: "کلاس روم",
      items: [
        { id: "homework", label: "Homework Diary", labelUr: "ہوم ورک ڈائری", icon: BookOpen },
        {
          id: "exams",
          label: "Exam Marks",
          labelUr: "امتحانی نمبرات",
          icon: Award,
          badge: navCounts.pendingMarks,
          badgeTone: "amber",
        },
      ],
    },
    {
      groupLabel: "COMMUNICATION",
      groupLabelUr: "رابطہ",
      items: [
        {
          id: "messages",
          label: "Teacher Chat",
          labelUr: "والدین سے چیٹ",
          icon: MessageSquare,
          badge: navCounts.unreadChat,
          badgeTone: "emerald",
        },
        {
          id: "announcements",
          label: "Announcements",
          labelUr: "اعلانات",
          icon: Megaphone,
          badge: navCounts.unreadAnnouncements,
          badgeTone: "rose",
        },
      ],
    },
    {
      groupLabel: "ME",
      groupLabelUr: "میری پروفائل",
      items: [
        { id: "settings", label: "Personal Settings", labelUr: "ذاتی ترتیبات", icon: UserCog },
      ],
    },
  ];

  const allItems = navGroups.flatMap((g) => g.items);
  const currentNavItem = allItems.find((i) => i.id === activeTab) || allItems[0];

  const displayName = (user?.name || "").trim() || (isRtl ? "استاد" : "Teacher");
  const userInitials = getInitials(displayName);
  const schoolInitials = getInitials(school?.name || "School");

  const hasOfflinePending = !isOnline || offlineRecordCount > 0 || offlineBatchCount > 0;
  const savedCountForChip = offlineRecordCount > 0 ? offlineRecordCount : offlineBatchCount;

  const syncChipTextEn = !isOnline
    ? savedCountForChip > 0
      ? `Offline • ${savedCountForChip} saved on phone, will sync`
      : "Offline • Will sync when online"
    : offlineRecordCount > 0
    ? `Online • ${offlineRecordCount} waiting to sync`
    : "Online • All saved";

  const syncChipTextUr = !isOnline
    ? savedCountForChip > 0
      ? `آف لائن • ${savedCountForChip} فون میں محفوظ، سنک ہوگا`
      : "آف لائن • آن لائن ہونے پر سنک ہوگا"
    : offlineRecordCount > 0
    ? `آن لائن • ${offlineRecordCount} سنک کے منتظر`
    : "آن لائن • سب محفوظ";

  const syncChipCompactEn = !isOnline
    ? savedCountForChip > 0
      ? `Offline (${savedCountForChip})`
      : "Offline"
    : offlineRecordCount > 0
    ? `Sync (${offlineRecordCount})`
    : "Saved";

  const syncChipCompactUr = !isOnline
    ? savedCountForChip > 0
      ? `آف لائن (${savedCountForChip})`
      : "آف لائن"
    : offlineRecordCount > 0
    ? `سنک (${offlineRecordCount})`
    : "محفوظ";

  const moreDrawerTabs: TeacherTabKey[] = ["timetable", "exams", "announcements", "settings"];
  const moreHasBadge =
    navCounts.pendingMarks + navCounts.unreadAnnouncements > 0;

  return (
    <div
      className={`min-h-screen bg-[#F6FAF8] text-[#052E2B] flex flex-col md:flex-row selection:bg-[#ECFDF5] selection:text-[#052E2B] overflow-x-clip ${
        textSize === "large" ? "attendlix-text-large" : ""
      }`}
    >
      {/* Desktop Deep Emerald Sidebar */}
      <aside className="hidden md:flex fixed inset-y-0 start-0 w-[264px] bg-[#052E2B] text-white flex-col justify-between z-30 border-e border-emerald-900/60 shadow-[8px_0_32px_rgba(5,46,43,0.12)]">
        {/* Clean School Crest Header — NO raw database ID */}
        <div className="px-4 pt-5 pb-4 border-b border-emerald-800/60 flex-shrink-0">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.12em] text-emerald-300/90 hover:text-white mb-4 transition-colors"
          >
            <span className="w-2 h-2 rounded-full bg-[#10B981]" />
            <span>Attendlix</span>
          </Link>

          <div className="flex items-center gap-3 p-3 rounded-2xl bg-white/8 border border-emerald-700/40">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#10B981] to-[#059669] text-white font-bold text-sm flex items-center justify-center flex-shrink-0 shadow-sm">
              {schoolInitials}
            </div>
            <div className="min-w-0">
              <p dir="auto" className="text-sm font-bold text-white truncate leading-snug">
                {school?.name || (isRtl ? "اسکول پورٹل" : "School Portal")}
              </p>
              <p dir="auto" className="text-xs text-emerald-200/80 truncate">
                {school?.city || (isRtl ? "پاکستان" : "Pakistan")}
              </p>
            </div>
          </div>
        </div>

        {/* Grouped Navigation */}
        <nav
          ref={desktopNavRef}
          className="flex-1 min-h-0 overflow-y-auto sidebar-scroll px-3 py-4 pb-6 space-y-5"
          aria-label="Teacher navigation"
        >
          {navGroups.map((group) => (
            <div key={group.groupLabel}>
              <p className="px-3 mb-2 text-[11px] font-bold uppercase tracking-[0.1em] text-emerald-300/75">
                {isRtl ? group.groupLabelUr : group.groupLabel}
              </p>
              <ul className="space-y-1">
                {group.items.map((item) => {
                  const Icon = item.icon;
                  const isActive = activeTab === item.id;
                  const showBadge = typeof item.badge === "number" && item.badge > 0;
                  return (
                    <li key={item.id}>
                      <button
                        type="button"
                        data-active-nav={isActive ? "true" : "false"}
                        onClick={() => onTabChange(item.id)}
                        className={`relative scroll-my-3 w-full flex items-center justify-between gap-2.5 px-3.5 py-2.5 min-h-[48px] rounded-full text-sm font-medium transition-colors cursor-pointer ${
                          isActive
                            ? "text-white font-semibold"
                            : "text-emerald-100/80 hover:text-white hover:bg-white/6"
                        }`}
                      >
                        {isActive && (
                          <motion.span
                            layoutId="teacherSidebarActivePill"
                            transition={
                              prefersReduced
                                ? { duration: 0 }
                                : { type: "spring", stiffness: 420, damping: 34 }
                            }
                            className="absolute inset-0 rounded-full bg-gradient-to-r from-[#059669] to-[#10B981]/90 shadow-md z-0"
                          />
                        )}
                        <span className="relative z-10 flex items-center gap-3 min-w-0">
                          <Icon className="w-4 h-4 flex-shrink-0" />
                          <span className="truncate">
                            {isRtl ? item.labelUr : item.label}
                          </span>
                        </span>
                        {showBadge && (
                          <span
                            className={`relative z-10 px-2 py-0.5 rounded-full text-xs font-bold tabular-nums flex-shrink-0 ${
                              isActive
                                ? "bg-white/20 text-white"
                                : item.badgeTone === "rose"
                                ? "bg-rose-500/90 text-white"
                                : item.badgeTone === "amber"
                                ? "bg-amber-400 text-[#052E2B]"
                                : "bg-[#10B981] text-[#052E2B]"
                            }`}
                          >
                            {item.badge}
                          </span>
                        )}
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </nav>

        {/* Bottom Sign Out */}
        <div className="p-3 border-t border-emerald-800/60 flex-shrink-0">
          <button
            type="button"
            onClick={onLogout}
            className="w-full flex items-center gap-3 px-4 py-2.5 min-h-[48px] rounded-full text-sm font-medium text-emerald-100/85 hover:text-white hover:bg-white/8 transition-colors cursor-pointer"
          >
            <LogOut className="w-4 h-4 text-emerald-300" />
            <span>{isRtl ? "سائن آؤٹ" : "Sign Out"}</span>
          </button>
        </div>
      </aside>

      {/* Main Content Shell */}
      <div className="flex-1 flex flex-col min-w-0 md:ps-[264px] pb-24 md:pb-10">
        {/* Compact Sticky Top Bar */}
        <header className="sticky top-0 z-20 bg-[#F6FAF8]/95 backdrop-blur-md border-b border-emerald-100 px-3 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-2">
          {/* Left: School name on mobile, active page on desktop */}
          <div className="flex items-center gap-2 min-w-0 flex-1 overflow-hidden">
            <div className="hidden sm:flex md:hidden w-8 h-8 rounded-xl bg-gradient-to-br from-[#059669] to-[#052E2B] text-white font-bold text-xs items-center justify-center flex-shrink-0">
              {schoolInitials}
            </div>
            <div className="min-w-0 flex-1">
              <p dir="auto" className="md:hidden text-xs sm:text-sm font-bold text-[#052E2B] truncate">
                {school?.name || (isRtl ? "اسکول پورٹل" : "School Portal")}
              </p>
              <p className="hidden md:block text-sm font-bold text-[#052E2B] truncate">
                {isRtl ? currentNavItem.labelUr : currentNavItem.label}
              </p>
            </div>
          </div>

          {/* Right: Persistent Sync Chip, Notification Bell, EN/اردو Segmented Toggle, Avatar Dropdown */}
          <div className="flex items-center gap-1 sm:gap-2.5 flex-shrink-0">
            {/* Persistent Sync Chip */}
            <button
              type="button"
              onClick={() => setSyncModalOpen(true)}
              aria-label={isRtl ? syncChipTextUr : syncChipTextEn}
              className={`inline-flex items-center gap-1.5 px-2.5 sm:px-3.5 py-1.5 min-h-[44px] rounded-full text-xs font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
                hasOfflinePending
                  ? "bg-amber-50 border-amber-200 text-amber-900 hover:bg-amber-100"
                  : "bg-[#ECFDF5] border-emerald-200 text-[#059669] hover:bg-emerald-100/70"
              }`}
            >
              {!isOnline ? (
                <WifiOff className="w-3.5 h-3.5 text-amber-700 flex-shrink-0" />
              ) : offlineRecordCount > 0 ? (
                <RefreshCw
                  className={`w-3.5 h-3.5 text-amber-700 flex-shrink-0 ${
                    isSyncing ? "animate-spin" : ""
                  }`}
                />
              ) : (
                <Wifi className="w-3.5 h-3.5 text-[#059669] flex-shrink-0" />
              )}
              <span className="sm:hidden">
                {isRtl ? syncChipCompactUr : syncChipCompactEn}
              </span>
              <span className="hidden sm:inline">
                {isRtl ? syncChipTextUr : syncChipTextEn}
              </span>
            </button>

            {/* Notifications Bell */}
            <div className="relative" ref={bellContainerRef}>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setIsBellOpen(!isBellOpen);
                }}
                aria-label={isRtl ? "اطلاعات" : "Notifications"}
                className="relative w-11 h-11 rounded-full bg-white border border-emerald-100 hover:border-emerald-300 text-[#052E2B] flex items-center justify-center shadow-2xs transition-colors cursor-pointer"
              >
                <Bell className="w-4 h-4 text-[#059669]" />
                {unreadCount > 0 && (
                  <span className="absolute -top-0.5 -end-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-[#059669] text-white text-[11px] font-bold tabular-nums flex items-center justify-center ring-2 ring-[#F6FAF8]">
                    {unreadCount > 9 ? "9+" : unreadCount}
                  </span>
                )}
              </button>
              {isBellOpen && (
                <NotificationDropdown
                  onSelectNotification={onSelectNotification}
                />
              )}
            </div>

            {/* EN / اردو Segmented Control */}
            <div
              className="inline-flex items-center p-0.5 rounded-full bg-white border border-emerald-100 shadow-2xs"
              role="group"
              aria-label={isRtl ? "زبان تبدیل کریں" : "Switch language"}
            >
              <button
                type="button"
                onClick={() => setLang("en")}
                className={`px-2.5 sm:px-3 min-h-[40px] rounded-full text-xs font-bold transition-colors cursor-pointer ${
                  lang === "en"
                    ? "bg-[#059669] text-white"
                    : "text-[#5B6B66] hover:text-[#052E2B]"
                }`}
              >
                EN
              </button>
              <button
                type="button"
                onClick={() => setLang("ur")}
                className={`px-2.5 sm:px-3 min-h-[40px] rounded-full text-xs font-bold transition-colors cursor-pointer ${
                  lang === "ur"
                    ? "bg-[#059669] text-white"
                    : "text-[#5B6B66] hover:text-[#052E2B]"
                }`}
              >
                اردو
              </button>
            </div>

            {/* Avatar Dropdown Menu */}
            <div className="relative" ref={avatarMenuRef}>
              <button
                type="button"
                onClick={() => setAvatarMenuOpen((prev) => !prev)}
                aria-label={isRtl ? "اکاؤنٹ مینو" : "Account menu"}
                aria-expanded={avatarMenuOpen}
                className="flex items-center gap-1.5 p-1 sm:ps-1.5 sm:pe-2.5 min-h-[44px] rounded-full bg-white border border-emerald-100 hover:border-emerald-300 shadow-2xs transition-colors cursor-pointer"
              >
                {user?.avatar_url ? (
                  <img
                    src={user.avatar_url}
                    alt={displayName}
                    className="w-8 h-8 rounded-full object-cover"
                  />
                ) : (
                  <div className="w-8 h-8 rounded-full bg-gradient-to-br from-[#059669] to-[#052E2B] text-white text-xs font-bold flex items-center justify-center">
                    {userInitials}
                  </div>
                )}
                <span className="hidden lg:block text-xs font-semibold text-[#052E2B] max-w-[120px] truncate">
                  {displayName}
                </span>
                <ChevronDown className="hidden sm:block w-3.5 h-3.5 text-[#5B6B66]" />
              </button>

              <AnimatePresence>
                {avatarMenuOpen && (
                  <motion.div
                    initial={prefersReduced ? { opacity: 1 } : { opacity: 0, y: 6, scale: 0.97 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 4, scale: 0.97 }}
                    transition={{ duration: 0.18, ease: EMERALD_EASE }}
                    className="absolute end-0 mt-2 w-56 rounded-3xl bg-white border border-emerald-100 shadow-xl p-2 z-50"
                  >
                    <div className="px-3 py-2.5 border-b border-emerald-50 mb-1">
                      <p className="text-sm font-bold text-[#052E2B] truncate">
                        {displayName}
                      </p>
                      <p className="text-xs text-[#5B6B66] truncate">
                        {isRtl ? "کلاس ٹیچر" : "Teacher"}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setAvatarMenuOpen(false);
                        onTabChange("settings");
                      }}
                      className="w-full flex items-center gap-2.5 px-3 py-2.5 min-h-[48px] rounded-2xl text-sm font-medium text-[#052E2B] hover:bg-[#ECFDF5] transition-colors cursor-pointer"
                    >
                      <UserCog className="w-4 h-4 text-[#059669]" />
                      <span>{isRtl ? "میری پروفائل" : "My Profile"}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setLang(lang === "en" ? "ur" : "en")}
                      className="w-full flex items-center justify-between gap-2.5 px-3 py-2.5 min-h-[48px] rounded-2xl text-sm font-medium text-[#052E2B] hover:bg-[#ECFDF5] transition-colors cursor-pointer"
                    >
                      <span className="flex items-center gap-2.5">
                        <Globe className="w-4 h-4 text-[#059669]" />
                        <span>{isRtl ? "زبان" : "Language"}</span>
                      </span>
                      <span className="px-2.5 py-0.5 rounded-full bg-[#ECFDF5] text-[#059669] text-xs font-bold">
                        {lang === "en" ? "اردو" : "EN"}
                      </span>
                    </button>
                    <div className="my-1 border-t border-emerald-50" />
                    <button
                      type="button"
                      onClick={() => {
                        setAvatarMenuOpen(false);
                        onLogout();
                      }}
                      className="w-full flex items-center gap-2.5 px-3 py-2.5 min-h-[48px] rounded-2xl text-sm font-medium text-rose-700 hover:bg-rose-50 transition-colors cursor-pointer"
                    >
                      <LogOut className="w-4 h-4" />
                      <span>{isRtl ? "سائن آؤٹ" : "Sign Out"}</span>
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </header>

        {/* Main Workspace */}
        <main className="flex-1 w-full max-w-[1280px] mx-auto px-3.5 sm:px-6 lg:px-8 py-5 sm:py-7">
          {children}
        </main>
      </div>

      {/* Mobile Bottom Tab Bar (< 768px) — ≥48px touch targets */}
      <nav
        aria-label={isRtl ? "موبائل نیویگیشن" : "Mobile quick navigation"}
        className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-white/95 backdrop-blur-md border-t border-emerald-100 px-1.5 py-1.5 flex items-center justify-around shadow-[0_-6px_24px_rgba(5,46,43,0.08)]"
      >
        {(
          [
            {
              id: "overview" as TeacherTabKey,
              label: isRtl ? "آج" : "Today",
              icon: Sun,
              badge: 0,
              badgeTone: "emerald" as const,
            },
            {
              id: "attendance" as TeacherTabKey,
              label: isRtl ? "حاضری" : "Attendance",
              icon: CalendarCheck,
              badge: navCounts.pendingRollCalls,
              badgeTone: "amber" as const,
            },
            {
              id: "homework" as TeacherTabKey,
              label: isRtl ? "ہوم ورک" : "Homework",
              icon: BookOpen,
              badge: 0,
              badgeTone: "emerald" as const,
            },
            {
              id: "messages" as TeacherTabKey,
              label: isRtl ? "چیٹ" : "Chat",
              icon: MessageSquare,
              badge: navCounts.unreadChat,
              badgeTone: "emerald" as const,
            },
          ] as {
            id: TeacherTabKey;
            label: string;
            icon: React.ComponentType<{ className?: string }>;
            badge: number;
            badgeTone: "amber" | "emerald";
          }[]
        ).map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onTabChange(tab.id)}
              className={`relative flex-1 flex flex-col items-center justify-center gap-0.5 min-h-[48px] py-1 px-1 rounded-2xl text-[11px] font-semibold transition-colors cursor-pointer ${
                isActive ? "text-[#059669] bg-[#ECFDF5]" : "text-[#5B6B66]"
              }`}
            >
              <Icon className="w-4 h-4" />
              <span className="truncate max-w-[68px]">{tab.label}</span>
              {tab.badge > 0 && (
                <span
                  className={`absolute top-1 end-2 min-w-[16px] h-[16px] px-1 rounded-full text-[10px] font-bold tabular-nums flex items-center justify-center ${
                    tab.badgeTone === "amber"
                      ? "bg-amber-400 text-[#052E2B]"
                      : "bg-[#059669] text-white"
                  }`}
                >
                  {tab.badge > 9 ? "9+" : tab.badge}
                </span>
              )}
            </button>
          );
        })}

        {/* More button */}
        <button
          type="button"
          onClick={() => setMoreSheetOpen(true)}
          className={`relative flex-1 flex flex-col items-center justify-center gap-0.5 min-h-[48px] py-1 px-1 rounded-2xl text-[11px] font-semibold transition-colors cursor-pointer ${
            moreDrawerTabs.includes(activeTab)
              ? "text-[#059669] bg-[#ECFDF5]"
              : "text-[#5B6B66]"
          }`}
        >
          <MoreHorizontal className="w-4 h-4" />
          <span>{isRtl ? "مزید" : "More"}</span>
          {moreHasBadge && (
            <span className="absolute top-1.5 end-3 w-2 h-2 rounded-full bg-amber-500" />
          )}
        </button>
      </nav>

      {/* Mobile "More" Bottom Sheet / Drawer */}
      <AnimatePresence>
        {moreSheetOpen && (
          <div
            className="md:hidden fixed inset-0 z-50 flex items-end bg-[#052E2B]/50 backdrop-blur-xs"
            onClick={() => setMoreSheetOpen(false)}
          >
            <motion.div
              initial={prefersReduced ? { y: 0 } : { y: "100%" }}
              animate={{ y: 0 }}
              exit={prefersReduced ? { opacity: 0 } : { y: "100%" }}
              transition={{ duration: 0.24, ease: EMERALD_EASE }}
              onClick={(e) => e.stopPropagation()}
              className="w-full rounded-t-3xl bg-white border-t border-emerald-100 p-5 space-y-4 shadow-2xl"
            >
              <div className="flex items-center justify-between">
                <p className="text-base font-bold text-[#052E2B]">
                  {isRtl ? "مزید آپشنز" : "More Tools"}
                </p>
                <button
                  type="button"
                  onClick={() => setMoreSheetOpen(false)}
                  aria-label={isRtl ? "بند کریں" : "Close"}
                  className="w-11 h-11 rounded-full bg-[#F6FAF8] text-[#052E2B] flex items-center justify-center cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="space-y-2">
                {allItems
                  .filter((i) => moreDrawerTabs.includes(i.id))
                  .map((item) => {
                    const Icon = item.icon;
                    const isActive = activeTab === item.id;
                    const showBadge = typeof item.badge === "number" && item.badge > 0;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          setMoreSheetOpen(false);
                          onTabChange(item.id);
                        }}
                        className={`w-full flex items-center justify-between gap-3 px-4 py-3 min-h-[48px] rounded-2xl text-sm font-semibold transition-colors cursor-pointer ${
                          isActive
                            ? "bg-[#ECFDF5] text-[#059669] border border-emerald-200"
                            : "bg-[#F6FAF8] text-[#052E2B] hover:bg-[#ECFDF5]/60"
                        }`}
                      >
                        <span className="flex items-center gap-3">
                          <Icon className="w-4 h-4 text-[#059669]" />
                          <span>{isRtl ? item.labelUr : item.label}</span>
                        </span>
                        {showBadge && (
                          <span className="px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-900 text-xs font-bold tabular-nums">
                            {item.badge}
                          </span>
                        )}
                      </button>
                    );
                  })}

                <button
                  type="button"
                  onClick={() => {
                    setMoreSheetOpen(false);
                    onLogout();
                  }}
                  className="w-full flex items-center gap-3 px-4 py-3 min-h-[48px] rounded-2xl text-sm font-semibold text-rose-700 bg-rose-50 hover:bg-rose-100 transition-colors cursor-pointer"
                >
                  <LogOut className="w-4 h-4" />
                  <span>{isRtl ? "سائن آؤٹ" : "Sign Out"}</span>
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Sync Status Details Modal */}
      <ModalShell
        open={syncModalOpen}
        onClose={() => setSyncModalOpen(false)}
        eyebrow={isRtl ? "آف لائن اور سنک اسٹیٹس" : "PHONE STORAGE & SYNC"}
        title={isRtl ? "ڈیٹا سنک کی تفصیل" : "Sync Details"}
        maxWidth="max-w-md"
      >
        <div className="space-y-4">
          <div
            className={`p-4 rounded-2xl border flex items-start gap-3 ${
              hasOfflinePending
                ? "bg-amber-50/80 border-amber-200 text-amber-950"
                : "bg-[#ECFDF5] border-emerald-200 text-[#052E2B]"
            }`}
          >
            {hasOfflinePending ? (
              <WifiOff className="w-5 h-5 text-amber-700 mt-0.5 flex-shrink-0" />
            ) : (
              <CheckCircle2 className="w-5 h-5 text-[#059669] mt-0.5 flex-shrink-0" />
            )}
            <div className="space-y-1">
              <p className="text-sm font-bold">
                {isRtl ? syncChipTextUr : syncChipTextEn}
              </p>
              <p className="text-xs text-[#5B6B66]">
                {offlineRecordCount > 0
                  ? isRtl
                    ? `${offlineBatchCount} کلاس بیچ (${offlineRecordCount} طلبہ کے ریکارڈ) فون پر محفوظ ہیں اور انٹرنیٹ آتے ہی خودکار سنک ہوں گے۔`
                    : `${offlineBatchCount} class batch(es) (${offlineRecordCount} student records) are safely stored on this phone and will sync automatically.`
                  : isRtl
                  ? "تمام حاضری اور کلاس ڈیٹا محفوظ اور اپ ڈیٹ ہے۔"
                  : "All attendance and classroom updates are safely saved."}
              </p>
              {lastSyncedAtLabel && (
                <p className="text-xs text-[#5B6B66]">
                  {isRtl ? "آخری سنک:" : "Last synced:"} {lastSyncedAtLabel}
                </p>
              )}
            </div>
          </div>

          {offlineBatchCount > 0 && isOnline && (
            <button
              type="button"
              disabled={isSyncing}
              onClick={() => {
                onSyncNow();
              }}
              className="w-full px-5 py-3 min-h-[48px] rounded-full bg-[#059669] hover:bg-[#047857] text-white text-sm font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-60"
            >
              <RefreshCw className={`w-4 h-4 ${isSyncing ? "animate-spin" : ""}`} />
              <span>
                {isSyncing
                  ? isRtl
                    ? "سنک ہو رہا ہے…"
                    : "Syncing to cloud…"
                  : isRtl
                  ? `ابھی سنک کریں (${offlineRecordCount})`
                  : `Sync Now (${offlineRecordCount} records)`}
              </span>
            </button>
          )}

          {/* Simulated Offline Toggle — Strictly Demo Mode Only */}
          {isDemoMode && onToggleDemoOffline && (
            <div className="p-4 rounded-2xl bg-[#F6FAF8] border border-emerald-100 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold uppercase tracking-wider text-[#059669]">
                  {isRtl ? "ڈیمو آف لائن ٹیسٹ" : "Demo Mode Simulator"}
                </span>
                <span className="px-2 py-0.5 rounded-full bg-white border border-emerald-200 text-[11px] font-semibold text-[#5B6B66]">
                  {isOnline ? (isRtl ? "آن لائن" : "Online") : isRtl ? "آف لائن" : "Offline"}
                </span>
              </div>
              <p className="text-xs text-[#5B6B66]">
                {isRtl
                  ? "آف لائن حاضری قطار اور دوبارہ سنک کا تجربہ کرنے کے لیے انٹرنیٹ بند یا آن کریں۔"
                  : "Simulate going offline on a low-connectivity campus to test local phone queueing and auto-sync."}
              </p>
              <button
                type="button"
                onClick={onToggleDemoOffline}
                className={`w-full px-4 py-2.5 min-h-[48px] rounded-full text-sm font-semibold border transition-colors cursor-pointer ${
                  isOnline
                    ? "bg-white border-amber-300 text-amber-900 hover:bg-amber-50"
                    : "bg-[#059669] border-[#059669] text-white hover:bg-[#047857]"
                }`}
              >
                {isOnline
                  ? isRtl
                    ? "آف لائن موڈ آزمائیں"
                    : "Simulate Going Offline"
                  : isRtl
                  ? "دوبارہ آن لائن ہوں"
                  : "Go Back Online"}
              </button>
            </div>
          )}
        </div>
      </ModalShell>
    </div>
  );
}
