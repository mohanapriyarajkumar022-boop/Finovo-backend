import express from 'express';
import {
  getIncomeHistory,
  getIncomeRecord,
  createIncomeRecord,
  updateIncomeRecord,
  deleteIncomeRecord,
  getIncomeStats,
  getIncomeByCategory,
  bulkDeleteIncome,
  getIncomeSummary
} from '../controllers/incomeController.js';

const router = express.Router();

// ========================================================
// ✅ INCOME ROUTES
// ========================================================

/**
 * @route   GET /api/income
 * @desc    Get all income records with filtering, pagination, and sorting
 * @access  Private
 */
router.get('/', getIncomeHistory);

/**
 * @route   GET /api/income/stats/summary
 * @desc    Get income statistics and analytics
 * @access  Private
 */
router.get('/stats/summary', getIncomeStats);

/**
 * @route   GET /api/income/summary/overview
 * @desc    Get income overview with totals
 * @access  Private
 */
router.get('/summary/overview', getIncomeSummary);

/**
 * @route   GET /api/income/category/:category
 * @desc    Get income records by specific category
 * @access  Private
 */
router.get('/category/:category', getIncomeByCategory);

/**
 * @route   GET /api/income/:id
 * @desc    Get single income record by ID
 * @access  Private
 */
router.get('/:id', getIncomeRecord);

/**
 * @route   POST /api/income
 * @desc    Create new income record
 * @access  Private
 */
router.post('/', createIncomeRecord);

/**
 * @route   PUT /api/income/:id
 * @desc    Update income record
 * @access  Private
 */
router.put('/:id', updateIncomeRecord);

/**
 * @route   DELETE /api/income/:id
 * @desc    Delete single income record (soft delete)
 * @access  Private
 */
router.delete('/:id', deleteIncomeRecord);

/**
 * @route   DELETE /api/income/bulk/delete
 * @desc    Delete multiple income records
 * @access  Private
 */
router.delete('/bulk/delete', bulkDeleteIncome);

export default router;