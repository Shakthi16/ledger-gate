// Registers Common Ground's page operations with the agent runtime.
// The runtime loads this module through actions.module and exposes each name in
// actions.agentTools as website_<name>. execute() calls the same page methods the
// custom buttons call, so the story and the runtime share one state object.
import { CommonGround } from "./page-api.js";

class CommonGroundActions {
  static registerActions(actions) {
    actions.register(CommonGroundActions.readStateAction());
    actions.register(CommonGroundActions.readDecisionAction());
    actions.register(CommonGroundActions.proposeSprayAction());
    actions.register(CommonGroundActions.chooseWaterAction());
    actions.register(CommonGroundActions.chooseSprayWedAction());
    actions.register(CommonGroundActions.cancelSprayAction());
  }

  static readStateAction() {
    return {
      name: "get_gate_state",
      description: "Read the current Ledger Gate phase, decision card, deploy trace, receipt and ask-box placeholder. Call before answering about the deploy.",
      effect: "read",
      inputSchema: {type: "object", properties: {}, additionalProperties: false},
      execute: () => CommonGround.getState()
    };
  }

  static readDecisionAction() {
    return {
      name: "get_decision",
      description: "Read the current decision panel, its choices, status and the blocked/refused reason.",
      effect: "read",
      inputSchema: {type: "object", properties: {}, additionalProperties: false},
      execute: () => CommonGround.getDecision()
    };
  }

  static proposeSprayAction() {
    return {
      name: "propose_deploy",
      description: "Move the 14:00 production deploy to 20:00. This changes the deploy state and creates the maintenance collision. The browser asks for confirmation first.",
      effect: "irreversible",
      inputSchema: {type: "object", properties: {}, additionalProperties: false},
      execute: () => CommonGround.chooseMove()
    };
  }

  static chooseWaterAction() {
    return {
      name: "schedule_maintenance_wed",
      description: "Move the database migration to 06:00 Wednesday so it does not collide with the 20:00 deploy. The browser asks for confirmation first.",
      effect: "irreversible",
      inputSchema: {type: "object", properties: {}, additionalProperties: false},
      execute: () => CommonGround.chooseWater()
    };
  }

  static chooseSprayWedAction() {
    return {
      name: "schedule_deploy_wed",
      description: "Move the production deploy to Wednesday 20:00. The browser asks for confirmation first.",
      effect: "irreversible",
      inputSchema: {type: "object", properties: {}, additionalProperties: false},
      execute: () => CommonGround.chooseSprayWed()
    };
  }

  static cancelSprayAction() {
    return {
      name: "cancel_deploy",
      description: "Cancel the production deploy. The browser asks for confirmation first.",
      effect: "irreversible",
      inputSchema: {type: "object", properties: {}, additionalProperties: false},
      execute: () => CommonGround.cancelSpray()
    };
  }
}

export const registerActions = CommonGroundActions.registerActions;
