require('dotenv').config();

const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcrypt');

const prisma = new PrismaClient();

async function main() {
  console.log('🚌 Seeding Drivers and Managing Staff...');

  const school = await prisma.school.findFirst();
  if (!school) {
    throw new Error('School not found. Please run previous seed scripts first.');
  }

  const hashedPassword = await bcrypt.hash('password123', 10);

  // Create 5 Drivers
  const driverData = [
    { firstName: 'Rajesh', lastName: 'Kumar', licenseNumber: 'DL0123456789' },
    { firstName: 'Amit', lastName: 'Sharma', licenseNumber: 'DL0987654321' },
    { firstName: 'Suresh', lastName: 'Patel', licenseNumber: 'DL0147258369' },
    { firstName: 'Vikas', lastName: 'Singh', licenseNumber: 'DL0369258147' },
    { firstName: 'Ramesh', lastName: 'Verma', licenseNumber: 'DL0258369147' },
  ];

  for (let i = 0; i < driverData.length; i++) {
    const data = driverData[i];
    const username = `driver.${data.firstName.toLowerCase()}`;

    const driver = await prisma.user.create({
      data: {
        email: `${username}@springfield-school.com`,
        username: username,
        password: hashedPassword,
        role: 'DRIVER',
        firstName: data.firstName,
        lastName: data.lastName,
        schoolId: school.id,
        driverProfile: {
          create: {
            schoolId: school.id,
            licenseNumber: data.licenseNumber,
            licenseExpiry: new Date('2027-12-31'),
            experience: Math.floor(Math.random() * 10) + 5,
            isAvailable: true,
          },
        },
      },
    });

    console.log(`✅ Driver ${i + 1} created:`, {
      id: driver.id,
      name: `${driver.firstName} ${driver.lastName}`,
      username: driver.username,
    });
  }

  // Create Managing Staff
  const staffPassword = await bcrypt.hash('password123', 10);
  
  const staffData = [
    { firstName: 'Robert', lastName: 'Brown', role: 'LIBRARIAN', designation: 'Head Librarian' },
    { firstName: 'Linda', lastName: 'Garcia', role: 'STAFF', designation: 'Office Manager' },
    { firstName: 'Mark', lastName: 'Wilson', role: 'STAFF', designation: 'Admin Assistant' },
    { firstName: 'Nancy', lastName: 'Moore', role: 'STAFF', designation: 'Receptionist' },
    { firstName: 'Kevin', lastName: 'Taylor', role: 'STAFF', designation: 'IT Support' },
  ];

  for (let i = 0; i < staffData.length; i++) {
    const data = staffData[i];
    const username = `staff.${data.firstName.toLowerCase()}`;

    const staff = await prisma.user.create({
      data: {
        email: `${username}@springfield-school.com`,
        username: username,
        password: staffPassword,
        role: data.role,
        firstName: data.firstName,
        lastName: data.lastName,
        schoolId: school.id,
      },
    });

    console.log(`✅ ${data.designation} created:`, {
      id: staff.id,
      name: `${staff.firstName} ${staff.lastName}`,
      username: staff.username,
    });
  }

  console.log('\n📋 Login Credentials:');
  console.log('\nDrivers (all use password: password123):');
  driverData.forEach((driver, i) => {
    console.log(`${i + 1}. driver.${driver.firstName.toLowerCase()}@springfield-school.com / driver.${driver.firstName.toLowerCase()}`);
  });
  console.log('\nManaging Staff (all use password: password123):');
  staffData.forEach((staff, i) => {
    console.log(`${i + 1}. staff.${staff.firstName.toLowerCase()}@springfield-school.com / staff.${staff.firstName.toLowerCase()}`);
  });
}

main()
  .catch((e) => {
    console.error('❌ Error seeding drivers and staff:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

