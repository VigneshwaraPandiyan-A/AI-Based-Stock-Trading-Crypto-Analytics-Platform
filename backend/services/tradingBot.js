import Portfolio from '../models/Portfolio.js';
import Transaction from '../models/Transaction.js';
import Notification from '../models/Notification.js';
import { getCurrentPrice } from './marketSimulator.js';

// Global register for active trading bots in-memory
const activeBots = {}; 
// Structure: { [userId]: { symbol, strategy, quantity, config: { rsiLow, rsiHigh }, active: true, logs: [] } }

export const getActiveBots = () => activeBots;

// Add logs to a user's running bot terminal feed
const appendBotLog = (userId, logLine) => {
  if (activeBots[userId]) {
    const timestamp = new Date().toLocaleTimeString();
    const formatted = `[${timestamp}] ${logLine}`;
    activeBots[userId].logs.push(formatted);
    // Keep logs small
    if (activeBots[userId].logs.length > 50) {
      activeBots[userId].logs.shift();
    }
  }
};

// Toggle Bot state (Start / Stop)
export const toggleBot = (userId, params) => {
  const { symbol, strategy, quantity, rsiLow = 30, rsiHigh = 70, active } = params;
  
  if (!active) {
    if (activeBots[userId]) {
      appendBotLog(userId, `SYSTEM: Bot execution terminated manually.`);
      activeBots[userId].active = false;
    }
    return { success: true, message: 'Bot stopped successfully', bot: activeBots[userId] };
  }

  // Start new bot simulation
  activeBots[userId] = {
    symbol,
    strategy,
    quantity: parseFloat(quantity),
    config: { rsiLow: parseFloat(rsiLow), rsiHigh: parseFloat(rsiHigh) },
    active: true,
    logs: [`[${new Date().toLocaleTimeString()}] SYSTEM: Initializing ${strategy} Bot for ${symbol} with ${quantity} sizing...`],
  };

  return { success: true, message: 'Bot started successfully', bot: activeBots[userId] };
};

// Process latest technical indicators on every candlestick close to evaluate triggers
export const evaluateBotStrategies = async (symbol, closedCandle, indicatorReport) => {
  const currentPrice = closedCandle.close;
  
  for (const [userId, bot] of Object.entries(activeBots)) {
    if (!bot.active || bot.symbol !== symbol) continue;
    
    appendBotLog(userId, `TICK: Price=${currentPrice} | Evaluating strategy conditions...`);
    
    try {
      const { strategy, quantity, config } = bot;
      let signalType = null; // 'BUY' | 'SELL' | null
      let reason = '';

      // --- STRATEGY 1: RSI Momentum ---
      if (strategy === 'RSI_MOMENTUM') {
        const rsi = indicatorReport.rsi;
        appendBotLog(userId, `ANALYSIS: Current RSI: ${rsi.toFixed(2)} (Borders: Buy < ${config.rsiLow}, Sell > ${config.rsiHigh})`);
        
        if (rsi < config.rsiLow) {
          signalType = 'BUY';
          reason = `RSI oversold trigger: Current RSI ${rsi.toFixed(2)} is below ${config.rsiLow}`;
        } else if (rsi > config.rsiHigh) {
          signalType = 'SELL';
          reason = `RSI overbought trigger: Current RSI ${rsi.toFixed(2)} is above ${config.rsiHigh}`;
        }
      } 
      
      // --- STRATEGY 2: EMA Crossover ---
      else if (strategy === 'EMA_CROSSOVER') {
        const ema20 = indicatorReport.ema20;
        const sma50 = indicatorReport.sma50;
        appendBotLog(userId, `ANALYSIS: Fast EMA20: ${ema20.toFixed(2)} | Slow SMA50: ${sma50.toFixed(2)}`);
        
        if (ema20 > sma50) {
          signalType = 'BUY';
          reason = `Bullish Golden Cross: Fast EMA20 (${ema20.toFixed(2)}) crossed above Slow SMA50 (${sma50.toFixed(2)})`;
        } else if (ema20 < sma50) {
          signalType = 'SELL';
          reason = `Bearish Death Cross: Fast EMA20 (${ema20.toFixed(2)}) crossed below Slow SMA50 (${sma50.toFixed(2)})`;
        }
      }
      
      // --- STRATEGY 3: Scalper Grid ---
      else {
        // Simple random oscillator grid
        if (Math.random() > 0.85) {
          signalType = Math.random() > 0.5 ? 'BUY' : 'SELL';
          reason = `Scalper Grid spacing threshold crossed at ${currentPrice}`;
        }
      }

      if (signalType) {
        await executeBotOrder(userId, symbol, signalType, quantity, currentPrice, reason);
      }
    } catch (err) {
      appendBotLog(userId, `ERROR: Strategy evaluation failed: ${err.message}`);
    }
  }
};

