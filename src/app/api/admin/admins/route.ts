import { NextRequest, NextResponse } from "next/server";
import { requireRole } from "@/lib/api-guard";
import { hashPassword } from "@/lib/auth";
import { appendActivityLog, makeId, mutateDb, readDb } from "@/lib/db";

export async function GET() {
  const auth = await requireRole("admin");
  if (!auth.ok) return auth.response;

  const db = readDb();
  const admins = db.users
    .filter((u) => u.role === "admin")
    .map(({ password_hash: _ph, ...safe }) => safe);

  return NextResponse.json({ admins });
}

export async function POST(req: NextRequest) {
  const auth = await requireRole("admin");
  if (!auth.ok) return auth.response;

  const body = await req.json();
  const name = String(body.name || "").trim();
  const username = String(body.username || "").trim().toLowerCase();
  const email = String(body.email || "").trim().toLowerCase();
  const password = String(body.password || "");

  if (!name || !email || password.length < 6) {
    return NextResponse.json(
      { error: "Nama, email, dan password (minimal 6 karakter) wajib diisi." },
      { status: 400 }
    );
  }

  const finalUsername = username || email.split("@")[0];

  const outcome = await mutateDb((db) => {
    const exists = db.users.some(
      (u) =>
        u.username.toLowerCase() === finalUsername ||
        (u.email && u.email.toLowerCase() === email)
    );
    if (exists) {
      return {
        ok: false as const,
        error: "Email atau username sudah terdaftar.",
      };
    }

    const now = new Date().toISOString();
    const newAdmin = {
      user_id: makeId("USR-ADM"),
      name,
      username: finalUsername,
      email,
      password_hash: hashPassword(password),
      role: "admin" as const,
      status: "active" as const,
      created_at: now,
      updated_at: now,
    };
    db.users.push(newAdmin);

    appendActivityLog(db, {
      actor_id: auth.session.user_id,
      actor_name: auth.session.name,
      actor_role: "admin",
      action: "ADMIN_CREATED",
      object_type: "user",
      object_id: newAdmin.user_id,
      detail: `Admin baru ditambahkan: ${newAdmin.name} (${newAdmin.email})`,
    });

    const { password_hash: _ph, ...safe } = newAdmin;
    return { ok: true as const, admin: safe };
  });

  if (!outcome.ok) {
    return NextResponse.json({ error: outcome.error }, { status: 409 });
  }
  return NextResponse.json({ admin: outcome.admin }, { status: 201 });
}

export async function PATCH(req: NextRequest) {
  const auth = await requireRole("admin");
  if (!auth.ok) return auth.response;

  const body = await req.json();
  const userId = String(body.user_id || "");
  if (!userId) {
    return NextResponse.json({ error: "user_id wajib diisi." }, { status: 400 });
  }

  const outcome = await mutateDb((db) => {
    const admin = db.users.find(
      (u) => u.user_id === userId && u.role === "admin"
    );
    if (!admin) {
      return { ok: false as const, status: 404, error: "Admin tidak ditemukan." };
    }

    if (body.name !== undefined) admin.name = String(body.name).trim();
    if (body.email !== undefined) {
      admin.email = String(body.email).trim().toLowerCase();
    }
    if (body.new_password) {
      const pw = String(body.new_password);
      if (pw.length < 6) {
        return {
          ok: false as const,
          status: 400,
          error: "Password baru minimal 6 karakter.",
        };
      }
      admin.password_hash = hashPassword(pw);
    }
    if (body.status === "active" || body.status === "inactive") {
      if (admin.user_id === auth.session.user_id && body.status === "inactive") {
        return {
          ok: false as const,
          status: 400,
          error: "Anda tidak dapat menonaktifkan akun Anda sendiri.",
        };
      }
      admin.status = body.status;
    }
    admin.updated_at = new Date().toISOString();

    appendActivityLog(db, {
      actor_id: auth.session.user_id,
      actor_name: auth.session.name,
      actor_role: "admin",
      action: "ADMIN_UPDATED",
      object_type: "user",
      object_id: admin.user_id,
      detail: `Akun admin ${admin.email || admin.username} diperbarui`,
    });

    const { password_hash: _ph, ...safe } = admin;
    return { ok: true as const, admin: safe };
  });

  if (!outcome.ok) {
    return NextResponse.json(
      { error: outcome.error },
      { status: outcome.status }
    );
  }
  return NextResponse.json({ admin: outcome.admin });
}
