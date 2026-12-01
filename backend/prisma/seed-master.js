import "dotenv/config";
import bcrypt from "bcrypt";
import { PrismaClient } from "@prisma/client";

// ═══════════════════════════════════════════════════════════════════════════
// MASTER SEED SCRIPT - Sequential Grade-by-Grade Seeding
// Creates 1200 students (100 per grade) by running grade seeds one at a time
// ═══════════════════════════════════════════════════════════════════════════

const prisma = new PrismaClient();

// Helper functions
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
  return { firstName, lastName };
}

function generateEmail(firstName, lastName, role, index) {
  return `${firstName.toLowerCase()}.${lastName.toLowerCase()}.${role}${index}@greenwood.edu`;
}

function generatePhone() {
  return `9${getRandomNumber(100000000, 999999999)}`;
}

function generateAddress() {
  const streets = ["MG Road", "Brigade Road", "Residency Road"];
  const areas = ["Indiranagar", "Koramangala", "Whitefield"];
  return `${getRandomNumber(1, 999)} ${getRandomItem(streets)}, ${getRandomItem(areas)}, Bangalore`;
}

function generateDateOfBirth(minAge, maxAge) {
  const today = new Date();
  const year = today.getFullYear() - getRandomNumber(minAge, maxAge);
  const month = getRandomNumber(0, 11);
  const day = getRandomNumber(1, 28);
  return new Date(year, month, day);
}

// Seed a single grade with 100 students (25 per section)
async function seedGrade(school, grade, startIndex, password) {
  console.log(`\n📚 Seeding Grade ${grade}...`);
  const sections = ["A", "B", "C", "D"];
  const studentsPerSection = 25;
  let count = startIndex;

  for (const section of sections) {
    for (let i = 1; i <= studentsPerSection; i++) {
      count++;
      const studentName = generateName();
      const parentName = generateName();
      const rollNum = `${grade}${section}${String(i).padStart(2, '0')}`;

      // Create student user
      const studentUser = await prisma.user.create({
        data: {
          email: generateEmail(studentName.firstName, studentName.lastName, "stu", count),
          username: `student${count}`,
          password,
          role: "STUDENT",
          firstName: studentName.firstName,
          lastName: studentName.lastName,
          schoolId: school.id,
        },
      });

      // Create parent user
      const parentUser = await prisma.user.create({
        data: {
          email: generateEmail(parentName.firstName, parentName.lastName, "par", count),
          username: `parent${count}`,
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
          admissionNumber: `ADM-2026-${String(count).padStart(4, '0')}`,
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
    }
    console.log(`  ✓ Section ${section} complete (${count - startIndex} students)`);
  }

  return count;
}

async function main() {
  const ALLOWED_ENVIRONMENTS = ["development", "test"];
  const currentEnv = process.env.NODE_ENV;

  if (!currentEnv || !ALLOWED_ENVIRONMENTS.includes(currentEnv)) {
    console.error("❌ SECURITY ERROR: Seed script blocked.");
    process.exit(1);
  }

  console.log("🏫 MASTER SEED SCRIPT - Creating Full School");
  console.log("=".repeat(60));

  const password = await bcrypt.hash("ChangeMe123!", 10);

  // 1. Get or create school
  console.log("\n📚 Setting up school...");
  let school = await prisma.school.findUnique({ where: { code: "GIS-2026" } });
  
  if (!school) {
    school = await prisma.school.create({
      data: {
        code: "GIS-2026",
        name: "Greenwood International School",
        address: "123 Education Lane, Bangalore, Karnataka - 560001"
      },
    });
    console.log(`✓ School created: ${school.name}`);
  } else {
    console.log(`✓ Using existing school: ${school.name}`);
  }

  // 2. Check if staff already exists
  const existingPrincipal = await prisma.user.findFirst({
    where: { schoolId: school.id, role: "PRINCIPAL" }
  });

  if (!existingPrincipal) {
    console.log("\n👔 Creating Principal and Staff...");
    
    // Create Principal
    await prisma.user.create({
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
    console.log("✓ Principal created");

    // Create Accountants
    for (let i = 1; i <= 3; i++) {
      const name = generateName();
      const user = await prisma.user.create({
        data: {
          email: `accountant${i}@greenwood.edu`,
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
        },
      });
    }
    console.log("✓ 3 Accountants created");

    // Create Management Staff
    for (let i = 1; i <= 5; i++) {
      const name = generateName();
      await prisma.user.create({
        data: {
          email: `management${i}@greenwood.edu`,
          username: `management${i}`,
          password,
          role: "MANAGEMENT",
          firstName: name.firstName,
          lastName: name.lastName,
          schoolId: school.id,
        },
      });
    }
    console.log("✓ 5 Management staff created");

    // Create Teachers (simplified - 40 teachers)
    for (let i = 1; i <= 40; i++) {
      const name = generateName();
      const user = await prisma.user.create({
        data: {
          email: `teacher${i}@greenwood.edu`,
          username: `teacher${i}`,
          password,
          role: "TEACHER",
          firstName: name.firstName,
          lastName: name.lastName,
          schoolId: school.id,
        },
      });
      await prisma.teacher.create({
        data: {
          userId: user.id,
          employeeId: `TCH-${String(i).padStart(3, '0')}`,
          department: "General",
          designation: "Teacher",
          phoneNumber: generatePhone(),
          address: generateAddress(),
        },
      });
    }
    console.log("✓ 40 Teachers created");
  } else {
    console.log("\n✓ Staff already exists, skipping...");
  }

  // 3. Seed students grade by grade
  console.log("\n👨‍🎓 Creating 1200 Students (Grade by Grade)...");
  const grades = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "10", "11", "12"];
  let totalStudents = 0;

  for (const grade of grades) {
    totalStudents = await seedGrade(school, grade, totalStudents, password);
    console.log(`✓ Grade ${grade} complete! Total: ${totalStudents} students`);
    
    // Small delay to avoid overwhelming the database
    await new Promise(resolve => setTimeout(resolve, 1000));
  }

  // 4. Create sample notices
  const existingNotices = await prisma.notice.count({ where: { schoolId: school.id } });
  if (existingNotices === 0) {
    console.log("\n📢 Creating Notices...");
    await prisma.notice.createMany({
      data: [
        { title: "Welcome to School", content: "Welcome message", category: "GENERAL", priority: "NORMAL", schoolId: school.id },
        { title: "Fee Reminder", content: "Pay fees by due date", category: "FEES", priority: "HIGH", schoolId: school.id },
        { title: "Sports Day", content: "Annual sports day event", category: "EVENTS", priority: "NORMAL", schoolId: school.id },
      ],
    });
    console.log("✓ 3 Notices created");
  }

  // SUMMARY
  console.log("\n" + "=".repeat(60));
  console.log("✅ FULL SCHOOL SEED COMPLETED!");
  console.log("=".repeat(60));
  console.log(`\n📊 Total Students: ${totalStudents}`);
  console.log(`📊 Total Parents: ${totalStudents}`);
  console.log("\n🔑 LOGIN: principal@greenwood.edu / principal");
  console.log("🔑 Password: ChangeMe123!");
  console.log("\n💡 Run 'npm run db:studio' to view all users");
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
