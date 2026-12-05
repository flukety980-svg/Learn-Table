import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  BookOpenCheck,
  Building2,
  CalendarCheck2,
  CheckCircle2,
  GraduationCap,
  Users,
} from 'lucide-react';
import type { NavTab } from '../components/Layout';
import {
  TEACHER_MAX_WEEKLY_PERIODS,
  TEACHER_MIN_WEEKLY_PERIODS,
} from '../constants/schedule';
import type { AppDataset } from '../types/models';
import {
  getTeacherLoadSummaries,
  type TeacherLoadStatus,
} from '../utils/scheduleHelpers';

export interface DashboardPageProps {
  dataset: AppDataset;
  onNavigate?: (tab: NavTab) => void;
}

export const DashboardPage: React.FC<DashboardPageProps> = ({
  dataset,
  onNavigate,
}) => {
  const [statusFilter, setStatusFilter] = useState<'all' | TeacherLoadStatus>('all');

  const activeSemesterId = dataset.institution.activeSemesterId;
  const activeSemester = dataset.semesters.find((s) => s.id === activeSemesterId);

  const activeOfferings = useMemo(
    () =>
      dataset.courseOfferings.filter((o) => o.semesterId === activeSemesterId),
    [dataset.courseOfferings, activeSemesterId]
  );

  const teacherLoads = useMemo(
    () => getTeacherLoadSummaries(dataset, activeSemesterId),
    [dataset, activeSemesterId]
  );

  const loadCounts = useMemo(() => {
    let ok = 0;
    let under = 0;
    let over = 0;
    for (const item of teacherLoads) {
      if (item.status === 'ok') ok += 1;
      else if (item.status === 'under') under += 1;
      else over += 1;
    }
    return { ok, under, over };
  }, [teacherLoads]);

  const filteredLoads = useMemo(() => {
    if (statusFilter === 'all') return teacherLoads;
    return teacherLoads.filter((item) => item.status === statusFilter);
  }, [teacherLoads, statusFilter]);

  const totalWeeklyPeriods = useMemo(
    () => activeOfferings.reduce((sum, o) => sum + o.weeklyPeriods, 0),
    [activeOfferings]
  );

  const activeTimetable = useMemo(
    () => dataset.timetables.find((t) => t.semesterId === activeSemesterId),
    [dataset.timetables, activeSemesterId]
  );

  const kpis = [
    {
      label: 'จำนวนครูผู้สอน',
      value: dataset.teachers.length,
      unit: 'คน',
      icon: Users,
      accent: 'bg-indigo-50 text-indigo-600 ring-indigo-100',
      tab: 'master' as NavTab,
    },
    {
      label: 'จำนวนรายวิชา',
      value: dataset.subjects.length,
      unit: 'วิชา',
      icon: BookOpen,
      accent: 'bg-sky-50 text-sky-600 ring-sky-100',
      tab: 'master' as NavTab,
    },
    {
      label: 'จำนวนกลุ่มเรียน',
      value: dataset.studentGroups.length,
      unit: 'กลุ่ม',
      icon: GraduationCap,
      accent: 'bg-violet-50 text-violet-600 ring-violet-100',
      tab: 'master' as NavTab,
    },
    {
      label: 'จำนวนห้องเรียน',
      value: dataset.classrooms.length,
      unit: 'ห้อง',
      icon: Building2,
      accent: 'bg-teal-50 text-teal-600 ring-teal-100',
      tab: 'master' as NavTab,
    },
    {
      label: 'รายวิชาที่เปิดสอนภาคเรียนนี้',
      value: activeOfferings.length,
      unit: 'รายการ',
      icon: BookOpenCheck,
      accent: 'bg-amber-50 text-amber-600 ring-amber-100',
      tab: 'offerings' as NavTab,
    },
  ];

  const getStatusBadge = (status: TeacherLoadStatus, periods: number) => {
    if (status === 'ok') {
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700 ring-1 ring-emerald-200">
          <CheckCircle2 className="h-3.5 w-3.5" />
          ผ่านเกณฑ์
        </span>
      );
    }
    if (status === 'under') {
      const isZero = periods === 0;
      return (
        <span
          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ${
            isZero
              ? 'bg-rose-50 text-rose-700 ring-rose-200'
              : 'bg-amber-50 text-amber-700 ring-amber-200'
          }`}
        >
          <AlertCircle className="h-3.5 w-3.5" />
          {isZero ? 'ยังไม่มีคาบสอน' : 'ต่ำกว่าเกณฑ์'}
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-2.5 py-0.5 text-xs font-semibold text-rose-700 ring-1 ring-rose-200">
        <AlertCircle className="h-3.5 w-3.5" />
        เกินเกณฑ์สูงสุด
      </span>
    );
  };

  const getBarColor = (status: TeacherLoadStatus, periods: number) => {
    if (status === 'ok') return 'bg-emerald-500';
    if (status === 'under') return periods === 0 ? 'bg-rose-400' : 'bg-amber-500';
    return 'bg-rose-600';
  };

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      {/* Header Banner */}
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs sm:flex-row sm:items-center">
        <div>
          <div className="inline-flex items-center gap-2 rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700">
            <CalendarCheck2 className="h-3.5 w-3.5" />
            ภาคเรียนปัจจุบัน: {activeSemester ? activeSemester.label : 'ยังไม่ระบุ'}
          </div>
          <h2 className="mt-2 text-xl font-bold text-slate-900">
            ภาพรวมข้อมูลและภาระงานสอนประจำสัปดาห์
          </h2>
          <p className="mt-0.5 text-sm text-slate-500">
            รวมคาบสอนที่มอบหมายในภาคเรียนนี้ {totalWeeklyPeriods} คาบ/สัปดาห์
            {activeTimetable
              ? ` • ตารางสอนล่าสุด: คะแนน ${activeTimetable.score} (${
                  activeTimetable.hardViolations.length === 0
                    ? 'ผ่าน Hard Constraints'
                    : `พบข้อขัดแย้ง ${activeTimetable.hardViolations.length} จุด`
                })`
              : ' • ยังไม่ได้จัดตารางสอนในภาคเรียนนี้'}
          </p>
        </div>

        {onNavigate && (
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => onNavigate('offerings')}
              className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              จัดการมอบหมายการสอน
            </button>
            <button
              type="button"
              onClick={() => onNavigate('timetable')}
              className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-medium text-white shadow-xs hover:bg-indigo-700"
            >
              ไปหน้าจัดตารางสอน
            </button>
          </div>
        )}
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {kpis.map((kpi) => {
          const Icon = kpi.icon;
          return (
            <div
              key={kpi.label}
              onClick={onNavigate ? () => onNavigate(kpi.tab) : undefined}
              className={`rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs transition-all ${
                onNavigate ? 'cursor-pointer hover:-translate-y-0.5 hover:border-indigo-200 hover:shadow-sm' : ''
              }`}
            >
              <div className="flex items-center justify-between">
                <div
                  className={`flex h-10 w-10 items-center justify-center rounded-xl ring-1 ${kpi.accent}`}
                >
                  <Icon className="h-5 w-5" />
                </div>
                <span className="text-xs font-medium text-slate-400">{kpi.unit}</span>
              </div>
              <div className="mt-3 text-2xl font-bold text-slate-900">
                {kpi.value}
              </div>
              <div className="mt-0.5 text-xs font-medium text-slate-500">
                {kpi.label}
              </div>
            </div>
          );
        })}
      </div>

      {/* Teacher Weekly Load Section */}
      <div className="rounded-2xl border border-slate-200 bg-white shadow-2xs">
        <div className="flex flex-col justify-between gap-4 border-b border-slate-200 p-5 sm:flex-row sm:items-center">
          <div>
            <h3 className="text-base font-bold text-slate-900">
              สรุปภาระสอนรายสัปดาห์ของครูผู้สอน (เกณฑ์ {TEACHER_MIN_WEEKLY_PERIODS}–{TEACHER_MAX_WEEKLY_PERIODS} คาบ/สัปดาห์)
            </h3>
            <p className="mt-0.5 text-xs text-slate-500">
              คำนวณจากรายวิชาที่เปิดสอนในภาคเรียน {activeSemester?.label ?? '-'} • สีเขียว = อยู่ในเกณฑ์, สีส้ม/แดง = ต่ำกว่าเกณฑ์ หรือ เกินเกณฑ์
            </p>
          </div>

          {/* Filter Pills */}
          <div className="flex flex-wrap gap-1.5">
            {[
              { key: 'all' as const, label: `ทั้งหมด (${teacherLoads.length})` },
              { key: 'ok' as const, label: `ผ่านเกณฑ์ (${loadCounts.ok})` },
              { key: 'under' as const, label: `ต่ำกว่า 18 (${loadCounts.under})` },
              { key: 'over' as const, label: `เกิน 50 (${loadCounts.over})` },
            ].map((pill) => (
              <button
                key={pill.key}
                type="button"
                onClick={() => setStatusFilter(pill.key)}
                className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors ${
                  statusFilter === pill.key
                    ? 'bg-slate-900 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {pill.label}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200 text-sm">
            <thead className="bg-slate-50 text-left text-xs font-semibold text-slate-600">
              <tr>
                <th className="px-5 py-3">รหัสครู</th>
                <th className="px-5 py-3">ชื่อ-สกุล / ตำแหน่งพิเศษ</th>
                <th className="px-5 py-3 text-center">รายวิชาที่สอน</th>
                <th className="px-5 py-3">ภาระสอน (คาบ/สัปดาห์)</th>
                <th className="px-5 py-3 text-center">เกณฑ์ (ต่ำสุด–สูงสุด)</th>
                <th className="px-5 py-3 text-right">สถานะ</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 bg-white">
              {filteredLoads.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="px-5 py-8 text-center text-sm text-slate-500"
                  >
                    ไม่พบข้อมูลครูตามเงื่อนไขที่เลือก
                  </td>
                </tr>
              ) : (
                filteredLoads.map(
                  ({
                    teacher,
                    weeklyPeriods,
                    offeringCount,
                    minHours,
                    maxHours,
                    status,
                  }) => {
                    const pct = Math.min(100, Math.round((weeklyPeriods / maxHours) * 100));
                    const minMarkerPct = Math.round((minHours / maxHours) * 100);
                    return (
                      <tr key={teacher.id} className="hover:bg-slate-50/70">
                        <td className="whitespace-nowrap px-5 py-3.5 font-mono text-xs font-semibold text-slate-600">
                          {teacher.code}
                        </td>
                        <td className="px-5 py-3.5">
                          <div className="font-semibold text-slate-900">
                            {teacher.fullName}
                            {teacher.nickname ? (
                              <span className="ml-1.5 text-xs font-normal text-slate-500">
                                ({teacher.nickname})
                              </span>
                            ) : null}
                          </div>
                          {teacher.specialPosition && (
                            <div className="text-xs text-slate-500">
                              {teacher.specialPosition}
                            </div>
                          )}
                        </td>
                        <td className="whitespace-nowrap px-5 py-3.5 text-center font-medium text-slate-700">
                          {offeringCount} รายการ
                        </td>
                        <td className="min-w-56 px-5 py-3.5">
                          <div className="flex items-center justify-between text-xs font-semibold">
                            <span
                              className={
                                status === 'ok'
                                  ? 'text-emerald-700'
                                  : status === 'under'
                                    ? weeklyPeriods === 0
                                      ? 'text-rose-600'
                                      : 'text-amber-700'
                                    : 'text-rose-700'
                              }
                            >
                              {weeklyPeriods} คาบ
                            </span>
                            <span className="text-slate-400">
                              เป้าหมาย {minHours}–{maxHours}
                            </span>
                          </div>
                          <div className="relative mt-1.5 h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                            <div
                              className={`h-full rounded-full transition-all ${getBarColor(
                                status,
                                weeklyPeriods
                              )}`}
                              style={{ width: `${pct}%` }}
                            />
                            {/* Min threshold marker */}
                            <div
                              title={`เกณฑ์ขั้นต่ำ ${minHours} คาบ`}
                              className="absolute top-0 bottom-0 w-0.5 bg-slate-500/70"
                              style={{ left: `${minMarkerPct}%` }}
                            />
                          </div>
                        </td>
                        <td className="whitespace-nowrap px-5 py-3.5 text-center text-xs text-slate-500">
                          {minHours}–{maxHours} คาบ
                        </td>
                        <td className="whitespace-nowrap px-5 py-3.5 text-right">
                          {getStatusBadge(status, weeklyPeriods)}
                        </td>
                      </tr>
                    );
                  }
                )
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
