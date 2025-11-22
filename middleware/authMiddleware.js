// middleware/authMiddleware.js
import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import twoFactorService from '../services/twoFactorService.js';

/**
 * 🔒 Middleware to protect routes
 * Validates JWT token and attaches user info to req.user
 */
export const protect = async (req, res, next) => {
  try {
    const authHeader = req.header('Authorization');

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({
        success: false,
        message: 'Access denied. No token provided.',
      });
    }

    const token = authHeader.split(' ')[1];
    
    if (!token) {
      return res.status(401).json({
        success: false,
        message: 'Access denied. Invalid token format.',
      });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    const user = await User.findById(decoded.userId || decoded.id).select('-password');
    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Invalid token or user not found.',
      });
    }

    req.user = user;
    req.userId = user._id;
    req.tenantId = user.tenantId || req.header('Tenant-ID');

    console.log(`🔐 Authenticated user: ${user.email}, Tenant: ${req.tenantId}`);

    // WhatsApp-style 2FA verification check (only if enabled by user)
    const deviceInfo = {
      deviceId: req.headers['x-device-id'],
      deviceName: req.headers['x-device-name'],
      ipAddress: req.ip,
      userAgent: req.get('User-Agent')
    };

    const requires2FAVerification = await twoFactorService.isVerificationRequired(
      user._id, 
      req.tenantId, 
      deviceInfo
    );
    
    // Skip 2FA check for 2FA routes and auth routes
    const is2FARoute = req.path.includes('/two-factor') || 
                       req.path.includes('/verify-2fa') || 
                       req.path.includes('/verify-backup');
    
    const isAuthRoute = req.path.includes('/auth/login') || 
                        req.path.includes('/auth/register');

    if (requires2FAVerification && !is2FARoute && !isAuthRoute) {
      return res.status(403).json({
        success: false,
        message: 'Two-factor authentication verification required',
        requires2FAVerification: true,
        verificationType: 'periodic' // or 'new_device'
      });
    }

    next();
  } catch (error) {
    console.error('Auth Error:', error.message);
    
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({
        success: false,
        message: 'Token expired. Please log in again.',
      });
    } else if (error.name === 'JsonWebTokenError') {
      return res.status(401).json({
        success: false,
        message: 'Invalid token.',
      });
    }
    
    res.status(401).json({
      success: false,
      message: 'Authentication failed.',
    });
  }
};

/**
 * 🏢 Middleware for multi-tenant validation
 * Ensures a Tenant-ID header is provided
 */
export const tenantMiddleware = (req, res, next) => {
  try {
    const tenantId = req.header('Tenant-ID') || req.user?.tenantId;

    if (!tenantId) {
      return res.status(400).json({
        success: false,
        message: 'Tenant ID is required.',
      });
    }

    req.tenantId = tenantId;
    next();
  } catch (error) {
    console.error('Tenant Middleware Error:', error.message);
    res.status(500).json({
      success: false,
      message: 'Server error while validating tenant.',
    });
  }
};

/**
 * 🔑 Optional auth middleware - doesn't fail if no token
 */
export const optionalAuth = async (req, res, next) => {
  try {
    const authHeader = req.header('Authorization');

    if (authHeader && authHeader.startsWith('Bearer ')) {
      const token = authHeader.split(' ')[1];
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      const user = await User.findById(decoded.userId || decoded.id).select('-password');
      
      if (user) {
        req.user = user;
        req.userId = user._id;
        req.tenantId = user.tenantId || req.header('Tenant-ID');
      }
    }

    next();
  } catch (error) {
    // Continue without authentication
    next();
  }
};