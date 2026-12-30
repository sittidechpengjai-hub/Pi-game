import { initializeApp } from 'firebase/app';
import {
  GoogleAuthProvider,
  User,
  getAuth,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
} from 'firebase/auth';
import {
  Timestamp,
  deleteDoc,
  doc,
  getDoc,
  getDocFromServer,
  getFirestore,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import {
  flattenBoardForCloud,
  hydrateGameStateFromCloud,
  sanitizeCloudMeta,
  sanitizeCloudSettings,
} from './storage';
import { GameSettings, GameState, MetaProgress } from './types';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export function isQuotaError(error: unknown): boolean {
  const msg = error instanceof Error ? error.message : String(error);
  return msg.toLowerCase().includes('quota exceeded');
}

async function testConnection() {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}

void testConnection();

export interface CloudSaveSnapshot {
  exists: boolean;
  clientSavedAtMs: number;
  gameState: GameState | null;
  meta: MetaProgress | null;
  settings: GameSettings | null;
  createdAt?: Timestamp;
}

const SAVE_DOC_ID = 'current';

function saveDocPath(uid: string): string {
  return `users/${uid}/saves/${SAVE_DOC_ID}`;
}

export function subscribeAuth(
  callback: (user: User | null, authReady: boolean) => void
): () => void {
  return onAuthStateChanged(auth, (user) => {
    callback(user, true);
  });
}

export async function signInWithGoogle(): Promise<User> {
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  const cred = await signInWithPopup(auth, provider);
  return cred.user;
}

export async function signOutGoogle(): Promise<void> {
  await signOut(auth);
}

export async function fetchCloudSave(uid: string): Promise<CloudSaveSnapshot> {
  const path = saveDocPath(uid);
  try {
    const snap = await getDoc(doc(db, 'users', uid, 'saves', SAVE_DOC_ID));
    if (!snap.exists()) {
      return {
        exists: false,
        clientSavedAtMs: 0,
        gameState: null,
        meta: null,
        settings: null,
      };
    }
    const data = snap.data();
    const hydratedGame = data.gameState ? hydrateGameStateFromCloud(data.gameState) : null;
    const savedAtMs =
      typeof data.clientSavedAtMs === 'number' && Number.isFinite(data.clientSavedAtMs)
        ? data.clientSavedAtMs
        : 0;
    return {
      exists: true,
      clientSavedAtMs: savedAtMs,
      gameState: hydratedGame,
      meta: sanitizeCloudMeta(data.meta),
      settings: sanitizeCloudSettings(data.settings),
      createdAt: data.createdAt instanceof Timestamp ? data.createdAt : undefined,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function pushCloudSave(
  uid: string,
  payload: {
    gameState: GameState | null;
    meta: MetaProgress;
    settings: GameSettings;
    clientSavedAtMs: number;
  },
  knownExists?: boolean
): Promise<void> {
  const path = saveDocPath(uid);
  const ref = doc(db, 'users', uid, 'saves', SAVE_DOC_ID);
  const flatGame = payload.gameState ? flattenBoardForCloud(payload.gameState) : null;
  const cleanMeta = sanitizeCloudMeta(payload.meta);
  const cleanSettings = sanitizeCloudSettings(payload.settings);
  const savedAtMs = Math.max(1, Math.floor(payload.clientSavedAtMs || Date.now()));

  try {
    let exists = knownExists;
    if (exists === undefined) {
      const existingSnap = await getDoc(ref);
      exists = existingSnap.exists();
    }

    if (exists) {
      await updateDoc(ref, {
        clientSavedAtMs: savedAtMs,
        gameState: flatGame,
        meta: cleanMeta,
        settings: cleanSettings,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        ownerId: uid,
        schemaVersion: 1,
        clientSavedAtMs: savedAtMs,
        gameState: flatGame,
        meta: cleanMeta,
        settings: cleanSettings,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteCloudSave(uid: string): Promise<void> {
  const path = saveDocPath(uid);
  try {
    await deleteDoc(doc(db, 'users', uid, 'saves', SAVE_DOC_ID));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
