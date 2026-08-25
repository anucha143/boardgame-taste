type BackendFetch = (request: Request) => Promise<Response>;

const dynamicPathPatterns = [
  /^\/_next(?:\/|$)/,
  /^\/api(?:\/|$)/,
  /^\/en\/auth\/(?:callback|mfa)(?:\/|$)/,
  /^\/en\/games(?:\/|$)/,
  /^\/en\/(?:home|library|moderation|onboarding|plays|profile|recommendations|report|settings)(?:\/|$)/,
  /^\/en\/u(?:\/|$)/,
];

const hopByHopHeaders = [
  "connection",
  "keep-alive",
  "proxy-authenticate",
  "proxy-authorization",
  "te",
  "trailer",
  "transfer-encoding",
  "upgrade",
];

const mutationMethods = new Set(["POST", "PUT", "PATCH", "DELETE"]);

export function isDynamicGatewayPath(pathname: string) {
  return dynamicPathPatterns.some((pattern) => pattern.test(pathname));
}

function jsonError(status: number, code: string) {
  return Response.json(
    { error: code },
    {
      status,
      headers: {
        "cache-control": "private, no-store",
        "x-content-type-options": "nosniff",
      },
    },
  );
}

function rewriteVerifiedMutationOrigin(
  request: Request,
  publicOrigin: URL,
  backendOrigin: URL,
  headers: Headers,
) {
  if (!mutationMethods.has(request.method.toUpperCase())) return true;
  const origin = headers.get("origin");
  const fetchSite = headers.get("sec-fetch-site");
  if (fetchSite && fetchSite !== "same-origin" && fetchSite !== "same-site") {
    return false;
  }
  if (origin) {
    try {
      if (new URL(origin).origin !== publicOrigin.origin) return false;
    } catch {
      return false;
    }
  }
  headers.set("origin", backendOrigin.origin);
  headers.delete("sec-fetch-site");
  return true;
}

export function parseDynamicOrigin(value: string | undefined, requestUrl: URL) {
  if (!value) return null;
  try {
    const origin = new URL(value);
    const localHostnames = new Set(["127.0.0.1", "localhost", "::1"]);
    const localDevelopment =
      localHostnames.has(requestUrl.hostname) &&
      localHostnames.has(origin.hostname);
    if (origin.protocol !== "https:" && !localDevelopment) return null;
    if (origin.origin === requestUrl.origin) return null;
    return origin;
  } catch {
    return null;
  }
}

function stripBackendCookieDomain(cookie: string, backendHostname: string) {
  return cookie.replace(
    new RegExp(
      `;\\s*Domain=\\.?${backendHostname.replace(/\./g, "\\.")}`,
      "gi",
    ),
    "",
  );
}

function rewriteResponseHeaders(
  response: Response,
  backendOrigin: URL,
  publicOrigin: URL,
) {
  const headers = new Headers(response.headers);
  for (const name of hopByHopHeaders) headers.delete(name);

  const location = headers.get("location");
  if (location) {
    try {
      const target = new URL(location, backendOrigin);
      if (target.origin === backendOrigin.origin) {
        target.protocol = publicOrigin.protocol;
        target.host = publicOrigin.host;
        headers.set("location", target.toString());
      }
    } catch {
      // Preserve relative or malformed backend locations exactly as received.
    }
  }

  const getSetCookie = (
    response.headers as Headers & {
      getSetCookie?: () => string[];
    }
  ).getSetCookie;
  const cookies = getSetCookie
    ? getSetCookie.call(response.headers)
    : response.headers.get("set-cookie")
      ? [response.headers.get("set-cookie")!]
      : [];
  if (cookies.length > 0) {
    headers.delete("set-cookie");
    for (const cookie of cookies) {
      headers.append(
        "set-cookie",
        stripBackendCookieDomain(cookie, backendOrigin.hostname),
      );
    }
  }

  headers.set("x-boardgametaste-route", "dynamic-gateway");
  return headers;
}

export function createFreeGateway(backendFetch: BackendFetch = fetch) {
  return {
    async fetch(request: Request, env: FreeGatewayEnv): Promise<Response> {
      const publicUrl = new URL(request.url);

      if (publicUrl.pathname === "/__edge/health") {
        return Response.json(
          {
            status: "ok",
            service: "boardgametaste-free-gateway",
            dynamicOriginConfigured: Boolean(
              parseDynamicOrigin(env.DYNAMIC_ORIGIN, publicUrl),
            ),
            vercelBypassConfigured: Boolean(
              env.VERCEL_AUTOMATION_BYPASS_SECRET,
            ),
          },
          { headers: { "cache-control": "no-store" } },
        );
      }

      if (!isDynamicGatewayPath(publicUrl.pathname)) {
        return env.ASSETS.fetch(request);
      }

      const backendOrigin = parseDynamicOrigin(env.DYNAMIC_ORIGIN, publicUrl);
      if (!backendOrigin) return jsonError(503, "DYNAMIC_ORIGIN_UNAVAILABLE");
      const isVercelBackend = backendOrigin.hostname.endsWith(".vercel.app");
      if (isVercelBackend && !env.VERCEL_AUTOMATION_BYPASS_SECRET) {
        return jsonError(503, "VERCEL_BYPASS_UNAVAILABLE");
      }

      const backendUrl = new URL(
        `${publicUrl.pathname}${publicUrl.search}`,
        backendOrigin,
      );
      const forwardedHeaders = new Headers(request.headers);
      for (const name of hopByHopHeaders) forwardedHeaders.delete(name);
      forwardedHeaders.delete("x-vercel-protection-bypass");
      forwardedHeaders.delete("x-vercel-set-bypass-cookie");
      if (isVercelBackend && env.VERCEL_AUTOMATION_BYPASS_SECRET) {
        forwardedHeaders.set(
          "x-vercel-protection-bypass",
          env.VERCEL_AUTOMATION_BYPASS_SECRET,
        );
      }
      if (
        !rewriteVerifiedMutationOrigin(
          request,
          publicUrl,
          backendOrigin,
          forwardedHeaders,
        )
      ) {
        return jsonError(403, "CROSS_ORIGIN_MUTATION");
      }
      forwardedHeaders.set("x-forwarded-host", publicUrl.host);
      forwardedHeaders.set(
        "x-forwarded-proto",
        publicUrl.protocol.slice(0, -1),
      );
      forwardedHeaders.set("x-boardgametaste-edge-gateway", "1");

      let backendRequest: Request;
      try {
        backendRequest = new Request(backendUrl, request);
        backendRequest = new Request(backendRequest, {
          headers: forwardedHeaders,
          redirect: "manual",
        });
      } catch {
        return jsonError(400, "INVALID_DYNAMIC_REQUEST");
      }

      try {
        const response = await backendFetch(backendRequest);
        return new Response(response.body, {
          status: response.status,
          statusText: response.statusText,
          headers: rewriteResponseHeaders(response, backendOrigin, publicUrl),
        });
      } catch {
        return jsonError(502, "DYNAMIC_BACKEND_UNAVAILABLE");
      }
    },
  };
}

export default createFreeGateway();
