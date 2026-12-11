import mongoose from 'mongoose';

const monthlyIndicesSchema = new mongoose.Schema(
  {
    jan: { type: Number, required: true },
    feb: { type: Number, required: true },
    mar: { type: Number, required: true },
    apr: { type: Number, required: true },
    may: { type: Number, required: true },
    jun: { type: Number, required: true },
    jul: { type: Number, required: true },
    aug: { type: Number, required: true },
    sep: { type: Number, required: true },
    oct: { type: Number, required: true },
    nov: { type: Number, required: true },
    dec: { type: Number, required: true }
  },
  { _id: false }
);

const seasonalTrendSchema = new mongoose.Schema(
  {
    category: {
      type: String,
      required: true,
      trim: true,
      index: true
    },
    marketplace: {
      type: String,
      required: true,
      trim: true,
      default: 'Amazon',
      index: true
    },
    brandName: {
      type: String,
      required: true,
      trim: true,
      index: true
    },
    brandPopularityTier: {
      type: String,
      enum: ['Flagship', 'Popular', 'Emerging', 'Generic'],
      required: true
    },
    brandPopularityScore: {
      type: Number,
      required: true,
      min: 0.5,
      max: 2.0
    },
    seasonalTrendIndex: {
      type: Number,
      required: true,
      min: 0.5,
      max: 2.5
    },
    monthlyIndices: {
      type: monthlyIndicesSchema,
      required: true
    }
  },
  {
    timestamps: true
  }
);

seasonalTrendSchema.index({ category: 1, marketplace: 1, brandName: 1 }, { unique: true });

export const SeasonalTrend = mongoose.model('SeasonalTrend', seasonalTrendSchema);
