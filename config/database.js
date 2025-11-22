// config/database.js
import mongoose from "mongoose";

/**
 * Establishes a MongoDB connection using Mongoose with automatic retries.
 * Supports both local and cloud (MongoDB Atlas) environments.
 */
const connectDB = async () => {
  const mongoURI = process.env.MONGO_URI || process.env.MONGODB_URI;

  if (!mongoURI) {
    console.error("❌ MongoDB connection URI is missing.");
    throw new Error("MongoDB connection URI not found in environment variables");
  }

  try {
    console.log("🔗 Connecting to MongoDB...");

    // ✅ Modern connection options (Mongoose 7+)
    const conn = await mongoose.connect(mongoURI, {
      serverSelectionTimeoutMS: 10000, // fail fast if DB unreachable
      socketTimeoutMS: 45000, // socket timeout
      autoIndex: true, // automatically build indexes
      family: 4, // use IPv4, helps avoid DNS issues
    });

    console.log(`✅ MongoDB Connected: ${conn.connection.host}`);
    console.log(`📂 Database: ${conn.connection.name}`);

    // ✅ Verify and create important indexes for settings
    try {
      const db = mongoose.connection.db;
      await db.collection("users").createIndex({ email: 1 }, { unique: true });
      await db.collection("users").createIndex({ tenantId: 1 });
      await db.collection("settings").createIndex({ userId: 1, tenantId: 1 }, { unique: true });
      await db.collection("settings").createIndex({ userId: 1 });
      await db.collection("settings").createIndex({ tenantId: 1 });
      console.log("✅ Database indexes verified successfully");
    } catch (indexError) {
      console.warn("⚠️ Index creation warning:", indexError.message);
    }

    return conn;
  } catch (error) {
    console.error("❌ MongoDB Connection Error:", error.message);

    if (error.name === "MongoNetworkError") {
      console.error(
        "💡 Tip: Check your internet connection or MongoDB Atlas network whitelist"
      );
    } else if (error.name === "MongoServerSelectionError") {
      console.error(
        "💡 Tip: Verify your MongoDB URI and ensure your cluster is online"
      );
    }

    // Retry connection every 5 seconds
    console.log("🔄 Retrying MongoDB connection in 5 seconds...");
    setTimeout(connectDB, 5000);
  }
};

// --- Mongoose connection event listeners ---
mongoose.connection.on("connected", () => {
  console.log("✅ Mongoose connected to MongoDB");
});

mongoose.connection.on("error", (err) => {
  console.error("❌ Mongoose connection error:", err.message);
});

mongoose.connection.on("disconnected", () => {
  console.warn("⚠️ Mongoose disconnected. Attempting to reconnect...");
});

// Graceful shutdown on app termination
process.on("SIGINT", async () => {
  await mongoose.connection.close();
  console.log("🛑 MongoDB connection closed due to app termination");
  process.exit(0);
});

export default connectDB;