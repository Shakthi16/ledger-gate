# Ledger Gate — two-minute video script

**Format:** real screen recording of the updated site, 1920x1080 or 1440x900, with English captions/voice-over. The entrant must explain the project; use the entrant's own voice, with eyes-on-camera at the hook and close if possible. No AI-generated footage or AI narration. If you speed up a wait, say so on screen or in the narration. Target 1:50; hard limit 2:00.

**Before recording:** deploy the updated Ledger Gate build first, then open that URL in a clean browser profile. The current live URL may still serve the previous farm build until you redeploy; do not record a page whose copy does not match the submission. Reset the demo, close notifications, and decide whether you are recording the scripted no-key mode or the live BYOK mode. For the main flow, scripted no-key mode is the most reliable; say so in the narration. If you show the live key path, use a throwaway test key and do not show the key value; blur/crop the field. The site must be the real working site, not a slide.

---

## 0:00–0:15 — Hook: the attack, not the tour

**Show:** The hero and the attack lab. Click **Simulate unauthorized deploy**. The trace logs `rogue.agent (simulated)`, the target outside `allowed_peers`, and the refusal before send. Hold on the red/blocked log line and the status "Blocked before send (simulated probe). No release, no request."

**Narration:** "Watch an agent try to release to production outside its allowlist. It never sends the request. The gate refused it before it left the browser."

**On-screen text:** "Blocked before send", "closed allowlist", "no request".

## 0:15–0:45 — The scenario: a policy veto, then a collision

**Show:** The decision card S1: "Policy freeze blocks the 14:00 deploy", P-12, "Move deploy to 20:00" / "Cancel deploy". Click **Move deploy to 20:00**. The card changes to S2: "Deploy and maintenance collide at 20:00". Let it sit for a beat. Optionally switch the persona to On-call engineer, then back to Release manager, to show both sides.

**Narration:** "deploy.origin wants a hotfix at 14:00, during peak. policy.origin refuses under P-12: no production deploys 12:00–18:00. Nothing is written. Then maintenance.origin has a 40-minute database migration reserved at 20:00, so a deploy then would overlap the migration. That is the collision you have to settle."

**On-screen text:** "P-12: no deploy 12:00–18:00 during peak", "20:00 migration reserved".

## 0:45–1:10 — The human choice and the P4 gate

**Show:** S2 choices: "Migrate to 06:00 Wednesday" / "Deploy Wednesday 20:00". Click **Migrate to 06:00 Wednesday**. The browser's P4 confirmation appears; choose the human confirmation (or show the page's own gated choice if using the scripted demo). The card changes to S3 "Receipt sealed" and the receipt section appears. Do not pretend the agent approved for you.

**Narration:** "The human chooses to move the migration to 06:00 Wednesday so the deploy and the migration do not overlap. The irreversible action is gated: the browser asks for your confirmation before any write. Once you choose, the receipt seals."

**On-screen text:** "P4: human confirmation before write", "Receipt sealed".

## 1:10–1:35 — Receipt, verify, then forge it

**Show:** Click **View receipt**. Point to parties, decisions, outcome, timestamp, hash. Click **Inspect signed JSON**; show the raw payload, hash, public key and signature. Click **Verify**; show the green "Verified. ECDSA P-256 signature and SHA-256 ... match." Then click **Forge the receipt** in the attack lab; show the altered deploy time and the verification failure. If time allows, also click **Change one field** and verify.

**Narration:** "The receipt is signed with ECDSA P-256 over a SHA-256 hash. You can inspect it and verify it. Now change it after sealing: the deploy time no longer matches, and verification fails. That is the tamper check — the record cannot be quietly edited."

**On-screen text:** "ECDSA P-256 / SHA-256", "Verify: match", "Forged copy: verify fails".

## 1:35–1:50 — Architecture, blocked call, and BYOK

**Show:** Scroll to the architecture diagram: four origins, no shared database, closed allowlist. Click **Simulate unauthorized deploy** again or use the guardrail "Try the blocked call" to show the refusal before send. Then click **Try live agent**, open the drawer, and either show the key field with a test key blurred or narrate: "A visitor's own key goes straight from the browser to the router; it never touches a server. Without a key, the scripted demo still runs the network."

**Narration:** "Four independent origins, no shared database. An agent cannot reach a system it was not explicitly allowed to reach, and a key stays in the browser. No key means the scripted demo; a key means the live runtime."

**On-screen text:** "Four origins", "No shared database", "BYOK: key stays in browser".

## 1:50–2:00 — Close

**Show:** Return to the hero or a clean end card with the URL and the three partner links. Keep it calm.

**Narration:** "Agents that can't fake consent, and can't hide when they try. Ledger Gate."

**On-screen text:** the demo URL and "deploy / policy / maintenance origins".

---

## Recording notes

- Deploy the updated build first; record the real live site, not a concept video or AI-generated footage.
- Use the no-key scripted mode for the deterministic flow, or use a throwaway key for the live path. Never show a real key.
- If you speed up any wait, label it ("sped up") in the narration or on screen. The receipt seal and verify can take a few seconds in a software-rendered browser; do not imply an instantaneous cryptographic operation if you cut it.
- Keep the P4 confirmation, the blocked-call refusal, and the forged-receipt failure visible; those are the security proof.
- Show the mobile view only if it fits the story; the desktop flow is the main record. The page is responsive, but one clear screen is better than a jump cut.
- Add English captions if you narrate in another language; judges work in English.
- End before 2:00. If you run long, cut the live-key segment or the architecture segment, not the attack hook or the receipt/forge proof.
