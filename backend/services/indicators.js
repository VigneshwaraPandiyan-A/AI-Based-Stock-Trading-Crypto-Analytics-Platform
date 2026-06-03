// Technical Indicator calculations

// 1. Simple Moving Average (SMA)
export const calculateSMA = (prices, period) => {
  if (prices.length < period) return Array(prices.length).fill(null);
  const sma = [];
  for (let i = 0; i < prices.length; i++) {
    if (i < period - 1) {
      sma.push(null);
    } else {
      const sum = prices.slice(i - period + 1, i + 1).reduce((a, b) => a + b, 0);
      sma.push(parseFloat((sum / period).toFixed(4)));
    }
  }
  return sma;
};

// 2. Exponential Moving Average (EMA)
export const calculateEMA = (prices, period) => {
  if (prices.length < period) return Array(prices.length).fill(null);
  const ema = [];
  const k = 2 / (period + 1);
  
  // First item is standard SMA
  let todayEma = prices.slice(0, period).reduce((a, b) => a + b, 0) / period;
  
  for (let i = 0; i < prices.length; i++) {
    if (i < period - 1) {
      ema.push(null);
    } else if (i === period - 1) {
      ema.push(parseFloat(todayEma.toFixed(4)));
    } else {
      todayEma = prices[i] * k + todayEma * (1 - k);
      ema.push(parseFloat(todayEma.toFixed(4)));
    }
  }
  return ema;
};

// 3. Relative Strength Index (RSI)
export const calculateRSI = (prices, period = 14) => {
  if (prices.length <= period) return Array(prices.length).fill(50); // Default neutral
  
  const rsi = Array(prices.length).fill(null);
  let gains = 0;
  let losses = 0;
  
  // Calculate first change averages
  for (let i = 1; i <= period; i++) {
    const diff = prices[i] - prices[i - 1];
    if (diff > 0) {
      gains += diff;
    } else {
      losses -= diff;
    }
  }
  
  let avgGain = gains / period;
  let avgLoss = losses / period;
  rsi[period] = avgLoss === 0 ? 100 : parseFloat((100 - 100 / (1 + avgGain / avgLoss)).toFixed(2));
  
  for (let i = period + 1; i < prices.length; i++) {
    const diff = prices[i] - prices[i - 1];
    let gain = 0;
    let loss = 0;
    
    if (diff > 0) {
      gain = diff;
    } else {
      loss = -diff;
    }
    
    avgGain = (avgGain * (period - 1) + gain) / period;
    avgLoss = (avgLoss * (period - 1) + loss) / period;
    
    rsi[i] = avgLoss === 0 ? 100 : parseFloat((100 - 100 / (1 + avgGain / avgLoss)).toFixed(2));
  }
  
  // Fill initial nulls with first calculated value or 50
  const firstVal = rsi.find(x => x !== null) || 50;
  for (let i = 0; i < period; i++) {
    rsi[i] = firstVal;
  }
  
  return rsi;
};

// 4. Moving Average Convergence Divergence (MACD)
export const calculateMACD = (prices, slowPeriod = 26, fastPeriod = 12, signalPeriod = 9) => {
  const emaSlow = calculateEMA(prices, slowPeriod);
  const emaFast = calculateEMA(prices, fastPeriod);
  
  const macdLine = [];
  for (let i = 0; i < prices.length; i++) {
    if (emaSlow[i] === null || emaFast[i] === null) {
      macdLine.push(null);
    } else {
      macdLine.push(parseFloat((emaFast[i] - emaSlow[i]).toFixed(4)));
    }
  }
  
  // Calculate Signal Line (EMA of MACD Line)
  const validMacdStartIndex = macdLine.findIndex(x => x !== null);
  const validMacdValues = macdLine.slice(validMacdStartIndex);
  const rawSignal = calculateEMA(validMacdValues, signalPeriod);
  
  const signalLine = Array(validMacdStartIndex).fill(null).concat(rawSignal);
  const histogram = [];
  
  for (let i = 0; i < prices.length; i++) {
    if (macdLine[i] === null || signalLine[i] === null) {
      histogram.push(null);
    } else {
      histogram.push(parseFloat((macdLine[i] - signalLine[i]).toFixed(4)));
    }
  }
  
  return {
    macdLine: macdLine.map(x => x || 0),
    signalLine: signalLine.map(x => x || 0),
    histogram: histogram.map(x => x || 0)
  };
};

