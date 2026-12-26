// Registers the irrigation origin's page operation with the agent runtime.
import { MaintenanceOrigin } from "./page-api.js";

class MaintenanceActions {
  static registerActions(actions) {
    actions.register({
      name: "get_maintenance_state",
      description: "Read the Maintenance Window state for the 20:00 database migration. Call before answering about the reserved window or a deploy collision.",
      effect: "read",
      inputSchema: {type: "object", properties: {}, additionalProperties: false},
      execute: () => MaintenanceOrigin.getState()
    });
  }
}

export const registerActions = MaintenanceActions.registerActions;
