const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function main() {
  console.log('🔗 Linking Parents to Students...\n');

  // Get all parents and students
  const parents = await prisma.user.findMany({
    where: { role: 'PARENT' },
    orderBy: { username: 'asc' },
  });

  const students = await prisma.user.findMany({
    where: { role: 'STUDENT' },
    include: { student: true },
    orderBy: { username: 'asc' },
  });

  console.log(`Found ${parents.length} parents and ${students.length} students`);

  if (students.length === 0) {
    console.log('❌ No students found. Please run the seed script first.');
    return;
  }

  // Clear existing links
  console.log('\nClearing existing parent-student links...');
  await prisma.parentStudent.deleteMany({});
  console.log('✅ Cleared\n');

  // Link students to parents
  // First 720 students (60%): unique parent each
  // Next 480 students (40%): share parents (2 per parent)
  console.log('Creating parent-student links...');
  
  let linksCreated = 0;

  for (let i = 0; i < students.length; i++) {
    const student = students[i];
    
    if (!student.student) {
      console.log(`⚠️  Skipping user ${student.username} - no student profile`);
      continue;
    }

    // Determine parent index
    let parentIndex;
    if (i < 720) {
      // First 720 students get unique parents
      parentIndex = i % parents.length;
    } else {
      // Next 480 students share parents (2 children per parent)
      const siblingIndex = i - 720;
      parentIndex = Math.floor(siblingIndex / 2) % parents.length;
    }

    const parent = parents[parentIndex];

    // Create link
    try {
      await prisma.parentStudent.create({
        data: {
          parentUserId: parent.id,
          studentId: student.student.id,
        },
      });

      // Update student profile with parent info
      await prisma.student.update({
        where: { id: student.student.id },
        data: {
          parentName: `${parent.firstName} ${parent.lastName}`,
          parentEmail: parent.email,
          parentPhone: `+91${9000000000 + i}`,
        },
      });

      linksCreated++;

      if (linksCreated % 100 === 0) {
        console.log(`  ${linksCreated}/${students.length} links created...`);
      }
    } catch (error) {
      console.error(`Error linking student ${student.username} to parent ${parent.username}:`, error.message);
    }
  }

  console.log(`\n✅ Created ${linksCreated} parent-student links!`);

  // Show statistics
  const parentsWithChildren = await prisma.parentStudent.groupBy({
    by: ['parentUserId'],
    _count: { studentId: true },
    orderBy: { _count: { studentId: 'desc' } },
  });

  const withOneChild = parentsWithChildren.filter(p => p._count.studentId === 1).length;
  const withTwoChildren = parentsWithChildren.filter(p => p._count.studentId === 2).length;
  const withMoreChildren = parentsWithChildren.filter(p => p._count.studentId > 2).length;

  console.log('\n📊 Statistics:');
  console.log(`  Parents with 1 child: ${withOneChild}`);
  console.log(`  Parents with 2 children: ${withTwoChildren}`);
  console.log(`  Parents with 3+ children: ${withMoreChildren}`);
  console.log(`  Total parents linked: ${parentsWithChildren.length}`);
  
  const multiChildPercentage = ((withTwoChildren + withMoreChildren) / parentsWithChildren.length * 100).toFixed(1);
  console.log(`  Parents with multiple children: ${multiChildPercentage}%`);

  // Show parent1 specifically
  const parent1 = parents.find(p => p.username === 'parent1');
  if (parent1) {
    const parent1Children = await prisma.parentStudent.findMany({
      where: { parentUserId: parent1.id },
      include: {
        student: {
          include: {
            user: true,
          },
        },
      },
    });

    console.log(`\n👨‍👩‍👧 Parent1 (${parent1.email}) has ${parent1Children.length} children:`);
    parent1Children.forEach((link, i) => {
      console.log(`  ${i + 1}. ${link.student.user.username} - ${link.student.user.email}`);
    });
  }
}

main()
  .catch((e) => {
    console.error('❌ Error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
