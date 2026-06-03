import express from 'express';
import { protect } from '../middlewares/auth.js';
import { calculatePortfolioRisk } from '../services/riskManagement.js';

const router = express.Router();

// @desc    Calculate and fetch portfolio risk metrics report
// @route   GET /api/risk
router.get('/', protect, async (req, res, next) => {
  try {
    const report = await calculatePortfolioRisk(req.user._id);
    res.json(report);
  } catch (error) {
    next(error);
  }
});

export default router;
