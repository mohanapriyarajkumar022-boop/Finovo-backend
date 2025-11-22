const axios = require('axios');

class FinanceDataService {
  constructor() {
    // Mock data for demonstration
    this.mockData = {
      gold: {
        price: 1950.75,
        change: 12.50,
        changePercent: 0.65,
        lastUpdated: new Date().toISOString()
      },
      stocks: {
        'AAPL': { price: 175.25, change: 2.15, changePercent: 1.24, name: 'Apple Inc.' },
        'GOOGL': { price: 135.80, change: -0.75, changePercent: -0.55, name: 'Alphabet Inc.' },
        'MSFT': { price: 330.45, change: 1.25, changePercent: 0.38, name: 'Microsoft Corporation' },
        'TSLA': { price: 210.30, change: -5.20, changePercent: -2.41, name: 'Tesla Inc.' },
        'AMZN': { price: 145.25, change: 0.85, changePercent: 0.59, name: 'Amazon.com Inc.' },
        'META': { price: 325.40, change: 3.20, changePercent: 0.99, name: 'Meta Platforms Inc.' },
        'NFLX': { price: 450.10, change: -2.30, changePercent: -0.51, name: 'Netflix Inc.' },
        'NVDA': { price: 485.75, change: 12.25, changePercent: 2.59, name: 'NVIDIA Corporation' }
      },
      crypto: {
        'BTC': { price: 34500.75, change: 850.25, changePercent: 2.52, name: 'Bitcoin' },
        'ETH': { price: 1850.50, change: 25.75, changePercent: 1.41, name: 'Ethereum' },
        'ADA': { price: 0.35, change: -0.02, changePercent: -5.41, name: 'Cardano' },
        'DOT': { price: 4.25, change: 0.15, changePercent: 3.66, name: 'Polkadot' },
        'SOL': { price: 105.80, change: 3.25, changePercent: 3.17, name: 'Solana' },
        'BNB': { price: 230.45, change: -1.20, changePercent: -0.52, name: 'Binance Coin' },
        'XRP': { price: 0.62, change: 0.01, changePercent: 1.64, name: 'Ripple' },
        'DOGE': { price: 0.085, change: -0.002, changePercent: -2.30, name: 'Dogecoin' }
      },
      land: {
        'new-york': { pricePerSqFt: 850, trend: 'increasing', changePercent: 5.2, city: 'New York' },
        'california': { pricePerSqFt: 650, trend: 'stable', changePercent: 1.8, city: 'California' },
        'texas': { pricePerSqFt: 250, trend: 'increasing', changePercent: 3.5, city: 'Texas' },
        'florida': { pricePerSqFt: 320, trend: 'increasing', changePercent: 4.1, city: 'Florida' },
        'illinois': { pricePerSqFt: 280, trend: 'stable', changePercent: 0.8, city: 'Illinois' },
        'washington': { pricePerSqFt: 420, trend: 'increasing', changePercent: 3.2, city: 'Washington' }
      }
    };
  }

  /**
   * Get current gold rate
   * @returns {Promise<Object>} Gold rate data
   */
  async getGoldRate() {
    try {
      // In production, replace with real API call:
      // const response = await axios.get('https://api.gold-api.com/rate');
      // return this.formatGoldData(response.data);
      
      return this.mockData.gold;
    } catch (error) {
      console.error('Gold rate service error:', error);
      throw new Error('Failed to fetch gold rates');
    }
  }

  /**
   * Get stock rate by symbol
   * @param {string} symbol - Stock symbol
   * @returns {Promise<Object>} Stock data
   */
  async getStockRate(symbol) {
    try {
      const upperSymbol = symbol.toUpperCase();
      
      // In production, replace with real API call:
      // const response = await axios.get(`https://api.stock-data.com/v1/quote/${upperSymbol}`);
      // return this.formatStockData(response.data);
      
      return this.mockData.stocks[upperSymbol] || { 
        price: 100, 
        change: 0, 
        changePercent: 0, 
        name: 'Unknown Stock',
        symbol: upperSymbol
      };
    } catch (error) {
      console.error('Stock rate service error:', error);
      throw new Error(`Failed to fetch stock rate for ${symbol}`);
    }
  }

