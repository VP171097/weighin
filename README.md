# Weighin

Weighin is a fast, installable weekly weight-loss tracker for the family. Each person has their own start date, starting weight, goal weight and plan pace. The app shows progress against the plan, kilograms lost, a projected goal date, an interactive planned-vs-actual chart and a weekly log.

**Live:** https://vp171097.github.io/weighin/

## Features

- Profile switcher in the top corner: pick a person (or Everyone) and the whole app follows them; add profiles from the same menu. Each device remembers its choice.
- Add, edit, reset or remove any number of people (up to 8), each with their own colour
- Three plan paces from the meal plan: gentle (~0.35 kg/week), standard (~0.55), stricter (~0.75), scaled to each person's start and goal
- Progress line with 4-week checkpoints, "ahead / behind plan", and a projected goal date at the current pace
- Interactive chart: hover or tap any week, toggle people on and off
- Weekly log with change, difference from plan, waist and notes
- **Steps** tab: log daily steps (type a total or tap +500 / +1,000), a progress ring against the day's target, streak, 7-day average and a 14-day chart. Targets rise with the plan pace: gentle 5,000 → 8,500, standard 7,500 → 11,000, stricter 10,000 → 12,500
- **Meals** tab for each pace (gentle, standard, stricter) with a food switch: **Both** (veg on Tue & Sat, non-veg at dinner), **Veg** (no meat or eggs) or **Non-veg** (mixed, any day). Today's meals by time, portions, rules and swaps
- **Workouts** tab for each pace with a **Gym / No gym** switch: weekly schedule with today highlighted, progression phases, home circuits or gym routines (knee-friendly machines for gentle, full body for standard, upper/lower split for stricter), stretches
- Installable on phones (PWA), works offline, loads from cache after the first visit
- Light and dark mode follow the device setting
- Optional sync across devices through a Cloudflare Worker + D1 database (free plan), protected by a PIN

## Tech stack

| Part | Tech |
| --- | --- |
| UI | React 19, TypeScript, Tailwind CSS v4 |
| Animation | Motion |
| Icons | Lucide |
| Build | Vite, vite-plugin-pwa (service worker + manifest) |
| Hosting | GitHub Pages, deployed by GitHub Actions on every push to `main` |
| Sync API | Cloudflare Worker + D1 (`worker/`) |

## Run locally

```bash
npm install
npm run dev        # http://localhost:5173/weighin/
npm run build      # production build in dist/
npm run preview    # serve the production build
```

## 1. Turn on GitHub Pages (once)

1. In the repo, go to **Settings → Pages**.
2. Under **Build and deployment → Source**, choose **GitHub Actions**.
3. Push to `main` (or re-run the "Deploy to GitHub Pages" workflow from the **Actions** tab). The site goes live at the address above in a minute or two.

Without sync, the app saves on the device you're using.

## 2. Set up sync with Cloudflare (optional, free)

You need a free Cloudflare account.

```bash
cd worker
npm install -g wrangler
wrangler login

# Create the database. Copy the database_id it prints into worker/wrangler.toml.
wrangler d1 create weight-tracker

# Create the table
wrangler d1 execute weight-tracker --remote --file=schema.sql

# Choose a long PIN (8+ characters). It's stored as a Cloudflare secret, never in the code.
wrangler secret put PIN

# Deploy. It prints your Worker URL, e.g. https://weight-tracker-api.<you>.workers.dev
wrangler deploy
```

Then, on each phone or laptop: open the app, tap the status badge at the top right ("On this device only"), paste the Worker URL and PIN, and tap **Save and connect**. Everyone using the same Worker URL and PIN sees the same data. The app refreshes every 30 seconds and when you return to it.

Data already saved on a device is not copied up when you connect, so connect before you start logging.

After pulling an update that changes `worker/`, run `wrangler deploy` again from the `worker` folder.

If you host the app at a different address, change `ALLOWED_ORIGIN` in `worker/wrangler.toml` and run `wrangler deploy` again.

### Free plan limits

D1's free plan allows 5 million row reads and 100,000 row writes a day and 500 MB per database, far more than a family logging weekly needs. See [D1 pricing](https://developers.cloudflare.com/d1/platform/pricing/) and [limits](https://developers.cloudflare.com/d1/platform/limits/).

## Data and privacy

- The repo holds only code. Your data lives in your Cloudflare D1 database (or in the browser, without sync).
- Anyone with the Worker URL **and** the PIN can read and change the data, so keep the PIN private.
- Back up anytime: `wrangler d1 export weight-tracker --remote --output=backup.sql`

## Project layout

```
src/
  App.tsx                 page layout
  lib/model.ts            plans, people, targets and projections
  lib/store.ts            document store (Cloudflare Worker or browser storage)
  lib/actions.ts          save / delete / reset / remove
  lib/plans-content.ts    meal and workout plans for each pace
  components/             profile menu, cards, progress line, forms, chart, log, meal plan, workouts, sync panel
worker/
  src/index.js            Cloudflare Worker API
  schema.sql              D1 table
  wrangler.toml           Worker + database config
.github/workflows/deploy.yml   build and deploy to GitHub Pages
```
