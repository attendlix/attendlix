import { NextRequest, NextResponse } from "next/server";
import { getServiceSupabase } from "@/lib/supabase";
import { requireSessionUser } from "@/lib/serverAuth";
import {
  dispatchParentAlert,
  getEffectiveAlertPreferences,
  resolveParentForStudent,
} from "@/lib/alertEngine";

interface IncomingAttRecord {
  student_id: string;
  student_name?: string;
  status: "PRESENT" | "ABSENT" | "LATE" | "LEAVE";
}

export async function POST(req: NextRequest) {
  const auth = await requireSessionUser(req, ["TEACHER", "PRINCIPAL", "ACCOUNTANT"]);
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  try {
    const body = await req.json();
    const date = String(body?.date || "").slice(0, 10);
    const records: IncomingAttRecord[] = Array.isArray(body?.records) ? body.records : [];
    const forceClockMinutes =
      typeof body?.forceClockMinutes === "number" ? body.forceClockMinutes : undefined;

    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || records.length === 0) {
      return NextResponse.json({ error: "Valid date and records are required." }, { status: 400 });
    }

    const schoolId = auth.user.school_id;
    const db = getServiceSupabase();

    const [{ data: schoolRow }, { data: studentsRows }] = await Promise.all([
      db
        .from("schools")
        .select("id, name, quiet_hours_start, quiet_hours_end")
        .eq("id", schoolId)
        .maybeSingle(),
      db
        .from("students")
        .select("id, school_id, name, roll_no, class_name, section, student_id, user_id, parent_whatsapp")
        .eq("school_id", schoolId)
        .in(
          "id",
          records.map((r) => r.student_id)
        ),
    ]);

    const studentMap = new Map((studentsRows || []).map((s) => [s.id, s]));
    const results: Array<{ studentId: string; kind: string; status: string }> = [];

    for (const rec of records) {
      const st = studentMap.get(rec.student_id);
      if (!st) continue;

      const parentId = await resolveParentForStudent(schoolId, st);
      if (!parentId) continue;

      const prefs = await getEffectiveAlertPreferences(
        schoolId,
        parentId,
        st.id,
        schoolRow?.quiet_hours_start,
        schoolRow?.quiet_hours_end
      );
      if (!prefs.absent_alert) continue;

      const absentDedup = `absent:${st.id}:${date}`;
      const correctionDedup = `absent-corr:${st.id}:${date}`;

      if (rec.status === "ABSENT") {
        const res = await dispatchParentAlert({
          schoolId,
          parentId,
          childId: st.id,
          alertType: "ABSENT",
          dedupKey: absentDedup,
          preferredChannel: prefs.preferred_channel,
          quietStart: prefs.quiet_hours_start,
          quietEnd: prefs.quiet_hours_end,
          title: `Absent Alert: ${st.name}`,
          titleUr: `غیر حاضری کی اطلاع: ${st.name}`,
          body: `${st.name} (${st.class_name || ""} ${st.section || ""}) was marked ABSENT on ${date}.`,
          bodyUr: `${st.name} کی حاضری ${date} کو غیر حاضر درج کی گئی ہے۔`,
          category: "ATTENDANCE",
          notifType: "WARNING",
          forceClockMinutes,
        });
        results.push({ studentId: st.id, kind: "ABSENT", status: res.status });
      } else {
        // Check if an ABSENT alert (SENT or QUEUED) existed for this child & date -> send 1 correction alert
        const { data: priorAbsent } = await db
          .from("alert_delivery_logs")
          .select("id, status")
          .eq("school_id", schoolId)
          .eq("dedup_key", absentDedup)
          .eq("channel", "IN_APP")
          .in("status", ["SENT", "QUEUED"])
          .maybeSingle();

        if (priorAbsent) {
          const statusLabel =
            rec.status === "PRESENT" ? "Present" : rec.status === "LATE" ? "Late" : "On Leave";
          const statusLabelUr =
            rec.status === "PRESENT" ? "حاضر" : rec.status === "LATE" ? "تاخیر" : "رخصت";
          const res = await dispatchParentAlert({
            schoolId,
            parentId,
            childId: st.id,
            alertType: "ABSENT_CORRECTION",
            dedupKey: correctionDedup,
            preferredChannel: prefs.preferred_channel,
            quietStart: prefs.quiet_hours_start,
            quietEnd: prefs.quiet_hours_end,
            title: `Attendance Updated: ${st.name}`,
            titleUr: `حاضری میں تصحیح: ${st.name}`,
            body: `Correction for ${date}: ${st.name}'s attendance has been updated from Absent to ${statusLabel}.`,
            bodyUr: `${date} کی تصحیح: ${st.name} کی حاضری غیر حاضر سے بدل کر ${statusLabelUr} کر دی گئی ہے۔`,
            category: "ATTENDANCE",
            notifType: "SUCCESS",
            forceClockMinutes,
          });
          results.push({ studentId: st.id, kind: "ABSENT_CORRECTION", status: res.status });
        }
      }
    }

    return NextResponse.json({ ok: true, processed: results });
  } catch {
    return NextResponse.json({ error: "Failed to process attendance alerts." }, { status: 500 });
  }
}
