import { getDefaultBlockPattern } from '../utils/scheduleHelpers';
import {
  ACTIVITY_DAY,
  ACTIVITY_PERIODS,
  ACTIVITY_SUBJECT_CODE,
  ACTIVITY_SUBJECT_NAME,
  DAYS_OF_WEEK,
  LUNCH_CANDIDATE_PERIODS,
  TEACHER_MAX_WEEKLY_PERIODS,
  TEACHER_MIN_WEEKLY_PERIODS,
  TOTAL_PERIODS_PER_DAY,
} from '../constants/schedule';
import type {
  AppDataset,
  Classroom,
  CourseOffering,
  DayOfWeek,
  HardViolation,
  SoftViolation,
  StudentGroup,
  Subject,
  Teacher,
  Timetable,
  TimetableSlot,
} from '../types/models';

const DAY_KEYS: DayOfWeek[] = DAYS_OF_WEEK.map((d) => d.key);
const DAY_INDEX_MAP: Record<DayOfWeek, number> = {
  MON: 0,
  TUE: 1,
  WED: 2,
  THU: 3,
  FRI: 4,
};

const P4_BIT = 1 << (LUNCH_CANDIDATE_PERIODS[0] - 1);
const P5_BIT = 1 << (LUNCH_CANDIDATE_PERIODS[1] - 1);
const LUNCH_BOTH_BITS = P4_BIT | P5_BIT;
const WED_INDEX = DAY_INDEX_MAP[ACTIVITY_DAY];
const ACTIVITY_MASK = ACTIVITY_PERIODS.reduce((acc, p) => acc | (1 << (p - 1)), 0);

export interface TeacherLoadInfo {
  teacherId: string;
  teacherCode: string;
  teacherName: string;
  weeklyPeriods: number;
  offeringCount: number;
  minHours: number;
  maxHours: number;
  status: 'ok' | 'under' | 'over';
  isWithinStandardRange: boolean;
}

export interface GenerateTimetableOptions {
  enforceTeacherLoadRange?: boolean;
  timetableName?: string;
  timetableId?: string;
  lockedSlots?: TimetableSlot[];
  maxBacktrackNodes?: number;
}

export interface SlotPlacementCheckResult {
  valid: boolean;
  hardViolations: HardViolation[];
  softViolations: SoftViolation[];
}

export interface TimetableValidationResult {
  hardViolations: HardViolation[];
  softViolations: SoftViolation[];
  unplacedOfferingIds: string[];
  score: number;
}

export function getPeriodsCovered(startPeriod: number, duration: number): number[] {
  if (duration <= 0 || !Number.isFinite(startPeriod) || !Number.isFinite(duration)) {
    return [];
  }
  const periods: number[] = [];
  for (let i = 0; i < duration; i++) {
    periods.push(startPeriod + i);
  }
  return periods;
}

export function slotsOverlap(
  a: Pick<TimetableSlot, 'day' | 'startPeriod' | 'duration'>,
  b: Pick<TimetableSlot, 'day' | 'startPeriod' | 'duration'>
): boolean {
  if (a.day !== b.day) return false;
  if (a.duration <= 0 || b.duration <= 0) return false;
  const aEnd = a.startPeriod + a.duration - 1;
  const bEnd = b.startPeriod + b.duration - 1;
  return a.startPeriod <= bEnd && b.startPeriod <= aEnd;
}

/**
 * Counts weekly teaching periods per teacher from CourseOfferings.
 * Note: each CourseOffering counts once on the teacher's timetable even when combined across multiple groups.
 */
export function calculateTeacherLoads(
  offerings: CourseOffering[],
  teachers: Teacher[]
): Record<string, TeacherLoadInfo> {
  const result: Record<string, TeacherLoadInfo> = {};

  for (const teacher of teachers) {
    result[teacher.id] = {
      teacherId: teacher.id,
      teacherCode: teacher.code,
      teacherName: teacher.fullName,
      weeklyPeriods: 0,
      offeringCount: 0,
      minHours: teacher.minHours || TEACHER_MIN_WEEKLY_PERIODS,
      maxHours: teacher.maxHours || TEACHER_MAX_WEEKLY_PERIODS,
      status: 'under',
      isWithinStandardRange: false,
    };
  }

  for (const offering of offerings) {
    const info = result[offering.teacherId];
    if (!info) continue;
    info.weeklyPeriods += offering.weeklyPeriods;
    info.offeringCount += 1;
  }

  for (const info of Object.values(result)) {
    if (info.weeklyPeriods < TEACHER_MIN_WEEKLY_PERIODS) {
      info.status = 'under';
      info.isWithinStandardRange = false;
    } else if (info.weeklyPeriods > TEACHER_MAX_WEEKLY_PERIODS) {
      info.status = 'over';
      info.isWithinStandardRange = false;
    } else {
      info.status = 'ok';
      info.isWithinStandardRange = true;
    }
  }

  return result;
}

export function expandOfferingBlocks(offering: CourseOffering): number[] {
  const pattern = offering.blockPattern ?? [];
  const patternSum = pattern.reduce((sum, v) => sum + v, 0);
  if (
    pattern.length > 0 &&
    pattern.every((v) => Number.isInteger(v) && v >= 1 && v <= TOTAL_PERIODS_PER_DAY) &&
    patternSum === offering.weeklyPeriods
  ) {
    return [...pattern];
  }

  return getDefaultBlockPattern(offering.weeklyPeriods);
}

function getDayLabel(day: DayOfWeek): string {
  return DAYS_OF_WEEK.find((d) => d.key === day)?.label ?? day;
}

function isRoomShared(room: Classroom | undefined, slotType: TimetableSlot['type']): boolean {
  if (slotType === 'activity' || slotType === 'homeroom') return true;
  if (!room) return false;
  return room.type === 'activity' || room.type === 'workplace';
}

function isValidDayAndPeriod(day: DayOfWeek, startPeriod: number, duration: number): boolean {
  if (!DAY_KEYS.includes(day)) return false;
  if (!Number.isInteger(startPeriod) || !Number.isInteger(duration) || duration < 1) return false;
  return startPeriod >= 1 && startPeriod + duration - 1 <= TOTAL_PERIODS_PER_DAY;
}

function overlapsReservedActivity(day: DayOfWeek, startPeriod: number, duration: number): boolean {
  if (day !== ACTIVITY_DAY) return false;
  const endPeriod = startPeriod + duration - 1;
  return ACTIVITY_PERIODS.some((p) => p >= startPeriod && p <= endPeriod);
}

