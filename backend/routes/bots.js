import express from 'express';
import { protect } from '../middlewares/auth.js';
import { getActiveBots, toggleBot } from '../services/tradingBot.js';

const router = express.Router();

// @desc    Get user's active bot parameters and terminal log feeds
// @route   GET /api/bots
router.get('/', protect, (req, res) => {
  const allBots = getActiveBots();
  const userBot = allBots[req.user._id] || { active: false, logs: ['[System] Ready. Launch a bot to start streaming execution logs.'] };
  res.json(userBot);
});

// @desc    Toggle bot state (Start / Stop strategy loop)
// @route   POST /api/bots/toggle
router.post('/toggle', protect, (req, res) => {
  const result = toggleBot(req.user._id, req.body);
  res.json(result);
});

export default router;
