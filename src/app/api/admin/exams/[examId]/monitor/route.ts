import { NextRequest, NextResponse } from "next/server";
import { requireRole } from "@/lib/api-guard";
import { mutateDb } from "@/lib/db";
import { finalizeAndGradeAttempt } from "@/lib/grading";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ examId: string }> }
) {
  const auth = await requireRole("admin");
  if (!auth.ok) return auth.response;

  const { examId } = await context.params;
  const data = await mutateDb((db) => {
    const exam = db.exams.find((e) => e.exam_id === examId);
    if (!exam) return null;

    const now = Date.now();
    for (const att of db.attempts) {
      if (
        att.exam_id === examId &&
        att.status === "in_progress" &&
        new Date(att.deadline_at).getTime() <= now
      ) {
        const user = db.users.find((u) => u.user_id === att.user_id);
        finalizeAndGradeAttempt(db, att, "auto_expired", {
          id: user?.user_id || "SYSTEM",
          name: user?.name || "Sistem",
          role: "system",
        });
      }
    }

    const totalQuestions = db.questions.filter(
      (q) => q.exam_id === examId && q.active
    ).length;

    const participants = db.users
      .filter((u) => u.role === "peserta")
      .map((u) => {
        const att = db.attempts.find(
          (a) => a.exam_id === examId && a.user_id === u.user_id
        );
        const res = att
          ? db.results.find((r) => r.attempt_id === att.attempt_id)
          : undefined;
        const answeredCount = att
          ? db.answers.filter(
              (ans) =>
                ans.attempt_id === att.attempt_id &&
                ans.answer_value.trim() !== ""
            ).length
          : 0;
        return {
          user_id: u.user_id,
          name: u.name,
          username: u.username,
          user_status: u.status,
          attempt_id: att?.attempt_id || null,
          attempt_status: att?.status || "not_started",
          started_at: att?.started_at || null,
          deadline_at: att?.deadline_at || null,
          submitted_at: att?.submitted_at || null,
          answered_count: answeredCount,
          total_questions: totalQuestions,
          final_score: res?.final_score ?? null,
          max_score: res?.max_score ?? null,
        };
      });

    return { exam, participants };
  });

  if (!data) {
    return NextResponse.json({ error: "Ujian tidak ditemukan." }, { status: 404 });
  }
  return NextResponse.json(data);
}