/**
 * Validates all Hard and Soft Constraints on a candidate timetable slot list.
 */
export function validateTimetable(
  slots: TimetableSlot[],
  dataset: AppDataset,
  semesterId: string
): TimetableValidationResult {
  const hardViolations: HardViolation[] = [];
  const softViolations: SoftViolation[] = [];

  const teacherMap = new Map<string, Teacher>(dataset.teachers.map((t) => [t.id, t]));
  const groupMap = new Map<string, StudentGroup>(dataset.studentGroups.map((g) => [g.id, g]));
  const classroomMap = new Map<string, Classroom>(dataset.classrooms.map((c) => [c.id, c]));
  const subjectMap = new Map<string, Subject>(dataset.subjects.map((s) => [s.id, s]));

  const teacherCellOwners = new Map<string, TimetableSlot[]>();
  const groupCellOwners = new Map<string, TimetableSlot[]>();
  const roomCellOwners = new Map<string, TimetableSlot[]>();
  const groupDayPeriods = new Map<string, Set<number>>();
  const teacherClassPeriods = new Map<string, number>();
  const placedOfferingPeriods = new Map<string, number>();

  for (const slot of slots) {
    // 1) Bounds check
    if (!isValidDayAndPeriod(slot.day, slot.startPeriod, slot.duration)) {
      hardViolations.push({
        type: 'out_of_bounds',
        message: `คาบเรียน ${slot.subjectCode} (${getDayLabel(slot.day)} คาบ ${slot.startPeriod}, ${slot.duration} คาบ) อยู่นอกกรอบ จันทร์–ศุกร์ คาบ 1–11`,
        entityId: slot.id,
        day: slot.day,
        period: slot.startPeriod,
      });
      continue;
    }

    const covered = getPeriodsCovered(slot.startPeriod, slot.duration);

    if (slot.type === 'class' && slot.teacherId) {
      teacherClassPeriods.set(
        slot.teacherId,
        (teacherClassPeriods.get(slot.teacherId) ?? 0) + slot.duration
      );
    }

    if (slot.offeringId) {
      placedOfferingPeriods.set(
        slot.offeringId,
        (placedOfferingPeriods.get(slot.offeringId) ?? 0) + slot.duration
      );
    }

    // 6) Wednesday P8-9 activity reservation
    if (slot.type !== 'activity' && overlapsReservedActivity(slot.day, slot.startPeriod, slot.duration)) {
      const conflictPeriod = covered.find((p) =>
        (ACTIVITY_PERIODS as readonly number[]).includes(p)
      );
      hardViolations.push({
        type: 'activity_slot_reserved',
        message: `${slot.subjectCode} ทับช่วงคาบกิจกรรมวันพุธ (คาบ 8–9)`,
        entityId: slot.id,
        day: ACTIVITY_DAY,
        period: conflictPeriod ?? ACTIVITY_PERIODS[0],
      });
    }

    // Teacher occupancy + Soft Constraint #1 (unavailableSlots)
    if (slot.teacherId) {
      const teacher = teacherMap.get(slot.teacherId);
      for (const period of covered) {
        const key = `${slot.teacherId}|${slot.day}|${period}`;
        const list = teacherCellOwners.get(key) ?? [];
        list.push(slot);
        teacherCellOwners.set(key, list);

        if (
          slot.type !== 'activity' &&
          teacher?.unavailableSlots.some((u) => u.day === slot.day && u.period === period)
        ) {
          softViolations.push({
            type: 'teacher_unavailable',
            teacherId: teacher.id,
            message: `${teacher.fullName} มีคาบสอน ${slot.subjectCode} ในช่วงที่ไม่สะดวกสอน (${getDayLabel(slot.day)} คาบ ${period})`,
            day: slot.day,
            period,
          });
        }
      }
    }

    // Group occupancy & lunch tracking
    for (const groupId of slot.groupIds) {
      const gdKey = `${groupId}|${slot.day}`;
      const periodSet = groupDayPeriods.get(gdKey) ?? new Set<number>();
      for (const period of covered) {
        periodSet.add(period);
        const key = `${groupId}|${slot.day}|${period}`;
        const list = groupCellOwners.get(key) ?? [];
        list.push(slot);
        groupCellOwners.set(key, list);
      }
      groupDayPeriods.set(gdKey, periodSet);
    }

    // Classroom occupancy
    const room = classroomMap.get(slot.classroomId);
    if (slot.classroomId && !isRoomShared(room, slot.type)) {
      for (const period of covered) {
        const key = `${slot.classroomId}|${slot.day}|${period}`;
        const list = roomCellOwners.get(key) ?? [];
        list.push(slot);
        roomCellOwners.set(key, list);
      }
    }
  }

  // 2) Teacher conflicts
  for (const [key, owners] of teacherCellOwners.entries()) {
    if (owners.length > 1) {
      const [teacherId, dayStr, periodStr] = key.split('|');
      const day = dayStr as DayOfWeek;
      const period = Number(periodStr);
      const teacher = teacherMap.get(teacherId);
      hardViolations.push({
        type: 'teacher_conflict',
        message: `ครู${teacher ? ` ${teacher.fullName}` : ''} สอนซ้อนกัน ${owners.length} วิชา (${owners.map((o) => o.subjectCode).join(', ')}) ใน${getDayLabel(day)} คาบ ${period}`,
        entityId: teacherId,
        day,
        period,
      });
    }
  }

  // 3) Student group conflicts
  for (const [key, owners] of groupCellOwners.entries()) {
    if (owners.length > 1) {
      const [groupId, dayStr, periodStr] = key.split('|');
      const day = dayStr as DayOfWeek;
      const period = Number(periodStr);
      const group = groupMap.get(groupId);
      hardViolations.push({
        type: 'group_conflict',
        message: `กลุ่มเรียน ${group?.shortName ?? groupId} เรียนซ้อนกัน ${owners.length} วิชา (${owners.map((o) => o.subjectCode).join(', ')}) ใน${getDayLabel(day)} คาบ ${period}`,
        entityId: groupId,
        day,
        period,
      });
    }
  }

  // 4) Classroom conflicts
  for (const [key, owners] of roomCellOwners.entries()) {
    if (owners.length > 1) {
      const [roomId, dayStr, periodStr] = key.split('|');
      const day = dayStr as DayOfWeek;
      const period = Number(periodStr);
      const room = classroomMap.get(roomId);
      hardViolations.push({
        type: 'room_conflict',
        message: `ห้องเรียน ${room?.code ?? roomId} ถูกใช้งานซ้อนกัน ${owners.length} รายการ ใน${getDayLabel(day)} คาบ ${period}`,
        entityId: roomId,
        day,
        period,
      });
    }
  }

  // 5) Lunch break check (Period 4 or 5 free for every group every day)
  for (const group of dataset.studentGroups) {
    for (const day of DAY_KEYS) {
      const periodSet = groupDayPeriods.get(`${group.id}|${day}`);
      if (!periodSet) continue;
      if (
        periodSet.has(LUNCH_CANDIDATE_PERIODS[0]) &&
        periodSet.has(LUNCH_CANDIDATE_PERIODS[1])
      ) {
        hardViolations.push({
          type: 'missing_lunch_break',
          message: `กลุ่มเรียน ${group.shortName} ไม่มีเวลาพักกลางวัน (มีเรียนทั้งคาบ 4 และคาบ 5) ใน${getDayLabel(day)}`,
          entityId: group.id,
          day,
          period: LUNCH_CANDIDATE_PERIODS[0],
        });
      }
    }
  }

  // 7) Teacher load range 18-50
  for (const teacher of dataset.teachers) {
    const periods = teacherClassPeriods.get(teacher.id) ?? 0;
    if (periods < TEACHER_MIN_WEEKLY_PERIODS || periods > TEACHER_MAX_WEEKLY_PERIODS) {
      hardViolations.push({
        type: 'teacher_load_out_of_range',
        message: `${teacher.fullName} มีภาระสอน ${periods} คาบ/สัปดาห์ (เกณฑ์ ${TEACHER_MIN_WEEKLY_PERIODS}–${TEACHER_MAX_WEEKLY_PERIODS} คาบ)`,
        entityId: teacher.id,
      });
    }
  }

  // Unplaced offerings in semester
  const semesterOfferings = dataset.courseOfferings.filter((o) => o.semesterId === semesterId);
  const unplacedOfferingIds: string[] = [];
  for (const offering of semesterOfferings) {
    const placed = placedOfferingPeriods.get(offering.id) ?? 0;
    if (placed < offering.weeklyPeriods) {
      unplacedOfferingIds.push(offering.id);
      const subject = subjectMap.get(offering.subjectId);
      const groupNames = offering.groupIds
        .map((gid) => groupMap.get(gid)?.shortName ?? gid)
        .join(', ');
      hardViolations.push({
        type: 'unplaced_offering',
        message: `ยังจัดลงตารางไม่ครบ: ${subject?.code ?? offering.subjectId} ${subject?.name ?? ''} (${groupNames}) จัดได้ ${placed}/${offering.weeklyPeriods} คาบ`,
        entityId: offering.id,
      });
    }
  }

  // Soft Constraint #2: Homeroom check
  for (const teacher of dataset.teachers) {
    const cfg = teacher.homeroomConfig;
    if (!cfg?.enabled) continue;
    const homeroomSlot = slots.find(
      (s) =>
        s.type === 'homeroom' &&
        s.teacherId === teacher.id &&
        s.groupIds.includes(cfg.groupId)
    );
    const group = groupMap.get(cfg.groupId);
    if (!homeroomSlot) {
      softViolations.push({
        type: 'homeroom_unplaced',
        teacherId: teacher.id,
        message: `ไม่สามารถจัดคาบ Home Room ให้ ${teacher.fullName} (กลุ่ม ${group?.shortName ?? cfg.groupId}) ได้`,
        day: cfg.day,
        period: cfg.period,
      });
    } else if (homeroomSlot.day !== cfg.day || homeroomSlot.startPeriod !== cfg.period) {
      softViolations.push({
        type: 'homeroom_moved',
        teacherId: teacher.id,
        message: `ย้ายคาบ Home Room ของ ${teacher.fullName} จาก${getDayLabel(cfg.day)} คาบ ${cfg.period} ไปยัง${getDayLabel(homeroomSlot.day)} คาบ ${homeroomSlot.startPeriod}`,
        day: homeroomSlot.day,
        period: homeroomSlot.startPeriod,
      });
    }
  }

  // Score calculation (0..100)
  let penalty = 0;
  for (const hv of hardViolations) {
    penalty += hv.type === 'teacher_load_out_of_range' ? 5 : 15;
  }
  for (const sv of softViolations) {
    if (sv.type === 'teacher_unavailable') penalty += 3;
    else if (sv.type === 'homeroom_moved') penalty += 2;
    else penalty += 4;
  }
  const score = Math.max(0, Math.min(100, Math.round(100 - penalty)));

  return {
    hardViolations,
    softViolations,
    unplacedOfferingIds,
    score,
  };
}

