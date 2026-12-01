import "dotenv/config";
import bcrypt from "bcrypt";
import prisma from "../src/config/prisma.js";

// ═══════════════════════════════════════════════════════════════════════════
// PRACTICAL FULL SCHOOL DATA SEED SCRIPT
// 300 Students (realistic for free tier DB), 40 Teachers, 1 Principal, 3 Accountants, 5 Management Staff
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
  "Mathematics": ["Algebra", "Geometry", "Calculus", "Statistics"],
  "Science": ["Physics", "Chemistry", "Biology", "Environmental Science"],
  "English": ["Literature", "Grammar", "Creative Writing"],
  "Social Studies": ["History", "Geography", "Civics", "Economics"],
  "Languages": ["Hindi", "Sanskrit", "Kannada"],
  "Arts": ["Drawing", "Music"],
  "Physical Education": ["Sports", "Yoga"],
  "Computer Science": ["Programming", "Web Design"]
};

const grades = ["6", "7", "8", "9", "10"]; // Focus on middle and high school
const sections = ["A", "B"];

async function main() {
  // Environment guard
  const ALLOWED_ENVIRONMENTS = ["development", "test"];
  const currentEnv = process.env.NODE_ENV;

  if (!currentEnv || !ALLOWED_ENVIRONMENTS.includes(currentEnv)) {
    console.error("❌ SECURITY ERROR: Seed script blocked.");
    console.error(`   Current NODE_ENV: ${currentEnv || "(not set)"}`);
    process.exit(1);
  }

  console.log("🏫 Starting Practical School Data Seed...");
  console.log("=" .repeat(60));

  const password = await bcrypt.hash("ChangeMe123!", 10);

  // 1. CREATE SCHOOL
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
  console.log(`✓ School: ${school.name}`);

  // 2. CREATE PRINCIPAL
  console.log("\n👔 Creating Principal...");
  const principalUser = await prisma.user.create({
    data: {
      email: "principal@greenwood.edu",
      username: "principal",
      password,
      role: "PRINCIPAL",
      firstName: "Dr. Rajesh",
      lastName: "Kumar",
      schoolId: school.id,
    },
  });
  console.log(`✓ Principal: ${principalUser.firstName} ${principalUser.lastName}`);

  // 3. CREATE ACCOUNTANTS (3)
  console.log("\n💰 Creating Accountants...");
  for (let i = 1; i <= 3; i++) {
    const name = generateName();
    const user = await prisma.user.create({
      data: {
        email: generateEmail(name.firstName, name.lastName, "accountant", i),
        username: `accountant${i}`,
        password,
        role: "ACCOUNTANT",
        firstName: name.firstName,
        lastName: name.lastName,
        schoolId: school.id,
      },
    });

    await prisma.accountant.create({
      data: {
        userId: user.id,
        employeeId: `ACC-${String(i).padStart(3, '0')}`,
        phoneNumber: generatePhone(),
        address: generateAddress(),
        isActive: true,
      },
    });
    console.log(`✓ Accountant ${i}: ${user.firstName} ${user.lastName}`);
  }

  // 4. CREATE MANAGEMENT STAFF (5)
  console.log("\n🏢 Creating Management Staff...");
  const managementRoles = ["Vice Principal", "Academic Coordinator", "Student Welfare", "Exam Controller", "Library Head"];
  for (let i = 1; i <= 5; i++) {
    const name = generateName();
    await prisma.user.create({
      data: {
        email: generateEmail(name.firstName, name.lastName, "mgmt", i),
        username: `management${i}`,
        password,
        role: "MANAGEMENT",
        firstName: name.firstName,
        lastName: name.lastName,
        schoolId: school.id,
      },
    });
    console.log(`✓ ${managementRoles[i-1]}: ${name.firstName} ${name.lastName}`);
  }

  // 5. CREATE TEACHERS (40)
  console.log("\n👨‍🏫 Creating Teachers...");
  const teachers = [];
  let teacherCount = 0;

  for (const [department, subjects] of Object.entries(departments)) {
    const teachersInDept = department === "Mathematics" || department === "Science" || department === "English" ? 6 : 4;

    for (let i = 0; i < Math.min(teachersInDept, 40 - teacherCount); i++) {
      teacherCount++;
      const name = generateName();
      const user = await prisma.user.create({
        data: {
          email: generateEmail(name.firstName, name.lastName, "teacher", teacherCount),
          username: `teacher${teacherCount}`,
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

      // Create subjects
      for (const subjectName of subjects) {
        await prisma.subject.create({
          data: {
            name: subjectName,
            code: `${department.substring(0, 3).toUpperCase()}-${subjectName.substring(0, 3).toUpperCase()}-${teacherCount}`,
            teacherId: teacher.id,
            credits: getRandomNumber(2, 4),
          },
        });
      }

      teachers.push({ user, teacher });
      
      if (teacherCount % 10 === 0) {
        console.log(`  Progress: ${teacherCount} teachers...`);
      }
    }
    if (teacherCount >= 40) break;
  }
  console.log(`✓ Total: ${teacherCount} teachers`);

  // 6. CREATE STUDENTS (300) - 30 per grade, 15 per section
  console.log("\n👨‍🎓 Creating 300 Students...");
  let studentCount = 0;
  const studentsPerSection = 30; // 5 grades × 2 sections × 30 = 300 students

  for (const grade of grades) {
    for (const section of sections) {
      for (let i = 1; i <= studentsPerSection; i++) {
        studentCount++;
        const name = generateName();
        const parentName = generateName();

        // Create student user
        const studentUser = await prisma.user.create({
          data: {
            email: generateEmail(name.firstName, name.lastName, "student", studentCount),
            username: `student${studentCount}`,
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
            username: `parent${studentCount}`,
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
            rollNumber: `${grade}${section}${String(i).padStart(2, '0')}`,
            grade,
            section,
            admissionNumber: `ADM-2026-${String(studentCount).padStart(4, '0')}`,
            dateOfBirth: generateDateOfBirth(10 + parseInt(grade), 12 + parseInt(grade)),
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

        if (studentCount % 50 === 0) {
          console.log(`  Progress: ${studentCount} students...`);
        }
      }
    }
    console.log(`  ✓ Grade ${grade} completed`);
  }
  console.log(`✓ Total: ${studentCount} students + ${studentCount} parents`);

  // 7. CREATE SAMPLE NOTICES
  console.log("\n📢 Creating Notices...");
  await prisma.notice.createMany({
    data: [
      { title: "School Reopening", content: "School reopens January 2nd, 2027", category: "GENERAL", priority: "HIGH", schoolId: school.id },
      { title: "Parent-Teacher Meeting", content: "PTM on December 15th, 2026", category: "EVENTS", priority: "NORMAL", schoolId: school.id },
      { title: "Annual Sports Day", content: "Sports Day on February 10th, 2027", category: "EVENTS", priority: "NORMAL", schoolId: school.id },
      { title: "Fee Payment Reminder", content: "Term 2 fees due by January 31st", category: "FEES", priority: "HIGH", schoolId: school.id },
      { title: "Winter Vacation", content: "School closed Dec 24 - Jan 1", category: "HOLIDAY", priority: "HIGH", schoolId: school.id },
    ],
  });
  console.log("✓ Created 5 notices");

  // SUMMARY
  console.log("\n" + "=".repeat(60));
  console.log("✅ SCHOOL DATA SEED COMPLETED!");
  console.log("=".repeat(60));
  console.log("\n📊 SUMMARY:");
  console.log(`   🏫 School: Greenwood International School`);
  console.log(`   👔 Principal: 1`);
  console.log(`   💰 Accountants: 3`);
  console.log(`   🏢 Management: 5`);
  console.log(`   👨‍🏫 Teachers: ${teacherCount}`);
  console.log(`   👨‍🎓 Students: ${studentCount}`);
  console.log(`   👨‍👩‍👧 Parents: ${studentCount}`);
  console.log(`   📢 Notices: 5`);
  
  console.log("\n🔑 LOGIN CREDENTIALS (Password: ChangeMe123!):");
  console.log("=".repeat(60));
  console.log("   👔 Principal:     principal@greenwood.edu / principal");
  console.log("   💰 Accountant 1:  accountant1 (check email in Prisma Studio)");
  console.log("   👨‍🏫 Teacher 1:     teacher1 (check email in Prisma Studio)");
  console.log("   👨‍🎓 Student 1:     student1 (check email in Prisma Studio)");
  console.log("   👨‍👩‍👧 Parent 1:      parent1 (check email in Prisma Studio)");
  console.log("\n💡 Run 'npm run db:studio' to browse all users!");
  console.log("=".repeat(60));
}

main()
  .catch((error) => {
    console.error("\n❌ Seed failed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
