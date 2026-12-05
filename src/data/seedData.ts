import type { AppDataset, Classroom, CourseOffering, Department, InstitutionSettings, Semester, StudentGroup, Subject, Teacher } from '../types/models';
import { TEACHER_MAX_WEEKLY_PERIODS, TEACHER_MIN_WEEKLY_PERIODS } from '../constants/schedule';

export const SEED_INSTITUTION: InstitutionSettings = {
  id: 'institution',
  name: 'วิทยาลัยเทคนิคระยอง',
  logoUrl: '',
  activeSemesterId: 'sem-2569-2',
  signatories: {
    departmentHead: { role: 'หัวหน้าแผนกวิชา', name: 'นางสาวทัศนีย์ โชติภักดี' },
    curriculumHead: { role: 'หัวหน้างานพัฒนาหลักสูตรฯ', name: 'นางสาวญาธิดา แสงรัตน์' },
    deputyAcademic: { role: 'รองผู้อำนวยการฝ่ายวิชาการ', name: 'นางรักชนก โคตรพันธ์' },
    director: { role: 'ผู้อำนวยการ', name: 'นายกิตติพงค์ อุตตมะเวทิน' },
  },
};

export const SEED_SEMESTERS: Semester[] = [
  { id: 'sem-2569-1', term: 1, year: 2569, label: '1/2569', isActive: false },
  { id: 'sem-2569-2', term: 2, year: 2569, label: '2/2569', isActive: true },
];

export const SEED_DEPARTMENTS: Department[] = [
  { id: 'dept-901', code: '901', name: 'เทคโนโลยีสารสนเทศและการสื่อสาร' },
];

export const SEED_TEACHERS: Teacher[] = [
  {
    id: 't-901001',
    code: '901001',
    fullName: 'นางสาวทัศนีย์ โชติภักดี',
    education: 'ศึกษาศาสตรบัณฑิต',
    specialPosition: 'หัวหน้าแผนกวิชาเทคโนโลยีสารสนเทศ',
    departmentId: 'dept-901',
    minHours: TEACHER_MIN_WEEKLY_PERIODS,
    maxHours: TEACHER_MAX_WEEKLY_PERIODS,
    unavailableSlots: [],
    homeroomConfig: { enabled: false, groupId: 'grp-672190101', day: 'MON', period: 1 },
  },
  {
    id: 't-901002',
    code: '901002',
    fullName: 'นายปริญญา จำเนียรพล',
    nickname: 'อ.โจ้',
    education: 'วิทยาศาสตรมหาบัณฑิต',
    specialPosition: 'หัวหน้างานศูนย์ดิจิทัลและสื่อสารองค์กร',
    departmentId: 'dept-901',
    minHours: TEACHER_MIN_WEEKLY_PERIODS,
    maxHours: TEACHER_MAX_WEEKLY_PERIODS,
    unavailableSlots: [],
    homeroomConfig: { enabled: false, groupId: 'grp-693190101', day: 'MON', period: 1 },
  },
  {
    id: 't-901003',
    code: '901003',
    fullName: 'นายคมสรรค์ ภูทอง',
    nickname: 'อ.ต้อม',
    education: 'ครุศาสตรอุตสาหกรรมดุษฎีบัณฑิต',
    specialPosition: '',
    departmentId: 'dept-901',
    minHours: TEACHER_MIN_WEEKLY_PERIODS,
    maxHours: TEACHER_MAX_WEEKLY_PERIODS,
    unavailableSlots: [],
  },
  {
    id: 't-901004',
    code: '901004',
    fullName: 'นางสาวปิติณัช พุกอ่อน',
    education: 'วิทยาศาสตรมหาบัณฑิต',
    specialPosition: 'หัวหน้างานส่งเสริมธุรกิจและการเป็นผู้ประกอบการ',
    departmentId: 'dept-901',
    minHours: TEACHER_MIN_WEEKLY_PERIODS,
    maxHours: TEACHER_MAX_WEEKLY_PERIODS,
    unavailableSlots: [],
  },
  {
    id: 't-901005',
    code: '901005',
    fullName: 'นายสันติชัย มีชอบ',
    nickname: 'อ.สัน',
    education: 'วิทยาศาสตรบัณฑิต',
    specialPosition: '',
    departmentId: 'dept-901',
    minHours: TEACHER_MIN_WEEKLY_PERIODS,
    maxHours: TEACHER_MAX_WEEKLY_PERIODS,
    unavailableSlots: [],
  },
  {
    id: 't-901006',
    code: '901006',
    fullName: 'นายจักรกฤษณ์ ทับทิมทอง',
    education: 'วิทยาศาสตรบัณฑิต',
    specialPosition: '',
    departmentId: 'dept-901',
    minHours: TEACHER_MIN_WEEKLY_PERIODS,
    maxHours: TEACHER_MAX_WEEKLY_PERIODS,
    unavailableSlots: [],
  },
  {
    id: 't-901007',
    code: '901007',
    fullName: 'นายภูบดี แผ่ตระกูล',
    education: 'Bachelor of Education',
    specialPosition: '',
    departmentId: 'dept-901',
    minHours: TEACHER_MIN_WEEKLY_PERIODS,
    maxHours: TEACHER_MAX_WEEKLY_PERIODS,
    unavailableSlots: [],
  },
  {
    id: 't-901008',
    code: '901008',
    fullName: 'นางสาวสุภัค พุ่มจำปา',
    education: 'ครุศาสตรอุตสาหกรรมบัณฑิต',
    specialPosition: '',
    departmentId: 'dept-901',
    minHours: TEACHER_MIN_WEEKLY_PERIODS,
    maxHours: TEACHER_MAX_WEEKLY_PERIODS,
    unavailableSlots: [],
  },
  {
    id: 't-901009',
    code: '901009',
    fullName: 'นายชนาวีร์ พรเอนก',
    education: 'ครุศาสตรอุตสาหกรรมบัณฑิต',
    specialPosition: '',
    departmentId: 'dept-901',
    minHours: TEACHER_MIN_WEEKLY_PERIODS,
    maxHours: TEACHER_MAX_WEEKLY_PERIODS,
    unavailableSlots: [],
  },
  {
    id: 't-901010',
    code: '901010',
    fullName: 'นางสาวศิริอาภา ทองเพ็ง',
    education: 'ครุศาสตรอุตสาหกรรมบัณฑิต',
    specialPosition: '',
    departmentId: 'dept-901',
    minHours: TEACHER_MIN_WEEKLY_PERIODS,
    maxHours: TEACHER_MAX_WEEKLY_PERIODS,
    unavailableSlots: [],
  },
];

