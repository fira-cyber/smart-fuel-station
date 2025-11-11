import React, { useState, useEffect, Fragment } from 'react';
import { collection, getDocs, query, where, Timestamp, orderBy, doc, updateDoc, deleteDoc, setDoc, serverTimestamp, addDoc } from 'firebase/firestore';
import { db, auth } from '../../services/firebase';
import { UserProfile, UserRole, ProfitDataPoint, FuelPrice, FuelTank, FuelType } from '../../types';
import { createUserWithEmailAndPassword, sendEmailVerification } from 'firebase/auth';

import AdminPanel from '../admin/AdminPanel';
import LoadingSpinner from '../common/LoadingSpinner';
import { Dialog, Transition } from '@headlessui/react';


// --- MODAL COMPONENTS ---

// New Report Modal (Placeholder)
const NewReportModal: React.FC<{ isOpen: boolean; onClose: () => void }> = ({ isOpen, onClose }) => (
  <ModalBase isOpen={isOpen} onClose={onClose} title="Generate New Report">
    <div className="mt-4 text-center">
      <p className="text-sm text-slate-400">
        Report generation is a backend-intensive task. This feature is pending server-side implementation.
      </p>
      <button
        type="button"
        className="mt-6 inline-flex justify-center rounded-md border border-transparent bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-800"
        onClick={onClose}
      >
        Got it, thanks!
      </button>
    </div>
  </ModalBase>
);

// Add User Modal
const AddUserModal: React.FC<{ isOpen: boolean; onClose: () => void; onUserUpdate: () => void; }> = ({ isOpen, onClose, onUserUpdate }) => {
    const [name, setName] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [role, setRole] = useState<UserRole>(UserRole.ATTENDANT);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    const handleAddUser = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        setError('');

        if (password.length < 6) {
            setError("Temporary password must be at least 6 characters long.");
            setLoading(false);
            return;
        }

        const admin = auth.currentUser;
        if (!admin) {
            setError("Admin user not found. Please refresh and try again.");
            setLoading(false);
            return;
        }

        try {
            // This will sign out the admin and sign in the new user.
            const userCredential = await createUserWithEmailAndPassword(auth, email, password);
            const newUser = userCredential.user;

            // Create the user's profile in Firestore
            await setDoc(doc(db, 'users', newUser.uid), {
                uid: newUser.uid,
                name,
                email,
                role,
                isVerified: false, // User must verify their email
                createdAt: serverTimestamp(),
            });

            // Send the verification email
            await sendEmailVerification(newUser);
            
            // Set success message for login page and reload.
            // This provides a clear feedback loop for the admin after they're logged out.
            sessionStorage.setItem('user_creation_success', `User ${name} created successfully. A verification email has been sent. Please sign back in to continue.`);
            window.location.reload();

        } catch (err: any) {
            if (err.code === 'auth/email-already-in-use') {
                setError("A user with this email already exists.");
            } else {
                 setError(err.message || "Failed to create user.");
            }
        } finally {
            // This will only be reached in case of an error, as success causes a reload.
            setLoading(false);
        }
    };
    
    useEffect(() => {
        // Reset form state when modal opens/closes
        if (!isOpen) {
            setTimeout(() => {
                setError('');
                setName('');
                setEmail('');
                setPassword('');
                setRole(UserRole.ATTENDANT);
            }, 300); // allow for closing animation
        }
    }, [isOpen]);

    return (
        <ModalBase isOpen={isOpen} onClose={onClose} title="Create & Invite New User">
             <div className="mt-2">
                <p className="text-sm text-slate-400">
                    This action creates a new user, sends a verification email, and will require you to log back in.
                </p>
                {error && <p className="bg-red-500/20 text-red-300 p-3 rounded-md mt-4 text-sm">{error}</p>}
            </div>
            <form onSubmit={handleAddUser} className="mt-4 space-y-4">
                 <div>
                    <label className="block text-slate-400 text-sm font-bold mb-2" htmlFor="add-name">
                        User Full Name
                    </label>
                    <input
                        id="add-name"
                        type="text"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        className="w-full px-4 py-3 rounded-lg bg-slate-700 border border-slate-600 focus:outline-none focus:ring-2 focus:ring-indigo-500 text-slate-200"
                        placeholder="John Doe"
                        required
                    />
                </div>
                <div>
                    <label className="block text-slate-400 text-sm font-bold mb-2" htmlFor="add-email">
                        User Email
                    </label>
                    <input
                        id="add-email"
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        className="w-full px-4 py-3 rounded-lg bg-slate-700 border border-slate-600 focus:outline-none focus:ring-2 focus:ring-indigo-500 text-slate-200"
                        placeholder="new.user@example.com"
                        required
                    />
                </div>
                 <div>
                    <label className="block text-slate-400 text-sm font-bold mb-2" htmlFor="add-password">
                        Temporary Password
                    </label>
                    <input
                        id="add-password"
                        type="text"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className="w-full px-4 py-3 rounded-lg bg-slate-700 border border-slate-600 focus:outline-none focus:ring-2 focus:ring-indigo-500 text-slate-200"
                        placeholder="A secure temporary password"
                        required
                    />
                </div>
                <div>
                     <label className="block text-slate-400 text-sm font-bold mb-2" htmlFor="add-role">
                        Assign Role
                    </label>
                    <select
                        id="add-role"
                        value={role}
                        onChange={(e) => setRole(e.target.value as UserRole)}
                        className="w-full px-4 py-3 rounded-lg bg-slate-700 border border-slate-600 focus:outline-none focus:ring-2 focus:ring-indigo-500 text-slate-200"
                    >
                        <option value={UserRole.ATTENDANT}>Attendant</option>
                        <option value={UserRole.ADMIN}>Admin</option>
                    </select>
                </div>
                <div className="pt-2 flex items-center justify-end space-x-4">
                    <button type="button" onClick={onClose} className="text-sm text-slate-400 hover:text-white">Cancel</button>
                    <button
                        type="submit"
                        disabled={loading}
                        className="inline-flex items-center justify-center rounded-md border border-transparent bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 disabled:bg-indigo-800 disabled:cursor-wait"
                    >
                        {loading ? <LoadingSpinner /> : 'Create & Invite User'}
                    </button>
                </div>
            </form>
        </ModalBase>
    );
};

