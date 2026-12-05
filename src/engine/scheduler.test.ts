import { describe, expect, it } from 'vitest';
import { DAYS_OF_WEEK, TOTAL_PERIODS_PER_DAY } from '../constants/schedule';
import { createSeedDataset } from '../data/seedData';
import {
  calculateTeacherLoads,
  checkSlotPlacement,
  expandOfferingBlocks,
  generateTimetable,
  getPeriodsCovered,
  slotsOverlap,
  validateTimetable,
} from './scheduler';
import type { AppDataset, TimetableSlot } from '../types/models';

describe('scheduler helpers', () => {
  it('getPeriodsCovered returns expected period range', () => {
    expect(getPeriodsCovered(1, 3)).toEqual([1, 2, 3]);
    expect(getPeriodsCovered(8, 2)).toEqual([8, 9]);
    expect(getPeriodsCovered(4, 0)).toEqual([]);
  });

  it('slotsOverlap detects overlapping and non-overlapping slots', () => {
    expect(
      slotsOverlap(
        { day: 'MON', startPeriod: 1, duration: 3 },
        { day: 'MON', startPeriod: 3, duration: 2 }
      )
    ).toBe(true);

    expect(
      slotsOverlap(
        { day: 'MON', startPeriod: 1, duration: 2 },
        { day: 'MON', startPeriod: 3, duration: 2 }
      )
    ).toBe(false);

    expect(
      slotsOverlap(
        { day: 'MON', startPeriod: 1, duration: 3 },
        { day: 'TUE', startPeriod: 1, duration: 3 }
      )
    ).toBe(false);
  });

  it('expandOfferingBlocks validates blockPattern or splits cleanly', () => {
    const dataset = createSeedDataset();
    const off5 = dataset.courseOfferings.find((o) => o.weeklyPeriods === 5)!;
    expect(expandOfferingBlocks(off5)).toEqual([2, 3]);

    const broken = { ...off5, weeklyPeriods: 5, blockPattern: [1, 1] };
    expect(expandOfferingBlocks(broken)).toEqual([2, 3]);
  });
});

describe('calculateTeacherLoads', () => {
  it('counts combined classes once per offering', () => {
    const dataset = createSeedDataset();
    const sem2 = dataset.courseOfferings.filter((o) => o.semesterId === 'sem-2569-2');
    const loads = calculateTeacherLoads(sem2, dataset.teachers);

    // t-901001 teaches combined classes: 1 + 3 + 3 + 4 + 2 + 1 + 4 = 18
    expect(loads['t-901001'].weeklyPeriods).toBe(18);
    expect(loads['t-901001'].status).toBe('ok');

    // t-901002 teaches 34 periods
    expect(loads['t-901002'].weeklyPeriods).toBe(34);
    expect(loads['t-901002'].status).toBe('ok');

    // t-901004 teaches 12 periods (under 18)
    expect(loads['t-901004'].weeklyPeriods).toBe(12);
    expect(loads['t-901004'].status).toBe('under');

    // t-901010 teaches 0 periods (under 18)
    expect(loads['t-901010'].weeklyPeriods).toBe(0);
    expect(loads['t-901010'].status).toBe('under');
  });

  it('flags teachers exceeding 50 weekly periods as over', () => {
    const dataset = createSeedDataset();
    const sem2 = dataset.courseOfferings.filter((o) => o.semesterId === 'sem-2569-2');
    const extraOfferings = [
      ...sem2,
      {
        id: 'off-over-1',
        semesterId: 'sem-2569-2',
        subjectId: 'sub-31901-2002',
        teacherId: 't-901002', // 34 + 17 = 51 > 50
        groupIds: ['grp-683190101'],
        classroomId: 'rm-it1',
        weeklyPeriods: 17,
        blockPattern: [3, 3, 3, 3, 3, 2],
        isCombinedClass: false,
      },
    ];
    const loads = calculateTeacherLoads(extraOfferings, dataset.teachers);
    expect(loads['t-901002'].weeklyPeriods).toBe(51);
    expect(loads['t-901002'].status).toBe('over');
    expect(loads['t-901002'].isWithinStandardRange).toBe(false);
  });
});

