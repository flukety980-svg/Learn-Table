import React, { useState } from 'react';
import {
  BookOpen,
  Building2,
  CalendarDays,
  GraduationCap,
  Layers,
  School,
  Users,
} from 'lucide-react';
import type { CollectionKey } from '../services/dataStore';
import type { AppDataset, InstitutionSettings } from '../types/models';
import { ClassroomsPanel } from './master/ClassroomsPanel';
import { DepartmentsPanel } from './master/DepartmentsPanel';
import { InstitutionPanel } from './master/InstitutionPanel';
import { SemestersPanel } from './master/SemestersPanel';
import { StudentGroupsPanel } from './master/StudentGroupsPanel';
import { SubjectsPanel } from './master/SubjectsPanel';
import { TeachersPanel } from './master/TeachersPanel';

type MasterTabKey =
  | 'teachers'
  | 'subjects'
  | 'studentGroups'
  | 'departments'
  | 'classrooms'
  | 'semesters'
  | 'institution';

export interface MasterDataPageProps {
  dataset: AppDataset;
  onSaveInstitution: (institution: InstitutionSettings) => void | Promise<void>;
  onUpsertItem: <K extends CollectionKey>(
    key: K,
    item: AppDataset[K][number]
  ) => void | Promise<void>;
  onRemoveItem: <K extends CollectionKey>(
    key: K,
    id: string
  ) => void | Promise<void>;
}

export const MasterDataPage: React.FC<MasterDataPageProps> = ({
  dataset,
  onSaveInstitution,
  onUpsertItem,
  onRemoveItem,
}) => {
  const [activeSubTab, setActiveSubTab] = useState<MasterTabKey>('teachers');

  const tabs: Array<{
    key: MasterTabKey;
    label: string;
    count?: number;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    {
      key: 'teachers',
      label: 'ข้อมูลครู',
      count: dataset.teachers.length,
      icon: Users,
    },
    {
      key: 'subjects',
      label: 'ข้อมูลรายวิชา',
      count: dataset.subjects.length,
      icon: BookOpen,
    },
    {
      key: 'studentGroups',
      label: 'ข้อมูลกลุ่มเรียน',
      count: dataset.studentGroups.length,
      icon: GraduationCap,
    },
    {
      key: 'departments',
      label: 'ข้อมูลแผนกวิชา',
      count: dataset.departments.length,
      icon: Layers,
    },
    {
      key: 'classrooms',
      label: 'ข้อมูลห้องเรียน',
      count: dataset.classrooms.length,
      icon: Building2,
    },
    {
      key: 'semesters',
      label: 'ข้อมูลภาคเรียน',
      count: dataset.semesters.length,
      icon: CalendarDays,
    },
    {
      key: 'institution',
      label: 'ข้อมูลสถานศึกษา',
      icon: School,
    },
  ];

  const handleSetActiveSemester = async (semesterId: string) => {
    await onSaveInstitution({
      ...dataset.institution,
      activeSemesterId: semesterId,
    });
  };

  return (
    <div className="mx-auto max-w-7xl space-y-5">
      {/* Sub-navigation Tabs */}
      <div className="rounded-2xl border border-slate-200 bg-white p-2 shadow-2xs">
        <div className="flex flex-wrap gap-1.5">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeSubTab === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => setActiveSubTab(tab.key)}
                className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors sm:text-sm ${
                  isActive
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{tab.label}</span>
                {typeof tab.count === 'number' && (
                  <span
                    className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
                      isActive
                        ? 'bg-indigo-500 text-white'
                        : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    {tab.count}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Active Panel */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
        {activeSubTab === 'teachers' && (
          <TeachersPanel
            dataset={dataset}
            onSave={(item) => onUpsertItem('teachers', item)}
            onDelete={(id) => onRemoveItem('teachers', id)}
          />
        )}
        {activeSubTab === 'subjects' && (
          <SubjectsPanel
            dataset={dataset}
            onSave={(item) => onUpsertItem('subjects', item)}
            onDelete={(id) => onRemoveItem('subjects', id)}
          />
        )}
        {activeSubTab === 'studentGroups' && (
          <StudentGroupsPanel
            dataset={dataset}
            onSave={(item) => onUpsertItem('studentGroups', item)}
            onDelete={(id) => onRemoveItem('studentGroups', id)}
          />
        )}
        {activeSubTab === 'departments' && (
          <DepartmentsPanel
            dataset={dataset}
            onSave={(item) => onUpsertItem('departments', item)}
            onDelete={(id) => onRemoveItem('departments', id)}
          />
        )}
        {activeSubTab === 'classrooms' && (
          <ClassroomsPanel
            dataset={dataset}
            onSave={(item) => onUpsertItem('classrooms', item)}
            onDelete={(id) => onRemoveItem('classrooms', id)}
          />
        )}
        {activeSubTab === 'semesters' && (
          <SemestersPanel
            dataset={dataset}
            onSave={(item) => onUpsertItem('semesters', item)}
            onDelete={(id) => onRemoveItem('semesters', id)}
            onSetActiveSemester={handleSetActiveSemester}
          />
        )}
        {activeSubTab === 'institution' && (
          <InstitutionPanel
            dataset={dataset}
            onSaveInstitution={onSaveInstitution}
          />
        )}
      </div>
    </div>
  );
};
