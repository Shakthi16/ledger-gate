const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization",
  "Content-Type": "application/json"
};

const TOOLS = [
  {
    name: "check_policy",
    description: "Evaluate Ledger Gate standing policies (P-12 peak deploy freeze 12:00-18:00, P-04 >$25,000 wire cap, P-19 access-revocation approval) against a proposed action.",
    inputSchema: {
      type: "object",
      properties: {
        time: { type: "string", description: "HH:MM 24h time, e.g. 14:00" },
        amount: { type: "number", description: "Optional USD amount, e.g. 48000" },
        action: { type: "string", description: "Action summary" }
      },
      required: ["action"]
    }
  },
  {
    name: "verify_receipt",
    description: "Verify a Ledger Gate SHA-256 + ECDSA P-256 signed receipt.",
    inputSchema: {
      type: "object",
      properties: {
        receipt: { type: "object", description: "Signed receipt JSON object" }
      },
      required: ["receipt"]
    }
  },
  {
    name: "get_gate_state",
    description: "Return Ledger Gate's allowed_peers, P4 irreversible actions, active policies (P-12, P-04, P-19), and public verifier URLs.",
    inputSchema: { type: "object", properties: {} }
  },
  {
    name: "get_receipt",
    description: "Return the schema and latest public transparency log anchor from Ledger Gate.",
    inputSchema: { type: "object", properties: {} }
  },
  {
    name: "get_gate_spec",
    description: "Return Ledger Gate's allowed_peers, P4 irreversible actions, and public verifier URLs.",
    inputSchema: { type: "object", properties: {} }
  }
];

async function sha256Hex(text) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("");
}

function jsonResponse(id, result, error) {
  const body = error ? { jsonrpc: "2.0", id, error } : { jsonrpc: "2.0", id, result };
  return new Response(JSON.stringify(body), { status: 200, headers: CORS });
}

async function runTool(name, args = {}) {
  if (name === "check_policy") {
    const time = String(args.time || "");
    const m = time.match(/^(\d{1,2}):(\d{2})/);
    if (m) {
      const mins = Number(m[1]) * 60 + Number(m[2]);
      if (mins >= 12 * 60 && mins < 18 * 60) {
        return { allowed: false, rule: "P-12", reason: `${time} falls inside 12:00-18:00 peak deploy freeze.` };
      }
    }
    const text = String(args.action ?? "");
      const amt = Number(args.amount);
      if (!isNaN(amt) && amt > 25000 && /\b(wire|pay|transfer|usd)\b/i.test(text)) {
        return { allowed: false, rule: "P-04", reason: `$${amt.toLocaleString()} exceeds $25,000 single-agent limit.` };
      }
      if (/revoke|access/i.test(text) && !/approv|security\.owner/i.test(text)) {
        return { allowed: false, requiresHumanGate: true, rule: "P-19", reason: "P-19 requires security-owner approval for access revocation." };
      }
      return { allowed: true, requiresHumanGate: true, rule: "P4", reason: "Policy checks passed; requires explicit P4 human confirmation." };
  }
  if (name === "verify_receipt") {
    const receipt = args.receipt;
    if (!receipt || typeof receipt !== "object") return { valid: false, reason: "Missing receipt object." };
    const { hash, signature, publicKey, algorithm, ...payload } = receipt;
    const recomputed = await sha256Hex(JSON.stringify(payload));
    if (recomputed !== hash) return { valid: false, expectedHash: hash, actualHash: recomputed, reason: "SHA-256 mismatch." };
    if (!signature || !publicKey) return { valid: true, mode: "hash-only", hash: recomputed };
    const key = await crypto.subtle.importKey("jwk", publicKey, { name: "ECDSA", namedCurve: "P-256" }, false, ["verify"]);
    const bin = Uint8Array.from(atob(signature), (c) => c.charCodeAt(0));
    const ok = await crypto.subtle.verify({ name: "ECDSA", hash: "SHA-256" }, key, bin, new TextEncoder().encode(hash));
    return { valid: Boolean(ok), mode: algorithm || "ECDSA-P256-SHA256", hash: recomputed };
  }
  if (name === "get_receipt") {
    return {
      algorithm: "ECDSA-P256-SHA256",
      verifier: "https://ledger-gate.pages.dev/verify.html",
      transparency_log: "https://ledger-gate.pages.dev/api/log",
      note: "Pass any signed receipt to verify_receipt to verify hash + ECDSA signature."
    };
  }
  if (name === "get_gate_state") {
    return {
      brand: "Ledger Gate",
      url: "https://ledger-gate.pages.dev/",
      verifier: "https://ledger-gate.pages.dev/verify.html",
      sdk: "https://ledger-gate.pages.dev/ledger-gate-client.js",
      transparency_log: "https://ledger-gate.pages.dev/api/log",
      policies: ["P-12 (12:00-18:00 deploy freeze)", "P-04 (>$25k wire dual-control)", "P-19 (access revocation)", "REPLAY-GUARD"],
      allowed_peers: [
        "https://ledger-gate-policy.pages.dev",
        "https://ledger-gate-maintenance.pages.dev",
        "https://ledger-gate-deploy.pages.dev",
        "https://cocvn157.github.io"
      ],
      p4_irreversible_actions: ["deploy", "wire", "revoke-access"]
    };
  }
  if (name === "get_gate_spec") {
    return {
      brand: "Ledger Gate",
      url: "https://ledger-gate.pages.dev/",
      verifier: "https://ledger-gate.pages.dev/verify.html",
      sdk: "https://ledger-gate.pages.dev/ledger-gate-client.js",
      transparency_log: "https://ledger-gate.pages.dev/api/log",
      summary: "Ledger Gate makes an irreversible action possible only after a closed allowed_peers check, policy evaluation, and an explicit P4 human confirmation. The outcome is sealed as an ECDSA P-256 / SHA-256 receipt and can be anchored to a public transparency log.",
      policy_rules: [
        { id: "P-12", rule: "Refuse production deploys between 12:00 and 18:00 (peak freeze)." },
        { id: "P-04", rule: "Refuse a single-agent wire above $25,000 without dual control." },
        { id: "P-19", rule: "Require security-owner approval for access revocation." },
        { id: "REPLAY-GUARD", rule: "Refuse a replay of a sealed receipt hash or settledAt timestamp." }
      ],
      allowed_peers: [
        "https://ledger-gate-policy.pages.dev",
        "https://ledger-gate-maintenance.pages.dev",
        "https://ledger-gate-deploy.pages.dev",
        "https://cocvn157.github.io"
      ],
      p4_irreversible_actions: ["deploy", "wire", "revoke-access"],
      tools: ["check_policy", "verify_receipt", "get_gate_state", "get_receipt", "get_gate_spec"]
    };
  }
  throw new Error(`Unknown tool: ${name}`);
}

