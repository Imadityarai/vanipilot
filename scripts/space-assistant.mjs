import { createServer } from "node:http";
import { Readable } from "node:stream";
import { createSpaceAssistant } from "../lib/space-assistant.mjs";

const port = Number(process.env.VANIPILOT_SPACE_PORT ?? 8787);
if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error("Set a valid VANIPILOT_SPACE_PORT.");

const handle = createSpaceAssistant({
  origin: process.env.VANIPILOT_SPACE_ORIGIN,
  access: process.env.VANIPILOT_ASSISTANT_ACCESS_CODE,
  model: process.env.VANIPILOT_MODEL_ID,
});

const server = createServer({ requestTimeout: 15_000, headersTimeout: 10_000 }, async (incoming, outgoing) => {
  const controller = new AbortController();
  outgoing.once("close", () => { if (!outgoing.writableEnded) controller.abort(); });
  try {
    const method = incoming.method ?? "GET";
    const path = (incoming.url ?? "/").split("?")[0];
    const request = new Request(`http://127.0.0.1:${port}${path.startsWith("/") ? path : "/"}`, {
      method,
      headers: incoming.headers,
      signal: controller.signal,
      ...(method === "POST" ? { body: Readable.toWeb(incoming), duplex: "half" } : {}),
    });
    const response = await handle(request);
    if (outgoing.destroyed) return;
    const body = response.body ? Buffer.from(await response.arrayBuffer()) : null;
    outgoing.writeHead(response.status, Object.fromEntries(response.headers));
    outgoing.end(body);
  } catch {
    if (!outgoing.destroyed) outgoing.writeHead(500).end();
  }
});

server.listen(port, "127.0.0.1", () => console.log(`VaniPilot assistant listening at http://127.0.0.1:${port}/api/assistant`));
