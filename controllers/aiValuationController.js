//controllers/aivaluationController.js
import Asset from '../models/Asset.js';
import AssetHistory from '../models/AssetHistory.js';

// AI-powered forecast generation for asset future value
export const generateForecast = async (req, res) => {
  try {
    const { id } = req.params;
    const { timeframe = '1year' } = req.query;
    
    const asset = await Asset.findOne({ 
      _id: id, 
      userId: req.user.id 
    });

    if (!asset) {
      return res.status(404).json({
        success: false,
        message: 'Asset not found'
      });
    }

    // Get historical data for analysis
    const history = await AssetHistory.find({ assetId: id })
      .sort({ date: -1 })
      .limit(100);

    // Generate AI forecast using multiple factors
    const forecast = await generateAIForecast(asset, history, timeframe);

    // Update asset with forecast
    asset.forecast = forecast;
    await asset.save();

    res.status(200).json({
      success: true,
      data: forecast
    });
  } catch (error) {
    console.error('Generate forecast error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to generate forecast',
      error: error.message
    });
  }
};

// Get AI-powered portfolio insights
export const getPortfolioInsights = async (req, res) => {
  try {
    const userId = req.user.id;
    const assets = await Asset.find({ userId, isActive: true });

    if (assets.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'No assets found for analysis'
      });
    }

    const insights = await generatePortfolioInsights(assets);

    res.status(200).json({
      success: true,
      data: insights
    });
  } catch (error) {
    console.error('Get portfolio insights error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get portfolio insights',
      error: error.message
    });
  }
};

// AI-based investment recommendations
export const getRecommendations = async (req, res) => {
  try {
    const userId = req.user.id;
    const { riskProfile = 'medium', investmentHorizon = 'long' } = req.query;

    const assets = await Asset.find({ userId, isActive: true });
    const recommendations = await generateAIRecommendations(assets, riskProfile, investmentHorizon);

    res.status(200).json({
      success: true,
      data: recommendations
    });
  } catch (error) {
    console.error('Get recommendations error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get recommendations',
      error: error.message
    });
  }
};

// Bulk AI valuation for all assets
export const bulkAIValuation = async (req, res) => {
  try {
    const userId = req.user.id;
    const assets = await Asset.find({ userId, isActive: true });

    let processed = 0;
    let updated = 0;

    for (const asset of assets) {
      try {
        const history = await AssetHistory.find({ assetId: asset._id })
          .sort({ date: -1 })
          .limit(50);

        const aiValuation = await generateAIValuation(asset, history);
        
        if (aiValuation && aiValuation !== asset.currentValue) {
          asset.currentValue = aiValuation;
          await asset.save();

          const historyRecord = new AssetHistory({
            assetId: asset._id,
            userId: asset.userId,
            value: aiValuation,
            source: 'ai_forecast',
            notes: 'AI-powered valuation update'
          });
          await historyRecord.save();
          updated++;
        }
        processed++;
      } catch (error) {
        console.error(`AI valuation failed for asset ${asset._id}:`, error);
      }
    }

    res.status(200).json({
      success: true,
      message: 'Bulk AI valuation completed',
      data: { processed, updated }
    });
  } catch (error) {
    console.error('Bulk AI valuation error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to perform bulk AI valuation',
      error: error.message
    });
  }
};

// Market alerts based on AI analysis
export const getMarketAlerts = async (req, res) => {
  try {
    const userId = req.user.id;
    const assets = await Asset.find({ userId, isActive: true });

    const alerts = await generateMarketAlerts(assets);

    res.status(200).json({
      success: false,
      data: alerts
    });
  } catch (error) {
    console.error('Get market alerts error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get market alerts',
      error: error.message
    });
  }
};

