import React from 'react';
import type { AppDataset, Classroom, ClassroomType } from '../../types/models';
import {
  CLASSROOM_TYPE_LABELS,
  generateId,
} from '../../utils/scheduleHelpers';
import {
  CrudPanel,
  FormField,
  inputClassName,
  selectClassName,
} from './CrudPanel';

interface ClassroomsPanelProps {
  dataset: AppDataset;
  onSave: (classroom: Classroom) => void | Promise<void>;
  onDelete: (id: string) => void | Promise<void>;
}

const CLASSROOM_TYPES: ClassroomType[] = [
  'lecture',
  'lab',
  'workplace',
  'activity',
];

const TYPE_BADGE_CLASS: Record<ClassroomType, string> = {
  lecture: 'bg-sky-50 text-sky-700',
  lab: 'bg-teal-50 text-teal-700',
  workplace: 'bg-amber-50 text-amber-700',
  activity: 'bg-purple-50 text-purple-700',
};

export const ClassroomsPanel: React.FC<ClassroomsPanelProps> = ({
  dataset,
  onSave,
  onDelete,
}) => {
  const deptMap = new Map(dataset.departments.map((d) => [d.id, d.name]));

  return (
    <CrudPanel<Classroom>
      title="ข้อมูลห้องเรียนและสถานที่เรียน"
      subtitle="จัดการรหัสห้องเรียน ชื่อห้อง ประเภทห้องเรียน ความจุ และแผนกวิชา"
      addButtonLabel="เพิ่มห้องเรียน"
      items={dataset.classrooms}
      searchPlaceholder="ค้นหาด้วยรหัสห้อง หรือชื่อห้องเรียน..."
      getSearchText={(r) =>
        `${r.code} ${r.name} ${CLASSROOM_TYPE_LABELS[r.type]}`
      }
      filterLabel="ประเภท"
      filterOptions={CLASSROOM_TYPES.map((t) => ({
        value: t,
        label: CLASSROOM_TYPE_LABELS[t],
      }))}
      matchesFilter={(r, val) => r.type === val}
      getItemLabel={(r) => `${r.code} - ${r.name}`}
      createEmpty={() => ({
        id: generateId('rm'),
        code: '',
        name: '',
        type: 'lab',
        capacity: 40,
        departmentId: dataset.departments[0]?.id ?? '',
      })}
      validate={(draft) => {
        if (!draft.code.trim()) return 'กรุณากรอกรหัสห้องเรียน';
        if (!draft.name.trim()) return 'กรุณากรอกชื่อห้องเรียน';
        if (draft.capacity <= 0) return 'ความจุห้องเรียนต้องมากกว่า 0';
        return null;
      }}
      columns={[
        {
          key: 'code',
          header: 'รหัสห้อง',
          render: (r) => (
            <span className="font-mono text-xs font-bold text-slate-800">
              {r.code}
            </span>
          ),
        },
        {
          key: 'name',
          header: 'ชื่อห้องเรียน / สถานที่',
          render: (r) => (
            <div>
              <div className="font-semibold text-slate-900">{r.name}</div>
              <div className="text-xs text-slate-500">
                {deptMap.get(r.departmentId) ?? 'ไม่ระบุแผนก'}
              </div>
            </div>
          ),
        },
        {
          key: 'type',
          header: 'ประเภท',
          align: 'center',
          render: (r) => (
            <span
              className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${TYPE_BADGE_CLASS[r.type]}`}
            >
              {CLASSROOM_TYPE_LABELS[r.type]}
            </span>
          ),
        },
        {
          key: 'capacity',
          header: 'ความจุ',
          align: 'center',
          render: (r) => (
            <span className="font-semibold text-slate-700">
              {r.capacity} ที่นั่ง
            </span>
          ),
        },
      ]}
      renderForm={(draft, setDraft) => (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <FormField label="รหัสห้องเรียน" required>
            <input
              type="text"
              value={draft.code}
              onChange={(e) => setDraft({ ...draft, code: e.target.value })}
              placeholder="เช่น IT4"
              className={inputClassName}
            />
          </FormField>

          <FormField label="ประเภทห้องเรียน" required>
            <select
              value={draft.type}
              onChange={(e) =>
                setDraft({ ...draft, type: e.target.value as ClassroomType })
              }
              className={selectClassName}
            >
              {CLASSROOM_TYPES.map((type) => (
                <option key={type} value={type}>
                  {CLASSROOM_TYPE_LABELS[type]}
                </option>
              ))}
            </select>
          </FormField>

          <FormField
            label="ชื่อห้องเรียน / สถานที่"
            required
            className="sm:col-span-2"
          >
            <input
              type="text"
              value={draft.name}
              onChange={(e) => setDraft({ ...draft, name: e.target.value })}
              placeholder="เช่น ห้องปฏิบัติการซอฟต์แวร์ IT4"
              className={inputClassName}
            />
          </FormField>

          <FormField label="ความจุ (ที่นั่ง/คน)" required>
            <input
              type="number"
              min={1}
              max={1000}
              value={draft.capacity}
              onChange={(e) =>
                setDraft({ ...draft, capacity: Number(e.target.value) || 0 })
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
        </div>
      )}
      onSave={onSave}
      onDelete={onDelete}
    />
  );
};
