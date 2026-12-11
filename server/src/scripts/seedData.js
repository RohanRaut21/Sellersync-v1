import mongoose from 'mongoose';
import dotenv from 'dotenv';
import { Product } from '../models/Product.js';
import { Competitor } from '../models/Competitor.js';
import { PredictionHistory } from '../models/PredictionHistory.js';
import { User } from '../models/User.js';

dotenv.config();

const SEED_PRODUCTS = [
  {
    sku: "TECH-101",
    name: "Ultra-Clear 4K Web Camera with Dual Microphones",
    category: "Electronics",
    costPrice: 1950,
    currentPrice: 3999,
    stock: 16,
    lowStockThreshold: 25,
    rating: 4.5,
    reviewCount: 428,
    marketplaces: ["Amazon", "Flipkart"],
    salesLast30Days: 142,
    historicalTrend: [
      { day: "Day 1", sales: 4, price: 3999, competitorAvg: 3750 },
      { day: "Day 5", sales: 6, price: 3999, competitorAvg: 3700 },
      { day: "Day 10", sales: 3, price: 4199, competitorAvg: 3680 },
      { day: "Day 15", sales: 5, price: 3999, competitorAvg: 3640 },
      { day: "Day 20", sales: 7, price: 3899, competitorAvg: 3620 },
      { day: "Day 25", sales: 4, price: 3999, competitorAvg: 3600 },
      { day: "Day 30", sales: 5, price: 3999, competitorAvg: 3590 },
    ],
    forecast: {
      predictedDemand7d: 42,
      predictedDemand30d: 175,
      demandChangePercent: "+23%",
      recommendedPrice: 3749,
      confidenceScore: 92,
      projectedMargin: "47%",
      stockRunwayDays: 11,
      pricingRationale: "Lowering your price to ₹3,749 will help you win more sales against ApexTech (₹3,599). Your higher rating (4.5 vs 4.3 stars) lets you charge slightly more while still selling about 23% more units.",
      shapDrivers: [
        { feature: "Competitor is selling cheaper", impact: -7.8, type: "negative", explanation: "ApexTech on Amazon is selling at ₹3,599, which pulls some buyers away" },
        { feature: "Your higher customer rating (4.5★)", impact: +5.4, type: "positive", explanation: "Buyers trust your quality, so you can charge about ₹150 more than cheaper rivals" },
        { feature: "Festival & holiday shopping season", impact: +9.6, type: "positive", explanation: "Electronics sales usually jump during this time of year" },
        { feature: "Low stock remaining (16 left)", impact: -3.2, type: "negative", explanation: "You only have 16 units left, so dropping price too much could sell out too fast" },
        { feature: "Strong positive reviews", impact: +4.1, type: "positive", explanation: "Over 400 positive reviews build buyer confidence" }
      ]
    },
    competitorsList: [
      { name: "ApexTech Store", marketplace: "Amazon", price: 3599, rating: 4.3, stockStatus: "In Stock", delivery: "Prime (Next Day)", reviews: 1240 },
      { name: "ProVision Direct", marketplace: "Flipkart", price: 4199, rating: 4.6, stockStatus: "Low Stock (4 left)", delivery: "2-3 Days", reviews: 810 },
      { name: "GadgetWorld Hub", marketplace: "Meesho", price: 3349, rating: 3.9, stockStatus: "In Stock", delivery: "4-5 Days", reviews: 312 },
    ]
  },
  {
    sku: "FIT-204",
    name: "Resistance Exercise Bands Set (5 Colors)",
    category: "Fitness & Sports",
    costPrice: 550,
    currentPrice: 1599,
    stock: 120,
    lowStockThreshold: 30,
    rating: 4.7,
    reviewCount: 890,
    marketplaces: ["Amazon", "Meesho"],
    salesLast30Days: 285,
    historicalTrend: [
      { day: "Day 1", sales: 8, price: 1599, competitorAvg: 1680 },
      { day: "Day 5", sales: 10, price: 1599, competitorAvg: 1650 },
      { day: "Day 10", sales: 9, price: 1599, competitorAvg: 1700 },
      { day: "Day 15", sales: 11, price: 1599, competitorAvg: 1740 },
      { day: "Day 20", sales: 10, price: 1599, competitorAvg: 1760 },
      { day: "Day 25", sales: 12, price: 1599, competitorAvg: 1780 },
      { day: "Day 30", sales: 9, price: 1599, competitorAvg: 1760 },
    ],
    forecast: {
      predictedDemand7d: 74,
      predictedDemand30d: 310,
      demandChangePercent: "+9%",
      recommendedPrice: 1749,
      confidenceScore: 95,
      projectedMargin: "68%",
      stockRunwayDays: 48,
      pricingRationale: "You are currently selling cheaper than other major sellers (₹1,799 - ₹1,849), even though your rating is higher (4.7 stars). Raising your price to ₹1,749 earns you an extra ₹150 profit per item without hurting sales.",
      shapDrivers: [
        { feature: "Competitors are charging more", impact: +8.2, type: "positive", explanation: "Main competitors on Amazon charge ₹200 to ₹250 more than you" },
        { feature: "Top-rated in this category (4.7★)", impact: +7.5, type: "positive", explanation: "You have the highest rating in this product category" },
        { feature: "Plenty of stock in warehouse", impact: +3.0, type: "positive", explanation: "120 units in stock means no danger of running out soon" },
        { feature: "Cheaper budget options exist", impact: -2.1, type: "negative", explanation: "Basic alternatives on Meesho keep the fair price under ₹1,800" }
      ]
    },
    competitorsList: [
      { name: "FitLife Official", marketplace: "Amazon", price: 1799, rating: 4.4, stockStatus: "In Stock", delivery: "Prime (Next Day)", reviews: 2100 },
      { name: "ActiveGear Direct", marketplace: "Amazon", price: 1849, rating: 4.5, stockStatus: "In Stock", delivery: "Prime (Next Day)", reviews: 1450 },
      { name: "Zenith Fitness", marketplace: "Meesho", price: 1399, rating: 4.1, stockStatus: "In Stock", delivery: "3-4 Days", reviews: 620 },
    ]
  },
  {
    sku: "HOME-309",
    name: "Stainless Steel Insulated Coffee Tumbler 500ml",
    category: "Home & Kitchen",
    costPrice: 740,
    currentPrice: 2249,
    stock: 5,
    lowStockThreshold: 20,
    rating: 4.2,
    reviewCount: 164,
    marketplaces: ["Flipkart", "Amazon"],
    salesLast30Days: 78,
    historicalTrend: [
      { day: "Day 1", sales: 3, price: 2249, competitorAvg: 2050 },
      { day: "Day 5", sales: 2, price: 2249, competitorAvg: 2020 },
      { day: "Day 10", sales: 1, price: 2249, competitorAvg: 1999 },
      { day: "Day 15", sales: 3, price: 2249, competitorAvg: 2040 },
      { day: "Day 20", sales: 2, price: 2249, competitorAvg: 2060 },
      { day: "Day 25", sales: 1, price: 2249, competitorAvg: 2070 },
      { day: "Day 30", sales: 2, price: 2249, competitorAvg: 2050 },
    ],
    forecast: {
      predictedDemand7d: 14,
      predictedDemand30d: 55,
      demandChangePercent: "-30%",
      recommendedPrice: 2099,
      confidenceScore: 89,
      projectedMargin: "65%",
      stockRunwayDays: 2,
      pricingRationale: "Warning: Only 5 items left in stock! While your price is higher than others (₹1,999), order more stock before dropping your price so you don't sell out completely.",
      shapDrivers: [
        { feature: "Your price is higher than others", impact: -8.9, type: "negative", explanation: "Your price is about ₹250 higher than top-selling rival SipCraft" },
        { feature: "Almost sold out (5 items left)", impact: -7.4, type: "negative", explanation: "Running out of stock soon will hurt your search ranking" },
        { feature: "Competitor has slightly higher rating", impact: -4.3, type: "negative", explanation: "Rival has 4.4 stars while you have 4.2 stars" }
      ]
    },
    competitorsList: [
      { name: "SipCraft Essentials", marketplace: "Flipkart", price: 1999, rating: 4.4, stockStatus: "In Stock", delivery: "Standard (2 Days)", reviews: 940 },
      { name: "HydroSteel Co.", marketplace: "Amazon", price: 2149, rating: 4.3, stockStatus: "In Stock", delivery: "Prime (Next Day)", reviews: 680 },
    ]
  },
  {
    sku: "BEAU-415",
    name: "Hydrating Facial Glow Serum 30ml",
    category: "Beauty & Personal Care",
    costPrice: 330,
    currentPrice: 1499,
    stock: 0,
    lowStockThreshold: 15,
    rating: 4.6,
    reviewCount: 520,
    marketplaces: ["Meesho", "Flipkart", "Amazon"],
    salesLast30Days: 210,
    historicalTrend: [
      { day: "Day 1", sales: 8, price: 1499, competitorAvg: 1400 },
      { day: "Day 5", sales: 9, price: 1499, competitorAvg: 1400 },
      { day: "Day 10", sales: 7, price: 1499, competitorAvg: 1390 },
      { day: "Day 15", sales: 6, price: 1499, competitorAvg: 1400 },
      { day: "Day 20", sales: 4, price: 1499, competitorAvg: 1420 },
      { day: "Day 25", sales: 0, price: 1499, competitorAvg: 1420 },
      { day: "Day 30", sales: 0, price: 1499, competitorAvg: 1430 },
    ],
    forecast: {
      predictedDemand7d: 0,
      predictedDemand30d: 220,
      demandChangePercent: "Out of Stock",
      recommendedPrice: 1549,
      confidenceScore: 88,
      projectedMargin: "78%",
      stockRunwayDays: 0,
      pricingRationale: "This item is completely sold out! You are losing an estimated ₹8,800 per day in missed sales. Recommended restock: 250 units at a selling price of ₹1,549.",
      shapDrivers: [
        { feature: "Item is completely sold out", impact: -25.0, type: "negative", explanation: "Zero stock means buyers cannot purchase, pausing your sales" },
        { feature: "Loyal repeat customers (4.6★)", impact: +8.4, type: "positive", explanation: "Buyers like this serum and will buy again once back in stock" },
        { feature: "Competitor increased their price", impact: +3.2, type: "positive", explanation: "PureBotanica raised price to ₹1,599, giving you room to sell at ₹1,549" }
      ]
    },
    competitorsList: [
      { name: "GlowDerm Labs", marketplace: "Flipkart", price: 1449, rating: 4.5, stockStatus: "In Stock", delivery: "Standard (2 Days)", reviews: 1820 },
      { name: "PureBotanica", marketplace: "Amazon", price: 1599, rating: 4.6, stockStatus: "In Stock", delivery: "Prime (Next Day)", reviews: 3100 },
      { name: "DermaBliss", marketplace: "Meesho", price: 1199, rating: 4.0, stockStatus: "In Stock", delivery: "3-5 Days", reviews: 490 },
    ]
  },
  {
    sku: "APP-512",
    name: "Breathable Cotton Sport Socks (Pack of 6)",
    category: "Apparel & Fashion",
    costPrice: 280,
    currentPrice: 1199,
    stock: 85,
    lowStockThreshold: 20,
    rating: 4.4,
    reviewCount: 310,
    marketplaces: ["Amazon", "Flipkart"],
    salesLast30Days: 160,
    historicalTrend: [
      { day: "Day 1", sales: 5, price: 1199, competitorAvg: 1180 },
      { day: "Day 5", sales: 6, price: 1199, competitorAvg: 1180 },
      { day: "Day 10", sales: 5, price: 1199, competitorAvg: 1185 },
      { day: "Day 15", sales: 4, price: 1199, competitorAvg: 1160 },
      { day: "Day 20", sales: 6, price: 1199, competitorAvg: 1170 },
      { day: "Day 25", sales: 5, price: 1199, competitorAvg: 1180 },
      { day: "Day 30", sales: 5, price: 1199, competitorAvg: 1185 },
    ],
    forecast: {
      predictedDemand7d: 40,
      predictedDemand30d: 172,
      demandChangePercent: "+8%",
      recommendedPrice: 1149,
      confidenceScore: 91,
      projectedMargin: "75%",
      stockRunwayDays: 15,
      pricingRationale: "Dropping your price by just ₹50 makes you cheaper than AirWeave (₹1,249) while staying competitive against Amazon's top seller at ₹1,099.",
      shapDrivers: [
        { feature: "Top seller is slightly cheaper", impact: -4.2, type: "negative", explanation: "StrideElite at ₹1,099 currently wins the top seller badge on Amazon" },
        { feature: "Steady daily demand", impact: +5.1, type: "positive", explanation: "Everyday essentials like socks have steady sales year-round" },
        { feature: "Healthy stock level", impact: +2.8, type: "positive", explanation: "85 units gives you enough room to run a small discount without running out" }
      ]
    },
    competitorsList: [
      { name: "StrideElite Apparel", marketplace: "Amazon", price: 1099, rating: 4.3, stockStatus: "In Stock", delivery: "Prime (Next Day)", reviews: 880 },
      { name: "AirWeave Sports", marketplace: "Flipkart", price: 1249, rating: 4.5, stockStatus: "In Stock", delivery: "Standard (2 Days)", reviews: 420 },
    ]
  }
];

