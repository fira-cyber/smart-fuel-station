import React, { useState, useEffect } from 'react';
import { signInWithEmailAndPassword, signOut } from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import { auth, db } from '../../services/firebase';
import { UserProfile, UserRole } from '../../types';
import LoadingSpinner from '../common/LoadingSpinner';

interface LoginProps {
  setView: (view: 'login' | 'register') => void;
}

const Login: React.FC<LoginProps> = ({ setView }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    // Check for a success message from the user creation flow
    const successMsg = sessionStorage.getItem('user_creation_success');
    if (successMsg) {
      setInfo(successMsg);
      sessionStorage.removeItem('user_creation_success');
    }
  }, []);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setInfo('');
    setLoading(true);
    if (!email || !password) {
      setError('Please fill in all fields.');
      setLoading(false);
      return;
    }
    try {
      const userCredential = await signInWithEmailAndPassword(auth, email, password);
      const user = userCredential.user;

      // Always get the latest user state from Firebase
      await user.reload();

      if (!user.emailVerified) {
        // User is not verified. onAuthStateChanged in App.tsx will catch this
        // and show the VerifyEmail component. We can stop loading here.
        setLoading(false);
        return;
      }

      // If email is verified, check for profile and role.
      const userDocRef = doc(db, 'users', user.uid);
      const userDoc = await getDoc(userDocRef);

      if (!userDoc.exists()) {
        // Profile doesn't exist. onAuthStateChanged will redirect to CompleteProfile.
        // We can stop loading here.
        setLoading(false);
        return;
      }
      
      const profile = userDoc.data() as UserProfile;
      if (profile.role === UserRole.CUSTOMER) {
        await signOut(auth);
        setError('Access denied. Customer accounts are not permitted in the control system.');
        setLoading(false);
      } else {
        // Admin or Attendant, let onAuthStateChanged handle redirect to dashboard.
        // The component will unmount, so no need to explicitly set loading to false.
      }

    } catch (err: any) {
      if (err.code === 'auth/user-not-found' || err.code === 'auth/wrong-password' || err.code === 'auth/invalid-credential') {
        setError('Invalid email or password.');
      } else {
        setError(err.message || 'Failed to login. Please check your credentials.');
      }
      setLoading(false);
    }
  };

  return (
    <div className="bg-gray-800 p-8 rounded-xl shadow-2xl w-full max-w-md border border-gray-700">
      <h2 className="text-3xl font-bold text-center text-indigo-400 mb-2">Welcome Back</h2>
      <p className="text-center text-gray-400 mb-8">Sign in to your account</p>
      {info && <p className="bg-green-500/20 text-green-300 p-3 rounded-md mb-4 text-sm">{info}</p>}
      {error && <p className="bg-red-500/20 text-red-300 p-3 rounded-md mb-4 text-sm">{error}</p>}
      <form onSubmit={handleLogin}>
        <div className="mb-4">
          <label className="block text-gray-400 text-sm font-bold mb-2" htmlFor="email">
            Email
          </label>
          <input
            id="email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full px-4 py-3 rounded-lg bg-gray-700 border border-gray-600 focus:outline-none focus:ring-2 focus:ring-indigo-500 text-gray-200"
            placeholder="you@example.com"
            required
          />
        </div>
        <div className="mb-6">
          <label className="block text-gray-400 text-sm font-bold mb-2" htmlFor="password">
            Password
          </label>
          <input
            id="password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full px-4 py-3 rounded-lg bg-gray-700 border border-gray-600 focus:outline-none focus:ring-2 focus:ring-indigo-500 text-gray-200"
            placeholder="••••••••"
            required
          />
        </div>
        <button
          type="submit"
          disabled={loading}
          className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-3 px-4 rounded-lg focus:outline-none focus:shadow-outline transition duration-300 disabled:bg-indigo-400 flex items-center justify-center"
        >
          {loading ? <LoadingSpinner /> : 'Sign In'}
        </button>
      </form>
      <p className="text-center text-gray-500 text-sm mt-6">
        Don't have an account?{' '}
        <button onClick={() => setView('register')} className="font-bold text-indigo-400 hover:text-indigo-300">
          Sign Up
        </button>
      </p>
    </div>
  );
};

export default Login;