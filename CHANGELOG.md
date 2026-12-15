# Changelog

## 1.2.0

- Added native page-to-page View Transition API animations with a reduced-motion and browser-support fallback.
- Added keyboard shortcuts for Study Log search, quickly logging a session, and dismissing open panels.
- Made the Reduce motion setting functional and persistent, while preserving the operating system preference as the first-launch default.
- Updated progress bars to animate with transforms instead of width changes.
- Added restrained staggered entrances for session, task, subject and log rows.
- Refined focus-timer motion and keyboard focus feedback.
- Added GitHub Actions checks for TypeScript and the production build.
- Updated the README to match the tracked source layout, actual Google Fonts usage and automated checks.

## 1.0.0

- Finalized the MagicPath dashboard design as a responsive React + TypeScript application.
- Preserved the current CSS, typography, component styling, charts, sidebar and mobile navigation.
- Implemented persistent browser storage for study sessions, daily tasks, notes, goals, appearance and preferences.
- Added strict session validation, validated JSON backup import, export and confirmed deletion.
- Made Science inactivity and weekly-goal reminders independently dynamic.
- Made progress milestones reflect actual recorded study activity.
- Removed prototype-only actions that previously advertised unfinished subject/chapter creation.
- Added documented IAIB F1–F6 compliance and privacy notes.
