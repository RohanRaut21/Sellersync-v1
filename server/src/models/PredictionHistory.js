import mongoose from 'mongoose';

const predictionHistorySchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
      index: true
    },
    productId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Product',
      required: true
    },
    productName: {
      type: String,
      required: true
    },
    sku: {
      type: String,
      required: true
    },
    appliedDate: {
      type: String,
      default: () => new Date().toISOString().replace('T', ' ').slice(0, 16)
    },
    oldPrice: {
      type: Number,
      required: true
    },
    recommendedPrice: {
      type: Number,
      required: true
    },
    predictedDemand30d: {
      type: Number,
      default: 0
    },
    status: {
      type: String,
      enum: ['Applied', 'Pending Review', 'Ignored'],
      default: 'Pending Review'
    },
    primaryDriver: {
      type: String,
      default: 'Optimal Market Parity'
    },
    confidence: {
      type: String,
      default: '92%'
    }
  },
  {
    timestamps: true
  }
);

export const PredictionHistory = mongoose.model('PredictionHistory', predictionHistorySchema);
