import React, { useState, useEffect, Fragment } from 'react';
import { collection, query, where, getDocs, addDoc, serverTimestamp, orderBy, limit, onSnapshot, doc, updateDoc } from 'firebase/firestore';
import { db } from '../../services/firebase';
import { Vehicle, FuelLog, UserProfile, FuelType, FuelPrice } from '../../types';
import LoadingSpinner from '../common/LoadingSpinner';
import { Dialog, Transition, RadioGroup } from '@headlessui/react';
import { GoogleGenAI, Type } from '@google/genai';

// --- SVG Icons for Stat Card ---
const CalendarIcon = () => <svg className="w-6 h-6 text-slate-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>;
const FuelPumpIcon = () => <svg className="w-6 h-6 text-slate-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14 13h-4v5h4v-5z" /></svg>;
const SpeedometerIcon = () => <svg className="w-6 h-6 text-slate-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>;
const RoadIcon = () => <svg className="w-6 h-6 text-slate-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" /></svg>;

// --- Receipt Modal ---
interface ReceiptModalProps {
    isOpen: boolean;
    onClose: () => void;
    saleData: { docId: string; totalPrice: number; liters: number; fuelType: FuelType };
    vehicleInfo: Vehicle | null; // Pass vehicle info
    attendantName: string; // Pass attendant name
    onSendReceipt: (docId: string, customerName: string, customerEmail: string) => Promise<void>;
}

