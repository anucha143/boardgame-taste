import { defineCloudflareConfig } from "@opennextjs/cloudflare";

// The application currently uses build-time SSG, dynamic SSR, and PostgreSQL
// application caching. Do not add R2/KV incremental caching until a runtime
// revalidation requirement is demonstrated.
export default defineCloudflareConfig();
