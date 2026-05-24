import React, { useState } from 'react';
import { 
  Building2, Sliders, Shield, Users, RefreshCw, Wifi, 
  WifiOff, Mail, MapPin, BadgeDollarSign, Check, Trash2, PlusCircle, AlertTriangle 
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { Farm, Collaborator, SyncQueueItem } from '../types';

interface SettingsViewProps {
  farm: Farm;
  onUpdateFarm: (farm: Farm) => void;
  collaborators: Collaborator[];
  onAddCollaborator: (staff: Collaborator) => void;
  onDeleteCollaborator: (id: string) => void;
  currentUser: Collaborator;
  isOnline: boolean;
  onSyncNow: () => void;
  lastSynced: string;
  syncQueue: SyncQueueItem[];
  onResetDatabase: () => void;
}

export default function SettingsView({
  farm,
  onUpdateFarm,
  collaborators,
  onAddCollaborator,
  onDeleteCollaborator,
  currentUser,
  isOnline,
  onSyncNow,
  lastSynced,
  syncQueue,
  onResetDatabase
}: SettingsViewProps) {
  // Tabs nested inside settings
  const [activeTab, setActiveTab] = useState<'profile' | 'units' | 'staff' | 'sync'>('profile');

  // Farm profiles states
  const [farmName, setFarmName] = useState(farm.name);
  const [farmLocation, setFarmLocation] = useState(farm.location);

  // Preference states
  const [prefCurrency, setPrefCurrency] = useState(farm.currency);
  const [prefWeight, setPrefWeight] = useState(farm.weightUnit);
  const [prefDate, setPrefDate] = useState(farm.dateFormat);

  // Invitation fields (Only admins allowed)
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteName, setInviteName] = useState('');
  const [inviteRole, setInviteRole] = useState<'admin' | 'collaborator'>('collaborator');

  const [errorText, setErrorText] = useState('');
  const [successText, setSuccessText] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [confirmWipe, setConfirmWipe] = useState(false);

  // Active status checker
  const isAdmin = currentUser.role === 'admin';

  const handleProfileSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!farmName.trim() || !farmLocation.trim()) {
      setErrorText("Farm profile details cannot be empty");
      return;
    }
    onUpdateFarm({
      ...farm,
      name: farmName.trim(),
      location: farmLocation.trim()
    });
    setSuccessText("Farm coordinates updated and scheduled for sync.");
    setTimeout(() => setSuccessText(''), 3000);
  };

  const handlePreferencesSave = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateFarm({
      ...farm,
      currency: prefCurrency,
      weightUnit: prefWeight,
      dateFormat: prefDate
    });
    setSuccessText("Measurement metrics saved successfully.");
    setTimeout(() => setSuccessText(''), 3000);
  };

  const handleAddStaffSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorText('');
    setSuccessText('');

    if (!isAdmin) {
      setErrorText("Privilege Escalation Blocked: Collaborators cannot invite members.");
      return;
    }

    if (!inviteName.trim() || !inviteEmail.trim()) {
      setErrorText("Staff email and name parameters are required");
      return;
    }

    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailPattern.test(inviteEmail.trim())) {
      setErrorText("Please provide a valid electronic mail email address");
      return;
    }

    // Check duplicate
    const exists = collaborators.find(c => c.email.toLowerCase() === inviteEmail.trim().toLowerCase());
    if (exists) {
      setErrorText(`Failed to add: '${exists.name}' is already on this farm team.`);
      return;
    }

    const newStaff: Collaborator = {
      id: "collab-" + Math.random().toString(36).substring(2, 9),
      email: inviteEmail.trim().toLowerCase(),
      name: inviteName.trim(),
      role: inviteRole,
      farmId: farm.id,
      joinedAt: new Date().toISOString()
    };

    onAddCollaborator(newStaff);
    setInviteEmail('');
    setInviteName('');
    setInviteRole('collaborator');
    setSuccessText(`Staff member '${newStaff.name}' was added under agricultural farm ID [${farm.id}].`);
    setTimeout(() => setSuccessText(''), 4000);
  };

  return (
    <div className="space-y-6" id="settings-view-root">
      {/* Top Profile Roster Banner */}
      <div className="bg-slate-900 border border-slate-800 p-6 rounded-2xl flex flex-col md:flex-row md:items-center justify-between gap-5" id="settings-banner font">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 bg-gradient-to-tr from-emerald-600 to-emerald-400 rounded-2xl flex items-center justify-center font-bold text-3xl shadow-xl shadow-emerald-950/20">
            🌳
          </div>
          <div>
            <h2 className="text-xl font-bold text-white tracking-tight">{farm.name}</h2>
            <div className="flex flex-wrap items-center gap-2 mt-1.5 text-xs text-slate-400 font-medium">
              <span className="flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5 text-slate-500" /> {farm.location}
              </span>
              <span>&bull;</span>
              <span className="font-mono bg-slate-950 p-1 rounded text-emerald-400 text-[10px] uppercase font-bold tracking-wider">
                Farm ID: {farm.id}
              </span>
            </div>
          </div>
        </div>

        {/* Dynamic connection diagnostic info */}
        <div className="flex items-center gap-3 bg-slate-950/60 border border-slate-850 p-3 rounded-2xl shrink-0" id="sync-quickinfo-board">
          <div className="shrink-0 p-2 rounded-xl bg-slate-900">
            {isOnline ? <Wifi className="w-5 h-5 text-emerald-400" /> : <WifiOff className="w-5 h-5 text-rose-400" />}
          </div>
          <div className="text-right">
            <p className="text-[10px] text-slate-500 font-bold uppercase tracking-wider leading-none">Status</p>
            <p className="text-xs text-slate-350 font-semibold mt-1">
              {isOnline ? 'Online Synced' : 'Running Offline Cache'}
            </p>
          </div>
        </div>
      </div>

      {/* Main Container Layout: Secondary Tab strip */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start" id="settings-panels-grid">
        {/* Sub-menu Navigation Links */}
        <div className="flex flex-col gap-1 md:col-span-3 bg-slate-900 p-3 rounded-2xl border border-slate-800" id="settings-links-drawer">
          <p className="px-3 mb-2 text-[10px] font-bold tracking-widest text-slate-500 uppercase leading-none">Settings Panel</p>
          {[
            { id: 'profile', label: 'Farm Profile', icon: Building2 },
            { id: 'units', label: 'Unit Preferences', icon: Sliders },
            { id: 'staff', label: 'Staff & Roles', icon: Users },
            { id: 'sync', label: 'Pasture Sync Logs', icon: RefreshCw },
          ].map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                id={`settings-tab-btn-${item.id}`}
                onClick={() => {
                  setActiveTab(item.id as any);
                  setErrorText('');
                  setSuccessText('');
                }}
                className={`py-2.5 px-3 rounded-xl text-left border text-xs font-semibold flex items-center gap-2.5 transition-all cursor-pointer ${
                  isActive 
                    ? 'text-white bg-slate-800/40 border-slate-700 shadow-inner' 
                    : 'text-slate-400 hover:text-white hover:bg-slate-800/20 border-transparent'
                }`}
              >
                <Icon className={`w-4 h-4 ${isActive ? 'text-emerald-400' : 'text-slate-400'}`} />
                {item.label}
              </button>
            );
          })}
        </div>

        {/* Interactive View Column Panel */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl md:col-span-9 p-6 min-h-[350px]" id="settings-content-slate">
          
          {/* Diagnostic status alerts */}
          {(errorText || successText) && (
            <div className="mb-5" id="settings-view-system-alerts">
              {errorText && (
                <div className="p-3 bg-rose-500/10 border border-rose-500/20 text-rose-450 text-xs rounded-xl font-medium flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0" /> {errorText}
                </div>
              )}
              {successText && (
                <div className="p-3 bg-emerald-500/10 border border-emerald-500/20 text-[#10b981] text-xs rounded-xl font-medium flex items-center gap-2">
                  <Check className="w-4 h-4 shrink-0" /> {successText}
                </div>
              )}
            </div>
          )}

          {/* TAB 1: Farm profile form */}
          {activeTab === 'profile' && (
            <div className="space-y-4" id="settings-content-profile">
              <div>
                <h3 className="text-sm font-bold text-white uppercase tracking-wider mb-1">Rural Farm Profile Coordinates</h3>
                <p className="text-xs text-slate-400 mt-0.5">Define corporate coordinates, registered title and location logs.</p>
              </div>

              <form onSubmit={handleProfileSave} className="space-y-4 pt-4" id="farm-profile-form">
                <div>
                  <label className="text-xs text-slate-400 font-bold uppercase tracking-wider block mb-1.5">Registered Farm Title</label>
                  <input
                    type="text"
                    required
                    id="input-farm-name"
                    value={farmName}
                    onChange={(e) => setFarmName(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-850 rounded-xl text-xs text-white font-medium focus:outline-none focus:border-emerald-500 font-sans"
                  />
                </div>

                <div>
                  <label className="text-xs text-slate-400 font-bold uppercase tracking-wider block mb-1.5">Registered Grazing Location</label>
                  <input
                    type="text"
                    required
                    id="input-farm-location"
                    value={farmLocation}
                    onChange={(e) => setFarmLocation(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-850 rounded-xl text-xs text-white font-medium focus:outline-none focus:border-emerald-500"
                  />
                </div>

                <div className="pt-4 border-t border-slate-800">
                  <button
                    type="submit"
                    id="save-farm-profile-btn"
                    className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs rounded-xl transition-all shadow cursor-pointer"
                  >
                    Save Changes
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* TAB 2: Measurement Metric Unit preferences */}
          {activeTab === 'units' && (
            <div className="space-y-4" id="settings-content-units">
              <div>
                <h3 className="text-sm font-bold text-white uppercase tracking-wider mb-1">Standard Unit Preferences</h3>
                <p className="text-xs text-slate-400 mt-0.5">Select localization parameters, legal currencies and weights formats.</p>
              </div>

              <form onSubmit={handlePreferencesSave} className="space-y-4 pt-4" id="farm-preferences-form">
                {/* Weight Format */}
                <div>
                  <label className="text-xs text-slate-400 font-bold uppercase tracking-wider block mb-1.5">Weight Units</label>
                  <select
                    value={prefWeight}
                    id="pref-weight-unit"
                    onChange={(e) => setPrefWeight(e.target.value as any)}
                    className="bg-slate-950 border border-slate-850 rounded-xl text-xs px-3 py-2 text-slate-300 w-full focus:outline-none focus:border-emerald-500 cursor-pointer"
                  >
                    <option value="kg">Kilograms (kg) - Metric standard</option>
                    <option value="lbs">Pounds (lbs) - Imperial standard</option>
                  </select>
                </div>

                {/* Currency format */}
                <div>
                  <label className="text-xs text-slate-400 font-bold uppercase tracking-wider block mb-1.5">Enterprise Currency Marker</label>
                  <select
                    value={prefCurrency}
                    id="pref-currency-unit"
                    onChange={(e) => setPrefCurrency(e.target.value)}
                    className="bg-slate-950 border border-slate-850 rounded-xl text-xs px-3 py-2 text-slate-300 w-full focus:outline-none focus:border-emerald-500 cursor-pointer"
                  >
                    <option value="$">United States Dollar ($) - USD</option>
                    <option value="€">Euro (€) - EUR</option>
                    <option value="£">Pound Sterling (£) - GBP</option>
                    <option value="ZAR">South African Rand (R) - ZAR</option>
                    <option value="KSh">Kenyan Shilling (KSh) - KES</option>
                  </select>
                </div>

                {/* Date Format */}
                <div>
                  <label className="text-xs text-slate-400 font-bold uppercase tracking-wider block mb-1.5">Standard Date display Format</label>
                  <select
                    value={prefDate}
                    id="pref-date-format"
                    onChange={(e) => setPrefDate(e.target.value as any)}
                    className="bg-slate-950 border border-slate-850 rounded-xl text-xs px-3 py-2 text-slate-300 w-full focus:outline-none focus:border-emerald-500 cursor-pointer"
                  >
                    <option value="YYYY-MM-DD">Standard ISO (YYYY-MM-DD)</option>
                    <option value="DD/MM/YYYY">Commonwealth (DD/MM/YYYY)</option>
                    <option value="MM/DD/YYYY">North American (MM/DD/YYYY)</option>
                  </select>
                </div>

                <div className="pt-4 border-t border-slate-800">
                  <button
                    type="submit"
                    id="save-preferences-btn"
                    className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs rounded-xl transition-all shadow cursor-pointer"
                  >
                    Save Preferences
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* TAB 3: Staff and role based safety authorization */}
          {activeTab === 'staff' && (
            <div className="space-y-5" id="settings-content-staff">
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <div>
                  <h3 className="text-sm font-bold text-white uppercase tracking-wider mb-1">Roster Staff Authorization Directory</h3>
                  <p className="text-xs text-slate-400 mt-0.5">Collaborate safely by assigning roles and email access controls.</p>
                </div>
                <span className="bg-slate-950 px-2 py-1 border border-slate-850 rounded-lg text-slate-400 text-[10px] font-mono font-bold leading-none">
                  Logged in: {currentUser.role.toUpperCase()}
                </span>
              </div>

              {/* Add collaborator invitation block: Admin ONLY check! */}
              {isAdmin ? (
                <div className="p-4 bg-slate-950/45 border border-slate-850 rounded-xl space-y-3" id="admin-invite-staff-box">
                  <h4 className="text-xs font-bold text-white uppercase tracking-wider flex items-center gap-1">
                    <PlusCircle className="w-4 h-4 text-emerald-400" /> Authorized - Add pasturage collaborator
                  </h4>
                  
                  <form onSubmit={handleAddStaffSubmit} className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end" id="invite-staff-form">
                    <div className="col-span-12 md:col-span-4">
                      <label className="text-[10px] text-slate-500 font-bold uppercase block mb-1">Teammate Full Name</label>
                      <input
                        type="text"
                        required
                        placeholder="e.g. John Dewa"
                        id="staff-invite-name"
                        value={inviteName}
                        onChange={(e) => setInviteName(e.target.value)}
                        className="w-full px-2.5 py-1.5 bg-slate-900 border border-slate-800 rounded-lg text-xs focus:ring-1 focus:ring-emerald-500 focus:outline-none"
                      />
                    </div>

                    <div className="col-span-12 md:col-span-4">
                      <label className="text-[10px] text-slate-500 font-bold uppercase block mb-1">Electronic Mail Address</label>
                      <input
                        type="email"
                        required
                        placeholder="co-operator@ranch.com"
                        id="staff-invite-email"
                        value={inviteEmail}
                        onChange={(e) => setInviteEmail(e.target.value)}
                        className="w-full px-2.5 py-1.5 bg-slate-900 border border-slate-800 rounded-lg text-xs font-mono font-medium focus:ring-1 focus:ring-emerald-500 focus:outline-none"
                      />
                    </div>

                    <div className="col-span-12 md:col-span-3">
                      <label className="text-[10px] text-slate-500 font-bold uppercase block mb-1">Access Control Role</label>
                      <select
                        value={inviteRole}
                        id="staff-invite-role"
                        onChange={(e) => setInviteRole(e.target.value as any)}
                        className="w-full px-2.5 py-1.5 bg-slate-900 border border-slate-800 rounded-lg text-xs text-slate-300 focus:outline-none cursor-pointer"
                      >
                        <option value="collaborator">Collaborator CRUD</option>
                        <option value="admin">Admin Root Control</option>
                      </select>
                    </div>

                    <div className="col-span-12 md:col-span-1 w-full">
                      <button
                        type="submit"
                        id="unleash-add-collaborator-btn"
                        className="py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg flex items-center justify-center w-full shadow cursor-pointer font-bold text-xs"
                        title="Authorize member"
                      >
                        Add
                      </button>
                    </div>
                  </form>
                </div>
              ) : (
                <div className="p-4 bg-amber-500/10 border border-amber-500/20 text-amber-400 text-xs rounded-xl flex items-center gap-2" id="unauthorized-invite-warning">
                  <Shield className="w-5 h-5 shrink-0 text-amber-400" />
                  <div>
                    <p className="font-bold">Privilege constraint active.</p>
                    <p className="mt-0.5 text-slate-400 text-[11px]">The admin (Caleb Chidakwa) is the only user allowed to manage staff roster invitations under Farm ID [{farm.id}].</p>
                  </div>
                </div>
              )}

              {/* Teammates interactive directory */}
              <div className="space-y-3 pt-3" id="active-staff-list-element">
                <p className="text-[10px] text-slate-500 font-bold tracking-wider uppercase">Active Authorized Team Members ({collaborators.length})</p>
                <div className="divide-y divide-slate-800 border border-slate-800 rounded-xl overflow-hidden" id="staff-roster-rows">
                  {collaborators.map((worker) => (
                    <div 
                      key={worker.id} 
                      className="p-3.5 bg-slate-950/40 flex items-center justify-between gap-3 hover:bg-slate-850/20 transition-colors"
                      id={`staff-card-row-${worker.id}`}
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-slate-800 flex items-center justify-center text-slate-300 border border-slate-700 text-xs font-bold leading-none select-none">
                          {worker.name.charAt(0)}
                        </div>
                        <div>
                          <h5 className="text-xs font-semibold text-white flex items-center gap-2">
                            {worker.name}
                            {worker.email.toLowerCase() === currentUser.email.toLowerCase() && (
                              <span className="text-[9px] font-bold bg-slate-800 px-1 py-0.5 rounded border border-slate-700 text-emerald-400 uppercase font-mono leading-none">Me</span>
                            )}
                          </h5>
                          <p className="text-[10px] text-slate-400 font-mono mt-0.5">{worker.email}</p>
                        </div>
                      </div>

                      <div className="flex items-center gap-3 shrink-0">
                        {/* Access pill signet */}
                        <span className={`px-2 py-0.5 text-[9px] font-bold uppercase rounded-lg border ${
                          worker.role === 'admin' 
                            ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/10' 
                            : 'bg-slate-800 text-slate-400 border-slate-700'
                        }`}>
                          {worker.role}
                        </span>

                        {/* Revoke control icon (Admin exclusive, cannot delete static self) */}
                        {isAdmin && worker.email.toLowerCase() !== currentUser.email.toLowerCase() && (
                          <div className="flex items-center gap-1.5 h-7">
                            {confirmDeleteId === worker.id ? (
                              <div className="flex items-center gap-1 animate-fade-in" id={`confirm-actions-${worker.id}`}>
                                <button
                                  onClick={() => {
                                    onDeleteCollaborator(worker.id);
                                    setConfirmDeleteId(null);
                                    setSuccessText(`Teammate '${worker.name}' has been successfully removed.`);
                                    setTimeout(() => setSuccessText(''), 3000);
                                  }}
                                  id={`confirm-delete-yes-${worker.id}`}
                                  className="px-2 py-1 bg-rose-600 hover:bg-rose-500 text-white font-bold text-[9px] rounded border border-rose-550 transition-all cursor-pointer uppercase tracking-wider"
                                >
                                  Delete
                                </button>
                                <button
                                  onClick={() => setConfirmDeleteId(null)}
                                  id={`confirm-delete-cancel-${worker.id}`}
                                  className="px-2 py-1 bg-slate-800 hover:bg-slate-700 text-slate-350 font-bold text-[9px] rounded border border-slate-705 transition-all cursor-pointer uppercase tracking-wider"
                                >
                                  Cancel
                                </button>
                              </div>
                            ) : (
                              <button
                                onClick={() => setConfirmDeleteId(worker.id)}
                                id={`revoke-staff-btn-${worker.id}`}
                                className="p-1 px-2 hover:bg-rose-500/10 rounded group border border-transparent hover:border-rose-500/15 text-slate-500 hover:text-rose-400 transition-all cursor-pointer"
                                title="Revoke active logins"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: Queue Sync Status offline logger */}
          {activeTab === 'sync' && (
            <div className="space-y-4" id="settings-content-sync">
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <div>
                  <h3 className="text-sm font-bold text-white uppercase tracking-wider mb-1">Pasture Database Sync Monitor</h3>
                  <p className="text-xs text-slate-400 mt-0.5">Assuring peace of mind for livestock tracking in areas without internet connectivity.</p>
                </div>
                <button
                  onClick={onSyncNow}
                  id="settings-trigger-sync-now-btn"
                  className="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs rounded-xl flex items-center gap-1 shadow-lg cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" /> Sync Now
                </button>
              </div>

              {/* Time record and counters stats */}
              <div className="grid grid-cols-2 gap-4 text-xs font-semibold pt-2" id="sync-stats-subgrid">
                <div className="p-4 bg-slate-950/45 border border-slate-850 rounded-xl">
                  <span className="text-slate-500 text-[10px] font-bold uppercase tracking-wider block mb-1">Queue Status</span>
                  {syncQueue.length === 0 ? (
                    <span className="text-emerald-400 text-xs font-semibold flex items-center gap-1 mt-1">
                      👍 All records clean (Cloud synced)
                    </span>
                  ) : (
                    <span className="text-amber-400 text-xs font-bold animate-pulse inline-block mt-1">
                      🛑 {syncQueue.length} Mutation ledger{syncQueue.length > 1 ? 's' : ''} queued offline
                    </span>
                  )}
                </div>

                <div className="p-4 bg-slate-950/45 border border-slate-850 rounded-xl font-mono">
                  <span className="text-slate-500 text-[10px] font-bold block uppercase tracking-wider mb-1">Last Sync Timestamp</span>
                  <p className="text-slate-200 mt-1">{new Date(lastSynced).toLocaleString()}</p>
                </div>
              </div>

              {/* Sync queue items audit trace lists */}
              <div className="space-y-3 pt-2" id="offline-queue-tracer">
                <p className="text-[10px] text-slate-500 font-bold uppercase tracking-wider leading-none">Deferred Offline Synced Queue Items</p>
                {syncQueue.length === 0 ? (
                  <div className="py-12 border border-slate-850 bg-slate-950/20 text-center rounded-xl text-xs text-slate-500 font-medium">
                    Offline Sync Queue is empty. Local cached reads are fully synced with Cloud server.
                  </div>
                ) : (
                  <div className="space-y-2 border border-slate-800 bg-slate-950/50 p-3 rounded-xl max-h-56 overflow-y-auto font-mono text-[10px]" id="local-sync-queue-rows">
                    {syncQueue.map((item) => (
                      <div key={item.id} className="p-2 border border-slate-850/60 bg-slate-900 rounded-lg flex items-center justify-between gap-3 text-slate-350">
                        <div className="flex items-center gap-2">
                          <span className={`px-1.5 py-0.5 font-bold uppercase text-[8px] rounded ${
                            item.action === 'insert' ? 'bg-emerald-500/10 text-emerald-400' :
                            item.action === 'update' ? 'bg-blue-500/10 text-blue-400' : 'bg-rose-500/10 text-rose-450'
                          }`}>
                            {item.action}
                          </span>
                          <span className="text-slate-200 font-bold">{item.collection.toUpperCase()}</span>
                          <span className="text-slate-500 truncate w-32 md:w-56 leading-none block">
                            Name/ID: {item.data.name || item.data.description || item.data.id}
                          </span>
                        </div>
                        <span className="text-slate-500 text-[9px] font-semibold">{new Date(item.timestamp).toLocaleTimeString()}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Database Maintenance Hard Reset Option */}
              <div className="pt-6 border-t border-slate-800/80 mt-6" id="settings-db-maintenance">
                <h4 className="text-xs font-bold text-red-400 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                  <AlertTriangle className="w-3.5 h-3.5 text-red-500" /> Database Maintenance
                </h4>
                <div className="p-4 bg-red-500/5 border border-red-500/10 rounded-xl flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div className="space-y-1">
                    <p className="text-xs font-semibold text-slate-200">Reset Local & Cache Storage</p>
                    <p className="text-[11px] text-slate-400 max-w-md">Wipe all local cattle records and expenses log events to instantly clear any temporary test entries and start with a completely fresh database.</p>
                  </div>
                  {confirmWipe ? (
                    <div className="flex items-center gap-2 animate-fade-in" id="db-wipe-confirm-block">
                      <span className="text-red-405 font-bold text-xs">Are you sure?</span>
                      <button
                        onClick={() => {
                          onResetDatabase();
                          setConfirmWipe(false);
                          setSuccessText("Database records have been successfully wiped.");
                          setTimeout(() => setSuccessText(''), 3000);
                        }}
                        id="settings-trigger-db-wipe-confirm-btn"
                        className="px-3 py-1.5 bg-red-600 hover:bg-red-500 text-white font-bold text-xs rounded-lg transition-all cursor-pointer"
                      >
                        Yes, Wipe
                      </button>
                      <button
                        onClick={() => setConfirmWipe(false)}
                        id="settings-trigger-db-wipe-cancel-btn"
                        className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-xs rounded-lg border border-slate-700 transition-all cursor-pointer"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <button
                      onClick={() => setConfirmWipe(true)}
                      id="settings-trigger-db-wipe-btn"
                      className="px-3.5 py-1.5 bg-red-950/40 hover:bg-red-900/40 text-red-400 font-bold text-xs rounded-lg border border-red-500/30 hover:border-red-500/50 transition-all cursor-pointer whitespace-nowrap"
                    >
                      Clear Database
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}

        </div>
      </div>
    </div>
  );
}
