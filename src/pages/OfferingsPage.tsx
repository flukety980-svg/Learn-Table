import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Filter,
  Layers,
  Pencil,
  Plus,
  Search,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { ConfirmModal } from '../components/ConfirmModal';
import {
  TEACHER_MAX_WEEKLY_PERIODS,
  TEACHER_MIN_WEEKLY_PERIODS,
} from '../constants/schedule';
import type { CollectionKey } from '../services/dataStore';
import type { AppDataset, CourseOffering } from '../types/models';
import {
  generateId,
  getBlockPatternPresets,
  getDefaultBlockPattern,
  getTeacherLoadSummaries,
} from '../utils/scheduleHelpers';
import { FormField, inputClassName, selectClassName } from './master/CrudPanel';

export interface OfferingsPageProps {
  dataset: AppDataset;
  onUpsertItem: <K extends CollectionKey>(
    key: K,
    item: AppDataset[K][number]
  ) => void | Promise<void>;
  onRemoveItem: <K extends CollectionKey>(
    key: K,
    id: string
  ) => void | Promise<void>;
}

function parseBlockPatternInput(raw: string): number[] {
  return raw
    .split(/[,\s+]+/)
    .map((part) => Number(part.trim()))
    .filter((n) => Number.isInteger(n) && n > 0);
}

