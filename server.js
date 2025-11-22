//server.js
// ========================================================
// ✅ FINOVO BACKEND SERVER (COMPREHENSIVE MERGED VERSION)
// ========================================================

import express from "express";
import mongoose from "mongoose";
import dotenv from "dotenv";
import cors from "cors";
import cookieParser from "cookie-parser";
import helmet from "helmet";
import compression from "compression";
import rateLimit from "express-rate-limit";

// === Import Routes ===
import incomeRoutes from "./routes/incomeRoutes.js";
import authRoutes from "./routes/authRoutes.js";
import transactionRoutes from "./routes/transactions.js";
import taxRoutes from "./routes/taxRoutes.js";
import investmentRoutes from "./routes/investmentRoutes.js";
import aiSuggestionsRouter from "./routes/aiSuggestions.js";
import marketRoutes from "./routes/marketRoutes.js";
import settingsRoutes from "./routes/settingsRoutes.js";
import twoFactorRoutes from './routes/twoFactorRoutes.js';
import notificationRoutes from './routes/notificationRoutes.js';

// === Import Middleware ===
import { protect, tenantMiddleware } from "./middleware/authMiddleware.js";

// ========================================================
// ✅ LOAD ENVIRONMENT VARIABLES FIRST
// ========================================================
dotenv.config();

// --- Critical Environment Variable Check ---
if (!process.env.MONGO_URI) {
  console.error("❌ FATAL ERROR: MONGO_URI is not defined in the .env file.");
  process.exit(1);
}
console.log("🔑 DeepSeek API Key Loaded:", !!process.env.DEEPSEEK_API_KEY);

const app = express();

// === Environment Variables ===
const PORT = process.env.PORT || 5000;
const CLIENT_URL = process.env.CLIENT_URL || "http://localhost:3000";
const MONGO_URI = process.env.MONGO_URI;
const NODE_ENV = process.env.NODE_ENV || "development";

// ========================================================
// ✅ ERROR HANDLER UTILITIES (MOVED TO TOP - BEFORE USE)
// ========================================================

// Custom error class for API errors
class APIError extends Error {
  constructor(message, statusCode = 500, details = null) {
    super(message);
    this.statusCode = statusCode;
    this.details = details;
    this.isOperational = true;
    Error.captureStackTrace(this, this.constructor);
  }
}

// Error response sender
const sendErrorResponse = (res, statusCode, message, error = null, correlationId = null) => {
  const errorDetails = {
    success: false,
    message,
    timestamp: new Date().toISOString(),
    path: res.req?.originalUrl,
    correlationId: correlationId || res.req?.correlationId,
  };

  // Include error details in development
  if (NODE_ENV === 'development' && error) {
    errorDetails.error = error.message;
    errorDetails.stack = error.stack;
  }

  // Log error with correlation ID
  console.error(`[Error ${statusCode}] [${errorDetails.correlationId}] ${message}`, error);
  res.status(statusCode).json(errorDetails);
};

// Async error handler wrapper with correlation ID
const asyncHandler = (fn) => (req, res, next) => {
  Promise.resolve(fn(req, res, next)).catch((error) => {
    error.correlationId = req.correlationId;
    next(error);
  });
};

// ========================================================
// ✅ SECURITY & PERFORMANCE MIDDLEWARES
// ========================================================

// Security headers with Helmet
app.use(helmet({
  crossOriginResourcePolicy: { policy: "cross-origin" },
  contentSecurityPolicy: false // Configure based on your needs
}));

// Compression middleware
app.use(compression());

// Enhanced rate limiting with IPv6 support
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: NODE_ENV === 'production' ? 100 : 1000, // Limits per window
  message: {
    success: false,
    message: "Too many requests from this IP, please try again later.",
    retryAfter: 900 // 15 minutes in seconds
  },
  standardHeaders: true,
  legacyHeaders: false,
  // Remove custom keyGenerator to use default (which handles IPv6 properly)
  handler: (req, res) => {
    res.status(429).json({
      success: false,
      message: "Too many requests from this IP, please try again later.",
      retryAfter: 900
    });
  }
});

app.use(limiter);

// Additional security headers
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('X-XSS-Protection', '1; mode=block');
  res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'geolocation=(), microphone=(), camera=()');
  next();
});

