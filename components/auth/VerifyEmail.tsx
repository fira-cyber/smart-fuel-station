import React, { useState, useEffect, useCallback } from 'react';
import { User, sendEmailVerification, signOut } from 'firebase/auth';
import { auth } from '../../services/firebase';
import LoadingSpinner from '../common/LoadingSpinner';

interface VerifyEmailProps {
  user: User;
}

const COOLDOWN_SECONDS = 60;

const VerifyEmail: React.FC<VerifyEmailProps> = ({ user }) => {
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [cooldown, setCooldown] = useState(0);

  useEffect(() => {
    // FIX: Cannot find namespace 'NodeJS'.
    // The type for setTimeout in the browser is `number`, not `NodeJS.Timeout`.
    // The effect has been refactored to correctly handle the timer lifecycle.
    if (cooldown > 0) {
      const timer = setTimeout(() => setCooldown(cooldown - 1), 1000);
      return () => clearTimeout(timer);
    }
  }, [cooldown]);

  const handleResendVerification = async () => {
    if (cooldown > 0) return;
    setLoading(true);
    setMessage('');
    setError('');
    try {
      await sendEmailVerification(user);
      setMessage('A new verification email has been sent to your address.');
      setCooldown(COOLDOWN_SECONDS);
    } catch (err: any) {
      setError('Failed to send verification email. Please try again later.');
    } finally {
      setLoading(false);
    }
  };

  const checkVerificationStatus = useCallback(async () => {
    window.location.reload();
  },[]);
  
  const handleLogout = async () => {
    await signOut(auth);
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-900 p-4">
      <div className="bg-gray-800 p-8 rounded-xl shadow-2xl w-full max-w-lg text-center border border-gray-700">
        <svg className="mx-auto h-12 w-12 text-indigo-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
        </svg>
        <h2 className="text-3xl font-bold text-gray-100 mt-4 mb-2">Verify Your Email</h2>
        <p className="text-gray-400 mb-6">
          We've sent a verification link to <strong className="text-indigo-300">{user.email}</strong>.
          Please check your inbox (and spam folder) to continue.
        </p>

        {message && <p className="bg-green-500/20 text-green-300 p-3 rounded-md mb-4 text-sm">{message}</p>}
        {error && <p className="bg-red-500/20 text-red-300 p-3 rounded-md mb-4 text-sm">{error}</p>}
        
        <div className="space-y-4">
            <button
              onClick={checkVerificationStatus}
              className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-3 px-4 rounded-lg focus:outline-none focus:shadow-outline transition duration-300"
            >
              I've Verified My Email, Continue
            </button>
            <button
              onClick={handleResendVerification}
              disabled={loading || cooldown > 0}
              className="w-full bg-gray-600 hover:bg-gray-700 text-white font-bold py-3 px-4 rounded-lg focus:outline-none focus:shadow-outline transition duration-300 disabled:bg-gray-500 disabled:cursor-not-allowed flex items-center justify-center"
            >
              {loading ? <LoadingSpinner /> : cooldown > 0 ? `Resend in ${cooldown}s` : 'Resend Verification Email'}
            </button>
        </div>
        
        <p className="text-center text-gray-500 text-sm mt-8">
          Wrong account?{' '}
          <button onClick={handleLogout} className="font-bold text-red-400 hover:text-red-300">
            Logout
          </button>
        </p>
      </div>
    </div>
  );
};

export default VerifyEmail;