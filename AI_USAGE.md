# AI Usage

This file explains how I used AI while building OrbitLog. The detailed, phase-by-phase record is in
[`docs/AI_CHANGELOG.md`](docs/AI_CHANGELOG.md).

> Sections marked **✍️ (student)** must be written by me in my own words. They describe my own review
> and decisions, so they must not be generated or invented.

## Tools used

| Tool | What I used it for |
| --- | --- |
| Claude Code (Anthropic), in the terminal | Scaffolding, feature code, tests, debugging on the Android emulator, documentation drafts |

## What the AI generated

- **Phase 1, project foundation:**
  - Jest, ESLint and TypeScript configuration
  - the feature-folder structure
  - the image-picker permission text in `app.json`
  - the `formatPublishedDate` utility and its test
- **Phase 2, authentication:**
  - theme tokens and the Redux store
  - DummyJSON auth with RTK Query, and SecureStore session storage
  - Login and Register screens with Zod validation
  - navigators and validation tests
- **Phase 3, features and QA:**
  - device-local accounts (PBKDF2 + salt in SecureStore)
  - the Spaceflight News API layer with RTK Query infinite queries
  - the Home, Explore, Details, Favourites, Mission journal and Profile screens
  - shared components and tests (54 passing)
  - the README draft
- **AI-run checks and testing:**
  - `tsc`, `expo lint` and Jest after changes
  - end-to-end checks on an Android emulator using screenshots

## Problems the AI found and fixed during testing

These came from running the app, not from reading the code:

1. **Login responses with tokens were cached in Redux.** RTK Query kept the whole login response,
   tokens included, in the store. Token saving was moved into the endpoint's `queryFn`, so only the
   public profile reaches Redux.
2. **Sign-in took over a minute.** PBKDF2 with 30,000 iterations is very slow in pure JS on Hermes,
   which has no JIT (about 0.8 ms per iteration). The count was lowered to 2,000, and older hashes are
   upgraded automatically after the next correct sign-in.
3. **Explore showed the previous search's results offline.** RTK Query's `data` keeps the last
   successful result. Switching to `currentData` fixed it.
4. **The Home refresh error was hidden at the bottom of the list.** It was moved to a banner at the top.
5. **The title overlapped the status bar** when scrolling on the details screen. A gradient strip was
   added behind the floating buttons.

## How I checked the AI's work ✍️ (student)

_Describe in your own words what you read, ran and tested yourself. For example: which files you
reviewed line by line, what you tested on your own phone, and whether you ran `npm test`._

## What I changed or corrected myself ✍️ (student)

_List the real changes you made to AI output and why. Only include corrections you actually made; the
same rows go in the last column of `docs/AI_CHANGELOG.md`._

## What I learned / reflection ✍️ (student)

_What you now understand that you did not before, for example how RTK Query caching, SecureStore or
password hashing work, and where AI was helpful or wrong._
