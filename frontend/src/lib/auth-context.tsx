"use client";

import {
  getRedirectResult,
  onAuthStateChanged,
  signOut,
  type User,
} from "firebase/auth";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";

import { getMe } from "@/lib/api";
import { mapAuthError } from "@/lib/errors";
import { getFirebaseAuth } from "@/lib/firebase";
import type { MeResponse } from "@/lib/types";

interface AuthContextValue {
  firebaseUser: User | null;
  me: MeResponse | null;
  loading: boolean;
  authError: string | null;
  clearAuthError: () => void;
  setAuthError: (message: string | null) => void;
  refreshMe: (overrideUser?: User | null) => Promise<MeResponse | null>;
  signOutUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [me, setMe] = useState<MeResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);

  const inFlightRef = useRef<{
    uid: string;
    promise: Promise<MeResponse | null>;
  } | null>(null);

  const loadMe = useCallback(async (user: User): Promise<MeResponse | null> => {
    if (inFlightRef.current && inFlightRef.current.uid === user.uid) {
      return inFlightRef.current.promise;
    }

    const auth = getFirebaseAuth();
    const promise = (async () => {
      try {
        const profile = await getMe(user, auth);
        setMe(profile);
        setAuthError(null);
        return profile;
      } catch (err) {
        setMe(null);
        setAuthError(mapAuthError(err));
        await signOut(auth);
        setFirebaseUser(null);
        return null;
      } finally {
        if (inFlightRef.current?.uid === user.uid) {
          inFlightRef.current = null;
        }
      }
    })();

    inFlightRef.current = { uid: user.uid, promise };
    return promise;
  }, []);

  useEffect(() => {
    const auth = getFirebaseAuth();
    let active = true;

    getRedirectResult(auth).catch((err) => {
      if (active) {
        setAuthError(mapAuthError(err));
      }
    });

    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (!active) return;
      setFirebaseUser(user);
      if (!user) {
        setMe(null);
        setLoading(false);
        return;
      }
      setLoading(true);
      await loadMe(user);
      if (active) {
        setLoading(false);
      }
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, [loadMe]);

  const refreshMe = useCallback(
    async (overrideUser?: User | null): Promise<MeResponse | null> => {
      const auth = getFirebaseAuth();
      const target = overrideUser ?? auth.currentUser;
      if (!target) {
        setMe(null);
        return null;
      }
      // Clear any cached in-flight promise so explicit refresh gets fresh state
      inFlightRef.current = null;
      return loadMe(target);
    },
    [loadMe],
  );

  const signOutUser = useCallback(async () => {
    const auth = getFirebaseAuth();
    inFlightRef.current = null;
    await signOut(auth);
    setFirebaseUser(null);
    setMe(null);
    setAuthError(null);
  }, []);

  const clearAuthError = useCallback(() => {
    setAuthError(null);
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      firebaseUser,
      me,
      loading,
      authError,
      clearAuthError,
      setAuthError,
      refreshMe,
      signOutUser,
    }),
    [
      firebaseUser,
      me,
      loading,
      authError,
      clearAuthError,
      refreshMe,
      signOutUser,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used inside AuthProvider");
  }
  return ctx;
}
