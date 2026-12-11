import { Competitor } from '../models/Competitor.js';

export const getCompetitorsForProduct = async (productId) => {
  return await Competitor.find({ productId });
};

export const syncMarketplaceCompetitors = async (productId, currentProduct) => {
  let competitors = await Competitor.find({ productId });

  if (!competitors || competitors.length === 0) {
    // If none exist, seed default competitors for this product
    const defaultRivals = [
      {
        userId: currentProduct.userId || null,
        productId,
        sku: currentProduct.sku,
        name: "Market Leader Store",
        marketplace: "Amazon",
        price: +(currentProduct.currentPrice * 0.94).toFixed(2),
        rating: 4.4,
        reviews: 820,
        stockStatus: "In Stock",
        delivery: "Prime (Next Day)"
      },
      {
        userId: currentProduct.userId || null,
        productId,
        sku: currentProduct.sku,
        name: "Direct Retail Hub",
        marketplace: "Flipkart",
        price: +(currentProduct.currentPrice * 1.04).toFixed(2),
        rating: 4.2,
        reviews: 340,
        stockStatus: "In Stock",
        delivery: "Standard (2 Days)"
      },
      {
        userId: currentProduct.userId || null,
        productId,
        sku: currentProduct.sku,
        name: "Value SuperMart",
        marketplace: "Meesho",
        price: +(currentProduct.currentPrice * 0.88).toFixed(2),
        rating: 3.9,
        reviews: 210,
        stockStatus: "In Stock",
        delivery: "3-4 Days"
      }
    ];

    return await Competitor.insertMany(defaultRivals);
  }

  // Simulate market drift (competitors adjusting prices by small realistic margins)
  for (const comp of competitors) {
    const drift = (Math.random() - 0.48) * 1.2;
    comp.price = +(Math.max(currentProduct.costPrice * 1.1, comp.price + drift)).toFixed(2);
    await comp.save();
  }

  return competitors;
};
