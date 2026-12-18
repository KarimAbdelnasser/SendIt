# SendIt handover

Written 12 December 2026, updated 18 December 2026.

## Links

- **Live web app:** https://sendit-u1c7.onrender.com
- **Android APK (public, 2.0):** https://github.com/KarimAbdelnasser/SendIt/releases/download/v2.0/SendIt-2.0.apk
- **Repo:** https://github.com/KarimAbdelnasser/SendIt
- **Newest build (2.7, not on Play):** `SendIt-2.7.apk` and `SendIt-2.7.aab`, built 18 December 2026,
  signed with the same key as 2.5 (certificate SHA-256 `37ce38273052e94b23f48940b53b075115201e44edfac347bbe1d1b98bca282a`).
  Hashes in `docs/play/release-notes.md`.

## What it is

A real messaging product, not a demo. Two clients on one backend: a web app and a
native Android app. Real accounts, conversations stored in MongoDB, photos and voice
notes kept in GridFS, typing indicators, presence, delivery and read receipts, groups,
unread counts, in-conversation search and people search, blocking and reporting, and
notifications on both clients.

The 2023 version of the repo was a Socket.IO room demo with in-memory users and no
stored messages; that code was removed in a commit that says so, and the 2023 history
is still in the repo underneath the rebuild.

## What is verified

- **API**, against a real MongoDB: register, duplicate rejection, bad login, people
  search, direct conversation, send, read, unread counts, search, auth rejection,
  group creation (`server/smoke.js`).
- **Web client**, two accounts in two browsers: text, photo, voice note, typing,
  presence, read receipts, in-conversation search, profile, groups (`server/verify-web.js`).
- **Live site**, two accounts against Render and Atlas: message, photo and voice note
  crossing between two browsers, then a reload proving the thread came back from the
  database (`server/verify-live.js`).
- **Android**, compiled, signed release APK built, screens rendered from the real view
  tree by a Robolectric harness (`android/app/src/test/java/app/sendit/ShotsTest.java`).
  The conversation menu is also driven by a test that opens it, checks the three actions
  and completes a block against the stubbed API.
- **Blocking and reporting**, two real browsers against the real server
  (`server/verify-safety.js`): a report reaches the owner's queue with its reason and note,
  a block empties the blocker's conversation list and closes sending in both directions,
  and unblocking from the profile brings the thread back.

## What is not verified, or not done

- **The Android app has not been run on a physical device or emulator from this machine.**
  There is no KVM on the build machine. The screens are rendered from the real view tree by
  a Robolectric harness, the conversation menu is driven by a test that opens it and blocks
  a person, and the client speaks the same API the web client is verified against. The
  checks that remain are installing the APK, sending one message and seeing one
  notification arrive with the app closed.
- **Android push does not use Firebase Cloud Messaging.** Two attempts to create a Firebase
  project through the account both went through the whole wizard and left no project
  behind (`console.firebase.google.com/project/...` answers "The project does not exist or
  you do not have permission"), which looks like an account restriction rather than a
  mistake in the wizard. Instead the app keeps its socket open in a foreground service and
  posts the notification itself. That works without any Google project and it survives a
  restart; it shows one low-importance ongoing notification while the app is running, and
  the system can still stop the service under memory pressure. Web push over VAPID is the
  server-driven path and it is wired: a message to someone who is not connected is pushed.
- **The server is deployed.** Pushes to `main` auto-deploy on Render. On 18 December the
  live host was checked from outside: `/api/config` returns the VAPID public key,
  `/api/reports` answers 401 instead of 404, and two real accounts proved block, unblock,
  report and the closed review queue (`server/verify-live-safety.js`).
- **The app is not uploaded to Google Play.** That needs the $25 developer account. The
  signed AAB, listing copy, data safety answers, privacy policy, icon, feature graphic and
  five phone screenshots are ready in `docs/play/`.
- **The database credential is broader than it should be.** The Render environment holds
  the cluster admin user because Atlas refused to create a scoped user
  (`CMD_NOT_ALLOWED: createUser`). Rotate it to an `app_sendit` user with `readWrite` on the
  `sendit` database when the Atlas console will cooperate.

## Data residue on the live database

The device-test accounts (Mobile Check A, B and C) are still there on purpose: they are how
a device run signs in, and the vault holds their logins. Everything else the test runs
created has been deleted.

Two reports filed during testing name a Mobile Check L account that no longer exists. A
report outlives the account it names by design (see the privacy policy), and there is no
delete path for a report, so those rows stay in the operator queue pointing at a deleted
user. They are harmless; a future run should recognise them rather than treat them as a
bug.

## Operational notes

- **The free instance sleeps after 15 minutes without traffic and can take about a
  minute to wake.** The first request of the day will feel slow. That is the hosting
  plan, not a fault in the app.
- **Deploys are manual.** The service is created from the public repository URL, so a
  push to `main` does not redeploy on its own: use Manual Deploy in the Render dashboard.
- The database is an Atlas M0 free cluster shared with other projects; the app uses the
  `sendit` database. 512 MB total, so media will eventually need object storage.
- The Android signing keystore is **not** in the repo. `android/app/sendit-release.jks`
  signs the release build when present; without it the release build is unsigned.
