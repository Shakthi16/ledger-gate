// The irrigation origin's public API for the runtime action.
export const MaintenanceOrigin = {
  getState() {
    return {
      ok: true,
      network: "maintenance_window",
      advisor: "maintenance_coordinator",
      policy: "P-12 / maintenance window",
      target: "database migration",
      window: "Tue 20:00, 40 minutes",
      note: "The 20:00 window is reserved for a database migration. A deploy then would collide. Move the migration to Wed 06:00, or keep 20:00 only if no deploy is planned."
    };
  }
};
