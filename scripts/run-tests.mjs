// Compile the tests from a clean output directory, then run every compiled
// *.test.js file. Files are listed here rather than with a glob because
// `node --test` only understands glob patterns from Node 21 on.
import { execFileSync } from "node:child_process";
import { readdirSync, rmSync } from "node:fs";
import { join } from "node:path";

const outDir = ".test-dist";
rmSync(outDir, { recursive: true, force: true });

const tsc = join("node_modules", "typescript", "bin", "tsc");
execFileSync(process.execPath, [tsc, "-p", "tsconfig.test.json"], { stdio: "inherit" });

const testDir = join(outDir, "tests");
const files = readdirSync(testDir)
  .filter((name) => name.endsWith(".test.js"))
  .sort()
  .map((name) => join(testDir, name));
if (files.length === 0) {
  console.error(`no compiled tests found in ${testDir}`);
  process.exit(1);
}

try {
  execFileSync(process.execPath, ["--test", ...files], { stdio: "inherit" });
} catch (err) {
  process.exit(typeof err.status === "number" ? err.status : 1);
}
