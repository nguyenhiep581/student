import { eq } from 'drizzle-orm';
import { db } from '../database/client.js';
import {
  users,
  departments,
  teachers,
  courses,
  students,
  enrollments,
  grades,
} from '../database/schema.js';
import { hashPassword } from '../utils/password.js';
import { computeGrade } from '@sms/shared';
import { logInfo } from '../config/logger.js';

const FIRST_NAMES = [
  'John', 'Jane', 'Alex', 'Emily', 'Michael', 'Sarah', 'David', 'Laura',
  'Chris', 'Anna', 'Daniel', 'Maria', 'James', 'Linda', 'Robert', 'Patricia',
  'Brian', 'Susan', 'Kevin', 'Karen', 'Mark', 'Nancy', 'Steven', 'Lisa',
];
const LAST_NAMES = [
  'Smith', 'Johnson', 'Williams', 'Brown', 'Jones', 'Garcia', 'Miller', 'Davis',
  'Rodriguez', 'Martinez', 'Hernandez', 'Lopez', 'Gonzalez', 'Wilson', 'Anderson',
  'Thomas', 'Taylor', 'Moore', 'Jackson', 'Martin', 'Lee', 'Perez', 'Thompson', 'White',
];

function pick<T>(arr: T[], i: number): T {
  return arr[i % arr.length];
}

async function ensureUser(email: string, password: string, role: 'ADMIN' | 'TEACHER' | 'STUDENT', firstName: string, lastName: string) {
  const [existing] = await db.select().from(users).where(eq(users.email, email)).limit(1);
  if (existing) return existing;
  const hash = await hashPassword(password);
  const [row] = await db
    .insert(users)
    .values({ email, password: hash, role, firstName, lastName })
    .returning();
  return row;
}

