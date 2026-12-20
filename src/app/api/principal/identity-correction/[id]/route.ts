import { NextRequest, NextResponse } from "next/server";
import { getServiceSupabase } from "@/lib/supabase";
import { requireSessionUser } from "@/lib/serverAuth";

export async function PATCH(
  req: NextRequest,
  context: { params: { id: string } }
) {
  const auth = await requireSessionUser(req, ["PRINCIPAL"]);
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  try {
    const id = context.params?.id;
    const body = await req.json();
    const action = String(body?.action || "").toUpperCase();
    const note = String(body?.note || "").trim();

    if (action !== "APPROVE" && action !== "REJECT") {
      return NextResponse.json({ error: "Invalid action (APPROVE or REJECT)." }, { status: 400 });
    }

    const db = getServiceSupabase();
    const { data: reqRow, error: fetchErr } = await db
      .from("identity_correction_requests")
      .select("*")
      .eq("id", id)
      .eq("school_id", auth.user.school_id)
      .maybeSingle();

    if (fetchErr || !reqRow) {
      return NextResponse.json({ error: "Request not found." }, { status: 404 });
    }
    if (reqRow.status !== "PENDING") {
      return NextResponse.json({ error: "Request has already been reviewed." }, { status: 409 });
    }

    const { data: studentRow } = await db
      .from("students")
      .select("*")
      .eq("id", reqRow.student_id)
      .eq("school_id", auth.user.school_id)
      .maybeSingle();

    if (!studentRow) {
      return NextResponse.json({ error: "Linked student not found." }, { status: 404 });
    }

    let updatedStudent = studentRow;
    if (action === "APPROVE") {
      const nextName = reqRow.requested_name ? String(reqRow.requested_name).trim() : studentRow.name;
      const nextRoll = reqRow.requested_roll_no
        ? String(reqRow.requested_roll_no).trim()
        : studentRow.roll_no;

      // Enforce roll uniqueness within class if roll changed
      if (nextRoll !== studentRow.roll_no) {
        const { data: conflict } = await db
          .from("students")
          .select("id")
          .eq("school_id", auth.user.school_id)
          .eq("class_id", studentRow.class_id)
          .eq("roll_no", nextRoll)
          .neq("id", studentRow.id)
          .maybeSingle();
        if (conflict) {
          return NextResponse.json(
            { error: `Roll #${nextRoll} is already assigned to another student in this class.` },
            { status: 409 }
          );
        }
      }

      const { data: stuUpd, error: stuErr } = await db
        .from("students")
        .update({ name: nextName, roll_no: nextRoll })
        .eq("id", studentRow.id)
        .eq("school_id", auth.user.school_id)
        .select("*")
        .single();

      if (stuErr || !stuUpd) {
        return NextResponse.json(
          { error: stuErr?.message || "Failed to update student record." },
          { status: 500 }
        );
      }
      updatedStudent = stuUpd;

      // Record student_history audit entry
      await db.from("student_history").insert([
        {
          school_id: auth.user.school_id,
          student_id: studentRow.id,
          action_type: "IDENTITY_CORRECTED",
          from_class_id: studentRow.class_id,
          to_class_id: studentRow.class_id,
          from_status: studentRow.status,
          to_status: studentRow.status,
          reason: note || reqRow.reason,
          metadata: {
            previous_name: studentRow.name,
            new_name: nextName,
            previous_roll_no: studentRow.roll_no,
            new_roll_no: nextRoll,
            request_id: reqRow.id,
          },
          actor_user_id: auth.user.id,
          actor_name: auth.user.name,
        },
      ]);
    }

    const nextReqStatus = action === "APPROVE" ? "APPROVED" : "REJECTED";
    const { data: reviewedReq, error: revErr } = await db
      .from("identity_correction_requests")
      .update({
        status: nextReqStatus,
        reviewed_by: auth.user.id,
        reviewed_at: new Date().toISOString(),
      })
      .eq("id", reqRow.id)
      .eq("school_id", auth.user.school_id)
      .select("*")
      .single();

    if (revErr || !reviewedReq) {
      return NextResponse.json({ error: revErr?.message || "Could not finalize review." }, { status: 500 });
    }

    // Scoped in-app notice to requesting parent
    await db.from("notifications").insert([
      {
        id: `notif-icr-res-${Date.now().toString(36)}`,
        school_id: auth.user.school_id,
        target_role: "STUDENT_PARENT",
        target_user_id: reqRow.requested_by_user_id,
        title:
          action === "APPROVE"
            ? `Identity Correction Approved (${updatedStudent.name})`
            : `Identity Correction Declined`,
        title_ur:
          action === "APPROVE"
            ? `شناختی کوائف کی تصحیح منظور ہو گئی`
            : `شناختی کوائف کی درخواست مسترد ہو گئی`,
        message:
          action === "APPROVE"
            ? `Updated student details: ${updatedStudent.name} (Roll #${updatedStudent.roll_no}).`
            : `Principal declined your correction request${note ? `: ${note}` : "."}`,
        message_ur:
          action === "APPROVE"
            ? `طالب علم کے کوائف اپ ڈیٹ ہو گئے: ${updatedStudent.name} (رول #${updatedStudent.roll_no})۔`
            : `پرنسپل نے شناختی تصحیح کی درخواست مسترد کر دی۔`,
        type: action === "APPROVE" ? "SUCCESS" : "WARNING",
        category: "ACCOUNT",
        read: false,
        is_read: false,
        created_at: new Date().toISOString(),
      },
    ]);

    return NextResponse.json({
      ok: true,
      request: reviewedReq,
      student: updatedStudent,
    });
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }
}