describe('generateTimetable on seedData', () => {
  it('places all offerings in sem-2569-2 without any placement conflicts or unplaced offerings', () => {
    const dataset = createSeedDataset();
    const tt = generateTimetable(dataset, 'sem-2569-2', {
      enforceTeacherLoadRange: false,
    });

    expect(tt.unplacedOfferingIds).toEqual([]);

    const nonLoadHardViolations = tt.hardViolations.filter(
      (v) => v.type !== 'teacher_load_out_of_range'
    );
    expect(nonLoadHardViolations).toEqual([]);

    // Activity slot on WED P8-9 must exist
    const activitySlot = tt.slots.find((s) => s.type === 'activity');
    expect(activitySlot).toBeDefined();
    expect(activitySlot?.day).toBe('WED');
    expect(activitySlot?.startPeriod).toBe(8);
    expect(activitySlot?.duration).toBe(2);
    expect(activitySlot?.teacherId).toBe('');

    // Verify all slots are Mon-Fri P1-11 and every group has P4 or P5 free every day
    const dayKeys = new Set(DAYS_OF_WEEK.map((d) => d.key));
    const groupDayOccupied = new Map<string, Set<number>>();
    for (const slot of tt.slots) {
      expect(dayKeys.has(slot.day)).toBe(true);
      expect(slot.startPeriod).toBeGreaterThanOrEqual(1);
      expect(slot.startPeriod + slot.duration - 1).toBeLessThanOrEqual(TOTAL_PERIODS_PER_DAY);
      const covered = getPeriodsCovered(slot.startPeriod, slot.duration);
      for (const gid of slot.groupIds) {
        const key = `${gid}|${slot.day}`;
        const set = groupDayOccupied.get(key) ?? new Set<number>();
        covered.forEach((p) => set.add(p));
        groupDayOccupied.set(key, set);
      }
    }
    for (const group of dataset.studentGroups) {
      for (const d of DAYS_OF_WEEK) {
        const occupied = groupDayOccupied.get(`${group.id}|${d.key}`);
        if (!occupied) continue;
        expect(occupied.has(4) && occupied.has(5)).toBe(false);
      }
    }
  });

  it('succeeds with enforceTeacherLoadRange=true when all teachers have 18-50 periods', () => {
    const base = createSeedDataset();
    const validDataset: AppDataset = {
      ...base,
      teachers: [base.teachers[0], base.teachers[1]],
      studentGroups: [base.studentGroups[0], base.studentGroups[1], base.studentGroups[2]],
      classrooms: [base.classrooms[0], base.classrooms[1], base.classrooms[7]],
      courseOfferings: [
        // Teacher 0: 18 periods (minimum boundary)
        {
          id: 'off-t0-a',
          semesterId: 'sem-2569-2',
          subjectId: 'sub-21901-2010',
          teacherId: base.teachers[0].id,
          groupIds: [base.studentGroups[0].id],
          classroomId: base.classrooms[0].id,
          weeklyPeriods: 18,
          blockPattern: [3, 3, 3, 3, 3, 3],
          isCombinedClass: false,
        },
        // Teacher 1: 20 periods
        {
          id: 'off-t1-a',
          semesterId: 'sem-2569-2',
          subjectId: 'sub-21900-1001',
          teacherId: base.teachers[1].id,
          groupIds: [base.studentGroups[1].id, base.studentGroups[2].id],
          classroomId: base.classrooms[1].id,
          weeklyPeriods: 20,
          blockPattern: [4, 4, 4, 4, 4],
          isCombinedClass: true,
        },
      ],
    };

    const tt = generateTimetable(validDataset, 'sem-2569-2', {
      enforceTeacherLoadRange: true,
    });

    expect(tt.unplacedOfferingIds).toEqual([]);
    expect(tt.hardViolations).toEqual([]);
    expect(tt.score).toBe(100);
  });

  it('preserves lockedSlots and schedules remaining offering blocks around them', () => {
    const dataset = createSeedDataset();
    const locked: TimetableSlot = {
      id: 'locked-off-vc1-7-a',
      offeringId: 'off-vc1-7',
      subjectCode: '21901-2010',
      subjectName: 'การสร้างภาพเคลื่อนไหวเบื้องต้น',
      teacherId: 't-901007',
      groupIds: ['grp-692190101', 'grp-692190102'],
      classroomId: 'rm-it4',
      day: 'MON',
      startPeriod: 1,
      duration: 2,
      type: 'class',
      locked: true,
    };

    const tt = generateTimetable(dataset, 'sem-2569-2', {
      lockedSlots: [locked],
    });

    const kept = tt.slots.find((s) => s.id === locked.id);
    expect(kept).toBeDefined();
    expect(kept?.day).toBe('MON');
    expect(kept?.startPeriod).toBe(1);
    expect(kept?.duration).toBe(2);
    expect(tt.unplacedOfferingIds).toEqual([]);

    const offSlots = tt.slots.filter((s) => s.offeringId === 'off-vc1-7');
    const totalPlaced = offSlots.reduce((sum, s) => sum + s.duration, 0);
    expect(totalPlaced).toBe(5);
  });

  it('refuses generation when enforceTeacherLoadRange is true and teachers are < 18 periods', () => {
    const dataset = createSeedDataset();
    const tt = generateTimetable(dataset, 'sem-2569-2', {
      enforceTeacherLoadRange: true,
    });

    expect(tt.slots).toEqual([]);
    expect(
      tt.hardViolations.some((v) => v.type === 'teacher_load_out_of_range')
    ).toBe(true);
    expect(tt.unplacedOfferingIds.length).toBeGreaterThan(0);
  });
});

