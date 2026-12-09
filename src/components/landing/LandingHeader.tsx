"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { GraduationCap, ArrowRight, Menu, X } from "lucide-react";
import { useLanguage, LanguageToggle } from "@/context/LanguageContext";
import { LANDING_EASE } from "./Reveal";

type SectionId = "stats" | "portals" | "features" | "faq" | "contact";

export default function LandingHeader() {
  const pathname = usePathname();
  const isAboutPage = pathname === "/about";
  const { lang } = useLanguage();
  const isEn = lang === "en";
  const [scrolled, setScrolled] = useState(false);
  const [activeSection, setActiveSection] = useState<SectionId | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 24);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (isAboutPage) {
      setActiveSection(null);
      return;
    }
    const sectionIds: SectionId[] = ["stats", "portals", "features", "faq", "contact"];
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
        if (visible.length > 0) {
          setActiveSection(visible[0].target.id as SectionId);
        }
      },
      {
        rootMargin: "-28% 0px -48% 0px",
        threshold: [0.1, 0.25, 0.5],
      }
    );

    sectionIds.forEach((id) => {
      const el = document.getElementById(id);
      if (el) observer.observe(el);
    });

    return () => observer.disconnect();
  }, [isAboutPage]);

  const scrollToSection = (id: SectionId) => {
    setMobileMenuOpen(false);
    setActiveSection(id);
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: "smooth" });
    }
  };

  const sectionLinks: { id: SectionId; label: string }[] = [
    { id: "portals", label: isEn ? "Portals" : "پورٹلز" },
    { id: "features", label: isEn ? "Features" : "خصوصیات" },
    { id: "faq", label: isEn ? "FAQ" : "سوالات" },
    { id: "contact", label: isEn ? "Contact" : "رابطہ" },
  ];

  return (
    <header
      className={`fixed top-0 inset-x-0 z-50 transition-[background-color,border-color,box-shadow,backdrop-filter] duration-500 border-b ${
        scrolled
          ? "bg-[#052E2B]/95 backdrop-blur-xl border-[#10B981]/25 shadow-[0_12px_40px_-10px_rgba(5,46,43,0.45)]"
          : "bg-transparent border-transparent"
      }`}
    >
      <div className="max-w-[1320px] mx-auto px-4 sm:px-6 h-20 flex items-center justify-between gap-4">
        {/* Brand Logo */}
        <Link
          href="/"
          className="flex items-center gap-2.5 group flex-shrink-0 min-h-[44px]"
        >
          <div className="w-9 h-9 rounded-full bg-gradient-to-br from-[#10B981] to-[#059669] flex items-center justify-center text-[#052E2B] shadow-sm transition-transform duration-300 group-hover:scale-105">
            <GraduationCap className="w-5 h-5" />
          </div>
          <span
            dir="ltr"
            className="text-lg font-extrabold tracking-tight text-white"
          >
            Attendlix<span className="text-[#10B981]">.</span>
          </span>
        </Link>

        {/* Desktop Pill Scrollspy Nav */}
        <nav
          aria-label={isEn ? "Primary navigation" : "بنیادی نیویگیشن"}
          className="hidden lg:flex items-center gap-1 p-1.5 rounded-full bg-white/[0.08] backdrop-blur-md border border-white/15"
        >
          {sectionLinks.map((item) => {
            const active = !isAboutPage && activeSection === item.id;
            if (isAboutPage) {
              return (
                <Link
                  key={item.id}
                  href={`/#${item.id}`}
                  className="relative px-4 py-2 min-h-[44px] rounded-full text-sm font-semibold text-emerald-50/85 hover:text-white transition-colors flex items-center"
                >
                  {item.label}
                </Link>
              );
            }
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => scrollToSection(item.id)}
                className={`relative px-4 py-2 min-h-[44px] rounded-full text-sm font-semibold transition-colors cursor-pointer flex items-center ${
                  active ? "text-[#052E2B]" : "text-emerald-50/85 hover:text-white"
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="emeraldHeaderActivePill"
                    className="absolute inset-0 rounded-full bg-[#ECFDF5] shadow-xs"
                    transition={{ duration: 0.4, ease: LANDING_EASE }}
                  />
                )}
                <span className="relative z-10">{item.label}</span>
              </button>
            );
          })}

          <Link
            href="/about"
            className={`relative px-4 py-2 min-h-[44px] rounded-full text-sm font-semibold transition-colors flex items-center ${
              isAboutPage ? "text-[#052E2B]" : "text-emerald-50/85 hover:text-white"
            }`}
          >
            {isAboutPage && (
              <motion.span
                layoutId="emeraldHeaderActivePill"
                className="absolute inset-0 rounded-full bg-[#ECFDF5] shadow-xs"
                transition={{ duration: 0.4, ease: LANDING_EASE }}
              />
            )}
            <span className="relative z-10">{isEn ? "About Us" : "ہمارے بارے میں"}</span>
          </Link>
        </nav>

        {/* Desktop Actions */}
        <div className="hidden lg:flex items-center gap-2.5">
          <LanguageToggle className="!bg-white/10 !border-white/25 !text-white hover:!bg-white/20 hover:!border-white/40 [&_svg]:!text-[#10B981]" />

          <Link
            href="/login"
            className="px-5 py-2 min-h-[44px] rounded-full text-sm font-semibold text-white border border-white/25 hover:bg-white/10 transition-colors flex items-center justify-center"
          >
            {isEn ? "Sign In" : "لاگ ان"}
          </Link>

          <Link
            href="/register"
            className="px-6 py-2 min-h-[44px] rounded-full text-sm font-bold bg-gradient-to-r from-[#10B981] to-[#059669] hover:brightness-110 text-[#052E2B] hover:text-white shadow-sm transition-all flex items-center justify-center gap-1.5"
          >
            <span>{isEn ? "Register School" : "اسکول رجسٹر کریں"}</span>
            <ArrowRight className="w-4 h-4 rtl:rotate-180" />
          </Link>
        </div>

        {/* Mobile Controls */}
        <div className="flex lg:hidden items-center gap-2">
          <LanguageToggle className="!bg-white/10 !border-white/25 !text-white hover:!bg-white/20 [&_svg]:!text-[#10B981]" />

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="min-h-[44px] min-w-[44px] rounded-full bg-white/10 border border-white/20 text-white flex items-center justify-center transition-colors cursor-pointer"
            aria-label={isEn ? "Toggle navigation menu" : "نیویگیشن مینو"}
            aria-expanded={mobileMenuOpen}
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.35, ease: LANDING_EASE }}
            className="lg:hidden mx-4 mb-4 rounded-3xl bg-[#052E2B]/95 backdrop-blur-2xl border border-[#10B981]/25 shadow-2xl p-4 space-y-3"
          >
            <nav className="flex flex-col gap-1">
              {sectionLinks.map((item) => {
                const active = !isAboutPage && activeSection === item.id;
                if (isAboutPage) {
                  return (
                    <Link
                      key={item.id}
                      href={`/#${item.id}`}
                      onClick={() => setMobileMenuOpen(false)}
                      className="w-full px-4 py-2.5 min-h-[44px] rounded-full text-sm font-semibold text-emerald-50 hover:bg-white/10 flex items-center"
                    >
                      {item.label}
                    </Link>
                  );
                }
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => scrollToSection(item.id)}
                    className={`w-full px-4 py-2.5 min-h-[44px] rounded-full text-sm font-semibold flex items-center justify-between transition-colors cursor-pointer text-start ${
                      active
                        ? "bg-[#ECFDF5] text-[#052E2B] font-bold"
                        : "text-emerald-50 hover:bg-white/10"
                    }`}
                  >
                    <span>{item.label}</span>
                    {active && <span className="w-2 h-2 rounded-full bg-[#059669]" />}
                  </button>
                );
              })}

              <Link
                href="/about"
                onClick={() => setMobileMenuOpen(false)}
                className={`w-full px-4 py-2.5 min-h-[44px] rounded-full text-sm font-semibold flex items-center justify-between transition-colors ${
                  isAboutPage
                    ? "bg-[#ECFDF5] text-[#052E2B] font-bold"
                    : "text-emerald-50 hover:bg-white/10"
                }`}
              >
                <span>{isEn ? "About Us" : "ہمارے بارے میں"}</span>
                {isAboutPage && <span className="w-2 h-2 rounded-full bg-[#059669]" />}
              </Link>
            </nav>

            <div className="pt-2 border-t border-white/15 flex flex-col gap-2">
              <Link
                href="/login"
                onClick={() => setMobileMenuOpen(false)}
                className="w-full min-h-[44px] px-4 py-2.5 rounded-full text-sm font-semibold text-white border border-white/25 hover:bg-white/10 flex items-center justify-center"
              >
                {isEn ? "Live Demo Login" : "لائیو ڈیمو لاگ ان"}
              </Link>
              <Link
                href="/register"
                onClick={() => setMobileMenuOpen(false)}
                className="w-full min-h-[44px] px-4 py-2.5 rounded-full text-sm font-bold bg-gradient-to-r from-[#10B981] to-[#059669] text-[#052E2B] flex items-center justify-center gap-2"
              >
                <span>{isEn ? "Register School" : "اسکول رجسٹر کریں"}</span>
                <ArrowRight className="w-4 h-4 rtl:rotate-180" />
              </Link>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
