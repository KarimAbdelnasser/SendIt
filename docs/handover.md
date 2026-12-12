# SendIt handover

Written 12 December 2026.

## Links

- **Live web app:** https://sendit-u1c7.onrender.com
- **Android APK:** https://github.com/KarimAbdelnasser/SendIt/releases/download/v2.0/SendIt-2.0.apk
- **APK sha256:** `427bbc4c5b7df4d5a411448342edc9cd3f3208822e2995eeb6ae561d5af0b270` (3,040,467 bytes)
- **Repo:** https://github.com/KarimAbdelnasser/SendIt
- **Release page:** https://github.com/KarimAbdelnasser/SendIt/releases/tag/v2.0

## What it is

A real messaging product, not a demo. Two clients on one backend: a web app and a
native Android app. Real accounts, conversations stored in MongoDB, photos and voice
notes kept in GridFS, typing indicators, presence, delivery and read receipts, groups,
unread counts, in-conversation search and people search.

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

## What is not verified, or not done

- **The Android app has not been run on a physical device or emulator.** There is no
  KVM on the build machine, so the screens are rendered from the view tree and the
  client's protocol code is exercised through the same API the web client uses, but the
  app itself has not been driven. Installing the APK and sending one message is the
  check that remains.
- **Android push is not implemented.** Web push works over VAPID. Android needs Firebase
  Cloud Messaging: a Firebase project, `google-services.json` in `android/app/`, the
  Firebase SDK in the client, and a service-account key on the server so the send path
  can call FCM HTTP v1. Until then the Android app shows a notification only while its
  socket is connected.

  Two attempts to create the Firebase project through Karim's Google account both went
  through the whole wizard (name, terms accepted, Google Analytics terms accepted, Create
  project enabled) and then left no project behind: `console.firebase.google.com/project/...`
  answers "The project does not exist or you do not have permission". That is worth
  checking from his own browser before trying again, because it looks like an account or
  organization restriction rather than a mistake in the wizard. The rest of the push work
  is small once a project exists.
- **The app is not uploaded to Google Play.** That needs the $25 developer account.
  Listing copy, privacy policy, icon, feature graphic and screenshots are ready in
  `docs/play-listing.md` and `assets/`.
- **The database credential is broader than it should be.** The Render environment holds
  the cluster admin user because Atlas refused to create a scoped user
  (`CMD_NOT_ALLOWED: createUser`). Rotate it to an `app_sendit` user with `readWrite` on
  the `sendit` database when the Atlas console will cooperate.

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
