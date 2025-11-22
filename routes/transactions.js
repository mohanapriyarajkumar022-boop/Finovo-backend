// routes/transactions.js
import express from 'express';
import Transaction from '../models/Transaction.js';
// import Project from '../models/Project.js'; // NEW: Import Project model
import { protect, tenantMiddleware } from '../middleware/authMiddleware.js';

const router = express.Router();

// Default tenant ID for unauthenticated users
const DEFAULT_TENANT_ID = '000000000000000000000002';

// ==================== TENANT ID MIDDLEWARE ====================
const handleTenantId = (req, res, next) => {
  // Priority: 1. From auth middleware, 2. From header, 3. Default
  if (!req.tenantId) {
    const headerTenantId = req.headers['tenant-id'] || req.headers['x-tenant-id'];
    req.tenantId = headerTenantId || DEFAULT_TENANT_ID;
  }
  
  console.log(`🏢 Processing request for tenant: ${req.tenantId}`);
  next();
};

// Apply tenant ID middleware to all routes
router.use(handleTenantId);

// ==================== OPTIONAL AUTH MIDDLEWARE ====================
const optionalAuth = (req, res, next) => {
  // Try to authenticate, but don't fail if no token
  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
    protect(req, res, (err) => {
      if (err) {
        // Authentication failed, continue with current tenant ID
        console.log('🔐 Authentication failed, continuing with tenant:', req.tenantId);
        next();
      } else {
        // Authentication succeeded, continue with tenant middleware
        tenantMiddleware(req, res, next);
      }
    });
  } else {
    // No auth header, continue with current tenant ID
    console.log('🔐 No auth header, continuing with tenant:', req.tenantId);
    next();
  }
};

router.use(optionalAuth);

// ==================== EXPENSE-SPECIFIC ROUTES (NEW) ====================

