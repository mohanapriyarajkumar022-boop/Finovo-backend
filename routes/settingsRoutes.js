// backend/routes/settingsRoutes.js - FIXED COMPLETE VERSION
import express from 'express';
import Settings from '../models/Settings.js';
import User from '../models/User.js';
import { protect } from '../middleware/authMiddleware.js';
import bcrypt from 'bcryptjs';

const router = express.Router();

// ✅ GET settings for authenticated user
router.get('/', protect, async (req, res) => {
  try {
    const userId = req.user._id;
    const tenantId = req.headers['tenant-id'] || req.headers['x-tenant-id'] || req.user._id.toString();

    console.log(`📥 GET /api/settings - User: ${userId}, Tenant: ${tenantId}`);

    let settings = await Settings.findOne({ userId, tenantId });
    
    if (!settings) {
      console.log('📝 No settings found, creating default...');
      
      const user = await User.findById(userId);
      const defaultSettings = Settings.getDefaultSettings(user);
      
      settings = new Settings({
        userId,
        tenantId,
        ...defaultSettings
      });
      
      await settings.save();
      console.log('✅ Default settings created and saved to database');
    }

    console.log('✅ Settings retrieved from database');
    res.json({ success: true, data: settings });
  } catch (error) {
    console.error('❌ Error fetching settings:', error);
    res.status(500).json({ 
      success: false,
      message: 'Failed to fetch settings',
      error: error.message 
    });
  }
});

// ✅ UPDATE specific section - MAIN ENDPOINT FOR SETTINGS UPDATES
router.put('/update-section', protect, async (req, res) => {
  try {
    const { section, settings: sectionSettings } = req.body;
    const userId = req.user._id;
    const tenantId = req.headers['tenant-id'] || req.headers['x-tenant-id'] || req.user._id.toString();

    console.log(`📤 PUT /api/settings/update-section - User: ${userId}, Section: ${section}`);
    console.log('📦 Data received:', JSON.stringify(sectionSettings, null, 2));

    // Validate section exists
    const validSections = [
      'profile', 
      'account', 
      'theme', 
      'notifications', 
      'privacy', 
      'appearance', 
      'language', 
      'performance', 
      'accessibility'
    ];
    
    if (!validSections.includes(section)) {
      return res.status(400).json({
        success: false,
        message: `Invalid section: ${section}. Valid sections are: ${validSections.join(', ')}`
      });
    }

    // Find existing settings or create new
    let settings = await Settings.findOne({ userId, tenantId });
    
    if (!settings) {
      console.log('📝 Creating new settings document...');
      const user = await User.findById(userId);
      const defaultSettings = Settings.getDefaultSettings(user);
      
      settings = new Settings({
        userId,
        tenantId,
        ...defaultSettings,
        [section]: sectionSettings
      });
    } else {
      // Update specific section
      settings[section] = {
        ...settings[section],
        ...sectionSettings
      };
      settings.updatedAt = new Date();
    }

    // Save to database
    await settings.save();
    
    console.log(`✅ Section '${section}' updated and saved to database`);
    console.log('💾 Updated data:', JSON.stringify(settings[section], null, 2));
    
    res.json({ 
      success: true, 
      data: settings,
      message: `${section} updated successfully`
    });
    
  } catch (error) {
    console.error('❌ Error updating section:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to update section',
      error: error.message 
    });
  }
});

// ✅ CREATE or UPDATE all settings (bulk update)
router.post('/create', protect, async (req, res) => {
  try {
    const userId = req.user._id;
    const tenantId = req.headers['tenant-id'] || req.headers['x-tenant-id'] || req.user._id.toString();
    const settingsData = req.body;

    console.log(`📥 POST /api/settings/create - User: ${userId}`);

    const settings = await Settings.findOneAndUpdate(
      { userId, tenantId },
      { 
        $set: { 
          ...settingsData, 
          userId, 
          tenantId,
          updatedAt: new Date()
        } 
      },
      { 
        new: true,
        upsert: true,
        runValidators: true
      }
    );
    
    console.log('✅ Settings created/updated successfully in database');
    res.json({ 
      success: true, 
      data: settings,
      message: 'Settings saved successfully'
    });
    
  } catch (error) {
    console.error('❌ Error creating/updating settings:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to save settings',
      error: error.message 
    });
  }
});

