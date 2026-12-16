import { NextRequest, NextResponse } from "next/server";
import { requireRole } from "@/lib/api-guard";
import { appendActivityLog, mutateDb, readDb } from "@/lib/db";

export async function GET() {
  const auth = await requireRole("admin");
  if (!auth.ok) return auth.response;

  const db = readDb();
  return NextResponse.json({ settings: db.settings });
}

export async function PATCH(req: NextRequest) {
  const auth = await requireRole("admin");
  if (!auth.ok) return auth.response;

  const body = await req.json();
  const updated = await mutateDb((db) => {
    if (body.institution_name !== undefined) {
      db.settings.institution_name = String(body.institution_name).trim();
    }
    if (body.platform_subtitle !== undefined) {
      db.settings.platform_subtitle = String(body.platform_subtitle).trim();
    }
    if (body.default_max_audio_plays !== undefined) {
      db.settings.default_max_audio_plays = Math.max(
        1,
        Number(body.default_max_audio_plays)
      );
    }
    if (body.autosave_interval_seconds !== undefined) {
      db.settings.autosave_interval_seconds = Math.max(
        5,
        Number(body.autosave_interval_seconds)
      );
    }
    if (body.apps_script_url !== undefined) {
      db.settings.apps_script_url = String(body.apps_script_url).trim();
    }

    appendActivityLog(db, {
      actor_id: auth.session.user_id,
      actor_name: auth.session.name,
      actor_role: "admin",
      action: "SETTINGS_UPDATED",
      object_type: "settings",
      object_id: "GLOBAL",
      detail: "Pengaturan sistem diperbarui oleh Admin",
    });

    return db.settings;
  });

  return NextResponse.json({ settings: updated });
}
