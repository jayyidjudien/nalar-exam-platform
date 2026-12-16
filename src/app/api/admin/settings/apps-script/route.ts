import { NextRequest, NextResponse } from "next/server";
import { requireRole } from "@/lib/api-guard";
import {
  callAppsScript,
  syncPullFromAppsScript,
  syncPushToAppsScript,
} from "@/lib/apps-script-client";
import { appendActivityLog, readDb, writeDbSnapshot } from "@/lib/db";

export async function POST(req: NextRequest) {
  const auth = await requireRole("admin");
  if (!auth.ok) return auth.response;

  const body = await req.json();
  const mode = String(body.mode || "ping");
  const db = readDb();
  const targetUrl = String(
    body.url || process.env.APPS_SCRIPT_URL || db.settings.apps_script_url || ""
  ).trim();

  if (!targetUrl) {
    return NextResponse.json(
      { error: "URL Google Apps Script belum diisi." },
      { status: 400 }
    );
  }

  try {
    if (mode === "ping") {
      const res = await callAppsScript(targetUrl, "ping");
      if (!res.ok) {
        return NextResponse.json(
          { error: res.error || "Gagal menghubungi Apps Script." },
          { status: 502 }
        );
      }
      return NextResponse.json(res);
    }

    if (mode === "push") {
      const res = await syncPushToAppsScript(targetUrl, db);
      if (!res.ok) {
        return NextResponse.json(
          { error: res.error || "Gagal sinkronisasi data ke Google Sheets." },
          { status: 502 }
        );
      }
      appendActivityLog(db, {
        actor_id: auth.session.user_id,
        actor_name: auth.session.name,
        actor_role: "admin",
        action: "SHEETS_SYNC_PUSH",
        object_type: "settings",
        object_id: "APPS_SCRIPT",
        detail: "Data platform berhasil disinkronkan ke Google Sheets",
      });
      writeDbSnapshot(db);
      return NextResponse.json(res);
    }

    if (mode === "pull") {
      const res = await syncPullFromAppsScript(targetUrl);
      if (!res.ok) {
        return NextResponse.json(
          { error: res.error || "Gagal memuat data dari Google Sheets." },
          { status: 502 }
        );
      }
      if (!res.data) {
        return NextResponse.json(
          {
            error:
              "Google Sheets masih kosong (belum ada data Users). Gunakan 'Kirim Data ke Sheets' terlebih dahulu.",
          },
          { status: 404 }
        );
      }
      writeDbSnapshot(res.data);
      return NextResponse.json({
        ok: true,
        message: "Data berhasil dimuat dari Google Sheets ke aplikasi.",
      });
    }

    return NextResponse.json({ error: "Mode tidak valid." }, { status: 400 });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Terjadi kesalahan saat menghubungi Apps Script.",
      },
      { status: 500 }
    );
  }
}
