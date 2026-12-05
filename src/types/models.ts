export type DayOfWeek = 'MON' | 'TUE' | 'WED' | 'THU' | 'FRI';

export interface TimeSlotRef {
  day: DayOfWeek;
  period: number; // 1..11
}

export interface Signatory {
  role: string;
  name: string;
}

export interface InstitutionSettings {
  id: string;
  name: string;
  logoUrl?: string;
  activeSemesterId: string;
  signatories: {
    departmentHead: Signatory;
    curriculumHead: Signatory;
    deputyAcademic: Signatory;
    director: Signatory;
  };
}

export interface Semester {
  id: string;
  term: number; // 1 or 2
  year: number; // 2569
  label: string; // "2/2569"
  isActive: boolean;
}

export interface Department {
  id: string;
  code: string; // "901"
  name: string; // "เทคโนโลยีสารสนเทศและการสื่อสาร"
}

export interface HomeroomConfig {
  enabled: boolean;
  groupId: string;
  day: DayOfWeek;
  period: number; // 1..11
}

export interface Teacher {
  id: string;
  code: string; // "901001"
  fullName: string;
  nickname?: string;
  education: string;
  specialPosition: string;
  departmentId: string;
  minHours: number;
  maxHours: number;
  unavailableSlots: TimeSlotRef[];
  homeroomConfig?: HomeroomConfig;
}

export type EducationLevel = 'ปวช. 1' | 'ปวช. 2' | 'ปวช. 3' | 'ปวส. 1' | 'ปวส. 2';

export interface Subject {
  id: string;
  code: string; // "31901-2008"
  name: string;
  theoryHours: number; // ท.
  practiceHours: number; // ป.
  credits: number; // น.
  defaultWeeklyHours: number; // ชม.
  level: EducationLevel;
  departmentId: string;
}

export interface StudentGroup {
  id: string;
  code: string; // "693190101"
  name: string;
  shortName: string; // "สIT.1/1"
  level: EducationLevel;
  studentCount: number;
  note?: string; // e.g., "จบ.ม.6,ต่างสาขา"
  departmentId: string;
  advisorTeacherId?: string;
}

export type ClassroomType = 'lecture' | 'lab' | 'workplace' | 'activity';

export interface Classroom {
  id: string;
  code: string; // "IT4"
  name: string;
  type: ClassroomType;
  capacity: number;
  departmentId: string;
}

export interface CourseOffering {
  id: string;
  semesterId: string;
  subjectId: string;
  teacherId: string;
  groupIds: string[]; // >= 1 (multiple for combined classes)
  classroomId: string;
  weeklyPeriods: number;
  blockPattern: number[]; // e.g., [2, 3] or [5]
  isCombinedClass: boolean;
  isWorkplace?: boolean;
  note?: string;
}

export type SlotType = 'class' | 'activity' | 'homeroom';

export interface TimetableSlot {
  id: string;
  offeringId?: string;
  subjectCode: string;
  subjectName: string;
  teacherId: string;
  groupIds: string[];
  classroomId: string;
  day: DayOfWeek;
  startPeriod: number; // 1..11
  duration: number; // consecutive periods
  type: SlotType;
  locked?: boolean;
}

export interface SoftViolation {
  type: 'teacher_unavailable' | 'homeroom_unplaced' | 'homeroom_moved';
  teacherId: string;
  message: string;
  day?: DayOfWeek;
  period?: number;
}

export interface HardViolation {
  type:
    | 'teacher_load_out_of_range'
    | 'teacher_conflict'
    | 'group_conflict'
    | 'room_conflict'
    | 'missing_lunch_break'
    | 'activity_slot_reserved'
    | 'unplaced_offering'
    | 'out_of_bounds';
  message: string;
  entityId?: string;
  day?: DayOfWeek;
  period?: number;
}

export interface Timetable {
  id: string;
  semesterId: string;
  name: string;
  status: 'draft' | 'published';
  updatedAt: string;
  slots: TimetableSlot[];
  hardViolations: HardViolation[];
  softViolations: SoftViolation[];
  unplacedOfferingIds: string[];
  score: number;
}

export interface AppDataset {
  institution: InstitutionSettings;
  semesters: Semester[];
  departments: Department[];
  teachers: Teacher[];
  subjects: Subject[];
  studentGroups: StudentGroup[];
  classrooms: Classroom[];
  courseOfferings: CourseOffering[];
  timetables: Timetable[];
}
