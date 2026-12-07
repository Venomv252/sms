require('dotenv').config();

const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcrypt');

const prisma = new PrismaClient();

const parentFirstNames = [
  'Rajesh', 'Suresh', 'Ramesh', 'Dinesh', 'Mahesh', 'Prakash', 'Ashok', 'Vijay', 'Anil', 'Ravi',
  'Sanjay', 'Ajay', 'Deepak', 'Manoj', 'Vishal', 'Sandeep', 'Pankaj', 'Rahul', 'Amit', 'Rohit',
  'Sunita', 'Meera', 'Anjali', 'Priya', 'Kavita', 'Rekha', 'Pooja', 'Neeta', 'Swati', 'Vandana',
  'Geeta', 'Sapna', 'Ritu', 'Nisha', 'Seema', 'Asha', 'Lata', 'Mala', 'Kiran', 'Jyoti',
  'Vikas', 'Nitin', 'Sachin', 'Gaurav', 'Ankit', 'Sumit', 'Neeraj', 'Vinod', 'Sunil', 'Mukesh'
];

const parentLastNames = [
  'Kumar', 'Sharma', 'Singh', 'Patel', 'Gupta', 'Reddy', 'Verma', 'Jain', 'Agarwal', 'Mehta',
  'Nair', 'Rao', 'Iyer', 'Pandey', 'Trivedi', 'Joshi', 'Malhotra', 'Kapoor', 'Desai', 'Kulkarni',
  'Bhat', 'Menon', 'Pillai', 'Sinha', 'Shah', 'Chopra', 'Das', 'Ghosh', 'Saxena', 'Banerjee',
  'Mishra', 'Thakur', 'Arora', 'Sethi', 'Khanna', 'Bose', 'Chawla', 'Dutta', 'Bhardwaj', 'Mukherjee',
  'Chatterjee', 'Sengupta', 'Mittal', 'Tandon', 'Kohli', 'Dewan', 'Batra', 'Vohra', 'Khurana', 'Ahuja'
];

async function main() {
  console.log('👨‍👩‍👧‍👦 Seeding Parents...');
  console.log('Creating ~720 parent accounts (40% will have multiple children)...');

  const school = await prisma.school.findFirst();
  if (!school) {
    throw new Error('School not found. Please run previous seed scripts first.');
  }

  const hashedPassword = await bcrypt.hash('password123', 10);

  // Create 720 parents
  // This will allow 60% (720) to have 1 child and 40% (480) to share parents with siblings
  for (let i = 0; i < 720; i++) {
    const firstName = parentFirstNames[i % parentFirstNames.length];
    const lastName = parentLastNames[i % parentLastNames.length];
    const username = `parent${i + 1}`;

    await prisma.user.create({
      data: {
        email: `${username}@springfield-school.com`,
        username: username,
        password: hashedPassword,
        role: 'PARENT',
        firstName: firstName,
        lastName: lastName,
        schoolId: school.id,
        parentProfile: {
          create: {
            schoolId: school.id,
            occupation: ['Engineer', 'Doctor', 'Teacher', 'Business', 'Government Service', 'Lawyer'][i % 6],
            address: `${i + 1} Parent Lane, Springfield`,
          },
        },
      },
    });

    if ((i + 1) % 100 === 0) {
      console.log(`✅ Created ${i + 1}/720 parents...`);
    }
  }

  console.log('✅ All 720 parents created successfully!');
  console.log('\n📋 Login Credentials:');
  console.log('All parents use password: password123');
  console.log('Username format: parent{number}');
  console.log('Email format: parent{number}@springfield-school.com');
  console.log('Example: parent1 / parent1@springfield-school.com');
}

main()
  .catch((e) => {
    console.error('❌ Error seeding parents:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

