import mongoose from 'mongoose';

const riskAnalyticsSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    portfolioRiskScore: {
      type: Number,
      required: true,
      default: 50, // 0 to 100 indicator (Low to Critical Exposure)
    },
    volatility: {
      type: Number,
      required: true,
      default: 0, // annualized standard deviation
    },
    sharpeRatio: {
      type: Number,
      required: true,
      default: 0,
    },
    valueAtRisk: {
      type: Number,
      required: true,
      default: 0, // 95% historical Value at Risk
    },
    drawdown: {
      type: Number,
      required: true,
      default: 0, // Maximum peak-to-trough decline
    },
    diversificationScore: {
      type: Number,
      required: true,
      default: 100, // 0 to 100 scale (highly correlated to deeply diversified)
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

const RiskAnalytics = mongoose.model('RiskAnalytics', riskAnalyticsSchema);
export default RiskAnalytics;
