//services/settingsService.js
import axios from "axios";

// ✅ Use Vite environment variable
const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000";

// ✅ Enhanced auth token management
const getAuthHeaders = () => {
  try {
    const token = localStorage.getItem('sessionToken') || 
                  localStorage.getItem('token') ||
                  sessionStorage.getItem('sessionToken') ||
                  sessionStorage.getItem('token');
    
    const tenantId = localStorage.getItem('tenantId') || 
                     localStorage.getItem('userId') ||
                     sessionStorage.getItem('tenantId');
    
    console.log('🔑 Token check:', token ? `Found (${token.substring(0, 20)}...)` : 'Not found');
    console.log('🏢 Tenant ID:', tenantId || 'Not found');
    
    if (!token) {
      console.warn('⚠️ No authentication token found');
      return null;
    }
    
    const headers = {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    };
    
    if (tenantId) {
      headers['Tenant-ID'] = tenantId;
      headers['X-Tenant-ID'] = tenantId;
    }
    
    return { headers };
  } catch (error) {
    console.error('❌ Error getting auth headers:', error);
    return null;
  }
};

// ✅ Global error handler
const handleError = (error, action) => {
  const message =
    error.response?.data?.message ||
    error.message ||
    "Unknown error occurred.";
  console.error(`❌ Error ${action}:`, message);
  
  // Handle authentication errors
  if (error.response?.status === 401) {
    console.warn('🔐 Authentication failed - clearing tokens');
    localStorage.removeItem('sessionToken');
    localStorage.removeItem('token');
    sessionStorage.removeItem('sessionToken');
    sessionStorage.removeItem('token');
    
    // Redirect to login
    setTimeout(() => {
      if (window.location.pathname !== '/auth') {
        window.location.href = '/auth';
      }
    }, 2000);
  }
  
  throw new Error(message);
};

