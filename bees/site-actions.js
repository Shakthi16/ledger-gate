// Registers the PolicyOrigin origin's page operation with the agent runtime.
import { PolicyOrigin } from "./page-api.js";

class PolicyActions {
  static registerActions(actions) {
    actions.register({
      name: "get_policy_state",
      description: "Read the On-call Policy P-12 state for the 14:00 production deploy. Call before answering about the freeze or the deploy window.",
      effect: "read",
      inputSchema: {type: "object", properties: {}, additionalProperties: false},
      execute: () => PolicyOrigin.getState()
    });
  }
}

export const registerActions = PolicyActions.registerActions;
