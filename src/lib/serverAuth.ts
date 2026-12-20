import crypto from "crypto";
import { NextRequest } from "next/server";
import { getServiceSupabase } from "@/lib/supabase";
import { UserRole } from "@/lib/types";

export const SESSION_COOKIE_NAME = "attendlix_session";
const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7; // 7 days

export interface SessionPayload {
  userId: string;
  schoolId: string;
  role: UserRole;
  identifier: string;
  exp: number;
}

export interface VerifiedDbUser {
  id: string;
  school_id: string;
  name: string;
  identifier: string;
  phone?: string | null;
  email?: string | null;
  role: UserRole;
  status: string;
}

function getSigningSecret(): string {
  const explicit = process.env.SESSION_SECRET;
  if (explicit && explicit.trim().length >= 16) return explicit.trim();

  const serviceRole = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (serviceRole && process.env.NODE_ENV !== "production") {
    return crypto
      .createHmac("sha256", "attendlix-local-dev-session-fallback")
      .update(serviceRole)
      .digest("hex");
  }
  if (serviceRole) {
    // Allow fallback when service role exists so app stays functional until SESSION_SECRET is set
    return crypto
      .createHmac("sha256", "attendlix-session-secret-derived-v1")
      .update(serviceRole)
      .digest("hex");
  }
  throw new Error("Server session signing secret is missing (set SESSION_SECRET).");
}

function toBase64Url(input: Buffer | string): string {
  return Buffer.from(input)
    .toString("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/g, "");
}

function fromBase64Url(input: string): string {
  const padded = input.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((input.length + 3) % 4);
  return Buffer.from(padded, "base64").toString("utf8");
}

export function signSessionToken(payload: Omit<SessionPayload, "exp">): string {
  const full: SessionPayload = {
    ...payload,
    exp: Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS,
  };
  const encoded = toBase64Url(JSON.stringify(full));
  const sig = toBase64Url(
    crypto.createHmac("sha256", getSigningSecret()).update(encoded).digest()
  );
  return `${encoded}.${sig}`;
}

export function verifySessionToken(token: string | undefined | null): SessionPayload | null {
  if (!token || !token.includes(".")) return null;
  const [encoded, sig] = token.split(".");
  if (!encoded || !sig) return null;

  try {
    const expected = toBase64Url(
      crypto.createHmac("sha256", getSigningSecret()).update(encoded).digest()
    );
    const sigBuf = Buffer.from(sig);
    const expBuf = Buffer.from(expected);
    if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
      return null;
    }
    const parsed = JSON.parse(fromBase64Url(encoded)) as SessionPayload;
    if (!parsed?.userId || !parsed?.schoolId || !parsed?.role || !parsed?.exp) return null;
    if (parsed.exp < Math.floor(Date.now() / 1000)) return null;
    return parsed;
  } catch {
    return null;
  }
}

export async function requireSessionUser(
  req: NextRequest,
  allowedRoles?: UserRole[]
): Promise<{ user: VerifiedDbUser } | { error: string; status: number }> {
  const rawCookie = req.cookies.get(SESSION_COOKIE_NAME)?.value;
  const session = verifySessionToken(rawCookie);
  if (!session) {
    return { error: "Unauthenticated session.", status: 401 };
  }

  const db = getServiceSupabase();
  const { data: user, error } = await db
    .from("users")
    .select("id, school_id, name, identifier, phone, email, role, status")
    .eq("id", session.userId)
    .eq("school_id", session.schoolId)
    .maybeSingle();

  if (error || !user) {
    return { error: "User account not found.", status: 401 };
  }

  if ((user.status || "ACTIVE").toUpperCase() !== "ACTIVE") {
    return { error: "User account is not active.", status: 403 };
  }

  if (allowedRoles && !allowedRoles.includes(user.role as UserRole)) {
    return { error: "Forbidden for this role.", status: 403 };
  }

  return { user: user as VerifiedDbUser };
}

