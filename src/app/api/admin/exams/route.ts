import { NextRequest, NextResponse } from "next/server";
import { requireRole } from "@/lib/api-guard";
import { appendActivityLog, makeId, mutateDb, readDb } from "@/lib/db";
import type { ExamStatus } from "@/lib/types";

export async function GET() {
  const auth = await requireRole("admin");
  if (!auth.ok) return auth.response;

  const db = readDb();
  const exams = db.exams.map((exam) => {
    const questionCount = db.questions.filter(
      (q) => q.exam_id === exam.exam_id && q.active
    ).length;
    const attemptCount = db.attempts.filter(
      (a) => a.exam_id === exam.exam_id
    ).length;
    const activeCount = db.attempts.filter(
      (a) => a.exam_id === exam.exam_id && a.status === "in_progress"
    ).length;
    return {
      ...exam,
      question_count: questionCount,
      attempt_count: attemptCount,
      active_attempt_count: activeCount,
    };
  });

  return NextResponse.json({ exams });
}

export async function POST(req: NextRequest) {
  const auth = await requireRole("admin");
  if (!auth.ok) return auth.response;

  const body = await req.json();
  const title = String(body.title || "").trim();
  const startAt = String(body.start_at || "");
  const endAt = String(body.end_at || "");
  const durationMinutes = Number(body.duration_minutes || 60);

  if (!title || !startAt || !endAt || durationMinutes <= 0) {
    return NextResponse.json(
      { error: "Judul, jadwal mulai, jadwal selesai, dan durasi wajib valid." },
      { status: 400 }
    );
  }
  if (new Date(endAt).getTime() <= new Date(startAt).getTime()) {
    return NextResponse.json(
      { error: "Jadwal selesai harus lebih akhir dari jadwal mulai." },
      { status: 400 }
    );
  }

  const exam = await mutateDb((db) => {
    const now = new Date().toISOString();
    const newExam = {
      exam_id: makeId("EXM"),
      title,
      description: String(body.description || "").trim(),
      instructions: String(body.instructions || "").trim(),
      start_at: new Date(startAt).toISOString(),
      end_at: new Date(endAt).toISOString(),
      duration_minutes: durationMinutes,
      status: (body.status as ExamStatus) || "draft",
      publish_results: Boolean(body.publish_results ?? true),
      show_discussion: Boolean(body.show_discussion ?? false),
      shuffle_questions: Boolean(body.shuffle_questions ?? false),
      passing_score: Number(body.passing_score ?? 70),
      created_at: now,
      updated_at: now,
    };
    db.exams.unshift(newExam);
    appendActivityLog(db, {
      actor_id: auth.session.user_id,
      actor_name: auth.session.name,
      actor_role: "admin",
      action: "EXAM_CREATED",
      object_type: "exam",
      object_id: newExam.exam_id,
      detail: `Ujian baru dibuat: ${newExam.title} (${newExam.status})`,
    });
    return newExam;
  });

  return NextResponse.json({ exam }, { status: 201 });
}

export async function PATCH(req: NextRequest) {
  const auth = await requireRole("admin");
  if (!auth.ok) return auth.response;

  const body = await req.json();
  const examId = String(body.exam_id || "");
  if (!examId) {
    return NextResponse.json({ error: "exam_id wajib diisi." }, { status: 400 });
  }

  const result = await mutateDb((db) => {
    const exam = db.exams.find((e) => e.exam_id === examId);
    if (!exam) return { ok: false as const, status: 404, error: "Ujian tidak ditemukan." };

    if (body.title !== undefined) exam.title = String(body.title).trim();
    if (body.description !== undefined)
      exam.description = String(body.description).trim();
    if (body.instructions !== undefined)
      exam.instructions = String(body.instructions).trim();
    if (body.start_at !== undefined)
      exam.start_at = new Date(String(body.start_at)).toISOString();
    if (body.end_at !== undefined)
      exam.end_at = new Date(String(body.end_at)).toISOString();
    if (body.duration_minutes !== undefined)
      exam.duration_minutes = Math.max(1, Number(body.duration_minutes));
    if (body.publish_results !== undefined)
      exam.publish_results = Boolean(body.publish_results);
    if (body.show_discussion !== undefined)
      exam.show_discussion = Boolean(body.show_discussion);
    if (body.shuffle_questions !== undefined)
      exam.shuffle_questions = Boolean(body.shuffle_questions);
    if (body.passing_score !== undefined)
      exam.passing_score = Number(body.passing_score);
    if (body.status !== undefined) {
      const qCount = db.questions.filter(
        (q) => q.exam_id === exam.exam_id && q.active
      ).length;
      if (body.status === "published" && qCount === 0) {
        return {
          ok: false as const,
          status: 400,
          error: "Ujian tidak dapat dipublikasikan sebelum memiliki minimal 1 soal aktif.",
        };
      }
      exam.status = body.status as ExamStatus;
    }
    exam.updated_at = new Date().toISOString();

    appendActivityLog(db, {
      actor_id: auth.session.user_id,
      actor_name: auth.session.name,
      actor_role: "admin",
      action: "EXAM_UPDATED",
      object_type: "exam",
      object_id: exam.exam_id,
      detail: `Ujian ${exam.title} diperbarui (status: ${exam.status})`,
    });

    return { ok: true as const, exam };
  });

  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: result.status });
  }
  return NextResponse.json({ exam: result.exam });
}