export const OfferingsPage: React.FC<OfferingsPageProps> = ({
  dataset,
  onUpsertItem,
  onRemoveItem,
}) => {
  const activeSemesterId = dataset.institution.activeSemesterId;
  const activeSemester = dataset.semesters.find(
    (s) => s.id === activeSemesterId
  );

  const [search, setSearch] = useState('');
  const [teacherFilter, setTeacherFilter] = useState<string>('ALL');
  const [modalOpen, setModalOpen] = useState(false);
  const [isEdit, setIsEdit] = useState(false);
  const [draft, setDraft] = useState<CourseOffering | null>(null);
  const [blockInputText, setBlockInputText] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<CourseOffering | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const subjectMap = useMemo(
    () => new Map(dataset.subjects.map((s) => [s.id, s])),
    [dataset.subjects]
  );
  const teacherMap = useMemo(
    () => new Map(dataset.teachers.map((t) => [t.id, t])),
    [dataset.teachers]
  );
  const groupMap = useMemo(
    () => new Map(dataset.studentGroups.map((g) => [g.id, g])),
    [dataset.studentGroups]
  );
  const classroomMap = useMemo(
    () => new Map(dataset.classrooms.map((c) => [c.id, c])),
    [dataset.classrooms]
  );

  const activeOfferings = useMemo(
    () =>
      dataset.courseOfferings.filter((o) => o.semesterId === activeSemesterId),
    [dataset.courseOfferings, activeSemesterId]
  );

  const teacherLoads = useMemo(
    () => getTeacherLoadSummaries(dataset, activeSemesterId),
    [dataset, activeSemesterId]
  );

  const filteredOfferings = useMemo(() => {
    const q = search.trim().toLowerCase();
    return activeOfferings.filter((off) => {
      if (teacherFilter !== 'ALL' && off.teacherId !== teacherFilter) {
        return false;
      }
      if (!q) return true;
      const sub = subjectMap.get(off.subjectId);
      const teacher = teacherMap.get(off.teacherId);
      const room = classroomMap.get(off.classroomId);
      const groupsText = off.groupIds
        .map((gid) => {
          const g = groupMap.get(gid);
          return g ? `${g.shortName} ${g.name}` : '';
        })
        .join(' ');
      const haystack = `${sub?.code ?? ''} ${sub?.name ?? ''} ${
        teacher?.fullName ?? ''
      } ${room?.code ?? ''} ${groupsText}`.toLowerCase();
      return haystack.includes(q);
    });
  }, [
    activeOfferings,
    teacherFilter,
    search,
    subjectMap,
    teacherMap,
    classroomMap,
    groupMap,
  ]);

  const openCreateModal = () => {
    const firstSubject = dataset.subjects[0];
    const weekly = firstSubject?.defaultWeeklyHours ?? 3;
    const pattern = getDefaultBlockPattern(weekly);
    const firstTeacherId =
      teacherFilter !== 'ALL'
        ? teacherFilter
        : (dataset.teachers[0]?.id ?? '');
    const firstGroupId = dataset.studentGroups[0]?.id ?? '';
    const firstClassroom = dataset.classrooms[0];

    setIsEdit(false);
    setDraft({
      id: generateId('off'),
      semesterId: activeSemesterId,
      subjectId: firstSubject?.id ?? '',
      teacherId: firstTeacherId,
      groupIds: firstGroupId ? [firstGroupId] : [],
      classroomId: firstClassroom?.id ?? '',
      weeklyPeriods: weekly,
      blockPattern: pattern,
      isCombinedClass: false,
      isWorkplace: firstClassroom?.type === 'workplace',
      note: '',
    });
    setBlockInputText(pattern.join(', '));
    setFormError(null);
    setModalOpen(true);
  };

  const openEditModal = (off: CourseOffering) => {
    setIsEdit(true);
    const cloned = structuredClone(off);
    setDraft(cloned);
    setBlockInputText(cloned.blockPattern.join(', '));
    setFormError(null);
    setModalOpen(true);
  };

  const handleSubjectChange = (subjectId: string) => {
    if (!draft) return;
    const sub = subjectMap.get(subjectId);
    if (!sub) {
      setDraft({ ...draft, subjectId });
      return;
    }
    const nextPeriods = sub.defaultWeeklyHours;
    const nextPattern = getDefaultBlockPattern(nextPeriods);
    setDraft({
      ...draft,
      subjectId,
      weeklyPeriods: nextPeriods,
      blockPattern: nextPattern,
    });
    setBlockInputText(nextPattern.join(', '));
  };

  const handleClassroomChange = (classroomId: string) => {
    if (!draft) return;
    const room = classroomMap.get(classroomId);
    setDraft({
      ...draft,
      classroomId,
      isWorkplace: room?.type === 'workplace' ? true : draft.isWorkplace,
    });
  };

  const handleWeeklyPeriodsChange = (val: number) => {
    if (!draft) return;
    const safeVal = Math.max(1, Math.min(20, val || 1));
    const nextPattern = getDefaultBlockPattern(safeVal);
    setDraft({
      ...draft,
      weeklyPeriods: safeVal,
      blockPattern: nextPattern,
    });
    setBlockInputText(nextPattern.join(', '));
  };

  const handleToggleCombinedClass = (combined: boolean) => {
    if (!draft) return;
    const nextGroups =
      !combined && draft.groupIds.length > 1
        ? [draft.groupIds[0]]
        : draft.groupIds;
    setDraft({
      ...draft,
      isCombinedClass: combined,
      groupIds: nextGroups,
    });
  };

  const handleToggleGroup = (groupId: string) => {
    if (!draft) return;
    if (!draft.isCombinedClass) {
      setDraft({ ...draft, groupIds: [groupId] });
      return;
    }
    const exists = draft.groupIds.includes(groupId);
    const nextGroupIds = exists
      ? draft.groupIds.filter((id) => id !== groupId)
      : [...draft.groupIds, groupId];
    setDraft({ ...draft, groupIds: nextGroupIds });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft) return;

    if (!draft.subjectId) {
      setFormError('กรุณาเลือกรายวิชา');
      return;
    }
    if (!draft.teacherId) {
      setFormError('กรุณาเลือกครูผู้สอน');
      return;
    }
    if (draft.groupIds.length === 0) {
      setFormError('กรุณาเลือกกลุ่มเรียนอย่างน้อย 1 กลุ่ม');
      return;
    }
    if (draft.isCombinedClass && draft.groupIds.length < 2) {
      setFormError(
        'โหมดเรียนรวมต้องเลือกอย่างน้อย 2 กลุ่มเรียน (หรือสลับเป็นโหมดเรียนแยก)'
      );
      return;
    }
    if (!draft.classroomId) {
      setFormError('กรุณาเลือกห้องเรียน');
      return;
    }

    const parsedPattern = parseBlockPatternInput(blockInputText);
    const sumPattern = parsedPattern.reduce((a, b) => a + b, 0);
    if (parsedPattern.length === 0 || sumPattern !== draft.weeklyPeriods) {
      setFormError(
        `ผลรวมรูปแบบการแบ่งคาบ (${sumPattern}) ต้องเท่ากับจำนวนคาบ/สัปดาห์ (${draft.weeklyPeriods})`
      );
      return;
    }

    setFormError(null);
    setIsSaving(true);
    try {
      await onUpsertItem('courseOfferings', {
        ...draft,
        semesterId: activeSemesterId,
        blockPattern: parsedPattern,
        isCombinedClass: draft.groupIds.length > 1 || draft.isCombinedClass,
      });
      setModalOpen(false);
    } finally {
      setIsSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setIsDeleting(true);
    try {
      await onRemoveItem('courseOfferings', deleteTarget.id);
      setDeleteTarget(null);
    } finally {
      setIsDeleting(false);
    }
  };

  const draftStudentTotal = useMemo(() => {
    if (!draft) return 0;
    return draft.groupIds.reduce(
      (sum, gid) => sum + (groupMap.get(gid)?.studentCount ?? 0),
      0
    );
  }, [draft, groupMap]);

  const draftRoom = draft ? classroomMap.get(draft.classroomId) : undefined;

  return (
    <div className="mx-auto max-w-7xl space-y-5">
      {/* Top Header */}
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs sm:flex-row sm:items-center">
        <div>
          <h2 className="text-lg font-bold text-slate-900">
            มอบหมายการสอน (ภาคเรียน {activeSemester?.label ?? '-'})
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            จับคู่รายวิชา ครูผู้สอน กลุ่มเรียน (เรียนแยก/เรียนรวม) ห้องเรียน และรูปแบบการแบ่งคาบต่อเนื่อง
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          disabled={!activeSemesterId}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs hover:bg-indigo-700 disabled:opacity-50"
        >
          <Plus className="h-4 w-4" />
          <span>เพิ่มรายการมอบหมายสอน</span>
        </button>
      </div>

      {/* Main Split Layout: Offerings Table (Left) + Live Teacher Load Panel (Right) */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Offerings Table */}
        <div className="space-y-4 xl:col-span-8">
          {/* Search & Teacher Filter */}
          <div className="flex flex-col gap-2.5 rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs sm:flex-row sm:items-center">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="ค้นหารหัสวิชา ชื่อวิชา กลุ่มเรียน ห้อง หรือครู..."
                className="w-full rounded-xl border border-slate-200 bg-white py-2 pr-3 pl-9 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>
            <div className="flex items-center gap-2 sm:w-64">
              <Filter className="h-4 w-4 shrink-0 text-slate-400" />
              <select
                value={teacherFilter}
                onChange={(e) => setTeacherFilter(e.target.value)}
                className={selectClassName}
              >
                <option value="ALL">ครูผู้สอนทั้งหมด</option>
                {dataset.teachers.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.fullName}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xs">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200 text-sm">
                <thead className="bg-slate-50 text-xs font-semibold text-slate-600">
                  <tr>
                    <th className="px-4 py-3 text-left">รายวิชา</th>
                    <th className="px-4 py-3 text-left">ครูผู้สอน</th>
                    <th className="px-4 py-3 text-left">กลุ่มเรียน / ห้อง</th>
                    <th className="px-4 py-3 text-center">คาบ / รูปแบบ</th>
                    <th className="w-24 px-4 py-3 text-right">จัดการ</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 bg-white">
                  {filteredOfferings.length === 0 ? (
                    <tr>
                      <td
                        colSpan={5}
                        className="px-4 py-10 text-center text-sm text-slate-500"
                      >
                        ยังไม่มีรายการมอบหมายการสอนที่ตรงกับเงื่อนไข
                      </td>
                    </tr>
                  ) : (
                    filteredOfferings.map((off) => {
                      const sub = subjectMap.get(off.subjectId);
                      const teacher = teacherMap.get(off.teacherId);
                      const room = classroomMap.get(off.classroomId);
                      const groups = off.groupIds
                        .map((id) => groupMap.get(id))
                        .filter(Boolean);

                      return (
                        <tr key={off.id} className="hover:bg-slate-50/70">
                          <td className="px-4 py-3">
                            <div className="font-mono text-xs font-semibold text-indigo-700">
                              {sub?.code ?? '-'}
                            </div>
                            <div className="font-semibold text-slate-900">
                              {sub?.name ?? 'ไม่พบรายวิชา'}
                            </div>
                            {off.isWorkplace && (
                              <span className="mt-1 inline-flex rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-700">
                                สถานประกอบการ / ทวิภาคี
                              </span>
                            )}
                          </td>
                          <td className="px-4 py-3">
                            <div className="text-sm font-medium text-slate-800">
                              {teacher?.fullName ?? '-'}
                            </div>
                            {teacher?.nickname && (
                              <div className="text-xs text-slate-400">
                                {teacher.nickname}
                              </div>
                            )}
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex flex-wrap items-center gap-1">
                              {groups.map((g) => (
                                <span
                                  key={g!.id}
                                  className="inline-flex rounded-md bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-800"
                                >
                                  {g!.shortName}
                                </span>
                              ))}
                              {off.isCombinedClass && (
                                <span className="inline-flex items-center gap-0.5 rounded-md bg-violet-50 px-1.5 py-0.5 text-[11px] font-semibold text-violet-700">
                                  <Layers className="h-3 w-3" />
                                  เรียนรวม
                                </span>
                              )}
                            </div>
                            <div className="mt-1 text-xs text-slate-500">
                              ห้อง: <span className="font-semibold">{room?.code ?? '-'}</span>
                            </div>
                          </td>
                          <td className="px-4 py-3 text-center">
                            <div className="font-bold text-slate-900">
                              {off.weeklyPeriods} คาบ
                            </div>
                            <div className="mt-0.5 font-mono text-xs text-slate-500">
                              [{off.blockPattern.join(' + ')}]
                            </div>
                          </td>
                          <td className="px-4 py-3 text-right">
                            <div className="inline-flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => openEditModal(off)}
                                title="แก้ไข"
                                className="rounded-lg p-1.5 text-slate-500 hover:bg-indigo-50 hover:text-indigo-600"
                              >
                                <Pencil className="h-4 w-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => setDeleteTarget(off)}
                                title="ลบ"
                                className="rounded-lg p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-600"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
            <div className="border-t border-slate-100 bg-slate-50/60 px-4 py-2.5 text-xs text-slate-500">
              แสดง {filteredOfferings.length} จาก {activeOfferings.length} รายการในภาคเรียนนี้
            </div>
          </div>
        </div>

        {/* Live Teacher Weekly Load Sidebar */}
        <aside className="xl:col-span-4">
          <div className="sticky top-20 rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900">
                  <Users className="h-4 w-4 text-indigo-600" />
                  <span>สรุปภาระสอนครู (Real-time)</span>
                </h3>
                <p className="text-[11px] text-slate-500">
                  เกณฑ์ {TEACHER_MIN_WEEKLY_PERIODS}–{TEACHER_MAX_WEEKLY_PERIODS} คาบ/สัปดาห์ (คลิกเพื่อกรอง)
                </p>
              </div>
              {teacherFilter !== 'ALL' && (
                <button
                  type="button"
                  onClick={() => setTeacherFilter('ALL')}
                  className="rounded-lg bg-slate-100 px-2 py-1 text-[11px] font-semibold text-slate-600 hover:bg-slate-200"
                >
                  ทั้งหมด
                </button>
              )}
            </div>

            <div className="mt-3 max-h-[65vh] space-y-2.5 overflow-y-auto pr-1">
              {teacherLoads.map(
                ({
                  teacher,
                  weeklyPeriods,
                  offeringCount,
                  minHours,
                  maxHours,
                  status,
                }) => {
                  const isSelected = teacherFilter === teacher.id;
                  const pct = Math.min(
                    100,
                    Math.round((weeklyPeriods / maxHours) * 100)
                  );
                  const badgeStyle =
                    status === 'ok'
                      ? 'bg-emerald-50 text-emerald-700 ring-emerald-200'
                      : status === 'under'
                        ? weeklyPeriods === 0
                          ? 'bg-rose-50 text-rose-700 ring-rose-200'
                          : 'bg-amber-50 text-amber-700 ring-amber-200'
                        : 'bg-rose-50 text-rose-700 ring-rose-200';
                  const barColor =
                    status === 'ok'
                      ? 'bg-emerald-500'
                      : status === 'under'
                        ? weeklyPeriods === 0
                          ? 'bg-rose-400'
                          : 'bg-amber-500'
                        : 'bg-rose-600';

                  return (
                    <button
                      key={teacher.id}
                      type="button"
                      onClick={() =>
                        setTeacherFilter(isSelected ? 'ALL' : teacher.id)
                      }
                      className={`w-full rounded-xl border p-3 text-left transition-all ${
                        isSelected
                          ? 'border-indigo-500 bg-indigo-50/40 ring-2 ring-indigo-500/20'
                          : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/60'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="truncate text-xs font-bold text-slate-900">
                            {teacher.fullName}
                          </div>
                          <div className="text-[11px] text-slate-500">
                            {offeringCount} รายวิชา • เกณฑ์ {minHours}–{maxHours}
                          </div>
                        </div>
                        <span
                          className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-bold ring-1 ${badgeStyle}`}
                        >
                          {status === 'ok' ? (
                            <CheckCircle2 className="h-3 w-3" />
                          ) : (
                            <AlertCircle className="h-3 w-3" />
                          )}
                          {weeklyPeriods} คาบ
                        </span>
                      </div>
                      <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                        <div
                          className={`h-full rounded-full transition-all ${barColor}`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </button>
                  );
                }
              )}
            </div>
          </div>
        </aside>
      </div>

      {/* Create / Edit Offering Modal */}
      {modalOpen && draft && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
        >
          <div className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-6 shadow-xl ring-1 ring-slate-200">
            <div className="mb-4 flex items-center justify-between border-b border-slate-100 pb-3">
              <h4 className="text-base font-bold text-slate-900">
                {isEdit ? 'แก้ไขรายการมอบหมายสอน' : 'เพิ่มรายการมอบหมายสอน'}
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

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <FormField label="รายวิชา" required className="sm:col-span-2">
                  <select
                    value={draft.subjectId}
                    onChange={(e) => handleSubjectChange(e.target.value)}
                    className={selectClassName}
                  >
                    <option value="">-- เลือกรายวิชา --</option>
                    {dataset.subjects.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.code} - {s.name} ({s.level} | {s.defaultWeeklyHours} ชม.)
                      </option>
                    ))}
                  </select>
                </FormField>

                <FormField label="ครูผู้สอน" required>
                  <select
                    value={draft.teacherId}
                    onChange={(e) =>
                      setDraft({ ...draft, teacherId: e.target.value })
                    }
                    className={selectClassName}
                  >
                    <option value="">-- เลือกครูผู้สอน --</option>
                    {dataset.teachers.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.code} - {t.fullName}
                      </option>
                    ))}
                  </select>
                </FormField>

                <FormField label="ห้องเรียน / สถานที่" required>
                  <select
                    value={draft.classroomId}
                    onChange={(e) => handleClassroomChange(e.target.value)}
                    className={selectClassName}
                  >
                    <option value="">-- เลือกห้องเรียน --</option>
                    {dataset.classrooms.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.code} - {c.name} (จุ {c.capacity})
                      </option>
                    ))}
                  </select>
                </FormField>
              </div>

              {/* Combined vs Separate Class & Group Picker */}
              <div className="space-y-2.5 rounded-xl border border-slate-200 bg-slate-50/60 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-bold text-slate-800">
                    กลุ่มเรียนที่ลงทะเบียน <span className="text-rose-500">*</span>
                  </span>
                  <div className="inline-flex rounded-xl border border-slate-200 bg-white p-0.5 text-xs font-semibold">
                    <button
                      type="button"
                      onClick={() => handleToggleCombinedClass(false)}
                      className={`rounded-lg px-3 py-1 transition-colors ${
                        !draft.isCombinedClass
                          ? 'bg-indigo-600 text-white'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      เรียนแยก (1 กลุ่ม)
                    </button>
                    <button
                      type="button"
                      onClick={() => handleToggleCombinedClass(true)}
                      className={`rounded-lg px-3 py-1 transition-colors ${
                        draft.isCombinedClass
                          ? 'bg-indigo-600 text-white'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      เรียนรวม (หลายกลุ่ม)
                    </button>
                  </div>
                </div>

                <div className="grid max-h-44 grid-cols-1 gap-1.5 overflow-y-auto sm:grid-cols-2">
                  {dataset.studentGroups.map((g) => {
                    const checked = draft.groupIds.includes(g.id);
                    return (
                      <label
                        key={g.id}
                        className={`flex cursor-pointer items-center justify-between rounded-xl border px-3 py-2 text-xs transition-colors ${
                          checked
                            ? 'border-indigo-500 bg-indigo-50/70 text-indigo-900'
                            : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          <input
                            type={draft.isCombinedClass ? 'checkbox' : 'radio'}
                            name="offering-group"
                            checked={checked}
                            onChange={() => handleToggleGroup(g.id)}
                            className="h-3.5 w-3.5 text-indigo-600"
                          />
                          <span className="font-bold">{g.shortName}</span>
                          <span className="text-slate-500">({g.level})</span>
                        </div>
                        <span className="text-[11px] text-slate-500">
                          {g.studentCount} คน
                        </span>
                      </label>
                    );
                  })}
                </div>

                {draftRoom &&
                  draftRoom.type !== 'workplace' &&
                  draftRoom.type !== 'activity' &&
                  draftStudentTotal > draftRoom.capacity && (
                    <div className="rounded-lg bg-amber-50 px-3 py-1.5 text-[11px] font-medium text-amber-800">
                      หมายเหตุ: จำนวนนักศึกษารวม ({draftStudentTotal} คน) มากกว่าความจุห้อง {draftRoom.code} ({draftRoom.capacity} ที่นั่ง)
                    </div>
                  )}
              </div>

              {/* Weekly Periods & Block Pattern */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <FormField label="จำนวนคาบสอนต่อสัปดาห์" required>
                  <input
                    type="number"
                    min={1}
                    max={20}
                    value={draft.weeklyPeriods}
                    onChange={(e) =>
                      handleWeeklyPeriodsChange(Number(e.target.value))
                    }
                    className={inputClassName}
                  />
                </FormField>

                <FormField
                  label="รูปแบบการแบ่งคาบ (เช่น 2, 3 หรือ 5)"
                  required
                  hint="ผลรวมต้องเท่ากับจำนวนคาบ/สัปดาห์"
                >
                  <input
                    type="text"
                    value={blockInputText}
                    onChange={(e) => {
                      const val = e.target.value;
                      setBlockInputText(val);
                      setDraft({
                        ...draft,
                        blockPattern: parseBlockPatternInput(val),
                      });
                    }}
                    placeholder="เช่น 2, 3"
                    className={inputClassName}
                  />
                </FormField>
              </div>

              {/* Block Pattern Presets */}
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-medium text-slate-500">
                  ตัวเลือกแบ่งคาบแนะนำ:
                </span>
                {getBlockPatternPresets(draft.weeklyPeriods).map((preset) => {
                  const label = preset.join(' + ');
                  const isActive = blockInputText.trim() === preset.join(', ');
                  return (
                    <button
                      key={label}
                      type="button"
                      onClick={() => {
                        setBlockInputText(preset.join(', '));
                        setDraft({ ...draft, blockPattern: preset });
                      }}
                      className={`rounded-lg border px-2.5 py-1 font-mono text-xs font-semibold transition-colors ${
                        isActive
                          ? 'border-indigo-500 bg-indigo-50 text-indigo-700'
                          : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      [{label}]
                    </button>
                  );
                })}
              </div>

              {/* Workplace & Note */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <label className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5">
                  <input
                    type="checkbox"
                    checked={Boolean(draft.isWorkplace)}
                    onChange={(e) =>
                      setDraft({ ...draft, isWorkplace: e.target.checked })
                    }
                    className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                  />
                  <div>
                    <div className="text-xs font-semibold text-slate-800">
                      เรียนในสถานประกอบการ (ทวิภาคี)
                    </div>
                    <div className="text-[11px] text-slate-500">
                      ระบุเพื่อแสดงในตารางเป็นสถานประกอบการ
                    </div>
                  </div>
                </label>

                <FormField label="หมายเหตุเพิ่มเติม">
                  <input
                    type="text"
                    value={draft.note ?? ''}
                    onChange={(e) =>
                      setDraft({ ...draft, note: e.target.value })
                    }
                    placeholder="เช่น ทวิภาคี หรือข้อมูลเพิ่มเติม"
                    className={inputClassName}
                  />
                </FormField>
              </div>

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
                  {isSaving ? 'กำลังบันทึก...' : 'บันทึกรายการ'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation */}
      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="ยืนยันการลบรายการมอบหมายสอน"
        description={
          deleteTarget
            ? `คุณต้องการลบรายวิชา "${
                subjectMap.get(deleteTarget.subjectId)?.name ?? ''
              }" ที่มอบหมายให้ "${
                teacherMap.get(deleteTarget.teacherId)?.fullName ?? ''
              }" ใช่หรือไม่?`
            : ''
        }
        confirmLabel="ลบรายการ"
        variant="danger"
        isLoading={isDeleting}
        onConfirm={() => void handleConfirmDelete()}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
};
