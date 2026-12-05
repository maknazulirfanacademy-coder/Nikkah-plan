# ADEOLA27 Wedding Planner

A mobile-friendly, local-first wedding planning prototype for Shittu Quadri Adeshina and Ibrahim Olamide Raimo.

## Included
- Three-day programme planner for 27–29 August 2027
- Countdown and planning dashboard
- Editable task checklist
- Budget tracker
- Guest and RSVP manager
- Vendor directory
- Committee and notes records
- CSV exports for guests and JSON backup/restore
- Burgundy, champagne and cream visual identity

## Run
Open `index.html` in a modern browser, or host the folder on a static web host.

## Important privacy and storage notice
This prototype stores planning data in the browser's localStorage. It does not yet have secure user accounts, cloud synchronization, or server-side access control. The "private" opening screen is a convenience gate, not a security boundary. Do not publish sensitive guest/contact or financial information in this prototype. Cloud authentication and Firestore sync are included in this configured package. Before relying on cross-device private data, publish the supplied Firestore rules and deploy this updated folder. The private planner is restricted by Firestore Rules to the two named administrator email accounts.

Dates and event names are prefilled. Event times, venues, budgets, guests, vendors and assignments are deliberately left unconfirmed until entered by the couple.


## Couple photo collection
Five user-provided photographs are included in `photos/` and displayed on the dashboard and Our Story gallery. Keep the `photos` folder alongside `index.html` when hosting or moving the app.


## Digital customised invitation
The Digital invitation page includes a personalised ADEOLA27 invitation with the couple's photograph, names, dates, three-day event programme, Islamic blessing, and print/save-as-PDF and share actions. Venue and detailed timings are marked to be announced because they have not yet been supplied.


## Mobile display and schedule update
- The dashboard couple portrait now preserves the full image so both faces remain visible on mobile.
- Gallery and invitation crops are top-focused to keep faces in frame.
- The Programme navigation item is labelled Schedule.
- The dashboard includes an Open wedding schedule button, and the schedule page is grouped by all three event days with working edit/add controls.
- Keep the `photos` folder beside `index.html`.


## Installable app (PWA)
ADEOLA27 now includes a web app manifest, branded 192px/512px burgundy-and-champagne app icons, service worker offline caching, an install button, and the couple photograph as the in-app profile picture.

### Hosting and installation
1. Deploy the entire `ADEOLA27_Updated` folder to an HTTPS host (for example, Vercel). Keep `index.html`, `manifest.webmanifest`, `sw.js`, `favicon.png`, `icons/`, and `photos/` together.
2. Open the deployed HTTPS website in Chrome on Android.
3. Tap **Install app** in the app header, or use Chrome menu (⋮) → **Install app** / **Add to Home screen**.
4. ADEOLA27 will appear on the device home screen with its custom A27 icon and open in standalone app mode.

The profile picture shown in the app is the first couple photograph supplied for ADEOLA27. The app icon is a separate custom A27 monogram.


## Custom app icon
The supplied couple photograph is now used for the ADEOLA27 Android/PWA app icon, browser favicon, and Apple touch icon (through the manifest-linked 192px icon). The PWA cache version was incremented so a redeployment refreshes the icon.


## Circular ADEOLA27 app icon
The supplied ADEOLA27 wedding-journey artwork is used as the launcher icon, clipped into a circular frame with a champagne-gold rim. Updated 192px, 512px, favicon and Apple touch icon assets are included.


## Simplified Firebase administrator access
The two couple administrator accounts are authorised by their exact Firebase Authentication email addresses in both the client and Firestore Rules. No custom administrator claims or Cloud Function deployment is required for the couple administrator login. Publish `firestore.rules` in Firebase Console before using cloud sync. Invitees remain a separate role.
