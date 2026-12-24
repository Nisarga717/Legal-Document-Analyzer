import mongoose from 'mongoose';

export const connectDB = async (): Promise<void> => {
  const connStr = process.env.MONGO_URI || process.env.MONGODB_URI || 'mongodb://localhost:27017/legaldoc';
  try {
    const conn = await mongoose.connect(connStr);
    console.log(`[MongoDB] Connected to database "${conn.connection.name}" at host "${conn.connection.host}"`);
  } catch (error) {
    console.error(`[MongoDB Error] Database connection failed: ${(error as Error).message}`);
    process.exit(1);
  }
};
