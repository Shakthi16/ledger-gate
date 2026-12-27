# Ledger Gate

**Agents can't take an irreversible action without proof of your consent — and not even the site operator can alter a sealed decision.**

Built for **compliance and change-management teams** whose AI agents touch production. Four independent origins (`ledger-gate.pages.dev`, `ledger-gate-policy.pages.dev`, `ledger-gate-maintenance.pages.dev`, `ledger-gate-deploy.pages.dev`) coordinate high-stakes actions through a closed `allowed_peers` allowlist, real-time policy checks (`P-12`, `P-04`, `REPLAY-GUARD`), P4 human-gated writes, WebCrypto ECDSA P-256 + SHA-256 receipts, and an append-only public transparency log (`/api/log`).

- **Live Hub**: https://ledger-gate.pages.dev/
- **Zero-Key Auto Demo**: https://ledger-gate.pages.dev/?demo
- **Standalone Verifier**: https://ledger-gate.pages.dev/verify.html
- **Public MCP Endpoint**: https://ledger-gate.pages.dev/mcp (`check_policy`, `verify_receipt`, `get_gate_spec`)
- **Public Transparency Log**: https://ledger-gate.pages.dev/api/log
- **Reusable Client & Web Component**: https://ledger-gate.pages.dev/ledger-gate-client.js

## Install / Embed (Zero Dependencies)

### 1. Drop-in `<ledger-gate>` Web Component
```html
<script type="module" src="https://ledger-gate.pages.dev/ledger-gate-client.js"></script>
<ledger-gate action="Deploy hotfix to prod" policy="P-12"></ledger-gate>
```

### 2. Gate any irreversible function + seal/verify receipts in JS
```js
import { wrapIrreversible, sealReceipt, verifyReceipt } from "https://ledger-gate.pages.dev/ledger-gate-client.js";

const guardedDeploy = wrapIrreversible(async () => ({ deployed: true }));
const receipt = await sealReceipt({ action: "deploy", window: "Tue 20:00" }, "P-12");
const check = await verifyReceipt(receipt); // { valid: true, mode: "ECDSA-P256-SHA256", ... }
```

### 3. Enforce a closed `allowed_peers` boundary before fetch
```js
import { closedAllowlist } from "https://ledger-gate.pages.dev/ledger-gate-client.js";

const gate = closedAllowlist(["https://ledger-gate-policy.pages.dev"]);
const verdict = gate.refuseBeforeSend("https://rogue.example/release");
// { ok: false, origin: "https://rogue.example", reason: "https://rogue.example is not in allowed_peers" }
```

## Verify Locally

```bash
node scripts/build-all.mjs --check-only
node validate_all.mjs
```

License: Apache-2.0
