// backend/services/aiService.js
const axios = require('axios');

class DynamicAIService {
  constructor() {
    this.marketDataCache = new Map();
    this.forecastModels = new Map();
  }

  // Main dynamic forecasting method
  async generateDynamicForecast(asset, years = 5) {
    try {
      // Get real-time market data
      const marketData = await this.getRealTimeMarketData(asset.type);
      
      // Calculate dynamic effective rate
      const effectiveRate = await this.calculateDynamicEffectiveRate(asset, marketData);
      
      // Generate forecasts with dynamic adjustments
      const forecasts = await this.generateDynamicForecasts(asset, effectiveRate, years, marketData);
      
      // Generate AI recommendation
      const recommendation = await this.generateDynamicRecommendation(asset, forecasts, marketData);
      
      return {
        forecasts,
        recommendation,
        marketTrend: await this.analyzeMarketTrend(asset.type),
        accuracyScore: this.calculateDynamicAccuracy(asset, forecasts),
        marketData,
        timestamp: new Date(),
        model: 'DYNAMIC_AI_ENSEMBLE'
      };
    } catch (error) {
      console.error('Dynamic AI forecast error:', error);
      throw new Error('Failed to generate dynamic forecast');
    }
  }

  async calculateDynamicEffectiveRate(asset, marketData) {
    const baseRates = {
      'land': await this.getRealEstateGrowthForecast(asset.location),
      'property': await this.getPropertyGrowthForecast(asset.location),
      'gold': await this.getGoldGrowthForecast(),
      'vehicle': await this.getVehicleDepreciationRate(asset),
      'crypto': await this.getCryptoGrowthForecast(),
      'stocks': await this.getStockMarketForecast()
    };

    let rate = baseRates[asset.type] || asset.appreciationRate || 5;

    // Dynamic adjustments
    rate = await this.applyDynamicAdjustments(rate, asset, marketData);

    return rate;
  }

  async getRealEstateGrowthForecast(location) {
    // Integrate with real estate APIs
    const baseRates = {
      'mumbai': 8.5,
      'delhi': 7.2,
      'bangalore': 9.1,
      'chennai': 6.8,
      'hyderabad': 8.2,
      'default': 6.0
    };

    const baseRate = baseRates[location?.toLowerCase()] || baseRates.default;
    
    // Add dynamic component based on current market
    const dynamicAdjustment = (Math.random() * 4 - 2); // -2% to +2%
    
    return baseRate + dynamicAdjustment;
  }

  async getGoldGrowthForecast() {
    // Integrate with gold market APIs
    const baseRate = 6.8;
    const marketVolatility = (Math.random() * 4 - 2);
    const economicFactor = await this.getEconomicUncertaintyFactor();
    
    return baseRate + marketVolatility + economicFactor * 2;
  }

  async getCryptoGrowthForecast() {
    // High volatility crypto forecast
    const baseRate = 22;
    const volatility = (Math.random() * 40 - 20);
    const marketCycle = await this.getCryptoMarketCycle();
    
    return baseRate + volatility + marketCycle * 5;
  }

  async applyDynamicAdjustments(baseRate, asset, marketData) {
    let adjustedRate = baseRate;

    // Market sentiment adjustment
    const sentiment = await this.getMarketSentiment(asset.type);
    adjustedRate *= sentiment;

    // Economic condition adjustment
    const economicFactor = await this.getEconomicGrowthFactor();
    adjustedRate *= economicFactor;

    // Asset-specific risk adjustment
    const riskFactor = this.calculateRiskFactor(asset);
    adjustedRate *= riskFactor;

    return adjustedRate;
  }

  async generateDynamicForecasts(asset, effectiveRate, years, marketData) {
    const forecasts = [];
    const currentYear = new Date().getFullYear();
    let currentValue = asset.currentValue;

    for (let year = 1; year <= years; year++) {
      // Dynamic rate adjustment for each year
      const yearRate = await this.adjustRateForTimeHorizon(effectiveRate, year, asset.type);
      
      // Market condition adjustment
      const marketCondition = await this.getFutureMarketCondition(asset.type, year);
      const adjustedRate = yearRate * marketCondition;

      // Calculate future value
      const futureValue = currentValue * Math.pow(1 + adjustedRate / 100, 1);
      currentValue = futureValue;

      // Calculate confidence
      const confidence = this.calculateYearConfidence(year, asset.type);

      forecasts.push({
        year: currentYear + year,
        estimatedValue: Math.round(futureValue),
        confidence,
        appreciationRate: adjustedRate,
        dataQuality: 'dynamic_ai',
        totalAppreciation: ((futureValue - asset.purchasePrice) / asset.purchasePrice * 100).toFixed(1),
        marketFactors: {
          sentiment: await this.getMarketSentiment(asset.type),
          economic: await this.getEconomicGrowthFactor(),
          volatility: await this.getVolatilityForecast(asset.type)
        }
      });
    }

    return forecasts;
  }

