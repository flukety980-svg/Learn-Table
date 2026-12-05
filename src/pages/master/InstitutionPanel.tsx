import React, { useEffect, useState } from 'react';
import { CheckCircle2, Image as ImageIcon, Save, School, Trash2 } from 'lucide-react';
import type { AppDataset, InstitutionSettings } from '../../types/models';
import { FormField, inputClassName, selectClassName } from './CrudPanel';

interface InstitutionPanelProps {
  dataset: AppDataset;
  onSaveInstitution: (institution: InstitutionSettings) => void | Promise<void>;
}

const SIGNATORY_FIELDS = [
  { key: 'departmentHead' as const, label: 'ผู้ลงนามที่ 1 (หัวหน้าแผนกวิชา)' },
  { key: 'curriculumHead' as const, label: 'ผู้ลงนามที่ 2 (หัวหน้างานพัฒนาหลักสูตรฯ)' },
  { key: 'deputyAcademic' as const, label: 'ผู้ลงนามที่ 3 (รองผู้อำนวยการฝ่ายวิชาการ)' },
  { key: 'director' as const, label: 'ผู้ลงนามที่ 4 (ผู้อำนวยการ)' },
];

export const InstitutionPanel: React.FC<InstitutionPanelProps> = ({
  dataset,
  onSaveInstitution,
}) => {
  const [form, setForm] = useState<InstitutionSettings>(() =>
    structuredClone(dataset.institution)
  );
  const [isSaving, setIsSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);

  useEffect(() => {
    setForm(structuredClone(dataset.institution));
  }, [dataset.institution]);

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setForm((prev) => ({ ...prev, logoUrl: reader.result as string }));
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    setSavedNotice(false);
    try {
      await onSaveInstitution(form);
      setSavedNotice(true);
      setTimeout(() => setSavedNotice(false), 3000);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <form onSubmit={(e) => void handleSubmit(e)} className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h3 className="text-base font-bold text-slate-900">
            ข้อมูลชื่อสถานศึกษา โลโก้ และผู้ลงนามท้ายตารางสอน
          </h3>
          <p className="text-xs text-slate-500">
            ข้อมูลส่วนนี้จะแสดงบนหัวตารางและท้ายเอกสารพิมพ์ตารางสอน (A4 แนวนอน)
          </p>
        </div>

        <div className="flex items-center gap-3">
          {savedNotice && (
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
              <CheckCircle2 className="h-4 w-4" />
              บันทึกข้อมูลเรียบร้อย
            </span>
          )}
          <button
            type="submit"
            disabled={isSaving}
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2 text-sm font-semibold text-white shadow-xs hover:bg-indigo-700 disabled:opacity-50"
          >
            <Save className="h-4 w-4" />
            <span>{isSaving ? 'กำลังบันทึก...' : 'บันทึกการตั้งค่า'}</span>
          </button>
        </div>
      </div>

      {/* Institution General Info */}
      <div className="grid grid-cols-1 gap-6 rounded-2xl border border-slate-200 bg-white p-5 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          <FormField label="ชื่อสถานศึกษา" required>
            <input
              type="text"
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="เช่น วิทยาลัยเทคนิคระยอง"
              className={inputClassName}
            />
          </FormField>

          <FormField label="ภาคเรียนที่ใช้งานปัจจุบัน" required>
            <select
              value={form.activeSemesterId}
              onChange={(e) =>
                setForm({ ...form, activeSemesterId: e.target.value })
              }
              className={selectClassName}
            >
              {dataset.semesters.map((sem) => (
                <option key={sem.id} value={sem.id}>
                  ภาคเรียน {sem.label}
                </option>
              ))}
            </select>
          </FormField>

          <FormField
            label="URL โลโก้สถานศึกษา (หรืออัปโหลดรูปภาพด้านขวา)"
            hint="รองรับ URL รูปภาพ หรือ Data URL จากการอัปโหลด"
          >
            <input
              type="text"
              value={form.logoUrl ?? ''}
              onChange={(e) => setForm({ ...form, logoUrl: e.target.value })}
              placeholder="https://... หรืออัปโหลดไฟล์ภาพ"
              className={inputClassName}
            />
          </FormField>
        </div>

        {/* Logo Preview Box */}
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-slate-50/70 p-4 text-center">
          {form.logoUrl ? (
            <img
              src={form.logoUrl}
              alt="โลโก้สถานศึกษา"
              className="h-24 w-24 rounded-xl bg-white object-contain p-2 shadow-2xs ring-1 ring-slate-200"
            />
          ) : (
            <div className="flex h-24 w-24 items-center justify-center rounded-xl bg-white text-slate-300 ring-1 ring-slate-200">
              <School className="h-10 w-10" />
            </div>
          )}

          <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50">
              <ImageIcon className="h-3.5 w-3.5" />
              <span>อัปโหลดโลโก้</span>
              <input
                type="file"
                accept="image/*"
                onChange={handleLogoUpload}
                className="hidden"
              />
            </label>
            {form.logoUrl && (
              <button
                type="button"
                onClick={() => setForm({ ...form, logoUrl: '' })}
                className="inline-flex items-center gap-1 rounded-xl border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-xs font-medium text-rose-700 hover:bg-rose-100"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>ล้าง</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* 4 Signatories */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5">
        <h4 className="mb-4 text-sm font-bold text-slate-900">
          รายชื่อผู้ลงนามท้ายตารางสอน (4 ตำแหน่ง)
        </h4>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {SIGNATORY_FIELDS.map(({ key, label }) => {
            const sig = form.signatories[key];
            return (
              <div
                key={key}
                className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/50 p-4"
              >
                <div className="text-xs font-bold text-indigo-700">{label}</div>
                <FormField label="ชื่อตำแหน่ง">
                  <input
                    type="text"
                    value={sig.role}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        signatories: {
                          ...form.signatories,
                          [key]: { ...sig, role: e.target.value },
                        },
                      })
                    }
                    className={inputClassName}
                  />
                </FormField>
                <FormField label="ชื่อ-สกุล ผู้ลงนาม">
                  <input
                    type="text"
                    value={sig.name}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        signatories: {
                          ...form.signatories,
                          [key]: { ...sig, name: e.target.value },
                        },
                      })
                    }
                    className={inputClassName}
                  />
                </FormField>
              </div>
            );
          })}
        </div>
      </div>
    </form>
  );
};
