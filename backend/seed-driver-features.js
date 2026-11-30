import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcrypt';

const prisma = new PrismaClient();

/**
 * Seed Script for Driver Dashboard Features Testing
 * 
 * This script creates:
 * - 1 Test School (Greenwood International School)
 * - 1 Principal user
 * - 2 Drivers (1 with mustChangePassword: true)
 * - 2 Parents
 * - 3 Students (linked to parents with transport assignments)
 * - 2 Buses with realistic GPS coordinates
 * - 2 Routes with pickup points
 * - Driver-to-Bus assignments
 * - Student-to-Route assignments
 * - Emergency contacts for drivers
 * - Active trips for nearby bus testing
 * 
 * Usage:
 *   node seed-driver-features.js
 * 
 * IMPORTANT: This is for DEVELOPMENT/TESTING only. Do NOT run in production.
 */

async function main() {
  console.log('🌱 Starting seed for Driver Dashboard features...\n');

  // ============================================
  // 1. CREATE SCHOOL
  // ============================================
  console.log('📚 Creating school...');
  const school = await prisma.school.upsert({
    where: { code: 'GWS-TEST-2026' },
    update: {},
    create: {
      name: 'Greenwood International School',
      code: 'GWS-TEST-2026',
      address: 'Sarjapur Road, Bangalore, Karnataka - 560103',
    },
  });
  console.log(`✓ School created: ${school.name} (ID: ${school.id})\n`);

  // ============================================
  // 2. CREATE PRINCIPAL USER
  // ============================================
  console.log('👔 Creating principal user...');
  const hashedPassword = await bcrypt.hash('Principal@123', 10);
  
  const principalUser = await prisma.user.upsert({
    where: { email: 'principal@greenwood-test.edu' },
    update: {},
    create: {
      email: 'principal@greenwood-test.edu',
      username: 'principal_gws',
      password: hashedPassword,
      firstName: 'Ramesh',
      lastName: 'Kumar',
      role: 'PRINCIPAL',
      schoolId: school.id,
      mustChangePassword: false,
      tokenVersion: 1,
    },
  });
  console.log(`✓ Principal user created: ${principalUser.email}\n`);

  // ============================================
  // 3. CREATE BUSES
  // ============================================
  console.log('🚌 Creating buses...');
  
  // Bus 1 - Near HSR Layout, Bangalore
  const bus1 = await prisma.bus.create({
    data: {
      busNumber: 'BUS-14',
      registrationNumber: 'KA-01-MN-5678',
      capacity: 45,
      schoolId: school.id,
      isActive: true,
    },
  });
  console.log(`✓ Bus created: ${bus1.busNumber} (${bus1.registrationNumber})`);

  // Bus 2 - Near Koramangala, Bangalore
  const bus2 = await prisma.bus.create({
    data: {
      busNumber: 'BUS-22',
      registrationNumber: 'KA-01-MN-7890',
      capacity: 50,
      schoolId: school.id,
      isActive: true,
    },
  });
  console.log(`✓ Bus created: ${bus2.busNumber} (${bus2.registrationNumber})\n`);

  // ============================================
  // 4. CREATE DRIVER USERS & DRIVERS
  // ============================================
  console.log('🚗 Creating drivers...');

  // Driver 1 - Must change password
  const driver1Password = await bcrypt.hash('TempPass@123', 10);
  const driver1User = await prisma.user.create({
    data: {
      email: 'suresh.patel@greenwood-test.edu',
      username: 'suresh.patel',
      password: driver1Password,
      firstName: 'Suresh',
      lastName: 'Patel',
      role: 'DRIVER',
      schoolId: school.id,
      mustChangePassword: true, // Must change password on first login
      lastPasswordChange: null,
      tokenVersion: 1,
    },
  });

  const driver1 = await prisma.driver.create({
    data: {
      userId: driver1User.id,
      employeeId: 'DRV-001',
      licenseNumber: 'DL-KA-01-20200012345',
      licenseExpiry: new Date('2027-12-31'),
      phoneNumber: '+91 98765 22222',
      address: 'HSR Layout, Bangalore',
      emergencyContact: 'Sunita Patel',
      emergencyPhone: '+91 98765 22224',
      bloodGroup: 'O+',
      isActive: true,
    },
  });
  console.log(`✓ Driver 1 created: ${driver1User.firstName} ${driver1User.lastName} (Must change password)`);

  // Driver 2 - Regular user
  const driver2Password = await bcrypt.hash('Driver@123', 10);
  const driver2User = await prisma.user.create({
    data: {
      email: 'ramesh.kumar.driver@greenwood-test.edu',
      username: 'ramesh.kumar.driver',
      password: driver2Password,
      firstName: 'Ramesh',
      lastName: 'Kumar',
      role: 'DRIVER',
      schoolId: school.id,
      mustChangePassword: false,
      lastPasswordChange: new Date(),
      tokenVersion: 1,
    },
  });

  const driver2 = await prisma.driver.create({
    data: {
      userId: driver2User.id,
      employeeId: 'DRV-002',
      licenseNumber: 'DL-KA-01-20210098765',
      licenseExpiry: new Date('2028-06-30'),
      phoneNumber: '+91 98765 33333',
      address: 'Koramangala, Bangalore',
      emergencyContact: 'Lakshmi Kumar',
      emergencyPhone: '+91 98765 33335',
      bloodGroup: 'B+',
      isActive: true,
    },
  });
  console.log(`✓ Driver 2 created: ${driver2User.firstName} ${driver2User.lastName}\n`);

  // ============================================
  // 5. CREATE EMERGENCY CONTACTS FOR DRIVERS
  // ============================================
  console.log('📞 Creating emergency contacts...');

  // Driver 1 Emergency Contacts
  await prisma.driverEmergencyContact.createMany({
    data: [
      {
        driverId: driver1.id,
        name: 'Sunita Patel',
        relationship: 'Spouse',
        phoneNumber: '+91 98765 22224',
        alternatePhone: '+91 80 2345 6789',
      },
      {
        driverId: driver1.id,
        name: 'Rajesh Patel',
        relationship: 'Brother',
        phoneNumber: '+91 98765 22225',
      },
    ],
  });

  // Driver 2 Emergency Contacts
  await prisma.driverEmergencyContact.createMany({
    data: [
      {
        driverId: driver2.id,
        name: 'Lakshmi Kumar',
        relationship: 'Spouse',
        phoneNumber: '+91 98765 33335',
        alternatePhone: '+91 80 3456 7890',
      },
      {
        driverId: driver2.id,
        name: 'Prakash Kumar',
        relationship: 'Father',
        phoneNumber: '+91 98765 33336',
      },
      {
        driverId: driver2.id,
        name: 'Dr. Suresh Medical Clinic',
        relationship: 'Family Doctor',
        phoneNumber: '+91 80 4567 8901',
      },
    ],
  });
  console.log('✓ Emergency contacts created for both drivers\n');

  // ============================================
  // 6. CREATE ROUTES WITH PICKUP POINTS
  // ============================================
  console.log('🛣️  Creating routes...');

  const route1 = await prisma.busRoute.create({
    data: {
      routeNumber: 'RT-14',
      routeName: 'HSR Layout - Greenwood',
      busId: bus1.id,
      driverId: driver1.id,
      schoolId: school.id,
      startPoint: 'HSR Layout Bus Stop',
      endPoint: 'Greenwood International School',
      distance: 12.5,
      duration: 45,
      status: 'ACTIVE',
      isActive: true,
      isPublished: true,
      publishedAt: new Date(),
    },
  });
  console.log(`✓ Route 1 created: ${route1.routeName}`);

  const route2 = await prisma.busRoute.create({
    data: {
      routeNumber: 'RT-22',
      routeName: 'Koramangala - Greenwood',
      busId: bus2.id,
      driverId: driver2.id,
      schoolId: school.id,
      startPoint: 'Koramangala 5th Block',
      endPoint: 'Greenwood International School',
      distance: 10.8,
      duration: 40,
      status: 'ACTIVE',
      isActive: true,
      isPublished: true,
      publishedAt: new Date(),
    },
  });
  console.log(`✓ Route 2 created: ${route2.routeName}\n`);

  // ============================================
  // 7. CREATE PICKUP POINTS
  // ============================================
  console.log('📍 Creating pickup points...');

  // Pickup points for Route 1
  const pickup1 = await prisma.pickupPoint.create({
    data: {
      name: 'HSR Layout Sector 2 Gate',
      address: 'HSR Layout Sector 2, Bangalore',
      latitude: 12.9116,
      longitude: 77.6473,
      sequence: 1,
      estimatedTime: '07:15 AM',
      routeId: route1.id,
    },
  });

  const pickup2 = await prisma.pickupPoint.create({
    data: {
      name: 'Oakwood Enclave Gate 1',
      address: 'Oakwood Enclave, Sarjapur Road, Bangalore',
      latitude: 12.9200,
      longitude: 77.6550,
      sequence: 2,
      estimatedTime: '07:30 AM',
      routeId: route1.id,
    },
  });

  // Pickup points for Route 2
  const pickup3 = await prisma.pickupPoint.create({
    data: {
      name: 'Koramangala 5th Block Bus Stop',
      address: 'Koramangala 5th Block, Bangalore',
      latitude: 12.9352,
      longitude: 77.6245,
      sequence: 1,
      estimatedTime: '07:20 AM',
      routeId: route2.id,
    },
  });

  const pickup4 = await prisma.pickupPoint.create({
    data: {
      name: 'Jakkasandra Main Road',
      address: 'Jakkasandra, Koramangala, Bangalore',
      latitude: 12.9280,
      longitude: 77.6195,
      sequence: 2,
      estimatedTime: '07:35 AM',
      routeId: route2.id,
    },
  });
  console.log(`✓ 4 Pickup points created\n`);

  // ============================================
  // 8. CREATE PARENT USERS
  // ============================================
  console.log('👨‍👩‍👧‍👦 Creating parents...');

  // Parent 1 - Sharma Family
  const parent1Password = await bcrypt.hash('Parent@123', 10);
  const parent1User = await prisma.user.create({
    data: {
      email: 'rajesh.sharma@example.com',
      username: 'rajesh.sharma',
      password: parent1Password,
      firstName: 'Rajesh',
      lastName: 'Sharma',
      role: 'PARENT',
      schoolId: school.id,
      mustChangePassword: false,
      tokenVersion: 1,
    },
  });
  console.log(`✓ Parent 1 created: ${parent1User.firstName} ${parent1User.lastName}`);

  // Parent 2 - Reddy Family
  const parent2Password = await bcrypt.hash('Parent@123', 10);
  const parent2User = await prisma.user.create({
    data: {
      email: 'priya.reddy@example.com',
      username: 'priya.reddy',
      password: parent2Password,
      firstName: 'Priya',
      lastName: 'Reddy',
      role: 'PARENT',
      schoolId: school.id,
      mustChangePassword: false,
      tokenVersion: 1,
    },
  });
  console.log(`✓ Parent 2 created: ${parent2User.firstName} ${parent2User.lastName}\n`);

  // ============================================
  // 9. CREATE STUDENTS
  // ============================================
  console.log('👦👧 Creating students...');

  // Student 1 User
  const student1UserPassword = await bcrypt.hash('Student@123', 10);
  const student1User = await prisma.user.create({
    data: {
      email: 'aarav.sharma@student.greenwood-test.edu',
      username: 'aarav.sharma',
      password: student1UserPassword,
      firstName: 'Aarav',
      lastName: 'Sharma',
      role: 'STUDENT',
      schoolId: school.id,
      mustChangePassword: false,
      tokenVersion: 1,
    },
  });

  // Student 1 - Aarav Sharma (Parent 1, Route 1)
  const student1 = await prisma.student.create({
    data: {
      userId: student1User.id,
      rollNumber: 'GWS-10-B-024',
      admissionNumber: 'GWS-2022-1024',
      grade: '10',
      section: 'B',
      dateOfBirth: new Date('2012-05-15'),
      address: 'HSR Layout, Bangalore',
      phoneNumber: '+91 98765 44444',
      parentName: 'Rajesh Sharma',
      parentEmail: 'rajesh.sharma@example.com',
      parentPhone: '+91 98765 44444',
      bloodGroup: 'O+',
    },
  });
  console.log(`✓ Student 1 created: ${student1User.firstName} ${student1User.lastName} (Grade ${student1.grade}-${student1.section})`);

  // Student 2 User
  const student2UserPassword = await bcrypt.hash('Student@123', 10);
  const student2User = await prisma.user.create({
    data: {
      email: 'ananya.sharma@student.greenwood-test.edu',
      username: 'ananya.sharma',
      password: student2UserPassword,
      firstName: 'Ananya',
      lastName: 'Sharma',
      role: 'STUDENT',
      schoolId: school.id,
      mustChangePassword: false,
      tokenVersion: 1,
    },
  });

  // Student 2 - Ananya Sharma (Parent 1 - sibling, Route 1)
  const student2 = await prisma.student.create({
    data: {
      userId: student2User.id,
      rollNumber: 'GWS-08-A-015',
      admissionNumber: 'GWS-2020-0815',
      grade: '8',
      section: 'A',
      dateOfBirth: new Date('2014-08-22'),
      address: 'HSR Layout, Bangalore',
      phoneNumber: '+91 98765 44444',
      parentName: 'Rajesh Sharma',
      parentEmail: 'rajesh.sharma@example.com',
      parentPhone: '+91 98765 44444',
      bloodGroup: 'O+',
    },
  });
  console.log(`✓ Student 2 created: ${student2User.firstName} ${student2User.lastName} (Grade ${student2.grade}-${student2.section})`);

  // Student 3 User
  const student3UserPassword = await bcrypt.hash('Student@123', 10);
  const student3User = await prisma.user.create({
    data: {
      email: 'arjun.reddy@student.greenwood-test.edu',
      username: 'arjun.reddy',
      password: student3UserPassword,
      firstName: 'Arjun',
      lastName: 'Reddy',
      role: 'STUDENT',
      schoolId: school.id,
      mustChangePassword: false,
      tokenVersion: 1,
    },
  });

  // Student 3 - Arjun Reddy (Parent 2, Route 2)
  const student3 = await prisma.student.create({
    data: {
      userId: student3User.id,
      rollNumber: 'GWS-09-C-032',
      admissionNumber: 'GWS-2021-0932',
      grade: '9',
      section: 'C',
      dateOfBirth: new Date('2013-03-10'),
      address: 'Koramangala, Bangalore',
      phoneNumber: '+91 98765 55555',
      parentName: 'Priya Reddy',
      parentEmail: 'priya.reddy@example.com',
      parentPhone: '+91 98765 55555',
      bloodGroup: 'B+',
    },
  });
  console.log(`✓ Student 3 created: ${student3User.firstName} ${student3User.lastName} (Grade ${student3.grade}-${student3.section})\n`);

  // Link parents to students
  await prisma.parentStudent.createMany({
    data: [
      { parentUserId: parent1User.id, studentId: student1.id },
      { parentUserId: parent1User.id, studentId: student2.id },
      { parentUserId: parent2User.id, studentId: student3.id },
    ],
  });
  console.log('✓ Parent-student relationships created\n');

  // ============================================
  // 10. CREATE STUDENT ROUTE ASSIGNMENTS
  // ============================================
  console.log('🚍 Creating student route assignments...');

  // Assign Student 1 to Route 1, Pickup 2
  await prisma.studentRouteAssignment.create({
    data: {
      studentId: student1.id,
      routeId: route1.id,
      pickupPointId: pickup2.id,
      isActive: true,
    },
  });

  // Assign Student 2 to Route 1, Pickup 2 (same as sibling)
  await prisma.studentRouteAssignment.create({
    data: {
      studentId: student2.id,
      routeId: route1.id,
      pickupPointId: pickup2.id,
      isActive: true,
    },
  });

  // Assign Student 3 to Route 2, Pickup 3
  await prisma.studentRouteAssignment.create({
    data: {
      studentId: student3.id,
      routeId: route2.id,
      pickupPointId: pickup3.id,
      isActive: true,
    },
  });
  console.log('✓ 3 Student route assignments created\n');

  // ============================================
  // 11. CREATE ACTIVE TRIPS (FOR NEARBY BUS TESTING)
  // ============================================
  console.log('🚦 Creating active trips...');

  const trip1 = await prisma.trip.create({
    data: {
      busId: bus1.id,
      routeId: route1.id,
      routeName: route1.routeName,
      startTime: new Date(Date.now() - 30 * 60 * 1000), // Started 30 min ago
      status: 'IN_PROGRESS',
      currentLatitude: 12.9116,
      currentLongitude: 77.6473,
      lastLocationUpdate: new Date(),
    },
  });
  console.log(`✓ Active trip created for Bus ${bus1.busNumber}`);

  const trip2 = await prisma.trip.create({
    data: {
      busId: bus2.id,
      routeId: route2.id,
      routeName: route2.routeName,
      startTime: new Date(Date.now() - 25 * 60 * 1000), // Started 25 min ago
      status: 'IN_PROGRESS',
      currentLatitude: 12.9352,
      currentLongitude: 77.6245,
      lastLocationUpdate: new Date(),
    },
  });
  console.log(`✓ Active trip created for Bus ${bus2.busNumber}\n`);

  // ============================================
  // SUMMARY
  // ============================================
  console.log('✅ Seed completed successfully!\n');
  console.log('═══════════════════════════════════════════════════════════');
  console.log('📊 SEED SUMMARY');
  console.log('═══════════════════════════════════════════════════════════');
  console.log(`School: ${school.name}`);
  console.log(`School ID: ${school.id}\n`);
  
  console.log('👥 USER ACCOUNTS (email / password):');
  console.log('─────────────────────────────────────────────────────────────');
  console.log('Principal:');
  console.log(`  📧 ${principalUser.email} / Principal@123`);
  console.log('\nDrivers:');
  console.log(`  📧 ${driver1User.email} / TempPass@123 ⚠️  MUST CHANGE PASSWORD`);
  console.log(`  📧 ${driver2User.email} / Driver@123`);
  console.log('\nParents:');
  console.log(`  📧 ${parent1User.email} / Parent@123`);
  console.log(`  📧 ${parent2User.email} / Parent@123\n`);

  console.log('🚌 BUSES:');
  console.log('─────────────────────────────────────────────────────────────');
  console.log(`  ${bus1.busNumber} (${bus1.registrationNumber}) - Driver: ${driver1.name}`);
  console.log(`  ${bus2.busNumber} (${bus2.registrationNumber}) - Driver: ${driver2.name}\n`);

  console.log('🛣️  ROUTES:');
  console.log('─────────────────────────────────────────────────────────────');
  console.log(`  ${route1.routeNumber}: ${route1.routeName}`);
  console.log(`  ${route2.routeNumber}: ${route2.routeName}\n`);

  console.log('👨‍👩‍👧‍👦 FAMILIES:');
  console.log('─────────────────────────────────────────────────────────────');
  console.log(`  Sharma Family (Parent: ${parent1User.firstName} ${parent1User.lastName})`);
  console.log(`    - ${student1User.firstName} ${student1User.lastName} (Grade ${student1.grade}-${student1.section}) → Bus ${bus1.busNumber}`);
  console.log(`    - ${student2User.firstName} ${student2User.lastName} (Grade ${student2.grade}-${student2.section}) → Bus ${bus1.busNumber}`);
  console.log(`  Reddy Family (Parent: ${parent2User.firstName} ${parent2User.lastName})`);
  console.log(`    - ${student3User.firstName} ${student3User.lastName} (Grade ${student3.grade}-${student3.section}) → Bus ${bus2.busNumber}\n`);

  console.log('📞 EMERGENCY CONTACTS:');
  console.log('─────────────────────────────────────────────────────────────');
  console.log(`  Driver 1 (${driver1User.firstName} ${driver1User.lastName}): 2 contacts`);
  console.log(`  Driver 2 (${driver2User.firstName} ${driver2User.lastName}): 3 contacts\n`);

  console.log('🚦 ACTIVE TRIPS:');
  console.log('─────────────────────────────────────────────────────────────');
  console.log(`  Trip 1: Bus ${bus1.busNumber} - In Progress (Afternoon Drop)`);
  console.log(`  Trip 2: Bus ${bus2.busNumber} - In Progress (Afternoon Drop)\n`);

  console.log('═══════════════════════════════════════════════════════════');
  console.log('🧪 TESTING FEATURES:');
  console.log('═══════════════════════════════════════════════════════════');
  console.log('✓ Mandatory Password Change: Login as driver1 to test');
  console.log('✓ Parent Multi-Child Selection: Login as parent1 (2 children)');
  console.log('✓ Emergency Contacts: Both drivers have emergency contacts');
  console.log('✓ Nearby Buses: Both buses have GPS coordinates 7km apart');
  console.log('✓ Transport Info: All students have route assignments');
  console.log('✓ Active Trips: Both buses have ongoing trips\n');

  console.log('📍 GPS COORDINATES FOR TESTING:');
  console.log('─────────────────────────────────────────────────────────────');
  console.log(`Bus 1: 12.9116°N, 77.6473°E (HSR Layout)`);
  console.log(`Bus 2: 12.9352°N, 77.6245°E (Koramangala)`);
  console.log(`Distance: ~7 km apart (perfect for nearby bus testing)\n`);

  console.log('⚠️  IMPORTANT NOTES:');
  console.log('─────────────────────────────────────────────────────────────');
  console.log('1. This is TEST DATA for development/testing only');
  console.log('2. Never run this seed in production environment');
  console.log('3. Driver1 MUST change password on first login');
  console.log('4. All passwords are intentionally simple for testing');
  console.log('5. GPS coordinates are real Bangalore locations\n');

  console.log('🚀 Ready to test! Start the backend and login with any account.\n');
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (e) => {
    console.error('❌ Error seeding database:', e);
    await prisma.$disconnect();
    process.exit(1);
  });
