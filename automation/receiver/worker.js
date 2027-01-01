// Receives Figma Webhooks V2 and asks GitHub to run .github/workflows/figma-publish.yml.
// Standard Fetch handler: runs on Cloudflare Workers, and in plain Node 22 for the tests. No dependencies.
//
// Env: FIGMA_PASSCODE, FIGMA_FILE_KEY, GITHUB_REPO ("owner/name"), GITHUB_TOKEN. Nothing here logs them.
//
// No de-duplication: Figma may send one publish as several events (one per asset type), and telling them
// apart needs storage, which this receiver does not have. Every event is forwarded. The workflow is what
// makes repeats harmless: one run at a time, and no second pull request for the same result.

const MAX_BODY_BYTES = 1024 * 1024;

const reply = (status, body, headers = {}) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json", ...headers } });

// Returns null when the body is over the limit, whatever Content-Length says.
async function readBody(request) {
  if (!request.body) return "";
  const reader = request.body.getReader();
  const decoder = new TextDecoder();
  let size = 0;
  let text = "";
  for (;;) {
    const { done, value } = await reader.read();
    if (done) return text + decoder.decode();
    size += value.byteLength;
    if (size > MAX_BODY_BYTES) {
      await reader.cancel();
      return null;
    }
    text += decoder.decode(value, { stream: true });
  }
}

// Constant time: both sides are hashed to the same length, then every byte is compared.
async function samePasscode(given, expected) {
  if (typeof given !== "string" || typeof expected !== "string" || expected === "") return false;
  const hash = async (s) => new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)));
  const [a, b] = await Promise.all([hash(given), hash(expected)]);
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a[i] ^ b[i];
  return diff === 0;
}

const text = (value, max) => (typeof value === "string" ? value.slice(0, max) : "");
const count = (value) => (Array.isArray(value) ? value.length : 0);

// GitHub accepts at most 10 top-level keys in client_payload. Only what is listed here leaves the receiver.
function clientPayload(event) {
  const counts = {};
  for (const kind of ["components", "styles", "variables"]) {
    counts[kind] = {
      created: count(event[`created_${kind}`]),
      modified: count(event[`modified_${kind}`]),
      deleted: count(event[`deleted_${kind}`]),
    };
  }
  return {
    file_key: event.file_key,
    file_name: text(event.file_name, 200),
    timestamp: text(event.timestamp, 40),
    description: text(event.description, 1000),
    triggered_by: text(event.triggered_by?.handle, 100),
    counts,
    modified_names: (event.modified_variables ?? []).map(v => text(v.name, 180)),
    webhook_id: String(event.webhook_id ?? "").slice(0, 40),
  };
}

async function dispatch(event, env) {
  try {
    const res = await fetch(`https://api.github.com/repos/${env.GITHUB_REPO}/dispatches`, {
      method: "POST",
      headers: {
        authorization: `Bearer ${env.GITHUB_TOKEN}`,
        accept: "application/vnd.github+json",
        "content-type": "application/json",
        "user-agent": "figma-publish-receiver",
      },
      body: JSON.stringify({ event_type: "figma_library_publish", client_payload: clientPayload(event) }),
    });
    if (res.ok) return reply(202, { ok: true });
    console.error(`GitHub dispatch failed with status ${res.status}`);
    return reply(502, { ok: false, error: "GitHub refused the dispatch", githubStatus: res.status });
  } catch {
    // The error object is not logged: it can carry request details.
    console.error("GitHub dispatch failed: no response");
    return reply(502, { ok: false, error: "GitHub could not be reached" });
  }
}

export default {
  async fetch(request, env) {
    if (new URL(request.url).pathname !== "/figma") return reply(404, { ok: false, error: "not found" });
    if (request.method !== "POST") return reply(405, { ok: false, error: "method not allowed" }, { allow: "POST" });

    let event;
    try {
      const raw = await readBody(request);
      if (raw === null) return reply(400, { ok: false, error: "body too large" });
      event = JSON.parse(raw);
    } catch {
      return reply(400, { ok: false, error: "body is not valid JSON" });
    }
    if (!event || typeof event !== "object" || Array.isArray(event)) {
      return reply(400, { ok: false, error: "body is not a JSON object" });
    }

    if (!(await samePasscode(event.passcode, env.FIGMA_PASSCODE))) return reply(401, { ok: false, error: "unauthorized" });

    if (event.event_type === "PING") return reply(200, { ok: true, ping: true });
    if (event.event_type !== "LIBRARY_PUBLISH") return reply(200, { ok: true, ignored: "event type" });

    // A missing setting must not look like "another file": that would drop every publish without a trace.
    if (!env.FIGMA_FILE_KEY || !env.GITHUB_REPO || !env.GITHUB_TOKEN) {
      console.error("Receiver is not configured");
      return reply(500, { ok: false, error: "receiver is not configured" });
    }
    if (event.file_key !== env.FIGMA_FILE_KEY) return reply(200, { ok: true, ignored: "another file" });

    const changes = event.modified_variables;
    if (changes !== undefined && (!Array.isArray(changes) ||
        changes.some(v => typeof v?.name !== "string" || !v.name.trim() || v.name.length > 180))) {
      return reply(400, { ok: false, error: "invalid variable list" });
    }
    if (new TextEncoder().encode(JSON.stringify(clientPayload(event))).length > 64000) {
      return reply(413, { ok: false, error: "publication exceeds dispatch limit" });
    }
    return dispatch(event, env);
  },
};
