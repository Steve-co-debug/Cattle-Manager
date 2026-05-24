import { Cattle, Transaction, Farm, Collaborator, SyncQueueItem, CattleType } from '../types';

// Standard seed data to populate the Cattle Manager on first load with high-fidelity records
const SEED_FARM: Farm = {
  id: "farm-707",
  name: "Green Valley Ranch",
  location: "Midlands, Zimbabwe",
  ownerId: "admin-1",
  currency: "$",
  weightUnit: "kg",
  dateFormat: "YYYY-MM-DD"
};

const SEED_COLLABORATORS: Collaborator[] = [
  {
    id: "admin-1",
    email: "R2420402@students.uz.ac.zw",
    name: "Caleb Chidakwa (Owner)",
    role: "admin",
    farmId: "farm-707",
    joinedAt: "2026-01-10T08:00:00Z"
  }
];

const SEED_CATTLE: Cattle[] = [];

const SEED_TRANSACTIONS: Transaction[] = [];

// Clean up existing dummy data from localStorage if users refresh their browser
try {
  // Check if we already did the pristine clean wipe
  const hasWiped = localStorage.getItem('cm_wiped_v2');
  if (!hasWiped) {
    localStorage.setItem('cm_cattle', '[]');
    localStorage.setItem('cm_transactions', '[]');
    localStorage.setItem('cm_sync_queue', '[]');
    localStorage.setItem('cm_wiped_v2', 'true');
  } else {
    // Standard filtered cleanup for original dummy IDs
    const dummyCattleIds = ["cow-1", "bull-1", "cow-2", "calf-1", "calf-2", "calf-3"];
    const dummyTxIds = ["tx-1", "tx-2", "tx-3", "tx-4", "tx-5", "tx-6", "tx-7"];
    const dummyCollabIds = ["collab-2", "collab-3"];

    const storedCattle = localStorage.getItem('cm_cattle');
    if (storedCattle) {
      const parsed: Cattle[] = JSON.parse(storedCattle);
      const filtered = parsed.filter((c: Cattle) => !dummyCattleIds.includes(c.id));
      localStorage.setItem('cm_cattle', JSON.stringify(filtered));
    }

    const storedTx = localStorage.getItem('cm_transactions');
    if (storedTx) {
      const parsed: Transaction[] = JSON.parse(storedTx);
      const filtered = parsed.filter((t: Transaction) => !dummyTxIds.includes(t.id));
      localStorage.setItem('cm_transactions', JSON.stringify(filtered));
    }

    const storedCollabs = localStorage.getItem('cm_collaborators');
    if (storedCollabs) {
      const parsed: Collaborator[] = JSON.parse(storedCollabs);
      const filtered = parsed.filter((c: Collaborator) => !dummyCollabIds.includes(c.id));
      localStorage.setItem('cm_collaborators', JSON.stringify(filtered));
    }
  }
} catch (e) {
  console.error("Error removing dummy records from local storage:", e);
}

// LocalStorage helpers to simulate complete, lightning-fast database storage
export class LocalDbService {
  private static getStored<T>(key: string, seed: T): T {
    try {
      const data = localStorage.getItem(key);
      if (!data) {
        localStorage.setItem(key, JSON.stringify(seed));
        return seed;
      }
      return JSON.parse(data);
    } catch {
      return seed;
    }
  }

  private static setStored<T>(key: string, value: T): void {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch (e) {
      console.error(`LocalStorage error during set [${key}]:`, e);
    }
  }

