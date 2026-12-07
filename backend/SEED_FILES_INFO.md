# Seed Files Information

## Super Admin provisioning

The Super Admin account is provisioned separately from demo school data. It is not created with a source-code default credential.

Configure `SUPER_ADMIN_EMAIL`, `SUPER_ADMIN_USERNAME`, and `SUPER_ADMIN_INITIAL_PASSWORD` in the backend environment, then run:

```bash
npm run db:seed:superadmin
```

The initial password must be at least 16 characters and is forced to change at first login. See `SUPERADMIN_SETUP.md` for the one-time credential rotation procedure for an existing Super Admin account.

## Demo school data

The `prisma/seed-*.cjs` scripts create demo school users and related sample data for local development/testing. Several demo scripts still use shared sample credentials. Do not run demo seeds in production or reuse their credentials for real accounts.

The full seed orchestrator is:

```bash
node prisma/seed-master.cjs
```

It invokes the secure Super Admin provisioning script first, then runs the school/staff/student demo seed steps.

## Important

- Do not commit `.env` or deployment secrets.
- Do not use `npm run db:reset` against a database containing real school data.
- Demo data is for development/testing only; it is not a production onboarding workflow.