export const SEED_STUDENT_GROUPS: StudentGroup[] = [
  { id: 'grp-692190101', code: '692190101', name: 'เทคโนโลยีสารสนเทศ 1/1', shortName: 'IT.1/1', level: 'ปวช. 1', studentCount: 25, departmentId: 'dept-901', advisorTeacherId: 't-901006' },
  { id: 'grp-692190102', code: '692190102', name: 'เทคโนโลยีสารสนเทศ 1/2', shortName: 'IT.1/2', level: 'ปวช. 1', studentCount: 25, departmentId: 'dept-901', advisorTeacherId: 't-901008' },
  { id: 'grp-682190101', code: '682190101', name: 'เทคโนโลยีสารสนเทศและการสื่อสาร 2/1', shortName: 'IT.2/1', level: 'ปวช. 2', studentCount: 24, departmentId: 'dept-901', advisorTeacherId: 't-901004' },
  { id: 'grp-682190102', code: '682190102', name: 'เทคโนโลยีสารสนเทศและการสื่อสาร 2/2', shortName: 'IT.2/2', level: 'ปวช. 2', studentCount: 24, departmentId: 'dept-901', advisorTeacherId: 't-901009' },
  { id: 'grp-682190103', code: '682190103', name: 'เทคโนโลยีสารสนเทศและการสื่อสาร 2/3', shortName: 'IT.2/3', level: 'ปวช. 2', studentCount: 22, departmentId: 'dept-901', advisorTeacherId: 't-901010' },
  { id: 'grp-672190101', code: '672190101', name: 'เทคโนโลยีสารสนเทศ 3/1', shortName: 'IT.3/1', level: 'ปวช. 3', studentCount: 22, departmentId: 'dept-901', advisorTeacherId: 't-901001' },
  { id: 'grp-672190102', code: '672190102', name: 'เทคโนโลยีสารสนเทศ 3/2', shortName: 'IT.3/2', level: 'ปวช. 3', studentCount: 22, departmentId: 'dept-901', advisorTeacherId: 't-901007' },
  { id: 'grp-672190103', code: '672190103', name: 'เทคโนโลยีสารสนเทศ 3/3', shortName: 'IT.3/3', level: 'ปวช. 3', studentCount: 20, departmentId: 'dept-901' },
  { id: 'grp-693190101', code: '693190101', name: 'เทคโนโลยีสารสนเทศ 1/1', shortName: 'สIT.1/1', level: 'ปวส. 1', studentCount: 17, departmentId: 'dept-901', advisorTeacherId: 't-901002' },
  { id: 'grp-693190102', code: '693190102', name: 'เทคโนโลยีสารสนเทศ 1/2', shortName: 'สIT.1/2', level: 'ปวส. 1', studentCount: 29, note: 'จบ.ม.6,ต่างสาขา', departmentId: 'dept-901', advisorTeacherId: 't-901003' },
  { id: 'grp-683190101', code: '683190101', name: 'เทคโนโลยีสารสนเทศ 2/1', shortName: 'สIT.2/1', level: 'ปวส. 2', studentCount: 25, departmentId: 'dept-901', advisorTeacherId: 't-901005' },
  { id: 'grp-683190102', code: '683190102', name: 'เทคโนโลยีสารสนเทศ 2/2', shortName: 'สIT.2/2', level: 'ปวส. 2', studentCount: 36, note: 'ม.6,ต่างสาขา', departmentId: 'dept-901' },
];

