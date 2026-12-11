import express from 'express';
import { getCompetitors, syncCompetitors, searchAmazon } from '../controllers/marketController.js';
import { optionalAuth } from '../middleware/authMiddleware.js';

const router = express.Router();

router.use(optionalAuth);

// Real-time Amazon search via SerpApi (MUST be declared before /:productId)
router.get('/amazon/search', searchAmazon);

// Existing product competitor routes
router.get('/:productId', getCompetitors);
router.post('/sync/:productId', syncCompetitors);

export default router;
