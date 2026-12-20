import { NextRequest, NextResponse } from "next/server";
import { getServiceSupabase } from "@/lib/supabase";
import { requireSessionUser, verifyParentChildOwnership } from "@/lib/serverAuth";

export async function GET(req: NextRequest) {
  const auth = await requireSessionUser(req, ["STUDENT_PARENT"]);
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const requestedChildId = req.nextUrl.searchParams.get("childId");
  const child = await verifyParentChildOwnership(auth.user, requestedChildId);
  if (!child) {
    return NextResponse.json({ error: "Child record not accessible." }, { status: 403 });
  }

  const db = getServiceSupabase();
  const { data, error } = await db
    .from("identity_correction_requests")
    .select("*")
    .eq("school_id", auth.user.school_id)
    .eq("student_id", child.id)
    .eq("requested_by_user_id", auth.user.id)
    .order("created_at", { ascending: false });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  return NextResponse.json({ requests: data || [] });
}

export async function POST(req: NextRequest) {
  const auth = await requireSessionUser(req, ["STUDENT_PARENT"]);
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  try {
    const body = await req.json();
    const child = await verifyParentChildOwnership(auth.user, body?.childId);
    if (!child) {
      return NextResponse.json({ error: "Child record not accessible." }, { status: 403 });
    }

    const reqName = String(body?.requested_name || "").trim() || null;
    const reqRoll = String(body?.requested_roll_no || "").trim() || null;
    const reason = String(body?.reason || "").trim();

    if (!reqName && !reqRoll) {
      return NextResponse.json(
        { error: "Provide a corrected student name or roll number." },
        { status: 400 }
      );
    }
    if (reason.length < 3) {
      return NextResponse.json({ error: "Please state the reason for correction." }, { status: 400 });
    }

    const db = getServiceSupabase();
    const { data: created, error } = await db
      .from("identity_correction_requests")
      .insert([
        {
          school_id: auth.user.school_id,
          student_id: child.id,
          requested_by_user_id: auth.user.id,
          requested_name: reqName,
          requested_roll_no: reqRoll,
          reason,
          status: "PENDING",
        },
      ])
      .select("*")
      .single();

    if (error || !created) {
      return NextResponse.json({ error: error?.message || "Could not submit request." }, { status: 500 });
    }

    // Notify Principal in-app about the pending correction request
    await db.from("notifications").insert([
      {
        id: `notif-icr-${Date.now().toString(36)}`,
        school_id: auth.user.school_id,
        target_role: "PRINCIPAL",
        target_user_id: null,
        title: `Identity Correction Request: ${child.name}`,
        title_ur: `نام/رول نمبر کی تصحیح کی درخواست: ${child.name}`,
        message: `Parent requested ${reqName ? `name "${reqName}"` : ""}${reqName && reqRoll ? " & " : ""}${reqRoll ? `roll #${reqRoll}` : ""} (${reason}).`,
        message_ur: `والدین نے ${child.name} کے شناختی کوائف میں تصحیح کی درخواست بھیجی ہے۔`,
        type: "INFO",
        category: "ADMISSION",
        read: false,
        is_read: false,
        created_at: new Date().toISOString(),
      },
    ]);

    return NextResponse.json({ ok: true, request: created }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }
}
