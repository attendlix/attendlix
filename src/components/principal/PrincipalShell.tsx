"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import {
  LayoutGrid,
  UserCheck,
  CalendarClock,
  GraduationCap,
  Users,
  Layers,
  Wallet,
  Megaphone,
  Settings,
  UserCog,
  Search,
  Bell,
  LogOut,
  ChevronDown,
  Menu,
  X,
  Clock,
  Globe,
  MoreHorizontal,
  ArrowUpRight,
} from "lucide-react";
import { useLanguage } from "@/context/LanguageContext";
import { useNotifications } from "@/context/NotificationContext";
import NotificationDropdown from "@/components/NotificationDropdown";
import { School, SchoolClass, SchoolPeriod, Student, User } from "@/lib/types";
import { timeToMinutes } from "@/lib/store";
import {
  EMERALD_EASE,
  ModalShell,
  PrincipalTabKey,
  getInitials,
} from "./ui";
import { useSidebarAutoScroll } from "@/components/shared/useSidebarNavigation";

export interface NavCounts {
  unmarkedStaff: number;
  pendingFees: number;
  unpaidInvoices: number;
  unreadNotices: number;
}

interface PrincipalShellProps {
  activeTab: PrincipalTabKey;
  onTabChange: (tab: PrincipalTabKey) => void;
  user: User | null;
  school: School | null;
  isAccountant: boolean;
  navCounts: NavCounts;
  students: Student[];
  staff: User[];
  classes: SchoolClass[];
  periods: SchoolPeriod[];
  onOpenStudent: (student: Student) => void;
  onOpenStaff: (staffMember: User) => void;
  onOpenClass: (schoolClass: SchoolClass) => void;
  onLogout: () => void;
  children: React.ReactNode;
}

interface NavGroup {
  groupLabel: string;
  groupLabelUr: string;
  items: {
    id: PrincipalTabKey;
    label: string;
    labelUr: string;
    icon: React.ComponentType<{ className?: string }>;
    badge?: number;
    badgeTone?: "amber" | "rose" | "emerald";
  }[];
}

