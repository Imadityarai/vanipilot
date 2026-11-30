# VaniPilot

> “PhonePe mein 199 rupaye ka auto-pay band kar do.”
>
> *Stop my ₹199 AutoPay on PhonePe.*

Someone who recognizes a charge on their statement may still need help finding the setting that stops it. VaniPilot lets them describe the task in their own words, hear which charge they found, and decide whether to go ahead. Built for the hackathon’s **Everyday access for all** theme, the prototype runs an Android-style phone simulator in the browser. Every account and transaction is fictional.

**[Try the live app](https://vanipilot.vercel.app)** · [Read the pitch deck (PDF)](output/pdf/VaniPilot-Round-2-Pitch.pdf) · [Run with Docker](#run-with-docker)

## Try the ₹199 AutoPay flow

1. Open the live app, choose **Tap to speak**, and say the sentence above. Select **Stop an AutoPay** to try the same transcript without a microphone.
2. Check the review screen for **JioCinema · ₹199 monthly**. Approve the request and enter the displayed demo code on the simulator keypad.
3. Ask **“List all pending AutoPays.”** JioCinema should be absent from the active list. The other sample mandates should still be active.

**Try the ambiguous version.** Say “PhonePe par 299 ka autopay band karo.” Both Disney+ Hotstar and Zomato Gold have a ₹299 AutoPay. VaniPilot asks which one you mean. Say **“Ruko”** to stop before either record changes.

![VaniPilot after a user stopped a voice request to cancel a Rajdhani Express ticket. The simulated booking is still confirmed.](docs/vanipilot-preview.png)

## More things to ask

| Say or type | What to look for |
| --- | --- |
| “Show pending bills.” | On a fresh session, the list shows BSES Rajdhani Power and ₹1,420 due. |
| “What documents do I have in DigiLocker?” | The assistant reads the document names from your sample locker. |
| “Set a reminder tomorrow about taking medicine at 6 AM.” | Check the saved title, date, and time. Keep the tab visible for the alert. |
| “Send 500 rupees to Rahul.” | Review the recipient and amount in the simulated transfer. |

The microphone starts in English. Choose Hindi/Hinglish, Marathi, Tamil, Telugu, Bengali, Kannada, or **Auto-detect** for multilingual input. Auto-detect downloads a speech model on first use. Microphone access requires HTTPS or localhost. **Type or dictate** also accepts keyboard input and Wispr Flow dictation.

## How it works

Spoken and typed requests enter the same controller. For a question about records, the local similarity matcher compares the wording with supported examples and reads the answer from the browser’s current sample data. For an action, the intent parser identifies the task and the screen planner navigates the simulated phone. Approval happens before a sensitive change is saved.

The default experience works without a model API key. The optional Ollama configuration adds model-based interpretation and answers. Demo changes and reminders are stored in each visitor’s browser.

[![Architecture diagram](https://gitdiagram.com/diagram-badge.svg)](https://gitdiagram.com/imadityarai/vanipilot?utm_source=readme&utm_medium=badge)

[![VaniPilot architecture showing speech capture, request matching, optional Ollama inference, and simulator storage](docs/architecture.png)](docs/architecture.png)

## Run with Docker

From the project root with Docker running, start the same key-free mode used for the walkthrough.

```powershell
docker compose up --build
```

Open [localhost:3000](http://localhost:3000). The default configuration starts without a `.env` file or an Ollama download. Press Ctrl+C and run `docker compose down` to stop it.

### Local development with Node.js

Install Node.js 22 or newer. From the project folder, run:

```powershell
npm ci
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). This is the default, key-free mode: VaniPilot uses its built-in similarity matcher for supported questions and handles supported demo actions locally. No Ollama service, API key, or Docker is needed.

For a production build, run `npm run build` and then `npm start`. Run the test suite with `npm test`.

### Optional Ollama model with Docker Compose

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

## Deploy to Hugging Face Spaces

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
