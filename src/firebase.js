// src/firebase.js
// Replace the config below with your actual Firebase project credentials
// from: https://console.firebase.google.com → Project Settings → Your apps → SDK setup

import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider, GithubAuthProvider } from 'firebase/auth';

const firebaseConfig = {
  apiKey: "AIzaSyBxEbncMI8hrY_9ZE0sc-cxGBVS_PfkJwY", // Add your Firebase API key
  authDomain: "bug-finder-24cbd.firebaseapp.com",
  projectId: "bug-finder-24cbd",
  storageBucket: "bug-finder-24cbd.firebasestorage.app",
  messagingSenderId: "456670127236",
  appId: "1:456670127236:web:d472a32cfa4c84b03c4ed1",
  measurementId: "G-LP66RR5VN4"
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
export const githubProvider = new GithubAuthProvider();

// Add GitHub repo scope for accessing repos
githubProvider.addScope('repo');

export default app;
