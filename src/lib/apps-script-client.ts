import type { DatabaseSchema } from "./types";

export interface AppsScriptResponse<T = unknown> {
  ok: boolean;
  error?: string;
  data?: T;
  [key: string]: unknown;
}

export async function callAppsScript<T = unknown>(
  url: string,
  action: string,
  payload: Record<string, unknown> = {}
): Promise<AppsScriptResponse<T>> {
  const secret = process.env.APPS_SCRIPT_SECRET || "";
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      action,
      secret,
      ...payload,
    }),
    redirect: "follow",
  });

  const text = await res.text();
  try {
    return JSON.parse(text) as AppsScriptResponse<T>;
  } catch {
    return {
      ok: false,
      error: `Respons Apps Script bukan JSON valid (HTTP ${res.status}). Pastikan akses Web App diset ke 'Anyone'.`,
    };
  }
}

export async function syncPushToAppsScript(
  url: string,
  db: DatabaseSchema
): Promise<AppsScriptResponse> {
  // Strip large inline base64 audio blobs when syncing table rows to Google Sheets
  const sanitizedDb: DatabaseSchema = {
    ...db,
    audio_media: db.audio_media.map(({ data_base64: _b64, ...rest }) => rest),
  };
  return callAppsScript(url, "sync_save", { data: sanitizedDb });
}

export async function syncPullFromAppsScript(
  url: string
): Promise<AppsScriptResponse<DatabaseSchema | null>> {
  return callAppsScript<DatabaseSchema | null>(url, "sync_load");
}
