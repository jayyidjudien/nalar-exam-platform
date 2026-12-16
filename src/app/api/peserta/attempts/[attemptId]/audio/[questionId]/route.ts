import { NextRequest, NextResponse } from "next/server";
import { requireRole } from "@/lib/api-guard";
import { appendActivityLog, mutateDb } from "@/lib/db";
import { finalizeAndGradeAttempt } from "@/lib/grading";

export async function POST(
  _req: NextRequest,
  context: { params: Promise<{ attemptId: string; questionId: string }> }
) {
  const auth = await requireRole("peserta");
  if (!auth.ok) return auth.response;

  const { attemptId, questionId } = await context.params;

  const outcome = await mutateDb((db) => {
    const attempt = db.attempts.find((a) => a.attempt_id === attemptId);
    if (!attempt || attempt.user_id !== auth.session.user_id) {
      return {
        ok: false as const,
        status: 404,
        error: "Percobaan ujian tidak ditemukan.",
      };
    }

    const nowMs = Date.now();
    if (
      attempt.status === "in_progress" &&
      nowMs > new Date(attempt.deadline_at).getTime()
    ) {
      finalizeAndGradeAttempt(db, attempt, "auto_expired", {
        id: auth.session.user_id,
        name: auth.session.name,
        role: "system",
      });
      return {
        ok: false as const,
        status: 409,
        error: "Waktu ujian telah berakhir.",
      };
    }

    if (attempt.status !== "in_progress") {
      return {
        ok: false as const,
        status: 409,
        error: "Ujian sudah dikumpulkan.",
      };
    }

    const question = db.questions.find(
      (q) =>
        q.question_id === questionId &&
        q.exam_id === attempt.exam_id &&
        q.active
    );
    if (!question || !question.media_id) {
      return {
        ok: false as const,
        status: 404,
        error: "Soal tidak memiliki media audio.",
      };
    }

    const media = db.audio_media.find((m) => m.audio_id === question.media_id);
    if (!media) {
      return {
        ok: false as const,
        status: 404,
        error: "Berkas audio tidak ditemukan di server.",
      };
    }

    const maxPlays = db.settings.default_max_audio_plays || 2;
    let counter = db.audio_counters.find(
      (c) => c.attempt_id === attemptId && c.question_id === questionId
    );
    const currentPlays = counter?.play_count || 0;

    if (currentPlays >= maxPlays) {
      appendActivityLog(db, {
        actor_id: auth.session.user_id,
        actor_name: auth.session.name,
        actor_role: "peserta",
        action: "AUDIO_LIMIT_REACHED",
        object_type: "question",
        object_id: questionId,
        detail: `Permintaan pemutaran audio ditolak (batas ${maxPlays}x tercapai)`,
      });
      return {
        ok: false as const,
        status: 403,
        error: "Batas pemutaran audio tercapai (maksimal 2 kali per soal).",
        plays_used: currentPlays,
        plays_remaining: 0,
      };
    }

    const nowIso = new Date().toISOString();
    if (!counter) {
      counter = {
        attempt_id: attemptId,
        question_id: questionId,
        play_count: 1,
        last_played_at: nowIso,
      };
      db.audio_counters.push(counter);
    } else {
      counter.play_count += 1;
      counter.last_played_at = nowIso;
    }

    appendActivityLog(db, {
      actor_id: auth.session.user_id,
      actor_name: auth.session.name,
      actor_role: "peserta",
      action: "AUDIO_PLAYED",
      object_type: "question",
      object_id: questionId,
      detail: `Audio diputar (${counter.play_count}/${maxPlays})`,
    });

    return {
      ok: true as const,
      stream_url: `/api/media/audio/${media.audio_id}`,
      plays_used: counter.play_count,
      plays_remaining: Math.max(0, maxPlays - counter.play_count),
    };
  });

  if (!outcome.ok) {
    return NextResponse.json(
      {
        error: outcome.error,
        plays_used: "plays_used" in outcome ? outcome.plays_used : undefined,
        plays_remaining:
          "plays_remaining" in outcome ? outcome.plays_remaining : undefined,
      },
      { status: outcome.status }
    );
  }

  return NextResponse.json(outcome);
}