const ReceiptModal: React.FC<ReceiptModalProps> = ({ isOpen, onClose, saleData, vehicleInfo, attendantName, onSendReceipt }) => {
    const [customerName, setCustomerName] = useState('');
    const [customerEmail, setCustomerEmail] = useState('');
    const [isGenerating, setIsGenerating] = useState(false);
    const [generatedContent, setGeneratedContent] = useState<{ subject: string; body: string } | null>(null);
    const [generationError, setGenerationError] = useState('');

    // Reset state when modal is closed
    useEffect(() => {
        if (!isOpen) {
            // Delay to allow animation to finish
            setTimeout(() => {
                setCustomerName('');
                setCustomerEmail('');
                setIsGenerating(false);
                setGeneratedContent(null);
                setGenerationError('');
            }, 300);
        }
    }, [isOpen]);

    const handleGenerateReceipt = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsGenerating(true);
        setGenerationError('');
        
        try {
            // 1. Save customer info to Firestore
            await onSendReceipt(saleData.docId, customerName, customerEmail);

            // 2. Generate email content with Gemini
            const ai = new GoogleGenAI({ apiKey: process.env.API_KEY! });
            
            const prompt = `
                Generate a professional and friendly email receipt for a fuel purchase.
                The customer is named ${customerName || 'Valued Customer'}.
                The attendant who assisted them was ${attendantName}.
                The station is "Smart Fuel Station".
                
                Purchase Details:
                - Fuel Type: ${saleData.fuelType}
                - Amount: ${saleData.liters.toFixed(2)} Liters
                - Total Price: $${saleData.totalPrice.toFixed(2)}
                
                ${vehicleInfo ? `Vehicle Information:
                - Model: ${vehicleInfo.vehicleModel}
                - Plate Number: ${vehicleInfo.plateNumber}` : ''}

                The response should be a JSON object with two keys: "subject" and "body".
                The subject should be something like "Your Fuel Receipt from Smart Fuel Station".
                The body should be plain text, well-formatted for an email, including a greeting, the details, and a thank you message. Use newline characters (\\n) for line breaks in the body.
            `;

            const responseSchema = {
                type: Type.OBJECT,
                properties: {
                    subject: { type: Type.STRING },
                    body: { type: Type.STRING },
                },
                required: ['subject', 'body'],
            };

            const response = await ai.models.generateContent({
                model: 'gemini-2.5-flash',
                contents: prompt,
                config: {
                    responseMimeType: 'application/json',
                    responseSchema: responseSchema,
                },
            });
            
            const jsonText = response.text.trim();
            const parsedContent = JSON.parse(jsonText);
            setGeneratedContent(parsedContent);

        } catch (err) {
            console.error("Failed to generate receipt or save data:", err);
            setGenerationError("Sorry, we couldn't generate the receipt at this time. The sale was still logged.");
        } finally {
            setIsGenerating(false);
        }
    };
    
    const mailtoHref = generatedContent ? `mailto:${customerEmail}?subject=${encodeURIComponent(generatedContent.subject)}&body=${encodeURIComponent(generatedContent.body)}` : '';

    return (
        <Transition appear show={isOpen} as={Fragment}>
            <Dialog as="div" className="relative z-20" onClose={onClose}>
                <Transition.Child as={Fragment} enter="ease-out duration-300" enterFrom="opacity-0" enterTo="opacity-100" leave="ease-in duration-200" leaveFrom="opacity-100" leaveTo="opacity-0">
                    <div className="fixed inset-0 bg-black/60" />
                </Transition.Child>
                <div className="fixed inset-0 overflow-y-auto">
                    <div className="flex min-h-full items-center justify-center p-4 text-center">
                        <Transition.Child as={Fragment} enter="ease-out duration-300" enterFrom="opacity-0 scale-95" enterTo="opacity-100 scale-100" leave="ease-in duration-200" leaveFrom="opacity-100 scale-100" leaveTo="opacity-0 scale-95">
                            <Dialog.Panel className="w-full max-w-md transform overflow-hidden rounded-2xl bg-slate-800 p-6 text-left align-middle shadow-xl transition-all border border-slate-700">
                                <Dialog.Title as="h3" className="text-lg font-medium leading-6 text-slate-100">
                                    {generatedContent ? 'Receipt Generated' : 'Generate & Send Receipt'}
                                </Dialog.Title>
                                
                                {generationError && <p className="bg-red-500/20 text-red-300 p-3 rounded-md mt-4 text-sm">{generationError}</p>}

                                {!generatedContent ? (
                                    <>
                                        <div className="mt-4 bg-slate-900/50 p-4 rounded-lg border border-slate-700">
                                            <h4 className="font-bold text-slate-200">Sale Summary</h4>
                                            <p className="text-slate-400">Total Price: <span className="font-bold text-white">${saleData.totalPrice.toFixed(2)}</span></p>
                                            <p className="text-slate-400">{saleData.liters.toFixed(2)} Liters of {saleData.fuelType}</p>
                                        </div>
                                        <form onSubmit={handleGenerateReceipt} className="mt-4 space-y-4">
                                             <div>
                                                <label htmlFor="customer-name" className="block text-slate-400 text-sm font-bold mb-2">Customer Name (Optional)</label>
                                                <input id="customer-name" type="text" value={customerName} onChange={e => setCustomerName(e.target.value)} placeholder="e.g., Jane Doe" className="w-full px-4 py-3 rounded-lg bg-slate-700 border border-slate-600 focus:outline-none focus:ring-2 focus:ring-indigo-500 text-slate-200" />
                                            </div>
                                            <div>
                                                <label htmlFor="customer-email" className="block text-slate-400 text-sm font-bold mb-2">Customer Email</label>
                                                <input id="customer-email" type="email" value={customerEmail} onChange={e => setCustomerEmail(e.target.value)} placeholder="jane.doe@example.com" required className="w-full px-4 py-3 rounded-lg bg-slate-700 border border-slate-600 focus:outline-none focus:ring-2 focus:ring-indigo-500 text-slate-200" />
                                            </div>
                                            <div className="pt-2 flex items-center justify-end space-x-4">
                                                <button type="button" onClick={onClose} className="text-sm text-slate-400 hover:text-white">Skip</button>
                                                <button type="submit" disabled={isGenerating} className="w-48 inline-flex items-center justify-center rounded-md border border-transparent bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:bg-indigo-800">
                                                    {isGenerating ? <LoadingSpinner /> : 'Generate & Send Receipt'}
                                                </button>
                                            </div>
                                        </form>
                                    </>
                                ) : (
                                    <div className="mt-4">
                                        <div className="space-y-2">
                                            <div>
                                                <label className="text-xs font-bold text-slate-400">To:</label>
                                                <p className="text-sm p-2 bg-slate-700/50 rounded-md">{customerEmail}</p>
                                            </div>
                                            <div>
                                                <label className="text-xs font-bold text-slate-400">Subject:</label>
                                                <p className="text-sm p-2 bg-slate-700/50 rounded-md">{generatedContent.subject}</p>
                                            </div>
                                            <div>
                                                <label className="text-xs font-bold text-slate-400">Body Preview:</label>
                                                <textarea readOnly value={generatedContent.body} className="w-full h-40 p-2 text-sm bg-slate-900/50 border border-slate-700 rounded-md font-mono" />
                                            </div>
                                        </div>
                                        <div className="mt-6 flex items-center justify-end space-x-4">
                                             <button type="button" onClick={onClose} className="text-sm text-slate-400 hover:text-white">Done</button>
                                             <a href={mailtoHref} onClick={onClose} className="inline-flex items-center justify-center rounded-md border border-transparent bg-green-600 px-4 py-2 text-sm font-medium text-white hover:bg-green-700">
                                                Open in Email Client
                                             </a>
                                        </div>
                                    </div>
                                )}
                            </Dialog.Panel>
                        </Transition.Child>
                    </div>
                </div>
            </Dialog>
        </Transition>
    );
};


