import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import { createApp } from '../src/app.js';
import { connectDB } from '../src/config/db.js';
import User from '../src/models/User.js';
import Issue from '../src/models/Issue.js';

const TEST_MONGO_URI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/issueflow_test';

let server;
let baseUrl;
let leadToken;
let devToken;
let createdIssueId;

before(async () => {
  await connectDB(TEST_MONGO_URI);
  await Promise.all([User.deleteMany({}), Issue.deleteMany({})]);

  const app = createApp();
  await new Promise((resolve) => {
    server = app.listen(0, () => {
      const { port } = server.address();
      baseUrl = `http://127.0.0.1:${port}`;
      resolve();
    });
  });
});

after(async () => {
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
  await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
});

async function api(path, options = {}) {
  const res = await fetch(`${baseUrl}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
  });
  const data = await res.json();
  return { status: res.status, data };
}

describe('IssueFlow API Tests', () => {
  it('GET /api/health returns ok', async () => {
    const { status, data } = await api('/api/health');
    assert.equal(status, 200);
    assert.equal(data.status, 'ok');
  });

  it('POST /api/auth/register creates developer accounts (ignoring role=lead) and rejects duplicates', async () => {
    const leadUser = await User.create({
      name: 'Lead User',
      email: 'lead@test.dev',
      password: 'secret123',
      role: 'lead',
    });
    const leadLogin = await api('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email: 'lead@test.dev', password: 'secret123' }),
    });
    assert.equal(leadLogin.status, 200);
    leadToken = leadLogin.data.token;

    const devRes = await api('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({ name: 'Dev User', email: 'dev@test.dev', password: 'secret123', role: 'lead' }),
    });
    assert.equal(devRes.status, 201);
    assert.equal(devRes.data.user.role, 'developer');
    devToken = devRes.data.token;

    const dupRes = await api('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({ name: 'Dup', email: 'dev@test.dev', password: 'secret123' }),
    });
    assert.equal(dupRes.status, 409);
  });

  it('POST /api/auth/login validates password and GET /api/issues requires auth', async () => {
    const badLogin = await api('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email: 'dev@test.dev', password: 'wrongpassword' }),
    });
    assert.equal(badLogin.status, 401);

    const noAuth = await api('/api/issues');
    assert.equal(noAuth.status, 401);
  });

  it('POST /api/issues validates input and persists new issues in MongoDB', async () => {
    const invalid = await api('/api/issues', {
      method: 'POST',
      headers: { Authorization: `Bearer ${leadToken}` },
      body: JSON.stringify({ title: 'Hi', description: 'Too short' }),
    });
    assert.equal(invalid.status, 400);

    const created = await api('/api/issues', {
      method: 'POST',
      headers: { Authorization: `Bearer ${leadToken}` },
      body: JSON.stringify({
        title: 'API rate limit returns 500 instead of 429',
        description: 'Need structured JSON error response when rate limiter triggers.',
        priority: 'High',
        module: 'Backend API',
        assigneeName: 'Dev User',
      }),
    });
    assert.equal(created.status, 201);
    assert.equal(created.data.issue.status, 'Open');
    createdIssueId = created.data.issue._id;
  });

  it('GET /api/issues filters by status/search and /stats aggregates counts', async () => {
    const listRes = await api('/api/issues?status=Open&search=rate%20limit', {
      headers: { Authorization: `Bearer ${devToken}` },
    });
    assert.equal(listRes.status, 200);
    assert.equal(listRes.data.issues.length, 1);

    const statsRes = await api('/api/issues/stats', {
      headers: { Authorization: `Bearer ${devToken}` },
    });
    assert.equal(statsRes.status, 200);
    assert.equal(statsRes.data.total, 1);
    assert.equal(statsRes.data.byStatus.Open, 1);
    assert.equal(statsRes.data.byPriority.High, 1);
  });

  it('PATCH /api/issues/:id updates status and POST /comments appends comment', async () => {
    const patchRes = await api(`/api/issues/${createdIssueId}`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${devToken}` },
      body: JSON.stringify({ status: 'In Progress' }),
    });
    assert.equal(patchRes.status, 200);
    assert.equal(patchRes.data.issue.status, 'In Progress');

    const commentRes = await api(`/api/issues/${createdIssueId}/comments`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${devToken}` },
      body: JSON.stringify({ text: 'Working on middleware fix now.' }),
    });
    assert.equal(commentRes.status, 201);
    assert.equal(commentRes.data.issue.comments.length, 1);
  });

  it('DELETE /api/issues/:id blocks non-owner developer (403) and allows lead (200)', async () => {
    const forbidden = await api(`/api/issues/${createdIssueId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${devToken}` },
    });
    assert.equal(forbidden.status, 403);

    const deleted = await api(`/api/issues/${createdIssueId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${leadToken}` },
    });
    assert.equal(deleted.status, 200);
  });

  it('Handles malformed ObjectIds (400), missing IDs (404), invalid enums (400), and regex search safely', async () => {
    const badId = await api('/api/issues/not-an-object-id', {
      headers: { Authorization: `Bearer ${devToken}` },
    });
    assert.equal(badId.status, 400);

    const missing = await api(`/api/issues/${new mongoose.Types.ObjectId()}`, {
      headers: { Authorization: `Bearer ${devToken}` },
    });
    assert.equal(missing.status, 404);

    const badStatus = await api('/api/issues', {
      method: 'POST',
      headers: { Authorization: `Bearer ${devToken}` },
      body: JSON.stringify({
        title: 'Invalid status test',
        description: 'Testing enum validation error handling',
        status: 'Closed',
      }),
    });
    assert.equal(badStatus.status, 400);

    const regexSearch = await api('/api/issues?search=.*%2B%5Btest%5D', {
      headers: { Authorization: `Bearer ${devToken}` },
    });
    assert.equal(regexSearch.status, 200);
  });
});
