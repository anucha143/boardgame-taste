import { BggConfigurationError } from "./errors";

/** Runtime backstop for a module that must never execute in a browser bundle. */
export function assertServerOnly(moduleName: string): void {
  if (typeof window !== "undefined") {
    throw new BggConfigurationError(
      `${moduleName} is server-only and cannot execute in a browser.`,
    );
  }
}

