import { Competitor } from '../models/Competitor.js';
import { searchAmazonProducts } from './serpApiService.js';

const normalizeStringField = (val, fallback) => {
  if (Array.isArray(val)) {
    const joined = val.map(v => String(v ?? '').trim()).filter(Boolean).join(' • ');
    return joined || fallback;
  }
  if (val && typeof val === 'object') {
    return String(val.text || val.raw || val.label || fallback).trim() || fallback;
  }
  const str = String(val ?? '').trim();
  return str || fallback;
};

export const getCompetitorsForProduct = async (productId) => {
  return await Competitor.find({ productId });
};

export const syncMarketplaceCompetitors = async (
  productId,
  currentProduct,
  { apiKey = null, domain = 'amazon.in', selectedAmazonCompetitor = null } = {}
) => {
  // If user explicitly selected an Amazon listing when adding/updating, use that exact product as competitor
  if (selectedAmazonCompetitor && Number(selectedAmazonCompetitor.price) > 0) {
    const doc = {
      userId: currentProduct.userId || null,
      productId,
      sku: currentProduct.sku,
      name: normalizeStringField(selectedAmazonCompetitor.name, currentProduct.name || 'Amazon Listing'),
      marketplace: 'Amazon',
      price: +Number(selectedAmazonCompetitor.price).toFixed(2),
      rating:
        Number(selectedAmazonCompetitor.rating) > 0
          ? +Number(selectedAmazonCompetitor.rating).toFixed(1)
          : 4.3,
      reviews: Number(selectedAmazonCompetitor.reviews) || 0,
      stockStatus: normalizeStringField(selectedAmazonCompetitor.stockStatus, 'In Stock'),
      delivery: normalizeStringField(selectedAmazonCompetitor.delivery, 'Prime Delivery')
    };

    await Competitor.deleteMany({ productId });
    return await Competitor.insertMany([doc]);
  }

  const existingCompetitors = await Competitor.find({ productId });
  const searchQuery = (currentProduct?.name || currentProduct?.sku || '').trim();

  if (searchQuery) {
    try {
      const amazonRes = await searchAmazonProducts({
        query: searchQuery,
        domain: domain || 'amazon.in',
        apiKey,
        page: 1
      });

      const pricedListings = (amazonRes?.results || []).filter(item => Number(item.price) > 0);
      if (pricedListings.length > 0) {
        const bestMatch = pricedListings[0];
        const titleStr = normalizeStringField(bestMatch.title, searchQuery);
        const doc = {
          userId: currentProduct.userId || null,
          productId,
          sku: currentProduct.sku,
          name: titleStr
            ? `${titleStr.slice(0, 52)}${titleStr.length > 52 ? '...' : ''}${bestMatch.asin ? ` (${bestMatch.asin})` : ''}`
            : searchQuery,
          marketplace: 'Amazon',
          price: +Number(bestMatch.price).toFixed(2),
          rating: Number(bestMatch.rating) > 0 ? +Number(bestMatch.rating).toFixed(1) : 4.2,
          reviews: Number(bestMatch.reviews) || 0,
          stockStatus: normalizeStringField(bestMatch.stockStatus, 'In Stock'),
          delivery: normalizeStringField(
            bestMatch.delivery,
            bestMatch.isPrime ? 'Prime (Next Day)' : 'Standard Delivery'
          )
        };

        await Competitor.deleteMany({ productId });
        return await Competitor.insertMany([doc]);
      }
    } catch (err) {
      console.warn(`[MarketSync] Amazon search failed for "${searchQuery}": ${err.message}`);
    }
  }

  if (existingCompetitors && existingCompetitors.length > 0) {
    return existingCompetitors;
  }

  // Fallback baseline only if no existing competitors and Amazon search yielded none
  const fallbackPrice = currentProduct?.currentPrice || 999;
  return await Competitor.insertMany([
    {
      userId: currentProduct.userId || null,
      productId,
      sku: currentProduct.sku,
      name: currentProduct?.name || 'Amazon Listing',
      marketplace: 'Amazon',
      price: +Number(fallbackPrice).toFixed(2),
      rating: currentProduct?.rating || 4.3,
      reviews: currentProduct?.reviewCount || 120,
      stockStatus: 'In Stock',
      delivery: 'Prime (Next Day)'
    }
  ]);
};
