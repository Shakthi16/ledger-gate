// Drop-in zero-dependency trust core & <ledger-gate> Web Component.
//   import { LedgerGateClient, wrapIrreversible, sealReceipt, verifyReceipt, closedAllowlist } from "https://ledger-gate.pages.dev/ledger-gate-client.js";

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

  static async signAction(action, policy = "P4-gate") {
    const kp = await crypto.subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, true, ["sign", "verify"]);
    const payload = { action, policy, approvedBy: "human", settledAt: new Date().toISOString() };
    const hash = await LedgerGateClient.sha256Hex(JSON.stringify(payload));
    const sig = await crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, kp.privateKey, new TextEncoder().encode(hash));
    const signature = btoa(String.fromCharCode(...new Uint8Array(sig)));
    const publicKey = await crypto.subtle.exportKey("jwk", kp.publicKey);
    return { ...payload, hash, algorithm: "ECDSA-P256-SHA256", publicKey, signature };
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

export function wrapIrreversible(fn, confirmUI = (msg) => window.confirm(msg)) {
  return async (...args) => {
    const ok = await confirmUI(`P4 human gate: confirm irreversible action (${fn.name || "action"})?`);
    if (!ok) return { ok: false, reason: "Declined at P4 human gate." };
    return fn(...args);
  };
}

export const sealReceipt = (payload, policy = "P4-gate") =>
  LedgerGateClient.signAction(typeof payload === "string" ? payload : JSON.stringify(payload), policy);

export const verifyReceipt = (receipt) => LedgerGateClient.verifyReceipt(receipt);

export function closedAllowlist(peers = []) {
  return {
    refuseBeforeSend(targetUrl) {
      return LedgerGateClient.checkPeer(targetUrl, peers);
    }
  };
}

export class LedgerGateElement extends HTMLElement {
  connectedCallback() {
    if (this.shadowRoot) return;
    const action = this.getAttribute("action") || "Irreversible write";
    const policy = this.getAttribute("policy") || "P4-gate";
    const root = this.attachShadow({ mode: "open" });
    root.innerHTML = `
      <style>
        .lg { font-family: ui-monospace, monospace; background:#0A0E14; color:#E6E9EF; border:1px solid #262C36; border-radius:4px; padding:12px; font-size:12px; }
        .lg-row { display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap; }
        button { background:#2563EB; color:#fff; border:0; border-radius:4px; padding:6px 12px; font:inherit; cursor:pointer; }
        .out { margin-top:8px; color:#56D364; word-break:break-all; }
      </style>
      <div class="lg">
        <div class="lg-row">
          <span><strong>[${policy}]</strong> ${action}</span>
          <button type="button">Approve &amp; Sign Receipt</button>
        </div>
        <div class="out" hidden></div>
      </div>`;
    const btn = root.querySelector("button");
    const out = root.querySelector(".out");
    btn.addEventListener("click", async () => {
      const receipt = await LedgerGateClient.signAction(action, policy);
      out.hidden = false;
      out.textContent = `SEALED ${receipt.algorithm} · SHA-256 ${receipt.hash.slice(0, 16)}…`;
      this.dispatchEvent(new CustomEvent("ledger-gate:sealed", { detail: receipt, bubbles: true }));
    });
  }
}

if (typeof customElements !== "undefined" && !customElements.get("ledger-gate")) {
  customElements.define("ledger-gate", LedgerGateElement);
}
