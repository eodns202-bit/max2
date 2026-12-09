import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  User,
} from 'firebase/auth';
import { auth, googleProvider } from '../firebase';

// Strict in-memory OAuth access token cache (never stored in localStorage/sessionStorage)
let cachedSheetsAccessToken: string | null = null;
let isSigningIn = false;

interface AuthContextValue {
  user: User | null;
  authReady: boolean;
  signingIn: boolean;
  authError: string | null;
  sheetsAccessToken: string | null;
  signInWithGoogle: () => Promise<string | null>;
  connectGoogleSheets: () => Promise<string | null>;
  clearSheetsAccessToken: () => void;
  signOutUser: () => Promise<void>;
  clearAuthError: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [signingIn, setSigningIn] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [sheetsAccessToken, setSheetsAccessToken] = useState<string | null>(
    cachedSheetsAccessToken
  );

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      if (!nextUser) {
        cachedSheetsAccessToken = null;
        setSheetsAccessToken(null);
      } else if (!isSigningIn && cachedSheetsAccessToken) {
        setSheetsAccessToken(cachedSheetsAccessToken);
      }
      setAuthReady(true);
    });
    return unsubscribe;
  }, []);

  const runGooglePopup = useCallback(async (forceConsent = false): Promise<string | null> => {
    setAuthError(null);
    setSigningIn(true);
    isSigningIn = true;
    try {
      const provider = new GoogleAuthProvider();
      provider.addScope('https://www.googleapis.com/auth/spreadsheets');
      if (forceConsent) {
        provider.setCustomParameters({ prompt: 'select_account' });
      }
      const result = await signInWithPopup(auth, forceConsent ? provider : googleProvider);
      const credential = GoogleAuthProvider.credentialFromResult(result);
      const token = credential?.accessToken ?? null;
      cachedSheetsAccessToken = token;
      setSheetsAccessToken(token);
      return token;
    } catch (error: unknown) {
      const code =
        typeof error === 'object' && error !== null && 'code' in error
          ? String((error as { code?: string }).code)
          : '';
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        // User intentionally dismissed popup
      } else if (code === 'auth/unauthorized-domain') {
        setAuthError(
          '현재 도메인이 Firebase 승인 도메인에 등록되지 않았습니다. Firebase Console → Authentication → Settings → Authorized domains에 도메인을 추가해 주세요.'
        );
      } else if (code === 'auth/popup-blocked') {
        setAuthError('브라우저에서 로그인 팝업이 차단되었습니다. 팝업 허용 후 다시 시도해 주세요.');
      } else {
        setAuthError('Google 로그인에 실패했습니다. 잠시 후 다시 시도해 주세요.');
      }
      return null;
    } finally {
      isSigningIn = false;
      setSigningIn(false);
    }
  }, []);

  const signInWithGoogle = useCallback(() => runGooglePopup(false), [runGooglePopup]);
  const connectGoogleSheets = useCallback(() => runGooglePopup(true), [runGooglePopup]);

  const clearSheetsAccessToken = useCallback(() => {
    cachedSheetsAccessToken = null;
    setSheetsAccessToken(null);
  }, []);

  const signOutUser = useCallback(async () => {
    setAuthError(null);
    try {
      await signOut(auth);
      cachedSheetsAccessToken = null;
      setSheetsAccessToken(null);
    } catch {
      setAuthError('로그아웃에 실패했습니다.');
    }
  }, []);

  const clearAuthError = useCallback(() => setAuthError(null), []);

  return (
    <AuthContext.Provider
      value={{
        user,
        authReady,
        signingIn,
        authError,
        sheetsAccessToken,
        signInWithGoogle,
        connectGoogleSheets,
        clearSheetsAccessToken,
        signOutUser,
        clearAuthError,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
