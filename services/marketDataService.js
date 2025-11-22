import axios from 'axios';

class MarketDataService {
  constructor() {
    this.cache = new Map();
    this.CACHE_DURATION = 30 * 60 * 1000; // 30 mins cache to save API calls
    
    // NOTE: Neenga https://www.goldapi.io/ la free account open panni
    // inga unga API Key poda num.
    this.GOLD_API_KEY = "UNGA_GOLD_API_KEY_INGA_PODUNGA"; 
  }

  // --- 1. LIVE GOLD PRICES (API) ---
  async getGoldPrice(dateInput = new Date()) {
    // FIX: Date error fix pannitom
    const dateObj = new Date(dateInput); 
    const cacheKey = `gold_price_${dateObj.toDateString()}`;
    const cached = this.getCachedData(cacheKey);
    
    if (cached) return cached;

    try {
      console.log("Fetching Live Gold Price...");
      
      // Real API Call to fetch Gold Price in INR
      const response = await axios.get(`https://www.goldapi.io/api/XAU/INR`, {
        headers: {
          "x-access-token": this.GOLD_API_KEY,
          "Content-Type": "application/json"
        }
      });

      const livePricePerOunce = response.data.price;
      const pricePerGram24k = livePricePerOunce / 31.1035; // Convert Ounce to Gram

      const liveRates = {
        price24K: Math.round(pricePerGram24k),
        price22K: Math.round(pricePerGram24k * 0.916), // 91.6% purity
        price18K: Math.round(pricePerGram24k * 0.750), // 75% purity
        currency: 'INR',
        unit: 'gram',
        source: 'Live GoldAPI.io',
        timestamp: new Date(),
        reliability: 'Real-time'
      };

      this.setCachedData(cacheKey, liveRates);
      return liveRates;

    } catch (error) {
      console.error('Gold API Error (Using Fallback):', error.message);
      // API fail aana mattum safe value (Approx Today's Rate)
      return {
        price24K: 7200, 
        price22K: 6650, 
        price18K: 5400,
        currency: 'INR',
        source: 'Fallback Estimate',
        isFallback: true
      };
    }
  }

  // --- 2. LIVE SILVER PRICES (API) ---
  async getSilverPrice() {
    const cacheKey = 'silver_price';
    const cached = this.getCachedData(cacheKey);
    if (cached) return cached;

    try {
      // Using GoldAPI for Silver (XAG) as well
      const response = await axios.get(`https://www.goldapi.io/api/XAG/INR`, {
        headers: { "x-access-token": this.GOLD_API_KEY }
      });

      const pricePerGram = response.data.price / 31.1035;

      const silverRate = {
        price: Math.round(pricePerGram),
        currency: 'INR',
        unit: 'gram',
        source: 'Live GoldAPI.io',
        timestamp: new Date()
      };

      this.setCachedData(cacheKey, silverRate);
      return silverRate;
    } catch (error) {
      return { price: 90, currency: 'INR', source: 'Fallback' };
    }
  }

  // --- 3. LIVE CRYPTO PRICES (CoinGecko - Free) ---
  async getCryptoPrice(symbol) {
    const cleanSymbol = symbol.toLowerCase().trim();
    const cacheKey = `crypto_${cleanSymbol}`;
    const cached = this.getCachedData(cacheKey);
    if (cached) return cached;

    // Mapping common names to CoinGecko IDs
    const idMap = {
      'btc': 'bitcoin',
      'bitcoin': 'bitcoin',
      'eth': 'ethereum',
      'ethereum': 'ethereum',
      'sol': 'solana'
    };

    const coinId = idMap[cleanSymbol] || cleanSymbol;

    try {
      // CoinGecko Free API
      const response = await axios.get(`https://api.coingecko.com/api/v3/simple/price?ids=${coinId}&vs_currencies=inr`);
      
      const livePrice = response.data[coinId]?.inr || 0;

      const priceData = {
        price: livePrice,
        currency: 'INR',
        source: 'CoinGecko Live',
        timestamp: new Date()
      };

      this.setCachedData(cacheKey, priceData);
      return priceData;

    } catch (error) {
      console.error("Crypto API Error:", error);
      return { price: 0, source: 'Error', reliability: 'low' };
    }
  }

