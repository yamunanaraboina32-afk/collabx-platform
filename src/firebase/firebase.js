import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyDlJAnpznTahEu1EYE1Bu1gQaLjy0o2N1o",
  authDomain: "brand-collab.firebaseapp.com",
  projectId: "brand-collab",
  storageBucket: "brand-collab.firebasestorage.app",
  messagingSenderId: "748641598524",
  appId: "1:748641598524:web:2837ea5abcf8962ef0d739",
  measurementId: "G-JS0YDZQ53W"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Initialize Authentication and Firestore
const auth = getAuth(app);
const db = getFirestore(app);

export { auth, db };
