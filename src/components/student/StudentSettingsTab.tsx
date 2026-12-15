"use client";

import React, { useEffect, useState } from "react";
import {
  Bell,
  Users,
  Lock,
  LogOut,
  Save,
  Eye,
  EyeOff,
  Info,
} from "lucide-react";
import { Student, User } from "@/lib/types";
import { updateUserPassword, updateUserProfile } from "@/lib/store";
import { useLanguage } from "@/context/LanguageContext";
import { Eyebrow, ModalShell, Reveal, SectionCard, getInitials } from "@/components/principal/ui";
import { ParentTextSize } from "@/lib/studentData";

interface StudentSettingsTabProps {
  user: User;
  student: Student;
  classLabel: string;
  textSize: ParentTextSize;
  onChangeTextSize: (size: ParentTextSize) => void;
  onUserUpdated: (updated: User) => void;
  onLogout: () => void;
  onShowToast: (message: string) => void;
}

const PREFS_KEY_PREFIX = "attendlix_parent_alert_prefs_";

export default function StudentSettingsTab({
  user,
  student,
  classLabel,
  textSize,
  onChangeTextSize,
  onUserUpdated,
  onLogout,
  onShowToast,
}: StudentSettingsTabProps) {
  const { lang, setLang, isRtl } = useLanguage();

  const [guardianName, setGuardianName] = useState(
    (user.name || "").replace(/\(Parent\)/gi, "").trim()
  );
  const [phone, setPhone] = useState(user.phone || student.parent_whatsapp || "");
  const [email, setEmail] = useState(user.email || "");
  const [saving, setSaving] = useState(false);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [pwError, setPwError] = useState<string | null>(null);
  const [correctionModalOpen, setCorrectionModalOpen] = useState(false);

  // Parent-true preferences stored locally (explicitly labelled "Coming soon — alerts not active yet")
  const [prefs, setPrefs] = useState({
    absentAlertEnabled: true,
    absentChannel: "WHATSAPP" as "WHATSAPP" | "SMS" | "IN_APP",
    homeworkReminder: true,
    feeDueReminder: true,
  });

  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      const raw = window.localStorage.getItem(`${PREFS_KEY_PREFIX}${user.id}`);
      if (raw) setPrefs(JSON.parse(raw));
    } catch {
      // Ignore
    }
  }, [user.id]);

  const updatePrefs = (patch: Partial<typeof prefs>) => {
    const next = { ...prefs, ...patch };
    setPrefs(next);
    if (typeof window !== "undefined") {
      try {
        window.localStorage.setItem(`${PREFS_KEY_PREFIX}${user.id}`, JSON.stringify(next));
      } catch {
        // Ignore
      }
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!guardianName.trim()) return;
    setSaving(true);
    const res = await updateUserProfile(user.id, {
      name: guardianName.trim(),
      phone: phone.trim(),
      email: email.trim(),
    });
    setSaving(false);
    if (res.success && res.user) {
      onUserUpdated(res.user);
      onShowToast(isRtl ? "ترتیبات محفوظ ہو گئیں ✓" : "Profile saved ✓");
    } else {
      onShowToast(res.error || "Could not update profile");
    }
  };

  const handleSavePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwError(null);
    if (newPassword.length < 8) {
      setPwError(
        isRtl ? "نیا پاس ورڈ کم از کم 8 حروف کا ہونا چاہیے" : "Password must be at least 8 characters"
      );
      return;
    }
    if (user.tempPassword && currentPassword && currentPassword !== user.tempPassword) {
      setPwError(isRtl ? "موجودہ پاس ورڈ غلط ہے" : "Current password does not match");
      return;
    }
    const res = await updateUserPassword(newPassword);
    if (res.success) {
      setCurrentPassword("");
      setNewPassword("");
      onShowToast(isRtl ? "پاس ورڈ اپ ڈیٹ ہو گیا ✓" : "Password updated ✓");
    } else {
      setPwError(res.error || "Could not update password");
    }
  };

  return (
    <div className="space-y-4 sm:space-y-5">
      <Reveal index={0}>
        <div>
          <Eyebrow className="mb-1">
            {isRtl ? "سرپرست اور خاندانی ترتیبات" : "PARENT SETTINGS"}
          </Eyebrow>
          <h1 className="text-2xl font-extrabold text-[#052E2B]">
            {isRtl ? "ترتیبات" : "Settings"}
          </h1>
        </div>
      </Reveal>

      {/* 1. Absent-Alert Toggle + Channel Choice as TOP Setting (Condition #3: honest "Coming soon — alerts not active yet") */}
      <Reveal index={1}>
        <SectionCard className="space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <Eyebrow className="mb-0.5">
                {isRtl ? "حاضری اور یاد دہانی" : "ALERTS & REMINDERS"}
              </Eyebrow>
              <h2 className="text-base font-extrabold text-[#052E2B]">
                {isRtl ? "غیر حاضری اور فیس الرٹس" : "Parent Alert Preferences"}
              </h2>
            </div>
            <Bell className="w-5 h-5 text-[#059669]" />
          </div>

          <div className="p-4 rounded-2xl bg-[#ECFDF5]/60 border border-emerald-200 space-y-3">
            <label className="flex items-start justify-between gap-3 cursor-pointer">
              <div>
                <p className="text-sm font-bold text-[#052E2B]">
                  {isRtl ? "فوری غیر حاضری الرٹ" : "Instant Absent Alert"}
                </p>
                <p className="text-xs font-semibold text-amber-800 mt-0.5">
                  {isRtl
                    ? "جلد دستیاب — خودکار الرٹس ابھی فعال نہیں ہیں"
                    : "Coming soon — alerts not active yet"}
                </p>
              </div>
              <input
                type="checkbox"
                checked={prefs.absentAlertEnabled}
                onChange={(e) => updatePrefs({ absentAlertEnabled: e.target.checked })}
                className="w-5 h-5 accent-[#059669] mt-0.5 flex-shrink-0"
              />
            </label>

            <div>
              <p className="text-xs font-bold text-[#052E2B] mb-1.5">
                {isRtl ? "ترجیحی ذریعہ" : "Preferred Channel"}
              </p>
              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    { id: "WHATSAPP" as const, en: "WhatsApp", ur: "واٹس ایپ" },
                    { id: "SMS" as const, en: "SMS", ur: "ایس ایم ایس" },
                    { id: "IN_APP" as const, en: "In-App", ur: "ایپ میں" },
                  ] as const
                ).map((ch) => (
                  <button
                    key={ch.id}
                    type="button"
                    onClick={() => updatePrefs({ absentChannel: ch.id })}
                    className={`min-h-[44px] rounded-2xl border text-xs font-bold cursor-pointer ${
                      prefs.absentChannel === ch.id
                        ? "bg-[#059669] border-[#059669] text-white"
                        : "bg-white border-emerald-200 text-[#052E2B]"
                    }`}
                  >
                    {isRtl ? ch.ur : ch.en}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <label className="flex items-start justify-between gap-3 p-3 rounded-2xl bg-[#F6FAF8] border border-emerald-100 cursor-pointer">
              <div>
                <p className="text-sm font-bold text-[#052E2B]">
                  {isRtl ? "روزانہ ہوم ورک یاد دہانی" : "Daily Homework Reminder"}
                </p>
                <p className="text-xs font-semibold text-amber-800">
                  {isRtl
                    ? "جلد دستیاب — الرٹس ابھی فعال نہیں"
                    : "Coming soon — alerts not active yet"}
                </p>
              </div>
              <input
                type="checkbox"
                checked={prefs.homeworkReminder}
                onChange={(e) => updatePrefs({ homeworkReminder: e.target.checked })}
                className="w-5 h-5 accent-[#059669] mt-0.5 flex-shrink-0"
              />
            </label>

            <label className="flex items-start justify-between gap-3 p-3 rounded-2xl bg-[#F6FAF8] border border-emerald-100 cursor-pointer">
              <div>
                <p className="text-sm font-bold text-[#052E2B]">
                  {isRtl ? "فیس آخری تاریخ یاد دہانی" : "Fee Due Date Reminder"}
                </p>
                <p className="text-xs font-semibold text-amber-800">
                  {isRtl
                    ? "جلد دستیاب — الرٹس ابھی فعال نہیں"
                    : "Coming soon — alerts not active yet"}
                </p>
              </div>
              <input
                type="checkbox"
                checked={prefs.feeDueReminder}
                onChange={(e) => updatePrefs({ feeDueReminder: e.target.checked })}
                className="w-5 h-5 accent-[#059669] mt-0.5 flex-shrink-0"
              />
            </label>
          </div>
        </SectionCard>
      </Reveal>

      {/* 2. Child & Guardian Identity */}
      <Reveal index={2}>
        <SectionCard className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <Eyebrow className="mb-0.5">{isRtl ? "بچہ اور سرپرست" : "CHILD & GUARDIAN"}</Eyebrow>
              <h2 className="text-base font-extrabold text-[#052E2B]">
                {isRtl ? "طلب علم اور سرپرست معلومات" : "Family Profile"}
              </h2>
            </div>

            <button
              type="button"
              onClick={() => setCorrectionModalOpen(true)}
              className="self-start sm:self-auto px-4 py-2 min-h-[44px] rounded-full bg-[#F6FAF8] hover:bg-[#ECFDF5] border border-emerald-200 text-xs font-bold text-[#059669] cursor-pointer"
            >
              {isRtl ? "نام / کلاس میں تصحیح کی درخواست" : "Request Identity Correction"}
            </button>
          </div>

          <div className="p-3.5 rounded-2xl bg-[#F6FAF8] border border-emerald-100 flex items-center gap-3">
            <div className="w-11 h-11 rounded-full bg-gradient-to-br from-[#059669] to-[#052E2B] text-white font-extrabold text-sm flex items-center justify-center flex-shrink-0">
              {getInitials(student.name)}
            </div>
            <div>
              <p className="text-sm font-extrabold text-[#052E2B]">{student.name}</p>
              <p className="text-xs text-[#5B6B66]">
                {classLabel} • {isRtl ? `رول نمبر ${student.roll_no}` : `Roll #${student.roll_no}`}
              </p>
            </div>
          </div>

          <form onSubmit={handleSaveProfile} className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
            <div>
              <label className="block text-xs font-bold text-[#052E2B] mb-1">
                {isRtl ? "سرپرست کا نام" : "Guardian Name"}
              </label>
              <input
                type="text"
                required
                value={guardianName}
                onChange={(e) => setGuardianName(e.target.value)}
                className="w-full px-4 py-2.5 min-h-[48px] rounded-2xl bg-[#F6FAF8] border border-emerald-200 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#052E2B] mb-1">
                {isRtl ? "فون / واٹس ایپ" : "Phone / WhatsApp"}
              </label>
              <input
                type="text"
                dir="ltr"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full px-4 py-2.5 min-h-[48px] rounded-2xl bg-[#F6FAF8] border border-emerald-200 text-sm"
              />
            </div>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2.5 min-h-[48px] rounded-full bg-[#059669] hover:bg-[#047857] text-white text-sm font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Save className="w-4 h-4" />
              <span>{isRtl ? "محفوظ کریں" : "Save Contact"}</span>
            </button>
          </form>
        </SectionCard>
      </Reveal>

      {/* 3. Language, Theme & Text Size */}
      <Reveal index={3}>
        <SectionCard className="space-y-4">
          <Eyebrow>{isRtl ? "زبان اور ظاہری ترتیب" : "LANGUAGE & DISPLAY"}</Eyebrow>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <p className="text-xs font-bold text-[#052E2B] mb-1.5">
                {isRtl ? "زبان" : "Language"}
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
                {isRtl ? "تحریر کا سائز" : "Text Size"}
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
                  {isRtl ? "معیاری" : "Standard"}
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

          <div className="p-3 rounded-2xl bg-[#ECFDF5] border border-emerald-200 flex items-center justify-between text-xs">
            <span className="font-bold text-[#052E2B]">
              {isRtl ? "ایمرالڈ لائٹ تھیم" : "Appearance Theme"}
            </span>
            <span className="font-bold text-[#059669]">
              {isRtl ? "اٹینڈلکس ایمرالڈ" : "Attendlix Emerald"}
            </span>
          </div>
        </SectionCard>
      </Reveal>

      {/* 4. Password Security */}
      <Reveal index={4}>
        <SectionCard>
          <Eyebrow className="mb-2">{isRtl ? "پاس ورڈ" : "PASSWORD"}</Eyebrow>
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
                className="w-full px-4 py-2.5 min-h-[48px] rounded-2xl bg-[#F6FAF8] border border-emerald-200 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#052E2B] mb-1">
                {isRtl ? "نیا پاس ورڈ" : "New Password"}
              </label>
              <div className="relative">
                <input
                  type={showPw ? "text" : "password"}
                  required
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="w-full ps-4 pe-10 py-2.5 min-h-[48px] rounded-2xl bg-[#F6FAF8] border border-emerald-200 text-sm"
                />
                <button
                  type="button"
                  onClick={() => setShowPw((p) => !p)}
                  aria-label="Toggle password"
                  className="absolute end-3 top-1/2 -translate-y-1/2 text-[#5B6B66] cursor-pointer"
                >
                  {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>
            <button
              type="submit"
              className="px-5 py-2.5 min-h-[48px] rounded-full bg-[#059669] hover:bg-[#047857] text-white text-sm font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Lock className="w-4 h-4" />
              <span>{isRtl ? "اپ ڈیٹ کریں" : "Update Password"}</span>
            </button>
          </form>
          {pwError && <p className="text-xs font-bold text-rose-700 mt-2">{pwError}</p>}
        </SectionCard>
      </Reveal>

      {/* Sign Out */}
      <Reveal index={5}>
        <SectionCard className="border-rose-200/80">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <p className="text-sm font-bold text-[#052E2B]">
              {isRtl ? "پورٹل سے سائن آؤٹ کریں" : "Sign Out of Parent Portal"}
            </p>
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

      {/* Request Identity Correction Modal (Honest Coming Soon) */}
      <ModalShell
        open={correctionModalOpen}
        onClose={() => setCorrectionModalOpen(false)}
        eyebrow={isRtl ? "جلد دستیاب" : "COMING SOON"}
        title={isRtl ? "نام یا رول نمبر میں تصحیح" : "Request Identity Correction"}
        maxWidth="max-w-md"
      >
        <div className="space-y-4">
          <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-xs text-amber-950 flex items-start gap-2 leading-relaxed">
            <Info className="w-4 h-4 text-amber-700 mt-0.5 flex-shrink-0" />
            <span>
              {isRtl
                ? "آن لائن شناختی تبدیلی کی درخواست جلد آرہی ہے۔ طالب علم کے نام، سیکشن یا رول نمبر کی تصحیح کے لیے اسکول آفس سے رابطہ کریں — یہاں سے کوئی درخواست محفوظ نہیں ہوگی۔"
                : "Online identity correction requests are coming soon. Nothing is submitted from this dialog — please contact the school office directly to update student name, class, or roll number."}
            </span>
          </div>
          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => setCorrectionModalOpen(false)}
              className="px-5 py-2.5 min-h-[48px] rounded-full bg-[#059669] text-white text-sm font-bold cursor-pointer"
            >
              {isRtl ? "سمجھ گیا" : "Got it"}
            </button>
          </div>
        </div>
      </ModalShell>
    </div>
  );
}
