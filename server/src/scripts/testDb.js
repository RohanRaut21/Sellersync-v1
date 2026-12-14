import '../config/env.js';
import mongoose from 'mongoose';
import { ENV_PATH } from '../config/env.js';

async function testConnection() {
  const uri = process.env.MONGO_URI?.trim();
  if (!uri) {
    console.error(`FAILED: MONGO_URI is missing in ${ENV_PATH}`);
    process.exit(1);
  }

  console.log(`Testing MongoDB connection from ${ENV_PATH}...`);
  try {
    const conn = await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 10000,
      family: 4
    });
    console.log(`SUCCESS: Connected to MongoDB Atlas database "${conn.connection.name}" @ ${conn.connection.host}`);
    await mongoose.disconnect();
    process.exit(0);
  } catch (err) {
    console.error(`FAILED: ${err.message}`);
    process.exit(1);
  }
}

testConnection();