// ========================================================
// ✅ CORS CONFIGURATION (COMPREHENSIVE)
// ========================================================
const allowedOrigins = [
  "https://personalfinanace.netlify.app",
  "https://finovo-app.netlify.app",
  "http://localhost:3000",
  "http://localhost:3001",
  "http://localhost:5173",
  "http://127.0.0.1:3000",
  "http://127.0.0.1:5173",
  CLIENT_URL,
  process.env.CLIENT_URL,
].filter(Boolean);

console.log("✅ Allowed Origins:", allowedOrigins);

const corsOptions = {
  origin: function (origin, callback) {
    // Allow requests with no origin (like mobile apps or curl requests)
    if (!origin) return callback(null, true);
    
    // Check allowed origins
    if (allowedOrigins.includes(origin)) {
      return callback(null, true);
    }
    
    // Allow localhost and 127.0.0.1 in development
    if (NODE_ENV === 'development') {
      if (origin.startsWith('http://localhost:') || origin.startsWith('http://127.0.0.1:')) {
        return callback(null, true);
      }
    }
    
    console.warn("⚠️ CORS blocked for origin:", origin);
    callback(new Error('Not allowed by CORS'), false);
  },
  methods: ["GET", "POST", "PUT", "DELETE", "PATCH", "OPTIONS"],
  allowedHeaders: [
    "Content-Type",
    "Authorization",
    "X-Requested-With",
    "Tenant-ID",
    "X-Tenant-ID",
    "Accept",
    "Origin",
    "X-Client-Version",
  ],
  credentials: true,
  maxAge: 86400, // 24 hours
};

app.use(cors(corsOptions));
app.options("*", cors(corsOptions));

// ========================================================
// ✅ MIDDLEWARES
// ========================================================
app.use(express.json({ 
  limit: '10mb',
  verify: (req, res, buf) => {
    req.rawBody = buf;
  }
}));
app.use(express.urlencoded({ 
  extended: true, 
  limit: '10mb',
  parameterLimit: 100 // Increased parameter limit
}));
app.use(cookieParser());