/**
 * Real-time conflict & soft-constraint checker for interactive manual editing.
 */
export function checkSlotPlacement(
  slots: TimetableSlot[],
  candidateSlot: TimetableSlot,
  dataset: AppDataset,
  ignoreSlotId?: string
): SlotPlacementCheckResult {
  const hardViolations: HardViolation[] = [];
  const softViolations: SoftViolation[] = [];

  if (!isValidDayAndPeriod(candidateSlot.day, candidateSlot.startPeriod, candidateSlot.duration)) {
    hardViolations.push({
      type: 'out_of_bounds',
      message: `ตำแหน่ง ${getDayLabel(candidateSlot.day)} คาบ ${candidateSlot.startPeriod} (ยาว ${candidateSlot.duration} คาบ) เกินขอบเขตคาบ 1–11`,
      entityId: candidateSlot.id,
      day: candidateSlot.day,
      period: candidateSlot.startPeriod,
    });
    return { valid: false, hardViolations, softViolations };
  }

  if (
    candidateSlot.type !== 'activity' &&
    overlapsReservedActivity(candidateSlot.day, candidateSlot.startPeriod, candidateSlot.duration)
  ) {
    hardViolations.push({
      type: 'activity_slot_reserved',
      message: 'วันพุธ คาบ 8–9 สงวนไว้สำหรับกิจกรรมองค์การวิชาชีพ (30000-2002)',
      entityId: candidateSlot.id,
      day: ACTIVITY_DAY,
      period: ACTIVITY_PERIODS[0],
    });
  }

  const otherSlots = ignoreSlotId ? slots.filter((s) => s.id !== ignoreSlotId) : slots;
  const teacherMap = new Map(dataset.teachers.map((t) => [t.id, t]));
  const groupMap = new Map(dataset.studentGroups.map((g) => [g.id, g]));
  const classroomMap = new Map(dataset.classrooms.map((c) => [c.id, c]));

  const candidateRoom = classroomMap.get(candidateSlot.classroomId);
  const candidateSharesRoom =
    !candidateSlot.classroomId || isRoomShared(candidateRoom, candidateSlot.type);

  for (const existing of otherSlots) {
    if (!slotsOverlap(candidateSlot, existing)) continue;

    if (
      candidateSlot.teacherId &&
      existing.teacherId &&
      candidateSlot.teacherId === existing.teacherId
    ) {
      const teacher = teacherMap.get(candidateSlot.teacherId);
      hardViolations.push({
        type: 'teacher_conflict',
        message: `ชนตารางครู ${teacher?.fullName ?? candidateSlot.teacherId} (กำลังสอน ${existing.subjectCode})`,
        entityId: candidateSlot.teacherId,
        day: candidateSlot.day,
        period: candidateSlot.startPeriod,
      });
    }

    for (const gid of candidateSlot.groupIds) {
      if (existing.groupIds.includes(gid)) {
        const group = groupMap.get(gid);
        hardViolations.push({
          type: 'group_conflict',
          message: `ชนตารางกลุ่มเรียน ${group?.shortName ?? gid} (มีวิชา ${existing.subjectCode})`,
          entityId: gid,
          day: candidateSlot.day,
          period: candidateSlot.startPeriod,
        });
      }
    }

    if (!candidateSharesRoom) {
      const existingRoom = classroomMap.get(existing.classroomId);
      if (
        existing.classroomId === candidateSlot.classroomId &&
        !isRoomShared(existingRoom, existing.type)
      ) {
        hardViolations.push({
          type: 'room_conflict',
          message: `ห้องเรียน ${candidateRoom?.code ?? candidateSlot.classroomId} ถูกใช้โดยวิชา ${existing.subjectCode}`,
          entityId: candidateSlot.classroomId,
          day: candidateSlot.day,
          period: candidateSlot.startPeriod,
        });
      }
    }
  }

  // Lunch break check for each group on candidateSlot.day
  const candidatePeriods = getPeriodsCovered(candidateSlot.startPeriod, candidateSlot.duration);
  for (const gid of candidateSlot.groupIds) {
    const occupied = new Set<number>(candidatePeriods);
    for (const existing of otherSlots) {
      if (existing.day === candidateSlot.day && existing.groupIds.includes(gid)) {
        for (const p of getPeriodsCovered(existing.startPeriod, existing.duration)) {
          occupied.add(p);
        }
      }
    }
    if (
      occupied.has(LUNCH_CANDIDATE_PERIODS[0]) &&
      occupied.has(LUNCH_CANDIDATE_PERIODS[1])
    ) {
      const group = groupMap.get(gid);
      hardViolations.push({
        type: 'missing_lunch_break',
        message: `กลุ่ม ${group?.shortName ?? gid} จะไม่มีเวลาพักกลางวันใน${getDayLabel(candidateSlot.day)} (คาบ 4 และ 5 ถูกใช้งานทั้งคู่)`,
        entityId: gid,
        day: candidateSlot.day,
        period: LUNCH_CANDIDATE_PERIODS[0],
      });
    }
  }

  // Soft check: teacher unavailableSlots
  if (candidateSlot.teacherId && candidateSlot.type !== 'activity') {
    const teacher = teacherMap.get(candidateSlot.teacherId);
    if (teacher) {
      for (const period of candidatePeriods) {
        if (teacher.unavailableSlots.some((u) => u.day === candidateSlot.day && u.period === period)) {
          softViolations.push({
            type: 'teacher_unavailable',
            teacherId: teacher.id,
            message: `${teacher.fullName} ไม่สะดวกสอนใน${getDayLabel(candidateSlot.day)} คาบ ${period}`,
            day: candidateSlot.day,
            period,
          });
        }
      }
    }
  }

  // Soft check: homeroom moved
  if (candidateSlot.type === 'homeroom' && candidateSlot.teacherId) {
    const teacher = teacherMap.get(candidateSlot.teacherId);
    const cfg = teacher?.homeroomConfig;
    if (
      teacher &&
      cfg?.enabled &&
      (candidateSlot.day !== cfg.day || candidateSlot.startPeriod !== cfg.period)
    ) {
      softViolations.push({
        type: 'homeroom_moved',
        teacherId: teacher.id,
        message: `ตำแหน่งนี้ไม่ใช่คาบ Home Room ที่ตั้งไว้ (${getDayLabel(cfg.day)} คาบ ${cfg.period})`,
        day: candidateSlot.day,
        period: candidateSlot.startPeriod,
      });
    }
  }

  return {
    valid: hardViolations.length === 0,
    hardViolations,
    softViolations,
  };
}

