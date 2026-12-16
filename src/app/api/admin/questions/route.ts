import { NextRequest, NextResponse } from "next/server";
import { requireRole } from "@/lib/api-guard";
import { appendActivityLog, makeId, mutateDb, readDb } from "@/lib/db";
import type { QuestionType } from "@/lib/types";

export async function GET(req: NextRequest) {
  const auth = await requireRole("admin");
  if (!auth.ok) return auth.response;

  const examId = req.nextUrl.searchParams.get("exam_id");
  const db = readDb();
  const questions = db.questions
    .filter((q) => (!examId ? true : q.exam_id === examId))
    .sort((a, b) => a.order - b.order)
    .map((q) => ({
      ...q,
      options: db.options
        .filter((o) => o.question_id === q.question_id)
        .sort((a, b) => a.option_order - b.option_order),
      audio: q.media_id
        ? db.audio_media.find((m) => m.audio_id === q.media_id) || null
        : null,
    }));

  return NextResponse.json({ questions });
}

export async function POST(req: NextRequest) {
  const auth = await requireRole("admin");
  if (!auth.ok) return auth.response;

  const body = await req.json();

  // Bulk Excel import
  if (Array.isArray(body.bulk)) {
    const examId = String(body.exam_id || "");
    const rows = body.bulk as Array<{
      type?: QuestionType;
      question_text?: string;
      option_a?: string;
      option_b?: string;
      option_c?: string;
      option_d?: string;
      correct_key?: string; // "A" | "B" | "C" | "D"
      weight?: number;
      media_id?: string;
      image_url?: string;
      explanation?: string;
    }>;

    if (!examId) {
      return NextResponse.json(
        { error: "exam_id target impor wajib dipilih." },
        { status: 400 }
      );
    }

    const outcome = await mutateDb((db) => {
      const examExists = db.exams.some((e) => e.exam_id === examId);
      if (!examExists) {
        return { ok: false as const, error: "Ujian target tidak ditemukan." };
      }
      let imported = 0;
      const errors: Array<{ row: number; reason: string }> = [];
      let currentOrder =
        db.questions.filter((q) => q.exam_id === examId).length + 1;
      const now = new Date().toISOString();

      rows.forEach((row, idx) => {
        const type: QuestionType = row.type || "pg";
        const qText = String(row.question_text || "").trim();
        const weight = Number(row.weight ?? 10);

        if (!qText) {
          errors.push({ row: idx + 1, reason: "Teks soal kosong" });
          return;
        }
        if (weight <= 0) {
          errors.push({ row: idx + 1, reason: "Bobot soal harus > 0" });
          return;
        }

        const qId = makeId("QST");
        let correctOptionId: string | null = null;

        if (type !== "essay") {
          const optTexts = [
            row.option_a,
            row.option_b,
            row.option_c,
            row.option_d,
          ].map((t) => String(t || "").trim());

          if (optTexts.filter(Boolean).length < 2) {
            errors.push({
              row: idx + 1,
              reason: "Pilihan ganda minimal memiliki 2 opsi (A dan B)",
            });
            return;
          }

          const keyLetter = String(row.correct_key || "A")
            .trim()
            .toUpperCase();
          const keyIdx = ["A", "B", "C", "D"].indexOf(keyLetter);
          if (keyIdx === -1 || !optTexts[keyIdx]) {
            errors.push({
              row: idx + 1,
              reason: `Kunci jawaban '${keyLetter}' tidak valid`,
            });
            return;
          }

          optTexts.forEach((txt, oIdx) => {
            if (!txt) return;
            const optId = `${qId}-OPT-${oIdx + 1}`;
            if (oIdx === keyIdx) correctOptionId = optId;
            db.options.push({
              option_id: optId,
              question_id: qId,
              option_text: txt,
              option_order: oIdx + 1,
            });
          });
        }

        db.questions.push({
          question_id: qId,
          exam_id: examId,
          type,
          question_text: qText,
          media_id: row.media_id ? String(row.media_id).trim() : null,
          image_url: row.image_url ? String(row.image_url).trim() : null,
          correct_option_id: correctOptionId,
          weight,
          order: currentOrder++,
          active: true,
          explanation: row.explanation ? String(row.explanation).trim() : undefined,
          created_at: now,
        });
        imported += 1;
      });

      appendActivityLog(db, {
        actor_id: auth.session.user_id,
        actor_name: auth.session.name,
        actor_role: "admin",
        action: "QUESTIONS_IMPORTED",
        object_type: "exam",
        object_id: examId,
        detail: `Impor Excel soal: ${imported} berhasil, ${errors.length} gagal`,
      });

      return { ok: true as const, imported, errors };
    });

    if (!outcome.ok) {
      return NextResponse.json({ error: outcome.error }, { status: 404 });
    }
    return NextResponse.json(outcome);
  }

  const examId = String(body.exam_id || "");
  const type = (body.type as QuestionType) || "pg";
  const questionText = String(body.question_text || "").trim();
  const weight = Number(body.weight ?? 10);
  const options = Array.isArray(body.options)
    ? (body.options as Array<{ option_text: string; is_correct?: boolean }>)
    : [];

  if (!examId || !questionText || weight <= 0) {
    return NextResponse.json(
      { error: "Ujian, teks pertanyaan, dan bobot (> 0) wajib diisi." },
      { status: 400 }
    );
  }

  if (type !== "essay") {
    const validOpts = options.filter((o) => o.option_text?.trim());
    if (validOpts.length < 2) {
      return NextResponse.json(
        { error: "Soal pilihan ganda minimal memiliki 2 pilihan jawaban." },
        { status: 400 }
      );
    }
    if (!validOpts.some((o) => o.is_correct)) {
      return NextResponse.json(
        { error: "Pilih satu kunci jawaban yang benar." },
        { status: 400 }
      );
    }
  }

  const created = await mutateDb((db) => {
    const qId = makeId("QST");
    const order =
      db.questions.filter((q) => q.exam_id === examId).length + 1;
    let correctOptionId: string | null = null;

    if (type !== "essay") {
      options
        .filter((o) => o.option_text?.trim())
        .forEach((o, idx) => {
          const optId = `${qId}-OPT-${idx + 1}`;
          if (o.is_correct) correctOptionId = optId;
          db.options.push({
            option_id: optId,
            question_id: qId,
            option_text: o.option_text.trim(),
            option_order: idx + 1,
          });
        });
    }

    const question = {
      question_id: qId,
      exam_id: examId,
      type,
      question_text: questionText,
      media_id: body.media_id ? String(body.media_id) : null,
      image_url: body.image_url ? String(body.image_url).trim() : null,
      correct_option_id: correctOptionId,
      weight,
      order,
      active: true,
      explanation: body.explanation ? String(body.explanation).trim() : undefined,
      created_at: new Date().toISOString(),
    };
    db.questions.push(question);

    appendActivityLog(db, {
      actor_id: auth.session.user_id,
      actor_name: auth.session.name,
      actor_role: "admin",
      action: "QUESTION_CREATED",
      object_type: "question",
      object_id: qId,
      detail: `Soal (${type}) ditambahkan ke ujian ${examId}`,
    });

    return question;
  });

  return NextResponse.json({ question: created }, { status: 201 });
}

