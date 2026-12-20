import { NextRequest, NextResponse } from "next/server";
import { getServiceSupabase } from "@/lib/supabase";
import {
  getChannelProviderStatus,
  getKarachiClock,
  isTimeInsideQuietWindow,
  requireSessionUser,
  verifyParentChildOwnership,
} from "@/lib/serverAuth";

export async function POST(req: NextRequest) {
  const auth = await requireSessionUser(req, ["STUDENT_PARENT"]);
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const parent = auth.user;
  try {
    const body = await req.json().catch(() => ({}));
    const child = await verifyParentChildOwnership(parent, body?.childId);
    if (!child) {
      return NextResponse.json({ error: "Child record not accessible for this parent." }, { status: 403 });
    }

    const db = getServiceSupabase();
    const { data: pref } = await db
      .from("parent_alert_preferences")
      .select("quiet_hours_start, quiet_hours_end, language")
      .eq("school_id", parent.school_id)
      .eq("parent_id", parent.id)
      .eq("child_id", child.id)
      .maybeSingle();

    const clock = getKarachiClock();
    const qStart = pref?.quiet_hours_start || "20:00:00";
    const qEnd = pref?.quiet_hours_end || "07:00:00";
    const inQuietHours = isTimeInsideQuietWindow(clock.totalMinutes, qStart, qEnd);

    const notifId = `notif-test-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
    const title = "[TEST] Parent In-App Alert";
    const titleUr = "[ٹیسٹ] والدین الرٹ";
    const message = `Test alert verified for ${child.name} (${child.class_name || ""} ${child.section || ""}). In-app delivery is active.${
      inQuietHours ? " (Note: scheduled automated alerts queue during quiet hours.)" : ""
    }`;
    const messageUr = `${child.name} کے لیے ٹیسٹ الرٹ موصول ہو گیا۔ ان ایپ ترسیل فعال ہے۔`;
    const nowIso = new Date().toISOString();

    const { data: notifRow, error: notifErr } = await db
      .from("notifications")
      .insert([
        {
          id: notifId,
          school_id: parent.school_id,
          target_role: "STUDENT_PARENT",
          target_user_id: parent.id,
          title,
          title_ur: titleUr,
          message,
          message_ur: messageUr,
          type: "INFO",
          category: "SYSTEM",
          read: false,
          is_read: false,
          created_at: nowIso,
        },
      ])
      .select("*")
      .single();

    if (notifErr || !notifRow) {
      return NextResponse.json(
        { error: notifErr?.message || "Could not create test alert." },
        { status: 500 }
      );
    }

    const dedupKey = `test:${child.id}:${Date.now()}`;
    const { data: logRow } = await db
      .from("alert_delivery_logs")
      .insert([
        {
          school_id: parent.school_id,
          parent_id: parent.id,
          child_id: child.id,
          alert_type: "TEST",
          dedup_key: dedupKey,
          channel: "IN_APP",
          status: "SENT",
          reason: inQuietHours
            ? "Delivered immediately for manual test (scheduled alerts queue during quiet hours)"
            : null,
          title,
          body: message,
        },
      ])
      .select("*")
      .single();

    return NextResponse.json({
      success: true,
      notification: notifRow,
      deliveryLog: logRow || null,
      inQuietHours,
      channelStatus: getChannelProviderStatus(),
    });
  } catch {
    return NextResponse.json({ error: "Failed to dispatch test alert." }, { status: 500 });
  }
}
