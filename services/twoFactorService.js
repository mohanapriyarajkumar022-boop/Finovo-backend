// Backend/services/twoFactorService.js - COMPLETE UPDATE
import speakeasy from 'speakeasy';
import QRCode from 'qrcode';
import TwoFactor from '../models/TwoFactor.js';

class TwoFactorService {
  
  // Generate backup codes (WhatsApp style - 8 digit numeric codes)
  generateBackupCodes(count = 5) {
    const codes = [];
    for (let i = 0; i < count; i++) {
      // Generate 8-digit numeric codes like WhatsApp
      const code = Math.floor(10000000 + Math.random() * 90000000).toString();
      codes.push({
        code,
        used: false
      });
    }
    return codes;
  }

  // Setup 2FA for a user
  async setupTwoFactor(userId, tenantId, email) {
    try {
      // Generate a secret key
      const secret = speakeasy.generateSecret({
        name: `Finovo:${email}`,
        issuer: 'Finovo App',
        length: 20
      });

      // Generate backup codes
      const backupCodes = this.generateBackupCodes();

      // Create or update 2FA record
      let twoFactorRecord = await TwoFactor.findOne({ userId, tenantId });
      
      if (twoFactorRecord) {
        twoFactorRecord.secret = secret.base32;
        twoFactorRecord.backupCodes = backupCodes;
        twoFactorRecord.isEnabled = false; // Not enabled until verified
      } else {
        twoFactorRecord = new TwoFactor({
          userId,
          tenantId,
          secret: secret.base32,
          backupCodes,
          isEnabled: false
        });
      }

      await twoFactorRecord.save();

      // Generate QR code
      const qrCode = await QRCode.toDataURL(secret.otpauth_url);

      return {
        success: true,
        qrCode,
        secret: secret.base32,
        backupCodes: backupCodes.map(bc => bc.code)
      };
    } catch (error) {
      console.error('2FA setup error:', error);
      throw new Error('Failed to setup two-factor authentication');
    }
  }

  // Verify 2FA code during setup
  async verifyTwoFactor(userId, tenantId, code, secret) {
    try {
      const twoFactorRecord = await TwoFactor.findOne({ userId, tenantId });
      
      if (!twoFactorRecord) {
        return { success: false, message: '2FA setup not found' };
      }

      // Verify the code
      const verified = speakeasy.totp.verify({
        secret: secret || twoFactorRecord.secret,
        encoding: 'base32',
        token: code,
        window: 2 // Allow 2 steps (1 minute) before/after for clock skew
      });

      if (verified) {
        // Enable 2FA and set initial verification timestamp
        twoFactorRecord.isEnabled = true;
        twoFactorRecord.lastVerified = new Date(); // ← IMPORTANT: Set initial timestamp
        await twoFactorRecord.save();

        console.log('✅ 2FA enabled successfully - Initial verification timestamp set');

        return {
          success: true,
          message: 'Two-factor authentication enabled successfully',
          recoveryCodes: twoFactorRecord.backupCodes.map(bc => bc.code)
        };
      } else {
        return { success: false, message: 'Invalid verification code' };
      }
    } catch (error) {
      console.error('2FA verification error:', error);
      throw new Error('Failed to verify two-factor authentication');
    }
  }

  // Verify 2FA code for login/periodic verification
  async verifyLoginCode(userId, tenantId, code, deviceInfo = {}) {
    try {
      const twoFactorRecord = await TwoFactor.findOne({ userId, tenantId });
      
      if (!twoFactorRecord || !twoFactorRecord.isEnabled) {
        return { success: true, verified: true }; // 2FA not enabled, allow access
      }

      // Verify the code
      const verified = speakeasy.totp.verify({
        secret: twoFactorRecord.secret,
        encoding: 'base32',
        token: code,
        window: 2
      });

      if (verified) {
        // Update verification timestamp
        twoFactorRecord.lastVerified = new Date();
        twoFactorRecord.lastUsed = new Date();
        
        console.log('✅ Login verification successful - Timestamp updated:', twoFactorRecord.lastVerified);
        
        await twoFactorRecord.save();

        return { 
          success: true, 
          verified: true,
          message: 'Verification successful'
        };
      } else {
        return { 
          success: false, 
          verified: false,
          message: 'Invalid verification code' 
        };
      }
    } catch (error) {
      console.error('2FA login verification error:', error);
      throw new Error('Failed to verify two-factor authentication code');
    }
  }

