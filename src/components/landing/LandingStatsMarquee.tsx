"use client";

import React from "react";
import { CheckCircle2 } from "lucide-react";
import Reveal from "./Reveal";
import { getLandingStats, getCapabilityMarqueeItems } from "./data";

interface LandingStatsMarqueeProps {
  isEn: boolean;
}

export default function LandingStatsMarquee({ isEn }: LandingStatsMarqueeProps) {
  const stats = getLandingStats(isEn);
  const marqueeItems = getCapabilityMarqueeItems(isEn);

  return (
    <section id="stats" className="relative z-10 py-24 lg:py-32 bg-[#F6FAF8]">
      <div className="max-w-[1320px] mx-auto px-4 sm:px-6 space-y-16">
        {/* Consistent Section Header */}
        <Reveal className="text-center max-w-3xl mx-auto space-y-4">
          <div className="text-xs font-bold uppercase tracking-[0.2em] text-[#059669]">
            {isEn ? "SAMPLE CAMPUS ILLUSTRATION • MULTI-CAMPUS METRICS" : "نمونہ کیمپس اعدادوشمار"}
          </div>
          <h2 className="landing-h2 font-extrabold text-[#052E2B]">
            {isEn
              ? "Built to run every school day without friction."
              : "ہر روز اسکول کے کاموں کو آسان بنانے کے لیے تیار۔"}
          </h2>
          <p className="text-base sm:text-[17px] text-[#5B6B66] leading-relaxed">
            {isEn
              ? "Engineered for reliability during load-shedding, morning gate rushes, and monthly fee collection."
              : "لوڈ شیڈنگ، صبح حاضری کے رش اور ماہانہ فیس وصولی میں مکمل اعتماد کے ساتھ کام کرتا ہے۔"}
          </p>
        </Reveal>

        {/* 4 White Stat Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {stats.map((item, idx) => {
            const Icon = item.icon;
            return (
              <Reveal key={item.label} delay={idx * 0.07}>
                <div className="h-full rounded-3xl bg-white border border-emerald-100 p-7 shadow-[0_12px_36px_-14px_rgba(5,46,43,0.08)] flex flex-col justify-between gap-6 text-start">
                  <div className="flex items-start justify-between gap-3">
                    <span className="text-xs font-bold uppercase tracking-[0.12em] text-[#5B6B66]">
                      {item.label}
                    </span>
                    <span className="w-9 h-9 rounded-full bg-[#ECFDF5] border border-emerald-200/80 text-[#059669] flex items-center justify-center flex-shrink-0">
                      <Icon className="w-4 h-4" />
                    </span>
                  </div>

                  <div className="space-y-1.5">
                    <div className="text-3xl sm:text-4xl font-extrabold text-[#059669] tracking-tight tabular-nums">
                      {item.value}
                    </div>
                    <div className="text-xs sm:text-sm font-medium text-[#5B6B66]">
                      {item.sublabel}
                    </div>
                  </div>
                </div>
              </Reveal>
            );
          })}
        </div>

        {/* Capability Marquee Strip with Faded Edge Masks (Pause on Hover) */}
        <Reveal delay={0.1}>
          <div
            dir="ltr"
            className="landing-marquee-wrap landing-marquee-mask overflow-hidden py-3 border-y border-emerald-200/60"
          >
            <div className="landing-marquee-track items-center gap-4">
              {[...marqueeItems, ...marqueeItems].map((cap, idx) => (
                <div
                  key={`${cap}-${idx}`}
                  className="inline-flex items-center gap-2.5 px-5 py-2.5 rounded-full bg-white border border-emerald-100 shadow-2xs text-xs sm:text-sm font-bold text-[#052E2B] whitespace-nowrap"
                >
                  <CheckCircle2 className="w-4 h-4 text-[#10B981] flex-shrink-0" />
                  <span>{cap}</span>
                </div>
              ))}
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
