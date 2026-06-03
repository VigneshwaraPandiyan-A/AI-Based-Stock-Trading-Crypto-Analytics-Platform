import express from 'express';
import http from 'http';
import { Server } from 'socket.io';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import dotenv from 'dotenv';

// Database & configurations
import connectDB from './config/db.js';
import { notFound, errorHandler } from './middlewares/error.js';

// REST Route files
import authRoutes from './routes/auth.js';
import portfolioRoutes from './routes/portfolio.js';
import aiRoutes from './routes/ai.js';
import botRoutes from './routes/bots.js';
import riskRoutes from './routes/risk.js';
import newsRoutes from './routes/news.js';
import walletRoutes from './routes/wallet.js';
import subscriptionRoutes from './routes/subscriptions.js';
import adminRoutes from './routes/admin.js';

// Background simulation services
import { initSimulator, registerOnCandleClose } from './services/marketSimulator.js';
import { initNewsFeed } from './services/newsSentiment.js';
import { evaluateBotStrategies } from './services/tradingBot.js';
import { calculateRSI, calculateMACD, calculateBollingerBands } from './services/indicators.js';
import { detectPatterns } from './services/patterns.js';
import Signal from './models/Signal.js';
import MarketData from './models/MarketData.js';

// Load environmental variables
dotenv.config();

// Connect MongoDB
connectDB();

const app = express();
const server = http.createServer(app);

// Initialise Socket.IO with CORS rules
const io = new Server(server, {
  cors: {
    origin: '*', // open for testing
    methods: ['GET', 'POST']
  }
});

// Middlewares
app.use(helmet());
app.use(cors());
app.use(express.json());

// API Rate Limiting (100 requests per 15 minutes)
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100,
  message: { message: 'Too many requests from this IP. Please try again after 15 minutes.' }
});
app.use('/api/', apiLimiter);

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({ status: 'healthy', timestamp: new Date() });
});

// REST API Routers mount
app.use('/api/auth', authRoutes);
app.use('/api/portfolio', portfolioRoutes);
app.use('/api/ai', aiRoutes);
app.use('/api/bots', botRoutes);
app.use('/api/risk', riskRoutes);
app.use('/api/news', newsRoutes);
app.use('/api/wallet', walletRoutes);
app.use('/api/subscriptions', subscriptionRoutes);
app.use('/api/admin', adminRoutes);

// Error handlers
app.use(notFound);
app.use(errorHandler);

// --- Real-time Processing & WebSocket Hooks ---
io.on('connection', (socket) => {
  console.log(`WebSocket client connected: ${socket.id}`);
  
  socket.on('disconnect', () => {
    console.log(`WebSocket client disconnected: ${socket.id}`);
  });
});

// Hook up Candle Close Event logic
registerOnCandleClose(async (symbol, closedCandle) => {
  // Every time a 1-minute candlestick bar completes:
  console.log(`Candlestick closed for ${symbol}: Close price $${closedCandle.close}`);
  
  try {
    // 1. Fetch recent bars to compute indicators (limit to 40)
    const recentBars = await MarketData.find({ symbol })
      .sort({ time: -1 })
      .limit(40);
      
    if (recentBars.length < 5) return;
    const sorted = [...recentBars].reverse();
    const closePrices = sorted.map(b => b.close);

    // 2. Compute dynamic technical indicators
    const rsiValues = calculateRSI(closePrices, 14);
    const macdValues = calculateMACD(closePrices);
    const bbValues = calculateBollingerBands(closePrices);
    
    const latestRsi = rsiValues[rsiValues.length - 1];
    const latestMacd = macdValues.macdLine[macdValues.macdLine.length - 1];
    const latestMacdSignal = macdValues.signalLine[macdValues.signalLine.length - 1];
    const latestEma20 = closePrices[closePrices.length - 1]; // proxy
    const latestSma50 = closePrices[0]; // proxy
    const latestBbUpper = bbValues.upper[bbValues.upper.length - 1];
    const latestBbLower = bbValues.lower[bbValues.lower.length - 1];

    const indicatorReport = {
      rsi: latestRsi,
      macd: latestMacd,
      macdSignal: latestMacdSignal,
      ema20: latestEma20,
      sma50: latestSma50,
      bollingerUpper: latestBbUpper,
      bollingerLower: latestBbLower
    };

    // 3. Scan for Japanese Candlestick Patterns
    const patterns = detectPatterns(sorted);

    // 4. Algorithm rule-engine to emit signals (Buy/Sell/Hold)
    let signalType = 'HOLD';
    let confidence = 50;

    if (latestRsi < 30 || latestMacd > latestMacdSignal) {
      signalType = 'BUY';
      confidence = Math.max(0, Math.min(95, Math.floor(50 + (30 - latestRsi) * 2 + (patterns.length > 0 && patterns[0].sentiment === 'bullish' ? 15 : 0))));
    } else if (latestRsi > 70 || latestMacd < latestMacdSignal) {
      signalType = 'SELL';
      confidence = Math.max(0, Math.min(95, Math.floor(50 + (latestRsi - 70) * 2 + (patterns.length > 0 && patterns[0].sentiment === 'bearish' ? 15 : 0))));
    }

    // Save and cache signal in Database
    const signalRecord = new Signal({
      symbol,
      type: signalType,
      confidence,
      indicators: indicatorReport
    });
    await signalRecord.save();

    // 5. Trigger active automated strategy trading bots
    await evaluateBotStrategies(symbol, closedCandle, indicatorReport);

    // 6. Broadcast Candle Close & Indicators update to sockets
    io.emit('candle-closed', {
      symbol,
      candle: closedCandle,
      indicators: indicatorReport,
      patterns,
      signal: {
        type: signalType,
        confidence,
        timestamp: new Date()
      }
    });

  } catch (err) {
    console.error(`Closing tick processing failed on ${symbol}:`, err.message);
  }
});

// Initialize simulation loops
initSimulator(io);
initNewsFeed(io);

// Start server
const PORT = process.env.PORT || 5000;
server.listen(PORT, () => {
  console.log(`===================================================`);
  console.log(`  AI trading platform backend running on port ${PORT}`);
  console.log(`  Environment: ${process.env.NODE_ENV || 'development'}`);
  console.log(`===================================================`);
});
