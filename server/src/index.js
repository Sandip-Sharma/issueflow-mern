import 'dotenv/config';
import { createApp } from './app.js';
import { connectDB } from './config/db.js';

const PORT = Number(process.env.PORT) || 5001;
const MONGO_URI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/issueflow';

async function start() {
  try {
    await connectDB(MONGO_URI);
    console.log(`Connected to MongoDB at ${MONGO_URI}`);

    const app = createApp();
    app.listen(PORT, () => {
      console.log(`IssueFlow API listening on http://localhost:${PORT}`);
    });
  } catch (err) {
    console.error('Failed to start server:', err.message);
    process.exit(1);
  }
}

start();
