import mongoose from 'mongoose';

const competitorSchema = new mongoose.Schema(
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
    sku: {
      type: String,
      required: true
    },
    name: {
      type: String,
      required: true
    },
    marketplace: {
      type: String,
      enum: ['Amazon', 'Flipkart', 'Meesho', 'Other'],
      required: true
    },
    price: {
      type: Number,
      required: true,
      min: 0
    },
    rating: {
      type: Number,
      default: 4.2
    },
    reviews: {
      type: Number,
      default: 100
    },
    stockStatus: {
      type: String,
      default: 'In Stock'
    },
    delivery: {
      type: String,
      default: 'Standard (2-3 Days)'
    }
  },
  {
    timestamps: true
  }
);

export const Competitor = mongoose.model('Competitor', competitorSchema);
