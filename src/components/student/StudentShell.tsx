"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import {
  Sun,
  BookOpen,
  Clock,
  CalendarCheck,
  Megaphone,
  FileText,
  Award,
  CreditCard,
  MessageSquare,
  Settings,
  Bell,
  LogOut,
  ChevronDown,
  Globe,
  MoreHorizontal,
  Wifi,
  WifiOff,
  CheckCircle2,
  X,
} from "lucide-react";
import { useLanguage } from "@/context/LanguageContext";
import { useNotifications } from "@/context/NotificationContext";
import NotificationDropdown from "@/components/NotificationDropdown";
import { AppNotification, School, Student, User } from "@/lib/types";
import { EMERALD_EASE, ModalShell, getInitials } from "@/components/principal/ui";
import { useSidebarAutoScroll } from "@/components/shared/useSidebarNavigation";
import {
  ParentTextSize,
  StudentTabKey,
  getParentFirstName,
} from "@/lib/studentData";

export interface StudentNavCounts {
  homeworkDueToday: number;
  feeDueCount: number;
  unreadNotices: number;
  unreadRemarks: number;
  unreadMessages: number;
}

interface StudentShellProps {
  activeTab: StudentTabKey;
  onTabChange: (tab: StudentTabKey) => void;
  user: User;
  student: Student;
  classLabel: string;
  school: School | null;
  navCounts: StudentNavCounts;
  isOnline: boolean;
  lastSyncedLabel: string;
  textSize: ParentTextSize;
  onSelectNotification: (notif: AppNotification) => void;
  onLogout: () => void;
  children: React.ReactNode;
}

interface NavGroup {
  groupLabel: string;
  groupLabelUr: string;
  items: {
    id: StudentTabKey;
    label: string;
    labelUr: string;
    icon: React.ComponentType<{ className?: string }>;
    badge?: number;
    badgeTone?: "amber" | "rose" | "emerald";
    dotOnly?: boolean;
  }[];
}

