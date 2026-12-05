import { initializeApp } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-app.js";
import { getAuth, signInWithEmailAndPassword, onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-auth.js";
import { getFirestore, doc, getDoc, setDoc, serverTimestamp } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js";
import { firebaseConfig } from "./firebase-config.js";
const app = initializeApp(firebaseConfig), auth = getAuth(app), db = getFirestore(app);
const configured = firebaseConfig.apiKey !== "PASTE_FIREBASE_API_KEY" && firebaseConfig.projectId !== "YOUR_PROJECT_ID";
window.adeolaAuthError = e => {
 const c=e?.code||"";
 if(c.includes("invalid-credential")||c.includes("wrong-password")||c.includes("user-not-found")) return "Email/password is incorrect or this account is not authorised.";
 if(c.includes("too-many-requests")) return "Too many attempts. Please wait and try again.";
 if(c.includes("unauthorized-domain")) return "Add this website domain to Firebase Authentication → Authorized domains.";
 return e?.message || "Unable to sign in. Contact an ADEOLA27 administrator.";
};
window.adeolaFirebaseSignIn = async (email,password,expectedRole) => {
 if(!configured) throw new Error("Firebase is not configured. Add your Web App values to firebase-config.js.");
 const cred=await signInWithEmailAndPassword(auth,email,password), token=await cred.user.getIdTokenResult(true);
 if(token.claims.role!==expectedRole){await signOut(auth);throw new Error(expectedRole==="admin"?"This is not one of the two authorised administrator accounts.":"This account is not registered as an ADEOLA27 invitee.");}
};
window.adeolaSignOut=()=>signOut(auth);
window.adeolaPersistPrivateData=async d=>{
 const u=auth.currentUser;if(!u)throw new Error("Not signed in");
 const t=await u.getIdTokenResult();if(t.claims.role!=="admin")throw new Error("Administrator permission required.");
 await setDoc(doc(db,"adeola27","privatePlanner"),{...d,updatedAt:serverTimestamp(),updatedBy:u.uid},{merge:true});
 await setDoc(doc(db,"adeola27","publicProgramme"),{events:(d.events||[]).map(({day,title,desc,time,venue})=>({day,title,desc,time,venue})),weddingDates:"27–29 August 2027",updatedAt:serverTimestamp()},{merge:true});
};
onAuthStateChanged(auth,async u=>{
 if(!u){if(document.getElementById("app"))window.unlock?.();return;}
 try{
  const token=await u.getIdTokenResult(true),role=token.claims.role;
  if(role==="admin"){
   const s=await getDoc(doc(db,"adeola27","privatePlanner"));
   if(s.exists())window.adeolaApplyCloudData(s.data());
   else if(window.adeolaPersistPrivateData)await window.adeolaPersistPrivateData(JSON.parse(localStorage.getItem("adeola27-data-v1")||"{}"));
   window.adeolaRenderAdmin();
  }else if(role==="invitee"){
   const s=await getDoc(doc(db,"adeola27","publicProgramme"));
   const events=s.exists()?s.data().events:[];
   window.renderInvitee?.(events);
  }else{await signOut(auth);const m=document.getElementById("authMessage");if(m)m.textContent="No ADEOLA27 access role is assigned to this account.";}
 }catch(e){console.error(e);await signOut(auth);}
});
