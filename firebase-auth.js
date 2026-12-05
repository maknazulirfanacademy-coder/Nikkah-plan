import { initializeApp } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-app.js";
import { getAuth, signInWithEmailAndPassword, onAuthStateChanged, signOut, sendPasswordResetEmail } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-auth.js";
import { getFirestore, doc, getDoc, setDoc, serverTimestamp } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js";
import { firebaseConfig } from "./firebase-config.js";

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const ADMIN_EMAILS = new Set([
  "quadrishittu40@gmail.com",
  "ibrahimolamideraimo@gmail.com"
]);
const isAdminEmail = email => ADMIN_EMAILS.has(String(email || "").trim().toLowerCase());
const configured = Boolean(firebaseConfig.apiKey && firebaseConfig.projectId &&
  firebaseConfig.apiKey !== "PASTE_FIREBASE_API_KEY" && firebaseConfig.projectId !== "YOUR_PROJECT_ID");

window.adeolaAuthError = error => {
  const code = error?.code || "";
  if (code.includes("invalid-credential") || code.includes("wrong-password") || code.includes("user-not-found"))
    return "The email or password is incorrect. Check your details or reset the password.";
  if (code.includes("too-many-requests")) return "Too many attempts. Wait a while before trying again.";
  if (code.includes("unauthorized-domain")) return "This website domain is not authorised in Firebase Authentication.";
  if (code.includes("permission-denied")) return "Firebase access rules have not yet been published. Contact the app administrator.";
  return error?.message || "Unable to sign in. Please try again.";
};

window.adeolaFirebaseSignIn = async (email, password, expectedRole) => {
  if (!configured) throw new Error("Firebase is not configured in firebase-config.js.");
  const normalizedEmail = String(email || "").trim().toLowerCase();
  if (expectedRole === "admin" && !isAdminEmail(normalizedEmail))
    throw new Error("This email is not one of the two ADEOLA27 administrator accounts.");

  const credential = await signInWithEmailAndPassword(auth, normalizedEmail, password);
  if (expectedRole === "admin") return;

  // Invitees continue to use the invitee role assigned to their Firebase account.
  const token = await credential.user.getIdTokenResult(true);
  if (token.claims.role !== "invitee") {
    await signOut(auth);
    throw new Error("This account is not registered as an ADEOLA27 invitee.");
  }
};

window.adeolaSignOut = () => signOut(auth);

window.adeolaSendPasswordReset = async email => {
  if (!configured) throw new Error("Firebase is not configured in firebase-config.js.");
  const normalizedEmail = String(email || "").trim().toLowerCase();
  if (!isAdminEmail(normalizedEmail)) throw new Error("Enter one of the two authorised administrator email addresses first.");
  await sendPasswordResetEmail(auth, normalizedEmail);
};

window.adeolaPersistPrivateData = async data => {
  const user = auth.currentUser;
  if (!user || !isAdminEmail(user.email)) throw new Error("One of the two ADEOLA27 administrator accounts is required.");

  await setDoc(doc(db, "adeola27", "privatePlanner"), {
    ...data,
    updatedAt: serverTimestamp(),
    updatedBy: user.uid
  }, { merge: true });

  await setDoc(doc(db, "adeola27", "publicProgramme"), {
    events: (data.events || []).map(({ day, title, desc, time, venue }) => ({ day, title, desc, time, venue })),
    weddingDates: "27–29 August 2027",
    updatedAt: serverTimestamp()
  }, { merge: true });
};

onAuthStateChanged(auth, async user => {
  if (!user) {
    if (document.getElementById("app")) window.unlock?.();
    return;
  }
  try {
    if (isAdminEmail(user.email)) {
      const snapshot = await getDoc(doc(db, "adeola27", "privatePlanner"));
      if (snapshot.exists()) window.adeolaApplyCloudData(snapshot.data());
      else if (window.adeolaPersistPrivateData) {
        const localData = JSON.parse(localStorage.getItem("adeola27-data-v1") || "{}");
        await window.adeolaPersistPrivateData(localData);
      }
      window.adeolaRenderAdmin();
      return;
    }

    const token = await user.getIdTokenResult(true);
    if (token.claims.role === "invitee") {
      const snapshot = await getDoc(doc(db, "adeola27", "publicProgramme"));
      window.renderInvitee?.(snapshot.exists() ? snapshot.data().events : []);
      return;
    }

    await signOut(auth);
    const message = document.getElementById("authMessage");
    if (message) message.textContent = "This account is not authorised for ADEOLA27.";
  } catch (error) {
    console.error("ADEOLA27 Firebase access error:", error);
    const message = document.getElementById("authMessage");
    if (message) message.textContent = window.adeolaAuthError(error);
    await signOut(auth);
  }
});
