import React, { useState, useEffect } from 'react';
import { collection, getDocs, query, orderBy } from 'firebase/firestore';
import { db } from '../../services/firebase';
import { UserProfile } from '../../types';
import LoadingSpinner from '../common/LoadingSpinner';

function timeAgo(date: Date): string {
  const seconds = Math.floor((new Date().getTime() - date.getTime()) / 1000);
  let interval = seconds / 31536000;
  if (interval > 1) return Math.floor(interval) + " years ago";
  interval = seconds / 2592000;
  if (interval > 1) return Math.floor(interval) + " months ago";
  interval = seconds / 86400;
  if (interval > 1) return Math.floor(interval) + " days ago";
  interval = seconds / 3600;
  if (interval > 1) return Math.floor(interval) + " hours ago";
  interval = seconds / 60;
  if (interval > 1) return Math.floor(interval) + " minutes ago";
  return "just now";
}

const AdminPanel: React.FC = () => {
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchUsers = async () => {
      try {
        const usersCollectionRef = collection(db, 'users');
        const q = query(usersCollectionRef, orderBy('createdAt', 'desc'));
        const querySnapshot = await getDocs(q);
        const usersList = querySnapshot.docs.map(doc => {
            const data = doc.data();
            return {
                ...data,
                createdAt: data.createdAt?.toDate ? data.createdAt.toDate() : new Date(),
            } as UserProfile;
        });
        setUsers(usersList);
      } catch (err) {
        setError('Failed to fetch user data. You may not have permission.');
        console.error(err);
      } finally {
        setLoading(false);
      }
    };

    fetchUsers();
  }, []);

  const UserAvatar = ({ name }: { name: string }) => {
    const initial = name ? name.charAt(0).toUpperCase() : '?';
    const colors = ['bg-indigo-500', 'bg-cyan-500', 'bg-emerald-500', 'bg-amber-500', 'bg-rose-500'];
    const color = colors[name.charCodeAt(0) % colors.length];

    return (
        <div className={`w-10 h-10 rounded-full flex-shrink-0 ${color} flex items-center justify-center`}>
            <span className="text-white font-bold text-lg">{initial}</span>
        </div>
    );
  };


  return (
    <div className="bg-slate-800/50 p-6 rounded-2xl border border-slate-700/50 shadow-lg">
      <h3 className="text-lg font-semibold text-slate-100 mb-4">Live Activity</h3>
      {error && <p className="bg-red-500/20 text-red-300 p-3 rounded-md mb-4 text-sm">{error}</p>}
      
      {loading ? (
        <div className="flex justify-center p-8"><LoadingSpinner /></div>
      ) : (
        <div className="space-y-4">
            {users.map((user) => (
                <div key={user.uid} className="flex items-center space-x-4 p-3 rounded-lg hover:bg-slate-700/50 transition-colors">
                    <UserAvatar name={user.name} />
                    <div className="flex-1">
                        <p className="font-semibold text-slate-200">{user.name} <span className="font-normal text-slate-400">signed up.</span></p>
                        <p className="text-sm text-slate-500">{user.email} - Role: <span className="capitalize">{user.role}</span></p>
                    </div>
                    <div className="text-right">
                        <p className="text-sm text-slate-400">{timeAgo(user.createdAt)}</p>
                         {user.isVerified ? 
                            <span className="text-xs font-semibold text-green-400">Verified</span> : 
                            <span className="text-xs font-semibold text-amber-400">Unverified</span>
                        }
                    </div>
                </div>
            ))}
        </div>
      )}
    </div>
  );
};

export default AdminPanel;
