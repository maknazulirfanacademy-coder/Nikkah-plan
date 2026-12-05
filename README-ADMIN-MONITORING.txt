ADEOLA27 — ADMIN MONITORING UPDATE

This package updates administrator presence monitoring and contribution history.

INSTALLATION
1. Make a backup of your current ADEOLA27 app folder.
2. Upload/replace these two files in your hosted app with the matching files in this package:
   - index.html
   - firebase-auth.js
3. Keep your existing firebase-config.js unchanged.
4. In Firebase Console, KEEP the Firestore rules you already confirmed are working. Do not replace them just because this ZIP contains a firestore.rules backup copy.
5. Redeploy/refresh the hosted app. Both administrators should sign out and sign in again.

WHAT IT DOES
- Shows both administrators on the admin dashboard.
- Presence heartbeat runs every 25 seconds while the app is visible.
- A record is treated as offline if its last heartbeat is older than 75 seconds.
- Displays last activity using Africa/Lagos time.
- Shows the latest 20 contribution records.
- Records planner edits with the action and useful item details, administrator email, and Firestore server timestamp.
- Records task status changes, deletions, and backup restores.
- Audit entries cannot be edited or deleted under the confirmed rules.

IMPORTANT
- Monitoring is visible to administrator accounts only.
- Invitee sign-in and the existing role-claim authentication checks are preserved.
- If presence writes fail, monitoring reports an error without deliberately signing the user out.
- The pagehide offline update is best-effort; if the browser closes before it reaches Firebase, the 75-second stale timeout marks the administrator offline.
- Existing contribution history is not backfilled. New changes after this update will be recorded.
- This package has not been deployed to your hosting account. You must upload the two app files for the update to go live.

The firestore.rules file is a backup/reference of the verified-email allowlist rules supplied by you. Your live Firebase rules should remain as already configured.
