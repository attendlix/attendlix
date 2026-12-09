"use client";

import React, { useState, useEffect, useRef } from "react";
import Link from "next/link";
import {
  GraduationCap,
  LogOut,
  Menu,
  X,
  Sparkles,
  ChevronRight,
  Shield,
  Bell,
  User as UserIcon,
} from "lucide-react";
import { User, UserRole } from "@/lib/types";
import { LanguageToggle, useLanguage } from "@/context/LanguageContext";
import { useNotifications } from "@/context/NotificationContext";
import NotificationDropdown from "@/components/NotificationDropdown";

export interface DashboardNavItem {
  id: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: string | number;
}

interface DashboardShellProps {
  currentUser: User | null;
  schoolName?: string;
  schoolCity?: string;
  tenantId?: string;
  navItems: DashboardNavItem[];
  activeTab: string;
  onTabChange: (tabId: string) => void;
  onLogout: () => void;
  headerTitle?: string;
  headerExtra?: React.ReactNode;
  children: React.ReactNode;
}

function NotificationBellContainer({
  variant = "desktop",
}: {
  variant?: "desktop" | "mobile";
}) {
  const [isOpen, setIsOpen] = useState(false);
  const { unreadCount } = useNotifications();
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    function handleClickOutside(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [isOpen]);

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          setIsOpen((prev) => !prev);
        }}
        onMouseDown={(e) => e.stopPropagation()}
        className={
          variant === "mobile"
            ? "p-2 rounded-xl text-white hover:bg-white/10 border border-white/15 min-h-[44px] min-w-[44px] flex items-center justify-center relative transition-colors focus:outline-none cursor-pointer"
            : "p-2 rounded-full text-slate-500 hover:text-slate-800 hover:bg-slate-50 border border-slate-200/80 bg-white shadow-2xs min-h-[44px] min-w-[44px] flex items-center justify-center relative transition-colors focus:outline-none cursor-pointer"
        }
        title="Notifications"
        aria-label="View notifications"
        aria-expanded={isOpen}
      >
        <Bell className="w-4 h-4" />
        {unreadCount > 0 && (
          <span
            className={
              variant === "mobile"
                ? "absolute top-1 right-1 rtl:right-auto rtl:left-1 min-w-[16px] h-[16px] px-0.5 rounded-full bg-emerald-500 text-white font-extrabold text-[9px] flex items-center justify-center ring-2 ring-[#0B3B2E]"
                : "absolute -top-1 -right-1 rtl:right-auto rtl:-left-1 min-w-[18px] h-[18px] px-1 rounded-full bg-emerald-600 text-white font-extrabold text-[10px] flex items-center justify-center ring-2 ring-white animate-pulse"
            }
          >
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        )}
      </button>

      {isOpen && <NotificationDropdown onClose={() => setIsOpen(false)} />}
    </div>
  );
}

