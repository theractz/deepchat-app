'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut as firebaseSignOut } from 'firebase/auth';
import { getFirebaseAuth, googleProvider } from '@/lib/firebase-client';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState(null);
  const [loggingIn, setLoggingIn] = useState(false);

  useEffect(() => {
    let unsubscribe;
    try {
      const auth = getFirebaseAuth();
      unsubscribe = onAuthStateChanged(
        auth,
        (nextUser) => {
          setUser(nextUser);
          setError(null);
          setReady(true);
        },
        (authError) => {
          setError(authError);
          setReady(true);
        }
      );
    } catch (authError) {
      setError(authError);
      setReady(true);
    }
    return () => {
      if (unsubscribe) unsubscribe();
    };
  }, []);

  const signIn = useCallback(async () => {
    if (loggingIn) return;
    setLoggingIn(true);
    setError(null);
    try {
      await signInWithPopup(getFirebaseAuth(), googleProvider());
    } catch (authError) {
      if (
        authError?.code !== 'auth/popup-closed-by-user' &&
        authError?.code !== 'auth/cancelled-popup-request'
      ) {
        setError(authError);
      }
      throw authError;
    } finally {
      setLoggingIn(false);
    }
  }, [loggingIn]);

  const signOut = useCallback(async () => {
    await firebaseSignOut(getFirebaseAuth());
  }, []);

  const getIdToken = useCallback(
    async (forceRefresh = false) => {
      if (!user) return null;
      return user.getIdToken(forceRefresh);
    },
    [user]
  );

  const value = useMemo(
    () => ({ user, ready, error, loggingIn, signIn, signOut, getIdToken }),
    [user, ready, error, loggingIn, signIn, signOut, getIdToken]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within AuthProvider');
  return context;
}
