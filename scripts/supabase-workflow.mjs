import { spawnSync } from "node:child_process";
import {
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  writeFileSync,
} from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

export const projectRoot = fileURLToPath(new URL("../", import.meta.url));
const cli = resolve(projectRoot, "node_modules/supabase/dist/supabase.js");
const targets = JSON.parse(
  readFileSync(resolve(projectRoot, "supabase/environments.json"), "utf8"),
);

export function targetConfig(name) {
  if (!Object.hasOwn(targets, name))
    throw new Error("Choose an explicit target: production or preview.");
  return targets[name];
}

export function runCli(args, { capture = false, cwd = projectRoot } = {}) {
  const result = spawnSync(process.execPath, [cli, ...args], {
    cwd,
    encoding: "utf8",
    stdio: capture
      ? ["ignore", "pipe", "pipe"]
      : ["ignore", "inherit", "inherit"],
    timeout: 120_000,
    maxBuffer: 20 * 1024 * 1024,
  });
  if (result.error || result.status !== 0) {
    // Captured output may contain credentials; do not include it in errors.
    throw new Error(
      `Supabase ${args.slice(0, 2).join(" ")} failed. Check CLI login and project availability.`,
    );
  }
  return result.stdout ?? "";
}

export function selectPublicKey(keys) {
  const key =
    keys.find(
      (key) => key.type === "publishable" || key.name === "publishable",
    ) ?? keys.find((key) => key.name === "anon");
  if (!key?.api_key || key.api_key.startsWith("sb_secret_"))
    throw new Error("A public Supabase key is unavailable.");
  if (!key.api_key.startsWith("sb_publishable_")) {
    const payload = JSON.parse(
      Buffer.from(key.api_key.split(".")[1] ?? "", "base64url").toString(),
    );
    if (payload.role !== "anon")
      throw new Error(
        "Refusing to use a non-anonymous key in a browser build.",
      );
  }
  return key.api_key;
}

async function main() {
  const [action = "doctor", target, ...extra] = process.argv.slice(2);
  if (extra.length) throw new Error("Unexpected arguments.");
  if (action === "doctor") {
    const projects = JSON.parse(
      runCli(["projects", "list", "--output", "json"], { capture: true }),
    );
    for (const [name, config] of Object.entries(targets)) {
      const project = projects.find((item) => item.id === config.projectRef);
      console.log(
        `${name}: ${config.name} (${config.projectRef}) — ${project?.status ?? "not accessible"}`,
      );
    }
    const linkFile = resolve(projectRoot, "supabase/.temp/project-ref");
    const linked = existsSync(linkFile)
      ? readFileSync(linkFile, "utf8").trim()
      : "none";
    console.log(
      `Workspace CLI link: ${linked}. Remote workflow commands use isolated workdirs instead.`,
    );
    const docker = spawnSync(
      "docker",
      ["info", "--format", "{{.ServerVersion}}"],
      { encoding: "utf8", timeout: 10_000 },
    );
    console.log(
      `Local Docker: ${docker.status === 0 ? "ready" : "not running; start Docker Desktop before local DB tests"}`,
    );
    return;
  }
  const config = targetConfig(target);
  if (!["plan", "status", "apply", "types", "build"].includes(action))
    throw new Error(
      "Commands: doctor; plan|status|apply|types|build <production|preview>.",
    );
  console.log(`Target: ${target} — ${config.name} (${config.projectRef})`);
  if (action === "build") {
    if (!config.siteUrl)
      throw new Error("Configure this target's siteUrl before building.");
    const keys = JSON.parse(
      runCli(
        [
          "projects",
          "api-keys",
          "--project-ref",
          config.projectRef,
          "--output",
          "json",
        ],
        { capture: true },
      ),
    );
    const child = spawnSync(
      process.execPath,
      [resolve(projectRoot, "scripts/build-cloudflare-static-shell.mjs")],
      {
        cwd: projectRoot,
        stdio: "inherit",
        env: {
          ...process.env,
          FREE_STATIC_SITE_URL: config.siteUrl,
          NEXT_PUBLIC_SUPABASE_URL: `https://${config.projectRef}.supabase.co`,
          NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: selectPublicKey(keys),
          NEXT_PUBLIC_PHASE3_PRESENTATION_ENABLED:
            config.phase3PresentationEnabled ? "1" : "0",
        },
      },
    );
    if (child.status !== 0) throw new Error("Static build failed.");
    return;
  }
  if (action === "types") {
    const types = runCli(
      [
        "gen",
        "types",
        "--lang",
        "typescript",
        "--project-id",
        config.projectRef,
      ],
      { capture: true },
    );
    // Keep local generated types authoritative; save remote types for comparison.
    const output = resolve(
      projectRoot,
      ".artifacts/supabase",
      `${target}.types.ts`,
    );
    mkdirSync(resolve(projectRoot, ".artifacts/supabase"), { recursive: true });
    writeFileSync(output, types);
    console.log(
      `Remote schema types saved to .artifacts/supabase/${target}.types.ts`,
    );
    return;
  }
  const base = resolve(projectRoot, ".artifacts/supabase");
  mkdirSync(base, { recursive: true });
  const workdir = mkdtempSync(resolve(base, `${target}-`));
  mkdirSync(resolve(workdir, "supabase"));
  cpSync(
    resolve(projectRoot, "supabase/config.toml"),
    resolve(workdir, "supabase/config.toml"),
  );
  mkdirSync(resolve(workdir, "supabase/migrations"));
  for (const file of readdirSync(resolve(projectRoot, "supabase/migrations"))) {
    if (file.endsWith(".sql"))
      writeFileSync(
        resolve(workdir, "supabase/migrations", file),
        readFileSync(resolve(projectRoot, "supabase/migrations", file)),
      );
  }
  runCli([
    "link",
    "--project-ref",
    config.projectRef,
    "--workdir",
    workdir,
    "--yes",
  ]);
  if (
    readFileSync(
      resolve(workdir, "supabase/.temp/project-ref"),
      "utf8",
    ).trim() !== config.projectRef
  )
    throw new Error("Linked project does not match the requested target.");
  if (action === "status")
    runCli(["migration", "list", "--linked", "--workdir", workdir]);
  else {
    runCli(["db", "push", "--linked", "--dry-run", "--workdir", workdir]);
    if (action === "apply")
      runCli(["db", "push", "--linked", "--workdir", workdir, "--yes"]);
  }
}

if (
  process.argv[1] &&
  resolve(process.argv[1]) === fileURLToPath(import.meta.url)
) {
  main().catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  });
}