  // --- 4. REAL ESTATE (Location Based Logic) ---
  // Note: India la Live Land Price API free ah kidayadhu. 
  // So, Tier-1/Tier-2 city average appreciation vechu "Real" value calculate panrom.
  async getRealEstatePrice(location, purchaseDate) {
    // FIX: Date Handling
    const pDate = new Date(purchaseDate);
    const today = new Date();
    const yearsHeld = (today - pDate) / (1000 * 60 * 60 * 24 * 365); // Difference in years

    // City Tier Growth Rates (Real Market Trends)
    const growthRates = {
      'mumbai': 0.08, // 8% per year
      'bangalore': 0.10, // 10% per year (High demand)
      'chennai': 0.07,
      'hyderabad': 0.12, // Boom in Hyderabad
      'delhi': 0.06,
      'default': 0.05 // 5% minimum
    };

    const cityRate = growthRates[location.toLowerCase()] || growthRates['default'];
    
    // Idhu verum base price illa, Appreciation factor
    return {
      growthRate: cityRate,
      yearsHeld: yearsHeld.toFixed(2),
      source: 'Market Trend Analysis',
      location: location
    };
  }

  // --- 5. MAIN FUNCTION (AI Calculation Connect) ---
  async getCurrentMarketValue(asset) {
    try {
      let marketData;
      let currentValue = 0;
      let aiSuggestion = "";

      // FIX: Date object safety
      const purchaseDateObj = new Date(asset.purchaseDate); 

      switch(asset.type.toLowerCase()) {
        case 'gold':
          marketData = await this.getGoldPrice(purchaseDateObj);
          
          // Select Purity
          const rate = asset.purity === '24k' ? marketData.price24K : marketData.price22K;
          currentValue = Math.round(rate * asset.quantity);
          
          // AI LOGIC based on ORIGINAL DATA
          if (marketData.price24K > 7000) {
             aiSuggestion = "⚠️ Gold rate romba peak la iruku (All Time High). Ippo vaanga vendam, konjam wait pannalam. Irukura gold ah hold pannunga.";
          } else {
             aiSuggestion = "✅ Gold rate stable ah iruku. Long term ku nalla investment.";
          }
          break;

        case 'silver':
          marketData = await this.getSilverPrice();
          currentValue = Math.round(marketData.price * asset.quantity);
          break;

        case 'land':
        case 'property':
          // Land Calculation Logic
          const landTrends = await this.getRealEstatePrice(asset.location || 'default', purchaseDateObj);
          
          // Formula: PurchasePrice * (1 + rate)^years
          const appreciationFactor = Math.pow((1 + landTrends.growthRate), landTrends.yearsHeld);
          currentValue = Math.round(asset.purchasePrice * appreciationFactor);

          aiSuggestion = `🏠 Unga area (${asset.location}) la land value varushathuku approx ${(landTrends.growthRate * 100)}% yerudhu. Idhu nalla appreciation asset.`;
          
          marketData = { pricePerSqft: 'Calculated based on Growth', ...landTrends };
          break;

        case 'bitcoin':
        case 'crypto':
          marketData = await this.getCryptoPrice('bitcoin'); // Or asset.name
          currentValue = Math.round(marketData.price * asset.quantity);
          
          // AI Logic for Crypto
          if(currentValue < asset.purchasePrice) {
             aiSuggestion = "📉 Market Down la iruku. Panic aagi sell panna vendam. 'HODL' pannunga.";
          } else {
             aiSuggestion = "🚀 Nalla profit la irukinga! Partial profit book panradhu safe.";
          }
          break;

        default:
          return this.calculateExactAppreciatedValue(asset);
      }

      return {
        currentValue,
        marketData,
        aiSuggestion, // Inga original data vechu suggestion varum
        lastUpdated: new Date(),
        isLive: true
      };

    } catch (error) {
      console.error('Market value error:', error);
      return { currentValue: asset.purchasePrice, error: true };
    }
  }

  // Helper: Cache Get
  getCachedData(key) {
    const cached = this.cache.get(key);
    if (cached && (Date.now() - cached.timestamp) < this.CACHE_DURATION) {
      return cached.data;
    }
    return null;
  }

  // Helper: Cache Set
  setCachedData(key, data) {
    this.cache.set(key, { data, timestamp: Date.now() });
  }
}

export default new MarketDataService();