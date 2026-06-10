const mongoose = require('mongoose');

const connectDB = async () => {
  const uri = process.env.MONGO_URI;

  if (!uri || uri === 'your_mongodb_connection_string') {
    console.error('\n❌  MONGO_URI is not set.');
    console.error('   1. Copy the example:  cp .env.example .env');
    console.error('   2. Edit .env and paste your MongoDB Atlas connection string as MONGO_URI');
    console.error('   3. Get a free URI at: https://cloud.mongodb.com\n');
    process.exit(1);
  }

  try {
    const conn = await mongoose.connect(uri);
    console.log(`✅ MongoDB Connected: ${conn.connection.host}`);
  } catch (error) {
    console.error(`❌ MongoDB connection failed: ${error.message}`);
    process.exit(1);
  }
};

module.exports = connectDB;