describe('Soft Constraints', () => {
  it('avoids teacher unavailableSlots when valid alternative exists', () => {
    const dataset = createSeedDataset();
    const teacher = dataset.teachers.find((t) => t.id === 't-901007')!;
    teacher.unavailableSlots = [
      { day: 'MON', period: 1 },
      { day: 'MON', period: 2 },
      { day: 'MON', period: 3 },
    ];

    const tt = generateTimetable(dataset, 'sem-2569-2');
    const unavailViolations = tt.softViolations.filter(
      (v) => v.type === 'teacher_unavailable' && v.teacherId === 't-901007'
    );
    expect(unavailViolations).toEqual([]);
  });

  it('falls back to unavailableSlots and logs soft violation when no free alternative exists', () => {
    const dataset = createSeedDataset();
    const teacher = dataset.teachers.find((t) => t.id === 't-901007')!;
    // Mark ALL periods Mon-Fri as unavailable so placement must relax Soft Constraint #1
    teacher.unavailableSlots = DAYS_OF_WEEK.flatMap((d) =>
      Array.from({ length: TOTAL_PERIODS_PER_DAY }, (_, i) => ({
        day: d.key,
        period: i + 1,
      }))
    );

    const tt = generateTimetable(dataset, 'sem-2569-2');
    expect(tt.unplacedOfferingIds).toEqual([]);
    const unavailViolations = tt.softViolations.filter(
      (v) => v.type === 'teacher_unavailable' && v.teacherId === 't-901007'
    );
    expect(unavailViolations.length).toBeGreaterThan(0);
    expect(tt.score).toBeLessThan(100);
  });

  it('places Home Room at preferred slot when free, moves if blocked, or reports unplaced when impossible', () => {
    const dataset = createSeedDataset();
    const t1 = dataset.teachers.find((t) => t.id === 't-901001')!;
    t1.homeroomConfig = {
      enabled: true,
      groupId: 'grp-672190101',
      day: 'FRI',
      period: 1,
    };

    const tt = generateTimetable(dataset, 'sem-2569-2');
    const hrSlot = tt.slots.find(
      (s) => s.type === 'homeroom' && s.teacherId === 't-901001'
    );
    expect(hrSlot).toBeDefined();
    expect(hrSlot?.day).toBe('FRI');
    expect(hrSlot?.startPeriod).toBe(1);
    expect(hrSlot?.duration).toBe(1);
    expect(
      tt.softViolations.filter((v) => v.teacherId === 't-901001' && v.type.startsWith('homeroom'))
    ).toEqual([]);

    // Test forced move when preferred slot is WED P8 (reserved activity)
    t1.homeroomConfig = {
      enabled: true,
      groupId: 'grp-672190101',
      day: 'WED',
      period: 8,
    };
    const ttMoved = generateTimetable(dataset, 'sem-2569-2');
    const hrMovedSlot = ttMoved.slots.find(
      (s) => s.type === 'homeroom' && s.teacherId === 't-901001'
    );
    expect(hrMovedSlot).toBeDefined();
    expect(hrMovedSlot?.day === 'WED' && hrMovedSlot?.startPeriod === 8).toBe(false);
    expect(
      ttMoved.softViolations.some(
        (v) => v.type === 'homeroom_moved' && v.teacherId === 't-901001'
      )
    ).toBe(true);

    // Test homeroom_unplaced when teacher already occupies all non-activity slots via lockedSlots
    const base = createSeedDataset();
    const targetTeacher = base.teachers[0];
    targetTeacher.homeroomConfig = {
      enabled: true,
      groupId: base.studentGroups[0].id,
      day: 'MON',
      period: 1,
    };
    const allSlotsLocked: TimetableSlot[] = [];
    for (const d of DAYS_OF_WEEK) {
      for (let p = 1; p <= TOTAL_PERIODS_PER_DAY; p++) {
        if (d.key === 'WED' && (p === 8 || p === 9)) continue;
        allSlotsLocked.push({
          id: `lock-${d.key}-${p}`,
          subjectCode: 'BLOCK',
          subjectName: 'Blocked',
          teacherId: targetTeacher.id,
          groupIds: [base.studentGroups[1].id],
          classroomId: base.classrooms[0].id,
          day: d.key,
          startPeriod: p,
          duration: 1,
          type: 'class',
          locked: true,
        });
      }
    }
    const tightDataset: AppDataset = {
      ...base,
      teachers: [targetTeacher],
      studentGroups: [base.studentGroups[0], base.studentGroups[1]],
      courseOfferings: [],
    };
    const ttUnplaced = generateTimetable(tightDataset, 'sem-2569-2', {
      lockedSlots: allSlotsLocked,
    });
    expect(
      ttUnplaced.slots.find((s) => s.type === 'homeroom' && s.teacherId === targetTeacher.id)
    ).toBeUndefined();
    expect(
      ttUnplaced.softViolations.some(
        (v) => v.type === 'homeroom_unplaced' && v.teacherId === targetTeacher.id
      )
    ).toBe(true);
  });
});