// ============================================================================
// Backtracking + Constraint-Based Solver
// ============================================================================

interface BlockTask {
  taskId: string;
  offering: CourseOffering;
  subjectCode: string;
  subjectName: string;
  duration: number;
  sharesRoom: boolean;
  priorityScore: number;
}

interface CandidateMove {
  dayIdx: number;
  startPeriod: number;
  mask: number;
  penalty: number;
}

interface SolverState {
  teacherBusy: Map<string, number[]>;
  groupBusy: Map<string, number[]>;
  roomBusy: Map<string, number[]>;
  offeringDays: Map<string, Set<number>>;
  placedSlots: TimetableSlot[];
}

function getPeriodMask(startPeriod: number, duration: number): number {
  let mask = 0;
  for (let i = 0; i < duration; i++) {
    mask |= 1 << (startPeriod + i - 1);
  }
  return mask;
}

function ensureMaskArray(map: Map<string, number[]>, key: string): number[] {
  let arr = map.get(key);
  if (!arr) {
    arr = [0, 0, 0, 0, 0];
    map.set(key, arr);
  }
  return arr;
}

function cloneSolverState(state: SolverState): SolverState {
  const copyMap = (src: Map<string, number[]>): Map<string, number[]> => {
    const dst = new Map<string, number[]>();
    for (const [k, v] of src.entries()) {
      dst.set(k, [...v]);
    }
    return dst;
  };
  const copyDays = new Map<string, Set<number>>();
  for (const [k, v] of state.offeringDays.entries()) {
    copyDays.set(k, new Set(v));
  }
  return {
    teacherBusy: copyMap(state.teacherBusy),
    groupBusy: copyMap(state.groupBusy),
    roomBusy: copyMap(state.roomBusy),
    offeringDays: copyDays,
    placedSlots: [...state.placedSlots],
  };
}

