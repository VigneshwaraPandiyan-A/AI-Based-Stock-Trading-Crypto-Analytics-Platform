import MarketData from '../models/MarketData.js';

// Configuration for assets with initial prices and volatilities
export const ASSETS = {
  // Stocks
  AAPL: { name: 'Apple Inc.', type: 'stock', basePrice: 185.00, volatility: 0.15, drift: 0.01 },
  TSLA: { name: 'Tesla Inc.', type: 'stock', basePrice: 175.00, volatility: 0.35, drift: 0.02 },
  NVDA: { name: 'NVIDIA Corp.', type: 'stock', basePrice: 920.00, volatility: 0.40, drift: 0.05 },
  MSFT: { name: 'Microsoft Corp.', type: 'stock', basePrice: 425.00, volatility: 0.12, drift: 0.01 },
  AMZN: { name: 'Amazon.com Inc.', type: 'stock', basePrice: 180.00, volatility: 0.20, drift: 0.015 },
  // Cryptocurrencies
  BTC: { name: 'Bitcoin', type: 'crypto', basePrice: 67500.00, volatility: 0.50, drift: 0.03 },
  ETH: { name: 'Ethereum', type: 'crypto', basePrice: 3500.00, volatility: 0.55, drift: 0.025 },
  SOL: { name: 'Solana', type: 'crypto', basePrice: 165.00, volatility: 0.80, drift: 0.04 },
  BNB: { name: 'BNB', type: 'crypto', basePrice: 590.00, volatility: 0.45, drift: 0.02 },
  DOGE: { name: 'Dogecoin', type: 'crypto', basePrice: 0.16, volatility: 0.95, drift: 0.01 },
};

// Internal cache for live tracking
const currentPrices = {};
const currentCandles = {};
let ioInstance = null;

// Normal distribution random generator (Box-Muller transform)
const randomNormal = () => {
  let u = 0, v = 0;
  while(u === 0) u = Math.random();
  while(v === 0) v = Math.random();
  return Math.sqrt(-2.0 * Math.log(u)) * Math.cos(2.0 * Math.PI * v);
};

// Initialize price feed cache
export const initSimulator = async (io) => {
  ioInstance = io;
  console.log('Market Simulator Initializing...');

  const now = new Date();
  
  for (const [symbol, spec] of Object.entries(ASSETS)) {
    currentPrices[symbol] = spec.basePrice;
    
    // Create initial 1m candle state
    currentCandles[symbol] = {
      open: spec.basePrice,
      high: spec.basePrice,
      low: spec.basePrice,
      close: spec.basePrice,
      volume: 0,
      timestamp: new Date(now.getFullYear(), now.getMonth(), now.getDate(), now.getHours(), now.getMinutes()),
    };

    // Pre-populate DB with some historical candles if collection is empty
    try {
      const count = await MarketData.countDocuments({ symbol });
      if (count === 0) {
        console.log(`Generating simulated historical candles for ${symbol}...`);
        const historicalBars = [];
        let price = spec.basePrice;
        
        // Generate 100 historical 1-minute bars
        for (let i = 100; i > 0; i--) {
          const barTime = new Date(now.getTime() - i * 60 * 1000);
          
          // Geometric Brownian Motion step for historical representation
          const dt = 1/252; // daily scale relative step
          const mu = spec.drift;
          const sigma = spec.volatility;
          const epsilon = randomNormal();
          
          const change = price * (mu * dt + sigma * Math.sqrt(dt) * epsilon);
          const open = price;
          price = Math.max(0.001, price + change);
          const close = price;
          
          const high = Math.max(open, close) * (1 + Math.random() * 0.005);
          const low = Math.min(open, close) * (1 - Math.random() * 0.005);
          const volume = Math.floor(Math.random() * 10000 + 1000) * (spec.type === 'crypto' ? 0.1 : 1);

          historicalBars.push({
            symbol,
            type: spec.type,
            time: barTime,
            open,
            high,
            low,
            close,
            volume,
          });
        }
        await MarketData.insertMany(historicalBars);
      }
    } catch (err) {
      console.error(`Failed to pre-seed historical bars for ${symbol}:`, err.message);
    }
  }

  // Start tick interval (every 2 seconds)
  setInterval(processTick, 2000);
};

