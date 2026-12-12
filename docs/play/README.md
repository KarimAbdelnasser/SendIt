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
Android is native Java (no WebView), versionCode 6, versionName 3.0.0,
compileSdk/targetSdk 36 (Play requires 35+ for new submissions), minSdk 24,
release builds minified with resource shrinking. The Gradle wrapper is
committed, so `./gradlew assembleDebug` / `bundleRelease` work from a clean
clone with JDK 17 and the Android SDK.

Signing: copy `android/keystore.properties.example` to
`android/keystore.properties` (gitignored) and point it at your upload
keystore, or set the `SENDIT_*` environment variables. Without it, release
builds compile unsigned; Play needs the AAB signed with your upload key.

## URLs the listing depends on
- Privacy policy: https://sendit-u1c7.onrender.com/privacy (static HTML, no JavaScript)
- Account deletion: https://sendit-u1c7.onrender.com/account-deletion (static HTML, no JavaScript)

## Not done, on purpose
- Nothing was paid and nothing was submitted.
- Account deletion is in-app and on the web; the web page is a documented route plus an email request, not an automated form.
