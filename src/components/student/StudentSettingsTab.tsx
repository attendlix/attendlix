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
import { AppNotification, Student, User } from "@/lib/types";
import { ingestServerNotification, updateUserPassword, updateUserProfile } from "@/lib/store";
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

type ChannelOption = "IN_APP" | "WHATSAPP" | "SMS";

interface ServerAlertPrefs {
  absent_alert: boolean;
  homework_reminder: boolean;
  fee_reminder: boolean;
  preferred_channel: ChannelOption;
  quiet_hours_start: string;
  quiet_hours_end: string;
  language: "en" | "ur";
  updated_at?: string | null;
}

interface ChannelStatusMap {
  IN_APP: { connected: boolean; reason: string | null };
  WHATSAPP: { connected: boolean; reason: string | null };
  SMS: { connected: boolean; reason: string | null };
}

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
  const [email] = useState(user.email || "");
  const [saving, setSaving] = useState(false);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [pwError, setPwError] = useState<string | null>(null);
  const [contactError, setContactError] = useState<string | null>(null);
  const [contactSuccess, setContactSuccess] = useState<string | null>(null);
  const [correctionModalOpen, setCorrectionModalOpen] = useState(false);
  const [correctionRequests, setCorrectionRequests] = useState<
    Array<{
      id: string;
      requested_name: string | null;
      requested_roll_no: string | null;
      reason: string;
      status: string;
      created_at: string;
    }>
  >([]);
  const [reqName, setReqName] = useState(student.name || "");
  const [reqRoll, setReqRoll] = useState(student.roll_no || "");
  const [reqReason, setReqReason] = useState("");
  const [reqSubmitting, setReqSubmitting] = useState(false);
  const [reqError, setReqError] = useState<string | null>(null);

  const [prefsLoading, setPrefsLoading] = useState(true);
  const [prefsSaving, setPrefsSaving] = useState(false);
  const [prefsError, setPrefsError] = useState<string | null>(null);
  const [prefsSavedFeedback, setPrefsSavedFeedback] = useState<string | null>(null);
  const [testSending, setTestSending] = useState(false);
  const [testFeedback, setTestFeedback] = useState<string | null>(null);
  const [channelStatus, setChannelStatus] = useState<ChannelStatusMap>({
    IN_APP: { connected: true, reason: null },
    WHATSAPP: { connected: false, reason: "WhatsApp Cloud API credentials not configured yet" },
    SMS: { connected: false, reason: "SMS provider (Twilio) credentials not configured yet" },
  });
  const [prefs, setPrefs] = useState<ServerAlertPrefs>({
    absent_alert: true,
    homework_reminder: true,
    fee_reminder: true,
    preferred_channel: "IN_APP",
    quiet_hours_start: "20:00",
    quiet_hours_end: "07:00",
    language: lang === "ur" ? "ur" : "en",
    updated_at: null,
  });

  useEffect(() => {
    let active = true;
    const loadFromServer = async () => {
      setPrefsLoading(true);
      setPrefsError(null);
      try {
        let res = await fetch(`/api/parent/alerts/preferences?childId=${encodeURIComponent(student.id)}`, {
          cache: "no-store",
        });
        if (res.status === 401 && user.tempPassword) {
          await fetch("/api/auth/session", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ identifier: user.identifier, password: user.tempPassword }),
          });
          res = await fetch(`/api/parent/alerts/preferences?childId=${encodeURIComponent(student.id)}`, {
            cache: "no-store",
          });
        }
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data?.error || "Failed to load alert preferences");
        }
        if (!active) return;
        const p = data.preferences;
        setPrefs({
          absent_alert: Boolean(p.absent_alert),
          homework_reminder: Boolean(p.homework_reminder),
          fee_reminder: Boolean(p.fee_reminder),
          preferred_channel: (p.preferred_channel || "IN_APP") as ChannelOption,
          quiet_hours_start: String(p.quiet_hours_start || "20:00:00").slice(0, 5),
          quiet_hours_end: String(p.quiet_hours_end || "07:00:00").slice(0, 5),
          language: p.language === "ur" ? "ur" : "en",
          updated_at: p.updated_at || null,
        });
        if (data.channelStatus) {
          setChannelStatus(data.channelStatus);
        }
        const icrRes = await fetch(
          `/api/parent/identity-correction?childId=${encodeURIComponent(student.id)}`,
          { cache: "no-store" }
        );
        if (icrRes.ok) {
          const icrData = await icrRes.json();
          if (active && Array.isArray(icrData.requests)) {
            setCorrectionRequests(icrData.requests);
          }
        }
      } catch (err) {
        if (!active) return;
        setPrefsError(
          err instanceof Error
            ? err.message
            : isRtl
            ? "سرور سے الرٹ ترتیبات لوڈ نہ ہو سکیں"
            : "Could not load alert preferences from server"
        );
      } finally {
        if (active) setPrefsLoading(false);
      }
    };
    loadFromServer();
    return () => {
      active = false;
    };
  }, [student.id, user.identifier, user.tempPassword, isRtl]);

  const handleSaveAlertPreferences = async (e: React.FormEvent) => {
    e.preventDefault();
    setPrefsSaving(true);
    setPrefsError(null);
    setPrefsSavedFeedback(null);
    try {
      const res = await fetch("/api/parent/alerts/preferences", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          childId: student.id,
          absent_alert: prefs.absent_alert,
          homework_reminder: prefs.homework_reminder,
          fee_reminder: prefs.fee_reminder,
          preferred_channel: prefs.preferred_channel,
          quiet_hours_start: prefs.quiet_hours_start,
          quiet_hours_end: prefs.quiet_hours_end,
          language: lang === "ur" ? "ur" : "en",
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || "Could not save alert preferences");
      }
      if (data.preferences) {
        setPrefs((prev) => ({
          ...prev,
          ...data.preferences,
          quiet_hours_start: String(data.preferences.quiet_hours_start || prev.quiet_hours_start).slice(0, 5),
          quiet_hours_end: String(data.preferences.quiet_hours_end || prev.quiet_hours_end).slice(0, 5),
        }));
      }
      const msg = isRtl ? "الرٹ ترتیبات سرور پر محفوظ ہو گئیں ✓" : "Alert preferences saved ✓";
      setPrefsSavedFeedback(msg);
      onShowToast(msg);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Failed to save preferences";
      setPrefsError(msg);
      onShowToast(msg);
    } finally {
      setPrefsSaving(false);
    }
  };

  const handleSendTestAlert = async () => {
    setTestSending(true);
    setPrefsError(null);
    setTestFeedback(null);
    try {
      const res = await fetch("/api/parent/alerts/test", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ childId: student.id }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || "Failed to send test alert");
      }
      if (data.notification) {
        ingestServerNotification(data.notification as AppNotification);
      }
      const msg = data.inQuietHours
        ? isRtl
          ? "[TEST] ان ایپ الرٹ بیل میں بھیج دیا گیا ✓ (نوٹ: اس وقت خاموش اوقات جاری ہیں)"
          : "[TEST] In-app alert sent to your Bell ✓ (Quiet hours active — scheduled alerts queue)"
        : isRtl
        ? "[TEST] ان ایپ الرٹ بیل میں بھیج دیا گیا ✓"
        : "[TEST] In-app alert sent to your Bell ✓";
      setTestFeedback(msg);
      onShowToast(msg);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Could not send test alert";
      setPrefsError(msg);
      onShowToast(msg);
    } finally {
      setTestSending(false);
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setContactError(null);
    setContactSuccess(null);
    const cleanName = guardianName.trim();
    const normalizedPhone = phone.trim().replace(/\s+/g, "");
    if (!cleanName || cleanName.length < 2) {
      setContactError(isRtl ? "سرپرست کا نام درج کریں" : "Guardian name is required.");
      return;
    }
    if (!/^(?:\+?92|0)3\d{2}-?\d{7}$/.test(normalizedPhone)) {
      const msg = isRtl
        ? "درست پاکستانی موبائل نمبر درج کریں (مثلاً 0300-1234567 یا +923001234567)"
        : "Enter a valid Pakistani mobile number (03XX-XXXXXXX or +923XXXXXXXXX).";
      setContactError(msg);
      onShowToast(msg);
      return;
    }

    setSaving(true);
    try {
      const apiRes = await fetch("/api/parent/profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: cleanName,
          phone: normalizedPhone,
          email: email.trim(),
        }),
      });
      const apiData = await apiRes.json();
      if (!apiRes.ok) {
        const errMsg = apiData?.error || "Could not update guardian contact";
        setContactError(errMsg);
        onShowToast(errMsg);
        return;
      }

      const res = await updateUserProfile(user.id, {
        name: cleanName,
        phone: normalizedPhone,
        email: email.trim(),
      });
      if (res.success && res.user) {
        onUserUpdated(res.user);
      }
      const okMsg = isRtl ? "سرپرست کا نمبر سرور پر محفوظ ہو گیا ✓" : "Guardian contact saved ✓";
      setContactSuccess(okMsg);
      onShowToast(okMsg);
    } catch {
      const msg = isRtl ? "سرور سے رابطہ نہ ہو سکا" : "Failed to save contact on server";
      setContactError(msg);
      onShowToast(msg);
    } finally {
      setSaving(false);
    }
  };

  const handleSubmitIdentityCorrection = async (e: React.FormEvent) => {
    e.preventDefault();
    setReqError(null);
    const cleanName = reqName.trim();
    const cleanRoll = reqRoll.trim();
    const cleanReason = reqReason.trim();
    if (!cleanName && !cleanRoll) {
      setReqError(isRtl ? "نیا نام یا رول نمبر درج کریں" : "Provide corrected name or roll number.");
      return;
    }
    if (cleanReason.length < 3) {
      setReqError(isRtl ? "تصحیح کی وجہ مختصراً بیان کریں" : "Please provide a brief reason.");
      return;
    }
    setReqSubmitting(true);
    try {
      const res = await fetch("/api/parent/identity-correction", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          childId: student.id,
          requested_name: cleanName !== student.name ? cleanName : null,
          requested_roll_no: cleanRoll !== student.roll_no ? cleanRoll : null,
          reason: cleanReason,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setReqError(data?.error || "Could not submit correction request.");
        return;
      }
      if (data.request) {
        setCorrectionRequests((prev) => [data.request, ...prev]);
      }
      setReqReason("");
      setCorrectionModalOpen(false);
      onShowToast(
        isRtl
          ? "شناختی تصحیح کی درخواست پرنسپل کو بھیج دی گئی ✓"
          : "Identity correction request sent to Principal ✓"
      );
    } catch {
      setReqError(isRtl ? "درخواست بھیجنے میں خرابی پیش آئی" : "Network error submitting request.");
    } finally {
      setReqSubmitting(false);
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

      {/* 1. Server-Backed Parent Alert Preferences + Honest Channel Readiness + Real Test Alert */}
      <Reveal index={1}>
        <SectionCard>
          <form onSubmit={handleSaveAlertPreferences} className="space-y-4">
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

            {/* Honest Channel Delivery Banner */}
            <div className="p-3 rounded-2xl bg-[#ECFDF5] border border-emerald-200 text-xs text-[#052E2B] flex items-start gap-2">
              <Info className="w-4 h-4 text-[#059669] mt-0.5 flex-shrink-0" />
              <span>
                {isRtl
                  ? "ان ایپ الرٹس فعال ہیں۔ واٹس ایپ اور ایس ایم ایس ترسیل ابھی منسلک نہیں — ترجیحات سرور پر محفوظ ہوتی ہیں۔"
                  : "WhatsApp/SMS delivery not connected yet — in-app alerts active. Preferences below save to your server profile."}
              </span>
            </div>

            {prefsError && (
              <div className="p-3 rounded-2xl bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-800">
                {prefsError}
              </div>
            )}
            {prefsSavedFeedback && (
              <div className="p-3 rounded-2xl bg-[#ECFDF5] border border-emerald-200 text-xs font-bold text-[#059669]">
                {prefsSavedFeedback}
              </div>
            )}
            {testFeedback && (
              <div className="p-3 rounded-2xl bg-[#ECFDF5] border border-emerald-200 text-xs font-bold text-[#052E2B]">
                {testFeedback}
              </div>
            )}

            <div className="p-4 rounded-2xl bg-[#F6FAF8] border border-emerald-100 space-y-3">
              <label className="flex items-start justify-between gap-3 cursor-pointer">
                <div>
                  <p className="text-sm font-bold text-[#052E2B]">
                    {isRtl ? "فوری غیر حاضری الرٹ" : "Instant Absent Alert"}
                  </p>
                  <p className="text-xs text-[#5B6B66] mt-0.5">
                    {isRtl
                      ? "غیر حاضری پر فوری ان ایپ اطلاع اور تصحیح کا پیغام"
                      : "Immediate in-app alert when marked absent (plus correction notice if updated)"}
                  </p>
                </div>
                <input
                  type="checkbox"
                  disabled={prefsLoading}
                  data-testid="pref-absent-toggle"
                  checked={prefs.absent_alert}
                  onChange={(e) => setPrefs((p) => ({ ...p, absent_alert: e.target.checked }))}
                  className="w-5 h-5 accent-[#059669] mt-0.5 flex-shrink-0 cursor-pointer"
                />
              </label>

              <div>
                <p className="text-xs font-bold text-[#052E2B] mb-1.5">
                  {isRtl ? "ترجیحی ذریعہ" : "Preferred Channel"}
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {(
                    [
                      { id: "IN_APP" as const, en: "In-App", ur: "ایپ میں" },
                      { id: "WHATSAPP" as const, en: "WhatsApp", ur: "واٹس ایپ" },
                      { id: "SMS" as const, en: "SMS", ur: "ایس ایم ایس" },
                    ] as const
                  ).map((ch) => {
                    const status = channelStatus[ch.id];
                    const disabled = !status?.connected;
                    const selected = prefs.preferred_channel === ch.id;
                    return (
                      <button
                        key={ch.id}
                        type="button"
                        disabled={disabled || prefsLoading}
                        onClick={() => setPrefs((p) => ({ ...p, preferred_channel: ch.id }))}
                        title={disabled ? status?.reason || "Not connected yet" : undefined}
                        className={`min-h-[48px] px-3 py-2 rounded-2xl border text-start transition-colors ${
                          disabled
                            ? "bg-slate-100/80 border-slate-200 text-slate-400 cursor-not-allowed"
                            : selected
                            ? "bg-[#059669] border-[#059669] text-white cursor-pointer"
                            : "bg-white border-emerald-200 text-[#052E2B] hover:bg-[#ECFDF5] cursor-pointer"
                        }`}
                      >
                        <p className="text-xs font-bold">{isRtl ? ch.ur : ch.en}</p>
                        <p
                          className={`text-[11px] mt-0.5 ${
                            disabled
                              ? "text-amber-700 font-medium"
                              : selected
                              ? "text-emerald-100"
                              : "text-[#059669]"
                          }`}
                        >
                          {disabled
                            ? isRtl
                              ? "منسلک نہیں"
                              : "Not connected yet"
                            : isRtl
                            ? "فعال"
                            : "Active"}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="space-y-2">
              <label className="flex items-start justify-between gap-3 p-3 rounded-2xl bg-[#F6FAF8] border border-emerald-100 cursor-pointer">
                <div>
                  <p className="text-sm font-bold text-[#052E2B]">
                    {isRtl ? "روزانہ ہوم ورک یاد دہانی" : "Daily Homework Reminder"}
                  </p>
                  <p className="text-xs text-[#5B6B66]">
                    {isRtl ? "شام 5:00 بجے روزانہ خلاصہ جب کام باقی ہو" : "Daily 5:00 PM PKT digest when homework is due tomorrow or overdue"}
                  </p>
                </div>
                <input
                  type="checkbox"
                  disabled={prefsLoading}
                  data-testid="pref-homework-toggle"
                  checked={prefs.homework_reminder}
                  onChange={(e) => setPrefs((p) => ({ ...p, homework_reminder: e.target.checked }))}
                  className="w-5 h-5 accent-[#059669] mt-0.5 flex-shrink-0 cursor-pointer"
                />
              </label>

              <label className="flex items-start justify-between gap-3 p-3 rounded-2xl bg-[#F6FAF8] border border-emerald-100 cursor-pointer">
                <div>
                  <p className="text-sm font-bold text-[#052E2B]">
                    {isRtl ? "فیس آخری تاریخ یاد دہانی" : "Fee Due Date Reminder"}
                  </p>
                  <p className="text-xs text-[#5B6B66]">
                    {isRtl ? "غیر ادا شدہ واؤچر پر (-3، 0، +3 دن) یاد دہانی" : "Reminders at -3d, due date & +3d while unpaid (stops when paid)"}
                  </p>
                </div>
                <input
                  type="checkbox"
                  disabled={prefsLoading}
                  data-testid="pref-fee-toggle"
                  checked={prefs.fee_reminder}
                  onChange={(e) => setPrefs((p) => ({ ...p, fee_reminder: e.target.checked }))}
                  className="w-5 h-5 accent-[#059669] mt-0.5 flex-shrink-0 cursor-pointer"
                />
              </label>
            </div>

            {/* Quiet Hours Inputs (stored as SQL time) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3.5 rounded-2xl bg-[#F6FAF8] border border-emerald-100">
              <div>
                <label className="block text-xs font-bold text-[#052E2B] mb-1">
                  {isRtl ? "خاموش اوقات آغاز" : "Quiet Hours Start"}
                </label>
                <input
                  type="time"
                  dir="ltr"
                  disabled={prefsLoading}
                  value={prefs.quiet_hours_start}
                  onChange={(e) => setPrefs((p) => ({ ...p, quiet_hours_start: e.target.value }))}
                  className="w-full px-3.5 py-2 min-h-[44px] rounded-xl bg-white border border-emerald-200 text-sm tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#052E2B] mb-1">
                  {isRtl ? "خاموش اوقات اختتام" : "Quiet Hours End"}
                </label>
                <input
                  type="time"
                  dir="ltr"
                  disabled={prefsLoading}
                  value={prefs.quiet_hours_end}
                  onChange={(e) => setPrefs((p) => ({ ...p, quiet_hours_end: e.target.value }))}
                  className="w-full px-3.5 py-2 min-h-[44px] rounded-xl bg-white border border-emerald-200 text-sm tabular-nums"
                />
              </div>
            </div>

            {/* Action Buttons: Save Preferences + Send Test Alert */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pt-1">
              <button
                type="button"
                disabled={testSending || prefsLoading}
                data-testid="send-test-alert-btn"
                onClick={handleSendTestAlert}
                className="px-4 py-2.5 min-h-[48px] rounded-full bg-[#ECFDF5] hover:bg-emerald-100 border border-emerald-300 text-[#052E2B] text-xs font-extrabold inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
              >
                <Bell className="w-4 h-4 text-[#059669]" />
                <span>
                  {testSending
                    ? isRtl
                      ? "بھیجا جا رہا ہے…"
                      : "Sending Test…"
                    : isRtl
                    ? "ٹیسٹ ان ایپ الرٹ بھیجیں"
                    : "Send Test Alert"}
                </span>
              </button>

              <button
                type="submit"
                disabled={prefsSaving || prefsLoading}
                data-testid="save-alert-prefs-btn"
                className="px-5 py-2.5 min-h-[48px] rounded-full bg-[#059669] hover:bg-[#047857] text-white text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
              >
                <Save className="w-4 h-4" />
                <span>
                  {prefsSaving
                    ? isRtl
                      ? "محفوظ ہو رہا ہے…"
                      : "Saving…"
                    : isRtl
                    ? "الرٹ ترتیبات محفوظ کریں"
                    : "Save Alert Preferences"}
                </span>
              </button>
            </div>
          </form>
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
              onClick={() => {
                setReqName(student.name || "");
                setReqRoll(student.roll_no || "");
                setReqError(null);
                setCorrectionModalOpen(true);
              }}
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

          {correctionRequests.length > 0 && (
            <div className="space-y-2">
              <p className="text-xs font-bold text-[#052E2B]">
                {isRtl ? "تصحیح کی درخواستوں کا اسٹیٹس" : "Recent Identity Correction Requests"}
              </p>
              <div className="space-y-1.5">
                {correctionRequests.slice(0, 3).map((reqItem) => {
                  const statusColor =
                    reqItem.status === "APPROVED"
                      ? "bg-[#ECFDF5] text-[#059669] border-emerald-200"
                      : reqItem.status === "REJECTED"
                      ? "bg-rose-50 text-rose-700 border-rose-200"
                      : "bg-amber-50 text-amber-800 border-amber-200";
                  return (
                    <div
                      key={reqItem.id}
                      className="p-2.5 rounded-xl bg-white border border-emerald-100 flex items-center justify-between gap-2 text-xs"
                    >
                      <div className="min-w-0">
                        <p className="font-bold text-[#052E2B] truncate">
                          {[reqItem.requested_name, reqItem.requested_roll_no ? `Roll #${reqItem.requested_roll_no}` : null]
                            .filter(Boolean)
                            .join(" • ")}
                        </p>
                        <p className="text-[#5B6B66] truncate">{reqItem.reason}</p>
                      </div>
                      <span className={`px-2.5 py-0.5 rounded-full border text-[11px] font-bold flex-shrink-0 ${statusColor}`}>
                        {reqItem.status}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {contactError && (
            <div className="p-3 rounded-2xl bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-800">
              {contactError}
            </div>
          )}
          {contactSuccess && (
            <div className="p-3 rounded-2xl bg-[#ECFDF5] border border-emerald-200 text-xs font-bold text-[#059669]">
              {contactSuccess}
            </div>
          )}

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

      {/* Request Identity Correction Modal */}
      <ModalShell
        open={correctionModalOpen}
        onClose={() => setCorrectionModalOpen(false)}
        eyebrow={isRtl ? "شناختی تصحیح" : "IDENTITY CORRECTION"}
        title={isRtl ? "نام یا رول نمبر میں تصحیح" : "Request Identity Correction"}
        maxWidth="max-w-md"
      >
        <form onSubmit={handleSubmitIdentityCorrection} className="space-y-4">
          {reqError && (
            <div className="p-3 rounded-2xl bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-800">
              {reqError}
            </div>
          )}
          <div>
            <label className="block text-xs font-bold text-[#052E2B] mb-1">
              {isRtl ? "درست طالب علم کا نام" : "Corrected Student Name"}
            </label>
            <input
              type="text"
              value={reqName}
              onChange={(e) => setReqName(e.target.value)}
              className="w-full px-4 py-2.5 min-h-[48px] rounded-2xl bg-[#F6FAF8] border border-emerald-200 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-[#052E2B] mb-1">
              {isRtl ? "درست رول نمبر" : "Corrected Roll Number"}
            </label>
            <input
              type="text"
              dir="ltr"
              value={reqRoll}
              onChange={(e) => setReqRoll(e.target.value)}
              className="w-full px-4 py-2.5 min-h-[48px] rounded-2xl bg-[#F6FAF8] border border-emerald-200 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-[#052E2B] mb-1">
              {isRtl ? "وجہ" : "Reason for Correction"}
            </label>
            <textarea
              rows={2}
              required
              value={reqReason}
              onChange={(e) => setReqReason(e.target.value)}
              placeholder={isRtl ? "مختصر وجہ لکھیں..." : "Briefly explain the spelling or roll correction..."}
              className="w-full px-4 py-2.5 rounded-2xl bg-[#F6FAF8] border border-emerald-200 text-sm"
            />
          </div>
          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => setCorrectionModalOpen(false)}
              className="px-4 py-2.5 min-h-[48px] rounded-full bg-white border border-emerald-200 text-[#052E2B] text-sm font-bold cursor-pointer"
            >
              {isRtl ? "منسوخ" : "Cancel"}
            </button>
            <button
              type="submit"
              disabled={reqSubmitting}
              className="px-5 py-2.5 min-h-[48px] rounded-full bg-[#059669] hover:bg-[#047857] disabled:opacity-60 text-white text-sm font-bold cursor-pointer"
            >
              {reqSubmitting
                ? isRtl
                  ? "بھیجا جا رہا ہے..."
                  : "Submitting..."
                : isRtl
                ? "پرنسپل کو بھیجیں"
                : "Submit to Principal"}
            </button>
          </div>
        </form>
      </ModalShell>
    </div>
  );
}
