# Common Ground — verification and submission status

Date: 2026-12-20 (India Standard Time)
Status: submission kit prepared; live site deployed and conformance-passing. The Devpost form/video still need your upload/submission; nothing has been submitted without your account/approval.

## Rebuild status (2026-12-26)

The hub and partners have been re-skinned to Ledger Gate / production deploy: P-12 freeze, 14:00 hotfix, 20:00 migration collision, new personas, and a first-class attack lab (unauthorized deploy refused before send; forged receipt fails verification). The HOCONs/manifests were rebuilt; `node validate_all.mjs` returns PASS (4 sites x 4 validators, 0 errors). Local Playwright checks pass the attack lab (simulated unauthorized deploy refused before send; forged receipt fails verification), the full S1→S2→S3 flow for all three branches (migrate, deploy-later, cancel), receipt verify, tamper, forge and the next-freeze refusal at 1440px and 390/320px, with no horizontal overflow.

The live deployment has NOT been updated and the official conformance check has NOT been re-run against this new build. Re-deploy, re-run conformance on the exact URL, then replace the logs below with the new results.

## Live URLs

- Hub: https://common-ground-hub.pages.dev/
- Hub preview from the final deploy: https://f752b442.common-ground-hub.pages.dev/
- bees: https://common-ground-bees.pages.dev/bees_p07
- irrigation: https://common-ground-irrigation.pages.dev/irrigation_water
- pest: https://common-ground-pest.pages.dev/pest_pressure

Latest partner deployments: bees `cb8ad27c`, irrigation `34d050e9`, pest `04559feb`. Hub latest: `f752b442` (includes the P4 page text, the labelled persona switch, the five-beat one-click Play the flow with a progress line, the receipt seal/verified/tampered stamp, the synthetic-data footer, the Motusera/Inter/JetBrains Mono font swap, and the public `/pattern.html` pattern page).

## Manifest / deployment fixes

- `phase2/hub/agent-manifest.json` now lists all four write actions under `actions.effects.irreversible`:
  `propose_spray`, `choose_water`, `choose_spray_wed`, `cancel_spray`, matching `site-actions.js`.
- Added `Cache-Control: no-store` to `/agent-manifest.json`, `/*.network.json`, `/links.json`, `/agent-mcp.json`, `/.well-known/*`, and `/bridge/*` so a checker/judge cannot read a stale manifest/action list.
- Hub CSP allows the three partner origins in `connect-src` and `frame-src`; this was the real blocker for the hub's partner fetch. Direct fetches to all three `*.network.json` files now return 200 from the live hub origin.
- Fonts: self-hosted Motusera Trial OTF (`fonts/motusera.otf`) for display, Inter (`fonts/inter-var.woff2`) for body, and JetBrains Mono (`fonts/jetbrains-mono-400.woff2`) for code/data. No Archivo/Fraunces references. The Motusera Trial is licensed for personal use only, not commercial or promotional use; for a public hackathon entry, replace it with a licensed Motusera or a free equivalent before submission, or confirm you hold the Product Type license. Live check on `f752b442`: `document.fonts.check` is true for Motusera and Inter; the h1 resolves to `Motusera, Inter, system-ui, sans-serif` at weight 550, the body resolves to Inter, and 1440px/390px/320px have no horizontal overflow.

## Build / validators

From `/d/hackathon/common-hours/phase2`:

- `node scripts/build-all.mjs` — exit 0, all sites built.
- `node validate_all.mjs` — `RESULT: PASS (4 sites x 4 validators, 0 errors)`.
- `node --check` on `site.js`, `agent.js`, `tour.js`, `page-api.js`, `site-actions.js`, `scene/src/main.v228.js`, `scene/src/director.js` — OK.

## Conformance results

Official script: `/d/d/hackathon/agentic-web/.tmp/conformance/conformance/check_site.mjs`.

### Hub — PASS

Full log: `verification/conformance-hub.txt`.

- S1/S2 PASS; M1–M5 PASS; L1 PASS; N1–N12 PASS (N5 INFO: one agent, Stage 1 accepts one; §6 asks for two); F1 PASS; R1 PASS.
- P1 PASS; P2 INFO (no key set; real-model request skipped); P3 PASS; **P4 PASS**; **P5 PASS**; P6 PASS.
- Result: PASS. The files and page meet Stage 1. The check skipped the real model request because no key was set.

### bees — PASS

Full log: `verification/conformance-bees.txt`.

- All file/network checks PASS; P1/P3/P5/P6 PASS; P2 INFO (no key); P4 INFO (the partner action is read-only, so there is no irreversible action to gate).
- Result: PASS.

### irrigation — PASS

Full log: `verification/conformance-irrigation.txt`.

- Same result: all applicable checks PASS; P2 INFO; P4 INFO (read-only).
- Result: PASS.

### pest — PASS

Full log: `verification/conformance-pest.txt`.

- Same result: all applicable checks PASS; P2 INFO; P4 INFO (read-only).
- Result: PASS.

The partner logs show the check sent the page request to `api.otari.ai` and skipped it because `CONFORMANCE_OTARI_API_KEY` is not set; no key value is in the logs. The hub log likewise contains only the environment-variable name, not a key.

## Live checks

