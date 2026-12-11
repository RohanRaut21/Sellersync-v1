import axios from 'axios';

async function testCategory1() {
  console.log("--- TESTING CATEGORY 1 BACKEND ENDPOINTS ---");

  // 1. Critical Alerts
  console.log("\n1. Testing GET /api/products/alerts...");
  try {
    const alertRes = await axios.get('http://localhost:5000/api/products/alerts');
    console.log("   Alerts fetched:", alertRes.data.summary);
    console.log("   First alert preview:", alertRes.data.alerts[0]?.title);
  } catch (err) {
    console.error("   Alerts failed:", err.message);
  }

  // 2. Export CSV
  console.log("\n2. Testing GET /api/products/export...");
  try {
    const exportRes = await axios.get('http://localhost:5000/api/products/export');
    console.log("   CSV Export status:", exportRes.status);
    console.log("   CSV preview (first 2 lines):\n" + exportRes.data.split('\n').slice(0, 2).join('\n'));
  } catch (err) {
    console.error("   CSV Export failed:", err.message);
  }

  // 3. Price Simulation
  console.log("\n3. Testing POST /api/forecast/simulate...");
  try {
    // Get first product
    const prodsRes = await axios.get('http://localhost:5000/api/products');
    const firstProd = prodsRes.data[0];
    const testCandidatePrice = firstProd.currentPrice * 1.1; // 10% higher

    const simRes = await axios.post('http://localhost:5000/api/forecast/simulate', {
      productId: firstProd.id || firstProd._id,
      candidatePrice: testCandidatePrice
    });
    console.log("   Simulation for:", firstProd.name);
    console.log(`   Current: ₹${firstProd.currentPrice} -> Candidate: ₹${testCandidatePrice.toFixed(2)}`);
    console.log(`   Simulated 30d Units: ${simRes.data.simulatedDemand30d}`);
    console.log(`   Simulated Profit: ₹${simRes.data.simulatedProfit} (Delta: ${simRes.data.profitDelta >= 0 ? '+' : ''}₹${simRes.data.profitDelta})`);
  } catch (err) {
    console.error("   Simulation failed:", err.message);
  }

  // 4. Bulk Import
  console.log("\n4. Testing POST /api/products/bulk-import (CSV data)...");
  try {
    const sampleCsv = `SKU,Product Name,Category,Cost Price,Current Price,Stock,Threshold
BULK-TEST-01,Heavy Duty Gym Dumbbell 10kg,Fitness & Sports,18.00,39.99,35,15
BULK-TEST-02,Ceramic Pour-Over Coffee Dripper,Home & Kitchen,6.50,19.99,60,20`;

    const importRes = await axios.post('http://localhost:5000/api/products/bulk-import', {
      csvData: sampleCsv
    });
    console.log("   Bulk Import success:", importRes.data.message);
  } catch (err) {
    console.error("   Bulk Import failed:", err.message);
  }
}

testCategory1();