export async function verifyParentChildOwnership(
  parentUser: VerifiedDbUser,
  requestedChildId?: string | null
) {
  const db = getServiceSupabase();
  const cleanChildId = (requestedChildId || "").trim();

  if (cleanChildId) {
    const { data: student, error } = await db
      .from("students")
      .select("id, school_id, class_id, class_name, section, name, roll_no, parent_whatsapp, student_id, user_id, status")
      .eq("id", cleanChildId)
      .eq("school_id", parentUser.school_id)
      .maybeSingle();

    if (error || !student) return null;

    const ownsByUserId = student.user_id && student.user_id === parentUser.id;
    const ownsByCode =
      student.student_id &&
      parentUser.identifier &&
      student.student_id.trim().toLowerCase() === parentUser.identifier.trim().toLowerCase();
    const ownsByPhone =
      student.parent_whatsapp &&
      parentUser.phone &&
      student.parent_whatsapp.replace(/\D/g, "") === parentUser.phone.replace(/\D/g, "");

    if (!ownsByUserId && !ownsByCode && !ownsByPhone) return null;
    return student;
  }

  // Resolve primary child linked to this parent
  const { data: students } = await db
    .from("students")
    .select("id, school_id, class_id, class_name, section, name, roll_no, parent_whatsapp, student_id, user_id, status")
    .eq("school_id", parentUser.school_id);

  if (!students || students.length === 0) return null;
  return (
    students.find(
      (s) =>
        s.user_id === parentUser.id ||
        (s.student_id &&
          parentUser.identifier &&
          s.student_id.trim().toLowerCase() === parentUser.identifier.trim().toLowerCase()) ||
        (s.parent_whatsapp &&
          parentUser.phone &&
          s.parent_whatsapp.replace(/\D/g, "") === parentUser.phone.replace(/\D/g, ""))
    ) || null
  );
}

export function getChannelProviderStatus() {
  const whatsappConnected = Boolean(
    process.env.META_WHATSAPP_TOKEN && process.env.META_WHATSAPP_PHONE_ID
  );
  const smsConnected = Boolean(
    process.env.TWILIO_ACCOUNT_SID &&
      process.env.TWILIO_AUTH_TOKEN &&
      process.env.TWILIO_FROM_NUMBER
  );
  return {
    IN_APP: { connected: true, reason: null },
    WHATSAPP: {
      connected: whatsappConnected,
      reason: whatsappConnected ? null : "WhatsApp Cloud API credentials not configured yet",
    },
    SMS: {
      connected: smsConnected,
      reason: smsConnected ? null : "SMS provider (Twilio) credentials not configured yet",
    },
  };
}

export function getKarachiClock(): { dateStr: string; timeStr: string; totalMinutes: number } {
  const now = new Date();
  const fmt = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Karachi",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  });
  const parts = fmt.formatToParts(now);
  const getPart = (type: string) => parts.find((p) => p.type === type)?.value || "00";
  const dateStr = `${getPart("year")}-${getPart("month")}-${getPart("day")}`;
  const hh = Number(getPart("hour")) % 24;
  const mm = Number(getPart("minute"));
  const ss = getPart("second");
  const timeStr = `${String(hh).padStart(2, "0")}:${String(mm).padStart(2, "0")}:${ss}`;
  return { dateStr, timeStr, totalMinutes: hh * 60 + mm };
}

export function sqlTimeToMinutes(timeStr: string): number {
  const m = (timeStr || "").trim().match(/^(\d{1,2}):(\d{2})(?::\d{2})?(?:\s*(AM|PM))?$/i);
  if (!m) return 0;
  let hh = Number(m[1]);
  const mm = Number(m[2]);
  const ampm = m[3]?.toUpperCase();
  if (ampm === "PM" && hh !== 12) hh += 12;
  if (ampm === "AM" && hh === 12) hh = 0;
  return hh * 60 + mm;
}

export function isTimeInsideQuietWindow(
  currentMinutes: number,
  startSqlTime: string,
  endSqlTime: string
): boolean {
  const start = sqlTimeToMinutes(startSqlTime);
  const end = sqlTimeToMinutes(endSqlTime);
  if (start === end) return false;
  if (start < end) {
    return currentMinutes >= start && currentMinutes < end;
  }
  // Overnight quiet hours e.g. 20:00 -> 07:00
  return currentMinutes >= start || currentMinutes < end;
}
