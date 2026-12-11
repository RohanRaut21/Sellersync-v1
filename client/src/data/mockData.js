export const INITIAL_PRODUCTS = [
  {
    id: "prod-1",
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
    lastAnalyzed: "2026-09-24 18:30",
    competitors: [
      { id: "comp-1-1", name: "ApexTech Store", marketplace: "Amazon", price: 3599, rating: 4.3, stockStatus: "In Stock", delivery: "Next Day", reviews: 1240 },
      { id: "comp-1-2", name: "ProVision Direct", marketplace: "Flipkart", price: 4199, rating: 4.6, stockStatus: "Low Stock (4 left)", delivery: "2-3 Days", reviews: 810 },
      { id: "comp-1-3", name: "GadgetWorld Hub", marketplace: "Meesho", price: 3349, rating: 3.9, stockStatus: "In Stock", delivery: "4-5 Days", reviews: 312 },
    ],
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
    }
  },
  {
    id: "prod-2",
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
    lastAnalyzed: "2026-09-24 19:15",
    competitors: [
      { id: "comp-2-1", name: "FitLife Official", marketplace: "Amazon", price: 1799, rating: 4.4, stockStatus: "In Stock", delivery: "Next Day", reviews: 2100 },
      { id: "comp-2-2", name: "ActiveGear Direct", marketplace: "Amazon", price: 1849, rating: 4.5, stockStatus: "In Stock", delivery: "Next Day", reviews: 1450 },
      { id: "comp-2-3", name: "Zenith Fitness", marketplace: "Meesho", price: 1399, rating: 4.1, stockStatus: "In Stock", delivery: "3-4 Days", reviews: 620 },
    ],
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
    }
  },
  {
    id: "prod-3",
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
    lastAnalyzed: "2026-09-24 16:40",
    competitors: [
      { id: "comp-3-1", name: "SipCraft Essentials", marketplace: "Flipkart", price: 1999, rating: 4.4, stockStatus: "In Stock", delivery: "2 Days", reviews: 940 },
      { id: "comp-3-2", name: "HydroSteel Co.", marketplace: "Amazon", price: 2149, rating: 4.3, stockStatus: "In Stock", delivery: "Next Day", reviews: 680 },
    ],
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
    }
  },
  {
    id: "prod-4",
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
    lastAnalyzed: "2026-09-24 14:10",
    competitors: [
      { id: "comp-4-1", name: "GlowDerm Labs", marketplace: "Flipkart", price: 1449, rating: 4.5, stockStatus: "In Stock", delivery: "2 Days", reviews: 1820 },
      { id: "comp-4-2", name: "PureBotanica", marketplace: "Amazon", price: 1599, rating: 4.6, stockStatus: "In Stock", delivery: "Next Day", reviews: 3100 },
      { id: "comp-4-3", name: "DermaBliss", marketplace: "Meesho", price: 1199, rating: 4.0, stockStatus: "In Stock", delivery: "3-5 Days", reviews: 490 },
    ],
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
    }
  },
  {
    id: "prod-5",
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
    lastAnalyzed: "2026-09-24 17:05",
    competitors: [
      { id: "comp-5-1", name: "StrideElite Apparel", marketplace: "Amazon", price: 1099, rating: 4.3, stockStatus: "In Stock", delivery: "Next Day", reviews: 880 },
      { id: "comp-5-2", name: "AirWeave Sports", marketplace: "Flipkart", price: 1249, rating: 4.5, stockStatus: "In Stock", delivery: "2 Days", reviews: 420 },
    ],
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
    }
  }
];

export const INITIAL_PREDICTION_HISTORY = [
  {
    id: "hist-101",
    productId: "prod-1",
    productName: "Ultra-Clear 4K Web Camera with Dual Microphones",
    sku: "TECH-101",
    appliedDate: "2026-09-24 18:30",
    oldPrice: 3999,
    recommendedPrice: 3749,
    predictedDemand30d: 175,
    status: "Pending Review",
    primaryDriver: "Competitor is selling cheaper (ApexTech ₹3,599)",
    confidence: "92%"
  },
  {
    id: "hist-102",
    productId: "prod-2",
    productName: "Resistance Exercise Bands Set (5 Colors)",
    sku: "FIT-204",
    appliedDate: "2026-09-22 11:20",
    oldPrice: 1499,
    recommendedPrice: 1599,
    predictedDemand30d: 290,
    status: "Applied",
    primaryDriver: "Higher customer rating (4.7★ vs 4.4★)",
    confidence: "96%"
  },
  {
    id: "hist-103",
    productId: "prod-5",
    productName: "Breathable Cotton Sport Socks (Pack of 6)",
    sku: "APP-512",
    appliedDate: "2026-09-20 09:15",
    oldPrice: 1299,
    recommendedPrice: 1199,
    predictedDemand30d: 160,
    status: "Applied",
    primaryDriver: "Slight price discount to sell more units",
    confidence: "90%"
  }
];