// 5. Bollinger Bands (BB)
export const calculateBollingerBands = (prices, period = 20, multiplier = 2) => {
  const sma = calculateSMA(prices, period);
  const upper = [];
  const lower = [];
  
  for (let i = 0; i < prices.length; i++) {
    if (sma[i] === null) {
      upper.push(prices[i]);
      lower.push(prices[i]);
    } else {
      const slice = prices.slice(i - period + 1, i + 1);
      const mean = sma[i];
      const variance = slice.reduce((a, b) => a + Math.pow(b - mean, 2), 0) / period;
      const stdDev = Math.sqrt(variance);
      
      upper.push(parseFloat((mean + multiplier * stdDev).toFixed(4)));
      lower.push(parseFloat((mean - multiplier * stdDev).toFixed(4)));
    }
  }
  
  return {
    middle: sma.map((x, idx) => x || prices[idx]),
    upper,
    lower
  };
};

// 6. Stochastic Oscillator
export const calculateStochastic = (candles, period = 14, dPeriod = 3) => {
  const kLine = [];
  
  for (let i = 0; i < candles.length; i++) {
    if (i < period - 1) {
      kLine.push(50); // Default placeholder
    } else {
      const slice = candles.slice(i - period + 1, i + 1);
      const highs = slice.map(c => c.high);
      const lows = slice.map(c => c.low);
      const highestHigh = Math.max(...highs);
      const lowestLow = Math.min(...lows);
      const currentClose = candles[i].close;
      
      const k = highestHigh === lowestLow ? 50 : ((currentClose - lowestLow) / (highestHigh - lowestLow)) * 100;
      kLine.push(parseFloat(k.toFixed(2)));
    }
  }
  
  const dLine = calculateSMA(kLine, dPeriod).map((x, idx) => x || kLine[idx]);
  
  return { "%K": kLine, "%D": dLine };
};

// 7. Average True Range (ATR)
export const calculateATR = (candles, period = 14) => {
  if (candles.length === 0) return [];
  const tr = [candles[0].high - candles[0].low];
  
  for (let i = 1; i < candles.length; i++) {
    const hl = candles[i].high - candles[i].low;
    const hpc = Math.abs(candles[i].high - candles[i - 1].close);
    const lpc = Math.abs(candles[i].low - candles[i - 1].close);
    tr.push(Math.max(hl, hpc, lpc));
  }
  
  const atr = calculateSMA(tr, period).map((x, idx) => x || tr[idx]);
  return atr;
};

// 8. Volume Weighted Average Price (VWAP)
export const calculateVWAP = (candles) => {
  let totalPV = 0;
  let totalVolume = 0;
  const vwap = [];
  
  for (let i = 0; i < candles.length; i++) {
    const typPrice = (candles[i].high + candles[i].low + candles[i].close) / 3;
    totalPV += typPrice * candles[i].volume;
    totalVolume += candles[i].volume;
    
    if (totalVolume === 0) {
      vwap.push(candles[i].close);
    } else {
      vwap.push(parseFloat((totalPV / totalVolume).toFixed(4)));
    }
  }
  return vwap;
};

// 9. Fibonacci Retracement Levels
export const calculateFibonacciLevels = (candles) => {
  if (candles.length === 0) return {};
  const closes = candles.map(c => c.close);
  const max = Math.max(...closes);
  const min = Math.min(...closes);
  const diff = max - min;
  
  return {
    level0: max,                 // Swing High
    level236: max - diff * 0.236,
    level382: max - diff * 0.382,
    level500: max - diff * 0.5,
    level618: max - diff * 0.618,
    level786: max - diff * 0.786,
    level100: min                // Swing Low
  };
};

// 10. Momentum
export const calculateMomentum = (prices, period = 10) => {
  const momentum = [];
  for (let i = 0; i < prices.length; i++) {
    if (i < period) {
      momentum.push(0);
    } else {
      momentum.push(parseFloat((prices[i] - prices[i - period]).toFixed(4)));
    }
  }
  return momentum;
};
