// The page's public API for the runtime actions. The hub page sets window.CommonGround;
// this module reads it so site-actions.js can stay a static module.
export const CommonGround = {
  getState() {
    const cg = window.CommonGround;
    if (!cg) return {ok: false, reason: "Common Ground page is not ready."};
    return {
      ok: true,
      phase: cg.phase,
      log: cg.log,
      receipt: cg.receipt,
      placeholder: document.getElementById("ask-input")?.placeholder || ""
    };
  },
  getDecision() {
    const cg = window.CommonGround;
    if (!cg) return {ok: false, reason: "Common Ground page is not ready."};
    const panel = document.querySelector("#decision [data-panel]:not([hidden])");
    return {
      ok: true,
      phase: cg.phase,
      panel: panel?.dataset.panel || null,
      title: panel?.querySelector("h2")?.textContent || "",
      body: panel?.querySelector(".decision-body")?.textContent || "",
      choices: [...(panel?.querySelectorAll(".choices button") || [])].map(b => b.textContent),
      status: document.getElementById("s1-status")?.textContent || document.getElementById("s2-status")?.textContent || document.getElementById("s3-status")?.textContent || ""
    };
  },
  chooseMove() {
    const cg = window.CommonGround;
    if (!cg) return {ok: false, reason: "Common Ground page is not ready."};
    cg.chooseMove();
    return {ok: true};
  },
  chooseWater() {
    const cg = window.CommonGround;
    if (!cg) return {ok: false, reason: "Common Ground page is not ready."};
    cg.chooseWater();
    return {ok: true};
  },
  chooseSprayWed() {
    const cg = window.CommonGround;
    if (!cg) return {ok: false, reason: "Common Ground page is not ready."};
    cg.chooseSprayWed();
    return {ok: true};
  },
  cancelSpray() {
    const cg = window.CommonGround;
    if (!cg) return {ok: false, reason: "Common Ground page is not ready."};
    cg.cancelSpray();
    return {ok: true};
  }
};
