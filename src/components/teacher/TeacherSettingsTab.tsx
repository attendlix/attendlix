"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  User as UserIcon,
  ShieldCheck,
  Eye,
  EyeOff,
  BookOpen,
  Globe,
  Wifi,
  WifiOff,
  RefreshCw,
  Bell,
  LogOut,
  Check,
  Save,
  Lock,
  CalendarDays,
  Upload,
} from "lucide-react";
import {
  SchoolClass,
  StaffAttendanceRecord,
  TimetableSlot,
  User,
} from "@/lib/types";
import {
  getTodayDateStr,
  updateUserPassword,
  updateUserProfile,
} from "@/lib/store";
import { useLanguage } from "@/context/LanguageContext";
import {
  ConfirmDialog,
  Eyebrow,
  Reveal,
  SectionCard,
  getInitials,
} from "@/components/principal/ui";
import {
  TeacherTextSize,
  getTeacherMonthSummary,
  isDemoTeacherAccount,
} from "@/lib/teacherData";

interface TeacherSettingsTabProps {
  user: User;
  assignedClasses: SchoolClass[];
  teacherSchedule: TimetableSlot[];
  teacherStaffHistory: StaffAttendanceRecord[];
  isOnline: boolean;
  offlineBatchCount: number;
  offlineRecordCount: number;
  isSyncing: boolean;
  textSize: TeacherTextSize;
  onChangeTextSize: (size: TeacherTextSize) => void;
  onSyncNow: () => void;
  onUserUpdated: (updated: User) => void;
  onLogout: () => void;
  onShowToast: (message: string) => void;
}

const EMERALD_MONOGRAMS = [
  { id: "deep", bg1: "#052E2B", bg2: "#059669", label: "Deep Emerald" },
  { id: "forest", bg1: "#064E3B", bg2: "#10B981", label: "Forest" },
  { id: "jade", bg1: "#047857", bg2: "#34D399", label: "Bright Jade" },
  { id: "pine", bg1: "#022C22", bg2: "#047857", label: "Midnight Pine" },
];

