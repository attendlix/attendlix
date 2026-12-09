"use client";

import React from "react";
import Link from "next/link";
import { ArrowRight, Check, ShieldCheck } from "lucide-react";
import Reveal from "./Reveal";
import { getPortalCards } from "./data";

interface LandingPortalsProps {
  isEn: boolean;
}

export default function LandingPortals({ isEn }: LandingPortalsProps) {
  const cards = getPortalCards(isEn);

  return (
    <section id="portals" className="relative z-10 py-24 lg:py-32 bg-[#F6FAF8]">
      <div className="max-w-[1320px] mx-auto px-4 sm:px-6 space-y-14">
        {/* Consistent Section Header */}
        <Reveal className="text-center max-w-3xl mx-auto space-y-4">
          <div className="text-xs font-bold uppercase tracking-[0.2em] text-[#059669]">
            {isEn ? "ROLE-BASED PORTALS" : "خصوصی پورٹلز"}
          </div>
          <h2 className="landing-h2 font-extrabold text-[#052E2B]">
            {isEn
              ? "Three dedicated portals, one unified campus."
              : "تین مخصوص پورٹلز، ایک مربوط کیمپس۔"}
          </h2>
          <p className="text-base sm:text-[17px] text-[#5B6B66] leading-relaxed">
            {isEn
              ? "Every Principal, Teacher, and Parent gets a calm workspace tailored to their daily routine."
              : "پرنسپل، استاد اور والدین ہر ایک کو ان کے روزمرہ کام کے مطابق سادہ اور صاف ورک اسپیس ملتا ہے۔"}
          </p>
        </Reveal>

        {/* Three Equal-Height Two-Tone Cards (Middle Teacher Card Highlighted) */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 lg:gap-7 items-stretch">
          {cards.map((card, idx) => {
            const Icon = card.icon;
            const isHighlighted = Boolean(card.highlighted);

            return (
              <Reveal key={card.id} delay={idx * 0.08} className="flex">
                <div
                  className={`w-full rounded-3xl bg-white overflow-hidden flex flex-col justify-between transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                    isHighlighted
                      ? "border-2 border-[#10B981] shadow-[0_28px_70px_-16px_rgba(5,150,105,0.28)] lg:scale-[1.03] relative z-10"
                      : "border border-emerald-100 shadow-[0_14px_40px_-14px_rgba(5,46,43,0.1)]"
                  }`}
                >
                  {/* Top Two-Tone Emerald Gradient Header Band */}
                  <div
                    className={`p-6 sm:p-7 flex items-center justify-between gap-3 ${
                      isHighlighted
                        ? "bg-gradient-to-r from-[#059669] to-[#10B981] text-white"
                        : "bg-gradient-to-r from-[#052E2B] to-[#064E3B] text-white"
                    }`}
                  >
                    <div className="w-11 h-11 rounded-2xl bg-white/15 backdrop-blur-md border border-white/25 flex items-center justify-center flex-shrink-0">
                      <Icon className="w-5 h-5 text-white" />
                    </div>

                    <span className="px-4 py-1.5 rounded-full bg-white text-[#052E2B] text-xs font-extrabold tracking-wide shadow-xs">
                      {card.rolePill}
                    </span>
                  </div>

                  {/* White Card Body */}
                  <div className="p-6 sm:p-8 flex-1 flex flex-col justify-between gap-6 text-start">
                    <div className="space-y-4">
                      <h3 className="landing-heading text-2xl font-extrabold text-[#052E2B]">
                        {card.headline}
                      </h3>
                      <p className="text-base text-[#5B6B66] leading-relaxed">
                        {card.summary}
                      </p>

                      <ul className="space-y-3 pt-2">
                        {card.checks.map((item) => (
                          <li
                            key={item}
                            className="flex items-center gap-3 text-sm font-semibold text-[#052E2B]"
                          >
                            <span className="w-6 h-6 rounded-full bg-[#ECFDF5] border border-emerald-200 text-[#059669] flex items-center justify-center flex-shrink-0">
                              <Check className="w-3.5 h-3.5" />
                            </span>
                            <span>{item}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="pt-2">
                      <Link
                        href={card.ctaHref}
                        className={`w-full min-h-[48px] px-6 py-3 rounded-full text-sm font-bold transition-all flex items-center justify-center gap-2 ${
                          isHighlighted
                            ? "bg-gradient-to-r from-[#059669] to-[#10B981] hover:brightness-105 text-white shadow-sm"
                            : "bg-[#ECFDF5] hover:bg-[#052E2B] text-[#052E2B] hover:text-white border border-emerald-200"
                        }`}
                      >
                        <span>{card.ctaLabel}</span>
                        <ArrowRight className="w-4 h-4 rtl:rotate-180" />
                      </Link>
                    </div>
                  </div>
                </div>
              </Reveal>
            );
          })}
        </div>

        {/* Preserved Multi-Tenant Super Admin Access Strip */}
        <Reveal delay={0.15} className="text-center">
          <Link
            href="/login"
            className="inline-flex flex-wrap items-center justify-center gap-2 px-5 py-2.5 min-h-[44px] rounded-full bg-white border border-emerald-100 text-xs sm:text-sm font-semibold text-[#5B6B66] hover:text-[#052E2B] hover:border-emerald-300 shadow-2xs transition-colors"
          >
            <ShieldCheck className="w-4 h-4 text-[#059669] flex-shrink-0" />
            <span>
              {isEn
                ? "Managing multiple campuses? Super Admin portal enforces strict school_id RLS isolation →"
                : "متعدد کیمپسز چلا رہے ہیں؟ سپر ایڈمن پورٹل مکمل school_id تحفظ کے ساتھ دستیاب ہے ←"}
            </span>
          </Link>
        </Reveal>
      </div>
    </section>
  );
}
