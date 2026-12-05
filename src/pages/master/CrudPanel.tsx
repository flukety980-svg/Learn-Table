import React, { useMemo, useState } from 'react';
import { Pencil, Plus, Search, Trash2, X } from 'lucide-react';
import { ConfirmModal } from '../../components/ConfirmModal';

export const inputClassName =
  'w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20';

export const selectClassName =
  'w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20';

export const FormField: React.FC<{
  label: string;
  required?: boolean;
  hint?: string;
  children: React.ReactNode;
  className?: string;
}> = ({ label, required, hint, children, className = '' }) => (
  <label className={`block space-y-1.5 ${className}`}>
    <span className="block text-xs font-semibold text-slate-700">
      {label}
      {required && <span className="ml-0.5 text-rose-500">*</span>}
    </span>
    {children}
    {hint && <span className="block text-[11px] text-slate-400">{hint}</span>}
  </label>
);

export interface CrudColumn<T> {
  key: string;
  header: string;
  align?: 'left' | 'center' | 'right';
  className?: string;
  render: (item: T) => React.ReactNode;
}

export interface CrudFilterOption {
  value: string;
  label: string;
}

interface CrudPanelProps<T extends { id: string }> {
  title: string;
  subtitle: string;
  addButtonLabel: string;
  items: T[];
  columns: CrudColumn<T>[];
  searchPlaceholder?: string;
  getSearchText: (item: T) => string;
  filterLabel?: string;
  filterOptions?: CrudFilterOption[];
  matchesFilter?: (item: T, filterValue: string) => boolean;
  createEmpty: () => T;
  getItemLabel: (item: T) => string;
  validate?: (draft: T) => string | null;
  renderForm: (
    draft: T,
    setDraft: React.Dispatch<React.SetStateAction<T>>,
    isEdit: boolean
  ) => React.ReactNode;
  onSave: (item: T) => void | Promise<void>;
  onDelete: (id: string) => void | Promise<void>;
  modalMaxWidth?: string;
}

