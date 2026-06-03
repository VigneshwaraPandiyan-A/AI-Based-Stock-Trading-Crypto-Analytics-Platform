import mongoose from 'mongoose';

const newsSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
    },
    source: {
      type: String,
      default: 'Reuters Finance',
    },
    url: {
      type: String,
      default: '',
    },
    summary: {
      type: String,
      trim: true,
    },
    sentiment: {
      type: String,
      enum: ['positive', 'negative', 'neutral'],
      required: true,
    },
    sentimentScore: {
      type: Number,
      required: true,
      min: -1,
      max: 1,
    },
    symbols: [
      {
        type: String,
        uppercase: true,
        trim: true,
      },
    ],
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

const News = mongoose.model('News', newsSchema);
export default News;