function createsIsolatedOnePeriodGap(dayMask: number, dayIdx: number): boolean {
  // Treat WED activity P8-9 as occupied barrier for gap analysis
  const blocked = dayIdx === WED_INDEX ? dayMask | ACTIVITY_MASK : dayMask;
  let consecutiveFree = 0;
  for (let p = 1; p <= TOTAL_PERIODS_PER_DAY; p++) {
    const bit = 1 << (p - 1);
    if ((blocked & bit) === 0) {
      consecutiveFree += 1;
    } else {
      if (consecutiveFree === 1) {
        // Ignore single lunch break slot at P4/P5 if the other lunch slot is occupied
        const prevBit = 1 << (p - 2);
        const isLunchSlot =
          (prevBit === P4_BIT && (blocked & P5_BIT) !== 0) ||
          (prevBit === P5_BIT && (blocked & P4_BIT) !== 0);
        if (!isLunchSlot) return true;
      }
      consecutiveFree = 0;
    }
  }
  if (consecutiveFree === 1) {
    return true;
  }
  return false;
}

function getTeacherUnavailableMask(teacher: Teacher | undefined): number[] {
  const masks = [0, 0, 0, 0, 0];
  if (!teacher) return masks;
  for (const slot of teacher.unavailableSlots) {
    const dIdx = DAY_INDEX_MAP[slot.day];
    if (dIdx !== undefined && slot.period >= 1 && slot.period <= TOTAL_PERIODS_PER_DAY) {
      masks[dIdx] |= 1 << (slot.period - 1);
    }
  }
  return masks;
}

function getValidCandidates(
  task: BlockTask,
  state: SolverState,
  teacherUnavailMask: number[],
  jitterSeed: number
): CandidateMove[] {
  const candidates: CandidateMove[] = [];
  const tBusy = task.offering.teacherId
    ? state.teacherBusy.get(task.offering.teacherId)
    : undefined;
  const rBusy =
    !task.sharesRoom && task.offering.classroomId
      ? state.roomBusy.get(task.offering.classroomId)
      : undefined;
  const usedDays = state.offeringDays.get(task.offering.id);

  for (let dayIdx = 0; dayIdx < DAY_KEYS.length; dayIdx++) {
    const maxStart = TOTAL_PERIODS_PER_DAY - task.duration + 1;
    for (let startPeriod = 1; startPeriod <= maxStart; startPeriod++) {
      const mask = getPeriodMask(startPeriod, task.duration);

      // Reserved WED P8-9 activity
      if (dayIdx === WED_INDEX && (mask & ACTIVITY_MASK) !== 0) continue;

      // Teacher conflict
      if (tBusy && (tBusy[dayIdx] & mask) !== 0) continue;

      // Room conflict
      if (rBusy && (rBusy[dayIdx] & mask) !== 0) continue;

      // Group conflicts + lunch break reservation
      let groupOk = true;
      let createsGapPenalty = 0;
      let adjacencyBonus = 0;
      for (const gid of task.offering.groupIds) {
        const gBusy = state.groupBusy.get(gid);
        const curMask = gBusy ? gBusy[dayIdx] : 0;
        if ((curMask & mask) !== 0) {
          groupOk = false;
          break;
        }
        const nextMask = curMask | mask;
        if ((nextMask & LUNCH_BOTH_BITS) === LUNCH_BOTH_BITS) {
          groupOk = false;
          break;
        }
        if (createsIsolatedOnePeriodGap(nextMask, dayIdx)) {
          createsGapPenalty += 25;
        }
        // Prefer packing adjacent to start of day (P1), end of day (P11), or existing blocks
        const leftBit = startPeriod > 1 ? 1 << (startPeriod - 2) : 0;
        const rightPeriod = startPeriod + task.duration;
        const rightBit = rightPeriod <= TOTAL_PERIODS_PER_DAY ? 1 << (rightPeriod - 1) : 0;
        if (startPeriod === 1 || (curMask & leftBit) !== 0) {
          adjacencyBonus -= 6;
        }
        if (rightPeriod - 1 === TOTAL_PERIODS_PER_DAY || (curMask & rightBit) !== 0) {
          adjacencyBonus -= 4;
        }
        // On WED, prefer packing flush against P8-9 activity
        if (dayIdx === WED_INDEX && (rightPeriod === 8 || startPeriod === 10)) {
          adjacencyBonus -= 6;
        }
      }
      if (!groupOk) continue;

      // Scoring candidate
      let penalty = createsGapPenalty + adjacencyBonus;

      // Soft Constraint #1: teacher unavailable slots
      const unavailOverlap = teacherUnavailMask[dayIdx] & mask;
      if (unavailOverlap !== 0) {
        // Count set bits
        let bits = unavailOverlap;
        while (bits > 0) {
          penalty += (bits & 1) * 200;
          bits >>= 1;
        }
      }

      // Prefer spreading blocks of same offering across different days
      if (usedDays?.has(dayIdx)) {
        penalty += 60;
      }

      // Slight preference for daytime periods (1..9) over evening periods (10..11)
      const endPeriod = startPeriod + task.duration - 1;
      if (endPeriod >= 10) {
        penalty += (endPeriod - 9) * 14;
      }

      // Deterministic pseudo-random jitter for multi-start diversity
      const hash =
        ((dayIdx * 31 + startPeriod * 17 + jitterSeed * 13 + task.duration * 7) % 11) * 0.5;
      penalty += hash;

      candidates.push({ dayIdx, startPeriod, mask, penalty });
    }
  }

  candidates.sort((a, b) => a.penalty - b.penalty);
  return candidates;
}

function applyTaskToState(
  task: BlockTask,
  cand: CandidateMove,
  state: SolverState,
  slotId: string
): void {
  if (task.offering.teacherId) {
    const arr = ensureMaskArray(state.teacherBusy, task.offering.teacherId);
    arr[cand.dayIdx] |= cand.mask;
  }
  for (const gid of task.offering.groupIds) {
    const arr = ensureMaskArray(state.groupBusy, gid);
    arr[cand.dayIdx] |= cand.mask;
  }
  if (!task.sharesRoom && task.offering.classroomId) {
    const arr = ensureMaskArray(state.roomBusy, task.offering.classroomId);
    arr[cand.dayIdx] |= cand.mask;
  }
  let days = state.offeringDays.get(task.offering.id);
  if (!days) {
    days = new Set();
    state.offeringDays.set(task.offering.id, days);
  }
  days.add(cand.dayIdx);

  state.placedSlots.push({
    id: slotId,
    offeringId: task.offering.id,
    subjectCode: task.subjectCode,
    subjectName: task.subjectName,
    teacherId: task.offering.teacherId,
    groupIds: [...task.offering.groupIds],
    classroomId: task.offering.classroomId,
    day: DAY_KEYS[cand.dayIdx],
    startPeriod: cand.startPeriod,
    duration: task.duration,
    type: 'class',
    locked: false,
  });
}

