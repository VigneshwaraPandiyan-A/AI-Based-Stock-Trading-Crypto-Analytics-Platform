import mongoose from 'mongoose';

const predictionSchema = new mongoose.Schema(
  {
    symbol: {
      type: String,
      required: true,
      uppercase: true,
      trim: true,
      index: true,
    },
    timeframe: {
      type: String,
      enum: ['1h', '24h'],
      default: '24h',
    },
    predictedPrice: {
      type: Number,
      required: true,
    },
    trend: {
      type: String,
      enum: ['UP', 'DOWN', 'FLAT'],
      required: true,
    },
    confidence: {
      type: Number,
      required: true,
      min: 0,
      max: 100,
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

const Prediction = mongoose.model('Prediction', predictionSchema);
export default Prediction;
