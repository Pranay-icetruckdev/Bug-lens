// src/context/AuthContext.jsx
import { createContext, useContext, useEffect, useState } from 'react';
import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signInWithPopup,
  signOut,
  onAuthStateChanged,
  sendPasswordResetEmail,
  GithubAuthProvider,
} from 'firebase/auth';
import { auth, googleProvider, githubProvider } from '../firebase';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [githubToken, setGithubToken] = useState(
    () => localStorage.getItem('gh_token') || null
  );
  
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (u) => {
      setUser(u);
      setLoading(false);
    });
    return unsubscribe;
  }, []);

  const loginEmail = (email, password) =>
    signInWithEmailAndPassword(auth, email, password);

  const registerEmail = (email, password) =>
    createUserWithEmailAndPassword(auth, email, password);

  const loginGoogle = () => signInWithPopup(auth, googleProvider);

  const loginGithub = async () => {
    const result = await signInWithPopup(auth, githubProvider);
    // Extract GitHub OAuth token for API calls
    const credential = GithubAuthProvider.credentialFromResult(result);
    if (credential?.accessToken) {
      setGithubToken(credential.accessToken);
      localStorage.setItem('gh_token', credential.accessToken);
    }
    return result;
  };

  const logout = () => {
    localStorage.removeItem('gh_token');
    setGithubToken(null);
    return signOut(auth);
  };

  const resetPassword = (email) => sendPasswordResetEmail(auth, email);

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        githubToken,
        loginEmail,
        registerEmail,
        loginGoogle,
        loginGithub,
        logout,
        resetPassword,
      }}
    >
      {!loading && children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
