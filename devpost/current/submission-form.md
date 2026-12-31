# Ledger Gate — Devpost submission form kit

Use the fields below as a fill-in template. Devpost's form may have character limits; use the short version first, then the full description if there is room. Do not paste API keys, tokens, or private repo URLs unless you intentionally want them public. The live demo is the public artifact.

**Before submitting:** deploy the updated Ledger Gate build to the demo URL and re-run the validators/conformance on that exact URL. The current live URL may still serve the previous farm build until you redeploy. Also push the repository publicly and link it; the open-source requirement is not met by a local-only repo.

## Project name

`Ledger Gate`

## Tagline / one-liner

`Agents can't take an irreversible action without proof of your consent — and not even the operator can alter a sealed decision.`

Longer one-liner:

`Four independent origins coordinate a production deploy through a closed allowlist, a P4 human gate, and an ECDSA-signed, tamper-evident receipt — no backend, no shared database, no server-held keys.`

## Demo URL

`https://ledger-gate.pages.dev/`

Partner links (list them in the form/video if the form has a field):

- `https://ledger-gate-policy.pages.dev/deploy_policy` — policy.origin / P-12 deploy freeze
- `https://ledger-gate-maintenance.pages.dev/maintenance_window` — maintenance.origin / 20:00 migration window
- `https://ledger-gate-deploy.pages.dev/deploy_request` — deploy.origin / 14:00 hotfix request
- `https://ledger-gate.pages.dev/mcp` — Public Streamable HTTP MCP endpoint (`check_policy`, `verify_receipt`, `get_gate_spec`)
- `https://ledger-gate.pages.dev/verify.html` — Standalone client-side ECDSA P-256 + SHA-256 receipt verifier
- `https://ledger-gate.pages.dev/api/log` — Public append-only transparency log
- `https://cocvn157.github.io/nanda-seal/` — External team cross-check (NandaSeal Trust Studio)

Manifests are at each origin's `/agent-manifest.json`; the hub's manifest is `https://ledger-gate.pages.dev/agent-manifest.json`.

## GitHub / repository

`https://github.com/Shakthi16/ledger-gate`

## Video link

`<paste your uploaded video URL>`

The video must show the real working site, under two minutes. Use `video-script.md` for the shot list. The entrant must explain the project in the video; use the entrant's own voice, and eyes-on-camera at the hook/close is safest. Do not use AI-generated narration or footage. If you record the scripted no-key mode, say so in the narration; the live BYOK path is in `demo-script.md`. Lead with the attack lab and the forged-receipt failure, not the 3D scene or a tour.

## Description — short version (about 120 words)

Ledger Gate is a zero-backend consent, policy, and non-repudiable audit layer for compliance and change-management teams whose AI agents touch production. Built across four independent Cloudflare Pages origins with a public Streamable HTTP `/mcp` endpoint (`check_policy`, `verify_receipt`, `get_gate_spec`), an append-only hash-chained transparency log (`/api/log`), a zero-dependency `<ledger-gate>` Web Component, standalone `/verify.html` notarization, and live cross-team verification against NandaSeal Trust Studio (`cocvn157.github.io`). An Attack Lab tests closed `allowed_peers`, prompt-injection rejection, policy conflicts (`P-12`, `P-04`, `P-19`), receipt replay, and SHA-256 + ECDSA P-256 forge diffs across three scenarios (Deploy, Treasury Wire, Access Revoke) with `?demo` zero-key mode and BYOK support.

## Description — full version

Paste `description.md` (the full description) into the form. It covers the trust-layer framing, the four origins, P-12/P4, the receipt, the attack lab, key custody, deployment, what each partner does, honest scope, and the community contribution.

If the form is short, use this condensed version:

