import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import morgan from 'morgan';
import { connectDB } from './config/db.js';
import authRoutes from './routes/authRoutes.js';
import productRoutes from './routes/productRoutes.js';
import marketRoutes from './routes/marketRoutes.js';
import forecastRoutes from './routes/forecastRoutes.js';
import analyticsRoutes from './routes/analyticsRoutes.js';
import { getMlServiceHealth } from './services/mlServiceClient.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

// Connect to MongoDB Atlas
connectDB();

// Global Middlewares
app.use(cors());
app.use(express.json());
app.use(morgan('dev'));

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/products', productRoutes);
app.use('/api/market', marketRoutes);
app.use('/api/forecast', forecastRoutes);
app.use('/api/analytics', analyticsRoutes);

// Health Check Endpoint
app.get('/api/health', async (req, res) => {
  const mlService = await getMlServiceHealth();
  res.json({
    status: 'online',
    service: 'SellerSync Node.js & Express API',
    database: 'MongoDB Atlas Connected',
    mlService,
    time: new Date().toISOString()
  });
});

// Root check
app.get('/', (req, res) => {
  res.send('SellerSync Backend API is running.');
});

// Start listening
app.listen(PORT, () => {
  console.log(`[SellerSync Server] API Gateway running on http://localhost:${PORT}`);
});
