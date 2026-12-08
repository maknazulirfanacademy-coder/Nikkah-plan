import { initializeApp } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-app.js";
import {
  getAuth, signInWithEmailAndPassword, createUserWithEmailAndPassword,
  onAuthStateChanged, signOut, sendEmailVerification
} from "https://www.gstatic.com/firebasejs/11.10.0/firebase-auth.js";
import {
  getFirestore, doc, getDoc, setDoc, serverTimestamp, onSnapshot,
  collection, addDoc, query, orderBy, limit, updateDoc
} from "https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js";
import { firebaseConfig } from "./firebase-config.js";

const app=initializeApp(firebaseConfig),auth=getAuth(app),db=getFirestore(app);
const configured=firebaseConfig.apiKey!=="PASTE_FIREBASE_API_KEY"&&firebaseConfig.projectId!=="YOUR_PROJECT_ID";
const ADMIN_ACCOUNTS=[
 {email:"quadrishittu40@gmail.com",name:"Shittu Quadri Adeshina"},
 {email:"ibrahimolamideraimo@gmail.com",name:"Ibrahim Olamide Raimo"}
];
const HEARTBEAT_MS=25000,STALE_AFTER_MS=75000;
let heartbeatTimer=null,presenceUnsubscribers=[],auditUnsubscribe=null,inviteeUnsubscribe=null,activeAdmin=false;
let registeringUid=null,registrationJustCompleted=false,suppressNextUnlock=false;

