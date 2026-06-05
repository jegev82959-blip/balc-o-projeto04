import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";
import { getAuth } from "firebase/auth";

const firebaseConfig = {
  apiKey: "AIzaSyAdmIb3hJoL4nZrLGSxeYqDV5WfhipGB28",
  authDomain: "balcao01-b111e.firebaseapp.com",
  projectId: "balcao01-b111e",
  storageBucket: "balcao01-b111e.firebasestorage.app",
  messagingSenderId: "504627579138",
  appId: "1:504627579138:web:9c08a0949e96123777da1b",
  measurementId: "G-813CG09S7S"
};

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);
export const auth = getAuth(app);
