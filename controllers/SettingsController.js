//controller/settingscontroller.js
import Settings from '../models/Settings.js';
import User from '../models/User.js';
import mongoose from 'mongoose';

// ✅ Get user settings
export const getSettings = async (req, res) => {
  try {
    const userId = req.user._id;
    const tenantId = req.tenantId || req.user.tenantId;

    console.log('🔍 Fetching settings for:', { userId, tenantId });

    if (!userId || !tenantId) {
      return res.status(400).json({
        success: false,
        message: 'User ID and Tenant ID are required'
      });
    }

    let settings = await Settings.findOne({ 
      userId: new mongoose.Types.ObjectId(userId),
      tenantId 
    });

    if (!settings) {
      console.log('📝 No settings found, creating default...');
      
      // Get user data for default settings
      const user = await User.findById(userId);
      
      settings = new Settings({
        userId,
        tenantId,
        ...Settings.getDefaultSettings(user)
      });
      
      await settings.save();
      console.log('✅ Default settings created');
    }

    res.json({
      success: true,
      message: 'Settings fetched successfully',
      data: settings
    });

  } catch (error) {
    console.error('❌ Error fetching settings:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch settings',
      error: error.message
    });
  }
};

// ✅ Update all settings
export const updateSettings = async (req, res) => {
  try {
    const userId = req.user._id;
    const tenantId = req.tenantId || req.user.tenantId;
    const updateData = req.body;

    console.log('🔄 Updating settings for:', { userId, tenantId });

    if (!userId || !tenantId) {
      return res.status(400).json({
        success: false,
        message: 'User ID and Tenant ID are required'
      });
    }

    const settings = await Settings.findOneAndUpdate(
      { 
        userId: new mongoose.Types.ObjectId(userId),
        tenantId 
      },
      { $set: updateData },
      { 
        new: true, 
        upsert: true,
        runValidators: true 
      }
    );

    console.log('✅ Settings updated successfully');

    res.json({
      success: true,
      message: 'Settings updated successfully',
      data: settings
    });

  } catch (error) {
    console.error('❌ Error updating settings:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update settings',
      error: error.message
    });
  }
};

// ✅ Update specific section
const updateSection = async (req, res, section) => {
  try {
    const userId = req.user._id;
    const tenantId = req.tenantId || req.user.tenantId;
    const sectionData = req.body[section] || req.body;

    console.log(`🔄 Updating ${section}:`, sectionData);

    if (!userId || !tenantId) {
      return res.status(400).json({
        success: false,
        message: 'User ID and Tenant ID are required'
      });
    }

    const settings = await Settings.findOneAndUpdate(
      { 
        userId: new mongoose.Types.ObjectId(userId),
        tenantId 
      },
      { 
        $set: { 
          [section]: sectionData 
        } 
      },
      { 
        new: true, 
        upsert: true 
      }
    );

    res.json({
      success: true,
      message: `${section.charAt(0).toUpperCase() + section.slice(1)} updated successfully`,
      data: settings
    });

  } catch (error) {
    console.error(`❌ Error updating ${section}:`, error);
    res.status(500).json({
      success: false,
      message: `Failed to update ${section}`,
      error: error.message
    });
  }
};

// ✅ Update profile
export const updateProfile = async (req, res) => {
  await updateSection(req, res, 'profile');
};

// ✅ Update theme
export const updateTheme = async (req, res) => {
  await updateSection(req, res, 'theme');
};

// ✅ Update notifications
export const updateNotifications = async (req, res) => {
  await updateSection(req, res, 'notifications');
};

// ✅ Update privacy
export const updatePrivacy = async (req, res) => {
  await updateSection(req, res, 'privacy');
};

// ✅ Update appearance
export const updateAppearance = async (req, res) => {
  await updateSection(req, res, 'appearance');
};

// ✅ Update language
export const updateLanguage = async (req, res) => {
  await updateSection(req, res, 'language');
};

// ✅ Update performance
export const updatePerformance = async (req, res) => {
  await updateSection(req, res, 'performance');
};

// ✅ Update accessibility
export const updateAccessibility = async (req, res) => {
  await updateSection(req, res, 'accessibility');
};

// ✅ Reset settings to default
export const resetSettings = async (req, res) => {
  try {
    const userId = req.user._id;
    const tenantId = req.tenantId || req.user.tenantId;

    console.log('🔄 Resetting settings to default');

    if (!userId || !tenantId) {
      return res.status(400).json({
        success: false,
        message: 'User ID and Tenant ID are required'
      });
    }

    // Get user data for default settings
    const user = await User.findById(userId);
    
    const defaultSettings = Settings.getDefaultSettings(user);
    
    const settings = await Settings.findOneAndUpdate(
      { 
        userId: new mongoose.Types.ObjectId(userId),
        tenantId 
      },
      { 
        $set: {
          ...defaultSettings,
          userId,
          tenantId
        } 
      },
      { 
        new: true, 
        upsert: true 
      }
    );

    res.json({
      success: true,
      message: 'Settings reset to default successfully',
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
};

// ✅ Change password
export const changePassword = async (req, res) => {
  try {
    const userId = req.user._id;
    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword) {
      return res.status(400).json({
        success: false,
        message: 'Current password and new password are required'
      });
    }

    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    // Verify current password
    const isMatch = await user.comparePassword(currentPassword);
    if (!isMatch) {
      return res.status(400).json({
        success: false,
        message: 'Current password is incorrect'
      });
    }

    // Update password
    user.password = newPassword;
    await user.save();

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
};

// ✅ Export data
export const exportData = async (req, res) => {
  try {
    const userId = req.user._id;
    const tenantId = req.tenantId || req.user.tenantId;

    const settings = await Settings.findOne({ 
      userId: new mongoose.Types.ObjectId(userId),
      tenantId 
    });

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
};

// ✅ Delete account
export const deleteAccount = async (req, res) => {
  try {
    const userId = req.user._id;
    const tenantId = req.tenantId || req.user.tenantId;

    // Delete settings
    await Settings.findOneAndDelete({ 
      userId: new mongoose.Types.ObjectId(userId),
      tenantId 
    });

    // Soft delete user (update user status)
    await User.findByIdAndUpdate(userId, {
      $set: { 
        status: 'deleted',
        deletedAt: new Date(),
        email: `deleted_${Date.now()}@example.com` // Prevent email reuse
      }
    });

    res.json({
      success: true,
      message: 'Account deleted successfully'
    });

  } catch (error) {
    console.error('❌ Error deleting account:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to delete account',
      error: error.message
    });
  }
};