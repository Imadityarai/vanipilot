import { spawn } from "node:child_process";
import { randomBytes } from "node:crypto";
import { access } from "node:fs/promises";
import { createServer } from "node:http";
import { once } from "node:events";
import { basename, extname, resolve } from "node:path";
import { actionSchema, answerFormatInstruction, modelSchema } from "../lib/model-contract.mjs";

const directory = resolve("tmp/model-lab");
const recommended = resolve(directory, "qwen3-1.7b.gguf");
const lightweight = resolve(directory, "qwen3-0.6b.gguf");
const defaultCheckpoint = await access(recommended).then(() => recommended, () => lightweight);
const checkpoint = resolve(process.env.VANIPILOT_GGUF_PATH || defaultCheckpoint);
const modelId = process.env.VANIPILOT_MODEL_ID || `${basename(checkpoint, extname(checkpoint))}-local`;
const token = randomBytes(32).toString("base64url");
let llamaModule;
try {
  await access(checkpoint);
  llamaModule = await import("../tmp/model-lab/node_modules/node-llama-cpp/dist/index.js");
} catch {
  console.error("Install the optional local runtime and checkpoint using the README, or configure Ollama.");
  process.exit(1);
}

console.log(`Loading ${modelId} on CPU…`);
const { getLlama, LlamaChatSession } = llamaModule;
const llama = await getLlama({ gpu: false, logLevel: "error" });
const model = await llama.loadModel({ modelPath: checkpoint });
const context = await model.createContext({ contextSize: 4096 });
const sequence = context.getSequence();
const grammar = await llama.createGrammarForJsonSchema(modelSchema);
const actionGrammar = await llama.createGrammarForJsonSchema(actionSchema);
let busy = false;

const api = createServer({ requestTimeout: 10_000 }, async (request, response) => {
  const json = (status, body) => response.writeHead(status, { "Content-Type": "application/json" }).end(JSON.stringify(body));
  if (request.method !== "POST" || request.url !== "/v1/chat/completions") return json(404, {});
  if (request.headers.authorization !== `Bearer ${token}`) return json(401, {});
  if (busy) return json(429, {});
  const abort = new AbortController();
  response.on("close", () => { if (!response.writableEnded) abort.abort(); });
  busy = true;
  let session;
  try {
    const chunks = [];
    let size = 0;
    for await (const chunk of request) {
      size += chunk.length;
      if (size > 32_768) return json(413, {});
      chunks.push(chunk);
    }
    const { messages, model: requested, response_format: format } = JSON.parse(Buffer.concat(chunks).toString("utf8"));
    if (requested !== modelId || !Array.isArray(messages) || messages.length < 2 || messages.length > 6
      || messages[0]?.role !== "system" || messages.at(-1)?.role !== "user"
      || messages.some(({ content }) => typeof content !== "string")) return json(400, {});
    const answerOnly = format?.json_schema?.name === "vanipilot_answer";
    if (answerOnly) {
      messages[0].content = messages[0].content.replace(answerFormatInstruction, "Reply with the answer in plain text.");
    }
    session = new LlamaChatSession({ contextSequence: sequence, autoDisposeSequence: false });
    session.setChatHistory(messages.slice(0, -1).map(({ role, content }) =>
      role === "assistant" ? { type: "model", response: [content] } : { type: role, text: content }));
    const generated = await session.prompt(`${messages.at(-1).content}\n/no_think`, {
      ...(answerOnly ? { repeatPenalty: { penalty: 1.18, frequencyPenalty: 0.12 } }
        : { grammar: format?.json_schema?.name === "vanipilot_action" ? actionGrammar : grammar }),
      maxTokens: answerOnly ? 180 : 370,
      temperature: 0.1, signal: AbortSignal.any([abort.signal, AbortSignal.timeout(42_000)]),
    });
    const content = answerOnly
      ? JSON.stringify({ answer: generated.replace(/<think>[\s\S]*?<\/think>/gi, "").trim().slice(0, 1200) })
      : generated;
    return json(200, { choices: [{ message: { content } }] });
  } catch {
    if (!response.destroyed) json(502, {});
  } finally {
    session?.dispose();
    busy = false;
  }
});

api.listen(0, "127.0.0.1");
await once(api, "listening");
const command = process.argv.includes("--production") ? "start" : "dev";
const next = spawn(process.execPath, ["node_modules/next/dist/bin/next", command, "--hostname", "127.0.0.1"], {
  windowsHide: true,
  stdio: "inherit",
  env: {
    ...process.env,
    VANIPILOT_MODEL_PROVIDER: "openai",
    VANIPILOT_MODEL_BASE_URL: `http://127.0.0.1:${api.address().port}/v1`,
    VANIPILOT_MODEL_API_KEY: token,
    VANIPILOT_MODEL_ID: modelId,
  },
});
console.log("Local model loaded. Starting VaniPilot.");
let stopping = false;
function stop() {
  if (stopping) return;
  stopping = true;
  next.kill();
  api.closeAllConnections();
  api.close(() => { void context.dispose().finally(() => model.dispose()); });
}
process.once("SIGINT", stop);
process.once("SIGTERM", stop);
const [exitCode] = await once(next, "exit");
stop();
process.exitCode = exitCode ?? 0;
