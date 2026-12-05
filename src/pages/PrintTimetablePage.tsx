import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Download,
  FileText,
  GraduationCap,
  Printer,
  User,
  Users,
} from 'lucide-react';
import {
  ACTIVITY_SUBJECT_CODE,
  ACTIVITY_SUBJECT_NAME,
  DAYS_OF_WEEK,
  FLAG_CEREMONY_TIME,
  PERIODS,
} from '../constants/schedule';
import { loadLocalDataset } from '../services/dataStore';
import type {
  AppDataset,
  StudentGroup,
  Subject,
  Teacher,
  Timetable,
  TimetableSlot,
} from '../types/models';

export type PrintViewMode = 'teacher' | 'group' | 'all_teachers';

export interface PrintTimetablePageProps {
  dataset?: AppDataset;
  semesterId?: string;
}

interface SummaryRow {
  code: string;
  name: string;
  theoryHours: number;
  practiceHours: number;
  credits: number;
  weeklyHours: number;
}

function buildSummaryRows(
  slots: TimetableSlot[],
  subjects: Subject[],
  dataset: AppDataset,
  isTeacherView: boolean
): SummaryRow[] {
  const subjectByCode = new Map(subjects.map((s) => [s.code, s]));
  const offeringById = new Map(dataset.courseOfferings.map((o) => [o.id, o]));
  const subjectById = new Map(subjects.map((s) => [s.id, s]));

  const map = new Map<string, SummaryRow>();

  for (const slot of slots) {
    if (slot.type === 'activity') {
      const existing = map.get(ACTIVITY_SUBJECT_CODE);
      if (!existing) {
        map.set(ACTIVITY_SUBJECT_CODE, {
          code: ACTIVITY_SUBJECT_CODE,
          name: `${ACTIVITY_SUBJECT_NAME} 1`,
          theoryHours: 0,
          practiceHours: 2,
          credits: 0,
          weeklyHours: 2,
        });
      }
      continue;
    }

    if (slot.type === 'homeroom') {
      const existing = map.get('HOMEROOM');
      if (existing) {
        existing.weeklyHours += slot.duration;
      } else {
        map.set('HOMEROOM', {
          code: 'HOMEROOM',
          name: 'กิจกรรมโฮมรูม (พบครูที่ปรึกษา)',
          theoryHours: 0,
          practiceHours: 0,
          credits: 0,
          weeklyHours: slot.duration,
        });
      }
      continue;
    }

    const offering = slot.offeringId ? offeringById.get(slot.offeringId) : undefined;
    const subject =
      (offering ? subjectById.get(offering.subjectId) : undefined) ??
      subjectByCode.get(slot.subjectCode);

    // Key by offeringId in teacher view if teacher teaches same subject to 2 separate rooms,
    // or by subjectCode so summary matches standard form
    const key = isTeacherView
      ? `${slot.subjectCode}|${slot.offeringId ?? slot.id}`
      : slot.subjectCode;

    const existing = map.get(key);
    if (existing) {
      existing.weeklyHours += slot.duration;
    } else {
      map.set(key, {
        code: slot.subjectCode,
        name: subject?.name ?? slot.subjectName,
        theoryHours: subject?.theoryHours ?? 0,
        practiceHours: subject?.practiceHours ?? 0,
        credits: subject?.credits ?? 0,
        weeklyHours: slot.duration,
      });
    }
  }

  return Array.from(map.values());
}

interface SheetProps {
  mode: 'teacher' | 'group';
  teacher?: Teacher;
  group?: StudentGroup;
  dataset: AppDataset;
  timetable: Timetable;
  semesterLabel: string;
}

