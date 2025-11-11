
import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import { getStorage } from "firebase/storage";

// Your web app's Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyBtos5D7h8bH3vfwwvOdD_YAuQWdhypjnM",
  authDomain: "smart-fuel-station-e083b.firebaseapp.com",
  projectId: "smart-fuel-station-e083b",
  storageBucket: "smart-fuel-station-e083b.firebasestorage.app",
  messagingSenderId: "946382506435",
  appId: "1:946382506435:web:3f346d910d012621ff9576",
  measurementId: "G-0HVBVKSK5H"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);
export const storage = getStorage(app);
