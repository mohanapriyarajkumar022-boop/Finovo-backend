//backend/services/assetService.js
const Asset = require('../models/Asset');
const AssetHistory = require('../models/AssetHistory');
const axios = require('axios');

class AssetService {
  /**
   * Calculate current value based on asset type and market conditions
   */
  async calculateCurrentValue(asset, historicalData = null) {
    const currentDate = new Date();
    const purchaseDate = new Date(asset.purchaseDate);
    const yearsHeld = (currentDate - purchaseDate) / (1000 * 60 * 60 * 24 * 365.25);

    switch (asset.category) {
      case 'land':
      case 'property':
        // Real estate appreciation (typically 3-5% annually)
        const appreciationRate = asset.appreciationRate || 0.04;
        return asset.purchasePrice * Math.pow(1 + appreciationRate, yearsHeld);

      case 'gold':
        // Fetch live gold price or use manual rate
        try {
          const goldPrice = await this.getGoldPrice();
          return asset.purchasePrice * (goldPrice / this.getHistoricalGoldPrice(purchaseDate));
        } catch (error) {
          const fallbackRate = asset.appreciationRate || 0.08;
          return asset.purchasePrice * Math.pow(1 + fallbackRate, yearsHeld);
        }

      case 'vehicle':
        // Vehicle depreciation (typically 15-20% first year, 10% subsequent years)
        const depreciationRate = asset.depreciationRate || 0.15;
        if (yearsHeld <= 1) {
          return asset.purchasePrice * (1 - depreciationRate);
        } else {
          const firstYearValue = asset.purchasePrice * (1 - depreciationRate);
          const subsequentDepreciation = 0.10;
          return firstYearValue * Math.pow(1 - subsequentDepreciation, yearsHeld - 1);
        }

      case 'stocks':
        // For stocks, we'd typically use live market data
        if (asset.marketSymbol) {
          try {
            const stockPrice = await this.getStockPrice(asset.marketSymbol);
            return asset.quantity * stockPrice;
          } catch (error) {
            // Fallback to manual appreciation rate
            const fallbackRate = asset.appreciationRate || 0.07;
            return asset.purchasePrice * Math.pow(1 + fallbackRate, yearsHeld);
          }
        }
        return asset.purchasePrice * Math.pow(1 + (asset.appreciationRate || 0.07), yearsHeld);

      case 'crypto':
        if (asset.marketSymbol) {
          try {
            const cryptoPrice = await this.getCryptoPrice(asset.marketSymbol);
            return asset.quantity * cryptoPrice;
          } catch (error) {
            const fallbackRate = asset.appreciationRate || 0.10;
            return asset.purchasePrice * Math.pow(1 + fallbackRate, yearsHeld);
          }
        }
        return asset.purchasePrice * Math.pow(1 + (asset.appreciationRate || 0.10), yearsHeld);

      default:
        // For other assets, use manual appreciation rate
        return asset.purchasePrice * Math.pow(1 + (asset.appreciationRate || 0), yearsHeld);
    }
  }

  /**
   * Get live gold price from API
   */
  async getGoldPrice() {
    try {
      // Using a free gold API (example)
      const response = await axios.get('https://api.metalpriceapi.com/v1/latest', {
        params: {
          api_key: process.env.METAL_PRICE_API_KEY,
          base: 'XAU',
          currencies: 'USD'
        }
      });
      return response.data.rates.USD;
    } catch (error) {
      // Fallback to static price or throw error
      console.error('Gold API error:', error);
      throw new Error('Unable to fetch gold price');
    }
  }

  /**
   * Get historical gold price (simplified)
   */
  getHistoricalGoldPrice(date) {
    // This would typically come from a historical database
    // For demo purposes, using a simplified approach
    const baseGoldPrice = 1800; // USD per ounce
    return baseGoldPrice;
  }

