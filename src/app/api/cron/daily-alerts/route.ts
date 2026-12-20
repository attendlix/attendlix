import { NextRequest, NextResponse } from "next/server";
import { getServiceSupabase } from "@/lib/supabase";
import { getKarachiClock, sqlTimeToMinutes } from "@/lib/serverAuth";
import {
  dispatchParentAlert,
  flushQueuedAlertsForSchool,
  getEffectiveAlertPreferences,
  resolveParentForStudent,
} from "@/lib/alertEngine";

const MONTH_INDEX: Record<string, number> = {
  january: 1,
  february: 2,
  march: 3,
  april: 4,
  may: 5,
  june: 6,
  july: 7,
  august: 8,
  september: 9,
  october: 10,
  november: 11,
  december: 12,
};

function addDaysYyyyMmDd(yyyyMmDd: string, days: number): string {
  const [y, m, d] = yyyyMmDd.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + days));
  return `${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(2, "0")}-${String(
    dt.getUTCDate()
  ).padStart(2, "0")}`;
}

function diffDaysYyyyMmDd(targetYyyyMmDd: string, baseYyyyMmDd: string): number {
  const [ty, tm, td] = targetYyyyMmDd.split("-").map(Number);
  const [by, bm, bd] = baseYyyyMmDd.split("-").map(Number);
  const tMs = Date.UTC(ty, tm - 1, td);
  const bMs = Date.UTC(by, bm - 1, bd);
  return Math.round((tMs - bMs) / 86400000);
}

function computeDueYyyyMmDd(month: string, year: number): string | null {
  const mo = MONTH_INDEX[(month || "").trim().toLowerCase()];
  if (!mo || !year) return null;
  return `${year}-${String(mo).padStart(2, "0")}-10`;
}

