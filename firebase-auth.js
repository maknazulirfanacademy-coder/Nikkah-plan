import { initializeApp } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-app.js";
import { getAuth, signInWithEmailAndPassword, createUserWithEmailAndPassword, sendEmailVerification, onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-auth.js";
import { getFirestore, doc, getDoc, setDoc, updateDoc, collection, getDocs, query, where, serverTimestamp } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js";
import { firebaseConfig } from "./firebase-config.js";

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const ADMIN_EMAILS = new Set(["quadrishittu40@gmail.com", "ibrahimolamideraimo@gmail.com"]);
const isAdminEmail = email => ADMIN_EMAILS.has(String(email || "").trim().toLowerCase());
const configured = Boolean(firebaseConfig.apiKey && firebaseConfig.projectId && firebaseConfig.apiKey !== "PASTE_FIREBASE_API_KEY" && firebaseConfig.projectId !== "YOUR_PROJECT_ID");
let registrationInProgress = false;

window.adeolaAuthError = error => {
  const code = error?.code || "";
  if (code.includes("invalid-credential") || code.includes("wrong-password") || code.includes("user-not-found")) return "The email or password is incorrect. Check your details or reset the password.";
  if (code.includes("email-already-in-use")) return "This email already has an ADEOLA27 account. Please sign in instead.";
  if (code.includes("weak-password")) return "Choose a password with at least 6 characters.";
  if (code.includes("too-many-requests")) return "Too many attempts. Wait a while before trying again.";
  if (code.includes("unauthorized-domain")) return "This website domain is not authorised in Firebase Authentication.";
  if (code.includes("permission-denied")) return "Firestore rules are not updated for invitee self-registration. Publish the supplied firestore.rules file.";
  return error?.message || "Unable to complete this request. Please try again.";
};

window.adeolaFirebaseSignIn = async (email, password, expectedRole) => {
  if (!configured) throw new Error("Firebase is not configured in firebase-config.js.");
  const normalizedEmail = String(email || "").trim().toLowerCase();
  if (expectedRole === "admin" && !isAdminEmail(normalizedEmail)) throw new Error("This email is not one of the two ADEOLA27 administrator accounts.");
  const credential = await signInWithEmailAndPassword(auth, normalizedEmail, password);
  if (expectedRole === "admin" && !isAdminEmail(credential.user.email)) {
    await signOut(auth); throw new Error("This account is not authorised as an administrator.");
  }
  if (expectedRole === "invitee") {
    const membership = await getDoc(doc(db, "adeola27", "invitees", credential.user.uid));
    if (!membership.exists() || membership.data().status !== "approved") {
      await signOut(auth); throw new Error("Your registration is awaiting approval. You can sign in after the couple approves it.");
    }
    if (!credential.user.emailVerified) {
      await signOut(auth); throw new Error("Please verify your email using the link sent to your inbox, then sign in again.");
    }
  }
};

window.adeolaRegisterInvitee = async (name, email, password) => {
  if (!configured) throw new Error("Firebase is not configured.");
  const cleanName = String(name || "").trim();
  const cleanEmail = String(email || "").trim().toLowerCase();
  if (cleanName.length < 2) throw new Error("Enter your full name.");
  if (!cleanEmail || isAdminEmail(cleanEmail)) throw new Error("Enter a valid guest email address, not an administrator email.");
  if (String(password || "").length < 6) throw new Error("Password must contain at least 6 characters.");
  registrationInProgress = true;
  try {
    const credential = await createUserWithEmailAndPassword(auth, cleanEmail, password);
    await setDoc(doc(db, "adeola27", "invitees", credential.user.uid), {
      uid: credential.user.uid, name: cleanName, email: cleanEmail,
      status: "pending", createdAt: serverTimestamp()
    });
    await sendEmailVerification(credential.user);
    await signOut(auth);
    return true;
  } finally { registrationInProgress = false; }
};

window.adeolaLoadInvitees = async () => {
  if (!isAdminEmail(auth.currentUser?.email)) throw new Error("Administrator access required.");
  const snap = await getDocs(collection(db, "adeola27", "invitees"));
  return snap.docs.map(d => ({ id: d.id, ...d.data() }));
};
window.adeolaSetInviteeStatus = async (uid, status) => {
  if (!isAdminEmail(auth.currentUser?.email)) throw new Error("Administrator access required.");
  if (!['approved','rejected'].includes(status)) throw new Error("Invalid approval status.");
  await updateDoc(doc(db, "adeola27", "invitees", uid), { status, reviewedAt: serverTimestamp(), reviewedBy: auth.currentUser.uid });
};
window.adeolaSignOut = () => signOut(auth);

window.adeolaPersistPrivateData = async data => {
  const user = auth.currentUser;
  if (!user || !isAdminEmail(user.email)) throw new Error("One of the two ADEOLA27 administrator accounts is required.");
  await setDoc(doc(db, "adeola27", "privatePlanner"), { ...data, updatedAt: serverTimestamp(), updatedBy: user.uid }, { merge: true });
  await setDoc(doc(db, "adeola27", "publicProgramme"), {
    events: (data.events || []).map(({ day, title, desc, time, venue }) => ({ day, title, desc, time, venue })),
    weddingDates: "27–29 August 2027", updatedAt: serverTimestamp()
  }, { merge: true });
};

onAuthStateChanged(auth, async user => {
  if (!user) { if (document.getElementById("app")) window.unlock?.(); return; }
  if (registrationInProgress) return;
  try {
    if (isAdminEmail(user.email)) {
      const snapshot = await getDoc(doc(db, "adeola27", "privatePlanner"));
      if (snapshot.exists()) window.adeolaApplyCloudData(snapshot.data());
      else if (window.adeolaPersistPrivateData) await window.adeolaPersistPrivateData(JSON.parse(localStorage.getItem("adeola27-data-v1") || "{}"));
      window.adeolaRenderAdmin(); return;
    }
    const membership = await getDoc(doc(db, "adeola27", "invitees", user.uid));
    if (membership.exists() && membership.data().status === "approved" && user.emailVerified) {
      const snapshot = await getDoc(doc(db, "adeola27", "publicProgramme"));
      window.renderInvitee?.(snapshot.exists() ? snapshot.data().events : [], membership.data()); return;
    }
    window.renderInviteePending?.(membership.exists() ? membership.data().status : "pending", !user.emailVerified);
  } catch (error) {
    console.error("ADEOLA27 Firebase access error:", error);
    const message = document.getElementById("authMessage"); if (message) message.textContent = window.adeolaAuthError(error);
    await signOut(auth);
  }
});