// AI Forecasting Engine
const generateAIForecast = async (asset, history, timeframe) => {
  // Extract features for ML model
  const features = extractFeatures(asset, history);
  
  // Simple linear regression for demonstration
  // In production, use proper ML models (TensorFlow.js, etc.)
  const growthRate = calculateGrowthRate(history);
  const volatility = calculateVolatility(history);
  const marketFactor = getMarketFactor(asset.type);
  
  const months = timeframe === '1year' ? 12 : timeframe === '3year' ? 36 : 60;
  
  // Compound growth with volatility adjustment
  let predictedValue = asset.currentValue;
  const monthlyRate = (growthRate + marketFactor) / 12;
  
  for (let i = 0; i < months; i++) {
    // Add random noise based on volatility
    const noise = (Math.random() - 0.5) * volatility * 2;
    predictedValue *= (1 + monthlyRate / 100 + noise / 100);
  }

  // Confidence calculation based on data quality and volatility
  const confidence = Math.max(0.3, 1 - (volatility / 50));
  
  return {
    predictedValue: Math.round(predictedValue),
    confidence: Math.round(confidence * 100),
    timeframe,
    assumptions: [
      `Historical growth rate: ${growthRate.toFixed(2)}%`,
      `Market factor: ${marketFactor.toFixed(2)}%`,
      `Volatility: ${volatility.toFixed(2)}%`
    ],
    generatedAt: new Date()
  };
};

// Portfolio Analysis Engine
const generatePortfolioInsights = async (assets) => {
  const totalValue = assets.reduce((sum, a) => sum + a.currentValue, 0);
  
  // Calculate allocation
  const allocation = {};
  assets.forEach(asset => {
    allocation[asset.category] = (allocation[asset.category] || 0) + asset.currentValue;
  });

  // Risk analysis
  const riskScore = calculatePortfolioRisk(assets);
  const diversityScore = calculateDiversityScore(assets);

  return {
    totalValue,
    allocation,
    riskScore,
    diversityScore,
    performance: {
      totalReturn: assets.reduce((sum, a) => sum + (a.currentValue - a.purchasePrice), 0),
      bestPerformer: findBestPerformer(assets),
      worstPerformer: findWorstPerformer(assets)
    },
    recommendations: generatePortfolioRecommendations(assets, allocation, riskScore)
  };
};

// Helper functions for AI calculations
const extractFeatures = (asset, history) => {
  if (history.length < 2) return { hasEnoughData: false };
  
  return {
    hasEnoughData: true,
    priceHistory: history.map(h => h.value),
    volatility: calculateVolatility(history),
    trend: calculateGrowthRate(history),
    dataPoints: history.length
  };
};

const calculateGrowthRate = (history) => {
  if (history.length < 2) return 0;
  
  const firstValue = history[history.length - 1].value;
  const lastValue = history[0].value;
  const timePeriod = (new Date(history[0].date) - new Date(history[history.length - 1].date)) / (365 * 24 * 60 * 60 * 1000);
  
  if (timePeriod === 0) return 0;
  
  return ((lastValue / firstValue) ** (1 / timePeriod) - 1) * 100;
};

const calculateVolatility = (history) => {
  if (history.length < 2) return 0;
  
  const returns = [];
  for (let i = 1; i < history.length; i++) {
    const returnRate = (history[i-1].value - history[i].value) / history[i].value;
    returns.push(returnRate);
  }
  
  const avgReturn = returns.reduce((a, b) => a + b, 0) / returns.length;
  const variance = returns.reduce((sum, ret) => sum + Math.pow(ret - avgReturn, 2), 0) / returns.length;
  
  return Math.sqrt(variance) * 100;
};

const getMarketFactor = (assetType) => {
  const factors = {
    'stocks': 7.0,
    'crypto': 15.0,
    'gold': 3.0,
    'property': 4.0,
    'vehicle': -10.0, // Depreciation
    'other': 2.0
  };
  
  return factors[assetType] || 2.0;
};

const calculatePortfolioRisk = (assets) => {
  const riskWeights = {
    'crypto': 9,
    'stocks': 6,
    'property': 3,
    'gold': 2,
    'vehicle': 4
  };
  
  const totalValue = assets.reduce((sum, a) => sum + a.currentValue, 0);
  let riskScore = 0;
  
  assets.forEach(asset => {
    const weight = asset.currentValue / totalValue;
    const assetRisk = riskWeights[asset.type] || 5;
    riskScore += weight * assetRisk;
  });
  
  return Math.min(10, riskScore);
};

const calculateDiversityScore = (assets) => {
  const categories = new Set(assets.map(a => a.category));
  const types = new Set(assets.map(a => a.type));
  
  return Math.min(100, (categories.size / 3) * 50 + (types.size / 8) * 50);
};

// ... Additional helper functions for portfolio analysis