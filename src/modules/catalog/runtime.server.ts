import { env } from "@/lib/env";
import { createAdminClient } from "@/lib/supabase/admin.server";

import { BggProductionAdapter } from "./bgg-production-adapter.server";
import { MemoryCatalogCache } from "./cache";
import { DemoCatalogSource } from "./demo-source";
import { CatalogService } from "./service";
import { SupabaseCatalogCache } from "./supabase-cache.server";
import type { CatalogCachePort } from "./ports";

const globalCatalog = globalThis as typeof globalThis & {
  __meepleMateCatalogCache?: CatalogCachePort;
  __meepleMateCatalogService?: CatalogService;
};

export function getCatalogService(): CatalogService {
  if (globalCatalog.__meepleMateCatalogService) {
    return globalCatalog.__meepleMateCatalogService;
  }

  let cache = globalCatalog.__meepleMateCatalogCache;
  if (!cache) {
    const admin = env.APP_DATA_MODE === "supabase" ? createAdminClient() : null;
    cache = admin ? new SupabaseCatalogCache(admin) : new MemoryCatalogCache();
  }
  globalCatalog.__meepleMateCatalogCache = cache;
  const source =
    env.BGG_ADAPTER_MODE === "live"
      ? new BggProductionAdapter({
          applicationToken: env.BGG_APPLICATION_TOKEN!,
        })
      : new DemoCatalogSource();
  const service = new CatalogService(source, cache);
  globalCatalog.__meepleMateCatalogService = service;
  return service;
}
