# UI audit tooling

Builds `docs/ui-audit`: a seeded local copy of the system, a screenshot of every page and state, and the catalogue pages that list them.

Local only: `seed.mjs` refuses anything but `http://localhost:<port>`.

## Run it

You need Node 20+, a Chromium that Playwright can drive (`npx playwright install chromium`, or an existing `~/Library/Caches/ms-playwright`), and `playwright-core` installed somewhere (it is not a project dependency):

```bash
AUDIT=/some/scratch/dir; mkdir -p $AUDIT/pw && (cd $AUDIT/pw && npm init -y && npm i playwright-core)

# 1. a clean local database and Worker (fake email prints sign-in codes to the log)
export PERSIST=$AUDIT/state
VITE_API=1 npx vite build
cd api && printf 'OTP_PEPPER=dev-only\nEMAIL_MODE=fake\n' > .dev.vars
npx wrangler d1 migrations apply warkah-kenang --local --persist-to $PERSIST
npx wrangler dev --local --port 8794 --persist-to $PERSIST > $AUDIT/dev.log 2>&1 &
cd ..

# 2. sample data
node scripts/ui-audit/seed.mjs http://localhost:8794 $AUDIT/dev.log $AUDIT/state.json

# 3. screenshots (all areas, or name some: public auth account staff dashboard tools guest)
export PW_DIR=$AUDIT/pw BASE=http://localhost:8794 OUT=$PWD/docs/ui-audit STATE=$AUDIT/state.json DEV_LOG=$AUDIT/dev.log TMP_DIR=$AUDIT
node scripts/ui-audit/capture.mjs

# 4. thumbnail sheets and the catalogue pages
node scripts/ui-audit/contact-sheets.mjs
node scripts/ui-audit/build-docs.mjs
```

Run `auth` against a database where its email addresses are new (it uses a fresh address each run, but needs the seeded data for the other areas). The capture prints `!! OVERFLOW` for any screen that scrolls sideways.

## Files

- `images.mjs`: draws the placeholder pictures and the sample frame overlay (pure Node).
- `seed.mjs`: signs in through the real flow, creates weddings, events, covers, themes, frames, memories, comments, reactions.
- `capture-core.mjs`, `capture.mjs`, `sections.mjs`: the browser setup and what to capture, area by area.
- `contact-sheets.mjs`, `build-docs.mjs`: thumbnails and catalogue pages from `manifest.json`.

The narrative pages (`README`, `01` to `05`) are written by hand and refer to screenshots by path; if an id changes, update the references.
