"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  User as UserIcon,
  Upload,
  Lock,
  Eye,
  EyeOff,
  CheckCircle2,
  AlertCircle,
  Save,
  Bell,
  Globe,
  Monitor,
  Check,
} from "lucide-react";
import { User } from "@/lib/types";
import { updateUserProfile, updateUserPassword } from "@/lib/store";
import { useLanguage } from "@/context/LanguageContext";
import { useNotifications } from "@/context/NotificationContext";
import { getInitials } from "@/components/principal/ui";

interface UserSettingsTabProps {
  currentUser: User | null;
  onUserUpdate?: (updatedUser: User) => void;
}

const MONOGRAM_THEMES = [
  { id: "deep", bg1: "#052E2B", bg2: "#059669", label: "Deep Emerald" },
  { id: "forest", bg1: "#064E3B", bg2: "#10B981", label: "Forest" },
  { id: "jade", bg1: "#047857", bg2: "#34D399", label: "Bright Jade" },
  { id: "pine", bg1: "#022C22", bg2: "#047857", label: "Midnight Pine" },
];

function buildMonogramDataUri(initials: string, bg1: string, bg2: string): string {
  const safe = initials.replace(/[^A-Z0-9]/gi, "").slice(0, 2) || "PR";
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128" viewBox="0 0 128 128"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="${bg1}"/><stop offset="100%" stop-color="${bg2}"/></linearGradient></defs><rect width="128" height="128" rx="64" fill="url(#g)"/><text x="50%" y="54%" dominant-baseline="middle" text-anchor="middle" fill="#FFFFFF" font-family="Plus Jakarta Sans, Inter, sans-serif" font-size="46" font-weight="700">${safe}</text></svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

function getPasswordStrength(pw: string): { score: number; label: string; labelUr: string; color: string } {
  if (!pw) return { score: 0, label: "Enter at least 8 characters", labelUr: "کم از کم 8 حروف درج کریں", color: "bg-slate-200" };
  if (pw.length < 8) return { score: 1, label: "Too short (min 8 characters)", labelUr: "بہت مختصر (کم از کم 8 حروف)", color: "bg-rose-500" };
  let score = 1;
  if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) score += 1;
  if (/\d/.test(pw)) score += 1;
  if (/[^A-Za-z0-9]/.test(pw) || pw.length >= 12) score += 1;

  if (score <= 1) return { score: 1, label: "Weak", labelUr: "کمزور", color: "bg-rose-500" };
  if (score === 2) return { score: 2, label: "Fair", labelUr: "مناسب", color: "bg-amber-500" };
  if (score === 3) return { score: 3, label: "Strong", labelUr: "مضبوط", color: "bg-emerald-500" };
  return { score: 4, label: "Very strong", labelUr: "انتہائی مضبوط", color: "bg-emerald-600" };
}

export default function UserSettingsTab({ currentUser, onUserUpdate }: UserSettingsTabProps) {
  const { lang, setLang, isRtl } = useLanguage();
  const { notify } = useNotifications();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const initials = getInitials(currentUser?.name || "Principal");

  // Profile fields
  const [name, setName] = useState(currentUser?.name || "");
  const [email, setEmail] = useState(currentUser?.email || "");
  const [phone, setPhone] = useState(currentUser?.phone || "");
  const [avatarPreview, setAvatarPreview] = useState<string>(currentUser?.avatar_url || "");
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileNotice, setProfileNotice] = useState<{ type: "success" | "error"; text: string } | null>(null);

  // Security / Password fields
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [isUpdatingPassword, setIsUpdatingPassword] = useState(false);
  const [passwordNotice, setPasswordNotice] = useState<{ type: "success" | "error"; text: string } | null>(null);

  // Notification Preferences (localStorage scoped per user)
  const [notifPrefs, setNotifPrefs] = useState({
    feeApprovals: true,
    attendanceAlerts: true,
    urgentNotices: true,
  });

  useEffect(() => {
    setName(currentUser?.name || "");
    setEmail(currentUser?.email || "");
    setPhone(currentUser?.phone || "");
    setAvatarPreview(currentUser?.avatar_url || "");

    if (typeof window !== "undefined" && currentUser?.id) {
      try {
        const raw = window.localStorage.getItem(`attendlix_notif_prefs_${currentUser.id}`);
        if (raw) setNotifPrefs(JSON.parse(raw));
      } catch {
        // Ignore parse issues
      }
    }
  }, [currentUser]);

  const monogramPresets = useMemo(
    () =>
      MONOGRAM_THEMES.map((th) => ({
        ...th,
        uri: buildMonogramDataUri(initials, th.bg1, th.bg2),
      })),
    [initials]
  );

  const handleToggleNotifPref = (key: keyof typeof notifPrefs) => {
    const next = { ...notifPrefs, [key]: !notifPrefs[key] };
    setNotifPrefs(next);
    if (typeof window !== "undefined" && currentUser?.id) {
      window.localStorage.setItem(`attendlix_notif_prefs_${currentUser.id}`, JSON.stringify(next));
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !file.type.startsWith("image/")) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement("canvas");
        const maxSize = 256;
        let width = img.width;
        let height = img.height;
        if (width > height && width > maxSize) {
          height = Math.round((height * maxSize) / width);
          width = maxSize;
        } else if (height > maxSize) {
          width = Math.round((width * maxSize) / height);
          height = maxSize;
        }
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        if (ctx) {
          ctx.drawImage(img, 0, 0, width, height);
          const dataUrl = canvas.toDataURL("image/jpeg", 0.85);
          setAvatarPreview(dataUrl);
        }
      };
      img.src = event.target?.result as string;
    };
    reader.readAsDataURL(file);
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) return;
    if (!name.trim()) {
      setProfileNotice({ type: "error", text: isRtl ? "نام درج کرنا لازمی ہے۔" : "Name cannot be empty." });
      return;
    }

    setSavingProfile(true);
    setProfileNotice(null);
    try {
      const result = await updateUserProfile(currentUser.id, {
        name: name.trim(),
        email: email.trim(),
        phone: phone.trim(),
        avatar_url: avatarPreview || undefined,
      });
      if (result.success && result.user) {
        onUserUpdate?.(result.user);
        notify({
          title: "Profile Updated",
          title_ur: "پروفائل محفوظ ہو گئی",
          message: "Your personal details and monogram have been updated.",
          message_ur: "آپ کی ذاتی تفصیلات کامیابی سے محفوظ ہو گئیں۔",
          type: "SUCCESS",
          category: "ACCOUNT",
          target_role: currentUser.role,
          target_user_id: currentUser.id,
        });
        setProfileNotice({
          type: "success",
          text: isRtl ? "ذاتی تفصیلات محفوظ ہو گئیں!" : "Profile details updated!",
        });
        setTimeout(() => setProfileNotice(null), 4000);
      } else {
        setProfileNotice({ type: "error", text: result.error || "Failed to save profile." });
      }
    } finally {
      setSavingProfile(false);
    }
  };

  const pwStrength = getPasswordStrength(newPassword);

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordNotice(null);

    if (!currentPassword.trim()) {
      setPasswordNotice({
        type: "error",
        text: isRtl ? "موجودہ پاس ورڈ درج کریں۔" : "Please enter your current password.",
      });
      return;
    }

    if (
      currentUser?.tempPassword &&
      currentPassword !== currentUser.tempPassword
    ) {
      setPasswordNotice({
        type: "error",
        text: isRtl ? "موجودہ پاس ورڈ درست نہیں ہے۔" : "Current password does not match.",
      });
      return;
    }

    if (!newPassword || newPassword.length < 8) {
      setPasswordNotice({
        type: "error",
        text: isRtl ? "نیا پاس ورڈ کم از کم 8 حروف کا ہونا چاہیے۔" : "Password must be at least 8 characters long.",
      });
      return;
    }

    if (newPassword !== confirmPassword) {
      setPasswordNotice({
        type: "error",
        text: isRtl ? "نئے پاس ورڈ آپس میں مطابقت نہیں رکھتے۔" : "New passwords do not match.",
      });
      return;
    }

    setIsUpdatingPassword(true);
    try {
      const res = await updateUserPassword(newPassword);
      if (res.success) {
        if (currentUser) {
          onUserUpdate?.({ ...currentUser, tempPassword: newPassword });
          notify({
            title: "Password Updated",
            title_ur: "پاس ورڈ تبدیل ہو گیا",
            message: "Your login password was updated successfully.",
            message_ur: "آپ کا لاگ ان پاس ورڈ کامیابی سے تبدیل ہو گیا۔",
            type: "SUCCESS",
            category: "ACCOUNT",
            target_role: currentUser.role,
            target_user_id: currentUser.id,
          });
        }
        setCurrentPassword("");
        setNewPassword("");
        setConfirmPassword("");
        setPasswordNotice({
          type: "success",
          text: isRtl ? "پاس ورڈ کامیابی سے تبدیل ہو گیا!" : "Password changed successfully!",
        });
        setTimeout(() => setPasswordNotice(null), 4000);
      } else {
        setPasswordNotice({ type: "error", text: res.error || "Unable to update password." });
      }
    } finally {
      setIsUpdatingPassword(false);
    }
  };

  const sessionPlatform =
    typeof navigator !== "undefined" ? navigator.platform || "Web Browser" : "Web Browser";

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-bold uppercase tracking-[0.08em] text-[#059669]">
          {isRtl ? "ذاتی ترتیبات" : "MY PROFILE"}
        </p>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#052E2B] mt-1">
          {isRtl ? "اکاؤنٹ اور سیکیورٹی" : "Account, Preferences & Security"}
        </h1>
      </div>

      {/* Proper Two-Column Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* LEFT COLUMN: Personal Details + Emerald Monogram */}
        <div className="lg:col-span-7 space-y-6">
          <form
            onSubmit={handleSaveProfile}
            className="rounded-3xl bg-white border border-emerald-100 shadow-[0_10px_30px_-10px_rgba(5,46,43,0.06)] p-5 sm:p-7 space-y-5"
          >
            <div className="flex items-center gap-3 pb-4 border-b border-emerald-100">
              <div className="w-10 h-10 rounded-2xl bg-[#ECFDF5] text-[#059669] flex items-center justify-center">
                <UserIcon className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-base font-bold text-[#052E2B]">
                  {isRtl ? "ذاتی تفصیلات اور مونوگرام" : "Personal identity & monogram"}
                </h2>
                <p className="text-xs text-[#5B6B66]">
                  {isRtl ? "اسکول اور پورٹل میں نظر آنے والا نام و رابطہ" : "Synced across your workspace and notifications"}
                </p>
              </div>
            </div>

            {/* Avatar / Monogram Picker */}
            <div className="flex flex-col sm:flex-row sm:items-center gap-4">
              {avatarPreview ? (
                <img
                  src={avatarPreview}
                  alt={name}
                  className="w-16 h-16 rounded-full object-cover border-2 border-emerald-200 flex-shrink-0"
                />
              ) : (
                <div className="w-16 h-16 rounded-full bg-gradient-to-br from-[#059669] to-[#052E2B] text-white text-xl font-bold flex items-center justify-center flex-shrink-0">
                  {initials}
                </div>
              )}

              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  {monogramPresets.map((preset) => (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => setAvatarPreview(preset.uri)}
                      title={preset.label}
                      className={`w-10 h-10 rounded-full overflow-hidden border-2 transition-transform cursor-pointer ${
                        avatarPreview === preset.uri
                          ? "border-[#059669] scale-105 ring-2 ring-[#10B981]/30"
                          : "border-emerald-100"
                      }`}
                    >
                      <img src={preset.uri} alt={preset.label} className="w-full h-full object-cover" />
                    </button>
                  ))}

                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] rounded-full bg-[#ECFDF5] hover:bg-emerald-100 text-[#052E2B] text-xs font-bold border border-emerald-200 cursor-pointer"
                  >
                    <Upload className="w-3.5 h-3.5 text-[#059669]" />
                    <span>{isRtl ? "اپنی تصویر" : "Upload photo"}</span>
                  </button>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleFileChange}
                    className="hidden"
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <label className="block text-xs font-bold uppercase tracking-[0.06em] text-[#5B6B66] mb-1.5">
                  {isRtl ? "پورا نام" : "Full name"}
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-4 min-h-[44px] rounded-full bg-[#F6FAF8] border border-emerald-200 text-sm text-[#052E2B] focus:outline-none focus:border-[#059669]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-[0.06em] text-[#5B6B66] mb-1.5">
                  {isRtl ? "ای میل" : "Email address"}
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="principal@school.edu.pk"
                  className="w-full px-4 min-h-[44px] rounded-full bg-[#F6FAF8] border border-emerald-200 text-sm text-[#052E2B] focus:outline-none focus:border-[#059669]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-[0.06em] text-[#5B6B66] mb-1.5">
                  {isRtl ? "فون نمبر" : "Phone number"}
                </label>
                <input
                  type="text"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="0300-1234567"
                  className="w-full px-4 min-h-[44px] rounded-full bg-[#F6FAF8] border border-emerald-200 text-sm text-[#052E2B] tabular-nums focus:outline-none focus:border-[#059669]"
                />
              </div>
            </div>

            {profileNotice && (
              <div
                className={`flex items-center gap-2 p-3.5 rounded-2xl text-xs font-semibold border ${
                  profileNotice.type === "success"
                    ? "bg-[#ECFDF5] border-emerald-200 text-[#052E2B]"
                    : "bg-rose-50 border-rose-200 text-rose-700"
                }`}
              >
                {profileNotice.type === "success" ? (
                  <CheckCircle2 className="w-4 h-4 text-[#059669]" />
                ) : (
                  <AlertCircle className="w-4 h-4" />
                )}
                <span>{profileNotice.text}</span>
              </div>
            )}

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={savingProfile}
                className="inline-flex items-center gap-2 px-6 py-2.5 min-h-[44px] rounded-full bg-[#059669] hover:bg-[#047857] disabled:opacity-60 text-white text-sm font-bold shadow-sm transition-colors cursor-pointer"
              >
                <Save className="w-4 h-4" />
                <span>{savingProfile ? "Saving…" : isRtl ? "تفصیلات محفوظ کریں" : "Save profile"}</span>
              </button>
            </div>
          </form>

          {/* Preferences Card (Notifications & Language) */}
          <div className="rounded-3xl bg-white border border-emerald-100 shadow-[0_10px_30px_-10px_rgba(5,46,43,0.06)] p-5 sm:p-7 space-y-5">
            <div className="flex items-center gap-3 pb-4 border-b border-emerald-100">
              <div className="w-10 h-10 rounded-2xl bg-[#ECFDF5] text-[#059669] flex items-center justify-center">
                <Bell className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-base font-bold text-[#052E2B]">
                  {isRtl ? "اطلاعات اور زبان" : "Notification & language preferences"}
                </h2>
                <p className="text-xs text-[#5B6B66]">
                  {isRtl ? "آپ کے اس ڈیوائس کی ترجیحات" : "Customize alerts and default portal language"}
                </p>
              </div>
            </div>

            <div className="space-y-2.5">
              {[
                {
                  key: "feeApprovals" as const,
                  label: "Fee verification submissions",
                  labelUr: "فیس تصدیق کی درخواستیں",
                },
                {
                  key: "attendanceAlerts" as const,
                  label: "Unmarked roll-call & staff reminders",
                  labelUr: "اسٹاف اور کلاس حاضری یاددہانی",
                },
                {
                  key: "urgentNotices" as const,
                  label: "Urgent campus broadcasts",
                  labelUr: "فوری اسکول اعلانات",
                },
              ].map((pref) => (
                <label
                  key={pref.key}
                  className="flex items-center justify-between gap-3 p-3.5 rounded-2xl bg-[#F6FAF8] border border-emerald-100 cursor-pointer"
                >
                  <span className="text-sm font-medium text-[#052E2B]">
                    {isRtl ? pref.labelUr : pref.label}
                  </span>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={notifPrefs[pref.key]}
                    onClick={() => handleToggleNotifPref(pref.key)}
                    className={`w-11 h-6 rounded-full transition-colors p-0.5 flex items-center cursor-pointer ${
                      notifPrefs[pref.key] ? "bg-[#059669] justify-end" : "bg-slate-300 justify-start"
                    }`}
                  >
                    <span className="w-5 h-5 rounded-full bg-white shadow-xs" />
                  </button>
                </label>
              ))}
            </div>

            <div className="flex items-center justify-between gap-3 pt-2 border-t border-emerald-100">
              <div className="flex items-center gap-2 text-sm font-semibold text-[#052E2B]">
                <Globe className="w-4 h-4 text-[#059669]" />
                <span>{isRtl ? "ڈیش بورڈ کی زبان" : "Interface language"}</span>
              </div>
              <div className="inline-flex p-1 rounded-full bg-[#F6FAF8] border border-emerald-200">
                <button
                  type="button"
                  onClick={() => setLang("en")}
                  className={`px-4 min-h-[38px] rounded-full text-xs font-bold cursor-pointer ${
                    lang === "en" ? "bg-[#059669] text-white" : "text-[#5B6B66]"
                  }`}
                >
                  English
                </button>
                <button
                  type="button"
                  onClick={() => setLang("ur")}
                  className={`px-4 min-h-[38px] rounded-full text-xs font-bold cursor-pointer ${
                    lang === "ur" ? "bg-[#059669] text-white" : "text-[#5B6B66]"
                  }`}
                >
                  اردو
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN: Password Security + Active Sessions */}
        <div className="lg:col-span-5 space-y-6">
          <form
            onSubmit={handlePasswordSubmit}
            className="rounded-3xl bg-white border border-emerald-100 shadow-[0_10px_30px_-10px_rgba(5,46,43,0.06)] p-5 sm:p-7 space-y-4"
          >
            <div className="flex items-center gap-3 pb-4 border-b border-emerald-100">
              <div className="w-10 h-10 rounded-2xl bg-[#ECFDF5] text-[#059669] flex items-center justify-center">
                <Lock className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-base font-bold text-[#052E2B]">
                  {isRtl ? "پاس ورڈ تبدیل کریں" : "Change password"}
                </h2>
                <p className="text-xs text-[#5B6B66]">
                  {isRtl ? "کم از کم 8 حروف پر مشتمل مضبوط پاس ورڈ" : "Minimum 8 characters required"}
                </p>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-[0.06em] text-[#5B6B66] mb-1.5">
                {isRtl ? "موجودہ پاس ورڈ" : "Current password"}
              </label>
              <input
                type="password"
                required
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full px-4 min-h-[44px] rounded-full bg-[#F6FAF8] border border-emerald-200 text-sm text-[#052E2B] focus:outline-none focus:border-[#059669]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-[0.06em] text-[#5B6B66] mb-1.5">
                {isRtl ? "نیا پاس ورڈ" : "New password"}
              </label>
              <div className="relative">
                <input
                  type={showNewPassword ? "text" : "password"}
                  required
                  minLength={8}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full ps-4 pe-11 min-h-[44px] rounded-full bg-[#F6FAF8] border border-emerald-200 text-sm text-[#052E2B] focus:outline-none focus:border-[#059669]"
                />
                <button
                  type="button"
                  onClick={() => setShowNewPassword((p) => !p)}
                  aria-label="Toggle password visibility"
                  className="absolute end-3 top-1/2 -translate-y-1/2 text-[#5B6B66] hover:text-[#052E2B] cursor-pointer"
                >
                  {showNewPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>

              {/* Password Strength Meter */}
              <div className="mt-2.5 space-y-1">
                <div className="grid grid-cols-4 gap-1.5">
                  {[1, 2, 3, 4].map((step) => (
                    <div
                      key={step}
                      className={`h-1.5 rounded-full transition-colors ${
                        pwStrength.score >= step ? pwStrength.color : "bg-emerald-100"
                      }`}
                    />
                  ))}
                </div>
                <p className="text-xs text-[#5B6B66]">
                  {isRtl ? pwStrength.labelUr : pwStrength.label}
                </p>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-[0.06em] text-[#5B6B66] mb-1.5">
                {isRtl ? "نئے پاس ورڈ کی تصدیق" : "Confirm new password"}
              </label>
              <input
                type="password"
                required
                minLength={8}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full px-4 min-h-[44px] rounded-full bg-[#F6FAF8] border border-emerald-200 text-sm text-[#052E2B] focus:outline-none focus:border-[#059669]"
              />
            </div>

            {passwordNotice && (
              <div
                className={`flex items-center gap-2 p-3.5 rounded-2xl text-xs font-semibold border ${
                  passwordNotice.type === "success"
                    ? "bg-[#ECFDF5] border-emerald-200 text-[#052E2B]"
                    : "bg-rose-50 border-rose-200 text-rose-700"
                }`}
              >
                {passwordNotice.type === "success" ? (
                  <Check className="w-4 h-4 text-[#059669]" />
                ) : (
                  <AlertCircle className="w-4 h-4" />
                )}
                <span>{passwordNotice.text}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={isUpdatingPassword}
              className="w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 min-h-[44px] rounded-full bg-[#059669] hover:bg-[#047857] disabled:opacity-60 text-white text-sm font-bold shadow-sm transition-colors cursor-pointer"
            >
              <Lock className="w-4 h-4" />
              <span>
                {isUpdatingPassword
                  ? "Updating…"
                  : isRtl
                  ? "پاس ورڈ محفوظ کریں"
                  : "Update password"}
              </span>
            </button>
          </form>

          {/* Active Sessions List */}
          <div className="rounded-3xl bg-white border border-emerald-100 shadow-[0_10px_30px_-10px_rgba(5,46,43,0.06)] p-5 sm:p-6 space-y-3">
            <div className="flex items-center gap-2.5">
              <Monitor className="w-4 h-4 text-[#059669]" />
              <h3 className="text-sm font-bold text-[#052E2B]">
                {isRtl ? "فعال سیشنز" : "Active sessions"}
              </h3>
            </div>
            <div className="p-3.5 rounded-2xl bg-[#ECFDF5]/60 border border-emerald-100 flex items-center justify-between gap-2 text-xs">
              <div>
                <p className="font-bold text-[#052E2B]">{sessionPlatform} (This device)</p>
                <p className="text-[#5B6B66]">Signed in as {currentUser?.identifier}</p>
              </div>
              <span className="px-2.5 py-0.5 rounded-full bg-[#ECFDF5] text-[#059669] font-bold">
                Active
              </span>
            </div>
            <p className="text-xs text-[#5B6B66]">
              {isRtl
                ? "دیگر ڈیوائسز سے سیشن دیکھنے یا لاگ آؤٹ کرنے کے لیے سرور سیشن آڈٹ درکار ہے۔"
                : "Current browser session is shown. Cross-device remote revocation requires server session tracking."}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
