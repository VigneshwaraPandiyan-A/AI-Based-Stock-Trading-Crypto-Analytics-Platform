import express from 'express';
import Portfolio from '../models/Portfolio.js';
import Transaction from '../models/Transaction.js';
import Notification from '../models/Notification.js';
import { protect } from '../middlewares/auth.js';
import { getCurrentPrice } from '../services/marketSimulator.js';
import { checkTradeActivityAnomaly } from '../services/fraudAnalytics.js';

const router = express.Router();

// @desc    Get user portfolio, current allocations, and ROI calculations
// @route   GET /api/portfolio
router.get('/', protect, async (req, res, next) => {
  try {
    let portfolio = await Portfolio.findOne({ user: req.user._id });
    if (!portfolio) {
      portfolio = new Portfolio({ user: req.user._id, assets: [], cashBalance: 100000 });
      await portfolio.save();
    }

    // Refresh current prices and evaluate holdings valuations
    let totalInvestedValue = 0;
    let totalCurrentValue = portfolio.cashBalance;
    const refreshedAssets = [];

    for (const asset of portfolio.assets) {
      const livePrice = getCurrentPrice(asset.symbol) || asset.averageBuyPrice;
      const currentVal = asset.quantity * livePrice;
      const costBasis = asset.quantity * asset.averageBuyPrice;
      
      totalInvestedValue += costBasis;
      totalCurrentValue += currentVal;

      refreshedAssets.push({
        _id: asset._id,
        symbol: asset.symbol,
        name: asset.name,
        type: asset.type,
        averageBuyPrice: asset.averageBuyPrice,
        quantity: asset.quantity,
        currentPrice: livePrice,
        totalCost: parseFloat(costBasis.toFixed(2)),
        totalValue: parseFloat(currentVal.toFixed(2)),
        pnl: parseFloat((currentVal - costBasis).toFixed(2)),
        pnlPercent: parseFloat((costBasis === 0 ? 0 : ((livePrice - asset.averageBuyPrice) / asset.averageBuyPrice * 100)).toFixed(2))
      });
    }

    const netProfit = totalCurrentValue - (totalInvestedValue + portfolio.cashBalance); // net relative return
    const roi = totalInvestedValue === 0 ? 0 : parseFloat((netProfit / totalInvestedValue * 100).toFixed(2));

    res.json({
      _id: portfolio._id,
      cashBalance: parseFloat(portfolio.cashBalance.toFixed(2)),
      totalAssetsValue: parseFloat((totalCurrentValue - portfolio.cashBalance).toFixed(2)),
      totalPortfolioValue: parseFloat(totalCurrentValue.toFixed(2)),
      roi,
      assets: refreshedAssets
    });
  } catch (error) {
    next(error);
  }
});

