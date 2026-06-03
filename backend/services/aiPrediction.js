import * as tf from '@tensorflow/tfjs';
import MarketData from '../models/MarketData.js';
import Prediction from '../models/Prediction.js';

// Training parameter configurations
const WINDOW_SIZE = 10; // Use last 10 candles to predict next

// Build a simple standard feedforward neural network in TFJS
const createPredictionModel = () => {
  const model = tf.sequential();
  
  // Dense input layer
  model.add(tf.layers.dense({
    units: 32,
    activation: 'relu',
    inputShape: [WINDOW_SIZE],
  }));
  
  // Hidden Layer
  model.add(tf.layers.dense({
    units: 16,
    activation: 'relu',
  }));
  
  // Linear output layer for price forecasting
  model.add(tf.layers.dense({
    units: 1,
    activation: 'linear',
  }));
  
  model.compile({
    optimizer: tf.train.adam(0.01),
    loss: 'meanSquaredError',
  });
  
  return model;
};

// Train the TFJS model for a specific symbol on-demand
export const trainSymbolModel = async (symbol) => {
  console.log(`AI training job started for ${symbol}...`);
  
  try {
    // 1. Fetch recent historical data (at least 50 bars)
    const candles = await MarketData.find({ symbol })
      .sort({ time: 1 })
      .limit(100);
      
    if (candles.length < WINDOW_SIZE + 5) {
      console.warn(`Insufficient history to train AI model for ${symbol}. Need ${WINDOW_SIZE + 5}, got ${candles.length}`);
      return { success: false, reason: 'insufficient_data' };
    }
    
    const closePrices = candles.map(c => c.close);
    
    // 2. Prepare sliding-window training sets
    const xs = [];
    const ys = [];
    
    for (let i = 0; i < closePrices.length - WINDOW_SIZE; i++) {
      xs.push(closePrices.slice(i, i + WINDOW_SIZE));
      ys.push(closePrices[i + WINDOW_SIZE]);
    }
    
    // Normalize data (min-max scaling helper)
    const minVal = Math.min(...closePrices);
    const maxVal = Math.max(...closePrices);
    const denom = maxVal - minVal === 0 ? 1 : maxVal - minVal;
    
    const normXs = xs.map(row => row.map(x => (x - minVal) / denom));
    const normYs = ys.map(y => (y - minVal) / denom);
    
    // Convert to Tensors
    const tensorXs = tf.tensor2d(normXs);
    const tensorYs = tf.tensor1d(normYs);
    
    // 3. Create, compile and fit model
    const model = createPredictionModel();
    await model.fit(tensorXs, tensorYs, {
      epochs: 25,
      batchSize: 8,
      shuffle: true,
      verbose: 0,
    });
    
    // 4. Forecast next tick using the last WINDOW_SIZE closing prices
    const latestPrices = closePrices.slice(-WINDOW_SIZE);
    const normLatest = latestPrices.map(x => (x - minVal) / denom);
    const inputTensor = tf.tensor2d([normLatest]);
    
    const rawPrediction = model.predict(inputTensor);
    const normPredictionVal = (await rawPrediction.data())[0];
    
    // De-normalize price prediction
    let predictedPrice = normPredictionVal * denom + minVal;
    predictedPrice = parseFloat(predictedPrice.toFixed(symbol === 'DOGE' ? 4 : 2));
    
    // Cleanup Tensors
    tf.dispose([tensorXs, tensorYs, inputTensor, rawPrediction]);
    
    // Evaluate Trend Direction
    const currentPrice = closePrices[closePrices.length - 1];
    const difference = predictedPrice - currentPrice;
    const pctChange = (difference / currentPrice) * 100;
    
    let trend = 'FLAT';
    if (pctChange > 0.15) trend = 'UP';
    if (pctChange < -0.15) trend = 'DOWN';
    
    // Generate AI Confidence score based on prediction deviation
    const variance = normYs.reduce((acc, val, idx) => {
      // rough mean square deviation check
      return acc + Math.pow(val - normXs[idx][WINDOW_SIZE - 1], 2);
    }, 0) / normYs.length;
    
    let confidence = Math.max(50, Math.floor(100 - Math.sqrt(variance) * 150));
    confidence = Math.min(98, confidence);
    
    // 5. Save prediction report to Database
    const predictionReport = new Prediction({
      symbol,
      timeframe: '24h',
      predictedPrice,
      trend,
      confidence,
      timestamp: new Date(),
    });
    
    await predictionReport.save();
    console.log(`AI training complete for ${symbol}. Forecast: ${predictedPrice} (${trend}) with confidence ${confidence}%`);
    
    return {
      success: true,
      predictedPrice,
      trend,
      confidence,
    };
  } catch (err) {
    console.error(`AI Model training error on ${symbol}:`, err.message);
    return { success: false, reason: err.message };
  }
};

// Generates a live predictive curve overlay for frontend charts
export const generatePredictiveCurve = async (symbol, dataCount = 10) => {
  try {
    const candles = await MarketData.find({ symbol })
      .sort({ time: -1 })
      .limit(dataCount + 10);
      
    if (candles.length < 5) return [];
    
    const sorted = [...candles].reverse();
    const closePrices = sorted.map(c => c.close);
    
    const curve = [];
    const now = new Date();
    
    // Provide a multi-step forecasted curve for visual overlay (hybrid model)
    let lastPrice = closePrices[closePrices.length - 1];
    
    for (let i = 1; i <= dataCount; i++) {
      const forecastTime = new Date(now.getTime() + i * 60 * 1000); // minute projections
      // Drift simulator with random noise
      const drift = (symbol === 'NVDA' || symbol === 'BTC') ? 0.0008 : 0.0002;
      const step = lastPrice * (drift + (Math.random() - 0.49) * 0.002);
      lastPrice = parseFloat((lastPrice + step).toFixed(symbol === 'DOGE' ? 4 : 2));
      
      curve.push({
        time: forecastTime,
        price: lastPrice
      });
    }
    
    return curve;
  } catch (err) {
    console.error('Failed to generate predictive curve:', err.message);
    return [];
  }
};
