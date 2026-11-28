# PashuMitra – Deployment Guide

Three deployables from one repo:

| Part | Folder | Host | Type |
|---|---|---|---|
| API + Socket.IO | `pashumitra_backend` | Render | Web Service (Node) |
| User app | `pashumitra_frontend` | Vercel | Static (Vite) |
| Admin panel | `admin-panel` | Vercel | Static (Vite) |

Order matters: **database → backend → frontends → wire CORS back to the backend**.

---

## 0. Before anything: rotate secrets

An old commit in git history contained `pashumitra_backend/.env`. Treat these as leaked and replace them:

1. **MongoDB Atlas** – Database Access → edit the user → new password (or create a new user, delete the old one).
2. **Cloudinary** – Settings → API Keys → generate a new key/secret.
3. **Email credentials** – if you used a Gmail app password (`EMAIL_PASS`), revoke it (Google Account → Security → App passwords). Email now goes through Brevo; create a new Brevo API key (see "Brevo setup" below).
4. **OpenCage** – dashboard → regenerate the API key.

Put the *new* values in your local `pashumitra_backend/.env` and in Render. Never commit `.env`.

When you create your personal repo, consider pushing a **fresh history** (see section 5) so old secrets don't travel with it.

---

## 1. MongoDB Atlas

1. Network Access → **Add IP Address → Allow access from anywhere (0.0.0.0/0)**. Render's free tier has no fixed outbound IP, so this is required. Security comes from the strong DB password.
   (Your cluster already has `0.0.0.0/0` in the IP Access List, so this is done.)
2. Use the **same `MONGO_URI` you use locally**. Your existing data (users, admins, orders, etc.) lives in the database named **`test`**, which is what you get when the URI has no database name after the host. Do **not** add `/pashumitra` to the URI, or the deployed app will connect to an empty database. URL-encode special characters in the password.

## 2. Backend on Render

1. Render → **New → Web Service** → connect your GitHub repo (your personal one).
2. Settings:
   - **Root Directory:** `pashumitra_backend`
   - **Runtime:** Node
   - **Build Command:** `npm install`
   - **Start Command:** `npm start`
   - **Health Check Path:** `/api/health`
   - Node version: add env `NODE_VERSION` = `22` (or 20+).
3. Environment variables:

| Key | Value |
|---|---|
| `NODE_ENV` | `production` |
| `MONGO_URI` | Atlas string from step 1 |
| `JWT_SECRET` | long random string: `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"` |
| `CORS_ORIGINS` | *(fill after step 3)* `https://your-app.vercel.app,https://your-admin.vercel.app` – no trailing slashes |
| `FRONTEND_URL` | `https://your-app.vercel.app` |
| `SOCKET_AUTH_REQUIRED` | `true` (frontends send the token) |
| `ADMIN_EMAIL` | email that receives contact-form mail and seeds the first admin |
| `ADMIN_PASSWORD` | strong password; used once to create the first admin if none exists |
| `BREVO_API_KEY` | Brevo v3 API key (see "Brevo setup" below) |
| `BREVO_SENDER_EMAIL` | sender address verified in Brevo (required) |
| `BREVO_SENDER_NAME` | display name, default `PashuMitra` |
| `CLOUDINARY_CLOUD_NAME` / `CLOUDINARY_API_KEY` / `CLOUDINARY_API_SECRET` | new Cloudinary credentials |
| `OPENCAGE_API_KEY` | new key |

4. Deploy. Open `https://<service>.onrender.com/api/health` → should return `{"status":"Server is running"...}`.

### Brevo setup (email)

Render's free tier blocks outbound SMTP ports, so the backend sends mail through Brevo's HTTPS API instead.

1. Create a free account at brevo.com.
2. **Senders & IP → Senders → Add a sender** – enter the email address you want mail to come from and verify it via the confirmation email.
3. **SMTP & API → API Keys → Generate a new API key** (v3) and copy it.
4. In Render → Environment, set `BREVO_API_KEY` (the key), `BREVO_SENDER_EMAIL` (the verified sender) and optionally `BREVO_SENDER_NAME`.

Notes:
- The free plan allows about 300 emails/day, plenty for password resets and contact-form mail.
- Until you authenticate a domain (SPF/DKIM) mail may land in spam; a verified single sender works fine for a demo.
- If `BREVO_API_KEY` is unset the backend falls back to SMTP (`EMAIL_USER`/`EMAIL_PASS`), which only works locally.

Notes:
- Free tier sleeps after ~15 min idle; first request takes ~30–60 s. For a demo, open the health URL a minute before presenting (or use a free uptime pinger).
- Existing admin accounts with plaintext passwords are upgraded to bcrypt automatically on their first successful login.
- If an admin already exists in your database, `ADMIN_PASSWORD` is ignored. Use your existing admin credentials.

