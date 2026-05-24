import React, { useState, useEffect } from 'react';
import { db, collection, query, where, getDocs, addDoc, updateDoc, doc, User, onSnapshot, setDoc, deleteDoc } from '../lib/firebase';
import { Farm, FarmMember, UserRole } from '../types';
import { motion, AnimatePresence } from 'motion/react';
import { Save, Bell, Shield, BellRing, Smartphone, Globe, Cloud, Users, Plus, Trash2, Mail, ShieldCheck } from 'lucide-react';

interface Props {
  user: User;
  farm: Farm;
  onFarmUpdate: (farm: Farm) => void;
}

export default function SettingsPage({ user, farm, onFarmUpdate }: Props) {
  const [activeSection, setActiveSection] = useState<'farm' | 'team'>('farm');
  const [farmName, setFarmName] = useState('');
  const [currency, setCurrency] = useState('USD');
  const [members, setMembers] = useState<FarmMember[]>([]);
  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState(false);
  
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState<UserRole>('editor');

  useEffect(() => {
    if (farm) {
      setFarmName(farm.name);
      setCurrency(farm.currency);
      
      // Fetch members
      const q = collection(db, 'farms', farm.id, 'members');
      const unsub = onSnapshot(q, (s) => {
        setMembers(s.docs.map(d => d.data() as FarmMember));
      });
      return unsub;
    }
  }, [farm]);

  const handleSaveFarm = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const updatedFarm = { ...farm, name: farmName, currency };
      await updateDoc(doc(db, 'farms', farm.id), { name: farmName, currency });
      onFarmUpdate(updatedFarm);
      setSuccess(true);
      setTimeout(() => setSuccess(false), 3000);
    } catch (error) {
      console.error('Error saving farm settings:', error);
    } finally {
      setSaving(false);
    }
  };

  const handleAddMember = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inviteEmail) return;
    
    // In a real app, we'd lookup UID by email or send an invitation
    // Here we'll simulate adding by using email as a placeholder ID or something
    // BUT Firestore rules check userId == request.auth.uid for creation
    // So the OWNER must create this record.
    
    try {
      // Mocking a UID for the purpose of the demo if they don't have one
      // In production, we'd use a Cloud Function or an invitation collection
      const dummyUserId = inviteEmail.replace(/[@.]/g, '_'); 
      
      await setDoc(doc(db, 'farms', farm.id, 'members', dummyUserId), {
        userId: dummyUserId,
        email: inviteEmail,
        role: inviteRole,
        addedAt: new Date().toISOString()
      });
      setInviteEmail('');
    } catch (error) {
      console.error('Error adding member:', error);
    }
  };

  const removeMember = async (userId: string) => {
    if (userId === user.uid) {
      alert("You cannot remove yourself.");
      return;
    }
    if (confirm("Remove this collaborator?")) {
      try {
        await deleteDoc(doc(db, 'farms', farm.id, 'members', userId));
      } catch (e) { console.error(e); }
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-12 pb-20">
      <header>
        <h2 className="text-3xl font-black text-slate-900 tracking-tight">System Settings</h2>
        <p className="text-slate-500 font-medium text-sm">Configure farm preferences and team collaboration</p>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
        <aside className="lg:col-span-4">
          <div className="sticky top-6 flex flex-col gap-1">
            {[
              { id: 'farm', label: 'Farm Identity', icon: Globe },
              { id: 'team', label: 'Collaborators', icon: Users },
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveSection(item.id as any)}
                className={`flex items-center gap-3 px-4 py-3 rounded-xl text-xs font-black uppercase tracking-widest transition-all text-left ${
                  activeSection === item.id ? 'bg-slate-900 text-white shadow-lg' : 'text-slate-400 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <item.icon className="w-4 h-4" />
                {item.label}
              </button>
            ))}
          </div>
        </aside>

        <div className="lg:col-span-8 space-y-8">
          <AnimatePresence mode="wait">
            {activeSection === 'farm' ? (
              <motion.section 
                key="farm-sec"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="space-y-8"
              >
                <form onSubmit={handleSaveFarm} className="bg-white rounded-3xl border border-slate-200 shadow-xl overflow-hidden">
                  <div className="p-8 border-b border-slate-50 flex items-center justify-between">
                    <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-widest">General Configuration</h3>
                    <Globe className="w-4 h-4 text-slate-300" />
                  </div>
                  <div className="p-8 space-y-6">
                    <div className="space-y-2">
                      <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Farm Entity Name</label>
                      <input
                        required
                        type="text"
                        className="w-full px-5 py-4 bg-slate-50 border border-slate-200 rounded-2xl focus:ring-2 focus:ring-slate-900 transition-all font-bold text-slate-800"
                        placeholder="e.g. Green Valley Farm"
                        value={farmName}
                        onChange={e => setFarmName(e.target.value)}
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Operational Currency</label>
                      <div className="relative">
                        <select
                          className="w-full px-5 py-4 bg-slate-50 border border-slate-200 rounded-2xl focus:ring-2 focus:ring-slate-900 transition-all font-bold text-slate-800 appearance-none cursor-pointer"
                          value={currency}
                          onChange={e => setCurrency(e.target.value)}
                        >
                          <option value="USD">USD ($)</option>
                          <option value="EUR">EUR (€)</option>
                          <option value="GBP">GBP (£)</option>
                          <option value="ZAR">ZAR (R)</option>
                          <option value="KES">KES (Ksh)</option>
                          <option value="NGN">NGN (₦)</option>
                        </select>
                      </div>
                    </div>
                  </div>
                  <div className="p-8 bg-slate-50 border-t border-slate-100 flex items-center justify-between">
                    <AnimatePresence>
                      {success && (
                        <motion.span
                          initial={{ opacity: 0, x: -10 }}
                          animate={{ opacity: 1, x: 0 }}
                          exit={{ opacity: 0 }}
                          className="text-emerald-600 text-[10px] font-black uppercase tracking-widest flex items-center gap-2"
                        >
                          <ShieldCheck className="w-3.5 h-3.5" />
                          Configuration Updated
                        </motion.span>
                      )}
                    </AnimatePresence>
                    <button
                      type="submit"
                      disabled={saving}
                      className="ml-auto flex items-center justify-center gap-3 bg-slate-900 text-white px-10 py-4 rounded-xl font-black text-[10px] uppercase tracking-widest hover:bg-slate-800 transition-all disabled:opacity-50"
                    >
                      {saving ? (
                        <motion.div animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 1 }} className="w-3.5 h-3.5 border-2 border-white/20 border-t-white rounded-full" />
                      ) : (
                        <Save className="w-3.5 h-3.5" />
                      )}
                      Update Identity
                    </button>
                  </div>
                </form>
              </motion.section>
            ) : (
              <motion.section
                key="team-sec"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="space-y-6"
              >
                <div className="bg-white rounded-3xl border border-slate-200 shadow-xl overflow-hidden">
                  <div className="p-8 border-b border-slate-50">
                    <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Collaborative Team</h3>
                  </div>
                  <div className="p-8">
                    <form onSubmit={handleAddMember} className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-10">
                      <div className="md:col-span-2 space-y-1">
                        <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Colleague Email</label>
                        <div className="relative">
                          <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-300" />
                          <input
                            required
                            type="email"
                            className="w-full pl-11 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold"
                            placeholder="colleague@farm.com"
                            value={inviteEmail}
                            onChange={e => setInviteEmail(e.target.value)}
                          />
                        </div>
                      </div>
                      <div className="space-y-1">
                        <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Permission Role</label>
                        <select
                          className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold appearance-none"
                          value={inviteRole}
                          onChange={e => setInviteRole(e.target.value as UserRole)}
                        >
                          <option value="editor">Editor</option>
                          <option value="viewer">Viewer</option>
                        </select>
                      </div>
                      <button
                        type="submit"
                        className="self-end py-3 bg-emerald-500 text-white rounded-xl font-black text-[10px] uppercase tracking-widest hover:bg-emerald-600 transition-all flex items-center justify-center gap-2"
                      >
                        <Plus className="w-4 h-4" />
                        Invite
                      </button>
                    </form>

                    <div className="space-y-4">
                       <h4 className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-4">Active Members</h4>
                       {members.map((member) => (
                         <div key={member.userId} className="flex items-center justify-between p-4 bg-slate-50 rounded-2xl border border-slate-100">
                           <div className="flex items-center gap-4">
                             <div className="w-10 h-10 rounded-full bg-slate-200 flex items-center justify-center text-slate-500 font-bold">
                               {member.email[0].toUpperCase()}
                             </div>
                             <div>
                               <p className="text-xs font-black text-slate-900 leading-tight">{member.email}</p>
                               <span className={`text-[9px] font-black uppercase tracking-tighter ${member.role === 'owner' ? 'text-indigo-600' : 'text-slate-500'}`}>
                                 {member.role === 'owner' ? 'Farm Master' : member.role}
                               </span>
                             </div>
                           </div>
                           {member.userId !== user.uid && member.role !== 'owner' && (
                             <button onClick={() => removeMember(member.userId)} className="p-2 text-slate-300 hover:text-red-500 transition-colors">
                               <Trash2 className="w-4 h-4" />
                             </button>
                           )}
                         </div>
                       ))}
                    </div>
                  </div>
                </div>
              </motion.section>
            )}
          </AnimatePresence>
        </div>
      </div>

      <section className="bg-slate-900 p-8 rounded-3xl text-center relative overflow-hidden text-white shadow-2xl shadow-indigo-950/20">
        <div className="absolute top-0 right-0 p-10 opacity-5">
           <Cloud className="w-48 h-48" />
        </div>
        <div className="relative z-10 max-w-sm mx-auto">
          <h3 className="text-xl font-black uppercase tracking-widest mb-2">Vault Sync Secured</h3>
          <p className="text-slate-400 text-xs font-bold leading-relaxed">Your agricultural intelligence is encrypted and synchronized in real-time across the secure cloud infrastructure.</p>
        </div>
      </section>
    </div>
  );
}
