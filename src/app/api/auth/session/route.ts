import { NextRequest, NextResponse } from "next/server";
import { getServiceSupabase } from "@/lib/supabase";
import { normalizePakistaniPhone } from "@/lib/whatsapp";
import {
  SESSION_COOKIE_NAME,
  requireSessionUser,
  signSessionToken,
} from "@/lib/serverAuth";
import { UserRole } from "@/lib/types";

export async function GET(req: NextRequest) {
  const auth = await requireSessionUser(req);
  if ("error" in auth) {
    return NextResponse.json({ authenticated: false }, { status: 200 });
  }
  return NextResponse.json({ authenticated: true, user: auth.user }, { status: 200 });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const cleanId = String(body?.identifier || "").trim().toLowerCase();
    const cleanPass = String(body?.password || "").trim();

    if (!cleanId || !cleanPass) {
      return NextResponse.json({ error: "Identifier and password are required." }, { status: 400 });
    }

    const db = getServiceSupabase();
    const { data: users, error } = await db
      .from("users")
      .select("id, school_id, name, identifier, phone, email, password_hash, role, status");

    if (error || !users) {
      return NextResponse.json({ error: "Failed to verify account." }, { status: 500 });
    }

    const cleanDigits = cleanId.replace(/[^0-9]/g, "");
    const isPhoneSearch =
      cleanDigits.length >= 7 &&
      (cleanId.startsWith("03") ||
        cleanId.startsWith("+92") ||
        cleanId.startsWith("92") ||
        cleanDigits.length >= 10);

    const matched = users.find((u) => {
      if ((u.identifier || "").trim().toLowerCase() === cleanId) return true;
      if ((u.email || "").trim().toLowerCase() === cleanId) return true;
      if (isPhoneSearch && u.phone) {
        const uNorm = normalizePakistaniPhone(u.phone);
        const searchNorm = normalizePakistaniPhone(cleanId);
        if (uNorm && searchNorm && uNorm === searchNorm) return true;
      }
      return false;
    });

    if (!matched) {
      return NextResponse.json({ error: "Account not found." }, { status: 401 });
    }

    if ((matched.status || "ACTIVE").toUpperCase() !== "ACTIVE") {
      return NextResponse.json({ error: "Account is suspended or inactive." }, { status: 403 });
    }

    if (!matched.password_hash || matched.password_hash !== cleanPass) {
      return NextResponse.json({ error: "Invalid credentials." }, { status: 401 });
    }

    const token = signSessionToken({
      userId: matched.id,
      schoolId: matched.school_id,
      role: matched.role as UserRole,
      identifier: matched.identifier,
    });

    const res = NextResponse.json({
      authenticated: true,
      user: {
        id: matched.id,
        school_id: matched.school_id,
        name: matched.name,
        identifier: matched.identifier,
        role: matched.role,
      },
    });

    res.cookies.set(SESSION_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });

    return res;
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }
}

export async function DELETE() {
  const res = NextResponse.json({ ok: true });
  res.cookies.set(SESSION_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
  return res;
}
