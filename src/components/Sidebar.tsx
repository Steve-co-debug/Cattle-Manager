import { LayoutDashboard, Users, User, ArrowLeftRight, Settings, Sliders, Shield, Wifi, WifiOff, X, LogOut } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { Collaborator } from '../types';

interface SidebarProps {
  currentTab: string;
  setCurrentTab: (tab: string) => void;
  farmName: string;
  currentUser: Collaborator;
  isOnline: boolean;
  toggleOnlineStatus: () => void;
  syncQueueCount: number;
  isOpen: boolean;
  onClose: () => void;
  onLogout: () => void;
}

export default function Sidebar({
  currentTab,
  setCurrentTab,
  farmName,
  currentUser,
  isOnline,
  toggleOnlineStatus,
  syncQueueCount,
  isOpen,
  onClose,
  onLogout
}: SidebarProps) {
  const menuItems = [
    { id: 'dashboard', name: 'Dashboard', icon: LayoutDashboard },
    { id: 'herd', name: 'Herd Directory', icon: Sliders },
    { id: 'expenses', name: 'Farm Expenses', icon: ArrowLeftRight },
    { id: 'settings', name: 'Settings & Staff', icon: Settings },
  ];

  return (
    <>
      {/* Mobile overlay backdrop */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/60 backdrop-blur-xs z-40 lg:hidden"
            id="sidebar-overlay-backdrop"
          />
        )}
      </AnimatePresence>

      <aside className={`fixed inset-y-0 left-0 z-50 w-68 bg-[#0f172a] border-r border-slate-800 text-slate-100 flex flex-col h-screen h-[-webkit-fill-available] shrink-0 transition-transform duration-300 lg:translate-x-0 lg:static lg:flex ${
        isOpen ? 'translate-x-0' : '-translate-x-full'
      }`} id="sidebar-container">
        {/* Brand Header */}
        <div className="p-6 border-b border-slate-800 flex items-center justify-between" id="sidebar-header">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center text-emerald-400 font-bold text-xl select-none">
              🐄
            </div>
            <div>
              <h1 className="font-semibold text-base leading-none tracking-tight text-white mb-1">Cattle Manager</h1>
              <p className="text-xs text-slate-400 font-medium truncate w-[110px]" title={farmName}>{farmName}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="lg:hidden p-1 px-2.5 hover:bg-slate-800 rounded-lg text-slate-400 hover:text-white transition-all cursor-pointer"
            id="close-sidebar-btn"
            title="Close menu menu"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

      {/* Connection & Operations Banner */}
      <div className="px-6 py-3 bg-slate-900/60 border-b border-slate-800/80" id="network-sync-banner">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            {isOnline ? (
              <Wifi className="w-4 h-4 text-emerald-400" />
            ) : (
              <WifiOff className="w-4 h-4 text-rose-400" />
            )}
            <span className="text-xs font-semibold tracking-wide">
              {isOnline ? 'Online Sync Active' : 'Offline Mode'}
            </span>
          </div>
          <button
            onClick={toggleOnlineStatus}
            id="toggle-offline-sim-btn"
            className={`px-2 py-0.5 text-[10px] uppercase font-bold tracking-wider rounded-md border transition-all ${
              isOnline 
                ? 'bg-slate-800 text-slate-300 border-slate-700 hover:bg-slate-700' 
                : 'bg-emerald-600/30 text-emerald-400 border-emerald-500/30 hover:bg-emerald-600/50'
            }`}
            title="Simulate losing connectivity out on the remote pasture fields"
          >
            {isOnline ? 'Go Offline' : 'Go Online'}
          </button>
        </div>
        {syncQueueCount > 0 && (
          <div className="mt-1.5 flex items-center justify-between text-[11px] text-amber-400 leading-none" id="sync-queue-indicator">
            <span className="animate-pulse">● Pending Sync Queue:</span>
            <span className="font-bold bg-amber-400/10 px-1.5 py-0.5 rounded border border-amber-400/20">
              {syncQueueCount} change{syncQueueCount !== 1 ? 's' : ''}
            </span>
          </div>
        )}
      </div>

      {/* Menu Options */}
      <nav className="flex-1 px-4 py-6 space-y-1.5 overflow-y-auto" id="sidebar-navigation">
        <p className="px-3 mb-2 text-[10px] font-bold tracking-widest text-slate-500 uppercase">Management</p>
        
        {menuItems.map((item) => {
          const Icon = item.icon;
          const isActive = currentTab === item.id;
          return (
            <button
              key={item.id}
              id={`nav-link-${item.id}`}
              onClick={() => {
                setCurrentTab(item.id);
                onClose();
              }}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all relative group ${
                isActive
                  ? 'text-white bg-slate-800/50 border border-slate-700/80 shadow-inner'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/20 border border-transparent'
              }`}
            >
              {isActive && (
                <motion.div
                  layoutId="activeIndicator"
                  className="absolute left-1 w-1 h-5 bg-emerald-400 rounded-full"
                  transition={{ type: "spring", stiffness: 300, damping: 30 }}
                />
              )}
              <Icon className={`w-4 h-4 transition-colors ${isActive ? 'text-emerald-400' : 'text-slate-400 group-hover:text-slate-300'}`} />
              <span>{item.name}</span>
            </button>
          );
        })}
      </nav>

      {/* Staff User Footer */}
      <div className="p-4 border-t border-slate-800 bg-slate-950/60" id="sidebar-staff-profile">
        <div className="flex items-center justify-between p-1 rounded-lg">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-full bg-slate-800 border border-slate-700 flex items-center justify-center text-slate-300 font-semibold text-sm shrink-0">
              {currentUser.name.charAt(0)}
            </div>
            <div className="min-w-0 flex-1">
              <h4 className="text-xs font-semibold text-slate-200 truncate pr-1" title={currentUser.name}>
                {currentUser.name}
              </h4>
              <p className="text-[10px] text-slate-405 truncate flex items-center gap-1">
                <Shield className="w-3 h-3 text-emerald-400 shrink-0" />
                <span className="capitalize">{currentUser.role} Control</span>
              </p>
            </div>
          </div>
          <button
            onClick={onLogout}
            id="sidebar-logout-btn"
            className="p-1.5 text-slate-400 hover:text-rose-455 hover:bg-rose-500/10 rounded-lg transition-all cursor-pointer border border-transparent hover:border-rose-500/20 shrink-0"
            title="Log out of current pasture"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </aside>
  </>
  );
}
