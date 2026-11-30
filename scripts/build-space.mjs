import { spawnSync } from "node:child_process";
import { access, copyFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { httpsOrigin } from "../lib/space-assistant.mjs";

const root = new URL("../", import.meta.url);
const output = new URL("hf-space/", root);
const setting = process.env.VANIPILOT_SPACE_API_URL?.trim();
const assistantOrigin = setting ? httpsOrigin(setting) : null;
if (setting && !assistantOrigin) throw new Error("VANIPILOT_SPACE_API_URL must be an HTTPS origin without a path.");

if (!process.argv.includes("--config-only")) {
  await import("./prepare-speech.mjs");
  const build = spawnSync(process.execPath, ["node_modules/next/dist/bin/next", "build"], {
    cwd: fileURLToPath(root), stdio: "inherit",
    env: { ...process.env, VANIPILOT_STATIC: "1", VANIPILOT_SPACE_EXPORT: "1", VANIPILOT_STANDALONE: "0" },
  });
  if (build.error) throw build.error;
  if (build.status !== 0) process.exit(build.status ?? 1);
  await access(new URL("index.html", output));
  await copyFile(new URL("deployment/hugging-face/README.md", root), new URL("README.md", output));
} else {
  await access(new URL("index.html", output));
}

await writeFile(new URL("assistant-config.json", output), `${JSON.stringify({ assistantOrigin }, null, 2)}\n`);
console.log(`Hugging Face upload folder: ${fileURLToPath(output)}`);
