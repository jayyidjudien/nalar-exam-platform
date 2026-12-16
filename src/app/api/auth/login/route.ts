import { NextRequest, NextResponse } from "next/server";
import {
  getSessionCookieName,
  signSessionToken,
  verifyPassword,
} from "@/lib/auth";
import { appendActivityLog, mutateDb } from "@/lib/db";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const identifier = String(body.identifier || "").trim().toLowerCase();
    const password = String(body.password || "");
    const expectedRole = body.expectedRole as "admin" | "peserta" | undefined;

    if (!identifier || !password) {
      return NextResponse.json(
        { error: "Username/email dan password wajib diisi." },
        { status: 400 }
      );
    }

    const result = await mutateDb((db) => {
      const user = db.users.find(
        (u) =>
          u.username.toLowerCase() === identifier ||
          (u.email && u.email.toLowerCase() === identifier)
      );

      if (!user || !verifyPassword(password, user.password_hash)) {
        appendActivityLog(db, {
          actor_id: user?.user_id || "UNKNOWN",
          actor_name: identifier,
          actor_role: user?.role || "system",
          action: "LOGIN_FAILED",
          object_type: "auth",
          object_id: identifier,
          detail: "Percobaan login gagal: kredensial tidak cocok",
        });
        return { ok: false as const, status: 401, error: "Username/email atau password salah." };
      }

      if (user.status !== "active") {
        appendActivityLog(db, {
          actor_id: user.user_id,
          actor_name: user.name,
          actor_role: user.role,
          action: "LOGIN_BLOCKED",
          object_type: "auth",
          object_id: user.user_id,
          detail: "Akun dinonaktifkan mencoba login",
        });
        return {
          ok: false as const,
          status: 403,
          error: "Akun Anda sedang dinonaktifkan. Hubungi Admin.",
        };
      }

      if (expectedRole && user.role !== expectedRole) {
        return {
          ok: false as const,
          status: 403,
          error:
            expectedRole === "admin"
              ? "Akun ini tidak memiliki hak akses Admin."
              : "Silakan masuk melalui Panel Admin untuk akun administrator.",
        };
      }

      appendActivityLog(db, {
        actor_id: user.user_id,
        actor_name: user.name,
        actor_role: user.role,
        action: "LOGIN_SUCCESS",
        object_type: "auth",
        object_id: user.user_id,
        detail: `${user.role.toUpperCase()} berhasil masuk ke sistem`,
      });

      return {
        ok: true as const,
        user: {
          user_id: user.user_id,
          username: user.username,
          name: user.name,
          email: user.email,
          role: user.role,
        },
      };
    });

    if (!result.ok) {
      return NextResponse.json({ error: result.error }, { status: result.status });
    }

    const token = signSessionToken({
      user_id: result.user.user_id,
      username: result.user.username,
      name: result.user.name,
      role: result.user.role,
    });

    const res = NextResponse.json({ user: result.user });
    res.cookies.set(getSessionCookieName(), token, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 12,
    });
    return res;
  } catch {
    return NextResponse.json(
      { error: "Terjadi kesalahan saat memproses login." },
      { status: 500 }
    );
  }
}
