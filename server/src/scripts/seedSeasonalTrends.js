import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import mongoose from 'mongoose';
import dotenv from 'dotenv';
import { SeasonalTrend } from '../models/SeasonalTrend.js';
import { buildSeasonalTrendsRecords } from '../data/seasonalTrendsCatalog.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.resolve(__dirname, '../../.env') });

async function seedSeasonalTrends() {
  const records = buildSeasonalTrendsRecords({ marketplace: 'Amazon' });

  // 1. Export static JSON snapshot for ML service
  const staticDataDir = path.resolve(__dirname, '../../../ml-service/data');
  fs.mkdirSync(staticDataDir, { recursive: true });
  const jsonOutputPath = path.join(staticDataDir, 'seasonal_trends.json');
  fs.writeFileSync(jsonOutputPath, JSON.stringify(records, null, 2), 'utf-8');
  console.log(`[Seed] Wrote ${records.length} records to static JSON: ${jsonOutputPath}`);

  // 2. Seed MongoDB Atlas collection
  try {
    console.log('[Seed] Connecting to MongoDB Atlas...');
    await mongoose.connect(process.env.MONGO_URI, { serverSelectionTimeoutMS: 8000 });
    console.log('[Seed] Connected to MongoDB Atlas.');

    await SeasonalTrend.deleteMany({ marketplace: 'Amazon' });
    await SeasonalTrend.insertMany(records, { ordered: true });

    const categoryCount = new Set(records.map(r => r.category)).size;
    console.log(`[Seed] SUCCESS! Seeded ${records.length} brand seasonal trend records across ${categoryCount} Amazon categories.`);
    await mongoose.disconnect();
    process.exit(0);
  } catch (error) {
    console.error('[Seed] MongoDB Error:', error.message);
    process.exit(1);
  }
}

seedSeasonalTrends();
