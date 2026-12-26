// Build and check all four Common Ground agent sites.
// Usage: node scripts/build-all.mjs [--check-only]
// The build script writes <network>.network.json, agent-mcp.json, .well-known and
// bridge/ from the HOCON and manifest. It never edits generated files by hand.
import { execFileSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, "..");
const builder = path.join(root, "vendor/agentify-website/scripts/build_network.mjs");
const sites = [
  ["hub/ledger_gate.hocon", "hub/agent-manifest.json"],
  ["bees/deploy_policy.hocon", "bees/agent-manifest.json"],
  ["irrigation/maintenance_window.hocon", "irrigation/agent-manifest.json"],
  ["pest/deploy_request.hocon", "pest/agent-manifest.json"],
];

const checkOnly = process.argv.includes("--check-only");
let failed = 0;
for (const [hocon, manifest] of sites) {
  const args = [builder, path.join(root, hocon), "--manifest", path.join(root, manifest)];
  if (!checkOnly) args.push("--runtime", path.join(root, path.dirname(hocon), "runtime"));
  else args.push("--check");
  process.stdout.write(`\n===== ${hocon} =====\n`);
  try {
    execFileSync(process.execPath, args, { stdio: "inherit", cwd: root });
  } catch (error) {
    failed += 1;
    process.stderr.write(`FAILED: ${hocon}\n`);
  }
}
if (failed) {
  process.stderr.write(`\n${failed} site(s) failed.\n`);
  process.exit(1);
}
process.stdout.write(checkOnly ? "\nAll generated files are up to date.\n" : "\nAll sites built.\n");
