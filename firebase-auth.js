
import { initializeApp } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-app.js";

import {
  getAuth,
  signInWithEmailAndPassword,
  onAuthStateChanged,
  signOut,
  sendEmailVerification
} from "https://www.gstatic.com/firebasejs/11.10.0/firebase-auth.js";

import {
  getFirestore,
  doc,
  getDoc,
  setDoc,
  serverTimestamp,
  onSnapshot,
  collection,
  addDoc,
  query,
  orderBy,
  limit
} from "https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js";

import { firebaseConfig } from "./firebase-config.js";

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

const configured =
  firebaseConfig.apiKey !== "PASTE_FIREBASE_API_KEY" &&
  firebaseConfig.projectId !== "YOUR_PROJECT_ID";

const ADMIN_ACCOUNTS = [
  {
    email: "quadrishittu40@gmail.com",
    name: "Shittu Quadri Adeshina"
  },
  {
    email: "ibrahimolamideraimo@gmail.com",
    name: "Ibrahim Olamide Raimo"
  }
];

const HEARTBEAT_MS = 25000;
const STALE_AFTER_MS = 75000;

function isAdminEmail(email) {
  return ADMIN_ACCOUNTS.some(
    account => account.email === (email || "").toLowerCase()
  );
}

function isAuthorisedAdmin(user, token) {
  return !!user &&
    user.emailVerified === true &&
    token?.claims?.email_verified === true &&
    isAdminEmail(user.email);
}

let heartbeatTimer = null;
let presenceUnsubscribers = [];
let auditUnsubscribe = null;
let activeAdmin = false;

window.adeolaAuthError = e => {
  const c = e?.code || "";

  if (
    c.includes("invalid-credential") ||
    c.includes("wrong-password") ||
    c.includes("user-not-found")
  ) {
    return "Email/password is incorrect or this account is not authorised.";
  }

  if (c.includes("too-many-requests")) {
    return "Too many attempts. Please wait and try again.";
  }

  if (c.includes("unauthorized-domain")) {
    return "Add this website domain to Firebase Authentication → Authorized domains.";
  }

  return e?.message || "Unable to sign in. Contact an ADEOLA27 administrator.";
};