// Enhanced Request Logger with correlation ID
app.use((req, res, next) => {
  const correlationId = req.headers['x-correlation-id'] || `corr-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  const tenantId = req.headers["tenant-id"] || req.headers["x-tenant-id"] || "N/A";
  const clientVersion = req.headers["x-client-version"] || "N/A";
  
  req.correlationId = correlationId;
  res.setHeader('X-Correlation-ID', correlationId);
  
  console.log(`[${new Date().toISOString()}] [${correlationId}] ${req.method} ${req.originalUrl} [Tenant: ${tenantId}] [Client: ${clientVersion}]`);
  next();
});

// Request timing middleware with memory monitoring
app.use((req, res, next) => {
  const start = Date.now();
  const startMemory = process.memoryUsage();
  
  res.on('finish', () => {
    const duration = Date.now() - start;
    const memoryUsed = process.memoryUsage().heapUsed - startMemory.heapUsed;
    
    console.log(`[${req.method}] ${req.originalUrl} - ${res.statusCode} - ${duration}ms - Memory: ${(memoryUsed / 1024 / 1024).toFixed(2)}MB`);
    
    // Log slow requests
    if (duration > 1000) {
      console.warn(`🚨 Slow request detected: ${req.method} ${req.originalUrl} took ${duration}ms`);
    }
  });
  next();
});

// ========================================================
// ✅ DATABASE CONNECTION (ENHANCED)
// ========================================================
const connectDB = async () => {
  try {
    if (!MONGO_URI) {
      throw new Error("MONGO_URI missing in .env file!");
    }

    // Updated MongoDB connection options - removed all deprecated options
    const mongooseOptions = {
      maxPoolSize: 20,
      minPoolSize: 5,
      serverSelectionTimeoutMS: 10000,
      socketTimeoutMS: 60000,
      retryWrites: true,
      retryReads: true,
    };

    console.log("🔄 Connecting to MongoDB...");
    await mongoose.connect(MONGO_URI, mongooseOptions);
    
    mongoose.connection.on('error', (err) => {
      console.error('❌ MongoDB connection error:', err);
    });

    mongoose.connection.on('disconnected', () => {
      console.warn('⚠️ MongoDB disconnected - attempting to reconnect...');
      setTimeout(connectDB, 5000);
    });

    mongoose.connection.on('reconnected', () => {
      console.log('✅ MongoDB reconnected');
    });

    mongoose.connection.on('close', () => {
      console.log('🔌 MongoDB connection closed');
    });

    console.log("✅ MongoDB Connected Successfully!");
    console.log(`📊 Database: ${mongoose.connection.db?.databaseName || 'Unknown'}`);
    console.log(`👥 Connection pool size: ${mongooseOptions.maxPoolSize}`);
  } catch (err) {
    console.error(`❌ MongoDB Connection Error: ${err.message}`);
    console.log('🔄 Retrying connection in 5 seconds...');
    setTimeout(connectDB, 5000);
  }
};

// Graceful shutdown handlers
const gracefulShutdown = async (signal) => {
  console.log(`\n⚠️ Received ${signal}. Shutting down gracefully...`);
  
  try {
    // Stop accepting new requests
    server.close(() => {
      console.log('✅ HTTP server closed.');
    });

    // Close database connection
    await mongoose.connection.close();
    console.log('✅ MongoDB connection closed.');

    // Force exit after 10 seconds if graceful shutdown fails
    setTimeout(() => {
      console.log('⚠️ Forcing shutdown...');
      process.exit(1);
    }, 10000).unref();

    process.exit(0);
  } catch (error) {
    console.error('❌ Error during graceful shutdown:', error);
    process.exit(1);
  }
};

process.on('SIGINT', () => gracefulShutdown('SIGINT'));
process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));

// Handle uncaught exceptions and unhandled rejections
process.on('uncaughtException', (error) => {
  console.error('❌ Uncaught Exception:', error);
  process.exit(1);
});

process.on('unhandledRejection', (reason, promise) => {
  console.error('❌ Unhandled Rejection at:', promise, 'reason:', reason);
  process.exit(1);
});

// ========================================================
// ✅ PUBLIC ROUTES (COMPREHENSIVE)
// ========================================================
app.use("/api/auth", authRoutes);

app.get("/", (req, res) => {
  res.status(200).json({
    success: true,
    message: "✅ Finovo Backend API is running!",
    version: "3.1.0",
    timestamp: new Date().toISOString(),
    environment: NODE_ENV,
    correlationId: req.correlationId,
    endpoints: {
      health: "/api/health",
      auth: "/api/auth",
      income: "/api/income",
      bills: "/api/bills",
      settings: "/api/settings",
      transactions: "/api/transactions",
      tax: "/api/tax",
      investment: "/api/investment",
      projects: "/api/projects",
      expenses: "/api/expenses",
      chatbot: "/api/chatbot",
      marketData: "/api/market-data",
      assets: "/api/assets" // ✅ ADDED ASSETS ENDPOINT
    },
    documentation: "https://github.com/your-repo/docs",
  });
});

// Enhanced health endpoint with database latency check
app.get("/api/health", asyncHandler(async (req, res) => {
  const dbStatus = mongoose.connection.readyState === 1 ? "connected" : "disconnected";
  const uptime = process.uptime();
  const memoryUsage = process.memoryUsage();
  
  const healthCheck = {
    success: true,
    message: "Server is running optimally",
    timestamp: new Date().toISOString(),
    environment: NODE_ENV,
    correlationId: req.correlationId,
    uptime: `${Math.floor(uptime / 60)}m ${Math.floor(uptime % 60)}s`,
    database: dbStatus,
    memory: {
      used: `${Math.round(memoryUsage.heapUsed / 1024 / 1024)}MB`,
      total: `${Math.round(memoryUsage.heapTotal / 1024 / 1024)}MB`,
      rss: `${Math.round(memoryUsage.rss / 1024 / 1024)}MB`
    },
    system: {
      platform: process.platform,
      nodeVersion: process.version,
      pid: process.pid
    }
  };

  // Add database latency check if connected
  if (dbStatus === "connected") {
    const dbStart = Date.now();
    try {
      await mongoose.connection.db.admin().ping();
      healthCheck.databaseLatency = `${Date.now() - dbStart}ms`;
    } catch (error) {
      healthCheck.databaseLatency = "unavailable";
    }
  }

  res.status(200).json(healthCheck);
}));

// Add this line with other route registrations
console.log("📧 Registering Notification routes at /api/notifications");
app.use("/api/notifications", protect, notificationRoutes);

// ========================================================
// ✅ TWO-FACTOR AUTHENTICATION ROUTES
// ========================================================
console.log("🛡️ Registering Two-Factor Authentication routes at /api/two-factor");
app.use("/api/two-factor", protect, twoFactorRoutes);

// ========================================================
// ✅ SETTINGS ROUTES
// ========================================================
console.log("⚙️ Registering Settings routes at /api/settings");
app.use("/api/settings", protect, settingsRoutes);

// ========================================================
// ✅ AI CHATBOT ROUTE (PUBLIC)
// ========================================================
console.log("📦 Registering AI Chatbot routes at /api/chatbot");
app.use("/api/chatbot", aiSuggestionsRouter);

// ========================================================
// ✅ MARKET DATA ROUTE (PUBLIC)
// ========================================================
console.log("📊 Registering Market Data routes at /api/market-data");
app.use("/api/market-data", marketRoutes);

// ========================================================
// ✅ ASSET MANAGEMENT ROUTES (PROTECTED) - FIXED IMPORT
// ========================================================

// Try to import assetRoutes with error handling
let assetRoutes;
try {
  // First try named import
  const assetModule = await import('./routes/assetRoutes.js');
  assetRoutes = assetModule.router || assetModule.default;
  console.log("💰 Asset routes loaded successfully");
} catch (error) {
  console.warn("⚠️ Could not load assetRoutes, creating fallback routes");
  // Create fallback asset routes
  const express = await import('express');
  assetRoutes = express.default.Router();
  
  assetRoutes.get('/', (req, res) => {
    res.json({ 
      success: true, 
      message: 'Asset management endpoint - routes not fully configured',
      endpoints: ['/api/assets']
    });
  });
}

console.log("💰 Registering Asset Management routes at /api/assets");
app.use("/api/assets", protect, tenantMiddleware, assetRoutes);

// ========================================================
// ✅ TENANT ID MIDDLEWARE (ENHANCED)
// ========================================================
app.use((req, res, next) => {
  // Skip tenant check for public routes
  const publicRoutes = [
    "/api/auth",
    "/api/health", 
    "/api/chatbot",
    "/api/market-data",
    "/",
    "/api/public"
  ];
  
  if (publicRoutes.some(route => req.originalUrl.startsWith(route))) {
    return next();
  }

  const tenantId = req.headers["tenant-id"] || req.headers["x-tenant-id"];
  if (!tenantId) {
    return sendErrorResponse(res, 400, "Tenant ID missing in request header. Please include 'Tenant-ID' or 'X-Tenant-ID' header.", null, req.correlationId);
  }

  // Enhanced tenant ID validation
  if (typeof tenantId !== 'string' || tenantId.length < 1 || tenantId.length > 100) {
    return sendErrorResponse(res, 400, "Invalid Tenant ID format.", null, req.correlationId);
  }

  // Basic injection prevention
  if (/[<>"'`;]/.test(tenantId)) {
    return sendErrorResponse(res, 400, "Invalid characters in Tenant ID.", null, req.correlationId);
  }

  req.tenantId = tenantId.trim();
  next();
});