const FuelSalesPage: React.FC<{ profile: UserProfile }> = ({ profile }) => {
    // UI Flow State
    const [activeStep, setActiveStep] = useState<'identify' | 'fraud_check' | 'result' | 'calculate_price'>('identify');

    // Vehicle & Log State
    const [frid, setFrid] = useState('');
    const [vehicle, setVehicle] = useState<Vehicle | null>(null);
    const [lastLog, setLastLog] = useState<FuelLog | null>(null);
    const [loadingVehicle, setLoadingVehicle] = useState(false);
    const [error, setError] = useState('');
    
    // Sale Input State
    const [odometer, setOdometer] = useState('');
    const [litersAdded, setLitersAdded] = useState('');
    const [gaugeReading, setGaugeReading] = useState('');
    const [fuelType, setFuelType] = useState<FuelType>(FuelType.GASOLINE);
    const [paymentMethod, setPaymentMethod] = useState<'cash' | 'telebirr'>('cash');
    const [isFirstVisit, setIsFirstVisit] = useState(false);
    const [isFuelTypeModalOpen, setIsFuelTypeModalOpen] = useState(false);
    
    // Price & Process State
    const [fuelPrices, setFuelPrices] = useState<FuelPrice[]>([]);
    const [loadingPrices, setLoadingPrices] = useState(true);
    const [isChecking, setIsChecking] = useState(false);
    const [isFinalizing, setIsFinalizing] = useState(false);
    const [totalPrice, setTotalPrice] = useState<number | null>(null);
    const [fraudResult, setFraudResult] = useState<{ status: 'normal' | 'fraud'; message: string } | null>(null);

    // Receipt State
    const [isReceiptModalOpen, setIsReceiptModalOpen] = useState(false);
    const [completedSaleData, setCompletedSaleData] = useState<{ docId: string; totalPrice: number; liters: number; fuelType: FuelType } | null>(null);

    // Fetch prices from Firestore
    useEffect(() => {
        setLoadingPrices(true);
        const pricesUnsub = onSnapshot(collection(db, 'fuelPrices'), 
            (snapshot) => {
                const prices = snapshot.docs.map(doc => doc.data() as FuelPrice);
                setFuelPrices(prices);
                setLoadingPrices(false);
            }, 
            (err) => {
                console.error(err);
                setError("Failed to load fuel prices.");
                setLoadingPrices(false);
            }
        );
        return () => pricesUnsub();
    }, []);
    
    // Auto-calculate total price
    useEffect(() => {
        if (loadingPrices || activeStep !== 'calculate_price') return;

        const currentLiters = parseFloat(litersAdded);
        const priceInfo = fuelPrices.find(p => p.type === fuelType);

        if (priceInfo && !isNaN(currentLiters) && currentLiters > 0) {
            setTotalPrice(currentLiters * priceInfo.price);
        } else {
            setTotalPrice(null);
        }
    }, [litersAdded, fuelType, fuelPrices, loadingPrices, activeStep]);


    const resetSaleState = () => {
        setOdometer('');
        setLitersAdded('');
        setGaugeReading('');
        setFuelType(FuelType.GASOLINE);
        setPaymentMethod('cash');
        setIsChecking(false);
        setIsFinalizing(false);
        setTotalPrice(null);
        setFraudResult(null);
        setIsFirstVisit(false);
        setActiveStep(vehicle ? 'fraud_check' : 'identify');
    };
    
    const resetAllState = () => {
        setFrid('');
        setVehicle(null);
        setLastLog(null);
        setLoadingVehicle(false);
        setError('');
        resetSaleState();
    };

    const handleCheckVehicle = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!frid.trim()) return;
        
        setError('');
        setLoadingVehicle(true);

        try {
            const vehiclesRef = collection(db, 'vehicles');
            const qVehicle = query(vehiclesRef, where('fridNumber', '==', frid.trim()));
            const vehicleSnapshot = await getDocs(qVehicle);

            if (vehicleSnapshot.empty) {
                setError('Vehicle with this FRID is not registered.');
                setLoadingVehicle(false);
                return;
            }
            
            const vehicleData = { uid: vehicleSnapshot.docs[0].id, ...vehicleSnapshot.docs[0].data() } as Vehicle;
            setVehicle(vehicleData);

            const logsRef = collection(db, 'fuelLogs');
            const qLogs = query(logsRef, where('vehicleId', '==', vehicleData.uid), orderBy('timestamp', 'desc'), limit(1));
            const logSnapshot = await getDocs(qLogs);

            setLastLog(logSnapshot.empty ? null : { id: logSnapshot.docs[0].id, ...logSnapshot.docs[0].data() } as FuelLog);
            setActiveStep('fraud_check');

        } catch (err: any) {
            console.error(err);
            setError('An error occurred while fetching vehicle data. Ensure database indexes are built.');
        } finally {
            setLoadingVehicle(false);
        }
    };

    const handleFraudCheck = (e: React.FormEvent) => {
        e.preventDefault();
        if (!vehicle) return;

        setIsChecking(true);
        setError('');
        setFraudResult(null);
        setTotalPrice(null);

        let currentOdometer = parseFloat(odometer);
        let fuelAdded = parseFloat(litersAdded);
        let currentGaugeReading = parseFloat(gaugeReading);
        
        try {
            if (isFirstVisit) {
                 if (isNaN(currentOdometer)) currentOdometer = 0;
                if (isNaN(fuelAdded)) fuelAdded = 0;
                if (isNaN(currentGaugeReading)) currentGaugeReading = 0;
            } else {
                if (isNaN(currentOdometer) || isNaN(fuelAdded) || isNaN(currentGaugeReading)) {
                    setError("Please enter valid numbers for all fields.");
                    setIsChecking(false);
                    return;
                }
            }

            if (currentGaugeReading < 0 || currentGaugeReading > 100) {
                setError("Gauge reading must be between 0 and 100.");
                setIsChecking(false);
                return;
            }
            if (lastLog && !isFirstVisit && currentOdometer < lastLog.odometer) {
                setError('Current odometer reading cannot be less than the last recorded reading.');
                setIsChecking(false);
                return;
            }
            
            const fraudAlerts: string[] = [];
            if (!isFirstVisit) {
                const spaceInTank = vehicle.tankCapacity * (1 - (currentGaugeReading / 100));
                if (fuelAdded > (spaceInTank * 1.05)) { // 5% tolerance
                    fraudAlerts.push(`Tank Overflow Anomaly: Adding ${fuelAdded.toFixed(1)}L to a space of ~${spaceInTank.toFixed(1)}L is not possible.`);
                }
                
                if (lastLog) {
                     const distanceTraveled = currentOdometer - lastLog.odometer;
                     if (distanceTraveled > 1 && vehicle.fuelEfficiency > 0) {
                        const expectedFuelUsedByOdometer = distanceTraveled / vehicle.fuelEfficiency;
                        const gaugeChangePercent = lastLog.fuelGaugeOnArrival - currentGaugeReading;

                        if (gaugeChangePercent > 0) {
                            const fuelUsedByGauge = (gaugeChangePercent / 100) * vehicle.tankCapacity;
                            const discrepancy = Math.abs(fuelUsedByGauge - expectedFuelUsedByOdometer);
                            const discrepancyTolerance = Math.max(5, vehicle.tankCapacity * 0.15); 

                            if (discrepancy > discrepancyTolerance) {
                                fraudAlerts.push(`Odometer/Gauge Mismatch: Odometer suggests ${expectedFuelUsedByOdometer.toFixed(1)}L used, but gauge suggests ${fuelUsedByGauge.toFixed(1)}L used.`);
                            }
                        }
                     }
                }
            }

            if (fraudAlerts.length > 0) {
                setFraudResult({ status: 'fraud', message: `FRAUD ALERT! ${fraudAlerts.join(' ')}` });
                setActiveStep('result');
            } else {
                setFraudResult({ status: 'normal', message: 'No anomalies detected.' });
                setActiveStep('calculate_price');
            }

        } catch (err) {
             console.error("Error in fraud check logic", err);
             setError("An unexpected error occurred during analysis.");
        } finally {
            setIsChecking(false);
        }
    };
    
    const handleGetReceipt = async () => {
        if (!vehicle || totalPrice === null || totalPrice <= 0) {
            setError("Cannot finalize sale. Price not calculated or is invalid.");
            return;
        }
        
        setIsFinalizing(true);
        setError('');
        
        const currentLiters = parseFloat(litersAdded);
        if (isNaN(currentLiters) || currentLiters <= 0) {
            setError("Invalid sale data. Please check liters and fuel type.");
            setIsFinalizing(false);
            return;
        }

        try {
            const docRef = await addDoc(collection(db, 'fuelLogs'), {
                vehicleId: vehicle.uid,
                fridNumber: vehicle.fridNumber,
                odometer: parseFloat(odometer) || 0,
                litersAdded: currentLiters,
                fuelGaugeOnArrival: parseFloat(gaugeReading) || 0,
                fuelType: fuelType,
                totalPrice: totalPrice,
                paymentMethod: paymentMethod,
                timestamp: serverTimestamp(),
                attendantId: profile.uid,
                attendantName: profile.name,
                fraudCheckResult: fraudResult?.status || 'normal',
            });

            setCompletedSaleData({
                docId: docRef.id,
                totalPrice: totalPrice,
                liters: currentLiters,
                fuelType
            });
            setIsReceiptModalOpen(true);

        } catch (err: any) {
            console.error("Error saving fuel log:", err);
            setError("Failed to save the transaction log. Please try again.");
        } finally {
            setIsFinalizing(false);
        }
    };

    const handleSendReceipt = async (docId: string, customerName: string, customerEmail: string) => {
        // This function now only handles the DB update. The AI generation is in the modal.
        try {
            const logRef = doc(db, 'fuelLogs', docId);
            await updateDoc(logRef, { customerName, customerEmail });
        } catch (error) {
            console.error('Failed to update log with customer info:', error);
            // The modal will show its own error state, but we can log this.
            throw new Error("Failed to save customer info to database.");
        }
    };
    
    const renderRightPanelContent = () => {
        if (!vehicle) {
            return <div className="h-full flex items-center justify-center text-slate-500"><p>Waiting for vehicle identification...</p></div>;
        }
        
        switch (activeStep) {
            case 'fraud_check':
                return (
                    <div>
                         <div className="bg-slate-700/50 p-3 rounded-lg mb-4">
                             <h3 className="text-lg font-semibold text-slate-100">
                                {isFirstVisit ? 'Mode: Log First Visit' : 'Mode: Fraud Detection'}
                            </h3>
                            <p className="text-sm text-slate-400">
                                {isFirstVisit 
                                    ? 'Data entry is optional. Click "Go to Sale" to proceed directly.'
                                    : 'Enter current readings to check against the vehicle\'s history.'
                                }
                            </p>
                        </div>
                        
                        {error && <p className="bg-red-500/20 text-red-300 p-3 rounded-md mb-4 text-sm">{error}</p>}
                        
                        <form onSubmit={handleFraudCheck} className="space-y-4">
                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                                <div>
                                    <label htmlFor="odometer" className="block text-slate-400 text-sm font-bold mb-2">Odometer (km)</label>
                                    <input id="odometer" type="number" step="0.1" value={odometer} onChange={e => setOdometer(e.target.value)} placeholder="e.g., 150420" required={!isFirstVisit} className="w-full px-4 py-3 rounded-lg bg-slate-700 border border-slate-600 focus:outline-none focus:ring-2 focus:ring-indigo-500 text-slate-200" />
                                </div>
                                <div>
                                    <label htmlFor="liters" className="block text-slate-400 text-sm font-bold mb-2">Liters Sold</label>
                                    <input id="liters" type="number" step="0.01" value={litersAdded} onChange={e => setLitersAdded(e.target.value)} placeholder="e.g., 35.5" required={!isFirstVisit} className="w-full px-4 py-3 rounded-lg bg-slate-700 border border-slate-600 focus:outline-none focus:ring-2 focus:ring-indigo-500 text-slate-200" />
                                </div>
                                <div>
                                    <label htmlFor="gauge" className="block text-slate-400 text-sm font-bold mb-2">Gauge on Arrival (%)</label>
                                    <input id="gauge" type="number" step="1" min="0" max="100" value={gaugeReading} onChange={e => setGaugeReading(e.target.value)} placeholder="e.g., 25" required={!isFirstVisit} className="w-full px-4 py-3 rounded-lg bg-slate-700 border border-slate-600 focus:outline-none focus:ring-2 focus:ring-indigo-500 text-slate-200" />
                                </div>
                            </div>
                             <div className="pt-2">
                                <label className="flex items-center space-x-2 text-slate-400 cursor-pointer">
                                    <input 
                                        type="checkbox"
                                        checked={isFirstVisit}
                                        onChange={e => setIsFirstVisit(e.target.checked)}
                                        className="h-4 w-4 rounded bg-slate-600 border-slate-500 text-indigo-600 focus:ring-indigo-500"
                                    />
                                    <span className="text-sm select-none">First Visit / Ignore Last Log</span>
                                </label>
                            </div>
                            <div className="pt-2 flex items-center justify-end">
                                <button type="submit" disabled={isChecking} className="w-52 inline-flex items-center justify-center rounded-md border border-transparent bg-cyan-600 px-4 py-2 text-sm font-medium text-white hover:bg-cyan-700 disabled:bg-cyan-800/50 disabled:cursor-not-allowed">
                                    {isChecking ? <LoadingSpinner /> : (isFirstVisit ? 'Go to Sale' : 'Run Fraud Check')}
                                </button>
                            </div>
                        </form>
                    </div>
                );
            case 'result':
                if (!fraudResult) return null;
                return (
                     <div className="animate-fade-in">
                        <h3 className="text-lg font-semibold text-slate-100 mb-4">Step 2 Result: Fraud Check</h3>
                        <div className={`p-6 rounded-lg border flex flex-col items-center text-center ${fraudResult.status === 'fraud' ? 'bg-red-900/30 border-red-500/50' : 'bg-green-900/30 border-green-500/50'}`}>
                            <div className={`w-16 h-16 rounded-full flex items-center justify-center ${fraudResult.status === 'fraud' ? 'bg-red-500' : 'bg-green-500'}`}>
                                {fraudResult.status === 'fraud' && <div className="w-8 h-8 bg-red-200 rounded-full animate-ping absolute"></div>}
                                 <div className={`w-4 h-4 rounded-full ${fraudResult.status === 'fraud' ? 'bg-red-200' : 'bg-green-200'}`}></div>
                            </div>
                            <h4 className={`text-2xl font-bold mt-4 ${fraudResult.status === 'fraud' ? 'text-red-300' : 'text-green-300'}`}>{fraudResult.status === 'fraud' ? 'Fraud Alert' : 'Normal'}</h4>
                            <p className="mt-1 text-sm text-slate-400 max-w-md">{fraudResult.message}</p>
                        </div>
                        
                         <div className="mt-6 text-center">
                            <button onClick={resetAllState} className="text-sm text-slate-400 hover:text-white bg-slate-700 px-4 py-2 rounded-md">
                                Start Over
                            </button>
                         </div>
                    </div>
                );
            case 'calculate_price':
                return (
                    <div className="animate-fade-in text-slate-300">
                      <h3 className="text-3xl font-bold text-blue-400 mb-6">Fuel Sales</h3>
                      
                      {error && <p className="bg-red-500/20 text-red-300 p-3 rounded-md mb-4 text-sm">{error}</p>}
                
                      <div className="space-y-4">
                        <div>
                          <label htmlFor="liters-calc" className="block text-sm text-slate-300 mb-1">Enter fuel amount (in liters):</label>
                          <input id="liters-calc" type="number" step="0.01" value={litersAdded} onChange={e => setLitersAdded(e.target.value)} className="w-full px-3 py-2 rounded-md bg-slate-700 border border-slate-600 focus:outline-none focus:ring-2 focus:ring-indigo-500 text-slate-200" />
                        </div>
                
                        <div>
                          <label className="block text-sm text-slate-300 mb-1">Choose fuel type:</label>
                          <button
                                type="button"
                                onClick={() => setIsFuelTypeModalOpen(true)}
                                className="w-full px-3 py-2 rounded-md bg-slate-700 border border-slate-600 focus:outline-none focus:ring-2 focus:ring-indigo-500 text-slate-200 text-left flex justify-between items-center"
                            >
                                <span>{fuelType}</span>
                                <svg className="w-5 h-5 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7"></path></svg>
                            </button>
                        </div>
                
                        <div>
                          <label htmlFor="odometer-calc" className="block text-sm text-slate-300 mb-1">Enter car odometer reading:</label>
                          <input id="odometer-calc" type="number" step="0.1" value={odometer} onChange={e => setOdometer(e.target.value)} className="w-full px-3 py-2 rounded-md bg-slate-700 border border-slate-600 focus:outline-none focus:ring-2 focus:ring-indigo-500 text-slate-200" />
                        </div>
                
                        <div>
                          <label className="block text-sm text-slate-300 mb-2">Choose payment method:</label>
                          <div className="flex items-center space-x-6 text-slate-200">
                            <label className="flex items-center space-x-2 cursor-pointer">
                              <input type="radio" name="paymentMethod" value="cash" checked={paymentMethod === 'cash'} onChange={() => setPaymentMethod('cash')} className="form-radio h-4 w-4 text-green-500 bg-slate-600 border-slate-500 focus:ring-green-500" />
                              <span>Cash</span>
                            </label>
                            <label className="flex items-center space-x-2 cursor-pointer">
                              <input type="radio" name="paymentMethod" value="telebirr" checked={paymentMethod === 'telebirr'} onChange={() => setPaymentMethod('telebirr')} className="form-radio h-4 w-4 text-green-500 bg-slate-600 border-slate-500 focus:ring-green-500" />
                              <span>Telebirr</span>
                            </label>
                          </div>
                        </div>
                        
                        {totalPrice !== null && (
                            <div className="text-center text-lg pt-2">
                                Total Price: <span className="font-bold text-green-400">${totalPrice.toFixed(2)}</span>
                            </div>
                        )}

                        <div className="pt-4 space-y-3">
                           <button type="button" onClick={handleGetReceipt} disabled={isFinalizing || totalPrice === null || loadingPrices} className="w-full bg-green-600 hover:bg-green-700 text-white font-bold py-2 px-4 rounded-md disabled:bg-green-800/50 disabled:cursor-not-allowed">
                            {isFinalizing ? <LoadingSpinner /> : 'Get Receipt'}
                          </button>
                        </div>
                      </div>
                    </div>
                  );
            default:
                return null;
        }
    }
    
    return (
        <>
            <div className="space-y-8">
                <header>
                    <h1 className="text-3xl font-bold text-slate-100">Sales</h1>
                    <p className="text-slate-400 mt-1">Verify vehicle and log fuel sales to check for consumption anomalies.</p>
                </header>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                    <div className="md:col-span-1 bg-slate-800/50 p-6 rounded-2xl border border-slate-700/50 shadow-lg h-fit">
                        {!vehicle ? (
                            <div>
                                <h3 className="text-lg font-semibold text-slate-100 mb-1">Step 1: Identify Vehicle</h3>
                                <p className="text-sm text-slate-400 mb-4">Enter vehicle's FRID to begin.</p>
                                <form onSubmit={handleCheckVehicle}>
                                    <label htmlFor="frid-check" className="block text-slate-400 text-sm font-bold mb-2">FRID Number</label>
                                    <input id="frid-check" type="text" value={frid} onChange={(e) => setFrid(e.target.value)} className="w-full px-4 py-3 rounded-lg bg-slate-700 border border-slate-600 focus:outline-none focus:ring-2 focus:ring-indigo-500 text-slate-200" placeholder="Scan or type FRID..." required />
                                    <button type="submit" disabled={loadingVehicle} className="mt-4 w-full bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-3 px-4 rounded-lg focus:outline-none focus:shadow-outline transition duration-300 disabled:bg-indigo-400 flex items-center justify-center">
                                        {loadingVehicle ? <LoadingSpinner /> : 'Check Vehicle'}
                                    </button>
                                </form>
                                {error && !vehicle && <p className="text-red-400 text-sm mt-2">{error}</p>}
                            </div>
                        ) : (
                            <div className="animate-fade-in">
                                <h3 className="text-lg font-semibold text-slate-100 mb-1">Vehicle Profile</h3>
                                <p className="text-sm text-slate-400 mb-4">Vehicle identified. Proceed to the next step.</p>
                                
                                <div className="bg-slate-900/50 p-4 rounded-lg border border-slate-700/50">
                                    <div className="flex items-center space-x-4">
                                        <div className="w-16 h-16 bg-indigo-500/20 rounded-lg flex items-center justify-center">
                                            <svg className="w-8 h-8 text-indigo-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-5h-5l-4 5h5zM7 16l-4-5h5l4 5H7z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 16V3m-4 5h8M3 16h18" /></svg>
                                        </div>
                                        <div>
                                            <h4 className="font-bold text-slate-100 text-xl">{vehicle.ownerName}</h4>
                                            <p className="text-sm text-slate-400">{vehicle.vehicleModel} &middot; {vehicle.plateNumber}</p>
                                        </div>
                                    </div>
                                    
                                    <div className="grid grid-cols-1 gap-4 mt-6">
                                        <StatItem icon={<CalendarIcon/>} label="Last Visit" value={lastLog ? new Date(lastLog.timestamp.seconds * 1000).toLocaleString() : 'First Visit'} />
                                        <StatItem icon={<FuelPumpIcon/>} label="Last Refuel" value={lastLog ? `${lastLog.litersAdded.toFixed(2)} Liters` : 'N/A'} />
                                        <StatItem icon={<SpeedometerIcon/>} label="Last Odometer" value={lastLog ? `${lastLog.odometer.toLocaleString()} km` : 'N/A'} />
                                        <StatItem icon={<RoadIcon/>} label="Registered Efficiency" value={`${vehicle.fuelEfficiency} km/L`} />
                                    </div>
                                </div>
                                <button onClick={resetAllState} className="mt-4 w-full text-sm font-medium text-slate-400 hover:text-white px-4 py-2 rounded-md bg-slate-700/50 hover:bg-slate-700">
                                    Check Another Vehicle
                                </button>
                            </div>
                        )}
                    </div>
                    
                    <div className="md:col-span-2 bg-slate-800/50 p-6 rounded-2xl border border-slate-700/50 shadow-lg">
                        {renderRightPanelContent()}
                    </div>
                </div>
            </div>
            {completedSaleData && (
                <ReceiptModal
                    isOpen={isReceiptModalOpen}
                    onClose={resetAllState}
                    saleData={completedSaleData}
                    vehicleInfo={vehicle}
                    attendantName={profile.name}
                    onSendReceipt={handleSendReceipt}
                />
            )}
            <FuelTypeModal
                isOpen={isFuelTypeModalOpen}
                onClose={() => setIsFuelTypeModalOpen(false)}
                selectedValue={fuelType}
                onSelect={(value) => {
                    setFuelType(value);
                    setIsFuelTypeModalOpen(false);
                }}
            />
        </>
    );
};

