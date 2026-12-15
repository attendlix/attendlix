"use client";

import {
  Announcement,
  AttendanceRecord,
  ChatMessage,
  DayOfWeek,
  ExamMark,
  FeeRecord,
  FeeStatus,
  Homework,
  PaymentMethod,
  SchoolClass,
  SchoolPeriod,
  Student,
  StudentReport,
  TimetableSlot,
  User,
} from "@/lib/types";
import {
  DAYS_ORDER,
  getAllTeacherMessages,
  getPastSchoolDayStr,
  getStudentMessages,
  getTodayDateStr,
  getTomorrowDateStr,
  resolvePeriodForSlot,
  timeToMinutes,
} from "@/lib/store";

export type StudentTabKey =
  | "overview"
  | "homework"
  | "timetable"
  | "attendance"
  | "announcements"
  | "reports"
  | "exams"
  | "fees"
  | "chat"
  | "settings";

export const STUDENT_TAB_TO_SLUG: Record<StudentTabKey, string> = {
  overview: "today",
  homework: "homework",
  timetable: "timetable",
  attendance: "attendance",
  announcements: "notices",
  reports: "remarks",
  exams: "results",
  fees: "fees",
  chat: "messages",
  settings: "settings",
};

export const STUDENT_SLUG_TO_TAB: Record<string, StudentTabKey> = {
  today: "overview",
  overview: "overview",
  homework: "homework",
  timetable: "timetable",
  attendance: "attendance",
  notices: "announcements",
  announcements: "announcements",
  remarks: "reports",
  reports: "reports",
  results: "exams",
  exams: "exams",
  fees: "fees",
  messages: "chat",
  chat: "chat",
  settings: "settings",
};

const MONTH_NAMES_EN = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

const MONTH_NAMES_SHORT_EN = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

const MONTH_NAMES_UR = [
  "جنوری",
  "فروری",
  "مارچ",
  "اپریل",
  "مئی",
  "جون",
  "جولائی",
  "اگست",
  "ستمبر",
  "اکتوبر",
  "نومبر",
  "دسمبر",
];

const SUBJECT_UR_MAP: Record<string, string> = {
  mathematics: "ریاضی",
  math: "ریاضی",
  english: "انگریزی",
  urdu: "اردو",
  "general science": "جنرل سائنس",
  science: "سائنس",
  islamiyat: "اسلامیات",
  "computer science": "کمپیوٹر سائنس",
  computer: "کمپیوٹر",
  "pak studies": "مطالعہ پاکستان",
  "pakistan studies": "مطالعہ پاکستان",
  "social studies": "معاشرتی علوم",
  physics: "فزکس",
  chemistry: "کیمسٹری",
  biology: "حیاتیات",
  "library / reading": "لائبریری / مطالعہ",
  arabic: "عربی",
  drawing: "ڈرائنگ",
};

export function translateSubject(subject: string, isRtl: boolean): string {
  const clean = (subject || "").trim();
  if (!isRtl || !clean) return clean;
  return SUBJECT_UR_MAP[clean.toLowerCase()] || clean;
}

export function translateMonthName(monthName: string, isRtl: boolean): string {
  const idx = MONTH_NAMES_EN.findIndex(
    (m) => m.toLowerCase() === (monthName || "").trim().toLowerCase()
  );
  if (idx === -1) return monthName;
  return isRtl ? MONTH_NAMES_UR[idx] : MONTH_NAMES_EN[idx];
}

export function getMonthNumber1To12(monthName: string): number {
  const idx = MONTH_NAMES_EN.findIndex(
    (m) => m.toLowerCase() === (monthName || "").trim().toLowerCase()
  );
  return idx === -1 ? 0 : idx + 1;
}