// Create expense record for project
router.post('/expenses', async (req, res) => {
  try {
    console.log('📝 Creating expense for tenant:', req.tenantId);
    console.log('📦 Request body:', req.body);
    
    const { projectId, category, amount, date, description, paymentMethod, vendor, receiptNumber } = req.body;

    // Validate required fields
    if (!projectId || !category || !amount || !date) {
      return res.status(400).json({
        success: false,
        message: 'Missing required fields: projectId, category, amount, date'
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

    const expenseData = { 
      projectId,
      type: 'expense',
      category,
      amount: parseFloat(amount),
      date: new Date(date),
      description,
      paymentMethod: paymentMethod || 'cash',
      vendor,
      receiptNumber,
      tenantId: req.tenantId
    };
    
    const expense = await Transaction.create(expenseData);
    
    // Update project's expenseIds array
    await Project.findByIdAndUpdate(projectId, {
      $push: { expenseIds: expense._id }
    });

    console.log('✅ Expense created:', expense._id);
    res.status(201).json({
      success: true,
      data: expense,
      message: 'Expense record created successfully'
    });
  } catch (error) {
    console.error('❌ Error creating expense:', error);
    res.status(400).json({ 
      success: false,
      message: 'Failed to create expense', 
      error: error.message 
    });
  }
});

// Get expenses for specific project
router.get('/expenses/project/:projectId', async (req, res) => {
  try {
    const { projectId } = req.params;
    console.log('📥 Fetching expenses for project:', projectId, 'tenant:', req.tenantId);
    
    const expenses = await Transaction.find({ 
      projectId,
      tenantId: req.tenantId,
      type: 'expense'
    })
    .populate('projectId', 'name color')
    .sort({ date: -1, createdAt: -1 });
    
    console.log(`✅ Found ${expenses.length} expenses for project`);
    res.status(200).json({
      success: true,
      data: expenses,
      count: expenses.length
    });
  } catch (error) {
    console.error('❌ Error fetching project expenses:', error);
    res.status(500).json({ 
      success: false,
      message: 'Failed to fetch project expenses', 
      error: error.message 
    });
  }
});

// Get all expenses for tenant
router.get('/expenses', async (req, res) => {
  try {
    const { projectId } = req.query;
    console.log('📥 Fetching expenses for tenant:', req.tenantId);
    
    let query = { 
      tenantId: req.tenantId,
      type: 'expense'
    };
    
    if (projectId) {
      query.projectId = projectId;
    }
    
    const expenses = await Transaction.find(query)
      .populate('projectId', 'name color status')
      .sort({ date: -1, createdAt: -1 });
    
    console.log(`✅ Found ${expenses.length} expenses`);
    res.status(200).json({
      success: true,
      data: expenses,
      count: expenses.length
    });
  } catch (error) {
    console.error('❌ Error fetching expenses:', error);
    res.status(500).json({ 
      success: false,
      message: 'Failed to fetch expenses', 
      error: error.message 
    });
  }
});

// Update expense record
router.put('/expenses/:id', async (req, res) => {
  try {
    const { id } = req.params;
    console.log('✏️ Updating expense:', id);
    console.log('📦 Update data:', req.body);
    
    // Validate required fields if provided
    if (req.body.amount !== undefined && req.body.amount < 0) {
      return res.status(400).json({
        success: false,
        message: 'Amount must be positive'
      });
    }
    
    const expense = await Transaction.findOneAndUpdate(
      { _id: id, tenantId: req.tenantId, type: 'expense' },
      req.body,
      { 
        new: true, // Return updated document
        runValidators: true // Run schema validators
      }
    );
    
    if (!expense) {
      console.log('❌ Expense not found:', id);
      return res.status(404).json({ 
        success: false,
        message: 'Expense not found or access denied' 
      });
    }
    
    console.log('✅ Expense updated:', expense._id);
    res.status(200).json({
      success: true,
      data: expense,
      message: 'Expense updated successfully'
    });
  } catch (error) {
    console.error('❌ Error updating expense:', error);
    res.status(400).json({ 
      success: false,
      message: 'Failed to update expense', 
      error: error.message 
    });
  }
});

// Delete expense record (soft delete)
router.delete('/expenses/:id', async (req, res) => {
  try {
    const { id } = req.params;
    console.log('🗑️ Deleting expense:', id);
    
    const expense = await Transaction.findOneAndUpdate(
      { _id: id, tenantId: req.tenantId, type: 'expense' },
      { isDeleted: true },
      { new: true }
    );
    
    if (!expense) {
      console.log('❌ Expense not found:', id);
      return res.status(404).json({ 
        success: false,
        message: 'Expense not found or access denied' 
      });
    }
    
    console.log('✅ Expense deleted:', id);
    res.status(200).json({ 
      success: true,
      message: 'Expense deleted successfully',
      id: id
    });
  } catch (error) {
    console.error('❌ Error deleting expense:', error);
    res.status(400).json({ 
      success: false,
      message: 'Failed to delete expense', 
      error: error.message 
    });
  }
});

// ==================== EXISTING TRANSACTION ROUTES (UNCHANGED) ====================

// ==================== GET ALL TRANSACTIONS ====================
router.get('/', async (req, res) => {
  try {
    console.log('📥 Fetching transactions for tenant:', req.tenantId);
    
    const transactions = await Transaction.find({ tenantId: req.tenantId })
      .sort({ date: -1, createdAt: -1 });
    
    console.log(`✅ Found ${transactions.length} transactions`);
    res.status(200).json(transactions);
  } catch (error) {
    console.error('❌ Error fetching transactions:', error);
    res.status(500).json({ 
      success: false,
      message: 'Failed to fetch transactions', 
      error: error.message 
    });
  }
});

// ==================== CREATE NEW TRANSACTION ====================
router.post('/', async (req, res) => {
  try {
    console.log('📝 Creating transaction for tenant:', req.tenantId);
    console.log('📦 Request body:', req.body);
    
    // Validate required fields
    const { date, amount, category, paymentMode } = req.body;
    if (!date || !amount || !category || !paymentMode) {
      return res.status(400).json({
        success: false,
        message: 'Missing required fields: date, amount, category, paymentMode'
      });
    }
    
    const transactionData = { 
      ...req.body, 
      tenantId: req.tenantId 
    };
    
    const transaction = await Transaction.create(transactionData);
    
    console.log('✅ Transaction created:', transaction._id);
    res.status(201).json(transaction);
  } catch (error) {
    console.error('❌ Error creating transaction:', error);
    res.status(400).json({ 
      success: false,
      message: 'Failed to create transaction', 
      error: error.message 
    });
  }
});

// ==================== BULK IMPORT TRANSACTIONS ====================
router.post('/bulk', async (req, res) => {
  try {
    console.log('📦 Bulk importing transactions for tenant:', req.tenantId);
    
    if (!Array.isArray(req.body)) {
      return res.status(400).json({
        success: false,
        message: 'Request body must be an array of transactions'
      });
    }
    
    console.log('📊 Number of transactions to import:', req.body.length);
    
    const transactionsWithTenant = req.body.map(t => ({ 
      ...t, 
      tenantId: req.tenantId 
    }));
    
    const result = await Transaction.insertMany(transactionsWithTenant, { 
      ordered: false // Continue on error
    });
    
    console.log(`✅ Imported ${result.length} transactions`);
    res.status(201).json({
      success: true,
      message: `${result.length} transactions imported successfully`,
      count: result.length,
      transactions: result
    });
  } catch (error) {
    console.error('❌ Error bulk importing transactions:', error);
    
    // Handle partial success in bulk insert
    if (error.writeErrors) {
      const successCount = error.insertedDocs?.length || 0;
      res.status(207).json({
        success: true,
        message: `Partially imported ${successCount} transactions with ${error.writeErrors.length} errors`,
        count: successCount,
        errors: error.writeErrors.map(e => ({
          index: e.index,
          message: e.errmsg
        }))
      });
    } else {
      res.status(400).json({ 
        success: false,
        message: 'Failed to import transactions', 
        error: error.message 
      });
    }
  }
});

// ==================== UPDATE TRANSACTION ====================
router.put('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    console.log('✏️ Updating transaction:', id);
    console.log('📦 Update data:', req.body);
    
    // Validate required fields if provided
    if (req.body.amount !== undefined && req.body.amount < 0) {
      return res.status(400).json({
        success: false,
        message: 'Amount must be positive'
      });
    }
    
    const transaction = await Transaction.findOneAndUpdate(
      { _id: id, tenantId: req.tenantId },
      req.body,
      { 
        new: true, // Return updated document
        runValidators: true // Run schema validators
      }
    );
    
    if (!transaction) {
      console.log('❌ Transaction not found:', id);
      return res.status(404).json({ 
        success: false,
        message: 'Transaction not found or access denied' 
      });
    }
    
    console.log('✅ Transaction updated:', transaction._id);
    res.status(200).json(transaction);
  } catch (error) {
    console.error('❌ Error updating transaction:', error);
    res.status(400).json({ 
      success: false,
      message: 'Failed to update transaction', 
      error: error.message 
    });
  }
});

// ==================== DELETE TRANSACTION ====================
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    console.log('🗑️ Deleting transaction:', id);
    
    const transaction = await Transaction.findOneAndDelete({ 
      _id: id, 
      tenantId: req.tenantId 
    });
    
    if (!transaction) {
      console.log('❌ Transaction not found:', id);
      return res.status(404).json({ 
        success: false,
        message: 'Transaction not found or access denied' 
      });
    }
    
    console.log('✅ Transaction deleted:', id);
    res.status(200).json({ 
      success: true,
      message: 'Transaction deleted successfully',
      id: id
    });
  } catch (error) {
    console.error('❌ Error deleting transaction:', error);
    res.status(400).json({ 
      success: false,
      message: 'Failed to delete transaction', 
      error: error.message 
    });
  }
});

