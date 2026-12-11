const mongoose = require('mongoose');
const { env } = require('./env');

/**
 * Connect to MongoDB Atlas using MONGODB_URI from environment configuration.
 */
async function connectDB() {
  if (!env.mongodbUri) {
    throw new Error('MONGODB_URI is not configured in server/.env');
  }

  try {
    const conn = await mongoose.connect(env.mongodbUri);
    console.log(`[MongoDB] Connected: ${conn.connection.host}`);
    return conn;
  } catch (err) {
    console.error(`[MongoDB] Connection failed: ${err.message}`);
    process.exit(1);
  }
}

module.exports = { connectDB };
