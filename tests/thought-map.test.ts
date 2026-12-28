import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { existsSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { afterEach, beforeEach, test } from "node:test";
import { GET } from "@/app/api/echo/[session_id]/thought-map/route";
import { buildThoughtMap, thoughtMapSchema } from "@/lib/echo/thought-map";
import { saveThoughtMapForSession } from "@/lib/echo/thought-map-store";

const originalPath = process.env.ECHO_THOUGHT_MAP_DB;
let path: string;
beforeEach(() => {
  path = join(tmpdir(), `echo-${randomUUID()}.sqlite`);
  process.env.ECHO_THOUGHT_MAP_DB = path;
});

afterEach(() => {
  if (originalPath === undefined) delete process.env.ECHO_THOUGHT_MAP_DB;
  else process.env.ECHO_THOUGHT_MAP_DB = originalPath;
  rmSync(path, { force: true });
});

function get(session_id: string) {
  const url = `http://localhost/api/echo/${encodeURIComponent(session_id)}/thought-map`;
  return GET(new Request(url), {
    params: Promise.resolve({ session_id }),
  });
}

test("links the user's own thoughts and selected pattern to the worry", () => {
  const { nodes, edges } = buildThoughtMap({
    worry: "I'm nervous because my interview is tomorrow. I assume it'll be hard. What if I freeze?",
    pattern: "Work pressure",
  });
  assert.deepEqual(nodes.map((n) => [n.type, n.label]), [
    ["worry", "I'm nervous"],
    ["pattern", "Work pressure"],
    ["trigger", "because my interview is tomorrow."],
    ["assumption", "I assume it'll be hard."],
    ["consequence", "What if I freeze?"],
  ]);
  assert.ok(nodes.every((n) => n.state === "provided"));
  assert.deepEqual(edges.map((e) => e.relation), [
    "has_pattern", "triggered_by", "assumes", "may_lead_to",
  ]);
  assert.deepEqual(edges.map((e) => e.target), nodes.slice(1).map((n) => n.id));
  assert.ok(edges.every((e) => e.source === nodes[0].id));
});

test("keeps unclassified thoughts and skips a repeated root pattern", () => {
  const map = buildThoughtMap({
    worry: "Work pressure\nThe meeting is at noon.",
    pattern: "Work pressure",
  });
  assert.equal(map.nodes.length, 2);
  assert.equal(map.nodes[1].label, "The meeting is at noon.");
  assert.equal(map.edges[0].relation, "related_to");
});

test("rejects missing endpoints and duplicate IDs", () => {
  const { nodes, edges } = buildThoughtMap({ worry: "Deadlines" });
  for (const invalid of [
    { nodes: nodes.slice(1), edges },
    { nodes: nodes.slice(0, 1), edges },
    { nodes: [...nodes, nodes[0]], edges },
    { nodes, edges: [...edges, edges[0]] },
  ]) {
    assert.equal(thoughtMapSchema.safeParse(invalid).success, false);
  }
});

test("maps stay separate for IDs supplied by Echo, including non-UUID keys", async () => {
  const a = "42";
  const b = randomUUID();
  saveThoughtMapForSession(a, { worry: "  Deadlines  " });
  saveThoughtMapForSession(b, { pattern: "Replaying past conversations" });
  for (const [id, label] of [[a, "Deadlines"], [b, "Replaying past conversations"]]) {
    const response = await get(id);
    assert.equal(response.status, 200);
    assert.match(response.headers.get("cache-control") ?? "", /no-store/);
    const map = thoughtMapSchema.parse(await response.json());
    assert.equal(map.nodes[0].label, label);
    assert.deepEqual(map.nodes.filter((n) => n.state === "provided"), [map.nodes[0]]);
    assert.deepEqual(map.nodes.slice(1).map((n) => n.type), [
      "trigger", "assumption", "consequence",
    ]);
    assert.equal(map.edges.length, 3);
    assert.deepEqual(await (await get(id)).json(), map);
  }
});

test("saving a map does not create or change Echo sessions", () => {
  const db = new DatabaseSync(path);
  try {
    db.exec("CREATE TABLE echo_sessions (id TEXT PRIMARY KEY, entry TEXT)");
    db.exec("INSERT INTO echo_sessions VALUES ('s1', 'Existing entry')");
    const sessions = db.prepare("SELECT * FROM echo_sessions");
    const before = sessions.all();
    saveThoughtMapForSession("s1", { worry: "Existing entry" });
    assert.deepEqual(sessions.all(), before);
    const columns = db.prepare("PRAGMA table_info(echo_thought_maps)").all();
    assert.deepEqual(columns.map((column) => column.name), ["session_id", "graph"]);
  } finally {
    db.close();
  }
});

test("retrying a save does not overwrite the original map", async () => {
  const entry = { worry: "The exam is tomorrow. What if I'm late?" };
  saveThoughtMapForSession("exam", entry);
  saveThoughtMapForSession("exam", { pattern: "Work pressure" });
  assert.deepEqual(await (await get("exam")).json(), buildThoughtMap(entry));
});

test("empty input and invalid session IDs cannot create a map", async () => {
  for (const entry of [{}, { worry: " " }, { worry: "", pattern: "\t" }]) {
    assert.throws(() => saveThoughtMapForSession("empty", entry));
  }
  for (const id of ["", " ", "a/b", "id\0suffix"]) {
    assert.throws(() => saveThoughtMapForSession(id, { pattern: "Work pressure" }));
    assert.equal((await get(id)).status, 400);
  }
  assert.equal(existsSync(path), false);
});

test("a GET for an unknown session leaves the filesystem untouched", async () => {
  assert.equal((await get("missing")).status, 404);
  assert.equal(existsSync(path), false);
  saveThoughtMapForSession("known", { worry: "Test" });
  assert.equal((await get("missing")).status, 404);
});

test("GET before the first map returns 404 without creating tables", async () => {
  const db = new DatabaseSync(path);
  try {
    db.exec("CREATE TABLE echo_sessions (id TEXT PRIMARY KEY)");
    const schema = db.prepare("SELECT name FROM sqlite_schema");
    const before = schema.all();
    assert.equal((await get("s1")).status, 404);
    assert.deepEqual(schema.all(), before);
  } finally {
    db.close();
  }
});

test("round trips Unicode, line breaks and a selected pattern", async () => {
  const entry = { worry: "कल परीक्षा है।\r\nWhat if I forget?", pattern: "Exams" };
  saveThoughtMapForSession("s-123", entry);
  const response = await get("s-123");
  const graph = thoughtMapSchema.parse(await response.json());
  assert.deepEqual(graph.nodes.map((n) => n.label), [
    "कल परीक्षा है।", "Exams", "What if I forget?",
  ]);
  assert.deepEqual(graph.edges.map((e) => e.relation), ["has_pattern", "may_lead_to"]);
});

test("refuses malformed JSON and dangling links without leaking entry data", async () => {
  saveThoughtMapForSession("private", { worry: "Private worry" });
  const db = new DatabaseSync(path);
  try {
    const update = db.prepare("UPDATE echo_thought_maps SET graph = ? WHERE session_id = ?");
    const map = buildThoughtMap({ worry: "Private worry" });
    map.edges[0].target = "missing";
    for (const invalid of ["{", JSON.stringify(map)]) {
      update.run(invalid, "private");
      const response = await get("private");
      assert.equal(response.status, 500);
      assert.doesNotMatch(await response.text(), /Private worry|missing|SQLite/);
    }
  } finally {
    db.close();
  }
});
