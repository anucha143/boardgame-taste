import { execFile } from "node:child_process";
import { promisify } from "node:util";

import {
  CLOUDFLARE_ARCHITECTURE_BASELINE_COMMIT,
  PRODUCT_BASELINE_COMMIT,
  PRODUCT_PARITY_STATUS,
} from "./cloudflare-product-parity-contract.mjs";

const execFileAsync = promisify(execFile);
const commitPattern = /^[0-9a-f]{40}$/i;
const artifactPattern = /^[0-9a-f]{64}$/i;

export function normalizeCommitSha(value, label = "source commit") {
  const normalized = String(value ?? "")
    .trim()
    .toLowerCase();
  if (!commitPattern.test(normalized)) {
    throw new Error(`${label} must be a full 40-character Git SHA.`);
  }
  return normalized;
}

async function readGitCommit(projectRoot) {
  const { stdout } = await execFileAsync("git", ["rev-parse", "HEAD"], {
    cwd: projectRoot,
    windowsHide: true,
  });
  return stdout;
}

async function readGitStatus(projectRoot) {
  const { stdout } = await execFileAsync(
    "git",
    ["status", "--porcelain", "--untracked-files=normal"],
    {
      cwd: projectRoot,
      windowsHide: true,
    },
  );
  return stdout;
}

export async function resolveSourceCommit({
  projectRoot,
  env = process.env,
  gitCommit = readGitCommit,
}) {
  const checkedOutCommit = normalizeCommitSha(await gitCommit(projectRoot));
  if (env.GITHUB_SHA) {
    const githubCommit = normalizeCommitSha(env.GITHUB_SHA, "GITHUB_SHA");
    if (githubCommit !== checkedOutCommit) {
      throw new Error(
        `GITHUB_SHA ${githubCommit} does not match checked-out commit ${checkedOutCommit}.`,
      );
    }
  }
  return checkedOutCommit;
}

export async function resolveSourceTreeState({
  projectRoot,
  gitStatus = readGitStatus,
}) {
  return String(await gitStatus(projectRoot)).trim() ? "dirty" : "clean";
}

export function createBuildProvenance({
  sourceCommit,
  sourceTreeState,
  artifactSha256,
}) {
  const normalizedSourceCommit = normalizeCommitSha(sourceCommit);
  if (sourceTreeState !== "clean" && sourceTreeState !== "dirty") {
    throw new Error("Source tree state must be clean or dirty.");
  }
  if (!artifactPattern.test(artifactSha256)) {
    throw new Error("Static artifact hash must be a 64-character SHA-256.");
  }
  return Object.freeze({
    schemaVersion: 1,
    sourceCommit: normalizedSourceCommit,
    sourceCommitShort: normalizedSourceCommit.slice(0, 8),
    sourceTreeState,
    architecture: "cloudflare-static-assets-thin-worker",
    architectureBaselineCommit: CLOUDFLARE_ARCHITECTURE_BASELINE_COMMIT,
    productBaselineCommit: PRODUCT_BASELINE_COMMIT,
    productParityStatus: PRODUCT_PARITY_STATUS,
    artifactSha256: artifactSha256.toLowerCase(),
  });
}

export function injectBuildMarker(html, sourceCommit, sourceTreeState) {
  const normalizedSourceCommit = normalizeCommitSha(sourceCommit);
  if (sourceTreeState !== "clean" && sourceTreeState !== "dirty") {
    throw new Error("Source tree state must be clean or dirty.");
  }
  if (!html.includes("</head>")) {
    throw new Error("Static document is missing </head> for its build marker.");
  }
  if (html.includes('name="boardgametaste-build"')) {
    throw new Error("Static document already contains a build marker.");
  }
  const marker =
    `<meta name="boardgametaste-build" content="${normalizedSourceCommit}">` +
    `<meta name="boardgametaste-source-tree" content="${sourceTreeState}">` +
    `<meta name="boardgametaste-product-baseline" content="${PRODUCT_BASELINE_COMMIT}">`;
  return html.replace("</head>", `${marker}</head>`);
}
