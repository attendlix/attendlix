import {
  Building2,
  UserCheck,
  Users,
  CheckCircle2,
  CreditCard,
  MessageSquare,
  ShieldCheck,
  LucideIcon,
} from "lucide-react";

export type DemoStatus = "PRESENT" | "ABSENT" | "LEAVE";

export interface DemoStudent {
  id: number;
  name: string;
  nameUr: string;
  roll: string;
  status: DemoStatus;
}

export interface FaqItem {
  q: string;
  a: string;
}

export interface PortalCardItem {
  id: "principal" | "teacher" | "parent";
  rolePill: string;
  headline: string;
  summary: string;
  icon: LucideIcon;
  checks: string[];
  ctaHref: string;
  ctaLabel: string;
  highlighted?: boolean;
}

export interface StatMetricItem {
  value: string;
  label: string;
  sublabel: string;
  icon: LucideIcon;
}

export const INITIAL_DEMO_STUDENTS: DemoStudent[] = [
  { id: 1, name: "Hamza Naveed", nameUr: "حمزہ نوید", roll: "01", status: "PRESENT" },
  { id: 2, name: "Ayesha Noor", nameUr: "عائشہ نور", roll: "02", status: "PRESENT" },
  { id: 3, name: "Bilal Zubair", nameUr: "بلال زبیر", roll: "03", status: "ABSENT" },
];

export function getLandingStats(isEn: boolean): StatMetricItem[] {
  return [
    {
      value: "95.4%",
      label: isEn ? "Campus Roll-Call Rate" : "کیمپس حاضری شرح",
      sublabel: isEn ? "648 Present • 32 Absent" : "648 حاضر • 32 غیر حاضر",
      icon: CheckCircle2,
    },
    {
      value: "PKR 142,500",
      label: isEn ? "Fee Recovery Logged" : "فیس وصولی ریکارڈ",
      sublabel: isEn ? "91% Target • JazzCash Verified" : "91% ہدف • جاز کیش تصدیق",
      icon: CreditCard,
    },
    {
      value: "720",
      label: isEn ? "WhatsApp Alerts Sent" : "واٹس ایپ پیغامات ارسال",
      sublabel: isEn ? "Zero App Installs Needed" : "بغیر ایپ انسٹال کے",
      icon: MessageSquare,
    },
    {
      value: "18 / 20",
      label: isEn ? "Teachers Checked In" : "اساتذہ کی حاضری",
      sublabel: isEn ? "Cutoff 08:15 AM • Real-Time" : "کٹ آف 08:15 • لائیو لاگ",
      icon: ShieldCheck,
    },
  ];
}

export function getCapabilityMarqueeItems(isEn: boolean): string[] {
  return isEn
    ? [
        "Offline Attendance",
        "WhatsApp Alerts",
        "JazzCash Fees",
        "Urdu / English",
        "Clash-Free Timetable",
        "2GB RAM Fast Mode",
        "Strict school_id Isolation",
      ]
    : [
        "آف لائن حاضری",
        "واٹس ایپ الرٹس",
        "جاز کیش فیس تصدیق",
        "اردو اور انگلش",
        "تصادم سے پاک ٹائم ٹیبل",
        "2GB RAM تیز رفتار",
        "محفوظ school_id ڈیٹا",
      ];
}

export function getPortalCards(isEn: boolean): PortalCardItem[] {
  return [
    {
      id: "principal",
      rolePill: isEn ? "Principal & Admin" : "پرنسپل اور ایڈمن",
      headline: isEn ? "Lead your campus cleanly." : "پورے کیمپس پر مکمل کنٹرول۔",
      summary: isEn
        ? "Monitor roll-call, staff check-ins, and fee approvals from one emerald desk."
        : "طلبہ کی حاضری، اسٹاف چیک ان اور فیس کی تصدیق ایک ہی اسکرین سے دیکھیں۔",
      icon: Building2,
      checks: isEn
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
      id: "teacher",
      rolePill: isEn ? "Teacher Workspace" : "اساتذہ کا پورٹل",
      headline: isEn ? "Teach more, tap less." : "پڑھائیں زیادہ، رجسٹر کم۔",
      summary: isEn
        ? "Mark 40 students in 15 seconds—even offline on 2GB RAM Android phones."
        : "40 طلباء کی حاضری صرف 15 سیکنڈ میں مکمل کریں—بغیر انٹرنیٹ کے بھی۔",
      icon: UserCheck,
      highlighted: true,
      checks: isEn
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
      id: "parent",
      rolePill: isEn ? "Parent & Student" : "والدین اور طلبہ",
      headline: isEn ? "Zero app installs needed." : "بغیر ایپ انسٹال کے رسائی۔",
      summary: isEn
        ? "Receive WhatsApp absent alerts and open attendance, homework & receipts in any browser."
        : "فوری واٹس ایپ اطلاعات، ہوم ورک ڈائری اور فیس رسیدیں براؤزر میں دیکھیں۔",
      icon: Users,
      checks: isEn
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
  ];
}

export function getFaqItems(isEn: boolean): FaqItem[] {
  return [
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
}