export default function DashboardShell({
  currentUser,
  schoolName = "Beacon Grammar School",
  schoolCity = "Lahore",
  tenantId,
  navItems,
  activeTab,
  onTabChange,
  onLogout,
  headerTitle,
  headerExtra,
  children,
}: DashboardShellProps) {
  const { t, isRtl } = useLanguage();
  const { setUserContext } = useNotifications();
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [drawerAvatarError, setDrawerAvatarError] = useState(false);
  const [headerAvatarError, setHeaderAvatarError] = useState(false);

  // Sync active user with NotificationContext
  useEffect(() => {
    if (currentUser) {
      setUserContext(currentUser);
    }
  }, [currentUser, setUserContext]);

  // Close drawer on escape key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMobileDrawerOpen(false);
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  const activeNavItem = navItems.find((n) => n.id === activeTab);
  const currentTitle = headerTitle || activeNavItem?.label || t.dashboard || "Overview";

  // Role display helper matching the reference image badge
  const getRoleBadge = (role?: UserRole) => {
    switch (role) {
      case "SUPER_ADMIN":
        return { label: "SUPER ADMIN", color: "bg-purple-400/20 text-purple-300 border-purple-400/30" };
      case "PRINCIPAL":
        return { label: "PRINCIPAL / OWNER", color: "bg-emerald-400/20 text-emerald-300 border-emerald-400/30" };
      case "TEACHER":
        return { label: "FACULTY / TEACHER", color: "bg-blue-400/20 text-blue-300 border-blue-400/30" };
      case "ACCOUNTANT":
        return { label: "ACCOUNTS / BURSAR", color: "bg-amber-400/20 text-amber-300 border-amber-400/30" };
      case "STUDENT_PARENT":
        return { label: "STUDENT / PARENT", color: "bg-indigo-400/20 text-indigo-300 border-indigo-400/30" };
      default:
        return { label: "USER", color: "bg-slate-400/20 text-slate-300 border-slate-400/30" };
    }
  };

  const roleInfo = getRoleBadge(currentUser?.role);

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A] flex flex-col md:flex-row font-sans selection:bg-emerald-100 selection:text-emerald-900 w-full relative">
      {/* ========================================================================= */}
      {/* 1. DESKTOP FIXED DEEP FOREST-EMERALD SIDEBAR (w-64) */}
      {/* ========================================================================= */}
      <aside className="hidden md:flex fixed inset-y-0 left-0 rtl:left-auto rtl:right-0 w-64 bg-[#0B3B2E] border-r rtl:border-r-0 rtl:border-l border-[#082C22] text-white flex-col justify-between h-screen z-30 shadow-xl flex-shrink-0">
        {/* Top of Sidebar: Brand & School Tenant Selector Card */}
        <div className="p-4 border-b border-white/10 flex-shrink-0">
          <Link href="/" className="flex items-center gap-2.5 group">
            <div className="w-9 h-9 rounded-xl bg-white/10 border border-white/15 flex items-center justify-center text-white shadow-xs group-hover:scale-105 transition-transform">
              <GraduationCap className="w-5 h-5 text-emerald-300" />
            </div>
            <div className="min-w-0">
              <span className="font-extrabold tracking-tight text-white text-base block leading-tight">
                Attendlix<span className="text-emerald-400">.</span>
              </span>
              <span className="text-[9px] font-bold text-emerald-200/70 uppercase tracking-widest block">
                School ERP
              </span>
            </div>
          </Link>

          {/* School Details Card */}
          <div className="mt-3.5 p-2.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/10 text-white space-y-1 transition-all">
            <div className="flex items-center justify-between">
              <div className="font-bold text-white text-xs truncate" title={schoolName}>
                {schoolName}
              </div>
              <ChevronRight className="w-3.5 h-3.5 text-emerald-200/70 rtl:rotate-180" />
            </div>
            <div className="flex items-center justify-between text-[10px] text-emerald-200/70">
              <span>{schoolCity}</span>
              {tenantId && (
                <span className="font-mono text-emerald-300 font-semibold truncate max-w-[90px]" title={tenantId}>
                  {tenantId.length > 12 ? tenantId.substring(0, 10) + "..." : tenantId}
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Middle of Sidebar: Vertical Navigation Links */}
        <div className="flex-1 py-3 px-3 space-y-1 overflow-y-auto sidebar-scroll">
          <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-200/50 px-3 pb-1 block">
            Navigation
          </span>
          <nav className="space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onTabChange(item.id)}
                  className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all group min-h-[42px] ${
                    isActive
                      ? "bg-white/15 backdrop-blur-sm border border-white/15 text-white font-bold shadow-xs"
                      : "text-emerald-100/75 hover:text-white hover:bg-white/10"
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <Icon
                      className={`w-4 h-4 flex-shrink-0 transition-colors ${
                        isActive ? "text-white" : "text-emerald-300/70 group-hover:text-white"
                      }`}
                    />
                    <span className="truncate">{item.label}</span>
                  </div>
                  {item.badge !== undefined && (
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        isActive
                          ? "bg-white/20 text-white"
                          : "bg-emerald-950/60 text-emerald-300 border border-emerald-700/40"
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Bottom of Sidebar: User Profile Card & Sign Out */}
        <div className="p-3 border-t border-white/10 bg-black/20 flex-shrink-0">
          <div className="flex items-center justify-between gap-2 p-2 rounded-xl bg-white/5 border border-white/10">
            <div className="flex items-center gap-2.5 min-w-0">
              {currentUser?.avatar_url ? (
                <img
                  src={currentUser.avatar_url}
                  alt={currentUser.name}
                  className="w-8 h-8 rounded-full object-cover flex-shrink-0 border border-emerald-400/40 shadow-2xs"
                />
              ) : (
                <div className="w-8 h-8 rounded-full bg-slate-950 text-emerald-400 flex items-center justify-center font-bold text-xs flex-shrink-0 border border-emerald-500/40">
                  {(currentUser?.name || "U").substring(0, 2).toUpperCase()}
                </div>
              )}
              <div className="min-w-0">
                <span className="font-bold text-white text-xs truncate block" title={currentUser?.name}>
                  {currentUser?.name || "User"}
                </span>
                <span
                  className={`inline-block px-1.5 py-0.2 rounded text-[9px] font-bold uppercase tracking-wider border ${roleInfo.color}`}
                >
                  {roleInfo.label}
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={onLogout}
              className="p-1.5 rounded-lg text-white/60 hover:text-white hover:bg-white/10 transition-colors flex-shrink-0 min-h-[32px] min-w-[32px] flex items-center justify-center"
              title={t.signOut || "Sign Out"}
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* ========================================================================= */}
      {/* 2. MOBILE TOP HEADER (< 768px) */}
      {/* ========================================================================= */}
      <div className="md:hidden sticky top-0 z-40 bg-[#0B3B2E] text-white border-b border-[#082C22]">
        <div className="px-2.5 sm:px-3 py-2 flex items-center justify-between gap-1.5 min-h-[56px] max-w-full overflow-x-clip">
          {/* Left: Hamburger + Compact Brand */}
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={() => setMobileDrawerOpen(true)}
              className="p-2 rounded-xl text-white hover:bg-white/10 border border-white/15 min-h-[44px] min-w-[44px] flex items-center justify-center flex-shrink-0 transition-colors cursor-pointer"
              aria-label="Open Navigation Menu"
            >
              <Menu className="w-5 h-5" />
            </button>

            <Link href="/" className="flex items-center gap-1.5 min-w-0">
              <div className="w-8 h-8 rounded-lg bg-white/10 border border-white/15 flex items-center justify-center text-emerald-300 shadow-2xs flex-shrink-0">
                <GraduationCap className="w-4 h-4" />
              </div>
              <span className="font-extrabold tracking-tight text-white text-sm sm:text-base truncate">Attendlix</span>
            </Link>
          </div>

          {/* Right: Extra header items (Wi-Fi, etc.) + Notification Bell + Language Toggle */}
          <div className="flex items-center gap-1.5 flex-shrink-0 min-w-0">
            {headerExtra}

            {/* Mobile Notification Bell */}
            <NotificationBellContainer variant="mobile" />

            <LanguageToggle className="px-2.5 text-[11px]" />
          </div>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* 3. MOBILE SLIDE-OVER DRAWER MENU (< 768px) */}
      {/* ========================================================================= */}
      {mobileDrawerOpen && (
        <div className="fixed inset-0 z-50 flex md:hidden">
          {/* Backdrop */}
          <div
            className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs transition-opacity"
            onClick={() => setMobileDrawerOpen(false)}
          />

          {/* Slide-over Drawer Panel */}
          <div className="relative w-72 max-w-[85vw] bg-[#0B3B2E] text-white h-full shadow-2xl z-50 flex flex-col justify-between p-4 space-y-4 overflow-y-auto sidebar-scroll border-r rtl:border-r-0 rtl:border-l border-[#082C22]">
            <div className="space-y-4">
              {/* Drawer Header */}
              <div className="flex items-center justify-between border-b border-white/10 pb-3">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-lg bg-white/10 border border-white/15 flex items-center justify-center text-emerald-300 shadow-2xs">
                    <GraduationCap className="w-4 h-4" />
                  </div>
                  <div>
                    <span className="font-bold text-white text-sm block">Attendlix</span>
                    <span className="text-[10px] text-emerald-200/70 truncate block max-w-[140px]">
                      {schoolName}
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setMobileDrawerOpen(false)}
                  className="p-2 rounded-xl text-white/70 hover:text-white hover:bg-white/10 min-h-[44px] min-w-[44px] flex items-center justify-center cursor-pointer"
                  aria-label="Close Navigation Menu"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* User Profile in Drawer */}
              <div className="p-3 rounded-xl bg-white/10 border border-white/10 flex items-center gap-2.5">
                {currentUser?.avatar_url && !drawerAvatarError ? (
                  <img
                    src={currentUser.avatar_url}
                    alt={currentUser.name}
                    onError={() => setDrawerAvatarError(true)}
                    className="w-9 h-9 rounded-full object-cover flex-shrink-0 border border-emerald-400/40 shadow-2xs"
                  />
                ) : (
                  <div className="w-9 h-9 rounded-full bg-[#0B3B2E] text-emerald-300 flex items-center justify-center font-bold text-xs flex-shrink-0 border border-emerald-500/40">
                    {(currentUser?.name || "U").substring(0, 2).toUpperCase()}
                  </div>
                )}
                <div className="min-w-0 flex-1 space-y-0.5">
                  <div className="font-bold text-white text-xs truncate">{currentUser?.name}</div>
                  <div className="flex items-center justify-between">
                    <span
                      className={`inline-block px-1.5 py-0.2 rounded text-[9px] font-bold uppercase tracking-wider border ${roleInfo.color}`}
                    >
                      {roleInfo.label}
                    </span>
                    <span className="text-[10px] text-emerald-200/70 truncate max-w-[90px]">{schoolCity}</span>
                  </div>
                </div>
              </div>

              {/* Navigation Links in Drawer */}
              <div className="space-y-1">
                <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-200/50 px-2 block mb-1">
                  Navigation
                </span>
                <nav className="space-y-1">
                  {navItems.map((item) => {
                    const Icon = item.icon;
                    const isActive = activeTab === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          onTabChange(item.id);
                          setMobileDrawerOpen(false);
                        }}
                        className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-semibold text-start transition-all min-h-[44px] ${
                          isActive
                            ? "bg-white/15 backdrop-blur-sm border border-white/15 text-white font-bold shadow-xs"
                            : "text-emerald-100/75 hover:bg-white/10 hover:text-white"
                        }`}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <Icon
                            className={`w-4 h-4 flex-shrink-0 ${
                              isActive ? "text-white" : "text-emerald-300/70"
                            }`}
                          />
                          <span className="truncate">{item.label}</span>
                        </div>
                        {item.badge !== undefined && (
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                              isActive
                                ? "bg-white/20 text-white"
                                : "bg-emerald-950/60 text-emerald-300 border border-emerald-700/40"
                            }`}
                          >
                            {item.badge}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </nav>
              </div>
            </div>

            {/* Drawer Footer Actions */}
            <div className="border-t border-white/10 pt-3 space-y-2">
              <button
                type="button"
                onClick={() => {
                  setMobileDrawerOpen(false);
                  onLogout();
                }}
                className="w-full py-2.5 px-3 rounded-xl border border-rose-400/30 text-rose-300 bg-rose-500/15 hover:bg-rose-500/25 text-xs font-bold flex items-center justify-center gap-2 min-h-[44px] transition-all"
              >
                <LogOut className="w-4 h-4" />
                <span>{t.signOut || "Sign Out"}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 4. MAIN CONTENT AREA WITH TOP UTILITY BAR (flex-1) */}
      {/* ========================================================================= */}
      <div className="flex-1 flex flex-col min-w-0 min-h-screen bg-[#F8FAFC] md:pl-64 rtl:md:pl-0 rtl:md:pr-64 transition-all">
        {/* Desktop Top Utility Bar (Breadcrumb, Search, Notification Bell, Profile, Language) */}
        <header className="hidden md:flex sticky top-0 z-20 bg-white/95 backdrop-blur-xs border-b border-slate-100 px-6 lg:px-8 py-3 min-h-[58px] items-center justify-between gap-4 shadow-2xs">
          {/* Left: School Breadcrumb */}
          <div className="flex items-center gap-1.5 text-xs min-w-0">
            <span className="font-medium text-slate-400">{schoolName}</span>
            <span className="text-slate-300 rtl:rotate-180">/</span>
            <span className="font-bold text-slate-900 truncate">{currentTitle}</span>
          </div>

          {/* Right: Notification Bell + Profile Shortcut + Extra + Language Toggle */}
          <div className="flex items-center gap-2.5 flex-shrink-0">
            {/* Notification Bell with Dropdown */}
            <NotificationBellContainer variant="desktop" />

            {/* Profile Shortcut Icon / Avatar */}
            <button
              type="button"
              onClick={() => onTabChange("settings")}
              className="relative rounded-full hover:ring-2 hover:ring-emerald-500/50 transition-all flex items-center justify-center overflow-hidden border border-slate-200/80 bg-white shadow-2xs w-8 h-8 flex-shrink-0"
              title={currentUser?.name || "Profile Settings"}
            >
              {currentUser?.avatar_url && !headerAvatarError ? (
                <img
                  src={currentUser.avatar_url}
                  alt={currentUser.name}
                  onError={() => setHeaderAvatarError(true)}
                  className="w-full h-full object-cover rounded-full"
                />
              ) : currentUser?.name ? (
                <div className="w-full h-full bg-[#0B3B2E] text-emerald-300 flex items-center justify-center text-[11px] font-bold">
                  {currentUser.name.substring(0, 2).toUpperCase()}
                </div>
              ) : (
                <UserIcon className="w-4 h-4 text-slate-500" />
              )}
            </button>

            {headerExtra}

            {/* Language Toggle Pill */}
            <LanguageToggle />
          </div>
        </header>

        {/* Dynamic Page Content */}
        <main className="flex-1 w-full p-4 sm:p-6 lg:p-8 space-y-6">
          {children}
        </main>
      </div>
    </div>
  );
}
