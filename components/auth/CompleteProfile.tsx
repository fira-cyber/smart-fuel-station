import React, { useState } from 'react';
import { User } from 'firebase/auth';
import { doc, setDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '../../services/firebase';
import { UserRole } from '../../types';
import LoadingSpinner from '../common/LoadingSpinner';

interface CompleteProfileProps {
  user: User;
}

const CompleteProfile: React.FC<CompleteProfileProps> = ({ user }) => {
  const [name, setName] = useState('');
  const [role, setRole] = useState<UserRole>(UserRole.ATTENDANT);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleProfileComplete = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!name.trim()) {
      setError('Please enter your full name.');
      return;
    }
    setLoading(true);
    try {
      await setDoc(doc(db, 'users', user.uid), {
        uid: user.uid,
        name: name.trim(),
        email: user.email,
        role,
        isVerified: true, // They are already verified to get here
        createdAt: serverTimestamp(),
      });
      // Reload the page to trigger the auth state listener in App.tsx to pick up the new profile
      window.location.reload();
    } catch (err: any) {
      setError(err.message || 'Failed to save profile. Please try again.');
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-900 p-4">
      <div className="bg-gray-800 p-8 rounded-xl shadow-2xl w-full max-w-md border border-gray-700">
        <h2 className="text-3xl font-bold text-center text-indigo-400 mb-2">Complete Your Profile</h2>
        <p className="text-center text-gray-400 mb-8">Just a few more details to get you set up.</p>
        {error && <p className="bg-red-500/20 text-red-300 p-3 rounded-md mb-4 text-sm">{error}</p>}
        <form onSubmit={handleProfileComplete}>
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
          <div className="mb-6">
            <label className="block text-gray-400 text-sm font-bold mb-2" htmlFor="role">
              Your Role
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
            {loading ? <LoadingSpinner /> : 'Save and Continue'}
          </button>
        </form>
      </div>
    </div>
  );
};

export default CompleteProfile;
