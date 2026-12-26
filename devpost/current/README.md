# Common Ground — submission kit

This folder is the complete pre-submission kit for the Common Ground / Riverton Community Farm entry.

## Contents

- `description.md` — long submission description, with a short version and honest scope.
- `submission-form.md` — fill-in Devpost fields, keywords, partner explanations, community contribution, build notes, and a pre-submit checklist.
- `video-script.md` — two-minute real-screen-recording shot list, narration, on-screen text, and recording notes.
- `demo-script.md` — exact judge demo steps, expected results, live BYOK path, partner pages, and Q&A.
- `judge-notes.md` — why this is not a crowded/already-done project, likely questions, and a 60-second quick check.
- `architecture.svg` / `architecture.html` / `architecture.png` — 1600x1000 architecture diagram.
- `screenshots/` — clean desktop/mobile captures of the live site: hero, persona switch, replay in progress, receipt, JSON, tour, live drawer, blocked call, plus the public pattern page.
- `verification/` — full conformance logs for the hub and all three partners, plus this status summary.
- `verification.md` — what was fixed/verified, exact commands/results, screenshots, known limitations, and pre-submit checklist.
- `common-ground-submission-kit.zip` — a bundled copy of this folder for convenience.

## Status

- Live hub: https://ledger-gate.pages.dev/
- Live partners:
  - https://ledger-gate-policy.pages.dev/bees_p07
  - https://ledger-gate-maintenance.pages.dev/irrigation_water
  - https://ledger-gate-deploy.pages.dev/pest_pressure
- Hub manifest lists all four write actions under `effects.irreversible`, matching `site-actions.js`.
- Protocol files are served with `Cache-Control: no-store`.
- Hub CSP allows the three partner origins in `connect-src`/`frame-src`; direct partner network fetches work from the live hub.
- Conformance: hub PASS; bees/irrigation/pest PASS. P2 is INFO when no key is set; P4 is INFO on read-only partners; N5 is INFO for one front agent (Stage 1 accepts one; §6 asks for two).
- Hub latest deploy: `f752b442`, which adds the Motusera/Inter/JetBrains Mono font swap and the public `/pattern.html` pattern page. The Motusera Trial is licensed for personal use only, not commercial or promotional use; replace it with a licensed Motusera or a free equivalent before submission, or confirm you hold the Product Type license.
- The Devpost form/video are not submitted/uploaded yet. You need to record the real-site video and fill/submit the form. Keep the site live from submission through at least January 18.

## Rebuild / redeploy

From `/d/hackathon/common-hours/phase2`:

```bash
node scripts/build-all.mjs
node validate_all.mjs
```

Deploy the hub:

```bash
cd hub
npx wrangler pages deploy . --project-name common-ground-hub --branch main
```

Deploy partners (if changed):

```bash
cd ../bees && npx wrangler pages deploy . --project-name common-ground-bees --branch main
cd ../irrigation && npx wrangler pages deploy . --project-name common-ground-irrigation --branch main
cd ../pest && npx wrangler pages deploy . --project-name common-ground-pest --branch main
```

## Conformance

From the agentic-web repo conformance folder:

```bash
node check_site.mjs https://ledger-gate.pages.dev/ \
  --chrome 'C:/Program Files/Google/Chrome/Application/chrome.exe'
```

Repeat for the partner URLs. `P2` is INFO without a key; `P4` is INFO on read-only partners; `N5` is INFO for one agent. `Result: PASS` is the Stage 1 result.

## Screenshots / architecture

Open `architecture.html` in a browser for the editable source; `architecture.png` is the 1600x1000 upload image. The `screenshots/` folder is clean and dimension-checked. If you recapture, use a clean browser profile, close the drawer before the hero shot, and set 1440x900 / 390x844 viewports.

## Secrets / confidentiality

- Do not paste API keys, Cloudflare tokens, or private credentials into the Devpost form, video, or public repo.
- Rotate/revoke any previously exposed Cloudflare token; confirm no token is in the repo/logs.
- The full project repository is local/confidential for now; the kit can be shared internally. The live site is the public artifact.
- The conformance logs contain only the environment-variable name `CONFORMANCE_OTARI_API_KEY`, not a key value.

## Rebuild note (2026-12-26)

The hub and all three partner origins have been re-skinned to Ledger Gate / production deploy: the P-12 freeze, the 14:00 hotfix, the 20:00 migration collision, Release manager / On-call engineer / SRE lead personas, and a first-class attack lab (unauthorized deploy blocked before send; forged receipt fails verification). The HOCONs and manifests were rebuilt, and all four sites pass the four validators. Local browser checks pass the full flow at 1440px and at 390/320px, including the attack lab, receipt verify, tamper and forge.

The live deployment has NOT been updated yet, and the official conformance check has not been re-run against the new build. Do both before submission. The kit screenshots and video script still reflect the previous farm build until you recapture them from the deployed Ledger Gate site. The submission docs in this folder now use the Ledger Gate / trust-layer framing.

## Next actions for you

1. Record the real-site video using `video-script.md` (under 2:00, no AI-generated footage, label any sped-up segment, no real keys).
2. Fill the Devpost form using `submission-form.md`; attach the video and screenshots/architecture if the form allows.
3. Confirm the Motusera Trial license or replace it with a licensed Motusera/free equivalent before submission. The trial is personal-use only; the public live site currently serves it.
4. Submit before January 11; keep the site live through at least January 18.
5. If you want a second in-network agent for §6 or a different font family, tell me; the labelled persona switch and one-click Play the flow are implemented and tested.