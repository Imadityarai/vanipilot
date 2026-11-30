# VaniPilot

VaniPilot is a voice-first Android task simulator. It uses fictional sample data for bills, AutoPays, reminders, DigiLocker documents, WhatsApp contacts, and other phone tasks. It does not connect to real accounts or send real payments.

## Choose how to run it

### 1. Node.js and npm: local similarity mode

Install Node.js 22 or newer. From the project folder, run:

```powershell
npm ci
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). This is the default, key-free mode: VaniPilot uses its built-in similarity matcher for supported questions and handles supported demo actions locally. No Ollama service, API key, or Docker is needed.

For a production build, run `npm run build` and then `npm start`. Run the test suite with `npm test`.

### 2. Docker Compose: Ollama model mode

Install and start Docker Desktop. This Compose configuration starts both VaniPilot and Ollama, then downloads the default `qwen3:4b` model:

```powershell
docker compose -f docker-compose.yml -f docker-compose.model.yml up --build
```

Open [http://localhost:3000](http://localhost:3000) after the model has downloaded and started. The model data is stored in a Docker volume and can take several gigabytes; the first startup needs an internet connection. This mode requires enough memory and disk space to run the selected model.

To select a different Ollama model, set its model ID before starting Compose:

```powershell
$env:VANIPILOT_MODEL_ID = 'qwen3:1.7b'
docker compose -f docker-compose.yml -f docker-compose.model.yml up --build
```

Stop the containers with `Ctrl+C`, then run:

```powershell
docker compose -f docker-compose.yml -f docker-compose.model.yml down
```

The regular npm mode uses local similarity matching; Docker Compose uses Ollama. Ollama is not included in the Hugging Face Static Space deployment below.

## Try VaniPilot

- Ask **“List all pending AutoPays,” “Show pending bills,”** or **“What documents do I have in DigiLocker?”** to list matching sample records.
- Say **“Hi”** or **“Hello”** for an introduction.
- Try **“PhonePe mein 199 rupaye ka auto-pay band kar do”** to walk through the sample AutoPay approval. High-risk demo actions require approval and the displayed demo keypad code.
- Try **“Send 500 rupees to Rahul”** to simulate a transfer. No real money is sent.

English is selected by default. Choose another microphone language or **Auto-detect** in the app to use supported languages. Auto-detect downloads its speech model in the browser the first time it is used; microphone access requires localhost or HTTPS.

The similarity matcher works with supported wording and sample records; it is not a general-purpose language model. Ollama mode adds model-based answers and interpretation, but all tasks still operate on fictional demo data.

## How it works
[![Architecture diagram](https://gitdiagram.com/diagram-badge.svg)](https://gitdiagram.com/imadityarai/vanipilot?utm_source=readme&utm_medium=badge)
- Similarity mode matches questions to supported examples and reads from the current sample data.
- The intent parser, screen planner, and approval flow handle supported simulator actions. Unclear requests ask for clarification instead of guessing.
- Browser storage keeps demo changes and reminders. A visible browser tab is needed for reminder alerts.

## Deploy the similarity-based version to Hugging Face Spaces

This free deployment uses a **Static Space** and the built-in similarity mode. It does not require Docker, Ollama, a model API key, or a running server.

1. Create a **Public** Space and select the **Static** SDK: [Create a Hugging Face Space](https://huggingface.co/new-space). Find the Space repository name, shown as `USERNAME/SPACE`.
2. On your computer, install Node.js 22 or newer, open PowerShell in the VaniPilot project folder, and build the static site:

   ```powershell
   npm ci
   $env:VANIPILOT_SPACE_API_URL = ''
   npm run build:space
   ```

   The generated site is placed in the `hf-space` folder. Leave `VANIPILOT_SPACE_API_URL` empty so the Space uses only the built-in similarity mode.
3. Install the [Hugging Face CLI](https://huggingface.co/docs/huggingface_hub/guides/cli), create a write-access token in [Hugging Face settings](https://huggingface.co/settings/tokens), then authenticate and upload the generated folder:

   ```powershell
   hf auth login
   hf upload USERNAME/SPACE ./hf-space . --repo-type space
   ```

   Replace `USERNAME/SPACE` with your Space repository name. The token is only used to upload; do not put it in the project or the Space.
4. Open the Space’s direct `https://USERNAME-SPACE.hf.space` link and try listing pending bills, AutoPays, or DigiLocker documents. The Space uses fictional sample data in each visitor’s browser.

For more information, see the [Hugging Face Static Spaces guide](https://huggingface.co/docs/hub/spaces-sdks-static).