export const SEED_CLASSROOMS: Classroom[] = [
  { id: 'rm-it1', code: 'IT1', name: 'ห้องปฏิบัติการคอมพิวเตอร์ IT1', type: 'lab', capacity: 40, departmentId: 'dept-901' },
  { id: 'rm-it2', code: 'IT2', name: 'ห้องปฏิบัติการคอมพิวเตอร์ IT2', type: 'lab', capacity: 40, departmentId: 'dept-901' },
  { id: 'rm-it3', code: 'IT3', name: 'ห้องบรรยายและปฏิบัติการ IT3', type: 'lecture', capacity: 60, departmentId: 'dept-901' },
  { id: 'rm-it4', code: 'IT4', name: 'ห้องปฏิบัติการซอฟต์แวร์ IT4', type: 'lab', capacity: 40, departmentId: 'dept-901' },
  { id: 'rm-it5', code: 'IT5', name: 'ห้องปฏิบัติการพัฒนาเว็บ IT5', type: 'lab', capacity: 40, departmentId: 'dept-901' },
  { id: 'rm-it6', code: 'IT6', name: 'ห้องปฏิบัติการเครือข่ายและ IoT', type: 'lab', capacity: 40, departmentId: 'dept-901' },
  { id: 'rm-workplace', code: 'สถานประกอบการ', name: 'สถานประกอบการ (ทวิภาคี)', type: 'workplace', capacity: 50, departmentId: 'dept-901' },
  { id: 'rm-activity', code: 'กิจกรรม', name: 'พื้นที่กิจกรรมองค์การวิชาชีพ', type: 'activity', capacity: 300, departmentId: 'dept-901' },
];

