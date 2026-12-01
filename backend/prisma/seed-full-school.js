import "dotenv/config";
import bcrypt from "bcrypt";
import prisma from "../src/config/prisma.js";

// ═══════════════════════════════════════════════════════════════════════════
// FULL SCHOOL DATA SEED SCRIPT
// 1200 Students, 40 Teachers, 1 Principal, 3 Accountants, 5 Management Staff
// ═══════════════════════════════════════════════════════════════════════════

// Helper: Generate realistic Indian names
const firstNames = {
  male: ["Aarav", "Vivaan", "Aditya", "Vihaan", "Arjun", "Sai", "Arnav", "Ayaan", "Krishna", "Ishaan", "Shaurya", "Atharv", "Advait", "Aarush", "Dhruv", "Reyansh", "Kabir", "Shivansh", "Ritvik", "Tanish", "Yash", "Ved", "Aryan", "Rudra", "Kian", "Pranav", "Darsh", "Aaradhya", "Veer", "Om"],
  female: ["Aaradhya", "Ananya", "Diya", "Pari", "Saanvi", "Sara", "Avni", "Aadhya", "Myra", "Aanya", "Kyra", "Navya", "Kiara", "Zara", "Shanaya", "Riya", "Siya", "Prisha", "Aditi", "Anvi", "Kashvi", "Ira", "Anika", "Nayra", "Vanya", "Ishika", "Mira", "Aarohi", "Tara", "Nisha"]
};

const lastNames = ["Sharma", "Verma", "Gupta", "Singh", "Kumar", "Patel", "Shah", "Reddy", "Nair", "Rao", "Iyer", "Joshi", "Mehta", "Desai", "Pillai", "Kulkarni", "Agarwal", "Pandey", "Mishra", "Jain", "Chopra", "Malhotra", "Kapoor", "Khanna", "Bhatia", "Bhatt", "Saxena", "Trivedi", "Dubey", "Tiwari"];

const getRandomItem = (arr) => arr[Math.floor(Math.random() * arr.length)];
const getRandomNumber = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;
const getRandomGender = () => Math.random() > 0.5 ? 'male' : 'female';

function generateName(gender = null) {
  if (!gender) gender = getRandomGender();
  const firstName = getRandomItem(firstNames[gender]);
  const lastName = getRandomItem(lastNames);
  return { firstName, lastName, gender };
}

function generateEmail(firstName, lastName, role, index) {
  const cleanFirst = firstName.toLowerCase().replace(/[^a-z]/g, '');
  const cleanLast = lastName.toLowerCase().replace(/[^a-z]/g, '');
  return `${cleanFirst}.${cleanLast}.${role.toLowerCase()}${index}@greenwood.edu`;
}

function generateUsername(firstName, lastName, role, index) {
  const cleanFirst = firstName.toLowerCase().replace(/[^a-z]/g, '');
  const cleanLast = lastName.toLowerCase().replace(/[^a-z]/g, '');
  const timestamp = Date.now().toString().slice(-4);
  return `${cleanFirst}${cleanLast[0]}${role}${index}${timestamp}`;
}

function generatePhone() {
  return `9${getRandomNumber(100000000, 999999999)}`;
}

function generateAddress() {
  const streets = ["MG Road", "Brigade Road", "Residency Road", "Cunningham Road", "Richmond Road"];
  const areas = ["Indiranagar", "Koramangala", "Whitefield", "Jayanagar", "HSR Layout"];
  return `${getRandomNumber(1, 999)} ${getRandomItem(streets)}, ${getRandomItem(areas)}, Bangalore - ${getRandomNumber(560001, 560099)}`;
}

function generateDateOfBirth(minAge, maxAge) {
  const today = new Date();
  const year = today.getFullYear() - getRandomNumber(minAge, maxAge);
  const month = getRandomNumber(0, 11);
  const day = getRandomNumber(1, 28);
  return new Date(year, month, day);
}

// Department and subject mapping
const departments = {
  "Mathematics": ["Algebra", "Geometry", "Calculus", "Statistics", "Applied Mathematics"],
  "Science": ["Physics", "Chemistry", "Biology", "Environmental Science"],
  "English": ["Literature", "Grammar", "Creative Writing", "Public Speaking"],
  "Social Studies": ["History", "Geography", "Civics", "Economics"],
  "Languages": ["Hindi", "Sanskrit", "Kannada", "French"],
  "Arts": ["Drawing", "Music", "Dance", "Craft"],
  "Physical Education": ["Sports", "Yoga", "Athletics"],
  "Computer Science": ["Programming", "Web Design", "AI Basics"]
};

