const sampleRate = 16_000;

export function speechDecoder() {
  let worker;

  function close() {
    worker?.terminate();
    worker = undefined;
  }

  function transcribe(audio, signal, progress) {
    return new Promise((resolve, reject) => {
      signal.throwIfAborted();
      worker ??= new Worker("/speech-runtime/auto-speech.worker.js", { type: "module" });
      const current = worker;
      const timeout = setTimeout(abort, 180_000);

      function complete(error, result) {
        clearTimeout(timeout);
        signal.removeEventListener("abort", abort);
        current.onmessage = null;
        current.onerror = null;
        if (error) reject(error);
        else resolve(result);
      }

      function abort() {
        close();
        complete(signal.reason ?? new Error("Speech recognition timed out"));
      }

      current.onmessage = ({ data }) => {
        if (data.status === "done") complete(null, data);
        else if (data.status === "error") complete(new Error(data.detail || "Speech recognition failed"));
        else progress(data.status);
      };
      current.onerror = ({ message }) => {
        close();
        complete(new Error(message || "Speech recognition did not start"));
      };
      signal.addEventListener("abort", abort, { once: true });
      try {
        current.postMessage(audio, [audio.buffer]);
      } catch (error) {
        complete(error);
      }
    });
  }

  return { transcribe, close };
}

export function recordUtterance({ listening, finishing, result, error }) {
  const controller = new AbortController();
  let stream;
  let context;
  let recorder;
  let timer;
  let finishingRequested = false;
  let speechFrames = 0;
  const chunks = [];

  function releaseMicrophone() {
    clearInterval(timer);
    stream?.getTracks().forEach((track) => track.stop());
  }

  function close() {
    controller.abort();
    if (recorder?.state === "recording") recorder.stop();
    releaseMicrophone();
    if (context && context.state !== "closed") void context.close().catch(() => {});
  }

  function finish() {
    if (recorder?.state !== "recording" || finishingRequested) return;
    finishingRequested = true;
    finishing();
    recorder.stop();
    releaseMicrophone();
  }

  async function decode() {
    try {
      if (controller.signal.aborted) return;
      if (speechFrames < 4 || !chunks.length) return result(null, controller.signal);
      const blob = new Blob(chunks, { type: recorder.mimeType });
      const decoded = await context.decodeAudioData(await blob.arrayBuffer());
      const resampler = new OfflineAudioContext(1, Math.ceil(decoded.duration * sampleRate), sampleRate);
      const source = resampler.createBufferSource();
      source.buffer = decoded;
      source.connect(resampler.destination);
      source.start();
      const audio = (await resampler.startRendering()).getChannelData(0);
      if (!controller.signal.aborted) await result(audio, controller.signal);
    } catch (failure) {
      if (!controller.signal.aborted) error(failure);
    } finally {
      if (context.state !== "closed") void context.close().catch(() => {});
    }
  }

  async function start() {
    try {
      context = new AudioContext();
      stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
      if (controller.signal.aborted) return releaseMicrophone();
      await context.resume();
      if (controller.signal.aborted) return;
      const analyser = context.createAnalyser();
      context.createMediaStreamSource(stream).connect(analyser);
      const samples = new Float32Array(analyser.fftSize);
      recorder = new MediaRecorder(stream);
      recorder.ondataavailable = ({ data }) => { if (data.size) chunks.push(data); };
      recorder.onstop = decode;
      recorder.onerror = () => { if (!controller.signal.aborted) error(new Error("Recording failed")); };
      const began = performance.now();
      let lastSpeech = began;
      recorder.start();
      listening();
      timer = setInterval(() => {
        analyser.getFloatTimeDomainData(samples);
        const rms = Math.sqrt(samples.reduce((sum, sample) => sum + sample ** 2, 0) / samples.length);
        const now = performance.now();
        if (rms >= 0.008) {
          lastSpeech = now;
          speechFrames += 1;
        }
        if (now - began >= 25_000 || (speechFrames >= 4 && now - lastSpeech >= 1900)
          || (speechFrames < 4 && now - began >= 8500)) finish();
      }, 50);
    } catch (failure) {
      if (!controller.signal.aborted) error(failure);
    }
  }

  return { start, finish, close };
}
