#!/usr/bin/env node
// Хук Claude Code (PreToolUse, Bash): перед любым `git push` гоняет ./tools/test.sh.
// Красные тесты — пуш не идёт (код 2), и Claude видит, что упало.
// ./deploy.sh сюда не попадает: он гоняет те же тесты сам, первым шагом.
import { spawnSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

let raw = "";
for await (const chunk of process.stdin) raw += chunk;

let cmd = "";
try {
  cmd = JSON.parse(raw).tool_input?.command || "";
} catch {
  process.exit(0);
}
if (!/\bgit\b[^;&|\n]*\bpush\b/.test(cmd)) process.exit(0);

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const run = spawnSync("bash", ["tools/test.sh", "300"], { cwd: root, encoding: "utf8" });
if (run.status === 0) process.exit(0);

const out = `${run.stdout || ""}${run.stderr || ""}${run.error ? String(run.error) : ""}`;
process.stderr.write(
  "Пуш остановлен: ./tools/test.sh не прошёл.\n" +
    out.trim().split("\n").slice(-30).join("\n") +
    "\nПочини и пушь снова. Обходить проверку (--no-verify и т. п.) нельзя.\n",
);
process.exit(2);
