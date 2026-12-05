import type { DayOfWeek } from '../types/models';

export interface PeriodDefinition {
  period: number;
  label: string;
  timeRange: string;
  startTime: string;
  endTime: string;
}

export const DAYS_OF_WEEK: { key: DayOfWeek; label: string; shortLabel: string }[] = [
  { key: 'MON', label: 'วันจันทร์', shortLabel: 'จ.' },
  { key: 'TUE', label: 'วันอังคาร', shortLabel: 'อ.' },
  { key: 'WED', label: 'วันพุธ', shortLabel: 'พ.' },
  { key: 'THU', label: 'วันพฤหัสบดี', shortLabel: 'พฤ.' },
  { key: 'FRI', label: 'วันศุกร์', shortLabel: 'ศ.' },
];

export const PERIODS: PeriodDefinition[] = [
  { period: 1, label: '1', timeRange: '08:30-09:30', startTime: '08:30', endTime: '09:30' },
  { period: 2, label: '2', timeRange: '09:30-10:30', startTime: '09:30', endTime: '10:30' },
  { period: 3, label: '3', timeRange: '10:30-11:30', startTime: '10:30', endTime: '11:30' },
  { period: 4, label: '4', timeRange: '11:30-12:30', startTime: '11:30', endTime: '12:30' },
  { period: 5, label: '5', timeRange: '12:30-13:30', startTime: '12:30', endTime: '13:30' },
  { period: 6, label: '6', timeRange: '13:30-14:30', startTime: '13:30', endTime: '14:30' },
  { period: 7, label: '7', timeRange: '14:30-15:30', startTime: '14:30', endTime: '15:30' },
  { period: 8, label: '8', timeRange: '15:30-16:30', startTime: '15:30', endTime: '16:30' },
  { period: 9, label: '9', timeRange: '16:30-17:30', startTime: '16:30', endTime: '17:30' },
  { period: 10, label: '10', timeRange: '17:30-18:30', startTime: '17:30', endTime: '18:30' },
  { period: 11, label: '11', timeRange: '18:30-19:30', startTime: '18:30', endTime: '19:30' },
];

export const TOTAL_PERIODS_PER_DAY = 11;
export const LUNCH_CANDIDATE_PERIODS = [4, 5] as const;
export const ACTIVITY_DAY: DayOfWeek = 'WED';
export const ACTIVITY_PERIODS = [8, 9] as const;
export const TEACHER_MIN_WEEKLY_PERIODS = 18;
export const TEACHER_MAX_WEEKLY_PERIODS = 50;
export const FLAG_CEREMONY_TIME = '08:00-08:30';
export const ACTIVITY_SUBJECT_CODE = '30000-2002';
export const ACTIVITY_SUBJECT_NAME = 'กิจกรรมองค์การวิชาชีพ';
