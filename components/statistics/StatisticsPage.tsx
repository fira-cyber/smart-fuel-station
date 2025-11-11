import React, { useState, useEffect } from 'react';
import { collection, onSnapshot, query, orderBy } from 'firebase/firestore';
import { db } from '../../services/firebase';
import { FuelType, FuelPrice, FuelTank, ProfitDataPoint } from '../../types';
import LoadingSpinner from '../common/LoadingSpinner';

const StatisticsPage: React.FC = () => {
  const [fuelPrices, setFuelPrices] = useState<FuelPrice[]>([]);
  const [fuelTanks, setFuelTanks] = useState<FuelTank[]>([]);
  const [profitData, setProfitData] = useState<ProfitDataPoint[]>([]);
  
  const [loadingPrices, setLoadingPrices] = useState(true);
  const [loadingTanks, setLoadingTanks] = useState(true);
  const [loadingProfit, setLoadingProfit] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const handleSnapshotError = (err: Error) => {
        console.error(err);
        setError("Failed to fetch station data. Please check your connection and permissions.");
        setLoadingPrices(false);
        setLoadingTanks(false);
        setLoadingProfit(false);
    };

    const pricesUnsub = onSnapshot(query(collection(db, 'fuelPrices')), (snapshot) => {
        setFuelPrices(snapshot.docs.map(doc => doc.data() as FuelPrice));
        setLoadingPrices(false);
    }, handleSnapshotError);

    const tanksUnsub = onSnapshot(query(collection(db, 'fuelTanks')), (snapshot) => {
        setFuelTanks(snapshot.docs.map(doc => doc.data() as FuelTank));
        setLoadingTanks(false);
    }, handleSnapshotError);

    const profitUnsub = onSnapshot(query(collection(db, 'profitData'), orderBy('dayIndex')), (snapshot) => {
        setProfitData(snapshot.docs.map(doc => doc.data() as ProfitDataPoint));
        setLoadingProfit(false);
    }, handleSnapshotError);

    return () => {
      pricesUnsub();
      tanksUnsub();
      profitUnsub();
    };
  }, []);

  return (
    <div className="space-y-8">
      <header>
        <h1 className="text-3xl font-bold text-slate-100">Station Statistics</h1>
        <p className="text-slate-400 mt-1">Live overview of fuel prices, tank levels, and financial performance.</p>
      </header>

      {error && <div className="bg-red-500/20 text-red-300 p-4 rounded-lg">{error}</div>}

      {/* Fuel Prices Section */}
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
      
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Fuel Tank Levels Section */}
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

        {/* Profit Margin Section */}
        <div className="bg-slate-800/50 p-6 rounded-2xl border border-slate-700/50 shadow-lg">
          <h3 className="text-lg font-semibold text-slate-100 mb-4">Profit Margin Trend (%)</h3>
          {loadingProfit ? (
            <div className="h-64 flex justify-center items-center"><LoadingSpinner /></div>
          ) : profitData.length > 0 ? (
            <ProfitChart data={profitData} />
          ) : (
            <p className="text-slate-400">No profit data available.</p>
          )}
        </div>
      </div>
    </div>
  );
};

// --- Sub-components ---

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

const ProfitChart: React.FC<{ data: ProfitDataPoint[] }> = ({ data }) => {
  const maxProfit = Math.max(...data.map(d => d.profit), 0) * 1.2; // Add 20% buffer

  return (
    <div className="h-64 flex items-end space-x-4">
      {data.map((item, index) => {
          const nextItem = data[index + 1];
          const pointY = 100 - (item.profit / maxProfit) * 100;
          const nextPointY = nextItem ? 100 - (nextItem.profit / maxProfit) * 100 : pointY;

          return (
            <div key={item.day} className="flex-1 flex flex-col items-center relative h-full">
                {/* Point and Line */}
                <div className="w-full h-full flex flex-col justify-end items-center">
                    <div 
                        className="w-3 h-3 bg-indigo-400 rounded-full border-2 border-slate-800 z-10" 
                        style={{ marginBottom: `${(item.profit / maxProfit) * 100 * 0.95}%` }} // 95% of height
                    ></div>
                </div>
                 {/* Line to next point */}
                {nextItem && (
                     <svg className="absolute top-0 left-0 w-full h-full" style={{overflow: 'visible'}}>
                        <line 
                            x1="50%" 
                            y1={`${pointY}%`} 
                            x2="150%" 
                            y2={`${nextPointY}%`}
                            stroke="#4f46e5" 
                            strokeWidth="2"
                        />
                    </svg>
                )}
                <p className="text-xs text-slate-400 mt-2 absolute -bottom-6">{item.day}</p>
            </div>
          )
      })}
    </div>
  );
};


// Icons
const ArrowUpIcon = () => <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M5 15l7-7 7 7"></path></svg>;
const ArrowDownIcon = () => <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M19 9l-7 7-7-7"></path></svg>;


export default StatisticsPage;