# Common Ground — judge notes and Q&A

## The one-line pitch

Three advisors, one farm. You settle the collisions. Four separate origins coordinate through public manifests, a bloom-time policy veto, a human-gated irreversible action, and an ECDSA-signed receipt — no backend and no server-held keys.

## Rebuild note (2026-12-26)

The entry is now framed as Ledger Gate, a trust layer for autonomous agents taking irreversible actions, demonstrated on a production deploy: a 14:00 hotfix is blocked by a P-12 peak freeze, then collides with a 20:00 database migration, and a release manager chooses a safe sequence under a P4 gate. The receipt is signed and tamper-evident, and the attack lab shows an unauthorized deploy refused before send and a forged receipt failing verification. The local build and validators pass; the live deployment and official conformance re-run are still pending. The farm-specific Q&A below remains historically accurate for the previous build; use the Ledger Gate framing in the form and video.

## Why this is not a crowded / already-done project

- It is a specific operational decision, not a generic coffee-shop/pizza agent demo. The farm has a real consequence: spray timing and water timing can damage the crop.
- The differentiator is the governance, not the chat. Four separate origins with their own manifests/policies; a coordinator; a closed allowlist; P-07; P4; BYOK key custody; an inspectable/verifiable/tamper-evident receipt.
- The partner sites are real deployments with their own manifests/actions, not a mock inside the hub. The office hour confirmed that building your own partner sites is acceptable and does not score lower.
- The receipt tamper demo is a tangible security proof: inspect JSON, verify, change one field, verify fails.
- It is explicitly two-role: a labelled persona switch lets one judge see the Farm operator (approver) and Bees advisor/Irrigation lead (requester) sides, with the role note and `aria-pressed` updating; the decision logic does not change. The one-click “Play the flow” resets and runs the whole story in about fifteen seconds through five labelled beats — 1/5 Collision, 2/5 Sealed, 3/5 Receipt, 4/5 JSON, 5/5 Verified — with a progress line, then stamps the receipt Sealed → Verified → Tampered as the judge verifies or tampers.
- It works on a phone, with a 3D farm, a five-step tour, a blocked-call demo, and a live BYOK path; it is static/free-tier, so a judge can try it without an account or backend. The reusable pattern is documented at `/pattern.html`. The footer labels the farm data as fictional/synthetic; there is no booking, payment or settlement claim.
- The official conformance passes on the live hub and all three partners. The only INFOs are explained: P2 real-model skipped when no key is set; one front agent accepted by Stage 1 although §6 asks for two; read-only partners have no irreversible action (P4 INFO).

## What strong public entries do (no winners announced yet)

I checked the public entries/repos and the judge brief. No winners have been announced; these are patterns, not winners.

- A specific operational workflow with a visible conflict and a real consequence (invoice reconciliation, medical audit, EV charging, battery passports, food safety, hiring, travel, etc.), not a generic chat or a coffee shop.
- A trust artifact: a signed receipt/attestation, a key vault, or a reusable validator, so the claim can be checked in the browser.
- A reusable community component under Potential Impact: a conformance validator, key vault, toolkit, or multi-site federation.
- A clear two-role/persona flow, consent before peer calls, a closed peer policy, and no server-held keys.
- A two-minute video led by the entrant and the live site, with the conflict, arbitration and receipt inside the mandatory window.

Our edge: the farm bloom/wash-off collision plus P4 plus the signed receipt plus four origins is a distinct use case from finance/medical/charging/booking entries, and the reusable four-origin/validator pattern is the community hook.

If a judge says "this looks like a demo": point to the live key path, the partner manifests, the P4/P5 dialogs, the receipt tamper, and the conformance logs. The scripted no-key mode is a fallback, not the whole project; the live runtime and partner federation are real.

If a judge says "this is already done": the chat part is common; the cross-origin policy, human-gated irreversible actions, key custody, and signed audit trail are the hard part. The project is not a single agent with a chatbot; it is a coordinator plus three independent advisor sites, with consent before partner contact and a receipt that survives tampering.

## Likely questions and answers

**Is this a real agent or a chatbot?**
The runtime/network/page actions are real. The farm data is fictional. The no-key mode is scripted; with a visitor key, the live runtime runs the network in the browser. The official conformance passes on the live hub; P2 is INFO only because the check had no key.

