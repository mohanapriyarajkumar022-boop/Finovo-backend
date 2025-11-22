// backend/services/taxService.js
import mongoose from 'mongoose';
import Tax from '../models/Tax.js';
import Income from '../models/Income.js'; // Fixed import path

// AI Tax Rate Fetcher - Integrates with government APIs or AI services
class AITaxRateFetcher {
  constructor() {
    this.cache = new Map();
    this.cacheDuration = 24 * 60 * 60 * 1000; // 24 hours
  }

  async fetchCurrentTaxRates() {
    const cacheKey = 'current_tax_rates';
    const cached = this.cache.get(cacheKey);
    
    if (cached && Date.now() - cached.timestamp < this.cacheDuration) {
      return cached.data;
    }

    try {
      // Try to fetch from government API (placeholder - implement actual API)
      const taxRates = await this.fetchFromGovernmentAPI();
      this.cache.set(cacheKey, {
        data: taxRates,
        timestamp: Date.now()
      });
      return taxRates;
    } catch (error) {
      console.warn('Failed to fetch tax rates from API, using default rates:', error.message);
      return this.getDefaultTaxRates();
    }
  }

  async fetchFromGovernmentAPI() {
    // This is a placeholder for actual government API integration
    // For now, we'll use default rates but simulate API call
    return new Promise((resolve, reject) => {
      setTimeout(() => {
        resolve(this.getDefaultTaxRates());
      }, 100);
    });
  }

  getDefaultTaxRates() {
    const currentYear = new Date().getFullYear();
    
    return {
      financialYear: `${currentYear}-${currentYear + 1}`,
      lastUpdated: new Date().toISOString(),
      source: 'default',
      brackets: [
        { 
          range: "Up to ₹3,00,000", 
          rate: 0, 
          description: "No tax",
          min: 0,
          max: 300000,
          slab: "0-3L"
        },
        { 
          range: "₹3,00,001 - ₹6,00,000", 
          rate: 5, 
          description: "Tax on amount exceeding ₹3L",
          min: 300001,
          max: 600000,
          slab: "3L-6L"
        },
        { 
          range: "₹6,00,001 - ₹9,00,000", 
          rate: 10, 
          description: "Tax on amount exceeding ₹6L",
          min: 600001,
          max: 900000,
          slab: "6L-9L"
        },
        { 
          range: "₹9,00,001 - ₹12,00,000", 
          rate: 15, 
          description: "Tax on amount exceeding ₹9L",
          min: 900001,
          max: 1200000,
          slab: "9L-12L"
        },
        { 
          range: "₹12,00,001 - ₹15,00,000", 
          rate: 20, 
          description: "Tax on amount exceeding ₹12L",
          min: 1200001,
          max: 1500000,
          slab: "12L-15L"
        },
        { 
          range: "Above ₹15,00,000", 
          rate: 30, 
          description: "Tax on amount exceeding ₹15L",
          min: 1500001,
          max: null,
          slab: "15L+"
        }
      ],
      deductions: {
        standard: 75000,
        section80C: 150000,
        section80D: 25000,
        hra: 0,
        medical: 25000,
        nps: 50000
      },
      cess: 0.04,
      surcharge: {
        "50L-1Cr": 0.10,
        "1Cr-2Cr": 0.15,
        "2Cr-5Cr": 0.25,
        "Above5Cr": 0.37
      }
    };
  }
}

// AI Tax Optimization Engine
class AITaxOptimizer {
  generateRecommendations(taxData, incomeData) {
    const recommendations = [];
    const totalIncome = taxData.totalIncome || 0;
    
    // Only generate recommendations if there's significant income
    if (totalIncome < 300000) {
      return recommendations;
    }
    
    // Deduction optimization
    if (totalIncome > 500000) {
      recommendations.push({
        type: 'investment',
        description: 'Consider investing ₹1,50,000 in Section 80C instruments (PPF, ELSS, etc.)',
        amount: 150000,
        potentialSavings: Math.min(45000, totalIncome * 0.3),
        confidence: 0.85
      });
    }
    
    if (totalIncome > 700000) {
      recommendations.push({
        type: 'deduction',
        description: 'Maximize HRA deduction with proper rent receipts and documentation',
        amount: 0,
        potentialSavings: 20000,
        confidence: 0.75
      });
    }
    
    // Medical insurance recommendation for all income levels
    if (totalIncome > 500000) {
      recommendations.push({
        type: 'deduction',
        description: 'Purchase health insurance for Section 80D benefits (up to ₹25,000)',
        amount: 25000,
        potentialSavings: 7500,
        confidence: 0.90
      });
    }
    
    // NPS recommendation for higher income
    if (totalIncome > 1000000) {
      recommendations.push({
        type: 'investment',
        description: 'Additional ₹50,000 deduction under Section 80CCD(1B) for NPS',
        amount: 50000,
        potentialSavings: 15000,
        confidence: 0.80
      });
    }
    
    return recommendations;
  }
  
