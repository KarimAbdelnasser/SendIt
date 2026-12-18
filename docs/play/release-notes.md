# Release 2.7 artifacts

Built 18 December 2026 from the working tree at versionCode 8, versionName 2.7,
compileSdk 36, targetSdk 36, minSdk 24, signed with the release keystore
(certificate SHA-256 `37ce38273052e94b23f48940b53b075115201e44edfac347bbe1d1b98bca282a`,
the same key that signed 2.5 and 2.6).

| File | Size | SHA-256 |
| --- | --- | --- |
| `SendIt-2.7.aab` | 2,967,656 bytes | `a92d0e5736687192eaa584d9f7858b634721dfdeb9d15ff27798b96f7d674b03` |
| `SendIt-2.7.apk` | 3,054,131 bytes | `553246fcd8a61450fb337e6c93e13a57a3c0bd31ed4b594d6886211a931caf43` |

Verified with the Android SDK tools: `aapt2 dump badging` reports
`versionCode='8' versionName='2.7'`, targetSdk 36, minSdk 24; `apksigner verify --print-certs`
reports the certificate above; `jarsigner -verify` reports the AAB as verified.

Permissions in the build: INTERNET, RECORD_AUDIO, POST_NOTIFICATIONS, FOREGROUND_SERVICE,
FOREGROUND_SERVICE_SPECIAL_USE, RECEIVE_BOOT_COMPLETED. No location, contacts, camera or
advertising permission.

A block is now checked against the server before the app says it worked: if the block
did not land, the thread stays open and a dialog says so, because a block that silently
fails leaves someone believing they are safe. A report gets a confirmation and appears
afterwards in Your account, under Your reports.

What changed from 2.5: notifications that work with the app closed (a foreground service
holding the message socket, because a Firebase project could not be created on the
account), blocking and reporting, a conversation menu with in-conversation search, group
creation from the new-message sheet, group info with rename and leave, and an account
screen with profile photo, name, username, bio, password change and account deletion.

Not verified here: the build has not been installed on a physical device or an emulator
from this machine (no KVM). Screens are rendered from the real view tree and the menu is
driven by a unit test; the install-and-send-one-message check remains.
