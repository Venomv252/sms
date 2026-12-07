require('dotenv').config();

const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcrypt');

const prisma = new PrismaClient();

function requiredEnv(name) {
  const value = process.env[name]?.trim();
  if (!value) throw new Error(`${name} is required. Configure it in the backend environment before provisioning Super Admin.`);
  return value;
}

async function main() {
  const email = requiredEnv('SUPER_ADMIN_EMAIL').toLowerCase();
  const username = requiredEnv('SUPER_ADMIN_USERNAME').toLowerCase();
  const initialPassword = requiredEnv('SUPER_ADMIN_INITIAL_PASSWORD');
  const rotateExisting = process.env.SUPER_ADMIN_ROTATE_CREDENTIALS === 'true';

  if (!/^\S+@\S+\.\S+$/.test(email)) throw new Error('SUPER_ADMIN_EMAIL must be a valid email address.');
  if (!/^[a-z0-9._-]{4,30}$/.test(username)) throw new Error('SUPER_ADMIN_USERNAME must be 4–30 characters using lowercase letters, numbers, dots, underscores, or hyphens.');
  if (initialPassword.length < 16) throw new Error('SUPER_ADMIN_INITIAL_PASSWORD must contain at least 16 characters.');
  if (Buffer.byteLength(initialPassword, 'utf8') > 72) throw new Error('SUPER_ADMIN_INITIAL_PASSWORD must not exceed 72 UTF-8 bytes (bcrypt limit).');
  if (initialPassword === 'password123' || initialPassword.toLowerCase().includes('superadmin')) {
    throw new Error('Choose a unique, non-default Super Admin password.');
  }

  const [matches, existingSuperAdmins] = await Promise.all([
    prisma.user.findMany({
      where: { OR: [{ email }, { username }] },
      select: { id: true, email: true, username: true, role: true },
    }),
    prisma.user.findMany({ where: { role: 'SUPER_ADMIN' }, select: { id: true, email: true, username: true, role: true } }),
  ]);

  if (existingSuperAdmins.length > 1) {
    throw new Error('Multiple Super Admin accounts already exist. Resolve the account ownership manually before provisioning.');
  }
  if (matches.some((user) => user.role !== 'SUPER_ADMIN')) {
    throw new Error('The requested Super Admin email or username is already assigned to a non-Super Admin account. Resolve the conflict manually.');
  }
  if (existingSuperAdmins.length === 1 && matches.some((user) => user.id !== existingSuperAdmins[0].id)) {
    throw new Error('The requested email or username belongs to a different account. Resolve the conflict manually.');
  }

  let account;
  if (existingSuperAdmins.length === 1) {
    if (!rotateExisting) {
      console.log('A Super Admin account already exists. No credentials were changed.');
      console.log('To intentionally rotate the existing platform owner credentials, set SUPER_ADMIN_ROTATE_CREDENTIALS=true and rerun this script.');
      return;
    }

    const password = await bcrypt.hash(initialPassword, 12);
    account = await prisma.user.update({
      where: { id: existingSuperAdmins[0].id },
      data: {
        email,
        username,
        password,
        mustChangePassword: true,
        lastPasswordChange: null,
        tokenVersion: { increment: 1 },
      },
      select: { id: true, email: true, username: true, role: true },
    });
    await prisma.refreshToken.deleteMany({ where: { userId: account.id } });
    console.log('Existing Super Admin credentials rotated. Stored refresh sessions were revoked. Any already-issued access token remains valid only until its expiry.');
  } else {
    const password = await bcrypt.hash(initialPassword, 12);
    account = await prisma.user.create({
      data: {
        email,
        username,
        password,
        role: 'SUPER_ADMIN',
        firstName: 'Super',
        lastName: 'Admin',
        mustChangePassword: true,
      },
      select: { id: true, email: true, username: true, role: true },
    });
    console.log('Super Admin account provisioned. A password change is required at first login.');
  }

  console.log('Provisioned account:', account);
  console.log('The supplied password is never printed or stored in plaintext.');
}

main()
  .catch((error) => {
    console.error('Super Admin provisioning failed:', error.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
