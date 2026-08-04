#!/usr/bin/env node

import { execFileSync } from "node:child_process";
import { writeFileSync } from "node:fs";
import { resolve } from "node:path";

const isWindows = process.platform === "win32";
const command = isWindows ? process.env.ComSpec ?? "cmd.exe" : "supabase";
const commandArgs = isWindows
  ? ["/d", "/s", "/c", "supabase.cmd gen types typescript --local"]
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
