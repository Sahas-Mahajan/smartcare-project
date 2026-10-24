const mongoose = require('mongoose');

// Configure connection event listeners
mongoose.connection.on('connected', () => {
  const isAtlas = mongoose.connection.host.includes('mongodb.net');
  const target = isAtlas ? 'MongoDB Atlas Cloud' : 'Local MongoDB';
  console.log(`[Database] ${target} connected successfully.`);
  console.log(`[Database] Host: ${mongoose.connection.host}`);
  console.log(`[Database] Database Name: ${mongoose.connection.name}`);
});

mongoose.connection.on('error', (err) => {
  console.error(`[Database] Connection Error: ${err.message}`);
});

mongoose.connection.on('disconnected', () => {
  console.warn('[Database] Disconnected from MongoDB.');
});

/**
 * Connect to MongoDB (MongoDB Atlas Cloud or local fallback)
 */
const connectDB = async () => {
  try {
    if (mongoose.connection.readyState === 1) {
      return mongoose.connection;
    }
    const mongoURI =
      process.env.MONGODB_URI ||
      process.env.MONGO_URI ||
      'mongodb://127.0.0.1:27017/smartcare';

    // Check if the URI is a default placeholder
    if (mongoURI.includes('<username>') || mongoURI.includes('<password>')) {
      console.warn(
        '[Database] Notice: MONGODB_URI contains placeholder credentials (<username>:<password>).'
      );
      console.warn(
        '[Database] Please update backend/.env with your actual MongoDB Atlas username and password.'
      );
      return null;
    }

    const conn = await mongoose.connect(mongoURI, {
      serverSelectionTimeoutMS: 15000,
    });

    return conn;
  } catch (error) {
    console.error(`[Database] Failed to connect to MongoDB: ${error.message}`);
    console.warn(
      '[Database] Ensure your MongoDB Atlas cluster allows your IP address in Network Access (0.0.0.0/0 for all IPs) and that your MONGODB_URI in backend/.env is correct.'
    );
    return null;
  }
};

module.exports = connectDB;
