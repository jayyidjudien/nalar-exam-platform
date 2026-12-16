import { NextResponse } from "next/server";
import { requireRole } from "@/lib/api-guard";
import { readDb } from "@/lib/db";

export async function GET() {
  const auth = await requireRole("admin");
  if (!auth.ok) return auth.response;

  const db = readDb();
  const results = db.results
    .slice()
    .sort((a, b) => b.calculated_at.localeCompare(a.calculated_at))
    .map((r) => {
      const user = db.users.find((u) => u.user_id === r.user_id);
      const exam = db.exams.find((e) => e.exam_id === r.exam_id);
      const attempt = db.attempts.find((a) => a.attempt_id === r.attempt_id);
      return {
        ...r,
        user_name: user?.name || r.user_id,
        username: user?.username || "",
        exam_title: exam?.title || r.exam_id,
        passing_score: exam?.passing_score ?? 70,
        started_at: attempt?.started_at || null,
        submitted_at: attempt?.submitted_at || null,
        attempt_status: attempt?.status || "submitted",
      };
    });

  return NextResponse.json({ results });
}