const grades = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "10", "11", "12"];
const sections = ["A", "B", "C", "D"];

async function main() {
  // Environment guard
  const ALLOWED_ENVIRONMENTS = ["development", "test"];
  const currentEnv = process.env.NODE_ENV;

  if (!currentEnv || !ALLOWED_ENVIRONMENTS.includes(currentEnv)) {
    console.error("❌ SECURITY ERROR: Seed script blocked.");
    console.error(`   Current NODE_ENV: ${currentEnv || "(not set)"}`);
    console.error(`   This script only runs in development/test environments.`);
    process.exit(1);
  }

  console.log("🏫 Starting Full School Data Seed...");
  console.log("=" .repeat(60));

  const password = await bcrypt.hash("ChangeMe123!", 10);

  // ═══════════════════════════════════════════════════════════════════════
  // 1. CREATE SCHOOL
  // ═══════════════════════════════════════════════════════════════════════
  console.log("\n📚 Creating School...");
  const school = await prisma.school.upsert({
    where: { code: "GIS-2026" },
    update: { name: "Greenwood International School" },
    create: {
      code: "GIS-2026",
      name: "Greenwood International School",
      address: "123 Education Lane, Bangalore, Karnataka - 560001"
    },
  });
  console.log(`✓ School created: ${school.name} (${school.code})`);

  // ═══════════════════════════════════════════════════════════════════════
  // 2. CREATE PRINCIPAL (1)
  // ═══════════════════════════════════════════════════════════════════════
  console.log("\n👔 Creating Principal...");
  const principalName = generateName('male');
  const principalUser = await prisma.user.create({
    data: {
      email: "principal@greenwood.edu",
      username: "principal",
      password,
      role: "PRINCIPAL",
      firstName: principalName.firstName,
      lastName: principalName.lastName,
      schoolId: school.id,
    },
  });
  console.log(`✓ Principal: ${principalUser.firstName} ${principalUser.lastName}`);

  // ═══════════════════════════════════════════════════════════════════════
  // 3. CREATE ACCOUNTANTS (3)
  // ═══════════════════════════════════════════════════════════════════════
  console.log("\n💰 Creating Accountants...");
  const accountants = [];
  for (let i = 1; i <= 3; i++) {
    const name = generateName();
    const user = await prisma.user.create({
      data: {
        email: generateEmail(name.firstName, name.lastName, "accountant", i),
        username: generateUsername(name.firstName, name.lastName, "acc", i),
        password,
        role: "ACCOUNTANT",
        firstName: name.firstName,
        lastName: name.lastName,
        schoolId: school.id,
      },
    });

    const accountant = await prisma.accountant.create({
      data: {
        userId: user.id,
        employeeId: `ACC-${String(i).padStart(3, '0')}`,
        phoneNumber: generatePhone(),
        address: generateAddress(),
        permissions: {
          feeCollection: i <= 2,
          concessions: i === 1,
          expenses: true,
          payroll: i === 1,
          reports: true,
          approvals: i === 1
        },
        approvalLimit: i === 1 ? 100000 : (i === 2 ? 50000 : 25000),
        isActive: true,
      },
    });

    accountants.push({ user, accountant });
    console.log(`✓ Accountant ${i}: ${user.firstName} ${user.lastName} (${accountant.employeeId})`);
  }

  // ═══════════════════════════════════════════════════════════════════════
  // 4. CREATE MANAGEMENT STAFF (5)
  // ═══════════════════════════════════════════════════════════════════════
  console.log("\n🏢 Creating Management Staff...");
  const managementStaff = [];
  const managementRoles = ["Vice Principal", "Academic Coordinator", "Student Welfare Officer", "Exam Controller", "Library In-charge"];
  
  for (let i = 1; i <= 5; i++) {
    const name = generateName();
    const user = await prisma.user.create({
      data: {
        email: generateEmail(name.firstName, name.lastName, "mgmt", i),
        username: generateUsername(name.firstName, name.lastName, "mgmt", i),
        password,
        role: "MANAGEMENT",
        firstName: name.firstName,
        lastName: name.lastName,
        schoolId: school.id,
      },
    });

    managementStaff.push(user);
    console.log(`✓ Management ${i}: ${user.firstName} ${user.lastName} - ${managementRoles[i-1]}`);
  }

  // ═══════════════════════════════════════════════════════════════════════
  // 5. CREATE TEACHERS (40)
  // ═══════════════════════════════════════════════════════════════════════
  console.log("\n👨‍🏫 Creating 40 Teachers...");
  const teachers = [];
  const teacherSubjects = [];
  let teacherCount = 0;

  for (const [department, subjects] of Object.entries(departments)) {
    const teachersInDept = department === "Mathematics" || department === "Science" || department === "English" 
      ? 6 : (department === "Social Studies" ? 5 : (department === "Languages" ? 4 : 3));

    for (let i = 0; i < Math.min(teachersInDept, 40 - teacherCount); i++) {
      teacherCount++;
      const name = generateName();
      const user = await prisma.user.create({
        data: {
          email: generateEmail(name.firstName, name.lastName, "teacher", teacherCount),
          username: generateUsername(name.firstName, name.lastName, "tch", teacherCount),
          password,
          role: "TEACHER",
          firstName: name.firstName,
          lastName: name.lastName,
          schoolId: school.id,
        },
      });

      const teacher = await prisma.teacher.create({
        data: {
          userId: user.id,
          employeeId: `TCH-${String(teacherCount).padStart(3, '0')}`,
          department,
          designation: i === 0 ? `Head of ${department}` : `${department} Teacher`,
          phoneNumber: generatePhone(),
          address: generateAddress(),
        },
      });

      // Create subjects for this teacher
      const subjectsToCreate = subjects.slice(0, getRandomNumber(1, 2));
      for (const subjectName of subjectsToCreate) {
        const subjectCode = `${department.substring(0, 3).toUpperCase()}-${subjectName.substring(0, 3).toUpperCase()}-${teacherCount}`;
        const subject = await prisma.subject.create({
          data: {
            name: subjectName,
            code: subjectCode,
            description: `${subjectName} - ${department}`,
            teacherId: teacher.id,
            credits: getRandomNumber(2, 4),
          },
        });
        teacherSubjects.push({ subject, teacher, user });
      }

      teachers.push({ user, teacher });
      
      if (teacherCount % 10 === 0) {
        console.log(`✓ Created ${teacherCount} teachers...`);
      }
    }

    if (teacherCount >= 40) break;
  }
  console.log(`✓ Total Teachers Created: ${teacherCount}`);
  console.log(`✓ Total Subjects Created: ${teacherSubjects.length}`);

  // ═══════════════════════════════════════════════════════════════════════
  // 6. CREATE CLASSES (Grade-Section-Subject combinations)
  // ═══════════════════════════════════════════════════════════════════════
  console.log("\n📖 Creating Classes...");
  const classes = [];
  let classCount = 0;

  for (const grade of grades) {
    for (const section of sections) {
      // Each grade-section needs classes for different subjects
      const relevantSubjects = teacherSubjects.filter(ts => {
        // Lower grades (1-5) don't have advanced subjects
        if (parseInt(grade) <= 5) {
          return !["Calculus", "Applied Mathematics", "AI Basics"].includes(ts.subject.name);
        }
        return true;
      });

      const subjectsForThisClass = relevantSubjects.slice(0, getRandomNumber(6, 8));

      for (const { subject, teacher } of subjectsForThisClass) {
        const classRecord = await prisma.class.create({
          data: {
            name: `Grade ${grade}${section} - ${subject.name}`,
            grade,
            section,
            subjectId: subject.id,
            teacherId: teacher.id,
            academicYear: "2026-2027",
          },
        });
        classes.push(classRecord);
        classCount++;
      }
    }
  }
  console.log(`✓ Classes Created: ${classCount}`);

  // ═══════════════════════════════════════════════════════════════════════
  // 7. CREATE STUDENTS (1200) WITH PARENTS - OPTIMIZED FOR NEON DB
  // ═══════════════════════════════════════════════════════════════════════
  console.log("\n👨‍🎓 Creating 1200 Students (optimized batches of 10)...");
  const students = [];
  const parents = [];
  let studentCount = 0;

  // Calculate students per grade (1200 / 12 grades = 100 per grade)
  const studentsPerGrade = 100;
  const studentsPerSection = 25; // 100 students / 4 sections = 25 per section
  const BATCH_SIZE = 10; // Smaller batches to avoid connection timeout

  for (const grade of grades) {
    console.log(`  Processing Grade ${grade}...`);
    for (const section of sections) {
      // Process students in mini-batches
      for (let batchStart = 0; batchStart < studentsPerSection; batchStart += BATCH_SIZE) {
        const batchEnd = Math.min(batchStart + BATCH_SIZE, studentsPerSection);
        
        for (let i = batchStart + 1; i <= batchEnd; i++) {
          studentCount++;
          const name = generateName();
          const rollNum = `${grade}${section}${String(i).padStart(2, '0')}`;
          const parentName = generateName();

          // Create student user
          const studentUser = await prisma.user.create({
            data: {
              email: generateEmail(name.firstName, name.lastName, "student", studentCount),
              username: generateUsername(name.firstName, name.lastName, "stu", studentCount),
              password,
              role: "STUDENT",
              firstName: name.firstName,
              lastName: name.lastName,
              schoolId: school.id,
            },
          });

          // Create parent user
          const parentUser = await prisma.user.create({
            data: {
              email: generateEmail(parentName.firstName, parentName.lastName, "parent", studentCount),
              username: generateUsername(parentName.firstName, parentName.lastName, "par", studentCount),
              password,
              role: "PARENT",
              firstName: parentName.firstName,
              lastName: parentName.lastName,
              schoolId: school.id,
            },
          });

          // Create student record
          const student = await prisma.student.create({
            data: {
              userId: studentUser.id,
              rollNumber: rollNum,
              grade,
              section,
              admissionNumber: `ADM-2026-${String(studentCount).padStart(4, '0')}`,
              dateOfBirth: generateDateOfBirth(5 + parseInt(grade), 7 + parseInt(grade)),
              address: generateAddress(),
              phoneNumber: generatePhone(),
              parentName: `${parentName.firstName} ${parentName.lastName}`,
              parentEmail: parentUser.email,
              parentPhone: generatePhone(),
              bloodGroup: getRandomItem(["A+", "A-", "B+", "B-", "O+", "O-", "AB+", "AB-"]),
            },
          });

          // Link parent to student
          await prisma.parentStudent.create({
            data: {
              parentUserId: parentUser.id,
              studentId: student.id,
            },
          });

          students.push({ user: studentUser, student });
          parents.push(parentUser);
        }

        if (studentCount % 50 === 0) {
          console.log(`    Progress: ${studentCount} students created...`);
        }
      }
    }

    console.log(`  ✓ Grade ${grade} completed (${studentCount} total students)`);
  }
  
  console.log(`✓ Total Students Created: ${studentCount}`);
  console.log(`✓ Total Parents Created: ${parents.length}`);

  // ═══════════════════════════════════════════════════════════════════════
  // 8. CREATE ATTENDANCE RECORDS (Sample for last 10 days)
  // ═══════════════════════════════════════════════════════════════════════
  console.log("\n📅 Creating Sample Attendance Records...");
  let attendanceCount = 0;
  const today = new Date();
  
  // Sample attendance for 100 students across 5 classes for last 10 days
  const sampleStudents = students.slice(0, 100);
  const sampleClasses = classes.slice(0, 5);
  const statuses = ["PRESENT", "PRESENT", "PRESENT", "PRESENT", "ABSENT", "LATE"];

  for (let day = 0; day < 10; day++) {
    const date = new Date(today);
    date.setDate(date.getDate() - day);

    for (const { student } of sampleStudents.slice(0, 20)) {
      for (const classRecord of sampleClasses.slice(0, 2)) {
        try {
          await prisma.attendance.create({
            data: {
              studentId: student.id,
              classId: classRecord.id,
              date,
              status: getRandomItem(statuses),
              remarks: Math.random() > 0.8 ? "Sample attendance" : null,
            },
          });
          attendanceCount++;
        } catch (e) {
          // Skip duplicates
        }
      }
    }
  }
  console.log(`✓ Attendance Records Created: ${attendanceCount}`);

  // ═══════════════════════════════════════════════════════════════════════
  // 9. CREATE FEE PAYMENTS (All students - mix of paid and pending)
  // ═══════════════════════════════════════════════════════════════════════
  console.log("\n💳 Creating Fee Payment Records...");
  let feeCount = 0;
  const terms = ["TERM 1", "TERM 2", "TERM 3"];
  const feeAmounts = {
    "1": 25000, "2": 25000, "3": 28000, "4": 28000,
    "5": 30000, "6": 30000, "7": 35000, "8": 35000,
    "9": 40000, "10": 40000, "11": 45000, "12": 45000
  };

  for (const { student } of students.slice(0, 300)) { // Create fees for first 300 students as sample
    const amount = feeAmounts[student.grade];
    const status = Math.random() > 0.2 ? "PAID" : (Math.random() > 0.5 ? "PENDING" : "OVERDUE");
    
    const fee = await prisma.feePayment.create({
      data: {
        studentId: student.id,
        amount: amount.toString(),
        term: "TERM 1",
        academicYear: "2026-2027",
        status,
        paymentMethod: status === "PAID" ? getRandomItem(["CASH", "ONLINE", "CHEQUE", "UPI"]) : null,
        transactionId: status === "PAID" ? `TXN-${Date.now()}-${feeCount}` : null,
        receiptNumber: status === "PAID" ? `RCP-2026-${String(feeCount).padStart(4, '0')}` : null,
        paymentDate: status === "PAID" ? new Date(2026, 9, getRandomNumber(1, 15)) : null,
        dueDate: new Date(2026, 9, 15),
      },
    });
    feeCount++;
  }
  console.log(`✓ Fee Payment Records Created: ${feeCount}`);

  // ═══════════════════════════════════════════════════════════════════════
  // 10. CREATE NOTICES (10 Sample Notices)
  // ═══════════════════════════════════════════════════════════════════════
  console.log("\n📢 Creating Sample Notices...");
  const notices = [
    { title: "School Reopening Notification", content: "School will reopen on January 2nd, 2027 after winter break.", category: "GENERAL", priority: "HIGH" },
    { title: "Parent-Teacher Meeting", content: "PTM scheduled for December 15th, 2026. All parents requested to attend.", category: "EVENTS", priority: "NORMAL" },
    { title: "Annual Sports Day", content: "Annual Sports Day will be held on February 10th, 2027.", category: "EVENTS", priority: "NORMAL" },
    { title: "Fee Payment Reminder", content: "Term 2 fees due by January 31st, 2027.", category: "FEES", priority: "HIGH" },
    { title: "School Uniform Update", content: "New uniform policy will be effective from next academic year.", category: "GENERAL", priority: "NORMAL" },
    { title: "Library Book Return", content: "All borrowed books must be returned by December 20th, 2026.", category: "LIBRARY", priority: "NORMAL" },
    { title: "Science Exhibition", content: "Inter-school Science Exhibition on March 5th, 2027.", category: "EVENTS", priority: "NORMAL" },
    { title: "Winter Vacation", content: "School will be closed from December 24th to January 1st.", category: "HOLIDAY", priority: "HIGH" },
    { title: "Exam Schedule Released", content: "Final examination schedule for 2026-27 has been published.", category: "EXAMS", priority: "HIGH" },
    { title: "Transport Route Changes", content: "Bus route timings updated. Check with transport office.", category: "TRANSPORT", priority: "NORMAL" },
  ];

  for (const notice of notices) {
    await prisma.notice.create({
      data: {
        ...notice,
        schoolId: school.id,
        publishDate: new Date(2026, 10, getRandomNumber(1, 30)),
        expiryDate: new Date(2027, 2, 31),
        isActive: true,
      },
    });
  }
  console.log(`✓ Notices Created: ${notices.length}`);

  // ═══════════════════════════════════════════════════════════════════════
  // SUMMARY
  // ═══════════════════════════════════════════════════════════════════════
  console.log("\n" + "=".repeat(60));
  console.log("✅ FULL SCHOOL DATA SEED COMPLETED!");
  console.log("=".repeat(60));
  console.log("\n📊 SUMMARY:");
  console.log(`   🏫 School: ${school.name}`);
  console.log(`   👔 Principal: 1`);
  console.log(`   💰 Accountants: 3`);
  console.log(`   🏢 Management Staff: 5`);
  console.log(`   👨‍🏫 Teachers: ${teachers.length}`);
  console.log(`   📚 Subjects: ${teacherSubjects.length}`);
  console.log(`   📖 Classes: ${classes.length}`);
  console.log(`   👨‍🎓 Students: ${students.length}`);
  console.log(`   👨‍👩‍👧 Parents: ${parents.length}`);
  console.log(`   📅 Attendance Records: ${attendanceCount}`);
  console.log(`   💳 Fee Records: ${feeCount}`);
  console.log(`   📢 Notices: ${notices.length}`);
  
  console.log("\n🔑 LOGIN CREDENTIALS (All passwords: ChangeMe123!):");
  console.log("=" .repeat(60));
  console.log("   👔 Principal: principal@greenwood.edu / principal");
  console.log("   💰 Accountant 1: (check database for email)");
  console.log("   👨‍🏫 Teacher Example: (check database for emails)");
  console.log("   👨‍🎓 Student Example: (check database for emails)");
  console.log("   👨‍👩‍👧 Parent Example: (check database for emails)");
  console.log("\n💡 TIP: Run 'npm run db:studio' to browse all users in Prisma Studio");
  console.log("=".repeat(60));
}

main()
  .catch((error) => {
    console.error("\n❌ Database seed failed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
