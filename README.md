# SendIt

Real-time messaging on the web and on Android, on one backend.

- **Web:** https://sendit-u1c7.onrender.com
- **Android:** [SendIt-2.0.apk](https://github.com/KarimAbdelnasser/SendIt/releases/download/v2.0/SendIt-2.0.apk)

The 2023 version of this project was a Socket.IO room demo: users lived in a JavaScript
array, messages were broadcast and never stored, and identity was a name typed into the
query string. SendIt 2.0 was the rebuild: accounts, stored conversations, delivery and
read state, media, and two clients against the same API. **SendIt 3.0** (this branch)
is the flagship modernization: a much bigger backend and a redesigned web client,
fully backward compatible with the 2.0 API and the Android client.

## What it does

- Email and password accounts with hashed passwords and JWT sessions; profile, avatar,
  about/bio, password change, account deletion.
- One-to-one and group conversations, member management, rename, leave.
- Text, photo and voice-note messages. Media lives in MongoDB GridFS, so it survives
  restarts on a host with no disk.
- Typing indicators, online and last-seen presence, unread counts.
- Per-message sent / delivered / read state. Anything sent while a recipient was
  offline is marked delivered when their socket reconnects.
- Day separators, message grouping, in-conversation search, people search by name,
  username or email.
- Web push notifications over VAPID (wired on send for offline members, respecting
  per-conversation mute). The Android client notifies while connected.

### New in 3.0 — messages

- **Reactions** — one per user per message, toggle/replace, aggregated counts, realtime.
- **Reply quotes** — a snapshot of the quoted message is stored at send time, so quotes
  survive edits and deletes of the original.
- **Edit** your own text messages within 15 minutes (edited label shown).
- **Delete for everyone** (soft-delete placeholder) or **delete for me**.
- **Forward** a message to another conversation (marked as forwarded).
- **Pin** messages in a conversation (pinned bar in the client), **star** messages
  per user with a Starred view.
- **Global message search** across all your conversations.

### New in 3.0 — conversations & privacy

- Per-user conversation state: **archive, mute** (with duration), **pin chat**,
  **mark as unread**, **clear chat** (hides history for you only). New messages
  un-archive the chat for recipients; pinned chats sort first.
- Privacy settings: hide **last seen**, hide **online** status, turn off
  **read receipts** — enforced server-side in presence, receipts and profile views.
- Cursor pagination for message history (`?cursor=`, `?before=` still works).

### New in 3.0 — web client ("Aurora Ink")

A from-scratch redesign, still vanilla JS with no build step: indigo→violet aurora
identity with teal live signals, separately designed light and dark themes, icon rail
(chats / starred / archived / settings), chat list with pinned section, filter chips,
drafts and global search, grouped bubbles with tails, reaction pills, context menus,
emoji picker, custom voice-note player with waveform and speed control, image
lightbox, info panel with shared media, settings with theme/language/privacy,
full English + Arabic UI with RTL layout, PWA with offline shell, and
micro-interactions throughout (message enter, typing dots, badge pop, skeletons).

### New in 3.0 — robustness

Security headers + CSP, `X-Request-Id` on every response and error body, structured
JSON request logs, in-memory rate limiting (auth 20/15 min/IP, sending 120/min/user),
consistent `{error, code?, requestId}` error shape, invalid IDs return 400/404 instead
of crashing, `/api/health/live` and `/api/health/ready`, graceful shutdown on
SIGTERM/SIGINT. No new runtime dependencies.

## API additions in 3.0

All require `Authorization: Bearer <token>`; all changes are additive.

| Method & path | Purpose |
| --- | --- |
| `POST /api/messages/:id/reactions` `{emoji}` | Toggle/replace my reaction |
| `PATCH /api/messages/:id` `{text}` | Edit own message (≤15 min) |
| `DELETE /api/messages/:id?scope=everyone\|me` | Delete for everyone (default) or for me |
| `POST /api/messages/:id/forward` `{conversationId}` | Forward into another conversation |
| `POST /api/messages/:id/pin` `{pinned?}` | Pin/unpin in its conversation |
| `POST /api/messages/:id/star` `{starred?}` | Star/unstar for me |
| `GET /api/messages/search?q=` | Search across my conversations |
| `GET /api/messages/starred` | My starred messages |
| `GET /api/conversations/:id/pinned` | Pinned messages in a conversation |
| `PATCH /api/conversations/:id/state` | `{archived, mutedUntil, pinned, markedUnread}` |
| `POST /api/conversations/:id/clear` | Clear history for me |
| `PATCH /api/users/me/settings` | `{lastSeen, online, readReceipts}` privacy |
| `GET /api/health/live` · `GET /api/health/ready` | Liveness / readiness |

Message wire format gained: `reactions[]`, `replyToMessage`, `editedAt`, `deleted`,
`forwarded`, `pinned`, `starred`. Conversation wire format gained
`state {archived, mutedUntil, pinned, markedUnread}`. Own user object gained `settings`.

Realtime events added: `message:reaction`, `message:edited`, `message:pinned`,
`conversation:updated` (existing events unchanged: `message:new`, `message:updated`,
`message:deleted`, `messages:delivered`, `conversation:new`, `conversation:read`,
`typing`, `presence`, `ready`).

## Architecture

```
server/                  Node 22, Express, Socket.IO, MongoDB (Mongoose)
  src/models/            User, Conversation, Message
  src/routes/            auth, users, conversations, messages, media, push
  src/realtime.js        socket auth, presence, typing, receipts, fan-out
  src/middleware.js      request ids, security headers, logging, rate limiting
  public/                web client, no build step
android/                 native Android client (no WebView), Java, minSdk 24, targetSdk 36
  app/src/main/java/app/sendit/
    Api.java             the whole HTTP surface, incl. 3.0 reactions/state/search
    Realtime.java        Socket.IO client (typing carries avatar, never a name)
    Theme.java           Aurora Ink tokens, light/dark/system
    ChatActivity.java    bubbles, reactions, replies, edit/delete, forward, pin/star
    ConversationsActivity.java  pinned/archived sections, search, chat actions
  app/src/test/java/app/sendit/ShotsTest.java   renders every screen to a PNG with no device
```

The database URI is assembled at runtime from `MONGODB_HOST`, `MONGODB_USER` and
`MONGODB_PASS`, so no credential ever exists as one string in the repo.

### Environment

| Variable | Purpose |
| --- | --- |
| `MONGODB_HOST` / `MONGODB_USER` / `MONGODB_PASS` | database connection, or set `MONGODB_URI` instead |
| `JWT_SECRET` | session signing key |
| `VAPID_PUBLIC_KEY` / `VAPID_PRIVATE_KEY` / `VAPID_SUBJECT` | web push; without them push is simply off |
| `PORT` | defaults to 8080 |

### Run it locally

```bash
cd server
npm install
MONGODB_URI=mongodb://127.0.0.1:27017/sendit npm start
# web client on http://localhost:8080
```

No local MongoDB? The smoke tests boot an in-memory one:

```bash
cd server
node smoke.js        # original API end-to-end against an in-memory MongoDB
node smoke-v3.js     # 3.0 features: reactions, edit, forward, state, privacy, pagination…
node verify-web.js   # two browsers: text, photo, voice note, typing, receipts, screenshots
node verify-live.js  # the same against the deployed site, then a reload to prove persistence
cd ../android
./gradlew :app:testDebugUnitTest   # renders the app screens to PNGs
./gradlew assembleDebug            # debug APK: app/build/outputs/apk/debug/
```

### Android release / Google Play

The Android app is native Java and Play-ready: targetSdk 36, minified release
build, HTTPS-only, adaptive icon, privacy/data-safety docs in `docs/play/`.
To build the signed AAB Play wants, create your upload key once and copy
`android/keystore.properties.example` to `android/keystore.properties`
(gitignored), then:

```bash
cd android
./gradlew bundleRelease   # app/build/outputs/bundle/release/app-release.aab
```

What only the account owner can do: pay the one-time US$25 developer fee,
identity verification, the store listing, and the 12-tester / 14-day closed
test for new personal accounts. `docs/play/console-steps.md` is the sequence.

## Deployment

`render.yaml` describes the web service: Node, free plan, `server/` as the root. Because
the service is created from the public repository URL, a push to `main` does not
auto-deploy; trigger a deploy from the Render dashboard.

The free instance sleeps after 15 minutes without traffic and can take up to a minute to
wake, so the first request of the day is slow.