  // --- Dynamic Age Calculations ---
  // Calculates exact user friendly age in years, months, days
  public static calculateAge(dobString: string): string {
    if (!dobString) return 'Unknown Age';
    const dob = new Date(dobString);
    const now = new Date();
    if (isNaN(dob.getTime())) return 'Invalid date';

    let years = now.getFullYear() - dob.getFullYear();
    let months = now.getMonth() - dob.getMonth();
    let days = now.getDate() - dob.getDate();

    if (days < 0) {
      months -= 1;
      const prevMonth = new Date(now.getFullYear(), now.getMonth(), 0);
      days += prevMonth.getDate();
    }
    if (months < 0) {
      years -= 1;
      months += 12;
    }

    if (years > 0) {
      return `${years} yr${years > 1 ? 's' : ''} ${months} mo${months > 1 ? 's' : ''}`;
    }
    if (months > 0) {
      return `${months} mo${months > 1 ? 's' : ''} ${days} d${days > 1 ? 's' : ''}`;
    }
    return `${days} day${days !== 1 ? 's' : ''}`;
  }

  // --- System Configuration & Preferences ---
  public static getFarm(): Farm {
    return this.getStored<Farm>('cm_farm', SEED_FARM);
  }

  public static saveFarm(farm: Farm): Farm {
    this.setStored('cm_farm', farm);
    this.addQueueItem('update', 'farms', farm);
    return farm;
  }

  // --- Cattle Collection (Herd Management + Relations Linker) ---
  public static getCattle(): Cattle[] {
    return this.getStored<Cattle[]>('cm_cattle', SEED_CATTLE);
  }

  public static saveCattle(cattle: Cattle): Cattle[] {
    const list = this.getCattle();
    const index = list.findIndex(c => c.id === cattle.id);
    const isNew = index === -1;

    cattle.lastUpdated = new Date().toISOString();
    
    // Auto-link references! Let's update maternal and offspring fields.
    // Ensure offspringTags array exists
    if (!cattle.offspringTags) cattle.offspringTags = [];

    let updatedList = [...list];
    
    if (isNew) {
      updatedList.push(cattle);
    } else {
      updatedList[index] = cattle;
    }

    // Resolve structural modifications:
    // If this calf references a mother, find the mother in the network and append this calf's tag if missing
    if (cattle.motherTag) {
      const motherIndex = updatedList.findIndex(c => c.tagNo.toLowerCase() === cattle.motherTag?.toLowerCase());
      if (motherIndex !== -1) {
        const mother = updatedList[motherIndex];
        if (!mother.offspringTags) mother.offspringTags = [];
        if (!mother.offspringTags.includes(cattle.tagNo)) {
          mother.offspringTags = [...mother.offspringTags, cattle.tagNo];
          mother.lastUpdated = new Date().toISOString();
          updatedList[motherIndex] = mother;
        }
      }
    }

    // Back-checking: scan the herd to see if anyone listed this cattle as a mother, and update offspring tags accordingly
    updatedList = updatedList.map(c => {
      // If this animal has a mother tag pointing to our current cattle's tagNo
      if (c.motherTag && c.motherTag.toLowerCase() === cattle.tagNo.toLowerCase()) {
        if (!cattle.offspringTags.includes(c.tagNo)) {
          cattle.offspringTags.push(c.tagNo);
        }
      }
      return c;
    });

    this.setStored('cm_cattle', updatedList);
    this.addQueueItem(isNew ? 'insert' : 'update', 'cattle', cattle);
    return updatedList;
  }

  public static deleteCattle(id: string): Cattle[] {
    const list = this.getCattle();
    const target = list.find(c => c.id === id);
    if (!target) return list;

    // Remove animal from list
    let updatedList = list.filter(c => c.id !== id);

    // Unlink: If this cattle had a mother tag, clean the offspring tag from that mother
    if (target.motherTag) {
      updatedList = updatedList.map(c => {
        if (c.tagNo.toLowerCase() === target.motherTag?.toLowerCase()) {
          return {
            ...c,
            offspringTags: c.offspringTags.filter(t => t.toLowerCase() !== target.tagNo.toLowerCase()),
            lastUpdated: new Date().toISOString()
          };
        }
        return c;
      });
    }

    // Unlink: If this cattle had offspring, clear mother tags on those calves
    updatedList = updatedList.map(c => {
      if (c.motherTag && c.motherTag.toLowerCase() === target.tagNo.toLowerCase()) {
        return {
          ...c,
          motherTag: "",
          lastUpdated: new Date().toISOString()
        };
      }
      return c;
    });

    this.setStored('cm_cattle', updatedList);
    this.addQueueItem('delete', 'cattle', { id });
    return updatedList;
  }

