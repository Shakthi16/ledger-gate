// The pest origin's public API for the runtime action.
export const DeployOrigin = {
  getState() {
    return {
      ok: true,
      network: "deploy_request",
      advisor: "deploy_requester",
      policy: "P-12 / release request",
      target: "production hotfix",
      request: "hotfix at Tue 14:00 peak",
      note: "P-12 refuses a 14:00 production deploy during peak. Move it to 20:00 or cancel it."
    };
  }
};
