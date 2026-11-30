import assert from "node:assert/strict";
import test from "node:test";
import { createSpaceAssistant, httpsOrigin } from "../lib/space-assistant.mjs";

const origin = "https://team-vanipilot.hf.space";
const access = "generated-demo-access-code";

test("the Space bridge accepts its registered origin and sends unlocked prompts only to local Ollama", async () => {
  let calls = 0;
  const handle = createSpaceAssistant({ origin, access, fetcher: async (url, options) => {
    calls += 1;
    assert.equal(url, "http://127.0.0.1:11434/api/chat");
    assert.equal(new Headers(options.headers).has("authorization"), false);
    assert.equal(JSON.parse(options.body).model, "qwen3:1.7b");
    return Response.json({ message: { content: '{"answer":"AutoPay makes recurring payments."}' } });
  } });
  const send = (method, headers = {}, path = "/api/assistant") => handle(new Request(`https://tunnel.example${path}`, {
    method,
    headers: { Origin: origin, ...(method === "POST" && { "Content-Type": "application/json" }), ...headers },
    ...(method === "POST" && { body: JSON.stringify({ text: "What is AutoPay?", locale: "en-IN" }) }),
  }));

  const preflight = await send("OPTIONS", {
    "Access-Control-Request-Method": "POST", "Access-Control-Request-Headers": "content-type,x-vanipilot-access",
  });
  assert.equal(preflight.status, 204);
  assert.equal(preflight.headers.get("access-control-allow-origin"), origin);
  assert.match(preflight.headers.get("access-control-allow-headers"), /X-Vanipilot-Access/);
  assert.equal((await send("GET").then((response) => response.json())).mode, "locked");
  const blocked = await send("POST", { Origin: "https://other.hf.space", "X-Vanipilot-Access": access });
  assert.equal(blocked.status, 403);
  assert.equal(blocked.headers.get("access-control-allow-origin"), null);
  assert.equal((await send("POST")).status, 401);
  assert.equal((await send("GET", {}, "/api/tags")).status, 404);
  const unlock = await send("POST", { "X-Vanipilot-Access": access, "X-Vanipilot-Probe": "1" });
  assert.equal((await unlock.json()).mode, "model");
  assert.equal(calls, 0);

  const response = await send("POST", { "X-Vanipilot-Access": access });
  assert.equal(response.headers.get("access-control-allow-origin"), origin);
  assert.equal((await response.json()).result.answer, "AutoPay makes recurring payments.");
  assert.equal(calls, 1);
});

test("Space configuration accepts HTTPS origins and keeps the assistant locked", () => {
  assert.equal(httpsOrigin(`${origin}/`), origin);
  for (const bad of ["http://localhost:8787", `${origin}/path`, `${origin}/?next=1`, "https://user@team-vanipilot.hf.space"]) {
    assert.equal(httpsOrigin(bad), null);
  }
  assert.throws(() => createSpaceAssistant({ origin, access: "short" }), /16–128 characters/);
});
