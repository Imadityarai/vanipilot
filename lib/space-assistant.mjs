import { createAssistant } from "./model-server.mjs";

export function httpsOrigin(value) {
  try {
    const url = new URL(value);
    return url.protocol === "https:" && (value === url.origin || value === `${url.origin}/`) ? url.origin : null;
  } catch {
    return null;
  }
}

export function createSpaceAssistant({ origin, access, model = "qwen3:1.7b", fetcher } = {}) {
  const allowedOrigin = httpsOrigin(origin);
  if (!allowedOrigin || typeof access !== "string" || access.trim().length < 16 || access.trim().length > 128) {
    throw new Error("Set VANIPILOT_SPACE_ORIGIN to the Space's HTTPS origin and VANIPILOT_ASSISTANT_ACCESS_CODE to 16–128 characters.");
  }
  const assistant = createAssistant({
    fetcher,
    env: {
      VANIPILOT_MODEL_PROVIDER: "ollama",
      VANIPILOT_MODEL_BASE_URL: "http://127.0.0.1:11434",
      VANIPILOT_MODEL_ID: model,
      VANIPILOT_APP_ORIGIN: allowedOrigin,
      VANIPILOT_ASSISTANT_ACCESS_CODE: access.trim(),
    },
  });

  return async function handle(request) {
    if (new URL(request.url).pathname !== "/api/assistant") return new Response(null, { status: 404 });
    const vary = { Vary: "Origin, Access-Control-Request-Method, Access-Control-Request-Headers" };
    if (request.headers.get("origin") !== allowedOrigin) return new Response(null, { status: 403, headers: vary });

    const headers = { ...vary, "Access-Control-Allow-Origin": allowedOrigin };
    if (request.method === "OPTIONS") {
      if (!["GET", "POST"].includes(request.headers.get("access-control-request-method"))) {
        return new Response(null, { status: 405, headers });
      }
      return new Response(null, { status: 204, headers: {
        ...headers,
        "Access-Control-Allow-Methods": "GET, POST",
        "Access-Control-Allow-Headers": "Content-Type, X-Vanipilot-Access, X-Vanipilot-Probe",
        "Access-Control-Max-Age": "600",
      } });
    }
    if (request.method !== "GET" && request.method !== "POST") {
      return new Response(null, { status: 405, headers: { ...headers, Allow: "GET, POST, OPTIONS" } });
    }
    const response = request.method === "GET" ? assistant.status() : await assistant.request(request);
    for (const [name, value] of Object.entries(headers)) response.headers.set(name, value);
    return response;
  };
}
