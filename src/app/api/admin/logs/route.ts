import { NextResponse } from "next/server";
import { requireRole } from "@/lib/api-guard";
import { readDb } from "@/lib/db";

export async function GET() {
  const auth = await requireRole("admin");
  if (!auth.ok) return auth.response;

  const db = readDb();
  return NextResponse.json({ logs: db.activity_logs });
}