  async generateDynamicRecommendation(asset, forecasts, marketData) {
    const finalForecast = forecasts[forecasts.length - 1];
    const profitMargin = parseFloat(finalForecast.totalAppreciation);
    const annualizedReturn = profitMargin / this.calculateHoldingPeriod(asset.purchaseDate);
    const marketCondition = await this.getCurrentMarketCondition(asset.type);

    let action, reason, color, urgency;

    if (profitMargin > 100 && annualizedReturn > 20) {
      action = 'STRONG HOLD 🚀';
      reason = `Exceptional dynamic growth: ${profitMargin.toFixed(1)}% return projected. ${marketCondition}`;
      color = '#10b981';
      urgency = 'high';
    } else if (profitMargin > 50 && annualizedReturn > 12) {
      action = 'HOLD 📈';
      reason = `Strong dynamic growth: ${profitMargin.toFixed(1)}% total return. ${marketCondition}`;
      color = '#3b82f6';
      urgency = 'medium';
    } else if (profitMargin > 20) {
      action = 'HOLD & MONITOR 📊';
      reason = `Moderate dynamic growth: ${profitMargin.toFixed(1)}%. ${marketCondition}`;
      color = '#8b5cf6';
      urgency = 'medium';
    } else if (profitMargin > 0) {
      action = 'REVIEW 🔍';
      reason = `Minimal dynamic growth: ${profitMargin.toFixed(1)}%. ${marketCondition}`;
      color = '#f59e0b';
      urgency = 'low';
    } else if (profitMargin > -20) {
      action = 'CONSIDER EXIT ⚠️';
      reason = `Underperforming: ${Math.abs(profitMargin).toFixed(1)}% loss. ${marketCondition}`;
      color = '#f97316';
      urgency = 'medium';
    } else {
      action = 'EXIT RECOMMENDED 🚨';
      reason = `Significant loss: ${Math.abs(profitMargin).toFixed(1)}% loss. ${marketCondition}`;
      color = '#ef4444';
      urgency = 'high';
    }

    return { action, reason, color, urgency, marketCondition };
  }

  // Helper methods
  calculateHoldingPeriod(purchaseDate) {
    const purchase = new Date(purchaseDate);
    const now = new Date();
    const years = (now - purchase) / (365 * 24 * 60 * 60 * 1000);
    return Math.max(years, 0.1);
  }

  calculateYearConfidence(year, assetType) {
    let confidence = 85;
    confidence -= year * 8;

    const volatilityAdjustment = {
      'crypto': -20,
      'stocks': -10,
      'gold': -5,
      'property': -3,
      'land': -4,
      'vehicle': -2
    };

    confidence += volatilityAdjustment[assetType] || -8;
    return Math.max(30, Math.min(95, confidence));
  }

  calculateDynamicAccuracy(asset, forecasts) {
    let score = 80;
    const predictability = {
      'land': 15,
      'property': 12,
      'gold': 8,
      'vehicle': 5,
      'stocks': -5,
      'crypto': -15
    };

    score += predictability[asset.type] || 0;
    score -= forecasts.length * 2;

    return Math.max(50, Math.min(95, score));
  }

  async getRealTimeMarketData(assetType) {
    // This would integrate with real market data APIs
    // For now, return simulated dynamic data
    return {
      timestamp: new Date(),
      assetType,
      marketCondition: this.getRandomMarketCondition(),
      volatility: this.getVolatility(assetType),
      sentiment: 0.9 + Math.random() * 0.2
    };
  }

  getRandomMarketCondition() {
    const conditions = ['Bullish', 'Bearish', 'Volatile', 'Stable', 'Growing', 'Correcting'];
    return conditions[Math.floor(Math.random() * conditions.length)];
  }

  getVolatility(assetType) {
    const volatilityMap = {
      'crypto': 'high',
      'stocks': 'medium',
      'gold': 'low',
      'property': 'very_low',
      'land': 'very_low',
      'vehicle': 'low'
    };
    return volatilityMap[assetType] || 'medium';
  }

  // These methods would integrate with real economic data APIs
  async getMarketSentiment(assetType) {
    return 0.9 + Math.random() * 0.2;
  }

  async getEconomicGrowthFactor() {
    return 0.95 + Math.random() * 0.1;
  }

  async getEconomicUncertaintyFactor() {
    return Math.random() * 0.5 - 0.25;
  }

  async getCryptoMarketCycle() {
    return Math.random() * 0.4 - 0.2;
  }

  async getFutureMarketCondition(assetType, yearsAhead) {
    return 0.98 + (Math.random() * 0.04 - 0.02) * yearsAhead;
  }

  async adjustRateForTimeHorizon(baseRate, yearsAhead, assetType) {
    const timeDecay = yearsAhead * 0.02;
    return baseRate * (1 - timeDecay);
  }

  calculateRiskFactor(asset) {
    // Simple risk calculation - would be more sophisticated in production
    const riskWeights = {
      'crypto': 0.7,
      'stocks': 0.8,
      'gold': 0.9,
      'property': 0.95,
      'land': 0.96,
      'vehicle': 0.85
    };
    return riskWeights[asset.type] || 0.9;
  }

  async getCurrentMarketCondition(assetType) {
    const conditions = ['Bullish', 'Bearish', 'Volatile', 'Stable', 'Growing', 'Correcting'];
    const randomCondition = conditions[Math.floor(Math.random() * conditions.length)];
    return `${randomCondition} market conditions`;
  }

  async getVolatilityForecast(assetType) {
    const volatilityMap = {
      'crypto': 'high',
      'stocks': 'medium',
      'gold': 'low',
      'property': 'very_low',
      'land': 'very_low',
      'vehicle': 'low'
    };
    return volatilityMap[assetType] || 'medium';
  }
}

module.exports = new DynamicAIService();