import mongoose from 'mongoose';

const signalSchema = new mongoose.Schema(
  {
    symbol: {
      type: String,
      required: true,
      uppercase: true,
      trim: true,
      index: true,
    },
    type: {
      type: String,
      enum: ['BUY', 'SELL', 'HOLD'],
      required: true,
    },
    confidence: {
      type: Number,
      required: true,
      min: 0,
      max: 100,
    },
    indicators: {
      rsi: Number,
      macd: Number,
      macdSignal: Number,
      ema20: Number,
      sma50: Number,
      bollingerUpper: Number,
      bollingerLower: Number,
    },
    timestamp: {
      type: Date,
      default: Date.now,
      index: true,
    },
  },
  {
    timestamps: true,
  }
);

const Signal = mongoose.model('Signal', signalSchema);
export default Signal;
