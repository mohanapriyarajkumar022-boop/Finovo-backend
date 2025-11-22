// backend/routes/assetRoutes.js
const express = require('express');
const router = express.Router();
const Asset = require('../models/Asset');
const { protect } = require('../middleware/auth');
const DynamicAIService = require('../services/aiService');
const MarketDataService = require('../services/marketDataService');

// Apply authentication to all routes
router.use(protect);

// ============================================
// DYNAMIC AI FORECAST ENDPOINT
// ============================================
router.get('/:id/dynamic-forecast', async (req, res) => {
  try {
    const asset = await Asset.findOne({
      _id: req.params.id,
      userId: req.user._id
    });

    if (!asset) {
      return res.status(404).json({
        success: false,
        message: 'Asset not found'
      });
    }

    const years = parseInt(req.query.years) || 5;
    const forecast = await DynamicAIService.generateDynamicForecast(asset, years);

    // Update asset with dynamic forecast
    asset.dynamicForecast = forecast;
    asset.lastForecastUpdate = new Date();
    await asset.save();

    res.json({
      success: true,
      data: forecast,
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
});

// ============================================
// REAL-TIME MARKET DATA UPDATE
// ============================================
router.post('/:id/update-live-value', async (req, res) => {
  try {
    const asset = await Asset.findOne({
      _id: req.params.id,
      userId: req.user._id
    });

    if (!asset) {
      return res.status(404).json({
        success: false,
        message: 'Asset not found'
      });
    }

    // Get real-time market value
    const realTimeValue = await MarketDataService.getCurrentMarketValue(asset);
    
    // Update asset
    asset.currentValue = realTimeValue.currentValue;
    asset.marketData = realTimeValue;
    asset.lastUpdated = new Date();
    await asset.save();

    res.json({
      success: true,
      data: {
        previousValue: asset.currentValue,
        newValue: realTimeValue.currentValue,
        change: realTimeValue.currentValue - asset.currentValue,
        marketData: realTimeValue.marketData
      },
      message: 'Live value updated successfully'
    });
  } catch (error) {
    console.error('Live update error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update live value',
      error: error.message
    });
  }
});

// ============================================
// BULK DYNAMIC UPDATE
// ============================================
router.post('/bulk/dynamic-update', async (req, res) => {
  try {
    const assets = await Asset.find({ 
      userId: req.user._id,
      isActive: true 
    });

    const updateResults = await Promise.allSettled(
      assets.map(async (asset) => {
        try {
          const realTimeValue = await MarketDataService.getCurrentMarketValue(asset);
          const dynamicForecast = await DynamicAIService.generateDynamicForecast(asset, 5);

          asset.currentValue = realTimeValue.currentValue;
          asset.marketData = realTimeValue;
          asset.dynamicForecast = dynamicForecast;
          asset.lastUpdated = new Date();
          
          await asset.save();
          
          return {
            assetId: asset._id,
            assetName: asset.name,
            success: true,
            newValue: realTimeValue.currentValue,
            forecast: dynamicForecast
          };
        } catch (error) {
          return {
            assetId: asset._id,
            assetName: asset.name,
            success: false,
            error: error.message
          };
        }
      })
    );

    const successful = updateResults.filter(r => r.value?.success).length;
    const failed = updateResults.filter(r => !r.value?.success).length;

    res.json({
      success: true,
      data: {
        totalAssets: assets.length,
        successfulUpdates: successful,
        failedUpdates: failed,
        results: updateResults.map(r => r.value)
      },
      message: `Bulk dynamic update completed: ${successful} successful, ${failed} failed`
    });
  } catch (error) {
    console.error('Bulk dynamic update error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to perform bulk dynamic update',
      error: error.message
    });
  }
});

// ============================================
// DYNAMIC PORTFOLIO INSIGHTS
// ============================================
router.get('/portfolio/dynamic-insights', async (req, res) => {
  try {
    const assets = await Asset.find({ 
      userId: req.user._id,
      isActive: true 
    });

    if (assets.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'No assets found for analysis'
      });
    }

    // Generate dynamic portfolio insights
    const portfolioInsights = await generateDynamicPortfolioInsights(assets);

    res.json({
      success: true,
      data: portfolioInsights,
      message: 'Dynamic portfolio insights generated successfully'
    });
  } catch (error) {
    console.error('Dynamic portfolio insights error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to generate dynamic portfolio insights',
      error: error.message
    });
  }
});

// ============================================
// ASSET COMPARISON WITH DYNAMIC DATA
// ============================================
router.get('/compare/dynamic', async (req, res) => {
  try {
    const { assetIds } = req.query;
    const ids = assetIds.split(',');

    const assets = await Asset.find({
      _id: { $in: ids },
      userId: req.user._id
    });

    if (assets.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'No assets found for comparison'
      });
    }

    // Generate dynamic comparison data
    const comparisonData = await generateDynamicComparison(assets);

    res.json({
      success: true,
      data: comparisonData,
      message: 'Dynamic comparison generated successfully'
    });
  } catch (error) {
    console.error('Dynamic comparison error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to generate dynamic comparison',
      error: error.message
    });
  }
});

