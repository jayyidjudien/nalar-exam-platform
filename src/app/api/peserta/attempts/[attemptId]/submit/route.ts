import { NextRequest, NextResponse } from "next/server";
import { requireRole } from "@/lib/api-guard";
import { mutateDb } from "@/lib/db";
import { finalizeAndGradeAttempt } from "@/lib/grading";

export async function POST(
  _req: NextRequest,
  context: { params: Promise<{ attemptId: string }> }
) {
  const auth = await requireRole("peserta");
  if (!auth.ok) return auth.response;

  const { attemptId } = await context.params;

  const outcome = await mutateDb((db) => {
    const attempt = db.attempts.find((a) => a.attempt_id === attemptId);
    if (!attempt || attempt.user_id !== auth.session.user_id) {
      return null;
    }

    const isExpired =
      attempt.status === "in_progress" &&
      Date.now() > new Date(attempt.deadline_at).getTime();

    const result = finalizeAndGradeAttempt(
      db,
      attempt,
      isExpired ? "auto_expired" : "manual",
      {
        id: auth.session.user_id,
        name: auth.session.name,
        role: "peserta",
      }
    );

    const exam = db.exams.find((e) => e.exam_id === attempt.exam_id);
    return {
      attempt_id: attempt.attempt_id,
      status: attempt.status,
      submitted_at: attempt.submitted_at,
      publish_results: exam?.publish_results ?? false,
      result: exam?.publish_results ? result : null,
    };
  });

  if (!outcome) {
    return NextResponse.json(
      { error: "Percobaan ujian tidak ditemukan." },
      { status: 404 }
    );
  }

  return NextResponse.json(outcome);
}