function esc(v = "") {
  return String(v).replace(/[&<>"']/g, c => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  }[c]));
}

function stopMonitoring() {
  if (heartbeatTimer) {
    clearInterval(heartbeatTimer);
    heartbeatTimer = null;
  }

  presenceUnsubscribers.forEach(fn => {
    try {
      fn();
    } catch {}
  });

  presenceUnsubscribers = [];

  if (auditUnsubscribe) {
    auditUnsubscribe();
    auditUnsubscribe = null;
  }

  document.removeEventListener("visibilitychange", handleVisibility);
  window.removeEventListener("pagehide", handlePageHide);

  activeAdmin = false;
}

function showMonitorError(e) {
  const list = document.getElementById("monitorAudit");

  if (list) {
    list.innerHTML =
      `<li style="color:#a34b50">Monitoring could not load: ${esc(e?.message || "Check connection and Firestore rules.")}</li>`;
  }

  console.error("ADEOLA27 monitoring error", e);
}

async function writePresence(status) {
  const u = auth.currentUser;

  if (!u || !activeAdmin) return;

  try {
    await setDoc(
      doc(db, "adeola27", "adminPresence", "users", u.uid),
      {
        uid: u.uid,
        email: (u.email || "").toLowerCase(),
        status,
        lastSeen: serverTimestamp(),
        updatedAt: serverTimestamp()
      },
      { merge: true }
    );
  } catch (e) {
    showMonitorError(e);
  }
}

function formatTime(ts) {
  if (!ts) return "Time not available";

  const d = typeof ts.toDate === "function"
    ? ts.toDate()
    : new Date(ts);

  if (Number.isNaN(d.getTime())) {
    return "Time not available";
  }

  return new Intl.DateTimeFormat("en-NG", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Africa/Lagos"
  }).format(d);
}

function renderPresence(account, p) {
  const root = document.getElementById("monitorPeople");

  if (!root) return;

  const lastDate = p?.lastSeen
    ? (
        typeof p.lastSeen.toDate === "function"
          ? p.lastSeen.toDate()
          : new Date(p.lastSeen)
      )
    : null;

  const online =
    !!p &&
    p.status === "online" &&
    lastDate &&
    !Number.isNaN(lastDate.getTime()) &&
    Date.now() - lastDate.getTime() < STALE_AFTER_MS;

  const idx = ADMIN_ACCOUNTS.findIndex(
    a => a.email === account.email
  );

  const card = `
    <div class="monitor-person" data-admin-index="${idx}">
      <strong>${esc(account.name)}</strong>
      <div>
        <span class="monitor-dot ${online ? "online" : ""}"></span>
        ${online ? "Online" : "Offline"}
      </div>
      <div class="monitor-meta">
        ${esc(account.email)}<br>
        Last activity: ${esc(formatTime(p?.lastSeen))}
      </div>
    </div>
  `;

  const old = root.querySelector(
    `[data-admin-index="${idx}"]`
  );

  if (old) {
    old.outerHTML = card;
  } else {
    root.insertAdjacentHTML("beforeend", card);
  }
}

function handleVisibility() {
  if (activeAdmin) {
    writePresence(
      document.visibilityState === "visible"
        ? "online"
        : "offline"
    );
  }
}

function handlePageHide() {
  if (activeAdmin) {
    writePresence("offline");
  }
}

function startMonitoring() {
  stopMonitoring();

  const u = auth.currentUser;

  if (!u) return;

  activeAdmin = true;

  const panel = document.getElementById("adminMonitorPanel");

  if (panel) {
    panel.innerHTML = `
      <h3>Administrator online status</h3>
      <div class="monitor-list" id="monitorPeople"></div>

      <h3 style="margin-top:20px">
        Contribution & adjustment history
      </h3>

      <p class="monitor-meta">
        Latest 20 changes by either administrator · West Africa Time
      </p>

      <ul class="audit-list" id="monitorAudit">
        <li class="muted">Loading contribution history…</li>
      </ul>
    `;
  }

  writePresence("online");

  heartbeatTimer = setInterval(() => {
    if (document.visibilityState === "visible") {
      writePresence("online");
    }
  }, HEARTBEAT_MS);

  document.addEventListener("visibilitychange", handleVisibility);
  window.addEventListener("pagehide", handlePageHide);

  presenceUnsubscribers.push(
    onSnapshot(
      collection(db, "adeola27", "adminPresence", "users"),
      snap => {
        const byEmail = new Map(
          snap.docs.map(d => [
            (d.data().email || "").toLowerCase(),
            d.data()
          ])
        );

        ADMIN_ACCOUNTS.forEach(a => {
          renderPresence(a, byEmail.get(a.email) || null);
        });
      },
      showMonitorError
    )
  );

  auditUnsubscribe = onSnapshot(
    query(
      collection(db, "adeola27", "adjustmentLog", "entries"),
      orderBy("createdAt", "desc"),
      limit(20)
    ),
    snap => {
      const list = document.getElementById("monitorAudit");

      if (!list) return;

      if (snap.empty) {
        list.innerHTML =
          '<li class="muted">No contributions have been recorded yet. New planner changes will appear here.</li>';
        return;
      }

      list.innerHTML = snap.docs.map(d => {
        const x = d.data();

        const person = ADMIN_ACCOUNTS.find(
          a => a.email === String(x.by || "").toLowerCase()
        );

        return `
          <li>
            <strong>${esc(person?.name || x.by || "Administrator")}</strong><br>
            ${esc(x.action || "Planner updated")}
            <div class="monitor-meta">
              ${esc(x.by || "")} · ${esc(formatTime(x.createdAt))}
            </div>
          </li>
        `;
      }).join("");
    },
    showMonitorError
  );
}

// Administrator and invitee login
window.adeolaFirebaseSignIn = async (
  email,
  password,
  expectedRole
) => {
  if (!configured) {
    throw new Error(
      "Firebase is not configured. Check firebase-config.js."
    );
  }

  const cred = await signInWithEmailAndPassword(
    auth,
    email,
    password
  );

  const user = cred.user;
  const emailAddress = (user.email || "").toLowerCase();

  if (expectedRole === "admin") {
    if (!isAdminEmail(emailAddress)) {
      await signOut(auth);

      throw new Error(
        "This email is not an authorised ADEOLA27 administrator."
      );
    }

    await user.reload();

    if (!user.emailVerified) {
      try {
        await sendEmailVerification(user);
      } catch (e) {
        await signOut(auth);
        throw new Error(
          "Unable to send verification email: " + e.message
        );
      }

      await signOut(auth);

      throw new Error(
        "Your email is not verified. A verification link has been sent to " +
        emailAddress +
        ". Check your inbox and Spam folder, click the link, then log in again."
      );
    }

    const token = await user.getIdTokenResult(true);

    if (!isAuthorisedAdmin(user, token)) {
      await signOut(auth);

      throw new Error(
        "Administrator verification failed. Please log in again."
      );
    }

    return;
  }

  if (expectedRole === "invitee") {
    const token = await user.getIdTokenResult(true);

    if (token.claims.role === "invitee") {
      return;
    }
  }

  await signOut(auth);

  throw new Error(
    "This account is not registered with the required ADEOLA27 access role."
  );
};

window.adeolaSignOut = async () => {
  await writePresence("offline");
  stopMonitoring();
  await signOut(auth);
};

// Save planner data and record the administrator's adjustment
window.adeolaPersistPrivateData = async (
  d,
  action = "Updated wedding planner"
) => {
  const u = auth.currentUser;

  if (!u) {
    throw new Error("Not signed in.");
  }

  await u.reload();

  const t = await u.getIdTokenResult(true);

  if (!isAuthorisedAdmin(u, t)) {
    throw new Error("Verified administrator permission required.");
  }

  await setDoc(
    doc(db, "adeola27", "privatePlanner"),
    {
      ...d,
      updatedAt: serverTimestamp(),
      updatedBy: u.uid
    },
    { merge: true }
  );

  await setDoc(
    doc(db, "adeola27", "publicProgramme"),
    {
      events: (d.events || []).map(
        ({ day, title, desc, time, venue }) => ({
          day,
          title,
          desc,
          time,
          venue
        })
      ),
      weddingDates: "27–29 August 2027",
      updatedAt: serverTimestamp()
    },
    { merge: true }
  );

  await addDoc(
    collection(db, "adeola27", "adjustmentLog", "entries"),
    {
      uid: u.uid,
      by: (u.email || "").toLowerCase(),
      action: String(action).slice(0, 500),
      createdAt: serverTimestamp()
    }
  );
};

// Restore the correct interface after authentication
onAuthStateChanged(auth, async u => {
  stopMonitoring();

  if (!u) {
    if (document.getElementById("app")) {
      window.unlock?.();
    }
    return;
  }

  try {
    await u.reload();

    const token = await u.getIdTokenResult(true);
    const role = token.claims.role;

    // Allow an authorised but unverified administrator
    // to remain signed in temporarily so verification can be requested.
    if (isAdminEmail(u.email) && !u.emailVerified) {
      const m = document.getElementById("authMessage");

      if (m) {
        m.textContent =
          "Please verify your administrator email. Check your inbox for the verification link.";
      }

      return;
    }

    if (isAuthorisedAdmin(u, token)) {
      const s = await getDoc(
        doc(db, "adeola27", "privatePlanner")
      );

      if (s.exists()) {
        window.adeolaApplyCloudData(s.data());
      } else if (window.adeolaPersistPrivateData) {
        await window.adeolaPersistPrivateData(
          JSON.parse(
            localStorage.getItem("adeola27-data-v1") || "{}"
          ),
          "Initial planner data saved"
        );
      }

      window.adeolaRenderAdmin();
      startMonitoring();

    } else if (role === "invitee") {
      const s = await getDoc(
        doc(db, "adeola27", "publicProgramme")
      );

      window.renderInvitee?.(
        s.exists() ? s.data().events : []
      );

    } else {
      await signOut(auth);

      const m = document.getElementById("authMessage");

      if (m) {
        m.textContent =
          "No ADEOLA27 access role is assigned to this account.";
      }
    }

  } catch (e) {
    console.error(e);

    const m = document.getElementById("authMessage");

    if (m) {
      m.textContent =
        "Signed in, but the planner could not load: " +
        (e?.message || "Check your Firebase permissions.");
    }
  }
});
