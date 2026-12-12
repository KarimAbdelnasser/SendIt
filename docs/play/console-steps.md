# Console steps, in order, once the fee is paid

Nothing here has been done. This is the sequence for the moment the $25 is paid.

## 0. Before you start
- A Google account you will keep: the Play developer account is tied to it forever.
- A payment card in your own name (prepaid cards are refused), US$25 one-time.
- A photo ID and a proof of address in your name, for identity verification.
- A real Android phone, for device verification.
- A signed `SendIt-3.0.0.aab` built with YOUR upload key (see `android/keystore.properties.example`; Android Studio: Build > Generate Signed App Bundle, or `./gradlew bundleRelease` once `android/keystore.properties` exists). Play App Signing holds the real signing key; your keystore is the upload key. Back it up.

## 1. Create the developer account
1. Go to play.google.com/console and sign in with the Google account.
2. Choose "Personal" account type (an organisation needs a D-U-N-S number).
3. Pay the US$25 with the card.
4. Complete identity verification: legal name, address, photo ID, proof of address.
5. Verify the account on a real Android device when prompted.

## 2. Create the app
1. Console, "Create app".
2. App name: **SendIt**. Default language: English (United States).
3. App or game: App. Free or paid: Free.
4. Accept the developer program policies and the US export declaration.

## 3. Fill "App content" (left menu, Policy)
- **Privacy policy:** https://sendit-u1c7.onrender.com/privacy
- **App access:** "All functionality is available without special access", with the test account below, because sign-in is required.
  - Test account: create one before submitting, e.g. `playtest@sendit.app` / a password you keep, and paste it in the instructions field.
- **Ads:** No ads.
- **Content rating:** complete the questionnaire. Answers: no violence, no sexual content, no profanity, no gambling, no drugs, no user-generated content *shared publicly* (messaging is private, one to one or in a group), users can block/report? -> see note below.
- **Target audience:** 13+ (not designed for children).
- **Data safety:** copy the answers from `data-safety.md` in this folder.
- **Government apps:** No.
- **Financial features:** None.
- **Health:** No.

Note on the content rating questionnaire: it asks whether the app allows users to interact. Answer yes, messaging between users. It then asks whether there is a way to report or block abusive users. **The current build has no report or block control.** Play does not require it for a rating, but it is the first thing a reviewer or a user will look for in a messenger, so it is worth adding before submission (see "Known gaps" below).

## 4. Store listing (left menu, Grow)
1. Paste the fields from `listing.md`.
2. Graphics from `graphics/`:
   - App icon: `icon-512.png` (512x512, 32-bit PNG)
   - Feature graphic: `feature-graphic-1024x500.png` (1024x500)
   - Phone screenshots: `phone-1-signin.png` ... `phone-5-photo.png` (1080x1920 each, 9:16, inside Play's 2:1 limit). Upload at least 4; all five are fine.
   - No tablet or Chromebook screenshots are required; the app is phone-first.

## 5. Testing track (mandatory for new personal accounts)
1. Release, Testing, Internal testing: create a release, upload `SendIt-3.0.0.aab`, add release notes from `listing.md`.
2. Add testers: 12 Google accounts, opted in continuously for 14 days. This is a Play requirement for personal accounts created after November 2023 and it cannot be shortened.
3. After 14 days, apply for production access from the dashboard and answer the questions about your testing.

## 6. Production
1. Release, Production, Create release, upload the same `.aab` (or let Play promote the tested one).
2. Review the pre-launch report Play generates, fix anything it flags.
3. Submit for review. First review of a new account usually takes a few days.

## Known gaps to fix before submitting
1. **Report and block.** A messenger without them will draw reviewer comments. It is a small feature: a menu on a message and on a conversation, writing a `reports` document, and a block list on the user.
2. **Android push.** Not implemented; the app notifies only while connected. Not a Play requirement, but users expect it.
3. **The free Render instance sleeps** after 15 minutes and takes about a minute to wake. For a store build that is a bad first impression: either pay Render's US$7 starter plan or move the backend.
4. **The database credential** in the Render environment is the cluster admin user. Rotate it to a scoped user before the app has real users.