async function run() {
  logInfo('🌱 Seeding database...');

  // --- Departments ---
  const deptData = [
    { name: 'Computer Science', description: 'Computing, software, and AI' },
    { name: 'Mathematics', description: 'Pure and applied mathematics' },
    { name: 'Physics', description: 'Theoretical and experimental physics' },
    { name: 'Business Administration', description: 'Management, finance, marketing' },
  ];
  const deptRows: Array<{ id: number; name: string }> = [];
  for (const d of deptData) {
    const [existing] = await db.select().from(departments).where(eq(departments.name, d.name)).limit(1);
    if (existing) {
      deptRows.push(existing);
    } else {
      const [created] = await db.insert(departments).values(d).returning();
      deptRows.push(created);
    }
  }

  // --- Users (one per role for demo login) ---
  await ensureUser('admin@example.com', 'Admin@123', 'ADMIN', 'Alice', 'Admin');
  await ensureUser('teacher@example.com', 'Teacher@123', 'TEACHER', 'Tom', 'Teacher');
  await ensureUser('student@example.com', 'Student@123', 'STUDENT', 'Sam', 'Student');

  // --- Teachers ---
  const teacherRows: Array<{ id: number; departmentId: number }> = [];
  const teacherSeed = [
    { code: 'T-CS-001', first: 'Grace', last: 'Hopper', email: 'grace.hopper@school.edu', dept: 0 },
    { code: 'T-CS-002', first: 'Alan', last: 'Turing', email: 'alan.turing@school.edu', dept: 0 },
    { code: 'T-MA-001', first: 'Carl', last: 'Gauss', email: 'carl.gauss@school.edu', dept: 1 },
    { code: 'T-PH-001', first: 'Marie', last: 'Curie', email: 'marie.curie@school.edu', dept: 2 },
    { code: 'T-BU-001', first: 'Peter', last: 'Drucker', email: 'peter.drucker@school.edu', dept: 3 },
  ];
  for (const t of teacherSeed) {
    const [existing] = await db.select().from(teachers).where(eq(teachers.teacherCode, t.code)).limit(1);
    if (existing) {
      teacherRows.push(existing);
    } else {
      const [created] = await db
        .insert(teachers)
        .values({
          teacherCode: t.code,
          firstName: t.first,
          lastName: t.last,
          email: t.email,
          departmentId: deptRows[t.dept].id,
        })
        .returning();
      teacherRows.push(created);
    }
  }

  // --- Courses ---
  const courseRows: Array<{ id: number; credit: number; teacherId: number | null }> = [];
  const courseSeed = [
    { code: 'CS101', name: 'Intro to Programming', credit: 3, dept: 0, teacher: 0 },
    { code: 'CS201', name: 'Data Structures', credit: 4, dept: 0, teacher: 1 },
    { code: 'CS301', name: 'Algorithms', credit: 4, dept: 0, teacher: 0 },
    { code: 'MA101', name: 'Calculus I', credit: 4, dept: 1, teacher: 2 },
    { code: 'MA201', name: 'Linear Algebra', credit: 3, dept: 1, teacher: 2 },
    { code: 'PH101', name: 'General Physics', credit: 4, dept: 2, teacher: 3 },
    { code: 'BU101', name: 'Principles of Management', credit: 3, dept: 3, teacher: 4 },
    { code: 'BU201', name: 'Marketing Fundamentals', credit: 3, dept: 3, teacher: 4 },
  ];
  for (const c of courseSeed) {
    const [existing] = await db.select().from(courses).where(eq(courses.courseCode, c.code)).limit(1);
    if (existing) {
      courseRows.push(existing);
    } else {
      const [created] = await db
        .insert(courses)
        .values({
          courseCode: c.code,
          name: c.name,
          credit: c.credit,
          departmentId: deptRows[c.dept].id,
          teacherId: teacherRows[c.teacher].id,
        })
        .returning();
      courseRows.push(created);
    }
  }

  // --- Students (40) ---
  const studentRows: Array<{ id: number }> = [];
  const [existingStudents] = await db.select().from(students).limit(1);
  if (!existingStudents) {
    const toInsert: Array<typeof students.$inferInsert> = [];
    for (let i = 0; i < 40; i++) {
      const first = pick(FIRST_NAMES, i);
      const last = pick(LAST_NAMES, i + 3);
      const dept = deptRows[i % deptRows.length].id;
      const year = 2000 + (i % 6);
      const month = String(((i % 12) + 1)).padStart(2, '0');
      const day = String(((i % 27) + 1)).padStart(2, '0');
      toInsert.push({
        studentCode: `S-${String(2024000 + i + 1)}`,
        firstName: first,
        lastName: last,
        gender: i % 3 === 0 ? 'MALE' : i % 3 === 1 ? 'FEMALE' : 'OTHER',
        dateOfBirth: `${year - 18}-${month}-${day}`,
        email: `${first.toLowerCase()}.${last.toLowerCase()}${i}@student.edu`,
        phone: `+1555${String(1000000 + i).slice(-7)}`,
        status: i % 11 === 0 ? 'INACTIVE' : 'ACTIVE',
        departmentId: dept,
      });
    }
    const inserted = await db.insert(students).values(toInsert).returning({ id: students.id });
    studentRows.push(...inserted);
  } else {
    const all = await db.select().from(students);
    studentRows.push(...all);
  }

  // --- Enrollments + Grades ---
  const [existingEnrollments] = await db.select().from(enrollments).limit(1);
  if (!existingEnrollments) {
    const semester = 'FALL';
    const schoolYear = '2024-2025';
    const gradeRows: Array<typeof grades.$inferInsert> = [];

    for (const s of studentRows) {
      // Each student enrolls in 2-4 random courses.
      const count = 2 + (s.id % 3);
      const chosen = courseRows.filter((_, idx) => idx % count !== 0 || count === 1).slice(0, count);
      for (const c of chosen) {
        const [enrollment] = await db
          .insert(enrollments)
          .values({
            studentId: s.id,
            courseId: c.id,
            semester,
            schoolYear,
            status: 'ENROLLED',
          })
          .returning();

        // 70% have grades entered.
        if ((s.id + c.id) % 10 < 7) {
          const midterm = 40 + ((s.id + c.id) % 60);
          const final = 40 + ((s.id * 3 + c.id) % 60);
          const assignment = 40 + ((s.id + c.id * 2) % 60);
          const computed = computeGrade({ midterm, final, assignment });
          gradeRows.push({
            enrollmentId: enrollment.id,
            midterm,
            final,
            assignment,
            average: computed.average,
            letterGrade: computed.letter,
          });
        }
      }
    }

    if (gradeRows.length > 0) {
      await db.insert(grades).values(gradeRows);
    }
  }

  logInfo('✅ Seed complete!');
  logInfo('   Admin login:    admin@example.com / Admin@123');
  logInfo('   Teacher login:  teacher@example.com / Teacher@123');
  logInfo('   Student login:  student@example.com / Student@123');
  process.exit(0);
}

run().catch((err) => {
  // eslint-disable-next-line no-console
  console.error('❌ Seed failed:', err);
  process.exit(1);
});