  // --- Transactions / Expenses ledger ---
  public static getTransactions(): Transaction[] {
    return this.getStored<Transaction[]>('cm_transactions', SEED_TRANSACTIONS);
  }

  public static saveTransaction(tx: Transaction): Transaction[] {
    const list = this.getTransactions();
    const index = list.findIndex(t => t.id === tx.id);
    const isNew = index === -1;

    tx.lastUpdated = new Date().toISOString();

    const updatedList = [...list];
    if (isNew) {
      updatedList.push(tx);
    } else {
      updatedList[index] = tx;
    }

    this.setStored('cm_transactions', updatedList);
    this.addQueueItem(isNew ? 'insert' : 'update', 'transactions', tx);
    return updatedList;
  }

  public static deleteTransaction(id: string): Transaction[] {
    const list = this.getTransactions();
    const updatedList = list.filter(t => t.id !== id);
    this.setStored('cm_transactions', updatedList);
    this.addQueueItem('delete', 'transactions', { id });
    return updatedList;
  }

  // --- Collaborators / Farm Roles ---
  public static getCollaborators(): Collaborator[] {
    return this.getStored<Collaborator[]>('cm_collaborators', SEED_COLLABORATORS);
  }

  public static saveCollaborator(collab: Collaborator): Collaborator[] {
    const list = this.getCollaborators();
    const index = list.findIndex(c => c.id === collab.id || c.email.toLowerCase() === collab.email.toLowerCase());
    const isNew = index === -1;

    const updatedList = [...list];
    if (isNew) {
      updatedList.push(collab);
    } else {
      updatedList[index] = { ...updatedList[index], ...collab };
    }

    this.setStored('cm_collaborators', updatedList);
    this.addQueueItem(isNew ? 'insert' : 'update', 'collaborators', collab);
    return updatedList;
  }

  public static deleteCollaborator(id: string): Collaborator[] {
    const list = this.getCollaborators();
    const updatedList = list.filter(c => c.id !== id);
    this.setStored('cm_collaborators', updatedList);
    this.addQueueItem('delete', 'collaborators', { id });
    return updatedList;
  }

  // --- Simulated Offline State Sync Logs Queue ---
  public static getSyncQueue(): SyncQueueItem[] {
    return this.getStored<SyncQueueItem[]>('cm_sync_queue', []);
  }

  public static clearSyncQueue(): void {
    this.setStored<SyncQueueItem[]>('cm_sync_queue', []);
  }

  private static addQueueItem(
    action: 'insert' | 'update' | 'delete', 
    collection: 'cattle' | 'transactions' | 'collaborators' | 'farms', 
    data: any
  ): void {
    const isOnline = sessionStorage.getItem('cm_network_status') !== 'offline';
    if (isOnline) {
      // Simulate direct cloud sync success timestamp
      localStorage.setItem('cm_last_synced', new Date().toISOString());
      return;
    }

    const queue = this.getSyncQueue();
    const item: SyncQueueItem = {
      id: "q-" + Math.random().toString(36).substring(2, 11),
      action,
      collection,
      data,
      timestamp: new Date().toISOString()
    };
    this.setStored('cm_sync_queue', [...queue, item]);
  }

  public static getLastSynced(): string {
    return localStorage.getItem('cm_last_synced') || new Date().toISOString();
  }

  public static markSynced(): void {
    localStorage.setItem('cm_last_synced', new Date().toISOString());
    this.clearSyncQueue();
  }

  public static clearAllUserData(): void {
    try {
      localStorage.setItem('cm_cattle', '[]');
      localStorage.setItem('cm_transactions', '[]');
      localStorage.setItem('cm_sync_queue', '[]');
      localStorage.setItem('cm_wiped_v2', 'true');
    } catch (e) {
      console.error("Local reset failed:", e);
    }
  }
}
