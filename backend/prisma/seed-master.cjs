const { execSync } = require('child_process');
const path = require('path');

const seedFiles = [
  'seed-01-superadmin.cjs',
  'seed-02-school-director.cjs',
  'seed-03-principal-accountants.cjs',
  'seed-04-teachers.cjs',
  'seed-05-drivers-staff.cjs',
  'seed-06-parents.cjs',
  'seed-07-students-chunk1.cjs',
  'seed-08-students-chunk2.cjs',
  'seed-09-students-chunk3.cjs',
  'seed-10-students-chunk4.cjs',
];

console.log('🚀 Starting Sequential Database Seeding...\n');
console.log('=' .repeat(60));

const startTime = Date.now();

for (let i = 0; i < seedFiles.length; i++) {
  const file = seedFiles[i];
  console.log(`\n📦 Step ${i + 1}/${seedFiles.length}: Running ${file}...`);
  console.log('-'.repeat(60));

  try {
    const stepStart = Date.now();
    execSync(`node ${file}`, {
      cwd: __dirname,
      stdio: 'inherit',
    });
    const stepDuration = ((Date.now() - stepStart) / 1000).toFixed(2);
    console.log(`✅ Completed in ${stepDuration}s`);
  } catch (error) {
    console.error(`❌ Error running ${file}:`, error.message);
    process.exit(1);
  }
}

const totalDuration = ((Date.now() - startTime) / 1000).toFixed(2);

console.log('\n' + '='.repeat(60));
console.log('🎉 ALL SEEDING COMPLETED SUCCESSFULLY!');
console.log('='.repeat(60));
console.log(`\n⏱️  Total time: ${totalDuration}s\n`);

console.log('📊 Database Summary:');
console.log('  • 1 Super Admin');
console.log('  • 1 School (Springfield International School)');
console.log('  • 1 Director');
console.log('  • 1 Principal');
console.log('  • 3 Accountants');
console.log('  • 40 Teachers');
console.log('  • 5 Drivers');
console.log('  • 5 Managing Staff');
console.log('  • 720 Parents (40% have multiple children)');
console.log('  • 1200 Students (across 12 grades, 4 sections each)');
console.log('  ────────────────');
console.log('  • TOTAL: 1976 Users\n');

console.log('🔑 Quick Login Credentials:');
console.log('┌─────────────┬──────────────────────────────────────┬──────────────┐');
console.log('│ Role        │ Email/Username                       │ Password     │');
console.log('├─────────────┼──────────────────────────────────────┼──────────────┤');
console.log('│ Super Admin │ superadmin@sms.com / superadmin      │ password123  │');
console.log('│ Director    │ director@springfield-school.com      │ password123  │');
console.log('│ Principal   │ principal@springfield-school.com     │ password123  │');
console.log('│ Accountant  │ accountant.michael@...               │ password123  │');
console.log('│ Teacher     │ teacher.james1@...                   │ password123  │');
console.log('│ Driver      │ driver.rajesh@...                    │ password123  │');
console.log('│ Staff       │ staff.robert@...                     │ password123  │');
console.log('│ Parent      │ parent1@... / parent1                │ password123  │');
console.log('│ Student     │ student1@... / student1              │ password123  │');
console.log('└─────────────┴──────────────────────────────────────┴──────────────┘');
console.log('\n✨ Your database is ready to use!\n');

