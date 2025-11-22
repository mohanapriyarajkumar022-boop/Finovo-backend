// Backend/models/TwoFactor.js - WhatsApp-style PIN-based 2FA
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const twoFactorSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },
  tenantId: {
    type: String,
    required: true,
    index: true
  },
  // WhatsApp-style 6-digit PIN (hashed)
  pin: {
    type: String,
    required: true
  },
  // Backup email for PIN recovery
  backupEmail: {
    type: String
  },
  // Backup codes for emergency access
  backupCodes: [{
    code: {
      type: String,
      required: true
    },
    used: {
      type: Boolean,
      default: false
    },
    usedAt: {
      type: Date
    }
  }],
  isEnabled: {
    type: Boolean,
    default: false
  },
  lastUsed: {
    type: Date
  },
  // WhatsApp-style: Last verification timestamp (monthly check)
  lastVerified: {
    type: Date,
    default: Date.now
  },
  // Verification frequency in days (30 days like WhatsApp)
  verificationFrequency: {
    type: Number,
    default: 30 // Changed from 15 to 30 days like WhatsApp
  },
  // Failed attempts tracking
  failedAttempts: {
    type: Number,
    default: 0
  },
  lockedUntil: {
    type: Date
  },
  // Trusted devices
  trustedDevices: [{
    deviceId: String,
    deviceName: String,
    lastUsed: Date,
    ipAddress: String,
    userAgent: String
  }],
  createdAt: {
    type: Date,
    default: Date.now
  },
  updatedAt: {
    type: Date,
    default: Date.now
  }
});

// Compound index for efficient queries
twoFactorSchema.index({ userId: 1, tenantId: 1 }, { unique: true });

// Update the updatedAt field before saving
twoFactorSchema.pre('save', function(next) {
  this.updatedAt = Date.now();
  next();
});

// Method to hash PIN
twoFactorSchema.methods.hashPin = async function(pin) {
  const salt = await bcrypt.genSalt(10);
  this.pin = await bcrypt.hash(pin, salt);
};

// Method to verify PIN
twoFactorSchema.methods.verifyPin = async function(pin) {
  return await bcrypt.compare(pin, this.pin);
};

// Method to check if verification is required
twoFactorSchema.methods.isVerificationRequired = function() {
  if (!this.lastVerified) {
    return true;
  }
  
  const daysSinceLastVerification = Math.floor(
    (new Date() - new Date(this.lastVerified)) / (1000 * 60 * 60 * 24)
  );
  
  return daysSinceLastVerification >= this.verificationFrequency;
};

// Method to check if account is locked
twoFactorSchema.methods.isLocked = function() {
  return this.lockedUntil && this.lockedUntil > Date.now();
};

// Method to increment failed attempts
twoFactorSchema.methods.incrementFailedAttempts = async function() {
  this.failedAttempts += 1;
  
  // Lock account after 5 failed attempts for 30 minutes
  if (this.failedAttempts >= 5) {
    this.lockedUntil = new Date(Date.now() + 30 * 60 * 1000); // 30 minutes
  }
  
  await this.save();
};

// Method to reset failed attempts
twoFactorSchema.methods.resetFailedAttempts = async function() {
  this.failedAttempts = 0;
  this.lockedUntil = null;
  await this.save();
};

// Method to update verification timestamp
twoFactorSchema.methods.updateVerification = async function() {
  this.lastVerified = new Date();
  this.lastUsed = new Date();
  await this.resetFailedAttempts();
};

export default mongoose.model('TwoFactor', twoFactorSchema);