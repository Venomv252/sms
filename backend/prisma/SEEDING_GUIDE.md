# Database Seeding Guide

## Overview
All seed files have been created with the following specifications:

### Credentials
- **All users use the same password:** `password123`

### Data Structure

#### 1. Super Admin (1 user)
- Email: `superadmin@sms.com`
- Username: `superadmin`
- Role: SUPER_ADMIN

#### 2. School (1 school)
- Name: Springfield International School
- Code: SIS2024

#### 3. Director (1 user)
- Email: `director@springfield-school.com`
- Username: `director.john`
- Role: DIRECTOR
- Linked to school via DirectorSchool table

#### 4. Principal (1 user)
- Email: `principal@springfield-school.com`
- Username: `principal.sarah`
- Role: PRINCIPAL

#### 5. Accountants (3 users)
- Usernames: `accountant1`, `accountant2`, `accountant3`
- Each has an Accountant profile with employee ID

#### 6. Teachers (40 users)
- Usernames: `teacher1` through `teacher40`
- Each has a Teacher profile with employee ID, department, and designation

#### 7. Drivers (5 users)
- Usernames: `driver1` through `driver5`
- Each has a Driver profile with license information

#### 8. Managing Staff (5 users)
- Usernames: `staff1` through `staff5`
- Role: MANAGEMENT

#### 9. Parents (720 users)
- Usernames: `parent1` through `parent720`
- Role: PARENT
- 40% will have multiple children (implemented in student linking)

#### 10. Students (1200 users)
- Usernames: `student1` through `student1200`
- Role: STUDENT
- Each has a Student profile with:
  - Roll number
  - Grade (1-12, distributed evenly)
  - Section (A, B, C, D)
  - Admission number
  - Date of birth
- **Parent Assignment:**
  - First 720 students (60%): Each gets a unique parent
  - Next 480 students (40%): Share parents (2 students per parent from the first 240 parents)

## Seed Files Created

### Quick Method (Recommended for testing)
```bash
node seed-quick.cjs
```
This creates all data but may take 15-30 minutes due to database network latency.

### Individual Step Files
Run in sequence:
1. `seed-01-superadmin.cjs` - Super Admin
2. `seed-02-school-director.cjs` - School & Director
3. `seed-03-principal-accountants.cjs` - Principal & 3 Accountants
4. `seed-04-teachers.cjs` - 40 Teachers
5. `seed-05-drivers-staff.cjs` - 5 Drivers & 5 Staff
6. `seed-06-parents.cjs` - 720 Parents
7. `seed-07-students-chunk1.cjs` - 300 Students
8. `seed-08-students-chunk2.cjs` - 300 Students  
9. `seed-09-students-chunk3.cjs` - 300 Students
10. `seed-10-students-chunk4.cjs` - 300 Students

### Master Orchestration
```bash
node seed-master.cjs
```
Runs all 10 files in sequence automatically.

## Database Reset
Before seeding, reset the database:
```bash
node reset-db.js
```

## Total Users Created
- **1,976 total users**
  - 1 Super Admin
  - 1 Director
  - 1 Principal
  - 3 Accountants
  - 40 Teachers
  - 5 Drivers
  - 5 Managing Staff
  - 720 Parents
  - 1,200 Students

## Login Examples

| Role | Email/Username | Password |
|------|----------------|----------|
| Super Admin | superadmin@sms.com / superadmin | password123 |
| Director | director@springfield-school.com / director.john | password123 |
| Principal | principal@springfield-school.com / principal.sarah | password123 |
| Accountant | accountant1@springfield-school.com / accountant1 | password123 |
| Teacher | teacher1@springfield-school.com / teacher1 | password123 |
| Driver | driver1@springfield-school.com / driver1 | password123 |
| Staff | staff1@springfield-school.com / staff1 | password123 |
| Parent | parent1@springfield-school.com / parent1 | password123 |
| Student | student1@springfield-school.com / student1 | password123 |

## Notes

- All seed files use CommonJS (.cjs) format to work with the ES module package.json
- bcrypt is used for password hashing (not bcryptjs)
- The database schema requires specific fields for User and related profile tables
- Parent-Student links are created via the `ParentStudent` join table
- Students are distributed across grades 1-12 with 4 sections each (A, B, C, D)

## Performance Note

Due to network latency with the hosted database, seeding 1,200 students can take significant time (15-30 minutes). The process creates each user individually to maintain data integrity and proper relationships.

Consider running the seed process during off-peak hours or using a faster network connection if possible.
