import express from 'express';
import { protect } from '../middlewares/auth.js';
import News from '../models/News.js';
import { getMarketSentimentIndex } from '../services/newsSentiment.js';

const router = express.Router();

// @desc    Get list of recent news articles
// @route   GET /api/news
router.get('/', protect, async (req, res, next) => {
  const limit = parseInt(req.query.limit) || 12;
  const symbol = req.query.symbol;

  try {
    const query = symbol ? { symbols: symbol.toUpperCase() } : {};
    const articles = await News.find(query).sort({ timestamp: -1 }).limit(limit);
    res.json(articles);
  } catch (error) {
    next(error);
  }
});

// @desc    Get aggregate market sentiment index
// @route   GET /api/news/sentiment
router.get('/sentiment', protect, async (req, res, next) => {
  try {
    const index = await getMarketSentimentIndex();
    res.json({ sentimentIndex: index });
  } catch (error) {
    next(error);
  }
});

export default router;
