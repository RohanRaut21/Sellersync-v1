import express from 'express';
import { getCompetitors, syncCompetitors, searchAmazon, suggestAmazon } from '../controllers/marketController.js';
import { optionalAuth } from '../middleware/authMiddleware.js';

const router = express.Router();

router.use(optionalAuth);

// Real-time Amazon search & suggestions via SerpApi (MUST be declared before /:productId)
router.get('/amazon/search', searchAmazon);
router.get('/amazon/suggest', suggestAmazon);

// Existing product competitor routes
router.get('/:productId', getCompetitors);
router.post('/sync/:productId', syncCompetitors);

export default router;
