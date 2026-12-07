require('dotenv').config();

const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcrypt');

const prisma = new PrismaClient();

async function main() {
  console.log('🏫 Seeding School and Director...');

  // Create School
  const school = await prisma.school.create({
    data: {
      name: 'Springfield International School',
      code: 'SIS2024',
      address: '123 Education Avenue, Springfield',
      createdAt: new Date(),
      updatedAt: new Date(),
    },
  });

  console.log('✅ School created:', {
    id: school.id,
    name: school.name,
  });

  // Create Director
  const hashedPassword = await bcrypt.hash('password123', 10);

  const director = await prisma.user.create({
    data: {
      email: 'director@springfield-school.com',
      username: 'director.john',
      password: hashedPassword,
      role: 'DIRECTOR',
      firstName: 'John',
      lastName: 'Director',
      ownedSchools: {
        create: [
          {
            schoolId: school.id,
          },
        ],
      },
    },
  });

  console.log('✅ Director created:', {
    id: director.id,
    email: director.email,
    username: director.username,
    role: director.role,
  });

  console.log('\n📋 Login Credentials:');
  console.log('Email: director@springfield-school.com');
  console.log('Username: director.john');
  console.log('Password: password123');
}

main()
  .catch((e) => {
    console.error('❌ Error seeding school and director:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

