ADEOLA27 ADMINISTRATOR MONITORING PATCH

Files in this patch:
- index.html: adds the Administrator activity and Recent adjustments panels to the admin workspace.
- firebase-auth.js: records each admin's presence, refreshes status every 25 seconds, shows both admins on both dashboards, and records planner saves.
- firestore.rules: grants admins read access to presence and audit records, while allowing each admin to write only their own presence record. Invitee permissions remain unchanged.

INSTALLATION
1. Make a backup of the currently deployed app files.
2. Replace only index.html and firebase-auth.js with the files in this ZIP.
3. In Firebase Console > Firestore Database > Rules, replace the rules with the supplied firestore.rules and Publish.
4. Do NOT replace firebase-config.js. Keep the Firebase configuration currently used by your working live app.
5. Deploy the updated website over the same HTTPS hosting address.
6. Sign in with each administrator account on separate devices/browsers. Keep both app pages open and visible to test live status.

BEHAVIOUR
- Presence heartbeat: every 25 seconds while the app is visible.
- A status older than 75 seconds is displayed as Offline.
- Switching the app/page to the background marks the admin Offline; returning marks them Online.
- Closing the app attempts to mark Offline; if the browser stops that request, the 75-second stale timeout handles it.
- Last-seen time and adjustment timestamps are displayed in Lagos time.
- Recent adjustments records each successful planner save. The action label is currently a general “Wedding planner information saved” entry.

IMPORTANT
This is a Firestore heartbeat implementation, not Firebase Realtime Database onDisconnect. An administrator who force-closes a browser or loses network may remain shown as Online for up to 75 seconds. The monitoring feature requires the two administrator accounts to retain the existing role: admin custom claim.
