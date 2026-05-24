import React, { useState } from 'react';
import { Sparkles, ArrowUpRight, ArrowDownRight, Users, Plus, Sliders, Shield, RefreshCw, Calendar, TrendingUp } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { Cattle, Transaction, Collaborator } from '../types';
import { LocalDbService } from '../lib/localDb';

interface DashboardViewProps {
  cattle: Cattle[];
  transactions: Transaction[];
  collaborators: Collaborator[];
  currency: string;
  isOnline: boolean;
  onSync: () => void;
  lastSynced: string;
  setCurrentTab: (tab: string) => void;
  setIsAddCattleOpen: (open: boolean) => void;
  setIsAddTransactionOpen: (open: boolean) => void;
}

export default function DashboardView({
  cattle,
  transactions,
  collaborators,
  currency,
  isOnline,
  onSync,
  lastSynced,
  setCurrentTab,
  setIsAddCattleOpen,
  setIsAddTransactionOpen
}: DashboardViewProps) {
  const [isSpeedDialOpen, setIsSpeedDialOpen] = useState(false);
  
  // Calculations
  const totalCattle = cattle.length;
  
  const cowCount = cattle.filter(c => c.type === 'Cow').length;
  const bullCount = cattle.filter(c => c.type === 'Bull').length;
  const heiferCount = cattle.filter(c => c.type === 'Heifer').length;
  const calfCount = cattle.filter(c => c.type === 'Calf').length;
  const steerCount = cattle.filter(c => c.type === 'Steer').length;

  const healthyCount = cattle.filter(c => c.healthStatus === 'Healthy').length;
  const sickCount = cattle.filter(c => c.healthStatus === 'Sick').length;
  const treatmentCount = cattle.filter(c => c.healthStatus === 'In Treatment').length;
  const pregnantCount = cattle.filter(c => c.healthStatus === 'Pregnancy Check').length;

  // Financial calculations
  const totalSales = transactions.filter(t => t.type === 'sale').reduce((sum, t) => sum + t.amount, 0);
  const totalPurchases = transactions.filter(t => t.type === 'purchase').reduce((sum, t) => sum + t.amount, 0);
  const totalSalaries = transactions.filter(t => t.type === 'salary').reduce((sum, t) => sum + t.amount, 0);
  
  const totalSpend = totalPurchases + totalSalaries;
  const netEarnings = totalSales - totalSpend;
  const holdsProfit = netEarnings >= 0;

  // Helper to format timestamps to readable strings
  const formatTime = (isoString: string) => {
    try {
      const d = new Date(isoString);
      return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    } catch {
      return '--:--';
    }
  };

  const getPercentage = (count: number) => {
    if (!totalCattle) return 0;
    return Math.round((count / totalCattle) * 100);
  };

  // Recent logs
  const getRecentActivities = () => {
    const logs: { id: string; text: string; date: string; type: 'success' | 'warning' | 'info' }[] = [];
    
    // Sort cattle by updated status
    const sortedCattle = [...cattle].sort((a, b) => new Date(b.lastUpdated).getTime() - new Date(a.lastUpdated).getTime());
    sortedCattle.slice(0, 3).forEach((c) => {
      logs.push({
        id: `c-${c.id}`,
        text: `Cattle [${c.tagNo}] '${c.name}' record updated (${c.healthStatus})`,
        date: new Date(c.lastUpdated).toLocaleDateString(),
        type: c.healthStatus === 'Sick' || c.healthStatus === 'In Treatment' ? 'warning' : 'success'
      });
    });

    // Sort transactions by date
    const sortedTxs = [...transactions].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    sortedTxs.slice(0, 3).forEach((t) => {
      const formattedType = t.type.toUpperCase();
      logs.push({
        id: `t-${t.id}`,
        text: `Transaction: ${formattedType} of ${currency}${t.amount} (${t.description})`,
        date: t.date,
        type: t.type === 'sale' ? 'success' : 'info'
      });
    });

    return logs.sort((a, b) => b.id.localeCompare(a.id)).slice(0, 5);
  };

  const recentLogs = getRecentActivities();

  // Mini Chart bar sizes (custom calibrated height helper)
  const maxFin = Math.max(totalSales, totalPurchases + totalSalaries, 1);
  const salesBarHeight = (totalSales / maxFin) * 140;
  const purchaseBarHeight = (totalPurchases / maxFin) * 140;
  const salariesBarHeight = (totalSalaries / maxFin) * 140;

  return (
    <div className="space-y-6" id="dashboard-view-root">
      {/* Top Welcome Title Grid */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4" id="dashboard-header-block">
        <div>
          <h2 className="text-2xl font-bold font-sans text-white tracking-tight flex items-center gap-2">
            Livestock Analytics Dashboard
          </h2>
          <p className="text-slate-400 text-sm mt-1">
            Real-time cattle directory audit and holistic profit diagnostics.
          </p>
        </div>

        {/* Sync Controls Panel */}
        <div className="flex items-center gap-3 self-start md:self-auto bg-slate-900 border border-slate-800 p-2.5 rounded-2xl" id="sync-console">
          <div className="text-right flex flex-col justify-center">
            <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider leading-none">Last Synced</span>
            <span className="text-xs font-mono font-medium text-slate-300 mt-1">{formatTime(lastSynced)}</span>
          </div>
          <button
            onClick={onSync}
            id="force-sync-dashboard-btn"
            className="p-2 bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white rounded-xl border border-slate-700/80 transition-all flex items-center justify-center cursor-pointer group"
            title="Sync all transactions and animals logs instantly"
          >
            <RefreshCw className="w-4 h-4 text-emerald-400 group-hover:rotate-180 transition-transform duration-500 ease-out" />
          </button>
        </div>
      </div>

      {/* Main Metric Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5" id="dashboard-metric-grid">
        {/* Total Heard Count Card */}
        <div className="bg-slate-900 border border-slate-800 p-5 rounded-2xl relative overflow-hidden" id="card-total-herd">
          <div className="absolute right-0 bottom-0 text-slate-800/15 pointer-events-none translate-y-2 select-none font-bold text-8xl">
            COW
          </div>
          <div className="flex justify-between items-start mb-3">
            <span className="text-xs text-slate-400 font-bold uppercase tracking-wider">Herd Registry</span>
            <span className="px-2 py-0.5 rounded-full text-[10px] bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 font-bold">
              Active
            </span>
          </div>
          <div className="flex items-baseline gap-2 mt-4">
            <span className="text-4xl font-extrabold text-white font-sans tracking-tight">{totalCattle}</span>
            <span className="text-xs text-slate-500 font-medium">Animals registered</span>
          </div>
          <div className="mt-4 pt-4 border-t border-slate-800/80 flex items-center justify-between text-xs text-slate-400">
            <span className="flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-blue-400 inline-block"></span> {cowCount} Cows
            </span>
            <span className="flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-emerald-400 inline-block"></span> {bullCount} Bulls
            </span>
            <span className="flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-purple-400 inline-block"></span> {calfCount} Calves
            </span>
          </div>
        </div>

        {/* Financial Flow Summary Card */}
        <div className="bg-slate-900 border border-slate-800 p-5 rounded-2xl relative overflow-hidden" id="card-net-earnings">
          <div className="flex justify-between items-start mb-3">
            <span className="text-xs text-slate-400 font-bold uppercase tracking-wider">Net Balance</span>
            <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
              holdsProfit 
                ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' 
                : 'bg-rose-500/10 text-rose-400 border-rose-500/20'
            }`}>
              {holdsProfit ? 'Profit' : 'Deficit'}
            </span>
          </div>
          <div className="flex items-baseline gap-1 mt-4">
            <span className="text-xs text-slate-500 font-bold mr-1">{currency}</span>
            <span className="text-4xl font-extrabold text-white font-sans tracking-tight">
              {Math.abs(netEarnings).toLocaleString()}
            </span>
          </div>
          <div className="mt-4 pt-4 border-t border-slate-800/80 flex items-center justify-between text-xs text-slate-400">
            <span className="flex items-center gap-1 text-emerald-400">
              <ArrowUpRight className="w-3.5 h-3.5" /> Sales: {currency}{totalSales}
            </span>
            <span className="flex items-center gap-1 text-rose-400">
              <ArrowDownRight className="w-3.5 h-3.5" /> Spent: {currency}{totalSpend}
            </span>
          </div>
        </div>

        {/* Breeding Health Index Card */}
        <div className="bg-slate-900 border border-slate-800 p-5 rounded-2xl" id="card-breed-health">
          <div className="flex justify-between items-start mb-3">
            <span className="text-xs text-slate-400 font-bold uppercase tracking-wider">Breeding & Maternity</span>
            <span className="text-xs text-indigo-400 font-bold flex items-center gap-1">
              🐣 Gestating
            </span>
          </div>
          <div className="flex items-baseline gap-2 mt-4">
            <span className="text-4xl font-extrabold text-white font-sans tracking-tight">{pregnantCount}</span>
            <span className="text-xs text-slate-500 font-medium">Checking pregnant</span>
          </div>
          <div className="mt-4 pt-4 border-t border-slate-800/80 flex items-center justify-between text-[11px] text-slate-400">
            <span>Health Status Ratio:</span>
            <span className="font-semibold text-emerald-400">{getPercentage(healthyCount)}% Stable</span>
          </div>
        </div>

        {/* Farm Attendance / Collaborators Card */}
        <div className="bg-slate-900 border border-slate-800 p-5 rounded-2xl" id="card-collaborators-bento">
          <div className="flex justify-between items-start mb-3">
            <span className="text-xs text-slate-400 font-bold uppercase tracking-wider">Authorized Staff</span>
            <Users className="w-4 h-4 text-slate-500" />
          </div>
          <div className="flex items-baseline gap-2 mt-4">
            <span className="text-4xl font-extrabold text-white font-sans tracking-tight">{collaborators.length}</span>
            <span className="text-xs text-slate-500 font-medium">Active members</span>
          </div>
          <div className="mt-4 pt-4 border-t border-slate-800/80 flex items-center justify-between text-[11px]">
            <span className="text-slate-500">Admins / Staff split:</span>
            <span className="text-slate-300 font-semibold font-mono">
              {collaborators.filter(c => c.role === 'admin').length}A / {collaborators.filter(c => c.role === 'collaborator').length}C
            </span>
          </div>
        </div>
      </div>

      {/* Two-Column Mid-section */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6" id="dashboard-body-columns">
        {/* Dynamic Financial Visualization Column */}
        <div className="bg-slate-900 border border-slate-800 p-6 rounded-2xl lg:col-span-7 flex flex-col justify-between" id="financial-chart-panel">
          <div>
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-base font-semibold text-white tracking-tight flex items-center gap-2">
                  <TrendingUp className="w-4 h-4 text-emerald-400" /> Financial Statement Summary
                </h3>
                <p className="text-slate-400 text-xs mt-0.5">Discussions by Transactions type ledger categories.</p>
              </div>
              <button
                onClick={() => setCurrentTab('expenses')}
                id="view-expenses-ledger-tab-btn"
                className="text-xs font-semibold text-emerald-400 hover:underline flex items-center gap-1 cursor-pointer"
              >
                Go to ledger &rarr;
              </button>
            </div>

            {/* Custom SVG Interactive Bar Chart */}
            <div className="h-44 mt-6 flex items-end justify-around border-b border-slate-800 pb-1 relative" id="graphic-wrapper">
              {/* Background horizontal guiding lines */}
              <div className="absolute left-0 right-0 top-0 border-t border-slate-800/40 w-full"></div>
              <div className="absolute left-0 right-0 top-1/2 border-t border-slate-800/40 w-full -translate-y-1/2"></div>
              
              {/* Sales Bar */}
              <div className="flex flex-col items-center group w-1/4" id="sales-graphic-bar">
                <span className="text-xs font-mono font-bold text-emerald-400 opacity-0 group-hover:opacity-100 transition-opacity mb-2">
                  {currency}{totalSales}
                </span>
                <div 
                  className="w-12 bg-emerald-500/80 group-hover:bg-emerald-400 hover:shadow-lg hover:shadow-emerald-500/20 rounded-t-lg transition-all duration-500"
                  style={{ height: `${Math.max(salesBarHeight, 6)}px` }}
                ></div>
                <span className="text-[11px] font-bold text-slate-300 mt-2">Sales (+)</span>
              </div>

              {/* Purchase Bar */}
              <div className="flex flex-col items-center group w-1/4" id="purchase-graphic-bar">
                <span className="text-xs font-mono font-bold text-amber-400 opacity-0 group-hover:opacity-100 transition-opacity mb-2">
                  {currency}{totalPurchases}
                </span>
                <div 
                  className="w-12 bg-amber-500/80 group-hover:bg-amber-400 hover:shadow-lg hover:shadow-amber-500/20 rounded-t-lg transition-all duration-500"
                  style={{ height: `${Math.max(purchaseBarHeight, 6)}px` }}
                ></div>
                <span className="text-[11px] font-bold text-slate-300 mt-2">Purchases (-)</span>
              </div>

              {/* Salaries Bar */}
              <div className="flex flex-col items-center group w-1/4" id="salaries-graphic-bar">
                <span className="text-xs font-mono font-bold text-rose-400 opacity-0 group-hover:opacity-100 transition-opacity mb-2">
                  {currency}{totalSalaries}
                </span>
                <div 
                  className="w-12 bg-rose-500/80 group-hover:bg-rose-400 hover:shadow-lg hover:shadow-rose-500/20 rounded-t-lg transition-all duration-500"
                  style={{ height: `${Math.max(salariesBarHeight, 6)}px` }}
                ></div>
                <span className="text-[11px] font-bold text-slate-300 mt-2">Salaries (-)</span>
              </div>
            </div>
          </div>

          <div className="mt-6 flex flex-wrap gap-4 items-center justify-between text-xs text-slate-400 bg-slate-950/40 p-4 rounded-xl border border-slate-800/80" id="statement-card-summaries">
            <p>Total Revenue registered is <strong className="text-white font-mono">{currency}{totalSales.toLocaleString()}</strong></p>
            <p>Total operational costs are <strong className="text-white font-mono">{currency}{totalSpend.toLocaleString()}</strong></p>
          </div>
        </div>

        {/* Live System Diagnostics / Logs Column */}
        <div className="bg-slate-900 border border-slate-800 p-6 rounded-2xl lg:col-span-5 flex flex-col justify-between" id="diagnostics-logs-panel">
          <div>
            <h3 className="text-base font-semibold text-white tracking-tight flex items-center gap-2 mb-2">
              <Sparkles className="w-4 h-4 text-emerald-400" /> Livestock System Logs
            </h3>
            <p className="text-slate-400 text-xs mb-5">Audit log tracks animal registrations, health checks and ledger mutations.</p>
            
            {recentLogs.length === 0 ? (
              <div className="py-12 text-center text-slate-500 text-xs" id="no-logged-actions">
                No recent activities. Add entries in the Herd or Expenses tab.
              </div>
            ) : (
              <div className="space-y-3" id="diagnostics-audit-logs">
                {recentLogs.map((log) => {
                  const isWarning = log.type === 'warning';
                  const isSuccess = log.type === 'success';
                  return (
                    <div 
                      key={log.id} 
                      className="p-2.5 rounded-xl bg-slate-950/40 border border-slate-800/80 flex items-start gap-2.5 justify-between"
                      id={`log-item-${log.id}`}
                    >
                      <div className="flex items-start gap-2 max-w-[85%]">
                        <span className={`w-1.5 h-1.5 rounded-full mt-1.5 shrink-0 ${
                          isWarning ? 'bg-amber-400 animation-pulse' : isSuccess ? 'bg-emerald-400' : 'bg-blue-400'
                        }`}></span>
                        <span className="text-xs text-slate-300 leading-tight font-medium break-words">
                          {log.text}
                        </span>
                      </div>
                      <span className="text-[10px] text-slate-500 font-mono whitespace-nowrap shrink-0">{log.date}</span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="mt-6 pt-4 border-t border-slate-800 flex items-center justify-between" id="quick-action-strip">
            <button
              id="quick-add-cow-btn"
              onClick={() => {
                setCurrentTab('herd');
                setIsAddCattleOpen(true);
              }}
              className="flex-1 max-w-[170px] py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs rounded-xl flex items-center justify-center gap-2 shadow-lg transition-all border border-emerald-500/10 cursor-pointer"
            >
              <Plus className="w-4 h-4" /> Add Animal
            </button>
            <button
              id="quick-add-transaction-btn"
              onClick={() => {
                setCurrentTab('expenses');
                setIsAddTransactionOpen(true);
              }}
              className="flex-1 max-w-[170px] py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 hover:text-white font-semibold text-xs rounded-xl flex items-center justify-center gap-2 transition-all border border-slate-700 cursor-pointer"
            >
              <Plus className="w-4 h-4" /> Log Expense
            </button>
          </div>
        </div>
      </div>

      {/* Grid Breakdowns Section */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4" id="herd-category-bento-grid">
        {[
          { label: 'Cows', val: cowCount, sub: 'Lactation / Butterfat', emoji: '🥛' },
          { label: 'Bulls', val: bullCount, sub: 'Primary Sire Genetics', emoji: '🐂' },
          { label: 'Heifers', val: heiferCount, sub: 'Replacement Herd stock', emoji: '🌾' },
          { label: 'Calves', val: calfCount, sub: 'Nursery / Growth monitoring', emoji: '🍼' },
          { label: 'Steers', val: steerCount, sub: 'Beef wholesale fattening', emoji: '🥩' },
        ].map((it, idx) => (
          <div key={idx} className="bg-slate-900/60 border border-slate-800/80 p-4 rounded-xl flex items-center justify-between" id={`herd-bento-item-${idx}`}>
            <div>
              <p className="text-[10px] text-slate-500 font-bold uppercase tracking-wider">{it.label}</p>
              <h4 className="text-xl font-extrabold text-white mt-1">{it.val} <span className="text-xs text-slate-500 font-normal">heads</span></h4>
              <p className="text-[10px] text-slate-400 mt-1 truncate">{it.sub}</p>
            </div>
            <div className="text-2xl bg-slate-900 p-2 rounded-xl">{it.emoji}</div>
          </div>
        ))}
      </div>

      {/* Floating Action Button with Speed Dial */}
      <div className="fixed bottom-6 right-6 md:bottom-8 md:right-8 z-40 flex flex-col items-end gap-3" id="dashboard-speed-dial">
        <AnimatePresence>
          {isSpeedDialOpen && (
            <motion.div
              initial={{ opacity: 0, y: 15, scale: 0.9 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 15, scale: 0.9 }}
              className="flex flex-col items-end gap-2"
              id="speed-dial-actions"
            >
              <button
                onClick={() => {
                  setCurrentTab('herd');
                  setIsAddCattleOpen(true);
                  setIsSpeedDialOpen(false);
                }}
                className="flex items-center gap-2 px-3.5 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-full text-xs font-bold shadow-xl cursor-pointer border border-emerald-500/15"
                id="speed-dial-add-animal"
              >
                <span>Add Animal</span>
                <span className="p-1 px-1.5 bg-emerald-700/80 rounded-full">🐄</span>
              </button>
              <button
                onClick={() => {
                  setCurrentTab('expenses');
                  setIsAddTransactionOpen(true);
                  setIsSpeedDialOpen(false);
                }}
                className="flex items-center gap-2 px-3.5 py-2.5 bg-slate-800 hover:bg-slate-700 text-white rounded-full text-xs font-bold shadow-xl cursor-pointer border border-slate-700/30"
                id="speed-dial-log-expense"
              >
                <span>Log Expense</span>
                <span className="p-1 px-1.5 bg-slate-900/80 rounded-full">💵</span>
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        <button
          onClick={() => setIsSpeedDialOpen(!isSpeedDialOpen)}
          className={`p-4 bg-emerald-600 hover:bg-emerald-500 text-white rounded-full shadow-2xl flex items-center justify-center transition-all cursor-pointer border border-emerald-500/20 duration-200 hover:scale-105 active:scale-95 ${
            isSpeedDialOpen ? 'rotate-45 bg-[#0f172a] hover:bg-slate-800 border-slate-800' : ''
          }`}
          title="Quick actions"
          id="dashboard-fab-trigger-btn"
        >
          <Plus className="w-6 h-6" />
        </button>
      </div>
    </div>
  );
}
