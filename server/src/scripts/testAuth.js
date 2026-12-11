import axios from 'axios';

async function testAuth() {
  console.log("1. Testing Login with seeded demo credentials (seller@sellersync.ai / password123)...");
  try {
    const loginRes = await axios.post('http://localhost:5000/api/auth/login', {
      email: 'seller@sellersync.ai',
      password: 'password123'
    });
    console.log("   LOGIN SUCCESS!");
    console.log("   Logged in as:", loginRes.data.name, `(${loginRes.data.email})`);
    console.log("   Store Name:", loginRes.data.storeName);
    console.log("   Token received:", loginRes.data.token?.slice(0, 25) + "...");
  } catch (err) {
    console.error("   LOGIN FAILED:", err.response?.data?.message || err.message);
  }

  const testEmail = `new_seller_${Date.now()}@example.com`;
  console.log(`\n2. Testing Registration with new user (${testEmail})...`);
  try {
    const regRes = await axios.post('http://localhost:5000/api/auth/register', {
      name: 'Priya Patel',
      email: testEmail,
      password: 'mypassword123',
      storeName: 'Priya Fashion Hub',
      connectedMarketplaces: ['Amazon', 'Flipkart', 'Meesho']
    });
    console.log("   REGISTRATION SUCCESS!");
    console.log("   Registered as:", regRes.data.name, `(${regRes.data.email})`);
    console.log("   Store Name:", regRes.data.storeName);
    console.log("   Marketplaces:", regRes.data.connectedMarketplaces.join(', '));
  } catch (err) {
    console.error("   REGISTRATION FAILED:", err.response?.data?.message || err.message);
  }
}

testAuth();
