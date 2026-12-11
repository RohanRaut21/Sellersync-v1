import mongoose from 'mongoose';
import dotenv from 'dotenv';
dotenv.config();

const uris = [
  { name: "Exact provided URI", uri: process.env.MONGO_URI },
  { name: "With encoded > (%3E)", uri: process.env.MONGO_URI?.replace('user2110>', 'user2110%3E') },
  { name: "Without trailing >", uri: process.env.MONGO_URI?.replace('user2110>', 'user2110') }
];

async function testConnections() {
  for (const item of uris) {
    console.log(`\nTesting: ${item.name}...`);
    try {
      await mongoose.connect(item.uri, { serverSelectionTimeoutMS: 5000 });
      console.log(` SUCCESS: Connected to MongoDB Atlas with ${item.name}!`);
      await mongoose.disconnect();
      return item.uri;
    } catch (err) {
      console.log(` FAILED for ${item.name}: ${err.message}`);
    }
  }
}

testConnections().then(workingUri => {
  if (workingUri) {
    console.log(`\n=> Recommended working URI: ${workingUri}`);
  } else {
    console.log("\n=> None of the Atlas variants succeeded. Will check network/whitelist or fallback.");
  }
  process.exit(0);
});