export async function PATCH(req: NextRequest) {
  const auth = await requireRole("admin");
  if (!auth.ok) return auth.response;

  const body = await req.json();
  const questionId = String(body.question_id || "");
  if (!questionId) {
    return NextResponse.json(
      { error: "question_id wajib diisi." },
      { status: 400 }
    );
  }

  const updated = await mutateDb((db) => {
    const q = db.questions.find((item) => item.question_id === questionId);
    if (!q) return null;

    if (body.question_text !== undefined)
      q.question_text = String(body.question_text).trim();
    if (body.weight !== undefined) q.weight = Math.max(1, Number(body.weight));
    if (body.active !== undefined) q.active = Boolean(body.active);
    if (body.media_id !== undefined) q.media_id = body.media_id || null;
    if (body.image_url !== undefined) q.image_url = body.image_url || null;
    if (body.explanation !== undefined)
      q.explanation = String(body.explanation).trim() || undefined;

    if (Array.isArray(body.options) && q.type !== "essay") {
      db.options = db.options.filter((o) => o.question_id !== q.question_id);
      let correctOptId: string | null = null;
      (body.options as Array<{ option_text: string; is_correct?: boolean }>)
        .filter((o) => o.option_text?.trim())
        .forEach((o, idx) => {
          const optId = `${q.question_id}-OPT-${idx + 1}`;
          if (o.is_correct) correctOptId = optId;
          db.options.push({
            option_id: optId,
            question_id: q.question_id,
            option_text: o.option_text.trim(),
            option_order: idx + 1,
          });
        });
      q.correct_option_id = correctOptId;
    }

    appendActivityLog(db, {
      actor_id: auth.session.user_id,
      actor_name: auth.session.name,
      actor_role: "admin",
      action: "QUESTION_UPDATED",
      object_type: "question",
      object_id: q.question_id,
      detail: `Soal ${q.question_id} diperbarui`,
    });

    return q;
  });

  if (!updated) {
    return NextResponse.json({ error: "Soal tidak ditemukan." }, { status: 404 });
  }
  return NextResponse.json({ question: updated });
}

export async function DELETE(req: NextRequest) {
  const auth = await requireRole("admin");
  if (!auth.ok) return auth.response;

  const questionId = req.nextUrl.searchParams.get("question_id") || "";
  if (!questionId) {
    return NextResponse.json(
      { error: "question_id wajib diisi." },
      { status: 400 }
    );
  }

  const deleted = await mutateDb((db) => {
    const q = db.questions.find((item) => item.question_id === questionId);
    if (!q) return false;
    const hasActiveAttempt = db.attempts.some(
      (a) => a.exam_id === q.exam_id && a.status === "in_progress"
    );
    if (hasActiveAttempt) {
      q.active = false;
    } else {
      db.questions = db.questions.filter((item) => item.question_id !== questionId);
      db.options = db.options.filter((o) => o.question_id !== questionId);
    }
    appendActivityLog(db, {
      actor_id: auth.session.user_id,
      actor_name: auth.session.name,
      actor_role: "admin",
      action: "QUESTION_REMOVED",
      object_type: "question",
      object_id: questionId,
      detail: `Soal ${questionId} dihapus/dinonaktifkan`,
    });
    return true;
  });

  if (!deleted) {
    return NextResponse.json({ error: "Soal tidak ditemukan." }, { status: 404 });
  }
  return NextResponse.json({ ok: true });
}
