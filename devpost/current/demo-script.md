# Ledger Gate — judge demo script

Use the live URL: https://ledger-gate.pages.dev/
Recommended window: 1440x900 desktop, then a quick 390x844 mobile check. The page is responsive; do not start with the drawer open. If the page auto-opens the drawer in your browser, close it with the drawer's close control and start from the hero.

**Before the demo:** make sure the live deployment is the updated Ledger Gate build, not the previous farm build. If the page still says "farm", "Bed B2" or "neem", you are recording the old deploy; redeploy first.

## 0. Reset and orient (30 seconds)

1. Open the demo. If the agent drawer is already open, close it; you want the clean hero.
2. Point out: the headline ("Agents can't take an irreversible action without proof of your consent"), the subline, the proof row (`agent-manifest.json`, `common_ground.network.json`, `links.json`, the three partner manifests), and the buttons **Simulate unauthorized deploy**, **Try live agent**, **Forge a receipt**, and **Take the tour**.
3. Open the attack lab and click **Simulate unauthorized deploy**. The trace should show `rogue.agent (simulated)` trying a release outside `allowed_peers`, refused before send, with no request. This is a page-level probe, not a live adversarial model; it is the hook, so do not save it for the end.
4. Click **Take the tour**; walk the five steps. Step 3 opens the trace. Finish/skip the tour. This shows the page is guided and not a blind button hunt.
5. On mobile, the **Take the tour** button is in the hero; on desktop it is in the header. The mobile hero is 390px wide with no horizontal overflow.
6. Click **Play the flow** (decision card). It resets and runs S1 → S2 → S3, opens the receipt, inspects the JSON, verifies it, and restores the button to "Replay the flow" in about fifteen seconds. The button labels five beats — 1/5 Freeze, 2/5 Sealed, 3/5 Receipt, 4/5 JSON, 5/5 Verified — and shows a progress line. This is a one-click demo replay; the manual choice path is still available in section 1.
7. Click **On-call engineer**, then **SRE lead**, then **Release manager** on the decision-card persona switch. The note and `aria-pressed` change; the decision/receipt logic does not change. This is the labelled role switch judges are encouraged to try.

Expected: hero loads, the optional 3D topology boots, tour steps fit the viewport, no console errors. If the 3D view is slow, wait for the canvas; do not refresh repeatedly.

## 1. The refusal and collision (2 minutes)

1. Click **Move deploy to 20:00** on decision S1. Explain: deploy.origin asked for a production hotfix at Tuesday 14:00, during peak; policy.origin's P-12 freeze blocks production deploys 12:00–18:00; nothing is written.
2. The page should show S2: "Deploy and maintenance collide at 20:00." Explain: maintenance.origin has a 40-minute database migration reserved at 20:00; a deploy then would overlap the migration window. This is a real collision between two advisors, not a random choice.
3. Click **Migrate to 06:00 Wednesday** (or **Deploy Wednesday 20:00** for the other branch). The page should show S3 "Receipt sealed" and reveal the receipt section.
4. Explain the P4 gate: the four write actions are irreversible; the browser asks for explicit confirmation before any write. The manifest lists all four under `effects.irreversible`, matching `site-actions.js`. The scripted page performs the human choice; the live runtime uses the same action/gate path.

Expected: S1 → S2 → S3, receipt section visible, no console errors. If you choose "Deploy Wednesday 20:00", the receipt parties/decisions differ; that is expected and shows the branch is real.

## 2. Receipt, verify, forge (2 minutes)

1. Click **View receipt**. Point to parties, decisions, outcome, timestamp, hash.
2. Click **Inspect signed JSON**. Show the raw payload, SHA-256 hash, public key and signature. Note: the exact hash changes every run because the timestamp is part of the payload; verify the pattern, not a fixed hash.
3. Click **Verify**. Expected: "Verified. ECDSA P-256 signature and SHA-256 <hash> match." (If the browser cannot sign, the page falls back to a SHA-256 hash chain and says so; the desktop/mobile Chrome runs should sign.)
4. Click **Change one field** or use the attack lab's **Forge the receipt**. Expected: a tampered stamp and a verification failure. With **Forge the receipt**, the deploy time is changed after sealing; the page says the copy no longer matches. Click **Verify** if needed; the status should say Tampered / does not verify.
5. Optional: reset the demo, choose the other branch, and show that the receipt changes. Then restore the main branch if you need a clean ending.

Expected: verify succeeds; tamper/forge fails; the JSON stays visible and fits the viewport (no horizontal overflow at 390px).

## 3. Blocked call / closed allowlist (1 minute)

1. Click **Simulate unauthorized deploy** (hero or attack lab). The page should add a log line: `rogue.agent (simulated)` attempted an unauthorized release to a non-allowlisted origin and was refused before send; show "Blocked before send (simulated probe). No release, no request."
2. Explain: the runtime has a closed allowlist; only deploy, policy and maintenance are allowed. An out-of-network call is refused before it is sent; no consent card, no request.
3. Optional: open the Network menu and point at the three partner manifests; explain that the hub lists them in `allowed_peers` and `links.json`, and the runtime asks before contacting a partner.

