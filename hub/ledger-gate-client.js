// Drop-in zero-dependency client for Ledger Gate trust primitives.
// Import from any agentic website:
//   import { LedgerGateClient } from "https://ledger-gate.pages.dev/ledger-gate-client.js";

export class LedgerGateClient {
  static async sha256Hex(text) {
    const bytes = new TextEncoder().encode(text);
    const digest = await crypto.subtle.digest("SHA-256", bytes);
    return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("");
  }

  static checkPeer(targetUrl, allowedPeers = []) {
    try {
      const origin = new URL(targetUrl).origin;
      const ok = allowedPeers.map((u) => new URL(u).origin).includes(origin);
      return ok ? { ok: true, origin } : { ok: false, origin, reason: `${origin} is not in allowed_peers` };
    } catch {
      return { ok: false, reason: "Invalid target URL" };
    }
  }

  static async verifyReceipt(receipt) {
    if (!receipt || typeof receipt !== "object") {
      return { valid: false, reason: "Receipt must be a JSON object." };
    }
    const { hash, signature, publicKey, algorithm, ...payload } = receipt;
    if (!hash) return { valid: false, reason: "Missing SHA-256 hash." };
    const recomputed = await LedgerGateClient.sha256Hex(JSON.stringify(payload));
    if (recomputed !== hash) {
      return { valid: false, expectedHash: hash, actualHash: recomputed, reason: "SHA-256 payload hash mismatch." };
    }
    if (!signature || !publicKey) {
      return { valid: true, expectedHash: hash, actualHash: recomputed, mode: "hash-only" };
    }
    try {
      const key = await crypto.subtle.importKey(
        "jwk",
        publicKey,
        { name: "ECDSA", namedCurve: "P-256" },
        false,
        ["verify"]
      );
      const bin = Uint8Array.from(atob(signature), (c) => c.charCodeAt(0));
      const sigOk = await crypto.subtle.verify(
        { name: "ECDSA", hash: "SHA-256" },
        key,
        bin,
        new TextEncoder().encode(hash)
      );
      return sigOk
        ? { valid: true, expectedHash: hash, actualHash: recomputed, mode: algorithm || "ECDSA-P256-SHA256" }
        : { valid: false, expectedHash: hash, actualHash: recomputed, reason: "ECDSA P-256 signature verification failed." };
    } catch (err) {
      return { valid: false, expectedHash: hash, actualHash: recomputed, reason: `Crypto verify error: ${err.message}` };
    }
  }
}

