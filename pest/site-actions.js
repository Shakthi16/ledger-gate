// Registers the pest origin's page operation with the agent runtime.
import { DeployOrigin } from "./page-api.js";

class DeployActions {
  static registerActions(actions) {
    actions.register({
      name: "get_deploy_state",
      description: "Read the Release Request state for the 14:00 production hotfix. Call before answering about P-12 or the deploy window.",
      effect: "read",
      inputSchema: {type: "object", properties: {}, additionalProperties: false},
      execute: () => DeployOrigin.getState()
    });
  }
}

export const registerActions = DeployActions.registerActions;
