import { appendActivityLog, makeId } from "./db";
import type { Attempt, DatabaseSchema, Result } from "./types";

export function finalizeAndGradeAttempt(
  db: DatabaseSchema,
  attempt: Attempt,
  mode: "manual" | "auto_expired",
  actor: { id: string; name: string; role: "peserta" | "system" | "admin" }
): Result {
  // Idempotent: if already finalized, return existing result
  const existingResult = db.results.find(
    (r) => r.attempt_id === attempt.attempt_id
  );
  if (
    existingResult &&
    (attempt.status === "submitted" ||
      attempt.status === "expired" ||
      attempt.status === "pending_review" ||
      attempt.status === "graded")
  ) {
    return existingResult;
  }

  const examQuestions = db.questions.filter(
    (q) => q.exam_id === attempt.exam_id && q.active
  );
  const attemptAnswers = db.answers.filter(
    (a) => a.attempt_id === attempt.attempt_id
  );

  let correctCount = 0;
  let wrongCount = 0;
  let emptyCount = 0;
  let autoScore = 0;
  let manualScore = 0;
  let maxScore = 0;
  let hasUngradedEssay = false;

  for (const q of examQuestions) {
    maxScore += q.weight;
    const ans = attemptAnswers.find((a) => a.question_id === q.question_id);
    const val = ans?.answer_value?.trim() || "";

    if (q.type === "essay") {
      if (!val) {
        emptyCount += 1;
      }
      if (ans && ans.manual_score !== null) {
        manualScore += ans.manual_score;
      } else {
        hasUngradedEssay = true;
      }
    } else {
      if (!val) {
        emptyCount += 1;
      } else if (q.correct_option_id && val === q.correct_option_id) {
        correctCount += 1;
        autoScore += q.weight;
      } else {
        wrongCount += 1;
      }
    }
  }

  const finalScore = autoScore + manualScore;
  const resultStatus: Result["status"] = hasUngradedEssay
    ? "pending_review"
    : "graded";

  attempt.submitted_at = attempt.submitted_at || new Date().toISOString();
  attempt.status = hasUngradedEssay
    ? "pending_review"
    : mode === "auto_expired"
      ? "expired"
      : "graded";

  const result: Result = existingResult || {
    result_id: makeId("RES"),
    attempt_id: attempt.attempt_id,
    exam_id: attempt.exam_id,
    user_id: attempt.user_id,
    correct_count: correctCount,
    wrong_count: wrongCount,
    empty_count: emptyCount,
    auto_score: autoScore,
    manual_score: manualScore,
    max_score: maxScore,
    final_score: finalScore,
    status: resultStatus,
    calculated_at: new Date().toISOString(),
  };

  result.correct_count = correctCount;
  result.wrong_count = wrongCount;
  result.empty_count = emptyCount;
  result.auto_score = autoScore;
  result.manual_score = manualScore;
  result.max_score = maxScore;
  result.final_score = finalScore;
  result.status = resultStatus;
  result.calculated_at = new Date().toISOString();

  if (!existingResult) {
    db.results.push(result);
  }

  appendActivityLog(db, {
    actor_id: actor.id,
    actor_name: actor.name,
    actor_role: actor.role,
    action:
      mode === "auto_expired" ? "ATTEMPT_AUTO_SUBMITTED" : "ATTEMPT_SUBMITTED",
    object_type: "attempt",
    object_id: attempt.attempt_id,
    detail: `Ujian dikumpulkan (${mode === "auto_expired" ? "waktu habis" : "manual"}). Nilai sementara: ${finalScore}/${maxScore}`,
  });

  return result;
}

export function recalculateResultForAttempt(
  db: DatabaseSchema,
  attemptId: string
): Result | null {
  const attempt = db.attempts.find((a) => a.attempt_id === attemptId);
  if (!attempt) return null;

  const examQuestions = db.questions.filter(
    (q) => q.exam_id === attempt.exam_id && q.active
  );
  const attemptAnswers = db.answers.filter((a) => a.attempt_id === attemptId);

  let correctCount = 0;
  let wrongCount = 0;
  let emptyCount = 0;
  let autoScore = 0;
  let manualScore = 0;
  let maxScore = 0;
  let hasUngradedEssay = false;

  for (const q of examQuestions) {
    maxScore += q.weight;
    const ans = attemptAnswers.find((a) => a.question_id === q.question_id);
    const val = ans?.answer_value?.trim() || "";

    if (q.type === "essay") {
      if (!val) emptyCount += 1;
      if (ans && ans.manual_score !== null) {
        manualScore += ans.manual_score;
      } else {
        hasUngradedEssay = true;
      }
    } else {
      if (!val) {
        emptyCount += 1;
      } else if (q.correct_option_id && val === q.correct_option_id) {
        correctCount += 1;
        autoScore += q.weight;
      } else {
        wrongCount += 1;
      }
    }
  }

  const resultStatus: Result["status"] = hasUngradedEssay
    ? "pending_review"
    : "graded";
  attempt.status = hasUngradedEssay ? "pending_review" : "graded";

  let result = db.results.find((r) => r.attempt_id === attemptId);
  if (!result) {
    result = {
      result_id: makeId("RES"),
      attempt_id: attemptId,
      exam_id: attempt.exam_id,
      user_id: attempt.user_id,
      correct_count: correctCount,
      wrong_count: wrongCount,
      empty_count: emptyCount,
      auto_score: autoScore,
      manual_score: manualScore,
      max_score: maxScore,
      final_score: autoScore + manualScore,
      status: resultStatus,
      calculated_at: new Date().toISOString(),
    };
    db.results.push(result);
  } else {
    result.correct_count = correctCount;
    result.wrong_count = wrongCount;
    result.empty_count = emptyCount;
    result.auto_score = autoScore;
    result.manual_score = manualScore;
    result.max_score = maxScore;
    result.final_score = autoScore + manualScore;
    result.status = resultStatus;
    result.calculated_at = new Date().toISOString();
  }

  return result;
}
