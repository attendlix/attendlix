import { NextRequest, NextResponse } from "next/server";
import { getServiceSupabase } from "@/lib/supabase";
import {
  getChannelProviderStatus,
  requireSessionUser,
  sqlTimeToMinutes,
  verifyParentChildOwnership,
} from "@/lib/serverAuth";

function normalizeSqlTime(input: unknown, fallback: string): string {
  const raw = String(input || "").trim();
  const hhmm24 = raw.match(/^([01]?\d|2[0-3]):([0-5]\d)(?::([0-5]\d))?$/);
  if (hhmm24) {
    return `${String(Number(hhmm24[1])).padStart(2, "0")}:${hhmm24[2]}:${hhmm24[3] || "00"}`;
  }
  const mins = sqlTimeToMinutes(raw);
  if (/^\d{1,2}:\d{2}\s*(AM|PM)$/i.test(raw)) {
    const h = Math.floor(mins / 60) % 24;
    const m = mins % 60;
    return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:00`;
  }
  return fallback;
}

export async function GET(req: NextRequest) {
  const auth = await requireSessionUser(req, ["STUDENT_PARENT"]);
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const parent = auth.user;
  const requestedChildId = req.nextUrl.searchParams.get("childId");
  const child = await verifyParentChildOwnership(parent, requestedChildId);
  if (!child) {
    return NextResponse.json({ error: "Child record not accessible for this parent." }, { status: 403 });
  }

  const db = getServiceSupabase();
  const [{ data: pref }, { data: schoolRow }] = await Promise.all([
    db
      .from("parent_alert_preferences")
      .select("*")
      .eq("school_id", parent.school_id)
      .eq("parent_id", parent.id)
      .eq("child_id", child.id)
      .maybeSingle(),
    db
      .from("schools")
      .select("quiet_hours_start, quiet_hours_end, homework_digest_time")
      .eq("id", parent.school_id)
      .maybeSingle(),
  ]);

  const channelStatus = getChannelProviderStatus();
  const preferences = pref || {
    id: null,
    parent_id: parent.id,
    school_id: parent.school_id,
    child_id: child.id,
    absent_alert: true,
    homework_reminder: true,
    fee_reminder: true,
    preferred_channel: "IN_APP",
    quiet_hours_start: normalizeSqlTime(schoolRow?.quiet_hours_start, "20:00:00"),
    quiet_hours_end: normalizeSqlTime(schoolRow?.quiet_hours_end, "07:00:00"),
    language: "en",
    updated_at: null,
  };

  return NextResponse.json({
    preferences,
    channelStatus,
    homeworkDigestTime: schoolRow?.homework_digest_time || "17:00:00",
  });
}

export async function PUT(req: NextRequest) {
  const auth = await requireSessionUser(req, ["STUDENT_PARENT"]);
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const parent = auth.user;
  try {
    const body = await req.json();
    const child = await verifyParentChildOwnership(parent, body?.childId);
    if (!child) {
      return NextResponse.json({ error: "Child record not accessible for this parent." }, { status: 403 });
    }

    const channelStatus = getChannelProviderStatus();
    const reqChannel = String(body?.preferred_channel || "IN_APP").toUpperCase();
    if (!["IN_APP", "WHATSAPP", "SMS"].includes(reqChannel)) {
      return NextResponse.json({ error: "Invalid delivery channel." }, { status: 400 });
    }
    if (reqChannel === "WHATSAPP" && !channelStatus.WHATSAPP.connected) {
      return NextResponse.json(
        { error: channelStatus.WHATSAPP.reason || "WhatsApp delivery is not connected yet." },
        { status: 400 }
      );
    }
    if (reqChannel === "SMS" && !channelStatus.SMS.connected) {
      return NextResponse.json(
        { error: channelStatus.SMS.reason || "SMS delivery is not connected yet." },
        { status: 400 }
      );
    }

    const language = body?.language === "ur" ? "ur" : "en";
    const payload = {
      parent_id: parent.id,
      school_id: parent.school_id,
      child_id: child.id,
      absent_alert: Boolean(body?.absent_alert),
      homework_reminder: Boolean(body?.homework_reminder),
      fee_reminder: Boolean(body?.fee_reminder),
      preferred_channel: reqChannel,
      quiet_hours_start: normalizeSqlTime(body?.quiet_hours_start, "20:00:00"),
      quiet_hours_end: normalizeSqlTime(body?.quiet_hours_end, "07:00:00"),
      language,
      updated_at: new Date().toISOString(),
    };

    const db = getServiceSupabase();
    const { data, error } = await db
      .from("parent_alert_preferences")
      .upsert(payload, { onConflict: "school_id,parent_id,child_id" })
      .select("*")
      .single();

    if (error || !data) {
      return NextResponse.json(
        { error: error?.message || "Failed to save alert preferences." },
        { status: 500 }
      );
    }

    return NextResponse.json({
      preferences: data,
      channelStatus,
    });
  } catch {
    return NextResponse.json({ error: "Invalid payload." }, { status: 400 });
  }
}
