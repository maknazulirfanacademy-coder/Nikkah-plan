# ADEOLA27 — Invitee self-registration and approval (no Cloud Functions)

## What changed
- Invitees can submit their own name, email and password from the login screen.
- New requests are stored at `adeola27/invitees/records/{uid}` with `status: pending`.
- Administrators can review requests in **Invitee accounts**, then approve or reject them.
- Only approved invitees can sign in and read the public wedding programme.
- Invitee accounts are created with Firebase Email/Password Authentication. No Cloud Functions or Admin SDK are used.
- Personalised invitation cards remain available to administrators for approved invitees.

## Firebase setup
1. In Firebase Console, open Authentication → Sign-in method and enable **Email/Password**.
2. Open Authentication → Settings → Authorized domains and ensure `y-coder.github.io` is listed.
3. Open Firestore Database → Rules.
4. Replace the rules with the complete contents of `firestore.rules` in this package and tap **Publish**.
5. Deploy the updated website files to the existing HTTPS host. Include `firebase-config.js`.

## How it works
1. Guest taps **Request an invitation account**.
2. Guest submits full name, email and a password of at least 8 characters.
3. The app creates the Firebase Authentication account and a pending Firestore request.
4. An administrator signs in and opens **Invitee accounts**.
5. The administrator taps **Approve** or **Reject**.
6. An approved guest can sign in using the email and password they registered.

## Important
- Existing invitee accounts created by the old Cloud Function/custom-claim workflow are not automatically migrated. They need to submit a new registration, or be migrated separately.
- The two administrator accounts must already exist in Firebase Authentication and must have verified email addresses, because the Firestore rules enforce the email allowlist and `email_verified`.
- This package does not deploy itself. Replace the corresponding website files and publish the rules in Firebase Console.
- Do not put service-account credentials in the website.


## Guest invitation downloads
The invitee portal provides a PNG image download and a one-page A4 PDF print/save option. These are generated in the browser; no extra Firebase rules or Cloud Functions are required. On mobile, choose Save as PDF in the system print dialog for the PDF option.