// ✅ RESET settings to default
router.post('/reset', protect, async (req, res) => {
  try {
    const userId = req.user._id;
    const tenantId = req.headers['tenant-id'] || req.headers['x-tenant-id'] || req.user._id.toString();

    console.log('🔄 Resetting settings to default for user:', userId);

    const user = await User.findById(userId);
    const defaultSettings = Settings.getDefaultSettings(user);
    
    const settings = await Settings.findOneAndUpdate(
      { userId, tenantId },
      { 
        $set: {
          ...defaultSettings,
          userId,
          tenantId,
          updatedAt: new Date()
        } 
      },
      { 
        new: true, 
        upsert: true 
      }
    );

    console.log('✅ Settings reset to default in database');
    res.json({
      success: true,
      message: 'Settings reset successfully',
      data: settings
    });

  } catch (error) {
    console.error('❌ Error resetting settings:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to reset settings',
      error: error.message
    });
  }
});

// ✅ CHANGE PASSWORD
router.post('/change-password', protect, async (req, res) => {
  try {
    const userId = req.user._id;
    const { currentPassword, newPassword } = req.body;

    console.log('🔑 Password change request for user:', userId);

    if (!currentPassword || !newPassword) {
      return res.status(400).json({
        success: false,
        message: 'Current password and new password are required'
      });
    }

    if (newPassword.length < 6) {
      return res.status(400).json({
        success: false,
        message: 'New password must be at least 6 characters'
      });
    }

    const user = await User.findById(userId).select('+password');
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    // Verify current password
    const isMatch = await bcrypt.compare(currentPassword, user.password);
    if (!isMatch) {
      return res.status(400).json({
        success: false,
        message: 'Current password is incorrect'
      });
    }

    // Hash and update password
    const salt = await bcrypt.genSalt(10);
    user.password = await bcrypt.hash(newPassword, salt);
    await user.save();

    console.log('✅ Password changed successfully');
    res.json({
      success: true,
      message: 'Password changed successfully'
    });

  } catch (error) {
    console.error('❌ Error changing password:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to change password',
      error: error.message
    });
  }
});

// ✅ EXPORT DATA
router.post('/export-data', protect, async (req, res) => {
  try {
    const userId = req.user._id;
    const tenantId = req.headers['tenant-id'] || req.headers['x-tenant-id'] || req.user._id.toString();

    console.log('📤 Exporting data for user:', userId);

    const settings = await Settings.findOne({ userId, tenantId });
    const user = await User.findById(userId).select('-password');

    const exportData = {
      exportedAt: new Date().toISOString(),
      user: {
        id: userId,
        email: user?.email,
        name: user?.name
      },
      settings: settings || Settings.getDefaultSettings(user)
    };

    console.log('✅ Data exported successfully');
    res.json({
      success: true,
      message: 'Data exported successfully',
      data: exportData
    });

  } catch (error) {
    console.error('❌ Error exporting data:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to export data',
      error: error.message
    });
  }
});

// ✅ DELETE settings
router.delete('/', protect, async (req, res) => {
  try {
    const userId = req.user._id;
    const tenantId = req.headers['tenant-id'] || req.headers['x-tenant-id'] || req.user._id.toString();

    console.log('🗑️ Deleting settings for user:', userId);

    await Settings.findOneAndDelete({ userId, tenantId });
    
    console.log('✅ Settings deleted from database');
    res.json({ 
      success: true, 
      message: 'Settings deleted successfully' 
    });
  } catch (error) {
    console.error('❌ Error deleting settings:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to delete settings',
      error: error.message 
    });
  }
});

export default router;