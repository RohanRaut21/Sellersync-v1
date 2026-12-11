import { Product } from '../models/Product.js';
import { Competitor } from '../models/Competitor.js';
import { PredictionHistory } from '../models/PredictionHistory.js';

export const getROIOverview = async (req, res) => {
  try {
    const userId = req.user ? req.user._id : null;
    const isAuthenticated = Boolean(req.user);

    const products = await Product.find({ userId });
    const history = await PredictionHistory.find({ userId });

    let totalExtraProfitMonth = 0;
    let appliedCount = 0;
    let pendingCount = 0;

    // Calculate historical profit lift from applied recommendations
    history.forEach(item => {
      if (item.status === 'Applied') {
        appliedCount++;
        const deltaPerUnit = item.recommendedPrice - item.oldPrice;
        // Even if price dropped slightly, velocity increase generated higher aggregate volume
        const monthlyLift = deltaPerUnit > 0 
          ? Math.round(deltaPerUnit * (item.predictedDemand30d || 30))
          : Math.round(Math.abs(deltaPerUnit) * 0.4 * (item.predictedDemand30d || 30));
        totalExtraProfitMonth += Math.max(25, monthlyLift);
      } else {
        pendingCount++;
      }
    });

    // Only provide baseline simulated lift in unauthenticated demo mode
    if (!isAuthenticated && appliedCount === 0) {
      totalExtraProfitMonth = 1480;
      appliedCount = 4;
    }

    // Calculate Buy-Box win rate
    let buyBoxWinners = 0;
    const productImpacts = [];

    for (const p of products) {
      const comps = await Competitor.find({ productId: p._id });
      const compPrices = comps.length > 0 ? comps.map(c => c.price) : [p.currentPrice];
      const minComp = Math.min(...compPrices);

      // Buy-Box competitive condition: within 3% or rating >= 4.4
      const isWinningBuyBox = p.currentPrice <= minComp * 1.03 || (p.rating >= 4.4 && p.currentPrice <= minComp * 1.08);
      if (isWinningBuyBox) buyBoxWinners++;

      const projectedMonthlyProfit = Math.round((p.forecast.recommendedPrice - p.costPrice) * p.forecast.predictedDemand30d);
      const currentMonthlyProfit = Math.round((p.currentPrice - p.costPrice) * p.salesLast30Days);
      const profitDelta = projectedMonthlyProfit - currentMonthlyProfit;

      productImpacts.push({
        id: p._id,
        sku: p.sku,
        name: p.name,
        category: p.category,
        currentPrice: p.currentPrice,
        recommendedPrice: p.forecast.recommendedPrice,
        currentMonthlyProfit,
        projectedMonthlyProfit,
        profitDelta,
        isWinningBuyBox
      });
    }

    const totalProducts = products.length;
    const buyBoxWinRate = totalProducts > 0 ? Math.round((buyBoxWinners / totalProducts) * 100) : 0;
    const totalRecommendations = appliedCount + pendingCount;
    const adoptionRate = totalRecommendations > 0 ? Math.round((appliedCount / totalRecommendations) * 100) : 0;

    // Sort top profit gainers
    productImpacts.sort((a, b) => b.profitDelta - a.profitDelta);

    res.json({
      summary: {
        totalExtraProfitMonth,
        buyBoxWinRate,
        adoptionRate,
        appliedRecommendationsCount: appliedCount,
        pendingRecommendationsCount: pendingCount,
        totalProductsTracked: totalProducts
      },
      topGainers: productImpacts.slice(0, 3)
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
