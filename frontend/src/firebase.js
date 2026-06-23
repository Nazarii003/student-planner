import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";

const firebaseConfig = {
  apiKey: "AIzaSyAcOFmdqhIBB6UZ63rhgUXGmwJdUK_6Rls",
  authDomain: "student-planner-23b55.firebaseapp.com",
  projectId: "student-planner-23b55",
  storageBucket: "student-planner-23b55.firebasestorage.app",
  messagingSenderId: "864115891678",
  appId: "1:864115891678:web:94dfe6bf0f05426e90514f",
  measurementId: "G-5CR1B7DPY2"
}

// Firebase initialization
const app = initializeApp(firebaseConfig);

// Export auth, to use it on the login page
export const auth = getAuth(app);