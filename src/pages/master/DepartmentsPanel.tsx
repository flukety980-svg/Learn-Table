import React from 'react';
import type { AppDataset, Department } from '../../types/models';
import { generateId } from '../../utils/scheduleHelpers';
import { CrudPanel, FormField, inputClassName } from './CrudPanel';

interface DepartmentsPanelProps {
  dataset: AppDataset;
  onSave: (department: Department) => void | Promise<void>;
  onDelete: (id: string) => void | Promise<void>;
}

export const DepartmentsPanel: React.FC<DepartmentsPanelProps> = ({
  dataset,
  onSave,
  onDelete,
}) => {
  return (
    <CrudPanel<Department>
      title="ข้อมูลแผนกวิชา"
      subtitle="จัดการรหัสและชื่อแผนกวิชาภายในสถานศึกษา"
      addButtonLabel="เพิ่มแผนกวิชา"
      items={dataset.departments}
      searchPlaceholder="ค้นหาด้วยรหัสหรือชื่อแผนกวิชา..."
      getSearchText={(d) => `${d.code} ${d.name}`}
      getItemLabel={(d) => `${d.code} ${d.name}`}
      createEmpty={() => ({
        id: generateId('dept'),
        code: '',
        name: '',
      })}
      validate={(draft) => {
        if (!draft.code.trim()) return 'กรุณากรอกรหัสแผนกวิชา';
        if (!draft.name.trim()) return 'กรุณากรอกชื่อแผนกวิชา';
        return null;
      }}
      columns={[
        {
          key: 'code',
          header: 'รหัสแผนก',
          render: (d) => (
            <span className="font-mono text-xs font-semibold text-slate-700">
              {d.code}
            </span>
          ),
        },
        {
          key: 'name',
          header: 'ชื่อแผนกวิชา',
          render: (d) => (
            <span className="font-semibold text-slate-900">{d.name}</span>
          ),
        },
      ]}
      renderForm={(draft, setDraft) => (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <FormField label="รหัสแผนกวิชา" required>
            <input
              type="text"
              value={draft.code}
              onChange={(e) => setDraft({ ...draft, code: e.target.value })}
              placeholder="เช่น 901"
              className={inputClassName}
            />
          </FormField>
          <FormField label="ชื่อแผนกวิชา" required className="sm:col-span-2">
            <input
              type="text"
              value={draft.name}
              onChange={(e) => setDraft({ ...draft, name: e.target.value })}
              placeholder="เช่น เทคโนโลยีสารสนเทศและการสื่อสาร"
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
