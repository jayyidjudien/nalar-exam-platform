import { NextRequest, NextResponse } from "next/server";
import { requireRole } from "@/lib/api-guard";
import { appendActivityLog, makeId, mutateDb } from "@/lib/db";
import { finalizeAndGradeAttempt } from "@/lib/grading";

export async function POST(
  _req: NextRequest,
  context: { params: Promise<{ examId: string }> }
) {
  const auth = await requireRole("peserta");
  if (!auth.ok) return auth.response;

  const { examId } = await context.params;

  const outcome = await mutateDb((db) => {
    const user = db.users.find((u) => u.user_id === auth.session.user_id);
    if (!user || user.status !== "active") {
      return {
        ok: false as const,
        status: 403,
        error: "Akun peserta tidak aktif.",
      };
    }

    const exam = db.exams.find((e) => e.exam_id === examId);
    if (!exam) {
      return {
        ok: false as const,
        status: 404,
        error: "Ujian tidak ditemukan.",
      };
    }

    if (exam.status !== "published") {
      return {
        ok: false as const,
        status: 403,
        error: "Ujian belum dipublikasikan atau sudah ditutup.",
      };
    }

    const nowMs = Date.now();
    const startMs = new Date(exam.start_at).getTime();
    const endMs = new Date(exam.end_at).getTime();

    // Check existing attempt first (1 attempt per participant per exam)
    let attempt = db.attempts.find(
      (a) => a.exam_id === examId && a.user_id === user.user_id
    );

    if (attempt) {
      // If overdue, auto-submit immediately
      if (
        attempt.status === "in_progress" &&
        new Date(attempt.deadline_at).getTime() <= nowMs
      ) {
        finalizeAndGradeAttempt(db, attempt, "auto_expired", {
          id: user.user_id,
          name: user.name,
          role: "system",
        });
      }

      if (attempt.status !== "in_progress") {
        return {
          ok: false as const,
          status: 409,
          error:
            "Anda sudah menyelesaikan atau mengumpulkan ujian ini. Percobaan kedua tidak diizinkan.",
          attempt_id: attempt.attempt_id,
          attempt_status: attempt.status,
        };
      }
    } else {
      // Validate schedule window before creating a new attempt
      if (nowMs < startMs) {
        return {
          ok: false as const,
          status: 403,
          error: "Ujian belum dimulai sesuai jadwal.",
        };
      }
      if (nowMs > endMs) {
        return {
          ok: false as const,
          status: 403,
          error: "Batas waktu jadwal ujian telah berakhir.",
        };
      }

      const activeQuestions = db.questions
        .filter((q) => q.exam_id === examId && q.active)
        .sort((a, b) => a.order - b.order);

      if (activeQuestions.length === 0) {
        return {
          ok: false as const,
          status: 400,
          error: "Ujian belum memiliki soal aktif.",
        };
      }

      const questionOrder = activeQuestions.map((q) => q.question_id);
      if (exam.shuffle_questions) {
        for (let i = questionOrder.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [questionOrder[i], questionOrder[j]] = [
            questionOrder[j],
            questionOrder[i],
          ];
        }
      }

      const durationDeadlineMs = nowMs + exam.duration_minutes * 60 * 1000;
      const effectiveDeadlineMs = Math.min(durationDeadlineMs, endMs);

      attempt = {
        attempt_id: makeId("ATT"),
        exam_id: examId,
        user_id: user.user_id,
        started_at: new Date(nowMs).toISOString(),
        deadline_at: new Date(effectiveDeadlineMs).toISOString(),
        status: "in_progress",
        submitted_at: null,
        question_order: questionOrder,
      };
      db.attempts.push(attempt);

      appendActivityLog(db, {
        actor_id: user.user_id,
        actor_name: user.name,
        actor_role: "peserta",
        action: "ATTEMPT_STARTED",
        object_type: "attempt",
        object_id: attempt.attempt_id,
        detail: `Memulai ujian ${exam.title}`,
      });
    }

    // Build sanitized questions (NO correct_option_id or explanation)
    const maxAudioPlays = db.settings.default_max_audio_plays || 2;
    const orderedQuestions = attempt.question_order
      .map((qId) => db.questions.find((q) => q.question_id === qId))
      .filter((q): q is NonNullable<typeof q> => Boolean(q && q.active))
      .map((q) => {
        const opts = db.options
          .filter((o) => o.question_id === q.question_id)
          .sort((a, b) => a.option_order - b.option_order)
          .map((o) => ({
            option_id: o.option_id,
            option_text: o.option_text,
            option_order: o.option_order,
          }));

        const savedAnswer = db.answers.find(
          (a) =>
            a.attempt_id === attempt!.attempt_id &&
            a.question_id === q.question_id
        );

        const audioCounter = db.audio_counters.find(
          (c) =>
            c.attempt_id === attempt!.attempt_id &&
            c.question_id === q.question_id
        );
        const playCount = audioCounter?.play_count || 0;

        return {
          question_id: q.question_id,
          type: q.type,
          question_text: q.question_text,
          has_audio: Boolean(q.media_id),
          image_url: q.image_url,
          weight: q.weight,
          options: opts,
          saved_answer: savedAnswer?.answer_value || "",
          saved_at: savedAnswer?.saved_at || null,
          audio_plays_used: playCount,
          audio_plays_remaining: Math.max(0, maxAudioPlays - playCount),
          max_audio_plays: maxAudioPlays,
        };
      });

    return {
      ok: true as const,
      server_time: new Date().toISOString(),
      exam: {
        exam_id: exam.exam_id,
        title: exam.title,
        instructions: exam.instructions,
        duration_minutes: exam.duration_minutes,
      },
      attempt: {
        attempt_id: attempt.attempt_id,
        started_at: attempt.started_at,
        deadline_at: attempt.deadline_at,
        status: attempt.status,
      },
      questions: orderedQuestions,
      autosave_interval_seconds: db.settings.autosave_interval_seconds || 15,
    };
  });

  if (!outcome.ok) {
    return NextResponse.json(
      {
        error: outcome.error,
        attempt_id: "attempt_id" in outcome ? outcome.attempt_id : undefined,
        attempt_status:
          "attempt_status" in outcome ? outcome.attempt_status : undefined,
      },
      { status: outcome.status }
    );
  }

  return NextResponse.json(outcome);
}
