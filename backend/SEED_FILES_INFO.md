# Seed Files Information

## Available Seed Scripts

### 1. **prisma/seed.js** (Main Seed - Demo Data)
- **Used by:** `npm run db:seed` or `npx prisma db seed`
- **Defined in:** `package.json` → `prisma.seed`
- **Purpose:** Default seed script with minimal demo data
- **Creates:**
  - 1 Demo School
  - 1 Super Admin, 1 Director, 1 Principal
  - 1 Teacher with 1 Subject and 1 Class
  - 1 Student with attendance, homework, results
  - 1 Parent linked to the student
  - Sample fee payment, notices, and schedule

### 2. **prisma/seed-all-roles.js** (All Roles Seed)
- **Used by:** `npm run db:seed:all-roles`
- **Purpose:** Creates test accounts for all roles

### 3. **prisma/seed-full-school.js** (Full School Data) ⭐ NEW
- **Used by:** `npm run db:seed:full`
- **Purpose:** Creates a complete realistic school with full data
- **Creates:**
  - 1 School: Greenwood International School
  - 1 Principal
  - 3 Accountants (with different permission levels)
  - 5 Management Staff
  - 40 Teachers across 8 departments
  - 60+ Subjects
  - 384 Classes (Grade 1-12, Sections A-D)
  - **1,200 Students** (100 per grade, 25 per section)
  - **1,200 Parents** (one per student)
  - Sample attendance records (last 10 days)
  - 300 Fee payment records
  - 10 School notices
- **Time:** Takes 3-5 minutes to complete
- **Password:** All accounts use `ChangeMe123!`

## Usage

### Run minimal demo seed:
```bash
npm run db:seed
```

### Run all-roles seed:
```bash
npm run db:seed:all-roles
```

### Run FULL SCHOOL seed (1200 students + staff):
```bash
npm run db:seed:full
```

### Reset database (clears all data):
```bash
npm run db:reset
```

### Open Prisma Studio to browse data:
```bash
npm run db:studio
```

## Important Notes

1. **Environment Restriction:** All seed scripts only run in `development` or `test` environments
2. **Default Password:** All seeded accounts use password: `ChangeMe123!`
3. **Full School Seed:** Takes several minutes - be patient!
4. **Email Format:** 
   - Principal: `principal@greenwood.edu`
   - Teachers: `firstname.lastname.teacher{N}@greenwood.edu`
   - Students: `firstname.lastname.student{N}@greenwood.edu`
   - Parents: `firstname.lastname.parent{N}@greenwood.edu`

## Credentials Quick Reference

After running `npm run db:seed:full`:

```
Principal:    principal@greenwood.edu  /  principal
Accountant 1: (check Prisma Studio)
Accountant 2: (check Prisma Studio)
Accountant 3: (check Prisma Studio)
Teachers:     (40 teachers - check Prisma Studio)
Students:     (1200 students - check Prisma Studio)
Parents:      (1200 parents - check Prisma Studio)
```

Use `npm run db:studio` to browse all users and their credentials!
