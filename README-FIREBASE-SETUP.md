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
This change removes the custom administrator-role setup. It does not bypass Firebase password verification. Each administrator must already exist as a user in Firebase Authentication → Users, with the exact email address shown above. The app cannot create an administrator account by changing source code. If Ibrahim’s email is absent from that Users list, add the user in Firebase Console first. If the account exists but its password is unknown, enter the email on the app login screen and tap “Reset administrator password”; Firebase sends a reset link to that inbox. The reset button only works for an existing Firebase Auth account.

## Invitees
Invitee accounts still require the `invitee` role claim. This simplified change is specifically for the two couple administrator accounts; it does not make invitee accounts administrators.

## Security
Never put Firebase Admin SDK service-account credentials in this website folder or public repository. The Firebase Web App configuration is intended for client-side use; Firestore Rules enforce access to the private planner.
