import express from 'express';
import { protect } from '../middlewares/auth.js';
import Prediction from '../models/Prediction.js';
import MarketData from '../models/MarketData.js';
import { trainSymbolModel, generatePredictiveCurve } from '../services/aiPrediction.js';
import { detectPatterns } from '../services/patterns.js';
import { calculateRSI, calculateMACD, calculateBollingerBands } from '../services/indicators.js';

const router = express.Router();

// @desc    Get latest prediction report for an asset
// @route   GET /api/ai/prediction/:symbol
router.get('/prediction/:symbol', protect, async (req, res, next) => {
  const symbol = req.params.symbol.toUpperCase();
  try {
    let report = await Prediction.findOne({ symbol }).sort({ timestamp: -1 });
    
    // Auto-train a baseline report if none exists
    if (!report) {
      const trainResult = await trainSymbolModel(symbol);
      if (trainResult.success) {
        report = await Prediction.findOne({ symbol }).sort({ timestamp: -1 });
      }
    }

    res.json(report || {
      symbol,
      trend: 'UP',
      predictedPrice: getCurrentPrice(symbol) * 1.02,
      confidence: 72,
      message: 'Baseline fallback. Neural network requires manual training.'
    });
  } catch (error) {
    next(error);
  }
});

// @desc    Manually trigger TensorFlow.js neural network training for a symbol
// @route   POST /api/ai/train/:symbol
router.post('/train/:symbol', protect, async (req, res, next) => {
  const symbol = req.params.symbol.toUpperCase();
  try {
    const result = await trainSymbolModel(symbol);
    if (!result.success) {
      return res.status(400).json({ message: `AI Training failed: ${result.reason}` });
    }
    res.json(result);
  } catch (error) {
    next(error);
  }
});

// @desc    Get multi-step future price forecast curve overlay
// @route   GET /api/ai/forecast/:symbol
router.get('/forecast/:symbol', protect, async (req, res, next) => {
  const symbol = req.params.symbol.toUpperCase();
  try {
    const curve = await generatePredictiveCurve(symbol, 10);
    res.json(curve);
  } catch (error) {
    next(error);
  }
});

// @desc    Get historical candlesticks and active indicators
// @route   GET /api/ai/candles/:symbol
router.get('/candles/:symbol', protect, async (req, res, next) => {
  const symbol = req.params.symbol.toUpperCase();
  const limit = parseInt(req.query.limit) || 100;

  try {
    const candles = await MarketData.find({ symbol })
      .sort({ time: -1 })
      .limit(limit);

    if (candles.length === 0) {
      return res.status(404).json({ message: `No candlestick history found for ${symbol}.` });
    }

    // Sort to normal timeline (oldest to newest)
    const sortedCandles = [...candles].reverse();
    const closePrices = sortedCandles.map(c => c.close);

    // Dynamic indicators calculations
    const rsi = calculateRSI(closePrices, 14);
    const macd = calculateMACD(closePrices);
    const bb = calculateBollingerBands(closePrices);
    const patterns = detectPatterns(sortedCandles);

    // Merge calculations into a unified timeline payload
    const timeline = sortedCandles.map((c, idx) => ({
      time: c.time,
      open: c.open,
      high: c.high,
      low: c.low,
      close: c.close,
      volume: c.volume,
      indicators: {
        rsi: rsi[idx],
        macd: macd.macdLine[idx],
        macdSignal: macd.signalLine[idx],
        macdHist: macd.histogram[idx],
        bbUpper: bb.upper[idx],
        bbLower: bb.lower[idx],
        bbMiddle: bb.middle[idx]
      }
    }));

    res.json({
      symbol,
      timeline,
      detectedPatterns: patterns
    });
  } catch (error) {
    next(error);
  }
});

export default router;
