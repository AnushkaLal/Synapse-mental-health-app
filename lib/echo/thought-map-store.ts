import { existsSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { z } from "zod";
import {
  buildThoughtMap,
  thoughtMapSchema,
  type ThoughtMapEntry,
} from "./thought-map";

// Echo supplies the ID. Do not assume a particular database key format.
export const sessionIdSchema = z.string().min(1).refine(
  (id) => id === id.trim() && !id.includes("\0") && !id.includes("/"),
);

function databasePath() {
  return process.env.ECHO_THOUGHT_MAP_DB ?? "echo-thought-maps.sqlite";
}

export function saveThoughtMapForSession(sessionId: string, entry: ThoughtMapEntry) {
  const id = sessionIdSchema.parse(sessionId);
  const graph = buildThoughtMap(entry);
  const db = new DatabaseSync(databasePath());
  try {
    db.exec(`
      CREATE TABLE IF NOT EXISTS echo_thought_maps (
        session_id TEXT PRIMARY KEY,
        graph TEXT NOT NULL
      ) STRICT
    `);
    // Retrying a check-in must not replace an existing map.
    db.prepare(`
      INSERT INTO echo_thought_maps (session_id, graph) VALUES (?, ?)
      ON CONFLICT(session_id) DO NOTHING
    `).run(id, JSON.stringify(graph));
  } finally {
    db.close();
  }
}

export function getThoughtMap(sessionId: string) {
  const path = databasePath();
  if (!existsSync(path)) return null;

  const db = new DatabaseSync(path, { readOnly: true });
  try {
    const table = db.prepare(
      "SELECT 1 FROM sqlite_schema WHERE type = 'table' AND name = 'echo_thought_maps'",
    ).get();
    if (!table) return null;

    const row = db
      .prepare("SELECT graph FROM echo_thought_maps WHERE session_id = ?")
      .get(sessionId);
    if (!row) return null;
    if (typeof row.graph !== "string") throw new Error("Invalid stored map");
    return thoughtMapSchema.parse(JSON.parse(row.graph));
  } finally {
    db.close();
  }
}
