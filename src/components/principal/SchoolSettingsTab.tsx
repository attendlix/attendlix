"use client";

import React, { useEffect, useState } from "react";
import {
  Building2,
  Clock,
  BookOpen,
  Landmark,
  ShieldCheck,
  Save,
  Eye,
  EyeOff,
  Plus,
  Trash2,
  Wand2,
  Check,
} from "lucide-react";
import {
  School,
  SchoolClass,
  SchoolPeriod,
  SchoolPeriodType,
  SchoolSubject,
} from "@/lib/types";
import {
  COMMON_SUBJECT_PRESETS,
  addSchoolSubject,
  autoGenerateSchoolPeriods,
  deleteSchoolSubject,
  formatTime12h,
  saveSchoolPeriods,
  updateSchoolProfile,
} from "@/lib/store";
import { useLanguage } from "@/context/LanguageContext";
import {
  ConfirmDialog,
  Eyebrow,
  Reveal,
  SectionCard,
  SuccessCheck,
  getGradeOrderScore,
} from "./ui";

interface SchoolSettingsTabProps {
  school: School | null;
  schoolId: string;
  classes: SchoolClass[];
  periods: SchoolPeriod[];
  subjects: SchoolSubject[];
  onRefresh: () => void;
  onToast: (message: string) => void;
}

type SettingsSection = "profile" | "periods" | "subjects" | "fees" | "policies";

function maskAccountNumber(raw: string | undefined | null): string {
  const val = (raw || "").trim();
  if (!val) return "Not configured";
  if (val.length <= 4) return "••••";
  return `${"•".repeat(Math.min(8, val.length - 4))}${val.slice(-4)}`;
}