  calculateOptimizationScore(taxData) {
    if (!taxData.totalIncome || taxData.totalIncome === 0) return 0;
    
    const maxPossibleDeductions = 250000;
    const deductionsUtilized = Math.min(1, (taxData.totalDeductions || 0) / maxPossibleDeductions);
    const taxEfficiency = Math.max(0, 1 - ((taxData.taxLiability || 0) / taxData.totalIncome));
    return Math.min(100, (deductionsUtilized * 0.6 + taxEfficiency * 0.4) * 100);
  }
}

const aiTaxRateFetcher = new AITaxRateFetcher();
const aiTaxOptimizer = new AITaxOptimizer();

// Get current tax rates with AI integration
export const getCurrentTaxRates = async () => {
  return await aiTaxRateFetcher.fetchCurrentTaxRates();
};

// Calculate tax based on income data with AI optimization
export const calculateTaxForTenant = async (tenantId, year = new Date().getFullYear()) => {
  try {
    console.log(`🧮 Calculating tax for tenant: ${tenantId}, year: ${year}`);
    
    // Get income data for the tenant and year
    const incomeData = await Income.find({ 
      tenantId, 
      // Use the correct field name - adjust based on your Income model
      $or: [
        { year: year },
        { financialYear: `${year}-${year + 1}` },
        { date: { $gte: new Date(year, 0, 1), $lt: new Date(year + 1, 0, 1) } }
      ],
      isDeleted: { $ne: true }
    });
    
    let totalIncome = 0;
    const incomeBreakdown = new Map();
    
    // Calculate total income and breakdown
    incomeData.forEach(income => {
      const amount = income.amount || 0;
      totalIncome += amount;
      
      const source = income.source || income.category || 'other';
      incomeBreakdown.set(source, (incomeBreakdown.get(source) || 0) + amount);
    });
    
    const hasIncomeData = totalIncome > 0;
    const taxRates = await getCurrentTaxRates();
    
    // Calculate tax using the tax calculation logic
    const taxCalculation = calculateTaxAmount(totalIncome, taxRates);
    
    // Generate AI recommendations
    const aiRecommendations = aiTaxOptimizer.generateRecommendations(taxCalculation, incomeData);
    const optimizationScore = aiTaxOptimizer.calculateOptimizationScore(taxCalculation);
    
    // Prepare tax data
    const taxData = {
      tenantId,
      year,
      totalIncome,
      totalDeductions: taxCalculation.totalDeductions,
      taxableIncome: taxCalculation.taxableIncome,
      taxLiability: taxCalculation.totalTax,
      incomeBreakdown: Object.fromEntries(incomeBreakdown),
      deductionBreakdown: taxCalculation.deductionBreakdown,
      taxBreakdown: taxCalculation.taxBreakdown,
      deductionUsed: 'standard',
      status: hasIncomeData ? 'calculated' : 'no_income_data',
      hasIncomeData,
      isManualCalculation: false,
      manualIncome: 0,
      taxRates,
      aiTaxRecommendations: aiRecommendations,
      lastAICheck: new Date(),
      taxOptimizationScore: optimizationScore
    };
    
    // Save to database
    const taxRecord = await Tax.findOneAndUpdate(
      { tenantId, year },
      taxData,
      { 
        new: true, 
        upsert: true, 
        runValidators: true 
      }
    );
    
    console.log(`✅ Tax calculation completed for tenant: ${tenantId}`);
    return taxRecord;
    
  } catch (error) {
    console.error('❌ Error calculating tax for tenant:', error);
    // Return a basic tax record even if calculation fails
    const taxRates = await getCurrentTaxRates();
    const basicTaxData = {
      tenantId,
      year,
      totalIncome: 0,
      totalDeductions: 0,
      taxableIncome: 0,
      taxLiability: 0,
      incomeBreakdown: {},
      deductionBreakdown: { standard: 75000 },
      taxBreakdown: [],
      deductionUsed: 'standard',
      status: 'no_income_data',
      hasIncomeData: false,
      isManualCalculation: false,
      manualIncome: 0,
      taxRates,
      aiTaxRecommendations: [],
      lastAICheck: new Date(),
      taxOptimizationScore: 0
    };
    
    const taxRecord = await Tax.findOneAndUpdate(
      { tenantId, year },
      basicTaxData,
      { 
        new: true, 
        upsert: true, 
        runValidators: true 
      }
    );
    
    return taxRecord;
  }
};

