import { logError } from "@/Logger";

/**
 * Client render crashes (12.53.3): the page's error boundary posts what broke, so a black screen on a tester's machine
 * reaches the server log. Public (a crash can happen before login), small and rate limited per IP; only text is kept.
 */
const MAX_BYTES = 8 * 1024;
const LIMIT_PER_MIN = 10;
const hits = new Map<string, { since: number; n: number }>();

function clean(v: unknown, max: number): string {
  return typeof v === "string" ? v.replace(/[\u0000-\u001f\u007f-\u009f]/g, " ").slice(0, max) : "";
}

export async function handleClientError(req: Request, ip: string): Promise<Response> {
  if (req.method !== "POST") return new Response("method", { status: 405 });
  const now = Date.now();
  const h = hits.get(ip);
  if (h && now - h.since < 60_000) {
    if (++h.n > LIMIT_PER_MIN) return new Response(null, { status: 429 });
  } else hits.set(ip, { since: now, n: 1 });
  if (hits.size > 5000) hits.clear();
  const len = Number(req.headers.get("content-length") ?? 0);
  if (len > MAX_BYTES) return new Response(null, { status: 413 });
  const text = await req.text();
  if (text.length > MAX_BYTES) return new Response(null, { status: 413 });
  let body: Record<string, unknown>;
  try {
    body = JSON.parse(text);
  } catch {
    return new Response(null, { status: 400 });
  }
  logError("client", clean(body.message, 500), {
    page: clean(body.page, 200),
    version: clean(body.version, 20),
    stack: clean(body.stack, 3000),
    component: clean(body.component, 2000),
    ua: clean(req.headers.get("user-agent"), 200),
  });
  return new Response(null, { status: 204 });
}