// Approve User Modal
const ApproveUserModal: React.FC<{ isOpen: boolean; onClose: () => void; users: UserProfile[]; onUserUpdate: () => void; }> = ({ isOpen, onClose, users, onUserUpdate }) => {
    const unverifiedUsers = users.filter(u => !u.isVerified);
    const [loading, setLoading] = useState<string | null>(null);

    const handleApprove = async (userId: string) => {
        setLoading(userId);
        try {
            const userRef = doc(db, 'users', userId);
            await updateDoc(userRef, { isVerified: true });
            onUserUpdate(); // Refresh the user list
        } catch (error) {
            console.error("Failed to approve user:", error);
            // You might want to show an error toast here
        } finally {
            setLoading(null);
        }
    };

    return (
        <ModalBase isOpen={isOpen} onClose={onClose} title="Approve Pending Users">
            <div className="mt-4 max-h-96 overflow-y-auto pr-2">
                {unverifiedUsers.length > 0 ? (
                    <ul className="space-y-3">
                        {unverifiedUsers.map(user => (
                            <li key={user.uid} className="flex items-center justify-between rounded-lg bg-slate-700/50 p-3">
                                <div>
                                    <p className="font-medium text-slate-200">{user.name}</p>
                                    <p className="text-xs text-slate-400">{user.email}</p>
                                </div>
                                <button
                                    onClick={() => handleApprove(user.uid)}
                                    disabled={loading === user.uid}
                                    className="inline-flex items-center justify-center rounded-md bg-emerald-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-emerald-700 disabled:bg-emerald-800 disabled:cursor-wait w-24"
                                >
                                    {loading === user.uid ? <LoadingSpinner /> : 'Approve'}
                                </button>
                            </li>
                        ))}
                    </ul>
                ) : (
                    <p className="text-center text-sm text-slate-400 py-8">No users are currently pending approval.</p>
                )}
            </div>
        </ModalBase>
    );
};

