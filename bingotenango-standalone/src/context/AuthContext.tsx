import React, { createContext, useContext, useEffect, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  signInWithEmailAndPassword,
  signOut,
  sendPasswordResetEmail,
  onAuthStateChanged,
  getIdTokenResult,
} from 'firebase/auth';
import { doc, getDoc, setDoc, updateDoc, serverTimestamp } from 'firebase/firestore';
import { auth, db } from '../firebase';

const rawAllowed = import.meta.env.VITE_ADMIN_EMAILS || 'lluviadeideaseditorial@gmail.com,admin@bingotenango.com';
export const ALLOWED_ADMIN_EMAILS = rawAllowed
  .split(',')
  .map((e: string) => e.trim().toLowerCase())
  .filter(Boolean);

export const isAllowedAdminEmail = (email: string | null | undefined): boolean => {
  if (!email) return false;
  return ALLOWED_ADMIN_EMAILS.includes(email.toLowerCase().trim());
};

export interface UserProfile {
  uid: string;
  email: string | null;
  displayName: string | null;
  role: 'admin' | 'host' | 'guest';
  lastLoginAt?: unknown;
  createdAt?: unknown;
}

interface AuthContextType {
  user: User | null;
  userProfile: UserProfile | null;
  isAdmin: boolean;
  loading: boolean;
  login: (email: string, pass: string) => Promise<void>;
  logout: () => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [isAdmin, setIsAdmin] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(true);

  const syncUserAndPermissions = async (firebaseUser: User) => {
    const emailAllowed = isAllowedAdminEmail(firebaseUser.email);
    let profile: UserProfile | null = null;
    try {
      const userRef = doc(db, 'users', firebaseUser.uid);
      const snap = await getDoc(userRef);
      if (snap.exists()) {
        const data = snap.data() as UserProfile;
        profile = {
          ...data,
          role: emailAllowed ? 'admin' : data.role || 'guest',
        };
        await updateDoc(userRef, {
          email: firebaseUser.email || data.email,
          role: profile.role,
          lastLoginAt: serverTimestamp(),
        });
      } else {
        profile = {
          uid: firebaseUser.uid,
          email: firebaseUser.email,
          displayName: firebaseUser.displayName || 'Administrador',
          role: emailAllowed ? 'admin' : 'guest',
          createdAt: serverTimestamp(),
          lastLoginAt: serverTimestamp(),
        };
        await setDoc(userRef, profile);
      }
      setUserProfile(profile);
    } catch (err) {
      console.warn('[AuthContext] Error sincronizando perfil de usuario:', err);
    }

    let claimsAdmin = false;
    try {
      const tokenResult = await getIdTokenResult(firebaseUser);
      claimsAdmin = tokenResult.claims.admin === true;
    } catch {
      // Ignorar fallo de claims
    }

    setIsAdmin(emailAllowed || profile?.role === 'admin' || claimsAdmin);
  };

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (currentUser) => {
      if (currentUser) {
        setUser(currentUser);
        await syncUserAndPermissions(currentUser);
      } else {
        setUser(null);
        setUserProfile(null);
        setIsAdmin(false);
      }
      setLoading(false);
    });
    return () => unsub();
  }, []);

  const login = async (email: string, pass: string) => {
    await signInWithEmailAndPassword(auth, email, pass);
  };

  const logout = async () => {
    await signOut(auth);
  };

  const resetPassword = async (email: string) => {
    await sendPasswordResetEmail(auth, email);
  };

  return (
    <AuthContext.Provider value={{ user, userProfile, isAdmin, loading, login, logout, resetPassword }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth debe usarse dentro de AuthProvider');
  return ctx;
};
