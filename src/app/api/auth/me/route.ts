import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { readDb } from "@/lib/db";

export async function GET() {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Tidak terautentikasi" }, { status: 401 });
  }
  const db = readDb();
  const user = db.users.find((u) => u.user_id === session.user_id);
  if (!user || user.status !== "active") {
    return NextResponse.json({ error: "Sesi tidak valid" }, { status: 401 });
  }
  return NextResponse.json({
    user: {
      user_id: user.user_id,
      name: user.name,
      username: user.username,
      email: user.email,
      role: user.role,
    },
  });
}
