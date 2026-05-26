import { initializeApp, getApps } from 'firebase/app';
import { getFirestore } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: "AIzaSyC3gAGIRl04F_SxqBKGKWQ8ih17F2g91_g",
  authDomain: "germanword-9ad30.firebaseapp.com",
  projectId: "germanword-9ad30",
  storageBucket: "germanword-9ad30.firebasestorage.app",
  messagingSenderId: "756937352205",
  appId: "1:756937352205:web:83b2de2017821dbb976144",
  measurementId: "G-9ZFXZ9ETBJ"
};

// Initialize Firebase only if not already initialized
const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApps()[0];

// Get Firestore instance
export const db = getFirestore(app);

export default app;
