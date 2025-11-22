// backend/controllers/assetController.js
const Asset = require('../models/Asset');
const AssetHistory = require('../models/AssetHistory');

// Dynamic AI Forecast Controller
exports.generateDynamicForecast = async (req, res) => {
  try {
    const { id } = req.params;
    const { years = 5 } = req.body;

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

    // Get historical data for dynamic analysis
    const history = await AssetHistory.find({ assetId: id })
      .sort({ date: -1 })
      .limit(100);

    // Generate dynamic AI forecast
    const dynamicForecast = await generateDynamicAIForecast(asset, history, parseInt(years));

    // Update asset with dynamic forecast
    asset.dynamicForecast = dynamicForecast;
    asset.lastForecastUpdate = new Date();
    await asset.save();

    res.status(200).json({
      success: true,
      data: dynamicForecast,
      message: 'Dynamic AI forecast generated successfully'
    });
  } catch (error) {
    console.error('Dynamic forecast error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to generate dynamic forecast',
      error: error.message
    });
  }
};

// Real-time Market Data Update
exports.updateRealTimeValues = async (req, res) => {
  try {
    const userId = req.user.id;
    const assets = await Asset.find({ userId, isActive: true });

    let updatedCount = 0;
    const updatePromises = assets.map(async (asset) => {
      try {
        const realTimeValue = await calculateRealTimeValue(asset);
        
        if (realTimeValue !== asset.currentValue) {
          asset.currentValue = realTimeValue;
          asset.lastUpdated = new Date();
          
          // Create history record
          const historyRecord = new AssetHistory({
            assetId: asset._id,
            userId: asset.userId,
            value: realTimeValue,
            source: 'real_time_market',
            notes: 'Automatic real-time market update'
          });
          
          await Promise.all([asset.save(), historyRecord.save()]);
          updatedCount++;
        }
      } catch (error) {
        console.error(`Update failed for asset ${asset._id}:`, error);
      }
    });

    await Promise.all(updatePromises);

    res.status(200).json({
      success: true,
      message: 'Real-time values updated',
      data: {
        totalAssets: assets.length,
        updatedAssets: updatedCount,
        timestamp: new Date()
      }
    });
  } catch (error) {
    console.error('Real-time update error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update real-time values',
      error: error.message
    });
  }
};

// Dynamic AI Forecasting Engine
const generateDynamicAIForecast = async (asset, history, years) => {
  // Extract dynamic features
  const features = extractDynamicFeatures(asset, history);
  
  // Multiple forecasting models with dynamic weights
  const models = {
    linear: dynamicLinearForecast(features, years),
    timeSeries: dynamicTimeSeriesForecast(features, years),
    marketAdjusted: dynamicMarketAdjustedForecast(features, years),
    machineLearning: await dynamicMLForecast(features, years)
  };

  // Dynamic ensemble weighting
  const weights = calculateDynamicWeights(features, models);
  
  // Generate ensemble forecast
  const ensembleForecast = calculateEnsembleForecast(models, weights, years);
  
  // Calculate dynamic confidence
  const confidence = calculateDynamicConfidence(features, models, ensembleForecast);
  
  // Identify risk factors
  const riskFactors = identifyDynamicRiskFactors(features, ensembleForecast);

  return {
    forecasts: ensembleForecast,
    modelBreakdown: models,
    ensembleWeights: weights,
    confidence,
    riskFactors,
    assumptions: generateDynamicAssumptions(features),
    generatedAt: new Date(),
    modelVersion: 'AI_DYNAMIC_ENSEMBLE_v2.0'
  };
};

// Dynamic feature extraction
const extractDynamicFeatures = (asset, history) => {
  const currentMarket = getCurrentMarketConditions();
  const economicIndicators = getEconomicIndicators();
  
  return {
    assetType: asset.type,
    assetAge: calculateAssetAge(asset.purchaseDate),
    historicalVolatility: calculateDynamicVolatility(history),
    trendStrength: calculateTrendStrength(history),
    marketCorrelation: calculateMarketCorrelation(asset.type, currentMarket),
    dataQuality: assessDataQuality(history),
    economicFactors: economicIndicators,
    seasonality: analyzeDynamicSeasonality(history),
    locationFactor: asset.location ? 
    //await getLocationGrowthFactor(asset.location) : 1.0,
    marketSentiment: getMarketSentiment(asset.type)
  };
};

// Real-time value calculation
const calculateRealTimeValue = async (asset) => {
  const baseValue = asset.currentValue;
  const marketConditions = getCurrentMarketConditions();
  
  switch (asset.type) {
    case 'land':
    case 'property':
      const locationGrowth = await getLocationGrowthFactor(asset.location);
      const realEstateTrend = getRealEstateTrend();
      return baseValue * (1 + (locationGrowth * realEstateTrend * 0.01));
      
    case 'gold':
      const goldVolatility = getGoldVolatility();
      const safeHavenDemand = getSafeHavenDemand();
      return baseValue * (1 + (goldVolatility * safeHavenDemand * 0.01));
      
    case 'crypto':
      const cryptoVolatility = getCryptoVolatility();
      const marketCycle = getCryptoMarketCycle();
      return baseValue * (1 + (cryptoVolatility * marketCycle * 0.01));
      
    default:
      // Generic market adjustment
      const marketAdjustment = marketConditions.general * 0.01;
      return baseValue * (1 + marketAdjustment);
  }
};

