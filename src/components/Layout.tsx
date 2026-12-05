import React, { useState } from 'react';
import {
  BookOpenCheck,
  CalendarClock,
  Cloud,
  CloudOff,
  Database,
  LayoutDashboard,
  Menu,
  Printer,
  RefreshCw,
  RotateCcw,
  School,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import type { StorageBackend } from '../services/dataStore';
import type { AppDataset, InstitutionSettings } from '../types/models';
import { ConfirmModal } from './ConfirmModal';

export type NavTab =
  | 'dashboard'
  | 'master'
  | 'offerings'
  | 'constraints'
  | 'timetable'
  | 'print';

interface NavItem {
  id: NavTab;
  label: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
}

const NAV_ITEMS: NavItem[] = [
  {
    id: 'dashboard',
    label: 'แดชบอร์ด',
    description: 'ภาพรวมและภาระสอนครู',
    icon: LayoutDashboard,
  },
  {
    id: 'master',
    label: 'ข้อมูลพื้นฐาน',
    description: 'จัดการ 7 โมดูลหลัก',
    icon: Database,
  },
  {
    id: 'offerings',
    label: 'มอบหมายการสอน',
    description: 'จับคู่วิชา-ครู-กลุ่ม-ห้อง',
    icon: BookOpenCheck,
  },
  {
    id: 'constraints',
    label: 'ตั้งค่าเงื่อนไข',
    description: 'เวลาไม่สะดวก & Home Room',
    icon: SlidersHorizontal,
  },
  {
    id: 'timetable',
    label: 'จัดตารางสอน',
    description: 'จัดอัตโนมัติและปรับแก้',
    icon: CalendarClock,
  },
  {
    id: 'print',
    label: 'พิมพ์ตารางสอน',
    description: 'รายงานและส่งออก A4',
    icon: Printer,
  },
];

export interface LayoutProps {
  dataset: AppDataset;
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  backend: StorageBackend;
  firestoreError?: string;
  isSyncing?: boolean;
  onSaveInstitution: (institution: InstitutionSettings) => void | Promise<void>;
  onResetSeed: () => void | Promise<void>;
  onSyncFirestore: () => void | Promise<void>;
  children: React.ReactNode;
}

export const Layout: React.FC<LayoutProps> = ({
  dataset,
  activeTab,
  onSelectTab,
  backend,
  firestoreError,
  isSyncing = false,
  onSaveInstitution,
  onResetSeed,
  onSyncFirestore,
  children,
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [seedModalOpen, setSeedModalOpen] = useState(false);
  const [isResetting, setIsResetting] = useState(false);

  const { institution, semesters } = dataset;

  const handleSemesterChange = (semesterId: string) => {
    onSaveInstitution({
      ...institution,
      activeSemesterId: semesterId,
    });
  };

  const handleConfirmResetSeed = async () => {
    setIsResetting(true);
    try {
      await onResetSeed();
      setSeedModalOpen(false);
    } finally {
      setIsResetting(false);
    }
  };

  const renderSidebarContent = () => (
    <div className="flex h-full flex-col bg-slate-900 text-slate-100">
      {/* Brand */}
      <div className="flex items-center gap-3 border-b border-slate-800 px-5 py-4">
        {institution.logoUrl ? (
          <img
            src={institution.logoUrl}
            alt={institution.name}
            className="h-10 w-10 rounded-xl bg-white object-contain p-1"
          />
        ) : (
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-sm">
            <School className="h-5 w-5" />
          </div>
        )}
        <div className="min-w-0 flex-1">
          <div className="truncate text-sm font-bold tracking-tight text-white">
            Learn-Table
          </div>
          <div className="truncate text-xs text-slate-400">
            {institution.name || 'ระบบจัดตารางสอน'}
          </div>
        </div>
        <button
          type="button"
          onClick={() => setMobileMenuOpen(false)}
          className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white lg:hidden"
          aria-label="ปิดเมนู"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Navigation */}
      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
        <div className="mb-2 px-3 text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
          เมนูหลัก
        </div>
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                onSelectTab(item.id);
                setMobileMenuOpen(false);
              }}
              className={`group flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-colors ${
                isActive
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'text-slate-300 hover:bg-slate-800/80 hover:text-white'
              }`}
            >
              <Icon
                className={`h-5 w-5 shrink-0 ${
                  isActive ? 'text-white' : 'text-slate-400 group-hover:text-slate-200'
                }`}
              />
              <div className="min-w-0 flex-1">
                <div className="truncate text-sm font-medium">{item.label}</div>
                <div
                  className={`truncate text-[11px] ${
                    isActive ? 'text-indigo-100' : 'text-slate-400'
                  }`}
                >
                  {item.description}
                </div>
              </div>
            </button>
          );
        })}
      </nav>

      {/* Bottom Seed Action */}
      <div className="border-t border-slate-800 p-4">
        <button
          type="button"
          onClick={() => setSeedModalOpen(true)}
          className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-700 bg-slate-800/70 px-3 py-2.5 text-xs font-medium text-slate-200 transition-colors hover:border-amber-500/60 hover:bg-slate-800 hover:text-amber-300"
        >
          <RotateCcw className="h-4 w-4 shrink-0" />
          <span>รีเซ็ต/นำเข้าข้อมูลจาก Excel (Seed)</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-slate-50 text-slate-900">
      {/* Desktop Sidebar */}
      <aside className="no-print hidden w-68 shrink-0 lg:block">
        <div className="sticky top-0 h-screen">{renderSidebarContent()}</div>
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="no-print fixed inset-0 z-40 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="relative z-10 w-72 max-w-[85vw]">
            {renderSidebarContent()}
          </div>
        </div>
      )}

      {/* Main Content Wrapper */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Header */}
        <header className="no-print sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-xs">
          <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                className="rounded-xl border border-slate-200 p-2 text-slate-600 hover:bg-slate-100 lg:hidden"
                aria-label="เปิดเมนู"
              >
                <Menu className="h-5 w-5" />
              </button>
              <div>
                <h1 className="text-base font-bold text-slate-900 sm:text-lg">
                  {institution.name}
                </h1>
                <p className="text-xs text-slate-500">
                  ระบบจัดตารางสอนและคำนวณภาระงานสอนอัตโนมัติ
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
              {/* Active Semester Selector */}
              <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5">
                <span className="text-xs font-medium text-slate-500">ภาคเรียน:</span>
                <select
                  value={institution.activeSemesterId}
                  onChange={(e) => handleSemesterChange(e.target.value)}
                  className="bg-transparent text-sm font-semibold text-slate-800 focus:outline-none"
                  aria-label="เลือกภาคเรียนที่ใช้งาน"
                >
                  {semesters.length === 0 && (
                    <option value="">ไม่มีข้อมูลภาคเรียน</option>
                  )}
                  {semesters.map((sem) => (
                    <option key={sem.id} value={sem.id}>
                      {sem.label}
                    </option>
                  ))}
                </select>
              </div>

              {/* Storage Backend Badge & Sync Button */}
              <div className="flex items-center gap-1.5">
                <span
                  title={firestoreError || undefined}
                  className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold ring-1 ${
                    backend === 'firestore'
                      ? 'bg-emerald-50 text-emerald-700 ring-emerald-200'
                      : 'bg-amber-50 text-amber-700 ring-amber-200'
                  }`}
                >
                  {backend === 'firestore' ? (
                    <>
                      <Cloud className="h-3.5 w-3.5" />
                      <span>Firestore Connected</span>
                    </>
                  ) : (
                    <>
                      <CloudOff className="h-3.5 w-3.5" />
                      <span>Local Mode</span>
                    </>
                  )}
                </span>

                <button
                  type="button"
                  onClick={() => void onSyncFirestore()}
                  disabled={isSyncing}
                  title={
                    backend === 'firestore'
                      ? 'ซิงค์ข้อมูลปัจจุบันไปยัง Cloud Firestore'
                      : 'ลองเชื่อมต่อและซิงค์ข้อมูลไปยัง Cloud Firestore'
                  }
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 shadow-2xs transition-colors hover:bg-slate-50 disabled:opacity-50"
                >
                  <RefreshCw
                    className={`h-3.5 w-3.5 ${isSyncing ? 'animate-spin' : ''}`}
                  />
                  <span className="hidden sm:inline">
                    {backend === 'firestore' ? 'ซิงค์ Firestore' : 'เชื่อมต่อ Firestore'}
                  </span>
                </button>
              </div>
            </div>
          </div>

          {backend === 'local' && firestoreError && (
            <div className="border-t border-amber-200 bg-amber-50/80 px-4 py-1.5 text-xs text-amber-800 sm:px-6">
              กำลังทำงานแบบ LocalStorage ชั่วคราว ({firestoreError}) — กดปุ่ม &ldquo;เชื่อมต่อ Firestore&rdquo; เพื่อลองซิงค์ข้อมูลขึ้นฐานข้อมูลอีกครั้ง
            </div>
          )}
        </header>

        {/* Page Body */}
        <main className="flex-1 p-4 sm:p-6 print:p-0">{children}</main>
      </div>

      {/* Seed Reset Confirmation */}
      <ConfirmModal
        open={seedModalOpen}
        title="ยืนยันการรีเซ็ต / นำเข้าข้อมูลตั้งต้น (Seed)"
        description="การดำเนินการนี้จะนำเข้าข้อมูลตั้งต้นทั้งหมดจากชุดข้อมูล Excel (วิทยาลัยเทคนิคระยอง) และเขียนทับข้อมูลปัจจุบันในระบบ คุณต้องการดำเนินการต่อหรือไม่?"
        confirmLabel="รีเซ็ตและนำเข้าข้อมูล"
        cancelLabel="ยกเลิก"
        variant="warning"
        isLoading={isResetting}
        onConfirm={() => void handleConfirmResetSeed()}
        onCancel={() => setSeedModalOpen(false)}
      />
    </div>
  );
};
