import { Product } from '../models/Product.js';
import { Competitor } from '../models/Competitor.js';
import { syncMarketplaceCompetitors } from '../services/marketDataService.js';
import { searchAmazonProducts } from '../services/serpApiService.js';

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
    const product = await Product.findOne({ _id: productId, userId });

    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }

    const updatedCompetitors = await syncMarketplaceCompetitors(productId, product);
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