## 3. Frontends on Vercel

Do this twice (user app, then admin panel). Vercel → **Add New → Project** → import the repo.

**User app**
- Root Directory: `pashumitra_frontend`
- Framework preset: Vite (build `npm run build`, output `dist`)
- Environment variable: `VITE_API_URL` = `https://<service>.onrender.com` (no trailing slash)

**Admin panel**
- Root Directory: `admin-panel`
- Framework preset: Vite
- Environment variable: `VITE_API_URL` = same Render URL

`vercel.json` in each folder already rewrites all paths to `index.html`, so deep links and refresh work.

`VITE_*` variables are baked in at build time: if you change one, **redeploy**.

## 4. Wire CORS back

Go to Render → backend → Environment → set `CORS_ORIGINS` to the two real Vercel URLs (comma-separated, exact origin, `https://`, no trailing slash). Save → it redeploys. Add any custom domain here too.

## 5. Your personal repo + push to both remotes

Current `origin` is the organization repo. To keep it and also push to your repo with one command:

```bash
git remote add personal https://github.com/<you>/<repo>.git
git remote set-url --add --push origin https://github.com/ProjectSGH/PashuMitra.git
git remote set-url --add --push origin https://github.com/<you>/<repo>.git
git remote -v      # origin should now list two (push) URLs
git push origin main   # pushes to both
```

If you want to avoid carrying the leaked `.env` history into your repo, instead create a fresh repo from a clean snapshot (loses history) and push only that to your personal remote. Rotating the secrets in section 0 makes the old history harmless either way.

## 6. Smoke test checklist

- [ ] `/api/health` returns 200
- [ ] Sign up Farmer, Doctor, Store; log in; refresh page stays logged in
- [ ] Admin login at the admin site; approve the Doctor/Store verification
- [ ] Doctor → create post/campaign; Farmer sees it
- [ ] Farmer → request consultation; Doctor receives it live (Socket.IO)
- [ ] Chat message delivery both ways
- [ ] Store → add medicine; Farmer → order; Store → approve/complete
- [ ] Upload a verification document (Cloudinary)
- [ ] Forgot-password email arrives
- [ ] Browser console shows no CORS errors

## Troubleshooting

- **CORS error in browser:** `CORS_ORIGINS` doesn't exactly match the frontend origin (scheme, no trailing slash).
- **Everything 401:** token missing/expired → log in again; check `JWT_SECRET` didn't change between deploys.
- **Login works locally but not deployed:** `VITE_API_URL` not set on Vercel, or you didn't redeploy after setting it.
- **Server exits at boot on Render:** missing `MONGO_URI` or `JWT_SECRET` (the logs say which), or Atlas network access not open.
- **Chat/notifications don't update live:** check `CORS_ORIGINS` and that Render is awake (websocket reconnects after a cold start).

---

## 7. Keep Render and MongoDB awake (automatic)

Free Render services sleep after ~15 minutes without traffic, and free Atlas clusters get paused after a long period with no connections. This repo includes `.github/workflows/keepalive.yml`, which calls `GET /api/keepalive` on your backend every 10 minutes. That endpoint pings MongoDB, so both stay active.

Setup (one time, in your personal repo on GitHub):
1. Repo → **Settings → Secrets and variables → Actions → Variables tab → New repository variable**
2. Name: `BACKEND_URL`, Value: `https://<your-service>.onrender.com` (no trailing slash)
3. **Actions** tab → "Keep services awake" → **Run workflow** once to confirm it shows HTTP 200.

Caveats:
- GitHub disables scheduled workflows after 60 days of no repository activity (a push, or clicking "Enable workflow" again, resets this). Scheduled runs can also be delayed a few minutes under load.
- Free Render allows ~750 instance-hours/month; one always-awake service fits (31 days = 744 h) but leaves no room for a second free service.
- Alternative or backup: a free uptime monitor (UptimeRobot / cron-job.org) hitting `https://<service>.onrender.com/api/keepalive` every 5-10 minutes.

## 8. Deploy from your personal repo: step order

1. Rotate the secrets (section 0).
2. `git push origin main` (pushes to both the org repo and `DHRUV-SHERE/PashuMitra`).
3. Render: New → Web Service → pick `DHRUV-SHERE/PashuMitra` → settings from section 2 → deploy → copy the `.onrender.com` URL.
4. Vercel: import `DHRUV-SHERE/PashuMitra` twice (roots `pashumitra_frontend` and `admin-panel`), set `VITE_API_URL` to the Render URL → deploy → copy both `.vercel.app` URLs.
5. Render → Environment: set `CORS_ORIGINS` (both Vercel URLs) and `FRONTEND_URL` → saves and redeploys.
6. GitHub repo variable `BACKEND_URL` (section 7).
7. Run the smoke test (section 6).
