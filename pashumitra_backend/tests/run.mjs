// Cross-version test launcher: `node --test <dir>` behaves differently on Node 20 vs 22+/24,
// so list the files explicitly. Usage: node tests/run.mjs unit|integration
import { readdirSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import path from "node:path";

const here = path.dirname(fileURLToPath(import.meta.url));
const kind = process.argv[2];
if (!["unit", "integration"].includes(kind)) {
  console.error("usage: node tests/run.mjs unit|integration");
  process.exit(2);
}
const dir = path.join(here, kind);
const files = readdirSync(dir)
  .filter((f) => f.endsWith(".test.mjs"))
  .sort()
  .map((f) => path.join(dir, f));
if (!files.length) {
  console.error(`no test files in ${dir}`);
  process.exit(2);
}
const r = spawnSync(process.execPath, ["--test", ...files], { stdio: "inherit", cwd: path.join(here, "..") });
process.exit(r.status ?? 1);
