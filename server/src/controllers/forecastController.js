import { Product } from '../models/Product.js';
import { Competitor } from '../models/Competitor.js';
import { PredictionHistory } from '../models/PredictionHistory.js';
import { runDemandAndPricingEngine, runPriceSimulation } from '../services/mlServiceClient.js';
import { syncMarketplaceCompetitors } from '../services/marketDataService.js';
import { generateSellerGrowthPlaybook, answerSellerAdvisorQuestion } from '../services/grokAdvisorService.js';

export const runForecast = async (req, res) => {
  try {
    const { productId } = req.params;
    const userId = req.user ? req.user._id : null;
    const product = await Product.findOne({ _id: productId, userId });

    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }

    if (req.query.live === 'true' || req.body?.syncCompetitors === true) {
      await syncMarketplaceCompetitors(product._id, product, {
        apiKey: req.headers['x-serpapi-key'] || null,
        domain: req.query.domain || 'amazon.in'
      });
    }

    const competitors = await Competitor.find({ productId: product._id });
    const freshForecast = await runDemandAndPricingEngine(product, competitors, userId);

    product.forecast = freshForecast;
    product.lastAnalyzed = new Date().toISOString().replace('T', ' ').slice(0, 16);
    await product.save();

    res.json({
      productId: product._id,
      sku: product.sku,
      currentPrice: product.currentPrice,
      forecast: product.forecast,
      competitors
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const applyPrice = async (req, res) => {
  try {
    const { productId } = req.params;
    const { newPrice } = req.body;
    const userId = req.user ? req.user._id : null;
    const product = await Product.findOne({ _id: productId, userId });

    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }

    const targetPrice = parseFloat(newPrice || product.forecast.recommendedPrice);
    const oldPrice = product.currentPrice;

    product.currentPrice = targetPrice;
    product.lastAnalyzed = new Date().toISOString().replace('T', ' ').slice(0, 16);
    await product.save();

    // Log to Prediction History
    const historyEntry = await PredictionHistory.create({
      userId,
      productId: product._id,
      productName: product.name,
      sku: product.sku,
      appliedDate: new Date().toISOString().replace('T', ' ').slice(0, 16),
      oldPrice,
      recommendedPrice: targetPrice,
      predictedDemand30d: product.forecast.predictedDemand30d,
      status: 'Applied',
      primaryDriver: product.forecast.shapDrivers[0]?.explanation || 'Optimal Market Parity',
      confidence: `${product.forecast.confidenceScore}%`
    });

    res.json({
      message: 'Recommended price applied successfully',
      product,
      historyEntry
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const getPredictionHistory = async (req, res) => {
  try {
    const { productId } = req.query;
    const userId = req.user ? req.user._id : null;
    const filter = { userId, ...(productId ? { productId } : {}) };
    const history = await PredictionHistory.find(filter).sort({ createdAt: -1 });
    res.json(history);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// --- CATEGORY 1: INTERACTIVE PRICE SENSITIVITY SIMULATION ---
export const simulatePriceSensitivity = async (req, res) => {
  try {
    const { productId, candidatePrice } = req.body;
    const userId = req.user ? req.user._id : null;
    const product = await Product.findOne({ _id: productId, userId });

    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }

    const testPrice = parseFloat(candidatePrice);
    if (isNaN(testPrice) || testPrice <= 0) {
      return res.status(400).json({ message: 'Valid candidatePrice is required' });
    }

    const competitors = await Competitor.find({ productId: product._id }).lean();
    const simulation = await runPriceSimulation(product, competitors, testPrice);
    res.json(simulation);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const getGrowthPlaybook = async (req, res) => {
  try {
    const { productId } = req.params;
    const userId = req.user ? req.user._id : null;
    const product = await Product.findOne({ _id: productId, userId });

    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }

    const competitors = await Competitor.find({ productId: product._id }).lean();
    const forceRefresh = req.query.refresh === 'true' || req.body?.refresh === true;

    if (!forceRefresh && product.growthPlaybook?.playbook && product.growthPlaybook?.recommendedPrice === product.forecast?.recommendedPrice) {
      return res.json(product.growthPlaybook);
    }

    const result = await generateSellerGrowthPlaybook(product, competitors);
    const payload = {
      productId: product._id,
      sku: product.sku,
      recommendedPrice: result.playbook.recommendedPrice,
      source: result.source,
      model: result.model,
      grokStatus: result.grokStatus,
      playbook: result.playbook,
      metrics: result.metrics,
      generatedAt: new Date().toISOString()
    };

    product.growthPlaybook = payload;
    await product.save();

    res.json(payload);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const askGrowthAdvisor = async (req, res) => {
  try {
    const { productId } = req.params;
    const { question } = req.body;
    const userId = req.user ? req.user._id : null;
    const product = await Product.findOne({ _id: productId, userId });

    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }

    if (!question || !question.trim()) {
      return res.status(400).json({ message: 'Question is required' });
    }

    const competitors = await Competitor.find({ productId: product._id }).lean();
    const response = await answerSellerAdvisorQuestion(product, competitors, question);
    res.json(response);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
