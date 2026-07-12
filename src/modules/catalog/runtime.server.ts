import { env } from "@/lib/env";

import { BggProductionAdapter } from "./bgg-production-adapter.server";
import { MemoryCatalogCache } from "./cache";
import { DemoCatalogSource } from "./demo-source";
import { CatalogService } from "./service";

const globalCatalog = globalThis as typeof globalThis & {
  __meepleMateCatalogCache?: MemoryCatalogCache;
  __meepleMateCatalogService?: CatalogService;
};

export function getCatalogService(): CatalogService {
  if (globalCatalog.__meepleMateCatalogService) {
    return globalCatalog.__meepleMateCatalogService;
  }

  const cache =
    globalCatalog.__meepleMateCatalogCache ?? new MemoryCatalogCache();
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
