import { spawn } from "node:child_process";
import path from "node:path";

const projectRoot = process.cwd();
const cronSecret = process.env.CRON_SECRET;
if (!cronSecret) throw new Error("CRON_SECRET is required.");

const nextBin = path.join(
  projectRoot,
  "node_modules",
  "next",
  "dist",
  "bin",
  "next",
);
const origin = "http://127.0.0.1:3000";
const child = spawn(
  process.execPath,
  [nextBin, "start", "--hostname", "127.0.0.1", "--port", "3000"],
  {
    cwd: projectRoot,
    env: process.env,
    stdio: ["ignore", "inherit", "inherit"],
  },
);

let exited = false;
child.once("exit", () => {
  exited = true;
});

async function waitForServer() {
  const deadline = Date.now() + 60_000;
  while (Date.now() < deadline) {
    if (exited) throw new Error("The maintenance server exited early.");
    try {
      const response = await fetch(`${origin}/api/health`, {
        signal: AbortSignal.timeout(2_000),
      });
      if (response.ok) return;
    } catch {
      // The server is still starting.
    }
    await new Promise((resolve) => setTimeout(resolve, 500));
  }
  throw new Error("The maintenance server did not become ready.");
}

try {
  await waitForServer();
  const response = await fetch(`${origin}/api/cron/bgg-refresh`, {
    headers: { authorization: `Bearer ${cronSecret}` },
    signal: AbortSignal.timeout(15 * 60_000),
  });
  const result = await response.text();
  if (!response.ok) {
    throw new Error(`Maintenance failed with status ${response.status}.`);
  }
  console.log(result.slice(0, 20_000));
} finally {
  if (!exited) child.kill("SIGTERM");
}
