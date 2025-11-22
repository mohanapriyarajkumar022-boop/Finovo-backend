//models/assetHistory.js
const mongoose = require('mongoose');

const assetHistorySchema = new mongoose.Schema({
  assetId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Asset',
    required: true
  },
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  date: {
    type: Date,
    required: true,
    default: Date.now
  },
  value: {
    type: Number,
    required: true
  },
  marketPrice: {
    type: Number,
    default: null
  },
  notes: {
    type: String,
    default: ''
  },
  type: {
    type: String,
    enum: ['manual_update', 'market_update', 'auto_calculation'],
    default: 'auto_calculation'
  }
}, {
  timestamps: true
});

// Compound index for efficient historical data retrieval
assetHistorySchema.index({ assetId: 1, date: -1 });
assetHistorySchema.index({ userId: 1, date: -1 });

module.exports = mongoose.model('AssetHistory', assetHistorySchema);