export function formatPkDate(dateStr: string | undefined | null, isRtl: boolean): string {
  if (!dateStr) return "—";
  const iso = dateStr.slice(0, 10);
  const parts = iso.split("-").map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return dateStr;
  const [yr, mo, dy] = parts;
  if (mo < 1 || mo > 12) return dateStr;
  return isRtl
    ? `${dy} ${MONTH_NAMES_UR[mo - 1]} ${yr}`
    : `${dy} ${MONTH_NAMES_SHORT_EN[mo - 1]} ${yr}`;
}

export function formatFullWeekdayDate(dateStr: string, isRtl: boolean): string {
  const parts = dateStr.slice(0, 10).split("-").map(Number);
  if (parts.length !== 3) return dateStr;
  const d = new Date(parts[0], parts[1] - 1, parts[2]);
  if (isNaN(d.getTime())) return dateStr;
  if (isRtl) {
    const weekdaysUr = [
      "اتوار",
      "پیر",
      "منگل",
      "بدھ",
      "جمعرات",
      "جمعہ",
      "ہفتہ",
    ];
    return `${weekdaysUr[d.getDay()]}، ${d.getDate()} ${MONTH_NAMES_UR[d.getMonth()]} ${d.getFullYear()}`;
  }
  const weekdaysEn = [
    "Sunday",
    "Monday",
    "Tuesday",
    "Wednesday",
    "Thursday",
    "Friday",
    "Saturday",
  ];
  return `${weekdaysEn[d.getDay()]}, ${d.getDate()} ${MONTH_NAMES_EN[d.getMonth()]} ${d.getFullYear()}`;
}

export function getDayLabel(day: DayOfWeek, isRtl: boolean, short = false): string {
  const labels: Record<DayOfWeek, { en: string; enShort: string; ur: string }> = {
    MON: { en: "Monday", enShort: "Mon", ur: "پیر" },
    TUE: { en: "Tuesday", enShort: "Tue", ur: "منگل" },
    WED: { en: "Wednesday", enShort: "Wed", ur: "بدھ" },
    THU: { en: "Thursday", enShort: "Thu", ur: "جمعرات" },
    FRI: { en: "Friday", enShort: "Fri", ur: "جمعہ" },
    SAT: { en: "Saturday", enShort: "Sat", ur: "ہفتہ" },
  };
  const item = labels[day];
  return isRtl ? item.ur : short ? item.enShort : item.en;
}

export function getJsWeekdayKey(date: Date = new Date()): DayOfWeek | null {
  const map: Record<number, DayOfWeek | null> = {
    0: null,
    1: "MON",
    2: "TUE",
    3: "WED",
    4: "THU",
    5: "FRI",
    6: "SAT",
  };
  return map[date.getDay()] ?? null;
}

export function getNextSchoolWeekday(fromDate: Date = new Date()): DayOfWeek {
  const cur = new Date(fromDate);
  for (let i = 0; i < 7; i++) {
    cur.setDate(cur.getDate() + 1);
    const key = getJsWeekdayKey(cur);
    if (key) return key;
  }
  return "MON";
}

export function getParentFirstName(user: User | null | undefined): string {
  const raw = (user?.name || "").replace(/\(Parent\)/gi, "").trim();
  if (!raw) return "";
  return raw.split(/\s+/)[0] || raw;
}

export function getChildFirstName(student: Student | null | undefined): string {
  const raw = (student?.name || "").trim();
  if (!raw) return "";
  return raw.split(/\s+/)[0] || raw;
}

export function extractMarkedTime(remarks?: string): string | null {
  if (!remarks) return null;
  const match = remarks.match(/(\d{1,2}:\d{2}\s*(?:AM|PM))/i);
  return match ? match[1].toUpperCase() : null;
}

export function humanizeFeeStatus(status: FeeStatus, isRtl: boolean): string {
  switch (status) {
    case "PAID":
      return isRtl ? "ادا شدہ" : "Paid";
    case "PENDING_VERIFICATION":
      return isRtl ? "تصدیق زیرِ التواء" : "Under review";
    case "REJECTED":
      return isRtl ? "دوبارہ جمع کروائیں" : "Needs resubmission";
    case "UNPAID":
    default:
      return isRtl ? "واجب الادا" : "Due";
  }
}

