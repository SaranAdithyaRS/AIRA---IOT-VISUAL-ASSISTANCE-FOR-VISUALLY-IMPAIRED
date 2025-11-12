import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { auth, db } from '@/firebase'; // Your Firebase config file
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  onAuthStateChanged,
  signOut,
  User as FirebaseUser,
} from 'firebase/auth';
import { doc, setDoc, getDoc } from 'firebase/firestore';

interface User {
  uid: string;
  email: string;
  name: string;
}

interface AuthContextType {
  user: User | null;
  isAuthenticated: boolean;
  login: (email: string, password: string) => Promise<boolean>;
  signup: (email: string, password: string, name: string) => Promise<boolean>;
  logout: () => Promise<void>;
  loading: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within an AuthProvider');
  return context;
};

interface AuthProviderProps {
  children: ReactNode;
}

export const AuthProvider = ({ children }: AuthProviderProps) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  // Listen to Firebase Auth state changes
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser: FirebaseUser | null) => {
      if (firebaseUser) {
        // Fetch user profile from Firestore
        const userDoc = await getDoc(doc(db, 'users', firebaseUser.uid));
        if (userDoc.exists()) {
          setUser({ uid: firebaseUser.uid, email: firebaseUser.email!, name: userDoc.data().name });
        } else {
          // If no Firestore profile, create one with email as name fallback
          const nameFallback = firebaseUser.email?.split('@')[0] || 'User';
          await setDoc(doc(db, 'users', firebaseUser.uid), { name: nameFallback, email: firebaseUser.email });
          setUser({ uid: firebaseUser.uid, email: firebaseUser.email!, name: nameFallback });
        }
      } else {
        setUser(null);
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const login = async (email: string, password: string): Promise<boolean> => {
    try {
      const userCred = await signInWithEmailAndPassword(auth, email, password);
      const firebaseUser = userCred.user;

      // Fetch profile from Firestore
      const userDoc = await getDoc(doc(db, 'users', firebaseUser.uid));
      const name = userDoc.exists() ? userDoc.data().name : firebaseUser.email!.split('@')[0];

      setUser({ uid: firebaseUser.uid, email: firebaseUser.email!, name });
      return true;
    } catch (error) {
      console.error('Login Error:', error);
      return false;
    }
  };

  const signup = async (email: string, password: string, name: string): Promise<boolean> => {
    try {
      const userCred = await createUserWithEmailAndPassword(auth, email, password);
      const uid = userCred.user.uid;

      // Save profile in Firestore
      await setDoc(doc(db, 'users', uid), { name, email, createdAt: new Date().toISOString() });

      setUser({ uid, email, name });
      return true;
    } catch (error) {
      console.error('Signup Error:', error);
      return false;
    }
  };

  const logout = async () => {
    try {
      await signOut(auth);
      setUser(null);
    } catch (error) {
      console.error('Logout Error:', error);
    }
  };

  const value: AuthContextType = {
    user,
    isAuthenticated: !!user,
    login,
    signup,
    logout,
    loading,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};
