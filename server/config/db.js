const mongoose = require('mongoose');

let lastDbError = null;
let connectPromise = null;

const READY_STATES = {
  0: 'disconnected',
  1: 'connected',
  2: 'connecting',
  3: 'disconnecting'
};

const connectDB = async () => {
  const uri = process.env.MONGODB_URI || process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/collaborative_editor';

  connectPromise = mongoose
    .connect(uri, {
      serverSelectionTimeoutMS: 5000
    })
    .then((conn) => {
      lastDbError = null;
      console.log(`[MongoDB] Connected successfully: ${conn.connection.host}`);
      return conn;
    })
    .catch((error) => {
      lastDbError = error.message;
      console.error(`[MongoDB] Connection error: ${error.message}`);
      if (error.message.includes('querySrv')) {
        console.warn('[MongoDB] SRV DNS lookup failed. Verify your MONGODB_URI cluster hostname in server/.env (or switch to a local mongodb://127.0.0.1:27017 URI).');
      } else {
        console.warn('[MongoDB] Ensure MongoDB daemon (mongod) is running or MONGODB_URI in server/.env is valid and IP-whitelisted.');
      }
      return null;
    });

  return connectPromise;
};

const getDbStatus = () => ({
  state: READY_STATES[mongoose.connection.readyState] || 'unknown',
  readyState: mongoose.connection.readyState,
  error: mongoose.connection.readyState === 1 ? null : lastDbError
});

// Middleware to fail fast with HTTP 503 instead of hanging 10s on Mongoose command buffering
const requireDB = async (req, res, next) => {
  if (mongoose.connection.readyState === 2 && connectPromise) {
    await connectPromise;
  }

  if (mongoose.connection.readyState !== 1) {
    return res.status(503).json({
      success: false,
      message: 'Database unavailable: MongoDB is not connected. Check MONGODB_URI in server/.env or start your MongoDB server.'
    });
  }

  next();
};

module.exports = connectDB;
module.exports.connectDB = connectDB;
module.exports.requireDB = requireDB;
module.exports.getDbStatus = getDbStatus;
