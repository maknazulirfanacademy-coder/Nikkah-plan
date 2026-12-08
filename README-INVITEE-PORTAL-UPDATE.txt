ADEOLA27 — INVITEE REGISTRATION AND INVITATION DOWNLOAD UPDATE

WHAT WAS ADDED
1. Invitees can register using full name, email address and password (minimum 6 characters).
2. Firebase sends an email verification message after registration.
3. A new registration is saved in Firestore at:
   adeola27/invitees/records/{uid}
   with status "pending".
4. Both authorised administrators can see pending registrations in the administrator monitoring panel and Approve or Reject them.
5. An approved invitee must verify their email before accessing the invitee portal.
6. The invitee portal now provides:
   - Download invitation image (PNG)
   - Download invitation PDF (one page)
7. The image and PDF invitation are also cached by the updated service worker.
8. Administrator Backup and Sign out controls are placed at the bottom of the administrator workspace.
9. The administrator online-status and contribution/adjustment history panels are retained.

FIREBASE
- The existing Firestore rules file is included unchanged.
- The Firebase Web App configuration in firebase-config.js is populated with the ADEOLA27 project configuration previously supplied for this project.
- Do not replace firebase-config.js with the placeholder template.
- In Firebase Console → Authentication → Settings → Authorized domains, make sure the deployed GitHub Pages domain is listed.
- Enable Email/Password sign-in in Firebase Authentication.
- Publish the included firestore.rules only if the live rules do not already match it. The rules were not changed for this update.

DEPLOY
1. Extract this ZIP.
2. Upload the CONTENTS of the ADEOLA27_Updated folder to the existing GitHub repository, keeping the folder structure (especially invitation/, icons/ and photos/).
3. Commit and push the replacement files.
4. Open the deployed app in Chrome. If an older version appears, close the installed app, open the site in Chrome, refresh, or clear the site's cached data once so the new service worker can install.
5. Choose Invitee login → enter full name, email and password → Create invitee account.
6. The invitee checks email for verification. Either administrator signs in, scrolls to the bottom monitoring panel, and approves the pending registration.
7. The invitee signs in again after approval and email verification. The invitation image and PDF download links are at the top of the invitee portal.

ADMIN ACCOUNTS
- quadrishittu40@gmail.com
- ibrahimolamideraimo@gmail.com

SECURITY NOTES
- Invitees can create only their own pending registration record under the supplied Firestore rules.
- Only the two verified administrator email addresses can read/review registrations and approve/reject them.
- Existing invitee accounts using the legacy Firebase custom claim role "invitee" remain supported if they do not yet have a registration document.