**Why four origins?**
The hub and three advisors are separate sites with separate manifests/policies; there is no shared database. The hub composes the request; each advisor enforces its own rule; the visitor consents before the hub contacts a partner; the closed allowlist refuses anything else before send. This is the coordination boundary.

**What exactly is P-07?**
A bloom policy in bees.origin: spraying 06:00–18:00 while Bed B2 is in bloom is refused before a write. It is why the 06:00 neem spray is refused and why the spray must move outside the bloom window.

**What is P4?**
A human confirmation gate for irreversible actions. The four write actions are `propose_spray`, `choose_water`, `choose_spray_wed`, and `cancel_spray`; the manifest lists all four under `effects.irreversible`, matching `site-actions.js`. The browser names the action and waits for confirmation before any write. The partner pages are read-only, so they have no P4 action; the hub is where P4 applies.

**How does the receipt work?**
The page builds a payload with parties, decisions, outcome, timestamp, etc.; hashes it with SHA-256; and, when the browser allows it, signs the hash with ECDSA P-256/SHA-256. The receipt JSON includes the hash, algorithm, public key and signature. The visitor can inspect the JSON, verify it, change one field (`minutes`), and verify again; the signature fails. It is a local demo receipt, not a financial settlement or server ledger.

**Where does the API key go?**
Into the browser. The page sends the visitor's key straight to the model provider/router; it never passes through a server. There is no backend key path. Without a key, the scripted demo runs the network instructions. With a key, the live runtime runs the network.

**Why no backend / no MCP?**
The site is static; no server is needed. External MCP is not required by the challenge; local site actions are enough. The manifest declares no public MCP facade because it is a static bundle; the conformance passes without one. A public MCP facade would need an application host, which this demo does not have.

**What is the community contribution?**
The reusable four-origin pattern, the validator/conformance harness, and the partner-fetch/CSP fix that lets the hub read the three partner networks in the browser. The full repo is local/confidential for now; it can be shared on request or after the challenge. The farm kit/manifests/checks are what another static site could reuse.

**What is not real?**
Fictional farm data; no booking/payment/credit exchange; no server-side ledger; the receipt is a local demo; one front agent plus three partner networks (Stage 1 accepts one; §6 asks for two). The read-only partners have no P4 action. The live model path is not exercised by the scripted conformance (P2 INFO), but the page supports BYOK.

**What happens if a judge's key fails?**
Use a throwaway key or fall back to the scripted no-key mode. The scripted mode still demonstrates the network/decision/receipt. Do not debug with a real production key; the page's key goes to the router, but a bad key will produce a provider/router error.

**What are the partner sites?**
bees.origin (P-07 bloom policy), irrigation.origin (water slot/wash-off), pest.origin (pest pressure/06:00 neem request). Each is a separate deployment with its own manifest/network/action; the hub links to them and asks before contact.

**How do I try it?**
Open the hub, take the tour, switch the persona between Farm operator and Bees advisor, run S1 → S2 → S3 (manual or Play the flow), inspect/verify/tamper the receipt, show the blocked call, and optionally try live agent with a throwaway key. On mobile, the hero has a Take the tour button; the flow fits 390px.

**What are the deployment details?**
Cloudflare Pages free tier; production hub and three partner projects; manifest served with no-store; CSP allows the partner origins for fetches/frames; no paid plan; no secrets in public files (F1 PASS). Keep the site live from submission through at least January 18; longer if you win/are featured.

## Judge quick-check (60 seconds)

1. Open the hub; take the tour; see the 3D farm and the guided flow.
2. Move spray → choose water 06:00 Wednesday → view receipt → inspect JSON → verify (match) → change one field → verify (fails).
3. Show a blocked call → refusal before send.
4. Try live agent with a throwaway key → ask about P-07/06:00 → watch consent/P4 if a write/partner call appears.
5. On mobile, check the hero/tour and receipt fit at 390px.

If all five work, the judge has seen the real differentiators: cross-origin policy, human-gated irreversible action, closed allowlist, BYOK key custody, and a tamper-evident receipt.