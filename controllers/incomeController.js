import Income from '../models/Income.js';

// ========================================================
// ✅ VALIDATION UTILITIES
// ========================================================

const validateIncomeData = (data) => {
  const errors = [];

  // Source validation
  if (!data.source || data.source.trim().length === 0) {
    errors.push('Income source is required');
  } else if (data.source.trim().length < 2 || data.source.trim().length > 100) {
    errors.push('Source must be between 2 and 100 characters');
  }

  // Amount validation
  if (!data.amount || isNaN(data.amount)) {
    errors.push('Valid amount is required');
  } else if (Number(data.amount) <= 0) {
    errors.push('Amount must be greater than 0');
  } else if (Number(data.amount) > 1000000000) {
    errors.push('Amount is too large');
  }

  // Date validation
  if (!data.date) {
    errors.push('Date is required');
  } else {
    const inputDate = new Date(data.date);
    const today = new Date();
    if (isNaN(inputDate.getTime())) {
      errors.push('Valid date is required');
    } else if (inputDate > today) {
      errors.push('Date cannot be in the future');
    }
  }

  // Category validation
  const validCategories = ['salary', 'freelance', 'investment', 'business', 'rental', 'bonus', 'other'];
  if (data.category && !validCategories.includes(data.category)) {
    errors.push('Invalid income category');
  }

  // Description validation
  if (data.description && data.description.length > 500) {
    errors.push('Description cannot exceed 500 characters');
  }

  return errors;
};

// ========================================================
// ✅ INCOME CONTROLLERS
// ========================================================

/**
 * @desc    Get all income records with advanced filtering
 * @route   GET /api/income
 * @access  Private
 */
