# AI Change Log

A running record of what AI (Claude Code) generated in each phase, and of what I (the student)
reviewed, corrected or changed afterwards. It is the source for the "corrections" section of `AI_USAGE.md`.

Only record corrections I actually made. Do not fill this in with invented examples.

| Date | Phase | What AI generated | What I reviewed / changed and why |
| ---- | ----- | ----------------- | --------------------------------- |
| 2026-12-12 | 1 – Project foundation | Jest/ESLint/TypeScript configuration, `src/` feature folders, image-picker permission text in `app.json`, `formatPublishedDate` util and test | _To fill in after review_ |
| 2026-12-13 | 2 – Authentication | Theme tokens, Redux store, DummyJSON auth via RTK Query (login, `/auth/me`, refresh, simulated register), SecureStore session storage, session restore/logout thunks, Login/Register screens with zod validation, auth/app navigators, shared form components, validation and session tests. Claude's own test caught RTK Query caching the login response (with tokens) in Redux; it moved token saving into the endpoint `queryFn` so only the public profile reaches Redux. | _To fill in after review_ |
| 2026-12-13 | 3 – Features, fixes and QA | Device-local accounts (PBKDF2-SHA256 + random salt in SecureStore, uniqueness checks against local and DummyJSON users, rehash-on-login), registration → Login success flow, logout confirmation, Spaceflight News API v4 via RTK Query infinite queries, Home / Explore / Article details / Favourites (per user, offline) / Mission journal (note + camera/gallery photo) / Profile screens, space-theme components, README, and new tests (54 passing). Fixes found during emulator testing: PBKDF2 lowered from 30k to 2k iterations after measuring 24–30 s sign-ins on Hermes; Explore showing the previous query's results offline (switched to RTK `currentData`); Home refresh error hidden in the list footer (moved to a header banner); article title overlapping the status bar on scroll (added a gradient scrim). | _To fill in after review_ |
