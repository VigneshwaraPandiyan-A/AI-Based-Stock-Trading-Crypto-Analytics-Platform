import mongoose from 'mongoose';

const marketDataSchema = new mongoose.Schema(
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
      enum: ['stock', 'crypto'],
      required: true,
    },
    time: {
      type: Date,
      required: true,
      index: true,
    },
    open: {
      type: Number,
      required: true,
    },
    high: {
      type: Number,
      required: true,
    },
    low: {
      type: Number,
      required: true,
    },
    close: {
      type: Number,
      required: true,
    },
    volume: {
      type: Number,
      required: true,
    },
  },
  {
    timestamps: true,
  }
);

// Compound index for efficient historical bar lookups
marketDataSchema.index({ symbol: 1, time: -1 });

const MarketData = mongoose.model('MarketData', marketDataSchema);
export default MarketData;