export const getIncomeHistory = async (req, res) => {
  try {
    const {
      page = 1,
      limit = 20,
      sortBy = 'date',
      sortOrder = 'desc',
      startDate,
      endDate,
      category,
      source,
      minAmount,
      maxAmount,
      projectId,
      search
    } = req.query;

    // Build filter object
    const filter = {
      tenantId: req.tenantId,
      isDeleted: false
    };

    // Date range filter
    if (startDate || endDate) {
      filter.date = {};
      if (startDate) filter.date.$gte = new Date(startDate);
      if (endDate) filter.date.$lte = new Date(endDate);
    }

    // Amount range filter
    if (minAmount || maxAmount) {
      filter.amount = {};
      if (minAmount) filter.amount.$gte = Number(minAmount);
      if (maxAmount) filter.amount.$lte = Number(maxAmount);
    }

    // Category filter
    if (category) {
      filter.category = category;
    }

    // Source filter (with search)
    if (source) {
      filter.source = { $regex: source, $options: 'i' };
    }

    // Project filter
    if (projectId) {
      filter.projectId = projectId;
    }

    // Search across multiple fields
    if (search) {
      filter.$or = [
        { source: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } },
        { category: { $regex: search, $options: 'i' } }
      ];
    }

    // Execute query with pagination
    const incomeRecords = await Income.find(filter)
      .sort({ [sortBy]: sortOrder === 'desc' ? -1 : 1 })
      .limit(limit * 1)
      .skip((page - 1) * limit)
      .populate('projectId', 'name description')
      .lean();

    const totalCount = await Income.countDocuments(filter);

    // Calculate summary stats
    const summaryStats = await Income.aggregate([
      { $match: filter },
      {
        $group: {
          _id: null,
          totalAmount: { $sum: '$amount' },
          averageAmount: { $avg: '$amount' },
          count: { $sum: 1 }
        }
      }
    ]);

    res.status(200).json({
      success: true,
      data: incomeRecords,
      pagination: {
        currentPage: parseInt(page),
        totalPages: Math.ceil(totalCount / limit),
        totalRecords: totalCount,
        hasNext: page < Math.ceil(totalCount / limit),
        hasPrev: page > 1,
        limit: parseInt(limit)
      },
      summary: summaryStats[0] || {
        totalAmount: 0,
        averageAmount: 0,
        count: 0
      }
    });
  } catch (error) {
    console.error('❌ Error fetching income history:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch income history',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

/**
 * @desc    Get single income record
 * @route   GET /api/income/:id
 * @access  Private
 */
export const getIncomeRecord = async (req, res) => {
  try {
    const incomeRecord = await Income.findOne({
      _id: req.params.id,
      tenantId: req.tenantId,
      isDeleted: false
    }).populate('projectId', 'name description status');

    if (!incomeRecord) {
      return res.status(404).json({
        success: false,
        message: 'Income record not found'
      });
    }

    res.status(200).json({
      success: true,
      data: incomeRecord
    });
  } catch (error) {
    console.error('❌ Error fetching income record:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch income record',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

/**
 * @desc    Create new income record
 * @route   POST /api/income
 * @access  Private
 */
export const createIncomeRecord = async (req, res) => {
  try {
    // Validate input data
    const validationErrors = validateIncomeData(req.body);
    if (validationErrors.length > 0) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: validationErrors
      });
    }

    const {
      source,
      amount,
      date,
      category = 'other',
      description = '',
      projectId,
      tags = [],
      recurring = false,
      paymentMethod = 'cash',
      status = 'received'
    } = req.body;

    const newIncome = new Income({
      source: source.trim(),
      amount: Number(amount),
      date: new Date(date),
      category,
      description: description.trim(),
      projectId: projectId || null,
      tags,
      recurring,
      paymentMethod,
      status,
      tenantId: req.tenantId
    });

    const savedIncome = await newIncome.save();
    await savedIncome.populate('projectId', 'name description');

    res.status(201).json({
      success: true,
      message: 'Income record created successfully',
      data: savedIncome
    });
  } catch (error) {
    console.error('❌ Error creating income record:', error);
    
    if (error.name === 'ValidationError') {
      return res.status(400).json({
        success: false,
        message: 'Validation error',
        error: Object.values(error.errors).map(err => err.message)
      });
    }

    res.status(500).json({
      success: false,
      message: 'Failed to create income record',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

/**
 * @desc    Update income record
 * @route   PUT /api/income/:id
 * @access  Private
 */
export const updateIncomeRecord = async (req, res) => {
  try {
    // Validate input data
    const validationErrors = validateIncomeData(req.body);
    if (validationErrors.length > 0) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: validationErrors
      });
    }

    const {
      source,
      amount,
      date,
      category,
      description,
      projectId,
      tags,
      recurring,
      paymentMethod,
      status
    } = req.body;

    const updateFields = {
      updatedAt: new Date()
    };

    // Only include fields that are provided
    if (source) updateFields.source = source.trim();
    if (amount) updateFields.amount = Number(amount);
    if (date) updateFields.date = new Date(date);
    if (category) updateFields.category = category;
    if (description !== undefined) updateFields.description = description.trim();
    if (projectId !== undefined) updateFields.projectId = projectId;
    if (tags !== undefined) updateFields.tags = tags;
    if (recurring !== undefined) updateFields.recurring = recurring;
    if (paymentMethod) updateFields.paymentMethod = paymentMethod;
    if (status) updateFields.status = status;

    const updatedIncome = await Income.findOneAndUpdate(
      {
        _id: req.params.id,
        tenantId: req.tenantId,
        isDeleted: false
      },
      { $set: updateFields },
      { new: true, runValidators: true }
    ).populate('projectId', 'name description');

    if (!updatedIncome) {
      return res.status(404).json({
        success: false,
        message: 'Income record not found'
      });
    }

    res.status(200).json({
      success: true,
      message: 'Income record updated successfully',
      data: updatedIncome
    });
  } catch (error) {
    console.error('❌ Error updating income record:', error);
    
    if (error.name === 'ValidationError') {
      return res.status(400).json({
        success: false,
        message: 'Validation error',
        error: Object.values(error.errors).map(err => err.message)
      });
    }

    res.status(500).json({
      success: false,
      message: 'Failed to update income record',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

/**
 * @desc    Delete income record (soft delete)
 * @route   DELETE /api/income/:id
 * @access  Private
 */
export const deleteIncomeRecord = async (req, res) => {
  try {
    const deletedIncome = await Income.findOneAndUpdate(
      {
        _id: req.params.id,
        tenantId: req.tenantId,
        isDeleted: false
      },
      {
        $set: {
          isDeleted: true,
          deletedAt: new Date()
        }
      },
      { new: true }
    );

    if (!deletedIncome) {
      return res.status(404).json({
        success: false,
        message: 'Income record not found'
      });
    }

    res.status(200).json({
      success: true,
      message: 'Income record deleted successfully',
      data: {
        id: deletedIncome._id,
        deletedAt: deletedIncome.deletedAt
      }
    });
  } catch (error) {
    console.error('❌ Error deleting income record:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to delete income record',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

/**
 * @desc    Get income statistics and analytics
 * @route   GET /api/income/stats/summary
 * @access  Private
 */
export const getIncomeStats = async (req, res) => {
  try {
    const { startDate, endDate, groupBy = 'month' } = req.query;
    
    const matchStage = {
      tenantId: req.tenantId,
      isDeleted: false
    };

    // Date range filter
    if (startDate || endDate) {
      matchStage.date = {};
      if (startDate) matchStage.date.$gte = new Date(startDate);
      if (endDate) matchStage.date.$lte = new Date(endDate);
    }

    // Main statistics
    const stats = await Income.aggregate([
      { $match: matchStage },
      {
        $group: {
          _id: null,
          totalIncome: { $sum: '$amount' },
          averageIncome: { $avg: '$amount' },
          count: { $sum: 1 },
          minIncome: { $min: '$amount' },
          maxIncome: { $max: '$amount' }
        }
      }
    ]);

    // Category statistics
    const categoryStats = await Income.aggregate([
      { $match: matchStage },
      {
        $group: {
          _id: '$category',
          total: { $sum: '$amount' },
          count: { $sum: 1 },
          average: { $avg: '$amount' }
        }
      },
      { $sort: { total: -1 } }
    ]);

    res.status(200).json({
      success: true,
      data: {
        overview: stats[0] || {
          totalIncome: 0,
          averageIncome: 0,
          count: 0,
          minIncome: 0,
          maxIncome: 0
        },
        byCategory: categoryStats
      }
    });
  } catch (error) {
    console.error('❌ Error fetching income stats:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch income statistics',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

/**
 * @desc    Get income by category
 * @route   GET /api/income/category/:category
 * @access  Private
 */
export const getIncomeByCategory = async (req, res) => {
  try {
    const { category } = req.params;
    const { page = 1, limit = 20, startDate, endDate } = req.query;

    const filter = {
      tenantId: req.tenantId,
      category,
      isDeleted: false
    };

    if (startDate || endDate) {
      filter.date = {};
      if (startDate) filter.date.$gte = new Date(startDate);
      if (endDate) filter.date.$lte = new Date(endDate);
    }

    const incomeRecords = await Income.find(filter)
      .sort({ date: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit)
      .populate('projectId', 'name')
      .lean();

    const totalCount = await Income.countDocuments(filter);
    const categoryTotal = await Income.aggregate([
      { $match: filter },
      { $group: { _id: null, total: { $sum: '$amount' } } }
    ]);

    res.status(200).json({
      success: true,
      data: incomeRecords,
      summary: {
        category,
        totalAmount: categoryTotal[0]?.total || 0,
        recordCount: totalCount
      },
      pagination: {
        currentPage: parseInt(page),
        totalPages: Math.ceil(totalCount / limit),
        totalRecords: totalCount
      }
    });
  } catch (error) {
    console.error('❌ Error fetching income by category:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch income by category',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

/**
 * @desc    Bulk delete income records
 * @route   DELETE /api/income/bulk/delete
 * @access  Private
 */
export const bulkDeleteIncome = async (req, res) => {
  try {
    const { ids } = req.body;

    if (!ids || !Array.isArray(ids) || ids.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Array of income record IDs is required'
      });
    }

    const result = await Income.updateMany(
      {
        _id: { $in: ids },
        tenantId: req.tenantId,
        isDeleted: false
      },
      {
        $set: {
          isDeleted: true,
          deletedAt: new Date()
        }
      }
    );

    res.status(200).json({
      success: true,
      message: `${result.modifiedCount} income records deleted successfully`,
      data: {
        deletedCount: result.modifiedCount
      }
    });
  } catch (error) {
    console.error('❌ Error bulk deleting income records:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to delete income records',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

/**
 * @desc    Get income summary overview
 * @route   GET /api/income/summary/overview
 * @access  Private
 */
export const getIncomeSummary = async (req, res) => {
  try {
    const { period = 'month' } = req.query;
    const now = new Date();
    let startDate;

    switch (period) {
      case 'week':
        startDate = new Date(now);
        startDate.setDate(now.getDate() - 7);
        break;
      case 'quarter':
        startDate = new Date(now);
        startDate.setMonth(now.getMonth() - 3);
        break;
      case 'year':
        startDate = new Date(now);
        startDate.setFullYear(now.getFullYear() - 1);
        break;
      default: // month
        startDate = new Date(now);
        startDate.setMonth(now.getMonth() - 1);
    }

    const currentPeriodData = await Income.aggregate([
      {
        $match: {
          tenantId: req.tenantId,
          date: { $gte: startDate, $lte: now },
          isDeleted: false
        }
      },
      {
        $group: {
          _id: null,
          total: { $sum: '$amount' },
          count: { $sum: 1 }
        }
      }
    ]);

    const current = currentPeriodData[0] || { total: 0, count: 0 };

    res.status(200).json({
      success: true,
      data: {
        currentPeriod: {
          total: current.total,
          count: current.count
        },
        period,
        dateRange: {
          start: startDate,
          end: now
        }
      }
    });
  } catch (error) {
    console.error('❌ Error fetching income summary:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch income summary',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};