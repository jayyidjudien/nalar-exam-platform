import { NextRequest, NextResponse } from "next/server";
import { requireRole } from "@/lib/api-guard";
import { appendActivityLog, makeId, mutateDb, readDb } from "@/lib/db";
import { recalculateResultForAttempt } from "@/lib/grading";

export async function GET() {
  const auth = await requireRole("admin");
  if (!auth.ok) return auth.response;

  const db = readDb();
  const essayQuestions = db.questions.filter((q) => q.type === "essay");
  const submittedAttempts = db.attempts.filter(
    (a) => a.status !== "in_progress"
  );

  const items: Array<{
    attempt_id: string;
    exam_id: string;
    exam_title: string;
    user_id: string;
    user_name: string;
    question_id: string;
    question_text: string;
    weight: number;
    answer_value: string;
    manual_score: number | null;
    manual_note: string | null;
    submitted_at: string | null;
  }> = [];

  for (const att of submittedAttempts) {
    const exam = db.exams.find((e) => e.exam_id === att.exam_id);
    const user = db.users.find((u) => u.user_id === att.user_id);
    const qList = essayQuestions.filter((q) => q.exam_id === att.exam_id);
    for (const q of qList) {
      const ans = db.answers.find(
        (a) => a.attempt_id === att.attempt_id && a.question_id === q.question_id
      );
      items.push({
        attempt_id: att.attempt_id,
        exam_id: att.exam_id,
        exam_title: exam?.title || att.exam_id,
        user_id: att.user_id,
        user_name: user?.name || att.user_id,
        question_id: q.question_id,
        question_text: q.question_text,
        weight: q.weight,
        answer_value: ans?.answer_value || "",
        manual_score: ans?.manual_score ?? null,
        manual_note: ans?.manual_note ?? null,
        submitted_at: att.submitted_at,
      });
    }
  }

  return NextResponse.json({ items });
}

export async function POST(req: NextRequest) {
  const auth = await requireRole("admin");
  if (!auth.ok) return auth.response;

  const body = await req.json();
  const attemptId = String(body.attempt_id || "");
  const questionId = String(body.question_id || "");
  const score = Number(body.manual_score);
  const note = String(body.manual_note || "").trim();

  if (!attemptId || !questionId || Number.isNaN(score)) {
    return NextResponse.json(
      { error: "attempt_id, question_id, dan nilai manual wajib diisi." },
      { status: 400 }
    );
  }

  const outcome = await mutateDb((db) => {
    const q = db.questions.find((item) => item.question_id === questionId);
    if (!q) return { ok: false as const, error: "Soal tidak ditemukan." };
    if (score < 0 || score > q.weight) {
      return {
        ok: false as const,
        error: `Nilai manual harus berada di antara 0 dan bobot maksimal (${q.weight}).`,
      };
    }

    let ans = db.answers.find(
      (a) => a.attempt_id === attemptId && a.question_id === questionId
    );
    const now = new Date().toISOString();
    if (!ans) {
      ans = {
        answer_id: makeId("ANS"),
        attempt_id: attemptId,
        question_id: questionId,
        answer_value: "",
        saved_at: now,
        manual_score: score,
        manual_note: note || null,
        graded_by: auth.session.user_id,
        graded_at: now,
      };
      db.answers.push(ans);
    } else {
      ans.manual_score = score;
      ans.manual_note = note || null;
      ans.graded_by = auth.session.user_id;
      ans.graded_at = now;
    }

    const updatedResult = recalculateResultForAttempt(db, attemptId);

    appendActivityLog(db, {
      actor_id: auth.session.user_id,
      actor_name: auth.session.name,
      actor_role: "admin",
      action: "MANUAL_SCORE_SAVED",
      object_type: "attempt",
      object_id: attemptId,
      detail: `Koreksi manual soal ${questionId}: nilai ${score}/${q.weight}`,
    });

    return { ok: true as const, result: updatedResult };
  });

  if (!outcome.ok) {
    return NextResponse.json({ error: outcome.error }, { status: 400 });
  }
  return NextResponse.json({ result: outcome.result });
}