  /**
   * Get multiple stock rates
   * @param {string[]} symbols - Array of stock symbols
   * @returns {Promise<Object>} Object with stock data keyed by symbol
   */
  async getMultipleStockRates(symbols) {
    try {
      const rates = {};
      for (const symbol of symbols) {
        rates[symbol] = await this.getStockRate(symbol);
      }
      return rates;
    } catch (error) {
      console.error('Multiple stock rates error:', error);
      throw new Error('Failed to fetch multiple stock rates');
    }
  }

  /**
   * Get cryptocurrency rate
   * @param {string} symbol - Crypto symbol
   * @returns {Promise<Object>} Crypto data
   */
  async getCryptoRate(symbol) {
    try {
      const upperSymbol = symbol.toUpperCase();
      
      // In production, replace with real API call:
      // const response = await axios.get(`https://api.coingecko.com/api/v3/simple/price?ids=${symbol}&vs_currencies=usd`);
      // return this.formatCryptoData(response.data);
      
      return this.mockData.crypto[upperSymbol] || { 
        price: 1, 
        change: 0, 
        changePercent: 0, 
        name: 'Unknown Cryptocurrency',
        symbol: upperSymbol
      };
    } catch (error) {
      console.error('Crypto rate service error:', error);
      throw new Error(`Failed to fetch crypto rate for ${symbol}`);
    }
  }

  /**
   * Get multiple cryptocurrency rates
   * @param {string[]} symbols - Array of crypto symbols
   * @returns {Promise<Object>} Object with crypto data keyed by symbol
   */
  async getMultipleCryptoRates(symbols) {
    try {
      const rates = {};
      for (const symbol of symbols) {
        rates[symbol] = await this.getCryptoRate(symbol);
      }
      return rates;
    } catch (error) {
      console.error('Multiple crypto rates error:', error);
      throw new Error('Failed to fetch multiple crypto rates');
    }
  }

  /**
   * Get land/real estate rates by location
   * @param {string} location - Location identifier
   * @returns {Promise<Object>} Land rate data
   */
  async getLandRate(location) {
    try {
      const normalizedLocation = location.toLowerCase().replace(/\s+/g, '-');
      
      // In production, replace with real API call:
      // const response = await axios.get(`https://api.real-estate.com/rates/${normalizedLocation}`);
      // return this.formatLandData(response.data);
      
      return this.mockData.land[normalizedLocation] || { 
        pricePerSqFt: 200, 
        trend: 'stable', 
        changePercent: 0,
        city: location
      };
    } catch (error) {
      console.error('Land rate service error:', error);
      throw new Error(`Failed to fetch land rates for ${location}`);
    }
  }

  /**
   * Get multiple location land rates
   * @param {string[]} locations - Array of locations
   * @returns {Promise<Object>} Object with land data keyed by location
   */
  async getMultipleLandRates(locations) {
    try {
      const rates = {};
      for (const location of locations) {
        rates[location] = await this.getLandRate(location);
      }
      return rates;
    } catch (error) {
      console.error('Multiple land rates error:', error);
      throw new Error('Failed to fetch multiple land rates');
    }
  }

  /**
   * Get AI-based investment suggestions
   * @param {Array} assets - User's current assets
   * @returns {Promise<Object>} AI suggestions and portfolio analysis
   */
  async getAISuggestions(assets) {
    try {
      const portfolioAnalysis = this.analyzePortfolio(assets);
      const suggestions = this.generateSuggestions(portfolioAnalysis);
      
      return {
        suggestions,
        analysis: portfolioAnalysis,
        marketOutlook: await this.getMarketOutlook(),
        timestamp: new Date().toISOString()
      };
    } catch (error) {
      console.error('AI suggestion service error:', error);
      throw new Error('Failed to generate AI suggestions');
    }
  }