const StatItem: React.FC<{icon: React.ReactNode, label: string, value: string}> = ({icon, label, value}) => (
    <div className="flex items-start space-x-3">
        <div className="bg-slate-800 p-2 rounded-md mt-1">{icon}</div>
        <div>
            <p className="text-sm text-slate-400">{label}</p>
            <p className="font-semibold text-slate-200">{value}</p>
        </div>
    </div>
);

const fuelTypesForSelection = [FuelType.GASOLINE, FuelType.DIESEL, FuelType.ELECTRIC];

const FuelTypeModal: React.FC<{
    isOpen: boolean;
    onClose: () => void;
    selectedValue: FuelType;
    onSelect: (value: FuelType) => void;
}> = ({ isOpen, onClose, selectedValue, onSelect }) => {
    return (
        <Transition appear show={isOpen} as={Fragment}>
            <Dialog as="div" className="relative z-30" onClose={onClose}>
                <Transition.Child
                    as={Fragment}
                    enter="ease-out duration-300"
                    enterFrom="opacity-0"
                    enterTo="opacity-100"
                    leave="ease-in duration-200"
                    leaveFrom="opacity-100"
                    leaveTo="opacity-0"
                >
                    <div className="fixed inset-0 bg-black/70" />
                </Transition.Child>

                <div className="fixed inset-0 overflow-y-auto">
                    <div className="flex min-h-full items-center justify-center p-4 text-center">
                        <Transition.Child
                            as={Fragment}
                            enter="ease-out duration-300"
                            enterFrom="opacity-0 scale-95"
                            enterTo="opacity-100 scale-100"
                            leave="ease-in duration-200"
                            leaveFrom="opacity-100 scale-100"
                            leaveTo="opacity-0 scale-95"
                        >
                            <Dialog.Panel className="w-full max-w-sm transform overflow-hidden rounded-lg bg-slate-800 text-left align-middle shadow-xl transition-all border border-slate-700">
                                <RadioGroup value={selectedValue} onChange={onSelect}>
                                    <div className="p-4 border-b border-slate-700">
                                        <Dialog.Title as="h3" className="text-lg font-semibold text-white">Select fuel type</Dialog.Title>
                                    </div>
                                    <div className="p-2 space-y-1">
                                        {fuelTypesForSelection.map((type) => (
                                            <RadioGroup.Option
                                                key={type}
                                                value={type}
                                                className={({ active }) =>
                                                    `relative flex cursor-pointer rounded-lg px-4 py-3 focus:outline-none ${
                                                        active ? 'bg-slate-700/50' : ''
                                                    }`
                                                }
                                            >
                                                {({ checked }) => (
                                                    <div className="flex w-full items-center justify-between">
                                                        <p className={`font-medium text-lg ${checked ? 'text-white' : 'text-slate-300'}`}>
                                                            {type}
                                                        </p>
                                                        {checked ? (
                                                            <div className="w-6 h-6 rounded-full border-2 border-cyan-400 flex items-center justify-center">
                                                                <div className="w-3 h-3 rounded-full bg-cyan-400" />
                                                            </div>
                                                        ) : (
                                                            <div className="w-6 h-6 rounded-full border-2 border-slate-500" />
                                                        )}
                                                    </div>
                                                )}
                                            </RadioGroup.Option>
                                        ))}
                                    </div>
                                </RadioGroup>
                            </Dialog.Panel>
                        </Transition.Child>
                    </div>
                </div>
            </Dialog>
        </Transition>
    );
};

export default FuelSalesPage;