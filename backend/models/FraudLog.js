import mongoose from 'mongoose';

const fraudLogSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      index: true,
    },
    ipAddress: {
      type: String,
      default: '',
    },
    eventType: {
      type: String,
      enum: ['suspicious_login', 'abnormal_trading', 'bot_velocity_anomaly', 'large_volume_spike'],
      required: true,
    },
    details: {
      type: String,
      required: true,
    },
    severity: {
      type: String,
      enum: ['low', 'medium', 'high'],
      default: 'low',
      index: true,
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

const FraudLog = mongoose.model('FraudLog', fraudLogSchema);
export default FraudLog;