// Execute virtual trade for the bot
const executeBotOrder = async (userId, symbol, side, qty, price, triggerReason) => {
  appendBotLog(userId, `ORDER: Attempting to ${side} ${qty} ${symbol} at $${price}...`);
  
  try {
    // 1. Fetch user portfolio
    let portfolio = await Portfolio.findOne({ user: userId });
    if (!portfolio) {
      // Auto-create portfolio if missing
      portfolio = new Portfolio({ user: userId, assets: [], cashBalance: 100000 });
      await portfolio.save();
    }
    
    const cost = qty * price;
    
    if (side === 'BUY') {
      // Check cash balance
      if (portfolio.cashBalance < cost) {
        appendBotLog(userId, `ORDER REJECTED: Insufficient virtual cash balance. Needed $${cost.toFixed(2)}, available $${portfolio.cashBalance.toFixed(2)}`);
        return;
      }
      
      // Deduct cash and add asset
      portfolio.cashBalance -= cost;
      
      const existingAsset = portfolio.assets.find(a => a.symbol === symbol);
      if (existingAsset) {
        const totalQty = existingAsset.quantity + qty;
        const totalCost = (existingAsset.averageBuyPrice * existingAsset.quantity) + cost;
        existingAsset.averageBuyPrice = totalCost / totalQty;
        existingAsset.quantity = totalQty;
      } else {
        portfolio.assets.push({
          symbol,
          name: symbol + ' simulated',
          type: (symbol === 'BTC' || symbol === 'ETH' || symbol === 'SOL' || symbol === 'BNB' || symbol === 'DOGE') ? 'crypto' : 'stock',
          averageBuyPrice: price,
          quantity: qty,
        });
      }
    } else {
      // Sell order - check holdings
      const existingAsset = portfolio.assets.find(a => a.symbol === symbol);
      if (!existingAsset || existingAsset.quantity < qty) {
        appendBotLog(userId, `ORDER REJECTED: Insufficient asset holdings to SELL. Needed ${qty}, holding ${existingAsset ? existingAsset.quantity : 0}`);
        return;
      }
      
      // Debit asset and credit cash
      portfolio.cashBalance += cost;
      existingAsset.quantity -= qty;
      
      // Clear asset if zero
      if (existingAsset.quantity <= 0.0001) {
        portfolio.assets = portfolio.assets.filter(a => a.symbol !== symbol);
      }
    }
    
    await portfolio.save();
    
    // 2. Save Transaction history
    const tx = new Transaction({
      user: userId,
      symbol,
      type: side,
      assetType: (symbol === 'BTC' || symbol === 'ETH' || symbol === 'SOL' || symbol === 'BNB' || symbol === 'DOGE') ? 'crypto' : 'stock',
      quantity: qty,
      price,
      totalAmount: cost,
    });
    await tx.save();
    
    // 3. Create Notification
    const alert = new Notification({
      user: userId,
      title: `Bot Order Executed: ${side} ${symbol}`,
      message: `${triggerReason}. Transacted ${qty} ${symbol} @ $${price} for a total of $${cost.toFixed(2)}.`,
      type: 'signal',
    });
    await alert.save();
    
    appendBotLog(userId, `SUCCESS: ${side} order executed! Cash Balance: $${portfolio.cashBalance.toFixed(2)}. Reason: ${triggerReason}`);
  } catch (err) {
    appendBotLog(userId, `ERROR: Execution pipeline failed: ${err.message}`);
  }
};
