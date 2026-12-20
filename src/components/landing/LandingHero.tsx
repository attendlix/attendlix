"use client";

import React, { useState, useEffect, useRef } from "react";
import Link from "next/link";
import Image from "next/image";
import { motion, AnimatePresence, useInView, useReducedMotion } from "framer-motion";
import {
  Sparkles,
  ArrowRight,
  CheckCircle2,
  Building2,
  UserCheck,
  Users,
  MessageSquare,
  Check,
} from "lucide-react";
import Reveal, { LANDING_EASE } from "./Reveal";
import { DemoStudent, DemoStatus } from "./data";

interface LandingHeroProps {
  isEn: boolean;
  demoStudents: DemoStudent[];
  demoWhatsAppSent: { en: string; ur: string } | null;
  onToggleStudentStatus: (id: number, status: DemoStatus) => void;
}

const HERO_ROLES = ["principal", "teacher", "parent"] as const;
type HeroRole = (typeof HERO_ROLES)[number];

function useCountUp(target: number, active: boolean, decimals = 0, durationMs = 850) {
  const prefersReduced = useReducedMotion();
  const [val, setVal] = useState(target);
  const startedRef = useRef(false);

  useEffect(() => {
    if (!active || startedRef.current) return;
    startedRef.current = true;

    if (prefersReduced) {
      setVal(target);
      return;
    }

    let rafId = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const progress = Math.min(1, (now - start) / durationMs);
      const eased = 1 - Math.pow(1 - progress, 3);
      const current = target * eased;
      setVal(decimals > 0 ? Number(current.toFixed(decimals)) : Math.round(current));
      if (progress < 1) {
        rafId = requestAnimationFrame(tick);
      } else {
        setVal(target);
      }
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [active, target, decimals, durationMs, prefersReduced]);

  return val;
}

export default function LandingHero({
  isEn,
  demoStudents,
  demoWhatsAppSent,
  onToggleStudentStatus,
}: LandingHeroProps) {
  const prefersReduced = useReducedMotion();
  const [heroRole, setHeroRole] = useState<HeroRole>("principal");
  const [autoCyclePaused, setAutoCyclePaused] = useState(false);

  const cardRef = useRef<HTMLDivElement | null>(null);
  const statsInView = useInView(cardRef, { once: true });

  const rollCallRate = useCountUp(95.4, statsInView, 1, 800);
  const feeRecoveryPKR = useCountUp(142500, statsInView, 0, 850);
  const whatsappCount = useCountUp(720, statsInView, 0, 800);

  // Auto-cycle Principal / Teacher / Parent tabs every 4s unless paused
  useEffect(() => {
    if (autoCyclePaused || prefersReduced) return;
    const timer = window.setInterval(() => {
      setHeroRole((prev) => {
        const idx = HERO_ROLES.indexOf(prev);
        return HERO_ROLES[(idx + 1) % HERO_ROLES.length];
      });
    }, 4000);
    return () => window.clearInterval(timer);
  }, [autoCyclePaused, prefersReduced]);

  const handleSelectRole = (role: HeroRole) => {
    setHeroRole(role);
    setAutoCyclePaused(true);
  };

  const handleTeacherAction = (id: number, status: DemoStatus) => {
    setAutoCyclePaused(true);
    onToggleStudentStatus(id, status);
  };

  const demoPresentCount = demoStudents.filter((s) => s.status === "PRESENT").length;
  const demoAbsentCount = demoStudents.filter((s) => s.status === "ABSENT").length;
  const demoLeaveCount = demoStudents.filter((s) => s.status === "LEAVE").length;

  const miniBars = [0.68, 0.82, 0.74, 0.91, 0.88, 0.95];

  return (
    <section className="relative bg-[#052E2B] text-white pt-32 pb-28 sm:pt-36 lg:pt-44 lg:pb-36 overflow-hidden">
      {/* Full-Bleed Atmospheric School Photo Heavily Darkened & Tinted Deep Emerald */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        <Image
          src="/images/hero-school.jpg"
          alt="Attendlix School Atmosphere"
          fill
          priority
          sizes="100vw"
          className="object-cover object-center opacity-35 saturate-50 scale-105"
        />
        <div className="absolute inset-0 bg-gradient-to-br from-[#021C1A]/95 via-[#052E2B]/90 to-[#064E3B]/85" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_75%_60%_at_70%_25%,rgba(16,185,129,0.2),transparent_70%)]" />
      </div>

      {/* Main Split Content */}
      <div className="relative z-10 max-w-[1320px] mx-auto px-4 sm:px-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          {/* Left Column */}
          <Reveal immediate className="lg:col-span-6 space-y-6 text-start">
            {/* Glass Eyebrow Pill */}
            <div className="inline-flex flex-wrap items-center gap-2 px-4 py-2 rounded-full bg-white/10 backdrop-blur-md border border-white/20 text-[#ECFDF5] text-xs font-bold tracking-[0.14em] uppercase">
              <span className="w-2 h-2 rounded-full bg-[#10B981] flex-shrink-0" />
              <span>
                {isEn
                  ? "PAPERLESS • OFFLINE-READY • BILINGUAL EN / اردو"
                  : "پیپر لیس • آف لائن سسٹم • اردو اور انگلش"}
              </span>
              <Sparkles className="w-3.5 h-3.5 text-[#10B981] flex-shrink-0" />
            </div>

            {/* Huge H1 with bright mint highlight */}
            <h1 className="landing-h1 font-extrabold text-white">
              {isEn ? (
                <>
                  Run your entire school smoothly, even on{" "}
                  <span className="text-[#10B981]">2GB RAM phones.</span>
                </>
              ) : (
                <>
                  اپنا پورا اسکول جدید انداز میں چلائیں،{" "}
                  <span className="text-[#10B981]">2GB RAM فونز پر بھی۔</span>
                </>
              )}
            </h1>

            {/* 2-Line Subcopy */}
            <p className="text-base sm:text-[17px] text-emerald-50/85 leading-relaxed max-w-xl font-normal">
              {isEn
                ? "Attendlix unifies Principals, Teachers, and Parents inside one calm cloud ERP—with offline roll-call, WhatsApp alerts, and JazzCash verification."
                : "اٹینڈلکس پرنسپل، اساتذہ اور والدین کو ایک سادہ اور تیز کلاؤڈ سسٹم سے جوڑتا ہے—آف لائن حاضری، واٹس ایپ الرٹس اور جاز کیش تصدیق کے ساتھ۔"}
            </p>

            {/* Primary Gradient Pill CTA + Glass Outline Secondary CTA */}
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link
                href="/register"
                className="px-7 py-3.5 min-h-[48px] rounded-full bg-gradient-to-r from-[#10B981] to-[#059669] hover:brightness-110 text-[#052E2B] hover:text-white font-extrabold text-sm sm:text-base shadow-[0_14px_34px_-8px_rgba(16,185,129,0.55)] transition-all flex items-center justify-center gap-2 group"
              >
                <span>{isEn ? "Register School" : "اسکول رجسٹر کریں"}</span>
                <ArrowRight className="w-4 h-4 rtl:rotate-180 group-hover:translate-x-0.5 rtl:group-hover:-translate-x-0.5 transition-transform" />
              </Link>

              <Link
                href="/contact"
                className="px-7 py-3.5 min-h-[48px] rounded-full bg-white/10 hover:bg-white/20 backdrop-blur-md text-white font-bold text-sm sm:text-base border border-white/25 transition-colors flex items-center justify-center"
              >
                <span>{isEn ? "Contact Us" : "ہم سے رابطہ کریں"}</span>
              </Link>

              <Link
                href="/login"
                className="px-4 py-2 min-h-[44px] rounded-full text-sm font-semibold text-[#ECFDF5] hover:text-[#10B981] underline underline-offset-4 decoration-[#10B981]/60 transition-colors flex items-center"
              >
                <span>{isEn ? "Live Demo Login" : "لائیو ڈیمو لاگ ان"}</span>
              </Link>
            </div>

            {/* 3 Small Glass Check-Pills */}
            <div className="flex flex-wrap items-center gap-2.5 pt-1 text-xs sm:text-sm font-semibold text-emerald-50">
              {[
                isEn ? "Offline Attendance" : "آف لائن حاضری",
                isEn ? "WhatsApp Alerts" : "واٹس ایپ الرٹس",
                isEn ? "JazzCash & Fee Slips" : "جاز کیش اور فیس رسیدیں",
              ].map((chip) => (
                <span
                  key={chip}
                  className="inline-flex items-center gap-2 px-3.5 py-2 rounded-full bg-white/10 backdrop-blur-md border border-white/15"
                >
                  <CheckCircle2 className="w-4 h-4 text-[#10B981] flex-shrink-0" />
                  <span>{chip}</span>
                </span>
              ))}
            </div>
          </Reveal>

          {/* Right Column: Low-Density Frosted-Glass Dashboard Card */}
          <Reveal
            immediate
            delay={0.08}
            className="lg:col-span-6"
          >
            <div
              ref={cardRef}
              onMouseEnter={() => setAutoCyclePaused(true)}
              onMouseLeave={() => setAutoCyclePaused(false)}
              className="rounded-3xl bg-white/90 backdrop-blur-2xl border border-white/60 shadow-[0_32px_90px_-18px_rgba(2,24,22,0.72)] p-5 sm:p-7 text-[#052E2B] space-y-5"
            >
              {/* Pill Role Tabs with 4s Animated Progress Bar */}
              <div className="grid grid-cols-3 gap-1.5 p-1.5 rounded-full bg-[#ECFDF5] border border-emerald-200/70">
                {HERO_ROLES.map((role) => {
                  const isActive = heroRole === role;
                  return (
                    <button
                      key={role}
                      type="button"
                      onClick={() => handleSelectRole(role)}
                      className={`relative overflow-hidden py-2.5 px-2 min-h-[44px] rounded-full text-xs sm:text-sm font-bold transition-colors cursor-pointer flex items-center justify-center gap-1.5 ${
                        isActive ? "text-white" : "text-[#5B6B66] hover:text-[#052E2B]"
                      }`}
                    >
                      {isActive && (
                        <motion.span
                          layoutId="heroFrostedRolePill"
                          className="absolute inset-0 rounded-full bg-[#052E2B] shadow-xs"
                          transition={{ duration: 0.4, ease: LANDING_EASE }}
                        />
                      )}
                      <span className="relative z-10 flex items-center gap-1.5">
                        {role === "principal" && <Building2 className="w-4 h-4 text-[#10B981]" />}
                        {role === "teacher" && <UserCheck className="w-4 h-4 text-[#10B981]" />}
                        {role === "parent" && <Users className="w-4 h-4 text-[#10B981]" />}
                        <span>
                          {role === "principal"
                            ? isEn
                              ? "Principal"
                              : "پرنسپل"
                            : role === "teacher"
                            ? isEn
                              ? "Teacher"
                              : "استاد"
                            : isEn
                            ? "Parent"
                            : "والدین"}
                        </span>
                      </span>

                      {isActive && !autoCyclePaused && !prefersReduced && (
                        <motion.span
                          key={`bar-${role}`}
                          initial={{ scaleX: 0 }}
                          animate={{ scaleX: 1 }}
                          transition={{ duration: 4, ease: "linear" }}
                          style={{ originX: isEn ? 0 : 1 }}
                          className="absolute bottom-0 inset-x-3 h-[3px] rounded-full bg-[#10B981] z-20"
                        />
                      )}
                    </button>
                  );
                })}
              </div>

              {/* Dynamic Low-Density Content */}
              <AnimatePresence mode="wait">
                {heroRole === "principal" && (
                  <motion.div
                    key="principal-card"
                    initial={prefersReduced ? false : { opacity: 0, x: isEn ? 14 : -14 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={prefersReduced ? undefined : { opacity: 0, x: isEn ? -14 : 14 }}
                    transition={{ duration: 0.4, ease: LANDING_EASE }}
                    className="space-y-4 text-start"
                  >
                    {/* Sample Illustration Caption + 3 Mini Stat Tiles */}
                    <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#5B6B66]">
                      {isEn ? "Sample Campus Illustration" : "نمونہ اسکول ڈیش بورڈ"}
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div className="p-4 rounded-2xl bg-[#F6FAF8] border border-emerald-100 space-y-1">
                        <span className="text-xs font-bold uppercase tracking-wider text-[#5B6B66] block">
                          {isEn ? "Roll-Call" : "حاضری"}
                        </span>
                        <span className="text-xl font-extrabold text-[#052E2B] tabular-nums block">
                          {rollCallRate.toFixed(1)}%
                        </span>
                      </div>

                      <div className="p-4 rounded-2xl bg-[#F6FAF8] border border-emerald-100 space-y-1">
                        <span className="text-xs font-bold uppercase tracking-wider text-[#5B6B66] block">
                          {isEn ? "Fees" : "فیس"}
                        </span>
                        <span className="text-xl font-extrabold text-[#059669] tabular-nums block">
                          PKR {feeRecoveryPKR.toLocaleString()}
                        </span>
                      </div>

                      <div className="p-4 rounded-2xl bg-[#F6FAF8] border border-emerald-100 space-y-1">
                        <span className="text-xs font-bold uppercase tracking-wider text-[#5B6B66] block">
                          {isEn ? "WhatsApp" : "واٹس ایپ"}
                        </span>
                        <span className="text-xl font-extrabold text-[#052E2B] tabular-nums block">
                          {whatsappCount}
                        </span>
                      </div>
                    </div>

                    {/* Staggered Mini Bar Chart */}
                    <div className="p-4 rounded-2xl bg-[#F6FAF8] border border-emerald-100 space-y-2.5">
                      <div className="flex items-center justify-between text-xs font-bold text-[#5B6B66]">
                        <span>{isEn ? "Weekly Attendance Trend" : "ہفتہ وار حاضری"}</span>
                        <span className="text-[#059669]">95.4%</span>
                      </div>
                      <div className="h-14 flex items-end gap-2">
                        {miniBars.map((ratio, idx) => (
                          <div key={idx} className="flex-1 h-full flex items-end">
                            <motion.div
                              initial={prefersReduced ? false : { scaleY: 0 }}
                              animate={{ scaleY: ratio }}
                              transition={{
                                duration: 0.55,
                                delay: idx * 0.06,
                                ease: LANDING_EASE,
                              }}
                              style={{ originY: 1 }}
                              className={`w-full h-full rounded-lg ${
                                idx === miniBars.length - 1
                                  ? "bg-[#10B981]"
                                  : "bg-[#059669]/35"
                              }`}
                            />
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* 3 Clean Summary Rows */}
                    <div className="space-y-2">
                      {[
                        {
                          label: isEn ? "Teachers Checked In" : "اساتذہ حاضری",
                          val: isEn ? "18 / 20 On-Time" : "20 میں سے 18 حاضر",
                        },
                        {
                          label: isEn ? "Student Attendance" : "طلبہ کی حاضری",
                          val: isEn ? "648 Present • 32 Absent" : "648 حاضر • 32 غیر حاضر",
                        },
                        {
                          label: isEn ? "Campus Isolation" : "کیمپس سیکیورٹی",
                          val: isEn ? "Beacon Grammar • Live" : "بیکن گرامر • لائیو",
                        },
                      ].map((row) => (
                        <div
                          key={row.label}
                          className="px-4 py-3 rounded-2xl bg-white border border-emerald-100 flex items-center justify-between gap-3 text-xs sm:text-sm"
                        >
                          <span className="font-semibold text-[#5B6B66]">{row.label}</span>
                          <span className="font-bold text-[#052E2B] tabular-nums">{row.val}</span>
                        </div>
                      ))}
                    </div>
                  </motion.div>
                )}

                {heroRole === "teacher" && (
                  <motion.div
                    key="teacher-card"
                    initial={prefersReduced ? false : { opacity: 0, x: isEn ? 14 : -14 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={prefersReduced ? undefined : { opacity: 0, x: isEn ? -14 : 14 }}
                    transition={{ duration: 0.4, ease: LANDING_EASE }}
                    className="space-y-4 text-start"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-sm font-bold text-[#052E2B]">
                        {isEn
                          ? "Grade 8-A Roll-Call (Tap P / A / L)"
                          : "جماعت 8-A حاضری (کلک کریں)"}
                      </span>
                      <span className="px-3.5 py-1 rounded-full bg-[#ECFDF5] border border-emerald-200 text-xs font-extrabold text-[#059669] tabular-nums">
                        P:{demoPresentCount} • A:{demoAbsentCount} • L:{demoLeaveCount}
                      </span>
                    </div>

                    <div className="space-y-2.5">
                      {demoStudents.map((st) => (
                        <div
                          key={st.id}
                          className="p-3 rounded-2xl bg-[#F6FAF8] border border-emerald-100 flex items-center justify-between gap-3"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <span className="w-8 h-8 rounded-full bg-white border border-emerald-200 text-xs font-mono font-bold flex items-center justify-center text-[#052E2B] flex-shrink-0">
                              {st.roll}
                            </span>
                            <span className="font-bold text-[#052E2B] text-sm truncate">
                              {isEn ? st.name : st.nameUr}
                            </span>
                          </div>

                          <div className="flex items-center gap-1.5 flex-shrink-0">
                            <button
                              type="button"
                              onClick={() => handleTeacherAction(st.id, "PRESENT")}
                              className={`w-11 h-11 rounded-full text-xs font-extrabold transition-colors cursor-pointer ${
                                st.status === "PRESENT"
                                  ? "bg-[#059669] text-white"
                                  : "bg-white text-[#5B6B66] border border-emerald-200 hover:bg-[#ECFDF5]"
                              }`}
                            >
                              P
                            </button>
                            <button
                              type="button"
                              onClick={() => handleTeacherAction(st.id, "ABSENT")}
                              className={`w-11 h-11 rounded-full text-xs font-extrabold transition-colors cursor-pointer ${
                                st.status === "ABSENT"
                                  ? "bg-[#052E2B] text-white"
                                  : "bg-white text-[#5B6B66] border border-emerald-200 hover:bg-[#ECFDF5]"
                              }`}
                            >
                              A
                            </button>
                            <button
                              type="button"
                              onClick={() => handleTeacherAction(st.id, "LEAVE")}
                              className={`w-11 h-11 rounded-full text-xs font-extrabold transition-colors cursor-pointer ${
                                st.status === "LEAVE"
                                  ? "bg-[#10B981] text-[#052E2B]"
                                  : "bg-white text-[#5B6B66] border border-emerald-200 hover:bg-[#ECFDF5]"
                              }`}
                            >
                              L
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>

                    <AnimatePresence mode="wait">
                      {demoWhatsAppSent && (
                        <motion.div
                          key={demoWhatsAppSent.en}
                          initial={{ opacity: 0, y: 4 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -4 }}
                          transition={{ duration: 0.25 }}
                          className="p-3.5 rounded-2xl bg-[#ECFDF5] border border-emerald-200 text-xs sm:text-sm font-semibold text-[#059669] flex items-center gap-2.5"
                        >
                          <MessageSquare className="w-4 h-4 flex-shrink-0" />
                          <span>{isEn ? demoWhatsAppSent.en : demoWhatsAppSent.ur}</span>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </motion.div>
                )}

                {heroRole === "parent" && (
                  <motion.div
                    key="parent-card"
                    initial={prefersReduced ? false : { opacity: 0, x: isEn ? 14 : -14 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={prefersReduced ? undefined : { opacity: 0, x: isEn ? -14 : 14 }}
                    transition={{ duration: 0.4, ease: LANDING_EASE }}
                    className="space-y-3 text-start"
                  >
                    <div className="p-4 rounded-2xl bg-[#F6FAF8] border border-emerald-100 flex items-center justify-between gap-3">
                      <div>
                        <span className="text-xs font-bold uppercase text-[#5B6B66] block">
                          {isEn ? "Student Attendance" : "طالب علم کی حاضری"}
                        </span>
                        <span className="text-sm font-extrabold text-[#052E2B]">
                          {isEn ? "Hamza Naveed • Grade 8-A" : "حمزہ نوید • جماعت 8-A"}
                        </span>
                      </div>
                      <span className="px-3.5 py-1.5 rounded-full bg-[#ECFDF5] text-[#059669] border border-emerald-200 text-xs font-bold inline-flex items-center gap-1 flex-shrink-0">
                        <Check className="w-3.5 h-3.5" />
                        <span>{isEn ? "Present 07:55 AM" : "حاضر 07:55 AM"}</span>
                      </span>
                    </div>

                    <div className="p-4 rounded-2xl bg-[#F6FAF8] border border-emerald-100 flex items-center justify-between gap-3">
                      <span className="text-sm font-semibold text-[#5B6B66]">
                        {isEn ? "Fee Status" : "فیس کی صورتحال"}
                      </span>
                      <span className="text-sm font-extrabold text-[#059669] tabular-nums">
                        {isEn ? "PKR 4,500 • JazzCash Paid" : "PKR 4,500 • جاز کیش"}
                      </span>
                    </div>

                    <div className="p-4 rounded-2xl bg-[#F6FAF8] border border-emerald-100 flex items-center justify-between gap-3">
                      <span className="text-sm font-semibold text-[#5B6B66]">
                        {isEn ? "Homework Diary" : "آج کا ہوم ورک"}
                      </span>
                      <span className="text-sm font-extrabold text-[#052E2B]">
                        {isEn ? "Math Ex 4.2 • Due Today" : "ریاضی مشق 4.2 • آج"}
                      </span>
                    </div>

                    <div className="p-4 rounded-2xl bg-[#F6FAF8] border border-emerald-100 flex items-center justify-between gap-3">
                      <span className="text-sm font-semibold text-[#5B6B66]">
                        {isEn ? "Exam Standing" : "امتحانی نتیجہ"}
                      </span>
                      <span className="text-sm font-extrabold text-[#059669] tabular-nums">
                        92.4% (Grade A+)
                      </span>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </Reveal>
        </div>
      </div>

      {/* Soft Curved Bottom Transition into #F6FAF8 */}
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
  );
}
