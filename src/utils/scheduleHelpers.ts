import {
  ACTIVITY_DAY,
  ACTIVITY_PERIODS,
  TEACHER_MAX_WEEKLY_PERIODS,
  TEACHER_MIN_WEEKLY_PERIODS,
} from '../constants/schedule';
import type {
  AppDataset,
  ClassroomType,
  DayOfWeek,
  EducationLevel,
  Teacher,
} from '../types/models';

export const EDUCATION_LEVELS: EducationLevel[] = [
  'ปวช. 1',
  'ปวช. 2',
  'ปวช. 3',
  'ปวส. 1',
  'ปวส. 2',
];

export const CLASSROOM_TYPE_LABELS: Record<ClassroomType, string> = {
  lecture: 'ห้องบรรยาย',
  lab: 'ห้องปฏิบัติการ',
  workplace: 'สถานประกอบการ',
  activity: 'พื้นที่กิจกรรม',
};

export type TeacherLoadStatus = 'under' | 'ok' | 'over';

export interface TeacherLoadSummary {
  teacher: Teacher;
  weeklyPeriods: number;
  offeringCount: number;
  minHours: number;
  maxHours: number;
  status: TeacherLoadStatus;
}

export function getTeacherLoadStatus(
  weeklyPeriods: number,
  minHours = TEACHER_MIN_WEEKLY_PERIODS,
  maxHours = TEACHER_MAX_WEEKLY_PERIODS
): TeacherLoadStatus {
  if (weeklyPeriods < minHours) return 'under';
  if (weeklyPeriods > maxHours) return 'over';
  return 'ok';
}

export function getTeacherLoadSummaries(
  dataset: AppDataset,
  semesterId: string
): TeacherLoadSummary[] {
  const activeOfferings = dataset.courseOfferings.filter(
    (o) => o.semesterId === semesterId
  );

  return dataset.teachers.map((teacher) => {
    const teacherOfferings = activeOfferings.filter(
      (o) => o.teacherId === teacher.id
    );
    const weeklyPeriods = teacherOfferings.reduce(
      (sum, o) => sum + (Number.isFinite(o.weeklyPeriods) ? o.weeklyPeriods : 0),
      0
    );
    const minHours = teacher.minHours || TEACHER_MIN_WEEKLY_PERIODS;
    const maxHours = teacher.maxHours || TEACHER_MAX_WEEKLY_PERIODS;

    return {
      teacher,
      weeklyPeriods,
      offeringCount: teacherOfferings.length,
      minHours,
      maxHours,
      status: getTeacherLoadStatus(weeklyPeriods, minHours, maxHours),
    };
  });
}

export function isActivityReservedSlot(day: DayOfWeek, period: number): boolean {
  return (
    day === ACTIVITY_DAY &&
    (ACTIVITY_PERIODS as readonly number[]).includes(period)
  );
}

export function getDefaultBlockPattern(weeklyPeriods: number): number[] {
  if (weeklyPeriods <= 0) return [];
  if (weeklyPeriods === 5) return [2, 3];
  if (weeklyPeriods === 4) return [2, 2];
  if (weeklyPeriods <= 3) return [weeklyPeriods];
  const blocks: number[] = [];
  let remaining = weeklyPeriods;
  while (remaining > 0) {
    if (remaining === 5) {
      blocks.push(2, 3);
      remaining = 0;
    } else if (remaining === 4) {
      blocks.push(2, 2);
      remaining = 0;
    } else if (remaining > 3) {
      blocks.push(3);
      remaining -= 3;
    } else {
      blocks.push(remaining);
      remaining = 0;
    }
  }
  return blocks;
}

export function getBlockPatternPresets(weeklyPeriods: number): number[][] {
  if (weeklyPeriods <= 0) return [];
  switch (weeklyPeriods) {
    case 1:
      return [[1]];
    case 2:
      return [[2], [1, 1]];
    case 3:
      return [[3], [2, 1], [1, 1, 1]];
    case 4:
      return [[4], [2, 2], [3, 1]];
    case 5:
      return [[5], [2, 3], [3, 2], [2, 2, 1]];
    case 6:
      return [[3, 3], [2, 2, 2], [4, 2]];
    default:
      return [getDefaultBlockPattern(weeklyPeriods), [weeklyPeriods]];
  }
}

export function generateId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random()
    .toString(36)
    .slice(2, 6)}`;
}