  /**
   * Get stock price from Alpha Vantage or similar API
   */
  async getStockPrice(symbol) {
    try {
      const response = await axios.get('https://www.alphavantage.co/query', {
        params: {
          function: 'GLOBAL_QUOTE',
          symbol: symbol,
          apikey: process.env.ALPHA_VANTAGE_API_KEY
        }
      });
      return parseFloat(response.data['Global Quote']['05. price']);
    } catch (error) {
      console.error('Stock API error:', error);
      throw new Error('Unable to fetch stock price');
    }
  }

  /**
   * Get cryptocurrency price from CoinGecko or similar API
   */
  async getCryptoPrice(symbol) {
    try {
      const response = await axios.get(`https://api.coingecko.com/api/v3/simple/price`, {
        params: {
          ids: symbol.toLowerCase(),
          vs_currencies: 'usd'
        }
      });
      return response.data[symbol.toLowerCase()].usd;
    } catch (error) {
      console.error('Crypto API error:', error);
      throw new Error('Unable to fetch crypto price');
    }
  }

  /**
   * Generate AI-based future value forecast
   */
  generateForecast(asset, years = 5) {
    const currentValue = asset.currentValue;
    const forecasts = [];
    
    // Different forecasting models based on asset type
    let growthRate;
    switch (asset.category) {
      case 'land':
        growthRate = 0.04; // 4% annual appreciation for land
        break;
      case 'property':
        growthRate = 0.035; // 3.5% for property
        break;
      case 'gold':
        growthRate = 0.08; // 8% for gold
        break;
      case 'vehicle':
        growthRate = -0.12; // -12% depreciation for vehicles
        break;
      case 'stocks':
        growthRate = 0.07; // 7% for stocks
        break;
      case 'crypto':
        growthRate = 0.15; // 15% for crypto (high volatility)
        break;
      default:
        growthRate = asset.appreciationRate || 0;
    }

    // Generate forecast for each year
    for (let i = 1; i <= years; i++) {
      const futureValue = currentValue * Math.pow(1 + growthRate, i);
      const profitLoss = futureValue - asset.purchasePrice;
      const profitLossPercentage = ((futureValue - asset.purchasePrice) / asset.purchasePrice) * 100;

      forecasts.push({
        year: i,
        futureValue: Math.round(futureValue * 100) / 100,
        profitLoss: Math.round(profitLoss * 100) / 100,
        profitLossPercentage: Math.round(profitLossPercentage * 100) / 100,
        growthRate: growthRate * 100,
        recommendation: this.generateRecommendation(asset, futureValue, asset.purchasePrice)
      });
    }

    return forecasts;
  }

  /**
   * Generate AI recommendation based on forecast
   */
  generateRecommendation(asset, futureValue, purchasePrice) {
    const profitPercentage = ((futureValue - purchasePrice) / purchasePrice) * 100;
    
    if (profitPercentage > 50) {
      return `Strong SELL recommendation - Expected profit of ${profitPercentage.toFixed(1)}%`;
    } else if (profitPercentage > 20) {
      return `Consider selling - Good profit potential of ${profitPercentage.toFixed(1)}%`;
    } else if (profitPercentage > 0) {
      return `Hold - Moderate growth of ${profitPercentage.toFixed(1)}% expected`;
    } else if (profitPercentage > -10) {
      return `Hold - Minor loss of ${Math.abs(profitPercentage).toFixed(1)}% expected, consider waiting`;
    } else {
      return `Evaluate exit strategy - Significant loss of ${Math.abs(profitPercentage).toFixed(1)}% expected`;
    }
  }

  /**
   * Update asset value and create history record
   */
  async updateAssetValue(assetId) {
    const asset = await Asset.findById(assetId);
    if (!asset) throw new Error('Asset not found');

    const newValue = await this.calculateCurrentValue(asset);
    
    // Update asset current value
    asset.currentValue = newValue;
    await asset.save();

    // Create history record
    await AssetHistory.create({
      assetId: asset._id,
      userId: asset.userId,
      value: newValue,
      type: 'auto_calculation'
    });

    return asset;
  }
}

module.exports = new AssetService();