> Ledger Gate is a static, browser-runnable agent network for a production release. A coordinator and three advisors — deploy.origin, policy.origin and maintenance.origin — are separate origins with their own manifests and policies. deploy.origin requests a 14:00 hotfix during peak; policy.origin's P-12 freeze blocks deploys 12:00–18:00; maintenance.origin reserves a 40-minute migration at 20:00, so a deploy then collides. The visitor chooses a safe sequence, and an explicit P4 gate covers the irreversible write. A SHA-256/ECDSA P-256 receipt can be inspected, verified, and forged to show the signature fails; the attack lab demonstrates both the closed-allowlist refusal and the tamper failure. There is no backend, no shared database, and no server-held key; visitor keys go straight from the browser to the model router. The no-key mode is scripted; the live mode uses the visitor's own OpenAI-compatible key. The official conformance check passes on the live hub and all three partner sites; P2 is INFO when no key is set. Demo data is fictional, there is no booking/payment/settlement, and the receipt is a local demo, not a financial ledger.

## Keywords

`agentic web`, `agent manifest`, `agent network`, `multi-agent`, `tool calls`, `human-gated writes`, `P4 consent gate`, `cryptographic receipt`, `tamper-evident audit trail`, `cross-origin agent policy enforcement`, `closed allowed_peers`, `injection resistance`, `non-repudiable agent action log`, `BYOK`, `zero server-held keys`, `browser runtime`, `static site`, `human-in-the-loop`, `persona switch`, `release coordination`, `infrastructure automation`, `synthetic data`

## What each partner does

- **policy.origin** — enforces P-12: no production deploys 12:00–18:00 during peak. It refuses the 14:00 hotfix before any write.
- **maintenance.origin** — owns the 20:00 maintenance window. It reserves a 40-minute database migration; a deploy then would collide, creating the choice the visitor must settle.
- **deploy.origin** — brings the production hotfix request and the 14:00 peak timing that starts the flow.

Each partner is a separate Cloudflare Pages deployment with its own manifest/network/action. The hub lists them in `allowed_peers` and `links.json`; the runtime asks the visitor before contacting a partner, and a closed allowlist refuses out-of-network calls before send.

## Judging criteria mapping

### Quality of the Idea
`Agents can't take an irreversible action without proof of your consent — and not even the operator can alter a sealed decision.` Most agentic demos stop at polite chat prompts. Ledger Gate turns consent into a verifiable trust substrate for compliance and change-management teams: three distinct scenarios (Production Deploy `P-12`, Treasury Wire `$48k` `P-04`, and single-step Access Revoke `P-19`) run on one engine, proving the pattern generalizes across action shapes.

### Technological Implementation
- **Four independent origins + closed `allowed_peers`**: `ledger-gate.pages.dev` coordinates `deploy_policy`, `maintenance_window`, and `deploy_request` with zero backend, zero shared DB, and BYOK key custody (keys go straight to the model router; judges on Otari can inspect agent traces and cost).
- **Public Streamable HTTP `/mcp`**: Exposes `check_policy`, `verify_receipt`, `get_gate_state`, `get_receipt`, and `get_gate_spec` (`agent_mcp.available: true`).
- **Non-repudiable cryptography + public transparency log**: Client-side WebCrypto `SHA-256` + `ECDSA P-256` receipts auto-anchor to `/api/log` (append-only hash chain) and verify against both signature and log anchor.
- **Injection & replay resistance**: Free-form Attack Lab evaluates `REPLAY-GUARD`, `allowed_peers` pre-fetch blocks, `P-12`/`P-04` policy bounds, and code-level rejection of prompt-injected model outputs.

### Design
High-contrast `#0A0E14` security-console register with `Inter` + `JetBrains Mono` for all hashes, timestamps, and origin IDs, strict severity coding (`#F85149` blocked/forged, `#D29922` collision, `#3FB950` verified), timestamp-grouped Trace log, real role-based button gating (`View as` approver vs. requester), Expected-vs-Actual SHA-256 forge diffs, and zero-key `?demo` mode.