// Delete User Modal
const DeleteUserModal: React.FC<{ isOpen: boolean; onClose: () => void; users: UserProfile[]; currentUser: UserProfile; onUserUpdate: () => void; }> = ({ isOpen, onClose, users, currentUser, onUserUpdate }) => {
    const deletableUsers = users.filter(u => u.uid !== currentUser.uid);
    const [confirmDelete, setConfirmDelete] = useState<string | null>(null);
    const [loading, setLoading] = useState<string | null>(null);

    const handleDelete = async (userId: string) => {
        setLoading(userId);
        try {
            await deleteDoc(doc(db, 'users', userId));
            alert("User document deleted. Note: The user's authentication account may persist and must be deleted from the Firebase console for complete removal.");
            onUserUpdate();
            setConfirmDelete(null);
        } catch (error) {
            console.error("Failed to delete user:", error);
        } finally {
            setLoading(null);
        }
    };
    
    // Reset confirmation state when modal closes
    useEffect(() => {
        if (!isOpen) {
            setConfirmDelete(null);
        }
    }, [isOpen]);

    return (
        <ModalBase isOpen={isOpen} onClose={onClose} title="Delete a User">
             <div className="mt-2">
                <p className="text-sm text-amber-300 bg-amber-500/10 p-2 rounded-md">
                    <strong>Warning:</strong> This action is irreversible and will delete the user's data from the database.
                </p>
            </div>
            <div className="mt-4 max-h-96 overflow-y-auto pr-2">
                {deletableUsers.length > 0 ? (
                    <ul className="space-y-3">
                        {deletableUsers.map(user => (
                            <li key={user.uid} className="flex items-center justify-between rounded-lg bg-slate-700/50 p-3">
                                <div>
                                    <p className="font-medium text-slate-200">{user.name}</p>
                                    <p className="text-xs text-slate-400 capitalize">{user.role}</p>
                                </div>
                                {confirmDelete === user.uid ? (
                                    <div className="flex items-center gap-2">
                                        <button onClick={() => setConfirmDelete(null)} className="text-xs text-slate-300 hover:underline">Cancel</button>
                                        <button
                                            onClick={() => handleDelete(user.uid)}
                                            disabled={loading === user.uid}
                                            className="inline-flex items-center justify-center rounded-md bg-red-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-red-700 disabled:bg-red-800 w-24"
                                        >
                                            {loading === user.uid ? <LoadingSpinner /> : 'Confirm'}
                                        </button>
                                    </div>
                                ) : (
                                    <button onClick={() => setConfirmDelete(user.uid)} className="rounded-md bg-red-600/50 px-3 py-1.5 text-sm font-medium text-red-200 hover:bg-red-600 hover:text-white">
                                        Delete
                                    </button>
                                )}
                            </li>
                        ))}
                    </ul>
                ) : (
                     <p className="text-center text-sm text-slate-400 py-8">There are no other users to delete.</p>
                )}
            </div>
        </ModalBase>
    );
};

