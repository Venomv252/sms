/**
 * Custom Super Admin Account Creator
 * 
 * Usage: 
 *   node create-superadmin-custom.cjs <username> <email> <password>
 * 
 * Example:
 *   node create-superadmin-custom.cjs admin admin@example.com MySecurePass123!
 */

require('dotenv').config();
const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcrypt');

const prisma = new PrismaClient();

async function createCustomSuperAdmin() {
  try {
    // Get credentials from command line arguments
    const args = process.argv.slice(2);
    
    if (args.length < 3) {
      console.log('❌ Error: Missing arguments\n');
      console.log('Usage: node create-superadmin-custom.cjs <username> <email> <password>');
      console.log('\nExample:');
      console.log('  node create-superadmin-custom.cjs admin admin@example.com MySecurePass123!');
      process.exit(1);
    }

    const [username, email, password] = args;

    // Validate inputs
    if (username.length < 3) {
      console.log('❌ Username must be at least 3 characters');
      process.exit(1);
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      console.log('❌ Invalid email format');
      process.exit(1);
    }

    if (password.length < 8) {
      console.log('❌ Password must be at least 8 characters');
      process.exit(1);
    }

    console.log('🔧 Creating Super Admin account...\n');

    // Check if username or email already exists
    const existing = await prisma.user.findFirst({
      where: {
        OR: [
          { username: username.toLowerCase() },
          { email: email.toLowerCase() },
        ],
      },
    });

    if (existing) {
      console.log('⚠️  Account with this username or email already exists!');
      console.log('   ID:', existing.id);
      console.log('   Username:', existing.username);
      console.log('   Email:', existing.email);
      console.log('   Role:', existing.role);
      console.log('\n🔄 Updating existing account to Super Admin...');
      
      // Update the existing account
      const updated = await prisma.user.update({
        where: { id: existing.id },
        data: {
          username: username.toLowerCase(),
          email: email.toLowerCase(),
          password: await bcrypt.hash(password, 12),
          role: 'SUPER_ADMIN',
          firstName: 'Super',
          lastName: 'Admin',
          mustChangePassword: false,
          tokenVersion: { increment: 1 },
        },
      });

      // Revoke all sessions
      await prisma.refreshToken.deleteMany({ where: { userId: updated.id } });

      console.log('✅ Account updated to Super Admin!\n');
      console.log('📋 Login Credentials:');
      console.log('   Username:', username.toLowerCase());
      console.log('   Email:', email.toLowerCase());
      console.log('   Password:', password);
      console.log('\n⚠️  Keep these credentials secure!');
      return;
    }

    // Create new Super Admin
    const hashedPassword = await bcrypt.hash(password, 12);

    const superAdmin = await prisma.user.create({
      data: {
        username: username.toLowerCase(),
        email: email.toLowerCase(),
        password: hashedPassword,
        role: 'SUPER_ADMIN',
        firstName: 'Super',
        lastName: 'Admin',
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
    console.log('   Username:', superAdmin.username);
    console.log('   Email:', superAdmin.email);
    console.log('   Password:', password);
    console.log('\n👤 Account Details:');
    console.log('   ID:', superAdmin.id);
    console.log('   Name:', superAdmin.firstName, superAdmin.lastName);
    console.log('   Role:', superAdmin.role);
    console.log('\n✅ You can now login with these credentials!');
    
  } catch (error) {
    console.error('❌ Failed to create Super Admin:', error.message);
    if (error.code === 'P2002') {
      console.log('\n💡 Tip: Username or email already exists. Try different credentials.');
    }
    process.exitCode = 1;
  } finally {
    await prisma.$disconnect();
  }
}

// Run the script
createCustomSuperAdmin();