function removeTaskFromState(
  task: BlockTask,
  cand: CandidateMove,
  state: SolverState,
  hadDayBefore: boolean
): void {
  if (task.offering.teacherId) {
    const arr = state.teacherBusy.get(task.offering.teacherId);
    if (arr) arr[cand.dayIdx] &= ~cand.mask;
  }
  for (const gid of task.offering.groupIds) {
    const arr = state.groupBusy.get(gid);
    if (arr) arr[cand.dayIdx] &= ~cand.mask;
  }
  if (!task.sharesRoom && task.offering.classroomId) {
    const arr = state.roomBusy.get(task.offering.classroomId);
    if (arr) arr[cand.dayIdx] &= ~cand.mask;
  }
  if (!hadDayBefore) {
    state.offeringDays.get(task.offering.id)?.delete(cand.dayIdx);
  }
  state.placedSlots.pop();
}

function buildStateFromSlots(
  slots: TimetableSlot[],
  classroomMap: Map<string, Classroom>
): SolverState {
  const state: SolverState = {
    teacherBusy: new Map(),
    groupBusy: new Map(),
    roomBusy: new Map(),
    offeringDays: new Map(),
    placedSlots: [...slots],
  };

  for (const slot of slots) {
    const dayIdx = DAY_INDEX_MAP[slot.day];
    if (dayIdx === undefined) continue;
    const mask = getPeriodMask(slot.startPeriod, slot.duration);
    if (slot.teacherId) {
      ensureMaskArray(state.teacherBusy, slot.teacherId)[dayIdx] |= mask;
    }
    for (const gid of slot.groupIds) {
      ensureMaskArray(state.groupBusy, gid)[dayIdx] |= mask;
    }
    const room = classroomMap.get(slot.classroomId);
    if (slot.classroomId && !isRoomShared(room, slot.type)) {
      ensureMaskArray(state.roomBusy, slot.classroomId)[dayIdx] |= mask;
    }
    if (slot.offeringId) {
      let days = state.offeringDays.get(slot.offeringId);
      if (!days) {
        days = new Set();
        state.offeringDays.set(slot.offeringId, days);
      }
      days.add(dayIdx);
    }
  }
  return state;
}

function placeHomeroomSlots(
  state: SolverState,
  dataset: AppDataset
): void {
  const groupSet = new Set(dataset.studentGroups.map((g) => g.id));
  for (const teacher of dataset.teachers) {
    const cfg = teacher.homeroomConfig;
    if (!cfg?.enabled || !groupSet.has(cfg.groupId)) continue;

    // Skip if already placed via lockedSlots
    const alreadyExists = state.placedSlots.some(
      (s) =>
        s.type === 'homeroom' &&
        s.teacherId === teacher.id &&
        s.groupIds.includes(cfg.groupId)
    );
    if (alreadyExists) continue;

    const teacherUnavail = getTeacherUnavailableMask(teacher);
    const preferredDayIdx = DAY_INDEX_MAP[cfg.day] ?? 0;
    const tBusy = ensureMaskArray(state.teacherBusy, teacher.id);
    const gBusy = ensureMaskArray(state.groupBusy, cfg.groupId);

    const canPlaceAt = (dayIdx: number, period: number): boolean => {
      if (period < 1 || period > TOTAL_PERIODS_PER_DAY) return false;
      const mask = 1 << (period - 1);
      if (dayIdx === WED_INDEX && (mask & ACTIVITY_MASK) !== 0) return false;
      if ((tBusy[dayIdx] & mask) !== 0) return false;
      if ((gBusy[dayIdx] & mask) !== 0) return false;
      if (((gBusy[dayIdx] | mask) & LUNCH_BOTH_BITS) === LUNCH_BOTH_BITS) return false;
      return true;
    };

    let chosenDayIdx = -1;
    let chosenPeriod = -1;

    if (canPlaceAt(preferredDayIdx, cfg.period)) {
      chosenDayIdx = preferredDayIdx;
      chosenPeriod = cfg.period;
    } else {
      let bestPenalty = Number.POSITIVE_INFINITY;
      for (let dIdx = 0; dIdx < DAY_KEYS.length; dIdx++) {
        for (let p = 1; p <= TOTAL_PERIODS_PER_DAY; p++) {
          if (!canPlaceAt(dIdx, p)) continue;
          const mask = 1 << (p - 1);
          let penalty = 0;
          if ((teacherUnavail[dIdx] & mask) !== 0) penalty += 100;
          if (dIdx !== preferredDayIdx) penalty += 10;
          if (p >= 10) penalty += 15;
          penalty += Math.abs(p - cfg.period);
          if (penalty < bestPenalty) {
            bestPenalty = penalty;
            chosenDayIdx = dIdx;
            chosenPeriod = p;
          }
        }
      }
    }

    if (chosenDayIdx >= 0 && chosenPeriod >= 1) {
      const mask = 1 << (chosenPeriod - 1);
      tBusy[chosenDayIdx] |= mask;
      gBusy[chosenDayIdx] |= mask;
      state.placedSlots.push({
        id: `slot-homeroom-${teacher.id}-${cfg.groupId}`,
        subjectCode: 'HOMEROOM',
        subjectName: 'กิจกรรมโฮมรูม',
        teacherId: teacher.id,
        groupIds: [cfg.groupId],
        classroomId: '',
        day: DAY_KEYS[chosenDayIdx],
        startPeriod: chosenPeriod,
        duration: 1,
        type: 'homeroom',
        locked: false,
      });
    }
  }
}

/**
 * Generates an optimal timetable for the given semester using Most-Constrained-First
 * MRV Backtracking search + swap repair.
 */