- Live hub manifest returns all four irreversible actions and `Cache-Control: no-store`.
- The live P4 guardrail now names all four write actions (move spray, choose water, choose spray Wednesday, cancel), matching the manifest and `site-actions.js`.
- The final hub conformance rerun after that deploy still returns `Result: PASS` with P4/P5 PASS and P2 INFO.
- Hub pattern deploy `f752b442`: a fresh conformance rerun also returns `Result: PASS` with P4/P5 PASS and P2 INFO; `verification/conformance-hub.txt` is the current log.
- Live persona switch tested: Farm operator (approver), Bees advisor (requester), Irrigation lead (requester); the note and `aria-pressed` state update, and the flow is unchanged.
- Live one-click “Play the flow” tested at 1440x900 and 390x844: it resets, runs S1→S2→S3, opens the receipt, inspects the JSON, verifies (ECDSA P-256/SHA-256), and restores the button to “Replay the flow”. The five-beat readout runs about 15 seconds: 1/5 Collision, 2/5 Sealed, 3/5 Receipt, 4/5 JSON, 5/5 Verified.
- Font swap tested on live `f752b442`: 1440x900 (`docSW 1425`, ask bottom 898, h1 Motusera/550), 390x844 and 320x720 (`docSW` equals the viewport, no overflow), and the one-click replay still advances 1/5→5/5 and restores the button.
- The receipt stamp shows Sealed after a new seal, Verified after a successful verify, and Tampered after changing a field or a failed verify; resetting clears the receipt and restores the sealed state for the next run.
- Desktop 1440x900: ask box sits at y≈820–898 (visible on a 900px screen); mobile 390x844: ask at y≈513–643; no horizontal overflow.
- Footer labels the project “fictional demo data”; the page has no demo-note banner (the footer covers the synthetic-data label).
- Live hub CSP includes the three partner origins in `connect-src` and `frame-src`; direct CORS fetches to `https://common-ground-bees.pages.dev/bees_p07.network.json`, `.../irrigation_water.network.json`, and `.../pest_pressure.network.json` return 200.
- Desktop 1440x900: no horizontal overflow (`docSW 1425`), hero, decision card, receipt, JSON, and verified status render; drawer closed by default.
- Mobile 390x844: no horizontal overflow (`docSW 390`), hero/tour/drawer/blocked states render; receipt JSON fits; tour step 3 log panel fits.
- Receipt flow: S1 → S2 → S3; receipt visible; inspect JSON; verify returns a valid ECDSA P-256/SHA-256 result; change one field and verify fails with the tampered status.
- Blocked call: refusal before send / no card / no request.
- Live agent CTA opens the runtime drawer and reveals the key field; `#live-agent` no longer closes the drawer.

## Screenshots

All in `screenshots/`; dimensions verified:
- `desktop-hero.png` — 1440x900, clean hero, drawer closed.
- `desktop-persona.png` — 1440x900, decision card with Bees advisor selected and the Play the flow control.
- `desktop-replay.png` — 1440x900, decision card during the slower replay with the 1/5 Collision label and progress line.
- `desktop-receipt.png` — 1440x900, sealed decision + verified receipt card with the receipt stamp.
- `desktop-receipt-json.png` — 1440x900, signed JSON inspected.
- `mobile-hero.png` — 390x844, clean hero with tour button, drawer closed.
- `mobile-tour-1.png` — 390x844, tour step 1.
- `mobile-tour-3.png` — 390x844, tour step 3 / agent log.
- `mobile-live-drawer.png` — 390x844, live runtime drawer with key field.
- `mobile-blocked.png` — 390x844, blocked-call/allowlist state.
- `desktop-pattern.png` — 1440x900, the public `/pattern.html` reference page.
- `mobile-pattern.png` — 390x844, the same page on a phone.

Desktop hero, persona, replay, receipt, and receipt-JSON screenshots were recaptured on 2026-12-20 with Motusera/Inter; mobile hero, tour 1/3, live drawer, blocked state, and both pattern-page captures were recaptured too.

`architecture.svg` / `architecture.html` / `architecture.png` — 1600x1000 diagram: hub + three advisors, P-07 veto, 20:00 collision, P4 human gate, sealed receipt, closed allowlist/BYOK notes.

## Known limitations / honest status

- P2 is INFO, not PASS: the conformance had no key, so it skipped the real model request. With a visitor key, the live runtime runs the network; I did not set a key in the official check.
- N5 is INFO: the hub network has one front agent; Stage 1 accepts one; §6 asks for a two-agent network. The three advisors are separate partner networks.
- P4 is INFO on the three partners because their actions are read-only; the hub has writes and P4 PASS.
- The Motusera Trial font is licensed for personal use only, not commercial or promotional use. The live site and kit currently serve it; if you do not hold a Product Type license, replace it with a licensed Motusera or a free equivalent before submission.
- The farm data is fictional; the no-key mode is scripted; no booking/payment/credit exchange/server ledger; the receipt is a local demo, not a financial settlement.
- No public MCP facade; static bundle; external MCP is not required by the challenge, and the conformance passes without one.
- The Devpost form and video are not submitted/uploaded yet. The video must be a real screen recording of the live site, under 2:00; `video-script.md` is the shot list. The form copy is in `submission-form.md`.
- Keep the site live from submission through at least January 18; longer if you win/are featured. Submit before the January 11 deadline.

## Pre-submit checklist

- [ ] Re-run conformance on the exact submitted URL after any final deploy; confirm `Result: PASS`.
- [ ] Confirm the manifest URL returns all four irreversible actions and no-store.
- [ ] Confirm the video shows the real site and includes the receipt/verify/tamper + blocked call.
- [ ] Fill the Devpost form with the short/full description, links, keywords, partner explanations, and community contribution.
- [ ] Do not paste API keys/tokens; rotate/revoke any previously exposed Cloudflare token; confirm no token in the repo/logs.
- [ ] Confirm or replace the Motusera Trial font license before submission (personal-use only); swap a licensed/free equivalent if needed.
- [ ] Submit before January 11; keep the site live through at least January 18.
- [ ] If you want a second in-network agent for §6, decide and I will implement/test it. (Fonts are Motusera/Inter/JetBrains Mono; replace or license the Motusera Trial first.)