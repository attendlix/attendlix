"use client";

import React, { useState } from "react";
import { MotionConfig } from "framer-motion";
import { useLanguage } from "@/context/LanguageContext";
import LandingHeader from "@/components/landing/LandingHeader";
import LandingHero from "@/components/landing/LandingHero";
import LandingStatsMarquee from "@/components/landing/LandingStatsMarquee";
import LandingPortals from "@/components/landing/LandingPortals";
import LandingFeatureBand from "@/components/landing/LandingFeatureBand";
import LandingSections from "@/components/landing/LandingSections";
import { INITIAL_DEMO_STUDENTS, DemoStudent, DemoStatus } from "@/components/landing/data";

export default function LandingPage() {
  const { lang } = useLanguage();
  const isEn = lang === "en";

  // Interactive Demo Student Attendance Simulator in Hero Teacher Card
  const [demoStudents, setDemoStudents] = useState<DemoStudent[]>(INITIAL_DEMO_STUDENTS);
  const [demoWhatsAppSent, setDemoWhatsAppSent] = useState<{ en: string; ur: string } | null>({
    en: "WhatsApp absent alert ready for Bilal Zubair",
    ur: "بلال زبیر کے والدین کو واٹس ایپ الرٹ تیار",
  });

  // Contact Form State (preserves exact existing WhatsApp submission behavior)
  const [contactForm, setContactForm] = useState({
    schoolName: "",
    city: "",
    phone: "",
    message: "",
  });
  const [contactSubmitted, setContactSubmitted] = useState(false);

  const toggleStudentStatus = (id: number, newStatus: DemoStatus) => {
    setDemoStudents((prev) =>
      prev.map((s) => (s.id === id ? { ...s, status: newStatus } : s))
    );
    const st = demoStudents.find((s) => s.id === id);
    if (newStatus === "ABSENT") {
      setDemoWhatsAppSent({
        en: `Auto-triggered WhatsApp absent alert for ${st?.name || "Student"}`,
        ur: `${st?.nameUr || "طالب علم"} کے لیے خودکار واٹس ایپ الرٹ جاری`,
      });
    } else {
      const statusUr = newStatus === "PRESENT" ? "حاضر" : "رخصت";
      setDemoWhatsAppSent({
        en: `Updated ${st?.name || "Student"} to ${newStatus} (Offline Queue)`,
        ur: `${st?.nameUr || "طالب علم"} کا اسٹیٹس ${statusUr} محفوظ ہو گیا`,
      });
    }
  };

  const handleContactSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!contactForm.schoolName || !contactForm.phone) return;
    setContactSubmitted(true);
    const text = encodeURIComponent(
      `Assalam-o-Alaikum Attendlix Team! I would like to inquire about onboarding for ${contactForm.schoolName}${
        contactForm.city ? ` in ${contactForm.city}` : ""
      }.\nContact: ${contactForm.phone}\n${contactForm.message ? `Notes: ${contactForm.message}` : ""}`
    );
    window.open(`https://wa.me/923001234567?text=${text}`, "_blank");
  };

  return (
    <MotionConfig reducedMotion="user">
      <div className="landing-root min-h-screen bg-[#F6FAF8] text-[#052E2B] selection:bg-[#ECFDF5] selection:text-[#052E2B] relative overflow-x-clip">
        <LandingHeader />

        <main>
          <LandingHero
            isEn={isEn}
            demoStudents={demoStudents}
            demoWhatsAppSent={demoWhatsAppSent}
            onToggleStudentStatus={toggleStudentStatus}
          />

          <LandingStatsMarquee isEn={isEn} />

          <LandingPortals isEn={isEn} />

          <LandingFeatureBand isEn={isEn} />

          <LandingSections
            isEn={isEn}
            contactForm={contactForm}
            contactSubmitted={contactSubmitted}
            onChangeContactForm={setContactForm}
            onSubmitContact={handleContactSubmit}
            onResetContact={() => setContactSubmitted(false)}
          />
        </main>
      </div>
    </MotionConfig>
  );
}