// ========================================================
// ✅ PROTECTED ROUTES
// ========================================================
app.use("/api/income", protect, tenantMiddleware, incomeRoutes);
app.use("/api/transactions", protect, tenantMiddleware, transactionRoutes);
app.use("/api/tax", protect, tenantMiddleware, taxRoutes);
app.use("/api/investment", protect, tenantMiddleware, investmentRoutes);
app.use('/api/two-factor', twoFactorRoutes);

// ========================================================
// ✅ PROJECT ROUTES (COMPREHENSIVE INLINE IMPLEMENTATION)
// ========================================================

// Project model schema (inline definition)
const projectSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true
  },
  description: {
    type: String,
    default: ''
  },
  budget: {
    type: Number,
    required: true
  },
  income: [{
    description: String,
    amount: Number,
    category: String,
    date: {
      type: Date,
      default: Date.now
    }
  }],
  expenses: [{
    description: String,
    amount: Number,
    category: String,
    date: {
      type: Date,
      default: Date.now
    }
  }],
  tax: [{
    description: String,
    amount: Number,
    category: String,
    date: {
      type: Date,
      default: Date.now
    }
  }],
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  tenantId: {
    type: String,
    required: true
  },
  createdAt: {
    type: Date,
    default: Date.now
  },
  updatedAt: {
    type: Date,
    default: Date.now
  },
  isDeleted: {
    type: Boolean,
    default: false
  }
});

// Create model if it doesn't exist
const Project = mongoose.models.Project || mongoose.model('Project', projectSchema);