export default function SchoolSettingsTab({
  school,
  schoolId,
  classes,
  periods,
  subjects,
  onRefresh,
  onToast,
}: SchoolSettingsTabProps) {
  const { isRtl } = useLanguage();

  const [section, setSection] = useState<SettingsSection>("profile");
  const [form, setForm] = useState({
    name: school?.name || "",
    principal_name: school?.principal_name || "",
    city: school?.city || "",
    phone: school?.phone || "",
    email: school?.email || "",
    address: school?.address || "",
    start_time: school?.start_time || "08:00",
    end_time: school?.end_time || "14:00",
    late_cutoff: school?.late_cutoff || "08:15",
    quiet_hours_start: school?.quiet_hours_start || "21:00",
    quiet_hours_end: school?.quiet_hours_end || "07:00",
    late_fee_amount: String(school?.late_fee_amount ?? 200),
    rules_and_policies: school?.rules_and_policies || "",
    bank_name: school?.bank_name || "",
    bank_account_title: school?.bank_account_title || "",
    bank_account_number: school?.bank_account_number || "",
    easypaisa_title: school?.easypaisa_title || "",
    easypaisa_number: school?.easypaisa_number || "",
    jazzcash_title: school?.jazzcash_title || "",
    jazzcash_number: school?.jazzcash_number || "",
  });
  const [isDirty, setIsDirty] = useState(false);
  const [savedFlash, setSavedFlash] = useState(false);

  // Reveal masked account numbers
  const [revealBank, setRevealBank] = useState(false);
  const [revealEasy, setRevealEasy] = useState(false);
  const [revealJazz, setRevealJazz] = useState(false);

  // Periods local editor
  const [draftPeriods, setDraftPeriods] = useState<SchoolPeriod[]>(periods);
  const [periodsDirty, setPeriodsDirty] = useState(false);
  const [newPeriod, setNewPeriod] = useState<{
    label: string;
    type: SchoolPeriodType;
    start_time: string;
    end_time: string;
  }>({
    label: "",
    type: "TEACHING",
    start_time: "13:00",
    end_time: "13:45",
  });

  // Subjects local creator with class mapping
  const [subName, setSubName] = useState("");
  const [subCode, setSubCode] = useState("");
  const [subClasses, setSubClasses] = useState<string[]>([]);
  const [subError, setSubError] = useState<string | null>(null);
  const [deleteSubTarget, setDeleteSubTarget] = useState<SchoolSubject | null>(null);

  useEffect(() => {
    setDraftPeriods(periods);
    setPeriodsDirty(false);
  }, [periods]);

  const sortedClasses = [...classes].sort(
    (a, b) => getGradeOrderScore(a.name) - getGradeOrderScore(b.name)
  );

  const patchForm = (key: keyof typeof form, val: string) => {
    setForm((prev) => ({ ...prev, [key]: val }));
    setIsDirty(true);
  };

  const handleSaveSchool = (e?: React.FormEvent) => {
    e?.preventDefault();
    updateSchoolProfile(schoolId, {
      ...form,
      late_fee_amount: Number(form.late_fee_amount) || 0,
    });
    setIsDirty(false);
    setSavedFlash(true);
    setTimeout(() => setSavedFlash(false), 2200);
    onRefresh();
    onToast(isRtl ? "اسکول سیٹنگز محفوظ ہو گئیں" : "School settings saved");
  };

  const handleSavePeriodsList = () => {
    saveSchoolPeriods(schoolId, draftPeriods);
    setPeriodsDirty(false);
    onRefresh();
    onToast(isRtl ? "اسکول پیریڈز محفوظ ہو گئے" : "Bell periods saved");
  };

  const handleAutoGenPeriods = () => {
    const generated = autoGenerateSchoolPeriods(schoolId, {
      startTime: form.start_time || "08:00",
      periodCount: 6,
      lectureMinutes: 45,
      includeAssembly: true,
      assemblyMinutes: 15,
      breakAfterPeriod: 3,
      breakMinutes: 25,
    });
    saveSchoolPeriods(schoolId, generated);
    setDraftPeriods(generated);
    setPeriodsDirty(false);
    onRefresh();
    onToast(isRtl ? "نیا پیریڈ شیڈول تیار ہو گیا" : "Generated 6-period bell schedule");
  };

  const handleAddSubject = (e: React.FormEvent) => {
    e.preventDefault();
    const res = addSchoolSubject(schoolId, {
      name: subName,
      code: subCode,
      grade_scope: subClasses.join(", "),
    });
    if (!res.success) {
      setSubError(res.error || "Unable to add subject.");
      return;
    }
    setSubError(null);
    setSubName("");
    setSubCode("");
    setSubClasses([]);
    onRefresh();
    onToast(isRtl ? `${res.subject?.name} شامل ہو گیا` : `Added ${res.subject?.name}`);
  };

  const navItems: {
    id: SettingsSection;
    label: string;
    labelUr: string;
    icon: React.ComponentType<{ className?: string }>;
  }[] = [
    { id: "profile", label: "School Profile", labelUr: "اسکول پروفائل", icon: Building2 },
    { id: "periods", label: "Timings & Periods", labelUr: "اوقات و پیریڈز", icon: Clock },
    { id: "subjects", label: "Subjects Directory", labelUr: "مضامین کی فہرست", icon: BookOpen },
    { id: "fees", label: "Fee Accounts & Late Fee", labelUr: "فیس اکاؤنٹس", icon: Landmark },
    { id: "policies", label: "WhatsApp Quiet Hours", labelUr: "واٹس ایپ پالیسی", icon: ShieldCheck },
  ];

  return (
    <div className="space-y-6 pb-20">
      <Reveal index={0}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <Eyebrow>{isRtl ? "اسکول سیٹنگز" : "SCHOOL SETTINGS"}</Eyebrow>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#052E2B] mt-1">
              {isRtl ? "اسکول کنفیگریشن" : "Campus Configuration"}
            </h1>
          </div>
          <div className="flex items-center gap-2">
            {isDirty && (
              <span className="px-3 py-1 rounded-full bg-amber-50 border border-amber-200 text-amber-800 text-xs font-bold">
                {isRtl ? "غیر محفوظ تبدیلیاں" : "Unsaved changes"}
              </span>
            )}
            <SuccessCheck show={savedFlash} />
          </div>
        </div>
      </Reveal>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Vertical Sub-Nav */}
        <Reveal index={1} className="lg:col-span-3">
          <SectionCard padding="p-2.5">
            <nav className="flex flex-wrap lg:flex-col gap-1.5">
              {navItems.map((item) => {
                const Icon = item.icon;
                const active = section === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setSection(item.id)}
                    className={`flex items-center gap-2.5 px-4 py-2.5 min-h-[44px] rounded-full text-sm font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                      active
                        ? "bg-[#059669] text-white shadow-sm"
                        : "text-[#052E2B] hover:bg-[#ECFDF5]"
                    }`}
                  >
                    <Icon className="w-4 h-4 flex-shrink-0" />
                    <span>{isRtl ? item.labelUr : item.label}</span>
                  </button>
                );
              })}
            </nav>
          </SectionCard>
        </Reveal>

        {/* Main Panel */}
        <div className="lg:col-span-9 space-y-6">
          {section === "profile" && (
            <Reveal index={2}>
              <SectionCard className="space-y-4">
                <Eyebrow>{isRtl ? "بنیادی معلومات" : "SCHOOL PROFILE"}</Eyebrow>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold uppercase text-[#5B6B66] mb-1.5">
                      {isRtl ? "اسکول کا نام" : "School name"}
                    </label>
                    <input
                      type="text"
                      value={form.name}
                      onChange={(e) => patchForm("name", e.target.value)}
                      className="w-full px-4 min-h-[44px] rounded-full bg-[#F6FAF8] border border-emerald-200 text-sm text-[#052E2B]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold uppercase text-[#5B6B66] mb-1.5">
                      {isRtl ? "پرنسپل کا نام" : "Principal name"}
                    </label>
                    <input
                      type="text"
                      value={form.principal_name}
                      onChange={(e) => patchForm("principal_name", e.target.value)}
                      className="w-full px-4 min-h-[44px] rounded-full bg-[#F6FAF8] border border-emerald-200 text-sm text-[#052E2B]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold uppercase text-[#5B6B66] mb-1.5">
                      {isRtl ? "شہر" : "City"}
                    </label>
                    <input
                      type="text"
                      value={form.city}
                      onChange={(e) => patchForm("city", e.target.value)}
                      className="w-full px-4 min-h-[44px] rounded-full bg-[#F6FAF8] border border-emerald-200 text-sm text-[#052E2B]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold uppercase text-[#5B6B66] mb-1.5">
                      {isRtl ? "فون نمبر" : "Contact phone"}
                    </label>
                    <input
                      type="text"
                      value={form.phone}
                      onChange={(e) => patchForm("phone", e.target.value)}
                      className="w-full px-4 min-h-[44px] rounded-full bg-[#F6FAF8] border border-emerald-200 text-sm text-[#052E2B] tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold uppercase text-[#5B6B66] mb-1.5">
                      {isRtl ? "ای میل" : "Official email"}
                    </label>
                    <input
                      type="email"
                      value={form.email}
                      onChange={(e) => patchForm("email", e.target.value)}
                      className="w-full px-4 min-h-[44px] rounded-full bg-[#F6FAF8] border border-emerald-200 text-sm text-[#052E2B]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold uppercase text-[#5B6B66] mb-1.5">
                      {isRtl ? "پتہ" : "Campus address"}
                    </label>
                    <input
                      type="text"
                      value={form.address}
                      onChange={(e) => patchForm("address", e.target.value)}
                      className="w-full px-4 min-h-[44px] rounded-full bg-[#F6FAF8] border border-emerald-200 text-sm text-[#052E2B]"
                    />
                  </div>
                </div>
              </SectionCard>
            </Reveal>
          )}

          {section === "periods" && (
            <Reveal index={2}>
              <SectionCard className="space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <Eyebrow>{isRtl ? "گھنٹی اور پیریڈ اوقات" : "TIMINGS & BELL SCHEDULE"}</Eyebrow>
                    <h2 className="text-base font-bold text-[#052E2B] mt-0.5">
                      {isRtl ? "روزانہ پیریڈ ترتیب" : "Daily gate & period timings"}
                    </h2>
                  </div>
                  <button
                    type="button"
                    onClick={handleAutoGenPeriods}
                    className="inline-flex items-center gap-2 px-4 py-2 min-h-[44px] rounded-full bg-[#ECFDF5] hover:bg-[#059669] text-[#059669] hover:text-white text-xs font-bold border border-emerald-200 transition-colors cursor-pointer"
                  >
                    <Wand2 className="w-4 h-4" />
                    <span>{isRtl ? "خودکار 6 پیریڈز بنائیں" : "Auto-generate 6 periods"}</span>
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-bold uppercase text-[#5B6B66] mb-1">
                      {isRtl ? "اسکول شروع" : "School start"}
                    </label>
                    <input
                      type="time"
                      value={form.start_time}
                      onChange={(e) => patchForm("start_time", e.target.value)}
                      className="w-full px-4 min-h-[44px] rounded-full bg-[#F6FAF8] border border-emerald-200 text-sm tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold uppercase text-[#5B6B66] mb-1">
                      {isRtl ? "تاخیر کٹ آف" : "Late arrival cutoff"}
                    </label>
                    <input
                      type="time"
                      value={form.late_cutoff}
                      onChange={(e) => patchForm("late_cutoff", e.target.value)}
                      className="w-full px-4 min-h-[44px] rounded-full bg-[#F6FAF8] border border-emerald-200 text-sm tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold uppercase text-[#5B6B66] mb-1">
                      {isRtl ? "چھٹی کا وقت" : "School end"}
                    </label>
                    <input
                      type="time"
                      value={form.end_time}
                      onChange={(e) => patchForm("end_time", e.target.value)}
                      className="w-full px-4 min-h-[44px] rounded-full bg-[#F6FAF8] border border-emerald-200 text-sm tabular-nums"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  {draftPeriods.map((p, idx) => (
                    <div
                      key={p.id}
                      className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-2xl bg-[#F6FAF8] border border-emerald-100 text-xs"
                    >
                      <span className="font-bold text-[#052E2B]">
                        {idx + 1}. {p.label}
                      </span>
                      <div className="flex items-center gap-2">
                        <span className="tabular-nums text-[#5B6B66]">
                          {formatTime12h(p.start_time)} – {formatTime12h(p.end_time)}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            setDraftPeriods((prev) => prev.filter((x) => x.id !== p.id));
                            setPeriodsDirty(true);
                          }}
                          className="p-2 rounded-full hover:bg-rose-50 text-rose-700 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Add single period row */}
                <div className="grid grid-cols-1 sm:grid-cols-4 gap-2 pt-2 border-t border-emerald-100">
                  <input
                    type="text"
                    value={newPeriod.label}
                    onChange={(e) => setNewPeriod({ ...newPeriod, label: e.target.value })}
                    placeholder={isRtl ? "نام (مثلاً Period 7)" : "Label (Period 7)"}
                    className="px-4 min-h-[44px] rounded-full bg-[#F6FAF8] border border-emerald-200 text-xs"
                  />
                  <input
                    type="time"
                    value={newPeriod.start_time}
                    onChange={(e) => setNewPeriod({ ...newPeriod, start_time: e.target.value })}
                    className="px-4 min-h-[44px] rounded-full bg-[#F6FAF8] border border-emerald-200 text-xs tabular-nums"
                  />
                  <input
                    type="time"
                    value={newPeriod.end_time}
                    onChange={(e) => setNewPeriod({ ...newPeriod, end_time: e.target.value })}
                    className="px-4 min-h-[44px] rounded-full bg-[#F6FAF8] border border-emerald-200 text-xs tabular-nums"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (!newPeriod.label.trim()) return;
                      const created: SchoolPeriod = {
                        id: `prd-${Date.now().toString(36)}`,
                        school_id: schoolId,
                        label: newPeriod.label.trim(),
                        type: newPeriod.type,
                        start_time: newPeriod.start_time,
                        end_time: newPeriod.end_time,
                        order: draftPeriods.length + 1,
                      };
                      setDraftPeriods((prev) => [...prev, created]);
                      setNewPeriod({ ...newPeriod, label: "" });
                      setPeriodsDirty(true);
                    }}
                    className="min-h-[44px] rounded-full bg-[#059669] text-white text-xs font-bold cursor-pointer"
                  >
                    + {isRtl ? "شامل کریں" : "Add period"}
                  </button>
                </div>

                {periodsDirty && (
                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={handleSavePeriodsList}
                      className="px-5 py-2.5 min-h-[44px] rounded-full bg-[#059669] text-white text-xs font-bold cursor-pointer"
                    >
                      {isRtl ? "پیریڈز محفوظ کریں" : "Save period schedule"}
                    </button>
                  </div>
                )}
              </SectionCard>
            </Reveal>
          )}

          {section === "subjects" && (
            <Reveal index={2}>
              <SectionCard className="space-y-5">
                <Eyebrow>{isRtl ? "مضامین اور کلاس میپنگ" : "SUBJECTS & CLASS MAPPING"}</Eyebrow>

                <div className="flex flex-wrap gap-1.5">
                  {COMMON_SUBJECT_PRESETS.slice(0, 8).map((preset) => (
                    <button
                      key={preset.name}
                      type="button"
                      onClick={() => {
                        setSubName(preset.name);
                        setSubCode(preset.code);
                      }}
                      className="px-3 py-1.5 rounded-full bg-[#ECFDF5] border border-emerald-200 text-xs font-semibold text-[#052E2B] cursor-pointer"
                    >
                      + {preset.name}
                    </button>
                  ))}
                </div>

                <form onSubmit={handleAddSubject} className="space-y-3">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    <input
                      type="text"
                      required
                      value={subName}
                      onChange={(e) => setSubName(e.target.value)}
                      placeholder={isRtl ? "مضمون کا نام *" : "Subject name *"}
                      className="px-4 min-h-[44px] rounded-full bg-[#F6FAF8] border border-emerald-200 text-sm"
                    />
                    <input
                      type="text"
                      value={subCode}
                      onChange={(e) => setSubCode(e.target.value)}
                      placeholder={isRtl ? "کوڈ (مثال: MTH)" : "Code (e.g. MTH)"}
                      className="px-4 min-h-[44px] rounded-full bg-[#F6FAF8] border border-emerald-200 text-sm"
                    />
                    <button
                      type="submit"
                      className="inline-flex items-center justify-center gap-1.5 min-h-[44px] rounded-full bg-[#059669] hover:bg-[#047857] text-white text-xs font-bold cursor-pointer"
                    >
                      <Plus className="w-4 h-4" />
                      <span>{isRtl ? "مضمون شامل کریں" : "Add subject"}</span>
                    </button>
                  </div>

                  {/* Class tags selector mapped to grade_scope */}
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-xs font-semibold text-[#5B6B66]">
                      {isRtl ? "کلاسز منسلک کریں:" : "Map to classes:"}
                    </span>
                    {sortedClasses.map((cls) => {
                      const label = `${cls.name} (${cls.section})`;
                      const selected = subClasses.includes(label);
                      return (
                        <button
                          key={cls.id}
                          type="button"
                          onClick={() =>
                            setSubClasses((prev) =>
                              selected ? prev.filter((x) => x !== label) : [...prev, label]
                            )
                          }
                          className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-semibold border cursor-pointer ${
                            selected
                              ? "bg-[#059669] text-white border-[#059669]"
                              : "bg-white text-[#052E2B] border-emerald-200"
                          }`}
                        >
                          {selected && <Check className="w-3 h-3" />}
                          <span>{label}</span>
                        </button>
                      );
                    })}
                  </div>
                </form>

                {subError && (
                  <p className="text-xs font-semibold text-rose-700">{subError}</p>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {subjects.map((sub) => (
                    <div
                      key={sub.id}
                      className="p-3.5 rounded-2xl bg-[#F6FAF8] border border-emerald-100 flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-[#052E2B] truncate">
                          {sub.name}{" "}
                          {sub.code && (
                            <span className="text-xs text-[#059669]">({sub.code})</span>
                          )}
                        </p>
                        <p className="text-xs text-[#5B6B66] truncate">
                          {sub.grade_scope || (isRtl ? "تمام کلاسز" : "All classes")}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setDeleteSubTarget(sub)}
                        className="p-2 rounded-full hover:bg-rose-50 text-rose-700 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </SectionCard>
            </Reveal>
          )}

          {section === "fees" && (
            <Reveal index={2}>
              <SectionCard className="space-y-5">
                <div>
                  <Eyebrow>{isRtl ? "اسکول وصولی اکاؤنٹس اور لیٹ فیس" : "FEE STRUCTURE & ACCOUNTS"}</Eyebrow>
                  <p className="text-xs text-[#5B6B66] mt-1">
                    {isRtl
                      ? "والدین کو ادائیگی کے لیے دکھائے جانے والے اکاؤنٹ نمبر (کلک کر کے مکمل نمبر دیکھیں)"
                      : "Receiving accounts shown to parents on fee slips. Masked by default for desk privacy."}
                  </p>
                </div>

                {/* Masked Receiving Account Summary Cards with Reveal Toggle */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <div className="p-4 rounded-2xl bg-[#F6FAF8] border border-emerald-100 space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-[#059669]">
                        {form.bank_name || "Bank Transfer"}
                      </span>
                      <button
                        type="button"
                        onClick={() => setRevealBank((v) => !v)}
                        className="text-xs font-semibold text-[#052E2B] inline-flex items-center gap-1 cursor-pointer"
                      >
                        {revealBank ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                        <span>{revealBank ? "Hide" : "Reveal"}</span>
                      </button>
                    </div>
                    <p className="text-xs text-[#5B6B66] truncate">{form.bank_account_title || "—"}</p>
                    <p className="text-sm font-bold text-[#052E2B] tabular-nums">
                      {revealBank
                        ? form.bank_account_number || "Not configured"
                        : maskAccountNumber(form.bank_account_number)}
                    </p>
                  </div>

                  <div className="p-4 rounded-2xl bg-[#F6FAF8] border border-emerald-100 space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-[#059669]">Easypaisa</span>
                      <button
                        type="button"
                        onClick={() => setRevealEasy((v) => !v)}
                        className="text-xs font-semibold text-[#052E2B] inline-flex items-center gap-1 cursor-pointer"
                      >
                        {revealEasy ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                        <span>{revealEasy ? "Hide" : "Reveal"}</span>
                      </button>
                    </div>
                    <p className="text-xs text-[#5B6B66] truncate">{form.easypaisa_title || "—"}</p>
                    <p className="text-sm font-bold text-[#052E2B] tabular-nums">
                      {revealEasy
                        ? form.easypaisa_number || "Not configured"
                        : maskAccountNumber(form.easypaisa_number)}
                    </p>
                  </div>

                  <div className="p-4 rounded-2xl bg-[#F6FAF8] border border-emerald-100 space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-[#059669]">JazzCash</span>
                      <button
                        type="button"
                        onClick={() => setRevealJazz((v) => !v)}
                        className="text-xs font-semibold text-[#052E2B] inline-flex items-center gap-1 cursor-pointer"
                      >
                        {revealJazz ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                        <span>{revealJazz ? "Hide" : "Reveal"}</span>
                      </button>
                    </div>
                    <p className="text-xs text-[#5B6B66] truncate">{form.jazzcash_title || "—"}</p>
                    <p className="text-sm font-bold text-[#052E2B] tabular-nums">
                      {revealJazz
                        ? form.jazzcash_number || "Not configured"
                        : maskAccountNumber(form.jazzcash_number)}
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-emerald-100">
                  <div>
                    <label className="block text-xs font-bold uppercase text-[#5B6B66] mb-1">
                      {isRtl ? "بینک کا نام" : "Bank name"}
                    </label>
                    <input
                      type="text"
                      value={form.bank_name}
                      onChange={(e) => patchForm("bank_name", e.target.value)}
                      className="w-full px-4 min-h-[44px] rounded-full bg-[#F6FAF8] border border-emerald-200 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold uppercase text-[#5B6B66] mb-1">
                      {isRtl ? "بینک اکاؤنٹ نمبر / IBAN" : "Bank account / IBAN"}
                    </label>
                    <input
                      type={revealBank ? "text" : "password"}
                      value={form.bank_account_number}
                      onChange={(e) => patchForm("bank_account_number", e.target.value)}
                      className="w-full px-4 min-h-[44px] rounded-full bg-[#F6FAF8] border border-emerald-200 text-sm tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold uppercase text-[#5B6B66] mb-1">
                      Easypaisa Title
                    </label>
                    <input
                      type="text"
                      value={form.easypaisa_title}
                      onChange={(e) => patchForm("easypaisa_title", e.target.value)}
                      className="w-full px-4 min-h-[44px] rounded-full bg-[#F6FAF8] border border-emerald-200 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold uppercase text-[#5B6B66] mb-1">
                      Easypaisa Number
                    </label>
                    <input
                      type={revealEasy ? "text" : "password"}
                      value={form.easypaisa_number}
                      onChange={(e) => patchForm("easypaisa_number", e.target.value)}
                      className="w-full px-4 min-h-[44px] rounded-full bg-[#F6FAF8] border border-emerald-200 text-sm tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold uppercase text-[#5B6B66] mb-1">
                      JazzCash Title
                    </label>
                    <input
                      type="text"
                      value={form.jazzcash_title}
                      onChange={(e) => patchForm("jazzcash_title", e.target.value)}
                      className="w-full px-4 min-h-[44px] rounded-full bg-[#F6FAF8] border border-emerald-200 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold uppercase text-[#5B6B66] mb-1">
                      JazzCash Number
                    </label>
                    <input
                      type={revealJazz ? "text" : "password"}
                      value={form.jazzcash_number}
                      onChange={(e) => patchForm("jazzcash_number", e.target.value)}
                      className="w-full px-4 min-h-[44px] rounded-full bg-[#F6FAF8] border border-emerald-200 text-sm tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold uppercase text-[#5B6B66] mb-1">
                      {isRtl ? "لیٹ فیس سرچارج (PKR)" : "Late fee surcharge (PKR)"}
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={form.late_fee_amount}
                      onChange={(e) => patchForm("late_fee_amount", e.target.value)}
                      className="w-full px-4 min-h-[44px] rounded-full bg-[#F6FAF8] border border-emerald-200 text-sm font-bold tabular-nums"
                    />
                  </div>
                </div>
              </SectionCard>
            </Reveal>
          )}

          {section === "policies" && (
            <Reveal index={2}>
              <SectionCard className="space-y-4">
                <Eyebrow>{isRtl ? "واٹس ایپ خاموش اوقات اور قواعد" : "WHATSAPP QUIET HOURS & POLICIES"}</Eyebrow>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold uppercase text-[#5B6B66] mb-1">
                      {isRtl ? "خاموش اوقات شروع" : "Quiet hours start"}
                    </label>
                    <input
                      type="time"
                      value={form.quiet_hours_start}
                      onChange={(e) => patchForm("quiet_hours_start", e.target.value)}
                      className="w-full px-4 min-h-[44px] rounded-full bg-[#F6FAF8] border border-emerald-200 text-sm tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold uppercase text-[#5B6B66] mb-1">
                      {isRtl ? "خاموش اوقات اختتام" : "Quiet hours end"}
                    </label>
                    <input
                      type="time"
                      value={form.quiet_hours_end}
                      onChange={(e) => patchForm("quiet_hours_end", e.target.value)}
                      className="w-full px-4 min-h-[44px] rounded-full bg-[#F6FAF8] border border-emerald-200 text-sm tabular-nums"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase text-[#5B6B66] mb-1">
                    {isRtl ? "اسکول پالیسیاں اور نوٹس" : "Rules & policies"}
                  </label>
                  <textarea
                    rows={4}
                    value={form.rules_and_policies}
                    onChange={(e) => patchForm("rules_and_policies", e.target.value)}
                    className="w-full p-4 rounded-2xl bg-[#F6FAF8] border border-emerald-200 text-sm"
                  />
                </div>
              </SectionCard>
            </Reveal>
          )}
        </div>
      </div>

      {/* Sticky Emerald Save Bar */}
      {(isDirty || savedFlash) && (
        <div className="fixed bottom-20 md:bottom-6 end-4 sm:end-8 z-40">
          <button
            type="button"
            onClick={() => handleSaveSchool()}
            className="inline-flex items-center gap-2 px-6 py-3 min-h-[48px] rounded-full bg-[#059669] hover:bg-[#047857] text-white text-sm font-bold shadow-xl cursor-pointer"
          >
            <Save className="w-4 h-4" />
            <span>{isRtl ? "تبدیلیاں محفوظ کریں" : "Save school settings"}</span>
          </button>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteSubTarget)}
        title={isRtl ? "مضمون حذف کریں؟" : "Delete subject?"}
        message={
          deleteSubTarget
            ? `Remove "${deleteSubTarget.name}" from your school subjects directory?`
            : ""
        }
        confirmLabel={isRtl ? "حذف کریں" : "Delete"}
        cancelLabel={isRtl ? "منسوخ" : "Cancel"}
        tone="danger"
        onConfirm={() => {
          if (!deleteSubTarget) return;
          deleteSchoolSubject(schoolId, deleteSubTarget.id);
          setDeleteSubTarget(null);
          onRefresh();
          onToast(isRtl ? "مضمون ہٹا دیا گیا" : "Subject deleted");
        }}
        onCancel={() => setDeleteSubTarget(null)}
      />
    </div>
  );
}
