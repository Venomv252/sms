/**
 * Quick Super Admin Account Creator
 * 
 * Usage: node create-superadmin.cjs
 * 
 * This will create a Super Admin account with:
 * - Username: superadmin
 * - Email: superadmin@schoolerp.local
 * - Password: SuperAdmin@2026! 
 * 
 * ⚠️  CHANGE THIS PASSWORD IMMEDIATELY AFTER FIRST LOGIN!
 */

require('dotenv').config();
const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcrypt');

const prisma = new PrismaClient();

async function createSuperAdmin() {
  try {
    console.log('🔧 Creating Super Admin account...\n');

    // Define credentials
    const username = 'superadmin';
    const email = 'superadmin@schoolerp.local';
    const password = 'SuperAdmin@2026!';
    const firstName = 'Super';
    const lastName = 'Admin';

    // Check if username or email already exists
    const existing = await prisma.user.findFirst({
      where: {
        OR: [
          { username },
          { email },
        ],
      },
    });

    if (existing) {
      console.log('⚠️  Account with this username or email already exists!');
      console.log('   ID:', existing.id);
      console.log('   Username:', existing.username);
      console.log('   Email:', existing.email);
      console.log('   Role:', existing.role);
      
      // Update the existing account
      const updated = await prisma.user.update({
        where: { id: existing.id },
        data: {
          username,
          email,
          password: await bcrypt.hash(password, 12),
          role: 'SUPER_ADMIN',
          firstName,
          lastName,
          mustChangePassword: false,
          tokenVersion: { increment: 1 },
        },
      });

      // Revoke all sessions
      await prisma.refreshToken.deleteMany({ where: { userId: updated.id } });

      console.log('\n✅ Existing account updated to Super Admin!');
      console.log('\n📋 Login Credentials:');
      console.log('   Username:', username);
      console.log('   Email:', email);
      console.log('   Password:', password);
      console.log('\n⚠️  IMPORTANT: Change this password after login!');
      return;
    }

    // Create new Super Admin
    const hashedPassword = await bcrypt.hash(password, 12);

    const superAdmin = await prisma.user.create({
      data: {
        username,
        email,
        password: hashedPassword,
        role: 'SUPER_ADMIN',
        firstName,
        lastName,
        mustChangePassword: false,
      },
      select: {
        id: true,
        username: true,
        email: true,
        role: true,
        firstName: true,
        lastName: true,
      },
    });

    console.log('✅ Super Admin account created successfully!\n');
    console.log('📋 Login Credentials:');
    console.log('   Username:', username);
    console.log('   Email:', email);
    console.log('   Password:', password);
    console.log('\n👤 Account Details:');
    console.log('   ID:', superAdmin.id);
    console.log('   Name:', superAdmin.firstName, superAdmin.lastName);
    console.log('   Role:', superAdmin.role);
    console.log('\n⚠️  IMPORTANT: Change this password after login!');
    console.log('   Go to: Profile → Change Password');
    
  } catch (error) {
    console.error('❌ Failed to create Super Admin:', error.message);
    if (error.code === 'P2002') {
      console.log('\n💡 Tip: Username or email already exists. Try with different credentials.');
    }
    process.exitCode = 1;
  } finally {
    await prisma.$disconnect();
  }
}

// Run the script
createSuperAdmin();