// Set Prices Modal
interface PriceInput {
    type: FuelType;
    price: string;
    oldPrice: number;
    docId: string | null; // null if it's a new fuel type not in DB
}
const SetPricesModal: React.FC<{ isOpen: boolean; onClose: () => void; }> = ({ isOpen, onClose }) => {
    const [priceInputs, setPriceInputs] = useState<PriceInput[]>([]);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState('');

    useEffect(() => {
        if (isOpen) {
            const fetchPrices = async () => {
                setLoading(true);
                setError('');
                try {
                    // 1. Fetch existing prices from Firestore
                    const pricesSnapshot = await getDocs(collection(db, 'fuelPrices'));
                    const existingPricesMap = new Map<FuelType, { price: number; docId: string }>();
                    pricesSnapshot.docs.forEach(doc => {
                        const data = doc.data();
                        existingPricesMap.set(data.type, { price: data.price || 0, docId: doc.id });
                    });

                    // 2. Create an input field for EVERY fuel type defined in the system
                    const allFuelTypes = Object.values(FuelType);
                    const newPriceInputs = allFuelTypes.map(type => {
                        const existing = existingPricesMap.get(type);
                        return {
                            type: type,
                            price: existing ? existing.price.toString() : '0',
                            oldPrice: existing ? existing.price : 0,
                            docId: existing ? existing.docId : null,
                        };
                    });
                    
                    setPriceInputs(newPriceInputs);
                } catch (err) {
                    console.error("Failed to fetch prices:", err);
                    setError("Could not load current fuel prices.");
                } finally {
                    setLoading(false);
                }
            };
            fetchPrices();
        }
    }, [isOpen]);

    const handlePriceChange = (index: number, value: string) => {
        const newPrices = [...priceInputs];
        newPrices[index].price = value;
        setPriceInputs(newPrices);
    };

    const handleSaveChanges = async (e: React.FormEvent) => {
        e.preventDefault();
        setSaving(true);
        setError('');
        try {
            const promises = priceInputs.map(p => {
                const newPrice = parseFloat(p.price);
                if (isNaN(newPrice)) {
                    return Promise.reject(new Error(`Invalid price for ${p.type}`));
                }

                const change = newPrice - p.oldPrice;

                if (p.docId) {
                    // Update existing document
                    const docRef = doc(db, 'fuelPrices', p.docId);
                    return updateDoc(docRef, { price: newPrice, change: change });
                } else {
                    // Add new document if it doesn't exist
                    return addDoc(collection(db, 'fuelPrices'), {
                        type: p.type,
                        price: newPrice,
                        change: change,
                    });
                }
            });

            await Promise.all(promises);
            alert("Prices updated successfully!");
            onClose();
        } catch (err: any) {
            console.error("Failed to save prices:", err);
            setError(err.message || "An error occurred while saving.");
        } finally {
            setSaving(false);
        }
    };

    return (
        <ModalBase isOpen={isOpen} onClose={onClose} title="Set Fuel Prices">
            <div className="mt-2">
                <p className="text-sm text-slate-400">Update the price per liter for each fuel type. These prices will be used for all new transactions.</p>
                {error && <p className="bg-red-500/20 text-red-300 p-3 rounded-md mt-4 text-sm">{error}</p>}
            </div>
            {loading ? (
                <div className="flex justify-center py-8"><LoadingSpinner /></div>
            ) : (
                <form onSubmit={handleSaveChanges} className="mt-4 space-y-4">
                    {priceInputs.map((p, index) => (
                        <div key={p.type}>
                            <label className="block text-slate-400 text-sm font-bold mb-2" htmlFor={`price-${p.type}`}>
                                {p.type} ($/Liter)
                            </label>
                            <input
                                id={`price-${p.type}`}
                                type="number"
                                step="0.01"
                                value={p.price}
                                onChange={(e) => handlePriceChange(index, e.target.value)}
                                className="w-full px-4 py-3 rounded-lg bg-slate-700 border border-slate-600 focus:outline-none focus:ring-2 focus:ring-indigo-500 text-slate-200"
                                placeholder="0.00"
                                required
                            />
                        </div>
                    ))}
                    <div className="pt-2 flex items-center justify-end space-x-4">
                        <button type="button" onClick={onClose} className="text-sm text-slate-400 hover:text-white">Cancel</button>
                        <button type="submit" disabled={saving} className="w-36 inline-flex items-center justify-center rounded-md border border-transparent bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:bg-indigo-800">
                            {saving ? <LoadingSpinner /> : 'Save Changes'}
                        </button>
                    </div>
                </form>
            )}
        </ModalBase>
    );
};