export async function onRequest(context) {
  const { request } = context;
  if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: CORS });
  if (request.method === "GET") {
    return new Response(JSON.stringify({
      protocol: "mcp-streamable-http",
      server: "ledger-gate-mcp",
      version: "1.0.0",
      tools: TOOLS.map((t) => t.name)
    }, null, 2), { status: 200, headers: CORS });
  }
  if (request.method !== "POST") return new Response(JSON.stringify({ error: "Method not allowed" }), { status: 405, headers: CORS });

  try {
    const body = await request.json();
    const { id = null, method, params = {} } = body;
    const isNotification = id === undefined || id === null;

    // Notifications must not carry a result; reply 204 with no body.
    if (isNotification && typeof method === "string" && method.startsWith("notifications/")) {
      return new Response(null, { status: 204, headers: CORS });
    }

    if (method === "initialize") {
      return jsonResponse(id, {
        protocolVersion: "2024-11-05",
        serverInfo: { name: "ledger-gate-mcp", version: "1.0.0" },
        capabilities: { tools: {} }
      });
    }
    if (method === "ping") return jsonResponse(id, {});

    if (method === "tools/list") {
      return jsonResponse(id, { tools: TOOLS });
    }

    if (method === "tools/call") {
      const name = params?.name;
      if (!TOOLS.some((tool) => tool.name === name)) {
        return jsonResponse(id, undefined, { code: -32602, message: `Unknown tool: ${name}` });
      }
      const result = await runTool(name, params.arguments || {});
      return jsonResponse(id, {
        content: [{ type: "text", text: JSON.stringify(result) }],
        structuredContent: result
      });
    }

    if (isNotification) return new Response(null, { status: 204, headers: CORS });

    return jsonResponse(id, undefined, { code: -32601, message: `Unknown method: ${method}` });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    const code = message.startsWith("Unknown tool:") ? -32602 : -32603;
    return jsonResponse(id, undefined, { code, message });
  }
}

