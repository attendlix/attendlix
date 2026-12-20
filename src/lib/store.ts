import {
  School,
  User,
  UserRole,
  AccountStatus,
  SchoolClass,
  Student,
  Announcement,
  AttendanceRecord,
  AttendanceStatus,
  Homework,
  ExamMark,
  ChatMessage,
  FeeRecord,
  FeeStatus,
  PaymentMethod,
  TimetableSlot,
  DayOfWeek,
  SchoolPeriod,
  SchoolPeriodType,
  SchoolSubject,
  StaffAttendanceRecord,
  StaffAttendanceStatus,
  AppNotification,
  NotificationType,
  NotificationCategory,
  StudentReport,
  StudentReportCategory,
  StudentReportRating,
} from "./types";
import { supabase } from "./supabase";
import { normalizePakistaniPhone } from "./whatsapp";

// Local storage keys
const KEY_CURRENT_USER = "attendlix_current_user";
const KEY_SCHOOLS = "attendlix_schools";
const KEY_USERS = "attendlix_users";
const KEY_CLASSES = "attendlix_classes";
const KEY_STUDENTS = "attendlix_students";
const KEY_ANNOUNCEMENTS = "attendlix_announcements";
const KEY_TIMETABLES = "attendlix_timetables";
const KEY_SCHOOL_PERIODS = "attendlix_school_periods";
const KEY_SCHOOL_SUBJECTS = "attendlix_school_subjects";
const KEY_SCHOOL_SUBJECTS_INIT = "attendlix_school_subjects_init";
const KEY_STAFF_ATTENDANCE = "attendlix_staff_attendance";
const KEY_NOTIFICATIONS = "attendlix_notifications";
const KEY_STUDENT_REPORTS = "attendlix_student_reports";
const KEY_DELETED_SEED_IDS = "attendlix_deleted_seed_ids";
const KEY_READ_RECEIPTS = "attendlix_item_read_receipts";
const KEY_P0_STORE_VERSION = "attendlix_p0_store_v1";
const CURRENT_P0_STORE_VERSION = "2026-12-20-p1-2";
const LEGACY_QA_JUNK_IDS = new Set([
  "ann-i4hi6b6",
  "msg-yfufzvm",
  "msg-0j4zox3",
  "msg-yvgd717",
  "799e42c7-61da-4d7c-a09c-7df8188caadd",
]);

// Default Seed Schools
const SEED_SCHOOL_ID = "school-beacon-001";
const SEED_SCHOOLS: School[] = [
  {
    id: SEED_SCHOOL_ID,
    name: "Beacon Grammar School",
    principal_name: "Dr. Asim Farooq",
    city: "Lahore",
    phone: "0300-4567890",
    email: "beacon.lahore@attendlix.com",
    address: "Plot 42-B, Main Boulevard, Gulberg III, Lahore, Pakistan",
    status: "ACTIVE",
    plan: "STANDARD",
    student_count: 28,
    mrr_pkr: 35000,
    trial_days_left: 0,
    start_time: "08:00 AM",
    end_time: "02:00 PM",
    late_cutoff: "08:15 AM",
    quiet_hours_start: "08:00 PM",
    quiet_hours_end: "07:00 AM",
    late_fee_amount: 200,
    rules_and_policies: "1. Minimum 80% attendance required for examination eligibility.\n2. School gates close promptly at 08:15 AM.\n3. Student uniforms must conform to institutional dress code.\n4. Parent visits allowed during designated office hours (10:00 AM – 12:00 PM).",
    bank_name: "Meezan Bank Limited",
    bank_account_title: "Beacon Grammar School System",
    bank_account_number: "PK64MEZN0001020304050607",
    easypaisa_title: "Beacon Grammar School",
    easypaisa_number: "03004567890",
    jazzcash_title: "Beacon Grammar School",
    jazzcash_number: "03004567890",
    created_at: new Date().toISOString(),
  },
  {
    id: "sch-allied-002",
    name: "Allied Grammar Campus",
    city: "Karachi",
    phone: "0321-9876543",
    email: "allied.khi@attendlix.com",
    status: "ACTIVE",
    plan: "PREMIUM",
    student_count: 280,
    mrr_pkr: 55000,
    trial_days_left: 0,
    bank_name: "Habib Bank Limited (HBL)",
    bank_account_title: "Allied Grammar Campus Karachi",
    bank_account_number: "PK36HABB0012345678901234",
    easypaisa_title: "Allied Grammar",
    easypaisa_number: "03219876543",
    jazzcash_title: "Allied Grammar",
    jazzcash_number: "03219876543",
    created_at: new Date(Date.now() - 86400000 * 30).toISOString(),
  },
  {
    id: "sch-city-003",
    name: "The City Model Academy",
    city: "Rawalpindi",
    phone: "0333-1122334",
    email: "city.rwp@attendlix.com",
    status: "TRIAL",
    plan: "TRIAL",
    student_count: 94,
    mrr_pkr: 0,
    trial_days_left: 6,
    bank_name: "Bank Alfalah",
    bank_account_title: "The City Model Academy RWP",
    bank_account_number: "PK40ALFH0055112233445566",
    easypaisa_title: "City Model Academy",
    easypaisa_number: "03331122334",
    jazzcash_title: "City Model Academy",
    jazzcash_number: "03331122334",
    created_at: new Date(Date.now() - 86400000 * 8).toISOString(),
  },
  {
    id: "sch-army-004",
    name: "Army Public Model School",
    city: "Peshawar",
    phone: "0345-7788990",
    email: "aps.psw@attendlix.com",
    status: "SUSPENDED",
    plan: "PREMIUM",
    student_count: 420,
    mrr_pkr: 70000,
    trial_days_left: 0,
    bank_name: "Askari Bank",
    bank_account_title: "Army Public Model School Peshawar",
    bank_account_number: "PK12ASKB0099887766554433",
    easypaisa_title: "Army Public School",
    easypaisa_number: "03457788990",
    jazzcash_title: "Army Public School",
    jazzcash_number: "03457788990",
    created_at: new Date(Date.now() - 86400000 * 60).toISOString(),
  },
];
const SEED_SCHOOL = SEED_SCHOOLS[0];

// Seed Users
export const SEED_SUPER_ADMIN_USER: User = {
  id: "usr-superadmin-01",
  school_id: "global",
  name: "Platform Super Admin (Me)",
  identifier: "superadmin@attendlix.com",
  phone: "0300-0000000",
  email: "superadmin@attendlix.com",
  role: "SUPER_ADMIN",
  status: "ACTIVE",
  tempPassword: "admin",
  created_at: new Date().toISOString(),
};

export const SEED_PRINCIPAL_USER: User = {
  id: "usr-principal-01",
  school_id: SEED_SCHOOL_ID,
  name: "Dr. Asim Farooq (Principal)",
  identifier: "principal@beacon.edu.pk",
  phone: "0300-4567890",
  email: "principal@beacon.edu.pk",
  role: "PRINCIPAL",
  status: "ACTIVE",
  tempPassword: "admin",
  created_at: new Date().toISOString(),
};

export const SEED_ALLIED_PRINCIPAL: User = {
  id: "usr-principal-allied-02",
  school_id: "sch-allied-002",
  name: "Mr. Tariq Mansoor (Principal)",
  identifier: "principal@allied.edu.pk",
  phone: "0321-9876543",
  email: "allied.khi@attendlix.com",
  role: "PRINCIPAL",
  status: "ACTIVE",
  tempPassword: "admin",
  created_at: new Date().toISOString(),
};

export const SEED_CITY_PRINCIPAL: User = {
  id: "usr-principal-city-03",
  school_id: "sch-city-003",
  name: "Dr. Shahida Parveen (Principal)",
  identifier: "principal@city.edu.pk",
  phone: "0333-1122334",
  email: "city.rwp@attendlix.com",
  role: "PRINCIPAL",
  status: "ACTIVE",
  tempPassword: "admin",
  created_at: new Date().toISOString(),
};

export const SEED_ARMY_PRINCIPAL: User = {
  id: "usr-principal-army-04",
  school_id: "sch-army-004",
  name: "Brig. (R) Khalid Zaman (Principal)",
  identifier: "principal@aps.edu.pk",
  phone: "0345-7788990",
  email: "aps.psw@attendlix.com",
  role: "PRINCIPAL",
  status: "ACTIVE",
  tempPassword: "admin",
  created_at: new Date().toISOString(),
};

const SEED_USERS: User[] = [
  SEED_SUPER_ADMIN_USER,
  SEED_PRINCIPAL_USER,
  SEED_ALLIED_PRINCIPAL,
  SEED_CITY_PRINCIPAL,
  SEED_ARMY_PRINCIPAL,
  {
    id: "usr-teacher-01",
    school_id: SEED_SCHOOL_ID,
    name: "Ms. Sadia Tariq",
    identifier: "TCH-101",
    phone: "0321-7654321",
    email: "sadia.tariq@beacon.edu.pk",
    role: "TEACHER",
    status: "ACTIVE",
    tempPassword: "pass-teacher",
    created_at: new Date().toISOString(),
  },
  {
    id: "usr-teacher-02",
    school_id: SEED_SCHOOL_ID,
    name: "Sir Kamran",
    identifier: "TCH-102",
    phone: "0301-2233445",
    email: "kamran.science@beacon.edu.pk",
    role: "TEACHER",
    status: "ACTIVE",
    tempPassword: "pass-teacher",
    created_at: new Date().toISOString(),
  },
  {
    id: "usr-teacher-03",
    school_id: SEED_SCHOOL_ID,
    name: "Ms. Nida",
    identifier: "TCH-103",
    phone: "0332-4455667",
    email: "nida.english@beacon.edu.pk",
    role: "TEACHER",
    status: "ACTIVE",
    tempPassword: "pass-teacher",
    created_at: new Date().toISOString(),
  },
  {
    id: "usr-teacher-04",
    school_id: SEED_SCHOOL_ID,
    name: "Sir Bilal",
    identifier: "TCH-104",
    phone: "0345-6677889",
    email: "bilal.physics@beacon.edu.pk",
    role: "TEACHER",
    status: "ACTIVE",
    tempPassword: "pass-teacher",
    created_at: new Date().toISOString(),
  },
  {
    id: "usr-teacher-05",
    school_id: SEED_SCHOOL_ID,
    name: "Ms. Zainab Qureshi",
    identifier: "TCH-105",
    phone: "0313-5566778",
    email: "zainab.primary@beacon.edu.pk",
    role: "TEACHER",
    status: "ACTIVE",
    tempPassword: "pass-teacher",
    created_at: new Date().toISOString(),
  },
  {
    id: "usr-teacher-06",
    school_id: SEED_SCHOOL_ID,
    name: "Sir Usman Ghani",
    identifier: "TCH-106",
    phone: "0305-9988112",
    email: "usman.social@beacon.edu.pk",
    role: "TEACHER",
    status: "ACTIVE",
    tempPassword: "pass-teacher",
    created_at: new Date().toISOString(),
  },
  {
    id: "usr-accountant-01",
    school_id: SEED_SCHOOL_ID,
    name: "Tariq Mahmood",
    identifier: "ACC-201",
    phone: "0333-9876543",
    email: "tariq.accounts@beacon.edu.pk",
    role: "ACCOUNTANT",
    status: "ACTIVE",
    tempPassword: "pass-accounts",
    created_at: new Date().toISOString(),
  },
  {
    id: "usr-parent-01",
    school_id: SEED_SCHOOL_ID,
    name: "Mohammad Naveed (Parent)",
    identifier: "STD-2026-001",
    phone: "0300-1122334",
    email: "naveed.parent@gmail.com",
    role: "STUDENT_PARENT",
    status: "ACTIVE",
    tempPassword: "pass-parent",
    created_at: new Date().toISOString(),
  },
  {
    id: "usr-parent-02",
    school_id: SEED_SCHOOL_ID,
    name: "Noor Mohammad (Parent)",
    identifier: "STD-2026-002",
    phone: "0322-9988776",
    email: "noor.parent@gmail.com",
    role: "STUDENT_PARENT",
    status: "ACTIVE",
    tempPassword: "pass-parent",
    created_at: new Date().toISOString(),
  },
];

// Seed Classes (student counts aligned with active enrolled SEED_STUDENTS)
const SEED_CLASSES: SchoolClass[] = [
  { id: "cls-01", school_id: SEED_SCHOOL_ID, name: "Grade 8", section: "A", student_count: 6, class_teacher_name: "Ms. Sadia Tariq", created_at: new Date().toISOString() },
  { id: "cls-02", school_id: SEED_SCHOOL_ID, name: "Grade 8", section: "B", student_count: 5, class_teacher_name: "Sir Kamran", created_at: new Date().toISOString() },
  { id: "cls-03", school_id: SEED_SCHOOL_ID, name: "Grade 9 (Science)", section: "A", student_count: 5, class_teacher_name: "Ms. Nida", created_at: new Date().toISOString() },
  { id: "cls-04", school_id: SEED_SCHOOL_ID, name: "Matric Part 2", section: "Green", student_count: 4, class_teacher_name: "Sir Bilal", created_at: new Date().toISOString() },
  { id: "cls-05", school_id: SEED_SCHOOL_ID, name: "Grade 1", section: "A", student_count: 4, class_teacher_name: "Ms. Zainab Qureshi", created_at: new Date().toISOString() },
  { id: "cls-06", school_id: SEED_SCHOOL_ID, name: "Grade 5", section: "A", student_count: 4, class_teacher_name: "Sir Usman Ghani", created_at: new Date().toISOString() },
];

// Seed Students (28 Realistic Pakistani Students across 6 Classes)
const SEED_STUDENTS: Student[] = [
  // Class cls-01: Grade 8 - A (Class Teacher: Ms. Sadia Tariq)
  {
    id: "std-01",
    school_id: SEED_SCHOOL_ID,
    class_id: "cls-01",
    class_name: "Grade 8",
    section: "A",
    name: "Hamza Naveed",
    roll_no: "01",
    parent_whatsapp: "0300-1122334",
    student_id: "STD-2026-001",
    temp_password: "pass-parent",
    status: "ACTIVE",
    monthly_fee: 4500,
    created_at: new Date().toISOString(),
  },
  {
    id: "std-02",
    school_id: SEED_SCHOOL_ID,
    class_id: "cls-01",
    class_name: "Grade 8",
    section: "A",
    name: "Ayesha Noor",
    roll_no: "02",
    parent_whatsapp: "0322-9988776",
    student_id: "STD-2026-002",
    temp_password: "pass-parent",
    status: "ACTIVE",
    monthly_fee: 3800,
    created_at: new Date().toISOString(),
  },
  {
    id: "std-03",
    school_id: SEED_SCHOOL_ID,
    class_id: "cls-01",
    class_name: "Grade 8",
    section: "A",
    name: "Bilal Zubair",
    roll_no: "03",
    parent_whatsapp: "0345-5544332",
    student_id: "STD-2026-003",
    temp_password: "pass-parent",
    status: "ACTIVE",
    monthly_fee: 5000,
    created_at: new Date().toISOString(),
  },
  {
    id: "std-04",
    school_id: SEED_SCHOOL_ID,
    class_id: "cls-01",
    class_name: "Grade 8",
    section: "A",
    name: "Maryam Khan",
    roll_no: "04",
    parent_whatsapp: "0301-7788991",
    student_id: "STD-2026-004",
    temp_password: "pass-parent",
    status: "ACTIVE",
    monthly_fee: 4500,
    created_at: new Date().toISOString(),
  },
  {
    id: "std-05",
    school_id: SEED_SCHOOL_ID,
    class_id: "cls-01",
    class_name: "Grade 8",
    section: "A",
    name: "Daniyal Tariq",
    roll_no: "05",
    parent_whatsapp: "0333-4455661",
    student_id: "STD-2026-005",
    temp_password: "pass-parent",
    status: "ACTIVE",
    monthly_fee: 4500,
    created_at: new Date().toISOString(),
  },
  {
    id: "std-06",
    school_id: SEED_SCHOOL_ID,
    class_id: "cls-01",
    class_name: "Grade 8",
    section: "A",
    name: "Hania Faisal",
    roll_no: "06",
    parent_whatsapp: "0321-8899002",
    student_id: "STD-2026-006",
    temp_password: "pass-parent",
    status: "ACTIVE",
    monthly_fee: 4200,
    created_at: new Date().toISOString(),
  },

  // Class cls-02: Grade 8 - B (Class Teacher: Sir Kamran)
  {
    id: "std-07",
    school_id: SEED_SCHOOL_ID,
    class_id: "cls-02",
    class_name: "Grade 8",
    section: "B",
    name: "Saad Farooq",
    roll_no: "01",
    parent_whatsapp: "0302-3344556",
    student_id: "STD-2026-007",
    temp_password: "pass-parent",
    status: "ACTIVE",
    monthly_fee: 4500,
    created_at: new Date().toISOString(),
  },
  {
    id: "std-08",
    school_id: SEED_SCHOOL_ID,
    class_id: "cls-02",
    class_name: "Grade 8",
    section: "B",
    name: "Zoya Rehman",
    roll_no: "02",
    parent_whatsapp: "0315-6677889",
    student_id: "STD-2026-008",
    temp_password: "pass-parent",
    status: "ACTIVE",
    monthly_fee: 4500,
    created_at: new Date().toISOString(),
  },
  {
    id: "std-09",
    school_id: SEED_SCHOOL_ID,
    class_id: "cls-02",
    class_name: "Grade 8",
    section: "B",
    name: "Abdullah Shafiq",
    roll_no: "03",
    parent_whatsapp: "0346-7788990",
    student_id: "STD-2026-009",
    temp_password: "pass-parent",
    status: "ACTIVE",
    monthly_fee: 4000,
    created_at: new Date().toISOString(),
  },
  {
    id: "std-10",
    school_id: SEED_SCHOOL_ID,
    class_id: "cls-02",
    class_name: "Grade 8",
    section: "B",
    name: "Fatima Zahra",
    roll_no: "04",
    parent_whatsapp: "0334-1122335",
    student_id: "STD-2026-010",
    temp_password: "pass-parent",
    status: "ACTIVE",
    monthly_fee: 4500,
    created_at: new Date().toISOString(),
  },
  {
    id: "std-11",
    school_id: SEED_SCHOOL_ID,
    class_id: "cls-02",
    class_name: "Grade 8",
    section: "B",
    name: "Umar Daraz",
    roll_no: "05",
    parent_whatsapp: "0307-5544331",
    student_id: "STD-2026-011",
    temp_password: "pass-parent",
    status: "ACTIVE",
    monthly_fee: 4500,
    created_at: new Date().toISOString(),
  },

  // Class cls-03: Grade 9 (Science) - A (Class Teacher: Ms. Nida)
  {
    id: "std-12",
    school_id: SEED_SCHOOL_ID,
    class_id: "cls-03",
    class_name: "Grade 9 (Science)",
    section: "A",
    name: "Zainab Fatima",
    roll_no: "01",
    parent_whatsapp: "0312-3344556",
    student_id: "STD-2026-012",
    temp_password: "pass-parent",
    status: "ACTIVE",
    monthly_fee: 3200,
    created_at: new Date().toISOString(),
  },
  {
    id: "std-13",
    school_id: SEED_SCHOOL_ID,
    class_id: "cls-03",
    class_name: "Grade 9 (Science)",
    section: "A",
    name: "Ali Raza",
    roll_no: "02",
    parent_whatsapp: "0303-9988771",
    student_id: "STD-2026-013",
    temp_password: "pass-parent",
    status: "ACTIVE",
    monthly_fee: 5500,
    created_at: new Date().toISOString(),
  },
  {
    id: "std-14",
    school_id: SEED_SCHOOL_ID,
    class_id: "cls-03",
    class_name: "Grade 9 (Science)",
    section: "A",
    name: "Mahnoor Aslam",
    roll_no: "03",
    parent_whatsapp: "0323-4455667",
    student_id: "STD-2026-014",
    temp_password: "pass-parent",
    status: "ACTIVE",
    monthly_fee: 5500,
    created_at: new Date().toISOString(),
  },
  {
    id: "std-15",
    school_id: SEED_SCHOOL_ID,
    class_id: "cls-03",
    class_name: "Grade 9 (Science)",
    section: "A",
    name: "Shahzaib Hassan",
    roll_no: "04",
    parent_whatsapp: "0344-1122338",
    student_id: "STD-2026-015",
    temp_password: "pass-parent",
    status: "ACTIVE",
    monthly_fee: 5000,
    created_at: new Date().toISOString(),
  },
  {
    id: "std-16",
    school_id: SEED_SCHOOL_ID,
    class_id: "cls-03",
    class_name: "Grade 9 (Science)",
    section: "A",
    name: "Eshal Waqas",
    roll_no: "05",
    parent_whatsapp: "0331-8899003",
    student_id: "STD-2026-016",
    temp_password: "pass-parent",
    status: "ACTIVE",
    monthly_fee: 5500,
    created_at: new Date().toISOString(),
  },

  // Class cls-04: Matric Part 2 - Green (Class Teacher: Sir Bilal)
  {
    id: "std-17",
    school_id: SEED_SCHOOL_ID,
    class_id: "cls-04",
    class_name: "Matric Part 2",
    section: "Green",
    name: "Usman Khalid",
    roll_no: "01",
    parent_whatsapp: "0308-2233445",
    student_id: "STD-2026-017",
    temp_password: "pass-parent",
    status: "ACTIVE",
    monthly_fee: 6000,
    created_at: new Date().toISOString(),
  },
  {
    id: "std-18",
    school_id: SEED_SCHOOL_ID,
    class_id: "cls-04",
    class_name: "Matric Part 2",
    section: "Green",
    name: "Khadija Bibi",
    roll_no: "02",
    parent_whatsapp: "0320-5566778",
    student_id: "STD-2026-018",
    temp_password: "pass-parent",
    status: "ACTIVE",
    monthly_fee: 6000,
    created_at: new Date().toISOString(),
  },
  {
    id: "std-19",
    school_id: SEED_SCHOOL_ID,
    class_id: "cls-04",
    class_name: "Matric Part 2",
    section: "Green",
    name: "Mohsin Javed",
    roll_no: "03",
    parent_whatsapp: "0340-9988112",
    student_id: "STD-2026-019",
    temp_password: "pass-parent",
    status: "ACTIVE",
    monthly_fee: 5500,
    created_at: new Date().toISOString(),
  },
  {
    id: "std-20",
    school_id: SEED_SCHOOL_ID,
    class_id: "cls-04",
    class_name: "Matric Part 2",
    section: "Green",
    name: "Alishba Naeem",
    roll_no: "04",
    parent_whatsapp: "0316-7788993",
    student_id: "STD-2026-020",
    temp_password: "pass-parent",
    status: "ACTIVE",
    monthly_fee: 6000,
    created_at: new Date().toISOString(),
  },

  // Class cls-05: Grade 1 - A (Class Teacher: Ms. Zainab Qureshi)
  {
    id: "std-21",
    school_id: SEED_SCHOOL_ID,
    class_id: "cls-05",
    class_name: "Grade 1",
    section: "A",
    name: "Rayan Ahmed",
    roll_no: "01",
    parent_whatsapp: "0300-9876541",
    student_id: "STD-2026-021",
    temp_password: "pass-parent",
    status: "ACTIVE",
    monthly_fee: 3500,
    created_at: new Date().toISOString(),
  },
  {
    id: "std-22",
    school_id: SEED_SCHOOL_ID,
    class_id: "cls-05",
    class_name: "Grade 1",
    section: "A",
    name: "Anaya Imran",
    roll_no: "02",
    parent_whatsapp: "0324-1122339",
    student_id: "STD-2026-022",
    temp_password: "pass-parent",
    status: "ACTIVE",
    monthly_fee: 3500,
    created_at: new Date().toISOString(),
  },
  {
    id: "std-23",
    school_id: SEED_SCHOOL_ID,
    class_id: "cls-05",
    class_name: "Grade 1",
    section: "A",
    name: "Musa Bilal",
    roll_no: "03",
    parent_whatsapp: "0347-8899004",
    student_id: "STD-2026-023",
    temp_password: "pass-parent",
    status: "ACTIVE",
    monthly_fee: 3500,
    created_at: new Date().toISOString(),
  },
  {
    id: "std-24",
    school_id: SEED_SCHOOL_ID,
    class_id: "cls-05",
    class_name: "Grade 1",
    section: "A",
    name: "Meerab Shah",
    roll_no: "04",
    parent_whatsapp: "0335-4455662",
    student_id: "STD-2026-024",
    temp_password: "pass-parent",
    status: "ACTIVE",
    monthly_fee: 3200,
    created_at: new Date().toISOString(),
  },

  // Class cls-06: Grade 5 - A (Class Teacher: Sir Usman Ghani)
  {
    id: "std-25",
    school_id: SEED_SCHOOL_ID,
    class_id: "cls-06",
    class_name: "Grade 5",
    section: "A",
    name: "Huzaifa Nadeem",
    roll_no: "01",
    parent_whatsapp: "0306-6677881",
    student_id: "STD-2026-025",
    temp_password: "pass-parent",
    status: "ACTIVE",
    monthly_fee: 4000,
    created_at: new Date().toISOString(),
  },
  {
    id: "std-26",
    school_id: SEED_SCHOOL_ID,
    class_id: "cls-06",
    class_name: "Grade 5",
    section: "A",
    name: "Rameen Kashif",
    roll_no: "02",
    parent_whatsapp: "0325-3344557",
    student_id: "STD-2026-026",
    temp_password: "pass-parent",
    status: "ACTIVE",
    monthly_fee: 4000,
    created_at: new Date().toISOString(),
  },
  {
    id: "std-27",
    school_id: SEED_SCHOOL_ID,
    class_id: "cls-06",
    class_name: "Grade 5",
    section: "A",
    name: "Azan Munir",
    roll_no: "03",
    parent_whatsapp: "0341-7788994",
    student_id: "STD-2026-027",
    temp_password: "pass-parent",
    status: "ACTIVE",
    monthly_fee: 4000,
    created_at: new Date().toISOString(),
  },
  {
    id: "std-28",
    school_id: SEED_SCHOOL_ID,
    class_id: "cls-06",
    class_name: "Grade 5",
    section: "A",
    name: "Dua Fatima",
    roll_no: "04",
    parent_whatsapp: "0317-5566779",
    student_id: "STD-2026-028",
    temp_password: "pass-parent",
    status: "ACTIVE",
    monthly_fee: 3800,
    created_at: new Date().toISOString(),
  },
];

// Seed Announcements
const SEED_ANNOUNCEMENTS: Announcement[] = [
  {
    id: "ann-01",
    school_id: SEED_SCHOOL_ID,
    title: "Winter Timings Notification",
    content: "Mohtaram Parents & Staff, Winter campus timings remain 08:00 AM to 02:00 PM (Assembly 07:45 AM – 08:00 AM). Students are advised to wear warm school sweaters.",
    audience: "ALL",
    priority: "NORMAL",
    whatsapp_fallback_sent: true,
    recipients_count: 35,
    created_at: new Date(Date.now() - 86400000 * 5).toISOString(),
  },
  {
    id: "ann-02",
    school_id: SEED_SCHOOL_ID,
    title: "Mid-Term Examination Datesheet",
    content: "The mid-term exams will commence from December 5th. Complete syllabus is shared on parent portals.",
    audience: "PARENTS",
    priority: "IMPORTANT",
    whatsapp_fallback_sent: true,
    recipients_count: 28,
    created_at: new Date(Date.now() - 86400000 * 2).toISOString(),
  },
  {
    id: "ann-03",
    school_id: SEED_SCHOOL_ID,
    title: "Smog Alert & Campus Closure",
    content: "Due to hazardous air quality index (AQI) in Lahore, the campus will remain closed on Friday as per government notification. Classes will proceed online.",
    audience: "ALL",
    priority: "URGENT",
    whatsapp_fallback_sent: true,
    recipients_count: 35,
    created_at: new Date().toISOString(),
  },
  {
    id: "ann-04",
    school_id: SEED_SCHOOL_ID,
    title: "Faculty Evaluation & Curriculum Review",
    content: "All teaching staff must submit term progress logs by Thursday 02:00 PM for the upcoming academic audit.",
    audience: "STAFF",
    priority: "IMPORTANT",
    whatsapp_fallback_sent: true,
    recipients_count: 7,
    created_at: new Date(Date.now() - 86400000 * 1).toISOString(),
  },
];

// Seed Timetables
const SEED_TIMETABLES: TimetableSlot[] = [
  // Monday - cls-01 (Grade 8 - A) — 08:00 AM to 02:00 PM matching school timings
  { id: "tt-01", school_id: SEED_SCHOOL_ID, class_id: "cls-01", class_name: "Grade 8", section: "A", teacher_id: "usr-teacher-01", teacher_name: "Ms. Sadia Tariq", day_of_week: "MON", start_time: "08:00", end_time: "08:45", subject: "Mathematics" },
  { id: "tt-02", school_id: SEED_SCHOOL_ID, class_id: "cls-01", class_name: "Grade 8", section: "A", teacher_id: "usr-teacher-03", teacher_name: "Ms. Nida", day_of_week: "MON", start_time: "08:45", end_time: "09:30", subject: "English" },
  { id: "tt-03", school_id: SEED_SCHOOL_ID, class_id: "cls-01", class_name: "Grade 8", section: "A", teacher_id: "usr-teacher-02", teacher_name: "Sir Kamran", day_of_week: "MON", start_time: "09:30", end_time: "10:15", subject: "General Science" },
  { id: "tt-04", school_id: SEED_SCHOOL_ID, class_id: "cls-01", class_name: "Grade 8", section: "A", teacher_id: "usr-teacher-01", teacher_name: "Ms. Sadia Tariq", day_of_week: "MON", start_time: "10:45", end_time: "11:30", subject: "Urdu" },
  { id: "tt-05", school_id: SEED_SCHOOL_ID, class_id: "cls-01", class_name: "Grade 8", section: "A", teacher_id: "usr-teacher-02", teacher_name: "Sir Kamran", day_of_week: "MON", start_time: "11:30", end_time: "12:15", subject: "Islamiyat" },
  { id: "tt-05b", school_id: SEED_SCHOOL_ID, class_id: "cls-01", class_name: "Grade 8", section: "A", teacher_id: "usr-teacher-02", teacher_name: "Sir Kamran", day_of_week: "MON", start_time: "12:15", end_time: "13:00", subject: "Computer Science" },
  { id: "tt-05c", school_id: SEED_SCHOOL_ID, class_id: "cls-01", class_name: "Grade 8", section: "A", teacher_id: "usr-teacher-03", teacher_name: "Ms. Nida", day_of_week: "MON", start_time: "13:00", end_time: "14:00", subject: "Pak Studies" },

  // Tuesday - cls-01
  { id: "tt-06", school_id: SEED_SCHOOL_ID, class_id: "cls-01", class_name: "Grade 8", section: "A", teacher_id: "usr-teacher-03", teacher_name: "Ms. Nida", day_of_week: "TUE", start_time: "08:00", end_time: "08:45", subject: "English" },
  { id: "tt-07", school_id: SEED_SCHOOL_ID, class_id: "cls-01", class_name: "Grade 8", section: "A", teacher_id: "usr-teacher-01", teacher_name: "Ms. Sadia Tariq", day_of_week: "TUE", start_time: "08:45", end_time: "09:30", subject: "Mathematics" },
  { id: "tt-08", school_id: SEED_SCHOOL_ID, class_id: "cls-01", class_name: "Grade 8", section: "A", teacher_id: "usr-teacher-02", teacher_name: "Sir Kamran", day_of_week: "TUE", start_time: "09:30", end_time: "10:15", subject: "Computer Science" },
  { id: "tt-09", school_id: SEED_SCHOOL_ID, class_id: "cls-01", class_name: "Grade 8", section: "A", teacher_id: "usr-teacher-01", teacher_name: "Ms. Sadia Tariq", day_of_week: "TUE", start_time: "10:45", end_time: "11:30", subject: "Urdu" },
  { id: "tt-09b", school_id: SEED_SCHOOL_ID, class_id: "cls-01", class_name: "Grade 8", section: "A", teacher_id: "usr-teacher-02", teacher_name: "Sir Kamran", day_of_week: "TUE", start_time: "11:30", end_time: "12:15", subject: "General Science" },
  { id: "tt-09c", school_id: SEED_SCHOOL_ID, class_id: "cls-01", class_name: "Grade 8", section: "A", teacher_id: "usr-teacher-02", teacher_name: "Sir Kamran", day_of_week: "TUE", start_time: "12:15", end_time: "13:00", subject: "Islamiyat" },
  { id: "tt-09d", school_id: SEED_SCHOOL_ID, class_id: "cls-01", class_name: "Grade 8", section: "A", teacher_id: "usr-teacher-03", teacher_name: "Ms. Nida", day_of_week: "TUE", start_time: "13:00", end_time: "14:00", subject: "Library / Reading" },

  // Wednesday - cls-01
  { id: "tt-10", school_id: SEED_SCHOOL_ID, class_id: "cls-01", class_name: "Grade 8", section: "A", teacher_id: "usr-teacher-01", teacher_name: "Ms. Sadia Tariq", day_of_week: "WED", start_time: "08:00", end_time: "08:45", subject: "Mathematics" },
  { id: "tt-11", school_id: SEED_SCHOOL_ID, class_id: "cls-01", class_name: "Grade 8", section: "A", teacher_id: "usr-teacher-02", teacher_name: "Sir Kamran", day_of_week: "WED", start_time: "08:45", end_time: "09:30", subject: "General Science" },
  { id: "tt-12", school_id: SEED_SCHOOL_ID, class_id: "cls-01", class_name: "Grade 8", section: "A", teacher_id: "usr-teacher-03", teacher_name: "Ms. Nida", day_of_week: "WED", start_time: "09:30", end_time: "10:15", subject: "English" },
  { id: "tt-13", school_id: SEED_SCHOOL_ID, class_id: "cls-01", class_name: "Grade 8", section: "A", teacher_id: "usr-teacher-03", teacher_name: "Ms. Nida", day_of_week: "WED", start_time: "10:45", end_time: "11:30", subject: "Pak Studies" },
  { id: "tt-13b", school_id: SEED_SCHOOL_ID, class_id: "cls-01", class_name: "Grade 8", section: "A", teacher_id: "usr-teacher-01", teacher_name: "Ms. Sadia Tariq", day_of_week: "WED", start_time: "11:30", end_time: "12:15", subject: "Urdu" },
  { id: "tt-13c", school_id: SEED_SCHOOL_ID, class_id: "cls-01", class_name: "Grade 8", section: "A", teacher_id: "usr-teacher-02", teacher_name: "Sir Kamran", day_of_week: "WED", start_time: "12:15", end_time: "13:00", subject: "Computer Science" },
  { id: "tt-13d", school_id: SEED_SCHOOL_ID, class_id: "cls-01", class_name: "Grade 8", section: "A", teacher_id: "usr-teacher-02", teacher_name: "Sir Kamran", day_of_week: "WED", start_time: "13:00", end_time: "14:00", subject: "Islamiyat" },

  // Thursday - cls-01
  { id: "tt-14", school_id: SEED_SCHOOL_ID, class_id: "cls-01", class_name: "Grade 8", section: "A", teacher_id: "usr-teacher-02", teacher_name: "Sir Kamran", day_of_week: "THU", start_time: "08:00", end_time: "08:45", subject: "General Science" },
  { id: "tt-15", school_id: SEED_SCHOOL_ID, class_id: "cls-01", class_name: "Grade 8", section: "A", teacher_id: "usr-teacher-01", teacher_name: "Ms. Sadia Tariq", day_of_week: "THU", start_time: "08:45", end_time: "09:30", subject: "Mathematics" },
  { id: "tt-16", school_id: SEED_SCHOOL_ID, class_id: "cls-01", class_name: "Grade 8", section: "A", teacher_id: "usr-teacher-01", teacher_name: "Ms. Sadia Tariq", day_of_week: "THU", start_time: "09:30", end_time: "10:15", subject: "Urdu" },
  { id: "tt-17", school_id: SEED_SCHOOL_ID, class_id: "cls-01", class_name: "Grade 8", section: "A", teacher_id: "usr-teacher-03", teacher_name: "Ms. Nida", day_of_week: "THU", start_time: "10:45", end_time: "11:30", subject: "English" },
  { id: "tt-17b", school_id: SEED_SCHOOL_ID, class_id: "cls-01", class_name: "Grade 8", section: "A", teacher_id: "usr-teacher-02", teacher_name: "Sir Kamran", day_of_week: "THU", start_time: "11:30", end_time: "12:15", subject: "Computer Science" },
  { id: "tt-17c", school_id: SEED_SCHOOL_ID, class_id: "cls-01", class_name: "Grade 8", section: "A", teacher_id: "usr-teacher-03", teacher_name: "Ms. Nida", day_of_week: "THU", start_time: "12:15", end_time: "13:00", subject: "Pak Studies" },
  { id: "tt-17d", school_id: SEED_SCHOOL_ID, class_id: "cls-01", class_name: "Grade 8", section: "A", teacher_id: "usr-teacher-02", teacher_name: "Sir Kamran", day_of_week: "THU", start_time: "13:00", end_time: "14:00", subject: "Islamiyat" },

  // Friday - cls-01
  { id: "tt-18", school_id: SEED_SCHOOL_ID, class_id: "cls-01", class_name: "Grade 8", section: "A", teacher_id: "usr-teacher-01", teacher_name: "Ms. Sadia Tariq", day_of_week: "FRI", start_time: "08:00", end_time: "08:45", subject: "Mathematics" },
  { id: "tt-19", school_id: SEED_SCHOOL_ID, class_id: "cls-01", class_name: "Grade 8", section: "A", teacher_id: "usr-teacher-03", teacher_name: "Ms. Nida", day_of_week: "FRI", start_time: "08:45", end_time: "09:30", subject: "English" },
  { id: "tt-20", school_id: SEED_SCHOOL_ID, class_id: "cls-01", class_name: "Grade 8", section: "A", teacher_id: "usr-teacher-02", teacher_name: "Sir Kamran", day_of_week: "FRI", start_time: "09:30", end_time: "10:15", subject: "Islamiyat" },
  { id: "tt-21", school_id: SEED_SCHOOL_ID, class_id: "cls-01", class_name: "Grade 8", section: "A", teacher_id: "usr-teacher-01", teacher_name: "Ms. Sadia Tariq", day_of_week: "FRI", start_time: "10:45", end_time: "11:30", subject: "Urdu" },
  { id: "tt-21b", school_id: SEED_SCHOOL_ID, class_id: "cls-01", class_name: "Grade 8", section: "A", teacher_id: "usr-teacher-02", teacher_name: "Sir Kamran", day_of_week: "FRI", start_time: "11:30", end_time: "12:15", subject: "General Science" },
  { id: "tt-21c", school_id: SEED_SCHOOL_ID, class_id: "cls-01", class_name: "Grade 8", section: "A", teacher_id: "usr-teacher-03", teacher_name: "Ms. Nida", day_of_week: "FRI", start_time: "12:15", end_time: "13:00", subject: "Pak Studies" },
  { id: "tt-21d", school_id: SEED_SCHOOL_ID, class_id: "cls-01", class_name: "Grade 8", section: "A", teacher_id: "usr-teacher-03", teacher_name: "Ms. Nida", day_of_week: "FRI", start_time: "13:00", end_time: "14:00", subject: "Library / Reading" },

  // Saturday - cls-01
  { id: "tt-22", school_id: SEED_SCHOOL_ID, class_id: "cls-01", class_name: "Grade 8", section: "A", teacher_id: "usr-teacher-02", teacher_name: "Sir Kamran", day_of_week: "SAT", start_time: "08:00", end_time: "08:45", subject: "Computer Science" },
  { id: "tt-23", school_id: SEED_SCHOOL_ID, class_id: "cls-01", class_name: "Grade 8", section: "A", teacher_id: "usr-teacher-01", teacher_name: "Ms. Sadia Tariq", day_of_week: "SAT", start_time: "08:45", end_time: "09:30", subject: "Mathematics" },
  { id: "tt-24", school_id: SEED_SCHOOL_ID, class_id: "cls-01", class_name: "Grade 8", section: "A", teacher_id: "usr-teacher-03", teacher_name: "Ms. Nida", day_of_week: "SAT", start_time: "09:30", end_time: "10:15", subject: "Library / Reading" },
  { id: "tt-24b", school_id: SEED_SCHOOL_ID, class_id: "cls-01", class_name: "Grade 8", section: "A", teacher_id: "usr-teacher-01", teacher_name: "Ms. Sadia Tariq", day_of_week: "SAT", start_time: "10:45", end_time: "11:30", subject: "Urdu" },
  { id: "tt-24c", school_id: SEED_SCHOOL_ID, class_id: "cls-01", class_name: "Grade 8", section: "A", teacher_id: "usr-teacher-02", teacher_name: "Sir Kamran", day_of_week: "SAT", start_time: "11:30", end_time: "12:15", subject: "General Science" },
  { id: "tt-24d", school_id: SEED_SCHOOL_ID, class_id: "cls-01", class_name: "Grade 8", section: "A", teacher_id: "usr-teacher-03", teacher_name: "Ms. Nida", day_of_week: "SAT", start_time: "12:15", end_time: "13:00", subject: "English" },
  { id: "tt-24e", school_id: SEED_SCHOOL_ID, class_id: "cls-01", class_name: "Grade 8", section: "A", teacher_id: "usr-teacher-02", teacher_name: "Sir Kamran", day_of_week: "SAT", start_time: "13:00", end_time: "14:00", subject: "Islamiyat" },

  // cls-02 (Grade 8 - B)
  { id: "tt-25", school_id: SEED_SCHOOL_ID, class_id: "cls-02", class_name: "Grade 8", section: "B", teacher_id: "usr-teacher-02", teacher_name: "Sir Kamran", day_of_week: "MON", start_time: "08:00", end_time: "08:45", subject: "General Science" },
  { id: "tt-26", school_id: SEED_SCHOOL_ID, class_id: "cls-02", class_name: "Grade 8", section: "B", teacher_id: "usr-teacher-01", teacher_name: "Ms. Sadia Tariq", day_of_week: "MON", start_time: "08:45", end_time: "09:30", subject: "Mathematics" },
  { id: "tt-27", school_id: SEED_SCHOOL_ID, class_id: "cls-02", class_name: "Grade 8", section: "B", teacher_id: "usr-teacher-03", teacher_name: "Ms. Nida", day_of_week: "MON", start_time: "09:30", end_time: "10:15", subject: "English" },

  // cls-03 (Grade 9 Science - A)
  { id: "tt-28", school_id: SEED_SCHOOL_ID, class_id: "cls-03", class_name: "Grade 9 (Science)", section: "A", teacher_id: "usr-teacher-04", teacher_name: "Sir Bilal", day_of_week: "MON", start_time: "08:00", end_time: "08:45", subject: "Physics" },
  { id: "tt-29", school_id: SEED_SCHOOL_ID, class_id: "cls-03", class_name: "Grade 9 (Science)", section: "A", teacher_id: "usr-teacher-04", teacher_name: "Sir Bilal", day_of_week: "MON", start_time: "08:45", end_time: "09:30", subject: "Chemistry" },
  { id: "tt-30", school_id: SEED_SCHOOL_ID, class_id: "cls-03", class_name: "Grade 9 (Science)", section: "A", teacher_id: "usr-teacher-03", teacher_name: "Ms. Nida", day_of_week: "MON", start_time: "09:30", end_time: "10:15", subject: "English" },
  { id: "tt-31", school_id: SEED_SCHOOL_ID, class_id: "cls-03", class_name: "Grade 9 (Science)", section: "A", teacher_id: "usr-teacher-01", teacher_name: "Ms. Sadia Tariq", day_of_week: "MON", start_time: "10:45", end_time: "11:30", subject: "Mathematics" },

  // cls-04 (Matric Part 2 - Green)
  { id: "tt-32", school_id: SEED_SCHOOL_ID, class_id: "cls-04", class_name: "Matric Part 2", section: "Green", teacher_id: "usr-teacher-04", teacher_name: "Sir Bilal", day_of_week: "MON", start_time: "08:00", end_time: "08:45", subject: "Physics" },
  { id: "tt-33", school_id: SEED_SCHOOL_ID, class_id: "cls-04", class_name: "Matric Part 2", section: "Green", teacher_id: "usr-teacher-02", teacher_name: "Sir Kamran", day_of_week: "MON", start_time: "08:45", end_time: "09:30", subject: "Biology" },
  { id: "tt-34", school_id: SEED_SCHOOL_ID, class_id: "cls-04", class_name: "Matric Part 2", section: "Green", teacher_id: "usr-teacher-03", teacher_name: "Ms. Nida", day_of_week: "MON", start_time: "09:30", end_time: "10:15", subject: "English" },

  // cls-05 (Grade 1 - A)
  { id: "tt-35", school_id: SEED_SCHOOL_ID, class_id: "cls-05", class_name: "Grade 1", section: "A", teacher_id: "usr-teacher-05", teacher_name: "Ms. Zainab Qureshi", day_of_week: "MON", start_time: "08:00", end_time: "08:45", subject: "English" },
  { id: "tt-36", school_id: SEED_SCHOOL_ID, class_id: "cls-05", class_name: "Grade 1", section: "A", teacher_id: "usr-teacher-05", teacher_name: "Ms. Zainab Qureshi", day_of_week: "MON", start_time: "08:45", end_time: "09:30", subject: "Urdu" },
  { id: "tt-37", school_id: SEED_SCHOOL_ID, class_id: "cls-05", class_name: "Grade 1", section: "A", teacher_id: "usr-teacher-05", teacher_name: "Ms. Zainab Qureshi", day_of_week: "MON", start_time: "09:30", end_time: "10:15", subject: "Mathematics" },

  // cls-06 (Grade 5 - A)
  { id: "tt-38", school_id: SEED_SCHOOL_ID, class_id: "cls-06", class_name: "Grade 5", section: "A", teacher_id: "usr-teacher-06", teacher_name: "Sir Usman Ghani", day_of_week: "MON", start_time: "08:00", end_time: "08:45", subject: "Social Studies" },
  { id: "tt-39", school_id: SEED_SCHOOL_ID, class_id: "cls-06", class_name: "Grade 5", section: "A", teacher_id: "usr-teacher-06", teacher_name: "Sir Usman Ghani", day_of_week: "MON", start_time: "08:45", end_time: "09:30", subject: "Islamiyat" },
  { id: "tt-40", school_id: SEED_SCHOOL_ID, class_id: "cls-06", class_name: "Grade 5", section: "A", teacher_id: "usr-teacher-02", teacher_name: "Sir Kamran", day_of_week: "MON", start_time: "09:30", end_time: "10:15", subject: "General Science" },
];

// Helper to get formatted local date (YYYY-MM-DD)
function formatLocalYyyyMmDd(d: Date): string {
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function getTodayDateStr(): string {
  return formatLocalYyyyMmDd(new Date());
}

export function getPastDateStr(daysAgo: number): string {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  return formatLocalYyyyMmDd(d);
}

export function getTomorrowDateStr(): string {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  return formatLocalYyyyMmDd(d);
}

export function getPastSchoolDayStr(schoolDaysAgo: number): string {
  const d = new Date();
  let remaining = Math.max(0, schoolDaysAgo);
  while (remaining > 0) {
    d.setDate(d.getDate() - 1);
    if (d.getDay() !== 0) {
      remaining -= 1;
    }
  }
  return formatLocalYyyyMmDd(d);
}

// Seed Staff Attendance Records (Today's date and comprehensive history)
const SEED_STAFF_ATTENDANCE: StaffAttendanceRecord[] = [
  {
    id: "sa-seed-01",
    school_id: SEED_SCHOOL_ID,
    user_id: "usr-teacher-01",
    user_name: "Ms. Sadia Tariq",
    user_role: "TEACHER",
    user_identifier: "TCH-101",
    user_phone: "0321-7654321",
    date: getTodayDateStr(),
    check_in_time: "07:52 AM",
    check_out_time: null,
    status: "PRESENT",
    notes: "On-time morning arrival",
    created_at: new Date().toISOString(),
  },
  {
    id: "sa-seed-02",
    school_id: SEED_SCHOOL_ID,
    user_id: "usr-teacher-02",
    user_name: "Sir Kamran",
    user_role: "TEACHER",
    user_identifier: "TCH-102",
    user_phone: "0301-2233445",
    date: getTodayDateStr(),
    check_in_time: "08:24 AM",
    check_out_time: null,
    status: "LATE",
    notes: "Traffic delay on Canal Road",
    created_at: new Date().toISOString(),
  },
  {
    id: "sa-seed-03",
    school_id: SEED_SCHOOL_ID,
    user_id: "usr-teacher-03",
    user_name: "Ms. Nida",
    user_role: "TEACHER",
    user_identifier: "TCH-103",
    user_phone: "0332-4455667",
    date: getTodayDateStr(),
    check_in_time: "07:48 AM",
    check_out_time: "02:00 PM",
    status: "PRESENT",
    notes: "Completed shift & afternoon duty",
    created_at: new Date().toISOString(),
  },
  {
    id: "sa-seed-04",
    school_id: SEED_SCHOOL_ID,
    user_id: "usr-accountant-01",
    user_name: "Tariq Mahmood",
    user_role: "ACCOUNTANT",
    user_identifier: "ACC-201",
    user_phone: "0333-9876543",
    date: getTodayDateStr(),
    check_in_time: "08:02 AM",
    check_out_time: null,
    status: "PRESENT",
    notes: "Fee desk & accounts reporting",
    created_at: new Date().toISOString(),
  },
  {
    id: "sa-seed-05",
    school_id: SEED_SCHOOL_ID,
    user_id: "usr-teacher-06",
    user_name: "Sir Usman Ghani",
    user_role: "TEACHER",
    user_identifier: "TCH-106",
    user_phone: "0305-9988112",
    date: getTodayDateStr(),
    check_in_time: "08:05 AM",
    check_out_time: null,
    status: "PRESENT",
    notes: "Morning primary wing supervision",
    created_at: new Date().toISOString(),
  },
  // Current Month Historical Records across Faculty (for Monthly Attendance Summary)
  ...[1, 2, 3, 4].flatMap((daysAgo) => {
    const dStr = getPastDateStr(daysAgo);
    return [
      {
        id: `sa-cur-t1-${daysAgo}`,
        school_id: SEED_SCHOOL_ID,
        user_id: "usr-teacher-01",
        user_name: "Ms. Sadia Tariq",
        user_role: "TEACHER" as UserRole,
        user_identifier: "TCH-101",
        user_phone: "0321-7654321",
        date: dStr,
        check_in_time: daysAgo === 2 ? "08:22 AM" : "07:52 AM",
        check_out_time: "02:05 PM",
        status: (daysAgo === 2 ? "LATE" : "PRESENT") as StaffAttendanceStatus,
        notes: daysAgo === 2 ? "Traffic delay" : "On-time morning duty",
        created_at: new Date().toISOString(),
      },
      {
        id: `sa-cur-t2-${daysAgo}`,
        school_id: SEED_SCHOOL_ID,
        user_id: "usr-teacher-02",
        user_name: "Sir Kamran",
        user_role: "TEACHER" as UserRole,
        user_identifier: "TCH-102",
        user_phone: "0301-2233445",
        date: dStr,
        check_in_time: daysAgo === 3 ? null : "08:04 AM",
        check_out_time: daysAgo === 3 ? null : "02:00 PM",
        status: (daysAgo === 3 ? "ON_LEAVE" : "PRESENT") as StaffAttendanceStatus,
        notes: daysAgo === 3 ? "Approved family leave" : "Science lab & classes",
        created_at: new Date().toISOString(),
      },
      {
        id: `sa-cur-t3-${daysAgo}`,
        school_id: SEED_SCHOOL_ID,
        user_id: "usr-teacher-03",
        user_name: "Ms. Nida",
        user_role: "TEACHER" as UserRole,
        user_identifier: "TCH-103",
        user_phone: "0332-4455667",
        date: dStr,
        check_in_time: "07:49 AM",
        check_out_time: "02:00 PM",
        status: "PRESENT" as StaffAttendanceStatus,
        notes: "Regular teaching shift",
        created_at: new Date().toISOString(),
      },
      {
        id: `sa-cur-t4-${daysAgo}`,
        school_id: SEED_SCHOOL_ID,
        user_id: "usr-teacher-04",
        user_name: "Sir Bilal",
        user_role: "TEACHER" as UserRole,
        user_identifier: "TCH-104",
        user_phone: "0345-6677889",
        date: dStr,
        check_in_time: daysAgo === 1 ? null : "07:58 AM",
        check_out_time: daysAgo === 1 ? null : "02:10 PM",
        status: (daysAgo === 1 ? "ABSENT" : "PRESENT") as StaffAttendanceStatus,
        notes: daysAgo === 1 ? "Absent without prior notice" : "Matric lab duty",
        created_at: new Date().toISOString(),
      },
      {
        id: `sa-cur-t5-${daysAgo}`,
        school_id: SEED_SCHOOL_ID,
        user_id: "usr-teacher-05",
        user_name: "Ms. Zainab Qureshi",
        user_role: "TEACHER" as UserRole,
        user_identifier: "TCH-105",
        user_phone: "0313-5566778",
        date: dStr,
        check_in_time: daysAgo === 4 ? "08:20 AM" : "07:55 AM",
        check_out_time: "01:45 PM",
        status: (daysAgo === 4 ? "LATE" : "PRESENT") as StaffAttendanceStatus,
        notes: "Junior wing duty",
        created_at: new Date().toISOString(),
      },
      {
        id: `sa-cur-t6-${daysAgo}`,
        school_id: SEED_SCHOOL_ID,
        user_id: "usr-teacher-06",
        user_name: "Sir Usman Ghani",
        user_role: "TEACHER" as UserRole,
        user_identifier: "TCH-106",
        user_phone: "0305-9988112",
        date: dStr,
        check_in_time: "08:01 AM",
        check_out_time: "02:00 PM",
        status: "PRESENT" as StaffAttendanceStatus,
        notes: "Primary wing supervision",
        created_at: new Date().toISOString(),
      },
      {
        id: `sa-cur-acc-${daysAgo}`,
        school_id: SEED_SCHOOL_ID,
        user_id: "usr-accountant-01",
        user_name: "Tariq Mahmood",
        user_role: "ACCOUNTANT" as UserRole,
        user_identifier: "ACC-201",
        user_phone: "0333-9876543",
        date: dStr,
        check_in_time: "08:00 AM",
        check_out_time: "02:30 PM",
        status: "PRESENT" as StaffAttendanceStatus,
        notes: "Fee counter & accounts",
        created_at: new Date().toISOString(),
      },
    ];
  }),
  // November 2026 Historical Records for Ms. Sadia Tariq
  {
    id: "sa-hist-nov-23",
    school_id: SEED_SCHOOL_ID,
    user_id: "usr-teacher-01",
    user_name: "Ms. Sadia Tariq",
    user_role: "TEACHER",
    user_identifier: "TCH-101",
    user_phone: "0321-7654321",
    date: "2026-11-23",
    check_in_time: "07:55 AM",
    check_out_time: "02:05 PM",
    status: "PRESENT",
    notes: "Regular morning duty",
    created_at: "2026-11-23T08:00:00Z",
  },
  {
    id: "sa-hist-nov-21",
    school_id: SEED_SCHOOL_ID,
    user_id: "usr-teacher-01",
    user_name: "Ms. Sadia Tariq",
    user_role: "TEACHER",
    user_identifier: "TCH-101",
    user_phone: "0321-7654321",
    date: "2026-11-21",
    check_in_time: "08:00 AM",
    check_out_time: "01:30 PM",
    status: "PRESENT",
    notes: "Saturday half-day classes",
    created_at: "2026-11-21T08:00:00Z",
  },
  {
    id: "sa-hist-nov-20",
    school_id: SEED_SCHOOL_ID,
    user_id: "usr-teacher-01",
    user_name: "Ms. Sadia Tariq",
    user_role: "TEACHER",
    user_identifier: "TCH-101",
    user_phone: "0321-7654321",
    date: "2026-11-20",
    check_in_time: "07:50 AM",
    check_out_time: "12:45 PM",
    status: "PRESENT",
    notes: "Friday assembly & early dismissal",
    created_at: "2026-11-20T08:00:00Z",
  },
  {
    id: "sa-hist-nov-19",
    school_id: SEED_SCHOOL_ID,
    user_id: "usr-teacher-01",
    user_name: "Ms. Sadia Tariq",
    user_role: "TEACHER",
    user_identifier: "TCH-101",
    user_phone: "0321-7654321",
    date: "2026-11-19",
    check_in_time: "08:26 AM",
    check_out_time: "02:10 PM",
    status: "LATE",
    notes: "Traffic congestion near campus",
    created_at: "2026-11-19T08:30:00Z",
  },
  {
    id: "sa-hist-nov-18",
    school_id: SEED_SCHOOL_ID,
    user_id: "usr-teacher-01",
    user_name: "Ms. Sadia Tariq",
    user_role: "TEACHER",
    user_identifier: "TCH-101",
    user_phone: "0321-7654321",
    date: "2026-11-18",
    check_in_time: "07:54 AM",
    check_out_time: "02:00 PM",
    status: "PRESENT",
    notes: "On-time morning arrival",
    created_at: "2026-11-18T08:00:00Z",
  },
  {
    id: "sa-hist-nov-17",
    school_id: SEED_SCHOOL_ID,
    user_id: "usr-teacher-01",
    user_name: "Ms. Sadia Tariq",
    user_role: "TEACHER",
    user_identifier: "TCH-101",
    user_phone: "0321-7654321",
    date: "2026-11-17",
    check_in_time: "07:58 AM",
    check_out_time: "02:15 PM",
    status: "PRESENT",
    notes: "Science lab preparation duty",
    created_at: "2026-11-17T08:00:00Z",
  },
  {
    id: "sa-hist-nov-16",
    school_id: SEED_SCHOOL_ID,
    user_id: "usr-teacher-01",
    user_name: "Ms. Sadia Tariq",
    user_role: "TEACHER",
    user_identifier: "TCH-101",
    user_phone: "0321-7654321",
    date: "2026-11-16",
    check_in_time: "07:51 AM",
    check_out_time: "02:00 PM",
    status: "PRESENT",
    notes: "Weekly lesson planning submission",
    created_at: "2026-11-16T08:00:00Z",
  },
  {
    id: "sa-hist-nov-14",
    school_id: SEED_SCHOOL_ID,
    user_id: "usr-teacher-01",
    user_name: "Ms. Sadia Tariq",
    user_role: "TEACHER",
    user_identifier: "TCH-101",
    user_phone: "0321-7654321",
    date: "2026-11-14",
    check_in_time: "08:02 AM",
    check_out_time: "01:30 PM",
    status: "PRESENT",
    notes: "Staff coordination meeting",
    created_at: "2026-11-14T08:00:00Z",
  },
  {
    id: "sa-hist-nov-13",
    school_id: SEED_SCHOOL_ID,
    user_id: "usr-teacher-01",
    user_name: "Ms. Sadia Tariq",
    user_role: "TEACHER",
    user_identifier: "TCH-101",
    user_phone: "0321-7654321",
    date: "2026-11-13",
    check_in_time: "07:49 AM",
    check_out_time: "12:30 PM",
    status: "PRESENT",
    notes: "Friday early schedule",
    created_at: "2026-11-13T08:00:00Z",
  },
  {
    id: "sa-hist-nov-12",
    school_id: SEED_SCHOOL_ID,
    user_id: "usr-teacher-01",
    user_name: "Ms. Sadia Tariq",
    user_role: "TEACHER",
    user_identifier: "TCH-101",
    user_phone: "0321-7654321",
    date: "2026-11-12",
    check_in_time: "07:56 AM",
    check_out_time: "02:00 PM",
    status: "PRESENT",
    notes: "Regular morning duty",
    created_at: "2026-11-12T08:00:00Z",
  },
  {
    id: "sa-hist-nov-11",
    school_id: SEED_SCHOOL_ID,
    user_id: "usr-teacher-01",
    user_name: "Ms. Sadia Tariq",
    user_role: "TEACHER",
    user_identifier: "TCH-101",
    user_phone: "0321-7654321",
    date: "2026-11-11",
    check_in_time: "08:22 AM",
    check_out_time: "02:05 PM",
    status: "LATE",
    notes: "Rain delay / morning transport",
    created_at: "2026-11-11T08:30:00Z",
  },
  {
    id: "sa-hist-nov-10",
    school_id: SEED_SCHOOL_ID,
    user_id: "usr-teacher-01",
    user_name: "Ms. Sadia Tariq",
    user_role: "TEACHER",
    user_identifier: "TCH-101",
    user_phone: "0321-7654321",
    date: "2026-11-10",
    check_in_time: "07:50 AM",
    check_out_time: "02:00 PM",
    status: "PRESENT",
    notes: "Class 8 test supervision",
    created_at: "2026-11-10T08:00:00Z",
  },
  {
    id: "sa-hist-nov-09",
    school_id: SEED_SCHOOL_ID,
    user_id: "usr-teacher-01",
    user_name: "Ms. Sadia Tariq",
    user_role: "TEACHER",
    user_identifier: "TCH-101",
    user_phone: "0321-7654321",
    date: "2026-11-09",
    check_in_time: "07:55 AM",
    check_out_time: "02:00 PM",
    status: "PRESENT",
    notes: "Weekly assembly conduct",
    created_at: "2026-11-09T08:00:00Z",
  },
  {
    id: "sa-hist-nov-07",
    school_id: SEED_SCHOOL_ID,
    user_id: "usr-teacher-01",
    user_name: "Ms. Sadia Tariq",
    user_role: "TEACHER",
    user_identifier: "TCH-101",
    user_phone: "0321-7654321",
    date: "2026-11-07",
    check_in_time: "08:05 AM",
    check_out_time: "01:30 PM",
    status: "PRESENT",
    notes: "Parent-Teacher meeting duty",
    created_at: "2026-11-07T08:00:00Z",
  },
  {
    id: "sa-hist-nov-06",
    school_id: SEED_SCHOOL_ID,
    user_id: "usr-teacher-01",
    user_name: "Ms. Sadia Tariq",
    user_role: "TEACHER",
    user_identifier: "TCH-101",
    user_phone: "0321-7654321",
    date: "2026-11-06",
    check_in_time: null,
    check_out_time: null,
    status: "ON_LEAVE",
    notes: "Approved medical leave",
    created_at: "2026-11-06T08:00:00Z",
  },
  {
    id: "sa-hist-nov-05",
    school_id: SEED_SCHOOL_ID,
    user_id: "usr-teacher-01",
    user_name: "Ms. Sadia Tariq",
    user_role: "TEACHER",
    user_identifier: "TCH-101",
    user_phone: "0321-7654321",
    date: "2026-11-05",
    check_in_time: "07:53 AM",
    check_out_time: "02:00 PM",
    status: "PRESENT",
    notes: "Regular morning duty",
    created_at: "2026-11-05T08:00:00Z",
  },
  {
    id: "sa-hist-nov-04",
    school_id: SEED_SCHOOL_ID,
    user_id: "usr-teacher-01",
    user_name: "Ms. Sadia Tariq",
    user_role: "TEACHER",
    user_identifier: "TCH-101",
    user_phone: "0321-7654321",
    date: "2026-11-04",
    check_in_time: "07:48 AM",
    check_out_time: "02:10 PM",
    status: "PRESENT",
    notes: "Monthly test paper checking",
    created_at: "2026-11-04T08:00:00Z",
  },
  {
    id: "sa-hist-nov-03",
    school_id: SEED_SCHOOL_ID,
    user_id: "usr-teacher-01",
    user_name: "Ms. Sadia Tariq",
    user_role: "TEACHER",
    user_identifier: "TCH-101",
    user_phone: "0321-7654321",
    date: "2026-11-03",
    check_in_time: "07:52 AM",
    check_out_time: "02:00 PM",
    status: "PRESENT",
    notes: "On-time arrival",
    created_at: "2026-11-03T08:00:00Z",
  },
  {
    id: "sa-hist-nov-02",
    school_id: SEED_SCHOOL_ID,
    user_id: "usr-teacher-01",
    user_name: "Ms. Sadia Tariq",
    user_role: "TEACHER",
    user_identifier: "TCH-101",
    user_phone: "0321-7654321",
    date: "2026-11-02",
    check_in_time: "07:50 AM",
    check_out_time: "02:00 PM",
    status: "PRESENT",
    notes: "Monthly opening duty",
    created_at: "2026-11-02T08:00:00Z",
  },

  // October 2026 Historical Records for Ms. Sadia Tariq
  {
    id: "sa-hist-oct-31",
    school_id: SEED_SCHOOL_ID,
    user_id: "usr-teacher-01",
    user_name: "Ms. Sadia Tariq",
    user_role: "TEACHER",
    user_identifier: "TCH-101",
    user_phone: "0321-7654321",
    date: "2026-10-31",
    check_in_time: "08:00 AM",
    check_out_time: "01:30 PM",
    status: "PRESENT",
    notes: "Saturday shift",
    created_at: "2026-10-31T08:00:00Z",
  },
  {
    id: "sa-hist-oct-30",
    school_id: SEED_SCHOOL_ID,
    user_id: "usr-teacher-01",
    user_name: "Ms. Sadia Tariq",
    user_role: "TEACHER",
    user_identifier: "TCH-101",
    user_phone: "0321-7654321",
    date: "2026-10-30",
    check_in_time: "07:55 AM",
    check_out_time: "12:45 PM",
    status: "PRESENT",
    notes: "Friday early schedule",
    created_at: "2026-10-30T08:00:00Z",
  },
  {
    id: "sa-hist-oct-29",
    school_id: SEED_SCHOOL_ID,
    user_id: "usr-teacher-01",
    user_name: "Ms. Sadia Tariq",
    user_role: "TEACHER",
    user_identifier: "TCH-101",
    user_phone: "0321-7654321",
    date: "2026-10-29",
    check_in_time: "07:49 AM",
    check_out_time: "02:00 PM",
    status: "PRESENT",
    notes: "Regular duty",
    created_at: "2026-10-29T08:00:00Z",
  },
  {
    id: "sa-hist-oct-28",
    school_id: SEED_SCHOOL_ID,
    user_id: "usr-teacher-01",
    user_name: "Ms. Sadia Tariq",
    user_role: "TEACHER",
    user_identifier: "TCH-101",
    user_phone: "0321-7654321",
    date: "2026-10-28",
    check_in_time: "08:25 AM",
    check_out_time: "02:00 PM",
    status: "LATE",
    notes: "Vehicle puncture delay",
    created_at: "2026-10-28T08:30:00Z",
  },
  {
    id: "sa-hist-oct-27",
    school_id: SEED_SCHOOL_ID,
    user_id: "usr-teacher-01",
    user_name: "Ms. Sadia Tariq",
    user_role: "TEACHER",
    user_identifier: "TCH-101",
    user_phone: "0321-7654321",
    date: "2026-10-27",
    check_in_time: "07:52 AM",
    check_out_time: "02:00 PM",
    status: "PRESENT",
    notes: "On-time arrival",
    created_at: "2026-10-27T08:00:00Z",
  },
  {
    id: "sa-hist-oct-26",
    school_id: SEED_SCHOOL_ID,
    user_id: "usr-teacher-01",
    user_name: "Ms. Sadia Tariq",
    user_role: "TEACHER",
    user_identifier: "TCH-101",
    user_phone: "0321-7654321",
    date: "2026-10-26",
    check_in_time: "07:50 AM",
    check_out_time: "02:00 PM",
    status: "PRESENT",
    notes: "Weekly assembly duty",
    created_at: "2026-10-26T08:00:00Z",
  },
  {
    id: "sa-hist-oct-24",
    school_id: SEED_SCHOOL_ID,
    user_id: "usr-teacher-01",
    user_name: "Ms. Sadia Tariq",
    user_role: "TEACHER",
    user_identifier: "TCH-101",
    user_phone: "0321-7654321",
    date: "2026-10-24",
    check_in_time: "08:03 AM",
    check_out_time: "01:30 PM",
    status: "PRESENT",
    notes: "Saturday shift",
    created_at: "2026-10-24T08:00:00Z",
  },
  {
    id: "sa-hist-oct-23",
    school_id: SEED_SCHOOL_ID,
    user_id: "usr-teacher-01",
    user_name: "Ms. Sadia Tariq",
    user_role: "TEACHER",
    user_identifier: "TCH-101",
    user_phone: "0321-7654321",
    date: "2026-10-23",
    check_in_time: null,
    check_out_time: null,
    status: "ABSENT",
    notes: "Emergency family absence",
    created_at: "2026-10-23T08:00:00Z",
  },
  {
    id: "sa-hist-oct-22",
    school_id: SEED_SCHOOL_ID,
    user_id: "usr-teacher-01",
    user_name: "Ms. Sadia Tariq",
    user_role: "TEACHER",
    user_identifier: "TCH-101",
    user_phone: "0321-7654321",
    date: "2026-10-22",
    check_in_time: "07:54 AM",
    check_out_time: "02:00 PM",
    status: "PRESENT",
    notes: "Regular duty",
    created_at: "2026-10-22T08:00:00Z",
  },
  {
    id: "sa-hist-oct-21",
    school_id: SEED_SCHOOL_ID,
    user_id: "usr-teacher-01",
    user_name: "Ms. Sadia Tariq",
    user_role: "TEACHER",
    user_identifier: "TCH-101",
    user_phone: "0321-7654321",
    date: "2026-10-21",
    check_in_time: "07:50 AM",
    check_out_time: "02:00 PM",
    status: "PRESENT",
    notes: "On-time morning arrival",
    created_at: "2026-10-21T08:00:00Z",
  },
  {
    id: "sa-hist-oct-20",
    school_id: SEED_SCHOOL_ID,
    user_id: "usr-teacher-01",
    user_name: "Ms. Sadia Tariq",
    user_role: "TEACHER",
    user_identifier: "TCH-101",
    user_phone: "0321-7654321",
    date: "2026-10-20",
    check_in_time: "07:58 AM",
    check_out_time: "02:00 PM",
    status: "PRESENT",
    notes: "Regular duty",
    created_at: "2026-10-20T08:00:00Z",
  },
];

// Helper to safely access browser storage
function getStorage<T>(key: string, defaultVal: T): T {
  if (typeof window === "undefined") return defaultVal;
  try {
    const item = window.localStorage.getItem(key);
    if (!item) return defaultVal;
    const parsed = JSON.parse(item);
    if (parsed === null || parsed === undefined) return defaultVal;
    if (Array.isArray(defaultVal) && !Array.isArray(parsed)) return defaultVal;
    return parsed as T;
  } catch {
    return defaultVal;
  }
}

function setStorage<T>(key: string, val: T): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(key, JSON.stringify(val));
  } catch (e) {
    console.warn("Storage write failed", e);
  }
}

function dispatchStoreEvent(eventName: string, detail?: unknown): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(
    detail !== undefined ? new CustomEvent(eventName, { detail }) : new Event(eventName)
  );
}

function runSupabaseBg(op: PromiseLike<unknown> | (() => PromiseLike<unknown>)): void {
  try {
    const p = typeof op === "function" ? op() : op;
    Promise.resolve(p).catch(() => {
      // non-blocking offline/network fallback
    });
  } catch {
    // non-blocking
  }
}

// Default Seed Notifications
const SEED_NOTIFICATIONS: AppNotification[] = [
  // Principal Notifications
  {
    id: "notif-prn-1",
    school_id: SEED_SCHOOL_ID,
    target_role: "PRINCIPAL",
    target_user_id: "usr-principal-01",
    title: "Daily Attendance Completed",
    title_ur: "روزانہ حاضری مکمل ہو گئی",
    message: "Sir Kamran marked Grade 8-B attendance (4 Present, 1 Absent).",
    message_ur: "سر کامران نے گریڈ 8-B کی حاضری درج کر دی ہے۔",
    type: "SUCCESS",
    category: "ATTENDANCE",
    read: false,
    created_at: new Date(Date.now() - 1000 * 60 * 15).toISOString(),
  },
  {
    id: "notif-prn-2",
    school_id: SEED_SCHOOL_ID,
    target_role: "PRINCIPAL",
    target_user_id: "usr-principal-01",
    title: "Tuition Fee Received",
    title_ur: "ٹیوشن فیس موصول ہوئی",
    message: "PKR 3,800 received for Ayesha Noor (Roll #02) via JazzCash.",
    message_ur: "عائشہ نور (رول #02) کی 3,800 روپے فیس جاز کیش کے ذریعے وصول ہوئی۔",
    type: "SUCCESS",
    category: "FEE",
    read: false,
    created_at: new Date(Date.now() - 1000 * 60 * 45).toISOString(),
  },
  {
    id: "notif-prn-3",
    school_id: SEED_SCHOOL_ID,
    target_role: "PRINCIPAL",
    target_user_id: "usr-principal-01",
    title: "School Timings Broadcast Sent",
    title_ur: "اسکول کے اوقات کا نوٹیفکیشن جاری",
    message: "Campus timings notice delivered to registered families.",
    message_ur: "اسکول کے اوقات کی اطلاع رجسٹرڈ والدین کو بھیج دی گئی ہے۔",
    type: "INFO",
    category: "ANNOUNCEMENT",
    read: true,
    created_at: new Date(Date.now() - 1000 * 60 * 180).toISOString(),
  },
  // Teacher Notifications (strictly scoped to usr-teacher-01)
  {
    id: "notif-tch-1",
    school_id: SEED_SCHOOL_ID,
    target_role: "TEACHER",
    target_user_id: "usr-teacher-01",
    title: "Morning Check-In Recorded",
    title_ur: "صبح کی حاضری درج ہو گئی",
    message: "Your attendance check-in logged at 07:55 AM (Present).",
    message_ur: "آپ کی حاضری صبح 07:55 بجے حاضر درج ہو گئی۔",
    type: "SUCCESS",
    category: "ATTENDANCE",
    read: false,
    created_at: new Date(Date.now() - 1000 * 60 * 20).toISOString(),
  },
  {
    id: "notif-tch-2",
    school_id: SEED_SCHOOL_ID,
    target_role: "TEACHER",
    target_user_id: "usr-teacher-01",
    title: "Homework Diary Acknowledged",
    title_ur: "ہوم ورک ڈائری دیکھی گئی",
    message: "5 parents viewed today's Mathematics Homework for Grade 8-A.",
    message_ur: "5 والدین نے گریڈ 8-A کا ریاضی کا ہوم ورک چیک کیا۔",
    type: "INFO",
    category: "HOMEWORK",
    read: false,
    created_at: new Date(Date.now() - 1000 * 60 * 90).toISOString(),
  },
  {
    id: "notif-tch-3",
    school_id: SEED_SCHOOL_ID,
    target_role: "TEACHER",
    target_user_id: "usr-teacher-01",
    title: "Parent Inquiry in Teacher Chat",
    title_ur: "والدین کا نیا میسج",
    message: "Parent of Bilal Zubair sent an inquiry regarding upcoming Midterm Exams.",
    message_ur: "بلال زبیر کے والد نے امتحانات کے متعلق استفسار بھیجا ہے۔",
    type: "INFO",
    category: "CHAT",
    read: false,
    created_at: new Date(Date.now() - 1000 * 60 * 240).toISOString(),
  },
  // Student / Parent Notifications (strictly scoped per parent account)
  {
    id: "notif-std-1",
    school_id: SEED_SCHOOL_ID,
    target_role: "STUDENT_PARENT",
    target_user_id: "usr-parent-01",
    title: "Today's Attendance Marked",
    title_ur: "آج کی حاضری درج",
    message: "Hamza Naveed was marked Present at 08:05 AM with on-time arrival.",
    message_ur: "حمزہ نوید کی آج کی حاضری صبح 08:05 بجے حاضر درج کر دی گئی ہے۔",
    type: "SUCCESS",
    category: "ATTENDANCE",
    read: false,
    created_at: new Date(Date.now() - 1000 * 60 * 30).toISOString(),
  },
  {
    id: "notif-std-2",
    school_id: SEED_SCHOOL_ID,
    target_role: "STUDENT_PARENT",
    target_user_id: "usr-parent-01",
    title: "New Homework Assigned",
    title_ur: "نیا ہوم ورک دیا گیا",
    message: "Mathematics: Complete Exercise 4.2 Questions 1–6 (due today).",
    message_ur: "ریاضی: مشق 4.2 کے سوالات 1 تا 6 آج مکمل کریں۔",
    type: "INFO",
    category: "HOMEWORK",
    read: false,
    created_at: new Date(Date.now() - 1000 * 60 * 120).toISOString(),
  },
  {
    id: "notif-std-3",
    school_id: SEED_SCHOOL_ID,
    target_role: "STUDENT_PARENT",
    target_user_id: "usr-parent-01",
    title: "November Fee Receipt Ready",
    title_ur: "نومبر فیس رسید تیار ہے",
    message: "Hamza Naveed's November Tuition Fee (PKR 4,500) receipt is available in Fees.",
    message_ur: "حمزہ نوید کی نومبر کی 4,500 روپے فیس کی رسید فیس ٹیب میں دستیاب ہے۔",
    type: "SUCCESS",
    category: "FEE",
    read: true,
    created_at: new Date(Date.now() - 1000 * 60 * 360).toISOString(),
  },
  {
    id: "notif-std-4",
    school_id: SEED_SCHOOL_ID,
    target_role: "STUDENT_PARENT",
    target_user_id: "usr-parent-01",
    title: "Smog Alert & Campus Closure",
    title_ur: "اسموگ الرٹ اور اسکول بندش",
    message: "Due to hazardous AQI in Lahore, the campus will remain closed on Friday (classes online).",
    message_ur: "لاہور میں فضائی آلودگی کے باعث جمعہ کو کیمپس بند رہے گا اور آن لائن کلاسز ہوں گی۔",
    type: "WARNING",
    category: "ANNOUNCEMENT",
    read: false,
    created_at: new Date(Date.now() - 1000 * 60 * 45).toISOString(),
  },
  // Super Admin Notifications
  {
    id: "notif-adm-1",
    school_id: "GLOBAL",
    target_role: "SUPER_ADMIN",
    title: "MRR Milestone Achieved",
    title_ur: "ماہانہ ریونیو سنگ میل",
    message: "Platform MRR reached PKR 55,000 across 2 active school tenants in Punjab.",
    message_ur: "پلیٹ فارم کا ماہانہ ریونیو 55,000 روپے تک پہنچ گیا۔",
    type: "SUCCESS",
    category: "TENANT",
    read: false,
    created_at: new Date(Date.now() - 1000 * 60 * 10).toISOString(),
  },
  {
    id: "notif-adm-2",
    school_id: "GLOBAL",
    target_role: "SUPER_ADMIN",
    title: "Cloud Infrastructure Healthy",
    title_ur: "کلاؤڈ سرورز مکمل فعال",
    message: "Supabase database connections and WhatsApp API webhooks operating at 100% uptime.",
    message_ur: "ڈیٹابیس اور واٹس ایپ ویب ہکس 100 فیصد فعال ہیں۔",
    type: "INFO",
    category: "SYSTEM",
    read: false,
    created_at: new Date(Date.now() - 1000 * 60 * 75).toISOString(),
  },
  {
    id: "notif-adm-3",
    school_id: "GLOBAL",
    target_role: "SUPER_ADMIN",
    title: "Principal Credentials Synced",
    title_ur: "پرنسپل لاگ ان اپ ڈیٹ",
    message: "Beacon Grammar School principal credentials updated and verified.",
    message_ur: "بیکن گرامر اسکول کے پرنسپل لاگ ان تفصیلات اپ ڈیٹ ہو گئیں۔",
    type: "INFO",
    category: "ACCOUNT",
    read: true,
    created_at: new Date(Date.now() - 1000 * 60 * 300).toISOString(),
  },
];

// Default Seed Student Reports & Teacher Remarks
const SEED_STUDENT_REPORTS: StudentReport[] = [
  {
    id: "rep-001",
    school_id: SEED_SCHOOL_ID,
    student_id: "std-01",
    student_name: "Hamza Naveed",
    teacher_id: "usr-teacher-01",
    teacher_name: "Ms. Sadia Tariq",
    category: "ACADEMIC",
    rating: "EXCELLENT",
    remarks: "Good grasp of fundamental concepts in Mathematics. Algebra quadratic equations mastered nicely. Homework submitted consistently on time.",
    created_at: new Date(Date.now() - 1000 * 60 * 60 * 24).toISOString(),
  },
  {
    id: "rep-002",
    school_id: SEED_SCHOOL_ID,
    student_id: "std-01",
    student_name: "Hamza Naveed",
    teacher_id: "usr-teacher-02",
    teacher_name: "Sir Kamran",
    category: "PARTICIPATION",
    rating: "EXCELLENT",
    remarks: "Very active and attentive during Science practicals. Demonstrates keen curiosity and collaborates well with lab partners.",
    created_at: new Date(Date.now() - 1000 * 60 * 60 * 48).toISOString(),
  },
  {
    id: "rep-003",
    school_id: SEED_SCHOOL_ID,
    student_id: "std-02",
    student_name: "Ayesha Noor",
    teacher_id: "usr-teacher-03",
    teacher_name: "Ms. Nida",
    category: "BEHAVIOUR",
    rating: "EXCELLENT",
    remarks: "Polite, disciplined, and very helpful to peers. Excellent classroom conduct and always punctual.",
    created_at: new Date(Date.now() - 1000 * 60 * 60 * 72).toISOString(),
  },
  {
    id: "rep-004",
    school_id: SEED_SCHOOL_ID,
    student_id: "std-03",
    student_name: "Bilal Zubair",
    teacher_id: "usr-teacher-01",
    teacher_name: "Ms. Sadia Tariq",
    category: "ACADEMIC",
    rating: "NEEDS_PRACTICE",
    remarks: "Needs extra practice with linear equations and word problems. Recommended for 20 minutes daily remedial revision.",
    created_at: new Date(Date.now() - 1000 * 60 * 60 * 96).toISOString(),
  },
  {
    id: "rep-005",
    school_id: SEED_SCHOOL_ID,
    student_id: "std-01",
    student_name: "Hamza Naveed",
    teacher_id: "usr-teacher-03",
    teacher_name: "Ms. Nida",
    category: "GENERAL",
    rating: "GOOD",
    remarks: "Steady improvement in English reading comprehension and essay writing. Encouraged to read library books over the weekend.",
    created_at: new Date(Date.now() - 1000 * 60 * 60 * 120).toISOString(),
  },
];

function getDeletedSeedIds(): string[] {
  return getStorage<string[]>(KEY_DELETED_SEED_IDS, []);
}

function markSeedIdsDeleted(ids: string[]): void {
  if (typeof window === "undefined") return;
  const current = getDeletedSeedIds();
  const merged = Array.from(new Set([...current, ...ids.filter(Boolean)]));
  setStorage(KEY_DELETED_SEED_IDS, merged);
}

// Ensure initial seed data exists
export function initializeStore() {
  if (typeof window === "undefined") return;

  // One-time P0 migration for returning browsers with stale pre-fix localStorage
  if (window.localStorage.getItem(KEY_P0_STORE_VERSION) !== CURRENT_P0_STORE_VERSION) {
    markSeedIdsDeleted(Array.from(LEGACY_QA_JUNK_IDS));

    if (window.localStorage.getItem(KEY_SCHOOLS)) {
      const curSchools = getStorage<School[]>(KEY_SCHOOLS, []);
      setStorage(
        KEY_SCHOOLS,
        curSchools.map((s) => (s.id === SEED_SCHOOL_ID ? { ...s, student_count: 28 } : s))
      );
    }

    if (window.localStorage.getItem(KEY_ANNOUNCEMENTS)) {
      const seedAnnMap = new Map(SEED_ANNOUNCEMENTS.map((sa) => [sa.id, sa]));
      const curAnns = getStorage<Announcement[]>(KEY_ANNOUNCEMENTS, []);
      setStorage(
        KEY_ANNOUNCEMENTS,
        curAnns
          .filter(
            (a) =>
              !LEGACY_QA_JUNK_IDS.has(a.id) &&
              a.title?.trim().toLowerCase() !== "effe" &&
              a.content?.trim().toLowerCase() !== "efefe"
          )
          .map((a) => {
            const seed = seedAnnMap.get(a.id);
            return seed ? { ...a, recipients_count: seed.recipients_count } : a;
          })
      );
    }

    if (window.localStorage.getItem(KEY_HOMEWORK)) {
      const seedHwMap = new Map(SEED_HOMEWORK.map((sh) => [sh.id, sh]));
      const curHw = getStorage<Homework[]>(KEY_HOMEWORK, []);
      const refreshedHw = curHw.map((h) => {
        const seed = seedHwMap.get(h.id);
        return seed ? { ...h, assigned_date: seed.assigned_date, due_date: seed.due_date } : h;
      });
      seedHwMap.forEach((sh, id) => {
        if (!refreshedHw.some((h) => h.id === id)) refreshedHw.push(sh);
      });
      setStorage(KEY_HOMEWORK, refreshedHw);
    }

    const hwDoneKey = `attendlix_student_hw_done_${SEED_SCHOOL_ID}_std-01`;
    window.localStorage.setItem(hwDoneKey, JSON.stringify(["hw-06"]));

    if (window.localStorage.getItem(KEY_FEE_RECORDS)) {
      const seedFeeMap = new Map(SEED_FEE_RECORDS.map((sf) => [sf.id, sf]));
      const curFees = getStorage<FeeRecord[]>(KEY_FEE_RECORDS, []);
      const cleanedFees = curFees
        .filter(
          (f) =>
            !LEGACY_QA_JUNK_IDS.has(f.id) &&
            !(f.student_id === "std-01" && f.transaction_id === "VER-670224")
        )
        .map((f) => seedFeeMap.get(f.id) || f);
      seedFeeMap.forEach((sf, id) => {
        if (!cleanedFees.some((f) => f.id === id)) cleanedFees.push(sf);
      });
      setStorage(KEY_FEE_RECORDS, dedupeFeeRecords(cleanedFees));
    }

    if (window.localStorage.getItem(KEY_NOTIFICATIONS)) {
      const seedNotifMap = new Map(SEED_NOTIFICATIONS.map((sn) => [sn.id, sn]));
      const curNotifs = getStorage<AppNotification[]>(KEY_NOTIFICATIONS, []);
      const cutoffTs = Date.parse("2026-12-20T14:55:00Z");
      const cleanedNotifs = curNotifs
        .filter((n) => {
          if (LEGACY_QA_JUNK_IDS.has(n.id)) return false;
          if (n.id.startsWith("notif-mx") && new Date(n.created_at).getTime() < cutoffTs) {
            return false;
          }
          return true;
        })
        .map((n) => seedNotifMap.get(n.id) || n);
      seedNotifMap.forEach((sn, id) => {
        if (!cleanedNotifs.some((n) => n.id === id)) cleanedNotifs.push(sn);
      });
      setStorage(KEY_NOTIFICATIONS, cleanedNotifs);
    }

    window.localStorage.setItem(KEY_P0_STORE_VERSION, CURRENT_P0_STORE_VERSION);
  }

  const deletedIds = getDeletedSeedIds();

  if (!window.localStorage.getItem(KEY_SCHOOLS)) {
    setStorage(KEY_SCHOOLS, SEED_SCHOOLS);
  }
  if (!window.localStorage.getItem(KEY_USERS)) {
    setStorage(KEY_USERS, SEED_USERS.filter((u) => !deletedIds.includes(u.id)));
  } else {
    // Ensure Super Admin & all non-deleted seed principals/teachers/students exist in existing stored users
    const currentUsers = getStorage<User[]>(KEY_USERS, []);
    const missingSeedUsers = SEED_USERS.filter(
      (su) =>
        !deletedIds.includes(su.id) &&
        !currentUsers.some(
          (cu) =>
            cu.id === su.id ||
            (cu.identifier && cu.identifier.toLowerCase() === su.identifier.toLowerCase()) ||
            (cu.email && su.email && cu.email.toLowerCase() === su.email.toLowerCase())
        )
    );
    if (missingSeedUsers.length > 0) {
      setStorage(KEY_USERS, [...currentUsers, ...missingSeedUsers]);
    }
  }

  // Smart Sync: Ensure all classes exist
  if (!window.localStorage.getItem(KEY_CLASSES)) {
    setStorage(KEY_CLASSES, SEED_CLASSES.filter((c) => !deletedIds.includes(c.id)));
  } else {
    const cur = getStorage<SchoolClass[]>(KEY_CLASSES, []);
    const missing = SEED_CLASSES.filter(
      (sc) => !deletedIds.includes(sc.id) && !cur.some((c) => c.id === sc.id)
    );
    if (missing.length > 0) {
      setStorage(KEY_CLASSES, [...cur, ...missing]);
    }
  }

  // Smart Sync: Ensure all non-deleted students exist
  if (!window.localStorage.getItem(KEY_STUDENTS)) {
    setStorage(KEY_STUDENTS, SEED_STUDENTS.filter((s) => !deletedIds.includes(s.id)));
  } else {
    const cur = getStorage<Student[]>(KEY_STUDENTS, []);
    const missing = SEED_STUDENTS.filter(
      (ss) => !deletedIds.includes(ss.id) && !cur.some((s) => s.id === ss.id)
    );
    if (missing.length > 0) {
      setStorage(KEY_STUDENTS, [...cur, ...missing]);
    }
  }

  if (!window.localStorage.getItem(KEY_ANNOUNCEMENTS)) {
    setStorage(KEY_ANNOUNCEMENTS, SEED_ANNOUNCEMENTS.filter((a) => !deletedIds.includes(a.id)));
  }

  // Smart Sync: Timetables
  if (!window.localStorage.getItem(KEY_TIMETABLES)) {
    setStorage(KEY_TIMETABLES, SEED_TIMETABLES.filter((st) => !deletedIds.includes(st.id)));
  } else {
    const cur = getStorage<TimetableSlot[]>(KEY_TIMETABLES, []);
    const missing = SEED_TIMETABLES.filter((st) => !deletedIds.includes(st.id) && !cur.some((t) => t.id === st.id));
    if (missing.length > 0) {
      setStorage(KEY_TIMETABLES, [...cur, ...missing]);
    }
  }

  // Smart Sync: Staff Attendance
  if (!window.localStorage.getItem(KEY_STAFF_ATTENDANCE)) {
    setStorage(KEY_STAFF_ATTENDANCE, SEED_STAFF_ATTENDANCE.filter((sa) => !deletedIds.includes(sa.id)));
  } else {
    const cur = getStorage<StaffAttendanceRecord[]>(KEY_STAFF_ATTENDANCE, []);
    const missing = SEED_STAFF_ATTENDANCE.filter((sa) => !deletedIds.includes(sa.id) && !cur.some((a) => a.id === sa.id));
    if (missing.length > 0) {
      setStorage(KEY_STAFF_ATTENDANCE, [...cur, ...missing]);
    }
  }

  // Smart Sync: Exam Marks
  if (!window.localStorage.getItem(KEY_EXAM_MARKS)) {
    setStorage(KEY_EXAM_MARKS, SEED_EXAM_MARKS.filter((sm) => !deletedIds.includes(sm.id)));
  } else {
    const cur = getStorage<ExamMark[]>(KEY_EXAM_MARKS, []);
    const missing = SEED_EXAM_MARKS.filter((sm) => !deletedIds.includes(sm.id) && !cur.some((m) => m.id === sm.id));
    if (missing.length > 0) {
      setStorage(KEY_EXAM_MARKS, [...cur, ...missing]);
    }
  }

  // Smart Sync: Attendance Records (dedupe by student + date + school so Supabase merge never creates duplicates)
  if (!window.localStorage.getItem(KEY_ATTENDANCE)) {
    setStorage(KEY_ATTENDANCE, SEED_ATTENDANCE.filter((sa) => !deletedIds.includes(sa.id)));
  } else {
    const cur = getStorage<AttendanceRecord[]>(KEY_ATTENDANCE, []);
    const existingKeys = new Set(cur.map((a) => `${a.school_id}::${a.student_id}::${a.date}`));
    const missing = SEED_ATTENDANCE.filter(
      (sa) =>
        !deletedIds.includes(sa.id) &&
        !cur.some((a) => a.id === sa.id) &&
        !existingKeys.has(`${sa.school_id}::${sa.student_id}::${sa.date}`)
    );
    if (missing.length > 0) {
      setStorage(KEY_ATTENDANCE, [...cur, ...missing]);
    }
  }

  // Smart Sync: Homework
  if (!window.localStorage.getItem(KEY_HOMEWORK)) {
    setStorage(KEY_HOMEWORK, SEED_HOMEWORK.filter((sh) => !deletedIds.includes(sh.id)));
  } else {
    const cur = getStorage<Homework[]>(KEY_HOMEWORK, []);
    const missing = SEED_HOMEWORK.filter((sh) => !deletedIds.includes(sh.id) && !cur.some((h) => h.id === sh.id));
    if (missing.length > 0) {
      setStorage(KEY_HOMEWORK, [...cur, ...missing]);
    }
  }

  // Smart Sync: Messages (exclude legacy [LEAVE / ABSENCE NOTE] from chat)
  if (!window.localStorage.getItem(KEY_MESSAGES)) {
    setStorage(KEY_MESSAGES, SEED_MESSAGES.filter((sm) => !deletedIds.includes(sm.id)));
  } else {
    const cur = getStorage<ChatMessage[]>(KEY_MESSAGES, []);
    const cleanCur = cur.filter((m) => !isLeaveMessageContent(m.content));
    const missing = SEED_MESSAGES.filter((sm) => !deletedIds.includes(sm.id) && !cleanCur.some((m) => m.id === sm.id));
    if (missing.length > 0 || cleanCur.length !== cur.length) {
      setStorage(KEY_MESSAGES, [...cleanCur, ...missing]);
    }
  }

  // Smart Sync: Fee Records (strict unique key: school_id + student_id + month + year)
  if (!window.localStorage.getItem(KEY_FEE_RECORDS)) {
    setStorage(KEY_FEE_RECORDS, dedupeFeeRecords(SEED_FEE_RECORDS.filter((sf) => !deletedIds.includes(sf.id))));
  } else {
    const cur = dedupeFeeRecords(getStorage<FeeRecord[]>(KEY_FEE_RECORDS, []));
    const existingKeys = new Set(
      cur.map((f) => `${f.school_id}::${f.student_id}::${(f.month || "").trim().toLowerCase()}::${f.year}`)
    );
    const missing = SEED_FEE_RECORDS.filter(
      (sf) =>
        !deletedIds.includes(sf.id) &&
        !cur.some((f) => f.id === sf.id) &&
        !existingKeys.has(`${sf.school_id}::${sf.student_id}::${(sf.month || "").trim().toLowerCase()}::${sf.year}`)
    );
    const merged = dedupeFeeRecords([...cur, ...missing]);
    if (missing.length > 0 || merged.length !== cur.length) {
      setStorage(KEY_FEE_RECORDS, merged);
    }
  }

  if (!window.localStorage.getItem(KEY_NOTIFICATIONS)) {
    setStorage(KEY_NOTIFICATIONS, SEED_NOTIFICATIONS.filter((sn) => !deletedIds.includes(sn.id)));
  }

  // Smart Sync: Student Reports & Teacher Remarks
  if (!window.localStorage.getItem(KEY_STUDENT_REPORTS)) {
    setStorage(KEY_STUDENT_REPORTS, SEED_STUDENT_REPORTS.filter((sr) => !deletedIds.includes(sr.id)));
  } else {
    const cur = getStorage<StudentReport[]>(KEY_STUDENT_REPORTS, []);
    const missing = SEED_STUDENT_REPORTS.filter((sr) => !deletedIds.includes(sr.id) && !cur.some((r) => r.id === sr.id));
    if (missing.length > 0) {
      setStorage(KEY_STUDENT_REPORTS, [...cur, ...missing]);
    }
  }
}

// ----------------------------------------------------
// AUTH & SESSION
// ----------------------------------------------------
export function getCurrentUser(): User | null {
  initializeStore();
  if (typeof window === "undefined") return null;
  const user = getStorage<User | null>(KEY_CURRENT_USER, null);
  if (!user) return null;

  // Enforce active account status check on stored session
  if (user.role !== "SUPER_ADMIN") {
    const users = getStorage<User[]>(KEY_USERS, SEED_USERS);
    const liveUser = users.find((u) => u.id === user.id);
    if (liveUser) {
      if ((liveUser.status || "ACTIVE") !== "ACTIVE") {
        logout();
        return null;
      }
      if (liveUser.role === "STUDENT_PARENT") {
        const students = getStorage<Student[]>(KEY_STUDENTS, SEED_STUDENTS);
        const linkedStudent = students.find(
          (s) => s.school_id === liveUser.school_id && (s.student_id === liveUser.identifier || s.id === liveUser.id)
        );
        if (linkedStudent && (linkedStudent.status || "ACTIVE") !== "ACTIVE") {
          logout();
          return null;
        }
      }
      return liveUser;
    } else if (user.role === "TEACHER" || user.role === "ACCOUNTANT" || user.role === "STUDENT_PARENT") {
      // User was deleted from directory
      logout();
      return null;
    }
  }
  return user;
}

export function setCurrentUser(user: User | null): void {
  setStorage(KEY_CURRENT_USER, user);
  dispatchStoreEvent("attendlix:auth-changed", user);
}

export function logout(): void {
  if (typeof window !== "undefined") {
    window.localStorage.removeItem(KEY_CURRENT_USER);
    dispatchStoreEvent("attendlix:auth-changed", null);
    fetch("/api/auth/session", { method: "DELETE" }).catch(() => {});
  }
}

export async function updateUserProfile(
  userId: string,
  updates: Partial<User>
): Promise<{ success: boolean; user: User | null; error?: string }> {
  initializeStore();
  const users = getStorage<User[]>(KEY_USERS, SEED_USERS);
  const index = users.findIndex((u) => u.id === userId);

  let updatedUser: User | null = null;
  if (index !== -1) {
    users[index] = { ...users[index], ...updates };
    setStorage(KEY_USERS, users);
    updatedUser = users[index];
  }

  const currentUser = getStorage<User | null>(KEY_CURRENT_USER, null);
  if (currentUser && currentUser.id === userId) {
    const merged = { ...currentUser, ...updates };
    setStorage(KEY_CURRENT_USER, merged);
    if (!updatedUser) updatedUser = merged;
  } else if (!currentUser && updatedUser) {
    setStorage(KEY_CURRENT_USER, updatedUser);
  }

  // If avatar_url was updated, also update any matching student record in KEY_STUDENTS scoped to school_id
  if (updates.avatar_url !== undefined) {
    try {
      const students = getStorage<Student[]>(KEY_STUDENTS, SEED_STUDENTS);
      let studentModified = false;
      const targetIdentifier = updatedUser?.identifier || currentUser?.identifier;
      const targetSchoolId = updatedUser?.school_id || currentUser?.school_id;
      const updatedStudents = students.map((s) => {
        if (
          (!targetSchoolId || s.school_id === targetSchoolId) &&
          (s.id === userId ||
            (targetIdentifier && (s.student_id === targetIdentifier || s.id === targetIdentifier)))
        ) {
          studentModified = true;
          return { ...s, avatar_url: updates.avatar_url };
        }
        return s;
      });
      if (studentModified) {
        setStorage(KEY_STUDENTS, updatedStudents);
        dispatchStoreEvent("attendlix:students-updated");
        // Sync to Supabase students table
        let stuQuery = supabase
          .from("students")
          .update({ avatar_url: updates.avatar_url })
          .or(`id.eq.${userId},student_id.eq.${targetIdentifier || userId}`);
        if (targetSchoolId) {
          stuQuery = stuQuery.eq("school_id", targetSchoolId);
        }
        await stuQuery;
      }
    } catch {
      // non-blocking
    }
  }

  // Non-blocking sync to Supabase users table if schema is available
  try {
    const payload: Record<string, any> = {};
    if (updates.name !== undefined) payload.name = updates.name;
    if (updates.phone !== undefined) payload.phone = updates.phone;
    if (updates.email !== undefined) payload.email = updates.email;
    if (updates.avatar_url !== undefined) payload.avatar_url = updates.avatar_url;

    if (Object.keys(payload).length > 0) {
      let userQuery = supabase.from("users").update(payload).eq("id", userId);
      const targetSchoolId = updatedUser?.school_id || currentUser?.school_id;
      if (targetSchoolId) {
        userQuery = userQuery.eq("school_id", targetSchoolId);
      }
      await userQuery;
    }
  } catch {
    // Non-blocking
  }

  dispatchStoreEvent("attendlix:staff-updated");
  return { success: true, user: updatedUser };
}

export async function updateUserPassword(
  newPassword: string
): Promise<{ success: boolean; error?: string }> {
  initializeStore();
  const currentUser = getCurrentUser();
  if (!currentUser) {
    return { success: false, error: "No authenticated user session found." };
  }

  // 1. Update in local storage
  const users = getStorage<User[]>(KEY_USERS, SEED_USERS);
  const index = users.findIndex((u) => u.id === currentUser.id);
  if (index !== -1) {
    users[index] = { ...users[index], tempPassword: newPassword };
    setStorage(KEY_USERS, users);
  }
  const updatedCurrent = { ...currentUser, tempPassword: newPassword };
  setStorage(KEY_CURRENT_USER, updatedCurrent);

  // 2. Update via Supabase Auth (supabase.auth.updateUser)
  try {
    const { error } = await supabase.auth.updateUser({ password: newPassword });
    if (error) {
      console.warn("Supabase auth updateUser:", error.message);
    }
  } catch (err: any) {
    console.warn("Supabase auth error:", err?.message || err);
  }

  // Sync password_hash to users table
  try {
    await supabase.from("users").update({ password_hash: newPassword }).eq("id", currentUser.id);
  } catch (e) {
    // Non-blocking
  }

  return { success: true };
}

export async function loginUser(
  identifier: string,
  password: string
): Promise<{ success: boolean; user?: User; error?: string }> {
  initializeStore();

  // Clean session & school context reset on every login attempt
  logout();

  const cleanId = (identifier || "").trim().toLowerCase();
  const cleanPass = (password || "").trim();

  if (!cleanId || !cleanPass) {
    return {
      success: false,
      error: "Please enter both identifier (email, ID, or phone) and password.",
    };
  }

  // 1. Explicit Super Admin check
  if (
    cleanId === "superadmin@attendlix.com" ||
    cleanId === "superadmin" ||
    cleanId === "super_admin"
  ) {
    if (
      cleanPass !== "admin" &&
      cleanPass !== SEED_SUPER_ADMIN_USER.tempPassword
    ) {
      return { success: false, error: "Incorrect password for Super Admin." };
    }
    setCurrentUser(SEED_SUPER_ADMIN_USER);
    // Ensure Super Admin exists in KEY_USERS storage
    const users = getStorage<User[]>(KEY_USERS, SEED_USERS);
    if (!users.some((u) => u.identifier.toLowerCase() === "superadmin@attendlix.com")) {
      setStorage(KEY_USERS, [SEED_SUPER_ADMIN_USER, ...users]);
    }
    return { success: true, user: SEED_SUPER_ADMIN_USER };
  }

  // 2. Strict Search in local storage
  const users = getStorage<User[]>(KEY_USERS, SEED_USERS);
  const cleanDigits = cleanId.replace(/[^0-9]/g, "");
  const isPhoneSearch =
    cleanDigits.length >= 7 &&
    (cleanId.startsWith("03") ||
      cleanId.startsWith("+92") ||
      cleanId.startsWith("92") ||
      cleanDigits.length >= 10);

  let found = users.find((u) => {
    // Exact identifier match
    if (u.identifier && u.identifier.trim().toLowerCase() === cleanId) return true;
    // Exact email match
    if (u.email && u.email.trim().toLowerCase() === cleanId) return true;
    // Normalized phone match (only when searching with a phone number)
    if (isPhoneSearch && u.phone) {
      const uNorm = normalizePakistaniPhone(u.phone);
      const searchNorm = normalizePakistaniPhone(cleanId);
      if (uNorm && searchNorm && uNorm === searchNorm) return true;
    }
    return false;
  });

  // 3. Check remote Supabase if not found locally
  if (!found) {
    try {
      const { data: dbUsers } = await supabase
        .from("users")
        .select("*")
        .or(`identifier.ilike.${cleanId},email.ilike.${cleanId}`);
      if (dbUsers && dbUsers.length > 0 && dbUsers[0]) {
        const remoteRaw = dbUsers[0] as User & { password_hash?: string };
        const remoteUser: User = {
          ...remoteRaw,
          tempPassword: remoteRaw.tempPassword || remoteRaw.password_hash || undefined,
        };
        found = remoteUser;
        // If user has school_id, ensure that school exists in KEY_SCHOOLS
        if (remoteUser.school_id) {
          const { data: dbSchool } = await supabase
            .from("schools")
            .select("*")
            .eq("id", remoteUser.school_id)
            .single();
          if (dbSchool) {
            const currentSchools = getStorage<School[]>(KEY_SCHOOLS, SEED_SCHOOLS);
            if (!currentSchools.some((s) => s.id === dbSchool.id)) {
              setStorage(KEY_SCHOOLS, [dbSchool, ...currentSchools]);
            }
          }
        }
        // Cache found user in KEY_USERS
        const currentUsers = getStorage<User[]>(KEY_USERS, SEED_USERS);
        if (!currentUsers.some((u) => u.id === remoteUser.id)) {
          setStorage(KEY_USERS, [remoteUser, ...currentUsers]);
        }
      }
    } catch {
      // Non-blocking fallback
    }
  }

  // Strict: If no account matched the provided credentials, fail immediately!
  if (!found) {
    return {
      success: false,
      error: "No account found matching this identifier (Email, ID, or Phone). Please check your credentials.",
    };
  }

  // 4. Strict Account Status Verification (block Suspended / Inactive accounts)
  const accountStatus = (found.status || "ACTIVE").toUpperCase();
  if (accountStatus === "SUSPENDED") {
    return {
      success: false,
      error: "This account has been suspended by school administration. Please contact the Principal's office.",
    };
  }
  if (accountStatus === "INACTIVE") {
    return {
      success: false,
      error: "This account is currently inactive. Please contact the Principal's office to reactivate.",
    };
  }

  // If Student/Parent login, also verify linked Student record status
  if (found.role === "STUDENT_PARENT") {
    const students = getStorage<Student[]>(KEY_STUDENTS, SEED_STUDENTS);
    const linkedStudent = students.find(
      (s) => s.school_id === found!.school_id && (s.student_id === found!.identifier || s.id === found!.id)
    );
    if (linkedStudent) {
      const stuStatus = (linkedStudent.status || "ACTIVE").toUpperCase();
      if (stuStatus === "SUSPENDED") {
        return {
          success: false,
          error: "This student account has been suspended by school administration. Please contact the Principal's office.",
        };
      }
      if (stuStatus === "INACTIVE") {
        return {
          success: false,
          error: "This student account is currently inactive. Please contact the Principal's office.",
        };
      }
    }
  }

  // 5. Strict Password Verification
  const expectedPassword = found.tempPassword || (found as { password_hash?: string }).password_hash;
  if (!expectedPassword || cleanPass !== expectedPassword) {
    return {
      success: false,
      error: "Incorrect password. Please verify and try again.",
    };
  }

  // 5. Accurate Principal & School Binding
  if (found.school_id) {
    const schools = getStorage<School[]>(KEY_SCHOOLS, SEED_SCHOOLS);
    const hasSchool = schools.some((s) => s.id === found.school_id);
    if (!hasSchool) {
      const cleanPrincipalName = found.name?.replace(/\s*\(Principal\)/i, "") || "Principal";
      const newSchoolRecord: School = {
        id: found.school_id,
        name: found.name ? `${cleanPrincipalName}'s School` : "School Portal",
        principal_name: cleanPrincipalName,
        city: "Pakistan",
        phone: found.phone || "0300-0000000",
        email: found.email || `${found.school_id}@attendlix.school`,
        status: "ACTIVE",
        plan: "STANDARD",
        student_count: 0,
        mrr_pkr: 35000,
        created_at: new Date().toISOString(),
      };
      setStorage(KEY_SCHOOLS, [newSchoolRecord, ...schools]);
    }
  }

  // 6. Set Authenticated Session & HTTP-only signed session cookie
  setCurrentUser(found);
  if (typeof window !== "undefined") {
    try {
      await fetch("/api/auth/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ identifier: found.identifier, password: cleanPass }),
      });
    } catch {
      // Non-blocking fallback when offline
    }
  }
  return { success: true, user: found };
}

export function generatePrincipalId(schoolName?: string, city?: string): string {
  let prefix = "PRN";
  if (schoolName && schoolName.trim()) {
    const clean = schoolName.trim().replace(/[^a-zA-Z0-9\s]/g, "");
    const words = clean.split(/\s+/).filter(Boolean);
    if (words.length >= 2) {
      prefix = ("PRN-" + words.map((w) => w[0].toUpperCase()).slice(0, 3).join("")).toUpperCase();
    } else if (words.length === 1 && words[0].length >= 3) {
      prefix = ("PRN-" + words[0].substring(0, 3).toUpperCase());
    } else {
      prefix = "PRN-SCH";
    }
  } else {
    prefix = "PRN-SCH";
  }
  const randomNum = Math.floor(100 + Math.random() * 900);
  return `${prefix}-${randomNum}`;
}

export function generateStrongPassword(): string {
  const charsUpper = "ABCDEFGHJKLMNPQRSTUVWXYZ";
  const charsLower = "abcdefghjkmnpqrstuvwxyz";
  const charsNum = "23456789";
  const charsSpecial = "@#$!%*";

  let pwd = "";
  pwd += charsUpper[Math.floor(Math.random() * charsUpper.length)];
  pwd += charsUpper[Math.floor(Math.random() * charsUpper.length)];
  pwd += charsLower[Math.floor(Math.random() * charsLower.length)];
  pwd += charsLower[Math.floor(Math.random() * charsLower.length)];
  pwd += charsNum[Math.floor(Math.random() * charsNum.length)];
  pwd += charsNum[Math.floor(Math.random() * charsNum.length)];
  pwd += charsSpecial[Math.floor(Math.random() * charsSpecial.length)];
  pwd += charsUpper[Math.floor(Math.random() * charsUpper.length)];

  return pwd
    .split("")
    .sort(() => 0.5 - Math.random())
    .join("");
}

export async function registerSchool(data: {
  schoolName: string;
  principalName: string;
  city: string;
  phone: string;
  email: string;
  password: string;
  principalId?: string;
}): Promise<{ success: boolean; school?: School; user?: User; error?: string }> {
  initializeStore();

  const cleanSchoolName = (data.schoolName || "").trim();
  const cleanPrincipalName = (data.principalName || "").trim();
  const cleanCity = (data.city || "").trim();
  const cleanPhone = (data.phone || "").trim();
  const cleanEmail = (data.email || "").trim().toLowerCase();
  const cleanPassword = (data.password || "").trim();

  if (!cleanSchoolName || !cleanPrincipalName || !cleanCity || !cleanPhone || !cleanEmail || !cleanPassword) {
    return { success: false, error: "Please complete all required school registration fields." };
  }

  const schools = getStorage<School[]>(KEY_SCHOOLS, [SEED_SCHOOL]);
  const users = getStorage<User[]>(KEY_USERS, SEED_USERS);

  const finalPrincipalId = (data.principalId?.trim() || generatePrincipalId(cleanSchoolName, cleanCity));

  if (users.some((u) => u.email?.trim().toLowerCase() === cleanEmail || u.identifier?.trim().toLowerCase() === finalPrincipalId.toLowerCase())) {
    return { success: false, error: "An account with this email or Principal ID already exists. Please sign in or use a different email." };
  }

  const newSchoolId = "sch-" + Math.random().toString(36).substring(2, 9);
  const newSchool: School = {
    id: newSchoolId,
    name: cleanSchoolName,
    principal_name: cleanPrincipalName,
    city: cleanCity,
    phone: cleanPhone,
    email: cleanEmail,
    status: "TRIAL",
    plan: "STANDARD",
    trial_days_left: 14,
    student_count: 0,
    mrr_pkr: 35000,
    created_at: new Date().toISOString(),
  };

  const newPrincipal: User = {
    id: "usr-" + Math.random().toString(36).substring(2, 9),
    school_id: newSchoolId,
    name: cleanPrincipalName,
    identifier: finalPrincipalId,
    phone: cleanPhone,
    email: cleanEmail,
    role: "PRINCIPAL",
    status: "ACTIVE",
    tempPassword: cleanPassword,
    created_at: new Date().toISOString(),
  };

  setStorage(KEY_SCHOOLS, [newSchool, ...schools]);
  setStorage(KEY_USERS, [newPrincipal, ...users]);

  const defaultClasses: SchoolClass[] = [
    { id: "cls-" + Math.random().toString(36).substring(2, 7), school_id: newSchoolId, name: "Grade 1", section: "A", student_count: 0, created_at: new Date().toISOString() },
    { id: "cls-" + Math.random().toString(36).substring(2, 7), school_id: newSchoolId, name: "Grade 2", section: "A", student_count: 0, created_at: new Date().toISOString() },
    { id: "cls-" + Math.random().toString(36).substring(2, 7), school_id: newSchoolId, name: "Grade 8", section: "A", student_count: 0, created_at: new Date().toISOString() },
  ];
  const classes = getStorage<SchoolClass[]>(KEY_CLASSES, SEED_CLASSES);
  setStorage(KEY_CLASSES, [...defaultClasses, ...classes]);

  setCurrentUser(newPrincipal);
  dispatchStoreEvent("attendlix:schools-updated");

  try {
    const { error: schErr } = await supabase.from("schools").insert([{
      id: newSchool.id,
      name: newSchool.name,
      principal_name: newSchool.principal_name,
      city: newSchool.city,
      phone: newSchool.phone,
      email: newSchool.email,
      status: newSchool.status,
      plan: newSchool.plan,
      trial_days_left: newSchool.trial_days_left,
      mrr_pkr: newSchool.mrr_pkr,
    }]);
    if (!schErr) {
      await supabase.from("users").insert([{
        id: newPrincipal.id,
        school_id: newSchool.id,
        name: newPrincipal.name,
        identifier: newPrincipal.identifier,
        phone: newPrincipal.phone,
        email: newPrincipal.email,
        password_hash: cleanPassword,
        role: "PRINCIPAL",
        status: "ACTIVE",
      }]);
      await supabase.from("classes").insert(
        defaultClasses.map((c) => ({
          id: c.id,
          school_id: newSchoolId,
          name: c.name,
          section: c.section,
          created_at: c.created_at,
        }))
      );
    }
  } catch {
    // Non-blocking offline fallback
  }

  return { success: true, school: newSchool, user: newPrincipal };
}

// ----------------------------------------------------
// SCHOOL & STATS
// ----------------------------------------------------
export function getSchool(school_id?: string): School {
  initializeStore();
  const schools = getStorage<School[]>(KEY_SCHOOLS, SEED_SCHOOLS);
  if (!school_id) return schools[0] || SEED_SCHOOLS[0];

  const found = schools.find((s) => s.id === school_id);
  if (found) return found;

  // If matching seed demo school
  if (school_id === SEED_SCHOOL_ID) return SEED_SCHOOLS[0];

  // Provision an accurate, isolated school record for this exact school_id
  const users = getStorage<User[]>(KEY_USERS, SEED_USERS);
  const principalUser =
    users.find((u) => u.school_id === school_id && u.role === "PRINCIPAL") ||
    users.find((u) => u.school_id === school_id);

  const cleanPrincipalName = principalUser?.name?.replace(/\s*\(Principal\)/i, "") || "Principal";
  const newSchoolRecord: School = {
    id: school_id,
    name: principalUser ? `${cleanPrincipalName}'s School` : "School Portal",
    principal_name: cleanPrincipalName,
    city: "Pakistan",
    phone: principalUser?.phone || "0300-0000000",
    email: principalUser?.email || `${school_id}@attendlix.school`,
    status: "ACTIVE",
    plan: "STANDARD",
    student_count: 0,
    mrr_pkr: 35000,
    created_at: new Date().toISOString(),
  };

  setStorage(KEY_SCHOOLS, [newSchoolRecord, ...schools]);
  return newSchoolRecord;
}

export function updateSchoolProfile(school_id: string, updates: Partial<School>): School | null {
  initializeStore();
  const schools = getStorage<School[]>(KEY_SCHOOLS, SEED_SCHOOLS);
  const index = schools.findIndex((s) => s.id === school_id || (school_id === SEED_SCHOOL_ID && s.id === SEED_SCHOOL_ID));
  if (index === -1) return null;

  schools[index] = {
    ...schools[index],
    ...updates,
  };

  setStorage(KEY_SCHOOLS, schools);
  dispatchStoreEvent("attendlix:school-updated");

  const dbPayload: Record<string, any> = {
    name: schools[index].name,
    principal_name: schools[index].principal_name,
    city: schools[index].city,
    phone: schools[index].phone,
    email: schools[index].email,
    address: schools[index].address,
    start_time: schools[index].start_time,
    end_time: schools[index].end_time,
    late_cutoff: schools[index].late_cutoff,
    quiet_hours_start: schools[index].quiet_hours_start,
    quiet_hours_end: schools[index].quiet_hours_end,
    late_fee_amount: schools[index].late_fee_amount,
    rules_and_policies: schools[index].rules_and_policies,
    bank_name: schools[index].bank_name,
    bank_account_title: schools[index].bank_account_title,
    bank_account_number: schools[index].bank_account_number,
    easypaisa_title: schools[index].easypaisa_title,
    easypaisa_number: schools[index].easypaisa_number,
    jazzcash_title: schools[index].jazzcash_title,
    jazzcash_number: schools[index].jazzcash_number,
  };
  runSupabaseBg(() => supabase.from("schools").update(dbPayload).eq("id", schools[index].id));

  return schools[index];
}

export function getOverviewStats(school_id?: string) {
  initializeStore();
  const currentSchoolId = school_id || SEED_SCHOOL_ID;
  const classes = getClasses(currentSchoolId);
  const students = getStudents(currentSchoolId, true);
  const staff = getStaff(currentSchoolId, true);

  const totalStudents = students.length;
  const totalStaff = staff.length;
  const totalClasses = classes.length;
  const totalTeachers = staff.filter((s) => s.role === "TEACHER").length;
  const totalAccountants = staff.filter((s) => s.role === "ACCOUNTANT").length;

  const todayStr = getTodayDateStr();
  const allAtt = getStorage<AttendanceRecord[]>(KEY_ATTENDANCE, SEED_ATTENDANCE).filter(
    (a) => a.school_id === currentSchoolId && a.date === todayStr
  );
  let attendanceTodayPercent = 0;
  if (allAtt.length > 0) {
    const presentLike = allAtt.filter((a) => a.status === "PRESENT" || a.status === "LATE").length;
    attendanceTodayPercent = Math.round((presentLike / allAtt.length) * 1000) / 10;
  }

  const now = new Date();
  const activeMonth = new Intl.DateTimeFormat("en-US", { month: "long" }).format(now);
  const activeYear = now.getFullYear();
  const feeSummary = getFeeSummary(currentSchoolId, activeMonth, activeYear);

  return {
    totalStudents,
    totalTeachers,
    totalAccountants,
    totalStaff,
    totalClasses,
    attendanceTodayPercent,
    feeCollectedPKR: feeSummary.totalCollectedPKR,
    feePendingPKR: feeSummary.totalPendingPKR,
  };
}

// ----------------------------------------------------
// CLASSES & SECTIONS
// ----------------------------------------------------
export function getClasses(school_id?: string): SchoolClass[] {
  initializeStore();
  const targetId = school_id || SEED_SCHOOL_ID;
  const classes = getStorage<SchoolClass[]>(KEY_CLASSES, SEED_CLASSES);
  const students = getStorage<Student[]>(KEY_STUDENTS, SEED_STUDENTS);
  const activeSchoolStudents = students.filter(
    (s) => s.school_id === targetId && (s.status || "ACTIVE") === "ACTIVE"
  );

  return classes
    .filter((c) => c.school_id === targetId)
    .map((c) => {
      const count = activeSchoolStudents.filter((s) => s.class_id === c.id).length;
      return { ...c, student_count: count };
    });
}

export function addClass(school_id: string, name: string, section: string, classTeacherName?: string): SchoolClass {
  initializeStore();
  const newClass: SchoolClass = {
    id: "cls-" + Math.random().toString(36).substring(2, 9),
    school_id,
    name: (name || "").trim(),
    section: (section || "A").trim().toUpperCase(),
    student_count: 0,
    class_teacher_name: classTeacherName?.trim() || "Unassigned",
    created_at: new Date().toISOString(),
  };

  const existing = getStorage<SchoolClass[]>(KEY_CLASSES, SEED_CLASSES);
  const updated = [newClass, ...existing];
  setStorage(KEY_CLASSES, updated);
  dispatchStoreEvent("attendlix:classes-updated");

  // Non-blocking Supabase insert
  runSupabaseBg(() =>
    supabase.from("classes").insert([
      {
        id: newClass.id,
        school_id,
        name: newClass.name,
        section: newClass.section,
        class_teacher_name: newClass.class_teacher_name,
        created_at: newClass.created_at,
      },
    ])
  );

  return newClass;
}

export function updateClass(
  school_id: string,
  classId: string,
  updates: { name: string; section: string; class_teacher_name?: string }
): { success: boolean; classItem?: SchoolClass; error?: string } {
  initializeStore();
  const cleanName = (updates.name || "").trim();
  const cleanSection = (updates.section || "").trim().toUpperCase();
  const cleanTeacher = updates.class_teacher_name?.trim() || "Unassigned";

  if (!cleanName || !cleanSection) {
    return { success: false, error: "Class Name and Section are required." };
  }

  const allClasses = getStorage<SchoolClass[]>(KEY_CLASSES, SEED_CLASSES);
  const idx = allClasses.findIndex((c) => c.id === classId && c.school_id === school_id);
  if (idx === -1) {
    return { success: false, error: "Class record not found." };
  }

  const duplicate = allClasses.find(
    (c) =>
      c.school_id === school_id &&
      c.id !== classId &&
      c.name.trim().toLowerCase() === cleanName.toLowerCase() &&
      c.section.trim().toUpperCase() === cleanSection
  );
  if (duplicate) {
    return {
      success: false,
      error: `${duplicate.name} (Section ${duplicate.section}) already exists in this school.`,
    };
  }

  const updatedClass: SchoolClass = {
    ...allClasses[idx],
    name: cleanName,
    section: cleanSection,
    class_teacher_name: cleanTeacher,
  };
  allClasses[idx] = updatedClass;
  setStorage(KEY_CLASSES, allClasses);

  // Sync class metadata across enrolled students, timetables, and fee records in the same tenant
  const allStudents = getStorage<Student[]>(KEY_STUDENTS, SEED_STUDENTS);
  let studentsChanged = false;
  const syncedStudents = allStudents.map((st) => {
    if (st.school_id === school_id && st.class_id === classId) {
      studentsChanged = true;
      return { ...st, class_name: cleanName, section: cleanSection };
    }
    return st;
  });
  if (studentsChanged) setStorage(KEY_STUDENTS, syncedStudents);

  const allSlots = getStorage<TimetableSlot[]>(KEY_TIMETABLES, SEED_TIMETABLES);
  let slotsChanged = false;
  const syncedSlots = allSlots.map((slot) => {
    if (slot.school_id === school_id && slot.class_id === classId) {
      slotsChanged = true;
      return { ...slot, class_name: cleanName, section: cleanSection };
    }
    return slot;
  });
  if (slotsChanged) setStorage(KEY_TIMETABLES, syncedSlots);

  const allFees = getStorage<FeeRecord[]>(KEY_FEE_RECORDS, SEED_FEE_RECORDS);
  let feesChanged = false;
  const syncedFees = allFees.map((f) => {
    if (f.school_id === school_id && f.class_id === classId) {
      feesChanged = true;
      return { ...f, class_name: cleanName, section: cleanSection };
    }
    return f;
  });
  if (feesChanged) {
    setStorage(KEY_FEE_RECORDS, syncedFees);
    dispatchStoreEvent("attendlix:fees-updated");
  }
  if (studentsChanged) dispatchStoreEvent("attendlix:students-updated");
  if (slotsChanged) dispatchStoreEvent("attendlix:timetable-updated");
  dispatchStoreEvent("attendlix:classes-updated");

  // Non-blocking Supabase updates
  runSupabaseBg(() =>
    supabase
      .from("classes")
      .update({
        name: cleanName,
        section: cleanSection,
        class_teacher_name: cleanTeacher,
      })
      .eq("id", classId)
      .eq("school_id", school_id)
  );
  if (studentsChanged) {
    runSupabaseBg(() =>
      supabase
        .from("students")
        .update({ class_name: cleanName, section: cleanSection })
        .eq("class_id", classId)
        .eq("school_id", school_id)
    );
  }
  if (slotsChanged) {
    runSupabaseBg(() =>
      supabase
        .from("timetables")
        .update({ class_name: cleanName, section: cleanSection })
        .eq("class_id", classId)
        .eq("school_id", school_id)
    );
  }
  if (feesChanged) {
    runSupabaseBg(() =>
      supabase
        .from("fee_records")
        .update({ class_name: cleanName, section: cleanSection })
        .eq("class_id", classId)
        .eq("school_id", school_id)
    );
  }

  return { success: true, classItem: updatedClass };
}

export function deleteClass(
  school_id: string,
  classId: string
): { success: boolean; deletedName?: string; enrolledCount?: number; error?: string } {
  initializeStore();
  const allClasses = getStorage<SchoolClass[]>(KEY_CLASSES, SEED_CLASSES);
  const target = allClasses.find((c) => c.id === classId && c.school_id === school_id);
  if (!target) {
    return { success: false, error: "Class record not found." };
  }

  // Guard: block accidental deletion if students are still enrolled in this class
  const allStudents = getStorage<Student[]>(KEY_STUDENTS, SEED_STUDENTS);
  const enrolledCount = allStudents.filter(
    (s) => s.school_id === school_id && s.class_id === classId
  ).length;

  if (enrolledCount > 0) {
    return {
      success: false,
      enrolledCount,
      error: `Cannot delete ${target.name} (${target.section}) because ${enrolledCount} student(s) are still enrolled. Please transfer or remove all enrolled students first.`,
    };
  }

  markSeedIdsDeleted([target.id]);
  setStorage(
    KEY_CLASSES,
    allClasses.filter((c) => !(c.school_id === school_id && c.id === target.id))
  );

  // Remove orphaned timetable slots for this empty class
  const allSlots = getStorage<TimetableSlot[]>(KEY_TIMETABLES, SEED_TIMETABLES);
  setStorage(
    KEY_TIMETABLES,
    allSlots.filter((slot) => !(slot.school_id === school_id && slot.class_id === target.id))
  );

  dispatchStoreEvent("attendlix:classes-updated");
  dispatchStoreEvent("attendlix:timetable-updated");

  // Non-blocking Supabase cleanup
  runSupabaseBg(() => supabase.from("timetables").delete().eq("class_id", target.id).eq("school_id", school_id));
  runSupabaseBg(() => supabase.from("classes").delete().eq("id", target.id).eq("school_id", school_id));

  return { success: true, deletedName: `${target.name} (${target.section})` };
}

// ----------------------------------------------------
// STAFF (TEACHERS & ACCOUNTANTS)
// ----------------------------------------------------
export function getStaff(school_id?: string, onlyActive: boolean = false): User[] {
  initializeStore();
  const targetId = school_id || SEED_SCHOOL_ID;
  const users = getStorage<User[]>(KEY_USERS, SEED_USERS);
  return users.filter(
    (u) =>
      u.school_id === targetId &&
      (u.role === "TEACHER" || u.role === "ACCOUNTANT") &&
      (!onlyActive || (u.status || "ACTIVE") === "ACTIVE")
  );
}

export function addStaff(
  school_id: string,
  data: { name: string; phone: string; role: "TEACHER" | "ACCOUNTANT"; email?: string }
): { staff: User; rawPassword: string } {
  initializeStore();

  const users = getStorage<User[]>(KEY_USERS, SEED_USERS);
  const existingIds = new Set(users.map((u) => (u.identifier || "").toUpperCase()));
  const prefix = data.role === "TEACHER" ? "TCH" : "ACC";
  let identifier = `${prefix}-${Math.floor(100 + Math.random() * 900)}`;
  for (let i = 0; i < 20 && existingIds.has(identifier); i++) {
    identifier = `${prefix}-${Math.floor(1000 + Math.random() * 9000)}`;
  }
  const generatedPassword = `atx@${Math.floor(1000 + Math.random() * 9000)}`;

  const newStaff: User = {
    id: "usr-" + Math.random().toString(36).substring(2, 9),
    school_id,
    name: (data.name || "").trim(),
    identifier,
    phone: (data.phone || "").trim(),
    email: data.email?.trim() || "",
    role: data.role,
    status: "ACTIVE",
    tempPassword: generatedPassword,
    created_at: new Date().toISOString(),
  };

  setStorage(KEY_USERS, [newStaff, ...users]);
  dispatchStoreEvent("attendlix:staff-updated");

  // Non-blocking Supabase insert
  runSupabaseBg(() =>
    supabase.from("users").insert([
      {
        id: newStaff.id,
        school_id: newStaff.school_id,
        name: newStaff.name,
        identifier: newStaff.identifier,
        phone: newStaff.phone,
        email: newStaff.email,
        role: newStaff.role,
        status: newStaff.status,
        password_hash: generatedPassword,
      },
    ])
  );

  return { staff: newStaff, rawPassword: generatedPassword };
}

export function updateStaffStatus(
  school_id: string,
  userId: string,
  status: AccountStatus
): { success: boolean; staff: User | null } {
  initializeStore();
  const users = getStorage<User[]>(KEY_USERS, SEED_USERS);
  const index = users.findIndex(
    (u) => u.id === userId && u.school_id === school_id && (u.role === "TEACHER" || u.role === "ACCOUNTANT")
  );
  if (index === -1) return { success: false, staff: null };

  users[index] = { ...users[index], status };
  setStorage(KEY_USERS, users);
  dispatchStoreEvent("attendlix:staff-updated");

  const curUser = getStorage<User | null>(KEY_CURRENT_USER, null);
  if (curUser && curUser.id === userId && status !== "ACTIVE") {
    logout();
  }

  runSupabaseBg(() =>
    supabase.from("users").update({ status }).eq("id", userId).eq("school_id", school_id)
  );

  return { success: true, staff: users[index] };
}

export function deleteStaffMember(
  school_id: string,
  userId: string
): { success: boolean; deletedName?: string } {
  initializeStore();
  const users = getStorage<User[]>(KEY_USERS, SEED_USERS);
  const target = users.find(
    (u) => u.id === userId && u.school_id === school_id && (u.role === "TEACHER" || u.role === "ACCOUNTANT")
  );
  if (!target) return { success: false };

  markSeedIdsDeleted([target.id]);

  const updatedUsers = users.filter((u) => !(u.id === userId && u.school_id === school_id));
  setStorage(KEY_USERS, updatedUsers);

  const classes = getStorage<SchoolClass[]>(KEY_CLASSES, SEED_CLASSES);
  const affectedClassIds: string[] = [];
  const updatedClasses = classes.map((c) => {
    if (
      c.school_id === school_id &&
      (c.class_teacher_name || "").trim().toLowerCase() === (target.name || "").trim().toLowerCase()
    ) {
      affectedClassIds.push(c.id);
      return { ...c, class_teacher_name: "Unassigned" };
    }
    return c;
  });
  setStorage(KEY_CLASSES, updatedClasses);

  const timetables = getStorage<TimetableSlot[]>(KEY_TIMETABLES, SEED_TIMETABLES);
  const updatedTimetables = timetables.filter(
    (t) => !(t.school_id === school_id && t.teacher_id === userId)
  );
  setStorage(KEY_TIMETABLES, updatedTimetables);

  const curUser = getStorage<User | null>(KEY_CURRENT_USER, null);
  if (curUser && curUser.id === userId) {
    logout();
  }

  dispatchStoreEvent("attendlix:staff-updated");
  dispatchStoreEvent("attendlix:classes-updated");
  dispatchStoreEvent("attendlix:timetable-updated");

  runSupabaseBg(() => supabase.from("users").delete().eq("id", userId).eq("school_id", school_id));
  runSupabaseBg(() => supabase.from("timetables").delete().eq("teacher_id", userId).eq("school_id", school_id));
  if (affectedClassIds.length > 0) {
    runSupabaseBg(() =>
      supabase
        .from("classes")
        .update({ class_teacher_id: null, class_teacher_name: "Unassigned" })
        .in("id", affectedClassIds)
        .eq("school_id", school_id)
    );
  }

  return { success: true, deletedName: target.name };
}

// ----------------------------------------------------
// STUDENTS & PARENT CREDENTIALS
// ----------------------------------------------------
export function getStudents(school_id?: string, onlyActive: boolean = false): Student[] {
  initializeStore();
  const targetId = school_id || SEED_SCHOOL_ID;
  const students = getStorage<Student[]>(KEY_STUDENTS, SEED_STUDENTS);
  return students.filter(
    (s) => s.school_id === targetId && (!onlyActive || (s.status || "ACTIVE") === "ACTIVE")
  );
}

export function addStudent(
  school_id: string,
  data: { name: string; roll_no: string; class_id: string; parent_whatsapp: string; monthly_fee?: number }
): { student: Student; rawPassword: string } {
  initializeStore();

  const classes = getClasses(school_id);
  const targetClass = classes.find((c) => c.id === data.class_id);

  const students = getStorage<Student[]>(KEY_STUDENTS, SEED_STUDENTS);
  const existingIds = new Set(students.map((s) => (s.student_id || "").toUpperCase()));
  const currentYear = new Date().getFullYear();
  let studentId = `STD-${currentYear}-${Math.floor(100 + Math.random() * 900)}`;
  for (let i = 0; i < 20 && existingIds.has(studentId); i++) {
    studentId = `STD-${currentYear}-${Math.floor(1000 + Math.random() * 9000)}`;
  }

  const generatedPassword = `std@${Math.floor(1000 + Math.random() * 9000)}`;
  const feeAmount = typeof data.monthly_fee === "number" && !isNaN(data.monthly_fee) ? Math.max(0, data.monthly_fee) : 4500;
  const cleanName = (data.name || "").trim();
  const cleanRoll = (data.roll_no || "").trim();
  const cleanPhone = (data.parent_whatsapp || "").trim();

  const newStudent: Student = {
    id: "std-" + Math.random().toString(36).substring(2, 9),
    school_id,
    class_id: data.class_id,
    class_name: targetClass?.name || "Class",
    section: targetClass?.section || "A",
    name: cleanName,
    roll_no: cleanRoll,
    parent_whatsapp: cleanPhone,
    student_id: studentId,
    temp_password: generatedPassword,
    status: "ACTIVE",
    monthly_fee: feeAmount,
    created_at: new Date().toISOString(),
  };

  setStorage(KEY_STUDENTS, [newStudent, ...students]);

  const currentMonth = new Intl.DateTimeFormat("en-US", { month: "long" }).format(new Date());
  const feeRecords = getStorage<FeeRecord[]>(KEY_FEE_RECORDS, SEED_FEE_RECORDS);
  const newFeeRecord: FeeRecord = {
    id: "fee-" + Math.random().toString(36).substring(2, 9),
    school_id,
    student_id: newStudent.id,
    student_name: newStudent.name,
    roll_no: newStudent.roll_no,
    class_id: newStudent.class_id,
    class_name: newStudent.class_name,
    section: newStudent.section,
    parent_whatsapp: newStudent.parent_whatsapp,
    month: currentMonth,
    year: currentYear,
    amount: feeAmount,
    status: "UNPAID",
    created_at: new Date().toISOString(),
  };
  setStorage(KEY_FEE_RECORDS, [newFeeRecord, ...feeRecords]);

  const newParentUser: User = {
    id: "usr-" + Math.random().toString(36).substring(2, 9),
    school_id,
    name: `${cleanName} (Parent)`,
    identifier: studentId,
    phone: cleanPhone,
    role: "STUDENT_PARENT",
    status: "ACTIVE",
    tempPassword: generatedPassword,
    created_at: new Date().toISOString(),
  };

  const users = getStorage<User[]>(KEY_USERS, SEED_USERS);
  setStorage(KEY_USERS, [newParentUser, ...users]);

  dispatchStoreEvent("attendlix:students-updated");
  dispatchStoreEvent("attendlix:fees-updated");

  // Non-blocking Supabase persistence for student, parent user, and initial fee voucher
  runSupabaseBg(() =>
    supabase.from("students").insert([
      {
        id: newStudent.id,
        school_id: newStudent.school_id,
        class_id: newStudent.class_id,
        class_name: newStudent.class_name,
        section: newStudent.section,
        name: newStudent.name,
        roll_no: newStudent.roll_no,
        parent_whatsapp: newStudent.parent_whatsapp,
        student_id: newStudent.student_id,
        user_id: newParentUser.id,
        monthly_fee: newStudent.monthly_fee,
        status: newStudent.status,
        created_at: newStudent.created_at,
      },
    ])
  );
  runSupabaseBg(() =>
    supabase.from("users").insert([
      {
        id: newParentUser.id,
        school_id: newParentUser.school_id,
        name: newParentUser.name,
        identifier: newParentUser.identifier,
        phone: newParentUser.phone,
        role: newParentUser.role,
        status: newParentUser.status,
        password_hash: generatedPassword,
      },
    ])
  );
  syncFeeRecordToSupabase(newFeeRecord);

  return { student: newStudent, rawPassword: generatedPassword };
}

export function updateStudentDetails(
  school_id: string,
  studentId: string,
  data: {
    name: string;
    roll_no: string;
    parent_whatsapp: string;
    monthly_fee?: number;
    class_id?: string;
    status?: AccountStatus;
    status_note?: string;
  }
): { success: boolean; student?: Student; error?: string } {
  initializeStore();
  const cleanName = (data.name || "").trim();
  const cleanRoll = (data.roll_no || "").trim();
  const cleanPhone = (data.parent_whatsapp || "").trim();
  if (!cleanName || !cleanRoll) {
    return { success: false, error: "Student Name and Roll Number are required." };
  }

  const allStudents = getStorage<Student[]>(KEY_STUDENTS, SEED_STUDENTS);
  const idx = allStudents.findIndex(
    (s) => s.school_id === school_id && (s.id === studentId || s.student_id === studentId)
  );
  if (idx === -1) {
    return { success: false, error: "Student record not found." };
  }

  const current = allStudents[idx];
  let targetClassId = current.class_id;
  let targetClassName = current.class_name;
  let targetSection = current.section;

  if (data.class_id && data.class_id !== current.class_id) {
    const targetCls = getClasses(school_id).find((c) => c.id === data.class_id);
    if (!targetCls) {
      return { success: false, error: "Target class/section not found." };
    }
    targetClassId = targetCls.id;
    targetClassName = targetCls.name;
    targetSection = targetCls.section;
  }

  const nextFee =
    typeof data.monthly_fee === "number" && !isNaN(data.monthly_fee)
      ? Math.max(0, data.monthly_fee)
      : current.monthly_fee;

  const nextStatus: AccountStatus = data.status || current.status || "ACTIVE";
  const nextStatusNote =
    nextStatus === "ACTIVE"
      ? undefined
      : data.status_note !== undefined
      ? data.status_note.trim() || undefined
      : current.status_note;

  const updatedStudent: Student = {
    ...current,
    name: cleanName,
    roll_no: cleanRoll,
    parent_whatsapp: cleanPhone,
    monthly_fee: nextFee,
    class_id: targetClassId,
    class_name: targetClassName,
    section: targetSection,
    status: nextStatus,
    status_note: nextStatusNote,
  };

  allStudents[idx] = updatedStudent;
  setStorage(KEY_STUDENTS, allStudents);

  // Sync linked STUDENT_PARENT user account
  const users = getStorage<User[]>(KEY_USERS, SEED_USERS);
  let usersChanged = false;
  let matchedUserId: string | null = null;
  const updatedUsers = users.map((u) => {
    if (
      u.school_id === school_id &&
      u.role === "STUDENT_PARENT" &&
      (u.identifier === updatedStudent.student_id || u.id === updatedStudent.id)
    ) {
      usersChanged = true;
      matchedUserId = u.id;
      return {
        ...u,
        name: cleanName,
        phone: cleanPhone || u.phone,
        status: nextStatus,
      };
    }
    return u;
  });
  if (usersChanged) setStorage(KEY_USERS, updatedUsers);

  const curUser = getStorage<User | null>(KEY_CURRENT_USER, null);
  if (
    curUser &&
    nextStatus !== "ACTIVE" &&
    (curUser.id === matchedUserId || curUser.identifier === updatedStudent.student_id)
  ) {
    logout();
  }

  // Sync UNPAID fee records metadata for this student
  const fees = getStorage<FeeRecord[]>(KEY_FEE_RECORDS, SEED_FEE_RECORDS);
  let feesChanged = false;
  const syncedFees = fees.map((f) => {
    if (f.school_id === school_id && f.student_id === updatedStudent.id) {
      feesChanged = true;
      return {
        ...f,
        student_name: cleanName,
        roll_no: cleanRoll,
        parent_whatsapp: cleanPhone || f.parent_whatsapp,
        class_id: targetClassId,
        class_name: targetClassName,
        section: targetSection,
        ...(f.status === "UNPAID" && typeof nextFee === "number" ? { amount: nextFee } : {}),
      };
    }
    return f;
  });
  if (feesChanged) setStorage(KEY_FEE_RECORDS, syncedFees);

  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event("attendlix:students-updated"));
  }

  // Non-blocking Supabase updates
  try {
    supabase
      .from("students")
      .update({
        name: cleanName,
        roll_no: cleanRoll,
        parent_whatsapp: cleanPhone,
        monthly_fee: nextFee,
        class_id: targetClassId,
        class_name: targetClassName,
        section: targetSection,
        status: nextStatus,
        status_note: nextStatusNote || null,
      })
      .eq("id", updatedStudent.id)
      .eq("school_id", school_id)
      .then(() => {});

    runSupabaseBg(() =>
      supabase
        .from("users")
        .update({ name: cleanName, phone: cleanPhone, status: nextStatus })
        .eq("identifier", updatedStudent.student_id)
        .eq("school_id", school_id)
    );
    if (feesChanged) {
      runSupabaseBg(() =>
        supabase
          .from("fee_records")
          .update({
            student_name: cleanName,
            roll_no: cleanRoll,
            class_id: targetClassId,
            class_name: targetClassName,
            section: targetSection,
          })
          .eq("student_id", updatedStudent.id)
          .eq("school_id", school_id)
      );
      dispatchStoreEvent("attendlix:fees-updated");
    }
  } catch {
    // non-blocking fallback
  }

  return { success: true, student: updatedStudent };
}

export function transferStudentToClass(
  school_id: string,
  studentId: string,
  targetClassId: string,
  newRollNo?: string
): { success: boolean; student?: Student; targetClassName?: string; error?: string } {
  initializeStore();
  const targetCls = getClasses(school_id).find((c) => c.id === targetClassId);
  if (!targetCls) {
    return { success: false, error: "Destination class/section not found." };
  }

  const allStudents = getStorage<Student[]>(KEY_STUDENTS, SEED_STUDENTS);
  const existing = allStudents.find(
    (s) => s.school_id === school_id && (s.id === studentId || s.student_id === studentId)
  );
  if (!existing) {
    return { success: false, error: "Student record not found." };
  }

  const res = updateStudentDetails(school_id, existing.id, {
    name: existing.name,
    roll_no: newRollNo?.trim() || existing.roll_no,
    parent_whatsapp: existing.parent_whatsapp,
    monthly_fee: existing.monthly_fee,
    class_id: targetCls.id,
  });

  if (!res.success || !res.student) {
    return { success: false, error: res.error || "Unable to transfer student." };
  }

  return {
    success: true,
    student: res.student,
    targetClassName: `${targetCls.name} (${targetCls.section})`,
  };
}

export function updateStudent(
  studentId: string,
  updates: Partial<Student>,
  school_id?: string
): { success: boolean; student: Student | null } {
  initializeStore();
  const students = getStorage<Student[]>(KEY_STUDENTS, SEED_STUDENTS);
  const index = students.findIndex(
    (s) =>
      (!school_id || s.school_id === school_id) &&
      (s.id === studentId || s.student_id === studentId)
  );
  if (index === -1) return { success: false, student: null };

  const targetSchoolId = school_id || students[index].school_id;
  students[index] = { ...students[index], ...updates };
  setStorage(KEY_STUDENTS, students);
  dispatchStoreEvent("attendlix:students-updated");

  if (updates.avatar_url !== undefined) {
    const users = getStorage<User[]>(KEY_USERS, SEED_USERS);
    const uIndex = users.findIndex(
      (u) =>
        u.school_id === targetSchoolId &&
        (u.id === studentId || u.identifier === students[index].student_id || u.identifier === studentId)
    );
    if (uIndex !== -1) {
      users[uIndex] = { ...users[uIndex], avatar_url: updates.avatar_url };
      setStorage(KEY_USERS, users);
      runSupabaseBg(() =>
        supabase
          .from("users")
          .update({ avatar_url: updates.avatar_url })
          .eq("id", users[uIndex].id)
          .eq("school_id", targetSchoolId)
      );
    }
    const currentUser = getStorage<User | null>(KEY_CURRENT_USER, null);
    if (
      currentUser &&
      currentUser.school_id === targetSchoolId &&
      (currentUser.id === studentId || currentUser.identifier === students[index].student_id)
    ) {
      setStorage(KEY_CURRENT_USER, { ...currentUser, avatar_url: updates.avatar_url });
    }
    runSupabaseBg(() =>
      supabase
        .from("students")
        .update({ avatar_url: updates.avatar_url })
        .eq("id", students[index].id)
        .eq("school_id", targetSchoolId)
    );
  }

  return { success: true, student: students[index] };
}

export function updateStudentStatus(
  school_id: string,
  studentId: string,
  status: AccountStatus,
  status_note?: string
): { success: boolean; student: Student | null } {
  initializeStore();
  const students = getStorage<Student[]>(KEY_STUDENTS, SEED_STUDENTS);
  const index = students.findIndex(
    (s) => s.school_id === school_id && (s.id === studentId || s.student_id === studentId)
  );
  if (index === -1) return { success: false, student: null };

  const target = students[index];
  const nextNote = status === "ACTIVE" ? undefined : status_note !== undefined ? status_note.trim() || undefined : target.status_note;
  students[index] = { ...target, status, status_note: nextNote };
  setStorage(KEY_STUDENTS, students);

  // Sync linked STUDENT_PARENT user account status
  const users = getStorage<User[]>(KEY_USERS, SEED_USERS);
  let matchedUserId: string | null = null;
  const updatedUsers = users.map((u) => {
    if (
      u.school_id === school_id &&
      u.role === "STUDENT_PARENT" &&
      (u.identifier === target.student_id || u.id === target.id)
    ) {
      matchedUserId = u.id;
      return { ...u, status };
    }
    return u;
  });
  setStorage(KEY_USERS, updatedUsers);

  const curUser = getStorage<User | null>(KEY_CURRENT_USER, null);
  if (curUser && status !== "ACTIVE" && (curUser.id === matchedUserId || curUser.identifier === target.student_id)) {
    logout();
  }

  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event("attendlix:students-updated"));
  }

  // Non-blocking Supabase updates
  try {
    supabase
      .from("students")
      .update({ status, status_note: nextNote || null })
      .eq("id", target.id)
      .eq("school_id", school_id)
      .then(() => {});
    supabase
      .from("users")
      .update({ status })
      .eq("identifier", target.student_id)
      .eq("school_id", school_id)
      .then(() => {});
  } catch {
    // Non-blocking fallback
  }

  return { success: true, student: students[index] };
}

export function bulkUpdateStudentStatus(
  school_id: string,
  studentIds: string[],
  status: AccountStatus,
  statusNote?: string
): { success: boolean; updatedCount: number; status: AccountStatus } {
  initializeStore();
  if (!studentIds || studentIds.length === 0) {
    return { success: false, updatedCount: 0, status };
  }

  const idSet = new Set(studentIds);
  const students = getStorage<Student[]>(KEY_STUDENTS, SEED_STUDENTS);
  const affectedIdentifiers = new Set<string>();
  const affectedTargetIds: string[] = [];
  const nextNote = status === "ACTIVE" ? undefined : statusNote?.trim() || undefined;

  let updatedCount = 0;
  const updatedStudents = students.map((st) => {
    if (st.school_id === school_id && (idSet.has(st.id) || idSet.has(st.student_id))) {
      updatedCount++;
      affectedIdentifiers.add(st.student_id);
      affectedTargetIds.push(st.id);
      return {
        ...st,
        status,
        status_note: nextNote,
      };
    }
    return st;
  });

  if (updatedCount === 0) {
    return { success: false, updatedCount: 0, status };
  }

  setStorage(KEY_STUDENTS, updatedStudents);

  // Sync linked STUDENT_PARENT user accounts
  const users = getStorage<User[]>(KEY_USERS, SEED_USERS);
  const updatedUsers = users.map((u) => {
    if (
      u.school_id === school_id &&
      u.role === "STUDENT_PARENT" &&
      (affectedIdentifiers.has(u.identifier) || idSet.has(u.id))
    ) {
      return { ...u, status };
    }
    return u;
  });
  setStorage(KEY_USERS, updatedUsers);

  const curUser = getStorage<User | null>(KEY_CURRENT_USER, null);
  if (curUser && status !== "ACTIVE" && affectedIdentifiers.has(curUser.identifier)) {
    logout();
  }

  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event("attendlix:students-updated"));
  }

  // Non-blocking Supabase updates
  try {
    if (affectedTargetIds.length > 0) {
      supabase
        .from("students")
        .update({ status, status_note: nextNote || null })
        .in("id", affectedTargetIds)
        .eq("school_id", school_id)
        .then(() => {});
    }
    if (affectedIdentifiers.size > 0) {
      supabase
        .from("users")
        .update({ status })
        .in("identifier", Array.from(affectedIdentifiers))
        .eq("school_id", school_id)
        .then(() => {});
    }
  } catch {
    // non-blocking fallback
  }

  return { success: true, updatedCount, status };
}

export function deleteStudent(
  school_id: string,
  studentId: string
): { success: boolean; deletedName?: string } {
  initializeStore();
  const students = getStorage<Student[]>(KEY_STUDENTS, SEED_STUDENTS);
  const target = students.find(
    (s) => s.school_id === school_id && (s.id === studentId || s.student_id === studentId)
  );
  if (!target) return { success: false };

  // Find linked parent user IDs so we can also blacklist seed IDs if needed
  const users = getStorage<User[]>(KEY_USERS, SEED_USERS);
  const linkedParentIds = users
    .filter(
      (u) =>
        u.school_id === school_id &&
        u.role === "STUDENT_PARENT" &&
        (u.identifier === target.student_id || u.id === target.id)
    )
    .map((u) => u.id);

  markSeedIdsDeleted([target.id, ...linkedParentIds]);

  // 1. Remove student
  setStorage(
    KEY_STUDENTS,
    students.filter((s) => !(s.school_id === school_id && s.id === target.id))
  );

  // 2. Remove linked parent login user(s)
  setStorage(
    KEY_USERS,
    users.filter(
      (u) =>
        !(
          u.school_id === school_id &&
          u.role === "STUDENT_PARENT" &&
          (u.identifier === target.student_id || u.id === target.id)
        )
    )
  );

  // 3. Remove pending UNPAID fee records for deleted student (keep PAID historical receipts intact)
  const feeRecords = getStorage<FeeRecord[]>(KEY_FEE_RECORDS, SEED_FEE_RECORDS);
  const removedFeeIds = feeRecords
    .filter((f) => f.school_id === school_id && f.student_id === target.id && f.status === "UNPAID")
    .map((f) => f.id);
  setStorage(
    KEY_FEE_RECORDS,
    feeRecords.filter(
      (f) => !(f.school_id === school_id && f.student_id === target.id && f.status === "UNPAID")
    )
  );

  // 4. Invalidate active session if matching
  const curUser = getStorage<User | null>(KEY_CURRENT_USER, null);
  if (curUser && (curUser.identifier === target.student_id || linkedParentIds.includes(curUser.id))) {
    logout();
  }

  dispatchStoreEvent("attendlix:students-updated");
  if (removedFeeIds.length > 0) dispatchStoreEvent("attendlix:fees-updated");

  // 5. Non-blocking Supabase cleanup
  runSupabaseBg(() => supabase.from("students").delete().eq("id", target.id).eq("school_id", school_id));
  runSupabaseBg(() => supabase.from("users").delete().eq("identifier", target.student_id).eq("school_id", school_id));
  if (removedFeeIds.length > 0) {
    runSupabaseBg(() =>
      supabase
        .from("fee_records")
        .delete()
        .eq("school_id", school_id)
        .eq("student_id", target.id)
        .eq("status", "UNPAID")
    );
  }

  return { success: true, deletedName: target.name };
}

export function bulkPromoteStudents(
  school_id: string,
  studentIds: string[],
  targetClassId: string,
  newRollNumbers?: Record<string, string>
): { success: boolean; promotedCount: number; targetClassName: string } {
  initializeStore();
  const classes = getClasses(school_id);
  const targetClass = classes.find((c) => c.id === targetClassId);
  if (!targetClass) {
    return { success: false, promotedCount: 0, targetClassName: "" };
  }

  const allStudents = getStorage<Student[]>(KEY_STUDENTS, SEED_STUDENTS);
  let count = 0;

  const updatedStudents = allStudents.map((std) => {
    if (studentIds.includes(std.id) && std.school_id === school_id) {
      count++;
      const newRoll = newRollNumbers && newRollNumbers[std.id] ? newRollNumbers[std.id].trim() : std.roll_no;
      return {
        ...std,
        class_id: targetClass.id,
        class_name: targetClass.name,
        section: targetClass.section,
        roll_no: newRoll || std.roll_no,
      };
    }
    return std;
  });

  setStorage(KEY_STUDENTS, updatedStudents);

  // Sync class metadata on fee records for promoted/transferred students
  const feeRecords = getStorage<FeeRecord[]>(KEY_FEE_RECORDS, SEED_FEE_RECORDS);
  let feesUpdated = false;
  const studentSet = new Set(studentIds);
  const updatedFees = feeRecords.map((f) => {
    if (f.school_id === school_id && studentSet.has(f.student_id)) {
      feesUpdated = true;
      const newRoll = newRollNumbers && newRollNumbers[f.student_id] ? newRollNumbers[f.student_id].trim() : f.roll_no;
      return {
        ...f,
        class_id: targetClass.id,
        class_name: targetClass.name,
        section: targetClass.section,
        roll_no: newRoll || f.roll_no,
      };
    }
    return f;
  });
  if (feesUpdated) {
    setStorage(KEY_FEE_RECORDS, updatedFees);
    dispatchStoreEvent("attendlix:fees-updated");
  }
  dispatchStoreEvent("attendlix:students-updated");
  dispatchStoreEvent("attendlix:classes-updated");

  // Non-blocking sync to Supabase students & fee_records tables
  runSupabaseBg(async () => {
    for (const sId of studentIds) {
      const s = updatedStudents.find((st) => st.id === sId && st.school_id === school_id);
      if (s) {
        await supabase
          .from("students")
          .update({
            class_id: targetClass.id,
            class_name: targetClass.name,
            section: targetClass.section,
            roll_no: s.roll_no,
          })
          .eq("id", s.id)
          .eq("school_id", school_id);
        await supabase
          .from("fee_records")
          .update({
            class_id: targetClass.id,
            class_name: targetClass.name,
            section: targetClass.section,
            roll_no: s.roll_no,
          })
          .eq("student_id", s.id)
          .eq("school_id", school_id);
      }
    }
  });

  return {
    success: true,
    promotedCount: count,
    targetClassName: `${targetClass.name} - Section ${targetClass.section}`,
  };
}

// ----------------------------------------------------
// ANNOUNCEMENTS
// ----------------------------------------------------
export function getAnnouncements(school_id?: string): Announcement[] {
  initializeStore();
  const targetId = school_id || SEED_SCHOOL_ID;
  const announcements = getStorage<Announcement[]>(KEY_ANNOUNCEMENTS, SEED_ANNOUNCEMENTS);
  return announcements.filter((a) => a.school_id === targetId);
}

export function getAnnouncementsForAudience(
  school_id: string | undefined,
  target: "TEACHER" | "STUDENT_PARENT" | "ALL"
): Announcement[] {
  const all = getAnnouncements(school_id);
  if (target === "ALL") return all;
  if (target === "TEACHER") {
    return all.filter((a) => a.audience === "ALL" || a.audience === "STAFF" || a.audience === "TEACHERS");
  }
  if (target === "STUDENT_PARENT") {
    return all.filter((a) => a.audience === "ALL" || a.audience === "PARENTS");
  }
  return all;
}

export function addAnnouncement(
  school_id: string,
  data: {
    title: string;
    content: string;
    audience: "ALL" | "PARENTS" | "STAFF" | "TEACHERS" | "ACCOUNTANTS" | "CLASS";
    priority?: "NORMAL" | "IMPORTANT" | "URGENT";
    class_name?: string;
  }
): Announcement {
  initializeStore();

  const students = getStudents(school_id, true);
  const staff = getStaff(school_id, true);

  let count = students.length;
  if (data.audience === "STAFF" || data.audience === "TEACHERS") {
    count = staff.filter((s) => s.role === "TEACHER" || s.role === "ACCOUNTANT").length;
  } else if (data.audience === "ACCOUNTANTS") {
    count = staff.filter((s) => s.role === "ACCOUNTANT").length;
  } else if (data.audience === "ALL") {
    count = students.length + staff.length;
  }

  const newAnn: Announcement = {
    id: "ann-" + Math.random().toString(36).substring(2, 9),
    school_id,
    title: data.title.trim(),
    content: data.content.trim(),
    audience: data.audience,
    priority: data.priority || "NORMAL",
    class_name: data.class_name,
    whatsapp_fallback_sent: true,
    recipients_count: count > 0 ? count : 35,
    created_at: new Date().toISOString(),
  };

  const list = getStorage<Announcement[]>(KEY_ANNOUNCEMENTS, SEED_ANNOUNCEMENTS);
  setStorage(KEY_ANNOUNCEMENTS, [newAnn, ...list]);

  try {
    supabase
      .from("announcements")
      .insert([
        {
          id: newAnn.id,
          school_id: newAnn.school_id,
          title: newAnn.title,
          content: newAnn.content,
          audience: newAnn.audience,
          priority: newAnn.priority,
          created_at: newAnn.created_at,
        },
      ])
      .then(() => {});
  } catch {
    // Non-blocking fallback
  }

  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent("attendlix:announcements-updated"));
  }

  return newAnn;
}

export function deleteAnnouncement(
  school_id: string,
  announcementId: string
): { success: boolean } {
  initializeStore();
  const list = getStorage<Announcement[]>(KEY_ANNOUNCEMENTS, SEED_ANNOUNCEMENTS);
  const target = list.find((a) => a.id === announcementId && a.school_id === school_id);
  if (!target) return { success: false };

  markSeedIdsDeleted([announcementId]);

  const updated = list.filter((a) => !(a.id === announcementId && a.school_id === school_id));
  setStorage(KEY_ANNOUNCEMENTS, updated);

  try {
    supabase
      .from("announcements")
      .delete()
      .eq("id", announcementId)
      .eq("school_id", school_id)
      .then(() => {});
  } catch {
    // Non-blocking fallback
  }

  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent("attendlix:announcements-updated"));
  }

  return { success: true };
}

// ----------------------------------------------------
// TEACHER MODULE: KEYS & SEEDS
// ----------------------------------------------------
const KEY_ATTENDANCE = "attendlix_attendance_records";
const KEY_OFFLINE_ATTENDANCE_QUEUE = "attendlix_offline_attendance_queue";
const KEY_HOMEWORK = "attendlix_homework_list";
const KEY_EXAM_MARKS = "attendlix_exam_marks_list";
const KEY_MESSAGES = "attendlix_chat_messages";

// Seed Student Attendance Records (Historical & Daily)
export const SEED_ATTENDANCE: AttendanceRecord[] = [
  { id: "att-seed-00", school_id: SEED_SCHOOL_ID, class_id: "cls-01", student_id: "std-01", student_name: "Hamza Naveed", roll_no: "01", date: getTodayDateStr(), status: "PRESENT", remarks: "On time (08:05 AM)", marked_by: "Ms. Sadia Tariq", synced_at: new Date().toISOString() },
  { id: "att-seed-01", school_id: SEED_SCHOOL_ID, class_id: "cls-01", student_id: "std-01", student_name: "Hamza Naveed", roll_no: "01", date: "2026-11-24", status: "PRESENT", remarks: "On time (08:05 AM)", marked_by: "Ms. Sadia Tariq", synced_at: new Date().toISOString() },
  { id: "att-seed-02", school_id: SEED_SCHOOL_ID, class_id: "cls-01", student_id: "std-01", student_name: "Hamza Naveed", roll_no: "01", date: "2026-11-23", status: "PRESENT", remarks: "On time (08:08 AM)", marked_by: "Ms. Sadia Tariq", synced_at: new Date().toISOString() },
  { id: "att-seed-03", school_id: SEED_SCHOOL_ID, class_id: "cls-01", student_id: "std-01", student_name: "Hamza Naveed", roll_no: "01", date: "2026-11-21", status: "PRESENT", remarks: "Saturday Activity Session", marked_by: "Ms. Sadia Tariq", synced_at: new Date().toISOString() },
  { id: "att-seed-04", school_id: SEED_SCHOOL_ID, class_id: "cls-01", student_id: "std-01", student_name: "Hamza Naveed", roll_no: "01", date: "2026-11-20", status: "PRESENT", remarks: "On time (08:02 AM)", marked_by: "Ms. Sadia Tariq", synced_at: new Date().toISOString() },
  { id: "att-seed-05", school_id: SEED_SCHOOL_ID, class_id: "cls-01", student_id: "std-01", student_name: "Hamza Naveed", roll_no: "01", date: "2026-11-19", status: "LATE", remarks: "Arrived at 08:24 AM (Traffic delay on Ring Road)", marked_by: "Ms. Sadia Tariq", synced_at: new Date().toISOString() },
  { id: "att-seed-06", school_id: SEED_SCHOOL_ID, class_id: "cls-01", student_id: "std-01", student_name: "Hamza Naveed", roll_no: "01", date: "2026-11-18", status: "PRESENT", remarks: "On time (08:10 AM)", marked_by: "Ms. Sadia Tariq", synced_at: new Date().toISOString() },
  { id: "att-seed-07", school_id: SEED_SCHOOL_ID, class_id: "cls-01", student_id: "std-01", student_name: "Hamza Naveed", roll_no: "01", date: "2026-11-17", status: "PRESENT", remarks: "On time (08:04 AM)", marked_by: "Ms. Sadia Tariq", synced_at: new Date().toISOString() },
  { id: "att-seed-08", school_id: SEED_SCHOOL_ID, class_id: "cls-01", student_id: "std-01", student_name: "Hamza Naveed", roll_no: "01", date: "2026-11-16", status: "ABSENT", remarks: "Unexcused absence - WhatsApp alert sent to parent", marked_by: "Ms. Sadia Tariq", synced_at: new Date().toISOString() },
  { id: "att-seed-09", school_id: SEED_SCHOOL_ID, class_id: "cls-01", student_id: "std-01", student_name: "Hamza Naveed", roll_no: "01", date: "2026-11-14", status: "PRESENT", remarks: "On time (08:06 AM)", marked_by: "Ms. Sadia Tariq", synced_at: new Date().toISOString() },
  { id: "att-seed-10", school_id: SEED_SCHOOL_ID, class_id: "cls-01", student_id: "std-01", student_name: "Hamza Naveed", roll_no: "01", date: "2026-11-13", status: "PRESENT", remarks: "On time (08:09 AM)", marked_by: "Ms. Sadia Tariq", synced_at: new Date().toISOString() },
  { id: "att-seed-11", school_id: SEED_SCHOOL_ID, class_id: "cls-01", student_id: "std-01", student_name: "Hamza Naveed", roll_no: "01", date: "2026-11-12", status: "LEAVE", remarks: "Medical Leave - Doctor slip submitted", marked_by: "Ms. Sadia Tariq", synced_at: new Date().toISOString() },
  { id: "att-seed-12", school_id: SEED_SCHOOL_ID, class_id: "cls-01", student_id: "std-01", student_name: "Hamza Naveed", roll_no: "01", date: "2026-11-11", status: "PRESENT", remarks: "On time (08:05 AM)", marked_by: "Ms. Sadia Tariq", synced_at: new Date().toISOString() },
  { id: "att-seed-13", school_id: SEED_SCHOOL_ID, class_id: "cls-01", student_id: "std-01", student_name: "Hamza Naveed", roll_no: "01", date: "2026-11-10", status: "PRESENT", remarks: "On time (08:01 AM)", marked_by: "Ms. Sadia Tariq", synced_at: new Date().toISOString() },
  { id: "att-seed-14", school_id: SEED_SCHOOL_ID, class_id: "cls-01", student_id: "std-01", student_name: "Hamza Naveed", roll_no: "01", date: "2026-11-09", status: "PRESENT", remarks: "On time (08:07 AM)", marked_by: "Ms. Sadia Tariq", synced_at: new Date().toISOString() },
  { id: "att-seed-15", school_id: SEED_SCHOOL_ID, class_id: "cls-01", student_id: "std-01", student_name: "Hamza Naveed", roll_no: "01", date: "2026-11-07", status: "PRESENT", remarks: "On time (08:12 AM)", marked_by: "Ms. Sadia Tariq", synced_at: new Date().toISOString() },
  { id: "att-seed-16", school_id: SEED_SCHOOL_ID, class_id: "cls-01", student_id: "std-01", student_name: "Hamza Naveed", roll_no: "01", date: "2026-11-06", status: "PRESENT", remarks: "On time (08:03 AM)", marked_by: "Ms. Sadia Tariq", synced_at: new Date().toISOString() },
  { id: "att-seed-17", school_id: SEED_SCHOOL_ID, class_id: "cls-01", student_id: "std-01", student_name: "Hamza Naveed", roll_no: "01", date: "2026-11-05", status: "PRESENT", remarks: "On time (08:06 AM)", marked_by: "Ms. Sadia Tariq", synced_at: new Date().toISOString() },
  { id: "att-seed-18", school_id: SEED_SCHOOL_ID, class_id: "cls-01", student_id: "std-01", student_name: "Hamza Naveed", roll_no: "01", date: "2026-11-04", status: "LATE", remarks: "Arrived at 08:20 AM (Gate cutoff 08:15 AM)", marked_by: "Ms. Sadia Tariq", synced_at: new Date().toISOString() },
  { id: "att-seed-19", school_id: SEED_SCHOOL_ID, class_id: "cls-01", student_id: "std-01", student_name: "Hamza Naveed", roll_no: "01", date: "2026-11-03", status: "PRESENT", remarks: "On time (08:08 AM)", marked_by: "Ms. Sadia Tariq", synced_at: new Date().toISOString() },
  { id: "att-seed-20", school_id: SEED_SCHOOL_ID, class_id: "cls-01", student_id: "std-01", student_name: "Hamza Naveed", roll_no: "01", date: "2026-11-02", status: "PRESENT", remarks: "On time (08:00 AM)", marked_by: "Ms. Sadia Tariq", synced_at: new Date().toISOString() },
  { id: "att-seed-21", school_id: SEED_SCHOOL_ID, class_id: "cls-01", student_id: "std-01", student_name: "Hamza Naveed", roll_no: "01", date: "2026-10-31", status: "PRESENT", remarks: "On time (08:05 AM)", marked_by: "Ms. Sadia Tariq", synced_at: new Date().toISOString() },
  { id: "att-seed-22", school_id: SEED_SCHOOL_ID, class_id: "cls-01", student_id: "std-01", student_name: "Hamza Naveed", roll_no: "01", date: "2026-10-30", status: "PRESENT", remarks: "On time (08:09 AM)", marked_by: "Ms. Sadia Tariq", synced_at: new Date().toISOString() },
  { id: "att-seed-23", school_id: SEED_SCHOOL_ID, class_id: "cls-01", student_id: "std-01", student_name: "Hamza Naveed", roll_no: "01", date: "2026-10-29", status: "PRESENT", remarks: "On time (08:02 AM)", marked_by: "Ms. Sadia Tariq", synced_at: new Date().toISOString() },
  { id: "att-seed-24", school_id: SEED_SCHOOL_ID, class_id: "cls-01", student_id: "std-01", student_name: "Hamza Naveed", roll_no: "01", date: "2026-10-28", status: "PRESENT", remarks: "On time (08:04 AM)", marked_by: "Ms. Sadia Tariq", synced_at: new Date().toISOString() },
  { id: "att-seed-25", school_id: SEED_SCHOOL_ID, class_id: "cls-01", student_id: "std-01", student_name: "Hamza Naveed", roll_no: "01", date: "2026-10-27", status: "PRESENT", remarks: "On time (08:11 AM)", marked_by: "Ms. Sadia Tariq", synced_at: new Date().toISOString() },
  { id: "att-seed-26", school_id: SEED_SCHOOL_ID, class_id: "cls-01", student_id: "std-01", student_name: "Hamza Naveed", roll_no: "01", date: "2026-10-26", status: "ABSENT", remarks: "Fever reported by parent on WhatsApp", marked_by: "Ms. Sadia Tariq", synced_at: new Date().toISOString() },
  { id: "att-seed-27", school_id: SEED_SCHOOL_ID, class_id: "cls-01", student_id: "std-01", student_name: "Hamza Naveed", roll_no: "01", date: "2026-10-24", status: "PRESENT", remarks: "On time (08:07 AM)", marked_by: "Ms. Sadia Tariq", synced_at: new Date().toISOString() },
  { id: "att-seed-28", school_id: SEED_SCHOOL_ID, class_id: "cls-01", student_id: "std-01", student_name: "Hamza Naveed", roll_no: "01", date: "2026-10-23", status: "PRESENT", remarks: "On time (08:03 AM)", marked_by: "Ms. Sadia Tariq", synced_at: new Date().toISOString() },
  { id: "att-seed-29", school_id: SEED_SCHOOL_ID, class_id: "cls-01", student_id: "std-01", student_name: "Hamza Naveed", roll_no: "01", date: "2026-10-22", status: "PRESENT", remarks: "On time (08:05 AM)", marked_by: "Ms. Sadia Tariq", synced_at: new Date().toISOString() },
  { id: "att-seed-30", school_id: SEED_SCHOOL_ID, class_id: "cls-01", student_id: "std-01", student_name: "Hamza Naveed", roll_no: "01", date: "2026-10-21", status: "LATE", remarks: "Arrived at 08:22 AM (Punctuality notice)", marked_by: "Ms. Sadia Tariq", synced_at: new Date().toISOString() },
  { id: "att-seed-31", school_id: SEED_SCHOOL_ID, class_id: "cls-01", student_id: "std-01", student_name: "Hamza Naveed", roll_no: "01", date: "2026-10-20", status: "PRESENT", remarks: "On time (08:04 AM)", marked_by: "Ms. Sadia Tariq", synced_at: new Date().toISOString() },
  { id: "att-seed-32", school_id: SEED_SCHOOL_ID, class_id: "cls-01", student_id: "std-01", student_name: "Hamza Naveed", roll_no: "01", date: "2026-10-19", status: "PRESENT", remarks: "On time (08:06 AM)", marked_by: "Ms. Sadia Tariq", synced_at: new Date().toISOString() },
  { id: "att-seed-33", school_id: SEED_SCHOOL_ID, class_id: "cls-01", student_id: "std-01", student_name: "Hamza Naveed", roll_no: "01", date: "2026-10-17", status: "PRESENT", remarks: "On time (08:00 AM)", marked_by: "Ms. Sadia Tariq", synced_at: new Date().toISOString() },
  { id: "att-seed-34", school_id: SEED_SCHOOL_ID, class_id: "cls-01", student_id: "std-01", student_name: "Hamza Naveed", roll_no: "01", date: "2026-10-16", status: "PRESENT", remarks: "On time (08:08 AM)", marked_by: "Ms. Sadia Tariq", synced_at: new Date().toISOString() },
  { id: "att-seed-35", school_id: SEED_SCHOOL_ID, class_id: "cls-01", student_id: "std-01", student_name: "Hamza Naveed", roll_no: "01", date: "2026-10-15", status: "LEAVE", remarks: "Family wedding leave approved", marked_by: "Ms. Sadia Tariq", synced_at: new Date().toISOString() },
  { id: "att-seed-36", school_id: SEED_SCHOOL_ID, class_id: "cls-01", student_id: "std-01", student_name: "Hamza Naveed", roll_no: "01", date: "2026-10-14", status: "PRESENT", remarks: "On time (08:02 AM)", marked_by: "Ms. Sadia Tariq", synced_at: new Date().toISOString() },

  // --- Today's Class Attendance for cls-01 (Grade 8 - A) ---
  { id: "att-cls01-today-02", school_id: SEED_SCHOOL_ID, class_id: "cls-01", student_id: "std-02", student_name: "Ayesha Noor", roll_no: "02", date: getTodayDateStr(), status: "PRESENT", remarks: "On time (08:02 AM)", marked_by: "Ms. Sadia Tariq", synced_at: new Date().toISOString() },
  { id: "att-cls01-today-03", school_id: SEED_SCHOOL_ID, class_id: "cls-01", student_id: "std-03", student_name: "Bilal Zubair", roll_no: "03", date: getTodayDateStr(), status: "ABSENT", remarks: "Unexcused absence - Follow-up requested", marked_by: "Ms. Sadia Tariq", synced_at: new Date().toISOString() },
  { id: "att-cls01-today-04", school_id: SEED_SCHOOL_ID, class_id: "cls-01", student_id: "std-04", student_name: "Maryam Khan", roll_no: "04", date: getTodayDateStr(), status: "PRESENT", remarks: "On time (08:07 AM)", marked_by: "Ms. Sadia Tariq", synced_at: new Date().toISOString() },
  { id: "att-cls01-today-05", school_id: SEED_SCHOOL_ID, class_id: "cls-01", student_id: "std-05", student_name: "Daniyal Tariq", roll_no: "05", date: getTodayDateStr(), status: "LEAVE", remarks: "Medical absence note submitted by parent", marked_by: "Ms. Sadia Tariq", synced_at: new Date().toISOString() },
  { id: "att-cls01-today-06", school_id: SEED_SCHOOL_ID, class_id: "cls-01", student_id: "std-06", student_name: "Hania Faisal", roll_no: "06", date: getTodayDateStr(), status: "PRESENT", remarks: "On time (08:00 AM)", marked_by: "Ms. Sadia Tariq", synced_at: new Date().toISOString() },

  // --- Yesterday's Class Attendance for cls-01 (Grade 8 - A) ---
  { id: "att-cls01-yest-02", school_id: SEED_SCHOOL_ID, class_id: "cls-01", student_id: "std-02", student_name: "Ayesha Noor", roll_no: "02", date: getPastDateStr(1), status: "PRESENT", remarks: "On time (08:05 AM)", marked_by: "Ms. Sadia Tariq", synced_at: new Date().toISOString() },
  { id: "att-cls01-yest-03", school_id: SEED_SCHOOL_ID, class_id: "cls-01", student_id: "std-03", student_name: "Bilal Zubair", roll_no: "03", date: getPastDateStr(1), status: "PRESENT", remarks: "On time (08:06 AM)", marked_by: "Ms. Sadia Tariq", synced_at: new Date().toISOString() },
  { id: "att-cls01-yest-04", school_id: SEED_SCHOOL_ID, class_id: "cls-01", student_id: "std-04", student_name: "Maryam Khan", roll_no: "04", date: getPastDateStr(1), status: "PRESENT", remarks: "On time (08:03 AM)", marked_by: "Ms. Sadia Tariq", synced_at: new Date().toISOString() },
  { id: "att-cls01-yest-05", school_id: SEED_SCHOOL_ID, class_id: "cls-01", student_id: "std-05", student_name: "Daniyal Tariq", roll_no: "05", date: getPastDateStr(1), status: "PRESENT", remarks: "On time (08:04 AM)", marked_by: "Ms. Sadia Tariq", synced_at: new Date().toISOString() },
  { id: "att-cls01-yest-06", school_id: SEED_SCHOOL_ID, class_id: "cls-01", student_id: "std-06", student_name: "Hania Faisal", roll_no: "06", date: getPastDateStr(1), status: "LATE", remarks: "Arrived at 08:22 AM (Traffic)", marked_by: "Ms. Sadia Tariq", synced_at: new Date().toISOString() },

  // --- Today's Attendance for cls-02 (Grade 8 - B) ---
  { id: "att-cls02-today-07", school_id: SEED_SCHOOL_ID, class_id: "cls-02", student_id: "std-07", student_name: "Saad Farooq", roll_no: "01", date: getTodayDateStr(), status: "PRESENT", remarks: "On time (08:04 AM)", marked_by: "Sir Kamran", synced_at: new Date().toISOString() },
  { id: "att-cls02-today-08", school_id: SEED_SCHOOL_ID, class_id: "cls-02", student_id: "std-08", student_name: "Zoya Rehman", roll_no: "02", date: getTodayDateStr(), status: "PRESENT", remarks: "On time (08:06 AM)", marked_by: "Sir Kamran", synced_at: new Date().toISOString() },
  { id: "att-cls02-today-09", school_id: SEED_SCHOOL_ID, class_id: "cls-02", student_id: "std-09", student_name: "Abdullah Shafiq", roll_no: "03", date: getTodayDateStr(), status: "ABSENT", remarks: "Fever reported on parent chat", marked_by: "Sir Kamran", synced_at: new Date().toISOString() },
  { id: "att-cls02-today-10", school_id: SEED_SCHOOL_ID, class_id: "cls-02", student_id: "std-10", student_name: "Fatima Zahra", roll_no: "04", date: getTodayDateStr(), status: "PRESENT", remarks: "On time (08:03 AM)", marked_by: "Sir Kamran", synced_at: new Date().toISOString() },
  { id: "att-cls02-today-11", school_id: SEED_SCHOOL_ID, class_id: "cls-02", student_id: "std-11", student_name: "Umar Daraz", roll_no: "05", date: getTodayDateStr(), status: "PRESENT", remarks: "On time (08:05 AM)", marked_by: "Sir Kamran", synced_at: new Date().toISOString() },

  // --- Today's Attendance for cls-03 (Grade 9 Science - A) ---
  { id: "att-cls03-today-12", school_id: SEED_SCHOOL_ID, class_id: "cls-03", student_id: "std-12", student_name: "Zainab Fatima", roll_no: "01", date: getTodayDateStr(), status: "LEAVE", remarks: "Family wedding leave approved", marked_by: "Ms. Nida", synced_at: new Date().toISOString() },
  { id: "att-cls03-today-13", school_id: SEED_SCHOOL_ID, class_id: "cls-03", student_id: "std-13", student_name: "Ali Raza", roll_no: "02", date: getTodayDateStr(), status: "PRESENT", remarks: "On time (08:02 AM)", marked_by: "Ms. Nida", synced_at: new Date().toISOString() },
  { id: "att-cls03-today-14", school_id: SEED_SCHOOL_ID, class_id: "cls-03", student_id: "std-14", student_name: "Mahnoor Aslam", roll_no: "03", date: getTodayDateStr(), status: "PRESENT", remarks: "On time (08:05 AM)", marked_by: "Ms. Nida", synced_at: new Date().toISOString() },
  { id: "att-cls03-today-15", school_id: SEED_SCHOOL_ID, class_id: "cls-03", student_id: "std-15", student_name: "Shahzaib Hassan", roll_no: "04", date: getTodayDateStr(), status: "PRESENT", remarks: "On time (08:08 AM)", marked_by: "Ms. Nida", synced_at: new Date().toISOString() },
  { id: "att-cls03-today-16", school_id: SEED_SCHOOL_ID, class_id: "cls-03", student_id: "std-16", student_name: "Eshal Waqas", roll_no: "05", date: getTodayDateStr(), status: "PRESENT", remarks: "On time (08:00 AM)", marked_by: "Ms. Nida", synced_at: new Date().toISOString() },

  // --- Today's Attendance for cls-05 (Grade 1 - A) ---
  { id: "att-cls05-today-21", school_id: SEED_SCHOOL_ID, class_id: "cls-05", student_id: "std-21", student_name: "Rayan Ahmed", roll_no: "01", date: getTodayDateStr(), status: "PRESENT", remarks: "On time (08:10 AM)", marked_by: "Ms. Zainab Qureshi", synced_at: new Date().toISOString() },
  { id: "att-cls05-today-22", school_id: SEED_SCHOOL_ID, class_id: "cls-05", student_id: "std-22", student_name: "Anaya Imran", roll_no: "02", date: getTodayDateStr(), status: "PRESENT", remarks: "On time (08:08 AM)", marked_by: "Ms. Zainab Qureshi", synced_at: new Date().toISOString() },
  { id: "att-cls05-today-23", school_id: SEED_SCHOOL_ID, class_id: "cls-05", student_id: "std-23", student_name: "Musa Bilal", roll_no: "03", date: getTodayDateStr(), status: "ABSENT", remarks: "No advance notice received", marked_by: "Ms. Zainab Qureshi", synced_at: new Date().toISOString() },
  { id: "att-cls05-today-24", school_id: SEED_SCHOOL_ID, class_id: "cls-05", student_id: "std-24", student_name: "Meerab Shah", roll_no: "04", date: getTodayDateStr(), status: "PRESENT", remarks: "On time (08:05 AM)", marked_by: "Ms. Zainab Qureshi", synced_at: new Date().toISOString() },
  // Note: cls-04 (Matric Part 2) & cls-06 (Grade 5 - A) intentionally have NO records today for Principal Pending Roll-Calls!
  // Coherent recent Mon–Sat school-day history (skips Sundays, no missing school days)
  ...[1, 2, 3, 4, 5, 6].flatMap((schoolDaysAgo) => {
    const dStr = getPastSchoolDayStr(schoolDaysAgo);
    return [
      { id: `att-hist-01-d${schoolDaysAgo}`, school_id: SEED_SCHOOL_ID, class_id: "cls-01", student_id: "std-01", student_name: "Hamza Naveed", roll_no: "01", date: dStr, status: "PRESENT" as const, remarks: "On time (08:04 AM)", marked_by: "Ms. Sadia Tariq", synced_at: new Date().toISOString() },
      { id: `att-hist-02-d${schoolDaysAgo}`, school_id: SEED_SCHOOL_ID, class_id: "cls-01", student_id: "std-02", student_name: "Ayesha Noor", roll_no: "02", date: dStr, status: "PRESENT" as const, remarks: "On time (08:06 AM)", marked_by: "Ms. Sadia Tariq", synced_at: new Date().toISOString() },
      { id: `att-hist-03-d${schoolDaysAgo}`, school_id: SEED_SCHOOL_ID, class_id: "cls-01", student_id: "std-03", student_name: "Bilal Zubair", roll_no: "03", date: dStr, status: schoolDaysAgo === 2 ? ("ABSENT" as const) : ("PRESENT" as const), remarks: schoolDaysAgo === 2 ? "Absent" : "On time", marked_by: "Ms. Sadia Tariq", synced_at: new Date().toISOString() },
      { id: `att-hist-07-d${schoolDaysAgo}`, school_id: SEED_SCHOOL_ID, class_id: "cls-02", student_id: "std-07", student_name: "Saad Farooq", roll_no: "01", date: dStr, status: "PRESENT" as const, remarks: "On time (08:05 AM)", marked_by: "Sir Kamran", synced_at: new Date().toISOString() },
      { id: `att-hist-08-d${schoolDaysAgo}`, school_id: SEED_SCHOOL_ID, class_id: "cls-02", student_id: "std-08", student_name: "Zoya Rehman", roll_no: "02", date: dStr, status: schoolDaysAgo === 3 ? ("LATE" as const) : ("PRESENT" as const), remarks: "Morning roll-call", marked_by: "Sir Kamran", synced_at: new Date().toISOString() },
      { id: `att-hist-12-d${schoolDaysAgo}`, school_id: SEED_SCHOOL_ID, class_id: "cls-03", student_id: "std-12", student_name: "Zainab Fatima", roll_no: "01", date: dStr, status: "PRESENT" as const, remarks: "On time (08:02 AM)", marked_by: "Ms. Nida", synced_at: new Date().toISOString() },
      { id: `att-hist-13-d${schoolDaysAgo}`, school_id: SEED_SCHOOL_ID, class_id: "cls-03", student_id: "std-13", student_name: "Ali Raza", roll_no: "02", date: dStr, status: schoolDaysAgo === 5 ? ("ABSENT" as const) : ("PRESENT" as const), remarks: "Morning roll-call", marked_by: "Ms. Nida", synced_at: new Date().toISOString() },
      { id: `att-hist-21-d${schoolDaysAgo}`, school_id: SEED_SCHOOL_ID, class_id: "cls-05", student_id: "std-21", student_name: "Rayan Ahmed", roll_no: "01", date: dStr, status: "PRESENT" as const, remarks: "On time (08:07 AM)", marked_by: "Ms. Zainab Qureshi", synced_at: new Date().toISOString() },
    ];
  }),
];

// Seed Homework
const SEED_HOMEWORK: Homework[] = [
  {
    id: "hw-01",
    school_id: SEED_SCHOOL_ID,
    class_id: "cls-01",
    subject: "Mathematics",
    title: "Exercise 4.2 - Algebraic Equations",
    description: "Complete Questions 1 through 6 in your neat notebooks. Show all rough work.",
    assigned_date: getTodayDateStr(),
    due_date: getTodayDateStr(),
    created_at: new Date().toISOString(),
  },
  {
    id: "hw-02",
    school_id: SEED_SCHOOL_ID,
    class_id: "cls-01",
    subject: "Urdu",
    title: "سبق 'قائد اعظم رحمتہ اللہ علیہ' کے سوالات",
    description: "کتاب کے صفحہ نمبر 45 پر دیے گئے سوال نمبر 1 تا 4 کے جوابات تحریر کریں۔",
    assigned_date: getTodayDateStr(),
    due_date: getTomorrowDateStr(),
    created_at: new Date().toISOString(),
  },
  {
    id: "hw-03",
    school_id: SEED_SCHOOL_ID,
    class_id: "cls-01",
    subject: "Science",
    title: "Photosynthesis Diagram & Definitions",
    description: "Draw the labeled diagram of plant cell photosynthesis and memorize definitions.",
    assigned_date: getPastDateStr(1),
    due_date: getPastDateStr(1),
    created_at: new Date(Date.now() - 86400000).toISOString(),
  },
  {
    id: "hw-04",
    school_id: SEED_SCHOOL_ID,
    class_id: "cls-01",
    subject: "English",
    title: "Unit 3 Comprehension & Vocabulary",
    description: "Read Chapter 3 carefully and solve vocabulary exercises A & B on Page 32.",
    assigned_date: getPastDateStr(2),
    due_date: getPastDateStr(2),
    created_at: new Date(Date.now() - 86400000 * 2).toISOString(),
  },
  {
    id: "hw-05",
    school_id: SEED_SCHOOL_ID,
    class_id: "cls-01",
    subject: "Islamiyat",
    title: "حفظ سورۃ الفلق مع ترجمہ",
    description: "سورۃ الفلق زبانی ترجمہ کے ساتھ یاد کریں۔ صبح اسمبلی میں جائزہ لیا جائے گا۔",
    assigned_date: getPastDateStr(3),
    due_date: getPastDateStr(3),
    created_at: new Date(Date.now() - 86400000 * 3).toISOString(),
  },
  {
    id: "hw-06",
    school_id: SEED_SCHOOL_ID,
    class_id: "cls-01",
    subject: "Computer Science",
    title: "Chapter 2: Algorithms & Flowcharts",
    description: "Draw flowchart for finding the largest of three numbers in homework copy.",
    assigned_date: getPastDateStr(4),
    due_date: getPastDateStr(4),
    created_at: new Date(Date.now() - 86400000 * 4).toISOString(),
  },
  {
    id: "hw-07",
    school_id: SEED_SCHOOL_ID,
    class_id: "cls-03",
    subject: "Physics",
    title: "Newton's Laws Numerical Problems (Chapter 3)",
    description: "Solve problems 3.1 to 3.5 from textbook page 74. Show formula and units.",
    assigned_date: getTodayDateStr(),
    due_date: getTodayDateStr(),
    created_at: new Date().toISOString(),
  },
  {
    id: "hw-08",
    school_id: SEED_SCHOOL_ID,
    class_id: "cls-03",
    subject: "Chemistry",
    title: "Electronic Configuration (Bohr Model)",
    description: "Draw electronic configuration for first 20 elements in neat homework copy.",
    assigned_date: getTodayDateStr(),
    due_date: getTodayDateStr(),
    created_at: new Date().toISOString(),
  },
];

// Seed Exam Marks
const SEED_EXAM_MARKS: ExamMark[] = [
  // --- Mid-Term Examination 2026 (Hamza Naveed std-01) ---
  {
    id: "exm-mid-01",
    school_id: SEED_SCHOOL_ID,
    class_id: "cls-01",
    student_id: "std-01",
    student_name: "Hamza Naveed",
    roll_no: "01",
    exam_name: "Mid-Term Examination 2026",
    exam_type: "MID_TERM",
    subject: "Mathematics",
    total_marks: 100,
    obtained_marks: 92,
    remarks: "Exceptional grasp of algebra and geometric proofs. Keep it up!",
    created_at: new Date(Date.now() - 86400000 * 14).toISOString(),
  },
  {
    id: "exm-mid-02",
    school_id: SEED_SCHOOL_ID,
    class_id: "cls-01",
    student_id: "std-01",
    student_name: "Hamza Naveed",
    roll_no: "01",
    exam_name: "Mid-Term Examination 2026",
    exam_type: "MID_TERM",
    subject: "General Science",
    total_marks: 100,
    obtained_marks: 94,
    remarks: "Brilliant score in physics numericals and plant cell diagrams.",
    created_at: new Date(Date.now() - 86400000 * 13).toISOString(),
  },
  {
    id: "exm-mid-03",
    school_id: SEED_SCHOOL_ID,
    class_id: "cls-01",
    student_id: "std-01",
    student_name: "Hamza Naveed",
    roll_no: "01",
    exam_name: "Mid-Term Examination 2026",
    exam_type: "MID_TERM",
    subject: "English",
    total_marks: 100,
    obtained_marks: 86,
    remarks: "Strong reading comprehension. Focus slightly more on essay structure.",
    created_at: new Date(Date.now() - 86400000 * 12).toISOString(),
  },
  {
    id: "exm-mid-04",
    school_id: SEED_SCHOOL_ID,
    class_id: "cls-01",
    student_id: "std-01",
    student_name: "Hamza Naveed",
    roll_no: "01",
    exam_name: "Mid-Term Examination 2026",
    exam_type: "MID_TERM",
    subject: "Urdu",
    total_marks: 100,
    obtained_marks: 88,
    remarks: "بہترین ذخیرہ الفاظ اور خوشخطی۔ قواعد میں بہت اچھی گرفت ہے۔",
    created_at: new Date(Date.now() - 86400000 * 11).toISOString(),
  },
  {
    id: "exm-mid-05",
    school_id: SEED_SCHOOL_ID,
    class_id: "cls-01",
    student_id: "std-01",
    student_name: "Hamza Naveed",
    roll_no: "01",
    exam_name: "Mid-Term Examination 2026",
    exam_type: "MID_TERM",
    subject: "Computer Science",
    total_marks: 100,
    obtained_marks: 96,
    remarks: "Top ranker! Logical problem-solving and flowcharting skills are outstanding.",
    created_at: new Date(Date.now() - 86400000 * 10).toISOString(),
  },
  {
    id: "exm-mid-06",
    school_id: SEED_SCHOOL_ID,
    class_id: "cls-01",
    student_id: "std-01",
    student_name: "Hamza Naveed",
    roll_no: "01",
    exam_name: "Mid-Term Examination 2026",
    exam_type: "MID_TERM",
    subject: "Islamiyat",
    total_marks: 50,
    obtained_marks: 47,
    remarks: "ماشاءاللہ، حفظ، ترجمہ اور تشریح سب میں قابلِ ستائش کارکردگی۔",
    created_at: new Date(Date.now() - 86400000 * 9).toISOString(),
  },

  // --- Monthly Tests (October) (Hamza Naveed std-01) ---
  {
    id: "exm-mth-01",
    school_id: SEED_SCHOOL_ID,
    class_id: "cls-01",
    student_id: "std-01",
    student_name: "Hamza Naveed",
    roll_no: "01",
    exam_name: "Monthly Test (October)",
    exam_type: "MONTHLY_TEST",
    subject: "Mathematics",
    total_marks: 50,
    obtained_marks: 46,
    remarks: "Accurate formulas and clear rough work.",
    created_at: new Date(Date.now() - 86400000 * 32).toISOString(),
  },
  {
    id: "exm-mth-02",
    school_id: SEED_SCHOOL_ID,
    class_id: "cls-01",
    student_id: "std-01",
    student_name: "Hamza Naveed",
    roll_no: "01",
    exam_name: "Monthly Test (October)",
    exam_type: "MONTHLY_TEST",
    subject: "English",
    total_marks: 50,
    obtained_marks: 42,
    remarks: "Good vocabulary. Practice creative story writing.",
    created_at: new Date(Date.now() - 86400000 * 31).toISOString(),
  },
  {
    id: "exm-mth-03",
    school_id: SEED_SCHOOL_ID,
    class_id: "cls-01",
    student_id: "std-01",
    student_name: "Hamza Naveed",
    roll_no: "01",
    exam_name: "Monthly Test (October)",
    exam_type: "MONTHLY_TEST",
    subject: "Urdu",
    total_marks: 50,
    obtained_marks: 45,
    remarks: "عمدہ املا اور بر وقت تحریر۔",
    created_at: new Date(Date.now() - 86400000 * 30).toISOString(),
  },
  {
    id: "exm-mth-04",
    school_id: SEED_SCHOOL_ID,
    class_id: "cls-01",
    student_id: "std-01",
    student_name: "Hamza Naveed",
    roll_no: "01",
    exam_name: "Monthly Test (October)",
    exam_type: "MONTHLY_TEST",
    subject: "General Science",
    total_marks: 50,
    obtained_marks: 48,
    remarks: "Very neat labeling and thorough definitions.",
    created_at: new Date(Date.now() - 86400000 * 29).toISOString(),
  },

  // --- Final Term Mock Assessment (Hamza Naveed std-01) ---
  {
    id: "exm-fin-01",
    school_id: SEED_SCHOOL_ID,
    class_id: "cls-01",
    student_id: "std-01",
    student_name: "Hamza Naveed",
    roll_no: "01",
    exam_name: "Final Term Mock Assessment",
    exam_type: "FINAL_TERM",
    subject: "Mathematics",
    total_marks: 100,
    obtained_marks: 95,
    remarks: "Ready for annual exams. Excellent speed and accuracy.",
    created_at: new Date(Date.now() - 86400000 * 2).toISOString(),
  },
  {
    id: "exm-fin-02",
    school_id: SEED_SCHOOL_ID,
    class_id: "cls-01",
    student_id: "std-01",
    student_name: "Hamza Naveed",
    roll_no: "01",
    exam_name: "Final Term Mock Assessment",
    exam_type: "FINAL_TERM",
    subject: "English",
    total_marks: 100,
    obtained_marks: 90,
    remarks: "Impressive essay on digital literacy. Fluency is commendable.",
    created_at: new Date(Date.now() - 86400000 * 2).toISOString(),
  },
  {
    id: "exm-fin-03",
    school_id: SEED_SCHOOL_ID,
    class_id: "cls-01",
    student_id: "std-01",
    student_name: "Hamza Naveed",
    roll_no: "01",
    exam_name: "Final Term Mock Assessment",
    exam_type: "FINAL_TERM",
    subject: "General Science",
    total_marks: 100,
    obtained_marks: 93,
    remarks: "Excellent grasp of periodic table and physics laws.",
    created_at: new Date(Date.now() - 86400000 * 1).toISOString(),
  },

  // --- Other students seed marks for cls-01 (Grade 8 - A) ---
  {
    id: "exm-02",
    school_id: SEED_SCHOOL_ID,
    class_id: "cls-01",
    student_id: "std-02",
    student_name: "Ayesha Noor",
    roll_no: "02",
    exam_name: "Monthly Test (October)",
    exam_type: "MONTHLY_TEST",
    subject: "Mathematics",
    total_marks: 50,
    obtained_marks: 49,
    remarks: "Flawless score in mental math & algebra.",
    created_at: new Date().toISOString(),
  },
  {
    id: "exm-03",
    school_id: SEED_SCHOOL_ID,
    class_id: "cls-01",
    student_id: "std-03",
    student_name: "Bilal Zubair",
    roll_no: "03",
    exam_name: "Monthly Test (October)",
    exam_type: "MONTHLY_TEST",
    subject: "Mathematics",
    total_marks: 50,
    obtained_marks: 18,
    remarks: "Low score (36%). Needs urgent reinforcement in algebraic factorization.",
    created_at: new Date().toISOString(),
  },
  {
    id: "exm-04",
    school_id: SEED_SCHOOL_ID,
    class_id: "cls-01",
    student_id: "std-04",
    student_name: "Maryam Khan",
    roll_no: "04",
    exam_name: "Monthly Test (October)",
    exam_type: "MONTHLY_TEST",
    subject: "Mathematics",
    total_marks: 50,
    obtained_marks: 35,
    remarks: "Satisfactory performance. Practice word problems.",
    created_at: new Date().toISOString(),
  },
  {
    id: "exm-05",
    school_id: SEED_SCHOOL_ID,
    class_id: "cls-01",
    student_id: "std-05",
    student_name: "Daniyal Tariq",
    roll_no: "05",
    exam_name: "Monthly Test (October)",
    exam_type: "MONTHLY_TEST",
    subject: "Mathematics",
    total_marks: 50,
    obtained_marks: 19,
    remarks: "Needs practice (38%). Revision needed for linear equations.",
    created_at: new Date().toISOString(),
  },
  {
    id: "exm-06",
    school_id: SEED_SCHOOL_ID,
    class_id: "cls-01",
    student_id: "std-06",
    student_name: "Hania Faisal",
    roll_no: "06",
    exam_name: "Monthly Test (October)",
    exam_type: "MONTHLY_TEST",
    subject: "Mathematics",
    total_marks: 50,
    obtained_marks: 42,
    remarks: "Commendable effort and neat presentation.",
    created_at: new Date().toISOString(),
  },

  // --- Grade 9 Science - A Physics Test ---
  {
    id: "exm-07",
    school_id: SEED_SCHOOL_ID,
    class_id: "cls-03",
    student_id: "std-12",
    student_name: "Zainab Fatima",
    roll_no: "01",
    exam_name: "Monthly Test (October)",
    exam_type: "MONTHLY_TEST",
    subject: "Physics",
    total_marks: 50,
    obtained_marks: 47,
    remarks: "Excellent grasp of kinematics numericals.",
    created_at: new Date().toISOString(),
  },
  {
    id: "exm-08",
    school_id: SEED_SCHOOL_ID,
    class_id: "cls-03",
    student_id: "std-13",
    student_name: "Ali Raza",
    roll_no: "02",
    exam_name: "Monthly Test (October)",
    exam_type: "MONTHLY_TEST",
    subject: "Physics",
    total_marks: 50,
    obtained_marks: 17,
    remarks: "Needs practice (34%). Formula application needs tutoring.",
    created_at: new Date().toISOString(),
  },
  {
    id: "exm-09",
    school_id: SEED_SCHOOL_ID,
    class_id: "cls-03",
    student_id: "std-14",
    student_name: "Mahnoor Aslam",
    roll_no: "03",
    exam_name: "Monthly Test (October)",
    exam_type: "MONTHLY_TEST",
    subject: "Physics",
    total_marks: 50,
    obtained_marks: 41,
    remarks: "Good conceptual understanding.",
    created_at: new Date().toISOString(),
  },
  {
    id: "exm-10",
    school_id: SEED_SCHOOL_ID,
    class_id: "cls-03",
    student_id: "std-15",
    student_name: "Shahzaib Hassan",
    roll_no: "04",
    exam_name: "Monthly Test (October)",
    exam_type: "MONTHLY_TEST",
    subject: "Physics",
    total_marks: 50,
    obtained_marks: 38,
    remarks: "Satisfactory test score.",
    created_at: new Date().toISOString(),
  },
  {
    id: "exm-11",
    school_id: SEED_SCHOOL_ID,
    class_id: "cls-03",
    student_id: "std-16",
    student_name: "Eshal Waqas",
    roll_no: "05",
    exam_name: "Monthly Test (October)",
    exam_type: "MONTHLY_TEST",
    subject: "Physics",
    total_marks: 50,
    obtained_marks: 45,
    remarks: "Strong reasoning and clean derivation.",
    created_at: new Date().toISOString(),
  },
];

// Seed Messages
const SEED_MESSAGES: ChatMessage[] = [
  {
    id: "msg-01",
    school_id: SEED_SCHOOL_ID,
    student_id: "std-01",
    student_name: "Hamza Naveed",
    sender_role: "PARENT",
    content: "Assalam-o-Alaikum teacher sahiba, Hamza had high fever yesterday. He has completed his English homework though.",
    is_quiet_hours_delayed: false,
    created_at: new Date(Date.now() - 3600000 * 3).toISOString(),
  },
  {
    id: "msg-02",
    school_id: SEED_SCHOOL_ID,
    student_id: "std-01",
    student_name: "Hamza Naveed",
    sender_role: "TEACHER",
    content: "Walaikum Assalam. JazakAllah for informing! Hamza may take rest, we will assist him with missed classwork.",
    is_quiet_hours_delayed: false,
    created_at: new Date(Date.now() - 3600000 * 2).toISOString(),
  },
  {
    id: "msg-04",
    school_id: SEED_SCHOOL_ID,
    student_id: "std-01",
    student_name: "Hamza Naveed",
    sender_role: "TEACHER",
    content: "Thank you for sharing the homework update. Hamza participated well in English reading today.",
    is_quiet_hours_delayed: false,
    created_at: new Date(Date.now() - 1800000).toISOString(),
  },
  {
    id: "msg-05",
    school_id: SEED_SCHOOL_ID,
    student_id: "std-03",
    student_name: "Bilal Zubair",
    sender_role: "TEACHER",
    content: "Assalam-o-Alaikum, Bilal Zubair was marked absent today. Please confirm if everything is alright.",
    is_quiet_hours_delayed: false,
    created_at: new Date(Date.now() - 7200000).toISOString(),
  },
  {
    id: "msg-06",
    school_id: SEED_SCHOOL_ID,
    student_id: "std-03",
    student_name: "Bilal Zubair",
    sender_role: "PARENT",
    content: "Walaikum Assalam Sir. Bilal woke up with a headache. We will send him tomorrow insha'Allah.",
    is_quiet_hours_delayed: false,
    created_at: new Date(Date.now() - 5400000).toISOString(),
  },
  {
    id: "msg-07",
    school_id: SEED_SCHOOL_ID,
    student_id: "std-03",
    student_name: "Bilal Zubair",
    sender_role: "PARENT",
    content: "Respected Teacher, will there be extra coaching for Mathematics before the mid-term exams?",
    is_quiet_hours_delayed: false,
    created_at: new Date(Date.now() - 3600000 * 24).toISOString(),
  },
];

// ----------------------------------------------------
// ATTENDANCE & OFFLINE QUEUE
// ----------------------------------------------------
export function getDailyAttendance(school_id: string, class_id: string, date: string): Record<string, AttendanceStatus> {
  initializeStore();
  const all = getStorage<AttendanceRecord[]>(KEY_ATTENDANCE, SEED_ATTENDANCE);
  const matching = all.filter((r) => r.school_id === school_id && r.class_id === class_id && r.date === date);

  const res: Record<string, AttendanceStatus> = {};
  matching.forEach((r) => {
    res[r.student_id] = r.status;
  });
  return res;
}

export function getDailyAttendanceDetails(
  school_id: string,
  class_id: string,
  date: string
): Record<string, { status: AttendanceStatus; remarks?: string }> {
  initializeStore();
  const all = getStorage<AttendanceRecord[]>(KEY_ATTENDANCE, SEED_ATTENDANCE);
  const matching = all.filter((r) => r.school_id === school_id && r.class_id === class_id && r.date === date);

  const res: Record<string, { status: AttendanceStatus; remarks?: string }> = {};
  matching.forEach((r) => {
    res[r.student_id] = { status: r.status, remarks: r.remarks };
  });
  return res;
}

export function getStudentAttendanceRecords(school_id: string, student_id: string): AttendanceRecord[] {
  initializeStore();
  const all = getStorage<AttendanceRecord[]>(KEY_ATTENDANCE, SEED_ATTENDANCE);
  const filtered = all.filter(
    (r) => r.school_id === school_id && r.student_id === student_id
  );
  return filtered.sort((a, b) => b.date.localeCompare(a.date));
}

export function getSchoolAttendanceRecords(school_id: string): AttendanceRecord[] {
  initializeStore();
  const all = getStorage<AttendanceRecord[]>(KEY_ATTENDANCE, SEED_ATTENDANCE);
  return all.filter((r) => r.school_id === school_id);
}

export function saveClassAttendance(
  school_id: string,
  class_id: string,
  date: string,
  records: { student_id: string; status: AttendanceStatus; student_name?: string; roll_no?: string; remarks?: string }[],
  isOffline: boolean = false,
  markedBy?: string
): { savedCount: number; absentCount: number; isOffline: boolean } {
  initializeStore();

  const nowIso = new Date().toISOString();
  const newRecords: AttendanceRecord[] = records.map((r) => ({
    id: "att-" + Math.random().toString(36).substring(2, 9),
    school_id,
    class_id,
    student_id: r.student_id,
    student_name: r.student_name,
    roll_no: r.roll_no,
    date,
    status: r.status,
    remarks: r.remarks?.trim() || undefined,
    marked_by: markedBy || undefined,
    synced_at: nowIso,
    is_offline_pending: isOffline,
  }));

  // Store in main attendance records (upsert by student_id & date, scoped to school_id)
  const existing = getStorage<AttendanceRecord[]>(KEY_ATTENDANCE, SEED_ATTENDANCE);
  const studentIds = new Set(records.map((r) => r.student_id));
  const filtered = existing.filter((r) => !(r.school_id === school_id && r.date === date && studentIds.has(r.student_id)));
  setStorage(KEY_ATTENDANCE, [...newRecords, ...filtered]);

  // If offline, enqueue into offline queue; if online, sync asynchronously to Supabase (with offline queue fallback on error)
  const enqueueOfflineBatch = (recordsToQueue: AttendanceRecord[]) => {
    const queue = getStorage<any[]>(KEY_OFFLINE_ATTENDANCE_QUEUE, []);
    const filteredQueue = queue.filter(
      (b) => !(b.school_id === school_id && b.class_id === class_id && b.date === date)
    );
    filteredQueue.push({
      batch_id: "batch-" + Date.now(),
      school_id,
      class_id,
      date,
      records: recordsToQueue.map((r) => ({ ...r, is_offline_pending: true })),
      timestamp: nowIso,
    });
    setStorage(KEY_OFFLINE_ATTENDANCE_QUEUE, filteredQueue);
  };

  if (isOffline) {
    enqueueOfflineBatch(newRecords);
  } else {
    const upsertRows = newRecords.map((r) => ({
      id: r.id,
      school_id: r.school_id,
      class_id: r.class_id,
      student_id: r.student_id,
      student_name: r.student_name || null,
      roll_no: r.roll_no || null,
      date: r.date,
      status: r.status,
      remarks: r.remarks || null,
      marked_by: r.marked_by || null,
      synced_at: nowIso,
    }));
    runSupabaseBg(async () => {
      const { error } = await supabase
        .from("attendance")
        .upsert(upsertRows, { onConflict: "school_id,student_id,date" });
      if (error) {
        enqueueOfflineBatch(newRecords);
        const curAtt = getStorage<AttendanceRecord[]>(KEY_ATTENDANCE, []);
        const recSet = new Set(newRecords.map((r) => r.student_id));
        setStorage(
          KEY_ATTENDANCE,
          curAtt.map((a) =>
            a.school_id === school_id && a.date === date && recSet.has(a.student_id)
              ? { ...a, is_offline_pending: true }
              : a
          )
        );
        dispatchStoreEvent("attendlix:attendance-updated");
      } else if (typeof window !== "undefined") {
        fetch("/api/alerts/attendance", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            date,
            records: records.map((r) => ({
              student_id: r.student_id,
              student_name: r.student_name,
              status: r.status,
            })),
          }),
        }).catch(() => {});
      }
    });
  }

  dispatchStoreEvent("attendlix:attendance-updated");

  const absentCount = records.filter((r) => r.status === "ABSENT").length;
  return { savedCount: records.length, absentCount, isOffline };
}

export function getOfflineAttendanceQueue(school_id?: string): any[] {
  initializeStore();
  const queue = getStorage<any[]>(KEY_OFFLINE_ATTENDANCE_QUEUE, []);
  if (!school_id) return queue;
  return queue.filter((b) => b.school_id === school_id);
}

export async function syncOfflineAttendanceQueue(
  school_id?: string
): Promise<{ syncedBatches: number; totalRecords: number; failedBatches?: number }> {
  initializeStore();
  const queue = getStorage<any[]>(KEY_OFFLINE_ATTENDANCE_QUEUE, []);
  const targetBatches = school_id ? queue.filter((b) => b.school_id === school_id) : queue;
  const untouchedBatches = school_id ? queue.filter((b) => b.school_id !== school_id) : [];

  if (targetBatches.length === 0) return { syncedBatches: 0, totalRecords: 0, failedBatches: 0 };

  const existing = getStorage<AttendanceRecord[]>(KEY_ATTENDANCE, []);
  const syncedBatchIds = new Set<string>();
  const syncedKeySet = new Set<string>();
  const failedBatchesList: any[] = [];
  let totalRecordsSynced = 0;

  for (const batch of targetBatches) {
    const batchRecords: AttendanceRecord[] = Array.isArray(batch.records) ? batch.records : [];
    if (batchRecords.length === 0) {
      syncedBatchIds.add(batch.batch_id);
      continue;
    }

    try {
      const nowIso = new Date().toISOString();
      const upsertRows = batchRecords.map((r) => ({
        id: r.id,
        school_id: r.school_id,
        class_id: r.class_id,
        student_id: r.student_id,
        student_name: r.student_name || null,
        roll_no: r.roll_no || null,
        date: r.date,
        status: r.status,
        remarks: r.remarks || null,
        marked_by: r.marked_by || null,
        synced_at: nowIso,
      }));

      const { error } = await supabase
        .from("attendance")
        .upsert(upsertRows, { onConflict: "school_id,student_id,date" });

      if (error) {
        failedBatchesList.push(batch);
      } else {
        syncedBatchIds.add(batch.batch_id);
        totalRecordsSynced += batchRecords.length;
        batchRecords.forEach((r) => syncedKeySet.add(`${r.school_id}::${r.student_id}::${r.date}`));
        if (typeof window !== "undefined") {
          const byDate = new Map<string, Array<{ student_id: string; student_name?: string; status: string }>>();
          for (const rec of batchRecords) {
            const list = byDate.get(rec.date) || [];
            list.push({
              student_id: rec.student_id,
              student_name: rec.student_name,
              status: rec.status,
            });
            byDate.set(rec.date, list);
          }
          byDate.forEach((dateRecs, recDate) => {
            fetch("/api/alerts/attendance", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ date: recDate, records: dateRecs }),
            }).catch(() => {});
          });
        }
      }
    } catch {
      failedBatchesList.push(batch);
    }
  }

  if (syncedKeySet.size > 0) {
    const nowIso = new Date().toISOString();
    const updatedExisting = existing.map((r) =>
      syncedKeySet.has(`${r.school_id}::${r.student_id}::${r.date}`)
        ? { ...r, is_offline_pending: false, synced_at: nowIso }
        : r
    );
    setStorage(KEY_ATTENDANCE, updatedExisting);
  }

  setStorage(KEY_OFFLINE_ATTENDANCE_QUEUE, [...untouchedBatches, ...failedBatchesList]);
  dispatchStoreEvent("attendlix:attendance-updated");

  return {
    syncedBatches: syncedBatchIds.size,
    totalRecords: totalRecordsSynced,
    failedBatches: failedBatchesList.length,
  };
}

// ----------------------------------------------------
// HOMEWORK
// ----------------------------------------------------
export function getHomeworkList(school_id: string, class_id: string): Homework[] {
  initializeStore();
  const all = getStorage<Homework[]>(KEY_HOMEWORK, SEED_HOMEWORK);
  return all.filter((h) => h.school_id === school_id && h.class_id === class_id);
}

export function getSchoolHomeworkList(school_id: string): Homework[] {
  initializeStore();
  const all = getStorage<Homework[]>(KEY_HOMEWORK, SEED_HOMEWORK);
  return all.filter((h) => h.school_id === school_id);
}

export function addHomework(
  school_id: string,
  class_id: string,
  data: { subject: string; title: string; description: string; assigned_date?: string; due_date?: string; teacher_id?: string; teacher_name?: string }
): Homework {
  initializeStore();
  const todayStr = getTodayDateStr();
  const newHw: Homework = {
    id: "hw-" + Math.random().toString(36).substring(2, 9),
    school_id,
    class_id,
    teacher_id: data.teacher_id,
    subject: (data.subject || "").trim(),
    title: (data.title || "").trim(),
    description: (data.description || "").trim(),
    assigned_date: data.assigned_date || todayStr,
    due_date: data.due_date || data.assigned_date || todayStr,
    created_at: new Date().toISOString(),
  };

  const existing = getStorage<Homework[]>(KEY_HOMEWORK, SEED_HOMEWORK);
  setStorage(KEY_HOMEWORK, [newHw, ...existing]);
  dispatchStoreEvent("attendlix:homework-updated");

  runSupabaseBg(() =>
    supabase.from("homework").insert([
      {
        id: newHw.id,
        school_id: newHw.school_id,
        class_id: newHw.class_id,
        teacher_id: newHw.teacher_id || null,
        subject: newHw.subject,
        title: newHw.title,
        description: newHw.description,
        assigned_date: newHw.assigned_date,
        due_date: newHw.due_date,
        created_at: newHw.created_at,
      },
    ])
  );

  return newHw;
}

// ----------------------------------------------------
// EXAMS & MARKS
// ----------------------------------------------------
export function getExamMarks(school_id: string, class_id: string, exam_name: string, subject: string): ExamMark[] {
  initializeStore();
  const all = getStorage<ExamMark[]>(KEY_EXAM_MARKS, SEED_EXAM_MARKS);
  return all.filter(
    (m) =>
      m.school_id === school_id &&
      m.class_id === class_id &&
      m.exam_name === exam_name &&
      m.subject === subject
  );
}

export function getSchoolExamMarks(school_id: string): ExamMark[] {
  initializeStore();
  const all = getStorage<ExamMark[]>(KEY_EXAM_MARKS, SEED_EXAM_MARKS);
  return all.filter((m) => m.school_id === school_id);
}

export function getStudentExamMarks(school_id: string, student_id: string): ExamMark[] {
  initializeStore();
  const all = getStorage<ExamMark[]>(KEY_EXAM_MARKS, SEED_EXAM_MARKS);
  return all.filter(
    (m) =>
      m.school_id === school_id &&
      m.student_id === student_id
  );
}

export function saveExamMarksBatch(
  school_id: string,
  class_id: string,
  exam_name: string,
  subject: string,
  total_marks: number,
  marksList: { student_id: string; student_name: string; roll_no: string; obtained_marks: number; remarks?: string }[]
): ExamMark[] {
  initializeStore();
  const lowerExam = (exam_name || "").toLowerCase();
  const inferredExamType: ExamMark["exam_type"] = lowerExam.includes("mid")
    ? "MID_TERM"
    : lowerExam.includes("final")
    ? "FINAL_TERM"
    : lowerExam.includes("monthly")
    ? "MONTHLY_TEST"
    : "QUIZ";

  const newMarks: ExamMark[] = marksList.map((m) => ({
    id: "exm-" + Math.random().toString(36).substring(2, 9),
    school_id,
    class_id,
    student_id: m.student_id,
    student_name: m.student_name,
    roll_no: m.roll_no,
    exam_name,
    exam_type: inferredExamType,
    subject,
    total_marks,
    obtained_marks: Math.min(total_marks, Math.max(0, Number(m.obtained_marks) || 0)),
    remarks: m.remarks?.trim() || undefined,
    created_at: new Date().toISOString(),
  }));

  const existing = getStorage<ExamMark[]>(KEY_EXAM_MARKS, SEED_EXAM_MARKS);
  const studentIds = new Set(marksList.map((m) => m.student_id));
  const filtered = existing.filter(
    (e) => !(e.school_id === school_id && e.class_id === class_id && e.exam_name === exam_name && e.subject === subject && studentIds.has(e.student_id))
  );

  setStorage(KEY_EXAM_MARKS, [...newMarks, ...filtered]);
  dispatchStoreEvent("attendlix:exam-marks-updated");

  runSupabaseBg(() =>
    supabase.from("exam_marks").upsert(
      newMarks.map((m) => ({
        id: m.id,
        school_id: m.school_id,
        class_id: m.class_id,
        student_id: m.student_id,
        student_name: m.student_name || null,
        roll_no: m.roll_no || null,
        exam_name: m.exam_name,
        subject: m.subject,
        total_marks: m.total_marks,
        obtained_marks: m.obtained_marks,
        remarks: m.remarks || null,
        exam_type: m.exam_type || null,
        created_at: m.created_at,
      })),
      { onConflict: "school_id,class_id,student_id,exam_name,subject" }
    )
  );

  return newMarks;
}

// ----------------------------------------------------
// PARENT-TEACHER MESSAGES (WITH QUIET HOURS)
// ----------------------------------------------------
function parseClockTimeMinutes(timeStr?: string): number | null {
  if (!timeStr) return null;
  const match = timeStr.trim().match(/^(\d{1,2}):(\d{2})\s*(AM|PM)?$/i);
  if (!match) return null;
  let hours = parseInt(match[1], 10);
  const mins = parseInt(match[2], 10);
  const ampm = match[3]?.toUpperCase();
  if (ampm === "PM" && hours < 12) hours += 12;
  if (ampm === "AM" && hours === 12) hours = 0;
  return hours * 60 + mins;
}

export function isQuietHoursActive(school_id?: string): { isActive: boolean; hoursText: string } {
  const school = school_id ? getSchool(school_id) : undefined;
  const startLabel = school?.quiet_hours_start?.trim() || "08:00 PM";
  const endLabel = school?.quiet_hours_end?.trim() || "07:00 AM";

  const startMins = parseClockTimeMinutes(startLabel) ?? 20 * 60;
  const endMins = parseClockTimeMinutes(endLabel) ?? 7 * 60;

  const now = new Date();
  const currentMins = now.getHours() * 60 + now.getMinutes();

  const isQuiet =
    startMins > endMins
      ? currentMins >= startMins || currentMins < endMins
      : currentMins >= startMins && currentMins < endMins;

  return {
    isActive: isQuiet,
    hoursText: `${startLabel} – ${endLabel}`,
  };
}

export interface PrivateLeaveNote {
  id: string;
  school_id: string;
  student_id: string;
  student_name: string;
  roll_no?: string;
  date: string;
  reason: string;
  details: string;
  submitted_by?: string;
  created_at: string;
}

const KEY_PRIVATE_LEAVES = "attendlix_private_leave_notes";

export function isLeaveMessageContent(content?: string | null): boolean {
  return (content || "").includes("[LEAVE / ABSENCE NOTE]");
}

const SEED_PRIVATE_LEAVES: PrivateLeaveNote[] = [
  {
    id: "leave-seed-01",
    school_id: SEED_SCHOOL_ID,
    student_id: "std-01",
    student_name: "Hamza Naveed",
    roll_no: "01",
    date: getTodayDateStr(),
    reason: "Sick / Medical",
    details: "Seasonal viral flu — 1 day rest advised.",
    submitted_by: "Mohammad Naveed (Parent)",
    created_at: new Date(Date.now() - 3600000).toISOString(),
  },
];

export function getPrivateLeaveNotes(
  school_id: string,
  student_id?: string
): PrivateLeaveNote[] {
  if (typeof window === "undefined") return [];
  if (!window.localStorage.getItem(KEY_PRIVATE_LEAVES)) {
    setStorage(KEY_PRIVATE_LEAVES, SEED_PRIVATE_LEAVES);
  }
  const all = getStorage<PrivateLeaveNote[]>(KEY_PRIVATE_LEAVES, SEED_PRIVATE_LEAVES);
  return all
    .filter((l) => l.school_id === school_id && (!student_id || l.student_id === student_id))
    .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
}

export function addPrivateLeaveNote(
  data: Omit<PrivateLeaveNote, "id" | "created_at">
): PrivateLeaveNote {
  const existing = getStorage<PrivateLeaveNote[]>(KEY_PRIVATE_LEAVES, SEED_PRIVATE_LEAVES);
  const note: PrivateLeaveNote = {
    ...data,
    id: "leave-" + Math.random().toString(36).substring(2, 9),
    created_at: new Date().toISOString(),
  };
  setStorage(KEY_PRIVATE_LEAVES, [note, ...existing]);
  dispatchStoreEvent("attendlix:messages-updated");
  return note;
}

export function getStudentMessages(school_id: string, student_id: string): ChatMessage[] {
  initializeStore();
  const all = getStorage<ChatMessage[]>(KEY_MESSAGES, SEED_MESSAGES);
  return all.filter(
    (m) =>
      m.school_id === school_id &&
      m.student_id === student_id &&
      !isLeaveMessageContent(m.content)
  );
}

export function getAllTeacherMessages(school_id: string): ChatMessage[] {
  initializeStore();
  const all = getStorage<ChatMessage[]>(KEY_MESSAGES, SEED_MESSAGES);
  return all.filter((m) => m.school_id === school_id && !isLeaveMessageContent(m.content));
}

export function sendTeacherMessage(
  school_id: string,
  student_id: string,
  student_name: string,
  content: string,
  sender_role: "TEACHER" | "PARENT" = "TEACHER",
  sender_id?: string
): ChatMessage {
  initializeStore();
  const quietInfo = isQuietHoursActive(school_id);

  const msg: ChatMessage = {
    id: "msg-" + Math.random().toString(36).substring(2, 9),
    school_id,
    student_id,
    student_name,
    sender_role,
    content: (content || "").trim(),
    is_quiet_hours_delayed: quietInfo.isActive,
    created_at: new Date().toISOString(),
  };

  const existing = getStorage<ChatMessage[]>(KEY_MESSAGES, SEED_MESSAGES);
  setStorage(KEY_MESSAGES, [msg, ...existing]);
  dispatchStoreEvent("attendlix:messages-updated");

  runSupabaseBg(() =>
    supabase.from("messages").insert([
      {
        id: msg.id,
        school_id: msg.school_id,
        student_id: msg.student_id,
        sender_role: msg.sender_role,
        sender_id: sender_id || null,
        content: msg.content,
        is_read: false,
        is_quiet_hours_delayed: msg.is_quiet_hours_delayed,
        created_at: msg.created_at,
      },
    ])
  );

  return msg;
}

// ----------------------------------------------------
// FEE MODULE: KEYS, SEEDS & FUNCTIONS
// ----------------------------------------------------
const KEY_FEE_RECORDS = "attendlix_fee_records";

const SEED_FEE_RECORDS: FeeRecord[] = [
  {
    id: "fee-01",
    school_id: SEED_SCHOOL_ID,
    student_id: "std-01",
    student_name: "Hamza Naveed",
    roll_no: "01",
    class_id: "cls-01",
    class_name: "Grade 8",
    section: "A",
    parent_whatsapp: "0300-1122334",
    month: "November",
    year: 2026,
    amount: 4500,
    status: "PAID",
    payment_method: "EASYPAISA",
    transaction_id: "EP-9824021",
    paid_at: new Date().toISOString(),
    created_at: new Date().toISOString(),
  },
  {
    id: "fee-02",
    school_id: SEED_SCHOOL_ID,
    student_id: "std-02",
    student_name: "Ayesha Noor",
    roll_no: "02",
    class_id: "cls-01",
    class_name: "Grade 8",
    section: "A",
    parent_whatsapp: "0322-9988776",
    month: "November",
    year: 2026,
    amount: 3800,
    status: "PAID",
    payment_method: "JAZZCASH",
    transaction_id: "JC-4192003",
    paid_at: new Date().toISOString(),
    created_at: new Date().toISOString(),
  },
  {
    id: "fee-03",
    school_id: SEED_SCHOOL_ID,
    student_id: "std-03",
    student_name: "Bilal Zubair",
    roll_no: "03",
    class_id: "cls-01",
    class_name: "Grade 8",
    section: "A",
    parent_whatsapp: "0345-5544332",
    month: "November",
    year: 2026,
    amount: 5000,
    status: "PAID",
    payment_method: "CASH",
    paid_at: getPastDateStr(32),
    created_at: new Date().toISOString(),
  },
  {
    id: "fee-04",
    school_id: SEED_SCHOOL_ID,
    student_id: "std-04",
    student_name: "Maryam Khan",
    roll_no: "04",
    class_id: "cls-01",
    class_name: "Grade 8",
    section: "A",
    parent_whatsapp: "0301-7788991",
    month: "November",
    year: 2026,
    amount: 4500,
    status: "PAID",
    payment_method: "CASH",
    paid_at: getPastDateStr(34),
    created_at: new Date().toISOString(),
  },
  {
    id: "fee-05",
    school_id: SEED_SCHOOL_ID,
    student_id: "std-05",
    student_name: "Daniyal Tariq",
    roll_no: "05",
    class_id: "cls-01",
    class_name: "Grade 8",
    section: "A",
    parent_whatsapp: "0333-4455661",
    month: "November",
    year: 2026,
    amount: 4500,
    status: "PAID",
    payment_method: "JAZZCASH",
    transaction_id: "JC-8841920",
    paid_at: getPastDateStr(33),
    created_at: new Date().toISOString(),
  },
  {
    id: "fee-06",
    school_id: SEED_SCHOOL_ID,
    student_id: "std-06",
    student_name: "Hania Faisal",
    roll_no: "06",
    class_id: "cls-01",
    class_name: "Grade 8",
    section: "A",
    parent_whatsapp: "0321-8899002",
    month: "November",
    year: 2026,
    amount: 4200,
    status: "PAID",
    payment_method: "BANK_TRANSFER",
    transaction_id: "MEZN-7711223",
    paid_at: getPastDateStr(33),
    created_at: new Date().toISOString(),
  },
  {
    id: "fee-07",
    school_id: SEED_SCHOOL_ID,
    student_id: "std-07",
    student_name: "Saad Farooq",
    roll_no: "01",
    class_id: "cls-02",
    class_name: "Grade 8",
    section: "B",
    parent_whatsapp: "0302-3344556",
    month: "November",
    year: 2026,
    amount: 4500,
    status: "PAID",
    payment_method: "EASYPAISA",
    transaction_id: "EP-1122334",
    paid_at: getPastDateStr(31),
    created_at: new Date().toISOString(),
  },
  {
    id: "fee-08",
    school_id: SEED_SCHOOL_ID,
    student_id: "std-08",
    student_name: "Zoya Rehman",
    roll_no: "02",
    class_id: "cls-02",
    class_name: "Grade 8",
    section: "B",
    parent_whatsapp: "0315-6677889",
    month: "November",
    year: 2026,
    amount: 4500,
    status: "PAID",
    payment_method: "CASH",
    paid_at: getPastDateStr(31),
    created_at: new Date().toISOString(),
  },
  {
    id: "fee-09",
    school_id: SEED_SCHOOL_ID,
    student_id: "std-12",
    student_name: "Zainab Fatima",
    roll_no: "01",
    class_id: "cls-03",
    class_name: "Grade 9 (Science)",
    section: "A",
    parent_whatsapp: "0312-3344556",
    month: "November",
    year: 2026,
    amount: 3200,
    status: "PAID",
    payment_method: "CASH",
    paid_at: getPastDateStr(32),
    created_at: new Date().toISOString(),
  },
  {
    id: "fee-10",
    school_id: SEED_SCHOOL_ID,
    student_id: "std-13",
    student_name: "Ali Raza",
    roll_no: "02",
    class_id: "cls-03",
    class_name: "Grade 9 (Science)",
    section: "A",
    parent_whatsapp: "0303-9988771",
    month: "November",
    year: 2026,
    amount: 5500,
    status: "PAID",
    payment_method: "JAZZCASH",
    transaction_id: "JC-8822331",
    paid_at: getPastDateStr(34),
    created_at: new Date().toISOString(),
  },
  {
    id: "fee-11",
    school_id: SEED_SCHOOL_ID,
    student_id: "std-21",
    student_name: "Rayan Ahmed",
    roll_no: "01",
    class_id: "cls-05",
    class_name: "Grade 1",
    section: "A",
    parent_whatsapp: "0300-9876541",
    month: "November",
    year: 2026,
    amount: 3500,
    status: "PAID",
    payment_method: "CASH",
    paid_at: getPastDateStr(32),
    created_at: new Date().toISOString(),
  },
  {
    id: "fee-12",
    school_id: SEED_SCHOOL_ID,
    student_id: "std-25",
    student_name: "Huzaifa Nadeem",
    roll_no: "01",
    class_id: "cls-06",
    class_name: "Grade 5",
    section: "A",
    parent_whatsapp: "0306-6677881",
    month: "November",
    year: 2026,
    amount: 4000,
    status: "PAID",
    payment_method: "CASH",
    paid_at: getPastDateStr(5),
    created_at: new Date().toISOString(),
  },
  {
    id: "fee-hist-01",
    school_id: SEED_SCHOOL_ID,
    student_id: "std-01",
    student_name: "Hamza Naveed",
    roll_no: "01",
    class_id: "cls-01",
    class_name: "Grade 8",
    section: "A",
    parent_whatsapp: "0300-1122334",
    month: "October",
    year: 2026,
    amount: 4500,
    status: "PAID",
    payment_method: "CASH",
    paid_at: getPastDateStr(35),
    created_at: new Date().toISOString(),
  },
  {
    id: "fee-hist-02",
    school_id: SEED_SCHOOL_ID,
    student_id: "std-02",
    student_name: "Ayesha Noor",
    roll_no: "02",
    class_id: "cls-01",
    class_name: "Grade 8",
    section: "A",
    parent_whatsapp: "0322-9988776",
    month: "October",
    year: 2026,
    amount: 3800,
    status: "PAID",
    payment_method: "EASYPAISA",
    transaction_id: "EP-4411223",
    paid_at: getPastDateStr(34),
    created_at: new Date().toISOString(),
  },
  {
    id: "fee-13",
    school_id: SEED_SCHOOL_ID,
    student_id: "std-01",
    student_name: "Hamza Naveed",
    roll_no: "01",
    class_id: "cls-01",
    class_name: "Grade 8",
    section: "A",
    parent_whatsapp: "0300-1122334",
    month: new Intl.DateTimeFormat("en-US", { month: "long" }).format(new Date()),
    year: new Date().getFullYear(),
    amount: 4500,
    status: "UNPAID",
    created_at: new Date().toISOString(),
  },
  {
    id: "fee-hist-oct-03",
    school_id: SEED_SCHOOL_ID,
    student_id: "std-03",
    student_name: "Bilal Zubair",
    roll_no: "03",
    class_id: "cls-01",
    class_name: "Grade 8",
    section: "A",
    parent_whatsapp: "0345-5544332",
    month: "October",
    year: new Date().getFullYear(),
    amount: 5000,
    status: "PAID",
    payment_method: "CASH",
    paid_at: getPastDateStr(60),
    created_at: getPastDateStr(62),
  },
  // Coherent Current-Month Fee Vouchers across all remaining 27 active SEED_STUDENTS so Today & Fees reconcile 100%
  ...SEED_STUDENTS.filter((s) => s.id !== "std-01").map((st, idx): FeeRecord => {
    const activeMonth = new Intl.DateTimeFormat("en-US", { month: "long" }).format(new Date());
    const activeYear = new Date().getFullYear();
    const methods: ("EASYPAISA" | "JAZZCASH" | "BANK_TRANSFER" | "CASH")[] = [
      "EASYPAISA",
      "JAZZCASH",
      "BANK_TRANSFER",
      "CASH",
    ];
    if (st.id === "std-05" || st.id === "std-14") {
      return {
        id: `fee-cur-${st.id}`,
        school_id: SEED_SCHOOL_ID,
        student_id: st.id,
        student_name: st.name,
        roll_no: st.roll_no,
        class_id: st.class_id,
        class_name: st.class_name,
        section: st.section,
        parent_whatsapp: st.parent_whatsapp,
        month: activeMonth,
        year: activeYear,
        amount: st.monthly_fee ?? 4500,
        status: "PENDING_VERIFICATION",
        submitted_method: st.id === "std-05" ? "JAZZCASH" : "EASYPAISA",
        submitted_reference: st.id === "std-05" ? "JC-9920144" : "EP-7741298",
        submitted_note: "Receipt uploaded via parent portal",
        submitted_at: new Date().toISOString(),
        created_at: new Date().toISOString(),
      };
    }
    const isUnpaid = ["std-03", "std-08", "std-12", "std-19", "std-21", "std-26"].includes(st.id);
    if (isUnpaid) {
      return {
        id: `fee-cur-${st.id}`,
        school_id: SEED_SCHOOL_ID,
        student_id: st.id,
        student_name: st.name,
        roll_no: st.roll_no,
        class_id: st.class_id,
        class_name: st.class_name,
        section: st.section,
        parent_whatsapp: st.parent_whatsapp,
        month: activeMonth,
        year: activeYear,
        amount: st.monthly_fee ?? 4500,
        status: "UNPAID",
        created_at: new Date().toISOString(),
      };
    }
    const method = methods[idx % methods.length];
    const paidToday = idx < 3;
    return {
      id: `fee-cur-${st.id}`,
      school_id: SEED_SCHOOL_ID,
      student_id: st.id,
      student_name: st.name,
      roll_no: st.roll_no,
      class_id: st.class_id,
      class_name: st.class_name,
      section: st.section,
      parent_whatsapp: st.parent_whatsapp,
      month: activeMonth,
      year: activeYear,
      amount: st.monthly_fee ?? 4500,
      status: "PAID",
      payment_method: method,
      transaction_id: method === "CASH" ? undefined : `${method.slice(0, 2)}-${410000 + idx * 137}`,
      paid_at: paidToday ? new Date().toISOString() : getPastDateStr((idx % 5) + 1),
      created_at: new Date().toISOString(),
    };
  }),
];

function dispatchFeesUpdated() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event("attendlix:fees-updated"));
  }
}

function syncFeeRecordToSupabase(record: FeeRecord) {
  if (!supabase || !record?.id) return;
  try {
    const baseRow = {
      school_id: record.school_id,
      student_id: record.student_id,
      month: record.month,
      year: record.year,
      amount: record.amount,
      status: record.status,
      payment_method: record.payment_method || null,
      transaction_id: record.transaction_id || null,
      paid_at: record.paid_at || null,
    };
    supabase
      .from("fee_records")
      .upsert(
        [
          {
            ...baseRow,
            submitted_method: record.submitted_method || null,
            submitted_reference: record.submitted_reference || null,
            submitted_note: record.submitted_note || null,
            submitted_at: record.submitted_at || null,
            rejection_reason: record.rejection_reason || null,
            rejected_at: record.rejected_at || null,
            verified_by: record.verified_by || null,
          },
        ],
        { onConflict: "school_id,student_id,month,year" }
      )
      .then(({ error }) => {
        if (error) {
          // Graceful fallback if optional verification columns haven't been migrated yet
          supabase
            .from("fee_records")
            .upsert([baseRow], { onConflict: "school_id,student_id,month,year" })
            .then(() => {});
        }
      });
  } catch {
    // Non-blocking fallback: localStorage remains source of truth offline
  }
}

const FEE_STATUS_WEIGHT: Record<FeeStatus, number> = {
  PAID: 4,
  PENDING_VERIFICATION: 3,
  REJECTED: 2,
  UNPAID: 1,
};

/** Enforces strictly one invoice per student per month per school_id. */
export function dedupeFeeRecords(records: FeeRecord[]): FeeRecord[] {
  const byKey = new Map<string, FeeRecord>();
  for (const r of records) {
    if (!r || !r.student_id) continue;
    const key = `${r.school_id}::${r.student_id}::${(r.month || "").trim().toLowerCase()}::${r.year}`;
    const existing = byKey.get(key);
    if (!existing) {
      byKey.set(key, r);
      continue;
    }
    const curW = FEE_STATUS_WEIGHT[r.status] ?? 0;
    const prevW = FEE_STATUS_WEIGHT[existing.status] ?? 0;
    const curTs = new Date(r.paid_at || r.submitted_at || r.created_at).getTime();
    const prevTs = new Date(existing.paid_at || existing.submitted_at || existing.created_at).getTime();
    if (curW > prevW || (curW === prevW && curTs > prevTs)) {
      byKey.set(key, r);
    }
  }
  return Array.from(byKey.values());
}

export function getFeeRecords(
  school_id: string,
  filters?: { month?: string; year?: number; class_id?: string; status?: FeeStatus | "ALL" }
): FeeRecord[] {
  initializeStore();
  const all = dedupeFeeRecords(getStorage<FeeRecord[]>(KEY_FEE_RECORDS, SEED_FEE_RECORDS));
  const students = getStudents(school_id);
  const classes = getClasses(school_id);

  // Backfill canonical student & class identity before filtering
  let records = all
    .filter((r) => r.school_id === school_id)
    .map((r) => {
      const st = students.find((s) => s.id === r.student_id);
      const cls = classes.find((c) => c.id === r.class_id || c.id === st?.class_id);
      return {
        ...r,
        class_id: cls?.id || r.class_id || st?.class_id || "",
        student_name: st?.name || r.student_name,
        roll_no: st?.roll_no || r.roll_no,
        class_name: cls?.name || r.class_name,
        section: cls?.section || r.section,
        parent_whatsapp: st?.parent_whatsapp || r.parent_whatsapp,
      };
    });

  if (filters?.month) {
    records = records.filter((r) => r.month.toLowerCase() === filters.month?.toLowerCase());
  }
  if (filters?.year) {
    records = records.filter((r) => r.year === filters.year);
  }
  if (filters?.class_id && filters.class_id !== "ALL") {
    records = records.filter((r) => r.class_id === filters.class_id);
  }
  if (filters?.status && filters.status !== "ALL") {
    records = records.filter((r) => r.status === filters.status);
  }

  return records;
}

const FEE_MONTH_INDEX: Record<string, number> = {
  january: 0,
  february: 1,
  march: 2,
  april: 3,
  may: 4,
  june: 5,
  july: 6,
  august: 7,
  september: 8,
  october: 9,
  november: 10,
  december: 11,
};

export function getStudentFeeRecords(school_id: string, student_id: string): FeeRecord[] {
  initializeStore();
  const all = getFeeRecords(school_id);
  return all
    .filter((r) => r.student_id === student_id)
    .sort((a, b) => {
      if ((b.year || 0) !== (a.year || 0)) return (b.year || 0) - (a.year || 0);
      const bm = FEE_MONTH_INDEX[(b.month || "").trim().toLowerCase()] ?? -1;
      const am = FEE_MONTH_INDEX[(a.month || "").trim().toLowerCase()] ?? -1;
      return bm - am;
    });
}

export function getPendingFeeVerifications(school_id: string): FeeRecord[] {
  initializeStore();
  return getFeeRecords(school_id, { status: "PENDING_VERIFICATION" }).sort((a, b) =>
    (b.submitted_at || b.created_at).localeCompare(a.submitted_at || a.created_at)
  );
}

export function submitFeePaymentForVerification(
  school_id: string,
  student_id: string,
  opts: {
    recordId?: string;
    month: string;
    year: number;
    method?: PaymentMethod;
    reference?: string;
    note?: string;
  }
): { ok: boolean; error?: string; record?: FeeRecord } {
  initializeStore();
  const all = getStorage<FeeRecord[]>(KEY_FEE_RECORDS, SEED_FEE_RECORDS);
  const foundIndex = all.findIndex((r) => {
    if (r.school_id !== school_id || r.student_id !== student_id) return false;
    if (opts.recordId && r.id === opts.recordId) return true;
    return r.month.toLowerCase() === opts.month.toLowerCase() && r.year === opts.year;
  });

  if (foundIndex !== -1) {
    const existing = all[foundIndex];
    if (existing.status === "PAID") {
      return { ok: false, error: "This fee voucher is already marked as PAID.", record: existing };
    }
    if (existing.status === "PENDING_VERIFICATION") {
      return {
        ok: false,
        error: "A payment verification request is already awaiting Principal approval.",
        record: existing,
      };
    }

    const updated: FeeRecord = {
      ...existing,
      status: "PENDING_VERIFICATION",
      submitted_method: opts.method || existing.submitted_method || "JAZZCASH",
      submitted_reference: opts.reference?.trim() || undefined,
      submitted_note: opts.note?.trim() || undefined,
      submitted_at: new Date().toISOString(),
      rejection_reason: undefined,
      rejected_at: undefined,
      verified_by: undefined,
    };
    all[foundIndex] = updated;
    setStorage(KEY_FEE_RECORDS, all);
    syncFeeRecordToSupabase(updated);
    dispatchFeesUpdated();
    return { ok: true, record: updated };
  }

  const students = getStudents(school_id);
  const targetStudent = students.find((s) => s.id === student_id);
  const classes = getClasses(school_id);
  const targetClass = classes.find((c) => c.id === targetStudent?.class_id);

  const newRecord: FeeRecord = {
    id: "fee-" + Math.random().toString(36).substring(2, 9),
    school_id,
    student_id,
    student_name: targetStudent?.name || "Student",
    roll_no: targetStudent?.roll_no || "01",
    class_id: targetStudent?.class_id || "",
    class_name: targetClass?.name || targetStudent?.class_name || "Class",
    section: targetClass?.section || targetStudent?.section || "A",
    parent_whatsapp: targetStudent?.parent_whatsapp || "0300-0000000",
    month: opts.month,
    year: opts.year,
    amount: targetStudent?.monthly_fee ?? 4500,
    status: "PENDING_VERIFICATION",
    submitted_method: opts.method || "JAZZCASH",
    submitted_reference: opts.reference?.trim() || undefined,
    submitted_note: opts.note?.trim() || undefined,
    submitted_at: new Date().toISOString(),
    created_at: new Date().toISOString(),
  };
  setStorage(KEY_FEE_RECORDS, [newRecord, ...all]);
  syncFeeRecordToSupabase(newRecord);
  dispatchFeesUpdated();
  return { ok: true, record: newRecord };
}

export function approveFeeVerification(
  school_id: string,
  record_id: string,
  verified_by?: string,
  overrideMethod?: PaymentMethod,
  overrideTxnId?: string
): FeeRecord | null {
  initializeStore();
  const all = getStorage<FeeRecord[]>(KEY_FEE_RECORDS, SEED_FEE_RECORDS);
  const index = all.findIndex((r) => r.id === record_id && r.school_id === school_id);
  if (index === -1) return null;

  const existing = all[index];
  const updated: FeeRecord = {
    ...existing,
    status: "PAID",
    payment_method: overrideMethod || existing.submitted_method || existing.payment_method || "CASH",
    transaction_id:
      overrideTxnId?.trim() ||
      existing.submitted_reference ||
      existing.transaction_id ||
      `VER-${Math.floor(100000 + Math.random() * 900000)}`,
    paid_at: new Date().toISOString(),
    verified_by: verified_by || "Principal",
    rejection_reason: undefined,
    rejected_at: undefined,
  };
  all[index] = updated;
  setStorage(KEY_FEE_RECORDS, all);
  syncFeeRecordToSupabase(updated);
  dispatchFeesUpdated();
  return updated;
}

export function rejectFeeVerification(
  school_id: string,
  record_id: string,
  reason?: string,
  verified_by?: string
): FeeRecord | null {
  initializeStore();
  const all = getStorage<FeeRecord[]>(KEY_FEE_RECORDS, SEED_FEE_RECORDS);
  const index = all.findIndex((r) => r.id === record_id && r.school_id === school_id);
  if (index === -1) return null;

  const existing = all[index];
  const updated: FeeRecord = {
    ...existing,
    status: "REJECTED",
    payment_method: undefined,
    transaction_id: undefined,
    paid_at: undefined,
    rejection_reason:
      reason?.trim() || "Payment could not be verified. Please confirm transaction reference and re-submit.",
    rejected_at: new Date().toISOString(),
    verified_by: verified_by || "Principal",
  };
  all[index] = updated;
  setStorage(KEY_FEE_RECORDS, all);
  syncFeeRecordToSupabase(updated);
  dispatchFeesUpdated();
  return updated;
}

export function updateFeeStatus(
  record_id: string,
  status: FeeStatus,
  payment_method?: PaymentMethod,
  transaction_id?: string,
  school_id?: string
): FeeRecord | null {
  initializeStore();
  const all = getStorage<FeeRecord[]>(KEY_FEE_RECORDS, SEED_FEE_RECORDS);
  const index = all.findIndex((r) => r.id === record_id && (!school_id || r.school_id === school_id));
  if (index === -1) return null;

  const updated: FeeRecord = {
    ...all[index],
    status,
    payment_method: status === "PAID" ? payment_method || "CASH" : undefined,
    transaction_id: status === "PAID" ? transaction_id || undefined : undefined,
    paid_at: status === "PAID" ? new Date().toISOString() : undefined,
    ...(status === "UNPAID"
      ? {
          submitted_method: undefined,
          submitted_reference: undefined,
          submitted_note: undefined,
          submitted_at: undefined,
          rejection_reason: undefined,
          rejected_at: undefined,
          verified_by: undefined,
        }
      : {}),
  };

  all[index] = updated;
  setStorage(KEY_FEE_RECORDS, all);
  syncFeeRecordToSupabase(updated);
  dispatchFeesUpdated();
  return updated;
}

export function payStudentFee(
  school_id: string,
  student_id: string,
  month: string,
  year: number,
  payment_method: PaymentMethod,
  transaction_id?: string
): FeeRecord {
  initializeStore();
  const all = getStorage<FeeRecord[]>(KEY_FEE_RECORDS, SEED_FEE_RECORDS);
  const foundIndex = all.findIndex(
    (r) =>
      r.school_id === school_id &&
      r.student_id === student_id &&
      (r.month || "").toLowerCase() === (month || "").toLowerCase() &&
      r.year === year
  );

  const students = getStudents(school_id);
  const targetStudent = students.find((s) => s.id === student_id);

  if (foundIndex !== -1) {
    all[foundIndex] = {
      ...all[foundIndex],
      status: "PAID",
      payment_method,
      transaction_id: transaction_id || `TXN-${Math.floor(100000 + Math.random() * 900000)}`,
      paid_at: new Date().toISOString(),
    };
    setStorage(KEY_FEE_RECORDS, all);
    syncFeeRecordToSupabase(all[foundIndex]);
    dispatchFeesUpdated();
    return all[foundIndex];
  } else {
    const studentMonthlyFee = targetStudent?.monthly_fee ?? 4500;
    const newRecord: FeeRecord = {
      id: "fee-" + Math.random().toString(36).substring(2, 9),
      school_id,
      student_id,
      student_name: targetStudent?.name || "Student",
      roll_no: targetStudent?.roll_no || "01",
      class_id: targetStudent?.class_id || "",
      class_name: targetStudent?.class_name || "Class",
      section: targetStudent?.section || "A",
      parent_whatsapp: targetStudent?.parent_whatsapp || "0300-0000000",
      month,
      year,
      amount: studentMonthlyFee,
      status: "PAID",
      payment_method,
      transaction_id: transaction_id || `TXN-${Math.floor(100000 + Math.random() * 900000)}`,
      paid_at: new Date().toISOString(),
      created_at: new Date().toISOString(),
    };
    setStorage(KEY_FEE_RECORDS, [newRecord, ...all]);
    syncFeeRecordToSupabase(newRecord);
    dispatchFeesUpdated();
    return newRecord;
  }
}

export function adjustFeeRecordAmount(record_id: string, delta: number, school_id?: string): FeeRecord | null {
  initializeStore();
  const all = getStorage<FeeRecord[]>(KEY_FEE_RECORDS, SEED_FEE_RECORDS);
  const index = all.findIndex((r) => r.id === record_id && (!school_id || r.school_id === school_id));
  if (index === -1) return null;

  const currentAmount = Number(all[index].amount) || 0;
  const newAmount = Math.max(0, currentAmount + delta);

  all[index] = {
    ...all[index],
    amount: newAmount,
  };
  setStorage(KEY_FEE_RECORDS, all);
  syncFeeRecordToSupabase(all[index]);
  dispatchFeesUpdated();
  return all[index];
}

export function updateFeeRecordAmount(record_id: string, newAmount: number, school_id?: string): FeeRecord | null {
  initializeStore();
  const all = getStorage<FeeRecord[]>(KEY_FEE_RECORDS, SEED_FEE_RECORDS);
  const index = all.findIndex((r) => r.id === record_id && (!school_id || r.school_id === school_id));
  if (index === -1) return null;

  all[index] = {
    ...all[index],
    amount: Math.max(0, Number(newAmount) || 0),
  };
  setStorage(KEY_FEE_RECORDS, all);
  syncFeeRecordToSupabase(all[index]);
  dispatchFeesUpdated();
  return all[index];
}

export function generateMonthlyFeeVouchers(
  school_id: string,
  month: string,
  year: number,
  class_id?: string
): { createdCount: number; skippedCount: number } {
  initializeStore();
  const all = getStorage<FeeRecord[]>(KEY_FEE_RECORDS, SEED_FEE_RECORDS);
  const activeStudents = getStudents(school_id, true).filter(
    (s) => !class_id || class_id === "ALL" || s.class_id === class_id
  );
  const classes = getClasses(school_id);

  const existingKeys = new Set(
    all
      .filter((r) => r.school_id === school_id && (r.month || "").toLowerCase() === month.toLowerCase() && r.year === year)
      .map((r) => r.student_id)
  );

  const created: FeeRecord[] = [];
  const nowIso = new Date().toISOString();

  for (const st of activeStudents) {
    if (existingKeys.has(st.id)) continue;
    const cls = classes.find((c) => c.id === st.class_id);
    const rec: FeeRecord = {
      id: "fee-" + Math.random().toString(36).substring(2, 9),
      school_id,
      student_id: st.id,
      student_name: st.name,
      roll_no: st.roll_no,
      class_id: st.class_id,
      class_name: cls?.name || st.class_name || "Class",
      section: cls?.section || st.section || "A",
      parent_whatsapp: st.parent_whatsapp || "",
      month,
      year,
      amount: typeof st.monthly_fee === "number" && !isNaN(st.monthly_fee) ? st.monthly_fee : 4500,
      status: "UNPAID",
      created_at: nowIso,
    };
    created.push(rec);
  }

  if (created.length > 0) {
    setStorage(KEY_FEE_RECORDS, [...created, ...all]);
    created.forEach((rec) => syncFeeRecordToSupabase(rec));
    dispatchFeesUpdated();
  }

  return {
    createdCount: created.length,
    skippedCount: activeStudents.length - created.length,
  };
}

export function getFeeSummary(
  school_id: string,
  month: string = new Intl.DateTimeFormat("en-US", { month: "long" }).format(new Date()),
  year: number = new Date().getFullYear()
) {
  const records = getFeeRecords(school_id, { month, year });
  const students = getStudents(school_id, true);

  const totalStudents = students.length || records.length;
  const paidList = records.filter((r) => r.status === "PAID");
  const pendingVerificationList = records.filter((r) => r.status === "PENDING_VERIFICATION");
  const unpaidList = records.filter((r) => r.status === "UNPAID" || r.status === "REJECTED");

  const totalCollectedPKR = paidList.reduce((acc, curr) => acc + (Number(curr.amount) || 0), 0);
  const totalPendingPKR = unpaidList.reduce((acc, curr) => acc + (Number(curr.amount) || 0), 0);
  const pendingVerificationPKR = pendingVerificationList.reduce(
    (acc, curr) => acc + (Number(curr.amount) || 0),
    0
  );

  return {
    totalStudents,
    paidCount: paidList.length,
    unpaidCount: unpaidList.length,
    pendingVerificationCount: pendingVerificationList.length,
    pendingVerificationPKR,
    totalCollectedPKR,
    totalPendingPKR,
  };
}

// ----------------------------------------------------
// SUPER ADMIN MODULE
// ----------------------------------------------------
export function getAllSchools(): School[] {
  initializeStore();
  const schools = getStorage<School[]>(KEY_SCHOOLS, SEED_SCHOOLS);
  const allStudents = getStorage<Student[]>(KEY_STUDENTS, SEED_STUDENTS);
  return schools.map((s) => {
    const activeCount = allStudents.filter(
      (st) => st.school_id === s.id && (st.status || "ACTIVE") === "ACTIVE"
    ).length;
    return activeCount > 0 ? { ...s, student_count: activeCount } : s;
  });
}

export function getPlatformStats() {
  const schools = getAllSchools();
  const totalSchools = schools.length;
  const activeSubscriptions = schools.filter((s) => s.status === "ACTIVE").length;
  const totalStudentsPlatform = schools.reduce((acc, curr) => acc + (Number(curr.student_count) || 0), 0);
  const platformMRR = schools
    .filter((s) => s.status === "ACTIVE")
    .reduce((acc, curr) => acc + (curr.mrr_pkr !== undefined ? Number(curr.mrr_pkr) : 35000), 0);

  return {
    totalSchools,
    activeSubscriptions,
    totalStudentsPlatform,
    platformMRR,
  };
}

export function updateSchoolStatus(
  school_id: string,
  status: "ACTIVE" | "TRIAL" | "SUSPENDED"
): School | null {
  initializeStore();
  const schools = getStorage<School[]>(KEY_SCHOOLS, SEED_SCHOOLS);
  const index = schools.findIndex((s) => s.id === school_id);
  if (index === -1) return null;

  schools[index] = {
    ...schools[index],
    status,
    mrr_pkr:
      status === "ACTIVE"
        ? schools[index].mrr_pkr || (schools[index].plan === "PREMIUM" ? 55000 : 35000)
        : schools[index].mrr_pkr ?? 0,
  };

  setStorage(KEY_SCHOOLS, schools);
  dispatchStoreEvent("attendlix:schools-updated");
  dispatchStoreEvent("attendlix:school-updated");

  runSupabaseBg(() =>
    supabase
      .from("schools")
      .update({ status: schools[index].status, mrr_pkr: schools[index].mrr_pkr })
      .eq("id", school_id)
  );

  return schools[index];
}

export function updateSchoolBilling(
  school_id: string,
  billing: {
    mrr_pkr: number;
    plan: string;
    status: "ACTIVE" | "TRIAL" | "SUSPENDED";
    billing_note?: string;
  }
): School | null {
  initializeStore();
  const schools = getStorage<School[]>(KEY_SCHOOLS, SEED_SCHOOLS);
  const index = schools.findIndex((s) => s.id === school_id);
  if (index === -1) return null;

  schools[index] = {
    ...schools[index],
    mrr_pkr: Number(billing.mrr_pkr) || 0,
    plan: billing.plan,
    status: billing.status,
    billing_note: billing.billing_note !== undefined ? billing.billing_note : schools[index].billing_note,
  };

  setStorage(KEY_SCHOOLS, schools);
  dispatchStoreEvent("attendlix:schools-updated");
  dispatchStoreEvent("attendlix:school-updated");

  runSupabaseBg(() =>
    supabase
      .from("schools")
      .update({
        mrr_pkr: schools[index].mrr_pkr,
        plan: schools[index].plan,
        status: schools[index].status,
        billing_note: schools[index].billing_note || null,
      })
      .eq("id", school_id)
  );

  return schools[index];
}

export function extendSchoolTrial(school_id: string, days: number = 14): School | null {
  initializeStore();
  const schools = getStorage<School[]>(KEY_SCHOOLS, SEED_SCHOOLS);
  const index = schools.findIndex((s) => s.id === school_id);
  if (index === -1) return null;

  schools[index] = {
    ...schools[index],
    status: "TRIAL",
    trial_days_left: (schools[index].trial_days_left || 0) + days,
  };

  setStorage(KEY_SCHOOLS, schools);
  dispatchStoreEvent("attendlix:schools-updated");
  dispatchStoreEvent("attendlix:school-updated");

  runSupabaseBg(() =>
    supabase
      .from("schools")
      .update({
        status: schools[index].status,
        trial_days_left: schools[index].trial_days_left,
      })
      .eq("id", school_id)
  );

  return schools[index];
}

export function onboardManualSchool(data: {
  name: string;
  city: string;
  phone: string;
  email: string;
  plan?: "TRIAL" | "STANDARD" | "PREMIUM" | string;
  principalName?: string;
  principalId?: string;
  principalPassword?: string;
  mrr_pkr?: number;
  billing_note?: string;
}): { school: School; principal: User; tempPassword: string } {
  initializeStore();
  const schools = getStorage<School[]>(KEY_SCHOOLS, SEED_SCHOOLS);
  const newId = "sch-" + Math.random().toString(36).substring(2, 9);

  const plan = data.plan || "STANDARD";
  const defaultMrr = plan === "PREMIUM" ? 55000 : plan === "STANDARD" ? 35000 : 0;
  const mrr_pkr = data.mrr_pkr !== undefined ? Number(data.mrr_pkr) : defaultMrr;

  const newSchool: School = {
    id: newId,
    name: (data.name || "").trim(),
    principal_name: data.principalName?.trim() || "Principal",
    city: (data.city || "").trim(),
    phone: (data.phone || "").trim(),
    email: data.email?.trim() || "",
    status: plan === "TRIAL" ? "TRIAL" : "ACTIVE",
    plan,
    student_count: 0,
    mrr_pkr: plan === "TRIAL" ? 0 : mrr_pkr,
    billing_note: data.billing_note?.trim() || "",
    trial_days_left: plan === "TRIAL" ? 14 : 0,
    created_at: new Date().toISOString(),
  };

  const updated = [newSchool, ...schools];
  setStorage(KEY_SCHOOLS, updated);

  const principalId = data.principalId?.trim() || generatePrincipalId(data.name, data.city);
  const tempPassword = data.principalPassword?.trim() || generateStrongPassword();

  const newPrincipal: User = {
    id: "usr-" + Math.random().toString(36).substring(2, 9),
    school_id: newId,
    name: data.principalName?.trim() || "Principal",
    identifier: principalId,
    phone: (data.phone || "").trim(),
    email: data.email?.trim() || "",
    role: "PRINCIPAL",
    status: "ACTIVE",
    tempPassword: tempPassword,
    created_at: new Date().toISOString(),
  };

  const users = getStorage<User[]>(KEY_USERS, SEED_USERS);
  setStorage(KEY_USERS, [newPrincipal, ...users]);

  const defaultClasses: SchoolClass[] = [
    { id: "cls-" + Math.random().toString(36).substring(2, 7), school_id: newId, name: "Grade 1", section: "A", student_count: 0, created_at: new Date().toISOString() },
    { id: "cls-" + Math.random().toString(36).substring(2, 7), school_id: newId, name: "Grade 5", section: "A", student_count: 0, created_at: new Date().toISOString() },
    { id: "cls-" + Math.random().toString(36).substring(2, 7), school_id: newId, name: "Grade 8", section: "A", student_count: 0, created_at: new Date().toISOString() },
  ];
  const classes = getStorage<SchoolClass[]>(KEY_CLASSES, SEED_CLASSES);
  setStorage(KEY_CLASSES, [...defaultClasses, ...classes]);

  dispatchStoreEvent("attendlix:schools-updated");

  runSupabaseBg(async () => {
    const { error: schErr } = await supabase.from("schools").insert([{
      id: newSchool.id,
      name: newSchool.name,
      principal_name: newSchool.principal_name,
      city: newSchool.city,
      phone: newSchool.phone,
      email: newSchool.email,
      status: newSchool.status,
      plan: newSchool.plan,
      mrr_pkr: newSchool.mrr_pkr,
      trial_days_left: newSchool.trial_days_left,
      billing_note: newSchool.billing_note || null,
    }]);
    if (!schErr) {
      await supabase.from("users").insert([{
        id: newPrincipal.id,
        school_id: newSchool.id,
        name: newPrincipal.name,
        identifier: newPrincipal.identifier,
        phone: newPrincipal.phone,
        email: newPrincipal.email,
        password_hash: tempPassword,
        role: "PRINCIPAL",
        status: "ACTIVE",
      }]);
      await supabase.from("classes").insert(
        defaultClasses.map((c) => ({
          id: c.id,
          school_id: newId,
          name: c.name,
          section: c.section,
          created_at: c.created_at,
        }))
      );
    }
  });

  return { school: newSchool, principal: newPrincipal, tempPassword };
}

export function updateSchoolPaymentDetails(
  school_id: string,
  details: {
    bank_name?: string;
    bank_account_title?: string;
    bank_account_number?: string;
    easypaisa_title?: string;
    easypaisa_number?: string;
    jazzcash_title?: string;
    jazzcash_number?: string;
  }
): School | null {
  initializeStore();
  const schools = getStorage<School[]>(KEY_SCHOOLS, SEED_SCHOOLS);
  const index = schools.findIndex((s) => s.id === school_id);
  if (index === -1) return null;

  schools[index] = {
    ...schools[index],
    bank_name: details.bank_name !== undefined ? details.bank_name.trim() : schools[index].bank_name,
    bank_account_title: details.bank_account_title !== undefined ? details.bank_account_title.trim() : schools[index].bank_account_title,
    bank_account_number: details.bank_account_number !== undefined ? details.bank_account_number.trim() : schools[index].bank_account_number,
    easypaisa_title: details.easypaisa_title !== undefined ? details.easypaisa_title.trim() : schools[index].easypaisa_title,
    easypaisa_number: details.easypaisa_number !== undefined ? details.easypaisa_number.trim() : schools[index].easypaisa_number,
    jazzcash_title: details.jazzcash_title !== undefined ? details.jazzcash_title.trim() : schools[index].jazzcash_title,
    jazzcash_number: details.jazzcash_number !== undefined ? details.jazzcash_number.trim() : schools[index].jazzcash_number,
  };

  setStorage(KEY_SCHOOLS, schools);
  dispatchStoreEvent("attendlix:schools-updated");
  dispatchStoreEvent("attendlix:school-updated");

  runSupabaseBg(() =>
    supabase
      .from("schools")
      .update({
        bank_name: schools[index].bank_name || null,
        bank_account_title: schools[index].bank_account_title || null,
        bank_account_number: schools[index].bank_account_number || null,
        easypaisa_title: schools[index].easypaisa_title || null,
        easypaisa_number: schools[index].easypaisa_number || null,
        jazzcash_title: schools[index].jazzcash_title || null,
        jazzcash_number: schools[index].jazzcash_number || null,
      })
      .eq("id", school_id)
  );

  return schools[index];
}

export function getSchoolPrincipal(schoolId: string): User | null {
  initializeStore();
  const users = getStorage<User[]>(KEY_USERS, SEED_USERS);
  let principal = users.find((u) => u.school_id === schoolId && u.role === "PRINCIPAL");

  // Fallback for default seed school
  if (!principal && (schoolId === "school-beacon-001" || schoolId.includes("beacon"))) {
    principal = users.find((u) => u.id === "usr-principal-01") || SEED_PRINCIPAL_USER;
  }

  // If still not found, check if a school exists and provision a clean principal record
  if (!principal) {
    const schools = getAllSchools();
    const sch = schools.find((s) => s.id === schoolId);
    if (sch) {
      const generatedId = generatePrincipalId(sch.name, sch.city);
      const generatedPass = "admin";
      principal = {
        id: "usr-" + Math.random().toString(36).substring(2, 9),
        school_id: sch.id,
        name: sch.principal_name || `${sch.name} Principal`,
        identifier: generatedId,
        phone: sch.phone,
        email: sch.email || `${sch.id}@attendlix.school`,
        role: "PRINCIPAL",
        status: "ACTIVE",
        tempPassword: generatedPass,
        created_at: new Date().toISOString(),
      };
      setStorage(KEY_USERS, [principal, ...users]);
    }
  }

  return principal || null;
}

export function updatePrincipalCredentialsBySchool(
  schoolId: string,
  updates: {
    password?: string;
    name?: string;
    identifier?: string;
    phone?: string;
    email?: string;
  }
): { success: boolean; principal?: User; error?: string } {
  initializeStore();
  const users = getStorage<User[]>(KEY_USERS, SEED_USERS);
  let index = users.findIndex((u) => u.school_id === schoolId && u.role === "PRINCIPAL");

  if (index === -1) {
    // If not found, provision one first using getSchoolPrincipal
    const p = getSchoolPrincipal(schoolId);
    if (!p) {
      return { success: false, error: "School tenant not found." };
    }
    const refreshedUsers = getStorage<User[]>(KEY_USERS, SEED_USERS);
    index = refreshedUsers.findIndex((u) => u.school_id === schoolId && u.role === "PRINCIPAL");
  }

  const currentUsers = getStorage<User[]>(KEY_USERS, SEED_USERS);
  if (index === -1 || !currentUsers[index]) {
    return { success: false, error: "Could not find principal record for school." };
  }

  const updatedPrincipal: User = {
    ...currentUsers[index],
    tempPassword: updates.password !== undefined ? updates.password.trim() : currentUsers[index].tempPassword,
    name: updates.name !== undefined ? updates.name.trim() : currentUsers[index].name,
    identifier: updates.identifier !== undefined ? updates.identifier.trim() : currentUsers[index].identifier,
    phone: updates.phone !== undefined ? updates.phone.trim() : currentUsers[index].phone,
    email: updates.email !== undefined ? updates.email.trim() : currentUsers[index].email,
  };

  currentUsers[index] = updatedPrincipal;
  setStorage(KEY_USERS, currentUsers);

  // If the currently logged in user happens to be this principal, sync current session too
  const currentUser = getStorage<User | null>(KEY_CURRENT_USER, null);
  if (currentUser && currentUser.id === updatedPrincipal.id) {
    setStorage(KEY_CURRENT_USER, updatedPrincipal);
  }

  // Also sync to Supabase in background
  try {
    supabase
      .from("users")
      .update({
        name: updatedPrincipal.name,
        identifier: updatedPrincipal.identifier,
        phone: updatedPrincipal.phone,
        email: updatedPrincipal.email,
        password_hash: updatedPrincipal.tempPassword,
      })
      .eq("id", updatedPrincipal.id)
      .then();
  } catch (err) {
    // Non-blocking
  }

  return { success: true, principal: updatedPrincipal };
}

// ----------------------------------------------------
// SCHOOL PERIODS & TIMETABLE SYSTEM (Principal, Teacher & Student)
// ----------------------------------------------------

export const DAYS_ORDER: DayOfWeek[] = ["MON", "TUE", "WED", "THU", "FRI", "SAT"];

export function parseTimeTo24h(timeStr?: string): string {
  if (!timeStr) return "08:00";
  const raw = timeStr.trim();
  const amPmMatch = raw.match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
  if (amPmMatch) {
    let h = parseInt(amPmMatch[1], 10) || 0;
    const m = Math.min(59, Math.max(0, parseInt(amPmMatch[2], 10) || 0));
    const meridiem = amPmMatch[3].toUpperCase();
    if (meridiem === "PM" && h < 12) h += 12;
    if (meridiem === "AM" && h === 12) h = 0;
    return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
  }
  const plainMatch = raw.match(/^(\d{1,2}):(\d{2})/);
  if (plainMatch) {
    const h = Math.min(23, Math.max(0, parseInt(plainMatch[1], 10) || 0));
    const m = Math.min(59, Math.max(0, parseInt(plainMatch[2], 10) || 0));
    return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
  }
  return "08:00";
}

export function formatTime12h(timeStr?: string): string {
  if (!timeStr) return "—";
  const hhmm = parseTimeTo24h(timeStr);
  const [hStr, mStr] = hhmm.split(":");
  const h24 = parseInt(hStr, 10) || 0;
  const meridiem = h24 >= 12 ? "PM" : "AM";
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return `${String(h12).padStart(2, "0")}:${mStr} ${meridiem}`;
}

function minutesToTime24h(totalMins: number): string {
  const safe = ((Math.round(totalMins) % 1440) + 1440) % 1440;
  const h = Math.floor(safe / 60);
  const m = safe % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

export function timeToMinutes(t: string): number {
  if (!t) return 0;
  const hhmm = parseTimeTo24h(t);
  const parts = hhmm.split(":");
  const h = parseInt(parts[0], 10) || 0;
  const m = parseInt(parts[1], 10) || 0;
  return h * 60 + m;
}

export function buildDefaultSchoolPeriods(school_id: string): SchoolPeriod[] {
  const prefix = school_id.replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 18) || "sch";
  return [
    {
      id: `prd-${prefix}-asm`,
      school_id,
      label: "Assembly",
      label_ur: "اسمبلی",
      type: "ASSEMBLY",
      start_time: "07:45",
      end_time: "08:00",
      order: 1,
    },
    {
      id: `prd-${prefix}-1`,
      school_id,
      label: "Period 1",
      label_ur: "پیریڈ 1",
      type: "TEACHING",
      start_time: "08:00",
      end_time: "08:45",
      order: 2,
    },
    {
      id: `prd-${prefix}-2`,
      school_id,
      label: "Period 2",
      label_ur: "پیریڈ 2",
      type: "TEACHING",
      start_time: "08:45",
      end_time: "09:30",
      order: 3,
    },
    {
      id: `prd-${prefix}-3`,
      school_id,
      label: "Period 3",
      label_ur: "پیریڈ 3",
      type: "TEACHING",
      start_time: "09:30",
      end_time: "10:15",
      order: 4,
    },
    {
      id: `prd-${prefix}-brk`,
      school_id,
      label: "Break / Recess",
      label_ur: "وقفہ / ریسس",
      type: "BREAK",
      start_time: "10:15",
      end_time: "10:45",
      order: 5,
    },
    {
      id: `prd-${prefix}-4`,
      school_id,
      label: "Period 4",
      label_ur: "پیریڈ 4",
      type: "TEACHING",
      start_time: "10:45",
      end_time: "11:30",
      order: 6,
    },
    {
      id: `prd-${prefix}-5`,
      school_id,
      label: "Period 5",
      label_ur: "پیریڈ 5",
      type: "TEACHING",
      start_time: "11:30",
      end_time: "12:15",
      order: 7,
    },
    {
      id: `prd-${prefix}-6`,
      school_id,
      label: "Period 6",
      label_ur: "پیریڈ 6",
      type: "TEACHING",
      start_time: "12:15",
      end_time: "13:00",
      order: 8,
    },
    {
      id: `prd-${prefix}-7`,
      school_id,
      label: "Period 7",
      label_ur: "پیریڈ 7",
      type: "TEACHING",
      start_time: "13:00",
      end_time: "14:00",
      order: 9,
    },
  ];
}

export function getSchoolPeriods(school_id?: string): SchoolPeriod[] {
  initializeStore();
  const targetSchoolId = school_id || SEED_SCHOOL_ID;
  const allPeriods = getStorage<SchoolPeriod[]>(KEY_SCHOOL_PERIODS, []);
  const matching = allPeriods.filter((p) => p.school_id === targetSchoolId);

  if (matching.length > 0) {
    return [...matching].sort((a, b) => {
      if ((a.order || 0) !== (b.order || 0)) return (a.order || 0) - (b.order || 0);
      return timeToMinutes(a.start_time) - timeToMinutes(b.start_time);
    });
  }

  // Fallback to school.periods if embedded on School record
  const schools = getStorage<School[]>(KEY_SCHOOLS, SEED_SCHOOLS);
  const school = schools.find((s) => s.id === targetSchoolId);
  if (school?.periods && school.periods.length > 0) {
    const normalized = school.periods.map((p, idx) => ({
      ...p,
      school_id: targetSchoolId,
      order: p.order || idx + 1,
    }));
    setStorage(KEY_SCHOOL_PERIODS, [...allPeriods, ...normalized]);
    return [...normalized].sort((a, b) => a.order - b.order);
  }

  // Provision isolated default periods for this tenant
  const defaults = buildDefaultSchoolPeriods(targetSchoolId);
  setStorage(KEY_SCHOOL_PERIODS, [...allPeriods, ...defaults]);
  return defaults;
}

export function saveSchoolPeriods(school_id: string, periods: SchoolPeriod[]): SchoolPeriod[] {
  initializeStore();
  const targetSchoolId = school_id || SEED_SCHOOL_ID;

  const normalized: SchoolPeriod[] = periods.map((p, idx) => ({
    ...p,
    id: p.id || `prd-${Date.now()}-${idx + 1}`,
    school_id: targetSchoolId,
    label: (p.label || "").trim() || `Period ${idx + 1}`,
    label_ur: p.label_ur?.trim() || undefined,
    type: (p.type as SchoolPeriodType) || "TEACHING",
    start_time: parseTimeTo24h(p.start_time),
    end_time: parseTimeTo24h(p.end_time),
    order: idx + 1,
  }));

  // Update KEY_SCHOOL_PERIODS preserving other tenants
  const allPeriods = getStorage<SchoolPeriod[]>(KEY_SCHOOL_PERIODS, []);
  const otherTenantPeriods = allPeriods.filter((p) => p.school_id !== targetSchoolId);
  setStorage(KEY_SCHOOL_PERIODS, [...otherTenantPeriods, ...normalized]);

  // Also embed on KEY_SCHOOLS record for unified profile persistence
  const schools = getStorage<School[]>(KEY_SCHOOLS, SEED_SCHOOLS);
  const schIdx = schools.findIndex((s) => s.id === targetSchoolId);
  if (schIdx !== -1) {
    schools[schIdx] = {
      ...schools[schIdx],
      periods: normalized,
    };
    setStorage(KEY_SCHOOLS, schools);
  }

  // Keep existing timetable slots bound by period_id synchronized with updated timings/labels
  const allSlots = getStorage<TimetableSlot[]>(KEY_TIMETABLES, SEED_TIMETABLES);
  let slotsChanged = false;
  const periodById = new Map(normalized.map((p) => [p.id, p]));
  const updatedSlots = allSlots.map((slot) => {
    if (slot.school_id !== targetSchoolId || !slot.period_id) return slot;
    const matched = periodById.get(slot.period_id);
    if (!matched) return slot;
    if (
      slot.start_time !== matched.start_time ||
      slot.end_time !== matched.end_time ||
      slot.period_label !== matched.label
    ) {
      slotsChanged = true;
      return {
        ...slot,
        start_time: matched.start_time,
        end_time: matched.end_time,
        period_label: matched.label,
      };
    }
    return slot;
  });
  if (slotsChanged) {
    setStorage(KEY_TIMETABLES, updatedSlots);
    dispatchStoreEvent("attendlix:timetable-updated");
    updatedSlots
      .filter((s) => s.school_id === targetSchoolId && s.period_id)
      .forEach((s) => {
        runSupabaseBg(() =>
          supabase
            .from("timetables")
            .update({
              start_time: s.start_time,
              end_time: s.end_time,
              period_label: s.period_label || null,
            })
            .eq("id", s.id)
            .eq("school_id", targetSchoolId)
        );
      });
  }

  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event("attendlix:periods-updated"));
  }

  // Non-blocking Supabase persistence (both schools.periods JSONB and school_periods table)
  try {
    supabase
      .from("schools")
      .update({ periods: normalized })
      .eq("id", targetSchoolId)
      .then(() => {});

    supabase
      .from("school_periods")
      .delete()
      .eq("school_id", targetSchoolId)
      .then(() => {
        if (normalized.length > 0) {
          supabase
            .from("school_periods")
            .insert(
              normalized.map((p) => ({
                id: p.id,
                school_id: targetSchoolId,
                label: p.label,
                label_ur: p.label_ur || null,
                type: p.type,
                start_time: p.start_time,
                end_time: p.end_time,
                sort_order: p.order,
              }))
            )
            .then(() => {});
        }
      });
  } catch (e) {
    // Graceful offline/schema fallback
  }

  return normalized;
}

// ----------------------------------------------------
// SCHOOL SUBJECTS DIRECTORY (PER-SCHOOL ISOLATED)
// ----------------------------------------------------
export const COMMON_SUBJECT_PRESETS: { name: string; code: string }[] = [
  { name: "Mathematics", code: "MATH" },
  { name: "English", code: "ENG" },
  { name: "Urdu", code: "URD" },
  { name: "General Science", code: "SCI" },
  { name: "Islamiyat", code: "ISL" },
  { name: "Pakistan Studies", code: "PST" },
  { name: "Computer Science", code: "CS" },
  { name: "Physics", code: "PHY" },
  { name: "Chemistry", code: "CHEM" },
  { name: "Biology", code: "BIO" },
  { name: "Social Studies", code: "SST" },
];

export function buildDefaultSchoolSubjects(school_id: string): SchoolSubject[] {
  const prefix = school_id.replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 14) || "sch";
  const nowIso = new Date().toISOString();
  return COMMON_SUBJECT_PRESETS.map((preset, idx) => ({
    id: `sub-${prefix}-${idx + 1}`,
    school_id,
    name: preset.name,
    code: preset.code,
    grade_scope: "",
    created_at: nowIso,
  }));
}

export function getSchoolSubjects(school_id?: string): SchoolSubject[] {
  initializeStore();
  const targetSchoolId = school_id || SEED_SCHOOL_ID;
  const allSubjects = getStorage<SchoolSubject[]>(KEY_SCHOOL_SUBJECTS, []);
  const matching = allSubjects.filter((s) => s.school_id === targetSchoolId);

  const initList = getStorage<string[]>(KEY_SCHOOL_SUBJECTS_INIT, []);
  const isInitialized = initList.includes(targetSchoolId);

  if (matching.length > 0 || isInitialized) {
    return [...matching].sort((a, b) => a.name.localeCompare(b.name));
  }

  // Fallback to school.subjects if embedded on School record
  const schools = getStorage<School[]>(KEY_SCHOOLS, SEED_SCHOOLS);
  const school = schools.find((s) => s.id === targetSchoolId);
  if (school && Array.isArray(school.subjects)) {
    const normalized = school.subjects.map((s, idx) => ({
      ...s,
      id: s.id || `sub-${Date.now().toString(36)}-${idx + 1}`,
      school_id: targetSchoolId,
      name: (s.name || "").trim(),
      code: s.code?.trim() || undefined,
      grade_scope: s.grade_scope?.trim() || "",
    })).filter((s) => s.name.length > 0);
    setStorage(KEY_SCHOOL_SUBJECTS, [...allSubjects, ...normalized]);
    setStorage(KEY_SCHOOL_SUBJECTS_INIT, [...initList, targetSchoolId]);
    return [...normalized].sort((a, b) => a.name.localeCompare(b.name));
  }

  // Provision isolated default subjects once for this tenant
  const defaults = buildDefaultSchoolSubjects(targetSchoolId);
  setStorage(KEY_SCHOOL_SUBJECTS, [...allSubjects, ...defaults]);
  setStorage(KEY_SCHOOL_SUBJECTS_INIT, [...initList, targetSchoolId]);
  return [...defaults].sort((a, b) => a.name.localeCompare(b.name));
}

export function saveSchoolSubjects(school_id: string, subjects: SchoolSubject[]): SchoolSubject[] {
  initializeStore();
  const targetSchoolId = school_id || SEED_SCHOOL_ID;

  const seenNames = new Set<string>();
  const normalized: SchoolSubject[] = [];

  subjects.forEach((s, idx) => {
    const cleanName = (s.name || "").trim();
    if (!cleanName) return;
    const key = cleanName.toLowerCase();
    if (seenNames.has(key)) return;
    seenNames.add(key);

    normalized.push({
      id: s.id || `sub-${Date.now().toString(36)}-${idx + 1}`,
      school_id: targetSchoolId,
      name: cleanName,
      code: s.code?.trim() ? s.code.trim().toUpperCase() : undefined,
      grade_scope: s.grade_scope?.trim() || "",
      created_at: s.created_at || new Date().toISOString(),
    });
  });

  // Persist per-tenant in KEY_SCHOOL_SUBJECTS
  const allSubjects = getStorage<SchoolSubject[]>(KEY_SCHOOL_SUBJECTS, []);
  const otherTenantSubjects = allSubjects.filter((s) => s.school_id !== targetSchoolId);
  setStorage(KEY_SCHOOL_SUBJECTS, [...otherTenantSubjects, ...normalized]);

  const initList = getStorage<string[]>(KEY_SCHOOL_SUBJECTS_INIT, []);
  if (!initList.includes(targetSchoolId)) {
    setStorage(KEY_SCHOOL_SUBJECTS_INIT, [...initList, targetSchoolId]);
  }

  // Embed on KEY_SCHOOLS record for unified profile persistence
  const schools = getStorage<School[]>(KEY_SCHOOLS, SEED_SCHOOLS);
  const schIdx = schools.findIndex((s) => s.id === targetSchoolId);
  if (schIdx !== -1) {
    schools[schIdx] = {
      ...schools[schIdx],
      subjects: normalized,
    };
    setStorage(KEY_SCHOOLS, schools);
  }

  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event("attendlix:subjects-updated"));
  }

  // Non-blocking Supabase persistence (schools.subjects JSONB + school_subjects table)
  try {
    supabase
      .from("schools")
      .update({ subjects: normalized })
      .eq("id", targetSchoolId)
      .then(() => {});

    supabase
      .from("school_subjects")
      .delete()
      .eq("school_id", targetSchoolId)
      .then(() => {
        if (normalized.length > 0) {
          supabase
            .from("school_subjects")
            .insert(
              normalized.map((s) => ({
                id: s.id,
                school_id: targetSchoolId,
                name: s.name,
                code: s.code || null,
                grade_scope: s.grade_scope || null,
                created_at: s.created_at || new Date().toISOString(),
              }))
            )
            .then(() => {});
        }
      });
  } catch {
    // Graceful offline/schema fallback
  }

  return [...normalized].sort((a, b) => a.name.localeCompare(b.name));
}

export function addSchoolSubject(
  school_id: string,
  data: { name: string; code?: string; grade_scope?: string }
): { success: boolean; subject?: SchoolSubject; subjects?: SchoolSubject[]; error?: string } {
  const cleanName = (data.name || "").trim();
  if (!cleanName) {
    return { success: false, error: "Subject name is required." };
  }

  const current = getSchoolSubjects(school_id);
  const duplicate = current.find((s) => s.name.trim().toLowerCase() === cleanName.toLowerCase());
  if (duplicate) {
    return { success: false, error: `"${duplicate.name}" already exists in your school's subjects directory.` };
  }

  const created: SchoolSubject = {
    id: `sub-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    school_id,
    name: cleanName,
    code: data.code?.trim() ? data.code.trim().toUpperCase() : undefined,
    grade_scope: data.grade_scope?.trim() || "",
    created_at: new Date().toISOString(),
  };

  const saved = saveSchoolSubjects(school_id, [...current, created]);
  return { success: true, subject: created, subjects: saved };
}

export function updateSchoolSubject(
  school_id: string,
  id: string,
  patch: { name: string; code?: string; grade_scope?: string }
): { success: boolean; subject?: SchoolSubject; subjects?: SchoolSubject[]; error?: string } {
  const cleanName = (patch.name || "").trim();
  if (!cleanName) {
    return { success: false, error: "Subject name is required." };
  }

  const current = getSchoolSubjects(school_id);
  const existing = current.find((s) => s.id === id);
  if (!existing) {
    return { success: false, error: "Subject record not found." };
  }

  const duplicate = current.find(
    (s) => s.id !== id && s.name.trim().toLowerCase() === cleanName.toLowerCase()
  );
  if (duplicate) {
    return { success: false, error: `Another subject named "${duplicate.name}" already exists.` };
  }

  const updatedItem: SchoolSubject = {
    ...existing,
    name: cleanName,
    code: patch.code?.trim() ? patch.code.trim().toUpperCase() : undefined,
    grade_scope: patch.grade_scope?.trim() || "",
  };

  const nextList = current.map((s) => (s.id === id ? updatedItem : s));
  const saved = saveSchoolSubjects(school_id, nextList);
  return { success: true, subject: updatedItem, subjects: saved };
}

export function getSubjectUsageCount(
  school_id: string,
  subjectName: string
): { timetableCount: number; examMarksCount: number; totalCount: number } {
  initializeStore();
  const targetName = (subjectName || "").trim().toLowerCase();
  if (!targetName) return { timetableCount: 0, examMarksCount: 0, totalCount: 0 };

  const allSlots = getStorage<TimetableSlot[]>(KEY_TIMETABLES, SEED_TIMETABLES);
  const timetableCount = allSlots.filter(
    (slot) => slot.school_id === school_id && (slot.subject || "").trim().toLowerCase() === targetName
  ).length;

  const allMarks = getStorage<ExamMark[]>(KEY_EXAM_MARKS, SEED_EXAM_MARKS);
  const examMarksCount = allMarks.filter(
    (mark) => mark.school_id === school_id && (mark.subject || "").trim().toLowerCase() === targetName
  ).length;

  return {
    timetableCount,
    examMarksCount,
    totalCount: timetableCount + examMarksCount,
  };
}

export function deleteSchoolSubject(school_id: string, id: string): SchoolSubject[] {
  const current = getSchoolSubjects(school_id);
  const nextList = current.filter((s) => s.id !== id);
  return saveSchoolSubjects(school_id, nextList);
}

export function autoGenerateSchoolPeriods(
  school_id: string,
  options: {
    startTime: string;
    periodCount: number;
    lectureMinutes: number;
    includeAssembly?: boolean;
    assemblyMinutes?: number;
    breakAfterPeriod?: number;
    breakMinutes?: number;
  }
): SchoolPeriod[] {
  const prefix = school_id.replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 14) || "sch";
  const count = Math.min(12, Math.max(1, Math.round(options.periodCount || 6)));
  const lectureDur = Math.min(120, Math.max(15, Math.round(options.lectureMinutes || 45)));
  const assemblyDur = options.includeAssembly ? Math.min(60, Math.max(5, Math.round(options.assemblyMinutes || 15))) : 0;
  const breakAfter = Math.max(0, Math.round(options.breakAfterPeriod || 0));
  const breakDur = breakAfter > 0 && breakAfter < count ? Math.min(90, Math.max(5, Math.round(options.breakMinutes || 30))) : 0;

  let cursor = timeToMinutes(options.startTime || "08:00");
  const generated: SchoolPeriod[] = [];
  let order = 1;

  if (options.includeAssembly && assemblyDur > 0) {
    const start = minutesToTime24h(cursor);
    cursor += assemblyDur;
    const end = minutesToTime24h(cursor);
    generated.push({
      id: `prd-${prefix}-asm-${Date.now().toString(36).slice(-4)}`,
      school_id,
      label: "Assembly",
      label_ur: "اسمبلی",
      type: "ASSEMBLY",
      start_time: start,
      end_time: end,
      order: order++,
    });
  }

  for (let i = 1; i <= count; i++) {
    const start = minutesToTime24h(cursor);
    cursor += lectureDur;
    const end = minutesToTime24h(cursor);
    generated.push({
      id: `prd-${prefix}-${i}-${Date.now().toString(36).slice(-4)}`,
      school_id,
      label: `Period ${i}`,
      label_ur: `پیریڈ ${i}`,
      type: "TEACHING",
      start_time: start,
      end_time: end,
      order: order++,
    });

    if (breakAfter > 0 && i === breakAfter && i < count && breakDur > 0) {
      const bStart = minutesToTime24h(cursor);
      cursor += breakDur;
      const bEnd = minutesToTime24h(cursor);
      generated.push({
        id: `prd-${prefix}-brk-${Date.now().toString(36).slice(-4)}`,
        school_id,
        label: "Break / Recess",
        label_ur: "وقفہ / ریسس",
        type: "BREAK",
        start_time: bStart,
        end_time: bEnd,
        order: order++,
      });
    }
  }

  return generated;
}

export function resolvePeriodForSlot(
  periods: SchoolPeriod[],
  slot: Pick<TimetableSlot, "period_id" | "period_label" | "start_time" | "end_time">
): SchoolPeriod | null {
  if (!periods || periods.length === 0) return null;
  if (slot.period_id) {
    const byId = periods.find((p) => p.id === slot.period_id);
    if (byId) return byId;
  }
  const sStart = parseTimeTo24h(slot.start_time);
  const sEnd = parseTimeTo24h(slot.end_time);
  const exact = periods.find(
    (p) => p.type === "TEACHING" && parseTimeTo24h(p.start_time) === sStart && parseTimeTo24h(p.end_time) === sEnd
  );
  if (exact) return exact;

  const byStart = periods.find((p) => p.type === "TEACHING" && parseTimeTo24h(p.start_time) === sStart);
  return byStart || null;
}

export function getTimetables(school_id?: string): TimetableSlot[] {
  initializeStore();
  const targetSchoolId = school_id || SEED_SCHOOL_ID;
  const list = getStorage<TimetableSlot[]>(KEY_TIMETABLES, SEED_TIMETABLES);
  return list.filter((item) => item.school_id === targetSchoolId);
}

export function getClassTimetable(school_id: string, class_id: string): TimetableSlot[] {
  const all = getTimetables(school_id);
  return all
    .filter((slot) => slot.class_id === class_id)
    .sort((a, b) => {
      const dayDiff = DAYS_ORDER.indexOf(a.day_of_week) - DAYS_ORDER.indexOf(b.day_of_week);
      if (dayDiff !== 0) return dayDiff;
      return timeToMinutes(a.start_time) - timeToMinutes(b.start_time);
    });
}

export function getTeacherTimetable(school_id: string, teacher_id: string): TimetableSlot[] {
  const all = getTimetables(school_id);
  return all
    .filter((slot) => slot.teacher_id === teacher_id)
    .sort((a, b) => {
      const dayDiff = DAYS_ORDER.indexOf(a.day_of_week) - DAYS_ORDER.indexOf(b.day_of_week);
      if (dayDiff !== 0) return dayDiff;
      return timeToMinutes(a.start_time) - timeToMinutes(b.start_time);
    });
}

export function checkClassPeriodClash(
  school_id: string,
  class_id: string,
  day_of_week: DayOfWeek,
  start_time: string,
  end_time: string,
  period_id?: string,
  excludeSlotId?: string
): { hasClash: boolean; conflictingSlot?: TimetableSlot; message?: string } {
  const all = getTimetables(school_id);
  const newStart = timeToMinutes(start_time);
  const newEnd = timeToMinutes(end_time);

  const conflicting = all.find((slot) => {
    if (excludeSlotId && slot.id === excludeSlotId) return false;
    if (slot.class_id !== class_id) return false;
    if (slot.day_of_week !== day_of_week) return false;
    if (period_id && slot.period_id && slot.period_id === period_id) return true;

    const existingStart = timeToMinutes(slot.start_time);
    const existingEnd = timeToMinutes(slot.end_time);
    return newStart < existingEnd && newEnd > existingStart;
  });

  if (conflicting) {
    const classLabel = conflicting.class_name
      ? `${conflicting.class_name} (${conflicting.section || "A"})`
      : "this class";
    const periodLabel = conflicting.period_label ? `${conflicting.period_label} ` : "";
    return {
      hasClash: true,
      conflictingSlot: conflicting,
      message: `${periodLabel}(${formatTime12h(conflicting.start_time)} – ${formatTime12h(conflicting.end_time)}) is already assigned to ${conflicting.subject} (${conflicting.teacher_name || "Teacher"}) for ${classLabel} on ${day_of_week}.`,
    };
  }

  return { hasClash: false };
}

export function checkTeacherClash(
  school_id: string,
  teacher_id: string,
  day_of_week: DayOfWeek,
  start_time: string,
  end_time: string,
  excludeSlotId?: string
): { hasClash: boolean; conflictingSlot?: TimetableSlot; message?: string } {
  const all = getTimetables(school_id);
  const newStart = timeToMinutes(start_time);
  const newEnd = timeToMinutes(end_time);

  if (newEnd <= newStart) {
    return {
      hasClash: true,
      message: "End time must be after start time.",
    };
  }

  const conflicting = all.find((slot) => {
    if (excludeSlotId && slot.id === excludeSlotId) return false;
    if (slot.teacher_id !== teacher_id) return false;
    if (slot.day_of_week !== day_of_week) return false;

    const existingStart = timeToMinutes(slot.start_time);
    const existingEnd = timeToMinutes(slot.end_time);

    // Overlap condition: start1 < end2 && end1 > start2
    return newStart < existingEnd && newEnd > existingStart;
  });

  if (conflicting) {
    const teacherName = conflicting.teacher_name || "This teacher";
    const className = conflicting.class_name ? `${conflicting.class_name} - ${conflicting.section || ""}` : "another class";
    return {
      hasClash: true,
      conflictingSlot: conflicting,
      message: `${teacherName} is already assigned to ${className} (${conflicting.subject}) from ${formatTime12h(conflicting.start_time)} to ${formatTime12h(conflicting.end_time)}.`,
    };
  }

  return { hasClash: false };
}

export function saveTimetableSlot(
  school_id: string,
  data: {
    id?: string;
    class_id: string;
    teacher_id: string;
    day_of_week: DayOfWeek;
    period_id?: string;
    period_label?: string;
    start_time: string;
    end_time: string;
    subject: string;
  }
): { success: boolean; slot?: TimetableSlot; error?: string } {
  initializeStore();

  const normalizedStart = parseTimeTo24h(data.start_time);
  const normalizedEnd = parseTimeTo24h(data.end_time);
  const schoolPeriods = getSchoolPeriods(school_id);
  const resolvedPeriod = resolvePeriodForSlot(schoolPeriods, {
    period_id: data.period_id,
    period_label: data.period_label,
    start_time: normalizedStart,
    end_time: normalizedEnd,
  });

  const effectivePeriodId = data.period_id || resolvedPeriod?.id;
  const effectivePeriodLabel = data.period_label || resolvedPeriod?.label;
  const effectiveStart = resolvedPeriod ? resolvedPeriod.start_time : normalizedStart;
  const effectiveEnd = resolvedPeriod ? resolvedPeriod.end_time : normalizedEnd;

  // 1A. Class Period Duplicate / Overlap Check
  const classClash = checkClassPeriodClash(
    school_id,
    data.class_id,
    data.day_of_week,
    effectiveStart,
    effectiveEnd,
    effectivePeriodId,
    data.id
  );
  if (classClash.hasClash) {
    return { success: false, error: classClash.message };
  }

  // 1B. Teacher Clash Check
  const clash = checkTeacherClash(
    school_id,
    data.teacher_id,
    data.day_of_week,
    effectiveStart,
    effectiveEnd,
    data.id
  );

  if (clash.hasClash) {
    return { success: false, error: clash.message };
  }

  // 2. Resolve Class and Teacher metadata
  const classes = getClasses(school_id);
  const foundClass = classes.find((c) => c.id === data.class_id);
  const staff = getStaff(school_id);
  const foundTeacher = staff.find((s) => s.id === data.teacher_id);

  const allAllTenants = getStorage<TimetableSlot[]>(KEY_TIMETABLES, SEED_TIMETABLES);
  let savedSlot: TimetableSlot;

  if (data.id) {
    const idx = allAllTenants.findIndex((s) => s.id === data.id && s.school_id === school_id);
    if (idx !== -1) {
      savedSlot = {
        ...allAllTenants[idx],
        class_id: data.class_id,
        class_name: foundClass?.name || allAllTenants[idx].class_name || "Grade Class",
        section: foundClass?.section || allAllTenants[idx].section || "A",
        teacher_id: data.teacher_id,
        teacher_name: foundTeacher?.name || allAllTenants[idx].teacher_name || "Teacher",
        day_of_week: data.day_of_week,
        period_id: effectivePeriodId,
        period_label: effectivePeriodLabel,
        start_time: effectiveStart,
        end_time: effectiveEnd,
        subject: data.subject.trim(),
      };
      allAllTenants[idx] = savedSlot;
    } else {
      savedSlot = {
        id: data.id,
        school_id,
        class_id: data.class_id,
        class_name: foundClass?.name || "Grade Class",
        section: foundClass?.section || "A",
        teacher_id: data.teacher_id,
        teacher_name: foundTeacher?.name || "Teacher",
        day_of_week: data.day_of_week,
        period_id: effectivePeriodId,
        period_label: effectivePeriodLabel,
        start_time: effectiveStart,
        end_time: effectiveEnd,
        subject: data.subject.trim(),
        created_at: new Date().toISOString(),
      };
      allAllTenants.unshift(savedSlot);
    }
  } else {
    savedSlot = {
      id: "tt-" + Math.random().toString(36).substring(2, 9),
      school_id,
      class_id: data.class_id,
      class_name: foundClass?.name || "Grade Class",
      section: foundClass?.section || "A",
      teacher_id: data.teacher_id,
      teacher_name: foundTeacher?.name || "Teacher",
      day_of_week: data.day_of_week,
      period_id: effectivePeriodId,
      period_label: effectivePeriodLabel,
      start_time: effectiveStart,
      end_time: effectiveEnd,
      subject: data.subject.trim(),
      created_at: new Date().toISOString(),
    };
    allAllTenants.unshift(savedSlot);
  }

  setStorage(KEY_TIMETABLES, allAllTenants);
  dispatchStoreEvent("attendlix:timetable-updated");

  // Async Supabase sync using deterministic slot id so edits update cleanly instead of duplicating
  const rowPayload = {
    id: savedSlot.id,
    school_id: savedSlot.school_id,
    class_id: savedSlot.class_id,
    class_name: savedSlot.class_name || null,
    section: savedSlot.section || null,
    teacher_id: savedSlot.teacher_id,
    teacher_name: savedSlot.teacher_name || null,
    day_of_week: savedSlot.day_of_week,
    start_time: savedSlot.start_time,
    end_time: savedSlot.end_time,
    subject: savedSlot.subject,
    period_id: savedSlot.period_id || null,
    period_label: savedSlot.period_label || null,
  };
  runSupabaseBg(() =>
    supabase.from("timetables").upsert([rowPayload], { onConflict: "id" })
  );

  return { success: true, slot: savedSlot };
}

export function deleteTimetableSlot(slot_id: string, school_id?: string): boolean {
  initializeStore();
  const all = getStorage<TimetableSlot[]>(KEY_TIMETABLES, SEED_TIMETABLES);
  const filtered = all.filter(
    (s) => !(s.id === slot_id && (!school_id || s.school_id === school_id))
  );
  setStorage(KEY_TIMETABLES, filtered);
  dispatchStoreEvent("attendlix:timetable-updated");

  runSupabaseBg(() => {
    let q = supabase.from("timetables").delete().eq("id", slot_id);
    if (school_id) q = q.eq("school_id", school_id);
    return q;
  });

  return true;
}

// ==============================================================================
// 7. TEACHER & STAFF DAILY ATTENDANCE (CHECK-IN / CHECK-OUT)
// ==============================================================================

export function formatCurrentTime(d: Date = new Date()): string {
  let hours = d.getHours();
  const minutes = d.getMinutes();
  const ampm = hours >= 12 ? "PM" : "AM";
  hours = hours % 12;
  hours = hours ? hours : 12;
  const minStr = minutes < 10 ? "0" + minutes : String(minutes);
  const hrStr = hours < 10 ? "0" + hours : String(hours);
  return `${hrStr}:${minStr} ${ampm}`;
}

export function getStaffAttendance(school_id: string, date: string = getTodayDateStr()): StaffAttendanceRecord[] {
  initializeStore();
  const allSaved = getStorage<StaffAttendanceRecord[]>(KEY_STAFF_ATTENDANCE, SEED_STAFF_ATTENDANCE);
  const staffMembers = getStaff(school_id, true);

  // Match saved record or synthesize an unrecorded / absent placeholder for that day
  return staffMembers.map((staff) => {
    const existing = allSaved.find(
      (rec) => rec.school_id === school_id && rec.user_id === staff.id && rec.date === date
    );

    if (existing) {
      return {
        ...existing,
        user_name: staff.name,
        user_role: staff.role,
        user_identifier: staff.identifier,
        user_phone: staff.phone,
      };
    }

    return {
      id: `sa-rec-${staff.id}-${date}`,
      school_id,
      user_id: staff.id,
      user_name: staff.name,
      user_role: staff.role,
      user_identifier: staff.identifier,
      user_phone: staff.phone,
      date,
      check_in_time: null,
      check_out_time: null,
      status: "ABSENT" as StaffAttendanceStatus,
      notes: "No check-in recorded",
      created_at: new Date().toISOString(),
    };
  });
}

export function getStaffAttendanceStats(school_id: string, date: string = getTodayDateStr()) {
  const records = getStaffAttendance(school_id, date);
  const total = records.length;
  const present = records.filter((r) => r.status === "PRESENT").length;
  const late = records.filter((r) => r.status === "LATE").length;
  const onLeave = records.filter((r) => r.status === "ON_LEAVE").length;
  const absent = records.filter((r) => r.status === "ABSENT").length;

  return {
    totalStaff: total,
    present,
    late,
    onLeave,
    absent,
  };
}

export function getSchoolStaffAttendanceRecords(school_id: string): StaffAttendanceRecord[] {
  initializeStore();
  const allSaved = getStorage<StaffAttendanceRecord[]>(KEY_STAFF_ATTENDANCE, SEED_STAFF_ATTENDANCE);
  return allSaved.filter((r) => r.school_id === school_id);
}

export function saveStaffAttendanceRecord(
  school_id: string,
  record: Partial<StaffAttendanceRecord> & { user_id: string; date: string }
): StaffAttendanceRecord {
  initializeStore();
  const allSaved = getStorage<StaffAttendanceRecord[]>(KEY_STAFF_ATTENDANCE, SEED_STAFF_ATTENDANCE);
  const staffMembers = getStaff(school_id);
  const staff = staffMembers.find((s) => s.id === record.user_id);

  const idx = allSaved.findIndex(
    (r) => r.school_id === school_id && r.user_id === record.user_id && r.date === record.date
  );

  let updatedRecord: StaffAttendanceRecord;

  if (idx !== -1) {
    updatedRecord = {
      ...allSaved[idx],
      ...record,
      user_name: staff?.name || allSaved[idx].user_name || "Staff Member",
      user_role: staff?.role || allSaved[idx].user_role || "TEACHER",
      user_identifier: staff?.identifier || allSaved[idx].user_identifier || "",
      user_phone: staff?.phone || allSaved[idx].user_phone || "",
    };
    allSaved[idx] = updatedRecord;
  } else {
    updatedRecord = {
      id: "sa-" + Math.random().toString(36).substring(2, 9),
      school_id,
      user_id: record.user_id,
      user_name: staff?.name || "Staff Member",
      user_role: staff?.role || "TEACHER",
      user_identifier: staff?.identifier || "",
      user_phone: staff?.phone || "",
      date: record.date,
      check_in_time: record.check_in_time !== undefined ? record.check_in_time : null,
      check_out_time: record.check_out_time !== undefined ? record.check_out_time : null,
      status: record.status || "PRESENT",
      notes: record.notes || "",
      created_at: new Date().toISOString(),
    };
    allSaved.unshift(updatedRecord);
  }

  setStorage(KEY_STAFF_ATTENDANCE, allSaved);
  dispatchStoreEvent("attendlix:staff-attendance-updated");

  // Sync to Supabase using unique (school_id, user_id, date) constraint
  runSupabaseBg(() =>
    supabase.from("staff_attendance").upsert(
      [
        {
          id: updatedRecord.id,
          school_id: updatedRecord.school_id,
          user_id: updatedRecord.user_id,
          user_name: updatedRecord.user_name || null,
          user_role: updatedRecord.user_role || null,
          date: updatedRecord.date,
          check_in_time: updatedRecord.check_in_time,
          check_out_time: updatedRecord.check_out_time,
          status: updatedRecord.status,
          notes: updatedRecord.notes || null,
        },
      ],
      { onConflict: "school_id,user_id,date" }
    )
  );

  return updatedRecord;
}

export function getStaffTodayRecord(
  school_id: string,
  user_id: string,
  date: string = getTodayDateStr()
): StaffAttendanceRecord | null {
  initializeStore();
  const allSaved = getStorage<StaffAttendanceRecord[]>(KEY_STAFF_ATTENDANCE, SEED_STAFF_ATTENDANCE);
  const found = allSaved.find(
    (r) => r.school_id === school_id && r.user_id === user_id && r.date === date
  );
  return found || null;
}

export function calculateStaffDuration(checkIn?: string | null, checkOut?: string | null): string {
  if (!checkIn) return "—";
  if (!checkOut) return "In Progress";
  try {
    const parseTime = (tStr: string) => {
      const match = tStr.trim().match(/^(\d{1,2}):(\d{2})\s*(AM|PM)?$/i);
      if (!match) return null;
      let hours = parseInt(match[1], 10);
      const minutes = parseInt(match[2], 10);
      const ampm = match[3]?.toUpperCase();
      if (ampm === "PM" && hours < 12) hours += 12;
      if (ampm === "AM" && hours === 12) hours = 0;
      return hours * 60 + minutes;
    };
    const inMins = parseTime(checkIn);
    const outMins = parseTime(checkOut);
    if (inMins === null || outMins === null || outMins < inMins) {
      return "—";
    }
    const diff = outMins - inMins;
    const h = Math.floor(diff / 60);
    const m = diff % 60;
    if (h === 0) return `${m}m`;
    return m > 0 ? `${h}h ${m}m` : `${h}h`;
  } catch {
    return "—";
  }
}

export function getStaffAttendanceHistory(
  school_id: string,
  user_id: string
): StaffAttendanceRecord[] {
  initializeStore();
  const allSaved = getStorage<StaffAttendanceRecord[]>(KEY_STAFF_ATTENDANCE, SEED_STAFF_ATTENDANCE);
  const found = allSaved.filter(
    (r) => r.school_id === school_id && r.user_id === user_id
  );
  return found.sort((a, b) => (b.date || "").localeCompare(a.date || ""));
}

export function getStaffMonthlyAttendanceSummary(
  school_id: string,
  user_id: string,
  year: number,
  monthIndex0: number // 0 = Jan ... 11 = Dec
): {
  present: number;
  late: number;
  absent: number;
  onLeave: number;
  totalDays: number;
  records: StaffAttendanceRecord[];
} {
  initializeStore();
  const allSaved = getStorage<StaffAttendanceRecord[]>(KEY_STAFF_ATTENDANCE, SEED_STAFF_ATTENDANCE);
  const monthPrefix = `${year}-${String(monthIndex0 + 1).padStart(2, "0")}`;

  const monthRecords = allSaved
    .filter((r) => r.school_id === school_id && r.user_id === user_id && (r.date || "").startsWith(monthPrefix))
    .sort((a, b) => (b.date || "").localeCompare(a.date || ""));

  let present = monthRecords.filter((r) => r.status === "PRESENT").length;
  const late = monthRecords.filter((r) => r.status === "LATE").length;
  let absent = monthRecords.filter((r) => r.status === "ABSENT").length;
  const onLeave = monthRecords.filter((r) => r.status === "ON_LEAVE").length;

  const todayStr = getTodayDateStr();
  const staffUser = getStaff(school_id).find((s) => s.id === user_id);
  const isStaffActive = (staffUser?.status || "ACTIVE") === "ACTIVE";
  if (
    todayStr.startsWith(monthPrefix) &&
    isStaffActive &&
    !monthRecords.some((r) => r.date === todayStr)
  ) {
    absent += 1;
  }

  return {
    present,
    late,
    absent,
    onLeave,
    totalDays: present + late + absent + onLeave,
    records: monthRecords,
  };
}

export function teacherCheckIn(
  school_id: string,
  user_id: string
): { success: boolean; record: StaffAttendanceRecord; error?: string } {
  initializeStore();
  const date = getTodayDateStr();
  const now = new Date();
  const timeFormatted = formatCurrentTime(now);

  const school = getSchool(school_id);
  const cutoffMins = parseClockTimeMinutes(school?.late_cutoff) ?? 8 * 60 + 15;
  const currentMins = now.getHours() * 60 + now.getMinutes();
  const isLate = currentMins > cutoffMins;
  const status: StaffAttendanceStatus = isLate ? "LATE" : "PRESENT";

  const existing = getStaffTodayRecord(school_id, user_id, date);

  const saved = saveStaffAttendanceRecord(school_id, {
    user_id,
    date,
    check_in_time: timeFormatted,
    status: existing?.status === "ON_LEAVE" ? "ON_LEAVE" : status,
    notes: isLate ? "Self check-in (Late arrival)" : "Self check-in (On-time)",
  });

  return { success: true, record: saved };
}

export function teacherCheckOut(
  school_id: string,
  user_id: string
): { success: boolean; record: StaffAttendanceRecord; error?: string } {
  initializeStore();
  const date = getTodayDateStr();
  const now = new Date();
  const timeFormatted = formatCurrentTime(now);

  const existing = getStaffTodayRecord(school_id, user_id, date);
  if (!existing || !existing.check_in_time) {
    // Auto check-in first if missing
    teacherCheckIn(school_id, user_id);
  }

  const saved = saveStaffAttendanceRecord(school_id, {
    user_id,
    date,
    check_out_time: timeFormatted,
  });

  return { success: true, record: saved };
}

// ----------------------------------------------------
// NOTIFICATIONS SYSTEM
// ----------------------------------------------------
const PERSONAL_NOTIFICATION_CATEGORIES = new Set([
  "ATTENDANCE",
  "FEE",
  "CHAT",
  "HOMEWORK",
  "REPORT",
  "ACCOUNT",
]);

export function getParentUserIdForStudent(
  school_id: string,
  student_id: string,
  studentCode?: string
): string | undefined {
  const users = getStorage<User[]>(KEY_USERS, SEED_USERS);
  const match = users.find(
    (u) =>
      u.school_id === school_id &&
      u.role === "STUDENT_PARENT" &&
      (u.id === student_id || (studentCode && u.identifier === studentCode))
  );
  return match?.id;
}

export function getNotifications(
  school_id?: string,
  role?: UserRole,
  user_id?: string
): AppNotification[] {
  initializeStore();
  if (!role) return [];
  const allNotifs = getStorage<AppNotification[]>(KEY_NOTIFICATIONS, SEED_NOTIFICATIONS);

  return allNotifs
    .filter((n) => {
      // Fail closed if notification has no explicit target_role
      if (!n.target_role) return false;

      // 1. SUPER_ADMIN: Platform-level notifications ONLY
      if (role === "SUPER_ADMIN") {
        return (
          n.target_role === "SUPER_ADMIN" ||
          n.school_id === "GLOBAL" ||
          n.category === "TENANT"
        );
      }

      // Strictly hide platform-level Super Admin notifications from school roles
      if (
        n.target_role === "SUPER_ADMIN" ||
        n.category === "TENANT"
      ) {
        return false;
      }

      // 2. Strict Tenant Separation:
      const effectiveSchoolId = school_id || SEED_SCHOOL_ID;
      const notifSchoolId = n.school_id || SEED_SCHOOL_ID;
      if (notifSchoolId !== effectiveSchoolId) {
        return false;
      }

      // 3. STUDENT_PARENT: Fail-closed cross-child privacy
      if (role === "STUDENT_PARENT") {
        if (n.target_role !== "STUDENT_PARENT" && n.target_role !== "ALL") {
          return false;
        }
        if (n.category === "STAFF" || n.category === "ADMISSION") {
          return false;
        }
        if (PERSONAL_NOTIFICATION_CATEGORIES.has(n.category)) {
          return Boolean(user_id && n.target_user_id && n.target_user_id === user_id);
        }
        if (n.target_user_id && (!user_id || n.target_user_id !== user_id)) {
          return false;
        }
        return true;
      }

      // 4. TEACHER: Fail-closed personal teacher scoping
      if (role === "TEACHER") {
        if (n.target_role !== "TEACHER" && n.target_role !== "ALL") {
          return false;
        }
        if (PERSONAL_NOTIFICATION_CATEGORIES.has(n.category)) {
          return Boolean(user_id && n.target_user_id && n.target_user_id === user_id);
        }
        if (n.target_user_id && (!user_id || n.target_user_id !== user_id)) {
          return false;
        }
        return true;
      }

      // 5. PRINCIPAL & ACCOUNTANT:
      if (role === "PRINCIPAL" || role === "ACCOUNTANT") {
        if (
          n.target_role !== "PRINCIPAL" &&
          n.target_role !== "ACCOUNTANT" &&
          n.target_role !== "ALL"
        ) {
          return false;
        }
        if (n.target_user_id && (!user_id || n.target_user_id !== user_id)) {
          return false;
        }
        return true;
      }

      return false;
    })
    .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
}

export function addNotification(
  data: Omit<AppNotification, "id" | "created_at" | "read"> & {
    initialRead?: boolean;
    suppressToast?: boolean;
  }
): AppNotification {
  initializeStore();
  const targetSchoolId = data.school_id || SEED_SCHOOL_ID;
  const notifications = getStorage<AppNotification[]>(KEY_NOTIFICATIONS, SEED_NOTIFICATIONS);

  // Fail closed check: warn/avoid un-targeted personal notifications; dedupe within 60s
  const nowMs = Date.now();
  const existingDuplicate = notifications.find(
    (n) =>
      n.school_id === targetSchoolId &&
      n.target_role === (data.target_role || "ALL") &&
      (n.target_user_id || "") === (data.target_user_id || "") &&
      n.category === (data.category || "SYSTEM") &&
      n.title === data.title &&
      n.message === data.message &&
      Math.abs(nowMs - new Date(n.created_at).getTime()) < 60000
  );
  if (existingDuplicate) {
    return existingDuplicate;
  }

  const notif: AppNotification = {
    id: "notif-" + Date.now().toString(36) + "-" + Math.random().toString(36).substring(2, 6),
    school_id: targetSchoolId,
    target_role: data.target_role || "ALL",
    target_user_id: data.target_user_id,
    title: data.title,
    title_ur: data.title_ur,
    message: data.message,
    message_ur: data.message_ur,
    type: data.type || "INFO",
    category: data.category || "SYSTEM",
    read: Boolean(data.initialRead),
    created_at: new Date().toISOString(),
    action_url: data.action_url,
  };

  const sameSchool = [notif, ...notifications.filter((n) => n.school_id === targetSchoolId)].slice(0, 50);
  const otherSchools = notifications.filter((n) => n.school_id !== targetSchoolId);
  setStorage(KEY_NOTIFICATIONS, [...sameSchool, ...otherSchools]);

  if (typeof window !== "undefined") {
    window.dispatchEvent(
      new CustomEvent("attendlix:notification", {
        detail: { ...notif, _suppressToast: Boolean(data.suppressToast) },
      })
    );
  }

  runSupabaseBg(() =>
    supabase.from("notifications").insert([
      {
        id: notif.id,
        school_id: notif.school_id,
        target_role: notif.target_role,
        target_user_id: notif.target_user_id || null,
        title: notif.title,
        title_ur: notif.title_ur,
        message: notif.message,
        message_ur: notif.message_ur,
        type: notif.type,
        category: notif.category,
        read: notif.read,
        is_read: notif.read,
        created_at: notif.created_at,
      },
    ])
  );

  return notif;
}

export function ingestServerNotification(
  raw: Partial<AppNotification> & { id: string; title: string; message: string; is_read?: boolean }
): AppNotification {
  initializeStore();
  const targetSchoolId = raw.school_id || SEED_SCHOOL_ID;
  const notif: AppNotification = {
    id: raw.id,
    school_id: targetSchoolId,
    target_role: raw.target_role || "STUDENT_PARENT",
    target_user_id: raw.target_user_id,
    title: raw.title,
    title_ur: raw.title_ur,
    message: raw.message,
    message_ur: raw.message_ur,
    type: raw.type || "INFO",
    category: raw.category || "SYSTEM",
    read: Boolean(raw.read ?? raw.is_read),
    created_at: raw.created_at || new Date().toISOString(),
    action_url: raw.action_url,
  };

  const notifications = getStorage<AppNotification[]>(KEY_NOTIFICATIONS, SEED_NOTIFICATIONS);
  if (!notifications.some((n) => n.id === notif.id)) {
    const sameSchool = [notif, ...notifications.filter((n) => n.school_id === notif.school_id)].slice(0, 50);
    const otherSchools = notifications.filter((n) => n.school_id !== notif.school_id);
    setStorage(KEY_NOTIFICATIONS, [...sameSchool, ...otherSchools]);
  }
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent("attendlix:notification", { detail: notif }));
  }
  return notif;
}

export function markNotificationCategoryAsRead(
  school_id: string,
  role: UserRole,
  user_id: string,
  category: AppNotification["category"]
): void {
  initializeStore();
  const visible = getNotifications(school_id, role, user_id);
  const matchingIds = new Set(
    visible.filter((n) => !n.read && n.category === category).map((n) => n.id)
  );
  if (matchingIds.size === 0) return;

  const allNotifs = getStorage<AppNotification[]>(KEY_NOTIFICATIONS, SEED_NOTIFICATIONS);
  setStorage(
    KEY_NOTIFICATIONS,
    allNotifs.map((n) => (matchingIds.has(n.id) ? { ...n, read: true } : n))
  );
  dispatchStoreEvent("attendlix:notification-updated");
}

function syncReadReceiptsFromBellCategories(
  school_id?: string,
  role?: UserRole,
  user_id?: string,
  categories?: Set<AppNotification["category"]>
): void {
  if (!school_id || !role || !user_id || !categories || categories.size === 0) return;

  let readerId = user_id;
  let matchedStudentId: string | undefined;
  if (role === "STUDENT_PARENT") {
    const users = getStorage<User[]>(KEY_USERS, SEED_USERS);
    const u = users.find((x) => x.id === user_id);
    const students = getStudents(school_id, true);
    const st = students.find(
      (s) =>
        s.id === user_id ||
        (u?.identifier && s.student_id === u.identifier) ||
        (u?.phone && s.parent_whatsapp === u.phone)
    );
    if (st) {
      readerId = st.id;
      matchedStudentId = st.id;
    }
  }

  if (categories.has("ANNOUNCEMENT") && (role === "TEACHER" || role === "STUDENT_PARENT")) {
    const anns = getAnnouncementsForAudience(school_id, role);
    if (anns.length > 0) {
      markAllItemsAsRead(
        school_id,
        readerId,
        "ANNOUNCEMENT",
        anns.map((a) => a.id)
      );
    }
  }

  if (categories.has("REPORT") && role === "STUDENT_PARENT" && matchedStudentId) {
    const reps = getStudentReports(school_id, matchedStudentId);
    if (reps.length > 0) {
      markAllItemsAsRead(
        school_id,
        readerId,
        "REMARK",
        reps.map((r) => r.id)
      );
    }
  }

  if (categories.has("CHAT") && role === "STUDENT_PARENT" && matchedStudentId && typeof window !== "undefined") {
    try {
      window.localStorage.setItem(
        `attendlix_parent_chat_read_${school_id}_${matchedStudentId}`,
        new Date().toISOString()
      );
      window.dispatchEvent(new Event("attendlix:parent-chat-read-updated"));
    } catch {
      // Ignore
    }
  }
}

export function markNotificationAsRead(
  id: string,
  school_id?: string,
  role?: UserRole,
  user_id?: string
): void {
  initializeStore();
  const allNotifs = getStorage<AppNotification[]>(KEY_NOTIFICATIONS, SEED_NOTIFICATIONS);
  const target = allNotifs.find((n) => n.id === id);
  const updated = allNotifs.map((n) =>
    n.id === id && (!school_id || n.school_id === school_id) ? { ...n, read: true } : n
  );
  setStorage(KEY_NOTIFICATIONS, updated);
  dispatchStoreEvent("attendlix:notification-updated");

  if (target && school_id && role && user_id) {
    const remainingSameCategory = getNotifications(school_id, role, user_id).some(
      (n) => !n.read && n.category === target.category
    );
    if (!remainingSameCategory) {
      syncReadReceiptsFromBellCategories(school_id, role, user_id, new Set([target.category]));
    }
  }

  runSupabaseBg(() => {
    let q = supabase.from("notifications").update({ read: true, is_read: true }).eq("id", id);
    if (school_id) q = q.eq("school_id", school_id);
    return q;
  });
}

export function markAllNotificationsAsRead(
  school_id?: string,
  role?: UserRole,
  user_id?: string
): void {
  initializeStore();
  const allNotifs = getStorage<AppNotification[]>(KEY_NOTIFICATIONS, SEED_NOTIFICATIONS);
  const visible = getNotifications(school_id, role, user_id);
  const visibleIds = new Set(visible.map((v) => v.id));
  const unreadCats = new Set(visible.filter((v) => !v.read).map((v) => v.category));

  const updated = allNotifs.map((n) => (visibleIds.has(n.id) ? { ...n, read: true } : n));
  setStorage(KEY_NOTIFICATIONS, updated);
  dispatchStoreEvent("attendlix:notification-updated");

  if (unreadCats.size > 0) {
    syncReadReceiptsFromBellCategories(school_id, role, user_id, unreadCats);
  }

  if (visibleIds.size > 0) {
    runSupabaseBg(() =>
      supabase
        .from("notifications")
        .update({ read: true, is_read: true })
        .in("id", Array.from(visibleIds))
    );
  }
}

export function clearAllNotifications(
  school_id?: string,
  role?: UserRole,
  user_id?: string
): void {
  initializeStore();
  const allNotifs = getStorage<AppNotification[]>(KEY_NOTIFICATIONS, SEED_NOTIFICATIONS);
  const visible = getNotifications(school_id, role, user_id);
  const visibleIds = new Set(visible.map((v) => v.id));
  if (visibleIds.size > 0) {
    markSeedIdsDeleted(Array.from(visibleIds));
    runSupabaseBg(() =>
      supabase.from("notifications").delete().in("id", Array.from(visibleIds))
    );
  }

  const filtered = allNotifs.filter((n) => !visibleIds.has(n.id));
  setStorage(KEY_NOTIFICATIONS, filtered);
  dispatchStoreEvent("attendlix:notification-updated");
}

// ----------------------------------------------------
// STUDENT REPORTS & TEACHER REMARKS
// ----------------------------------------------------
export function getStudentReports(
  school_id?: string,
  student_id?: string
): StudentReport[] {
  initializeStore();
  const reports = getStorage<StudentReport[]>(KEY_STUDENT_REPORTS, SEED_STUDENT_REPORTS);
  return reports
    .filter((r) => {
      if (school_id && r.school_id !== school_id) {
        return false;
      }
      if (student_id && r.student_id !== student_id) {
        return false;
      }
      return true;
    })
    .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
}

export function addStudentReport(
  data: Omit<StudentReport, "id" | "created_at">
): StudentReport {
  initializeStore();
  const newReport: StudentReport = {
    id: "rep-" + Date.now().toString(36) + "-" + Math.random().toString(36).substring(2, 6),
    school_id: data.school_id || SEED_SCHOOL_ID,
    student_id: data.student_id,
    student_name: data.student_name,
    teacher_id: data.teacher_id,
    teacher_name: data.teacher_name,
    category: data.category,
    rating: data.rating,
    remarks: data.remarks,
    created_at: new Date().toISOString(),
  };

  const current = getStorage<StudentReport[]>(KEY_STUDENT_REPORTS, SEED_STUDENT_REPORTS);
  setStorage(KEY_STUDENT_REPORTS, [newReport, ...current]);

  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent("attendlix:report-added", { detail: newReport }));
  }

  // Non-blocking sync to Supabase student_reports table if available
  try {
    (async () => {
      try {
        await supabase.from("student_reports").insert([
          {
            id: newReport.id,
            school_id: newReport.school_id,
            student_id: newReport.student_id,
            student_name: newReport.student_name,
            teacher_id: newReport.teacher_id,
            teacher_name: newReport.teacher_name,
            category: newReport.category,
            rating: newReport.rating,
            remarks: newReport.remarks,
            created_at: newReport.created_at,
          },
        ]);
      } catch {
        // non-blocking
      }
    })();
  } catch {
    // non-blocking
  }

  return newReport;
}

// ---------------------------------------------------------------------------
// PERSISTENT READ RECEIPTS (ANNOUNCEMENTS & TEACHER REMARKS)
// ---------------------------------------------------------------------------

export type ReadItemType = "ANNOUNCEMENT" | "REMARK";

interface StoredReadReceiptMap {
  [scopeKey: string]: string[];
}

function buildReadReceiptScopeKey(
  school_id: string,
  reader_id: string,
  item_type: ReadItemType
): string {
  return `${school_id}::${reader_id}::${item_type}`;
}

export function getReadItemIds(
  school_id: string,
  reader_id: string,
  item_type: ReadItemType
): string[] {
  if (!school_id || !reader_id) return [];
  const all = getStorage<StoredReadReceiptMap>(KEY_READ_RECEIPTS, {});
  const scopeKey = buildReadReceiptScopeKey(school_id, reader_id, item_type);
  const list = all[scopeKey];
  return Array.isArray(list) ? list : [];
}

function saveReadItemIdsLocal(
  school_id: string,
  reader_id: string,
  item_type: ReadItemType,
  ids: string[]
): string[] {
  const uniqueIds = Array.from(new Set(ids.filter(Boolean)));
  const all = getStorage<StoredReadReceiptMap>(KEY_READ_RECEIPTS, {});
  const scopeKey = buildReadReceiptScopeKey(school_id, reader_id, item_type);
  setStorage(KEY_READ_RECEIPTS, {
    ...all,
    [scopeKey]: uniqueIds,
  });

  if (typeof window !== "undefined") {
    window.dispatchEvent(
      new CustomEvent("attendlix:read-receipts-updated", {
        detail: { school_id, reader_id, item_type, ids: uniqueIds },
      })
    );
  }

  return uniqueIds;
}

export async function syncReadItemIdsFromSupabase(
  school_id: string,
  reader_id: string,
  item_type: ReadItemType
): Promise<string[]> {
  const localIds = getReadItemIds(school_id, reader_id, item_type);
  if (!school_id || !reader_id) return localIds;

  try {
    const { data, error } = await supabase
      .from("read_receipts")
      .select("item_id")
      .eq("school_id", school_id)
      .eq("reader_id", reader_id)
      .eq("item_type", item_type);

    if (error || !Array.isArray(data)) {
      return localIds;
    }

    const remoteIds = data
      .map((row: { item_id?: string }) => row.item_id)
      .filter((id): id is string => typeof id === "string" && id.length > 0);

    const merged = Array.from(new Set([...localIds, ...remoteIds]));
    if (merged.length !== localIds.length) {
      return saveReadItemIdsLocal(school_id, reader_id, item_type, merged);
    }
    return merged;
  } catch {
    return localIds;
  }
}

export function markItemAsRead(
  school_id: string,
  reader_id: string,
  item_type: ReadItemType,
  item_id: string
): string[] {
  if (!school_id || !reader_id || !item_id) {
    return getReadItemIds(school_id, reader_id, item_type);
  }

  const current = getReadItemIds(school_id, reader_id, item_type);
  if (current.includes(item_id)) return current;

  const updated = saveReadItemIdsLocal(school_id, reader_id, item_type, [...current, item_id]);

  // Non-blocking sync to Supabase read_receipts table
  try {
    (async () => {
      try {
        await supabase.from("read_receipts").upsert(
          [
            {
              id: `rr-${school_id}-${reader_id}-${item_type}-${item_id}`,
              school_id,
              reader_id,
              item_type,
              item_id,
              read_at: new Date().toISOString(),
            },
          ],
          { onConflict: "school_id,reader_id,item_type,item_id" }
        );
      } catch {
        // non-blocking
      }
    })();
  } catch {
    // non-blocking
  }

  return updated;
}

export function markAllItemsAsRead(
  school_id: string,
  reader_id: string,
  item_type: ReadItemType,
  item_ids: string[]
): string[] {
  if (!school_id || !reader_id || item_ids.length === 0) {
    return getReadItemIds(school_id, reader_id, item_type);
  }

  const current = getReadItemIds(school_id, reader_id, item_type);
  const pendingIds = item_ids.filter((id) => Boolean(id) && !current.includes(id));
  if (pendingIds.length === 0) return current;

  const updated = saveReadItemIdsLocal(school_id, reader_id, item_type, [
    ...current,
    ...pendingIds,
  ]);

  // Non-blocking batch sync to Supabase read_receipts table
  try {
    const nowIso = new Date().toISOString();
    const rows = pendingIds.map((item_id) => ({
      id: `rr-${school_id}-${reader_id}-${item_type}-${item_id}`,
      school_id,
      reader_id,
      item_type,
      item_id,
      read_at: nowIso,
    }));
    (async () => {
      try {
        await supabase
          .from("read_receipts")
          .upsert(rows, { onConflict: "school_id,reader_id,item_type,item_id" });
      } catch {
        // non-blocking
      }
    })();
  } catch {
    // non-blocking
  }

  return updated;
}

// ---------------------------------------------------------------------------
// CROSS-BROWSER & MULTI-PORTAL SUPABASE HYDRATION (THROTTLED, OFFLINE-SAFE)
// ---------------------------------------------------------------------------

const hydrationTimestamps: Record<string, number> = {};
const HYDRATION_THROTTLE_MS = 5000;

function mergeRowsForTenant<T extends { id: string }>(
  storageKey: string,
  fallbackSeed: T[],
  schoolId: string,
  remoteRows: T[],
  deletedSet: Set<string>,
  getTenant: (item: T) => string,
  compositeKey?: (item: T) => string
): boolean {
  const existing = getStorage<T[]>(storageKey, fallbackSeed);
  const remoteValid = remoteRows.filter(
    (r) => r && r.id && !deletedSet.has(r.id) && !LEGACY_QA_JUNK_IDS.has(r.id)
  );
  if (remoteValid.length === 0) return false;

  const mergedOther = existing.filter((item) => getTenant(item) !== schoolId);
  const localTenant = existing.filter((item) => getTenant(item) === schoolId);

  const byKey = new Map<string, T>();
  for (const item of localTenant) {
    const key = compositeKey ? compositeKey(item) : item.id;
    byKey.set(key, item);
  }

  let changed = false;
  for (const remoteItem of remoteValid) {
    const key = compositeKey ? compositeKey(remoteItem) : remoteItem.id;
    const localItem = byKey.get(key);
    if (!localItem) {
      byKey.set(key, remoteItem);
      changed = true;
    } else {
      // Preserve localItem.id when merging by compositeKey so seed IDs don't appear missing later
      const mergedItem = compositeKey
        ? { ...localItem, ...remoteItem, id: localItem.id }
        : { ...localItem, ...remoteItem };
      if (JSON.stringify(localItem) !== JSON.stringify(mergedItem)) {
        byKey.set(key, mergedItem);
        changed = true;
      }
    }
  }

  if (changed) {
    setStorage(storageKey, [...Array.from(byKey.values()), ...mergedOther]);
  }
  return changed;
}

export async function hydrateSchoolFromSupabase(
  school_id: string,
  force: boolean = false
): Promise<boolean> {
  if (typeof window === "undefined" || !school_id) return false;
  if (typeof navigator !== "undefined" && navigator.onLine === false) return false;

  const now = Date.now();
  if (!force && hydrationTimestamps[school_id] && now - hydrationTimestamps[school_id] < HYDRATION_THROTTLE_MS) {
    return false;
  }
  hydrationTimestamps[school_id] = now;
  initializeStore();

  const deletedSet = new Set(getDeletedSeedIds());
  let anyChanged = false;

  try {
    const [
      schRes,
      usrRes,
      clsRes,
      stuRes,
      annRes,
      attRes,
      saRes,
      hwRes,
      exmRes,
      feeRes,
      ttRes,
      perRes,
      subRes,
      msgRes,
      notifRes,
      repRes,
    ] = await Promise.allSettled([
      supabase.from("schools").select("*").eq("id", school_id).maybeSingle(),
      supabase.from("users").select("*").eq("school_id", school_id),
      supabase.from("classes").select("*").eq("school_id", school_id),
      supabase.from("students").select("*").eq("school_id", school_id),
      supabase.from("announcements").select("*").eq("school_id", school_id),
      supabase.from("attendance").select("*").eq("school_id", school_id),
      supabase.from("staff_attendance").select("*").eq("school_id", school_id),
      supabase.from("homework").select("*").eq("school_id", school_id),
      supabase.from("exam_marks").select("*").eq("school_id", school_id),
      supabase.from("fee_records").select("*").eq("school_id", school_id),
      supabase.from("timetables").select("*").eq("school_id", school_id),
      supabase.from("school_periods").select("*").eq("school_id", school_id).order("sort_order", { ascending: true }),
      supabase.from("school_subjects").select("*").eq("school_id", school_id),
      supabase.from("messages").select("*").eq("school_id", school_id),
      supabase.from("notifications").select("*").or(`school_id.eq.${school_id},school_id.eq.GLOBAL`),
      supabase.from("student_reports").select("*").eq("school_id", school_id),
    ]);

    if (schRes.status === "fulfilled" && schRes.value.data) {
      const remoteSchool = schRes.value.data as School;
      const schools = getStorage<School[]>(KEY_SCHOOLS, SEED_SCHOOLS);
      const idx = schools.findIndex((s) => s.id === school_id);
      if (idx === -1) {
        setStorage(KEY_SCHOOLS, [remoteSchool, ...schools]);
        anyChanged = true;
      } else {
        const merged = { ...schools[idx], ...remoteSchool };
        if (JSON.stringify(schools[idx]) !== JSON.stringify(merged)) {
          schools[idx] = merged;
          setStorage(KEY_SCHOOLS, schools);
          anyChanged = true;
        }
      }
      if (Array.isArray(remoteSchool.periods) && remoteSchool.periods.length > 0) {
        const curPeriods = getStorage<SchoolPeriod[]>(KEY_SCHOOL_PERIODS, []);
        const otherPeriods = curPeriods.filter((p) => p.school_id !== school_id);
        setStorage(KEY_SCHOOL_PERIODS, [...otherPeriods, ...remoteSchool.periods.map((p) => ({ ...p, school_id }))]);
      }
      if (Array.isArray(remoteSchool.subjects) && remoteSchool.subjects.length > 0) {
        const curSubjects = getStorage<SchoolSubject[]>(KEY_SCHOOL_SUBJECTS, []);
        const otherSubjects = curSubjects.filter((s) => s.school_id !== school_id);
        setStorage(KEY_SCHOOL_SUBJECTS, [...otherSubjects, ...remoteSchool.subjects.map((s) => ({ ...s, school_id }))]);
      }
    }

    if (usrRes.status === "fulfilled" && Array.isArray(usrRes.value.data)) {
      const normalizedUsers = (usrRes.value.data as (User & { password_hash?: string })[]).map((u) => ({
        ...u,
        tempPassword: u.tempPassword || u.password_hash || undefined,
      }));
      if (mergeRowsForTenant(KEY_USERS, SEED_USERS, school_id, normalizedUsers, deletedSet, (u) => u.school_id)) {
        anyChanged = true;
      }
    }

    if (clsRes.status === "fulfilled" && Array.isArray(clsRes.value.data)) {
      if (mergeRowsForTenant(KEY_CLASSES, SEED_CLASSES, school_id, clsRes.value.data as SchoolClass[], deletedSet, (c) => c.school_id)) {
        anyChanged = true;
      }
    }

    if (stuRes.status === "fulfilled" && Array.isArray(stuRes.value.data)) {
      if (mergeRowsForTenant(KEY_STUDENTS, SEED_STUDENTS, school_id, stuRes.value.data as Student[], deletedSet, (s) => s.school_id)) {
        anyChanged = true;
      }
    }

    if (annRes.status === "fulfilled" && Array.isArray(annRes.value.data)) {
      if (mergeRowsForTenant(KEY_ANNOUNCEMENTS, SEED_ANNOUNCEMENTS, school_id, annRes.value.data as Announcement[], deletedSet, (a) => a.school_id)) {
        anyChanged = true;
      }
    }

    if (attRes.status === "fulfilled" && Array.isArray(attRes.value.data)) {
      const existingAtt = getStorage<AttendanceRecord[]>(KEY_ATTENDANCE, SEED_ATTENDANCE);
      const pendingKeys = new Set(
        existingAtt
          .filter((a) => a.school_id === school_id && a.is_offline_pending)
          .map((a) => `${a.school_id}::${a.student_id}::${a.date}`)
      );
      const filteredRemote = (attRes.value.data as AttendanceRecord[]).filter(
        (r) => !pendingKeys.has(`${r.school_id}::${r.student_id}::${r.date}`)
      );
      if (
        mergeRowsForTenant(
          KEY_ATTENDANCE,
          SEED_ATTENDANCE,
          school_id,
          filteredRemote,
          deletedSet,
          (a) => a.school_id,
          (a) => `${a.school_id}::${a.student_id}::${a.date}`
        )
      ) {
        anyChanged = true;
      }
    }

    if (saRes.status === "fulfilled" && Array.isArray(saRes.value.data)) {
      if (
        mergeRowsForTenant(
          KEY_STAFF_ATTENDANCE,
          SEED_STAFF_ATTENDANCE,
          school_id,
          saRes.value.data as StaffAttendanceRecord[],
          deletedSet,
          (s) => s.school_id,
          (s) => `${s.school_id}::${s.user_id}::${s.date}`
        )
      ) {
        anyChanged = true;
      }
    }

    if (hwRes.status === "fulfilled" && Array.isArray(hwRes.value.data)) {
      if (mergeRowsForTenant(KEY_HOMEWORK, SEED_HOMEWORK, school_id, hwRes.value.data as Homework[], deletedSet, (h) => h.school_id)) {
        anyChanged = true;
      }
    }

    if (exmRes.status === "fulfilled" && Array.isArray(exmRes.value.data)) {
      if (
        mergeRowsForTenant(
          KEY_EXAM_MARKS,
          SEED_EXAM_MARKS,
          school_id,
          exmRes.value.data as ExamMark[],
          deletedSet,
          (m) => m.school_id,
          (m) => `${m.school_id}::${m.class_id}::${m.student_id}::${m.exam_name}::${m.subject}`
        )
      ) {
        anyChanged = true;
      }
    }

    if (feeRes.status === "fulfilled" && Array.isArray(feeRes.value.data)) {
      if (
        mergeRowsForTenant(
          KEY_FEE_RECORDS,
          SEED_FEE_RECORDS,
          school_id,
          feeRes.value.data as FeeRecord[],
          deletedSet,
          (f) => f.school_id,
          (f) => `${f.school_id}::${f.student_id}::${f.month}::${f.year}`
        )
      ) {
        anyChanged = true;
      }
    }

    if (ttRes.status === "fulfilled" && Array.isArray(ttRes.value.data)) {
      const validClassIds = new Set(getClasses(school_id).map((c) => c.id));
      const validSlots = (ttRes.value.data as TimetableSlot[]).filter(
        (slot) => slot.class_id && validClassIds.has(slot.class_id)
      );
      if (mergeRowsForTenant(KEY_TIMETABLES, SEED_TIMETABLES, school_id, validSlots, deletedSet, (t) => t.school_id)) {
        anyChanged = true;
      }
    }

    if (perRes.status === "fulfilled" && Array.isArray(perRes.value.data) && perRes.value.data.length > 0) {
      const normalized = (perRes.value.data as Array<Record<string, any>>).map((p, i) => ({
        id: p.id,
        school_id,
        label: p.label,
        label_ur: p.label_ur || undefined,
        type: p.type || "TEACHING",
        start_time: p.start_time,
        end_time: p.end_time,
        order: typeof p.sort_order === "number" ? p.sort_order : i + 1,
      })) as SchoolPeriod[];
      const cur = getStorage<SchoolPeriod[]>(KEY_SCHOOL_PERIODS, []);
      const other = cur.filter((p) => p.school_id !== school_id);
      setStorage(KEY_SCHOOL_PERIODS, [...other, ...normalized]);
      anyChanged = true;
    }

    if (subRes.status === "fulfilled" && Array.isArray(subRes.value.data) && subRes.value.data.length > 0) {
      const normalized = subRes.value.data as SchoolSubject[];
      const cur = getStorage<SchoolSubject[]>(KEY_SCHOOL_SUBJECTS, []);
      const other = cur.filter((s) => s.school_id !== school_id);
      setStorage(KEY_SCHOOL_SUBJECTS, [...other, ...normalized]);
      anyChanged = true;
    }

    if (msgRes.status === "fulfilled" && Array.isArray(msgRes.value.data)) {
      const chatOnly = (msgRes.value.data as ChatMessage[]).filter(
        (m) => !isLeaveMessageContent(m.content)
      );
      if (mergeRowsForTenant(KEY_MESSAGES, SEED_MESSAGES, school_id, chatOnly, deletedSet, (m) => m.school_id)) {
        anyChanged = true;
      }
    }

    if (notifRes.status === "fulfilled" && Array.isArray(notifRes.value.data)) {
      const normalizedNotifs = (notifRes.value.data as (AppNotification & { is_read?: boolean })[]).map((n) => ({
        ...n,
        read: Boolean(n.read ?? n.is_read),
      }));
      if (mergeRowsForTenant(KEY_NOTIFICATIONS, SEED_NOTIFICATIONS, school_id, normalizedNotifs, deletedSet, (n) => n.school_id || school_id)) {
        anyChanged = true;
      }
    }

    if (repRes.status === "fulfilled" && Array.isArray(repRes.value.data)) {
      if (mergeRowsForTenant(KEY_STUDENT_REPORTS, SEED_STUDENT_REPORTS, school_id, repRes.value.data as StudentReport[], deletedSet, (r) => r.school_id)) {
        anyChanged = true;
      }
    }

    if (anyChanged) {
      dispatchStoreEvent("attendlix:hydrated", { school_id });
    }
  } catch {
    // non-blocking offline fallback
  }

  return anyChanged;
}

export async function hydrateAllSchoolsFromSupabase(force: boolean = false): Promise<boolean> {
  if (typeof window === "undefined") return false;
  if (typeof navigator !== "undefined" && navigator.onLine === false) return false;

  const now = Date.now();
  if (!force && hydrationTimestamps["__ALL__"] && now - hydrationTimestamps["__ALL__"] < HYDRATION_THROTTLE_MS) {
    return false;
  }
  hydrationTimestamps["__ALL__"] = now;
  initializeStore();

  try {
    const [schRes, usrRes] = await Promise.allSettled([
      supabase.from("schools").select("*"),
      supabase.from("users").select("*").eq("role", "PRINCIPAL"),
    ]);

    let changed = false;
    const deletedSet = new Set(getDeletedSeedIds());

    if (schRes.status === "fulfilled" && Array.isArray(schRes.value.data) && schRes.value.data.length > 0) {
      const localSchools = getStorage<School[]>(KEY_SCHOOLS, SEED_SCHOOLS);
      const map = new Map(localSchools.map((s) => [s.id, s]));
      for (const rs of schRes.value.data as School[]) {
        if (!rs?.id || deletedSet.has(rs.id)) continue;
        const prev = map.get(rs.id);
        if (!prev || JSON.stringify(prev) !== JSON.stringify({ ...prev, ...rs })) {
          map.set(rs.id, prev ? { ...prev, ...rs } : rs);
          changed = true;
        }
      }
      if (changed) {
        setStorage(KEY_SCHOOLS, Array.from(map.values()));
      }
    }

    if (usrRes.status === "fulfilled" && Array.isArray(usrRes.value.data) && usrRes.value.data.length > 0) {
      const localUsers = getStorage<User[]>(KEY_USERS, SEED_USERS);
      const map = new Map(localUsers.map((u) => [u.id, u]));
      let usersChanged = false;
      for (const ru of usrRes.value.data as (User & { password_hash?: string })[]) {
        if (!ru?.id || deletedSet.has(ru.id)) continue;
        const norm: User = { ...ru, tempPassword: ru.tempPassword || ru.password_hash || undefined };
        const prev = map.get(ru.id);
        if (!prev || JSON.stringify(prev) !== JSON.stringify({ ...prev, ...norm })) {
          map.set(ru.id, prev ? { ...prev, ...norm } : norm);
          usersChanged = true;
        }
      }
      if (usersChanged) {
        setStorage(KEY_USERS, Array.from(map.values()));
        changed = true;
      }
    }

    if (changed) {
      dispatchStoreEvent("attendlix:schools-updated");
      dispatchStoreEvent("attendlix:hydrated", { school_id: "GLOBAL" });
    }
    return changed;
  } catch {
    return false;
  }
}



