"use client";

import React from "react";
import { WifiOff, MessageSquare, CreditCard, Globe, Check, CheckCheck, Clock } from "lucide-react";
import Reveal from "./Reveal";

interface LandingFeatureBandProps {
  isEn: boolean;
}

export default function LandingFeatureBand({ isEn }: LandingFeatureBandProps) {
  const handleSpotlightMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty("--x", `${e.clientX - rect.left}px`);
    e.currentTarget.style.setProperty("--y", `${e.clientY - rect.top}px`);
  };

  return (
    <section id="features" className="relative z-10 py-12 lg:py-16 bg-[#F6FAF8]">
      <div className="max-w-[1320px] mx-auto px-4 sm:px-6">
        {/* ONE Big Dark Emerald Rounded-[2rem] Container — Visual Contrast Beat */}
        <Reveal>
          <div className="rounded-[2rem] bg-gradient-to-br from-[#031F1D] via-[#052E2B] to-[#064E3B] border border-[#10B981]/20 shadow-[0_32px_90px_-20px_rgba(5,46,43,0.45)] p-7 sm:p-10 lg:p-14 text-white">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-7">
              {/* Pillar 1: Offline Attendance */}
              <div
                onMouseMove={handleSpotlightMove}
                className="bento-spotlight-card rounded-3xl bg-white/[0.04] border border-white/10 p-6 flex flex-col justify-between gap-5 text-start"
              >
                <div className="space-y-4">
                  <div className="w-12 h-12 rounded-2xl bg-[#ECFDF5]/10 border border-[#10B981]/30 flex items-center justify-center text-[#10B981]">
                    <WifiOff className="w-5 h-5" />
                  </div>
                  <h3 className="landing-heading text-xl font-extrabold text-white">
                    {isEn ? "Offline Roll-Call" : "آف لائن حاضری"}
                  </h3>
                  <p className="text-base text-emerald-50/80 leading-relaxed">
                    {isEn
                      ? "Mark attendance smoothly on 2GB RAM Android phones; local cache syncs automatically online."
                      : "2GB RAM فونز پر بغیر انٹرنیٹ حاضری لگائیں؛ نیٹ بحال ہوتے ہی خودکار سنک۔"}
                  </p>
                </div>

                {/* Sequential Checkmark Micro-Visual */}
                <div className="pt-2 flex items-center justify-between px-3.5 py-2.5 rounded-2xl bg-black/20 border border-white/10 text-xs font-semibold text-emerald-100">
                  <span>{isEn ? "Local Queue Ready" : "لوکل کیو محفوظ"}</span>
                  <div className="flex items-center gap-1">
                    <span className="bento-check-1 w-5 h-5 rounded-full bg-[#10B981] text-[#052E2B] flex items-center justify-center">
                      <Check className="w-3 h-3" />
                    </span>
                    <span className="bento-check-2 w-5 h-5 rounded-full bg-[#10B981] text-[#052E2B] flex items-center justify-center">
                      <Check className="w-3 h-3" />
                    </span>
                    <span className="bento-check-3 w-5 h-5 rounded-full bg-[#10B981] text-[#052E2B] flex items-center justify-center">
                      <Check className="w-3 h-3" />
                    </span>
                  </div>
                </div>
              </div>

              {/* Pillar 2: WhatsApp Engine */}
              <div
                onMouseMove={handleSpotlightMove}
                className="bento-spotlight-card rounded-3xl bg-white/[0.04] border border-white/10 p-6 flex flex-col justify-between gap-5 text-start"
              >
                <div className="space-y-4">
                  <div className="w-12 h-12 rounded-2xl bg-[#ECFDF5]/10 border border-[#10B981]/30 flex items-center justify-center text-[#10B981]">
                    <MessageSquare className="w-5 h-5" />
                  </div>
                  <h3 className="landing-heading text-xl font-extrabold text-white">
                    {isEn ? "WhatsApp Engine" : "واٹس ایپ سسٹم"}
                  </h3>
                  <p className="text-base text-emerald-50/80 leading-relaxed">
                    {isEn
                      ? "Absent notices, holiday alerts, and fee reminders reach parents directly—no app install."
                      : "غیر حاضری، تعطیلات اور فیس یاددہانیاں براہِ راست والدین کے واٹس ایپ پر جاتی ہیں۔"}
                  </p>
                </div>

                {/* Typing Dots -> Message Appear Micro-Visual */}
                <div className="p-3 rounded-2xl bg-black/20 border border-white/10 space-y-2">
                  <div className="flex items-center justify-between text-xs text-emerald-200">
                    <span className="inline-flex items-center gap-1">
                      <span className="w-1.5 h-1.5 rounded-full bg-[#10B981] bento-dot-1" />
                      <span className="w-1.5 h-1.5 rounded-full bg-[#10B981] bento-dot-2" />
                      <span className="w-1.5 h-1.5 rounded-full bg-[#10B981] bento-dot-3" />
                    </span>
                    <span className="inline-flex items-center gap-1 text-[#10B981] font-bold">
                      <CheckCheck className="w-3.5 h-3.5" />
                      <span>{isEn ? "Sent" : "ارسال"}</span>
                    </span>
                  </div>
                  <div className="bento-msg-pop text-xs font-medium text-white truncate">
                    {isEn ? "Bilal (#03) absent • 08:15 AM" : "بلال (#03) غیر حاضر • 08:15"}
                  </div>
                </div>
              </div>

              {/* Pillar 3: Smart Fees & JazzCash */}
              <div
                onMouseMove={handleSpotlightMove}
                className="bento-spotlight-card rounded-3xl bg-white/[0.04] border border-white/10 p-6 flex flex-col justify-between gap-5 text-start"
              >
                <div className="space-y-4">
                  <div className="w-12 h-12 rounded-2xl bg-[#ECFDF5]/10 border border-[#10B981]/30 flex items-center justify-center text-[#10B981]">
                    <CreditCard className="w-5 h-5" />
                  </div>
                  <h3 className="landing-heading text-xl font-extrabold text-white">
                    {isEn ? "JazzCash & Fee Slips" : "جاز کیش اور فیس تصدیق"}
                  </h3>
                  <p className="text-base text-emerald-50/80 leading-relaxed">
                    {isEn
                      ? "1-click sibling concessions (+/- PKR) with instant JazzCash & Easypaisa slip verification."
                      : "بہن بھائی رعایت (+/- PKR) اور جاز کیش / ایزی پیسہ سلپ کی فوری پرنسپل تصدیق۔"}
                  </p>
                </div>

                {/* Scaling Verified Stamp Micro-Visual */}
                <div className="px-3.5 py-2.5 rounded-2xl bg-black/20 border border-white/10 flex items-center justify-between gap-2 text-xs">
                  <span className="text-emerald-100 font-semibold">JazzCash • PKR 4,500</span>
                  <span className="bento-stamp-pop px-2.5 py-1 rounded-full bg-[#10B981] text-[#052E2B] font-extrabold whitespace-nowrap">
                    {isEn ? "Verified ✓" : "تصدیق ✓"}
                  </span>
                </div>
              </div>

              {/* Pillar 4: Bilingual Urdu + Clash-Free Timetable */}
              <div
                onMouseMove={handleSpotlightMove}
                className="bento-spotlight-card rounded-3xl bg-white/[0.04] border border-white/10 p-6 flex flex-col justify-between gap-5 text-start"
              >
                <div className="space-y-4">
                  <div className="w-12 h-12 rounded-2xl bg-[#ECFDF5]/10 border border-[#10B981]/30 flex items-center justify-center text-[#10B981]">
                    <Globe className="w-5 h-5" />
                  </div>
                  <h3 className="landing-heading text-xl font-extrabold text-white">
                    {isEn ? "Bilingual EN / اردو & Timetables" : "اردو / انگلش اور ٹائم ٹیبل"}
                  </h3>
                  <p className="text-base text-emerald-50/80 leading-relaxed">
                    {isEn
                      ? "Instant RTL Urdu mirroring across every portal plus clash-free period scheduling."
                      : "ہر پورٹل پر مکمل اردو RTL ترتیب اور اساتذہ کے وقت کے تصادم سے پاک شیڈول۔"}
                  </p>
                </div>

                {/* Clash-Resolved + EN/Urdu Indicator */}
                <div className="px-3.5 py-2.5 rounded-2xl bg-black/20 border border-white/10 flex items-center justify-between gap-2 text-xs font-bold">
                  <span className="inline-flex items-center gap-1.5 text-emerald-100">
                    <Clock className="w-3.5 h-3.5 text-[#10B981]" />
                    <span>{isEn ? "0 Clashes" : "0 تصادم"}</span>
                  </span>
                  <span className="text-[#10B981]">EN ↔ اردو</span>
                </div>
              </div>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
