import React from 'react';
import {
  TEACHER_MAX_WEEKLY_PERIODS,
  TEACHER_MIN_WEEKLY_PERIODS,
} from '../../constants/schedule';
import type { AppDataset, Teacher } from '../../types/models';
import { generateId } from '../../utils/scheduleHelpers';
import {
  CrudPanel,
  FormField,
  inputClassName,
  selectClassName,
} from './CrudPanel';

interface TeachersPanelProps {
  dataset: AppDataset;
  onSave: (teacher: Teacher) => void | Promise<void>;
  onDelete: (id: string) => void | Promise<void>;
}

export const TeachersPanel: React.FC<TeachersPanelProps> = ({
  dataset,
  onSave,
  onDelete,
}) => {
  const deptMap = new Map(dataset.departments.map((d) => [d.id, d.name]));

  return (
    <CrudPanel<Teacher>
      title="ข้อมูลครูผู้สอน"
      subtitle="จัดการรายชื่อครู วุฒิการศึกษา ตำแหน่งพิเศษ แผนกวิชา และเกณฑ์คาบสอนต่อสัปดาห์"
      addButtonLabel="เพิ่มครูผู้สอน"
      items={dataset.teachers}
      searchPlaceholder="ค้นหาด้วยรหัสครู ชื่อ-สกุล ชื่อเล่น หรือตำแหน่ง..."
      getSearchText={(t) =>
        `${t.code} ${t.fullName} ${t.nickname ?? ''} ${t.education} ${t.specialPosition}`
      }
      getItemLabel={(t) => `${t.code} ${t.fullName}`}
      createEmpty={() => ({
        id: generateId('t'),
        code: '',
        fullName: '',
        nickname: '',
        education: '',
        specialPosition: '',
        departmentId: dataset.departments[0]?.id ?? '',
        minHours: TEACHER_MIN_WEEKLY_PERIODS,
        maxHours: TEACHER_MAX_WEEKLY_PERIODS,
        unavailableSlots: [],
      })}
      validate={(draft) => {
        if (!draft.code.trim()) return 'กรุณากรอกรหัสครู';
        if (!draft.fullName.trim()) return 'กรุณากรอกชื่อ-สกุลครูผู้สอน';
        if (draft.minHours < 0 || draft.maxHours < draft.minHours) {
          return 'ช่วงชั่วโมงสอนต่ำสุด-สูงสุดไม่ถูกต้อง';
        }
        return null;
      }}
      columns={[
        {
          key: 'code',
          header: 'รหัสครู',
          render: (t) => (
            <span className="font-mono text-xs font-semibold text-slate-700">
              {t.code}
            </span>
          ),
        },
        {
          key: 'fullName',
          header: 'ชื่อ-สกุล',
          render: (t) => (
            <div>
              <div className="font-semibold text-slate-900">
                {t.fullName}
                {t.nickname ? (
                  <span className="ml-1.5 text-xs font-normal text-slate-500">
                    ({t.nickname})
                  </span>
                ) : null}
              </div>
              <div className="text-xs text-slate-500">
                {deptMap.get(t.departmentId) ?? 'ไม่ระบุแผนก'}
              </div>
            </div>
          ),
        },
        {
          key: 'education',
          header: 'วุฒิการศึกษา',
          render: (t) => (
            <span className="text-xs text-slate-700">{t.education || '-'}</span>
          ),
        },
        {
          key: 'specialPosition',
          header: 'ตำแหน่งพิเศษ',
          render: (t) => (
            <span className="text-xs text-slate-600">
              {t.specialPosition || '-'}
            </span>
          ),
        },
        {
          key: 'hours',
          header: 'เกณฑ์คาบ/สัปดาห์',
          align: 'center',
          render: (t) => (
            <span className="inline-flex rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-700">
              {t.minHours}–{t.maxHours} คาบ
            </span>
          ),
        },
      ]}
      renderForm={(draft, setDraft) => (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <FormField label="รหัสครู" required>
            <input
              type="text"
              value={draft.code}
              onChange={(e) => setDraft({ ...draft, code: e.target.value })}
              placeholder="เช่น 901001"
              className={inputClassName}
            />
          </FormField>

          <FormField label="ชื่อเล่น (ถ้ามี)">
            <input
              type="text"
              value={draft.nickname ?? ''}
              onChange={(e) => setDraft({ ...draft, nickname: e.target.value })}
              placeholder="เช่น อ.โจ้"
              className={inputClassName}
            />
          </FormField>

          <FormField label="ชื่อ-สกุล" required className="sm:col-span-2">
            <input
              type="text"
              value={draft.fullName}
              onChange={(e) => setDraft({ ...draft, fullName: e.target.value })}
              placeholder="เช่น นายปริญญา จำเนียรพล"
              className={inputClassName}
            />
          </FormField>

          <FormField label="วุฒิการศึกษา">
            <input
              type="text"
              value={draft.education}
              onChange={(e) => setDraft({ ...draft, education: e.target.value })}
              placeholder="เช่น วิทยาศาสตรมหาบัณฑิต"
              className={inputClassName}
            />
          </FormField>

          <FormField label="แผนกวิชา">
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

          <FormField label="ตำแหน่งพิเศษ / หน้าที่พิเศษ" className="sm:col-span-2">
            <input
              type="text"
              value={draft.specialPosition}
              onChange={(e) =>
                setDraft({ ...draft, specialPosition: e.target.value })
              }
              placeholder="เช่น หัวหน้าแผนกวิชาเทคโนโลยีสารสนเทศ"
              className={inputClassName}
            />
          </FormField>

          <FormField label="คาบสอนขั้นต่ำ (คาบ/สัปดาห์)" required>
            <input
              type="number"
              min={0}
              max={55}
              value={draft.minHours}
              onChange={(e) =>
                setDraft({ ...draft, minHours: Number(e.target.value) || 0 })
              }
              className={inputClassName}
            />
          </FormField>

          <FormField label="คาบสอนสูงสุด (คาบ/สัปดาห์)" required>
            <input
              type="number"
              min={1}
              max={55}
              value={draft.maxHours}
              onChange={(e) =>
                setDraft({ ...draft, maxHours: Number(e.target.value) || 50 })
              }
              className={inputClassName}
            />
          </FormField>
        </div>
      )}
      onSave={onSave}
      onDelete={onDelete}
    />
  );
};
