import { env, pipeline, Tensor } from "@huggingface/transformers";
import { languages } from "../lib/language.mjs";

env.allowLocalModels = false;
env.backends.onnx.wasm.numThreads = 1;
env.backends.onnx.wasm.wasmPaths = {
  mjs: new URL("./ort-wasm-simd-threaded.mjs", import.meta.url).href,
  wasm: new URL("./ort-wasm-simd-threaded.wasm", import.meta.url).href,
};
const supportedLanguages = Object.keys(languages).map((locale) => locale.split("-")[0]);

let transcriber;

self.onmessage = async ({ data: audio }) => {
  try {
    transcriber ??= pipeline("automatic-speech-recognition", "Xenova/whisper-small", {
      device: "wasm",
      dtype: "q8",
      revision: "2d67713f236afa48a18992566e7647f6ca848e13",
      progress_callback: ({ status }) => {
        if (status === "initiate") self.postMessage({ status: "loading" });
      },
    }).then((speech) => {
      // Keep the encoder state for generation after the language-token pass.
      speech.model.forward_params = [...speech.model.forward_params, "encoder_outputs"];
      return speech;
    }).catch((error) => {
      transcriber = undefined;
      throw error;
    });
    const { processor, model, tokenizer } = await transcriber;
    self.postMessage({ status: "decoding" });
    const { input_features } = await processor(audio);
    // Whisper predicts a language token directly after the transcript start token.
    const { decoder_start_token_id, lang_to_id } = model.generation_config;
    const prefix = new Tensor("int64", [BigInt(decoder_start_token_id)], [1, 1]);
    const { last_hidden_state } = await model.sessions.model.run({ input_features: input_features.ort_tensor });
    const encoder_outputs = new Tensor(last_hidden_state);
    const { logits, ...cache } = await model({ encoder_outputs, decoder_input_ids: prefix });
    const language = supportedLanguages.reduce((best, code) =>
      logits.data[lang_to_id[`<|${code}|>`]] > logits.data[lang_to_id[`<|${best}|>`]] ? code : best);
    logits.dispose();
    prefix.dispose();
    for (const tensor of Object.values(cache)) tensor.dispose?.();
    const tokenLimit = Math.min(160, Math.ceil(audio.length / 16000 * 14) + 12);
    const tokens = await model.generate({ inputs: input_features, encoder_outputs, language, task: "transcribe", max_new_tokens: tokenLimit });
    const [transcript] = tokenizer.batch_decode(tokens, { skip_special_tokens: true });
    tokens.dispose();
    input_features.dispose();
    encoder_outputs.dispose();
    self.postMessage({ status: "done", transcript: transcript.trim(), language });
  } catch (error) {
    self.postMessage({ status: "error", detail: error instanceof Error ? error.message : "Unknown speech engine error" });
  }
};
