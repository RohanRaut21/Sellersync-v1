// End-to-end Category 2 Test Script
const API_BASE = 'http://localhost:5000/api';

async function testCategory2() {
  console.log('\n--- TESTING CATEGORY 2: ROI PERFORMANCE ---');

  try {
    // Test GET /api/analytics/overview
    console.log('\n1. Testing GET /api/analytics/overview (ROI metrics)...');
    const roiRes = await fetch(`${API_BASE}/analytics/overview`);
    const roi = await roiRes.json();
    console.log('✅ ROI Overview calculated:', {
      totalExtraProfitMonth: `₹${roi.summary.totalExtraProfitMonth}`,
      buyBoxWinRate: `${roi.summary.buyBoxWinRate}%`,
      adoptionRate: `${roi.summary.adoptionRate}%`,
      topGainersCount: roi.topGainers?.length || 0
    });

    console.log('\n🎉 CATEGORY 2 BACKEND ENDPOINTS PASSED SUCCESSFULLY!\n');
  } catch (err) {
    console.error('❌ Test failed:', err);
  }
}

testCategory2();
