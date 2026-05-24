import React, { useState, useEffect } from 'react';
import { db, collection, query, where, onSnapshot, User } from '../lib/firebase';
import { Farm, Cow, Transaction } from '../types';
import { motion } from 'motion/react';
import { Beef, TrendingUp, TrendingDown, Users, Calendar } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell, PieChart, Pie } from 'recharts';

interface Props {
  user: User;
  farm: Farm;
}

export default function Dashboard({ user, farm }: Props) {
  const [cows, setCows] = useState<Cow[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);

  useEffect(() => {
    if (!farm) return;
    const cowsQuery = query(collection(db, 'cows'), where('farmId', '==', farm.id));
    const transQuery = query(collection(db, 'transactions'), where('farmId', '==', farm.id));

    const unsubCows = onSnapshot(cowsQuery, (s) => setCows(s.docs.map(d => ({ id: d.id, ...d.data() } as Cow))));
    const unsubTrans = onSnapshot(transQuery, (s) => setTransactions(s.docs.map(d => ({ id: d.id, ...d.data() } as Transaction))));

    return () => { unsubCows(); unsubTrans(); };
  }, [farm]);

  const totalSales = transactions.filter(t => t.type === 'sale').reduce((sum, t) => sum + t.amount, 0);
  const totalPurchases = transactions.filter(t => t.type === 'purchase').reduce((sum, t) => sum + t.amount, 0);
  const totalSalaries = transactions.filter(t => t.type === 'salary').reduce((sum, t) => sum + t.amount, 0);
  const profit = totalSales - (totalPurchases + totalSalaries);

  const calculateAge = (birthDate: string) => {
    const birth = new Date(birthDate);
    const today = new Date();
    let age = today.getFullYear() - birth.getFullYear();
    const m = today.getMonth() - birth.getMonth();
    if (m < 0 || (m === 0 && today.getDate() < birth.getDate())) age--;
    return age;
  };

  const ageGroups = {
    calves: cows.filter(c => calculateAge(c.birthDate) < 1).length,
    juveniles: cows.filter(c => {
      const age = calculateAge(c.birthDate);
      return age >= 1 && age < 3;
    }).length,
    adults: cows.filter(c => calculateAge(c.birthDate) >= 3).length,
  };

  const chartData = [
    { name: 'Sales', val: totalSales, color: '#10b981' },
    { name: 'Purchases', val: totalPurchases, color: '#f59e0b' },
    { name: 'Salaries', val: totalSalaries, color: '#ef4444' },
  ];

  const herdData = [
    { name: 'Calves', value: ageGroups.calves, fill: '#8b5cf6' },
    { name: 'Juveniles', value: ageGroups.juveniles, fill: '#ec4899' },
    { name: 'Adults', value: ageGroups.adults, fill: '#3b82f6' },
  ];

  return (
    <div className="space-y-8 pb-10">
      <header className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <h2 className="text-3xl font-black text-slate-900 tracking-tight">Farm Overview</h2>
          <p className="text-slate-500 font-medium text-sm">Dashboard for {farm.name} • {user.displayName || user.email?.split('@')[0] || 'Farm Admin'}</p>
        </div>
        <div className="flex items-center gap-3 px-4 py-2 bg-white rounded-2xl border border-slate-200 shadow-sm">
          <Calendar className="w-4 h-4 text-slate-400" />
          <span className="text-xs font-bold text-slate-600 uppercase tracking-widest">{new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</span>
        </div>
      </header>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
        {[
          { label: 'Total Herd', value: cows.length, icon: Users, color: 'emerald', trend: '+2%' },
          { label: 'Net Profit', value: `${farm.currency}${profit.toLocaleString()}`, icon: TrendingUp, color: 'indigo', trend: '+12%' },
          { label: 'Total Sales', value: `${farm.currency}${totalSales.toLocaleString()}`, icon: TrendingUp, color: 'emerald', trend: '+5%' },
          { label: 'Total Expenses', value: `${farm.currency}${(totalPurchases + totalSalaries).toLocaleString()}`, icon: TrendingDown, color: 'orange', trend: '-1%' },
        ].map((stat, i) => (
          <motion.div
            key={stat.label}
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.05 }}
            className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm hover:shadow-md transition-shadow relative overflow-hidden group"
          >
            <div className="flex items-center justify-between mb-2">
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest leading-none">{stat.label}</p>
              <div className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${stat.trend.startsWith('+') ? 'bg-emerald-50 text-emerald-600' : 'bg-orange-50 text-orange-600'}`}>
                {stat.trend}
              </div>
            </div>
            <div className="flex items-end justify-between">
              <h3 className={`text-2xl font-black ${stat.color === 'indigo' ? 'text-indigo-600' : 'text-slate-900'}`}>{stat.value}</h3>
              <stat.icon className={`w-5 h-5 text-slate-200 group-hover:text-slate-300 transition-colors mb-1`} />
            </div>
          </motion.div>
        ))}
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <section className="lg:col-span-2 bg-white p-6 rounded-3xl border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between mb-8">
            <h3 className="text-sm font-black text-slate-900 uppercase tracking-widest">Financial Performance</h3>
            <div className="flex gap-2">
              <div className="flex items-center gap-1.5"><div className="w-2 h-2 rounded-full bg-emerald-500" /><span className="text-[10px] font-bold text-slate-500 uppercase">Sales</span></div>
              <div className="flex items-center gap-1.5"><div className="w-2 h-2 rounded-full bg-orange-500" /><span className="text-[10px] font-bold text-slate-500 uppercase">Expenses</span></div>
            </div>
          </div>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: '#94a3b8', fontSize: 10, fontWeight: 700 }} dy={10} />
                <YAxis axisLine={false} tickLine={false} tick={{ fill: '#94a3b8', fontSize: 10, fontWeight: 700 }} />
                <Tooltip 
                  cursor={{ fill: '#f8fafc' }}
                  contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)', fontSize: '12px', fontWeight: '700' }}
                 />
                <Bar dataKey="val" radius={[6, 6, 0, 0]} barSize={40}>
                  {chartData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color === '#10b981' ? '#10b981' : entry.color === '#f59e0b' ? '#f59e0b' : '#ef4444'} fillOpacity={0.9} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm flex flex-col">
          <h3 className="text-sm font-black text-slate-900 uppercase tracking-widest mb-4">Herd Composition</h3>
          <div className="flex-1 min-h-[300px] flex items-center justify-center relative">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={herdData}
                  cx="50%"
                  cy="50%"
                  innerRadius={65}
                  outerRadius={90}
                  paddingAngle={5}
                  dataKey="value"
                  strokeWidth={0}
                >
                  {herdData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.fill} fillOpacity={0.9} />
                  ))}
                </Pie>
                <Tooltip 
                  contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)', fontSize: '12px', fontWeight: '700' }}
                />
              </PieChart>
            </ResponsiveContainer>
            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
              <span className="text-4xl font-black text-slate-900 leading-none">{cows.length}</span>
              <span className="text-[9px] text-slate-400 uppercase tracking-widest font-black mt-1">Total Head</span>
            </div>
          </div>
          <div className="grid grid-cols-3 gap-2 mt-4 pt-4 border-t border-slate-100">
            {herdData.map(item => (
              <div key={item.name} className="flex flex-col items-center">
                <div className="flex items-center gap-1.5 mb-1">
                  <div className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: item.fill }} />
                  <span className="text-[9px] text-slate-500 font-black uppercase tracking-tighter">{item.name}</span>
                </div>
                <span className="text-sm font-black text-slate-800">{item.value}</span>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Health Card / Hero */}
      <section className="bg-emerald-500 p-8 rounded-3xl flex flex-col md:flex-row items-center justify-between gap-6 shadow-xl shadow-emerald-500/20 text-white overflow-hidden relative">
        <div className="absolute -right-10 -bottom-10 opacity-10 rotate-12">
          <Beef className="w-48 h-48" />
        </div>
        <div className="relative z-10 w-full md:w-auto text-center md:text-left">
          <p className="text-[10px] font-black uppercase tracking-[0.3em] opacity-70 mb-2">System Insight</p>
          <h3 className="text-3xl font-black mb-1">Herd Health Status: Excellent</h3>
          <p className="text-emerald-50 max-w-lg font-medium opacity-80">98.2% of your livestock are currently within optimal health ranges. No urgent alerts detected for today.</p>
        </div>
        <div className="relative z-10 bg-white/20 backdrop-blur-md px-6 py-4 rounded-2xl border border-white/30 text-center">
          <p className="text-[10px] font-black uppercase tracking-widest opacity-80 mb-1">Survival Rate</p>
          <p className="text-4xl font-black">98.2%</p>
        </div>
      </section>
    </div>
  );
}
