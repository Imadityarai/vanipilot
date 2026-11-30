import { copyFile, mkdir } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";

const root = new URL("../", import.meta.url);
const target = new URL("public/speech-runtime/", root);
const runtimeFiles = ["ort-wasm-simd-threaded.mjs", "ort-wasm-simd-threaded.wasm"];

await mkdir(target, { recursive: true });
await Promise.all([
  build({
    entryPoints: [fileURLToPath(new URL("app/speech-worker.mjs", root))],
    outfile: fileURLToPath(new URL("auto-speech.worker.js", target)),
    platform: "browser",
    format: "esm",
    bundle: true,
    minify: true,
    alias: { "onnxruntime-web/webgpu": "onnxruntime-web/wasm" },
  }),
  ...runtimeFiles.map((file) => copyFile(new URL(`node_modules/onnxruntime-web/dist/${file}`, root), new URL(file, target))),
]);