export default function PrincipalShell({
  activeTab,
  onTabChange,
  user,
  school,
  isAccountant,
  navCounts,
  students,
  staff,
  classes,
  periods,
  onOpenStudent,
  onOpenStaff,
  onOpenClass,
  onLogout,
  children,
}: PrincipalShellProps) {
  const { lang, setLang, isRtl } = useLanguage();
  const { unreadCount, isBellOpen, setIsBellOpen, setUserContext } = useNotifications();
  const prefersReduced = useReducedMotion();

  useEffect(() => {
    setUserContext(user);
  }, [user, setUserContext]);

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [avatarMenuOpen, setAvatarMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [nowClock, setNowClock] = useState(() => new Date());

  const avatarMenuRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const desktopNavRef = useRef<HTMLElement>(null);
  const mobileNavRef = useRef<HTMLElement>(null);

  useSidebarAutoScroll(desktopNavRef, "principal-desktop", activeTab, true);
  useSidebarAutoScroll(mobileNavRef, "principal-mobile", activeTab, drawerOpen);

  // Minute ticker for live date + active period chip
  useEffect(() => {
    const timer = setInterval(() => setNowClock(new Date()), 60000);
    return () => clearInterval(timer);
  }, []);

  // Cmd/Ctrl + K global search shortcut
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, []);

  useEffect(() => {
    if (searchOpen) {
      setTimeout(() => searchInputRef.current?.focus(), 60);
    } else {
      setSearchQuery("");
    }
  }, [searchOpen]);

  // Close avatar dropdown on outside click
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

  const navGroups: NavGroup[] = useMemo(() => {
    if (isAccountant) {
      return [
        {
          groupLabel: "MONEY",
          groupLabelUr: "فیس و مالیات",
          items: [
            {
              id: "fees",
              label: "Fee Management",
              labelUr: "فیس مینجمنٹ",
              icon: Wallet,
              badge: navCounts.pendingFees + navCounts.unpaidInvoices,
              badgeTone: navCounts.pendingFees > 0 ? "amber" : "emerald",
            },
          ],
        },
        {
          groupLabel: "SETTINGS",
          groupLabelUr: "ترتیبات",
          items: [
            {
              id: "profile",
              label: "My Profile",
              labelUr: "میری پروفائل",
              icon: UserCog,
            },
          ],
        },
      ];
    }

    return [
      {
        groupLabel: "TODAY",
        groupLabelUr: "آج کا دن",
        items: [
          {
            id: "overview",
            label: "Today",
            labelUr: "آج",
            icon: LayoutGrid,
          },
          {
            id: "staff-attendance",
            label: "Staff Attendance",
            labelUr: "اسٹاف حاضری",
            icon: UserCheck,
            badge: navCounts.unmarkedStaff,
            badgeTone: "amber",
          },
          {
            id: "timetable",
            label: "Timetable",
            labelUr: "ٹائم ٹیبل",
            icon: CalendarClock,
          },
        ],
      },
      {
        groupLabel: "PEOPLE",
        groupLabelUr: "افراد",
        items: [
          {
            id: "students",
            label: "Students",
            labelUr: "طلباء",
            icon: GraduationCap,
          },
          {
            id: "staff",
            label: "Staff Management",
            labelUr: "اسٹاف مینجمنٹ",
            icon: Users,
          },
          {
            id: "classes",
            label: "Classes & Sections",
            labelUr: "کلاسز و سیکشنز",
            icon: Layers,
          },
        ],
      },
      {
        groupLabel: "MONEY",
        groupLabelUr: "فیس و مالیات",
        items: [
          {
            id: "fees",
            label: "Fee Management",
            labelUr: "فیس مینجمنٹ",
            icon: Wallet,
            badge: navCounts.pendingFees > 0 ? navCounts.pendingFees : navCounts.unpaidInvoices,
            badgeTone: navCounts.pendingFees > 0 ? "amber" : "rose",
          },
        ],
      },
      {
        groupLabel: "COMMUNICATE",
        groupLabelUr: "ابلاغ",
        items: [
          {
            id: "announcements",
            label: "Announcements & WhatsApp",
            labelUr: "اعلانات و واٹس ایپ",
            icon: Megaphone,
            badge: navCounts.unreadNotices,
            badgeTone: "emerald",
          },
        ],
      },
      {
        groupLabel: "SETTINGS",
        groupLabelUr: "ترتیبات",
        items: [
          {
            id: "settings",
            label: "School Settings",
            labelUr: "اسکول سیٹنگز",
            icon: Settings,
          },
          {
            id: "profile",
            label: "My Profile",
            labelUr: "میری پروفائل",
            icon: UserCog,
          },
        ],
      },
    ];
  }, [isAccountant, navCounts]);

  // Active period + date chip calculation
  const liveScheduleChip = useMemo(() => {
    const datePart = nowClock.toLocaleDateString(isRtl ? "ur-PK" : "en-US", {
      weekday: "short",
      day: "numeric",
      month: "short",
    });

    const curMins = nowClock.getHours() * 60 + nowClock.getMinutes();
    const dayIdx = nowClock.getDay();
    if (dayIdx === 0) {
      return `${datePart} · ${isRtl ? "اتوار کی چھٹی" : "Sunday"}`;
    }

    const activePeriod = (periods || []).find((p) => {
      const s = timeToMinutes(p.start_time);
      const e = timeToMinutes(p.end_time);
      return curMins >= s && curMins < e;
    });

    if (activePeriod) {
      return `${datePart} · ${activePeriod.label} ${isRtl ? "جاری" : "now"}`;
    }
    return `${datePart} · ${isRtl ? "کلاس اوقات سے باہر" : "Outside period hours"}`;
  }, [nowClock, periods, isRtl]);

  // Global search results
  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const matchedStudents = q
      ? students
          .filter(
            (s) =>
              s.name.toLowerCase().includes(q) ||
              s.roll_no.toLowerCase().includes(q) ||
              s.parent_whatsapp.includes(q) ||
              (s.class_name || "").toLowerCase().includes(q)
          )
          .slice(0, 5)
      : students.slice(0, 3);

    const matchedStaff = q
      ? staff
          .filter(
            (m) =>
              m.name.toLowerCase().includes(q) ||
              (m.phone || "").includes(q) ||
              m.role.toLowerCase().includes(q)
          )
          .slice(0, 4)
      : staff.slice(0, 2);

    const matchedClasses = q
      ? classes
          .filter(
            (c) =>
              c.name.toLowerCase().includes(q) ||
              c.section.toLowerCase().includes(q) ||
              (c.class_teacher_name || "").toLowerCase().includes(q)
          )
          .slice(0, 4)
      : classes.slice(0, 2);

    return { matchedStudents, matchedStaff, matchedClasses };
  }, [searchQuery, students, staff, classes]);

  const schoolInitials = getInitials(school?.name || "Attendlix School");
  const userInitials = getInitials(user?.name || "Principal");
  const displayNameClean = (user?.name || "Principal").replace(/\s*\([^)]*\)\s*/g, "").trim();

  const renderNavContent = (onSelectClose?: () => void, navScope: "desktop" | "mobile" = "desktop") => (
    <div className="flex flex-col h-full min-h-0 text-white">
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
            <p className="text-sm font-bold text-white truncate leading-snug">
              {school?.name || (isRtl ? "اسکول پورٹل" : "School Portal")}
            </p>
            <p className="text-xs text-emerald-200/80 truncate">
              {school?.city || (isRtl ? "پاکستان" : "Pakistan")}
            </p>
          </div>
        </div>
      </div>

      {/* Grouped Navigation */}
      <nav
        ref={navScope === "desktop" ? desktopNavRef : mobileNavRef}
        className="flex-1 min-h-0 overflow-y-auto sidebar-scroll px-3 py-4 pb-6 space-y-5"
        aria-label="Principal navigation"
      >
        {navGroups.map((group) => (
          <div key={group.groupLabel}>
            <p className="px-3 mb-2 text-xs font-bold uppercase tracking-[0.1em] text-emerald-300/70">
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
                      onClick={() => {
                        onTabChange(item.id);
                        onSelectClose?.();
                      }}
                      className={`relative scroll-my-3 w-full flex items-center justify-between gap-2.5 px-3.5 py-2.5 min-h-[44px] rounded-full text-sm font-medium transition-colors cursor-pointer ${
                        isActive
                          ? "text-white font-semibold"
                          : "text-emerald-100/80 hover:text-white hover:bg-white/6"
                      }`}
                    >
                      {isActive && (
                        <motion.span
                          layoutId={`principalSidebarActivePill-${navScope}`}
                          transition={
                            prefersReduced
                              ? { duration: 0 }
                              : { type: "spring", stiffness: 420, damping: 34 }
                          }
                          className="absolute inset-0 rounded-full bg-gradient-to-r from-[#059669] to-[#10B981]/90 shadow-md -z-0"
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
          className="w-full flex items-center gap-3 px-4 py-2.5 min-h-[44px] rounded-full text-sm font-medium text-emerald-100/85 hover:text-white hover:bg-white/8 transition-colors cursor-pointer"
        >
          <LogOut className="w-4 h-4" />
          <span>{isRtl ? "سائن آؤٹ" : "Sign Out"}</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F6FAF8] text-[#052E2B] flex overflow-x-clip">
      {/* Desktop Fixed Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-72 lg:fixed lg:inset-y-0 start-0 z-30 bg-gradient-to-b from-[#052E2B] via-[#063834] to-[#042421] shadow-xl">
        {renderNavContent(undefined, "desktop")}
      </aside>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {drawerOpen && (
          <div className="fixed inset-0 z-50 lg:hidden flex">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1, pointerEvents: "auto" }}
              exit={{ opacity: 0, pointerEvents: "none" }}
              transition={{ duration: 0.16 }}
              className="fixed inset-0 bg-[#052E2B]/55 backdrop-blur-xs"
              onClick={() => setDrawerOpen(false)}
            />
            <motion.aside
              initial={prefersReduced ? { opacity: 1 } : { x: isRtl ? 280 : -280 }}
              animate={{ x: 0 }}
              exit={prefersReduced ? { opacity: 0 } : { x: isRtl ? 280 : -280 }}
              transition={{ duration: 0.24, ease: EMERALD_EASE }}
              className="relative z-10 w-72 max-w-[85vw] h-full min-h-0 bg-gradient-to-b from-[#052E2B] to-[#042421] shadow-2xl flex flex-col"
            >
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                aria-label="Close navigation menu"
                className="absolute top-3 end-3 z-20 min-h-[44px] min-w-[44px] rounded-full bg-white/10 text-white flex items-center justify-center cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
              {renderNavContent(() => setDrawerOpen(false), "mobile")}
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      {/* Main Column */}
      <div className="flex-1 flex flex-col min-w-0 lg:ps-72 pb-20 md:pb-8">
        {/* Sticky Topbar */}
        <header className="sticky top-0 z-20 bg-[#F6FAF8]/90 backdrop-blur-md border-b border-emerald-100/90 px-4 sm:px-6 lg:px-8 h-16 sm:h-[72px] flex items-center justify-between gap-2 sm:gap-4">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0 flex-1">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden min-h-[44px] min-w-[44px] rounded-full bg-white border border-emerald-100 text-[#052E2B] flex items-center justify-center shadow-2xs cursor-pointer flex-shrink-0"
            >
              <Menu className="w-5 h-5" />
            </button>

            {/* Global Search Pill */}
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="flex items-center justify-between gap-2 px-3 sm:px-4 min-h-[44px] min-w-0 flex-1 max-w-xs sm:max-w-sm rounded-full bg-white border border-emerald-100 hover:border-emerald-300 text-[#5B6B66] text-xs sm:text-sm transition-colors cursor-pointer shadow-2xs overflow-hidden"
            >
              <span className="flex items-center gap-2 truncate">
                <Search className="w-4 h-4 text-[#059669] flex-shrink-0" />
                <span className="truncate">
                  {isRtl
                    ? "طالب علم، استاد یا کلاس تلاش کریں…"
                    : "Search student, teacher, class…"}
                </span>
              </span>
              <kbd className="hidden sm:inline-flex items-center px-2 py-0.5 rounded-full bg-[#ECFDF5] text-[#059669] text-xs font-semibold border border-emerald-200 flex-shrink-0">
                ⌘K
              </kbd>
            </button>

            {/* Live Date + Period Chip */}
            <div className="hidden xl:inline-flex items-center gap-2 px-3.5 py-2 rounded-full bg-[#ECFDF5] border border-emerald-200/80 text-xs font-semibold text-[#052E2B] whitespace-nowrap flex-shrink-0">
              <Clock className="w-3.5 h-3.5 text-[#059669]" />
              <span className="tabular-nums">{liveScheduleChip}</span>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-shrink-0">
            {/* Segmented EN / اردو Control */}
            <div
              className="hidden sm:inline-flex items-center p-1 rounded-full bg-white border border-emerald-100 shadow-2xs"
              role="group"
              aria-label="Language switch"
            >
              <button
                type="button"
                onClick={() => setLang("en")}
                className={`px-3 min-h-[36px] rounded-full text-xs font-bold transition-colors cursor-pointer ${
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
                className={`px-3 min-h-[36px] rounded-full text-xs font-bold transition-colors cursor-pointer ${
                  lang === "ur"
                    ? "bg-[#059669] text-white"
                    : "text-[#5B6B66] hover:text-[#052E2B]"
                }`}
              >
                اردو
              </button>
            </div>

            {/* Notification Bell + Popover */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setIsBellOpen(!isBellOpen)}
                aria-label="Notifications"
                className="relative min-h-[44px] min-w-[44px] rounded-full bg-white border border-emerald-100 hover:border-emerald-300 text-[#052E2B] flex items-center justify-center shadow-2xs transition-colors cursor-pointer"
              >
                <Bell className="w-4 h-4 text-[#059669]" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -end-1 min-w-[20px] h-5 px-1 rounded-full bg-[#059669] text-white text-xs font-bold flex items-center justify-center tabular-nums shadow-sm">
                    {unreadCount > 99 ? "99+" : unreadCount}
                  </span>
                )}
              </button>
              {isBellOpen && <NotificationDropdown />}
            </div>

            {/* Avatar Dropdown Menu */}
            <div className="relative" ref={avatarMenuRef}>
              <button
                type="button"
                onClick={() => setAvatarMenuOpen((prev) => !prev)}
                className="flex items-center gap-2 ps-1.5 pe-2.5 py-1 min-h-[44px] rounded-full bg-white border border-emerald-100 hover:border-emerald-300 shadow-2xs transition-colors cursor-pointer"
              >
                <div className="w-8 h-8 rounded-full bg-gradient-to-br from-[#059669] to-[#052E2B] text-white text-xs font-bold flex items-center justify-center">
                  {userInitials}
                </div>
                <span className="hidden md:block text-xs font-semibold text-[#052E2B] max-w-[130px] truncate">
                  {displayNameClean}
                </span>
                <ChevronDown className="w-3.5 h-3.5 text-[#5B6B66]" />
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
                      <p className="text-xs font-bold text-[#052E2B] truncate">
                        {displayNameClean}
                      </p>
                      <p className="text-xs text-[#5B6B66] truncate">
                        {isAccountant
                          ? isRtl
                            ? "اکاؤنٹنٹ"
                            : "Accountant"
                          : isRtl
                          ? "پرنسپل"
                          : "Principal"}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setAvatarMenuOpen(false);
                        onTabChange("profile");
                      }}
                      className="w-full flex items-center gap-2.5 px-3 py-2.5 min-h-[44px] rounded-2xl text-sm font-medium text-[#052E2B] hover:bg-[#ECFDF5] transition-colors cursor-pointer"
                    >
                      <UserCog className="w-4 h-4 text-[#059669]" />
                      <span>{isRtl ? "میری پروفائل" : "My Profile"}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setLang(lang === "en" ? "ur" : "en");
                      }}
                      className="w-full flex items-center justify-between gap-2.5 px-3 py-2.5 min-h-[44px] rounded-2xl text-sm font-medium text-[#052E2B] hover:bg-[#ECFDF5] transition-colors cursor-pointer"
                    >
                      <span className="flex items-center gap-2.5">
                        <Globe className="w-4 h-4 text-[#059669]" />
                        <span>{isRtl ? "زبان" : "Language"}</span>
                      </span>
                      <span className="px-2 py-0.5 rounded-full bg-[#ECFDF5] text-[#059669] text-xs font-bold">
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
                      className="w-full flex items-center gap-2.5 px-3 py-2.5 min-h-[44px] rounded-2xl text-sm font-medium text-rose-700 hover:bg-rose-50 transition-colors cursor-pointer"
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

        {/* Main Workspace Container */}
        <main className="flex-1 w-full max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
          {children}
        </main>
      </div>

      {/* Mobile Bottom Navigation Bar */}
      <nav
        aria-label="Mobile quick navigation"
        className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-white/95 backdrop-blur-md border-t border-emerald-100 px-2 py-1.5 flex items-center justify-around shadow-[0_-6px_20px_rgba(5,46,43,0.06)]"
      >
        {isAccountant ? (
          <>
            <button
              type="button"
              onClick={() => onTabChange("fees")}
              className={`flex-1 flex flex-col items-center justify-center gap-0.5 min-h-[44px] rounded-2xl text-xs font-semibold cursor-pointer ${
                activeTab === "fees" ? "text-[#059669] bg-[#ECFDF5]" : "text-[#5B6B66]"
              }`}
            >
              <Wallet className="w-4 h-4" />
              <span>{isRtl ? "فیس" : "Fees"}</span>
            </button>
            <button
              type="button"
              onClick={() => onTabChange("profile")}
              className={`flex-1 flex flex-col items-center justify-center gap-0.5 min-h-[44px] rounded-2xl text-xs font-semibold cursor-pointer ${
                activeTab === "profile" ? "text-[#059669] bg-[#ECFDF5]" : "text-[#5B6B66]"
              }`}
            >
              <UserCog className="w-4 h-4" />
              <span>{isRtl ? "پروفائل" : "Profile"}</span>
            </button>
          </>
        ) : (
          <>
            <button
              type="button"
              onClick={() => onTabChange("overview")}
              className={`flex-1 flex flex-col items-center justify-center gap-0.5 min-h-[44px] rounded-2xl text-xs font-semibold cursor-pointer ${
                activeTab === "overview" ? "text-[#059669] bg-[#ECFDF5]" : "text-[#5B6B66]"
              }`}
            >
              <LayoutGrid className="w-4 h-4" />
              <span>{isRtl ? "آج" : "Today"}</span>
            </button>
            <button
              type="button"
              onClick={() => onTabChange("students")}
              className={`flex-1 flex flex-col items-center justify-center gap-0.5 min-h-[44px] rounded-2xl text-xs font-semibold cursor-pointer ${
                activeTab === "students" ? "text-[#059669] bg-[#ECFDF5]" : "text-[#5B6B66]"
              }`}
            >
              <GraduationCap className="w-4 h-4" />
              <span>{isRtl ? "طلباء" : "Students"}</span>
            </button>
            <button
              type="button"
              onClick={() => onTabChange("fees")}
              className={`relative flex-1 flex flex-col items-center justify-center gap-0.5 min-h-[44px] rounded-2xl text-xs font-semibold cursor-pointer ${
                activeTab === "fees" ? "text-[#059669] bg-[#ECFDF5]" : "text-[#5B6B66]"
              }`}
            >
              <Wallet className="w-4 h-4" />
              <span>{isRtl ? "فیس" : "Fees"}</span>
              {navCounts.pendingFees > 0 && (
                <span className="absolute top-1.5 end-4 w-2 h-2 rounded-full bg-amber-500" />
              )}
            </button>
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              className="flex-1 flex flex-col items-center justify-center gap-0.5 min-h-[44px] rounded-2xl text-xs font-semibold text-[#5B6B66] cursor-pointer"
            >
              <MoreHorizontal className="w-4 h-4" />
              <span>{isRtl ? "مزید" : "More"}</span>
            </button>
          </>
        )}
      </nav>

      {/* Global Command Search Modal (⌘K) */}
      <ModalShell
        open={searchOpen}
        onClose={() => setSearchOpen(false)}
        eyebrow={isRtl ? "فوری تلاش" : "QUICK FINDER"}
        title={
          isRtl
            ? "طالب علم، استاد یا کلاس تلاش کریں"
            : "Search student, teacher, class"
        }
        maxWidth="max-w-xl"
      >
        <div className="space-y-4">
          <div className="relative">
            <Search className="w-4 h-4 text-[#059669] absolute start-4 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              ref={searchInputRef}
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={
                isRtl
                  ? "نام، رول نمبر، واٹس ایپ یا کلاس لکھیں…"
                  : "Type name, roll number, phone, or class…"
              }
              className="w-full ps-11 pe-4 py-3 min-h-[44px] rounded-full bg-[#F6FAF8] border border-emerald-200 focus:border-[#059669] focus:outline-none text-sm text-[#052E2B]"
            />
          </div>

          <div className="space-y-4 max-h-[55vh] overflow-y-auto">
            {!isAccountant && searchResults.matchedStudents.length > 0 && (
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.08em] text-[#5B6B66] mb-2 px-1">
                  {isRtl ? "طلباء" : "Students"}
                </p>
                <div className="space-y-1.5">
                  {searchResults.matchedStudents.map((st) => (
                    <button
                      key={st.id}
                      type="button"
                      onClick={() => {
                        setSearchOpen(false);
                        onOpenStudent(st);
                      }}
                      className="w-full flex items-center justify-between gap-3 px-3.5 py-2.5 min-h-[44px] rounded-2xl hover:bg-[#ECFDF5] border border-transparent hover:border-emerald-200 transition-colors cursor-pointer text-start"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-[#052E2B] truncate">
                          {st.name}
                        </p>
                        <p className="text-xs text-[#5B6B66] tabular-nums truncate">
                          {st.class_name} ({st.section}) · Roll #{st.roll_no}
                        </p>
                      </div>
                      <ArrowUpRight className="w-4 h-4 text-[#059669] flex-shrink-0" />
                    </button>
                  ))}
                </div>
              </div>
            )}

            {!isAccountant && searchResults.matchedStaff.length > 0 && (
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.08em] text-[#5B6B66] mb-2 px-1">
                  {isRtl ? "اسٹاف" : "Staff"}
                </p>
                <div className="space-y-1.5">
                  {searchResults.matchedStaff.map((member) => (
                    <button
                      key={member.id}
                      type="button"
                      onClick={() => {
                        setSearchOpen(false);
                        onOpenStaff(member);
                      }}
                      className="w-full flex items-center justify-between gap-3 px-3.5 py-2.5 min-h-[44px] rounded-2xl hover:bg-[#ECFDF5] border border-transparent hover:border-emerald-200 transition-colors cursor-pointer text-start"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-[#052E2B] truncate">
                          {member.name}
                        </p>
                        <p className="text-xs text-[#5B6B66] truncate">
                          {member.role === "ACCOUNTANT"
                            ? isRtl
                              ? "اکاؤنٹنٹ"
                              : "Accountant"
                            : isRtl
                            ? "استاد"
                            : "Teacher"}{" "}
                          · {member.phone}
                        </p>
                      </div>
                      <ArrowUpRight className="w-4 h-4 text-[#059669] flex-shrink-0" />
                    </button>
                  ))}
                </div>
              </div>
            )}

            {!isAccountant && searchResults.matchedClasses.length > 0 && (
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.08em] text-[#5B6B66] mb-2 px-1">
                  {isRtl ? "کلاسز" : "Classes"}
                </p>
                <div className="space-y-1.5">
                  {searchResults.matchedClasses.map((cls) => (
                    <button
                      key={cls.id}
                      type="button"
                      onClick={() => {
                        setSearchOpen(false);
                        onOpenClass(cls);
                      }}
                      className="w-full flex items-center justify-between gap-3 px-3.5 py-2.5 min-h-[44px] rounded-2xl hover:bg-[#ECFDF5] border border-transparent hover:border-emerald-200 transition-colors cursor-pointer text-start"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-[#052E2B] truncate">
                          {cls.name} ({cls.section})
                        </p>
                        <p className="text-xs text-[#5B6B66] truncate">
                          {cls.class_teacher_name} ·{" "}
                          <span className="tabular-nums">{cls.student_count}</span>{" "}
                          {isRtl ? "طلباء" : "students"}
                        </p>
                      </div>
                      <ArrowUpRight className="w-4 h-4 text-[#059669] flex-shrink-0" />
                    </button>
                  ))}
                </div>
              </div>
            )}

            {searchResults.matchedStudents.length === 0 &&
              searchResults.matchedStaff.length === 0 &&
              searchResults.matchedClasses.length === 0 && (
                <p className="text-center py-6 text-sm text-[#5B6B66]">
                  {isRtl ? "کوئی نتیجہ نہیں ملا۔" : "No matching records found."}
                </p>
              )}
          </div>
        </div>
      </ModalShell>
    </div>
  );
}
