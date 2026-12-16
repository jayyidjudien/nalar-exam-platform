import { NextRequest, NextResponse } from "next/server";
import { requireRole } from "@/lib/api-guard";
import { readDb } from "@/lib/db";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ attemptId: string }> }
) {
  const auth = await requireRole("peserta");
  if (!auth.ok) return auth.response;

  const { attemptId } = await context.params;
  const db = readDb();
  const attempt = db.attempts.find((a) => a.attempt_id === attemptId);
  if (!attempt || attempt.user_id !== auth.session.user_id) {
    return NextResponse.json(
      { error: "Data hasil tidak ditemukan." },
      { status: 404 }
    );
  }

  const exam = db.exams.find((e) => e.exam_id === attempt.exam_id);
  const result = db.results.find((r) => r.attempt_id === attempt.attempt_id);

  if (!exam) {
    return NextResponse.json(
      { error: "Ujian tidak ditemukan." },
      { status: 404 }
    );
  }

  if (!exam.publish_results) {
    return NextResponse.json({
      attempt: {
        attempt_id: attempt.attempt_id,
        status: attempt.status,
        started_at: attempt.started_at,
        submitted_at: attempt.submitted_at,
      },
      exam: {
        exam_id: exam.exam_id,
        title: exam.title,
        publish_results: false,
        show_discussion: false,
      },
      result: null,
      breakdown: [],
    });
  }

  const breakdown = exam.show_discussion
    ? attempt.question_order
        .map((qId) => db.questions.find((q) => q.question_id === qId))
        .filter((q): q is NonNullable<typeof q> => Boolean(q))
        .map((q) => {
          const ans = db.answers.find(
            (a) =>
              a.attempt_id === attempt.attempt_id &&
              a.question_id === q.question_id
          );
          const opts = db.options
            .filter((o) => o.question_id === q.question_id)
            .sort((a, b) => a.option_order - b.option_order);
          return {
            question_id: q.question_id,
            type: q.type,
            question_text: q.question_text,
            weight: q.weight,
            selected_value: ans?.answer_value || "",
            correct_option_id: q.correct_option_id,
            explanation: q.explanation || null,
            manual_score: ans?.manual_score ?? null,
            manual_note: ans?.manual_note ?? null,
            options: opts,
          };
        })
    : [];

  return NextResponse.json({
    attempt: {
      attempt_id: attempt.attempt_id,
      status: attempt.status,
      started_at: attempt.started_at,
      submitted_at: attempt.submitted_at,
    },
    exam: {
      exam_id: exam.exam_id,
      title: exam.title,
      publish_results: exam.publish_results,
      show_discussion: exam.show_discussion,
      passing_score: exam.passing_score,
    },
    result: result || null,
    breakdown,
  });
}
