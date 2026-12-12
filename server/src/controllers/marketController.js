import { Product } from '../models/Product.js';
import { Competitor } from '../models/Competitor.js';
import { syncMarketplaceCompetitors } from '../services/marketDataService.js';
import { searchAmazonProducts, suggestAmazonProducts } from '../services/serpApiService.js';

export const getCompetitors = async (req, res) => {
  try {
    const { productId } = req.params;
    const userId = req.user ? req.user._id : null;
    const product = await Product.findOne({ _id: productId, userId });
    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }
    const competitors = await Competitor.find({ productId: product._id });
    res.json(competitors);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const syncCompetitors = async (req, res) => {
  try {
    const { productId } = req.params;
    const userId = req.user ? req.user._id : null;
    const customApiKey = req.headers['x-serpapi-key'] || req.query.apiKey;
    const domain = req.query.domain || 'amazon.in';

    const product = await Product.findOne({ _id: productId, userId });

    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }

    const updatedCompetitors = await syncMarketplaceCompetitors(productId, product, {
      apiKey: customApiKey,
      domain
    });
    res.json(updatedCompetitors);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const searchAmazon = async (req, res) => {
  try {
    const { query, domain, page } = req.query;
    const customApiKey = req.headers['x-serpapi-key'] || req.query.apiKey;

    if (!query) {
      return res.status(400).json({ message: 'Query parameter "query" is required' });
    }

    const results = await searchAmazonProducts({
      query,
      domain: domain || 'amazon.in',
      apiKey: customApiKey,
      page: Number(page) || 1
    });

    res.json(results);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const suggestAmazon = async (req, res) => {
  try {
    const { query, domain } = req.query;
    const customApiKey = req.headers['x-serpapi-key'] || req.query.apiKey;

    if (!query || !String(query).trim()) {
      return res.json({ success: true, mode: 'idle', query: '', suggestions: [] });
    }

    const result = await suggestAmazonProducts({
      query,
      domain: domain || 'amazon.in',
      apiKey: customApiKey
    });

    res.json(result);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