// Project Routes
app.post("/api/projects", protect, tenantMiddleware, asyncHandler(async (req, res) => {
  const { name, description, budget } = req.body;
  
  if (!name || !budget) {
    throw new APIError("Project name and budget are required", 400);
  }

  const project = new Project({
    name,
    description,
    budget,
    createdBy: req.user.id,
    tenantId: req.tenantId
  });

  await project.save();
  
  res.status(201).json({
    success: true,
    message: "Project created successfully",
    data: project
  });
}));

app.get("/api/projects", protect, tenantMiddleware, asyncHandler(async (req, res) => {
  const projects = await Project.find({
    tenantId: req.tenantId,
    createdBy: req.user.id,
    isDeleted: false
  }).sort({ createdAt: -1 });

  res.status(200).json({
    success: true,
    data: projects,
    count: projects.length
  });
}));

app.get("/api/projects/:id", protect, tenantMiddleware, asyncHandler(async (req, res) => {
  const project = await Project.findOne({
    _id: req.params.id,
    tenantId: req.tenantId,
    createdBy: req.user.id,
    isDeleted: false
  });

  if (!project) {
    throw new APIError("Project not found", 404);
  }

  res.status(200).json({
    success: true,
    data: project
  });
}));

app.put("/api/projects/:id", protect, tenantMiddleware, asyncHandler(async (req, res) => {
  const { name, description, budget } = req.body;
  
  const project = await Project.findOneAndUpdate(
    {
      _id: req.params.id,
      tenantId: req.tenantId,
      createdBy: req.user.id,
      isDeleted: false
    },
    {
      name,
      description,
      budget,
      updatedAt: Date.now()
    },
    { new: true, runValidators: true }
  );

  if (!project) {
    throw new APIError("Project not found", 404);
  }

  res.status(200).json({
    success: true,
    message: "Project updated successfully",
    data: project
  });
}));

app.delete("/api/projects/:id", protect, tenantMiddleware, asyncHandler(async (req, res) => {
  const project = await Project.findOneAndUpdate(
    {
      _id: req.params.id,
      tenantId: req.tenantId,
      createdBy: req.user.id
    },
    {
      isDeleted: true,
      updatedAt: Date.now()
    },
    { new: true }
  );

  if (!project) {
    throw new APIError("Project not found", 404);
  }

  res.status(200).json({
    success: true,
    message: "Project deleted successfully"
  });
}));

// Add transaction to project
app.post("/api/projects/:projectId/transactions/:type", protect, tenantMiddleware, asyncHandler(async (req, res) => {
  const { projectId, type } = req.params;
  const transactionData = req.body;

  if (!['income', 'expenses', 'tax'].includes(type)) {
    throw new APIError("Invalid transaction type", 400);
  }

  const project = await Project.findOne({
    _id: projectId,
    tenantId: req.tenantId,
    createdBy: req.user.id,
    isDeleted: false
  });

  if (!project) {
    throw new APIError("Project not found", 404);
  }

  project[type].push(transactionData);
  project.updatedAt = Date.now();
  await project.save();

  res.status(200).json({
    success: true,
    message: "Transaction added successfully",
    data: project
  });
}));

