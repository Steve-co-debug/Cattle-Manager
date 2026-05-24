import React, { useState, useEffect } from 'react';
import { db, collection, query, where, onSnapshot, addDoc, doc, deleteDoc, serverTimestamp, User } from '../lib/firebase';
import { Farm, Transaction, TransactionType } from '../types';
import { motion, AnimatePresence } from 'motion/react';
import { Plus, Search, Trash2, ArrowUpRight, ArrowDownRight, Briefcase, Filter, Download, DollarSign, Wallet, ShoppingCart, Bell, X } from 'lucide-react';

interface Props {
  user: User;
  farm: Farm;
}

export default function Financials({ user, farm }: Props) {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [activeMenu, setActiveMenu] = useState<'all' | TransactionType>('all');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [formData, setFormData] = useState({
    type: 'sale' as TransactionType,
    amount: '',
    category: '',
    date: new Date().toISOString().split('T')[0],
    description: ''
  });

  useEffect(() => {
    if (!farm) return;
    const q = query(collection(db, 'transactions'), where('farmId', '==', farm.id));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      setTransactions(snapshot.docs.map(d => ({ id: d.id, ...d.data() } as Transaction)));
    });
    return () => unsubscribe();
  }, [farm]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await addDoc(collection(db, 'transactions'), {
        ...formData,
        amount: parseFloat(formData.amount),
        farmId: farm.id,
        createdBy: user.uid,
        createdAt: serverTimestamp()
      });
      setIsModalOpen(false);
      setFormData({ type: 'sale', amount: '', category: '', date: new Date().toISOString().split('T')[0], description: '' });
    } catch (error) {
      console.error('Error saving transaction:', error);
    }
  };

  const handleDelete = async (id: string) => {
    if (confirm('Delete this transaction?')) {
      await deleteDoc(doc(db, 'transactions', id));
    }
  };

  const filteredTransactions = activeMenu === 'all' 
    ? transactions 
    : transactions.filter(t => t.type === activeMenu);

  const totalSales = transactions.filter(t => t.type === 'sale').reduce((sum, t) => sum + t.amount, 0);
  const totalPurchases = transactions.filter(t => t.type === 'purchase').reduce((sum, t) => sum + t.amount, 0);
  const totalSalaries = transactions.filter(t => t.type === 'salary').reduce((sum, t) => sum + t.amount, 0);
  const totalExpenses = totalPurchases + totalSalaries;
  const netProfit = totalSales - totalExpenses;

  const menus = [
    { id: 'all', label: 'Profit & Loss', icon: Wallet },
    { id: 'sale', label: 'Sales', icon: ArrowUpRight },
    { id: 'purchase', label: 'Purchases', icon: ShoppingCart },
    { id: 'salary', label: 'Salaries', icon: Briefcase },
  ];

  return (
    <div className="space-y-8 pb-10">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <h2 className="text-3xl font-black text-slate-900 tracking-tight">Financial Hub</h2>
          <p className="text-slate-500 font-medium text-sm">Farm cash flow and P&L monitoring</p>
        </div>
        <button
          onClick={() => setIsModalOpen(true)}
          className="flex items-center justify-center gap-2 bg-slate-900 text-white px-6 py-3 rounded-xl font-bold uppercase text-xs tracking-widest hover:bg-slate-800 transition-all shadow-lg shadow-slate-200"
        >
          <Plus className="w-4 h-4" />
          Add Transaction
        </button>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-1 p-1 bg-slate-200/50 rounded-xl w-fit border border-slate-200">
        {menus.map((menu) => (
          <button
            key={menu.id}
            onClick={() => setActiveMenu(menu.id as any)}
            className={`flex items-center gap-2 px-6 py-2.5 rounded-lg text-[10px] font-black uppercase tracking-widest transition-all ${
              activeMenu === menu.id
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            <menu.icon className="w-3.5 h-3.5" />
            {menu.label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-8">
        <div className="xl:col-span-8 space-y-6">
          {/* Summary Cards for P&L */}
          {activeMenu === 'all' && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {[
                { label: 'Revenue', val: totalSales, color: 'emerald', icon: ArrowUpRight },
                { label: 'Expenses', val: totalExpenses, color: 'orange', icon: ArrowDownRight },
                { label: 'Net Profit', val: netProfit, color: 'indigo', icon: DollarSign },
              ].map((stat) => (
                <div key={stat.label} className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
                  <div className="flex items-center gap-2 mb-2">
                    <div className={`p-1.5 rounded-lg bg-${stat.color}-50 text-${stat.color}-600`}>
                      <stat.icon className="w-3.5 h-3.5" />
                    </div>
                    <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{stat.label}</span>
                  </div>
                  <h4 className={`text-2xl font-black ${stat.label === 'Net Profit' ? (stat.val >= 0 ? 'text-indigo-600' : 'text-red-600') : 'text-slate-900'}`}>
                    {farm.currency}{stat.val.toLocaleString()}
                  </h4>
                </div>
              ))}
            </div>
          )}

          {/* Transaction List */}
          <div className="bg-white rounded-3xl border border-slate-200 shadow-xl overflow-hidden flex flex-col">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
              <h3 className="text-xs font-black text-slate-900 uppercase tracking-widest">Master Ledger</h3>
              <div className="flex items-center gap-2">
                <button className="w-8 h-8 flex items-center justify-center border border-slate-200 rounded-lg text-slate-400 hover:text-slate-900 hover:bg-slate-50 transition-colors">
                  <Download className="w-4 h-4" />
                </button>
                <button className="w-8 h-8 flex items-center justify-center border border-slate-200 rounded-lg text-slate-400 hover:text-slate-900 hover:bg-slate-50 transition-colors">
                  <Filter className="w-4 h-4" />
                </button>
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-slate-50 border-b border-slate-100">
                  <tr>
                    <th className="px-6 py-4 text-left text-[10px] font-black text-slate-400 uppercase tracking-widest">Date</th>
                    <th className="px-6 py-4 text-left text-[10px] font-black text-slate-400 uppercase tracking-widest">Type</th>
                    <th className="px-6 py-4 text-left text-[10px] font-black text-slate-400 uppercase tracking-widest">Category</th>
                    <th className="px-6 py-4 text-right text-[10px] font-black text-slate-400 uppercase tracking-widest">Amount</th>
                    <th className="px-6 py-4 text-right"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  <AnimatePresence>
                    {filteredTransactions.sort((a,b) => new Date(b.date).getTime() - new Date(a.date).getTime()).map((t) => (
                      <motion.tr
                        key={t.id}
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="hover:bg-slate-50/80 transition-colors group"
                      >
                        <td className="px-6 py-3 whitespace-nowrap text-xs font-bold text-slate-500">
                          {new Date(t.date).toLocaleDateString()}
                        </td>
                        <td className="px-6 py-3 whitespace-nowrap">
                          <span className={`px-2 py-0.5 rounded text-[9px] font-black uppercase tracking-tighter ${
                            t.type === 'sale' ? 'bg-emerald-100 text-emerald-700' :
                            t.type === 'purchase' ? 'bg-orange-100 text-orange-700' :
                            'bg-indigo-100 text-indigo-700'
                          }`}>
                            {t.type}
                          </span>
                        </td>
                        <td className="px-6 py-3 whitespace-nowrap text-xs font-black text-slate-800">
                          {t.category}
                        </td>
                        <td className={`px-6 py-3 whitespace-nowrap text-right text-sm font-black ${
                          t.type === 'sale' ? 'text-emerald-600' : 'text-slate-900'
                        }`}>
                          {t.type === 'sale' ? '+' : '-'}{farm.currency}{t.amount.toLocaleString()}
                        </td>
                        <td className="px-6 py-3 text-right">
                          <button onClick={() => handleDelete(t.id)} className="p-2 text-slate-300 hover:text-red-600 transition-colors">
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </motion.tr>
                    ))}
                  </AnimatePresence>
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Breakdown Panel */}
        <aside className="xl:col-span-4 space-y-6">
          <div className="bg-slate-900 text-white p-8 rounded-3xl shadow-2xl shadow-indigo-900/10 flex flex-col h-full ring-1 ring-white/10">
            <h4 className="text-[10px] font-black uppercase tracking-[0.2em] mb-6 flex items-center justify-between opacity-60">
              Financial Briefing
              <span className="bg-white/10 px-2 py-1 rounded text-[8px]">Live Sync</span>
            </h4>
            <div className="space-y-5">
              <div className="p-4 bg-white/5 rounded-2xl border border-white/5">
                <p className="text-[9px] uppercase text-white/40 font-black mb-1 tracking-widest">Gross Revenue</p>
                <p className="text-2xl font-black text-emerald-400">+{farm.currency}{totalSales.toLocaleString()}</p>
              </div>
              <div className="p-4 bg-white/5 rounded-2xl border border-white/5">
                <p className="text-[9px] uppercase text-white/40 font-black mb-1 tracking-widest">Operating Expenses</p>
                <p className="text-2xl font-black text-orange-400">-{farm.currency}{totalExpenses.toLocaleString()}</p>
              </div>
              <div className="pt-6 border-t border-white/10">
                <div className="flex justify-between items-center mb-2">
                  <span className="text-[10px] font-black uppercase tracking-widest text-white/60">Net Yield</span>
                  <span className={`text-xl font-black ${netProfit >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                    {netProfit >= 0 ? '+' : ''}{farm.currency}{netProfit.toLocaleString()}
                  </span>
                </div>
                <div className="w-full h-1.5 bg-white/10 rounded-full overflow-hidden mt-4">
                  <div 
                    className="h-full bg-emerald-400 transition-all duration-1000" 
                    style={{ width: `${Math.min(100, Math.max(0, (totalSales > 0 ? (netProfit / totalSales) * 100 : 0)))}%` }}
                  ></div>
                </div>
                <div className="flex justify-between items-center mt-3">
                  <p className="text-[9px] text-white/40 font-black uppercase tracking-tight">Margin Analysis</p>
                  <p className="text-[10px] font-black text-white/80">{(totalSales > 0 ? (netProfit / totalSales) * 100 : 0).toFixed(1)}%</p>
                </div>
              </div>
            </div>
            <button className="w-full mt-10 py-4 bg-white text-slate-900 rounded-xl font-black text-[10px] hover:bg-emerald-400 transition-all uppercase tracking-widest shadow-lg shadow-black/20">
              Generate Detailed P&L Report
            </button>
          </div>
        </aside>
      </div>

      {/* Transaction Modal */}
      <AnimatePresence>
        {isModalOpen && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsModalOpen(false)}
              className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="relative bg-white w-full max-w-lg rounded-3xl shadow-2xl overflow-hidden shadow-slate-900/10"
            >
              <div className="p-6 border-b border-slate-50 flex items-center justify-between">
                <h3 className="text-[10px] font-black text-slate-900 uppercase tracking-[0.2em] text-center flex-1 ml-8">Transaction Entry</h3>
                <button onClick={() => setIsModalOpen(false)} className="p-2 hover:bg-slate-50 rounded-xl transition-colors">
                  <X className="w-4 h-4 text-slate-400" />
                </button>
              </div>
              <form onSubmit={handleSave} className="p-8 space-y-6">
                <div className="flex p-1 bg-slate-100 rounded-xl">
                  {['sale', 'purchase', 'salary'].map((type) => (
                    <button
                      key={type}
                      type="button"
                      onClick={() => setFormData({ ...formData, type: type as TransactionType })}
                      className={`flex-1 py-2.5 rounded-lg text-[9px] font-black uppercase tracking-widest transition-all ${
                        formData.type === type 
                          ? 'bg-white text-slate-900 shadow-sm' 
                          : 'text-slate-500 hover:text-slate-800'
                      }`}
                    >
                      {type}
                    </button>
                  ))}
                </div>

                <div className="space-y-5">
                  <div className="space-y-1">
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Amount ({farm.currency})</label>
                    <input
                      required
                      type="number"
                      step="0.01"
                      className="w-full px-4 py-4 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-slate-900 transition-all font-black text-2xl text-slate-900"
                      placeholder="0.00"
                      value={formData.amount}
                      onChange={e => setFormData({ ...formData, amount: e.target.value })}
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-1">
                      <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Category</label>
                      <input
                        required
                        type="text"
                        className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-slate-900 text-sm font-bold text-slate-700"
                        placeholder="e.g. Feed"
                        value={formData.category}
                        onChange={e => setFormData({ ...formData, category: e.target.value })}
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Post Date</label>
                      <input
                        required
                        type="date"
                        className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-slate-900 text-sm font-bold text-slate-700"
                        value={formData.date}
                        onChange={e => setFormData({ ...formData, date: e.target.value })}
                      />
                    </div>
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Line Item Details</label>
                    <textarea
                      rows={2}
                      className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-slate-900 resize-none text-sm font-bold text-slate-700"
                      placeholder="Enter memo..."
                      value={formData.description}
                      onChange={e => setFormData({ ...formData, description: e.target.value })}
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  className="w-full bg-slate-900 text-white py-4 rounded-xl font-black text-[10px] uppercase tracking-widest hover:bg-slate-800 transition-all shadow-xl shadow-slate-200"
                >
                  Confirm Transaction
                </button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
