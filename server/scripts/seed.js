import 'dotenv/config';
import mongoose from 'mongoose';
import { connectDB } from '../src/config/db.js';
import User from '../src/models/User.js';
import Issue from '../src/models/Issue.js';

const MONGO_URI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/issueflow';

async function seed() {
  await connectDB(MONGO_URI);

  await Promise.all([User.deleteMany({}), Issue.deleteMany({})]);

  const demoLead = await User.create({
    name: 'Sandip Sharma',
    email: 'demo@issueflow.dev',
    password: 'password123',
    role: 'lead',
  });

  const demoDev = await User.create({
    name: 'Riya Patel',
    email: 'riya@issueflow.dev',
    password: 'password123',
    role: 'developer',
  });

  await Issue.insertMany([
    {
      title: 'Fix Safari OAuth redirect dropping VS Code callback',
      description:
        'Users completing login in Safari sometimes stay on the confirmation page without returning to the local callback.',
      status: 'In Progress',
      priority: 'Critical',
      module: 'Auth',
      assigneeName: 'Sandip Sharma',
      createdBy: demoLead._id,
      comments: [
        {
          author: demoLead._id,
          authorName: demoLead.name,
          text: 'Reproduced on macOS Safari; adding localhost loopback fallback.',
        },
      ],
    },
    {
      title: 'Add Zod validation error messages on /api/issues',
      description:
        'Return field-level validation messages when issue title is under 3 characters or status is invalid.',
      status: 'Resolved',
      priority: 'High',
      module: 'Backend API',
      assigneeName: 'Riya Patel',
      createdBy: demoDev._id,
    },
    {
      title: 'Filter dashboard issues by module and search text',
      description:
        'Allow engineers to search titles/descriptions and combine with status and priority filters.',
      status: 'In Review',
      priority: 'Medium',
      module: 'Frontend UI',
      assigneeName: 'Sandip Sharma',
      createdBy: demoLead._id,
    },
    {
      title: 'Document MongoDB indexes for fast issue sorting',
      description:
        'Verify compound index on { status, priority, createdAt } works for filtered board queries.',
      status: 'Open',
      priority: 'Low',
      module: 'Database',
      assigneeName: 'Unassigned',
      createdBy: demoDev._id,
    },
  ]);

  console.log('Seeded 2 demo users (demo@issueflow.dev / password123) and 4 issues.');
  await mongoose.disconnect();
}

seed().catch((err) => {
  console.error(err);
  process.exit(1);
});
