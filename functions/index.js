const { onCall, HttpsError } = require("firebase-functions/v2/https");
const { initializeApp } = require("firebase-admin/app");
const { getAuth } = require("firebase-admin/auth");
initializeApp();
exports.createInvitee = onCall(async request => {
 if(!request.auth || request.auth.token.role !== "admin") throw new HttpsError("permission-denied","Administrator access required.");
 const {email,password,displayName}=request.data||{};
 if(typeof email!=="string"||!email.includes("@")||typeof password!=="string"||password.length<12||typeof displayName!=="string"||!displayName.trim())
  throw new HttpsError("invalid-argument","Provide a valid email, name, and password of at least 12 characters.");
 try{
  const user=await getAuth().createUser({email:email.trim().toLowerCase(),password,displayName:displayName.trim(),emailVerified:false});
  await getAuth().setCustomUserClaims(user.uid,{role:"invitee"});
  return {uid:user.uid,email:user.email,displayName:user.displayName};
 }catch(e){if(e.code==="auth/email-already-exists")throw new HttpsError("already-exists","This email already has an account.");throw new HttpsError("internal","Unable to create invitee account.");}
});
