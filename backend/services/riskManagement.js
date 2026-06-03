import Portfolio from '../models/Portfolio.js';
import MarketData from '../models/MarketData.js';
import RiskAnalytics from '../models/RiskAnalytics.js';

// Calculate risk analytics report for a specific user
export const calculatePortfolioRisk = async (userId) => {
  try {
    // 1. Fetch user portfolio
    const portfolio = await Portfolio.findOne({ user: userId });
    if (!portfolio || portfolio.assets.length === 0) {
      return {
        portfolioRiskScore: 20,
        volatility: 0,
        sharpeRatio: 0,
        valueAtRisk: 0,
        drawdown: 0,
        diversificationScore: 100,
        message: 'Empty portfolio. Risk is minimal.'
      };
    }

    // 2. Fetch prices and standard deviations
    let totalPortfolioVal = portfolio.cashBalance;
    const assetAllocations = []; // { symbol, weight, currentVal }
    
    // Evaluate holding value
    for (const asset of portfolio.assets) {
      // Find latest close price in DB
      const latestBar = await MarketData.findOne({ symbol: asset.symbol }).sort({ time: -1 });
      const currentPrice = latestBar ? latestBar.close : asset.averageBuyPrice;
      const val = asset.quantity * currentPrice;
      totalPortfolioVal += val;
      
      assetAllocations.push({
        symbol: asset.symbol,
        quantity: asset.quantity,
        currentVal: val,
        averageBuyPrice: asset.averageBuyPrice,
        currentPrice
      });
    }

    if (totalPortfolioVal === portfolio.cashBalance) {
      // Portfolio contains only cash
      return {
        portfolioRiskScore: 10,
        volatility: 0,
        sharpeRatio: 3.5, // cash has excellent relative safety
        valueAtRisk: 0,
        drawdown: 0,
        diversificationScore: 100
      };
    }

    // Assign allocations weights
    assetAllocations.forEach(asset => {
      asset.weight = asset.currentVal / totalPortfolioVal;
    });

    // 3. Compute simple portfolio volatility & correlation risk
    // Since correlation matrices are highly dynamic, we can estimate volatility based on weighted individual standard deviations
    let weightedVol = 0;
    let singleAssetConcentration = 0;
    
    for (const asset of assetAllocations) {
      // Calculate standard deviation of historical prices (up to 30 recent bars)
      const bars = await MarketData.find({ symbol: asset.symbol }).sort({ time: -1 }).limit(30);
      
      let assetVol = 0.20; // default estimated 20% annual volatility
      if (bars.length > 5) {
        const prices = bars.map(b => b.close);
        const mean = prices.reduce((a, b) => a + b, 0) / prices.length;
        const variance = prices.reduce((a, b) => a + Math.pow(b - mean, 2), 0) / prices.length;
        const stdDev = Math.sqrt(variance);
        assetVol = mean === 0 ? 0.20 : stdDev / mean; // normalized historical volatility
      }
      
      weightedVol += asset.weight * assetVol;
      singleAssetConcentration = Math.max(singleAssetConcentration, asset.weight);
    }

    // 4. Calculate Sharpe Ratio
    // Formula: (Expected Return - Risk Free Rate) / Volatility
    // Estimate portfolio return based on weighted asset returns relative to entry prices
    let totalReturnRatio = 0;
    assetAllocations.forEach(asset => {
      const ret = (asset.currentPrice - asset.averageBuyPrice) / asset.averageBuyPrice;
      totalReturnRatio += asset.weight * ret;
    });
    
    const riskFreeRate = 0.045; // 4.5% Treasury yield standard
    const sharpeRatio = weightedVol === 0 ? 0 : parseFloat(((totalReturnRatio - riskFreeRate) / weightedVol).toFixed(2));

    // 5. Calculate Value at Risk (VaR)
    // 95% Confidence 1-day VaR = Weight * Z_0.95 * Volatility
    // Z-score for 95% = 1.645
    const valueAtRisk = parseFloat((totalPortfolioVal * 1.645 * (weightedVol / Math.sqrt(252))).toFixed(2));
    const valueAtRiskPct = parseFloat(((valueAtRisk / totalPortfolioVal) * 100).toFixed(2));

    // 6. Diversification Score
    // Decreases if portfolio is concentrated in a single asset or single category
    let diversificationScore = Math.max(10, Math.floor(100 - (singleAssetConcentration * 80)));
    // Add small bonus for multiple assets
    if (assetAllocations.length >= 3) diversificationScore = Math.min(100, diversificationScore + 15);

    // 7. Maximum Drawdown (Peak to Trough decline)
    // Estimate based on historical worst-performing asset volatility limit
    const worstDecline = Math.max(...assetAllocations.map(a => Math.max(0, (a.averageBuyPrice - a.currentPrice) / a.averageBuyPrice)));
    const maxDrawdownPct = parseFloat((worstDecline * 100).toFixed(2));

    // 8. Overall Risk Score (0 to 100)
    // High volatility, low diversification, and high drawdowns increase this score
    let riskScore = Math.floor((weightedVol * 120) + (singleAssetConcentration * 40) + (maxDrawdownPct * 0.4));
    riskScore = Math.max(10, Math.min(99, riskScore)); // Clamp between 10 and 99

    // Save calculation report to DB
    const report = new RiskAnalytics({
      user: userId,
      portfolioRiskScore: riskScore,
      volatility: parseFloat((weightedVol * 100).toFixed(2)), // in %
      sharpeRatio,
      valueAtRisk: valueAtRiskPct, // Var % of portfolio
      drawdown: maxDrawdownPct,
      diversificationScore
    });
    
    await report.save();

    return report;
  } catch (err) {
    console.error('Failed to calculate portfolio risk analytics:', err.message);
    return {
      portfolioRiskScore: 50,
      volatility: 15,
      sharpeRatio: 1.2,
      valueAtRisk: 4.5,
      drawdown: 8.2,
      diversificationScore: 60,
      error: err.message
    };
  }
};

// Calculate dynamic stop loss recommendation based on ATR
// A common trading rule is to place stop-loss at Entry Price - 2 * ATR
export const calculateDynamicStopLoss = (entryPrice, atrValue) => {
  const stopLoss = entryPrice - 2 * atrValue;
  const takeProfit = entryPrice + 3 * atrValue;
  return {
    stopLoss: parseFloat(stopLoss.toFixed(2)),
    takeProfit: parseFloat(takeProfit.toFixed(2))
  };
};
