import React, { useState } from 'react';
import { User } from 'firebase/auth';
import { signOut } from 'firebase/auth';
import { UserProfile, UserRole } from '../../types';
import { auth } from '../../services/firebase';

import Dashboard from '../dashboard/Dashboard';
import MessagesPage from '../messages/MessagesPage';
import StatisticsPage from '../statistics/StatisticsPage';
import SettingsPage from '../settings/SettingsPage';
import AttendantDashboard from '../dashboard/AttendantDashboard';
import FuelSalesPage from '../fraud/FuelSalesPage';

type View = 'dashboard' | 'messages' | 'statistics' | 'settings' | 'fuelsales';

interface AppLayoutProps {
  user: User;
  profile: UserProfile;
}

const AppLayout: React.FC<AppLayoutProps> = ({ user, profile }) => {
  const [activeView, setActiveView] = useState<View>('dashboard');

  const handleLogout = async () => {
    await signOut(auth);
  };

  const renderView = () => {
    switch (activeView) {
      case 'dashboard':
        return profile.role === UserRole.ADMIN ? <Dashboard user={user} profile={profile} /> : <AttendantDashboard user={user} profile={profile} />;
      case 'messages':
        return <MessagesPage />;
      case 'statistics':
        return <StatisticsPage />;
       case 'fuelsales':
        return <FuelSalesPage profile={profile} />;
      case 'settings':
        return <SettingsPage />;
      default:
        return <Dashboard user={user} profile={profile} />;
    }
  };
  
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
    <div className="flex h-screen bg-gray-900 text-gray-100">
      {/* Sidebar */}
      <aside className="w-64 flex flex-col bg-gray-800 p-4 border-r border-gray-700">
        <div className="flex items-center space-x-3 mb-10">
            <div className="w-10 h-10 bg-indigo-600 rounded-lg flex items-center justify-center font-bold text-2xl">S</div>
            <h1 className="text-xl font-bold text-white">FuelControl</h1>
        </div>
        
        <nav className="flex-1 space-y-2">
          <NavItem icon={<HomeIcon />} label="Dashboard" isActive={activeView === 'dashboard'} onClick={() => setActiveView('dashboard')} />
          <NavItem icon={<ShieldCheckIcon />} label="Sales" isActive={activeView === 'fuelsales'} onClick={() => setActiveView('fuelsales')} />
          <NavItem icon={<ChatBubbleLeftRightIcon />} label="Messages" isActive={activeView === 'messages'} onClick={() => setActiveView('messages')} />
          <NavItem icon={<ChartBarIcon />} label="Statistics" isActive={activeView === 'statistics'} onClick={() => setActiveView('statistics')} />
        </nav>

        <div className="mt-auto">
          <NavItem icon={<Cog6ToothIcon />} label="Settings" isActive={activeView === 'settings'} onClick={() => setActiveView('settings')} />
          <div className="border-t border-gray-700 my-4"></div>
          <div className="flex items-center space-x-3">
            <UserAvatar name={profile.name} />
            <div>
              <p className="font-semibold text-sm text-white">{profile.name}</p>
              <p className="text-xs text-gray-400 capitalize">{profile.role}</p>
            </div>
          </div>
           <button 
                onClick={handleLogout} 
                className="w-full mt-4 flex items-center justify-center space-x-2 text-sm text-gray-400 hover:text-white bg-gray-700/50 hover:bg-gray-700 p-2 rounded-lg transition-colors"
            >
                <ArrowLeftOnRectangleIcon />
                <span>Logout</span>
            </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 p-8 overflow-y-auto">
        {renderView()}
      </main>
    </div>
  );
};

interface NavItemProps {
  icon: React.ReactNode;
  label: string;
  isActive: boolean;
  onClick: () => void;
}

const NavItem: React.FC<NavItemProps> = ({ icon, label, isActive, onClick }) => (
  <button
    onClick={onClick}
    className={`w-full flex items-center space-x-3 px-4 py-3 rounded-lg text-left transition-colors ${
      isActive
        ? 'bg-indigo-600 text-white shadow-lg'
        : 'text-gray-400 hover:bg-gray-700 hover:text-white'
    }`}
  >
    {icon}
    <span className="font-medium">{label}</span>
  </button>
);

// Icons
const HomeIcon = () => <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" /></svg>;
const ChatBubbleLeftRightIcon = () => <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" /></svg>;
const ChartBarIcon = () => <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" /></svg>;
const Cog6ToothIcon = () => <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /></svg>;
const ArrowLeftOnRectangleIcon = () => <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15.75 9V5.25A2.25 2.25 0 0013.5 3h-6a2.25 2.25 0 00-2.25 2.25v13.5A2.25 2.25 0 007.5 21h6a2.25 2.25 0 002.25-2.25V15m-3 0l-3-3m0 0l3-3m-3 3h12" /></svg>;
const ShieldCheckIcon = () => <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12.75L11.25 15 15 9.75m-3-7.036A11.959 11.959 0 013.598 6 11.99 11.99 0 003 9.749c0 5.592 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.57-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.286zm0 13.036h.008v.008h-.008v-.008z" /></svg>;


export default AppLayout;