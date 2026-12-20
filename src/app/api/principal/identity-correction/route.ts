import { NextRequest, NextResponse } from "next/server";
import { getServiceSupabase } from "@/lib/supabase";
import { requireSessionUser } from "@/lib/serverAuth";

export async function GET(req: NextRequest) {
  const auth = await requireSessionUser(req, ["PRINCIPAL"]);
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const db = getServiceSupabase();
  const statusFilter = req.nextUrl.searchParams.get("status");

  let q = db
    .from("identity_correction_requests")
    .select("*")
    .eq("school_id", auth.user.school_id)
    .order("created_at", { ascending: false });

  if (statusFilter && ["PENDING", "APPROVED", "REJECTED"].includes(statusFilter)) {
    q = q.eq("status", statusFilter);
  }

  const [{ data: requests, error }, { data: students }] = await Promise.all([
    q,
    db
      .from("students")
      .select("id, name, roll_no, class_name, section, student_id")
      .eq("school_id", auth.user.school_id),
  ]);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  const stuMap = new Map((students || []).map((s) => [s.id, s]));
  const enriched = (requests || []).map((r) => ({
    ...r,
    student: stuMap.get(r.student_id) || null,
  }));

  return NextResponse.json({ requests: enriched });
}