  /**
   * Analyze user portfolio
   * @param {Array} assets - User assets
   * @returns {Object} Portfolio analysis
   */
  analyzePortfolio(assets) {
    const totalValue = assets.reduce((sum, asset) => sum + (asset.currentPrice * asset.quantity), 0);
    
    // Calculate allocation by type
    const allocation = assets.reduce((acc, asset) => {
      const value = asset.currentPrice * asset.quantity;
      const percentage = totalValue > 0 ? (value / totalValue) * 100 : 0;
      
      if (!acc[asset.type]) {
        acc[asset.type] = { 
          value, 
          percentage, 
          count: 1,
          assets: [asset]
        };
      } else {
        acc[asset.type].value += value;
        acc[asset.type].percentage += percentage;
        acc[asset.type].count += 1;
        acc[asset.type].assets.push(asset);
      }
      
      return acc;
    }, {});

    // Calculate performance metrics
    const performance = this.calculatePerformanceMetrics(assets);

    return {
      totalValue,
      allocation,
      performance,
      riskLevel: this.calculateRiskLevel(allocation),
      diversificationScore: this.calculateDiversificationScore(allocation),
      assetCount: assets.length,
      typeCount: Object.keys(allocation).length
    };
  }

  /**
   * Calculate portfolio performance metrics
   * @param {Array} assets - User assets
   * @returns {Object} Performance metrics
   */
  calculatePerformanceMetrics(assets) {
    const totalInvestment = assets.reduce((sum, asset) => sum + (asset.purchasePrice * asset.quantity), 0);
    const totalCurrentValue = assets.reduce((sum, asset) => sum + (asset.currentPrice * asset.quantity), 0);
    const totalProfitLoss = totalCurrentValue - totalInvestment;
    const profitLossPercentage = totalInvestment > 0 ? (totalProfitLoss / totalInvestment) * 100 : 0;

    return {
      totalInvestment,
      totalCurrentValue,
      totalProfitLoss,
      profitLossPercentage,
      bestPerformer: this.getBestPerformer(assets),
      worstPerformer: this.getWorstPerformer(assets),
      averageReturn: assets.length > 0 ? 
        assets.reduce((sum, asset) => sum + (asset.profitLossPercentage || 0), 0) / assets.length : 0
    };
  }

  /**
   * Get best performing asset
   * @param {Array} assets - User assets
   * @returns {Object} Best performer asset
   */
  getBestPerformer(assets) {
    if (assets.length === 0) return null;
    
    return assets.reduce((best, asset) => {
      const currentReturn = asset.profitLossPercentage || 0;
      const bestReturn = best.profitLossPercentage || 0;
      return currentReturn > bestReturn ? asset : best;
    });
  }

  /**
   * Get worst performing asset
   * @param {Array} assets - User assets
   * @returns {Object} Worst performer asset
   */
  getWorstPerformer(assets) {
    if (assets.length === 0) return null;
    
    return assets.reduce((worst, asset) => {
      const currentReturn = asset.profitLossPercentage || 0;
      const worstReturn = worst.profitLossPercentage || 0;
      return currentReturn < worstReturn ? asset : worst;
    });
  }

  /**
   * Calculate portfolio risk level
   * @param {Object} allocation - Portfolio allocation by type
   * @returns {string} Risk level (High/Medium/Low)
   */
  calculateRiskLevel(allocation) {
    const highRiskTypes = ['crypto', 'stock'];
    const mediumRiskTypes = ['gold'];
    const lowRiskTypes = ['land', 'cash', 'other'];
    
    let riskScore = 0;
    
    Object.keys(allocation).forEach(type => {
      const percentage = allocation[type].percentage;
      
      if (highRiskTypes.includes(type)) {
        riskScore += percentage * 0.8;
      } else if (mediumRiskTypes.includes(type)) {
        riskScore += percentage * 0.5;
      } else {
        riskScore += percentage * 0.2;
      }
    });
    
    if (riskScore >= 60) return 'High';
    if (riskScore >= 30) return 'Medium';
    return 'Low';
  }

