# ADEOLA27 Firebase setup

This package contains the Firebase sign-in interface, role-aware invitee view, Firestore rules, and a trusted Cloud Function for creating invitee accounts.

## Required Firebase setup
1. Create a dedicated Firebase project for ADEOLA27.
2. Enable Authentication → Sign-in method → Email/Password.
3. Create a Firestore database.
4. Register a Firebase Web App and paste its config into `firebase-config.js`.
5. Add your HTTPS deployment domain to Authentication → Settings → Authorized domains.
6. Create two Auth users for Shittu Quadri Adeshina and Ibrahim Olamide Raimo.
7. From a trusted computer with Firebase Admin SDK installed, set `GOOGLE_APPLICATION_CREDENTIALS` to a service-account JSON file and `ADEOLA27_ADMIN_EMAILS` to the two exact emails separated by a comma. Run `node set-admin-claims.js` from `functions/`. Keep the service-account file private and outside the website/repository.
8. Deploy Firestore rules and Cloud Functions using Firebase CLI: `firebase deploy --only firestore:rules,functions`.
9. Deploy the website over HTTPS.

## Permissions
- `role: admin` custom claims are assigned only by the trusted Admin SDK script to the two named administrators.
- `role: invitee` claims are assigned by the `createInvitee` callable function, which requires an authenticated admin and a password of at least 12 characters.
- Admins can read/write `adeola27/privatePlanner`.
- Invitees can read only `adeola27/publicProgramme`; they cannot access private planner records.
- The public programme is published separately from the private planner.

## Important
Firebase project configuration and the two administrators' email addresses were not supplied, so the package is a configured integration template, not a live-connected deployment. Finish the steps above before treating access as active. Test both roles and Firestore rules before distributing invitee credentials.
