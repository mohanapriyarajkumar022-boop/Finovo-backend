// backend/routes/notificationRoutes.js
import express from 'express';
import { protect } from '../middleware/authMiddleware.js';
import { notificationService } from '../services/notificationService.js';

const router = express.Router();

// ✅ Send notification email
router.post('/send', protect, async (req, res) => {
  try {
    const { type, email, name } = req.body;
    const userId = req.user._id;

    console.log(`📧 Sending ${type} notification to:`, email);

    if (!type || !email) {
      return res.status(400).json({
        success: false,
        message: 'Notification type and email are required'
      });
    }

    let result;

    switch (type) {
      case 'settingsUpdated':
        result = await notificationService.sendSettingsUpdatedNotification(email, name);
        break;
      case 'passwordChanged':
        result = await notificationService.sendPasswordChangedNotification(email, name);
        break;
      case 'twoFactorEnabled':
        result = await notificationService.sendTwoFactorEnabledNotification(email, name);
        break;
      case 'twoFactorDisabled':
        result = await notificationService.sendTwoFactorDisabledNotification(email, name);
        break;
      case 'settingsReset':
        result = await notificationService.sendSettingsResetNotification(email, name);
        break;
      case 'dataExported':
        result = await notificationService.sendDataExportedNotification(email, name);
        break;
      case 'signUp':
        result = await notificationService.sendSignUpNotification(email, name);
        break;
      case 'login':
        const { ipAddress, userAgent, device } = req.body;
        result = await notificationService.sendLoginNotification(email, name, ipAddress, userAgent, device);
        break;
      case 'newDeviceLogin':
        const { ipAddress: newIp, userAgent: newAgent, device: newDevice, location } = req.body;
        result = await notificationService.sendNewDeviceLoginNotification(email, name, newIp, newAgent, newDevice, location);
        break;
      default:
        return res.status(400).json({
          success: false,
          message: 'Invalid notification type'
        });
    }

    if (result.success) {
      res.json({
        success: true,
        message: 'Notification sent successfully',
        messageId: result.messageId
      });
    } else {
      res.status(500).json({
        success: false,
        message: 'Failed to send notification',
        error: result.error
      });
    }

  } catch (error) {
    console.error('❌ Error sending notification:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to send notification',
      error: error.message
    });
  }
});

// ✅ Test notification endpoint (for development)
router.post('/test', protect, async (req, res) => {
  try {
    const { type, email, name } = req.body;

    if (!type || !email) {
      return res.status(400).json({
        success: false,
        message: 'Notification type and email are required'
      });
    }

    console.log(`🧪 Testing ${type} notification to:`, email);

    let result;

    switch (type) {
      case 'settingsUpdated':
        result = await notificationService.sendSettingsUpdatedNotification(email, name);
        break;
      case 'passwordChanged':
        result = await notificationService.sendPasswordChangedNotification(email, name);
        break;
      case 'twoFactorEnabled':
        result = await notificationService.sendTwoFactorEnabledNotification(email, name);
        break;
      case 'twoFactorDisabled':
        result = await notificationService.sendTwoFactorDisabledNotification(email, name);
        break;
      default:
        return res.status(400).json({
          success: false,
          message: 'Invalid notification type'
        });
    }

    if (result.success) {
      res.json({
        success: true,
        message: 'Test notification sent successfully',
        messageId: result.messageId
      });
    } else {
      res.status(500).json({
        success: false,
        message: 'Failed to send test notification',
        error: result.error
      });
    }

  } catch (error) {
    console.error('❌ Error sending test notification:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to send test notification',
      error: error.message
    });
  }
});

export default router;