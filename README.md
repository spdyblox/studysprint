# StudySprint 1.2

A responsive, local-first study planner built for the IAIB 2026 StudySprint brief. Study records stay in the browser: no account, application server, database or API key is required. Optional web fonts are loaded from Google Fonts, with system font fallbacks.

## Run locally

```bash
npm install
npm run dev
```

Create a production build with `npm run build`; TypeScript is checked first, then Vite writes the static site to `dist/`. The application is built directly from the tracked files in `src/`; no archive extraction step is required.

## IAIB mandatory-feature checklist

| IAIB feature | StudySprint 1.2 implementation |
|---|---|
| **F1 · Add an entry** | Session form captures date, subject, topic, positive minutes, confidence (1–5), and study mode. It rejects blank or oversized topics, invalid calendar dates, future dates, unsupported subjects/modes, non-integer minutes, values outside 1–1,440 minutes, and confidence outside 1–5. |
| **F2 · Saved history** | All sessions are stored in browser `localStorage`, displayed newest first, and remain after refresh/reopening the same browser profile. |
| **F3 · Edit and delete** | Each saved record can be edited or deleted. Deletion requires confirmation. All dashboard calculations derive from the same session data and update after changes. |
| **F4 · Filter or search** | Study Log supports text search across subject, topic and mode, plus a subject/category filter. |
| **F5 · Goal and dashboard** | Weekly-hours goal is adjustable. Overview shows total minutes over the rolling 7 days, a daily activity chart, time by subject, lowest recorded average confidence, and weekly-goal progress. |
| **F6 · Smart alerts** | Science inactivity alert appears after three or more days without a Science session (or when none has been logged); a separate alert calculates the exact time remaining to the weekly target. Both recalculate from saved data. |

**Rolling week:** today and the six preceding calendar days, not Monday–Sunday. The app uses the device's local calendar date.

## Additional features

- Responsive desktop and phone layouts with a compact mobile navigation bar.
- Study timer and focus/break timer.
- Daily task list, streaks, goals, subject insights and revision notes.
- Local JSON backup export/import.
- Optional dark appearance, a persisted reduced-motion preference, and an exam countdown.
- Keyboard shortcuts: `Ctrl/⌘ + K` or `/` to open Study Log search, `N` to log a session, and `Esc` to close open panels.
- Smooth page transitions on browsers that support the View Transition API, with a CSS fallback on other browsers.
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
- **Browser APIs:** `localStorage` for on-device persistence, the View Transition API for supported route changes, and `matchMedia` for system motion preferences.
- **GitHub:** public source repository and version history.
- **Vercel:** static hosting and production deployment.
- **GitHub Actions:** automated TypeScript type-checking and Vite production-build checks for pushes and pull requests.

No external runtime API, analytics, authentication service or cloud database is used. The page currently loads DM Sans, Plus Jakarta Sans and JetBrains Mono from Google Fonts; system font fallbacks remain in place if that service is unavailable.

## Motion and accessibility

The workspace follows the operating system's reduced-motion preference by default. A separate **Settings → Reduce motion** switch lets each browser profile turn non-essential motion off; that preference is saved locally. Route transitions use the browser View Transition API when available and fall back to the regular page entrance animation otherwise.

Most interface movement uses transform and opacity rather than changing layout dimensions. This follows current browser performance guidance for keeping animations responsive, particularly on phones.

## Release notes

See [CHANGELOG.md](./CHANGELOG.md) for the 1.0.0 and 1.2.0 release summaries.