export function humanizePaymentMethod(
  method: PaymentMethod | string | undefined | null,
  isRtl: boolean
): string {
  switch (method) {
    case "BANK_TRANSFER":
      return isRtl ? "بینک ٹرانسفر" : "Bank transfer";
    case "CASH":
      return isRtl ? "دفتر میں نقد" : "Cash at office";
    case "JAZZCASH":
      return isRtl ? "جاز کیش" : "JazzCash";
    case "EASYPAISA":
      return isRtl ? "ایزی پیسہ" : "Easypaisa";
    default:
      return isRtl ? "بینک / نقد" : "Transfer";
  }
}

export function sortAndDedupeFees(fees: FeeRecord[]): FeeRecord[] {
  const statusWeight: Record<FeeStatus, number> = {
    PAID: 4,
    PENDING_VERIFICATION: 3,
    REJECTED: 2,
    UNPAID: 1,
  };

  const byPeriod = new Map<string, FeeRecord>();
  fees.forEach((f) => {
    const key = `${f.year}-${String(getMonthNumber1To12(f.month)).padStart(2, "0")}`;
    const existing = byPeriod.get(key);
    if (!existing || statusWeight[f.status] > statusWeight[existing.status]) {
      byPeriod.set(key, f);
    }
  });

  return Array.from(byPeriod.values()).sort((a, b) => {
    if (b.year !== a.year) return b.year - a.year;
    return getMonthNumber1To12(b.month) - getMonthNumber1To12(a.month);
  });
}

export function computeFeeDueDate(month: string, year: number): string {
  const mNum = getMonthNumber1To12(month) || 1;
  return `${year}-${String(mNum).padStart(2, "0")}-10`;
}

export function getDaysUntilDue(dueDateStr: string, todayStr: string = getTodayDateStr()): number {
  const d1 = new Date(`${todayStr}T00:00:00`);
  const d2 = new Date(`${dueDateStr}T00:00:00`);
  return Math.round((d2.getTime() - d1.getTime()) / (1000 * 60 * 60 * 24));
}

export type ParentHomeworkBucket = "DUE_TODAY" | "TOMORROW" | "OVERDUE" | "DONE";

export function classifyParentHomework(
  hw: Homework,
  completedIds: string[],
  todayStr: string = getTodayDateStr(),
  tomorrowStr: string = getTomorrowDateStr()
): ParentHomeworkBucket {
  if (completedIds.includes(hw.id)) return "DONE";
  const due = (hw.due_date || hw.assigned_date || hw.created_at.slice(0, 10)).slice(0, 10);
  if (due < todayStr) return "OVERDUE";
  if (due === todayStr) return "DUE_TODAY";
  return due <= tomorrowStr ? "TOMORROW" : "TOMORROW";
}

export function estimateHomeworkMinutes(hw: Homework): number {
  const text = `${hw.title} ${hw.description}`.toLowerCase();
  if (text.includes("diagram") || text.includes("flowchart") || text.includes("numerical")) return 25;
  if (text.includes("questions 1") || text.includes("essay") || text.includes("memorize")) return 20;
  return 15;
}

export interface ExamGroupSummary {
  examName: string;
  examType: string;
  latestCreatedAt: string;
  subjects: ExamMark[];
  totalObtained: number;
  totalPossible: number;
  pct: number;
  grade: string;
}

export function computeLetterGrade(pct: number): string {
  if (pct >= 85) return "A+";
  if (pct >= 75) return "A";
  if (pct >= 65) return "B";
  if (pct >= 50) return "C";
  if (pct >= 40) return "D";
  return "F";
}

