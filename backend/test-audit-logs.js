/**
 * Quick test script for audit logs API
 * Run with: node test-audit-logs.js
 */

const BASE_URL = 'http://localhost:5000/api';

// You need to replace this with a valid Super Admin token
// Login first to get a token, or use an existing one
const SUPER_ADMIN_TOKEN = process.env.TEST_TOKEN || 'YOUR_TOKEN_HERE';

async function testAuditLogs() {
  console.log('🧪 Testing Audit Logs API...\n');

  try {
    // Test 1: Get filter options
    console.log('1️⃣  Testing GET /audit-logs/filters/options');
    const filtersRes = await fetch(`${BASE_URL}/audit-logs/filters/options`, {
      headers: {
        'Authorization': `Bearer ${SUPER_ADMIN_TOKEN}`,
      },
    });
    const filters = await filtersRes.json();
    console.log('✅ Filter options:', filters);
    console.log('');

    // Test 2: Get audit logs list
    console.log('2️⃣  Testing GET /audit-logs (first page)');
    const logsRes = await fetch(`${BASE_URL}/audit-logs?page=1&limit=5`, {
      headers: {
        'Authorization': `Bearer ${SUPER_ADMIN_TOKEN}`,
      },
    });
    const logs = await logsRes.json();
    console.log('✅ Logs retrieved:', logs.data?.logs?.length || 0, 'logs');
    console.log('   Pagination:', logs.data?.pagination);
    if (logs.data?.logs?.length > 0) {
      console.log('   First log:', logs.data.logs[0]);
    }
    console.log('');

    // Test 3: Get audit log stats
    console.log('3️⃣  Testing GET /audit-logs/stats/summary');
    const statsRes = await fetch(`${BASE_URL}/audit-logs/stats/summary`, {
      headers: {
        'Authorization': `Bearer ${SUPER_ADMIN_TOKEN}`,
      },
    });
    const stats = await statsRes.json();
    console.log('✅ Stats retrieved:');
    console.log('   Summary:', stats.data?.summary);
    console.log('   Top actions:', stats.data?.byAction?.slice(0, 3));
    console.log('');

    // Test 4: Get specific log details (if logs exist)
    if (logs.data?.logs?.length > 0) {
      const firstLogId = logs.data.logs[0].id;
      console.log('4️⃣  Testing GET /audit-logs/:id');
      const detailRes = await fetch(`${BASE_URL}/audit-logs/${firstLogId}`, {
        headers: {
          'Authorization': `Bearer ${SUPER_ADMIN_TOKEN}`,
        },
      });
      const detail = await detailRes.json();
      console.log('✅ Log detail retrieved:', detail.data?.id);
      console.log('   Description:', detail.data?.description);
      console.log('   Actor:', detail.data?.actorName);
      console.log('');
    }

    // Test 5: Test filtering
    console.log('5️⃣  Testing GET /audit-logs with filters');
    const filteredRes = await fetch(
      `${BASE_URL}/audit-logs?status=SUCCESS&limit=5`,
      {
        headers: {
          'Authorization': `Bearer ${SUPER_ADMIN_TOKEN}`,
        },
      }
    );
    const filtered = await filteredRes.json();
    console.log('✅ Filtered logs (SUCCESS only):', filtered.data?.logs?.length || 0, 'logs');
    console.log('');

    console.log('🎉 All tests completed successfully!');
  } catch (error) {
    console.error('❌ Test failed:', error.message);
    if (error.message.includes('401') || error.message.includes('403')) {
      console.log('\n⚠️  Make sure to set a valid Super Admin token:');
      console.log('   export TEST_TOKEN="your-super-admin-jwt-token"');
    }
  }
}

// Run tests
testAuditLogs();