export const settingsService = {
  // ========================
  // 🔹 Get All Settings
  // ========================
  getSettings: async () => {
    try {
      console.log("📡 Fetching settings from:", `${API_URL}/api/settings`);
      const authHeaders = getAuthHeaders();
      
      if (!authHeaders) {
        throw new Error('No authentication token found');
      }
      
      const response = await axios.get(`${API_URL}/api/settings`, {
        headers: authHeaders.headers,
        withCredentials: true,
      });
      console.log("✅ Settings fetched:", response.data);
      return response.data;
    } catch (error) {
      handleError(error, "fetching settings");
    }
  },

  // ========================
  // 🔹 Update All Settings
  // ========================
  updateSettings: async (settingsData) => {
    try {
      console.log("📡 Updating settings:", settingsData);
      const authHeaders = getAuthHeaders();
      
      if (!authHeaders) {
        throw new Error('No authentication token found');
      }
      
      const response = await axios.put(
        `${API_URL}/api/settings`,
        settingsData,
        {
          headers: authHeaders.headers,
          withCredentials: true,
        }
      );
      console.log("✅ Settings updated:", response.data);
      return response.data;
    } catch (error) {
      handleError(error, "updating settings");
    }
  },

  // ========================
  // 🔹 Update Profile
  // ========================
  updateProfile: async (profileData) => {
    try {
      console.log("📡 Updating profile:", profileData);
      const authHeaders = getAuthHeaders();
      
      if (!authHeaders) {
        throw new Error('No authentication token found');
      }
      
      const response = await axios.put(
        `${API_URL}/api/settings/profile`,
        profileData,
        {
          headers: authHeaders.headers,
          withCredentials: true,
        }
      );
      console.log("✅ Profile updated:", response.data);
      return response.data;
    } catch (error) {
      handleError(error, "updating profile");
    }
  },

  // ========================
  // 🔹 Update Theme
  // ========================
  updateTheme: async (themeData) => {
    try {
      console.log("📡 Updating theme:", themeData);
      const authHeaders = getAuthHeaders();
      
      if (!authHeaders) {
        throw new Error('No authentication token found');
      }
      
      const response = await axios.put(
        `${API_URL}/api/settings/theme`,
        themeData,
        {
          headers: authHeaders.headers,
          withCredentials: true,
        }
      );
      console.log("✅ Theme updated:", response.data);
      return response.data;
    } catch (error) {
      handleError(error, "updating theme");
    }
  },

  // ========================
  // 🔹 Update Notifications
  // ========================
  updateNotifications: async (notificationsData) => {
    try {
      const authHeaders = getAuthHeaders();
      
      if (!authHeaders) {
        throw new Error('No authentication token found');
      }
      
      const response = await axios.put(
        `${API_URL}/api/settings/notifications`,
        notificationsData,
        {
          headers: authHeaders.headers,
          withCredentials: true,
        }
      );
      console.log("✅ Notifications updated:", response.data);
      return response.data;
    } catch (error) {
      handleError(error, "updating notifications");
    }
  },

  // ========================
  // 🔹 Update Privacy
  // ========================
  updatePrivacy: async (privacyData) => {
    try {
      const authHeaders = getAuthHeaders();
      
      if (!authHeaders) {
        throw new Error('No authentication token found');
      }
      
      const response = await axios.put(
        `${API_URL}/api/settings/privacy`,
        privacyData,
        {
          headers: authHeaders.headers,
          withCredentials: true,
        }
      );
      console.log("✅ Privacy updated:", response.data);
      return response.data;
    } catch (error) {
      handleError(error, "updating privacy");
    }
  },

  // ========================
  // 🔹 Update Appearance
  // ========================
  updateAppearance: async (appearanceData) => {
    try {
      const authHeaders = getAuthHeaders();
      
      if (!authHeaders) {
        throw new Error('No authentication token found');
      }
      
      const response = await axios.put(
        `${API_URL}/api/settings/appearance`,
        appearanceData,
        {
          headers: authHeaders.headers,
          withCredentials: true,
        }
      );
      console.log("✅ Appearance updated:", response.data);
      return response.data;
    } catch (error) {
      handleError(error, "updating appearance");
    }
  },

  // ========================
  // 🔹 Update Language
  // ========================
  updateLanguage: async (languageData) => {
    try {
      const authHeaders = getAuthHeaders();
      
      if (!authHeaders) {
        throw new Error('No authentication token found');
      }
      
      const response = await axios.put(
        `${API_URL}/api/settings/language`,
        languageData,
        {
          headers: authHeaders.headers,
          withCredentials: true,
        }
      );
      console.log("✅ Language updated:", response.data);
      return response.data;
    } catch (error) {
      handleError(error, "updating language");
    }
  },

  // ========================
  // 🔹 Update Performance
  // ========================
  updatePerformance: async (performanceData) => {
    try {
      const authHeaders = getAuthHeaders();
      
      if (!authHeaders) {
        throw new Error('No authentication token found');
      }
      
      const response = await axios.put(
        `${API_URL}/api/settings/performance`,
        performanceData,
        {
          headers: authHeaders.headers,
          withCredentials: true,
        }
      );
      console.log("✅ Performance updated:", response.data);
      return response.data;
    } catch (error) {
      handleError(error, "updating performance");
    }
  },

  // ========================
  // 🔹 Update Accessibility
  // ========================
  updateAccessibility: async (accessibilityData) => {
    try {
      const authHeaders = getAuthHeaders();
      
      if (!authHeaders) {
        throw new Error('No authentication token found');
      }
      
      const response = await axios.put(
        `${API_URL}/api/settings/accessibility`,
        accessibilityData,
        {
          headers: authHeaders.headers,
          withCredentials: true,
        }
      );
      console.log("✅ Accessibility updated:", response.data);
      return response.data;
    } catch (error) {
      handleError(error, "updating accessibility");
    }
  },

  // ========================
  // 🔹 Reset Settings
  // ========================
  resetSettings: async () => {
    try {
      const authHeaders = getAuthHeaders();
      
      if (!authHeaders) {
        throw new Error('No authentication token found');
      }
      
      const response = await axios.post(
        `${API_URL}/api/settings/reset`,
        {},
        {
          headers: authHeaders.headers,
          withCredentials: true,
        }
      );
      console.log("✅ Settings reset:", response.data);
      return response.data;
    } catch (error) {
      handleError(error, "resetting settings");
    }
  },

  // ========================
  // 🔹 Change Password
  // ========================
  changePassword: async (passwordData) => {
    try {
      const authHeaders = getAuthHeaders();
      
      if (!authHeaders) {
        throw new Error('No authentication token found');
      }
      
      const response = await axios.post(
        `${API_URL}/api/settings/change-password`,
        passwordData,
        {
          headers: authHeaders.headers,
          withCredentials: true,
        }
      );
      console.log("✅ Password changed successfully");
      return response.data;
    } catch (error) {
      handleError(error, "changing password");
    }
  },

  // ========================
  // 🔹 Export Data
  // ========================
  exportData: async () => {
    try {
      const authHeaders = getAuthHeaders();
      
      if (!authHeaders) {
        throw new Error('No authentication token found');
      }
      
      const response = await axios.post(
        `${API_URL}/api/settings/export-data`,
        {},
        {
          headers: authHeaders.headers,
          withCredentials: true,
        }
      );
      console.log("✅ Data exported:", response.data);
      return response.data;
    } catch (error) {
      handleError(error, "exporting data");
    }
  },

  // ========================
  // 🔹 Delete Account
  // ========================
  deleteAccount: async () => {
    try {
      const authHeaders = getAuthHeaders();
      
      if (!authHeaders) {
        throw new Error('No authentication token found');
      }
      
      const response = await axios.delete(`${API_URL}/api/settings/delete-account`, {
        headers: authHeaders.headers,
        withCredentials: true,
      });
      console.log("✅ Account deleted:", response.data);
      return response.data;
    } catch (error) {
      handleError(error, "deleting account");
    }
  },
};