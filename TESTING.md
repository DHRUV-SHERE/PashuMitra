# Testing

PashuMitra has three apps, each with its own tests. CI runs all of them on every push to `main` and on every pull request (`.github/workflows/ci.yml`).

## Run locally

| App | Command | Needs |
| --- | --- | --- |
| `pashumitra_backend` unit tests | `npm test` | Node 20.19+ (CI uses 22). No database, no network, no secrets. |
| `pashumitra_backend` integration tests | `npm run test:integration` | A MongoDB at `mongodb://127.0.0.1:27017` (override with `CI_MONGO_URI`). |
| `pashumitra_frontend` | `npm test` | `npm install` first. |
| `admin-panel` | `npm test` | `npm install` first. |

The backend scripts go through `tests/run.mjs`, which lists the test files explicitly because `node --test <directory>` behaves differently on Node 20 and Node 22+.

### Integration tests

`tests/integration/api.test.mjs` starts the real server (`node server.js`) on port 5099 with a throwaway database (`pashumitra_ci`), a seeded admin, `NODE_ENV=test` and fake secrets, then drives the API over HTTP and kills the server at the end. Test users get a unique per-run email, so re-running against a non-empty database is fine. Set `CI_SHOW_SERVER_LOG=1` to print the server output after the run. Never point `CI_MONGO_URI` at a real database.

Quick local MongoDB: `docker run --rm -p 27017:27017 mongo:7`.

Login is rate-limited to 10 attempts per 15 minutes per IP. The tests give each group its own `X-Forwarded-For` value (the server uses `trust proxy`), so they do not trip the limiter. If you re-run many times in a short window and see unexpected 429s, restart the test run (the limiter is in-memory and dies with the server).

## What CI runs

1. **backend**: `npm ci`, `node --check` on every `.js`/`.mjs`, unit tests, then integration tests against a `mongo:7` service container.
2. **frontend**: `npm ci`, `npm run lint` (non-blocking, existing lint debt; emits a warning annotation), `npm test`, `npm run build` (blocking; includes the SEO prerender postbuild that enforces title and description lengths).
3. **admin-panel**: same as frontend without the prerender step.

Jobs run in parallel, are capped at 10 minutes each, cancel superseded runs and only get `contents: read`. Dependabot opens weekly npm update PRs for the three folders (max 5 each, minor and patch grouped).

## What is covered

**Backend unit** (`tests/unit/`, 51 tests): JWT auth middleware (missing, garbage, wrong-secret, expired and `alg=none` tokens; `requireRole`, `requireSelfOrAdmin`, `requireParticipant`), medicine expiry parsing, request sanitizer (`$` and dotted keys, Express 5 read-only `req.query`), env validation and CORS origin parsing, email service with `axios.post` and nodemailer stubbed (Brevo URL, `api-key` header and payload; SMTP fallback; Brevo priority; HTML escaping), content helpers (paging, status computation, TTL guard, id validation).

**Backend integration** (`tests/integration/`): health and keepalive; security headers; CORS preflight (allowed vs evil origin); signup validation and duplicates for all three roles; login for all roles; no password hash in responses; NoSQL-injection payloads; login rate limit; admin login and authorization matrix (401 and 403 on admin, user and medicine routes); farmer cannot edit doctor content; doctor posts with likes and comments; campaigns (create, register, capacity, registrations with `farmerName`, attendance, cancel, history); medicine stock, order, approve (stock decrement), complete, cancel and store review with rating aggregate; consultation request, approve and complete; change password; admin suspend and reactivate; self-deactivation.

**Frontend** (`pashumitra_frontend`, 61 tests): `config/api.js` (token injection, 401 handling, public-endpoint exemptions), SEO route data (mirrors the prerender rules), form validators and the specialization list (checked against the backend enum), store expiry utils, `StarRating` rendering and interaction.

**Admin panel** (29 tests): `config/api.js` interceptors, `lib/utils.js` (error messages, CSV formula-injection guard, `useAsync`, `useTable`), shared `ui.jsx` components, `BarChart`.

## Bugs found by the tests (now fixed)

Writing the integration tests exposed three real application bugs. They were marked `todo` while open and are now regular tests that must pass:

- **Doctor review always 404'd** — `ReviewRoutes` looked up the Doctor profile by the consultation's `doctorId`, which is actually the doctor's User id. Fixed in `loadRef` and the `/pending` listing.
- **Suspended users kept access** — `protect` only verified the JWT. It now checks the account status (30 s cache, invalidated immediately on admin suspend/delete and self-deactivation), so a suspended, deactivated or deleted user is rejected with 401 on the next request.
- **Failed signup burned the email** — the User was created before the profile with no rollback. Signup now deletes the half-created User if the profile cannot be created. Signup also caps passwords at 128 characters.

## Not covered

- The integration tests could not be run on the machine they were written on (no MongoDB), so treat the first CI run as their real validation.
- Socket.io events, cron jobs (campaign, inventory, reminder), Cloudinary uploads and real email delivery.
- Multipart uploads with real files (posts are created without images), PDF/Excel export, password-reset code flow, chat, verification documents, community medicine orders, store-to-store transfers.
- Frontend pages and routing (only shared utilities and a few components are tested); no browser or end-to-end tests.
- Node 20 compatibility of the unit tests is by design but unverified; local runs were on Node 24 and CI uses Node 22.
