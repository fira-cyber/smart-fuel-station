
import React, { useState } from 'react';
import { createUserWithEmailAndPassword, sendEmailVerification } from 'firebase/auth';
import { doc, setDoc, serverTimestamp, getDoc, deleteDoc } from 'firebase/firestore';
import { auth, db } from '../../services/firebase';
import { UserRole } from '../../types';
import LoadingSpinner from '../common/LoadingSpinner';

interface RegisterProps {
  setView: (view: 'login' | 'register') => void;
}

const Register: React.FC<RegisterProps> = ({ setView }) => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [role, setRole] = useState<UserRole>(UserRole.ATTENDANT);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!name || !email || !password || !confirmPassword) {
      setError('Please fill in all fields.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters long.');
      return;
    }

    setLoading(true);
    try {
      // Check for pre-approval
      const preapprovedRef = doc(db, 'preapproved_users', email);
      const preapprovedSnap = await getDoc(preapprovedRef);
      
      const isPreapproved = preapprovedSnap.exists();
      const preapprovedData = isPreapproved ? preapprovedSnap.data() : null;

      const userCredential = await createUserWithEmailAndPassword(auth, email, password);
      const user = userCredential.user;

      await setDoc(doc(db, 'users', user.uid), {
        uid: user.uid,
        name,
        email,
        role: preapprovedData?.role || role,
        isVerified: isPreapproved,
        createdAt: serverTimestamp(),
      });

      if (isPreapproved) {
        // This user was added by an admin. They don't need to verify their email.
        // We can delete the preapproval doc now that it has been consumed.
        await deleteDoc(preapprovedRef);
        // onAuthStateChanged in App.tsx will now log them in automatically.
        // The component will unmount.
      } else {
         // Standard registration: send verification email.
        await sendEmailVerification(user);
        setSuccess(true);
      }
    } catch (err: any) {
      if (err.code === 'auth/email-already-in-use') {
        setError('An account with this email already exists.');
      } else {
        setError(err.message || 'Failed to create an account. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  if (success) {
    return (
        <div className="bg-gray-800 p-8 rounded-xl shadow-2xl w-full max-w-md border border-gray-700 text-center">
             <h2 className="text-2xl font-bold text-center text-green-400 mb-4">Registration Successful!</h2>
             <p className="text-gray-300 mb-6">A verification email has been sent to <strong className="text-indigo-300">{email}</strong>. Please check your inbox to activate your account.</p>
             <button onClick={() => setView('login')} className="font-bold text-indigo-400 hover:text-indigo-300">
                Back to Login
             </button>
        </div>
    );
  }

  return (
    <div className="bg-gray-800 p-8 rounded-xl shadow-2xl w-full max-w-md border border-gray-700">
      <h2 className="text-3xl font-bold text-center text-indigo-400 mb-2">Create Account</h2>
      <p className="text-center text-gray-400 mb-8">Get started with the system</p>
      {error && <p className="bg-red-500/20 text-red-300 p-3 rounded-md mb-4 text-sm">{error}</p>}
      <form onSubmit={handleRegister}>
        <div className="mb-4">
          <label className="block text-gray-400 text-sm font-bold mb-2" htmlFor="name">
            Full Name
          </label>
          <input
            id="name"
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full px-4 py-3 rounded-lg bg-gray-700 border border-gray-600 focus:outline-none focus:ring-2 focus:ring-indigo-500 text-gray-200"
            placeholder="John Doe"
            required
          />
        </div>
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
        <div className="mb-4">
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
        <div className="mb-6">
          <label className="block text-gray-400 text-sm font-bold mb-2" htmlFor="confirm-password">
            Confirm Password
          </label>
          <input
            id="confirm-password"
            type="password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            className="w-full px-4 py-3 rounded-lg bg-gray-700 border border-gray-600 focus:outline-none focus:ring-2 focus:ring-indigo-500 text-gray-200"
            placeholder="••••••••"
            required
          />
        </div>
         <div className="mb-6">
          <label className="block text-gray-400 text-sm font-bold mb-2" htmlFor="role">
            Role
          </label>
          <select
            id="role"
            value={role}
            onChange={(e) => setRole(e.target.value as UserRole)}
            className="w-full px-4 py-3 rounded-lg bg-gray-700 border border-gray-600 focus:outline-none focus:ring-2 focus:ring-indigo-500 text-gray-200"
          >
            <option value={UserRole.ATTENDANT}>Attendant</option>
            <option value={UserRole.ADMIN}>Admin</option>
          </select>
        </div>
        <button
          type="submit"
          disabled={loading}
          className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-3 px-4 rounded-lg focus:outline-none focus:shadow-outline transition duration-300 disabled:bg-indigo-400 flex items-center justify-center"
        >
          {loading ? <LoadingSpinner /> : 'Create Account'}
        </button>
      </form>
      <p className="text-center text-gray-500 text-sm mt-6">
        Already have an account?{' '}
        <button onClick={() => setView('login')} className="font-bold text-indigo-400 hover:text-indigo-300">
          Sign In
        </button>
      </p>
    </div>
  );
};

export default Register;
