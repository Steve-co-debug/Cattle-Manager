import React, { useState, useEffect } from 'react';
import { 
  Plus, Search, Edit2, Trash2, Sliders, ArrowUpRight, ArrowDownRight, 
  Receipt, Wallet, Calendar, User, MoreVertical, X, Check, DollarSign, FileText 
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { Transaction, TransactionType, Cattle, Collaborator } from '../types';

interface ExpensesViewProps {
  transactions: Transaction[];
  cattle: Cattle[];
  collaborators: Collaborator[];
  currency: string;
  onSaveTransaction: (tx: Transaction) => void;
  onDeleteTransaction: (id: string) => void;
  isAddOpen: boolean;
  setIsAddOpen: (open: boolean) => void;
}

export default function ExpensesView({
  transactions,
  cattle,
  collaborators,
  currency,
  onSaveTransaction,
  onDeleteTransaction,
  isAddOpen,
  setIsAddOpen
}: ExpensesViewProps) {
  // Navigation tabs
  const [activeTab, setActiveTab] = useState<'all' | 'sale' | 'purchase' | 'salary'>('all');
  
  // Search & Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [amountFilter, setAmountFilter] = useState<'All' | 'High' | 'Low'>('All');
  const [confirmDeleteTxId, setConfirmDeleteTxId] = useState<string | null>(null);

  // Mutation states
  const [editingTx, setEditingTx] = useState<Transaction | null>(null);

  // Form Fields State
  const [formType, setFormType] = useState<TransactionType>('sale');
  const [formAmount, setFormAmount] = useState<number>(100);
  const [formDate, setFormDate] = useState('');
  const [formDescription, setFormDescription] = useState('');
  const [formAnimalTag, setFormAnimalTag] = useState('');
  const [formMemberEmail, setFormMemberEmail] = useState('');

  // Local errors
  const [formError, setFormError] = useState('');

  useEffect(() => {
    if (isAddOpen) {
      if (!editingTx) {
        setFormType(activeTab === 'all' ? 'sale' : activeTab);
        setFormAmount(150);
        setFormDate(new Date().toISOString().split('T')[0]);
        setFormDescription('');
        setFormAnimalTag('');
        setFormMemberEmail('');
        setFormError('');
      }
    }
  }, [isAddOpen, activeTab]);

  const handleEditClick = (tx: Transaction) => {
    setEditingTx(tx);
    setFormType(tx.type);
    setFormAmount(tx.amount);
    setFormDate(tx.date);
    setFormDescription(tx.description);
    setFormAnimalTag(tx.animalTag || '');
    setFormMemberEmail(tx.memberEmail || '');
    setFormError('');
    setIsAddOpen(true);
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    if (formAmount <= 0) {
      setFormError("Transaction amount must be greater than 0");
      return;
    }
    if (!formDescription.trim()) {
      setFormError("Please enter a short description");
      return;
    }

    const finalTx: Transaction = {
      id: editingTx ? editingTx.id : "tx-" + Math.random().toString(36).substring(2, 11),
      type: formType,
      amount: Number(formAmount),
      date: formDate || new Date().toISOString().split('T')[0],
      description: formDescription.trim(),
      animalTag: formType === 'sale' || formType === 'purchase' ? (formAnimalTag || undefined) : undefined,
      memberEmail: formType === 'salary' ? (formMemberEmail || undefined) : undefined,
      farmId: editingTx ? editingTx.farmId : "farm-707",
      lastUpdated: new Date().toISOString()
    };

    onSaveTransaction(finalTx);
    setIsAddOpen(false);
    setEditingTx(null);
  };

  // Calculations
  const sales = transactions.filter(t => t.type === 'sale');
  const purchases = transactions.filter(t => t.type === 'purchase');
  const salaries = transactions.filter(t => t.type === 'salary');

  const totalSalesSum = sales.reduce((a, b) => a + b.amount, 0);
  const totalPurchasesSum = purchases.reduce((a, b) => a + b.amount, 0);
  const totalSalariesSum = salaries.reduce((a, b) => a + b.amount, 0);
  const totalExpensesSum = totalPurchasesSum + totalSalariesSum;
  const netFlow = totalSalesSum - totalExpensesSum;

  // Filter transaction list
  const getFilteredTransactions = () => {
    return transactions.filter((tx) => {
      // Tab matching
      const matchesTab = activeTab === 'all' || tx.type === activeTab;

      // Search matching
      const query = searchQuery.toLowerCase();
      const matchesSearch = 
        tx.description.toLowerCase().includes(query) ||
        (tx.animalTag && tx.animalTag.toLowerCase().includes(query)) ||
        (tx.memberEmail && tx.memberEmail.toLowerCase().includes(query)) ||
        tx.date.includes(query) ||
        tx.type.toLowerCase().includes(query);

      // Amount filter matching
      let matchesAmount = true;
      if (amountFilter === 'High') {
        matchesAmount = tx.amount >= 500;
      } else if (amountFilter === 'Low') {
        matchesAmount = tx.amount < 500;
      }

      return matchesTab && matchesSearch && matchesAmount;
    }).sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  };

  const filteredTxs = getFilteredTransactions();

  return (
    <div className="space-y-6" id="expenses-view-root">
      {/* Dynamic Summary Statement Widgets Bar */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5" id="expenses-statement-widgets">
        {/* Total revenue */}
        <div className="bg-slate-900 border border-slate-800 p-5 rounded-2xl flex items-center gap-4 justify-between" id="expenses-widget-revenue">
          <div>
            <span className="text-slate-500 font-bold block uppercase text-[10px] tracking-widest leading-none mb-1.5">Aggregate Revenue</span>
            <h4 className="text-2xl font-extrabold text-[#10b981] font-mono leading-none">{currency}{totalSalesSum.toLocaleString()}</h4>
            <p className="text-[10px] text-slate-400 mt-2">Earned from animal sales & sire leases</p>
          </div>
          <div className="w-11 h-11 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 rounded-xl flex items-center justify-center">
            <ArrowUpRight className="w-5 h-5" />
          </div>
        </div>

        {/* Total operating cost spent */}
        <div className="bg-slate-900 border border-slate-800 p-5 rounded-2xl flex items-center gap-4 justify-between" id="expenses-widget-spent">
          <div>
            <span className="text-slate-500 font-bold block uppercase text-[10px] tracking-widest leading-none mb-1.5">Aggregated Costs</span>
            <h4 className="text-2xl font-extrabold text-rose-400 font-mono leading-none">{currency}{totalExpensesSum.toLocaleString()}</h4>
            <p className="text-[10px] text-slate-400 mt-2">Purchases ({currency}{totalPurchasesSum}) + Salaries ({currency}{totalSalariesSum})</p>
          </div>
          <div className="w-11 h-11 bg-rose-500/10 border border-rose-500/20 text-rose-400 rounded-xl flex items-center justify-center">
            <ArrowDownRight className="w-5 h-5" />
          </div>
        </div>

        {/* Combined net balance sheet */}
        <div className="bg-slate-900 border border-slate-800 p-5 rounded-2xl flex items-center gap-4 justify-between" id="expenses-widget-net">
          <div>
            <span className="text-slate-500 font-bold block uppercase text-[10px] tracking-widest leading-none mb-1.5">Farm Net Cashflow</span>
            <h4 className={`text-2xl font-extrabold font-mono leading-none ${netFlow >= 0 ? 'text-[#10b981]' : 'text-rose-450'}`}>
              {netFlow >= 0 ? '+' : ''}{netFlow.toLocaleString()} {currency}
            </h4>
            <p className="text-[10px] text-slate-400 mt-2">Overall livestock enterprise health</p>
          </div>
          <div className={`w-11 h-11 rounded-xl flex items-center justify-center ${
            netFlow >= 0 
              ? 'bg-emerald-500/10 border border-emerald-500/20 text-emerald-400' 
              : 'bg-rose-500/10 border border-rose-500/20 text-rose-400'
          }`}>
            <Receipt className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Financial statement layout tab buttons */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4 border-b border-slate-800 pb-1" id="expenses-inner-navigation">
        <div className="flex flex-nowrap overflow-x-auto whitespace-nowrap gap-1.5 bg-slate-950 p-1.5 rounded-2xl border border-slate-850 scrollbar-none max-w-full" id="expenses-log-tabs">
          {[
            { id: 'all', label: 'Financial Statement Ledger', emoji: '📊' },
            { id: 'sale', label: 'Cattle Sales', emoji: '💰' },
            { id: 'purchase', label: 'Feed & Veterinary Purchases', emoji: '🌾' },
            { id: 'salary', label: 'Staff Salaries', emoji: '💼' }
          ].map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                id={`expenses-tab-${tab.id}`}
                onClick={() => {
                  setActiveTab(tab.id as any);
                  setSearchQuery('');
                }}
                className={`px-3.5 py-2 text-xs font-semibold rounded-xl transition-all cursor-pointer inline-flex items-center gap-1.5 shrink-0 ${
                  isActive 
                    ? 'bg-slate-800 text-white shadow shadow-black' 
                    : 'text-slate-400 hover:text-white hover:bg-slate-900/50'
                }`}
              >
                <span>{tab.emoji}</span>
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Create Transaction Trigger */}
        <button
          onClick={() => {
            setEditingTx(null);
            setIsAddOpen(true);
          }}
          id="trigger-add-transaction-drawer"
          className="fixed bottom-6 right-6 md:bottom-8 md:right-8 z-40 px-5 py-3.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-full flex items-center gap-2 shadow-2xl hover:scale-[1.03] active:scale-95 transition-all border border-emerald-500/10 cursor-pointer"
        >
          <Plus className="w-5 h-5 animate-pulse" />
          <span className="text-xs md:text-sm tracking-wide">Record Transaction</span>
        </button>
      </div>

      {/* Search Filter Strip */}
      <div className="flex flex-col md:flex-row items-stretch md:items-center gap-3 bg-slate-900 border border-slate-800 p-4 rounded-xl" id="expenses-search-filters">
        <div className="relative flex-1" id="tx-search-wrapper">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500 w-4.5 h-4.5" />
          <input
            type="text"
            placeholder="Search ledgers by description details, member emails, dates, tags..."
            id="tx-search-input"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10.5 pr-4 py-2 bg-slate-950 border border-slate-850 rounded-xl text-xs text-slate-200 focus:outline-none focus:border-emerald-500 font-medium font-mono"
          />
        </div>

        {/* Amount limit filters */}
        <div className="flex items-center gap-2" id="tx-amount-filter">
          <span className="text-slate-500 font-bold uppercase text-[10px] whitespace-nowrap">Cash Category:</span>
          <select
            value={amountFilter}
            onChange={(e) => setAmountFilter(e.target.value as any)}
            className="bg-slate-950 border border-slate-850 text-xs text-slate-300 px-3 py-2 rounded-xl focus:border-emerald-500 focus:outline-none cursor-pointer"
          >
            <option value="All">All Amounts</option>
            <option value="High">Large amounts (Over {currency}500)</option>
            <option value="Low">Small amounts (Under {currency}500)</option>
          </select>
        </div>
      </div>

      {/* Structured Ledger Matrix */}
      {filteredTxs.length === 0 ? (
        <div className="py-20 text-center bg-slate-900/40 border border-slate-850 rounded-2xl" id="empty-ledger-indicator">
          <FileText className="w-10 h-10 text-slate-700 mx-auto mb-3" />
          <h3 className="text-xs font-semibold text-slate-400">Ledger empty or no coordinates matched.</h3>
          <p className="text-[11px] text-slate-500 mt-1">Try resetting the amount filter, clear the query or log entries dynamically.</p>
        </div>
      ) : (
        <>
          {/* Desktop Table View */}
          <div className="hidden lg:block bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-xl" id="historical-statement-table">
            {/* Table Header Row */}
            <div className="grid grid-cols-12 gap-3 px-5 py-3.5 bg-slate-950/80 border-b border-slate-800 text-[10px] font-bold text-slate-500 uppercase tracking-widest font-mono select-none" id="table-head">
              <span className="col-span-1">Status</span>
              <span className="col-span-1.5 md:col-span-2">Date</span>
              <span className="col-span-2 md:col-span-1">Category</span>
              <span className="col-span-4 md:col-span-5">Audit Description</span>
              <span className="col-span-2 font-right text-right">Cash Value</span>
              <span className="col-span-1 text-center">Actions</span>
            </div>

            {/* Table Rows */}
            <div className="divide-y divide-slate-800/80" id="ledger-records-list">
              {filteredTxs.map((tx) => {
                const isSale = tx.type === 'sale';
                const isSalary = tx.type === 'salary';
                const isPurchase = tx.type === 'purchase';

                return (
                  <div 
                    key={tx.id} 
                    id={`tx-list-row-${tx.id}`}
                    className="grid grid-cols-12 gap-3 px-5 py-4 hover:bg-slate-800/15 items-center transition-colors"
                  >
                    {/* Ledger flow status */}
                    <div className="col-span-1" id="ledger-glow-status">
                      <span className={`w-2.5 h-2.5 rounded-full inline-block ${
                        isSale ? 'bg-emerald-400' : isSalary ? 'bg-indigo-400' : 'bg-amber-400'
                      }`} title={tx.type.toUpperCase()}></span>
                    </div>

                    {/* Date stored */}
                    <div className="col-span-1.5 md:col-span-2 font-mono text-xs text-slate-400" id="ledger-date text">
                      {tx.date}
                    </div>

                    {/* Category Pill Tag */}
                    <div className="col-span-2 md:col-span-1 text-xs" id="ledger-category">
                      <span className={`px-2 py-0.5 text-[9px] font-bold uppercase rounded border ${
                        isSale 
                          ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/10' 
                          : isSalary 
                            ? 'bg-indigo-500/10 text-indigo-400 border-indigo-500/10' 
                            : 'bg-amber-500/10 text-amber-400 border-amber-500/10'
                      }`}>
                        {tx.type}
                      </span>
                    </div>

                    {/* Description Detail plus automatic linkages */}
                    <div className="col-span-4 md:col-span-5 text-slate-200 text-xs font-semibold pr-2 select-text" id="ledger-description">
                      <div className="truncate text-slate-200 font-sans" title={tx.description}>{tx.description}</div>
                      
                      {/* Animal Tag linkages displays */}
                      {tx.animalTag && (
                        <span className="inline-flex items-center gap-1 text-[10px] font-mono font-medium text-emerald-400 bg-emerald-500/5 px-2 py-0.5 rounded border border-emerald-500/10 mt-1">
                          🐃 Animal Tag: {tx.animalTag}
                        </span>
                      )}

                      {/* Member salary path links */}
                      {tx.memberEmail && (
                        <span className="inline-flex items-center gap-1 text-[10px] font-mono font-medium text-indigo-400 bg-indigo-500/5 px-2 py-0.5 rounded border border-indigo-500/10 mt-1">
                          🧑‍🌾 Paid to: {tx.memberEmail}
                        </span>
                      )}
                    </div>

                    {/* Transaction Raw Value */}
                    <div className="col-span-2 text-right font-mono font-bold text-xs" id="ledger-raw-value">
                      <span className={isSale ? 'text-[#10b981]' : 'text-slate-300'}>
                        {isSale ? '+' : '-'}{currency}{tx.amount.toLocaleString()}
                      </span>
                    </div>

                     {/* Operational CRUD tools */}
                    <div className="col-span-1 flex items-center justify-center gap-1.5 h-7" id="ledger-actions">
                      {confirmDeleteTxId === tx.id ? (
                        <div className="flex items-center gap-1 animate-fade-in" id={`tx-confirm-actions-${tx.id}`}>
                          <button
                            onClick={() => {
                              onDeleteTransaction(tx.id);
                              setConfirmDeleteTxId(null);
                            }}
                            id={`confirm-delete-tx-yes-${tx.id}`}
                            className="px-1.5 py-0.5 bg-rose-600 hover:bg-rose-500 text-white font-bold text-[9px] rounded-md transition-all cursor-pointer uppercase font-sans"
                          >
                            Yes
                          </button>
                          <button
                            onClick={() => setConfirmDeleteTxId(null)}
                            id={`confirm-delete-tx-cancel-${tx.id}`}
                            className="px-1.5 py-0.5 bg-slate-800 hover:bg-slate-705 text-slate-350 font-bold text-[9px] rounded-md border border-slate-700 transition-all cursor-pointer uppercase font-sans"
                          >
                            No
                          </button>
                        </div>
                      ) : (
                        <>
                          <button
                            onClick={() => handleEditClick(tx)}
                            id={`edit-tx-btn-${tx.id}`}
                            className="p-1.5 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
                            title="Edit Transaction"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => setConfirmDeleteTxId(tx.id)}
                            id={`delete-tx-btn-${tx.id}`}
                            className="p-1.5 text-rose-450 hover:text-rose-400 hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
                            title="De-register ledger row"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Mobile Card List View */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:hidden gap-5" id="historical-statement-mobile-list">
            {filteredTxs.map((tx) => {
              const isSale = tx.type === 'sale';
              const isSalary = tx.type === 'salary';
              const isPurchase = tx.type === 'purchase';

              return (
                <div 
                  key={tx.id}
                  id={`tx-mobile-card-${tx.id}`}
                  className="bg-slate-900 border border-slate-800 p-4.5 rounded-2xl flex flex-col gap-3 hover:border-slate-750 transition-all shadow-md"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className={`w-2.5 h-2.5 rounded-full inline-block shrink-0 ${
                        isSale ? 'bg-emerald-400' : isSalary ? 'bg-indigo-400' : 'bg-amber-400'
                      }`} />
                      <span className={`px-2 py-0.5 text-[9px] font-bold uppercase rounded border ${
                        isSale 
                          ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/10' 
                          : isSalary 
                            ? 'bg-indigo-500/10 text-indigo-400 border-indigo-500/10' 
                            : 'bg-amber-500/10 text-amber-400 border-amber-500/10'
                      }`}>
                        {tx.type}
                      </span>
                      <span className="text-[10px] text-slate-450 font-mono">{tx.date}</span>
                    </div>

                    <div className="font-mono font-bold text-sm shrink-0">
                      <span className={isSale ? 'text-[#10b981]' : 'text-slate-250'}>
                        {isSale ? '+' : '-'}{currency}{tx.amount.toLocaleString()}
                      </span>
                    </div>
                  </div>

                  <div className="text-slate-300 text-xs py-1.5 border-t border-b border-slate-800/40 select-text">
                    <p className="font-sans font-medium leading-relaxed my-1">{tx.description}</p>
                    
                    {(tx.animalTag || tx.memberEmail) && (
                      <div className="flex flex-wrap gap-1.5 mt-2">
                        {tx.animalTag && (
                          <span className="inline-flex items-center gap-1 text-[9px] font-mono text-emerald-405 bg-emerald-500/5 px-2 py-0.5 rounded border border-emerald-500/10">
                            🐃 Tag: {tx.animalTag}
                          </span>
                        )}

                        {tx.memberEmail && (
                          <span className="inline-flex items-center gap-1 text-[9px] font-mono text-indigo-404 bg-indigo-500/5 px-2 py-0.5 rounded border border-[#1001a1]/10">
                            🧑‍🌾 Paid to: {tx.memberEmail}
                          </span>
                        )}
                      </div>
                    )}
                  </div>

                  <div className="flex items-center justify-end gap-3 pt-1">
                    <button
                      onClick={() => handleEditClick(tx)}
                      id={`edit-mobile-tx-btn-${tx.id}`}
                      className="px-3.5 py-1.5 bg-slate-850 hover:bg-slate-800 rounded-xl text-[11px] font-bold text-slate-300 hover:text-white transition-all cursor-pointer flex items-center gap-1.5 border border-slate-800"
                      title="Edit Entry"
                    >
                      <Edit2 className="w-3.5 h-3.5 text-slate-400" /> Edit
                    </button>
                    {confirmDeleteTxId === tx.id ? (
                      <div className="flex items-center gap-1.5 animate-fade-in" id={`tx-mobile-confirm-actions-${tx.id}`}>
                        <button
                          onClick={() => {
                            onDeleteTransaction(tx.id);
                            setConfirmDeleteTxId(null);
                          }}
                          id={`confirm-mobile-delete-tx-yes-${tx.id}`}
                          className="px-3 py-1.5 bg-rose-600 hover:bg-rose-500 text-white font-bold text-[11px] rounded-xl transition-all cursor-pointer uppercase"
                        >
                          Confirm
                        </button>
                        <button
                          onClick={() => setConfirmDeleteTxId(null)}
                          id={`confirm-mobile-delete-tx-cancel-${tx.id}`}
                          className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-[11px] rounded-xl border border-slate-700 transition-all cursor-pointer uppercase"
                        >
                          No
                        </button>
                      </div>
                    ) : (
                      <button
                        onClick={() => setConfirmDeleteTxId(tx.id)}
                        id={`delete-mobile-tx-btn-${tx.id}`}
                        className="px-3.5 py-1.5 bg-rose-500/10 hover:bg-rose-500/20 rounded-xl text-[11px] font-bold text-rose-450 transition-all cursor-pointer flex items-center gap-1.5 border border-rose-500/10"
                        title="Delete Entry"
                      >
                        <Trash2 className="w-3.5 h-3.5" /> Delete
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}

      {/* Bottom Side Drawer sheet to Record Transaction */}
      <AnimatePresence>
        {isAddOpen && (
          <div className="fixed inset-0 z-50 flex justify-end animate-fade-in" id="tx-modal-view">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 0.6 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsAddOpen(false)}
              className="absolute inset-0 bg-black cursor-pointer"
            />
            
            <motion.div
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: "spring", damping: 25, stiffness: 220 }}
              className="relative w-full max-w-md bg-[#0b0f19] h-full shadow-2xl border-l border-slate-800 flex flex-col text-slate-250 z-10"
              id="tx-drawer"
            >
              <div className="p-6 border-b border-slate-850 flex items-center justify-between" id="tx-drawer-header">
                <div>
                  <h3 className="text-base font-bold text-white uppercase tracking-tight">
                    {editingTx ? 'Review Ledger Item Details' : 'Record Farm Ledger Entry'}
                  </h3>
                  <p className="text-[11px] text-slate-500 mt-1">Book sales, feed acquisitions and staff payouts instantly.</p>
                </div>
                <button
                  onClick={() => setIsAddOpen(false)}
                  className="p-1.5 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-6 space-y-5" id="tx-drawer-body">
                {formError && (
                  <div className="p-3 bg-rose-500/15 border border-rose-500/20 text-rose-400 text-xs rounded-xl font-medium">
                    🚨 {formError}
                  </div>
                )}

                <form onSubmit={handleFormSubmit} className="space-y-4" id="tx-submit-form">
                  {/* Category Type Select Selector */}
                  <div>
                    <label className="text-xs text-slate-400 font-bold uppercase tracking-wider block mb-1.5">Finance Ledger Category</label>
                    <div className="flex gap-2 p-1.5 bg-slate-950/80 border border-slate-850 rounded-xl" id="type-radio-group">
                      {[
                        { id: 'sale', label: 'Sale (+)', style: 'hover:text-emerald-400 text-slate-400 bg-transparent', activeStyle: 'bg-emerald-600/20 text-emerald-400 border border-emerald-500/20 shadow-inner font-bold' },
                        { id: 'purchase', label: 'Purchase (-)', style: 'hover:text-amber-400 text-slate-400 bg-transparent', activeStyle: 'bg-amber-600/20 text-amber-400 border border-amber-500/20 shadow-inner font-bold' },
                        { id: 'salary', label: 'Salary (-)', style: 'hover:text-indigo-400 text-slate-400 bg-transparent', activeStyle: 'bg-indigo-600/20 text-indigo-400 border border-indigo-500/20 shadow-inner font-bold' }
                      ].map((type) => {
                        const isSelected = formType === type.id;
                        return (
                          <button
                            type="button"
                            key={type.id}
                            onClick={() => {
                              setFormType(type.id as TransactionType);
                              setFormError('');
                            }}
                            className={`flex-1 py-1.5 text-xs rounded-lg transition-all cursor-pointer ${
                              isSelected ? type.activeStyle : type.style
                            }`}
                          >
                            {type.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Cash Value Amount Input */}
                  <div>
                    <label className="text-xs text-slate-400 font-bold uppercase tracking-wider block mb-1.5">Cash Amount Value ({currency})</label>
                    <div className="relative">
                      <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500 font-bold font-mono text-xs">{currency}</span>
                      <input
                        type="number"
                        min={1}
                        required
                        placeholder="e.g. 250"
                        id="form-tx-amount"
                        value={formAmount}
                        onChange={(e) => setFormAmount(Number(e.target.value))}
                        className="w-full pl-8.5 pr-4 py-2 bg-slate-950 border border-slate-850 rounded-xl text-xs text-white font-mono font-bold focus:outline-none focus:border-emerald-500"
                      />
                    </div>
                  </div>

                  {/* Calendar Input Date */}
                  <div>
                    <label className="text-xs text-slate-400 font-bold uppercase tracking-wider block mb-1.5">Bookkeeping Record Date</label>
                    <input
                      type="date"
                      required
                      id="form-tx-date"
                      value={formDate}
                      onChange={(e) => setFormDate(e.target.value)}
                      className="w-full px-3 py-2 bg-slate-950 border border-slate-850 rounded-xl text-xs font-mono text-slate-300 focus:outline-none focus:border-emerald-500"
                    />
                  </div>

                  {/* Condition Category-Specific Linkages Dropdowns */}
                  {/* If sale or purchase: Optionally link to Cattle Tag */}
                  {(formType === 'sale' || formType === 'purchase') && (
                    <div>
                      <label className="text-xs text-slate-400 font-bold uppercase tracking-wider block mb-1.5">
                        Link to Animal Herd Tag (Optional)
                      </label>
                      <select
                        value={formAnimalTag}
                        id="form-tx-animalTag"
                        onChange={(e) => setFormAnimalTag(e.target.value)}
                        className="w-full px-3 py-2 bg-slate-950 border border-[#1e293b] rounded-xl text-xs text-slate-300 focus:outline-none focus:border-emerald-500 cursor-pointer font-mono"
                      >
                        <option value="">-- Let unassociated pasture costs --</option>
                        {cattle.map(animal => (
                          <option key={animal.id} value={animal.tagNo}>
                            {animal.tagNo} - {animal.name} ({animal.type})
                          </option>
                        ))}
                      </select>
                    </div>
                  )}

                  {/* If salary: Optionally link to Staff Email list */}
                  {formType === 'salary' && (
                    <div>
                      <label className="text-xs text-slate-400 font-bold uppercase tracking-wider block mb-1.5">
                        Payout Staff Roster (Optional)
                      </label>
                      <select
                        value={formMemberEmail}
                        id="form-tx-memberEmail"
                        onChange={(e) => setFormMemberEmail(e.target.value)}
                        className="w-full px-3 py-2 bg-slate-950 border border-[#1e293b] rounded-xl text-xs text-slate-300 focus:outline-none focus:border-emerald-500 cursor-pointer font-mono"
                      >
                        <option value="">-- Generic contractor payouts --</option>
                        {collaborators.map(staff => (
                          <option key={staff.id} value={staff.email}>
                            {staff.name} ({staff.email}) - {staff.role}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}

                  {/* Detailed Description */}
                  <div>
                    <label className="text-xs text-slate-400 font-bold uppercase tracking-wider block mb-1.5">Receipt Description Details</label>
                    <textarea
                      rows={3}
                      required
                      placeholder={
                        formType === 'sale' ? 'e.g. Sold heifer Daisy to Green pastures butcher wholesale...' :
                        formType === 'purchase' ? 'e.g. Purchased medicated ticks solutions, vitamins...' :
                        'e.g. May wages paid to Caleb and vet incentives...'
                      }
                      id="form-tx-description"
                      value={formDescription}
                      onChange={(e) => setFormDescription(e.target.value)}
                      className="w-full px-3 py-2 bg-slate-950 border border-slate-850 rounded-xl text-xs text-slate-200 focus:outline-none focus:border-emerald-500 resize-none font-medium"
                    />
                  </div>

                  {/* Actions Drawer button strip */}
                  <div className="pt-4 border-t border-slate-850 flex items-center gap-2" id="tx-action-strip">
                    <button
                      type="button"
                      onClick={() => setIsAddOpen(false)}
                      className="flex-1 py-2.5 bg-slate-900 border border-slate-800 text-xs text-slate-300 rounded-xl font-bold cursor-pointer hover:bg-slate-850"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      id="save-tx-submit-btn"
                      className="flex-1 py-2.5 bg-emerald-600 text-white text-xs rounded-xl font-bold hover:bg-emerald-500 cursor-pointer shadow-lg"
                    >
                      {editingTx ? 'Confirm Overwrite' : 'Log Entry'}
                    </button>
                  </div>
                </form>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
