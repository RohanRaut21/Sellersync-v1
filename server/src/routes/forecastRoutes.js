import express from 'express';
import { 
  runForecast, 
  applyPrice, 
  getPredictionHistory, 
  simulatePriceSensitivity,
  getGrowthPlaybook,
  askGrowthAdvisor
} from '../controllers/forecastController.js';
import { optionalAuth } from '../middleware/authMiddleware.js';

const router = express.Router();

router.use(optionalAuth);

router.post('/simulate', simulatePriceSensitivity);
router.get('/history/all', getPredictionHistory);
router.post('/:productId/advisor/ask', askGrowthAdvisor);
router.post('/:productId/advisor', getGrowthPlaybook);
router.post('/:productId', runForecast);
router.post('/apply/:productId', applyPrice);

export default router;
