import mongoose from 'mongoose';
import app from './app.js';

const { MONGO_URI = 'mongodb://127.0.0.1:27017/renewradar', PORT = 5000 } = process.env;

try {
  await mongoose.connect(MONGO_URI);
  app.listen(PORT, () => console.log(`API on http://localhost:${PORT}`));
} catch (err) {
  console.error('Could not connect to MongoDB:', err.message);
  process.exit(1);
}
