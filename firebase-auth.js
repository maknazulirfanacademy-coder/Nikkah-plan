import { initializeApp } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-app.js";
import { getAuth, signInWithEmailAndPassword, createUserWithEmailAndPassword, updateProfile, onAuthStateChanged, signOut, sendPasswordResetEmail } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-auth.js";
import { getFirestore, doc, getDoc, setDoc, updateDoc, collection, getDocs, serverTimestamp } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js";
import { firebaseConfig } from "./firebase-config.js";

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const ADMIN_EMAILS = new Set(["quadrishittu40@gmail.com","ibrahimolamideraimo@gmail.com"]);
const isAdminEmail = email => ADMIN_EMAILS.has(String(email || "").trim().toLowerCase());
let registrationMode = false;
const inviteeDoc = uid => doc(db,"adeola27","invitees","records",uid);
const configured = Boolean(firebaseConfig.apiKey && firebaseConfig.projectId);

window.adeolaAuthError = error => {
  const code=error?.code||"";
  if(code.includes("email-already-in-use")) return "This email already has an account. Please sign in instead.";
  if(code.includes("invalid-credential")||code.includes("wrong-password")||code.includes("user-not-found")) return "The email or password is incorrect.";
  if(code.includes("weak-password")) return "Choose a password with at least 8 characters.";
  if(code.includes("permission-denied")) return "Firebase rules denied this action. Publish the matching firestore.rules file.";
  if(code.includes("unauthorized-domain")) return "This website domain is not authorised in Firebase Authentication.";
  if(code.includes("too-many-requests")) return "Too many attempts. Please wait before trying again.";
  return error?.message||"The request could not be completed.";
};

window.adeolaFirebaseSignIn=async(email,password,expectedRole)=>{
  if(!configured) throw new Error("Firebase is not configured.");
  const normalized=String(email||"").trim().toLowerCase();
  if(expectedRole==="admin"&&!isAdminEmail(normalized)) throw new Error("This is not an authorised ADEOLA27 administrator email.");
  registrationMode = false;
  await signInWithEmailAndPassword(auth,normalized,password);
};

window.adeolaRegisterInvitee=async({name,email,password})=>{
  if(!configured) throw new Error("Firebase is not configured.");
  const normalized=String(email||"").trim().toLowerCase();
  const displayName=String(name||"").trim();
  if(displayName.length<2||!normalized.includes("@")||String(password||"").length<8) throw new Error("Enter your full name, valid email and a password of at least 8 characters.");
  if(isAdminEmail(normalized)) throw new Error("Administrator email addresses cannot register as invitees.");
  registrationMode = true;
  const credential=await createUserWithEmailAndPassword(auth,normalized,password);
  try {
    await updateProfile(credential.user,{displayName});
    await setDoc(inviteeDoc(credential.user.uid),{uid:credential.user.uid,name:displayName,email:normalized,status:"pending",createdAt:serverTimestamp()});
  } catch(error) { await signOut(auth); throw error; }
  await signOut(auth);
  return true;
};

window.adeolaLoadInvitees=async()=>{
  const user=auth.currentUser;
  if(!user||!isAdminEmail(user.email)) throw new Error("Administrator sign-in is required.");
  const snap=await getDocs(collection(db,"adeola27","invitees","records"));
  return snap.docs.map(d=>({id:d.id,...d.data()}));
};

window.adeolaReviewInvitee=async(uid,status)=>{
  const user=auth.currentUser;
  if(!user||!isAdminEmail(user.email)) throw new Error("Administrator sign-in is required.");
  if(!["approved","rejected"].includes(status)) throw new Error("Invalid review status.");
  await updateDoc(inviteeDoc(uid),{status,reviewedAt:serverTimestamp(),reviewedBy:user.email});
};

window.adeolaSignOut=()=>signOut(auth);
window.adeolaSendPasswordReset=async email=>{
  const normalized=String(email||"").trim().toLowerCase();
  if(!isAdminEmail(normalized)) throw new Error("Enter one of the two authorised administrator email addresses first.");
  await sendPasswordResetEmail(auth,normalized);
};

window.adeolaPersistPrivateData=async data=>{
  const user=auth.currentUser;
  if(!user||!isAdminEmail(user.email)) throw new Error("One of the two ADEOLA27 administrator accounts is required.");
  await setDoc(doc(db,"adeola27","privatePlanner"),{...data,updatedAt:serverTimestamp(),updatedBy:user.uid},{merge:true});
  await setDoc(doc(db,"adeola27","publicProgramme"),{events:(data.events||[]).map(({day,title,desc,time,venue})=>({day,title,desc,time,venue})),weddingDates:"27–29 August 2027",updatedAt:serverTimestamp()},{merge:true});
};

onAuthStateChanged(auth,async user=>{
  if(registrationMode) return;
  if(!user){if(document.getElementById("app")) window.unlock?.();return;}
  try{
    if(isAdminEmail(user.email)){
      const snapshot=await getDoc(doc(db,"adeola27","privatePlanner"));
      if(snapshot.exists()) window.adeolaApplyCloudData(snapshot.data());
      else {const local=JSON.parse(localStorage.getItem("adeola27-data-v1")||"{}");await window.adeolaPersistPrivateData(local);}
      window.adeolaRenderAdmin();return;
    }
    const membership=await getDoc(inviteeDoc(user.uid));
    if(!membership.exists()||membership.data().status!=="approved"){
      const status=membership.exists()?membership.data().status:"not registered";
      await signOut(auth);
      const message=document.getElementById("authMessage");
      if(message) message.textContent=status==="pending"?"Your request is awaiting administrator approval.":status==="rejected"?"Your invitee request was not approved. Contact the couple.":"No invitee registration was found for this account.";
      return;
    }
    const programme=await getDoc(doc(db,"adeola27","publicProgramme"));
    window.renderInvitee?.(programme.exists()?programme.data().events:[]);
  }catch(error){
    console.error("ADEOLA27 Firebase access error:",error);
    const message=document.getElementById("authMessage");if(message)message.textContent=window.adeolaAuthError(error);
    await signOut(auth);
  }
});
