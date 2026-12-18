# SendIt

Real-time messaging on the web and on Android, on one backend.

- **Web:** https://sendit-u1c7.onrender.com
- **Android:** [SendIt-2.0.apk](https://github.com/KarimAbdelnasser/SendIt/releases/download/v2.0/SendIt-2.0.apk)

The 2023 version of this project was a Socket.IO room demo: users lived in a JavaScript
array, messages were broadcast and never stored, and identity was a name typed into the
query string. This is the rebuild: accounts, stored conversations, delivery and read
state, media, and two clients against the same API.

## What it does

- Email and password accounts with hashed passwords and JWT sessions; profile, avatar, password change, account deletion.
- One-to-one and group conversations, member management, rename, leave.
- Text, photo and voice-note messages. Media lives in MongoDB GridFS, so it survives restarts on a host with no disk.
- Typing indicators, online and last-seen presence, unread counts.
- Per-message sent / delivered / read state. Anything sent while a recipient was offline is marked delivered when their socket reconnects.
- Day separators, message grouping, in-conversation search, people search by name, username or email.
- Notifications: web push over VAPID, and on Android a background connection that turns a new message into a notification while the app is closed.
- Blocking and reporting. Blocking stops direct messages in both directions and hides the thread; a report is stored with its reason and note for the person who runs the app to review.

## Architecture

```
server/                  Node 22, Express, Socket.IO, MongoDB (Mongoose)
  src/models/            User, Conversation, Message, Report
  src/routes/            auth, users, conversations, messages, media, push, reports
  src/realtime.js        socket auth, presence, typing, receipts, fan-out
  public/                web client, no build step
android/                 native Android client, Java, minSdk 24
  app/src/main/java/app/sendit/
    Api.java             the whole HTTP surface
    Realtime.java        Socket.IO client
    ChatActivity.java    messages, grouping, photo and voice capture, search, block, report
    AccountActivity.java profile, photo, password, blocked people, delete account
    PushService.java     keeps the socket open so a closed app still notifies
  app/src/test/java/app/sendit/ShotsTest.java   renders every screen to a PNG with no device
```

The database URI is assembled at runtime from `MONGODB_HOST`, `MONGODB_USER` and
`MONGODB_PASS`, so no credential ever exists as one string in the repo.

### Notifications

The web client subscribes to push and the server sends to it when a message arrives for
someone who is not connected. Android does not use Firebase Cloud Messaging: creating a
Firebase project on the account has failed twice, so the app keeps its own socket open in
a foreground service (`PushService`) and posts the notification itself. That works with no
Google project, and it is the reason the app shows one low-importance ongoing notification
while it is running. If a Firebase project ever exists, `server/src/routes/push.js` is the
single place a send path would be added.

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

### Tests

```bash
cd server
node smoke.js        # API end to end against an in-memory MongoDB
node verify-web.js   # two browsers: text, photo, voice note, typing, receipts, screenshots
node verify-live.js  # the same against the deployed site, then a reload to prove persistence
node verify-safety.js # two browsers: report a conversation, block a person, unblock from the profile
cd ../android
./gradlew :app:testDebugUnitTest   # renders the app screens to PNGs
```

## Deployment

`render.yaml` describes the web service: Node, free plan, `server/` as the root. Because
the service is created from the public repository URL, a push to `main` does not
auto-deploy; trigger a deploy from the Render dashboard.

The free instance sleeps after 15 minutes without traffic and can take up to a minute to
wake, so the first request of the day is slow.
