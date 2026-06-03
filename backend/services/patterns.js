// Candlestick Pattern Recognition Engine

export const detectPatterns = (candles) => {
  if (candles.length < 5) return [];

  const detected = [];
  
  // Get the most recent candles (0 is oldest, last element is newest/current)
  const len = candles.length;
  const c1 = candles[len - 1]; // Current candle
  const c2 = candles[len - 2]; // Previous candle
  const c3 = candles[len - 3]; // Two candles ago

  // Pre-calculate candle properties
  const body = (c) => Math.abs(c.close - c.open);
  const range = (c) => Math.max(0.001, c.high - c.low);
  const upperShadow = (c) => c.high - Math.max(c.open, c.close);
  const lowerShadow = (c) => Math.min(c.open, c.close) - c.low;
  const isBullish = (c) => c.close >= c.open;
  const isBearish = (c) => c.close < c.open;

  // 1. Doji Detection (Open/Close nearly equal)
  if (body(c1) <= 0.05 * range(c1)) {
    detected.push({
      pattern: 'Doji',
      sentiment: 'neutral',
      confidence: 85,
      description: 'Indecision bar: Open and close are virtually identical.'
    });
  }

  // 2. Hammer Detection (Reversal after downtrend)
  // Long lower shadow, tiny body, minimal upper shadow
  if (lowerShadow(c1) >= 2 * body(c1) && upperShadow(c1) <= 0.1 * body(c1) && range(c1) > 0) {
    // Check if it's following a bearish or negative movement
    const isDownTrend = c2.close < c3.close;
    detected.push({
      pattern: 'Hammer',
      sentiment: 'bullish',
      confidence: isDownTrend ? 90 : 70,
      description: 'Bullish Reversal: Strong rejection of lower prices.'
    });
  }

  // 3. Shooting Star Detection (Reversal after uptrend)
  // Long upper shadow, tiny body, minimal lower shadow
  if (upperShadow(c1) >= 2 * body(c1) && lowerShadow(c1) <= 0.1 * body(c1) && range(c1) > 0) {
    const isUpTrend = c2.close > c3.close;
    detected.push({
      pattern: 'Shooting Star',
      sentiment: 'bearish',
      confidence: isUpTrend ? 90 : 70,
      description: 'Bearish Reversal: Sellers rejected high prices aggressively.'
    });
  }

  // 4. Engulfing Patterns (Double Bar Reversal)
  if (isBearish(c2) && isBullish(c1)) {
    if (c1.close > c2.open && c1.open < c2.close) {
      detected.push({
        pattern: 'Bullish Engulfing',
        sentiment: 'bullish',
        confidence: 95,
        description: 'Strong Reversal: Buyers completely overwhelmed previous sellers.'
      });
    }
  } else if (isBullish(c2) && isBearish(c1)) {
    if (c1.close < c2.open && c1.open > c2.close) {
      detected.push({
        pattern: 'Bearish Engulfing',
        sentiment: 'bearish',
        confidence: 95,
        description: 'Strong Reversal: Sellers completely overwhelmed previous buyers.'
      });
    }
  }

  // 5. Harami Patterns (Double Bar Consolidation)
  if (isBearish(c2) && isBullish(c1)) {
    if (c1.close < c2.open && c1.open > c2.close && body(c1) < 0.6 * body(c2)) {
      detected.push({
        pattern: 'Bullish Harami',
        sentiment: 'bullish',
        confidence: 80,
        description: 'Reversal Warning: Declining downward momentum contained in mother bar.'
      });
    }
  } else if (isBullish(c2) && isBearish(c1)) {
    if (c1.close > c2.open && c1.open < c2.close && body(c1) < 0.6 * body(c2)) {
      detected.push({
        pattern: 'Bearish Harami',
        sentiment: 'bearish',
        confidence: 80,
        description: 'Reversal Warning: Declining upward momentum contained in mother bar.'
      });
    }
  }

  // 6. Piercing Line Reversal
  if (isBearish(c2) && isBullish(c1)) {
    const prevBodyMidpoint = c2.close + body(c2) / 2;
    if (c1.open < c2.close && c1.close > prevBodyMidpoint && c1.close < c2.open) {
      detected.push({
        pattern: 'Piercing Line',
        sentiment: 'bullish',
        confidence: 85,
        description: 'Bullish Reversal: Prices gap down but close above midpoint of previous red bar.'
      });
    }
  }

  // 7. Morning Star (Three Bar Reversal)
  if (isBearish(c3) && body(c2) < 0.3 * body(c3) && isBullish(c1) && c1.close > (c3.close + body(c3) / 2)) {
    detected.push({
      pattern: 'Morning Star',
      sentiment: 'bullish',
      confidence: 95,
      description: 'Major Reversal: Bottom formation with transition from selling to heavy buying.'
    });
  }

  // 8. Evening Star (Three Bar Reversal)
  if (isBullish(c3) && body(c2) < 0.3 * body(c3) && isBearish(c1) && c1.close < (c3.open + body(c3) / 2)) {
    detected.push({
      pattern: 'Evening Star',
      sentiment: 'bearish',
      confidence: 95,
      description: 'Major Reversal: Top formation with transition from buying to heavy selling.'
    });
  }

  return detected;
};
