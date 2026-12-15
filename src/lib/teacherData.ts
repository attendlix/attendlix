"use client";

import {
  Announcement,
  AttendanceRecord,
  AttendanceStatus,
  ChatMessage,
  DayOfWeek,
  ExamMark,
  Homework,
  SchoolClass,
  SchoolPeriod,
  SchoolSubject,
  StaffAttendanceRecord,
  Student,
  TimetableSlot,
  User,
} from "@/lib/types";
import {
  DAYS_ORDER,
  getDailyAttendanceDetails,
  getOfflineAttendanceQueue,
  getSchoolExamMarks,
  getSchoolHomeworkList,
  getAllTeacherMessages,
  getStaffMonthlyAttendanceSummary,
  getTodayDateStr,
  resolvePeriodForSlot,
  timeToMinutes,
} from "@/lib/store";

export function getSlotTiming(
  slot: Pick<TimetableSlot, "period_id" | "period_label" | "start_time" | "end_time">,
  schoolPeriods: SchoolPeriod[]
): { label: string; start_time: string; end_time: string } {
  const resolved = resolvePeriodForSlot(schoolPeriods, slot);
  return {
    label: resolved?.label || slot.period_label || "Period",
    start_time: resolved?.start_time || slot.start_time,
    end_time: resolved?.end_time || slot.end_time,
  };
}

export function getTeacherMonthSummary(
  schoolId: string,
  userId: string,
  monthKey: string
) {
  const [yrStr, moStr] = monthKey.split("-");
  const yr = Number(yrStr) || new Date().getFullYear();
  const moIdx = Math.max(0, (Number(moStr) || new Date().getMonth() + 1) - 1);
  const raw = getStaffMonthlyAttendanceSummary(schoolId, userId, yr, moIdx);
  const attendancePct =
    raw.totalDays > 0 ? Math.round(((raw.present + raw.late) / raw.totalDays) * 100) : 0;
  return { ...raw, attendancePct };
}

export type TeacherTabKey =
  | "overview"
  | "attendance"
  | "timetable"
  | "homework"
  | "exams"
  | "messages"
  | "announcements"
  | "settings";

export const TEACHER_TAB_TO_SLUG: Record<TeacherTabKey, string> = {
  overview: "today",
  attendance: "attendance",
  timetable: "schedule",
  homework: "homework",
  exams: "exams",
  messages: "chat",
  announcements: "announcements",
  settings: "settings",
};

export const TEACHER_SLUG_TO_TAB: Record<string, TeacherTabKey> = {
  today: "overview",
  overview: "overview",
  attendance: "attendance",
  schedule: "timetable",
  timetable: "timetable",
  homework: "homework",
  exams: "exams",
  marks: "exams",
  chat: "messages",
  messages: "messages",
  announcements: "announcements",
  settings: "settings",
};

export function isDemoTeacherAccount(user: User | null | undefined): boolean {
  if (!user) return false;
  return (
    user.school_id === "school-beacon-001" ||
    user.id.startsWith("usr-teacher-") ||
    user.identifier.startsWith("TCH-10")
  );
}

