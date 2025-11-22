// backend/models/Settings.js
import mongoose from 'mongoose';

const settingsSchema = new mongoose.Schema({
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
  profile: {
    name: { type: String, default: '' },
    email: { type: String, default: '' },
    phone: { type: String, default: '' },
    profilePhoto: { type: String, default: '' },
    bio: { type: String, default: '' }
  },
  account: {
    type: { type: String, default: 'individual', enum: ['individual', 'family', 'business'] }
  },
  theme: {
    mode: { type: String, default: 'light', enum: ['light', 'dark', 'auto'] },
    primaryColor: { type: String, default: '#25D366' },
    fontSize: { type: String, default: 'medium', enum: ['small', 'medium', 'large'] },
    fontFamily: { type: String, default: 'Inter' }
  },
  notifications: {
    email: { type: Boolean, default: true },
    push: { type: Boolean, default: true },
    transactionAlerts: { type: Boolean, default: true },
    weeklyReports: { type: Boolean, default: true },
    budgetAlerts: { type: Boolean, default: true },
    securityAlerts: { type: Boolean, default: true }
  },
  privacy: {
    profileVisibility: { type: String, default: 'private', enum: ['public', 'private', 'friends'] },
    showEmail: { type: Boolean, default: false },
    twoFactorAuth: { type: Boolean, default: false },
    loginAlerts: { type: Boolean, default: true }
  },
  appearance: {
    compactMode: { type: Boolean, default: false },
    showAnimations: { type: Boolean, default: true },
    currencySymbol: { type: String, default: '$' },
    dateFormat: { type: String, default: 'MM/DD/YYYY' }
  },
  language: {
    locale: { type: String, default: 'en' },
    appLanguage: { type: String, default: 'en' },
    timezone: { type: String, default: 'UTC' },
    currency: { type: String, default: 'USD' }
  },
  performance: {
    enableCache: { type: Boolean, default: true },
    autoSave: { type: Boolean, default: true },
    lowDataMode: { type: Boolean, default: false }
  },
  accessibility: {
    highContrast: { type: Boolean, default: false },
    reduceMotion: { type: Boolean, default: false },
    screenReader: { type: Boolean, default: false },
    keyboardNavigation: { type: Boolean, default: true }
  }
}, {
  timestamps: true
});

// Compound index for faster queries - REMOVED unique constraint from userId
settingsSchema.index({ userId: 1, tenantId: 1 });

// Static method to get default settings
settingsSchema.statics.getDefaultSettings = function(user = {}) {
  return {
    profile: { 
      name: user?.name || '', 
      email: user?.email || '', 
      phone: '', 
      profilePhoto: '', 
      bio: '' 
    },
    account: { type: 'individual' },
    theme: { 
      mode: 'light',
      primaryColor: '#25D366',
      fontSize: 'medium',
      fontFamily: 'Inter'
    },
    notifications: { 
      email: true, 
      push: true, 
      transactionAlerts: true, 
      weeklyReports: true, 
      budgetAlerts: true, 
      securityAlerts: true 
    },
    privacy: { 
      profileVisibility: 'private', 
      showEmail: false, 
      twoFactorAuth: false, 
      loginAlerts: true 
    },
    appearance: { 
      compactMode: false, 
      showAnimations: true, 
      currencySymbol: '$', 
      dateFormat: 'MM/DD/YYYY' 
    },
    language: { 
      locale: 'en', 
      appLanguage: 'en', 
      timezone: 'UTC', 
      currency: 'USD' 
    },
    performance: { 
      enableCache: true, 
      autoSave: true, 
      lowDataMode: false 
    },
    accessibility: { 
      highContrast: false, 
      reduceMotion: false, 
      screenReader: false, 
      keyboardNavigation: true 
    }
  };
};

// Method to update settings
settingsSchema.methods.updateSettings = function(newSettings) {
  Object.keys(newSettings).forEach(section => {
    if (this[section] && typeof this[section] === 'object') {
      this[section] = { ...this[section], ...newSettings[section] };
    }
  });
  return this.save();
};

const Settings = mongoose.model('Settings', settingsSchema);

export default Settings;