// Process simulated tick
const processTick = async () => {
  if (!ioInstance) return;

  const now = new Date();
  const currentMinute = new Date(now.getFullYear(), now.getMonth(), now.getDate(), now.getHours(), now.getMinutes());
  const tickData = {};

  for (const [symbol, spec] of Object.entries(ASSETS)) {
    const prevPrice = currentPrices[symbol];
    
    // GBM Formula step: dS = S * (mu*dt + sigma*sqrt(dt)*W)
    const dt = 2 / (365 * 24 * 60 * 60); // 2 second step scaled to annual periods
    const epsilon = randomNormal();
    const driftTerm = spec.drift * dt;
    const diffusionTerm = spec.volatility * Math.sqrt(dt) * epsilon;
    
    const priceChange = prevPrice * (driftTerm + diffusionTerm);
    let newPrice = prevPrice + priceChange;
    newPrice = Math.max(symbol === 'DOGE' ? 0.01 : 1.0, newPrice); // Keep positive floor

    currentPrices[symbol] = parseFloat(newPrice.toFixed(symbol === 'DOGE' ? 4 : 2));

    // Update ongoing 1-minute candlestick
    const candle = currentCandles[symbol];
    
    // Check if new minute has started
    if (currentMinute.getTime() > candle.timestamp.getTime()) {
      // 1. Save completed candle to database
      try {
        const closedCandle = new MarketData({
          symbol,
          type: spec.type,
          time: candle.timestamp,
          open: candle.open,
          high: candle.high,
          low: candle.low,
          close: candle.close,
          volume: Math.max(10, Math.floor(candle.volume)),
        });
        await closedCandle.save();
        
        // Trigger automated systems callback (AI Predictions, Indicators, Bots)
        if (onCandleCloseCallback) {
          onCandleCloseCallback(symbol, closedCandle);
        }
      } catch (err) {
        console.error(`Error saving candle for ${symbol}:`, err.message);
      }

      // 2. Initialize new candle
      candle.open = prevPrice;
      candle.high = Math.max(prevPrice, newPrice);
      candle.low = Math.min(prevPrice, newPrice);
      candle.close = newPrice;
      candle.volume = Math.random() * 500;
      candle.timestamp = currentMinute;
    } else {
      // Still in same minute, update highs/lows/close
      candle.high = parseFloat(Math.max(candle.high, newPrice).toFixed(symbol === 'DOGE' ? 4 : 2));
      candle.low = parseFloat(Math.min(candle.low, newPrice).toFixed(symbol === 'DOGE' ? 4 : 2));
      candle.close = newPrice;
      candle.volume += Math.random() * 80;
    }

    // Dynamic order book generation
    const spread = newPrice * 0.0005;
    const asks = [];
    const bids = [];
    for (let i = 1; i <= 5; i++) {
      asks.push({ price: parseFloat((newPrice + spread * i).toFixed(symbol === 'DOGE' ? 4 : 2)), size: parseFloat((Math.random() * 5 + 0.1).toFixed(3)) });
      bids.push({ price: parseFloat((newPrice - spread * i).toFixed(symbol === 'DOGE' ? 4 : 2)), size: parseFloat((Math.random() * 5 + 0.1).toFixed(3)) });
    }

    tickData[symbol] = {
      price: newPrice,
      change24h: parseFloat(((newPrice - spec.basePrice) / spec.basePrice * 100).toFixed(2)),
      high24h: parseFloat((Math.max(spec.basePrice * 1.1, newPrice)).toFixed(symbol === 'DOGE' ? 4 : 2)),
      low24h: parseFloat((Math.min(spec.basePrice * 0.9, newPrice)).toFixed(symbol === 'DOGE' ? 4 : 2)),
      volume24h: Math.floor(candle.volume * 60),
      orderBook: { asks, bids },
      candle: {
        open: candle.open,
        high: candle.high,
        low: candle.low,
        close: candle.close,
        volume: Math.floor(candle.volume),
        time: candle.timestamp,
      }
    };
  }

  // Broadcast ticks to standard socket listeners
  ioInstance.emit('market-ticks', tickData);
};

// Global callback triggered when a 1m candle closes
let onCandleCloseCallback = null;
export const registerOnCandleClose = (callback) => {
  onCandleCloseCallback = callback;
};

// Export price state getter
export const getCurrentPrice = (symbol) => {
  return currentPrices[symbol] || ASSETS[symbol]?.basePrice || 0;
};

export const getPrices = () => currentPrices;
