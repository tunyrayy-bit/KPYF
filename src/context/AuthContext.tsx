// src/context/AuthContext.tsx
import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  getRedirectResult,
  onAuthStateChanged,
  signInWithPopup,
  signInWithRedirect,
  signOut,
  type User,
} from 'firebase/auth';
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
  signingIn: boolean;
  authError: string | null;
  clearAuthError: () => void;
  signInWithGoogle: (preferRedirect?: boolean) => Promise<void>;
  logout: () => Promise<void>;
  refreshAccount: () => Promise<void>;
  authFetch: (url: string, options?: RequestInit) => Promise<Response>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

function extractApiError(body: unknown, status: number): string {
  if (body && typeof body === 'object') {
    const obj = body as { error?: unknown; message?: unknown; detail?: unknown };
    if (typeof obj.error === 'string' && obj.error.trim()) {
      return typeof obj.detail === 'string' && obj.detail.trim()
        ? `${obj.error} (${obj.detail})`
        : obj.error;
    }
    if (obj.error && typeof obj.error === 'object') {
      const nested = obj.error as { message?: unknown; code?: unknown };
      if (typeof nested.message === 'string' && nested.message.trim()) {
        return nested.message;
      }
      if (typeof nested.code === 'string' && nested.code.trim()) {
        return nested.code;
      }
    }
    if (typeof obj.message === 'string' && obj.message.trim()) {
      return obj.message;
    }
  }
  return `HTTP ${status}`;
}

function formatFirebaseAuthError(err: unknown): string {
  const code =
    err && typeof err === 'object' && 'code' in err && typeof err.code === 'string'
      ? err.code
      : '';
  const host = typeof window !== 'undefined' ? window.location.hostname : 'this domain';

  switch (code) {
    case 'auth/unauthorized-domain':
      return `Google Sign-In is not yet authorised for "${host}". Please ask the administrator to add "${host}" under Firebase Console → Authentication → Settings → Authorised domains, or sign in via the official KPYF app URL.`;
    case 'auth/popup-blocked':
      return 'Your browser blocked the Google Sign-In popup. Tap "Continue with Google Redirect" or allow popups for this site.';
    case 'auth/popup-closed-by-user':
      return 'Google Sign-In window was closed before finishing. Please try again.';
    case 'auth/cancelled-popup-request':
      return 'A sign-in window is already open. Please finish signing in there or try again.';
    case 'auth/operation-not-allowed':
      return 'Google Sign-In is not enabled in the Firebase project settings. Please contact the administrator.';
    case 'auth/network-request-failed':
      return 'Network error contacting Google Sign-In. Please check your internet connection and retry.';
    case 'auth/account-exists-with-different-credential':
      return 'An account already exists with this email using a different sign-in method.';
    case 'auth/operation-not-supported-in-this-environment':
      return 'This browser window does not support popup sign-in. Try opening the site directly in Chrome or Safari.';
    default:
      return err instanceof Error && err.message
        ? err.message
        : 'Google Sign-In failed. Please try again.';
  }
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [idToken, setIdToken] = useState<string | null>(null);
  const [account, setAccount] = useState<AccountProfileBundle | null>(null);
  const [loading, setLoading] = useState(true);
  const [signingIn, setSigningIn] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const clearAuthError = useCallback(() => setAuthError(null), []);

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
            headers: {
              Authorization: `Bearer ${token}`,
              Accept: 'application/json',
            },
            cache: 'no-store',
          });
          lastRes = res;
          if (res.ok || res.status < 500) break;
        } catch {
          if (attempt === 3) throw new Error('Network error');
        }
        await new Promise((r) => setTimeout(r, 800 * attempt));
      }

      if (lastRes?.ok) {
        const contentType = lastRes.headers.get('content-type') || '';
        if (!contentType.includes('application/json')) {
          setAuthError(
            'Signed in with Google, but the account server returned a web page instead of profile data. Please reload the page.'
          );
          return;
        }
        const data = (await lastRes.json()) as AccountProfileBundle;
        setAccount(data);
        setAuthError(null);
      } else if (lastRes?.status === 404) {
        setAuthError(
          'Signed in with Google, but the KPYF backend API is not available on this domain (HTTP 404). Open the official published KPYF app URL to load your membership and admin dashboard.'
        );
      } else if (lastRes) {
        let detail = `HTTP ${lastRes.status}`;
        if ((lastRes.headers.get('content-type') || '').includes('application/json')) {
          try {
            detail = extractApiError(await lastRes.json(), lastRes.status);
          } catch {
            // keep status fallback
          }
        }
        setAuthError(
          `Signed in with Google, but could not load your KPYF profile (${detail}). Please refresh.`
        );
      } else {
        setAuthError(
          'Signed in with Google, but unable to reach your KPYF profile right now. Please refresh.'
        );
      }
    } catch (err) {
      console.error('Auth sync error:', err);
      setAuthError('Unable to verify session with server. Please check your connection and try again.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;

    getRedirectResult(auth)
      .then((result) => {
        if (!active || !result?.user) return;
        setFirebaseUser(result.user);
        syncAccount(result.user);
      })
      .catch((err) => {
        if (!active) return;
        const code = err && typeof err === 'object' && 'code' in err ? String(err.code) : '';
        if (code && code !== 'auth/no-auth-event') {
          setAuthError(formatFirebaseAuthError(err));
        }
      });

    const unsub = onAuthStateChanged(auth, (user) => {
      if (!active) return;
      setFirebaseUser(user);
      syncAccount(user);
    });

    return () => {
      active = false;
      unsub();
    };
  }, [syncAccount]);

  const signInWithGoogle = async (preferRedirect = false) => {
    setAuthError(null);
    setSigningIn(true);
    try {
      if (preferRedirect) {
        await signInWithRedirect(auth, googleAuthProvider);
        return;
      }
      const cred = await signInWithPopup(auth, googleAuthProvider);
      setFirebaseUser(cred.user);
      await syncAccount(cred.user);
    } catch (err: unknown) {
      const code =
        err && typeof err === 'object' && 'code' in err && typeof err.code === 'string'
          ? err.code
          : '';
      // Automatically fall back to redirect flow when mobile browsers block popups
      // (skip auto-redirect inside cross-origin iframes where full-page redirect may break)
      const isTopWindow = typeof window !== 'undefined' && window.self === window.top;
      if (
        isTopWindow &&
        (code === 'auth/popup-blocked' ||
          code === 'auth/operation-not-supported-in-this-environment')
      ) {
        try {
          await signInWithRedirect(auth, googleAuthProvider);
          return;
        } catch (redirectErr) {
          setAuthError(formatFirebaseAuthError(redirectErr));
          return;
        }
      }
      setAuthError(formatFirebaseAuthError(err));
    } finally {
      setSigningIn(false);
    }
  };

  const logout = async () => {
    setAuthError(null);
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
      if (!headers.has('Accept')) {
        headers.set('Accept', 'application/json');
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
        signingIn,
        authError,
        clearAuthError,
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
