import { z } from "zod";

const text = z.string().trim().min(1);
const entrySchema = z.object({
  worry: z.string().trim().optional(),
  pattern: z.string().trim().optional(),
});

const node = z.object({
  id: text,
  label: text,
  type: z.enum([
    "worry", "pattern", "trigger", "assumption", "consequence", "thought",
  ]),
  state: z.enum(["provided", "open"]),
});

const edge = z.object({
  id: text,
  source: text,
  target: text,
  relation: z.enum([
    "has_pattern", "triggered_by", "assumes", "may_lead_to", "related_to",
  ]),
});

export const thoughtMapSchema = z
  .object({ nodes: z.array(node).min(1), edges: z.array(edge) })
  .refine(({ nodes, edges }) => {
    const ids = new Set(nodes.map((n) => n.id));
    return (
      ids.size === nodes.length &&
      new Set(edges.map((e) => e.id)).size === edges.length &&
      edges.every((e) => ids.has(e.source) && ids.has(e.target))
    );
  }, "Thought maps require unique IDs and existing edge endpoints");

export type ThoughtMapEntry = z.infer<typeof entrySchema>;
export type ThoughtMap = z.infer<typeof thoughtMapSchema>;
type ThoughtNode = z.infer<typeof node>;
type BranchType = Exclude<ThoughtNode["type"], "worry">;

const relations = {
  pattern: "has_pattern",
  trigger: "triggered_by",
  assumption: "assumes",
  consequence: "may_lead_to",
  thought: "related_to",
} satisfies Record<BranchType, z.infer<typeof edge>["relation"]>;

function classify(label: string) {
  if (/^because\b/i.test(label)) return "trigger";
  if (/^i assume\b/i.test(label)) return "assumption";
  if (/^what if\b/i.test(label)) return "consequence";
  return "thought";
}

export function buildThoughtMap(entry: ThoughtMapEntry): ThoughtMap {
  const { worry, pattern } = entrySchema.parse(entry);
  const [first, ...rest] = (worry ?? "")
    .split(/\n+|(?<=[.!?])\s+|(?<=\S)\s+(?=because\s)/i)
    .map((part) => part.trim())
    .filter(Boolean);
  const root = first || pattern;
  if (!root) throw new Error("An Echo entry is required");

  const nodes: ThoughtNode[] = [{
    id: "root",
    label: root,
    type: first ? "worry" : "pattern",
    state: "provided",
  }];
  const edges: ThoughtMap["edges"] = [];

  function add(type: BranchType, label: string, state: ThoughtNode["state"]) {
    const target = `node-${nodes.length}`;
    nodes.push({ id: target, label, type, state });
    edges.push({
      id: `edge-${edges.length + 1}`,
      source: "root",
      target,
      relation: relations[type],
    });
  }

  if (pattern && pattern !== root) add("pattern", pattern, "provided");
  for (const part of rest) add(classify(part), part, "provided");

  // A single thought leaves these categories open until more context is available.
  if (edges.length === 0) {
    add("trigger", "Trigger", "open");
    add("assumption", "Assumption", "open");
    add("consequence", "Possible consequence", "open");
  }
  return thoughtMapSchema.parse({ nodes, edges });
}
