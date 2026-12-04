const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function main() {
  console.log('📊 Checking Parent-Student Link Statistics...\n');

  const totalLinks = await prisma.parentStudent.count();
  console.log(`Total parent-student links: ${totalLinks}/1200\n`);

  const parentsWithChildren = await prisma.parentStudent.groupBy({
    by: ['parentUserId'],
    _count: { studentId: true },
    orderBy: { _count: { studentId: 'desc' } },
  });

  const withOneChild = parentsWithChildren.filter(p => p._count.studentId === 1).length;
  const withTwoChildren = parentsWithChildren.filter(p => p._count.studentId === 2).length;
  const withThreeChildren = parentsWithChildren.filter(p => p._count.studentId === 3).length;
  const withMoreChildren = parentsWithChildren.filter(p => p._count.studentId > 3).length;

  console.log('Distribution:');
  console.log(`  Parents with 1 child: ${withOneChild} (${(withOneChild/720*100).toFixed(1)}%)`);
  console.log(`  Parents with 2 children: ${withTwoChildren} (${(withTwoChildren/720*100).toFixed(1)}%)`);
  console.log(`  Parents with 3 children: ${withThreeChildren} (${(withThreeChildren/720*100).toFixed(1)}%)`);
  if (withMoreChildren > 0) {
    console.log(`  Parents with 4+ children: ${withMoreChildren}`);
  }
  console.log(`  Total parents with children: ${parentsWithChildren.length}/720`);
  
  const multiChildCount = withTwoChildren + withThreeChildren + withMoreChildren;
  const multiChildPercentage = (multiChildCount / parentsWithChildren.length * 100).toFixed(1);
  console.log(`\n✅ Parents with multiple children: ${multiChildCount} (${multiChildPercentage}%)`);
  console.log(`🎯 Target: 40% (288 parents)\n`);

  if (totalLinks < 1200) {
    console.log(`⚠️  Still need to link ${1200 - totalLinks} more students`);
    console.log('Run: node fix-parent-links.cjs again to continue\n');
  } else {
    console.log('✅ All students are linked!\n');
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
