# Weighin

Weighin is a fast, installable weekly weight-loss tracker for families. Everyone signs in with their **mobile number and a 6-digit PIN**, tracks weight against a plan that fits their pace, logs daily steps, and follows meal and workout plans built for Indian kitchens.

**Live:** https://vp171097.github.io/weighin/

## Features

- **Sign up / sign in** with first and last name, mobile number and a 6-digit PIN (plus a family code, so strangers can't create accounts)
- **Private by design:** an account sees only its own profiles. Every profile has its own phone + PIN login
- **Add profile** with two options:
  - **Create new:** the person's details plus their own phone and PIN (they can sign in on their own phone)
  - **Import profile:** add someone's existing profile by entering *their* phone and PIN
- **Home:** greeting, progress hero with a route of 4-week checkpoints, ahead/behind plan, projected goal date, and **Today** tiles (weigh-in due, steps with quick +1,000, next meal, today's workout)
- **Steps:** daily total, ring, streak, 7-day average, 14-day chart; targets rise with the pace
- **Meals:** gentle / standard / stricter paces × **Both / Veg / Non-veg**; personal calorie, protein and water targets from sex, height and birth year
- **Workouts:** each pace × **Gym / No gym**
- **Settings per profile:** details, change PIN, who can see it (remove everyone else), reset data, remove from account, delete
- **Quick log** floating + button on every page: weight (prefilled, big steppers), steps, water glasses, sleep
- **Today** tiles: weigh-in due, steps, water, sleep, next meal, today's workout; "due today" banner
- **Celebrations:** confetti and badges for checkpoints, goal, first kilos, step and water targets
- **Progress** tab: 15 badges, shareable weekly summary image, before/now (weight, waist, BMI), private on-device progress photos with a compare slider
- **Insights:** smoothed trend line on the chart; a coach card with personal hints when weight stalls for 2+ weeks
- **Reminders:** add a weekly weigh-in and daily steps & water reminder to the phone calendar (.ics)
- **Personal look:** profile colour and emoji avatar; light / dark / follow phone; **English / हिन्दी**
- Swipe the home card to switch profile, or pick a profile (or **Everyone**) in the top corner; installable PWA

## Security

- PINs are stored only as salted PBKDF2 hashes; phone numbers only as an HMAC (plus the last 4 digits to display).
- **5 wrong PINs lock that profile for 15 minutes**, for both sign-in and import, so 6-digit PINs can't be guessed.
- A wrong phone and a wrong PIN give the same answer, so nobody can find out which numbers have accounts.
- Sessions last 180 days and are stored hashed. Changing a PIN signs out that profile's other devices.
- The server checks access on every request: an account can only read or write profiles linked to it.

## Tech stack

React 19 · TypeScript · Tailwind CSS v4 · Motion · Lucide · Vite + PWA · GitHub Pages (Actions) · Cloudflare Worker + D1

## Run locally

```bash
npm install
npm run dev        # http://localhost:5173/weighin/
```
The app talks to the Worker at `src/lib/store.ts` → `API` (override with `VITE_API_URL`).

## Deploy

**Front end:** push to `main`; GitHub Actions builds and deploys to Pages (Settings → Pages → Source: GitHub Actions).

**Worker + database** (from the `worker` folder):

```bash
wrangler d1 execute weight-tracker --remote --file=schema.sql   # tables (safe to re-run)
wrangler secret put PIN            # the family code people enter at sign-up
wrangler secret put ADMIN_SECRET   # optional: lets you reset a forgotten PIN
wrangler deploy
```

Optional: `wrangler secret put HASH_SECRET` **before anyone signs up** to use your own secret for phone hashing. Never change it afterwards, or every login stops working. The family code (`PIN`) can be changed any time.

## Reset someone's forgotten PIN (admin)

There's no SMS, so PINs are reset by whoever runs the Worker (needs `ADMIN_SECRET`):

```bash
curl -X POST https://weight-tracker-api.vp171097.workers.dev/api/admin/reset-pin \
  -H "X-Admin: YOUR_ADMIN_SECRET" -H "Content-Type: application/json" \
  -d '{"phone":"9876543210","pin":"112233"}'
```
Then tell them the new PIN and ask them to change it in Settings.

## Data

D1 tables: `accounts` (logins), `sessions`, `account_profiles` (which account sees which profile), `pdocs` (profiles, settings, weigh-ins, steps). Back up anytime: `wrangler d1 export weight-tracker --remote --output=backup.sql`

## Project layout

```
src/
  App.tsx                    sign-in gate, pages, active profile
  lib/store.ts               API client + signed-in data store
  lib/model.ts               people, targets, projections, calories, step targets
  lib/plans-content.ts       meal and workout plans for every pace
  lib/actions.ts             save / reset / remove / delete / change PIN
  components/Auth.tsx        landing page: sign in / sign up
  components/Home.tsx        home hero, Today tiles, Everyone overview
  components/AddProfile.tsx  create new or import profile
  components/Settings.tsx    settings per profile
  components/…               chart, log, steps, meals, workouts, inputs
worker/
  src/index.js               Cloudflare Worker API
  schema.sql                 D1 tables
```