export function CrudPanel<T extends { id: string }>({
  title,
  subtitle,
  addButtonLabel,
  items,
  columns,
  searchPlaceholder = 'ค้นหา...',
  getSearchText,
  filterLabel,
  filterOptions,
  matchesFilter,
  createEmpty,
  getItemLabel,
  validate,
  renderForm,
  onSave,
  onDelete,
  modalMaxWidth = 'max-w-2xl',
}: CrudPanelProps<T>) {
  const [search, setSearch] = useState('');
  const [filterValue, setFilterValue] = useState('ALL');
  const [modalOpen, setModalOpen] = useState(false);
  const [isEdit, setIsEdit] = useState(false);
  const [draft, setDraft] = useState<T>(() => createEmpty());
  const [formError, setFormError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<T | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((item) => {
      if (
        filterValue !== 'ALL' &&
        matchesFilter &&
        !matchesFilter(item, filterValue)
      ) {
        return false;
      }
      if (!q) return true;
      return getSearchText(item).toLowerCase().includes(q);
    });
  }, [items, search, filterValue, matchesFilter, getSearchText]);

  const openCreate = () => {
    setIsEdit(false);
    setDraft(createEmpty());
    setFormError(null);
    setModalOpen(true);
  };

  const openEdit = (item: T) => {
    setIsEdit(true);
    setDraft(structuredClone(item));
    setFormError(null);
    setModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (validate) {
      const error = validate(draft);
      if (error) {
        setFormError(error);
        return;
      }
    }
    setFormError(null);
    setIsSaving(true);
    try {
      await onSave(draft);
      setModalOpen(false);
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : 'เกิดข้อผิดพลาดในการบันทึกข้อมูล'
      );
    } finally {
      setIsSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setIsDeleting(true);
    try {
      await onDelete(deleteTarget.id);
      setDeleteTarget(null);
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Header & Controls */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h3 className="text-base font-bold text-slate-900">{title}</h3>
          <p className="text-xs text-slate-500">{subtitle}</p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-indigo-700"
        >
          <Plus className="h-4 w-4" />
          <span>{addButtonLabel}</span>
        </button>
      </div>

      {/* Search & Filter */}
      <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={searchPlaceholder}
            className="w-full rounded-xl border border-slate-200 bg-white py-2 pr-3 pl-9 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
          />
        </div>
        {filterOptions && filterOptions.length > 0 && (
          <div className="flex items-center gap-2 sm:w-56">
            {filterLabel && (
              <span className="shrink-0 text-xs font-medium text-slate-500">
                {filterLabel}:
              </span>
            )}
            <select
              value={filterValue}
              onChange={(e) => setFilterValue(e.target.value)}
              className={selectClassName}
            >
              <option value="ALL">ทั้งหมด</option>
              {filterOptions.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {/* Table */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200 text-sm">
            <thead className="bg-slate-50 text-xs font-semibold text-slate-600">
              <tr>
                {columns.map((col) => (
                  <th
                    key={col.key}
                    className={`px-4 py-3 ${
                      col.align === 'center'
                        ? 'text-center'
                        : col.align === 'right'
                          ? 'text-right'
                          : 'text-left'
                    } ${col.className ?? ''}`}
                  >
                    {col.header}
                  </th>
                ))}
                <th className="w-28 px-4 py-3 text-right">จัดการ</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 bg-white">
              {filteredItems.length === 0 ? (
                <tr>
                  <td
                    colSpan={columns.length + 1}
                    className="px-4 py-10 text-center text-sm text-slate-500"
                  >
                    ไม่พบข้อมูลที่ตรงกับเงื่อนไข
                  </td>
                </tr>
              ) : (
                filteredItems.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50/70">
                    {columns.map((col) => (
                      <td
                        key={col.key}
                        className={`px-4 py-3 ${
                          col.align === 'center'
                            ? 'text-center'
                            : col.align === 'right'
                              ? 'text-right'
                              : 'text-left'
                        } ${col.className ?? ''}`}
                      >
                        {col.render(item)}
                      </td>
                    ))}
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openEdit(item)}
                          title="แก้ไข"
                          className="rounded-lg p-1.5 text-slate-500 hover:bg-indigo-50 hover:text-indigo-600"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(item)}
                          title="ลบ"
                          className="rounded-lg p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-600"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        <div className="border-t border-slate-100 bg-slate-50/60 px-4 py-2 text-xs text-slate-500">
          แสดง {filteredItems.length} จากทั้งหมด {items.length} รายการ
        </div>
      </div>

      {/* Create / Edit Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
        >
          <div
            className={`w-full ${modalMaxWidth} max-h-[90vh] overflow-y-auto rounded-2xl bg-white p-6 shadow-xl ring-1 ring-slate-200`}
          >
            <div className="mb-4 flex items-center justify-between border-b border-slate-100 pb-3">
              <h4 className="text-base font-bold text-slate-900">
                {isEdit ? `แก้ไขข้อมูล: ${getItemLabel(draft)}` : addButtonLabel}
              </h4>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
                aria-label="ปิด"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
              {formError && (
                <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
                  {formError}
                </div>
              )}

              {renderForm(draft, setDraft, isEdit)}

              <div className="flex justify-end gap-2.5 border-t border-slate-100 pt-4">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  disabled={isSaving}
                  className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                >
                  ยกเลิก
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="rounded-xl bg-indigo-600 px-5 py-2 text-sm font-semibold text-white shadow-xs hover:bg-indigo-700 disabled:opacity-50"
                >
                  {isSaving ? 'กำลังบันทึก...' : 'บันทึกข้อมูล'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation */}
      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="ยืนยันการลบข้อมูล"
        description={
          deleteTarget
            ? `คุณต้องการลบ "${getItemLabel(deleteTarget)}" ออกจากระบบใช่หรือไม่?`
            : ''
        }
        confirmLabel="ลบข้อมูล"
        variant="danger"
        isLoading={isDeleting}
        onConfirm={() => void handleConfirmDelete()}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
