# Seed Files Information

## Available Seed Scripts

### 1. **prisma/seed.js** (Main Seed)
- **Used by:** `npm run db:seed` or `npx prisma db seed`
- **Defined in:** `package.json` → `prisma.seed`
- **Purpose:** Default seed script

### 2. **prisma/seed-all-roles.js** (All Roles Seed)
- **Used by:** `npm run db:seed:all-roles`
- **Purpose:** Creates test accounts for all roles

## Usage

### Run main seed:
```bash
npm run db:seed
```

### Run all-roles seed:
```bash
npm run db:seed:all-roles
```

### Reset database:
```bash
npm run db:reset
```

## Note
Only keep seed files that are actively used in production or development workflows.
Unnecessary seed files have been removed to keep the project clean.
