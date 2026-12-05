import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  BookOpen,
  Building2,
  CheckCircle2,
  Clock,
  Info,
  Lock,
  MousePointerClick,
  Play,
  PlusCircle,
  Save,
  Sparkles,
  Trash2,
  Unlock,
  User,
  Users,
  X,
} from 'lucide-react';
import {
  ACTIVITY_DAY,
  ACTIVITY_PERIODS,
  DAYS_OF_WEEK,
  LUNCH_CANDIDATE_PERIODS,
  PERIODS,
  TEACHER_MAX_WEEKLY_PERIODS,
  TEACHER_MIN_WEEKLY_PERIODS,
} from '../constants/schedule';
import {
  calculateTeacherLoads,
  checkSlotPlacement,
  expandOfferingBlocks,
  generateTimetable,
  getPeriodsCovered,
  validateTimetable,
} from '../engine/scheduler';
import { loadLocalDataset, upsertItem } from '../services/dataStore';
import type {
  AppDataset,
  CourseOffering,
  DayOfWeek,
  HardViolation,
  SoftViolation,
  Timetable,
  TimetableSlot,
} from '../types/models';

export type TimetableViewMode = 'teacher' | 'group' | 'room';

export interface TimetablePageProps {
  dataset?: AppDataset;
  semesterId?: string;
  onSaveTimetable?: (timetable: Timetable) => Promise<void> | void;
}

interface PendingUnplacedBlock {
  offering: CourseOffering;
  duration: number;
  subjectCode: string;
  subjectName: string;
}

interface ActionFeedback {
  type: 'success' | 'error' | 'warning';
  title: string;
  details?: string[];
}

