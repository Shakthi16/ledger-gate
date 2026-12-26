// The PolicyOrigin origin's public API for the runtime action.
export const PolicyOrigin = {
  getState() {
    return {
      ok: true,
      network: "deploy_policy",
      advisor: "policy_enforcer",
      policy: "P-12 deploy freeze",
      target: "production",
      request: "hotfix at Tue 14:00 peak",
      blocked: "12:00-18:00 during peak",
      note: "P-12 refuses a 14:00 production deploy during peak. Move it to 20:00 or cancel it."
    };
  }
};
