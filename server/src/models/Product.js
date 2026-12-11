import mongoose from 'mongoose';

const shapDriverSchema = new mongoose.Schema({
  feature: { type: String, required: true },
  impact: { type: Number, required: true },
  type: { type: String, enum: ['positive', 'negative'], default: 'positive' },
  explanation: { type: String, required: true }
}, { _id: false });

const forecastSchema = new mongoose.Schema({
  predictedDemand7d: { type: Number, default: 0 },
  predictedDemand30d: { type: Number, default: 0 },
  demandChangePercent: { type: String, default: '0%' },
  recommendedPrice: { type: Number, required: true },
  confidenceScore: { type: Number, default: 90 },
  projectedMargin: { type: String, default: '40%' },
  stockRunwayDays: { type: Number, default: 15 },
  pricingRationale: { type: String, default: '' },
  shapDrivers: [shapDriverSchema]
}, { _id: false });

const productSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
      index: true
    },
    sku: {
      type: String,
      required: true,
      trim: true,
      uppercase: true
    },
    name: {
      type: String,
      required: true,
      trim: true
    },
    brand: {
      type: String,
      trim: true,
      default: ''
    },
    category: {
      type: String,
      default: 'General'
    },
    costPrice: {
      type: Number,
      required: true,
      min: 0
    },
    currentPrice: {
      type: Number,
      required: true,
      min: 0
    },
    stock: {
      type: Number,
      default: 0,
      min: 0
    },
    lowStockThreshold: {
      type: Number,
      default: 20,
      min: 0
    },
    rating: {
      type: Number,
      default: 4.5,
      min: 1,
      max: 5
    },
    reviewCount: {
      type: Number,
      default: 20
    },
    marketplaces: {
      type: [String],
      default: ['Amazon', 'Flipkart']
    },
    salesLast30Days: {
      type: Number,
      default: 0
    },
    historicalTrend: [
      {
        day: String,
        sales: Number,
        price: Number,
        competitorAvg: Number
      }
    ],
    forecast: {
      type: forecastSchema,
      required: true
    },
    lastAnalyzed: {
      type: String,
      default: () => new Date().toISOString().replace('T', ' ').slice(0, 16)
    }
  },
  {
    timestamps: true
  }
);

productSchema.index({ userId: 1, sku: 1 }, { unique: true });

export const Product = mongoose.model('Product', productSchema);
