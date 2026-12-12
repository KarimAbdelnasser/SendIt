# Data safety form: answers traced to the code

Each answer below is what the code actually does. Where it says "code", the file is named.

## Does your app collect or share any of the required user data types?
Yes, it collects. It does **not** share data with third parties: there is no analytics, no advertising SDK and no third-party service that receives user data. Media and messages stay in the app's own database (`server/src/routes/messages.js`, `server/src/routes/media.js`).

## Data types collected

| Play data type | Collected | Why | Optional? | Where in the code |
| --- | --- | --- | --- | --- |
| Email address | Yes | Account management, sign-in | Required | `User.email`, `routes/auth.js` |
| Name (display name) | Yes | Profile, shown to people you message | Required | `User.displayName` |
| User IDs (username) | Yes | Finding people, profile | Required | `User.username`, `routes/users.js` search |
| Photos | Yes | User content: photos you send as messages, and your avatar | Optional | `routes/media.js` (GridFS), `Message.media` |
| Audio (voice notes) | Yes | User content: voice messages you record | Optional | `ChatActivity` recorder, `routes/media.js` |
| Messages (other in-app content) | Yes | App functionality: the text you send | Optional | `Message.text` |
| Approximate location | No | Not requested; no location permission in the manifest | | `AndroidManifest.xml` |
| Precise location | No | Same | | |
| Personal info: address, phone, race, religion, sexual orientation, political views | No | Never asked for | | |
| Financial info | No | No purchases inside the app | | |
| Health and fitness | No | | | |
| Contacts | No | The app never reads the address book | | |
| Calendar | No | | | |
| App activity, in-app search history | No third-party collection | Chat and message search run on the server against your own conversations and are not retained separately | | `routes/conversations.js`, `routes/messages.js` search |
| Other user-generated content (reactions, replies, pins, stars) | Yes | App functionality: attached to the messages you interact with | Optional | `Message.reactions`, `replySnapshot`, `pinned`, `starredBy` |
| Web browsing history | No | | | |
| App diagnostics, crash logs | No | No crash reporting SDK is included | | `android/app/build.gradle` dependencies |
| Device or other IDs | No | No advertising ID, no device identifier is read or stored | | |

## Is all data encrypted in transit?
Yes. The app talks to the server over HTTPS and the socket runs over WSS; the server is served by Render with TLS. There is no plain-HTTP endpoint in production, and the Android app refuses cleartext traffic entirely (`network_security_config.xml`, `usesCleartextTraffic=false`).

## Permissions the Android app declares
- `INTERNET`: talk to the server.
- `RECORD_AUDIO`: voice notes, only while recording.
- Photos use the system photo picker, which needs no permission. There is no notifications permission (no push yet), no location, no contacts.

## Do you provide a way for users to request that their data be deleted?
Yes.
- In the app and on the web: profile, "Delete my account". It deletes the account, its direct conversations and their messages, and empties the content of messages left in groups (`routes/users.js`, `DELETE /api/users/me`).
- Public web page: https://sendit-u1c7.onrender.com/account-deletion

## Data retention
Data is kept until the account is deleted. There is no separate retention period and no archive.

## Children
The app is not directed at children under 13. The listing is rated for everyone but the target audience is 13+.

## Security practices
- Passwords are stored as bcrypt hashes, never in plain text (`server/src/auth.js`).
- Sessions are signed JWTs; there is no password in the token.
- Every conversation request checks membership before returning messages (`routes/conversations.js`, `routes/messages.js`).
- Media is only served to a signed-in user (`routes/media.js`).
