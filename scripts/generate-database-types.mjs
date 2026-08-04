#!/usr/bin/env node

import { execFileSync } from "node:child_process";
import { existsSync, writeFileSync } from "node:fs";
import { relative, resolve } from "node:path";

const isWindows = process.platform === "win32";
const localBinary = resolve(
  "node_modules",
  ".bin",
  isWindows ? "supabase.cmd" : "supabase",
);
if (!existsSync(localBinary)) {
  throw new Error(
    `project-local Supabase CLI not found at ${localBinary}; run npm ci first`,
  );
}

const command = isWindows ? process.env.ComSpec ?? "cmd.exe" : localBinary;
const commandArgs = isWindows
  ? [
      "/d",
      "/s",
      "/c",
      `${relative(process.cwd(), localBinary)} gen types typescript --local`,
    ]
  : ["gen", "types", "typescript", "--local"];
const generated = execFileSync(
  command,
  commandArgs,
  {
    encoding: "utf8",
    stdio: ["ignore", "pipe", "inherit"],
  },
);

writeFileSync(
  resolve("src/types/database.generated.ts"),
  generated.replace(/\r\n/gu, "\n").replace(/\n+$/u, "\n"),
  "utf8",
);