  /**
   * Calculate portfolio diversification score
   * @param {Object} allocation - Portfolio allocation by type
   * @returns {number} Diversification score (0-100)
   */
  calculateDiversificationScore(allocation) {
    const typesCount = Object.keys(allocation).length;
    const maxPercentage = Math.max(...Object.values(allocation).map(a => a.percentage));
    
    // Score based on number of asset types and concentration
    let score = typesCount * 20; // Max 80 points for diversity
    score += Math.max(0, 20 - (maxPercentage / 5)); // Max 20 points for low concentration
    
    return Math.min(100, Math.max(0, score));
  }

  /**
   * Generate investment suggestions based on portfolio analysis
   * @param {Object} analysis - Portfolio analysis
   * @returns {Array} Array of suggestions
   */
  generateSuggestions(analysis) {
    const suggestions = [];
    const { allocation, riskLevel, diversificationScore, performance } = analysis;

    // Diversification suggestions
    if (diversificationScore < 50) {
      suggestions.push({
        type: 'diversification',
        title: 'Improve Portfolio Diversification',
        message: 'Your portfolio could benefit from better diversification across different asset types.',
        priority: 'high',
        action: 'Consider adding bonds, international stocks, or alternative investments',
        impact: 'high'
      });
    }

    if (diversificationScore < 30) {
      suggestions.push({
        type: 'diversification',
        title: 'Highly Concentrated Portfolio',
        message: 'Your portfolio is heavily concentrated in few asset types, increasing risk.',
        priority: 'high',
        action: 'Rebalance portfolio to include at least 3-4 different asset types',
        impact: 'high'
      });
    }

    // Risk management suggestions
    if (riskLevel === 'High' && allocation.crypto && allocation.crypto.percentage > 30) {
      suggestions.push({
        type: 'risk_management',
        title: 'Reduce Crypto Exposure',
        message: 'Cryptocurrency allocation exceeds recommended levels for risk management.',
        priority: 'high',
        action: 'Consider reducing crypto to 10-15% of total portfolio',
        impact: 'medium'
      });
    }

    if (riskLevel === 'High' && allocation.stock && allocation.stock.percentage > 70) {
      suggestions.push({
        type: 'risk_management',
        title: 'High Stock Market Exposure',
        message: 'Stock allocation is very high, making portfolio vulnerable to market downturns.',
        priority: 'medium',
        action: 'Consider adding bonds or stable assets to reduce volatility',
        impact: 'medium'
      });
    }

    // Asset type specific suggestions
    if (!allocation.gold || allocation.gold.percentage < 5) {
      suggestions.push({
        type: 'asset_allocation',
        title: 'Consider Adding Gold',
        message: 'Gold can provide stability and act as a hedge during market volatility.',
        priority: 'medium',
        action: 'Add 5-10% gold exposure through ETFs or physical gold',
        impact: 'low'
      });
    }

    if (!allocation.land || allocation.land.percentage < 10) {
      suggestions.push({
        type: 'asset_allocation',
        title: 'Consider Real Estate Exposure',
        message: 'Real estate can provide stable long-term returns and diversification benefits.',
        priority: 'medium',
        action: 'Consider REITs or real estate funds for 10-15% allocation',
        impact: 'medium'
      });
    }

    // Emergency fund suggestion
    if (!allocation.cash || allocation.cash.percentage < 10) {
      suggestions.push({
        type: 'liquidity',
        title: 'Build Emergency Fund',
        message: 'Maintaining adequate cash reserves is important for financial stability.',
        priority: 'medium',
        action: 'Allocate 10-15% to cash or highly liquid assets',
        impact: 'high'
      });
    }

    // Performance-based suggestions
    if (performance.totalProfitLossPercentage < -10) {
      suggestions.push({
        type: 'performance',
        title: 'Portfolio Underperforming',
        message: 'Your portfolio has significant losses. Consider reviewing your investment strategy.',
        priority: 'high',
        action: 'Review asset allocation and consider tax-loss harvesting',
        impact: 'high'
      });
    }

    // Market outlook suggestions
    if (this.isMarketVolatile()) {
      suggestions.push({
        type: 'market_outlook',
        title: 'High Market Volatility',
        message: 'Current market conditions show increased volatility.',
        priority: 'medium',
        action: 'Consider defensive stocks or increasing cash position',
        impact: 'medium'
      });
    }

    return suggestions
      .sort((a, b) => {
        const priorityOrder = { high: 3, medium: 2, low: 1 };
        return priorityOrder[b.priority] - priorityOrder[a.priority];
      })
      .slice(0, 6); // Return top 6 suggestions
  }

