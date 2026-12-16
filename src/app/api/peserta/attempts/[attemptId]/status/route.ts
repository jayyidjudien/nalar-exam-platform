import { NextRequest, NextResponse } from "next/server";
import { requireRole } from "@/lib/api-guard";
import { mutateDb } from "@/lib/db";
import { finalizeAndGradeAttempt } from "@/lib/grading";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ attemptId: string }> }
) {
  const auth = await requireRole("peserta");
  if (!auth.ok) return auth.response;

  const { attemptId } = await context.params;
  const result = await mutateDb((db) => {
    const attempt = db.attempts.find((a) => a.attempt_id === attemptId);
    if (!attempt || attempt.user_id !== auth.session.user_id) {
      return null;
    }

    const nowMs = Date.now();
    const deadlineMs = new Date(attempt.deadline_at).getTime();
    if (attempt.status === "in_progress" && nowMs >= deadlineMs) {
      finalizeAndGradeAttempt(db, attempt, "auto_expired", {
        id: auth.session.user_id,
        name: auth.session.name,
        role: "system",
      });
    }

    return {
      attempt_id: attempt.attempt_id,
      status: attempt.status,
      started_at: attempt.started_at,
      deadline_at: attempt.deadline_at,
      submitted_at: attempt.submitted_at,
      server_time: new Date().toISOString(),
      remaining_seconds: Math.max(0, Math.floor((deadlineMs - nowMs) / 1000)),
    };
  });

  if (!result) {
    return NextResponse.json(
      { error: "Percobaan ujian tidak ditemukan." },
      { status: 404 }
    );
  }

  return NextResponse.json(result);
}
