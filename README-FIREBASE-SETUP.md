# ADEOLA27 Firebase setup — simplified administrator access

## Already configured in this package
- Firebase Web App configuration is in `firebase-config.js`.
- `firebase-auth.js` signs in using Firebase Email/Password Authentication.
- The two administrator email addresses are explicitly allowlisted in the app and Firestore rules:
  - quadrishittu40@gmail.com
  - ibrahimolamideraimo@gmail.com
- Administrator access no longer depends on custom admin claims or the `set-admin-claims.js` script.
- Private planner data is readable/writable only by those two authenticated email accounts.
- Invitees retain separate access to the public programme using an `invitee` role claim.

## Required one-time Firebase Console step
1. Open Firebase Console for project `adeola27-2e6e1`.
2. Open Firestore Database → Rules.
3. Replace the rules with the complete contents of `firestore.rules` from this package.
4. Tap Publish.
5. In Authentication → Settings → Authorized domains, make sure `y-coder.github.io` is listed. Add it if missing.

## Publish the website
Deploy the complete contents of this folder to the existing website host, replacing the old files. Keep the `icons/` and `photos/` folders.

## Important password note
This change removes the custom administrator-role setup. It does not bypass Firebase password verification. Each administrator must still sign in with the password belonging to their existing Firebase Authentication account. If a password is unknown, use Firebase Authentication password reset; do not share passwords in chat.

## Invitee self-registration (no Cloud Functions)
- Guests select **New guest? Create an account**, enter their name, email and password, and register directly with Firebase Email/Password Authentication.
- The app creates a Firestore membership record with `status: pending` and sends Firebase's email-verification message.
- The couple signs in and opens **Invitee approvals** in the administrator navigation to approve or reject requests.
- A guest can access the public programme only after both email verification and administrator approval. Guests cannot change their own approval status.
- Approved invitees can read only the public programme and their own membership record. They cannot read or edit the private planner.

### Publish the updated Firestore rules
1. Open Firebase Console → Firestore Database → Rules.
2. Replace the rules with the complete contents of `firestore.rules` in this package.
3. Tap **Publish**.
4. In Authentication → Sign-in method, ensure **Email/Password** is enabled.
5. In Authentication → Settings → Authorized domains, ensure `y-coder.github.io` is listed.

No Cloud Function, custom role claim, service-account key or paid Functions deployment is required for this workflow. Firebase Authentication still handles account creation and email verification.

## Security
Never put Firebase Admin SDK service-account credentials in this website folder or public repository. The Firebase Web App configuration is intended for client-side use; Firestore Rules enforce access to the private planner.
