require('dotenv').config();

const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcrypt');

const prisma = new PrismaClient();

const subjects = [
  'Mathematics', 'Physics', 'Chemistry', 'Biology', 
  'English', 'Hindi', 'Social Studies', 'History',
  'Geography', 'Computer Science', 'Physical Education', 'Art'
];

const firstNames = [
  'James', 'Mary', 'Robert', 'Patricia', 'John', 'Jennifer', 'Michael', 'Linda',
  'William', 'Barbara', 'David', 'Elizabeth', 'Richard', 'Susan', 'Joseph', 'Jessica',
  'Thomas', 'Sarah', 'Charles', 'Karen', 'Christopher', 'Nancy', 'Daniel', 'Lisa',
  'Matthew', 'Betty', 'Anthony', 'Margaret', 'Mark', 'Sandra', 'Donald', 'Ashley',
  'Steven', 'Kimberly', 'Paul', 'Emily', 'Andrew', 'Donna', 'Joshua', 'Michelle'
];

const lastNames = [
  'Smith', 'Johnson', 'Williams', 'Brown', 'Jones', 'Garcia', 'Miller', 'Davis',
  'Rodriguez', 'Martinez', 'Hernandez', 'Lopez', 'Gonzalez', 'Wilson', 'Anderson', 'Thomas',
  'Taylor', 'Moore', 'Jackson', 'Martin', 'Lee', 'Perez', 'Thompson', 'White',
  'Harris', 'Sanchez', 'Clark', 'Ramirez', 'Lewis', 'Robinson', 'Walker', 'Young',
  'Allen', 'King', 'Wright', 'Scott', 'Torres', 'Nguyen', 'Hill', 'Flores'
];

async function main() {
  console.log('👨‍🏫 Seeding 40 Teachers...');

  const school = await prisma.school.findFirst();
  if (!school) {
    throw new Error('School not found. Please run previous seed scripts first.');
  }

  const hashedPassword = await bcrypt.hash('password123', 10);

  for (let i = 0; i < 40; i++) {
    const firstName = firstNames[i % firstNames.length];
    const lastName = lastNames[i % lastNames.length];
    const subject = subjects[i % subjects.length];
    const username = `teacher.${firstName.toLowerCase()}${i + 1}`;

    const teacher = await prisma.user.create({
      data: {
        email: `${username}@springfield-school.com`,
        username: username,
        password: hashedPassword,
        role: 'TEACHER',
        firstName: firstName,
        lastName: lastName,
        schoolId: school.id,
        teacherProfile: {
          create: {
            schoolId: school.id,
            subject: subject,
            qualifications: 'B.Ed, M.A.',
            experience: Math.floor(Math.random() * 15) + 1,
            joiningDate: new Date(2015 + Math.floor(Math.random() * 8), Math.floor(Math.random() * 12), 1),
          },
        },
      },
    });

    if ((i + 1) % 10 === 0) {
      console.log(`✅ Created ${i + 1}/40 teachers...`);
    }
  }

  console.log('✅ All 40 teachers created successfully!');
  console.log('\n📋 Login Credentials:');
  console.log('All teachers use password: password123');
  console.log('Username format: teacher.{firstname}{number}');
  console.log('Email format: teacher.{firstname}{number}@springfield-school.com');
  console.log('Example: teacher.james1 / teacher.james1@springfield-school.com');
}

main()
  .catch((e) => {
    console.error('❌ Error seeding teachers:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