export function groupExamsByAssessment(marks: ExamMark[]): ExamGroupSummary[] {
  const byExam = new Map<string, ExamMark[]>();
  marks.forEach((m) => {
    const key = m.exam_name.trim();
    const arr = byExam.get(key) || [];
    arr.push(m);
    byExam.set(key, arr);
  });

  const groups: ExamGroupSummary[] = [];
  byExam.forEach((items, examName) => {
    const sortedItems = [...items].sort((a, b) => a.subject.localeCompare(b.subject));
    const totalObtained = sortedItems.reduce((s, i) => s + (Number(i.obtained_marks) || 0), 0);
    const totalPossible = sortedItems.reduce((s, i) => s + (Number(i.total_marks) || 0), 0);
    const pct = totalPossible > 0 ? Math.round((totalObtained / totalPossible) * 1000) / 10 : 0;
    const latestCreatedAt = sortedItems.reduce(
      (max, i) => (i.created_at > max ? i.created_at : max),
      sortedItems[0]?.created_at || ""
    );

    groups.push({
      examName,
      examType: sortedItems[0]?.exam_type || "MONTHLY_TEST",
      latestCreatedAt,
      subjects: sortedItems,
      totalObtained,
      totalPossible,
      pct,
      grade: computeLetterGrade(pct),
    });
  });

  return groups.sort((a, b) => b.latestCreatedAt.localeCompare(a.latestCreatedAt));
}

export interface PrivateLeaveItem {
  id: string;
  date: string;
  reason: string;
  details: string;
  createdAt: string;
  status: "MARKED_LEAVE" | "SENT_TO_TEACHER";
}

export function getParentChatMessages(schoolId: string, studentId: string): ChatMessage[] {
  return getStudentMessages(schoolId, studentId).filter(
    (m) => !m.content.includes("[LEAVE / ABSENCE NOTE]")
  );
}

export function getPrivateLeaveNotes(
  schoolId: string,
  studentId: string,
  attendanceRecords: AttendanceRecord[]
): PrivateLeaveItem[] {
  const leaveDatesInRegister = new Set(
    attendanceRecords
      .filter((r) => r.status === "LEAVE")
      .map((r) => r.date.slice(0, 10))
  );

  return getStudentMessages(schoolId, studentId)
    .filter((m) => m.content.includes("[LEAVE / ABSENCE NOTE]"))
    .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
    .map((m) => {
      const dateMatch = m.content.match(/Date:\s*([^\n\r]+)/i);
      const reasonMatch = m.content.match(/Reason:\s*([^\n\r]+)/i);
      const detailsMatch = m.content.match(/Details:\s*"([^"]+)"/i);
      const date = (dateMatch?.[1] || m.created_at.slice(0, 10)).trim();
      const isMarked = leaveDatesInRegister.has(date.slice(0, 10));
      return {
        id: m.id,
        date,
        reason: (reasonMatch?.[1] || "Leave").trim(),
        details: (detailsMatch?.[1] || "").trim(),
        createdAt: m.created_at,
        status: isMarked ? "MARKED_LEAVE" : "SENT_TO_TEACHER",
      };
    });
}

// Local-only read state for Parent Messages unread count
const PARENT_CHAT_READ_KEY = "attendlix_parent_chat_read_";

export function getParentChatLastReadIso(schoolId: string, studentId: string): string {
  if (typeof window === "undefined") return "";
  try {
    return window.localStorage.getItem(`${PARENT_CHAT_READ_KEY}${schoolId}_${studentId}`) || "";
  } catch {
    return "";
  }
}

export function markParentChatRead(schoolId: string, studentId: string): string {
  const iso = new Date().toISOString();
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(`${PARENT_CHAT_READ_KEY}${schoolId}_${studentId}`, iso);
      window.dispatchEvent(new CustomEvent("attendlix:parent-chat-read-updated"));
    } catch {
      // Ignore
    }
  }
  return iso;
}

