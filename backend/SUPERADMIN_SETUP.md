# Super Admin Account Setup

## 🔑 Super Admin Credentials

```
Username: superadmin
Email: superadmin@school.com
Password: ChangeMe123!
Role: SUPER_ADMIN
```

## 📝 How to Create the Super Admin Account

### Option 1: Run the dedicated seed script (Recommended)

```bash
cd sms/backend
npm run db:seed:superadmin
```

This will create or update the super admin account with the credentials above.

### Option 2: Use Prisma Studio to verify

After running the seed script, verify the account was created:

```bash
npm run db:studio
```

Then navigate to the `User` table and look for:
- Username: `superadmin`
- Role: `SUPER_ADMIN`

## 🚀 Quick Start

1. **Navigate to backend directory:**
   ```bash
   cd E:\SMS-CLEAN\sms\backend
   ```

2. **Run the super admin seed:**
   ```bash
   npm run db:seed:superadmin
   ```

3. **Start the backend server:**
   ```bash
   npm run dev
   ```

4. **Login with:**
   - Username: `superadmin`
   - Password: `ChangeMe123!`

## 📋 Available Seed Scripts

| Command | Description |
|---------|-------------|
| `npm run db:seed` | Basic demo seed (default) |
| `npm run db:seed:superadmin` | **Create superadmin account** |
| `npm run db:seed:all-roles` | All roles test data |
| `npm run db:seed:full` | Full school with 1200 students |
| `npm run db:seed:school` | Full school with 300 students |
| `npm run db:reset` | Reset database (clears all data) |
| `npm run db:studio` | Open Prisma Studio |

## ⚠️ Important Notes

1. **Environment Restriction:** The seed script only runs in `development` or `test` environments
2. **Password Security:** Change the password after first login in production
3. **Platform Level:** Super Admin has no `schoolId` - full platform access
4. **Idempotent:** Running the seed multiple times is safe (uses upsert)

## 🔄 Reset and Reseed

If you need to start fresh:

```bash
# Reset the database (WARNING: Deletes all data)
npm run db:reset

# Create super admin account
npm run db:seed:superadmin

# Optionally add more data
npm run db:seed:all-roles
```

## 🐛 Troubleshooting

### "SECURITY ERROR: Seed script blocked"
Make sure your `.env` file has:
```
NODE_ENV=development
```

### "User already exists"
The script uses `upsert` so it will update the existing user. This is safe to run multiple times.

### Cannot login with superadmin
1. Verify the account exists in Prisma Studio
2. Check the password is exactly: `ChangeMe123!` (case-sensitive)
3. Use username `superadmin` (not email) if that's what the login form expects

## 📞 Support

For issues, check:
- Backend logs: `npm run dev`
- Database: `npm run db:studio`
- Environment variables: `.env` file