const PrintableSheet: React.FC<SheetProps> = ({
  mode,
  teacher,
  group,
  dataset,
  timetable,
  semesterLabel,
}) => {
  const deptMap = useMemo(
    () => new Map(dataset.departments.map((d) => [d.id, d])),
    [dataset.departments]
  );
  const roomMap = useMemo(
    () => new Map(dataset.classrooms.map((c) => [c.id, c])),
    [dataset.classrooms]
  );
  const groupMap = useMemo(
    () => new Map(dataset.studentGroups.map((g) => [g.id, g])),
    [dataset.studentGroups]
  );
  const teacherMap = useMemo(
    () => new Map(dataset.teachers.map((t) => [t.id, t])),
    [dataset.teachers]
  );

  const entitySlots = useMemo(() => {
    if (mode === 'teacher' && teacher) {
      return timetable.slots.filter(
        (s) => s.teacherId === teacher.id || s.type === 'activity'
      );
    }
    if (mode === 'group' && group) {
      return timetable.slots.filter((s) => s.groupIds.includes(group.id));
    }
    return [];
  }, [mode, teacher, group, timetable.slots]);

  const summaryRows = useMemo(
    () => buildSummaryRows(entitySlots, dataset.subjects, dataset, mode === 'teacher'),
    [entitySlots, dataset, mode]
  );

  const totals = useMemo(
    () =>
      summaryRows.reduce(
        (acc, r) => ({
          theory: acc.theory + r.theoryHours,
          practice: acc.practice + r.practiceHours,
          credits: acc.credits + r.credits,
          hours: acc.hours + r.weeklyHours,
        }),
        { theory: 0, practice: 0, credits: 0, hours: 0 }
      ),
    [summaryRows]
  );

  const departmentName =
    mode === 'teacher'
      ? deptMap.get(teacher?.departmentId ?? '')?.name ?? '-'
      : deptMap.get(group?.departmentId ?? '')?.name ?? '-';

  const advisorName =
    mode === 'group' && group?.advisorTeacherId
      ? teacherMap.get(group.advisorTeacherId)?.fullName ?? '-'
      : '-';

  const { institution } = dataset;

  return (
    <div className="print-container bg-white border border-slate-300 rounded-xl p-5 shadow-sm text-slate-900 space-y-3">
      {/* Top Header: Left Info + Right Subject Summary Table */}
      <div className="grid grid-cols-12 gap-4 items-start">
        {/* Top Header Left */}
        <div className="col-span-12 lg:col-span-5 print:col-span-5 flex gap-3 items-start">
          {institution.logoUrl ? (
            <img
              src={institution.logoUrl}
              alt={institution.name}
              className="w-16 h-16 object-contain shrink-0 border border-slate-200 rounded p-0.5"
            />
          ) : (
            <div className="w-14 h-14 rounded-lg bg-slate-100 border border-slate-300 flex items-center justify-center shrink-0">
              <GraduationCap className="w-8 h-8 text-slate-600" />
            </div>
          )}

          <div className="text-xs space-y-0.5 leading-snug">
            <div className="text-sm font-bold text-slate-950">{institution.name}</div>
            <div className="font-semibold text-slate-800">
              ตารางสอน ภาคเรียน {semesterLabel}
            </div>
            {mode === 'teacher' && teacher ? (
              <>
                <div>
                  <span className="font-semibold">ผู้สอน:</span> {teacher.fullName}
                  {teacher.nickname ? ` (${teacher.nickname})` : ''}
                </div>
                <div>
                  <span className="font-semibold">วุฒิการศึกษา:</span>{' '}
                  {teacher.education || '-'}
                </div>
                <div>
                  <span className="font-semibold">แผนกวิชา:</span> {departmentName}
                </div>
                <div>
                  <span className="font-semibold">หน้าที่พิเศษ:</span>{' '}
                  {teacher.specialPosition || '-'}
                </div>
              </>
            ) : (
              group && (
                <>
                  <div>
                    <span className="font-semibold">กลุ่มเรียน:</span> {group.shortName} (
                    {group.name})
                  </div>
                  <div>
                    <span className="font-semibold">ระดับชั้น:</span> {group.level} • จำนวน{' '}
                    {group.studentCount} คน
                  </div>
                  <div>
                    <span className="font-semibold">แผนกวิชา:</span> {departmentName}
                  </div>
                  <div>
                    <span className="font-semibold">ครูที่ปรึกษา:</span> {advisorName}
                  </div>
                </>
              )
            )}
          </div>
        </div>

        {/* Top Header Right: Subject Summary Table */}
        <div className="col-span-12 lg:col-span-7 print:col-span-7">
          <table className="w-full border-collapse text-[10px] leading-tight">
            <thead>
              <tr className="bg-slate-100">
                <th className="border border-slate-400 px-1.5 py-1 text-left w-24">
                  รหัสวิชา
                </th>
                <th className="border border-slate-400 px-1.5 py-1 text-left">
                  ชื่อรายวิชา
                </th>
                <th className="border border-slate-400 px-1 py-1 text-center w-7">ท.</th>
                <th className="border border-slate-400 px-1 py-1 text-center w-7">ป.</th>
                <th className="border border-slate-400 px-1 py-1 text-center w-7">น.</th>
                <th className="border border-slate-400 px-1 py-1 text-center w-7">ช.</th>
              </tr>
            </thead>
            <tbody>
              {summaryRows.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="border border-slate-400 px-2 py-2 text-center text-slate-500"
                  >
                    ไม่มีรายวิชาที่จัดลงตาราง
                  </td>
                </tr>
              ) : (
                summaryRows.map((row, idx) => (
                  <tr key={`${row.code}-${idx}`}>
                    <td className="border border-slate-400 px-1.5 py-0.5 font-medium whitespace-nowrap">
                      {row.code}
                    </td>
                    <td className="border border-slate-400 px-1.5 py-0.5">{row.name}</td>
                    <td className="border border-slate-400 px-1 py-0.5 text-center">
                      {row.theoryHours}
                    </td>
                    <td className="border border-slate-400 px-1 py-0.5 text-center">
                      {row.practiceHours}
                    </td>
                    <td className="border border-slate-400 px-1 py-0.5 text-center">
                      {row.credits}
                    </td>
                    <td className="border border-slate-400 px-1 py-0.5 text-center font-semibold">
                      {row.weeklyHours}
                    </td>
                  </tr>
                ))
              )}
              <tr className="bg-slate-100 font-bold">
                <td colSpan={2} className="border border-slate-400 px-1.5 py-1 text-right">
                  รวม
                </td>
                <td className="border border-slate-400 px-1 py-1 text-center">
                  {totals.theory}
                </td>
                <td className="border border-slate-400 px-1 py-1 text-center">
                  {totals.practice}
                </td>
                <td className="border border-slate-400 px-1 py-1 text-center">
                  {totals.credits}
                </td>
                <td className="border border-slate-400 px-1 py-1 text-center">
                  {totals.hours}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      {/* Main Timetable Grid (08:00-08:30 Flag Ceremony + Periods 1..11) */}
      <div className="overflow-x-auto">
        <table className="w-full border-collapse table-fixed text-[10px]">
          <thead>
            <tr className="bg-slate-100">
              <th className="border border-slate-400 px-1 py-1.5 w-20 text-center font-bold">
                วัน / เวลา
              </th>
              <th className="border border-slate-400 px-0.5 py-1 w-11 text-center font-bold">
                <div className="text-[9px] leading-tight">กิจกรรม</div>
                <div className="text-[8px] font-normal">{FLAG_CEREMONY_TIME}</div>
              </th>
              {PERIODS.map((p) => (
                <th
                  key={p.period}
                  className="border border-slate-400 px-0.5 py-1 text-center"
                >
                  <div className="font-bold">{p.label}</div>
                  <div className="text-[8px] font-normal text-slate-700">
                    {p.timeRange}
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {DAYS_OF_WEEK.map((dayObj, dayIdx) => {
              const daySlots = entitySlots
                .filter((s) => s.day === dayObj.key)
                .sort((a, b) => a.startPeriod - b.startPeriod);

              const cells: React.ReactNode[] = [];
              let p = 1;
              while (p <= 11) {
                const slot = daySlots.find((s) => s.startPeriod === p);
                if (slot) {
                  const span = Math.min(slot.duration, 12 - p);
                  const roomCode = roomMap.get(slot.classroomId)?.code ?? '';
                  const slotGroups = slot.groupIds
                    .map((gid) => groupMap.get(gid))
                    .filter((g): g is StudentGroup => Boolean(g));
                  const groupShortNames =
                    slot.type === 'activity' && mode === 'teacher'
                      ? ''
                      : slotGroups.map((g) => g.shortName).join(', ');
                  const totalStudents =
                    slot.type === 'activity' && mode === 'teacher'
                      ? 0
                      : slotGroups.reduce((sum, g) => sum + g.studentCount, 0);
                  const slotTeacher = teacherMap.get(slot.teacherId);

                  const cellLine =
                    slot.type === 'activity'
                      ? mode === 'group' && group
                        ? `${slot.subjectCode} ${roomCode || 'กิจกรรม'} ${group.shortName} (${group.studentCount})`
                        : `${slot.subjectCode} ${roomCode || 'กิจกรรม'}`
                      : `${slot.subjectCode} ${roomCode} ${groupShortNames}${
                          totalStudents > 0 ? ` (${totalStudents})` : ''
                        }`.trim();

                  cells.push(
                    <td
                      key={`${dayObj.key}-p${p}`}
                      colSpan={span}
                      className={`border border-slate-400 px-1 py-1 text-center align-middle h-12 ${
                        slot.type === 'activity'
                          ? 'bg-emerald-50/70 font-medium'
                          : slot.type === 'homeroom'
                          ? 'bg-violet-50/70 font-medium'
                          : 'bg-sky-50/40'
                      }`}
                    >
                      <div className="font-semibold leading-tight break-words">
                        {cellLine}
                      </div>
                      {mode === 'group' && slot.type !== 'activity' && slotTeacher && (
                        <div className="text-[9px] text-slate-600 mt-0.5 truncate">
                          {slotTeacher.fullName}
                        </div>
                      )}
                    </td>
                  );
                  p += span;
                } else {
                  cells.push(
                    <td
                      key={`${dayObj.key}-p${p}`}
                      className="border border-slate-400 px-1 py-1 h-12"
                    />
                  );
                  p += 1;
                }
              }

              return (
                <tr key={dayObj.key}>
                  <td className="border border-slate-400 px-1.5 py-2 font-bold text-center bg-slate-50">
                    {dayObj.label}
                  </td>
                  {dayIdx === 0 && (
                    <td
                      rowSpan={5}
                      className="border border-slate-400 px-0.5 py-2 text-center align-middle bg-slate-50/70 font-semibold"
                    >
                      <div className="[writing-mode:vertical-rl] rotate-180 mx-auto text-[10px] tracking-wide whitespace-nowrap">
                        กิจกรรมหน้าเสาธง
                      </div>
                    </td>
                  )}
                  {cells}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Bottom Footer: 4 Signatories */}
      <div className="grid grid-cols-4 gap-4 pt-5 text-center text-[11px] leading-relaxed">
        {[
          institution.signatories.departmentHead,
          institution.signatories.curriculumHead,
          institution.signatories.deputyAcademic,
          institution.signatories.director,
        ].map((sig, idx) => (
          <div key={idx} className="space-y-1">
            <div className="pt-4">ลงชื่อ................................................</div>
            <div className="font-semibold">({sig.name})</div>
            <div className="text-slate-700">{sig.role}</div>
          </div>
        ))}
      </div>
    </div>
  );
};

export const PrintTimetablePage: React.FC<PrintTimetablePageProps> = ({
  dataset: propDataset,
  semesterId: propSemesterId,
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
  const semesterLabel = activeSemester?.label ?? activeSemesterId;

  const timetable = useMemo(
    () => dataset.timetables.find((t) => t.semesterId === activeSemesterId) ?? null,
    [dataset.timetables, activeSemesterId]
  );

  const [printMode, setPrintMode] = useState<PrintViewMode>('teacher');
  const [selectedTeacherId, setSelectedTeacherId] = useState<string>(
    () => dataset.teachers[0]?.id ?? ''
  );
  const [selectedGroupId, setSelectedGroupId] = useState<string>(
    () => dataset.studentGroups[0]?.id ?? ''
  );

  useEffect(() => {
    if (!dataset.teachers.some((t) => t.id === selectedTeacherId)) {
      setSelectedTeacherId(dataset.teachers[0]?.id ?? '');
    }
  }, [dataset.teachers, selectedTeacherId]);

  useEffect(() => {
    if (!dataset.studentGroups.some((g) => g.id === selectedGroupId)) {
      setSelectedGroupId(dataset.studentGroups[0]?.id ?? '');
    }
  }, [dataset.studentGroups, selectedGroupId]);

  const handlePrint = () => {
    window.print();
  };

  const handleExportCsv = () => {
    if (!timetable) return;
    const teacherMap = new Map(dataset.teachers.map((t) => [t.id, t]));
    const groupMap = new Map(dataset.studentGroups.map((g) => [g.id, g]));
    const roomMap = new Map(dataset.classrooms.map((c) => [c.id, c]));
    const dayLabelMap = new Map(DAYS_OF_WEEK.map((d) => [d.key, d.label]));

    let targetSlots = timetable.slots;
    let fileSuffix = 'all-teachers';
    if (printMode === 'teacher') {
      targetSlots = timetable.slots.filter(
        (s) => s.teacherId === selectedTeacherId || s.type === 'activity'
      );
      const t = teacherMap.get(selectedTeacherId);
      fileSuffix = t?.code ?? 'teacher';
    } else if (printMode === 'group') {
      targetSlots = timetable.slots.filter((s) => s.groupIds.includes(selectedGroupId));
      const g = groupMap.get(selectedGroupId);
      fileSuffix = g?.code ?? 'group';
    }

    const escapeCsv = (val: string | number): string => {
      const str = String(val);
      if (str.includes(',') || str.includes('"') || str.includes('\n')) {
        return `"${str.replace(/"/g, '""')}"`;
      }
      return str;
    };

    const headers = [
      'วัน',
      'คาบเริ่มต้น',
      'จำนวนคาบ',
      'เวลา',
      'รหัสวิชา',
      'ชื่อวิชา',
      'ครูผู้สอน',
      'ห้องเรียน',
      'กลุ่มเรียน',
      'จำนวนนักศึกษา',
      'ประเภท',
    ];

    const rows = [...targetSlots]
      .sort((a, b) => {
        const dOrder = ['MON', 'TUE', 'WED', 'THU', 'FRI'];
        const diff = dOrder.indexOf(a.day) - dOrder.indexOf(b.day);
        return diff !== 0 ? diff : a.startPeriod - b.startPeriod;
      })
      .map((s) => {
        const startP = PERIODS.find((p) => p.period === s.startPeriod);
        const endP = PERIODS.find((p) => p.period === s.startPeriod + s.duration - 1);
        const timeStr = startP && endP ? `${startP.startTime}-${endP.endTime}` : '';
        const teacherName = s.teacherId
          ? teacherMap.get(s.teacherId)?.fullName ?? s.teacherId
          : 'กิจกรรมส่วนกลาง';
        const roomCode = roomMap.get(s.classroomId)?.code ?? s.classroomId ?? '-';
        const groupShortNames = s.groupIds
          .map((gid) => groupMap.get(gid)?.shortName ?? gid)
          .join(' / ');
        const totalStudents = s.groupIds.reduce(
          (sum, gid) => sum + (groupMap.get(gid)?.studentCount ?? 0),
          0
        );

        return [
          dayLabelMap.get(s.day) ?? s.day,
          s.startPeriod,
          s.duration,
          timeStr,
          s.subjectCode,
          s.subjectName,
          teacherName,
          roomCode,
          groupShortNames,
          totalStudents,
          s.type,
        ]
          .map(escapeCsv)
          .join(',');
      });

    const csvContent = '\uFEFF' + [headers.map(escapeCsv).join(','), ...rows].join('\r\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `timetable-${semesterLabel.replace('/', '-')}-${fileSuffix}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const selectedTeacher = dataset.teachers.find((t) => t.id === selectedTeacherId);
  const selectedGroup = dataset.studentGroups.find((g) => g.id === selectedGroupId);

  return (
    <div className="space-y-4">
      {/* Control Bar (hidden on print) */}
      <div className="no-print bg-white rounded-xl border border-slate-200 p-4 shadow-sm flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900 flex items-center gap-2">
            <FileText className="w-5 h-5 text-indigo-600" />
            พิมพ์และส่งออกตารางสอน
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            ภาคเรียน {semesterLabel} • รูปแบบมาตรฐาน A4 แนวนอน
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* View Mode Selector */}
          <div className="inline-flex rounded-lg bg-slate-100 p-1">
            <button
              type="button"
              onClick={() => setPrintMode('teacher')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-sm font-medium transition cursor-pointer ${
                printMode === 'teacher'
                  ? 'bg-white text-indigo-700 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <User className="w-4 h-4" />
              รายครู
            </button>
            <button
              type="button"
              onClick={() => setPrintMode('group')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-sm font-medium transition cursor-pointer ${
                printMode === 'group'
                  ? 'bg-white text-indigo-700 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Users className="w-4 h-4" />
              รายกลุ่มเรียน
            </button>
            <button
              type="button"
              onClick={() => setPrintMode('all_teachers')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-sm font-medium transition cursor-pointer ${
                printMode === 'all_teachers'
                  ? 'bg-white text-indigo-700 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Printer className="w-4 h-4" />
              พิมพ์ครูทุกคน ({dataset.teachers.length})
            </button>
          </div>

          {printMode === 'teacher' && (
            <select
              value={selectedTeacherId}
              onChange={(e) => setSelectedTeacherId(e.target.value)}
              className="px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500 min-w-[230px]"
            >
              {dataset.teachers.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.code} - {t.fullName}
                </option>
              ))}
            </select>
          )}

          {printMode === 'group' && (
            <select
              value={selectedGroupId}
              onChange={(e) => setSelectedGroupId(e.target.value)}
              className="px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500 min-w-[230px]"
            >
              {dataset.studentGroups.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.shortName} - {g.name}
                </option>
              ))}
            </select>
          )}

          <button
            type="button"
            disabled={!timetable}
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 disabled:opacity-50 text-slate-700 text-sm font-semibold transition cursor-pointer"
          >
            <Download className="w-4 h-4" />
            ส่งออก CSV
          </button>

          <button
            type="button"
            disabled={!timetable}
            onClick={handlePrint}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-sm font-semibold shadow-sm transition cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            พิมพ์ตารางสอน (Print / PDF)
          </button>
        </div>
      </div>

      {/* Printable Body */}
      {!timetable ? (
        <div className="bg-white rounded-xl border border-slate-200 p-10 text-center space-y-2">
          <AlertCircle className="w-9 h-9 text-amber-500 mx-auto" />
          <div className="text-base font-semibold text-slate-800">
            ยังไม่มีตารางสอนที่บันทึกไว้สำหรับภาคเรียน {semesterLabel}
          </div>
          <p className="text-sm text-slate-500">
            กรุณาไปที่หน้า &ldquo;จัดตารางสอน&rdquo; แล้วกดจัดตารางอัตโนมัติและบันทึกตารางก่อนพิมพ์
          </p>
        </div>
      ) : printMode === 'teacher' && selectedTeacher ? (
        <PrintableSheet
          mode="teacher"
          teacher={selectedTeacher}
          dataset={dataset}
          timetable={timetable}
          semesterLabel={semesterLabel}
        />
      ) : printMode === 'group' && selectedGroup ? (
        <PrintableSheet
          mode="group"
          group={selectedGroup}
          dataset={dataset}
          timetable={timetable}
          semesterLabel={semesterLabel}
        />
      ) : (
        <div className="space-y-6 print:space-y-0">
          {dataset.teachers.map((t) => (
            <div key={t.id} className="break-after-page last:break-after-auto">
              <PrintableSheet
                mode="teacher"
                teacher={t}
                dataset={dataset}
                timetable={timetable}
                semesterLabel={semesterLabel}
              />
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default PrintTimetablePage;
