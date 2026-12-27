const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
  "Content-Type": "application/json",
  "Cache-Control": "no-store"
};

const memLog = [];

async function sha256Hex(text) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("");
}

export async function onRequest(context) {
  const { request, env } = context;
  if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: CORS });

  const kv = env?.LEDGER_LOG || null;
  const readEntries = async () => {
    if (kv) {
      const raw = await kv.get("entries");
      return raw ? JSON.parse(raw) : [];
    }
    return memLog;
  };

  if (request.method === "GET") {
    const entries = await readEntries();
    return new Response(JSON.stringify({ count: entries.length, storage: kv ? "cloudflare-kv" : "edge-isolate", entries }, null, 2), { status: 200, headers: CORS });
  }

  if (request.method === "POST") {
    try {
      const body = await request.json();
      if (!body?.receiptHash) {
        return new Response(JSON.stringify({ error: "receiptHash is required" }), { status: 400, headers: CORS });
      }
      const entries = await readEntries();
      const prevHash = entries.length ? entries[entries.length - 1].entryHash : "0".repeat(64);
      const index = entries.length + 1;
      const anchoredAt = new Date().toISOString();
      const entryHash = await sha256Hex(JSON.stringify({ index, prevHash, receiptHash: body.receiptHash, outcome: body.outcome || "", anchoredAt }));
      const entry = { index, prevHash, receiptHash: body.receiptHash, outcome: body.outcome || "", anchoredAt, entryHash };
      entries.push(entry);
      if (kv) await kv.put("entries", JSON.stringify(entries.slice(-100)));
      return new Response(JSON.stringify({ ok: true, entry, total: entries.length }), { status: 201, headers: CORS });
    } catch (err) {
      return new Response(JSON.stringify({ error: err.message }), { status: 400, headers: CORS });
    }
  }

  return new Response(JSON.stringify({ error: "Method not allowed" }), { status: 405, headers: CORS });
}

