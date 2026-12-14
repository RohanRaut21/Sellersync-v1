import mongoose from 'mongoose';
import { ENV_PATH } from './env.js';

export const getDatabaseStatus = () => {
  const states = {
    0: 'Disconnected',
    1: 'MongoDB Atlas Connected',
    2: 'Connecting',
    3: 'Disconnecting'
  };
  return states[mongoose.connection.readyState] || 'Unknown';
};

export const connectDB = async () => {
  const uri = process.env.MONGO_URI?.trim();
  if (!uri) {
    console.error(`[MongoDB] MONGO_URI is missing. Configure it in ${ENV_PATH}`);
    process.exit(1);
  }

  try {
    const conn = await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 10000,
      family: 4
    });
    console.log(`[MongoDB] Connected to Atlas Database: ${conn.connection.name} @ ${conn.connection.host}`);

    mongoose.connection.on('error', (err) => {
      console.error(`[MongoDB] Runtime connection error: ${err.message}`);
    });
    mongoose.connection.on('disconnected', () => {
      console.warn('[MongoDB] Connection lost. Mongoose will attempt to reconnect...');
    });
    mongoose.connection.on('reconnected', () => {
      console.log('[MongoDB] Reconnected to Atlas Database.');
    });

    // Drop legacy global unique index on products.sku if present so SKUs are unique per user
    try {
      const productCollection = mongoose.connection.collection('products');
      const indexes = await productCollection.indexes();
      if (indexes.some((idx) => idx.name === 'sku_1')) {
        await productCollection.dropIndex('sku_1');
        console.log('[MongoDB] Dropped legacy global sku_1 index');
      }
    } catch (indexErr) {
      // Collection may not exist yet; safe to ignore
    }
  } catch (error) {
    console.error(`[MongoDB] Connection error: ${error.message}`);
    process.exit(1);
  }
};
