import { NextRequest, NextResponse } from "next/server";
import { requireRole } from "@/lib/api-guard";
import { makeId, mutateDb } from "@/lib/db";
import { finalizeAndGradeAttempt } from "@/lib/grading";

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ attemptId: string }> }
) {
  const auth = await requireRole("peserta");
  if (!auth.ok) return auth.response;

  const { attemptId } = await context.params;
  const body = await req.json();
  const questionId = String(body.question_id || "");
  const answerValue = String(body.answer_value ?? "");

  if (!questionId) {
    return NextResponse.json(
      { error: "question_id wajib diisi." },
      { status: 400 }
    );
  }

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
    const deadlineMs = new Date(attempt.deadline_at).getTime();

    if (attempt.status === "in_progress" && nowMs > deadlineMs) {
      finalizeAndGradeAttempt(db, attempt, "auto_expired", {
        id: auth.session.user_id,
        name: auth.session.name,
        role: "system",
      });
      return {
        ok: false as const,
        status: 409,
        locked: true,
        error: "Waktu ujian telah habis. Jawaban telah dikunci dan dikirim otomatis.",
      };
    }

    if (attempt.status !== "in_progress") {
      return {
        ok: false as const,
        status: 409,
        locked: true,
        error: "Ujian telah selesai dan jawaban dikunci.",
      };
    }

    const validQuestion = db.questions.some(
      (q) =>
        q.question_id === questionId &&
        q.exam_id === attempt.exam_id &&
        q.active
    );
    if (!validQuestion) {
      return {
        ok: false as const,
        status: 400,
        error: "Soal tidak valid untuk ujian ini.",
      };
    }

    const nowIso = new Date().toISOString();
    let ans = db.answers.find(
      (a) => a.attempt_id === attemptId && a.question_id === questionId
    );
    if (ans) {
      ans.answer_value = answerValue;
      ans.saved_at = nowIso;
    } else {
      ans = {
        answer_id: makeId("ANS"),
        attempt_id: attemptId,
        question_id: questionId,
        answer_value: answerValue,
        saved_at: nowIso,
        manual_score: null,
        manual_note: null,
        graded_by: null,
        graded_at: null,
      };
      db.answers.push(ans);
    }

    return {
      ok: true as const,
      question_id: questionId,
      saved_at: nowIso,
    };
  });

  if (!outcome.ok) {
    return NextResponse.json(
      { error: outcome.error, locked: "locked" in outcome ? outcome.locked : false },
      { status: outcome.status }
    );
  }

  return NextResponse.json(outcome);
}