// Helper functions
const generateDynamicPortfolioInsights = async (assets) => {
  const totalValue = assets.reduce((sum, a) => sum + a.currentValue, 0);
  const totalInvestment = assets.reduce((sum, a) => sum + a.purchasePrice, 0);
  const totalReturn = totalValue - totalInvestment;
  const returnPercentage = totalInvestment > 0 ? (totalReturn / totalInvestment) * 100 : 0;

  // Dynamic allocation analysis
  const allocation = assets.reduce((acc, asset) => {
    acc[asset.type] = (acc[asset.type] || 0) + asset.currentValue;
    return acc;
  }, {});

  // Risk analysis
  const riskScore = calculateDynamicRiskScore(assets);
  const diversityScore = calculateDynamicDiversityScore(assets);

  // Performance analysis
  const performance = analyzeDynamicPerformance(assets);

  return {
    summary: {
      totalValue,
      totalInvestment,
      totalReturn,
      returnPercentage,
      assetCount: assets.length,
      lastUpdated: new Date()
    },
    allocation,
    riskAnalysis: {
      overallRisk: riskScore,
      diversityScore,
      riskFactors: identifyPortfolioRiskFactors(assets)
    },
    performance,
    recommendations: generateDynamicPortfolioRecommendations(assets, allocation, riskScore)
  };
};

const calculateDynamicRiskScore = (assets) => {
  const riskWeights = {
    'crypto': 9,
    'stocks': 6,
    'property': 3,
    'gold': 2,
    'vehicle': 4,
    'land': 2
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

const calculateDynamicDiversityScore = (assets) => {
  const categories = new Set(assets.map(a => a.type));
  const types = new Set(assets.map(a => a.category));
  
  return Math.min(100, (categories.size / 6) * 60 + (types.size / 3) * 40);
};

const analyzeDynamicPerformance = (assets) => {
  const bestPerformer = assets.reduce((best, asset) => {
    const returnPct = ((asset.currentValue - asset.purchasePrice) / asset.purchasePrice) * 100;
    return returnPct > best.returnPct ? { asset, returnPct } : best;
  }, { asset: null, returnPct: -Infinity });

  const worstPerformer = assets.reduce((worst, asset) => {
    const returnPct = ((asset.currentValue - asset.purchasePrice) / asset.purchasePrice) * 100;
    return returnPct < worst.returnPct ? { asset, returnPct } : worst;
  }, { asset: null, returnPct: Infinity });

  return {
    bestPerformer,
    worstPerformer,
    averageReturn: assets.reduce((sum, a) => sum + ((a.currentValue - a.purchasePrice) / a.purchasePrice * 100), 0) / assets.length
  };
};

const generateDynamicComparison = async (assets) => {
  const comparison = await Promise.all(
    assets.map(async (asset) => {
      const forecast = await DynamicAIService.generateDynamicForecast(asset, 5);
      const returnPct = ((asset.currentValue - asset.purchasePrice) / asset.purchasePrice) * 100;

      return {
        asset: {
          id: asset._id,
          name: asset.name,
          type: asset.type,
          category: asset.category
        },
        current: {
          value: asset.currentValue,
          return: returnPct
        },
        forecast: {
          year5: forecast.forecasts[4],
          recommendation: forecast.recommendation,
          accuracy: forecast.accuracyScore
        },
        risk: calculateDynamicRiskScore([asset])
      };
    })
  );

  return comparison;
};

const identifyPortfolioRiskFactors = (assets) => {
  const factors = [];
  const allocation = assets.reduce((acc, asset) => {
    acc[asset.type] = (acc[asset.type] || 0) + 1;
    return acc;
  }, {});

  // Check for over-concentration
  Object.entries(allocation).forEach(([type, count]) => {
    if (count / assets.length > 0.4) {
      factors.push({
        type: 'concentration',
        assetType: type,
        severity: 'high',
        description: `Over-concentrated in ${type} assets`
      });
    }
  });

  // Check for high-risk assets
  const highRiskAssets = assets.filter(a => ['crypto'].includes(a.type));
  if (highRiskAssets.length / assets.length > 0.3) {
    factors.push({
      type: 'high_risk',
      severity: 'medium',
      description: 'High proportion of volatile assets'
    });
  }

  return factors;
};

const generateDynamicPortfolioRecommendations = (assets, allocation, riskScore) => {
  const recommendations = [];

  // Diversification recommendations
  if (Object.keys(allocation).length < 3) {
    recommendations.push({
      type: 'diversification',
      priority: 'high',
      title: 'Increase Portfolio Diversification',
      description: 'Consider adding different asset types to reduce risk',
      action: 'Add stocks, bonds, or alternative investments'
    });
  }

  // Risk management recommendations
  if (riskScore > 7) {
    recommendations.push({
      type: 'risk_management',
      priority: 'high',
      title: 'Reduce Portfolio Risk',
      description: 'Portfolio has high risk exposure',
      action: 'Consider rebalancing towards less volatile assets'
    });
  }

  // Performance optimization
  const lowPerformers = assets.filter(a => 
    ((a.currentValue - a.purchasePrice) / a.purchasePrice * 100) < 5
  );
  
  if (lowPerformers.length > 0) {
    recommendations.push({
      type: 'performance',
      priority: 'medium',
      title: 'Review Underperforming Assets',
      description: `${lowPerformers.length} assets showing low returns`,
      action: 'Evaluate holding strategy for underperforming assets'
    });
  }

  return recommendations.slice(0, 5); // Return top 5 recommendations
};

// Keep existing routes and add to exports
module.exports = router;