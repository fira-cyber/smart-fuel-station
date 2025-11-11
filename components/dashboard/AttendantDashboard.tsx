import React, { useState, useEffect, Fragment, useRef } from 'react';
import { collection, onSnapshot, query, addDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '../../services/firebase';
import { User } from 'firebase/auth';
import { UserProfile, FuelType, FuelPrice, FuelTank } from '../../types';
import LoadingSpinner from '../common/LoadingSpinner';
import { Dialog, Transition } from '@headlessui/react';


// --- MODAL COMPONENTS ---

// Generic Modal Base
const ModalBase: React.FC<{ isOpen: boolean; onClose: () => void; title: string; children: React.ReactNode, size?: 'md' | 'lg' }> = ({ isOpen, onClose, title, children, size = 'md' }) => (
    <Transition appear show={isOpen} as={Fragment}>
        <Dialog as="div" className="relative z-10" onClose={onClose}>
            <Transition.Child as={Fragment} enter="ease-out duration-300" enterFrom="opacity-0" enterTo="opacity-100" leave="ease-in duration-200" leaveFrom="opacity-100" leaveTo="opacity-0">
                <div className="fixed inset-0 bg-black/50" />
            </Transition.Child>
            <div className="fixed inset-0 overflow-y-auto">
                <div className="flex min-h-full items-center justify-center p-4 text-center">
                    <Transition.Child as={Fragment} enter="ease-out duration-300" enterFrom="opacity-0 scale-95" enterTo="opacity-100 scale-100" leave="ease-in duration-200" leaveFrom="opacity-100 scale-100" leaveTo="opacity-0 scale-95">
                        <Dialog.Panel className={`w-full ${size === 'lg' ? 'max-w-lg' : 'max-w-md'} transform overflow-hidden rounded-2xl bg-slate-800 p-6 text-left align-middle shadow-xl transition-all border border-slate-700`}>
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

// Vehicle Registration Modal
const VehicleRegistrationModal: React.FC<{ isOpen: boolean; onClose: () => void; }> = ({ isOpen, onClose }) => {
    const [ownerName, setOwnerName] = useState('');
    const [fridNumber, setFridNumber] = useState('');
    const [plateNumber, setPlateNumber] = useState('');
    const [vehicleModel, setVehicleModel] = useState('');
    const [tankCapacity, setTankCapacity] = useState('');
    const [fuelEfficiency, setFuelEfficiency] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    const resetForm = () => {
        setOwnerName('');
        setFridNumber('');
        setPlateNumber('');
        setVehicleModel('');
        setTankCapacity('');
        setFuelEfficiency('');
        setLoading(false);
        setError('');
    };

    useEffect(() => {
        if (!isOpen) {
            // Delay reset to allow closing animation to finish
            setTimeout(resetForm, 300);
        }
    }, [isOpen]);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        setError('');

        try {
            await addDoc(collection(db, 'vehicles'), {
                ownerName,
                fridNumber,
                plateNumber,
                vehicleModel,
                tankCapacity: parseFloat(tankCapacity),
                fuelEfficiency: parseFloat(fuelEfficiency),
                registeredAt: serverTimestamp()
            });
            
            alert("Vehicle successfully registered!");
            onClose();

        } catch (err) {
            console.error("Vehicle registration failed:", err);
            setError("Failed to save registration. Please check your connection and try again.");
        } finally {
            setLoading(false);
        }
    };

    return (
        <ModalBase isOpen={isOpen} onClose={onClose} title="Register New Vehicle" size="lg">
            <div className="mt-2">
                <p className="text-sm text-slate-400">Enter the vehicle and owner details below.</p>
                 {error && <p className="bg-red-500/20 text-red-300 p-3 rounded-md mt-4 text-sm">{error}</p>}
            </div>
            <form onSubmit={handleSubmit} className="mt-4 space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                        <label className="block text-slate-400 text-sm font-bold mb-2" htmlFor="owner-name">Owner Full Name</label>
                        <input id="owner-name" type="text" value={ownerName} onChange={e => setOwnerName(e.target.value)} placeholder="John Doe" required className="w-full px-4 py-3 rounded-lg bg-slate-700 border border-slate-600 focus:outline-none focus:ring-2 focus:ring-indigo-500 text-slate-200" />
                    </div>
                    <div>
                        <label className="block text-slate-400 text-sm font-bold mb-2" htmlFor="vehicle-model">Vehicle Model</label>
                        <input id="vehicle-model" type="text" value={vehicleModel} onChange={e => setVehicleModel(e.target.value)} placeholder="Toyota Corolla" required className="w-full px-4 py-3 rounded-lg bg-slate-700 border border-slate-600 focus:outline-none focus:ring-2 focus:ring-indigo-500 text-slate-200" />
                    </div>
                     <div>
                        <label className="block text-slate-400 text-sm font-bold mb-2" htmlFor="plate-number">Plate Number</label>
                        <input id="plate-number" type="text" value={plateNumber} onChange={e => setPlateNumber(e.target.value)} placeholder="ABC-1234" required className="w-full px-4 py-3 rounded-lg bg-slate-700 border border-slate-600 focus:outline-none focus:ring-2 focus:ring-indigo-500 text-slate-200" />
                    </div>
                    <div>
                        <label className="block text-slate-400 text-sm font-bold mb-2" htmlFor="frid-number">FRID Number</label>
                        <input id="frid-number" type="text" value={fridNumber} onChange={e => setFridNumber(e.target.value)} placeholder="Scan barcode..." required className="w-full px-4 py-3 rounded-lg bg-slate-700 border border-slate-600 focus:outline-none focus:ring-2 focus:ring-indigo-500 text-slate-200" />
                    </div>
                    <div>
                        <label className="block text-slate-400 text-sm font-bold mb-2" htmlFor="tank-capacity">Tank Capacity (Liters)</label>
                        <input id="tank-capacity" type="number" value={tankCapacity} onChange={e => setTankCapacity(e.target.value)} placeholder="e.g., 42" required className="w-full px-4 py-3 rounded-lg bg-slate-700 border border-slate-600 focus:outline-none focus:ring-2 focus:ring-indigo-500 text-slate-200" />
                    </div>
                     <div>
                        <label className="block text-slate-400 text-sm font-bold mb-2" htmlFor="fuel-efficiency">Fuel Efficiency (km/L)</label>
                        <input id="fuel-efficiency" type="number" value={fuelEfficiency} onChange={e => setFuelEfficiency(e.target.value)} placeholder="e.g., 15.5" required className="w-full px-4 py-3 rounded-lg bg-slate-700 border border-slate-600 focus:outline-none focus:ring-2 focus:ring-indigo-500 text-slate-200" />
                    </div>
                </div>
                
                <div className="pt-4 flex items-center justify-end space-x-4 border-t border-slate-700/50">
                    <button type="button" onClick={onClose} className="text-sm text-slate-400 hover:text-white">Cancel</button>
                    <button type="submit" disabled={loading} className="w-36 inline-flex items-center justify-center rounded-md border border-transparent bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:bg-indigo-800 disabled:cursor-wait">
                        {loading ? <LoadingSpinner /> : 'Register Vehicle'}
                    </button>
                </div>
            </form>
        </ModalBase>
    )
};

// Fuel Sale Modal
const FuelSaleModal: React.FC<{
  isOpen: boolean;
  onClose: () => void;
  fuelPrices: FuelPrice[];
  profile: UserProfile;
}> = ({ isOpen, onClose, fuelPrices, profile }) => {
    const [fuelType, setFuelType] = useState<FuelType>(FuelType.GASOLINE);
    const [liters, setLiters] = useState('');
    const [odometer, setOdometer] = useState('');
    const [paymentMethod, setPaymentMethod] = useState<'cash' | 'telebirr'>('cash');
    const [customerEmail, setCustomerEmail] = useState('');
    const [totalPrice, setTotalPrice] = useState<number | null>(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    const selectedPrice = fuelPrices.find(p => p.type === fuelType)?.price || 0;

    useEffect(() => {
        if (isOpen) {
            // Reset state on open
            setFuelType(fuelPrices[0]?.type || FuelType.GASOLINE);
            setLiters('');
            setOdometer('');
            setPaymentMethod('cash');
            setCustomerEmail('');
            setTotalPrice(null);
            setLoading(false);
            setError('');
        }
    }, [isOpen, fuelPrices]);

    useEffect(() => {
        const litersNum = parseFloat(liters);
        if (!isNaN(litersNum) && litersNum > 0 && selectedPrice > 0) {
            setTotalPrice(litersNum * selectedPrice);
        } else {
            setTotalPrice(null);
        }
    }, [liters, fuelType, selectedPrice]);

    const handleGetReceipt = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!totalPrice || totalPrice <= 0) {
            setError('Please enter a valid amount of liters.');
            return;
        }

        setLoading(true);
        setError('');

        try {
            await addDoc(collection(db, 'sales'), {
                fuelType,
                liters: parseFloat(liters),
                totalPrice,
                odometer: odometer ? parseFloat(odometer) : null,
                paymentMethod,
                customerEmail: customerEmail.trim(),
                attendantId: profile.uid,
                attendantName: profile.name,
                createdAt: serverTimestamp(),
            });

            const message = customerEmail.trim()
                ? `Receipt sent successfully to ${customerEmail.trim()} (simulation)!`
                : 'Sale logged successfully.';
            alert(message);
            onClose();

        } catch (err) {
            console.error(err);
            setError('Failed to record sale. Please try again.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <ModalBase isOpen={isOpen} onClose={onClose} title="Fuel Sale Transaction" size="lg">
            <form onSubmit={handleGetReceipt} className="mt-4 space-y-4">
                {error && <p className="bg-red-500/20 text-red-300 p-3 rounded-md text-sm">{error}</p>}
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                        <label className="block text-slate-400 text-sm font-bold mb-2">Fuel Type</label>
                        <select value={fuelType} onChange={e => setFuelType(e.target.value as FuelType)} className="w-full px-4 py-3 rounded-lg bg-slate-700 border border-slate-600 focus:outline-none focus:ring-2 focus:ring-indigo-500 text-slate-200">
                            {fuelPrices.map(p => <option key={p.type} value={p.type}>{p.type} (${p.price.toFixed(2)}/L)</option>)}
                        </select>
                    </div>

                    <div>
                        <label className="block text-slate-400 text-sm font-bold mb-2">Amount (Liters)</label>
                        <input type="number" step="0.01" value={liters} onChange={e => setLiters(e.target.value)} placeholder="e.g., 25.5" required className="w-full px-4 py-3 rounded-lg bg-slate-700 border border-slate-600 focus:outline-none focus:ring-2 focus:ring-indigo-500 text-slate-200" />
                    </div>
                    
                    <div>
                        <label htmlFor="odometer" className="block text-slate-400 text-sm font-bold mb-2">Odometer (km, Optional)</label>
                        <input id="odometer" type="number" step="0.1" value={odometer} onChange={e => setOdometer(e.target.value)} placeholder="e.g., 150420" className="w-full px-4 py-3 rounded-lg bg-slate-700 border border-slate-600 focus:outline-none focus:ring-2 focus:ring-indigo-500 text-slate-200" />
                    </div>

                    <div>
                        <label htmlFor="customer-email" className="block text-slate-400 text-sm font-bold mb-2">Customer Email (Optional)</label>
                        <input id="customer-email" type="email" value={customerEmail} onChange={e => setCustomerEmail(e.target.value)} placeholder="For sending receipt..." className="w-full px-4 py-3 rounded-lg bg-slate-700 border border-slate-600 focus:outline-none focus:ring-2 focus:ring-indigo-500 text-slate-200" />
                    </div>
                </div>

                <div className="pt-4 border-t border-slate-700/50">
                    <p className="text-slate-400 text-sm font-bold text-center mb-2">Total Price</p>
                    <div className="bg-slate-900/70 p-4 rounded-lg text-center border border-slate-700/50">
                        <p className="text-4xl font-mono font-bold text-emerald-400">
                            {totalPrice ? `$${totalPrice.toFixed(2)}` : '$0.00'}
                        </p>
                    </div>
                </div>
                
                <div>
                    <label className="block text-slate-400 text-sm font-bold mb-2">Payment Method</label>
                    <div className="flex gap-4">
                        <button 
                            type="button" 
                            onClick={() => setPaymentMethod('cash')} 
                            className={`flex-1 p-3 rounded-lg text-center transition-colors ${paymentMethod === 'cash' ? 'bg-indigo-600 text-white ring-2 ring-indigo-400' : 'bg-slate-700 hover:bg-slate-600'}`}>
                            Cash
                        </button>
                        <button 
                            type="button" 
                            onClick={() => setPaymentMethod('telebirr')} 
                            className={`flex-1 p-3 rounded-lg text-center transition-colors ${paymentMethod === 'telebirr' ? 'bg-indigo-600 text-white ring-2 ring-indigo-400' : 'bg-slate-700 hover:bg-slate-600'}`}>
                            Telebirr
                        </button>
                    </div>
                </div>

                <div className="pt-2 flex items-center justify-end space-x-4">
                    <button type="button" onClick={onClose} className="text-sm text-slate-400 hover:text-white">Cancel</button>
                    <button type="submit" disabled={loading || !totalPrice || totalPrice <= 0} className="w-40 inline-flex items-center justify-center rounded-md border border-transparent bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:bg-indigo-800/50 disabled:cursor-not-allowed">
                        {loading ? <LoadingSpinner /> : 'Get Receipt'}
                    </button>
                </div>
            </form>
        </ModalBase>
    );
};

interface AttendantDashboardProps {
  user: User;
  profile: UserProfile;
}

const AttendantDashboard: React.FC<AttendantDashboardProps> = ({ user, profile }) => {
  const [fuelPrices, setFuelPrices] = useState<FuelPrice[]>([]);
  const [fuelTanks, setFuelTanks] = useState<FuelTank[]>([]);
  const [loadingPrices, setLoadingPrices] = useState(true);
  const [loadingTanks, setLoadingTanks] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Modal States
  const [isVehicleModalOpen, setVehicleModalOpen] = useState(false);
  const [isFuelSaleModalOpen, setFuelSaleModalOpen] = useState(false);

  useEffect(() => {
    const handleSnapshotError = (err: Error) => {
        console.error(err);
        setError("Failed to fetch live station data. Please check your connection and permissions.");
        setLoadingPrices(false);
        setLoadingTanks(false);
    };

    const pricesUnsub = onSnapshot(query(collection(db, 'fuelPrices')), (snapshot) => {
        setFuelPrices(snapshot.docs.map(doc => doc.data() as FuelPrice));
        setLoadingPrices(false);
    }, handleSnapshotError);

    const tanksUnsub = onSnapshot(query(collection(db, 'fuelTanks')), (snapshot) => {
        setFuelTanks(snapshot.docs.map(doc => doc.data() as FuelTank));
        setLoadingTanks(false);
    }, handleSnapshotError);

    return () => {
      pricesUnsub();
      tanksUnsub();
    };
  }, []);

  return (
    <>
    <div className="space-y-8">
      <header>
        <h1 className="text-3xl font-bold text-slate-100">Welcome, {profile.name.split(' ')[0]}!</h1>
        <p className="text-slate-400 mt-1">Here is the current status and your operational tools.</p>
      </header>
      
      {error && <div className="bg-red-500/20 text-red-300 p-4 rounded-lg">{error}</div>}

      {/* Fuel Prices Section */}
      <div>
        <h2 className="text-xl font-semibold text-slate-200 mb-4">Current Fuel Prices</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {loadingPrices ? (
                Array.from({ length: 3 }).map((_, i) => (
                    <div key={i} className="bg-slate-800/50 p-6 rounded-2xl border border-slate-700/50 shadow-lg h-32 flex justify-center items-center"><LoadingSpinner/></div>
                ))
            ) : fuelPrices.length > 0 ? (
                fuelPrices.map(fuel => <PriceCard key={fuel.type} fuel={fuel} />)
            ) : (
                <p className="text-slate-400 md:col-span-3">No fuel price data available.</p>
            )}
        </div>
      </div>
      
      {/* Fuel Tank Levels & Quick Actions */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="bg-slate-800/50 p-6 rounded-2xl border border-slate-700/50 shadow-lg space-y-6">
           <h3 className="text-lg font-semibold text-slate-100 mb-2">Fuel Tank Levels</h3>
           {loadingTanks ? (
                <div className="flex justify-center items-center p-8"><LoadingSpinner /></div>
           ) : fuelTanks.length > 0 ? (
                fuelTanks.map(tank => <FuelGauge key={tank.type} tank={tank} />)
           ) : (
                <p className="text-slate-400">No tank level data available.</p>
           )}
        </div>

        <div className="bg-slate-800/50 p-6 rounded-2xl border border-slate-700/50 shadow-lg">
            <h3 className="text-lg font-semibold text-slate-100 mb-4">Operations Center</h3>
            <div className="grid grid-cols-2 gap-4">
                <OperationButton icon={<CarIcon />} label="Vehicle Registration" onClick={() => setVehicleModalOpen(true)} />
                <OperationButton icon={<CurrencyDollarIcon />} label="Fuel Sale" onClick={() => setFuelSaleModalOpen(true)} />
            </div>
        </div>
      </div>
    </div>
    
    {/* Modals */}
    <VehicleRegistrationModal isOpen={isVehicleModalOpen} onClose={() => setVehicleModalOpen(false)} />
    <FuelSaleModal isOpen={isFuelSaleModalOpen} onClose={() => setFuelSaleModalOpen(false)} fuelPrices={fuelPrices} profile={profile} />
    </>
  );
};

// --- Reusable Sub-components ---

const OperationButton: React.FC<{ icon: React.ReactNode; label: string; onClick: () => void }> = ({ icon, label, onClick }) => (
    <button onClick={onClick} className="bg-slate-700/70 hover:bg-slate-700 text-slate-200 font-semibold p-4 rounded-lg flex flex-col items-center justify-center space-y-2 transition-colors text-center h-28">
        {icon}
        <span className="text-sm">{label}</span>
    </button>
);


const PriceCard: React.FC<{ fuel: FuelPrice }> = ({ fuel }) => {
  const isPositive = fuel.change >= 0;
  return (
    <div className="bg-slate-800/50 p-6 rounded-2xl border border-slate-700/50 shadow-lg">
      <div className="flex justify-between items-start">
        <p className="text-slate-300 font-medium">{fuel.type}</p>
        <div className={`flex items-center space-x-1 text-sm font-semibold ${isPositive ? 'text-green-400' : 'text-red-400'}`}>
          {isPositive ? <ArrowUpIcon /> : <ArrowDownIcon />}
          <span>${Math.abs(fuel.change).toFixed(2)}</span>
        </div>
      </div>
      <p className="text-4xl font-bold text-white mt-2">${fuel.price.toFixed(2)}<span className="text-xl text-slate-400">/gal</span></p>
    </div>
  );
};

const FuelGauge: React.FC<{ tank: FuelTank }> = ({ tank }) => {
    const percentage = (tank.level / tank.capacity) * 100;
    let barColor = 'bg-green-500';
    if (percentage < 50) barColor = 'bg-yellow-500';
    if (percentage < 25) barColor = 'bg-red-500';

    return (
        <div>
            <div className="flex justify-between items-baseline mb-1">
                <p className="font-semibold text-slate-200">{tank.type}</p>
                <p className="text-sm text-slate-400">{tank.level.toLocaleString()} / {tank.capacity.toLocaleString()} gal</p>
            </div>
            <div className="w-full bg-slate-700 rounded-full h-4">
                <div 
                    className={`${barColor} h-4 rounded-full transition-all duration-500`}
                    style={{ width: `${percentage}%` }}
                ></div>
            </div>
             <p className="text-right text-xs text-slate-400 mt-1 font-mono">{percentage.toFixed(1)}% Full</p>
        </div>
    );
};

// Icons
const ArrowUpIcon = () => <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M5 15l7-7 7 7"></path></svg>;
const ArrowDownIcon = () => <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M19 9l-7 7-7-7"></path></svg>;

const CarIcon = () => <svg className="w-6 h-6 mb-1 text-slate-300" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 16l4-5h-5l-4 5h5zM7 16l-4-5h5l4 5H7z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 16V3m-4 5h8M3 16h18" /></svg>;
const CurrencyDollarIcon = () => <svg className="w-6 h-6 mb-1 text-slate-300" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 6v12m-3-6h6m-6 4h6m-6-8h6" /><path d="M12 18a6 6 0 100-12 6 6 0 000 12z" /></svg>;
const ShieldExclamationIcon = () => <svg className="w-6 h-6 mb-1 text-slate-300" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 15v-4m0-4h.01" /></svg>;
const DocumentChartBarIcon = () => <svg className="w-6 h-6 mb-1 text-slate-300" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 17v-4m3 4v-2m3 2v-6m2 10H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>;
const ArrowUpTrayIcon = () => <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5m-13.5-9L12 3m0 0l4.5 4.5M12 3v13.5" /></svg>;


export default AttendantDashboard;