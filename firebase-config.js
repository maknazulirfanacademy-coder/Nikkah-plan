
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import {
  getAuth
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import {
  getFirestore
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyCz8EgrY94tgG9iFXKghtxNZ7EVQOAUhns",
  authDomain: "adeola27-2e6e1.firebaseapp.com",
  projectId: "adeola27-2e6e1",
  storageBucket: "adeola27-2e6e1.firebasestorage.app",
  messagingSenderId: "273781979003",
  appId: "1:273781979003:web:ac3d58174d55d184942fde",
  measurementId: "G-880FMVV7LT"
};

const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);
export const db = getFirestore(app);
export { firebaseConfig };