describe('validateTimetable & checkSlotPlacement', () => {
  it('detects all Hard Constraint violations', () => {
    const dataset = createSeedDataset();
    const badSlots: TimetableSlot[] = [
      {
        id: 's1',
        offeringId: 'off-vc1-1',
        subjectCode: '20001-1004',
        subjectName: 'กฎหมายแรงงาน',
        teacherId: 't-901001',
        groupIds: ['grp-692190101'],
        classroomId: 'rm-it3',
        day: 'MON',
        startPeriod: 4,
        duration: 2, // Covers BOTH P4 and P5 -> missing_lunch_break!
        type: 'class',
      },
      {
        id: 's2',
        subjectCode: 'TEST',
        subjectName: 'Test',
        teacherId: 't-901001',
        groupIds: ['grp-692190102'],
        classroomId: 'rm-it3',
        day: 'MON',
        startPeriod: 4,
        duration: 1, // Teacher conflict & room conflict with s1!
        type: 'class',
      },
      {
        id: 's3',
        subjectCode: 'TEST2',
        subjectName: 'Test2',
        teacherId: 't-901002',
        groupIds: ['grp-693190101'],
        classroomId: 'rm-it4',
        day: 'WED',
        startPeriod: 8,
        duration: 1, // Overlaps WED P8-9 activity!
        type: 'class',
      },
      {
        id: 's4',
        subjectCode: 'TEST3',
        subjectName: 'Test3',
        teacherId: 't-901003',
        groupIds: ['grp-693190102'],
        classroomId: 'rm-it2',
        day: 'TUE',
        startPeriod: 10,
        duration: 3, // Ends at 12 -> out_of_bounds!
        type: 'class',
      },
      {
        id: 's5',
        subjectCode: 'TEST4',
        subjectName: 'Test4',
        teacherId: 't-901005',
        groupIds: ['grp-693190101'], // Group conflict with s3 on WED P8!
        classroomId: 'rm-it5',
        day: 'WED',
        startPeriod: 8,
        duration: 1,
        type: 'class',
      },
    ];

    const res = validateTimetable(badSlots, dataset, 'sem-2569-2');
    const types = new Set(res.hardViolations.map((v) => v.type));
    expect(types.has('missing_lunch_break')).toBe(true);
    expect(types.has('teacher_conflict')).toBe(true);
    expect(types.has('group_conflict')).toBe(true);
    expect(types.has('room_conflict')).toBe(true);
    expect(types.has('activity_slot_reserved')).toBe(true);
    expect(types.has('out_of_bounds')).toBe(true);
    expect(types.has('teacher_load_out_of_range')).toBe(true);
    expect(types.has('unplaced_offering')).toBe(true);
  });

  it('checkSlotPlacement checks all Hard and Soft constraints and respects ignoreSlotId', () => {
    const dataset = createSeedDataset();
    const teacher = dataset.teachers.find((t) => t.id === 't-901001')!;
    teacher.unavailableSlots = [{ day: 'TUE', period: 1 }];
    teacher.homeroomConfig = {
      enabled: true,
      groupId: 'grp-692190101',
      day: 'FRI',
      period: 1,
    };

    const slots: TimetableSlot[] = [
      {
        id: 'slot-a',
        subjectCode: '20001-1004',
        subjectName: 'กฎหมายแรงงาน',
        teacherId: 't-901001',
        groupIds: ['grp-692190101'],
        classroomId: 'rm-it3',
        day: 'MON',
        startPeriod: 1,
        duration: 1,
        type: 'class',
      },
      {
        id: 'slot-lunch4',
        subjectCode: '21900-1001',
        subjectName: 'การเขียนโปรแกรม',
        teacherId: 't-901002',
        groupIds: ['grp-692190101'],
        classroomId: 'rm-it1',
        day: 'MON',
        startPeriod: 4,
        duration: 1,
        type: 'class',
      },
    ];

    // Moving slot-a to MON P1 ignoring itself is valid
    const selfMove = checkSlotPlacement(slots, slots[0], dataset, 'slot-a');
    expect(selfMove.valid).toBe(true);

    // Teacher conflict
    const teacherConflict = checkSlotPlacement(
      slots,
      { ...slots[0], id: 'slot-b', groupIds: ['grp-682190101'], classroomId: 'rm-it2' },
      dataset
    );
    expect(teacherConflict.valid).toBe(false);
    expect(teacherConflict.hardViolations.some((v) => v.type === 'teacher_conflict')).toBe(true);

    // Group conflict (including combined class overlap)
    const groupConflict = checkSlotPlacement(
      slots,
      {
        ...slots[0],
        id: 'slot-gc',
        teacherId: 't-901003',
        groupIds: ['grp-692190101', 'grp-692190102'],
        classroomId: 'rm-it2',
      },
      dataset
    );
    expect(groupConflict.valid).toBe(false);
    expect(groupConflict.hardViolations.some((v) => v.type === 'group_conflict')).toBe(true);

    // Room conflict
    const roomConflict = checkSlotPlacement(
      slots,
      {
        ...slots[0],
        id: 'slot-rc',
        teacherId: 't-901003',
        groupIds: ['grp-682190101'],
        classroomId: 'rm-it3',
      },
      dataset
    );
    expect(roomConflict.valid).toBe(false);
    expect(roomConflict.hardViolations.some((v) => v.type === 'room_conflict')).toBe(true);

    // Lunch break conflict (placing P5 when group already has P4)
    const lunchConflict = checkSlotPlacement(
      slots,
      {
        id: 'slot-p5',
        subjectCode: 'TEST-LUNCH',
        subjectName: 'Test Lunch',
        teacherId: 't-901003',
        groupIds: ['grp-692190101'],
        classroomId: 'rm-it2',
        day: 'MON',
        startPeriod: 5,
        duration: 1,
        type: 'class',
      },
      dataset
    );
    expect(lunchConflict.valid).toBe(false);
    expect(lunchConflict.hardViolations.some((v) => v.type === 'missing_lunch_break')).toBe(true);

    // Reserved Wednesday P8-9 activity
    const wedActivityConflict = checkSlotPlacement(
      slots,
      {
        id: 'slot-wed',
        subjectCode: 'TEST-WED',
        subjectName: 'Test Wed',
        teacherId: 't-901003',
        groupIds: ['grp-682190101'],
        classroomId: 'rm-it2',
        day: 'WED',
        startPeriod: 7,
        duration: 2, // Covers P7-8 -> overlaps P8!
        type: 'class',
      },
      dataset
    );
    expect(wedActivityConflict.valid).toBe(false);
    expect(
      wedActivityConflict.hardViolations.some((v) => v.type === 'activity_slot_reserved')
    ).toBe(true);

    // Out of bounds
    const oobConflict = checkSlotPlacement(
      slots,
      {
        id: 'slot-oob',
        subjectCode: 'TEST-OOB',
        subjectName: 'Test OOB',
        teacherId: 't-901003',
        groupIds: ['grp-682190101'],
        classroomId: 'rm-it2',
        day: 'THU',
        startPeriod: 11,
        duration: 2,
        type: 'class',
      },
      dataset
    );
    expect(oobConflict.valid).toBe(false);
    expect(oobConflict.hardViolations.some((v) => v.type === 'out_of_bounds')).toBe(true);

    // Soft: teacher_unavailable (valid=true, softViolations populated)
    const softUnavail = checkSlotPlacement(
      slots,
      {
        id: 'slot-soft-u',
        subjectCode: 'TEST-SOFT',
        subjectName: 'Test Soft',
        teacherId: 't-901001',
        groupIds: ['grp-682190101'],
        classroomId: 'rm-it2',
        day: 'TUE',
        startPeriod: 1,
        duration: 1,
        type: 'class',
      },
      dataset
    );
    expect(softUnavail.valid).toBe(true);
    expect(softUnavail.softViolations.some((v) => v.type === 'teacher_unavailable')).toBe(true);

    // Soft: homeroom_moved (valid=true, softViolations populated)
    const softHomeroom = checkSlotPlacement(
      slots,
      {
        id: 'slot-hr-move',
        subjectCode: 'HOMEROOM',
        subjectName: 'กิจกรรมโฮมรูม',
        teacherId: 't-901001',
        groupIds: ['grp-692190101'],
        classroomId: '',
        day: 'THU',
        startPeriod: 2,
        duration: 1,
        type: 'homeroom',
      },
      dataset
    );
    expect(softHomeroom.valid).toBe(true);
    expect(softHomeroom.softViolations.some((v) => v.type === 'homeroom_moved')).toBe(true);

    // Workplace room allows concurrent slots if teacher & groups differ
    const workplaceSlots: TimetableSlot[] = [
      {
        id: 'wp-1',
        subjectCode: '31900-1003',
        subjectName: 'การสร้างสื่อดิจิทัล',
        teacherId: 't-901005',
        groupIds: ['grp-683190101'],
        classroomId: 'rm-workplace',
        day: 'THU',
        startPeriod: 1,
        duration: 2,
        type: 'class',
      },
    ];
    const wpCheck = checkSlotPlacement(
      workplaceSlots,
      {
        id: 'wp-2',
        subjectCode: '31901-2003',
        subjectName: 'การวิเคราะห์และออกแบบระบบเชิงวัตถุ',
        teacherId: 't-901003',
        groupIds: ['grp-683190102'],
        classroomId: 'rm-workplace',
        day: 'THU',
        startPeriod: 1,
        duration: 2,
        type: 'class',
      },
      dataset
    );
    expect(wpCheck.valid).toBe(true);
  });
});
