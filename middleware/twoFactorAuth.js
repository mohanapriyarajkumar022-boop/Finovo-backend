//middleware/twoFactorAuth.js
const twoFactorService = require('../services/twoFactorService');

// Middleware to check if 2FA is required
const requireTwoFactor = async (req, res, next) => {
  try {
    const { tenantId } = req.body;
    const userId = req.user.id;

    const is2FAEnabled = await twoFactorService.isTwoFactorEnabled(userId, tenantId);
    
    if (is2FAEnabled && !req.session.twoFactorVerified) {
      return res.status(403).json({
        success: false,
        message: 'Two-factor authentication required',
        requires2FA: true
      });
    }

    next();
  } catch (error) {
    console.error('2FA middleware error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};

// Middleware to verify 2FA code
const verifyTwoFactorCode = async (req, res, next) => {
  try {
    const { code, tenantId } = req.body;
    const userId = req.user.id;

    if (!code) {
      return res.status(400).json({
        success: false,
        message: 'Verification code is required'
      });
    }

    const result = await twoFactorService.verifyTwoFactor(userId, tenantId, code);

    if (result.success) {
      req.session.twoFactorVerified = true;
      next();
    } else {
      res.status(400).json({
        success: false,
        message: result.message
      });
    }
  } catch (error) {
    console.error('2FA verification middleware error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to verify two-factor authentication code'
    });
  }
};

module.exports = {
  requireTwoFactor,
  verifyTwoFactorCode
};