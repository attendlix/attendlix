"use client";

import React, { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  Plus,
  MessageCircle,
  Phone,
  Mail,
  MapPin,
  CheckCircle2,
  Send,
  ArrowRight,
  GraduationCap,
} from "lucide-react";
import { LanguageToggle } from "@/context/LanguageContext";
import Reveal from "./Reveal";
import { getFaqItems } from "./data";

interface ContactFormState {
  schoolName: string;
  city: string;
  phone: string;
  message: string;
}

interface LandingSectionsProps {
  isEn: boolean;
  contactForm: ContactFormState;
  contactSubmitted: boolean;
  onChangeContactForm: (next: ContactFormState) => void;
  onSubmitContact: (e: React.FormEvent) => void;
  onResetContact: () => void;
}

export default function LandingSections({
  isEn,
  contactForm,
  contactSubmitted,
  onChangeContactForm,
  onSubmitContact,
  onResetContact,
}: LandingSectionsProps) {
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);
  const faqItems = getFaqItems(isEn);

  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <>
      {/* ===================================================================== */}
      {/* WHITE TWO-COLUMN STICKY FAQ SECTION                                   */}
      {/* ===================================================================== */}
      <section id="faq" className="relative z-10 py-24 lg:py-32 bg-white">
        <div className="max-w-[1320px] mx-auto px-4 sm:px-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start">
            {/* Sticky Left Heading Column */}
            <div className="lg:col-span-5 lg:sticky lg:top-28 text-start">
              <Reveal className="space-y-6">
                <div className="text-xs font-bold uppercase tracking-[0.2em] text-[#059669]">
                  {isEn ? "FREQUENTLY ASKED QUESTIONS" : "اکثر پوچھے جانے والے سوالات"}
                </div>
                <h2 className="landing-h2 font-extrabold text-[#052E2B] py-1">
                  {isEn
                    ? "Common questions from school administrators."
                    : "اسکول مالکان اور پرنسپلز کے عام سوالات۔"}
                </h2>
                <p className="text-base sm:text-[17px] text-[#5B6B66] leading-relaxed">
                  {isEn
                    ? "Everything you need to know about setting up and running Attendlix."
                    : "اٹینڈلکس شروع کرنے اور چلانے کے بارے میں مکمل رہنمائی۔"}
                </p>

                <div className="pt-1">
                  <button
                    type="button"
                    onClick={() => scrollToSection("contact")}
                    className="inline-flex items-center gap-2 px-6 py-3 min-h-[44px] rounded-full bg-[#ECFDF5] hover:bg-[#052E2B] text-[#052E2B] hover:text-white border border-emerald-200 text-sm font-bold transition-colors cursor-pointer"
                  >
                    <span>{isEn ? "Still have questions? Contact us" : "مزید سوال ہے؟ رابطہ کریں"}</span>
                    <ArrowRight className="w-4 h-4 rtl:rotate-180" />
                  </button>
                </div>
              </Reveal>
            </div>

            {/* Right Accordion Column (Single-Open, + rotates to × inside filled emerald circle) */}
            <div className="lg:col-span-7 space-y-3.5">
              {faqItems.map((item, idx) => {
                const isOpen = openFaqIndex === idx;
                return (
                  <Reveal key={idx} delay={idx * 0.05}>
                    <div
                      className={`rounded-3xl border transition-colors duration-300 overflow-hidden ${
                        isOpen
                          ? "bg-white border-[#10B981] shadow-[0_18px_45px_-16px_rgba(5,150,105,0.18)]"
                          : "bg-[#EFF5F2] border-emerald-100 hover:border-emerald-200"
                      }`}
                    >
                      <button
                        type="button"
                        aria-expanded={isOpen}
                        onClick={() => setOpenFaqIndex(isOpen ? null : idx)}
                        className="w-full p-5 sm:p-6 min-h-[64px] flex items-center justify-between text-start gap-4 cursor-pointer"
                      >
                        <span className="font-bold text-[#052E2B] text-base sm:text-[17px] leading-snug">
                          {item.q}
                        </span>
                        <span
                          className={`w-9 h-9 rounded-full flex items-center justify-center flex-shrink-0 transition-colors duration-300 ${
                            isOpen
                              ? "bg-[#059669] text-white"
                              : "bg-white text-[#052E2B] border border-emerald-200"
                          }`}
                        >
                          <Plus
                            className={`w-4 h-4 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                              isOpen ? "rotate-45" : "rotate-0"
                            }`}
                          />
                        </span>
                      </button>

                      <div className="faq-accordion-content" data-open={isOpen ? "true" : "false"}>
                        <div className="faq-accordion-inner">
                          <div className="px-5 pb-6 sm:px-6 pt-3 text-base text-[#5B6B66] leading-relaxed border-t border-emerald-100 text-start">
                            {item.a}
                          </div>
                        </div>
                      </div>
                    </div>
                  </Reveal>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* ===================================================================== */}
      {/* CONTACT SECTION (Preserved Fields, Emerald Focus & Eyebrow Cards)     */}
      {/* ===================================================================== */}
      <section
        id="contact"
        className="relative z-10 py-24 lg:py-32 bg-[#F6FAF8] border-t border-emerald-100"
      >
        <div className="max-w-[1320px] mx-auto px-4 sm:px-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start">
            {/* Left Info Column */}
            <Reveal className="lg:col-span-5 space-y-6 text-start">
              <div className="text-xs font-bold uppercase tracking-[0.2em] text-[#059669]">
                {isEn ? "GET IN TOUCH" : "ہم سے رابطہ کریں"}
              </div>
              <h2 className="landing-h2 font-extrabold text-[#052E2B]">
                {isEn
                  ? "Have questions about onboarding your campus?"
                  : "اپنے اسکول کو رجسٹر کرنے میں رہنمائی چاہیے؟"}
              </h2>
              <p className="text-base sm:text-[17px] text-[#5B6B66] leading-relaxed">
                {isEn
                  ? "Our education specialists are available 6 days a week to configure your classes, subjects, periods, and staff accounts."
                  : "ہماری ٹیم اسکول کلاسز، مضامین، پیریڈز اور عملے کے اکاؤنٹس بنانے میں آپ کی مکمل رہنمائی کے لیے ہفتے کے 6 دن دستیاب ہے۔"}
              </p>

              <div className="space-y-3 pt-1">
                <div className="p-4 rounded-3xl bg-white border border-emerald-100 shadow-2xs flex items-center gap-4">
                  <div className="w-11 h-11 rounded-full bg-[#ECFDF5] border border-emerald-200 text-[#059669] flex items-center justify-center flex-shrink-0">
                    <Phone className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="text-xs font-bold uppercase tracking-[0.14em] text-[#059669]">
                      {isEn ? "WHATSAPP" : "واٹس ایپ"}
                    </div>
                    <div className="text-base font-bold text-[#052E2B] font-mono" dir="ltr">
                      +92 300 1234567
                    </div>
                  </div>
                </div>

                <div className="p-4 rounded-3xl bg-white border border-emerald-100 shadow-2xs flex items-center gap-4">
                  <div className="w-11 h-11 rounded-full bg-[#ECFDF5] border border-emerald-200 text-[#059669] flex items-center justify-center flex-shrink-0">
                    <Mail className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="text-xs font-bold uppercase tracking-[0.14em] text-[#059669]">
                      {isEn ? "EMAIL" : "ای میل"}
                    </div>
                    <div className="text-base font-bold text-[#052E2B] font-mono">
                      support@attendlix.com
                    </div>
                  </div>
                </div>

                <div className="p-4 rounded-3xl bg-white border border-emerald-100 shadow-2xs flex items-center gap-4">
                  <div className="w-11 h-11 rounded-full bg-[#ECFDF5] border border-emerald-200 text-[#059669] flex items-center justify-center flex-shrink-0">
                    <MapPin className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="text-xs font-bold uppercase tracking-[0.14em] text-[#059669]">
                      {isEn ? "OFFICE" : "مرکزی دفتر"}
                    </div>
                    <div className="text-base font-bold text-[#052E2B]">
                      {isEn ? "Lahore, Punjab, Pakistan" : "لاہور، پنجاب، پاکستان"}
                    </div>
                  </div>
                </div>
              </div>
            </Reveal>

            {/* Right Contact Form Card */}
            <Reveal delay={0.08} className="lg:col-span-7">
              <div className="rounded-3xl bg-white border border-emerald-100 p-6 sm:p-9 shadow-[0_20px_60px_-20px_rgba(5,46,43,0.1)]">
                {contactSubmitted ? (
                  <div className="p-6 text-center space-y-4">
                    <div className="w-12 h-12 rounded-full bg-[#ECFDF5] text-[#059669] mx-auto flex items-center justify-center">
                      <CheckCircle2 className="w-6 h-6" />
                    </div>
                    <h3 className="text-xl font-bold text-[#052E2B]">
                      {isEn ? "Thank you! Message forwarded." : "شکریہ! پیغام بھیج دیا گیا۔"}
                    </h3>
                    <p className="text-base text-[#5B6B66] max-w-md mx-auto leading-relaxed">
                      {isEn
                        ? "Your inquiry has been opened in WhatsApp. Our specialist will assist you shortly."
                        : "آپ کا پیغام واٹس ایپ میں کھل چکا ہے۔ ہمارا نمائندہ جلد رابطہ کرے گا۔"}
                    </p>
                    <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
                      <a
                        href={`https://wa.me/923001234567?text=${encodeURIComponent(
                          `Assalam-o-Alaikum Attendlix Team! Onboarding inquiry for ${contactForm.schoolName}${
                            contactForm.city ? ` in ${contactForm.city}` : ""
                          }. Contact: ${contactForm.phone}`
                        )}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center justify-center px-6 py-3 min-h-[44px] rounded-full bg-[#052E2B] hover:bg-[#059669] text-white text-sm font-bold transition-colors"
                      >
                        {isEn ? "Open WhatsApp Chat" : "واٹس ایپ چیٹ کھولیں"}
                      </a>
                      <button
                        type="button"
                        onClick={onResetContact}
                        className="inline-flex items-center justify-center px-4 py-2.5 min-h-[44px] text-sm font-bold text-[#059669] underline cursor-pointer"
                      >
                        {isEn ? "Send another message" : "ایک اور پیغام بھیجیں"}
                      </button>
                    </div>
                  </div>
                ) : (
                  <form onSubmit={onSubmitContact} className="space-y-4 text-start">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="space-y-1.5">
                        <label
                          htmlFor="landing-school-name"
                          className="text-sm font-semibold text-[#052E2B]"
                        >
                          {isEn ? "School / Campus Name *" : "اسکول کا نام *"}
                        </label>
                        <input
                          id="landing-school-name"
                          type="text"
                          required
                          value={contactForm.schoolName}
                          onChange={(e) =>
                            onChangeContactForm({ ...contactForm, schoolName: e.target.value })
                          }
                          placeholder={isEn ? "e.g. Al-Huda Academy" : "مثلاً الہدیٰ اکیڈمی"}
                          className="w-full px-4 py-3 min-h-[46px] rounded-2xl bg-[#F6FAF8] border border-emerald-100 text-[#052E2B] text-base focus:outline-none focus:bg-white focus:border-[#059669] focus:ring-4 focus:ring-[#10B981]/20 transition-all"
                        />
                      </div>

                      <div className="space-y-1.5">
                        <label
                          htmlFor="landing-city"
                          className="text-sm font-semibold text-[#052E2B]"
                        >
                          {isEn ? "City" : "شہر"}
                        </label>
                        <input
                          id="landing-city"
                          type="text"
                          value={contactForm.city}
                          onChange={(e) =>
                            onChangeContactForm({ ...contactForm, city: e.target.value })
                          }
                          placeholder={isEn ? "e.g. Lahore / Rawalpindi" : "مثلاً لاہور / راولپنڈی"}
                          className="w-full px-4 py-3 min-h-[46px] rounded-2xl bg-[#F6FAF8] border border-emerald-100 text-[#052E2B] text-base focus:outline-none focus:bg-white focus:border-[#059669] focus:ring-4 focus:ring-[#10B981]/20 transition-all"
                        />
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <label
                        htmlFor="landing-phone"
                        className="text-sm font-semibold text-[#052E2B]"
                      >
                        {isEn ? "WhatsApp / Phone Number *" : "موبائل یا واٹس ایپ نمبر *"}
                      </label>
                      <input
                        id="landing-phone"
                        type="tel"
                        required
                        value={contactForm.phone}
                        onChange={(e) =>
                          onChangeContactForm({ ...contactForm, phone: e.target.value })
                        }
                        placeholder="0300 1234567"
                        className="w-full px-4 py-3 min-h-[46px] rounded-2xl bg-[#F6FAF8] border border-emerald-100 text-[#052E2B] text-base focus:outline-none focus:bg-white focus:border-[#059669] focus:ring-4 focus:ring-[#10B981]/20 transition-all"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label
                        htmlFor="landing-message"
                        className="text-sm font-semibold text-[#052E2B]"
                      >
                        {isEn ? "Questions or Requirements" : "کوئی سوال یا خصوصی ضرورت"}
                      </label>
                      <textarea
                        id="landing-message"
                        rows={3}
                        value={contactForm.message}
                        onChange={(e) =>
                          onChangeContactForm({ ...contactForm, message: e.target.value })
                        }
                        placeholder={
                          isEn
                            ? "Tell us how many students you have or any special setup needs..."
                            : "طلباء کی تعداد یا کوئی خاص معلومات..."
                        }
                        className="w-full px-4 py-3 rounded-2xl bg-[#F6FAF8] border border-emerald-100 text-[#052E2B] text-base focus:outline-none focus:bg-white focus:border-[#059669] focus:ring-4 focus:ring-[#10B981]/20 transition-all resize-none"
                      />
                    </div>

                    <button
                      type="submit"
                      className="w-full py-3.5 min-h-[48px] rounded-full bg-gradient-to-r from-[#059669] to-[#10B981] hover:brightness-105 text-white font-bold text-sm sm:text-base shadow-sm transition-all flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <Send className="w-4 h-4" />
                      <span>{isEn ? "Inquire via WhatsApp" : "واٹس ایپ پر رابطہ کریں"}</span>
                    </button>
                  </form>
                )}
              </div>
            </Reveal>
          </div>
        </div>
      </section>

      {/* ===================================================================== */}
      {/* FINAL CTA BANNER (Hero Photo Symmetry + Deep Emerald Overlay)         */}
      {/* ===================================================================== */}
      <section className="relative z-10 py-24 lg:py-32 bg-[#052E2B] text-white overflow-hidden">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0">
          <Image
            src="/images/cta-school.jpg"
            alt="Attendlix Campus CTA Background"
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
              <span>{isEn ? "LAUNCH IN 2 MINUTES" : "2 منٹ میں آغاز کریں"}</span>
            </div>

            <h2 className="landing-h2 font-extrabold text-white">
              {isEn ? (
                <>
                  Ready to modernize your{" "}
                  <span className="text-[#10B981]">school campus?</span>
                </>
              ) : (
                <>
                  اپنے اسکول کو آج ہی{" "}
                  <span className="text-[#10B981]">ڈیجیٹل بنائیں</span>
                </>
              )}
            </h2>

            <p className="text-base sm:text-[17px] text-emerald-50/85 max-w-xl mx-auto leading-relaxed">
              {isEn
                ? "Join progressive schools replacing paper registers, confusing spreadsheets, and missed fee recoveries with Attendlix."
                : "پاکستان کے جدید اسکولوں کے ساتھ شامل ہوں اور کاغذی رجسٹروں کی جگہ تیز اور محفوظ ڈیجیٹل نظام اپنائیں۔"}
            </p>

            <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-3">
              <Link
                href="/register"
                className="w-full sm:w-auto px-8 py-3.5 min-h-[48px] rounded-full bg-gradient-to-r from-[#10B981] to-[#059669] hover:brightness-110 text-[#052E2B] hover:text-white font-extrabold text-sm sm:text-base shadow-lg transition-all flex items-center justify-center gap-2"
              >
                <span>{isEn ? "Register Your School" : "اسکول رجسٹر کریں"}</span>
                <ArrowRight className="w-4 h-4 rtl:rotate-180" />
              </Link>

              <Link
                href="/login"
                className="w-full sm:w-auto px-8 py-3.5 min-h-[48px] rounded-full bg-white/10 hover:bg-white/20 backdrop-blur-md text-white font-bold text-sm sm:text-base border border-white/25 transition-colors flex items-center justify-center"
              >
                <span>{isEn ? "Live Portal Login" : "پورٹل لاگ ان"}</span>
              </Link>
            </div>
          </Reveal>
        </div>
      </section>

      <LandingFooter isEn={isEn} />
    </>
  );
}

export function LandingFooter({
  isEn,
  isSubpage = false,
}: {
  isEn: boolean;
  isSubpage?: boolean;
}) {
  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <>
      {/* ===================================================================== */}
      {/* DEEP EMERALD-BLACK 3-COLUMN FOOTER (Existing Links Only)              */}
      {/* ===================================================================== */}
      <footer className="relative z-10 bg-[#052E2B] border-t border-white/10 text-emerald-100/75 pt-16 pb-28 md:pb-14 text-sm">
        <div className="max-w-[1320px] mx-auto px-4 sm:px-6 grid grid-cols-1 md:grid-cols-3 gap-10 text-start">
          {/* Column 1: Brand & Bilingual Toggle */}
          <div className="space-y-4">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-full bg-gradient-to-br from-[#10B981] to-[#059669] flex items-center justify-center text-[#052E2B]">
                <GraduationCap className="w-5 h-5" />
              </div>
              <span dir="ltr" className="font-extrabold text-white text-lg tracking-tight">
                Attendlix<span className="text-[#10B981]">.</span>
              </span>
            </div>
            <p className="text-sm text-emerald-100/75 leading-relaxed max-w-sm">
              {isEn
                ? "Offline-first school ERP for Pakistan: 1-tap attendance, WhatsApp parent alerts, JazzCash verification, and bilingual EN/اردو portals."
                : "پاکستان کے اسکولوں کے لیے آف لائن حاضری، واٹس ایپ اطلاعات، فیس تصدیق اور دو لسانی پورٹلز پر مبنی جدید نظام۔"}
            </p>
            <div className="pt-1">
              <LanguageToggle className="!bg-white/10 !border-white/20 !text-white hover:!bg-white/20 [&_svg]:!text-[#10B981]" />
            </div>
          </div>

          {/* Column 2: Navigation & Sections */}
          <div className="space-y-2.5">
            <div className="text-xs font-bold uppercase tracking-[0.18em] text-[#10B981]">
              {isEn ? "Navigation" : "نیویگیشن"}
            </div>
            <ul className="space-y-1">
              <li>
                <Link href="/" className="min-h-[44px] flex items-center hover:text-white transition-colors">
                  {isEn ? "Home" : "ہوم"}
                </Link>
              </li>
              <li>
                {isSubpage ? (
                  <Link href="/#portals" className="min-h-[44px] flex items-center hover:text-white transition-colors">
                    {isEn ? "Portals" : "پورٹلز"}
                  </Link>
                ) : (
                  <button
                    type="button"
                    onClick={() => scrollToSection("portals")}
                    className="min-h-[44px] flex items-center hover:text-white transition-colors cursor-pointer"
                  >
                    {isEn ? "Portals" : "پورٹلز"}
                  </button>
                )}
              </li>
              <li>
                {isSubpage ? (
                  <Link href="/#features" className="min-h-[44px] flex items-center hover:text-white transition-colors">
                    {isEn ? "Features" : "خصوصیات"}
                  </Link>
                ) : (
                  <button
                    type="button"
                    onClick={() => scrollToSection("features")}
                    className="min-h-[44px] flex items-center hover:text-white transition-colors cursor-pointer"
                  >
                    {isEn ? "Features" : "خصوصیات"}
                  </button>
                )}
              </li>
              <li>
                {isSubpage ? (
                  <Link href="/#faq" className="min-h-[44px] flex items-center hover:text-white transition-colors">
                    {isEn ? "FAQ" : "عام سوالات"}
                  </Link>
                ) : (
                  <button
                    type="button"
                    onClick={() => scrollToSection("faq")}
                    className="min-h-[44px] flex items-center hover:text-white transition-colors cursor-pointer"
                  >
                    {isEn ? "FAQ" : "عام سوالات"}
                  </button>
                )}
              </li>
            </ul>
          </div>

          {/* Column 3: Company & Portal Access */}
          <div className="space-y-2.5">
            <div className="text-xs font-bold uppercase tracking-[0.18em] text-[#10B981]">
              {isEn ? "Access & Support" : "رسائی اور سپورٹ"}
            </div>
            <ul className="space-y-1">
              <li>
                <Link href="/about" className="min-h-[44px] flex items-center hover:text-white transition-colors">
                  {isEn ? "About Us" : "ہمارے بارے میں"}
                </Link>
              </li>
              <li>
                <Link href="/contact" className="min-h-[44px] flex items-center hover:text-white transition-colors">
                  {isEn ? "Contact Us" : "رابطہ کریں"}
                </Link>
              </li>
              <li>
                <Link href="/login" className="min-h-[44px] flex items-center hover:text-white transition-colors">
                  {isEn ? "Live Demo / Sign In" : "لائیو ڈیمو / لاگ ان"}
                </Link>
              </li>
              <li>
                <Link
                  href="/register"
                  className="min-h-[44px] flex items-center font-bold text-[#10B981] hover:text-white transition-colors"
                >
                  {isEn ? "Register Your School →" : "اپنا اسکول رجسٹر کریں ←"}
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="max-w-[1320px] mx-auto px-4 sm:px-6 mt-12 pt-6 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-emerald-100/65">
          <span>
            <span dir="ltr" className="inline-block">
              © {new Date().getFullYear()} Attendlix.
            </span>{" "}
            {isEn ? "All rights reserved." : "جملہ حقوق محفوظ ہیں۔"}
          </span>
          <span>Lahore, Punjab, Pakistan</span>
        </div>
      </footer>

      {/* ===================================================================== */}
      {/* MOBILE STICKY BOTTOM CTA BAR (WhatsApp + Live Demo, >=44px targets)    */}
      {/* ===================================================================== */}
      <div className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 backdrop-blur-xl border-t border-emerald-100 px-3 py-2.5 shadow-[0_-8px_30px_rgba(5,46,43,0.1)]">
        <div className="grid grid-cols-2 gap-2.5 max-w-md mx-auto">
          <a
            href="https://wa.me/923001234567"
            target="_blank"
            rel="noopener noreferrer"
            className="min-h-[44px] px-3 py-2 rounded-full bg-[#ECFDF5] border border-emerald-200 text-[#059669] font-bold text-xs flex items-center justify-center gap-1.5"
          >
            <MessageCircle className="w-4 h-4 flex-shrink-0" />
            <span>{isEn ? "WhatsApp" : "واٹس ایپ"}</span>
          </a>
          <Link
            href="/login"
            className="min-h-[44px] px-3 py-2 rounded-full bg-gradient-to-r from-[#059669] to-[#10B981] text-white font-bold text-xs flex items-center justify-center gap-1.5"
          >
            <span>{isEn ? "Live Demo" : "لائیو ڈیمو"}</span>
            <ArrowRight className="w-3.5 h-3.5 rtl:rotate-180 flex-shrink-0" />
          </Link>
        </div>
      </div>
    </>
  );
}
