import React from 'react';
import type {
  AppDataset,
  EducationLevel,
  StudentGroup,
} from '../../types/models';
import { EDUCATION_LEVELS, generateId } from '../../utils/scheduleHelpers';
import {
  CrudPanel,
  FormField,
  inputClassName,
  selectClassName,
} from './CrudPanel';

interface StudentGroupsPanelProps {
  dataset: AppDataset;
  onSave: (group: StudentGroup) => void | Promise<void>;
  onDelete: (id: string) => void | Promise<void>;
}

export const StudentGroupsPanel: React.FC<StudentGroupsPanelProps> = ({
  dataset,
  onSave,
  onDelete,
}) => {
  const teacherMap = new Map(dataset.teachers.map((t) => [t.id, t.fullName]));

  return (
    <CrudPanel<StudentGroup>
      title="ข้อมูลกลุ่มเรียน"
      subtitle="จัดการรหัสกลุ่มเรียน ชื่อย่อ ระดับชั้น จำนวนนักศึกษา และครูที่ปรึกษา"
      addButtonLabel="เพิ่มกลุ่มเรียน"
      items={dataset.studentGroups}
      searchPlaceholder="ค้นหาด้วยรหัสกลุ่มเรียน ชื่อกลุ่ม ชื่อย่อ หรือหมายเหตุ..."
      getSearchText={(g) =>
        `${g.code} ${g.name} ${g.shortName} ${g.level} ${g.note ?? ''}`
      }
      filterLabel="ระดับชั้น"
      filterOptions={EDUCATION_LEVELS.map((lvl) => ({
        value: lvl,
        label: lvl,
      }))}
      matchesFilter={(g, val) => g.level === val}
      getItemLabel={(g) => `${g.shortName} (${g.code})`}
      createEmpty={() => ({
        id: generateId('grp'),
        code: '',
        name: '',
        shortName: '',
        level: 'ปวช. 1',
        studentCount: 25,
        note: '',
        departmentId: dataset.departments[0]?.id ?? '',
        advisorTeacherId: '',
      })}
      validate={(draft) => {
        if (!draft.code.trim()) return 'กรุณากรอกรหัสกลุ่มเรียน';
        if (!draft.name.trim()) return 'กรุณากรอกชื่อกลุ่มเรียน';
        if (!draft.shortName.trim()) return 'กรุณากรอกชื่อย่อกลุ่มเรียน';
        return null;
      }}
      columns={[
        {
          key: 'code',
          header: 'รหัสกลุ่มเรียน',
          render: (g) => (
            <span className="font-mono text-xs font-semibold text-slate-700">
              {g.code}
            </span>
          ),
        },
        {
          key: 'shortName',
          header: 'ชื่อย่อ / ชื่อกลุ่มเรียน',
          render: (g) => (
            <div>
              <div className="flex items-center gap-2">
                <span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-bold text-slate-800">
                  {g.shortName}
                </span>
                <span className="font-medium text-slate-900">{g.name}</span>
              </div>
              {g.note && (
                <div className="mt-0.5 text-xs text-amber-700">
                  หมายเหตุ: {g.note}
                </div>
              )}
            </div>
          ),
        },
        {
          key: 'level',
          header: 'ระดับชั้น',
          align: 'center',
          render: (g) => (
            <span className="inline-flex rounded-full bg-violet-50 px-2.5 py-0.5 text-xs font-semibold text-violet-700">
              {g.level}
            </span>
          ),
        },
        {
          key: 'studentCount',
          header: 'จำนวนนักศึกษา',
          align: 'center',
          render: (g) => (
            <span className="font-semibold text-slate-800">
              {g.studentCount} คน
            </span>
          ),
        },
        {
          key: 'advisor',
          header: 'ครูที่ปรึกษา',
          render: (g) => (
            <span className="text-xs text-slate-600">
              {g.advisorTeacherId
                ? teacherMap.get(g.advisorTeacherId) ?? '-'
                : '-'}
            </span>
          ),
        },
      ]}
      renderForm={(draft, setDraft) => (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <FormField label="รหัสกลุ่มเรียน" required>
            <input
              type="text"
              value={draft.code}
              onChange={(e) => setDraft({ ...draft, code: e.target.value })}
              placeholder="เช่น 693190101"
              className={inputClassName}
            />
          </FormField>

          <FormField label="ชื่อย่อกลุ่มเรียน" required>
            <input
              type="text"
              value={draft.shortName}
              onChange={(e) =>
                setDraft({ ...draft, shortName: e.target.value })
              }
              placeholder="เช่น สIT.1/1"
              className={inputClassName}
            />
          </FormField>

          <FormField label="ชื่อกลุ่มเรียนเต็ม" required className="sm:col-span-2">
            <input
              type="text"
              value={draft.name}
              onChange={(e) => setDraft({ ...draft, name: e.target.value })}
              placeholder="เช่น เทคโนโลยีสารสนเทศ 1/1"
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

          <FormField label="จำนวนนักศึกษา (คน)" required>
            <input
              type="number"
              min={0}
              max={200}
              value={draft.studentCount}
              onChange={(e) =>
                setDraft({
                  ...draft,
                  studentCount: Number(e.target.value) || 0,
                })
              }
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

          <FormField label="ครูที่ปรึกษา">
            <select
              value={draft.advisorTeacherId ?? ''}
              onChange={(e) =>
                setDraft({
                  ...draft,
                  advisorTeacherId: e.target.value || undefined,
                })
              }
              className={selectClassName}
            >
              <option value="">-- ไม่ระบุ --</option>
              {dataset.teachers.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.code} - {t.fullName}
                </option>
              ))}
            </select>
          </FormField>

          <FormField label="หมายเหตุกลุ่ม (ถ้ามี)" className="sm:col-span-2">
            <input
              type="text"
              value={draft.note ?? ''}
              onChange={(e) => setDraft({ ...draft, note: e.target.value })}
              placeholder="เช่น จบ.ม.6,ต่างสาขา"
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
