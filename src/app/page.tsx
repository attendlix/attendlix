"use client";

import React, { useState } from "react";
import Link from "next/link";
import { MotionConfig, motion, AnimatePresence } from "framer-motion";
import {
  GraduationCap,
  Sparkles,
  ArrowRight,
  ChevronDown,
  CheckCircle2,
  MessageSquare,
  WifiOff,
  CreditCard,
  ShieldCheck,
  Users,
  Clock,
  Send,
  Building2,
  CalendarCheck,
  Award,
  Zap,
  Check,
  CheckCheck,
  Globe,
  UserCheck,
  Phone,
  Mail,
  MapPin,
  MessageCircle,
  RefreshCw,
} from "lucide-react";
import FloatingNavbar from "@/components/FloatingNavbar";
import { useLanguage, LanguageToggle } from "@/context/LanguageContext";

const EASE_OUT_EXPO: [number, number, number, number] = [0.22, 1, 0.36, 1];
const SPRING_SNAPPY = { type: "spring" as const, stiffness: 440, damping: 32 };
const SPRING_CARD_HOVER = { type: "spring" as const, stiffness: 360, damping: 24 };

const heroContainerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.08,
      delayChildren: 0.04,
    },
  },
};

const heroItemVariants = {
  hidden: { opacity: 0, y: 24 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.55, ease: EASE_OUT_EXPO },
  },
};

const bentoContainerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.09,
      delayChildren: 0.06,
    },
  },
};

const bentoCardVariants = {
  hidden: { opacity: 0, y: 28, scale: 0.97 },
  visible: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: { duration: 0.5, ease: EASE_OUT_EXPO },
  },
};

const faqListVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.06,
    },
  },
};

const faqItemVariants = {
  hidden: { opacity: 0, y: 16 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.4, ease: EASE_OUT_EXPO },
  },
};

