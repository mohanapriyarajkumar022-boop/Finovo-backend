// backend/routes/authRoutes.js - COMPLETE FIXED VERSION
import express from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { protect } from '../middleware/authMiddleware.js';
import { notificationService } from '../services/notificationService.js';

const router = express.Router();

// ✅ FIXED: Signup with email notification
router.post('/signup', async (req, res) => {
  try {
    const { name, email, password, tenantId, companyName } = req.body;

    console.log('📝 Signup attempt:', { email, name, tenantId, companyName });

    // Validation
    if (!name || !email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Please provide all required fields: name, email, and password'
      });
    }

    // Email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a valid email address'
      });
    }

    // Password validation
    if (password.length < 6) {
      return res.status(400).json({
        success: false,
        message: 'Password must be at least 6 characters long'
      });
    }

    // Check if user already exists
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({
        success: false,
        message: 'User with this email already exists'
      });
    }

    // Hash password
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    // Create user with tenant ID
    const finalTenantId = tenantId || companyName ? `company_${companyName.toLowerCase().replace(/\s+/g, '_')}` : `tenant_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    
    const user = new User({
      name,
      email,
      password: hashedPassword,
      tenantId: finalTenantId,
      companyName: companyName || ''
    });

    await user.save();

    // Generate JWT token
    const token = jwt.sign(
      { 
        id: user._id, 
        email: user.email,
        tenantId: finalTenantId 
      },
      process.env.JWT_SECRET || 'finovo-secret-key-2024',
      { expiresIn: '7d' }
    );

    console.log('✅ User created successfully:', user.email);

    // ✅ FIXED: Send signup notification email
    try {
      const emailResult = await notificationService.sendSignUpNotification(email, name);
      if (emailResult.success) {
        console.log('✅ Signup notification email sent successfully');
      } else {
        console.warn('⚠️ Failed to send signup email, but user created:', emailResult.error);
      }
    } catch (emailError) {
      console.error('❌ Error sending signup email:', emailError);
      // Don't fail signup if email fails - just log it
    }

    // Send success response
    res.status(201).json({
      success: true,
      message: 'Account created successfully! Check your email for welcome message.',
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        tenantId: finalTenantId,
        companyName: user.companyName
      },
      token
    });

  } catch (error) {
    console.error('❌ Signup error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to create account',
      error: error.message
    });
  }
});

// ✅ FIXED: Login with email notification
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    console.log('🔐 Login attempt:', email);

    // Validation
    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Please provide email and password'
      });
    }

    // Find user
    const user = await User.findOne({ email });
    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password'
      });
    }

    // Check password
    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password'
      });
    }

    // Generate JWT token
    const token = jwt.sign(
      { 
        id: user._id, 
        email: user.email,
        tenantId: user.tenantId || user._id.toString()
      },
      process.env.JWT_SECRET || 'finovo-secret-key-2024',
      { expiresIn: '7d' }
    );

    console.log('✅ User logged in successfully:', user.email);

    // Get device info from request
    const ipAddress = req.ip || req.connection.remoteAddress;
    const userAgent = req.headers['user-agent'] || 'Unknown';
    const device = getDeviceType(userAgent);

    // ✅ FIXED: Send login notification email
    try {
      const emailResult = await notificationService.sendLoginNotification(
        email, 
        user.name, 
        ipAddress, 
        userAgent, 
        device
      );
      if (emailResult.success) {
        console.log('✅ Login notification email sent successfully');
      } else {
        console.warn('⚠️ Failed to send login email:', emailResult.error);
      }
    } catch (emailError) {
      console.error('❌ Error sending login email:', emailError);
      // Don't fail login if email fails
    }

    // Send success response
    res.json({
      success: true,
      message: 'Login successful',
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        tenantId: user.tenantId || user._id.toString(),
        companyName: user.companyName || ''
      },
      token
    });

  } catch (error) {
    console.error('❌ Login error:', error);
    res.status(500).json({
      success: false,
      message: 'Login failed',
      error: error.message
    });
  }
});

// ✅ Logout
router.post('/logout', protect, async (req, res) => {
  try {
    console.log('🚪 User logging out:', req.user.email);

    res.json({
      success: true,
      message: 'Logged out successfully'
    });

  } catch (error) {
    console.error('❌ Logout error:', error);
    res.status(500).json({
      success: false,
      message: 'Logout failed',
      error: error.message
    });
  }
});

// ✅ Get current user
router.get('/me', protect, async (req, res) => {
  try {
    const user = await User.findById(req.user._id).select('-password');
    
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    res.json({
      success: true,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        tenantId: user.tenantId || user._id.toString(),
        companyName: user.companyName || ''
      }
    });

  } catch (error) {
    console.error('❌ Get user error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get user',
      error: error.message
    });
  }
});

// ✅ Verify login code (for periodic verification)
router.post('/verify-login', protect, async (req, res) => {
  try {
    const { code } = req.body;
    const userId = req.user._id;
    const tenantId = req.headers['tenant-id'] || req.user._id.toString();

    if (!code) {
      return res.status(400).json({
        success: false,
        message: 'Verification code is required'
      });
    }

    const TwoFactor = (await import('../models/TwoFactor.js')).default;
    const twoFactorRecord = await TwoFactor.findOne({ userId, tenantId });

    if (!twoFactorRecord || !twoFactorRecord.isEnabled) {
      return res.json({
        success: true,
        verified: true,
        message: '2FA not enabled'
      });
    }

    const speakeasy = (await import('speakeasy')).default;
    const verified = speakeasy.totp.verify({
      secret: twoFactorRecord.secret,
      encoding: 'base32',
      token: code,
      window: 2
    });

    if (verified) {
      twoFactorRecord.lastVerified = new Date();
      await twoFactorRecord.save();

      res.json({
        success: true,
        verified: true,
        message: 'Verification successful'
      });
    } else {
      res.status(400).json({
        success: false,
        verified: false,
        message: 'Invalid verification code'
      });
    }
  } catch (error) {
    console.error('❌ Login verification error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to verify code',
      error: error.message
    });
  }
});

// Helper function to detect device type
function getDeviceType(userAgent) {
  if (/mobile/i.test(userAgent)) {
    return 'Mobile Device';
  }
  if (/tablet|ipad/i.test(userAgent)) {
    return 'Tablet';
  }
  return 'Desktop';
}

export default router;