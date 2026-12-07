require('dotenv').config();

const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcrypt');

const prisma = new PrismaClient();

const firstNames = [
  'Aarav', 'Vivaan', 'Aditya', 'Vihaan', 'Arjun', 'Sai', 'Arnav', 'Ayaan', 'Krishna', 'Ishaan',
  'Shaurya', 'Atharv', 'Advik', 'Pranav', 'Advaith', 'Dhruv', 'Kabir', 'Shivansh', 'Yash', 'Reyansh',
  'Aadhya', 'Ananya', 'Pari', 'Anika', 'Diya', 'Aaradhya', 'Sara', 'Navya', 'Angel', 'Myra',
  'Saanvi', 'Shanaya', 'Avni', 'Khushi', 'Kiara', 'Riya', 'Siya', 'Prisha', 'Anvi', 'Kashvi',
  'Advika', 'Aradhana', 'Bhavya', 'Charvi', 'Divya', 'Esha', 'Hiya', 'Ira', 'Jiya', 'Kavya'
];

const lastNames = [
  'Kumar', 'Sharma', 'Singh', 'Patel', 'Gupta', 'Reddy', 'Verma', 'Jain', 'Agarwal', 'Mehta',
  'Nair', 'Rao', 'Iyer', 'Pandey', 'Trivedi', 'Joshi', 'Malhotra', 'Kapoor', 'Desai', 'Kulkarni',
  'Bhat', 'Menon', 'Pillai', 'Sinha', 'Shah', 'Chopra', 'Das', 'Ghosh', 'Saxena', 'Banerjee',
  'Mishra', 'Thakur', 'Arora', 'Sethi', 'Khanna', 'Bose', 'Chawla', 'Dutta', 'Bhardwaj', 'Mukherjee',
  'Chatterjee', 'Sengupta', 'Mittal', 'Tandon', 'Kohli', 'Dewan', 'Batra', 'Vohra', 'Khurana', 'Ahuja'
];

// Map students to parents: 60% single child, 40% siblings
function getParentIndex(studentIndex) {
  if (studentIndex < 720) {
    // First 720 students (60%) each get unique parent
    return studentIndex;
  } else {
    // Remaining 480 students (40%) share parents (2 children per parent from pool)
    const siblingIndex = studentIndex - 720; // 0-479
    const parentPoolStart = 0; // Reuse parents from beginning
    return parentPoolStart + Math.floor(siblingIndex / 2);
  }
}

async function main() {
  console.log('👨‍🎓 Seeding Students - Chunk 1 (300 students)...');

  const school = await prisma.school.findFirst();
  if (!school) {
    throw new Error('School not found. Please run previous seed scripts first.');
  }

  // Get all parents
  const parents = await prisma.user.findMany({
    where: { role: 'PARENT', schoolId: school.id },
    orderBy: { id: 'asc' },
  });

  if (parents.length === 0) {
    throw new Error('No parents found. Please run seed-06-parents.js first.');
  }

  const hashedPassword = await bcrypt.hash('password123', 10);
  const startIndex = 0;
  const endIndex = 300;

  for (let i = startIndex; i < endIndex; i++) {
    const firstName = firstNames[i % firstNames.length];
    const lastName = lastNames[i % lastNames.length];
    const rollNumber = `STU${String(i + 1).padStart(4, '0')}`;
    const admissionNumber = `ADM2024${String(i + 1).padStart(4, '0')}`;
    const username = `student${i + 1}`;
    const grade = (i % 12) + 1;

    const parentIndex = getParentIndex(i);
    const parent = parents[parentIndex % parents.length];

    const student = await prisma.user.create({
      data: {
        email: `${username}@springfield-school.com`,
        username: username,
        password: hashedPassword,
        role: 'STUDENT',
        firstName: firstName,
        lastName: lastName,
        schoolId: school.id,
        studentProfile: {
          create: {
            schoolId: school.id,
            rollNumber: rollNumber,
            admissionNumber: admissionNumber,
            class: `Class ${grade}`,
            section: ['A', 'B', 'C', 'D'][i % 4],
            dateOfBirth: new Date(2008 + (12 - grade), Math.floor(Math.random() * 12), Math.floor(Math.random() * 28) + 1),
            bloodGroup: ['A+', 'A-', 'B+', 'B-', 'O+', 'O-', 'AB+', 'AB-'][i % 8],
            address: `${i + 1} Student Street, Springfield`,
            parentName: `${parent.firstName} ${parent.lastName}`,
            parentPhone: parent.phone,
            admissionDate: new Date('2024-04-01'),
          },
        },
      },
    });

    // Link student to parent
    await prisma.parentStudentLink.create({
      data: {
        parentId: parent.id,
        studentId: student.id,
        relationship: 'Father',
      },
    });

    if ((i + 1) % 50 === 0) {
      console.log(`✅ Created ${i + 1}/${endIndex} students...`);
    }
  }

  console.log(`✅ Chunk 1 completed: 300 students created with parent links!`);
}

main()
  .catch((e) => {
    console.error('❌ Error seeding students chunk 1:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

