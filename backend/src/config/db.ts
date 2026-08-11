import mongoose from 'mongoose';

const MONGODB_URI = process.env.MONGODB_URI;

if (!MONGODB_URI) {
  throw new Error('MONGODB_URI environment variable is not set');
}

export async function connectDB(): Promise<void> {
  try {
    await mongoose.connect(MONGODB_URI as string);
    console.log('[DB] Connected to MongoDB');
  } catch (err) {
    console.error('[DB] Connection error:', err);
    process.exit(1);
  }
}
