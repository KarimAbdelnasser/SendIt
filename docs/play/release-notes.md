# Release 2.7 artifacts

Built 18 December 2026 from the working tree at versionCode 8, versionName 2.7,
compileSdk 36, targetSdk 36, minSdk 24, signed with the release keystore
(certificate SHA-256 `37ce38273052e94b23f48940b53b075115201e44edfac347bbe1d1b98bca282a`,
the same key that signed 2.5 and 2.6).

| File | Size | SHA-256 |
| --- | --- | --- |
| `SendIt-2.7.aab` | 2,968,544 bytes | `bce745fc67281a5a4f8fa33eb38e7abccfd8cd6ccc1ac6574f9421d23e6338ed` |
| `SendIt-2.7.apk` | 3,055,035 bytes | `ddf3f1a4bd6ec4fae1bcad9fd4424c523f10604e207f0edf717acf31ade51094` |

Verified with the Android SDK tools: `aapt2 dump badging` reports
`versionCode='8' versionName='2.7'`, targetSdk 36, minSdk 24; `apksigner verify --print-certs`
reports the certificate above; `jarsigner -verify` reports the AAB as verified.

Permissions in the build: INTERNET, RECORD_AUDIO, POST_NOTIFICATIONS, FOREGROUND_SERVICE,
FOREGROUND_SERVICE_SPECIAL_USE, RECEIVE_BOOT_COMPLETED. No location, contacts, camera or
advertising permission.

A block, an unblock and a deleted account each say what happened in a dialog, because a
toast on a closing screen is a message nobody sees. A block is checked against the server
before the app says it worked: if the block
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
