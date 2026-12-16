import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { readDb } from "@/lib/db";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ audioId: string }> }
) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Akses ditolak" }, { status: 401 });
  }

  const { audioId } = await context.params;
  const db = readDb();
  const media = db.audio_media.find((a) => a.audio_id === audioId);
  if (!media) {
    return NextResponse.json({ error: "Media tidak ditemukan" }, { status: 404 });
  }

  if (media.data_base64) {
    const buffer = Buffer.from(media.data_base64, "base64");
    return new NextResponse(buffer, {
      status: 200,
      headers: {
        "Content-Type": media.mime_type || "audio/wav",
        "Content-Length": String(buffer.length),
        "Cache-Control": "no-store",
      },
    });
  }

  if (media.external_url) {
    return NextResponse.redirect(media.external_url);
  }

  return NextResponse.json({ error: "Konten audio kosong" }, { status: 404 });
}
