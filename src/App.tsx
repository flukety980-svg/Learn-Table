import { useCallback, useEffect, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { Layout, type NavTab } from './components/Layout';
import { createSeedDataset } from './data/seedData';
import {
  loadDataset,
  loadLocalDataset,
  removeItem,
  saveInstitution,
  saveLocalDataset,
  seedFirestore,
  upsertItem,
  type CollectionKey,
  type StorageBackend,
} from './services/dataStore';
import type { AppDataset, InstitutionSettings, Semester, Timetable } from './types/models';
import { DashboardPage } from './pages/DashboardPage';
import { MasterDataPage } from './pages/MasterDataPage';
import { OfferingsPage } from './pages/OfferingsPage';
import { ConstraintsPage } from './pages/ConstraintsPage';
import { TimetablePage } from './pages/TimetablePage';
import { PrintTimetablePage } from './pages/PrintTimetablePage';

export function App() {
  const [dataset, setDataset] = useState<AppDataset | null>(null);
  const [backend, setBackend] = useState<StorageBackend>('local');
  const [firestoreError, setFirestoreError] = useState<string | undefined>(undefined);
  const [isSyncing, setIsSyncing] = useState(false);
  const [activeTab, setActiveTab] = useState<NavTab>('dashboard');
  const [toast, setToast] = useState<{ type: 'error' | 'info'; message: string } | null>(null);

  const showToast = useCallback((type: 'error' | 'info', message: string) => {
    setToast({ type, message });
    setTimeout(() => {
      setToast((prev) => (prev?.message === message ? null : prev));
    }, 4500);
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const result = await loadDataset();
      if (cancelled) return;
      setDataset(result.dataset);
      setBackend(result.backend);
      setFirestoreError(result.firestoreError);
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const handleSaveInstitution = useCallback(
    async (institution: InstitutionSettings) => {
      const currentSemesters = dataset?.semesters ?? [];
      const changedSemesters: Semester[] = [];
      const syncedSemesters = currentSemesters.map((s) => {
        const shouldBeActive = s.id === institution.activeSemesterId;
        if (s.isActive !== shouldBeActive) {
          const updated = { ...s, isActive: shouldBeActive };
          changedSemesters.push(updated);
          return updated;
        }
        return s;
      });

      setDataset((prev) =>
        prev
          ? {
              ...prev,
              institution,
              semesters: changedSemesters.length > 0 ? syncedSemesters : prev.semesters,
            }
          : prev
      );
      try {
        await saveInstitution(institution, backend);
        for (const sem of changedSemesters) {
          await upsertItem('semesters', sem, backend);
        }
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'บันทึกข้อมูลสถานศึกษาไม่สำเร็จ';
        showToast('error', msg);
      }
    },
    [backend, dataset?.semesters, showToast]
  );

  const handleUpsertItem = useCallback(
    async <K extends CollectionKey>(key: K, item: AppDataset[K][number]) => {
      const changedSemesters: Semester[] = [];
      let nextInstitution: InstitutionSettings | null = null;

      if (key === 'semesters' && dataset) {
        const savedSem = item as Semester;
        const exists = dataset.semesters.some((x) => x.id === savedSem.id);
        const baseList = exists
          ? dataset.semesters.map((x) => (x.id === savedSem.id ? savedSem : x))
          : [...dataset.semesters, savedSem];

        if (savedSem.isActive) {
          for (const s of baseList) {
            if (s.id !== savedSem.id && s.isActive) {
              changedSemesters.push({ ...s, isActive: false });
            }
          }
          if (dataset.institution.activeSemesterId !== savedSem.id) {
            nextInstitution = { ...dataset.institution, activeSemesterId: savedSem.id };
          }
        } else if (dataset.institution.activeSemesterId === savedSem.id) {
          const fallback = baseList.find((s) => s.id !== savedSem.id);
          if (fallback) {
            if (!fallback.isActive) {
              changedSemesters.push({ ...fallback, isActive: true });
            }
            nextInstitution = { ...dataset.institution, activeSemesterId: fallback.id };
          } else {
            nextInstitution = { ...dataset.institution, activeSemesterId: '' };
          }
        }
      }

      const changedMap = new Map(changedSemesters.map((s) => [s.id, s]));

      setDataset((prev) => {
        if (!prev) return prev;
        const list = prev[key] as Array<{ id: string }>;
        const idx = list.findIndex((x) => x.id === item.id);
        let nextList =
          idx >= 0 ? list.map((x, i) => (i === idx ? item : x)) : [...list, item];
        if (key === 'semesters' && changedMap.size > 0) {
          nextList = (nextList as Semester[]).map((s) => changedMap.get(s.id) ?? s);
        }
        return {
          ...prev,
          [key]: nextList,
          ...(nextInstitution ? { institution: nextInstitution } : {}),
        };
      });
      try {
        await upsertItem(key, item, backend);
        for (const sem of changedSemesters) {
          await upsertItem('semesters', sem, backend);
        }
        if (nextInstitution) {
          await saveInstitution(nextInstitution, backend);
        }
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'บันทึกข้อมูลไม่สำเร็จ';
        showToast('error', msg);
      }
    },
    [backend, dataset, showToast]
  );

  const handleRemoveItem = useCallback(
    async <K extends CollectionKey>(key: K, id: string) => {
      let nextInstitution: InstitutionSettings | null = null;
      let activatedFallback: Semester | null = null;

      if (key === 'semesters' && dataset && dataset.institution.activeSemesterId === id) {
        const remaining = dataset.semesters.filter((s) => s.id !== id);
        const fallback = remaining[0];
        if (fallback) {
          if (!fallback.isActive) {
            activatedFallback = { ...fallback, isActive: true };
          }
          nextInstitution = { ...dataset.institution, activeSemesterId: fallback.id };
        } else {
          nextInstitution = { ...dataset.institution, activeSemesterId: '' };
        }
      }

      setDataset((prev) => {
        if (!prev) return prev;
        const list = prev[key] as Array<{ id: string }>;
        let nextList = list.filter((x) => x.id !== id);
        if (key === 'semesters' && activatedFallback) {
          nextList = (nextList as Semester[]).map((s) =>
            s.id === activatedFallback!.id ? activatedFallback! : s
          );
        }
        return {
          ...prev,
          [key]: nextList,
          ...(nextInstitution ? { institution: nextInstitution } : {}),
        };
      });
      try {
        await removeItem(key, id, backend);
        if (activatedFallback) {
          await upsertItem('semesters', activatedFallback, backend);
        }
        if (nextInstitution) {
          await saveInstitution(nextInstitution, backend);
        }
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'ลบข้อมูลไม่สำเร็จ';
        showToast('error', msg);
      }
    },
    [backend, dataset, showToast]
  );

  const handleSaveTimetable = useCallback(
    async (timetable: Timetable) => {
      await handleUpsertItem('timetables', timetable);
      showToast('info', 'บันทึกตารางสอนเรียบร้อยแล้ว');
    },
    [handleUpsertItem, showToast]
  );

  const handleResetSeed = useCallback(async () => {
    const seed = createSeedDataset();
    saveLocalDataset(seed);
    setDataset(seed);
    if (backend === 'firestore') {
      try {
        await seedFirestore(seed);
        showToast('info', 'รีเซ็ตและนำเข้าข้อมูลตั้งต้นลง Firestore เรียบร้อยแล้ว');
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'ไม่สามารถซิงค์ Seed ไปยัง Firestore ได้';
        setFirestoreError(msg);
        showToast('error', msg);
      }
    } else {
      showToast('info', 'นำเข้าข้อมูลตั้งต้นจาก Excel ลง Local Storage เรียบร้อยแล้ว');
    }
  }, [backend, showToast]);

  const handleSyncFirestore = useCallback(async () => {
    setIsSyncing(true);
    try {
      const current = dataset ?? loadLocalDataset();
      if (backend === 'local') {
        await seedFirestore(current);
        setBackend('firestore');
        setFirestoreError(undefined);
        showToast('info', 'เชื่อมต่อและซิงค์ข้อมูลขึ้น Cloud Firestore สำเร็จ');
      } else {
        const result = await loadDataset();
        setDataset(result.dataset);
        setBackend(result.backend);
        setFirestoreError(result.firestoreError);
        showToast(
          result.backend === 'firestore' ? 'info' : 'error',
          result.backend === 'firestore'
            ? 'รีเฟรชข้อมูลจาก Cloud Firestore เรียบร้อยแล้ว'
            : `ไม่สามารถเชื่อมต่อ Firestore: ${result.firestoreError ?? ''}`
        );
      }
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'ไม่สามารถเชื่อมต่อ Cloud Firestore ได้ (ตรวจสอบว่าสร้างฐานข้อมูลและตั้งค่า Rules ใน Firebase Console แล้ว)';
      setBackend('local');
      setFirestoreError(msg);
      showToast('error', msg);
    } finally {
      setIsSyncing(false);
    }
  }, [backend, dataset, showToast]);

  if (!dataset) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-slate-50 text-slate-700">
        <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
        <p className="text-sm font-medium">กำลังโหลดข้อมูลระบบจัดตารางสอน Learn-Table...</p>
      </div>
    );
  }

  return (
    <Layout
      dataset={dataset}
      activeTab={activeTab}
      onSelectTab={setActiveTab}
      backend={backend}
      firestoreError={firestoreError}
      isSyncing={isSyncing}
      onSaveInstitution={handleSaveInstitution}
      onResetSeed={handleResetSeed}
      onSyncFirestore={handleSyncFirestore}
    >
      {toast && (
        <div
          className={`no-print mb-4 rounded-xl border px-4 py-3 text-sm font-medium shadow-sm ${
            toast.type === 'error'
              ? 'border-rose-200 bg-rose-50 text-rose-800'
              : 'border-emerald-200 bg-emerald-50 text-emerald-800'
          }`}
        >
          {toast.message}
        </div>
      )}

      {activeTab === 'dashboard' && (
        <DashboardPage dataset={dataset} onNavigate={setActiveTab} />
      )}
      {activeTab === 'master' && (
        <MasterDataPage
          dataset={dataset}
          onSaveInstitution={handleSaveInstitution}
          onUpsertItem={handleUpsertItem}
          onRemoveItem={handleRemoveItem}
        />
      )}
      {activeTab === 'offerings' && (
        <OfferingsPage
          dataset={dataset}
          onUpsertItem={handleUpsertItem}
          onRemoveItem={handleRemoveItem}
        />
      )}
      {activeTab === 'constraints' && (
        <ConstraintsPage dataset={dataset} onUpsertItem={handleUpsertItem} />
      )}
      {activeTab === 'timetable' && (
        <TimetablePage
          dataset={dataset}
          semesterId={dataset.institution.activeSemesterId}
          onSaveTimetable={handleSaveTimetable}
        />
      )}
      {activeTab === 'print' && (
        <PrintTimetablePage
          dataset={dataset}
          semesterId={dataset.institution.activeSemesterId}
        />
      )}
    </Layout>
  );
}

export default App;
