// backend/routes/taxRoutes.js
import express from 'express';
import Tax from '../models/Tax.js';
import { calculateTaxForTenant, calculateManualTax } from '../services/taxService.js';
import { protect, tenantMiddleware } from '../middleware/authMiddleware.js';

const router = express.Router();

// Get current year tax calculation
router.get('/current', protect, tenantMiddleware, async (req, res) => {
  try {
    const currentYear = new Date().getFullYear();
    
    console.log(`📊 Getting tax data for tenant: ${req.tenantId}, year: ${currentYear}`);
    
    // First, try to get existing tax calculation
    let taxCalculation = await Tax.findOne({ 
      tenantId: req.tenantId, 
      year: currentYear 
    });

    // If no calculation exists or it's not a manual calculation, calculate based on income data
    if (!taxCalculation || !taxCalculation.isManualCalculation) {
      console.log('🔄 Calculating tax from income data...');
      taxCalculation = await calculateTaxForTenant(req.tenantId, currentYear);
    }

    console.log('✅ Tax data retrieved successfully');
    res.status(200).json({
      success: true,
      data: taxCalculation
    });
  } catch (error) {
    console.error('❌ Error getting current tax:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get tax calculation',
      error: error.message
    });
  }
});

// Calculate manual tax
router.post('/calculate/manual', protect, tenantMiddleware, async (req, res) => {
  try {
    const { manualIncome, year = new Date().getFullYear() } = req.body;
    
    if (!manualIncome || manualIncome < 0) {
      return res.status(400).json({
        success: false,
        message: 'Valid manual income amount is required'
      });
    }
    
    console.log(`🧮 Manual tax calculation for tenant: ${req.tenantId}, income: ₹${manualIncome}`);
    
    const manualTaxData = await calculateManualTax(req.tenantId, parseFloat(manualIncome), year);
    
    // Save manual calculation to database
    const manualTaxCalculation = await Tax.findOneAndUpdate(
      { tenantId: req.tenantId, year },
      manualTaxData,
      { 
        new: true, 
        upsert: true, 
        runValidators: true 
      }
    );
    
    res.status(200).json({
      success: true,
      data: manualTaxCalculation,
      message: 'Manual tax calculation completed'
    });
  } catch (error) {
    console.error('❌ Error calculating manual tax:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to calculate manual tax',
      error: error.message
    });
  }
});

// Reset to income-based calculation
router.post('/reset', protect, tenantMiddleware, async (req, res) => {
  try {
    const { year = new Date().getFullYear() } = req.body;
    
    console.log(`🔄 Resetting tax calculation to income-based for tenant: ${req.tenantId}`);
    
    const taxCalculation = await calculateTaxForTenant(req.tenantId, year);
    
    res.status(200).json({
      success: true,
      data: taxCalculation,
      message: 'Tax calculation reset to income-based data'
    });
  } catch (error) {
    console.error('❌ Error resetting tax calculation:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to reset tax calculation',
      error: error.message
    });
  }
});

// Get tax reports
router.get('/reports', protect, tenantMiddleware, async (req, res) => {
  try {
    console.log(`📋 Fetching tax reports for tenant: ${req.tenantId}`);
    
    const reports = await Tax.find({ tenantId: req.tenantId })
      .sort({ year: -1 })
      .select('-__v');
    
    console.log(`✅ Found ${reports.length} tax reports`);
    res.status(200).json({
      success: true,
      data: reports
    });
  } catch (error) {
    console.error('❌ Error getting tax reports:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get tax reports',
      error: error.message
    });
  }
});

export default router;