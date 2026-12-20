import { NextRequest, NextResponse } from "next/server";
import { getServiceSupabase } from "@/lib/supabase";
import { requireSessionUser } from "@/lib/serverAuth";

const PK_MOBILE_REGEX = /^(?:\+?92|0)3\d{2}-?\d{7}$/;

export async function PUT(req: NextRequest) {
  const auth = await requireSessionUser(req, ["STUDENT_PARENT"]);
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  try {
    const body = await req.json();
    const cleanName = String(body?.name || "").trim();
    const rawPhone = String(body?.phone || "").trim().replace(/\s+/g, "");
    const cleanEmail = String(body?.email || "").trim();

    if (!cleanName || cleanName.length < 2) {
      return NextResponse.json({ error: "Guardian name is required." }, { status: 400 });
    }
    if (!PK_MOBILE_REGEX.test(rawPhone)) {
      return NextResponse.json(
        { error: "Enter a valid Pakistani mobile number (03XX-XXXXXXX or +923XXXXXXXXX)." },
        { status: 400 }
      );
    }

    const db = getServiceSupabase();
    const { data: updatedUser, error: uErr } = await db
      .from("users")
      .update({
        name: cleanName,
        phone: rawPhone,
        email: cleanEmail || auth.user.email || null,
      })
      .eq("id", auth.user.id)
      .eq("school_id", auth.user.school_id)
      .select("id, school_id, name, identifier, phone, email, role, status")
      .single();

    if (uErr || !updatedUser) {
      return NextResponse.json({ error: uErr?.message || "Failed to update contact." }, { status: 500 });
    }

    // Keep linked child's parent_whatsapp synced
    await db
      .from("students")
      .update({ parent_whatsapp: rawPhone })
      .eq("school_id", auth.user.school_id)
      .or(`user_id.eq.${auth.user.id},student_id.eq.${auth.user.identifier}`);

    return NextResponse.json({ ok: true, user: updatedUser });
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }
}
