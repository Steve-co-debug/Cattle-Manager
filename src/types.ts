export type CattleType = 'Cow' | 'Bull' | 'Heifer' | 'Calf' | 'Steer';
export type HealthStatus = 'Healthy' | 'Sick' | 'Pregnancy Check' | 'In Treatment' | 'Isolated';
export type TransactionType = 'sale' | 'purchase' | 'salary';
export type UserRole = 'admin' | 'collaborator';

export interface Cattle {
  id: string;
  name: string;
  tagNo: string;
  color: string;
  type: CattleType;
  dob: string; // Date stored in YYYY-MM-DD
  motherTag?: string;
  offspringTags: string[]; // List of offspring tag numbers automatically updated
  healthStatus: HealthStatus;
  notes?: string;
  imageUrl?: string;
  from?: string;  // Origin/Where the cow is from (e.g., Homebred or Purchased source)
  brand?: string; // Brand/marked designation
  farmId: string;
  lastUpdated: string;
}

export interface Transaction {
  id: string;
  type: TransactionType;
  amount: number;
  date: string; // YYYY-MM-DD
  description: string;
  animalTag?: string; // Opt limit linked to cattle tag
  memberEmail?: string; // Opt linked to salary recipient email
  farmId: string;
  lastUpdated: string;
}

export interface Farm {
  id: string;
  name: string;
  location: string;
  ownerId: string;
  currency: string; // $, €, £, R, etc.
  weightUnit: 'kg' | 'lbs';
  dateFormat: 'YYYY-MM-DD' | 'MM/DD/YYYY' | 'DD/MM/YYYY';
}

export interface Collaborator {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  farmId: string;
  joinedAt: string;
}

export interface SyncQueueItem {
  id: string;
  action: 'insert' | 'update' | 'delete';
  collection: 'cattle' | 'transactions' | 'collaborators' | 'farms';
  data: any;
  timestamp: string;
}