### Potential Impact
- **Open-source reusable trust core**: Zero-dependency `ledger-gate-client.js` (`wrapIrreversible`, `sealReceipt`, `verifyReceipt`, `closedAllowlist`, and 1-line `<ledger-gate>` Web Component) + standalone `/verify.html` notarization page + `/pattern.html` guide (`https://github.com/Shakthi16/ledger-gate`, Apache-2.0).
- **Cross-team ecosystem interop**: Calls independent team **NandaSeal Trust Studio** (`cocvn157.github.io/nanda-seal`) after human consent to cross-verify receipts, plus live Open-Meteo data and optional webhook dispatch.

## Mozilla Otari (if used)

- Otari account email: [paste the email on your Otari account]
- Problem/suggestion: [one or two sentences: what you encountered using Otari and how it could improve]

The manifest names Otari as the default/BYOK router. The settings panel can also point at any OpenAI-compatible base URL (OpenAI, Anthropic, Google, Groq, OpenRouter, or a local endpoint); the visitor key goes only to that router. If you did not use Otari, delete this section and name the router you did use.

## Honest scope / limitations

- Demo data is fictional/synthetic; the footer says so. The no-key mode is scripted.
- The attack-lab probes are simulated page-level attempts, not a live adversarial model. They show the allowlist refusal and the receipt verification failing; they do not prove a real attacker was stopped.
- No booking, payment, credit exchange, or server-side ledger; the receipt is a local demo, not a financial settlement.
- The persona switch is presentation/role context only; it does not bypass P4 or change the underlying decision. "Play the flow" is a five-beat scripted demo replay (about 15 seconds) with a progress readout; it auto-selects the migration path, and the manual choice remains the human-gated path.
- No public MCP facade; it is a static bundle. External MCP is not required by the challenge, and the conformance passes without one.
- One front agent plus three partner networks. Stage 1 accepts one agent; the spec's §6 asks for a two-agent network. The hub is the coordinator; the advisors are separate partner networks.
- The read-only partner pages have no irreversible action, so P4 is INFO for them; the hub has writes and P4 PASS.
- P2 is INFO when the conformance check has no key; with a visitor key, the live runtime runs the network. You did not set a key in the official check.
- The live deployment must be updated to this build before submission; the demo URL must serve the new copy and manifest.

## Pre-submit checklist

- [ ] Updated build deployed; demo URL loads and serves `/agent-manifest.json` with HTTP 200 and CORS.
- [ ] Live manifest lists all six actions and all four irreversible actions; `Cache-Control: no-store`.
- [ ] Conformance PASS on the live hub; partner PASS on all three; re-run after the final deploy.
- [ ] Receipt verify succeeds; forged/altered receipt verify fails.
- [ ] Attack lab: unauthorized deploy refused before send; forge detected and verified as tampered.
- [ ] Blocked call refuses before send.
- [ ] Persona switch updates the note/aria-pressed for Release manager, On-call engineer and SRE lead; it does not bypass P4.
- [ ] Play the flow runs five beats with a progress readout, ends on a verified receipt, and shows the Sealed/Verified/Tampered stamp; manual choices still work.
- [ ] Footer labels demo data as fictional/synthetic; no real booking/payment/settlement claim.
- [ ] Mobile 390px/320px no horizontal overflow; receipt JSON fits; drawer works.
- [ ] Video is the real updated site, under 2:00, with captions/subtitles if needed; hook is the attack, not the 3D scene.
- [ ] Form links/demo/video/repo entered; no secrets/tokens in the form or repo.
- [ ] Public repo pushed and linked; open-source requirement met.
- [ ] Rotate/revoke any previously exposed Cloudflare token; confirm no token is in the repo/logs.
- [ ] Confirm or replace the Motusera Trial font license before submission (personal-use only); swap a licensed/free equivalent if needed.
- [ ] Site will stay live from submission through at least January 18 (and longer if you win/are featured).
- [ ] Submit before the January 11 deadline; keep fixing bugs/security afterward.
