// backend/services/notificationService.js
import nodemailer from 'nodemailer';

// Create email transporter
const createTransporter = () => {
  // Configure with your email service
  // For Gmail, you need to enable "App Passwords" in your Google Account
  return nodemailer.createTransporter({
    service: 'gmail', // or 'smtp.gmail.com'
    auth: {
      user: process.env.EMAIL_USER || 'finovoapp@gmail.com',
      pass: process.env.EMAIL_PASSWORD // Use App Password from Google
    }
  });
};

// Email templates
const emailTemplates = {
  signUp: (email, name) => ({
    subject: 'Welcome to Finovo! 🎉',
    html: `
      <!DOCTYPE html>
      <html>
      <head>
        <style>
          body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
          .container { max-width: 600px; margin: 0 auto; padding: 20px; }
          .header { background: linear-gradient(135deg, #25D366, #20ba5a); color: white; padding: 30px; text-align: center; border-radius: 10px 10px 0 0; }
          .content { background: #f8f9fa; padding: 30px; border-radius: 0 0 10px 10px; }
          .button { display: inline-block; padding: 12px 30px; background: #25D366; color: white; text-decoration: none; border-radius: 5px; margin: 20px 0; }
          .footer { text-align: center; margin-top: 30px; color: #6b7280; font-size: 14px; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>Welcome to Finovo! 🎉</h1>
          </div>
          <div class="content">
            <h2>Hello ${name || email}!</h2>
            <p>Thank you for signing up with Finovo. Your account has been successfully created.</p>
            <p>You can now:</p>
            <ul>
              <li>Track your income and expenses</li>
              <li>Manage projects and budgets</li>
              <li>Generate financial reports</li>
              <li>And much more!</li>
            </ul>
            <p>Get started by logging into your account:</p>
            <a href="${process.env.FRONTEND_URL || 'http://localhost:5173'}/auth" class="button">Login to Finovo</a>
            <p>If you have any questions, feel free to reach out to our support team at <strong>finovoapp@gmail.com</strong></p>
          </div>
          <div class="footer">
            <p>This is an automated message. Please do not reply.</p>
            <p>&copy; ${new Date().getFullYear()} Finovo. All rights reserved.</p>
          </div>
        </div>
      </body>
      </html>
    `
  }),

  login: (email, name, ipAddress, userAgent, device) => ({
    subject: '🔐 New Login Detected - Finovo',
    html: `
      <!DOCTYPE html>
      <html>
      <head>
        <style>
          body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
          .container { max-width: 600px; margin: 0 auto; padding: 20px; }
          .header { background: linear-gradient(135deg, #3b82f6, #2563eb); color: white; padding: 30px; text-align: center; border-radius: 10px 10px 0 0; }
          .content { background: #f8f9fa; padding: 30px; border-radius: 0 0 10px 10px; }
          .info-box { background: white; padding: 15px; border-left: 4px solid #3b82f6; margin: 20px 0; border-radius: 5px; }
          .warning { background: #fff3cd; border-left-color: #f59e0b; padding: 15px; margin: 20px 0; border-radius: 5px; }
          .footer { text-align: center; margin-top: 30px; color: #6b7280; font-size: 14px; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>🔐 New Login Detected</h1>
          </div>
          <div class="content">
            <h2>Hello ${name || email}!</h2>
            <p>We detected a new login to your Finovo account. Here are the details:</p>
            <div class="info-box">
              <p><strong>📧 Email:</strong> ${email}</p>
              <p><strong>🕐 Time:</strong> ${new Date().toLocaleString()}</p>
              <p><strong>📍 IP Address:</strong> ${ipAddress || 'Unknown'}</p>
              <p><strong>💻 Device:</strong> ${device || 'Unknown'}</p>
              <p><strong>🌐 Browser:</strong> ${userAgent || 'Unknown'}</p>
            </div>
            <div class="warning">
              <p><strong>⚠️ Was this you?</strong></p>
              <p>If you don't recognize this login, please secure your account immediately by changing your password.</p>
            </div>
            <p>For support, contact us at <strong>finovoapp@gmail.com</strong></p>
          </div>
          <div class="footer">
            <p>This is an automated security notification.</p>
            <p>&copy; ${new Date().getFullYear()} Finovo. All rights reserved.</p>
          </div>
        </div>
      </body>
      </html>
    `
  }),

  newDeviceLogin: (email, name, ipAddress, userAgent, device, location) => ({
    subject: '🚨 New Device Login Alert - Finovo',
    html: `
      <!DOCTYPE html>
      <html>
      <head>
        <style>
          body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
          .container { max-width: 600px; margin: 0 auto; padding: 20px; }
          .header { background: linear-gradient(135deg, #ef4444, #dc2626); color: white; padding: 30px; text-align: center; border-radius: 10px 10px 0 0; }
          .content { background: #f8f9fa; padding: 30px; border-radius: 0 0 10px 10px; }
          .alert-box { background: #fee2e2; border: 2px solid #ef4444; padding: 20px; margin: 20px 0; border-radius: 5px; }
          .info-box { background: white; padding: 15px; border-left: 4px solid #ef4444; margin: 20px 0; border-radius: 5px; }
          .button { display: inline-block; padding: 12px 30px; background: #ef4444; color: white; text-decoration: none; border-radius: 5px; margin: 20px 0; }
          .footer { text-align: center; margin-top: 30px; color: #6b7280; font-size: 14px; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>🚨 Security Alert: New Device Login</h1>
          </div>
          <div class="content">
            <div class="alert-box">
              <h2>⚠️ IMPORTANT SECURITY NOTICE</h2>
              <p>Your Finovo account was accessed from a new device or location.</p>
            </div>
            <h3>Login Details:</h3>
            <div class="info-box">
              <p><strong>📧 Account:</strong> ${email}</p>
              <p><strong>🕐 Time:</strong> ${new Date().toLocaleString()}</p>
              <p><strong>📍 IP Address:</strong> ${ipAddress || 'Unknown'}</p>
              <p><strong>🌍 Location:</strong> ${location || 'Unknown'}</p>
              <p><strong>💻 Device:</strong> ${device || 'Unknown'}</p>
              <p><strong>🌐 Browser:</strong> ${userAgent || 'Unknown'}</p>
            </div>
            <h3>Was this you?</h3>
            <p>If you recognize this activity, you can safely ignore this email.</p>
            <p><strong>If you don't recognize this login:</strong></p>
            <ol>
              <li>Change your password immediately</li>
              <li>Review your recent account activity</li>
              <li>Enable two-factor authentication</li>
              <li>Contact our support team</li>
            </ol>
            <a href="${process.env.FRONTEND_URL || 'http://localhost:5173'}/settings" class="button">Secure My Account</a>
            <p>Need help? Contact us at <strong>finovoapp@gmail.com</strong></p>
          </div>
          <div class="footer">
            <p>This is an automated security alert. Please do not reply.</p>
            <p>&copy; ${new Date().getFullYear()} Finovo. All rights reserved.</p>
          </div>
        </div>
      </body>
      </html>
    `
  }),

  // New notification templates for settings
  settingsUpdated: (email, name) => ({
    subject: '⚙️ Settings Updated - Finovo',
    html: `
      <!DOCTYPE html>
      <html>
      <head>
        <style>
          body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
          .container { max-width: 600px; margin: 0 auto; padding: 20px; }
          .header { background: linear-gradient(135deg, #8B5CF6, #7C3AED); color: white; padding: 30px; text-align: center; border-radius: 10px 10px 0 0; }
          .content { background: #f8f9fa; padding: 30px; border-radius: 0 0 10px 10px; }
          .info-box { background: white; padding: 20px; border-radius: 8px; margin: 20px 0; box-shadow: 0 2px 4px rgba(0,0,0,0.1); }
          .footer { text-align: center; margin-top: 30px; color: #6b7280; font-size: 14px; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>⚙️ Settings Updated</h1>
          </div>
          <div class="content">
            <h2>Hello ${name || email}!</h2>
            <p>Your Finovo account settings have been successfully updated.</p>
            
            <div class="info-box">
              <h3>📋 Update Details</h3>
              <p><strong>🕐 Time:</strong> ${new Date().toLocaleString()}</p>
              <p><strong>📧 Account:</strong> ${email}</p>
              <p><strong>📍 Action:</strong> Settings modification</p>
            </div>

            <p>If you made these changes, no further action is needed.</p>
            
            <p><strong>Didn't make these changes?</strong></p>
            <ul>
              <li>Change your password immediately</li>
              <li>Enable two-factor authentication</li>
              <li>Contact our support team</li>
            </ul>
            
            <p>Need help? Contact us at <strong>finovoapp@gmail.com</strong></p>
          </div>
          <div class="footer">
            <p>This is an automated notification. Please do not reply.</p>
            <p>&copy; ${new Date().getFullYear()} Finovo. All rights reserved.</p>
          </div>
        </div>
      </body>
      </html>
    `
  }),

  passwordChanged: (email, name) => ({
    subject: '🔑 Password Changed - Finovo',
    html: `
      <!DOCTYPE html>
      <html>
      <head>
        <style>
          body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
          .container { max-width: 600px; margin: 0 auto; padding: 20px; }
          .header { background: linear-gradient(135deg, #10b981, #059669); color: white; padding: 30px; text-align: center; border-radius: 10px 10px 0 0; }
          .content { background: #f8f9fa; padding: 30px; border-radius: 0 0 10px 10px; }
          .success-box { background: #d1fae5; border: 2px solid #10b981; padding: 20px; margin: 20px 0; border-radius: 8px; }
          .footer { text-align: center; margin-top: 30px; color: #6b7280; font-size: 14px; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>🔑 Password Changed Successfully</h1>
          </div>
          <div class="content">
            <h2>Hello ${name || email}!</h2>
            
            <div class="success-box">
              <h3>✅ Password Update Confirmed</h3>
              <p>Your Finovo account password has been successfully changed.</p>
              <p><strong>🕐 Time:</strong> ${new Date().toLocaleString()}</p>
            </div>

            <p><strong>Security Tips:</strong></p>
            <ul>
              <li>Use a strong, unique password</li>
              <li>Enable two-factor authentication for extra security</li>
              <li>Never share your password with anyone</li>
              <li>Update your password regularly</li>
            </ul>

            <p>If you did not make this change, please contact our support team immediately at <strong>finovoapp@gmail.com</strong></p>
          </div>
          <div class="footer">
            <p>This is an automated security notification.</p>
            <p>&copy; ${new Date().getFullYear()} Finovo. All rights reserved.</p>
          </div>
        </div>
      </body>
      </html>
    `
  }),

  twoFactorEnabled: (email, name) => ({
    subject: '🛡️ Two-Factor Authentication Enabled - Finovo',
    html: `
      <!DOCTYPE html>
      <html>
      <head>
        <style>
          body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
          .container { max-width: 600px; margin: 0 auto; padding: 20px; }
          .header { background: linear-gradient(135deg, #f59e0b, #d97706); color: white; padding: 30px; text-align: center; border-radius: 10px 10px 0 0; }
          .content { background: #f8f9fa; padding: 30px; border-radius: 0 0 10px 10px; }
          .security-box { background: #fef3c7; border: 2px solid #f59e0b; padding: 20px; margin: 20px 0; border-radius: 8px; }
          .footer { text-align: center; margin-top: 30px; color: #6b7280; font-size: 14px; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>🛡️ Two-Factor Authentication Enabled</h1>
          </div>
          <div class="content">
            <h2>Hello ${name || email}!</h2>
            
            <div class="security-box">
              <h3>✅ Enhanced Security Activated</h3>
              <p>Two-factor authentication has been successfully enabled on your Finovo account.</p>
              <p><strong>🕐 Time:</strong> ${new Date().toLocaleString()}</p>
            </div>

            <p><strong>What this means:</strong></p>
            <ul>
              <li>Extra layer of security for your account</li>
              <li>Verification required every 15 days (like WhatsApp)</li>
              <li>Protection against unauthorized access</li>
            </ul>

            <p><strong>Important:</strong> Keep your backup codes in a safe place. You'll need them if you lose access to your authenticator app.</p>

            <p>If you did not enable this feature, please contact our support team immediately at <strong>finovoapp@gmail.com</strong></p>
          </div>
          <div class="footer">
            <p>This is an automated security notification.</p>
            <p>&copy; ${new Date().getFullYear()} Finovo. All rights reserved.</p>
          </div>
        </div>
      </body>
      </html>
    `
  }),

  twoFactorDisabled: (email, name) => ({
    subject: '⚠️ Two-Factor Authentication Disabled - Finovo',
    html: `
      <!DOCTYPE html>
      <html>
      <head>
        <style>
          body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
          .container { max-width: 600px; margin: 0 auto; padding: 20px; }
          .header { background: linear-gradient(135deg, #ef4444, #dc2626); color: white; padding: 30px; text-align: center; border-radius: 10px 10px 0 0; }
          .content { background: #f8f9fa; padding: 30px; border-radius: 0 0 10px 10px; }
          .warning-box { background: #fee2e2; border: 2px solid #ef4444; padding: 20px; margin: 20px 0; border-radius: 8px; }
          .footer { text-align: center; margin-top: 30px; color: #6b7280; font-size: 14px; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>⚠️ Two-Factor Authentication Disabled</h1>
          </div>
          <div class="content">
            <h2>Hello ${name || email}!</h2>
            
            <div class="warning-box">
              <h3>🔓 Security Feature Disabled</h3>
              <p>Two-factor authentication has been disabled on your Finovo account.</p>
              <p><strong>🕐 Time:</strong> ${new Date().toLocaleString()}</p>
            </div>

            <p><strong>Security Impact:</strong></p>
            <ul>
              <li>Your account is now less secure</li>
              <li>Only password protection remains</li>
              <li>Consider re-enabling for better security</li>
            </ul>

            <p><strong>Recommendation:</strong> We strongly recommend keeping two-factor authentication enabled for maximum account security.</p>

            <p>If you did not disable this feature, please:</p>
            <ol>
              <li>Change your password immediately</li>
              <li>Re-enable two-factor authentication</li>
              <li>Contact our support team at <strong>finovoapp@gmail.com</strong></li>
            </ol>
          </div>
          <div class="footer">
            <p>This is an automated security alert.</p>
            <p>&copy; ${new Date().getFullYear()} Finovo. All rights reserved.</p>
          </div>
        </div>
      </body>
      </html>
    `
  }),

  settingsReset: (email, name) => ({
    subject: '🔄 Settings Reset - Finovo',
    html: `
      <!DOCTYPE html>
      <html>
      <head>
        <style>
          body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
          .container { max-width: 600px; margin: 0 auto; padding: 20px; }
          .header { background: linear-gradient(135deg, #6b7280, #4b5563); color: white; padding: 30px; text-align: center; border-radius: 10px 10px 0 0; }
          .content { background: #f8f9fa; padding: 30px; border-radius: 0 0 10px 10px; }
          .info-box { background: white; padding: 20px; border-radius: 8px; margin: 20px 0; box-shadow: 0 2px 4px rgba(0,0,0,0.1); }
          .footer { text-align: center; margin-top: 30px; color: #6b7280; font-size: 14px; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>🔄 Settings Reset to Default</h1>
          </div>
          <div class="content">
            <h2>Hello ${name || email}!</h2>
            
            <div class="info-box">
              <h3>📋 Reset Confirmation</h3>
              <p>All your Finovo settings have been reset to their default values.</p>
              <p><strong>🕐 Time:</strong> ${new Date().toLocaleString()}</p>
            </div>

            <p><strong>What was reset:</strong></p>
            <ul>
              <li>Theme preferences</li>
              <li>Notification settings</li>
              <li>Privacy settings</li>
              <li>Language and region settings</li>
              <li>Appearance settings</li>
            </ul>

            <p>You can customize your settings again by visiting the Settings page in the app.</p>

            <p>If you did not reset your settings, please contact our support team immediately at <strong>finovoapp@gmail.com</strong></p>
          </div>
          <div class="footer">
            <p>This is an automated notification.</p>
            <p>&copy; ${new Date().getFullYear()} Finovo. All rights reserved.</p>
          </div>
        </div>
      </body>
      </html>
    `
  }),

  dataExported: (email, name) => ({
    subject: '📥 Data Exported - Finovo',
    html: `
      <!DOCTYPE html>
      <html>
      <head>
        <style>
          body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
          .container { max-width: 600px; margin: 0 auto; padding: 20px; }
          .header { background: linear-gradient(135deg, #3b82f6, #2563eb); color: white; padding: 30px; text-align: center; border-radius: 10px 10px 0 0; }
          .content { background: #f8f9fa; padding: 30px; border-radius: 0 0 10px 10px; }
          .success-box { background: #dbeafe; border: 2px solid #3b82f6; padding: 20px; margin: 20px 0; border-radius: 8px; }
          .footer { text-align: center; margin-top: 30px; color: #6b7280; font-size: 14px; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>📥 Data Export Complete</h1>
          </div>
          <div class="content">
            <h2>Hello ${name || email}!</h2>
            
            <div class="success-box">
              <h3>✅ Export Successful</h3>
              <p>Your Finovo data has been successfully exported.</p>
              <p><strong>🕐 Time:</strong> ${new Date().toLocaleString()}</p>
            </div>

            <p><strong>What was included:</strong></p>
            <ul>
              <li>Account settings and preferences</li>
              <li>Profile information</li>
              <li>Notification preferences</li>
              <li>Privacy settings</li>
            </ul>

            <p><strong>Security Tip:</strong> Keep your exported data file in a secure location as it contains sensitive information about your account.</p>

            <p>If you did not request this export, please contact our support team immediately at <strong>finovoapp@gmail.com</strong></p>
          </div>
          <div class="footer">
            <p>This is an automated notification.</p>
            <p>&copy; ${new Date().getFullYear()} Finovo. All rights reserved.</p>
          </div>
        </div>
      </body>
      </html>
    `
  })
};

