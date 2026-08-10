import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";
import { getAuth } from "firebase/auth";

const firebaseConfig = {
  apiKey: "AIzaSyC9CfLrpWPmOdtCwmUAtOVMuU4oaVhP900",
  authDomain: "smart-home-monitoring-f1d87.firebaseapp.com",
  projectId: "smart-home-monitoring-f1d87",
  storageBucket: "smart-home-monitoring-f1d87.firebasestorage.app",
  messagingSenderId: "19559521376",
  appId: "1:19559521376:web:1d0ab5a1e7a4a7a6487705"
};

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);
export const auth = getAuth(app);
