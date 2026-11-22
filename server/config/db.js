const mongoose = require('mongoose');

const connectDB = async () => {
  try {
    const conn = await mongoose.connect(process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/collaborative_editor', {
      serverSelectionTimeoutMS: 5000,
    });
    console.log(`[MongoDB] Connected successfully: ${conn.connection.host}`);
    return conn;
  } catch (error) {
    console.error(`[MongoDB] Connection error: ${error.message}`);
    console.warn('[MongoDB] Ensure MongoDB daemon (mongod) is running or MONGODB_URI is configured.');
    // Do not crash immediately in dev so app can start, but log clearly
    return null;
  }
};

module.exports = connectDB;
