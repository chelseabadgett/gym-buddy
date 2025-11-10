## Local Development

```bash
npm install
npm run dev
```

Create a `.env.local` file with your Apps Script endpoint:

```
APP_SCRIPT_BASE=https://script.google.com/macros/s/XYZ/exec
APP_SCRIPT_KEY=your-secret-key
```

Only the API routes read these values, so the key never ships to the browser.

## Deployment (Vercel)

1. Push this repo to GitHub.
2. In Vercel, “Import Project” → pick the repo.
3. Under **Settings → Environment Variables**, add `APP_SCRIPT_BASE` and `APP_SCRIPT_KEY` with the same values you use locally.
4. Trigger a deploy (`npm run build` is executed automatically). The frontend calls the relative `/api/*` routes, which proxy to Google Apps Script on the server—no secret is exposed to users.

That’s it. Each redeploy will reuse the stored env vars, so you can rotate the key in one place without touching the client bundle.