export async function GET(req: NextRequest) {
  const cronSecret = process.env.CRON_SECRET;
  const authHeader = req.headers.get("authorization") || "";
  if (!cronSecret || authHeader !== `Bearer ${cronSecret}`) {
    return NextResponse.json({ error: "Unauthorized cron invocation." }, { status: 401 });
  }

  const clock = getKarachiClock();
  const dateOverride = req.nextUrl.searchParams.get("date");
  const effectiveDate =
    dateOverride && /^\d{4}-\d{2}-\d{2}$/.test(dateOverride) ? dateOverride : clock.dateStr;
  const tomorrowStr = addDaysYyyyMmDd(effectiveDate, 1);

  const timeParam = req.nextUrl.searchParams.get("clockMinutes");
  const forceClockMinutes =
    timeParam !== null && !Number.isNaN(Number(timeParam)) ? Number(timeParam) : undefined;
  const effectiveMinutes =
    typeof forceClockMinutes === "number" ? forceClockMinutes : clock.totalMinutes;

  const db = getServiceSupabase();
  const { data: schools } = await db
    .from("schools")
    .select("id, name, quiet_hours_start, quiet_hours_end, homework_digest_time")
    .eq("status", "ACTIVE");

  const summary = {
    pktDate: effectiveDate,
    pktMinutes: effectiveMinutes,
    flushedCount: 0,
    homeworkSent: 0,
    homeworkQueued: 0,
    homeworkSkippedEmpty: 0,
    feeRemindersSent: 0,
    feeRemindersQueued: 0,
  };

  for (const school of schools || []) {
    // 1. Flush any previously quiet-hours queued alerts if school/parent quiet window ended
    const flushRes = await flushQueuedAlertsForSchool(
      school.id,
      school.quiet_hours_start,
      school.quiet_hours_end,
      forceClockMinutes
    );
    summary.flushedCount += flushRes.flushed;

    // Load active students once for this school
    const { data: students } = await db
      .from("students")
      .select("id, school_id, class_id, name, student_id, user_id, parent_whatsapp, status")
      .eq("school_id", school.id)
      .eq("status", "ACTIVE");

    const studentMap = new Map((students || []).map((s) => [s.id, s]));

    // 2. Daily Homework Digest (only after configured PKT time, default 17:00, and ONLY if due tomorrow or overdue > 0)
    const digestThreshold = sqlTimeToMinutes(school.homework_digest_time || "17:00:00");
    if (effectiveMinutes >= digestThreshold) {
      const { data: dueHw } = await db
        .from("homework")
        .select("id, class_id, subject, title, due_date")
        .eq("school_id", school.id)
        .lte("due_date", tomorrowStr);

      const hwByClass = new Map<string, Array<{ subject: string; title: string; due_date: string }>>();
      (dueHw || []).forEach((h) => {
        const list = hwByClass.get(h.class_id) || [];
        list.push(h);
        hwByClass.set(h.class_id, list);
      });

      for (const st of students || []) {
        const matchingHw = hwByClass.get(st.class_id) || [];
        if (matchingHw.length === 0) {
          summary.homeworkSkippedEmpty++;
          continue; // Never send empty homework digest!
        }
        const parentId = await resolveParentForStudent(school.id, st);
        if (!parentId) continue;

        const prefs = await getEffectiveAlertPreferences(
          school.id,
          parentId,
          st.id,
          school.quiet_hours_start,
          school.quiet_hours_end
        );
        if (!prefs.homework_reminder) continue;

        const overdueCount = matchingHw.filter((h) => h.due_date < effectiveDate).length;
        const dueSoonCount = matchingHw.length - overdueCount;
        const res = await dispatchParentAlert({
          schoolId: school.id,
          parentId,
          childId: st.id,
          alertType: "HOMEWORK_DIGEST",
          dedupKey: `hw:${st.id}:${effectiveDate}`,
          preferredChannel: prefs.preferred_channel,
          quietStart: prefs.quiet_hours_start,
          quietEnd: prefs.quiet_hours_end,
          title: `Daily Homework Digest (${matchingHw.length})`,
          titleUr: `آج کا ہوم ورک خلاصہ (${matchingHw.length})`,
          body: `${st.name} has ${dueSoonCount} task(s) due today/tomorrow and ${overdueCount} overdue (${matchingHw
            .slice(0, 2)
            .map((h) => h.subject)
            .join(", ")}).`,
          bodyUr: `${st.name} کے پاس ${matchingHw.length} ہوم ورک کام مکمل کرنے کے لیے ہیں۔`,
          category: "HOMEWORK",
          notifType: overdueCount > 0 ? "WARNING" : "INFO",
          forceClockMinutes,
        });
        if (res.status === "SENT") summary.homeworkSent++;
        if (res.status === "QUEUED") summary.homeworkQueued++;
      }
    }

    // 3. Fee Reminders (-3d, 0d, +3d) strictly for status = 'UNPAID'
    const { data: unpaidFees } = await db
      .from("fee_records")
      .select("id, student_id, month, year, amount, status")
      .eq("school_id", school.id)
      .eq("status", "UNPAID");

    for (const fee of unpaidFees || []) {
      const dueStr = computeDueYyyyMmDd(fee.month, Number(fee.year));
      if (!dueStr) continue;
      const diff = diffDaysYyyyMmDd(dueStr, effectiveDate);
      let milestone: "-3d" | "0d" | "+3d" | null = null;
      if (diff === 3) milestone = "-3d";
      else if (diff === 0) milestone = "0d";
      else if (diff === -3) milestone = "+3d";
      if (!milestone) continue;

      const st = studentMap.get(fee.student_id);
      if (!st) continue;
      const parentId = await resolveParentForStudent(school.id, st);
      if (!parentId) continue;

      const prefs = await getEffectiveAlertPreferences(
        school.id,
        parentId,
        st.id,
        school.quiet_hours_start,
        school.quiet_hours_end
      );
      if (!prefs.fee_reminder) continue;

      const title =
        milestone === "-3d"
          ? `Fee Due in 3 Days (${fee.month} ${fee.year})`
          : milestone === "0d"
          ? `Fee Due Today (${fee.month} ${fee.year})`
          : `Fee 3 Days Overdue (${fee.month} ${fee.year})`;
      const titleUr =
        milestone === "-3d"
          ? `فیس کی آخری تاریخ میں 3 دن باقی (${fee.month})`
          : milestone === "0d"
          ? `آج فیس کی آخری تاریخ ہے (${fee.month})`
          : `فیس کی ادائیگی میں 3 دن تاخیر (${fee.month})`;

      const amountFmt = (Number(fee.amount) || 0).toLocaleString("en-PK");
      const res = await dispatchParentAlert({
        schoolId: school.id,
        parentId,
        childId: st.id,
        alertType: "FEE_REMINDER",
        dedupKey: `fee:${fee.id}:${milestone}`,
        preferredChannel: prefs.preferred_channel,
        quietStart: prefs.quiet_hours_start,
        quietEnd: prefs.quiet_hours_end,
        title,
        titleUr,
        body: `${st.name}'s ${fee.month} ${fee.year} voucher (PKR ${amountFmt}) is pending payment (due ${dueStr}).`,
        bodyUr: `${st.name} کی ${fee.month} ${fee.year} کی فیس (${amountFmt} روپے) واجب الادا ہے۔`,
        category: "FEE",
        notifType: milestone === "+3d" ? "WARNING" : "INFO",
        forceClockMinutes,
      });
      if (res.status === "SENT") summary.feeRemindersSent++;
      if (res.status === "QUEUED") summary.feeRemindersQueued++;
    }
  }

  return NextResponse.json({ ok: true, ...summary });
}
