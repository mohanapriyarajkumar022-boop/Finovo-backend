import Transaction from '../models/Transaction.js';
import Project from '../models/Project.js';

// Create expense record
export const createExpense = async (req, res) => {
  try {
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

    const expense = new Transaction({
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
    });

    await expense.save();

    // Update project's expenseIds array
    await Project.findByIdAndUpdate(projectId, {
      $push: { expenseIds: expense._id }
    });

    res.status(201).json({
      success: true,
      data: expense,
      message: 'Expense record created successfully'
    });
  } catch (error) {
    console.error('Error creating expense:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to create expense record',
      error: error.message
    });
  }
};

// Get expenses for project
export const getExpenses = async (req, res) => {
  try {
    const { projectId } = req.query;

    let query = { 
      tenantId: req.tenantId, 
      type: 'expense',
      isDeleted: false 
    };
    
    if (projectId) {
      query.projectId = projectId;
    }

    const expenses = await Transaction.find(query)
      .populate('projectId', 'name color')
      .sort({ date: -1, createdAt: -1 });

    res.status(200).json({
      success: true,
      data: expenses,
      count: expenses.length
    });
  } catch (error) {
    console.error('Error fetching expenses:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch expense records',
      error: error.message
    });
  }
};

// Update expense record
export const updateExpense = async (req, res) => {
  try {
    const { id } = req.params;

    const expense = await Transaction.findOneAndUpdate(
      { _id: id, tenantId: req.tenantId, type: 'expense' },
      req.body,
      { new: true, runValidators: true }
    );

    if (!expense) {
      return res.status(404).json({
        success: false,
        message: 'Expense record not found'
      });
    }

    res.status(200).json({
      success: true,
      data: expense,
      message: 'Expense record updated successfully'
    });
  } catch (error) {
    console.error('Error updating expense:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update expense record',
      error: error.message
    });
  }
};

// Delete expense record (soft delete)
export const deleteExpense = async (req, res) => {
  try {
    const { id } = req.params;

    const expense = await Transaction.findOneAndUpdate(
      { _id: id, tenantId: req.tenantId, type: 'expense' },
      { isDeleted: true },
      { new: true }
    );

    if (!expense) {
      return res.status(404).json({
        success: false,
        message: 'Expense record not found'
      });
    }

    res.status(200).json({
      success: true,
      message: 'Expense record deleted successfully'
    });
  } catch (error) {
    console.error('Error deleting expense:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to delete expense record',
      error: error.message
    });
  }
};