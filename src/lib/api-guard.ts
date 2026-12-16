import { NextResponse } from "next/server";
import { getSession, type SessionPayload } from "./auth";
import type { UserRole } from "./types";

export async function requireRole(
  role: UserRole
): Promise<
  | { ok: true; session: SessionPayload }
  | { ok: false; response: NextResponse }
> {
  const session = await getSession();
  if (!session) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "Sesi berakhir. Silakan login kembali." },
        { status: 401 }
      ),
    };
  }
  if (session.role !== role) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "Anda tidak memiliki izin untuk mengakses fitur ini." },
        { status: 403 }
      ),
    };
  }
  return { ok: true, session };
}
