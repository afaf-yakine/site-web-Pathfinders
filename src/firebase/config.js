// src/firebase/config.js
import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

// These are your actual project values from the Firebase Console
const firebaseConfig = {
  apiKey: "AIzaSyDHlrEoXO3LQypfOTH0Ifx0wg7RVEE5rD8",
  authDomain: "condor-application-14288.firebaseapp.com",
  projectId: "condor-application-14288",
  storageBucket: "condor-application-14288.firebasestorage.app",
  messagingSenderId: "567554381312",
  appId: "1:567554381312:web:7fc4b5f386d3b0e7ad2ae5",
  measurementId: "G-HYW4J7DW7E"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Export the services you need (Auth and Firestore)
export const auth = getAuth(app);
export const db = getFirestore(app);

export default app;