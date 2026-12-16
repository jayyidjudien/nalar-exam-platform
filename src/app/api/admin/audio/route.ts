import { NextRequest, NextResponse } from "next/server";
import { requireRole } from "@/lib/api-guard";
import { appendActivityLog, makeId, mutateDb, readDb } from "@/lib/db";

export async function GET() {
  const auth = await requireRole("admin");
  if (!auth.ok) return auth.response;

  const db = readDb();
  const media = db.audio_media.map(({ data_base64: _b64, ...rest }) => ({
    ...rest,
    used_by_questions: db.questions.filter((q) => q.media_id === rest.audio_id)
      .length,
  }));

  return NextResponse.json({ media });
}

export async function POST(req: NextRequest) {
  const auth = await requireRole("admin");
  if (!auth.ok) return auth.response;

  const body = await req.json();
  const fileName = String(body.file_name || "").trim();
  const mimeType = String(body.mime_type || "audio/mpeg");
  const dataBase64 = body.data_base64 ? String(body.data_base64) : undefined;
  const externalUrl = body.external_url ? String(body.external_url).trim() : undefined;
  const driveFileId = String(body.drive_file_id || makeId("DRV"));

  if (!fileName || (!dataBase64 && !externalUrl)) {
    return NextResponse.json(
      { error: "Nama file dan konten audio (upload atau tautan) wajib diisi." },
      { status: 400 }
    );
  }

  const sizeBytes = dataBase64
    ? Math.floor((dataBase64.length * 3) / 4)
    : Number(body.size_bytes || 0);

  const item = await mutateDb((db) => {
    const audio = {
      audio_id: makeId("AUD"),
      drive_file_id: driveFileId,
      file_name: fileName,
      mime_type: mimeType,
      size_bytes: sizeBytes,
      duration_seconds: Number(body.duration_seconds || 0),
      data_base64: dataBase64,
      external_url: externalUrl,
      uploaded_at: new Date().toISOString(),
    };
    db.audio_media.unshift(audio);
    appendActivityLog(db, {
      actor_id: auth.session.user_id,
      actor_name: auth.session.name,
      actor_role: "admin",
      action: "AUDIO_UPLOADED",
      object_type: "audio",
      object_id: audio.audio_id,
      detail: `Audio diunggah: ${audio.file_name} (Drive ID: ${audio.drive_file_id})`,
    });
    const { data_base64: _b64, ...safe } = audio;
    return safe;
  });

  return NextResponse.json({ audio: item }, { status: 201 });
}

export async function DELETE(req: NextRequest) {
  const auth = await requireRole("admin");
  if (!auth.ok) return auth.response;

  const audioId = req.nextUrl.searchParams.get("audio_id") || "";
  if (!audioId) {
    return NextResponse.json({ error: "audio_id wajib diisi." }, { status: 400 });
  }

  await mutateDb((db) => {
    db.audio_media = db.audio_media.filter((m) => m.audio_id !== audioId);
    db.questions.forEach((q) => {
      if (q.media_id === audioId) q.media_id = null;
    });
    appendActivityLog(db, {
      actor_id: auth.session.user_id,
      actor_name: auth.session.name,
      actor_role: "admin",
      action: "AUDIO_DELETED",
      object_type: "audio",
      object_id: audioId,
      detail: `Media audio ${audioId} dihapus`,
    });
  });

  return NextResponse.json({ ok: true });
}