window.adeolaAuthError=e=>{
 const c=e?.code||"";
 if(c.includes("email-already-in-use"))return "This email already has an account. Use Invitee login instead.";
 if(c.includes("invalid-email"))return "Enter a valid email address.";
 if(c.includes("weak-password"))return "Choose a password with at least 6 characters.";
 if(c.includes("invalid-credential")||c.includes("wrong-password")||c.includes("user-not-found"))return "Email/password is incorrect or this account is not authorised.";
 if(c.includes("too-many-requests"))return "Too many attempts. Please wait and try again.";
 if(c.includes("unauthorized-domain"))return "Add this website domain to Firebase Authentication → Authorized domains.";
 if(c.includes("permission-denied"))return "Firebase denied this action. Confirm that the published Firestore rules match the ADEOLA27 rules.";
 return e?.message||"Unable to complete the request. Please try again.";
};
function esc(v=""){return String(v).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
function isAdminEmail(email){return ADMIN_ACCOUNTS.some(a=>a.email===String(email||"").toLowerCase());}
function isVerifiedAdmin(user,token){return !!user&&isAdminEmail(user.email)&&user.emailVerified===true&&token?.claims?.email_verified===true;}
async function currentAdmin(){
 const u=auth.currentUser;if(!u)return false;
 const token=await u.getIdTokenResult();return isVerifiedAdmin(u,token);
}
function stopMonitoring(){
 if(heartbeatTimer){clearInterval(heartbeatTimer);heartbeatTimer=null;}
 presenceUnsubscribers.forEach(fn=>{try{fn();}catch{}});presenceUnsubscribers=[];
 if(auditUnsubscribe){auditUnsubscribe();auditUnsubscribe=null;}
 if(inviteeUnsubscribe){inviteeUnsubscribe();inviteeUnsubscribe=null;}
 document.removeEventListener("visibilitychange",handleVisibility);
 window.removeEventListener("pagehide",handlePageHide);
 activeAdmin=false;
}
function showMonitorError(e){
 const list=document.getElementById("monitorAudit");
 if(list)list.innerHTML=`<li style="color:#a34b50">Monitoring could not load: ${esc(e?.message||"Check connection and Firestore rules.")}</li>`;
 console.error("ADEOLA27 monitoring error",e);
}
async function writePresence(status){
 const u=auth.currentUser;if(!u||!activeAdmin)return;
 try{await setDoc(doc(db,"adeola27","adminPresence","users",u.uid),{uid:u.uid,email:(u.email||"").toLowerCase(),status,lastSeen:serverTimestamp(),updatedAt:serverTimestamp()},{merge:true});}
 catch(e){showMonitorError(e);}
}
function formatTime(ts){
 if(!ts)return "Time not available";
 const d=typeof ts.toDate==="function"?ts.toDate():new Date(ts);
 if(Number.isNaN(d.getTime()))return "Time not available";
 return new Intl.DateTimeFormat("en-NG",{dateStyle:"medium",timeStyle:"short",timeZone:"Africa/Lagos"}).format(d);
}
function renderPresence(account,p){
 const root=document.getElementById("monitorPeople");if(!root)return;
 const lastDate=p?.lastSeen?(typeof p.lastSeen.toDate==="function"?p.lastSeen.toDate():new Date(p.lastSeen)):null;
 const online=!!p&&p.status==="online"&&lastDate&&!Number.isNaN(lastDate.getTime())&&Date.now()-lastDate.getTime()<STALE_AFTER_MS;
 const idx=ADMIN_ACCOUNTS.findIndex(a=>a.email===account.email);
 const card=`<div class="monitor-person" data-admin-index="${idx}"><strong>${esc(account.name)}</strong><div><span class="monitor-dot ${online?"online":""}"></span>${online?"Online":"Offline"}</div><div class="monitor-meta">${esc(account.email)}<br>Last activity: ${esc(formatTime(p?.lastSeen))}</div></div>`;
 const old=root.querySelector(`[data-admin-index="${idx}"]`);if(old)old.outerHTML=card;else root.insertAdjacentHTML("beforeend",card);
}
function handleVisibility(){if(activeAdmin)writePresence(document.visibilityState==="visible"?"online":"offline");}
function handlePageHide(){if(activeAdmin)writePresence("offline");}
function renderInviteeReview(snapshot){
 const root=document.getElementById("inviteeReviewList");if(!root)return;
 const pending=snapshot.docs.filter(d=>d.data().status==="pending");
 if(!pending.length){root.innerHTML='<p class="muted">There are no invitee registrations awaiting approval.</p>';return;}
 root.innerHTML=pending.map(d=>{
  const x=d.data(),uid=esc(d.id);
  return `<div class="invitee-review-row"><div><strong>${esc(x.name||"Invitee")}</strong><div class="monitor-meta">${esc(x.email||"")} · Registered ${esc(formatTime(x.createdAt))}</div></div><div class="invitee-review-actions"><button class="btn" type="button" onclick="window.adeolaReviewInvitee('${uid}','approved')">Approve</button><button class="btn danger" type="button" onclick="window.adeolaReviewInvitee('${uid}','rejected')">Reject</button></div></div>`;
 }).join("");
}
function startMonitoring(){
 stopMonitoring();const u=auth.currentUser;if(!u)return;activeAdmin=true;
 const panel=document.getElementById("adminMonitorPanel");
 if(panel)panel.innerHTML=`<h3>Administrator online status</h3><div class="monitor-list" id="monitorPeople"></div><h3 style="margin-top:20px">Contribution & adjustment history</h3><p class="monitor-meta">Latest 20 changes by either administrator · West Africa Time</p><ul class="audit-list" id="monitorAudit"><li class="muted">Loading contribution history…</li></ul><h3 style="margin-top:22px">Invitee registration approvals</h3><p class="monitor-meta">Review new invitee accounts. Approved guests can sign in to the invitation portal.</p><div id="inviteeReviewList"><p class="muted">Loading registrations…</p></div>`;
 writePresence("online");heartbeatTimer=setInterval(()=>{if(document.visibilityState==="visible")writePresence("online");},HEARTBEAT_MS);
 document.addEventListener("visibilitychange",handleVisibility);window.addEventListener("pagehide",handlePageHide);
 presenceUnsubscribers.push(onSnapshot(collection(db,"adeola27","adminPresence","users"),snap=>{
  const byEmail=new Map(snap.docs.map(d=>[(d.data().email||"").toLowerCase(),d.data()]));
  ADMIN_ACCOUNTS.forEach(a=>renderPresence(a,byEmail.get(a.email)||null));
 },showMonitorError));
 auditUnsubscribe=onSnapshot(query(collection(db,"adeola27","adjustmentLog","entries"),orderBy("createdAt","desc"),limit(20)),snap=>{
  const list=document.getElementById("monitorAudit");if(!list)return;
  if(snap.empty){list.innerHTML='<li class="muted">No contributions have been recorded yet. New planner changes will appear here.</li>';return;}
  list.innerHTML=snap.docs.map(d=>{const x=d.data();const person=ADMIN_ACCOUNTS.find(a=>a.email===String(x.by||"").toLowerCase());return `<li><strong>${esc(person?.name||x.by||"Administrator")}</strong><br>${esc(x.action||"Planner updated")}<div class="monitor-meta">${esc(x.by||"")} · ${esc(formatTime(x.createdAt))}</div></li>`;}).join("");
 },showMonitorError);
 inviteeUnsubscribe=onSnapshot(collection(db,"adeola27","invitees","records"),renderInviteeReview,showMonitorError);
}
window.adeolaReviewInvitee=async(uid,status)=>{
 if(!["approved","rejected"].includes(status))throw new Error("Invalid review status.");
 if(!(await currentAdmin()))throw new Error("Verified administrator access is required.");
 await updateDoc(doc(db,"adeola27","invitees","records",uid),{
  status,reviewedAt:serverTimestamp(),reviewedBy:(auth.currentUser.email||"").toLowerCase()
 });
};
window.adeolaFirebaseRegisterInvitee=async(name,email,password)=>{
 if(!configured)throw new Error("Firebase is not configured. Check firebase-config.js.");
 const cleanName=String(name||"").trim(),cleanEmail=String(email||"").trim().toLowerCase();
 if(cleanName.length<2)throw new Error("Enter your full name.");
 if(password.length<6)throw new Error("Password must contain at least 6 characters.");
 let cred;
 try{
  cred=await createUserWithEmailAndPassword(auth,cleanEmail,password);
  registeringUid=cred.user.uid;
  await setDoc(doc(db,"adeola27","invitees","records",cred.user.uid),{
   uid:cred.user.uid,name:cleanName,email:cleanEmail,status:"pending",createdAt:serverTimestamp()
  });
  await sendEmailVerification(cred.user);
  registrationJustCompleted=true;
  await signOut(auth);
  return true;
 }catch(e){
  if(cred?.user){try{await signOut(auth);}catch{}}
  throw e;
 }finally{registeringUid=null;}
};
window.adeolaFirebaseSignIn=async(email,password,expectedRole)=>{
 if(!configured)throw new Error("Firebase is not configured. Add your Web App values to firebase-config.js.");
 const cred=await signInWithEmailAndPassword(auth,email.trim(),password);
 const token=await cred.user.getIdTokenResult(true);
 if(expectedRole==="admin"){
  if(!isVerifiedAdmin(cred.user,token)){suppressNextUnlock=true;await signOut(auth);throw new Error("Administrator access requires one of the two authorised email addresses and a verified email.");}
  return true;
 }
 if(expectedRole!=="invitee"){await signOut(auth);throw new Error("Invalid account type.");}
 const inviteeSnap=await getDoc(doc(db,"adeola27","invitees","records",cred.user.uid));
 if(inviteeSnap.exists()){
  const record=inviteeSnap.data();
  if(record.status==="pending"){suppressNextUnlock=true;await signOut(auth);throw new Error("Your registration is awaiting administrator approval.");}
  if(record.status==="rejected"){suppressNextUnlock=true;await signOut(auth);throw new Error("Your invitee registration was not approved. Contact an ADEOLA27 administrator.");}
  if(record.status!=="approved"){suppressNextUnlock=true;await signOut(auth);throw new Error("Your invitee account has not been approved.");}
  if(!cred.user.emailVerified){await sendEmailVerification(cred.user);suppressNextUnlock=true;await signOut(auth);throw new Error("Please verify your email using the link sent to your inbox, then sign in again.");}
  return true;
 }
 // Backward compatibility for invitees created under the previous custom-claim system.
 if(token.claims.role==="invitee")return true;
 suppressNextUnlock=true;await signOut(auth);throw new Error("No invitee registration was found for this account. Select Create invitee account first.");
};
window.adeolaSignOut=async()=>{await writePresence("offline");stopMonitoring();await signOut(auth);};
window.adeolaPersistPrivateData=async(d,action="Updated wedding planner")=>{
 const u=auth.currentUser,t=u?await u.getIdTokenResult():null;
 if(!isVerifiedAdmin(u,t))throw new Error("Verified administrator permission required.");
 await setDoc(doc(db,"adeola27","privatePlanner"),{...d,updatedAt:serverTimestamp(),updatedBy:u.uid},{merge:true});
 await setDoc(doc(db,"adeola27","publicProgramme"),{events:(d.events||[]).map(({day,title,desc,time,venue})=>({day,title,desc,time,venue})),weddingDates:"27–29 August 2027",updatedAt:serverTimestamp()},{merge:true});
 await addDoc(collection(db,"adeola27","adjustmentLog","entries"),{uid:u.uid,by:(u.email||"").toLowerCase(),action:String(action).slice(0,500),createdAt:serverTimestamp()});
};
onAuthStateChanged(auth,async u=>{
 if(u&&registeringUid===u.uid)return;
 stopMonitoring();
 if(!u){
  if(registrationJustCompleted){registrationJustCompleted=false;return;}
  if(suppressNextUnlock){suppressNextUnlock=false;return;}
  if(document.getElementById("app"))window.unlock?.();
  return;
 }
 try{
  const token=await u.getIdTokenResult(true);
  if(isVerifiedAdmin(u,token)){
   const s=await getDoc(doc(db,"adeola27","privatePlanner"));
   if(s.exists())window.adeolaApplyCloudData(s.data());
   else if(window.adeolaPersistPrivateData)await window.adeolaPersistPrivateData(JSON.parse(localStorage.getItem("adeola27-data-v1")||"{}"),"Initial planner data saved");
   window.adeolaRenderAdmin();startMonitoring();return;
  }
  const inviteeSnap=await getDoc(doc(db,"adeola27","invitees","records",u.uid));
  if(inviteeSnap.exists()){
   const record=inviteeSnap.data();
   if(record.status==="pending"){suppressNextUnlock=true;await signOut(auth);window.renderInviteePending?.(record.name||"Guest");return;}
   if(record.status==="rejected"){suppressNextUnlock=true;await signOut(auth);window.renderInviteeRejected?.();return;}
   if(record.status==="approved"){
    if(!u.emailVerified){await sendEmailVerification(u);suppressNextUnlock=true;await signOut(auth);window.unlock?.();window.showLoginType?.("invitee");const m=document.getElementById("authMessage");if(m)m.textContent="Please verify your email using the link sent to your inbox, then sign in again.";return;}
    const s=await getDoc(doc(db,"adeola27","publicProgramme"));window.renderInvitee?.(s.exists()?s.data().events:[]);return;
   }
  }
  if(token.claims.role==="invitee"){
   const s=await getDoc(doc(db,"adeola27","publicProgramme"));window.renderInvitee?.(s.exists()?s.data().events:[]);return;
  }
  suppressNextUnlock=true;await signOut(auth);window.unlock?.();window.showLoginType?.("invitee");const m=document.getElementById("authMessage");if(m)m.textContent="No ADEOLA27 access has been approved for this account. Register as an invitee or contact an administrator.";
 }catch(e){
  console.error(e);const m=document.getElementById("authMessage");if(m)m.textContent="Signed in, but the portal could not load: "+(e?.message||"Check your Firebase permissions.");
 }
});
