import mongoose from 'mongoose';

export const connectDB = async () => {
  try {
    const conn = await mongoose.connect(process.env.MONGO_URI, {
      serverSelectionTimeoutMS: 5000
    });
    console.log(`[MongoDB] Connected to Atlas Database: ${conn.connection.name} @ ${conn.connection.host}`);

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