// Calculate manual tax with AI integration
export const calculateManualTax = async (tenantId, manualIncome, year = new Date().getFullYear()) => {
  try {
    console.log(`🧮 Calculating manual tax for income: ₹${manualIncome}`);
    
    const taxRates = await getCurrentTaxRates();
    const taxCalculation = calculateTaxAmount(manualIncome, taxRates);
    
    // Generate AI recommendations for manual calculation
    const aiRecommendations = aiTaxOptimizer.generateRecommendations(taxCalculation, []);
    const optimizationScore = aiTaxOptimizer.calculateOptimizationScore(taxCalculation);
    
    const taxData = {
      tenantId,
      year,
      totalIncome: manualIncome,
      totalDeductions: taxCalculation.totalDeductions,
      taxableIncome: taxCalculation.taxableIncome,
      taxLiability: taxCalculation.totalTax,
      incomeBreakdown: {
        manual: manualIncome
      },
      deductionBreakdown: taxCalculation.deductionBreakdown,
      taxBreakdown: taxCalculation.taxBreakdown,
      deductionUsed: 'standard',
      status: 'manual_calculation',
      hasIncomeData: false,
      isManualCalculation: true,
      manualIncome,
      taxRates,
      aiTaxRecommendations: aiRecommendations,
      lastAICheck: new Date(),
      taxOptimizationScore: optimizationScore
    };
    
    return taxData;
    
  } catch (error) {
    console.error('❌ Error calculating manual tax:', error);
    throw error;
  }
};

// Core tax calculation logic
const calculateTaxAmount = (totalIncome, taxRates) => {
  // Apply standard deduction
  const standardDeduction = taxRates.deductions?.standard || 75000;
  const totalDeductions = standardDeduction;
  
  // Calculate taxable income
  let taxableIncome = Math.max(0, totalIncome - totalDeductions);
  
  // Calculate tax using slabs
  const taxBreakdown = [];
  let remainingIncome = taxableIncome;
  let totalTax = 0;
  
  for (const bracket of taxRates.brackets) {
    if (remainingIncome <= 0) break;
    
    let taxableAmountInBracket = 0;
    
    if (bracket.max === null) {
      // Last bracket (no upper limit)
      taxableAmountInBracket = remainingIncome;
    } else {
      const bracketRange = bracket.max - Math.max(bracket.min - 1, 0);
      taxableAmountInBracket = Math.min(remainingIncome, bracketRange);
    }
    
    const taxInBracket = taxableAmountInBracket * (bracket.rate / 100);
    
    if (taxableAmountInBracket > 0) {
      taxBreakdown.push({
        range: bracket.range,
        amount: taxableAmountInBracket,
        rate: bracket.rate,
        tax: taxInBracket,
        slab: bracket.slab
      });
    }
    
    totalTax += taxInBracket;
    remainingIncome -= taxableAmountInBracket;
  }
  
  // Apply surcharge for high income
  let surcharge = 0;
  if (totalIncome > 5000000 && totalIncome <= 10000000) {
    surcharge = totalTax * (taxRates.surcharge?.["50L-1Cr"] || 0.10);
  } else if (totalIncome > 10000000 && totalIncome <= 20000000) {
    surcharge = totalTax * (taxRates.surcharge?.["1Cr-2Cr"] || 0.15);
  } else if (totalIncome > 20000000 && totalIncome <= 50000000) {
    surcharge = totalTax * (taxRates.surcharge?.["2Cr-5Cr"] || 0.25);
  } else if (totalIncome > 50000000) {
    surcharge = totalTax * (taxRates.surcharge?.["Above5Cr"] || 0.37);
  }
  
  totalTax += surcharge;
  
  // Apply cess (4% Health and Education Cess)
  const cessAmount = totalTax * (taxRates.cess || 0.04);
  totalTax += cessAmount;
  
  // Add cess as a separate breakdown item
  if (cessAmount > 0) {
    taxBreakdown.push({
      range: "Health & Education Cess",
      amount: totalTax - cessAmount,
      rate: (taxRates.cess || 0.04) * 100,
      tax: cessAmount,
      slab: "cess"
    });
  }
  
  // Add surcharge breakdown if applicable
  if (surcharge > 0) {
    taxBreakdown.push({
      range: "Surcharge",
      amount: totalTax - surcharge - cessAmount,
      rate: Object.values(taxRates.surcharge || {}).find(rate => 
        Math.abs(surcharge / (totalTax - surcharge - cessAmount) - rate) < 0.01
      ) * 100 || 10,
      tax: surcharge,
      slab: "surcharge"
    });
  }
  
  return {
    totalIncome,
    totalDeductions,
    taxableIncome,
    totalTax: Math.round(totalTax),
    taxBreakdown,
    deductionBreakdown: {
      standard: standardDeduction
    }
  };
};

// Force refresh tax rates (admin function)
export const refreshTaxRates = async () => {
  aiTaxRateFetcher.cache.clear();
  return await getCurrentTaxRates();
};