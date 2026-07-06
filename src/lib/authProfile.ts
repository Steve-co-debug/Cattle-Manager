import { User as FirebaseUser } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  setDoc,
  where,
} from 'firebase/firestore';
import { db } from './firebase';
import { Collaborator, Farm } from '../types';

export const DEFAULT_FARM_ID = 'farm-707';

export function buildCollaboratorFromFirebaseUser(
  firebaseUser: FirebaseUser,
  overrides: Partial<Collaborator> = {}
): Collaborator {
  const normalizedEmail = firebaseUser.email?.trim().toLowerCase() || '';
  return {
    id: firebaseUser.uid,
    email: normalizedEmail || firebaseUser.email || '',
    name:
      overrides.name ||
      firebaseUser.displayName ||
      firebaseUser.email?.split('@')[0] ||
      'Staff Member',
    role: overrides.role || 'admin',
    farmId: overrides.farmId || DEFAULT_FARM_ID,
    joinedAt:
      overrides.joinedAt ||
      firebaseUser.metadata.creationTime ||
      new Date().toISOString(),
  };
}

export async function resolveCollaboratorForUser(
  firebaseUser: FirebaseUser
): Promise<Collaborator> {
  const normalizedEmail = firebaseUser.email?.trim().toLowerCase() || '';
  const collabRef = doc(db, 'collaborators', firebaseUser.uid);
  let collab: Collaborator | null = null;

  try {
    const collabSnap = await getDoc(collabRef);
    if (collabSnap.exists()) {
      const existing = collabSnap.data() as Collaborator;
      if (!normalizedEmail || existing.email.trim().toLowerCase() === normalizedEmail) {
        collab = { ...existing, id: firebaseUser.uid };
      }
    }
  } catch (error) {
    console.warn('Could not read collaborator profile:', error);
  }

  if (!collab && normalizedEmail) {
    try {
      const invitedCollabQuery = query(
        collection(db, 'collaborators'),
        where('email', '==', normalizedEmail),
        limit(1)
      );
      const invitedSnap = await getDocs(invitedCollabQuery);
      if (!invitedSnap.empty) {
        const invited = invitedSnap.docs[0].data() as Collaborator;
        collab = {
          ...invited,
          id: firebaseUser.uid,
          name: firebaseUser.displayName || invited.name,
          email: normalizedEmail,
          joinedAt:
            invited.joinedAt ||
            firebaseUser.metadata.creationTime ||
            new Date().toISOString(),
        };

        const invitedDocId = invitedSnap.docs[0].id;
        if (invitedDocId !== firebaseUser.uid) {
          try {
            await deleteDoc(doc(db, 'collaborators', invitedDocId));
          } catch (error) {
            console.warn('Could not remove pending invite record:', error);
          }
        }
      }
    } catch (error) {
      console.warn('Could not resolve farm invite by email:', error);
    }
  }

  if (!collab) {
    collab = buildCollaboratorFromFirebaseUser(firebaseUser);
  }

  try {
    await setDoc(collabRef, collab);
  } catch (error) {
    console.warn('Could not persist collaborator profile:', error);
  }

  try {
    const farmRef = doc(db, 'farms', collab.farmId);
    const farmSnap = await getDoc(farmRef);
    if (!farmSnap.exists()) {
      const seedFarm: Farm = {
        id: collab.farmId,
        name: 'Green Valley Ranch',
        location: 'Midlands, Zimbabwe',
        ownerId: firebaseUser.uid,
        currency: '$',
        weightUnit: 'kg',
        dateFormat: 'YYYY-MM-DD',
      };
      await setDoc(farmRef, seedFarm);
    }
  } catch (error) {
    console.warn('Could not seed farm profile:', error);
  }

  return collab;
}