export default function LandingPage() {
  const { lang } = useLanguage();
  const isEn = lang === "en";

  // Role tab state for Hero Live Preview Card
  const [heroRole, setHeroRole] = useState<"principal" | "teacher" | "parent">("principal");

  // Interactive Demo Student Attendance Simulator in Hero Teacher Card
  const [demoStudents, setDemoStudents] = useState([
    { id: 1, name: "Hamza Naveed", nameUr: "حمزہ نوید", roll: "01", status: "PRESENT" as "PRESENT" | "ABSENT" | "LEAVE" },
    { id: 2, name: "Ayesha Noor", nameUr: "عائشہ نور", roll: "02", status: "PRESENT" as "PRESENT" | "ABSENT" | "LEAVE" },
    { id: 3, name: "Bilal Zubair", nameUr: "بلال زبیر", roll: "03", status: "ABSENT" as "PRESENT" | "ABSENT" | "LEAVE" },
  ]);
  const [demoWhatsAppSent, setDemoWhatsAppSent] = useState<{ en: string; ur: string } | null>({
    en: "WhatsApp absent alert ready for Bilal Zubair",
    ur: "بلال زبیر کے والدین کو واٹس ایپ الرٹ تیار",
  });

  // Interactive Role Selector State for 4-Portals Section
  const [selectedRole, setSelectedRole] = useState<"principal" | "teacher" | "parent" | "superadmin">("principal");

  // Expandable FAQ State
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);

  // Contact Form State
  const [contactForm, setContactForm] = useState({
    schoolName: "",
    city: "",
    phone: "",
    message: "",
  });
  const [contactSubmitted, setContactSubmitted] = useState(false);

  const toggleStudentStatus = (id: number, newStatus: "PRESENT" | "ABSENT" | "LEAVE") => {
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
      `Assalam-o-Alaikum Attendlix Team! I would like to inquire about onboarding for ${contactForm.schoolName}${contactForm.city ? ` in ${contactForm.city}` : ""}.\nContact: ${contactForm.phone}\n${contactForm.message ? `Notes: ${contactForm.message}` : ""}`
    );
    window.open(`https://wa.me/923001234567?text=${text}`, "_blank");
  };

  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: "smooth" });
  };

  const demoPresentCount = demoStudents.filter((s) => s.status === "PRESENT").length;
  const demoAbsentCount = demoStudents.filter((s) => s.status === "ABSENT").length;
  const demoLeaveCount = demoStudents.filter((s) => s.status === "LEAVE").length;

  const faqItems = [
    {
      q: isEn
        ? "Does Attendlix work without fast internet or during electricity load-shedding?"
        : "کیا اٹینڈلکس انٹرنیٹ کے بغیر یا لوڈ شیڈنگ کے دوران کام کرتا ہے؟",
      a: isEn
        ? "Yes, absolutely. Attendlix is built with an offline-first architecture. Teachers can record attendance and marks without any internet connection on budget 2GB RAM Android devices. All records stay safely queued locally and auto-sync to the cloud once connectivity resumes."
        : "جی بالکل۔ اٹینڈلکس مکمل طور پر آف لائن موڈ پر کام کرتا ہے۔ اساتذہ بغیر انٹرنیٹ کے 2GB RAM والے اینڈرائیڈ فونز پر بھی حاضری اور نمبرات درج کر سکتے ہیں۔ جیسے ہی انٹرنیٹ بحال ہوتا ہے، تمام ڈیٹا خودکار طور پر کلاؤڈ سے سنک ہو جاتا ہے۔",
    },
    {
      q: isEn
        ? "Do parents need to download or install a mobile application from Play Store?"
        : "کیا والدین کو پلے اسٹور سے کوئی ایپ ڈاؤن لوڈ کرنی ہوگی؟",
      a: isEn
        ? "No app installation is required for parents. Attendlix dispatches absent alerts, daily homework diaries, and fee notices straight to their existing WhatsApp numbers, and parents can also open the responsive mobile portal in any browser."
        : "والدین کو کسی قسم کی ایپ انسٹال کرنے کی ضرورت نہیں۔ اٹینڈلکس غیر حاضری کی اطلاع، ہوم ورک اور فیس کی تفصیلات براہِ راست والدین کے واٹس ایپ پر ارسال کرتا ہے، اور ویب پورٹل کسی بھی موبائل براؤزر میں کھل جاتا ہے۔",
    },
    {
      q: isEn
        ? "Can we customize fees for siblings, scholarships, and staff children?"
        : "کیا ہم بہن بھائیوں یا اسکالرشپ والے بچوں کے لیے فیس میں رعایت کر سکتے ہیں؟",
      a: isEn
        ? "Yes. Principals and Accountants have flexible (+/- PKR) fee adjustment controls per student, custom monthly fee amounts, and instant JazzCash, Easypaisa, and Bank verification workflows with printable receipts."
        : "جی ہاں۔ پرنسپل اور اکاؤنٹنٹ ہر طالب علم کی فیس میں آسانی سے رعایت یا تبدیلی (+/- PKR) کر سکتے ہیں، اور جاز کیش، ایزی پیسہ یا بینک ادائیگیوں کی فوری تصدیق و رسید جاری کر سکتے ہیں۔",
    },
    {
      q: isEn
        ? "Is our school's student and financial data completely private and isolated?"
        : "کیا ہمارے اسکول کا ڈیٹا محفوظ اور دوسرے اسکولوں سے الگ ہے؟",
      a: isEn
        ? "Every school campus operates inside a strictly isolated multi-tenant architecture scoped by school_id and protected with Supabase Row-Level Security (RLS). No other school or unauthorized user can ever view your records."
        : "ہر اسکول کا ڈیٹا مکمل طور پر الگ اور محفوظ ملٹی ٹیننٹ (school_id) نظام میں محفوظ کیا جاتا ہے۔ کوئی بھی دوسرا ادارہ آپ کے طلباء، حاضری یا فیسوں کا ریکارڈ نہیں دیکھ سکتا۔",
    },
    {
      q: isEn
        ? "How quickly can our school campus get started?"
        : "ہمارا اسکول کتنی جلدی شروع کر سکتا ہے؟",
      a: isEn
        ? "Onboarding takes under 2 minutes. Click Register School, enter your campus name, city, and phone number, and your full multi-portal workspace with pre-configured classes, subjects, periods, and accounts is immediately ready."
        : "آن بورڈنگ میں صرف 2 منٹ لگتے ہیں۔ 'اسکول رجسٹر کریں' پر کلک کریں، اپنے کیمپس کا نام اور شہر درج کریں، اور کلاسز، مضامین اور پیریڈز کے ساتھ آپ کا مکمل پورٹل فوری طور پر تیار ہو جائے گا۔",
    },
  ];

  const portalTabs = [
    {
      id: "principal" as const,
      label: isEn ? "Principal & Admin" : "پرنسپل اور ایڈمن",
      icon: Building2,
      eyebrow: isEn ? "Campus Executive Command" : "کیمپس کمانڈ سینٹر",
      title: isEn
        ? "Complete visibility of campus attendance, fee recovery, and staff punctuality."
        : "پورے اسکول کی حاضری، فیس وصولی اور اساتذہ کی حاضری پر مکمل کنٹرول۔",
      desc: isEn
        ? "Configure periods, subjects, classes, and clash-free timetables in minutes. Broadcast WhatsApp notices, review pending JazzCash/Easypaisa slips, and manage staff check-ins from one emerald command desk."
        : "پیریڈز، مضامین، کلاسز اور تصادم سے پاک ٹائم ٹیبل منٹوں میں ترتیب دیں۔ واٹس ایپ اعلانات بھیجیں، فیس سلپس کی تصدیق کریں اور اسٹاف کی حاضری مانیٹر کریں۔",
      caps: isEn
        ? [
            "Periods & Subjects Setup",
            "Class & Roster Control",
            "Fee & Slip Verification",
            "Staff Gate Check-In Log",
          ]
        : [
            "پیریڈز اور مضامین سیٹ اپ",
            "کلاس اور طلبہ روسٹر",
            "فیس اور سلپ تصدیق",
            "اسٹاف حاضری لاگ",
          ],
      ctaHref: "/register",
      ctaLabel: isEn ? "Launch Principal Portal" : "پرنسپل پورٹل شروع کریں",
    },
    {
      id: "teacher" as const,
      label: isEn ? "Teacher Workspace" : "اساتذہ کا پورٹل",
      icon: UserCheck,
      eyebrow: isEn ? "Zero-Clutter Classroom ERP" : "آسان کلاس روم سسٹم",
      title: isEn
        ? "Mark 40 students in 15 seconds—even offline on 2GB RAM Android phones."
        : "40 طلباء کی حاضری صرف 15 سیکنڈ میں مکمل کریں—بغیر انٹرنیٹ کے بھی۔",
      desc: isEn
        ? "Track your own daily check-in, switch effortlessly between Class Roll-Call and My Attendance, post subject homework diaries, batch-enter exam marks, and follow your live day-by-day schedule."
        : "اپنی روزانہ حاضری لگائیں، کلاس رول کال لیں، ہوم ورک ڈائری پوسٹ کریں، امتحانی نمبرات درج کریں اور اپنا روزانہ تدریسی شیڈول ایک نظر میں دیکھیں۔",
      caps: isEn
        ? [
            "1-Tap Offline Roll-Call",
            "My Attendance & Check-In",
            "Homework & Exam Marks",
            "Live Teaching Schedule",
          ]
        : [
            "1-ٹیپ آف لائن رول کال",
            "ذاتی حاضری و چیک ان",
            "ہوم ورک اور امتحانی نمبرات",
            "لائیو تدریسی شیڈول",
          ],
      ctaHref: "/login",
      ctaLabel: isEn ? "Try Teacher Demo" : "استاد پورٹل ڈیمو دیکھیں",
    },
    {
      id: "parent" as const,
      label: isEn ? "Parent & Student" : "والدین اور طلبہ",
      icon: Users,
      eyebrow: isEn ? "Zero App Install Required" : "بغیر ایپ انسٹال کے رسائی",
      title: isEn
        ? "WhatsApp alerts paired with a warm, crystal-clear student progress portal."
        : "فوری واٹس ایپ اطلاعات اور بچوں کی تعلیمی کارکردگی کا صاف پورٹل۔",
      desc: isEn
        ? "Parents receive immediate absent alerts on WhatsApp and can open any mobile browser to view current-month attendance, subject exam charts, daily homework, verified fee receipts, and teacher remarks."
        : "والدین کو غیر حاضری کی اطلاع واٹس ایپ پر ملتی ہے اور موبائل براؤزر پر ماہانہ حاضری، امتحانی نتائج کا گراف، ہوم ورک ڈائری اور فیس واؤچر دیکھ سکتے ہیں۔",
      caps: isEn
        ? [
            "Live Attendance & Gate Log",
            "Subject Marks Analytics",
            "Daily Homework Checklist",
            "JazzCash Receipt Upload",
          ]
        : [
            "لائیو حاضری اور گیٹ لاگ",
            "امتحانی نمبرات کا گراف",
            "روزانہ ہوم ورک چیک لسٹ",
            "آن لائن فیس رسید",
          ],
      ctaHref: "/login",
      ctaLabel: isEn ? "Preview Student Portal" : "طالب علم پورٹل دیکھیں",
    },
    {
      id: "superadmin" as const,
      label: isEn ? "Super Admin" : "سپر ایڈمن",
      icon: ShieldCheck,
      eyebrow: isEn ? "Multi-Tenant SaaS Governance" : "ملٹی ٹیننٹ پلیٹ فارم کنٹرول",
      title: isEn
        ? "Operate hundreds of campuses with strict school_id database isolation."
        : "متعدد اسکول کیمپسز کو الگ الگ محفوظ ڈیٹا بیس کے ساتھ منظم کریں۔",
      desc: isEn
        ? "Provision new schools in seconds, monitor subscription plans and campus metrics, and enforce Postgres Row-Level Security (RLS) across every tenant without data leakage."
        : "سیکنڈز میں نئے اسکول آن بورڈ کریں، سبسکرپشن پلانز کی نگرانی کریں اور ہر اسکول کے ڈیٹا کو مکمل طور پر الگ اور محفوظ رکھیں۔",
      caps: isEn
        ? [
            "Strict school_id Isolation",
            "Instant Campus Provisioning",
            "Supabase RLS Enforcement",
            "Plan & Health Telemetry",
          ]
        : [
            "مکمل کیمپس علیحدگی",
            "فوری اسکول رجسٹریشن",
            "سیکیورٹی پالیسیز (RLS)",
            "سسٹم مانیٹرنگ",
          ],
      ctaHref: "/login",
      ctaLabel: isEn ? "Platform Login" : "پلیٹ فارم لاگ ان",
    },
  ];

  const activePortal = portalTabs.find((p) => p.id === selectedRole) || portalTabs[0];

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen bg-[#F8FAFC] text-slate-900 selection:bg-emerald-100 selection:text-[#064E3B] font-sans relative overflow-x-hidden pt-16 sm:pt-20">
        {/* Floating Navigation */}
        <FloatingNavbar />

        {/* ========================================================================= */}
        {/* 1. ELEVATED HERO SECTION & INTERACTIVE LIVE PORTAL PREVIEW                */}
        {/* ========================================================================= */}
        <section className="relative -mt-16 sm:-mt-20 pt-28 pb-16 sm:pt-36 sm:pb-24 overflow-hidden border-b border-emerald-950/20">
          {/* Atmospheric Deep Emerald Backdrop */}
          <div className="absolute inset-0 z-0">
            <img
              src="/images/hero-school.jpg"
              alt="Attendlix Modern School Classroom"
              className="w-full h-full object-cover object-center scale-105"
            />
            <div className="absolute inset-0 bg-gradient-to-br from-[#021E17]/95 via-[#064E3B]/85 to-[#04231B]/95" />
            <motion.div
              animate={{ scale: [1, 1.08, 1], opacity: [0.35, 0.65, 0.35] }}
              transition={{ duration: 7, repeat: Infinity, ease: "easeInOut" }}
              className="absolute -top-24 -end-24 w-[440px] h-[440px] rounded-full bg-radial from-[#10B981]/30 via-emerald-500/10 to-transparent pointer-events-none"
            />
            <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-emerald-400/10 via-transparent to-[#02140F]/80" />
            <div className="absolute inset-0 bg-[linear-gradient(to_right,#ffffff08_1px,transparent_1px),linear-gradient(to_bottom,#ffffff08_1px,transparent_1px)] bg-[size:3.5rem_3.5rem]" />
          </div>

          <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-9 lg:gap-12 items-center">
              {/* Left Editorial Copy with Staggered Entrance */}
              <motion.div
                variants={heroContainerVariants}
                initial="hidden"
                animate="visible"
                className="lg:col-span-7 space-y-5 text-start"
              >
                {/* Animated Brand Pill */}
                <motion.div
                  variants={heroItemVariants}
                  className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/10 backdrop-blur-md border border-emerald-300/30 text-emerald-200 text-[11px] font-bold tracking-wider uppercase shadow-xs"
                >
                  <span className="w-2 h-2 rounded-full bg-[#10B981] animate-pulse flex-shrink-0" />
                  <span>
                    {isEn
                      ? "PAPERLESS • OFFLINE-READY • BILINGUAL (EN / اردو)"
                      : "پیپر لیس • آف لائن سسٹم • اردو اور انگلش"}
                  </span>
                  <Sparkles className="w-3.5 h-3.5 text-emerald-300 flex-shrink-0" />
                </motion.div>

                {/* High-Impact Headline */}
                <motion.h1
                  variants={heroItemVariants}
                  className="text-3xl sm:text-4xl lg:text-[3.25rem] font-extrabold tracking-tight leading-[1.15] text-white"
                >
                  {isEn ? (
                    <>
                      Run your entire school smoothly,{" "}
                      <span className="bg-gradient-to-r from-emerald-300 via-teal-200 to-[#10B981] bg-clip-text text-transparent">
                        even on 2GB RAM phones.
                      </span>
                    </>
                  ) : (
                    <>
                      اپنا پورا اسکول جدید انداز میں چلائیں،{" "}
                      <span className="bg-gradient-to-r from-emerald-300 via-teal-200 to-[#10B981] bg-clip-text text-transparent">
                        2GB RAM فونز پر بھی۔
                      </span>
                    </>
                  )}
                </motion.h1>

                {/* Crisp Value Proposition */}
                <motion.p
                  variants={heroItemVariants}
                  className="text-sm sm:text-base text-emerald-50/85 leading-relaxed max-w-xl font-normal"
                >
                  {isEn
                    ? "Attendlix unifies Principals, Teachers, and Parents inside one lightweight cloud ERP—featuring 1-tap offline attendance, instant WhatsApp alerts, smart fee slip verification, and clash-free timetables."
                    : "اٹینڈلکس پرنسپل، اساتذہ اور والدین کو ایک ہلکے اور تیز کلاؤڈ سسٹم سے جوڑتا ہے۔ 1-ٹیپ آف لائن حاضری، فوری واٹس ایپ الرٹس، فیس واؤچر تصدیق اور تصادم سے پاک ٹائم ٹیبل کے ساتھ۔"}
                </motion.p>

                {/* Balanced Primary & Secondary CTAs with Tactile Motion */}
                <motion.div
                  variants={heroItemVariants}
                  className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-1"
                >
                  <motion.div
                    whileHover={{ y: -2, scale: 1.015 }}
                    whileTap={{ scale: 0.97 }}
                    transition={SPRING_SNAPPY}
                  >
                    <Link
                      href="/register"
                      className="px-6 py-3 min-h-[46px] rounded-xl bg-[#10B981] hover:bg-emerald-400 text-[#03261C] font-extrabold text-xs sm:text-sm shadow-lg shadow-emerald-950/30 transition-colors flex items-center justify-center gap-2 group"
                    >
                      <span>{isEn ? "Register School" : "اسکول رجسٹر کریں"}</span>
                      <ArrowRight className="w-4 h-4 rtl:rotate-180 group-hover:translate-x-0.5 rtl:group-hover:-translate-x-0.5 transition-transform" />
                    </Link>
                  </motion.div>

                  <motion.div
                    whileHover={{ y: -2, scale: 1.015 }}
                    whileTap={{ scale: 0.97 }}
                    transition={SPRING_SNAPPY}
                  >
                    <Link
                      href="/contact"
                      className="px-6 py-3 min-h-[46px] rounded-xl bg-white/10 hover:bg-white/20 text-white font-bold text-xs sm:text-sm border border-white/25 backdrop-blur-md transition-colors flex items-center justify-center gap-2"
                    >
                      <span>{isEn ? "Contact Us" : "ہم سے رابطہ کریں"}</span>
                    </Link>
                  </motion.div>

                  <Link
                    href="/login"
                    className="px-4 py-3 min-h-[44px] rounded-xl text-emerald-200 hover:text-white font-semibold text-xs flex items-center justify-center gap-1.5 underline underline-offset-4 decoration-emerald-400/50 hover:decoration-emerald-300 transition-colors"
                  >
                    <span>{isEn ? "Live Demo Login" : "لائیو ڈیمو لاگ ان"}</span>
                  </Link>
                </motion.div>

                {/* Tactile Capability Chips */}
                <motion.div
                  variants={heroItemVariants}
                  className="pt-2 grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs text-emerald-50/90 font-medium"
                >
                  <motion.div
                    whileHover={{ y: -2 }}
                    transition={SPRING_CARD_HOVER}
                    className="flex items-center gap-2 p-2.5 rounded-xl bg-white/5 border border-white/10 backdrop-blur-xs"
                  >
                    <CheckCircle2 className="w-4 h-4 text-[#10B981] flex-shrink-0" />
                    <span className="truncate">
                      {isEn ? "Offline 2GB RAM Ready" : "2GB RAM آف لائن تیار"}
                    </span>
                  </motion.div>
                  <motion.div
                    whileHover={{ y: -2 }}
                    transition={SPRING_CARD_HOVER}
                    className="flex items-center gap-2 p-2.5 rounded-xl bg-white/5 border border-white/10 backdrop-blur-xs"
                  >
                    <CheckCircle2 className="w-4 h-4 text-[#10B981] flex-shrink-0" />
                    <span className="truncate">
                      {isEn ? "Instant WhatsApp Alerts" : "فوری واٹس ایپ الرٹس"}
                    </span>
                  </motion.div>
                  <motion.div
                    whileHover={{ y: -2 }}
                    transition={SPRING_CARD_HOVER}
                    className="flex items-center gap-2 p-2.5 rounded-xl bg-white/5 border border-white/10 backdrop-blur-xs"
                  >
                    <CheckCircle2 className="w-4 h-4 text-[#10B981] flex-shrink-0" />
                    <span className="truncate">
                      {isEn ? "JazzCash & Fee Slips" : "جاز کیش اور فیس رسیدیں"}
                    </span>
                  </motion.div>
                </motion.div>
              </motion.div>

              {/* Right Interactive Live Portal Preview Stage */}
              <div className="lg:col-span-5">
                <motion.div
                  initial={{ opacity: 0, scale: 0.94, y: 28 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  transition={{ duration: 0.65, delay: 0.14, ease: EASE_OUT_EXPO }}
                >
                  <motion.div
                    animate={{ y: [0, -7, 0] }}
                    transition={{ duration: 5.5, repeat: Infinity, ease: "easeInOut" }}
                    className="relative rounded-2xl p-[1.5px] bg-gradient-to-b from-emerald-300/50 via-white/25 to-emerald-400/15 shadow-2xl shadow-black/50"
                  >
                    <div className="rounded-[15px] bg-white/95 backdrop-blur-xl p-5 sm:p-6 text-slate-900 space-y-4">
                      {/* Top Tenant Bar */}
                      <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="w-2.5 h-2.5 rounded-full bg-[#10B981] animate-pulse flex-shrink-0" />
                          <span className="text-xs font-bold text-slate-900 truncate">
                            {isEn ? "Beacon Grammar • Lahore" : "بیکن گرامر • لاہور"}
                          </span>
                        </div>
                        <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-50 text-[#064E3B] border border-emerald-200 flex-shrink-0">
                          {isEn ? "Live Sync" : "لائیو سنک"}
                        </span>
                      </div>

                      {/* Interactive Role Switcher */}
                      <div className="flex items-center p-1 rounded-xl bg-slate-100 border border-slate-200/80 gap-1">
                        {(["principal", "teacher", "parent"] as const).map((role) => (
                          <button
                            key={role}
                            type="button"
                            onClick={() => setHeroRole(role)}
                            className={`flex-1 py-2 px-2 min-h-[44px] rounded-lg text-xs font-bold transition-colors relative cursor-pointer ${
                              heroRole === role
                                ? "text-white"
                                : "text-slate-600 hover:text-slate-900"
                            }`}
                          >
                            {heroRole === role && (
                              <motion.div
                                layoutId="heroRolePillHighlight"
                                className="absolute inset-0 rounded-lg bg-[#064E3B] shadow-xs"
                                transition={SPRING_SNAPPY}
                              />
                            )}
                            <span className="relative z-10 flex items-center justify-center gap-1.5">
                              {role === "principal" && <Building2 className="w-3.5 h-3.5" />}
                              {role === "teacher" && <UserCheck className="w-3.5 h-3.5" />}
                              {role === "parent" && <Users className="w-3.5 h-3.5" />}
                              <span>
                                {role === "principal"
                                  ? isEn ? "Principal" : "پرنسپل"
                                  : role === "teacher"
                                  ? isEn ? "Teacher" : "استاد"
                                  : isEn ? "Parent" : "والدین"}
                              </span>
                            </span>
                          </button>
                        ))}
                      </div>

                      {/* Dynamic Live Portal Preview Content */}
                      <AnimatePresence mode="wait">
                        {heroRole === "principal" && (
                          <motion.div
                            key="principal"
                            initial={{ opacity: 0, y: 12, scale: 0.98 }}
                            animate={{ opacity: 1, y: 0, scale: 1 }}
                            exit={{ opacity: 0, y: -10, scale: 0.98 }}
                            transition={{ duration: 0.25, ease: EASE_OUT_EXPO }}
                            className="space-y-3 text-start"
                          >
                            <div className="p-3 rounded-xl bg-gradient-to-r from-[#064E3B] to-[#047857] text-white flex items-center justify-between gap-2">
                              <div className="space-y-0.5 min-w-0">
                                <span className="text-[10px] uppercase font-bold text-emerald-200 tracking-wider block">
                                  {isEn ? "Staff Gate Check-Ins" : "اسٹاف حاضری لاگ"}
                                </span>
                                <div className="text-xs font-extrabold tabular-nums truncate">
                                  {isEn ? "18 of 20 Teachers Checked In" : "20 میں سے 18 اساتذہ حاضر"}
                                </div>
                              </div>
                              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-white/15 text-emerald-100 border border-white/20 flex-shrink-0">
                                {isEn ? "Cutoff 08:15 AM" : "کٹ آف 08:15"}
                              </span>
                            </div>

                            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/90 space-y-2">
                              <div className="flex items-center justify-between">
                                <span className="text-[10px] uppercase font-bold text-slate-500 tracking-wider">
                                  {isEn ? "Campus Roll-Call Rate" : "کیمپس حاضری شرح"}
                                </span>
                                <span className="text-xs font-extrabold text-[#064E3B] tabular-nums">
                                  95.4%
                                </span>
                              </div>
                              <div className="w-full h-2 bg-slate-200 rounded-full overflow-hidden">
                                <motion.div
                                  initial={{ scaleX: 0 }}
                                  animate={{ scaleX: 0.954 }}
                                  style={{ originX: isEn ? 0 : 1 }}
                                  transition={{ duration: 0.7, ease: EASE_OUT_EXPO }}
                                  className="h-full w-full bg-gradient-to-r from-[#064E3B] to-[#10B981] rounded-full"
                                />
                              </div>
                              <div className="text-[11px] text-slate-500 flex justify-between font-semibold tabular-nums">
                                <span className="text-[#047857]">
                                  {isEn ? "648 Present" : "648 حاضر"}
                                </span>
                                <span className="text-rose-600">
                                  {isEn ? "32 Absent" : "32 غیر حاضر"}
                                </span>
                              </div>
                            </div>

                            <div className="grid grid-cols-2 gap-2.5">
                              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/90 space-y-0.5">
                                <span className="text-[10px] text-slate-500 font-bold block">
                                  {isEn ? "Fee Recovery" : "فیس وصولی"}
                                </span>
                                <div className="text-xs font-extrabold text-slate-900 tabular-nums">
                                  PKR 142,500
                                </div>
                                <span className="text-[10px] text-[#047857] font-semibold block">
                                  {isEn ? "91% Target Met" : "91% ہدف مکمل"}
                                </span>
                              </div>
                              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/90 space-y-0.5">
                                <span className="text-[10px] text-slate-500 font-bold block">
                                  {isEn ? "WhatsApp Engine" : "واٹس ایپ سسٹم"}
                                </span>
                                <div className="text-xs font-extrabold text-[#064E3B] tabular-nums">
                                  {isEn ? "720 Delivered" : "720 پیغامات ارسال"}
                                </div>
                                <span className="text-[10px] text-slate-500 block">
                                  {isEn ? "Zero App Needed" : "بغیر ایپ انسٹال"}
                                </span>
                              </div>
                            </div>
                          </motion.div>
                        )}

                        {heroRole === "teacher" && (
                          <motion.div
                            key="teacher"
                            initial={{ opacity: 0, y: 12, scale: 0.98 }}
                            animate={{ opacity: 1, y: 0, scale: 1 }}
                            exit={{ opacity: 0, y: -10, scale: 0.98 }}
                            transition={{ duration: 0.25, ease: EASE_OUT_EXPO }}
                            className="space-y-2.5 text-start"
                          >
                            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/90 space-y-2">
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-[10px] uppercase font-bold text-slate-500 tracking-wider">
                                  {isEn
                                    ? "Grade 8-A Roll-Call (Tap P / A / L)"
                                    : "جماعت 8-A حاضری (کلک کریں)"}
                                </span>
                                <span className="text-[10px] font-bold text-[#064E3B] bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200 tabular-nums">
                                  P:{demoPresentCount} • A:{demoAbsentCount} • L:{demoLeaveCount}
                                </span>
                              </div>

                              <div className="space-y-1.5">
                                {demoStudents.map((st) => (
                                  <div
                                    key={st.id}
                                    className="p-2 rounded-xl bg-white border border-slate-200 flex items-center justify-between text-xs gap-2"
                                  >
                                    <div className="flex items-center gap-2 min-w-0">
                                      <span className="w-6 h-6 rounded-lg bg-slate-100 text-[10px] font-mono font-bold flex items-center justify-center text-slate-700 flex-shrink-0">
                                        {st.roll}
                                      </span>
                                      <span className="font-bold text-slate-900 text-xs truncate">
                                        {isEn ? st.name : st.nameUr}
                                      </span>
                                    </div>
                                    <div className="flex items-center gap-1 flex-shrink-0">
                                      <motion.button
                                        whileTap={{ scale: 0.88 }}
                                        type="button"
                                        onClick={() => toggleStudentStatus(st.id, "PRESENT")}
                                        className={`w-8 h-8 rounded-lg text-[11px] font-extrabold transition-colors cursor-pointer ${
                                          st.status === "PRESENT"
                                            ? "bg-emerald-600 text-white shadow-2xs"
                                            : "bg-slate-100 text-slate-500 hover:bg-slate-200"
                                        }`}
                                      >
                                        P
                                      </motion.button>
                                      <motion.button
                                        whileTap={{ scale: 0.88 }}
                                        type="button"
                                        onClick={() => toggleStudentStatus(st.id, "ABSENT")}
                                        className={`w-8 h-8 rounded-lg text-[11px] font-extrabold transition-colors cursor-pointer ${
                                          st.status === "ABSENT"
                                            ? "bg-rose-600 text-white shadow-2xs"
                                            : "bg-slate-100 text-slate-500 hover:bg-slate-200"
                                        }`}
                                      >
                                        A
                                      </motion.button>
                                      <motion.button
                                        whileTap={{ scale: 0.88 }}
                                        type="button"
                                        onClick={() => toggleStudentStatus(st.id, "LEAVE")}
                                        className={`w-8 h-8 rounded-lg text-[11px] font-extrabold transition-colors cursor-pointer ${
                                          st.status === "LEAVE"
                                            ? "bg-sky-600 text-white shadow-2xs"
                                            : "bg-slate-100 text-slate-500 hover:bg-slate-200"
                                        }`}
                                      >
                                        L
                                      </motion.button>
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
                                    transition={{ duration: 0.2 }}
                                    className="text-[10px] font-semibold text-[#064E3B] bg-emerald-50 p-2 rounded-lg border border-emerald-200 flex items-center gap-1.5"
                                  >
                                    <MessageSquare className="w-3.5 h-3.5 text-[#047857] flex-shrink-0" />
                                    <span className="truncate">
                                      {isEn ? demoWhatsAppSent.en : demoWhatsAppSent.ur}
                                    </span>
                                  </motion.div>
                                )}
                              </AnimatePresence>
                            </div>

                            <div className="grid grid-cols-2 gap-2.5">
                              <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200/90 space-y-0.5 min-w-0">
                                <span className="text-[10px] uppercase font-bold text-slate-500 tracking-wider block">
                                  {isEn ? "Class Period" : "جاری پیریڈ"}
                                </span>
                                <div className="text-[11px] font-extrabold text-slate-900 truncate">
                                  {isEn ? "P3: Math • 8-A" : "پیریڈ 3: ریاضی"}
                                </div>
                                <span className="text-[10px] font-mono text-[#047857] font-semibold block">
                                  09:45 - 10:30 AM
                                </span>
                              </div>
                              <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200/90 space-y-0.5 min-w-0">
                                <span className="text-[10px] uppercase font-bold text-slate-500 tracking-wider block">
                                  {isEn ? "Homework Log" : "ہوم ورک ڈائری"}
                                </span>
                                <div className="text-[11px] font-extrabold text-[#064E3B] truncate">
                                  {isEn ? "Ex 4.2 Assigned" : "مشق 4.2 ارسال"}
                                </div>
                                <span className="text-[10px] text-slate-500 block">
                                  {isEn ? "34 Parents Notified" : "34 والدین کو اطلاع"}
                                </span>
                              </div>
                            </div>
                          </motion.div>
                        )}

                        {heroRole === "parent" && (
                          <motion.div
                            key="parent"
                            initial={{ opacity: 0, y: 12, scale: 0.98 }}
                            animate={{ opacity: 1, y: 0, scale: 1 }}
                            exit={{ opacity: 0, y: -10, scale: 0.98 }}
                            transition={{ duration: 0.25, ease: EASE_OUT_EXPO }}
                            className="space-y-3 text-start"
                          >
                            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/90 flex items-center justify-between gap-2">
                              <div className="space-y-0.5 min-w-0">
                                <span className="text-[10px] uppercase font-bold text-slate-500 tracking-wider">
                                  {isEn ? "Student Attendance" : "طالب علم کی حاضری"}
                                </span>
                                <div className="text-xs font-bold text-slate-900 truncate">
                                  {isEn ? "Hamza Naveed • Grade 8-A" : "حمزہ نوید • جماعت 8-A"}
                                </div>
                              </div>
                              <span className="text-[10px] font-bold px-2.5 py-1 rounded-full bg-emerald-50 text-[#064E3B] border border-emerald-200 flex items-center gap-1 flex-shrink-0">
                                <Check className="w-3 h-3 text-[#047857]" />
                                <span>{isEn ? "Present 07:55 AM" : "حاضر 07:55 AM"}</span>
                              </span>
                            </div>

                            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/90 space-y-1">
                              <div className="flex items-center justify-between">
                                <span className="text-[10px] uppercase font-bold text-slate-500 tracking-wider">
                                  {isEn ? "Fee Status" : "فیس کی صورتحال"}
                                </span>
                                <span className="text-[11px] font-bold text-[#047857]">
                                  {isEn ? "Paid • #9041" : "ادا شدہ • #9041"}
                                </span>
                              </div>
                              <div className="text-xs font-extrabold text-slate-900 tabular-nums">
                                {isEn ? "PKR 4,500 (Verified via JazzCash)" : "PKR 4,500 (جاز کیش تصدیق شدہ)"}
                              </div>
                            </div>

                            <div className="grid grid-cols-2 gap-2.5">
                              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/90 space-y-0.5">
                                <span className="text-[10px] text-slate-500 font-bold block">
                                  {isEn ? "Homework Diary" : "آج کا ہوم ورک"}
                                </span>
                                <div className="text-xs font-extrabold text-slate-800">
                                  {isEn ? "Math Ex 4.2" : "ریاضی مشق 4.2"}
                                </div>
                                <span className="text-[10px] text-[#047857] font-semibold block">
                                  {isEn ? "Due Tomorrow" : "کل جمع کروائیں"}
                                </span>
                              </div>
                              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/90 space-y-0.5">
                                <span className="text-[10px] text-slate-500 font-bold block">
                                  {isEn ? "Exam Standing" : "امتحانی نتیجہ"}
                                </span>
                                <div className="text-xs font-extrabold text-[#064E3B] tabular-nums">
                                  92.4% (Grade A+)
                                </div>
                                <span className="text-[10px] text-slate-500 block">
                                  {isEn ? "Mid-Term Report" : "ششماہی امتحان"}
                                </span>
                              </div>
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>

                      {/* Preview Card Footer */}
                      <div className="pt-2.5 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500 font-medium">
                        <span className="flex items-center gap-1.5">
                          <CheckCircle2 className="w-3.5 h-3.5 text-[#047857]" />
                          <span>{isEn ? "Direct WhatsApp Alerts" : "واٹس ایپ پر فوری اطلاع"}</span>
                        </span>
                        <span className="text-[#064E3B] font-bold">
                          {isEn ? "Zero App Installs" : "بغیر ایپ ڈاؤن لوڈ"}
                        </span>
                      </div>
                    </div>
                  </motion.div>
                </motion.div>
              </div>
            </div>
          </div>
        </section>

        {/* ========================================================================= */}
        {/* 2. BENTO FEATURE SHOWCASE WITH TACTILE MICRO-INTERACTIONS                 */}
        {/* ========================================================================= */}
        <section id="features" className="relative z-10 py-16 sm:py-24 max-w-7xl mx-auto px-4 sm:px-6">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: "some" }}
            transition={{ duration: 0.45, ease: EASE_OUT_EXPO }}
            className="text-center space-y-3 max-w-2xl mx-auto mb-12 sm:mb-14"
          >
            <div className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-emerald-50 border border-emerald-200/80 text-[#064E3B] text-[11px] font-bold tracking-wider uppercase">
              <Zap className="w-3.5 h-3.5 text-[#047857]" />
              <span>
                {isEn ? "Built for Real-World School Operations" : "حقیقی اسکول ماحول کے عین مطابق"}
              </span>
            </div>
            <h2 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-slate-900 tracking-tight leading-tight">
              {isEn
                ? "Everything your campus needs, in one unified stack."
                : "آپ کے اسکول کی تمام ضروریات، ایک ہی جدید سسٹم میں۔"}
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed font-normal">
              {isEn
                ? "Engineered specifically for private and semi-private schools across Pakistan with zero technical friction."
                : "پاکستان کے نجی اسکولوں کے لیے خاص طور پر تیار کردہ، آسان اور تیز ترین نظام۔"}
            </p>
          </motion.div>

          {/* Staggered Bento Grid */}
          <motion.div
            variants={bentoContainerVariants}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, amount: "some" }}
            className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-5"
          >
            {/* Card 1 (Span 2): Offline 2GB RAM Attendance */}
            <motion.div
              variants={bentoCardVariants}
              whileHover={{ y: -6 }}
              transition={SPRING_CARD_HOVER}
              className="md:col-span-2 rounded-2xl bg-white border border-slate-200/90 p-6 sm:p-7 shadow-2xs hover:shadow-xl hover:shadow-emerald-950/10 hover:border-emerald-300 transition-colors duration-300 relative overflow-hidden group text-start"
            >
              <div className="space-y-4 relative z-10">
                <div className="flex items-center justify-between gap-3">
                  <div className="w-11 h-11 rounded-2xl bg-emerald-50 border border-emerald-200/80 flex items-center justify-center text-[#064E3B] group-hover:bg-[#064E3B] group-hover:text-white group-hover:scale-105 transition-all duration-300">
                    <WifiOff className="w-5 h-5" />
                  </div>
                  <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-[#064E3B] text-[11px] font-bold">
                    <RefreshCw className="w-3 h-3 text-[#047857] group-hover:rotate-180 transition-transform duration-500" />
                    <span>{isEn ? "Local Queue → Cloud Sync" : "لوکل کیو ← خودکار سنک"}</span>
                  </div>
                </div>

                <h3 className="text-lg sm:text-xl font-extrabold text-slate-900 tracking-tight">
                  {isEn
                    ? "1-Tap Offline Attendance on 2GB RAM Phones"
                    : "2GB RAM فونز پر 1-ٹیپ آف لائن حاضری"}
                </h3>

                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed max-w-xl">
                  {isEn
                    ? "Load-shedding, weak Wi-Fi, or slow cellular data never slows roll-call down. Teachers mark Present, Absent, Late, or Leave on any budget Android phone with instant local caching and automatic Supabase sync."
                    : "لوڈ شیڈنگ یا کمزور انٹرنیٹ سے حاضری متاثر نہیں ہوتی۔ اساتذہ کسی بھی عام اینڈرائیڈ فون پر حاضر، غیر حاضر، تاخیر اور رخصت فوراً محفوظ کر سکتے ہیں جو نیٹ بحال ہوتے ہی خودکار سنک ہو جاتا ہے۔"}
                </p>

                <div className="pt-1 flex flex-wrap gap-2 text-[11px] font-semibold">
                  <span className="px-3 py-1.5 rounded-xl bg-slate-50 group-hover:bg-emerald-50/70 text-slate-700 border border-slate-200 group-hover:border-emerald-200 transition-colors">
                    {isEn ? "Zero-Lag Roll-Call" : "بغیر تاخیر رول کال"}
                  </span>
                  <span className="px-3 py-1.5 rounded-xl bg-slate-50 group-hover:bg-emerald-50/70 text-slate-700 border border-slate-200 group-hover:border-emerald-200 transition-colors">
                    {isEn ? "Low-End Android Tested" : "سستے اینڈرائیڈ پر تیز رفتار"}
                  </span>
                  <span className="px-3 py-1.5 rounded-xl bg-slate-50 group-hover:bg-emerald-50/70 text-slate-700 border border-slate-200 group-hover:border-emerald-200 transition-colors">
                    {isEn ? "Multi-Tenant school_id Safe" : "محفوظ school_id ڈیٹا"}
                  </span>
                </div>
              </div>
            </motion.div>

            {/* Card 2: Instant WhatsApp Engine */}
            <motion.div
              variants={bentoCardVariants}
              whileHover={{ y: -6 }}
              transition={SPRING_CARD_HOVER}
              className="rounded-2xl bg-white border border-slate-200/90 p-6 sm:p-7 shadow-2xs hover:shadow-xl hover:shadow-emerald-950/10 hover:border-emerald-300 transition-colors duration-300 flex flex-col justify-between gap-4 group text-start"
            >
              <div className="space-y-3.5">
                <div className="w-11 h-11 rounded-2xl bg-emerald-50 border border-emerald-200/80 flex items-center justify-center text-[#064E3B] group-hover:bg-[#064E3B] group-hover:text-white group-hover:scale-105 transition-all duration-300">
                  <MessageSquare className="w-5 h-5" />
                </div>

                <h3 className="text-base sm:text-lg font-extrabold text-slate-900 tracking-tight">
                  {isEn ? "Instant WhatsApp Engine" : "فوری واٹس ایپ سسٹم"}
                </h3>

                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                  {isEn
                    ? "Parents need zero extra apps. Absent notices, urgent holiday alerts, and fee reminders go straight to parent WhatsApp numbers in 1 tap."
                    : "والدین کو کسی نئی ایپ کی ضرورت نہیں۔ غیر حاضری، تعطیلات اور فیس کی یاد دہانیاں ایک کلک میں واٹس ایپ پر جاتی ہیں۔"}
                </p>
              </div>

              <div className="p-3 rounded-xl bg-emerald-50/70 border border-emerald-200/80 space-y-1.5 group-hover:bg-emerald-50 transition-colors">
                <div className="flex items-center justify-between text-[10px] font-bold text-[#064E3B]">
                  <span>{isEn ? "WHATSAPP BROADCAST" : "واٹس ایپ پیغام"}</span>
                  <span className="inline-flex items-center gap-0.5 text-[#047857]">
                    <CheckCheck className="w-3.5 h-3.5" />
                    <span>{isEn ? "Delivered" : "ارسال شدہ"}</span>
                  </span>
                </div>
                <p className="text-[11px] font-medium text-slate-700 leading-snug">
                  {isEn
                    ? "Assalam-o-Alaikum, Bilal (Roll #03) was marked absent today at 08:15 AM."
                    : "السلام علیکم، بلال (رول نمبر 03) آج صبح 08:15 پر غیر حاضر رہے۔"}
                </p>
              </div>
            </motion.div>

            {/* Card 3: Smart Fees & Concessions */}
            <motion.div
              variants={bentoCardVariants}
              whileHover={{ y: -6 }}
              transition={SPRING_CARD_HOVER}
              className="rounded-2xl bg-white border border-slate-200/90 p-6 sm:p-7 shadow-2xs hover:shadow-xl hover:shadow-emerald-950/10 hover:border-emerald-300 transition-colors duration-300 flex flex-col justify-between gap-4 group text-start"
            >
              <div className="space-y-3.5">
                <div className="w-11 h-11 rounded-2xl bg-emerald-50 border border-emerald-200/80 flex items-center justify-center text-[#064E3B] group-hover:bg-[#064E3B] group-hover:text-white group-hover:scale-105 transition-all duration-300">
                  <CreditCard className="w-5 h-5" />
                </div>

                <h3 className="text-base sm:text-lg font-extrabold text-slate-900 tracking-tight">
                  {isEn ? "Smart Fees & Verification" : "اسمارٹ فیس اور تصدیق"}
                </h3>

                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                  {isEn
                    ? "1-click sibling concessions (+/- PKR), online JazzCash/Easypaisa/Bank slip submission by parents, and instant Principal verification."
                    : "بہن بھائیوں یا اسکالرشپ رعایت (+/- PKR)، والدین کی جانب سے جاز کیش / ایزی پیسہ سلپ اپ لوڈ اور پرنسپل کی فوری تصدیق۔"}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-bold">
                <span className="px-2.5 py-1 rounded-lg bg-emerald-50 text-[#064E3B] border border-emerald-200">
                  JazzCash
                </span>
                <span className="px-2.5 py-1 rounded-lg bg-emerald-50 text-[#064E3B] border border-emerald-200">
                  Easypaisa
                </span>
                <span className="px-2.5 py-1 rounded-lg bg-slate-50 text-slate-700 border border-slate-200">
                  +/- PKR
                </span>
              </div>
            </motion.div>

            {/* Card 4: Clash-Free Timetable & Periods */}
            <motion.div
              variants={bentoCardVariants}
              whileHover={{ y: -6 }}
              transition={SPRING_CARD_HOVER}
              className="rounded-2xl bg-white border border-slate-200/90 p-6 sm:p-7 shadow-2xs hover:shadow-xl hover:shadow-emerald-950/10 hover:border-emerald-300 transition-colors duration-300 flex flex-col justify-between gap-4 group text-start"
            >
              <div className="space-y-3.5">
                <div className="w-11 h-11 rounded-2xl bg-emerald-50 border border-emerald-200/80 flex items-center justify-center text-[#064E3B] group-hover:bg-[#064E3B] group-hover:text-white group-hover:scale-105 transition-all duration-300">
                  <Clock className="w-5 h-5" />
                </div>

                <h3 className="text-base sm:text-lg font-extrabold text-slate-900 tracking-tight">
                  {isEn ? "Clash-Free Timetable Engine" : "تصادم سے پاک ٹائم ٹیبل"}
                </h3>

                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                  {isEn
                    ? "Auto-generate periods, breaks, and subjects in School Profile while automatically blocking teacher clashes and double-booked classes."
                    : "اسکول پروفائل میں خودکار پیریڈز، وقفہ اور مضامین ترتیب دیں—اساتذہ یا کلاس کے وقت کے تصادم سے مکمل بچاؤ کے ساتھ۔"}
                </p>
              </div>

              <div className="flex items-center gap-1.5 text-[11px] font-bold text-[#047857] bg-emerald-50/70 px-3 py-2 rounded-xl border border-emerald-200/80">
                <CheckCircle2 className="w-3.5 h-3.5 flex-shrink-0" />
                <span>{isEn ? "Period 1 • Break • Period 2 (0 Clashes)" : "پیریڈ 1 • وقفہ • پیریڈ 2 (بغیر تصادم)"}</span>
              </div>
            </motion.div>

            {/* Card 5: Bilingual English & Urdu RTL */}
            <motion.div
              variants={bentoCardVariants}
              whileHover={{ y: -6 }}
              transition={SPRING_CARD_HOVER}
              className="rounded-2xl bg-white border border-slate-200/90 p-6 sm:p-7 shadow-2xs hover:shadow-xl hover:shadow-emerald-950/10 hover:border-emerald-300 transition-colors duration-300 flex flex-col justify-between gap-4 group text-start"
            >
              <div className="space-y-3.5">
                <div className="w-11 h-11 rounded-2xl bg-emerald-50 border border-emerald-200/80 flex items-center justify-center text-[#064E3B] group-hover:bg-[#064E3B] group-hover:text-white group-hover:scale-105 transition-all duration-300">
                  <Globe className="w-5 h-5" />
                </div>

                <h3 className="text-base sm:text-lg font-extrabold text-slate-900 tracking-tight">
                  {isEn ? "Bilingual English & اردو (RTL)" : "اردو اور انگلش دو لسانی نظام"}
                </h3>

                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                  {isEn
                    ? "One-click toggle across every portal, card, chart, and fee slip—with crisp Urdu Nastaliq legibility and clean Right-to-Left mirroring."
                    : "ہر اسکرین، گراف، ڈائری اور فیس رسید پر ایک کلک میں اردو اور انگلش تبدیلی—مکمل RTL ترتیب کے ساتھ۔"}
                </p>
              </div>

              <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between text-xs font-bold text-slate-800">
                <span>EN ↔ اردو</span>
                <span className="text-[#064E3B]">حاضر • غیر حاضر • فیس</span>
              </div>
            </motion.div>
          </motion.div>
        </section>

        {/* ========================================================================= */}
        {/* 3. ANIMATED 4-PORTAL SWITCHER                                             */}
        {/* ========================================================================= */}
        <section id="portals" className="relative z-10 py-16 sm:py-24 bg-white border-y border-slate-200/90">
          <div className="max-w-7xl mx-auto px-4 sm:px-6">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: "some" }}
              transition={{ duration: 0.45, ease: EASE_OUT_EXPO }}
              className="text-center space-y-3 max-w-2xl mx-auto mb-10 sm:mb-12"
            >
              <div className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-[#064E3B] text-[11px] font-bold tracking-wider uppercase">
                <CalendarCheck className="w-3.5 h-3.5 text-[#047857]" />
                <span>{isEn ? "Role-Based ERP Workspaces" : "کردار کے مطابق خصوصی پورٹلز"}</span>
              </div>
              <h2 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-slate-900 tracking-tight">
                {isEn
                  ? "Four Specialized Portals. One Integrated Brain."
                  : "چار خصوصی پورٹلز، ایک مربوط نظام۔"}
              </h2>
              <p className="text-xs sm:text-sm text-slate-600">
                {isEn
                  ? "Every stakeholder logs into a clutter-free workspace built around their exact daily workflow."
                  : "اسکول کے ہر فرد کے لیے اس کے روزمرہ کام کے مطابق الگ اور سادہ ورک اسپیس۔"}
              </p>
            </motion.div>

            {/* Animated Segmented Role Switcher */}
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: "some" }}
              transition={{ duration: 0.4, ease: EASE_OUT_EXPO }}
              className="flex items-center justify-start sm:justify-center gap-2 overflow-x-auto whitespace-nowrap scrollbar-none pb-3 mb-6 sm:mb-8"
            >
              <div className="inline-flex items-center gap-1.5 p-1.5 rounded-2xl bg-slate-100 border border-slate-200/90 mx-auto">
                {portalTabs.map((tab) => {
                  const Icon = tab.icon;
                  const isActive = selectedRole === tab.id;
                  return (
                    <motion.button
                      key={tab.id}
                      type="button"
                      whileTap={{ scale: 0.96 }}
                      onClick={() => setSelectedRole(tab.id)}
                      className={`relative flex items-center gap-2 px-4 py-2.5 min-h-[44px] rounded-xl text-xs sm:text-sm font-bold transition-colors cursor-pointer whitespace-nowrap flex-shrink-0 ${
                        isActive ? "text-white" : "text-slate-600 hover:text-slate-900"
                      }`}
                    >
                      {isActive && (
                        <motion.div
                          layoutId="portalSwitcherPill"
                          className="absolute inset-0 rounded-xl bg-[#064E3B] shadow-sm"
                          transition={SPRING_SNAPPY}
                        />
                      )}
                      <Icon className={`w-4 h-4 relative z-10 ${isActive ? "text-[#10B981]" : "text-slate-500"}`} />
                      <span className="relative z-10">{tab.label}</span>
                    </motion.button>
                  );
                })}
              </div>
            </motion.div>

            {/* Active Portal Detail Showcase */}
            <div className="max-w-4xl mx-auto">
              <AnimatePresence mode="wait">
                <motion.div
                  key={activePortal.id}
                  initial={{ opacity: 0, y: 18, scale: 0.985 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -14, scale: 0.985 }}
                  transition={{ duration: 0.28, ease: EASE_OUT_EXPO }}
                  className="rounded-2xl bg-[#F8FAFC] border border-slate-200/90 p-6 sm:p-8 shadow-xs space-y-5 text-start"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-center gap-2 text-[#064E3B] font-extrabold text-xs sm:text-sm uppercase tracking-wider">
                      <activePortal.icon className="w-4 h-4 text-[#047857]" />
                      <span>{activePortal.eyebrow}</span>
                    </div>

                    <motion.div whileHover={{ y: -2 }} whileTap={{ scale: 0.97 }} transition={SPRING_SNAPPY}>
                      <Link
                        href={activePortal.ctaHref}
                        className="inline-flex items-center gap-1.5 px-4 py-2 min-h-[44px] rounded-xl bg-[#064E3B] hover:bg-[#047857] text-white text-xs font-bold transition-colors self-start sm:self-auto"
                      >
                        <span>{activePortal.ctaLabel}</span>
                        <ArrowRight className="w-3.5 h-3.5 rtl:rotate-180" />
                      </Link>
                    </motion.div>
                  </div>

                  <div className="space-y-2">
                    <h3 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight">
                      {activePortal.title}
                    </h3>
                    <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                      {activePortal.desc}
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 pt-1">
                    {activePortal.caps.map((cap, i) => (
                      <motion.div
                        key={cap}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.28, delay: 0.04 * i, ease: EASE_OUT_EXPO }}
                        className="p-3 rounded-xl bg-white border border-slate-200/90 flex items-center gap-2 text-xs font-bold text-slate-800 shadow-2xs"
                      >
                        <CheckCircle2 className="w-4 h-4 text-[#10B981] flex-shrink-0" />
                        <span>{cap}</span>
                      </motion.div>
                    ))}
                  </div>
                </motion.div>
              </AnimatePresence>
            </div>
          </div>
        </section>

        {/* ========================================================================= */}
        {/* 4. SMOOTH FRAMER MOTION FAQ ACCORDION (HEIGHT + OPACITY)                  */}
        {/* ========================================================================= */}
        <section id="faq" className="relative z-10 py-16 sm:py-24 max-w-4xl mx-auto px-4 sm:px-6">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: "some" }}
            transition={{ duration: 0.45, ease: EASE_OUT_EXPO }}
            className="text-center space-y-3 mb-10 sm:mb-12"
          >
            <div className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-[#064E3B] text-[11px] font-bold tracking-wider uppercase">
              <span>{isEn ? "Frequently Asked Questions" : "اکثر پوچھے جانے والے سوالات"}</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
              {isEn
                ? "Common questions from school administrators."
                : "اسکول مالکان اور پرنسپلز کے عام سوالات۔"}
            </h2>
            <p className="text-xs sm:text-sm text-slate-600">
              {isEn
                ? "Everything you need to know about setting up and running Attendlix."
                : "اٹینڈلکس شروع کرنے اور چلانے کے بارے میں مکمل رہنمائی۔"}
            </p>
          </motion.div>

          <motion.div
            variants={faqListVariants}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, amount: "some" }}
            className="space-y-3"
          >
            {faqItems.map((item, idx) => {
              const isOpen = openFaqIndex === idx;
              return (
                <motion.div
                  key={idx}
                  variants={faqItemVariants}
                  className={`rounded-2xl bg-white border transition-colors duration-200 shadow-2xs overflow-hidden ${
                    isOpen ? "border-emerald-300 ring-1 ring-emerald-500/15" : "border-slate-200/90"
                  }`}
                >
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenFaqIndex(isOpen ? null : idx)}
                    className="w-full p-4 sm:p-5 min-h-[56px] flex items-center justify-between text-start gap-4 hover:bg-slate-50/70 transition-colors cursor-pointer"
                  >
                    <span className="font-bold text-slate-900 text-xs sm:text-sm leading-snug">
                      {item.q}
                    </span>
                    <motion.span
                      animate={{ rotate: isOpen ? 180 : 0 }}
                      transition={{ duration: 0.28, ease: EASE_OUT_EXPO }}
                      className="flex-shrink-0 flex items-center justify-center"
                    >
                      <ChevronDown className={`w-4 h-4 ${isOpen ? "text-[#064E3B]" : "text-slate-400"}`} />
                    </motion.span>
                  </button>

                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <motion.div
                        key="faq-answer"
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: "auto", opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.3, ease: EASE_OUT_EXPO }}
                        className="overflow-hidden"
                      >
                        <div className="px-4 pb-4 sm:px-5 sm:pb-5 pt-2.5 text-xs sm:text-sm text-slate-600 leading-relaxed border-t border-slate-100 text-start">
                          {item.a}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </motion.div>
              );
            })}
          </motion.div>
        </section>

        {/* ========================================================================= */}
        {/* 5. CONTACT US SECTION                                                     */}
        {/* ========================================================================= */}
        <section id="contact" className="relative z-10 py-16 sm:py-24 bg-white border-y border-slate-200">
          <div className="max-w-5xl mx-auto px-4 sm:px-6">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
              {/* Left Info Column */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: "some" }}
                transition={{ duration: 0.45, ease: EASE_OUT_EXPO }}
                className="lg:col-span-5 space-y-5 text-start"
              >
                <div className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-emerald-50 border border-emerald-200/80 text-[#064E3B] text-[11px] font-bold tracking-wider uppercase">
                  <MessageCircle className="w-3.5 h-3.5 text-[#047857]" />
                  <span>{isEn ? "Get In Touch" : "ہم سے رابطہ کریں"}</span>
                </div>

                <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight leading-tight">
                  {isEn ? (
                    <>
                      Have questions about{" "}
                      <span className="text-[#047857]">onboarding your campus?</span>
                    </>
                  ) : (
                    <>
                      اپنے اسکول کو رجسٹر کرنے میں{" "}
                      <span className="text-[#047857]">رہنمائی چاہیے؟</span>
                    </>
                  )}
                </h2>

                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed font-normal">
                  {isEn
                    ? "Our education specialists are available 6 days a week to help configure your classes, subjects, periods, and staff accounts. Send us a message or chat directly via WhatsApp."
                    : "ہماری ٹیم اسکول کلاسز، مضامین، پیریڈز اور عملے کے اکاؤنٹس بنانے میں آپ کی مکمل رہنمائی کے لیے ہفتے کے 6 دن دستیاب ہے۔ واٹس ایپ پر براہِ راست رابطہ کریں۔"}
                </p>

                <div className="space-y-3 pt-2 text-xs text-slate-700">
                  <div className="flex items-center gap-3 p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                    <Phone className="w-4 h-4 text-[#047857] flex-shrink-0" />
                    <div>
                      <span className="font-bold block text-slate-900">
                        {isEn ? "Direct WhatsApp Helpline" : "واٹس ایپ ہیلپ لائن"}
                      </span>
                      <span className="text-slate-500 font-mono" dir="ltr">+92 300 1234567</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                    <Mail className="w-4 h-4 text-[#047857] flex-shrink-0" />
                    <div>
                      <span className="font-bold block text-slate-900">
                        {isEn ? "Official Support Email" : "آفیشل سپورٹ ای میل"}
                      </span>
                      <span className="text-slate-500 font-mono">support@attendlix.com</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                    <MapPin className="w-4 h-4 text-[#047857] flex-shrink-0" />
                    <div>
                      <span className="font-bold block text-slate-900">
                        {isEn ? "Headquarters" : "مرکزی دفتر"}
                      </span>
                      <span className="text-slate-500">
                        {isEn ? "Lahore, Punjab, Pakistan" : "لاہور، پنجاب، پاکستان"}
                      </span>
                    </div>
                  </div>
                </div>
              </motion.div>

              {/* Right Contact Form Card */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: "some" }}
                transition={{ duration: 0.45, delay: 0.08, ease: EASE_OUT_EXPO }}
                className="lg:col-span-7"
              >
                <div className="rounded-2xl bg-[#F8FAFC] border border-slate-200/90 p-6 sm:p-8 shadow-xs">
                  {contactSubmitted ? (
                    <motion.div
                      initial={{ opacity: 0, scale: 0.95 }}
                      animate={{ opacity: 1, scale: 1 }}
                      className="p-6 text-center space-y-3"
                    >
                      <div className="w-12 h-12 rounded-full bg-emerald-100 text-[#064E3B] mx-auto flex items-center justify-center">
                        <CheckCircle2 className="w-6 h-6" />
                      </div>
                      <h3 className="text-lg font-bold text-slate-900">
                        {isEn ? "Thank you! Message forwarded." : "شکریہ! پیغام بھیج دیا گیا۔"}
                      </h3>
                      <p className="text-xs text-slate-600 max-w-sm mx-auto leading-relaxed">
                        {isEn
                          ? "Your inquiry has been opened in WhatsApp. Our specialist will assist you shortly."
                          : "آپ کا پیغام واٹس ایپ میں کھل چکا ہے۔ ہمارا نمائندہ جلد رابطہ کرے گا۔"}
                      </p>
                      <button
                        type="button"
                        onClick={() => setContactSubmitted(false)}
                        className="text-xs font-bold text-[#064E3B] underline cursor-pointer"
                      >
                        {isEn ? "Send another message" : "ایک اور پیغام بھیجیں"}
                      </button>
                    </motion.div>
                  ) : (
                    <form onSubmit={handleContactSubmit} className="space-y-4 text-start">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="space-y-1.5">
                          <label className="text-xs font-semibold text-slate-700">
                            {isEn ? "School / Campus Name *" : "اسکول کا نام *"}
                          </label>
                          <input
                            type="text"
                            required
                            value={contactForm.schoolName}
                            onChange={(e) => setContactForm({ ...contactForm, schoolName: e.target.value })}
                            placeholder={isEn ? "e.g. Al-Huda Academy" : "مثلاً الہدیٰ اکیڈمی"}
                            className="w-full px-3.5 py-2.5 min-h-[44px] rounded-xl bg-white border border-slate-200 text-slate-900 text-xs sm:text-sm focus:outline-none focus:border-[#064E3B] focus:ring-2 focus:ring-[#064E3B]/15 shadow-2xs transition-all"
                          />
                        </div>

                        <div className="space-y-1.5">
                          <label className="text-xs font-semibold text-slate-700">
                            {isEn ? "City" : "شہر"}
                          </label>
                          <input
                            type="text"
                            value={contactForm.city}
                            onChange={(e) => setContactForm({ ...contactForm, city: e.target.value })}
                            placeholder={isEn ? "e.g. Lahore / Rawalpindi" : "مثلاً لاہور / راولپنڈی"}
                            className="w-full px-3.5 py-2.5 min-h-[44px] rounded-xl bg-white border border-slate-200 text-slate-900 text-xs sm:text-sm focus:outline-none focus:border-[#064E3B] focus:ring-2 focus:ring-[#064E3B]/15 shadow-2xs transition-all"
                          />
                        </div>
                      </div>

                      <div className="space-y-1.5">
                        <label className="text-xs font-semibold text-slate-700">
                          {isEn ? "WhatsApp / Phone Number *" : "موبائل یا واٹس ایپ نمبر *"}
                        </label>
                        <input
                          type="tel"
                          required
                          value={contactForm.phone}
                          onChange={(e) => setContactForm({ ...contactForm, phone: e.target.value })}
                          placeholder="0300 1234567"
                          className="w-full px-3.5 py-2.5 min-h-[44px] rounded-xl bg-white border border-slate-200 text-slate-900 text-xs sm:text-sm focus:outline-none focus:border-[#064E3B] focus:ring-2 focus:ring-[#064E3B]/15 shadow-2xs transition-all"
                        />
                      </div>

                      <div className="space-y-1.5">
                        <label className="text-xs font-semibold text-slate-700">
                          {isEn ? "Questions or Requirements" : "کوئی سوال یا خصوصی ضرورت"}
                        </label>
                        <textarea
                          rows={3}
                          value={contactForm.message}
                          onChange={(e) => setContactForm({ ...contactForm, message: e.target.value })}
                          placeholder={
                            isEn
                              ? "Tell us how many students you have or any special setup needs..."
                              : "طلباء کی تعداد یا کوئی خاص معلومات..."
                          }
                          className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-slate-200 text-slate-900 text-xs sm:text-sm focus:outline-none focus:border-[#064E3B] focus:ring-2 focus:ring-[#064E3B]/15 shadow-2xs transition-all resize-none"
                        />
                      </div>

                      <motion.button
                        whileHover={{ y: -2 }}
                        whileTap={{ scale: 0.98 }}
                        transition={SPRING_SNAPPY}
                        type="submit"
                        className="w-full py-3 min-h-[46px] rounded-xl bg-[#064E3B] hover:bg-[#047857] text-white font-bold text-xs sm:text-sm shadow-sm transition-colors flex items-center justify-center gap-2 cursor-pointer"
                      >
                        <Send className="w-4 h-4 text-emerald-300" />
                        <span>{isEn ? "Inquire via WhatsApp" : "واٹس ایپ پر رابطہ کریں"}</span>
                      </motion.button>
                    </form>
                  )}
                </div>
              </motion.div>
            </div>
          </div>
        </section>

        {/* ========================================================================= */}
        {/* 6. SIGNATURE EMERALD CTA BANNER                                           */}
        {/* ========================================================================= */}
        <section className="relative z-10 py-12 sm:py-16 max-w-7xl mx-auto px-4 sm:px-6">
          <motion.div
            initial={{ opacity: 0, y: 24, scale: 0.985 }}
            whileInView={{ opacity: 1, y: 0, scale: 1 }}
            viewport={{ once: true, amount: "some" }}
            transition={{ duration: 0.5, ease: EASE_OUT_EXPO }}
            className="relative rounded-2xl overflow-hidden p-7 sm:p-12 text-center space-y-4 shadow-xl border border-emerald-900/50"
          >
            <div className="absolute inset-0 z-0">
              <img
                src="/images/cta-school.jpg"
                alt="Attendlix Modern Education"
                className="w-full h-full object-cover object-center scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-br from-[#021E17]/95 via-[#064E3B]/85 to-[#04231B]/95" />
              <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-emerald-400/15 via-transparent to-[#02140F]/80" />
              <div className="absolute inset-0 bg-[linear-gradient(to_right,#ffffff08_1px,transparent_1px),linear-gradient(to_bottom,#ffffff08_1px,transparent_1px)] bg-[size:3.5rem_3.5rem]" />
            </div>

            <div className="relative z-10 max-w-2xl mx-auto space-y-3.5">
              <h2 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-white tracking-tight leading-tight">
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

              <p className="text-xs sm:text-sm text-emerald-50/85 max-w-lg mx-auto leading-relaxed font-normal">
                {isEn
                  ? "Join progressive schools replacing paper registers, confusing spreadsheets, and missed fee recoveries with Attendlix."
                  : "پاکستان کے جدید اسکولوں کے ساتھ شامل ہوں اور کاغذی رجسٹروں کی جگہ تیز اور محفوظ ڈیجیٹل نظام اپنائیں۔"}
              </p>

              <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-3">
                <motion.div
                  whileHover={{ y: -2, scale: 1.015 }}
                  whileTap={{ scale: 0.97 }}
                  transition={SPRING_SNAPPY}
                  className="w-full sm:w-auto"
                >
                  <Link
                    href="/register"
                    className="w-full sm:w-auto px-7 py-3 min-h-[46px] rounded-xl bg-[#10B981] hover:bg-emerald-400 text-[#03261C] font-extrabold text-xs sm:text-sm shadow-md transition-colors flex items-center justify-center gap-2"
                  >
                    <span>{isEn ? "Register Your School" : "اسکول رجسٹر کریں"}</span>
                    <ArrowRight className="w-4 h-4 rtl:rotate-180" />
                  </Link>
                </motion.div>

                <motion.div
                  whileHover={{ y: -2 }}
                  whileTap={{ scale: 0.97 }}
                  transition={SPRING_SNAPPY}
                  className="w-full sm:w-auto"
                >
                  <Link
                    href="/login"
                    className="w-full sm:w-auto px-6 py-3 min-h-[46px] rounded-xl bg-white/10 hover:bg-white/20 text-white font-bold text-xs sm:text-sm border border-white/25 transition-colors flex items-center justify-center gap-2"
                  >
                    <span>{isEn ? "Live Portal Login" : "پورٹل لاگ ان"}</span>
                  </Link>
                </motion.div>
              </div>
            </div>
          </motion.div>
        </section>

        {/* ========================================================================= */}
        {/* 7. CLEAN MINIMALIST FOOTER                                                */}
        {/* ========================================================================= */}
        <footer className="relative z-10 border-t border-slate-200 bg-white py-12 text-slate-500 text-xs">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-6">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-[#064E3B] flex items-center justify-center text-white font-bold shadow-2xs">
                <GraduationCap className="w-4 h-4 text-[#10B981]" />
              </div>
              <span className="font-extrabold text-slate-900 text-base tracking-tight">
                Attendlix<span className="text-[#10B981]">.</span>
              </span>
              <span className="text-slate-300">|</span>
              <span className="text-[11px] text-slate-500">
                {isEn ? "School Cloud Architecture" : "اسکول کلاؤڈ آرکیٹیکچر"}
              </span>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-5 text-slate-600">
              <Link href="/" className="hover:text-[#064E3B] transition-colors font-medium">
                {isEn ? "Home" : "ہوم"}
              </Link>
              <Link href="/about" className="hover:text-[#064E3B] transition-colors font-medium">
                {isEn ? "About Us" : "ہمارے بارے میں"}
              </Link>
              <button
                type="button"
                onClick={() => scrollToSection("features")}
                className="hover:text-[#064E3B] transition-colors font-medium cursor-pointer"
              >
                {isEn ? "Features" : "خصوصیات"}
              </button>
              <button
                type="button"
                onClick={() => scrollToSection("faq")}
                className="hover:text-[#064E3B] transition-colors font-medium cursor-pointer"
              >
                {isEn ? "FAQ" : "عام سوالات"}
              </button>
              <Link href="/contact" className="hover:text-[#064E3B] transition-colors font-medium">
                {isEn ? "Contact Us" : "رابطہ"}
              </Link>
              <Link href="/login" className="hover:text-[#064E3B] transition-colors font-medium">
                {isEn ? "Portal" : "لاگ ان"}
              </Link>
            </div>

            <div className="flex items-center gap-3">
              <LanguageToggle />
              <span className="text-[11px] text-slate-400">
                © {new Date().getFullYear()} Attendlix. {isEn ? "All rights reserved." : "جملہ حقوق محفوظ ہیں۔"}
              </span>
            </div>
          </div>
        </footer>
      </div>
    </MotionConfig>
  );
}