// Get AI suggestions for project
app.get("/api/projects/:projectId/ai-suggestions", protect, tenantMiddleware, asyncHandler(async (req, res) => {
  const project = await Project.findOne({
    _id: req.params.projectId,
    tenantId: req.tenantId,
    createdBy: req.user.id,
    isDeleted: false
  });

  if (!project) {
    throw new APIError("Project not found", 404);
  }

  const totalIncome = project.income.reduce((sum, item) => sum + (item.amount || 0), 0);
  const totalExpenses = project.expenses.reduce((sum, item) => sum + (item.amount || 0), 0);
  const totalTax = project.tax.reduce((sum, item) => sum + (item.amount || 0), 0);
  const netBalance = totalIncome - totalExpenses - totalTax;
  const progress = Math.min((totalIncome / project.budget) * 100, 100);

  // AI Analysis Logic
  const suggestions = [];

  // Expense reduction suggestions
  if (totalExpenses > totalIncome * 0.6) {
    suggestions.push({
      type: 'expense_reduction',
      title: 'Reduce High Expenses',
      description: `Your expenses represent ${((totalExpenses / totalIncome) * 100).toFixed(1)}% of your income. Consider optimizing recurring costs.`,
      priority: 'high'
    });
  }

  // Income optimization
  if (progress < 50) {
    suggestions.push({
      type: 'income_boost',
      title: 'Boost Income Sources',
      description: `You're at ${progress.toFixed(1)}% of your budget goal. Explore additional income streams to reach your target faster.`,
      priority: 'medium'
    });
  }

  // Tax optimization
  const estimatedTax = totalIncome * 0.15;
  suggestions.push({
    type: 'tax_optimization',
    title: 'Tax Planning',
    description: `Estimated tax liability: $${estimatedTax.toFixed(2)}. Consider tax-deductible expenses to optimize your tax position.`,
    priority: 'medium'
  });

  // Budget alignment
  if (netBalance < project.budget * 0.1) {
    suggestions.push({
      type: 'budget_alignment',
      title: 'Budget Review Needed',
      description: 'Your current net balance is low relative to your budget. Review your financial plan.',
      priority: 'high'
    });
  }

  res.status(200).json({
    success: true,
    data: {
      projectSummary: {
        totalIncome,
        totalExpenses,
        totalTax,
        netBalance,
        progress,
        budget: project.budget
      },
      suggestions,
      riskAssessment: netBalance < 0 ? 'high' : netBalance < project.budget * 0.2 ? 'medium' : 'low'
    }
  });
}));

// ========================================================
// ✅ GLOBAL ERROR HANDLING (COMPREHENSIVE)
// ========================================================

// 404 Handler
app.use((req, res) => {
  sendErrorResponse(res, 404, `Route not found: ${req.originalUrl}`, null, req.correlationId);
});

// Global error handler
app.use((err, req, res, next) => {
  console.error('❌ Unhandled Error:', err);

  // Custom API Error
  if (err instanceof APIError) {
    return sendErrorResponse(res, err.statusCode, err.message, err, req.correlationId);
  }

  // Mongoose validation error
  if (err.name === 'ValidationError') {
    const errors = Object.values(err.errors).map(e => e.message);
    return sendErrorResponse(res, 400, `Validation Error: ${errors.join(', ')}`, err, req.correlationId);
  }

  // Mongoose duplicate key error
  if (err.code === 11000) {
    const field = Object.keys(err.keyValue)[0];
    return sendErrorResponse(res, 409, `${field} already exists`, err, req.correlationId);
  }

  // JWT errors
  if (err.name === 'JsonWebTokenError') {
    return sendErrorResponse(res, 401, 'Invalid token', err, req.correlationId);
  }

  if (err.name === 'TokenExpiredError') {
    return sendErrorResponse(res, 401, 'Token expired', err, req.correlationId);
  }

  // MongoDB connection errors
  if (err.name === 'MongoNetworkError' || err.name === 'MongoTimeoutError') {
    return sendErrorResponse(res, 503, 'Database connection issue', err, req.correlationId);
  }

  // Default error
  const statusCode = err.statusCode || 500;
  const message = err.message || 'Internal Server Error';
  
  sendErrorResponse(res, statusCode, message, err, req.correlationId);
});

// ========================================================
// ✅ SERVER INITIALIZATION
// ========================================================
let server;

const startServer = async () => {
  try {
    await connectDB();
    
    server = app.listen(PORT, '0.0.0.0', () => {
      console.log(`
🚀 FINOVO BACKEND SERVER STARTED SUCCESSFULLY!
================================================
✅ Server URL: http://localhost:${PORT}
✅ Environment: ${NODE_ENV}
✅ Database: ${mongoose.connection.readyState === 1 ? 'Connected' : 'Disconnected'}
✅ Client URL: ${CLIENT_URL}
✅ Timestamp: ${new Date().toISOString()}
✅ Process ID: ${process.pid}
✅ Health Check: http://localhost:${PORT}/api/health
✅ AI Chatbot: http://localhost:${PORT}/api/chatbot
✅ Market Data: http://localhost:${PORT}/api/market-data
✅ Asset Management: http://localhost:${PORT}/api/assets
================================================
      `);
    });

    // Handle server errors
    server.on('error', (error) => {
      if (error.code === 'EADDRINUSE') {
        console.error(`❌ Port ${PORT} is already in use`);
        process.exit(1);
      } else {
        console.error('❌ Server error:', error);
      }
    });

  } catch (error) {
    console.error('❌ Failed to start server:', error);
    process.exit(1);
  }
};

// Start the server
startServer();

export default app;