# Scrapbook

Scrapbook is a browser-local personal journal for memories, collections, scrapbook pages, and visual stories. It uses React, TypeScript, Vite, Tailwind CSS, Framer Motion, and Lucide.

## Develop locally

Use Node.js 22.12 or later and npm. Install from the committed lockfile.

```sh
npm ci
npm run dev
```

Open the URL printed by Vite. **Sample journal** opens the read-only demo. **Sign up** creates a personal journal in the current browser.

```sh
npm run typecheck
npm run build
npm run preview
```

`npm run build` type-checks the app and creates a static site in `dist/`. Use `npm run preview` to inspect that build locally. Application code lives in `src/`. The bundled demo photos, font files, and font licenses live in `public/`.

## Vercel

| Project setting | Value |
| --- | --- |
| Framework preset | Vite |
| Root directory | Directory containing `package.json` |
| Node.js | 24.x, or 22.x at 22.12 or later |
| Install command | `npm ci` |
| Build command | `npm run build` |
| Output directory | `dist` |
| Environment variables | None required |

The app uses hash routes such as `/#/signup` and `/#/scrapbooks`. Opening or refreshing one requests the same root HTML file, and the browser resolves the fragment after the app loads. This setup requires no SPA rewrite in `vercel.json`. For another static host, publish the contents of `dist/` over HTTPS. Subfolder URLs need the trailing slash before the hash, for example `/scrapbook/#/signup`.

[Vercel's Vite configuration guide](https://vercel.com/docs/frameworks/frontend/vite)

## Environment and account safety

The frontend requires no API keys or backend. The included `.env.example` documents that setup. Vite exposes `VITE_*` values in the built client, so keep credentials out of frontend variables and source files.

Accounts and journal access are managed in the browser. The app stores password verifiers and separates journals by account ID, but anyone with access to the browser profile or its site storage can inspect or modify that data. These accounts provide local separation for a personal journal and have no server-side authentication or account recovery.

[Vite environment variable behavior](https://vite.dev/guide/env-and-mode)

## Browser storage

Account records, journal entries, settings, and book metadata use local storage. Uploaded scrapbook photos and covers up to 8 MB and scrapbook videos up to 24 MB use IndexedDB, keyed by account ID. Journal uploads have a 2 MB limit.

The public Sample Journal reads bundled fixtures. Existing personal journals upgrade to storage version 2 on their next successful save. Legacy loose pages appear together in **My first scrapbook**.

Data belongs to the browser profile and site origin. A Vercel preview URL, a custom domain, and localhost each have separate storage. Clearing site data, using private browsing, or losing the browser profile can erase journals and uploads. The app provides no automatic backup or cross-device sync.

See [the integration map](INTEGRATION.md) for the Anthology feature destinations.

## Sample photography

- [Big Sur bridge by Rodrigo Kammer](https://unsplash.com/photos/bixby-creek-bridge-on-a-sunny-day-a1Z70U_3qaI)
- [Big Sur cliffs by Bradley Lembach](https://unsplash.com/photos/a-view-of-the-ocean-from-a-rocky-cliff-dXNupvcG1aw)
- [Coffee and book by Heriberto Murrieta](https://unsplash.com/photos/a-cup-of-coffee-and-an-open-book-on-a-table-xG75N_6yTpM)
- [Joshua Tree at dusk by Macy Taylor](https://unsplash.com/@macytaylorcreative)