// Generic Modal Base Component
const ModalBase: React.FC<{ isOpen: boolean; onClose: () => void; title: string; children: React.ReactNode }> = ({ isOpen, onClose, title, children }) => (
    <Transition appear show={isOpen} as={Fragment}>
        <Dialog as="div" className="relative z-10" onClose={onClose}>
            <Transition.Child as={Fragment} enter="ease-out duration-300" enterFrom="opacity-0" enterTo="opacity-100" leave="ease-in duration-200" leaveFrom="opacity-100" leaveTo="opacity-0">
                <div className="fixed inset-0 bg-black/50" />
            </Transition.Child>
            <div className="fixed inset-0 overflow-y-auto">
                <div className="flex min-h-full items-center justify-center p-4 text-center">
                    <Transition.Child as={Fragment} enter="ease-out duration-300" enterFrom="opacity-0 scale-95" enterTo="opacity-100 scale-100" leave="ease-in duration-200" leaveFrom="opacity-100 scale-100" leaveTo="opacity-0 scale-95">
                        <Dialog.Panel className="w-full max-w-md transform overflow-hidden rounded-2xl bg-slate-800 p-6 text-left align-middle shadow-xl transition-all border border-slate-700">
                            <Dialog.Title as="h3" className="text-lg font-medium leading-6 text-slate-100">
                                {title}
                            </Dialog.Title>
                            {children}
                        </Dialog.Panel>
                    </Transition.Child>
                </div>
            </div>
        </Dialog>
    </Transition>
);


// --- DASHBOARD COMPONENTS ---

interface StatCardProps {
  title: string;
  value: string;
  change?: string;
  isPositive?: boolean;
}

const StatCard: React.FC<StatCardProps> = ({ title, value, change, isPositive }) => (
  <div className="bg-slate-800/50 p-6 rounded-2xl border border-slate-700/50 shadow-lg">
    <div className="flex justify-between items-start">
      <p className="text-slate-400 text-sm font-medium">{title}</p>
      {change && (
        <div className={`flex items-center space-x-1 text-xs font-semibold ${isPositive ? 'text-green-400' : 'text-red-400'}`}>
          {isPositive ? <ArrowUpIcon /> : <ArrowDownIcon />}
          <span>{change}</span>
        </div>
      )}
    </div>
    <p className="text-4xl font-bold text-slate-100 mt-2">{value}</p>
  </div>
);

const ProfitTrendChart: React.FC<{ data: ProfitDataPoint[] }> = ({ data }) => {
  if (!data || data.length === 0) {
      return (
        <div className="bg-slate-800/50 p-6 rounded-2xl border border-slate-700/50 shadow-lg h-96 flex flex-col">
            <h3 className="text-lg font-semibold text-slate-100 mb-4">Profit Margin Trend</h3>
            <div className="h-full flex items-center justify-center text-slate-400">No profit data available.</div>
        </div>
      );
  }
  const maxValue = Math.max(...data.map(d => d.profit), 0) || 1;

  return (
    <div className="bg-slate-800/50 p-6 rounded-2xl border border-slate-700/50 shadow-lg h-96 flex flex-col">
      <h3 className="text-lg font-semibold text-slate-100 mb-4">Profit Margin Trend</h3>
      <div className="flex-1 flex items-end space-x-4">
        {data.map(item => (
          <div key={item.day} className="flex-1 flex flex-col items-center">
            <div 
              className="w-full bg-cyan-500/50 hover:bg-cyan-500 rounded-t-lg transition-colors"
              style={{ height: `${(item.profit / maxValue) * 100}%` }}
            ></div>
            <p className="text-xs text-slate-400 mt-2">{item.day}</p>
          </div>
        ))}
      </div>
    </div>
  );
};


