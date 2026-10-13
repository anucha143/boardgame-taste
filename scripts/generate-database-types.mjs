#!/usr/bin/env node
import { writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { projectRoot, runCli } from "./supabase-workflow.mjs";

const generated = runCli(["gen", "types", "--lang", "typescript", "--local"], {
  capture: true,
});
if (!/export type Database\s*=/.test(generated))
  throw new Error(
    "CLI did not return database types; existing types were preserved.",
  );
writeFileSync(
  resolve(projectRoot, "src/types/database.generated.ts"),
  generated.replace(/\r\n/gu, "\n").replace(/\n+$/u, "\n"),
  "utf8",
);