// Dynamic forecasting models
const dynamicLinearForecast = (features, years) => {
  const baseGrowth = features.trendStrength;
  const adjustedGrowth = baseGrowth * features.marketSentiment;
  
  return Array.from({ length: years }, (_, i) => {
    const yearGrowth = adjustedGrowth * Math.pow(0.95, i); // Decaying growth
    return features.currentValue * Math.pow(1 + yearGrowth / 100, i + 1);
  });
};

const dynamicTimeSeriesForecast = (features, years) => {
  // ARIMA-like forecasting with dynamic parameters
  const volatility = features.historicalVolatility;
  const trend = features.trendStrength;
  
  return Array.from({ length: years }, (_, i) => {
    const randomComponent = (Math.random() * volatility * 2 - volatility) / 100;
    const trendComponent = trend / 100;
    return features.currentValue * Math.pow(1 + trendComponent + randomComponent, i + 1);
  });
};

// Dynamic weight calculation
const calculateDynamicWeights = (features, models) => {
  let weights = {
    linear: 0.25,
    timeSeries: 0.35,
    marketAdjusted: 0.20,
    machineLearning: 0.20
  };

  // Adjust weights based on data quality
  if (features.dataQuality < 0.7) {
    weights.linear += 0.1;
    weights.machineLearning -= 0.1;
  }

  // Adjust for volatility
  if (features.historicalVolatility > 20) {
    weights.timeSeries += 0.1;
    weights.linear -= 0.1;
  }

  return weights;
};

// Ensemble forecast calculation
const calculateEnsembleForecast = (models, weights, years) => {
  return Array.from({ length: years }, (_, i) => {
    const weightedSum = 
      models.linear[i] * weights.linear +
      models.timeSeries[i] * weights.timeSeries +
      models.marketAdjusted[i] * weights.marketAdjusted +
      models.machineLearning[i] * weights.machineLearning;
    
    return Math.round(weightedSum);
  }).map((value, i) => ({
    year: new Date().getFullYear() + i + 1,
    estimatedValue: value,
    confidence: calculateYearConfidence(i + 1),
    model: 'ensemble_dynamic'
  }));
};

// Helper functions
const calculateDynamicConfidence = (features, models, forecast) => {
  let confidence = 0.7; // Base confidence
  
  // Data quality impact
  confidence *= features.dataQuality;
  
  // Volatility impact
  confidence *= Math.max(0.5, 1 - (features.historicalVolatility / 50));
  
  // Model agreement impact
  const modelVariance = calculateModelVariance(models);
  confidence *= (1 - modelVariance);
  
  return Math.min(0.95, Math.max(0.3, confidence));
};

const calculateModelVariance = (models) => {
  // Calculate how much models disagree
  const firstYearValues = Object.values(models).map(model => model[0]);
  const average = firstYearValues.reduce((a, b) => a + b, 0) / firstYearValues.length;
  const variance = firstYearValues.reduce((sum, value) => sum + Math.pow(value - average, 2), 0) / firstYearValues.length;
  
  return Math.min(1, variance / average);
};

const identifyDynamicRiskFactors = (features, forecast) => {
  const risks = [];
  
  if (features.historicalVolatility > 25) {
    risks.push({
      factor: 'high_volatility',
      severity: 'high',
      description: 'Asset shows high price volatility'
    });
  }
  
  if (features.dataQuality < 0.6) {
    risks.push({
      factor: 'limited_data',
      severity: 'medium',
      description: 'Limited historical data for accurate forecasting'
    });
  }
  
  if (features.marketSentiment < 0.8) {
    risks.push({
      factor: 'negative_sentiment',
      severity: 'medium',
      description: 'Negative market sentiment detected'
    });
  }
  
  return risks;
};

// Market data functions (would integrate with real APIs)
const getCurrentMarketConditions = () => {
  return {
    general: 1 + (Math.random() * 0.4 - 0.2), // -20% to +20%
    realEstate: 1 + (Math.random() * 0.3 - 0.15),
    gold: 1 + (Math.random() * 0.5 - 0.25),
    crypto: 1 + (Math.random() * 0.8 - 0.4)
  };
};

const getEconomicIndicators = () => {
  return {
    inflation: 2 + (Math.random() * 2 - 1),
    gdpGrowth: 3 + (Math.random() * 2 - 1),
    interestRates: 4 + (Math.random() * 1 - 0.5)
  };
};

module.exports = {
  generateDynamicForecast,
  updateRealTimeValues
};