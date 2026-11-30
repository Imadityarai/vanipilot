# VaniPilot Round 2 submission

The supplied brief lists **30 November 2026, 11:59 p.m. IST** and one submission per team. Check the three mandatory items before using that submission.

## Verify the evaluator checkout

1. With Docker Desktop running, open PowerShell in a clean checkout and confirm `.env` is absent.
2. Run the evaluator’s command.

   ```powershell
   docker compose config
   docker compose up --build --wait
   (Invoke-WebRequest -Uri http://localhost:3000 -UseBasicParsing).StatusCode
   ```

3. Open localhost in a fresh browser profile. Look for VaniPilot and the **Offline demo** engine label. Try the browser mic if available, then replay **Stop an AutoPay** without it. Confirm the charge, complete the on-screen demo code and see **Revoked**. Repeat the flow after a reset with **Ruko** before entering the code. The charge should stay Active.
4. Run `docker compose down` when the check is complete.

## Public GitHub repository

Create an empty **public** repository under the team’s GitHub account. From this folder, initialize Git if needed and add the new repository as the remote. Verify the staged files before committing. [GitHub repository setup](https://docs.github.com/en/repositories/creating-and-managing-repositories/creating-a-new-repository)

```powershell
git init -b main
git add .
git status --short
git commit -m "Build VaniPilot Round 2 prototype"
git remote add origin https://github.com/YOUR-TEAM/YOUR-REPOSITORY.git
git push -u origin main
```

Open the repository in a signed-out browser and confirm the README, Docker configuration, lockfile and fixtures are visible. The YouTube video is delivered as a link on the submission form.

## YouTube and the pitch PDF

Upload the local demo MP4, or use the supplied script to record a live mic take. Keep it under **3 minutes**, choose **Unlisted** or **Public**, and check in a signed-out window that the video plays. Open the deck as a PDF and select text from the problem, audience, dependencies and launch slides. [YouTube visibility settings](https://support.google.com/youtube/answer/157177)

## Optional HTTPS live link

Build the same browser app as static files. From PowerShell:

```powershell
$env:VANIPILOT_STATIC = '1'
npm run build
Remove-Item Env:VANIPILOT_STATIC
```

Upload the generated `out` folder using Cloudflare Pages Direct Upload or your preferred HTTPS static host. Verify the published root and run an example from another device. Static hosting serves the offline evaluator mode. Model mode uses a Next.js server and a configured provider. The GitHub checkout with Docker remains the evaluator entry point. [Cloudflare Pages Direct Upload](https://developers.cloudflare.com/pages/get-started/direct-upload/)

## Before the one-time submission

- Public GitHub code link opens while signed out.
- Docker starts at port 3000 without keys and shows VaniPilot.
- YouTube link is playable while signed out and runs for at most three minutes.
- The five-slide pitch PDF contains selectable text.
- Any optional live link opens over HTTPS and shows the runnable demo.
