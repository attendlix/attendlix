"use client";

import React from "react";
import Link from "next/link";
import Image from "next/image";
import { MotionConfig } from "framer-motion";
import {
  GraduationCap,
  Sparkles,
  ArrowRight,
  Check,
  Building2,
  UserCheck,
  Users,
  Clock,
  CreditCard,
  ShieldCheck,
  FileCheck2,
  MessageSquare,
  WifiOff,
  Layers,
} from "lucide-react";
import { useLanguage } from "@/context/LanguageContext";
import LandingHeader from "@/components/landing/LandingHeader";
import Reveal from "@/components/landing/Reveal";
import { LandingFooter } from "@/components/landing/LandingSections";

export default function AboutPage() {
  const { lang } = useLanguage();
  const isEn = lang === "en";

  const steps = [
    {
      num: "01",
      title: isEn ? "Register your school" : "اسکول رجسٹر کریں",
      desc: isEn
        ? "Enter your campus name, city, and phone number. Your tenant workspace is provisioned instantly."
        : "اپنے اسکول کا نام، شہر اور موبائل نمبر درج کریں۔ آپ کا کیمپس فوری طور پر کلاؤڈ پر تیار ہو جاتا ہے۔",
    },
    {
      num: "02",
      title: isEn ? "Onboard staff & students" : "اسٹاف اور طلباء شامل کریں",
      desc: isEn
        ? "Classes and subjects auto-generate. Issue one-click WhatsApp credentials to teachers and parents."
        : "کلاسز اور مضامین خودکار ترتیب پاتے ہیں۔ اساتذہ اور والدین کو فوری لاگ ان رسائی مل جاتی ہے۔",
    },
    {
      num: "03",
      title: isEn ? "Run every day paperless" : "مکمل پیپر لیس تعلیمی سال",
      desc: isEn
        ? "Mark attendance offline, trigger automatic WhatsApp circulars, and reconcile fee dues effortlessly."
        : "آف لائن حاضری لگائیں، واٹس ایپ پر نوٹس بھیجیں اور فیس وصولی بغیر کسی الجھن کے مانیٹر کریں۔",
    },
  ];

  const roleTransformations = [
    {
      id: "principals",
      eyebrow: isEn
        ? "For School Principals & Campus Leaders"
        : "پرنسپل اور ایڈمنسٹریشن کے لیے",
      icon: Building2,
      replaces: isEn
        ? "Replaces: Heavy paper staff registers & lost physical notice boards"
        : "متبادل: پرانے رجسٹر اور کاغذی نوٹس بورڈ کی جگہ",
      headline: isEn
        ? "Full visibility, without the paperwork."
        : "کاغذی کارروائی کے بغیر مکمل کیمپس نگرانی۔",
      desc: isEn
        ? "Principals no longer need to walk door-to-door or flip through dusty ledger pages. From morning assembly attendance stats to real-time fee recovery ratios, campus governance is at your fingertips."
        : "پرنسپل کو اب کلاسز کے چکر لگانے یا موٹے رجسٹر کھولنے کی ضرورت نہیں۔ صبح کی حاضری سے لے کر فیس وصولی تک تمام اعدادوشمار آپ کے موبائل اسکرین پر موجود ہوتے ہیں۔",
      checks: isEn
        ? [
            "Real-time attendance rate",
            "Automated WhatsApp fallback",
            "Dynamic campus profile & timings",
          ]
        : [
            "لائیو حاضری شرح",
            "خودکار واٹس ایپ پیغامات",
            "اسکول پروفائل اور اوقات کار",
          ],
      sideCards: [
        {
          icon: UserCheck,
          title: isEn ? "Teacher Check-In Tracking" : "اساتذہ کی صبح حاضری",
          desc: isEn
            ? "Set official morning cutoffs (e.g. 08:15 AM). Check-ins are automatically flagged as PRESENT or LATE."
            : "اسکول آمد کا وقت مقرر کریں۔ تاخیر سے آنے والے عملے کا اندراج خودکار طور پر لیٹ ریکارڈ ہوتا ہے۔",
        },
        {
          icon: CreditCard,
          title: isEn ? "School-Wide Fee Analytics" : "فیس وصولی ریکارڈ",
          desc: isEn
            ? "Track total collected, outstanding monthly dues, and 1-click status updates for cash or mobile transfers."
            : "ماہانہ وصول شدہ اور واجب الادا فیس کا ریکارڈ دیکھیں اور نقد یا ایزی پیسہ اندراج 1-کلک پر کریں۔",
        },
      ],
    },
    {
      id: "teachers",
      highlighted: true,
      eyebrow: isEn ? "For Classroom Teachers & Faculty" : "کلاس روم اساتذہ کے لیے",
      icon: UserCheck,
      replaces: isEn
        ? "Replaces: Manual roll-call registers & handwriting diaries 40+ times"
        : "متبادل: 40 بچوں کی ڈائری ہاتھ سے لکھنے اور رول کال رجسٹر کی جگہ",
      headline: isEn ? "Less admin, more teaching." : "کم کاغذی کام، تدریس پر زیادہ توجہ۔",
      desc: isEn
        ? "Teaching staff can mark 40 students present in under 15 seconds. Works completely offline when school Wi-Fi is down or during load-shedding, auto-syncing when internet resumes."
        : "اساتذہ صرف 15 سیکنڈ میں پوری کلاس کی حاضری لگا سکتے ہیں۔ انٹرنیٹ بند ہونے کی صورت میں بھی مکمل آف لائن کام کرتا ہے اور نیٹ بحال ہوتے ہی سنک ہو جاتا ہے۔",
      checks: isEn
        ? [
            "1-Tap Offline Attendance",
            "Digital Homework Diary",
            "Instant Exam Marks Entry Batch",
          ]
        : [
            "1-ٹیپ آف لائن حاضری",
            "ڈیجیٹل ہوم ورک ڈائری",
            "فوری امتحانی نمبرات اندراج",
          ],
      sideCards: [
        {
          icon: Clock,
          title: isEn ? "My Teaching Schedule" : "ہفتہ وار ٹائم ٹیبل",
          desc: isEn
            ? "Teachers see their assigned periods from Monday to Saturday with zero clash or period confusion."
            : "اساتذہ سوموار سے ہفتہ تک اپنے تمام پیریڈز بغیر کسی تصادم یا غلط فہمی کے دیکھ سکتے ہیں۔",
        },
        {
          icon: ShieldCheck,
          title: isEn ? "Protected Quiet Hours" : "رات کے اوقات میں خاموشی",
          desc: isEn
            ? "Parent chats are silenced during evening quiet hours (08:00 PM – 07:00 AM) to safeguard teacher rest."
            : "اساتذہ کے سکون کے لیے رات 8 بجے سے صبح 7 بجے تک والدین کے پیغامات کا خاموش موڈ فعال رہتا ہے۔",
        },
      ],
    },
    {
      id: "parents",
      eyebrow: isEn ? "For Parents & Students" : "والدین اور طلباء کے لیے",
      icon: Users,
      replaces: isEn
        ? "Replaces: Lost paper diary notices, crumpled fee slips, and missed alerts"
        : "متبادل: گم شدہ ڈائری پرچے، مڑے ہوئے فیس چالان اور مس ہونے والی اطلاعات",
      headline: isEn
        ? "Everything a parent needs, in one place."
        : "والدین کی تمام ضروریات، ایک ہی جگہ پر۔",
      desc: isEn
        ? "Parents receive immediate WhatsApp absent alerts without installing any app. When they open their portal, they find their child's daily diary, exam marks, and direct JazzCash & Easypaisa payment info."
        : "والدین کو کسی ایپ کے بغیر براہ راست واٹس ایپ پر غیر حاضری کا میسج ملتا ہے۔ پورٹل پر روزانہ کی ڈائری، امتحانی نمبر اور ایزی پیسہ فیس ادائیگی دستیاب ہوتی ہے۔",
      checks: isEn
        ? [
            "WhatsApp Absent Alerts",
            "JazzCash / Easypaisa Fee Hub",
            "Exam Report Cards & Marks",
          ]
        : [
            "واٹس ایپ غیر حاضری الرٹس",
            "جاز کیش / ایزی پیسہ فیس ہب",
            "امتحانی رزلٹ کارڈ اور نمبرات",
          ],
      sideCards: [
        {
          icon: FileCheck2,
          title: isEn ? "Report Cards & Grading" : "رزلٹ کارڈ اور گریڈنگ",
          desc: isEn
            ? "Filter marks by Monthly Tests, Mid-Terms, and Final Exams with percentage and letter grades."
            : "ماہانہ ٹیسٹ، مڈ ٹرم اور فائنل امتحانات کے نتائج فیصد اور گریڈ کے ساتھ واضح دیکھیں۔",
        },
        {
          icon: MessageSquare,
          title: isEn ? "Zero App Required" : "کسی ایپ کی ضرورت نہیں",
          desc: isEn
            ? "Direct integration with standard WhatsApp numbers used by 95%+ of Pakistani households."
            : "تمام پیغامات اور اطلاعات براہِ راست اسی واٹس ایپ پر موصول ہوتی ہیں جو گھروں میں پہلے سے موجود ہے۔",
        },
      ],
    },
  ];

  return (
    <MotionConfig reducedMotion="user">
      <div className="landing-root min-h-screen bg-[#F6FAF8] text-[#052E2B] selection:bg-[#ECFDF5] selection:text-[#052E2B] relative overflow-x-clip">
        <LandingHeader />

        <main>
          {/* ================================================================= */}
          {/* 1. EMERALD ATMOSPHERIC HERO + FROSTED CAMPUS ECOSYSTEM CARD        */}
          {/* ================================================================= */}
          <section className="relative bg-[#052E2B] text-white pt-32 pb-28 sm:pt-36 lg:pt-44 lg:pb-36 overflow-hidden">
            <div aria-hidden="true" className="pointer-events-none absolute inset-0">
              <Image
                src="/images/about-school.jpg"
                alt="School Campus Learning Environment"
                fill
                priority
                sizes="100vw"
                className="object-cover object-center opacity-35 saturate-50 scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-br from-[#021C1A]/95 via-[#052E2B]/90 to-[#064E3B]/85" />
              <div className="absolute inset-0 bg-[radial-gradient(ellipse_75%_60%_at_70%_25%,rgba(16,185,129,0.2),transparent_70%)]" />
            </div>

            <div className="relative z-10 max-w-[1320px] mx-auto px-4 sm:px-6">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
                {/* Left Column: Mission & Story */}
                <Reveal immediate className="lg:col-span-6 space-y-6 text-start">
                  <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/10 backdrop-blur-md border border-white/20 text-[#ECFDF5] text-xs font-bold tracking-[0.18em] uppercase">
                    <Sparkles className="w-3.5 h-3.5 text-[#10B981] flex-shrink-0" />
                    <span>{isEn ? "ABOUT ATTENDLIX" : "اٹینڈلکس کا تعارف"}</span>
                  </div>

                  <h1 className="landing-h1 font-extrabold text-white">
                    {isEn ? (
                      <>
                        Our mission:{" "}
                        <span className="text-[#10B981]">
                          every Pakistani school paperless,
                        </span>{" "}
                        efficient, and connected.
                      </>
                    ) : (
                      <>
                        ہمارا مقصد:{" "}
                        <span className="text-[#10B981]">
                          پاکستان کے ہر اسکول کو پیپر لیس،
                        </span>{" "}
                        منظم اور باہم مربوط بنانا۔
                      </>
                    )}
                  </h1>

                  <p className="text-base sm:text-[17px] text-emerald-50/85 leading-relaxed max-w-xl">
                    {isEn
                      ? "Pakistani schools still lose hours every morning to manual attendance registers, handwritten fee vouchers, and paper circulars. Attendlix replaces that friction with an offline-ready cloud architecture built for load-shedding, budget Android phones, and WhatsApp."
                      : "پاکستانی اسکول ہر روز حاضری کے پرانے رجسٹروں، ہاتھ سے لکھے گئے فیس واؤچرز اور نوٹس بکس پر گھنٹوں ضائع کرتے ہیں۔ اٹینڈلکس لوڈ شیڈنگ، سستے اینڈرائیڈ فونز اور واٹس ایپ کی مقامی ضروریات کو مدنظر رکھتے ہوئے اس سارے نظام کو کلاؤڈ پر منتقل کرتا ہے۔"}
                  </p>

                  <div className="flex flex-wrap items-center gap-3 pt-1">
                    <Link
                      href="/register"
                      className="px-7 py-3.5 min-h-[48px] rounded-full bg-gradient-to-r from-[#10B981] to-[#059669] hover:brightness-110 text-[#052E2B] hover:text-white font-extrabold text-sm sm:text-base shadow-[0_14px_34px_-8px_rgba(16,185,129,0.55)] transition-all flex items-center justify-center gap-2 group"
                    >
                      <span>{isEn ? "Register Your Campus" : "کیمپس رجسٹر کریں"}</span>
                      <ArrowRight className="w-4 h-4 rtl:rotate-180 group-hover:translate-x-0.5 rtl:group-hover:-translate-x-0.5 transition-transform" />
                    </Link>

                    <Link
                      href="/login"
                      className="px-7 py-3.5 min-h-[48px] rounded-full bg-white/10 hover:bg-white/20 backdrop-blur-md text-white font-bold text-sm sm:text-base border border-white/25 transition-colors flex items-center justify-center"
                    >
                      <span>{isEn ? "Explore Live Portal" : "پورٹل لاگ ان"}</span>
                    </Link>
                  </div>
                </Reveal>

                {/* Right Column: Frosted-Glass Unified Campus Brain Card */}
                <Reveal immediate delay={0.08} className="lg:col-span-6">
                  <div className="rounded-3xl bg-white/90 backdrop-blur-2xl border border-white/60 shadow-[0_32px_90px_-18px_rgba(2,24,22,0.72)] p-6 sm:p-8 text-[#052E2B] space-y-6">
                    <div className="flex items-center justify-between border-b border-emerald-100 pb-4 gap-3">
                      <div className="flex items-center gap-2.5">
                        <span className="w-2.5 h-2.5 rounded-full bg-[#10B981] flex-shrink-0" />
                        <span className="text-sm font-extrabold text-[#052E2B]">
                          {isEn ? "Attendlix Unified Campus Brain" : "اٹینڈلکس کیمپس نیٹ ورک"}
                        </span>
                      </div>
                      <span className="px-3.5 py-1 rounded-full bg-[#ECFDF5] border border-emerald-200 text-[#059669] text-xs font-bold flex-shrink-0">
                        {isEn ? "Real-Time Mesh" : "لائیو سنک"}
                      </span>
                    </div>

                    {/* Central Hub + Radiating Role Cards */}
                    <div className="space-y-4">
                      <div className="mx-auto w-fit px-6 py-4 rounded-3xl bg-gradient-to-r from-[#052E2B] to-[#064E3B] text-white shadow-lg flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-[#10B981] text-[#052E2B] flex items-center justify-center flex-shrink-0">
                          <GraduationCap className="w-5 h-5" />
                        </div>
                        <div className="text-start">
                          <div className="text-sm font-extrabold">
                            {isEn ? "School Cloud Hub" : "اسکول کلاؤڈ ہب"}
                          </div>
                          <div className="text-xs text-emerald-200 font-semibold">
                            {isEn ? "school_id Isolated Sync" : "محفوظ کلاؤڈ سنک"}
                          </div>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-start">
                        <div className="p-4 rounded-2xl bg-[#F6FAF8] border border-emerald-100 space-y-1">
                          <div className="flex items-center gap-2 text-[#059669] font-bold text-xs">
                            <Building2 className="w-4 h-4 flex-shrink-0" />
                            <span>{isEn ? "Principal" : "پرنسپل"}</span>
                          </div>
                          <div className="text-xs font-semibold text-[#5B6B66]">
                            {isEn ? "Governance & Fees" : "انتظام و فیس"}
                          </div>
                        </div>

                        <div className="p-4 rounded-2xl bg-[#ECFDF5] border border-emerald-200 space-y-1">
                          <div className="flex items-center gap-2 text-[#059669] font-bold text-xs">
                            <UserCheck className="w-4 h-4 flex-shrink-0" />
                            <span>{isEn ? "Teachers" : "اساتذہ"}</span>
                          </div>
                          <div className="text-xs font-semibold text-[#052E2B]">
                            {isEn ? "1-Tap Attendance" : "فوری حاضری"}
                          </div>
                        </div>

                        <div className="p-4 rounded-2xl bg-[#F6FAF8] border border-emerald-100 space-y-1">
                          <div className="flex items-center gap-2 text-[#059669] font-bold text-xs">
                            <MessageSquare className="w-4 h-4 flex-shrink-0" />
                            <span>{isEn ? "Parents" : "والدین"}</span>
                          </div>
                          <div className="text-xs font-semibold text-[#5B6B66]">
                            {isEn ? "Instant WhatsApp" : "واٹس ایپ الرٹس"}
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* 3 Clean Stat Counters */}
                    <div className="grid grid-cols-3 gap-3 pt-4 border-t border-emerald-100 text-center">
                      <div className="p-3 rounded-2xl bg-[#F6FAF8] border border-emerald-100">
                        <div className="text-xl sm:text-2xl font-extrabold text-[#059669] tabular-nums">
                          0
                        </div>
                        <div className="text-xs font-semibold text-[#5B6B66]">
                          {isEn ? "Paper Registers" : "کاغذی رجسٹر"}
                        </div>
                      </div>
                      <div className="p-3 rounded-2xl bg-[#F6FAF8] border border-emerald-100">
                        <div dir="ltr" className="text-xl sm:text-2xl font-extrabold text-[#052E2B] tabular-nums">
                          &lt; 30s
                        </div>
                        <div className="text-xs font-semibold text-[#5B6B66]">
                          {isEn ? "Daily Attendance" : "روزانہ حاضری"}
                        </div>
                      </div>
                      <div className="p-3 rounded-2xl bg-[#F6FAF8] border border-emerald-100">
                        <div className="text-xl sm:text-2xl font-extrabold text-[#059669] tabular-nums">
                          100%
                        </div>
                        <div className="text-xs font-semibold text-[#5B6B66]">
                          {isEn ? "Live Cloud Sync" : "کلاؤڈ سنک"}
                        </div>
                      </div>
                    </div>
                  </div>
                </Reveal>
              </div>
            </div>

            {/* Curved Bottom Transition into #F6FAF8 */}
            <div aria-hidden="true" className="pointer-events-none absolute bottom-0 inset-x-0">
              <div className="h-16 bg-gradient-to-b from-transparent to-[#F6FAF8]/25" />
              <svg
                viewBox="0 0 1440 56"
                preserveAspectRatio="none"
                className="w-full h-10 sm:h-14 block fill-[#F6FAF8]"
              >
                <path d="M0,28 C360,64 1080,-8 1440,28 L1440,56 L0,56 Z" />
              </svg>
            </div>
          </section>

          {/* ================================================================= */}
          {/* 2. THREE-STEP ONBOARDING WORKFLOW (LIGHT #F6FAF8)                 */}
          {/* ================================================================= */}
          <section className="relative z-10 py-24 lg:py-32 bg-[#F6FAF8]">
            <div className="max-w-[1320px] mx-auto px-4 sm:px-6 space-y-14">
              <Reveal className="text-center max-w-3xl mx-auto space-y-4">
                <div className="text-xs font-bold uppercase tracking-[0.2em] text-[#059669]">
                  {isEn ? "SIMPLE 3-STEP LAUNCH" : "آسان آغاز"}
                </div>
                <h2 className="landing-h2 font-extrabold text-[#052E2B]">
                  {isEn
                    ? "From paper registers to live cloud in under two minutes."
                    : "کاغذی رجسٹروں سے لائیو کلاؤڈ تک دو منٹ سے بھی کم وقت میں۔"}
                </h2>
                <p className="text-base sm:text-[17px] text-[#5B6B66] leading-relaxed">
                  {isEn
                    ? "Built so any school coordinator or principal can set up classes, subjects, and staff without IT training."
                    : "ایسا آسان نظام کہ پرنسپل یا کوآرڈینیٹر بغیر کسی تکنیکی مدد کے کلاسز اور اسٹاف سیٹ کر سکیں۔"}
                </p>
              </Reveal>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {steps.map((st, idx) => (
                  <Reveal key={st.num} delay={idx * 0.08}>
                    <div className="h-full rounded-3xl bg-white border border-emerald-100 p-7 sm:p-8 shadow-[0_14px_40px_-14px_rgba(5,46,43,0.08)] flex flex-col justify-between gap-5 text-start">
                      <span className="w-11 h-11 rounded-full bg-[#ECFDF5] border border-emerald-200 text-[#059669] font-extrabold text-sm flex items-center justify-center">
                        {st.num}
                      </span>
                      <div className="space-y-2">
                        <h3 className="landing-heading text-xl font-extrabold text-[#052E2B]">
                          {st.title}
                        </h3>
                        <p className="text-base text-[#5B6B66] leading-relaxed">{st.desc}</p>
                      </div>
                    </div>
                  </Reveal>
                ))}
              </div>
            </div>
          </section>

          {/* ================================================================= */}
          {/* 3. ONE DARK EMERALD ROUNDED CONTRAST BAND                         */}
          {/* ================================================================= */}
          <section className="relative z-10 py-6 bg-[#F6FAF8]">
            <div className="max-w-[1320px] mx-auto px-4 sm:px-6">
              <Reveal>
                <div className="rounded-[2rem] bg-gradient-to-br from-[#031F1D] via-[#052E2B] to-[#064E3B] border border-[#10B981]/20 shadow-[0_32px_90px_-20px_rgba(5,46,43,0.45)] p-7 sm:p-10 lg:p-14 text-white">
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-7 text-start">
                    <div className="space-y-3">
                      <div className="w-12 h-12 rounded-2xl bg-[#ECFDF5]/10 border border-[#10B981]/30 flex items-center justify-center text-[#10B981]">
                        <WifiOff className="w-5 h-5" />
                      </div>
                      <h3 className="landing-heading text-xl font-extrabold">
                        {isEn ? "Load-Shedding Proof" : "لوڈ شیڈنگ میں فعال"}
                      </h3>
                      <p className="text-base text-emerald-50/80 leading-relaxed">
                        {isEn
                          ? "Local storage queuing keeps classrooms running even when campus Wi-Fi drops."
                          : "انٹرنیٹ بند ہونے پر بھی کلاس روم رول کال اور ریکارڈ بغیر رکاوٹ محفوظ رہتے ہیں۔"}
                      </p>
                    </div>

                    <div className="space-y-3">
                      <div className="w-12 h-12 rounded-2xl bg-[#ECFDF5]/10 border border-[#10B981]/30 flex items-center justify-center text-[#10B981]">
                        <MessageSquare className="w-5 h-5" />
                      </div>
                      <h3 className="landing-heading text-xl font-extrabold">
                        {isEn ? "WhatsApp First" : "واٹس ایپ رابطہ"}
                      </h3>
                      <p className="text-base text-emerald-50/80 leading-relaxed">
                        {isEn
                          ? "Built around the messaging channel 95%+ of Pakistani parents already open daily."
                          : "پاکستان کے والدین روزانہ واٹس ایپ استعمال کرتے ہیں، کسی نئی ایپ کی ضرورت نہیں۔"}
                      </p>
                    </div>

                    <div className="space-y-3">
                      <div className="w-12 h-12 rounded-2xl bg-[#ECFDF5]/10 border border-[#10B981]/30 flex items-center justify-center text-[#10B981]">
                        <CreditCard className="w-5 h-5" />
                      </div>
                      <h3 className="landing-heading text-xl font-extrabold">
                        {isEn ? "Local Fee Channels" : "مقامی فیس ذرائع"}
                      </h3>
                      <p className="text-base text-emerald-50/80 leading-relaxed">
                        {isEn
                          ? "Native JazzCash, Easypaisa, bank transfer, and cash receipt verification."
                          : "جاز کیش، ایزی پیسہ، بینک ٹرانسفر اور نقد رسید کی فوری تصدیق شامل ہے۔"}
                      </p>
                    </div>

                    <div className="space-y-3">
                      <div className="w-12 h-12 rounded-2xl bg-[#ECFDF5]/10 border border-[#10B981]/30 flex items-center justify-center text-[#10B981]">
                        <ShieldCheck className="w-5 h-5" />
                      </div>
                      <h3 className="landing-heading text-xl font-extrabold">
                        {isEn ? "Tenant Isolation" : "کیمپس رازداری"}
                      </h3>
                      <p className="text-base text-emerald-50/80 leading-relaxed">
                        {isEn
                          ? "Every campus runs inside strict school_id boundaries backed by Postgres RLS."
                          : "ہر اسکول کا ریکارڈ سخت school_id علیحدگی اور سیکیورٹی کے ساتھ محفوظ رہتا ہے۔"}
                      </p>
                    </div>
                  </div>
                </div>
              </Reveal>
            </div>
          </section>

          {/* ================================================================= */}
          {/* 4. ROLE-BY-ROLE TRANSFORMATION SHOWCASE (LIGHT AIRY SECTION)       */}
          {/* ================================================================= */}
          <section className="relative z-10 py-24 lg:py-32 bg-white">
            <div className="max-w-[1320px] mx-auto px-4 sm:px-6 space-y-16">
              <Reveal className="text-center max-w-3xl mx-auto space-y-4">
                <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.2em] text-[#059669]">
                  <Layers className="w-3.5 h-3.5 text-[#10B981]" />
                  <span>
                    {isEn ? "CAMPUS DIGITAL TRANSFORMATION" : "ڈیجیٹل انقلاب"}
                  </span>
                </div>
                <h2 className="landing-h2 font-extrabold text-[#052E2B]">
                  {isEn
                    ? "Designed for every role in your school."
                    : "اسکول کے ہر فرد کے لیے خاص طور پر ڈیزائن کردہ۔"}
                </h2>
                <p className="text-base sm:text-[17px] text-[#5B6B66] leading-relaxed">
                  {isEn
                    ? "See how Attendlix transforms daily operations for Principals, Teachers, and Parents."
                    : "جانیے اٹینڈلکس کس طرح پرنسپل، اساتذہ اور والدین کی روزمرہ ذمہ داریوں کو آسان بناتا ہے۔"}
                </p>
              </Reveal>

              <div className="space-y-10">
                {roleTransformations.map((block, blockIdx) => {
                  const RoleIcon = block.icon;
                  return (
                    <Reveal key={block.id} delay={blockIdx * 0.06}>
                      <div
                        className={`rounded-3xl p-6 sm:p-8 lg:p-10 border grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start text-start ${
                          block.highlighted
                            ? "bg-[#ECFDF5]/60 border-[#10B981] shadow-[0_24px_60px_-18px_rgba(5,150,105,0.2)]"
                            : "bg-[#F6FAF8] border-emerald-100 shadow-xs"
                        }`}
                      >
                        {/* Main Transformation Card */}
                        <div className="lg:col-span-7 space-y-5">
                          <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.14em] text-[#059669]">
                            <RoleIcon className="w-4 h-4 text-[#10B981]" />
                            <span>{block.eyebrow}</span>
                          </div>

                          <div className="inline-flex items-center px-3.5 py-1.5 rounded-full bg-white border border-emerald-200 text-[#052E2B] text-xs font-semibold">
                            {block.replaces}
                          </div>

                          <h3 className="landing-heading text-2xl sm:text-3xl font-extrabold text-[#052E2B] pt-2">
                            {block.headline}
                          </h3>

                          <p className="text-base text-[#5B6B66] leading-relaxed">
                            {block.desc}
                          </p>

                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-2">
                            {block.checks.map((chk) => (
                              <div
                                key={chk}
                                className="p-3 rounded-2xl bg-white border border-emerald-100 flex items-center gap-2 text-xs font-bold text-[#052E2B]"
                              >
                                <span className="w-5 h-5 rounded-full bg-[#ECFDF5] text-[#059669] flex items-center justify-center flex-shrink-0">
                                  <Check className="w-3 h-3" />
                                </span>
                                <span>{chk}</span>
                              </div>
                            ))}
                          </div>
                        </div>

                        {/* Two Supporting Side Cards */}
                        <div className="lg:col-span-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-4">
                          {block.sideCards.map((side) => {
                            const SideIcon = side.icon;
                            return (
                              <div
                                key={side.title}
                                className="p-5 sm:p-6 rounded-3xl bg-white border border-emerald-100 shadow-2xs space-y-2"
                              >
                                <div className="flex items-center gap-2.5 text-sm font-extrabold text-[#052E2B]">
                                  <span className="w-8 h-8 rounded-full bg-[#ECFDF5] border border-emerald-200 text-[#059669] flex items-center justify-center flex-shrink-0">
                                    <SideIcon className="w-4 h-4" />
                                  </span>
                                  <span>{side.title}</span>
                                </div>
                                <p className="text-sm sm:text-base text-[#5B6B66] leading-relaxed">
                                  {side.desc}
                                </p>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    </Reveal>
                  );
                })}
              </div>
            </div>
          </section>

          {/* ================================================================= */}
          {/* 5. FINAL CTA BANNER (HERO-SYMMETRY DEEP EMERALD PHOTO)            */}
          {/* ================================================================= */}
          <section className="relative z-10 py-24 lg:py-32 bg-[#052E2B] text-white overflow-hidden">
            <div aria-hidden="true" className="pointer-events-none absolute inset-0">
              <Image
                src="/images/cta-school.jpg"
                alt="Attendlix Modern Education"
                fill
                loading="lazy"
                sizes="100vw"
                className="object-cover object-center opacity-30 saturate-50 scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-br from-[#021C1A]/95 via-[#052E2B]/90 to-[#064E3B]/85" />
              <div className="absolute inset-0 bg-[radial-gradient(ellipse_70%_55%_at_50%_30%,rgba(16,185,129,0.2),transparent_70%)]" />
            </div>

            <div className="relative z-10 max-w-[1320px] mx-auto px-4 sm:px-6 text-center">
              <Reveal className="max-w-3xl mx-auto space-y-6">
                <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/10 backdrop-blur-md border border-white/20 text-[#ECFDF5] text-xs font-bold uppercase tracking-[0.2em]">
                  <span>{isEn ? "START YOUR CAMPUS" : "آج ہی آغاز کریں"}</span>
                </div>

                <h2 className="landing-h2 font-extrabold text-white">
                  {isEn ? (
                    <>
                      Join the paperless education{" "}
                      <span className="text-[#10B981]">revolution in Pakistan.</span>
                    </>
                  ) : (
                    <>
                      پاکستان میں پیپر لیس تعلیمی{" "}
                      <span className="text-[#10B981]">انقلاب کا حصہ بنیں۔</span>
                    </>
                  )}
                </h2>

                <p className="text-base sm:text-[17px] text-emerald-50/85 max-w-xl mx-auto leading-relaxed">
                  {isEn
                    ? "Setup takes less than 2 minutes. Empower your teachers, delight parents, and streamline campus governance."
                    : "آن بورڈنگ میں صرف 2 منٹ لگتے ہیں۔ اساتذہ کو بااختیار بنائیں، والدین کو باخبر رکھیں اور اسکول کا نظام آسان بنائیں۔"}
                </p>

                <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-3">
                  <Link
                    href="/register"
                    className="w-full sm:w-auto px-8 py-3.5 min-h-[48px] rounded-full bg-gradient-to-r from-[#10B981] to-[#059669] hover:brightness-110 text-[#052E2B] hover:text-white font-extrabold text-sm sm:text-base shadow-lg transition-all flex items-center justify-center gap-2"
                  >
                    <span>
                      {isEn ? "Register Your Campus Free" : "مفت اسکول رجسٹر کریں"}
                    </span>
                    <ArrowRight className="w-4 h-4 rtl:rotate-180" />
                  </Link>

                  <Link
                    href="/login"
                    className="w-full sm:w-auto px-8 py-3.5 min-h-[48px] rounded-full bg-white/10 hover:bg-white/20 backdrop-blur-md text-white font-bold text-sm sm:text-base border border-white/25 transition-colors flex items-center justify-center"
                  >
                    <span>{isEn ? "Sign In to Portal" : "پورٹل لاگ ان"}</span>
                  </Link>
                </div>
              </Reveal>
            </div>
          </section>
        </main>

        <LandingFooter isEn={isEn} isSubpage />
      </div>
    </MotionConfig>
  );
}
