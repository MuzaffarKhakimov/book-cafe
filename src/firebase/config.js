
import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";
import { getAuth } from "firebase/auth";

const firebaseConfig = {
  apiKey: "AIzaSyD7x3BWKWK97mVbqTHTQyMwfguaZR84Gus",
  authDomain: "book-cafe-9c4c2.firebaseapp.com",
  projectId: "book-cafe-9c4c2",
  storageBucket: "book-cafe-9c4c2.firebasestorage.app",
  messagingSenderId: "63888998088",
  appId: "1:63888998088:web:8633ae99967d647b27effd",
  measurementId: "G-BFXYEJN4HD"
};

const app = initializeApp(firebaseConfig);

export const db = getFirestore(app);
export const auth = getAuth(app);
