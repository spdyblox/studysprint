# StudySprint 1.1

A responsive, local-first study planner with a warm cream visual refresh, glossy StudySprint branding, mobile-first refinements and a first-load intro animation. Built for the IAIB 2026 StudySprint brief. It runs entirely in the browser: no account, server, database, API key or third-party runtime service is required.

## Run locally

```bash
npm install
npm run dev
```

Create a production build with `npm run build`; Vite writes the static site to `dist/`. The exported React and CSS source is bundled in `source-bundle.tar.gz` and restored automatically by `expand-source.mjs` before development, build or preview. The restored `src/` files are the normal editable source files. If a file uploader omits the archive, the script can also restore it from the optional text-safe files in `source-chunks/`.

## IAIB mandatory-feature checklist

| IAIB feature | StudySprint 1.0 implementation |
|---|---|
| **F1 · Add an entry** | Session form captures date, subject, topic, positive minutes, confidence (1–5), and study mode. It rejects blank or oversized topics, invalid calendar dates, future dates, unsupported subjects/modes, non-integer minutes, values outside 1–1,440 minutes, and confidence outside 1–5. |
| **F2 · Saved history** | All sessions are stored in browser `localStorage`, displayed newest first, and remain after refresh/reopening the same browser profile. |
| **F3 · Edit and delete** | Each saved record can be edited or deleted. Deletion requires confirmation. All dashboard calculations derive from the same session data and update after changes. |
| **F4 · Filter or search** | Study Log supports text search across subject, topic and mode, plus a subject/category filter. |
| **F5 · Goal and dashboard** | Weekly-hours goal is adjustable. Overview shows total minutes over the rolling 7 days, a daily activity chart, time by subject, lowest recorded average confidence, and weekly-goal progress. |
| **F6 · Smart alerts** | Science inactivity alert appears after three or more days without a Science session (or when none has been logged); a separate alert calculates the exact time remaining to the weekly target. Both recalculate from saved data. |

**Rolling week:** today and the six preceding calendar days, not Monday–Sunday. The app uses the device's local calendar date.

## Visual refresh 1.1

- Uses the supplied glossy StudySprint logo in the desktop sidebar, mobile header, sidebar footer, favicon and first-load intro.
- Warm cream gradient with a subtle grain texture and restrained blue/gold accents.
- Larger system sans-serif type using the native SF Pro stack where available, with sensible Windows/Android fallbacks.
- More generous mobile tap targets, safe-area-aware bottom navigation, larger headings and roomier content spacing.
- First-load logo reveal and page entrance motion; respects reduced-motion preferences.

## Additional features

- Responsive desktop and phone layouts with a compact mobile navigation bar.
- Study timer and focus/break timer.
- Daily task list, streaks, goals, subject insights and revision notes.
- Local JSON backup export/import.
- Optional dark appearance and exam countdown.
- Starter sample records are clearly labelled as fictional and can be removed. No real personal details are included.

## Data and privacy

All records and preferences are kept in this browser on this device using `localStorage`. There is no login or remote sync. Use **Settings → Export backup** before clearing browser data or changing devices. Import accepts StudySprint version 1 JSON backups.

Do not enter passwords, API keys, or sensitive personal information.

## Tools and libraries used

- **ChatGPT (OpenAI):** implementation assistance, requirements review and quality checks.
- **MagicPath:** original dashboard layout and UI design; its CSS and visual system are retained and refined.
- **React 19** and **React DOM:** interactive browser interface.
- **TypeScript:** source language and static typing.
- **Vite 6:** development server and production static build.
- **Node.js and npm:** local build tooling and package management.
- **Browser `localStorage`:** on-device persistence; no database or remote service.
- **GitHub:** public source repository and version history.
- **Vercel:** static hosting and production deployment.

No external runtime API, analytics, font CDN, authentication service or cloud database is used.

## Release notes

See [CHANGELOG.md](./CHANGELOG.md) for release notes.
