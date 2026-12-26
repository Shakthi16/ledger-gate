// CI gate: the four repo validators on every generated network. Exits 1 on any error.
import fs from "node:fs";
import path from "node:path";
import { validate_shape, validate_missing_nodes, validate_front_man, validate_network } from "./hub/runtime/generated/validation.gen.mjs";

const sites = [
  ["hub", "hub/ledger_gate.network.json"],
  ["bees", "bees/deploy_policy.network.json"],
  ["irrigation", "irrigation/maintenance_window.network.json"],
  ["pest", "pest/deploy_request.network.json"]
];
const validators = [
  ["validate_shape", validate_shape],
  ["validate_missing_nodes", validate_missing_nodes],
  ["validate_front_man", validate_front_man],
  ["validate_network", validate_network]
];
let failed = 0;
for (const [site, file] of sites) {
  const net = JSON.parse(fs.readFileSync(file, "utf8"));
  const config = net.config || net;
  const errors = [];
  for (const [name, fn] of validators) {
    const found = fn(config);
    if (found.length) {
      failed++;
      console.log(`FAIL ${site} ${name}: ${found.join(" | ")}`);
    } else {
      console.log(`PASS ${site} ${name}`);
    }
  }
}
console.log(failed ? `RESULT: FAIL (${failed} validator errors)` : "RESULT: PASS (4 sites x 4 validators, 0 errors)");
process.exit(failed ? 1 : 0);