  /**
   * Get general market outlook
   * @returns {Promise<Object>} Market outlook data
   */
  async getMarketOutlook() {
    try {
      // In production, integrate with market data APIs
      return {
        overall: 'neutral',
        stockMarket: 'volatile',
        cryptoMarket: 'bullish',
        goldOutlook: 'stable',
        realEstate: 'growing',
        lastUpdated: new Date().toISOString()
      };
    } catch (error) {
      console.error('Market outlook error:', error);
      return {
        overall: 'neutral',
        lastUpdated: new Date().toISOString()
      };
    }
  }

  /**
   * Check if market is currently volatile
   * @returns {boolean} Market volatility status
   */
  isMarketVolatile() {
    // Simple mock implementation
    // In production, use real volatility indices
    return Math.random() > 0.7; // 30% chance of volatile market
  }

  /**
   * Get bulk rates for multiple asset types
   * @param {Object} request - Request object with asset types and symbols
   * @returns {Promise<Object>} Combined rates data
   */
  async getBulkRates(request = {}) {
    try {
      const {
        stocks = [],
        crypto = [],
        locations = [],
        includeGold = true
      } = request;

      const results = {};

      if (includeGold) {
        results.gold = await this.getGoldRate();
      }

      if (stocks.length > 0) {
        results.stocks = await this.getMultipleStockRates(stocks);
      }

      if (crypto.length > 0) {
        results.crypto = await this.getMultipleCryptoRates(crypto);
      }

      if (locations.length > 0) {
        results.realEstate = await this.getMultipleLandRates(locations);
      }

      results.timestamp = new Date().toISOString();

      return results;
    } catch (error) {
      console.error('Bulk rates error:', error);
      throw new Error('Failed to fetch bulk rates');
    }
  }

  /**
   * Format gold data from API response
   * @param {Object} data - Raw API data
   * @returns {Object} Formatted gold data
   */
  formatGoldData(data) {
    // Implementation for formatting real API response
    return {
      price: data.price || 0,
      change: data.change || 0,
      changePercent: data.changePercent || 0,
      lastUpdated: data.lastUpdated || new Date().toISOString()
    };
  }

  /**
   * Format stock data from API response
   * @param {Object} data - Raw API data
   * @returns {Object} Formatted stock data
   */
  formatStockData(data) {
    // Implementation for formatting real API response
    return {
      price: data.price || data.c || 0,
      change: data.change || data.d || 0,
      changePercent: data.changePercent || data.dp || 0,
      name: data.name || '',
      symbol: data.symbol || ''
    };
  }

  /**
   * Format crypto data from API response
   * @param {Object} data - Raw API data
   * @returns {Object} Formatted crypto data
   */
  formatCryptoData(data) {
    // Implementation for formatting real API response
    return {
      price: data.price || data.usd || 0,
      change: data.change || data.price_change_24h || 0,
      changePercent: data.changePercent || data.price_change_percentage_24h || 0,
      name: data.name || '',
      symbol: data.symbol || ''
    };
  }

  /**
   * Format land data from API response
   * @param {Object} data - Raw API data
   * @returns {Object} Formatted land data
   */
  formatLandData(data) {
    // Implementation for formatting real API response
    return {
      pricePerSqFt: data.pricePerSqFt || data.price_per_sqft || 0,
      trend: data.trend || 'stable',
      changePercent: data.changePercent || data.yoy_change || 0,
      city: data.city || data.location || ''
    };
  }
}

// Create and export singleton instance
const financeDataService = new FinanceDataService();

module.exports = financeDataService;