export function generateTimetable(
  dataset: AppDataset,
  semesterId: string,
  options: GenerateTimetableOptions = {}
): Timetable {
  const {
    enforceTeacherLoadRange = false,
    timetableName,
    timetableId = `tt-${semesterId}-${Date.now()}`,
    lockedSlots = [],
    maxBacktrackNodes = 25000,
  } = options;

  const semester = dataset.semesters.find((s) => s.id === semesterId);
  const resolvedName =
    timetableName ?? `ตารางสอน ภาคเรียน ${semester?.label ?? semesterId}`;

  const semesterOfferings = dataset.courseOfferings.filter(
    (o) => o.semesterId === semesterId
  );

  // Check teacher load range strictly if requested
  if (enforceTeacherLoadRange) {
    const loads = calculateTeacherLoads(semesterOfferings, dataset.teachers);
    const outOfRange = Object.values(loads).some((l) => !l.isWithinStandardRange);
    if (outOfRange) {
      const validation = validateTimetable([], dataset, semesterId);
      return {
        id: timetableId,
        semesterId,
        name: resolvedName,
        status: 'draft',
        updatedAt: new Date().toISOString(),
        slots: [],
        hardViolations: validation.hardViolations,
        softViolations: validation.softViolations,
        unplacedOfferingIds: validation.unplacedOfferingIds,
        score: validation.score,
      };
    }
  }

  const subjectMap = new Map(dataset.subjects.map((s) => [s.id, s]));
  const teacherMap = new Map(dataset.teachers.map((t) => [t.id, t]));
  const classroomMap = new Map(dataset.classrooms.map((c) => [c.id, c]));

  // Pre-allocate Wednesday Periods 8-9 Activity for all active groups
  const activeGroupIds = dataset.studentGroups.map((g) => g.id);
  const activityRoom = dataset.classrooms.find((c) => c.type === 'activity');
  const baseSlots: TimetableSlot[] = [...lockedSlots];

  const hasActivitySlot = baseSlots.some(
    (s) =>
      s.type === 'activity' &&
      s.day === ACTIVITY_DAY &&
      s.startPeriod === ACTIVITY_PERIODS[0]
  );

  if (!hasActivitySlot && activeGroupIds.length > 0) {
    baseSlots.push({
      id: `slot-activity-${semesterId}`,
      subjectCode: ACTIVITY_SUBJECT_CODE,
      subjectName: ACTIVITY_SUBJECT_NAME,
      teacherId: '',
      groupIds: activeGroupIds,
      classroomId: activityRoom?.id ?? '',
      day: ACTIVITY_DAY,
      startPeriod: ACTIVITY_PERIODS[0],
      duration: ACTIVITY_PERIODS.length,
      type: 'activity',
      locked: true,
    });
  }

  // Count periods already locked per offering
  const lockedDurationByOffering = new Map<string, number>();
  for (const s of baseSlots) {
    if (s.offeringId) {
      lockedDurationByOffering.set(
        s.offeringId,
        (lockedDurationByOffering.get(s.offeringId) ?? 0) + s.duration
      );
    }
  }

  // Compute tightness metrics for Most-Constrained-First ordering
  const groupTotalPeriods = new Map<string, number>();
  const roomTotalPeriods = new Map<string, number>();
  const teacherTotalPeriods = new Map<string, number>();

  for (const off of semesterOfferings) {
    for (const gid of off.groupIds) {
      groupTotalPeriods.set(gid, (groupTotalPeriods.get(gid) ?? 0) + off.weeklyPeriods);
    }
    const room = classroomMap.get(off.classroomId);
    if (off.classroomId && !isRoomShared(room, 'class')) {
      roomTotalPeriods.set(
        off.classroomId,
        (roomTotalPeriods.get(off.classroomId) ?? 0) + off.weeklyPeriods
      );
    }
    if (off.teacherId) {
      teacherTotalPeriods.set(
        off.teacherId,
        (teacherTotalPeriods.get(off.teacherId) ?? 0) + off.weeklyPeriods
      );
    }
  }

  // Expand offerings into block tasks
  const tasks: BlockTask[] = [];
  for (const off of semesterOfferings) {
    const blocks = expandOfferingBlocks(off);
    let lockedLeft = lockedDurationByOffering.get(off.id) ?? 0;
    const subject = subjectMap.get(off.subjectId);
    const room = classroomMap.get(off.classroomId);
    const sharesRoom = !off.classroomId || isRoomShared(room, 'class');

    const maxGroupLoad = Math.max(
      0,
      ...off.groupIds.map((gid) => groupTotalPeriods.get(gid) ?? 0)
    );
    const roomLoad = sharesRoom ? 0 : roomTotalPeriods.get(off.classroomId) ?? 0;
    const teacherLoad = teacherTotalPeriods.get(off.teacherId) ?? 0;
    const teacherUnavailCount = teacherMap.get(off.teacherId)?.unavailableSlots.length ?? 0;

    blocks.forEach((duration, idx) => {
      if (lockedLeft >= duration) {
        lockedLeft -= duration;
        return;
      }
      const effectiveDuration = duration - lockedLeft;
      lockedLeft = 0;

      const priorityScore =
        maxGroupLoad * 100 +
        (off.groupIds.length > 1 ? 800 : 0) +
        effectiveDuration * 250 +
        roomLoad * 25 +
        teacherLoad * 20 +
        teacherUnavailCount * 15;

      tasks.push({
        taskId: `${off.id}-b${idx}`,
        offering: off,
        subjectCode: subject?.code ?? off.subjectId,
        subjectName: subject?.name ?? off.subjectId,
        duration: effectiveDuration,
        sharesRoom,
        priorityScore,
      });
    });
  }

  // Sort static fallback order: Most Constrained First
  tasks.sort((a, b) => b.priorityScore - a.priorityScore);

  const teacherUnavailMap = new Map<string, number[]>();
  for (const t of dataset.teachers) {
    teacherUnavailMap.set(t.id, getTeacherUnavailableMask(t));
  }

  let bestState: SolverState | null = null;
  let bestPlacedCount = -1;
  let bestPenalty = Number.POSITIVE_INFINITY;

  const MAX_ATTEMPTS = 4;
  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
    const state = buildStateFromSlots(baseSlots, classroomMap);
    const unplaced = new Set<number>(tasks.map((_, idx) => idx));
    let nodesVisited = 0;
    let totalPenalty = 0;
    let solvedAll = false;

    const search = (): boolean => {
      if (unplaced.size === 0) {
        solvedAll = true;
        return true;
      }
      if (nodesVisited >= maxBacktrackNodes) {
        return false;
      }
      nodesVisited += 1;

      // Dynamic MRV: pick remaining task with fewest valid candidates (tie-break by priorityScore)
      let chosenTaskIdx = -1;
      let chosenCandidates: CandidateMove[] = [];
      let minDomainSize = Number.POSITIVE_INFINITY;
      let highestPriority = -1;

      for (const idx of unplaced) {
        const task = tasks[idx];
        const unavailMask = teacherUnavailMap.get(task.offering.teacherId) ?? [0, 0, 0, 0, 0];
        const cands = getValidCandidates(task, state, unavailMask, attempt);

        if (cands.length === 0) {
          // Fail fast
          return false;
        }

        if (
          cands.length < minDomainSize ||
          (cands.length === minDomainSize && task.priorityScore > highestPriority)
        ) {
          minDomainSize = cands.length;
          highestPriority = task.priorityScore;
          chosenTaskIdx = idx;
          chosenCandidates = cands;
          if (minDomainSize === 1) break;
        }
      }

      if (chosenTaskIdx === -1) return false;

      const task = tasks[chosenTaskIdx];
      unplaced.delete(chosenTaskIdx);

      // Explore top candidates (limit branching on huge domains to prevent blowup)
      const branchLimit = Math.min(chosenCandidates.length, attempt === 0 ? 12 : 16);
      for (let i = 0; i < branchLimit; i++) {
        const cand = chosenCandidates[i];
        const hadDayBefore = state.offeringDays.get(task.offering.id)?.has(cand.dayIdx) ?? false;
        applyTaskToState(task, cand, state, `slot-${task.taskId}`);
        totalPenalty += cand.penalty;

        if (search()) return true;

        totalPenalty -= cand.penalty;
        removeTaskFromState(task, cand, state, hadDayBefore);

        if (nodesVisited >= maxBacktrackNodes) break;
      }

      unplaced.add(chosenTaskIdx);
      return false;
    };

    search();

    // If backtracking didn't place all tasks, perform greedy fill + 1-swap repair on remaining tasks
    if (!solvedAll) {
      const greedyState = buildStateFromSlots(baseSlots, classroomMap);
      let greedyPenalty = 0;
      const leftoverTasks: BlockTask[] = [];

      // Slightly reorder on later attempts to break ties differently
      const orderedTasks = [...tasks];
      if (attempt > 0) {
        orderedTasks.sort(
          (a, b) =>
            b.priorityScore +
            ((b.duration * 19 + attempt * 37) % 97) -
            (a.priorityScore + ((a.duration * 19 + attempt * 37) % 97))
        );
      }

      for (const task of orderedTasks) {
        const unavailMask = teacherUnavailMap.get(task.offering.teacherId) ?? [0, 0, 0, 0, 0];
        const cands = getValidCandidates(task, greedyState, unavailMask, attempt);
        if (cands.length > 0) {
          applyTaskToState(task, cands[0], greedyState, `slot-${task.taskId}`);
          greedyPenalty += cands[0].penalty;
        } else {
          leftoverTasks.push(task);
        }
      }

      // 1-swap repair for any leftover tasks
      if (leftoverTasks.length > 0) {
        const taskBySlotId = new Map(
          tasks.map((t) => [`slot-${t.taskId}`, t])
        );
        for (const missingTask of leftoverTasks) {
          const unavailMask =
            teacherUnavailMap.get(missingTask.offering.teacherId) ?? [0, 0, 0, 0, 0];
          let repaired = false;

          // Try displacing one non-locked placed slot
          const candidateExisting = greedyState.placedSlots.filter(
            (s) => s.type === 'class' && !s.locked && taskBySlotId.has(s.id)
          );
          for (const victimSlot of candidateExisting) {
            const victimTask = taskBySlotId.get(victimSlot.id);
            if (!victimTask) continue;

            const reducedSlots = greedyState.placedSlots.filter((s) => s.id !== victimSlot.id);
            const trialState = buildStateFromSlots(reducedSlots, classroomMap);

            const missingCands = getValidCandidates(missingTask, trialState, unavailMask, attempt);
            if (missingCands.length === 0) continue;

            for (let mc = 0; mc < Math.min(missingCands.length, 6); mc++) {
              const candA = missingCands[mc];
              const hadDayA =
                trialState.offeringDays.get(missingTask.offering.id)?.has(candA.dayIdx) ?? false;
              applyTaskToState(missingTask, candA, trialState, `slot-${missingTask.taskId}`);

              const victimUnavail =
                teacherUnavailMap.get(victimTask.offering.teacherId) ?? [0, 0, 0, 0, 0];
              const victimCands = getValidCandidates(victimTask, trialState, victimUnavail, attempt);
              if (victimCands.length > 0) {
                applyTaskToState(victimTask, victimCands[0], trialState, victimSlot.id);
                // Commit repair
                greedyState.teacherBusy = trialState.teacherBusy;
                greedyState.groupBusy = trialState.groupBusy;
                greedyState.roomBusy = trialState.roomBusy;
                greedyState.offeringDays = trialState.offeringDays;
                greedyState.placedSlots = trialState.placedSlots;
                repaired = true;
                break;
              }
              removeTaskFromState(missingTask, candA, trialState, hadDayA);
            }
            if (repaired) break;
          }
        }
      }

      const placedCount = greedyState.placedSlots.filter((s) => s.type === 'class').length;
      if (
        placedCount > bestPlacedCount ||
        (placedCount === bestPlacedCount && greedyPenalty < bestPenalty)
      ) {
        bestState = greedyState;
        bestPlacedCount = placedCount;
        bestPenalty = greedyPenalty;
      }
    } else {
      const placedCount = state.placedSlots.filter((s) => s.type === 'class').length;
      if (
        placedCount > bestPlacedCount ||
        (placedCount === bestPlacedCount && totalPenalty < bestPenalty)
      ) {
        bestState = state;
        bestPlacedCount = placedCount;
        bestPenalty = totalPenalty;
      }
      // If 0 penalty (perfect placement), stop early!
      if (totalPenalty < 30) break;
    }
  }

  const finalState = bestState
    ? cloneSolverState(bestState)
    : buildStateFromSlots(baseSlots, classroomMap);

  // Place Soft Constraint #2: Home Room (1 period/week)
  placeHomeroomSlots(finalState, dataset);

  const validation = validateTimetable(finalState.placedSlots, dataset, semesterId);

  return {
    id: timetableId,
    semesterId,
    name: resolvedName,
    status: 'draft',
    updatedAt: new Date().toISOString(),
    slots: finalState.placedSlots,
    hardViolations: validation.hardViolations,
    softViolations: validation.softViolations,
    unplacedOfferingIds: validation.unplacedOfferingIds,
    score: validation.score,
  };
}
