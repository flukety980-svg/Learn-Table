import React from 'react';
import { CheckCircle2 } from 'lucide-react';
import type { AppDataset, Semester } from '../../types/models';
import { generateId } from '../../utils/scheduleHelpers';
import {
  CrudPanel,
  FormField,
  inputClassName,
  selectClassName,
} from './CrudPanel';

interface SemestersPanelProps {
  dataset: AppDataset;
  onSave: (semester: Semester) => void | Promise<void>;
  onDelete: (id: string) => void | Promise<void>;
  onSetActiveSemester?: (semesterId: string) => void | Promise<void>;
}

export const SemestersPanel: React.FC<SemestersPanelProps> = ({
  dataset,
  onSave,
  onDelete,
  onSetActiveSemester,
}) => {
  const activeId = dataset.institution.activeSemesterId;

  return (
    <CrudPanel<Semester>
      title="ข้อมูลภาคเรียน"
      subtitle="จัดการภาคเรียน ปีการศึกษา และกำหนดภาคเรียนที่กำลังใช้งาน"
      addButtonLabel="เพิ่มภาคเรียน"
      items={dataset.semesters}
      searchPlaceholder="ค้นหาภาคเรียน เช่น 2/2569..."
      getSearchText={(s) => `${s.label} ${s.term} ${s.year}`}
      getItemLabel={(s) => `ภาคเรียน ${s.label}`}
      createEmpty={() => ({
        id: generateId('sem'),
        term: 1,
        year: 2569,
        label: '1/2569',
        isActive: false,
      })}
      validate={(draft) => {
        if (!draft.label.trim()) return 'กรุณากรอกป้ายกำกับภาคเรียน';
        if (draft.year < 2500) return 'กรุณากรอกปีการศึกษาเป็น พ.ศ.';
        return null;
      }}
      columns={[
        {
          key: 'label',
          header: 'ภาคเรียน / ปีการศึกษา',
          render: (s) => (
            <div className="flex items-center gap-2">
              <span className="font-bold text-slate-900">{s.label}</span>
              {s.id === activeId && (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700 ring-1 ring-emerald-200">
                  <CheckCircle2 className="h-3 w-3" />
                  กำลังใช้งาน
                </span>
              )}
            </div>
          ),
        },
        {
          key: 'term',
          header: 'ภาคเรียนที่',
          align: 'center',
          render: (s) => (
            <span className="text-slate-700">ภาคเรียนที่ {s.term}</span>
          ),
        },
        {
          key: 'year',
          header: 'ปีการศึกษา',
          align: 'center',
          render: (s) => <span className="text-slate-700">{s.year}</span>,
        },
        {
          key: 'isActive',
          header: 'สถานะใช้งาน',
          align: 'center',
          render: (s) =>
            s.id === activeId ? (
              <span className="inline-flex rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-700">
                เปิดใช้งาน
              </span>
            ) : onSetActiveSemester ? (
              <button
                type="button"
                onClick={() => void onSetActiveSemester(s.id)}
                className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-600 hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700"
              >
                ตั้งเป็นภาคเรียนปัจจุบัน
              </button>
            ) : (
              <span className="text-xs text-slate-400">ปิดใช้งาน</span>
            ),
        },
      ]}
      renderForm={(draft, setDraft) => (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <FormField label="ภาคเรียนที่" required>
            <select
              value={draft.term}
              onChange={(e) => {
                const nextTerm = Number(e.target.value);
                setDraft({
                  ...draft,
                  term: nextTerm,
                  label: `${nextTerm}/${draft.year}`,
                });
              }}
              className={selectClassName}
            >
              <option value={1}>ภาคเรียนที่ 1</option>
              <option value={2}>ภาคเรียนที่ 2</option>
              <option value={3}>ภาคฤดูร้อน (3)</option>
            </select>
          </FormField>

          <FormField label="ปีการศึกษา (พ.ศ.)" required>
            <input
              type="number"
              min={2550}
              max={2650}
              value={draft.year}
              onChange={(e) => {
                const nextYear = Number(e.target.value) || 2569;
                setDraft({
                  ...draft,
                  year: nextYear,
                  label: `${draft.term}/${nextYear}`,
                });
              }}
              className={inputClassName}
            />
          </FormField>

          <FormField label="ป้ายกำกับแสดงผล" required>
            <input
              type="text"
              value={draft.label}
              onChange={(e) => setDraft({ ...draft, label: e.target.value })}
              placeholder="เช่น 2/2569"
              className={inputClassName}
            />
          </FormField>

          <FormField label="สถานะการใช้งาน">
            <label className="mt-2 inline-flex cursor-pointer items-center gap-2.5">
              <input
                type="checkbox"
                checked={draft.isActive}
                onChange={(e) =>
                  setDraft({ ...draft, isActive: e.target.checked })
                }
                className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
              />
              <span className="text-sm text-slate-700">
                เปิดใช้งานภาคเรียนนี้
              </span>
            </label>
          </FormField>
        </div>
      )}
      onSave={onSave}
      onDelete={onDelete}
      modalMaxWidth="max-w-lg"
    />
  );
};
