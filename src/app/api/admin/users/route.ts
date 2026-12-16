import { NextRequest, NextResponse } from "next/server";
import { requireRole } from "@/lib/api-guard";
import { hashPassword } from "@/lib/auth";
import { appendActivityLog, makeId, mutateDb, readDb } from "@/lib/db";

export async function GET() {
  const auth = await requireRole("admin");
  if (!auth.ok) return auth.response;

  const db = readDb();
  const users = db.users
    .filter((u) => u.role === "peserta")
    .map(({ password_hash: _ph, ...safe }) => {
      const attemptCount = db.attempts.filter(
        (a) => a.user_id === safe.user_id
      ).length;
      return { ...safe, attempt_count: attemptCount };
    });

  return NextResponse.json({ users });
}

export async function POST(req: NextRequest) {
  const auth = await requireRole("admin");
  if (!auth.ok) return auth.response;

  const body = await req.json();

  // Bulk import support
  if (Array.isArray(body.bulk)) {
    const rows = body.bulk as Array<{
      name?: string;
      username?: string;
      email?: string;
      password?: string;
    }>;
    const outcome = await mutateDb((db) => {
      let created = 0;
      const errors: Array<{ row: number; reason: string }> = [];
      const now = new Date().toISOString();

      rows.forEach((row, idx) => {
        const name = String(row.name || "").trim();
        const username = String(row.username || "").trim().toLowerCase();
        const email = String(row.email || "").trim().toLowerCase();
        const password = String(row.password || "peserta123");

        if (!name || !username) {
          errors.push({ row: idx + 1, reason: "Nama dan username wajib diisi" });
          return;
        }
        const exists = db.users.some(
          (u) => u.username.toLowerCase() === username
        );
        if (exists) {
          errors.push({
            row: idx + 1,
            reason: `Username '${username}' sudah terdaftar`,
          });
          return;
        }
        db.users.push({
          user_id: makeId("USR-PST"),
          name,
          username,
          email: email || undefined,
          password_hash: hashPassword(password),
          role: "peserta",
          status: "active",
          created_at: now,
          updated_at: now,
        });
        created += 1;
      });

      appendActivityLog(db, {
        actor_id: auth.session.user_id,
        actor_name: auth.session.name,
        actor_role: "admin",
        action: "USERS_BULK_IMPORTED",
        object_type: "user",
        object_id: "BULK",
        detail: `Impor massal peserta: ${created} berhasil, ${errors.length} gagal`,
      });

      return { created, errors };
    });
    return NextResponse.json(outcome);
  }

  const name = String(body.name || "").trim();
  const username = String(body.username || "").trim().toLowerCase();
  const email = String(body.email || "").trim().toLowerCase();
  const password = String(body.password || "");

  if (!name || !username || !password) {
    return NextResponse.json(
      { error: "Nama, username, dan password wajib diisi." },
      { status: 400 }
    );
  }

  const result = await mutateDb((db) => {
    const exists = db.users.some(
      (u) => u.username.toLowerCase() === username
    );
    if (exists) {
      return { ok: false as const, error: "Username sudah digunakan." };
    }
    const now = new Date().toISOString();
    const user = {
      user_id: makeId("USR-PST"),
      name,
      username,
      email: email || undefined,
      password_hash: hashPassword(password),
      role: "peserta" as const,
      status: "active" as const,
      created_at: now,
      updated_at: now,
    };
    db.users.push(user);
    appendActivityLog(db, {
      actor_id: auth.session.user_id,
      actor_name: auth.session.name,
      actor_role: "admin",
      action: "USER_CREATED",
      object_type: "user",
      object_id: user.user_id,
      detail: `Peserta baru ditambahkan: ${user.name} (${user.username})`,
    });
    const { password_hash: _ph, ...safe } = user;
    return { ok: true as const, user: safe };
  });

  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: 409 });
  }
  return NextResponse.json({ user: result.user }, { status: 201 });
}

export async function PATCH(req: NextRequest) {
  const auth = await requireRole("admin");
  if (!auth.ok) return auth.response;

  const body = await req.json();
  const userId = String(body.user_id || "");
  if (!userId) {
    return NextResponse.json({ error: "user_id wajib diisi." }, { status: 400 });
  }

  const res = await mutateDb((db) => {
    const user = db.users.find((u) => u.user_id === userId);
    if (!user) return null;

    if (body.name !== undefined) user.name = String(body.name).trim();
    if (body.email !== undefined)
      user.email = String(body.email).trim().toLowerCase() || undefined;
    if (body.status === "active" || body.status === "inactive") {
      user.status = body.status;
    }
    if (body.new_password && String(body.new_password).trim().length >= 4) {
      user.password_hash = hashPassword(String(body.new_password).trim());
    }
    user.updated_at = new Date().toISOString();

    appendActivityLog(db, {
      actor_id: auth.session.user_id,
      actor_name: auth.session.name,
      actor_role: "admin",
      action: "USER_UPDATED",
      object_type: "user",
      object_id: user.user_id,
      detail: `Data peserta ${user.name} diperbarui (status: ${user.status})`,
    });

    const { password_hash: _ph, ...safe } = user;
    return safe;
  });

  if (!res) {
    return NextResponse.json({ error: "Peserta tidak ditemukan." }, { status: 404 });
  }
  return NextResponse.json({ user: res });
}
