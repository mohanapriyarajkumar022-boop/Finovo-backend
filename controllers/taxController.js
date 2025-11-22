import Tax from '../models/Tax.js';
import Project from '../models/Project.js';

// Create tax record
export const createTax = async (req, res) => {
  try {
    const { projectId, taxType, amount, date, dueDate, description, status, taxPeriod, taxRate } = req.body;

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

    const tax = new Tax({
      projectId,
      taxType,
      amount: parseFloat(amount),
      date: new Date(date),
      dueDate: new Date(dueDate),
      description,
      status: status || 'pending',
      taxPeriod,
      taxRate,
      tenantId: req.tenantId
    });

    await tax.save();

    // Update project's taxIds array
    await Project.findByIdAndUpdate(projectId, {
      $push: { taxIds: tax._id }
    });

    res.status(201).json({
      success: true,
      data: tax,
      message: 'Tax record created successfully'
    });
  } catch (error) {
    console.error('Error creating tax:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to create tax record',
      error: error.message
    });
  }
};

// Get taxes for project
export const getTaxes = async (req, res) => {
  try {
    const { projectId } = req.query;

    let query = { tenantId: req.tenantId, isDeleted: false };
    if (projectId) {
      query.projectId = projectId;
    }

    const taxes = await Tax.find(query)
      .populate('projectId', 'name color')
      .sort({ dueDate: 1, createdAt: -1 });

    res.status(200).json({
      success: true,
      data: taxes,
      count: taxes.length
    });
  } catch (error) {
    console.error('Error fetching taxes:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch tax records',
      error: error.message
    });
  }
};

// Update tax record
export const updateTax = async (req, res) => {
  try {
    const { id } = req.params;

    const tax = await Tax.findOneAndUpdate(
      { _id: id, tenantId: req.tenantId },
      req.body,
      { new: true, runValidators: true }
    );

    if (!tax) {
      return res.status(404).json({
        success: false,
        message: 'Tax record not found'
      });
    }

    res.status(200).json({
      success: true,
      data: tax,
      message: 'Tax record updated successfully'
    });
  } catch (error) {
    console.error('Error updating tax:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update tax record',
      error: error.message
    });
  }
};

// Delete tax record (soft delete)
export const deleteTax = async (req, res) => {
  try {
    const { id } = req.params;

    const tax = await Tax.findOneAndUpdate(
      { _id: id, tenantId: req.tenantId },
      { isDeleted: true },
      { new: true }
    );

    if (!tax) {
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
    console.error('Error deleting tax:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to delete tax record',
      error: error.message
    });
  }
};