# Super Admin Account Setup

Super Admin credentials are provisioned from backend environment variables. No default email, username, or password is embedded in the source code.

## 1. Configure the backend environment

Add the following values to `backend/.env` for local development, or to the backend deployment's secret/environment-variable settings in production:

```env
SUPER_ADMIN_EMAIL=owner@yourdomain.com
SUPER_ADMIN_USERNAME=platform-owner
SUPER_ADMIN_INITIAL_PASSWORD=replace-with-a-unique-secret-at-least-16-characters
SUPER_ADMIN_ROTATE_CREDENTIALS=false
```

Use a unique password of at least 16 characters and no more than 72 UTF-8 bytes. The username must be 4–30 lowercase letters, numbers, dots, underscores, or hyphens. Do not commit `.env` or production secrets to Git.

## 2. Provision the account

Run from the backend directory:

```bash
npm run db:seed:superadmin
```

The script:
- Creates the first Super Admin when none exists.
- Does not silently replace credentials when an account already exists.
- Sets `mustChangePassword=true`, requiring a password change after first login.
- Uses bcrypt hashing and never prints the password.

## 3. Rotate an existing Super Admin credential

If an older seeded Super Admin account already exists, configure the intended email, username, and new password, then set:

```env
SUPER_ADMIN_ROTATE_CREDENTIALS=true
```

Run `npm run db:seed:superadmin` once. The script updates the existing Super Admin account, increments its token version, deletes stored refresh-token sessions, and forces a password change at next login. Any already-issued access token remains valid until its expiry. Immediately set `SUPER_ADMIN_ROTATE_CREDENTIALS=false` again.

If multiple Super Admin accounts exist, or the requested email/username belongs to a non-Super Admin account, the script stops and requires manual reconciliation rather than guessing which account to change.

## 4. Verify

Use Prisma Studio if needed:

```bash
npm run db:studio
```

Verify that the intended user has role `SUPER_ADMIN` and `mustChangePassword=true`. Do not share credentials or database connection strings in support messages.

## Demo data

The other seed scripts still create demo school users for local testing. Their demo credentials are not production credentials. Never use the demo seed data or shared demo passwords in production.
