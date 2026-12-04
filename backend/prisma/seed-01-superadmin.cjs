const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcrypt');

const prisma = new PrismaClient();

async function main() {
  console.log('🚀 Seeding Super Admin...');

  const hashedPassword = await bcrypt.hash('password123', 10);

  const superAdmin = await prisma.user.create({
    data: {
      email: 'superadmin@sms.com',
      username: 'superadmin',
      password: hashedPassword,
      role: 'SUPER_ADMIN',
      firstName: 'Super',
      lastName: 'Admin',
    },
  });

  console.log('✅ Super Admin created:', {
    id: superAdmin.id,
    email: superAdmin.email,
    username: superAdmin.username,
    role: superAdmin.role,
  });

  console.log('\n📋 Login Credentials:');
  console.log('Email: superadmin@sms.com');
  console.log('Username: superadmin');
  console.log('Password: password123');
}

main()
  .catch((e) => {
    console.error('❌ Error seeding super admin:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

