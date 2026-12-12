import mongoose from 'mongoose';
import { Product } from '../models/Product.js';
import { Competitor } from '../models/Competitor.js';
import { PredictionHistory } from '../models/PredictionHistory.js';
import { runDemandAndPricingEngine } from '../services/mlServiceClient.js';
import { syncMarketplaceCompetitors } from '../services/marketDataService.js';

const formatCompetitor = (c) => ({
  id: c._id.toString(),
  name: c.name,
  marketplace: c.marketplace,
  price: c.price,
  rating: c.rating,
  stockStatus: c.stockStatus,
  delivery: c.delivery,
  reviews: c.reviews
});

const groupCompetitorsByProductId = (competitors) => {
  const map = new Map();
  for (const c of competitors) {
    const key = c.productId.toString();
    if (!map.has(key)) map.set(key, []);
    map.get(key).push(c);
  }
  return map;
};

export const getProducts = async (req, res) => {
  try {
    const { category, search, status, sortBy = 'updatedAt', order = 'desc' } = req.query;
    const userId = req.user ? req.user._id : null;
    let query = { userId };

    if (category && category !== 'ALL') {
      query.category = category;
    }

    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { sku: { $regex: search, $options: 'i' } }
      ];
    }

    if (status === 'OUT_OF_STOCK') {
      query.stock = 0;
    } else if (status === 'LOW_STOCK') {
      query.$expr = { $and: [{ $gt: ['$stock', 0] }, { $lte: ['$stock', '$lowStockThreshold'] }] };
    } else if (status === 'IN_STOCK') {
      query.$expr = { $gt: ['$stock', '$lowStockThreshold'] };
    }

    const allowedSortFields = new Set(['updatedAt', 'createdAt', 'name', 'sku', 'stock', 'costPrice', 'currentPrice']);
    const sortField = allowedSortFields.has(sortBy) ? sortBy : 'updatedAt';
    const sortDir = order === 'asc' ? 1 : -1;

    const products = await Product.find(query).sort({ [sortField]: sortDir }).lean();

    const productIds = products.map(p => p._id);
    const allCompetitors = productIds.length > 0
      ? await Competitor.find({ productId: { $in: productIds } }).lean()
      : [];
    const compMap = groupCompetitorsByProductId(allCompetitors);

    const populated = products.map((p) => {
      const comps = compMap.get(p._id.toString()) || [];
      return {
        id: p._id.toString(),
        _id: p._id,
        sku: p.sku,
        name: p.name,
        brand: p.brand || '',
        category: p.category,
        costPrice: p.costPrice,
        currentPrice: p.currentPrice,
        stock: p.stock,
        lowStockThreshold: p.lowStockThreshold,
        rating: p.rating,
        reviewCount: p.reviewCount,
        marketplaces: p.marketplaces,
        salesLast30Days: p.salesLast30Days,
        lastAnalyzed: p.lastAnalyzed,
        historicalTrend: p.historicalTrend,
        forecast: p.forecast,
        competitors: comps.map(formatCompetitor)
      };
    });

    res.json(populated);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const getProductById = async (req, res) => {
  try {
    const userId = req.user ? req.user._id : null;
    const product = await Product.findOne({ _id: req.params.id, userId });
    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }

    const competitors = await Competitor.find({ productId: product._id });
    res.json({
      ...product.toObject(),
      id: product._id.toString(),
      competitors
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const createProduct = async (req, res) => {
  try {
    const { name, brand, sku, category, costPrice, currentPrice, stock, lowStockThreshold, rating, reviewCount, salesLast30Days, amazonCompetitor } = req.body;
    const userId = req.user ? req.user._id : null;

    if (!name || !name.trim()) {
      return res.status(400).json({ message: 'Product name is required' });
    }

    const parsedCost = parseFloat(costPrice);
    if (Number.isNaN(parsedCost) || parsedCost <= 0) {
      return res.status(400).json({ message: 'Valid buying cost greater than 0 is required' });
    }

    const parsedPrice = currentPrice !== undefined && currentPrice !== ''
      ? Math.max(0.01, parseFloat(currentPrice))
      : +(parsedCost * 1.5).toFixed(2);
    const parsedStock = stock !== undefined && stock !== '' ? Math.max(0, parseInt(stock, 10) || 0) : 0;
    const parsedThreshold = lowStockThreshold !== undefined && lowStockThreshold !== '' ? Math.max(0, parseInt(lowStockThreshold, 10) || 0) : 20;
    const parsedSales30d = salesLast30Days !== undefined && salesLast30Days !== '' ? Math.max(0, parseInt(salesLast30Days, 10) || 0) : 0;
    const generatedSku = (sku && sku.trim() ? sku.trim() : `SKU-${Math.floor(100 + Math.random() * 900)}`).toUpperCase();

    const existingSku = await Product.findOne({ sku: generatedSku, userId });
    if (existingSku) {
      return res.status(409).json({ message: `A product with code "${generatedSku}" already exists in your inventory` });
    }

    const productId = new mongoose.Types.ObjectId();
    const customApiKey = req.headers['x-serpapi-key'] || req.body.apiKey || null;
    const amazonDomain = req.body.amazonDomain || 'amazon.in';

    const draftProduct = {
      _id: productId,
      userId,
      sku: generatedSku,
      name: name.trim(),
      brand: brand?.trim() || '',
      category: category || 'General',
      marketplaces: ['Amazon'],
      currentPrice: parsedPrice,
      costPrice: parsedCost,
      stock: parsedStock,
      lowStockThreshold: parsedThreshold,
      rating: parseFloat(rating) || 4.5,
      reviewCount: parseInt(reviewCount, 10) || 0,
      salesLast30Days: parsedSales30d
    };

    // Fetch real-time Amazon competitor price (exact selected Amazon product if chosen, else live Amazon search)
    const syncedCompetitors = await syncMarketplaceCompetitors(productId, draftProduct, {
      apiKey: customApiKey,
      domain: amazonDomain,
      selectedAmazonCompetitor: amazonCompetitor || null
    });

    const initialForecast = await runDemandAndPricingEngine(draftProduct, syncedCompetitors, userId);

    const product = await Product.create({
      _id: productId,
      userId,
      sku: generatedSku,
      name: name.trim(),
      brand: brand?.trim() || '',
      category: category || 'General',
      costPrice: parsedCost,
      currentPrice: parsedPrice,
      stock: parsedStock,
      lowStockThreshold: parsedThreshold,
      rating: parseFloat(rating) || 4.5,
      reviewCount: parseInt(reviewCount, 10) || 0,
      marketplaces: ['Amazon'],
      salesLast30Days: parsedSales30d,
      forecast: initialForecast,
      historicalTrend: []
    });

    const competitors = await Competitor.find({ productId: product._id }).lean();

    res.status(201).json({
      ...product.toObject(),
      id: product._id.toString(),
      competitors: competitors.map(formatCompetitor)
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const updateProduct = async (req, res) => {
  try {
    const {
      currentPrice,
      stock,
      name,
      brand,
      sku,
      lowStockThreshold,
      costPrice,
      category,
      rating,
      reviewCount,
      marketplaces,
      salesLast30Days,
      amazonCompetitor
    } = req.body;
    const userId = req.user ? req.user._id : null;
    const product = await Product.findOne({ _id: req.params.id, userId });

    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }

    if (sku !== undefined && sku.trim()) {
      const normalizedSku = sku.trim().toUpperCase();
      if (normalizedSku !== product.sku) {
        const duplicate = await Product.findOne({ sku: normalizedSku, userId, _id: { $ne: product._id } });
        if (duplicate) {
          return res.status(409).json({ message: `Another product already uses code "${normalizedSku}"` });
        }
        product.sku = normalizedSku;
      }
    }

    let shouldRecalcForecast = false;
    let shouldRefreshAmazonCompetitors = false;

    if (currentPrice !== undefined) {
      const parsedPrice = parseFloat(currentPrice);
      if (Number.isNaN(parsedPrice) || parsedPrice <= 0) {
        return res.status(400).json({ message: 'Selling price must be greater than 0' });
      }
      product.currentPrice = parsedPrice;
      shouldRecalcForecast = true;
    }
    if (costPrice !== undefined) {
      const parsedCost = parseFloat(costPrice);
      if (Number.isNaN(parsedCost) || parsedCost <= 0) {
        return res.status(400).json({ message: 'Buying cost must be greater than 0' });
      }
      product.costPrice = parsedCost;
      shouldRecalcForecast = true;
    }
    if (stock !== undefined) {
      product.stock = Math.max(0, parseInt(stock, 10) || 0);
      shouldRecalcForecast = true;
    }
    if (name !== undefined && name.trim() && name.trim() !== product.name) {
      product.name = name.trim();
      shouldRefreshAmazonCompetitors = true;
      shouldRecalcForecast = true;
    }
    if (brand !== undefined) {
      product.brand = String(brand).trim();
      shouldRecalcForecast = true;
    }
    if (category) {
      product.category = category;
      shouldRecalcForecast = true;
    }
    if (lowStockThreshold !== undefined) {
      product.lowStockThreshold = Math.max(0, parseInt(lowStockThreshold, 10) || 0);
      shouldRecalcForecast = true;
    }
    if (rating !== undefined) {
      product.rating = Math.min(5, Math.max(1, parseFloat(rating) || product.rating));
      shouldRecalcForecast = true;
    }
    if (reviewCount !== undefined) {
      product.reviewCount = Math.max(0, parseInt(reviewCount, 10) || 0);
    }
    product.marketplaces = ['Amazon'];
    if (salesLast30Days !== undefined) {
      product.salesLast30Days = Math.max(0, parseInt(salesLast30Days, 10) || 0);
      shouldRecalcForecast = true;
    }

    const customApiKey = req.headers['x-serpapi-key'] || req.body.apiKey || null;
    const amazonDomain = req.body.amazonDomain || 'amazon.in';

    let competitors;
    if (amazonCompetitor && Number(amazonCompetitor.price) > 0) {
      await syncMarketplaceCompetitors(product._id, product, {
        apiKey: customApiKey,
        domain: amazonDomain,
        selectedAmazonCompetitor: amazonCompetitor
      });
      shouldRecalcForecast = true;
    } else if (shouldRefreshAmazonCompetitors) {
      await syncMarketplaceCompetitors(product._id, product, {
        apiKey: customApiKey,
        domain: amazonDomain
      });
    }

    competitors = await Competitor.find({ productId: product._id }).lean();

    if (shouldRecalcForecast) {
      product.forecast = await runDemandAndPricingEngine(product, competitors, userId);
    }

    product.lastAnalyzed = new Date().toISOString().replace('T', ' ').slice(0, 16);
    await product.save();

    res.json({
      ...product.toObject(),
      id: product._id.toString(),
      competitors: competitors.map(formatCompetitor)
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const deleteProduct = async (req, res) => {
  try {
    const userId = req.user ? req.user._id : null;
    const product = await Product.findOne({ _id: req.params.id, userId });
    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }

    await Promise.all([
      Competitor.deleteMany({ productId: product._id }),
      PredictionHistory.deleteMany({ productId: product._id }),
      product.deleteOne()
    ]);

    res.json({ message: 'Product and associated records removed', deletedId: req.params.id });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const bulkDeleteProducts = async (req, res) => {
  try {
    const userId = req.user ? req.user._id : null;
    const { ids } = req.body;

    if (!Array.isArray(ids) || ids.length === 0) {
      return res.status(400).json({ message: 'Product IDs array is required' });
    }

    const ownedProducts = await Product.find({ _id: { $in: ids }, userId }).select('_id').lean();
    const ownedIds = ownedProducts.map(p => p._id);

    if (ownedIds.length === 0) {
      return res.status(404).json({ message: 'No matching products found to delete' });
    }

    await Promise.all([
      Competitor.deleteMany({ productId: { $in: ownedIds } }),
      PredictionHistory.deleteMany({ productId: { $in: ownedIds } }),
      Product.deleteMany({ _id: { $in: ownedIds }, userId })
    ]);

    res.json({
      message: `Deleted ${ownedIds.length} product(s) successfully`,
      deletedCount: ownedIds.length,
      deletedIds: ownedIds.map(id => id.toString())
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Split a single CSV line respecting quoted fields
const parseCsvRow = (line) => {
  const values = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === ',' && !inQuotes) {
      values.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  values.push(current.trim());
  return values;
};

// --- CATEGORY 1: BULK IMPORT (CSV / JSON) ---
export const bulkImportProducts = async (req, res) => {
  try {
    const userId = req.user ? req.user._id : null;
    let itemsToImport = [];

    // Support JSON array or parsed items
    if (req.body.products && Array.isArray(req.body.products)) {
      itemsToImport = req.body.products;
    } else if (typeof req.body.csvData === 'string') {
      const lines = req.body.csvData.trim().split(/\r?\n/).filter(l => l.trim().length > 0);
      if (lines.length > 1) {
        const headers = parseCsvRow(lines[0]).map(h => h.toLowerCase().replace(/[^a-z0-9]/g, ''));
        
        for (let i = 1; i < lines.length; i++) {
          const values = parseCsvRow(lines[i]);
          if (values.length >= 2) {
            const item = {};
            headers.forEach((h, idx) => {
              const val = values[idx] ?? '';
              if (h.includes('sku') || h.includes('code')) item.sku = val;
              else if (h.includes('name') || h.includes('title')) item.name = val;
              else if (h.includes('category')) item.category = val;
              else if (h.includes('cost')) item.costPrice = parseFloat(val);
              else if (h.includes('price')) item.currentPrice = parseFloat(val);
              else if (h.includes('stock') || h.includes('qty')) item.stock = parseInt(val, 10);
              else if (h.includes('threshold') || h.includes('limit')) item.lowStockThreshold = parseInt(val, 10);
            });
            if (item.name) itemsToImport.push(item);
          }
        }
      }
    }

    if (itemsToImport.length === 0) {
      return res.status(400).json({ message: 'No valid products provided for import' });
    }

    const createdList = [];

    for (const item of itemsToImport) {
      const cost = parseFloat(item.costPrice) || 12;
      const price = parseFloat(item.currentPrice) || +(cost * 1.5).toFixed(2);
      const stock = !Number.isNaN(item.stock) && item.stock !== undefined ? Math.max(0, parseInt(item.stock, 10)) : 0;
      const threshold = !Number.isNaN(item.lowStockThreshold) && item.lowStockThreshold !== undefined ? Math.max(0, parseInt(item.lowStockThreshold, 10)) : 20;
      const sku = item.sku ? item.sku.toUpperCase() : `SKU-${Math.floor(1000 + Math.random() * 9000)}`;

      // Check if SKU exists for this user
      let product = await Product.findOne({ sku, userId });
      if (product) {
        // Update existing product
        product.name = item.name || product.name;
        product.costPrice = cost;
        product.currentPrice = price;
        product.stock = stock;
        product.lowStockThreshold = threshold;
        product.category = item.category || product.category;
        const comps = await Competitor.find({ productId: product._id });
        product.forecast = await runDemandAndPricingEngine(product, comps, userId);
        await product.save();
      } else {
        // Create new
        const productId = new mongoose.Types.ObjectId();
        const customApiKey = req.headers['x-serpapi-key'] || null;
        const draftProduct = {
          _id: productId,
          userId,
          sku,
          name: item.name || 'Imported Product',
          category: item.category || 'General',
          marketplaces: ['Amazon'],
          currentPrice: price,
          costPrice: cost,
          stock,
          lowStockThreshold: threshold,
          rating: 4.5,
          reviewCount: 0,
          salesLast30Days: 0
        };

        const syncedComps = await syncMarketplaceCompetitors(productId, draftProduct, {
          apiKey: customApiKey,
          domain: 'amazon.in'
        });
        const forecast = await runDemandAndPricingEngine(draftProduct, syncedComps, userId);

        product = await Product.create({
          _id: productId,
          userId,
          sku,
          name: item.name || 'Imported Product',
          category: item.category || 'General',
          costPrice: cost,
          currentPrice: price,
          stock,
          lowStockThreshold: threshold,
          rating: 4.5,
          reviewCount: 0,
          salesLast30Days: 0,
          forecast,
          historicalTrend: []
        });
      }

      createdList.push(product);
    }

    res.status(201).json({
      message: `Successfully imported ${createdList.length} products to MongoDB Atlas`,
      count: createdList.length,
      products: createdList
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// --- CATEGORY 1: EXPORT CSV ---
export const exportProductsCSV = async (req, res) => {
  try {
    const userId = req.user ? req.user._id : null;
    const products = await Product.find({ userId }).sort({ sku: 1 }).lean();
    const productIds = products.map(p => p._id);
    const allCompetitors = productIds.length > 0
      ? await Competitor.find({ productId: { $in: productIds } }).lean()
      : [];
    const compMap = groupCompetitorsByProductId(allCompetitors);

    let csv = "Product Code (SKU),Product Name,Category,Buying Cost (₹),Current Selling Price (₹),Profit Margin (%),Stock Count,Low Stock Limit,Competitor Price (₹),Competitor,Suggested Price (₹),30-Day Forecast Sales,Stock Status\n";

    for (const p of products) {
      const competitors = compMap.get(p._id.toString()) || [];
      const comp = competitors[0];
      const compPrice = comp?.price ?? p.currentPrice;
      const compName = comp?.name || "N/A";
      const marginPct = p.currentPrice > 0 ? (((p.currentPrice - p.costPrice) / p.currentPrice) * 100).toFixed(0) : '0';
      const stockStatus = p.stock === 0 ? "Out of Stock" : p.stock <= p.lowStockThreshold ? "Low Stock" : "Optimal";

      // Escape quotes and commas in product name
      const safeName = `"${p.name.replace(/"/g, '""')}"`;
      const safeComp = `"${compName.replace(/"/g, '""')}"`;

      csv += `${p.sku},${safeName},${p.category},${p.costPrice.toFixed(2)},${p.currentPrice.toFixed(2)},${marginPct}%,${p.stock},${p.lowStockThreshold},${compPrice.toFixed(2)},${safeComp},${p.forecast.recommendedPrice.toFixed(2)},${p.forecast.predictedDemand30d},${stockStatus}\n`;
    }

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename="sellersync-inventory.csv"');
    res.status(200).send(csv);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// --- CATEGORY 1: CRITICAL ATTENTION ALERTS FEED ---
export const getCriticalAlerts = async (req, res) => {
  try {
    const userId = req.user ? req.user._id : null;
    const products = await Product.find({ userId }).lean();
    const productIds = products.map(p => p._id);
    const allCompetitors = productIds.length > 0
      ? await Competitor.find({ productId: { $in: productIds } }).lean()
      : [];
    const compMap = groupCompetitorsByProductId(allCompetitors);

    const alerts = [];

    for (const p of products) {
      const competitors = compMap.get(p._id.toString()) || [];
      const minComp = competitors.length > 0 ? Math.min(...competitors.map(c => c.price)) : p.currentPrice;
      const priceGap = p.currentPrice - minComp;
      const priceGapPct = (priceGap / p.currentPrice) * 100;

      // 1. Out of stock alert
      if (p.stock === 0) {
        alerts.push({
          id: `alert-out-${p._id}`,
          productId: p._id,
          sku: p.sku,
          productName: p.name,
          category: p.category,
          severity: 'critical',
          type: 'OUT_OF_STOCK',
          title: 'Product is completely sold out',
          message: `Zero units in stock. Estimated lost revenue: ~₹${Math.round(p.currentPrice * (p.salesLast30Days / 30))} / day. Restock recommended immediately.`,
          actionLabel: 'Restock Product',
          actionTab: 'inventory'
        });
      }
      // 2. Dangerous stock runway (< 7 days before stockout)
      else if (p.forecast.stockRunwayDays <= 7) {
        alerts.push({
          id: `alert-runway-${p._id}`,
          productId: p._id,
          sku: p.sku,
          productName: p.name,
          category: p.category,
          severity: 'warning',
          type: 'LOW_RUNWAY',
          title: `Low stock: ~${p.forecast.stockRunwayDays} days left`,
          message: `Only ${p.stock} units remaining. Velocity projection indicates stock rupture in ${p.forecast.stockRunwayDays} days.`,
          actionLabel: 'Adjust Stock',
          actionTab: 'inventory'
        });
      }

      // 3. Heavy competitor undercut (> 10% price gap)
      if (priceGapPct > 10 && minComp > 0) {
        alerts.push({
          id: `alert-undercut-${p._id}`,
          productId: p._id,
          sku: p.sku,
          productName: p.name,
          category: p.category,
          severity: 'warning',
          type: 'COMPETITOR_UNDERCUT',
          title: `Overpriced by ${priceGapPct.toFixed(0)}% vs rivals`,
          message: `Competitor is selling at ₹${minComp.toFixed(2)} vs your ₹${p.currentPrice.toFixed(2)}. Risk of losing Amazon Buy-Box conversions.`,
          actionLabel: 'Review Price Fix',
          actionTab: 'forecast'
        });
      }

      // 4. Margin Leakage Opportunity (Underpriced vs rivals with high rating)
      if (minComp > p.currentPrice * 1.08 && p.rating >= 4.4) {
        const potentialProfitBoost = Math.round((minComp * 0.98 - p.currentPrice) * p.forecast.predictedDemand30d);
        alerts.push({
          id: `alert-opportunity-${p._id}`,
          productId: p._id,
          sku: p.sku,
          productName: p.name,
          category: p.category,
          severity: 'opportunity',
          type: 'MARGIN_OPPORTUNITY',
          title: `Profit opportunity: Can raise price safely`,
          message: `You are priced lower than rivals (₹${p.currentPrice.toFixed(2)} vs ₹${minComp.toFixed(2)}) with a strong ${p.rating}★ rating. Raising to ₹${(minComp * 0.98).toFixed(2)} could gain +₹${potentialProfitBoost}/mo.`,
          actionLabel: 'Optimize Margin',
          actionTab: 'forecast'
        });
      }
    }

    res.json({
      summary: {
        totalAlerts: alerts.length,
        criticalCount: alerts.filter(a => a.severity === 'critical').length,
        warningCount: alerts.filter(a => a.severity === 'warning').length,
        opportunityCount: alerts.filter(a => a.severity === 'opportunity').length
      },
      alerts
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
