//models/asset.js
const mongoose = require('mongoose');

const assetSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },
  name: {
    type: String,
    required: true,
    trim: true
  },
  category: {
    type: String,
    enum: ['physical', 'financial', 'digital'],
    required: true
  },
  type: {
    type: String,
    enum: ['land', 'property', 'vehicle', 'gold', 'silver', 'stocks', 'bonds', 'mutual_funds', 'crypto', 'nft', 'domain'],
    required: true
  },
  purchasePrice: {
    type: Number,
    required: true,
    min: 0
  },
  currentValue: {
    type: Number,
    required: true,
    min: 0
  },
  quantity: {
    type: Number,
    required: true,
    default: 1,
    min: 0
  },
  purchaseDate: {
    type: Date,
    required: true
  },
  appreciationRate: {
    type: Number,
    default: 0,
    comment: 'Expected annual appreciation/depreciation rate in percentage'
  },
  location: {
    type: String,
    trim: true
  },
  description: {
    type: String,
    trim: true
  },
  // Market-specific fields
  tickerSymbol: String,
  isin: String,
  
  // Vehicle-specific fields
  vehicleDetails: {
    manufacturer: String,
    model: String,
    year: Number,
    mileage: Number
  },
  
  // Property-specific fields
  propertyDetails: {
    area: Number,
    areaUnit: { type: String, enum: ['sqft', 'sqm', 'acres'] },
    propertyType: { type: String, enum: ['residential', 'commercial', 'agricultural'] }
  },
  
  // Metadata
  lastUpdated: {
    type: Date,
    default: Date.now
  },
  isActive: {
    type: Boolean,
    default: true
  },
  
  // AI Forecast Cache
  aiForecasts: [{
    year: Number,
    estimatedValue: Number,
    confidence: Number,
    generatedAt: Date
  }],
  
  lastForecastUpdate: Date
}, {
  timestamps: true
});

// Index for faster queries
assetSchema.index({ userId: 1, category: 1 });
assetSchema.index({ userId: 1, type: 1 });

module.exports = mongoose.model('Asset', assetSchema);