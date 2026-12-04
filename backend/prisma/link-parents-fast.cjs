const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function main() {
  console.log('🔗 Fast Linking Parents to Students...\n');

  // Get all parents and students
  const parents = await prisma.user.findMany({
    where: { role: 'PARENT' },
    orderBy: { username: 'asc' },
    select: { id: true, username: true, firstName: true, lastName: true, email: true },
  });

  const students = await prisma.user.findMany({
    where: { role: 'STUDENT' },
    include: { student: { select: { id: true } } },
    orderBy: { username: 'asc' },
  });

  console.log(`Found ${parents.length} parents and ${students.length} students`);

  // Clear existing links
  console.log('\nClearing existing parent-student links...');
  await prisma.parentStudent.deleteMany({});
  console.log('✅ Cleared\n');

  // Prepare batch data
  console.log('Preparing links...');
  const linksToCreate = [];

  for (let i = 0; i < students.length; i++) {
    const student = students[i];
    
    if (!student.student) continue;

    // Determine parent index
    let parentIndex;
    if (i < 720) {
      parentIndex = i % parents.length;
    } else {
      const siblingIndex = i - 720;
      parentIndex = Math.floor(siblingIndex / 2) % parents.length;
    }

    const parent = parents[parentIndex];

    linksToCreate.push({
      parentUserId: parent.id,
      studentId: student.student.id,
    });
  }

  console.log(`Prepared ${linksToCreate.length} links\n`);

  // Create in batches of 100
  console.log('Creating links in batches...');
  const batchSize = 100;
  for (let i = 0; i < linksToCreate.length; i += batchSize) {
    const batch = linksToCreate.slice(i, i + batchSize);
    await prisma.parentStudent.createMany({
      data: batch,
      skipDuplicates: true,
    });
    console.log(`  ${Math.min(i + batchSize, linksToCreate.length)}/${linksToCreate.length} created...`);
  }

  console.log(`\n✅ All ${linksToCreate.length} links created!\n`);

  // Show statistics
  const parentsWithChildren = await prisma.$queryRaw`
    SELECT "parentUserId", COUNT("studentId") as child_count
    FROM "parent_students"
    GROUP BY "parentUserId"
    ORDER BY child_count DESC
  `;

  const withOneChild = parentsWithChildren.filter(p => Number(p.child_count) === 1).length;
  const withTwoChildren = parentsWithChildren.filter(p => Number(p.child_count) === 2).length;
  const withMoreChildren = parentsWithChildren.filter(p => Number(p.child_count) > 2).length;

  console.log('📊 Statistics:');
  console.log(`  Parents with 1 child: ${withOneChild}`);
  console.log(`  Parents with 2 children: ${withTwoChildren}`);
  console.log(`  Parents with 3+ children: ${withMoreChildren}`);
  console.log(`  Total parents linked: ${parentsWithChildren.length}`);
  
  const multiChildPercentage = ((withTwoChildren + withMoreChildren) / parentsWithChildren.length * 100).toFixed(1);
  console.log(`  Parents with multiple children: ${multiChildPercentage}%\n`);

  // Show parent1 specifically
  const parent1 = parents.find(p => p.username === 'parent1');
  if (parent1) {
    const parent1Links = await prisma.parentStudent.findMany({
      where: { parentUserId: parent1.id },
      include: {
        student: {
          include: { user: { select: { username: true, email: true } } },
        },
      },
    });

    console.log(`👨‍👩‍👧 Parent1 (${parent1.email}) has ${parent1Links.length} child(ren):`);
    parent1Links.forEach((link, i) => {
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