export default function StudentShell({
  activeTab,
  onTabChange,
  user,
  student,
  classLabel,
  school,
  navCounts,
  isOnline,
  lastSyncedLabel,
  textSize,
  onSelectNotification,
  onLogout,
  children,
}: StudentShellProps) {
  const { lang, setLang, isRtl } = useLanguage();
  const { unreadCount, isBellOpen, setIsBellOpen, setUserContext } = useNotifications();
  const prefersReduced = useReducedMotion();

  const [moreSheetOpen, setMoreSheetOpen] = useState(false);
  const [avatarMenuOpen, setAvatarMenuOpen] = useState(false);
  const [syncModalOpen, setSyncModalOpen] = useState(false);

  const bellContainerRef = useRef<HTMLDivElement>(null);
  const avatarMenuRef = useRef<HTMLDivElement>(null);
  const desktopNavRef = useRef<HTMLElement>(null);

  useSidebarAutoScroll(desktopNavRef, "student-desktop", activeTab, true);

  useEffect(() => {
    setUserContext(user);
  }, [user, setUserContext]);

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
      groupLabel: "DAILY",
      groupLabelUr: "روزانہ",
      items: [
        { id: "overview", label: "Today", labelUr: "آج", icon: Sun },
        {
          id: "homework",
          label: "Homework",
          labelUr: "ہوم ورک",
          icon: BookOpen,
          badge: navCounts.homeworkDueToday,
          badgeTone: "amber",
        },
        { id: "timetable", label: "Timetable", labelUr: "ٹائم ٹیبل", icon: Clock },
        { id: "attendance", label: "Attendance", labelUr: "حاضری", icon: CalendarCheck },
      ],
    },
    {
      groupLabel: "SCHOOL",
      groupLabelUr: "اسکول",
      items: [
        {
          id: "announcements",
          label: "Notices",
          labelUr: "اطلاعات",
          icon: Megaphone,
          badge: navCounts.unreadNotices,
          badgeTone: "rose",
        },
        {
          id: "reports",
          label: "Teacher Remarks",
          labelUr: "اساتذہ کی آراء",
          icon: FileText,
          badge: navCounts.unreadRemarks,
          badgeTone: "emerald",
        },
        { id: "exams", label: "Results", labelUr: "نتائج", icon: Award },
      ],
    },
    {
      groupLabel: "FAMILY",
      groupLabelUr: "خاندان",
      items: [
        {
          id: "fees",
          label: "Fees",
          labelUr: "فیس",
          icon: CreditCard,
          badge: navCounts.feeDueCount,
          badgeTone: "amber",
        },
        {
          id: "chat",
          label: "Messages",
          labelUr: "پیغامات",
          icon: MessageSquare,
          badge: navCounts.unreadMessages,
          badgeTone: "emerald",
        },
        { id: "settings", label: "Settings", labelUr: "ترتیبات", icon: Settings },
      ],
    },
  ];

  const allItems = navGroups.flatMap((g) => g.items);
  const currentNavItem = allItems.find((i) => i.id === activeTab) || allItems[0];

  const parentDisplayName =
    (user.name || "").replace(/\(Parent\)/gi, "").trim() ||
    (isRtl ? "سرپرست" : "Parent");
  const parentShortName = getParentFirstName(user) || parentDisplayName;
  const userInitials = getInitials(parentDisplayName);
  const childInitials = getInitials(student.name);
  const schoolInitials = getInitials(school?.name || "School");

  const syncChipDesktop = isOnline
    ? isRtl
      ? `سنک • ${lastSyncedLabel}`
      : `Synced • ${lastSyncedLabel}`
    : isRtl
    ? "آف لائن — محفوظ ٹائم ٹیبل"
    : "Offline — showing saved timetable";

  const syncChipCompact = isOnline
    ? isRtl
      ? "محفوظ"
      : "Synced"
    : isRtl
    ? "آف لائن"
    : "Offline";

  const moreDrawerTabs: StudentTabKey[] = [
    "attendance",
    "timetable",
    "exams",
    "announcements",
    "reports",
    "settings",
  ];
  const moreBadgeCount = navCounts.unreadNotices + navCounts.unreadRemarks;

  return (
    <div
      className={`min-h-screen bg-[#F6FAF8] text-[#052E2B] flex flex-col md:flex-row selection:bg-[#ECFDF5] selection:text-[#052E2B] overflow-x-clip ${
        textSize === "large" ? "attendlix-text-large" : ""
      }`}
    >
      {/* Desktop Deep Emerald Sidebar */}
      <aside className="hidden md:flex fixed inset-y-0 start-0 w-[264px] bg-[#052E2B] text-white flex-col justify-between z-30 border-e border-emerald-900/60 shadow-[8px_0_32px_rgba(5,46,43,0.12)]">
        {/* Clean School & Child Header — NO raw student_id, NO ambiguous STUDENT/PARENT label */}
        <div className="px-4 pt-5 pb-4 border-b border-emerald-800/60 space-y-3 flex-shrink-0">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.12em] text-emerald-300/90 hover:text-white transition-colors"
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

          {/* Static Child Chip (no chevron / fake switch affordance for single child) */}
          <div className="flex items-center gap-2.5 px-3 py-2.5 rounded-2xl bg-[#047857]/40 border border-emerald-600/40">
            <div className="w-8 h-8 rounded-full bg-[#10B981] text-[#052E2B] font-extrabold text-xs flex items-center justify-center flex-shrink-0">
              {childInitials}
            </div>
            <div className="min-w-0">
              <p className="text-xs font-bold text-white truncate">{student.name}</p>
              <p className="text-[11px] text-emerald-200/90 truncate">{classLabel}</p>
            </div>
          </div>
        </div>

        {/* Grouped Navigation */}
        <nav
          ref={desktopNavRef}
          className="flex-1 min-h-0 overflow-y-auto sidebar-scroll px-3 py-4 pb-6 space-y-5"
          aria-label="Parent portal navigation"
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
                  const countVal = item.badge || 0;
                  const showCountBadge = !item.dotOnly && countVal > 0;
                  const showDot = Boolean(item.dotOnly && countVal > 0);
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
                            layoutId="studentSidebarActivePill"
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
                        {showCountBadge && (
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
                            {countVal}
                          </span>
                        )}
                        {showDot && (
                          <span
                            className="relative z-10 w-2.5 h-2.5 rounded-full bg-amber-400 ring-2 ring-[#052E2B] flex-shrink-0"
                            aria-label="Fee due"
                          />
                        )}
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </nav>

        {/* Pinned Footer: Parent Account Summary + Sign Out (never overlapped by nav scroll) */}
        <div className="p-3 border-t border-emerald-800/60 space-y-2 flex-shrink-0 bg-[#052E2B]">
          <div className="px-3.5 py-2 rounded-2xl bg-white/5 border border-emerald-700/40 flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-full bg-[#10B981]/20 text-emerald-200 text-xs font-bold flex items-center justify-center flex-shrink-0">
              {userInitials}
            </div>
            <div className="min-w-0">
              <p className="text-xs font-bold text-white truncate">{parentDisplayName}</p>
              <p className="text-[11px] text-emerald-200/80 truncate">
                {isRtl ? "والد / سرپرست" : "Parent Account"}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onLogout}
            data-testid="student-sidebar-signout"
            className="w-full flex items-center gap-3 px-4 py-2.5 min-h-[48px] rounded-full text-sm font-medium text-emerald-100/90 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
          >
            <LogOut className="w-4 h-4 text-emerald-300 flex-shrink-0" />
            <span>{isRtl ? "سائن آؤٹ" : "Sign Out"}</span>
          </button>
        </div>
      </aside>

      {/* Main Content Shell */}
      <div className="flex-1 flex flex-col min-w-0 md:ps-[264px] pb-24 md:pb-10">
        {/* Top Bar: Static Child Switcher Chip, Sync Chip, Bell, EN/اردو, Avatar Dropdown */}
        <header className="sticky top-0 z-20 bg-[#F6FAF8]/95 backdrop-blur-md border-b border-emerald-100 px-2.5 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-1.5 sm:gap-2">
          {/* Left: Static Child Chip on mobile, active section + child chip on desktop */}
          <div className="flex items-center gap-2 min-w-0 flex-1 overflow-hidden">
            <div className="inline-flex items-center gap-1.5 sm:gap-2 px-2 sm:px-2.5 py-1 min-h-[40px] rounded-full bg-white border border-emerald-100 shadow-2xs min-w-0 max-w-full">
              <span className="w-6 h-6 sm:w-7 sm:h-7 rounded-full bg-gradient-to-br from-[#059669] to-[#052E2B] text-white text-[10px] sm:text-[11px] font-extrabold flex items-center justify-center flex-shrink-0">
                {childInitials}
              </span>
              <span className="min-w-0 truncate text-xs font-bold text-[#052E2B]">
                <span className="sm:hidden">{student.name.split(" ")[0]}</span>
                <span className="hidden sm:inline">
                  {student.name} • {classLabel}
                </span>
              </span>
            </div>

            <span className="hidden lg:inline text-xs font-semibold text-[#5B6B66] truncate">
              / {isRtl ? currentNavItem.labelUr : currentNavItem.label}
            </span>
          </div>

          {/* Right: Sync Chip, Bell, EN/اردو, Avatar Dropdown */}
          <div className="flex items-center gap-1 sm:gap-2.5 flex-shrink-0">
            <button
              type="button"
              onClick={() => setSyncModalOpen(true)}
              aria-label={syncChipDesktop}
              className={`inline-flex items-center gap-1 sm:gap-1.5 px-2 sm:px-3.5 py-1.5 min-h-[44px] rounded-full text-[11px] sm:text-xs font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
                isOnline
                  ? "bg-[#ECFDF5] border-emerald-200 text-[#059669] hover:bg-emerald-100/70"
                  : "bg-amber-50 border-amber-200 text-amber-900 hover:bg-amber-100"
              }`}
            >
              {isOnline ? (
                <Wifi className="w-3.5 h-3.5 text-[#059669] flex-shrink-0" />
              ) : (
                <WifiOff className="w-3.5 h-3.5 text-amber-700 flex-shrink-0" />
              )}
              <span className="sm:hidden">{syncChipCompact}</span>
              <span className="hidden sm:inline">{syncChipDesktop}</span>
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
                <NotificationDropdown onSelectNotification={onSelectNotification} />
              )}
            </div>

            {/* Mobile compact single-tap EN / اردو switch (frees ~36px for Child Chip at 360px) */}
            <button
              type="button"
              onClick={() => setLang(lang === "en" ? "ur" : "en")}
              aria-label={isRtl ? "زبان تبدیل کریں" : "Switch language"}
              className="sm:hidden inline-flex items-center justify-center px-2.5 min-h-[44px] min-w-[44px] rounded-full bg-white border border-emerald-100 hover:border-emerald-300 text-xs font-bold text-[#059669] shadow-2xs transition-colors cursor-pointer"
            >
              {lang === "en" ? "اردو" : "EN"}
            </button>

            {/* Desktop/Tablet EN / اردو Segmented Toggle */}
            <div
              className="hidden sm:inline-flex items-center p-0.5 rounded-full bg-white border border-emerald-100 shadow-2xs"
              role="group"
              aria-label={isRtl ? "زبان تبدیل کریں" : "Switch language"}
            >
              <button
                type="button"
                onClick={() => setLang("en")}
                className={`px-3 min-h-[40px] rounded-full text-xs font-bold transition-colors cursor-pointer ${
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
                className={`px-3 min-h-[40px] rounded-full text-xs font-bold transition-colors cursor-pointer ${
                  lang === "ur"
                    ? "bg-[#059669] text-white"
                    : "text-[#5B6B66] hover:text-[#052E2B]"
                }`}
              >
                اردو
              </button>
            </div>

            {/* Avatar Dropdown Menu (Settings, Language, Sign Out) */}
            <div className="relative" ref={avatarMenuRef}>
              <button
                type="button"
                onClick={() => setAvatarMenuOpen((prev) => !prev)}
                aria-label={isRtl ? "اکاؤنٹ مینو" : "Account menu"}
                aria-expanded={avatarMenuOpen}
                className="flex items-center gap-1.5 p-1 sm:ps-1.5 sm:pe-2.5 min-h-[44px] rounded-full bg-white border border-emerald-100 hover:border-emerald-300 shadow-2xs transition-colors cursor-pointer"
              >
                {user.avatar_url ? (
                  <img
                    src={user.avatar_url}
                    alt={parentDisplayName}
                    className="w-8 h-8 rounded-full object-cover"
                  />
                ) : (
                  <div className="w-8 h-8 rounded-full bg-gradient-to-br from-[#059669] to-[#052E2B] text-white text-xs font-bold flex items-center justify-center">
                    {userInitials}
                  </div>
                )}
                <span className="hidden lg:block text-xs font-semibold text-[#052E2B] max-w-[110px] truncate">
                  {parentShortName}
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
                        {parentDisplayName}
                      </p>
                      <p className="text-xs text-[#5B6B66] truncate">
                        {isRtl ? `سرپرست • ${student.name}` : `Parent of ${student.name}`}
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
                      <Settings className="w-4 h-4 text-[#059669]" />
                      <span>{isRtl ? "ترتیبات" : "Settings"}</span>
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
        <main className="flex-1 w-full max-w-[1200px] mx-auto px-3.5 sm:px-6 lg:px-8 py-5 sm:py-7">
          {children}
        </main>
      </div>

      {/* Mobile Bottom Nav (< 768px): Today, Homework (badge), Fees (dot), Messages (badge), More */}
      <nav
        aria-label={isRtl ? "موبائل نیویگیشن" : "Mobile navigation"}
        className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-white/95 backdrop-blur-md border-t border-emerald-100 px-1.5 py-1.5 flex items-center justify-around shadow-[0_-6px_24px_rgba(5,46,43,0.08)]"
      >
        <button
          type="button"
          onClick={() => onTabChange("overview")}
          className={`relative flex-1 flex flex-col items-center justify-center gap-0.5 min-h-[48px] py-1 px-1 rounded-2xl text-[11px] font-semibold transition-colors cursor-pointer ${
            activeTab === "overview" ? "text-[#059669] bg-[#ECFDF5]" : "text-[#5B6B66]"
          }`}
        >
          <Sun className="w-4 h-4" />
          <span className="truncate max-w-[68px]">{isRtl ? "آج" : "Today"}</span>
        </button>

        <button
          type="button"
          onClick={() => onTabChange("homework")}
          className={`relative flex-1 flex flex-col items-center justify-center gap-0.5 min-h-[48px] py-1 px-1 rounded-2xl text-[11px] font-semibold transition-colors cursor-pointer ${
            activeTab === "homework" ? "text-[#059669] bg-[#ECFDF5]" : "text-[#5B6B66]"
          }`}
        >
          <BookOpen className="w-4 h-4" />
          <span className="truncate max-w-[68px]">{isRtl ? "ہوم ورک" : "Homework"}</span>
          {navCounts.homeworkDueToday > 0 && (
            <span className="absolute top-1 end-2 min-w-[16px] h-[16px] px-1 rounded-full bg-amber-400 text-[#052E2B] text-[10px] font-bold tabular-nums flex items-center justify-center">
              {navCounts.homeworkDueToday}
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={() => onTabChange("fees")}
          className={`relative flex-1 flex flex-col items-center justify-center gap-0.5 min-h-[48px] py-1 px-1 rounded-2xl text-[11px] font-semibold transition-colors cursor-pointer ${
            activeTab === "fees" ? "text-[#059669] bg-[#ECFDF5]" : "text-[#5B6B66]"
          }`}
        >
          <CreditCard className="w-4 h-4" />
          <span className="truncate max-w-[68px]">{isRtl ? "فیس" : "Fees"}</span>
          {navCounts.feeDueCount > 0 && (
            <span
              className="absolute top-1.5 end-3 w-2.5 h-2.5 rounded-full bg-amber-500 ring-2 ring-white"
              aria-label="Fee due"
            />
          )}
        </button>

        <button
          type="button"
          onClick={() => onTabChange("chat")}
          className={`relative flex-1 flex flex-col items-center justify-center gap-0.5 min-h-[48px] py-1 px-1 rounded-2xl text-[11px] font-semibold transition-colors cursor-pointer ${
            activeTab === "chat" ? "text-[#059669] bg-[#ECFDF5]" : "text-[#5B6B66]"
          }`}
        >
          <MessageSquare className="w-4 h-4" />
          <span className="truncate max-w-[68px]">{isRtl ? "پیغامات" : "Messages"}</span>
          {navCounts.unreadMessages > 0 && (
            <span className="absolute top-1 end-2 min-w-[16px] h-[16px] px-1 rounded-full bg-[#059669] text-white text-[10px] font-bold tabular-nums flex items-center justify-center">
              {navCounts.unreadMessages > 9 ? "9+" : navCounts.unreadMessages}
            </span>
          )}
        </button>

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
          {moreBadgeCount > 0 && (
            <span className="absolute top-1.5 end-3 w-2 h-2 rounded-full bg-rose-500" />
          )}
        </button>
      </nav>

      {/* Mobile More Bottom Sheet */}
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
              className="w-full rounded-t-3xl bg-white border-t border-emerald-100 p-5 space-y-4 shadow-2xl max-h-[85vh] overflow-y-auto"
            >
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-base font-bold text-[#052E2B]">
                    {isRtl ? "اسکول اور فیملی" : "School & Family"}
                  </p>
                  <p className="text-xs text-[#5B6B66]">
                    {student.name} • {classLabel}
                  </p>
                </div>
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
                          <span className="px-2.5 py-0.5 rounded-full bg-rose-100 text-rose-800 text-xs font-bold tabular-nums">
                            {item.badge}
                          </span>
                        )}
                      </button>
                    );
                  })}

                <div className="pt-2 border-t border-emerald-100">
                  <button
                    type="button"
                    onClick={() => {
                      setMoreSheetOpen(false);
                      onLogout();
                    }}
                    data-testid="student-more-signout"
                    className="w-full flex items-center gap-3 px-4 py-3 min-h-[48px] rounded-2xl text-sm font-semibold text-rose-700 bg-rose-50 hover:bg-rose-100 transition-colors cursor-pointer"
                  >
                    <LogOut className="w-4 h-4" />
                    <span>{isRtl ? "سائن آؤٹ" : "Sign Out"}</span>
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Sync Details Modal */}
      <ModalShell
        open={syncModalOpen}
        onClose={() => setSyncModalOpen(false)}
        eyebrow={isRtl ? "آف لائن و سنک" : "SYNC STATUS"}
        title={isRtl ? "اسکول ڈیٹا اسٹیٹس" : "Connection & Saved Data"}
        maxWidth="max-w-md"
      >
        <div className="space-y-4">
          <div
            className={`p-4 rounded-2xl border flex items-start gap-3 ${
              isOnline
                ? "bg-[#ECFDF5] border-emerald-200 text-[#052E2B]"
                : "bg-amber-50 border-amber-200 text-amber-950"
            }`}
          >
            {isOnline ? (
              <CheckCircle2 className="w-5 h-5 text-[#059669] mt-0.5 flex-shrink-0" />
            ) : (
              <WifiOff className="w-5 h-5 text-amber-700 mt-0.5 flex-shrink-0" />
            )}
            <div className="space-y-1">
              <p className="text-sm font-bold">{syncChipDesktop}</p>
              <p className="text-xs text-[#5B6B66] leading-relaxed">
                {isOnline
                  ? isRtl
                    ? "حاضری، ہوم ورک، فیس اور ٹائم ٹیبل اس فون پر محفوظ ہیں اور اسکول سے تازہ ترین ہیں۔"
                    : "Attendance, homework, timetable, and fee records are saved on this device and up to date with the school."
                  : isRtl
                  ? "انٹرنیٹ بند ہے۔ آپ محفوظ ٹائم ٹیبل، ہوم ورک اور حاضری کا ریکارڈ اب بھی دیکھ سکتے ہیں۔"
                  : "No internet connection. Saved timetable, homework, and attendance history remain viewable on this phone."}
              </p>
            </div>
          </div>
          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => setSyncModalOpen(false)}
              className="px-5 py-2.5 min-h-[48px] rounded-full bg-[#059669] text-white text-sm font-bold cursor-pointer"
            >
              {isRtl ? "بند کریں" : "Done"}
            </button>
          </div>
        </div>
      </ModalShell>
    </div>
  );
}