async function seedDatabase() {
  try {
    console.log("[Seed] Connecting to MongoDB Atlas...");
    await mongoose.connect(process.env.MONGO_URI, { serverSelectionTimeoutMS: 8000 });
    console.log("[Seed] Connected successfully!");

    // Clear existing data
    await Product.deleteMany({});
    await Competitor.deleteMany({});
    await PredictionHistory.deleteMany({});
    await User.deleteMany({});

    console.log("[Seed] Cleared existing collections.");

    // Create default demo seller user
    const user = await User.create({
      name: "Pro Seller Demo",
      email: "seller@sellersync.ai",
      password: "password123",
      storeName: "Apex Seller Studio",
      connectedMarketplaces: ["Amazon", "Flipkart", "Meesho"]
    });
    console.log(`[Seed] Created demo user: ${user.email}`);

    // Insert products and their competitors
    for (const prodData of SEED_PRODUCTS) {
      const { competitorsList, ...productFields } = prodData;
      const product = await Product.create(productFields);
      console.log(`[Seed] Inserted product: ${product.sku} - ${product.name}`);

      // Insert competitors referencing this product
      if (competitorsList && competitorsList.length > 0) {
        const compDocs = competitorsList.map(c => ({
          ...c,
          productId: product._id,
          sku: product.sku
        }));
        await Competitor.insertMany(compDocs);
      }

      // Insert initial history record
      await PredictionHistory.create({
        productId: product._id,
        productName: product.name,
        sku: product.sku,
        appliedDate: "2026-09-24 18:30",
        oldPrice: product.currentPrice,
        recommendedPrice: product.forecast.recommendedPrice,
        predictedDemand30d: product.forecast.predictedDemand30d,
        status: "Applied",
        primaryDriver: product.forecast.shapDrivers[0]?.explanation || "Competitor Pricing Parity",
        confidence: `${product.forecast.confidenceScore}%`
      });
    }

    console.log("\n[Seed] SUCCESS! Database seeded with 5 products, competitors, and prediction history.");
    process.exit(0);
  } catch (error) {
    console.error("[Seed] Error seeding database:", error.message);
    process.exit(1);
  }
}

seedDatabase();