function buildMonogramDataUri(initials: string, bg1: string, bg2: string): string {
  const safe = initials.replace(/[^A-Z0-9]/gi, "").slice(0, 2) || "TR";
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128" viewBox="0 0 128 128"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="${bg1}"/><stop offset="100%" stop-color="${bg2}"/></linearGradient></defs><rect width="128" height="128" rx="64" fill="url(#g)"/><text x="50%" y="54%" dominant-baseline="middle" text-anchor="middle" fill="#FFFFFF" font-family="Plus Jakarta Sans, Inter, sans-serif" font-size="46" font-weight="700">${safe}</text></svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

export default function TeacherSettingsTab({
  user,
  assignedClasses,
  teacherSchedule,
  isOnline,
  offlineBatchCount,
  offlineRecordCount,
  isSyncing,
  textSize,
  onChangeTextSize,
  onSyncNow,
  onUserUpdated,
  onLogout,
  onShowToast,
}: TeacherSettingsTabProps) {
  const { lang, setLang, isRtl } = useLanguage();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [name, setName] = useState(user.name);
  const [phone, setPhone] = useState(user.phone || "");
  const [email, setEmail] = useState(user.email || "");
  const [avatarUrl, setAvatarUrl] = useState(user.avatar_url || "");
  const [savingProfile, setSavingProfile] = useState(false);

  // CNIC reveal with confirmation (backend has no cnic field on User; only show demo sample in demo mode)
  const isDemo = isDemoTeacherAccount(user);
  const [cnicRevealed, setCnicRevealed] = useState(false);
  const [confirmCnicOpen, setConfirmCnicOpen] = useState(false);

  // Password update
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [pwNotice, setPwNotice] = useState<string | null>(null);

  // Notification Preferences (localStorage per teacher)
  const [notifPrefs, setNotifPrefs] = useState({
    parentChat: true,
    urgentNotices: true,
    rollCallReminders: true,
  });

  useEffect(() => {
    setName(user.name);
    setPhone(user.phone || "");
    setEmail(user.email || "");
    setAvatarUrl(user.avatar_url || "");
    if (typeof window !== "undefined") {
      try {
        const raw = window.localStorage.getItem(`attendlix_notif_prefs_${user.id}`);
        if (raw) setNotifPrefs(JSON.parse(raw));
      } catch {
        // Ignore
      }
    }
  }, [user]);

  const initials = getInitials(name || user.name);

  // Derive teacher's classes + subjects cleanly from live timetable & class assignments
  const classesAndSubjects = useMemo(() => {
    return assignedClasses.map((cls) => {
      const subjs = Array.from(
        new Set(
          teacherSchedule
            .filter((s) => s.class_id === cls.id)
            .map((s) => s.subject)
            .filter(Boolean)
        )
      );
      const isClassTeacher =
        (cls.class_teacher_name || "").trim().toLowerCase() ===
        user.name.trim().toLowerCase();
      return { cls, subjs, isClassTeacher };
    });
  }, [assignedClasses, teacherSchedule, user.name]);

  const monthSummary = useMemo(
    () => getTeacherMonthSummary(user.school_id, user.id, getTodayDateStr().slice(0, 7)),
    [user.school_id, user.id]
  );

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setSavingProfile(true);
    const res = await updateUserProfile(user.id, {
      name: name.trim(),
      phone: phone.trim(),
      email: email.trim(),
      avatar_url: avatarUrl,
    });
    setSavingProfile(false);
    if (res.success && res.user) {
      onUserUpdated(res.user);
      onShowToast(isRtl ? "پروفائل محفوظ ہو گئی ✓" : "Profile saved ✓");
    } else {
      onShowToast(res.error || "Unable to save profile");
    }
  };

  const handleAvatarUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 1024 * 1024) {
      onShowToast(isRtl ? "تصویر 1MB سے کم ہونی چاہیے" : "Image must be under 1MB");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") setAvatarUrl(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const handleSavePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwNotice(null);
    if (newPassword.length < 8) {
      setPwNotice(
        isRtl ? "نیا پاس ورڈ کم از کم 8 حروف کا ہونا چاہیے" : "Password must be at least 8 characters"
      );
      return;
    }
    if (user.tempPassword && currentPassword && currentPassword !== user.tempPassword) {
      setPwNotice(isRtl ? "موجودہ پاس ورڈ غلط ہے" : "Current password does not match");
      return;
    }
    const res = await updateUserPassword(newPassword);
    if (res.success) {
      setCurrentPassword("");
      setNewPassword("");
      setPwNotice(null);
      onShowToast(isRtl ? "پاس ورڈ اپ ڈیٹ ہو گیا ✓" : "Password updated ✓");
    } else {
      setPwNotice(res.error || "Could not update password");
    }
  };

  const toggleNotifPref = (key: keyof typeof notifPrefs) => {
    const next = { ...notifPrefs, [key]: !notifPrefs[key] };
    setNotifPrefs(next);
    if (typeof window !== "undefined") {
      try {
        window.localStorage.setItem(`attendlix_notif_prefs_${user.id}`, JSON.stringify(next));
      } catch {
        // Ignore
      }
    }
  };

  return (
    <div className="space-y-4 sm:space-y-5">
      {/* Header */}
      <Reveal index={0}>
        <div>
          <Eyebrow className="mb-1">
            {isRtl ? "میری پروفائل اور ترتیبات" : "TEACHER ACCOUNT"}
          </Eyebrow>
          <h1 className="text-2xl font-extrabold text-[#052E2B]">
            {isRtl ? "ذاتی ترتیبات" : "Personal Settings"}
          </h1>
        </div>
      </Reveal>

      {/* Profile & Emerald Monograms */}
      <Reveal index={1}>
        <SectionCard>
          <form onSubmit={handleSaveProfile} className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center gap-4 pb-4 border-b border-emerald-100">
              {avatarUrl ? (
                <img
                  src={avatarUrl}
                  alt={name}
                  className="w-16 h-16 rounded-full object-cover border-2 border-[#059669]/40 flex-shrink-0"
                />
              ) : (
                <div className="w-16 h-16 rounded-full bg-gradient-to-br from-[#059669] to-[#052E2B] text-white text-xl font-extrabold flex items-center justify-center flex-shrink-0">
                  {initials}
                </div>
              )}

              <div className="space-y-2">
                <p className="text-sm font-bold text-[#052E2B]">
                  {isRtl ? "ایمرالڈ مونوگرام منتخب کریں یا تصویر لگائیں" : "Emerald Monogram or Photo"}
                </p>
                <div className="flex flex-wrap items-center gap-2">
                  {EMERALD_MONOGRAMS.map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setAvatarUrl(buildMonogramDataUri(initials, m.bg1, m.bg2))}
                      title={m.label}
                      className="w-10 h-10 rounded-full text-white text-xs font-bold flex items-center justify-center border-2 border-white shadow-sm cursor-pointer"
                      style={{ background: `linear-gradient(135deg, ${m.bg1}, ${m.bg2})` }}
                    >
                      {initials}
                    </button>
                  ))}

                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleAvatarUpload}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="px-3.5 py-2 min-h-[44px] rounded-full bg-[#F6FAF8] hover:bg-[#ECFDF5] border border-emerald-200 text-xs font-bold text-[#052E2B] inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Upload className="w-3.5 h-3.5 text-[#059669]" />
                    <span>{isRtl ? "تصویر اپلوڈ" : "Upload Photo"}</span>
                  </button>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-[#052E2B] mb-1">
                  {isRtl ? "پورا نام" : "Full Name"}
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-4 py-2.5 min-h-[48px] rounded-2xl bg-[#F6FAF8] border border-emerald-200 focus:border-[#059669] focus:outline-none text-sm text-[#052E2B]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#052E2B] mb-1">
                  {isRtl ? "فون نمبر" : "Phone Number"}
                </label>
                <input
                  type="text"
                  dir="ltr"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full px-4 py-2.5 min-h-[48px] rounded-2xl bg-[#F6FAF8] border border-emerald-200 focus:border-[#059669] focus:outline-none text-sm text-[#052E2B]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#052E2B] mb-1">
                  {isRtl ? "ای میل" : "Email Address"}
                </label>
                <input
                  type="email"
                  dir="ltr"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-4 py-2.5 min-h-[48px] rounded-2xl bg-[#F6FAF8] border border-emerald-200 focus:border-[#059669] focus:outline-none text-sm text-[#052E2B]"
                />
              </div>

              {/* Masked CNIC with Tap-to-Reveal Confirmation */}
              <div>
                <label className="block text-xs font-bold text-[#052E2B] mb-1">
                  {isRtl ? "شناختی کارڈ نمبر (CNIC)" : "CNIC (Protected)"}
                </label>
                <div className="px-4 py-2 min-h-[48px] rounded-2xl bg-[#F6FAF8] border border-emerald-200 flex items-center justify-between gap-2">
                  <span className="text-sm font-bold text-[#052E2B] tabular-nums" dir="ltr">
                    {isDemo
                      ? cnicRevealed
                        ? "35202-4819203-1"
                        : "35202-*******-1"
                      : isRtl
                      ? "اسکول ریکارڈ میں محفوظ نہیں"
                      : "Not stored on file"}
                  </span>
                  {isDemo && (
                    <button
                      type="button"
                      onClick={() => {
                        if (cnicRevealed) setCnicRevealed(false);
                        else setConfirmCnicOpen(true);
                      }}
                      className="px-3 py-1 min-h-[36px] rounded-full bg-white border border-emerald-200 text-xs font-bold text-[#059669] inline-flex items-center gap-1 cursor-pointer"
                    >
                      {cnicRevealed ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                      <span>
                        {cnicRevealed
                          ? isRtl
                            ? "چھپائیں"
                            : "Hide"
                          : isRtl
                          ? "دیکھیں"
                          : "Reveal"}
                      </span>
                    </button>
                  )}
                </div>
                {!isDemo && (
                  <p className="text-[11px] text-[#5B6B66] mt-1">
                    {isRtl
                      ? "CNIC سرور اسٹوریج جلد دستیاب ہوگا۔"
                      : "CNIC backend storage coming soon."}
                  </p>
                )}
              </div>
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={savingProfile}
                className="w-full sm:w-auto px-6 py-2.5 min-h-[48px] rounded-full bg-[#059669] hover:bg-[#047857] text-white text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <Save className="w-4 h-4" />
                <span>{isRtl ? "پروفائل محفوظ کریں" : "Save Profile"}</span>
              </button>
            </div>
          </form>
        </SectionCard>
      </Reveal>

      {/* My Classes & Subjects + Leave Balance Summary */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Reveal index={2}>
          <SectionCard className="h-full">
            <Eyebrow className="mb-2">
              {isRtl ? "میری کلاسز اور مضامین" : "MY CLASSES & SUBJECTS"}
            </Eyebrow>
            <div className="space-y-2.5">
              {classesAndSubjects.length === 0 ? (
                <p className="text-xs text-[#5B6B66]">
                  {isRtl ? "کوئی کلاس تفویض نہیں کی گئی۔" : "No classes assigned yet."}
                </p>
              ) : (
                classesAndSubjects.map(({ cls, subjs, isClassTeacher }) => (
                  <div
                    key={cls.id}
                    className="p-3 rounded-2xl bg-[#F6FAF8] border border-emerald-100 flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-[#052E2B]">
                        {cls.name} ({cls.section})
                      </p>
                      <p className="text-xs text-[#5B6B66] truncate">
                        {subjs.length > 0
                          ? subjs.join(" • ")
                          : isRtl
                          ? "کلاس ٹیچر ذمہ داری"
                          : "Class teacher homeroom"}
                      </p>
                    </div>
                    {isClassTeacher && (
                      <span className="px-2.5 py-0.5 rounded-full bg-[#ECFDF5] border border-emerald-200 text-[#059669] text-[11px] font-bold flex-shrink-0">
                        {isRtl ? "کلاس ٹیچر" : "Class Teacher"}
                      </span>
                    )}
                  </div>
                ))
              )}
            </div>
          </SectionCard>
        </Reveal>

        <Reveal index={3}>
          <SectionCard className="h-full">
            <Eyebrow className="mb-2">
              {isRtl ? "رخصت اور حاضری کا ریکارڈ" : "LEAVE BALANCE & STATUS"}
            </Eyebrow>
            <div className="space-y-3">
              <div className="p-3.5 rounded-2xl bg-[#ECFDF5] border border-emerald-200 flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <CalendarDays className="w-5 h-5 text-[#059669]" />
                  <div>
                    <p className="text-sm font-bold text-[#052E2B]">
                      {isRtl ? "اس ماہ منظور شدہ رخصت" : "Recorded Leaves This Month"}
                    </p>
                    <p className="text-xs text-[#5B6B66]">
                      {monthSummary.present} {isRtl ? "حاضر" : "Present"} • {monthSummary.late}{" "}
                      {isRtl ? "تاخیر" : "Late"}
                    </p>
                  </div>
                </div>
                <span className="text-2xl font-extrabold text-[#059669] tabular-nums">
                  {monthSummary.onLeave}
                </span>
              </div>
              <p className="text-xs text-[#5B6B66] leading-relaxed">
                {isRtl
                  ? "آن لائن رخصت کی درخواست اور سالانہ کوٹہ بیلنس جلد شامل کیا جائے گا۔ فی الحال رخصت کے لیے پرنسپل آفس سے رجوع کریں۔"
                  : "Online leave requests and annual quota tracking are coming soon. Contact your Principal's office to submit a leave request."}
              </p>
            </div>
          </SectionCard>
        </Reveal>
      </div>

      {/* Language + Text Size + Offline Storage / Sync */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Reveal index={4}>
          <SectionCard className="h-full space-y-4">
            <div>
              <Eyebrow className="mb-2">
                {isRtl ? "زبان اور متن کا سائز" : "LANGUAGE & DISPLAY"}
              </Eyebrow>
              <div className="space-y-3">
                <div>
                  <p className="text-xs font-bold text-[#052E2B] mb-1.5">
                    {isRtl ? "پڑھنے کی زبان" : "App Language"}
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setLang("en")}
                      className={`min-h-[48px] rounded-2xl border text-sm font-bold cursor-pointer ${
                        lang === "en"
                          ? "bg-[#059669] border-[#059669] text-white"
                          : "bg-[#F6FAF8] border-emerald-200 text-[#052E2B]"
                      }`}
                    >
                      English (LTR)
                    </button>
                    <button
                      type="button"
                      onClick={() => setLang("ur")}
                      className={`min-h-[48px] rounded-2xl border text-sm font-bold cursor-pointer ${
                        lang === "ur"
                          ? "bg-[#059669] border-[#059669] text-white"
                          : "bg-[#F6FAF8] border-emerald-200 text-[#052E2B]"
                      }`}
                    >
                      اردو (RTL)
                    </button>
                  </div>
                </div>

                <div>
                  <p className="text-xs font-bold text-[#052E2B] mb-1.5">
                    {isRtl ? "تحریر کا سائز" : "Text Size Preference"}
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => onChangeTextSize("comfortable")}
                      className={`min-h-[48px] rounded-2xl border text-sm font-bold cursor-pointer ${
                        textSize === "comfortable"
                          ? "bg-[#059669] border-[#059669] text-white"
                          : "bg-[#F6FAF8] border-emerald-200 text-[#052E2B]"
                      }`}
                    >
                      {isRtl ? "معیاری" : "Standard (14px+)"}
                    </button>
                    <button
                      type="button"
                      onClick={() => onChangeTextSize("large")}
                      className={`min-h-[48px] rounded-2xl border text-sm font-bold cursor-pointer ${
                        textSize === "large"
                          ? "bg-[#059669] border-[#059669] text-white"
                          : "bg-[#F6FAF8] border-emerald-200 text-[#052E2B]"
                      }`}
                    >
                      {isRtl ? "بڑا سائز" : "Large Text"}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </SectionCard>
        </Reveal>

        <Reveal index={5}>
          <SectionCard className="h-full space-y-4">
            <Eyebrow className="mb-1">
              {isRtl ? "فون اسٹوریج اور سنک" : "OFFLINE STORAGE & SYNC"}
            </Eyebrow>
            <div
              className={`p-3.5 rounded-2xl border flex items-start gap-3 ${
                !isOnline || offlineRecordCount > 0
                  ? "bg-amber-50 border-amber-200 text-amber-950"
                  : "bg-[#ECFDF5] border-emerald-200 text-[#052E2B]"
              }`}
            >
              {isOnline ? (
                <Wifi className="w-5 h-5 text-[#059669] mt-0.5 flex-shrink-0" />
              ) : (
                <WifiOff className="w-5 h-5 text-amber-700 mt-0.5 flex-shrink-0" />
              )}
              <div className="text-xs space-y-1">
                <p className="font-bold text-sm">
                  {isOnline
                    ? isRtl
                      ? "آن لائن منسلک"
                      : "Connected Online"
                    : isRtl
                    ? "آف لائن موڈ"
                    : "Offline Mode"}
                </p>
                <p>
                  {offlineRecordCount > 0
                    ? isRtl
                      ? `${offlineBatchCount} بیچ (${offlineRecordCount} ریکارڈ) فون پر محفوظ ہیں۔`
                      : `${offlineBatchCount} class batch(es) (${offlineRecordCount} records) waiting on this phone.`
                    : isRtl
                    ? "کوئی ریکارڈ سنک کے لیے باقی نہیں۔"
                    : "All local attendance data is synced."}
                </p>
              </div>
            </div>

            {offlineBatchCount > 0 && isOnline && (
              <button
                type="button"
                disabled={isSyncing}
                onClick={onSyncNow}
                className="w-full px-5 py-2.5 min-h-[48px] rounded-full bg-[#059669] hover:bg-[#047857] text-white text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <RefreshCw className={`w-4 h-4 ${isSyncing ? "animate-spin" : ""}`} />
                <span>{isRtl ? "ابھی سنک کریں" : "Sync Queued Records Now"}</span>
              </button>
            )}

            {/* Notification Preferences */}
            <div className="pt-2 border-t border-emerald-100 space-y-2">
              <p className="text-xs font-bold text-[#052E2B]">
                {isRtl ? "اطلاعات کی ترجیحات" : "Notification Preferences"}
              </p>
              {(
                [
                  {
                    key: "parentChat" as const,
                    en: "Parent chat replies",
                    ur: "والدین کے چیٹ پیغامات",
                  },
                  {
                    key: "urgentNotices" as const,
                    en: "Urgent school circulars",
                    ur: "فوری اسکول اعلانات",
                  },
                  {
                    key: "rollCallReminders" as const,
                    en: "Morning roll-call reminders",
                    ur: "صبح حاضری کی یاد دہانی",
                  },
                ] as const
              ).map((item) => (
                <label
                  key={item.key}
                  className="flex items-center justify-between gap-2 py-1.5 min-h-[44px] cursor-pointer text-sm text-[#052E2B]"
                >
                  <span>{isRtl ? item.ur : item.en}</span>
                  <input
                    type="checkbox"
                    checked={notifPrefs[item.key]}
                    onChange={() => toggleNotifPref(item.key)}
                    className="w-5 h-5 accent-[#059669]"
                  />
                </label>
              ))}
            </div>
          </SectionCard>
        </Reveal>
      </div>

      {/* Password & Security */}
      <Reveal index={6}>
        <SectionCard>
          <Eyebrow className="mb-2">{isRtl ? "اکاؤنٹ سیکیورٹی" : "ACCOUNT SECURITY"}</Eyebrow>
          <form onSubmit={handleSavePassword} className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
            <div>
              <label className="block text-xs font-bold text-[#052E2B] mb-1">
                {isRtl ? "موجودہ پاس ورڈ" : "Current Password"}
              </label>
              <input
                type={showPw ? "text" : "password"}
                required
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                className="w-full px-4 py-2.5 min-h-[48px] rounded-2xl bg-[#F6FAF8] border border-emerald-200 focus:border-[#059669] focus:outline-none text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#052E2B] mb-1">
                {isRtl ? "نیا پاس ورڈ (کم از کم 8 حروف)" : "New Password (min 8 chars)"}
              </label>
              <div className="relative">
                <input
                  type={showPw ? "text" : "password"}
                  required
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="w-full ps-4 pe-11 py-2.5 min-h-[48px] rounded-2xl bg-[#F6FAF8] border border-emerald-200 focus:border-[#059669] focus:outline-none text-sm"
                />
                <button
                  type="button"
                  onClick={() => setShowPw((p) => !p)}
                  aria-label="Toggle password visibility"
                  className="absolute end-3 top-1/2 -translate-y-1/2 text-[#5B6B66] cursor-pointer"
                >
                  {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>
            <button
              type="submit"
              className="px-5 py-2.5 min-h-[48px] rounded-full bg-[#059669] hover:bg-[#047857] text-white text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <Lock className="w-4 h-4" />
              <span>{isRtl ? "پاس ورڈ تبدیل کریں" : "Update Password"}</span>
            </button>
          </form>
          {pwNotice && <p className="text-xs font-bold text-rose-700 mt-2">{pwNotice}</p>}
        </SectionCard>
      </Reveal>

      {/* Sign Out at Bottom */}
      <Reveal index={7}>
        <SectionCard className="border-rose-200/80">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="text-base font-bold text-[#052E2B]">
                {isRtl ? "سیشن ختم کریں" : "Sign Out of Attendlix"}
              </h3>
              <p className="text-xs text-[#5B6B66]">
                {isRtl
                  ? "فون میں محفوظ آف لائن ڈیٹا محفوظ رہے گا۔"
                  : "Any offline queued attendance remains safely stored on this device."}
              </p>
            </div>
            <button
              type="button"
              onClick={onLogout}
              className="w-full sm:w-auto px-6 py-3 min-h-[48px] rounded-full bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-700 text-sm font-extrabold inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              <span>{isRtl ? "سائن آؤٹ" : "Sign Out"}</span>
            </button>
          </div>
        </SectionCard>
      </Reveal>

      {/* CNIC Reveal Confirmation */}
      <ConfirmDialog
        open={confirmCnicOpen}
        title={isRtl ? "شناختی کارڈ نمبر دیکھیں؟" : "Reveal Protected CNIC?"}
        message={
          isRtl
            ? "کیا آپ واقعی اپنا پورا شناختی کارڈ نمبر اسکرین پر دیکھنا چاہتے ہیں؟"
            : "Confirm you want to display your full masked CNIC number on screen."
        }
        confirmLabel={isRtl ? "دکھائیں" : "Reveal CNIC"}
        cancelLabel={isRtl ? "منسوخ" : "Cancel"}
        onConfirm={() => {
          setConfirmCnicOpen(false);
          setCnicRevealed(true);
        }}
        onCancel={() => setConfirmCnicOpen(false)}
      />
    </div>
  );
}