// ==================== GET TRANSACTION BY ID ====================
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    console.log('🔍 Fetching transaction:', id);
    
    const transaction = await Transaction.findOne({ 
      _id: id, 
      tenantId: req.tenantId 
    });
    
    if (!transaction) {
      console.log('❌ Transaction not found:', id);
      return res.status(404).json({ 
        success: false,
        message: 'Transaction not found or access denied' 
      });
    }
    
    console.log('✅ Transaction found:', transaction._id);
    res.status(200).json(transaction);
  } catch (error) {
    console.error('❌ Error fetching transaction:', error);
    res.status(500).json({ 
      success: false,
      message: 'Failed to fetch transaction', 
      error: error.message 
    });
  }
});

// ==================== GET STATISTICS ====================
router.get('/stats/summary', async (req, res) => {
  try {
    console.log('📊 Fetching statistics for tenant:', req.tenantId);
    
    const transactions = await Transaction.find({ tenantId: req.tenantId });
    
    const totalExpenses = transactions
      .filter(t => t.type === 'expense')
      .reduce((sum, t) => sum + t.amount, 0);
    
    const totalIncome = transactions
      .filter(t => t.type === 'income')
      .reduce((sum, t) => sum + t.amount, 0);
    
    const categoryBreakdown = transactions.reduce((acc, t) => {
      if (!acc[t.category]) {
        acc[t.category] = 0;
      }
      acc[t.category] += t.amount;
      return acc;
    }, {});
    
    const stats = {
      totalExpenses,
      totalIncome,
      balance: totalIncome - totalExpenses,
      transactionCount: transactions.length,
      categoryBreakdown,
      expenseCount: transactions.filter(t => t.type === 'expense').length,
      incomeCount: transactions.filter(t => t.type === 'income').length
    };
    
    console.log('✅ Statistics calculated');
    res.status(200).json(stats);
  } catch (error) {
    console.error('❌ Error fetching statistics:', error);
    res.status(500).json({ 
      success: false,
      message: 'Failed to fetch statistics', 
      error: error.message 
    });
  }
});

export default router;