  // Verify backup code
  async verifyBackupCode(userId, tenantId, backupCode) {
    try {
      const twoFactorRecord = await TwoFactor.findOne({ userId, tenantId });
      
      if (!twoFactorRecord || !twoFactorRecord.isEnabled) {
        return { success: false, message: '2FA not enabled' };
      }

      // Find unused backup code
      const backupCodeIndex = twoFactorRecord.backupCodes.findIndex(
        bc => bc.code === backupCode && !bc.used
      );

      if (backupCodeIndex === -1) {
        return { success: false, message: 'Invalid or used backup code' };
      }

      // Mark backup code as used
      twoFactorRecord.backupCodes[backupCodeIndex].used = true;
      twoFactorRecord.backupCodes[backupCodeIndex].usedAt = new Date();
      twoFactorRecord.lastVerified = new Date(); // ← Update verification timestamp
      twoFactorRecord.lastUsed = new Date();
      
      console.log('✅ Backup code verified - Timestamp updated:', twoFactorRecord.lastVerified);
      
      await twoFactorRecord.save();

      return {
        success: true,
        message: 'Backup code verified successfully'
      };
    } catch (error) {
      console.error('Backup code verification error:', error);
      throw new Error('Failed to verify backup code');
    }
  }

  // Disable 2FA
  async disableTwoFactor(userId, tenantId, email) {
    try {
      const twoFactorRecord = await TwoFactor.findOne({ userId, tenantId });
      
      if (!twoFactorRecord) {
        return { success: false, message: '2FA not setup' };
      }

      twoFactorRecord.isEnabled = false;
      twoFactorRecord.trustedDevices = []; // Clear trusted devices
      await twoFactorRecord.save();

      console.log('🔓 2FA disabled for user:', userId);

      return {
        success: true,
        message: 'Two-factor authentication disabled successfully'
      };
    } catch (error) {
      console.error('2FA disable error:', error);
      throw new Error('Failed to disable two-factor authentication');
    }
  }

  // Check if 2FA is enabled
  async isTwoFactorEnabled(userId, tenantId) {
    try {
      const twoFactorRecord = await TwoFactor.findOne({ userId, tenantId });
      return !!(twoFactorRecord && twoFactorRecord.isEnabled);
    } catch (error) {
      console.error('2FA status check error:', error);
      return false;
    }
  }

  // Check if verification is required (every 15 days)
  async isVerificationRequired(userId, tenantId, deviceInfo = {}) {
    try {
      const twoFactorRecord = await TwoFactor.findOne({ userId, tenantId });
      
      if (!twoFactorRecord || !twoFactorRecord.isEnabled) {
        return false;
      }

      // Check if 15 days have passed since last verification
      if (!twoFactorRecord.lastVerified) {
        console.log('⚠️ No verification timestamp - verification required');
        return true;
      }

      const daysSinceLastVerification = Math.floor(
        (new Date() - new Date(twoFactorRecord.lastVerified)) / (1000 * 60 * 60 * 24)
      );

      console.log(`📊 Days since last verification: ${daysSinceLastVerification}`);

      return daysSinceLastVerification >= 15;
    } catch (error) {
      console.error('Verification requirement check error:', error);
      return false;
    }
  }

  // Get remaining backup codes
  async getRemainingBackupCodes(userId, tenantId) {
    try {
      const twoFactorRecord = await TwoFactor.findOne({ userId, tenantId });
      
      if (!twoFactorRecord) {
        return [];
      }

      return twoFactorRecord.backupCodes.filter(bc => !bc.used);
    } catch (error) {
      console.error('Get backup codes error:', error);
      return [];
    }
  }

  // Generate new backup codes
  async generateNewBackupCodes(userId, tenantId) {
    try {
      const twoFactorRecord = await TwoFactor.findOne({ userId, tenantId });
      
      if (!twoFactorRecord) {
        return { success: false, message: '2FA not setup' };
      }

      const newBackupCodes = this.generateBackupCodes();
      twoFactorRecord.backupCodes = newBackupCodes;
      await twoFactorRecord.save();

      return {
        success: true,
        backupCodes: newBackupCodes.map(bc => bc.code)
      };
    } catch (error) {
      console.error('Generate new backup codes error:', error);
      throw new Error('Failed to generate new backup codes');
    }
  }
}

export default new TwoFactorService();