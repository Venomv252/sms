require('dotenv').config();

const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcrypt');

const prisma = new PrismaClient();

async function main() {
  console.log('👔 Seeding Principal and Accountants...');

  // Get the school
  const school = await prisma.school.findFirst();
  if (!school) {
    throw new Error('School not found. Please run seed-02-school-director.cjs first.');
  }

  // Create Principal - just user, no separate profile table
  const principalPassword = await bcrypt.hash('password123', 10);

  const principal = await prisma.user.create({
    data: {
      email: 'principal@springfield-school.com',
      username: 'principal.sarah',
      password: principalPassword,
      role: 'PRINCIPAL',
      firstName: 'Sarah',
      lastName: 'Johnson',
      schoolId: school.id,
    },
  });

  console.log('✅ Principal created:', {
    id: principal.id,
    email: principal.email,
    username: principal.username,
  });

  // Create 3 Accountants with accountant profile
  const accountants = [];
  const accountantData = [
    { firstName: 'Michael', lastName: 'Brown', username: 'accountant.michael', employeeId: 'ACC001' },
    { firstName: 'Emily', lastName: 'Davis', username: 'accountant.emily', employeeId: 'ACC002' },
    { firstName: 'David', lastName: 'Wilson', username: 'accountant.david', employeeId: 'ACC003' },
  ];

  for (let i = 0; i < accountantData.length; i++) {
    const data = accountantData[i];
    const hashedPassword = await bcrypt.hash('password123', 10);

    const accountant = await prisma.user.create({
      data: {
        email: `${data.username}@springfield-school.com`,
        username: data.username,
        password: hashedPassword,
        role: 'ACCOUNTANT',
        firstName: data.firstName,
        lastName: data.lastName,
        schoolId: school.id,
        accountant: {
          create: {
            employeeId: data.employeeId,
          },
        },
      },
    });

    accountants.push(accountant);
    console.log(`✅ Accountant ${i + 1} created:`, {
      id: accountant.id,
      email: accountant.email,
      username: accountant.username,
    });
  }

  console.log('\n📋 Login Credentials:');
  console.log('\nPrincipal:');
  console.log('Email: principal@springfield-school.com');
  console.log('Username: principal.sarah');
  console.log('Password: password123');
  console.log('\nAccountants (all use password: password123):');
  accountants.forEach((acc, i) => {
    console.log(`${i + 1}. ${acc.email} / ${acc.username}`);
  });
}

main()
  .catch((e) => {
    console.error('❌ Error seeding principal and accountants:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
