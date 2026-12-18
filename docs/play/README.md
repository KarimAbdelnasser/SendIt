# Play package for SendIt

Everything needed to publish, prepared but not submitted, nothing paid.

## Files
- `listing.md`: app name, short and full description, category, contact email, URLs, release notes. Paste field by field.
- `data-safety.md`: every Data safety answer, each traced to the code that causes it.
- `console-steps.md`: the console sequence in order, once the fee is paid, including the 14-day / 12-tester rule and the gaps to close first.
- `graphics/`: the exact sizes Play requires.
  - `icon-512.png`: 512x512
  - `feature-graphic-1024x500.png`: 1024x500
  - `phone-1-signin.png` ... `phone-5-photo.png`: 1080x1920 (9:16), rendered from the real 2.7 app by the Robolectric harness, not mocked up.

## Build artifacts
Built from `android/` at versionCode 8, versionName 2.7, compileSdk and targetSdk 36 (Play's requirement for new apps), minSdk 24, signed with the release keystore.

- AAB (the file Play wants): `SendIt-2.7.aab`, 2,967,150 bytes, sha256 `be5b90f3e8e91de4a4b486f09e78ba30cda595c7cffdb697c652045534ed8bcc`
- APK (sideload build for testers): `SendIt-2.7.apk`, 3,053,643 bytes, sha256 `c3e9326422405df51d82241b67c1d8f28448c01d9637dd1c5dc783c5f77fd8a1`
- Both are handed over as files, not committed to the repo, so the repo stays free of binaries. `release-notes.md` holds the same facts.

## URLs the listing depends on
- Privacy policy: https://sendit-u1c7.onrender.com/privacy (static HTML, no JavaScript)
- Account deletion: https://sendit-u1c7.onrender.com/account-deletion (static HTML, no JavaScript)

## Not done, on purpose
- Nothing was paid and nothing was submitted.
- Account deletion is in the app (Your account, at the bottom) and on the web; the web page is a documented route plus an email request, not an automated form.
- The server changes are not deployed yet: the live site runs the previous build, so blocking and reporting in the 2.7 app need a Render deploy first.
