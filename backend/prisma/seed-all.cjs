const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcrypt');

const prisma = new PrismaClient();

async function main() {
  console.log('🚀 Starting Complete Database Seeding...\n');
  
  const password = await bcrypt.hash('password123', 10);

  // 1. Super Admin
  console.log('Creating Super Admin...');
  const superAdmin = await prisma.user.create({
    data: {
      email: 'superadmin@sms.com',
      username: 'superadmin',
      password,
      role: 'SUPER_ADMIN',
      firstName: 'Super',
      lastName: 'Admin',
    },
  });
  console.log('✅ Super Admin created\n');

  // 2. School
  console.log('Creating School...');
  const school = await prisma.school.create({
    data: {
      name: 'Springfield International School',
      code: 'SIS2024',
      address: '123 Education Avenue, Springfield',
    },
  });
  console.log('✅ School created\n');

  // 3. Director
  console.log('Creating Director...');
  const director = await prisma.user.create({
    data: {
      email: 'director@springfield-school.com',
      username: 'director.john',
      password,
      role: 'DIRECTOR',
      firstName: 'John',
      lastName: 'Director',
      ownedSchools: {
        create: [{ schoolId: school.id }],
      },
    },
  });
  console.log('✅ Director created\n');

  // 4. Principal
  console.log('Creating Principal...');
  const principal = await prisma.user.create({
    data: {
      email: 'principal@springfield-school.com',
      username: 'principal.sarah',
      password,
      role: 'PRINCIPAL',
      firstName: 'Sarah',
      lastName: 'Johnson',
      schoolId: school.id,
    },
  });
  console.log('✅ Principal created\n');

  // 5. Accountants (3)
  console.log('Creating 3 Accountants...');
  const accountantData = [
    { firstName: 'Michael', lastName: 'Brown', username: 'accountant.michael', employeeId: 'ACC001' },
    { firstName: 'Emily', lastName: 'Davis', username: 'accountant.emily', employeeId: 'ACC002' },
    { firstName: 'David', lastName: 'Wilson', username: 'accountant.david', employeeId: 'ACC003' },
  ];

  for (const data of accountantData) {
    await prisma.user.create({
      data: {
        email: `${data.username}@springfield-school.com`,
        username: data.username,
        password,
        role: 'ACCOUNTANT',
        firstName: data.firstName,
        lastName: data.lastName,
        schoolId: school.id,
        accountant: {
          create: { employeeId: data.employeeId },
        },
      },
    });
  }
  console.log('✅ 3 Accountants created\n');

  // 6. Teachers (40)
  console.log('Creating 40 Teachers...');
  const subjects = ['Mathematics', 'Physics', 'Chemistry', 'Biology', 'English', 'Hindi', 'Social Studies', 'History'];
  const teacherNames = [
    'James Smith', 'Mary Johnson', 'Robert Williams', 'Patricia Brown', 'John Jones', 'Jennifer Garcia',
    'Michael Miller', 'Linda Davis', 'William Rodriguez', 'Barbara Martinez', 'David Hernandez',
    'Elizabeth Lopez', 'Richard Gonzalez', 'Susan Wilson', 'Joseph Anderson', 'Jessica Thomas',
    'Thomas Taylor', 'Sarah Moore', 'Charles Jackson', 'Karen Martin', 'Christopher Lee',
    'Nancy White', 'Daniel Harris', 'Lisa Sanchez', 'Matthew Clark', 'Betty Lewis',
    'Anthony Walker', 'Margaret Hall', 'Mark Allen', 'Sandra Young', 'Donald King',
    'Ashley Wright', 'Steven Scott', 'Kimberly Green', 'Paul Baker', 'Emily Adams',
    'Andrew Nelson', 'Donna Carter', 'Joshua Mitchell', 'Michelle Perez',
  ];

  for (let i = 0; i < 40; i++) {
    const [firstName, lastName] = teacherNames[i].split(' ');
    await prisma.user.create({
      data: {
        email: `teacher${i + 1}@springfield-school.com`,
        username: `teacher${i + 1}`,
        password,
        role: 'TEACHER',
        firstName,
        lastName,
        schoolId: school.id,
        teacher: {
          create: {
            employeeId: `TCH${String(i + 1).padStart(3, '0')}`,
            department: subjects[i % subjects.length],
            designation: 'Teacher',
          },
        },
      },
    });
    if ((i + 1) % 10 === 0) console.log(`  ${i + 1}/40 teachers created...`);
  }
  console.log('✅ 40 Teachers created\n');

  // 7. Drivers (5)
  console.log('Creating 5 Drivers...');
  const driverNames = ['Rajesh Kumar', 'Amit Sharma', 'Suresh Patel', 'Vikas Singh', 'Ramesh Verma'];
  for (let i = 0; i < 5; i++) {
    const [firstName, lastName] = driverNames[i].split(' ');
    await prisma.user.create({
      data: {
        email: `driver${i + 1}@springfield-school.com`,
        username: `driver${i + 1}`,
        password,
        role: 'DRIVER',
        firstName,
        lastName,
        schoolId: school.id,
        driver: {
          create: {
            employeeId: `DRV${String(i + 1).padStart(3, '0')}`,
            licenseNumber: `DL${String(1234567890 + i)}`,
            licenseExpiry: new Date('2027-12-31'),
          },
        },
      },
    });
  }
  console.log('✅ 5 Drivers created\n');

  // 8. Managing Staff (5)
  console.log('Creating 5 Managing Staff...');
  const staffData = [
    { firstName: 'Robert', lastName: 'Brown', role: 'MANAGEMENT' },
    { firstName: 'Linda', lastName: 'Garcia', role: 'MANAGEMENT' },
    { firstName: 'Mark', lastName: 'Wilson', role: 'MANAGEMENT' },
    { firstName: 'Nancy', lastName: 'Moore', role: 'MANAGEMENT' },
    { firstName: 'Kevin', lastName: 'Taylor', role: 'MANAGEMENT' },
  ];

  for (let i = 0; i < staffData.length; i++) {
    await prisma.user.create({
      data: {
        email: `staff${i + 1}@springfield-school.com`,
        username: `staff${i + 1}`,
        password,
        role: staffData[i].role,
        firstName: staffData[i].firstName,
        lastName: staffData[i].lastName,
        schoolId: school.id,
      },
    });
  }
  console.log('✅ 5 Managing Staff created\n');

  // 9. Parents (720)
  console.log('Creating 720 Parents...');
  const parentFirstNames = ['Rajesh', 'Suresh', 'Ramesh', 'Dinesh', 'Mahesh', 'Prakash', 'Ashok', 'Vijay', 'Anil', 'Ravi'];
  const parentLastNames = ['Kumar', 'Sharma', 'Singh', 'Patel', 'Gupta', 'Reddy', 'Verma', 'Jain', 'Agarwal', 'Mehta'];
  
  const parents = [];
  for (let i = 0; i < 720; i++) {
    const parent = await prisma.user.create({
      data: {
        email: `parent${i + 1}@springfield-school.com`,
        username: `parent${i + 1}`,
        password,
        role: 'PARENT',
        firstName: parentFirstNames[i % parentFirstNames.length],
        lastName: parentLastNames[i % parentLastNames.length],
        schoolId: school.id,
      },
    });
    parents.push(parent);
    if ((i + 1) % 100 === 0) console.log(`  ${i + 1}/720 parents created...`);
  }
  console.log('✅ 720 Parents created\n');

  // 10. Students (1200) with parent links
  console.log('Creating 1200 Students with parent links...');
  const studentFirstNames = ['Aarav', 'Vivaan', 'Aditya', 'Vihaan', 'Arjun', 'Sai', 'Arnav', 'Ayaan', 'Ananya', 'Pari'];
  const studentLastNames = ['Kumar', 'Sharma', 'Singh', 'Patel', 'Gupta', 'Reddy', 'Verma', 'Jain', 'Agarwal', 'Mehta'];
  
  for (let i = 0; i < 1200; i++) {
    // Parent assignment: First 720 get unique parent, next 480 share parents (40%)
    const parentIndex = i < 720 ? i : Math.floor((i - 720) / 2);
    const parent = parents[parentIndex];
    
    const grade = (i % 12) + 1;
    
    const student = await prisma.user.create({
      data: {
        email: `student${i + 1}@springfield-school.com`,
        username: `student${i + 1}`,
        password,
        role: 'STUDENT',
        firstName: studentFirstNames[i % studentFirstNames.length],
        lastName: studentLastNames[i % studentLastNames.length],
        schoolId: school.id,
        student: {
          create: {
            rollNumber: `STU${String(i + 1).padStart(4, '0')}`,
            grade: `${grade}`,
            section: ['A', 'B', 'C', 'D'][i % 4],
            admissionNumber: `ADM2024${String(i + 1).padStart(4, '0')}`,
            dateOfBirth: new Date(2008 + (12 - grade), 5, 15),
            address: `${i + 1} Student Street, Springfield`,
            parentName: `${parent.firstName} ${parent.lastName}`,
            parentPhone: `+91${9000000000 + i}`,
          },
        },
      },
      include: {
        student: true,
      },
    });

    // Link student to parent
    await prisma.parentStudent.create({
      data: {
        parentUserId: parent.id,
        studentId: student.student.id,
      },
    });

    if ((i + 1) % 100 === 0) console.log(`  ${i + 1}/1200 students created...`);
  }
  console.log('✅ 1200 Students created with parent links\n');

  console.log('═'.repeat(60));
  console.log('🎉 DATABASE SEEDING COMPLETED SUCCESSFULLY!');
  console.log('═'.repeat(60));
  console.log('\n📊 Summary:');
  console.log('  • 1 Super Admin');
  console.log('  • 1 School');
  console.log('  • 1 Director');
  console.log('  • 1 Principal');
  console.log('  • 3 Accountants');
  console.log('  • 40 Teachers');
  console.log('  • 5 Drivers');
  console.log('  • 5 Managing Staff');
  console.log('  • 720 Parents (40% have multiple children)');
  console.log('  • 1200 Students');
  console.log('  ───────────────');
  console.log('  • TOTAL: 1976 Users\n');

  console.log('🔑 All users have password: password123\n');
}

main()
  .catch((e) => {
    console.error('❌ Error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
