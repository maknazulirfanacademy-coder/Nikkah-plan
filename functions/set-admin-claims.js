/* Trusted setup script. Never deploy service-account credentials with the website. */
const {initializeApp,applicationDefault}=require("firebase-admin/app");
const {getAuth}=require("firebase-admin/auth");
initializeApp({credential:applicationDefault()});
const emails=(process.env.ADEOLA27_ADMIN_EMAILS||"").split(",").map(x=>x.trim().toLowerCase()).filter(Boolean);
if(emails.length!==2)throw new Error("Set exactly two ADEOLA27_ADMIN_EMAILS.");
(async()=>{for(const email of emails){const u=await getAuth().getUserByEmail(email);await getAuth().setCustomUserClaims(u.uid,{role:"admin"});console.log("Admin role assigned:",email);}process.exit(0);})().catch(e=>{console.error(e);process.exit(1);});
