import { getServiceSupabase } from "@/lib/supabase";
import { getKarachiClock, isTimeInsideQuietWindow } from "@/lib/serverAuth";

export type AlertType =
  | "ABSENT"
  | "ABSENT_CORRECTION"
  | "HOMEWORK_DIGEST"
  | "FEE_REMINDER"
  | "TEST";

export interface DispatchParentAlertParams {
  schoolId: string;
  parentId: string;
  childId: string;
  alertType: AlertType;
  dedupKey: string;
  preferredChannel?: string;
  quietStart?: string;
  quietEnd?: string;
  title: string;
  titleUr: string;
  body: string;
  bodyUr: string;
  category: "ATTENDANCE" | "HOMEWORK" | "FEE" | "SYSTEM" | "ACCOUNT";
  notifType?: "INFO" | "SUCCESS" | "WARNING" | "ERROR";
  forceClockMinutes?: number; // For deterministic testing or overrides
}

export async function resolveParentForStudent(
  schoolId: string,
  student: {
    id: string;
    student_id?: string | null;
    user_id?: string | null;
    parent_whatsapp?: string | null;
  }
): Promise<string | null> {
  if (student.user_id) return student.user_id;
  const db = getServiceSupabase();
  const { data: users } = await db
    .from("users")
    .select("id, identifier, phone, role")
    .eq("school_id", schoolId)
    .eq("role", "STUDENT_PARENT")
    .eq("status", "ACTIVE");

  if (!users || users.length === 0) return null;
  const code = (student.student_id || "").trim().toLowerCase();
  const phoneDigits = (student.parent_whatsapp || "").replace(/\D/g, "");
  const match = users.find(
    (u) =>
      u.id === student.id ||
      (code && (u.identifier || "").trim().toLowerCase() === code) ||
      (phoneDigits && (u.phone || "").replace(/\D/g, "") === phoneDigits)
  );
  return match?.id || null;
}

export async function getEffectiveAlertPreferences(
  schoolId: string,
  parentId: string,
  childId: string,
  schoolQuietStart?: string | null,
  schoolQuietEnd?: string | null
) {
  const db = getServiceSupabase();
  const { data: pref } = await db
    .from("parent_alert_preferences")
    .select("*")
    .eq("school_id", schoolId)
    .eq("parent_id", parentId)
    .eq("child_id", childId)
    .maybeSingle();

  return {
    absent_alert: pref ? Boolean(pref.absent_alert) : true,
    homework_reminder: pref ? Boolean(pref.homework_reminder) : true,
    fee_reminder: pref ? Boolean(pref.fee_reminder) : true,
    preferred_channel: (pref?.preferred_channel || "IN_APP") as "IN_APP" | "WHATSAPP" | "SMS",
    quiet_hours_start: pref?.quiet_hours_start || schoolQuietStart || "20:00:00",
    quiet_hours_end: pref?.quiet_hours_end || schoolQuietEnd || "07:00:00",
    language: (pref?.language || "en") as "en" | "ur",
  };
}

