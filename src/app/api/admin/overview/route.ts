import { NextResponse } from "next/server";
import { requireRole } from "@/lib/api-guard";
import { mutateDb } from "@/lib/db";
import { finalizeAndGradeAttempt } from "@/lib/grading";

export async function GET() {
  const auth = await requireRole("admin");
  if (!auth.ok) return auth.response;

  const data = await mutateDb((db) => {
    const now = Date.now();
    // Auto-expire any overdue in_progress attempts
    for (const att of db.attempts) {
      if (att.status === "in_progress" && new Date(att.deadline_at).getTime() <= now) {
        const user = db.users.find((u) => u.user_id === att.user_id);
        finalizeAndGradeAttempt(db, att, "auto_expired", {
          id: user?.user_id || "SYSTEM",
          name: user?.name || "Sistem",
          role: "system",
        });
      }
    }

    const totalPeserta = db.users.filter((u) => u.role === "peserta").length;
    const activePeserta = db.users.filter(
      (u) => u.role === "peserta" && u.status === "active"
    ).length;
    const activeExams = db.exams.filter(
      (e) => e.status === "published" || e.status === "scheduled"
    ).length;
    const finishedExams = db.exams.filter((e) => e.status === "finished").length;
    const ongoingAttempts = db.attempts.filter(
      (a) => a.status === "in_progress"
    ).length;
    const submittedAttempts = db.attempts.filter(
      (a) => a.status !== "in_progress"
    ).length;
    const pendingCorrections = db.results.filter(
      (r) => r.status === "pending_review"
    ).length;

    const activeAttemptDetails = db.attempts
      .filter((a) => a.status === "in_progress")
      .map((a) => {
        const user = db.users.find((u) => u.user_id === a.user_id);
        const exam = db.exams.find((e) => e.exam_id === a.exam_id);
        const answered = db.answers.filter(
          (ans) => ans.attempt_id === a.attempt_id && ans.answer_value.trim() !== ""
        ).length;
        const totalQ = db.questions.filter(
          (q) => q.exam_id === a.exam_id && q.active
        ).length;
        return {
          attempt_id: a.attempt_id,
          user_name: user?.name || a.user_id,
          username: user?.username || "",
          exam_title: exam?.title || a.exam_id,
          started_at: a.started_at,
          deadline_at: a.deadline_at,
          answered,
          total_questions: totalQ,
        };
      });

    return {
      stats: {
        totalPeserta,
        activePeserta,
        activeExams,
        finishedExams,
        ongoingAttempts,
        submittedAttempts,
        pendingCorrections,
        totalQuestions: db.questions.length,
      },
      activeAttemptDetails,
      recentLogs: db.activity_logs.slice(0, 12),
      recentResults: db.results
        .slice()
        .sort((a, b) => b.calculated_at.localeCompare(a.calculated_at))
        .slice(0, 6)
        .map((r) => {
          const user = db.users.find((u) => u.user_id === r.user_id);
          const exam = db.exams.find((e) => e.exam_id === r.exam_id);
          return {
            ...r,
            user_name: user?.name || r.user_id,
            exam_title: exam?.title || r.exam_id,
          };
        }),
    };
  });

  return NextResponse.json(data);
}
