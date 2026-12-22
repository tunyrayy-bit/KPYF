// src/context/AuthContext.tsx
import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, User } from 'firebase/auth';
import { auth, googleAuthProvider } from '../lib/firebase';
import { AthleteRecord, MemberRecord, RaceResult } from '../types';

export interface AccountProfileBundle {
  user: {
    id: number;
    uid: string;
    email: string;
    displayName: string;
    role: string;
  };
  isAdmin: boolean;
  memberProfile: MemberRecord | null;
  athleteProfile: AthleteRecord | null;
  athleteResult: RaceResult | null;
  eventRegistrations: Array<{
    id: number;
    eventId: number;
    eventTitle: string;
    eventDate: string;
    location: string;
  }>;
  volunteerApplications: Array<{
    id: number;
    roleType: string;
    status: string;
    assignedTeam: string;
    createdAt: string;
  }>;
  notifications: Array<{
    id: number;
    registrationType: string;
    triggerEvent: string;
    referenceCode: string;
    subject: string;
    bodyText: string;
    deliveryStatus: string;
    deliveryMode: string;
    createdAt: string;
    sentAt: string | null;
  }>;
}

interface AuthContextValue {
  firebaseUser: User | null;
  idToken: string | null;
  account: AccountProfileBundle | null;
  loading: boolean;
  authError: string | null;
  signInWithGoogle: () => Promise<void>;
  logout: () => Promise<void>;
  refreshAccount: () => Promise<void>;
  authFetch: (url: string, options?: RequestInit) => Promise<Response>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [idToken, setIdToken] = useState<string | null>(null);
  const [account, setAccount] = useState<AccountProfileBundle | null>(null);
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);

  const syncAccount = useCallback(async (user: User | null) => {
    if (!user) {
      setIdToken(null);
      setAccount(null);
      setLoading(false);
      return;
    }
    try {
      const token = await user.getIdToken();
      setIdToken(token);
      let lastRes: Response | null = null;
      for (let attempt = 1; attempt <= 3; attempt++) {
        try {
          const res = await fetch('/api/auth/me', {
            headers: { Authorization: `Bearer ${token}` },
          });
          lastRes = res;
          if (res.ok || res.status < 500) break;
        } catch {
          if (attempt === 3) throw new Error('Network error');
        }
        await new Promise((r) => setTimeout(r, 800 * attempt));
      }
      if (lastRes?.ok) {
        const data = (await lastRes.json()) as AccountProfileBundle;
        setAccount(data);
        setAuthError(null);
      } else {
        setAuthError('Signed in, but unable to synchronize account profile right now. Please refresh.');
      }
    } catch (err) {
      console.error('Auth sync error:', err);
      setAuthError('Unable to verify session with server. Please try again.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (user) => {
      setFirebaseUser(user);
      syncAccount(user);
    });
    return () => unsub();
  }, [syncAccount]);

  const signInWithGoogle = async () => {
    setAuthError(null);
    try {
      const cred = await signInWithPopup(auth, googleAuthProvider);
      await syncAccount(cred.user);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Google Sign-In was cancelled or failed.';
      setAuthError(message);
    }
  };

  const logout = async () => {
    await signOut(auth);
    setIdToken(null);
    setAccount(null);
  };

  const refreshAccount = async () => {
    await syncAccount(auth.currentUser);
  };

  const authFetch = useCallback(
    async (url: string, options: RequestInit = {}) => {
      const currentUser = auth.currentUser;
      const freshToken = currentUser ? await currentUser.getIdToken() : idToken;
      const headers = new Headers(options.headers || {});
      if (freshToken) {
        headers.set('Authorization', `Bearer ${freshToken}`);
      }
      if (!headers.has('Content-Type') && options.body && typeof options.body === 'string') {
        headers.set('Content-Type', 'application/json');
      }
      return fetch(url, { ...options, headers });
    },
    [idToken]
  );

  return (
    <AuthContext.Provider
      value={{
        firebaseUser,
        idToken,
        account,
        loading,
        authError,
        signInWithGoogle,
        logout,
        refreshAccount,
        authFetch,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
