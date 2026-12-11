import express from 'express';
import { getROIOverview } from '../controllers/analyticsController.js';
import { optionalAuth } from '../middleware/authMiddleware.js';

const router = express.Router();

router.get('/overview', optionalAuth, getROIOverview);
router.get('/roi', optionalAuth, getROIOverview);

export default router;