const Dashboard: React.FC<{ user: any, profile: UserProfile }> = ({ user, profile }) => {
  const [stats, setStats] = useState({
    totalUsers: 0,
    newSignups: 0,
    averagePrice: 0,
    lowestTank: { levelPercent: 100, type: 'N/A' as string | FuelType },
  });
  const [profitData, setProfitData] = useState<ProfitDataPoint[]>([]);
  const [allUsers, setAllUsers] = useState<UserProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Modal states
  const [isNewReportModalOpen, setNewReportModalOpen] = useState(false);
  const [isAddUserModalOpen, setAddUserModalOpen] = useState(false);
  const [isApproveUserModalOpen, setApproveUserModalOpen] = useState(false);
  const [isDeleteUserModalOpen, setDeleteUserModalOpen] = useState(false);
  const [isSetPricesModalOpen, setSetPricesModalOpen] = useState(false);

  const fetchData = async () => {
    setError('');
    setLoading(true);
    try {
      // Fetch all data in parallel
      const [usersSnapshot, pricesSnapshot, tanksSnapshot, profitSnapshot] = await Promise.all([
        getDocs(query(collection(db, 'users'), orderBy('createdAt', 'desc'))),
        getDocs(collection(db, 'fuelPrices')),
        getDocs(collection(db, 'fuelTanks')),
        getDocs(query(collection(db, 'profitData'), orderBy('dayIndex')))
      ]);

      // Process Users
      const sevenDaysAgo = Timestamp.now().toMillis() - 7 * 24 * 60 * 60 * 1000;
      const usersList = usersSnapshot.docs.map(doc => {
          const data = doc.data();
          return {
              ...data,
              createdAt: (data.createdAt as Timestamp)?.toDate() || new Date(),
          } as UserProfile;
      });
      setAllUsers(usersList);
      const newSignups = usersList.filter(u => u.createdAt.getTime() > sevenDaysAgo).length;

      // Process Prices
      const prices = pricesSnapshot.docs.map(doc => doc.data() as FuelPrice);
      const averagePrice = prices.length > 0 ? prices.reduce((acc, p) => acc + p.price, 0) / prices.length : 0;

      // Process Tanks
      const tanks = tanksSnapshot.docs.map(doc => doc.data() as FuelTank);
      const lowestTank = tanks.reduce((lowest, tank) => {
          const levelPercent = (tank.level / tank.capacity) * 100;
          return levelPercent < lowest.levelPercent ? { levelPercent, type: tank.type } : lowest;
      }, { levelPercent: 100, type: 'N/A' as string | FuelType });

      // Process Profit
      const profitPoints = profitSnapshot.docs.map(doc => doc.data() as ProfitDataPoint);
      setProfitData(profitPoints);

      setStats({
        totalUsers: usersList.length,
        newSignups,
        averagePrice,
        lowestTank,
      });

    } catch (err) {
      console.error(err);
      setError('Failed to fetch dashboard data. Please check permissions and network.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleUserUpdate = () => {
      // Simple refetch of all data
      fetchData();
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-full">
        <LoadingSpinner />
      </div>
    );
  }

  if (error) {
    return <div className="bg-red-500/20 text-red-300 p-4 rounded-lg">{error}</div>;
  }
  
  // Icons for quick actions
  const DocumentTextIcon = () => <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>;
  const UserPlusIcon = () => <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M18 9v3m0 0v3m0-3h3m-3 0h-3m-2-5a4 4 0 11-8 0 4 4 0 018 0zM3 20a6 6 0 0112 0v1H3v-1z" /></svg>;
  const CheckBadgeIcon = () => <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4M7.835 4.697a3.42 3.42 0 001.946-.806 3.42 3.42 0 014.438 0 3.42 3.42 0 001.946.806 3.42 3.42 0 013.138 3.138 3.42 3.42 0 00.806 1.946 3.42 3.42 0 010 4.438 3.42 3.42 0 00-.806 1.946 3.42 3.42 0 01-3.138 3.138 3.42 3.42 0 00-1.946.806 3.42 3.42 0 01-4.438 0 3.42 3.42 0 00-1.946-.806 3.42 3.42 0 01-3.138-3.138 3.42 3.42 0 00-.806-1.946 3.42 3.42 0 010-4.438 3.42 3.42 0 00.806-1.946 3.42 3.42 0 013.138-3.138z" /></svg>;
  const TrashIcon = () => <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>;
  const CurrencyDollarIcon = () => <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v.01M12 6v-1.5M12 18v-1.5m-3.5-6H7m10 0h-1.5M12 4.5a7.5 7.5 0 110 15 7.5 7.5 0 010-15z" /></svg>;

  return (
    <div className="space-y-8">
      <header>
        <h1 className="text-3xl font-bold text-slate-100">Admin Dashboard</h1>
        <p className="text-slate-400 mt-1">Welcome, {profile.name}. Here's the station overview.</p>
      </header>
      
      {/* Stat Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <StatCard title="Total Users" value={stats.totalUsers.toString()} />
          <StatCard title="New Signups (7d)" value={stats.newSignups.toString()} />
          <StatCard title="Average Fuel Price" value={`$${stats.averagePrice.toFixed(2)}`} />
          <StatCard title="Lowest Tank" value={`${stats.lowestTank.type} at ${stats.lowestTank.levelPercent.toFixed(0)}%`} isPositive={stats.lowestTank.levelPercent > 25} />
      </div>

      {/* Quick Actions & Profit Trend */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-1 bg-slate-800/50 p-6 rounded-2xl border border-slate-700/50 shadow-lg">
              <h3 className="text-lg font-semibold text-slate-100 mb-4">Quick Actions</h3>
              <div className="grid grid-cols-2 gap-4">
                  <QuickActionButton icon={<DocumentTextIcon />} label="New Report" onClick={() => setNewReportModalOpen(true)} />
                  <QuickActionButton icon={<UserPlusIcon />} label="Add User" onClick={() => setAddUserModalOpen(true)} />
                  <QuickActionButton icon={<CheckBadgeIcon />} label="Approve User" onClick={() => setApproveUserModalOpen(true)} />
                  <QuickActionButton icon={<CurrencyDollarIcon />} label="Set Prices" onClick={() => setSetPricesModalOpen(true)} />
                  <QuickActionButton icon={<TrashIcon />} label="Delete User" onClick={() => setDeleteUserModalOpen(true)} />
              </div>
          </div>
          <div className="lg:col-span-2">
            <ProfitTrendChart data={profitData} />
          </div>
      </div>

      <AdminPanel />

      {/* Modals */}
      <NewReportModal isOpen={isNewReportModalOpen} onClose={() => setNewReportModalOpen(false)} />
      <AddUserModal isOpen={isAddUserModalOpen} onClose={() => setAddUserModalOpen(false)} onUserUpdate={handleUserUpdate} />
      <ApproveUserModal isOpen={isApproveUserModalOpen} onClose={() => setApproveUserModalOpen(false)} users={allUsers} onUserUpdate={handleUserUpdate} />
      <DeleteUserModal isOpen={isDeleteUserModalOpen} onClose={() => setDeleteUserModalOpen(false)} users={allUsers} currentUser={profile} onUserUpdate={handleUserUpdate} />
      <SetPricesModal isOpen={isSetPricesModalOpen} onClose={() => setSetPricesModalOpen(false)} />
    </div>
  );
};

const QuickActionButton: React.FC<{ icon: React.ReactNode; label: string; onClick: () => void }> = ({ icon, label, onClick }) => (
    <button onClick={onClick} className="bg-slate-700/70 hover:bg-slate-700 text-slate-200 font-semibold p-4 rounded-lg flex flex-col items-center justify-center space-y-2 transition-colors text-center">
        {icon}
        <span className="text-sm">{label}</span>
    </button>
);

const ArrowUpIcon = () => <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M5 15l7-7 7 7"></path></svg>;
const ArrowDownIcon = () => <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M19 9l-7 7-7-7"></path></svg>;

export default Dashboard;