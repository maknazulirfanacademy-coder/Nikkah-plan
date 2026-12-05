# ADEOLA27 Firebase setup

Firebase Web App configuration has been inserted for project **`adeola27-2e6e1`**.

## Firebase Console checklist
1. Open the Firebase project whose project ID is `adeola27-2e6e1`.
2. Authentication → Sign-in method → enable **Email/Password**.
3. Authentication → Settings → Authorized domains: add the HTTPS domain where ADEOLA27 will be hosted.
4. Firestore Database → create the database in **Production mode**.
5. Create the two administrator users in Authentication:
   - `quadrishittu40@gmail.com` — Shittu Quadri Adeshina
   - `ibrahimaliolasunkanmi@gmail.com` — Ibrahim Olamide Raimo
6. Deploy the Firestore rules and Cloud Functions from this project using the Firebase CLI.
7. Assign admin custom claims from a trusted environment using `functions/set-admin-claims.js`. Set `GOOGLE_APPLICATION_CREDENTIALS` to a service-account JSON path kept outside the website/repository, and set `ADEOLA27_ADMIN_EMAILS` to exactly the two addresses above, comma-separated. Never upload or share the service-account JSON.
8. Deploy the website over HTTPS and test both administrator and invitee flows.

## Roles and data access
- Only the trusted Admin SDK script assigns `role: admin`.
- The callable `createInvitee` function requires an authenticated admin and assigns `role: invitee` to new invitee accounts.
- Admins can read/write `adeola27/privatePlanner`.
- Admins and invitees can read `adeola27/publicProgramme`; only admins can write it.
- Invitees cannot read the private planner. Firestore rules enforce this restriction independently of the UI.

## Important
The supplied Web App config connects the client SDK to project `adeola27-2e6e1`; it does **not** prove that Authentication, Firestore, custom claims, Cloud Functions, or Hosting have been enabled/deployed. Complete the checklist and test the rules before sharing access.

Do not send passwords or service-account private keys in chat. The Web API key in `firebase-config.js` is a client configuration value, not an Admin SDK credential.
