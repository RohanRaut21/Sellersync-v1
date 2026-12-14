import './config/env.js';
import express from 'express';
import cors from 'cors';
import morgan from 'morgan';
import mongoose from 'mongoose';
import { connectDB, getDatabaseStatus } from './config/db.js';
import authRoutes from './routes/authRoutes.js';
import productRoutes from './routes/productRoutes.js';
import marketRoutes from './routes/marketRoutes.js';
import forecastRoutes from './routes/forecastRoutes.js';
import analyticsRoutes from './routes/analyticsRoutes.js';
import { getMlServiceHealth } from './services/mlServiceClient.js';

const app = express();
const PORT = process.env.PORT || 5000;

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
  const dbConnected = mongoose.connection.readyState === 1;
  res.status(dbConnected ? 200 : 503).json({
    status: dbConnected ? 'online' : 'degraded',
    service: 'SellerSync Node.js & Express API',
    database: getDatabaseStatus(),
    mlService,
    time: new Date().toISOString()
  });
});

// Root check
app.get('/', (req, res) => {
  res.send('SellerSync Backend API is running.');
});

// Connect to MongoDB Atlas before accepting requests
const startServer = async () => {
  await connectDB();
  app.listen(PORT, () => {
    console.log(`[SellerSync Server] API Gateway running on http://localhost:${PORT}`);
  });
};

startServer();
