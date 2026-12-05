import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  setDoc,
  writeBatch,
} from 'firebase/firestore';
import { db } from '../config/firebase';
import { createSeedDataset } from '../data/seedData';
import type { AppDataset, InstitutionSettings } from '../types/models';

const LOCAL_STORAGE_KEY = 'learn-table-dataset-v1';

export type StorageBackend = 'firestore' | 'local';

export interface LoadResult {
  dataset: AppDataset;
  backend: StorageBackend;
  firestoreError?: string;
}

const COLLECTION_KEYS = [
  'semesters',
  'departments',
  'teachers',
  'subjects',
  'studentGroups',
  'classrooms',
  'courseOfferings',
  'timetables',
] as const;

export type CollectionKey = (typeof COLLECTION_KEYS)[number];

export function loadLocalDataset(): AppDataset {
  try {
    const raw = localStorage.getItem(LOCAL_STORAGE_KEY);
    if (raw) {
      return JSON.parse(raw) as AppDataset;
    }
  } catch {
    // Ignore malformed cache and return seed
  }
  const seed = createSeedDataset();
  saveLocalDataset(seed);
  return seed;
}

export function saveLocalDataset(dataset: AppDataset): void {
  localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(dataset));
}

export async function loadDataset(): Promise<LoadResult> {
  const firestore = db;
  if (!firestore) {
    return {
      dataset: loadLocalDataset(),
      backend: 'local',
      firestoreError: 'ยังไม่ได้ตั้งค่า Firebase environment (.env.local)',
    };
  }
  try {
    const instSnap = await getDoc(doc(firestore, 'settings', 'institution'));
    const collectionsData = await Promise.all(
      COLLECTION_KEYS.map(async (key) => {
        const snap = await getDocs(collection(firestore, key));
        return [key, snap.docs.map((d) => ({ ...d.data(), id: d.id }))] as const;
      })
    );

    const hasAnyData =
      instSnap.exists() || collectionsData.some(([, items]) => items.length > 0);

    if (!hasAnyData) {
      const seed = createSeedDataset();
      await seedFirestore(seed);
      saveLocalDataset(seed);
      return { dataset: seed, backend: 'firestore' };
    }

    const fallback = createSeedDataset();
    const map = Object.fromEntries(collectionsData) as Partial<AppDataset>;
    const dataset: AppDataset = {
      institution: instSnap.exists()
        ? ({ ...(instSnap.data() as InstitutionSettings), id: 'institution' })
        : fallback.institution,
      semesters: (map.semesters as AppDataset['semesters']) ?? [],
      departments: (map.departments as AppDataset['departments']) ?? [],
      teachers: (map.teachers as AppDataset['teachers']) ?? [],
      subjects: (map.subjects as AppDataset['subjects']) ?? [],
      studentGroups: (map.studentGroups as AppDataset['studentGroups']) ?? [],
      classrooms: (map.classrooms as AppDataset['classrooms']) ?? [],
      courseOfferings: (map.courseOfferings as AppDataset['courseOfferings']) ?? [],
      timetables: (map.timetables as AppDataset['timetables']) ?? [],
    };
    saveLocalDataset(dataset);
    return { dataset, backend: 'firestore' };
  } catch (err) {
    const message = err instanceof Error ? err.message : 'ไม่สามารถเชื่อมต่อ Cloud Firestore ได้';
    return {
      dataset: loadLocalDataset(),
      backend: 'local',
      firestoreError: message,
    };
  }
}

export async function seedFirestore(dataset: AppDataset): Promise<void> {
  if (!db) {
    throw new Error('ยังไม่ได้ตั้งค่า Firebase environment (.env.local)');
  }
  const batch = writeBatch(db);
  batch.set(doc(db, 'settings', 'institution'), dataset.institution);
  for (const key of COLLECTION_KEYS) {
    for (const item of dataset[key]) {
      batch.set(doc(db, key, item.id), item);
    }
  }
  await batch.commit();
}

export async function saveInstitution(
  institution: InstitutionSettings,
  backend: StorageBackend
): Promise<void> {
  const current = loadLocalDataset();
  saveLocalDataset({ ...current, institution });
  if (backend === 'firestore' && db) {
    await setDoc(doc(db, 'settings', 'institution'), institution);
  }
}

export async function upsertItem<K extends CollectionKey>(
  key: K,
  item: AppDataset[K][number],
  backend: StorageBackend
): Promise<void> {
  const current = loadLocalDataset();
  const list = current[key] as Array<{ id: string }>;
  const idx = list.findIndex((x) => x.id === item.id);
  const nextList = idx >= 0 ? list.map((x, i) => (i === idx ? item : x)) : [...list, item];
  saveLocalDataset({ ...current, [key]: nextList });
  if (backend === 'firestore' && db) {
    await setDoc(doc(db, key, item.id), item);
  }
}

export async function removeItem<K extends CollectionKey>(
  key: K,
  id: string,
  backend: StorageBackend
): Promise<void> {
  const current = loadLocalDataset();
  const list = current[key] as Array<{ id: string }>;
  saveLocalDataset({ ...current, [key]: list.filter((x) => x.id !== id) });
  if (backend === 'firestore' && db) {
    await deleteDoc(doc(db, key, id));
  }
}
