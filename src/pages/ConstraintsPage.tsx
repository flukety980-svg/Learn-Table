import React, { useMemo, useState } from 'react';
import {
  Ban,
  CalendarX2,
  CheckCircle2,
  Clock,
  Home,
  Lock,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import {
  DAYS_OF_WEEK,
  PERIODS,
  TEACHER_MAX_WEEKLY_PERIODS,
  TEACHER_MIN_WEEKLY_PERIODS,
} from '../constants/schedule';
import type { CollectionKey } from '../services/dataStore';
import type {
  AppDataset,
  DayOfWeek,
  HomeroomConfig,
  Teacher,
  TimeSlotRef,
} from '../types/models';
import { isActivityReservedSlot } from '../utils/scheduleHelpers';
import { selectClassName } from './master/CrudPanel';

export interface ConstraintsPageProps {
  dataset: AppDataset;
  onUpsertItem: <K extends CollectionKey>(
    key: K,
    item: AppDataset[K][number]
  ) => void | Promise<void>;
}

const HARD_CONSTRAINTS = [
  {
    no: 1,
    title: 'วันและเวลาเรียนมาตรฐาน',
    desc: 'จัดตารางเฉพาะวันจันทร์ – วันศุกร์ วันละ 11 คาบ (คาบที่ 1–11 เวลา 08:30–19:30 น.)',
  },
  {
    no: 2,
    title: 'ห้ามครูผู้สอนซ้อนทับ',
    desc: 'ในวันและคาบเดียวกัน ครู 1 คน สามารถเข้าสอนได้เพียง 1 รายการเท่านั้น',
  },
  {
    no: 3,
    title: 'ห้ามกลุ่มเรียนและห้องเรียนซ้อนทับ',
    desc: 'ในวันและคาบเดียวกัน กลุ่มเรียน 1 กลุ่ม และห้องเรียน 1 ห้อง ใช้งานได้เพียง 1 รายการ (ยกเว้นรายวิชาเรียนรวม)',
  },
  {
    no: 4,
    title: 'เวลาพักกลางวันของผู้เรียน',
    desc: 'ทุกกลุ่มเรียนในทุกวัน (จันทร์–ศุกร์) ต้องมีคาบว่างสำหรับพักกลางวันอย่างน้อย 1 คาบ คือ คาบ 4 (11:30–12:30) หรือ คาบ 5 (12:30–13:30)',
  },
  {
    no: 5,
    title: 'เกณฑ์ภาระสอนของครูผู้สอน',
    desc: `ครูแต่ละคนต้องมีจำนวนคาบสอนรวมอยู่ในช่วง ${TEACHER_MIN_WEEKLY_PERIODS}–${TEACHER_MAX_WEEKLY_PERIODS} คาบ/สัปดาห์`,
  },
  {
    no: 6,
    title: 'คาบกิจกรรมองค์การวิชาชีพวันพุธ',
    desc: 'สงวนวันพุธ คาบที่ 8–9 (15:30–17:30 น.) ไว้สำหรับกิจกรรมองค์การวิชาชีพ (30000-2002) ห้ามนำรายวิชาอื่นมาลงทับ',
  },
];

function slotKey(day: DayOfWeek, period: number): string {
  return `${day}:${period}`;
}

export const ConstraintsPage: React.FC<ConstraintsPageProps> = ({
  dataset,
  onUpsertItem,
}) => {
  const [selectedTeacherId, setSelectedTeacherId] = useState<string>(
    () => dataset.teachers[0]?.id ?? ''
  );

  const selectedTeacher = useMemo(
    () =>
      dataset.teachers.find((t) => t.id === selectedTeacherId) ??
      dataset.teachers[0],
    [dataset.teachers, selectedTeacherId]
  );

  const advisorGroupByTeacher = useMemo(() => {
    const map = new Map<string, string>();
    for (const g of dataset.studentGroups) {
      if (g.advisorTeacherId && !map.has(g.advisorTeacherId)) {
        map.set(g.advisorTeacherId, g.id);
      }
    }
    return map;
  }, [dataset.studentGroups]);

  const unavailableSet = useMemo(() => {
    const set = new Set<string>();
    if (!selectedTeacher) return set;
    for (const s of selectedTeacher.unavailableSlots) {
      set.add(slotKey(s.day, s.period));
    }
    return set;
  }, [selectedTeacher]);

  const saveUnavailableSlots = (teacher: Teacher, slots: TimeSlotRef[]) => {
    void onUpsertItem('teachers', {
      ...teacher,
      unavailableSlots: slots,
    });
  };

  const handleToggleSlot = (day: DayOfWeek, period: number) => {
    if (!selectedTeacher || isActivityReservedSlot(day, period)) return;
    const key = slotKey(day, period);
    const exists = unavailableSet.has(key);
    const nextSlots = exists
      ? selectedTeacher.unavailableSlots.filter(
          (s) => !(s.day === day && s.period === period)
        )
      : [...selectedTeacher.unavailableSlots, { day, period }];
    saveUnavailableSlots(selectedTeacher, nextSlots);
  };

  const handleToggleDay = (day: DayOfWeek) => {
    if (!selectedTeacher) return;
    const validPeriods = PERIODS.map((p) => p.period).filter(
      (p) => !isActivityReservedSlot(day, p)
    );
    const allSelected = validPeriods.every((p) =>
      unavailableSet.has(slotKey(day, p))
    );

    const remaining = selectedTeacher.unavailableSlots.filter(
      (s) => s.day !== day
    );
    const nextSlots = allSelected
      ? remaining
      : [...remaining, ...validPeriods.map((period) => ({ day, period }))];

    saveUnavailableSlots(selectedTeacher, nextSlots);
  };

  const handleTogglePeriodAcrossDays = (period: number) => {
    if (!selectedTeacher) return;
    const validDays = DAYS_OF_WEEK.map((d) => d.key).filter(
      (d) => !isActivityReservedSlot(d, period)
    );
    const allSelected = validDays.every((d) =>
      unavailableSet.has(slotKey(d, period))
    );

    const remaining = selectedTeacher.unavailableSlots.filter(
      (s) => s.period !== period
    );
    const nextSlots = allSelected
      ? remaining
      : [...remaining, ...validDays.map((day) => ({ day, period }))];

    saveUnavailableSlots(selectedTeacher, nextSlots);
  };

  const handleClearUnavailable = () => {
    if (!selectedTeacher) return;
    saveUnavailableSlots(selectedTeacher, []);
  };

  const getDefaultHomeroom = (teacher: Teacher): HomeroomConfig => {
    if (teacher.homeroomConfig) return teacher.homeroomConfig;
    const advisedGroupId =
      advisorGroupByTeacher.get(teacher.id) ??
      dataset.studentGroups[0]?.id ??
      '';
    return {
      enabled: false,
      groupId: advisedGroupId,
      day: 'MON',
      period: 1,
    };
  };

  const handleUpdateHomeroom = (
    teacher: Teacher,
    patch: Partial<HomeroomConfig>
  ) => {
    const current = getDefaultHomeroom(teacher);
    const next: HomeroomConfig = { ...current, ...patch };
    // Avoid picking Wednesday periods 8-9 for Homeroom
    if (isActivityReservedSlot(next.day, next.period)) {
      next.period = 1;
    }
    void onUpsertItem('teachers', {
      ...teacher,
      homeroomConfig: next,
    });
  };

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      {/* Section 1: 6 Hard Constraints */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
        <div className="mb-4 flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-900">
              เงื่อนไขหลักที่ห้ามละเลย (Hard Constraints — บังคับใช้อัตโนมัติ 6 ข้อ)
            </h2>
            <p className="text-xs text-slate-500">
              ระบบจัดตารางสอนจะตรวจสอบและบังคับใช้เงื่อนไขทั้ง 6 ข้อนี้อย่างเคร่งครัด
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
          {HARD_CONSTRAINTS.map((rule) => (
            <div
              key={rule.no}
              className="flex gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-3.5"
            >
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-indigo-600 text-xs font-bold text-white">
                {rule.no}
              </span>
              <div>
                <div className="text-xs font-bold text-slate-900">
                  {rule.title}
                </div>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">
                  {rule.desc}
                </p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Section 2: Soft Constraint #1 — Teacher Unavailable Slots */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
        <div className="mb-4 flex flex-col justify-between gap-3 border-b border-slate-100 pb-4 sm:flex-row sm:items-center">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
              <CalendarX2 className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900">
                เงื่อนไขรอง #1: ช่วงเวลาที่ไม่สะดวกสอนของครู (Teacher Unavailability)
              </h3>
              <p className="text-xs text-slate-500">
                คลิกที่ช่องตารางเพื่อกำหนดคาบที่ครูไม่สะดวกสอน (ระบบจะพยายามหลีกเลี่ยงเป็นอันดับแรก)
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={selectedTeacher?.id ?? ''}
              onChange={(e) => setSelectedTeacherId(e.target.value)}
              className={`${selectClassName} sm:w-72`}
              aria-label="เลือกครูผู้สอน"
            >
              {dataset.teachers.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.code} - {t.fullName} ({t.unavailableSlots.length} คาบไม่สะดวก)
                </option>
              ))}
            </select>

            {selectedTeacher && selectedTeacher.unavailableSlots.length > 0 && (
              <button
                type="button"
                onClick={handleClearUnavailable}
                className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>ล้างทั้งหมด</span>
              </button>
            )}
          </div>
        </div>

        {!selectedTeacher ? (
          <div className="py-8 text-center text-sm text-slate-500">
            ยังไม่มีข้อมูลครูผู้สอน กรุณาเพิ่มข้อมูลครูในหน้าข้อมูลพื้นฐาน
          </div>
        ) : (
          <div className="space-y-3">
            {/* Legend */}
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="font-semibold text-slate-700">
                กำลังตั้งค่า:{' '}
                <span className="text-indigo-700">
                  {selectedTeacher.fullName}
                </span>{' '}
                (เลือกไว้ {selectedTeacher.unavailableSlots.length} คาบ)
              </div>
              <div className="flex flex-wrap items-center gap-4 text-slate-600">
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-3.5 w-3.5 rounded border border-slate-200 bg-white" />
                  สะดวกสอน
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-3.5 w-3.5 rounded border border-rose-300 bg-rose-100" />
                  ไม่สะดวกสอน
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-3.5 w-3.5 rounded border border-slate-300 bg-slate-200" />
                  สงวนคาบกิจกรรม (พุธ 8–9)
                </span>
              </div>
            </div>

            {/* 5x11 Grid */}
            <div className="overflow-x-auto rounded-xl border border-slate-200">
              <table className="min-w-full border-collapse text-center text-xs">
                <thead>
                  <tr className="bg-slate-50 text-slate-700">
                    <th className="w-28 border-b border-r border-slate-200 px-3 py-2.5 text-left font-bold">
                      วัน / คาบ
                    </th>
                    {PERIODS.map((p) => (
                      <th
                        key={p.period}
                        className="min-w-18 border-b border-r border-slate-200 px-1.5 py-2 last:border-r-0"
                      >
                        <button
                          type="button"
                          onClick={() => handleTogglePeriodAcrossDays(p.period)}
                          title={`คลิกเพื่อสลับทั้งคาบที่ ${p.period} ทุกวัน`}
                          className="w-full rounded-lg px-1 py-0.5 hover:bg-indigo-50 hover:text-indigo-700"
                        >
                          <div className="font-bold">คาบ {p.label}</div>
                          <div className="text-[10px] font-normal text-slate-500">
                            {p.timeRange}
                          </div>
                        </button>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {DAYS_OF_WEEK.map((day) => (
                    <tr key={day.key} className="border-b border-slate-200 last:border-b-0">
                      <td className="border-r border-slate-200 bg-slate-50/70 px-3 py-2 text-left">
                        <button
                          type="button"
                          onClick={() => handleToggleDay(day.key)}
                          title={`คลิกเพื่อสลับทั้ง${day.label}`}
                          className="w-full rounded-lg px-1.5 py-1 text-left font-bold text-slate-800 hover:bg-indigo-50 hover:text-indigo-700"
                        >
                          {day.label}
                        </button>
                      </td>
                      {PERIODS.map((p) => {
                        const reserved = isActivityReservedSlot(
                          day.key,
                          p.period
                        );
                        const isUnavailable = unavailableSet.has(
                          slotKey(day.key, p.period)
                        );
                        const isLunchCandidate = p.period === 4 || p.period === 5;

                        if (reserved) {
                          return (
                            <td
                              key={p.period}
                              className="border-r border-slate-200 bg-slate-200/80 p-1.5 text-slate-500 last:border-r-0"
                              title="สงวนไว้สำหรับคาบกิจกรรมองค์การวิชาชีพ"
                            >
                              <div className="flex flex-col items-center justify-center gap-0.5 py-1">
                                <Lock className="h-3.5 w-3.5" />
                                <span className="text-[10px] font-semibold">
                                  กิจกรรม
                                </span>
                              </div>
                            </td>
                          );
                        }

                        return (
                          <td
                            key={p.period}
                            className="border-r border-slate-200 p-1 last:border-r-0"
                          >
                            <button
                              type="button"
                              onClick={() => handleToggleSlot(day.key, p.period)}
                              className={`flex h-12 w-full flex-col items-center justify-center rounded-lg border text-[11px] font-semibold transition-all ${
                                isUnavailable
                                  ? 'border-rose-300 bg-rose-100 text-rose-700 shadow-2xs hover:bg-rose-200/70'
                                  : isLunchCandidate
                                    ? 'border-slate-200 bg-sky-50/40 text-slate-500 hover:border-indigo-300 hover:bg-indigo-50/50'
                                    : 'border-slate-200 bg-white text-slate-500 hover:border-indigo-300 hover:bg-indigo-50/50'
                              }`}
                            >
                              {isUnavailable ? (
                                <>
                                  <Ban className="h-3.5 w-3.5" />
                                  <span className="mt-0.5 text-[10px]">
                                    ไม่สะดวก
                                  </span>
                                </>
                              ) : (
                                <>
                                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500/70" />
                                  <span className="mt-0.5 text-[10px]">
                                    {isLunchCandidate ? 'พัก/สอน' : 'ว่าง'}
                                  </span>
                                </>
                              )}
                            </button>
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </section>

      {/* Section 3: Soft Constraint #2 — Home Room Configuration */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
        <div className="mb-4 flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-50 text-teal-600">
            <Home className="h-5 w-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-slate-900">
              เงื่อนไขรอง #2: กำหนดคาบ Home Room (1 คาบ/สัปดาห์)
            </h3>
            <p className="text-xs text-slate-500">
              เปิดใช้งานและเลือกกลุ่มเรียน วัน และคาบที่ต้องการจัด Home Room สำหรับครูแต่ละท่าน
            </p>
          </div>
        </div>

        <div className="overflow-x-auto rounded-xl border border-slate-200">
          <table className="min-w-full divide-y divide-slate-200 text-sm">
            <thead className="bg-slate-50 text-xs font-semibold text-slate-600">
              <tr>
                <th className="px-4 py-3 text-left">ครูผู้สอน</th>
                <th className="px-4 py-3 text-center">เปิดใช้งาน</th>
                <th className="px-4 py-3 text-left">กลุ่มเรียนที่ดูแล</th>
                <th className="px-4 py-3 text-left">วัน</th>
                <th className="px-4 py-3 text-left">คาบเรียน (1 คาบ/สัปดาห์)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 bg-white">
              {dataset.teachers.map((teacher) => {
                const cfg = getDefaultHomeroom(teacher);
                const advisedId = advisorGroupByTeacher.get(teacher.id);

                return (
                  <tr key={teacher.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3">
                      <div className="font-semibold text-slate-900">
                        {teacher.fullName}
                      </div>
                      <div className="text-xs text-slate-500">
                        รหัส {teacher.code}
                        {advisedId
                          ? ` • ที่ปรึกษา ${
                              dataset.studentGroups.find(
                                (g) => g.id === advisedId
                              )?.shortName ?? ''
                            }`
                          : ''}
                      </div>
                    </td>

                    <td className="px-4 py-3 text-center">
                      <label className="inline-flex cursor-pointer items-center gap-2">
                        <input
                          type="checkbox"
                          checked={cfg.enabled}
                          onChange={(e) =>
                            handleUpdateHomeroom(teacher, {
                              enabled: e.target.checked,
                            })
                          }
                          className="h-4 w-4 rounded border-slate-300 text-teal-600 focus:ring-teal-500"
                        />
                        <span
                          className={`text-xs font-semibold ${
                            cfg.enabled ? 'text-teal-700' : 'text-slate-400'
                          }`}
                        >
                          {cfg.enabled ? 'เปิดใช้' : 'ปิด'}
                        </span>
                      </label>
                    </td>

                    <td className="min-w-48 px-4 py-3">
                      <select
                        value={cfg.groupId}
                        disabled={!cfg.enabled}
                        onChange={(e) =>
                          handleUpdateHomeroom(teacher, {
                            groupId: e.target.value,
                          })
                        }
                        className={`${selectClassName} disabled:bg-slate-100 disabled:text-slate-400`}
                      >
                        <option value="">-- เลือกกลุ่มเรียน --</option>
                        {dataset.studentGroups.map((g) => (
                          <option key={g.id} value={g.id}>
                            {g.shortName} - {g.name}
                          </option>
                        ))}
                      </select>
                    </td>

                    <td className="min-w-36 px-4 py-3">
                      <select
                        value={cfg.day}
                        disabled={!cfg.enabled}
                        onChange={(e) =>
                          handleUpdateHomeroom(teacher, {
                            day: e.target.value as DayOfWeek,
                          })
                        }
                        className={`${selectClassName} disabled:bg-slate-100 disabled:text-slate-400`}
                      >
                        {DAYS_OF_WEEK.map((d) => (
                          <option key={d.key} value={d.key}>
                            {d.label}
                          </option>
                        ))}
                      </select>
                    </td>

                    <td className="min-w-44 px-4 py-3">
                      <div className="flex items-center gap-1.5">
                        <Clock className="h-4 w-4 shrink-0 text-slate-400" />
                        <select
                          value={cfg.period}
                          disabled={!cfg.enabled}
                          onChange={(e) =>
                            handleUpdateHomeroom(teacher, {
                              period: Number(e.target.value),
                            })
                          }
                          className={`${selectClassName} disabled:bg-slate-100 disabled:text-slate-400`}
                        >
                          {PERIODS.map((p) => {
                            const disabledSlot = isActivityReservedSlot(
                              cfg.day,
                              p.period
                            );
                            return (
                              <option
                                key={p.period}
                                value={p.period}
                                disabled={disabledSlot}
                              >
                                คาบ {p.label} ({p.timeRange})
                                {disabledSlot ? ' [กิจกรรม]' : ''}
                              </option>
                            );
                          })}
                        </select>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
