# Play package for SendIt

Everything needed to publish, prepared but not submitted, nothing paid.

## Files
- `listing.md`: app name, short and full description, category, contact email, URLs, release notes. Paste field by field.
- `data-safety.md`: every Data safety answer, each traced to the code that causes it.
- `console-steps.md`: the console sequence in order, once the fee is paid, including the 14-day / 12-tester rule and the gaps to close first.
- `graphics/`: the exact sizes Play requires.
  - `icon-512.png`: 512x512
  - `feature-graphic-1024x500.png`: 1024x500
  - `phone-1-signin.png` ... `phone-5-photo.png`: 1080x1920 (9:16), rendered from the real app by the Robolectric harness, not mocked up.

## Build artifacts
Built from `android/` at versionCode 2, versionName 2.1, compileSdk and targetSdk 36 (Play's requirement for new apps), minSdk 24, signed with the release keystore.

- AAB (the file Play wants): https://github.com/KarimAbdelnasser/SendIt/releases/download/v2.1/SendIt-2.1.aab
- APK (sideload build for testers): https://github.com/KarimAbdelnasser/SendIt/releases/download/v2.1/SendIt-2.1.apk
- Hashes are in the release notes and in `release-notes.md`. They are attached to the release rather than committed, so the repo stays free of binaries.

## URLs the listing depends on
- Privacy policy: https://sendit-u1c7.onrender.com/privacy (static HTML, no JavaScript)
- Account deletion: https://sendit-u1c7.onrender.com/account-deletion (static HTML, no JavaScript)

## Not done, on purpose
- Nothing was paid and nothing was submitted.
- Account deletion is in-app and on the web; the web page is a documented route plus an email request, not an automated form.
