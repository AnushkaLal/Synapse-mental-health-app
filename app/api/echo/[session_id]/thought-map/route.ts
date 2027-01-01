import { getThoughtMap, sessionIdSchema } from "@/lib/echo/thought-map-store";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ session_id: string }> },
) {
  const { session_id } = await params;
  if (!sessionIdSchema.safeParse(session_id).success) {
    return Response.json({ error: "Invalid session ID." }, { status: 400 });
  }

  try {
    const graph = getThoughtMap(session_id);
    if (!graph) {
      return Response.json({ error: "Thought map not found." }, { status: 404 });
    }
    return Response.json(graph, { headers: { "Cache-Control": "private, no-store" } });
  } catch {
    return Response.json({ error: "Could not load thought map." }, { status: 500 });
  }
}