// Send email function
const sendEmail = async (to, template) => {
  try {
    const transporter = createTransporter();
    
    const mailOptions = {
      from: `Finovo <${process.env.EMAIL_USER || 'finovoapp@gmail.com'}>`,
      to,
      subject: template.subject,
      html: template.html
    };

    const info = await transporter.sendMail(mailOptions);
    console.log('✅ Email sent successfully:', info.messageId);
    return { success: true, messageId: info.messageId };
  } catch (error) {
    console.error('❌ Error sending email:', error);
    return { success: false, error: error.message };
  }
};

// Notification service functions
export const notificationService = {
  // Send signup notification
  sendSignUpNotification: async (email, name) => {
    console.log('📧 Sending signup notification to:', email);
    const template = emailTemplates.signUp(email, name);
    return await sendEmail(email, template);
  },

  // Send login notification
  sendLoginNotification: async (email, name, ipAddress, userAgent, device) => {
    console.log('📧 Sending login notification to:', email);
    const template = emailTemplates.login(email, name, ipAddress, userAgent, device);
    return await sendEmail(email, template);
  },

  // Send new device login notification
  sendNewDeviceLoginNotification: async (email, name, ipAddress, userAgent, device, location) => {
    console.log('📧 Sending new device login alert to:', email);
    const template = emailTemplates.newDeviceLogin(email, name, ipAddress, userAgent, device, location);
    return await sendEmail(email, template);
  },

  // Send settings updated notification
  sendSettingsUpdatedNotification: async (email, name) => {
    console.log('📧 Sending settings updated notification to:', email);
    const template = emailTemplates.settingsUpdated(email, name);
    return await sendEmail(email, template);
  },

  // Send password changed notification
  sendPasswordChangedNotification: async (email, name) => {
    console.log('📧 Sending password changed notification to:', email);
    const template = emailTemplates.passwordChanged(email, name);
    return await sendEmail(email, template);
  },

  // Send two-factor enabled notification
  sendTwoFactorEnabledNotification: async (email, name) => {
    console.log('📧 Sending two-factor enabled notification to:', email);
    const template = emailTemplates.twoFactorEnabled(email, name);
    return await sendEmail(email, template);
  },

  // Send two-factor disabled notification
  sendTwoFactorDisabledNotification: async (email, name) => {
    console.log('📧 Sending two-factor disabled notification to:', email);
    const template = emailTemplates.twoFactorDisabled(email, name);
    return await sendEmail(email, template);
  },

  // Send settings reset notification
  sendSettingsResetNotification: async (email, name) => {
    console.log('📧 Sending settings reset notification to:', email);
    const template = emailTemplates.settingsReset(email, name);
    return await sendEmail(email, template);
  },

  // Send data exported notification
  sendDataExportedNotification: async (email, name) => {
    console.log('📧 Sending data exported notification to:', email);
    const template = emailTemplates.dataExported(email, name);
    return await sendEmail(email, template);
  }
};

export default notificationService;