export function getUnreadTeacherReplyCount(
  schoolId: string,
  studentId: string,
  lastReadIso: string
): number {
  const msgs = getParentChatMessages(schoolId, studentId);
  if (msgs.length === 0) return 0;

  const sorted = [...msgs].sort(
    (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
  );
  const lastReadMs = lastReadIso ? new Date(lastReadIso).getTime() : 0;
  let lastParentMs = 0;
  for (const m of sorted) {
    if (m.sender_role === "PARENT") {
      lastParentMs = new Date(m.created_at).getTime();
      break;
    }
  }
  const cutoff = Math.max(lastReadMs, lastParentMs);
  return sorted.filter(
    (m) => m.sender_role !== "PARENT" && new Date(m.created_at).getTime() > cutoff
  ).length;
}

export function getPackTonightBooks(
  classTimetable: TimetableSlot[],
  schoolPeriods: SchoolPeriod[],
  fromDate: Date = new Date()
): { targetDay: DayOfWeek; subjects: string[] } {
  const targetDay = getNextSchoolWeekday(fromDate);
  const slots = classTimetable
    .filter((s) => s.day_of_week === targetDay)
    .sort((a, b) => {
      const pa = resolvePeriodForSlot(schoolPeriods, a);
      const pb = resolvePeriodForSlot(schoolPeriods, b);
      return timeToMinutes(pa?.start_time || a.start_time) - timeToMinutes(pb?.start_time || b.start_time);
    });
  const subjects = Array.from(new Set(slots.map((s) => s.subject).filter(Boolean)));
  return { targetDay, subjects };
}

export interface ClassTeacherResolution {
  teacherUser: User | null;
  teacherName: string;
  subjectsTaught: string[];
  isClassTeacher: boolean;
}

export function resolveTeacherSummary(
  teacherId: string | undefined,
  teacherName: string | undefined,
  staffList: User[],
  classTimetable: TimetableSlot[],
  studentClass: SchoolClass | undefined
): ClassTeacherResolution {
  const strippedName = (teacherName || "").replace(/\s*\(.*?\)\s*/g, "").trim();
  const cleanLower = strippedName.toLowerCase();
  const matched =
    staffList.find(
      (u) =>
        (teacherId && u.id === teacherId) ||
        (cleanLower && u.name.trim().toLowerCase() === cleanLower) ||
        (cleanLower && u.name.trim().toLowerCase().includes(cleanLower))
    ) || null;

  const finalName = matched?.name || strippedName || "Class Teacher";
  const finalLower = finalName.toLowerCase();

  const subjectsTaught = Array.from(
    new Set(
      classTimetable
        .filter(
          (s) =>
            (matched && s.teacher_id === matched.id) ||
            (s.teacher_name || "").trim().toLowerCase() === finalLower
        )
        .map((s) => s.subject)
        .filter(Boolean)
    )
  );

  const isClassTeacher = Boolean(
    studentClass?.class_teacher_name &&
      studentClass.class_teacher_name.trim().toLowerCase() === finalLower
  );

  return {
    teacherUser: matched,
    teacherName: finalName,
    subjectsTaught,
    isClassTeacher,
  };
}

// Parent text-size preference
const PARENT_TEXT_SIZE_KEY = "attendlix_parent_text_size_";
export type ParentTextSize = "comfortable" | "large";

export function getParentTextSizePref(userId?: string): ParentTextSize {
  if (typeof window === "undefined" || !userId) return "comfortable";
  try {
    return window.localStorage.getItem(`${PARENT_TEXT_SIZE_KEY}${userId}`) === "large"
      ? "large"
      : "comfortable";
  } catch {
    return "comfortable";
  }
}

export function setParentTextSizePref(userId: string, size: ParentTextSize): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(`${PARENT_TEXT_SIZE_KEY}${userId}`, size);
    window.dispatchEvent(new CustomEvent("attendlix:parent-pref-updated"));
  } catch {
    // Ignore
  }
}

export function getRecentSchoolDates(count: number = 6): string[] {
  const dates: string[] = [];
  for (let i = 0; i < count; i++) {
    dates.push(i === 0 ? getTodayDateStr() : getPastSchoolDayStr(i));
  }
  return dates;
}