Expected: refusal before send; no network request to the disallowed origin. The exact log text may include the URL and reason.

## 4. Live BYOK path (1–2 minutes, optional)

Use only a throwaway/test key. Do not use a real production key.

1. Click **Try live agent**. The drawer opens with a key field (`#live-key`) and a **Start live** button.
2. Paste a throwaway OpenAI-compatible key (Otari, OpenAI, or another compatible endpoint). Click **Start live**; the page copies it to the runtime and clicks **Save and start**. Wait for the runtime to initialize.
3. Ask a grounded question, e.g. "What should happen with the 14:00 hotfix?" or "What does policy.origin say under P-12?" The runtime should call the page actions and/or partner tools; if a partner call is proposed, the page should ask the visitor for consent before contacting that origin (P5). Approve and let it run.
4. If an irreversible action is proposed, the page should show its confirmation dialog; choose confirm or decline. This is the live P4 path. Declining should leave the state unchanged.
5. If the key fails, the page should show a provider/router error; do not debug with a real key. Fall back to the scripted no-key mode, which still demonstrates the network/decision/receipt. The official conformance reports P2 as INFO when no key is set; that is expected, not a failure.

Expected: the live runtime runs; the page's consent/P4 dialogs appear; the key goes to the router, not to a server. If the runtime cannot reach the model, say so and use the scripted mode; the static site and the decision/receipt logic still work.

## 5. Partner pages (1 minute)

Open each partner manifest/link and explain:

- **policy.origin** (`https://ledger-gate-policy.pages.dev/bees_p07`): P-12 deploy freeze; no production deploys 12:00–18:00 during peak; refuses the 14:00 hotfix before write.
- **maintenance.origin** (`https://ledger-gate-maintenance.pages.dev/irrigation_water`): owns the maintenance window; reserves a 40-minute database migration at 20:00; the deploy would collide.
- **deploy.origin** (`https://ledger-gate-deploy.pages.dev/pest_pressure`): brings the production hotfix request and the 14:00 peak timing that starts the flow.

Each partner has its own `agent-manifest.json` and network; the hub lists them and asks before contact. The partner pages are separate deployments, not a mock inside the hub.

## 6. What to say if a judge asks

- "Is this real?" The runtime/network and page actions are real; the demo data is fictional; the no-key mode is scripted; the live BYOK path runs with a visitor key. The attack-lab probes are simulated page-level attempts, not a live adversarial model. The conformance passes on the live site; P2 is INFO only because the check had no key.
- "Why four origins?" Separate manifests/policies and no shared database; the hub composes; the closed allowlist and consent are the coordination boundary.
- "What is P-12?" A peak deploy freeze: no production deploys 12:00–18:00 during peak; it refuses before write.
- "What is P4?" Irreversible actions require explicit human confirmation; the page names the action and waits; no write until confirm. The manifest lists all four write actions.
- "Can one judge test both sides?" Yes. The decision card has a labelled persona switch: Release manager (approver), On-call engineer (requester), and SRE lead (requester). Switching updates the role note and `aria-pressed`; it does not bypass P4 or change the underlying decision. The one-click Play the flow is a demo replay that auto-selects the migration path; the manual choice remains the human-gated path.
- "How is the receipt signed?" ECDSA P-256 over a SHA-256 hash; the JSON includes the public key/signature; inspect, verify, alter a copy, verify fails. It is a local demo receipt, not a financial ledger.
- "Where is the key?" In the browser; it goes straight to the provider/router; never to a server. No key = scripted demo; key = live runtime.
- "Why no backend/MCP?" The site is static; no server is needed; external MCP is not required by the challenge; the manifest has no public MCP facade because it is a static bundle. The conformance passes without one.
- "Is this crowded/already done?" It is a trust primitive for irreversible agent actions, demonstrated on a production deploy, not a coffee-shop chat. The differentiators are cross-origin policy, P-12/P4, a closed allowlist, BYOK key custody, an attack lab, and a tamper-evident receipt. The partner sites and the runtime/network are real deployments; the scripted mode and the simulated attack probes are fallbacks/illustrations, not the whole project.
- "What is not real?" Fictional demo data; no booking/payment/credit exchange; no server-side ledger; the receipt is a local demo; the attack probes are simulated; one front agent plus three partner networks (Stage 1 accepts one; §6 asks for two). The read-only partner pages have no irreversible action, so P4 is INFO for them; the hub has writes and P4 PASS.

## 7. Pre-demo checklist

- [ ] Live URL loads the updated Ledger Gate build; no drawer open; optional 3D topology boots.
- [ ] Tour works on desktop/mobile; step 3 trace panel fits.
- [ ] Attack lab: unauthorized deploy refused before send; forge detected and verification fails.
- [ ] S1 → S2 → S3 works; receipt verifies; tamper/forge fails.
- [ ] Blocked call / unauthorized deploy refuses before send.
- [ ] Live key path works with a throwaway key, or fall back to scripted mode.
- [ ] Mobile 390px/320px has no horizontal overflow; receipt JSON fits.
- [ ] No real keys, tokens, or personal data on screen.
- [ ] You know the exact URLs for the hub and the three partners.