// @desc    Execute a manual buy/sell trade order
// @route   POST /api/portfolio/trade
router.post('/trade', protect, async (req, res, next) => {
  const { symbol, side, quantity } = req.body;
  if (!symbol || !side || !quantity || quantity <= 0) {
    return res.status(400).json({ message: 'Invalid trade request: Missing symbol, side, or quantity.' });
  }

  const livePrice = getCurrentPrice(symbol);
  if (!livePrice) {
    return res.status(404).json({ message: `Cannot resolve market price for asset ${symbol}.` });
  }

  const cost = livePrice * quantity;
  const userIp = req.ip || req.headers['x-forwarded-for'] || '127.0.0.1';

  try {
    // 1. Fraud check (Volume limits or bot rate limit violations)
    const anomaly = await checkTradeActivityAnomaly(req.user._id, symbol, quantity, cost, userIp);
    if (anomaly && anomaly.flagged && anomaly.reason === 'bot_velocity_anomaly') {
      return res.status(429).json({ message: 'Trade rejected. Security Alert: Automated trading velocity threshold violated.' });
    }

    let portfolio = await Portfolio.findOne({ user: req.user._id });
    if (!portfolio) {
      portfolio = new Portfolio({ user: req.user._id, assets: [], cashBalance: 100000 });
    }

    if (side === 'BUY') {
      if (portfolio.cashBalance < cost) {
        return res.status(400).json({ message: `Insufficient paper funds. Total cost $${cost.toFixed(2)}, available cash $${portfolio.cashBalance.toFixed(2)}` });
      }

      // Execute BUY
      portfolio.cashBalance -= cost;
      const assetIndex = portfolio.assets.findIndex(a => a.symbol === symbol.toUpperCase());
      
      if (assetIndex > -1) {
        const existing = portfolio.assets[assetIndex];
        const newQty = existing.quantity + quantity;
        const newCost = (existing.averageBuyPrice * existing.quantity) + cost;
        existing.averageBuyPrice = newCost / newQty;
        existing.quantity = newQty;
      } else {
        portfolio.assets.push({
          symbol: symbol.toUpperCase(),
          name: `${symbol} simulated`,
          type: (symbol === 'BTC' || symbol === 'ETH' || symbol === 'SOL' || symbol === 'BNB' || symbol === 'DOGE') ? 'crypto' : 'stock',
          averageBuyPrice: livePrice,
          quantity
        });
      }
    } else {
      // Execute SELL
      const assetIndex = portfolio.assets.findIndex(a => a.symbol === symbol.toUpperCase());
      if (assetIndex === -1 || portfolio.assets[assetIndex].quantity < quantity) {
        return res.status(400).json({ message: `Insufficient holdings. You do not hold enough ${symbol} to sell.` });
      }

      portfolio.cashBalance += cost;
      portfolio.assets[assetIndex].quantity -= quantity;

      if (portfolio.assets[assetIndex].quantity <= 0.0001) {
        portfolio.assets.splice(assetIndex, 1);
      }
    }

    await portfolio.save();

    // 2. Save Transaction log
    const transaction = new Transaction({
      user: req.user._id,
      symbol: symbol.toUpperCase(),
      type: side.toUpperCase(),
      assetType: (symbol === 'BTC' || symbol === 'ETH' || symbol === 'SOL' || symbol === 'BNB' || symbol === 'DOGE') ? 'crypto' : 'stock',
      quantity,
      price: livePrice,
      totalAmount: cost
    });
    await transaction.save();

    // 3. Notification log
    const alert = new Notification({
      user: req.user._id,
      title: `Order Executed: ${side.toUpperCase()} ${symbol.toUpperCase()}`,
      message: `You successfully transacted ${quantity} ${symbol} @ $${livePrice} for $${cost.toFixed(2)}.`,
      type: 'signal'
    });
    await alert.save();

    res.json({
      success: true,
      message: `Successfully executed manual ${side} order for ${quantity} ${symbol}.`,
      cashBalance: portfolio.cashBalance,
      transaction
    });
  } catch (error) {
    next(error);
  }
});

// @desc    Deposit simulated paper funds
// @route   POST /api/portfolio/fund
router.post('/fund', protect, async (req, res, next) => {
  const { amount } = req.body;
  if (!amount || amount <= 0) {
    return res.status(400).json({ message: 'Invalid deposit amount.' });
  }

  try {
    let portfolio = await Portfolio.findOne({ user: req.user._id });
    if (!portfolio) {
      portfolio = new Portfolio({ user: req.user._id, assets: [], cashBalance: 100000 });
    }

    portfolio.cashBalance += parseFloat(amount);
    await portfolio.save();

    const alert = new Notification({
      user: req.user._id,
      title: 'Funds Deposited Successfully',
      message: `Simulated paper cash account credited with $${parseFloat(amount).toLocaleString()}.`,
      type: 'system'
    });
    await alert.save();

    res.json({ success: true, cashBalance: portfolio.cashBalance });
  } catch (error) {
    next(error);
  }
});

// @desc    Get user's transactions logs
// @route   GET /api/portfolio/transactions
router.get('/transactions', protect, async (req, res, next) => {
  try {
    const list = await Transaction.find({ user: req.user._id }).sort({ timestamp: -1 }).limit(30);
    res.json(list);
  } catch (error) {
    next(error);
  }
});

export default router;
