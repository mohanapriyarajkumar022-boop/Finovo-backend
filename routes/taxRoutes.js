// routes/taxRoutes.js
import express from 'express';
import Tax from '../models/Tax.js';
// import Project from '../models/Project.js'; // NEW: Import Project model
import { 
  calculateTaxForTenant, 
  calculateManualTax, 
  getCurrentTaxRates, 
  refreshTaxRates 
} from '../services/taxService.js';
import { protect, tenantMiddleware } from '../middleware/authMiddleware.js';

const router = express.Router();

// NEW: Manual tax record routes
router.post('/records', protect, tenantMiddleware, async (req, res) => {
  try {
    const { projectId, taxType, amount, date, dueDate, description, status, taxPeriod } = req.body;

    // Validate required fields
    if (!projectId || !taxType || !amount || !date || !dueDate) {
      return res.status(400).json({
        success: false,
        message: 'Missing required fields: projectId, taxType, amount, date, dueDate'
      });
    }

    // Check if project exists and belongs to tenant
    const project = await Project.findOne({
      _id: projectId,
      tenantId: req.tenantId,
      isDeleted: false
    });

    if (!project) {
      return res.status(404).json({
        success: false,
        message: 'Project not found'
      });
    }

    const taxRecord = new Tax({
      projectId,
      taxType,
      amount: parseFloat(amount),
      date: new Date(date),
      dueDate: new Date(dueDate),
      description,
      status: status || 'pending',
      taxPeriod,
      tenantId: req.tenantId
    });

    await taxRecord.save();

    // Update project's taxIds array
    await Project.findByIdAndUpdate(projectId, {
      $push: { taxIds: taxRecord._id }
    });

    res.status(201).json({
      success: true,
      data: taxRecord,
      message: 'Tax record created successfully'
    });
  } catch (error) {
    console.error('❌ Error creating tax record:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to create tax record',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
});

// NEW: Get tax records for project
router.get('/records/project/:projectId', protect, tenantMiddleware, async (req, res) => {
  try {
    const { projectId } = req.params;

    const taxRecords = await Tax.find({
      projectId,
      tenantId: req.tenantId,
      isDeleted: false
    })
    .populate('projectId', 'name color')
    .sort({ dueDate: 1, createdAt: -1 });

    res.status(200).json({
      success: true,
      data: taxRecords,
      count: taxRecords.length
    });
  } catch (error) {
    console.error('❌ Error fetching tax records:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch tax records',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
});

// NEW: Get all tax records for tenant
router.get('/records', protect, tenantMiddleware, async (req, res) => {
  try {
    const { projectId } = req.query;

    let query = { tenantId: req.tenantId, isDeleted: false };
    if (projectId) {
      query.projectId = projectId;
    }

    const taxRecords = await Tax.find(query)
      .populate('projectId', 'name color status')
      .sort({ dueDate: 1, createdAt: -1 });

    res.status(200).json({
      success: true,
      data: taxRecords,
      count: taxRecords.length
    });
  } catch (error) {
    console.error('❌ Error fetching tax records:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch tax records',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
});

// NEW: Update tax record
router.put('/records/:id', protect, tenantMiddleware, async (req, res) => {
  try {
    const { id } = req.params;

    const taxRecord = await Tax.findOneAndUpdate(
      { _id: id, tenantId: req.tenantId },
      req.body,
      { new: true, runValidators: true }
    );

    if (!taxRecord) {
      return res.status(404).json({
        success: false,
        message: 'Tax record not found'
      });
    }

    res.status(200).json({
      success: true,
      data: taxRecord,
      message: 'Tax record updated successfully'
    });
  } catch (error) {
    console.error('❌ Error updating tax record:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update tax record',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
});

// NEW: Delete tax record (soft delete)
router.delete('/records/:id', protect, tenantMiddleware, async (req, res) => {
  try {
    const { id } = req.params;

    const taxRecord = await Tax.findOneAndUpdate(
      { _id: id, tenantId: req.tenantId },
      { isDeleted: true },
      { new: true }
    );

    if (!taxRecord) {
      return res.status(404).json({
        success: false,
        message: 'Tax record not found'
      });
    }

    res.status(200).json({
      success: true,
      message: 'Tax record deleted successfully'
    });
  } catch (error) {
    console.error('❌ Error deleting tax record:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to delete tax record',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
});

// ============ EXISTING TAX CALCULATION ROUTES (UNCHANGED) ============

// Get current year tax calculation
router.get('/current', protect, tenantMiddleware, async (req, res) => {
  try {
    const currentYear = new Date().getFullYear();
    
    console.log(`📊 Getting tax data for tenant: ${req.tenantId}, year: ${currentYear}`);
    
    let taxCalculation = await Tax.findOne({ 
      tenantId: req.tenantId, 
      year: currentYear 
    });

    if (!taxCalculation || !taxCalculation.taxRates || 
        (Date.now() - new Date(taxCalculation.updatedAt).getTime() > 24 * 60 * 60 * 1000)) {
      console.log('🔄 Calculating/updating tax data...');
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
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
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
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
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
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
});

// Get current tax rates
router.get('/rates', protect, tenantMiddleware, async (req, res) => {
  try {
    console.log('📋 Fetching current tax rates...');
    const taxRates = await getCurrentTaxRates();
    
    res.status(200).json({
      success: true,
      data: taxRates
    });
  } catch (error) {
    console.error('❌ Error getting tax rates:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get tax rates',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
});

// Refresh tax rates (admin function)
router.post('/rates/refresh', protect, tenantMiddleware, async (req, res) => {
  try {
    console.log('🔄 Refreshing tax rates...');
    const taxRates = await refreshTaxRates();
    
    res.status(200).json({
      success: true,
      data: taxRates,
      message: 'Tax rates refreshed successfully'
    });
  } catch (error) {
    console.error('❌ Error refreshing tax rates:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to refresh tax rates',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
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
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
});

// Get AI recommendations
router.get('/ai/recommendations', protect, tenantMiddleware, async (req, res) => {
  try {
    const currentYear = new Date().getFullYear();
    console.log(`🤖 Fetching AI recommendations for tenant: ${req.tenantId}`);
    
    let taxData = await Tax.findOne({ 
      tenantId: req.tenantId, 
      year: currentYear 
    });
    
    if (!taxData) {
      taxData = await calculateTaxForTenant(req.tenantId, currentYear);
    }
    
    if (!taxData.aiTaxRecommendations || taxData.aiTaxRecommendations.length === 0 ||
        (Date.now() - new Date(taxData.lastAICheck).getTime() > 24 * 60 * 60 * 1000)) {
      taxData = await calculateTaxForTenant(req.tenantId, currentYear);
    }
    
    res.status(200).json({
      success: true,
      data: {
        recommendations: taxData.aiTaxRecommendations || [],
        optimizationScore: taxData.taxOptimizationScore || 0,
        lastUpdated: taxData.lastAICheck || new Date()
      }
    });
  } catch (error) {
    console.error('❌ Error getting AI recommendations:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get AI recommendations',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
});

export default router;