export function getTomorrowDateStr(): string {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function getJsWeekdayKey(date: Date = new Date()): DayOfWeek | null {
  const map: Record<number, DayOfWeek | null> = {
    0: null, // Sunday - school off
    1: "MON",
    2: "TUE",
    3: "WED",
    4: "THU",
    5: "FRI",
    6: "SAT",
  };
  return map[date.getDay()] ?? null;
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

export function formatTeacherGreeting(name: string | undefined | null, isRtl: boolean): string {
  const clean = (name || "").trim();
  if (!clean) return isRtl ? "السلام علیکم، استاد صاحبہ" : "Assalam-o-Alaikum, Teacher";
  return isRtl ? `السلام علیکم، ${clean}` : `Assalam-o-Alaikum, ${clean}`;
}

export function formatDisplayDate(dateStr: string, isRtl: boolean): string {
  const parts = dateStr.split("-").map(Number);
  if (parts.length !== 3) return dateStr;
  const d = new Date(parts[0], parts[1] - 1, parts[2]);
  if (isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString(isRtl ? "ur-PK" : "en-PK", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export function getTeacherAssignedClasses(
  user: User | null,
  classesList: SchoolClass[],
  teacherSchedule: TimetableSlot[]
): SchoolClass[] {
  if (!user || classesList.length === 0) return classesList;
  const teacherNameLower = user.name.trim().toLowerCase();
  const timetableClassIds = new Set(teacherSchedule.map((s) => s.class_id));
  const matched = classesList.filter(
    (cls) =>
      timetableClassIds.has(cls.id) ||
      (cls.class_teacher_name || "").trim().toLowerCase() === teacherNameLower
  );
  return matched.length > 0 ? matched : classesList;
}

export interface ClassRollCallItem {
  cls: SchoolClass;
  totalStudents: number;
  markedCount: number;
  unmarkedCount: number;
  presentCount: number;
  absentCount: number;
  lateCount: number;
  leaveCount: number;
  status: "pending" | "partial" | "done";
  pct: number;
  isClassTeacher: boolean;
  isOfflinePending: boolean;
}

export function getClassRollCallQueue(
  schoolId: string,
  user: User | null,
  assignedClasses: SchoolClass[],
  activeStudents: Student[],
  dateStr: string = getTodayDateStr()
): ClassRollCallItem[] {
  const teacherNameLower = (user?.name || "").trim().toLowerCase();

  const offlineClassIds = new Set(
    getOfflineAttendanceQueue(schoolId)
      .filter((b) => !b.date || b.date === dateStr)
      .map((b) => b.class_id)
  );

  const items: ClassRollCallItem[] = assignedClasses.map((cls) => {
    const classRoster = activeStudents.filter((s) => s.class_id === cls.id);
    const totalStudents = classRoster.length;
    const details = getDailyAttendanceDetails(schoolId, cls.id, dateStr);

    let markedCount = 0;
    let presentCount = 0;
    let absentCount = 0;
    let lateCount = 0;
    let leaveCount = 0;
    const isOfflinePending = offlineClassIds.has(cls.id);

    classRoster.forEach((st) => {
      const rec = details[st.id];
      if (!rec) return;
      markedCount += 1;
      if (rec.status === "PRESENT") presentCount += 1;
      else if (rec.status === "ABSENT") absentCount += 1;
      else if (rec.status === "LATE") lateCount += 1;
      else if (rec.status === "LEAVE") leaveCount += 1;
    });

    const unmarkedCount = Math.max(0, totalStudents - markedCount);
    const status: "pending" | "partial" | "done" =
      totalStudents === 0
        ? "done"
        : markedCount === 0
        ? "pending"
        : unmarkedCount > 0
        ? "partial"
        : "done";

    const pct =
      totalStudents > 0
        ? Math.round(((presentCount + lateCount) / totalStudents) * 100)
        : 0;

    const isClassTeacher =
      (cls.class_teacher_name || "").trim().toLowerCase() === teacherNameLower;

    return {
      cls,
      totalStudents,
      markedCount,
      unmarkedCount,
      presentCount,
      absentCount,
      lateCount,
      leaveCount,
      status,
      pct,
      isClassTeacher,
      isOfflinePending,
    };
  });

  // Sort: pending -> partial -> done, with class-teacher classes prioritized within each group
  const orderWeight = { pending: 0, partial: 1, done: 2 };
  return items.sort((a, b) => {
    if (orderWeight[a.status] !== orderWeight[b.status]) {
      return orderWeight[a.status] - orderWeight[b.status];
    }
    if (a.isClassTeacher !== b.isClassTeacher) {
      return a.isClassTeacher ? -1 : 1;
    }
    return a.cls.name.localeCompare(b.cls.name);
  });
}

export interface PeriodTimelineState {
  todayKey: DayOfWeek | null;
  todaySlots: TimetableSlot[];
  nowSlot: TimetableSlot | null;
  nowProgressPct: number;
  nowRemainingMin: number;
  nextSlot: TimetableSlot | null;
  minutesUntilNext: number;
  nextTeachingDay: DayOfWeek | null;
  nextTeachingDaySlots: TimetableSlot[];
}

export function getTeacherPeriodState(
  teacherSchedule: TimetableSlot[],
  schoolPeriods: SchoolPeriod[],
  nowDate: Date = new Date()
): PeriodTimelineState {
  const todayKey = getJsWeekdayKey(nowDate);
  const nowMinutes = nowDate.getHours() * 60 + nowDate.getMinutes();

  const sortSlots = (list: TimetableSlot[]) =>
    [...list].sort((a, b) => {
      const pa = getSlotTiming(a, schoolPeriods);
      const pb = getSlotTiming(b, schoolPeriods);
      return timeToMinutes(pa.start_time) - timeToMinutes(pb.start_time);
    });

  const todaySlots = todayKey
    ? sortSlots(teacherSchedule.filter((s) => s.day_of_week === todayKey))
    : [];

  let nowSlot: TimetableSlot | null = null;
  let nowProgressPct = 0;
  let nowRemainingMin = 0;
  let nextSlot: TimetableSlot | null = null;
  let minutesUntilNext = 0;

  if (todayKey && todaySlots.length > 0) {
    for (const slot of todaySlots) {
      const p = getSlotTiming(slot, schoolPeriods);
      const start = timeToMinutes(p.start_time);
      const end = timeToMinutes(p.end_time);
      if (nowMinutes >= start && nowMinutes < end && !nowSlot) {
        nowSlot = slot;
        const duration = Math.max(1, end - start);
        nowProgressPct = Math.min(100, Math.max(5, Math.round(((nowMinutes - start) / duration) * 100)));
        nowRemainingMin = Math.max(1, end - nowMinutes);
      } else if (nowMinutes < start && !nextSlot) {
        nextSlot = slot;
        minutesUntilNext = Math.max(1, start - nowMinutes);
      }
    }
  }

  // Find next day with teaching slots if today has none left
  let nextTeachingDay: DayOfWeek | null = null;
  let nextTeachingDaySlots: TimetableSlot[] = [];
  const startIdx = todayKey ? DAYS_ORDER.indexOf(todayKey) : -1;
  for (let offset = 1; offset <= 6; offset++) {
    const candidateDay = DAYS_ORDER[(startIdx + offset + DAYS_ORDER.length) % DAYS_ORDER.length];
    const daySlots = sortSlots(teacherSchedule.filter((s) => s.day_of_week === candidateDay));
    if (daySlots.length > 0) {
      nextTeachingDay = candidateDay;
      nextTeachingDaySlots = daySlots;
      break;
    }
  }

  return {
    todayKey,
    todaySlots,
    nowSlot,
    nowProgressPct,
    nowRemainingMin,
    nextSlot,
    minutesUntilNext,
    nextTeachingDay,
    nextTeachingDaySlots,
  };
}

export interface PendingExamEntry {
  id: string;
  classId: string;
  className: string;
  section: string;
  subject: string;
  examName: string;
  totalStudents: number;
  enteredCount: number;
  missingCount: number;
}

export const ACTIVE_TEACHER_EXAMS = [
  "Monthly Test (October)",
  "Mid-Term Examination 2026",
];

export function getPendingMarksQueue(
  schoolId: string,
  assignedClasses: SchoolClass[],
  activeStudents: Student[],
  teacherSchedule: TimetableSlot[],
  schoolSubjects: SchoolSubject[],
  examName: string = "Monthly Test (October)"
): PendingExamEntry[] {
  const allMarks = getSchoolExamMarks(schoolId);
  const items: PendingExamEntry[] = [];

  assignedClasses.forEach((cls) => {
    const roster = activeStudents.filter((s) => s.class_id === cls.id);
    if (roster.length === 0) return;
    const rosterIds = new Set(roster.map((s) => s.id));

    // Subjects this teacher teaches in this class
    const subjectSet = new Set<string>();
    teacherSchedule
      .filter((t) => t.class_id === cls.id)
      .forEach((t) => {
        if (t.subject.trim()) subjectSet.add(t.subject.trim());
      });

    // If teacher is class teacher without explicit timetable entries for this class, use first valid school subject
    if (subjectSet.size === 0 && schoolSubjects.length > 0) {
      subjectSet.add(schoolSubjects[0].name);
    }

    subjectSet.forEach((subj) => {
      const enteredIds = new Set(
        allMarks
          .filter(
            (m) =>
              m.class_id === cls.id &&
              m.exam_name === examName &&
              m.subject.trim().toLowerCase() === subj.toLowerCase() &&
              rosterIds.has(m.student_id)
          )
          .map((m) => m.student_id)
      );

      const missingCount = Math.max(0, roster.length - enteredIds.size);
      if (missingCount > 0) {
        items.push({
          id: `${cls.id}::${examName}::${subj}`,
          classId: cls.id,
          className: cls.name,
          section: cls.section,
          subject: subj,
          examName,
          totalStudents: roster.length,
          enteredCount: enteredIds.size,
          missingCount,
        });
      }
    });
  });

  return items;
}

export type HomeworkBucket = "OVERDUE" | "DUE_TODAY" | "TOMORROW" | "LATER";

export function classifyHomeworkBucket(
  hw: Homework,
  todayStr: string = getTodayDateStr(),
  tomorrowStr: string = getTomorrowDateStr()
): HomeworkBucket {
  const due = (hw.due_date || hw.assigned_date || hw.created_at.slice(0, 10)).slice(0, 10);
  if (due < todayStr) return "OVERDUE";
  if (due === todayStr) return "DUE_TODAY";
  if (due === tomorrowStr) return "TOMORROW";
  return "LATER";
}

// Local-only read state for Teacher Chat threads (tracks parent messages not yet viewed by teacher)
const CHAT_READ_KEY_PREFIX = "attendlix_teacher_chat_read_";

export function getTeacherChatLastReadMap(schoolId: string, teacherId: string): Record<string, string> {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem(`${CHAT_READ_KEY_PREFIX}${schoolId}_${teacherId}`);
    return raw ? (JSON.parse(raw) as Record<string, string>) : {};
  } catch {
    return {};
  }
}

export function markTeacherChatThreadRead(
  schoolId: string,
  teacherId: string,
  studentId: string
): Record<string, string> {
  const current = getTeacherChatLastReadMap(schoolId, teacherId);
  const next = { ...current, [studentId]: new Date().toISOString() };
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(`${CHAT_READ_KEY_PREFIX}${schoolId}_${teacherId}`, JSON.stringify(next));
      window.dispatchEvent(new CustomEvent("attendlix:teacher-chat-read-updated"));
    } catch {
      // Ignore storage errors
    }
  }
  return next;
}

export interface UnreadChatThread {
  studentId: string;
  studentName: string;
  classId: string;
  classLabel: string;
  rollNo: string;
  latestMessage: ChatMessage;
  unreadCount: number;
}

export function getUnreadTeacherChatThreads(
  schoolId: string,
  teacherId: string,
  activeStudents: Student[],
  classesList: SchoolClass[],
  lastReadMap: Record<string, string>
): UnreadChatThread[] {
  const studentMap = new Map(activeStudents.map((s) => [s.id, s]));
  const classMap = new Map(classesList.map((c) => [c.id, c]));
  const allMsgs = getAllTeacherMessages(schoolId);

  const byStudent = new Map<string, ChatMessage[]>();
  allMsgs.forEach((m) => {
    if (!studentMap.has(m.student_id)) return;
    if (m.content.includes("[LEAVE / ABSENCE NOTE]")) return;
    const arr = byStudent.get(m.student_id) || [];
    arr.push(m);
    byStudent.set(m.student_id, arr);
  });

  const unreadThreads: UnreadChatThread[] = [];
  byStudent.forEach((msgs, studentId) => {
    const sorted = [...msgs].sort(
      (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
    );
    const latest = sorted[0];
    if (!latest) return;

    const lastReadIso = lastReadMap[studentId];
    const lastReadMs = lastReadIso ? new Date(lastReadIso).getTime() : 0;

    // Count trailing unread PARENT messages newer than teacher's last view (or last teacher reply)
    let lastTeacherReplyMs = 0;
    for (const m of sorted) {
      if (m.sender_role === "TEACHER") {
        lastTeacherReplyMs = new Date(m.created_at).getTime();
        break;
      }
    }
    const effectiveCutoff = Math.max(lastReadMs, lastTeacherReplyMs);
    const unreadParentMsgs = sorted.filter(
      (m) => m.sender_role === "PARENT" && new Date(m.created_at).getTime() > effectiveCutoff
    );

    if (unreadParentMsgs.length > 0) {
      const st = studentMap.get(studentId)!;
      const cls = classMap.get(st.class_id);
      unreadThreads.push({
        studentId,
        studentName: st.name,
        classId: st.class_id,
        classLabel: cls ? `${cls.name} (${cls.section})` : `${st.class_name || ""} (${st.section || ""})`,
        rollNo: st.roll_no,
        latestMessage: unreadParentMsgs[0],
        unreadCount: unreadParentMsgs.length,
      });
    }
  });

  return unreadThreads.sort(
    (a, b) =>
      new Date(b.latestMessage.created_at).getTime() -
      new Date(a.latestMessage.created_at).getTime()
  );
}

// Teacher Settings: Text-size preference
const TEXT_SIZE_KEY_PREFIX = "attendlix_text_size_";
export type TeacherTextSize = "comfortable" | "large";

export function getTeacherTextSizePref(userId?: string): TeacherTextSize {
  if (typeof window === "undefined" || !userId) return "comfortable";
  try {
    const val = window.localStorage.getItem(`${TEXT_SIZE_KEY_PREFIX}${userId}`);
    return val === "large" ? "large" : "comfortable";
  } catch {
    return "comfortable";
  }
}

export function setTeacherTextSizePref(userId: string, size: TeacherTextSize): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(`${TEXT_SIZE_KEY_PREFIX}${userId}`, size);
    window.dispatchEvent(new CustomEvent("attendlix:teacher-pref-updated"));
  } catch {
    // Ignore storage errors
  }
}

export function getTeacherSummaryBundle(
  schoolId: string,
  user: User,
  classesList: SchoolClass[],
  activeStudents: Student[],
  teacherSchedule: TimetableSlot[],
  schoolSubjects: SchoolSubject[],
  announcements: Announcement[],
  readAnnouncementIds: string[],
  lastReadChatMap: Record<string, string>
) {
  const assignedClasses = getTeacherAssignedClasses(user, classesList, teacherSchedule);
  const assignedClassIds = new Set(assignedClasses.map((c) => c.id));
  const assignedStudents = activeStudents.filter((s) => assignedClassIds.has(s.class_id));

  const rollCallQueue = getClassRollCallQueue(
    schoolId,
    user,
    assignedClasses,
    assignedStudents,
    getTodayDateStr()
  );
  const pendingRollCalls = rollCallQueue.filter((r) => r.status !== "done");
  const completedRollCalls = rollCallQueue.filter((r) => r.status === "done");

  const pendingMarksQueue = getPendingMarksQueue(
    schoolId,
    assignedClasses,
    assignedStudents,
    teacherSchedule,
    schoolSubjects,
    "Monthly Test (October)"
  );

  const unreadChatThreads = getUnreadTeacherChatThreads(
    schoolId,
    user.id,
    activeStudents,
    classesList,
    lastReadChatMap
  );
  const unreadChatCount = unreadChatThreads.reduce((acc, t) => acc + t.unreadCount, 0);

  const readAnnSet = new Set(readAnnouncementIds);
  const unreadAnnouncements = announcements.filter((a) => !readAnnSet.has(a.id));

  const schoolHw = getSchoolHomeworkList(schoolId).filter(
    (h) => assignedClassIds.has(h.class_id) || h.teacher_id === user.id
  );
  const todayStr = getTodayDateStr();
  const tomorrowStr = getTomorrowDateStr();
  const overdueHomework = schoolHw.filter((h) => classifyHomeworkBucket(h, todayStr, tomorrowStr) === "OVERDUE");
  const dueSoonHomework = schoolHw.filter((h) => {
    const b = classifyHomeworkBucket(h, todayStr, tomorrowStr);
    return b === "DUE_TODAY" || b === "TOMORROW";
  });

  return {
    assignedClasses,
    assignedStudents,
    rollCallQueue,
    pendingRollCalls,
    completedRollCalls,
    pendingMarksQueue,
    unreadChatThreads,
    unreadChatCount,
    unreadAnnouncements,
    unreadAnnouncementsCount: unreadAnnouncements.length,
    overdueHomework,
    dueSoonHomework,
    allTeacherHomework: schoolHw,
  };
}
