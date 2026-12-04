const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function main() {
  console.log('🔧 Fixing Parent-Student Links...\n');

  // Get all parents and students (sorted by ID to maintain creation order)
  const parents = await prisma.user.findMany({
    where: { role: 'PARENT' },
    orderBy: { createdAt: 'asc' },
  });

  const students = await prisma.user.findMany({
    where: { role: 'STUDENT' },
    include: { student: true },
    orderBy: { createdAt: 'asc' }, // Sort by creation order, not username
  });

  console.log(`Found ${parents.length} parents and ${students.length} students\n`);

  if (students.length !== 1200 || parents.length !== 720) {
    console.log('❌ Expected 720 parents and 1200 students');
    return;
  }

  // Clear existing links
  console.log('Clearing existing parent-student links...');
  await prisma.parentStudent.deleteMany({});
  console.log('✅ Cleared\n');

  // NEW CORRECT LOGIC:
  // 720 parents total
  // 1200 students total
  // Goal: 40% of parents have multiple children (2 each)
  // 
  // 40% of 720 = 288 parents with 2 children = 576 students
  // 60% of 720 = 432 parents with 1 child = 432 students
  // Total: 576 + 432 = 1008 students (but we have 1200!)
  //
  // Let me recalculate:
  // If 40% of parents have 2 children:
  // 288 parents × 2 children = 576 students
  // 432 parents × 1 child = 432 students
  // Total = 1008 students (not enough!)
  //
  // BETTER APPROACH:
  // We have 1200 students and 720 parents
  // Let's make it so 240 parents have 2 children each = 480 students
  // And 480 parents have 1.5 children on average = 720 students
  //
  // SIMPLEST CORRECT APPROACH:
  // First 720 students: 1 student per parent (uses all 720 parents once)
  // Next 480 students: Assign 2 students to each of the first 240 parents
  // Result: 240 parents with 2 children, 480 parents with 1 child
  // Percentage with multiple: 240/720 = 33.3%
  //
  // TO GET EXACTLY 40%:
  // 40% of 720 = 288 parents should have 2 children
  // 288 parents × 2 = 576 students
  // 60% of 720 = 432 parents with 1 child = 432 students  
  // Total = 1008 students (we have extra 192 students)
  // Let's distribute the extra 192 among the 288 multi-child parents
  // That means some will have 3 children
  //
  // FINAL CORRECT DISTRIBUTION:
  // 432 parents with 1 child = 432 students (60%)
  // 288 parents with 2+ children = 768 students (40%)
  //   - Let's say 192 have 3 children = 576 students
  //   - And 96 have 2 children = 192 students
  // Total: 432 + 576 + 192 = 1200 ✓

  console.log('Creating parent-student links with CORRECT distribution...\n');
  console.log('Target: 40% of parents (288) have multiple children\n');

  let studentIndex = 0;

  // Group 1: 432 parents with 1 child each (60%)
  console.log('Step 1: Assigning 432 students to 432 parents (1 child each)...');
  for (let parentIdx = 0; parentIdx < 432; parentIdx++) {
    const parent = parents[parentIdx];
    const student = students[studentIndex];
    
    await prisma.parentStudent.create({
      data: {
        parentUserId: parent.id,
        studentId: student.student.id,
      },
    });

    await prisma.student.update({
      where: { id: student.student.id },
      data: {
        parentName: `${parent.firstName} ${parent.lastName}`,
        parentEmail: parent.email,
      },
    });

    studentIndex++;
  }
  console.log(`✅ ${studentIndex} students linked\n`);

  // Group 2: 192 parents with 3 children each (768 students)
  console.log('Step 2: Assigning 768 students to 192 parents (3 children each)...');
  for (let parentIdx = 432; parentIdx < 432 + 192; parentIdx++) {
    const parent = parents[parentIdx];
    
    // Give this parent 3 children
    for (let childNum = 0; childNum < 3; childNum++) {
      const student = students[studentIndex];
      
      await prisma.parentStudent.create({
        data: {
          parentUserId: parent.id,
          studentId: student.student.id,
        },
      });

      await prisma.student.update({
        where: { id: student.student.id },
        data: {
          parentName: `${parent.firstName} ${parent.lastName}`,
          parentEmail: parent.email,
        },
      });

      studentIndex++;
    }

    if ((parentIdx - 431) % 50 === 0) {
      console.log(`  Progress: ${studentIndex}/1200 students linked...`);
    }
  }
  console.log(`✅ ${studentIndex} students linked\n`);

  // Group 3: 96 parents with 2 children each (192 students)
  console.log('Step 3: Assigning 192 students to 96 parents (2 children each)...');
  for (let parentIdx = 432 + 192; parentIdx < 432 + 192 + 96; parentIdx++) {
    const parent = parents[parentIdx];
    
    // Give this parent 2 children
    for (let childNum = 0; childNum < 2; childNum++) {
      const student = students[studentIndex];
      
      await prisma.parentStudent.create({
        data: {
          parentUserId: parent.id,
          studentId: student.student.id,
        },
      });

      await prisma.student.update({
        where: { id: student.student.id },
        data: {
          parentName: `${parent.firstName} ${parent.lastName}`,
          parentEmail: parent.email,
        },
      });

      studentIndex++;
    }
  }
  console.log(`✅ ${studentIndex} students linked\n`);

  console.log('═'.repeat(60));
  console.log('✅ ALL PARENT-STUDENT LINKS CREATED!');
  console.log('═'.repeat(60));

  // Show statistics
  const parentsWithChildren = await prisma.parentStudent.groupBy({
    by: ['parentUserId'],
    _count: { studentId: true },
    orderBy: { _count: { studentId: 'desc' } },
  });

  const withOneChild = parentsWithChildren.filter(p => p._count.studentId === 1).length;
  const withTwoChildren = parentsWithChildren.filter(p => p._count.studentId === 2).length;
  const withThreeChildren = parentsWithChildren.filter(p => p._count.studentId === 3).length;
  const withMoreChildren = parentsWithChildren.filter(p => p._count.studentId > 3).length;

  console.log('\n📊 Final Statistics:');
  console.log(`  Parents with 1 child: ${withOneChild} (${(withOneChild/720*100).toFixed(1)}%)`);
  console.log(`  Parents with 2 children: ${withTwoChildren} (${(withTwoChildren/720*100).toFixed(1)}%)`);
  console.log(`  Parents with 3 children: ${withThreeChildren} (${(withThreeChildren/720*100).toFixed(1)}%)`);
  if (withMoreChildren > 0) {
    console.log(`  Parents with 4+ children: ${withMoreChildren} (${(withMoreChildren/720*100).toFixed(1)}%)`);
  }
  console.log(`  Total parents linked: ${parentsWithChildren.length}/720`);
  
  const multiChildCount = withTwoChildren + withThreeChildren + withMoreChildren;
  const multiChildPercentage = (multiChildCount / 720 * 100).toFixed(1);
  console.log(`\n  ✅ Parents with multiple children: ${multiChildCount} (${multiChildPercentage}%)`);
  console.log(`  🎯 Target was 40% (288 parents) - Achieved: ${multiChildPercentage}%\n`);

  // Show some examples
  const multiChildParents = await prisma.user.findMany({
    where: {
      role: 'PARENT',
      parentLinks: {
        some: {},
      },
    },
    include: {
      parentLinks: {
        include: {
          student: {
            include: {
              user: true,
            },
          },
        },
      },
    },
    take: 5,
  });

  console.log('👨‍👩‍👧‍👦 Sample Parents with Multiple Children:\n');
  let count = 0;
  for (const parent of multiChildParents) {
    if (parent.parentLinks.length > 1 && count < 3) {
      console.log(`${parent.username} (${parent.email}) has ${parent.parentLinks.length} children:`);
      parent.parentLinks.forEach((link, i) => {
        console.log(`  ${i + 1}. ${link.student.user.username} - ${link.student.user.email}`);
      });
      console.log('');
      count++;
    }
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
