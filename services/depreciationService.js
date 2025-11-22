//backend/service/depreciationService.js
class DepreciationService {
  
  // Calculate vehicle depreciation
  calculateVehicleDepreciation(vehicle) {
    const { purchasePrice, purchaseDate, vehicleDetails } = vehicle;
    const { year: manufactureYear, mileage = 0 } = vehicleDetails || {};
    
    const purchaseTime = new Date(purchaseDate);
    const now = new Date();
    const ageInYears = (now - purchaseTime) / (365 * 24 * 60 * 60 * 1000);
    
    // Standard depreciation rates by year
    const depreciationRates = [
      { year: 0, rate: 0 },
      { year: 1, rate: 15 },  // First year: 15%
      { year: 2, rate: 25 },  // Second year: 10% more
      { year: 3, rate: 35 },  // Third year: 10% more
      { year: 4, rate: 45 },  // Fourth year: 10% more
      { year: 5, rate: 55 },  // Fifth year: 10% more
      { year: 6, rate: 60 },  // Sixth year: 5% more
      { year: 7, rate: 65 },  // After that: slower
      { year: 8, rate: 70 },
      { year: 10, rate: 75 },
    ];
    
    // Find applicable rate
    let depreciationRate = 15; // Default first year
    for (let i = depreciationRates.length - 1; i >= 0; i--) {
      if (ageInYears >= depreciationRates[i].year) {
        depreciationRate = depreciationRates[i].rate;
        break;
      }
    }
    
    // Mileage adjustment (additional 1% per 10,000 km over 15,000 km/year expected)
    const expectedMileage = ageInYears * 15000;
    if (mileage > expectedMileage) {
      const excessMileage = mileage - expectedMileage;
      const mileageDepreciation = Math.floor(excessMileage / 10000) * 1;
      depreciationRate += Math.min(mileageDepreciation, 10); // Cap at 10% extra
    }
    
    // Calculate current value
    const currentValue = purchasePrice * (1 - depreciationRate / 100);
    
    return {
      currentValue: Math.round(Math.max(currentValue, purchasePrice * 0.15)), // Min 15% of original
      depreciationRate,
      ageInYears: ageInYears.toFixed(1),
      totalDepreciation: purchasePrice - currentValue
    };
  }
  
  // Future depreciation forecast
  forecastVehicleValue(vehicle, years = 5) {
    const forecasts = [];
    let baseValue = vehicle.currentValue;
    
    for (let year = 1; year <= years; year++) {
      // Depreciation slows down over time
      const annualRate = year <= 5 ? 10 : (year <= 7 ? 5 : 3);
      baseValue = baseValue * (1 - annualRate / 100);
      
      forecasts.push({
        year: new Date().getFullYear() + year,
        estimatedValue: Math.round(Math.max(baseValue, vehicle.purchasePrice * 0.10)),
        depreciationRate: -annualRate,
        confidence: 85
      });
    }
    
    return forecasts;
  }
}

module.exports = new DepreciationService();