import { NextResponse } from "next/server";
import { requireRole } from "@/lib/api-guard";
import { mutateDb } from "@/lib/db";
import { finalizeAndGradeAttempt } from "@/lib/grading";

export async function GET() {
  const auth = await requireRole("peserta");
  if (!auth.ok) return auth.response;

  const data = await mutateDb((db) => {
    const now = Date.now();
    // Auto-expire overdue attempts for this user
    for (const att of db.attempts) {
      if (
        att.user_id === auth.session.user_id &&
        att.status === "in_progress" &&
        new Date(att.deadline_at).getTime() <= now
      ) {
        finalizeAndGradeAttempt(db, att, "auto_expired", {
          id: auth.session.user_id,
          name: auth.session.name,
          role: "system",
        });
      }
    }

    const visibleExams = db.exams
      .filter((e) => e.status === "published" || e.status === "scheduled" || e.status === "finished")
      .map((exam) => {
        const questionCount = db.questions.filter(
          (q) => q.exam_id === exam.exam_id && q.active
        ).length;
        const attempt = db.attempts.find(
          (a) => a.exam_id === exam.exam_id && a.user_id === auth.session.user_id
        );
        const result = attempt
          ? db.results.find((r) => r.attempt_id === attempt.attempt_id)
          : undefined;

        const startMs = new Date(exam.start_at).getTime();
        const endMs = new Date(exam.end_at).getTime();

        let availability: "upcoming" | "open" | "closed" = "open";
        if (exam.status === "scheduled" || now < startMs) {
          availability = "upcoming";
        } else if (exam.status === "finished" || now > endMs) {
          availability = "closed";
        }

        return {
          exam_id: exam.exam_id,
          title: exam.title,
          description: exam.description,
          instructions: exam.instructions,
          start_at: exam.start_at,
          end_at: exam.end_at,
          duration_minutes: exam.duration_minutes,
          status: exam.status,
          availability,
          publish_results: exam.publish_results,
          question_count: questionCount,
          attempt: attempt
            ? {
                attempt_id: attempt.attempt_id,
                status: attempt.status,
                started_at: attempt.started_at,
                deadline_at: attempt.deadline_at,
                submitted_at: attempt.submitted_at,
              }
            : null,
          result:
            exam.publish_results && result
              ? {
                  final_score: result.final_score,
                  max_score: result.max_score,
                  status: result.status,
                }
              : null,
        };
      });

    return {
      server_time: new Date().toISOString(),
      exams: visibleExams,
    };
  });

  return NextResponse.json(data);
}