export const TimetablePage: React.FC<TimetablePageProps> = ({
  dataset: propDataset,
  semesterId: propSemesterId,
  onSaveTimetable,
}) => {
  const [localDataset, setLocalDataset] = useState<AppDataset>(() =>
    propDataset ?? loadLocalDataset()
  );

  useEffect(() => {
    if (propDataset) {
      setLocalDataset(propDataset);
    }
  }, [propDataset]);

  const dataset = propDataset ?? localDataset;

  const activeSemesterId = useMemo(() => {
    if (propSemesterId) return propSemesterId;
    if (dataset.institution.activeSemesterId) return dataset.institution.activeSemesterId;
    return (
      dataset.semesters.find((s) => s.isActive)?.id ??
      dataset.semesters[0]?.id ??
      'sem-2569-2'
    );
  }, [propSemesterId, dataset.institution.activeSemesterId, dataset.semesters]);

  const activeSemester = dataset.semesters.find((s) => s.id === activeSemesterId);

  const [timetable, setTimetable] = useState<Timetable | null>(() => {
    const existing = dataset.timetables.find((t) => t.semesterId === activeSemesterId);
    return existing ?? null;
  });

  useEffect(() => {
    const existing = dataset.timetables.find((t) => t.semesterId === activeSemesterId);
    setTimetable(existing ?? null);
    setSelectedSlotId(null);
    setPendingBlock(null);
  }, [activeSemesterId, dataset.timetables]);

  const [enforceTeacherLoadRange, setEnforceTeacherLoadRange] = useState(false);
  const [viewMode, setViewMode] = useState<TimetableViewMode>('teacher');
  const [selectedEntityId, setSelectedEntityId] = useState<string>('');
  const [selectedSlotId, setSelectedSlotId] = useState<string | null>(null);
  const [pendingBlock, setPendingBlock] = useState<PendingUnplacedBlock | null>(null);
  const [feedback, setFeedback] = useState<ActionFeedback | null>(null);
  const [saving, setSaving] = useState(false);

  const semesterOfferings = useMemo(
    () => dataset.courseOfferings.filter((o) => o.semesterId === activeSemesterId),
    [dataset.courseOfferings, activeSemesterId]
  );

  const teacherLoads = useMemo(
    () => calculateTeacherLoads(semesterOfferings, dataset.teachers),
    [semesterOfferings, dataset.teachers]
  );

  const outOfRangeTeachers = useMemo(
    () => Object.values(teacherLoads).filter((l) => !l.isWithinStandardRange),
    [teacherLoads]
  );

  // Sync entity selector when switching viewMode
  useEffect(() => {
    if (viewMode === 'teacher') {
      if (!dataset.teachers.some((t) => t.id === selectedEntityId)) {
        setSelectedEntityId(dataset.teachers[0]?.id ?? '');
      }
    } else if (viewMode === 'group') {
      if (!dataset.studentGroups.some((g) => g.id === selectedEntityId)) {
        setSelectedEntityId(dataset.studentGroups[0]?.id ?? '');
      }
    } else {
      if (!dataset.classrooms.some((c) => c.id === selectedEntityId)) {
        setSelectedEntityId(dataset.classrooms[0]?.id ?? '');
      }
    }
  }, [viewMode, dataset.teachers, dataset.studentGroups, dataset.classrooms, selectedEntityId]);

  const teacherMap = useMemo(
    () => new Map(dataset.teachers.map((t) => [t.id, t])),
    [dataset.teachers]
  );
  const groupMap = useMemo(
    () => new Map(dataset.studentGroups.map((g) => [g.id, g])),
    [dataset.studentGroups]
  );
  const roomMap = useMemo(
    () => new Map(dataset.classrooms.map((c) => [c.id, c])),
    [dataset.classrooms]
  );
  const subjectMap = useMemo(
    () => new Map(dataset.subjects.map((s) => [s.id, s])),
    [dataset.subjects]
  );

  const currentSlots = timetable?.slots ?? [];

  const selectedSlot = useMemo(
    () => currentSlots.find((s) => s.id === selectedSlotId) ?? null,
    [currentSlots, selectedSlotId]
  );

  // Filter slots for currently viewed entity
  const visibleSlots = useMemo(() => {
    if (!selectedEntityId) return [];
    if (viewMode === 'teacher') {
      return currentSlots.filter(
        (s) => s.teacherId === selectedEntityId || s.type === 'activity'
      );
    }
    if (viewMode === 'group') {
      return currentSlots.filter((s) => s.groupIds.includes(selectedEntityId));
    }
    return currentSlots.filter((s) => s.classroomId === selectedEntityId);
  }, [currentSlots, viewMode, selectedEntityId]);

  // Precompute cell placement status when moving a slot or placing an unplaced block
  const cellPreviewMap = useMemo(() => {
    const map = new Map<
      string,
      { valid: boolean; hardViolations: HardViolation[]; softViolations: SoftViolation[] }
    >();
    const templateSlot: TimetableSlot | null = selectedSlot
      ? selectedSlot
      : pendingBlock
      ? {
          id: 'preview-pending',
          offeringId: pendingBlock.offering.id,
          subjectCode: pendingBlock.subjectCode,
          subjectName: pendingBlock.subjectName,
          teacherId: pendingBlock.offering.teacherId,
          groupIds: pendingBlock.offering.groupIds,
          classroomId: pendingBlock.offering.classroomId,
          day: 'MON',
          startPeriod: 1,
          duration: pendingBlock.duration,
          type: 'class',
        }
      : null;

    if (!templateSlot) return map;

    for (const dayObj of DAYS_OF_WEEK) {
      for (const pObj of PERIODS) {
        const check = checkSlotPlacement(
          currentSlots,
          { ...templateSlot, day: dayObj.key, startPeriod: pObj.period },
          dataset,
          selectedSlot?.id
        );
        map.set(`${dayObj.key}-${pObj.period}`, check);
      }
    }
    return map;
  }, [selectedSlot, pendingBlock, currentSlots, dataset]);

  const updateSlotsWithValidation = (nextSlots: TimetableSlot[]) => {
    const validation = validateTimetable(nextSlots, dataset, activeSemesterId);
    setTimetable((prev) => ({
      id: prev?.id ?? `tt-${activeSemesterId}-${Date.now()}`,
      semesterId: activeSemesterId,
      name:
        prev?.name ?? `ตารางสอน ภาคเรียน ${activeSemester?.label ?? activeSemesterId}`,
      status: prev?.status ?? 'draft',
      updatedAt: new Date().toISOString(),
      slots: nextSlots,
      hardViolations: validation.hardViolations,
      softViolations: validation.softViolations,
      unplacedOfferingIds: validation.unplacedOfferingIds,
      score: validation.score,
    }));
  };

  const handleAutoGenerate = () => {
    setSelectedSlotId(null);
    setPendingBlock(null);

    const lockedSlots = currentSlots.filter((s) => s.locked && s.type !== 'activity');
    const generated = generateTimetable(dataset, activeSemesterId, {
      enforceTeacherLoadRange,
      timetableId: timetable?.id,
      timetableName: timetable?.name,
      lockedSlots,
    });

    setTimetable(generated);

    if (enforceTeacherLoadRange && outOfRangeTeachers.length > 0) {
      setFeedback({
        type: 'error',
        title: `ไม่สามารถจัดตารางแบบเคร่งครัดได้ เนื่องจากมีครู ${outOfRangeTeachers.length} ท่านที่มีภาระสอนไม่อยู่ในช่วง ${TEACHER_MIN_WEEKLY_PERIODS}–${TEACHER_MAX_WEEKLY_PERIODS} คาบ`,
        details: outOfRangeTeachers.map(
          (t) => `${t.teacherName}: ${t.weeklyPeriods} คาบ/สัปดาห์`
        ),
      });
      return;
    }

    const nonLoadErrors = generated.hardViolations.filter(
      (v) => v.type !== 'teacher_load_out_of_range'
    );
    if (nonLoadErrors.length === 0 && generated.unplacedOfferingIds.length === 0) {
      setFeedback({
        type: 'success',
        title: `จัดตารางสอนอัตโนมัติสำเร็จ (คะแนน ${generated.score}/100)`,
        details: [
          `จัดลงตารางครบทั้ง ${semesterOfferings.length} รายการ โดยไม่พบคาบซ้อนทับ`,
          ...(outOfRangeTeachers.length > 0
            ? [
                `หมายเหตุ: มีครู ${outOfRangeTeachers.length} ท่านที่ภาระสอนยังไม่ถึงเกณฑ์ ${TEACHER_MIN_WEEKLY_PERIODS}–${TEACHER_MAX_WEEKLY_PERIODS} คาบ`,
              ]
            : []),
        ],
      });
    } else {
      setFeedback({
        type: 'warning',
        title: `จัดตารางสอนแล้ว (คะแนน ${generated.score}/100) แต่ยังมีรายการที่ต้องตรวจสอบ`,
        details: [
          `รายวิชาที่ยังลงไม่ครบ: ${generated.unplacedOfferingIds.length} รายการ`,
          `ข้อขัดแย้ง: ${nonLoadErrors.length} รายการ`,
        ],
      });
    }
  };

  const handleSave = async () => {
    if (!timetable) return;
    setSaving(true);
    try {
      const updated: Timetable = {
        ...timetable,
        updatedAt: new Date().toISOString(),
      };
      if (onSaveTimetable) {
        await onSaveTimetable(updated);
      } else {
        await upsertItem('timetables', updated, 'local');
      }
      setTimetable(updated);
      setFeedback({
        type: 'success',
        title: 'บันทึกตารางสอนเรียบร้อยแล้ว',
        details: [
          `${updated.name} (สถานะ: ${
            updated.status === 'published' ? 'ประกาศใช้' : 'ฉบับร่าง'
          })`,
        ],
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        title: 'เกิดข้อผิดพลาดในการบันทึกตารางสอน',
        details: [err instanceof Error ? err.message : 'ไม่ทราบสาเหตุ'],
      });
    } finally {
      setSaving(false);
    }
  };

  const handleToggleStatus = () => {
    if (!timetable) return;
    setTimetable({
      ...timetable,
      status: timetable.status === 'published' ? 'draft' : 'published',
      updatedAt: new Date().toISOString(),
    });
  };

  const handleToggleLock = (slotId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const next = currentSlots.map((s) =>
      s.id === slotId ? { ...s, locked: !s.locked } : s
    );
    updateSlotsWithValidation(next);
  };

  const handleRemoveSlot = (slot: TimetableSlot, e: React.MouseEvent) => {
    e.stopPropagation();
    if (slot.locked || slot.type === 'activity') return;
    if (selectedSlotId === slot.id) setSelectedSlotId(null);
    const next = currentSlots.filter((s) => s.id !== slot.id);
    updateSlotsWithValidation(next);
    setFeedback({
      type: 'warning',
      title: `นำคาบ ${slot.subjectCode} ออกจากตารางแล้ว`,
      details: ['สามารถเลือกจัดลงใหม่ได้จากแผง "รายวิชาที่ยังจัดไม่ลง"'],
    });
  };

  const handleSlotClick = (clickedSlot: TimetableSlot) => {
    if (pendingBlock) {
      setFeedback({
        type: 'error',
        title: 'ช่องนี้มีคาบเรียนอยู่แล้ว กรุณาคลิกช่องว่างเพื่อวางรายวิชา',
      });
      return;
    }

    // If clicking the currently selected slot -> deselect
    if (selectedSlotId === clickedSlot.id) {
      setSelectedSlotId(null);
      return;
    }

    // If nothing selected yet -> select if unlocked & not activity
    if (!selectedSlot) {
      if (clickedSlot.locked || clickedSlot.type === 'activity') {
        setFeedback({
          type: 'warning',
          title:
            clickedSlot.type === 'activity'
              ? 'คาบกิจกรรมวันพุธ คาบ 8–9 ถูกล็อกตามเงื่อนไขหลัก'
              : 'คาบเรียนนี้ถูกล็อกไว้ กรุณาปลดล็อกก่อนย้ายตำแหน่ง',
        });
        return;
      }
      setSelectedSlotId(clickedSlot.id);
      setFeedback(null);
      return;
    }

    // Attempt SWAP between selectedSlot and clickedSlot
    if (clickedSlot.locked || clickedSlot.type === 'activity') {
      setFeedback({
        type: 'error',
        title: 'ไม่สามารถสลับกับคาบที่ถูกล็อกหรือคาบกิจกรรมได้',
      });
      return;
    }

    const movedA: TimetableSlot = {
      ...selectedSlot,
      day: clickedSlot.day,
      startPeriod: clickedSlot.startPeriod,
    };
    const movedB: TimetableSlot = {
      ...clickedSlot,
      day: selectedSlot.day,
      startPeriod: selectedSlot.startPeriod,
    };

    const remaining = currentSlots.filter(
      (s) => s.id !== selectedSlot.id && s.id !== clickedSlot.id
    );
    const checkA = checkSlotPlacement(remaining, movedA, dataset);
    const checkB = checkSlotPlacement([...remaining, movedA], movedB, dataset);

    if (!checkA.valid || !checkB.valid) {
      const reasons = [
        ...checkA.hardViolations.map((v) => v.message),
        ...checkB.hardViolations.map((v) => v.message),
      ];
      setFeedback({
        type: 'error',
        title: 'ไม่สามารถสลับคาบเรียนได้ เนื่องจากติดเงื่อนไขหลัก',
        details: reasons,
      });
      return;
    }

    const nextSlots = currentSlots.map((s) => {
      if (s.id === selectedSlot.id) return movedA;
      if (s.id === clickedSlot.id) return movedB;
      return s;
    });
    updateSlotsWithValidation(nextSlots);
    setSelectedSlotId(null);

    const softWarnings = [
      ...checkA.softViolations.map((v) => v.message),
      ...checkB.softViolations.map((v) => v.message),
    ];
    setFeedback({
      type: softWarnings.length > 0 ? 'warning' : 'success',
      title: `สลับคาบ ${selectedSlot.subjectCode} กับ ${clickedSlot.subjectCode} สำเร็จ`,
      details: softWarnings.length > 0 ? softWarnings : undefined,
    });
  };

  const handleEmptyCellClick = (day: DayOfWeek, period: number) => {
    if (!selectedSlot && !pendingBlock) return;

    const preview = cellPreviewMap.get(`${day}-${period}`);
    if (preview && !preview.valid) {
      setFeedback({
        type: 'error',
        title: 'ไม่สามารถวางในตำแหน่งนี้ได้ (ผิดเงื่อนไขหลัก)',
        details: preview.hardViolations.map((v) => v.message),
      });
      return;
    }

    if (selectedSlot) {
      const moved: TimetableSlot = {
        ...selectedSlot,
        day,
        startPeriod: period,
      };
      const check = checkSlotPlacement(currentSlots, moved, dataset, selectedSlot.id);
      if (!check.valid) {
        setFeedback({
          type: 'error',
          title: 'ไม่สามารถย้ายคาบเรียนได้',
          details: check.hardViolations.map((v) => v.message),
        });
        return;
      }
      const nextSlots = currentSlots.map((s) => (s.id === selectedSlot.id ? moved : s));
      updateSlotsWithValidation(nextSlots);
      setSelectedSlotId(null);
      setFeedback({
        type: check.softViolations.length > 0 ? 'warning' : 'success',
        title: `ย้ายคาบ ${moved.subjectCode} ไปยัง ${
          DAYS_OF_WEEK.find((d) => d.key === day)?.label ?? day
        } คาบ ${period} สำเร็จ`,
        details: check.softViolations.map((v) => v.message),
      });
      return;
    }

    if (pendingBlock) {
      const newSlot: TimetableSlot = {
        id: `slot-manual-${pendingBlock.offering.id}-${Date.now()}`,
        offeringId: pendingBlock.offering.id,
        subjectCode: pendingBlock.subjectCode,
        subjectName: pendingBlock.subjectName,
        teacherId: pendingBlock.offering.teacherId,
        groupIds: [...pendingBlock.offering.groupIds],
        classroomId: pendingBlock.offering.classroomId,
        day,
        startPeriod: period,
        duration: pendingBlock.duration,
        type: 'class',
        locked: false,
      };
      const check = checkSlotPlacement(currentSlots, newSlot, dataset);
      if (!check.valid) {
        setFeedback({
          type: 'error',
          title: 'ไม่สามารถจัดวางรายวิชาลงช่องนี้ได้',
          details: check.hardViolations.map((v) => v.message),
        });
        return;
      }
      updateSlotsWithValidation([...currentSlots, newSlot]);
      setPendingBlock(null);
      setFeedback({
        type: check.softViolations.length > 0 ? 'warning' : 'success',
        title: `จัดวาง ${newSlot.subjectCode} (${newSlot.duration} คาบ) สำเร็จ`,
        details: check.softViolations.map((v) => v.message),
      });
    }
  };

  // Compute remaining unplaced blocks for unplacedOfferingIds
  const unplacedBlockItems = useMemo(() => {
    const placedByOffering = new Map<string, number[]>();
    for (const s of currentSlots) {
      if (!s.offeringId) continue;
      const list = placedByOffering.get(s.offeringId) ?? [];
      list.push(s.duration);
      placedByOffering.set(s.offeringId, list);
    }

    const items: Array<{
      offering: CourseOffering;
      subjectCode: string;
      subjectName: string;
      teacherName: string;
      groupNames: string;
      remainingBlocks: number[];
      placedPeriods: number;
    }> = [];

    for (const offering of semesterOfferings) {
      const placedDurations = [...(placedByOffering.get(offering.id) ?? [])];
      const placedPeriods = placedDurations.reduce((a, b) => a + b, 0);
      if (placedPeriods >= offering.weeklyPeriods) continue;

      const expectedBlocks = expandOfferingBlocks(offering);
      const remainingBlocks: number[] = [];
      for (const blk of expectedBlocks) {
        const matchIdx = placedDurations.indexOf(blk);
        if (matchIdx >= 0) {
          placedDurations.splice(matchIdx, 1);
        } else {
          remainingBlocks.push(blk);
        }
      }
      if (remainingBlocks.length === 0 && placedPeriods < offering.weeklyPeriods) {
        remainingBlocks.push(offering.weeklyPeriods - placedPeriods);
      }

      const subject = subjectMap.get(offering.subjectId);
      const teacher = teacherMap.get(offering.teacherId);
      const groupNames = offering.groupIds
        .map((gid) => groupMap.get(gid)?.shortName ?? gid)
        .join(', ');

      items.push({
        offering,
        subjectCode: subject?.code ?? offering.subjectId,
        subjectName: subject?.name ?? offering.subjectId,
        teacherName: teacher?.fullName ?? offering.teacherId,
        groupNames,
        remainingBlocks,
        placedPeriods,
      });
    }
    return items;
  }, [semesterOfferings, currentSlots, subjectMap, teacherMap, groupMap]);

  const handleSelectUnplacedBlock = (
    offering: CourseOffering,
    duration: number,
    subjectCode: string,
    subjectName: string
  ) => {
    setSelectedSlotId(null);
    setPendingBlock({ offering, duration, subjectCode, subjectName });
    if (viewMode === 'teacher' && offering.teacherId) {
      setSelectedEntityId(offering.teacherId);
    } else if (viewMode === 'group' && offering.groupIds[0]) {
      setSelectedEntityId(offering.groupIds[0]);
    } else if (viewMode === 'room' && offering.classroomId) {
      setSelectedEntityId(offering.classroomId);
    }
    setFeedback({
      type: 'warning',
      title: `เลือกวิชา ${subjectCode} (${duration} คาบ) — คลิกช่องสีเขียวบนตารางเพื่อจัดลง`,
    });
  };

  // Helper to check if a slot has any soft/hard violation on the grid
  const getSlotStatusClasses = (slot: TimetableSlot) => {
    const isSelected = selectedSlotId === slot.id;
    const baseRing = isSelected ? 'ring-2 ring-indigo-600 ring-offset-1 shadow-md scale-[1.01]' : '';

    if (slot.type === 'activity') {
      return `bg-emerald-50 border-emerald-300 text-emerald-900 ${baseRing}`;
    }
    if (slot.type === 'homeroom') {
      return `bg-violet-50 border-violet-300 text-violet-900 ${baseRing}`;
    }

    const covered = getPeriodsCovered(slot.startPeriod, slot.duration);
    const hasHard = timetable?.hardViolations.some(
      (v) =>
        v.day === slot.day &&
        v.period !== undefined &&
        covered.includes(v.period) &&
        (v.entityId === slot.id ||
          v.entityId === slot.teacherId ||
          v.entityId === slot.classroomId ||
          slot.groupIds.includes(v.entityId ?? ''))
    );

    if (hasHard) {
      return `bg-rose-50 border-rose-400 text-rose-950 ${baseRing}`;
    }

    const hasSoft = timetable?.softViolations.some(
      (v) =>
        v.teacherId === slot.teacherId &&
        v.day === slot.day &&
        v.period !== undefined &&
        covered.includes(v.period)
    );

    if (hasSoft) {
      return `bg-amber-50 border-amber-400 text-amber-950 ${baseRing}`;
    }

    return `bg-sky-50 border-sky-300 text-slate-900 hover:bg-sky-100/80 ${baseRing}`;
  };

  // Current entity scheduled period count
  const currentEntityPeriods = useMemo(() => {
    return visibleSlots
      .filter((s) => s.type !== 'activity')
      .reduce((sum, s) => sum + s.duration, 0);
  }, [visibleSlots]);

  const hardViolations = timetable?.hardViolations ?? [];
  const softViolations = timetable?.softViolations ?? [];

  return (
    <div className="space-y-5">
      {/* Header & Top Action Toolbar */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-xl font-bold text-slate-900 flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-indigo-600" />
              ระบบจัดตารางสอนอัตโนมัติและปรับแก้ตาราง
            </h1>
            <p className="text-sm text-slate-500 mt-0.5">
              ภาคเรียน {activeSemester?.label ?? activeSemesterId} • รายวิชาที่มอบหมาย{' '}
              {semesterOfferings.length} รายการ
              {timetable && (
                <span className="ml-2 inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-slate-100 text-slate-700">
                  สถานะ: {timetable.status === 'published' ? 'ประกาศใช้' : 'ฉบับร่าง'}
                </span>
              )}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={handleAutoGenerate}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold shadow-sm transition cursor-pointer"
            >
              <Play className="w-4 h-4" />
              จัดตารางอัตโนมัติ (Auto-Generate)
            </button>

            {timetable && (
              <>
                <button
                  type="button"
                  onClick={handleToggleStatus}
                  className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border text-sm font-medium transition cursor-pointer ${
                    timetable.status === 'published'
                      ? 'bg-emerald-50 border-emerald-300 text-emerald-700 hover:bg-emerald-100'
                      : 'bg-slate-50 border-slate-300 text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <CheckCircle2 className="w-4 h-4" />
                  {timetable.status === 'published' ? 'ประกาศใช้แล้ว' : 'ตั้งเป็นฉบับร่าง'}
                </button>

                <button
                  type="button"
                  onClick={handleSave}
                  disabled={saving}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-sm font-semibold shadow-sm transition cursor-pointer"
                >
                  <Save className="w-4 h-4" />
                  {saving ? 'กำลังบันทึก...' : 'บันทึกตารางสอน'}
                </button>
              </>
            )}
          </div>
        </div>

        {/* Strict Mode Option + Teacher Load Alert */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-100">
          <label className="inline-flex items-center gap-2 text-sm text-slate-700 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={enforceTeacherLoadRange}
              onChange={(e) => setEnforceTeacherLoadRange(e.target.checked)}
              className="w-4 h-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
            />
            <span className="font-medium">
              บังคับเกณฑ์ครู {TEACHER_MIN_WEEKLY_PERIODS}–{TEACHER_MAX_WEEKLY_PERIODS}{' '}
              คาบอย่างเคร่งครัด
            </span>
            <span className="text-xs text-slate-500">
              (หากไม่เลือก จะยังจัดตารางได้โดยแสดงคำเตือนภาระงานครู)
            </span>
          </label>

          {outOfRangeTeachers.length > 0 && (
            <div className="inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-1 rounded-full bg-amber-50 text-amber-800 border border-amber-200">
              <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
              ครูที่ภาระสอนนอกเกณฑ์ {TEACHER_MIN_WEEKLY_PERIODS}–{TEACHER_MAX_WEEKLY_PERIODS}{' '}
              คาบ: {outOfRangeTeachers.length} ท่าน
            </div>
          )}
        </div>

        {/* View Tabs & Entity Selector */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-100">
          <div className="inline-flex rounded-lg bg-slate-100 p-1">
            <button
              type="button"
              onClick={() => setViewMode('teacher')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-sm font-medium transition cursor-pointer ${
                viewMode === 'teacher'
                  ? 'bg-white text-indigo-700 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <User className="w-4 h-4" />
              รายครู
            </button>
            <button
              type="button"
              onClick={() => setViewMode('group')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-sm font-medium transition cursor-pointer ${
                viewMode === 'group'
                  ? 'bg-white text-indigo-700 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Users className="w-4 h-4" />
              รายกลุ่มเรียน
            </button>
            <button
              type="button"
              onClick={() => setViewMode('room')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-sm font-medium transition cursor-pointer ${
                viewMode === 'room'
                  ? 'bg-white text-indigo-700 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Building2 className="w-4 h-4" />
              รายห้องเรียน
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <select
              value={selectedEntityId}
              onChange={(e) => setSelectedEntityId(e.target.value)}
              className="px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500 min-w-[260px]"
            >
              {viewMode === 'teacher' &&
                dataset.teachers.map((t) => {
                  const load = teacherLoads[t.id]?.weeklyPeriods ?? 0;
                  return (
                    <option key={t.id} value={t.id}>
                      {t.code} - {t.fullName} ({load} คาบ)
                    </option>
                  );
                })}
              {viewMode === 'group' &&
                dataset.studentGroups.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.shortName} - {g.name} ({g.studentCount} คน)
                  </option>
                ))}
              {viewMode === 'room' &&
                dataset.classrooms.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.code} - {c.name}
                  </option>
                ))}
            </select>

            <span className="text-xs font-medium px-2.5 py-1.5 rounded-lg bg-slate-100 text-slate-700">
              คาบเรียนที่แสดง: {currentEntityPeriods} คาบ/สัปดาห์
            </span>
          </div>
        </div>
      </div>

      {/* Feedback Banner */}
      {feedback && (
        <div
          className={`rounded-xl border p-3.5 flex items-start justify-between gap-3 ${
            feedback.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
              : feedback.type === 'warning'
              ? 'bg-amber-50 border-amber-200 text-amber-900'
              : 'bg-rose-50 border-rose-200 text-rose-900'
          }`}
        >
          <div className="flex items-start gap-2.5">
            {feedback.type === 'success' ? (
              <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
            ) : feedback.type === 'warning' ? (
              <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
            ) : (
              <AlertCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
            )}
            <div>
              <div className="text-sm font-semibold">{feedback.title}</div>
              {feedback.details && feedback.details.length > 0 && (
                <ul className="mt-1 text-xs space-y-0.5 list-disc list-inside opacity-90">
                  {feedback.details.map((d, idx) => (
                    <li key={idx}>{d}</li>
                  ))}
                </ul>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="text-slate-500 hover:text-slate-800 p-1 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Interactive Mode Instruction Bar */}
      {(selectedSlot || pendingBlock) && (
        <div className="bg-indigo-50 border border-indigo-200 rounded-xl px-4 py-2.5 flex flex-wrap items-center justify-between gap-3 text-sm text-indigo-900">
          <div className="flex items-center gap-2">
            <MousePointerClick className="w-4 h-4 text-indigo-600" />
            {selectedSlot ? (
              <span>
                กำลังเลือกย้าย/สลับ: <strong>{selectedSlot.subjectCode}</strong> ({selectedSlot.duration} คาบ) — คลิกช่องว่างสีเขียวเพื่อย้าย หรือคลิกคาบอื่นที่ไม่ได้ล็อกเพื่อสลับ
              </span>
            ) : (
              <span>
                กำลังจัดวางรายวิชา: <strong>{pendingBlock?.subjectCode}</strong> ({pendingBlock?.duration} คาบ) — คลิกช่องว่างสีเขียวบนตารางเพื่อลงคาบ
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={() => {
              setSelectedSlotId(null);
              setPendingBlock(null);
            }}
            className="px-2.5 py-1 rounded-md bg-white border border-indigo-200 text-xs font-medium text-indigo-700 hover:bg-indigo-100 cursor-pointer"
          >
            ยกเลิกการเลือก
          </button>
        </div>
      )}

      {/* 5 x 11 Timetable Grid */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        {!timetable ? (
          <div className="p-12 text-center space-y-3">
            <Clock className="w-10 h-10 text-slate-300 mx-auto" />
            <h2 className="text-base font-semibold text-slate-700">
              ยังไม่มีตารางสอนสำหรับภาคเรียน {activeSemester?.label ?? activeSemesterId}
            </h2>
            <p className="text-sm text-slate-500">
              กดปุ่ม &ldquo;จัดตารางอัตโนมัติ (Auto-Generate)&rdquo; ด้านบนเพื่อเริ่มสร้างตารางสอน
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse min-w-[1040px] table-fixed">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200">
                  <th className="w-24 px-2 py-2.5 text-xs font-semibold text-slate-700 border-r border-slate-200 text-center">
                    วัน / คาบ
                  </th>
                  {PERIODS.map((p) => {
                    const isLunch = (LUNCH_CANDIDATE_PERIODS as readonly number[]).includes(
                      p.period
                    );
                    return (
                      <th
                        key={p.period}
                        className={`px-1 py-2 text-center border-r border-slate-200 last:border-r-0 ${
                          isLunch ? 'bg-amber-50/70' : ''
                        }`}
                      >
                        <div className="text-xs font-bold text-slate-800">
                          คาบ {p.label}
                        </div>
                        <div className="text-[10px] text-slate-500 font-normal">
                          {p.timeRange}
                        </div>
                        {isLunch && (
                          <div className="text-[9px] font-medium text-amber-700 mt-0.5">
                            ช่วงพักกลางวัน
                          </div>
                        )}
                      </th>
                    );
                  })}
                </tr>
              </thead>
              <tbody>
                {DAYS_OF_WEEK.map((dayObj) => {
                  const daySlots = visibleSlots
                    .filter((s) => s.day === dayObj.key)
                    .sort((a, b) => a.startPeriod - b.startPeriod);

                  // Build cells spanning periods 1..11
                  const cells: React.ReactNode[] = [];
                  let p = 1;
                  while (p <= 11) {
                    const startingSlot = daySlots.find((s) => s.startPeriod === p);
                    if (startingSlot) {
                      const span = Math.min(startingSlot.duration, 12 - p);
                      const room = roomMap.get(startingSlot.classroomId);
                      const teacher = teacherMap.get(startingSlot.teacherId);
                      const groupShortNames = startingSlot.groupIds
                        .map((gid) => groupMap.get(gid)?.shortName ?? gid)
                        .join(', ');
                      const totalStudents = startingSlot.groupIds.reduce(
                        (sum, gid) => sum + (groupMap.get(gid)?.studentCount ?? 0),
                        0
                      );

                      cells.push(
                        <td
                          key={`${dayObj.key}-p${p}`}
                          colSpan={span}
                          className="p-1 border-r border-b border-slate-200 align-top h-24"
                        >
                          <div
                            onClick={() => handleSlotClick(startingSlot)}
                            className={`h-full rounded-lg border p-1.5 flex flex-col justify-between transition cursor-pointer select-none ${getSlotStatusClasses(
                              startingSlot
                            )}`}
                          >
                            <div className="flex items-start justify-between gap-1">
                              <div className="min-w-0">
                                <div className="text-[11px] font-bold leading-tight truncate">
                                  {startingSlot.subjectCode}
                                </div>
                                <div className="text-[10px] opacity-85 line-clamp-2 leading-tight mt-0.5">
                                  {startingSlot.subjectName}
                                </div>
                              </div>
                              <div className="flex items-center gap-0.5 shrink-0">
                                <button
                                  type="button"
                                  title={startingSlot.locked ? 'ปลดล็อกคาบ' : 'ล็อกคาบ'}
                                  onClick={(e) => handleToggleLock(startingSlot.id, e)}
                                  className="p-0.5 rounded hover:bg-white/70 text-slate-600 cursor-pointer"
                                >
                                  {startingSlot.locked ? (
                                    <Lock className="w-3 h-3 text-indigo-600" />
                                  ) : (
                                    <Unlock className="w-3 h-3 opacity-60" />
                                  )}
                                </button>
                                {!startingSlot.locked && startingSlot.type !== 'activity' && (
                                  <button
                                    type="button"
                                    title="นำออกจากตาราง"
                                    onClick={(e) => handleRemoveSlot(startingSlot, e)}
                                    className="p-0.5 rounded hover:bg-rose-100 text-slate-500 hover:text-rose-700 cursor-pointer"
                                  >
                                    <Trash2 className="w-3 h-3" />
                                  </button>
                                )}
                              </div>
                            </div>

                            <div className="text-[10px] leading-tight mt-1 pt-1 border-t border-black/10 space-y-0.5">
                              {startingSlot.type === 'activity' ? (
                                <div className="font-medium text-emerald-800 truncate">
                                  {room?.code ?? 'กิจกรรม'} • ทุกกลุ่มเรียน
                                </div>
                              ) : (
                                <>
                                  <div className="flex items-center justify-between gap-1 font-medium truncate">
                                    <span className="truncate">
                                      {viewMode !== 'room' && (room?.code ?? '-')}
                                      {viewMode === 'room' && (teacher?.nickname ?? teacher?.fullName ?? '-')}
                                    </span>
                                    {totalStudents > 0 && (
                                      <span className="shrink-0 opacity-75">
                                        ({totalStudents})
                                      </span>
                                    )}
                                  </div>
                                  <div className="truncate opacity-80">
                                    {viewMode === 'group'
                                      ? teacher?.fullName ?? '-'
                                      : groupShortNames || '-'}
                                  </div>
                                </>
                              )}
                            </div>
                          </div>
                        </td>
                      );
                      p += span;
                    } else {
                      const isWedActivity =
                        dayObj.key === ACTIVITY_DAY &&
                        (ACTIVITY_PERIODS as readonly number[]).includes(p);
                      const isLunch = (LUNCH_CANDIDATE_PERIODS as readonly number[]).includes(
                        p
                      );
                      const isSelecting = Boolean(selectedSlot || pendingBlock);
                      const preview = isSelecting
                        ? cellPreviewMap.get(`${dayObj.key}-${p}`)
                        : undefined;

                      let cellBg = 'bg-white';
                      if (isWedActivity) cellBg = 'bg-emerald-50/50';
                      else if (isLunch) cellBg = 'bg-amber-50/30';

                      if (preview) {
                        if (preview.valid && preview.softViolations.length === 0) {
                          cellBg =
                            'bg-emerald-50/70 hover:bg-emerald-100/80 ring-inset ring-1 ring-emerald-300 cursor-pointer';
                        } else if (preview.valid) {
                          cellBg =
                            'bg-amber-50/80 hover:bg-amber-100/80 ring-inset ring-1 ring-amber-300 cursor-pointer';
                        } else {
                          cellBg =
                            'bg-rose-50/40 hover:bg-rose-50/80 ring-inset ring-1 ring-rose-200 cursor-not-allowed';
                        }
                      }

                      const currentPeriod = p;
                      cells.push(
                        <td
                          key={`${dayObj.key}-p${p}`}
                          onClick={() => handleEmptyCellClick(dayObj.key, currentPeriod)}
                          title={
                            preview
                              ? preview.valid
                                ? preview.softViolations.length > 0
                                  ? preview.softViolations.map((v) => v.message).join('\n')
                                  : 'คลิกเพื่อวางในช่องนี้'
                                : preview.hardViolations.map((v) => v.message).join('\n')
                              : undefined
                          }
                          className={`p-1 border-r border-b border-slate-200 h-24 text-center align-middle transition ${cellBg}`}
                        >
                          {isWedActivity && (
                            <span className="text-[10px] font-medium text-emerald-700/80">
                              คาบกิจกรรม
                            </span>
                          )}
                          {!isWedActivity && preview && (
                            <div className="text-[10px] font-medium">
                              {preview.valid ? (
                                preview.softViolations.length > 0 ? (
                                  <span className="text-amber-700">ลงได้ (เตือน)</span>
                                ) : (
                                  <span className="text-emerald-700">ว่าง / ลงได้</span>
                                )
                              ) : (
                                <span className="text-rose-400">ติดเงื่อนไข</span>
                              )}
                            </div>
                          )}
                        </td>
                      );
                      p += 1;
                    }
                  }

                  return (
                    <tr key={dayObj.key} className="hover:bg-slate-50/30">
                      <td className="px-2 py-2 border-r border-b border-slate-200 bg-slate-50/80 text-center">
                        <div className="text-xs font-bold text-slate-800">{dayObj.label}</div>
                        <div className="text-[10px] text-slate-500">{dayObj.shortLabel}</div>
                      </td>
                      {cells}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Diagnostics & Unplaced Panel */}
      {timetable && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {/* Hard Violations */}
          <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm flex flex-col">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                <AlertCircle className="w-4 h-4 text-rose-600" />
                ข้อผิดพลาดเงื่อนไขหลัก (Hard)
              </h2>
              <span
                className={`px-2 py-0.5 rounded-full text-xs font-bold ${
                  hardViolations.length === 0
                    ? 'bg-emerald-100 text-emerald-800'
                    : 'bg-rose-100 text-rose-800'
                }`}
              >
                {hardViolations.length}
              </span>
            </div>
            {hardViolations.length === 0 ? (
              <div className="text-xs text-emerald-700 bg-emerald-50 rounded-lg p-3 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                ผ่านเงื่อนไขหลักครบ 100% ไม่มีรายการซ้อนทับ
              </div>
            ) : (
              <ul className="space-y-1.5 max-h-64 overflow-y-auto pr-1">
                {hardViolations.map((hv, i) => (
                  <li
                    key={i}
                    className={`text-xs p-2 rounded-lg border ${
                      hv.type === 'teacher_load_out_of_range'
                        ? 'bg-amber-50 border-amber-200 text-amber-900'
                        : 'bg-rose-50 border-rose-200 text-rose-900'
                    }`}
                  >
                    {hv.message}
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* Soft Violations */}
          <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm flex flex-col">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                <Info className="w-4 h-4 text-amber-600" />
                เงื่อนไขรองที่ผ่อนปรน (Soft)
              </h2>
              <span
                className={`px-2 py-0.5 rounded-full text-xs font-bold ${
                  softViolations.length === 0
                    ? 'bg-emerald-100 text-emerald-800'
                    : 'bg-amber-100 text-amber-800'
                }`}
              >
                {softViolations.length}
              </span>
            </div>
            {softViolations.length === 0 ? (
              <div className="text-xs text-emerald-700 bg-emerald-50 rounded-lg p-3 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                จัดลงตามเวลาสะดวกและ Home Room ครบทุกข้อ
              </div>
            ) : (
              <ul className="space-y-1.5 max-h-64 overflow-y-auto pr-1">
                {softViolations.map((sv, i) => (
                  <li
                    key={i}
                    className="text-xs p-2 rounded-lg bg-amber-50 border border-amber-200 text-amber-900"
                  >
                    {sv.message}
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* Unplaced Offerings */}
          <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm flex flex-col">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                <BookOpen className="w-4 h-4 text-indigo-600" />
                รายวิชาที่ยังจัดไม่ลง (คลิกเพื่อวาง)
              </h2>
              <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-slate-100 text-slate-800">
                {unplacedBlockItems.length}
              </span>
            </div>
            {unplacedBlockItems.length === 0 ? (
              <div className="text-xs text-emerald-700 bg-emerald-50 rounded-lg p-3 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                จัดรายวิชาทั้งหมดลงตารางครบเรียบร้อยแล้ว
              </div>
            ) : (
              <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                {unplacedBlockItems.map((item) => (
                  <div
                    key={item.offering.id}
                    className="p-2.5 rounded-lg border border-slate-200 bg-slate-50/70 space-y-1.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="text-xs font-bold text-slate-900">
                          {item.subjectCode} {item.subjectName}
                        </div>
                        <div className="text-[11px] text-slate-600">
                          {item.teacherName} • {item.groupNames}
                        </div>
                      </div>
                      <span className="text-[10px] font-medium px-1.5 py-0.5 rounded bg-slate-200 text-slate-700 shrink-0">
                        {item.placedPeriods}/{item.offering.weeklyPeriods} คาบ
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {item.remainingBlocks.map((dur, idx) => (
                        <button
                          key={idx}
                          type="button"
                          onClick={() =>
                            handleSelectUnplacedBlock(
                              item.offering,
                              dur,
                              item.subjectCode,
                              item.subjectName
                            )
                          }
                          className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-indigo-600 hover:bg-indigo-700 text-white text-[11px] font-medium cursor-pointer"
                        >
                          <PlusCircle className="w-3 h-3" />
                          วางบล็อก {dur} คาบ
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default TimetablePage;
