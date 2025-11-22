import mongoose from 'mongoose';

const portfolioAnalysisSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  analysisDate: {
    type: Date,
    required: true,
    default: Date.now
  },
  totalPortfolioValue: {
    type: Number,
    required: true
  },
  assetAllocation: [{
    category: String,
    percentage: Number,
    value: Number
  }],
  performanceMetrics: {
    totalReturn: Number,
    sharpeRatio: Number,
    volatility: Number,
    maxDrawdown: Number
  },
  predictions: {
    oneYear: Number,
    threeYear: Number,
    fiveYear: Number
  },
  recommendations: [{
    category: String,
    action: String,
    reason: String,
    priority: String
  }]
}, {
  timestamps: true
});

portfolioAnalysisSchema.index({ userId: 1, analysisDate: -1 });

export default mongoose.model('PortfolioAnalysis', portfolioAnalysisSchema);