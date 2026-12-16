import fs from "fs";
import path from "path";
import crypto from "crypto";
import { createSeedDatabase } from "./seed";
import { syncPushToAppsScript } from "./apps-script-client";
import type { ActivityLog, DatabaseSchema, UserRole } from "./types";

const IS_VERCEL = Boolean(process.env.VERCEL);
const DB_FILE = IS_VERCEL
  ? path.join("/tmp", "nalar-db.json")
  : path.join(process.cwd(), "data", "nalar-db.json");

let writeQueue: Promise<unknown> = Promise.resolve();

function ensureDbFile(): DatabaseSchema {
  try {
    if (fs.existsSync(DB_FILE)) {
      const raw = fs.readFileSync(DB_FILE, "utf8");
      return JSON.parse(raw) as DatabaseSchema;
    }
  } catch {
    // Fall through to re-seed
  }
  const seed = createSeedDatabase();
  const dir = path.dirname(DB_FILE);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  fs.writeFileSync(DB_FILE, JSON.stringify(seed, null, 2), "utf8");
  return seed;
}

export function readDb(): DatabaseSchema {
  return ensureDbFile();
}

export function writeDbSnapshot(db: DatabaseSchema): void {
  const dir = path.dirname(DB_FILE);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2), "utf8");
}

export async function mutateDb<T>(
  mutator: (db: DatabaseSchema) => T | Promise<T>
): Promise<T> {
  const run = writeQueue.then(async () => {
    const db = ensureDbFile();
    const result = await mutator(db);
    writeDbSnapshot(db);

    const appsScriptUrl =
      process.env.APPS_SCRIPT_URL || db.settings.apps_script_url || "";
    if (appsScriptUrl) {
      // Non-blocking best-effort sync to Google Sheets via Apps Script
      syncPushToAppsScript(appsScriptUrl, db).catch(() => undefined);
    }

    return result;
  });
  writeQueue = run.catch(() => undefined);
  return run;
}

export function makeId(prefix: string): string {
  return `${prefix}-${crypto.randomBytes(4).toString("hex").toUpperCase()}`;
}

export function appendActivityLog(
  db: DatabaseSchema,
  entry: {
    actor_id: string;
    actor_name: string;
    actor_role: UserRole | "system";
    action: string;
    object_type: string;
    object_id: string;
    detail: string;
  }
): ActivityLog {
  const log: ActivityLog = {
    log_id: makeId("LOG"),
    ...entry,
    server_timestamp: new Date().toISOString(),
  };
  db.activity_logs.unshift(log);
  if (db.activity_logs.length > 500) {
    db.activity_logs = db.activity_logs.slice(0, 500);
  }
  return log;
}
