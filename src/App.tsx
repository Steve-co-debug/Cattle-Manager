import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { RefreshCw, Menu } from 'lucide-react';
import Sidebar from './components/Sidebar';
import DashboardView from './components/DashboardView';
import HerdView from './components/HerdView';
import ExpensesView from './components/ExpensesView';
import SettingsView from './components/SettingsView';
import AuthView from './components/AuthView';

import { Cattle, Transaction, Collaborator, Farm, SyncQueueItem } from './types';
import { LocalDbService } from './lib/localDb';
import { isFirebaseActive, auth, db } from './lib/firebase';
import { onAuthStateChanged, signOut } from 'firebase/auth';
import { 
  collection, 
  query, 
  where, 
  onSnapshot, 
  doc, 
  setDoc, 
  deleteDoc, 
  getDoc 
} from 'firebase/firestore';

export default function App() {
  // Navigation Routing State
  const [currentTab, setCurrentTab] = useState<string>('dashboard');
  const [isSidebarOpen, setIsSidebarOpen] = useState<boolean>(false);

  // Database core state
  const [cattle, setCattle] = useState<Cattle[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [collaborators, setCollaborators] = useState<Collaborator[]>([]);
  const [farm, setFarm] = useState<Farm>({
    id: "farm-707",
    name: "Green Valley Ranch",
    location: "Midlands, Zimbabwe",
    ownerId: "admin-1",
    currency: "$",
    weightUnit: "kg",
    dateFormat: "YYYY-MM-DD"
  });

  // Offline Synchronization states
  const [isOnline, setIsOnline] = useState<boolean>(true);
  const [syncQueue, setSyncQueue] = useState<SyncQueueItem[]>([]);
  const [lastSynced, setLastSynced] = useState<string>(new Date().toISOString());
  const [isSyncing, setIsSyncing] = useState<boolean>(false);

  // Active user credentials (initially null on first run)
  const [currentUser, setCurrentUser] = useState<Collaborator | null>(() => {
    const cached = localStorage.getItem('cm_auth_user');
    if (cached) {
      try {
        return JSON.parse(cached);
      } catch {
        return null;
      }
    }
    return null;
  });

  // Modal open controllers across views
  const [isAddCattleOpen, setIsAddCattleOpen] = useState<boolean>(false);
  const [isAddTransactionOpen, setIsAddTransactionOpen] = useState<boolean>(false);

  // Load database files on mount
  useEffect(() => {
    // Read from Indexed/LocalStorage via LocalDbService
    setCattle(LocalDbService.getCattle());
    setTransactions(LocalDbService.getTransactions());
    setCollaborators(LocalDbService.getCollaborators());
    setFarm(LocalDbService.getFarm());
    setSyncQueue(LocalDbService.getSyncQueue());
    setLastSynced(LocalDbService.getLastSynced());

    // Pull Simulated Online status from session memory
    const cachedNetwork = sessionStorage.getItem('cm_network_status');
    if (cachedNetwork === 'offline') {
      setIsOnline(false);
    } else {
      setIsOnline(true);
      sessionStorage.setItem('cm_network_status', 'online');
    }

    // Connect real Firebase authentication state changes
    if (isFirebaseActive && auth) {
      const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
        if (firebaseUser) {
          try {
            // Fetch real collaborator data if exists, otherwise seed
            const collabRef = doc(db, 'collaborators', firebaseUser.uid);
            const collabSnap = await getDoc(collabRef);
            let collab: Collaborator;
            if (collabSnap.exists()) {
              collab = collabSnap.data() as Collaborator;
            } else {
              collab = {
                id: firebaseUser.uid,
                email: firebaseUser.email || "",
                name: firebaseUser.displayName || firebaseUser.email?.split('@')[0] || "Staff Member",
                role: "admin",
                farmId: "farm-707",
                joinedAt: firebaseUser.metadata.creationTime || new Date().toISOString()
              };
              await setDoc(collabRef, collab);
            }

            // Seed farm if not exists
            const farmRef = doc(db, 'farms', collab.farmId);
            const farmSnap = await getDoc(farmRef);
            if (!farmSnap.exists()) {
              const seedFarm: Farm = {
                id: collab.farmId,
                name: "Green Valley Ranch",
                location: "Midlands, Zimbabwe",
                ownerId: firebaseUser.uid,
                currency: "$",
                weightUnit: "kg",
                dateFormat: "YYYY-MM-DD"
              };
              await setDoc(farmRef, seedFarm);
            }

            setCurrentUser(collab);
            localStorage.setItem('cm_auth_user', JSON.stringify(collab));
          } catch (error) {
            console.error("Error signing in / seeding user:", error);
            const collab: Collaborator = {
              id: firebaseUser.uid,
              email: firebaseUser.email || "",
              name: firebaseUser.displayName || firebaseUser.email?.split('@')[0] || "Staff Member",
              role: "admin",
              farmId: "farm-707",
              joinedAt: firebaseUser.metadata.creationTime || new Date().toISOString()
            };
            setCurrentUser(collab);
            localStorage.setItem('cm_auth_user', JSON.stringify(collab));
          }
        } else {
          // If signed out from Google/Firebase, clear local cache too (unless it's a simulated offline user)
          const loggedUser = localStorage.getItem('cm_auth_user');
          if (loggedUser) {
            try {
              const parsed = JSON.parse(loggedUser);
              if (!parsed.id.startsWith('local-') && parsed.id !== 'demo-guest' && !parsed.id.startsWith('google-mock-')) {
                setCurrentUser(null);
                localStorage.removeItem('cm_auth_user');
              }
            } catch {
              setCurrentUser(null);
              localStorage.removeItem('cm_auth_user');
            }
          }
        }
      });
      return () => unsubscribe();
    }
  }, []);

  // Real-time Firestore subscriptions
  useEffect(() => {
    if (!isFirebaseActive || !db || !currentUser || !farm?.id || !isOnline) return;

    // 1. Listen to Farm
    const farmRef = doc(db, 'farms', farm.id);
    const unsubscribeFarm = onSnapshot(farmRef, (snapshot) => {
      if (snapshot.exists()) {
        setFarm(snapshot.data() as Farm);
      }
    });

    // 2. Listen to Cattle
    const cattleQuery = query(collection(db, 'cattle'), where('farmId', '==', farm.id));
    const unsubscribeCattle = onSnapshot(cattleQuery, (snapshot) => {
      const list = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Cattle));
      setCattle(list);
      localStorage.setItem('cm_cattle', JSON.stringify(list));
    }, (err) => console.error("Cattle subscription error:", err));

    // 3. Listen to Transactions
    const transQuery = query(collection(db, 'transactions'), where('farmId', '==', farm.id));
    const unsubscribeTrans = onSnapshot(transQuery, (snapshot) => {
      const list = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Transaction));
      setTransactions(list);
      localStorage.setItem('cm_transactions', JSON.stringify(list));
    }, (err) => console.error("Transactions subscription error:", err));

    // 4. Listen to Collaborators
    const collabQuery = query(collection(db, 'collaborators'), where('farmId', '==', farm.id));
    const unsubscribeCollab = onSnapshot(collabQuery, (snapshot) => {
      const list = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Collaborator));
      setCollaborators(list);
      localStorage.setItem('cm_collaborators', JSON.stringify(list));
    }, (err) => console.error("Collaborators subscription error:", err));

    return () => {
      unsubscribeFarm();
      unsubscribeCattle();
      unsubscribeTrans();
      unsubscribeCollab();
    };
  }, [currentUser?.id, farm?.id, isOnline]);

  // Sync actions reconciliations (Enforce records appear instantly)
  const refreshDbState = () => {
    setCattle(LocalDbService.getCattle());
    setTransactions(LocalDbService.getTransactions());
    setCollaborators(LocalDbService.getCollaborators());
    setFarm(LocalDbService.getFarm());
    setSyncQueue(LocalDbService.getSyncQueue());
    setLastSynced(LocalDbService.getLastSynced());
  };

  // Switch physical Online network switch simulations
  const handleToggleOnlineStatus = () => {
    const nextStatus = !isOnline;
    setIsOnline(nextStatus);
    sessionStorage.setItem('cm_network_status', nextStatus ? 'online' : 'offline');

    if (nextStatus) {
      // Re-connecting online! Flush/Reconcile the offline cue
      handleTriggerFullSync();
    }
  };

  // Handle Full Manual Trigger sync operation
  const handleTriggerFullSync = async () => {
    setIsSyncing(true);
    
    if (isFirebaseActive && db) {
      try {
        const queue = LocalDbService.getSyncQueue();
        for (const item of queue) {
          const { action, collection: collName, data } = item;
          
          if (action === 'delete') {
            await deleteDoc(doc(db, collName, data.id));
          } else {
            const cleanData = JSON.parse(JSON.stringify(data));
            await setDoc(doc(db, collName, data.id), cleanData);
          }
        }
      } catch (error) {
        console.error("Error syncing queue to Firestore:", error);
      }
    }

    // Simulate satellite communication delays
    setTimeout(() => {
      LocalDbService.markSynced();
      setIsSyncing(false);
      refreshDbState();
    }, 1500);
  };

  // --- Cattle Directory Operations ---
  const handleSaveCattle = async (animal: Cattle) => {
    if (isFirebaseActive && db && isOnline) {
      try {
        animal.lastUpdated = new Date().toISOString();
        if (!animal.offspringTags) animal.offspringTags = [];

        // Update mother relations in Firestore
        if (animal.motherTag) {
          const mother = cattle.find(c => c.tagNo.toLowerCase() === animal.motherTag?.toLowerCase());
          if (mother) {
            const updatedOffspring = mother.offspringTags ? [...mother.offspringTags] : [];
            if (!updatedOffspring.includes(animal.tagNo)) {
              updatedOffspring.push(animal.tagNo);
              await setDoc(doc(db, 'cattle', mother.id), {
                ...mother,
                offspringTags: updatedOffspring,
                lastUpdated: new Date().toISOString()
              });
            }
          }
        }

        // Back-check offspring relations
        const currentOffspringTags = [...animal.offspringTags];
        cattle.forEach(c => {
          if (c.motherTag && c.motherTag.toLowerCase() === animal.tagNo.toLowerCase()) {
            if (!currentOffspringTags.includes(c.tagNo)) {
              currentOffspringTags.push(c.tagNo);
            }
          }
        });
        animal.offspringTags = currentOffspringTags;

        const docRef = doc(db, 'cattle', animal.id);
        const cleanData = JSON.parse(JSON.stringify(animal));
        await setDoc(docRef, cleanData);
      } catch (error) {
        console.error("Error saving cattle to Firestore:", error);
      }
    } else {
      const updated = LocalDbService.saveCattle(animal);
      setCattle(updated);
      setSyncQueue(LocalDbService.getSyncQueue());
      setLastSynced(LocalDbService.getLastSynced());
    }
  };

  const handleDeleteCattle = async (id: string) => {
    if (isFirebaseActive && db && isOnline) {
      try {
        const target = cattle.find(c => c.id === id);
        if (target) {
          if (target.motherTag) {
            const mother = cattle.find(c => c.tagNo.toLowerCase() === target.motherTag?.toLowerCase());
            if (mother && mother.offspringTags) {
              const updatedOffspring = mother.offspringTags.filter(t => t.toLowerCase() !== target.tagNo.toLowerCase());
              await setDoc(doc(db, 'cattle', mother.id), {
                ...mother,
                offspringTags: updatedOffspring,
                lastUpdated: new Date().toISOString()
              });
            }
          }

          for (const c of cattle) {
            if (c.motherTag && c.motherTag.toLowerCase() === target.tagNo.toLowerCase()) {
              await setDoc(doc(db, 'cattle', c.id), {
                ...c,
                motherTag: "",
                lastUpdated: new Date().toISOString()
              });
            }
          }
        }

        const docRef = doc(db, 'cattle', id);
        await deleteDoc(docRef);
      } catch (error) {
        console.error("Error deleting cattle from Firestore:", error);
      }
    } else {
      const updated = LocalDbService.deleteCattle(id);
      setCattle(updated);
      setSyncQueue(LocalDbService.getSyncQueue());
      setLastSynced(LocalDbService.getLastSynced());
    }
  };

  // --- Transactions Operations ---
  const handleSaveTransaction = async (tx: Transaction) => {
    if (isFirebaseActive && db && isOnline) {
      try {
        tx.lastUpdated = new Date().toISOString();
        const docRef = doc(db, 'transactions', tx.id);
        const cleanData = JSON.parse(JSON.stringify(tx));
        await setDoc(docRef, cleanData);
      } catch (error) {
        console.error("Error saving transaction to Firestore:", error);
      }
    } else {
      const updated = LocalDbService.saveTransaction(tx);
      setTransactions(updated);
      setSyncQueue(LocalDbService.getSyncQueue());
      setLastSynced(LocalDbService.getLastSynced());
    }
  };

  const handleDeleteTransaction = async (id: string) => {
    if (isFirebaseActive && db && isOnline) {
      try {
        const docRef = doc(db, 'transactions', id);
        await deleteDoc(docRef);
      } catch (error) {
        console.error("Error deleting transaction from Firestore:", error);
      }
    } else {
      const updated = LocalDbService.deleteTransaction(id);
      setTransactions(updated);
      setSyncQueue(LocalDbService.getSyncQueue());
      setLastSynced(LocalDbService.getLastSynced());
    }
  };

  // --- Farm Preferences Mutations ---
  const handleUpdateFarm = async (updatedFarm: Farm) => {
    if (isFirebaseActive && db && isOnline) {
      try {
        const docRef = doc(db, 'farms', updatedFarm.id);
        const cleanData = JSON.parse(JSON.stringify(updatedFarm));
        await setDoc(docRef, cleanData);
      } catch (error) {
        console.error("Error updating farm in Firestore:", error);
      }
    } else {
      const updated = LocalDbService.saveFarm(updatedFarm);
      setFarm(updated);
      setSyncQueue(LocalDbService.getSyncQueue());
      setLastSynced(LocalDbService.getLastSynced());
    }
  };

  // --- Staff Collaboration Panel Operations ---
  const handleAddCollaborator = async (staff: Collaborator) => {
    if (isFirebaseActive && db && isOnline) {
      try {
        const docRef = doc(db, 'collaborators', staff.id);
        const cleanData = JSON.parse(JSON.stringify(staff));
        await setDoc(docRef, cleanData);
      } catch (error) {
        console.error("Error adding collaborator to Firestore:", error);
      }
    } else {
      const updated = LocalDbService.saveCollaborator(staff);
      setCollaborators(updated);
      setSyncQueue(LocalDbService.getSyncQueue());
      setLastSynced(LocalDbService.getLastSynced());
    }
  };

  const handleDeleteCollaborator = async (id: string) => {
    if (isFirebaseActive && db && isOnline) {
      try {
        const docRef = doc(db, 'collaborators', id);
        await deleteDoc(docRef);
      } catch (error) {
        console.error("Error deleting collaborator from Firestore:", error);
      }
    } else {
      const updated = LocalDbService.deleteCollaborator(id);
      setCollaborators(updated);
      setSyncQueue(LocalDbService.getSyncQueue());
      setLastSynced(LocalDbService.getLastSynced());
    }
  };

  const handleResetDatabase = () => {
    LocalDbService.clearAllUserData();
    refreshDbState();
  };

  const handleLoginSuccess = (user: Collaborator) => {
    setCurrentUser(user);
    localStorage.setItem('cm_auth_user', JSON.stringify(user));
  };

  const handleLogout = async () => {
    localStorage.removeItem('cm_auth_user');
    setCurrentUser(null);
    if (isFirebaseActive && auth) {
      try {
        await signOut(auth);
      } catch (err) {
        console.error('Firebase Auth signout exception:', err);
      }
    }
  };

  if (!currentUser) {
    return <AuthView onLoginSuccess={handleLoginSuccess} />;
  }

  return (
    <div className="flex bg-[#070b14] h-screen h-[-webkit-fill-available] text-slate-100 overflow-hidden font-sans antialiased select-none" id="app-viewport">
      
      {/* Dynamic Sync state progress spinner overlay */}
      <AnimatePresence>
        {isSyncing && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-slate-950/75 backdrop-blur-sm flex items-center justify-center z-[100]"
            id="sync-reconcilation-block"
          >
            <div className="bg-slate-900 border border-slate-800 p-8 rounded-2xl flex flex-col items-center gap-4 text-center shadow-2xl max-w-sm">
              <RefreshCw className="w-10 h-10 text-emerald-400 animate-spin" />
              <div>
                <h4 className="font-bold text-white text-base">Reconciling Pasture Logs</h4>
                <p className="text-xs text-slate-400 mt-1">Uploading offline mutations queue and downloading herd credentials securely.</p>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Renders Sidebar */}
      <Sidebar
        currentTab={currentTab}
        setCurrentTab={setCurrentTab}
        farmName={farm.name}
        currentUser={currentUser}
        isOnline={isOnline}
        toggleOnlineStatus={handleToggleOnlineStatus}
        syncQueueCount={syncQueue.length}
        isOpen={isSidebarOpen}
        onClose={() => setIsSidebarOpen(false)}
        onLogout={handleLogout}
      />

      {/* Main Column Pane for header + scroll content */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden h-screen h-[-webkit-fill-available]" id="main-frame-pane">
        
        {/* Mobile/Tablet Header with Menu Trigger */}
        <header className="lg:hidden bg-[#0f172a] border-b border-slate-800 px-5 py-4 flex items-center justify-between shrink-0" id="mobile-top-header">
          <button
            onClick={() => setIsSidebarOpen(true)}
            id="mobile-menu-trigger-btn"
            className="p-1 px-2.5 hover:bg-slate-800 rounded-lg text-slate-400 hover:text-white transition-all cursor-pointer flex items-center justify-center border border-transparent hover:border-slate-700"
            title="Open management menu"
          >
            <Menu className="w-5 h-5 text-slate-350" />
          </button>
          
          <div className="flex items-center gap-2">
            <span className="text-sm font-semibold tracking-tight text-white">{farm.name}</span>
          </div>

          <div className="flex items-center gap-1.5 bg-slate-900/80 px-2.5 py-1 rounded-lg border border-slate-800">
            <span className={`w-1.5 h-1.5 rounded-full ${isOnline ? 'bg-emerald-450' : 'bg-rose-450 animate-pulse'}`}></span>
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">{isOnline ? 'Online' : 'Offline'}</span>
          </div>
        </header>

        {/* Main Main Scroll Dashboard View Area */}
        <main className="flex-1 overflow-y-auto px-4 py-6 md:px-10 md:py-8 space-y-6 md:space-y-8 select-text relative" id="main-content-canvas">
          
          {/* Connection Loss status alert banner when simulated Pasture offline */}
          {!isOnline && (
            <div className="bg-amber-500/10 border border-amber-500/20 px-5 py-3 rounded-2xl flex items-center justify-between text-xs text-amber-400 gap-3" id="pasture-offline-alert">
              <span className="flex items-center gap-2">
                <span className="w-1.5 h-1.5 bg-amber-450 rounded-full animate-pulse inline-block"></span>
                <strong>Pasturage Offline Mode Active:</strong> Mutations logged now will hold in local cache queue and sync automatically when internet links are recovered.
              </span>
              <button
                onClick={handleToggleOnlineStatus}
                id="reconnect-offline-alert-btn"
                className="px-3 py-1 font-bold text-[10px] uppercase tracking-wide bg-amber-400/10 hover:bg-amber-400/20 rounded border border-amber-400/20 text-amber-400 transition-all cursor-pointer"
              >
                Sync Online
              </button>
            </div>
          )}

          {/* Dynamic View Tab selection and transition animations */}
          <AnimatePresence mode="wait">
            <motion.div
              key={currentTab}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.18, ease: "easeOut" }}
              className="focus:outline-none"
              id={`view-tab-container-${currentTab}`}
            >
              {currentTab === 'dashboard' && (
                <DashboardView
                  cattle={cattle}
                  transactions={transactions}
                  collaborators={collaborators}
                  currency={farm.currency}
                  isOnline={isOnline}
                  onSync={handleTriggerFullSync}
                  lastSynced={lastSynced}
                  setCurrentTab={setCurrentTab}
                  setIsAddCattleOpen={setIsAddCattleOpen}
                  setIsAddTransactionOpen={setIsAddTransactionOpen}
                />
              )}

              {currentTab === 'herd' && (
                <HerdView
                  cattle={cattle}
                  onSaveCattle={handleSaveCattle}
                  onDeleteCattle={handleDeleteCattle}
                  isAddOpen={isAddCattleOpen}
                  setIsAddOpen={setIsAddCattleOpen}
                />
              )}

              {currentTab === 'expenses' && (
                <ExpensesView
                  transactions={transactions}
                  cattle={cattle}
                  collaborators={collaborators}
                  currency={farm.currency}
                  onSaveTransaction={handleSaveTransaction}
                  onDeleteTransaction={handleDeleteTransaction}
                  isAddOpen={isAddTransactionOpen}
                  setIsAddOpen={setIsAddTransactionOpen}
                />
              )}

              {currentTab === 'settings' && (
                <SettingsView
                  farm={farm}
                  onUpdateFarm={handleUpdateFarm}
                  collaborators={collaborators}
                  onAddCollaborator={handleAddCollaborator}
                  onDeleteCollaborator={handleDeleteCollaborator}
                  currentUser={currentUser}
                  isOnline={isOnline}
                  onSyncNow={handleTriggerFullSync}
                  lastSynced={lastSynced}
                  syncQueue={syncQueue}
                  onResetDatabase={handleResetDatabase}
                />
              )}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>
    </div>
  );
}
