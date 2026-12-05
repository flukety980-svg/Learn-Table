import React from 'react';
import type { AppDataset, EducationLevel, Subject } from '../../types/models';
import { EDUCATION_LEVELS, generateId } from '../../utils/scheduleHelpers';
import {
  CrudPanel,
  FormField,
  inputClassName,
  selectClassName,
} from './CrudPanel';

interface SubjectsPanelProps {
  dataset: AppDataset;
  onSave: (subject: Subject) => void | Promise<void>;
  onDelete: (id: string) => void | Promise<void>;
}

export const SubjectsPanel: React.FC<SubjectsPanelProps> = ({
  dataset,
  onSave,
  onDelete,
}) => {
  const deptMap = new Map(dataset.departments.map((d) => [d.id, d.name]));

  return (
    <CrudPanel<Subject>
      title="ข้อมูลรายวิชา"
      subtitle="จัดการรหัสวิชา ชื่อวิชา จำนวนชั่วโมงทฤษฎี/ปฏิบัติ (ท.-ป.-น.) คาบสอนมาตรฐาน และระดับชั้น"
      addButtonLabel="เพิ่มรายวิชา"
      items={dataset.subjects}
      searchPlaceholder="ค้นหาด้วยรหัสวิชา หรือชื่อรายวิชา..."
      getSearchText={(s) => `${s.code} ${s.name} ${s.level}`}
      filterLabel="ระดับชั้น"
      filterOptions={EDUCATION_LEVELS.map((lvl) => ({
        value: lvl,
        label: lvl,
      }))}
      matchesFilter={(s, val) => s.level === val}
      getItemLabel={(s) => `${s.code} ${s.name}`}
      createEmpty={() => ({
        id: generateId('sub'),
        code: '',
        name: '',
        theoryHours: 1,
        practiceHours: 2,
        credits: 2,
        defaultWeeklyHours: 3,
        level: 'ปวช. 1',
        departmentId: dataset.departments[0]?.id ?? '',
      })}
      validate={(draft) => {
        if (!draft.code.trim()) return 'กรุณากรอกรหัสวิชา';
        if (!draft.name.trim()) return 'กรุณากรอกชื่อรายวิชา';
        if (draft.defaultWeeklyHours <= 0) {
          return 'จำนวนคาบ/สัปดาห์มาตรฐานต้องมากกว่า 0';
        }
        return null;
      }}
      columns={[
        {
          key: 'code',
          header: 'รหัสวิชา',
          render: (s) => (
            <span className="font-mono text-xs font-semibold text-slate-700">
              {s.code}
            </span>
          ),
        },
        {
          key: 'name',
          header: 'ชื่อรายวิชา',
          render: (s) => (
            <div>
              <div className="font-semibold text-slate-900">{s.name}</div>
              <div className="text-xs text-slate-500">
                {deptMap.get(s.departmentId) ?? 'ไม่ระบุแผนก'}
              </div>
            </div>
          ),
        },
        {
          key: 'level',
          header: 'ระดับชั้น',
          align: 'center',
          render: (s) => (
            <span className="inline-flex rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-700">
              {s.level}
            </span>
          ),
        },
        {
          key: 'tpn',
          header: 'ท.-ป.-น.',
          align: 'center',
          render: (s) => (
            <span className="font-mono text-xs text-slate-700">
              {s.theoryHours}-{s.practiceHours}-{s.credits}
            </span>
          ),
        },
        {
          key: 'defaultWeeklyHours',
          header: 'คาบ/สัปดาห์',
          align: 'center',
          render: (s) => (
            <span className="font-semibold text-slate-800">
              {s.defaultWeeklyHours} ชม.
            </span>
          ),
        },
      ]}
      renderForm={(draft, setDraft) => (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <FormField label="รหัสวิชา" required>
            <input
              type="text"
              value={draft.code}
              onChange={(e) => setDraft({ ...draft, code: e.target.value })}
              placeholder="เช่น 31901-2008"
              className={inputClassName}
            />
          </FormField>

          <FormField label="ระดับชั้น" required>
            <select
              value={draft.level}
              onChange={(e) =>
                setDraft({ ...draft, level: e.target.value as EducationLevel })
              }
              className={selectClassName}
            >
              {EDUCATION_LEVELS.map((lvl) => (
                <option key={lvl} value={lvl}>
                  {lvl}
                </option>
              ))}
            </select>
          </FormField>

          <FormField label="ชื่อรายวิชา" required className="sm:col-span-2">
            <input
              type="text"
              value={draft.name}
              onChange={(e) => setDraft({ ...draft, name: e.target.value })}
              placeholder="เช่น การพัฒนาซอฟต์แวร์รูปแบบเดฟออฟส์ (DevOps)"
              className={inputClassName}
            />
          </FormField>

          <div className="grid grid-cols-4 gap-3 sm:col-span-2">
            <FormField label="ทฤษฎี (ท.)">
              <input
                type="number"
                min={0}
                value={draft.theoryHours}
                onChange={(e) =>
                  setDraft({ ...draft, theoryHours: Number(e.target.value) || 0 })
                }
                className={inputClassName}
              />
            </FormField>
            <FormField label="ปฏิบัติ (ป.)">
              <input
                type="number"
                min={0}
                value={draft.practiceHours}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    practiceHours: Number(e.target.value) || 0,
                  })
                }
                className={inputClassName}
              />
            </FormField>
            <FormField label="หน่วยกิต (น.)">
              <input
                type="number"
                min={0}
                value={draft.credits}
                onChange={(e) =>
                  setDraft({ ...draft, credits: Number(e.target.value) || 0 })
                }
                className={inputClassName}
              />
            </FormField>
            <FormField label="ชม./สัปดาห์" required>
              <input
                type="number"
                min={1}
                max={20}
                value={draft.defaultWeeklyHours}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    defaultWeeklyHours: Number(e.target.value) || 1,
                  })
                }
                className={inputClassName}
              />
            </FormField>
          </div>

          <FormField label="แผนกวิชา" className="sm:col-span-2">
            <select
              value={draft.departmentId}
              onChange={(e) =>
                setDraft({ ...draft, departmentId: e.target.value })
              }
              className={selectClassName}
            >
              <option value="">-- เลือกแผนกวิชา --</option>
              {dataset.departments.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.code} - {d.name}
                </option>
              ))}
            </select>
          </FormField>
        </div>
      )}
      onSave={onSave}
      onDelete={onDelete}
    />
  );
};