export async function dispatchParentAlert(params: DispatchParentAlertParams): Promise<{
  status: "SENT" | "QUEUED" | "DEDUPED" | "ERROR";
  reason?: string;
}> {
  const db = getServiceSupabase();

  // 1. Dedup check on (school_id, dedup_key, 'IN_APP')
  const { data: existing } = await db
    .from("alert_delivery_logs")
    .select("id, status")
    .eq("school_id", params.schoolId)
    .eq("dedup_key", params.dedupKey)
    .eq("channel", "IN_APP")
    .maybeSingle();

  if (existing && (existing.status === "SENT" || existing.status === "QUEUED")) {
    return { status: "DEDUPED" };
  }

  const clock = getKarachiClock();
  const curMins =
    typeof params.forceClockMinutes === "number" ? params.forceClockMinutes : clock.totalMinutes;
  const qStart = params.quietStart || "20:00:00";
  const qEnd = params.quietEnd || "07:00:00";
  const inQuiet = isTimeInsideQuietWindow(curMins, qStart, qEnd);

  // If WhatsApp/SMS was requested/configured without credentials, record honest UNCONNECTED status
  if (params.preferredChannel === "WHATSAPP" || params.preferredChannel === "SMS") {
    const extConnected =
      params.preferredChannel === "WHATSAPP"
        ? Boolean(process.env.META_WHATSAPP_TOKEN && process.env.META_WHATSAPP_PHONE_ID)
        : Boolean(process.env.TWILIO_ACCOUNT_SID && process.env.TWILIO_AUTH_TOKEN && process.env.TWILIO_FROM_NUMBER);
    if (!extConnected) {
      await db.from("alert_delivery_logs").upsert(
        [
          {
            school_id: params.schoolId,
            parent_id: params.parentId,
            child_id: params.childId,
            alert_type: params.alertType,
            dedup_key: params.dedupKey,
            channel: params.preferredChannel,
            status: "UNCONNECTED",
            reason: `${params.preferredChannel} credentials not configured; falling back to IN_APP.`,
            title: params.title,
            body: params.body,
          },
        ],
        { onConflict: "school_id,dedup_key,channel" }
      );
    }
  }

  if (inQuiet) {
    const { error: qErr } = await db.from("alert_delivery_logs").upsert(
      [
        {
          school_id: params.schoolId,
          parent_id: params.parentId,
          child_id: params.childId,
          alert_type: params.alertType,
          dedup_key: params.dedupKey,
          channel: "IN_APP",
          status: "QUEUED",
          reason: `Queued during quiet hours (${qStart}–${qEnd} PKT)`,
          title: params.title,
          body: JSON.stringify({
            titleUr: params.titleUr,
            body: params.body,
            bodyUr: params.bodyUr,
            category: params.category,
            notifType: params.notifType || "INFO",
          }),
        },
      ],
      { onConflict: "school_id,dedup_key,channel" }
    );
    if (qErr) return { status: "ERROR", reason: qErr.message };
    return { status: "QUEUED" };
  }

  const notifId = `notif-al-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
  const { error: nErr } = await db.from("notifications").insert([
    {
      id: notifId,
      school_id: params.schoolId,
      target_role: "STUDENT_PARENT",
      target_user_id: params.parentId,
      title: params.title,
      title_ur: params.titleUr,
      message: params.body,
      message_ur: params.bodyUr,
      type: params.notifType || "INFO",
      category: params.category,
      read: false,
      is_read: false,
      created_at: new Date().toISOString(),
    },
  ]);

  if (nErr) {
    await db.from("alert_delivery_logs").upsert(
      [
        {
          school_id: params.schoolId,
          parent_id: params.parentId,
          child_id: params.childId,
          alert_type: params.alertType,
          dedup_key: params.dedupKey,
          channel: "IN_APP",
          status: "FAILED",
          reason: nErr.message,
          title: params.title,
          body: params.body,
        },
      ],
      { onConflict: "school_id,dedup_key,channel" }
    );
    return { status: "ERROR", reason: nErr.message };
  }

  await db.from("alert_delivery_logs").upsert(
    [
      {
        school_id: params.schoolId,
        parent_id: params.parentId,
        child_id: params.childId,
        alert_type: params.alertType,
        dedup_key: params.dedupKey,
        channel: "IN_APP",
        status: "SENT",
        reason: null,
        title: params.title,
        body: params.body,
      },
    ],
    { onConflict: "school_id,dedup_key,channel" }
  );

  return { status: "SENT" };
}

export async function flushQueuedAlertsForSchool(
  schoolId: string,
  schoolQuietStart?: string | null,
  schoolQuietEnd?: string | null,
  forceClockMinutes?: number
): Promise<{ flushed: number; skippedQuiet: number }> {
  const db = getServiceSupabase();
  const { data: queuedRows } = await db
    .from("alert_delivery_logs")
    .select("*")
    .eq("school_id", schoolId)
    .eq("channel", "IN_APP")
    .eq("status", "QUEUED");

  if (!queuedRows || queuedRows.length === 0) {
    return { flushed: 0, skippedQuiet: 0 };
  }

  const clock = getKarachiClock();
  const curMins = typeof forceClockMinutes === "number" ? forceClockMinutes : clock.totalMinutes;
  let flushed = 0;
  let skippedQuiet = 0;

  for (const row of queuedRows) {
    const prefs = await getEffectiveAlertPreferences(
      schoolId,
      row.parent_id,
      row.child_id,
      schoolQuietStart,
      schoolQuietEnd
    );
    if (isTimeInsideQuietWindow(curMins, prefs.quiet_hours_start, prefs.quiet_hours_end)) {
      skippedQuiet++;
      continue;
    }

    let payload = {
      titleUr: row.title,
      body: row.body,
      bodyUr: row.body,
      category:
        row.alert_type === "FEE_REMINDER"
          ? "FEE"
          : row.alert_type === "HOMEWORK_DIGEST"
          ? "HOMEWORK"
          : "ATTENDANCE",
      notifType: "INFO",
    };
    try {
      const parsed = JSON.parse(row.body);
      if (parsed && typeof parsed.body === "string") {
        payload = { ...payload, ...parsed };
      }
    } catch {
      // Plain text body fallback
    }

    const notifId = `notif-fl-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
    const { error: insErr } = await db.from("notifications").insert([
      {
        id: notifId,
        school_id: schoolId,
        target_role: "STUDENT_PARENT",
        target_user_id: row.parent_id,
        title: row.title,
        title_ur: payload.titleUr,
        message: payload.body,
        message_ur: payload.bodyUr,
        type: payload.notifType,
        category: payload.category,
        read: false,
        is_read: false,
        created_at: new Date().toISOString(),
      },
    ]);

    if (!insErr) {
      await db
        .from("alert_delivery_logs")
        .update({
          status: "SENT",
          reason: "Delivered after quiet hours ended",
          body: payload.body,
        })
        .eq("id", row.id);
      flushed++;
    }
  }

  return { flushed, skippedQuiet };
}
