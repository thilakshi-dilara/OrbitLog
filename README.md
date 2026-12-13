# OrbitLog

OrbitLog is a space-news journal for Android and iOS, built with Expo and React Native. It shows
the latest spaceflight news from the [Spaceflight News API v4](https://api.spaceflightnewsapi.net/v4/docs/).
You can search and filter stories, save favourites for offline reading, and add a personal note and
photo to each saved article.

## Screenshots

<table>
  <tr>
    <td align="center"><img src="docs/screenshots/login.png" width="230" alt="Login"><br><sub>Login</sub></td>
    <td align="center"><img src="docs/screenshots/home.png" width="230" alt="Home"><br><sub>Home</sub></td>
    <td align="center"><img src="docs/screenshots/details.png" width="230" alt="Details"><br><sub>Details</sub></td>
  </tr>
  <tr>
    <td align="center"><img src="docs/screenshots/favourites.png" width="230" alt="Favourites"><br><sub>Favourites</sub></td>
    <td align="center"><img src="docs/screenshots/journal.png" width="230" alt="Twist: writing a journal entry"><br><sub>Twist: writing a journal entry</sub></td>
    <td align="center"><img src="docs/screenshots/journal-details.png" width="230" alt="Twist: the entry on the details screen"><br><sub>Twist: the entry on the details screen</sub></td>
  </tr>
</table>

## My twist: the Mission journal

Every saved article can have its own **mission journal**: a personal note and a photo taken with the
camera or picked from the gallery.

- The entry appears on the article's details screen.
- You can search your notes from the Favourites tab.
- Entries work offline and survive app restarts.
- Each user's journal is private to them on that device.

How it works:

1. **Opening the editor.** Details → **Add note or photo** opens `EditJournalScreen`
   (`src/features/favourites/screens/`). The note has a 1000-character limit and a live counter.
   Photo changes are tracked as `keep`, `replace` or `remove` until you save.
2. **Getting a photo.** **Camera** and **Gallery** call `expo-image-picker`.
   - The app asks for permission first.
   - If permission is denied, an alert explains why and links to Settings.
3. **Keeping the photo.** The picker returns a temporary cache file. `persistPhoto` (`favourites/storage/photoStorage.ts`)
   copies it into the app's private document directory with `expo-file-system`, so the OS cannot delete it.
4. **Saving.** The `saveJournalEntry` thunk (`favourites/favouritesThunks.ts`):
   - stores the note, the photo URI and `journalUpdatedAt` on the `Favourite`;
   - writes the user's favourites list to AsyncStorage under `orbitlog.favourites.v1.<user>`;
   - updates Redux only after the write succeeds;
   - deletes the old photo file when you replace or remove a photo.
5. **Showing it.** The details screen reads the entry from Redux, so it updates as soon as you save.

## Architecture overview

```
UI (screens/components)
   │  useAppSelector / useAppDispatch / RTK Query hooks
   ▼
Redux store (src/store)
   ├─ auth slice ............ who is signed in (public profile only, never passwords or tokens)
   ├─ favourites slice ...... the signed-in user's saved articles and journal entries
   ├─ spaceflightApi ........ RTK Query: articles, infinite feed, search, news sites
   └─ authApi ............... RTK Query: DummyJSON login, /auth/me, token refresh
   │  thunks (authThunks, favouritesThunks)
   ▼
Storage / services
   ├─ SecureStore ........... tokens, session record, local accounts (hashed passwords)
   ├─ AsyncStorage .......... favourites per user, last-feed cache
   └─ FileSystem ............ journal photos
```

- **Navigation.** `RootNavigator` shows the Splash screen while the session restores. It then mounts
  either the Auth stack (Login, Register) or the App stack (bottom tabs Home, Explore, Favourites and
  Profile, plus Details and the journal editor).
  - Only one of the two flows is mounted at a time, so Back can't cross between them.
  - All route parameters are typed in `src/navigation/types.ts`.
- **Code is organised by feature.** Each folder in `src/features/*` holds its own API, slice, thunks,
  storage, hooks and screens. Shared UI lives in `src/shared`.

## State management choice

I chose **Redux Toolkit with RTK Query**.

- **Server state** (articles, search results, news sites) is handled by RTK Query. It provides
  caching, request deduplication, loading and error flags, and infinite queries for paging through the
  feed. Without it I would need hand-written `useEffect` fetching code on every screen.
- **Client state** (auth status and favourites) lives in two small slices.
  - Several screens read it: the Favourites tab badge, the bookmark buttons, Details and Profile.
  - Changes go through thunks, so every storage write is in one place and is tested.
- **Why not Context:** Context would re-render every consumer on each change.
- **Why not Zustand:** RTK Query already covers the API layer, so a second library would add little.
- **Bonus:** Redux DevTools and the serialisable-state checks helped catch bugs during development.

## Key decisions

1. **Local accounts with hashed passwords.**
   - DummyJSON can't actually create users, so registered accounts are stored on the device.
   - Each password is stored as PBKDF2-SHA256 with a random salt in SecureStore. No plain-text
     password is ever stored or logged.
   - Usernames and emails are also checked against DummyJSON users, so a demo username can't be taken over.
2. **2,000 PBKDF2 iterations.**
   - I measured 30,000 iterations at 24–30 s per sign-in on Hermes, which has no JIT.
   - SecureStore already encrypts the hash with hardware-backed keys, so I accepted the lower count.
   - Hashes are upgraded automatically after a successful sign-in. See *Security notes* below.
3. **Tokens stay with their provider.** DummyJSON tokens live in SecureStore and are only sent to
   `dummyjson.com`. The Spaceflight News API needs no authentication and never receives them.
4. **Offline first.**
   - Favourites store a full snapshot of each article.
   - The latest feed is cached, so Home shows something when offline.
   - Errors appear as banners without wiping content that is already loaded.
5. **Show only the current search's results.** The feed hook uses RTK Query's `currentData`, so Explore
   never shows an earlier search's results when a new search fails.
6. **Article content is never invented.** Details shows the summary from the API and a
   **Read full article** link to the publisher.

## Features

- **Authentication**
  - Sign in with a username or an email address.
  - Show/hide password, validation messages, a loading state and duplicate-submit protection.
  - **Register** creates a real account stored on the device:
    - The username and email must be unique, both on this device and among the DummyJSON demo users.
    - The form checks password strength and that both passwords match.
    - On success you return to Login with a confirmation message and your username filled in.
  - **Session**: the splash screen restores your session. **Log out** (on Profile and in the header) asks you to confirm, and Back cannot return to the app afterwards.
  - Accounts and favourites stay on the device after you log out.
- **Home**: a featured story, the latest articles with infinite scroll and pull-to-refresh, and a cached copy of the last feed for offline start-up.
- **Explore**: search as you type (debounced) and filter by news site.
- **Article details**: hero image, publish and updated dates, authors, the API summary, Read full article, Share and Save.
- **Favourites**: kept separately for each user and available offline, with search across titles and notes.
- **Mission journal**: a note of up to 1000 characters and a photo from the camera or gallery for each saved article. Photos are copied into app storage.
- **Profile**: account details, statistics and Log out.

## Tech stack

| Area | Library |
| --- | --- |
| App framework | Expo SDK 58, React Native 0.88, TypeScript |
| State and data fetching | Redux Toolkit 2 and RTK Query (including infinite queries) |
| Navigation | React Navigation 7 (native stack and bottom tabs), fully typed |
| Forms | React Hook Form and Zod |
| Storage | `expo-secure-store` (tokens and accounts), AsyncStorage (favourites and feed cache), `expo-file-system` (journal photos) |
| Media | `expo-image-picker` |
| Crypto | `@noble/hashes` (PBKDF2-SHA256) and `expo-crypto` (random salts and IDs) |
| UI | `expo-linear-gradient`, `@expo/vector-icons` |
| Quality | Jest (`jest-expo`), React Native Testing Library, ESLint (`eslint-config-expo`) |

## Getting started

Requirements: Node.js LTS, npm, and either Expo Go on a phone or an Android emulator.

```powershell
npm install
npm start            # starts Metro (expo start)
```

Then either:

- press `a` to open the app on a running Android emulator, or
- scan the QR code with Expo Go on your phone.

The phone must be on the same network as your computer.

### Demo login

| Username | Password |
| --- | --- |
| `emilys` | `emilyspass` |

This is the public [DummyJSON](https://dummyjson.com/docs/auth) demo account. Type it into the
Login screen to sign in. The app never signs in automatically. You can also register your own
device-local account from **Create account**.

## Scripts

```powershell
npm start              # Expo dev server
npm run android        # Expo dev server, opens Android
npm test               # Jest unit/component tests
npm run lint           # npx expo lint
npm run typecheck      # npx tsc --noEmit
```

## Project structure

```
src/
  app/App.tsx                 Providers (Redux, SafeArea, Navigation)
  navigation/                 Root / Auth / App stacks, bottom tabs, typed route params
  features/
    auth/                     Login, Register, session thunks, DummyJSON API, local accounts, hashing
    articles/                 Spaceflight News RTK Query API, feed hook, cards, details screen, cache
    home/ explore/ favourites/ profile/
  shared/                     Reusable components, hooks and utilities
  store/                      Redux store
  theme/                      Colour, spacing and typography tokens (space theme)
  tests/                      Jest tests
```

## Security notes

- **Passwords are never stored in plain text.**
  - Local accounts keep a PBKDF2-SHA256 hash with a random 16-byte salt per account, stored in SecureStore (Android Keystore / iOS Keychain).
  - Passwords never go into Redux, AsyncStorage or logs.
- **PBKDF2 uses 2,000 iterations.**
  - Hermes has no JIT, so pure-JS PBKDF2 costs about 0.8 ms per iteration on an Android emulator. 30,000 iterations took 24–30 seconds per sign-in.
  - The hash lives in hardware-backed encrypted storage, which is the main protection, so the lower count is an accepted trade-off.
  - Hashes made with other settings are upgraded automatically after the next correct sign-in.
  - In a production app with a server, hashing should happen on the server with a far higher work factor.
- **DummyJSON tokens** are kept in SecureStore and sent only to `dummyjson.com`, never to the Spaceflight News API.
- **Article text** comes only from the API. OrbitLog shows the API summary and links to the publisher's full story.

## Testing

```powershell
npx tsc --noEmit
npx expo lint
npm test -- --runInBand
```

The tests cover:

- validation rules
- session storage and restore
- local accounts and hashing, including hash upgrades
- the favourites reducer and storage
- Spaceflight API query building
- rendering of the article details screen

## Manual configuration

None. Neither API needs a key. Camera and photo-library permission texts are set in `app.json`
through the `expo-image-picker` config plugin.