export const SEED_SUBJECTS: Subject[] = [
  // ปวช. 1
  { id: 'sub-20001-1004', code: '20001-1004', name: 'กฎหมายแรงงาน', theoryHours: 1, practiceHours: 0, credits: 1, defaultWeeklyHours: 1, level: 'ปวช. 1', departmentId: 'dept-901' },
  { id: 'sub-21900-1001', code: '21900-1001', name: 'การเขียนโปรแกรมคอมพิวเตอร์', theoryHours: 1, practiceHours: 2, credits: 2, defaultWeeklyHours: 3, level: 'ปวช. 1', departmentId: 'dept-901' },
  { id: 'sub-21900-1004', code: '21900-1004', name: 'หลักการวิเคราะห์และออกแบบระบบเชิงวัตถุ', theoryHours: 1, practiceHours: 2, credits: 2, defaultWeeklyHours: 3, level: 'ปวช. 1', departmentId: 'dept-901' },
  { id: 'sub-21901-2008', code: '21901-2008', name: 'การออกแบบส่วนติดต่อผู้ใช้', theoryHours: 1, practiceHours: 2, credits: 2, defaultWeeklyHours: 3, level: 'ปวช. 1', departmentId: 'dept-901' },
  { id: 'sub-21901-2001', code: '21901-2001', name: 'ภาษาสอบถามข้อมูลเชิงโครงสร้างเบื้องต้น', theoryHours: 1, practiceHours: 2, credits: 2, defaultWeeklyHours: 3, level: 'ปวช. 1', departmentId: 'dept-901' },
  { id: 'sub-21901-2004', code: '21901-2004', name: 'การซ่อมและบำรุงรักษาคอมพิวเตอร์', theoryHours: 1, practiceHours: 3, credits: 2, defaultWeeklyHours: 4, level: 'ปวช. 1', departmentId: 'dept-901' },
  { id: 'sub-21901-2010', code: '21901-2010', name: 'การสร้างภาพเคลื่อนไหวเบื้องต้น', theoryHours: 1, practiceHours: 4, credits: 3, defaultWeeklyHours: 5, level: 'ปวช. 1', departmentId: 'dept-901' },
  { id: 'sub-21910-2005', code: '21910-2005', name: 'โปรแกรมตารางคำนวณ', theoryHours: 1, practiceHours: 2, credits: 2, defaultWeeklyHours: 3, level: 'ปวช. 1', departmentId: 'dept-901' },

  // ปวช. 2
  { id: 'sub-20001-1001', code: '20001-1001', name: 'สุขภาพความปลอดภัยและสิ่งแวดล้อม', theoryHours: 1, practiceHours: 2, credits: 2, defaultWeeklyHours: 3, level: 'ปวช. 2', departmentId: 'dept-901' },
  { id: 'sub-20001-1002', code: '20001-1002', name: 'การพัฒนาอย่างยั่งยืน', theoryHours: 1, practiceHours: 2, credits: 2, defaultWeeklyHours: 3, level: 'ปวช. 2', departmentId: 'dept-901' },
  { id: 'sub-20001-1003', code: '20001-1003', name: 'ธุรกิจเบื้องต้น', theoryHours: 1, practiceHours: 2, credits: 2, defaultWeeklyHours: 3, level: 'ปวช. 2', departmentId: 'dept-901' },
  { id: 'sub-21901-2007', code: '21901-2007', name: 'เทคโนโลยีระบบสมองกลฝังตัวและไอโอที', theoryHours: 1, practiceHours: 2, credits: 2, defaultWeeklyHours: 3, level: 'ปวช. 2', departmentId: 'dept-901' },
  { id: 'sub-21901-2015', code: '21901-2015', name: 'การติดตั้งระบบเครือข่ายคอมพิวเตอร์เบื้องต้น', theoryHours: 1, practiceHours: 3, credits: 2, defaultWeeklyHours: 4, level: 'ปวช. 2', departmentId: 'dept-901' },
  { id: 'sub-21901-2017', code: '21901-2017', name: 'เทคโนโลยีการนำเข้าข้อมูลเข้าสู่ระบบคอมพิวเตอร์', theoryHours: 1, practiceHours: 2, credits: 2, defaultWeeklyHours: 3, level: 'ปวช. 2', departmentId: 'dept-901' },
  { id: 'sub-21910-2021', code: '21910-2021', name: 'สื่อโมชันกราฟิก', theoryHours: 2, practiceHours: 2, credits: 3, defaultWeeklyHours: 4, level: 'ปวช. 2', departmentId: 'dept-901' },

  // ปวช. 3
  { id: 'sub-21901-2019', code: '21901-2019', name: 'ปฏิบัติงานซ่อมและบำรุงรักษาคอมพิวเตอร์', theoryHours: 0, practiceHours: 6, credits: 2, defaultWeeklyHours: 2, level: 'ปวช. 3', departmentId: 'dept-901' },
  { id: 'sub-21901-2020', code: '21901-2020', name: 'ปฏิบัติงานบริการคอมพิวเตอร์และเทคโนโลยีสารสนเทศ', theoryHours: 0, practiceHours: 6, credits: 2, defaultWeeklyHours: 2, level: 'ปวช. 3', departmentId: 'dept-901' },
  { id: 'sub-21901-2009', code: '21901-2009', name: 'การสร้างเกมคอมพิวเตอร์', theoryHours: 1, practiceHours: 4, credits: 3, defaultWeeklyHours: 5, level: 'ปวช. 3', departmentId: 'dept-901' },
  { id: 'sub-21901-2011', code: '21901-2011', name: 'การพัฒนาแอปพลิเคชันบนอุปกรณ์เคลื่อนที่', theoryHours: 1, practiceHours: 4, credits: 3, defaultWeeklyHours: 5, level: 'ปวช. 3', departmentId: 'dept-901' },
  { id: 'sub-21901-2012', code: '21901-2012', name: 'การพัฒนาระบบร่วมกันด้วยแพลตฟอร์ม', theoryHours: 1, practiceHours: 2, credits: 2, defaultWeeklyHours: 3, level: 'ปวช. 3', departmentId: 'dept-901' },
  { id: 'sub-21901-2021', code: '21901-2021', name: 'โครงงานด้านเทคโนโลยีสารสนเทศ', theoryHours: 0, practiceHours: 12, credits: 4, defaultWeeklyHours: 4, level: 'ปวช. 3', departmentId: 'dept-901' },

  // ปวส. 1
  { id: 'sub-31901-2002', code: '31901-2002', name: 'ระบบปฏิบัติการเครื่องแม่ข่าย', theoryHours: 1, practiceHours: 4, credits: 3, defaultWeeklyHours: 5, level: 'ปวส. 1', departmentId: 'dept-901' },
  { id: 'sub-31901-2005', code: '31901-2005', name: 'การพัฒนาซอฟต์แวร์ด้วยเทคโนโลยี Back-End', theoryHours: 1, practiceHours: 4, credits: 3, defaultWeeklyHours: 5, level: 'ปวส. 1', departmentId: 'dept-901' },
  { id: 'sub-31901-2006', code: '31901-2006', name: 'การพัฒนาซอฟต์แวร์เชิงวัตถุ', theoryHours: 1, practiceHours: 4, credits: 3, defaultWeeklyHours: 5, level: 'ปวส. 1', departmentId: 'dept-901' },
  { id: 'sub-31901-2011', code: '31901-2011', name: 'การจัดการระบบเครือข่าย', theoryHours: 1, practiceHours: 4, credits: 3, defaultWeeklyHours: 5, level: 'ปวส. 1', departmentId: 'dept-901' },
  { id: 'sub-31901-2013', code: '31901-2013', name: 'การพัฒนาไฮบริดแอพพลิเคชั่น', theoryHours: 1, practiceHours: 4, credits: 3, defaultWeeklyHours: 5, level: 'ปวส. 1', departmentId: 'dept-901' },
  { id: 'sub-31901-2008', code: '31901-2008', name: 'การพัฒนาซอฟต์แวร์รูปแบบเดฟออฟส์ (DevOps)', theoryHours: 1, practiceHours: 4, credits: 3, defaultWeeklyHours: 5, level: 'ปวส. 1', departmentId: 'dept-901' },
  { id: 'sub-31906-2014', code: '31906-2014', name: 'การสร้างสรรค์งานศิลปะด้วยเจเนอเรทีฟเอไอ', theoryHours: 1, practiceHours: 4, credits: 3, defaultWeeklyHours: 5, level: 'ปวส. 1', departmentId: 'dept-901' },
  { id: 'sub-31900-0003', code: '31900-0003', name: 'ระบบฐานข้อมูลและการประยุกต์', theoryHours: 1, practiceHours: 4, credits: 3, defaultWeeklyHours: 5, level: 'ปวส. 1', departmentId: 'dept-901' },
  { id: 'sub-31900-0004', code: '31900-0004', name: 'ระบบเครือข่ายคอมพิวเตอร์', theoryHours: 1, practiceHours: 4, credits: 3, defaultWeeklyHours: 5, level: 'ปวส. 1', departmentId: 'dept-901' },

  // ปวส. 2
  { id: 'sub-31900-1003', code: '31900-1003', name: 'การสร้างสื่อดิจิทัล', theoryHours: 1, practiceHours: 4, credits: 3, defaultWeeklyHours: 2, level: 'ปวส. 2', departmentId: 'dept-901' },
  { id: 'sub-31901-2003', code: '31901-2003', name: 'การวิเคราะห์และออกแบบระบบเชิงวัตถุ', theoryHours: 1, practiceHours: 4, credits: 3, defaultWeeklyHours: 2, level: 'ปวส. 2', departmentId: 'dept-901' },
  { id: 'sub-31901-2012', code: '31901-2012', name: 'การวิเคราะห์และนำเสนอข้อมูล', theoryHours: 1, practiceHours: 4, credits: 3, defaultWeeklyHours: 2, level: 'ปวส. 2', departmentId: 'dept-901' },
  { id: 'sub-31901-2017', code: '31901-2017', name: 'โครงงานด้านเทคโนโลยีสารสนเทศ 2', theoryHours: 0, practiceHours: 6, credits: 2, defaultWeeklyHours: 2, level: 'ปวส. 2', departmentId: 'dept-901' },
];

