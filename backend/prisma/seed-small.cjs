require('dotenv').config();

const { execFileSync } = require('child_process');
const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcrypt');

const prisma = new PrismaClient();

async function main() {
  execFileSync('node', ['seed-01-superadmin.cjs'], { cwd: __dirname, stdio: 'inherit' });
  console.log('🚀 Starting SMALL Database Seeding (for testing)...\n');
  
  const password = await bcrypt.hash('password123', 10);

  // Super Admin is provisioned separately with environment-supplied credentials.

  // 2. School
  console.log('Creating School...');
  const school = await prisma.school.create({
    data: { name: 'Springfield International School', code: 'SIS2024', address: '123 Education Avenue, Springfield' },
  });
  console.log('✅ School created\n');

  // 3. Director
  console.log('Creating Director...');
  await prisma.user.create({
    data: { email: 'director@springfield-school.com', username: 'director.john', password, role: 'DIRECTOR', firstName: 'John', lastName: 'Director', ownedSchools: { create: [{ schoolId: school.id }] } },
  });
  console.log('✅ Director created\n');

  // 4. Principal
  console.log('Creating Principal...');
  await prisma.user.create({
    data: { email: 'principal@springfield-school.com', username: 'principal.sarah', password, role: 'PRINCIPAL', firstName: 'Sarah', lastName: 'Johnson', schoolId: school.id },
  });
  console.log('✅ Principal created\n');

  // 5. Accountants (3)
  console.log('Creating 3 Accountants...');
  for (let i = 0; i < 3; i++) {
    await prisma.user.create({
      data: { email: `accountant${i + 1}@springfield-school.com`, username: `accountant${i + 1}`, password, role: 'ACCOUNTANT', firstName: `Accountant${i + 1}`, lastName: 'User', schoolId: school.id, accountant: { create: { employeeId: `ACC00${i + 1}` } } },
    });
  }
  console.log('✅ 3 Accountants created\n');

  // 6. Teachers (40)
  console.log('Creating 40 Teachers...');
  for (let i = 0; i < 40; i++) {
    await prisma.user.create({
      data: { email: `teacher${i + 1}@springfield-school.com`, username: `teacher${i + 1}`, password, role: 'TEACHER', firstName: `Teacher${i + 1}`, lastName: 'User', schoolId: school.id, teacher: { create: { employeeId: `TCH${String(i + 1).padStart(3, '0')}`, department: 'General', designation: 'Teacher' } } },
    });
  }
  console.log('✅ 40 Teachers created\n');

  // 7. Drivers (5)
  console.log('Creating 5 Drivers...');
  for (let i = 0; i < 5; i++) {
    await prisma.user.create({
      data: { email: `driver${i + 1}@springfield-school.com`, username: `driver${i + 1}`, password, role: 'DRIVER', firstName: `Driver${i + 1}`, lastName: 'User', schoolId: school.id, driver: { create: { employeeId: `DRV00${i + 1}`, licenseNumber: `DL${1234567890 + i}`, licenseExpiry: new Date('2027-12-31') } } },
    });
  }
  console.log('✅ 5 Drivers created\n');

  // 8. Managing Staff (5)
  console.log('Creating 5 Managing Staff...');
  for (let i = 0; i < 5; i++) {
    await prisma.user.create({
      data: { email: `staff${i + 1}@springfield-school.com`, username: `staff${i + 1}`, password, role: 'MANAGEMENT', firstName: `Staff${i + 1}`, lastName: 'User', schoolId: school.id },
    });
  }
  console.log('✅ 5 Managing Staff created\n');

  // 9. Parents (50 instead of 720) - REDUCED FOR TESTING
  console.log('Creating 50 Parents (REDUCED for testing)...');
  const parents = [];
  for (let i = 0; i < 50; i++) {
    const parent = await prisma.user.create({
      data: { email: `parent${i + 1}@springfield-school.com`, username: `parent${i + 1}`, password, role: 'PARENT', firstName: `Parent${i + 1}`, lastName: 'User', schoolId: school.id },
    });
    parents.push(parent);
  }
  console.log('✅ 50 Parents created\n');

  // 10. Students (100 instead of 1200) - REDUCED FOR TESTING
  console.log('Creating 100 Students (REDUCED for testing)...');
  for (let i = 0; i < 100; i++) {
    const grade = (i % 12) + 1;
    // Parent assignment: First 60 get unique parents, next 40 share (40% with siblings)
    const parentIndex = i < 60 ? i % 50 : Math.floor((i - 60) / 2) % 50;
    const parent = parents[parentIndex];
    
    const user = await prisma.user.create({
      data: {
        email: `student${i + 1}@springfield-school.com`,
        username: `student${i + 1}`,
        password,
        role: 'STUDENT',
        firstName: `Student${i + 1}`,
        lastName: 'User',
        schoolId: school.id,
        student: {
          create: {
            rollNumber: `STU${String(i + 1).padStart(4, '0')}`,
            grade: `${grade}`,
            section: ['A', 'B', 'C', 'D'][i % 4],
            admissionNumber: `ADM2024${String(i + 1).padStart(4, '0')}`,
            dateOfBirth: new Date(2008 + (12 - grade), 5, 15),
            address: `${i + 1} Student Street`,
            parentName: `${parent.firstName} ${parent.lastName}`,
          },
        },
      },
      include: { student: true },
    });

    // Link to parent
    await prisma.parentStudent.create({
      data: {
        parentUserId: parent.id,
        studentId: user.student.id,
      },
    });
  }
  console.log('✅ 100 Students created\n');

  console.log('═'.repeat(60));
  console.log('🎉 SMALL SEEDING COMPLETED!');
  console.log('═'.repeat(60));
  console.log('\n📊 Summary (SMALL dataset for testing):');
  console.log('  • Super Admin provisioned separately from environment credentials');
  console.log('  • 1 School');
  console.log('  • 1 Director');
  console.log('  • 1 Principal');
  console.log('  • 3 Accountants');
  console.log('  • 40 Teachers');
  console.log('  • 5 Drivers');
  console.log('  • 5 Managing Staff');
  console.log('  • 50 Parents (40% with multiple children)');
  console.log('  • 100 Students');
  console.log('  ───────────────');
  console.log('  • TOTAL: 206 Users\n');
  console.log('Demo school-user accounts were seeded. Super Admin credentials are managed separately.\n');
  console.log('⚡ This completes in ~2-3 minutes vs 30+ minutes for full dataset\n');
}

main()
  .catch((e) => {
    console.error('❌ Error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