function splitBlocks(hours: number): number[] {
  if (hours === 5) return [2, 3];
  if (hours === 4) return [2, 2];
  return [hours];
}

export const SEED_OFFERINGS: CourseOffering[] = [
  // ปวช. 1 (เรียนรวม 1/1, 1/2)
  { id: 'off-vc1-1', semesterId: 'sem-2569-2', subjectId: 'sub-20001-1004', teacherId: 't-901001', groupIds: ['grp-692190101', 'grp-692190102'], classroomId: 'rm-it3', weeklyPeriods: 1, blockPattern: [1], isCombinedClass: true },
  { id: 'off-vc1-2', semesterId: 'sem-2569-2', subjectId: 'sub-21900-1001', teacherId: 't-901006', groupIds: ['grp-692190101', 'grp-692190102'], classroomId: 'rm-it1', weeklyPeriods: 3, blockPattern: [3], isCombinedClass: true },
  { id: 'off-vc1-3', semesterId: 'sem-2569-2', subjectId: 'sub-21900-1004', teacherId: 't-901008', groupIds: ['grp-692190101', 'grp-692190102'], classroomId: 'rm-it2', weeklyPeriods: 3, blockPattern: [3], isCombinedClass: true },
  { id: 'off-vc1-4', semesterId: 'sem-2569-2', subjectId: 'sub-21901-2008', teacherId: 't-901008', groupIds: ['grp-692190101', 'grp-692190102'], classroomId: 'rm-it2', weeklyPeriods: 3, blockPattern: [3], isCombinedClass: true },
  { id: 'off-vc1-5', semesterId: 'sem-2569-2', subjectId: 'sub-21901-2001', teacherId: 't-901004', groupIds: ['grp-692190101', 'grp-692190102'], classroomId: 'rm-it1', weeklyPeriods: 3, blockPattern: [3], isCombinedClass: true },
  { id: 'off-vc1-6', semesterId: 'sem-2569-2', subjectId: 'sub-21901-2004', teacherId: 't-901006', groupIds: ['grp-692190101', 'grp-692190102'], classroomId: 'rm-it6', weeklyPeriods: 4, blockPattern: [2, 2], isCombinedClass: true },
  { id: 'off-vc1-7', semesterId: 'sem-2569-2', subjectId: 'sub-21901-2010', teacherId: 't-901007', groupIds: ['grp-692190101', 'grp-692190102'], classroomId: 'rm-it4', weeklyPeriods: 5, blockPattern: splitBlocks(5), isCombinedClass: true },
  { id: 'off-vc1-8', semesterId: 'sem-2569-2', subjectId: 'sub-21910-2005', teacherId: 't-901004', groupIds: ['grp-692190101', 'grp-692190102'], classroomId: 'rm-it1', weeklyPeriods: 3, blockPattern: [3], isCombinedClass: true },

  // ปวช. 2 (เรียนรวม 2/1, 2/2)
  { id: 'off-vc2-1', semesterId: 'sem-2569-2', subjectId: 'sub-20001-1001', teacherId: 't-901006', groupIds: ['grp-682190101', 'grp-682190102'], classroomId: 'rm-it3', weeklyPeriods: 3, blockPattern: [3], isCombinedClass: true },
  { id: 'off-vc2-2', semesterId: 'sem-2569-2', subjectId: 'sub-20001-1002', teacherId: 't-901001', groupIds: ['grp-682190101', 'grp-682190102'], classroomId: 'rm-it3', weeklyPeriods: 3, blockPattern: [3], isCombinedClass: true },
  { id: 'off-vc2-3', semesterId: 'sem-2569-2', subjectId: 'sub-20001-1003', teacherId: 't-901004', groupIds: ['grp-682190101', 'grp-682190102'], classroomId: 'rm-it3', weeklyPeriods: 3, blockPattern: [3], isCombinedClass: true },
  { id: 'off-vc2-4', semesterId: 'sem-2569-2', subjectId: 'sub-21901-2001', teacherId: 't-901004', groupIds: ['grp-682190101', 'grp-682190102'], classroomId: 'rm-it2', weeklyPeriods: 3, blockPattern: [3], isCombinedClass: true },
  { id: 'off-vc2-5', semesterId: 'sem-2569-2', subjectId: 'sub-21901-2007', teacherId: 't-901009', groupIds: ['grp-682190101', 'grp-682190102'], classroomId: 'rm-it6', weeklyPeriods: 3, blockPattern: [3], isCombinedClass: true },
  { id: 'off-vc2-6', semesterId: 'sem-2569-2', subjectId: 'sub-21901-2015', teacherId: 't-901006', groupIds: ['grp-682190101', 'grp-682190102'], classroomId: 'rm-it6', weeklyPeriods: 4, blockPattern: [2, 2], isCombinedClass: true },
  { id: 'off-vc2-7', semesterId: 'sem-2569-2', subjectId: 'sub-21901-2017', teacherId: 't-901001', groupIds: ['grp-682190101', 'grp-682190102'], classroomId: 'rm-it1', weeklyPeriods: 3, blockPattern: [3], isCombinedClass: true },
  { id: 'off-vc2-8', semesterId: 'sem-2569-2', subjectId: 'sub-21910-2021', teacherId: 't-901001', groupIds: ['grp-682190101', 'grp-682190102'], classroomId: 'rm-it5', weeklyPeriods: 4, blockPattern: [2, 2], isCombinedClass: true },

  // ปวช. 3
  { id: 'off-vc3-1', semesterId: 'sem-2569-2', subjectId: 'sub-21901-2019', teacherId: 't-901001', groupIds: ['grp-672190101', 'grp-672190102'], classroomId: 'rm-it6', weeklyPeriods: 2, blockPattern: [2], isCombinedClass: true },
  { id: 'off-vc3-2', semesterId: 'sem-2569-2', subjectId: 'sub-21901-2020', teacherId: 't-901007', groupIds: ['grp-672190101', 'grp-672190102'], classroomId: 'rm-it1', weeklyPeriods: 2, blockPattern: [2], isCombinedClass: true },
  { id: 'off-vc3-3', semesterId: 'sem-2569-2', subjectId: 'sub-20001-1004', teacherId: 't-901001', groupIds: ['grp-672190101', 'grp-672190102'], classroomId: 'rm-it3', weeklyPeriods: 1, blockPattern: [1], isCombinedClass: true },
  { id: 'off-vc3-4', semesterId: 'sem-2569-2', subjectId: 'sub-21901-2009', teacherId: 't-901008', groupIds: ['grp-672190101', 'grp-672190102'], classroomId: 'rm-it4', weeklyPeriods: 5, blockPattern: splitBlocks(5), isCombinedClass: true },
  { id: 'off-vc3-5', semesterId: 'sem-2569-2', subjectId: 'sub-21901-2011', teacherId: 't-901009', groupIds: ['grp-672190101', 'grp-672190102'], classroomId: 'rm-it5', weeklyPeriods: 5, blockPattern: splitBlocks(5), isCombinedClass: true },
  { id: 'off-vc3-6', semesterId: 'sem-2569-2', subjectId: 'sub-21901-2012', teacherId: 't-901009', groupIds: ['grp-672190101', 'grp-672190102'], classroomId: 'rm-it5', weeklyPeriods: 3, blockPattern: [3], isCombinedClass: true },
  { id: 'off-vc3-7', semesterId: 'sem-2569-2', subjectId: 'sub-21901-2021', teacherId: 't-901001', groupIds: ['grp-672190101', 'grp-672190102'], classroomId: 'rm-it2', weeklyPeriods: 4, blockPattern: [2, 2], isCombinedClass: true },

  // ปวส. 1 (เรียนแยก 1/1 และ 1/2)
  { id: 'off-vs1-1a', semesterId: 'sem-2569-2', subjectId: 'sub-31901-2002', teacherId: 't-901005', groupIds: ['grp-693190101'], classroomId: 'rm-it6', weeklyPeriods: 5, blockPattern: splitBlocks(5), isCombinedClass: false },
  { id: 'off-vs1-1b', semesterId: 'sem-2569-2', subjectId: 'sub-31901-2002', teacherId: 't-901005', groupIds: ['grp-693190102'], classroomId: 'rm-it6', weeklyPeriods: 5, blockPattern: splitBlocks(5), isCombinedClass: false },
  { id: 'off-vs1-2a', semesterId: 'sem-2569-2', subjectId: 'sub-31901-2005', teacherId: 't-901002', groupIds: ['grp-693190101'], classroomId: 'rm-it4', weeklyPeriods: 5, blockPattern: splitBlocks(5), isCombinedClass: false },
  { id: 'off-vs1-2b', semesterId: 'sem-2569-2', subjectId: 'sub-31901-2005', teacherId: 't-901002', groupIds: ['grp-693190102'], classroomId: 'rm-it5', weeklyPeriods: 5, blockPattern: splitBlocks(5), isCombinedClass: false },
  { id: 'off-vs1-3a', semesterId: 'sem-2569-2', subjectId: 'sub-31901-2006', teacherId: 't-901003', groupIds: ['grp-693190101'], classroomId: 'rm-it2', weeklyPeriods: 5, blockPattern: splitBlocks(5), isCombinedClass: false },
  { id: 'off-vs1-3b', semesterId: 'sem-2569-2', subjectId: 'sub-31901-2006', teacherId: 't-901003', groupIds: ['grp-693190102'], classroomId: 'rm-it2', weeklyPeriods: 5, blockPattern: splitBlocks(5), isCombinedClass: false },
  { id: 'off-vs1-4a', semesterId: 'sem-2569-2', subjectId: 'sub-31901-2011', teacherId: 't-901003', groupIds: ['grp-693190101'], classroomId: 'rm-it6', weeklyPeriods: 5, blockPattern: splitBlocks(5), isCombinedClass: false },
  { id: 'off-vs1-4b', semesterId: 'sem-2569-2', subjectId: 'sub-31901-2011', teacherId: 't-901003', groupIds: ['grp-693190102'], classroomId: 'rm-it6', weeklyPeriods: 5, blockPattern: splitBlocks(5), isCombinedClass: false },
  { id: 'off-vs1-5a', semesterId: 'sem-2569-2', subjectId: 'sub-31901-2013', teacherId: 't-901005', groupIds: ['grp-693190101'], classroomId: 'rm-it4', weeklyPeriods: 5, blockPattern: splitBlocks(5), isCombinedClass: false },
  { id: 'off-vs1-5b', semesterId: 'sem-2569-2', subjectId: 'sub-31901-2013', teacherId: 't-901005', groupIds: ['grp-693190102'], classroomId: 'rm-it4', weeklyPeriods: 5, blockPattern: splitBlocks(5), isCombinedClass: false },
  { id: 'off-vs1-6a', semesterId: 'sem-2569-2', subjectId: 'sub-31901-2008', teacherId: 't-901002', groupIds: ['grp-693190101'], classroomId: 'rm-it4', weeklyPeriods: 5, blockPattern: splitBlocks(5), isCombinedClass: false },
  { id: 'off-vs1-6b', semesterId: 'sem-2569-2', subjectId: 'sub-31901-2008', teacherId: 't-901002', groupIds: ['grp-693190102'], classroomId: 'rm-it5', weeklyPeriods: 5, blockPattern: splitBlocks(5), isCombinedClass: false },
  { id: 'off-vs1-7a', semesterId: 'sem-2569-2', subjectId: 'sub-31906-2014', teacherId: 't-901002', groupIds: ['grp-693190101'], classroomId: 'rm-it4', weeklyPeriods: 5, blockPattern: splitBlocks(5), isCombinedClass: false },
  { id: 'off-vs1-7b', semesterId: 'sem-2569-2', subjectId: 'sub-31906-2014', teacherId: 't-901002', groupIds: ['grp-693190102'], classroomId: 'rm-it5', weeklyPeriods: 5, blockPattern: splitBlocks(5), isCombinedClass: false },
  { id: 'off-vs1-8', semesterId: 'sem-2569-2', subjectId: 'sub-31900-0003', teacherId: 't-901003', groupIds: ['grp-693190102'], classroomId: 'rm-it1', weeklyPeriods: 5, blockPattern: splitBlocks(5), isCombinedClass: false },
  { id: 'off-vs1-9', semesterId: 'sem-2569-2', subjectId: 'sub-31900-0004', teacherId: 't-901005', groupIds: ['grp-693190102'], classroomId: 'rm-it6', weeklyPeriods: 5, blockPattern: splitBlocks(5), isCombinedClass: false },

  // ปวส. 2 (สถานประกอบการ / เรียนแยก)
  { id: 'off-vs2-1a', semesterId: 'sem-2569-2', subjectId: 'sub-31900-1003', teacherId: 't-901005', groupIds: ['grp-683190101'], classroomId: 'rm-workplace', weeklyPeriods: 2, blockPattern: [2], isCombinedClass: false, isWorkplace: true },
  { id: 'off-vs2-1b', semesterId: 'sem-2569-2', subjectId: 'sub-31900-1003', teacherId: 't-901005', groupIds: ['grp-683190102'], classroomId: 'rm-workplace', weeklyPeriods: 2, blockPattern: [2], isCombinedClass: false, isWorkplace: true },
  { id: 'off-vs2-2a', semesterId: 'sem-2569-2', subjectId: 'sub-31901-2003', teacherId: 't-901003', groupIds: ['grp-683190101'], classroomId: 'rm-workplace', weeklyPeriods: 2, blockPattern: [2], isCombinedClass: false, isWorkplace: true },
  { id: 'off-vs2-2b', semesterId: 'sem-2569-2', subjectId: 'sub-31901-2003', teacherId: 't-901003', groupIds: ['grp-683190102'], classroomId: 'rm-workplace', weeklyPeriods: 2, blockPattern: [2], isCombinedClass: false, isWorkplace: true },
  { id: 'off-vs2-3a', semesterId: 'sem-2569-2', subjectId: 'sub-31901-2008', teacherId: 't-901002', groupIds: ['grp-683190101'], classroomId: 'rm-workplace', weeklyPeriods: 2, blockPattern: [2], isCombinedClass: false, isWorkplace: true },
  { id: 'off-vs2-3b', semesterId: 'sem-2569-2', subjectId: 'sub-31901-2008', teacherId: 't-901002', groupIds: ['grp-683190102'], classroomId: 'rm-workplace', weeklyPeriods: 2, blockPattern: [2], isCombinedClass: false, isWorkplace: true },
  { id: 'off-vs2-4a', semesterId: 'sem-2569-2', subjectId: 'sub-31901-2012', teacherId: 't-901005', groupIds: ['grp-683190101'], classroomId: 'rm-workplace', weeklyPeriods: 2, blockPattern: [2], isCombinedClass: false, isWorkplace: true },
  { id: 'off-vs2-4b', semesterId: 'sem-2569-2', subjectId: 'sub-31901-2012', teacherId: 't-901005', groupIds: ['grp-683190102'], classroomId: 'rm-workplace', weeklyPeriods: 2, blockPattern: [2], isCombinedClass: false, isWorkplace: true },
  { id: 'off-vs2-5a', semesterId: 'sem-2569-2', subjectId: 'sub-31901-2017', teacherId: 't-901003', groupIds: ['grp-683190101'], classroomId: 'rm-it2', weeklyPeriods: 2, blockPattern: [2], isCombinedClass: false },
  { id: 'off-vs2-5b', semesterId: 'sem-2569-2', subjectId: 'sub-31901-2017', teacherId: 't-901005', groupIds: ['grp-683190102'], classroomId: 'rm-it2', weeklyPeriods: 2, blockPattern: [2], isCombinedClass: false },
];

export function createSeedDataset(): AppDataset {
  return {
    institution: structuredClone(SEED_INSTITUTION),
    semesters: structuredClone(SEED_SEMESTERS),
    departments: structuredClone(SEED_DEPARTMENTS),
    teachers: structuredClone(SEED_TEACHERS),
    subjects: structuredClone(SEED_SUBJECTS),
    studentGroups: structuredClone(SEED_STUDENT_GROUPS),
    classrooms: structuredClone(SEED_CLASSROOMS),
    courseOfferings: structuredClone(SEED_OFFERINGS),
    timetables: [],
  };
}
